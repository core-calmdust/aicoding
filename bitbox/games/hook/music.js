/* HOOK & LADDER — music and sound effects (BITBOX chip: 2A03 + VRC6).
   Scored like a film, driven by rhythm (see the note above the songs): P1 horn / trumpet motifs · P2 string ostinato ·
   T bass · N/D orchestral percussion · V1 second horn in open fifths (harmO) · V2 sustained high strings · S low brass.
   Every song's channels must add up to the same length (tools/bitbox-music-check.js hook checks it). */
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
// film-score voices (2026-12-12 rewrite): horn (soft swell, 50% duty), trumpet (brighter attack), muted trumpet,
// string spiccato / pizzicato / legato, VRC6 horn and sustained strings, a short VRC6 spiccato, saw low brass
ins('horn', Object.assign(sus([5, 8, 10, 11, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 3, 2, 1, 0]), { duty: [2] }));
ins('tpt', Object.assign(sus([10, 13, 14, 13, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]), { duty: [1, 1, 2, 2, 1], dutyLoop: 4 }));
ins('tptS', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1, 1, 2] });   // marcato trumpet (staccato quarters)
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
   The score of HOOK & LADDER. A film score driven by rhythm, not by tunes (こあ2 2026-12-12:「映画のテーマ曲みたいに」
   「メロディアスだけどメロメロしてない曲調」「メロディというよりリズムの映画的な曲」「どの曲もバリエーションを意識して」):
   - every cue is built on its own rhythmic cell, and no two cues share one: the title's dotted taiko march, STAGE 1's
     3-3-3-3-4 accents, STAGE 2's shuffle, STAGE 3's 12/8 lilt, STAGE 4's 3-3-2-3-3-2 pulse, STAGE 5's tom drive and
     8th-note low brass, the boss's 3-3-2 hammer over taiko 16ths, the final's gallop, the parade snare of TRAINING,
     the clock of the story, the brushed two-beat of the name entry;
   - the brass plays short motifs locked to that rhythm, not long singing lines, with no vibrato;
   - the second horn doubles in open fifths and octaves (harmO), never in sweet parallel thirds;
   - strings, low brass and bass play the rhythm; the high strings hold a bare fifth;
   - percussion is orchestral (taiko / timpani, heavy bass drum, snare rolls, toms, cymbal swells).
   The main theme ("Ladder 9", a dotted call D–A) returns in the dispatch sting, STAGE 5, the final (in minor), the
   floor-clear and all-clear cues and the ending.
   ===================================================================================================== */
const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
// harmO(): a second brass voice in open intervals — for each note of a written tune, the fifth, fourth or octave below
// that belongs to the chord sounding there (the octave when neither does)
function harmO(src, chart) {
  const TL = timeline(chart); let o = 4, s = 0, out = '';
  for (const tok of src.trim().split(/\s+/)) {
    let m;
    if ((m = /^o(\d)$/.exec(tok))) { o = +m[1]; continue; }
    if ((m = /^([a-g])([+\-]?)(\d+)(\.*)$/.exec(tok))) {
      const p = 12 * (o + 1) + NOTE_PC[m[1]] + (m[2] === '+' ? 1 : m[2] === '-' ? -1 : 0), steps = 16 / +m[3] * (m[4] ? 1.5 : 1);
      const ch = TL[Math.min(TL.length - 1, Math.floor(s + 1e-6))], tones = ch.iv.map(i => (ch.pc + i) % 12);
      const q = [p - 7, p - 5, p - 12].find(x => tones.includes(((x % 12) + 12) % 12)) || p - 12;
      out += ` =${q} ${m[3]}${m[4]}`; s += steps; continue;
    }
    if ((m = /^[r^](\d+)(\.*)$/.exec(tok))) { s += 16 / +m[1] * (m[2] ? 1.5 : 1); out += ' ' + tok; continue; }
    out += ' ' + tok;
  }
  return out;
}
// gen12(): like gen(), in 12/8 — 12 triplet-8th steps a bar (the song's t16 must be a multiple of 3)
const LEN12 = { 1: '12', 2: '6', 3: '4', 4: '3', 6: '2', 12: '1' };
function len12(n) { const out = []; let first = true; while (n > 0) { let k = 12; while (!LEN12[k] || k > n) k--; out.push((first ? '' : '^') + LEN12[k]); first = false; n -= k; } return out.join(' '); }
function gen12(chart, pats, base) {
  const B = bars(chart); let out = '';
  B.forEach((cs, bi) => {
    const pat = (Array.isArray(pats) ? pats[bi % pats.length] : pats).replace(/\s/g, '');
    if (pat.length !== 12) throw new Error('12/8 pattern needs 12 steps: ' + pat);
    let i = 0;
    while (i < 12) {
      const c = pat[i]; let n = 1; while (i + n < 12 && pat[i + n] === '-') n++;
      if (c === '.' || c === '-') { let m = 1; while (i + m < 12 && pat[i + m] === '.') m++; out += ` r${len12(m)}`; i += m; continue; }
      const ch = cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 12))];
      const root = base + ((ch.pc - base % 12 + 24) % 12);
      out += ` =${root + { 1: 0, 3: ch.iv[1], 5: ch.iv[2], 8: 12 }[c]} ${len12(n)}`; i += n;
    }
  });
  return out;
}
const dsec = (n, bar, fill) => `[${bar}]${n - 1} ${fill} |`;
const ROLL = 'S16 S16 S16 S16 S16 S16 S16 S16', ROLL4 = 'S16 S16 S16 S16';

/* MAIN TITLE — "Ladder 9" (D major, 112 bpm). Cell: the dotted taiko march (DUM-da DUM DUM DUM-da DUMM). The horns'
   call answers it in the same rhythm — D, the A above, the A below — over the film cadence Bb–C–D.
   intro 4 · A 8 · B 8 → A */
