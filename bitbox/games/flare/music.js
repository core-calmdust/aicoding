/* FLARE DIVE — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-flare-spec.md §7.
   The instruments and the arranging helpers are the BITBOX house set (as in ぺったんたたん！); every tune is new.
   Channels: P1 lead · P2 written-out arpeggios that answer the tune · T bass · N/D drums · V1 echo · V2 pad / counter-line
   · S saw. Minor keys and a pulse that keeps falling forward: the dark, and the light you carry down into it.
   Every song's channels must add up to the same length (tools/bitbox-music-check.js flare checks it). */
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


/* =====================================================================================================
   The songs of FLARE DIVE
   ===================================================================================================== */
const D_MIN = [2, 4, 5, 7, 9, 10, 0, 1], A_MIN = [9, 11, 0, 2, 4, 5, 7, 8], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3];
const C_MIN = [0, 2, 3, 5, 7, 8, 10, 11], G_MIN = [7, 9, 10, 0, 2, 3, 5, 6], F_MAJ = [5, 7, 9, 10, 0, 2, 4];
const down = s => s.replace(/o(\d)/g, (m, d) => 'o' + (+d - 1));

/* TITLE — "Into the Abyss" (D minor, 129 bpm). A long falling line over a bass that keeps stepping down.  A 8 · B 8 */
const TT_A = 'Dm Dm Bb C Dm Gm C|A Dm';
const TT_B = 'Bb C Am Dm Gm C F A';
const ttA = 'o5 d4 f8 a8 g4 f8 e8 | o5 d4. c8 d4 r4 | o5 d8 e8 f8 g8 a4 b-8 a8 | o5 g4 e4 c4 r4 |' +
  'o5 d4 f8 a8 o6 d4 c8 o5 a8 | o5 b-4. a8 g4 f8 g8 | o5 f8 e8 d8 f8 e8 d8 c+8 e8 | o5 d2 r4 a8 o6 c+8 |';
const ttB = 'o6 d4. o5 b-8 a4 f4 | o5 g4. a8 g4 e4 | o5 e8 f8 g8 a8 o6 c4 o5 b8 a8 | o5 a2 f4 d4 |' +
  'o5 g4. a8 b-4 o6 d4 | o6 c4. o5 b-8 a4 g4 | o5 a8 g8 f8 e8 f8 g8 a8 o6 c8 | o6 c+2 o5 a4 e4 |';
const ttP1 = express('L @lead v13 ~3,5 ' + ttA + ' @lead v14 ' + ttB);
const title = {
  t16: 7,
  P1: ttP1,
  P2: accomp(TT_A + ' ' + TT_B, sec([[8, ['0213243502132435', '0123454321012345']], [8, ['F---F-F-F---F--.', 'F---F--.F-F-F---']]]), { base: 50, vol: 7, mask: leadMask(ttP1, 7, 256), scale: D_MIN }),
  T: '@tbass q8 ' + bassline(TT_A, ['1-8-1-8-5-8-1-8-', '1-8-5-1-3-1-5-a-'], 38) + bassline(TT_B, ['1---8-1-5---8-1-', '8-5-3-1-5-3-1-a-'], 38),
  V2: '@vpad ' + guide(TT_A, '1-------1---1---', 62, 9) + ' @vlead v9 ' + down(ttB),
  S: '@sstab v9 ' + gen(TT_A, '..5..5....5..5..', 50) + ' @sbass v9 ' + gen(TT_B, '1...1.1.1...1.1.', 45),
  drums: '[k8 h16 h16 s8 h8 k16 k16 h8 s8 h8]7 k8 h8 s8 s16 s16 R4 S8 S8 | [k8 o8 s8 h16 h16 k8 k8 s8 o8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* STORY — "Lantern Hollow" (D minor, 100 bpm). Slow and warm, a lantern swinging. 8 bars */
const SY = 'Dm Bb F C Dm Bb Gm A';
const syP1 = express('L @lead12 v11 ~3,4 o5 a2 f4 d4 | o5 f2. d4 | o5 c2 a4 f4 | o5 g2 e4 c4 | o5 d2 f4 a4 | o5 b-2 a4 g4 | o5 g4 a4 b-4 o6 d4 | o5 c+1 |');
const story = {
  t16: 9,
  P1: syP1,
  P2: accomp(SY, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 6, mask: leadMask(syP1, 9, 128), scale: D_MIN, lift: 1 }),
  T: '@tbass q8 ' + bassline(SY, ['1-------5-------', '1-------8---5---'], 38),
  V2: '@vpad v8 ' + gen(SY, '3-------5-------', 57),
  drums: '[T4 r4 x4 r8 h8]7 T4 r4 x8 x8 R4',
  echo: [['V1', 'P1', 14, 6, 0, 'vecho']],
};

