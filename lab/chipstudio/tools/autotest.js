// Volume automation (track.auto.exp): a gain line over time on a channel, applied frame by frame where the notes become
// the chip's volume, so the NSF / ROM / WAV play it; the tracker and MIDI exports and imports carry it; the arrange
// window's block edits and bar inserts carry it.
const L = require('./load.js'), CS = L.load();
const ok = []; const near = (a, b) => Math.abs(a - b) < 1e-6;
const P = [[10, 100], [20, 0], [30, 50]];
ok.push(['autoAt: before / between / after', CS.autoAt(P, 0) === 100 && near(CS.autoAt(P, 15), 50) && near(CS.autoAt(P, 25), 25) && CS.autoAt(P, 99) === 50]);
// a long held note on P1, faded 100 → 0 over it
const proj = CS.newProject ? CS.newProject() : null;
const p = CS.normalize(CS.clone(proj)); const s = p.songs[0];
for (const id in s.tracks) s.tracks[id].notes = [];
s.len = 240; s.loop = -1; s.tracks.P1 = s.tracks.P1 || { notes: [] };
s.tracks.P1.notes = [{ t: 0, d: 200, p: 60, v: 127, i: 0 }];
const vol = (q, a) => CS.songFrames(p, q).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === a) v = w[i + 1] & 15; return v; });
const flat = vol(s, 0x4000);
s.tracks.P1.auto = { exp: [[0, 100], [180, 0]] };
const fade = vol(s, 0x4000);
let cur = 15, seen = [], down = true; fade.forEach((v, i) => { if (i > 0 && i < 200 && v >= 0) { if (v > cur) down = false; cur = v; seen.push(v); } });
ok.push([`a fade: the volume steps down as the note holds (${[...new Set(seen)].join(' ')})`, down && new Set(seen).size >= 10 && cur === 0]);
{ let q = 0, l = 0; for (let i = 100; i < 200; i++) { const a = fade.slice(0, i + 1).filter(v => v >= 0).pop(), b = flat.slice(0, i + 1).filter(v => v >= 0).pop(); if (a < b) q++; if (a > b) l++; } ok.push([`quieter than without it, never louder (${q} of 100 frames)`, q > 50 && l === 0]); }
// the triangle: above 0 plays, at 0 silent
s.tracks.TRI = { notes: [{ t: 0, d: 200, p: 48, v: 127, i: 0 }], auto: { exp: [[0, 30], [99, 30], [100, 0]] } };
const tri = CS.songFrames(p, s).out; let lin = []; tri.forEach((w, i) => { for (let k = 0; k < w.length; k += 2) if (w[k] === 0x4008) lin.push([i, w[k + 1]]); });
ok.push(['triangle: on at 30 %, silent at 0', lin.some(([i, v]) => i < 90 && v > 0x80) && lin.some(([i, v]) => i >= 100 && i < 200 && (v & 0x7F) === 0)]);
delete s.tracks.TRI;
// the tracker export writes the line into the volume column of the rows the note holds, and reads it back as automation
const ft = CS.ft.exportText(p).text; const rows = ft.split('\n').filter(l => /^ROW/.test(l)).map(l => l.split(':')[1].trim().split(/\s+/).slice(0, 3));
const vcol = rows.map(r => r[2]).filter(x => x && x !== '.');
ok.push([`FamiTracker text: the volume column steps down (${vcol.slice(0, 16).join(' ')} …)`, vcol.length >= 8]);
const back = CS.normalize(CS.ft.importText(ft).proj), bs = back.songs[0], BA = bs.tracks.P1.auto && bs.tracks.P1.auto.exp;
ok.push([`… and comes back as automation (${BA ? BA.length : 0} points, at 90: ${BA ? CS.autoAt(BA, 90).toFixed(0) : '-'} %)`, !!BA && Math.abs(CS.autoAt(BA, 90) - 50) < 12]);
{ const f2 = vol(bs, 0x4000); let diff = 0; fade.forEach((v, i) => { if (i < 200 && v >= 0 && f2[i] >= 0 && Math.abs(v - f2[i]) > 1) diff++; }); ok.push([`… playing nearly the same (${diff} frames differ by more than 1)`, diff < 20]); }
// MIDI: CC 7 out and in
const mid = CS.smf.write(p, s), M = CS.smf.read(mid), part = M.parts[0];
{ const x = part.cc.filter(c => c[1] === 11); ok.push([`MIDI out: CC 11 follows the line (${x.length} changes)`, x.length > 20 && x[x.length - 1][2] === 0]); }
{ const map = {}; map[part.key || M.parts[0].key] = 'P1'; M.parts.forEach(q => { if (!q.key) q.key = q.track + ':' + q.ch; }); const map2 = {}; map2[M.parts[0].key] = 'P1';
  const r = CS.smf.toSong(M, p, map2, null), A = r.song.tracks.P1.auto && r.song.tracks.P1.auto.exp;
  ok.push([`MIDI in: CC 11 becomes expression (at 90: ${A ? CS.autoAt(A, 90).toFixed(0) : '-'} %)`, !!A && Math.abs(CS.autoAt(A, 90) - 50) < 6]); }
