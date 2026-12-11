/* MOCHI MOON — music and sound effects (BITBOX chip: 2A03 + VRC6).
   Channels: P1 lead · P2 chord arpeggios · T bass · N/D drums · V1 echo or harmony · V2 counter-line / pad · S saw.
   Accompaniment is generated from chord charts by the small pattern helpers below, so the harmony is written once and
   every part follows it; melodies are written by hand. Every song's channels must add up to the same length
   (tools/bitbox-music-check.js checks it). */
(function () {
'use strict';

/* ---------------- instruments ---------------- */
const sus = (arr, rel) => ({ vol: arr.concat(rel), rel: arr.length });
const I = [];
const ins = (name, o) => { I.push(Object.assign({ name }, o)); };
ins('none', { vol: [0] });
// leads
ins('lead', Object.assign(sus([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8], [7, 5, 3, 1, 0]), { duty: [2, 2, 1] }));
ins('lead12', Object.assign(sus([12, 14, 13, 12, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8], [6, 4, 2, 1, 0]), { duty: [1, 0] }));
ins('leadS', Object.assign(sus([14, 13, 12, 11, 10, 9, 8, 7, 7, 6, 6, 5], [3, 1, 0]), { duty: [2, 1] }));       // staccato-ish
ins('pluck', { vol: [13, 11, 9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0], duty: [1] });
ins('bell', { vol: [14, 12, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], duty: [0] });
// chord arpeggios (the chord comes from the instrument; the note is the root)
const ARPS = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], dim: [0, 3, 6], '6': [0, 4, 7, 9], add9: [0, 4, 7, 14], '5': [0, 7, 12] };
for (const q in ARPS) {
  ins('ar_' + q, Object.assign(sus([10, 9, 9, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 6, 6, 5], [3, 1, 0]), { arp: ARPS[q], arpLoop: 0, duty: [1] }));
  ins('va_' + q, Object.assign(sus([9, 8, 8, 7, 7, 7, 6, 6, 6, 6, 5], [3, 1, 0]), { arp: ARPS[q], arpLoop: 0, duty: [3] }));
}
// bass and saw
ins('tbass', { vol: [15] });
ins('tkick', { vol: [15, 15, 15, 0], pit: [-24, -24, -24] });          // triangle thump layered on kicks in some songs
ins('sbass', Object.assign(sus([12, 12, 11, 11, 10, 10, 10, 9], [5, 2, 0])));
ins('slead', Object.assign(sus([8, 10, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9], [6, 3, 1, 0])));
ins('sstab', { vol: [12, 10, 8, 6, 4, 2, 1, 0] });
// VRC6 pulses
ins('vlead', Object.assign(sus([11, 13, 12, 11, 11, 10, 10, 10, 9, 9, 9, 8], [6, 4, 2, 0]), { duty: [7, 3] }));
ins('vecho', Object.assign(sus([9, 10, 9, 9, 8, 8, 8, 7], [5, 3, 1, 0]), { duty: [1] }));
ins('vpad', Object.assign(sus([2, 4, 6, 7, 8, 8, 9, 9, 9, 9, 8, 8, 8, 8, 7], [5, 4, 3, 2, 1, 0]), { duty: [5] }));
ins('vpluck', { vol: [11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0], duty: [3] });
// drums (noise); the DPCM side needs no instrument
ins('dkick', { vol: [13, 10, 7, 4, 2, 0], arp: [0, 1, 2, 3], mode: 0 });
ins('dsnare', { vol: [15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 0, 1, 1, 2] });
ins('dsnareL', { vol: [15, 14, 13, 12, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], arp: [0, 0, 1, 1, 2] });
ins('dhat', { vol: [9, 5, 3, 1, 0] });
ins('dohat', { vol: [9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0] });
ins('dcrash', { vol: [13, 12, 11, 11, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0] });
ins('drim', { vol: [12, 7, 3, 0], mode: 1 });
// sound effects
ins('sjump', { vol: [12, 12, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [0, 14, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5], duty: [1] });
ins('scoin', { vol: [13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1] });
ins('stone', { vol: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [2] });
ins('sbeep', { vol: [12, 12, 12, 0], duty: [1] });
ins('sfall', { vol: [12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], pit: [-6], pitLoop: 0, duty: [2] });
ins('sdie', { vol: [14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], pit: [-3], pitLoop: 0, arp: [0, 0, 12, 12], arpLoop: 0, duty: [2] });
ins('sspring', { vol: [13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [20, 18, 16, 14, 12, 10, 8, 6], arp: [0, 7], arpLoop: 0, duty: [2] });
ins('szap', { vol: [12, 10, 12, 10, 12, 10, 8, 6, 4, 2, 0], arp: [0, 12, 0, 12], arpLoop: 0, duty: [0] });
ins('snoise', { vol: [10, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, -1, -2, -2, -1, 0, 1, 2], arpLoop: 0 });
ins('sthud', { vol: [11, 8, 5, 2, 0], arp: [0, 2, 4] });
ins('scrash', { vol: [14, 13, 12, 11, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0] });
// mochi pounding: the kine's woody "pe-" (a pitch drop), the mortar's low "-ttan" body and a sticky squish
ins('spetta', { vol: [14, 12, 9, 7, 5, 3, 2, 1, 0], pit: [0, -10, -9, -8, -7, -6, -5], duty: [2] });
ins('stan', { vol: [15, 14, 12, 10, 8, 6, 4, 3, 2, 1, 0], pit: [0, -4, -4, -3, -3, -2, -2], duty: [2, 1] });
ins('ssquish', { vol: [9, 11, 9, 7, 5, 3, 1, 0], arp: [0, 1, 2, 3, 4] });
ins('sgust', { vol: [4, 7, 10, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [4, 3, 2, 1, 1, 2, 3, 4, 5], arpLoop: 0 });

/* ---------------- chord-chart helpers ---------------- */
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function chord(s) {
  const m = /^([A-G](?:#|b)?)(.*)$/.exec(s); if (!m) throw new Error('chord ' + s);
  const q = m[2] === '' ? 'M' : m[2]; const iv = ARPS[q]; if (!iv) throw new Error('chord quality ' + s);
  return { pc: PC[m[1]], q, iv };
}
// "D Bm Em7|A" -> per bar a list of chords (a bar may hold 1, 2 or 4)
const bars = s => s.trim().split(/\s+/).map(b => b.split('|').map(chord));
const LEN = { 1: '16', 2: '8', 3: '8.', 4: '4', 6: '4.', 8: '2', 12: '2.', 16: '1' };
function lenTok(n) {
  const out = []; let first = true;
  while (n > 0) { let k = 16; while (k > 0 && (!LEN[k] || k > n)) k--; out.push((first ? '' : '^') + LEN[k]); first = false; n -= k; }
  return out.join(' ');
}
// Pattern: 16 chars per bar. A digit/letter starts a note, '-' holds it, '.' rests.
// Note chars: 1 root, 3 third, 5 fifth, 7 seventh, 8 octave root, 9 octave third, x = root (for arp instruments).
function gen(chart, pats, base) {
  const B = bars(chart); let out = '';
  B.forEach((cs, bi) => {
    const pat = (Array.isArray(pats) ? pats[bi % pats.length] : pats).replace(/\s/g, '');
    if (pat.length !== 16) throw new Error('pattern needs 16 steps: ' + pat);
    let i = 0;
    while (i < 16) {
      const c = pat[i]; let n = 1; while (i + n < 16 && pat[i + n] === '-') n++;
      if (c === '.' || c === '-') { let m = 1; while (i + m < 16 && (pat[i + m] === '.')) m++; out += ` r${lenTok(m).replace(/ \^/g, ' ^').replace(/^/, '')}`.replace(/r(\d)/, 'r$1'); i += m; continue; }
      const ch = cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 16))];
      const root = base + ((ch.pc - base % 12 + 24) % 12);
      const third = ch.iv[1], fifth = ch.iv[2], sev = ch.iv[3] != null ? ch.iv[3] : 12;
      const midi = { x: root, 1: root, 3: root + third, 5: root + fifth, 7: root + sev, 8: root + 12, 9: root + 12 + third, 6: root + fifth - 12 }[c];
      if (midi == null) throw new Error('pattern char ' + c);
      out += ` =${midi} ${lenTok(n)}`; i += n;
    }
  });
  return out;
}
// arps: the instrument follows each chord's quality
function arps(chart, pats, base, prefix) {
  const B = bars(chart); let out = '';
  B.forEach((cs, bi) => {
    const pat = (Array.isArray(pats) ? pats[bi % pats.length] : pats).replace(/\s/g, '');
    let i = 0;
    while (i < 16) {
      const c = pat[i]; let n = 1; while (i + n < 16 && pat[i + n] === '-') n++;
      if (c === '.' || c === '-') { let m = 1; while (i + m < 16 && pat[i + m] === '.') m++; out += ` r${lenTok(m)}`; i += m; continue; }
      const ch = cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 16))];
      const root = base + ((ch.pc - base % 12 + 24) % 12);
      out += ` @${prefix || 'ar'}_${ch.q} =${root} ${lenTok(n)}`; i += n;
    }
  });
  return out;
}
const rest = n => ' r1'.repeat(n);