/* STAGE START — a run down and a bright landing (D) */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 a16 o6 d16 f16 a16 o7 d8 c8 o6 a8 f8 g8 e8 | o6 d4 a4 o7 d4 r4',
  P2: '@fw_M v10 =50 2 =55 4 =57 4 | @fw_M =50 2 r2',
  T: '@tbass o2 d8 r8 d8 r8 g8 r8 a8 r8 | o2 d4 o3 d4 r2',
  V1: '@vlead v11 o5 f16 a16 o6 d16 f16 a8 g8 f8 d8 e8 c+8 | o5 a4 o6 f+4 a4 r4',
  S: '@sstab v10 o3 a8 r8 a8 r8 b-8 r8 c+8 r8 | o3 d4 a4 r2',
  drums: 'k8 k8 s8 h8 k16 k16 s8 S8 S8 | c4 k4 r2',
};

/* STAGE 1 — "The Old Well" (A minor, 129 bpm). Dripping stone: a bouncing line with a long echo.  A 8 · B 8 */
const W1_A = 'Am Am F G Am Am Dm E';
const W1_B = 'F G Em Am F G Am|Dm E';
const w1A = 'o5 e8 a8 o6 c8 o5 b8 a4 e4 | o5 g8 a8 e8 c8 o4 a4 r4 | o5 c8 f8 a8 g8 f4 c4 | o5 d8 g8 b8 a8 g4. r8 |' +
  'o5 e8 a8 o6 c8 e8 d8 c8 o5 b8 a8 | o5 g4 a8 e8 r4 e8 g8 | o5 f8 a8 o6 d8 c8 o5 a4 f4 | o5 e2 g+4 b4 |';
const w1B = 'o5 a4. g8 f4 c4 | o5 b4. a8 g4 d4 | o5 g8 a8 b8 o6 d8 e4 d8 o5 b8 | o6 c2 o5 a4 r4 |' +
  'o6 c4. o5 a8 f8 a8 o6 c8 f8 | o6 d4. o5 b8 g8 b8 o6 d8 g8 | o6 e8 d8 c8 o5 a8 o6 d8 c8 o5 a8 f8 | o5 g+2 e4 r4 |';
const st1P1 = express('L @lead v13 ~2,6 ' + w1A + ' @lead v13 ' + w1B);
const st1 = {
  t16: 7,
  P1: st1P1,
  P2: accomp(W1_A + ' ' + W1_B, sec([[8, ['0-2-4-2-1-3-5-3-', '0-2-4-5-4-2-1-2-']], [8, ['0213243502132435', 'F---F-F-F---F---']]]), { base: 45, vol: 7, mask: leadMask(st1P1, 7, 256), scale: A_MIN }),
  T: '@tbass q7 ' + bassline(W1_A, ['1-..8-..1-..8-5-', '1-8-1-8-5-3-1-a-'], 33) + bassline(W1_B, ['1-..1-8-5-..1-..', '1-8-5-1-3-5-1-a-'], 33),
  V2: '@vpad ' + guide(W1_A + ' ' + W1_B, '1-------1-------', 60, 8),
  S: '@sstab v8 ' + gen(W1_A, '....5.......5...', 45) + ' @slead v8 ' + down(w1B),
  drums: 'L [k8 g8 x8 g8 k8 k16 g16 x8 g8]7 k8 x8 x8 x16 x16 R4 S8 S8 | [k8 h8 s8 h16 h16 k8 k8 s8 h8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 21, 6, 0, 'vecho']],
};

