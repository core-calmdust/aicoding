// BIT8YTE test: the demo songs (js/core/demos.js). Every demo of every hardware is made and checked: the channels
// are the hardware's, each note's instrument fits its channel, notes never overlap on a channel (but chords), the
// lengths and loops land on bars, every channel sounds, the lead's long notes on the beat are tones of the bar's chord,
// and the song renders (no clipping before the export's level) and exports (VGM for the hardware that writes it).
//   node lab/chipstudio/tools/demotest.js [--wav DIR]   (DIR: the songs written as WAV to listen to)
const fs = require('fs'), path = require('path');
const L = require('./load.js'); const CS = L.load();
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const wavDir = process.argv.includes('--wav') ? process.argv[process.argv.indexOf('--wav') + 1] : null;
if (wavDir) fs.mkdirSync(wavDir, { recursive: true });
// a sample (SFC / AMG) note above the highest its chip reaches (its pitch register at the top: out of tune): the layer the
// velocity picks, its arpeggio's highest step and its pitch macro's highest point counted
function sampleTop(p, n) {
  const I = p.insts[n.i]; if (!I || (I.kind !== 'brr' && I.kind !== 'paula' && I.kind !== 'vag')) return null;
  const L = I.layers[CS.layerOf(I, n.v == null ? 100 : n.v)], S = CS.spcNorm(L.spc); if (S.noi) return null;
  let pu = 0, a = 0; for (const v of (L.pit && L.pit.v) || []) { a += v; pu = Math.max(pu, a); }
  const up = Math.max(0, ...((L.arp && L.arp.v) || [0])) + pu / 16;
  for (const q of n.ps || [n.p]) {
    const e = CS.pcmOf(p)[S.kit ? S.smp + q - (I.kind === 'vag' ? CS.PSX_KIT_BASE : CS.SFC_KIT_BASE) : S.smp]; if (!e || !e.sr) continue;
    // (the PS1: a looped sample reaches two octaves more on its copies, CS.psxBank)
    const root = e.root != null ? e.root : 60, top = I.kind === 'paula' ? CS.paulaTop(e) : I.kind === 'vag' ? (S.kit ? CS.psxTop(e) : CS.psxTopNote(e)) : root + 12 * Math.log2(0x3FFF * CS.SDSP_RATE / 4096 / e.sr);
    if ((S.kit ? root : q) + up > top + 0.3) return CS.noteName(q) + ' > ' + CS.noteName(Math.floor(top));
  }
  return null;
}
for (const hw of CS.HW_PICK) {
  const list = CS.DEMOS[hw] || [];
  ok(list.length > 0, hw + ': ' + list.length + ' demo(s)');
  const ids = new Set();
  for (const d of list) {
    ok(!ids.has(d.id) && /^[\w-]+$/.test(d.id), hw + '/' + d.id + ': a unique id'); ids.add(d.id);
    const p = CS.normalize(JSON.parse(JSON.stringify(d.make())));
    ok(p.hw === hw && CS.hwOf(p) === hw, d.id + ': made for ' + hw);
    ok(!CS.demoClash[p.songs[0].name], d.id + ': no two notes written on one tick of a channel (' + (CS.demoClash[p.songs[0].name] || 0) + ')');
    for (const s of p.songs) {
      const tm = CS.TM(s), bars = tm.step(s.len) / s.bar;
      ok(Math.abs(bars - Math.round(bars)) < 1e-6 && (s.loop < 0 || Math.abs(tm.step(s.loop) / s.bar - Math.round(tm.step(s.loop) / s.bar)) < 1e-6), d.id + ': ' + Math.round(bars) + ' bars, ' + (s.len / CS.FPS).toFixed(1) + ' s, the loop on a bar');
      const chans = CS.channels(p).map(c => c.id); let bad = [];
      for (const id in s.tracks) {
        const c = CS.chan(id), N = s.tracks[id].notes;
        if (!chans.includes(id)) { if (N.length) bad.push(id + ' is not a channel of ' + hw); continue; }
        if (!N.length) bad.push(id + ' has no notes');
        for (const n of N) {
          if (c.kind !== 'dpcm' && !CS.instFits(p.insts[n.i], c.kind)) bad.push(id + ' note at ' + n.t + ': instrument ' + n.i + ' does not fit');
          if (c.kind === 'noise' && (n.p < 0 || n.p > 15)) bad.push(id + ' noise row ' + n.p);
          if (c.kind === 'opllr' && (n.p < 0 || n.p > 4)) bad.push(id + ' drum row ' + n.p);
          if (n.d < 1 || n.t < 0 || n.t + n.d > s.len) bad.push(id + ' note at ' + n.t + ' out of the song');
          const top = sampleTop(p, n); if (top) bad.push(id + ' note at ' + n.t + ' above its sample\'s top (' + top + ')');
        }
        // one voice a channel: a note ends by the next start (a chord shares its start)
        const st = [...new Set(N.map(n => n.t))].sort((a, b) => a - b);
        for (const n of N) { const nx = st.find(t => t > n.t); if (nx != null && n.t + n.d > nx) bad.push(id + ' note at ' + n.t + ' overlaps ' + nx); }
      }
      ok(!bad.length, d.id + ': channels, instruments, ranges, no overlaps' + (bad.length ? ' — ' + bad.slice(0, 6).join('; ') : ''));
      // the render: every channel heard, nothing clips past the export's level
      const C = CS.compile(p, s), r = new CS.Renderer(44100, 1024); r.setProject(p); r.setStage(CS.HW[hw].stages[0]);
      const span = CS.wav.span(C) / CS.FPS, out = r.stereo ? r.renderSong2(C, span) : [r.renderSong(C, span)];
      let pk = 0, rms = 0, n = 0; for (const x of out) for (let i = 0; i < x.length; i++) { pk = Math.max(pk, Math.abs(x[i])); rms += x[i] * x[i]; n++; }
      rms = Math.sqrt(rms / n);
      ok(pk > 0.2 && pk <= 1.0, d.id + ': level peak ' + pk.toFixed(2) + ', rms ' + rms.toFixed(3) + (r.stereo ? ' (stereo)' : ''));
      const mono = p.hw === 'multi' && p.units.every(u => !CS.HW[u.hw].stereo);   // (a stack of mono machines: both sides the same)
      if (r.stereo && !mono) { let dL = 0, dR = 0, dd = 0; for (let i = 0; i < out[0].length; i++) { dd += Math.abs(out[0][i] - out[1][i]); dL += Math.abs(out[0][i]); dR += Math.abs(out[1][i]); } ok(dd / (dL + dR) > 0.05, d.id + ': the sides differ (' + (100 * dd / (dL + dR)).toFixed(0) + ' %)'); }
      const heard = chans.filter(id => (s.tracks[id] || { notes: [] }).notes.length);
      ok(heard.filter(id => CS.chan(id).kind !== 'dpcm').length === chans.filter(id => CS.chan(id).kind !== 'dpcm').length || hw === 'fc', d.id + ': channels with notes ' + heard.join(' '));
      if (CS.vgm.fits(p)) { const v = CS.vgm.render(p, s); ok(v.length > 1000 && String.fromCharCode(...v.subarray(0, 4)) === 'Vgm ', d.id + ': VGM ' + v.length + ' bytes'); }
      if (wavDir) fs.writeFileSync(path.join(wavDir, hw + '-' + d.id + '.wav'), CS.wav.render(p, s));
    }
  }
}
// the harmony check of the GB, PCE and MSX songs written from chords (demoSong keeps the chords): the lead's notes of a beat or
// more that start on a beat are tones of the chord (or its 9th) sounding then
for (const d of [].concat(CS.DEMOS.gb, CS.DEMOS.pce || [], CS.DEMOS.msx || [], CS.DEMOS.md || [], CS.DEMOS.sms || [], CS.DEMOS.pc88 || [], CS.DEMOS.pc98 || [], CS.DEMOS.aes || [], CS.DEMOS.x68k || [], CS.DEMOS.c64 || [], CS.DEMOS.sfc || [], CS.DEMOS.amiga || [], CS.DEMOS.bubble || [], CS.DEMOS.ps1 || [])) {
  const p = d.make(), s = p.songs[0], tm = CS.TM(s), lead = s.tracks[p.hw === 'gb' ? 'G1' : p.hw === 'msx' ? (s.tracks.K1 ? 'K1' : 'L1') : p.hw === 'md' ? 'Y1' : p.hw === 'sms' ? 'T1' : p.hw === 'pc88' ? 'O1' : p.hw === 'pc98' ? 'W1' : p.hw === 'aes' ? 'Z1' : p.hw === 'x68k' ? 'X1' : p.hw === 'c64' ? 'C1' : p.hw === 'sfc' ? 'D1' : p.hw === 'amiga' ? 'J1' : p.hw === 'bubble' ? 'E1' : p.hw === 'ps1' ? Object.keys(s.tracks).find(id => s.tracks[id].notes.some(n => p.insts[n.i].name === 'Lead')) : 'H1'].notes.filter(n => /^(Lead|Lead guitar|Synth sax)$/.test(p.insts[n.i].name)), out = [];
  const S = CS.demoChords[s.name]; if (!S) continue;
  for (const n of lead) {
    const st = tm.step(n.t); if (Math.abs(st - Math.round(st)) > 1e-6 || Math.round(st) % 4) continue;
    if (tm.step(n.t + n.d) - st < 4) continue;
    const b = Math.floor(st / s.bar), half = (st % s.bar) >= s.bar / 2, cs = S[b] || ['C'], c = CS.demoChord(cs[Math.min(cs.length - 1, half ? 1 : 0)]);
    const iv = ((n.p - c.pc) % 12 + 12) % 12, tones = c.iv.map(x => x % 12).concat([2]);
    if (!tones.includes(iv)) out.push('bar ' + (b + 1) + ' ' + CS.noteName(n.p) + ' over ' + cs.join(' '));
  }
  ok(!out.length, d.id + ': the lead\'s long notes are chord tones' + (out.length ? ' — ' + out.join('; ') : ''));
}
// a note's release ends: a volume macro with a release part fades to 0 there (one that holds a level would sound on
// after the note's end until the channel's next note, across the loop too)
{
  const hang = l => { const v = l && l.vol; if (!v || v.rel == null || v.rel < 0 || v.rel >= v.v.length) return false; return v.loop != null && v.loop >= v.rel ? v.v.slice(v.loop).some(x => x > 0) : v.v[v.v.length - 1] > 0; };
  const bad = [], chk = (w, insts) => insts.forEach(I => (I.layers || []).forEach(l => { if (!['fm', 'opllr'].includes(I.kind) && hang(l)) bad.push(w + ' ' + I.name); }));
  for (const hw in CS.DEMOS) for (const d of CS.DEMOS[hw]) chk(hw + '/' + d.id, d.make().insts);
  for (const hw of CS.HW_PICK) chk('new ' + hw, CS.newProject(hw).insts);
  chk('preset', CS.PRESETS.map(p => ({ name: p.name, kind: p.fam, layers: p.layers })));
  ok(!bad.length, 'every release fades to 0 (demos, new projects, presets)' + (bad.length ? ' — ' + bad.join('; ') : ''));
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