/* =====================================================================================================
   TITLE — "Mochi Moon" (F major, 128 bpm). A yo-scale hook (A C D F G) over F Dm Bb C.
   ===================================================================================================== */
const TT_A = 'F Dm Bb C F Dm Bb|C F';
const TT_B = 'Bb C Am Dm Bb C Gm7 C';
const title = {
  t16: 7,
  P1: 'L @lead v13 ~3,5 ' +
    // A
    'o4 a8 o5 c8 d8 f8 g4 f8 d8 | o5 a4 g8 f8 d4 r8 c8 | o5 d8 f8 g8 a8 g8 f8 d8 f8 | o5 g4. a8 g4 r4 |' +
    'o4 a8 o5 c8 d8 f8 g4 a8 o6 c8 | o6 d4 c8 o5 a8 g4 f8 g8 | o5 b-8. a16 f8 d8 c8. d16 f8 g8 | o5 f2 r4 c8 d8 |' +
    // B
    'o5 f4. d8 f8 g8 a4 | o5 g4. e8 c8 d8 e4 | o5 e8 f8 g8 a8 o6 c4 o5 a4 | o5 a8 g8 f8 d8 f4 r4 |' +
    'o5 d8 f8 a8 o6 c8 d4 c8 o5 a8 | o5 g8 a8 g8 e8 c4 r8 c8 | o5 d8. f16 g8 a8 o6 c8. d16 c8 o5 a8 | o5 g2 c8 d8 e8 g8',
  P2: arps(TT_A + ' ' + TT_B, 'x-x.x-x.x-x.x-xx', 55),
  T: '@tbass q7 ' + gen(TT_A + ' ' + TT_B, ['1.8.1.8.1.8.5.8.', '1.8.1.8.1.8.3.5.'], 29),
  V1: '',
  V2: '@vpad v9 ' + gen(TT_A, '3-------5-------', 60) + ' @vlead v10 ' + gen(TT_B, '1---3---5---3---', 60),
  S: '@sstab v9 ' + gen(TT_A + ' ' + TT_B, '..5...5...5...5.', 48),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 k8 h8 s8 h8 k8 s16 s16 s8 S8 | [k8 h8 s8 h8 k8 k8 s8 o8]7 k8 s16 s16 s8 s16 s16 S8 S8 c8 h8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE START — a four-beat fanfare
   ===================================================================================================== */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 c8 f8 a8 o6 c4 o5 a8 o6 c4 | o6 f2 r2',
  P2: '@ar_M v12 =53 4. =58 8 =60 2 | @ar_M =53 2 r2',
  T: '@tbass o2 f8 r8 f8 r8 a+8 r8 o3 c8 r8 | o2 f4 r4 r2',
  V1: '@vlead v11 o5 a8 o6 c8 f8 a4 f8 a4 | o6 a2 r2',
  S: '@sstab v10 o3 c8 r8 c8 r8 d8 r8 e8 r8 | o3 f4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 s16 s16 s8 S8 | c4 r4 r2',
};

