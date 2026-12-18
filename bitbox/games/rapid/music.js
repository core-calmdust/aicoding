/* RAPID RAFTERS — music and sound effects (BITBOX chip: 2A03 + VRC6).
   The songs are an adventure serial's orchestra (2026-12-19, the score section below): P1 trumpet · P2 horns ·
   V1 / V2 strings · S low brass · T march bass or timpani · N/D field drums and timpani. The sound effects use the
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
   This score is an old adventure serial's orchestra, played on the same chip:
   - P1 the trumpet: a 25% → 50% pulse that blooms, a vibrato that comes in late on held notes, rips up into high notes.
   - P2 the horns: the tune in close harmony a third to a sixth below (always a tone of the chord), as a brass section.
   - V1 / V2 the strings: tremolo chords voiced in thirds and sixths and moved to the nearest tones (no arpeggios),
     or a spiccato chug / a triplet swirl where the music runs.
   - S the low brass (saw) swelling under the harmony; T a march bass, or the timpani on the triangle.
   - the drums: a field snare with rolls and drags, timpani on the toms, cymbals at the sections — no rock kit.
   Harmony: bold major keys with the flat sixth and seventh (I–♭VI–♭VII–I), the major II, chromatic mediants; minor
   keys with the Neapolitan and the major V. Fanfare triplets and dotted rhythms.
   ===================================================================================================== */
// the trumpet's vibrato: still for 12 frames, then ±3/16 of a semitone at 5 Hz
const VIB = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, -1, -1, -1, -1, -1, -1, 1, 1, 1];
ins('rTpt', Object.assign(sus([8, 11, 13, 14, 14, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10], [7, 5, 3, 1, 0]), { duty: [1, 2], pit: VIB, pitLoop: 12 }));
ins('rTptS', Object.assign(sus([12, 14, 13, 11, 10, 9, 8, 7, 6, 6, 5], [3, 1, 0]), { duty: [1, 2] }));                       // tongued: fanfares, fast notes
ins('rRip', Object.assign(sus([6, 9, 12, 14, 14, 13, 13, 12, 12, 12, 11, 11, 11, 10], [7, 5, 3, 1, 0]), { duty: [1, 2], pit: [-64, 8, 8, 8, 8, 8, 8, 8, 8].concat(VIB), pitLoop: 21 }));   // a rip up a fourth into the note
ins('rFall', Object.assign(sus([13, 14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6], [4, 2, 0]), { duty: [2], pit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -3], pitLoop: 10 }));   // the note sags away
ins('rHorn', Object.assign(sus([4, 7, 9, 10, 10, 10, 9, 9, 9, 9, 8], [5, 3, 1, 0]), { duty: [2] }));
ins('rHornS', Object.assign(sus([9, 10, 9, 8, 7, 6, 5, 4], [3, 1, 0]), { duty: [2] }));
ins('rFlute', Object.assign(sus([3, 6, 8, 9, 9, 9, 8, 8, 8, 8, 8], [4, 2, 1, 0]), { duty: [0, 1, 0], pit: VIB, pitLoop: 12 }));
ins('rStr', { vol: [2, 4, 6, 7, 8, 8, 5, 5, 4, 2, 1, 0], loop: 4, rel: 8, duty: [4] });   // VRC6 string tremolo
ins('rStrP', Object.assign(sus([2, 3, 4, 5, 6, 6, 6, 6, 6, 5], [3, 2, 1, 0]), { duty: [3] }));   // the strings held, no tremolo
ins('rSpic', { vol: [11, 9, 7, 5, 4, 3, 2, 1, 0], duty: [5] });   // spiccato: the strings' chug and swirl
ins('rBone', Object.assign(sus([5, 7, 9, 10, 11, 11, 11, 10, 10, 10, 10, 9], [6, 3, 1, 0])));   // saw: low brass that swells
ins('rBoneX', { vol: [14, 12, 10, 9, 8, 7, 6, 6, 5, 4, 3, 2, 1, 0] });                         // saw: a sforzando stab
ins('rTimp', { vol: [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0], pit: [20, -5, -5, -4, -3, -3] });   // triangle timpani: a thump that settles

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
const BB_S = [10, 0, 2, 3, 5, 7, 9], D_MIX = [2, 4, 6, 7, 9, 11, 0], G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3];
const A_MIN = [9, 11, 0, 2, 4, 5, 7, 8], D_MIN = [2, 4, 5, 7, 9, 10, 0, 1], F_MIN = [5, 7, 8, 10, 0, 1, 3, 4];

