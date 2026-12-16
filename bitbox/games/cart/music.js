/* CART RUSH — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-cart-spec.md §7.
   Frontier mine-railroad music, not arcade music: a train beat under everything ("chugga-chugga" on ghost hats and
   snare), banjo forward rolls written out as the accompaniment, a fiddle / harmonica lead that scoops into its notes,
   boom-chick bass on root and fifth. Each line has its own key and colour —
   No.7's title ballad in G, the Copper Line breakdown in G, the Crystal Grotto in D with lydian G#s, the Magma Foundry
   on the Andalusian cadence (Am G F E, an anvil for a snare), the Ice Trestle's high lonesome B minor, the Mother Lode
   in G minor breaking into G major — and RUSH! doubles the breakdown.
   The instruments and arranging helpers are the ones BROOM EXPRESS shares (copied below; keep them in step when one is
   fixed). Every song's channels add up to the same length (node tools/bitbox-music-check.js cart). */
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
   The score of BROOM EXPRESS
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
// one line's piece from its sections. o = { t16, scale, ab (accompaniment base), bb (bass base), loop (the section the
// loop returns to), accI (the accompaniment's voice, default the banjo), secs: [{ ch, m (tune MML or null),
// acc: [16-step patterns], bass, v2: 'pad'|'chop'|'harm'|'arp', saw, sawI, d0 (first drum bar), dr (groove bar), fill (last bar),
// lead (instrument for the whole section) }] }
// the banjo break (a bluegrass "break"): the banjo takes the tune inside its own forward roll — every note of the tune lands
// on its step as the top of the roll, loud, and the roll fills the steps between with chord tones under it, soft
function scruggs(src, chart, t16, base, sh) {
  const r = Chip_.compileLine(src, { t16, macros: {}, instIdx: () => 0 }), TL = timeline(chart), n = TL.length;
  const at = new Map(); for (const e of r.ev) at.set(Math.round(e.t / t16), e.p + (sh == null ? -12 : sh));   // an octave under the fiddle's line
  const ROLLS = [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 0, 1];   // thumb-index-middle forward roll, 3 against 4
  let out = ' @banjo', mel = null;
  for (let k = 0; k < n; k++) {
    if (at.has(k)) { mel = at.get(k); out += ` v13 =${mel} 16`; continue; }
    const v = voicing(TL[k], base).filter(p => mel == null || p <= mel - 3);
    const pick = v.length ? v.slice(-3) : [rootIn(TL[k], base)];
    out += ` v${k % 4 === 2 ? 8 : 6} =${pick[Math.min(pick.length - 1, ROLLS[k % 16])]} 16`;
  }
  return out;
}
const MID = 'k8 h8 s8 h8 k8 s16 s16 S16 S16 S16 S16';   // the half-way fill of an 8-bar section (bar 4)
function piece(o) {
  const out = { t16: o.t16, P1: '', P2: '', T: '', V2: '', S: '', drums: '', keys: [], echo: [['V1', 'P1', 3 * o.t16, 5, 0, o.echoI || 'vecho']] };
  let bar0 = 0;
  o.secs.forEach((s, k) => {
    const L = k === o.loop ? ' L ' : ' ', nb = nbar(s.ch);
    if (s.k) out.keys.push([bar0, bar0 + nb, s.k]);
    if (s.brk) {   // the banjo break: the banjo has the tune, the harmonica holds guide tones, a fiddle chop on the off-beats
      out.P1 += L + '@harp ' + guide(s.ch, s.gr || '3-------3-------', o.gb || 58, 9);
      out.P2 += L + scruggs(s.m, s.ch, o.t16, o.ab || 55, s.sh);
    } else {
      const tune = s.m ? (s.lead ? `@${s.lead} v13 ${s.m}` : '@lead v13 ' + express('@lead ' + s.m)) : rest(nb);
      out.P1 += L + tune;
      const mask = s.m ? leadMask(tune, o.t16, nb * 16) : new Uint8Array(nb * 16);
      out.P2 += L + accomp(s.ch, s.acc, { base: o.ab || 55, vol: s.accV || o.accV || 8, mask, scale: o.scale, faBase: o.fb || 57, faLift: 0, inst: s.accI || o.accI || 'banjo' });
    }
    out.T += L + '@tbass ' + bassline(s.ch, s.bass, o.bb || 31);
    const tuneH = s.m && !s.brk ? (s.lead ? `@${s.lead} v13 ${s.m}` : '@lead v13 ' + express('@lead ' + s.m)) : null;
    out.V2 += L + (s.v2 === 'harm' && tuneH ? harmony(tuneH, s.ch, o.t16, o.scale, s.hI || 'vhorn', 8)
      : s.v2 === 'chop' ? '@vstac v7 ' + gen(s.ch, s.chop || '....3.5.....3.5.', o.cb || 64)
      : s.v2 === 'arp' ? '@vpluck v7 ' + gen(s.ch, s.arp || '8.5.3.5.8.5.3.5.', o.cb || 64)
      : '@vstr v6 ' + gen(s.ch, '3---------------', o.pb || 60));
    out.S += L + (s.saw ? `@${s.sawI || 'sbrassS'} v${s.sawV || 9} ` + gen(s.ch, s.saw, 40) : rest(nb));
    // the groove, with a half-way fill in an 8-bar section and the section's own fill into the next
    const body = nb - (s.d0 ? 1 : 0) - 1;
    out.drums += L + (s.d0 ? s.d0 + ' ' : '') + (nb === 8 && s.d0 && s.mid !== false ? `[${s.dr}]2 ${s.mid || MID} [${s.dr}]3 ` : body > 0 ? `[${s.dr}]${body} ` : '') + s.fill;
    bar0 += nb;
  });
  if (!out.S.replace(/[\sLr1]/g, '')) delete out.S;
  if (!out.keys.length) delete out.keys;
  return out;
}

