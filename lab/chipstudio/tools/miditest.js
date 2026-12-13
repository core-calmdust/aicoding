// MIDI file check: every BITBOX song (and the tempo-map test songs) written as a .mid, read back and placed on the
// same channels must give the same notes (start, length, pitch, velocity) and the same tempo map; plus the tempo
// conversion (whole frames, grooves) and the drum mapping. Pass .mid paths to read real files instead.
//   node lab/chipstudio/tools/miditest.js [file.mid …]
const L = require('./load.js'), CS = L.load(), fs = require('fs'), path = require('path');
let fail = 0;
const ok = (name, v) => { if (!v) fail++; console.log((v ? 'ok   ' : 'FAIL ') + name); };

function back(P, s) {
  const bin = CS.smf.write(P, s), M = CS.smf.read(bin);
  // the written tracks are named by channel: map each back to it, with each note's own instrument restored after
  const map = CS.smf.guess(M, P);
  const r = CS.smf.toSong(M, P, map, null, s.name);
  return { bin, M, r };
}
function same(P, s, label) {
  const { bin, r } = back(P, s), s2 = r.song;
  let bad = 0, tot = 0, first = '';
  for (const c of CS.channels(P)) {
    if (c.kind === 'noise' || c.kind === 'dpcm') continue;   // drums go through GM drum notes: not one to one
    const A = ((s.tracks[c.id] || {}).notes || []).filter(n => n.t < s.len).map(n => [n.t, Math.min(n.d, s.len - n.t), n.p, Math.max(1, n.v | 0)].join()).sort();
    const B = ((s2.tracks[c.id] || {}).notes || []).map(n => [n.t, n.d, n.p, n.v].join()).sort();
    tot += A.length; const n = Math.max(A.length, B.length);
    for (let i = 0; i < n; i++) if (A[i] !== B[i]) { bad++; if (!first) first = c.id + ' ' + A[i] + ' → ' + B[i]; }
  }
  const eff = x => (x.groove && x.groove.length ? 0 : x.t16);
  const tmA = JSON.stringify([eff(s), s.groove || null, s.tempo || null, s.bar]), tmB = JSON.stringify([eff(s2), s2.groove || null, s2.tempo || null, s2.bar]);
  if (tmA !== tmB) { bad++; first = first || 'tempo ' + tmA + ' → ' + tmB; }
  return { bad, tot, first, size: bin.length };
}