/* STAGE 2 — "The Lost Mine" (E minor, 150 bpm). Picks on rock and a cart that won't stop.  A 8 · B 8 */
const M2_A = 'Em C D Em Em C D B7';
const M2_B = 'Am Em C D Am Em C B7';
const m2A = 'o5 e8 e8 g8 e8 b8 a8 g8 f+8 | o5 e4 g8 e8 c4 r4 | o5 d8 d8 f+8 d8 a8 g8 f+8 e8 | o5 e4. b8 e4 r4 |' +
  'o5 e8 g8 b8 o6 e8 d8 o5 b8 g8 b8 | o6 c4 o5 b8 a8 g4 e4 | o5 f+8 a8 o6 d8 c8 o5 b8 a8 g8 f+8 | o5 d+2 f+4 a4 |';
const m2B = 'o5 a4 o6 c4 e4 d8 c8 | o5 b2 g4 e4 | o5 g8 a8 b8 o6 c8 d4 e4 | o6 f+2 d4 r4 |' +
  'o6 e4. d8 c4 o5 a4 | o5 b4. a8 g4 e4 | o5 e8 g8 o6 c8 e8 d8 c8 o5 b8 a8 | o5 b2 d+4 f+4 |';
const st2P1 = express('L @lead v13 ~2,5 ' + m2A + ' @leadS v13 ' + m2B);
const st2 = {
  t16: 6,
  P1: st2P1,
  P2: accomp(M2_A + ' ' + M2_B, sec([[8, ['0123454321012345', '0213243502132435']], [8, ['F-F-F---F-F-F---', 'F---F-F-F---F-F-']]]), { base: 52, vol: 7, mask: leadMask(st2P1, 6, 256), scale: E_MIN }),
  T: '@tbass q6 ' + bassline(M2_A + ' ' + M2_B, ['1-1-8-1-1-1-8-5-', '1-1-8-1-5-3-1-a-'], 40),
  V2: '@vpad ' + guide(M2_A, '1-------1---1---', 59, 8) + ' @vlead v9 ' + down(m2B),
  S: '@sstab v9 ' + gen(M2_A + ' ' + M2_B, '..5...5...5..5.5', 52),
  drums: 'L [k8 x16 x16 s8 x8 k8 k8 s8 x8]7 k8 s16 s16 s8 s16 s16 R4 S8 c8 | [k8 h16 h16 s8 o8 k8 k16 k16 s8 o8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 12, 7, 0, 'vecho']],
};

/* STAGE 3 — "Spider Hollow" (C minor, 129 bpm). Silk and eight legs: harmonic minor, a creeping chromatic bass.  A 8 · B 8 */
const S3_A = 'Cm Cm Ab G Cm Cm Fm G';
const S3_B = 'Ab Bb Gm Cm Ab Bb Fm G';
const s3A = 'o5 c8 e-8 g8 o6 c8 o5 b8 g8 e-8 c8 | o5 d8 e-8 c4 r2 | o5 c8 e-8 a-8 g8 f8 e-8 c8 e-8 | o5 d4 o4 b4 o5 d4 f4 |' +
  'o5 g8 a-8 g8 f+8 g4 c4 | o5 e-8 f8 e-8 d8 c2 | o5 f8 a-8 o6 c8 o5 a-8 f4 d4 | o5 b2. r4 |';
const s3B = 'o6 c4. o5 b-8 a-4 e-4 | o5 d4. e-8 f4 b-4 | o5 b-8 a-8 g8 f8 g4 d4 | o5 e-2 c4 r4 |' +
  'o6 e-4. d8 c4 o5 a-4 | o6 d4. c8 o5 b-4 f4 | o5 a-8 b-8 o6 c8 d8 e-8 d8 c8 o5 b8 | o5 g2 f4 d4 |';
