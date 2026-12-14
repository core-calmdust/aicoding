/* BIT8YTE — reading an NSF (or NSFe / NSF2): the file's own sound driver is run on a 6502 (io/cpu6502.js), one play
   call a frame, and every write to the sound chips is caught. The writes are what the file sounds like, exactly; from
   them each channel's state is read frame by frame (pitch, volume, duty, wave, key-on …), and io/nsfnotes.js turns
   that into notes and instruments.
     CS.nsfIn.parse(u8)            → { title, author, copyright, songs, start, names[], times[], chips, … } or throws
     CS.nsfIn.run(info, song, opt) → { frames: [[addr, value, …] per frame], len, loop, dmc: [{ bytes, … }] }
                                      the writes in the sequencer's own address form (VRC7 0x10000|reg, N163 0x20000|ram,
                                      5B 0x30000|reg), so the page's renderer can play them as they are
     CS.nsfIn.decode(run, info)    → { ch: { id: [state per frame] }, chips }
   A song ends where it repeats: the driver's RAM and the chips' registers are hashed every frame and the first state
   seen twice gives the loop; failing that, the longest tail of frames that repeats; a song that falls silent ends there. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CHIPBIT = { VRC6: 1, VRC7: 2, FDS: 4, MMC5: 8, N163: 16, '5B': 32 };
const str = (u8, a, n) => { let s = ''; for (let i = 0; i < n && u8[a + i]; i++) s += String.fromCharCode(u8[a + i]); return s.trim(); };
const utf8 = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { let s = ''; for (const c of b) s += String.fromCharCode(c); return s; } };
const u32 = (u8, a) => u8[a] | (u8[a + 1] << 8) | (u8[a + 2] << 16) | (u8[a + 3] << 24) >>> 0;

/* ---------------- the file ---------------- */
function parse(u8) {
  const tag = String.fromCharCode(...u8.subarray(0, 4));
  const o = { names: [], times: [], fades: [] };
  if (tag === 'NSFE') {
    let p = 4, data = null, info = null, bank = null;
    while (p + 8 <= u8.length) {
      const n = u32(u8, p), id = String.fromCharCode(...u8.subarray(p + 4, p + 8)), b = u8.subarray(p + 8, p + 8 + n); p += 8 + n;
      if (id === 'INFO') info = b; else if (id === 'DATA') data = b; else if (id === 'BANK') bank = b;
      else if (id === 'auth') { const s = utf8(b).split('\0'); o.title = s[0] || ''; o.author = s[1] || ''; o.copyright = s[2] || ''; }
      else if (id === 'tlbl') o.names = utf8(b).split('\0');
      else if (id === 'time') for (let i = 0; i + 4 <= b.length; i += 4) { const v = b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24); o.times.push(v); }
      else if (id === 'fade') for (let i = 0; i + 4 <= b.length; i += 4) o.fades.push(b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24));
      else if (id === 'RATE' && b.length >= 2) o.rate = b[0] | (b[1] << 8);
      else if (id === 'NEND') break;
    }
    if (!info || !data) throw new Error('nsfe');
    o.load = info[0] | (info[1] << 8); o.init = info[2] | (info[3] << 8); o.play = info[4] | (info[5] << 8);
    o.pal = info[6] & 1 && !(info[6] & 2); o.chipBits = info[7]; o.songs = info.length > 8 ? info[8] : 1; o.start = info.length > 9 ? info[9] : 0;
    o.banks = bank ? Array.from({ length: 8 }, (_, i) => bank[i] | 0) : [0, 0, 0, 0, 0, 0, 0, 0];
    o.data = data;
  } else if (tag === 'NESM' && u8[4] === 0x1A) {
    o.version = u8[5]; o.songs = u8[6]; o.start = Math.max(0, u8[7] - 1);
    o.load = u8[8] | (u8[9] << 8); o.init = u8[10] | (u8[11] << 8); o.play = u8[12] | (u8[13] << 8);
    o.title = str(u8, 14, 32); o.author = str(u8, 46, 32); o.copyright = str(u8, 78, 32);
    o.rate = u8[0x6E] | (u8[0x6F] << 8); o.banks = Array.from(u8.subarray(0x70, 0x78)); o.pal = (u8[0x7A] & 3) === 1; o.chipBits = u8[0x7B];
    let end = u8.length;
    if (o.version >= 2) {   // NSF2: the program's length, then NSFe-style chunks (names, times …) after it
      const plen = u8[0x7D] | (u8[0x7E] << 8) | (u8[0x7F] << 16);
      if (plen) {
        end = 0x80 + plen;
        const meta = metaChunks(u8.subarray(end)); Object.assign(o, { names: meta.names || o.names, times: meta.times || o.times, fades: meta.fades || o.fades });
        if (meta.auth) { o.title = meta.auth[0] || o.title; o.author = meta.auth[1] || o.author; o.copyright = meta.auth[2] || o.copyright; }
      }
    }
    o.data = u8.subarray(0x80, end);
  } else throw new Error('nsf');
  o.chips = {}; for (const k in CHIPBIT) if (o.chipBits & CHIPBIT[k]) o.chips[k] = true;
  o.banked = o.banks.some(b => b);
  o.title = o.title || ''; o.author = o.author || ''; o.copyright = o.copyright || '';
  return o;
}
function metaChunks(b) {
  const o = {}; let p = 0;
  while (p + 8 <= b.length) {
    const n = u32(b, p), id = String.fromCharCode(...b.subarray(p + 4, p + 8)), d = b.subarray(p + 8, p + 8 + n); p += 8 + n;
    if (id === 'auth') o.auth = utf8(d).split('\0');
    else if (id === 'tlbl') o.names = utf8(d).split('\0');
    else if (id === 'time') { o.times = []; for (let i = 0; i + 4 <= d.length; i += 4) o.times.push(d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)); }
    else if (id === 'fade') { o.fades = []; for (let i = 0; i + 4 <= d.length; i += 4) o.fades.push(d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24)); }
    else if (id === 'NEND') break;
  }
  return o;
}

