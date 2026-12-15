#!/usr/bin/env node
// Keep arcade/retro/games.js nearRam in step with a ぺったんたん！ cartridge just built: the work-RAM offset of the mark the
// ROM writes for the phone's touch lever ('T' 'N', near, a count; arcade/retro/app.js readNear). Called by each port's
// build.sh with the address its map gives; prints a line only when the value changes (then bump games.js ?v in
// arcade/retro/index.html).
//   node tools/retro-near.js <game id> <address as the map gives it> <work RAM base>
const fs = require('fs'), path = require('path');
const [id, addrS, baseS] = process.argv.slice(2);
if (!id || !addrS) { console.error('usage: retro-near.js <id> <addr> [base]'); process.exit(2); }
const off = parseInt(addrS, 16) - parseInt(baseS || '0', 16);
if (!(off >= 0 && off < 0x10000)) { console.error('retro-near: bad address ' + addrS); process.exit(1); }
const f = path.join(__dirname, '..', 'arcade', 'retro', 'games.js');
const src = fs.readFileSync(f, 'utf8');
const at = src.indexOf(`id: '${id}'`);
if (at < 0) { console.error('retro-near: no ' + id + ' in games.js'); process.exit(1); }
const re = /nearRam: 0x[0-9a-fA-F]+/g; re.lastIndex = at;
const m = re.exec(src), next = src.indexOf("id: '", at + 5);
if (!m || (next >= 0 && m.index > next)) { console.error('retro-near: no nearRam for ' + id); process.exit(1); }
const val = 'nearRam: 0x' + off.toString(16).padStart(4, '0');
if (m[0] !== val) {
  fs.writeFileSync(f, src.slice(0, m.index) + val + src.slice(m.index + m[0].length));
  console.log(`games.js ${id}: ${m[0]} -> ${val} (bump games.js ?v in arcade/retro/index.html)`);
}
