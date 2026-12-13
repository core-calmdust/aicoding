// CHIP STUDIO test: chords (notes on one tick of one channel) play as a fast arpeggio, and the BITBOX export bakes that
// arpeggio into an instrument so the game plays the very same register writes.
//   node lab/chipstudio/tools/chordtest.js
const vm = require('vm');
const L = require('./load.js'); const CS = L.load();
const { Chip } = L.game('mochi');
const M = CS.mac, p = CS.newProject();
p.insts[0].layers.forEach(Ly => { Ly.cspd = 2; Ly.cdir = 2; });          // Lead: its own arp macro on the accent layer + a chord, 2 frames a step, up-down
const s = p.songs[0]; s.len = 96 * 4; s.loop = 0;
s.tracks.P1 = { notes: [] }; s.tracks.V1 = { notes: [] };
const chord = (tr, t, ps, d, v, i) => ps.forEach(q => tr.notes.push({ t, d, p: q, v, i }));
chord(s.tracks.P1, 0, [60, 64, 67], 40, 110, 0); chord(s.tracks.P1, 48, [57, 60, 64, 69], 30, 80, 0); chord(s.tracks.P1, 96, [62], 20, 100, 0);
chord(s.tracks.P1, 144, [55, 59, 62, 65], 60, 40, 0);
chord(s.tracks.V1, 0, [48, 55], 90, 100, 6); chord(s.tracks.V1, 192, [50, 53, 57], 90, 100, 1);
// what the sequencer writes for a channel set
const regs = (proj, song) => CS.songFrames(proj, song).out.map(w => w.join(','));
const A = regs(p, s);
const ex = CS.bitbox.exportGame(p, { global: 'T' });
const sb = { window: {} }; sb.window = sb; vm.createContext(sb); vm.runInContext(ex.text, sb);
const back = CS.bitbox.importGame(sb.T, Chip, null).proj;
const B = regs(CS.normalize(back), back.songs[0]);
let bad = 0; for (let f = 0; f < Math.max(A.length, B.length); f++) if (A[f] !== B[f]) { if (bad < 3) console.log('frame', f, '\n ', A[f], '\n ', B[f]); bad++; }
// the arpeggio really moves: P1's period changes within the first chord
const per = []; for (let f = 1; f < 12; f++) { const m = /16386,(\d+)/.exec(A[f]); if (m) per.push(+m[1]); }
console.log('chord frames', A.length, 'differ after BITBOX export', bad, '· P1 period writes in the first chord:', per.join(' '), ex.warn.length ? 'warn ' + ex.warn : '');
process.exit(bad || per.length < 3 ? 1 : 0);