/* =====================================================================================================
   STAGE THEME 1 — "Bamboo Hop" (D major, 150 bpm). Stages 1–2.
   intro 2 · A 8 · A' 8 · B 8 (saw takes the tune, the pulse doubles it an octave up) · C 8 (bridge) → A
   ===================================================================================================== */
const S1_I = 'D A';
const S1_A = 'D Bm G A D Bm Em7|A D';
const S1_A2 = 'D Bm G A D G Em7|A D';
const S1_B = 'G A F#m Bm G A Bm A';
const S1_C = 'Em F#m G A Em F#m G|A A';
const s1melA1 = 'o4 r8 f+16 a16 o5 d8 e8 f+8. e16 d8 o4 a8 | o4 b8 o5 d8 o4 b8 a8 f+4 r8 e16 f+16 | o4 g8. f+16 g8 b8 a8 g8 f+8 e8 | o4 e4 a4. g16 f+16 e8 c+8 |';
const s1melA = s1melA1 + 'o4 r8 f+16 a16 o5 d8 e8 f+8. a16 f+8 d8 | o5 e8 f+8 d8 o4 b8 o5 d4 r8 o4 b16 o5 d16 | o5 e8. f+16 g8 e8 c+8. d16 e8 c+8 | o5 d4 r8 o4 e16 f+16 a8 a8 b8 o5 c+8 |';
const s1melA2 = s1melA1 + 'o4 r8 f+16 a16 o5 d8 e8 f+8. a16 b8 a8 | o5 g8 f+8 e8 d8 o4 b4 r8 a16 b16 | o5 c+8. d16 e8 a8 g8 f+8 e8 c+8 | o5 d2 r4 r8 o4 a8 |';
const s1melB = 'o5 d4. o4 b8 o5 d8 e8 g8 f+8 | o5 e4. c+8 o4 a8 b8 o5 c+8 e8 | o5 f+4. e8 c+8 e8 f+8 a8 | o5 f+4 e8 c+8 d2 |' +
  'o5 d4. o4 b8 o5 d8 e8 g8 b8 | o5 a4. g8 f+8 e8 c+8 e8 | o5 f+4. e8 d8 c+8 d8 f+8 | o5 e2 r8 e16 f+16 g16 f+16 e16 c+16 |';
