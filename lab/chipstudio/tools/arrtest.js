// BIT8YTE test: the arrangement's edits (CS.arr). Copy / paste of channels × bars, cut, move, linked paste, bars put in
// and taken out, and that each leaves the rest of the song as it was.
//   node lab/chipstudio/tools/arrtest.js
const L = require('./load.js'); const CS = L.load(), A = CS.arr, LK = CS.links;
const ok = [], J = o => JSON.stringify(o);
const BAR = 96;   // t16 6, 16 sixteenths a bar
const rel = (s, id, a, e) => J((s.tracks[id] || { notes: [] }).notes.filter(n => n.t >= a && n.t < e).map(n => [n.t - a, n.d, n.p, n.v, n.i]));
function song() {
  const p = CS.newProject(), s = p.songs[0]; s.len = BAR * 8; s.loop = BAR * 2; s.t16 = 6; s.bar = 16;
  s.tracks.P1 = { notes: [{ t: 0, d: 24, p: 60, v: 100, i: 0 }, { t: 48, d: 60, p: 64, v: 90, i: 0 }, { t: BAR + 12, d: 24, p: 67, v: 100, i: 0 }, { t: BAR * 3, d: 12, p: 72, v: 100, i: 0 }] };
  s.tracks.P2 = { notes: [{ t: 0, d: BAR, p: 55, v: 80, i: 1 }, { t: BAR, d: BAR, p: 57, v: 80, i: 1 }] };
  s.tracks.TRI = { notes: [{ t: 24, d: 12, p: 40, v: 100, i: 2 }] };
  s.tracks.NOI = { notes: [{ t: 0, d: 6, p: 12, v: 100, i: 3 }, { t: 48, d: 6, p: 6, v: 100, i: 4 }] };
  return { p, s };
}
// copy bars 1–2 of P1+P2 and paste at bar 4
{
  const { s } = song(), c = A.grab(s, ['P1', 'P2'], 0, BAR * 2);
  ok.push(['grab: P1 3 notes, P2 2, lengths cut at the block', c.rows[0].notes.length === 3 && c.rows[1].notes.length === 2 && c.len === BAR * 2]);
  const tri = J(s.tracks.TRI), r = A.paste(s, c, ['P1', 'P2'], BAR * 4);
  ok.push(['paste: the block at bar 5 equals bars 1–2', rel(s, 'P1', BAR * 4, BAR * 6) === rel(s, 'P1', 0, BAR * 2) && rel(s, 'P2', BAR * 4, BAR * 6) === rel(s, 'P2', 0, BAR * 2) && r.notes.length === 5]);
  ok.push(['paste: other channels and other bars untouched', J(s.tracks.TRI) === tri && rel(s, 'P1', BAR * 3, BAR * 4) === J([[0, 12, 72, 100, 0]])]);
  // paste over: what was there goes, a note ringing into the block is cut
  s.tracks.P1.notes.push({ t: BAR * 2, d: BAR * 2 + 10, p: 50, v: 100, i: 0 });
  const c5 = A.grab(s, ['P1'], BAR * 4, BAR * 5); A.paste(s, c5, ['P1'], BAR * 3);
  const held = s.tracks.P1.notes.find(n => n.p === 50);
  ok.push(['paste over: bar 4 replaced, a held note cut at it', rel(s, 'P1', BAR * 3, BAR * 4) === J(c5.rows[0].notes.map(n => [n.t, n.d, n.p, n.v, n.i])) && held.d === BAR]);
}
// rows to a channel of another sort are left out; tone → tone works (P1 → TRI), the instrument swapped
{
  const { s } = song(), c = A.grab(s, ['P1', 'P2'], 0, BAR);
  const r = A.paste(s, c, ['TRI', 'NOI'], BAR * 5, { inst: (n, ch) => (ch.kind === 'tri' ? 2 : n.i) });
  ok.push(['P1→TRI pasted with the triangle\'s instrument, P2→NOI left out', r.skip === 1 && rel(s, 'TRI', BAR * 5, BAR * 6) === J([[0, 24, 60, 100, 2], [48, 48, 64, 90, 2]]) && rel(s, 'NOI', BAR * 5, BAR * 6) === '[]']);
}
// cut (clear) and an empty row's paste clears the target
{
  const { s } = song(); const n = A.clear(s, ['P1', 'NOI'], 0, BAR);
  ok.push(['clear: bar 1 of P1 and NOI empty, P2 kept (' + n + ' notes)', n === 4 && rel(s, 'P1', 0, BAR) === '[]' && rel(s, 'NOI', 0, BAR) === '[]' && rel(s, 'P2', 0, BAR) !== '[]']);
  A.paste(s, A.grab(s, ['P1'], BAR * 5, BAR * 6), ['P2'], 0);
  ok.push(['an empty block pasted empties the target', rel(s, 'P2', 0, BAR) === '[]' && rel(s, 'P2', BAR, BAR * 2) !== '[]']);
}
// move: the block goes, its bars are empty after
{
  const { s } = song(), b1 = rel(s, 'P1', BAR, BAR * 2);
  A.move(s, ['P1'], BAR, BAR * 2, ['P1'], BAR * 6);
  ok.push(['move: bar 2 of P1 at bar 7, bar 2 empty', rel(s, 'P1', BAR * 6, BAR * 7) === b1 && rel(s, 'P1', BAR, BAR * 2) === '[]']);
  // overlapping move one bar on
  const { s: s2 } = song(), w = rel(s2, 'P2', 0, BAR * 2);
  A.move(s2, ['P2'], 0, BAR * 2, ['P2'], BAR);
  ok.push(['move onto itself (one bar on)', rel(s2, 'P2', BAR, BAR * 3) === w && rel(s2, 'P2', 0, BAR) === '[]']);
  // a copy keeps the source
  const { s: s3 } = song(), w3 = rel(s3, 'P1', 0, BAR), g3 = J(A.grab(s3, ['P1'], 0, BAR).rows[0].notes.map(n => [n.t, n.d, n.p, n.v, n.i]));
  A.move(s3, ['P1'], 0, BAR, ['P2'], BAR * 6, true);
  ok.push(['copy to another channel keeps the source', rel(s3, 'P1', 0, BAR) === w3 && rel(s3, 'P2', BAR * 6, BAR * 7) === g3]);
}
// linked paste: an edit in one reaches the other
{
  const { s } = song(), c = A.grab(s, ['P1', 'P2'], 0, BAR);
  const r = A.pasteLink(s, c, ['P1', 'P2'], BAR * 4);
  ok.push(['linked paste: two links made (' + r.linked + ')', r.linked === 2 && s.links.length === 2 && s.links.every(L => J(L.at) === J([0, BAR * 4]))]);
  LK.inReg(s.tracks.P1, BAR * 4, BAR)[0].p = 61; LK.sync(s);
  ok.push(['an edit in the copy reaches the source', LK.inReg(s.tracks.P1, 0, BAR)[0].p === 61]);
  // again from the same source: the existing link grows
  A.pasteLink(s, c, ['P1'], BAR * 6);
  ok.push(['again: the same link gets a third place', s.links.find(L => L.ch === 'P1').at.length === 3]);
  // a plain paste over a place: it leaves its link, the others stay linked
  A.paste(s, A.grab(s, ['P1'], BAR * 3, BAR * 4), ['P1'], BAR * 6);
  const L1 = s.links.find(L => L.ch === 'P1');
  ok.push(['paste over a place unlinks it only', J(L1.at) === J([0, BAR * 4]) && rel(s, 'P1', BAR * 6, BAR * 7) === rel(s, 'P1', BAR * 3, BAR * 4)]);
  ok.push(['nothing to sync after', !LK.sync(s)]);
  // to another channel a linked paste is a plain one
  const r2 = A.pasteLink(s, A.grab(s, ['P1'], BAR, BAR * 2), ['P2'], BAR * 5);
  ok.push(['linked paste to another channel: plain', r2.linked === 0 && r2.plain === 1]);
  // move whole places: they stay linked
  A.move(s, ['P1', 'P2'], BAR * 4, BAR * 5, ['P1', 'P2'], BAR * 7);
  ok.push(['moving whole places keeps the links', s.links.every(L => J(L.at) === J([0, BAR * 7])) && LK.sig(LK.inReg(s.tracks.P1, BAR * 7, BAR), BAR * 7, BAR) === LK.sig(LK.inReg(s.tracks.P1, 0, BAR), 0, BAR) && rel(s, 'P1', BAR * 4, BAR * 5) === '[]' && !LK.sync(s)]);
}
// bars in and out
{
  const { s } = song(), b4 = rel(s, 'P1', BAR * 3, BAR * 4), noi = J(s.tracks.NOI);
  s.tracks.P1.notes.push({ t: BAR * 2 - 12, d: 30, p: 48, v: 100, i: 0 });
  A.bars(s, 2, 2);
  ok.push(['2 bars in before bar 3: bar 4 is now bar 6, the song is 10 bars, the loop moved', rel(s, 'P1', BAR * 5, BAR * 6) === b4 && s.len === BAR * 10 && s.loop === BAR * 4]);
  ok.push(['the new bars are empty; a note over the edge stops there; bars before untouched', rel(s, 'P1', BAR * 2, BAR * 4) === '[]' && s.tracks.P1.notes.find(n => n.p === 48).d === 12 && J(s.tracks.NOI) === noi]);
  A.bars(s, 2, -2);
  ok.push(['taken out again: as before (len, loop, bar 4)', rel(s, 'P1', BAR * 3, BAR * 4) === b4 && s.len === BAR * 8 && s.loop === BAR * 2]);
  A.bars(s, 0, -1);
  ok.push(['bar 1 taken out: bar 2 is first, the loop at bar 2 → 1', rel(s, 'P2', 0, BAR) === J([[0, BAR, 57, 80, 1]]) && s.loop === BAR && s.len === BAR * 7]);
  A.bars(s, 0, -99);
  ok.push(['a song keeps one bar', s.len === BAR]);
}
// tempo changes go with their bars; links cut by the edge leave
{
  const { s } = song(); s.tempo = [{ at: 16 * 3, t16: 5 }];
  const L0 = LK.make(s, 'P1', 0, BAR); LK.place(s, L0, 0, CS.TM(s).at(16 * 4));
  A.bars(s, 1, 1);
  ok.push(['tempo change moved one bar on; places after the edge moved', s.tempo[0].at === 16 * 4 && J(s.links[0].at) === J([0, CS.TM(s).at(16 * 5)])]);
  A.bars(s, 4, -1);
  ok.push(['the bar with the tempo change out: the change kept at the cut', s.tempo[0].at === 16 * 4 && s.tempo[0].t16 === 5]);
  const { s: s2 } = song(); const L2 = LK.make(s2, 'P1', 0, BAR * 2); LK.place(s2, L2, 0, BAR * 4);
  A.bars(s2, 1, 1);
  ok.push(['a place the edge cuts leaves its link', !s2.links]);
}
// playback of a pasted song matches a hand-made one
{
  const { p, s } = song(); A.paste(s, A.grab(s, ['P1', 'P2', 'TRI', 'NOI'], 0, BAR * 2), ['P1', 'P2', 'TRI', 'NOI'], BAR * 4);
  const { p: q, s: t } = song(); for (const id of ['P1', 'P2', 'TRI', 'NOI']) { const add = t.tracks[id].notes.filter(n => n.t < BAR * 2).map(n => Object.assign({}, n, { t: n.t + BAR * 4, d: Math.min(n.d, BAR * 2 - n.t) })); t.tracks[id].notes = t.tracks[id].notes.filter(n => n.t < BAR * 4 || n.t >= BAR * 6).concat(add); t.tracks[id].notes.sort((x, y) => x.t - y.t || x.p - y.p); }
  for (const id in t.tracks) for (const n of t.tracks[id].notes) if (n.t < BAR * 4 && n.t + n.d > BAR * 4) n.d = BAR * 4 - n.t;
  ok.push(['the pasted song plays as the same song made by hand', J(CS.songFrames(p, s).out) === J(CS.songFrames(q, t).out)]);
}
// sections: guessed, moved with bars, a section moved and copied
{
  const p = CS.newProject(), s = p.songs[0]; s.t16 = 6; s.bar = 16; s.len = BAR * 16; s.loop = BAR * 2;
  const ph = (b, root) => { for (let i = 0; i < 4; i++) s.tracks.P1.notes.push({ t: (b + i) * BAR, d: 48, p: root + i, v: 100, i: 0 }); };
  s.tracks.P1 = { notes: [{ t: 0, d: 90, p: 50, v: 100, i: 0 }, { t: BAR, d: 90, p: 52, v: 100, i: 0 }] };
  ph(2, 60); ph(6, 60); ph(10, 70); ph(14, 60);   // intro 2 bars, then X X Y X in 4-bar phrases
  const A2 = A.autoSections(s, null, 'Intro');
  ok.push(['auto: Intro, then the repeats one section, the other part its own (' + A2.map(x => x.at + x.name).join(' ') + ')', J(A2.map(x => [x.at, x.name])) === J([[0, 'Intro'], [2, 'A'], [10, 'B'], [14, 'A']])]);
  s.sections = A2; A.bars(s, 6, 2);
  ok.push(['bars in: the marks after move', J(s.sections.map(x => x.at)) === J([0, 2, 12, 16])]);
  A.bars(s, 6, -2);
  ok.push(['and out again', J(s.sections.map(x => x.at)) === J([0, 2, 10, 14])]);
  // move B (bars 10–14) before A (to bar 2): the song keeps its length, B's notes now at 2, A's after
  const nb = 16, ids = Object.keys(s.tracks), Bn = rel(s, 'P1', BAR * 10, BAR * 14), An = rel(s, 'P1', BAR * 2, BAR * 10);
  const at = A.secMove(s, 2, 2, false, nb, ids);
  ok.push(['section moved to bar 3: B then A, same length (' + s.sections.map(x => x.at + x.name).join(' ') + ')', at === 2 && rel(s, 'P1', BAR * 2, BAR * 6) === Bn && rel(s, 'P1', BAR * 6, BAR * 14) === An && s.len === BAR * 16 && J(s.sections.map(x => x.name)) === J(['Intro', 'B', 'A', 'A'])]);
  // copy the intro to the end
  const In = rel(s, 'P1', 0, BAR * 2), at2 = A.secMove(s, 0, 16, true, 16, ids);
  ok.push(['section copied after the end: song 2 bars longer', at2 === 16 && rel(s, 'P1', BAR * 16, BAR * 18) === In && s.len === BAR * 18 && s.sections[s.sections.length - 1].name === 'Intro']);
  // move the last section to the top: no stray mark left
  const nb2 = 18, n0 = s.sections.length; A.secMove(s, n0 - 1, 0, false, nb2, ids);
  ok.push(['last section to the top: marks ' + s.sections.map(x => x.at + x.name).join(' '), s.sections.length === n0 && s.sections[0].name === 'Intro' && s.sections.every(x => x.at < 18) && s.len === BAR * 18]);
  const N = CS.normalize({ songs: [{ name: 'x', tracks: {}, sections: [{ at: 4, name: 'b' }, { at: 0, name: 'a', color: 2 }, { at: 4, name: 'dup' }, { at: -1 }, null] }] }).songs[0].sections;
  ok.push(['normalize: sorted, one per bar, bad ones gone', J(N.map(x => [x.at, x.name])) === J([[0, 'a'], [4, 'b']])]);
}
// regions drawn by hand: kept empty, moved, copied, cut, with bars in and out
{
  const { s } = song(); A.regAdd(s, 'V1', 2, 2); A.regAdd(s, 'V1', 3, 2);
  ok.push(['a region drawn; overlapping ones join', J(s.regions) === J([{ ch: 'V1', at: 2, n: 3 }])]);
  A.move(s, ['V1'], BAR * 2, BAR * 5, ['V2'], BAR * 4);
  ok.push(['moved with the block to another channel', J(s.regions) === J([{ ch: 'V2', at: 4, n: 3 }])]);
  A.paste(s, A.grab(s, ['V2'], BAR * 4, BAR * 7), ['V2'], BAR * 8);
  ok.push(['copied (an empty block keeps its region)', J(s.regions.map(R => R.at)) === J([4, 8])]);
  A.clear(s, ['V2'], BAR * 5, BAR * 6);
  ok.push(['a clear cuts it in two', J(s.regions.filter(R => R.at < 8).map(R => [R.at, R.n])) === J([[4, 1], [6, 1]])]);
  A.bars(s, 0, 2); ok.push(['bars in before: it moves', s.regions[0].at === 6]);
  A.bars(s, 6, -1); ok.push(['its bar out: gone, the rest moves back', J(s.regions.map(R => [R.at, R.n])) === J([[7, 1], [9, 3]])]);
}
let bad = 0; for (const [k, v] of ok) { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + k); }
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