/* ---- the theme (B♭ major): a fifth up, a step past it and home — heard in the title, the story, the name entry, the
   clear and the all clear ---- */

/* TITLE — "Into the Green" (B♭ major, 150 bpm). A fanfare over the flat-six and flat-seven, then the theme with the
   horns under it, and a broad second strain that turns through G♭ and A♭. intro 4 · A 8 · B 8 → A */
const TI_I = 'Bb Gb Ab Bb';
const TI_A = 'Bb Eb F C Bb Eb F Bb';
const TI_B = 'Gm Eb Bb F Gb Ab Bb F';
const tiI = '@rTptS o4 f12 f12 f12 @rTpt b-4 r8 @rTptS b-8 @rTpt o5 d4 | o5 d-2 c4 o4 b-4 | @rTptS o4 a-12 b-12 o5 c12 @rTpt e-4 r8 @rTptS c8 @rTpt o4 a-4 | o4 b-2. r4';
const tiA = '@rTpt o4 f4. b-8 b-4 o5 c8 d8 | o5 e-4. d8 c4 o4 b-4 | o5 c4. o4 b-8 a4 f4 | o4 g2. r4 |' +
  'o4 f4. b-8 b-4 o5 d8 f8 | o5 g4. f8 e-4 d4 | o5 c4 o4 a8 b-8 o5 c4 o4 a4 | o4 b-2 r4 o5 c8 c+8';
const tiB = '@rTpt o5 d2 o4 b-4 o5 d4 | o5 e-2. g4 | o5 f2 d4 o4 b-4 | o5 c2. r4 |' +
  '@rRip o5 d-2 @rTpt o4 b-4 g-4 | o5 e-2 c4 o4 a-4 | o4 b-4 o5 c4 d4 e-4 | o5 f2 @rTptS f12 f12 f12 @rTpt f4';
const [tiI1, tiI2] = strings(TI_I, 6, 55, 72), [tiV1, tiV2] = strings(TI_A + ' ' + TI_B, 6, 55, 72);
const title = {
  t16: 6,
  P1: 'v14 ' + tiI + ' L ' + tiA + ' ' + tiB,
  P2: '@rHorn v10 ' + harm(tiI, TI_I, 6) + ' L ' + harm(tiA + ' ' + tiB, TI_A + ' ' + TI_B, 6),
  V1: '@rStr v8 ' + tiI1 + ' L ' + tiV1,
  V2: '@rStr v7 ' + tiI2 + ' L ' + tiV2,
  S: '@rBoneX v12 ' + gen(TI_I, '1.......1...1...', 46) + ' L @rBone v10 ' + gen(TI_A, '1-------5-------', 46) + gen(TI_B, '1---------------', 46),
  T: '@tbass q4 ' + gen(TI_I, '1.......1...1...', 34) + ' L ' + gen(TI_A, '1...5...1...5...', 34) + gen(TI_B, '1...5...3...5...', 34),
  drums: 'c4 r2 T8 T8 | T2 T4 T4 | T4 r4 T12 T12 T12 T4 | S16 s16 s16 s16 S16 s16 s16 s16 s16 s16 s16 s16 S8 c8 | L' +
    '[c4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | T4 s8 s16 s16 k4 s8 S8]2 |' +
    'c4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | T4 s8 s16 s16 k4 s8 S8 |' +
    'c4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | T8 T8 T8 T8 S16 s16 s16 s16 S8 c8',
};

/* STAGE START — the call to the oars: a tongued triplet run and a rip to the top (B♭, 2 bars) */
const ST_C = 'Bb Bb';
const stMel = '@rTptS o4 f24 f24 f24 b-8 o5 d8 @rTpt f4. @rTptS o4 b-12 o5 d12 f12 | @rRip o5 b-2 r2';
const [stV1, stV2] = strings(ST_C, 6, 58, 74);
const start = {
  t16: 6, loop: false,
  P1: 'v14 ' + stMel,
  P2: '@rHornS v11 ' + harm(stMel, ST_C, 6),
  V1: '@rStr v9 ' + stV1, V2: '@rStr v8 ' + stV2,
  S: '@rBoneX v12 o3 d4 r8 d8 e-4 f4 | o3 d2 r2',
  T: '@rTimp o2 b-4 r8 b-8 o3 e-4 f4 | o2 b-4 r2.',
  drums: 'S24 s24 s24 S8 S8 c4. S12 S12 S12 | c4 T4 r2',
};

