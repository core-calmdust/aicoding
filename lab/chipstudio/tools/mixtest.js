// The mixer: a channel's fader (track.mix) works where the notes become the chip's volume, so every export plays it.
const L = require('./load.js'), CS = L.load();
const ok = []; const regs = (p, s) => CS.songFrames(p, s).out.map(w => w.join(','));
const lv = (p, s, a) => CS.songFrames(p, s).out.map(w => { let v = -1; for (let i = 0; i < w.length; i += 2) if (w[i] === a) v = w[i + 1] & 15; return v; });
const { M, Chip, g } = L.game('zeppelin'); Chip.defineBank(M.insts, M.hw);
const { proj: p } = CS.bitbox.importGame(M, Chip, g); p.songs = [p.songs[1]]; const s = p.songs[0];
const base = regs(p, s);
s.tracks.P1.mix = 100; ok.push(['100% plays as written', regs(p, s).join('|') === base.join('|')]);
s.tracks.P1.mix = 50; const half = lv(p, s, 0x4000), full = (delete s.tracks.P1.mix, lv(p, s, 0x4000));
let lower = 0, more = 0; half.forEach((v, i) => { if (v >= 0 && full[i] >= 0) { if (v < full[i]) lower++; if (v > full[i]) more++; } });
ok.push([`50%: P1 quieter (${lower} writes lower, ${more} louder)`, lower > 50 && more === 0]);
s.tracks.P1.mix = 0; ok.push(['0%: P1 never sounds', CS.compile(p, s).ch.P1.length === 0]);
delete s.tracks.P1.mix;
s.tracks.TRI.mix = 40; ok.push(['the triangle has no volume: below 100 it plays as written', regs(p, s).join('|') === base.join('|')]);
s.tracks.TRI.mix = 0; ok.push(['the triangle at 0 is off', CS.compile(p, s).ch.TRI.length === 0]);
delete s.tracks.TRI.mix;
{ const b = lv(p, s, 0x9000); s.tracks.V1.mix = 150; const a = lv(p, s, 0x9000); let up = 0; a.forEach((v, i) => { if (v > b[i] && b[i] >= 0) up++; }); ok.push([`150%: louder (${up} writes), never past 15`, up > 20 && a.every(v => v <= 15)]); delete s.tracks.V1.mix; }
// the exports that write volumes themselves
s.tracks.P1.mix = 50;
{ const ex = CS.bitbox.exportGame(p, {}), txt = JSON.stringify(ex); ok.push(['BITBOX music.js: written with the fader', /v[0-9]/.test(txt) && txt !== JSON.stringify(CS.bitbox.exportGame((() => { const q = CS.clone(p); delete q.songs[0].tracks.P1.mix; return q; })(), {}))]); }
const ft = CS.ft.exportText(p).text, back = CS.normalize(CS.ft.importText(ft).proj);
const v0 = s.tracks.P1.notes[0], v1 = back.songs[0].tracks.P1.notes[0];
ok.push([`FamiTracker text: the volume column carries it (${CS.velVol(v0.v, 1)} → ${CS.velVol(v1.v, 1)})`, CS.velVol(v1.v, 1) < CS.velVol(v0.v, 1)]);
let fail = 0; for (const [n, v] of ok) { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n); }
process.exit(fail ? 1 : 0);
