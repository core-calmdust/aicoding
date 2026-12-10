/* BEAT LANES — a four-lane rhythm game on the cabinet's own chip music. The notes are the song's melody (and, later,
   its drums), so what you hit is what you hear. Timing is read on the audio clock at the moment of the press (not at the
   next frame): PERFECT ±45 ms, GREAT ±90 ms, GOOD ±135 ms. Keep the gauge up to the end of the song. */
(function () {
'use strict';
const { W, H } = BB;
const LX = 8, LW = 52, JY = 214, LC = [['R', 'p', 'r'], ['C', 'a', 'c'], ['E', 'l', 'e'], ['y', 'Y', 'o']];
const SONGS = [
  { name: 'NEON STEPS', bpm: 112, root: 60, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], bass: 'eighth', arp: 'up', drum: 'four', seed: 101, leadW: 'p25', dens: .6 },
  { name: 'CIRCUIT RUN', bpm: 124, root: 62, scale: 'dorian', prog: [0, 3, 0, 4, 5, 3, 1, 4], bass: 'oct', arp: 'updown', drum: 'break', seed: 202, leadW: 'p12', dens: .65 },
  { name: 'MIDNIGHT', bpm: 136, root: 57, scale: 'minor', prog: [0, 5, 3, 6, 0, 5, 6, 4], bass: 'synco', arp: 'down', drum: 'drive', seed: 303, leadW: 'p25', dens: .7 },
  { name: 'HYPER DRIVE', bpm: 152, root: 59, scale: 'harm', prog: [0, 5, 3, 4, 0, 5, 6, 4], bass: 'drive', arp: 'up', drum: 'drive', seed: 404, leadW: 'saw', dens: .75 },
];
const LOOPS = 2;
let live = false;
function chart(S) {
  const sp = SONGS[(S.stage - 1) % SONGS.length], hard = Math.floor((S.stage - 1) / SONGS.length);
  const c = BB.compose(sp), N = c.N, notes = [];
  const lead = c.ev.lead.slice().sort((a, b) => a.s - b.s);
  const minGap = S.stage === 1 ? 2 : hard ? 1 : 2;
  for (let L = 0; L < LOOPS; L++) {
    let last = -9;
    for (const e of lead) { if (S.stage === 1 && e.s % 2) continue; const s = e.s + L * N; if (s - last < minGap) continue; last = s;
      const rel = ((e.n - sp.root) % 12 + 12) % 12; notes.push({ s, l: Math.min(3, Math.floor(rel / 3)) }); }
    if (S.stage >= 3 || hard) for (const d of c.ev.drum) if (d.t === 'k' && (d.s % 8 === 0 || hard)) { const s = d.s + L * N; if (!notes.some(n => Math.abs(n.s - s) < 1 && n.l === 0)) notes.push({ s, l: d.s % 16 === 0 ? 0 : 3 }); }
  }
  notes.sort((a, b) => a.s - b.s);
  // two notes in the same lane at once is one note
  S.notes = notes.filter((n, i) => !notes.slice(0, i).some(m => m.s === n.s && m.l === n.l)).map(n => ({ s: n.s, l: n.l, h: 0 }));
  S.len = N * LOOPS; S.spb = c.spb; S.song = sp.name; S.pos = -16; S.total = S.notes.length; S.counts = [0, 0, 0, 0];
}
const songOf = S => SONGS[(S.stage - 1) % SONGS.length];
function start(S, from) { BB.music(songOf(S), from); live = true; }
function judge(S, E, n, ms) {
  const a = Math.abs(ms), g = a <= 45 ? 0 : a <= 90 ? 1 : 2;
  n.h = 1; S.counts[g]++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
  const mult = 1 + Math.min(3, Math.floor(S.combo / 25));
  S.score += [300, 200, 100][g] * mult; S.life = Math.min(100, S.life + [2, 1, 0][g]);
  S.fx.push({ l: n.l, t: 0, g }); S.judge = { g, t: 0, ms: Math.round(ms) };
  E.burst(LX + n.l * LW + LW / 2, JY, [LC[n.l][0], LC[n.l][1], 'W'], g === 0 ? 10 : 5, 1.4 + (g === 0 ? .6 : 0), 18);
}
BB.add({
  id: 'beat', name: 'BEAT LANES', color: '#ff5cb8', ctrl: 'lanes', ownMusic: true, keys: {},
  init(S) { Object.assign(S, { stage: 1, life: 60, combo: 0, maxCombo: 0, fx: [], judge: null, clearT: 0, acc: [] }); chart(S); live = false; },
  pause(S) { BB.musStop(); live = false; },
  resume(S) { /* the next step starts the song again a little before where it stopped */ },
  step(S, I, E) {
    if (S.clearT) { if (++S.clearT > 150) { S.clearT = 0; S.stage++; chart(S); live = false; } return; }
    if (!live) { const from = S.pos < 0 ? -16 : Math.max(-8, Math.floor(S.pos) - 8); if (S.pos >= 0) S.pos = from; start(S, from); if (from === -16) E.banner(S.song, 70, 'Q', 'STAGE ' + S.stage); return; }
    const pos = BB.musPos(); if (pos < -100) return; S.pos = pos;
    // presses, timed on the audio clock
    for (let l = 0; l < 4; l++) if (I.laneP[l]) {
      const at = I.laneT && I.laneT[l] != null && I.laneT[l] > -1e8 ? I.laneT[l] : pos;
      let best = null, bd = 1e9; for (const n of S.notes) { if (n.h || n.l !== l) continue; const d = (at - n.s) * S.spb * 1000; if (Math.abs(d) < bd) { bd = Math.abs(d); best = [n, d]; } if (n.s > at + 4) break; }
      if (best && bd <= 135) { judge(S, E, best[0], best[1]); BB.sfx('bt_tap', { p: [0, 3, 7, 12][l] }); } else S.fx.push({ l, t: 0, g: 9 });
    }
    // misses
    for (const n of S.notes) { if (n.h) continue; if ((pos - n.s) * S.spb * 1000 > 135) { n.h = 2; S.counts[3]++; S.combo = 0; S.life -= 8; S.judge = { g: 3, t: 0 }; } else if (n.s > pos) break; }
    for (const f of S.fx) f.t++; S.fx = S.fx.filter(f => f.t < 14); if (S.judge) S.judge.t++;
    if (S.life <= 0) { S.life = 0; BB.musStop(); live = false; S.over = 1; return; }
    if (pos > S.len + 4) {
      BB.musStop(); live = false; const hit = S.counts[0] + S.counts[1] + S.counts[2], acc = Math.round((S.counts[0] + S.counts[1] * .7 + S.counts[2] * .4) / Math.max(1, S.total) * 1000) / 10;
      const b = Math.round(acc * 100) * S.stage + (S.counts[3] ? 0 : 10000); S.score += b; S.acc.push(acc); S.clearT = 1;
      E.banner(S.counts[3] ? 'CLEAR!' : 'FULL COMBO!', 140, S.counts[3] ? 'Y' : 'Q', acc.toFixed(1) + '%  BONUS ' + b); BB.sfx('clear');
    }
  },
  draw(S, D) {
    D.clear('z');
    const pos = S.pos, beat = pos >= 0 ? pos % 4 : 0, pulse = beat < 1 ? 1 - beat : 0;
    // equalizer backdrop that breathes with the beat
    for (let i = 0; i < 28; i++) { const h = 6 + Math.abs(Math.sin(i * 1.7 + Math.floor(pos))) * 30 * (.4 + pulse * .6); D.rect(i * 8 + 1, 210 - h, 6, h, i % 2 ? 'd' : 'n'); }
    for (let l = 0; l < 4; l++) { const x = LX + l * LW; D.rect(x, 14, LW - 4, H - 30, 'k'); D.rect(x, 14, 1, H - 30, 'n'); D.rect(x + LW - 5, 14, 1, H - 30, 'n'); }
    // beat lines
    if (pos > -16) for (let b = Math.ceil(pos / 4) * 4; b < pos + 20; b += 4) { const y = JY - (b - pos) * 12; if (y > 14) D.rect(LX, y, LW * 4 - 4, 1, b % 16 === 0 ? 'N' : 'd'); }
    // receptors
    for (let l = 0; l < 4; l++) { const x = LX + l * LW, f = S.fx.find(q => q.l === l), on = !!f; D.rect(x + 2, JY - 3, LW - 8, 7, 'k'); D.frame(x + 2, JY - 3, LW - 8, 7, on ? LC[l][1] : LC[l][2]); if (on && f.g < 9) { D.rect(x + 3, JY - 2, LW - 10, 5, LC[l][0]); } }
    // notes
    for (const n of S.notes) { if (n.h) continue; const y = JY - (n.s - pos) * 12; if (y < 6) break; if (y > H) continue; const x = LX + n.l * LW, c = LC[n.l];
      D.rect(x + 4, y - 3, LW - 12, 7, 'k'); D.rect(x + 5, y - 2, LW - 14, 5, c[0]); D.rect(x + 5, y - 2, LW - 14, 1, c[1]); D.rect(x + 5, y + 2, LW - 14, 1, c[2]); D.rect(x + LW / 2 - 4, y - 1, 4, 3, 'W'); }
    // hit sparks
    for (const f of S.fx) if (f.g < 9) { const x = LX + f.l * LW + LW / 2 - 2, r = f.t * 2; D.ring(x, JY, r + 2, f.t % 2 ? LC[f.l][1] : 'W'); }
    // judgement & combo
    if (S.judge && S.judge.t < 30) { const j = S.judge, txt = ['PERFECT', 'GREAT', 'GOOD', 'MISS'][j.g], c = ['Q', 'C', 'E', 'g'][j.g]; D.text(txt, W / 2, 110 - Math.min(4, j.t), c, { a: 'c', s: 2 }); if (j.ms != null && j.g > 0) D.text(j.ms > 0 ? 'LATE' : 'FAST', W / 2, 128, 'G', { a: 'c' }); }
    if (S.combo >= 5) { D.text(String(S.combo), W / 2, 72, (S.t >> 3) % 2 ? 'Y' : 'O', { a: 'c', s: 3 }); D.text('COMBO', W / 2, 96, 'G', { a: 'c' }); }
    if (pos < 0 && pos > -16) D.text(String(Math.ceil(-pos / 4)), W / 2, 150, 'W', { a: 'c', s: 3 });
    // life gauge and progress
    D.rect(4, H - 9, 100, 6, 'k'); D.rect(5, H - 8, 98 * S.life / 100, 4, S.life < 25 ? ((S.t >> 2) % 2 ? 'R' : 'r') : S.life > 80 ? 'Q' : 'E');
    D.rect(108, H - 7, 112, 2, 'n'); D.rect(108, H - 7, 112 * Math.max(0, Math.min(1, pos / S.len)), 2, 'C');
    BB.hud(S, { right: S.song, rc: 'Q' });
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'k');
    for (let l = 0; l < 4; l++) { D.rect(x + l * 8 + 1, y, 6, 32, 'd'); const yy = ((t * 1.5 + l * 9) % 30); D.rect(x + l * 8 + 1, y + yy, 6, 3, LC[l][0]); }
    D.rect(x, y + 26, 32, 1, 'W');
  },
  result: S => S.song + ' · MAX COMBO ' + S.maxCombo,
  sfx: { bt_tap: [{ w: 'noise', hp: 5000, d: .03, a: .06 }] },
});
})();
