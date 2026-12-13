/* ZERO LINE — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-zeroline-spec.md §6.
   An orbital action score: heroic minor-key themes with a wide synth-brass lift (the trooper going down the line), a
   heavy stomping beat for THE CLAMP. The instruments and arranging helpers are shared with HANDS UP! / DEMOLITION DROP
   (copied below; keep them in step when one is fixed). Every song's channels add up to the same length
   (tools/bitbox-music-check.js zeroline). */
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
   The score of ZERO LINE
   - "Zero Line" (title, A minor): the trooper's theme, a wide rising tune over a steady pulse.
   - "Station Zero" (stage 1, E minor, A-B-C): driving; B lifts into long soaring notes; C is a stop-time break.
   - "The Clamp" (boss, C minor): a stomping dotted beat, low brass on every bar.
   ===================================================================================================== */
ins('braam', Object.assign(sus([4, 7, 10, 13, 15, 14, 13, 12, 12, 11, 11, 10, 10, 10, 9], [6, 4, 3, 2, 1, 0])));   // low brass swell (saw)
const acc = (ch, b) => '@acc v8 ' + gen(ch, '1.5.8.5.1.5.8.5.', b || 55);
const pad = (ch, b) => '@vstr v6 ' + gen(ch, '3---------------', b || 62);
const chop = (ch, b) => '@vstac v6 ' + gen(ch, '..3.5...3.5...3.', b || 64);

const TT = 'Am F C G Am F G E';
const ttM = 'o5 e4 a4 b8 o6 c8 o5 b8 a8 | g4. e8 g4 r4 | e8 g8 o6 c8 e8 d4 c8 o5 b8 | o5 b2 r4 g8 b8 | ' +
  'o6 c4 o5 a4 o6 e4 d8 c8 | o6 c4. o5 a8 f4 a4 | b8 o6 d8 g8 f8 e8 d8 c8 o5 b8 | g+2 b4 e4';
const title = {
  t16: 6,
  P1: 'L @leadD v13 ' + ttM,
  P2: acc(TT, 50),
  T: '@tbass ' + bassline(TT, '1.5.8.5.1.5.8.5.', 28),
  V1: chop(TT, 62),
  V2: pad(TT, 60),
  drums: 'L [k8 h8 x8 h8 k8 k8 x8 h8]8',
};

const S1A = 'Em D C D Em Em C B', S1B = 'C D Bm Em C D B B', S1C = 'Am Am Em Em C D Em B';
const s1A = 'o5 e8 e16 e16 g8 a8 b4 a8 g8 | f+8 g8 a8 f+8 d4 r4 | e8 e16 e16 g8 a8 b8 o6 d8 e8 d8 | o6 c4 o5 b8 a8 f+2 | ' +
  'e8 e16 e16 g8 a8 b4 o6 e8 d8 | o5 b8 a8 g8 a8 b4 r4 | o6 c8 o5 b8 a8 g8 e8 g8 a8 o6 c8 | o5 b4 d+4 f+4 b4';
const s1B = 'o6 e4. d8 c4 o5 g4 | a4. b8 o6 c4 d4 | o6 d4. c8 o5 b4 f+4 | g2. e4 | ' +
  'o6 e4. d8 c4 e4 | f+4. e8 d4 a4 | o6 b2 a4 f+4 | d+2 r4 o5 b8 o6 d+8';
const s1C = 'o5 a16 r16 a16 r16 o6 c8 o5 a8 r2 | r2 o6 e16 r16 e16 r16 d8 c8 | o5 g16 r16 g16 r16 b8 g8 r2 | r2 o6 d16 r16 d16 r16 c8 o5 b8 | ' +
  'o5 e8 g8 o6 c8 e8 g8 e8 c8 o5 g8 | f+8 a8 o6 d8 f+8 a8 f+8 d8 o5 a8 | o5 b4 o6 e4 g4 b4 | o6 a4 g4 f+4 d+4';
const S1 = S1A + ' ' + S1B + ' ' + S1C;
const st1 = {
  t16: 5,
  P1: 'L @leadD v13 ' + s1A + ' | @tpt v13 ' + s1B + ' | @leadS v13 ' + s1C,
  P2: acc(S1A, 52) + ' @acc v8 ' + gen(S1B, '1.5.8.5.1.5.8.5.', 52) + ' @pizz v9 ' + gen(S1C, '1...5...1...5...', 52),
  T: '@tbass ' + bassline(S1A + ' ' + S1B, '1.18.15.1.18.5.8', 28) + ' ' + bassline(S1C, '1.....1.1.......', 28),
  V1: chop(S1A, 64) + ' @vhorn v9 ' + gen(S1B, '3-------5-------', 64) + ' @vstac v7 ' + gen(S1C, '1.......1.......', 64),
  V2: pad(S1, 59),
  S: '@sbrassS v9 ' + gen(S1A + ' ' + S1B, '1...............', 40) + ' @sbrassS v12 ' + gen(S1C, '1.....1.1.......', 40),
  drums: 'L [k8 h8 s8 h8 k8 k8 s8 h8]15 k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16 [K8 r8 r8 r8 r8 K8 K8 r8]7 B16 B16 B16 B16 B16 B16 B16 B16 R4 Z4',
};