const st3P1 = express('L @lead12 v12 ~3,4 ' + s3A + ' @lead v13 ' + s3B);
const st3 = {
  t16: 7,
  P1: st3P1,
  P2: accomp(S3_A + ' ' + S3_B, sec([[8, ['0-1-2-1-3-2-1-2-', '0-2-1-3-2-4-3-1-']], [8, ['0213243502132435', '0123454321012345']]]), { base: 48, vol: 6, mask: leadMask(st3P1, 7, 256), scale: C_MIN }),
  T: '@tbass q7 ' + bassline(S3_A + ' ' + S3_B, ['1-..1-..5-..1-a-', '1-..8-..5-3-1-a-'], 36),
  V2: '@vpad ' + guide(S3_A + ' ' + S3_B, '1-------1-------', 58, 8),
  S: '@sstab v8 ' + gen(S3_A, '..5.....5.5.....', 48) + ' @sbass v8 ' + gen(S3_B, '1.....1.1.......', 43),
  drums: 'L [k8 g8 x8 g16 g16 k8 g8 x8 t8]7 k8 x8 x8 x16 x16 t8 t8 u8 u8 | [k8 h8 s8 h8 k8 k16 h16 s8 t8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 14, 6, 0, 'vecho']],
};

/* BOSS — "Eight Eyes" (G minor, 180 bpm). Heavy kick and snare, the bass hammering.  A 8 · B 8 */
const B1_A = 'Gm Gm Eb F Gm Gm Eb D';
const B1_B = 'Cm D Gm Eb Cm D Eb D';
const b1A = 'o5 g8 g8 b-8 g8 o6 d8 c8 o5 b-8 a8 | o5 g8 d8 g8 b-8 a4 g4 | o5 g8 g8 b-8 g8 o6 e-8 d8 c8 o5 b-8 | o5 a4 f4 c4 f4 |' +
  'o5 g8 b-8 o6 d8 g8 f8 d8 o5 b-8 o6 d8 | o6 c8 o5 b-8 a8 g8 f+4 d4 | o5 e-8 g8 b-8 o6 e-8 d8 c8 o5 b-8 g8 | o5 f+2 a4 o6 d4 |';
const b1B = 'o6 e-8 d8 c8 o5 b-8 a8 g8 f+8 g8 | o5 a4 f+4 d2 | o5 g8 a8 b-8 o6 c8 d4 g4 | o6 f8 e-8 d8 c8 o5 b-4 g4 |' +
  'o6 c8 d8 e-8 d8 c8 o5 b-8 a8 g8 | o5 f+4 a4 o6 d4 c4 | o5 b-8 o6 c8 d8 e-8 f8 e-8 d8 c8 | o6 d2 o5 a4 f+4 |';
