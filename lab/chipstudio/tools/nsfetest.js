// CHIP STUDIO test: NSFe export. The chunks are well formed (INFO/BANK/RATE/auth/tlbl/time/fade/DATA/NEND) and carry the
// same program as the plain NSF; with libgme (if installed) both play the same samples, and the song names (UTF-8,
// Japanese too) and lengths come back from the NSFe.
//   node lab/chipstudio/tools/nsfetest.js [game]
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const L = require('./load.js'); const CS = L.load();
const id = process.argv[2] || 'mochi', ok = [];
const { M, Chip, g } = L.game(id); Chip.defineBank(M.insts, M.hw);
const { proj } = CS.bitbox.importGame(M, Chip, g);
proj.title = 'テスト・ぺったん'; proj.author = 'こあ'; proj.songs[0].name = '一面のうた';
const a = CS.nsf.build(proj, {}), b = CS.nsf.buildNsfe(proj, {});
const f = b.file, rd = o => f[o] | f[o + 1] << 8 | f[o + 2] << 16 | (f[o + 3] << 24 >>> 0);
ok.push(['magic NSFE', String.fromCharCode(...f.subarray(0, 4)) === 'NSFE']);
const ch = {}; let p = 4, order = [];
while (p + 8 <= f.length) { const n = rd(p), nm = String.fromCharCode(...f.subarray(p + 4, p + 8)); order.push(nm); ch[nm] = f.subarray(p + 8, p + 8 + n); p += 8 + n; if (nm === 'NEND') break; }
ok.push(['chunks ' + order.join(' '), order.join() === 'INFO,BANK,RATE,auth,tlbl,time,fade,DATA,NEND' && p === f.length]);
const I = ch.INFO, h = a.file;
ok.push(['INFO = NSF header (load/init/play, region, chips, songs)', I.length === 10 && [8, 9, 10, 11, 12, 13, 0x7A, 0x7B, 6].every((o, k) => I[k] === h[o]) && I[9] === 0]);
ok.push(['DATA = the NSF program and data', ch.DATA.length === h.length - 128 && ch.DATA.every((v, k) => v === h[128 + k])]);
ok.push(['BANK, RATE', ch.BANK.every((v, k) => v === h[0x70 + k]) && ch.RATE[0] === h[0x6E] && ch.RATE[1] === h[0x6F]]);
const strs = u => Buffer.from(u).toString('utf8').split('\0');
ok.push(['auth: UTF-8 title/author', strs(ch.auth)[0] === proj.title && strs(ch.auth)[1] === 'こあ' && strs(ch.auth)[3] === 'CHIP STUDIO']);
ok.push(['tlbl: ' + proj.songs.length + ' names', strs(ch.tlbl).slice(0, -1).join('|') === proj.songs.map(s => s.name).join('|')]);
ok.push(['time/fade per song', ch.time.length === 4 * proj.songs.length && ch.fade.length === 4 * proj.songs.length]);
// libgme: same audio, names and lengths
const has = (() => { try { cp.execSync('python3 -c "import ctypes;ctypes.CDLL(\'libgme.so.0\')"', { stdio: 'ignore' }); return true; } catch (e) { return false; } })();
if (has) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nsfe-')), fa = path.join(d, 'a.nsf'), fb = path.join(d, 'b.nsfe');
  // libgme 0.6.3 skips the RATE chunk and plays an NSFe at 16666 µs a frame: the NSF is set to that rate for the comparison
  const a2 = a.file.slice(); a2[0x6E] = 0x1A; a2[0x6F] = 0x41; fs.writeFileSync(fa, a2); fs.writeFileSync(fb, b.file);
  const py = `
import ctypes, sys, json
g = ctypes.CDLL('libgme.so.0')
for fn in ('gme_open_file', 'gme_start_track', 'gme_play', 'gme_track_info'): getattr(g, fn).restype = ctypes.c_char_p
class TI(ctypes.Structure): _fields_ = [('length', ctypes.c_int), ('intro_length', ctypes.c_int), ('loop_length', ctypes.c_int), ('play_length', ctypes.c_int), ('i4', ctypes.c_int * 12), ('system', ctypes.c_char_p), ('game', ctypes.c_char_p), ('song', ctypes.c_char_p), ('author', ctypes.c_char_p), ('copyright', ctypes.c_char_p), ('comment', ctypes.c_char_p), ('dumper', ctypes.c_char_p)]
out = {}
for fn in sys.argv[1:]:
    emu = ctypes.c_void_p(); assert not g.gme_open_file(fn.encode(), ctypes.byref(emu), 44100)
    n = g.gme_track_count(emu); tr = []
    for t in range(n):
        ip = ctypes.POINTER(TI)(); g.gme_track_info(emu, ctypes.byref(ip), t); i = ip.contents
        tr.append([i.length, (i.song or b'').decode('utf8', 'replace'), (i.game or b'').decode('utf8', 'replace')]); g.gme_free_info(ip)
    g.gme_start_track(emu, 0); buf = (ctypes.c_short * 4096)(); s = 0; h = 0
    for k in range(110):
        g.gme_play(emu, 4096, buf)
        for v in buf: h = (h * 31 + v) & 0xFFFFFFFF; s += abs(v)
    out[fn] = [tr, h, s]
print(json.dumps(out))`;
  fs.writeFileSync(path.join(d, 'q.py'), py);
  const R = JSON.parse(cp.execFileSync('python3', ['-I', path.join(d, 'q.py'), fa, fb]).toString());
  const A = R[fa], B = R[fb];
  ok.push([`libgme: same audio for 10 s as the NSF at the same rate (sum ${A[2]})`, A[1] === B[1] && A[2] > 0]);
  ok.push(['libgme: names from the NSFe (' + B[0][0][1] + ')', B[0].length === proj.songs.length && B[0][0][1] === '一面のうた' && B[0][0][2] === proj.title]);
  ok.push(['libgme: lengths from the NSFe', B[0].every((t, k) => Math.abs(t[0] - Math.round(b.info[k].secs * 1000)) <= 1)]);
  fs.rmSync(d, { recursive: true });
} else console.log('(libgme not found: audio check skipped)');
let bad = 0; for (const [nm, v] of ok) { console.log((v ? 'ok  ' : 'FAIL') + ' ' + nm); if (!v) bad++; }
process.exit(bad ? 1 : 0);
