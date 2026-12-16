// BIT8YTE test: the preset library (js/core/presets.js). Every preset is played on a channel of its family through
// the same renderer the page uses: it must sound (not silent, not clipping), a held one must still sound after
// half a second, a drum or pluck must have died away, and names must be unique within a family.
//   node lab/chipstudio/tools/presettest.js [--wav DIR]
const L = require('./load.js'); const CS = L.load(); const fs = require('fs'), path = require('path');
const wavDir = process.argv.includes('--wav') ? process.argv[process.argv.indexOf('--wav') + 1] : null;
const CH_OF = { pulse: 'P1', vpulse: 'V1', tri: 'TRI', noise: 'NOI', saw: 'SAW', fm: 'F1', fds: 'FDS', n163: 'N1', ay: 'S1' };
const CHIP = { vpulse: 'VRC6', saw: 'VRC6', fm: 'VRC7', fds: 'FDS', n163: 'N163', ay: '5B' };
const bad = [], seen = new Set(); let n = 0;
for (const pr of CS.PRESETS) {
  const key = pr.fam + ':' + pr.name; if (seen.has(key)) bad.push('twice: ' + key); seen.add(key);
  if (!CS.PRESET_CATS.includes(pr.cat)) bad.push('category: ' + key + ' ' + pr.cat);
  const p = CS.newProject(); p.chips = {}; if (CHIP[pr.fam]) p.chips[CHIP[pr.fam]] = pr.fam === 'n163' ? 1 : true;
  p.insts = [CS.presetInst(p, pr)];
  const id = CH_OF[pr.fam], c = CS.CH.find(x => x.id === id); if (!c) { bad.push('no channel ' + id); continue; }
  const s = p.songs[0]; s.loop = -1; s.len = 120; s.tracks = { [id]: { notes: [{ t: 0, d: 60, p: pr.p != null ? pr.p : 60, v: 100, i: 0 }] } };
  const C = CS.compile(p, s), r = new CS.Renderer(44100, 1024); r.setProject(p); r.setStage('fc');
  const out = r.renderSong(C, 2), sr = 44100;
  const rms = (a, b) => { let q = 0, k = 0; for (let i = Math.floor(a * sr); i < Math.min(out.length, Math.floor(b * sr)); i++) { q += out[i] * out[i]; k++; } return Math.sqrt(q / Math.max(1, k)); };
  let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x));
  const head = rms(0, 0.15), mid = rms(0.6, 0.9), tail = rms(1.4, 1.9);
  const held = !['kick', 'snare', 'hat', 'cymbal', 'tom', 'perc'].includes(pr.cat) && pr.layers[0].vol && pr.layers[0].vol.rel >= 0;
  const why = [];
  if (head < 0.004 && rms(0, 0.6) < 0.004) why.push('silent');
  if (pk > 1.2) why.push('clips ' + pk.toFixed(2));
  if (held && mid < 0.002) why.push('a held sound is gone at 0.6 s');
  if (tail > 0.01 && pr.cat !== 'fx') why.push('still sounds after the note (' + tail.toFixed(3) + ')');
  if (why.length) bad.push(key + ': ' + why.join(', '));
  if (wavDir) { fs.mkdirSync(wavDir, { recursive: true }); L.wav(path.join(wavDir, (pr.fam + '-' + pr.name).replace(/\W+/g, '_') + '.wav'), out, sr); }
  n++;
}
const fams = [...new Set(CS.PRESETS.map(p => p.fam))];
for (const f of Object.keys(CH_OF)) if (!fams.includes(f)) bad.push('no presets for ' + f);
console.log(n + ' presets, ' + fams.length + ' families');
for (const b of bad) console.log('FAIL ' + b);
console.log(bad.length ? 'failed' : 'all ok'); if (bad.length) process.exitCode = 1;