const TT_I = 'D D Bb|C D';
const TT_A = 'D Bb C D D Bb C|A A';
const TT_B = 'G A Bm G G A Bb|C D';
const ttA = 'o5 d8. d16 a4 r8 o4 a8 o5 d8 e8 | o5 f4 d8. d16 b-4 r4 | o5 g8. g16 e8 g8 o6 c4 r4 | o5 a2 r8 f+8 a8 o6 d8 |' +
  'o6 d8. d16 o5 a4 r8 a8 g8 f+8 | o5 f4 b-8. b-16 o6 d4 r4 | o6 c8. c16 o5 g8 e8 a4 o6 c+4 | o5 e4 r8 e8 a4 r4 |';
const ttB = 'o5 b8 r8 b8 r8 o6 d8. d16 o5 b4 | o5 a8 r8 a8 r8 o6 c+8. c+16 e4 | o6 d8. d16 o5 b8 f+8 b4 r4 | o5 g8. a16 b8 o6 d8 g4 r4 |' +
  'o6 d8 r8 d8 r8 d8. e16 d8 o5 b8 | o6 c+8 r8 c+8 r8 c+8. d16 e4 | o6 d4 r8 d8 e4 r8 e8 | o6 f+4 r8 d8 o5 a4 r4 |';
const TAIKO = 'T8. T16 T8 T8 T8. T16 T4';
const title = {
  t16: 8,
  P1: '@horn v13 r1 r1 r1 r1 L ' + ttA + ' @tpt v14 ' + ttB,
  P2: '@str v8 ' + gen(TT_I + ' ' + TT_A, '1.11.11.1.11.11.', 50) + ' v9 ' + gen(TT_B, '8.11.11.8.11.11.', 50),
  T: '@tbass ' + bassline(TT_I + ' ' + TT_A + ' ' + TT_B, '1--1----1--1----', 38),
  V1: '@vhorn v8 ' + gen(TT_I, '5---------------', 50) + ' v10 ' + harmO(ttA + ttB, TT_A + ' ' + TT_B),
  V2: '@vstr v7 ' + gen(TT_I + ' ' + TT_A + ' ' + TT_B, '5-------8-------', 50),
  S: '@sbrassS v11 ' + gen(TT_I + ' ' + TT_A + ' ' + TT_B, '1--1----1--1----', 38),
  drums: `[${TAIKO}]3 T8 T8 T8 T8 ${ROLL4} Z4 |` + 'c+K8. T16 T8 T8 K8. T16 T4 | ' + dsec(7, 'K8. T16 T8 T8 K8. T16 T4', 'T8 T8 T8 T8 ' + ROLL4 + ' S8 S8') +
    'c+K8. T16 B8 T8 K8. T16 B4 | ' + dsec(7, 'K8. T16 B8 T8 K8. T16 B4', ROLL + ' S8 S8 Z4'),
};

/* STAGE START — the dispatch: a snare roll, then the main call in hits (D–A, A–D) and the tutti chord stab */
const start = {
  t16: 6, loop: false,
  P1: '@tpt v14 r2. o4 a8. o5 d16 | o5 a8 r8 a8 r8 o6 d8. c+16 d4 | o6 d8 r8 d8 r8 d4 r4',
  P2: '@str v8 ' + gen('A D D', ['1111111111111111', '1.1.1.1.8.8.8.8.', '8.8.8.8.1.......'], 57),
  T: '@tbass o2 a1 | o3 d8 r8 d8 r8 d8. d16 d4 | o3 d8 r8 d8 r8 d4 r4',
  V1: '@vhorn v11 r2. o4 d8. a16 | o5 d8 r8 d8 r8 a8. f+16 a4 | o5 a8 r8 a8 r8 a4 r4',
  V2: '@vstr v8 o4 e1 | o4 a1 | o4 a4 r2.',
  S: '@sbrassS v12 o3 a8 r8 a8 r8 a8 r8 a8 a8 | o3 d8 r8 d8 r8 d8. d16 d4 | o3 d8 r8 d8 r8 d4 r4',
  drums: ROLL + ' S16 S16 S16 S16 Z4 | c+K8 r8 K8 r8 K8. T16 T4 | c+K8 r8 K8 r8 c+T4 r4',
};

/* STAGE 1 — "First Alarm" (E minor, 128 bpm). Cell: straight 16ths accented 3-3-3-3-4 — strings run the 16ths, the
   low brass, bass and heavy drum hit the accents together, the horns stab the same accents; the B strain lengthens
   them to dotted 8ths. intro 2 · A 8 · B 8 → A */
const E1_I = 'Em Em';
const E1_A = 'Em C D Em Em C D B';
const E1_B = 'C D Bm Em C D B B';
const e1A = 'o5 e16 r8 e16 r8 g16 r8 e16 r8 b4 | o5 e16 r8 e16 r8 g16 r8 e16 r8 o6 c4 | o5 f+16 r8 f+16 r8 a16 r8 f+16 r8 o6 d4 | o5 b8. g8. e8. r8. r4 |' +
  'o5 b16 r8 b16 r8 a16 r8 g16 r8 e4 | o5 g16 r8 g16 r8 e16 r8 g16 r8 o6 c4 | o5 a16 r8 a16 r8 f+16 r8 a16 r8 o6 d4 | o5 b8. f+8. d+8. f+8. b4 |';
const e1B = 'o6 c8. c8. o5 g8. e8. g4 | o6 d8. d8. o5 a8. f+8. a4 | o6 d8. d8. o5 b8. f+8. b4 | o5 e8. g8. b8. o6 e8. r4 |' +
  'o6 e8. e8. c8. o5 g8. o6 c4 | o6 f+8. f+8. d8. o5 a8. o6 d4 | o6 d+8. d+8. o5 b8. f+8. b4 | o5 b16 r8 b16 r8 b16 r8 b16 r8 r4 |';
