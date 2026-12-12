// BITBOX: write a game's songs as a real NSF (Famicom 2A03 + VRC6 expansion), one track per song.
// The worklet's own sequencer (bitbox/js/chip-worklet.js) is stepped frame by frame and every frame's chip state is written
// out as register writes; a 131-byte 6502 player (source below) plays those back once per frame. The DPCM drum samples sit at
// $C000+, the streams are bank-switched through $9000 ($5FF9). Any NSF player with VRC6 support plays it.
//   node tools/bitbox-nsf.js [game=zeppelin] [out.nsf] [song,song,...]
// To listen / compare with the game's own mix: tools/bitbox-nsf-render.py out.nsf track out.wav seconds (needs libgme).
//
// Player (ca65, $8000; TLO=$8E00, THI=$8E40, TRK=$8E80: 6 bytes a track = start lo/hi/bank, loop lo/hi/bank):
//   init: sta tmp / asl / adc tmp / asl / tax / copy TRK,x → ptr, bank ($5FF9), loop / lda #$0F / sta $4015 / rts
//   play: read reg-index; $FF ends the frame, $FE jumps to the loop point, else read value and sta (TLO/THI,x);
//         the pointer wraps $A000 → $9000 with the next bank.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const game = process.argv[2] || 'zeppelin';
const outFile = process.argv[3] || `/tmp/${game}.nsf`;
const PLAYER = Buffer.from('85050a65050aaabd808e8500bd818e8501bd828e85028df95fbd838e8506bd848e8507bd858e8508a90f8d154060a000b100206980c9fff02fc9fef019aab1008505206980bd008e8503bd408e8504a50591034c2e80a5068500a5078501a50885028df95f4c2e806048e600d013e601a501c9a0d00ba9908501e602a5028df95f6860', 'hex');
const INIT = 0x8000, PLAY = 0x802E;

const sb = { window: {}, console, Math, Error, Array, Object, Uint8Array, Float32Array, Promise, document: {} };
sb.window = sb; vm.createContext(sb);
for (const f of ['bitbox/js/chip.js', `bitbox/games/${game}/music.js`]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f });
const Chip = sb.Chip, M = sb[Object.keys(sb).find(k => /Music$/.test(k) && sb[k] && sb[k].songs)];
Chip.defineBank(M.insts);
const ORDER = ['st1', 'st2', 'st3', 'st4', 'st5', 'boss', 'final', 'title', 'story', 'train', 'ending', 'allclear', 'start', 'clear', 'miss', 'over', 'warning', 'entry'];
const names = process.argv[4] ? process.argv[4].split(',') : ORDER.filter(n => M.songs[n]).concat(Object.keys(M.songs).filter(n => !ORDER.includes(n)));

// DPCM samples at $C000, 64-byte aligned, padded to 16n+1 bytes with neutral bits
const dmcBlob = [], dmcMap = [];
for (const s of Chip.SAMPLES) {
  const b = Array.from(s.bits); while ((b.length - 1) % 16) b.push(0x55);
  if (b.length > 4081) b.length = 4081;
  dmcMap.push([dmcBlob.length >> 6, (b.length - 1) >> 4]);
  dmcBlob.push(...b); while (dmcBlob.length % 64) dmcBlob.push(0x55);
}
if (dmcBlob.length > 0x4000) throw new Error('DPCM samples do not fit in $C000-$FFFF');

const CPU = 1789773, NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
const REGS = [0x4000, 0x4001, 0x4002, 0x4003, 0x4004, 0x4005, 0x4006, 0x4007, 0x4008, 0x400A, 0x400B, 0x400C, 0x400E, 0x400F,
  0x4010, 0x4012, 0x4013, 0x4015, 0x9000, 0x9001, 0x9002, 0xA000, 0xA001, 0xA002, 0xB000, 0xB001, 0xB002];
const RI = a => REGS.indexOf(a);
const per = (f, div, max, min) => Math.max(min, Math.min(max, Math.round(CPU / (div * f) - 1)));

function want(v) {
  const w = new Map(); const [p1, p2, t, n, , v1, v2, s] = v;
  const pul = (vc, base) => {   // 2A03 pulse: constant volume, length halted; sweep off with negate so long periods aren't muted
    const fr = vc.freq; w.set(base, ((vc.duty & 3) << 6) | 0x30 | (vc.outVol > 0 && fr ? vc.outVol : 0)); w.set(base + 1, 0x08);
    if (fr) { const P = per(fr, 16, 2047, 8); w.set(base + 2, P & 255); w.set(base + 3, (P >> 8) | 0xF8); }
  };
  pul(p1, 0x4000); pul(p2, 0x4004);
  w.set(0x4008, t.outVol > 0 && t.freq ? 0xFF : 0x80);   // linear counter held at 127 / reloaded to 0 (silent, holds its step)
  if (t.freq) { const P = per(t.freq, 32, 2047, 2); w.set(0x400A, P & 255); w.set(0x400B, (P >> 8) | 0xF8); }
  w.set(0x400C, 0x30 | (n.outVol > 0 ? n.outVol : 0));
  w.set(0x400E, (n.shortMode ? 0x80 : 0) | Math.max(0, NOISE_P.indexOf(n.nper || 4))); w.set(0x400F, 0xF8);
  const vp = (vc, base) => {
    const fr = vc.freq; w.set(base, ((vc.duty & 7) << 4) | (vc.outVol > 0 && fr ? vc.outVol : 0));
    if (fr) { const P = per(fr, 16, 4095, 8); w.set(base + 1, P & 255); w.set(base + 2, 0x80 | (P >> 8)); }
  };
  vp(v1, 0x9000); vp(v2, 0xA000);
  w.set(0xB000, s.outVol > 0 && s.freq ? Math.round(s.outVol * 42 / 15) : 0);
  if (s.freq) { const P = per(s.freq, 14, 4095, 1); w.set(0xB001, P & 255); w.set(0xB002, 0x80 | (P >> 8)); }
  return w;
}

