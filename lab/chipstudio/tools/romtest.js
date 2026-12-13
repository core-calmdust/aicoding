// CHIP STUDIO test: .nes ROM export (CS.nesrom). The ROM runs in the site's NES emulator (arcade/retro/nes/nes.js) and,
// frame by frame, writes to the sound registers exactly what the sequencer writes (2A03 alone on UxROM, VRC6 on its
// board): the song picked with the pad, past its loop point. The other boards (VRC7, MMC5, N163, 5B) are checked the same
// way with FCEUX when it is installed (/usr/games/fceux, run under xvfb-run). Then what cannot go on a cartridge is refused.
//   node lab/chipstudio/tools/romtest.js [game]
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const L = require('./load.js'); const CS = L.load();
if (!globalThis.atob) globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');
const id = process.argv[2] || 'mochi', ok = [];
const base = () => { const { M, Chip, g } = L.game(id); return CS.normalize(CS.bitbox.importGame(M, Chip, g).proj); };
global.window = global; require(path.join(L.ROOT, 'arcade/retro/nes/nes.js')); const NES = global.RetroNES;
// the CPU writes a frame's register writes become (VRC7, N163 and 5B through their address / data ports)
const cpu = w => { const o = []; for (let i = 0; i < w.length; i += 2) { const a = w[i], v = w[i + 1] & 255;
  if (a >= 0x30000) o.push(0xC000, a & 0xFF, 0xE000, v); else if (a >= 0x20000) o.push(0xF800, a & 0x7F, 0x4800, v); else if (a >= 0x10000) o.push(0x9010, a & 0x3F, 0x9030, v); else o.push(a, v); } return o; };
