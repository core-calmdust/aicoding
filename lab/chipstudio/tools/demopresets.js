// BIT8YTE: writes js/core/presets-demo.js — the sounds the demo songs are built on (12-16 こあ: "the voices that are the
// bones of the songs, as presets in the same genres"), taken from every demo (CS.DEMOS) as it is now and kept as data,
// so a later change to a song does not change them (run this again to take the songs' sounds anew).
//   node lab/chipstudio/tools/demopresets.js
// What is taken: an instrument the song plays that is not a drum, an echo or a harmony copy of another (by name), whose
// family the library has; each named "<its name> (<the song>)", in the category its name says, the genre the song's
// (CS.DEMO_GENRE), heard on the song's median note. A sound already in the library (the same zones) is not taken twice.
const fs = require('fs'), path = require('path');
const L = require('./load.js'); const CS = L.load();
// the songs' genres → the library's (CS.PRESET_GENRES)
const GENRE = { chiptronica: 'electronica', idm: 'electronica', glitch: 'electronica', downtempo: 'electronica', microhouse: 'house', deephouse: 'house', 'glitch house': 'house',
  dnb: 'breaks', breakbeat: 'breaks', 'liquid breaks': 'breaks', demoscene: 'demoscene', citypop: 'citypop', stage: 'game', edm: 'edm', 'big room': 'edm', 'progressive house': 'edm', dubstep: 'dubstep', riddim: 'dubstep', brostep: 'dubstep' };
const SKIP = /hat|kick|snare|tick|click|crash|clap|\btom\b|rim\b|shaker|kit\b|kit \(|dac|pcm|adpcm|rise|zip|roll\b|crush|tail|echo|harmony|third below|blip|^none$|rhythm|swell|sweep fx|impact|downlifter|uplifter|noise/i;
// IRON ZEPPELIN's instruments carry the game's short names: the ones taken, named for the library
const ZEP = { fbL: 'Hard lead', fbO: 'Octave flicker lead', fbH: 'Thin hard lead', ctr: 'Counter line', sawG: 'Driven saw bass', sawSus: 'Saw sustain' };
const catOf = n => {
  const s = n.toLowerCase();
  if (/bass|\bsub\b|^sub|reese|wobble|growl|yoi|riddim/.test(s)) return 'bass';
  if (/pad|string|choir|swell pad/.test(s)) return 'pad';
  if (/chord|arp|run\b|cell|relay|tiles?\b|gate|spark|seq\b|hard seq|sequence|spin/.test(s)) return 'arp';
  if (/stab|\bep\b|e\.piano|piano|keys|comp|chop|pluck|skank|mallet|tremolo|saw sustain/.test(s)) return 'keys';
  if (/ping|glass|bell|glitter|grain|quartz/.test(s)) return 'bell';
  if (/brass|horn/.test(s)) return 'brass';
  if (/wow|zap|ghost|glitch|drop|laser|siren|screech/.test(s)) return 'fx';
  return 'lead';
};
// the machine(s) a preset of a family shared by machines belongs to (as the library's own: CS.presetsFor)
const HW_OF = (fam, hw) => {
  if (fam === 'ay') return hw === 'pc88' || hw === 'pc98' || hw === 'aes' ? ['pc88', 'pc98', 'aes'] : hw;
  if (fam === 'fm' || fam === 'sccwave' || fam === 'kwave' || fam === 'paula') return hw;
  return null;
};
const sig = layers => JSON.stringify(layers);
const have = new Set(CS.PRESETS.filter(p => !p.demo).map(p => p.fam + sig(p.layers)));
const out = [], names = new Set(), counts = {};
// the machines' own songs first, then the stacks (whose sounds are mostly the machines' songs' again)
const order = Object.keys(CS.DEMOS).filter(h => h !== 'multi').concat(Object.keys(CS.DEMOS).includes('multi') ? ['multi'] : []);
for (const hw of order) for (const d of CS.DEMOS[hw]) {
  const genre = GENRE[d.genre]; if (!genre) { console.log('no genre for ' + d.id + ' (' + d.genre + ')'); continue; }
  const P = d.make(), s = P.songs[0], use = new Map();
  for (const id in s.tracks) { const c = CS.chan(id); if (!c) continue; for (const n of s.tracks[id].notes) { const u = use.get(n.i) || use.set(n.i, { c, ps: [] }).get(n.i); u.ps.push(n.p); } }
  for (const [i, u] of use) {
    const I = P.insts[i]; if (!I) continue;
    const fam = I.kind || CS.famOf(u.c.kind); if (!fam || !CS.FAM_LABEL[fam] && !['brr', 'paula', 'vag'].includes(fam)) continue;
    let name = I.name; if (hw === 'fc' && d.id === 'zeppelin4') { if (!ZEP[name]) continue; name = ZEP[name]; }
    if (SKIP.test(name) || CS.isDrumK(u.c.kind) || u.c.kind === 'dpcm') continue;
    const layers = CS.clone(I.layers);
    let ok = true;
    if (fam === 'brr' || fam === 'paula' || fam === 'vag') for (const Ly of layers) {   // the sample by its kit id (CS.spcLayers finds it in a project, or gives it)
      if (!Ly.spc) continue; const e = (P.pcm || [])[Ly.spc.smp]; if (!e || !e.kit) { ok = false; break; } Ly.spc.smpKit = e.kit; if (fam === 'vag') Ly.spc.smp = CS.SPC_DEF.smp; else delete Ly.spc.smp;   // (the PS1's library keeps the default number beside the kit id)
    }
    if (!ok) continue;
    const key = fam + sig(layers); if (have.has(key)) continue; have.add(key);
    const ps = u.ps.filter(x => isFinite(x)).sort((a, b) => a - b), p = ps.length ? ps[Math.floor(ps.length / 2)] : 60;
    let full = name.charAt(0).toUpperCase() + name.slice(1) + ' (' + d.title.replace(/ — .*/, '') + ')'; while (names.has(fam + full)) full += '′'; names.add(fam + full);
    let cat = catOf(name); if (p <= 50 && (cat === 'lead' || cat === 'keys' || cat === 'arp')) cat = 'bass';   // (played low: the song's bass)
    const pr = { fam, cat, name: full, genre, p, layers, demo: d.id };
    const h = HW_OF(fam, u.c.hw); if (h) pr.hw = h;
    out.push(pr); counts[genre] = (counts[genre] || 0) + 1;
  }
}
const txt = '/* BIT8YTE — the demo songs\' own sounds as presets, in their songs\' genres (12-16 こあ). Written by tools/demopresets.js\n' +
  '   from CS.DEMOS: do not edit (run it again when the songs change). Pushed onto CS.PRESETS (presets.js loads first). */\n' +
  '(function (G) {\n\'use strict\';\nconst CS = G.CS || (G.CS = {});\nconst P = ' + JSON.stringify(out).replace(/\},\{"fam"/g, '},\n{"fam"') + ';\n' +
  'if (CS.PRESETS) for (const p of P) CS.PRESETS.push(p);\n})(typeof globalThis !== \'undefined\' ? globalThis : this);\n';
fs.writeFileSync(path.join(L.HERE, 'js/core/presets-demo.js'), txt);
console.log('js/core/presets-demo.js', (txt.length / 1024).toFixed(0) + ' KB,', out.length, 'presets', JSON.stringify(counts));
