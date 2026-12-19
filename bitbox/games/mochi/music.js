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
// the same lead voice with expression (こあ「主旋律もデューティ比を細かく・部分的に高速アルペジオ」):
// leadD — held notes move their timbre: 25% → 12.5% → thin → back; leadA — a fast octave/fifth arpeggio burst
// that settles on the note; leadAD — burst then the duty sweep; leadG — a short scoop up into the note
const LEAD_V = [13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8], LEAD_R = [7, 5, 3, 1, 0];
const DSWEEP = [2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 2, 2, 1, 1, 1];
ins('leadD', Object.assign(sus(LEAD_V, LEAD_R), { duty: DSWEEP, dutyLoop: 5 }));
ins('leadA', Object.assign(sus(LEAD_V, LEAD_R), { duty: [1, 1, 2], arp: [12, 12, 7, 7, 0, 0, 12, 12, 7, 7, 0, 0, 12, 7, 0] }));
ins('leadAD', Object.assign(sus(LEAD_V, LEAD_R), { duty: [1, 1, 1, 1, 1, 1, 2, 2].concat(DSWEEP), dutyLoop: 13, arp: [12, 12, 7, 7, 0, 0, 12, 12, 7, 7, 0] }));
ins('leadG', Object.assign(sus(LEAD_V, LEAD_R), { duty: [2, 2, 1], pit: [-24, 8, 8, 8] }));
ins('leadF', Object.assign(sus(LEAD_V, LEAD_R), { duty: [2, 2, 1, 1, 0], dutyLoop: 4, pit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -2], pitLoop: 10 }));   // sags in pitch as it holds (the miss jingle)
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
// written-out accompaniment: a short, bright pluck for the arpeggio and a singing voice for the counter-line
ins('acc', { vol: [15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1, 1, 2] });
ins('accW', { vol: [15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0], duty: [0] });
ins('ans', Object.assign(sus([12, 15, 14, 13, 12, 11, 11, 10, 10, 9], [6, 4, 2, 0]), { duty: [2] }));
ins('ansV', Object.assign(sus([11, 13, 12, 11, 10, 10, 9, 9], [5, 3, 1, 0]), { duty: [5] }));
// fast-arpeggio chords for the backing: one frame per tone, spread over more than an octave (root · fifth · octave · tenth)
const FARPS = { M: [0, 7, 12, 16], m: [0, 7, 12, 15], '7': [0, 7, 10, 16], m7: [0, 7, 10, 15], maj7: [0, 7, 11, 16], sus4: [0, 7, 12, 17], dim: [0, 6, 12, 15], '6': [0, 7, 9, 16], add9: [0, 7, 14, 16], '5': [0, 7, 12, 19] };
for (const q in FARPS) ins('fa_' + q, Object.assign(sus([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7], [5, 3, 2, 1, 0]), { arp: FARPS[q], arpLoop: 0, duty: [2, 2, 1] }));
// two-octave fast arps for the jingles (こあ 2026-12-11「クリアジングルとスタートジングルの高速アルペジオの和音感をもう少し広げて」):
// root, fifth, octave, tenth, twelfth, double octave (sevenths / ninths in place where the chord has them), one note a frame
const FARPW = { M: [0, 7, 12, 16, 19, 24], '7': [0, 7, 10, 16, 19, 22], maj7: [0, 7, 11, 16, 19, 23], add9: [0, 7, 14, 16, 19, 26] };
for (const q in FARPW) ins('fw_' + q, Object.assign(sus([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7], [5, 3, 2, 1, 0]), { arp: FARPW[q], arpLoop: 0, duty: [2, 2, 1] }));
// the start jingle's arpeggio runs twice as fast: two arp steps in every 60 Hz tick (worklet arpX; こあ「startのアルペジオ、もう少し早めがいい」)
ins('fwx_M', Object.assign(sus([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7], [5, 3, 2, 1, 0]), { arp: FARPW.M, arpLoop: 0, arpX: 2, duty: [2, 2, 1] }));
// bass and saw
ins('tbass', { vol: [15] });
ins('tbassP', { vol: [15], pit: [64, -24, -24, -16] });   // attack blip: starts 4 semitones up and drops in 3 frames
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
ins('drise', { vol: [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0], arp: [0, 0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -5, -6, -6, -7, -7, -8, -8, -9, -9, -10, -10, -11] });
ins('drev', { vol: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 12, 13, 0] });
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
// the scenes between stages (こあ2 2026-12-13「PAIDのスタンプを押すときなどに効果音が欲しい」, screens.js): a seal slammed down
// (a pulse body that drops fast, over a paper slap), the soroban's wooden beads, a brush stroke, paper rustling, the bills
// burning, the Mochi King's laugh, a firework's whistle
ins('sslam', { vol: [15, 15, 14, 12, 10, 9, 8, 6, 5, 4, 3, 2, 1, 0], pit: [0, -40, -32, -24, -16, -12, -8, -6, -4], duty: [2] });
// the seal's weight (こあ2 2026-12-13「ハンコの音、もっと重量感ある感じが良い」): a long low body that falls more than an octave and
// rings out, under it a sub an octave lower, over it a hard crack and a low rumble of the desk that dies away slowly
ins('sthump', { vol: [15, 15, 15, 15, 14, 14, 13, 12, 11, 10, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], pit: [0, -56, -44, -34, -26, -20, -15, -11, -8, -6, -4, -3, -2, -2, -1, -1], duty: [2] });
ins('srumble', { vol: [15, 14, 13, 12, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], arp: [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3] });
ins('sclack', { vol: [12, 7, 3, 0], duty: [0] });
ins('sswish', { vol: [5, 9, 12, 11, 9, 7, 5, 3, 1, 0], arp: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] });
ins('srustle', { vol: [6, 9, 5, 10, 6, 8, 4, 9, 5, 7, 3, 5, 2, 3, 1, 0], arp: [0, 2, 1, 3, 0, 2, 1, 3], arpLoop: 0 });
ins('scrackle', { vol: [10, 4, 12, 3, 9, 11, 2, 8, 10, 2, 7, 3, 6, 2, 5, 1, 3, 1, 0], arp: [0, 3, 1, 4, 2, 0, 3], arpLoop: 0 });
ins('sha', { vol: [11, 13, 13, 12, 11, 10, 8, 6, 3, 0], pit: [0, 0, -3, -5, -6, -6, -6], duty: [2, 2, 1] });
ins('swhis', { vol: [3, 5, 6, 6, 6, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], pit: [12], pitLoop: 0, duty: [0] });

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
// express(): walk a hand-written lead line and give its plain @lead notes expression by their length and place —
// a phrase that starts after a rest scoops in (leadG), quarter notes sweep their duty (leadD), and the long notes
// that end phrases sweep their duty too (leadD).
function express(src) {
  const toks = src.split(/(\s+)/); let inst = '', cur = '', afterRest = true, longN = 0, out = '';
  const NOTE = /^([a-g])([+\-#]*)(\d*)(\.*)$/;
  let deflen = 8;
  for (const t of toks) {
    if (/^\s*$/.test(t)) { out += t; continue; }
    if (t[0] === '@') { inst = t.slice(1); cur = inst; out += t; continue; }
    if (/^l\d+$/.test(t)) deflen = +t.slice(1);
    if (t[0] === 'r' && /^r\d*\.*$/.test(t)) { afterRest = true; out += t; continue; }
    const m = NOTE.exec(t);
    if (!m || inst !== 'lead') { out += t; if (m) afterRest = false; continue; }
    const L = m[3] ? +m[3] : deflen, dots = m[4].length;
    const beats = (4 / L) * (dots ? 1.5 : 1);
    let want = 'lead';
    if (beats >= 1.5) want = 'leadD';   // fast arpeggios stay in the backing chords (こあ「あくまで背景和音として」)
    else if (beats >= 1) want = 'leadD';
    else if (afterRest && L <= 8) want = 'leadG';
    if (want !== cur) { out += '@' + want + ' '; cur = want; }
    out += t; afterRest = false;
  }
  return out;
}

/* ---------------- arranging helpers (2026-12-11 rework: こあ「アルペジオに表情を・ボイシングを広く・副旋律を」) ----------------
   The accompaniment is written out note by note instead of leaning on the arp instruments, so it can
   - spread each chord over two octaves (root · fifth · tenth · octave-fifth · seventh/ninth on top),
   - breathe: accents on the beat, softer off-beats, and an arc over every 8-bar phrase,
   - answer the tune: wherever the lead holds or rests for a beat, the arp voice drops the arpeggio and plays a
     counter-line (stepwise, chord-scale, aimed at the next chord) a little louder, then steps back when the tune returns. */
const Chip_ = window.Chip;
function timeline(chart) {            // per 16th step: the chord sounding there
  const out = [];
  bars(chart).forEach(cs => { for (let i = 0; i < 16; i++) out.push(cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 16))]); });
  return out;
}
const rootIn = (ch, base) => base + ((ch.pc - base % 12 + 24) % 12);
function voicing(ch, base) {
  const r = rootIn(ch, base), [, t, f, sv] = ch.iv;
  const v = [r, r + f, r + 12 + t, r + 12 + f, sv != null && sv < 12 ? r + 12 + sv : r + 24, r + 24 + t];
  return v.sort((a, b) => a - b);
}
// which 16th steps the lead sounds on: 2 = a note starts, 1 = held, 0 = silent
function leadMask(src, t16, steps) {
  const r = Chip_.compileLine(src, { t16, macros: {}, instIdx: () => 0 }), m = new Uint8Array(steps);
  for (const e of r.ev) { const a = Math.round(e.t / t16), b = Math.round((e.t + e.d) / t16); for (let k = a; k < b && k < steps; k++) m[k] = k === a ? 2 : Math.max(m[k], 1); }
  return m;
}
const arc8 = [0, 0, 1, 1, 2, 2, 1, 0];
// per-bar arpeggio shapes for a run of sections: sec([[bars, [shapes...]], ...])
const sec = parts => parts.flatMap(([n, ps]) => Array.from({ length: n }, (_, i) => ps[i % ps.length]));
// accomp: pats are 16-step strings per bar; digits 0-5 pick from the wide voicing, '-' holds, '.' rests.
// o = { base, vol, mask, scale (pitch classes), lift (extra volume for the counter-line), inst, ansInst }
function accomp(chart, pats, o) {
  const TL = timeline(chart), n = TL.length, base = o.base, scale = o.scale, mask = o.mask;
  const inScale = p => scale.includes(((p % 12) + 12) % 12);
  const stepScale = (p, d) => { do p += d; while (!inScale(p)); return p; };
  let out = '', curInst = '', cur = null, lastP = null;
  const vAt = (bar, st, extra) => Math.max(1, Math.min(15, o.vol + (extra || 0) + arc8[bar % 8] + (st % 4 === 0 ? 1 : 0) - (st % 2 ? 1 : 0)));
  const put = (inst, p, len, v) => { if (inst !== curInst) { out += ` @${inst}`; curInst = inst; } out += ` v${v} =${p} ${lenTok(len)}`; lastP = p; };
  for (let beat = 0; beat < n / 4; beat++) {
    const s0 = beat * 4, bar = Math.floor(s0 / 16);
    // a gap: the tune starts nothing in this beat, and it is either silent here or has been holding since the beat before
    const noAtk = b => b >= 0 && ![0, 1, 2, 3].some(k => mask[b * 4 + k] === 2);
    const gap = !!mask && s0 >= (o.from || 0) && noAtk(beat) && (mask[s0] === 0 || noAtk(beat - 1));
    if (gap) {
      // counter-line: two 8ths per beat, walking the chord scale toward a tone of the next chord
      const ch = TL[s0], nxt = TL[Math.min(n - 1, s0 + 4)], lo = base + 9, hi = base + 26;
      if (cur == null) { const vv = voicing(ch, base).filter(p => p >= lo && p <= hi); cur = vv.reduce((a, b) => Math.abs(b - (base + 17)) < Math.abs(a - (base + 17)) ? b : a, vv[0]); }
      const tones = voicing(nxt, base).flatMap(p => [p - 12, p, p + 12]).filter(p => p >= lo && p <= hi);
      const goal = tones.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) && b !== cur ? b : a, tones[0]);
      const d = goal > cur ? 1 : goal < cur ? -1 : (cur > base + 17 ? -1 : 1);
      const a1 = cur, a2 = stepScale(cur, d);
      put(o.ansInst || 'ans', a1, 2, vAt(bar, 0, o.lift == null ? 2 : o.lift)); put(o.ansInst || 'ans', a2, 2, vAt(bar, 1, o.lift == null ? 2 : o.lift));
      cur = stepScale(a2, d); if (cur < lo) cur = stepScale(cur, 1) + 0; if (cur > hi) cur = stepScale(cur, -1);
      continue;
    }
    cur = null;
    const pat = (Array.isArray(pats) ? pats[bar % pats.length] : pats).replace(/\s/g, '');
    for (let st = s0 % 16, k = 0; k < 4; k++, st++) {
      const c = pat[st];
      if (c === 'F') {   // a fast-arpeggio chord, held through the '-' that follow (within this beat's reach of the pattern)
        let m = 1; while (st + m < 16 && k + m < 4 && pat[st + m] === '-') m++;   // later '-' in the next beats tie on
        const ch = TL[s0 + k]; const name = 'fa_' + ch.q; if (name !== curInst) { out += ` @${name}`; curInst = name; }
        out += ` v${vAt(bar, st, o.faLift || 1)} =${rootIn(ch, o.faBase || 55)} ${lenTok(m)}`; lastP = -1;
        k += m - 1; st += m - 1; continue;
      }
      if (c === '.' || c === '-') { if (c === '.' || lastP == null) out += ' r16'; else out += ' ^16'; continue; }
      const v = voicing(TL[s0 + k], base); put(o.inst || 'acc', v[Math.min(v.length - 1, +c)], 1, vAt(bar, st));
    }
  }
  return out;
}
// guide tones: a smooth inner voice on thirds and sevenths (or fifths), always the nearest move
function guide(chart, rhythm, base, vol) {
  const TL = timeline(chart); let out = '', prev = base + 6;
  for (let bar = 0; bar < TL.length / 16; bar++) {
    const pat = (Array.isArray(rhythm) ? rhythm[bar % rhythm.length] : rhythm).replace(/\s/g, ''); let i = 0;
    while (i < 16) {
      const c = pat[i]; let m = 1; while (i + m < 16 && pat[i + m] === '-') m++;
      if (c === '.') { let r = 1; while (i + r < 16 && pat[i + r] === '.') r++; out += ` r${lenTok(r)}`; i += r; continue; }
      const ch = TL[bar * 16 + i], r0 = rootIn(ch, base), cand = [ch.iv[1], ch.iv[3] != null ? ch.iv[3] : ch.iv[2]].flatMap(x => [r0 + x - 12, r0 + x, r0 + x + 12]).filter(p => p >= base - 2 && p <= base + 14);
      const p = cand.reduce((a, b) => Math.abs(b - prev) < Math.abs(a - prev) ? b : a, cand[0]); prev = p;
      out += ` v${Math.max(1, vol + arc8[bar % 8] - 1)} =${p} ${lenTok(m)}`; i += m;
    }
  }
  return out;
}
// bass with approach notes: like gen(), plus 'a' = a half step below the next chord's root, 'b' = a whole step above it,
// 'f' = the fifth below, 'o' = octave
function bassline(chart, pats, base) {
  const TL = timeline(chart); let out = '';
  for (let bar = 0; bar < TL.length / 16; bar++) {
    const pat = (Array.isArray(pats) ? pats[bar % pats.length] : pats).replace(/\s/g, ''); let i = 0;
    while (i < 16) {
      const c = pat[i]; let m = 1; while (i + m < 16 && pat[i + m] === '-') m++;
      if (c === '.') { let r = 1; while (i + r < 16 && pat[i + r] === '.') r++; out += ` r${lenTok(r)}`; i += r; continue; }
      const s = bar * 16 + i, ch = TL[s]; let j = s; while (j < TL.length && TL[j] === ch) j++; const nx = TL[Math.min(TL.length - 1, j)] || ch;
      const r = rootIn(ch, base), nr = rootIn(nx, base), f = ch.iv[2], t = ch.iv[1];
      const p = { 1: r, 3: r + t, 5: r + f, 8: r + 12, o: r + 12, f: r + f - 12, a: nr - 1, b: nr + 2, 7: r + (ch.iv[3] != null ? ch.iv[3] : 10) }[c];
      if (p == null) throw new Error('bass char ' + c);
      out += ` =${p} ${lenTok(m)}`; i += m;
    }
  }
  return out;
}