const ACC = 'K16 r16 r16 K16 r16 r16 K16 r16 r16 K16 r16 r16 B4', ACC_T = 'K16 T16 T16 K16 T16 T16 K16 T16 T16 K16 T16 T16 B4';
const st1 = {
  t16: 7,
  P1: '@tpt v13 r1 r1 L ' + e1A + ' v14 ' + e1B,
  P2: '@str v8 ' + gen(E1_I + ' ' + E1_A + ' ' + E1_B, '8111111111111111', 52),
  T: '@tbass q6 ' + bassline(E1_I + ' ' + E1_A + ' ' + E1_B, '1..1..1..1..1---', 40),
  V1: '@vhorn v8 ' + gen(E1_I, '5..5..5..5..5---', 52) + ' v10 ' + harmO(e1A + e1B, E1_A + ' ' + E1_B),
  V2: '@vstr v7 ' + gen(E1_I + ' ' + E1_A + ' ' + E1_B, '5---------------', 52),
  S: '@sbrassS v12 ' + gen(E1_I + ' ' + E1_A + ' ' + E1_B, '1..1..1..1..1---', 40),
  drums: ACC + ' | K16 r16 r16 K16 r16 r16 K16 r16 r16 K16 r16 r16 Z4 |' +
    'c+' + ACC + ' | ' + dsec(7, ACC, 'K16 K16 K16 B16 B16 B16 K16 K16 K16 B16 B16 B16 ' + ROLL4) +
    'c+' + ACC_T + ' | ' + dsec(7, ACC_T, ROLL + ' S8 S8 Z4'),
};

/* STAGE 2 — "After Hours" (D minor, 112 bpm). The department store after closing, a caper. Cell: the shuffle
   (dotted 8th + 16th): pizzicato strings and a muted trumpet both lilt in it, brushes of rim over taiko, and the
   trumpet's own echo down the empty aisles. intro 2 · A 8 · B 8 → A */
const F2_I = 'Dm Dm';
const F2_A = 'Dm Dm Bb A Dm Dm Gm A';
const F2_B = 'Bb C Dm Dm Bb C A A';
const f2A = 'o5 d8. f16 a8. f16 d4 r4 | o5 a8. g+16 a8. o6 c16 d4 r4 | o5 d8. f16 b-8. f16 d4 r4 | o5 c+8. e16 a8. e16 c+4 r4 |' +
  'o5 f8. a16 o6 d8. o5 a16 f4 r4 | o6 d8. c16 o5 a8. g16 f4 r4 | o5 g8. b-16 o6 d8. o5 b-16 g4 r4 | o5 e8. c+16 o4 a8. o5 c+16 e4 r4 |';
const f2B = 'o5 f4 r8. f16 b-4 r4 | o5 g4 r8. g16 o6 c4 r4 | o5 a4 r8. a16 o6 d4 r4 | o6 d8. c16 o5 a8. f16 d4 r4 |' +
  'o6 d4 r8. d16 f4 r4 | o6 e4 r8. e16 g4 r4 | o6 c+8. o5 a16 e8. a16 o6 c+4 e4 | o5 a8. e16 c+8. e16 a4 r4 |';
const SHUF = 'T8. x16 x8. x16 T8. x16 x8. x16';
const st2 = {
  t16: 8,
  P1: '@mute v12 r1 r1 L ' + f2A + ' @tpt v12 ' + f2B,
  P2: '@pizz v10 ' + gen(F2_I + ' ' + F2_A + ' ' + F2_B, '1--51--58--51--3', 50),
  T: '@tbass q5 ' + bassline(F2_I + ' ' + F2_A + ' ' + F2_B, '1--.5--.8--.5--.', 38),
  V1: '',
  V2: '@vstr v6 ' + gen(F2_I + ' ' + F2_A + ' ' + F2_B, '5---------------', 50),
  S: '@sbrassS v9 ' + gen(F2_I + ' ' + F2_A, '1...............', 38) + ' v11 ' + gen(F2_B, '1.......1.......', 38),
  drums: dsec(2, SHUF, 'T8. x16 x8. x16 ' + ROLL4 + ' Z4') + dsec(8, SHUF, 'T8. x16 x8. x16 ' + ROLL4 + ' S8 S8') +
    dsec(8, 'K8. x16 B8. x16 K8. x16 B8. x16', ROLL + ' S8 S8 Z4'),
  echo: [['V1', 'P1', 16, 6, 0, 'vecho']],
};

/* STAGE 3 — "Grand Ballroom" (G minor, 12/8, 150 bpm). The burning ballroom as a dark dance: everything in triplets
   — the strings' long-short lilt, the horns' calls, the taiko — a waltz that has caught fire.
   intro 2 · A 8 · B 8 → A */
const G3_I = 'Gm Gm';
const G3_A = 'Gm Eb Bb F Gm Eb Cm D';
const G3_B = 'Eb Bb Cm Gm Eb Bb Cm|D D';
const g3A = 'o5 g6 g12 b-6 a12 g4 d4 | o5 g6 g12 b-6 g12 e-4 r4 | o5 f6 f12 b-6 f12 d4 r4 | o5 a6 a12 o6 c6 o5 a12 f4 r4 |' +
  'o5 d6 d12 g6 a12 b-4 g6 d12 | o5 g6 g12 b-6 o6 c12 e-4 r4 | o6 c6 c12 o5 g6 e-12 c4 r4 | o5 d6 f+12 a6 f+12 d4 r4 |';