/* =====================================================================================================
   The score of CART RUSH
   ===================================================================================================== */
// the line's own voices: a banjo (bright, quick decay, the rolls) and a harmonica (reedy 25%, swells in, a slow vibrato)
ins('banjo', { vol: [14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1, 1, 0] });
ins('harp', Object.assign(sus([6, 9, 11, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9], [5, 3, 1, 0]), { duty: [1, 1, 2, 1], dutyLoop: 2, pit: [-20, 8, 6, 4, 2] }));   // pit accumulates (16 a semitone): a bend up into the note
const SC_G = [7, 9, 11, 0, 2, 4, 6], SC_D = [2, 4, 6, 7, 9, 11, 1], SC_AH = [9, 11, 0, 2, 4, 5, 7, 8], SC_Bm = [11, 1, 2, 4, 6, 7, 9], SC_Gm = [7, 9, 10, 0, 2, 3, 5];
// the train beat (ghost hats between: "chugga-chugga"), a lighter shuffle, the forge's anvil, the gallop
const TRAIN = 'k16 g16 h16 g16 s16 g16 h16 g16 k16 g16 h16 g16 s16 g16 h16 h16';
const TRAIN2 = 'k16 g16 h16 k16 s16 g16 h16 g16 k16 g16 k16 g16 s16 g16 s16 h16';
const LIGHT = 'k8 h8 x8 h8 k8 h16 h16 x8 h8';
const FORGE = 'K8 h8 x8 h8 k16 k16 h8 x8 x8';
const GAL = 'k8 k16 h16 s8 h8 k16 k16 h8 s8 h8';
const FILL1 = 'k8 s16 s16 s8 s16 s16 S16 S16 S16 S16 R4', FILL2 = 'k8 h8 s8 h8 S16 S16 S16 S16 S8 S8', FILLT = 'T8 T8 u16 u16 t16 t16 u8 t8 S16 S16 S8';
// banjo forward rolls over the wide voicing (thumb · index · middle), and a backward roll for the B tunes
const ROLL = '0240240402402404', ROLLB = '4204204024204202', PINCH = '0.4.2.4.0.4.2.4.';

// the title: "Number Seven" — G major, a western ballad on the harmonica over the train beat
const TA = 'G G C G G Em A7 D', TB = 'C D Bm Em C D G D';
const tmA = 'o5 d8 g8 b4 a8 g8 e4 | o5 d8 g8 b8 o6 d8 e4 d4 | o6 e8. d16 c8 o5 b8 a4 g4 | o5 b4. a8 g2 | ' +
  'o5 d8 g8 b4 a8 g8 e4 | o5 g8 e8 d8 e8 g4 b4 | o5 a8 b8 o6 c+8 e8 d8 c+8 o5 b8 a8 | o5 a2 f+4 r4';
const tmB = 'o6 e4. d8 e8 g8 e4 | o6 d4. c8 o5 b8 a8 f+4 | o5 b8 o6 d8 f+8 d8 b4 a4 | o6 g2 e4 r4 | ' +
  'o6 e4. d8 e8 g8 a4 | o6 a8 g8 f+8 e8 d4 a4 | o6 b8 a8 g8 d8 e8 d8 o5 b8 g8 | o5 a2. r4';