/* STAGE 1 — "Emerald Run" (D mixolydian, 150 bpm). Off into the green: a dotted, striding trumpet over the C-natural of
   the mixolydian (I–♭VII–IV), log drums and a shaker under the band; the second strain opens out in B minor.
   intro 2 · A 8 · B 8 → A */
const E1_I = 'D C';
const E1_A = 'D C G D D C G A';
const E1_B = 'Bm G D A Bm G Em A';
const e1A = '@rTpt o5 a8. a16 o6 d4 o5 b8. a16 f+4 | o5 g8. g16 o6 c4 o5 b8. g16 e4 | o5 d8. e16 g8. a16 b4 a8 g8 | o5 a2. r4 |' +
  'o5 a8. a16 o6 d4 f+8. e16 d4 | o6 e8. d16 c4 o5 g8. e16 g4 | o5 b8. a16 g8. b16 o6 d4 c8 o5 b8 | o5 a2 r8 a8 b8 o6 c+8';
const e1B = '@rTpt o6 d4. c+8 o5 b4 f+4 | o5 g4. a8 b4 o6 d4 | o6 f+4. e8 d4 o5 a4 | o5 e2. r4 |' +
  'o6 d4. c+8 o5 b4 o6 d4 | o6 g4. f+8 e4 d4 | o5 e4 g4 b4 a8 g8 | o5 a2 r8 a8 b8 o6 c+8';
const [e1V1, e1V2] = strings(E1_A + ' ' + E1_B, 6, 57, 74);
const [e1C1, e1C2] = chug(E1_I, 6, 57, 74, 'x-.x-.x-x-.x-.x-');
const st1 = {
  t16: 6,
  P1: rest(2) + ' L v14 ' + e1A + ' ' + e1B,
  P2: rest(2) + ' L @rHorn v10 ' + harm(e1A + ' ' + e1B, E1_A + ' ' + E1_B, 6),
  V1: '@rSpic v8 ' + e1C1 + ' L @rStr v7 ' + e1V1,
  V2: '@rSpic v7 ' + e1C2 + ' L @rStr v6 ' + e1V2,
  S: '@rBone v9 ' + gen(E1_I, '1-------1-------', 50) + ' L ' + gen(E1_A, '1-------5-------', 50) + gen(E1_B, '1-----------5---', 50),
  T: '@tbass q5 ' + gen(E1_I, '1.....5.1.....5.', 38) + ' L ' + gen(E1_A + ' ' + E1_B, '1.....5.1.....5.', 38),
  drums: '[T+h8 u16 u16 t+h8 s+h8 T+h8 t16 t16 u+h8 s+h8]2 | L c+T8 u16 u16 t+h8 s+h8 T+h8 t16 t16 u+h8 s+h8 | ' +
    '[T+h8 u16 u16 t+h8 s+h8 T+h8 t16 t16 u+h8 s+h8]6 | T+h8 u16 u16 t+h8 s+h8 T8 s16 s16 S8 S8 |' +
    'c+T8 u16 u16 t+h8 s+h8 T+h8 t16 t16 u+h8 s+h8 | [T+h8 u16 u16 t+h8 s+h8 T+h8 t16 t16 u+h8 s+h8]6 | T8 T8 s16 s16 s16 s16 S8 S8 S8 c8',
};

/* STAGE 2 — "Croc Bayou" (G minor, 112 bpm). On tiptoe through the reeds: a walking bass that creeps up by half steps,
   a tongued trumpet with a chromatic lean, rimshots; the second strain holds its breath over tremolo strings.
   A 8 · B 8 */