const BO = 'Cm Cm Ab G Cm Cm Fm G';
const boM = 'o5 c8. c8. e-8 g4 f8 e-8 | d8. e-8. f8 g2 | a-8. g8. f8 e-4 c4 | b8. o6 c8. d8 o5 g2 | ' +
  'c8. c8. e-8 g4 o6 c8 d8 | o6 e-4 d8 c8 o5 b-4 g4 | a-8. g8. f8 a-4 o6 c4 | o5 b4 o6 d4 g4 f8 d8';
const boss = {
  t16: 5,
  P1: 'L @tpt v14 ' + boM + ' | @leadAD v13 ' + boM,
  P2: '@acc v8 ' + gen(BO + ' ' + BO, '1.5.1.5.1.5.8.5.', 48),
  T: '@tbass ' + bassline(BO + ' ' + BO, '1-11-11-1-11-15-', 24),
  V1: '@vstac v6 ' + gen(BO, '..3..3..3..3.3.3', 60) + ' @vhorn v9 ' + gen(BO, '3-------5-------', 60),
  V2: pad(BO + ' ' + BO, 55),
  S: '@braam v12 ' + gen(BO + ' ' + BO, '1-------1-------', 36),
  drums: 'L [K8 h16 h16 B8 h16 h16 K8 K8 B8 h8]15 K8 h16 h16 B8 h16 h16 B16 B16 B16 B16 R4',
};