const g3B = 'o5 b-4 b-6 b-12 o6 e-4 r4 | o6 d4 d6 d12 o5 b-4 r4 | o6 c4 c6 e-12 c4 r4 | o5 g12 a12 b-12 o6 d4 o5 b-12 a12 g12 d4 |' +
  'o5 b-4 b-6 b-12 o6 e-4 r4 | o6 f4 f6 d12 o5 b-4 r4 | o6 e-6 e-12 c4 d6 d12 f+4 | o6 d12 d12 d12 d4 r2 |';
const LILT = 'T6 T12 x6 x12 T6 T12 x6 x12', LILT_K = 'K6 T12 B6 T12 K6 T12 B6 T12', ROLL12 = 'S12 S12 S12 S12 S12 S12';
const st3 = {
  t16: 6,
  P1: '@horn v13 r1 r1 L ' + g3A + ' @tpt v13 ' + g3B,
  P2: '@str v8 ' + gen12(G3_I + ' ' + G3_A + ' ' + G3_B, '1-11-55-88-5', 43),
  T: '@tbass ' + gen12(G3_I + ' ' + G3_A + ' ' + G3_B, '1--1--5--1--', 43),
  V1: '@vhorn v8 ' + gen(G3_I, '5---------------', 55) + ' v10 ' + harmO(g3A + g3B, G3_A + ' ' + G3_B),
  V2: '@vstr v7 ' + gen(G3_I + ' ' + G3_A + ' ' + G3_B, '5-------8-------', 55),
  S: '@sbrassS v10 ' + gen12(G3_I + ' ' + G3_A + ' ' + G3_B, '1-----1--1--', 43),
  drums: dsec(2, LILT, 'T6 T12 x6 x12 ' + ROLL12) + dsec(8, LILT, 'T6 T12 T6 T12 ' + ROLL12) + dsec(8, LILT_K, ROLL12 + ' ' + ROLL12),
};

/* STAGE 4 — "Toxic Ascent" (F# minor, 128 bpm). The chemical plant as a thriller. Cell: 3-3-2-3-3-2 — the horns
   repeat one note in it, a ticking string pulse runs 16ths under, the Phrygian G leans on F#; the B strain stretches
   the cell into slow dotted quarters over the drone. intro 2 · A 8 · B 8 → A */
const H4_I = 'F#m G';
const H4_A = 'F#m G F#m G Bm C#7 F#m C#7';
const H4_B = 'D C#7 Bm C#7 D C#7 F#m|G C#7';
const h4A = 'o5 c+8. c+8. c+8 c+8. c+8. c+8 | o5 d8. d8. d8 d8. d8. d8 | o5 c+8. c+8. c+8 f+8. f+8. f+8 | o5 g8. g8. g8 d8. d8. o4 b8 |' +
  'o5 f+8. f+8. f+8 d8. d8. d8 | o5 g+8. g+8. g+8 e+8. e+8. c+8 | o5 a8. a8. a8 f+8. f+8. c+8 | o5 g+2 r2 |';
const h4B = 'o5 a4. f+4. d4 | o5 g+4. e+4. c+4 | o5 f+4. d4. o4 b4 | o4 b4. o5 c+4. e+4 | o6 d4. o5 a4. f+4 | o5 g+4. b4. g+4 | o5 a2 b4 d4 | o5 g+1 |';
const TICK = 'T16 r16 r16 T16 r16 r16 x8 T16 r16 r16 T16 r16 r16 x8', TICK_K = 'K16 r16 r16 T16 r16 r16 B8 K16 r16 r16 T16 r16 r16 B8';
const st4 = {
  t16: 7,
  P1: '@horn v12 r1 r1 L ' + h4A + ' v13 ' + h4B,
  P2: '@str v6 ' + gen(H4_I + ' ' + H4_A + ' ' + H4_B, '1111111111111111', 54),
  T: '@tbass ' + bassline(H4_I + ' ' + H4_A + ' ' + H4_B, '1---------------', 42),
  V1: '@vstac v7 ' + gen(H4_I + ' ' + H4_A, '8..8..8.8..8..8.', 54) + ' @vhorn v10 ' + harmO(h4B, H4_B),
  V2: '@vstr v6 ' + gen(H4_I + ' ' + H4_A + ' ' + H4_B, '5---------------', 54),
  S: '@sbrass v8 ' + gen(H4_I + ' ' + H4_A + ' ' + H4_B, '1---------------', 42),
  drums: dsec(2, TICK, 'T16 r16 r16 T16 r16 r16 x8 ' + ROLL4 + ' R4') + dsec(8, TICK, 'T16 r16 r16 T16 r16 r16 x8 ' + ROLL4 + ' R4') + dsec(8, TICK_K, ROLL + ' S8 S8 Z4'),
};

/* STAGE 5 — "Skyline" (B minor → D major, 150 bpm). The tower's last floors. Cell: a tom drive with the low brass
   pounding 8ths; the horns climb in 8th-note runs to an F# major chord that turns by a chromatic mediant into the main
   theme in D. intro 2 · A 8 · the main theme 8 → A */
const B5_I = 'Bm Bm';
const B5_A = 'Bm G D A Bm G Em F#';
const b5A = 'o5 b8 r8 b8 o6 d8 f+4 r4 | o5 g8 r8 g8 b8 o6 d4 r4 | o5 a8 r8 a8 o6 d8 f+4 r4 | o5 e8 r8 a8 o6 c+8 e4 r4 |' +
  'o5 f+8 b8 o6 d8 f+8 e8 d8 c+8 o5 b8 | o5 g8 b8 o6 d8 g8 f+8 e8 d8 o5 b8 | o5 e8 g8 b8 o6 e8 d8 o5 b8 g8 e8 | o5 f+8 a+8 o6 c+8 f+8 r2 |';
