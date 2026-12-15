/* GHOST TAXI — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-taxi-spec.md §7.
   A ghost-town big band for a night drive with the dead (the score is described above the title below).
   The instruments and arranging helpers are the ones BROOM EXPRESS / ZENITH GP share (copied below; keep them in step
   when one is fixed); the triplet-grid helpers for the swing (tgen, walk, harmT, swing) are this game's own. */
(function () {
'use strict';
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
   the shared arranging helpers (as in BROOM EXPRESS)
   ===================================================================================================== */
const acc = (ch, b, p) => '@acc v8 ' + gen(ch, p || '1.5.8.5.1.5.8.5.', b || 55);
const pad = (ch, b) => '@vstr v6 ' + gen(ch, '3---------------', b || 62);
const chop = (ch, b, p) => '@vstac v6 ' + gen(ch, p || '..3.5...3.5...3.', b || 64);
const lead = (s, inst, v) => 'L @' + (inst || 'lead') + ' v' + (v || 13) + ' ' + (inst ? s : express('@lead ' + s));
/* ---------------- the full arrangement (こあ 2026-12-15「音楽は究極の打ち込みを」) ----------------
   Every district tune is a whole piece: an intro that sets the groove, then (looped) the A tune, the B tune, the A tune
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


/* =====================================================================================================
   The score of GHOST TAXI (claude/bitbox-taxi-spec.md §7)
   A night drive with the dead: the music is a ghost-town big band. The title and three of the districts SWING (written
   on the triplet grid: a swung pair of 8ths is a 6 + a 12; t16 6, so one triplet 8th is 8 frames, and the bass walks
   in quarters), two go straight to change the air — a habanera on the canal and festival bayashi on the avenue:
     title  "Ghost Taxi Swing"     D minor, muted trumpet, walking bass, saw brass shouts, brushes on the ride
     st0    LANTERN ROW            A minor in the miyako-bushi scale (A B♭ D E F): a shamisen shuffle over taiko
     st1    CANAL SIDE             E minor habanera: accordion lead on the VRC6 pulse, a tango bass
     st2    FESTIVAL AVENUE        G major bayashi: shinobue flute, shime-daiko and the kane bell, straight and fast
     st3    HOLLOW HILL            C minor, half-time creep: a theremin over low strings and a tolling bell
     st4    CLOCKTOWER HEIGHTS     F minor big-band finale: the whole band, shout chorus, the dawn coming
   Every song's channels add up to whole bars (node tools/bitbox-music-check.js taxi).
   ===================================================================================================== */
// more voices for this band
ins('shami', { vol: [15, 12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0], duty: [0, 1], pit: [6, 2, 0] });                          // shamisen: a hard pluck that bends in
ins('fue', Object.assign(sus([6, 10, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [5, 3, 1, 0]), { duty: [2], pit: [-10, -4, 0] }));   // shinobue: breathy attack, a scoop up
ins('ther', Object.assign(sus([2, 4, 6, 8, 9, 10, 10, 10, 10, 10, 9, 9, 9, 9], [6, 4, 2, 1, 0]), { duty: [2] }));   // theremin: a 50% pulse, slow swell (vibrato in the line)
ins('accord', Object.assign(sus([9, 11, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10], [5, 3, 1, 0]), { duty: [5, 5, 4, 4], dutyLoop: 0 }));   // accordion on the VRC6 pulse: a reedy wobble
ins('clar', Object.assign(sus([8, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9], [5, 3, 1, 0]), { duty: [2, 2, 3, 3, 2], dutyLoop: 4 }));
ins('kane', { vol: [13, 9, 11, 7, 9, 5, 6, 3, 4, 2, 1, 0], duty: [0], arp: [0, 17, 0, 17], arpLoop: 0 });   // the festival's small gong
ins('tbell', { vol: [14, 12, 11, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], duty: [0], arp: [0, 0, 19, 0, 12], arpLoop: 0 });   // the bell on the hill
// the triplet grid (t16 6): n triplet 8ths as length tokens
const TL3 = { 1: '12', 2: '6', 3: '4', 4: '4 ^12', 5: '4 ^6', 6: '2', 7: '2 ^12', 8: '2 ^6', 9: '2.', 10: '2. ^12', 11: '2. ^6', 12: '1' };
function lenT(n) { const out = []; while (n > 0) { const k = Math.min(12, n); out.push(TL3[k]); n -= k; } return out.join(' ^'); }
// tgen: 12-step patterns a bar on the triplet grid. Digits as in gen() (1 3 5 7 8 9: chord tones), F a fast-arp chord
// (fa_<quality>), - holds, . rests; o = { inst, base, vol, accent (extra volume on the beat) }
function tgen(chart, pats, o) {
  const B = bars(chart); let out = '', cur = '';
  B.forEach((cs, bi) => {
    const pat = (Array.isArray(pats) ? pats[bi % pats.length] : pats).replace(/\s/g, '');
    if (pat.length !== 12) throw new Error('triplet pattern needs 12 steps: ' + pat);
    let i = 0;
    while (i < 12) {
      const c = pat[i]; let n = 1; while (i + n < 12 && pat[i + n] === '-') n++;
      if (c === '.' || c === '-') { let m = 1; while (i + m < 12 && pat[i + m] === '.') m++; out += ' r' + lenT(m); i += m; continue; }
      const ch = cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 12))], root = rootIn(ch, o.base);
      const v = Math.max(1, Math.min(15, o.vol + (i % 3 === 0 ? (o.accent || 0) : 0)));
      if (c === 'F') { const nm = 'fa_' + ch.q; if (nm !== cur) { out += ' @' + nm; cur = nm; } out += ` v${v} =${rootIn(ch, o.fbase || o.base)} ${lenT(n)}`; }
      else {
        const nm = o.inst; if (nm !== cur) { out += ' @' + nm; cur = nm; }
        const third = ch.iv[1], fifth = ch.iv[2], sev = ch.iv[3] != null ? ch.iv[3] : 12;
        const midi = { 1: root, 3: root + third, 5: root + fifth, 7: root + sev, 8: root + 12, 9: root + 12 + third }[c];
        if (midi == null) throw new Error('tgen char ' + c);
        out += ` v${v} =${midi} ${lenT(n)}`;
      }
      i += n;
    }
  });
  return out;
}
// a walking bass in quarters: the root on each new chord, chord tones between, a chromatic step into the next root
function walk(chart, base, seed) {
  const TL = timeline(chart); let out = '', k = seed || 0;
  for (let b = 0; b < TL.length / 4; b++) {
    const s = b * 4, ch = TL[s], r = rootIn(ch, base), prevSame = s > 0 && TL[s - 4] === ch, nx = TL[s + 4], last = !nx || nx !== ch;
    let p;
    if (!prevSame) p = r;
    else if (last && nx) { const nr = rootIn(nx, base); p = (k++ & 1) ? nr - 1 : nr + (nr - 1 >= base ? 1 : -1) * 1; if (p === nr) p = nr + 2; }
    else { const opts = [r + ch.iv[2], r + ch.iv[1], r + 12, r + (ch.iv[3] != null ? ch.iv[3] : ch.iv[2]), r + ch.iv[2] - 12 >= base - 5 ? r + ch.iv[2] - 12 : r + ch.iv[2]]; p = opts[(k++ * 3 + b) % opts.length]; }
    out += ` =${p} 4`;
  }
  return out;
}
// the harmony under a swung tune, on the triplet grid (each note's own length kept): chord tones the nearest below
function harmT(src, chart, t16, scale, inst, vol) {
  const r = Chip_.compileLine(src, { t16, macros: {}, instIdx: () => 0 }), TL = timeline(chart), u = t16 * 16 / 12;
  const inScale = p => scale.includes(((p % 12) + 12) % 12), down = p => { do p--; while (!inScale(p)); return p; };
  let out = ` @${inst} v${vol}`, pos = 0;
  for (const e of r.ev) {
    const a = Math.round(e.t / u), n = Math.round(e.d / u); if (a >= TL.length * 12 / 16) break;
    if (a > pos) out += ' r' + lenT(a - pos);
    const ch = TL[Math.min(TL.length - 1, Math.floor(a * 16 / 12))], pcs = ch.iv.map(x => (ch.pc + x) % 12);
    let h = null;
    if (pcs.includes(((e.p % 12) + 12) % 12)) for (let p = e.p - 3; p >= e.p - 9; p--) if (pcs.includes(((p % 12) + 12) % 12)) { h = p; break; }
    if (h == null) h = down(down(e.p));
    out += ` =${h} ${lenT(n)}`; pos = a + n;
  }
  const all = TL.length * 12 / 16; if (pos < all) out += ' r' + lenT(all - pos);
  return out;
}
// one swing piece from its sections: { ch, m (the tune), comp (12-step patterns), v2 'pad'|'harm'|'horn', brass (12-step) , d0, dr, fill }
function swing(o) {
  const out = { t16: 6, P1: '', P2: '', T: '', V1: '', V2: '', S: '', drums: '' }, ownV1 = o.secs.some(s => s.v1);
  o.secs.forEach((s, k) => {
    const L = k === o.loop ? ' L ' : ' ', nb = nbar(s.ch);
    const tune = s.m ? `@${s.lead || o.lead || 'mute'} v${s.lv || 13} ${s.vib || ''} ${s.m}` : rest(nb);
    out.P1 += L + tune;
    out.P2 += L + tgen(s.ch, s.comp || ['F--..F......'], { inst: 'acc', base: o.ab || 55, fbase: o.fb || 57, vol: s.cv || 8, accent: 1 });
    out.T += L + '@tbass ' + (s.bass ? bassline(s.ch, s.bass, o.bb || 28) : walk(s.ch, o.bb || 28, k));
    out.V1 += L + (s.v1 || rest(nb));
    out.V2 += L + (s.v2 === 'harm' && s.m ? harmT(tune, s.ch, 6, o.scale, s.hI || 'vhorn', 8) : s.v2 === 'horn' ? '@vhorn v7 ' + gen(s.ch, '3-------5-------', o.pb || 62) : '@vstr v6 ' + gen(s.ch, '3---------------', o.pb || 60));
    out.S += L + (s.brass ? tgen(s.ch, s.brass, { inst: s.bI || 'sbrassS', base: 40, vol: s.bv || 9, accent: 1 }) : rest(nb));
    out.drums += L + (s.d0 ? s.d0 + ' ' : '') + (nb - (s.d0 ? 1 : 0) - 1 > 0 ? `[${s.dr}]${nb - (s.d0 ? 1 : 0) - 1} ` : '') + s.fill;
  });
  // the echo of the tune (a swung 8th behind, quieter) unless a section wrote its own V1
  if (!ownV1) { delete out.V1; out.echo = [['V1', 'P1', 16, 5, 0, 'vecho']]; }
  if (!out.S.replace(/[\sLr1]/g, '')) delete out.S;
  return out;
}
const SC_Dm = [2, 4, 5, 7, 9, 10, 1], SC_Am = [9, 11, 0, 2, 4, 5, 7], SC_AmJ = [9, 10, 2, 4, 5, 0, 7], SC_Em = [4, 6, 7, 9, 11, 0, 2], SC_G = [7, 9, 11, 0, 2, 4, 6], SC_Cm = [0, 2, 3, 5, 7, 8, 10, 11], SC_Fm = [5, 7, 8, 10, 0, 1, 3, 4];
// drum grooves on the triplet grid
const RIDE = 'k+h4 h6 g12 x+h4 h6 g12', RIDE2 = 'k+h4 h6 k12 x+h4 h6 g12', RIDEO = 'k+o4 h6 g12 x+o4 h6 k12';
const SFILL = 's6 s12 s6 s12 S6 s12 S6 S12', SFILL2 = 'k+h4 h6 s12 s6 S12 S6 S12', SHOUT = 'c+k4 h6 g12 x+h4 h6 g12';

