// BIT8YTE test: the region parameters (Logic's region inspector, CS.regApply / CS.arr.rpSet). A region's transpose,
// fine tune, delay and loop change what is played (CS.playNotes, so every export) and never the notes as written; a
// loop repeats up to the channel's next region (a hand region, a linked place, a note) or the song's end; the
// parameters stay with the region when it is cut, copied, moved, when bars go in before it and when a project is
// loaded again; a DPCM / drum row takes no transpose, a noise row no fine tune.
//   node lab/chipstudio/tools/regparamtest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const J = x => JSON.stringify(x);
const BAR = 6 * 16;   // frames a bar (t16 6, 16 sixteenths)
const song = () => Object.assign(CS.newSong('r'), { len: BAR * 16 });
const N = (t, p, d) => ({ t, d: d || 12, p: p || 60, v: 100, i: 0 });
const mk = notes => { const s = song(); s.tracks.P1 = { notes: notes.map(x => Object.assign({}, x)) }; return s; };
// nothing set: the notes as they are (the same array)
{
  const s = mk([N(0), N(BAR)]); ok(CS.playNotes(s, 'P1') === s.tracks.P1.notes, 'no parameters: the notes as written');
}
// transpose, fine tune, delay on bars 1-2 only
{
  const s = mk([N(0, 60), N(BAR + 6, 62), N(BAR * 2, 64)]);
  CS.arr.rpSet(s, 'P1', 0, 2, { tr: 5, ft: 3, dl: 4 });
  const P = CS.playNotes(s, 'P1');
  ok(J(P.map(n => [n.t, n.p])) === J([[4, 65], [BAR + 10, 67], [BAR * 2, 64]]), 'transposed and delayed inside the region only (' + J(P.map(n => [n.t, n.p])) + ')');
  ok(P[0].fx && P[0].fx.fine === 3 && !P[2].fx, 'fine tune as the note\'s fine pitch');
  ok(J(s.tracks.P1.notes.map(n => [n.t, n.p])) === J([[0, 60], [BAR + 6, 62], [BAR * 2, 64]]) && !s.tracks.P1.notes[0].fx, 'the written notes untouched');
  const C = CS.compile(CS.newProject ? CS.newProject('fc') : { insts: [{ layers: [{}] }], chips: {} }, s);
  ok(C.ch.P1 && C.ch.P1[0][0] === 4 && C.ch.P1[0][1] === 65, 'the compiled song (playback, exports) plays it so');
}
// an earlier delay at the song's start: cut, not before 0
{
  const s = mk([N(0, 60, 12), N(2, 62, 1)]); CS.arr.rpSet(s, 'P1', 0, 1, { dl: -4 });
  const P = CS.playNotes(s, 'P1'); ok(P.length === 1 && P[0].t === 0 && P[0].d === 8, 'a note pulled before 0 starts at 0, shorter; one left with nothing goes (' + J(P) + ')');
}
// a note's own fine pitch adds up, kept in range
{
  const s = mk([Object.assign(N(0), { fx: { fine: 60 } })]); CS.arr.rpSet(s, 'P1', 0, 1, { ft: 16 });
  ok(CS.playNotes(s, 'P1')[0].fx.fine === 63, 'fine pitch adds to the note\'s own, up to 63');
}
// loop: up to the next region (a note in bar 6), then up to the song's end
{
  const s = mk([N(0, 60), N(BAR, 62), N(BAR * 6, 70)]);
  CS.arr.rpSet(s, 'P1', 0, 2, { lp: 1 });
  ok(CS.regLoopEnd(s, 'P1', s.regions[0]) === 6, 'the loop runs to the next note\'s bar (' + CS.regLoopEnd(s, 'P1', s.regions[0]) + ')');
  const P = CS.playNotes(s, 'P1'); ok(J(P.map(n => n.t / BAR)) === J([0, 1, 2, 3, 4, 5, 6]), 'two bars played three times up to bar 6 (' + J(P.map(n => n.t / BAR)) + ')');
  ok(J(P.map(n => n.p)) === J([60, 62, 60, 62, 60, 62, 70]), 'the repeats are the region\'s notes');
  s.tracks.P1.notes.pop(); ok(CS.playNotes(s, 'P1').length === 16, 'with nothing after it: to the song\'s end (16 bars)');
  CS.arr.regAdd(s, 'P1', 9, 2); ok(CS.regLoopEnd(s, 'P1', s.regions[0]) === 9, 'a hand region ahead stops it');
  // a repeat cut at the end: a long note stops at the next region
  const s2 = mk([N(0, 60, BAR * 2), N(BAR * 3, 70)]); CS.arr.rpSet(s2, 'P1', 0, 2, { lp: 1 });
  const P2 = CS.playNotes(s2, 'P1'); ok(P2.length === 3 && P2[1].t === BAR * 2 && P2[1].d === BAR, 'a repeat\'s note cut at the next region (' + J(P2.map(n => [n.t, n.d])) + ')');
}
// muted notes stay out of the repeats
{
  const s = mk([N(0, 60), Object.assign(N(BAR, 62), { mu: 1 })]); CS.arr.rpSet(s, 'P1', 0, 2, { lp: 1 });
  ok(CS.playNotes(s, 'P1').every(n => n.p === 60) && CS.playNotes(s, 'P1').length === 8, 'muted notes: not played, not repeated');
}
// the channels: DPCM takes no transpose, noise no fine tune
{
  const s = song(); s.tracks.DPCM = { notes: [N(0, 3)] }; s.tracks.NOI = { notes: [N(0, 5)] };
  CS.arr.rpSet(s, 'DPCM', 0, 1, { tr: 2, dl: 1 }); CS.arr.rpSet(s, 'NOI', 0, 1, { tr: 20, ft: 4 });
  const D = CS.playNotes(s, 'DPCM')[0], Q = CS.playNotes(s, 'NOI')[0];
  ok(D.p === 3 && D.t === 1, 'DPCM: the sample stays, the delay applies');
  ok(Q.p === 15 && !(Q.fx && Q.fx.fine), 'noise: transposed within 0-15, no fine tune');
  ok(!CS.rpCan(CS.chan('DPCM'), 'tr') && !CS.rpCan(CS.chan('NOI'), 'ft') && CS.rpCan(CS.chan('P1'), 'ft'), 'rpCan says so');
}
// the parameters travel with the region
{
  const s = mk([N(0, 60), N(BAR, 62)]); CS.arr.rpSet(s, 'P1', 0, 2, { tr: 3, lp: 1 });
  const s1 = CS.clone(s); CS.arr.bars(s1, 0, 2); ok(s1.regions[0].at === 2 && s1.regions[0].tr === 3 && s1.regions[0].lp === 1, 'bars put in before: it moves with its parameters');
  const s2 = CS.clone(s); CS.arr.move(s2, ['P1'], 0, BAR * 2, ['P1'], BAR * 4, true, {});
  const r2 = s2.regions.filter(R => R.ch === 'P1'); ok(r2.length === 2 && r2.every(R => R.tr === 3 && R.lp === 1), 'copied: the copy has them too (' + J(r2) + ')');
  const s3 = CS.clone(s); CS.arr.move(s3, ['P1'], 0, BAR * 2, ['P1'], BAR * 8, false, {});
  ok(s3.regions.length === 1 && s3.regions[0].at === 8 && s3.regions[0].tr === 3, 'moved: they go along');
  const s4 = CS.clone(s); CS.arr.regCut(s4, 'P1', 1, 2); ok(s4.regions.length === 1 && s4.regions[0].n === 1 && s4.regions[0].tr === 3, 'cut: what is left keeps them');
  const s5 = CS.clone(s); s5.regions[0].tr = 999; s5.regions[0].ft = 'x'; CS.arr.regClean(s5); ok(s5.regions[0].tr === CS.RP_LIM.tr && !('ft' in s5.regions[0]), 'loaded again: kept in range');
  CS.arr.rpSet(s, 'P1', 0, 2, { tr: 0, lp: 0 }); ok(!s.regions, 'set back to 0: the region made for them goes (the notes\' own again)');
  const s6 = mk([N(0)]); CS.arr.regAdd(s6, 'P1', 0, 2); CS.arr.rpSet(s6, 'P1', 0, 2, { tr: 1 }); CS.arr.rpSet(s6, 'P1', 0, 2, { tr: 0 }); ok(s6.regions.length === 1 && !s6.regions[0].auto, 'a region drawn by hand stays');
}
// a linked place: one region, its parameters on its own bars (its twin plays as written)
{
  const s = mk([N(0, 60), N(BAR, 62)]); const Lk = CS.links.make(s, 'P1', 0, BAR * 2); CS.links.place(s, Lk, 0, BAR * 4);
  CS.arr.rpSet(s, 'P1', 4, 2, { tr: 12 });
  const P = CS.playNotes(s, 'P1'); ok(J(P.map(n => n.p)) === J([60, 62, 72, 74]), 'the place given +12 plays an octave up, its twin as written (' + J(P.map(n => n.p)) + ')');
}
// an echo channel follows what its source plays
{
  const s = mk([N(0, 60)]); s.tracks.P2 = { notes: [], echo: { src: 'P1', delay: 6, taps: 1, fade: 50 } }; CS.arr.rpSet(s, 'P1', 0, 1, { tr: 7 });
  ok(CS.playNotes(s, 'P2')[0].p === 67, 'an echo of a transposed region is transposed');
}
// [12-17] a region's own name: kept, carried as its parameters, and the region made for it goes when it is cleared
{
  const s = mk([N(0, 60), N(BAR, 62)]); CS.arr.rpSet(s, 'P1', 0, 2, { nm: '  サビ  ' });
  ok(s.regions.length === 1 && s.regions[0].nm === 'サビ' && CS.arr.regName(s, CS.chan('P1'), s.regions[0]) === 'サビ', 'named: trimmed, shown (' + J(s.regions) + ')');
  ok(CS.playNotes(s, 'P1') === s.tracks.P1.notes, 'a name alone changes nothing played');
  const s2 = CS.clone(s); CS.arr.move(s2, ['P1'], 0, BAR * 2, ['P1'], BAR * 4, true, {}); ok(s2.regions.filter(R => R.nm === 'サビ').length === 2, 'copied: the copy has the name');
  const s3 = CS.clone(s); CS.arr.regCut(s3, 'P1', 1, 2); ok(s3.regions.length === 1 && s3.regions[0].nm === 'サビ', 'cut: what is left keeps it');
  const s4 = CS.clone(s); s4.regions[0].nm = 'x'.repeat(80); CS.arr.regClean(s4); ok(s4.regions[0].nm.length === 40, 'loaded again: 40 characters at most');
  CS.arr.rpSet(s, 'P1', 0, 2, { tr: 2 }); CS.arr.rpSet(s, 'P1', 0, 2, { nm: '' }); ok(s.regions.length === 1 && s.regions[0].tr === 2 && !s.regions[0].nm, 'name cleared, the transpose stays');
  CS.arr.rpSet(s, 'P1', 0, 2, { tr: 0 }); ok(!s.regions, 'nothing left: the region made for them goes');
  ok(CS.arr.regName(s, CS.chan('P1'), null) === CS.trackName(s, CS.chan('P1')), 'no name: the track\'s');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