const TOMS = 'K8 t8 u8 t8 B8 t8 u8 t8';
const st5 = {
  t16: 6,
  P1: '@tpt v13 r1 r1 L ' + b5A + ' v14 ' + ttA,
  P2: '@str v8 ' + gen(B5_I + ' ' + B5_A, '1.1.1.1.8.8.8.8.', 47) + ' v9 ' + gen(TT_A, '1.11.11.1.11.11.', 50),
  T: '@tbass q6 ' + bassline(B5_I + ' ' + B5_A, '1-1-1-1-1-1-1-1-', 35) + bassline(TT_A, '1--1----1--1----', 38),
  V1: '@vhorn v8 ' + gen(B5_I, '5---------------', 50) + ' v10 ' + harmO(b5A + ttA, B5_A + ' ' + TT_A),
  V2: '@vstr v7 ' + gen(B5_I + ' ' + B5_A + ' ' + TT_A, '5-------8-------', 50),
  S: '@sbrassS v11 ' + gen(B5_I + ' ' + B5_A, '1.1.1.1.1.1.1.1.', 35) + ' v12 ' + gen(TT_A, '1--1----1--1----', 38),
  drums: 'T8 t8 u8 t8 T8 t8 u8 t8 | T8 t8 u8 t8 ' + ROLL4 + ' Z4 |' + 'c+' + TOMS + ' | ' + dsec(7, TOMS, 'K8 t8 t8 u8 u8 T8 ' + ROLL4) +
    'c+K8. T16 B8 T8 K8. T16 B4 | ' + dsec(7, 'K8. T16 B8 T8 K8. T16 B4', ROLL + ' S8 S8 Z4'),
};

/* BOSS — "Blaze Beast" (C minor, 150 bpm). Cell: a 3-3-2 hammer — low brass and bass stab it, the heavy drum and snare
   hit it, taiko 16ths fill every gap; the trumpets bark short calls with a 16th pickup. intro 2 · A 8 · B 8 → A */
const K1_I = 'Cm Cm';
const K1_A = 'Cm Ab Cm Ab Fm G Cm G';
const K1_B = 'Ab Bb Cm Cm Ab Bb G G';
const k1A = 'o5 c8 r16 c16 e-8 c8 g4 r4 | o5 c8 r16 c16 e-8 c8 a-4 r4 | o5 g8 r16 g16 e-8 g8 o6 c4 r4 | o6 c8 r8 o5 a-8 r8 e-4 r4 |' +
  'o5 f8 r16 f16 a-8 f8 o6 c4 r4 | o5 g8 r16 g16 b8 g8 o6 d4 r4 | o6 c8 r8 c8 r8 o5 g8 r8 e-8 r8 | o5 b8 r8 b8 r8 b4 r4 |';
const k1B = 'o6 c4 r8 c8 e-4 r4 | o6 d4 r8 d8 f4 r4 | o6 e-8 r8 e-8 r8 e-8 d8 c4 | o6 c8 r8 o5 g8 r8 e-8 r8 c8 r8 |' +
  'o6 c4 r8 c8 e-4 r4 | o6 d4 r8 d8 f4 r4 | o5 g8 r8 b8 r8 o6 d8 r8 g8 r8 | o6 d8 r8 d8 r8 d4 r4 |';
const HAMMER = 'K16 T16 T16 K16 T16 T16 B16 T16 K16 T16 T16 K16 T16 T16 B16 T16';
const boss = {
  t16: 6,
  P1: '@tpt v14 r1 r1 L ' + k1A + ' ' + k1B,
  P2: '@str v8 ' + gen(K1_I + ' ' + K1_A + ' ' + K1_B, '8111811181118111', 48),
  T: '@tbass q6 ' + bassline(K1_I + ' ' + K1_A + ' ' + K1_B, '1..1..1.1..1..1.', 36),
  V1: '@vhorn v8 ' + gen(K1_I, '5..5..5.5..5..5.', 48) + ' v10 ' + harmO(k1A + k1B, K1_A + ' ' + K1_B),
  V2: '@vstr v8 ' + gen(K1_I + ' ' + K1_A + ' ' + K1_B, '5-------8-------', 55),
  S: '@sbrassS v10 ' + gen(K1_I + ' ' + K1_A + ' ' + K1_B, '1..1..1.1..1..1.', 36),
  drums: 'K8. K8. K8 K8. K8. K8 | K8. K8. K8 ' + ROLL4 + ' Z4 |' + 'c+' + HAMMER + ' | ' + dsec(7, HAMMER, 'K8 B8 K8 B8 ' + ROLL4 + ' S8 c8') +
    'c+' + HAMMER + ' | ' + dsec(7, HAMMER, ROLL + ' S8 S8 Z4'),
};

/* FINAL — "Inferno" (D minor, 180 bpm). Cell: the gallop (8th + two 16ths) in strings, bass and drums at full
   tilt; over it the main theme's call in minor — D–F instead of D–F#. intro 2 · A 8 · B 8 → A */
const N5_I = 'Dm Dm';
const N5_A = 'Dm Bb C Dm Dm Bb C|A A';
const N5_B = 'Bb C Dm Dm Bb C A A';
const n5A = 'o5 d8. d16 a4 r8 o4 a8 o5 d8 e8 | o5 f4 d8. d16 b-4 r4 | o5 g8. g16 e8 g8 o6 c4 r4 | o5 a4 r8 f8 a8 r8 o6 d8 r8 |' +
  'o6 d8. d16 o5 a4 r8 a8 g8 f8 | o5 f4 b-8. b-16 o6 d4 r4 | o6 c8. c16 o5 g8 e8 a4 o6 c+4 | o5 e4 r8 e8 a4 r4 |';
const n5B = 'o5 b-8 r8 b-8 r8 o6 d8. d16 f4 | o6 c8 r8 c8 r8 e8. e16 g4 | o6 d8. d16 o5 a8 f8 o6 d4 r4 | o6 f8 r8 f8 r8 f8. e16 d4 |' +
  'o6 d4 r8 d8 f4 r4 | o6 e4 r8 e8 g4 r4 | o6 c+8 r8 c+8 r8 e8. d16 c+4 | o6 e8 r8 e8 r8 e4 r4 |';