const files = process.argv.slice(2);
if (files.length) {
  for (const f of files) {
    const M = CS.smf.read(new Uint8Array(fs.readFileSync(f))), P = CS.newProject(); P.chips = { VRC6: true };
    const map = CS.smf.guess(M, P), r = CS.smf.toSong(M, P, map, null, path.basename(f));
    console.log(path.basename(f), 'format', M.format, 'ppq', M.ppq, 'tempos', M.tempos.length, 'parts', M.parts.length);
    for (const p of M.parts) console.log('   ', p.key.padEnd(6), (p.name || '').slice(0, 20).padEnd(20), 'prog', String(p.program).padStart(3), 'notes', String(p.notes.length).padStart(5), 'poly', p.poly, 'range', p.lo + '-' + p.hi, p.drums ? 'drums' : '', '→', map[p.key] || '—');
    console.log('   song t16', r.song.t16, 'groove', JSON.stringify(r.song.groove || null), 'changes', (r.song.tempo || []).length, 'bar', r.song.bar, 'len', r.song.len, 'warn', r.warn.join(','));
  }
} else {
  // tempo → frames per 16th
  const tf = bpm => CS.smf.t16Of(60e6 / bpm);
  ok('150 BPM → 6 frames a 16th', tf(150.2).t16 === 6);
  ok('120 BPM → a groove 8 7 (7.5 frames)', JSON.stringify(tf(120.2).groove) === '[8,7]');
  ok('100 BPM → 9 frames', tf(100.2).t16 === 9);
  ok('140 BPM → a 3-step groove averaging 6.43', (() => { const g = tf(140).groove; return g && Math.abs(g.reduce((a, b) => a + b, 0) / g.length - 15 * CS.FPS / 140) < 0.15; })());
  // every BITBOX game's songs
  for (const g of CS.BB_GAMES) {
    const { M, Chip } = L.game(g[0]); const P = CS.normalize(CS.bitbox.importGame(M, Chip, g).proj);
    let bad = 0, tot = 0, first = '', size = 0;
    for (const s of P.songs) { const r = same(P, s); bad += r.bad; tot += r.tot; size += r.size; if (!first && r.first) first = s.name + ': ' + r.first; }
    if (bad) fail++;
    console.log((bad ? 'DIFF ' + bad : 'same').padEnd(8), g[0].padEnd(9), String(P.songs.length).padStart(2), 'songs', String(tot).padStart(5), 'notes', Math.round(size / 1024) + ' KB', first);
  }
  // a song with grooves and tempo changes, a chord, a 3/4 bar
  const P = CS.newProject(), s = P.songs[0];
  s.t16 = 7; s.groove = [8, 7]; s.bar = 12; s.tempo = [{ at: 24, t16: 6 }, { at: 48, groove: [7, 7, 6] }]; s.len = CS.TM(s).at(96);
  const T = CS.TM(s); s.tracks = { P1: { notes: [0, 4, 8, 24, 30, 48, 50].map((x, k) => ({ t: T.at(x), d: T.at(x + 2) - T.at(x), p: 60 + k, v: 40 + k * 10, i: 0 })) }, P2: { notes: [60, 64, 67].map(p => ({ t: T.at(12), d: T.at(18) - T.at(12), p, v: 100, i: 1 })) } };
  const r = same(P, s); ok('grooves, tempo changes, a chord and a 12-16th bar come back the same' + (r.first ? ' (' + r.first + ')' : ''), r.bad === 0);
  // drums: noise and DPCM go out as GM drums on channel 10 and come back on the noise channel by kind
  const D = CS.newProject(), ds = D.songs[0]; ds.len = 96;
  ds.tracks = { NOI: { notes: [{ t: 0, d: 6, p: 3, v: 100, i: 3 }, { t: 12, d: 6, p: 9, v: 100, i: 4 }, { t: 24, d: 6, p: 15, v: 100, i: 5 }] } };
  const { M, r: dr } = back(D, ds), dn = dr.song.tracks.NOI.notes;
  ok('noise → GM kick / snare / hat on channel 10 → noise with Kick / Snare / Hat', M.parts[0].ch === 9 && M.parts[0].notes.map(n => n.p).join() === '36,38,42' && dn.map(n => D.insts[n.i].name).join() === 'Kick,Snare,Hat');
  // a format-0 file written by hand: running status, note-on velocity 0 as note-off, a tempo in the middle
  const vl = v => { const b = [v & 127]; while ((v >>= 7)) b.unshift((v & 127) | 128); return b; };
  const evs = [0, 0xFF, 0x51, 3, 0x07, 0xA1, 0x20, 0, 0x90, 60, 100, ...vl(96), 60, 0, 0, 64, 90, ...vl(96), 64, 0, 0, 0xFF, 0x51, 3, 0x09, 0x27, 0xC0, 0, 67, 80, ...vl(192), 67, 0, 0, 0xFF, 0x2F, 0];
  const f0 = new Uint8Array([0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, 0x4D, 0x54, 0x72, 0x6B, 0, 0, 0, evs.length, ...evs]);
  const M0 = CS.smf.read(f0), r0 = CS.smf.toSong(M0, CS.newProject(), { '0:0': 'P1' });
  const n0 = r0.song.tracks.P1.notes;
  ok('format 0 with running status: 3 notes, 120 → 100 BPM at the 2nd beat (groove 8 7, then 9)', n0.length === 3 && JSON.stringify(r0.song.groove) === '[8,7]' && r0.song.tempo && r0.song.tempo[0].at === 8 && r0.song.tempo[0].t16 === 9 && n0[2].t === 30 + 30 && n0[2].d === 9 * 8);
  let msg = ''; try { CS.smf.read(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])); } catch (e) { msg = e.message; }
  ok('not a MIDI file is refused: ' + msg, /^MIDI:/.test(msg));
}
console.log(fail ? fail + ' failed' : 'all ok'); process.exit(fail ? 1 : 0);