const C2_A = 'Gm Gm Cm D7 Gm Gm Eb D7';
const C2_B = 'Eb Eb Cm Cm Gm Gm D7 D7';
const c2A = '@rTptS o4 g8 r8 b-8 r8 a8 r8 b-8 o5 d8 | o5 c+8 d8 r4 o4 b-8 a8 g4 | o5 e-8 r8 g8 r8 f+8 r8 g8 o6 c8 | o5 b-8 a8 r4 f+4 r4 |' +
  'o4 g8 r8 b-8 r8 o5 d8 r8 e-8 d8 | @rTpt o5 g4. f8 e-8 d8 c+8 d8 | @rTptS o5 e-8 r8 g8 r8 @rTpt b-4 g4 | o5 a4 f+4 d4 r4';
const c2B = '@rTpt o5 b-2. a-8 g8 | o5 g2 e-2 | o5 c2. d8 e-8 | o5 g2 r2 | o5 d2. c8 o4 b-8 | o5 g2 f4 d4 | o5 f+2. e8 f+8 | o5 a2 r2';
const [c2V1, c2V2] = strings(C2_B, 8, 55, 70);
const st2 = {
  t16: 8,
  P1: 'L v14 ' + c2A + ' ' + c2B,
  P2: 'L @rHornS v9 ' + harm(c2A, C2_A, 8) + ' @rHorn v9 ' + harm(c2B, C2_B, 8),
  V1: 'L @rSpic v8 ' + chug(C2_A, 8, 55, 70, '..x...x...x...x.')[0] + ' @rStr v7 ' + c2V1,
  V2: 'L @rSpic v7 ' + chug(C2_A, 8, 55, 70, '..x...x...x...x.')[1] + ' @rStr v6 ' + c2V2,
  S: 'L @rBone v7 ' + gen(C2_A, '1---------------', 43) + ' @rBone v9 ' + gen(C2_B, '1-------5-------', 43),
  T: 'L @tbass q4 o2 g4 a4 b-4 b4 | o3 d4 c4 o2 b-4 b4 | o3 c4 d4 e-4 e4 | o3 d4 c4 o2 b-4 a4 |' +
    'o2 g4 a4 b-4 b4 | o2 g4 a4 b-4 o3 d4 | o3 e-4 d4 c4 o2 b-4 | o2 a4 f+4 d4 a4 | @tbass q7 ' + gen(C2_B, '1.......5.......', 31),
  drums: 'L [k8 g8 x8 g8 k8 k8 x8 g8]7 k8 g8 x8 g8 T8 T8 x8 x8 | [T4 r8 x8 T4 x8 x8]3 T4 r8 x8 T8 T8 S8 S8 | [T4 r8 x8 T4 x8 x8]3 T8 T8 T8 T8 S16 s16 s16 s16 S8 S8',
};

/* STAGE 3 — "Thunder Gorge" (E minor, 180 bpm). The chase down the canyon: the strings chug in eighths, the trumpet
   strides in long syncopated notes over the major V, the timpani gallop. intro 2 · A 8 · B 8 → A */
const G3_I = 'Em Em';
const G3_A = 'Em Em C D Em Em C B';
const G3_B = 'Am Am Em Em C D B B';
const g3A = '@rTpt o5 e4. b8 r8 b8 o6 e4 | o6 d4. o5 b8 g4 a4 | o5 g4. a8 g4 e4 | o5 f+2. r4 |' +
  'o5 e4. b8 r8 b8 o6 e4 | @rRip o6 g4. @rTpt f+8 e4 d4 | o6 e4. d8 c4 o5 g4 | o5 f+2 d+4 o4 b4';
const g3B = '@rTpt o5 a2 o6 c4 e4 | o6 e4. d8 c4 o5 a4 | o5 g2 b4 o6 e4 | o5 b2. r4 |' +
  'o6 c2 o5 g4 e4 | o5 f+4. g8 a4 d4 | o5 b2 a4 f+4 | o5 d+2 r8 o4 b8 o5 c+8 d+8';