/* =====================================================================================================
   TITLE — "Mochi Moon" (F major, 128 bpm). A yo-scale hook (A C D F G) over F Dm Bb C.
   ===================================================================================================== */
const F_MAJ = [5, 7, 9, 10, 0, 2, 4], D_MAJ = [2, 4, 6, 7, 9, 11, 1], G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3];
const TT_A = 'F Dm Bb C F Dm Bb|C F';
const TT_B = 'Bb C Am Dm Bb C Gm7 C';
const ttP1 = express('L @lead v13 ~3,5 ' +
    // A
    'o4 a8 o5 c8 d8 f8 g4 f8 d8 | o5 a4 g8 f8 d4 r8 c8 | o5 d8 f8 g8 a8 g8 f8 d8 f8 | o5 g4. a8 g4 r4 |' +
    'o4 a8 o5 c8 d8 f8 g4 a8 o6 c8 | o6 d4 c8 o5 a8 g4 f8 g8 | o5 b-8. a16 f8 d8 c8. d16 f8 g8 | o5 f2 r4 c8 d8 |' +
    // B
    'o5 f4. d8 f8 g8 a4 | o5 g4. e8 c8 d8 e4 | o5 e8 f8 g8 a8 o6 c4 o5 a4 | o5 a8 g8 f8 d8 f4 r4 |' +
    'o5 d8 f8 a8 o6 c8 d4 c8 o5 a8 | o5 g8 a8 g8 e8 c4 r8 c8 | o5 d8. f16 g8 a8 o6 c8. d16 c8 o5 a8 | o5 g2 c8 d8 e8 g8');
