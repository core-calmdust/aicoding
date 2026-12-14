// NSF import: the NSF's driver is run and its sound read back (io/nsfin.js), turned into notes and instruments
// (io/nsfnotes.js); then the imported song is played by our sequencer and read back the same way, and the two are
// compared frame by frame, channel by channel: sounding, volume, pitch, duty.
//   node tools/nsfintest.js                 our own NSF export of BITBOX songs, read back
//   node tools/nsfintest.js file.nsf [n]    a file (its first n songs)
const L = require('./load.js'), CS = L.load(), fs = require('fs');
function replay(proj, si, chips) {
  const song = proj.songs[si], fr = CS.nsf.frames(proj, song).out;
  const hi = new Uint8Array(0xA000); hi.set(CS.dmcLayout(proj.samples).mem, 0x6000);
  return CS.nsfIn.decode({ frames: fr, len: song.len, loop: song.loop, mem: { hi } }, { chips });
}
const sameSmp = (u, w) => !!u && !!w && u.data.length === w.data.length && u.data.every((v, i) => v === w.data[i]) && u.rate === w.rate && !!u.loop === !!w.loop;
function compare(a, b, proj, si) {
  const song = proj.songs[si], rows = [];
  // the vibrato each frame may carry, from the notes
  for (const id of a.ids) {
    const A = a.ch[id], B = b.ch[id] || [], kind = CS.CH.find(c => c.id === id).kind, n = Math.min(A.length, song.len);
    const vibAt = new Float32Array(n), tn = ((song.tracks[id] || {}).notes || []).slice().sort((p, q) => p.t - q.t);
    // (until the channel's next note: a vibrato goes on through the release)
    tn.forEach((x, k) => { if (!x.fx || !x.fx.vd) return; const nx = tn.find((y, j) => j > k && y.t > x.t), end = nx ? nx.t : n; for (let f = x.t; f < Math.min(n, end); f++) vibAt[f] = Math.max(vibAt[f], x.fx.vd / 16); });
    let snd = 0, ok = 0, vol = 0, pit = 0, dut = 0, both = 0;
    for (let f = 0; f < n; f++) {
      const x = A[f], y = B[f]; const ax = x && x.v > 0, ay = y && y.v > 0; if (ax) snd++;
      if (ax !== !!ay) continue; ok++;
      if (!ax) continue; both++;
      if (x.v === y.v) vol++;
      const tol = kind === 'noise' || kind === 'dpcm' ? 0 : Math.max(1.01 / 16, 1.5 * 17.31 / Math.max(1, CS.CPU / (16 * 440 * Math.pow(2, (x.p - 69) / 12)))) + vibAt[f] * 2.1;   // (a vibrato runs free: its phase is the sequencer's)
      if (kind === 'dpcm' ? sameSmp(a.samples[x.p], b.samples[y.p]) : Math.abs(x.p - y.p) <= tol + 1e-6) pit++;   // (DPCM: the same sample's bytes; the two reads number them apart)
      if ((x.d | 0) === (y.d | 0) || kind === 'tri' || kind === 'saw') dut++;
    }
    if (!snd) continue;
    rows.push({ id, frames: n, sounding: snd, match: ok / n, vol: vol / Math.max(1, both), pitch: pit / Math.max(1, both), duty: dut / Math.max(1, both) });
  }
  return rows;
}
function report(name, info, songs) {
  const runs = songs.map(s => { const r = CS.nsfIn.run(info, s); return { song: s, dec: CS.nsfIn.decode(r, info) }; });
  const t0 = Date.now(), proj = CS.nsfNotes.build(info, runs); const ms = Date.now() - t0;
  const notes = proj.songs.reduce((a, s) => a + Object.values(s.tracks).reduce((b, t) => b + t.notes.length, 0), 0);
  console.log(`${name}: ${proj.songs.length} songs, ${proj.insts.length} instruments, ${notes} notes, ${proj.samples.length} samples (${ms} ms)`);
  let worst = 1;
  runs.forEach((R, k) => {
    const s = proj.songs[k], b = replay(proj, k, proj.chips), rows = compare(R.dec, b, proj, k);
    const nl = (s.links || []).length, vib = Object.values(s.tracks).reduce((a, t) => a + t.notes.filter(n => n.fx && n.fx.vd).length, 0), sl = Object.values(s.tracks).reduce((a, t) => a + t.notes.filter(n => n.fx && n.fx.slur).length, 0), po = Object.values(s.tracks).reduce((a, t) => a + t.notes.filter(n => n.fx && n.fx.port).length, 0);
    console.log(`  song ${R.song}: len ${s.len} loop ${s.loop} · t16 ${s.t16}${s.groove ? ' groove ' + s.groove : ''} bar ${s.bar} · links ${nl} · vibrato ${vib} slur ${sl} port ${po}`);
    for (const r of rows) { const m = Math.min(r.match, r.vol, r.pitch, r.duty); worst = Math.min(worst, m); console.log(`    ${r.id.padEnd(4)} sound ${(100 * r.match).toFixed(1)}%  vol ${(100 * r.vol).toFixed(1)}%  pitch ${(100 * r.pitch).toFixed(1)}%  duty ${(100 * r.duty).toFixed(1)}%  (${r.sounding} frames)`); }
  });
  return { proj, worst };
}
const arg = process.argv[2];
if (arg) {
  const info = CS.nsfIn.parse(new Uint8Array(fs.readFileSync(arg))), n = Math.min(info.songs, +(process.argv[3] || info.songs));
  report(arg, info, Array.from({ length: n }, (_, i) => i));
} else {
  let bad = 0;
  for (const id of ['zeppelin', 'mochi']) {
    const { M, Chip, g } = L.game(id); Chip.defineBank(M.insts, M.hw);
    const { proj } = CS.bitbox.importGame(M, Chip, g), file = CS.nsf.build(proj, {}).file, info = CS.nsfIn.parse(file);
    const { worst } = report(id, info, Array.from({ length: Math.min(4, info.songs) }, (_, i) => i));
    if (worst < 0.97) bad++;
  }
  // the expansion chips: a song's VRC6 parts moved onto each chip's channels (its own default instrument), and two at once
  const { M, Chip, g } = L.game('zeppelin'); Chip.defineBank(M.insts, M.hw);
  const TGT = { VRC7: ['F1', 'F2', 'F3'], FDS: ['FDS'], MMC5: ['M1', 'M2'], N163: ['N1', 'N2', 'N3'], '5B': ['S1', 'S2', 'S3'] }, FAM = { VRC7: 'fm', FDS: 'fds', MMC5: 'pulse', N163: 'n163', '5B': 'ay' };
  for (const set of [['VRC7'], ['FDS'], ['MMC5'], ['N163'], ['5B'], ['VRC6', 'VRC7']]) {
    const { proj: p } = CS.bitbox.importGame(M, Chip, g); p.songs = [p.songs[1]];
    const s = p.songs[0], src = ['V1', 'V2', 'SAW'].map(c => s.tracks[c]); p.chips = {};
    for (const chip of set) {
      if (chip === 'VRC6') { p.chips.VRC6 = true; continue; }
      p.insts.push(CS.newInst(p, FAM[chip])); const ii = p.insts.length - 1;
      TGT[chip].forEach((c, k) => { s.tracks[c] = { notes: (src[k] ? src[k].notes : []).map(n => Object.assign({}, n, { i: ii })) }; });
      p.chips[chip] = chip === 'N163' ? 3 : true;
    }
    if (!set.includes('VRC6')) ['V1', 'V2', 'SAW'].forEach(c => delete s.tracks[c]);
    const info = CS.nsfIn.parse(CS.nsf.build(p, {}).file);
    const { worst } = report(set.join('+'), info, [0]);
    if (worst < 0.97) bad++;
  }
  console.log(bad ? 'FAIL' : 'ok'); process.exit(bad ? 1 : 0);
}
