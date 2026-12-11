/* FIZZ FORCE — music and sound effects (BITBOX chip: 2A03 + VRC6).
   Channels: P1 lead · P2 written-out arpeggios / counter-line · T bass · N/D drums · V1 echo · V2 pad or harmony · S saw.
   The instrument bank and the arranging helpers are the series' own (the same as PETTANTAN!'s, so the cabinets sound
   like one family); the songs are FIZZ FORCE's. Every song's channels must add up to the same length
   (node tools/bitbox-music-check.js fizz). */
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

/* ---------------- FIZZ FORCE's own effect voices ---------------- */
ins('shiss', { vol: [9, 11, 10, 8, 6, 4, 2, 0] });                                                    // the can's hiss (noise)
ins('shissL', { vol: [6, 9, 12, 13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 0, 1, 1, 2, 2, 3] });   // a long spray
ins('sbub', { vol: [11, 10, 8, 6, 4, 2, 0], pit: [0, -12, -10, -8], duty: [2] });                  // a bubble: a short blip that bends up
ins('spop', { vol: [15, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [0, 24, 20, 16, 12, 8, 6, 4], duty: [2, 1] });
ins('srise', { vol: [8, 9, 10, 11, 12, 12, 11, 10, 8, 6, 4, 2, 0], pit: [-8, -8, -8, -8], pitLoop: 0, duty: [1, 2] });
ins('sdive', { vol: [10, 10, 9, 9, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], pit: [6], pitLoop: 0, duty: [0] });
ins('sboom', { vol: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], arp: [0, 1, 2, 3, 4, 5, 6, 7, 8], arpLoop: 8 });
ins('sbeepS', { vol: [11, 11, 10, 0], duty: [2] });

/* =====================================================================================================
   TITLE — "Shake It Up" (D major, 150 bpm). A bright hook that climbs to the octave; B goes to the relative minor.
   ===================================================================================================== */
const D_MAJ = [2, 4, 6, 7, 9, 11, 1], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3], A_MIN = [9, 11, 0, 2, 4, 5, 7, 8],
  G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], C_MIN = [0, 2, 3, 5, 7, 8, 10, 11], D_MIN = [2, 4, 5, 7, 9, 10, 1, 0], F_MAJ = [5, 7, 9, 10, 0, 2, 4], C_MAJ = [0, 2, 4, 5, 7, 9, 11], G_MAJ = [7, 9, 11, 0, 2, 4, 6];
const TT = 'D A Bm G D A G A Bm G D A Bm G Em A';
const ttP1 = express('L @lead v13 ~3,5 ' +
  'o5 f+8 a8 o6 d4 o5 a8 f+8 d4 | o5 e8 f+8 e8 c+8 o4 a4 r4 | o5 d8 f+8 b8 o6 d8 c+4 o5 b8 a8 | o5 g4. f+8 e4 r4 |' +
  'o5 f+8 a8 o6 d4 o5 a8 o6 d8 f+4 | o6 e8 d8 c+8 o5 a8 b4 a4 | o5 g8 a8 b8 o6 d8 e4 d8 o5 b8 | o5 a2. r4 |' +
  'o5 b4. a8 f+4 d4 | o5 g8 a8 b8 g8 d4 r4 | o5 a4. f+8 d8 e8 f+4 | o5 e8 c+8 o4 a8 o5 c+8 e4 r4 |' +
  'o5 b8 o6 c+8 d8 f+8 e4 d8 c+8 | o5 b4 g4 d4 g4 | o5 e8 f+8 g8 b8 a4 g8 f+8 | o5 e2 c+4 e4');