const GALLOP = 'K8 T16 T16 B8 T16 T16 K8 T16 T16 B8 T16 T16';
const final = {
  t16: 5,
  P1: '@tpt v14 r1 r1 L ' + n5A + ' ' + n5B,
  P2: '@str v7 ' + gen(N5_I + ' ' + N5_A + ' ' + N5_B, '1.111.111.111.11', 50),
  T: '@tbass q6 ' + bassline(N5_I + ' ' + N5_A + ' ' + N5_B, '1.111.111.111.11', 38),
  V1: '@vhorn v8 ' + gen(N5_I, '5.555.555.555.55', 50) + ' v10 ' + harmO(n5A + n5B, N5_A + ' ' + N5_B),
  V2: '@vstr v8 ' + gen(N5_I + ' ' + N5_A + ' ' + N5_B, '5-------8-------', 50),
  S: '@sbrassS v10 ' + gen(N5_I + ' ' + N5_A + ' ' + N5_B, '1...1...1...1...', 38),
  drums: dsec(2, GALLOP, 'K8 T16 T16 B8 T16 T16 ' + ROLL4 + ' Z4') + 'c+' + GALLOP + ' | ' + dsec(7, GALLOP, 'K8 B8 K8 B8 ' + ROLL4 + ' S8 c8') +
    'c+' + GALLOP + ' | ' + dsec(7, GALLOP, ROLL + ' S8 S8 Z4'),
};

/* TRAINING — "Drill Yard" (G major, 112 bpm). Cell: the parade snare (two 16ths and three 8ths, twice); the trumpet
   marches in short quarters, staccato. A 8 · B 8 */
const TR_A = 'G C G D G C D G';
const TR_B = 'Em C G D Em C D D';
const trA = 'o5 d4. d8 g4 b4 | o5 g2 e4 c4 | o5 d4. g8 b4 o6 d4 | o5 a2 f+4 d4 | o5 b4. a8 g4 b4 | o6 c4. d8 e4 c4 | o5 a4. b8 a4 f+4 | o5 g2. r4 |';
const trB = 'o5 e4. f+8 g4 b4 | o6 c2 o5 g4 e4 | o5 d4. e8 g4 b4 | o5 a2. r4 | o5 b4. a8 g4 e4 | o5 e4. g8 o6 c4 e4 | o6 d2 o5 a4 f+4 | o5 f+2 a4 r4 |';
const PARADE = 'T+s16 s16 s8 s8 s8 T+s16 s16 s8 s8 s8';
const train = {
  t16: 8,
  P1: 'L @tptS v14 ' + trA + ' ' + trB,
  P2: '@pizz v9 ' + gen(TR_A + ' ' + TR_B, '1...5...1...5...', 43),
  T: '@tbass q4 ' + bassline(TR_A + ' ' + TR_B, '1---5---1---5---', 43),
  V1: '@vhorn v9 ' + harmO(trA + trB, TR_A + ' ' + TR_B),
  V2: '@vstr v6 ' + gen(TR_A + ' ' + TR_B, '5---------------', 55),
  S: '@sbrassS v9 ' + gen(TR_A + ' ' + TR_B, '1-------5-------', 43),
  drums: dsec(8, PARADE, ROLL + ' S8 S8 Z4') + dsec(8, PARADE, ROLL + ' S8 S8 Z4'),
};

/* STORY — "Night Watch" (Bb major, 100 bpm). Cell: a clock — pizzicato 8ths, a high tick on the off-beats, the rim
   on every beat; a lone horn calls in short phrases with long rests between. A 8 · B 8 */
const SY_A = 'Bb Gm Eb F Bb Gm Cm F';
const SY_B = 'Gm Eb Bb F Gm Eb Cm|F Bb';
const syA = 'o5 d4 r8 f8 b-4 r4 | o5 d4 r8 g8 b-4 r4 | o5 e-4 r8 g8 b-4 r4 | o5 c4 r8 f8 a4 r4 | o5 d4 r8 f8 b-4 r8 o6 c8 | o6 d4 r8 o5 b-8 g4 r4 | o5 g4 r8 e-8 c4 r4 | o5 c4 r8 f8 a4 r4 |';
const syB = 'o5 g8 r8 g8 r8 b-4 r4 | o5 b-8 r8 b-8 r8 g4 r4 | o6 d8 r8 d8 r8 o5 b-4 r4 | o6 c8 r8 c8 r8 o5 a4 r4 | o5 d8. e-16 g8 b-8 o6 d4 r4 | o5 e-8. f16 g8 b-8 o6 e-4 r4 | o5 g4 e-4 f4 a4 | o5 b-4 r8 f8 d4 r4 |';
const story = {
  t16: 9,
  P1: 'L @horn v12 ' + syA + ' v13 ' + syB,
  P2: '@pizz v7 ' + gen(SY_A + ' ' + SY_B, '1.1.1.1.1.1.1.1.', 46),
  T: '@tbass ' + bassline(SY_A + ' ' + SY_B, '1---------------', 46),
  V1: '@vstac v5 ' + gen(SY_A, '..8...8...8...8.', 58) + ' @vhorn v9 ' + harmO(syB, SY_B),
  V2: '@vstr v6 ' + gen(SY_A + ' ' + SY_B, '5---------------', 50),
  S: '',
  drums: dsec(8, 'v7 x4 x4 x4 x4', 'x4 x4 x4 Z4') + dsec(8, 'v9 T+x4 x4 x4 x4', 'T+x4 x4 x4 Z4'),
};

/* ENDING — "Dawn" (D major, 100 bpm). The main theme broad, in half time with the taiko, then once more a whole step
   up in E. */
