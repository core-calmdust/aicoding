// PETTANTAN! (NEOGEO) — finding HOW TO PLAY's pads (src/howto.c, data/howto.txt) on the site's NEOGEO core.
//   HTREC=1 OUT=/tmp/rec.neo sh build.sh                     (the test build: one lesson, its pad from RAM)
//   node tools/howto-rec.js /tmp/rec.neo build/rom.elf          each lesson of data/howto.txt: done in time?
//   node tools/howto-rec.js /tmp/rec.neo build/rom.elf 4 "80 -;28 R;14 RJ;6 R" [shot,shot]   try a pad for lesson 4
//     (V=1 prints Pyon every 10 frames; shots go to /tmp/howto-<lesson>-<frame>.png)
// The lesson is started from the attract as the demonstration starts it (a state kept in /tmp per lesson), the pad
// is written to ht_buf, and the frames are the game's own (one step a frame of the game, as the cartridge plays it).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '../../..'), NG = require(ROOT + '/arcade/retro/ng.js'), png = require(ROOT + '/megadrive/mochi/tools/png.js');
const [rom, elf, lesS, planS, shotS] = process.argv.slice(2);
const sym = {}; for (const ln of execSync('m68k-linux-gnu-nm ' + elf).toString().split('\n')) { const m = /^([0-9a-f]+) \w (\w+)$/.exec(ln); if (m) sym[m[2]] = parseInt(m[1], 16) - 0x100000; }
const SA = sym.S, HT = sym.ht_on, REC = sym.ht_rec, BUF = sym.ht_buf;
if (BUF == null) throw Error('not an HTREC=1 build');
// State offsets (game.h): mode 0, t 4, P.x 84, P.y 88, got 28.., tut_i 2980, tut_ok 2981
const BIT = { U: 1, D: 2, L: 4, R: 8, J: 0x10, F: 0x40 };
const enc = s => { const o = []; for (const x of s.split(';').map(t => t.trim()).filter(Boolean)) { const [n, b = '-'] = x.split(/\s+/); let k = 0; for (const ch of b) if (ch !== '-') k |= BIT[ch]; for (let l = +n; l > 0; l -= 255) o.push(Math.min(255, l), k); } o.push(0, 0); return o; };
const lessons = () => { const L = []; let cur; for (const ln of fs.readFileSync(path.join(__dirname, '../data/howto.txt'), 'utf8').split('\n')) { const t = ln.replace(/#.*/, '').trim(); if (!t) continue; const m = /^lesson\s+(\d+)$/.exec(t); if (m) { cur = L[+m[1] - 1] = []; continue; } cur.push(t); } return L.map(a => a.join(';')); };
async function run(les, plan, shots) {
  const M = await NG.create(fs.readFileSync(ROOT + '/arcade/retro/ng/ngcore.wasm'), new Uint8Array(fs.readFileSync(ROOT + '/arcade/retro/ng/calmbios-aes.zip')), new Uint8Array(fs.readFileSync(rom)));
  const r = () => M.ram(), s32 = a => { const m = r(); return m[a] << 24 | m[a + 1] << 16 | m[a + 2] << 8 | m[a + 3]; };
  const st = () => ({ mode: r()[SA], ti: r()[SA + 2980], ok: r()[SA + 2981], x: (s32(SA + 84) / 256).toFixed(1), y: (s32(SA + 88) / 256).toFixed(1), got: [...r().slice(SA + 28, SA + 40)].filter(Boolean).length, ht: r()[HT] });
  const snap = '/tmp/howto-snap' + les + '.bin';
  if (fs.existsSync(snap) && fs.statSync(snap).mtimeMs > fs.statSync(rom).mtimeMs) M.unsnap(new Uint8Array(fs.readFileSync(snap)));
  else {
    // a card in free play (the DIP card: DIP1 + factory settings), the title runs out into the lesson
    let f = 0; for (; f < 5000; f++) { if (f === 100) r()[REC] = les; M.setButtons(0, 0); M.runFrame(); if (r()[HT] && r()[SA + 2980] === les) break; }
    if (f >= 5000) throw Error('the demonstration never started');
    fs.writeFileSync(snap, M.snap());
  }
  const b = enc(plan); r().set(b, BUF);
  let okAt = -1, clear = -1;
  for (let i = 0; i < 1500; i++) {
    M.setButtons(0, 0); M.runFrame(); const s = st();
    if (s.ok && okAt < 0) okAt = i; if (s.mode === 13 && clear < 0) clear = i;   // M_CLEAR: the last lesson
    if (process.env.V && i % 10 === 0) console.log(i, JSON.stringify(s));
    if (shots.includes(i)) { const fb = M.frame(), rgb = Buffer.alloc(320 * 224 * 3); for (let k = 0; k < 320 * 224; k++) { rgb[k * 3] = fb[k * 4]; rgb[k * 3 + 1] = fb[k * 4 + 1]; rgb[k * 3 + 2] = fb[k * 4 + 2]; } png.write(`/tmp/howto-${les + 1}-${i}.png`, 320, 224, rgb); }
    if (s.mode === 12) return { les: les + 1, miss: i };   // M_DYING
    if (!s.ht || s.ti !== les) break;
  }
  return { les: les + 1, ok: okAt, clear, frames: b.filter((_, i) => !(i & 1)).reduce((a, n) => a + n, 0) };
}
(async () => {
  if (lesS) console.log(await run(+lesS - 1, planS || '', (shotS || '').split(',').filter(Boolean).map(Number)));
  else { const L = lessons(); for (let i = 0; i < 10; i++) console.log(await run(i, L[i] || '', [])); }
})();
