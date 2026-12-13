/* BORROWED TIME — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-borrowed-spec.md §Sound.
   A noir score: a muted trumpet over a walking bass and brushes for the title, a hard-driving minor street theme for
   Ash Avenue, a rotor-beat for BLACK WING; the jingles are a clock — ticking, stopping, winding up again.
   The instruments and arranging helpers are shared with DEMOLITION DROP / HANDS UP! (copied; keep them in step
   when one is fixed). Every song's channels add up to the same length (tools/bitbox-music-check.js borrowed). */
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
   The score of BORROWED TIME
   - "Borrowed Time" (title, C minor): a muted trumpet over a walking bass, vibes and brushes. Rain on the glass.
   - "Ash Avenue" (stage 1, D minor, A-B): a hard, driving street theme; the B half climbs like a chase.
   - "Black Wing" (the hearse and the gunship, F minor): a rotor beat, brass on top, the bass hammering eighths.
   ===================================================================================================== */
ins('braam', Object.assign(sus([4, 7, 10, 13, 15, 14, 13, 12, 12, 11, 11, 10, 10, 10, 9], [6, 4, 3, 2, 1, 0])));   // low brass swell (saw)
ins('vibe', { vol: [12, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], duty: [0], pit: [0, 0, 0, 0, 1, 1, 0, 0, -1, -1], pitLoop: 0 });   // a vibraphone: soft, with a slow shimmer
const pad = (ch, b, v) => '@vstr v' + (v || 6) + ' ' + gen(ch, '3---------------', b || 62);

const TT = 'Cm Cm7 Abmaj7 G7 Cm Fm7 Ddim G7';
const ttM = 'o5 g4. f8 e-4 d8 c8 | d4 e-8 f8 g2 | a-4. g8 f4 e-8 c8 | d2 r4 b8 o6 d8 | ' +
  'o6 c4. o5 b-8 a-4 g8 f8 | a-4 g8 f8 e-2 | f4 e-8 d8 c4 a-4 | g2 r2';
const title = {
  t16: 8,
  P1: 'L @mute v12 ' + ttM,
  P2: '@vibe v7 ' + gen(TT, '1..5..8..5..3...', 60),
  T: '@tbass ' + bassline(TT, '1---3---5---a---', 31),
  V2: pad(TT, 58, 5),
  drums: 'L [k8 h16 h16 x8 h8 k8 h16 h16 x8 h8]8',
};

const A1 = 'Dm Dm Bb C Dm Dm Gm A', B1 = 'Gm Gm Dm Dm Bb C A A';
const a1 = 'o5 d8 f8 a8 d8 o6 c8 o5 a8 f8 a8 | g8 f8 e8 f8 d4 r4 | b-8 o6 d8 f8 d8 c8 o5 a8 g8 e8 | f4 e8 d8 c4 r4 | ' +
  'd8 f8 a8 d8 o6 c8 o5 a8 o6 d8 f8 | e8 d8 c8 o5 a8 a4 g8 f8 | g8 b-8 o6 d8 o5 b-8 a8 g8 f8 e8 | c+8 e8 a8 o6 c+8 e4 r4';
const b1 = 'o5 g4. a8 b-4 a8 g8 | f4. e8 d4 r4 | a4. b-8 o6 c4 d8 c8 | o5 a2 r4 a8 b-8 | ' +
  'o6 d4. c8 o5 b-4 a8 g8 | o6 e4. d8 c4 o5 b-8 a8 | o5 a8 o6 c+8 e8 a8 e8 c+8 o5 a8 g8 | o5 a4 r4 o6 c+4 e4';
const S1 = A1 + ' ' + B1;
const st1 = {
  t16: 6,
  P1: 'L @leadD v13 ' + a1 + ' | @leadAD ' + b1,
  P2: '@acc v8 ' + gen(S1, '1.5.8.5.1.5.8.5.', 50),
  T: '@tbass ' + bassline(S1, '1.18.15.1.18.5.8', 26),
  V1: '@vstac v6 ' + gen(S1, '..3.5...3.5...3.', 62),
  V2: pad(S1, 60),
  S: '@sbrassS v10 ' + gen(S1, '1.......1..1....', 38),
  drums: 'L [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 S16 S16 S16 S16 R4 [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16',
};

const BW = 'Fm Fm Db Eb Fm Fm Db C';
const bwM = 'o5 f8. f8. a-8 o6 c4 o5 b-8 a-8 | g8. a-8. b-8 o6 c2 | d-8. c8. o5 b-8 a-4 f4 | g8. a-8. b-8 o6 e-2 | ' +
  'o5 f8. f8. a-8 o6 c4 o5 b-8 a-8 | o6 f4 e-8 c8 o5 b-4 a-4 | a-8. b-8. a-8 f4 d-4 | e4 g4 o6 c4 o5 b-8 g8';
