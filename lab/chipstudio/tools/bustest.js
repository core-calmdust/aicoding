// BIT8YTE test: the bus faders (song.bus, one per chip; Renderer.setBus). A bus at 0 sounds exactly as its channels
// muted; a bus at 50 % is that chip's sound at half, the other chips untouched (the mix is a sum of the chips); a
// stack's second copy has its own bus ('<chip>_2'); the buses kept silent (the mixer's M / S) are silent; the song
// keeps its buses through normalize (100 not stored); the register exports do not change.
//   node lab/chipstudio/tools/bustest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const SR = 44100, SECS = 4;
const demo = hw => { const p = CS.normalize(CS.clone(hw === 'fc' ? CS.demoFC() : CS.DEMOS[hw][0].make())); p.master = 30; return p; };   // (well under the knee: the mix stays a sum)
function rend(p, opts) {
  opts = opts || {}; const s = p.songs[0], r = new CS.Renderer(SR, 1024); r.setProject(p); r.setStage('flat');
  if (opts.mute) r.setMute(new Set(opts.mute)); if (opts.busMute) r.busMute = new Set(opts.busMute);
  return r.renderSong2(CS.compile(p, s), SECS);
}
const diff = (a, b) => { let d = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < a[k].length; i++) d = Math.max(d, Math.abs(a[k][i] - b[k][i])); return d; };
const peak = a => { let d = 0; for (const x of a[0]) d = Math.max(d, Math.abs(x)); return d; };
for (const hw of ['fc', 'gb', 'pce', 'msx']) {
  const p = demo(hw), s = p.songs[0], chans = CS.channels(p), keys = [...new Set(chans.map(CS.busKey))];
  const used = keys.filter(k => chans.some(c => CS.busKey(c) === k && CS.trackNotes(s, c.id).length));
  for (const k of used) {
    const ids = chans.filter(c => CS.busKey(c) === k).map(c => c.id);
    const p0 = CS.clone(p); p0.songs[0].bus = { [k]: 0 };
    const a = rend(p0), b = rend(p, { mute: ids }), d0 = diff(a, b);
    ok(d0 < 1e-6, hw + ' ' + k + ': the bus at 0 sounds as its channels muted (max diff ' + d0.toExponential(1) + ')');
    const ph = CS.clone(p); ph.songs[0].bus = { [k]: 50 };
    const full = rend(p), half = rend(ph), solo = rend(p, { mute: chans.filter(c => !ids.includes(c.id)).map(c => c.id) });
    const exp = [0, 1].map(j => full[j].map((x, i) => x - 0.5 * solo[j][i])), dh = diff(half, exp);
    ok(dh < 2e-3 * Math.max(1e-3, peak(full)) + 1e-5, hw + ' ' + k + ': the bus at 50 % halves that chip only (max diff ' + dh.toExponential(1) + ' of peak ' + peak(full).toFixed(3) + ')');
    const m = rend(p, { busMute: [k] }), dm = diff(m, b);
    ok(dm < 1e-6, hw + ' ' + k + ': a bus kept silent (M / S) is its channels muted (max diff ' + dm.toExponential(1) + ')');
  }
  // the register exports keep the chips' own level
  if (hw === 'fc') { const pb = CS.clone(p); pb.songs[0].bus = { '2A03': 20 }; ok(JSON.stringify(CS.compile(pb, pb.songs[0]).ch) === JSON.stringify(CS.compile(p, s).ch), 'fc: the notes compiled for the chips (NSF, ROM, VGM) are the same with a bus moved'); }
}
// a stack: the second copy's bus is its own
{
  const P0 = demo('gb'), s0 = P0.songs[0], P = CS.clone(P0); P.hw = 'multi'; P.units = [{ hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'gb', copy: 2, chips: { DMG: true } }];
  const Pn = CS.normalize(P), sn = Pn.songs[0]; for (const id in s0.tracks) sn.tracks[id + '_2'] = CS.clone(s0.tracks[id]);
  const P2 = CS.clone(Pn); P2.songs[0].bus = { DMG_2: 0 };
  const a = rend(P2), b = rend(Pn, { mute: CS.channels(Pn).filter(c => c.copy === 2).map(c => c.id) }), d = diff(a, b);
  ok(d < 1e-6, 'multi: DMG_2 at 0 silences the second handheld only (max diff ' + d.toExponential(1) + ')');
}
// normalize: kept, cleaned (100 not stored, limited to CS.BUS_MAX)
{
  const p = demo('msx'); p.songs[0].bus = { SCC: 150, PSG: 100, OPLL: 999 }; const q = CS.normalize(p);
  ok(JSON.stringify(q.songs[0].bus) === JSON.stringify({ SCC: 150, OPLL: CS.BUS_MAX }), 'normalize: ' + JSON.stringify(q.songs[0].bus));
  const r = CS.normalize(Object.assign(demo('msx'))); r.songs[0].bus = { PSG: 100 }; ok(CS.normalize(r).songs[0].bus === undefined, 'normalize: all at 100: no bus stored');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
