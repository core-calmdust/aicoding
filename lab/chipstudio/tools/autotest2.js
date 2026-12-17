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
// the pan line (stereo hardware): the GB's NR51 (left / both / right), the PC Engine's balance, a note's own pan first
{
  const g = CS.normalize(CS.clone(CS.newProject('gb'))), gs = g.songs[0]; for (const id in gs.tracks) gs.tracks[id].notes = [];
  gs.len = 240; gs.loop = -1; gs.tracks.G1 = { notes: [{ t: 0, d: 220, p: 69, v: 127, i: 0 }], auto: { pan: [[0, -100], [100, -100], [101, 100]] } };
  const frames = (pj, q) => { const C = CS.compile(pj, q), sq = new CS.Sequencer(); sq.setChips(pj.chips, pj); sq.load(C); sq.start(0); const o = []; for (let f = 0; f < C.len; f++) o.push(sq.frame([])); return { out: o }; };
  const nr51 = q => held(frames(g, q).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === 0xFF25) v = w[i + 1]; return v; }));
  const a = nr51(gs); ok.push([`GB pan line: left then right (NR51 G1 bits ${(a[50] & 0x11).toString(16)} → ${(a[150] & 0x11).toString(16)})`, (a[50] & 0x11) === 0x10 && (a[150] & 0x11) === 0x01]);
  const q = CS.clone(gs); q.tracks.G1.notes[0].fx = { pan: 0 }; const b = nr51(q); ok.push(["GB: a note's own pan wins over the line", (b[150] & 0x11) === 0x11]);
  ok.push(['panAt: the line, else track.pan', CS.panAt(gs, 'G1', 150) === 100 && CS.panAt(Object.assign(CS.clone(gs), {}), 'G2', 5) === 0]);
  const M = CS.smf.read(CS.smf.write(g, gs)), part = M.parts[0], c10 = part.cc.filter(c => c[1] === 10);
  ok.push([`MIDI out: the pan line as CC 10 (${c10.map(c => c[2]).join(' ')})`, c10.length >= 2 && c10[0][2] === 0 && c10[c10.length - 1][2] === 127]);
  const map = {}; map[part.key] = 'G1'; const r = CS.smf.toSong(M, g, map, null), A = r.song.tracks.G1.auto || {};
  ok.push([`MIDI in: CC 10 back as the pan line (${A.pan ? CS.autoAt(A.pan, 50) + ' → ' + CS.autoAt(A.pan, 150) : '-'})`, A.pan && CS.autoAt(A.pan, 50) === -100 && CS.autoAt(A.pan, 150) === 100]);
  const k = CS.normalize(CS.clone(CS.newProject('pce'))), ks = k.songs[0]; for (const id in ks.tracks) ks.tracks[id].notes = [];
  ks.len = 240; ks.loop = -1; ks.tracks.H1 = { notes: [{ t: 0, d: 220, p: 69, v: 127, i: 0 }], auto: { pan: [[0, -100], [50, -100], [150, 100]] } };
  const bal = held(frames(k, ks).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === (0x40000 | 5)) v = w[i + 1]; return v; }));
  ok.push([`PCE pan line: the balance sweeps left to right (${bal[20].toString(16)} → ${bal[100].toString(16)} → ${bal[180].toString(16)})`, bal[20] === 0xF0 && bal[100] === 0xFF && bal[180] === 0x0F]);
  ok.push(['mono hardware: no pan line (autoFits)', !CS.autoFits('pan', 'P1') && CS.autoFits('pan', 'G1') && CS.autoFits('pan', 'H1')]);
  // a stereo machine's mono chips (the MD's PSG, the OPNA / OPNB's SSG, the X68K's PCM driver, the SMS's FM unit): no panner, no pan line
  const mono = ['Q1', 'QN', 'WS1', 'ZS3', 'XP1', 'U1', 'UR'], pans = ['Y1', 'YD', 'W1', 'WR', 'WB', 'ZA1', 'ZB', 'X1', 'T1', 'D1', 'R1'];
  ok.push([`mono chips of stereo machines: no pan (${mono.filter(id => CS.chPans(CS.chan(id))).join(' ') || '-'}), the rest pan (${pans.filter(id => !CS.chPans(CS.chan(id))).join(' ') || '-'})`,
    mono.every(id => !CS.autoFits('pan', id) && !CS.panKind(CS.chan(id)) && !CS.fxFits('pan', CS.chan(id).kind, id)) && pans.every(id => CS.autoFits('pan', id) && CS.panKind(CS.chan(id)))]);
  // the MD's DAC: its pan through FM6's left / right bits (the script's chips and the engine's)
  const d = CS.normalize(CS.clone(CS.newProject('md'))), ds = d.songs[0]; for (const id in ds.tracks) ds.tracks[id].notes = [];
  if (!(d.pcm || []).length) d.pcm = CS.pcmKit();
  ds.len = 60; ds.loop = -1; ds.tracks.YD = { notes: [{ t: 0, d: 40, p: 0, v: 127 }] };
  const side = (pan, js) => { const q = CS.clone(ds); q.tracks.YD.pan = pan; const r = new CS.Renderer(44100, 1024); if (js) r.w = null; r.setProject(d); r.setStage('flat'); if (js) r.w = null; const [a, b] = r.renderSong2(CS.compile(d, q), 1); let l = 0, rr = 0; for (let i = 0; i < a.length; i++) { l += a[i] * a[i]; rr += b[i] * b[i]; } return l / (l + rr || 1); };
  for (const js of [false, true]) { const a = side(-100, js), b = side(100, js), c = side(0, js); ok.push([`MD DAC pan${js ? ' (script)' : ''}: left ${a.toFixed(2)}, right ${(1 - b).toFixed(2)}, middle ${c.toFixed(2)}`, a > 0.99 && b < 0.01 && Math.abs(c - 0.5) < 0.01]); }
}
// the master fader: a gain on the whole mix (the renderer: WAV, video, the preview), the VGM's volume field, kept tidy
{
  const m = CS.clone(p); const C = CS.compile(m, m.songs[0]);
  const peak = mv => { if (mv == null) delete m.master; else m.master = mv; const r = new CS.Renderer(44100, 1024); r.setProject(m); const o = r.renderSong(C, 2); let k = 0; for (const x of o) k = Math.max(k, Math.abs(x)); return k; };
  const a = peak(null), b = peak(50), z = peak(0);
  ok.push([`master: 50 % halves the level (${a.toFixed(3)} → ${b.toFixed(3)}), 0 is silent`, near(b, a / 2, a * 0.02) && z === 0]);
  const g = CS.normalize(CS.clone(CS.newProject('gb'))); g.songs[0].tracks.G1 = { notes: [{ t: 0, d: 30, p: 69, v: 127, i: 0 }] }; g.songs[0].len = 60;
  const v1 = CS.vgm.render(g, g.songs[0]); g.master = 200; const v2 = CS.vgm.render(g, g.songs[0]); g.master = 50; const v3 = CS.vgm.render(g, g.songs[0]);
  ok.push([`VGM: the master as the volume modifier (${v1[0x7C]}, ${v2[0x7C]}, ${(v3[0x7C] << 24) >> 24})`, v1[0x7C] === 0 && v2[0x7C] === 32 && ((v3[0x7C] << 24) >> 24) === -32]);
  const n = CS.normalize(Object.assign(CS.clone(p), { master: 999 })), u = CS.normalize(Object.assign(CS.clone(p), { master: 100 }));
  ok.push([`normalize: master kept in 0-${CS.MASTER_MAX}, 100 not stored (${n.master}, ${u.master})`, n.master === CS.MASTER_MAX && u.master === undefined]);
}
let fail = 0; for (const [n, v] of ok) { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n); }
process.exit(fail ? 1 : 0);
