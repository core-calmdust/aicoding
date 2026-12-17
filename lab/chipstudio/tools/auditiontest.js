// BIT8YTE test: a preset heard or played from the library (worklet audR: chips of their own, song CS.songSound) sounds in
// the middle at 0 dB whatever the track's pan, fader and bus, and the same as on a track left as it comes; the song-wide
// sound (the S-DSP's echo) stays.   node lab/chipstudio/tools/auditiontest.js
const CS = require('./load.js').load(); const J = x => JSON.stringify(x);
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const hear = (p, C, id, I) => {
  const li = CS.layerOf(I, 100), r = new CS.Renderer(48000, 128); r.seq.playing = false; r.setProject(p); r.seq.song = C;
  r.seq.setLive(id, [0, 60, 0, 0, 15, 0, 0, 0, -1, 0, null], [CS.resolve(I)[li]]);
  const a = new Float32Array(128), b = new Float32Array(128); let el = 0, er = 0;
  for (let k = 0; k < 48000 * 0.6; k += 128) { r.render(a, 128, 0, b); for (let i = 0; i < 128; i++) { el += a[i] * a[i]; er += b[i] * b[i]; } }
  return [Math.sqrt(el), Math.sqrt(er)];
};
const near = (x, y) => Math.abs(x[0] - y[0]) < 0.01 * y[0] + 1e-6 && Math.abs(x[1] - y[1]) < 0.01 * y[1] + 1e-6;
for (const hw of ['md', 'pce', 'sfc', 'x68k', 'multi']) {
  const p = CS.normalize(JSON.parse(J(CS.DEMOS[hw][0].make()))), s = p.songs[0];
  const id = Object.keys(s.tracks).find(k => s.tracks[k].notes.length && CS.chan(k) && CS.chan(k).kind !== 'noise' && CS.chan(k).kind !== 'dpcm');
  const I = p.insts[s.tracks[id].notes[0].i] || p.insts[0];
  const tr = s.tracks[id];
  tr.pan = 0; delete tr.vol; s.bus = {}; const base = hear(p, CS.compile(p, s), id, I);
  tr.pan = -100; tr.vol = 20; s.bus = { [CS.busKey(CS.chan(id))]: 10 }; const C = CS.compile(p, s), off = hear(p, C, id, I), pure = hear(p, CS.songSound(C), id, I);
  ok(off[1] < off[0] * 0.15 && off[0] < base[0] * 0.5, hw + ' ' + id + ': on the track (pan −100, bus 10%) it is left and quiet (' + off.map(v => v.toFixed(2)) + ')');
  ok(near(pure, base) && base[0] > 0.1, hw + ' ' + id + ': the preset as on a plain track (' + pure.map(v => v.toFixed(2)) + ' = ' + base.map(v => v.toFixed(2)) + ')');
  // (the S-DSP's echo has a left and a right volume of its own: the middle is checked with it off)
  const E = CS.songSound(C); if (E.echo) E.echo = Object.assign({}, E.echo, { on: 0 }); const mid = hear(p, E, id, I);
  ok(Math.abs(mid[0] / mid[1] - 1) < 0.01, hw + ': in the middle (L/R ' + (mid[0] / mid[1]).toFixed(3) + ')');
  if (hw === 'sfc') { const e = CS.songSound(C); ok(J(e.echo) === J(C.echo) && !e.pan && !e.bus, 'sfc: the song\'s echo stays, no pan, no bus'); }
}
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
