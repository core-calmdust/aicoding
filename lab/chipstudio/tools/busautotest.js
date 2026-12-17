// BIT8YTE test: the bus tracks' automation (song.busAuto[key | 'master'], Renderer.busGains). A flat line at v sounds
// as the bus's fader at v; a line from 100 down to 0 fades that chip out (its level falls over the song, the other
// chips untouched); a master line at v sounds as the master fader at v; the line wins over the fader; a stack's
// second copy has its own; normalize keeps (sorted, clamped) lines and drops empty ones; the register exports do not
// change.   node lab/chipstudio/tools/busautotest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const SR = 44100, SECS = 4;
const demo = hw => { const p = CS.normalize(CS.clone(hw === 'fc' ? CS.demoFC() : CS.DEMOS[hw][0].make())); p.master = 30; return p; };
const rend = p => { const r = new CS.Renderer(SR, 1024); r.setProject(p); r.setStage('flat'); return r.renderSong2(CS.compile(p, p.songs[0]), SECS); };
const diff = (a, b) => { let d = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < a[k].length; i++) d = Math.max(d, Math.abs(a[k][i] - b[k][i])); return d; };
const rms = (a, i0, i1) => { i0 = Math.round(i0); i1 = Math.round(i1); let s = 0; for (let i = i0; i < i1; i++) s += a[0][i] * a[0][i] + a[1][i] * a[1][i]; return Math.sqrt(s / (2 * (i1 - i0))); };
const with_ = (p, f) => { const q = CS.clone(p); f(q.songs[0], q); return q; };
for (const hw of ['fc', 'md', 'msx']) {
  const p = demo(hw), chans = CS.channels(p), keys = [...new Set(chans.map(CS.busKey))].filter(k => chans.some(c => CS.busKey(c) === k && CS.trackNotes(p.songs[0], c.id).length));
  const k = keys[0];
  const a = rend(with_(p, s => { s.busAuto = { [k]: [[0, 40]] }; })), b = rend(with_(p, s => { s.bus = { [k]: 40 }; }));
  ok(diff(a, b) < 1e-9, hw + ' ' + k + ': a flat line at 40 % sounds as the fader at 40 %');
  const c = rend(with_(p, s => { s.bus = { [k]: 150 }; s.busAuto = { [k]: [[0, 40]] }; }));
  ok(diff(c, b) < 1e-9, hw + ' ' + k + ': the line wins over the fader');
  const m1 = rend(with_(p, s => { s.busAuto = { master: [[0, 25]] }; })), m2 = rend(with_(p, (s, q) => { q.master = 25; }));
  ok(diff(m1, m2) < 1e-9, hw + ': a master line at 25 % sounds as the master fader at 25 %');
  // a fade out over the song's first seconds: that chip only (others = the solo of the rest)
    const end = (() => { const s = p.songs[0]; const r = new CS.Renderer(SR, 1024); r.setProject(p); const C = CS.compile(p, s); r.seq.load(C); r.seq.start(0); let n = 0; while (n < SR * 3) { r.render(new Float32Array(1024), 1024, 0, new Float32Array(1024)); n += 1024; } return r.seq.tick; })();
  const f = rend(with_(p, s => { s.busAuto = { [k]: [[0, 100], [end, 0]] }; }));
  const rest = rend(with_(p, s => { s.bus = { [k]: 0 }; }));
  const w0 = Math.round(SR * 3.3), w1 = Math.round(SR * 3.95), tail = rms([f[0].slice(w0, w1).map((x, i) => x - rest[0][w0 + i]), f[1].slice(w0, w1).map((x, i) => x - rest[1][w0 + i])], 0, w1 - w0) / Math.max(1e-9, rms(rend(p), w0, w1));
  ok(tail < 0.01, hw + ' ' + k + ': after the fade the chip is silent and the rest plays on (rest ' + tail.toExponential(1) + ' of the mix: the output stage\'s high-pass settling)');
  const full = rend(p), only = [0, 1].map(j => full[j].map((x, i) => x - rest[j][i])), fo = [0, 1].map(j => f[j].map((x, i) => x - rest[j][i]));
  const r0 = rms(fo, SR * 0.6, SR * 1.0) / Math.max(1e-9, rms(only, SR * 0.6, SR * 1.0)), r1 = rms(fo, SR * 2.2, SR * 2.6) / Math.max(1e-9, rms(only, SR * 2.2, SR * 2.6));
  ok(r0 > r1 && r0 > 0.6 && r0 < 0.95 && r1 < 0.35, hw + ' ' + k + ': the chip falls over the fade (' + r0.toFixed(2) + ' → ' + r1.toFixed(2) + ')');
}
{ // a stack: the second copy's bus has its own line
  const G = CS.normalize(CS.clone(CS.DEMOS.gb[0].make())), p = CS.normalize({ hw: 'multi', units: [{ hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'gb', copy: 2, chips: { DMG: true } }], insts: G.insts, songs: [CS.clone(G.songs[0])] });
  for (const id in G.songs[0].tracks) p.songs[0].tracks[id + '_2'] = CS.clone(G.songs[0].tracks[id]);
  const chans = CS.channels(p), k2 = [...new Set(chans.map(CS.busKey))].find(k => /_2$/.test(k));
  if (k2) { p.master = 30; const a = rend(with_(p, s => { s.busAuto = { [k2]: [[0, 0]] }; })), b = rend(with_(p, s => { s.bus = { [k2]: 0 }; }));
    ok(diff(a, b) < 1e-9, 'stack ' + k2 + ': its own line'); } else ok(true, 'stack: no second copy in the demo (skipped)');
}
{ // normalize
  const p = demo('fc'); p.songs[0].busAuto = { '2A03': [[96, 500], [0, 50, 0.5], [0.4, 60]], VRC6: [], master: [[0, 120]] };
  const q = CS.normalize(CS.clone(p)), B = q.songs[0].busAuto;
  ok(JSON.stringify(B) === JSON.stringify({ '2A03': [[0, 60], [96, 200]], master: [[0, 120]] }), 'normalize: sorted, whole ticks, clamped, one a tick, empty dropped (' + JSON.stringify(B) + ')');
  const q2 = CS.normalize(CS.clone(Object.assign(p, {}))); q2.songs[0].busAuto = { VRC6: [] }; const q3 = CS.normalize(q2); ok(!q3.songs[0].busAuto, 'normalize: no lines, no busAuto');
}
{ // the register exports keep their level
  const p = demo('fc'), q = with_(p, s => { s.busAuto = { '2A03': [[0, 10]], master: [[0, 10]] }; });
  const a = CS.nsf.build(p, {}).file, b = CS.nsf.build(q, {}).file; ok(Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0, 'NSF: unchanged');
  const g = demo('gb'), h = with_(g, s => { s.busAuto = { DMG: [[0, 10]], master: [[0, 10]] }; }); const v1 = CS.vgm.render(g, g.songs[0]), v2 = CS.vgm.render(h, h.songs[0]); ok(Buffer.compare(Buffer.from(v1), Buffer.from(v2)) === 0, 'VGM: unchanged');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