const start = {
  t16: 6, loop: false,
  P1: '@tpt v14 o5 e8 g8 b8 o6 e4. r4 | o6 d+4 f+4 e2',
  T: '@tbass o2 e2 b2 | o2 b2 e2',
  V1: '@vhorn v10 o5 b4 o6 e4 g2 | o6 f+4 a4 g2',
  V2: '@vstr v7 o4 g1 | o4 b1',
  drums: 'k8 s8 k8 s8 k8 k8 s4 | S16 S16 S16 S16 S16 S16 S16 S16 c+K2',
};
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 o5 e8 g+8 b8 o6 e8 d+8 o5 b8 g+8 b8 | o6 c+8 e8 d+8 o5 b8 o6 f+4 d+4 | o6 e1',
  T: '@tbass o2 e2 b2 | o2 a2 b2 | o2 e1',
  V1: '@vhorn v10 o5 b2 o6 e2 | o6 c+2 d+2 | o5 b1',
  V2: '@vstr v7 o4 g+1 | o4 a1 | o4 g+1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16 | c+K1',
};
const miss = {
  t16: 7, loop: false,
  P1: '@leadF v12 o5 e8 d+8 d8 c+8 c2 | o4 b1',
  T: '@tbass o2 e2 d+2 | o1 b1',
  V2: '@vstr v6 o4 g1 | o4 f+1',
  drums: 'K4 r4 r2 | r1',
};
const cont = {
  t16: 8,
  P1: 'L @mute v10 o5 e8 r8 e8 r8 f8 r8 e8 r8 | o5 d+4 r4 d+4 r4',
  T: '@tbass o2 e4 e4 e4 e4 | o1 b4 b4 b4 b4',
  V2: '@vstr v6 o4 g1 | o4 f+1',
  drums: 'L [x8 x8 x8 x8 x8 x8 x8 x8]2',
};
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 a4. g4. f4 | o5 e4. d4. c4 | o4 a1',
  T: '@tbass o2 f1 | o2 e1 | o1 a1',
  V2: '@vstr v6 o4 a1 | o4 g+1 | o4 e1',
  drums: 'K8 K8 r4 r2 | K8 K8 r4 r2 | r1',
};
const entry = {
  t16: 7,
  P1: 'L @horn v9 ~3,4 o5 e1 | o5 d1 | o5 c1 | o4 b1',
  P2: '@pizz v8 ' + gen('Am G F E', '1.5.8.5.1.5.8.5.', 45),
  T: '@tbass o2 a1 | o2 g1 | o2 f1 | o2 e1',
  drums: 'L [x8 x8 x8 x8 k8 x8 x8 x8]4',
};
const allclear = {
  t16: 7, loop: false,
  P1: '@tpt v14 ~2,5 o5 e4. g+4. b4 | o6 e4. d+4. o5 b4 | o6 e1 | o6 e1',
  T: '@tbass o2 e2 c+2 | o2 a2 b2 | o2 e1 | o2 e1',
  V1: '@vhorn v10 o5 b2 o6 e2 | o6 c+2 d+2 | o5 b1 | o5 b1',
  V2: '@vstr v7 o4 g+1 | o4 a1 | o4 b1 | o4 b1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 S16 S16 S16 S16 S16 S16 S16 S16 | c+K1 | r1',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('sshot', { vol: [12, 9, 6, 3, 0], duty: [1], pit: [0, -12, -24] });
ins('sgat', { vol: [10, 6, 2, 0], duty: [2] });
ins('sboing', { vol: [13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-20, -10, 0, 8, 14, 18, 20, 21, 22], duty: [2] });
ins('swhistle', Object.assign(sus([6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 0]), { duty: [1], arp: [0, 4, 0, 4], arpLoop: 0 }));
const SFX = {
  jump: { A: '@sjump =60 14', pri: 1 },
  land: { N: '@sthud v7 #11 5', pri: 0 },
  thump: { N: '@sthud #10 6', pri: 1 },
  pip: { A: '@scoin v8 =88 3 =95 6', pri: 1 },
  flip: { A: '@srise =55 12', N: '@swhoosh #3 12', pri: 3 },
  nope: { A: '@sbeep v8 =48 4 r2 @sbeep v8 =48 4', pri: 1 },
  knife: { N: '@swhoosh #2 8', A: '@stone v8 =84 3', pri: 2 },
  blast: { A: '@szap v10 =79 6', pri: 1 },
  rail: { A: '@sshot v10 =60 4', N: '@sgat v9 #3 3', pri: 1 },
  scatter: { N: '@scrash v12 #9 12', A: '@sshot =55 6', pri: 2 },
  lance: { A: '@szap v8 =67 8', pri: 1 },
  pop: { A: '@sshot =84 5', N: '@sthud v6 #3 4', pri: 1 },
  boom1: { N: '@scrash v11 #12 18', pri: 2 },
  boom2: { N: '@scrash #15 40', B: '@stan v15 =24 24', pri: 4 },
  empty: { A: '@stone v10 =60 4 =55 8', pri: 2 },
  whiff: { A: '@stone v8 =67 4 =60 8', pri: 2 },
  pickup: { A: '@scoin =84 3 =91 8', pri: 3 },
  weapon: { A: '@scoin =72 3 =79 3 =84 3 =91 12', N: '@sthud #6 4', pri: 4 },
  rescue: { A: '@swhistle v9 =84 6 =91 10', pri: 3 },
  ouch: { A: '@sdrop =72 12', N: '@scrash v9 #6 8', pri: 4 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  huh: { A: '@sboing v9 =72 8', pri: 1 },
  ezap: { A: '@szap v7 =60 6', pri: 1 },
  epew: { A: '@sshot v9 =72 6', N: '@sthud v7 #5 4', pri: 1 },
  egat: { N: '@sgat v10 #6 4', pri: 1 },
  splat: { N: '@scrunch #10 10', A: '@sdrop v10 =60 8', pri: 2 },
  slash: { N: '@swhoosh #1 6', A: '@sclang v8 =76 6', pri: 2 },
  scream: { A: '@sfall v9 =84 24', pri: 2 },
  tink: { A: '@stone v7 =91 3', pri: 0 },
  thunk: { N: '@sthud v9 #8 5', pri: 0 },
  crash: { N: '@scrunch #8 14', A: '@stone v9 =55 3 =50 6', pri: 2 },
  count: { A: '@scoin v9 =88 3', pri: 1 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  clank: { N: '@sthud #2 6', A: '@sclang v9 =60 8', pri: 2 },
  throw: { N: '@swhoosh #6 10', pri: 1 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  stamp: { N: '@sthud #12 6', B: '@stan v14 =29 10', pri: 3 },
  type: { A: '@sbeep v6 =91 2', pri: 0 },
  saw: { N: '@snoise v7 #2 6', pri: 0 },
  snap: { A: '@sclang =72 8', N: '@scrash v10 #6 10', pri: 3 },
};
window.ZerolineMusic = { insts: I, songs: { title, st1, boss, start, clear, miss, cont, over, entry, allclear }, sfx: SFX };
})();
