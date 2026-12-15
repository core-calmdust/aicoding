// The channel lines besides expression (track.auto: vol = the fader over time, mod = modulation, pb = pitch bend):
// played frame by frame where the notes become the chip's registers (so the NSF / ROM / WAV play them), kept by the
// arrange window's block edits, carried by MIDI out and in; projects from before (av < 2) keep their line as expression.
const L = require('./load.js'), CS = L.load();
const ok = []; const near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
const p = CS.normalize(CS.clone(CS.newProject())); const s = p.songs[0];
for (const id in s.tracks) s.tracks[id].notes = [];
s.len = 240; s.loop = -1; s.tracks.P1 = { notes: [{ t: 0, d: 220, p: 69, v: 127, i: 0 }] };
const reg = (q, a, b) => CS.songFrames(p, q).out.map(w => { let lo = -1, hi = -1; for (let i = 0; i < w.length; i += 2) { if (w[i] === a) lo = w[i + 1]; if (w[i] === b) hi = w[i + 1]; } return [lo, hi]; });
const held = list => { let cur = null; return list.map(v => (cur = v >= 0 ? v : cur)); };
const pers = q => { const r = reg(q, 0x4002, 0x4003); let lo = null, hi = null; return r.map(([a, b]) => { if (a >= 0) lo = a; if (b >= 0) hi = b; return lo == null ? null : lo | ((hi & 7) << 8); }); };
const vols = q => held(CS.songFrames(p, q).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === 0x4000) v = w[i + 1] & 15; return v; }));
const semis = (a, b) => 12 * Math.log2(b / a);   // period a → b: semitones down (+) / up (-)
const base = pers(s), v0 = vols(s);
// the volume line: the fader moving; at 50 it plays like the fader at 50
{
  const q = CS.clone(s); q.tracks.P1.auto = { vol: [[0, 50]] }; const r = CS.clone(s); r.tracks.P1.mix = 50;
  const a = vols(q), b = vols(r); let d = 0; for (let i = 5; i < 200; i++) if (a[i] !== b[i]) d++;
  ok.push([`vol: a line at 50 plays like the fader at 50 (${d} frames differ)`, d === 0]);
  q.tracks.P1.mix = 0; const c = vols(q); let d2 = 0; for (let i = 5; i < 200; i++) if (c[i] !== a[i]) d2++;
  ok.push([`vol: while it has a line, the fader's own value does not count (${d2} differ)`, d2 === 0]);
  ok.push(['faderAt follows the line, else track.mix', near(CS.faderAt(q, 'P1', 10), 50) && near(CS.faderAt(r, 'P1', 10), 50) && near(CS.faderAt(s, 'P1', 10), 100)]);
  q.tracks.P1.auto.exp = [[0, 50]]; ok.push(['gainAt: the fader line times expression', near(CS.gainAt(q, 'P1', 10), 0.25)]);
}
// modulation: a vibrato whose depth goes with the line
{
  const q = CS.clone(s); q.tracks.P1.auto = { mod: [[0, 0], [99, 0], [100, 127]] }; q.tracks.P1.modD = 1;
  const P = pers(q); const early = P.slice(20, 95), late = P.slice(110, 200);
  const span = a => { const v = a.filter(x => x != null); return semis(Math.min(...v), Math.max(...v)); };
  ok.push([`mod: still at 0 (${span(early).toFixed(2)} st), a wobble of ±1 semitone at 127 (${span(late).toFixed(2)} st)`, span(early) < 0.05 && span(late) > 1.6 && span(late) < 2.2]);
  q.tracks.P1.auto.mod = [[0, 64]]; ok.push([`mod: half the line, half the depth (${span(pers(q).slice(110, 200)).toFixed(2)} st)`, near(span(pers(q).slice(110, 200)), 1, 0.25)]);
}
// pitch bend: % of the range; with steps, whole semitones only
{
  const q = CS.clone(s); q.tracks.P1.pbr = 12; q.tracks.P1.auto = { pb: [[0, 0], [100, 100]] };
  const P = pers(q); const up = semis(P[150], base[150]);
  ok.push([`pb: +100 % of a 12-semitone range is an octave up (${up.toFixed(2)} st)`, near(up, 12, 0.08)]);
  const mid = semis(P[50], base[50]); ok.push([`pb: half way, half an octave (${mid.toFixed(2)} st)`, near(mid, 6, 0.15)]);
  q.tracks.P1.pbs = true; const Q = pers(q); const st = Q.slice(5, 100).map((x, i) => semis(x, base[5 + i]));
  ok.push([`pb steps: only whole semitones (${[...new Set(st.map(x => x.toFixed(2)))].slice(0, 6).join(' ')} …)`, st.every(x => near(x, Math.round(x), 0.1))]);
  q.tracks.P1.pbr = 2; q.tracks.P1.pbs = false; q.tracks.P1.auto = { pb: [[0, -100]] }; const dn = semis(pers(q)[50], base[50]);
  ok.push([`pb: the default range is 2 semitones (-100 %: ${dn.toFixed(2)} st)`, near(dn, -2, 0.08)]);
  // VRC6 and the triangle bend too
  const r = CS.clone(s); r.tracks.TRI = { notes: [{ t: 0, d: 200, p: 45, v: 127, i: 2 }], auto: { pb: [[0, 100]] } };
  const tp = held(CS.songFrames(p, r).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === 0x400A) v = w[i + 1]; return v; }));
  const r0 = CS.clone(r); delete r0.tracks.TRI.auto; const tp0 = held(CS.songFrames(p, r0).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === 0x400A) v = w[i + 1]; return v; }));
  ok.push([`pb on the triangle (period low byte ${tp0[50]} → ${tp[50]})`, tp[50] !== tp0[50]]);
}
// the arrange window: a block copied takes all its lines; a cleared block goes back to the resting values
{
  const q = CS.clone(s); q.len = 768; q.tracks.P1.notes = [{ t: 0, d: 90, p: 60, v: 127, i: 0 }];
  q.tracks.P1.auto = { vol: [[0, 80], [90, 20]], mod: [[0, 0], [90, 127]], pb: [[0, 0], [90, -50]] };
  const bar = CS.TM(q).at(q.bar); CS.arr.paste(q, CS.arr.grab(q, ['P1'], 0, bar), ['P1'], bar * 2);
  const A = q.tracks.P1.auto;
  ok.push(['paste: vol, mod and pb all copied', ['vol', 'mod', 'pb'].every(k => near(CS.autoAt(A[k], bar * 2 + 45), CS.autoAt(A[k], 45), 0.6))]);
  CS.arr.clear(q, ['P1'], bar * 2, bar * 3);
  ok.push(['clear: mod and pb back to 0, vol back to the fader (100)', near(CS.autoAt(A.mod, bar * 2 + 45), 0) && near(CS.autoAt(q.tracks.P1.auto.pb, bar * 2 + 45), 0) && near(CS.autoAt(q.tracks.P1.auto.vol, bar * 2 + 45), 100)]);
}
// MIDI: vol as CC 7, mod as CC 1, the bend with its range (RPN 0), and back
{
  const q = CS.clone(s); q.tracks.P1.pbr = 7; q.tracks.P1.auto = { vol: [[0, 100], [100, 40]], mod: [[0, 0], [100, 90]], pb: [[0, 0], [100, 60]] };
  const M = CS.smf.read(CS.smf.write(p, q)), part = M.parts[0];
  ok.push([`MIDI out: CC 7 and CC 1 and pitch bend (${part.cc.filter(c => c[1] === 7).length} / ${part.cc.filter(c => c[1] === 1).length} / ${(part.pb || []).length}), range ${part.pbr}`, part.cc.some(c => c[1] === 7) && part.cc.some(c => c[1] === 1) && (part.pb || []).length > 10 && part.pbr === 7]);
  const map = {}; map[part.key] = 'P1'; const r = CS.smf.toSong(M, p, map, null), A = r.song.tracks.P1.auto || {};
  ok.push([`MIDI in: vol ${A.vol ? CS.autoAt(A.vol, 100).toFixed(0) : '-'}, mod ${A.mod ? CS.autoAt(A.mod, 100, 0).toFixed(0) : '-'}, pb ${A.pb ? CS.autoAt(A.pb, 100, 0).toFixed(0) : '-'} % (range ${r.song.tracks.P1.pbr})`, A.vol && near(CS.autoAt(A.vol, 100), 40, 1.5) && A.mod && near(CS.autoAt(A.mod, 100, 0), 90, 1.5) && A.pb && near(CS.autoAt(A.pb, 100, 0), 60, 1.5) && r.song.tracks.P1.pbr === 7]);
}
// a project from before: its one line (auto.vol) was a gain that left the fader alone → expression
{
  const old = CS.clone(p); delete old.av; old.songs[0].tracks.P1.auto = { vol: [[0, 50]] };
  const n = CS.normalize(old).songs[0].tracks.P1.auto; ok.push([`av < 2: auto.vol becomes expression (${JSON.stringify(n)})`, n && !n.vol && n.exp && n.exp[0][1] === 50]);
  const nw = CS.clone(p); nw.songs[0].tracks.P1.auto = { vol: [[0, 50]] }; const n2 = CS.normalize(nw).songs[0].tracks.P1.auto;
  ok.push(['av 2: vol stays the volume line', n2 && n2.vol && !n2.exp]);
  const j = CS.clone(p); Object.assign(j.songs[0].tracks.P1, { modR: 0, modD: 9, pbr: 99, pbs: 1, auto: { mod: [[0, 300]], pb: [[0, -400]], junk: [[0, 1]] } });
  const t = CS.normalize(j).songs[0].tracks.P1; ok.push([`normalize: ranges (${JSON.stringify([t.modR, t.modD, t.pbr, t.pbs, t.auto])})`, t.modR == null && t.modD === 2 && t.pbr === 24 && t.pbs === true && t.auto.mod[0][1] === 127 && t.auto.pb[0][1] === -100 && !t.auto.junk]);
}
let fail = 0; for (const [n, v] of ok) { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n); }
process.exit(fail ? 1 : 0);
