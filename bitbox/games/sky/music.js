/* SKY PINBALL — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-sky-spec.md §7.
   The instruments and arranging helpers are the ones BROOM EXPRESS / ZENITH GP / ZERO LINE share (copied; keep them in
   step when one is fixed). Every song's channels add up to the same length (node tools/bitbox-music-check.js sky). */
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
   (the score of SKY PINBALL is below)
   ===================================================================================================== */
const acc = (ch, b, p) => '@acc v8 ' + gen(ch, p || '1.5.8.5.1.5.8.5.', b || 55);
const pad = (ch, b) => '@vstr v6 ' + gen(ch, '3---------------', b || 62);
const chop = (ch, b, p) => '@vstac v6 ' + gen(ch, p || '..3.5...3.5...3.', b || 64);
const lead = (s, inst, v) => 'L @' + (inst || 'lead') + ' v' + (v || 13) + ' ' + (inst ? s : express('@lead ' + s));
/* ---------------- the score (2026-12-15 rewrite: こあ「魔女映画をモチーフにしたような西欧的なスケール感のある曲をVRCで」) ----------------
   Old-European dance music for a witch's night flight, all original tunes: the title a waltz, the harbour a barcarolle
   jig in 6/8, the market a fast musette waltz in A minor, the clock square a polka with a trio, the snowy hills a waltz
   with sleigh bells, the castle a grand waltz in C minor. The band (wz() below):
     P1 the accordion (reed, a slow vibrato) and V1 its second reed two frames behind on a VRC6 pulse (the musette
        beating of two reeds a hair apart),
     P2 the accordion's left hand: oom-pah-pah chord buttons, broken chords like a harp, or running 16ths in the bridges,
     T  the bass on the downbeats (root, the fifth below, walking lines),
     V2 the strings: an inner voice moving by the nearest thirds and sevenths, the harmony a third under the tune, or a
        glockenspiel,
     S  the cellos and horns (saw swells) under the big sections,
     drums brushes, tambourine, sleigh bells, woodblock, timpani rolls (the taiko sample) and cymbal swells.
   A bar is 12 sixteenths in 3/4 and 6/8, 16 in the polka; a piece's length and its loop point land on 16-step lines. */
