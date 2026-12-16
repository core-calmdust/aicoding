// BIT8YTE test: the loop playback (song.cyc → compile's range, Sequencer.cycle). The sequencer goes back to the range's
// start at its end, every pass is the same sound, a note sounding across the start is heard again from there, a
// position past the range plays on (only crossing the end loops), and the song's own loop and end still work.
//   node lab/chipstudio/tools/cyctest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
for (const hw of ['fc', 'gb', 'pce', 'msx']) {
  const d = CS.DEMOS[hw][0], p = CS.normalize(JSON.parse(JSON.stringify(d.make()))), s = p.songs[0], tm = CS.TM(s);
  const a = Math.round(tm.at(2 * s.bar)), b = Math.round(tm.at(4 * s.bar)), C = CS.compile(p, s); C.range = [a, b];
  // the ticks: from before the range into it, then round and round
  const q = new CS.Sequencer(); q.setChips(p.chips, p); q.load(C); q.start(a - 30); const ticks = [];
  for (let i = 0; i < 30 + 3 * (b - a); i++) { ticks.push(q.tick); q.frame([]); }
  const wrapOk = ticks.every((t, i) => i === 0 || t === ticks[i - 1] + 1 || (ticks[i - 1] === b - 1 && t === a) || (ticks[i - 1] === b && t === a + 1));
  ok(wrapOk && Math.max(...ticks) <= b && ticks.filter(t => t === a + 1).length === 3, hw + ': the play position runs ' + (a - 30) + ' → ' + b + ' and back to ' + a + ' (3 passes)');
  // what the chips are told (the register writes of every frame): the second and third passes are the same
  const q1 = new CS.Sequencer(); q1.setChips(p.chips, p); q1.load(C); q1.start(a); const W = [];
  for (let i = 0; i < 3 * (b - a); i++) W.push(JSON.stringify(q1.frame([])));
  const P2 = W.slice(b - a, 2 * (b - a)).join('\n'), P3 = W.slice(2 * (b - a)).join('\n');
  ok(P2 === P3 && P2.length > 100, hw + ': passes 2 and 3 write the same registers (' + P2.length + ' chars)');
  // a note sounding across the start is restarted there with what is left of it
  let id = null, nt = null;
  for (const k in C.ch) { const e = C.ch[k].find(x => x[0] < a && x[0] + x[2] > a + 2); if (e) { const c = CS.CH.find(x => x.id === k); if (c && c.kind !== 'dpcm') { id = k; nt = e; break; } } }
  if (id) {
    const q2 = new CS.Sequencer(); q2.setChips(p.chips, p); q2.load(C); q2.start(b - 1); q2.frame([]); q2.frame([]);
    const v = q2.voices[id]; ok(v.on && v.note === nt[1] && v.gate === nt[0] + nt[2] - a - 1, hw + ': ' + id + '\'s note across the start (' + CS.noteName(nt[1]) + ') sounds again, gate ' + v.gate);
  }
  // past the range the song plays on; without a range the song's own loop
  const q3 = new CS.Sequencer(); q3.setChips(p.chips, p); q3.load(C); q3.start(b + 5); for (let i = 0; i < 20; i++) q3.frame([]);
  ok(q3.tick === b + 25, hw + ': started past the range, the song plays on (' + q3.tick + ')');
  const C2 = CS.compile(p, s); const q4 = new CS.Sequencer(); q4.setChips(p.chips, p); q4.load(C2); q4.start(s.len - 3); for (let i = 0; i < 6; i++) q4.frame([]);
  ok(q4.tick === (s.loop >= 0 ? s.loop + 3 : s.len), hw + ': no range: the song\'s own loop (' + q4.tick + ')');
}
// an instrument whose release holds a level (it does not fade to 0, as projects saved before the demos' fix have):
// a long tone across the range's end must not ring on round the loop
{
  const d = CS.DEMOS.msx[0], p = CS.normalize(JSON.parse(JSON.stringify(d.make()))), s = p.songs[0], tm = CS.TM(s);
  const a = Math.round(tm.at(0)), b = Math.round(tm.at(s.bar)), C = CS.compile(p, s); C.range = [a, b];
  for (const id in C.ch) C.ch[id] = [];
  const ins = { name: 'hold', vol: { v: [15, 12, 10, 8], loop: -1, rel: 2 } }; C.insts = C.insts || []; const k = C.insts.length; C.insts.push(ins);
  C.ch.K1 = [[b - 20, 60, 60, k, 15, 0, 0, 0, 0, 0, null, null]];   // from 20 frames before the end, past it
  const q = new CS.Sequencer(); q.setChips(p.chips, p); q.load(C); q.start(b - 25); const V = [];
  for (let i = 0; i < 60; i++) { q.frame([]); V.push(q.voices.K1.on ? q.voices.K1.outVol : 0); }
  const after = V.slice(25 + 4);
  ok(V[10] > 0 && after.every(v => v === 0), 'a release that holds a level ends at the turn (' + V.slice(20, 34).join(',') + ')');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