const s1melC = 'o4 b8 o5 e8 g8 b8 a8 g8 e8 d8 | o5 c+8 e8 f+8 a8 g+8 f+8 c+8 o4 b8 | o4 b8 o5 d8 g8 b8 a8 g8 f+8 e8 | o5 a4 e4 c+4 o4 a4 |' +
  'o5 e8. g16 b8 o6 e8 d8 o5 b8 g8 e8 | o5 f+8. a16 o6 c+8 f+8 e8 c+8 o5 a8 f+8 | o5 g8 b8 o6 d8 e8 c+8 o5 a8 e8 c+8 | o5 a2 r2 |';
const S1_ALL = S1_A + ' ' + S1_A2 + ' ' + S1_B + ' ' + S1_C;
const st1 = {
  t16: 6,
  P1: rest(2) + ' L @lead v13 ~2,6 ' + s1melA + s1melA2 + ' @lead12 v8 k12 ' + s1melB + ' k0 @lead v12 ' + s1melC,
  P2: arps(S1_I, 'x-x.x-.xx-x.x-x.', 55) + ' ' +
      arps(S1_A + ' ' + S1_A2, 'x.x.-xx.-.x.x.x.'.replace(/-/g, '.'), 55) + ' ' +
      arps(S1_B, 'x-x-x-x-x-x-x-x-', 55) + ' ' + arps(S1_C, 'x---x---x---x-x-', 55),
  T: '@tbass q7 ' + gen(S1_I, '1.8.1.8.1.8.1.8.', 28) + gen(S1_A + ' ' + S1_A2, ['1.8.1.8.1.8.5.8.', '1.8.1.8.1.5.8.5.'], 28) +
     gen(S1_B, '1.1.8.1.1.8.1.8.', 28) + gen(S1_C, ['1---5---8---5---', '1---5---8.8.5.3.'], 28),
  V1: rest(2) + ' ' + rest(16) + ' @vlead v9 ' + s1melB.replace(/o(\d)/g, (m, o) => 'o' + o) + ' @vpad v10 ' + gen(S1_C, '3-------5-------', 60),
  V2: rest(2) + ' @vpad v8 ' + gen(S1_A + ' ' + S1_A2, '3-------------5-', 60) + ' @va_M v7 ' + rest(8) + ' ' + rest(8),
  S: '@sstab v8 ' + gen(S1_I, '..5...5...5...5.', 48) + gen(S1_A + ' ' + S1_A2, '..5...5...5...5.', 48) + ' @slead v10 ~3,6 ' + s1melB.replace(/o5/g, 'o4').replace(/o4 b8/g, 'o3 b8').replace(/o4 a8/g, 'o3 a8') + ' @sbass v9 ' + gen(S1_C, '1.1.1.1.1.1.1.1.', 40),
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 s16 s16 s16 s16 S8 S8 | L' +
    '[k8 h8 s8 h8 k8 k16 h16 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k16 h16 s8 o8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h16 h16 s8 h16 k16 h8 k8 s8 o8]7 k8 h16 h16 s8 h8 S16 S16 s16 s16 S8 c8 |' +
    '[k4 h8 h8 s4 h8 h8]6 k4 s8 s8 t8 t8 u8 u8 | k8 t16 t16 u8 u16 u16 S16 S16 s16 s16 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE THEME 2 — "Pounding Rhythm" (G minor, 150 bpm). The mochi works: taiko on the beat, 16th bass.
   intro 2 · A 8 · B 8 · A 8 · C 8 → A
   ===================================================================================================== */
const S2_I = 'Gm D7';
const S2_A = 'Gm Gm Eb F Gm Gm Eb|F D';
const S2_B = 'Cm D Gm Gm Eb D Cm D';
const S2_C = 'Ebmaj7 F Dm Gm Ebmaj7 F D D';
const s2melA = 'o4 g8 o5 d8 r16 d16 c8 d8 f8 d8 c8 | o4 b-8 a8 g8 f8 g4 r4 | o4 g8 b-8 o5 e-8 f8 g8 f8 e-8 d8 | o5 c4 d8 c8 o4 a4 f8 a8 |' +
  'o4 g8 o5 d8 r16 d16 c8 d8 f8 g8 a8 | o5 b-8 a8 g8 f8 d4 r8 c8 | o5 e-8. d16 c8 o4 b-8 o5 c8. d16 e-8 f8 | o5 f+2 d4 r4 |';
const s2melB = 'o5 c4 e-4 g4. f8 | o5 f+4 d8 e-8 d4 c8 o4 a8 | o4 b-4 o5 d4 g4. a8 | o5 b-4 a8 g8 f4 r4 |' +
  'o5 g4. f8 e-8 d8 e-8 g8 | o5 f+4. e8 d8 c8 o4 a8 o5 c8 | o5 e-4. d8 c8 o4 b-8 o5 c8 e-8 | o5 d2 r8 o4 a8 o5 c8 d8 |';
const s2melC = 'o5 g8 r8 g8 a8 b-8 r8 a8 g8 | o5 a8 r8 a8 g8 f8 r8 e-8 d8 | o5 f8 r8 f8 g8 a8 r8 g8 f8 | o5 g2 r2 |' +
  'o5 b-8 r8 b-8 o6 c8 d8 r8 c8 o5 b-8 | o6 c8 r8 c8 o5 b-8 a8 r8 g8 f8 | o5 f+8 a8 o6 d8 c8 o5 a8 f+8 d8 c8 | o5 d4 r4 r2 |';
const S2_ALL = S2_A + ' ' + S2_B + ' ' + S2_A + ' ' + S2_C;
const st2 = {
  t16: 6,
  P1: rest(2) + ' L @lead v13 ~2,7 ' + s2melA + ' @lead12 v9 k12 ' + s2melB + ' k0 @lead v13 ' + s2melA + ' @leadS v12 ' + s2melC,
  P2: arps(S2_I, 'x.xx.xx.x.xx.xx.', 55) + arps(S2_ALL, ['x.xx.xx.x.xx.xx.', 'x.xx.xx.x.x.x.x.'], 55),
  T: '@tbass q6 ' + gen(S2_I, '1.11.11.1.11.11.', 31) + gen(S2_A + ' ' + S2_B + ' ' + S2_A, '1.11.11.1.11.11.', 31) + gen(S2_C, ['1-.1-.1.8-.8-.5.', '1-.1-.1.8.8.5.3.'], 31),
  V1: rest(2) + rest(8) + ' @vlead v10 ' + s2melB.replace(/o5/g, 'o4').replace(/o4 a8/g, 'o3 a8').replace(/o4 b-/g, 'o3 b-') + rest(8) + ' @vpluck v11 ' + s2melC,
  V2: rest(2) + ' @vpad v8 ' + gen(S2_A, '5-------3-------', 60) + gen(S2_B, '3-------5-------', 60) + gen(S2_A, '5-------3-------', 60) + gen(S2_C, '3---5---3---5---', 60),
  S: '@sbass v10 ' + gen(S2_I, '..8...8...8...8.', 43) + ' @sstab v9 ' + gen(S2_A, '..5...5...5..5..', 48) + ' @slead v11 ~3,6 ' + s2melB.replace(/o5/g, 'o4').replace(/o4 a8/g, 'o3 a8').replace(/o4 b-/g, 'o3 b-') +
     ' @sstab v9 ' + gen(S2_A, '..5...5...5..5..', 48) + ' @sbass v9 ' + gen(S2_C, '1...1...1...1...', 43),
  drums: 'T8 h8 x8 h8 T8 h8 x8 h8 | T8 h8 x8 h8 s16 s16 s16 s16 S8 S8 | L' +
    '[T8 h16 h16 s8 h8 k8 T16 h16 s8 h8]7 T8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h16 h16 s8 o8 k16 k16 h8 s8 o8]7 k8 h8 s8 h8 S8 S8 S8 c8 |' +
    '[T8 h16 h16 s8 h8 k8 T16 h16 s8 h8]7 T8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[T4 x8 h8 T8 T8 x8 h8]6 T8 T8 S8 T8 T8 S8 t8 u8 | T8 T16 T16 u8 u16 u16 S16 S16 s16 s16 S8 c8',
  echo: [],
};

/* =====================================================================================================
   STAGE THEME 3 — "Over the Moon Roof" (E minor, 180 bpm). Stages 4–5: galloping bass, power fifths on the saw.
   intro 2 · A 8 · A' 8 · B 8 → A
   ===================================================================================================== */
const S3_I = 'Em B';
const S3_A = 'Em C D B Em C Am|D G|B';
const S3_A2 = 'Em C D B Em C Am|B Em';
const S3_B = 'C D Bm Em C D B B';
const s3A1 = 'o4 b4 o5 e4 f+4 g4 | o5 g4. f+8 e4 d4 | o5 d4. e8 f+4 a4 | o5 f+2. d+4 | o4 b4 o5 e4 f+4 g4 | o5 a4. g8 a4 b4 |';
const s3melA = s3A1 + 'o6 c4 o5 b8 a8 b4 a8 f+8 | o5 g4 f+4 d+4 o4 b4 |';
const s3melA2 = s3A1 + 'o6 c4 o5 b8 a8 b4. a8 | o5 e2 r4 o4 b4 |';
const s3melB = 'o5 g8 e8 g8 o6 c8 o5 b4 g4 | o5 a8 f+8 a8 o6 d8 c4 o5 a4 | o5 b8 f+8 b8 o6 d8 c+4 o5 b4 | o5 b2 g4 e4 |' +
  'o5 e8 g8 o6 c8 e8 d4 c4 | o6 d8 c8 o5 a8 f+8 a4 o6 d4 | o6 d+4. o5 b8 f+4 a4 | o5 b2 a4 f+4 |';
const S3_ALL = S3_A + ' ' + S3_A2 + ' ' + S3_B;
const st3 = {
  t16: 5,
  P1: rest(2) + ' L @lead v14 ~3,5 ' + s3melA + s3melA2 + ' @lead v13 ' + s3melB,
  P2: arps(S3_I, 'xxxxxxxxxxxxxxxx'.replace(/x/g, 'x'), 55) + arps(S3_ALL, ['x.xxx.xxx.xxx.xx', 'x.xxx.xxx.x.x.x.'], 55),
  T: '@tbass q6 ' + gen(S3_I, '1.11.11.1.11.11.', 28) + gen(S3_A + ' ' + S3_A2, '1.11.11.1.11.11.', 28) + gen(S3_B, '1.11.11.8.88.88.', 28),
  V1: '',
  V2: rest(2) + ' @vpad v9 ' + gen(S3_A + ' ' + S3_A2, '3-------5-------', 60) + ' @vlead v10 ' + s3melB.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?8 ?)o4/g, 'o4 $1o4'),
  S: '@sstab v10 ' + gen(S3_I, '1.1.1.1.1.1.1.1.', 40) + gen(S3_A + ' ' + S3_A2, ['1-..1-..1-..1-1-', '1-..1-..1-..5-5-'], 40) + ' @sbass v9 ' + gen(S3_B, '1-1-1-1-5-5-5-5-', 40),
  drums: 'k8 s8 k8 s8 k8 s8 k8 s8 | k16 s16 s16 s16 s16 s16 s16 s16 S8 S8 S8 c8 | L' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[k8 h8 s8 k8 k8 h8 s8 o8]7 k8 s16 s16 S8 s16 s16 S8 S8 S8 c8 |' +
    '[k8 o8 s8 o8 k8 k8 s8 o8]6 k8 t8 u8 t8 S8 S8 S8 S8 | k16 s16 s16 s16 S16 S16 S16 S16 t8 u8 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* =====================================================================================================
   jingles
   ===================================================================================================== */
