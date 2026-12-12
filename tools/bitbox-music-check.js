// BITBOX: compile every song of a game, check that all channels have the same length (whole bars) and that the loop
// point lands on a bar line; optionally render a song through the real worklet to a WAV for listening / level checks.
//   node tools/bitbox-music-check.js mochi [song] [seconds]
const fs = require('fs'), path = require('path'), vm = require('vm');
const game = process.argv[2] || 'mochi';
const sb = { window: {}, console, Math, Error, Array, Object, Uint8Array, Float32Array, Promise, document: {} };
sb.window = sb; vm.createContext(sb);
for (const f of ['bitbox/js/chip.js', `bitbox/games/${game}/music.js`]) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const Chip = sb.Chip, M = sb.MochiMusic || sb[Object.keys(sb).find(k => /Music$/.test(k))];
Chip.defineBank(M.insts);
let bad = 0;
for (const name in M.songs) {
  const def = M.songs[name]; const t16 = def.t16 || 6, bar = 16 * t16;
  const ctx = { t16, macros: def.macros || {}, instIdx: n => Chip.bank.idx(n), tr: 0 };
  const lens = {};
  for (const ch of Chip.CH) if (def[ch]) { try { lens[ch] = Chip.compileLine(def[ch], ctx).len; } catch (e) { console.log(name, ch, 'ERROR', e.message); bad++; } }
  if (def.drums) { try { lens.drums = Chip.compileDrums(def.drums, ctx).len; } catch (e) { console.log(name, 'drums ERROR', e.message); bad++; } }
  let s; try { s = Chip.compileSong(def, Chip.bank); } catch (e) { console.log(name, 'ERROR', e.message); bad++; continue; }
  const dl = def.drums ? (() => { let t = 0; return s.ch[4].length || s.ch[3].length ? null : 0; })() : null;
  const L = s.len, vals = Object.values(lens);
  const uneven = Object.entries(lens).filter(([k, v]) => v !== L);
  const msg = `${name.padEnd(9)} ${(L / bar).toFixed(2)} bars  loop ${s.loop < 0 ? '-' : (s.loop / bar).toFixed(2)}  ${(L / 60).toFixed(1)}s`;
  if (uneven.length || L % bar || (s.loop > 0 && s.loop % bar)) { bad++; console.log(msg, ' MISMATCH', uneven.map(([k, v]) => k + '=' + (v / bar).toFixed(2)).join(' ')); }
  else console.log(msg);
}
for (const k in M.sfx) { try { Chip.addSfx({ [k]: M.sfx[k] }); } catch (e) { console.log('sfx', k, 'ERROR', e.message); bad++; } }
console.log('sfx', Object.keys(M.sfx).length, 'compiled');
// drums length check separately (compileDrums is internal: compare total)
if (process.argv[3]) {
  // offline render through the worklet
  const wsb = { console, Math, sampleRate: 44100, AudioWorkletProcessor: class { constructor() { this.port = { onmessage: null, postMessage() {} }; } }, registerProcessor: (n, c) => { wsb.C = c; } };
  vm.createContext(wsb); vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/js/chip-worklet.js'), 'utf8'), wsb);
  const p = new wsb.C();
  p.port.onmessage({ data: { type: 'insts', insts: JSON.parse(JSON.stringify(M.insts)), samples: Chip.SAMPLES, hw: !!M.hw } });
  const song = process.argv[3], secs = +(process.argv[4] || 20);
  if (M.songs[song]) p.port.onmessage({ data: { type: 'play', song: Chip.songs[song] || Chip.compileSong(M.songs[song], Chip.bank) } });
  else { Chip.addSfx(M.sfx); p.port.onmessage({ data: { type: 'sfx', sfx: Chip.sfxs[song], pri: 1 } }); }
  const N = Math.floor(44100 * secs), out = new Float32Array(N); let peak = 0, sum = 0;
  for (let i = 0; i < N; i += 128) { const L = new Float32Array(128); p.process([], [[L]]); out.set(L.subarray(0, Math.min(128, N - i)), i); }
  for (const v of out) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  console.log(`render ${song}: peak ${peak.toFixed(3)} rms ${Math.sqrt(sum / N).toFixed(3)}`);
  const buf = Buffer.alloc(44 + N * 2); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(44100, 24); buf.writeUInt32LE(88200, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(out[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(`/tmp/${song}.wav`, buf); console.log('wrote /tmp/' + song + '.wav');
}
process.exit(bad ? 1 : 0);