const expect = (proj, r, k) => { const P2 = Object.assign({}, proj, { chips: r.chip !== '2A03' ? { [r.chip]: proj.chips[r.chip] } : {} }); const F = CS.songFrames(P2, proj.songs[k]); return { out: F.out.map(cpu), loop: F.loop }; };
function compare(log, E, from) {
  const key = a => a.join(','); let st = -1; from = Math.max(0, from); for (let f = from; f < from + 8 && f < log.length; f++) if (key(log[f]) === key(E.out[0])) { st = f; break; }
  if (st < 0) return { n: 0, bad: 1 };
  let n = 0, bad = 0;
  for (let i = 0; st + i < log.length; i++) { const fi = i < E.out.length ? i : E.loop + (i - E.out.length) % (E.out.length - E.loop); n++; if (key(E.out[fi]) !== key(log[st + i])) bad++; }
  return { n, bad };
}
function runNes(r, k, frames) {
  const nes = new NES(new Uint8Array(r.file)), log = []; let cur = [];
  const aud = a => (a >= 0x4000 && a <= 0x4017 && a !== 0x4014 && a !== 0x4016) || (r.mapper === 24 && a >= 0x9000 && a <= 0xB002 && (a & 0xFFF) <= 2);
  const ow = nes.wr.bind(nes); nes.wr = (a, v) => { if (aud(a)) cur.push(a, v); return ow(a, v); };
  const run = (m, n) => { for (let i = 0; i < n; i++) { nes.setButtons(0, m); nes.runFrame(); log.push(cur); cur = []; } };
  run(0, 20); for (let j = 0; j < k; j++) { run(0x80, 2); run(0, 2); } const t0 = log.length; run(1, 2); run(0, frames);
  return { log, t0, nes };
}
// 2A03 alone (UxROM) and VRC6
{
  const p = base(), r = CS.nesrom.build(p, {}), k = Math.min(2, p.songs.length - 1);
  const E = expect(p, r, k), R = runNes(r, k, Math.min(E.out.length + 600, 4200)), c = compare(R.log, E, R.t0);
  ok.push([`VRC6 board (mapper ${r.mapper}, ${r.size >> 10} KB, data ${Math.round(r.bytes / r.plain * 100)}%): song ${k + 1} writes the same in ${c.n} frames`, r.mapper === 24 && c.n > E.out.length && !c.bad]);
  const lit = new Set(); for (let i = 0; i < R.nes.image.length; i++) lit.add(R.nes.image[i]); ok.push(['the screen draws (' + lit.size + ' colours)', lit.size >= 4]);
  const q = base(); q.chips = {}; for (const s of q.songs) for (const ch in s.tracks) { const C = CS.CH.find(x => x.id === ch); if (!C || C.chip !== '2A03') s.tracks[ch].notes = []; }
  const r2 = CS.nesrom.build(q, {}), E2 = expect(q, r2, 0), R2 = runNes(r2, 0, Math.min(E2.out.length + 300, 4200)), c2 = compare(R2.log, E2, R2.t0);
  ok.push([`2A03 alone on UxROM (mapper ${r2.mapper}, ${r2.size >> 10} KB): ${c2.n} frames the same`, r2.mapper === 2 && c2.n > E2.out.length && !c2.bad]);
}
// the other boards, with FCEUX
const FCE = '/usr/games/fceux', haveX = (() => { try { cp.execSync('command -v xvfb-run', { stdio: 'ignore' }); return true; } catch (e) { return false; } })();
for (const chip of ['VRC7', 'MMC5', 'N163', '5B']) {
  const p = base(); p.songs = [p.songs[0]];
  const tgt = { VRC7: ['F1', 'F2', 'F3'], MMC5: ['M1', 'M2'], N163: ['N1', 'N2', 'N3'], '5B': ['S1', 'S2', 'S3'] }[chip], fam = { VRC7: 'fm', MMC5: 'pulse', N163: 'n163', '5B': 'ay' }[chip];
  p.insts.push(CS.newInst(p, fam)); const ii = p.insts.length - 1, s = p.songs[0], src = ['V1', 'V2', 'SAW'].map(c => s.tracks[c]);
  ['V1', 'V2', 'SAW'].forEach(c => delete s.tracks[c]); tgt.forEach((c, k) => { s.tracks[c] = { notes: (src[k] ? src[k].notes : []).map(n => Object.assign({}, n, { i: ii })) }; });
  p.chips = { [chip]: chip === 'N163' ? 4 : true };
  const r = CS.nesrom.build(p, {});
  if (process.env.NOFCE || !fs.existsSync(FCE) || !haveX) { ok.push([`${chip}: built (mapper ${r.mapper}); FCEUX not installed, not run`, r.mapper > 0]); continue; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'romtest-')), rom = path.join(dir, chip + '.nes'), logf = path.join(dir, 'w.log'), E = expect(p, r, 0), nf = Math.min(E.out.length + 200, 2400);
  fs.writeFileSync(rom, Buffer.from(r.file));
  fs.writeFileSync(path.join(dir, 'w.lua'), `local out = io.open(${JSON.stringify(logf)}, "w"); local cur = {}
local function hk(a, n) memory.registerwrite(a, n, function(addr, size, val) cur[#cur+1] = string.format("%X:%X", addr, val or 0) end) end
hk(0x4000, 0x18); hk(0x5000, 0x16); hk(0x9010, 1); hk(0x9030, 1); hk(0xF800, 1); hk(0x4800, 1)${chip === '5B' ? '; hk(0xC000, 1); hk(0xE000, 1)' : ''}
for f = 1, ${nf} do emu.frameadvance(); out:write(table.concat(cur, " "), "\\n"); cur = {} end
out:close(); emu.exit()`);
  try { cp.execFileSync('xvfb-run', ['-a', FCE, '--loadlua', path.join(dir, 'w.lua'), rom], { stdio: 'ignore', timeout: 240000 }); } catch (e) {}
  const log = fs.existsSync(logf) ? fs.readFileSync(logf, 'utf8').trim().split('\n').map(l => l ? l.split(' ').map(x => x.split(':').map(h => parseInt(h, 16))).filter(q => q[0] !== 0x4014 && q[0] !== 0x4016).flat() : []) : [];
  const c = compare(log, E, 0);
  ok.push([`${chip} board (mapper ${r.mapper}) in FCEUX: ${c.n} frames the same`, c.n > E.out.length && !c.bad]);
  fs.rmSync(dir, { recursive: true, force: true });
}
// what a cartridge cannot hold
const err = f => { try { f(); return ''; } catch (e) { return e.message; } };
{ const p = base(); p.songs[0].tracks.FDS = { notes: [{ t: 0, d: 10, p: 60, v: 100, i: 0 }] }; p.chips.FDS = true; ok.push(['FDS refused', err(() => CS.nesrom.build(p, {})) === 'ROM:FDS']); }
{ const p = base(); p.songs[0].tracks.F1 = { notes: [{ t: 0, d: 10, p: 60, v: 100, i: 0 }] }; p.chips.VRC7 = true; ok.push(['two expansion chips refused', /^ROM:MULTI:/.test(err(() => CS.nesrom.build(p, {})))]); }
{ const { M, Chip, g } = L.game('zeppelin'); const p = CS.normalize(CS.bitbox.importGame(M, Chip, g).proj); const m = err(() => CS.nesrom.build(p, {})); ok.push(['too long for VRC6 refused with sizes: ' + m, /^ROM:LONG:\d+:\d+:24$/.test(m)]);
  const r = CS.nesrom.build(p, { songs: [6] }); ok.push([`one long song of it fits (${r.size >> 10} KB)`, r.mapper === 24]); }
let bad = 0; for (const [t, v] of ok) { console.log((v ? 'ok   ' : 'FAIL ') + t); if (!v) bad++; }
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