const clear = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 f8 a8 o6 c8 f8 e8 c8 o5 a8 o6 c8 | o6 d8 f8 a+8 o7 d8 c4 o6 a4 | o6 f2 r2',
  P2: '@ar_M v11 =53 2 =58 2 | =58 2 =60 2 | @ar_M =53 2 r2',
  T: '@tbass q7 o2 f8 o3 f8 o2 f8 o3 f8 o2 a+8 o3 a+8 o2 a+8 o3 a+8 | o2 a+8 o3 a+8 o3 c8 o4 c8 o3 c8 o4 c8 o3 c8 e8 | o2 f4 r4 r2',
  V1: '@vlead v11 o5 c8 f8 a8 o6 c8 c8 o5 a8 f8 a8 | o5 a+8 o6 d8 f8 a+8 a4 f4 | o6 c2 r2',
  S: '@sstab v10 o3 c8 r8 c8 r8 d8 r8 d8 r8 | o3 d8 r8 d8 r8 e8 r8 e8 r8 | o3 f4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 s16 s16 s16 s16 S8 S8 | c4 r4 r2',
};
const miss = {
  t16: 6, loop: false,
  P1: '@lead v13 o5 c8 o4 b8 a+8 a8 g+4. r8 | o4 g4 r4 r2',
  T: '@tbass o3 c8 o2 b8 a+8 a8 g+4. r8 | o2 g4 r4 r2',
  V1: '@vlead v10 o4 e8 d+8 d8 c+8 c4. r8 | o3 b4 r4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
const over = {
  t16: 8, loop: false,
  P1: '@lead v12 ~3,4 o5 e4 d8 c8 o4 b4 a4 | o5 c4 o4 b8 a8 g+2 | o4 a4 b8 o5 c8 d4 c8 o4 b8 | o4 a1',
  P2: '@ar_m v9 =57 1 | @ar_M =52 1 | @ar_m =50 2 @ar_M =52 2 | @ar_m =57 1',
  T: '@tbass q7 o2 a2 e2 | o2 e2 g+2 | o2 d2 e2 | o2 a1',
  V2: '@vpad v9 o4 c1 | o3 b1 | o4 a2 g+2 | o4 e1',
  drums: 'T4 r4 T4 r4 | T4 r4 T4 r4 | T4 r4 T8 T8 T8 T8 | T4 r2.',
};
// name entry — calm, Bb major, 112 bpm
const EN = 'Bbmaj7 Gm7 Ebmaj7 F Bbmaj7 Gm7 Cm7 F';
const entry = {
  t16: 8,
  P1: 'L @lead12 v10 ~3,4 o5 d4. c8 o4 b-4 a4 | o4 g4 b-8 o5 d8 f2 | o5 e-4. d8 c4 o4 b-4 | o5 c2. r4 | o5 d4. c8 o4 b-4 o5 d4 | o5 f4 g8 f8 d2 | o5 e-4 d8 c8 o4 b-4 g4 | o4 a2. r4',
  P2: arps(EN, 'x---x-x-x---x-x-', 55),
  T: '@tbass q7 ' + gen(EN, '1---5---8---5---', 34),
  V1: '',
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// all five stages cleared
const ALLC = 'F Dm Bb C F Dm Bb|C F';
const allclear = {
  t16: 7, loop: false,
  P1: '@lead v14 ~3,5 o4 a8 o5 c8 d8 f8 g4 f8 d8 | o5 a4 g8 f8 d4 r8 c8 | o5 d8 f8 g8 a8 g8 f8 d8 f8 | o5 g4. a8 g4 r4 | o4 a8 o5 c8 d8 f8 g4 a8 o6 c8 | o6 d4 c8 o5 a8 g4 f8 g8 | o5 a8. g16 f8 d8 c8. d16 f8 g8 | o5 f1',
  P2: arps(ALLC, 'x-x.x-x.x-x.x-xx', 55),
  T: '@tbass q7 ' + gen(ALLC, '1.8.1.8.1.8.5.8.', 29),
  V2: '@vpad v9 ' + gen(ALLC, '3-------5-------', 60),
  S: '@sstab v9 ' + gen(ALLC, '..5...5...5...5.', 48),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 c1',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  jump: { A: '@sjump =62 14', pri: 1 },
  land: { N: '@sthud #11 5', pri: 0 },
  climb: { N: '@sthud v6 #9 3', pri: 0 },
  fan: { N: '@sgust #3 18', B: '@stone v6 =55 3 =59 3 =62 3 =67 6', pri: 2 },
  stun: { A: '@szap =79 12', pri: 2 },
  kick: { A: '@stone =79 3 =84 3 =91 10', N: '@sthud #8 5', pri: 3 },
  efall: { B: '@sfall =84 26', pri: 2 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  item: { A: '@scoin =79 3 =83 3 =86 3 =91 12', pri: 3 },
  spring: { A: '@sspring =55 18', pri: 2 },
  throw: { N: '@snoise #6 10', B: '@stone v8 =52 3 =48 6', pri: 1 },
  bonk: { A: '@spetta =67 4 r1 @stan =43 10', B: '@stan v11 =31 12', N: '@sthud #2 2 @ssquish #10 8', pri: 1 },
  warn: { A: '@sbeep =88 5 r4 =88 5 r4 =88 5', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  moon: { A: '@scoin =72 3 =76 3 =79 3 =84 3 =88 3 =91 3 =96 14', N: '@scrash v8 #2 20', pri: 4 },
  door: { B: '@stone =60 4 =64 4 =67 4 =72 12', pri: 3 },
};
// dango pick-ups climb a scale as the chain grows (yo scale: D E G A B D ...)
const YO = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24, 26];
for (let i = 0; i < 12; i++) SFX['dango' + i] = { A: `@scoin =${79 + YO[i]} 3 =${86 + YO[i]} 9`, pri: 1 };

window.MochiMusic = { insts: I, songs: { title, start, st1, st2, st3, clear, miss, over, entry, allclear }, sfx: SFX };
})();