const ending = {
  t16: 9,
  P1: 'L @horn v13 ' + ttA + ' @tpt v14 ' + ttB + ' ' + ttA,
  P2: '@str v7 ' + gen(TT_A + ' ' + TT_B + ' ' + TT_A, '1.1.1.1.1.1.1.1.', 50),
  T: '@tbass ' + bassline(TT_A + ' ' + TT_B + ' ' + TT_A, '1-------5-------', 38),
  V1: '@vhorn v9 ' + harmO(ttA + ttB + ttA, TT_A + ' ' + TT_B + ' ' + TT_A),
  V2: '@vstr v7 ' + gen(TT_A + ' ' + TT_B + ' ' + TT_A, '5-------8-------', 50),
  S: '@sbrass v9 ' + gen(TT_A + ' ' + TT_B + ' ' + TT_A, '1-------5-------', 43),
  drums: 'c+T4 r4 B4 r4 | ' + dsec(7, 'T4 r4 B4 r4', 'T4 r4 B4 Z4') + 'c+T4 T8 T8 B4 r4 | ' + dsec(7, 'T4 T8 T8 B4 r4', 'T8 T8 T8 T8 ' + ROLL4 + ' Z4') +
    'c+' + TAIKO + ' | ' + dsec(7, TAIKO, ROLL + ' S8 S8 Z4'),
  keys: [[16, 24, 2]],
};

/* NAME ENTRY — "Roll Call" (G major, 112 bpm). Cell: a brushed two-beat — bass on 1 and 3, pizzicato on the
   off-beats, rim and taiko; the horns call the crew's names in short dotted figures. */
const EN_A = 'G D Em C G D C|D G';
const enA = 'o5 g8. g16 b8 g8 o6 d4 r4 | o5 a8. a16 f+8 a8 o6 d4 r4 | o5 b8. b16 g8 b8 o6 e4 r4 | o6 e8 r8 c8 r8 o5 g4 r4 | o5 d8 r8 g8 r8 b8. a16 g4 | o5 f+8 r8 a8 r8 o6 d8. c+16 d4 | o6 c8 o5 g8 e8 g8 a8 f+8 d8 f+8 | o5 g4 r8 d8 g4 r4 |';
const entry = {
  t16: 8,
  P1: 'L @horn v12 ' + enA,
  P2: '@pizz v8 ' + gen(EN_A, '..5...5...5...5.', 50),
  T: '@tbass q5 ' + bassline(EN_A, '1-------5-------', 43),
  V1: '@vhorn v8 ' + harmO(enA, EN_A),
  V2: '@vstr v6 ' + gen(EN_A, '5---------------', 55),
  S: '',
  drums: dsec(8, 'T8 x8 x8 x8 T8 x8 x8 x8', 'T8 x8 x8 x8 ' + ROLL4 + ' Z4'),
};

