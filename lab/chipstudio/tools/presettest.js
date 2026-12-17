// BIT8YTE test: the preset library (js/core/presets.js). Every preset is played on a channel of its family through
// the same renderer the page uses: it must sound (not silent, not clipping), a held one must still sound after
// half a second, a drum or pluck must have died away, and names must be unique within a family.
//   node lab/chipstudio/tools/presettest.js [--wav DIR]
const L = require('./load.js'); const CS = L.load(); const fs = require('fs'), path = require('path');
const wavDir = process.argv.includes('--wav') ? process.argv[process.argv.indexOf('--wav') + 1] : null;
const CH_OF = { pulse: 'P1', vpulse: 'V1', tri: 'TRI', noise: 'NOI', saw: 'SAW', fm: 'F1', fds: 'FDS', n163: 'N1', ay: 'S1', gbwave: 'GW', pcewave: 'H1', fm4: 'Y1', sid: 'C1', brr: 'D1', paula: 'J1', kwave: 'E1', vag: 'R1' };
// the GB plays the pulse and noise presets too (the same families): each of those is heard there as well
const GB_TOO = { pulse: 'G1', noise: 'GN' };
// and the Sega PSG (SN76489, the SMS / GG's and the MD's): the same families
const SN_TOO = { pulse: 'T1', noise: 'TN' };
const CHIP = { vpulse: 'VRC6', saw: 'VRC6', fm: 'VRC7', fds: 'FDS', n163: 'N163', ay: '5B' };
const bad = [], seen = new Set(); let n = 0;
// the MSX's own presets (FM on the OPLL, PSG, SCC, the rhythm section) play there
const MSX_OF = { fm: 'L1', ay: 'A1', sccwave: 'K1', opllr: 'LR' };
// the OPN family's: the SSG presets on the PC-98's SSG (they play alike on the three), the rhythm on its rhythm section
const OPN_OF = { ay: 'WS1', opnar: 'WR' };
const runs = []; for (const pr of CS.PRESETS) { runs.push([pr, Array.isArray(pr.hw) || pr.hw === 'pc98' ? OPN_OF[pr.fam] : pr.hw === 'msx' ? MSX_OF[pr.fam] : pr.hw === 'bubble' ? (pr.fam === 'ay' ? 'B1' : 'E1') : pr.fam === 'pcewave' && pr.layers.some(x => x.noi) ? 'H6' : CH_OF[pr.fam]]); if (GB_TOO[pr.fam]) runs.push([pr, GB_TOO[pr.fam]]); if (SN_TOO[pr.fam] && !pr.hw) runs.push([pr, SN_TOO[pr.fam]]); }
for (const [pr, id] of runs) {
  const c = CS.CH.find(x => x.id === id), key = pr.fam + ':' + pr.name + (c && c.hw !== 'fc' ? ' (' + c.hw + ')' : '');
  if (!c || c.hw === 'fc') { if (seen.has(key)) bad.push('twice: ' + key); seen.add(key); }
  if (!CS.PRESET_CATS.includes(pr.cat)) bad.push('category: ' + key + ' ' + pr.cat);
  if (!c) { bad.push('no channel ' + id); continue; }
  const p = CS.newProject(c.hw); if (c.hw !== 'msx' && c.hw !== 'md' && c.hw !== 'bubble') { p.chips = {}; if (CHIP[pr.fam]) p.chips[CHIP[pr.fam]] = pr.fam === 'n163' ? 1 : true; }
  p.insts = [CS.presetInst(p, pr)];
  const s = p.songs[0]; s.loop = -1; s.len = 120; if (c.hw === 'ps1') s.psxRev = { on: 0 };   /* (the PS1's reverb is the song's: it rings on by itself) */ s.tracks = { [id]: { notes: [{ t: 0, d: 60, p: pr.p != null ? pr.p : 60, v: 100, i: 0 }] } };
  const C = CS.compile(p, s), r = new CS.Renderer(44100, 1024); r.setProject(p); r.setStage(CS.HW[c.hw].stages[0]);
  const sur = pr.layers.some(x => x.spc && x.spc.sur), out = sur ? r.renderSong2(C, 2)[0] : r.renderSong(C, 2), sr = 44100;   // (the S-DSP's surround cancels in mono: its left side)
  const rms = (a, b) => { let q = 0, k = 0; for (let i = Math.floor(a * sr); i < Math.min(out.length, Math.floor(b * sr)); i++) { q += out[i] * out[i]; k++; } return Math.sqrt(q / Math.max(1, k)); };
  let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x));
  const head = rms(0, 0.15), mid = rms(0.6, 0.9), tail = rms(1.4, 1.9);
  const held = !['kick', 'snare', 'hat', 'cymbal', 'tom', 'perc'].includes(pr.cat) && pr.layers[0].vol && pr.layers[0].vol.rel >= 0;
  const why = [];
  if (head < 0.004 && rms(0, pr.cat === 'fx' ? 1 : 0.6) < 0.004) why.push('silent');   // (a riser grows over its first second)
  if (pk > 1.2) why.push('clips ' + pk.toFixed(2));
  if (held && mid < 0.002) why.push('a held sound is gone at 0.6 s');
  if (tail > 0.01 && pr.cat !== 'fx') why.push('still sounds after the note (' + tail.toFixed(3) + ')');
  if (why.length) bad.push(key + ': ' + why.join(', '));
  if (wavDir) { fs.mkdirSync(wavDir, { recursive: true }); L.wav(path.join(wavDir, (c.hw + '-' + pr.fam + '-' + pr.name).replace(/\W+/g, '_') + '.wav'), out, sr); }
  n++;
}
const fams = [...new Set(CS.PRESETS.map(p => p.fam))];
for (const f of Object.keys(CH_OF)) if (!fams.includes(f)) bad.push('no presets for ' + f);
for (const f of Object.keys(MSX_OF)) if (!CS.presetsFor(f, 'msx').length) bad.push('no MSX presets for ' + f);
for (const f of Object.keys(OPN_OF)) if (!CS.presetsFor(f, 'pc98').length) bad.push('no PC-98 presets for ' + f);
if (CS.presetsFor('ay', 'pc88').some(p => p.hw === 'fc' || p.hw === 'msx') || CS.presetsFor('ay', 'fc').some(p => Array.isArray(p.hw))) bad.push('ay: the SSG and the 5B / PSG presets mixed');
for (const f of ['fm', 'ay']) if (CS.presetsFor(f, 'fc').some(p => p.hw === 'msx') || CS.presetsFor(f, 'msx').some(p => p.hw === 'fc')) bad.push(f + ': a machine is shown the other\'s presets');
console.log(CS.PRESETS.length + ' presets (' + n + ' runs), ' + fams.length + ' families');
for (const b of bad) console.log('FAIL ' + b);
console.log(bad.length ? 'failed' : 'all ok'); if (bad.length) process.exitCode = 1;
