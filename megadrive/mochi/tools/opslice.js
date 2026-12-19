// PETTANTAN! (the Famicom, Mega Drive and NEOGEO ports): the opening's song (bitbox/games/mochi/music.js opening) cut into
// its four 4-bar phrases, one a panel: songs op1..op4. The arcade jumps its one song to the next panel's phrase when A
// hurries a panel (game.js stepStory); the ports' drivers cannot seek, so each panel starts its own phrase instead, and a
// panel turns as its phrase ends (src/story.c, src/screens.s): the song stays with the pictures and closes with the last.
//   require('./opslice.js')(Chip, MochiMusic): adds the four to Chip.songs and MochiMusic.songs
'use strict';
const OP_T = 384, N = 4;   // game.js OP_T: frames a panel
module.exports = function (C, M) {
  const s = C.songs.opening; if (!s) throw new Error('opslice: no opening song');
  if (s.len !== OP_T * N || s.loop >= 0) throw new Error('opslice: the opening is not ' + N + ' panels of ' + OP_T + ' frames');
  for (let k = 0; k < N; k++) {
    const a = k * OP_T, b = a + OP_T;
    // a note that starts in the phrase, its length cut at the phrase's end ([tick, pitch, gate, inst, vol, ...])
    const ch = s.ch.map(ev => ev.filter(e => e[0] >= a && e[0] < b).map(e => { const o = e.slice(); o[0] -= a; o[2] = Math.min(o[2], b - e[0]); return o; }));
    C.songs['op' + (k + 1)] = { len: OP_T, loop: -1, ch };
    M.songs['op' + (k + 1)] = { t16: M.songs.opening.t16 || 6, loop: false };
  }
};
