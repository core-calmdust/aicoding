/* RAPID RAFTERS — music and sound effects (BITBOX chip: 2A03 + VRC6).
   The songs are a chiptune band (2026-12-19, the score section below): P1 lead · P2 echo / harmony ·
   V1 arpeggio chords · V2 a pluck · S saw bass · T triangle bass and kick · N/D a velocity kit. The sound effects use the
   series' instruments. Every song's channels add up to the same length (tools/bitbox-music-check.js rapid).
   The songs before 2026-12-19 are in music-old.js (bitbox/?g=rapid&mus=old). */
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
      const v = voicing(TL[s0 + k], base), q = (o.leadP || [])[s0 + k];
      let i = Math.min(v.length - 1, +c);
      // an appoggiatura in the tune keeps its sting: the arpeggio steps off the tone it leans on (a half step below it)
      if (q != null && ((q - v[i]) % 12 + 12) % 12 === 1) i = i > 0 ? i - 1 : i + 1;
      put(o.inst || 'acc', v[i], 1, vAt(bar, st));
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


/* ---- this game's extra voices ---- */
ins('mar', { vol: [14, 11, 9, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0], duty: [1, 2] });              // a marimba-ish knock
ins('marS', { vol: [12, 8, 6, 4, 3, 2, 1, 0], duty: [2] });
ins('flute', Object.assign(sus([4, 7, 9, 10, 10, 10, 9, 9, 9, 9, 8], [5, 3, 1, 0]), { duty: [0] }));
ins('vsaw', Object.assign(sus([10, 12, 11, 10, 10, 9, 9, 9, 8], [5, 3, 1, 0]), { duty: [6] }));
ins('sraw', Object.assign(sus([11, 13, 12, 12, 11, 11, 10], [6, 3, 1, 0])));                   // saw lead for the storm
ins('swhoop', { vol: [6, 8, 10, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-8, -6, -4, -2, 0, 2, 4, 6, 8], pitLoop: 8, duty: [2] });
ins('scrk', { vol: [15, 13, 11, 9, 7, 5, 4, 3, 2, 1, 0], arp: [0, 3, 6, 2, 5, 1], arpLoop: 0 });
ins('sbird', { vol: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 12, 7, 15, 12, 19], arpLoop: 0, duty: [0] });

/* =====================================================================================================
   The score of RAPID RAFTERS (2026-12-19, written again from nothing: こあ2「ツェッペリンとかと同じような感じの曲に
   聞こえる（ジングルも含めて）ので、別人が作曲しているような曲調に」「大冒険な感じで」). The old songs, which leaned on
   the house arranging (written-out wide arpeggios, duty-sweeping leads, an echo of the tune, two-octave arpeggio
   jingles), are kept in music-old.js (bitbox/?g=rapid&mus=old plays them).
   It began as an adventure serial's orchestra on the chip; after こあ2「Donut Dodo レベルの打ち込み」「空間をなくすくらい
   アルペジオなどで詰める・音色を多数切り替える」「オーケストラを意識しすぎ…もっとチップチューンとして」 it is a chiptune band:
   - P1 the lead: 12.5 / 25 / 50% pulses picked note by note, octave flicks, bends, a fluttering duty, runs across rests.
   - P2 its echo, a 12.5% harmony, or the tune in thirds.   V1 close-triad arpeggio chords.   V2 a pluck running the chord.
   - S a saw bass an octave over the triangle bass (which walks in octaves, with a triangle kick).   N / D a velocity kit.
   Harmony: bold major keys with the flat sixth and seventh (I–♭VI–♭VII–I), the major II, chromatic mediants; minor
   keys with the Neapolitan and the major V. Fanfare triplets and dotted rhythms.
   ===================================================================================================== */
