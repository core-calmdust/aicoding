/* SNOWBALL FRONT — music and sound effects (BITBOX chip: 2A03 + VRC6). The instruments and the arranging helpers are
   the same as ぺったんたん！ / ROLLER BLAZE (games/roller/music.js); the songs are new: a toy-soldier march for the
   title, a music box for the story, a polka for the village, a skater's waltz-feel for the lake, the dusk forest, a
   blizzard gallop for the pass, the Ice Castle's anthem, the boss's riff, the jingles, the ending's spring song.
   Channels: P1 lead · P2 accompaniment · T bass · N/D drums · V1 echo or harmony · V2 counter-line / pad · S saw.
   Every song's channels must add up to the same length (tools/bitbox-music-check.js snow checks it). */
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



const G_MAJ = [7, 9, 11, 0, 2, 4, 6], D_MAJ = [2, 4, 6, 7, 9, 11, 1], C_MAJ = [0, 2, 4, 5, 7, 9, 11], F_MAJ = [5, 7, 9, 10, 0, 2, 4];
const E_MIN = [4, 6, 7, 9, 11, 0, 2, 3], C_MIN = [0, 2, 3, 5, 7, 8, 10, 11], D_MIN = [2, 4, 5, 7, 9, 10, 0, 1], G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], A_MIN = [9, 11, 0, 2, 4, 5, 7, 8];
// a sleigh-bell shake (noise, very high, a short buzz) and the snare roll of a toy drum corps
ins('dsleigh', { vol: [7, 9, 6, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 1, 0, 1], arpLoop: 0, mode: 0 });

/* =====================================================================================================
   TITLE — "Snowball Front" (G major, 128 bpm). A toy-soldier march: bugle tune, snare rolls, sleigh bells.
   ===================================================================================================== */
const TT_A = 'G Em C D G Em Am|D G';
const TT_B = 'C D Bm Em C D Am7|D7 G';
const ttP1 = express('L @lead v13 ~3,5 ' +
  'o5 d8 g8 g8 a8 b4 g4 | o5 a8 b8 a8 g8 e4 r4 | o5 e8 g8 o6 c8 o5 b8 a8 g8 e8 g8 | o5 f+4. e8 d4 r4 |' +
  'o5 d8 g8 g8 a8 b4 o6 d4 | o6 e8 d8 c8 o5 b8 a4 g4 | o5 a8 b8 o6 c8 o5 a8 f+8 g8 a8 f+8 | o5 g2. r4 |' +
  'o6 c4. o5 b8 a8 g8 e8 g8 | o5 a4. g8 f+8 e8 d8 f+8 | o5 b8 o6 c8 d8 o5 b8 f+4 b4 | o5 g2 e4 r4 |' +
  'o6 e4. d8 c8 o5 b8 a8 o6 c8 | o6 d4. c8 o5 b8 a8 f+8 a8 | o5 g8 a8 b8 o6 c8 d8 c8 o5 b8 a8 | o5 g2 r4 d8 f+8');