const [g3I1, g3I2] = chug(G3_I, 5, 55, 71, 'x-x-x-x-x-x-x-x-'), [g3C1, g3C2] = chug(G3_A + ' ' + G3_B, 5, 55, 71, 'x-x-x-x-x-x-x-x-');
const st3 = {
  t16: 5,
  P1: rest(2) + ' L v14 ' + g3A + ' ' + g3B,
  P2: rest(2) + ' L @rHorn v10 ' + harm(g3A + ' ' + g3B, G3_A + ' ' + G3_B, 5),
  V1: '@rSpic v8 ' + g3I1 + ' L ' + g3C1,
  V2: '@rSpic v7 ' + g3I2 + ' L ' + g3C2,
  S: '@rBone v10 ' + gen(G3_I, '1-------1---5---', 40) + ' L ' + gen(G3_A + ' ' + G3_B, '1-------5---1---', 40),
  T: '@tbass q5 ' + gen(G3_I, '1.1.1.1.1.1.5.8.', 28) + ' L ' + gen(G3_A + ' ' + G3_B, '1.1.1.1.1.1.5.8.', 28),
  drums: 'T8 s16 s16 s8 T8 T8 s16 s16 s8 s8 | T8 T8 T8 T8 S16 s16 s16 s16 S8 S8 | L' +
    '[c+T8 s16 s16 s8 T8 T8 s16 s16 s8 s8 | [T8 s16 s16 s8 T8 T8 s16 s16 s8 s8]2 | T8 s16 s16 s8 T8 T8 T8 S8 S8]4',
};

/* STAGE 4 — "Darkwater Cave" (C minor, 100 bpm). A horn call that climbs by fourths into the dark, the strings
   trembling low, a heartbeat on the timpani; the middle drifts through A♭ and D♭ (the Neapolitan). A 8 · B 8 */
const K4_A = 'Cm Db Cm Db Cm Ab Fm G';
const K4_B = 'Ab Ab Fm Fm Db Db G G';
const k4A = '@rTpt o4 g4. o5 c8 c2 | o5 d-4. c8 o4 a-2 | o4 g4. o5 c8 e-2 | o5 f2 e-4 d-4 | o5 c1 | o5 e-2. c4 | o5 a-2 f4 c4 | o4 b1';
const k4B = '@rTpt o5 c4. e-8 a-2 | o5 e-2. c4 | o5 f4. a-8 o6 c2 | o5 a-2. f4 | o5 f4. a-8 o6 d-2 | o6 c2. o5 a-4 | o5 g4. b8 o6 d2 | o5 b2 a-4 g4';
const [k4V1, k4V2] = strings(K4_A + ' ' + K4_B, 9, 48, 65);
const st4 = {
  t16: 9,
  P1: 'L v11 ' + k4A + ' ' + k4B,
  P2: 'L @rHorn v8 ' + harm(k4A + ' ' + k4B, K4_A + ' ' + K4_B, 9),
  V1: 'L @rStr v7 ' + k4V1, V2: 'L @rStr v6 ' + k4V2,
  S: 'L @rBone v7 ' + gen(K4_A + ' ' + K4_B, '1---------------', 36),
  T: 'L @rTimp ' + gen(K4_A + ' ' + K4_B, '1.1.........1.1.', 36),
  drums: 'L [r4 r8 x8 r4 r8 t8 | r4 r8 x8 r8 u8 T8 r8]4 | [T4 r8 x8 r4 t8 r8 | T4 r8 x8 r8 u8 t8 u8]3 T4 r8 x8 r4 t8 r8 | T8 T8 T8 T8 Z4 c4',
};

/* STAGE 5 — "Maelstrom" (A minor, 12/8). The storm at the river's mouth in a rolling compound time: the strings swirl
   in triplets round and round, the trumpet sings a long-short line, the Neapolitan B♭ darkens the sky. A 8 · B 8 */
const M5_A = 'Am F Am F Dm Bb E E';
const M5_B = 'F G Am Am Dm E Am E';
const m5A = '@rTpt o5 e6 a12 a4 g6 e12 c4 | o5 f6 a12 o6 c4 o5 a6 f12 c4 | o5 e6 a12 o6 c4 e6 d12 c4 | o6 c2. r4 |' +
  'o5 d6 f12 a4 o6 d6 c12 o5 a4 | o5 b-6 o6 d12 f4 d6 c12 o5 b-4 | o5 g+2. b4 | o5 b6 a12 g+4 e2';
const m5B = '@rRip o6 c2 @rTpt o5 a4 f4 | o5 g6 b12 o6 d4 o5 b2 | o6 c6 o5 b12 a4 e2 | o5 a2. r4 |' +
  'o5 f6 a12 o6 d4 f4 e4 | o6 e2. d4 | o6 c4 o5 b4 a4 e4 | o5 g+2. e4';
