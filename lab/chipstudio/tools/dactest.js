// BIT8YTE test: the buses' DAC models (js/core/dac.js, render.js setDac, native/src/dac.c). With none switched on the
// output is the plain one; a model at a ratio of 0 is too; every model of every chip plays (no NaN, not silent, not
// clipping far past the chip); switched off, the model fades and goes and the output is the plain one again; the
// N163's multiplexing changes its sound; a silent end stays quiet (the noise gate). The script and the engine agree
// (tools/wasmtest.js dac …).
//   node lab/chipstudio/tools/dactest.js [--secs N]
//   node lab/chipstudio/tools/dactest.js --fs   (each chip's loudest slot over every demo, for CS.DAC_FS)
const L = require('./load.js'); const CS = L.load();
const arg = k => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const SECS = arg('--secs') ? +arg('--secs') : 4, SR = 44100;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const demos = []; for (const hw of CS.HW_PICK) for (const d of CS.DEMOS[hw] || []) demos.push([hw, d]);
const proj = d => CS.normalize(JSON.parse(JSON.stringify(d.make())));
function render(p, dac, secs, hook) {
  const s = p.songs[0], C = CS.compile(p, s); C.dac = dac;
  const r = new CS.Renderer(SR, 1024); r.setProject(p); r.setStage(CS.HW[CS.hwOf(p)].stages[0]);
  if (hook) hook(r, C);
  const out = r.renderSong2(C, secs || CS.wav.span(C) / CS.FPS); if (r.free) r.free(); return { out, r };
}
const keysOf = p => { const K = []; for (const c of CS.channels(p)) { const k = CS.busKey(c); if (K.indexOf(k) < 0 && CS.dacModels(CS.dacChip(k)).length) K.push(k); } return K; };
const all = (p, f) => { const D = {}; for (const k of keysOf(p)) { const v = f(k, CS.dacChip(k)); if (v) D[k] = CS.dacNorm(Object.assign({ on: true }, v), CS.dacChip(k), CS.dacHw(p, k)); } return D; };
const diff = (a, b, from) => { let m = 0; for (let s = 0; s < 2; s++) for (let i = from || 0; i < a[s].length; i++) m = Math.max(m, Math.abs(a[s][i] - b[s][i])); return m; };

if (process.argv.includes('--fs')) {
  // the slots' input peaks: a model at a ratio of 0 on every bus, its run watched
  const P = {}, run = CS.DacFx.prototype.run;
  CS.DacFx.prototype.run = function (A, B, n) { let m = this.pk || 0; for (let i = 0; i < n; i++) { m = Math.max(m, Math.abs(A[i]), B ? Math.abs(B[i]) : 0); } this.pk = m; return run.call(this, A, B, n); };
  CS.noWasm = true;
  for (const [hw, d] of demos) {
    const p = proj(d); const { r } = render(p, all(p, () => ({ mix: 0 })), 0);
    for (const u of r.subs || [r]) u.slotChips().forEach((o, i) => { const x = u.dacs[i]; if (x && o.k) P[o.k] = Math.max(P[o.k] || 0, x.pk || 0); });
  }
  for (const k in P) console.log(k.padEnd(8), P[k].toFixed(4), 'now', CS.DAC_FS[k]);
  process.exit(0);
}

