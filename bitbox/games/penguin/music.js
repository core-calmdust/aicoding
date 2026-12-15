/* PENGUIN SLIDER — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-penguin-spec.md §7.
   A race down an ice canyon with an avalanche behind: big, bright adventure tunes on brass and strings over a driving
   beat. The title is the theme in D; each course has its own tune and key — a sunny morning run in G on the summit, bells
   and echoes in the crystal cavern (E minor), a broad night gallop under the aurora (B minor), the blizzard pass in D minor
   at full tilt, and the glacier falls in A major, the theme's last and biggest climb, to the sea. The ending brings the
   title back on horns in the bay at sunset.
   The instruments and arranging helpers are the ones BROOM EXPRESS shares (copied below; keep them in step when one is
   fixed). Every song's channels add up to the same length (node tools/bitbox-music-check.js penguin). The title and the
   five course tunes are full arrangements built by piece() (intro, A, B, A with harmony, bridge). */
(function () {
'use strict';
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
// film-score voices (2026-12-12 rewrite): horn (soft swell, 50% duty), trumpet (brighter attack), muted trumpet,
// string spiccato / pizzicato / legato, VRC6 horn and sustained strings, a short VRC6 spiccato, saw low brass
ins('horn', Object.assign(sus([5, 8, 10, 11, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 3, 2, 1, 0]), { duty: [2] }));
ins('tpt', Object.assign(sus([10, 13, 14, 13, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]), { duty: [1, 1, 2, 2, 1], dutyLoop: 4 }));
ins('mute', Object.assign(sus([11, 12, 11, 10, 9, 9, 8, 8, 8, 7], [4, 2, 1, 0]), { duty: [0, 1, 0], dutyLoop: 2 }));
ins('str', { vol: [10, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1] });
ins('pizz', { vol: [12, 9, 6, 4, 3, 2, 1, 0], duty: [2, 1] });
ins('legato', Object.assign(sus([4, 6, 8, 9, 9, 9, 8, 8, 8, 7], [4, 3, 2, 1, 0]), { duty: [1] }));
ins('vhorn', Object.assign(sus([3, 5, 7, 8, 9, 10, 10, 10, 9, 9, 9, 9, 8], [5, 3, 2, 1, 0]), { duty: [6] }));
ins('vstr', Object.assign(sus([1, 2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 8, 8, 7], [6, 5, 4, 3, 2, 1, 0]), { duty: [4] }));
ins('vstac', { vol: [9, 7, 5, 4, 3, 2, 1, 0], duty: [3] });
ins('sbrass', Object.assign(sus([3, 5, 7, 9, 10, 11, 12, 12, 11, 11, 11, 11, 10, 10, 10], [6, 4, 2, 1, 0])));
ins('sbrassS', { vol: [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });   // low brass stab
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
   The score of PENGUIN SLIDER
   ===================================================================================================== */
const acc = (ch, b, p) => '@acc v8 ' + gen(ch, p || '1.5.8.5.1.5.8.5.', b || 55);
const pad = (ch, b) => '@vstr v6 ' + gen(ch, '3---------------', b || 62);
const chop = (ch, b, p) => '@vstac v6 ' + gen(ch, p || '..3.5...3.5...3.', b || 64);
const lead = (s, inst, v) => 'L @' + (inst || 'lead') + ' v' + (v || 13) + ' ' + (inst ? s : express('@lead ' + s));
/* ---------------- the full arrangement (こあ 2026-12-15「音楽は究極の打ち込みを」) ----------------
   Every course tune is a whole piece: an intro that sets the groove, then (looped) the A tune, the B tune, the A tune
   again with a harmony under it, and a bridge in new chords that turns back to the top. Per section:
     P1  the tune (express(): scoops, duty sweeps), V1 its echo (a dotted 8th behind, quieter, on a VRC6 pulse),
     P2  the written-out accompaniment (wide voicings; counter-lines where the tune rests) or fast two-octave chords,
     T   the bass with octave leaps and approach notes, V2 a pad, a chord chop, or the harmony a third/sixth under the tune,
     S   the saw: low brass stabs and swells, N/D the drums (a groove per section, a fill into the next, a crash on it). */
// the harmony under a tune: chord tones the nearest below (at least a minor third), passing notes a scale third below
function harmony(src, chart, t16, scale, inst, vol) {
  const r = Chip_.compileLine(src, { t16, macros: {}, instIdx: () => 0 }), TL = timeline(chart);
  const inScale = p => scale.includes(((p % 12) + 12) % 12), down = p => { do p--; while (!inScale(p)); return p; };
  let out = ` @${inst} v${vol}`, pos = 0;
  for (const e of r.ev) {
    const a = Math.round(e.t / t16), n = Math.round(e.d / t16); if (a >= TL.length) break;
    if (a > pos) out += ` r${lenTok(a - pos)}`;
    const ch = TL[a], root = ch.pc, pcs = ch.iv.map(x => (root + x) % 12), pc = ((e.p % 12) + 12) % 12;
    let h = null;
    if (pcs.includes(pc)) for (let p = e.p - 3; p >= e.p - 9; p--) if (pcs.includes(((p % 12) + 12) % 12)) { h = p; break; }
    if (h == null) h = down(down(e.p));
    out += ` =${h} ${lenTok(n)}`; pos = a + n;
  }
  if (pos < TL.length) out += ` r${lenTok(TL.length - pos)}`;
  return out;
}
const nbar = ch => ch.trim().split(/\s+/).length;
// one district piece from its sections (see above). o = { t16, scale, ab (accompaniment base), bb (bass base), loop (the
// section the loop returns to), secs: [{ ch, m (tune MML or null), acc: [16-step patterns], bass, v2: 'pad'|'chop'|'harm'|'arp',
// saw: pattern | null, sawI, d0 (first bar of drums), dr (groove bar), fill (last bar), lead (instrument for the whole section) }] }
function piece(o) {
  const out = { t16: o.t16, P1: '', P2: '', T: '', V2: '', S: '', drums: '', echo: [['V1', 'P1', 3 * o.t16, 5, 0, o.echoI || 'vecho']] };
  o.secs.forEach((s, k) => {
    const L = k === o.loop ? ' L ' : ' ', nb = nbar(s.ch);
    const tune = s.m ? (s.lead ? `@${s.lead} v13 ${s.m}` : '@lead v13 ' + express('@lead ' + s.m)) : rest(nb);
    out.P1 += L + tune;
    const mask = s.m ? leadMask(tune, o.t16, nb * 16) : new Uint8Array(nb * 16);
    out.P2 += L + accomp(s.ch, s.acc, { base: o.ab || 55, vol: s.accV || 8, mask, scale: o.scale, faBase: o.fb || 57, faLift: 0 });
    out.T += L + '@tbass ' + bassline(s.ch, s.bass, o.bb || 28);
    out.V2 += L + (s.v2 === 'harm' && s.m ? harmony(tune, s.ch, o.t16, o.scale, s.hI || 'vhorn', 8)
      : s.v2 === 'chop' ? '@vstac v7 ' + gen(s.ch, s.chop || '..3.5...3.5...3.', o.cb || 64)
      : s.v2 === 'arp' ? '@vpluck v7 ' + gen(s.ch, s.arp || '8.5.3.5.8.5.3.5.', o.cb || 64)
      : '@vstr v6 ' + gen(s.ch, '3---------------', o.pb || 60));
    out.S += L + (s.saw ? `@${s.sawI || 'sbrassS'} v${s.sawV || 9} ` + gen(s.ch, s.saw, 40) : rest(nb));
    out.drums += L + (s.d0 ? s.d0 + ' ' : '') + (nb - (s.d0 ? 1 : 0) - 1 > 0 ? `[${s.dr}]${nb - (s.d0 ? 1 : 0) - 1} ` : '') + s.fill;
  });
  if (!out.S.replace(/[\sLr1]/g, '')) delete out.S;
  return out;
}

ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('sshot', { vol: [12, 9, 6, 3, 0], duty: [1], pit: [0, -12, -24] });
ins('sgat', { vol: [10, 6, 2, 0], duty: [2] });
ins('sboing', { vol: [13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-20, -10, 0, 8, 14, 18, 20, 21, 22], duty: [2] });
ins('swhistle', Object.assign(sus([6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 0]), { duty: [1], arp: [0, 4, 0, 4], arpLoop: 0 }));
ins('sboost', { vol: [6, 9, 12, 14, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [3], pitLoop: 0, duty: [2, 1] });
ins('srev', { vol: [9, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [2], pitLoop: 0, duty: [3] });
ins('sring', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 19], arpLoop: 0, duty: [1] });
ins('sstamp', { vol: [15, 13, 10, 7, 4, 2, 0], arp: [0, 3, 6] });
ins('stype', { vol: [6, 3, 0], duty: [2] });

/* ---------------- scales ---------------- */
const SC_D = [2, 4, 6, 7, 9, 11, 1], SC_G = [7, 9, 11, 0, 2, 4, 6], SC_Em = [4, 6, 7, 9, 11, 0, 2], SC_Bm = [11, 1, 2, 4, 6, 7, 9], SC_Dm = [2, 4, 5, 7, 9, 10, 1], SC_A = [9, 11, 1, 2, 4, 6, 8];
const FILL1 = 'k8 s16 s16 s8 s16 s16 S16 S16 S16 S16 R4', FILL2 = 'k8 h8 s8 h8 S16 S16 S16 S16 S8 S8', FILLT = 'T8 T8 u16 u16 t16 t16 u8 t8 S16 S16 S8';
const DRIVE = 'k8 h16 h16 s8 h16 h16 k16 k16 h16 h16 s8 h8', DRIVE2 = 'k8 h16 h16 s8 h8 k8 k8 s8 h16 h16';

// the title: "Slide for the Sea" — D major, the theme (it comes back as the ending and inside the last course)
const TA = 'D A Bm G D A G A', TB = 'Bm G D A Bm G Em A';
const tmA = 'o5 a4 o6 d4 f+4. e8 | o6 d8 c+8 o5 b8 a8 b4 a4 | o5 f+4 b4 o6 d4. c+8 | o5 b8 a8 g8 f+8 g2 | ' +
  'o5 a4 o6 d4 f+4. g8 | o6 a8 g8 f+8 e8 c+4 e4 | o6 d8 c+8 o5 b8 o6 d8 c+4 o5 b4 | ';
const tmB = 'o6 f+4. e8 d4 c+4 | o5 b4. a8 g4 b4 | o6 a4. g8 f+4 d4 | o6 e2. r4 | ' +
  'o6 f+4. g8 a4 f+4 | o6 g4. f+8 e4 d4 | o6 e8 f+8 g8 e8 c+4 o5 b4 | o5 a4 b4 o6 c+4 e4';
const title = piece({
  t16: 6, scale: SC_D, ab: 52, loop: 0,
  secs: [
    { ch: TA, m: tmA + 'o5 a2. r4', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.8.1.8.1.8.5.8.', v2: 'pad', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+k8 h8 s8 h8 k8 k8 s8 h8', dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: FILL2 },
    { ch: TB, m: tmB, acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'harm', hI: 'vhorn', saw: '1.....1.....1...',
      d0: 'c+' + DRIVE, dr: DRIVE, fill: FILL1 },
  ],
});
// the story: the theme on a music box, a little slower, under falling snow
const story = {
  t16: 8,
  P1: 'L @bell v12 ' + tmA + 'o5 a2. r4',
  P2: 'L @pluck v7 ' + gen(TA, '1...5...8...5...', 52),
  T: 'L @tbass ' + bassline(TA, '1.......5.......', 28),
  V2: 'L ' + pad(TA, 60),
};
// the mode select: the trail signs at the top, a light skipping tune
const SLC = 'G C G D G C Am D';
const select = {
  t16: 7,
  P1: 'L @pluck v10 ' + gen(SLC, '1.3.5.8.5.3.1...', 64),
  P2: 'L @bell v8 o6 b2 r2 | o6 g2 r2 | o6 b2 r2 | o6 a2 r2 | o6 d2 r2 | o6 e2 r2 | o6 c2 r2 | o6 f+2 r2',
  T: 'L @tbass ' + bassline(SLC, '1.......5.......', 28),
  V2: 'L ' + pad(SLC, 60),
  drums: 'L [x8 h8 x8 h8 x8 h8 x8 h8]8',
};

// COURSE 1 "Snowcap Summit" — G major, a sunny morning run: bouncing tune, brass stabs, the bridge turns to A minor
const S_A = 'o5 g8 b8 o6 d8 g8 f+4 d4 | o6 e8 f+8 g8 e8 d4 o5 b4 | o5 b8 o6 c8 d8 e8 g4 e4 | o6 c4 o5 b8 a8 g4 e4 | ' +
  'o5 g8 b8 o6 d8 g8 a4 g4 | o6 f+8 e8 d8 c8 o5 b4 a4 | o5 g8 a8 b8 o6 c8 e4 d4 | ';
const st0 = piece({
  t16: 5, scale: SC_G, ab: 55, loop: 1,
  secs: [
    { ch: 'G C G D', m: 'r1 | r1 | r1 | r2 o5 d8 g8 a8 b8', acc: ['F-------F-------'], bass: '1.8.1.8.1.8.1.8.', v2: 'pad', saw: '1.......1.......',
      d0: 'k8 h8 h8 h8 k8 h8 h8 h8', dr: 'k8 h8 s8 h8 k8 h8 s8 h8', fill: FILL1 },
    { ch: 'G D Em C G D C D', m: S_A + 'o6 d2 o5 a4 r4', acc: ['1.5.8.5.1.5.8.5.', '1.5.8.5.3.5.8.5.'], bass: '1..5..1.1..5..8.', v2: 'pad',
      d0: 'c+' + DRIVE, dr: DRIVE, fill: FILL2 },
    { ch: 'C D Bm Em Am D G G', m: 'o6 e4. d8 c4 e4 | o6 f+4. e8 d4 a4 | o6 f+8 e8 d8 o5 b8 o6 d4 f+4 | o6 e2. r4 | ' +
      'o6 c8 d8 e8 c8 o5 a4 o6 e4 | o6 f+8 g8 a8 f+8 d4 c4 | o6 b4. a8 g4 d4 | o6 g2 d4 o5 b4',
      acc: ['1.5.8.51.5.8.5.8'], bass: '1.8.1.8.1.8.5.a.', v2: 'chop', chop: '3..5..3.3..5..3.', saw: '1.....1.....1...',
      d0: 'c+k8 h8 s8 h8 k8 k8 s8 h8', dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: FILL2 },
    { ch: 'G D Em C G D C D', m: S_A + 'o6 d4 r8 o5 a8 b8 o6 c8 d8 e8', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + DRIVE2, dr: DRIVE2, fill: FILL1 },
    { ch: 'Am7 D7 Bm Em Am D G D7', m: 'o6 c8. o5 b16 a8 g8 a4 o6 e4 | o6 f+8 e8 d8 c8 d8 e8 f+8 a8 | o6 b8. a16 f+8 d8 f+4 b4 | o6 g8 f+8 e8 d8 e2 | ' +
      'o6 c8 d8 e8 g8 a4 g8 e8 | o6 f+8 a8 o7 d8 c8 o6 a4 f+4 | o6 g8 a8 b8 g8 d4 b4 | o6 a4 f+4 d4 c4',
      acc: ['F---F---F---F---', 'F-------F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 7,
      d0: 'c+k8 h8 s8 h8 k16 k16 h8 s8 h8', dr: 'k8 h8 s8 h8 k16 k16 h8 s8 h8', fill: FILL1 },
  ],
});
// COURSE 2 "Crystal Cavern" — E minor, bells and echoes off the ice; the bridge opens into A minor and F
const C_A = 'o5 e8 g8 b8 o6 e8 d+4 e4 | o6 g4 f+8 e8 d+4 o5 b4 | o5 e8 g8 o6 c8 e8 g4 e4 | o6 f+4 d+8 e8 f+2 | ' +
  'o5 e8 g8 b8 o6 e8 g4 b4 | o6 a8 g8 f+8 e8 d+4 e4 | o6 c8 d8 e8 c8 o5 a4 o6 c4 | ';
const st1 = piece({
  t16: 6, scale: SC_Em, ab: 52, loop: 1, echoI: 'vecho',
  secs: [
    { ch: 'Em C Em B', m: 'r1 | r1 | r1 | r2 r8 o5 b8 o6 d+8 f+8', acc: ['F-------F-------'], bass: '1.......5...1...', v2: 'arp', arp: '8...5...9...5...',
      d0: 'T8 r8 T8 r8 T8 T8 r8 T8', dr: 'T8 h8 T8 h8 T8 T8 h8 T8', fill: FILLT },
    { ch: 'Em Em C B Em Em Am B', m: C_A + 'o5 b2. r4', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.......5...1...', v2: 'arp', arp: '8...5...9...5...',
      d0: 'c+k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h8', dr: 'k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h8', fill: FILL2 },
    { ch: 'C D G Em C D B B', m: 'o6 g4. e8 c4 e4 | o6 a4. f+8 d4 f+4 | o6 b4 a8 g8 d4 g4 | o6 e2. r4 | ' +
      'o6 g8 a8 g8 e8 c4 e4 | o6 f+8 g8 a8 f+8 d4 a4 | o6 b8 a8 f+8 d+8 f+4 b4 | o6 b2 a4 f+4',
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1...5...1...5.a.', v2: 'pad', saw: '1-------1-------', sawI: 'sbrass', sawV: 6,
      d0: 'c+k8 H16 H16 s8 H16 H16 k8 H16 H16 s8 H8', dr: 'k8 H16 H16 s8 H16 H16 k8 H16 H16 s8 H8', fill: FILL2 },
    { ch: 'Em Em C B Em Em Am B', m: C_A + 'o5 b4 r8 b8 o6 d+8 f+8 a8 b8', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h8', dr: 'k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h8', fill: FILL1 },
    { ch: 'Am C G D Am Em F B', m: 'o6 e8. d16 c8 o5 a8 o6 c4 e4 | o6 g8 e8 c8 e8 g4 o7 c4 | o6 b8. a16 g8 d8 g4 b4 | o6 a8 f+8 d8 f+8 a2 | ' +
      'o6 c8 e8 a8 o7 c8 o6 b8 a8 g8 e8 | o6 g8 f+8 e8 g8 b4 e4 | o6 f8 g8 a8 f8 c4 a4 | o6 f+4 d+4 o5 b4 a4',
      acc: ['F-------F-------'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 7,
      d0: 'c+k8 h8 s8 h8 k16 k16 h8 s8 h8', dr: 'k8 h8 s8 h8 k16 k16 h8 s8 h8', fill: FILL1 },
  ],
});
// COURSE 3 "Aurora Gorge" — B minor, a broad night gallop under the lights; the bridge climbs E minor to F#
const GAL = 'k8 k16 h16 s8 h8 k16 k16 h8 s8 h8';
const A_A = 'o5 b4 o6 d4 f+4. e8 | o6 d8 e8 d8 o5 b8 g4 b4 | o6 a4. f+8 d4 a4 | o6 c+8 d8 e8 c+8 o5 a2 | ' +
  'o5 b4 o6 d4 f+4. g8 | o6 a8 g8 f+8 d8 g4 b4 | o6 g8 f+8 e8 d8 e4 g4 | ';
const st2 = piece({
  t16: 5, scale: SC_Bm, ab: 54, loop: 1,
  secs: [
    { ch: 'Bm G', m: 'r1 | r2 o5 f+8 a+8 o6 c+8 e8', acc: ['F-------F-------'], bass: '1.11.11.1.11.5.8', v2: 'pad', saw: '1.......1.......',
      d0: 'K4 r4 K4 r4', dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Bm G D A Bm G Em F#', m: A_A + 'o6 f+2 c+4 r4', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.11.11.1.11.5.8', v2: 'pad', saw: '1.......1.....1.',
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'G A F#m Bm G A F# F#', m: 'o6 b4. a8 g4 d4 | o6 c+4. d8 e4 a4 | o6 a8 g8 f+8 e8 f+4 c+4 | o6 d2. r4 | ' +
      'o6 b4. o7 c+8 d4 o6 b4 | o6 a4. b8 o7 c+4 e4 | o7 d8 c+8 o6 b8 a+8 b8 a+8 f+8 e8 | o6 f+2 a+4 o7 c+4',
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '3.3.5.5.3.3.5.5.', saw: '1.....1.....1...',
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'Bm G D A Bm G Em F#', m: A_A + 'o6 f+4 r8 o5 a+8 o6 c+8 e8 f+8 a8', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Em F#m G A Em F#m G F#7', m: 'o6 g8. f+16 e8 b8 g4 e4 | o6 a8 f+8 c+8 f+8 a4 o7 c+4 | o6 b8 a8 g8 f+8 g4 b4 | o7 c+8 o6 b8 a8 g8 a2 | ' +
      'o6 e8 g8 b8 o7 e8 d8 c+8 o6 b8 g8 | o6 f+8 a8 o7 c+8 f+8 e8 d8 c+8 o6 a8 | o6 g8 a8 b8 o7 d8 c+8 o6 b8 a8 g8 | o6 f+4 a+4 o7 c+4 e4',
      acc: ['F---F---F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 8,
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
  ],
});
// COURSE 4 "Blizzard Pass" — D minor at full tilt: running eighths, the wind in the hats; the bridge drives through G minor
const B_A = 'o5 d8 f8 a8 o6 d8 c8 o5 a8 f8 a8 | o6 d4 e4 f4 d4 | o5 b-8 o6 d8 f8 b-8 a8 f8 d8 f8 | o6 e4. f8 g4 e4 | ' +
  'o5 d8 f8 a8 o6 d8 f8 e8 d8 f8 | o6 a4 g4 f4 d4 | o6 g8 f8 e8 d8 o5 b-8 a8 g8 b-8 | ';
const RUSH = 'k8 H16 H16 s8 H16 H16 k8 k8 s8 H16 H16';
const st3 = piece({
  t16: 5, scale: SC_Dm, ab: 50, loop: 1,
  secs: [
    { ch: 'Dm Bb C A', m: 'r1 | r1 | r1 | r2 o5 a8 o6 c+8 e8 g8', acc: ['F-------F-------'], bass: '1.11.11.1.11.5.8', v2: 'arp', arp: '8.5.3.5.8.5.3.5.',
      d0: 'H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16', dr: RUSH, fill: FILL1 },
    { ch: 'Dm Dm Bb C Dm Dm Gm A', m: B_A + 'o5 a2 o6 c+4 r4', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.11.11.1.11.5.8', v2: 'chop', chop: '8.8.8.8.8.8.8.8.', saw: '1.......1.....1.',
      d0: 'c+' + RUSH, dr: RUSH, fill: FILL2 },
    { ch: 'Bb C Am Dm Bb C A A', m: 'o6 f4. g8 a4 b-4 | o6 g4. a8 b-4 o7 c4 | o7 c8 o6 b-8 a8 g8 a4 e4 | o6 f2. r4 | ' +
      'o6 b-4. a8 g4 f4 | o6 g4. f8 e4 c4 | o6 c+8 d8 e8 f8 g8 f8 e8 d8 | o6 c+4 e4 g4 a4',
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'pad', saw: '1.....1.....1...',
      d0: 'c+' + RUSH, dr: RUSH, fill: FILL2 },
    { ch: 'Dm Dm Bb C Dm Dm Gm A', m: B_A + 'o5 a4 r8 o6 c+8 e8 g8 b-8 a8', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + RUSH, dr: RUSH, fill: FILL1 },
    { ch: 'Gm A Dm Bb Gm A Dm A7', m: 'o6 g8. a16 b-8 g8 d4 b-4 | o6 a8 g8 e8 c+8 e4 a4 | o6 f8 e8 d8 f8 a4 o7 d4 | o7 d8 c8 o6 b-8 a8 b-2 | ' +
      'o6 b-8 a8 g8 f8 g8 a8 b-8 o7 d8 | o7 c+8 o6 b-8 a8 g8 e4 c+4 | o6 d8 f8 a8 o7 d8 c8 o6 a8 f8 d8 | o6 e4 g4 c+4 e4',
      acc: ['F---F---F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '..3...5...3...5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 8,
      d0: 'c+' + RUSH, dr: RUSH, fill: FILL1 },
  ],
});
// COURSE 5 "Glacier Falls" — A major, the last and biggest climb, the theme's shape in the bridge; to the sea
const F_A = 'o5 e8 a8 o6 c+8 e8 a4. g+8 | o6 f+8 e8 d8 c+8 o5 b4 g+4 | o5 a8 o6 c+8 f+8 a8 g+8 f+8 e8 c+8 | o6 d4 f+8 a8 f+4 d4 | ' +
  'o5 e8 a8 o6 c+8 e8 a4. b8 | o7 c+8 o6 b8 a8 g+8 e4 b4 | o6 a8 g+8 f+8 e8 d8 e8 f+8 a8 | ';
const st4 = piece({
  t16: 5, scale: SC_A, ab: 52, loop: 1,
  secs: [
    { ch: 'A D A E', m: 'r1 | r1 | r1 | r2 o5 e8 g+8 b8 o6 d8', acc: ['F-------F-------'], bass: '1.8.1.8.1.8.1.8.', v2: 'pad', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+K4 r4 K4 r4', dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: FILL1 },
    { ch: 'A E F#m D A E D E', m: F_A + 'o6 g+2 e4 r4', acc: ['1.5.8.9.8.5.1.5.'], bass: '1..5..1.1..5..8.', v2: 'pad', saw: '1.......1.....1.',
      d0: 'c+' + DRIVE, dr: DRIVE, fill: FILL2 },
    { ch: 'D E C#m F#m D E E E7', m: 'o6 f+4. e8 d4 a4 | o6 g+4. a8 b4 e4 | o6 e8 f+8 g+8 e8 c+4 g+4 | o6 a2. r4 | ' +
      'o6 f+4 a4 o7 d4. c+8 | o6 b4 g+4 e4 b4 | o6 g+8 a8 b8 o7 c+8 d4 o6 b4 | o6 b2 g+4 d4',
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '3..5..3.3..5..3.', saw: '1.....1.....1...',
      d0: 'c+' + DRIVE2, dr: DRIVE2, fill: FILL2 },
    { ch: 'A E F#m D A E D E', m: F_A + 'o6 g+4 r8 e8 f+8 g+8 a8 b8', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + DRIVE, dr: DRIVE, fill: FILL1 },
    { ch: 'F#m D A E F#m D Bm E', m: 'o6 c+8. d16 c+8 o5 a8 o6 c+4 f+4 | o6 a8 f+8 d8 f+8 a4 o7 d4 | o7 c+8 o6 b8 a8 e8 a4 o7 c+4 | o6 b8 a8 g+8 e8 b2 | ' +
      'o6 a8 b8 o7 c+8 o6 a8 f+4 c+4 | o6 d8 e8 f+8 a8 o7 d4 c+8 o6 a8 | o6 b8 o7 c+8 d8 o6 b8 f+4 d4 | o6 e4 g+4 b4 o7 d4',
      acc: ['F---F---F---F---', 'F-------F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 8,
      d0: 'c+k8 h8 s8 h8 k16 k16 h8 s8 h8', dr: 'k8 h8 s8 h8 k16 k16 h8 s8 h8', fill: FILL1 },
  ],
});

// the sliding school: unhurried, G major
const TR = 'G Em C D G Em C D';
const train = {
  t16: 7,
  P1: lead('o5 d4 g4 b4 g4 | o5 e4 g4 b2 | o5 e4 g4 o6 c4 o5 b4 | o5 a2. r4 | o5 b4 o6 d4 o5 b4 g4 | o5 g4 b4 o6 e2 | o6 e4 d4 c4 o5 a4 | o5 f+2 d4 r4'),
  P2: 'L ' + acc(TR, 55, '1.5.8.5.1.5.8.5.'),
  T: 'L @tbass ' + bassline(TR, '1.......5.......', 28),
  V2: 'L ' + pad(TR, 60),
  drums: 'L [k8 h8 x8 h8 k8 h8 x8 h8]8',
};
// the course card (3.2 s: two bars), a call on the trumpet and the rumble of the drums under it (not looped)
const intro = {
  t16: 6, loop: false,
  P1: '@tpt v13 o5 a8 o6 d8 f+8 a8 o7 d4 r4 | o6 e8 f+8 g8 e8 a4 r4',
  P2: '@acc v8 o5 f+8 a8 o6 d8 f+8 a4 r4 | o6 c+8 d8 e8 c+8 e4 r4',
  T: '@tbass o2 d4 a4 d4 r4 | o2 a4 a4 a4 r4',
  V2: '@vstr v7 o4 f+1 | o4 g2 a4 r4',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | T16 T16 T16 T16 T16 T16 t16 t16 u16 u16 u16 u16 c+K4',
};
// the finish: a bright fanfare (not looped)
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 ~2,5 o5 b8 o6 d8 g8 b8 a4 g4 | o6 e8 g8 o7 c8 e8 d4 o6 b4 | o6 a8 b8 o7 c8 d8 e4 f+4 | o7 g1',
  P2: '@acc v8 ' + gen('G C D G', '1.5.8.5.1.5.8.5.', 55),
  T: '@tbass o2 g2 d2 | o2 c2 g2 | o2 d2 d2 | o2 g1',
  V1: '@vhorn v10 o5 b2 o6 d2 | o6 e2 g2 | o5 f+2 a2 | o5 b1',
  V2: '@vstr v7 o4 g1 | o4 g1 | o4 f+1 | o4 g1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 k8 h8 s8 h8 | S16 S16 S16 S16 S16 S16 S16 S16 S8 S8 S8 S8 | c+K1',
};
// the dive into the sea: the theme's last phrase, held and bright (not looped)
const splash = {
  t16: 7, loop: false,
  P1: '@tpt v14 ~2,5 o6 d8 c+8 o5 b8 o6 d8 c+4 o5 b4 | o5 a4 o6 d4 f+4 a4 | o6 g8 f+8 e8 g8 f+4 e4 | o6 d1',
  P2: '@acc v8 ' + gen('G A D D', '1.5.8.5.1.5.8.5.', 52),
  T: '@tbass o2 g2 a2 | o2 d2 d2 | o2 g2 a2 | o2 d1',
  V1: '@vhorn v10 o5 b2 o6 c+2 | o5 f+2 a2 | o5 b2 o6 c+2 | o5 a1',
  V2: '@vstr v7 o4 d1 | o4 f+1 | o4 e1 | o4 f+1',
  drums: 'R4 r4 R4 r4 | k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 S8 S8 | c+K1',
};
// CAUGHT!: the snow comes down on him (not looped)
const caught = {
  t16: 6, loop: false,
  P1: '@leadF v12 o6 d8 c+8 c8 o5 b8 b-2 | o5 a1',
  T: '@tbass o2 g2 f+2 | o1 a1',
  V2: '@vstr v6 o4 b-1 | o4 a1',
  drums: 'R4 R4 R4 R4 | K4 r4 r2',
};
// CONTINUE?: frozen, ticking
const cont = {
  t16: 8,
  P1: 'L @mute v10 o5 d8 r8 d8 r8 e8 r8 d8 r8 | o5 c+4 r4 c+4 r4',
  T: 'L @tbass o2 d4 d4 d4 d4 | o1 a4 a4 a4 a4',
  V2: 'L @vstr v6 o4 f+1 | o4 e1',
  drums: 'L [x8 x8 x8 x8 x8 x8 x8 x8]2',
};
// GAME OVER: the snow settles
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 g4. f+4. e4 | o5 d4. c+4. o4 b4 | o4 g2 a2 | o4 d1',
  T: '@tbass o2 e1 | o1 b1 | o1 g2 a2 | o1 d1',
  V2: '@vstr v6 o4 g1 | o4 f+1 | o4 e2 c+2 | o4 d1',
  drums: 'K8 K8 r4 r2 | K8 K8 r4 r2 | r1 | r1',
};
// the name entry
const entry = {
  t16: 7,
  P1: 'L @horn v9 ~3,4 o5 f+1 | o5 g1 | o5 f+1 | o5 e1',
  P2: 'L @pizz v8 ' + gen('D G D A', '1.5.8.5.1.5.8.5.', 52),
  T: 'L @tbass o2 d1 | o2 g1 | o2 d1 | o1 a1',
  drums: 'L [x8 x8 x8 x8 k8 x8 x8 x8]4',
};
// the ending in the bay at sunset: the theme on horns and strings, broad
const ending = {
  t16: 8,
  P1: 'L @horn v13 ~2,5 ' + tmA + 'o5 a2. r4 | @tpt v13 ~2,5 ' + tmB,
  P2: 'L @acc v7 ' + gen(TA + ' ' + TB, '1.5.8.9.8.5.1.5.', 52),
  T: 'L @tbass ' + bassline(TA + ' ' + TB, '1.......5.......', 28),
  V1: 'L @vhorn v8 ' + gen(TA + ' ' + TB, '3-------5-------', 64),
  V2: 'L ' + pad(TA + ' ' + TB, 60),
  drums: 'L [k8 h8 h8 h8 s8 h8 h8 h8]15 k8 h8 s8 h8 S16 S16 S16 S16 c+K4',
};

/* ---------------- sound effects ---------------- */
ins('sslide', { vol: [4, 7, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [3, 2, 1, 2, 3, 4, 3], arpLoop: 0 });
ins('scrack', { vol: [15, 12, 14, 9, 11, 6, 8, 4, 5, 2, 3, 1, 0], arp: [0, 4, 1, 5, 2, 6] });
ins('srumble', { vol: [6, 8, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 3, 2, 1, 0], arp: [12, 13, 14, 13, 12, 13, 14, 15], arpLoop: 0, mode: 0 });
ins('sflip', { vol: [11, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 5, 12, 17, 24], arpLoop: 0, duty: [1, 2] });
ins('sbloop', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-14, -8, -4, -2, 0], duty: [2] });
const SFX = {
  fish: { A: '@scoin =88 3 =95 10', pri: 3 },
  gold: { A: '@scoin =88 3 =92 3 =95 3 =100 14', B: '@sring v9 =76 12', pri: 4 },
  dash: { A: '@sboost =52 30', N: '@swhoosh #2 26', pri: 4 },
  empty: { A: '@sbeep v9 =52 4 r2 @sbeep v9 =52 4', pri: 2 },
  jump: { A: '@sjump v12 =64 14', N: '@sslide #4 8', pri: 3 },
  bigjump: { A: '@srise v11 =60 18', B: '@sjump v10 =72 14', N: '@swhoosh #4 16', pri: 4 },
  flip: { A: '@sflip v12 =67 12', N: '@swhoosh #5 10', pri: 3 },
  whoosh: { N: '@swhoosh #3 14', pri: 2 },
  trick: { A: '@scoin =84 3 =88 3 =91 3 =96 3 =100 16', N: '@scrash v6 #3 10', pri: 5 },
  land: { N: '@sthud #10 8', B: '@stan v11 =38 8', pri: 3 },
  bonk: { N: '@sthud #9 8', B: '@stan v12 =36 8', pri: 3 },
  boing: { A: '@sboing v13 =60 16', pri: 4 },
  pop: { A: '@sbloop v11 =60 12', N: '@sthud #2 5', pri: 3 },
  fall: { A: '@sfall v11 =72 30', N: '@swhoosh #6 24', pri: 4 },
  hit: { N: '@scrash v12 #6 16', A: '@sdie v11 =60 20', pri: 5 },
  crash: { N: '@scrash v14 #12 30', B: '@stan v14 =28 20', pri: 6 },
  rumble: { N: '@srumble #13 18', pri: 1 },
  crack: { N: '@scrack #4 12', A: '@sbeep v6 =96 2', pri: 3 },
  shatter: { N: '@scrunch #2 16', A: '@sclang v9 =84 14', pri: 4 },
  splash: { N: '@scrash v13 #3 30', A: '@sbloop v11 =48 14', pri: 5 },
  checkpoint: { A: '@scoin =79 4 =84 4 =88 4 =91 16', B: '@bell v9 =67 24', pri: 5 },
  extend: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =88 4 =91 4 =96 20', pri: 5 },
  go: { A: '@sbeep v13 =81 30', B: '@stan v12 =45 20', pri: 4 },
  page: { N: '@swhoosh #6 8', pri: 1 },
  stamp: { N: '@sstamp #10 8', B: '@stan v14 =33 10', pri: 4 },
  type: { A: '@stype v5 =88 2', pri: 0 },
  ok: { A: '@scoin =76 4 =83 4 =88 14', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
};
window.PenguinMusic = { insts: I, songs: { title, story, select, st0, st1, st2, st3, st4, train, intro, clear, splash, caught, cont, over, entry, ending }, sfx: SFX };
})();