const st5 = {
  t16: 6,
  P1: 'L v14 ' + m5A + ' ' + m5B,
  P2: 'L @rHorn v10 ' + harm(m5A + ' ' + m5B, M5_A + ' ' + M5_B, 6),
  V1: 'L @rSpic v8 ' + swirl(M5_A + ' ' + M5_B, 6, 62, 76, A_MIN),
  V2: 'L @rStr v6 ' + strings(M5_A + ' ' + M5_B, 6, 50, 64)[1],
  S: 'L @rBone v10 ' + gen(M5_A + ' ' + M5_B, '1-------5-------', 45),
  T: 'L @tbass q6 ' + gen(M5_A + ' ' + M5_B, '1---1---5---1---', 33),
  drums: (() => { const U = 'K12 h12 h12 s12 h12 h12 K12 h12 K12 s12 h12 h12', F1 = 'K12 h12 h12 s12 h12 h12 T12 T12 T12 S12 S12 S12', F2 = 'T12 T12 T12 T12 T12 T12 S12 S12 S12 S12 S12 c12';
    const half = f => 'c+' + U + ' | ' + U + ' | ' + U + ' | ' + f + ' | '; return 'L ' + half(F1) + half(F2) + half(F1) + half(F2); })(),
};

/* BOSS — "King Snapper" (D minor, 180 bpm). The low brass grinds an ostinato, the timpani answer, the trumpet fights
   its way up; the second strain turns to B♭ and C (♭VI, ♭VII) for the counterattack. A 8 · B 8 */
const BS_A = 'Dm Dm Bb A Dm Dm Gm A';
const BS_B = 'Bb C Dm Dm Gm A Dm A';
const bsA = '@rTpt o5 d4 r8 d8 f4 a4 | o5 g4. f8 e8 f8 d4 | o5 f4 r8 f8 b-4 o6 d4 | @rRip o6 c+2. r4 |' +
  '@rTpt o6 d4 r8 d8 c4 o5 a4 | o5 b-4. a8 g8 a8 f4 | o5 g4 b-4 o6 d4 o5 b-4 | o5 a2 e4 c+4';
const bsB = '@rTpt o6 d2 o5 b-4 f4 | o6 e2 c4 o5 g4 | o6 f2 d4 o5 a4 | o6 d2. r4 | o6 d4. c8 o5 b-4 g4 | o5 a4. b-8 a4 e4 | o5 f4 a4 o6 d4 f4 | o6 e2 c+4 o5 a4';
const [bsV1, bsV2] = strings(BS_A + ' ' + BS_B, 5, 57, 72);
const boss = {
  t16: 5,
  P1: 'L v14 ' + bsA + ' ' + bsB,
  P2: 'L @rHorn v10 ' + harm(bsA + ' ' + bsB, BS_A + ' ' + BS_B, 5),
  V1: 'L @rStr v7 ' + bsV1, V2: 'L @rStr v6 ' + bsV2,
  S: 'L @rBoneX v11 ' + gen(BS_A + ' ' + BS_B, '1.1.8.1.5.1.3.5.', 38),
  T: 'L @tbass q4 ' + gen(BS_A + ' ' + BS_B, '1.1.1.1.1.1.1.1.', 26),
  drums: 'L [c+K8 r8 B8 r8 K8 K8 B8 T8 | [K8 r8 B8 r8 K8 K8 B8 T8]2 | K8 T8 B8 T8 K8 T8 B16 B16 B8]4',
};

/* FINAL BOSS — "Whiskerjaw" (F minor, 180 bpm). The lord of the maelstrom: the major V and the G♭ of the Neapolitan
   pull the harmony round like the whirlpool, the strings tremble, the brass stabs. A 8 · B 8 */
const WJ_A = 'Fm Db Fm Db Bbm C Fm C';
const WJ_B = 'Db Eb Fm Fm Gb Gb C C';
const wjA = '@rTpt o5 c4 r8 c8 f4 a-4 | o5 a-4. f8 d-2 | o5 c4 r8 c8 f4 o6 c4 | @rRip o6 d-2. r4 |' +
  '@rTpt o5 b-4. o6 c8 d-4 f4 | o6 e2 c4 o5 g4 | o5 a-4. g8 f4 c4 | o5 e2 g4 b-4';