// the title: "Ghost Taxi Swing", D minor
const TA = 'Dm Dm Gm7 A7 Dm Bb7 Em7|A7 Dm', TB = 'Bb7 Bb7 A7 A7 Gm7 C7 F A7';
const tmA = 'r4 o5 a6 f12 d6 f12 a4 | o5 b-6 a12 g+6 a12 f2 | r4 o5 b-6 g12 d6 g12 b-4 | o6 c+6 o5 b-12 a6 g12 e2 | ' +
  'r4 o5 a6 f12 d6 f12 a6 o6 d12 | o6 f6 e12 d6 c12 o5 a-2 | o5 g6 f12 e6 d12 c+6 e12 g6 b-12 | o5 a2. r4';
const tmB = 'o5 f4 b-4 o6 d4 f4 | o6 e-6 d12 c6 o5 b-12 a-2 | o5 e4 a4 o6 c+4 e4 | o6 g6 f12 e6 d12 c+2 | ' +
  'o6 d6 c12 o5 b-6 a12 g6 f12 d6 f12 | o5 e6 g12 b-6 o6 c12 e2 | o6 f2 e6 d12 c6 o5 a12 | o5 g6 f12 e6 c+12 o5 a2';
const title = swing({
  scale: SC_Dm, loop: 1, lead: 'mute', pb: 62,
  secs: [
    { ch: 'Dm A7', m: 'r1 | r2 o5 a6 b-12 o6 c+6 e12', comp: ['F--..F......'], v2: 'pad', d0: 'k+h4 h6 g12 x+h4 h6 g12', dr: RIDE, fill: 'k+h4 h6 s12 S6 S12 S6 S12', brass: ['............', '......1--5--'] },
    { ch: TA, m: tmA, comp: ['F--..F......', '...F-..F-...'], v2: 'pad', d0: SHOUT, dr: RIDE, fill: SFILL2 },
    { ch: TB, m: tmB, comp: ['F-....F-....'], v2: 'horn', brass: ['1-....1-..5.', '..........1-'], d0: SHOUT, dr: RIDE2, fill: SFILL },
    { ch: TA, m: tmA, comp: ['F--..F......', '...F-..F-...'], v2: 'harm', brass: ['......1--...'], d0: SHOUT, dr: RIDEO, fill: SFILL },
  ],
});
// the story: the title's tune on a music box, slow
const story = {
  t16: 8,
  P1: 'L @bell v12 ' + tmA.replace(/6 /g, '8 ').replace(/12 /g, '8 ').replace(/12 \|/g, '8 |'),
  P2: 'L @pluck v7 ' + gen(TA, '1...5...8...5...', 50),
  T: 'L @tbass ' + bassline(TA, '1.......5.......', 26),
  V2: 'L ' + '@vstr v6 ' + gen(TA, '3---------------', 60),
};

