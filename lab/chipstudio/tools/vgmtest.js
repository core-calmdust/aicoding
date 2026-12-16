// BIT8YTE test: the VGM export (js/io/vgm.js) read back by a small VGM player written here (header, waits, the
// loop, the GD3 tag), its writes played on a fresh GB APU and compared with what the page's renderer plays.
//   node lab/chipstudio/tools/vgmtest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const u32 = (b, a) => (b[a] | (b[a + 1] << 8) | (b[a + 2] << 16) | (b[a + 3] << 24)) >>> 0;
function song(loop) {
  const p = CS.newProject('gb'), s = p.songs[0]; s.len = 6 * 16 * 4; s.loop = loop; s.title = 'テスト曲'; p.title = 'GB テスト'; p.author = 'BIT8YTE';
  const N = (id, arr) => { s.tracks[id] = { notes: arr.map(([t, d, pp, v, i]) => ({ t: t * 6, d: d * 6, p: pp, v, i })) }; };
  N('G1', [[0, 4, 72, 110, 0], [4, 4, 76, 90, 0], [8, 4, 79, 80, 0], [12, 4, 84, 120, 0], [16, 8, 83, 100, 0], [24, 8, 79, 70, 0], [32, 2, 72, 100, 0, { sw: 0x19 }], [40, 16, 76, 100, 0]]);
  s.tracks.G1.notes[6].fx = { sw: 0x1A };
  N('G2', [[0, 16, 64, 80, 1], [16, 16, 62, 80, 1], [32, 32, 60, 100, 1]]); s.tracks.G2.pan = -100;
  N('GW', [[0, 2, 40, 100, 2], [4, 2, 40, 100, 2], [8, 2, 43, 100, 2], [12, 2, 45, 110, 3], [16, 2, 38, 100, 2], [20, 2, 38, 100, 3], [24, 30, 43, 100, 3]]); s.tracks.GW.pan = 100;
  N('GN', [[0, 1, 9, 100, 4], [4, 1, 1, 100, 6], [8, 1, 5, 100, 5], [12, 1, 1, 100, 6], [16, 1, 9, 100, 4], [20, 1, 1, 110, 6], [24, 1, 5, 100, 5], [28, 1, 1, 100, 6]]);
  return p;
}
// a VGM player for the DMG: [left, right] at 44100 Hz, `extra` samples past the end following the loop
function play(v, extra) {
  const SR = 44100, data = 0x34 + u32(v, 0x34), loopOff = u32(v, 0x1C) ? 0x1C + u32(v, 0x1C) : 0, total = u32(v, 0x18);
  const N = total + (loopOff ? extra : 0), bl = new CS.Blip(CS.GB_CLOCK, SR, 1024), br = new CS.Blip(CS.GB_CLOCK, SR, 1024), gb = new CS.GBAPU(bl, br);
  const r = new CS.Renderer(SR, 1024); r.setProject({ hw: 'gb', chips: {} }); r.setStage('gb');
  const Lo = new Float32Array(N), Ro = new Float32Array(N), TL = new Float32Array(1024), TR = new Float32Array(1024);
  let pos = data, t = 0, blk = 0, loops = 0; const F = CS.GB_CLOCK / SR;
  const flush = upto => { while (t >= blk + 1024 || (upto && t > blk)) { const n = Math.min(1024, t - blk); gb.end(n * F); TL.fill(0); TR.fill(0); bl.read(TL, n, 1); br.read(TR, n, 1); r.post(TL, Lo, blk, n, r.fl[0]); r.post(TR, Ro, blk, n, r.fl[1]); blk += n; } };
  while (t < N) {
    const c = v[pos];
    if (c === 0xB3) { gb.write(0xFF10 + v[pos + 1], v[pos + 2], (t - blk) * F); pos += 3; continue; }
    let w = 0;
    if (c === 0x61) { w = v[pos + 1] | (v[pos + 2] << 8); pos += 3; } else if (c === 0x62) { w = 735; pos++; } else if (c === 0x63) { w = 882; pos++; }
    else if (c >= 0x70 && c <= 0x7F) { w = c - 0x6F; pos++; }
    else if (c === 0x66) { if (!loopOff) break; pos = loopOff; loops++; continue; }
    else throw new Error('command ' + c.toString(16) + ' at ' + pos);
    // a wait may cross blocks: the writes so far go into this block
    let left = Math.min(w, N - t); while (left > 0) { const room = blk + 1024 - t, k = Math.min(left, room); t += k; left -= k; flush(false); }
  }
  flush(true);
  return { L: Lo.subarray(0, Math.min(N, blk)), R: Ro.subarray(0, Math.min(N, blk)), loops };
}
function gd3(v) { const at = 0x14 + u32(v, 0x14), n = u32(v, at + 8), s = []; for (let i = 0; i < n; i += 2) s.push(v[at + 12 + i] | (v[at + 13 + i] << 8)); return String.fromCharCode(...s).split('\0'); }
for (const loop of [0, -1]) {
  const p = song(loop), s = p.songs[0], v = CS.vgm.render(p, s);
  ok(String.fromCharCode(...v.subarray(0, 4)) === 'Vgm ' && u32(v, 4) === v.length - 4 && u32(v, 8) === 0x161 && u32(v, 0x80) === 4194304, 'header (loop ' + loop + '): Vgm, EOF, 1.61, DMG clock');
  const frames = loop >= 0 ? s.len : s.len + 90, want = Math.round(frames * 44100 / CS.FPS);
  ok(Math.abs(u32(v, 0x18) - want) <= 1, 'total samples ' + u32(v, 0x18) + ' ≈ ' + want);
  if (loop >= 0) ok(u32(v, 0x1C) > 0 && u32(v, 0x20) === u32(v, 0x18), 'loop offset and loop samples (the whole song)'); else ok(!u32(v, 0x1C), 'no loop');
  const g = gd3(v); ok(g[0] === 'テスト曲' && g[2] === 'GB テスト' && g[6] === 'BIT8YTE', 'GD3: title, game, author in UTF-16 (' + g.slice(0, 7).join(' / ') + ')');
  // the file played back against the renderer, one channel at a time (in a mix the channels' phases add up
  // differently from window to window). The writes land on whole samples in the file and at the exact cycle in the
  // renderer, so the noise and the pulses' free-running phases differ sample by sample: compared are each 10 ms
  // window's level and its zero crossings.
  const env = (a, b) => { const W = 441, n = Math.min(a.length, b.length); let d = 0, e = 0, zd = 0, zn = 0;
    for (let i = 0; i + W <= n; i += W) { let ea = 0, eb = 0, za = 0, zb = 0; for (let k = i; k < i + W; k++) { ea += a[k] * a[k]; eb += b[k] * b[k]; if (k > i) { if ((a[k - 1] < 0) !== (a[k] < 0)) za++; if ((b[k - 1] < 0) !== (b[k] < 0)) zb++; } }
      ea = Math.sqrt(ea / W); eb = Math.sqrt(eb / W); d += (ea - eb) ** 2; e += eb * eb; if (eb > 0.01) { zd += Math.abs(za - zb); zn += zb; } }
    return Math.max(Math.sqrt(d / Math.max(1e-12, e)), zd / Math.max(1, zn)); };
  const errs = [];
  for (const id of ['G1', 'G2', 'GW', 'GN']) {
    const q = song(loop), qs = q.songs[0]; for (const k in qs.tracks) if (k !== id) delete qs.tracks[k];
    const P = play(CS.vgm.render(q, qs), loop >= 0 ? 44100 * 2 : 0);
    const r = new CS.Renderer(44100, 1024); r.setProject(q); r.setStage('gb'); const [Lr, Rr] = r.renderSong2(CS.compile(q, qs), P.L.length / 44100);
    errs.push(id + ' ' + Math.max(env(P.L, Lr), env(P.R, Rr)).toFixed(3) + (loop >= 0 && id === 'G1' ? ' (loop ' + P.loops + '×)' : ''));
  }
  ok(errs.every(x => +x.split(' ')[1] < 0.06), 'each channel played back like the renderer (level / crossings error): ' + errs.join(', '));
  const r = new CS.Renderer(44100, 1024); r.setProject(p); r.setStage('gb'); const [Lr, Rr] = r.renderSong2(CS.compile(p, s), 4);
  let dLR = 0; for (let i = 0; i < Lr.length; i++) dLR += (Lr[i] - Rr[i]) ** 2; ok(dLR > 1, 'the pans make the sides differ');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