const title = {
  t16: 6,
  P1: ttP1,
  P2: accomp(TT, sec([[8, ['0123454321012345', '0213243502132435']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']]]), { base: 50, vol: 7, mask: leadMask(ttP1, 6, 256), scale: D_MAJ }),
  T: '@tbass q8 ' + bassline(TT, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 33),
  V2: '@vpad ' + guide(TT, '1-------1-------', 62, 9),
  S: '@sstab v9 ' + gen(TT, '..5...5...5...5.', 47),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 k8 h8 s8 h8 R4 s8 S8 | [k8 g16 g16 s8 h8 k8 k8 s8 o8]7 k8 s16 s16 s8 Z4 S8 c8 h8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* the story pages (opening and ending): F major, 112 bpm, gentle */
const STY = 'F Dm Bb C F Dm Bb|C F';
const styP1 = express('L @lead12 v11 ~3,4 o5 c4 f4 a4 g8 f8 | o5 f4. e8 d2 | o5 d4 f4 b-4 a8 g8 | o5 g2. r4 | o5 c4 f4 a4 o6 c4 | o6 d4 c8 o5 a8 f2 | o5 g4 b-8 a8 g4 e4 | o5 f2. r4');
const story = {
  t16: 8,
  P1: styP1,
  P2: accomp(STY, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 6, mask: leadMask(styP1, 8, 128), scale: F_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(STY, ['1---5---8---5---', '8---5---3---a---'], 34),
  V2: '@vpad v8 ' + gen(STY, '3-------5-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
const ending = Object.assign({}, story, { t16: 7, P1: express('L @lead v13 ~3,5 ' + styP1.replace(/^L @lead12 v11 ~3,4 /, '').replace(/@lead12/g, '@lead')), drums: '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 R4 S8 c8' });
ending.P2 = accomp(STY, ['0123454321012345', 'F---F--.F-F-F---'], { base: 50, vol: 7, mask: leadMask(ending.P1, 7, 128), scale: F_MAJ });

/* =====================================================================================================
   JINGLES
   ===================================================================================================== */
const start = {
  t16: 5, loop: false,
  P1: '@lead v14 o5 d8 f+8 a8 o6 d8 o5 a8 o6 d8 f+4 | o6 a2 r2',
  P2: '@fw_M v10 =50 4. =55 8 =57 2 | @fw_M =50 2 r2',
  T: '@tbass o2 d8 r8 d8 r8 g8 r8 a8 r8 | o3 d4 r4 r2',
  V1: '@vlead v11 o5 a8 o6 d8 f+8 a4 f+8 a4 | o6 f+2 r2',
  S: '@sstab v10 o3 a8 r8 a8 r8 b8 r8 o4 c+8 r8 | o4 d4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 s16 s16 s8 S8 | c4 r4 r2',
};
const clear = {
  t16: 5, loop: false,
  P1: express('@lead v14 o5 g16 a16 b16 o6 c16 d16 e16 f+16 g16 a8 g8 f+8 d8 | o6 c8 e8 d4 o5 b8 o6 d8 g4 | o6 g2. r4'),
  P2: '@fa_M v9 =48 4 =50 4 =48 4 =50 4 | @fa_M =48 4 =50 4 @fw_M =55 2 | @fw_M =55 2 r2',
  T: '@tbass q8 o2 g8 g8 o3 g8 o2 g8 a8 a8 o3 a8 o2 a8 | o2 c8 c8 o3 c8 o2 c8 d8 d8 o3 d8 o2 d8 | o2 g4 r4 r2',
  V1: '@vlead v10 o5 e16 f+16 g16 a16 b16 o6 c16 d16 e16 f+8 e8 d8 o5 b8 | o5 a8 o6 c8 o5 b4 g8 b8 o6 d4 | o6 d2. r4',
  S: '@sstab v9 o3 b8 r8 b8 r8 o4 c+8 r8 c+8 r8 | o4 e8 r8 e8 r8 f+8 r8 f+8 r8 | o4 g4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 s8 s16 s16 S8 | k8 h8 s8 h8 R4 S8 S8 | c4 r4 r2',
};
const miss = {
  t16: 6, loop: false,
  P1: '@leadF v13 o5 e8 d+8 d8 c+8 c4 o4 b4 | o4 a+2 r2',
  P2: '@fa_dim v8 =52 4. r8 r2 | r1',
  T: '@tbass o3 c8 o2 b8 a+8 a8 g+4. r8 | o2 g4 r4 r2',
  V1: '@vlead v10 o4 g8 f+8 f8 e8 d+4. r8 | o3 a+4 r4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
const overP1 = express('@lead v12 ~3,4 o5 d4 c8 o4 b-8 a4 f4 | o4 d1');
const over = {
  t16: 8, loop: false,
  P1: overP1,
  P2: '@ar_m v9 =50 2 @ar_M =45 2 | @fa_m v8 =50 1',
  T: '@tbass q7 o2 d2 a2 | o2 d1',
  V2: '@vpad v9 o4 f2 e2 | o4 a1',
  S: '@slead v7 o3 d2 c+2 | o3 d1',
  drums: 'T4 r4 T8 T8 T8 T8 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// name entry — C major, 112 bpm, relaxed
const EN = 'Cmaj7 Am7 Fmaj7 G Cmaj7 Am7 Dm7 G';
const enP1 = 'L @lead12 v10 ~3,4 o5 e4. d8 c4 o4 b4 | o4 a4 o5 c8 e8 g2 | o5 f4. e8 d4 c4 | o5 d2. r4 | o5 e4. d8 c4 e4 | o5 g4 a8 g8 e2 | o5 f4 e8 d8 c4 o4 a4 | o4 b2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 48, vol: 7, mask: leadMask(enP1, 8, 128), scale: C_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 33),
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// THE END (EASY, after the Baron)
const allclear = Object.assign({}, title, { t16: 7, loop: false, drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]15 c1' });

/* =====================================================================================================
   STAGE 1 — "Bottling Line" (E minor, 150 bpm). A riff on the root that keeps the bottles moving; B lifts to G
   major; C is a stop-start breakdown on Am – Em – B.
   ===================================================================================================== */
const S1A = 'Em Em C D Em Em C|D B', S1B = 'C D Bm Em C D G B', S1C = 'Am Em Am B Am Em C B';
const S1 = S1A + ' ' + S1B + ' ' + S1C;
const st1P1 = express('L @lead v13 ~2,6 ' +
  'o5 e8 e16 e16 g8 a8 b4 a8 g8 | o5 b8 o6 d8 o5 b8 a8 g4 e4 | o5 g8 g16 g16 a8 b8 o6 c4 o5 b8 a8 | o5 a4. f+8 d4 r4 |' +
  'o5 e8 e16 e16 g8 a8 b4 o6 d8 e8 | o6 g8 f+8 e8 d8 e4 o5 b4 | o6 c8 o5 b8 a8 g8 a8 b8 o6 c8 d8 | o5 b2 d+4 f+4 |' +
  'o5 e4 g4 o6 c4. o5 b8 | o5 a4 f+8 d8 a4 r4 | o5 b4. a8 f+8 d8 f+4 | o5 g8 f+8 e8 d8 e2 |' +
  'o6 c4 o5 b8 a8 g4 e4 | o5 f+4 a4 o6 d4 c8 o5 b8 | o5 b2 g4 a4 | o5 b4 a8 f+8 d+2 |' +
  'o5 a8 r8 a8 o6 c8 e8 r8 d8 c8 | o5 b8 r8 b8 g8 e4 r4 | o5 a8 r8 a8 o6 c8 e8 g8 f+8 e8 | o6 d+4 o5 b4 f+4 d+4 |' +
  'o6 e8 r8 e8 d8 c8 r8 o5 b8 a8 | o5 g8 a8 b8 g8 e4 r4 | o5 g8 a8 b8 o6 c8 d8 e8 f+8 g8 | o6 f+2 d+4 o5 b4');
const st1 = {
  t16: 6,
  P1: st1P1,
  P2: accomp(S1, sec([[8, ['0123454321012345', '0123454321023454']], [8, ['F---F--.F-F-F---', 'F---F--.F---F-F-']], [8, ['0-2-4-5-3-2-1-3-', '0-2-4-5-4-3-2-1-']]]), { base: 52, vol: 7, mask: leadMask(st1P1, 6, 384), scale: E_MIN }),
  T: '@tbass q8 ' + bassline(S1, ['1-1-8-1-1-8-1-8-', '1-1-8-1-5-5-8-a-'], 33),
  V2: '@vpad ' + guide(S1, '1-------1---1---', 62, 8),
  S: '@sbass v10 ' + gen(S1, '1.1.8.1.1.1.8.5.', 28),
  drums: '[k8 h8 s8 h8 k16 k16 h8 s8 h8]7 k8 h8 s8 h8 R4 S8 c8 | [k8 h8 s8 h8 k16 k16 h8 s8 o8]7 k8 s16 s16 s8 h8 Z4 S8 c8 | [k8 r8 s8 r8 k8 k8 s8 h8]7 R2 S8 S8 S8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE 2 — "Ice Works" (A minor, 128 bpm). Glassy: a bell doubling, a slow lift through Fmaj7, the E7 at the end of
   each line pulling back to A.
   ===================================================================================================== */
const S2 = 'Am Fmaj7 C G Am F E7 E7 Dm Am Bb F Dm Am E7 E7';
const st2P1 = express('L @lead v12 ~3,5 ' +
  'o5 e4 a8 b8 o6 c4 o5 b8 a8 | o5 a4 g8 f8 e4 r4 | o5 e8 g8 o6 c8 e8 d4 c8 o5 b8 | o5 b4. a8 g4 r4 |' +
  'o5 e4 a8 b8 o6 c4 e4 | o6 f4 e8 d8 c4 o5 a4 | o5 g+4 b8 o6 d8 c4 o5 b4 | o5 g+2 e4 r4 |' +
  'o5 f4 a8 o6 d8 f4 e8 d8 | o6 c4 o5 a4 e4 a4 | o5 b-4 o6 d8 f8 e4 d4 | o6 c2 o5 a4 r4 |' +
  'o5 f8 g8 a8 o6 d8 c8 o5 a8 f8 a8 | o5 e8 a8 o6 c8 e8 a4 g4 | o6 g+4 f8 e8 d4 o5 b4 | o5 b2 g+4 e4');
const st2 = {
  t16: 7,
  P1: st2P1,
  P2: accomp(S2, ['0123454321012345', '0213243502132435'], { base: 45, vol: 6, mask: leadMask(st2P1, 7, 256), scale: A_MIN, inst: 'accW' }),
  T: '@tbass q8 ' + bassline(S2, ['1---8---1---5-8-', '1---8---5---a---'], 33),
  V2: '@bell v7 k12 ' + gen(S2, '5...8...9...8...', 57),
  S: '@slead v6 ' + gen(S2, '1---------------', 45),
  drums: '[k4 h8 h8 s4 h8 g16 g16 k8 k8 h8 h8 s4 h8 g16 g16]7 k4 h8 h8 s4 h8 h8 k4 h8 h8 R4 S8 c8',
  echo: [['V1', 'P1', 14, 6, 12, 'vecho']],
};

/* =====================================================================================================
   STAGE 3 — "Sugar Mill" (G minor, 150 bpm). Bouncy and a little sticky: a pickup figure on every bar, D major at the
   turnarounds.
   ===================================================================================================== */
const S3 = 'Gm Gm Eb D Gm Gm Eb|F D Cm Gm Eb Bb Cm Gm D D7';
const st3P1 = express('L @lead v13 ~2,5 ' +
  'o5 g8 r16 g16 b-8 o6 d8 c8 o5 b-8 a8 g8 | o5 b-4 a8 g8 d4 r4 | o5 e-8 r16 e-16 g8 b-8 o6 e-8 d8 c8 o5 b-8 | o5 a4. f+8 d4 r4 |' +
  'o5 g8 r16 g16 b-8 o6 d8 g8 f8 e-8 d8 | o6 d4 o5 b-8 g8 b-4 o6 d4 | o6 e-8 d8 c8 o5 b-8 a8 b-8 o6 c8 d8 | o5 f+2 a4 r4 |' +
  'o6 c4 e-8 d8 c4 o5 g4 | o5 b-4 a8 g8 d4 g4 | o5 g8 b-8 o6 e-8 g8 f4 e-4 | o6 d2 o5 b-4 r4 |' +
  'o6 c8 d8 e-8 g8 f8 e-8 d8 c8 | o5 b-8 o6 c8 d8 g8 f4 d4 | o6 f+4 a4 f+8 e8 d8 c8 | o5 a4 f+4 d4 c4');
const st3 = {
  t16: 6,
  P1: st3P1,
  P2: accomp(S3, sec([[8, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-']], [8, ['F---F--.F-F-F---', 'F-F---F-F---F-F-']]]), { base: 50, vol: 7, mask: leadMask(st3P1, 6, 256), scale: G_MIN }),
  T: '@tbass q8 ' + bassline(S3, ['1--8--1-5--8--a-', '1--8--1-5--3--a-'], 31),
  V2: '@vpad ' + guide(S3, '1-------1-------', 62, 8),
  S: '@sstab v9 ' + gen(S3, '..5..5....5..5..', 50),
  drums: '[k8 h16 g16 s8 h16 k16 h8 k8 s8 h16 h16]7 k8 h16 g16 s8 h8 R4 S8 c8 | [k8 h16 g16 s8 h16 k16 h8 k8 s8 o8]7 k8 s16 s16 s8 h8 Z4 S8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* =====================================================================================================
   STAGE 4 — "Flat Tower" (C minor, 180 bpm). The Baron's tower: driving galloping bass under a long line, a dark
   turn to D-flat before the last G.
   ===================================================================================================== */
const S4 = 'Cm Ab Bb Cm Cm Ab Bb G Fm Cm Ab G Fm Cm Db G';
const st4P1 = express('L @lead v13 ~2,6 ' +
  'o5 c8 e-8 g8 o6 c8 o5 b-8 g8 e-8 g8 | o5 a-4 o6 c8 e-8 d4 c4 | o5 b-8 o6 d8 f8 d8 e-4 d4 | o6 c2 o5 g4 r4 |' +
  'o6 c8 e-8 g8 e-8 c8 e-8 d8 c8 | o5 a-8 b-8 o6 c8 e-8 f4 e-4 | o6 d8 c8 o5 b-8 a-8 g4 f4 | o5 g2 b4 o6 d4 |' +
  'o6 c4 o5 a-8 f8 c4 f4 | o5 g4 e-8 c8 g4 o6 c4 | o6 e-8 d8 c8 o5 b-8 a-4 o6 c4 | o5 b2 g4 r4 |' +
  'o6 f8 e-8 d8 c8 o5 a-8 b-8 o6 c8 a-8 | o6 g4 e-4 c8 d8 e-4 | o6 f4 d-4 o5 a-4 o6 d-4 | o5 b4 o6 d4 f4 g4');
const st4 = {
  t16: 5,
  P1: st4P1,
  P2: accomp(S4, ['0123454321012345', '0123450123432101'], { base: 48, vol: 7, mask: leadMask(st4P1, 5, 256), scale: C_MIN }),
  T: '@tbass q8 ' + bassline(S4, ['1-8-1-8-1-8-5-8-', '1-8-1-8-5-8-a-b-'], 31),
  V2: '@vpad ' + guide(S4, '1-------1-------', 60, 8),
  S: '@sbass v11 ' + gen(S4, '1.8.1.8.1.8.1.8.', 24),
  drums: '[T8 h8 x8 h8 T8 T8 x8 h8]7 T8 h8 x8 h8 R4 S8 S8 | [T8 h8 x8 h8 T8 T8 x8 h8]7 T8 T8 x8 T8 Z4 S8 c8',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* =====================================================================================================
   BOSS — "Huge Flatbot" (D minor, 180 bpm). Eight bars, hammering eighths, the saw on the low root.
   ===================================================================================================== */
const SB = 'Dm Dm Bb A Dm Dm Bb|C A';
const bossP1 = express('L @lead v13 ~2,7 ' +
  'o5 d8 d8 f8 d8 a8 d8 g8 f8 | o5 e8 d8 c+8 d8 a4 r4 | o5 b-8 b-8 o6 d8 o5 b-8 f8 b-8 a8 g8 | o5 a8 c+8 e8 a8 g4 e4 |' +
  'o6 d8 d8 c8 d8 f8 d8 c8 o5 a8 | o5 b-8 a8 g8 f8 e8 f8 g8 a8 | o5 b-4 o6 d4 c4 e4 | o6 c+4 e4 a4 o5 a4');
const boss = {
  t16: 5,
  P1: bossP1,
  P2: accomp(SB, ['F-F-F-F-F-F-F-F-', '0123454321012345'], { base: 50, vol: 7, mask: leadMask(bossP1, 5, 128), scale: D_MIN }),
  T: '@tbass q8 ' + bassline(SB, ['1818181818181818', '1818181858585a5a'], 26),
  V2: '@vlead v8 ' + gen(SB, '5-------3-------', 57),
  S: '@sbass v12 ' + gen(SB, '1.1.1.1.1.1.1.1.', 26),
  drums: '[T8 s8 T8 s8 T8 s8 T16 T16 s8]7 R2 S8 S8 S8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  jump: { A: '@sjump =62 14', pri: 1 },
  land: { N: '@sthud #11 5', pri: 0 },
  jet: { N: '@shissL #2 22', A: '@srise =55 16', pri: 3 },
  shk: { N: '@shiss v8 #1 4', pri: 0 },
  seg: { N: '@shiss #1 4', A: '@scoin v9 =79 3 =86 6', pri: 2 },
  full: { N: '@shiss #1 4', A: '@scoin =79 3 =86 3 =91 3 =98 10', pri: 3 },
  over: { A: '@sbeepS =93 3', N: '@shiss v9 #0 4', pri: 2 },
  burst: { N: '@shissL #1 30', A: '@sfall =88 26', pri: 4 },
  shot: { A: '@sbub v10 =84 6', pri: 1 },
  charge1: { B: '@stone v7 =67 4', pri: 1 }, charge2: { B: '@stone v8 =71 4', pri: 1 }, charge3: { B: '@stone v9 =74 4', pri: 1 }, charge4: { B: '@stone v10 =79 6', pri: 1 },
  // a balloon bursting: each step of a chain a little higher and bigger
  pop1: { A: '@spop =55 12', N: '@shiss #3 8', pri: 3 }, pop2: { A: '@spop =60 12', N: '@shissL #3 10', pri: 3 }, pop3: { A: '@spop =64 14', N: '@shissL #2 12', B: '@stan v9 =40 6', pri: 3 }, pop4: { A: '@spop =67 16', N: '@shissL #2 16', B: '@stan v12 =43 10', pri: 3 },
  spray: { N: '@shiss v8 #3 5', pri: 1 }, sprayEnd: { N: '@shiss v5 #5 3', pri: 0 },
  inflate: { A: '@srise =60 10', pri: 2 }, puff: { N: '@shiss v5 #6 2', pri: 0 }, deflate: { A: '@sfall =70 14', pri: 1 },
  geyser: { N: '@shissL #0 50', A: '@srise =40 40', B: '@stan v13 =28 20', pri: 5 },
  bigpop: { A: '@spop =40 20', N: '@shissL #1 30', B: '@stan v13 =28 16', pri: 5 },
  color: { A: '@sbeep v5 =84 3', pri: 0 },
  suck: { N: '@shiss v7 #8 6', pri: 1 }, backfire: { A: '@srise =45 24', N: '@shissL #0 30', pri: 5 },
  rush: { N: '@shissL #1 26', A: '@srise =52 22', B: '@stan v11 =36 10', pri: 4 },
  dud: { A: '@sbeepS v8 =48 4 r2 =48 4', pri: 1 },
  crate: { N: '@sthud #6 8', B: '@stone v9 =48 3 =43 6', pri: 2 },
  tink: { A: '@sbeepS v7 =100 2', pri: 0 },
  hit: { N: '@sthud v9 #5 4', A: '@sbeepS v8 =72 2', pri: 1 },
  boom: { N: '@sboom #6 16', pri: 2 },
  bigboom: { N: '@sboom #8 26', B: '@stan v12 =31 14', pri: 3 },
  hurt: { A: '@szap =67 14', N: '@sthud #4 6', pri: 4 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  sink: { A: '@sfall =67 40', N: '@shissL v8 #9 30', pri: 5 },
  check: { A: '@scoin =72 3 =79 3 =84 3 =91 10', pri: 3 },
  warn: { A: '@sbeep =81 6 r4 =76 6', B: '@sbeep v8 =69 6 r4 =64 6', pri: 3 },
  warnlo: { B: '@sbeepS v8 =57 3', pri: 1 },
  eshot: { B: '@szap v8 =84 6', pri: 1 },
  boing: { A: '@sspring v9 =60 12', pri: 1 },
  dive: { B: '@sdive v8 =84 18', pri: 1 },
  drop: { B: '@sfall v8 =79 14', pri: 1 },
  ebomb: { N: '@sboom #7 14', pri: 2 },
  toss: { B: '@stone v8 =60 3 =67 6', N: '@snoise #6 6', pri: 1 },
  coinspit: { A: '@scoin v9 =88 2 =93 5', pri: 1 },
  slam: { N: '@scrash #6 20', B: '@stan =28 16', pri: 4 },
  frost: { N: '@shissL #0 40', pri: 3 },
  thud: { N: '@sthud #8 8', B: '@stan v10 =33 8', pri: 2 },
  grind: { N: '@snoise v9 #7 5', pri: 1 },
  roll: { N: '@snoise #10 20', B: '@stan v10 =31 12', pri: 2 },
  missile: { N: '@shiss #4 8', B: '@srise v8 =60 10', pri: 2 },
  bhit: { N: '@sthud #3 4', A: '@sbeepS v9 =60 2', pri: 2 },
  bossdie: { N: '@scrash #7 40', A: '@sdie =60 60', B: '@stan =28 30', pri: 5 },
  can: { A: '@scoin =74 3 =79 3 =86 8', N: '@shiss v7 #1 6', pri: 2 },
  cap: { A: '@scoin v10 =84 3 =91 6', pri: 1 },
  gold: { A: '@scoin =79 3 =84 3 =88 3 =91 3 =96 12', pri: 3 },
  heart: { A: '@scoin =72 4 =79 4 =84 4 =88 12', pri: 3 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
};

window.FizzMusic = { insts: I, songs: { title, story, ending, start, clear, miss, over, entry, allclear, st1, st2, st3, st4, boss }, sfx: SFX };
})();