/* ---------------- running the driver ---------------- */
function machine(info) {
  const C = info.chips, fds = !!C.FDS, data = info.data;
  const ram = new Uint8Array(0x800), hi = new Uint8Array(0xA000);   // $6000-$FFFF (FDS: all of it RAM the driver may write)
  const exram = new Uint8Array(0x400), n163 = new Uint8Array(128), fdsw = new Uint8Array(64);
  // bankswitched: 4 KB banks of the data (padded by the load address's low 12 bits); else one image at the load address
  const pad = info.load & 0xFFF;
  const setBank = (at, n) => { const o = n * 0x1000 - pad; for (let i = 0; i < 0x1000; i++) { const k = o + i; hi[at - 0x6000 + i] = k >= 0 && k < data.length ? data[k] : 0; } };
  if (info.banked) { for (let i = 0; i < 8; i++) setBank(0x8000 + i * 0x1000, info.banks[i]); if (fds) { setBank(0x6000, info.banks[6]); setBank(0x7000, info.banks[7]); } }
  else for (let i = 0; i < data.length; i++) { const a = info.load + i; if (a >= 0x6000 && a <= 0xFFFF) hi[a - 0x6000] = data[i]; }
  let writes = [], lat7 = 0, latN = 0, lat5 = 0, mulA = 0, mulB = 0;
  const M = { ram, hi, n163, fdsw };
  M.rd = a => {
    if (a < 0x2000) return ram[a & 0x7FF];
    if (a >= 0x6000) return hi[a - 0x6000];
    if (a === 0x4015) return 0;
    if (fds && a >= 0x4040 && a < 0x4080) return fdsw[a - 0x4040] | 0x40;
    if (C.N163 && a === 0x4800) { const v = n163[latN & 0x7F]; if (latN & 0x80) latN = 0x80 | ((latN + 1) & 0x7F); return v; }
    if (C.MMC5 && a === 0x5205) return (mulA * mulB) & 255;
    if (C.MMC5 && a === 0x5206) return (mulA * mulB) >> 8;
    if (C.MMC5 && a >= 0x5C00 && a < 0x6000) return exram[a - 0x5C00];
    return 0;
  };
  M.wr = (a, v) => {
    if (a < 0x2000) { ram[a & 0x7FF] = v; return; }
    if (a >= 0x4000 && a <= 0x4017) { writes.push(a, v); return; }
    if (fds && a >= 0x4040 && a <= 0x408A) { if (a < 0x4080) fdsw[a - 0x4040] = v & 63; writes.push(a, v); return; }
    if (info.banked && a >= 0x5FF8 && a <= 0x5FFF) { setBank(0x8000 + (a - 0x5FF8) * 0x1000, v); return; }
    if (info.banked && fds && (a === 0x5FF6 || a === 0x5FF7)) { setBank(0x6000 + (a - 0x5FF6) * 0x1000, v); return; }
    if (a >= 0x6000 && a < 0x8000) { hi[a - 0x6000] = v; return; }
    if (C.MMC5 && a >= 0x5000 && a <= 0x5015) { writes.push(a, v); return; }
    if (C.MMC5 && a === 0x5205) { mulA = v; return; }
    if (C.MMC5 && a === 0x5206) { mulB = v; return; }
    if (C.MMC5 && a >= 0x5C00 && a < 0x6000) { exram[a - 0x5C00] = v; return; }
    if (C.N163 && a === 0x4800) { const r = latN & 0x7F; n163[r] = v; writes.push(0x20000 | r, v); if (latN & 0x80) latN = 0x80 | ((latN + 1) & 0x7F); return; }
    if (C.N163 && a >= 0xF800) { latN = v; return; }
    if (C.VRC7 && a === 0x9010) { lat7 = v & 0x3F; return; }
    if (C.VRC7 && a === 0x9030) { writes.push(0x10000 | lat7, v); return; }
    if (C['5B'] && a >= 0xC000 && a <= 0xDFFF) { lat5 = v & 15; return; }
    if (C['5B'] && a >= 0xE000) { writes.push(0x30000 | lat5, v); return; }
    if (C.VRC6 && ((a >= 0x9000 && a <= 0x9003) || (a >= 0xA000 && a <= 0xA002) || (a >= 0xB000 && a <= 0xB002))) { writes.push(a, v); return; }
    if (fds && a < 0xE000) hi[a - 0x6000] = v;
  };
  M.take = () => { const w = writes; writes = []; return w; };
  M.hash = () => {   // the driver's whole state: its RAM, the work RAM (FDS: all the RAM it may write), the N163 sound RAM
    let h1 = 0x811C9DC5, h2 = 0x12345;
    const mix = v => { h1 = Math.imul(h1 ^ v, 16777619); h2 = Math.imul(h2 + v, 2654435761) ^ (h2 >>> 13); };
    for (let i = 0; i < 0x800; i++) mix(ram[i]);
    const top = fds ? 0x8000 : 0x2000;
    for (let i = 0; i < top; i++) if (hi[i]) mix(hi[i] + i * 256);
    if (C.N163) for (let i = 0; i < 128; i++) mix(n163[i]);
    return (h1 >>> 0).toString(36) + ':' + (h2 >>> 0).toString(36);
  };
  return M;
}

