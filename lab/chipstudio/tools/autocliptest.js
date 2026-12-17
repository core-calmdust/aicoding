// BIT8YTE test: copying and pasting automation points (js/ui/autoedit.js grab / paste): the picked points from the
// first one, bends kept only on segments copied whole, the span replaced and joined to the points around, the old
// value held where a side has no point, another line read across its range, the song's end, undo-free cleanup.
//   node lab/chipstudio/tools/autocliptest.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('./load.js'), CS = L.load();
vm.runInThisContext(fs.readFileSync(path.join(L.HERE, 'js/ui/autoedit.js'), 'utf8'), { filename: 'autoedit.js' });
const ok = [];
const p = CS.normalize(CS.clone(CS.newProject())), s = p.songs[0]; s.len = 960;
const app = { song: () => s, trackOf: id => s.tracks[id], begin() {}, commit() {}, touched() {} };
const AE = new globalThis.StudioAutoEdit(app);
const view = (id, k) => Object.assign({ id, k, track: () => s.tracks[id] || (s.tracks[id] = { notes: [] }), tx: t => t, xt: x => x, len: s.len, snap: t => Math.round(t / 6) * 6 }, globalThis.StudioAutoEdit.geom(k, 0, 100));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const tr = id => s.tracks[id] || (s.tracks[id] = { notes: [] });
// a swell with a bend, picked in part
tr('P1').auto = { vol: [[0, 100], [96, 20, 0.5], [192, 120], [288, 60], [384, 100]] };
let V = view('P1', 'vol'); const P = tr('P1').auto.vol;
AE.sel = new Set([P[1], P[2], P[3]]);
let C = AE.grab(V);
ok.push(['grab: the picked points from the first one, its bend kept (its segment is copied whole)', eq(C, { k: 'vol', pts: [[0, 20, 0.5], [96, 120], [192, 60]] })]);
AE.sel = new Set([P[1], P[3]]);
ok.push(['grab: a bend whose segment is not copied whole is dropped', eq(AE.grab(V).pts, [[0, 20], [192, 60]])]);
AE.sel = new Set(); ok.push(['grab: nothing picked, no clipboard', AE.grab(V) === null]);
// into an empty line on another channel: the old value (the resting one) holds up to the paste and after it
let V2 = view('P2', 'vol'); let n = AE.paste(V2, C, 480);
ok.push([`paste into an empty line: the resting value held on both sides (${JSON.stringify(tr('P2').auto.vol)})`, n === 3 && eq(tr('P2').auto.vol, [[479, 100], [480, 20, 0.5], [576, 120], [672, 60], [673, 100]])]);
ok.push(['paste: the pasted points are picked', AE.sel.size === 3 && [...AE.sel].every(q => [480, 576, 672].includes(q[0]))]);
// over an existing line: the span replaced, joined to the points on both sides
tr('P3').auto = { vol: [[0, 100], [100, 50], [200, 70], [300, 90], [600, 30]] };
AE.paste(view('P3', 'vol'), C, 150);
ok.push([`paste over a line: the points in its span replaced, joined to those around (${JSON.stringify(tr('P3').auto.vol)})`, eq(tr('P3').auto.vol, [[0, 100], [100, 50], [150, 20, 0.5], [246, 120], [342, 60], [600, 30]])]);
// at tick 0: nothing before to hold
tr('P4').auto = { exp: [[0, 80], [500, 80]] };
AE.paste(view('P4', 'exp'), { k: 'exp', pts: [[0, 10], [48, 150]] }, 0);
ok.push([`paste at 0: no point put before (${JSON.stringify(tr('P4').auto.exp)})`, tr('P4').auto.exp[0][0] === 0 && tr('P4').auto.exp[0][1] === 10]);
// one point: just put in, the line runs through it
tr('P5').auto = { vol: [[0, 100], [400, 0]] };
AE.paste(view('P5', 'vol'), { k: 'vol', pts: [[0, 140]] }, 200);
ok.push([`one point: put into the line (${JSON.stringify(tr('P5').auto.vol)})`, eq(tr('P5').auto.vol, [[0, 100], [200, 140], [400, 0]])]);
// another kind of line: read across its range
tr('P6').auto = {}; AE.paste(view('P6', 'mod'), { k: 'vol', pts: [[0, 0], [96, 150], [192, 75]] }, 96);
const M = tr('P6').auto.mod; ok.push([`VOL → MOD: 0 / 150 / 75 % become 0 / 127 / 64 (${JSON.stringify(M)})`, eq(M.filter(q => q[0] >= 96 && q[0] <= 288).map(q => q[1]), [0, 127, 64])]);
tr('P7').auto = {}; AE.paste(view('P7', 'pb'), { k: 'mod', pts: [[0, 0], [96, 127]] }, 0);
ok.push(['MOD → PB: 0..127 become −100..100', eq(tr('P7').auto.pb.map(q => q[1]), [-100, 100, 0])]);
// bends in steps keep to whole semitones
tr('P8').pbs = true; tr('P8').pbr = 2; AE.paste(view('P8', 'pb'), { k: 'pb', pts: [[0, 30], [96, 80]] }, 0);
ok.push([`PB in steps: whole semitones (${JSON.stringify(tr('P8').auto.pb)})`, tr('P8').auto.pb.every(q => q[1] % 50 === 0)]);
// past the song's end: cut there, with the value the line has at the end
tr('P9').auto = {}; AE.paste(view('P9', 'exp'), { k: 'exp', pts: [[0, 0], [200, 100]] }, 860);
const E = tr('P9').auto.exp; ok.push([`past the end: cut at the end (${JSON.stringify(E)})`, E[E.length - 1][0] === 960 && E[E.length - 1][1] === 50 && E.every(q => q[0] <= 960)]);
ok.push(['a paste starting past the end does nothing', AE.paste(view('P9', 'exp'), C, 2000) === 0]);
// pasted values equal to the resting one everywhere: the line goes away (as drawing it would)
tr('N1').auto = undefined; delete tr('N1').auto; AE.paste(view('N1', 'exp'), { k: 'exp', pts: [[0, 100], [96, 100]] }, 96);
ok.push(['a flat paste at the resting value leaves no line', !tr('N1').auto]);
// the triangle: its volume line is on or off
AE.paste(view('TRI', 'vol'), { k: 'vol', pts: [[0, 30], [96, 90]] }, 0);
ok.push([`triangle volume: on / off only (${JSON.stringify(tr('TRI').auto.vol)})`, tr('TRI').auto.vol.every(q => q[1] === 0 || q[1] === 100)]);
let fail = 0; for (const [m, g] of ok) { console.log((g ? 'ok   ' : 'FAIL ') + m); if (!g) fail++; }
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