const title = {
  t16: 7,
  P1: ttP1,
  P2: accomp(TT_A + ' ' + TT_B, sec([[8, ['0123432101234543', '0213243502132435']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']]]), { base: 50, vol: 7, mask: leadMask(ttP1, 7, 256), scale: F_MAJ }),
  T: '@tbass q8 ' + bassline(TT_A + ' ' + TT_B, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 34),
  V1: '',
  V2: '@vpad ' + guide(TT_A, '1-------1-------', 62, 9) + ' @vlead v10 ' + gen(TT_B, '1---3---5---3---', 60),
  S: '@sstab v9 ' + gen(TT_A + ' ' + TT_B, '..5...5...5...5.', 48),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 k8 h8 s8 h8 R4 s8 S8 | [k8 g16 g16 s8 h8 k8 k8 s8 o8]7 k8 s16 s16 s8 Z4 S8 c8 h8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE START — a four-beat fanfare
   ===================================================================================================== */
const start = {
  t16: 6, loop: false,
  // exactly the jingle of the first release, every part (こあ 2026-12-11「イントロジングル：あれ、前からこんなんでしたっけ」)
  P1: '@lead v14 o5 c8 f8 a8 o6 c4 o5 a8 o6 c4 | o6 f2 r2',
  // the one change from the first release (こあ 2026-12-11「イントロジングル、高速アルペジオだけ和音を広げて」): the fast arpeggio spans the wide fa_ voicing
  P2: '@fw_M v10 =53 4. =58 8 =60 2 | @fw_M =53 2 r2',   // one step a tick (fwx_M at two steps was too fast: こあ「早すぎるので元に戻して」)   // two octaves wide (fw_), was fa_M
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
const st1P1 = express(rest(2) + ' L @lead v13 ~2,6 ' + s1melA + s1melA2 + ' @lead12 v8 k12 ' + s1melB + ' k0 @lead v12 ' + s1melC);
const st1 = {
  t16: 6,
  P1: st1P1,
  // A: rolling two-octave arpeggios; B: denser 16ths under the octave lead; C: broader, rising shapes
  P2: accomp(S1_I + ' ' + S1_ALL, sec([[2, ['0123454321012345']], [16, ['0123454321012345', '0123454321012345', '0123454321023454', '0123450123432101']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']], [8, ['0-2-4-5-3-2-1-3-', '0-2-4-5-4-3-2-1-']]]),
    { base: 50, vol: 7, mask: leadMask(st1P1, 6, 34 * 16), scale: D_MAJ, from: 32 }),
  T: '@tbass q8 ' + bassline(S1_I, ['1-1-8-8-1-1-8-a-'], 34) + bassline(S1_A + ' ' + S1_A2, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 34) +
     bassline(S1_B, ['1-1-8-1-5-1-8-1-', '8-5-3-1-8-5-1-a-'], 34) + bassline(S1_C, ['1---8---5---8---', '8---5---3---a---'], 34),
  V1: rest(2) + ' ' + rest(16) + ' @vlead v9 ' + s1melB + ' @vpad ' + guide(S1_C, '1-------1-------', 62, 10),
  V2: rest(2) + ' @vpad ' + guide(S1_A + ' ' + S1_A2, '1-------1---1---', 62, 8) + ' @vpad ' + guide(S1_B, '1---1---1---1---', 58, 7) + ' ' + rest(8),
  S: '@sstab v8 ' + gen(S1_I, '..5...5...5...5.', 48) + gen(S1_A + ' ' + S1_A2, '..5...5...5...5.', 48) + ' @slead v10 ~3,6 ' + s1melB.replace(/o5/g, 'o4').replace(/o4 b8/g, 'o3 b8').replace(/o4 a8/g, 'o3 a8') + ' @sbass v9 ' + gen(S1_C, '1.1.1.1.1.1.1.1.', 40),
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 R4 S8 S8 | L' +
    '[k8 g16 g16 s8 h8 k8 k16 h16 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 |' +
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
const st2P1 = express(rest(2) + ' L @lead v13 ~2,7 ' + s2melA + ' @lead12 v9 k12 ' + s2melB + ' k0 @lead v13 ' + s2melA + ' @leadS v12 ' + s2melC);
const st2 = {
  t16: 6,
  P1: st2P1,
  // the pounding: syncopated wide arps that jump octaves on the off-beats
  P2: accomp(S2_I + ' ' + S2_ALL, sec([[2, ['0.12.34.5.43.21.']], [8, ['0.12.34.5.43.21.', '0.13.24.5.42.31.']], [8, ['0-2-4-1-3-5-4-2-']], [8, ['0.12.34.5.43.21.', '0.13.24.5.42.31.']], [8, ['F--.F--.F-F-F---', 'F--.F--.F---F-F-']]]),
    { base: 50, vol: 7, mask: leadMask(st2P1, 6, 34 * 16), scale: G_MIN, from: 32 }),
  // the bass sits in the second octave and keeps jumping to the octave above so it reads as a bass line (こあ「低い音しか鳴らしてないとベースっぽく聞こえない」)
  T: '@tbass q8 ' + bassline(S2_I, ['1-818-818-818-8-', '8-5-3-1-5-1-a-b-'], 34) + bassline(S2_A + ' ' + S2_B + ' ' + S2_A, ['1-818-818-818-8-', '1-818-818-85a-a-', '1-818-818-818-8-', '8-5-3-1-5-1-a-b-'], 34) + bassline(S2_C, ['1---8---1-8-5-8-', '8---5---3---a---'], 34),
  V1: rest(2) + rest(8) + ' @vlead v10 ' + s2melB.replace(/o5/g, 'o4').replace(/o4 a8/g, 'o3 a8').replace(/o4 b-/g, 'o3 b-') + rest(8) + ' @vpluck v11 ' + s2melC,
  V2: rest(2) + ' @vpad ' + guide(S2_A + ' ' + S2_B + ' ' + S2_A, '1-------1-------', 62, 8) + ' @vpad ' + guide(S2_C, '1---1---1---1---', 62, 9),
  S: '@sbass v10 ' + gen(S2_I, '..8...8...8...8.', 43) + ' @sstab v9 ' + gen(S2_A, '..5...5...5..5..', 48) + ' @slead v11 ~3,6 ' + s2melB.replace(/o5/g, 'o4').replace(/o4 a8/g, 'o3 a8').replace(/o4 b-/g, 'o3 b-') +
     ' @sstab v9 ' + gen(S2_A, '..5...5...5..5..', 48) + ' @sbass v9 ' + gen(S2_C, '1...1...1...1...', 43),
  drums: 'T8 h8 x8 h8 T8 h8 x8 h8 | T8 h8 x8 h8 Z4 S8 S8 | L' +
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
const st3P1 = express(rest(2) + ' L @lead v14 ~3,5 ' + s3melA + s3melA2 + ' @lead v13 ' + s3melB);
const st3 = {
  t16: 5,
  P1: st3P1,
  P2: accomp(S3_I + ' ' + S3_ALL, sec([[2, ['0123454321012345']], [16, ['0123454321012345', '0213243502132435']], [8, ['F---F--.F-F-F---', 'F-F-F--.F---F-F-']]]),
    { base: 52, vol: 6, mask: leadMask(st3P1, 5, 26 * 16), scale: E_MIN, from: 32 }),
  // the bass leads this one (こあ「4面はベースを効かせて」): a hard galloping triangle with octave pops and approach notes,
  // doubled by the VRC6 saw an octave up all the way through, and a deep DPCM kick on every beat
  T: '@tbass q8 ' + bassline(S3_I, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 34) + bassline(S3_A + ' ' + S3_A2, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 34) + bassline(S3_B, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 34),
  V1: '',
  V2: rest(2) + ' @vpad ' + guide(S3_A + ' ' + S3_A2, '1-------1-------', 62, 8) + ' @vlead v10 ' + s3melB.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?8 ?)o4/g, 'o4 $1o4'),
  S: '@sbass v12 ' + bassline(S3_I, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) + bassline(S3_A + ' ' + S3_A2, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) + bassline(S3_B, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46),
  drums: 'T8 s8 T8 s8 T8 s8 T8 s8 | R2 S8 S8 S8 c8 | L' +
    '[T8 h8 s8 h8 T8 k8 s8 h8]3 T8 h8 s8 h8 T8 k16 k16 s8 S8 | [T8 h8 s8 h8 T8 k8 s8 h8]3 T8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[T8 h8 s8 k8 T8 h8 s8 o8]3 T8 h8 s8 k8 T8 s16 s16 S8 S8 | [T8 h8 s8 k8 T8 h8 s8 o8]3 T8 s16 s16 S8 s16 s16 S8 S8 S8 c8 |' +
    '[T8 o8 s8 o8 T8 T8 s8 o8]6 T8 t8 u8 t8 S8 S8 S8 S8 | T16 s16 s16 s16 S16 S16 S16 S16 t8 u8 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE THEME — "Festival Steps" (A minor, 150 bpm). Stage 2, the shrine: a matsuri tune over taiko.
   intro 2 · A 8 · B 8 (softer, pulse 12.5%) · A 8 · C 8 (call and answer, staccato) → A
   ===================================================================================================== */
const A_MIN = [9, 11, 0, 2, 4, 5, 7, 8];
const SH_I = 'Am E';
const SH_A = 'Am G F E Am G Dm|E Am';
const SH_B = 'F G Em Am F G E E';
const SH_C = 'Dm Em F G Dm Em E7 E';
const shA = 'o5 e8 a8 g8 e8 d8 e8 c4 | o5 d8 e16 d16 c8 o4 a8 g4 r8 g8 | o4 a8 o5 c8 d8 e8 g8 e8 d8 c8 | o5 d4. c8 o4 b4 g+4 |' +
  'o5 e8 a8 o6 c8 o5 a8 g8 e8 d8 e8 | o5 g4 e8 d8 e4 r8 d8 | o5 f8 e8 d8 f8 e8 d8 c8 o4 b8 | o4 a2 r4 o5 c8 d8 |';
const shB = 'o5 c4. d8 e4 g4 | o5 d4. e8 d4 o4 b4 | o5 c4 o4 b8 g8 b4 o5 e4 | o5 a2 r4 g8 a8 |' +
  'o6 c4. o5 a8 g4 a8 o6 c8 | o6 d4. c8 o5 b4 g4 | o5 g+8 b8 o6 d8 e8 d8 c8 o5 b8 g+8 | o5 e2 r4 r8 e8 |';
const shC = 'o5 d8 r8 d8 f8 a8 r8 f8 d8 | o5 e8 r8 e8 g8 b8 r8 g8 e8 | o5 f8 a8 o6 c8 o5 a8 g8 f8 e8 d8 | o5 g2 r2 |' +
  'o5 a8 r8 a8 g8 f8 r8 e8 d8 | o5 b8 r8 b8 a8 g8 r8 e8 g8 | o5 g+8 b8 o6 d8 e8 o5 b8 g+8 e8 d8 | o5 e4 r4 r2 |';
const SH_ALL = SH_A + ' ' + SH_B + ' ' + SH_A + ' ' + SH_C;
const shP1 = express(rest(2) + ' L @lead v13 ~2,6 ' + shA + ' @lead12 v9 k12 ' + shB + ' k0 @lead v13 ' + shA + ' @leadS v12 ' + shC);
const shrine = {
  t16: 6,
  P1: shP1,
  // A: rolling 8ths over two octaves; B: the fast-arp chord as a bed under the soft tune; C: taiko-like dotted hits
  P2: accomp(SH_I + ' ' + SH_ALL, sec([[2, ['0-1-2-3-4-3-2-1-']], [8, ['0-1-2-3-4-3-2-1-', '0-2-1-3-2-4-3-5-']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']], [8, ['0-1-2-3-4-3-2-1-', '0-2-1-3-2-4-3-5-']], [8, ['0..1..2.3..4..5.', '5..4..3.2..1..0.']]]),
    { base: 52, vol: 7, mask: leadMask(shP1, 6, 34 * 16), scale: A_MIN, from: 32 }),
  T: '@tbass q8 ' + bassline(SH_I, ['1-8-5-8-1-8-5-a-'], 34) + bassline(SH_A, ['1-8-5-8-1-8-5-8-', '1-8-5-8-3-1-5-a-'], 34) + bassline(SH_B, ['1---5---8---5---', '1-5-8-5-3-5-1-a-'], 34) +
     bassline(SH_A, ['1-8-5-8-1-8-5-8-', '1-8-5-8-3-1-5-a-'], 34) + bassline(SH_C, ['1.1.8.1.1.1.8.a.', '1.1.8.1.5.3.1.a.'], 34),
  V1: '',
  V2: rest(2) + ' @vpad ' + guide(SH_A, '1-------1-------', 62, 8) + ' @vlead v9 ' + shB.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?[0-9.]* ?)o4/g, 'o4 $1o4') +
      ' @vpad ' + guide(SH_A, '1-------1-------', 62, 8) + ' @vpluck v10 ' + gen(SH_C, '..3...5...3..5..', 64),
  S: '@sstab v9 ' + gen(SH_I + ' ' + SH_A, '..5...5...5...5.', 48) + ' @sbass v9 ' + gen(SH_B, '1...5...1...5...', 40) + ' @sstab v9 ' + gen(SH_A, '..5...5...5...5.', 48) + ' @sstab v11 ' + gen(SH_C, '1..1..1.1..1..1.', 45),
  drums: 'T8 h8 T8 h8 T8 T8 x8 h8 | T8 T8 x8 T8 R4 S8 S8 | L' +
    '[T8 h16 h16 x8 h8 T16 T16 h8 x8 o8]7 T8 h8 x8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k16 h16 s8 h8]7 k8 h8 s8 h8 R4 S8 c8 |' +
    '[T8 h16 h16 x8 h8 T16 T16 h8 x8 o8]7 T8 h8 x8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[T8 r16 T16 x8 T8 r8 T8 x8 T8]6 T8 T8 S8 T8 T8 S8 t8 u8 | T16 T16 T16 T16 u8 u16 u16 Z4 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE THEME — "The Mochi King's Palace" (C minor, 150 bpm). Stage 5: harmonic minor, a diminished turn,
   a walking chromatic bass and an eerie staccato bridge.   intro 2 · A 8 · B 8 · A 8 · C 8 → A
   ===================================================================================================== */
const C_HMIN = [0, 2, 3, 5, 7, 8, 11];
const PL_I = 'Cm G';
const PL_A = 'Cm Ab Fm G Cm Ab Bdim|G Cm';
const PL_B = 'Ab Bb Gm Cm Ab Bb G G';
const PL_C = 'Fm Fm Cm Cm Db Db G G';
const plA = 'o5 c8 e-8 g8 o6 c8 o5 b4 g4 | o5 a-4. g8 f8 e-8 c4 | o5 f8 a-8 o6 c8 o5 a-8 g8 f8 e-8 d8 | o5 d4 o4 b4 g2 |' +
  'o5 c8 e-8 g8 o6 c8 e-4 d8 c8 | o6 c4. o5 a-8 f4 a-4 | o5 g8 f8 e-8 d8 f8 e-8 d8 o4 b8 | o5 c2 r4 o4 g8 b8 |';
const plB = 'o5 e-4 a-4 o6 c4. o5 b-8 | o5 b-4 f4 d4. e-8 | o5 f4 g4 b-4. o6 c8 | o6 c2. r4 |' +
  'o6 e-4 d8 c8 o5 b-4 a-4 | o5 b-4 a-8 g8 f4 d4 | o5 g8 b8 o6 d8 f8 e-8 d8 c8 o5 b8 | o5 b2 r4 o4 g4 |';
const plC = 'o5 f8 r8 a-8 r8 o6 c8 r8 o5 b8 r8 | o6 c8 o5 a-8 f8 a-8 g4 r4 | o5 e-8 r8 g8 r8 o6 c8 r8 o5 b8 r8 | o6 c8 o5 g8 e-8 g8 f+4 r4 |' +
  'o5 f8 r8 a-8 r8 o6 d-8 r8 c8 r8 | o6 d-8 c8 o5 a-8 f8 a-8 o6 c8 d-8 f8 | o6 g4 f8 e-8 d8 c8 o5 b8 a-8 | o5 g4 b4 o6 d4 f4 |';
const PL_ALL = PL_A + ' ' + PL_B + ' ' + PL_A + ' ' + PL_C;
const plP1 = express(rest(2) + ' L @lead v13 ~3,6 ' + plA + ' @lead v14 ' + plB + ' @lead v13 ' + plA + ' @leadS v12 ' + plC);
const palace = {
  t16: 6,
  P1: plP1,
  P2: accomp(PL_I + ' ' + PL_ALL, sec([[2, ['0-2-1-3-2-4-3-5-']], [8, ['0-2-1-3-2-4-3-5-', '0123454321012345']], [8, ['F---F--.F-F-F---', 'F-F-F--.F---F-F-']], [8, ['0-2-1-3-2-4-3-5-', '0123454321012345']], [8, ['0..0..0.5..5..5.', '0..0..0.5.4.3.2.']]]),
    { base: 48, vol: 7, mask: leadMask(plP1, 6, 34 * 16), scale: C_HMIN, from: 32 }),
  T: '@tbass q8 ' + bassline(PL_I, ['1-1-8-1-1-1-8-a-'], 34) + bassline(PL_A, ['1-1-8-1-1-1-8-a-', '8-5-3-1-5-1-a-b-'], 34) + bassline(PL_B, ['1-8-1-8-5-8-1-a-', '8-5-3-1-8-5-1-a-'], 34) +
     bassline(PL_A, ['1-1-8-1-1-1-8-a-', '8-5-3-1-5-1-a-b-'], 34) + bassline(PL_C, ['1.1.1.1.8.8.8.8.', '8.8.5.5.3.3.1.a.'], 34),
  V1: '',
  V2: rest(2) + ' @vpad ' + guide(PL_A, '1-------1-------', 60, 8) + ' @vlead v10 ' + plB.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?[0-9.]* ?)o4/g, 'o4 $1o4') +
      ' @vpad ' + guide(PL_A, '1-------1-------', 60, 8) + ' @vpad ' + guide(PL_C, '1---1---1---1---', 62, 9),
  S: '@sbass v11 ' + bassline(PL_I + ' ' + PL_A, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) + ' @slead v9 ~3,6 ' + plB.replace(/o6/g, 'o4X').replace(/o5/g, 'o3').replace(/o4X/g, 'o4').replace(/o4 g4 \|$/, 'o3 g4 |') +
     ' @sbass v11 ' + bassline(PL_A, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) + ' @sstab v10 ' + gen(PL_C, '1...1...1..1.1..', 46),
  drums: 'T8 s8 T8 s8 T8 s8 T8 s8 | Z2 S8 S8 S8 c8 | L' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]3 k8 h8 s8 h8 k8 k16 k16 s8 S8 | [k8 h8 s8 h8 k8 k8 s8 o8]3 k8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[k8 g16 g16 s8 h8 k16 k16 h8 s8 o8]7 k8 h8 s8 h8 R4 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]3 k8 h8 s8 h8 k8 k16 k16 s8 S8 | [k8 h8 s8 h8 k8 k8 s8 o8]3 k8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[T8 r8 x8 r8 T8 T8 x8 r8]6 T8 t8 u8 t8 S8 S8 S8 S8 | T16 s16 s16 s16 S16 S16 S16 S16 Z4 c4',
  echo: [['V1', 'P1', 10, 6, 0, 'vecho']],
};

/* =====================================================================================================
   OPENING — the palace theme once through for the opening's four panels, closing with them instead of looping
   (こあ2 2026-12-19「OP曲をOP中に終わるような感じの構成に」). Each panel is one 4-bar phrase, 384 frames (game.js OP_T):
     bite  bars 1-4   A's first half, tiptoeing: the staccato lead, rim and low toms, the bass and saw plucked
     king  bars 5-8   A's second half at full voice: a crash and the drums come in as the hall flashes red
     deal  bars 9-12  B's first half (Ab Bb Gm Cm), the saw doubling the tune: it lands on C minor
     sign  bars 13-16 B's second half turned to close: Ab Bb, the G run up (a fill under it), and C minor on the
                      last bar's downbeat with a crash; the lead jumps up the chord to the high C and everything is
                      gone by frame ~1517, before the panel turns (1536) and the stage's start jingle comes in.
   The ending's throne (and the last stage) keep 'palace' on its loop.
   ===================================================================================================== */
const opBar = plA.split('|').concat(plB.split('|')).map(b => b.trim()).filter(Boolean).map(b => b + ' |');   // the 16 bars of A and B
const opA1 = opBar.slice(0, 4).join(' '), opA2 = opBar.slice(4, 8).join(' '), opB1 = opBar.slice(8, 12).join(' '), opB2 = opBar.slice(12, 15).join(' ');
const OP_C1 = 'Cm Ab Fm G', OP_C2 = 'Cm Ab Bdim|G Cm', OP_C3 = 'Ab Bb Gm Cm', OP_C4 = 'Ab Bb G';   // bar 16 (C minor) is written out by hand
const OP15 = [OP_C1, OP_C2, OP_C3, OP_C4].join(' ');
const opP1 = express('@leadS v12 ~3,6 ' + opA1 + ' @lead v14 ' + opA2 + ' @lead v14 ' + opB1 + ' @lead v14 ' + opB2) +
  ' @leadG v14 o6 c8 @lead o5 g16 o6 c16 e-16 g16 @leadD o7 c4. r4';
const opening = {
  t16: 6, loop: false,
  P1: opP1,
  P2: accomp(OP15, sec([[4, ['0..0..0.5..5..5.', '0..0..0.5.4.3.2.']], [4, ['0-2-1-3-2-4-3-5-', '0123454321012345']], [4, ['F---F--.F-F-F---', 'F-F-F--.F---F-F-']], [3, ['0-2-1-3-2-4-3-5-', '0123454321012345', '0123454321012345']]]),
    { base: 48, vol: 7, mask: leadMask(opP1, 6, 15 * 16), scale: C_HMIN }) + ' @fa_m v10 =60 2. r4',
  T: '@tbass q8 ' + bassline(OP15, sec([[4, ['1.1.1.1.8.8.8.8.', '8.8.5.5.3.3.1.a.']], [4, ['1-1-8-1-1-1-8-a-', '8-5-3-1-5-1-a-b-']], [4, ['1-8-1-8-5-8-1-a-', '8-5-3-1-8-5-1-a-']], [3, ['1-8-1-8-5-8-1-a-', '8-5-3-1-8-5-1-a-', '1-1-8-8-5-5-3-a-']]]), 34) +
     ' =36 2. r4',
  V1: '',
  V2: '@vpad ' + guide(OP_C1 + ' ' + OP_C2, '1-------1-------', 60, 8) + ' @vlead v10 ' + opB1.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?[0-9.]* ?)o4/g, 'o4 $1o4') +
      ' @vpad ' + guide(OP_C4, '1-------1-------', 60, 8) + ' @vpad v9 =63 2. r4',
  S: '@sstab v10 ' + gen(OP_C1, '1...1...1..1.1..', 46) + ' @sbass v11 ' + bassline(OP_C2, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) +
     ' @slead v9 ~3,6 ' + opB1.replace(/o6/g, 'o4X').replace(/o5/g, 'o3').replace(/o4X/g, 'o4') + ' @sbass v11 ' + bassline(OP_C4, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 46) + ' @sstab v11 =48 4 r4 r2',
  drums: '[T8 r8 x8 r8 T8 T8 x8 r8]3 T8 t8 u8 t8 s16 s16 S16 S16 S8 S8 |' +
    'k+c8 h8 s8 h8 k8 k8 s8 h8 | [k8 h8 s8 h8 k8 k8 s8 o8]2 k8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[k8 g16 g16 s8 h8 k16 k16 h8 s8 o8]3 k8 h8 s8 h8 R4 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]2 k8 h8 s8 h8 s16 s16 S16 S16 S16 S16 S8 | k+c4 r4 r2',
  echo: [['V1', 'P1', 10, 6, 0, 'vecho']],
};

/* =====================================================================================================
   BONUS STAGE — "Moon Bridge" (A major, 180 bpm). A short, bright loop for the 35 seconds.   intro 1 · A 8 · B 8 → A
   ===================================================================================================== */
const A_MAJ = [9, 11, 1, 2, 4, 6, 8];
const BN_A = 'A F#m D E A F#m D|E A';
const BN_B = 'D E C#m F#m D E Bm|E E';
const bnA = 'o5 c+8 e8 a8 e8 c+8 e8 a8 b8 | o6 c+4 o5 a8 f+8 a4 r8 e8 | o5 f+8 a8 o6 d8 o5 a8 f+8 a8 o6 d8 e8 | o6 e4 d8 c+8 o5 b4 r8 b8 |' +
  'o5 c+8 e8 a8 e8 c+8 e8 a8 o6 c+8 | o6 e4 c+8 o5 a8 f+4 r8 a8 | o5 b8 a8 f+8 d8 e8 f+8 g+8 b8 | o5 a4 e4 c+4 r4 |';
const bnB = 'o5 f+4. a8 o6 d4 c+8 o5 b8 | o5 g+4. b8 o6 e4 d8 c+8 | o6 c+8 o5 b8 g+8 e8 g+8 b8 o6 c+8 e8 | o6 f+2 e4 c+4 |' +
  'o6 d8 c+8 o5 b8 a8 b8 o6 c+8 d8 f+8 | o6 e4. d8 c+4 o5 b4 | o5 a8 b8 o6 c+8 d8 e8 f+8 g+8 a8 | o6 b4 g+4 e4 r4 |';
const bnP1 = express(rest(1) + ' L @lead v13 ~2,5 ' + bnA + ' @lead v14 ' + bnB);
const bonus = {
  t16: 5,
  P1: bnP1,
  P2: accomp('E ' + BN_A + ' ' + BN_B, sec([[1, ['0-2-4-5-4-2-0-2-']], [8, ['0123454321012345', '0213243502132435']], [8, ['F-F-F--.F-F-F-F-', 'F---F-F-F-F-F---']]]),
    { base: 52, vol: 7, mask: leadMask(bnP1, 5, 17 * 16), scale: A_MAJ, from: 16 }),
  T: '@tbass q8 ' + bassline('E', ['1-1-8-8-1-1-8-a-'], 34) + bassline(BN_A + ' ' + BN_B, ['1-8-1-8-1-8-1-8-', '1-8-5-8-3-8-1-a-'], 34),
  V1: '',
  V2: rest(1) + ' @vpad ' + guide(BN_A, '1-------1-------', 62, 8) + ' @vlead v10 ' + bnB.replace(/o6/g, 'o5').replace(/o5 ([a-g])/g, 'o4 $1').replace(/o4 ([a-g][+-]?[0-9.]* ?)o4/g, 'o4 $1o4'),
  S: '@sstab v9 ' + gen('E ' + BN_A + ' ' + BN_B, '..5...5...5...5.', 48),
  drums: 'k8 h8 s8 h8 R4 S8 c8 | L' +
    '[k8 h16 h16 s8 h16 h16 k8 k8 s8 o8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 g16 g16 s8 g16 g16 k16 k16 h8 s8 o8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* =====================================================================================================
   jingles
   ===================================================================================================== */
// STAGE CLEAR — four bars, written out with care (こあ「クリアジングルももっと丁寧に」): a quick run up into the motif,
// I → IV·V → ii7·V7 → I with the tune's thirds below on the VRC6, a walking triangle bass that drops from the high
// octave to the low one, wide fast-arp chords as the bed, a riser into the last bar and a long held tonic that sweeps its duty
const clear = {
  t16: 6, loop: false,
  // 2 bars (こあ 2026-12-11「クリアジングル：いい感じだけど少し長い」: the 4-bar 6.4 s version cut to its run-up and cadence, 3.2 s)
  P1: '@leadG v14 o5 c16 @lead f16 a16 o6 c16 f8 e8 @leadD f4 @lead c8 o5 a8 | o5 b-8 o6 d8 c8 e8 @leadD f4 r4',
  V1: '@vlead v10 o4 a16 o5 c16 f16 a16 a8 g8 a4 f8 c8 | o5 g8 b-8 a8 o6 c8 o5 a4 r4',
  // the last chord is a plain F (こあ「clearの最後の部分ちょっと不協和」: the maj7's E rubbed against the tune's held F)
  P2: '@fw_add9 v9 =53 1 | @fw_M =58 4 @fw_7 =60 4 @fw_M v10 =53 4 r4',   // two octaves wide (fw_), was fa_
  T: '@tbass q7 o2 f8 o3 f8 c8 o2 a8 f8 a8 o3 c8 e8 | o2 a+8 o3 a+8 o2 c8 o3 c8 o2 f8 o3 f8 r4',
  V2: '@vpad v8 o4 c1 | o4 d4 e4 f4 r4',
  S: '@sstab v9 o3 c8 r8 c8 r8 c8 r8 c8 r8 | o3 d8 r8 e8 r8 @slead v9 o3 f4 r4',
  drums: 'k8 h8 s8 h8 k8 k8 s8 h8 | k8 h8 s16 s16 s16 s16 c4 r4',
};
const miss = {
  t16: 6, loop: false,
  // the falling line sags in pitch on its last note (leadF) over a diminished shiver
  P1: '@leadG v13 o5 c8 @lead o4 b8 a+8 a8 @leadF g+4. r8 | @leadD o4 g4 r4 r2',
  P2: '@fa_dim v8 =56 4. r8 r2 | r1',
  T: '@tbass o3 c8 o2 b8 a+8 a8 g+4. r8 | o2 g4 r4 r2',
  V1: '@vlead v10 o4 e8 d+8 d8 c+8 c4. r8 | o3 b4 r4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
// 2 bars = 256 frames: it ends before the GAME OVER screen moves on at 300 (こあ「ゲームオーバー曲が長すぎて切れてる」、was 4 bars)
const overP1 = express('@lead v12 ~3,4 o5 e4 d8 c8 o4 b4 g+4 | o4 a1');
const over = {
  t16: 8, loop: false,
  P1: overP1,
  P2: '@ar_m v9 =57 2 @ar_M =52 2 | @fa_m v8 =57 1',
  T: '@tbass q7 o2 a2 e2 | o2 a1',
  V1: '',
  V2: '@vpad v9 o4 c2 o3 b2 | o4 e1',
  S: '@slead v7 o3 a2 g+2 | o3 a1',
  drums: 'T4 r4 T8 T8 T8 T8 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// name entry — calm, Bb major, 112 bpm
const EN = 'Bbmaj7 Gm7 Ebmaj7 F Bbmaj7 Gm7 Cm7 F';
const enP1 = 'L @lead12 v10 ~3,4 o5 d4. c8 o4 b-4 a4 | o4 g4 b-8 o5 d8 f2 | o5 e-4. d8 c4 o4 b-4 | o5 c2. r4 | o5 d4. c8 o4 b-4 o5 d4 | o5 f4 g8 f8 d2 | o5 e-4 d8 c8 o4 b-4 g4 | o4 a2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 7, mask: leadMask(enP1, 8, 128), scale: [10, 0, 2, 3, 5, 7, 9], lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 34),
  V1: '',
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// all five stages cleared
const ALLC = 'F Dm Bb C F Dm Bb|C F';
const acP1 = express('@lead v14 ~3,5 o4 a8 o5 c8 d8 f8 g4 f8 d8 | o5 a4 g8 f8 d4 r8 c8 | o5 d8 f8 g8 a8 g8 f8 d8 f8 | o5 g4. a8 g4 r4 | o4 a8 o5 c8 d8 f8 g4 a8 o6 c8 | o6 d4 c8 o5 a8 g4 f8 g8 | o5 a8. g16 f8 d8 c8. d16 f8 g8 | o5 f1');
const allclear = {
  t16: 7, loop: false,
  P1: acP1,
  P2: accomp(ALLC, ['0123432101234543', '0213243502132435'], { base: 50, vol: 8, mask: leadMask(acP1, 7, 128), scale: F_MAJ }),
  T: '@tbass q8 ' + bassline(ALLC, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 34),
  V2: '@vpad ' + guide(ALLC, '1-------1-------', 62, 9),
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
// the scenes between stages (screens.js; game.js betweenSfx). Added after the dango so the ports' SFX_* numbers stay put
// (megadrive/mochi/src/snd.h and neogeo/mochi/src/snd.h list them in this order, famicom/mochi/tools/build-music.js by name)
Object.assign(SFX, {
  stamp: { A: '@sthump =52 32', B: 'r1 @sthump v14 =40 32', N: '@scrash #8 1 @srumble #11 30', pri: 4 },   // a seal: PAID, the King's seal, END, the paw
  slam: { A: '@sthump =47 34', N: '@scrash #9 2 @srumble #12 32', pri: 5 },          // GAME OVER slammed on the scene (B left free: the King's HA goes on over it)
  paid: { B: '@sthump =50 22', N: '@scrash #8 1 @srumble v13 #11 9', A: 'r2 @scoin =84 3 =88 3 =91 3 =96 16', pri: 4 },   // CONTINUE YES: PAID!
  bead: { A: '@sclack v9 =93 2', N: '@sthud v5 #1 2', pri: 0 },                 // the soroban counting the bonus off
  brush: { N: '@sswish #0 10', pri: 4 },                                     // the brush stroke through the stage's name (over the seal's tail)
  scroll: { N: '@srustle #2 16', pri: 1 },                                   // a scroll unrolled / rolled up
  flick: { A: '@sbeep v6 =96 2', N: '@sswish v10 #1 8', pri: 1 },            // CONTINUE: a bill flicked at her each second
  flutter: { N: '@sthud #11 2 @srustle v8 #3 5', pri: 0 },                    // the avalanche of bills
  burn: { N: '@scrackle #3 24', pri: 4 },                                    // YES: the bills burn (over PAID!'s tail)
  laugh: { B: '@sha =60 10', pri: 2 },                                     // the Mochi King: HA! (one voice: B, which GAME OVER's seal leaves free)
  whoosh: { N: '@sgust v9 #3 16', pri: 1 },                                  // Kurobane swooping in / off
  launch: { A: '@swhis v9 =72 16', pri: 0 },                                 // a firework going up
  boom: { B: '@sslam v10 =50 10', N: '@scrash #13 3 @scrackle v9 #2 20', pri: 1 },   // and bursting
});

window.MochiMusic = { insts: I, songs: { title, start, st1, st2, st3, shrine, palace, opening, bonus, clear, miss, over, entry, allclear }, sfx: SFX };
})();