ins('reed', Object.assign(sus([8, 10, 11, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [7, 5, 3, 1, 0]), { duty: [1] }));
ins('reedB', Object.assign(sus([11, 13, 12, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8], [6, 4, 2, 1, 0]), { duty: [1, 1, 2] }));   // brighter, for the fast dances
ins('vreed', Object.assign(sus([6, 8, 9, 10, 10, 10, 9, 9, 9, 9, 9, 8], [5, 3, 1, 0]), { duty: [4] }));
ins('vglock', { vol: [12, 10, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], duty: [7] });
ins('vcello', Object.assign(sus([2, 3, 4, 5, 6, 7, 7, 8, 8, 8, 8, 8, 7], [5, 4, 3, 2, 1, 0]), { duty: [3] }));
ins('scello', Object.assign(sus([2, 4, 5, 6, 7, 8, 9, 9, 9, 9, 9, 8, 8, 8, 8], [6, 4, 3, 2, 1, 0])));
for (const q in ARPS) ins('pah_' + q, { vol: [11, 10, 8, 6, 4, 2, 1, 0], arp: ARPS[q].slice(0, 3).concat(12), arpLoop: 0, duty: [1] });
const SC_D = [2, 4, 6, 7, 9, 11, 1], SC_G = [7, 9, 11, 0, 2, 4, 6];
const tlM = (chart, M) => { const out = []; bars(chart).forEach(cs => { for (let i = 0; i < M; i++) out.push(cs[Math.min(cs.length - 1, Math.floor(i * cs.length / M))]); }); return out; };
// the harmony under a tune: a chord tone the nearest below it (a third to a sixth), a passing note a scale third below
function harmonyM(src, TL, t16, scale, inst, vol) {
  const r = Chip_.compileLine(src, { t16, macros: {}, instIdx: () => 0 });
  const inScale = p => scale.includes(((p % 12) + 12) % 12), down = p => { do p--; while (!inScale(p)); return p; };
  let out = ` @${inst} v${vol}`, pos = 0;
  for (const e of r.ev) {
    const a = Math.round(e.t / t16), n = Math.round(e.d / t16); if (a >= TL.length) break;
    if (a > pos) out += ` r${lenTok(a - pos)}`;
    const ch = TL[a], pcs = ch.iv.map(x => (ch.pc + x) % 12), pc = ((e.p % 12) + 12) % 12;
    let h = null;
    if (pcs.includes(pc)) for (let p = e.p - 3; p >= e.p - 9; p--) if (e.p - p !== 6 && pcs.includes(((p % 12) + 12) % 12)) { h = p; break; }
    if (h == null) h = down(down(e.p));
    out += ` =${h} ${lenTok(n)}`; pos = a + n;
  }
  if (pos < TL.length) out += ` r${lenTok(TL.length - pos)}`;
  return out;
}
// one dance from its sections. o = { t16, M (12 or 16), scale, ab, bb, gb, loop, lead, secs: [{ ch (one chord a bar), m (tune or
// null), lead, acc ('pah'|'pah6'|'arp'|'arp6'|'roll'|'polka'), bass ('oom'|'walk'|'six'|'polka'), v2 ('guide'|'harm'|'glock'|'none'),
// saw (true: cello swells), sawI, dr (one bar of drums), d0 (the first bar), fill (the last) }] }
function wz(o) {
  const M = o.M || 12, out = { t16: o.t16, P1: '', P2: '', T: '', V2: '', S: '', drums: '', echo: [['V1', 'P1', 2, 3, 0, 'vreed']] };
  let gprev = (o.gb || 62) + 4;
  o.secs.forEach((s, k) => {
    const L = k === o.loop ? ' L ' : ' ', B = bars(s.ch), nb = B.length, TL = tlM(s.ch, M), restAll = ` r${lenTok(nb * M)}`;
    const tune = s.m ? `@${s.lead || o.lead || 'reed'} v${s.lv || 13} ${s.vib || '~2,6'} ${s.m}` : restAll;
    out.P1 += L + tune;
    let p2 = '', t = '', v2 = '', sw = '';
    B.forEach((cs, bi) => {
      const ch = cs[0], r = rootIn(ch, o.ab || 55), br = rootIn(ch, o.bb || 28), [, th, fi] = ch.iv, V = voicing(ch, o.ab || 55), acc = s.acc;
      const pah = (n, v) => ` @pah_${ch.q} v${v} =${r} ${lenTok(n)}`;
      // the left hand
      if (acc === 'pah') p2 += ` r4${pah(2, 9)} r8${pah(2, 8)} r8`;
      else if (acc === 'pah6') p2 += ` r8${pah(2, 8)}${pah(2, 7)} r8${pah(2, 8)}${pah(2, 7)}`;
      else if (acc === 'polka') p2 += ` r4${pah(2, 9)} r8 r4${pah(2, 9)} r8`;
      else if (acc === 'arp' || acc === 'arp6') { p2 += ' @acc'; [0, 2, 3, 4, 3, 2].forEach((x, i) => { p2 += ` v${i % 3 ? 6 : 8} =${V[x]} 8`; }); if (M === 16) p2 += ' v6 =' + V[1] + ' 8 v6 =' + V[2] + ' 8'; }
      else if (acc === 'roll') { p2 += ' @acc'; for (let i = 0; i < M; i++) p2 += ` v${i % 4 ? 5 : 8} =${V[[0, 2, 3, 4][i % 4] + (i % 8 >= 4 ? 1 : 0)] || V[4]} 16`; }
      else p2 += ` r${lenTok(M)}`;
      // the bass
      const f5 = br + fi - 12 >= (o.bb || 28) - 5 ? br + fi - 12 : br + fi;
      if (s.bass === 'oom') t += ` =${bi & 1 ? f5 : br} 4 r${lenTok(M - 4)}`;
      else if (s.bass === 'walk') t += ` =${br} 4 =${br + fi} 4 =${br + 12} 4` + (M === 16 ? ` =${br + fi} 4` : '');
      else if (s.bass === 'six') t += ` =${br} 4 r8 =${f5} 4 r8`;
      else if (s.bass === 'polka') t += ` =${br} 8 r4. =${f5} 8 r4.`;
      else t += ` =${br} ${lenTok(M)}`;
      // the strings: an inner voice by the nearest third / seventh, held for the bar
      if (s.v2 === 'guide' || s.v2 === 'harm' && !s.m) {
        const gb = o.gb || 62, cand = [th, ch.iv[3] != null ? ch.iv[3] : fi].flatMap(x => [rootIn(ch, gb) + x - 12, rootIn(ch, gb) + x, rootIn(ch, gb) + x + 12]).filter(p => p >= gb - 2 && p <= gb + 12);
        const p = cand.reduce((a, b) => Math.abs(b - gprev) < Math.abs(a - gprev) ? b : a, cand[0]); gprev = p;
        v2 += ` @vstr v${6 + (bi % 4 === 3 ? 1 : 0)} =${p} ${lenTok(M)}`;
      } else if (s.v2 === 'glock') { const G = voicing(ch, (o.gb || 62) + 12); v2 += ' @vglock'; (M === 16 ? [4, 2, 3, 2] : [4, 2, 3]).forEach((x, i) => { v2 += ` v${i ? 6 : 8} =${G[x]} 4`; }); }
      else if (s.v2 !== 'harm') v2 += ` r${lenTok(M)}`;
      // cellos and horns
      sw += s.saw ? ` @${s.sawI || 'scello'} v${s.sawV || 8} =${rootIn(ch, 40)} ${lenTok(M)}` : ` r${lenTok(M)}`;
    });
    if (s.v2 === 'harm' && s.m) v2 = harmonyM(tune, TL, o.t16, o.scale, s.hI || 'vhorn', 8);
    out.P2 += L + p2; out.T += L + '@tbass' + t; out.V2 += L + v2; out.S += L + sw;
    out.drums += L + (s.d0 ? s.d0 + ' ' : '') + (nb - (s.d0 ? 1 : 0) - 1 > 0 ? `[${s.dr}]${nb - (s.d0 ? 1 : 0) - 1} ` : '') + s.fill;
  });
  if (!/=/.test(out.S)) delete out.S;
  return out;
}

/* =====================================================================================================
   The score of SKY PINBALL (claude/bitbox-sky-spec.md §7) — all original tunes.
   A flight over the sea of clouds with the breadth of an adventure film: the title a march for horns and strings in D,
   each island its own dance and key — a skipping meadow tune in G, a balloon-market jig in A (6/8), a driving storm in
   E minor, a sunset waltz in B-flat, a starlit mystery in D minor that opens into F — the sky pirate a dark gallop in
   C minor, the AIRSHIP MULTIBALL a racing anthem in E, and the ending brings the title back broad at dawn.
   wz() lays out each piece (the band: P1 the tune, V1 its second voice two frames behind, P2 the accompaniment, T the
   bass, V2 strings / harmony / glockenspiel, S the saw swells, drums).
   ===================================================================================================== */
const SC_A = [9, 11, 1, 2, 4, 6, 8], SC_Em = [4, 6, 7, 9, 11, 0, 2, 3], SC_Bb = [10, 0, 2, 3, 5, 7, 9], SC_Dm = [2, 4, 5, 7, 9, 10, 0, 1], SC_Cm = [0, 2, 3, 5, 7, 8, 10, 11], SC_E = [4, 6, 8, 9, 11, 1, 3];
const echoI = (song, inst) => { song.echo = [['V1', 'P1', 2, 3, 0, inst]]; return song; };
// drums: 4/4 and the 3/4, 6/8 bars
const MAR = 'k8 h8 s8 h8 k8 h8 s8 h8', MARC = 'c+k8 h8 s8 h8 k8 h8 s8 h8', MARF = 'k8 h8 s8 h8 S16 S16 S16 S16 S8 S8';
const ROCK = 'k8 h8 s8 k8 k8 h8 s8 h8', ROCKC = 'c+k8 h8 s8 k8 k8 h8 s8 h8', ROCKF = 'k8 s8 s8 k8 S16 S16 S16 S16 B8 B8';
const RUN = 'k16 h16 h16 h16 s16 h16 k16 h16 k16 h16 h16 k16 s16 h16 o16 h16', RUNC = 'c+k16 h16 h16 h16 s16 h16 k16 h16 k16 h16 h16 k16 s16 h16 o16 h16', RUNF = 'k16 h16 s16 h16 s16 s16 k16 s16 S16 S16 S16 S16 B8 B8';
const JIG = 'k8 g8 h8 s8 g8 h8', JIGC = 'c+k8 g8 h8 s8 g8 h8', JIGF = 'k8 h8 h8 S8 S8 S8';
const WAL = 'k4 h8 g8 h8 g8', WALC = 'c+k4 h8 g8 h8 g8', WALF = 'k4 s8 s8 S8 S8';

// the title: "Over the Sea of Clouds" — a march in D for horns and strings
const tA = 'D Bm G A D Bm Em A', tB = 'G A F#m Bm Em A D A';
const tmA = 'o5 a4. f+8 a4 o6 d4 | o6 c+4. o5 b8 a2 | o5 b4. o6 c+8 d4 e4 | o6 e2. r4 | o5 a4. f+8 a4 o6 d4 | o6 f+4. e8 d4 o5 b4 | o5 g4 b4 o6 e4 g4 | o6 f+4 e4 c+4 o5 a4';
const tmB = 'o6 d4. e8 d4 o5 b4 | o6 c+4. d8 e2 | o6 f+4. e8 f+4 a4 | o6 f+2. r4 | o6 g4. f+8 e4 g4 | o6 e4. d8 c+4 e4 | o6 d4 f+4 a4 o7 d4 | o7 c+2 o6 a4 r4';
const title = echoI(wz({
  t16: 7, M: 16, scale: SC_D, ab: 55, loop: 1, lead: 'tpt',
  secs: [
    { ch: 'D G D A', m: null, acc: 'roll', bass: 'walk', v2: 'glock', saw: true, sawI: 'sbrass', d0: 'Z4 r4 r4 r4', dr: 'k4 r4 k4 r4', fill: 'k8 k8 S16 S16 S16 S16 R4 S8 S8' },
    { ch: tA, m: tmA, vib: '~2,6', acc: 'arp', bass: 'walk', v2: 'guide', saw: true, d0: MARC, dr: MAR, fill: MAR },
    { ch: tA, m: tmA, lead: 'horn', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: MARC, dr: MAR, fill: MARF },
    { ch: tB, m: tmB, acc: 'arp', bass: 'walk', v2: 'guide', saw: true, d0: MARC, dr: MAR, fill: MARF },
    { ch: tA, m: tmA, acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', sawV: 10, d0: MARC, dr: MAR, fill: 'k8 h8 s8 h8 S16 S16 S16 S16 Z4' },
  ],
}), 'vhorn');
// the story: the title's tune on a music box
const story = wz({ t16: 8, M: 16, scale: SC_D, ab: 55, loop: 0, lead: 'bell', secs: [
  { ch: tA, m: tmA, vib: '', lv: 12, acc: 'arp', bass: 'oom', v2: 'guide', dr: 'r4 r4 r4 r4', fill: 'r4 r4 r4 r4' }] });
// the mode select: a breeze, a pluck, a bell
const SLC = 'D G D A D G Em A';
const select = {
  t16: 7,
  P1: 'L @pluck v10 ' + gen(SLC, '1.3.5.8.5.3.1...', 62),
  P2: 'L @bell v8 o6 f+2 r2 | o6 g2 r2 | o6 a2 r2 | o6 e2 r2 | o6 f+2 r2 | o6 b2 r2 | o6 g2 r2 | o6 c+2 r2',
  T: 'L @tbass ' + bassline(SLC, '1.......5.......', 26),
  V2: 'L @vstr v6 ' + gen(SLC, '3---------------', 60),
  drums: 'L [g8 h8 g8 h8 g8 h8 g8 h8]8',
};

// ISLE 1 "Bloom Meadow" — a skipping tune in G, flute and pizzicato
const m0A = 'o5 b8 o6 d8 g8 d8 o5 b4 g4 | o6 c8 e8 g8 e8 c4 o5 g4 | o5 b8 o6 d8 g8 b8 a4 g4 | o6 f+2 d4 r4 | o5 b8 o6 d8 g8 d8 o5 b4 g4 | o6 e8 g8 o7 c8 o6 g8 e4 c4 | o6 d8 e8 f+8 g8 a4 f+4 | o6 g2. r4';
const m0B = 'o6 e4. f+8 g4 e4 | o6 f+4. e8 d4 o5 b4 | o6 c4. d8 e4 g4 | o6 d2 o5 b4 r4 | o6 c8 d8 e8 c8 a4 e4 | o6 f+8 g8 a8 f+8 d4 r4 | o6 g8 f+8 g8 a8 b4 g4 | o6 a2 c4 o5 a4';
const isle0 = echoI(wz({
  t16: 5, M: 16, scale: SC_G, ab: 55, loop: 1, lead: 'lead',
  secs: [
    { ch: 'G C G D', m: null, acc: 'arp', bass: 'walk', v2: 'glock', d0: 'Z4 r4 r4 r4', dr: MAR, fill: MARF },
    { ch: 'G C G D G C D G', m: m0A, vib: '~1,8', acc: 'arp', bass: 'walk', v2: 'glock', d0: MARC, dr: MAR, fill: MARF },
    { ch: 'Em Bm C G Am D G D7', m: m0B, vib: '~1,8', acc: 'roll', bass: 'walk', v2: 'guide', saw: true, d0: MARC, dr: MAR, fill: MARF },
    { ch: 'G C G D G C D G', m: m0A, lead: 'leadD', vib: '~1,8', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, d0: MARC, dr: MAR, fill: MARF },
    { ch: 'Em Bm C G Am D G D7', m: m0B, lead: 'tpt', acc: 'arp', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: MARC, dr: MAR, fill: 'k8 h8 s8 h8 S16 S16 S16 S16 Z4' },
  ],
}), 'vecho');
// ISLE 2 "Balloon Bazaar" — a jig in A, 6/8, reeds and tambourine
const m1A = 'o5 a8 o6 c+8 e8 a4 e8 | o6 f+8 e8 d8 f+4. | o6 e8 c+8 o5 a8 o6 c+8 e8 a8 | o6 g+4. e4. | o5 a8 o6 c+8 e8 a4 e8 | o6 f+8 a8 f+8 d4 f+8 | o6 e8 d8 c+8 o5 b8 o6 c+8 d8 | o6 c+4. o5 a4.';
const m1B = 'o6 c+4 f+8 a4 f+8 | o6 g+4. e4. | o6 f+8 e8 d8 a4 f+8 | o6 e4. c+4. | o6 d8 c+8 o5 b8 o6 d8 f+8 b8 | o6 g+4. e4 d8 | o6 c+8 e8 a8 c+8 e8 a8 | o6 b4. g+4.';
const isle1 = wz({
  t16: 5, M: 12, scale: SC_A, ab: 55, loop: 1, lead: 'reedB',
  secs: [
    { ch: 'A D A E', m: null, acc: 'pah6', bass: 'six', v2: 'guide', d0: 'Z4. r4.', dr: JIG, fill: JIGF },
    { ch: 'A D A E A D E A', m: m1A, acc: 'pah6', bass: 'six', v2: 'guide', d0: JIGC, dr: JIG, fill: JIGF },
    { ch: 'F#m C#m D A Bm E A E', m: m1B, acc: 'arp6', bass: 'six', v2: 'guide', saw: true, d0: JIGC, dr: JIG, fill: JIGF },
    { ch: 'A D A E A D E A', m: m1A, acc: 'pah6', bass: 'six', v2: 'harm', saw: true, d0: JIGC, dr: JIG, fill: JIGF },
    { ch: 'F#m C#m D A Bm E A E', m: m1B, lead: 'tpt', acc: 'arp6', bass: 'six', v2: 'harm', saw: true, sawI: 'sbrass', d0: JIGC, dr: JIG, fill: 'k8 h8 h8 S8 S8 Z8' },
  ],
});
// ISLE 3 "Thunder Peaks" — a driving storm in E minor
const m2A = 'o5 e8 e8 g8 b8 o6 e4 d8 o5 b8 | o6 c4. o5 b8 a4 g4 | o5 a8 a8 o6 d8 f+8 a4 g8 f+8 | o6 e2. r4 | o5 e8 e8 g8 b8 o6 e4 g8 f+8 | o6 e4. d8 c4 e4 | o6 d8 c8 o5 b8 a8 o6 d4 f+4 | o6 d+2 f+4 r4';
const m2B = 'o6 e4. a8 a4 g4 | o6 g4. f+8 e4 o5 b4 | o6 c4. e8 g4 o7 c4 | o6 b2 f+4 d+4 | o6 a8 g8 a8 b8 o7 c4 o6 a4 | o6 b8 a8 g8 f+8 e4 g4 | o6 e8 f+8 g8 a8 g4 e4 | o6 f+2. r4';
const isle2 = echoI(wz({
  t16: 4, M: 16, scale: SC_Em, ab: 52, bb: 28, loop: 1, lead: 'leadAD',
  secs: [
    { ch: 'Em C D B', m: null, acc: 'roll', bass: 'walk', v2: 'guide', saw: true, sawI: 'sbrass', d0: 'K4 r4 K4 r4', dr: ROCK, fill: ROCKF },
    { ch: 'Em C D Em Em C D B', m: m2A, acc: 'roll', bass: 'walk', v2: 'guide', saw: true, d0: ROCKC, dr: ROCK, fill: ROCKF },
    { ch: 'Am Em C B Am Em C B', m: m2B, acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: ROCKC, dr: ROCK, fill: ROCKF },
    { ch: 'Em C D Em Em C D B', m: m2A, lead: 'tpt', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', sawV: 10, d0: ROCKC, dr: ROCK, fill: 'k8 s8 s8 k8 S16 S16 S16 S16 Z4' },
  ],
}), 'vlead');
// ISLE 4 "Sunset Harbor" — a waltz in B-flat, the sea breeze
const m3A = 'o5 f4 b-4 o6 d4 | o6 d2 c8 o5 b-8 | o5 g4 b-4 o6 e-4 | o6 c2. | o5 f4 b-4 o6 d4 | o6 g2 f8 e-8 | o6 e-4 d4 c4 | o6 c2 o5 a4';
const m3B = 'o6 g4. f8 e-4 | o6 f4. e-8 c4 | o6 d4 f4 a4 | o6 g2. | o6 e-4. d8 c4 | o6 c4 f4 a4 | o6 b-4. a8 f4 | o6 e-2 c4';
const isle3 = wz({
  t16: 6, M: 12, scale: SC_Bb, ab: 53, loop: 1, lead: 'reed',
  secs: [
    { ch: 'Bb Eb Bb F', m: null, acc: 'arp', bass: 'oom', v2: 'glock', d0: 'Z4 r4 r4', dr: WAL, fill: WALF },
    { ch: 'Bb Gm Eb F Bb Gm Cm F', m: m3A, acc: 'pah', bass: 'oom', v2: 'guide', d0: WALC, dr: WAL, fill: WALF },
    { ch: 'Eb F Dm Gm Cm F Bb F7', m: m3B, acc: 'arp', bass: 'walk', v2: 'guide', saw: true, d0: WALC, dr: WAL, fill: WALF },
    { ch: 'Bb Gm Eb F Bb Gm Cm F', m: m3A, lead: 'horn', acc: 'roll', bass: 'oom', v2: 'harm', saw: true, d0: WALC, dr: WAL, fill: WALF },
    { ch: 'Eb F Dm Gm Cm F Bb F7', m: m3B, acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: WALC, dr: WAL, fill: 'k4 s8 s8 Z4' },
  ],
});
// ISLE 5 "Starlight Lighthouse" — a mystery in D minor that opens into F
const m4A = 'o5 d4 a4 o6 d4. c8 | o5 b-2 f4 b-4 | o6 c4. d8 e4 g4 | o6 f2. r4 | o6 a4. g8 f4 e4 | o6 d4. e8 f4 d4 | o6 g4. f8 e4 d4 | o6 c+2. r4';
const m4B = 'o6 a4. g8 f4 c4 | o6 e4. f8 g2 | o6 f4. e8 d4 a4 | o6 b-2. r4 | o6 b-4. a8 g4 d4 | o6 e4. f8 g4 c4 | o6 a4 o7 c4 o6 a4 f4 | o6 e2 c+4 o5 a4';
const isle4 = echoI(wz({
  t16: 5, M: 16, scale: SC_Dm, ab: 50, loop: 1, lead: 'leadD',
  secs: [
    { ch: 'Dm Bb Gm A', m: null, acc: 'arp', bass: 'oom', v2: 'glock', d0: 'Z4 r4 r4 r4', dr: 'k4 g8 g8 x4 g8 g8', fill: 'k4 g8 g8 x8 x8 R4' },
    { ch: 'Dm Bb C Dm Dm Bb Gm A', m: m4A, vib: '~2,6', acc: 'arp', bass: 'walk', v2: 'glock', d0: MARC, dr: 'k8 g8 x8 g8 k8 g8 x8 g8', fill: MARF },
    { ch: 'F C Dm Bb Gm C F A', m: m4B, lead: 'horn', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: MARC, dr: MAR, fill: MARF },
    { ch: 'Dm Bb C Dm Dm Bb Gm A', m: m4A, acc: 'roll', bass: 'walk', v2: 'harm', saw: true, d0: MARC, dr: MAR, fill: MARF },
    { ch: 'F C Dm Bb Gm C F A', m: m4B, lead: 'tpt', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', sawV: 10, d0: MARC, dr: MAR, fill: 'k8 h8 s8 h8 S16 S16 S16 S16 Z4' },
  ],
}), 'vhorn');
// the sky pirate: a dark gallop in C minor
const mbA = 'o5 c8 c8 e-8 g8 o6 c8 o5 g8 e-8 g8 | o6 c4 e-4 d4 o5 b4 | o6 c8 c8 e-8 a-8 o7 c4 o6 a-4 | o6 g2 f8 e-8 d8 o5 b8 | o5 c8 c8 e-8 g8 o6 c8 o5 g8 e-8 g8 | o6 e-4 g4 f4 d4 | o6 e-8 f8 g8 a-8 g4 f4 | o6 d2 o5 b4 g4';
const mbB = 'o6 f4. g8 a-4 f4 | o6 c4. d8 e-4 c4 | o6 e-4. f8 g4 e-4 | o6 c2. r4 | o6 a-4. g8 f4 e-4 | o6 f4. e-8 d4 f4 | o6 g8 f8 e-8 d8 o5 b4 g4 | o5 b2 o6 d4 f4';
const boss = echoI(wz({
  t16: 4, M: 16, scale: SC_Cm, ab: 48, bb: 24, loop: 1, lead: 'tpt',
  secs: [
    { ch: 'Cm Ab G G', m: null, acc: 'roll', bass: 'walk', v2: 'guide', saw: true, sawI: 'sbrass', sawV: 10, d0: 'K4 K4 K4 K4', dr: 'K8 T8 T8 T8 K8 T8 T8 T8', fill: 'T16 T16 T16 T16 T16 T16 T16 T16 B4 R4' },
    { ch: 'Cm Cm Ab G Cm Cm Ab G', m: mbA, acc: 'roll', bass: 'walk', v2: 'guide', saw: true, sawI: 'sbrass', d0: RUNC, dr: RUN, fill: RUNF },
    { ch: 'Fm Fm Cm Cm Ab Bb G G', m: mbB, lead: 'horn', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', sawV: 10, d0: RUNC, dr: RUN, fill: RUNF },
  ],
}), 'vlead');
// AIRSHIP MULTIBALL: a racing anthem in E
const mmA = 'o5 b8 o6 e8 g+8 b8 o7 e4 o6 b4 | o6 a8 g+8 f+8 e8 c+4 e4 | o6 g+8 b8 g+8 e8 b4 g+4 | o6 f+2. r4 | o5 b8 o6 e8 g+8 b8 o7 e4 o6 b4 | o7 c+8 o6 b8 a8 g+8 a4 c+4 | o6 d+8 e8 f+8 g+8 a4 f+4 | o6 e2. r4';
const mb = echoI(wz({
  t16: 4, M: 16, scale: SC_E, ab: 52, loop: 1, lead: 'leadA',
  secs: [
    { ch: 'E A E B', m: null, acc: 'roll', bass: 'walk', v2: 'guide', saw: true, sawI: 'sbrass', d0: 'c+K4 r4 K4 r4', dr: RUN, fill: RUNF },
    { ch: 'E A E B E A B E', m: mmA, acc: 'roll', bass: 'walk', v2: 'glock', saw: true, d0: RUNC, dr: RUN, fill: RUNF },
    { ch: 'E A E B E A B E', m: mmA, lead: 'tpt', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', sawV: 10, d0: RUNC, dr: RUN, fill: RUNF },
  ],
}), 'vlead');
// the flight school: the meadow tune, unhurried
const train = wz({ t16: 7, M: 16, scale: SC_G, ab: 55, loop: 0, lead: 'lead', secs: [
  { ch: 'G C G D G C D G', m: m0A, vib: '~1,8', acc: 'arp', bass: 'oom', v2: 'glock', dr: 'k8 g8 x8 g8 k8 g8 x8 g8', fill: 'k8 g8 x8 g8 k8 g8 x8 g8' },
  { ch: 'Em Bm C G Am D G D7', m: m0B, vib: '~1,8', acc: 'arp', bass: 'oom', v2: 'guide', dr: 'k8 g8 x8 g8 k8 g8 x8 g8', fill: 'k8 g8 x8 g8 S8 S8 r4' }] });
// an island's chart card: POMPOM arrives (not looped)
const intro = {
  t16: 6, loop: false,
  P1: '@tpt v13 o5 a8 o6 d8 f+8 a8 o7 d4 r4 | o6 c+8 d8 e8 c+8 d4 r4',
  P2: '@acc v8 o5 f+8 a8 o6 d8 f+8 a4 r4 | o5 a8 o6 c+8 e8 a8 f+4 r4',
  T: '@tbass o2 d4 a4 d4 r4 | o2 a4 a4 d4 r4',
  V2: '@vstr v7 o4 f+1 | o4 e2 f+4 r4',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | S16 S16 S16 S16 S8 S8 c+K4 r4',
};
// SET SAIL: a bright fanfare as POMPOM casts off (not looped)
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 ~2,5 o5 f+8 a8 o6 d8 f+8 e4 d4 | o5 b8 o6 d8 g8 b8 a4 f+4 | o6 e8 f+8 g8 a8 b4 o7 c+4 | o7 d1',
  P2: '@acc v8 ' + gen('D G A D', '1.5.8.5.1.5.8.5.', 50),
  T: '@tbass o2 d2 a2 | o2 g2 d2 | o2 a2 a2 | o2 d1',
  V1: '@vhorn v10 o5 f+2 a2 | o5 g2 b2 | o5 a2 o6 c+2 | o5 f+1',
  V2: '@vstr v7 o4 d1 | o4 d1 | o4 c+1 | o4 d1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 k8 h8 s8 h8 | S16 S16 S16 S16 S16 S16 S16 S16 S8 S8 S8 S8 | c+K1',
};
// a ball lost: the tune falls away (not looped)
const drain = {
  t16: 7, loop: false,
  P1: '@leadF v12 o6 d8 c+8 c8 o5 b8 b-2 | o5 a1',
  T: '@tbass o2 g2 g2 | o2 d1',
  V2: '@vstr v6 o4 b-1 | o4 a1',
  drums: 'K4 r4 K4 r4 | r1',
};
// TILT
const tilt = {
  t16: 6, loop: false,
  P1: '@leadS v13 o4 c8 r8 c8 r8 c8 r8 c8 r8 | o3 b1',
  T: '@tbass o1 c1 | o1 c1',
  drums: 'S8 r8 S8 r8 S8 r8 S8 r8 | r1',
};
// CONTINUE?: the hook on its rope, closing
const cont = {
  t16: 6,
  P1: 'L @mute v10 o5 g8 r8 g8 r8 a-8 r8 g8 r8 | o5 f+4 r4 f+4 r4',
  T: 'L @tbass o2 c4 c4 c4 c4 | o1 b4 b4 b4 b4',
  V2: 'L @vstr v6 o4 e-1 | o4 d1',
  drums: 'L [x8 x8 x8 x8 x8 x8 x8 x8]2',
};
// GAME OVER: towed off into the storm
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 a4. g4. f4 | o5 e4. d4. c+4 | o4 b-2 o5 c+2 | o5 d1',
  T: '@tbass o2 d1 | o2 a1 | o1 g2 a2 | o2 d1',
  V2: '@vstr v6 o4 f1 | o4 e1 | o4 d2 e2 | o4 d1',
  drums: 'K8 K8 r4 r2 | K8 K8 r4 r2 | r1 | r1',
};
// the name entry
const entry = {
  t16: 7,
  P1: 'L @horn v9 ~3,4 o5 f+1 | o5 g1 | o5 f+1 | o5 e1',
  P2: 'L @pizz v8 ' + gen('D G D A', '1.5.8.5.1.5.8.5.', 50),
  T: 'L @tbass o2 d1 | o2 g1 | o2 d1 | o2 a1',
  drums: 'L [x8 x8 x8 x8 k8 x8 x8 x8]4',
};
// the ending at dawn: the title march, broad, on horns and strings
const ending = echoI(wz({
  t16: 8, M: 16, scale: SC_D, ab: 55, loop: 0, lead: 'horn',
  secs: [
    { ch: tA, m: tmA, acc: 'arp', bass: 'walk', v2: 'guide', saw: true, d0: MARC, dr: MAR, fill: MAR },
    { ch: tB, m: tmB, acc: 'roll', bass: 'walk', v2: 'harm', saw: true, d0: MARC, dr: MAR, fill: MARF },
    { ch: tA, m: tmA, lead: 'tpt', acc: 'roll', bass: 'walk', v2: 'harm', saw: true, sawI: 'sbrass', d0: MARC, dr: MAR, fill: MARF },
    { ch: 'D A D D', m: 'o6 f+1 | o6 e1 | o6 d1 | r1', lead: 'horn', acc: 'arp', bass: 'oom', v2: 'glock', d0: MARC, dr: 'r4 g8 g8 g8 g8 r4', fill: 'r4 r4 r4 r4' },
  ],
}), 'vhorn');

/* ---------------- sound effects ---------------- */
ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('sboing', { vol: [13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-20, -10, 0, 8, 14, 18, 20, 21, 22], duty: [2] });
ins('sring', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 19], arpLoop: 0, duty: [1] });
ins('sstamp', { vol: [15, 13, 10, 7, 4, 2, 0], arp: [0, 3, 6] });
ins('stype', { vol: [6, 3, 0], duty: [2] });
// the table's own: a flipper's solenoid clack, a bumper's pop, the spinner's whirr, the plunger's spring
ins('sflip', { vol: [13, 9, 5, 2, 0], arp: [0, 3, 6] });
ins('sbump', { vol: [15, 13, 11, 9, 7, 5, 3, 1, 0], pit: [0, -6, -12, -18], duty: [2, 1] });
ins('swhirr', { vol: [11, 10, 9, 10, 9, 8, 9, 8, 7, 8, 7, 6, 7, 6, 5, 6, 5, 4, 5, 4, 3, 2, 1, 0], arp: [0, 5, 0, 5], arpLoop: 0, duty: [1] });
ins('sspring', { vol: [8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-2], pitLoop: 0, duty: [2] });
ins('sknock', { vol: [15, 12, 8, 5, 2, 0], pit: [0, -24, -24], duty: [2] });
const SFX = {
  flip: { N: '@sflip #12 4', pri: 1 },
  thud: { N: '@sthud #12 6', pri: 0 },
  post: { A: '@sbeep v8 =88 2', pri: 0 },
  puff: { A: '@sboing v10 =72 10', pri: 2 },
  sling: { N: '@sthud #8 6', A: '@sbump v11 =76 6', pri: 2 },
  bump: { N: '@sflip #6 5', A: '@sbump v13 =84 8', pri: 2 },
  drop: { N: '@sthud #10 6', A: '@sknock v12 =60 6', pri: 2 },
  bank: { A: '@scoin =79 3 =84 3 =88 3 =91 3 =96 14', B: '@sring v10 =67 12', pri: 4 },
  lane: { A: '@sring v10 =79 8', pri: 2 },
  laneOff: { A: '@sbeep v6 =72 2', pri: 0 },
  bx: { A: '@scoin =72 3 =79 3 =84 3 =88 3 =91 3 =96 16', pri: 4 },
  kick: { N: '@scrash v12 #4 10', A: '@srise v12 =48 12', pri: 4 },
  outlane: { A: '@sfall v11 =60 18', pri: 3 },
  inlane: { A: '@sbeep v8 =84 3', pri: 1 },
  spin: { A: '@swhirr v11 =76 24', pri: 3 },
  orbit: { A: '@srise v11 =64 14', N: '@swhoosh #4 12', pri: 3 },
  combo: { A: '@scoin =84 3 =91 3 =96 3 =103 14', pri: 4 },
  rampUp: { A: '@srise v10 =55 20', pri: 2 },
  rampFail: { A: '@sfall v9 =67 12', pri: 2 },
  dock: { A: '@sclang v12 =72 14', N: '@sthud #6 8', pri: 4 },
  wire: { A: '@sring v8 =91 8', pri: 1 },
  saucer: { N: '@sthud #7 8', A: '@sring v10 =60 14', pri: 3 },
  award: { A: '@scoin =76 3 =83 3 =88 3 =95 14', pri: 4 },
  pop: { N: '@scrash v10 #3 10', A: '@sjump v11 =76 8', pri: 3 },
  gate: { A: '@sbeep v5 =60 2', pri: 0 },
  reset: { A: '@sbeep v8 =67 3 r2 @sbeep v8 =72 3', pri: 1 },
  lock: { A: '@sclang v13 =67 12 =79 20', N: '@sthud #4 10', pri: 5 },
  mb: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =88 4 =91 4 =96 24', N: '@scrash v12 #2 24', pri: 6 },
  jackpot: { A: '@scoin =84 3 =88 3 =91 3 =96 3 =100 3 =103 3 =108 24', N: '@scrash v12 #2 20', pri: 6 },
  hatch: { A: '@sclang v10 =60 10', pri: 3 },
  sailLit: { A: '@scoin =79 4 =84 4 =91 4 =96 20', B: '@bell v10 =67 30', pri: 5 },
  alarm: { A: '@sbeep v12 =72 8 r4 @sbeep v12 =67 8 r4 @sbeep v12 =72 8 r4 @sbeep v12 =67 8', pri: 5 },
  bombDrop: { A: '@sfall v9 =84 24', pri: 2 },
  boom: { N: '@scrash v14 #8 24', A: '@sdie v10 =48 20', pri: 4 },
  bossHit: { N: '@scrash v13 #5 14', A: '@sclang v12 =55 10', pri: 5 },
  bossDown: { N: '@scrash v15 #9 40', A: '@sdie v13 =60 40', pri: 7 },
  drain: { A: '@sfall v10 =55 16', pri: 3 },
  saved: { A: '@sboing v12 =67 12 =79 12', pri: 4 },
  extra: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =88 4 =91 4 =96 20', B: '@bell v11 =84 30', pri: 6 },
  lit: { A: '@sring v11 =84 10', pri: 3 },
  nudge: { N: '@sthud #13 8', pri: 2 },
  warn: { A: '@sbeep v12 =55 8 r4 @sbeep v12 =55 8', pri: 5 },
  tilt: { A: '@sbeep v13 =43 40', N: '@scrash v12 #10 30', pri: 7 },
  serve: { A: '@sknock v8 =48 4', pri: 1 },
  pull: { A: '@sspring v6 =40 4', pri: 0 },
  launch: { N: '@swhoosh #4 14', A: '@srise v11 =52 14', pri: 3 },
  whoosh: { N: '@swhoosh #3 14', pri: 2 },
  page: { N: '@swhoosh #6 8', pri: 1 },
  stamp: { N: '@sstamp #10 8', B: '@stan v14 =33 10', pri: 4 },
  type: { A: '@stype v5 =88 2', pri: 0 },
  total: { A: '@scoin =79 3 =84 3 =91 16', pri: 3 },
  ok: { A: '@scoin =76 4 =83 4 =88 14', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  empty: { A: '@sbeep v9 =52 4 r2 @sbeep v9 =52 4', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
};
window.SkyMusic = { insts: I, songs: { title, story, select, isle0, isle1, isle2, isle3, isle4, boss, mb, train, intro, clear, drain, tilt, cont, over, entry, ending }, sfx: SFX };
})();
