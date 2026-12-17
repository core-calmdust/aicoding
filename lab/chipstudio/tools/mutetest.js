// BIT8YTE test: muted notes (note.mu, M on picked notes or regions). A muted note is not played (compile), nor echoed,
// nor exported (FamiTracker text, MIDI); muting every note of a channel is the same sound as no notes; a linked place's
// twins follow its mute; unmuting gives back the very same events.
//   node lab/chipstudio/tools/mutetest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const J = x => JSON.stringify(x);
for (const hw of ['fc', 'gb', 'pce', 'msx', 'md']) {
  const d = CS.DEMOS[hw][0], p = CS.normalize(JSON.parse(J(d.make()))), s = p.songs[0];
  const ids = Object.keys(s.tracks).filter(id => s.tracks[id].notes.length && !(s.tracks[id].echo && s.tracks[id].echo.src));
  const id = ids[0], tr = s.tracks[id], C0 = CS.compile(p, s);
  // mute the notes of bar 2
  const tm = CS.TM(s), a = tm.at(s.bar), e = tm.at(2 * s.bar), M = tr.notes.filter(n => n.t >= a && n.t < e);
  M.forEach(n => { n.mu = 1; }); const C1 = CS.compile(p, s);
  const inBar = C => C.ch[id].filter(x => x[0] >= a && x[0] < e).length;
  ok(M.length > 0 && inBar(C0) > 0 && inBar(C1) === 0, hw + ': ' + id + ' bar 2 muted (' + M.length + ' notes) → no events there (was ' + inBar(C0) + ')');
  ok(J(C0.ch[id].filter(x => x[0] < a)) === J(C1.ch[id].filter(x => x[0] < a)), hw + ': the events before are the same');
  M.forEach(n => { delete n.mu; }); ok(J(CS.compile(p, s)) === J(C0), hw + ': unmuted, the very same song');
  // every note of the channel muted: as if it had none
  tr.notes.forEach(n => { n.mu = 1; }); const C2 = CS.compile(p, s); ok(C2.ch[id].length === 0, hw + ': all muted → silent channel');
  const keep = tr.notes; tr.notes = []; const C3 = CS.compile(p, s); tr.notes = keep;
  ok(J(C2) === J(C3), hw + ': all muted == no notes'); tr.notes.forEach(n => { delete n.mu; });
}
// echoes: a muted note is not echoed
{
  const p = CS.normalize(JSON.parse(J(CS.DEMOS.fc[0].make()))), s = p.songs[0];
  const src = Object.keys(s.tracks).find(id => s.tracks[id].notes.length && CS.chan(id).kind === 'pulse'), dst = src === 'P1' ? 'P2' : 'P1';
  s.tracks[dst] = { notes: [], echo: { src, delay: 6, taps: 1, fade: 50 } };
  const n0 = CS.playNotes(s, dst).length; s.tracks[src].notes[0].mu = 1; const n1 = CS.playNotes(s, dst).length;
  ok(n0 > 0 && n1 === n0 - 1, 'echo: the muted note is not echoed (' + n0 + ' → ' + n1 + ')');
}
// links: the mute is part of the phrase
{
  const s = CS.newSong('x'); s.tracks.P1 = { notes: [{ t: 0, d: 6, p: 60, v: 100, i: 0 }, { t: 96, d: 6, p: 60, v: 100, i: 0 }] };
  const Lk = CS.links.make(s, 'P1', 0, 96); Lk.at.push(96); s.tracks.P1.notes[0].mu = 1; CS.links.sync(s, new Set([s.tracks.P1.notes[0]]));
  ok(s.tracks.P1.notes.every(n => n.mu), 'links: muting a place mutes its twin');
}
// exports
{
  const p = CS.normalize(JSON.parse(J(CS.DEMOS.fc[0].make()))), s = p.songs[0];
  if (CS.smf && CS.smf.write) {
    const a = CS.smf.write(p, s).length; for (const id in s.tracks) s.tracks[id].notes.forEach(n => { n.mu = 1; }); const b = CS.smf.write(p, s).length;
    ok(b < a, 'MIDI: muted notes left out (' + a + ' → ' + b + ' bytes)');
  } else console.log('skip MIDI (no CS.smf.write)');
}
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