// DISTRICT 1 LANTERN ROW — "Lantern Row Shuffle": A minor, miyako-bushi, shamisen and taiko
const LA = 'Am Am Dm Am F E7 Am Am', LB = 'Dm Dm Am Am Bb Bb E7 E7';
const lmA = 'o5 a6 b-12 a6 e12 a4 o6 d4 | o6 e6 f12 e6 d12 o5 b-6 a12 r4 | o5 d6 f12 a6 o6 d12 f4 e4 | o6 d6 e12 d6 o5 b-12 a2 | ' +
  'o5 f6 a12 o6 c6 f12 e6 d12 c6 o5 a12 | o5 b-6 a12 g+6 f12 e2 | o5 a6 o6 c12 e6 a12 g6 e12 d6 c12 | o5 a2. r4';
const lmB = 'o6 f4 e4 d4 o5 a4 | o5 b-6 a12 b-6 o6 d12 f2 | o6 e4 d4 c4 o5 a4 | o5 b-6 o6 c12 d6 e12 a2 | ' +
  'o6 b-4 a4 f4 d4 | o6 f6 e12 d6 c12 o5 b-2 | o5 g+4 b4 o6 d4 e4 | o6 f6 e12 d6 o5 b12 g+2';
const TAIKO = 'T4 h6 T12 x+h4 T6 h12', TAIKO2 = 'T4 T6 T12 x+h4 T6 T12', TFILL = 'T6 T12 T6 T12 T6 T12 S6 S12';
const st0 = swing({
  scale: SC_AmJ, loop: 1, lead: 'shami', ab: 57, pb: 60,
  secs: [
    { ch: 'Am E7', m: 'r1 | r2 o5 e6 f12 g+6 b12', comp: ['F-....F-....'], v2: 'pad', d0: 'T2 T2', dr: TAIKO, fill: TFILL },
    { ch: LA, m: lmA, comp: ['F--..F......', '...F-..F-...'], v2: 'pad', d0: 'c+' + TAIKO, dr: TAIKO, fill: TFILL },
    { ch: LB, m: lmB, lead: 'fue', comp: ['F-....F-....'], v2: 'horn', brass: ['1-.....1-...'], bI: 'sbrass', bv: 6, d0: 'c+' + TAIKO2, dr: TAIKO2, fill: TFILL },
    { ch: LA, m: lmA, comp: ['F--..F......', '...F-..F-...'], v2: 'harm', hI: 'vstac', brass: ['......1--...'], d0: 'c+' + TAIKO, dr: TAIKO2, fill: SFILL },
  ],
});

