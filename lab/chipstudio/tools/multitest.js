// BIT8YTE test: the multi mode (a stack of machines, CS.HW.multi). A stack of one machine sounds exactly like that
// machine; a second copy of it adds its channels (ids <id>_2) and doubles the sound; the loop playback turns every unit
// back together; the VGM of a stack writes each machine's chip as its own VGM would (a second copy of a chip type as
// the second chip, its header clock marked dual) and leaves out what VGM has no chip for.
//   node lab/chipstudio/tools/multitest.js
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const SR = 48000;
function rend(P, s, secs) {
  const C = CS.compile(P, s), r = new CS.Renderer(SR, 1024); r.setProject(P); r.setStage(CS.HW[CS.hwOf(P)].stages[0]); r.seq.load(C); r.seq.start(0);
  const N = SR * secs, Lo = new Float32Array(N), Ro = new Float32Array(N); for (let i = 0; i < N; i += 1024) r.render(Lo, Math.min(1024, N - i), i, Ro); return [Lo, Ro];
}
const rms = a => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length);
const demo = hw => CS.normalize(CS.clone(hw === 'fc' ? CS.demoFC() : CS.DEMOS[hw][0].make()));
const stack = (P0, n) => { const P = CS.clone(P0); P.hw = 'multi'; P.units = []; for (let k = 1; k <= n; k++) P.units.push({ hw: P0.hw, copy: k, chips: Object.assign({ [CS.HW[P0.hw].chips[0]]: true }, P0.chips) }); return CS.normalize(P); };
for (const hw of CS.HW_LIST) {
  const P0 = demo(hw), s = P0.songs[0], [L0, R0] = rend(P0, s, 5);
  const P1 = stack(P0, 1), [L1, R1] = rend(P1, s, 5);
  let d = 0; for (let i = 0; i < L0.length; i++) d = Math.max(d, Math.abs(L0[i] - L1[i]), Math.abs(R0[i] - R1[i]));
  ok(d < 1e-6 && CS.channels(P1).length === CS.channels(P0).length, hw + ': a stack of one ' + hw + ' sounds the same (max diff ' + d.toExponential(1) + ', ' + CS.channels(P1).length + ' channels)');
  const P2 = stack(P0, 2), s2 = CS.clone(s); for (const id in s.tracks) s2.tracks[id + '_2'] = CS.clone(s.tracks[id]);
  P2.master = CS.masterOf(P0) / 2;   // (half the master: the two copies' sum before the knee)
  const [L2] = rend(P2, s2, 5), ids2 = CS.channels(P2).map(c => c.id);
  ok(ids2.length === 2 * CS.channels(P0).length && ids2.filter(id => /_2$/.test(id)).length === CS.channels(P0).length && Math.abs(rms(L2) / rms(L1) - 1) < 0.08, hw + ': two copies: ' + ids2.length + ' channels, the sum at half the master ' + (rms(L2) / rms(L1)).toFixed(3) + ' × one');
  // the loop playback: every unit back at the range's start together
  const C = CS.compile(P2, s2), tm = CS.TM(s), a = Math.round(tm.at(s.bar)), b = Math.round(tm.at(2 * s.bar)); C.range = [a, b];
  const r = new CS.Renderer(SR, 1024); r.setProject(P2); r.seq.load(C); r.seq.start(a); const ticks = new Set();
  for (let f = 0; f < 3 * (b - a); f++) { r.seq.subs ? 0 : 0; const T = r.subs.map(x => x.seq.tick); ticks.add(T.join(',')); for (const x of r.subs) x.seq.frame([]); }
  const same = [...ticks].every(t => new Set(t.split(',')).size === 1), mx = Math.max(...[...ticks].map(t => +t.split(',')[0]));
  ok(same && mx < b + 1, hw + ': the loop playback turns both units back together (ticks ' + a + '…' + mx + ')');
  // the state the mixer's meters read: each channel from its own unit (a later unit's idle voices must not hide it)
  const r2 = new CS.Renderer(SR, 735); r2.setProject(P2); r2.seq.load(CS.compile(P2, s2)); r2.seq.start(a); const B = new Float32Array(735 * 40), B2 = new Float32Array(735 * 40); const heard = new Set();
  for (let i = 0; i < 40; i++) { r2.render(B, 735, i * 735, B2); const q = r2.seq.state(); for (const id in q) if (q[id][0] > 0) heard.add(id); }   // (sounding at some frame of the 40)
  const st = r2.seq.state(), live = ids2.filter(id => heard.has(id));
  ok(ids2.every(id => st[id]) && Object.keys(st).every(id => CS.chan(id).hw === hw) && live.some(id => /_2$/.test(id)) && live.some(id => !/_2$/.test(id)), hw + ': the meters\' state: ' + Object.keys(st).length + ' channels, sounding in both units (' + live.length + ')');
}
// the VGM of a stack
function cmds(v) {   // [[sample, cmd, ...bytes]] and the header
  const u32 = a => (v[a] | (v[a + 1] << 8) | (v[a + 2] << 16) | (v[a + 3] << 24)) >>> 0;
  let pos = 0x34 + u32(0x34), t = 0; const out = [];
  const LEN = { 0xB3: 2, 0xB4: 2, 0xB9: 2, 0xA0: 2, 0x51: 2, 0xA1: 2, 0xD2: 3, 0x52: 2, 0x53: 2, 0xA2: 2, 0xA3: 2, 0x50: 1, 0x30: 1, 0x4F: 1, 0x3F: 1, 0xE0: 4 };
  while (pos < v.length) {
    const c = v[pos];
    if (LEN[c]) { out.push([t, c, ...v.subarray(pos + 1, pos + 1 + LEN[c])]); pos += 1 + LEN[c]; continue; }
    if (c === 0x61) { t += v[pos + 1] | (v[pos + 2] << 8); pos += 3; } else if (c === 0x62) { t += 735; pos++; } else if (c === 0x63) { t += 882; pos++; }
    else if (c >= 0x70 && c <= 0x7F) { t += c - 0x6F; pos++; }
    else if (c >= 0x80 && c <= 0x8F) { out.push([t, 0x80]); t += c & 15; pos++; }   // the first YM2612's DAC byte from its data block
    else if (c === 0x66) break;
    else if (c === 0x67) { const n = u32(pos + 3) & 0x7FFFFFFF; out.push([t, 0x67, v[pos + 2], v[pos + 6] & 0x80]); pos += 7 + n; }
    else throw new Error('command ' + c.toString(16) + ' at ' + pos);
  }
  return { out, u32 };
}
const MK = { 0xB3: 'gb', 0xB9: 'pce', 0xA0: 'ay', 0xD2: 'scc', 0x51: 'opll', 0xA1: 'opll', 0xB4: 'nes' };
// a command of chip type k: which copy (0 / 1), and the command as the single chip's VGM writes it
function norm(e) { const c = e[1]; if (c === 0xA1) return [1, [e[0], 0x51, e[2], e[3]]]; if (c === 0xD2) return [e[2] & 0x80 ? 1 : 0, [e[0], c, e[2] & 0x7F, e[3], e[4]]]; return [e[2] & 0x80 ? 1 : 0, [e[0], c, e[2] & 0x7F, e[3]]]; }
{
  const G = demo('gb'), M = CS.normalize(CS.clone(CS.DEMOS.msx.find(d => d.id === 'lumen').make())), Pc = demo('pce');   // (Lumen Array: PSG, SCC and FM)
  const P = CS.normalize({ hw: 'multi', units: [{ hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'gb', copy: 2, chips: { DMG: true } }, { hw: 'pce', copy: 1, chips: { HuC6280: true } }, { hw: 'msx', copy: 1, chips: Object.assign({ PSG: true }, M.chips) }], insts: G.insts.concat(Pc.insts, M.insts), songs: [CS.clone(G.songs[0])] });
  const s = P.songs[0], off = G.insts.length, off2 = off + Pc.insts.length;
  for (const id in G.songs[0].tracks) s.tracks[id + '_2'] = CS.clone(G.songs[0].tracks[id]);
  for (const id in Pc.songs[0].tracks) { const t = CS.clone(Pc.songs[0].tracks[id]); t.notes.forEach(n => { n.i += off; }); s.tracks[id] = t; }
  for (const id in M.songs[0].tracks) { const t = CS.clone(M.songs[0].tracks[id]); t.notes.forEach(n => { n.i += off2; }); s.tracks[id] = t; }
  s.len = Math.min(s.len, Pc.songs[0].len, M.songs[0].len); s.loop = -1;
  for (const id in s.tracks) s.tracks[id].notes = s.tracks[id].notes.filter(n => n.t + n.d <= s.len);
  const V = CS.vgm.render(P, s), { out, u32 } = cmds(V);
  ok(u32(0x80) === ((4194304 | 0x40000000) >>> 0) && u32(0xA4) === 3579545 && u32(0x74) === 1789772 && u32(0x9C) === 1789772 && u32(0x10) === 3579545, 'VGM: header clocks (GB dual, PCE, AY, SCC, OPLL)');
  // each machine against its own VGM: the same writes at the same samples
  const one = (hw, src, k, copy) => {
    const p1 = CS.normalize(CS.clone(src)); p1.songs = [CS.clone(s)]; const s1 = p1.songs[0]; s1.tracks = {};
    for (const id in s.tracks) { const c = CS.CH.find(x => x.id === id.replace(/_2$/, '')); if (c && c.hw === hw && (copy === 2) === /_2$/.test(id)) { const t = CS.clone(s.tracks[id]); t.notes.forEach(n => { n.i -= hw === 'pce' ? off : hw === 'msx' ? off2 : 0; }); s1.tracks[id.replace(/_2$/, '')] = t; } }
    // (each chip's own writes in their order; the order between two chips at one sample does not matter)
    const key = e => { const n = norm(e)[1]; return JSON.stringify([n[0], MK[n[1]]]) + JSON.stringify(n); }, srt = A => A.map((e, i) => [key(e), i]).sort((x, y) => (x[0].slice(0, x[0].indexOf(']') + 1) < y[0].slice(0, y[0].indexOf(']') + 1) ? -1 : x[0].slice(0, x[0].indexOf(']') + 1) > y[0].slice(0, y[0].indexOf(']') + 1) ? 1 : x[1] - y[1])).map(x => x[0]);
    const a = srt(cmds(CS.vgm.render(p1, s1)).out.filter(e => MK[e[1]]));
    const b = srt(out.filter(e => MK[e[1]] && (hw === 'msx' ? ['ay', 'scc', 'opll'].includes(MK[e[1]]) : MK[e[1]] === k) && norm(e)[0] === (copy - 1)));
    let same = 0; while (same < Math.min(a.length, b.length) && a[same] === b[same]) same++;
    ok(a.length > 50 && a.length === b.length && same === a.length, 'VGM: ' + hw + (copy === 2 ? ' (copy 2)' : '') + ': ' + b.length + ' writes, as its own VGM' + (same < a.length ? ' — differs at ' + same + ': ' + a[same] + ' / ' + b[same] : ''));
  };
  one('gb', G, 'gb', 1); one('gb', G, 'gb', 2); one('pce', Pc, 'pce', 1); one('msx', M, 'msx', 1);
  // VGM has no VRC6: left out, and said so
  const F = CS.normalize({ hw: 'multi', units: [{ hw: 'fc', copy: 1, chips: { '2A03': true, VRC6: true } }, { hw: 'gb', copy: 1, chips: { DMG: true } }] });
  ok(JSON.stringify(CS.vgm.omits(F)) === '["VRC6"]', 'VGM: a stack with the VRC6 leaves it out (' + JSON.stringify(CS.vgm.omits(F)) + ')');
}
// the Sega machines on a stack: two MDs (the second YM2612 and SN76489 marked, its DAC written byte by byte), an MD
// and an SMS (two SN76489s, the second's GG stereo as 0x3F)
{
  const T = demo('md'), Mi = demo('sms'), cnt = (o, c, r) => o.filter(e => e[1] === c && (r == null || e[2] === r)).length;
  const P = CS.normalize({ hw: 'multi', units: [{ hw: 'md', copy: 1, chips: { YM2612: 'd', SN76489: true } }, { hw: 'md', copy: 2, chips: { YM2612: 'd', SN76489: true } }], insts: T.insts, pcm: T.pcm, songs: [CS.clone(T.songs[0])] });
  const s = P.songs[0]; for (const id in T.songs[0].tracks) s.tracks[id + '_2'] = CS.clone(T.songs[0].tracks[id]);
  s.len = 60 * 12; s.loop = -1; for (const id in s.tracks) s.tracks[id].notes = s.tracks[id].notes.filter(n => n.t + n.d <= s.len);
  const { out, u32 } = cmds(CS.vgm.render(P, s));
  const t1 = CS.normalize(CS.clone(T)); t1.songs[0] = CS.clone(s); for (const id in t1.songs[0].tracks) if (/_2$/.test(id)) delete t1.songs[0].tracks[id]; const one = cmds(CS.vgm.render(t1, t1.songs[0])).out;
  ok(u32(0x2C) === ((7670453 | 0x40000000) >>> 0) && u32(0x0C) === ((3579545 | 0x40000000) >>> 0) && out.some(e => e[1] === 0x67 && e[2] === 0), 'VGM: two MDs: YM2612 and SN76489 dual in the header, the DAC\'s data block');
  const dac1 = cnt(out, 0x80), dac2 = cnt(out, 0xA2, 0x2A), dac0 = cnt(one, 0x80);
  ok(dac1 > 1000 && dac1 === dac0 && dac2 === dac1, 'VGM: two MDs: the DAC bytes, the first from the block (' + dac1 + '), the second written (' + dac2 + '), as one MD (' + dac0 + ')');
  ok(cnt(out, 0x52) === cnt(one, 0x52) && cnt(out, 0xA2) - dac2 === cnt(one, 0x52) && cnt(out, 0x53) === cnt(one, 0x53) && cnt(out, 0xA3) === cnt(one, 0x53) && cnt(out, 0x50) === cnt(one, 0x50) && cnt(out, 0x30) === cnt(one, 0x50), 'VGM: two MDs: each copy\'s FM and PSG writes as one MD\'s (' + cnt(one, 0x52) + ' + ' + cnt(one, 0x53) + ' FM, ' + cnt(one, 0x50) + ' PSG)');
  const Q = CS.normalize({ hw: 'multi', units: [{ hw: 'md', copy: 1, chips: { YM2612: 'd', SN76489: true } }, { hw: 'sms', copy: 1, chips: { SN76489: true, OPLL: 'r' } }], insts: T.insts.concat(Mi.insts), pcm: T.pcm, songs: [CS.clone(T.songs[0])] });
  const q = Q.songs[0], off = T.insts.length; for (const id in Mi.songs[0].tracks) { const t = CS.clone(Mi.songs[0].tracks[id]); t.notes.forEach(n => { n.i += off; }); q.tracks[id] = t; }
  q.len = 60 * 12; q.loop = -1; for (const id in q.tracks) q.tracks[id].notes = q.tracks[id].notes.filter(n => n.t + n.d <= q.len);
  const R = cmds(CS.vgm.render(Q, q));
  ok(R.u32(0x0C) === ((3579545 | 0x40000000) >>> 0) && R.u32(0x10) === 3579545 && cnt(R.out, 0x3F) > 0 && cnt(R.out, 0x4F) === 0 && cnt(R.out, 0x30) > 0 && cnt(R.out, 0x50) > 0, 'VGM: an MD and an SMS: two SN76489s, the SMS\'s the second (its stereo 0x3F), the FM unit\'s clock');
  ok(JSON.stringify(CS.vgm.omits(CS.normalize({ hw: 'multi', units: [{ hw: 'md', copy: 1, chips: { YM2612: 'd', SN76489: true } }, { hw: 'md', copy: 2, chips: { YM2612: 'd', SN76489: true } }, { hw: 'sms', copy: 1, chips: { SN76489: true } }] }))) === '["SN76489"]', 'VGM: a third SN76489 is left out, and said so');
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