const seen = new Set();
for (const [hw, d] of demos) {
  if (seen.has(hw)) continue; seen.add(hw);
  // (a stack's later units come in late: its song a while longer)
  const secs = hw === 'multi' ? Math.max(SECS, 25) : SECS, p = proj(d), plain = render(p, null, secs).out;
  // (the level through the full scale and back: within a float's rounding)
  const d0 = diff(plain, render(p, all(p, () => ({ mix: 0 })), secs).out);
  ok(d0 < 1e-6, hw + '/' + d.id + ': at a ratio of 0, the plain output (' + d0.toExponential(1) + ')');
  // on for a second, then off: the models fade and go, and after it the plain output (the output stage's high pass
  // still carrying the difference a moment: from 1.5 s on, within 1e-5)
  let b = 0; const D = all(p, () => ({})), sw = render(p, null, secs, (r, C) => { const pre = r.pre.bind(r); r.pre = () => { b++; C.dac = b < 40 ? D : null; pre(); }; });
  const left = (sw.r.subs || [sw.r]).reduce((n, u) => n + u.dacs.filter(Boolean).length, 0), d1 = diff(plain, sw.out, Math.round(1.5 * SR));
  ok(left === 0 && d1 < 1e-5, hw + ': switched off, the models gone (' + left + ' left) and the plain output after (' + d1.toExponential(1) + ')');
}
const tried = new Set();
for (const [hw, d] of demos) {
  const secs = hw === 'multi' ? Math.max(SECS, 25) : SECS, p = proj(d); if (keysOf(p).every(k => tried.has(k))) continue;
  const plain = render(p, null, secs).out;
  // every model of every chip (each chip on the first demo that has it)
  for (const k of keysOf(p)) { if (tried.has(k)) continue; tried.add(k); for (const m of CS.dacModels(CS.dacChip(k))) {
    const o = render(p, all(p, kk => (kk === k ? { m: m.id } : null)), secs).out; let pk = 0, nan = 0, e = 0;
    for (const s of o) for (let i = 0; i < s.length; i++) { const v = s[i]; if (!Number.isFinite(v)) nan++; else { pk = Math.max(pk, Math.abs(v)); e += v * v; } }
    ok(!nan && pk > 0.01 && pk < 1.0001 && diff(plain, o) > 0, hw + ' ' + k + ' ' + m.id + ': peak ' + pk.toFixed(3) + ', rms ' + Math.sqrt(e / o[0].length / 2).toFixed(4) + (nan ? ', NaN ' + nan : ''));
  }
  }
}
// the chips with no demo (VRC7, MMC5, 5B …): every model on a sweep at the chip's full scale, by itself
for (const ch in CS.DAC_MODELS) {
  if ([...tried].some(k => CS.dacChip(k) === ch)) continue;
  for (const m of CS.DAC_MODELS[ch]) {
    const x = new CS.DacFx(1); x.set(CS.dacCoefs(CS.dacNorm({ on: true, m: m.id }, ch, null), ch, SR, 0, null)); x.on = true; x.gC = x.gT = 1;
    const n = SR * 2, A = new Float32Array(n), FS = CS.DAC_FS[ch] || 0.5; let ph = 0, pk = 0, bad = 0;
    for (let i = 0; i < n; i++) { ph += 2 * Math.PI * (60 * Math.pow(200, i / n)) / SR; A[i] = 0.7 * FS * Math.sin(ph); }
    for (let i = 0; i < n; i += 1024) { const B = A.subarray(i, i + 1024); x.run(B, null, B.length); }
    for (const v of A) { if (!Number.isFinite(v)) bad++; else pk = Math.max(pk, Math.abs(v)); }
    ok(!bad && pk > 0.2 * FS && pk < 1.6 * FS, ch + ' ' + m.id + ' (no demo, a sweep): peak ' + (pk / FS).toFixed(2) + ' of full scale');
  }
}
// the N163's multiplexing: the chip's sum changes with it, and only with it
{
  const fc = CS.DEMOS.fc.find(d => CS.channels(proj(d)).some(c => c.chip === 'N163'));
  if (fc) {
    const p = proj(fc), a = render(p, all(p, k => (k === 'N163' ? { mux: false } : null)), SECS).out, b = render(p, all(p, k => (k === 'N163' ? { mux: true } : null)), SECS).out;
    ok(diff(a, b) > 1e-4, 'fc/' + fc.id + ': the N163 multiplexed sounds otherwise (' + diff(a, b).toExponential(2) + ')');
  } else console.log('-- no N163 demo');
}
// silence: the hiss and the hum gated down with the chip (every channel muted, the noise loud: nothing after 2 s)
for (const [hw, d] of demos.filter((x, i) => demos.findIndex(y => y[0] === x[0]) === i)) {
  const p = proj(d), o = render(p, all(p, () => ({ hiss: -50, hum: -50 })), 3, r => r.setMute(new Set(CS.channels(p).map(c => c.id)))).out;
  let t = 0; for (const s of o) for (let i = 2 * SR; i < s.length; i++) t = Math.max(t, Math.abs(s[i]));
  ok(t < 1e-4, hw + ': all muted, the noise gated (' + (t ? (20 * Math.log10(t)).toFixed(1) + ' dBFS' : 'silent') + ')');
}
console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
