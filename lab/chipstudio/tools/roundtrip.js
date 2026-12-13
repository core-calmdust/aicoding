// CHIP STUDIO test: every BITBOX game's songs → the studio → music.js again → BITBOX's compiler. The notes the game plays
// must come out the same (time, pitch, gate, instrument macros, volume, effects, loop, length).
//   node lab/chipstudio/tools/roundtrip.js [game ...]
const vm = require('vm');
const L = require('./load.js'); const CS = L.load();
const ids = process.argv.slice(2).length ? process.argv.slice(2) : CS.BB_GAMES.map(g => g[0]);
let bad = 0;
for (const id of ids) {
  const { M, Chip, g, sb } = L.game(id);
  Chip.defineBank(M.insts, M.hw);
  const orig = {}; for (const k in M.songs) orig[k] = Chip.compileSong(M.songs[k], Chip.bank);
  const oI = M.insts.slice();
  const { proj } = CS.bitbox.importGame(M, Chip, g);
  const ex = CS.bitbox.exportGame(proj);
  const sb2 = { window: {} }; sb2.window = sb2; vm.createContext(sb2); vm.runInContext(ex.text, sb2);
  const M2 = sb2[g[1]];
  Chip.defineBank(M2.insts, M2.hw);
  const key = (I, e) => { const i = I[e[3]]; const z = v => v == null || v === -1 ? null : v; return JSON.stringify([e[0], e[1], e[2], i.vol, z(i.loop), z(i.rel), i.arp, z(i.arpLoop), i.pit, z(i.pitLoop), i.duty, z(i.dutyLoop), i.d == null ? 2 : i.d, i.mode || 0, e[4], e[5], e[6], e[7], e[8], e[9]]); };
  let n = 0, diff = 0;
  for (const k in M.songs) {
    const a = orig[k], b = Chip.compileSong(M2.songs[k], Chip.bank);
    if (a.len !== b.len || a.loop !== b.loop) { console.log(id, k, 'len/loop', a.len, b.len, a.loop, b.loop); diff++; }
    for (let c = 0; c < 8; c++) {
      // the game: of notes that start on the same tick only the last sounds
      const dedup = ev => { const m = new Map(); for (const e of ev) m.set(e[0], e); return [...m.values()]; };
      const A = dedup(a.ch[c]).map(e => key(oI, e)), B = dedup(b.ch[c]).map(e => key(M2.insts, e));
      n += A.length;
      for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) { if (diff < 6) console.log(id, k, c, i, A[i], '\n   ', B[i]); diff++; break; }
    }
  }
  console.log(id.padEnd(9), Object.keys(M.songs).length, 'songs', n, 'notes', diff ? diff + ' DIFF' : 'same', ex.warn.length ? 'warn ' + ex.warn.length : '', (ex.text.length / 1024 | 0) + ' KB');
  if (diff) bad++;
}
process.exit(bad ? 1 : 0);
