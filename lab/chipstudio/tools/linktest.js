// CHIP STUDIO test: linked patterns (CS.links). An edit in one place reaches the others and nothing else; a note held past
// a place keeps its own tail; move / unlink / overlap; a file's broken links are dropped; FamiTracker text out and in
// again finds the same places (a pattern used in several frames), and the export shares one pattern for them.
//   node lab/chipstudio/tools/linktest.js [file.ftm …]   (with files: an edit in each imported link reaches only its places)
const fs = require('fs');
const L = require('./load.js'); const CS = L.load(), LK = CS.links;
const ok = [], J = o => JSON.stringify(o);
const regJ = (s, ch, a, len) => J(LK.inReg(s.tracks[ch], a, len).map(n => Object.assign({}, n, { t: n.t - a })));
// a song: a 1-bar phrase in P1 (bar = 96 frames), a held note in bar 2 that the next bar's note cuts
const p = CS.newProject(), s = p.songs[0]; s.len = 96 * 8;
s.tracks.P1 = { notes: [{ t: 0, d: 24, p: 60, v: 100, i: 0 }, { t: 24, d: 24, p: 64, v: 90, i: 0 }, { t: 48, d: 48, p: 67, v: 100, i: 0, fx: { vd: 3, vs: 6 } }] };
s.tracks.TRI = { notes: [{ t: 0, d: 96 * 4, p: 36, v: 100, i: 2 }] };
const Lk = LK.make(s, 'P1', 0, 96);
LK.place(s, Lk, 0, 96); LK.place(s, Lk, 0, 288);
ok.push(['places at 0, 96, 288 hold the phrase', J(Lk.at) === J([0, 96, 288]) && regJ(s, 'P1', 288, 96) === regJ(s, 'P1', 0, 96)]);
ok.push(['free: 192 free, 250 overlaps', LK.free(s, 'P1', 192, 96) && !LK.free(s, 'P1', 250, 96) && LK.free(s, 'TRI', 0, 96)]);
// edit the middle place: transpose a note, add one, delete one
const tri0 = J(s.tracks.TRI);
let r = LK.inReg(s.tracks.P1, 96, 96); r[0].p = 62; s.tracks.P1.notes = s.tracks.P1.notes.filter(n => n !== r[1]); s.tracks.P1.notes.push({ t: 96 + 84, d: 12, p: 72, v: 80, i: 1 });
ok.push(['sync copies the edited place', LK.sync(s, new Set([r[0]])) && regJ(s, 'P1', 0, 96) === regJ(s, 'P1', 96, 96) && regJ(s, 'P1', 288, 96) === regJ(s, 'P1', 96, 96)]);
ok.push(['the edit is there in all: 62 and the new note, 64 gone', [0, 96, 288].every(a => { const q = LK.inReg(s.tracks.P1, a, 96); return q[0].p === 62 && !q.some(n => n.p === 64) && q.some(n => n.p === 72 && n.t === a + 84); })]);
ok.push(['other channels untouched; nothing between the places', J(s.tracks.TRI) === tri0 && LK.inReg(s.tracks.P1, 192, 96).length === 0]);
ok.push(['sync again: nothing to do', !LK.sync(s)]);
// two places edited: the one holding the selection wins
const a0 = LK.inReg(s.tracks.P1, 0, 96)[0], a2 = LK.inReg(s.tracks.P1, 288, 96)[0]; a0.v = 50; a2.v = 30;
LK.sync(s, new Set([a2])); ok.push(['two edits: the selected place wins', LK.inReg(s.tracks.P1, 0, 96)[0].v === 30 && LK.inReg(s.tracks.P1, 96, 96)[0].v === 30]);
// a held note: each place keeps its own tail past the end
s.tracks.P1.notes.filter(n => n.p === 72).forEach(n => { n.d = n.t === 96 + 84 ? 40 : 12; });   // the middle place's last note rings into the empty bar
LK.sync(s); const tails = () => [0, 96, 288].map(a => LK.inReg(s.tracks.P1, a, 96).find(n => n.p === 72).d);
ok.push(['a tail past the place is not an edit', J(tails()) === J([12, 40, 12])]);
LK.inReg(s.tracks.P1, 0, 96)[1].p = 65; LK.sync(s);
ok.push(['an edit elsewhere keeps each tail', J(tails()) === J([12, 40, 12]) && LK.inReg(s.tracks.P1, 288, 96)[1].p === 65]);
// move and unlink
const before = regJ(s, 'P1', 288, 96); LK.move(s, Lk, 2, 480);
ok.push(['move: the place and its notes go to 480', J(Lk.at) === J([0, 96, 480]) && regJ(s, 'P1', 480, 96) === before && LK.inReg(s.tracks.P1, 288, 96).length === 0]);
LK.unlink(s, Lk, 1); LK.inReg(s.tracks.P1, 96, 96)[0].p = 40; LK.sync(s);
ok.push(['unlinked place is its own', LK.inReg(s.tracks.P1, 0, 96)[0].p !== 40 && J(Lk.at) === J([0, 480])]);
LK.unlink(s, Lk, 1); ok.push(['a link of one place is gone', !s.links]);
// playback: the links field changes nothing that sounds
const p2 = CS.newProject(), s2 = p2.songs[0]; s2.tracks.P1 = { notes: [{ t: 0, d: 20, p: 60, v: 100, i: 0 }] }; const L2 = LK.make(s2, 'P1', 0, 96); LK.place(s2, L2, 0, 96);
const f1 = J(CS.songFrames(p2, s2).out); const s3 = CS.clone(s2); delete s3.links; ok.push(['playback reads the flat notes', f1 === J(CS.songFrames(p2, s3).out)]);
// a file: broken links are dropped
const bad = CS.normalize({ songs: [{ name: 'x', tracks: { P1: { notes: [] } }, links: [{ id: 0, ch: 'P1', len: 96, at: [0] }, { id: 1, ch: 'P1', len: 96, at: [0, 50] }, { id: 2, ch: 5, len: 9, at: [0, 9] }, { id: 3, ch: 'P2', len: 96, at: [0, 96] }] }] });
ok.push(['normalize keeps only a well-formed link', bad.songs[0].links.length === 1 && bad.songs[0].links[0].id === 3 && typeof bad.songs[0].links[0].sig === 'string']);
// FamiTracker: a phrase linked 4 times → text → the import links the same places; the export shares one pattern
const p4 = CS.newProject(), s4 = p4.songs[0]; s4.len = 96 * 6; s4.t16 = 6;
s4.tracks.P1 = { notes: [{ t: 0, d: 12, p: 72, v: 120, i: 0 }, { t: 24, d: 12, p: 76, v: 120, i: 0 }, { t: 48, d: 30, p: 79, v: 120, i: 0 }] };
s4.tracks.P2 = { notes: [{ t: 0, d: 90, p: 60, v: 120, i: 0 }] };
const L4 = LK.make(s4, 'P1', 0, 96); for (const b of [96, 192, 384]) LK.place(s4, L4, 0, b);
const ex = CS.ft.exportText(p4), m = ex.text.match(/^ORDER .*$/gm);
ok.push(['FT export: P1 plays one pattern in the 4 places (' + m.length + ' frames)', m.length === 6 && new Set([0, 1, 2, 4].map(k => m[k].split(':')[1].trim().split(' ')[0])).size === 1]);
const back = CS.ft.importText(ex.text).proj.songs[0], bl = (back.links || []).filter(x => x.ch === 'P1');
ok.push(['FT import finds the link: ' + (bl[0] ? J(bl[0].at) : 'none'), bl.length === 1 && J(bl[0].at) === J([0, 96, 192, 384]) && bl[0].len === 96]);
ok.push(['FT import: sync changes nothing', !LK.sync(back)]);
// imported modules: in each link, an edit in one place reaches its places only
for (const f of process.argv.slice(2)) {
  const P = CS.ftm.importFtm(new Uint8Array(fs.readFileSync(f))).proj; let n = 0, good = 0;
  for (const S of P.songs) for (const K of S.links || []) {
    const T0 = CS.clone(S.tracks), tr = S.tracks[K.ch], nt = LK.inReg(tr, K.at[1], K.len)[0]; if (!nt) continue;
    nt.v = nt.v === 1 ? 2 : 1; n++; LK.sync(S, new Set([nt]));
    const inside = q => K.at.some(a => q.t >= a && q.t < a + K.len);
    const outside = (A, ch) => (A[ch] || { notes: [] }).notes.filter(q => !(ch === K.ch && inside(q))).map(q => J(q)).sort().join();
    const others = Object.keys(T0).every(ch => outside(T0, ch) === outside(S.tracks, ch));
    const same = K.at.every(a => LK.inReg(tr, a, K.len).some(q => q.t - a === nt.t - K.at[1] && q.p === nt.p && q.v === nt.v));
    if (others && same) good++;
    S.tracks = T0; K.sig = LK.sig(LK.inReg(T0[K.ch], K.at[0], K.len), K.at[0], K.len);
  }
  ok.push([f.split('/').pop() + ': ' + good + '/' + n + ' links edit their places only', good === n]);
}
let bad2 = 0; for (const [nm, v] of ok) { console.log((v ? 'ok  ' : 'FAIL') + ' ' + nm); if (!v) bad2++; }
process.exit(bad2 ? 1 : 0);