/* runs song `song` (0-based): returns its frames of writes, its length and loop (frames), and the DPCM samples it plays */
function run(info, song, opt) {
  opt = opt || {};
  const maxF = opt.maxFrames || Math.round(CS.FPS * 60 * 8), M = machine(info), cpu = new CS.CPU6502(M.rd, M.wr);
  // the NSF init: RAM cleared, the APU quiet, A = song, X = 0 (NTSC)
  for (let a = 0x4000; a < 0x4014; a++) M.wr(a, 0);
  M.wr(0x4015, 0x0F); M.wr(0x4017, 0x40);
  if (info.chips.FDS) { M.wr(0x4089, 0x80); M.wr(0x408A, 0xE8); }
  M.take();
  cpu.s = 0xFD;
  cpu.call(info.init, song, info.pal ? 1 : 0, 8e6);
  const frames = [], seen = new Map(), shadow = new Map();
  const first = M.take();
  let loop = -1, len = 0, quiet = 0, lastSound = 0;
  const shadowKey = () => { let s = ''; for (const [a, v] of shadow) s += a.toString(36) + '=' + v + ';'; return s; };
  for (let f = 0; f < maxF; f++) {
    const key = M.hash() + '|' + (f === 0 ? '' : shadowKey());
    if (f > 0 && seen.has(key)) { loop = seen.get(key); len = f; break; }
    seen.set(key, f);
    cpu.call(info.play, 0, 0, 200000);
    const w = M.take(); if (f === 0) w.unshift(...first);
    for (let i = 0; i < w.length; i += 2) shadow.set(w[i], w[i + 1]);
    frames.push(w);
    len = f + 1;
  }
  // no state seen twice (a driver that counts something forever): the writes may still repeat; the shortest period
  // that the last stretch shows, taken back as far as it holds
  if (loop < 0 && frames.length > 600) {
    const H = frames.map(w => { let h = 0x811C9DC5; for (const v of w) h = Math.imul(h ^ v, 16777619); return (h ^ w.length) >>> 0; });
    const N = H.length, W = 240;
    for (let Q = 1; Q <= N - W - 1 && Q <= 20000; Q++) {
      let ok = true; for (let i = N - W; i < N; i++) if (H[i] !== H[i - Q]) { ok = false; break; }
      if (!ok) continue;
      let st = N - W - Q; while (st > 0 && H[st - 1] === H[st - 1 + Q]) st--;
      if (N - st >= 2 * Q) { loop = st; len = st + Q; frames.length = len; }
      break;
    }
  }
  // the state repeats from `loop`; the loop is moved as early as the writes allow (a driver's counters often wrap a few
  // frames after the music does), so the repeat starts where the music does
  if (loop > 0) {
    const same = (a, b) => { const x = frames[a], y = frames[b]; if (x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
    while (loop > 1 && same(loop - 1, len - 1)) { loop--; len--; }
    if (loop === 1) { const x = frames[0].slice(first.length), y = frames[len - 1]; if (x.length === y.length && x.every((v, i) => v === y[i])) { loop = 0; len--; } }
  }
  return { frames, len, loop, mem: M, cpuBad: cpu.bad };
}


/* ---------------- what each channel does, frame by frame ---------------- */
/* The registers are followed as the chips would: the 2A03's envelopes, length counters, linear counter and sweeps
   are clocked as the frame counter does (4 quarter / 2 half frames a frame), so a driver that leans on the hardware
   (envelope decay, the sweep, a length that cuts a note) reads as it sounds. Each frame each channel gets
     { v: level 0-15 (0 = silent), p: pitch (MIDI, fractional; noise: the period index 0-15), d: duty / mode / patch,
       k: a key-on (a restart the chip itself hears: $4003 · $4007 · $400B · $400F, the VRC7 key bit, a DPCM start),
       w: the wave (FDS / N163: an id into waves), x: anything else the channel carries (VRC7 custom patch, 5B …) } */
const LEN = [10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14, 12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30];
const DMC_HZ = [4181.71, 4709.93, 5264.04, 5593.04, 6257.95, 7046.35, 7919.35, 8363.42, 9419.86, 11186.1, 12604, 13982.6, 16884.6, 21306.8, 24858, 33143.9];
const CPU = 1789773, VRC7_RATE = 3579545 / 72;
const midi = f => (f > 0 ? 69 + 12 * Math.log2(f / 440) : 0);
function decode(r, info) {
  r = Object.assign({}, r);
  const C = info.chips, nF = r.len, out = {};
  const ids = ['P1', 'P2', 'TRI', 'NOI', 'DPCM'];
  if (C.VRC6) ids.push('V1', 'V2', 'SAW');
  if (C.VRC7) for (let i = 1; i <= 6; i++) ids.push('F' + i);
  if (C.FDS) ids.push('FDS');
  if (C.MMC5) ids.push('M1', 'M2');
  if (C.N163) for (let i = 1; i <= 8; i++) ids.push('N' + i);
  if (C['5B']) ids.push('S1', 'S2', 'S3');
  for (const id of ids) out[id] = new Array(nF);
  const waves = [], waveKey = new Map(), waveId = w => { const k = w.join(','); if (!waveKey.has(k)) { waveKey.set(k, waves.length); waves.push(w.slice()); } return waveKey.get(k); };
  const samples = [], smpKey = new Map();
  const mem = r.mem;
  // 2A03
  const pul = [0, 1].map(() => ({ r: [0, 0, 0, 0], len: 0, env: 0, div: 0, start: false, sdiv: 0, srl: false, per: 0, k: false }));
  const mp = [0, 1].map(() => ({ r: [0, 0, 0, 0], len: 0, env: 0, div: 0, start: false, per: 0, k: false }));
  const tri = { r: [0, 0, 0, 0], len: 0, lin: 0, rl: false, k: false }, noi = { r: [0, 0, 0, 0], len: 0, env: 0, div: 0, start: false, k: false };
  let en = 0, men = 0;
  const dmc = { r: [0, 0, 0, 0], left: 0, k: false, smp: -1, dac: -1 };
  const vr6 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], vr7 = new Uint8Array(64), fm = Array.from({ length: 6 }, () => ({ key: false, k: false }));
  const fds = { r: new Uint8Array(16), wave: new Array(64).fill(0), mod: new Array(32).fill(0), k: false }, n163 = new Uint8Array(128), ay = new Uint8Array(16);
  let ayEnvK = false;
  const envClock = c => { if (c.start) { c.start = false; c.env = 15; c.div = c.r[0] & 15; } else if (c.div > 0) c.div--; else { c.div = c.r[0] & 15; if (c.env > 0) c.env--; else if (c.r[0] & 0x20) c.env = 15; } };
  const lenClock = (c, halt) => { if (!halt && c.len > 0) c.len--; };
  const sweepTarget = (c, i) => { const per = c.per, sh = c.r[1] & 7, ch = per >> sh; return c.r[1] & 8 ? per - ch - (i === 0 ? 1 : 0) : per + ch; };
  for (let f = 0; f < nF; f++) {
    const w = r.frames[f] || [];
    for (const c of pul) c.k = false; for (const c of mp) c.k = false; tri.k = noi.k = dmc.k = fds.k = false; dmc.cut = false; ayEnvK = false;
    for (const c of fm) c.k = false;
    for (let i = 0; i < w.length; i += 2) {
      const a = w[i], v = w[i + 1];
      if (a < 0x4004 + 4 && a >= 0x4000 && a < 0x4008) {
        const c = pul[(a - 0x4000) >> 2], k = a & 3; c.r[k] = v;
        if (k === 2) c.per = (c.per & 0x700) | v;
        if (k === 3) { c.per = (c.per & 0xFF) | ((v & 7) << 8); if (en & (1 << ((a - 0x4000) >> 2))) c.len = LEN[v >> 3]; c.start = true; c.k = true; }
        if (k === 1) c.srl = true;
      } else if (a >= 0x4008 && a < 0x400C) { tri.r[a & 3] = v; if (a === 0x400B) { if (en & 4) tri.len = LEN[v >> 3]; tri.rl = true; tri.k = true; } }
      else if (a >= 0x400C && a < 0x4010) { noi.r[a & 3] = v; if (a === 0x400F) { if (en & 8) noi.len = LEN[v >> 3]; noi.start = true; noi.k = true; } }
      else if (a >= 0x4010 && a < 0x4014) { dmc.r[a & 3] = v; if (a === 0x4011) dmc.dac = v & 127; }
      else if (a === 0x4015) {
        en = v & 31; if (!(v & 1)) pul[0].len = 0; if (!(v & 2)) pul[1].len = 0; if (!(v & 4)) tri.len = 0; if (!(v & 8)) noi.len = 0;
        if (!(v & 16)) { if (dmc.left > 0) dmc.cut = true; dmc.left = 0; }   // (cut: stopped before its end)
        else if (dmc.left <= 0) {   // a DPCM start: the sample the registers point at, read from the driver's memory now
          const ad = 0xC000 + dmc.r[2] * 64, ln = dmc.r[3] * 16 + 1, rate = dmc.r[0] & 15, loop = !!(dmc.r[0] & 0x40);
          const bytes = []; for (let j = 0; j < ln; j++) bytes.push(mem.hi[((ad + j) & 0xFFFF) - 0x6000] | 0);   // (as the bank stands at the end of the song — good enough: samples rarely move)
          const key = rate + '|' + (loop ? 1 : 0) + '|' + bytes.join(',');
          if (!smpKey.has(key)) { smpKey.set(key, samples.length); samples.push({ data: bytes, rate, loop, dac: dmc.dac >= 0 ? dmc.dac : undefined, addr: ad }); }
          dmc.smp = smpKey.get(key); dmc.k = true; dmc.left = loop ? 1e9 : ln * 8 / DMC_HZ[rate] * CS.FPS;
        }
      } else if (a >= 0x5000 && a < 0x5008) { const c = mp[(a - 0x5000) >> 2], k = a & 3; c.r[k] = v; if (k === 2) c.per = (c.per & 0x700) | v; if (k === 3) { c.per = (c.per & 0xFF) | ((v & 7) << 8); if (men & (1 << ((a - 0x5000) >> 2))) c.len = LEN[v >> 3]; c.start = true; c.k = true; } }
      else if (a === 0x5015) { men = v & 3; if (!(v & 1)) mp[0].len = 0; if (!(v & 2)) mp[1].len = 0; }
      else if (a >= 0x9000 && a <= 0xB002 && (a & 0xFFF) <= 2) vr6[(a >> 12) - 9][a & 3] = v;
      else if (a >= 0x10000 && a < 0x20000) {
        const reg = a & 0x3F; if (reg >= 0x20 && reg < 0x26) { const c = fm[reg - 0x20], key = !!(v & 0x10); if (key && !(vr7[reg] & 0x10)) c.k = true; } vr7[reg] = v;
      } else if (a >= 0x20000 && a < 0x30000) n163[a & 0x7F] = v;
      else if (a >= 0x30000) { ay[a & 15] = v; if ((a & 15) === 13) ayEnvK = true; }
      else if (a >= 0x4040 && a < 0x4080) fds.wave[a - 0x4040] = v & 63;
      else if (a >= 0x4080 && a <= 0x408A) { fds.r[a - 0x4080] = v; if (a === 0x4088 && fds.r[7] & 0x80) { fds.mod.shift(); fds.mod.push(v & 7); } }
    }
    // the state as heard this frame
    pul.forEach((c, i) => {
      const id = i ? 'P2' : 'P1', r0 = c.r[0], vol = r0 & 0x10 ? r0 & 15 : c.env, tgt = sweepTarget(c, i);
      const heard = c.len > 0 && c.per >= 8 && tgt <= 0x7FF;
      out[id][f] = { v: heard ? vol : 0, p: midi(CPU / (16 * (c.per + 1))), d: r0 >> 6, k: c.k };
    });
    {
      // while the reload flag stands, the linear counter is reloaded within the frame: what was just written decides
      const per = ((tri.r[3] & 7) << 8) | tri.r[2], heard = tri.len > 0 && per >= 2 && (tri.rl ? (tri.r[0] & 0x7F) > 0 : tri.lin > 0);
      out.TRI[f] = { v: heard ? 15 : 0, p: midi(CPU / (32 * (per + 1))), d: 0, k: tri.k };
    }
    { const r0 = noi.r[0], vol = r0 & 0x10 ? r0 & 15 : noi.env; out.NOI[f] = { v: noi.len > 0 ? vol : 0, p: noi.r[2] & 15, d: noi.r[2] >> 7, k: noi.k }; }
    out.DPCM[f] = { v: dmc.left > 0 ? 15 : 0, p: dmc.smp, d: 0, k: dmc.k, c: dmc.cut && dmc.left <= 0 };
    if (C.MMC5) mp.forEach((c, i) => { const r0 = c.r[0], vol = r0 & 0x10 ? r0 & 15 : c.env; out['M' + (i + 1)][f] = { v: c.len > 0 && c.per >= 8 ? vol : 0, p: midi(CPU / (16 * (c.per + 1))), d: r0 >> 6, k: c.k }; });
    if (C.VRC6) {
      for (let i = 0; i < 2; i++) { const R = vr6[i], per = ((R[2] & 15) << 8) | R[1], on = R[2] & 0x80 && !(R[0] & 0x80); out['V' + (i + 1)][f] = { v: on ? R[0] & 15 : 0, p: midi(CPU / (16 * (per + 1))), d: (R[0] >> 4) & 7, k: false }; }
      const R = vr6[2], per = ((R[2] & 15) << 8) | R[1], rate = R[0] & 63;
      out.SAW[f] = { v: R[2] & 0x80 ? Math.min(15, Math.round(rate * 15 / 42)) : 0, p: midi(CPU / (14 * (per + 1))), d: 0, k: false };
    }
    if (C.VRC7) for (let i = 0; i < 6; i++) {
      const hi = vr7[0x20 + i], fn = vr7[0x10 + i] | ((hi & 1) << 8), blk = (hi >> 1) & 7, key = !!(hi & 0x10), ins = vr7[0x30 + i];
      out['F' + (i + 1)][f] = { v: 15 - (ins & 15), p: fn ? midi(fn * VRC7_RATE / Math.pow(2, 19 - blk)) : 0, d: ins >> 4, k: fm[i].k, key, sus: !!(hi & 0x20), x: (ins >> 4) === 0 ? Array.from(vr7.subarray(0, 8)) : null };
    }
    if (C.FDS) {
      const R = fds.r, per = R[2] | ((R[3] & 15) << 8), halt = R[3] & 0x80, gain = R[0] & 0x80 ? R[0] & 63 : R[0] & 63;
      const mod = R[4] & 0x80 ? R[4] & 63 : 0, mf = R[6] | ((R[7] & 15) << 8);
      out.FDS[f] = { v: halt || !per ? 0 : Math.min(15, Math.round(Math.min(32, gain) * 15 / 32)), p: midi(per * CPU / 4194304), d: 0, k: false, w: waveId(fds.wave), m: mod && mf && !(R[7] & 0x80) ? { depth: mod, rate: mf, tab: fds.mod.slice() } : null };
    }
    if (C.N163) {
      const nC = ((n163[0x7F] >> 4) & 7) + 1;
      for (let i = 0; i < 8; i++) {
        const b = 0x78 - 8 * i;
        if (i >= nC) { out['N' + (i + 1)][f] = { v: 0, p: 0, d: 0, k: false }; continue; }
        const fr = n163[b] | (n163[b + 2] << 8) | ((n163[b + 4] & 3) << 16), L = 256 - (n163[b + 4] & 0xFC), off = n163[b + 6];
        const wv = []; for (let j = 0; j < Math.min(L, 64); j++) { const ad = (off + j) & 255; wv.push((n163[ad >> 1] >> ((ad & 1) * 4)) & 15); }
        out['N' + (i + 1)][f] = { v: fr ? n163[b + 7] & 15 : 0, p: fr ? midi(fr * CPU / (15 * 65536 * nC * L)) : 0, d: 0, k: false, w: waveId(wv), nC };
      }
    }
    if (C['5B']) for (let i = 0; i < 3; i++) {
      const per = ay[2 * i] | ((ay[2 * i + 1] & 15) << 8), mix = ay[7], tone = !(mix & (1 << i)), nz = !(mix & (8 << i)), vr = ay[8 + i], envm = !!(vr & 16);
      const mode = (tone ? 1 : 0) | (nz ? 2 : 0) | (envm ? 4 : 0);
      out['S' + (i + 1)][f] = { v: (tone || nz) ? (envm ? 15 : vr & 15) : 0, p: per ? midi(CPU / (32 * per)) : 0, d: mode, k: envm && ayEnvK, x: { np: ay[6] & 31, env: envm ? ay[13] & 15 : 0, ep: ay[11] | (ay[12] << 8), per } };
    }
    // the frame passes: 4 quarter frames (envelopes, the linear counter), 2 half frames (lengths, sweeps)
    for (let q = 0; q < 4; q++) {
      for (const c of pul) envClock(c); for (const c of mp) envClock(c); envClock(noi);
      if (tri.rl) tri.lin = tri.r[0] & 0x7F; else if (tri.lin > 0) tri.lin--;
      if (!(tri.r[0] & 0x80)) tri.rl = false;
      if (q & 1) {
        pul.forEach((c, i) => {
          lenClock(c, c.r[0] & 0x20);
          const s = c.r[1], tgt = sweepTarget(c, i);
          if (c.sdiv === 0 && s & 0x80 && (s & 7) && c.per >= 8 && tgt <= 0x7FF) c.per = Math.max(0, tgt);
          if (c.sdiv === 0 || c.srl) { c.sdiv = (s >> 4) & 7; c.srl = false; } else c.sdiv--;
        });
        for (const c of mp) lenClock(c, c.r[0] & 0x20);
        lenClock(tri, tri.r[0] & 0x80); lenClock(noi, noi.r[0] & 0x20);
      }
    }
    if (dmc.left > 0 && dmc.left < 1e9) dmc.left = Math.max(0, dmc.left - 1);
  }
  // a song that never repeats exactly (a vibrato that runs free, a counter): the music may still repeat; the shortest
  // period over which the channels' notes and levels (not their fine pitch) agree, taken back as far as they do
  if (r.loop < 0 && nF > 1200) {
    const K = ids.map(id => out[id].map(x => (x && x.v > 0 ? x.v * 4096 + Math.round(x.p) * 16 + (x.d & 15) : -1)));
    const W = 1200, rate = (a, b, n) => { let e = 0; for (const k of K) for (let i = 0; i < n; i++) if (k[a + i] === k[b + i]) e++; return e / (n * K.length); };
    for (let Q = 64; Q <= (nF - W) / 1; Q++) {
      if (Q * 2 > nF) break;
      if (rate(nF - W - Q, nF - W, W) < 0.95) continue;
      let st = nF - W - Q; while (st >= 64 && rate(st - 64, st - 64 + Q, 64) >= 0.85) st -= 64;
      r = Object.assign({}, r, { loop: st }); r.fakeLen = st + Q;
      break;
    }
  }
  // a song whose repeat is silent (a jingle that ends, a driver idling) ends with its last sound
  let last = -1; for (const id of ids) for (let f = nF - 1; f > last; f--) if (out[id][f] && out[id][f].v > 0) { last = f; break; }
  let len = r.fakeLen || nF, loop = r.loop;
  if (r.fakeLen) for (const id of ids) out[id].length = len;
  if (loop < 0 || last < loop) { len = Math.max(1, last + 2); loop = -1; for (const id of ids) out[id].length = len; }
  return { ch: out, ids, waves, samples, len, loop };
}

CS.nsfIn = { parse, run, machine, decode, CHIPBIT, midi };
})(typeof globalThis !== 'undefined' ? globalThis : this);
