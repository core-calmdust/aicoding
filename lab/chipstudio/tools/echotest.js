// CHIP STUDIO test: an echo channel (track.echo) plays another channel's notes later and softer; the BITBOX export
// writes those repeats out as plain notes, so the game plays the same register writes.
//   node lab/chipstudio/tools/echotest.js
const vm = require('vm');
const L = require('./load.js'); const CS = L.load();
const { Chip } = L.game('mochi');
const p = CS.newProject(), s = p.songs[0]; s.len = 96 * 4; s.loop = 0;
s.tracks = {}; for (const c of CS.CH) s.tracks[c.id] = { notes: [] };
const P1 = s.tracks.P1;
[[0, 60], [24, 64], [48, 67], [60, 72], [96, 71], [192, 69]].forEach(([t, q]) => P1.notes.push({ t, d: 20, p: q, v: 110, i: 0 }));
[64, 67].forEach(q => P1.notes.push({ t: 288, d: 40, p: q, v: 100, i: 0 }));       // a chord echoes as a chord
s.tracks.P2 = { notes: [{ t: 0, d: 10, p: 40, v: 100, i: 0 }], echo: { src: 'P1', delay: 18, taps: 3, fade: 50, tr: 12, inst: -1 } };
s.tracks.TRI = { notes: [], echo: { src: 'NOI', delay: 6 } };                       // a noise part cannot echo on the triangle
s.tracks.V1 = { notes: [], echo: { src: 'V2' } }; s.tracks.V2 = { notes: [], echo: { src: 'V1' } };   // a loop is refused
const E = CS.trackNotes(s, 'P2');
const ok = [];
ok.push(['own notes are not played', !E.some(n => n.p === 40)]);
ok.push(['first repeat: 18 ticks later, an octave up, half the volume', E.some(n => n.t === 18 && n.p === 72 && Math.abs(n.ea - 0.5) < 1e-9)]);
ok.push(['a repeat cuts the one before it', E.every((n, k) => k + 1 >= E.length || E[k + 1].t === n.t || n.t + n.d <= E[k + 1].t)]);
ok.push(['repeats on one tick keep the earlier one', new Set(E.map(n => n.t + ':' + n.p)).size === E.length && E.filter(n => n.t === 60).every(n => n.ea === 0.25)]);
ok.push(['the chord echoes as a chord', E.filter(n => n.t === 306).length === 2]);
ok.push(['nothing past the end', E.every(n => n.t < s.len)]);
ok.push(['noise cannot echo on the triangle', CS.trackNotes(s, 'TRI').length === 0]);
ok.push(['an echo loop plays nothing', CS.trackNotes(s, 'V1').length === 0 && CS.trackNotes(s, 'V2').length === 0]);
const c = CS.compile(p, s); const e18 = c.ch.P2.find(e => e[0] === 18), e0 = c.ch.P1.find(e => e[0] === 0);
ok.push(['volume fades in the events', e18 && e0 && e18[4] === Math.round(e0[4] * 0.5)]);
// BITBOX: same writes after export and import
const regs = (proj, song) => CS.songFrames(proj, song).out.map(w => w.join(','));
const A = regs(p, s), ex = CS.bitbox.exportGame(p, { global: 'T' });
const sb = { window: {} }; sb.window = sb; vm.createContext(sb); vm.runInContext(ex.text, sb);
const back = CS.bitbox.importGame(sb.T, Chip, null).proj, B = regs(CS.normalize(back), back.songs[0]);
let bad = 0; for (let f = 0; f < Math.max(A.length, B.length); f++) if (A[f] !== B[f]) bad++;
ok.push(['BITBOX export plays the same writes (' + A.length + ' frames)', bad === 0]);
let fail = 0; for (const [nm, v] of ok) { console.log(v ? 'ok  ' : 'FAIL', nm); if (!v) fail++; }
process.exit(fail ? 1 : 0);