// The band's voices (2026-12-19②→④). Since こあ2「オーケストラを意識しすぎているのかもしれない。もっとチップチューンとして」
// (12-19④) they are chip voices under their old names: the lead in 12.5 / 25 / 50% with a late, quick vibrato, an octave
// flick, a whole-step bend, a fluttering duty; a 12.5% harmony; VRC6 plucks and close-triad arpeggios; a saw bass; a
// triangle drum. The drums are their own noise voices with a velocity on every hit (see the performance layer below).
// vibPit: a pitch macro (cumulative, 1/16 semitone) — a scoop of `scoop` offsets, `delay` still frames, a vibrato that
// grows to `depth` over `ramp` frames and then loops at `period` frames a cycle
function vibPit(scoop, delay, ramp, depth, period) {
  const off = [], n = delay + ramp + period;
  for (let f = 0; f < n; f++) {
    const dep = f < delay ? 0 : Math.min(1, (f - delay) / ramp) * depth;
    off.push((scoop[f] || 0) + Math.round(dep * Math.sin(2 * Math.PI * Math.max(0, f - delay) / period)));
  }
  const inc = off.map((o, f) => o - (f ? off[f - 1] : 0));
  return { pit: inc, pitLoop: delay + ramp };
}
const TPT_V = [15, 15, 14, 13, 13, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 11], TPT_R = [7, 5, 3, 1, 0];
ins('rTpt', Object.assign(sus(TPT_V, TPT_R), { duty: [1] }, vibPit([], 18, 10, 6, 8)));
ins('rTptL', Object.assign(sus([10, 13, 14, 13, 13, 12, 12, 12, 12, 11], TPT_R), { duty: [2] }, vibPit([], 14, 10, 6, 8)));
ins('rTptS', Object.assign(sus([15, 13, 11, 9, 8, 7, 6, 5, 5, 4], [2, 1, 0]), { duty: [1] }));
ins('rRip', Object.assign(sus(TPT_V, TPT_R), { duty: [1] }, vibPit([-32, -24, -16, -8], 18, 10, 6, 8)));   // bends up a whole step into the note
ins('rFall', Object.assign(sus([14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6], [4, 2, 0]), { duty: [2], pit: [0, 0, 0, 0, 0, 0, 0, 0, -4], pitLoop: 8 }));   // the note slides away
ins('rHorn', Object.assign(sus([11, 10, 9, 9, 8, 8, 8, 8, 7], [4, 2, 1, 0]), { duty: [0] }, vibPit([], 18, 10, 4, 8)));   // the harmony line: 12.5%
ins('rHornS', Object.assign(sus([12, 10, 8, 7, 6, 5, 4], [2, 1, 0]), { duty: [0] }));
ins('rFlute', Object.assign(sus([8, 10, 10, 9, 9, 9, 9, 8], [5, 3, 2, 1, 0]), { duty: [2] }, vibPit([], 12, 12, 6, 9)));
ins('rStr', Object.assign(sus([9, 8, 8, 7, 7, 7, 6], [4, 2, 1, 0]), { duty: [3] }));
ins('rStrSw', Object.assign(sus([4, 6, 8, 8, 7, 7, 7, 6], [4, 2, 1, 0]), { duty: [3] }));
ins('rStrP', Object.assign(sus([8, 7, 7, 6, 6, 6, 5], [3, 2, 1, 0]), { duty: [3] }));
ins('rSpic', { vol: [12, 9, 7, 5, 4, 3, 2, 1, 0], duty: [1] });   // VRC6 pluck (2/16): the broken chords
ins('rRun', { vol: [10, 8, 6, 4, 2, 0], duty: [1] });
ins('rBone', Object.assign(sus([13, 12, 11, 10, 10, 9, 9, 9, 8], [5, 3, 1, 0])));   // saw bass, held
ins('rBoneX', { vol: [14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });                   // saw bass, plucked
ins('rBoneF', Object.assign(sus([6, 8, 10, 11, 12, 12, 12, 11], [5, 3, 1, 0])));
ins('rTimp', { vol: [15, 15, 15, 15, 15, 15, 0], pit: [0, -48, -40, -32, -24, -16] });   // triangle drum: a quick drop
ins('rTimpR', { vol: [15, 15, 15, 0], pit: [0, -40, -40] });
ins('rKickT', { vol: [15, 15, 15, 15], pit: [0, -64, -64, -64] });                                   // the triangle kick: an octave over the bass note, onto it in 3 frames
ins('rBass', { vol: [15] });
// the drums as their own noise voices (velocity = the note's v)
ins('nClk', { vol: [9, 5, 2, 0], arp: [0, 1, 2] });
ins('nSn', { vol: [15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0], arp: [0, 0, 1, 1, 2] });
ins('nSnG', { vol: [10, 7, 4, 2, 1, 0], arp: [0, 1] });
ins('nHat', { vol: [10, 5, 2, 0] });
ins('nHatO', { vol: [10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0] });
ins('nCr', { vol: [15, 14, 13, 12, 12, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 0] });
ins('nRide', { vol: [11, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], mode: 1 });
ins('nShk', { vol: [4, 8, 6, 3, 1, 0] });
ins('nRim', { vol: [13, 6, 2, 0], mode: 1 });
ins('nTk', { vol: [12, 9, 6, 4, 2, 1, 0], arp: [0, 1, 2, 3] });
ins('nRise', { vol: [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0], arp: [0, 0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -5, -6, -6, -7, -7, -8, -8, -9, -9, -10, -10, -11] });
// the lead's many colours (2026-12-19③, こあ2「音色を多数切り替えて表情をつける」): play({ tim: true }) picks one per note by its
// length, place and phrase — the 25% family and the 50% family take turns phrase by phrase
const SWP = [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 2, 2, 2, 2, 1, 1, 1, 0, 0];
const SWP5 = [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 2, 1, 1];
ins('rTpt5', Object.assign(sus(TPT_V, TPT_R), { duty: [2] }, vibPit([], 18, 10, 6, 8)));
ins('rTptS5', Object.assign(sus([15, 13, 11, 9, 8, 7, 6, 5, 5, 4], [2, 1, 0]), { duty: [2] }));
ins('rTptS1', Object.assign(sus([15, 12, 9, 7, 6, 5, 4, 3], [2, 1, 0]), { duty: [0] }));                    // 12.5%: a pecked note
ins('rTptD', Object.assign(sus(TPT_V, TPT_R), { duty: [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], dutyLoop: 0 }, vibPit([], 18, 10, 6, 8)));   // held: the duty flutters 25 ↔ 12.5%
ins('rTptD5', Object.assign(sus(TPT_V, TPT_R), { duty: [2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1], dutyLoop: 0 }, vibPit([], 18, 10, 6, 8)));
ins('rTptA', Object.assign(sus(TPT_V, TPT_R), { duty: [0, 1], arp: [12, 0] }, vibPit([], 18, 10, 6, 8)));   // an octave flick into the note
ins('rTptA5', Object.assign(sus(TPT_V, TPT_R), { duty: [0, 2], arp: [12, 0] }, vibPit([], 18, 10, 6, 8)));
ins('rTptR', Object.assign(sus([10, 9, 8, 7, 6, 5], [3, 1, 0]), { duty: [0] }));
// VRC6 fast-arpeggio chords: a stab (vfa_) and a shimmering pad (vfp_), one tone a frame, root · fifth · octave · tenth
for (const q in FARPS) {
  ins('vfa_' + q, Object.assign(sus([13, 12, 10, 9, 8, 7, 6, 6, 5], [4, 3, 2, 1, 0]), { arp: FARPS[q], arpLoop: 0, duty: [5, 3] }));
  ins('vfp_' + q, Object.assign(sus([5, 7, 8, 9, 9, 8, 8, 8, 7, 7, 7, 7, 6], [4, 3, 2, 1, 0]), { arp: FARPS[q], arpLoop: 0, duty: [3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2, 2], dutyLoop: 0 }));
}

// chip chords (2026-12-19④, こあ2「オーケストラを意識しすぎ…もっとチップチューンとして」): the close triad, one tone a frame
for (const q in ARPS) {
  ins('vca_' + q, Object.assign(sus([14, 12, 10, 9, 8, 7, 6, 5], [3, 2, 1, 0]), { arp: ARPS[q], arpLoop: 0, duty: [1] }));
  ins('vcp_' + q, Object.assign(sus([10, 9, 9, 8, 8, 8, 7, 7, 7, 7, 6], [4, 3, 2, 1, 0]), { arp: ARPS[q], arpLoop: 0, duty: [3] }));
}
// (2026-12-19⑤, こあ2「全体的にスカって聞こえるので、アルペジエーターをうまく活用して表情を」「ベースを連打だけではなくフレージングを」)
// the backing chords spread over two octaves and walk up and back down, two frames a tone: rs_ struck (stabs, held chords),
// rw_ pumping (each retrigger swells back in); rSawG the saw bass with an octave flick on every attack, played as a line;
// rCtr the counter-melody's voice (a VRC6 pulse that swells in, thins as it holds, a slow vibrato); vacc / vans the written-out
// arpeggio and its answering line on the second pulse
const WIDE = { M: [0, 7, 12, 16, 19, 24], m: [0, 7, 12, 15, 19, 24], '7': [0, 7, 10, 16, 19, 22], m7: [0, 7, 10, 15, 19, 22], maj7: [0, 7, 11, 16, 19, 23], sus4: [0, 7, 12, 17, 19, 24], dim: [0, 6, 12, 15, 18, 24], '6': [0, 7, 9, 16, 19, 21], add9: [0, 7, 14, 16, 19, 26], '5': [0, 7, 12, 19, 24, 31] };
const upDown = a => a.concat(a.slice(1, -1).reverse()), frames2 = (a, k) => a.flatMap(x => Array(k).fill(x));
for (const q in WIDE) {
  const ud = frames2(upDown(WIDE[q]), 2);
  ins('rs_' + q, Object.assign(sus([14, 13, 12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7], [5, 3, 2, 1, 0]), { arp: ud, arpLoop: 0, duty: [3, 3, 2] }));
  ins('rw_' + q, Object.assign(sus([2, 4, 6, 8, 9, 10, 11, 11, 11, 10, 10, 10, 10, 9], [5, 3, 2, 1, 0]), { arp: ud, arpLoop: 0, duty: [3, 3, 2, 2] }));
}
ins('rSawG', Object.assign(sus([15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11], [7, 4, 1, 0]), { arp: [12, 0, 0], arpLoop: 2 }));
const CTR_VIB = [1, 1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1];
ins('rCtr', Object.assign(sus([7, 10, 12, 13, 13, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]),
  { duty: [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2], dutyLoop: 16, pit: Array(16).fill(0).concat(CTR_VIB), pitLoop: 16 }));
ins('rCtrS', { vol: [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [3, 3, 2] });
ins('rEcho', Object.assign(sus([9, 10, 9, 9, 8, 8, 8, 7], [5, 3, 1, 0]), { duty: [3] }));

/* ---- the arranger's tools ---- */
// frames → MML lengths that add up to them exactly (whole / L must come out whole): "4 ^16"
function flen(d, whole) {
  const opts = [1, 2, 4, 8, 12, 16, 24, 32].filter(L => Number.isInteger(whole / L)).map(L => [L, whole / L]);
  const out = [];
  while (d > 0) { const o = opts.find(([, f]) => f <= d); if (!o) throw new Error('flen ' + d); out.push(o[0]); d -= o[1]; }
  return out;
}
// [[midi | null, frames], ...] → MML (null rests)
function emit(notes, whole) {
  let s = '';
  for (const [p, d] of notes) {
    if (d <= 0) continue;
    const L = flen(d, whole);
    s += p == null ? ' ' + L.map(x => 'r' + x).join(' ') : ` =${p} ${L[0]}` + L.slice(1).map(x => ' ^' + x).join('');
  }
  return s;
}
const tonesOf = ch => ch.iv.map(i => (ch.pc + i) % 12);
const pcOf = p => ((p % 12) + 12) % 12;
// the horns: under every note of the tune, the nearest tone of the chord a minor third to a major sixth below it
function harm(mel, chart, t16) {
  const r = Chip_.compileLine(mel, { t16, macros: {}, instIdx: () => 0 }), TL = timeline(chart), out = []; let t = 0;
  if (r.len !== TL.length * t16) throw new Error('harm: the tune is ' + r.len / t16 + ' steps, the chart ' + TL.length);
  for (const e of r.ev) {
    if (e.t > t) out.push([null, e.t - t]);
    const pcs = tonesOf(TL[Math.min(TL.length - 1, Math.floor(e.t / t16))]);
    let q = null; for (let k = e.p - 3; k >= e.p - 9; k--) if (pcs.includes(pcOf(k))) { q = k; break; }
    out.push([q == null ? e.p - 5 : q, e.d]); t = e.t + e.d;
  }
  if (r.len > t) out.push([null, r.len - t]);
  return emit(out, 16 * t16);
}
// the strings' two voices for a chart: a third to a sixth apart, in lo…hi, each chord moved to the nearest tones
function voices(chart, t16, lo, hi, from) {
  const whole = 16 * t16, segs = [];
  bars(chart).forEach(cs => cs.forEach(ch => segs.push([ch, whole / cs.length])));
  let prev = from || [hi - 5, lo + 4]; const out = [];
  for (const [ch, d] of segs) {
    const pcs = tonesOf(ch), cand = []; for (let p = lo; p <= hi; p++) if (pcs.includes(pcOf(p))) cand.push(p);
    let best = null, bc = 1e9;
    for (const u of cand) for (const l of cand) {
      const iv = u - l; if (iv < 3 || iv > 9) continue;
      const c = Math.abs(u - prev[0]) + Math.abs(l - prev[1]) + ([3, 4, 8, 9].includes(iv) ? 0 : 1.5);
      if (c < bc) { bc = c; best = [u, l]; }
    }
    prev = best; out.push([best, d, ch]);
  }
  return out;
}
// tremolo (or held) strings: [upper, lower]
function strings(chart, t16, lo, hi) {
  const v = voices(chart, t16, lo, hi), whole = 16 * t16;
  return [emit(v.map(([b, d]) => [b[0], d]), whole), emit(v.map(([b, d]) => [b[1], d]), whole)];
}
// spiccato chug: the string voices struck on the steps of a 16-step pattern ('x' a note to the next mark, '.' a rest)
function chug(chart, t16, lo, hi, pat) {
  const v = voices(chart, t16, lo, hi), U = [], Lw = [];
  pat = pat.replace(/\s/g, '');
  for (const [b, d] of v) {
    const steps = d / t16, P = pat.slice(0, steps).padEnd(steps, '.');
    let i = 0;
    while (i < steps) {
      let n = 1; while (i + n < steps && P[i + n] === '-') n++;
      if (P[i] === 'x') { U.push([b[0], n * t16]); Lw.push([b[1], n * t16]); } else { U.push([null, n * t16]); Lw.push([null, n * t16]); }
      i += n;
    }
  }
  return [emit(U, 16 * t16), emit(Lw, 16 * t16)];
}
// the whirlpool's swirl (12/8): every beat three spiccato notes, the upper voice and the scale tone above it and back
function swirl(chart, t16, lo, hi, scale) {
  const v = voices(chart, t16, lo, hi), out = [], beat = 4 * t16, third = beat / 3;
  for (const [b, d, ch] of v) {
    const pcs = tonesOf(ch), ok = scale.filter(s => !pcs.some(c => (s - c + 12) % 12 === 11 || (c - s + 12) % 12 === 11)).concat(pcs);
    let nb = b[0] + 1; while (!ok.includes(pcOf(nb))) nb++;
    for (let k = 0; k < d / beat; k++) out.push([b[0], third], [nb, third], [b[0], third]);
  }
  return emit(out, 16 * t16);
}

/* ---- the performance layer (2026-12-19②) ----
   The parts are written as MML and then played: every note gets a velocity from where it falls (the downbeat leans,
   off-beat sixteenths give way, the top of a phrase sings out), a key-off that detaches tongued notes, and the
   ornaments marked in the line — written just before a note:
     !  accent           %  grace from the scale step below     ?  a turn (above, the note, below, the note)
     *  a trill with the step above      "  a brass shake (a lip trill a third up)      /  a fall-off at the end
   Two levels of ornament are also added by rule (orn 1: a scoop into a long note after a leap up; orn 2 also turns
   on held notes in the middle of phrases and a shake on the last long note) for the varied repeats. */
function lens(d, whole) {
  const std = [1, 2, 4, 8, 12, 16, 24, 32, 48, 64].filter(L => Number.isInteger(whole / L)).map(L => [L, whole / L]);
  const odd = n => { for (let L = 1; L <= 4 * whole; L++) if (Math.round(whole / L) === n) return L; return 0; };
  const out = [];
  while (d > 0) {
    const o = std.find(([, f]) => f <= d);
    if (o && (o[1] === d || std.some(([, f]) => f <= d - o[1]) || odd(d - o[1]))) { out.push(o[0]); d -= o[1]; continue; }
    const L = odd(d); if (!L) throw new Error('lens ' + d + '/' + whole); out.push(L); d -= Math.round(whole / L);
  }
  return out;
}
const INAME = n => I.findIndex(i => i.name === n);
// MML → events {t, p, d, inst, v, slur, gate, mk} (times in frames; mk = the ornament marks)
function evs(src, t16) {
  const MK = '!%?*"/'; let clean = '', pend = '', marks = [], i = 0;
  while (i < src.length) {
    const c = src[i];
    if (MK.includes(c)) { pend += c; i++; continue; }
    if (c === '@') { const m = /^@[A-Za-z0-9_]+/.exec(src.slice(i)); clean += m[0]; i += m[0].length; continue; }
    if (c === '=' || 'abcdefg'.includes(c)) { marks.push(pend); pend = ''; }
    clean += c; i++;
  }
  const r = Chip_.compileLine(clean, { t16, macros: {}, instIdx: n => { const k = INAME(n); if (k < 0) throw new Error('no instrument ' + n); return k; } });
  if (r.ev.length !== marks.length) throw new Error('evs: marks out of step');
  return { len: r.len, ev: r.ev.map((e, k) => ({ t: e.t, p: e.p, d: e.d, inst: I[e.inst].name, v: e.vol, slur: e.slur, gate: e.gate, gf: e.gf || 0, mk: marks[k] })) };
}
// events → MML (exact lengths; '=p L'gf' keys off after gf frames)
function mml(list, total, whole) {
  let s = '', t = 0, inst = null, v = null;
  for (const n of list.slice().sort((a, b) => a.t - b.t)) {
    if (n.t < t) throw new Error('mml: overlap at ' + n.t);
    if (n.t > t) s += ' ' + lens(n.t - t, whole).map(L => 'r' + L).join(' ');
    if (n.inst !== inst) { s += ' @' + n.inst; inst = n.inst; }
    if (n.v !== v) { s += ' v' + n.v; v = n.v; }
    const L = lens(n.d, whole);
    s += (n.slur ? ' &' : ' ') + '=' + n.p + ' ' + L[0] + (n.gf && n.gf < n.d ? "'" + n.gf : '') + L.slice(1).map(x => ' ^' + x).join('');
    t = n.t + n.d;
  }
  if (total > t) s += ' ' + lens(total - t, whole).map(L => 'r' + L).join(' ');
  return s;
}
const clampV = v => Math.max(1, Math.min(15, v));
// the scale step above / below p
function stepUp(p, sc) { let q = p + 1; while (!sc.includes(pcOf(q))) q++; return q; }
function stepDn(p, sc) { let q = p - 1; while (!sc.includes(pcOf(q))) q--; return q; }
// play a tune: o = { t16, sc (scale), chart (for the shakes and the fills), orn (0-2), legato, dyn (velocity range, default 1),
//   tim (a colour per note), fill (runs into the next note across the rests) }
function play(src, o) {
  const t16 = o.t16, whole = 16 * t16, beat = 4 * t16, sc = o.sc, R = evs(src, t16), E = R.ev, out = [];
  const dyn = o.dyn == null ? 1 : o.dyn, TL = o.chart ? timeline(o.chart) : null;
  // phrases: broken by a rest
  const ph = []; let cur = [];
  E.forEach((e, k) => { if (k && e.t > E[k - 1].t + E[k - 1].d) { ph.push(cur); cur = []; } cur.push(k); });
  if (cur.length) ph.push(cur);
  const phOf = []; ph.forEach((P, j) => P.forEach(k => { phOf[k] = j; }));
  const lastLong = (() => { let k = -1; E.forEach((e, j) => { if (e.d >= 2 * beat) k = j; }); return k; })();
  E.forEach((e, k) => {
    const P = ph[phOf[k]], top = Math.max(...P.map(j => E[j].p)), lo = Math.min(...P.map(j => E[j].p));
    let v = e.v;
    const pos = e.t % whole;
    if (pos === 0) v += 1; else if (pos % beat !== 0 && e.d < beat / 2 + 1) v -= 1;
    if (top - lo >= 5) v += e.p === top ? 1 : e.p <= lo + 2 ? -1 : 0;
    if (P.length > 1 && k === P[P.length - 1] && e.d <= beat / 2) v -= 1;   // a short note at a phrase's end
    v = Math.round(e.v + (v - e.v) * dyn);
    let mk = e.mk || '';
    const prev = k && phOf[k - 1] === phOf[k] ? E[k - 1] : null, next = k + 1 < E.length && phOf[k + 1] === phOf[k] ? E[k + 1] : null;
    if (o.orn >= 1 && prev && e.p - prev.p >= 5 && e.d >= 1.5 * beat && !/[%?*"]/.test(mk)) mk += '%';
    if (o.orn >= 2 && !/[%?*"]/.test(mk)) {
      if (k === lastLong) mk += '"';
      else if (e.d >= 1.5 * beat && e.d < 3 * beat && next && Math.abs(next.p - e.p) <= 2 && pos % beat === 0) mk += '?';
    }
    if (mk.includes('!')) v += 2;
    v = clampV(v);
    // legato: a step within a phrase is slurred (no new attack)
    const slur = e.slur || (o.legato && prev && Math.abs(e.p - prev.p) <= 2 && prev.t + prev.d === e.t);
    let inst = e.inst;
    if (o.tim && /^rTpt[LS]?$/.test(inst) && !slur) {
      const f5 = phOf[k] % 2 === 1, acc = (pos === 0 || mk.includes('!')) && e.d >= beat;
      inst = e.d <= beat / 4 ? 'rTptS1' : e.d <= beat / 2 ? (f5 ? 'rTptS5' : 'rTptS') : acc ? (f5 ? 'rTptA5' : 'rTptA') : e.d >= 1.5 * beat ? (f5 ? 'rTptD5' : 'rTptD') : (f5 ? 'rTpt5' : 'rTpt');
    }
    const base = { inst, v, slur };
    // the key-off: tongued notes are detached a little (the release tail fills the gap)
    const gfOf = d => next && !o.legato && next.t === e.t + e.d ? Math.max(1, d - (d <= beat / 2 ? 2 : 3)) : 0;
    const g = Math.min(3, Math.max(2, Math.round(t16 / 2)));   // an ornament note: 2-3 frames
    let t = e.t, d = e.d;
    const sub = (p, n, extra) => { out.push(Object.assign({}, base, { t, p, d: n, slur: t === e.t ? slur : true }, extra || {})); t += n; d -= n; };
    if (mk.includes('%') && d > 3 * g) sub(stepDn(e.p, sc), g);
    if (mk.includes('?') && d > 6 * g) { sub(stepUp(e.p, sc), g); sub(e.p, g); sub(stepDn(e.p, sc), g); }
    if (mk.includes('*') && d > 6 * g) { const u = stepUp(e.p, sc); let n = Math.floor(d * 0.6 / g); if (n % 2) n--; for (let j = 0; j < n; j++) sub(j % 2 ? u : e.p, g); }
    if (mk.includes('"') && d > 8 * g) {
      const ch = TL ? TL[Math.min(TL.length - 1, Math.floor(e.t / t16))] : null, w = 4, stop = Math.round(e.d * 0.15);
      let u = stepUp(stepUp(e.p, sc), sc); if (ch) { u = e.p + 3; while (!tonesOf(ch).includes(pcOf(u))) u++; }   // up to the chord's next tone
      sub(e.p, Math.floor(d * 0.35)); for (let j = 0; d - w >= stop + 1; j++) sub(j % 2 ? e.p : u, w);
    }
    if (mk.includes('/') && d > 10) {
      sub(e.p, Math.max(4, Math.round(d * 0.62)));
      const n = Math.min(7, d), per = Math.floor(d / n); let p = e.p, vv = v;
      for (let j = 0; j < n; j++) { p -= 1; vv = Math.max(1, vv - 1); sub(p, j === n - 1 ? d : per, { v: vv }); }
    } else if (d > 0) out.push(Object.assign({}, base, { t, p: e.p, d, slur: t === e.t ? slur : true, gf: gfOf(d) }));
  });
  // a rest of a beat or more before a note: a run of the coming chord's tones up into it (o.fill)
  if (o.fill && TL) E.forEach((e, k) => {
    const nx = E[k + 1]; if (!nx) return;
    const gap = nx.t - (e.t + e.d); if (gap < beat) return;
    const ch = TL[Math.min(TL.length - 1, Math.floor(nx.t / t16))], pcs = tonesOf(ch);
    const tones = []; for (let p = nx.p - 1; p >= nx.p - 12; p--) if (pcs.includes(pcOf(p))) tones.unshift(p);   // within the octave below
    if (beat >= 24) tones.unshift(...tones.map(p => p - 12).filter(p => p >= nx.p - 19));                         // and a little more when there is time
    const n = tones.length, at = j => nx.t - beat + Math.round(j * beat / n);
    tones.forEach((p, j) => out.push({ t: at(j), p, d: at(j + 1) - at(j), inst: 'rTptR', v: clampV(nx.v - 4 + Math.round(3 * j / n)), slur: false }));
  });
  return mml(out, R.len, whole);
}
// the horns, answering: wherever the tune rests for a beat or two, a rising figure of the next chord's tones leads into
// its next note; elsewhere a held tone of the chord (the strings' upper voice an octave down, softly)
function answers(mel, chart, t16, o) {
  const R = evs(mel, t16), E = R.ev, TL = timeline(chart), whole = 16 * t16, beat = 4 * t16, out = [];
  const pad = voices(chart, t16, o.lo, o.hi); let t = 0; const padN = [];
  for (const [b, d] of pad) { padN.push({ t, p: b[1], d }); t += d; }
  const fills = [];
  E.forEach((e, k) => {
    const end = e.t + e.d, nx = E[k + 1]; if (!nx) return;
    const gap = nx.t - end; if (gap < beat) return;
    const ch = TL[Math.min(TL.length - 1, Math.floor(nx.t / t16))], pcs = tonesOf(ch);
    const tones = []; for (let p = nx.p - 1; tones.length < 4 && p > nx.p - 16; p--) if (pcs.includes(pcOf(p))) tones.unshift(p);
    const trip = t16 % 3 === 0, n = trip ? 3 : 4, step = trip ? beat / 3 : beat / 4, t0 = nx.t - n * step;
    tones.slice(-n).forEach((p, j) => fills.push({ t: t0 + j * step, p, d: step, inst: 'rHornS', v: o.v + 1 + (j === n - 1 ? 1 : 0), slur: false, gf: step - 1 }));
  });
  // the pads, cut away under the fills
  for (const n of padN) {
    let a = n.t; const b = n.t + n.d;
    const fs = fills.filter(f => f.t < b && f.t + f.d > a).sort((x, y) => x.t - y.t);
    for (const f of fs) { if (f.t > a) out.push({ t: a, p: n.p, d: f.t - a, inst: 'rHorn', v: o.v - 1, slur: false }); a = Math.max(a, f.t + f.d); }
    if (b > a) out.push({ t: a, p: n.p, d: b - a, inst: 'rHorn', v: o.v - 1, slur: false });
  }
  return mml(out.concat(fills), R.len, whole);
}
// a scale run for the strings into the next section: `steps` notes up the scale ending on `to`, in the last `frames`
function runInto(to, sc, steps, frames) {
  const ps = [to]; while (ps.length < steps) ps.unshift(stepDn(ps[0], sc));
  const out = []; let t = 0;
  ps.forEach((p, j) => { const t1 = Math.round((j + 1) * frames / steps); out.push({ t, p, d: t1 - t, inst: 'rRun', v: 6 + Math.round(5 * j / steps), slur: false }); t = t1; });
  return out;
}
// a part (MML) with some of its time written over by other events (a run, a fill)
function overlay(src, t16, adds) {
  const R = evs(src, t16), out = [];
  for (const e of R.ev) {
    let a = e.t; const b = e.t + e.d;
    for (const f of adds.filter(f => f.t < b && f.t + f.d > a).sort((x, y) => x.t - y.t)) { if (f.t > a) out.push(Object.assign({}, e, { t: a, d: f.t - a, slur: a === e.t ? e.slur : false })); a = Math.max(a, f.t + f.d); }
    if (b > a) out.push(Object.assign({}, e, { t: a, d: b - a, slur: a === e.t ? e.slur : false }));
  }
  return mml(out.concat(adds), R.len, 16 * t16);
}
// the bass with approach notes: like gen(), plus 'a' = a half step below or above the next chord's root (whichever is
// nearer), 's' = the scale step leading to it, 'o' = the octave below
function walk(chart, pats, base, sc, leadP) {
  const B = bars(chart); let out = '';
  const rootAt = (bi, i) => { const cs = B[bi]; return cs[Math.min(cs.length - 1, Math.floor(i * cs.length / 16))]; };
  B.forEach((cs, bi) => {
    const pat = (Array.isArray(pats) ? pats[bi % pats.length] : pats).replace(/\s/g, '');
    let i = 0;
    while (i < 16) {
      const c = pat[i]; let n = 1; while (i + n < 16 && pat[i + n] === '-') n++;
      if (c === '.') { let m = 1; while (i + m < 16 && pat[i + m] === '.') m++; out += ` r${lenTok(m)}`; i += m; continue; }
      const ch = rootAt(bi, i), root = rootIn(ch, base);
      const nb = i + n >= 16 ? (bi + 1 < B.length ? rootAt(bi + 1, 0) : B[0][0]) : rootAt(bi, i + n), nr = rootIn(nb, base);
      let midi;
      if (c === 'a') midi = nr - 1 >= root ? nr - 1 : nr + 1;
      else if (c === 's') midi = nr > root ? stepDn(nr, sc) : stepUp(nr, sc);
      else if (c === 'o') midi = root - 12;
      else midi = { 1: root, 3: root + ch.iv[1], 5: root + ch.iv[2], 8: root + 12, 6: root + ch.iv[2] - 12, 7: root + (ch.iv[3] != null ? ch.iv[3] : 10) }[c];
      if (midi == null) throw new Error('walk char ' + c);
      // where the tune leans a half step onto this tone, the bass takes the root (or the fifth) and lets it ring
      const leans = p => leadP && Array.from({ length: n }, (_, k) => leadP[bi * 16 + i + k]).some(q => q != null && ((q - p) % 12 + 12) % 12 === 1);
      if (leans(midi)) midi = [root, root + ch.iv[2], root + 12].find(p => !leans(p)) ?? midi;
      out += ` =${midi} ${lenTok(n)}`; i += n;
    }
  });
  return out;
}
/* the drums: bars of lanes, one character per step ('.' nothing, 1-9 a-f the velocity). A bar's lanes are all 16 steps
   (12 for a bar of triplets, 32 for a roll). Lanes: k kick · K heavy kick · s snare (the sample under it from velocity
   10) · B heavy snare · h hat · o open hat · c crash · r ride bell · m shaker · x rim · t low tom · u high tom ·
   T taiko · z riser. The noise voice plays the strongest hit of a step (snare > crash > rim > open hat > hat > shaker >
   the kick's click), a crash keeps the hats off for three steps; the sample voice takes kick > snare > toms. */
const NZ = { s: ['nSn', 6], g: ['nSnG', 6], B: ['nSn', 5], c: ['nCr', 3], x: ['nRim', 2], o: ['nHatO', 1], h: ['nHat', 0], r: ['nRide', 3], m: ['nShk', 0], T: ['nTk', 13], z: ['nRise', 14], k: ['nClk', 12], K: ['nClk', 13] };
const NZ_ORD = ['s', 'B', 'c', 'z', 'x', 'T', 'o', 'r', 'h', 'm', 'k', 'K'];
function kit(barsList, t16) {
  const whole = 16 * t16, N = [], D = []; let t0 = 0;
  const vel = ch => ch === '.' ? 0 : parseInt(ch, 16);
  for (const b of barsList) {
    const n = Object.values(b)[0].length;
    for (const k in b) if (b[k].length !== n) throw new Error('kit: lanes of a bar differ ' + JSON.stringify(b));
    let crashUntil = -1;
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.round(i * whole / n), V = k => b[k] ? vel(b[k][i]) : 0;
      // noise
      let pick = null;
      for (const k of NZ_ORD) { const v = V(k); if (!v) continue; if ((k === 'h' || k === 'o' || k === 'm' || k === 'k' || k === 'K' || k === 'r' || (k === 's' && v < 8)) && i < crashUntil) continue; pick = [k, v]; break; }
      if (pick) {
        let [k, v] = pick; let def = NZ[k];
        if (k === 's' && v < 8) def = NZ.g;
        if (k === 'k' || k === 'K') v = Math.max(1, Math.round(v / 2));
        N.push({ t, p: def[1], inst: def[0], v });
        if (k === 'c') crashUntil = i + Math.round(3 * n / 16);
      }
      // samples
      let smp = -1;
      if (V('K')) smp = 7; else if (V('k')) smp = 0; else if (V('B')) smp = 6; else if (V('s') >= 10) smp = 1; else if (V('x') >= 12) smp = 5;
      else if (V('T')) smp = 4; else if (V('t')) smp = 2; else if (V('u')) smp = 3;
      if (smp >= 0) D.push({ t, p: smp });
    }
    t0 += whole;
  }
  const line = (L, noise) => {
    let s = '', t = 0, inst = null, v = null;
    L.forEach((e, j) => {
      if (e.t > t) s += ' ' + lens(e.t - t, whole).map(x => 'r' + x).join(' ');
      const d = (j + 1 < L.length ? L[j + 1].t : t0) - e.t, ls = lens(d, whole);
      if (noise) { if (e.inst !== inst) { s += ' @' + e.inst; inst = e.inst; } if (e.v !== v) { s += ' v' + e.v; v = e.v; } s += ` #${e.p} ` + ls[0] + ls.slice(1).map(x => ' ^' + x).join(''); }
      else s += ` =${e.p} ` + ls[0] + ls.slice(1).map(x => ' ^' + x).join('');
      t = e.t + d;
    });
    if (t0 > t) s += ' ' + lens(t0 - t, whole).map(x => 'r' + x).join(' ');
    return s;
  };
  return { N: line(N, true), D: line(D, false), kicks: D.filter(e => e.p === 0 || e.p === 7).map(e => e.t) };
}
// the triangle bass with a kick under the bass drum: at each kick, the note starts an octave up and drops onto its pitch in
// 3 frames (the thump), then the bass goes on
function kickBass(src, t16, kicks) {
  const R = evs(src, t16), out = [];
  const ks = kicks.slice().sort((a, b) => a - b);
  for (const e of R.ev) {
    const g = e.gate >= 8 ? e.d : Math.max(1, Math.round(e.d * e.gate / 8));
    let a = e.t; const b = e.t + e.d;
    const seg = (x, y) => { const left = g - (x - e.t); if (y > x && left >= 2) out.push(Object.assign({}, e, { t: x, d: y - x, slur: false, gf: left < y - x ? left : 0 })); };
    for (const k of ks.filter(k => k >= a && k < b)) {
      seg(a, k);
      // the kick starts an octave over the bass note and falls onto it in 3 frames, then the note goes on
      const kd = Math.min(3, b - k); out.push({ t: k, p: e.p + 12, d: kd, inst: 'rKickT', v: 15, slur: false });
      a = k + kd;
    }
    seg(a, b);
  }
  // kicks in the rests
  for (const k of ks) if (!R.ev.some(e => k >= e.t && k < e.t + e.d)) { const nx = R.ev.find(e => e.t > k), pv = R.ev.filter(e => e.t < k).pop(); const kd = Math.min(3, (nx ? nx.t : R.len) - k); if (kd > 0) out.push({ t: k, p: (pv || nx || { p: 43 }).p + 12, d: kd, inst: 'rKickT', v: 15, slur: false }); }
  return mml(out.map(n => n.inst === 'rKickT' ? n : Object.assign({}, n, { inst: 'rBass', v: 15 })), R.len, 16 * t16);
}
// a drum bar from shorthand: lanes given as strings; missing lanes are empty
const bar = o => o;
const rep = (n, b) => Array.from({ length: n }, () => b);
// broken chords for the strings: each chord's tones in lo…hi, picked by the digits of a 16-step pattern (0 the lowest)
function broken(chart, t16, lo, hi, pat, v) {
  pat = pat.replace(/\s/g, ''); const out = []; let t = 0, s = 0;
  bars(chart).forEach(cs => cs.forEach(ch => {
    const pcs = tonesOf(ch), cand = []; for (let p = lo; p <= hi; p++) if (pcs.includes(pcOf(p))) cand.push(p);
    const steps = 16 / cs.length;
    for (let i = 0; i < steps; i++, s++) {
      const c = pat[s % 16]; if (c === '-') { if (out.length) out[out.length - 1].d += t16; t += t16; continue; }
      if (c !== '.') out.push({ t, p: cand[Math.min(cand.length - 1, +c)], d: t16, inst: 'rSpic', v: (v || 8) + (s % 4 === 0 ? 1 : 0), slur: false });
      t += t16;
    }
  }));
  return out;
}
// lanes from shorthand: 'k:c....... s:....c...' → { k: 'c.......', s: '....c...' }
const DR = s => Object.fromEntries(s.trim().split(/\s+/).map(x => [x[0], x.slice(2)]));
// the cave's echo: a part played again `delay` frames later and `dv` softer (cut at the section's end)
function echoOf(src, t16, delay, dv, total, inst) {
  const out = evs(src, t16).ev.map(e => Object.assign({}, e, { t: e.t + delay, v: clampV(e.v - dv), inst: inst || e.inst })).filter(e => e.t < total).map(e => Object.assign(e, { d: Math.min(e.d, total - e.t) }));
  return mml(out, total, 16 * t16);
}
/* the band (2026-12-19⑤). こあ2: ③「空間をなくすくらいアルペジオなどでアレンジを詰めまくったり、音色を多数切り替えて表情」
   ④「オーケストラを意識しすぎ…もっとチップチューンとして」 ⑤「全体的にスカって聞こえるので、アルペジエーターをうまく活用して
   表情を（ツェッペリンのアレンジはそこが上手くできてました）」「ベースを連打だけではなくフレージングを」. Every section:
     P1 the tune, a colour per note (play tim), runs across its rests
     P2 a written-out arpeggio over a two-octave voicing in sixteenths, louder on the beat and over an 8-bar arc; where the
        tune rests or holds it drops the arpeggio for an answering line (accomp)
     V1 the two-octave fast-arpeggio chords (2 frames a tone, up and back down) in a rhythm: stabs (A), held (B), pumping (A')
     V2 the tune's echo (A), a counter-melody that moves where the tune rests and holds where it is busy (B, A')
     S  the saw bass as a line: chord tones, octave leaps, passing and approach notes, two-bar phrases
     T  the triangle holding the roots under it, with the triangle kick under the bass drum
   o = { t16, sc, secs: ['L' | { kind, mel, chart, kicks? }], accBase, wideBase, sawBase, bassBase, ctr: { lo, hi },
         acc / wide / saw / tri: per-kind pattern overrides, legatoB, echo } */
function band(o) {
  const t16 = o.t16, whole = 16 * t16, out = { P1: '', P2: '', V1: '', V2: '', S: '', T: '' };
  const ACC = { A: ['0123454321012345', '0213243502132435'], B: ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], A2: ['0123454321012345', '5432101234543210', '0123432101234543', '5432123454321012'] };
  const WIDEP = { A: ['F..F..F.F..F..F.', 'F..F..F.F..F.F.F'], B: ['F-------F-------', 'F-------F---F---'], A2: ['F-F-F-F-F-F-F-F-', 'F-F-F-F-F-F-F---'] };
  const SAW = { A: ['1--1--5-8--5--3-', '1--1--5-8-7-5-s-'], B: ['1---5---8---5-3-', '1---8---5---3-a-'], A2: ['1-8-1-5-8-5-3-5-', '1-8-1-5-8-5-3-a-'] };
  const TRI = { A: ['1-------1-------'], B: ['1---------------'], A2: ['1-------1---1---'] };
  for (const s of o.secs) {
    if (s === 'L') { for (const k in out) out[k] += ' L'; continue; }
    const len = bars(s.chart).length * whole, steps = len / t16, kind = s.kind, plain = strip(s.mel);
    const p1 = play(s.mel, { t16, sc: o.sc, chart: s.chart, orn: kind === 'A2' ? 2 : 1, legato: kind === 'B' && !!o.legatoB, tim: true, fill: true });
    out.P1 += ' ' + p1;
    const mask = leadMask(plain, t16, steps), leadP = [];
    for (const e of Chip_.compileLine(plain, { t16, macros: {}, instIdx: () => 0 }).ev) for (let k = Math.round(e.t / t16); k < Math.round((e.t + e.d) / t16) && k < steps; k++) leadP[k] = e.p;
    const pk = (m, d) => ((m || {})[kind]) || d[kind];
    out.P2 += ' ' + (o.p2 ? o.p2(s) : accomp(s.chart, pk(o.acc, ACC), { base: o.accBase, vol: kind === 'B' ? 7 : 8, mask, leadP, scale: o.sc, inst: 'acc', ansInst: 'ans' }));
    out.V1 += ` v${kind === 'B' ? 9 : 10} ` + arps(s.chart, pk(o.wide, WIDEP), o.wideBase, kind === 'A2' ? 'rw' : 'rs');
    out.V2 += ' ' + (kind === 'A' ? echoOf(p1, t16, o.echo || 3 * t16, 5, len, 'rEcho') : '@rCtr ' + counter(s.chart, mask, 0, Object.assign({ v: 11, leadP, scale: o.sc, motion: kind === 'B' ? 0.7 : 0.85 }, o.ctr || {})));
    const saw = pk(o.saw, SAW), tri = pk(o.tri, TRI);
    out.S += ' @rSawG v13 ' + walk(s.chart, saw, o.sawBase, o.sc, leadP);
    const bass = '@rBass ' + walk(s.chart, tri, o.bassBase, o.sc);
    out.T += ' ' + (s.kicks && s.kicks.length ? kickBass(bass, t16, s.kicks) : bass);
  }
  return out;
}
function counter(chart, mask, off, o) {
  const TL = timeline(chart), n = TL.length, lo = o.lo || 55, hi = o.hi || 72, v = o.v || 11, LP = o.leadP || [];
  const tonesOf = (ch, which) => { const r = ch.pc, out = []; for (const iv of which.map(w => ch.iv[w]).filter(x => x != null)) for (let p = lo; p <= hi; p++) if (((p - r - iv) % 12 + 12) % 12 === 0) out.push(p); return out; };
  const byNear = (arr, x) => [...arr].sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
  // never a half step (or major seventh) against the lead while both sound
  const clear = (p, st, len) => { for (let k = 0; k < len; k++) { const q = LP[off + st + k]; if (q != null) { const iv = ((q - p) % 12 + 12) % 12; if (iv === 1 || iv === 11) return false; } } return true; };
  const pick = (cands, st, len) => cands.find(p => clear(p, st, len));
  let prev = Math.round((lo + hi) / 2), out = '', inst = '', run = 0, lastP = null;
  const put = (ins, p, len, vv) => {
    if (p === lastP && len < 8 && run + len <= 16) { out += ' ^' + lenTok(len).replace(/ \^/g, ' ^').replace(/\^\^/g, '^'); run += len; prev = p; return; }
    if (ins !== inst) { out += ' @' + ins; inst = ins; } out += ` v${Math.max(1, Math.min(15, vv))} =${p} ${lenTok(len)}`; prev = p; lastP = p; run = len; };
  const rest = len => { out += ' r' + lenTok(len).replace(/ \^/g, ' r').replace(/\^/g, ''); lastP = null; };
  const SC = o.scale, inSc = p => !SC || SC.includes(((p % 12) + 12) % 12);
  const rubs = (ch, q) => !ch.iv.some(x => (ch.pc + x - q) % 12 === 0) && ch.iv.some(x => (ch.pc + x + 1 - q) % 12 === 0);
  const leanTo = (ch, goal, dir) => { let p = goal - dir; if (rubs(ch, p)) while (!inSc(p)) p -= dir; return p; };   // the half step, or the scale tone where the half step rubs
  for (let s0 = 0; s0 < n; s0 += 8) {
    const ch = TL[s0], nx = TL[Math.min(n - 1, s0 + 8)], bar = Math.floor(s0 / 16), half = (s0 % 16) / 8;
    let busy = 0; for (let k = 0; k < 8; k++) if (mask[off + s0 + k] === 2) busy++;
    const guides = tonesOf(ch, [1, 3]).length ? tonesOf(ch, [1, 3]) : tonesOf(ch, [1, 2]), all = tonesOf(ch, [0, 1, 2, 3]);
    const vb = v + arc8[bar % 8] - 1;
    const move = busy < 3 && (o.motion == null || ((bar * 2 + half) * 0.618) % 1 < o.motion);
    if (!move) { const g = pick(byNear(guides, prev).concat(byNear(all, prev)), s0, 8); if (g == null) rest(8); else put('rCtr', g, 8, vb); continue; }
    // the figure: a chord tone, two more stepping toward the goal, then the lean into it
    const g = pick(byNear(guides, prev).concat(byNear(all, prev)), s0, 2) ?? byNear(all, prev)[0];
    const goals = tonesOf(nx, [1, 3]).length ? tonesOf(nx, [1, 3]) : tonesOf(nx, [0, 1]);
    const goal = byNear(goals, g + (g > (lo + hi) / 2 ? -3 : 3))[0], dir = goal >= g ? 1 : -1, ct = all.sort((a, b) => a - b);
    const path = [g]; for (let k = 0; k < 2; k++) { const last = path[path.length - 1], nxp = dir > 0 ? ct.find(p => p > last) : [...ct].reverse().find(p => p < last); path.push(nxp == null ? last : nxp); }
    const shape = (bar + half) % 3;   // three rhythms so the figures do not tick like a clock
    const lens = shape === 0 ? [2, 2, 2, 2] : shape === 1 ? [3, 1, 2, 2] : [4, 2, 2], notes = shape === 2 ? [path[0], path[2]] : [path[0], path[1], path[2]];
    const leanSt = s0 + 6, lean0 = nx === ch ? path[2] : leanTo(ch, goal, dir > 0 ? 1 : -1);
    const lean = clear(lean0, leanSt, 2) ? lean0 : pick(byNear(ct, lean0), leanSt, 2);
    let st = 0;
    notes.forEach((p, i) => { const L = lens[i], q = clear(p, s0 + st, L) ? p : pick(byNear(ct, p), s0 + st, L); if (q == null) rest(L); else put(i === 0 || L >= 2 && i !== 1 ? 'rCtr' : 'rCtrS', q, L, vb + (i === 0 ? 1 : 0)); st += L; });
    if (lean == null) rest(2); else put('rCtr', lean, 2, vb);
  }
  return out;
}


const BB_S = [10, 0, 2, 3, 5, 7, 9], D_MIX = [2, 4, 6, 7, 9, 11, 0], G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3];
const A_MIN = [9, 11, 0, 2, 4, 5, 7, 8], D_MIN = [2, 4, 5, 7, 9, 10, 0, 1], F_MIN = [5, 7, 8, 10, 0, 1, 3, 4], C_MIN = [0, 2, 3, 5, 7, 8, 10, 11];
const strip = s => s.replace(/[!%?*"\/]/g, '');
const hornsOn = (mel, chart, t16, sc, v) => play(`@rHorn v${v} ` + harm(strip(mel), chart, t16), { t16, sc, orn: 0, dyn: 1 });
// a section's drums: kit() of its bars, and where its kicks fall
const kits = secs => { const o = { N: '', D: '', kicks: [] }; let t0 = 0; for (const sc of secs) { if (sc === 'L') { o.N += ' L'; o.D += ' L'; continue; } const [bs, t16] = sc; const k = kit(bs, t16); o.N += ' ' + k.N; o.D += ' ' + k.D; o.kicks.push(...k.kicks.map(t => t + t0)); t0 += bs.length * 16 * t16; } return o; };
const kicksIn = (k, from, to) => k.kicks.filter(t => t >= from && t < to).map(t => t - from);
const BARS = (n, t16) => n * 16 * t16;
// 8 bars of a groove: g on every bar, with a crash on the first (c1), a fill on the 4th (f4) and the 8th (f8)
const eight = (c1, g, f4, g2, f8) => [DR(c1), DR(g), DR(g), DR(f4), DR(g2 || g), DR(g2 || g), DR(g2 || g), DR(f8)];

/* ---- the theme (B♭ major): a fifth up, a step past it and home — heard in the title, the story, the name entry, the
   clear and the all clear ---- */

/* TITLE — "Into the Green" (B♭ major, 150 bpm). A fanfare over the flat-six and flat-seven, then the theme with the
   horns under it, a broad second strain that turns through G♭ and A♭, and the theme again with everyone in: the horns
   answer the trumpet, the strings run up into it and drive in eighths, the bass walks with a kick under it.
   intro 4 · A 8 · B 8 · A' 8 → A */
const TI_I = 'Bb Gb Ab Bb', TI_A = 'Bb Eb F C Bb Eb F Bb', TI_B = 'Gm Eb Bb F Gb Ab Bb F';
const tiI = 'v14 @rTptS o4 f12 f12 f12 @rTpt !b-4 r8 @rTptS b-8 @rTpt o5 d4 | o5 "d-2 c4 o4 b-4 | @rTptS o4 a-12 b-12 o5 c12 @rTpt !e-4 r8 @rTptS c8 @rTpt o4 a-4 | o4 b-2. r4';
const tiA0 = 'v14 @rTpt o4 f4. b-8 !b-4 o5 c8 d8 | o5 e-4. d8 c4 o4 b-4 | o5 c4. o4 b-8 a4 f4 | o4 g2. r4 |' +
  'o4 f4. b-8 b-4 o5 d8 f8 | o5 g4. f8 e-4 d4 | o5 c4 o4 a8 b-8 o5 c4 o4 a4 |';
const tiA = tiA0 + ' o4 b-2 r4 @rTptS o5 c8 c+8', tiA2 = tiA0 + ' o4 b-2. r4';
const tiB = 'v14 @rTpt o5 d2 o4 b-4 o5 d4 | o5 *e-2. g4 | o5 f2 d4 o4 b-4 | o5 c2. r4 |' +
  '@rRip o5 d-2 @rTpt o4 b-4 g-4 | o5 e-2 c4 o4 a-4 | o4 b-4 o5 c4 d4 e-4 | o5 !f2 @rTptS f12 f12 f12 @rTpt f4';
const tiK = kits([[[DR('k:f............... c:f............... T:........b.c.....'), DR('T:e.......c...d...'), DR('T:d.....bbcd..'), DR('s:56789abcdeeef... c:..............f. k:..............f.')], 6], 'L',
  [eight('k:d.......a....... s:..4.c.45..4.c.46 c:f...............', 'k:d.......a....... s:..4.c.45..4.c.46', 'k:d.......a....... s:..4.c.45..8.abde', null, 'k:d.......d....... s:..4.c...9abcdeff'), 6],
  [eight('k:d.......9....... s:........c....... c:f...............', 'k:d.......9....... s:........c....... h:7454745474547454', 'k:d.......9....... s:........c...a.b. h:745474547454....', null, 'k:d............... s:....c........... u:........c.b..... t:............c.b.'), 6],
  [eight('k:d.....8.a....... s:..5.c.56..5.c.57 c:f............... m:4343434343434343', 'k:d.....8.a....... s:..5.c.56..5.c.57 m:4343434343434343', 'k:d.....8.a....... s:..5.c.56..9.bcde m:4343434343434343', null, 'k:d.......d....... s:..5.c...9abcdeff c:..............f.'), 6]]);
const tiRun = runInto(70, BB_S, 6, 24).map(n => Object.assign(n, { t: n.t + BARS(8, 6) - 24 }));
const [tiI1, tiI2] = strings(TI_I, 6, 55, 72), [tiA1, tiA2v] = strings(TI_A, 6, 55, 72), [tiB1, tiB2] = strings(TI_B, 6, 55, 72);
const tiB_ = band({ t16: 6, sc: BB_S, accBase: 50, wideBase: 53, sawBase: 46, bassBase: 34,
  secs: ['L', { kind: 'A', mel: tiA, chart: TI_A, kicks: kicksIn(tiK, BARS(4, 6), BARS(12, 6)) }, { kind: 'B', mel: tiB, chart: TI_B, kicks: kicksIn(tiK, BARS(12, 6), BARS(20, 6)) },
    { kind: 'A2', mel: tiA2, chart: TI_A, kicks: kicksIn(tiK, BARS(20, 6), BARS(28, 6)) }] });
const title = {
  t16: 6,
  P1: play(tiI, { t16: 6, chart: TI_I, sc: BB_S, orn: 0, tim: true, fill: true }) + tiB_.P1,
  P2: accomp(TI_I, ['0.....0.0.0.0...', '0.....0.0.0.0...', '0.....3.2.1.0...', '0123454321012345'], { base: 50, vol: 8, scale: BB_S, inst: 'acc' }) + tiB_.P2,
  V1: ' v11 ' + arps(TI_I, '1.....1.1.1.1...', 53, 'rs') + tiB_.V1,
  V2: mml(broken(TI_I, 6, 62, 74, '0121012101210121', 7), BARS(4, 6), 96) + tiB_.V2,
  S: '@rBoneX v12 ' + gen(TI_I, '1.......1...1...', 46) + tiB_.S,
  T: '@tbass q4 ' + gen(TI_I, '1.......1...1...', 34) + tiB_.T,
  N: tiK.N, D: tiK.D,
};

/* STAGE START — the call to the oars: a tongued triplet run and a rip to the top (B♭, 2 bars) */
const ST_C = 'Bb Bb';
const stMel = 'v14 @rTptS o4 f24 f24 f24 !b-8 o5 d8 @rTpt !f4. @rTptS o4 b-12 o5 d12 f12 | @rRip o5 "b-2 r2';
const [stV1, stV2] = strings(ST_C, 6, 58, 74);
const start = {
  t16: 6, loop: false,
  P1: play(stMel, { t16: 6, chart: ST_C, sc: BB_S, orn: 0 }),
  P2: play('@rHornS v11 ' + harm(strip(stMel), ST_C, 6), { t16: 6, sc: BB_S, orn: 0 }),
  V1: ' v11 ' + arps(ST_C, '1.1.1...1.......', 53, 'rs'), V2: mml(broken(ST_C, 6, 58, 82, '0123456765432100', 7), BARS(2, 6), 96),
  S: '@rBoneX v12 o3 d4 r8 d8 e-4 f4 | @rBone v11 o3 d2 r2',
  T: '@rTimp o2 b-4 r8 b-8 o3 e-4 f4 | o2 b-4 r2.',
  drums: 'v7 S24 v9 s24 v11 s24 v15 S8 S8 c4. v10 S12 v12 S12 v15 S12 | c4 T4 r2',
};

/* STAGE 1 — "Emerald Run" (D mixolydian, 150 bpm). Off into the green: a dotted, striding trumpet over the C-natural of
   the mixolydian (I–♭VII–IV), log drums and a shaker under the band; the second strain opens out in B minor; then the
   tune again with the strings chugging, the horns answering and a bass drum in the logs.  intro 2 · A 8 · B 8 · A' 8 */
const E1_I = 'D C', E1_A = 'D C G D D C G A', E1_B = 'Bm G D A Bm G Em A';
const e1A0 = 'v14 @rTpt o5 a8. a16 o6 !d4 o5 b8. a16 f+4 | o5 g8. g16 o6 !c4 o5 b8. g16 e4 | o5 d8. e16 g8. a16 b4 a8 g8 | o5 a2. r4 |' +
  'o5 a8. a16 o6 !d4 f+8. e16 d4 | o6 e8. d16 c4 o5 g8. e16 g4 | o5 b8. a16 g8. b16 o6 d4 c8 o5 b8 |';
const e1A = e1A0 + ' o5 a2 r8 @rTptS a8 b8 o6 c+8', e1A2 = e1A0 + ' o5 a2. r4';
const e1B = 'v14 @rTpt o6 d4. c+8 o5 b4 f+4 | o5 g4. a8 b4 o6 d4 | o6 f+4. e8 d4 o5 a4 | o5 *e2. r4 |' +
  'o6 d4. c+8 o5 b4 o6 d4 | o6 %g4. f+8 e4 d4 | o5 e4 g4 b4 a8 g8 | o5 a2 r8 @rTptS a8 b8 o6 c+8';
const E1G = 'T:c.......b....... u:..98........a... t:....a.....98.... s:......b.......c. m:6.36.36.6.36.36.';
const E1K = 'k:c.....9.c....... u:..98........a... t:..........98.... s:....c.......c... m:6363636363636363';
const e1K = kits([[[DR(E1G), DR('T:c.......b....... u:..98............ t:....a........... s:......b.....bcde m:6.36.36.6.......')], 6], 'L',
  [eight(E1G + ' c:f...............', E1G, 'T:c.......b....... u:..98........a... t:....a.....98.... s:......b.....bcd. m:6.36.36.6.36....', null, 'T:c.......b....... u:........cbca.... t:............cbca s:......b......... m:6.36.36.........'), 6],
  [eight('T:c.......c....... s:....b.......b... t:..........8..... m:6.36.36.6.36.36. c:f...............', 'T:c.......c....... s:....b.......b... t:..........8..... m:6.36.36.6.36.36.', 'T:c.......c....... s:....b.......b.cd t:..........8..... m:6.36.36.6.36.36.', null, 'T:c.c.c.c......... s:........9abcde.f c:...............f'), 6],
  [eight(E1K.replace('m:', 'c:f............... m:'), E1K, E1K.replace('s:....c.......c...', 's:....c.......cdef'), null, 'k:c.......c....... u:....cbca........ t:........cbca.... s:............dfff'), 6]]);
const e1Run = runInto(74, D_MIX, 8, 24).map(n => Object.assign(n, { t: n.t + BARS(8, 6) - 24 }));
const [e1C1, e1C2] = chug(E1_I, 6, 57, 74, 'x-.x-.x-x-.x-.x-'), [e1D1, e1D2] = chug(E1_A, 6, 57, 74, 'x-.x-.x-x-.x-.x-');
const e1B_ = band({ t16: 6, sc: D_MIX, accBase: 50, wideBase: 55, sawBase: 50, bassBase: 38,
  saw: { A: ['1--1--5-8--5--3-', '1--1--5-8-5-3-s-'] },
  secs: ['L', { kind: 'A', mel: e1A, chart: E1_A }, { kind: 'B', mel: e1B, chart: E1_B }, { kind: 'A2', mel: e1A2, chart: E1_A, kicks: kicksIn(e1K, BARS(18, 6), BARS(26, 6)) }] });
const st1 = {
  t16: 6,
  P1: rest(2) + e1B_.P1,
  P2: rest(2) + e1B_.P2,
  V1: ' v11 ' + arps(E1_I, '1..1..1.1..1..1.', 52, 'rs') + e1B_.V1,
  V2: '@rSpic v8 ' + e1C1 + e1B_.V2,
  S: '@rBone v9 ' + gen(E1_I, '1-------1-------', 50) + e1B_.S,
  T: '@rBass q5 ' + gen(E1_I, '1.....5.1.....5.', 38) + e1B_.T,
  N: e1K.N, D: e1K.D,
};

/* STAGE 2 — "Croc Bayou" (G minor, 112 bpm). On tiptoe through the reeds: a walking bass that creeps up by half steps,
   a tongued trumpet with a chromatic lean, rimshots; the second strain holds its breath over tremolo strings; then the
   creep again with the strings ticking in sixteenths and the horns answering.  A 8 · B 8 · A' 8 */
const C2_A = 'Gm Gm Cm D7 Gm Gm Eb D7', C2_B = 'Eb Eb Cm Cm Gm Gm D7 D7';
const c2A = 'v14 @rTptS o4 !g8 r8 b-8 r8 a8 r8 b-8 o5 d8 | o5 %c+8 d8 r4 o4 b-8 a8 g4 | o5 !e-8 r8 g8 r8 f+8 r8 g8 o6 c8 | o5 b-8 a8 r4 f+4 r4 |' +
  'o4 !g8 r8 b-8 r8 o5 d8 r8 e-8 d8 | @rTpt o5 g4. f8 e-8 d8 c+8 d8 | @rTptS o5 !e-8 r8 g8 r8 @rTpt b-4 g4 | o5 a4 f+4 d4 r4';
const c2B = 'v13 @rTptL o5 b-2. a-8 g8 | o5 g2 e-2 | o5 c2. d8 e-8 | o5 /g2 r2 | o5 d2. c8 o4 b-8 | o5 g2 f4 d4 | o5 *f+2. e8 f+8 | o5 a2 r2';
const C2G = 'k:c.......a.a..... x:....c.......c... h:..4...4...4...4.';
const C2T = 'T:c.......c....... x:......b.....a.a.';
const C2M = 'k:c.......a.a..... x:....c.......c... h:..4...4...4...4. m:.2.2.2.2.2.2.2.2';
const c2K = kits(['L', [eight(C2G, C2G, C2G, null, 'k:c............... x:....c.......c.b. h:..4...4......... T:........b.b.....'), 8],
  [eight(C2T + ' c:c...............', C2T, 'T:c.......c.c..... x:......b......... s:............c.d.', null, 'T:c.c.c.c......... s:........9abcd.e.'), 8],
  [eight(C2M + ' o:a...............', C2M, C2M, null, 'k:c............... x:....c.......c.b. T:........b.b..... s:............9.c.'), 8]]);
const c2Walk = 'o2 g4 a4 b-4 b4 | o3 d4 c4 o2 b-4 b4 | o3 c4 d4 e-4 e4 | o3 d4 c4 o2 b-4 a4 | o2 g4 a4 b-4 b4 | o2 g4 a4 b-4 o3 d4 | o3 e-4 d4 c4 o2 b-4 | o2 a4 f+4 d4 a4';
const c2B_ = band({ t16: 8, sc: G_MIN, accBase: 50, wideBase: 55, sawBase: 43, bassBase: 31, legatoB: true,
  saw: { A: ['1---3---5---a---', '8---7---5---a---'], B: ['1-------5---3---', '1-------8---a---'], A2: ['1-8-3-8-5-8-a-8-', '1-5-3-5-8-5-a-5-'] }, wide: { A: ['..F...F...F...F.', '..F...F...F.F.F.'] },
  secs: ['L', { kind: 'A', mel: c2A, chart: C2_A, kicks: kicksIn(c2K, 0, BARS(8, 8)) }, { kind: 'B', mel: c2B, chart: C2_B }, { kind: 'A2', mel: c2A, chart: C2_A, kicks: kicksIn(c2K, BARS(16, 8), BARS(24, 8)) }] });
const st2 = { t16: 8, P1: c2B_.P1, P2: c2B_.P2, V1: c2B_.V1, V2: c2B_.V2, S: c2B_.S, T: c2B_.T, N: c2K.N, D: c2K.D };

/* STAGE 3 — "Thunder Gorge" (E minor, 180 bpm). The chase down the canyon: the strings chug in eighths, the trumpet
   strides in long syncopated notes over the major V, a drum kit drives with the triangle kick under it; the second
   strain rides the bell; the last time round the hats run in sixteenths.  intro 2 · A 8 · B 8 · A' 8 */
const G3_I = 'Em Em', G3_A = 'Em Em C D Em Em C B', G3_B = 'Am Am Em Em C D B B';
const g3A = 'v14 @rTpt o5 !e4. b8 r8 b8 o6 e4 | o6 d4. o5 b8 g4 a4 | o5 g4. a8 g4 e4 | o5 f+2. r4 |' +
  'o5 !e4. b8 r8 b8 o6 e4 | @rRip o6 g4. @rTpt f+8 e4 d4 | o6 e4. d8 c4 o5 g4 | o5 f+2 d+4 o4 b4';
const g3B = 'v14 @rTpt o5 a2 o6 c4 e4 | o6 e4. d8 c4 o5 a4 | o5 g2 b4 o6 e4 | o5 *b2. r4 |' +
  'o6 c2 o5 g4 e4 | o5 f+4. g8 a4 d4 | o5 b2 a4 f+4 | o5 d+2 r8 @rTptS o4 b8 o5 c+8 d+8';
const G3G = 'k:c.....9.c....... s:....c..4....c... h:8.6.8.6.8.6.8.6.';
const G3H = 'k:c.....9.c.9..... s:....c..4....c..5 h:8486848684868486';
const g3K = kits([[[DR('T:c.....b.b....... s:..89c.....89c.b.'), DR('T:c.c.c.c......... s:........9abcd.e.')], 5], 'L',
  [eight(G3G + ' c:f...............', G3G, 'k:c.....9.c....... s:....c..4..9.cde. h:8.6.8.6.8.6.....', null, 'k:c............... s:....c........... u:........cbca.... t:............dcba'), 5],
  [eight('k:c.......c.9..... s:....c.......c... c:f...............', 'k:c.......c.9..... s:....c.......c... r:9.6.9.6.9.6.9.6.', 'k:c.......c.9..... s:....c.......c.de r:9.6.9.6.9.6.....', null, 'k:c.c.c.c......... s:........9abcdeff'), 5],
  [eight(G3H.replace('h:', 'c:f............... h:'), G3H, 'k:c.....9.c.9..... s:....c..4..9.cdef h:848684868486....', null, 'k:c.......c....... s:....c........... u:........cbca.... t:............dcba c:...............f'), 5]]);
const [g3I1, g3I2] = chug(G3_I, 5, 55, 71, 'x-x-x-x-x-x-x-x-'), [g3C1, g3C2] = chug(G3_A + ' ' + G3_B, 5, 55, 71, 'x-x-x-x-x-x-x-x-'), [g3D1, g3D2] = chug(G3_A, 5, 55, 71, 'x-xxx-xxx-xxx-xx');
const g3Bass = (ch, pat) => '@rBass q5 ' + gen(ch, pat, 28);
const g3B_ = band({ t16: 5, sc: E_MIN, accBase: 50, wideBase: 52, sawBase: 40, bassBase: 28,
  saw: { A: ['1-18-15-18-15-3a', '1-18-15-18-17-5s'], B: ['1-5-8-5-1-5-8-5-', '3-5-8-5-1-5-8-a-'], A2: ['1-18-15-18-17-5a', '1-18-15-18-15-3s'] },
  secs: ['L', { kind: 'A', mel: g3A, chart: G3_A, kicks: kicksIn(g3K, BARS(2, 5), BARS(10, 5)) }, { kind: 'B', mel: g3B, chart: G3_B, kicks: kicksIn(g3K, BARS(10, 5), BARS(18, 5)) }, { kind: 'A2', mel: g3A, chart: G3_A, kicks: kicksIn(g3K, BARS(18, 5), BARS(26, 5)) }] });
const st3 = {
  t16: 5,
  P1: rest(2) + g3B_.P1, P2: rest(2) + g3B_.P2,
  V1: ' v11 ' + arps(G3_I, '1.1.1.1.1.1.1.1.', 50, 'rs') + g3B_.V1,
  V2: '@rSpic v8 ' + g3I1 + g3B_.V2,
  S: '@rBone v10 ' + gen(G3_I, '1-------1---5---', 40) + g3B_.S,
  T: g3Bass(G3_I, '1.1.1.1.1.1.5.8.') + g3B_.T,
  N: g3K.N, D: g3K.D,
};

/* STAGE 4 — "Darkwater Cave" (C minor, 100 bpm). A horn call that climbs by fourths into the dark, the strings
   trembling low, a heartbeat on the timpani, water dripping on the ride bell; the middle drifts through A♭ and D♭ (the
   Neapolitan); the last time the call comes back off the cave walls (an echo a dotted eighth behind).  A 8 · B 8 · A' 8 */
const K4_A = 'Cm Db Cm Db Cm Ab Fm G', K4_B = 'Ab Ab Fm Fm Db Db G G';
const k4A = 'v11 @rTptL o4 g4. o5 c8 c2 | o5 d-4. c8 o4 a-2 | o4 g4. o5 c8 e-2 | o5 f2 e-4 d-4 | o5 c1 | o5 e-2. c4 | o5 a-2 f4 c4 | o4 b1';
const k4B = 'v12 @rTptL o5 c4. e-8 a-2 | o5 e-2. c4 | o5 f4. a-8 o6 c2 | o5 a-2. f4 | o5 f4. a-8 o6 d-2 | o6 c2. o5 a-4 | o5 g4. b8 o6 d2 | o5 "b2 a-4 g4';
const K4G = ['x:......9......... t:..............7. r:....3.......3...', 'x:......9......... u:..........7..... T:............a... r:..3.......3.....'];
const k4K = kits(['L', [[0, 1, 0, 1, 0, 1, 0, 1].map(i => DR(K4G[i])), 9],
  [[DR('T:c.......9....... x:......9......... t:............8...'), DR('T:c.......9....... x:......9......... u:..........8..... t:............8...'), DR('T:c.......9....... x:......9......... t:............8...'), DR('T:c.......9....... x:......9......... u:..........8...7. t:............8...'),
    DR('T:c.......9....... x:......9......... t:............8...'), DR('T:c.......9....... x:......9......... u:..........8...7. t:............8...'), DR('T:c.......9....... x:......9......... t:............8...'), DR('T:c.c.c.c......... z:........c....... c:............f...')], 9],
  [[0, 1, 0, 1, 0, 1, 0, 1].map(i => DR(K4G[i] + ' m:2.2.2.2.2.2.2.2.')), 9]]);
const [k4V1, k4V2] = strings(K4_A + ' ' + K4_B, 9, 48, 65), [k4W1, k4W2] = strings(K4_A, 9, 48, 65);
const k4A2 = play(k4A, { t16: 9, chart: K4_A, sc: C_MIN, orn: 2, legato: true });
const k4B_ = band({ t16: 9, sc: C_MIN, accBase: 48, wideBase: 52, sawBase: 36, bassBase: 36, legatoB: true, echo: 27,
  saw: { A: ['1-------5---8---', '1-------5-----a-'], B: ['1-----5-8-------', '3-------5-----s-'], A2: ['1---5---8---5---', '1---5---8---7-a-'] }, wide: { A: ['F-------F-------'], A2: ['F---F---F---F---'] },
  secs: ['L', { kind: 'A', mel: k4A, chart: K4_A }, { kind: 'B', mel: k4B, chart: K4_B }, { kind: 'A2', mel: k4A, chart: K4_A }] });
const st4 = {
  t16: 9,
  P1: k4B_.P1, P2: 'L ' + echoOf(play(k4A, { t16: 9, sc: C_MIN, chart: K4_A, orn: 1, legato: true, tim: true, fill: true }), 9, 27, 5, BARS(8, 9)) + ' ' + hornsOn(k4B, K4_B, 9, C_MIN, 8) + ' ' + echoOf(play(k4A, { t16: 9, sc: C_MIN, chart: K4_A, orn: 2, legato: true, tim: true, fill: true }), 9, 27, 5, BARS(8, 9)),
  V1: k4B_.V1, V2: k4B_.V2, S: k4B_.S,
  T: k4B_.T,
  N: k4K.N, D: k4K.D,
};

/* STAGE 5 — "Maelstrom" (A minor, 12/8). The storm at the river's mouth in a rolling compound time: the strings swirl
   in triplets round and round, the trumpet sings a long-short line, the Neapolitan B♭ darkens the sky; the last time
   the horns answer in triplets and a shaker hisses through every beat.  A 8 · B 8 · A' 8 */
const M5_A = 'Am F Am F Dm Bb E E', M5_B = 'F G Am Am Dm E Am E';
const m5A = 'v14 @rTpt o5 !e6 a12 a4 g6 e12 c4 | o5 f6 a12 o6 c4 o5 a6 f12 c4 | o5 e6 a12 o6 !c4 e6 d12 c4 | o6 c2. r4 |' +
  'o5 d6 f12 a4 o6 d6 c12 o5 a4 | o5 b-6 o6 d12 f4 d6 c12 o5 b-4 | o5 *g+2. b4 | o5 b6 a12 g+4 e2';
const m5B = 'v14 @rRip o6 c2 @rTpt o5 a4 f4 | o5 g6 b12 o6 d4 o5 b2 | o6 c6 o5 b12 a4 e2 | o5 a2. r4 |' +
  'o5 f6 a12 o6 d4 f4 e4 | o6 "e2. d4 | o6 c4 o5 b4 a4 e4 | o5 g+2. e4';
const M5U = 'K:c.....b.a... s:...c.....c.. h:.75.75.7..75', M5S = M5U + ' m:.43.43.43.43';
const M5F1 = 'K:c........... h:.75.75...... s:...c.....abc T:......bbc...', M5F2 = 'T:cbcbcb...... s:......9abcd. c:...........f';
const m5half = (u, f) => [DR(u.replace('K:', 'c:f........... K:')), DR(u), DR(u), DR(f)];
const m5K = kits(['L', [m5half(M5U, M5F1).concat(m5half(M5U, M5F2)), 6], [m5half(M5U, M5F1).concat(m5half(M5U, M5F2)), 6], [m5half(M5S, M5F1).concat(m5half(M5S, M5F2)), 6]]);
const M5 = M5_A + ' ' + M5_B;
const m5B_ = band({ t16: 6, sc: A_MIN, accBase: 50, wideBase: 52, sawBase: 45, bassBase: 33,
  saw: { A: ['1---5---8---5---', '1---5---8---3-a-'], B: ['1---5---8---5---', '3---5---1-----a-'], A2: ['1---8---5---8---', '1---5---8---7-a-'] },
  wide: { A: ['F-------F-------'], B: ['F-------F-------'], A2: ['F---F---F---F---'] }, p2: s => '@acc v8 ' + swirl(s.chart, 6, 62, 76, A_MIN),
  secs: ['L', { kind: 'A', mel: m5A, chart: M5_A, kicks: kicksIn(m5K, 0, BARS(8, 6)) }, { kind: 'B', mel: m5B, chart: M5_B, kicks: kicksIn(m5K, BARS(8, 6), BARS(16, 6)) }, { kind: 'A2', mel: m5A, chart: M5_A, kicks: kicksIn(m5K, BARS(16, 6), BARS(24, 6)) }] });
const st5 = { t16: 6, P1: m5B_.P1, P2: m5B_.P2, V1: m5B_.V1, V2: m5B_.V2, S: m5B_.S, T: m5B_.T, N: m5K.N, D: m5K.D };

/* BOSS — "King Snapper" (D minor, 180 bpm). The low brass grinds an ostinato, the timpani answer, the trumpet fights
   its way up; the second strain turns to B♭ and C (♭VI, ♭VII) for the counterattack; the last time the bass drum
   doubles and the hats run.  A 8 · B 8 · A' 8 */
const BS_A = 'Dm Dm Bb A Dm Dm Gm A', BS_B = 'Bb C Dm Dm Gm A Dm A';
const bsA = 'v14 @rTpt o5 !d4 r8 d8 f4 a4 | o5 g4. f8 e8 f8 d4 | o5 !f4 r8 f8 b-4 o6 d4 | @rRip o6 "c+2. r4 |' +
  '@rTpt o6 !d4 r8 d8 c4 o5 a4 | o5 b-4. a8 g8 a8 f4 | o5 g4 b-4 o6 d4 o5 b-4 | o5 a2 e4 c+4';
const bsB = 'v14 @rTpt o6 d2 o5 b-4 f4 | o6 e2 c4 o5 g4 | o6 f2 d4 o5 a4 | o6 d2. r4 | o6 d4. c8 o5 b-4 g4 | o5 a4. b-8 a4 e4 | o5 f4 a4 o6 d4 f4 | o6 *e2 c+4 o5 a4';
const BSG = 'K:f.......c.b..... B:....f.......f... T:..............c. h:8.5.8.5.8.5.8.5.';
const BSF = 'K:f.......c....... T:..c...c...c..... B:....f.......dcf.';
const BSH = 'K:f.....c.c.b..... B:....f.......f... T:..............c. h:8585858585858585';
const bsK = kits(['L', [eight(BSG + ' c:f...............', BSG, BSF, null, BSF), 5], [eight(BSG + ' c:f...............', BSG, BSF, null, 'K:f.......c....... B:....f...dcbcdeff'), 5],
  [eight(BSH.replace('h:', 'c:f............... h:'), BSH, BSF, null, 'K:f.......c....... u:....cbca........ t:........cbca.... B:............ff.f c:...............f'), 5]]);
const bsBass = ch => '@rBass q4 ' + gen(ch, '1.1.1.1.1.1.1.1.', 26);
const bsB_ = band({ t16: 5, sc: D_MIN, accBase: 50, wideBase: 50, sawBase: 38, bassBase: 26,
  saw: { A: ['1-1-8-1-5-1-3-5-', '1-1-8-1-5-1-3-a-'], B: ['1---5-8-1---5-3-', '1---5-8-7-5-3-a-'], A2: ['1-8-1-5-8-5-3-5-', '1-8-1-5-8-7-5-a-'] },
  secs: ['L', { kind: 'A', mel: bsA, chart: BS_A, kicks: kicksIn(bsK, 0, BARS(8, 5)) }, { kind: 'B', mel: bsB, chart: BS_B, kicks: kicksIn(bsK, BARS(8, 5), BARS(16, 5)) }, { kind: 'A2', mel: bsA, chart: BS_A, kicks: kicksIn(bsK, BARS(16, 5), BARS(24, 5)) }] });
const boss = { t16: 5, P1: bsB_.P1, P2: bsB_.P2, V1: bsB_.V1, V2: bsB_.V2, S: bsB_.S, T: bsB_.T, N: bsK.N, D: bsK.D };

/* FINAL BOSS — "Whiskerjaw" (F minor, 180 bpm). The lord of the maelstrom: the major V and the G♭ of the Neapolitan
   pull the harmony round like the whirlpool, the strings tremble, the brass stabs; the last time the strings saw in
   sixteenths and the horns answer.  A 8 · B 8 · A' 8 */
const WJ_A = 'Fm Db Fm Db Bbm C Fm C', WJ_B = 'Db Eb Fm Fm Gb Gb C C';
const wjA = 'v14 @rTpt o5 !c4 r8 c8 f4 a-4 | o5 a-4. f8 d-2 | o5 !c4 r8 c8 f4 o6 c4 | @rRip o6 "d-2. r4 |' +
  '@rTpt o5 b-4. o6 c8 d-4 f4 | o6 e2 c4 o5 g4 | o5 a-4. g8 f4 c4 | o5 e2 g4 b-4';
const wjB = 'v14 @rTpt o5 f2 a-4 o6 d-4 | o6 e-2 o5 b-4 g4 | o6 c2. o5 a-4 | o5 f2. r4 | o6 d-2 o5 b-4 g-4 | o5 *b-2. d-4 | o5 c2 e4 g4 | o5 b-2 g4 e4';
const WJG = 'K:f.......cb...... B:....f.......f... h:..8...8...8..... T:..............c.';
const WJF = 'K:f.......c....... T:..c...c...c..... B:....f.......dcf.';
const WJH = 'K:f.....c.cb...... B:....f.......f... h:8585858585858585 T:..............c.';
const wjK = kits(['L', [eight(WJG + ' c:f...............', WJG, WJF, null, WJF), 5], [eight(WJG + ' c:f...............', WJG, WJF, null, 'K:f.......c....... B:....f...dcbcdeff'), 5],
  [eight(WJH.replace('h:', 'c:f............... h:'), WJH, WJF, null, 'K:f.......c....... u:....cbca........ t:........cbca.... B:............ff.f c:...............f'), 5]]);
const wjB_ = band({ t16: 5, sc: F_MIN, accBase: 50, wideBase: 53, sawBase: 41, bassBase: 29,
  saw: { A: ['1-1-8-1-5-1-8-5-', '1-1-8-1-5-1-8-a-'], B: ['1---5-8-1---5-3-', '1---5-8-7-5-3-a-'], A2: ['1-8-1-5-8-5-3-5-', '1-8-1-5-8-7-5-a-'] },
  secs: ['L', { kind: 'A', mel: wjA, chart: WJ_A, kicks: kicksIn(wjK, 0, BARS(8, 5)) }, { kind: 'B', mel: wjB, chart: WJ_B, kicks: kicksIn(wjK, BARS(8, 5), BARS(16, 5)) }, { kind: 'A2', mel: wjA, chart: WJ_A, kicks: kicksIn(wjK, BARS(16, 5), BARS(24, 5)) }] });
const boss2 = { t16: 5, P1: wjB_.P1, P2: wjB_.P2, V1: wjB_.V1, V2: wjB_.V2, S: wjB_.S, T: wjB_.T, N: wjK.N, D: wjK.D };

/* STORY — "The Legend of the Idol" (B♭ major, 100 bpm). The theme slowly on the trumpet, legato, as an old tale is
   told, over the strings and soft timpani; the horns echo it from far off. 8 bars */
const SY = 'Bb Gm Eb Bb Gb Eb F F';
const syP = 'v11 @rTptL o4 f4. b-8 b-4 o5 c8 d8 | o5 d2 o4 b-4 g4 | o5 e-4. d8 c4 o4 b-4 | o4 f2. r4 | o5 d-4. c8 o4 b-4 g-4 | o4 g2 b-4 o5 %e-4 | o5 c4. d8 c4 o4 a4 | o5 "c2. r4';
const syK = kits(['L', [rep(7, DR('T:a............... t:..............7.')).concat([DR('T:a.....889... t:.........8..')]), 9]]);
const syPlay = play(syP, { t16: 9, chart: SY, sc: BB_S, orn: 1, legato: true });
const story = {
  t16: 9,
  P1: 'L ' + syPlay,
  P2: 'L ' + echoOf(syPlay.replace(/@rTptL/g, '@rHorn'), 9, 36, 6, BARS(8, 9)),
  V1: 'L v8 ' + arps(SY, '1-------1-------', 50, 'rs'), V2: 'L ' + mml(broken(SY, 9, 50, 74, '0.2.4.6.5.4.2.1.', 5), BARS(8, 9), 144),
  S: 'L @rBone v6 ' + gen(SY, '1---------------', 46),
  T: 'L @tbass q8 ' + gen(SY, '1-------5-------', 34),
  N: syK.N, D: syK.D,
};

/* RIVER CLEAR — the theme's fanfare: a tongued triplet, the flat-six to the flat-seven, a rip to the top (B♭, 3 bars) */
const CL_C = 'Bb Gb|Ab Bb';
const clMel = 'v14 @rTptS o4 f12 b-12 o5 d12 @rTpt !f4 @rTptS d8. f16 @rTpt !b-4 | @rTptS o5 b-8 a-8 g-8 a-8 @rTpt b-4 o6 c4 | @rRip o6 "d2. r4';
const [clV1, clV2] = strings(CL_C, 6, 58, 74);
const clear = {
  t16: 6, loop: false,
  P1: play(clMel, { t16: 6, chart: CL_C, sc: BB_S, orn: 0 }),
  P2: play('@rHornS v11 ' + harm(strip(clMel), CL_C, 6), { t16: 6, sc: BB_S, orn: 0 }),
  V1: ' v11 ' + arps(CL_C, '1.1.1.1.1.1.1.1.', 53, 'rs'), V2: mml(broken(CL_C, 6, 58, 82, '0123456765432101', 7), BARS(3, 6), 96),
  S: '@rBoneX v12 ' + gen(CL_C, '1...1...1...1...', 46),
  T: '@rTimp o2 b-4 r4 o3 f4 r4 | o2 g-4 r4 a-4 r4 | [@rTimpR o2 b-32]16 @rTimp o2 b-4 r4',
  drums: 'v7 S24 v8 s24 v9 s24 v10 s24 v12 s24 v14 s24 v15 c4 r8 S16 S16 S4 | c4 r4 T4 T4 | v9 S32 v10 S32 v11 S32 v12 S32 v13 S32 v14 S32 v15 S32 S32 c2 r4',
};

/* MISS — the raft comes apart: the trumpet slips down by half steps and falls away (2 bars) */
const miss = {
  t16: 6, loop: false,
  P1: play('v13 @rTpt o5 e-4 d4 d-4 c4 | o4 /b-2 r2', { t16: 6, sc: BB_S, orn: 0 }),
  P2: play('@rHorn v9 o5 c4 o4 b4 b-4 a4 | o4 g2 r2', { t16: 6, sc: BB_S, orn: 0 }),
  S: '@rBone v9 o3 a-4 g4 g-4 f4 | o3 e-2 r2',
  T: '@rTimp o2 a-4 g4 g-4 f4 | o2 e-4 r2.',
  drums: 'r2 r4 v10 T8 t8 | v15 T4 r4 r2',
};

/* CONTINUE? — the strings tremble on A minor and its dark neighbour, the timpani count (A minor, 2 bars) */
const cont = {
  t16: 8,
  P1: 'L ' + play('@rHorn v9 o4 e2. f4 | o4 /e1', { t16: 8, sc: A_MIN, orn: 0 }),
  V1: 'L @rStrSw v8 o5 c1 | o4 b1',
  V2: 'L @rStr v7 o4 a1 | o4 g+1',
  T: 'L @rTimp o2 a4 a4 a4 a4 | o2 e4 e4 e4 e4',
  drums: 'L v12 x4 r4 v9 x4 r4 | v12 x4 r4 v9 x8 v11 x8 r4',
};

/* GAME OVER — a brass chorale in B♭ minor: the minor iv sinks to the tonic (2 bars) */
const GO_C = 'Ebm Bbm';
const goMel = 'v12 @rTptL o5 g-2 f4 e-4 | o5 d-1';
const [goV1, goV2] = strings(GO_C, 8, 53, 68);
const over = {
  t16: 8, loop: false,
  P1: play(goMel, { t16: 8, chart: GO_C, sc: [10, 0, 1, 3, 5, 6, 8], orn: 0, legato: true }),
  P2: play('@rHorn v9 ' + harm(strip(goMel), GO_C, 8), { t16: 8, sc: [10, 0, 1, 3, 5, 6, 8], orn: 0, legato: true }),
  V1: '@rStrP v8 ' + goV1, V2: '@rStrP v7 ' + goV2,
  S: '@rBone v9 o3 e-2 g-2 | o3 b-1',
  T: '@rTimp o2 e-4 r4 e-8 e-8 e-4 | [@rTimpR o2 b-32]16 r2',
  drums: 'v12 T4 r4 v9 T8 v11 T8 v13 T4 | Z2 v15 c2',
};

/* NAME ENTRY — the theme's second strain on the flute, legato, the strings held (B♭ major, 112 bpm, 8 bars) */
const EN = 'Gm Eb Bb F Gb Ab Bb F';
const enP = '@rFlute v10 o5 d2 o4 b-4 o5 d4 | o5 *e-2. g4 | o5 f2 d4 o4 b-4 | o5 c2. r4 | o5 d-2 o4 b-4 g-4 | o5 e-2 c4 o4 a-4 | o4 b-4 o5 c4 d4 e-4 | o5 f2. r4';
const enDr = kits(['L', [[0, 0, 0, 1, 0, 0, 0, 1].map(i => DR(['T:a............... x:........9.......', 'T:a.......8.8..... x:....6...9.......'][i])), 8]]);
const entry = {
  t16: 8,
  P1: 'L ' + play(enP, { t16: 8, chart: EN, sc: BB_S, orn: 1, legato: true }),
  P2: 'L ' + play('@rHorn v6 ' + harm(strip(enP), EN, 8), { t16: 8, sc: BB_S, orn: 0, legato: true }),
  V1: 'L v8 ' + arps(EN, '1-------1-------', 50, 'rs'), V2: 'L ' + mml(broken(EN, 8, 50, 74, '0.2.4.2.0.2.4.2.', 5), BARS(8, 8), 128),
  T: 'L @tbass q6 ' + gen(EN, '1.......5.......', 34),
  N: enDr.N, D: enDr.D,
};

/* ALL CLEAR — the theme with everyone, ending high on the trumpet with a shake over a held B♭ and a timpani roll (5 bars) */
const AC = 'Bb Eb F7 Bb Bb';
const acMel = 'v14 @rTpt o4 f4. b-8 !b-4 o5 c8 d8 | o5 e-4. d8 c4 o4 b-4 | o5 c4 o4 a8 b-8 o5 c4 !e-4 | @rRip o5 d1 | @rTpt o5 "f1';
const [acV1, acV2] = strings(AC, 6, 57, 74);
const allclear = {
  t16: 6, loop: false,
  P1: play(acMel, { t16: 6, chart: AC, sc: BB_S, orn: 1 }),
  P2: hornsOn(acMel, AC, 6, BB_S, 10),
  V1: ' v11 ' + arps('Bb Eb F7 Bb', '1.11.11.1.11.1.1', 52, 'rs') + ' v10 ' + arps('Bb', '1---------------', 52, 'rs'), V2: mml(broken(AC, 6, 57, 81, '0123456765432101', 7), BARS(5, 6), 96),
  S: '@rBone v10 ' + gen('Bb Eb F7 Bb', '1-------5-------', 46) + ' @rBoneF v10 o3 b-1',
  T: '@tbass q4 ' + gen('Bb Eb F7 Bb', '1...5...1...5...', 34) + ' [@rTimpR o2 b-32]30 @rTimp o2 b-16',
  drums: 'c4 v9 s8 v7 s16 s16 v13 T4 v7 s16 s16 v10 s8 | v15 k4 v9 s8 v7 s16 s16 v13 T4 v7 s16 s16 v10 s8 | v15 T4 v9 s8 v7 s16 s16 v15 k4 v10 s8 v15 S8 | c4 r4 T12 T12 T12 v9 S16 v11 s16 v13 s16 v15 s16 | c1',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  swing: { N: '@snoise v8 #2 7', A: '@sjump v7 =70 5', pri: 1 },
  paddle: { N: '@sthud v5 #7 5', pri: 0 },
  bump: { N: '@sthud #9 6', B: '@stone v8 =48 4', pri: 1 },
  scrape: { N: '@snoise v6 #8 8', pri: 0 },
  hop: { A: '@sjump =60 14', N: '@snoise v6 #3 6', pri: 1 },
  land: { N: '@snoise v9 #4 10', pri: 1 },
  wave: { N: '@snoise v7 #4 8', A: '@sjump v8 =67 8', pri: 0 },
  bigair: { A: '@swhoop =72 20 @scoin =84 3 =88 3 =91 12', N: '@snoise v6 #2 20', pri: 3 },
  drop: { B: '@sfall =79 22', N: '@snoise #3 22', pri: 2 },
  splash: { N: '@scrash v12 #4 24', pri: 3 },
  crack: { N: '@scrk #6 14', A: '@stone v11 =55 3 =50 3 =43 8', pri: 3 },
  die: { A: '@sdie =67 46', N: '@scrash #4 30', pri: 5 },
  bonk: { A: '@stone =74 3 =86 8', N: '@sthud #6 4', pri: 2 },
  barrel: { N: '@scrk #9 12', A: '@stone =62 3 =67 3 =74 8', pri: 2 },
  log: { A: '@stone v10 =60 3 =67 3 =72 8', N: '@sthud v7 #8 4', pri: 2 },
  gem: { A: '@scoin =84 3 =91 3 =96 12', pri: 2 },
  idol: { A: '@scoin =72 3 =76 3 =79 3 =84 3 =88 3 =91 3 =96 16', N: '@scrash v7 #2 20', pri: 4 },
  eyes: { A: '@sbeep v8 =91 3 r3 =91 3', pri: 2 },
  snap: { N: '@scrk v10 #5 8', A: '@stone v9 =43 6', pri: 2 },
  chomp: { N: '@scrk #4 10', A: '@stone =40 4 =36 6', pri: 3 },
  leap: { N: '@snoise v7 #3 8', A: '@sjump v8 =74 8', pri: 1 },
  nibble: { A: '@szap =84 8', N: '@sthud #7 4', pri: 2 },
  plop: { N: '@sthud v7 #5 6', A: '@stone v7 =60 2 =55 4', pri: 0 },
  throw: { N: '@snoise v6 #6 8', pri: 1 },
  bat: { A: '@stone v10 =79 2 =91 6', N: '@sthud #3 4', pri: 2 },
  thunk: { N: '@sthud #10 8', A: '@stone =48 6', pri: 2 },
  monkey: { A: '@sbird =84 16', pri: 2 },
  hiss: { N: '@snoise v7 #1 20', pri: 1 },
  hippo: { B: '@stan v12 =31 14', N: '@scrash v8 #6 14', pri: 2 },
  boing: { A: '@sspring =55 18', pri: 2 },
  crack2: { N: '@scrk v9 #3 10', pri: 1 },
  squawk: { A: '@sbird =88 12', pri: 1 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  coinin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  roar: { B: '@stan v13 =28 30', N: '@scrash v10 #7 30', pri: 4 },
  boom: { N: '@scrash #2 30', B: '@stan =26 20', pri: 4 },
  thunder: { N: '@scrash v9 #1 48', pri: 1 },
  bell: { A: '@scoin =88 6 =81 6 =88 6 =81 6 =88 20', B: '@stone v9 =52 12 =45 24', pri: 4 },   // a village's alarm bell: ding-dong
  hurry: { A: '@sbeep v10 =91 3 =96 5', pri: 1 },
  flood: { N: '@scrash v13 #1 70', B: '@stan v13 =26 50', pri: 5 },
  gulp: { B: '@sfall v12 =60 30', pri: 3 },
};
// coins climb a pentatonic as the run grows
const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
for (let i = 0; i < 10; i++) SFX['coin' + i] = { A: `@scoin =${81 + PENT[i]} 3 =${88 + PENT[i]} 8`, pri: 1 };
window.RapidMusic = { insts: I, songs: { title, start, st1, st2, st3, st4, st5, boss, boss2, story, clear, miss, cont, over, entry, allclear }, sfx: SFX };
})();
