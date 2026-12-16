// BIT8YTE test: the VGM export (js/io/vgm.js) read back by a small VGM player written here (header, waits, the
// loop, the GD3 tag), its writes played on a fresh chip (GB, PC Engine) and compared with what the page's renderer plays.
//   node lab/chipstudio/tools/vgmtest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const u32 = (b, a) => (b[a] | (b[a + 1] << 8) | (b[a + 2] << 16) | (b[a + 3] << 24)) >>> 0;
const SONGS = {
  gb: { ids: ['G1', 'G2', 'GW', 'GN'], clockAt: 0x80, clock: 4194304, make(p, s, N) {
    N('G1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 2, 72, 100, 0], [40, 16, 76, 100, 0]]);
    s.tracks.G1.notes[6].fx = { sw: 0x1A };
    N('G2', [[0, 16, 64, 80, 1], [16, 16, 62, 80, 1], [32, 32, 60, 100, 1]]); s.tracks.G2.pan = -100;
    N('GW', [[0, 2, 40, 100, 2], [4, 2, 40, 100, 2], [8, 2, 43, 100, 2], [12, 2, 45, 110, 3], [16, 2, 38, 100, 2], [20, 2, 38, 100, 3], [24, 30, 43, 100, 3]]); s.tracks.GW.pan = 100;
    N('GN', [[0, 1, 9, 100, 4], [4, 1, 1, 100, 6], [8, 1, 5, 100, 5], [12, 1, 1, 100, 6], [16, 1, 9, 100, 4], [20, 1, 1, 110, 6], [24, 1, 5, 100, 5], [28, 1, 1, 100, 6]]);
  } },
  pce: { ids: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'], clockAt: 0xA4, clock: 3579545, make(p, s, N) {
    N('H1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]);
    N('H2', [[0, 16, 64, 80, 1], [16, 16, 62, 80, 1], [32, 32, 60, 100, 1]]); s.tracks.H2.pan = -60;
    N('H3', [[0, 16, 71, 90, 6], [16, 16, 67, 90, 6], [32, 32, 71, 90, 6]]); s.tracks.H3.pan = 40;
    N('H4', [[0, 2, 40, 100, 2], [4, 2, 40, 100, 2], [8, 2, 43, 100, 2], [12, 2, 45, 110, 2], [16, 2, 38, 100, 2], [20, 2, 38, 100, 2], [24, 30, 43, 100, 2]]);
    N('H5', [[12, 4, 59, 100, 7], [28, 4, 57, 100, 7], [44, 4, 59, 100, 7]]);
    N('H6', [[0, 1, 36, 100, 3], [4, 1, 96, 100, 5], [8, 1, 76, 100, 4], [12, 1, 96, 100, 5], [16, 1, 36, 100, 3], [20, 1, 96, 110, 5], [24, 1, 76, 100, 4], [28, 1, 96, 100, 5]]);
  } },
  msx: { ids: ['A1', 'A2', 'K1', 'K4', 'K5', 'L1', 'L2', 'LR'], clockAt: 0x74, clock: 1789772, make(p, s, N) {
    N('A1', [[0, 4, 72, 110, 7], [4, 4, 76, 90, 7], [8, 4, 79, 80, 7], [12, 4, 84, 120, 7], [16, 8, 83, 100, 7], [24, 8, 79, 70, 7], [32, 8, 72, 100, 7], [40, 16, 76, 100, 7]]);
    N('A2', [[0, 2, 60, 100, 7], [8, 2, 64, 90, 7], [16, 2, 67, 100, 7]]); s.tracks.A2.notes.forEach(n => { n.fx = { ay: 1 }; });
    N('K1', [[0, 16, 64, 80, 0], [16, 16, 62, 80, 0], [32, 32, 60, 100, 0]]);
    N('K4', [[0, 8, 69, 90, 1], [16, 8, 67, 90, 1], [32, 16, 71, 90, 1]]);
    N('K5', [[8, 8, 57, 90, 0], [24, 8, 55, 90, 0], [48, 8, 59, 90, 0]]);
    N('L1', [[0, 2, 40, 100, 2], [4, 2, 40, 100, 2], [8, 2, 43, 100, 2], [12, 2, 45, 110, 2], [16, 2, 38, 100, 2], [20, 2, 38, 100, 2], [24, 30, 43, 100, 2]]);
    N('L2', [[0, 32, 67, 100, 6], [32, 32, 64, 100, 6]]);
    N('LR', [[0, 1, 4, 100, 3], [4, 1, 0, 100, 5], [8, 1, 3, 100, 4], [12, 1, 0, 100, 5], [16, 1, 4, 100, 3], [20, 1, 2, 110, 3], [24, 1, 3, 100, 4], [28, 1, 1, 100, 5]]);
  } },
  // MD: FM lead and bass, the DAC's kit (a sample looping too), the PSG's square and noise; pans
  md: { ids: ['Y1', 'Y4', 'YD', 'Q1', 'QN'], clockAt: 0x2C, clock: 7670453, make(p, s, N) {
    N('Y1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]); s.tracks.Y1.pan = -100;
    N('Y4', [[0, 2, 40, 100, 1], [4, 2, 40, 100, 1], [8, 2, 43, 100, 1], [12, 2, 45, 110, 1], [16, 2, 38, 100, 1], [20, 2, 38, 100, 1], [24, 30, 43, 100, 1]]);
    N('YD', [[0, 1, 0, 100, 0], [4, 1, 5, 100, 0], [8, 1, 2, 100, 0], [12, 1, 5, 100, 0], [16, 1, 0, 100, 0], [20, 1, 6, 110, 0], [24, 1, 3, 100, 0], [32, 1, 11, 100, 0]]);
    p.pcm.push({ name: 'loop', kit: 'shaker', sr: 16000, loop: 0, g: 0.6 });
    N('Q1', [[0, 16, 64, 80, 5], [16, 16, 62, 80, 5], [32, 32, 60, 100, 5]]); s.tracks.Q1.pan = 100;
    N('QN', [[0, 1, 9, 100, 7], [4, 1, 1, 100, 7], [8, 1, 5, 100, 7], [12, 1, 1, 100, 7], [16, 1, 9, 100, 7], [20, 1, 1, 110, 7], [24, 1, 5, 100, 7], [28, 1, 1, 100, 7]]);
  } },
  // SMS / GG: the PSG's three squares (one folded up an octave) and noise, with the GG's pans; the FM unit and its drums
  sms: { ids: ['T1', 'T2', 'T3', 'TN', 'U1', 'UR'], clockAt: 0x0C, clock: 3579545, make(p, s, N) {
    p.chips = { OPLL: 'r' };
    N('T1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]); s.tracks.T1.pan = -100;
    N('T2', [[0, 16, 64, 80, 1], [16, 16, 62, 80, 1], [32, 32, 60, 100, 1]]); s.tracks.T2.pan = 100;
    N('T3', [[0, 2, 40, 100, 2], [4, 2, 40, 100, 2], [8, 2, 43, 100, 2], [12, 2, 45, 110, 2], [16, 2, 38, 100, 2], [24, 30, 43, 100, 2]]);
    N('TN', [[0, 1, 9, 100, 3], [4, 1, 1, 100, 5], [8, 1, 5, 100, 4], [12, 1, 1, 100, 5], [16, 1, 9, 100, 3], [20, 1, 1, 110, 5], [24, 1, 5, 100, 4], [28, 1, 1, 100, 5]]);
    N('U1', [[0, 16, 45, 100, 6], [16, 16, 43, 100, 6], [32, 32, 41, 100, 6]]);
    N('UR', [[0, 1, 4, 100, 8], [4, 1, 0, 100, 8], [8, 1, 3, 100, 8], [12, 1, 0, 100, 8], [16, 1, 4, 100, 8], [20, 1, 2, 110, 8], [24, 1, 3, 100, 8], [28, 1, 1, 100, 8]]);
  } },
  // the OPN family: FM, the SSG's tone, noise and envelope, the PC-98's rhythm and ADPCM-B, the AES's ADPCM-A and -B
  pc88: { ids: ['O1', 'O3', 'OS1', 'OS3'], clockAt: 0x44, clock: 3993600, make(p, s, N) {
    N('O1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]);
    N('O3', [[0, 2, 40, 100, 1], [4, 2, 40, 100, 1], [8, 2, 43, 100, 1], [12, 2, 45, 110, 1], [16, 2, 38, 100, 1], [24, 30, 43, 100, 1]]);
    N('OS1', [[0, 16, 76, 80, 4], [16, 16, 74, 80, 5], [32, 32, 72, 100, 4]]);
    N('OS3', [[0, 1, 60, 100, 6], [4, 1, 60, 100, 7], [8, 1, 60, 100, 6], [12, 1, 60, 120, 6], [16, 1, 60, 100, 6], [20, 1, 60, 110, 7], [24, 1, 60, 100, 6], [28, 1, 60, 100, 6]]);
  } },
  pc98: { ids: ['W1', 'W6', 'WS1', 'WR', 'WB'], clockAt: 0x48, clock: 7987200, make(p, s, N) {
    N('W1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]); s.tracks.W1.pan = -100;
    N('W6', [[0, 2, 40, 100, 1], [4, 2, 40, 100, 1], [8, 2, 43, 100, 1], [12, 2, 45, 110, 1], [16, 2, 38, 100, 1], [24, 30, 43, 100, 1]]); s.tracks.W6.pan = 100;
    N('WS1', [[0, 16, 76, 80, 4], [16, 16, 74, 80, 5], [32, 32, 72, 100, 4]]);   // (an octave up: more crossings a window, the test's grain smaller)
    N('WR', [[0, 1, 5, 100, 8], [4, 1, 0, 100, 8], [8, 1, 4, 100, 8], [12, 1, 0, 70, 8], [16, 1, 5, 100, 8], [20, 1, 2, 110, 8], [24, 1, 3, 100, 8], [28, 1, 1, 100, 8]]);
    N('WB', [[0, 1, 0, 100, 0], [8, 1, 2, 100, 0], [16, 1, 0, 80, 0], [24, 1, 11, 100, 0]]); p.pcm.push({ name: 'loop', kit: 'shaker', sr: 16000, loop: 0, g: 0.6 });
  } },
  aes: { ids: ['Z1', 'Z4', 'ZS2', 'ZA1', 'ZA2', 'ZB'], clockAt: 0x4C, clock: 8000000, make(p, s, N) {
    N('Z1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]); s.tracks.Z1.pan = -100;
    N('Z4', [[0, 2, 40, 100, 1], [4, 2, 40, 100, 1], [8, 2, 43, 100, 1], [12, 2, 45, 110, 1], [16, 2, 38, 100, 1], [24, 30, 43, 100, 1]]);
    N('ZS2', [[0, 16, 76, 80, 4], [16, 16, 74, 80, 5], [32, 32, 72, 100, 4]]);
    N('ZA1', [[0, 1, 0, 100, 0], [8, 1, 0, 100, 0], [16, 1, 0, 70, 0], [24, 1, 1, 100, 0]]); s.tracks.ZA1.pan = 100;
    N('ZA2', [[4, 1, 2, 100, 0], [12, 1, 5, 100, 0], [20, 1, 2, 100, 0], [28, 1, 5, 120, 0]]);
    N('ZB', [[0, 1, 9, 100, 0], [16, 1, 11, 100, 0]]); p.pcm.push({ name: 'loop', kit: 'shaker', sr: 16000, loop: 0, g: 0.6 });
  } },
  // the X68K: the OPM's lead, bass (panned) and noise hat; the PCM driver's kit on two channels, a looping sample
  x68k: { ids: ['X1', 'X2', 'X8', 'XP1', 'XP2'], clockAt: 0x30, clock: 4000000, make(p, s, N) {
    N('X1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 8, 72, 100, 0], [40, 16, 76, 100, 0]]); s.tracks.X1.pan = -100;
    N('X2', [[0, 2, 40, 100, 1], [4, 2, 40, 100, 1], [8, 2, 43, 100, 1], [12, 2, 45, 110, 1], [16, 2, 38, 100, 1], [24, 30, 43, 100, 1]]); s.tracks.X2.pan = 100;
    N('X8', [[0, 1, 60, 100, 6], [4, 1, 60, 80, 6], [8, 1, 60, 100, 6], [12, 1, 60, 120, 6], [16, 1, 60, 100, 6], [20, 1, 60, 110, 6], [24, 1, 60, 100, 6], [28, 1, 60, 100, 6]]);
    N('XP1', [[0, 1, 0, 100, 0], [8, 1, 2, 100, 0], [16, 1, 0, 80, 0], [24, 1, 11, 100, 0]]); p.pcm.push({ name: 'loop', kit: 'shaker', sr: 16000, loop: 0, g: 0.6 });
    N('XP2', [[4, 1, 5, 100, 0], [12, 1, 5, 100, 0], [20, 1, 6, 100, 0], [28, 1, 5, 120, 0]]);
  } },
};
function song(hw, loop) {
  const p = CS.newProject(hw), s = p.songs[0]; s.len = 6 * 16 * 4; s.loop = loop; s.title = 'テスト曲'; p.title = hw.toUpperCase() + ' テスト'; p.author = 'BIT8YTE';
  const N = (id, arr) => { s.tracks[id] = { notes: arr.map(([t, d, pp, v, i]) => ({ t: t * 6, d: d * 6, p: pp, v, i })) }; };
  SONGS[hw].make(p, s, N); return p;
}
// a VGM player for the GB (0xB3), the PC Engine (0xB9) and the MSX (0xA0 PSG, 0xD2 SCC, 0x51 FM): [left, right] at 44100 Hz, `extra` samples past the end following the loop
function play(hw, v, extra) {
  const SR = 44100, data = 0x34 + u32(v, 0x34), loopOff = u32(v, 0x1C) ? 0x1C + u32(v, 0x1C) : 0, total = u32(v, 0x18);
  const N = total + (loopOff ? extra : 0), M = CS.MACHINES[hw], CLK = M.clock(), bl = new CS.Blip(CLK, SR, 1024), br = new CS.Blip(CLK, SR, 1024), chip = M.make(bl, br);
  if (chip.setChips) chip.setChips(hw === 'sms' ? { OPLL: 'r' } : CS.newProject(hw).chips);
  const r = new CS.Renderer(SR, 1024); r.setProject({ hw, chips: {} }); r.setStage(CS.HW[hw].stages[0]);
  const Lo = new Float32Array(N), Ro = new Float32Array(N), TL = new Float32Array(1024), TR = new Float32Array(1024);
  let pos = data, t = 0, blk = 0, loops = 0; const F = CLK / SR;
  // the MSM6258 (0xB7): its latched byte read a nibble a sample (the low first), decoded, its output held
  const ok6 = { on: false, data: 0, sh: 0, st: { v: -2, i: 0 }, o: 0, k: 0, t0: 0 }, P8 = SR / 15625;
  const okiRun = upto => { if (!ok6.on) return; for (;;) { const ts = ok6.t0 + ok6.k * P8; if (ts >= upto) break;
    const n = (ok6.data >> ok6.sh) & 15; ok6.sh ^= 4; const o = CS.oki.dec(ok6.st, n) / 2048 * CS.X68M.PCM_K; ok6.k++;
    if (o !== ok6.o) { const d = o - ok6.o; chip.L.add((ts - blk) * F, d); if (chip.R) chip.R.add((ts - blk) * F, d); ok6.o = o; } } };
  let bank = new Uint8Array(0), ptr = 0; const sn = { ch: 0, lo: [0, 0, 0] };   // the YM2612's data block and its pointer; the SN76489's latch
  const snByte = (b, at) => {   // the chip's bytes back to sn76489.js's registers
    if (b & 0x80) { const c = (b >> 5) & 3; sn.ch = c; if (b & 0x10) chip.write(0x80004 + c, b & 15, at); else if (c === 3) chip.write(0x80003, b & 7, at); else sn.lo[c] = b & 15; }
    else if (sn.ch < 3) chip.write(0x80000 + sn.ch, ((b & 0x3F) << 4) | sn.lo[sn.ch], at);
  };
  const flush = upto => { while (t >= blk + 1024 || (upto && t > blk)) { const n = Math.min(1024, t - blk); chip.end(n * F); TL.fill(0); TR.fill(0); bl.read(TL, n, 1); br.read(TR, n, 1); r.post(TL, Lo, blk, n, r.fl[0]); r.post(TR, Ro, blk, n, r.fl[1]); blk += n; } };
  while (t < N) {
    const c = v[pos];
    if (c === 0xB3) { chip.write(0xFF10 + v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0xA0) { chip.write(0x60000 | v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0x51) { chip.write(0x50000 | v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0xD2) { const pt = v[pos + 1], a = v[pos + 2]; chip.write(0x70000 | (pt === 0 ? a : pt === 1 ? 0x80 + a : pt === 2 ? 0x8A + a : 0x8F), v[pos + 3], (t - blk) * F); pos += 4; continue; }
    if (c === 0xB9) { chip.writeReg(v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0x52 || c === 0x53) { chip.write((c === 0x52 ? 0x90000 : 0xA0000) | v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c >= 0x55 && c <= 0x59) { chip.write((c === 0x57 || c === 0x59 ? 0xA0000 : 0x90000) | v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0x54) { chip.write(0xD0000 | v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    if (c === 0xB7) { const a = v[pos + 1] & 0x7F, d = v[pos + 2]; okiRun(t);
      if (a === 0) { if (d & 1) ok6.on = false; else if (d & 2 && !ok6.on) { ok6.on = true; ok6.st = { v: -2, i: 0 }; ok6.sh = 0; ok6.t0 = t; ok6.k = 0; } }
      else if (a === 1) { ok6.data = d; ok6.sh = 0; }
      pos += 3; continue; }
    if (c === 0x50) { snByte(v[pos + 1], (t - blk) * F); pos += 2; continue; }
    if (c === 0x4F) { chip.write(0x80008, v[pos + 1], (t - blk) * F); pos += 2; continue; }
    if (c === 0x67) { const n = u32(v, pos + 3) & 0x7FFFFFFF; if (v[pos + 2] === 0) { const b = new Uint8Array(bank.length + n); b.set(bank); b.set(v.subarray(pos + 7, pos + 7 + n), bank.length); bank = b; }
      else if (v[pos + 2] >= 0x81 && v[pos + 2] <= 0x83) {   // an ADPCM memory (ROM / RAM image) into the chip it is for
        const st = u32(v, pos + 11), d = v.subarray(pos + 15, pos + 7 + n), A = v[pos + 2] === 0x82 ? chip.ada : chip.adb, m = new Uint8Array(Math.max(A.rom.length, st + d.length)); m.set(A.rom); m.set(d, st); A.rom = m;
      }
      pos += 7 + n; continue; }
    if (c === 0xE0) { ptr = u32(v, pos + 1); pos += 5; continue; }
    let w = 0;
    if (c === 0x61) { w = v[pos + 1] | (v[pos + 2] << 8); pos += 3; } else if (c === 0x62) { w = 735; pos++; } else if (c === 0x63) { w = 882; pos++; }
    else if (c >= 0x70 && c <= 0x7F) { w = c - 0x6F; pos++; }
    else if (c >= 0x80 && c <= 0x8F) { chip.write(0x9002A, bank[ptr++], (t - blk) * F); w = c & 15; pos++; if (!w) continue; }
    else if (c === 0x66) { if (!loopOff) break; pos = loopOff; loops++; continue; }
    else throw new Error('command ' + c.toString(16) + ' at ' + pos);
    // a wait may cross blocks: the writes so far go into this block
    let left = Math.min(w, N - t); while (left > 0) { const room = blk + 1024 - t, k = Math.min(left, room); okiRun(t + k); t += k; left -= k; flush(false); }
  }
  flush(true);
  if (chip.mono) Ro.set(Lo);
  return { L: Lo.subarray(0, Math.min(N, blk)), R: Ro.subarray(0, Math.min(N, blk)), loops };
}
function gd3(v) { const at = 0x14 + u32(v, 0x14), n = u32(v, at + 8), s = []; for (let i = 0; i < n; i += 2) s.push(v[at + 12 + i] | (v[at + 13 + i] << 8)); return String.fromCharCode(...s).split('\0'); }
for (const hw of ['gb', 'pce', 'msx', 'md', 'sms', 'pc88', 'pc98', 'aes', 'x68k']) for (const loop of [0, -1]) {
  const H = SONGS[hw], p = song(hw, loop), s = p.songs[0], v = CS.vgm.render(p, s);
  ok(String.fromCharCode(...v.subarray(0, 4)) === 'Vgm ' && u32(v, 4) === v.length - 4 && u32(v, 8) === 0x161 && u32(v, H.clockAt) === H.clock, hw + ' header (loop ' + loop + '): Vgm, EOF, 1.61, the chip\'s clock');
  const frames = loop >= 0 ? s.len : s.len + 90, want = Math.round(frames * 44100 / CS.FPS);
  ok(Math.abs(u32(v, 0x18) - want) <= 1, 'total samples ' + u32(v, 0x18) + ' ≈ ' + want);
  if (loop >= 0) ok(u32(v, 0x1C) > 0 && u32(v, 0x20) === u32(v, 0x18), 'loop offset and loop samples (the whole song)'); else ok(!u32(v, 0x1C), 'no loop');
  const g = gd3(v); ok(g[0] === 'テスト曲' && g[2] === p.title && g[6] === 'BIT8YTE', 'GD3: title, game, author in UTF-16 (' + g.slice(0, 7).join(' / ') + ')');
  // the file played back against the renderer, one channel at a time (in a mix the channels' phases add up
  // differently from window to window). The writes land on whole samples in the file and at the exact cycle in the
  // renderer, so the noise and the pulses' free-running phases differ sample by sample: compared are each 10 ms
  // window's level and its zero crossings.
  const env = (a, b) => { const W = 441, n = Math.min(a.length, b.length); let d = 0, e = 0, zd = 0, zn = 0;
    for (let i = 0; i + W <= n; i += W) { let ea = 0, eb = 0, za = 0, zb = 0; for (let k = i; k < i + W; k++) { ea += a[k] * a[k]; eb += b[k] * b[k]; if (k > i) { if ((a[k - 1] < 0) !== (a[k] < 0)) za++; if ((b[k - 1] < 0) !== (b[k] < 0)) zb++; } }
      ea = Math.sqrt(ea / W); eb = Math.sqrt(eb / W); d += (ea - eb) ** 2; e += eb * eb; if (eb > 0.01) { zd += Math.abs(za - zb); zn += zb; } }
    return Math.max(Math.sqrt(d / Math.max(1e-5 * n / W, e)), zd / Math.max(1, zn)); };   // (a side that is all but silent: measured against a floor, -50 dB)
  const errs = [];
  for (const id of H.ids) {
    const q = song(hw, loop), qs = q.songs[0]; for (const k in qs.tracks) if (k !== id) delete qs.tracks[k];
    const P = play(hw, CS.vgm.render(q, qs), loop >= 0 ? 44100 * 2 : 0);
    q.declick = false;   // (the VGM holds the chips' own output: compared without the declick)
    const r = new CS.Renderer(44100, 1024); r.setProject(q); r.setStage(CS.HW[hw].stages[0]); const [Lr, Rr] = r.renderSong2(CS.compile(q, qs), P.L.length / 44100);
    // (a noise's crossings, its shift register's phase against whole-sample writes, are allowed more: its level must match)
    const e = Math.max(env(P.L, Lr), env(P.R, Rr)), lim = CS.chan(id).kind === 'noise' || CS.chan(id).pcm === 'p' ? 0.15 : 0.06;   // (the X68K's PCM: the file's writes start a sample on a byte's boundary, the ADPCM then quantises its own way)
    errs.push(id + ' ' + e.toFixed(3) + (loop >= 0 && id === H.ids[0] ? ' (loop ' + P.loops + '×)' : '')); if (e >= lim) errs.bad = true;
  }
  ok(!errs.bad, 'each channel played back like the renderer (level / crossings error): ' + errs.join(', '));
  const r = new CS.Renderer(44100, 1024); r.setProject(p); r.setStage(CS.HW[hw].stages[0]); const [Lr, Rr] = r.renderSong2(CS.compile(p, s), 4);
  let dLR = 0; for (let i = 0; i < Lr.length; i++) dLR += (Lr[i] - Rr[i]) ** 2;
  if (CS.HW[hw].stereo) ok(dLR > 1, 'the pans make the sides differ'); else ok(dLR === 0, 'mono hardware: both sides the same');
  if (hw === 'msx') { const C = q => { const o = new Set(); const b = CS.vgm.render(q, q.songs[0]); for (const at of [0x10, 0x74, 0x9C]) if (u32(b, at)) o.add(at); return [...o].join(','); };
    const q = song(hw, loop); q.chips = { SCC: false, OPLL: false }; ok(C(q) === String(0x74), 'MSX with the PSG only: only its clock in the header');
    ok(C(song(hw, loop)) === [0x10, 0x74, 0x9C].join(','), 'MSX full: PSG, SCC and FM clocks'); }
}
// the SCC's pitch as players and the chip read it: VGM's K051649 at its 1789772 field steps at twice that (libvgm,
// MAME), the chip itself at the slot's 3579545 / (32 × (period + 1)) — A4 must be period 253
{
  const p = CS.normalize(CS.clone(CS.newProject('msx'))), s = p.songs[0]; for (const id in s.tracks) s.tracks[id].notes = [];
  s.len = 60; s.loop = -1; p.chips = { SCC: true, OPLL: false };
  const k = p.insts.findIndex(I => I.kind === 'sccwave'); s.tracks.K1 = { notes: [{ t: 0, d: 50, p: 69, v: 127, i: k < 0 ? 0 : k }] };
  const b = CS.vgm.render(p, s); let lo = -1, hi = -1; for (let i = 0x100; i < b.length - 3; i++) { if (b[i] === 0xD2 && b[i + 1] === 1 && b[i + 2] === 0) lo = b[i + 3]; if (b[i] === 0xD2 && b[i + 1] === 1 && b[i + 2] === 1) hi = b[i + 3]; }
  const P = lo | (hi << 8), clk = u32(b, 0x9C), f = clk / (16 * (P + 1));
  ok(P === 253 && Math.abs(f - 440) < 2, `SCC A4: period ${P}, ${f.toFixed(1)} Hz as the VGM players play it (clock ${clk})`);
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