const wjB = '@rTpt o5 f2 a-4 o6 d-4 | o6 e-2 o5 b-4 g4 | o6 c2. o5 a-4 | o5 f2. r4 | o6 d-2 o5 b-4 g-4 | o5 b-2. d-4 | o5 c2 e4 g4 | o5 b-2 g4 e4';
const [wjV1, wjV2] = strings(WJ_A + ' ' + WJ_B, 5, 56, 72);
const boss2 = {
  t16: 5,
  P1: 'L v14 ' + wjA + ' ' + wjB,
  P2: 'L @rHorn v10 ' + harm(wjA + ' ' + wjB, WJ_A + ' ' + WJ_B, 5),
  V1: 'L @rStr v7 ' + wjV1, V2: 'L @rStr v6 ' + wjV2,
  S: 'L @rBoneX v11 ' + gen(WJ_A + ' ' + WJ_B, '1.1.8.1.5.1.8.5.', 41),
  T: 'L @tbass q4 ' + gen(WJ_A + ' ' + WJ_B, '1.1.1.1.1.1.8.1.', 29),
  drums: 'L [c+K8 h8 B8 h8 K16 K16 h8 B8 T8 | [K8 h8 B8 h8 K16 K16 h8 B8 T8]2 | K8 T8 B8 T8 K16 K16 T8 B16 B16 B8]4',
};

/* STORY — "The Legend of the Idol" (B♭ major, 100 bpm). The theme slowly on the trumpet, as an old tale is told,
   over the strings and soft timpani. 8 bars */
const SY = 'Bb Gm Eb Bb Gb Eb F F';
const syP = '@rTpt o4 f4. b-8 b-4 o5 c8 d8 | o5 d2 o4 b-4 g4 | o5 e-4. d8 c4 o4 b-4 | o4 f2. r4 | o5 d-4. c8 o4 b-4 g-4 | o4 g2 b-4 o5 e-4 | o5 c4. d8 c4 o4 a4 | o5 c2. r4';
const [syV1, syV2] = strings(SY, 9, 53, 70);
const story = {
  t16: 9,
  P1: 'L v11 ' + syP,
  P2: 'L @rHorn v7 ' + harm(syP, SY, 9),
  V1: 'L @rStr v6 ' + syV1, V2: 'L @rStr v5 ' + syV2,
  S: 'L @rBone v6 ' + gen(SY, '1---------------', 46),
  T: 'L @tbass q8 ' + gen(SY, '1-------5-------', 34),
  drums: 'L [T4 r4 r4 r8 t8]7 T4 r4 T12 T12 T12 t4',
};

/* RIVER CLEAR — the theme's fanfare: a tongued triplet, the flat-six to the flat-seven, a rip to the top (B♭, 3 bars) */
const CL_C = 'Bb Gb|Ab Bb';
const clMel = '@rTptS o4 f12 b-12 o5 d12 @rTpt f4 @rTptS d8. f16 @rTpt b-4 | @rTptS o5 b-8 a-8 g-8 a-8 @rTpt b-4 o6 c4 | @rRip o6 d2. r4';
const [clV1, clV2] = strings(CL_C, 6, 58, 74);
const clear = {
  t16: 6, loop: false,
  P1: 'v14 ' + clMel,
  P2: '@rHornS v11 ' + harm(clMel, CL_C, 6),
  V1: '@rStr v9 ' + clV1, V2: '@rStr v8 ' + clV2,
  S: '@rBoneX v12 ' + gen(CL_C, '1...1...1...1...', 46),
  T: '@rTimp o2 b-4 r4 o3 f4 r4 | o2 g-4 r4 a-4 r4 | o2 b-4 r2.',
  drums: 'S24 s24 s24 s24 s24 s24 c4 r8 S16 S16 S4 | c4 r4 T4 T4 | c2 r2',
};

