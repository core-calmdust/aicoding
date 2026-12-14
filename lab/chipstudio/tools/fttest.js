// BIT8YTE test: FamiTracker text out and back in. Every BITBOX game's songs (and the demo with every chip on)
// are written as a FamiTracker text module, read back, and the register writes of both are compared frame by frame.
//   node lab/chipstudio/tools/fttest.js [game]
const L = require('./load.js'); const CS = L.load();
const only = process.argv[2];
const regs = (proj, song) => CS.songFrames(proj, song).out.map(w => w.join(','));
let fail = 0;
function check(name, proj) {
  const ex = CS.ft.exportText(proj), back = CS.ft.importText(ex.text), P2 = CS.normalize(back.proj);
  let tot = 0, bad = 0, firstBad = null;
  proj.songs.forEach((s, k) => {
    const s2 = P2.songs[k]; if (!s2) { bad++; return; }
    const A = regs(proj, s), B = regs(P2, s2); tot += A.length;
    // the song's last frame is left out: whether a note held to the end stops there or rings into the loop is not
    // written in a tracker module (it rings on there), so that one frame can differ
    for (let f = 0; f < Math.max(A.length, B.length) - 1; f++) if (A[f] !== B[f]) { bad++; if (!firstBad) firstBad = s.name + ' frame ' + f + '\n   ' + (A[f] || '').slice(0, 160) + '\n   ' + (B[f] || '').slice(0, 160); }
  });
  console.log(name.padEnd(9), String(proj.songs.length).padStart(2), 'songs', String(tot).padStart(6), 'frames', bad ? 'DIFF ' + bad : 'same', Math.round(ex.text.length / 1024) + ' KB', ex.warn.length ? 'out:' + ex.warn.join(',') : '', back.warn.length ? 'in:' + back.warn.join(',') : '');
  if (bad && firstBad) console.log('  ', firstBad);
  if (bad) fail++;
}
for (const g of CS.BB_GAMES) { if (only && g[0] !== only) continue; const { M, Chip } = L.game(g[0]); check(g[0], CS.normalize(CS.bitbox.importGame(M, Chip, g).proj)); }
// every chip at once: the demo's instruments on every channel, chords, an echo channel, a DPCM sample
if (!only || only === 'all') {
  const p = CS.newProject(); p.chips = { VRC6: true, VRC7: true, FDS: true, MMC5: true, N163: 4, '5B': true };
  p.samples = [{ name: 'kick', data: Array.from({ length: 33 }, (_, i) => (i * 37) & 255), rate: 14 }, { name: 'snare', data: Array.from({ length: 49 }, (_, i) => (i * 91) & 255), rate: 15, loop: false }];
  const s = p.songs[0]; s.len = 6 * 16 * 4; s.loop = 96; s.tracks = {};
  const put = (id, i, ps, step, chord) => { s.tracks[id] = { notes: [] }; ps.forEach((q, k) => { s.tracks[id].notes.push({ t: k * step, d: step - 2, p: q, v: 70 + (k * 13) % 57, i }); if (chord) for (const o of chord) s.tracks[id].notes.push({ t: k * step, d: step - 2, p: q + o, v: 70 + (k * 13) % 57, i }); }); };
  p.insts.forEach(I => I.layers.forEach(L => { L.cspd = 1; L.cdir = 0; }));
  put('P1', 0, [60, 62, 64, 65, 67, 69, 71, 72], 24, null); put('P2', 1, [48, 50, 52, 53], 48, [4, 7]); put('TRI', 2, [36, 43, 41, 38, 36, 43, 41, 38], 24);
  put('NOI', 5, [3, 8, 3, 12, 3, 8, 3, 12], 24); put('DPCM', 0, [0, 1, 0, 1], 48);
  put('V1', 6, [72, 74, 76, 77], 48); put('SAW', 7, [36, 38, 40, 41], 48); put('F1', 8, [60, 64, 67, 72], 48); put('F2', 9, [36, 43, 41, 38], 48);
  put('FDS', 10, [72, 71, 69, 67], 48); put('M1', 0, [67, 69, 71, 72], 48); put('N1', 11, [84, 79, 76, 72], 48); put('N2', 11, [60, 64], 96); put('S1', 12, [36, 38, 40, 41], 48);
  s.tracks.V2 = { notes: [], echo: { src: 'V1', delay: 9, taps: 2, fade: 50, tr: 0, inst: -1 } };
  // what a tracker module cannot hold is left out here (the export lists it): VRC7 macros and sustain, the 5B envelope
  p.insts.forEach(I => I.layers.forEach(L => { if (L.patch != null || L.custom) { L.vol = L.arp = L.pit = L.duty = null; L.sus = false; } L.env = 0; }));
  check('all', CS.normalize(p));
}
// the phase-5 effects: volume slide, fine pitch, note slide, sweep, sample start / delta, retrigger
if (!only || only === 'fx') {
  const p = CS.newProject(); p.chips = { VRC6: true };
  p.samples = [{ name: 'long', data: Array.from({ length: 513 }, (_, i) => (i * 37) & 255), rate: 15 }, { name: 'slow', data: Array.from({ length: 513 }, (_, i) => (i * 11) & 255), rate: 0 }];
  const s = p.songs[0]; s.len = 6 * 16 * 4; s.loop = 0; s.tracks = {};
  const N = (id, arr) => { s.tracks[id] = { notes: arr.map(([t, d, q, i, fx]) => Object.assign({ t, d, p: q, v: 110, i }, fx ? { fx } : {})) }; };
  N('P1', [[0, 22, 60, 0, { vsl: -3 }], [24, 22, 62, 0, { fine: 5 }], [48, 22, 64, 0, { ns: 5, nss: 7 }], [72, 40, 72, 0, { sw: 0xB3 }], [120, 22, 67, 0, { ns: -12, nss: 31 }], [144, 22, 60, 0], [192, 60, 72, 0, { sw: 0x82, fine: -9 }], [288, 40, 60, 0, { vsl: 4 }]]);
  N('V1', [[0, 46, 72, 6, { vsl: -2, fine: 3 }], [48, 46, 74, 6], [96, 46, 76, 6, { ns: 3, nss: 1 }]]);
  N('NOI', [[0, 22, 4, 5, { rtg: 3 }], [24, 22, 6, 5, { rtg: 3, vsl: -5 }], [48, 22, 4, 5], [72, 22, 9, 5, { ns: 4, nss: 3 }]]);
  // (a cut on a row: ---; inside a row: Sxx; a slow sample left to play out past its note)
  N('DPCM', [[0, 22, 0, 0, { doff: 3, dz: 20 }], [24, 22, 0, 0, { rtg: 4 }], [48, 22, 0, 0, { dz: 0 }], [96, 22, 0, 0], [144, 13, 1, 0, { dcut: 1 }], [192, 9, 1, 0, { dcut: 1 }], [240, 10, 1, 0]]);
  check('fx', CS.normalize(p));
  const st = regs(p, s), w = f => ',' + (st[f] || '') + ',', stops = [156, 200].map(f => w(f).includes(',16405,15,') && !w(f).includes(',16405,31,')), plays = [249, 251].every(f => !w(f).includes(',16405,'));
  console.log(stops.every(Boolean) && plays ? 'ok  ' : 'FAIL', 'DPCM cut stops the sample on the note\'s last frame (156, 200); without one it plays on');
  if (!(stops.every(Boolean) && plays)) { fail++; console.log('  ', st[156], '|', st[200]); }
}
// tempo maps: a groove from the start, speed changes, a groove change, the loop after a change
if (!only || only === 'tempo') {
  for (const [nm, set] of [['tempo', { t16: 6, tempo: [{ at: 32, t16: 4 }, { at: 64, groove: [7, 5] }, { at: 96, t16: 6 }] }], ['groove', { t16: 7, groove: [7, 5], tempo: [{ at: 48, t16: 3 }] }]]) {
    const p = CS.newProject(), s = Object.assign(p.songs[0], set); s.tracks = {};
    const tm = CS.TM(s); s.len = tm.at(128); s.loop = tm.at(40);
    const N = (id, i, every, ps) => { s.tracks[id] = { notes: [] }; for (let k = 0; k * every < 128; k++) { const t = tm.at(k * every), e = tm.at(k * every + every - 1); s.tracks[id].notes.push({ t, d: Math.max(1, e - t), p: ps[k % ps.length], v: 100, i }); } };
    N('P1', 0, 2, [60, 64, 67, 72, 71, 67]); N('TRI', 2, 4, [36, 43]); N('NOI', 5, 1, [3, 8, 3, 12]);
    check(nm, CS.normalize(p));
    const back = CS.normalize(CS.ft.importText(CS.ft.exportText(p).text).proj).songs[0];
    console.log('   map in:', JSON.stringify({ t16: s.t16, groove: s.groove, tempo: s.tempo }), '\n   map back:', JSON.stringify({ t16: back.t16, groove: back.groove, tempo: back.tempo }));
  }
}
// a hand-written module read the tracker's way
if (!only || only === 'sample') {
  const r = CS.ft.importText(require('fs').readFileSync(require('path').join(__dirname, 'ft-sample.txt'), 'utf8')), P = r.proj, s = P.songs[0], T = s.tracks;
  const n = (id, k) => T[id].notes[k] || {}, ok = [];
  ok.push(['VRC6 on, one song', P.chips.VRC6 && P.songs.length === 1]);
  ok.push(['P1 C-4 with 447 vibrato, held into E-4 (d = 12 + 1)', n('P1', 0).p === 60 && n('P1', 0).d === 13 && n('P1', 0).fx && n('P1', 0).fx.vs === 4 && n('P1', 0).fx.vd === 7]);
  ok.push(['volume column 8 → velocity giving volume 8', CS.velVol(n('P1', 1).v, 1) === 8 && CS.velVol(n('P1', 0).v, 1) === 15]);
  ok.push(['G02 delays G-4 by 2 frames, === releases it on row 6', n('P1', 2).t === 26 && n('P1', 2).d === 36 - 26 + 1]);
  ok.push(['D00 ends the frame after row 7; the next frame at 48', n('P1', 3).t === 48]);
  ok.push(['F03 then S01: a cut 1 frame into row 1 (3 frames a row)', n('P1', 3).d === 48 + 3 + 1 - 48 + 1]);
  ok.push(['B01 loops back to frame 1 after row 2', s.loop === 48 && s.len === 48 + 9]);
  ok.push(['NOI 3-# is register 12, cut by --- on row 2', n('NOI', 0).p === 12 && n('NOI', 0).d === 13]);
  ok.push(['DPCM key C-3 of instrument 2 → the kick sample', n('DPCM', 0).p === 0 && P.samples[0].name === 'kick' && P.samples[0].data.length === 17]);
  ok.push(['V1 037 (an arpeggio) → a chord C-4 E-4 G-4 stepping every frame, cleared by 000', T.V1.notes.filter(x => x.t === 0).map(x => x.p).join() === '60,63,67' || T.V1.notes.filter(x => x.t === 0).map(x => x.p).sort().join() === '60,63,67']);
  ok.push(['the chord is gone on D-4', T.V1.notes.filter(x => x.t === 24).length === 1]);
  ok.push(['macros: volume with release, arpeggio loop', P.insts[0].layers[0].vol.rel === 2 && P.insts[1].layers[0].arp.loop === 0 && P.insts[0].layers[0].cspd === 1]);
  for (const [nm, v] of ok) { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', nm); }
  if (r.warn.length) console.log('  notes:', r.warn.join(', '));
}
process.exit(fail ? 1 : 0);