// DISTRICT 2 CANAL SIDE — a habanera in E minor: accordion, a tango bass, castanet rims
const HAB = 'k8. x16 k8 x8 k8. x16 k8 x8', HABF = 'k8. x16 k8 x8 S16 S16 S16 S16 S8 S8';
const CA = 'o5 b4. a8 g8 f+8 e8 g8 | o5 b4 o6 e4 d+4. r8 | o5 a4. g8 f+8 e8 d+8 f+8 | o5 a4 b4 f+4. r8 | ' +
  'o5 b4. o6 c8 d8 e8 f+8 g8 | o6 b4 a4 g4. r8 | o6 a8 g8 f+8 e8 c8 o5 a8 o6 c8 e8 | ';
const st1 = piece({
  t16: 7, scale: SC_Em, ab: 52, loop: 1, echoI: 'vecho',
  secs: [
    { ch: 'Em B7 Em B7', m: 'r1 | r1 | r1 | r2 o5 b8 o6 c8 d+8 f+8', lead: 'clar', acc: ['F--.F-..F--.F-..'], bass: '1..51.5.1..51.5.', v2: 'pad', d0: 'k8. x16 k8 x8 k8. x16 k8 x8', dr: HAB, fill: HABF },
    { ch: 'Em Em B7 B7 Em Em Am B7', m: CA + 'o6 d+2 o5 b4 r4', acc: ['1..5.8.51..5.8.5'], bass: '1..51.5.1..51.5.', v2: 'pad', d0: 'c+' + HAB, dr: HAB, fill: HABF },
    { ch: 'C C G G Am Em F#7 B7', m: 'o6 e4. d8 c8 o5 b8 a8 g8 | o5 g4 o6 c4 e4 r4 | o6 d4. c8 o5 b8 a8 g8 f+8 | o5 g4 b4 o6 d4 r4 | ' +
      'o6 c4. o5 b8 a8 o6 c8 e8 a8 | o6 g4. f+8 e4 o5 b4 | o5 a+4. o6 c+8 e8 c+8 o5 a+8 f+8 | o5 b2 d+4 f+4',
      acc: ['1..5.8.51..5.8.5'], bass: '1..51.5.1..51.5.', v2: 'chop', chop: '..3...5...3...5.', saw: '1..1....1..1....', sawI: 'sbrass', sawV: 6, d0: 'c+' + HAB, dr: HAB, fill: HABF },
    { ch: 'Em Em B7 B7 Em Em Am B7', m: CA + 'o6 d+4 r8 o5 b8 o6 d+8 f+8 a8 b8', acc: ['1..5.8.51..5.8.5'], bass: '1..51.5.1..51.5.', v2: 'harm', hI: 'accord', saw: '1.......1.......', sawI: 'sbrass', sawV: 6, d0: 'c+' + HAB, dr: HAB, fill: HABF },
  ],
});