/* MISS — the raft comes apart: the trumpet slips down by half steps and sags (2 bars) */
const miss = {
  t16: 6, loop: false,
  P1: 'v13 @rTpt o5 e-4 d4 d-4 c4 | @rFall o4 b-2 r2',
  P2: '@rHorn v9 o5 c4 o4 b4 b-4 a4 | o4 g2 r2',
  S: '@rBone v9 o3 a-4 g4 g-4 f4 | o3 e-2 r2',
  T: '@rTimp o2 a-4 g4 g-4 f4 | o2 e-4 r2.',
  drums: 'r2 r4 T8 t8 | T4 r4 r2',
};

/* CONTINUE? — the strings tremble on A minor and its dark neighbour, the timpani count (A minor, 2 bars) */
const cont = {
  t16: 8,
  P1: 'L @rHorn v9 o4 e2. f4 | o4 e1',
  V1: 'L @rStr v8 o5 c1 | o4 b1',
  V2: 'L @rStr v7 o4 a1 | o4 g+1',
  T: 'L @rTimp o2 a4 a4 a4 a4 | o2 e4 e4 e4 e4',
  drums: 'L x4 r4 x4 r4 | x4 r4 x8 x8 r4',
};

/* GAME OVER — a brass chorale in B♭ minor: the minor iv sinks to the tonic (2 bars) */
const GO_C = 'Ebm Bbm';
const goMel = '@rTpt o5 g-2 f4 e-4 | o5 d-1';
const [goV1, goV2] = strings(GO_C, 8, 53, 68);
const over = {
  t16: 8, loop: false,
  P1: 'v12 ' + goMel,
  P2: '@rHorn v9 ' + harm(goMel, GO_C, 8),
  V1: '@rStrP v8 ' + goV1, V2: '@rStrP v7 ' + goV2,
  S: '@rBone v9 o3 e-2 g-2 | o3 b-1',
  T: '@rTimp o2 e-4 r4 e-8 e-8 e-4 | o2 b-4 r2.',
  drums: 'T4 r4 T8 T8 T4 | Z2 c2',
};

/* NAME ENTRY — the theme's second strain on the flute, the strings held (B♭ major, 112 bpm, 8 bars) */
const EN = 'Gm Eb Bb F Gb Ab Bb F';
const enP = '@rFlute v10 o5 d2 o4 b-4 o5 d4 | o5 e-2. g4 | o5 f2 d4 o4 b-4 | o5 c2. r4 | o5 d-2 o4 b-4 g-4 | o5 e-2 c4 o4 a-4 | o4 b-4 o5 c4 d4 e-4 | o5 f2. r4';
const [enV1, enV2] = strings(EN, 8, 55, 70);
const entry = {
  t16: 8,
  P1: 'L ' + enP,
  P2: 'L @rHorn v6 ' + harm(enP, EN, 8),
  V1: 'L @rStrP v7 ' + enV1, V2: 'L @rStrP v6 ' + enV2,
  T: 'L @tbass q6 ' + gen(EN, '1.......5.......', 34),
  drums: 'L [T4 r4 x4 r4]7 T4 r4 T8 T8 x4',
};

/* ALL CLEAR — the theme with everyone, ending high on the trumpet over a held B♭ (5 bars) */
const AC = 'Bb Eb F7 Bb Bb';
const acMel = '@rTpt o4 f4. b-8 b-4 o5 c8 d8 | o5 e-4. d8 c4 o4 b-4 | o5 c4 o4 a8 b-8 o5 c4 e-4 | @rRip o5 d1 | @rTpt o5 f1';
const [acV1, acV2] = strings(AC, 6, 57, 74);
const allclear = {
  t16: 6, loop: false,
  P1: 'v14 ' + acMel,
  P2: '@rHorn v10 ' + harm(acMel, AC, 6),
  V1: '@rStr v8 ' + acV1, V2: '@rStr v7 ' + acV2,
  S: '@rBone v10 ' + gen(AC, '1-------5-------', 46),
  T: '@tbass q4 ' + gen('Bb Eb F7 Bb', '1...5...1...5...', 34) + ' @rTimp o2 b-12 b-12 b-12 b-12 b-12 b-12 b-12 b-12 b-12 b-4',
  drums: 'c4 s8 s16 s16 T4 s16 s16 s8 | k4 s8 s16 s16 T4 s16 s16 s8 | T4 s8 s16 s16 k4 s8 S8 | c4 r4 T12 T12 T12 S16 s16 s16 s16 | c1',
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