const title = {
  t16: 7,
  P1: ttP1,
  P2: accomp(TT_A + ' ' + TT_B, sec([[8, ['0.2.0.2.1.3.1.3.', '0.2.0.2.0.2.4.3.']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']]]), { base: 50, vol: 7, mask: leadMask(ttP1, 7, 256), scale: G_MAJ }),
  T: '@tbass q7 ' + bassline(TT_A + ' ' + TT_B, ['1...5...1...5...', '1...5...8...5.a.'], 43),
  V1: '',
  V2: '@vpad ' + guide(TT_A, '1-------1-------', 62, 9) + ' @vlead v10 ' + gen(TT_B, '3---5---3---1---', 62),
  S: '@sstab v9 ' + gen(TT_A + ' ' + TT_B, '..5...5...5...5.', 50),
  drums: 'L [k8 h8 s8 h8 k8 h8 s16 s16 s8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 | [k8 g16 g16 s8 o8 k8 k8 s8 o8]7 k8 h8 s16 s16 s16 s16 s16 s16 S8 c8 h8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STORY — "The Long Winter" (A minor → its relative major, 100 bpm). A music box over a soft pad; loops.
   ===================================================================================================== */
const SY_A = 'Am F C G Am F E E';
const SY_B = 'F G Em Am Dm G C E';
const syP1 = 'L @bell v12 ' +
  'o5 e4 a4 o6 c4 o5 b8 a8 | o5 a4. g8 f4 e4 | o5 e4 g4 o6 c4 d8 e8 | o6 d2. r4 |' +
  'o6 e4 d8 c8 o5 b4 a8 b8 | o6 c4 o5 a4 f4 a4 | o5 g+4 b4 o6 e4 d8 o5 b8 | o5 g+2. r4 |' +
  'o5 a4. b8 o6 c4 o5 a4 | o5 b4. a8 g4 d4 | o5 e4 d8 o4 b8 g4 e4 | o4 a2. r4 |' +
  'o5 f4 a4 o6 d4 f4 | o6 d4. c8 o5 b4 g4 | o5 e4 g4 o6 c4 e4 | o6 e2 r4 o5 b4';
const story = {
  t16: 9,
  P1: syP1,
  P2: 'L ' + accomp(SY_A + ' ' + SY_B, ['0-1-2-3-4-3-2-1-'], { base: 45, vol: 5, scale: A_MIN, inst: 'accW' }),
  T: 'L @tbass q8 ' + bassline(SY_A + ' ' + SY_B, ['1-------5-------'], 33),
  V1: '',
  V2: 'L @vpad ' + guide(SY_A + ' ' + SY_B, '1---------------', 57, 8),
  drums: 'L [r1]15 r2 r4 Z4',
  echo: [['V1', 'P1', 14, 5, 0, 'vecho']],
};

/* =====================================================================================================
   FRONT START — a two-bar bugle call that ends on the tonic: READY... THROW!
   ===================================================================================================== */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 d8 g8 b8 o6 d4 o5 b8 o6 d4 | o6 g2 r2',
  P2: '@fw_M v10 =55 4. =60 8 =62 2 | @fw_M =55 2 r2',
  T: '@tbass o2 g8 r8 g8 r8 o3 c8 r8 d8 r8 | o2 g4 r4 r2',
  V1: '@vlead v11 o4 b8 o5 d8 g8 b4 g8 b4 | o6 d2 r2',
  S: '@sstab v10 o3 d8 r8 d8 r8 e8 r8 f+8 r8 | o3 g4 r4 r2',
  drums: 's16 s16 s16 s16 s8 s8 k8 s16 s16 s8 S8 | c4 r4 r2',
};

/* =====================================================================================================
   FRONT 1 — "Village Square Polka" (G major, 150 bpm). intro 2 · A 8 · B 8 · A 8 · B' 8 (VRC6 a third below) → A
   ===================================================================================================== */
const S1_I = 'G D';
const S1_A = 'G C G D G C D G';
const S1_B = 'Em C G D Em C Am7|D7 G';
const s1A = 'o5 b8 o6 d8 o5 b8 g8 a8 b8 g4 | o6 c8 e8 c8 o5 a8 g4 e4 | o5 d8 g8 b8 o6 d8 c8 o5 b8 a8 g8 | o5 a4. b8 a4 r4 |' +
  'o5 b8 o6 d8 o5 b8 g8 a8 b8 o6 d4 | o6 e8 g8 e8 c8 o5 g4 o6 e4 | o6 d8 c8 o5 b8 a8 f+8 g8 a8 f+8 | o5 g2 r2 |';
const s1B = 'o5 g4. f+8 e8 f+8 g8 b8 | o6 c4. o5 b8 a8 g8 e8 g8 | o5 b4 a8 g8 d4 g4 | o5 a2 f+4 r4 |' +
  'o5 b4. a8 g8 a8 b8 o6 e8 | o6 e4. d8 c8 o5 b8 a8 o6 c8 | o6 c8 o5 b8 a8 g8 f+8 g8 a8 f+8 | o5 g2 r2 |';
const st1P1 = express(rest(2) + ' L @lead v13 ~2,6 ' + s1A + s1B + s1A + ' @lead12 v12 ' + s1B);
const S1_ALL = S1_A + ' ' + S1_B + ' ' + S1_A + ' ' + S1_B;
const st1 = {
  t16: 6,
  P1: st1P1,
  P2: accomp(S1_I + ' ' + S1_ALL, sec([[2, ['0.2.0.2.0.2.0.2.']], [8, ['0.2.1.3.0.2.1.3.', '0.2.1.3.0.3.4.3.']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']], [8, ['0.2.1.3.0.2.1.3.', '0.3.2.4.3.2.1.0.']], [8, ['F-F-F--.F-F-F-F-']]]),
    { base: 50, vol: 7, mask: leadMask(st1P1, 6, 34 * 16), scale: G_MAJ, from: 32 }),
  // the polka's oom-pah: root and fifth on the beats
  T: '@tbass q6 ' + bassline(S1_I, ['1...5...1...5.a.'], 43) + bassline(S1_ALL, ['1...5...1...5...', '1...5...8...5.a.'], 43),
  V1: rest(2) + ' ' + rest(24) + ' @vlead v9 k-4 ' + s1B + ' k0',
  V2: rest(2) + ' @vpad ' + guide(S1_A, '1-------1---1---', 62, 8) + ' ' + rest(8) + ' @vpad ' + guide(S1_A, '1-------1---1---', 62, 8) + ' ' + rest(8),
  S: '@sstab v8 ' + gen(S1_I + ' ' + S1_ALL, '..5...5...5...5.', 50),
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 s16 s16 s16 s16 S8 S8 | L' +
    '[k8 h8 s8 h8 k8 h8 s8 h16 h16]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 |' +
    '[k8 h8 s8 o8 k8 k8 s8 o8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h8 s8 h8 k8 h8 s8 h16 h16]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 |' +
    '[k8 h16 h16 s8 h8 k8 h8 s8 o8]7 k8 h16 h16 s8 h8 S16 S16 s16 s16 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   FRONT 2 — "Ice Road" (D major, 128 bpm). A long-lined skater's tune over glittering written-out arpeggios.
   ===================================================================================================== */
const S2_A = 'D Bm G A D Bm Em7 A7';
const S2_B = 'G A F#m Bm G A G|A D';
const s2A = 'o5 f+4. a8 o6 d4 c+8 o5 b8 | o5 a4. f+8 d4 r4 | o5 g4. b8 o6 d4 e8 d8 | o6 c+2. r4 |' +
  'o5 f+4. a8 o6 d4 f+8 e8 | o6 d4. c+8 o5 b4 f+4 | o5 g8 a8 b8 o6 d8 e4 d8 o5 b8 | o5 a2. r4 |';
const s2B = 'o6 d4 o5 b4 g4 b4 | o6 c+4 o5 a4 e4 a4 | o6 c+4. d8 e4 c+4 | o6 d2. r4 |' +
  'o6 g4. f+8 e4 d4 | o6 e4. d8 c+4 o5 a4 | o5 b8 o6 c+8 d8 e8 f+8 e8 d8 c+8 | o6 d2. r4 |';
const st2P1 = express(rest(2) + ' L @lead v13 ~3,5 ' + s2A + s2B + ' @lead12 v12 ' + s2A + ' @lead v13 ' + s2B);
const S2_ALL = S2_A + ' ' + S2_B + ' ' + S2_A + ' ' + S2_B;
const st2 = {
  t16: 7,
  P1: st2P1,
  P2: accomp('D A ' + S2_ALL, sec([[2, ['0123454321012345']], [8, ['0123454321012345', '0123450123432101']], [8, ['0123454321023454']], [8, ['0123454321012345', '0213243502132435']], [8, ['F---F--.F-F-F---']]]),
    { base: 50, vol: 7, mask: leadMask(st2P1, 7, 34 * 16), scale: D_MAJ, from: 32 }),
  T: '@tbass q8 ' + bassline('D A ' + S2_ALL, ['1-----5-8-----5-', '1-----5-3-----a-'], 38),
  V1: rest(2) + ' ' + rest(8) + ' @vlead v9 k-3 ' + s2B + ' k0 ' + rest(16),
  V2: rest(2) + ' @vpad ' + guide(S2_A, '1-------1-------', 62, 8) + ' ' + rest(8) + ' @vpad ' + guide(S2_A, '1-------1-------', 62, 8) + ' @vpad ' + guide(S2_B, '1---1---1---1---', 62, 9),
  S: '@sstab v7 ' + gen('D A ' + S2_ALL, '....5.......5...', 50),
  drums: 'k8 h8 h8 h8 s8 h8 h8 h8 | k8 h8 h8 h8 R4 S8 c8 | L' +
    '[k8 h8 g8 h8 s8 h8 k8 h8]7 k8 h8 g8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 o8]7 k8 h8 s8 h8 R4 S8 c8 |' +
    '[k8 h8 g8 h8 s8 h8 k8 h8]7 k8 h8 g8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 o8]7 k8 h8 s8 h8 Z4 S8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   FRONT 3 — "Twilight Pines" (E minor, 128 bpm). Arpeggiated minor riffs, a climbing chorus in the dusk.
   ===================================================================================================== */
const S3_A = 'Em C D Bm Em C Am B7';
const S3_B = 'C D Bm Em C D B7 B7';
const s3A = 'o5 e8 g8 b8 e8 g8 b8 o6 e4 | o6 d8 c8 o5 b8 g8 e4 c4 | o5 d8 f+8 a8 d8 f+8 a8 o6 d4 | o6 c8 o5 b8 a8 f+8 d4 o4 b4 |' +
  'o5 e8 g8 b8 e8 g8 b8 o6 g4 | o6 f+8 e8 d8 c8 o5 g4 e4 | o5 a8 b8 o6 c8 e8 d8 c8 o5 b8 a8 | o5 b2 d+4 f+4 |';
const s3B = 'o6 e4. d8 c4 o5 g4 | o6 f+4. e8 d4 o5 a4 | o6 d4. c8 o5 b4 f+4 | o5 g4 f+8 e8 b2 |' +
  'o6 e4. f+8 g4 e4 | o6 f+4. e8 d4 f+4 | o6 d+4 e8 f+8 a4 f+4 | o6 d+2 o5 b2 |';
const st3P1 = express(rest(2) + ' L @leadS v13 ' + s3A + ' @lead v13 ~2,6 ' + s3B + ' @leadS v12 ' + s3A + ' @lead v13 ' + s3B);
const S3_ALL = S3_A + ' ' + S3_B + ' ' + S3_A + ' ' + S3_B;
const st3 = {
  t16: 7,
  P1: st3P1,
  P2: accomp('Em B7 ' + S3_ALL, sec([[2, ['0.2..20.3.2..23.']], [8, ['0.2..20.3.2..23.', '0.2..20.3.2.4.3.']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']], [8, ['0-2-4-5-3-2-1-3-', '0-2-4-5-4-3-2-1-']], [8, ['F-F-F--.F-F-F-F-']]]),
    { base: 52, vol: 7, mask: leadMask(st3P1, 7, 34 * 16), scale: E_MIN, from: 32 }),
  T: '@tbass q7 ' + bassline('Em B7 ' + S3_ALL, ['1.8.1..81.5.8.a.', '1.18.81.5.1.8.a.'], 40),
  V1: rest(2) + ' ' + rest(8) + ' @vlead v9 k-3 ' + s3B + ' k0 ' + rest(16),
  V2: rest(2) + ' @vpad ' + guide(S3_A, '1-------1-------', 64, 8) + ' ' + rest(8) + ' @vpad ' + guide(S3_A, '1-------1-------', 64, 8) + ' @vpad ' + guide(S3_B, '1---1---1---1---', 64, 9),
  S: '@sstab v8 ' + gen('Em B7 ' + S3_ALL, '....5..5....5.5.', 52),
  drums: 'k8 h8 s8 h8 k8 h8 s8 S8 | k8 h8 s8 h8 R4 S8 c8 | L' +
    '[k8 h16 g16 s8 h16 k16 h8 k8 s8 h16 h16]7 k8 h16 g16 s8 h16 k16 S16 S16 s16 s16 c8 o8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 o8]7 k8 h8 s8 h8 R4 S8 c8 |' +
    '[k8 h16 g16 s8 h16 k16 h8 k8 s8 h16 h16]7 k8 h16 g16 s8 h16 k16 S16 S16 s16 s16 c8 o8 |' +
    '[k8 h8 s8 h8 k8 k8 s8 o8]7 k8 h8 s8 h8 Z4 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   FRONT 4 — "Blizzard Gallop" (C minor, 180 bpm). Octave bass in eighths, a lead racing the wind.
   ===================================================================================================== */
const S4_A = 'Cm Ab Bb Gm Cm Ab Bb G';
const S4_B = 'Ab Bb Gm Cm Ab Bb G G';
const s4A = 'o5 c8 e-8 g8 o6 c8 o5 b-8 g8 e-8 g8 | o5 a-8 o6 c8 e-8 f8 e-8 c8 o5 a-8 o6 c8 | o5 b-8 o6 d8 f8 g8 f8 d8 o5 b-8 o6 d8 | o5 g4. f8 g4 b-4 |' +
  'o6 c8 o5 b-8 g8 b-8 o6 c8 e-8 g8 f8 | o6 e-4. d8 c8 o5 b-8 a-8 o6 c8 | o6 d4. c8 o5 b-8 a-8 g8 b-8 | o5 b2 d4 g4 |';
const s4B = 'o6 c4. o5 b-8 a-4 e-4 | o5 f4 g8 a-8 b-4 f4 | o5 g4. f8 d4 o4 b-4 | o5 c8 d8 e-8 f8 g4 o6 c4 |' +
  'o6 c4. d8 e-8 d8 c8 o5 a-8 | o6 d4. e-8 f8 e-8 d8 o5 b-8 | o6 d4 e-8 f8 g4 d4 | o5 b2 r2 |';
const st4P1 = express(rest(2) + ' L @lead v13 ~2,7 ' + s4A + s4B + ' @lead12 v12 ' + s4A + ' @lead v13 ' + s4B);
const S4_ALL = S4_A + ' ' + S4_B + ' ' + S4_A + ' ' + S4_B;
const st4 = {
  t16: 5,
  P1: st4P1,
  P2: accomp('Cm G ' + S4_ALL, sec([[2, ['F-F-F-F-F-F-F-F-']], [8, ['0123454321012345']], [8, ['F-F-F--.F-F-F-F-']], [8, ['0123454321023454']], [8, ['F-F-F--.F-F-F-F-']]]),
    { base: 48, vol: 7, mask: leadMask(st4P1, 5, 34 * 16), scale: C_MIN, from: 32 }),
  T: '@tbass q6 ' + bassline('Cm G ' + S4_ALL, ['18181818181818a8', '1818181818185858'], 36),
  V1: rest(2) + ' ' + rest(8) + ' @vlead v9 k-4 ' + s4B + ' k0 ' + rest(16),
  V2: rest(2) + ' @vpad ' + guide(S4_A, '1-------1-------', 60, 8) + ' ' + rest(8) + ' @vpad ' + guide(S4_A, '1-------1-------', 60, 8) + ' @vpad ' + guide(S4_B, '1---1---1---1---', 60, 9),
  S: '@sbass v9 ' + gen('Cm G ' + S4_ALL, '.8.8.8.8.8.8.8.8', 36),
  drums: 'k8 h8 k8 h8 k8 h8 k8 h8 | k8 h8 k8 h8 R4 S8 S8 | L' +
    '[k8 o8 s8 o8 k8 o8 s8 o16 h16]7 k8 o8 s8 o8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 o8 s8 o8 k8 k8 s8 o8]7 k8 o8 s8 o8 R4 S8 c8 |' +
    '[k8 o8 s8 o8 k8 o8 s8 o16 h16]7 k8 o8 s8 o8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 o8 s8 o8 k8 k8 s8 o8]7 k8 o8 s8 o8 Z4 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* =====================================================================================================
   FRONT 5 — "Anthem of the Ice Castle" (D minor, 150 bpm). Wide, proud minor: the last front.
   ===================================================================================================== */
const S5_A = 'Dm Bb F C Dm Bb Gm A';
const S5_B = 'Bb C Am Dm Bb C A A';
const s5A = 'o5 d4 a4 o6 d4. c8 | o5 b-4. a8 f4 d4 | o5 c8 f8 a8 o6 c8 f4 e8 c8 | o5 g2. r4 |' +
  'o5 d4 a4 o6 d4 f4 | o6 f4. e8 d4 o5 b-4 | o5 b-8 a8 g8 a8 b-8 o6 d8 c8 o5 b-8 | o5 a2 c+4 e4 |';
const s5B = 'o6 d4. c8 o5 b-4 f4 | o6 e4. d8 c4 o5 g4 | o6 c4 o5 b8 a8 e4 a4 | o6 d2. r4 |' +
  'o6 f4. e8 d4 f4 | o6 g4. f8 e4 g4 | o6 a4 g8 f8 e4 c+4 | o6 e2 r2 |';
const st5P1 = express(rest(2) + ' L @lead v13 ~3,6 ' + s5A + s5B + ' @lead12 v12 ' + s5A + ' @lead v13 ' + s5B);
const S5_ALL = S5_A + ' ' + S5_B + ' ' + S5_A + ' ' + S5_B;
const st5 = {
  t16: 6,
  P1: st5P1,
  P2: accomp('Dm A ' + S5_ALL, sec([[2, ['0123454321012345']], [8, ['0.2..20.3.2..23.', '0.2..20.3.2.4.3.']], [8, ['F---F--.F-F-F---']], [8, ['0123454321012345']], [8, ['F-F-F--.F-F-F-F-']]]),
    { base: 50, vol: 7, mask: leadMask(st5P1, 6, 34 * 16), scale: D_MIN, from: 32 }),
  T: '@tbass q7 ' + bassline('Dm A ' + S5_ALL, ['1.8.1..81.5.8.a.', '1-1-8-8-1-1-8-a-'], 38),
  V1: rest(2) + ' ' + rest(8) + ' @vlead v9 k-3 ' + s5B + ' k0 ' + rest(16),
  V2: rest(2) + ' @vpad ' + guide(S5_A, '1-------1-------', 62, 8) + ' ' + rest(8) + ' @vpad ' + guide(S5_A, '1-------1-------', 62, 8) + ' @vpad ' + guide(S5_B, '1---1---1---1---', 62, 9),
  S: '@sstab v8 ' + gen('Dm A ' + S5_ALL, '....5..5....5.5.', 50),
  drums: 'K8 h8 B8 h8 K8 h8 B8 h8 | K8 h8 B8 h8 R4 S8 S8 | L' +
    '[k8 h16 g16 s8 h16 k16 h8 k8 s8 h16 h16]7 k8 h16 g16 s8 h16 k16 S16 S16 s16 s16 c8 o8 |' +
    '[K8 h8 B8 h8 K8 K8 B8 o8]7 K8 h8 B8 h8 R4 S8 c8 |' +
    '[k8 h16 g16 s8 h16 k16 h8 k8 s8 h16 h16]7 k8 h16 g16 s8 h16 k16 S16 S16 s16 s16 c8 o8 |' +
    '[K8 h8 B8 h8 K8 K8 B8 o8]7 K8 h8 B8 h8 Z4 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   BOSS — "Big Snow" (G minor, 180 bpm). A riff that keeps hammering the low G.
   ===================================================================================================== */
const BS_A = 'Gm Gm Eb D Gm Gm Eb F';
const bsA = 'o5 g8 g8 b-8 g8 o6 c8 o5 g8 o6 d8 c8 | o5 b-8 g8 a8 g8 f8 g8 r4 | o5 e-8 e-8 g8 e-8 b-8 e-8 o6 c8 o5 b-8 | o5 a8 f+8 d8 f+8 a4 r4 |' +
  'o6 g4 f8 g8 b-4 a8 g8 | o6 f8 g8 f8 d8 o5 b-4 g4 | o6 e-4 d8 e-8 g4 f8 e-8 | o6 f4 e-8 c8 o5 a4 r4 |';
const bossP1 = express('L @leadS v13 ' + bsA + ' @lead v13 ~2,7 ' + bsA);
const boss = {
  t16: 5,
  P1: bossP1,
  P2: accomp(BS_A + ' ' + BS_A, sec([[8, ['0.0.2.0.3.0.4.3.']], [8, ['F-F-F-F-F-F-F-F-']]]), { base: 50, vol: 7, mask: leadMask(bossP1, 5, 256), scale: G_MIN }),
  T: '@tbass q6 ' + bassline(BS_A + ' ' + BS_A, ['1111811181118a81', '1818181818185858'], 43),
  V1: '',
  V2: '@vpad ' + guide(BS_A + ' ' + BS_A, '1-------1-------', 62, 9),
  S: '@sbass v10 ' + gen(BS_A + ' ' + BS_A, '1.1.1.1.1.1.1.1.', 43),
  drums: 'L [K8 s16 s16 k8 B8 K8 k8 B8 o8]7 K8 s16 s16 k8 B8 R4 S8 c8 | [K8 o8 B8 o8 K8 k8 B8 o8]7 K8 o8 B8 o8 Z4 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* =====================================================================================================
   JINGLES
   ===================================================================================================== */
const clear = {
  t16: 6, loop: false,
  P1: '@leadG v14 o5 d16 @lead g16 b16 o6 d16 g8 f+8 @leadD g4 @lead d8 o5 b8 | o6 c8 e8 d8 f+8 @leadD g4 r4',
  V1: '@vlead v10 o4 b16 o5 d16 g16 b16 b8 a8 b4 g8 d8 | o5 a8 o6 c8 o5 b8 o6 d8 o5 b4 r4',
  P2: '@fw_add9 v9 =55 1 | @fw_M =60 4 @fw_7 =62 4 @fw_M v10 =55 4 r4',
  T: '@tbass q7 o2 g8 o3 g8 d8 o2 b8 g8 b8 o3 d8 f+8 | o3 c8 o4 c8 o2 d8 o3 d8 o2 g8 o3 g8 r4',
  V2: '@vpad v8 o4 d1 | o4 e4 f+4 g4 r4',
  S: '@sstab v9 o3 d8 r8 d8 r8 d8 r8 d8 r8 | o3 e8 r8 f+8 r8 @slead v9 o3 g4 r4',
  drums: 's16 s16 s16 s16 k8 s8 k8 k8 s8 h8 | k8 h8 s16 s16 s16 s16 c4 r4',
};
const miss = {
  t16: 6, loop: false,
  P1: '@leadG v13 o5 g8 @lead f+8 f8 e8 @leadF e-4. r8 | @leadD o5 d4 r4 r2',
  P2: '@fa_dim v8 =63 4. r8 r2 | r1',
  T: '@tbass o3 g8 f+8 f8 e8 e-4. r8 | o2 d4 r4 r2',
  V1: '@vlead v10 o4 b8 a+8 a8 g+8 g4. r8 | o4 f+4 r4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
// CONTINUE? — the clock ticks, the army closes in (loops while the count runs)
const cont = {
  t16: 7,
  P1: 'L @leadS v12 o5 g8 r8 g8 a8 b-4 a8 g8 | o5 f+4 g8 a8 d4 r4',
  P2: 'L @va_m v7 =55 2 @va_M =51 2 | @va_M =50 1',
  T: 'L @tbass q6 o3 g8 g8 g8 g8 e-8 e-8 e-8 e-8 | o3 d8 d8 d8 d8 d8 d8 c8 d8',
  drums: 'L k8 h8 x8 h8 k8 h8 x8 h8 | k8 h8 x8 h8 k8 s16 s16 s8 s8',
};
const overP1 = express('@lead v13 ~3,5 o5 d4 c8 o4 b-8 a4 g8 f+8 | o4 g1');
const over = {
  t16: 8, loop: false,
  P1: overP1,
  P2: '@ar_m v9 =55 2 @ar_M =50 2 | @fa_m v8 =55 1',
  T: '@tbass q7 o2 g2 d2 | o2 g1',
  V1: '',
  V2: '@vpad v9 o3 b-2 a2 | o3 b-1',
  S: '@slead v7 o3 g2 f+2 | o3 g1',
  drums: 'T4 r4 T8 T8 T8 T8 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
const EN = 'Fmaj7 Em7 Dm7 G7 Fmaj7 Em7 Dm7|G7 C';
const enP1 = 'L @lead12 v10 ~3,4 o5 a4. g8 f4 e4 | o5 g4 b8 o6 d8 d2 | o6 c4. o5 b8 a4 g4 | o5 b2. r4 | o5 a4. g8 f4 a4 | o5 b4 o6 c8 d8 e2 | o6 d4 c8 o5 b8 a4 b4 | o6 c2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 7, mask: leadMask(enP1, 8, 128), scale: C_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 36),
  V1: '',
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// THE ENDING — "First Sun of Spring" (C major, 128 bpm): the march's warmth, slowed into a song
const ENDC = 'C G Am Em F C F|G C';
const endP1 = express('L @lead v14 ~3,5 o5 e4 g4 o6 c4. o5 b8 | o5 b4 a8 g8 d4 r4 | o5 c8 e8 a8 o6 c8 e4 d8 c8 | o5 b2. r4 | o5 a4 o6 c4 f4. e8 | o6 e4 d8 c8 g4 e4 | o6 f8 e8 d8 c8 o5 b8 a8 b8 o6 d8 | o6 c1');
const ending = {
  t16: 7,
  P1: endP1,
  P2: 'L ' + accomp(ENDC, ['0123432101234543', '0213243502132435'], { base: 48, vol: 8, mask: leadMask(endP1, 7, 128), scale: C_MAJ }),
  T: 'L @tbass q8 ' + bassline(ENDC, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 36),
  V1: '',
  V2: 'L @vpad ' + guide(ENDC, '1-------1-------', 60, 9),
  S: 'L @sstab v9 ' + gen(ENDC, '..5...5...5...5.', 48),
  drums: 'L [k8 h8 s8 h8 k8 k8 s8 h16 h16]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};
// TRAINING — "Practice Yard" (F major, 112 bpm): easy-going, loops under every lesson
const TR = 'F Dm Bb C F Dm Bb|C F';
const trP1 = 'L @leadS v11 o5 c8 f8 a8 f8 g4 a4 | o5 f8 a8 o6 d8 c8 o5 a4 f4 | o5 b-8 a8 g8 f8 g4 b-4 | o5 a2 g4 r4 | o5 c8 f8 a8 o6 c8 d4 c4 | o5 a8 f8 a8 o6 d8 f4 d4 | o6 d8 c8 o5 b-8 a8 g8 f8 e8 g8 | o5 f2. r4';
const train = {
  t16: 8,
  P1: trP1,
  P2: 'L ' + accomp(TR, ['0.2.1.3.0.2.1.3.'], { base: 48, vol: 6, mask: leadMask(trP1, 8, 128), scale: F_MAJ }),
  T: 'L @tbass q6 ' + bassline(TR, ['1...5...1...5...', '1...5...8...5.a.'], 41),
  V2: 'L @vpad ' + guide(TR, '1-------1-------', 60, 7),
  drums: 'L [k8 h8 x8 h8 k8 k8 x8 h8]7 k8 h8 x8 h8 s16 s16 s16 s16 s8 h8',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
// a snowball's soft "pff" thrown (noise falling), the big one's grunt, a splat (a wet noise burst), the wall's
// crunch, an icicle's glassy ping, shatters, the clang of a bucket helmet, a bunny's squeak
ins('sthrow', { vol: [6, 10, 12, 11, 9, 7, 5, 3, 2, 1, 0], arp: [8, 7, 6, 5, 4, 3, 2, 1] });
ins('ssplat', { vol: [13, 12, 10, 9, 7, 6, 5, 4, 3, 2, 1, 0], arp: [2, 4, 6, 7, 8, 9, 9, 10] });
ins('scrunch', { vol: [12, 11, 12, 10, 11, 9, 8, 7, 5, 4, 3, 2, 1, 0], arp: [5, 7, 5, 8, 6, 9, 7, 10], mode: 0 });
ins('sping', { vol: [12, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], duty: [0], arp: [0, 12, 0, 12, 0], arpLoop: 0 });
ins('ssqueak', { vol: [10, 12, 11, 10, 8, 6, 4, 2, 0], pit: [0, 6, 6, 4, 2, -2, -4, -6], duty: [1] });
ins('sgrunt', { vol: [12, 12, 11, 10, 9, 7, 5, 3, 1, 0], pit: [0, -2, -2, -2, -2], duty: [2] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 10, 8, 6, 4, 2, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, -1, -2] });
ins('sclang', { vol: [14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 0, 7, 12], arpLoop: 0, duty: [0] });
ins('srumble', { vol: [8, 10, 11, 10, 11, 10, 9, 10, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [13, 14, 13, 14], arpLoop: 0 });
ins('shorn', { vol: [12, 12, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 6, 4, 2, 0], duty: [1], pit: [0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1, -1] });
ins('swarn', { vol: [12, 12, 12, 12, 0], duty: [2] });
const SFX = {
  throw: { N: '@sthrow #5 10', pri: 1 },
  bigthrow: { N: '@sthrow v14 #3 14', A: '@sgrunt =55 10', pri: 2 },
  charged: { A: '@scoin v10 =79 2 =84 2 =88 2 =91 8', pri: 2 },
  dry: { A: '@sbeep v8 =48 3 r2 =48 3', pri: 1 },
  duck: { N: '@scrunch v8 #8 6', pri: 0 },
  pack: { N: '@scrunch v7 #9 5', B: '@stone v6 =72 3', pri: 0 },
  packed: { A: '@scoin v10 =84 3 =91 8', pri: 1 },
  mend: { N: '@scrunch #7 10', A: '@stone v8 =67 3 =72 5', pri: 1 },
  wallup: { N: '@scrunch v10 #5 16', A: '@sspring =48 14', pri: 2 },
  advance: { A: '@scoin v11 =67 4 =72 4 =76 4 =79 12', B: '@stone v7 =55 6 =60 12', pri: 3 },
  intercept: { N: '@ssplat v11 #2 8', A: '@stone v9 =91 2 =96 6', pri: 2 },
  burst: { N: '@ssplat v13 #1 12', pri: 2 },
  glint: { A: '@sping v9 =100 10', pri: 2 },
  swish: { N: '@swhoosh v9 #2 12', pri: 1 },
  crash: { N: '@scrash v12 #4 18', B: '@stone v8 =43 4 =36 8', pri: 3 },
  mortar: { N: '@sthud v13 #12 6', A: '@sfall v10 =88 30', pri: 3 },
  thud: { N: '@sthud #11 6', pri: 1 },
  rumble: { N: '@srumble #14 18', pri: 1 },
  ethrow: { N: '@sthrow v8 #7 8', pri: 0 },
  icicle: { A: '@sping v10 =96 6 =91 6', pri: 2 },
  shatter: { A: '@sping v11 =103 3 =98 3 =101 3 =94 8', N: '@ssplat v9 #0 10', pri: 3 },
  splat: { N: '@ssplat #4 10', pri: 1 },
  clang: { A: '@sclang =79 14', pri: 3 },
  hurt: { A: '@szap =62 10', N: '@ssplat v14 #3 12', pri: 4 },
  bunny: { A: '@ssqueak v8 =88 8', pri: 1 },
  bunnyhit: { A: '@ssqueak =91 8 r2 @sfall =84 20', pri: 4 },
  pop: { A: '@sjump =72 10', N: '@sthud v8 #9 3', pri: 2 },
  ding: { A: '@sping v9 =91 8', pri: 1 },
  crack: { N: '@scrunch v12 #3 10', A: '@stone v8 =60 2 =57 4', pri: 2 },
  thump: { N: '@sthud v12 #12 6', pri: 1 },
  poof: { N: '@ssplat v12 #3 10', A: '@stone v7 =79 2 =84 4', pri: 2 },
  item: { A: '@scoin =79 3 =83 3 =86 3 =91 12', pri: 3 },
  avalanche: { N: '@srumble v15 #12 40', A: '@sfall =84 40', pri: 5 },
  miss: { N: '@ssplat v6 #6 6', pri: 0 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  count: { A: '@stone v7 =96 2', pri: 0 },
  page: { A: '@sping v8 =84 4 =91 8', pri: 1 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  bosshit: { N: '@ssplat v12 #3 10', A: '@stone v7 =55 3', pri: 2 },
  bosshit2: { N: '@ssplat v14 #2 12', A: '@sclang v10 =72 10', pri: 3 },
  bossdown: { A: '@sdie =60 60', N: '@scrash #6 40', B: '@sfall =72 40', pri: 5 },
  hatch: { A: '@sclang v9 =67 6', N: '@sthud #10 4', pri: 2 },
  chug: { N: '@sthud v8 #13 4', pri: 0 },
  whistle: { B: '@shorn =72 18 r4 =76 22', A: '@shorn v9 =79 18 r4 =84 22', pri: 3 },
  summon: { A: '@sspring =48 18 @sspring =55 18', N: '@swhoosh #3 30', pri: 3 },
  gust: { N: '@swhoosh v14 #1 40', pri: 3 },
  warning: { A: '@swarn =81 8 r6 =81 8 r6 =81 8 r6 =81 8', B: '@swarn v9 =69 8 r6 =69 8 r6 =69 8 r6 =69 8', pri: 4 },
};

window.SnowMusic = { insts: I, songs: { title, story, start, st1, st2, st3, st4, st5, boss, clear, miss, cont, over, entry, ending, train }, sfx: SFX };
})();