// DISTRICT 3 FESTIVAL AVENUE — matsuri bayashi in G: shinobue, the shime-daiko, the kane, straight and fast
const BAY = 'T8 x16 x16 s8 x8 T8 x8 s16 s16 x8', BAYF = 'T8 s16 s16 T8 s16 s16 S16 S16 S16 S16 T8 T8';
const FA = 'o6 d8 e8 g8 e8 d8 c8 o5 a8 g8 | o5 a8 o6 c8 d4 d8 e8 d4 | o6 e8 g8 a8 g8 e8 d8 c8 d8 | o6 d2 o5 g4 r4 | ' +
  'o6 e8 d8 e8 g8 a8 g8 e8 d8 | o6 c8 d8 e8 c8 o5 a4 g4 | o5 a8 o6 c8 d8 e8 d8 c8 o5 a8 o6 c8 | ';
const st2 = piece({
  t16: 5, scale: SC_G, ab: 55, loop: 1, echoI: 'vecho',
  secs: [
    { ch: 'G D', m: 'r1 | r2 o6 d8 e8 g8 a8', lead: 'fue', acc: ['F-------F-------'], bass: '1.1.5.5.1.1.5.5.', v2: 'chop', chop: '8.8.8.8.8.8.8.8.', d0: 'T4 T4 T4 T4', dr: BAY, fill: BAYF },
    { ch: 'G G C G Em Am D D', m: FA + 'o6 d2. r4', lead: 'fue', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.1.5.5.1.1.5.5.', v2: 'chop', chop: '..8...8...8...8.', d0: 'c+' + BAY, dr: BAY, fill: BAYF },
    { ch: 'C D Bm Em C D G G', m: 'o6 g4 e4 g8 a8 g4 | o6 a4 d4 a8 b8 a4 | o6 b8 a8 f+8 e8 d4 f+4 | o6 e2. r4 | ' +
      'o6 e8 g8 a8 o7 c8 o6 a8 g8 e8 g8 | o6 a8 g8 a8 b8 o7 d4 o6 b4 | o6 g8 a8 g8 e8 d8 e8 d8 o5 b8 | o5 g2 r2',
      lead: 'fue', acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1.....1.....1...', d0: 'c+' + BAY, dr: BAY, fill: BAYF },
    { ch: 'G G C G Em Am D D', m: FA + 'o6 d4 r8 o5 a8 b8 o6 d8 e8 g8', lead: 'fue', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', hI: 'vhorn', saw: '1.......1.......', sawI: 'sbrass', sawV: 6, d0: 'c+' + BAY, dr: BAY, fill: BAYF },
  ],
});
// (the kane bell rides the festival: a VRC6 echo of the rim hits would be too much; it rings on each bar's first beat)

// DISTRICT 4 HOLLOW HILL — "Hollow Hill Creep": C minor, half-time, a theremin over low strings, the bell tolling
const HA = 'Cm Cm Ab7 G7 Cm Cm Fm G7', HB = 'Ab Ab Fm Fm Db Db G7 G7';
const hmA = 'o5 g2 a-4 g4 | o5 e-6 d12 c6 d12 e-2 | o5 a-6 o6 c12 e-6 g-12 f2 | o6 d6 c12 o5 b6 a-12 g2 | ' +
  'o5 g2 o6 c4 o5 b4 | o6 c6 d12 e-6 f12 g2 | o6 a-6 g12 f6 e-12 d6 c12 o5 b6 a-12 | o5 g2. r4';
const hmB = 'o6 c4 e-4 a-2 | o6 g6 f12 e-6 c12 e-2 | o5 a-4 o6 c4 f2 | o6 e-6 d12 c6 o5 a-12 b2 | ' +
  'o6 d-4 f4 a-2 | o6 a-6 g-12 f6 e-12 d-2 | o5 b4 o6 d4 f4 a-4 | o6 g6 f12 e-6 d12 o5 b2';
const CREEP = 'k2 x+h4 h6 g12', CREEP2 = 'k4 h6 k12 x+h4 h6 g12', CFILL = 'k4 s6 s12 S6 s12 S6 S12';
const st3 = swing({
  scale: SC_Cm, loop: 1, lead: 'mute', ab: 52, pb: 55, bb: 24,
  secs: [
    { ch: 'Cm G7', m: 'r1 | r1', comp: ['F-----......'], v2: 'pad', v1: '@tbell v11 o5 c2 r2 | o5 c2 r2', d0: 'k2 r2', dr: CREEP, fill: CFILL },
    { ch: HA, m: hmA, lead: 'ther', vib: '~4,5', comp: ['...F--...F--'], v2: 'pad', v1: '@tbell v9 [o5 c1 | r1]4', d0: 'c+' + CREEP, dr: CREEP, fill: CFILL },
    { ch: HB, m: hmB, lead: 'ther', vib: '~5,5', comp: ['F-....F-....'], v2: 'horn', brass: ['1-----......'], bI: 'sbrass', bv: 6, d0: 'c+' + CREEP2, dr: CREEP2, fill: CFILL },
    { ch: HA, m: hmA, lead: 'mute', comp: ['...F--...F--'], v2: 'harm', hI: 'ther', brass: ['......1--...'], d0: 'c+' + CREEP2, dr: CREEP2, fill: SFILL },
  ],
});

// DISTRICT 5 CLOCKTOWER HEIGHTS — "Last Fare Before Dawn": F minor big band, the shout chorus
const KA = 'Fm Fm Bbm7 C7 Fm Db7 Gm7|C7 Fm', KB = 'Ab Ab Db Db Bbm7 Eb7 Ab C7';
const kmA = 'o5 c6 f12 a-6 o6 c12 f4 e-4 | o6 c6 o5 a-12 f6 a-12 g2 | o5 b-6 o6 d-12 f6 d-12 a-4 f4 | o6 e6 g12 b-6 g12 e2 | ' +
  'o6 f6 e-12 c6 o5 a-12 f4 a-4 | o6 d-6 f12 a-6 b12 a-2 | o6 g6 f12 d6 o5 b-12 o6 c6 e12 g6 b-12 | o6 a-2. r4';
const kmB = 'o6 c4 e-4 a-4 e-4 | o6 f6 e-12 c6 o5 a-12 o6 c2 | o6 d-4 f4 a-4 f4 | o6 a-6 f12 d-6 f12 a-2 | ' +
  'o6 b-6 a-12 f6 d-12 o5 b-2 | o5 g6 b-12 o6 d-6 e-12 g2 | o6 a-6 g12 a-6 o7 c12 e-4 c4 | o6 b-6 g12 e6 c12 o5 b-6 g12 e6 g12';
const BIG = 'k+h4 h6 k12 s+h4 h6 k12', BIG2 = 'k+o4 h6 k12 S+h4 h6 s12', BFILL = 'S6 S12 S6 S12 t6 t12 u6 u12', BFILL2 = 'k4 S6 S12 S6 S12 c+K4';
const st4 = swing({
  scale: SC_Fm, loop: 1, lead: 'tpt', ab: 55, pb: 60,
  secs: [
    { ch: 'Fm C7', m: 'r1 | r2 o5 c6 e12 g6 b-12', comp: ['F--..F--.F--'], v2: 'pad', brass: ['1--..1--.1--', '1-----......'], bv: 11, d0: 'c+K4 h6 k12 s+h4 h6 k12', dr: BIG, fill: BFILL },
    { ch: KA, m: kmA, comp: ['F--..F......', '...F-..F-...'], v2: 'horn', brass: ['..........1-', '......1--...'], d0: 'c+' + BIG, dr: BIG, fill: BFILL },
    { ch: KB, m: kmB, lead: 'leadD', comp: ['F-.F-.F-.F-.'], v2: 'harm', hI: 'vhorn', brass: ['1-.1-.....1-', '1--...1--...'], bI: 'sbrassS', bv: 10, d0: 'c+' + BIG2, dr: BIG2, fill: BFILL },
    { ch: KA, m: kmA, lead: 'tpt', comp: ['F--..F--.F--'], v2: 'harm', hI: 'vhorn', brass: ['1--..1--.1--'], bv: 10, d0: 'c+' + BIG2, dr: BIG2, fill: BFILL2 },
  ],
});

// the mode select: the office radio, a cool vamp (no tune: Moira's switchboard)
const SLC = 'Dm7 G7 Dm7 G7 Gm7 C7 F A7';
const select = {
  t16: 6,
  P1: 'L @vpluck v9 ' + tgen(SLC, ['1--..5..8...'], { inst: 'vpluck', base: 62, vol: 9 }),
  P2: 'L ' + tgen(SLC, ['...F-..F-...'], { inst: 'acc', base: 55, fbase: 57, vol: 7 }),
  T: 'L @tbass ' + walk(SLC, 28, 3),
  V2: 'L @vstr v6 ' + gen(SLC, '3---------------', 60),
  drums: 'L [' + RIDE + ']8',
};
// the driving school: an easy shuffle in F
const TRC = 'F Dm7 Gm7 C7 F Dm7 Gm7|C7 F';
const train = {
  t16: 6,
  P1: 'L @clar v12 o5 c6 f12 a4 f4 r4 | o5 d6 f12 a2 r4 | o5 b-6 a12 g4 d4 r4 | o5 e6 g12 b-2 r4 | o5 c6 f12 a4 o6 c4 r4 | o6 d6 c12 o5 a2 r4 | o5 g6 a12 b-6 g12 o6 c6 e12 g6 b-12 | o6 a2. r4',
  P2: 'L ' + tgen(TRC, ['...F-..F-...'], { inst: 'acc', base: 55, fbase: 57, vol: 7 }),
  T: 'L @tbass ' + walk(TRC, 28, 1),
  V2: 'L @vstr v6 ' + gen(TRC, '3---------------', 60),
  drums: 'L [' + RIDE + ']8',
};
// the dispatch: the radio crackles, a short big-band fanfare (not looped)
const intro = {
  t16: 6, loop: false,
  P1: '@tpt v13 o5 a6 o6 d12 f6 a12 d4 r4 | o6 c+6 e12 g6 b-12 a2',
  P2: '@acc v8 ' + tgen('Dm A7', ['F--..F--.F--'], { inst: 'acc', base: 55, fbase: 57, vol: 8 }),
  T: '@tbass o2 d4 a4 d4 r4 | o2 a4 e4 a4 r4',
  V2: '@vhorn v8 o4 f2 a2 | o4 g2 c+2',
  S: '@sbrassS v10 o3 d4 r4 d4 r4 | o3 a4 r4 a2',
  drums: 'k+h4 h6 g12 x+h4 h6 g12 | S6 S12 S6 S12 c+K4 r4',
};
// the district done: the band's tag ending (not looped)
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 ~2,5 o5 a6 o6 d12 f6 a12 g4 f4 | o6 e6 g12 b-6 o7 c+12 d4 o6 a4 | o6 b-6 a12 g6 f12 e4 c+4 | o6 d1',
  P2: '@acc v8 ' + tgen('Dm Gm7 A7 D', ['F--..F--.F--', 'F--..F--.F--', 'F--..F--.F--', 'F-----------'], { inst: 'acc', base: 55, fbase: 57, vol: 8 }),
  T: '@tbass o2 d4 a4 d4 f4 | o2 g4 d4 g4 b-4 | o2 a4 e4 a4 c+4 | o2 d1',
  V1: '@vhorn v10 o5 f2 a2 | o5 b-2 o6 d2 | o5 a2 g2 | o5 f+1',
  V2: '@vstr v7 o4 d1 | o4 d1 | o4 c+1 | o4 d1',
  S: '@sbrassS v10 o3 d4 r4 d4 r4 | o3 g4 r4 g4 r4 | o3 a4 r4 a4 a4 | o3 d1',
  drums: 'k+h4 h6 g12 s+h4 h6 g12 | k+h4 h6 g12 s+h4 h6 g12 | S6 S12 S6 S12 S6 S12 S6 S12 | c+K1',
};
// TIME UP: the dawn bell, the band runs down
const timeup = {
  t16: 7, loop: false,
  P1: '@leadF v12 o6 d8 c+8 c8 o5 b8 b-2 | o5 a1',
  T: '@tbass o2 d2 c+2 | o1 a1',
  V1: '@tbell v12 o5 d4 r4 d4 r4 | o5 d1',
  V2: '@vstr v6 o4 b-1 | o4 a1',
  drums: 'K4 r4 K4 r4 | r1',
};
// CONTINUE?: the meter ticking, a walking bass waiting
const cont = {
  t16: 6,
  P1: 'L @mute v10 o5 d6 r12 d6 r12 f6 r12 e6 r12 | o5 c+4 r4 e4 r4',
  T: 'L @tbass o2 d4 a4 d4 a4 | o2 a4 e4 a4 c+4',
  V2: 'L @vstr v6 o4 f1 | o4 e1',
  drums: 'L [x4 x6 x12 x4 x6 x12]2',
};
// GAME OVER: a slow sad trombone of a tag
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 a4. g+4. g4 | o5 f+2 f2 | o5 e2 d2 | o5 d1',
  T: '@tbass o2 d1 | o2 d1 | o1 a2 a2 | o2 d1',
  V2: '@vstr v6 o4 f1 | o4 d1 | o4 c+2 e2 | o4 d1',
  drums: 'K8 K8 r4 r2 | r1 | K8 K8 r4 r2 | r1',
};
// the name entry: the radio vamp, lighter
const entry = {
  t16: 6,
  P1: 'L @vpluck v8 ' + tgen('F Dm7 Gm7 C7', ['1--..5..8...'], { inst: 'vpluck', base: 62, vol: 8 }),
  P2: 'L ' + tgen('F Dm7 Gm7 C7', ['...F-..F-...'], { inst: 'acc', base: 55, fbase: 57, vol: 7 }),
  T: 'L @tbass ' + walk('F Dm7 Gm7 C7', 28, 2),
  drums: 'L [' + RIDE + ']4',
};
// the ending at dawn: the title tune, slow and in major, horns and strings
const EA = 'D D G A7 D B7 Em7|A7 D', EB = 'G G F#7 F#7 Em7 A7 D A7';
const ending = {
  t16: 8,
  P1: 'L @horn v13 ~2,5 ' + tmA.replace(/b-/g, 'b').replace(/f6/g, 'f+6').replace(/f12/g, 'f+12').replace(/f2/g, 'f+2').replace(/f4/g, 'f+4').replace(/a-2/g, 'a2').replace(/c6/g, 'c+6').replace(/c12/g, 'c+12') + ' | @tpt v13 ~2,5 ' + tmA.replace(/b-/g, 'b').replace(/f6/g, 'f+6').replace(/f12/g, 'f+12').replace(/f2/g, 'f+2').replace(/f4/g, 'f+4').replace(/a-2/g, 'a2').replace(/c6/g, 'c+6').replace(/c12/g, 'c+12'),
  P2: 'L @acc v7 ' + gen(EA + ' ' + EA, '1.5.8.9.8.5.1.5.', 52),
  T: 'L @tbass ' + bassline(EA + ' ' + EA, '1.......5.......', 26),
  V1: 'L @vhorn v8 ' + gen(EA + ' ' + EA, '3-------5-------', 62),
  V2: 'L @vstr v6 ' + gen(EA + ' ' + EA, '3---------------', 60),
  drums: 'L [k8 h8 h8 h8 s8 h8 h8 h8]15 k8 h8 s8 h8 S16 S16 S16 S16 c+K4',
};

// sound effects
ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('sboost', { vol: [6, 9, 12, 14, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [3], pitLoop: 0, duty: [2, 1] });
ins('sring', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 19], arpLoop: 0, duty: [1] });
ins('sstamp', { vol: [15, 13, 10, 7, 4, 2, 0], arp: [0, 3, 6] });
ins('stype', { vol: [6, 3, 0], duty: [2] });
ins('shonk', Object.assign(sus([13, 14, 14, 13, 13, 13, 13, 12], [6, 3, 0]), { duty: [2], arp: [0, 4], arpLoop: 0 }));    // a two-tone horn
ins('sskid', { vol: [6, 8, 9, 9, 8, 9, 8, 9, 8, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 1, 0, 2, 0, 1], arpLoop: 0 });
ins('sphase', { vol: [10, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-6], pitLoop: 0, duty: [3], arp: [0, 12, 7], arpLoop: 0 });   // through a car: a ghostly falling shimmer
ins('smeow', { vol: [8, 11, 12, 12, 11, 10, 9, 8, 7, 5, 3, 1, 0], pit: [10, 8, 4, 0, -4, -8, -10, -12, -12], duty: [1] });
ins('sdoor', { vol: [12, 8, 4, 1, 0], arp: [0, 1] });
ins('sradio', { vol: [6, 8, 10, 8, 10, 7, 9, 6, 8, 5, 6, 3, 4, 2, 0], arp: [2, 5, 1, 6, 3, 0, 4], arpLoop: 0 });
ins('sprint', { vol: [8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 0], arp: [0, 2], arpLoop: 0 });
const SFX = {
  go: { A: '@shonk v13 =72 10 r3 =72 18', B: '@tbass =45 20', pri: 4 },
  honk: { A: '@shonk v10 =67 12 r2 =67 8', pri: 2 },
  dash: { A: '@sboost =55 30', N: '@swhoosh #2 26', B: '@sring v8 =60 12', pri: 4 },
  empty: { A: '@sbeep v9 =52 4 r2 @sbeep v9 =52 4', pri: 2 },
  bump: { N: '@sthud #9 8', B: '@stan v12 =36 8', pri: 3 },
  crash: { N: '@scrash v13 #6 18', A: '@sdie v11 =60 18', B: '@stan v14 =33 12', pri: 5 },
  skid: { N: '@sskid v9 #1 24', pri: 2 },
  phase: { A: '@sphase v12 =84 16', N: '@swhoosh #4 10', pri: 3 },
  near: { A: '@srise v9 =70 8', N: '@swhoosh #3 8', pri: 2 },
  splash: { N: '@scrunch #3 16', A: '@sdrop v9 =76 10', pri: 3 },
  meow: { A: '@smeow v12 =79 16', pri: 3 },
  door: { N: '@sdoor #8 4 r4 @sdoor #10 6', pri: 3 },
  pickup: { A: '@scoin =76 4 =83 4 =88 10', pri: 4 },
  late: { A: '@sbeep v11 =64 6 r4 @sbeep v11 =64 6 r4 @sbeep v11 =64 6', pri: 3 },
  fanfare: { A: '@scoin =79 3 =84 3 =88 3 =91 3 =96 16', B: '@sring v10 =72 14', N: '@scrash v6 #3 10', pri: 5 },
  drop: { A: '@scoin =79 4 =84 12', pri: 4 },
  extend: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =88 4 =91 4 =96 20', pri: 5 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  ok: { A: '@scoin =76 4 =83 4 =88 14', pri: 3 },
  bonus: { A: '@scoin =88 3 =92 3 =95 3 =100 12', pri: 4 },
  stamp: { N: '@sstamp #10 8', B: '@stan v14 =33 10', pri: 4 },
  page: { N: '@swhoosh #6 8', pri: 1 },
  type: { A: '@stype v5 =88 2', pri: 0 },
  radio: { N: '@sradio v9 #2 30', pri: 2 },
  print: { N: '@sprint v7 #12 40', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
};
window.TaxiMusic = { insts: I, songs: { title, story, select, st0, st1, st2, st3, st4, train, intro, clear, timeup, cont, over, entry, ending }, sfx: SFX };
})();