// arrange: a block copied keeps its line; a cleared block goes back to 100 %; bars put in move the line
{
  const q = CS.clone(s); q.len = 768; q.tracks.P1.notes = [{ t: 0, d: 90, p: 60, v: 127, i: 0 }]; q.tracks.P1.auto = { exp: [[0, 100], [90, 10]] };
  const bar = CS.TM(q).at(q.bar); const clip = CS.arr.grab(q, ['P1'], 0, bar);
  CS.arr.paste(q, clip, ['P1'], bar * 2); const A = q.tracks.P1.auto.exp;
  ok.push(['paste: the copy fades the same', near(CS.autoAt(A, bar * 2 + 45), CS.autoAt(A, 45)) && near(CS.autoAt(A, bar * 2 + 90), CS.autoAt(A, 90))]);
  ok.push(['paste: after the copy the line goes on as before', near(CS.autoAt(A, bar * 3 + 5), 10)]);
  CS.arr.clear(q, ['P1'], bar * 2, bar * 3); ok.push(['clear: the block back to 100 %', near(CS.autoAt(q.tracks.P1.auto.exp, bar * 2 + 45), 100)]);
  const before = CS.autoAt(q.tracks.P1.auto.exp, 45); CS.arr.bars(q, 0, 1);
  ok.push(['a bar put in at the start: the line moves a bar', near(CS.autoAt(q.tracks.P1.auto.exp, bar + 45), before)]);
  CS.arr.bars(q, 0, -1); ok.push(['… and taken out again: back', near(CS.autoAt(q.tracks.P1.auto.exp, 45), before)]);
}
// curves: a point's third value bends the segment it starts
{
  const C = [[0, 0, 0.6], [100, 100]], L = [[0, 0], [100, 100]];
  ok.push([`a bend: late rise above 0 (${CS.autoAt(C, 50).toFixed(1)} at the middle), early below 0`, CS.autoAt(C, 50) < 20 && CS.autoAt([[0, 0, -0.6], [100, 100]], 50) > 80 && near(CS.autoAt(C, 100), 100) && near(CS.autoAt(L, 50), 50)]);
  const q = CS.clone(s); q.len = 768; q.tracks.P1.auto = { exp: [[0, 100, 0.7], [180, 0]] };
  ok.push(['compile keeps the bend', JSON.stringify(CS.compile(p, q).auto.P1.exp[0]) === '[0,100,0.7]']);
  const bar = CS.TM(q).at(q.bar), want = t => CS.autoAt(q.tracks.P1.auto.exp, t), w = [10, 40, 80].map(want);
  const clip = CS.arr.grab(q, ['P1'], 0, bar); CS.arr.paste(q, clip, ['P1'], bar * 2);
  const got = [10, 40, 80].map(t => CS.autoAt(q.tracks.P1.auto.exp, bar * 2 + t));
  ok.push([`a curved block pasted keeps its shape (${w.map(x => x.toFixed(1))} → ${got.map(x => x.toFixed(1))})`, got.every((x, i) => Math.abs(x - w[i]) < 1.5)]);
  ok.push(['… and the original is untouched', [10, 40, 80].every((t, i) => Math.abs(CS.autoAt(q.tracks.P1.auto.exp, t) - w[i]) < 1.5)]);
  const n = CS.normalize((() => { const z = CS.clone(p); z.songs[0].tracks.P1.auto = { exp: [[0, 50, 3], [10, 60, 0]] }; return z; })()).songs[0].tracks.P1.auto.exp;
  ok.push([`normalize: the bend kept within -1..1, 0 dropped (${JSON.stringify(n)})`, JSON.stringify(n) === '[[0,50,1],[10,60]]']);
}
// a project saved and loaded keeps it; junk is cleaned
{ const q = CS.clone(p); q.songs[0].tracks.P1.auto = { exp: [[5, 200], [2.4, -3], ['x', 1], [5, 40]] }; const n = CS.normalize(q).songs[0].tracks.P1.auto.exp; ok.push([`normalize: sorted, whole ticks, 0-150, one a tick (${JSON.stringify(n)})`, JSON.stringify(n) === '[[2,0],[5,40]]']); }
{ const t1 = { auto: { vol: [[0, 100], [50, 100]] } }, t2 = CS.clone(t1); CS.autoTrim(t1); CS.autoTrim(t2, 'vol'); ok.push(['autoTrim: a line all at rest goes, unless kept (a point just put on the dashed line)', !(t1.auto && t1.auto.vol) && t2.auto.vol.length === 2]); }
let fail = 0; for (const [n, v] of ok) { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n); }
process.exit(fail ? 1 : 0);
