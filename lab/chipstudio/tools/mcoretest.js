// BIT8YTE test: the parallel playback (js/core/par.js: the helpers' ParPart, the worklet's ParMix) against one thread.
// Every demo is played as the worklet plays it alone (one renderer, blocks of 128) and as the helpers and the worklet
// play it together (1–4 helpers, the units shared out by CS.parPlan), with the same changes on the way at the same
// blocks: the song edited, the buses' DAC models on, channels muted, a bus silenced, the master moved, another output stage, a jump (a new play),
// a stop and its tail. The samples must be the same, bit for bit (the dry output too: the master's inserts' input).
//   node lab/chipstudio/tools/mcoretest.js [--only hw] [--secs N] [--n K] [--wav]
const L = require('./load.js'); const CS = L.load();
const arg = k => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const ONLY = arg('--only'), NS = arg('--n') ? [+arg('--n')] : [1, 2, 3, 4], SR = 48000, BLK = 128, LA = 9;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const clone = x => JSON.parse(JSON.stringify(x));
// the changes: block → what the page sends
function script(p, s) {
  const C = CS.compile(p, s), s2 = clone(s); for (const k in s2.tracks) for (const n of s2.tracks[k].notes || []) n.p = Math.min(120, n.p + 2);
  const s3 = clone(s2); s3.dac = {}; for (const k of new Set(CS.channels(p).map(CS.busKey))) if (CS.dacModels(CS.dacChip(k)).length) s3.dac[k] = { on: true, mix: 80, hiss: -70 };
  const ids = CS.channels(p).map(c => c.id), keys = [...new Set(CS.channels(p).map(CS.busKey))], st = CS.HW[CS.hwOf(p)].stages;
  return [
    [0, { type: 'project', proj: p }], [0, { type: 'stage', k: st[0] }], [0, { type: 'mute', ids: [] }], [0, { type: 'play', song: C, at: 0 }],
    [150, { type: 'song', song: CS.compile(p, s2) }],
    [200, { type: 'song', song: CS.compile(p, s3) }],   // the buses through their DAC models (dac.js), till the jump
    [260, { type: 'mute', ids: ids.filter((_, i) => i % 2) }],
    [330, { type: 'bus', keys: keys.slice(0, 1) }],
    [400, { type: 'master', v: 140 }],
    [470, { type: 'stage', k: st[1] || 'flat' }],
    [560, { type: 'mute', ids: [] }], [560, { type: 'bus', keys: [] }],
    [620, { type: 'play', song: CS.compile(p, s2), at: 300 }],
    [900, { type: 'stop' }],
  ];
}
function run(p, s, n, dry) {
  const S = script(p, s), END = 900 + Math.round(SR * 7 / BLK);
  // one thread, as the worklet does it
  const r = new CS.Renderer(SR, BLK); r.seq.playing = false; r.dry = dry;
  const sab = CS.parMem(n), parts = [], plan = () => CS.parPlan(p, n), mix = new CS.ParMix(sab, n), stk = CS.parStack(); stk.dry = dry;
  for (let i = 0; i < n; i++) { const P = new CS.ParPart(SR, i, sab); if (dry) P.apply({ type: 'dry', on: true }); parts.push(P); }
  let cut = 0, gen = 0, pid = 0, playing = false, done = 0, diff = 0, first = -1, mx = 0, blocks = 0;
  const L = new Float32Array(BLK), R = new Float32Array(BLK), A = new Float32Array(BLK), B = new Float32Array(BLK), X = new Float32Array(BLK), Y = new Float32Array(BLK);
  const big = { project: 1, song: 1, play: 1 };
  const send = (d, K) => {   // the page's message: its body to each helper, the worklet's stamp
    const st = { gen, K, now: !playing };
    if (d.type === 'play') { gen++; st.gen = gen; st.now = true; }
    if (big[d.type]) { const id = ++pid; st.pid = id; const pl = plan(); parts.forEach((P, i) => P.pay(id, d.type === 'project' ? Object.assign({}, d, { part: pl[i] }) : d)); }
    else st.d = d;
    parts.forEach(P => P.stamp(Object.assign({}, st)));
    if (d.type === 'play') { mix.begin(gen, LA); playing = true; }
    if (d.type === 'stop') playing = false;
  };
  const refApply = d => {
    const q = r.seq;
    if (d.type === 'project') r.setProject(d.proj); else if (d.type === 'stage') r.setStage(d.k); else if (d.type === 'mute') r.setMute(new Set(d.ids));
    else if (d.type === 'bus') r.busMute = new Set(d.keys); else if (d.type === 'master') r.master = r.master0 = d.v / 100;
    else if (d.type === 'song') { const t = q.tick; q.song = d.song; if (q.playing) q.seek(t); }
    else if (d.type === 'play') { q.load(d.song); q.start(d.at); } else if (d.type === 'stop') q.stop();
  };
  // generation by generation: the reference plays each one's blocks (and, before the next play, the LA blocks the helpers
  // went ahead: unheard, as there); an event for block E of a generation is stamped when the horizon reaches it
  const gens = S.filter(x => x[1].type === 'play').map(x => x[0]); let sent = 0, ri = 0;
  while (sent < S.length && S[sent][1].type !== 'play') { refApply(S[sent][1]); send(S[sent][1], 0); sent++; }
  for (let gi = 0; gi < gens.length; gi++) {
    const g0 = gens[gi], last = gi === gens.length - 1, len = last ? END - g0 : gens[gi + 1] - g0;
    // the play (stamped at the old generation's horizon) and what comes with it at the same block
    const pg = gi ? gen : -1, K = gi ? (gens[gi] - gens[gi - 1]) + LA : 0;
    if (gi) for (let k = gens[gi] - gens[gi - 1]; k < K; k++) r.render(A, BLK, 0, B);   // (the old song's unheard blocks)
    { const d = S[sent][1]; refApply(d); const id = ++pid; parts.forEach(P => P.pay(id, d)); gen++; parts.forEach(P => P.stamp({ pid: id, gen, pg, K })); mix.begin(gen, LA); playing = true; sent++; }
    const ev = []; while (sent < S.length && S[sent][1].type !== 'play') { ev.push(S[sent]); sent++; }
    let ei = 0;
    for (let k = 0; k < len; k++) {
      const H = k + LA;
      while (ei < ev.length && ev[ei][0] - g0 <= H) { send(ev[ei][1], ev[ei][0] - g0); ei++; }
      for (const [E, d] of ev) if (E - g0 === k) refApply(d);
      r.render(A, BLK, 0, B);
      for (const P of parts) { const st = P.pump(H); if (st === 'pay') throw new Error('a body missing'); }
      if (mix.allDone()) { done = g0 + k; break; }
      if (mix.avail() < 1) throw new Error('nothing ready at ' + (g0 + k));
      const kind = mix.read(X, Y); mix.ahead(LA, 1);
      if (kind === 2) { stk.master = mix.meta.master; stk.stackOut(X, Y, L, 0, BLK, R); } else { L.set(X); R.set(Y); }
      blocks++;
      for (let i = 0; i < BLK; i++) { const d = Math.max(Math.abs(A[i] - L[i]), Math.abs(B[i] - R[i])); if (d > 0) { if (d <= CS.PAR.QUIET && L[i] === 0 && R[i] === 0 || d <= 2 * CS.PAR.QUIET && !playing) cut++; else { diff++; if (first < 0) first = g0 + k; } } if (d > mx) mx = d; }
      if (last && mix.allDone()) { done = g0 + k; break; }
    }
  }
  r.free(); for (const P of parts) P.r.free();
  return { diff, first, mx, blocks, done, cut };
}
const songs = [];
for (const hw of CS.HW_PICK) { if (ONLY && hw !== ONLY) continue; for (const d of CS.DEMOS[hw] || []) songs.push([hw, d]); }
const t0 = Date.now();
for (const [hw, d] of songs) {
  const p = CS.normalize(clone(d.make())), s = p.songs[0];
  for (const n of hw === 'multi' ? NS : NS.slice(0, 2)) for (const dry of [false, true]) {
    if (dry && n > 1 && hw !== 'multi') continue;
    const x = run(p, s, n, dry), plan = CS.parPlan(p, n).map(a => a.join('+') || '-').join(' | ');
    ok(x.diff === 0 && x.done > 900, hw + '/' + d.id + ' ×' + n + (dry ? ' dry' : '') + ' [' + plan + ']: ' + x.blocks + ' blocks, ' + (x.diff ? x.diff + ' samples differ (max ' + x.mx.toExponential(2) + ', block ' + x.first + ')' : 'the same samples') + ', the tail done at block ' + x.done + (x.cut ? ' (' + x.cut + ' samples of it under 24-bit cut)' : ''));
  }
}
// the WAV export in helpers (CS.wav.part / mix) against the one-thread export: the same bytes (the stacks, 1–3 helpers;
// a single machine: one helper; with the master's inserts too)
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
for (const [hw, d] of songs) {
  // (whole songs, so by default one stack and one single machine; --wav: every stack)
  if (hw !== 'multi' ? songs.find(x => x[0] !== 'multi')[1] !== d : !process.argv.includes('--wav') && songs.find(x => x[0] === 'multi')[1] !== d) continue;
  for (const fx of [false, true]) {
    const p = CS.normalize(clone(d.make())), s = p.songs[0]; if (fx) p.mfx = CS.normalize({ hw: 'fc', mfx: { eq: { bands: [{ t: 'hs', on: true, f: 8000, g: 4 }] }, comp: { p: [{ thr: -24 }] }, lim: { gain: 6 } } }).mfx;
    // (and the MASTER row's lines on two knobs: the inserts follow the song's position)
    if (fx) { const g = CS.mfxPar('mfx.lim.gain'), t = CS.mfxPar('mfx.comp.p0.thr'); s.mfxAuto = { 'p:mfx.lim.gain': [[0, g.to(0)], [Math.round(s.len / 2), g.to(9)]], 'p:mfx.comp.p0.thr': [[0, t.to(-12)], [s.len, t.to(-30)]] }; }
    const o = { sr: 44100, bits: 24, stage: CS.HW[CS.hwOf(p)].stages[0] }, sec = { secs: 0 };
    const ref = CS.wav.render(p, s, o);
    for (const n of hw === 'multi' ? [1, 2, 3] : [1]) {
      const plan = CS.parPlan(p, n), res = plan.map((own, i) => CS.wav.part(clone(p), s, o, own, i === 0)), got = CS.wav.mix(p, s, o, res);
      ok(eq(ref, got), 'WAV ' + hw + '/' + d.id + (fx ? ' (inserts)' : '') + ' ×' + n + ': ' + (eq(ref, got) ? 'the same bytes' : 'differs') + ' (' + (ref.length / 1e6).toFixed(1) + ' MB)');
    }
  }
}
console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'); console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
