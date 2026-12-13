// BITBOX: where do a song's tune and counter-melody rub against each other or against the chords? A listening aid for
// the songs that have a hand-written counter-melody (IRON ZEPPELIN's stage tunes), not a rule book — it lists
//   - tune and counter-melody a half step (or a major seventh / minor ninth) apart while both sound, and crossings,
//   - tune or counter-melody notes of a dotted eighth or longer that sit a half step above a tone of the accompaniment
//     (the pads / arpeggios on P2 and the bass on S) without being one themselves.
//   node tools/bitbox-music-clash.js [game=zeppelin] [song,song,...] [--all: also list every long non-chord tone]
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), ALL = process.argv.includes('--all');
const game = args[0] || 'zeppelin', file = process.argv.includes('--old') ? 'music-old.js' : process.argv.includes('--new') ? 'music-new.js' : 'music.js';
const sb = { console, Math, Error, Array, Object, Uint8Array, Float32Array, Promise, document: {} };
sb.window = sb; vm.createContext(sb);
for (const f of ['bitbox/js/chip.js', `bitbox/games/${game}/${file}`]) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const Chip = sb.Chip, M = sb[Object.keys(sb).find(k => /Music$/.test(k))];
Chip.defineBank(M.insts);
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = p => NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1);
const songs = args[1] ? args[1].split(',') : Object.keys(M.songs).filter(n => /^st\d/.test(n));
let total = 0;
for (const name of songs) {
  const def = M.songs[name], t16 = def.t16 || 6, s = Chip.compileSong(def, Chip.bank), steps = Math.round(s.len / t16);
  const CH = Chip.CH, line = ch => (s.ch[CH.indexOf(ch)] || []);
  const grid = ch => { const g = new Array(steps).fill(null); for (const e of line(ch)) for (let k = Math.round(e[0] / t16); k < Math.round((e[0] + e[2]) / t16) && k < steps; k++) g[k] = e; return g; };
  // the echo is copied into V1, so P1 is the tune alone
  const L = grid('P1'), C = grid('V2');
  // the accompaniment's pitch classes, half a bar at a time
  const acc = Array.from({ length: Math.ceil(steps / 8) }, () => new Set());
  for (const ch of ['P2', 'S']) for (const e of line(ch)) {
    const arp = (M.insts[e[3]] || {}).arp || [0];
    for (let k = Math.floor(e[0] / t16 / 8); k <= Math.floor((e[0] + e[2] - 1) / t16 / 8) && k < acc.length; k++) for (const a of arp) acc[k].add(((e[1] + a) % 12 + 12) % 12);
  }
  const at = k => `bar ${Math.floor(k / 16) + 1} step ${k % 16}`, out = [];
  let run = null;
  for (let k = 0; k <= steps; k++) {
    const l = L[k], c = C[k]; let kind = null;
    if (l && c) { const d = ((l[1] - c[1]) % 12 + 12) % 12; if (d === 1 || d === 11) kind = 'rub'; else if (c[1] >= l[1]) kind = 'cross'; }
    const key = kind && kind + l[1] + '/' + c[1];
    if (run && run.key !== key) { out.push(`${at(run.k)}  ${run.kind}  tune ${nm(run.l)} / counter ${nm(run.c)}  for ${k - run.k} sixteenth(s)`); run = null; }
    if (kind && !run) run = { key, kind, k, l: l[1], c: c[1] };
  }
  for (const [who, G] of [['tune', L], ['counter', C]]) for (const e of new Set(G.filter(Boolean))) {
    const k0 = Math.round(e[0] / t16), n = Math.round(e[2] / t16); if (n < 3) continue;
    for (let h = Math.floor(k0 / 8); h <= Math.floor((k0 + n - 1) / 8) && h < acc.length; h++) {
      const pc = ((e[1] % 12) + 12) % 12, A = acc[h]; if (!A.size || A.has(pc)) continue;
      const over = A.has((pc + 11) % 12);
      if (over || ALL) out.push(`${at(Math.max(k0, h * 8))}  ${over ? 'half step above a chord tone' : 'colour'}  ${who} ${nm(e[1])} (${n} sixteenths) over ${[...A].map(x => NAMES[x]).join(' ')}`);
    }
  }
  console.log(`${name}: ${out.length} to listen to`); for (const o of out) console.log('  ' + o); total += out.length;
}