function dump(name) {
  const wsb = { console, Math, sampleRate: 44100, AudioWorkletProcessor: class { constructor() { this.port = { onmessage: null, postMessage() {} }; } }, registerProcessor: (n, c) => { wsb.C = c; } };
  vm.createContext(wsb); vm.runInContext(fs.readFileSync(path.join(ROOT, 'bitbox/js/chip-worklet.js'), 'utf8'), wsb);
  const p = new wsb.C();
  p.port.onmessage({ data: { type: 'insts', insts: JSON.parse(JSON.stringify(M.insts)), samples: Chip.SAMPLES } });
  const S = Chip.compileSong(M.songs[name], Chip.bank);
  p.port.onmessage({ data: { type: 'play', song: S } });
  let trig = null; const ot = p.trigger.bind(p);
  p.trigger = (v, n) => { ot(v, n); if (v.kind === 'd' && v.dmc) trig = n[1]; };
  const shadow = {}, out = []; let loopOff = -1, sub = 0;
  const emit = (w, force) => { for (const [a, val] of w) { if (!force && shadow[a] === val) continue; shadow[a] = val; out.push(RI(a), val); } };
  for (let fr = 0; fr < S.len; fr++) {
    if (fr === S.loop) loopOff = out.length;
    trig = null; p.stepMusic();
    if (p.mus.some(x => x.arpF)) sub++;
    if (trig != null && dmcMap[trig]) out.push(RI(0x4015), 0x0F, RI(0x4010), 0x0F, RI(0x4012), dmcMap[trig][0], RI(0x4013), dmcMap[trig][1], RI(0x4015), 0x1F);
    emit(want(p.mus), fr === 0 || fr === S.loop);   // full state at the loop point, so the jump back lands right
    out.push(0xFF);
  }
  if (S.loop < 0) { p.stepMusic(); emit(want(p.mus), false); out.push(0xFF); loopOff = out.length; out.push(0xFF); }   // a jingle ends in silence
  out.push(0xFE);
  if (sub) console.warn(`  ${name}: ${sub} frames with a faster-than-frame arpeggio (played at one step a frame)`);
  return { out, loopOff, secs: S.len / 60, loop: S.loop };
}

const DB = 5;   // file banks: 0 player, 1-4 DPCM, 5.. streams
const code = Buffer.alloc(0x1000); PLAYER.copy(code, 0);
REGS.forEach((a, i) => { code[0xE00 + i] = a & 255; code[0xE40 + i] = a >> 8; });
if (names.length > 21) throw new Error('too many tracks for the table');
const data = [];
names.forEach((n, k) => {
  const d = dump(n), base = data.length;
  const at = off => { const o = base + off; return [(0x9000 + o % 0x1000) & 255, (0x9000 + o % 0x1000) >> 8, DB + Math.floor(o / 0x1000)]; };
  [...at(0), ...at(d.loopOff)].forEach((b, j) => { code[0xE80 + k * 6 + j] = b; });
  for (const b of d.out) data.push(b);
  console.log(`${String(k + 1).padStart(2)} ${n.padEnd(9)} ${d.secs.toFixed(1)}s ${d.out.length} bytes${d.loop < 0 ? ' (jingle)' : ''}`);
});
const nb = Math.ceil(data.length / 0x1000);
if (DB + nb > 255) throw new Error('streams too long');
const hdr = Buffer.alloc(128);
hdr.write('NESM\x1a', 0, 'latin1'); hdr[5] = 1; hdr[6] = names.length; hdr[7] = 1;
hdr.writeUInt16LE(0x8000, 8); hdr.writeUInt16LE(INIT, 10); hdr.writeUInt16LE(PLAY, 12);
const title = (M.title || game.toUpperCase()).slice(0, 31);
hdr.write(game === 'zeppelin' ? 'IRON ZEPPELIN' : title, 0x0E, 'latin1'); hdr.write('BITBOX ARCADE', 0x2E, 'latin1'); hdr.write('2026 BITBOX ARCADE', 0x4E, 'latin1');
hdr.writeUInt16LE(16639, 0x6E);                 // one play call a frame (~60.1 Hz)
Buffer.from([0, DB, 0, 0, 1, 2, 3, 4]).copy(hdr, 0x70);
hdr.writeUInt16LE(20000, 0x78); hdr[0x7A] = 0; hdr[0x7B] = 0x01;   // NTSC, VRC6
const dmc = Buffer.alloc(0x4000, 0x55); Buffer.from(dmcBlob).copy(dmc);
const streams = Buffer.alloc(nb * 0x1000); Buffer.from(data).copy(streams);
fs.writeFileSync(outFile, Buffer.concat([hdr, code, dmc, streams]));
console.log(`wrote ${outFile}: ${names.length} tracks, ${(128 + 0x5000 + streams.length) / 1024 | 0} KB`);