const title = piece({
  t16: 7, scale: SC_G, ab: 52, loop: 0, accV: 7,
  secs: [
    { ch: TA, m: tmA, lead: 'harp', acc: [PINCH], bass: '1.......5.......', v2: 'pad', d0: 'c+' + TRAIN, dr: TRAIN, fill: 'k16 g16 h16 g16 s16 g16 h16 g16 S16 S16 S16 S16 S8 S8' },
    { ch: TB, m: tmB, lead: 'harp', acc: [ROLL], bass: '1.......5.....a.', v2: 'harm', hI: 'vhorn', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
  ],
});
// the story: the title's tune on a music box at the miners' office
const story = {
  t16: 8,
  P1: 'L @bell v12 ' + tmA,
  P2: 'L @pluck v7 ' + gen(TA, '1...5...8...5...', 52),
  T: 'L @tbass ' + bassline(TA, '1.......5.......', 31),
  V2: 'L ' + pad(TA, 60),
};
// the shift board: waiting at the platform, a banjo idling and the clock
const SL = 'G C G D G C D G';
const select = {
  t16: 7,
  P1: 'L @banjo v10 ' + gen(SL, '1.3.5.8.5.3.1...', 64),
  P2: 'L @bell v8 o6 b2 r2 | o7 c2 r2 | o6 b2 r2 | o6 a2 r2 | o6 b2 r2 | o6 g2 r2 | o6 f+2 r2 | o6 g2 r2',
  T: 'L @tbass ' + bassline(SL, '1.......5.......', 31),
  V2: 'L ' + pad(SL, 60),
  drums: 'L [x8 h8 x8 h8 x8 h8 x8 h8]8',
};

// LINE 1 "Copper Line" — a G major breakdown: the fiddle tune, a high part on C, the bridge drops into E minor and back
const H_A = 'o5 g8 a8 b8 o6 d8 e8 d8 o5 b8 g8 | o5 a8 b8 g8 e8 d4 d4 | o5 e8 g8 o6 c8 e8 d8 c8 o5 a8 g8 | o5 b8 g8 a8 b8 g4 r4 | ' +
  'o5 g8 a8 b8 o6 d8 e8 g8 e8 d8 | o6 d8 o5 b8 o6 d8 e8 d4 o5 b4 | o5 a8 b8 o6 d8 c8 o5 b8 a8 f+8 a8 | ';
const H_B = 'o6 e4 g4 e8 d8 c8 d8 | o6 e8 g8 a8 g8 e4 c4 | o6 d4 g4 d8 c8 o5 b8 a8 | o5 b8 o6 d8 g8 d8 b4 r4 | ' +
  'o6 e4 g4 a8 g8 e8 g8 | o6 f+8 e8 d8 e8 f+4 a4 | o6 g8 f+8 e8 d8 e8 d8 o5 b8 a8 | o5 g2 o6 d4 r4';
const st0 = piece({
  t16: 5, scale: SC_G, ab: 52, loop: 1, accV: 7,
  secs: [
    { ch: 'G G D D', m: 'r1 | r1 | r1 | r2 o5 d8 e8 f+8 a8', acc: [ROLL], bass: '1...5...1...5...', v2: 'chop',
      d0: 'k8 g8 h8 g8 k8 g8 h8 g8', dr: TRAIN, fill: FILL1 },
    { ch: 'G G C G G G D G', m: H_A + 'o5 g2. r4', acc: [ROLL], bass: '1...5...1...5...', v2: 'chop',
      d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL2 },
    { ch: 'C C G G C D G G', m: H_B,
      acc: [ROLLB], bass: '1...5...1...5.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1.....1.....1...',
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
    { ch: 'G G C G G G D G', m: H_A + 'o5 g4 r8 o5 b8 o6 d8 e8 f+8 g8', acc: [ROLL], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL1 },
    { ch: 'Em Em D D C G Am D', m: 'o6 e8. f+16 g8 e8 b4 g4 | o6 f+8 g8 f+8 e8 b4 e4 | o6 f+8. g16 a8 f+8 d4 a4 | o6 a8 g8 f+8 e8 f+4 d4 | ' +
      'o6 e8 g8 o7 c8 o6 g8 e4 c4 | o6 d8 g8 b8 g8 d4 o5 b4 | o6 c8 e8 a8 g8 e8 c8 o5 a8 o6 c8 | o6 d4 c4 o5 b4 a4',
      acc: ['F---F---F---F---', 'F-------F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '..3...5...3...5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL1 },
    // the banjo break over the B tune (a stop-time bar to open it), the A tune a whole step up with the harmony, and a
    // two-bar turnaround on the home key's dominant back to the top
    { ch: 'C C G G C D G G', m: H_B, brk: 1, bass: '1...5...1...5.a.', v2: 'chop', chop: '..3...5...3...5.', d0: 'c+K4 r4 r2', dr: TRAIN, fill: FILL1 },
    { ch: 'G G C G G G D G', m: H_A + 'o5 g2. r4', k: 2, acc: [ROLL], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
    { ch: 'D D', m: 'o6 a8 g8 f+8 e8 d8 c8 o5 b8 a8 | o5 g8 a8 b8 o6 c8 d4 r4', acc: ['F-------F-------'], bass: '1...5...1...5...', v2: 'chop', saw: '1-------1-------', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL1 },
  ],
});
// LINE 2 "Crystal Grotto" — D major with lydian G#s ringing off the walls; the bridge goes down to B minor
const G_A = 'o5 a8 o6 d8 f+8 a8 g+4 f+4 | o6 e8 f+8 g+8 a8 b4 g+4 | o6 f+8 a8 o7 d8 o6 a8 f+4 d4 | o6 e2 b4 r4 | ' +
  'o6 d8 f+8 b8 a8 f+4 d4 | o6 e8 g+8 b8 g+8 e4 d4 | o6 c+8 e8 a8 g+8 e8 c+8 o5 b8 a8 | ';
const G_B = 'o6 d4. e8 d8 o5 b8 g4 | o6 c+4. d8 e8 c+8 o5 a4 | o6 c+8 e8 f+8 a8 g+8 f+8 e8 c+8 | o6 d2 o5 b4 r4 | ' +
  'o6 b4. a8 g8 f+8 d4 | o6 e8 f+8 e8 d8 c+4 e4 | o6 f+8 e8 d8 c+8 d8 f+8 a8 o7 d8 | o7 d2 o6 a4 r4';
const st1 = piece({
  t16: 6, scale: [2, 4, 6, 8, 9, 11, 1], ab: 52, loop: 1, accV: 7, accI: 'accW',
  secs: [
    { ch: 'D E D E', m: 'r1 | r1 | r1 | r2 o5 e8 g+8 b8 o6 c+8', acc: ['F-------F-------'], bass: '1.......5.......', v2: 'arp', arp: '8...5...9...5...',
      d0: 'H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16', dr: LIGHT, fill: FILL1 },
    { ch: 'D E D E Bm E A A', m: G_A + 'o5 a2. r4', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.....5.1...5...', v2: 'arp', arp: '8...5...9...5...',
      d0: 'c+' + LIGHT, dr: LIGHT, fill: FILL2 },
    { ch: 'G A F#m Bm G A D D', m: G_B,
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1...5...1...5.a.', v2: 'pad', saw: '1-------1-------', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
    { ch: 'D E D E Bm E A A', m: G_A + 'o5 a4 r8 o5 a8 b8 o6 c+8 d8 e8', acc: ['1.5.8.9.8.5.1.5.'], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL1 },
    { ch: 'Bm Bm G G Em Em A A', m: 'o6 f+4 b4 a8 f+8 d4 | o6 e8 f+8 d8 c+8 o5 b2 | o6 d4 g4 f+8 e8 d4 | o6 b2 g4 r4 | ' +
      'o6 e8 g8 b8 o7 d8 c+8 o6 b8 g8 e8 | o6 f+8 g8 e8 d8 e4 g4 | o6 a8 g8 f+8 e8 c+8 e8 g8 f+8 | o6 e4 c+4 o5 a8 b8 o6 c+8 e8',
      acc: ['F-------F-------'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + LIGHT, dr: LIGHT, fill: FILL1 },
    { ch: 'G A F#m Bm G A D D', m: G_B, brk: 1, bass: '1...5...1...5.a.', v2: 'chop', chop: '..3...5...3...5.', d0: 'c+K4 r4 r2', dr: LIGHT, fill: FILL1 },
    { ch: 'D E D E Bm E A A', m: G_A + 'o5 a2. r4', k: 2, acc: ['1.5.8.9.8.5.1.5.'], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL2 },
    { ch: 'A A', m: 'o6 e8 d8 c+8 o5 b8 a8 g+8 f+8 e8 | o5 a8 b8 o6 c+8 d8 e4 r4', acc: ['F-------F-------'], bass: '1...5...1...5...', v2: 'chop', saw: '1-------1-------', sawI: 'sbrass', sawV: 7, d0: 'c+' + LIGHT, dr: LIGHT, fill: FILL1 },
  ],
});
// LINE 3 "Magma Foundry" — the Andalusian cadence (Am G F E) with an anvil on the backbeat; the bridge sits on F and E
const F_A = 'o6 e8 c8 o5 a8 o6 c8 e4 a4 | o6 g8 f8 e8 d8 g4 d4 | o6 c8 d8 e8 f8 e8 d8 c8 o5 a8 | o5 g+2 b4 r4 | ' +
  'o6 e8 c8 o5 a8 o6 c8 e4 a4 | o6 b8 a8 g8 f8 g4 d4 | o6 f8 e8 d8 c8 o5 b8 a8 g+8 a8 | ';
const F_B = 'o6 d4. f8 a4 f4 | o6 e4. c8 o5 a4 o6 c4 | o6 d8 e8 f8 g8 a8 g8 f8 d8 | o6 e2 g+4 r4 | ' +
  'o6 f4. g8 a4 o7 d4 | o7 c8 o6 b8 a8 g+8 a4 e4 | o6 f8 e8 d8 c8 d8 c8 o5 b8 a8 | o5 g+4 b4 o6 d4 e4';
const st2 = piece({
  t16: 5, scale: SC_AH, ab: 55, loop: 1, accI: 'acc',
  secs: [
    { ch: 'E F E F', m: 'r1 | r1 | r1 | r2 o5 e8 f8 g+8 b8', acc: ['F-------F-------'], bass: '1.11.11.1.11.5.8', v2: 'pad', saw: '1.......1.......',
      d0: 'K4 r4 x4 r4', dr: FORGE, fill: 'K8 s16 s16 x8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Am G F E Am G F E', m: F_A + 'o5 g+2. r4', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.11.11.1.11.5.8', v2: 'chop', chop: '3.3.5.5.3.3.5.5.', saw: '1.......1.....1.',
      d0: 'c+' + FORGE, dr: FORGE, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'Dm Am Dm E Dm Am F E', m: F_B,
      acc: ['1.5.8.5.3.5.8.5.'], bass: '1.8.1.8.1.8.1.a.', v2: 'pad', saw: '1.....1.....1...',
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'Am G F E Am G F E', m: F_A + 'o5 g+4 r8 o5 e8 g+8 b8 o6 d8 e8', acc: ['1.5.8.5.1.5.8.5.'], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + FORGE, dr: FORGE, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'F F E E Dm Dm E E', m: 'o6 a4 f4 c8 d8 e8 f8 | o6 e8 d8 c8 o5 a8 o6 c4 f4 | o6 g+4. a8 b4 g+4 | o6 e2 r2 | ' +
      'o6 a8 g8 f8 e8 d8 f8 a8 o7 d8 | o7 c8 o6 a8 f8 a8 o7 d4 o6 a4 | o6 b8 a8 g+8 f8 e8 f8 g+8 b8 | o7 e4 d4 o6 b4 g+4',
      acc: ['F---F---F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '3.3.5.5.3.3.5.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 8,
      d0: 'c+' + FORGE, dr: FORGE, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Dm Am Dm E Dm Am F E', m: F_B, brk: 1, bass: '1...5...1...5.a.', v2: 'chop', chop: '..3...5...3...5.', d0: 'c+K4 r4 r2', dr: FORGE, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Am G F E Am G F E', m: F_A + 'o5 g+2. r4', k: 2, acc: ['1.5.8.5.1.5.8.5.'], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7, d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'E E', m: 'o6 e8 d8 c8 o5 b8 a8 g+8 f8 e8 | o5 g+8 b8 o6 d8 f8 e4 r4', acc: ['F-------F-------'], bass: '1...5...1...5...', v2: 'chop', saw: '1-------1-------', sawI: 'sbrass', sawV: 7, d0: 'c+' + FORGE, dr: FORGE, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
  ],
});
// LINE 4 "Ice Trestle" — a high lonesome B minor over the long drop; the bridge climbs E minor → F#
const I_A = 'o5 f+4 b4 o6 d4. c+8 | o5 b4 a8 f+8 b2 | o5 g4 b4 o6 d4 e8 d8 | o6 f+2 d4 r4 | ' +
  'o6 f+4. e8 d4 c+8 o5 b8 | o6 d4 c+8 o5 b8 f+2 | o5 g8 a8 b8 o6 d8 e4 g4 | ';
const I_B = 'o6 g4. f+8 g4 b4 | o6 a4. g8 e4 c+4 | o6 d8 e8 f+8 a8 f+4 d4 | o5 b2. r4 | ' +
  'o6 g4. a8 b4 o7 d4 | o7 c+8 o6 b8 a8 g8 e4 a4 | o6 a+8 b8 o7 c+8 o6 a+8 f+4 e4 | o6 c+4 e4 f+4 r4';
const st3 = piece({
  t16: 6, scale: SC_Bm, ab: 52, loop: 1, accV: 7,
  secs: [
    { ch: 'Bm G Bm F#', m: 'r1 | r1 | r1 | r2 r8 o5 c+8 e8 a+8', acc: ['F-------F-------'], bass: '1.......5...1...', v2: 'arp', arp: '8...5...9...5...',
      d0: 'H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16 H16', dr: 'k8 H16 H16 s8 H16 H16 k8 H16 H16 s8 H8', fill: FILL1 },
    { ch: 'Bm Bm G D Bm Bm Em F#', m: I_A + 'o6 f+2. r4', acc: [PINCH], bass: '1.......5...1...', v2: 'arp', arp: '8...5...9...5...',
      d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL2 },
    { ch: 'G A D Bm G A F# F#', m: I_B,
      acc: [ROLLB], bass: '1...5...1...5.a.', v2: 'pad', saw: '1-------1-------', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
    { ch: 'Bm Bm G D Bm Bm Em F#', m: I_A + 'o6 f+4 r8 o6 c+8 e8 f+8 a8 a+8', acc: [ROLL], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 6,
      d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL1 },
    { ch: 'Em F#m G A Em F#m G F#', m: 'o6 b4 g4 e4 g8 b8 | o6 a4 f+4 c+4 f+8 a8 | o6 b8 o7 d8 c+8 o6 b8 g4 d4 | o6 e2 a4 r4 | ' +
      'o6 g8 a8 b8 o7 d8 e4 d4 | o7 c+4 o6 a4 f+4 a4 | o6 b8 a8 g8 f+8 e8 d8 c+8 o5 b8 | o5 a+4 o6 c+4 e4 f+4',
      acc: ['F-------F-------'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 7,
      d0: 'c+k8 h8 s8 h8 k16 k16 h8 s8 h8', dr: 'k8 h8 s8 h8 k16 k16 h8 s8 h8', fill: FILL1 },
    { ch: 'G A D Bm G A F# F#', m: I_B, brk: 1, bass: '1...5...1...5.a.', v2: 'chop', chop: '..3...5...3...5.', d0: 'c+K4 r4 r2', dr: TRAIN, fill: FILL1 },
    { ch: 'Bm Bm G D Bm Bm Em F#', m: I_A + 'o6 f+2. r4', k: 2, acc: [ROLL], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN2, dr: TRAIN2, fill: FILL2 },
    { ch: 'F# F#', m: 'o6 f+8 e8 d8 c+8 o5 b8 a+8 g8 f+8 | o5 a+8 o6 c+8 e8 g8 f+4 r4', acc: ['F-------F-------'], bass: '1...5...1...5...', v2: 'chop', saw: '1-------1-------', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN, dr: TRAIN, fill: FILL1 },
  ],
});
// LINE 5 "Mother Lode" — G minor at a gallop; the bridge strikes gold and breaks into G major
const M_A = 'o5 g8 b-8 o6 d8 g8 f8 d8 c8 o5 b-8 | o5 a8 b-8 g8 d8 g4 b-4 | o6 e-8 d8 c8 o5 b-8 g8 b-8 o6 e-8 g8 | o6 f4. e-8 c4 o5 a4 | ' +
  'o5 g8 b-8 o6 d8 g8 a8 g8 f8 d8 | o6 g4 f8 d8 o5 b-4 g4 | o6 c8 d8 e-8 g8 f8 e-8 d8 c8 | ';
const M_B = 'o6 g4. f8 e-4 b-4 | o6 a4. g8 f4 c4 | o6 d8 f8 a8 f8 d8 c8 o5 a8 o6 c8 | o6 d2 o5 b-4 r4 | ' +
  'o6 g4. a8 b-4 o7 e-4 | o7 d8 c8 o6 b-8 a8 f4 a4 | o6 a8 b-8 a8 f+8 d4 f+4 | o6 a4 f+4 d4 c4';
const st4 = piece({
  t16: 5, scale: SC_Gm, ab: 55, loop: 1,
  secs: [
    { ch: 'Gm D', m: 'r1 | o5 d4 e-8 f+8 g8 a8 b-8 o6 c8', acc: ['F-------F-------'], bass: '1.11.11.1.11.5.8', v2: 'pad', saw: '1.......1.......',
      d0: 'K4 r4 K4 r4', dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Gm Gm Eb F Gm Gm Cm D', m: M_A + 'o6 d2 f+4 r4', acc: [ROLL], bass: '1.11.11.1.11.5.8', v2: 'pad', saw: '1.......1.....1.',
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'Eb F Dm Gm Eb F D D', m: M_B,
      acc: [ROLLB], bass: '1.8.1.8.1.8.1.a.', v2: 'chop', chop: '3.3.5.5.3.3.5.5.', saw: '1.....1.....1...',
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'Gm Gm Eb F Gm Gm Cm D', m: M_A + 'o6 d4 r8 o5 a8 b-8 o6 c8 d8 f+8', acc: [ROLL], bass: '1.81.8.81.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7,
      d0: 'c+' + GAL, dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'C D Bm Em C D G D', m: 'o6 e4. g8 o7 c4 o6 g4 | o6 f+4. a8 o7 d4 o6 a4 | o6 b8 a8 f+8 d8 f+4 b4 | o6 g2 e4 r4 | ' +
      'o6 e8 g8 o7 c8 e8 d8 c8 o6 b8 a8 | o6 f+8 a8 o7 d8 f+8 e8 d8 c8 o6 a8 | o6 b8 o7 d8 g8 d8 o6 b4 g4 | o6 a4 f+4 d4 o5 a4',
      acc: ['F---F---F---F---'], bass: '1.8.1.8.1.8.1.a.', v2: 'arp', arp: '8.5.3.5.8.5.3.5.', saw: '1-------5-------', sawI: 'sbrass', sawV: 8,
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Eb F Dm Gm Eb F D D', m: M_B, brk: 1, bass: '1...5...1...5.a.', v2: 'chop', chop: '..3...5...3...5.', d0: 'c+K4 r4 r2', dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
    { ch: 'Gm Gm Eb F Gm Gm Cm D', m: M_A + 'o6 d2 f+4 r4', k: 2, acc: [ROLL], bass: '1.8.5.8.1.8.5.8.', v2: 'harm', saw: '1.......1.......', sawI: 'sbrass', sawV: 7, d0: 'c+' + TRAIN2, dr: TRAIN2, fill: 'K8 h8 S8 h8 S16 S16 S16 S16 B8 B8' },
    { ch: 'D D', m: 'o6 d8 c8 o5 b-8 a8 g8 f+8 e-8 d8 | o5 f+8 a8 o6 c8 e-8 d4 r4', acc: ['F-------F-------'], bass: '1...5...1...5...', v2: 'chop', saw: '1-------1-------', sawI: 'sbrass', sawV: 7, d0: 'c+' + GAL, dr: GAL, fill: 'K8 s16 s16 B8 s16 s16 B16 B16 B16 B16 R4' },
  ],
});
// RUSH!: the breakdown at double time, a short loop
const rush = piece({
  t16: 4, scale: SC_G, ab: 52, loop: 0,
  secs: [
    { ch: 'G C D G G C D G', m: 'o6 g8 a8 b8 g8 a8 g8 e8 d8 | o6 e8 g8 o7 c8 o6 g8 e8 c8 d8 e8 | o6 f+8 a8 o7 d8 o6 a8 f+8 d8 e8 f+8 | o6 g8 d8 o5 b8 o6 d8 g4 r4 | ' +
      'o6 b8 g8 b8 o7 d8 c8 o6 b8 a8 g8 | o6 e8 g8 o7 c8 e8 d8 c8 o6 b8 a8 | o6 f+8 e8 d8 e8 f+8 a8 g8 f+8 | o6 g4 d4 g4 r4',
      acc: [ROLL], bass: '1.5.1.5.1.5.1.5.', v2: 'chop', chop: '..3...3...3...3.', saw: '1...1...1...1...',
      d0: 'c+' + TRAIN2, dr: TRAIN2, fill: 'k16 g16 s16 s16 S16 g16 s16 s16 S16 S16 S16 S16 S16 S16 S16 S16' },
  ],
});

// the practice spur: unhurried, G major, on the harmonica
const TR = 'G Em C D G Em C D';
const train = {
  t16: 7,
  P1: 'L @harp v12 o5 d4 g4 b4 g4 | o5 e4 g4 b2 | o5 e4 g4 o6 c4 o5 b4 | o5 a2. r4 | o5 b4 o6 d4 o5 b4 g4 | o5 g4 b4 o6 e2 | o6 e4 d4 c4 o5 a4 | o5 f+2 d4 r4',
  P2: 'L @banjo v7 ' + accomp(TR, [PINCH], { base: 52, vol: 6, scale: SC_G, inst: 'banjo' }),
  T: 'L @tbass ' + bassline(TR, '1.......5.......', 31),
  V2: 'L ' + pad(TR, 60),
  drums: 'L [k8 g8 h8 g8 s8 g8 h8 g8]8',
};
// the line's brass plate: a whistle-and-banjo call to the platform (not looped)
const intro = {
  t16: 6, loop: false,
  P1: '@tpt v13 o5 d8 g8 b8 o6 d8 g4 r4 | o6 e8 d8 c8 e8 d4 r4',
  P2: '@banjo v9 ' + accomp('G D', [ROLL], { base: 52, vol: 8, scale: SC_G, inst: 'banjo' }),
  T: '@tbass o2 g4 d4 g4 r4 | o2 d4 a4 d4 r4',
  V2: '@vstr v7 o4 b1 | o4 a2 f+4 r4',
  drums: 'k16 g16 h16 g16 s16 g16 h16 g16 k16 g16 h16 g16 s16 g16 h16 h16 | S16 S16 S16 S16 S8 S8 c+K4 r4',
};
// the line cleared: a bright fanfare with a banjo run (not looped)
const clear = {
  t16: 6, loop: false,
  P1: '@tpt v14 ~2,5 o5 b8 o6 d8 g8 b8 a4 g4 | o6 e8 g8 o7 c8 e8 d4 o6 b4 | o6 a8 b8 o7 c8 d8 e4 f+4 | o7 g1',
  P2: '@banjo v8 ' + accomp('G C D G', [ROLL], { base: 52, vol: 8, scale: SC_G, inst: 'banjo' }),
  T: '@tbass o2 g2 d2 | o2 c2 g2 | o2 d2 d2 | o2 g1',
  V1: '@vhorn v10 o5 b2 o6 d2 | o6 e2 g2 | o5 f+2 a2 | o5 b1',
  V2: '@vstr v7 o4 g1 | o4 g1 | o4 f+1 | o4 g1',
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 k8 h8 s8 h8 | S16 S16 S16 S16 S16 S16 S16 S16 S8 S8 S8 S8 | c+K1',
};
// TIME UP: the lamp gutters out
const timeup = {
  t16: 7, loop: false,
  P1: '@leadF v12 o6 d8 c+8 c8 o5 b8 b-2 | o5 a1',
  T: '@tbass o2 g2 f+2 | o1 a1',
  V1: '@bell v11 o6 d4 r4 d4 r4 | o6 d1',
  V2: '@vstr v6 o4 b-1 | o4 a1',
  drums: 'K4 r4 K4 r4 | r1',
};
// CONTINUE?: the oil lamp burning down
const cont = {
  t16: 8,
  P1: 'L @mute v10 o5 g8 r8 g8 r8 a8 r8 g8 r8 | o5 f+4 r4 f+4 r4',
  T: 'L @tbass o2 g4 g4 g4 g4 | o2 d4 d4 d4 d4',
  V2: 'L @vstr v6 o4 b1 | o4 a1',
  drums: 'L [x8 x8 x8 x8 x8 x8 x8 x8]2',
};
// GAME OVER: caved in
const over = {
  t16: 9, loop: false,
  P1: '@horn v11 ~3,4 o5 b-4. a4. g4 | o5 f4. e-4. d4 | o4 b-2 o5 c2 | o4 g1',
  T: '@tbass o2 g1 | o2 d1 | o1 e-2 o2 d2 | o1 g1',
  V2: '@vstr v6 o4 b-1 | o4 a1 | o4 g2 f+2 | o4 g1',
  drums: 'K8 K8 r4 r2 | K8 K8 r4 r2 | r1 | r1',
};
// the claim ticket (name entry)
const entry = {
  t16: 7,
  P1: 'L @harp v9 o5 b1 | o6 c1 | o5 b1 | o5 a1',
  P2: 'L @banjo v8 ' + gen('G C G D', '1.5.8.5.1.5.8.5.', 52),
  T: 'L @tbass o2 g1 | o2 c1 | o2 g1 | o2 d1',
  drums: 'L [x8 x8 x8 x8 k8 x8 x8 x8]4',
};
// the ending at sunrise: the title theme on horns and strings, broad
const ending = {
  t16: 8,
  P1: 'L @horn v13 ~2,5 ' + tmA + ' | @tpt v13 ~2,5 ' + tmB,
  P2: 'L @banjo v7 ' + gen(TA + ' ' + TB, '1.5.8.9.8.5.1.5.', 52),
  T: 'L @tbass ' + bassline(TA + ' ' + TB, '1.......5.......', 31),
  V1: 'L @vhorn v8 ' + gen(TA + ' ' + TB, '3-------5-------', 64),
  V2: 'L ' + pad(TA + ' ' + TB, 60),
  drums: 'L [k8 h8 h8 h8 s8 h8 h8 h8]15 k8 h8 s8 h8 S16 S16 S16 S16 c+K4',
};

ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
ins('swhistle', Object.assign(sus([6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 0]), { duty: [1], arp: [0, 4, 0, 4], arpLoop: 0 }));
ins('sboost', { vol: [6, 9, 12, 14, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [3], pitLoop: 0, duty: [2, 1] });
ins('sring', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 19], arpLoop: 0, duty: [1] });
ins('sstamp', { vol: [15, 13, 10, 7, 4, 2, 0], arp: [0, 3, 6] });
ins('stype', { vol: [6, 3, 0], duty: [2] });
ins('ssqueal', { vol: [5, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [0], pit: [0, 3, -3, 3, -3], pitLoop: 1 });
ins('srumble', { vol: [6, 9, 11, 12, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], arp: [0, 1, 0, -1], arpLoop: 0 });
ins('schalk', { vol: [4, 7, 6, 5, 7, 4, 2, 0], arp: [0, -1, 1, 0] });
const SFX = {
  go: { A: '@swhistle v12 =79 30', B: '@swhistle v10 =74 30', pri: 4 },
  jump: { A: '@sjump v11 =60 14', N: '@sthud #8 4', pri: 3 },
  land: { N: '@sthud #12 8', B: '@stan v12 =31 8', pri: 3 },
  gem: { A: '@scoin =84 3 =91 12', pri: 3 },
  gem2: { A: '@scoin =88 3 =95 3 =100 10', pri: 3 },
  diamond: { A: '@scoin =84 3 =88 3 =91 3 =96 3 =100 18', B: '@sring v9 =72 16', pri: 4 },
  watch: { A: '@sring v11 =79 6 =84 6 =91 10', B: '@bell v9 =67 20', pri: 4 },
  ready: { A: '@scoin =76 4 =81 4 =86 12', pri: 3 },
  rush: { A: '@sboost =48 34', B: '@swhistle v10 =79 26', N: '@swhoosh #2 30', pri: 5 },
  rushEnd: { A: '@sfall v9 =72 16', pri: 3 },
  empty: { A: '@sbeep v9 =52 4 r2 @sbeep v9 =52 4', pri: 2 },
  brake: { A: '@ssqueal v7 =98 7', N: '@sgust #1 6', pri: 1 },
  screech: { A: '@ssqueal v9 =95 6', pri: 2 },
  warn: { A: '@sbeep v11 =88 4 r2 @sbeep v11 =88 4 r2 @sbeep v11 =88 4', pri: 3 },
  crash: { N: '@scrash v14 #8 24', B: '@sdie v11 =48 22', pri: 5 },
  derail: { N: '@scrunch #10 20', A: '@sdie v12 =60 26', pri: 5 },
  fall: { A: '@sfall v12 =72 40', pri: 5 },
  respawn: { A: '@scoin =67 4 =72 4 =76 4 =79 10', pri: 3 },
  smash: { N: '@scrunch #7 18', B: '@stan v14 =28 10', pri: 4 },
  crumble: { N: '@scrunch #13 24', pri: 4 },
  rumble: { N: '@srumble #15 30', B: '@stan v10 =24 20', pri: 3 },
  crack: { A: '@sclang v11 =96 8', N: '@sthud #3 6', pri: 3 },
  fire: { N: '@swhoosh #6 20', B: '@stan v10 =33 12', pri: 3 },
  bats: { A: '@stype v8 =100 2 r1 @stype v8 =103 2 r1 @stype v8 =100 2 r1 @stype v8 =105 2', N: '@swhoosh #1 10', pri: 2 },
  switch: { A: '@sclang v12 =72 10', N: '@sthud #5 6', pri: 4 },
  clank: { N: '@sthud #6 6', A: '@sclang v9 =67 8', pri: 2 },
  cp: { A: '@scoin =79 4 =84 4 =91 14', B: '@bell v10 =67 24', pri: 4 },
  bonus: { A: '@scoin =88 3 =92 3 =95 3 =100 12', pri: 4 },
  extend: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =88 4 =91 4 =96 20', pri: 5 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  ok: { A: '@scoin =76 4 =83 4 =88 14', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  bell: { A: '@bell v12 =79 30', B: '@bell v9 =67 30', pri: 3 },
  page: { N: '@swhoosh #6 8', pri: 1 },
  type: { A: '@stype v5 =88 2', pri: 0 },
  chain: { N: '@sthud #4 3 r2 @sthud #3 3 r2 @sthud #4 3', pri: 1 },
  stamp: { N: '@sstamp #10 8', B: '@stan v14 =33 10', pri: 4 },
  chalk: { N: '@schalk #1 8', pri: 0 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
};
window.CartMusic = { insts: I, songs: { title, story, select, st0, st1, st2, st3, st4, rush, train, intro, clear, timeup, cont, over, entry, ending }, sfx: SFX };
})();
