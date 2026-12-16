// BIT8YTE: writes js/core/demo-zep.js, the Famicom demo — IRON ZEPPELIN's stage 4 from BITBOX (bitbox/games/zeppelin/music.js),
// imported as the BITBOX import does it, with only the instruments the song plays (the samples all kept: the DPCM notes name them).
//   node lab/chipstudio/tools/demozep.js   (run again when the game's music changes)
const fs = require('fs'), path = require('path');
const L = require('./load.js'); const CS = L.load();
const G = L.game('zeppelin'), { proj } = CS.bitbox.importGame(G.M, G.Chip, G.g);
const s = proj.songs.find(x => x.name === 'st4'), map = new Map(), insts = [];
for (const id in s.tracks) for (const n of s.tracks[id].notes) if (!map.has(n.i)) { map.set(n.i, insts.length); insts.push(proj.insts[n.i]); }
const tracks = {};
for (const id in s.tracks) tracks[id] = s.tracks[id].notes.map(n => { const a = [n.t, n.d, n.p, n.v, map.get(n.i)]; if (n.fx) a.push(n.fx); return a; });
const data = { title: 'IRON ZEPPELIN — Stage 4', chips: proj.chips, insts, samples: proj.samples, song: { name: 'zeppelin4', t16: s.t16, bar: s.bar, len: s.len, loop: s.loop, tracks } };
const out = '/* BIT8YTE — the Famicom demo: IRON ZEPPELIN (BITBOX), stage 4. Written by tools/demozep.js from bitbox/games/zeppelin/music.js: do not edit. */\n' +
  '(function (G) { const CS = G.CS || (G.CS = {}); CS.DEMO_ZEP = ' + JSON.stringify(data) + ';\n})(typeof globalThis !== \'undefined\' ? globalThis : this);\n';
fs.writeFileSync(path.join(L.HERE, 'js/core/demo-zep.js'), out);
console.log('js/core/demo-zep.js', (out.length / 1024).toFixed(0) + ' KB,', insts.length, 'instruments,', (s.len / CS.FPS).toFixed(1) + ' s');