const boss = {
  t16: 5,
  P1: 'L @tpt v14 ' + bwM + ' | @leadAD v13 ' + bwM,
  P2: '@acc v8 ' + gen(BW + ' ' + BW, '1.5.1.5.1.5.8.5.', 53),
  T: '@tbass ' + bassline(BW + ' ' + BW, '1111111111111515', 29),
  V1: '@vstac v6 ' + gen(BW, '..3..3..3..3.3.3', 64) + ' @vhorn v9 ' + gen(BW, '3-------5-------', 64),
  V2: pad(BW + ' ' + BW, 60),
  S: '@braam v12 ' + gen(BW + ' ' + BW, '1-------1-------', 41),
  drums: 'L [K8 h16 h16 B8 h16 h16 K8 K8 B8 h8]15 K8 h16 h16 B8 h16 h16 B16 B16 B16 B16 R4',
};

// the stage card: the heart is wound — ticks, a thump, then the brass
const start = {
  t16: 6, loop: false,
  P1: 'r1 | @tpt v14 o5 c8 e-8 g8 o6 c4. r4 | o5 b4 o6 d4 c2',
  T: 'r1 | @tbass o2 c2 g2 | o2 g2 c2',
  V1: 'r1 | @vhorn v10 o5 e-4 g4 o6 c2 | o5 g4 b4 o6 c2',
  V2: 'r1 | @vstr v7 o4 g1 | o4 g1',
  drums: 'x4 x4 x4 K4 | K8 r8 K8 r8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 c4',
};
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 o5 c8 e-8 g8 o6 c8 o5 b-8 g8 f8 g8 | a-8 o6 c8 o5 b-8 g8 o6 e-4 d4 | o6 c1',
  T: '@tbass o2 c2 g2 | o2 a-2 g2 | o2 c1',
  V1: '@vhorn v10 o5 g2 e-2 | o5 c2 b2 | o5 g1',
  V2: '@vstr v7 o4 e-1 | o4 f1 | o4 g1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16 | c4 r4 r2',
};
const miss = {
  t16: 7, loop: false,
  P1: '@leadF v12 o5 c8 o4 b8 b-8 a8 a-2 | o4 g1',
  T: '@tbass o2 c2 o1 b2 | o1 g1',
  V2: '@vstr v6 o4 e-1 | o4 d1',
  drums: 'K4 r4 r2 | r1',
};
// CONTINUE?: a clock ticking in a rainy alley
const cont = {
  t16: 8,
  P1: 'L @mute v10 o5 c8 r8 c8 r8 d8 r8 c8 r8 | o4 b4 r4 b4 r4',
  T: '@tbass o2 c4 c4 c4 c4 | o1 g4 g4 g4 g4',
  V2: '@vstr v6 o4 e-1 | o4 d1',
  drums: 'L [x8 x8 x8 x8 x8 x8 x8 x8]2',
};
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 c4. o4 b-4. a-4 | o4 g4. f4. e-4 | o4 c1',
  T: '@tbass o2 a-1 | o2 g1 | o1 c1',
  V2: '@vstr v6 o4 e-1 | o4 d1 | o3 g1',
  drums: 'K8 K8 r4 r2 | K8 K8 r4 r2 | r1',
};
const entry = {
  t16: 7,
  P1: 'L @horn v9 ~3,4 o5 e-1 | o5 d1 | o5 c1 | o4 b1',
  P2: '@pizz v8 ' + gen('Cm Bb Ab G', '1.5.8.5.1.5.8.5.', 45),
  T: '@tbass o2 c1 | o1 b-1 | o1 a-1 | o1 g1',
  drums: 'L [x8 x8 x8 x8 k8 x8 x8 x8]4',
};
const allclear = {
  t16: 7, loop: false,
  P1: '@tpt v14 ~2,5 o5 c4. e-4. g4 | o6 c4. o5 b-4. g4 | o6 c1 | o6 c1',
  T: '@tbass o2 c2 a-2 | o2 b-2 g2 | o2 c1 | o2 c1',
  V1: '@vhorn v10 o5 g2 o6 c2 | o5 f2 g2 | o5 g1 | o5 g1',
  V2: '@vstr v7 o4 e-1 | o4 f1 | o4 g1 | o4 g1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16 | c4 r4 r2 | r1',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('sshot', { vol: [12, 9, 6, 3, 0], duty: [1], pit: [0, -12, -24] });
ins('sgat', { vol: [10, 6, 2, 0], duty: [2] });
ins('swhistle', Object.assign(sus([6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 0]), { duty: [1], arp: [0, 4, 0, 4], arpLoop: 0 }));
ins('sbang', { vol: [15, 15, 13, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 1, 2, 3, 4, 5] });          // a revolver's crack
ins('sthump', { vol: [15, 13, 10, 6, 3, 0], pit: [0, -6, -12, -18] });                              // the heart (triangle)
ins('scaw', { vol: [11, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [0, 2, 3, 2, 0, -2, -4, -6], duty: [0, 1], dutyLoop: 0 });
const SFX = {
  jump: { A: '@sjump =60 14', pri: 1 },
  land: { N: '@sthud v7 #11 5', pri: 0 },
  shot: { N: '@sbang v13 #4 10', A: '@sshot =60 6', pri: 1 },
  shot2: { N: '@sbang v10 #5 8', pri: 1 },
  slide: { N: '@swhoosh #5 14', pri: 1 },
  eshot: { N: '@sgat v10 #6 5', A: '@sshot v8 =72 5', pri: 1 },
  shotgun: { N: '@scrash v12 #7 16', A: '@sshot v9 =55 8', pri: 2 },
  snipe: { N: '@sbang #2 14', A: '@sshot =67 10', pri: 3 },
  gatling: { N: '@sgat v12 #4 4', A: '@sgat v8 =60 3', pri: 1 },
  huh: { A: '@stone v9 =72 3 =79 8', pri: 1 },
  scream: { A: '@sdrop v11 =81 16', N: '@sthud #7 6', pri: 2 },
  scream2: { A: '@sdrop v11 =86 20', N: '@scrash v9 #6 12', pri: 2 },
  ouch: { A: '@sclang v12 =84 10', N: '@scrash v9 #6 8', pri: 4 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  beat: { B: '@sthump v15 =33 8', pri: 3 },
  lbstart: { A: '@sdie v12 =72 40', B: '@sthump v15 =28 12', N: '@scrash v10 #9 20', pri: 5 },
  revive: { A: '@scoin =72 3 =79 3 =84 3 =91 3 =96 16', B: '@sthump v15 =36 8', pri: 5 },
  watch: { A: '@scoin =84 3 =91 3 =96 12', pri: 3 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  tink: { A: '@stone v7 =91 3', pri: 0 },
  thunk: { N: '@sthud v9 #8 5', pri: 0 },
  clang: { A: '@sclang v10 =72 10', N: '@sthud #4 4', pri: 1 },
  crash: { N: '@scrunch #8 14', A: '@stone v9 =55 3 =50 6', pri: 2 },
  glass: { N: '@scrunch v11 #1 12', A: '@stone v8 =96 3 =91 3 =98 5', pri: 2 },
  boom1: { N: '@scrash v11 #12 18', pri: 2 },
  boom2: { N: '@scrash #15 40', B: '@stan v15 =24 24', pri: 4 },
  bigboom: { N: '@scrash #15 70', B: '@stan v15 =20 40', pri: 5 },
  rocket: { N: '@snoise v10 #3 18', A: '@srise v8 =48 10', pri: 2 },
  throw: { N: '@swhoosh #6 10', pri: 1 },
  fire: { N: '@snoise v9 #2 24', pri: 2 },
  leap: { A: '@sjump v9 =67 10', N: '@swhoosh v7 #4 8', pri: 1 },
  creak: { A: '@stone v7 =55 6 =57 10', pri: 1 },
  light: { A: '@srise v8 =60 18', pri: 2 },
  coffin: { N: '@sthud #8 6', A: '@sclang v9 =48 12', pri: 3 },
  screech: { A: '@swhistle v9 =91 28', N: '@snoise v8 #1 28', pri: 3 },
  rotor: { N: '@snoise v9 #12 40', pri: 2 },
  rope: { N: '@swhoosh v7 #3 20', pri: 1 },
  train: { N: '@snoise v6 #10 70', pri: 0 },
  thunder: { N: '@snoise v5 #14 90', pri: 0 },
  raven: { A: '@scaw v10 =79 10 r4 @scaw v9 =76 12', pri: 2 },
  count: { A: '@scoin v9 =88 3', pri: 1 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  stamp: { N: '@sthud #12 6', B: '@stan v14 =29 10', pri: 3 },
  wind: { A: '@sclang v8 =91 3 r3 @sclang v8 =93 3 r3 @sclang v8 =95 3', pri: 2 },
  bell: { A: '@sclang v12 =67 30', B: '@stan v12 =43 30', pri: 3 },
};
window.BorrowedMusic = { insts: I, songs: { title, st1, boss, start, clear, miss, cont, over, entry, allclear }, sfx: SFX };
})();