const boP1 = express('L @lead v14 ~2,6 ' + b1A + ' @leadS v14 ' + b1B);
const boss1 = {
  t16: 5,
  P1: boP1,
  P2: accomp(B1_A + ' ' + B1_B, sec([[16, ['F-F-F-F-F-F-F-F-', 'F---F-F-F-F-F---']]]), { base: 55, vol: 7, mask: leadMask(boP1, 5, 256), scale: G_MIN }),
  T: '@tbass q6 ' + bassline(B1_A + ' ' + B1_B, ['1-1-1-8-1-1-8-1-', '1-1-8-1-5-5-1-a-'], 43),
  V2: '@vlead v9 ' + down(b1A) + ' @vpad ' + guide(B1_B, '1-------1-------', 62, 9),
  S: '@sbass v10 ' + gen(B1_A + ' ' + B1_B, '1.1.1.1.1.1.1.1.', 43),
  drums: 'L [K8 h8 B8 h8 K16 K16 h8 B8 h8]7 K8 B16 B16 B8 B16 B16 R4 B8 c8 | [K8 h8 B8 K8 K8 K16 h16 B8 h8]7 K8 B16 B16 B8 B16 B16 Z4 B8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};


/* STAGE 4 — "Crystal Lake" (B minor, 120 bpm). Glassy arpeggios over still water, drips in the drums.  A 8 · B 8 */
const B_MIN = [11, 1, 2, 4, 6, 7, 9, 10], E_MIN_H = [4, 6, 7, 9, 11, 0, 2, 3];
const S4_A = 'Bm Bm G A Bm Em F# Bm';
const S4_B = 'G A F#m Bm Em A D F#';
const s4A = 'o5 f+8 b8 o6 c+8 d8 c+8 o5 b8 a8 f+8 | o5 b4. a8 b4 r4 | o5 g8 b8 o6 d8 g8 f+8 d8 o5 b8 g8 | o5 a4 e4 c+4 r4 |' +
  'o5 f+8 b8 o6 d8 f+8 e8 d8 c+8 o5 b8 | o5 e8 g8 b8 o6 e8 d8 o5 b8 g8 e8 | o5 f+8 a+8 o6 c+8 f+8 e8 c+8 o5 a+8 f+8 | o5 b2 r4 f+8 a8 |';
const s4B = 'o5 g4. a8 b4 o6 d4 | o5 a4. g8 f+4 e4 | o5 f+8 a8 o6 c+8 f+8 e8 c+8 o5 a8 f+8 | o5 b2 f+4 d4 |' +
  'o5 e8 g8 b8 o6 e8 d8 o5 b8 g8 b8 | o5 a8 o6 c+8 e8 a8 g8 e8 c+8 o5 a8 | o6 d4. c+8 o5 b4 a4 | o5 a+2 c+4 f+4 |';
const st4P1 = express('L @lead12 v12 ~4,3 ' + s4A + ' @lead v13 ' + s4B);
const st4 = {
  t16: 7,
  P1: st4P1,
  P2: accomp(S4_A + ' ' + S4_B, sec([[16, ['0123454321012345', '0213243502132435']]]), { base: 54, vol: 6, mask: leadMask(st4P1, 7, 256), scale: B_MIN }),
  T: '@tbass q7 ' + bassline(S4_A + ' ' + S4_B, ['1---5---8---5---', '1---5---1-5-8-5-'], 35),
  V2: '@vpad ' + guide(S4_A, '1---------------', 59, 8) + ' @vlead v9 ' + down(s4B),
  S: '@sstab v8 ' + gen(S4_A + ' ' + S4_B, '....5.......5.5.', 54),
  drums: 'L [k8 h16 t16 h8 h8 s8 h16 t16 h8 h8]7 k8 h8 s8 t16 t16 u8 u8 t8 S8 | [k8 h16 h16 s8 h8 k16 k16 h8 s8 h8]7 k8 s16 s16 s8 s16 s16 Z4 S8 c8',
  echo: [['V1', 'P1', 16, 7, 0, 'vecho']],
};

/* STAGE 5 — "The Maw" (D minor, 150 bpm). Heat and a pounding heart: a tritone in the bass, the lead in short cries.  A 8 · B 8 */
const S5_A = 'Dm Dm Bb A Dm Dm Gm A';
const S5_B = 'Bb C Dm Dm Bb C A A';
const s5A = 'o5 d8 d8 f8 d8 a8 g8 f8 e8 | o5 d4 a4 g+4 a4 | o5 b-8 a8 g8 f8 g8 f8 e8 d8 | o5 c+4 e4 a4 r4 |' +
  'o5 d8 f8 a8 o6 d8 c+8 o5 a8 f8 a8 | o6 d4. e8 f4 d4 | o6 g8 f8 e8 d8 c8 o5 b-8 a8 g8 | o5 a2 c+4 e4 |';
const s5B = 'o6 d4. c8 o5 b-4 f4 | o6 c4. o5 b-8 a4 e4 | o5 f8 a8 o6 d8 f8 e8 d8 c+8 d8 | o6 a2 f4 d4 |' +
  'o6 d8 c8 o5 b-8 a8 b-8 o6 c8 d8 f8 | o6 e8 d8 c8 o5 b-8 a8 g8 e8 c8 | o5 c+8 e8 a8 o6 c+8 e8 c+8 o5 a8 e8 | o5 a2 g+4 e4 |';
const st5P1 = express('L @lead v13 ~2,5 ' + s5A + ' @leadS v13 ' + s5B);
const st5 = {
  t16: 6,
  P1: st5P1,
  P2: accomp(S5_A + ' ' + S5_B, sec([[8, ['F-F-F---F-F-F---', 'F---F-F-F---F-F-']], [8, ['0213243502132435', '0123454321012345']]]), { base: 50, vol: 7, mask: leadMask(st5P1, 6, 256), scale: D_MIN }),
  T: '@tbass q6 ' + bassline(S5_A + ' ' + S5_B, ['1-1-8-1-1-1-8-1-', '1-8-1-5-1-8-5-a-'], 38),
  V2: '@vpad ' + guide(S5_A + ' ' + S5_B, '1-------1-------', 62, 9),
  S: '@sbass v9 ' + gen(S5_A + ' ' + S5_B, '1..1..1.1..1..1.', 38),
  drums: 'L [K8 h8 s8 h8 K16 K16 h8 s8 o8]7 K8 s16 s16 s8 s16 s16 R4 S8 c8 | [K8 o8 s8 K8 K8 K16 h16 s8 h8]7 K8 B16 B16 B8 B16 B16 Z4 B8 c8',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* LAST BOSS — "The Gloom" (E minor, harmonic, 180 bpm). Slow-moving chords that swallow the beat, then the full fury.  A 8 · B 8 */
const B2_A = 'Em Em C B Em Em Am B';
const B2_B = 'C D Bm Em C Am F# B';
const b2A = 'o5 e4 b4 o6 c4 o5 b4 | o5 a8 g8 f+8 g8 e2 | o5 e8 g8 b8 o6 e8 d+8 o5 b8 a8 g8 | o5 f+2 d+4 b4 |' +
  'o5 e8 e8 g8 b8 o6 e8 d8 c8 o5 b8 | o6 c4 o5 b4 g4 e4 | o5 a8 o6 c8 e8 a8 g8 e8 c8 o5 a8 | o5 b2. r4 |';
const b2B = 'o6 e8 d8 c8 o5 b8 a8 g8 e8 g8 | o5 f+8 a8 o6 d8 f+8 e8 d8 o5 a8 f+8 | o5 b8 o6 d8 f+8 b8 a8 f+8 d8 o5 b8 | o5 e2 g4 b4 |' +
  'o6 c8 e8 g8 o7 c8 o6 b8 g8 e8 c8 | o6 a8 g8 f+8 e8 c8 o5 a8 o6 c8 e8 | o6 f+8 e8 d+8 c+8 d+8 f+8 a+8 o7 c+8 | o6 b2 d+4 f+4 |';
const b2P1 = express('L @lead v14 ~2,6 ' + b2A + ' @leadS v14 ' + b2B);
const boss2 = {
  t16: 5,
  P1: b2P1,
  P2: accomp(B2_A + ' ' + B2_B, sec([[8, ['F-------F---F---', 'F---F---F-F-F---']], [8, ['F-F-F-F-F-F-F-F-', 'F---F-F-F-F-F---']]]), { base: 52, vol: 7, mask: leadMask(b2P1, 5, 256), scale: E_MIN_H }),
  T: '@tbass q6 ' + bassline(B2_A, ['1-------5-------', '1---8---5---1---'], 40) + bassline(B2_B, ['1-1-1-8-1-1-8-1-', '1-1-8-1-5-5-1-a-'], 40),
  V2: '@vpad ' + guide(B2_A + ' ' + B2_B, '1-------1-------', 64, 9),
  S: '@sbass v10 ' + gen(B2_A, '1.......1.......', 40) + ' ' + gen(B2_B, '1.1.1.1.1.1.1.1.', 40),
  drums: 'L [K4 h8 B8 K8 h8 B8 h8]7 K8 B16 B16 B8 B16 B16 R4 B8 c8 | [K8 h8 B8 K8 K8 K16 h16 B8 h8]7 K8 B16 B16 B8 B16 B16 Z4 B8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* jingles */
// BEACON LIT — a climbing run into D major, the fire catching
const clear = {
  t16: 6, loop: false,
  P1: '@leadG v14 o5 a16 @lead o6 d16 f+16 a16 g8 f+8 e8 d8 c+8 e8 | @leadD o6 d4 a4 @lead o7 d4 r4',
  V1: '@vlead v10 o5 f+16 a16 o6 d16 f+16 e8 d8 c+8 o5 a8 a8 o6 c+8 | o5 a4 o6 f+4 a4 r4',
  P2: '@fw_add9 v9 =50 2 @fw_7 =57 2 | @fw_M =50 2 @fw_M v10 =50 4 r4',
  T: '@tbass q7 o2 d8 o3 d8 o2 a8 o3 a8 o2 g8 o3 g8 o2 a8 o3 a8 | o2 d4 a4 o3 d4 r4',
  V2: '@vpad v8 o4 f+1 | o4 f+4 a4 o5 d4 r4',
  S: '@sstab v9 o3 a8 r8 a8 r8 b8 r8 c+8 r8 | o3 d4 f+4 a4 r4',
  drums: 'k8 h8 s8 h8 k8 k16 k16 s8 h8 | k8 s8 s16 s16 s16 s16 c4 r4',
};
// MISS — the line slips down and the light goes out
const miss = {
  t16: 6, loop: false,
  P1: '@leadG v13 o5 a8 @lead g+8 g8 @leadF f+4. r8 d8 | @leadD o5 c+4 d4 r2',
  P2: '@fa_dim v8 =57 4. r8 r2 | r1',
  T: '@tbass o3 d8 c+8 c8 o2 b4. r8 b-8 | o2 a4 d4 r2',
  V1: '@vlead v10 o5 f8 e8 e-8 d4. r8 o4 b-8 | o4 a4 a4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
// CONTINUE? — a slow ticking four bars, round and round
const CN = 'Dm Gm F A';
const cnP1 = 'L @lead12 v11 o5 d4 f4 a4 f4 | o5 e4 g4 b-4 g4 | o5 f4 a4 o6 c4 o5 a4 | o5 e2 c+2';
const cont = {
  t16: 8,
  P1: cnP1,
  P2: accomp(CN, ['0-2-4-2-0-2-4-2-'], { base: 50, vol: 5, scale: D_MIN }),
  T: '@tbass q6 ' + bassline(CN, ['1---5---1---5---'], 38),
  V2: '@vpad v7 ' + gen(CN, '3-------5-------', 60),
  drums: '[x4 h4 x4 h4]4',
};
// GAME OVER — two bars that sink into D minor
const over = {
  t16: 8, loop: false,
  P1: express('@lead v12 ~3,4 o5 a4 g8 f8 e4 c+4 | o5 d1'),
  P2: '@ar_M v9 =57 2 @ar_M =57 2 | @fa_m v8 =50 1',
  T: '@tbass q7 o2 a2 e2 | o2 d1',
  V2: '@vpad v9 o4 c+2 e2 | o4 f1',
  S: '@slead v7 o3 a2 g2 | o3 f1',
  drums: 'T4 r4 T8 T8 T8 T8 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// name entry — F major, unhurried
const EN = 'F Dm Bb C F Dm Gm C';
const enP1 = 'L @lead12 v10 ~3,4 o5 a4. g8 f4 c4 | o5 d4 f8 a8 o6 c2 | o5 b-4. a8 g4 f4 | o5 g2. r4 | o5 a4. g8 f4 a4 | o6 c4 d8 c8 o5 a2 | o5 b-4 a8 g8 f4 d4 | o5 e2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 53, vol: 7, mask: leadMask(enP1, 8, 128), scale: F_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 41),
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// THE HEARTLIGHT RELIT — the title's tune in full light, ending on a long D
const acP1 = express('@lead v14 ~3,5 ' + ttA.replace(/o5 d2 r4 a8 o6 c\+8 \|$/, 'o5 d1'));
const allclear = {
  t16: 7, loop: false,
  P1: acP1,
  P2: accomp(TT_A, ['0123432101234543', '0213243502132435'], { base: 50, vol: 8, mask: leadMask(acP1, 7, 128), scale: D_MIN }),
  T: '@tbass q8 ' + bassline(TT_A, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 38),
  V2: '@vpad ' + guide(TT_A, '1-------1-------', 62, 9),
  S: '@sstab v9 ' + gen(TT_A, '..5...5...5...5.', 50),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 c1',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  jump: { A: '@sjump =60 14', pri: 1 },
  land: { N: '@sthud #11 5', pri: 0 },
  thud: { N: '@scrash v9 #9 10', B: '@stan v10 =36 8', pri: 1 },
  drop: { A: '@stone v7 =64 2 =60 4', pri: 0 },
  swim: { N: '@snoise v8 #5 10', pri: 0 },
  splash: { N: '@snoise #4 18', pri: 2 },
  throw: { N: '@sgust #2 14', B: '@stone v7 =72 2 =67 4', pri: 1 },
  empty: { A: '@sbeep v8 =48 4 r2 =48 4', pri: 1 },
  refill: { A: '@scoin v7 =79 2 =84 4', pri: 0 },
  creak: { N: '@sthud v6 #12 6', pri: 0 },
  crumble: { N: '@scrash v10 #8 14', pri: 1 },
  ignite: { N: '@sgust #1 16', A: '@szap v8 =72 8', pri: 2 },
  clank: { N: '@sthud v8 #4 4', pri: 0 },
  fizz: { N: '@snoise #1 20', pri: 1 },
  lantern: { A: '@scoin =72 3 =79 3 =84 3 =91 12', B: '@bell v10 =84 20', pri: 3 },
  gem: { A: '@scoin =88 3 =95 8', pri: 1 },
  biggem: { A: '@scoin =79 3 =84 3 =88 3 =91 3 =96 12', pri: 2 },
  heart: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  hurt: { A: '@sdie =67 20', N: '@scrash #6 10', pri: 4 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  stir: { N: '@drev #13 24', B: '@stone v8 =40 10 =39 20', pri: 3 },
  bat: { A: '@szap v7 =96 6', pri: 1 },
  flutter: { N: '@sthud v5 #2 3', pri: 0 },
  hiss: { N: '@snoise v6 #1 6', pri: 0 },
  banish: { A: '@scoin v9 =84 3 =79 3 =91 3 =96 10', N: '@snoise #1 12', pri: 2 },
  burn: { N: '@sgust #2 14', A: '@stone v9 =60 3 =55 8', pri: 2 },
  stomp: { A: '@stone =72 3 =79 8', N: '@sthud #8 4', pri: 2 },
  chain: { A: '@scoin =84 3 =88 3 =91 3 =96 12', pri: 3 },
  beacon: { A: '@scoin =60 4 =67 4 =72 4 =79 4 =84 4 =91 20', N: '@scrash v8 #2 30', pri: 5 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  boom: { N: '@scrash #10 30', B: '@stan =31 16', pri: 4 },
  roar: { N: '@drev #14 30', A: '@sdie v10 =48 30', pri: 3 },
};
window.FlareMusic = { insts: I, songs: { title, story, start, st1, st2, st3, st4, st5, boss1, boss2, clear, miss, cont, over, entry, allclear }, sfx: SFX };
})();