/* JINGLES — film stingers built on hits, not little tunes: tutti stabs, timpani and cymbal swells. */
// FLOOR CLEAR — the Bb–C–D cadence as three bars of brass hits, the last held under the crash
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 o5 d8. d16 f4 r8 d8 f4 | o5 e8. e16 g4 r8 e8 g4 | o5 f+4 r8 a8 o6 d2',
  P2: '@str v8 ' + gen('Bb C D', ['1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.1.1.', '1.1.8...........'], 55),
  T: '@tbass o2 b-8. b-16 b-4 r8 b-8 b-4 | o3 c8. c16 c4 r8 c8 c4 | o3 d4 r8 d8 d2',
  V1: '@vhorn v11 o4 b-8. b-16 o5 d4 r8 o4 b-8 o5 d4 | o5 c8. c16 e4 r8 c8 e4 | o5 d4 r8 d8 a2',
  V2: '@vstr v8 o4 f1 | o4 g1 | o4 a1',
  S: '@sbrassS v12 o3 f8. f16 f4 r8 f8 f4 | o3 g8. g16 g4 r8 g8 g4 | o3 a4 r8 a8 a2',
  drums: 'K8. T16 T4 r8 T8 T4 | K8. T16 T4 ' + ROLL4 + ' Z4 | c+K4 r8 T8 c+T2',
};
// MISS — a falling brass hit over Bb–A, then a low D
const miss = {
  t16: 6, loop: false,
  P1: '@horn v12 o5 f8 r8 e8 r8 d2',
  P2: '',
  T: '@tbass o2 b-8 r8 a8 r8 d2',
  V1: '@vhorn v9 o5 d8 r8 c+8 r8 o4 a2',
  V2: '@vstr v7 o4 b-8 r8 a8 r8 f2',
  S: '@sbrassS v11 o3 b-8 r8 a8 r8 d2',
  drums: 'K8 r8 K8 r8 c+T4 r4',
};
// CONTINUE — a clock in the rim, a pulse in the low strings, a horn hit on each bar
const cont = {
  t16: 8,
  P1: 'L @horn v10 o5 a8 r8 r2. | o5 a8 r8 r2.',
  P2: '@str v6 ' + gen('Dm A', '1.1.1.1.1.1.1.1.', 50), T: '@tbass o3 d1 | o2 a1', V1: '', V2: '@vstr v6 o4 a1 | o4 e1', S: '@sbrassS v8 o3 d8 r8 r2. | o3 c+8 r8 r2.',
  drums: 'L T+x4 x4 x4 x4 | T+x4 x4 x4 x8 x8',
};
// GAME OVER — three bars of fading hits: Gm, C then A, and the low D minor left to ring
const over = {
  t16: 9, loop: false,
  P1: '@horn v12 o5 d8 r8 d8 r8 b-4 r4 | o5 c8 r8 c8 r8 c+4 e4 | o5 d2 r2',
  P2: '', T: '@tbass o2 g8 r8 g8 r8 g4 r4 | o3 c8 r8 c8 r8 o2 a2 | o2 d2 r2',
  V1: '@vhorn v9 o4 g8 r8 g8 r8 g4 r4 | o4 g8 r8 g8 r8 a4 a4 | o4 a2 r2', V2: '@vstr v7 o4 d1 | o4 e1 | o4 d1', S: '@sbrassS v10 o3 d8 r8 d8 r8 d4 r4 | o3 e8 r8 e8 r8 e4 c+4 | o3 d2 r2',
  drums: 'T8 r8 T8 r8 T4 r4 | T8 r8 T8 r8 r4 Z4 | T2 r2',
};
// ALL CLEAR — dawn over the city: the main call in hits, the Bb–C turn, and the D chord struck under a crash
const allclear = {
  t16: 7, loop: false,
  P1: '@tpt v14 o5 d8. d16 a4 r8 o4 a8 o5 d8 e8 | o5 f4 d8. d16 o6 c4 r4 | o6 d8 r8 d8 r8 d4 r4 | o6 d2 r2',
  P2: '@str v8 ' + gen('D Bb|C D D', ['1.11.11.1.11.11.', '1.11.11.1.11.11.', '1.1.1.1.8.......', '1---------------'], 50),
  T: '@tbass o3 d8. d16 d4 r8 d8 d4 | o2 b-4 b-8. b-16 o3 c4 r4 | o3 d8 r8 d8 r8 d4 r4 | o3 d2 r2',
  V1: '@vhorn v11 o4 a8. a16 o5 d4 r8 d8 a8 a8 | o5 d4 o4 b-8. b-16 o5 g4 r4 | o5 a8 r8 a8 r8 a4 r4 | o5 a2 r2',
  V2: '@vstr v8 o4 a1 | o4 f2 g2 | o4 a1 | o4 a2 r2',
  S: '@sbrassS v12 o3 d8. d16 d4 r8 d8 d4 | o3 f4 f8. f16 g4 r4 | o3 a8 r8 a8 r8 a4 r4 | o3 d2 r2',
  drums: 'c+K8. T16 T4 r8 T8 T4 | K8. T16 T4 ' + ROLL4 + ' Z4 | c+K8 r8 K8 r8 c+T4 r4 | r1',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  spray: { N: '@dhat v5 #2 6', pri: 0 },
  douse: { N: '@snoise #3 22', A: '@stone v8 =76 3 =72 6', pri: 2 },
  sizzle: { N: '@dhat v7 #1 8', pri: 0 },
  hook: { A: '@stone =72 2 =79 3', N: '@sthud #10 4', pri: 2 },
  unhook: { A: '@stone v8 =67 2 =60 4', pri: 1 },
  clink: { A: '@sbeep v8 =84 2 r2 =80 3', pri: 1 },
  fill: { N: '@sthud v6 #6 4', pri: 0 },
  empty: { A: '@sbeep v9 =60 4 r2 =60 4', pri: 1 },
  bump: { N: '@sthud #8 4', pri: 0 },
  board: { A: '@scoin =72 3 =76 3 =79 3 =84 8', pri: 3 },
  catch: { A: '@scoin =72 3 =79 3 =84 3 =88 3 =91 12', N: '@sthud #9 4', pri: 4 },
  scream: { A: '@sfall =91 30', pri: 3 },
  strike: { A: '@sdie =60 30', pri: 4 },
  laugh: { A: '@szap v9 =74 4 =71 4 =74 4 =71 4', pri: 2 },
  pssh: { N: '@dhat v9 #2 4', pri: 1 },
  bust: { A: '@stone =79 3 =84 3 =91 10', B: '@sfall v9 =72 30', pri: 3 },
  ignite: { N: '@snoise v8 #5 10', pri: 1 },
  throw: { N: '@snoise #6 10', B: '@stone v8 =52 3 =48 6', pri: 1 },
  boom: { N: '@scrash #12 30', B: '@stan v12 =36 14', pri: 4 },
  crack: { A: '@sbeep v8 =96 2 r1 =93 2 r1 =98 2', N: '@dhat #1 4', pri: 2 },
  whistle: { A: '@sfall v9 =96 24', pri: 2 },
  clang: { N: '@scrash #8 14', A: '@stone =55 4 =50 8', pri: 4 },
  rumble: { N: '@sgust #13 60', pri: 3 },
  hiss: { N: '@dsnareL v9 #1 30', pri: 2 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  warn: { A: '@sbeep =88 5 r4 =88 5 r4 =88 5', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  tally: { A: '@sbeep v9 =88 2', pri: 1 },
  ok: { A: '@scoin =79 3 =84 3 =88 3 =91 10', pri: 3 },
  bosshit: { N: '@dhat v9 #3 4', pri: 1 },
  meow: { A: '@stone v10 =83 3 =88 5 =86 4 =81 10', pri: 3 },
  creak: { A: '@sbeep v6 =47 3 r1 =50 4', N: '@sthud v7 #12 4', pri: 1 },
  barsoff: { N: '@scrash #7 14', A: '@stone =60 3 =55 4 =48 10', pri: 3 },
  valve: { N: '@sgust v11 #2 50', A: '@stone =60 3 =67 3 =72 8', pri: 3 },
  power: { A: '@sdie v11 =79 34', N: '@sthud #3 6', pri: 3 },
  zap: { N: '@dhat v12 #1 3 #4 3 #1 3 #3 6', A: '@szap v11 =96 3 =84 3 =96 3 =79 6', pri: 4 },
  arc: { N: '@dhat v6 #1 2 #3 2 #1 4', pri: 0 },
};
window.HookMusic = { insts: I, songs: { title, start, st1, st2, st3, st4, st5, boss, final, train, story, ending, clear, miss, cont, over, entry, allclear }, sfx: SFX };
})();
