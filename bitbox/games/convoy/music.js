/* CONVOY KING — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-convoy-spec.md §7.
   Channels: P1 lead · P2 rhythm guitar (power-chord arps) or arpeggios · T boogie bass · N/D drums · V1 harmonica / echo ·
   V2 pad or counter-line · S saw. The instrument bank and the arranging helpers are the series' (from ぺったんたたん！);
   the songs are CONVOY KING's own. Every song's channels must add up to the same length (tools/bitbox-music-check.js). */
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

const G_MAJ = [7, 9, 11, 0, 2, 4, 6], C_MAJ = [0, 2, 4, 5, 7, 9, 11], D_MAJ = [2, 4, 6, 7, 9, 11, 1];
const B_MIN = [11, 1, 2, 4, 6, 7, 9, 10], D_MIN = [2, 4, 5, 7, 9, 10, 0, 1], FS_MIN = [6, 8, 9, 11, 1, 2, 4, 5];
const EB_MAJ = [3, 5, 7, 8, 10, 0, 2], BB_MAJ = [10, 0, 2, 3, 5, 7, 9], C_HMIN = [0, 2, 3, 5, 7, 8, 11];
// the octave-down copy of a tune for the VRC6 / saw doubling
const down = s => s.replace(/o(\d)/g, (m, d) => 'o' + (+d - 1));

/* ---------------- CONVOY KING's own instruments ---------------- */
// the rock'n'roll rhythm guitar: a palm-muted power chord (root + fifth, then root + sixth: the 5-6 shuffle) as a one-frame arp
ins('pg5', { vol: [13, 12, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 2, 1, 0], arp: [0, 7, 12], arpLoop: 0, duty: [2, 1] });
ins('pg6', { vol: [13, 12, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 2, 1, 0], arp: [0, 9, 12], arpLoop: 0, duty: [2, 1] });
ins('pgm', { vol: [12, 11, 9, 8, 7, 6, 6, 5, 5, 4, 3, 2, 1, 0], arp: [0, 7], arpLoop: 0, duty: [1] });
// a harmonica (VRC6 pulse, narrow duty, a little scoop into each note) and a twangy lead with a bend
ins('harp', Object.assign(sus([6, 9, 11, 12, 12, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8], [5, 3, 1, 0]), { duty: [2, 2, 1], pit: [-10, 3, 3, 3, 1] }));
ins('twang', Object.assign(sus([14, 15, 13, 12, 11, 11, 10, 10, 10, 9, 9, 9, 8], [6, 4, 2, 0]), { duty: [2, 2, 1, 1], pit: [-20, 6, 6, 4, 4] }));
// the air horn (two VRC6 pulses a fifth apart) and the engine (a low saw growl)
ins('ahorn', Object.assign(sus([14, 15, 15, 14, 14, 13, 13, 13, 12], [8, 5, 2, 0]), { duty: [7, 7, 6], arp: [0, 7], arpLoop: 0 }));
ins('sgrowl', { vol: [10, 12, 12, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [0, 2, 0, -2], pitLoop: 0 });
ins('sbrake', { vol: [8, 10, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 1, 0, 1], arpLoop: 0, duty: [0] });

// the rhythm guitar: 8 eighths a bar, '5' power chord, '6' the sixth, '-' hold, '.' rest; the chord from the chart
function riff(chart, pats, base, vol) {
  const TL = timeline(chart); let out = ` v${vol || 9}`, cur = '';
  for (let bar = 0; bar < TL.length / 16; bar++) {
    const pat = (Array.isArray(pats) ? pats[bar % pats.length] : pats).replace(/\s/g, ''); let i = 0;
    while (i < 8) {
      const c = pat[i]; let m = 1; while (i + m < 8 && pat[i + m] === '-') m++;
      if (c === '.') { out += ' r8'; i++; continue; }
      const ch = TL[bar * 16 + i * 2], r = rootIn(ch, base), inst = c === '6' ? (ch.q === 'm' || ch.q === 'm7' ? 'pg5' : 'pg6') : c === 'm' ? 'pgm' : 'pg5';
      if (inst !== cur) { out += ` @${inst}`; cur = inst; }
      out += ` =${r} ${lenTok(m * 2)}`; i += m;
    }
  }
  return out;
}
// the boogie bass: walking eighths up the chord and back (1 3 5 6 b7 6 5 3; minor: 1 b3 5 b7 8 b7 5 b3)
function boogie(chart, base, alt) {
  const TL = timeline(chart); let out = '';
  for (let bar = 0; bar < TL.length / 16; bar++) for (let i = 0; i < 8; i++) {
    const ch = TL[bar * 16 + i * 2], r = rootIn(ch, base), minor = ch.q === 'm' || ch.q === 'm7';
    const deg = alt ? (minor ? [0, 0, 12, 0, 10, 0, 7, 3] : [0, 0, 12, 0, 9, 0, 7, 4]) : (minor ? [0, 3, 7, 10, 12, 10, 7, 3] : [0, 4, 7, 9, 10, 9, 7, 4]);
    out += ` =${r + deg[i]} 8`;
  }
  return out;
}
const A_MAJ = [9, 11, 1, 2, 4, 6, 8, 0, 7], E_MAJ = [4, 6, 8, 9, 11, 1, 3], E_MIN = [4, 6, 7, 9, 11, 0, 2, 3], G_MIX = [7, 9, 11, 0, 2, 4, 5, 6];
const C_MIN = [0, 2, 3, 5, 7, 8, 10, 11], B_MIN2 = [11, 1, 2, 4, 6, 7, 9, 10];

/* =====================================================================================================
   The songs of CONVOY KING: 80s trucker rock on the chip — a boogie bass in the triangle, the 5-6 shuffle on the pulse
   chords, a harmonica on the VRC6, the saw doubling the hooks; western gallops, a night-drive synth tune, a train shuffle.
   ===================================================================================================== */

/* TITLE — "Convoy King" (E major, 128 bpm). An anthem over the shuffle.   intro 2 · A 8 · B 8 → A */
const TI_I = 'E E', TI_A = 'E A E B E A B E', TI_B = 'C#m A E B C#m A F#m B';
const tiA = 'o5 b4. g+8 e4 b4 | o5 a4. b8 o6 c+4 e4 | o6 e4. d+8 e8 f+8 g+4 | o6 f+2 d+4 o5 b4 | o5 b4. g+8 e4 b4 | o6 c+4. d+8 e4 a4 | o6 g+4 f+8 e8 d+4 f+4 | o6 e2. r4 |';
const tiB = 'o6 e4 g+4 c+4 e4 | o6 c+4. o5 b8 a4 o6 c+4 | o5 b4 o6 e4 g+4 b4 | o6 a2 f+2 | o6 g+4. f+8 e4 c+4 | o6 e4. d+8 c+4 o5 a4 | o5 a4 b4 o6 c+4 e4 | o6 d+2 f+2 |';
const tiP1 = express(rest(2) + ' L @lead v13 ~2,5 ' + tiA + ' @lead v14 ' + tiB);
const title = {
  t16: 7,
  P1: tiP1,
  P2: '@pg5' + riff(TI_I, ['5-5-6-6-'], 52, 8) + ' L' + riff(TI_A + ' ' + TI_B, ['5-5-6-6-', '5-5-6-6-'], 52, 8),
  T: '@tbass q7' + boogie(TI_I, 40) + ' L' + boogie(TI_A + ' ' + TI_B, 40),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(TI_A, '1-------1-------', 62, 8) + ' @vlead v9 ' + down(tiB),
  S: '@sstab v9 ' + gen(TI_I, '....5.......5...', 40) + ' L @sstab v8 ' + gen(TI_A, '....5.......5...', 40) + ' @slead v9 ~3,6 ' + down(down(tiB)),
  drums: 'k8 k8 s8 k8 k8 k8 s8 s8 | k8 h8 s8 h8 R4 S8 c8 | L' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 o8 s8 h8 k8 k8 s8 o8]7 k8 s8 s16 s16 S8 t8 t8 u8 c8',
  echo: [['V1', 'P1', 9, 6, 0, 'vecho']],
};

/* STAGE START — the air horn and a two-bar rev */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 b8 r16 b16 o6 e4 d+8 e8 f+8 g+8 | o6 b2 g+4 r4',
  V1: '@vlead v11 o5 g+8 r16 g+16 b4 a8 b8 o6 c+8 d+8 | o6 e2 e4 r4',
  P2: '@fw_M v10 =52 2 =57 4 =59 4 | @fw_M =52 2 r2',
  T: '@tbass q7 o2 e8 r8 e8 r8 a8 r8 b8 r8 | o2 e4 o3 e4 r2',
  S: '@sgrowl v12 o2 e8 r8 e8 r8 a8 r8 b8 r8 | o2 e2 r2',
  drums: 'k8 k8 s8 h8 k16 k16 s8 S8 S8 | c4 k4 r2',
};

/* STAGE 1 — "Route 99" (A major, 150 bpm). A twelve-bar boogie, twice (the second time the harmonica answers), and a
   bridge.   intro 2 · A 12 · A' 12 · B 8 → A */
const R1_I = 'A E', R1_A = 'A A A A7 D D A A E D A E', R1_B = 'D E A F#m D E A E';
const r1a = 'r8 e8 a8 b8 o6 c+4 o5 a8 e8 | o5 g8 a8 r8 e8 a4. r8 | r8 e8 a8 b8 o6 c+8 e8 c+8 o5 a8 | o5 b8 a8 g8 e8 g4 a8 r8 |' +
  'r8 f+8 a8 o6 d8 f+4 d8 o5 a8 | o5 b8 a8 f+8 d8 f+4. r8 | r8 e8 a8 b8 o6 c+4 e8 c+8 | o5 a2 r4 e8 g8 |' +
  'o5 g+8 b8 o6 e8 g+8 f+8 e8 d8 c+8 | o5 d8 f+8 a8 o6 d8 c+8 o5 b8 a8 f+8 | o5 e8 a8 o6 c+8 e8 a8 g8 e8 c+8 | o5 b4 g+8 e8 b4 r4 |';
const r1b = 'o5 a8 o6 c+8 e8 c+8 a4 e8 c+8 | o6 c8 c+8 o5 a8 e8 g4 a4 | o5 e8 a8 o6 c+8 e8 a8 b8 o7 c+8 e8 | o7 d8 c+8 o6 b8 a8 g8 e8 c+8 e8 |' +
  'o5 f+8 a8 o6 d8 f+8 a4 f+8 d8 | o6 c8 o5 b8 a8 f+8 d4 r4 | o5 e8 a8 o6 c+8 e8 a8 g+8 a8 b8 | o6 a2 r4 o5 e8 g8 |' +
  'o5 g+8 b8 o6 e8 g+8 b4 g+8 e8 | o6 f+8 d8 o5 a8 f+8 d4 f+8 a8 | o5 e8 a8 o6 c+8 e8 d8 c+8 o5 b8 a8 | o5 b4. g+8 e4 r4 |';
const r1c = 'o5 f+4. e8 d4 f+4 | o5 g+4. f+8 e4 g+4 | o5 a4 o6 c+8 e8 a4 g+8 f+8 | o6 f+2. e8 c+8 | o5 a4. f+8 d4 f+8 a8 | o5 b4. g+8 e4 g+8 b8 | o6 c+8 o5 b8 a8 g+8 a8 b8 o6 c+8 e8 | o6 e2 o5 b4 g+4 |';
const R1_ALL = R1_A + ' ' + R1_A + ' ' + R1_B;
const st1P1 = express(rest(2) + ' L @lead v13 ~2,6 ' + r1a + ' @lead12 v11 ' + r1b + ' @lead v13 ' + r1c);
const st1 = {
  t16: 6,
  P1: st1P1,
  P2: '@pg5' + riff(R1_I, ['5-5-6-6-'], 45, 9) + ' L' + riff(R1_ALL, ['5-5-6-6-', '5-5-6-6-', '5-5-6-6-', '5-6-5-6-'], 45, 9),
  T: '@tbass q7' + boogie(R1_I, 33) + ' L' + boogie(R1_ALL, 33),
  V1: rest(2) + ' L ' + rest(12) + ' @harp v10 ~4,5 ' + down(r1a).replace(/r8 e8 a8 b8/g, 'r8 c+8 e8 g+8') + ' ' + rest(8),
  V2: rest(2) + ' L @vpad ' + guide(R1_A, '1-------1-------', 62, 7) + ' ' + rest(12) + ' @vlead v9 ' + down(r1c),
  S: '@sstab v8 ' + gen(R1_I, '....5.......5...', 45) + ' L @sstab v8 ' + gen(R1_A + ' ' + R1_A, '....5.......5...', 45) + ' @slead v9 ~3,6 ' + down(down(r1c)),
  drums: 'k8 h8 s8 h8 k8 k8 s8 h8 | k8 h8 s8 s16 s16 R4 S8 c8 | L' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]11 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 h16 h16 s8 h8 k8 k16 h16 s8 o8]11 k8 s8 s16 s16 s8 t8 t8 u8 c8 |' +
    '[k8 o8 s8 h8 k8 k8 s8 o8]7 k8 s16 s16 s8 s16 s16 S8 S8 R4',
  echo: [['V1', 'P1', 9, 6, 0, 'vecho']],
};
st1.echo = [];   // the harmonica answers in V1 in the second chorus (no echo over it)

/* STAGE 2 — "Canyon Pass" (D minor, 150 bpm). A western gallop with a trumpet tune, the bridge on the iron girders.
   intro 2 · A 8 · B 8 · A 8 → A */
const R2_I = 'Dm Dm', R2_A = 'Dm C Bb A Dm C Bb|A Dm', R2_B = 'Gm Dm A Dm Gm Dm Bb A';
const r2a = 'o5 d4. a8 a4 g8 f8 | o5 e4. g8 g4 f8 e8 | o5 d4 f8 a8 o6 d4 c8 o5 b-8 | o5 a2 c+4 e4 | o5 d4. a8 a4 o6 d8 c8 | o6 c4. o5 g8 g4 a8 b-8 | o5 a8 g8 f8 e8 c+8 e8 g8 b-8 | o5 a4 f4 d2 |';
const r2b = 'o5 g8 a8 b-8 o6 d8 g4 f8 d8 | o6 f4. e8 d4 o5 a4 | o5 c+8 e8 a8 o6 c+8 e4 c+8 o5 a8 | o6 d2. r4 | o6 g4. f8 d4 o5 b-4 | o5 a4. f8 d4 f4 | o5 b-4 o6 d4 f4 d4 | o6 e2 c+4 o5 a4 |';
const R2_ALL = R2_A + ' ' + R2_B + ' ' + R2_A;
const st2P1 = express(rest(2) + ' L @lead v13 ~3,5 ' + r2a + ' @lead v14 ' + r2b + ' @lead12 v12 ' + r2a);
const D_MIN2 = [2, 4, 5, 7, 9, 10, 0, 1];
const st2 = {
  t16: 6,
  P1: st2P1,
  P2: accomp(R2_I + ' ' + R2_ALL, sec([[2, ['F-FF-FF-FF-FF-FF']], [8, ['0-120-12F-FF-FF-', '0-123-21F-FF-F--']], [8, ['F-FF-FF-FF-FF-FF']], [8, ['0-120-12F-FF-FF-', '0-123-21F-FF-F--']]]), { base: 50, vol: 7, mask: leadMask(st2P1, 6, 26 * 16), scale: D_MIN2, from: 32 }),
  T: '@tbass q7 ' + bassline(R2_I + ' ' + R2_ALL, ['1-115-551-115-55', '1-118-885-551-1a'], 33),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(R2_A, '1-------1-------', 62, 8) + ' @vlead v10 ' + down(r2b) + ' @vpad ' + guide(R2_A, '1---1---1---1---', 62, 7),
  S: '@sstab v9 ' + gen(R2_I + ' ' + R2_A, '1..1..1.1..1..1.', 45) + ' @slead v9 ~3,6 ' + down(down(r2b)) + ' @sstab v9 ' + gen(R2_A, '1..1..1.1..1..1.', 45),
  drums: 'k8 h16 h16 k8 h16 h16 k8 h16 h16 k8 h16 h16 | k8 h16 h16 k8 h16 h16 R4 S8 c8 | L' +
    '[k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h16 h16]7 k8 h16 h16 s8 s16 s16 S8 S8 S8 c8 |' +
    '[k8 o16 h16 s8 h16 h16 k8 k16 h16 s8 o16 h16]7 k8 s16 s16 s8 s16 s16 t8 t8 u8 c8 |' +
    '[k8 h16 h16 s8 h16 h16 k8 h16 h16 s8 h16 h16]7 k8 h16 h16 s8 s16 s16 S8 S8 R4',
  echo: [['V1', 'P1', 9, 6, 0, 'vecho']],
};

/* STAGE 3 — "Neon Nights" (E minor, 150 bpm). The interstate after dark: sixteenth arpeggios, an octave bass, a lead
   that climbs into the B section.   intro 2 · A 8 · B 8 · A 8 → A */
const R3_I = 'Em Em', R3_A = 'Em C G D Em C D D', R3_B = 'Am Em C G Am Em B B';
const r3a = 'o5 e8 g8 b8 o6 e8 d4 o5 b4 | o5 c8 e8 g8 o6 c8 o5 b4 g4 | o5 d8 g8 b8 o6 d8 e8 d8 o5 b8 g8 | o5 a2 f+4 d4 | o5 e8 g8 b8 o6 e8 g4 f+8 e8 | o6 e4. d8 c4 o5 g4 | o5 a8 b8 o6 c8 d8 e8 d8 c8 o5 b8 | o5 a2. r4 |';
const r3b = 'o6 c4. o5 b8 a4 o6 e4 | o5 b2 g4 e4 | o6 c4. d8 e4 g4 | o6 d2 o5 b2 | o6 e4. d8 c4 o5 a4 | o5 b4. a8 g4 e4 | o5 f+4 a4 b4 o6 d+4 | o6 f+2 d+2 |';
const R3_ALL = R3_A + ' ' + R3_B + ' ' + R3_A;
const st3P1 = express(rest(2) + ' L @lead v13 ~2,6 ' + r3a + ' @leadA v14 ' + r3b + ' @lead12 v12 ' + r3a);
const st3 = {
  t16: 6,
  P1: st3P1,
  P2: accomp(R3_I + ' ' + R3_ALL, sec([[2, ['0123454321012345']], [24, ['0123454321012345', '0213243502132435', '0123454321023454', '0123450123432101']]]), { base: 52, vol: 7, mask: leadMask(st3P1, 6, 26 * 16), scale: E_MIN, from: 32 }),
  T: '@tbass q6 ' + bassline(R3_I + ' ' + R3_ALL, ['1-8-1-8-1-8-1-8-', '1-8-1-8-5-8-1-a-'], 28),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(R3_A, '1-------1-------', 62, 8) + ' @vlead v10 ' + down(r3b) + ' @vpad ' + guide(R3_A, '1---1---1---1---', 62, 8),
  S: '@sbass v10 ' + bassline(R3_I + ' ' + R3_ALL, ['1.1.1.1.1.1.1.1.', '1.1.1.1.5.5.8.8.'], 40),
  drums: 'k8 h8 k8 h8 k8 h8 k8 h8 | k8 h8 k8 h8 R4 S8 c8 | L' +
    '[k8 h8 s8 h8 k8 h8 s8 h8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8 |' +
    '[k8 o8 s8 o8 k8 o8 s8 o8]7 k8 s8 s16 s16 S8 t8 t8 u8 c8 |' +
    '[k8 h8 s8 h8 k8 k16 h16 s8 h8]7 k8 h8 s8 h8 s16 s16 S8 R4',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};

/* STAGE 4 — "Rail Run" (G mixolydian, 150 bpm). A train shuffle: sixteenth chugs, a harmonica tune, the boogie bass.
   intro 2 · A 8 · B 8 → A */
const R4_I = 'G G', R4_A = 'G F C G G F D D', R4_B = 'C G C G Em C D D';
const r4a = 'o5 g8 b8 o6 d8 o5 b8 g4 f8 d8 | o5 c8 f8 a8 f8 c4 d8 f8 | o5 e8 g8 o6 c8 o5 g8 e4 c8 e8 | o5 d4 g4 b4 g4 | o5 g8 b8 o6 d8 e8 f8 e8 d8 o5 b8 | o6 c8 o5 a8 f8 a8 o6 c4 o5 a4 | o5 a8 o6 d8 f+8 a8 f+8 d8 o5 a8 f+8 | o5 a2 d4 f+4 |';
const r4b = 'o6 e4. d8 c4 e4 | o6 d4. c8 o5 b4 g4 | o5 e8 g8 o6 c8 e8 g4 e4 | o6 d2. r4 | o5 b4. a8 g4 e4 | o5 g4. a8 b4 o6 c4 | o6 d8 e8 f+8 e8 d8 c8 o5 b8 a8 | o5 f+2 a2 |';
const R4_ALL = R4_A + ' ' + R4_B;
const st4P1 = express(rest(2) + ' L @lead v12 ~3,5 ' + r4a + ' @lead v13 ' + r4b);
const st4 = {
  t16: 6,
  P1: st4P1,
  P2: '@pg5' + riff(R4_I, ['5-5-6-6-'], 43, 8) + ' L' + riff(R4_ALL, ['5-5-6-6-', '5-6-5-6-'], 43, 8),
  T: '@tbass q7' + boogie(R4_I, 31) + ' L' + boogie(R4_ALL, 31),
  V1: rest(2) + ' L @harp v11 ~5,5 ' + r4a.replace(/o5 g8 b8 o6 d8 o5 b8 g4 f8 d8/, 'o5 r8 b8 o6 d8 o5 b8 g4 f8 d8') + ' ' + rest(8),
  V2: rest(2) + ' L ' + rest(8) + ' @vpad ' + guide(R4_B, '1-------1-------', 62, 8),
  S: '@sstab v8 ' + gen(R4_I + ' ' + R4_ALL, '....5.......5...', 43),
  drums: '[k16 h16 s16 h16]8 | L [k16 h16 s16 h16 k16 h16 s16 h16 k16 h16 s16 h16 k16 k16 s16 o16]7 k16 h16 s16 h16 s16 s16 s16 s16 S8 S8 S8 c8 |' +
    '[k16 h16 s16 h16 k16 h16 s16 h16 k16 h16 s16 h16 k16 k16 s16 o16]7 x8 x8 x8 x8 t8 u8 R4',
  echo: [],
};

/* STAGE 5 — "Jackal's Den" (C minor, 150 bpm). Heavy: saw power chords, a pedal bass, the big kick and snare.
   intro 2 · A 8 · B 8 → A */
const R5_I = 'Cm Cm', R5_A = 'Cm Ab Bb Cm Cm Ab G G', R5_B = 'Fm Cm Ab Eb Fm Cm G G';
const r5a = 'o5 c4 e-8 g8 o6 c4 o5 b-8 g8 | o5 a-4. g8 f4 e-4 | o5 f8 g8 a-8 b-8 o6 d4 c8 o5 b-8 | o5 g2. r4 | o5 c4 e-8 g8 o6 c4 e-4 | o6 e-4. c8 o5 a-4 f4 | o5 g8 b8 o6 d8 f8 e-8 d8 c8 o5 b8 | o5 g2 b4 o6 d4 |';
const r5b = 'o6 c4. o5 a-8 f4 a-4 | o5 g4. e-8 c4 e-4 | o5 a-4 o6 c4 e-4 a-4 | o6 g2 e-2 | o6 f4. e-8 c4 o5 a-4 | o5 g4. f8 e-4 c4 | o5 b4 o6 d4 f4 a-4 | o6 g2 b2 |';
const R5_ALL = R5_A + ' ' + R5_B;
const st5P1 = express(rest(2) + ' L @lead v13 ~3,5 ' + r5a + ' @leadA v14 ' + r5b);
const st5 = {
  t16: 6,
  P1: st5P1,
  P2: '@pgm' + riff(R5_I, ['m-m-m-mm'], 48, 9) + ' L' + riff(R5_ALL, ['m-m-m-mm', 'm-mmm-m-'], 48, 9),
  T: '@tbass q6 ' + bassline(R5_I + ' ' + R5_ALL, ['1.11.11.1.11.11.', '1.11.11.8.88.5a.'], 28),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(R5_A, '1-------1-------', 62, 9) + ' @vlead v10 ' + down(r5b),
  S: '@sgrowl v12 ' + gen(R5_I + ' ' + R5_ALL, '1-----1-1-----1-', 36),
  drums: 'K8 r8 B8 r8 K8 K8 B8 r8 | K8 r8 B8 B16 B16 R4 B8 c8 | L' +
    '[K8 h8 B8 h8 K8 K8 B8 h8]7 K8 h8 B8 h8 B16 B16 B16 B16 B8 c8 |' +
    '[K8 o8 B8 h8 K8 K16 K16 B8 o8]7 K8 B16 B16 B8 B16 B16 t8 u8 R4',
  echo: [['V1', 'P1', 9, 6, 0, 'vecho']],
};

/* WARNING — two bars of siren over the heavy kick */
const warning = {
  t16: 6, loop: false,
  P1: '@lead v13 [o6 d4 o5 a+4]4',
  V1: '@vlead v10 [o5 d4 o4 a+4]4',
  T: '@tbass [o2 b8 r8]8',
  drums: '[K8 r8 B8 r8]4',
};

/* BOSS — "Road Rage" (B minor, 180 bpm).   intro 2 · A 8 · B 8 → A */
const BS_I = 'Bm Bm', BS_A = 'Bm G A F#m Bm G A A', BS_B = 'Em Bm G F# Em Bm G F#';
const bsa = 'o5 f+8 b8 o6 d8 f+8 e8 d8 c+8 o5 b8 | o5 g8 b8 o6 d8 g8 f+8 e8 d8 o5 b8 | o5 a8 o6 c+8 e8 a8 g8 e8 c+8 o5 a8 | o5 f+4 a4 o6 c+4 f+4 | o6 f+4. e8 d4 f+4 | o6 g4. f+8 e4 d4 | o6 c+8 d8 e8 f+8 g8 f+8 e8 c+8 | o6 e2 c+2 |';
const bsb = 'o5 b4 o6 e4 g4 b4 | o6 a2 f+2 | o6 g4. f+8 e4 d4 | o6 c+2 o5 a+2 | o5 g8 b8 o6 e8 g8 b4 a4 | o6 f+4. e8 d4 c+4 | o6 d8 e8 f+8 g8 a8 g8 f+8 e8 | o6 f+2 e4 c+4 |';
const BS_ALL = BS_A + ' ' + BS_B;
const bsP1 = express(rest(2) + ' L @lead v13 ~2,6 ' + bsa + ' @lead v14 ' + bsb);
const boss = {
  t16: 5,
  P1: bsP1,
  P2: accomp(BS_I + ' ' + BS_ALL, sec([[2, ['0123454321012345']], [8, ['0123454321012345', '0213243502132435']], [8, ['F---F--.F-F-F---', 'F-F-F--.F---F-F-']]]), { base: 47, vol: 6, mask: leadMask(bsP1, 5, 18 * 16), scale: B_MIN2, from: 32 }),
  T: '@tbass q8 ' + bassline(BS_I + ' ' + BS_ALL, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 35),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(BS_A, '1-------1-------', 62, 8) + ' @vlead v10 ' + down(bsb),
  S: '@sbass v12 ' + bassline(BS_I + ' ' + BS_ALL, ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'], 47),
  drums: 'K8 B8 K8 B8 K8 B8 K8 B8 | R2 B8 B8 B8 c8 | L' +
    '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 s16 s16 S16 S16 S8 c8 |' +
    '[K8 h8 B8 k8 K8 h8 B8 o8]7 K8 s16 s16 B8 s16 s16 B8 B8 B8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* FINAL BOSS — "King against King" (E minor, 180 bpm), a Neapolitan F in the B section.   intro 2 · A 8 · B 8 → A */
const FN_I = 'Em Em', FN_A = 'Em D C B Em D C B', FN_B = 'Am Em F B Am Em C B';
const fna = 'o5 e4 g4 b4 o6 e4 | o6 f+4. e8 d4 o5 a4 | o5 g4. a8 b4 o6 c4 | o6 d+2 o5 b2 | o6 e4. f+8 g4 b4 | o6 a4. g8 f+4 d4 | o6 e8 f+8 g8 e8 c8 e8 g8 o7 c8 | o6 b2 f+4 d+4 |';
const fnb = 'o6 c4. o5 b8 a4 e4 | o5 g4. f+8 e4 b4 | o5 a4. o6 c8 f4 a4 | o6 f+2 d+2 | o6 e4. d8 c4 o5 a4 | o5 b4. a8 g4 e4 | o5 g8 a8 b8 o6 c8 d8 e8 f+8 g8 | o6 f+2 d+4 o5 b4 |';
const FN_ALL = FN_A + ' ' + FN_B;
const fnP1 = express(rest(2) + ' L @lead v14 ~2,6 ' + fna + ' @leadA v14 ' + fnb);
const final = {
  t16: 5,
  P1: fnP1,
  P2: accomp(FN_I + ' ' + FN_ALL, sec([[2, ['F-F-F-F-F-F-F-F-']], [8, ['0123454321012345', '0213243502132435']], [8, ['0123454321023454', '0123450123432101']]]), { base: 52, vol: 6, mask: leadMask(fnP1, 5, 18 * 16), scale: E_MIN, from: 32 }),
  T: '@tbass q8 ' + bassline(FN_I + ' ' + FN_ALL, ['1.11.11.1.11.11.', '1.11.11.8.88.5a.'], 28),
  V1: '',
  V2: rest(2) + ' L @vpad ' + guide(FN_A, '1-------1-------', 62, 9) + ' @vlead v11 ' + down(fnb),
  S: '@sgrowl v13 ' + gen(FN_I + ' ' + FN_ALL, '1-----1-1-----1-', 40),
  drums: 'K8 K8 B8 K8 K8 K8 B8 B8 | R2 B8 B8 B8 c8 | L' +
    '[K8 h8 B8 h8 K8 K8 B8 h8]7 K8 h8 B8 h8 B16 B16 B16 B16 B8 c8 |' +
    '[K8 o8 B8 o8 K8 K16 K16 B8 o8]7 K8 B16 B16 B8 t8 t8 u8 u8 c8',
  echo: [['V1', 'P1', 8, 7, 0, 'vecho']],
};

/* STAGE CLEAR — a two-bar shout in A */
const clear = {
  t16: 6, loop: false,
  P1: '@leadG v14 o5 e16 @lead a16 o6 c+16 e16 d8 c+8 @leadD o5 b4 @lead a8 e8 | o5 f+8 a8 g+8 b8 @leadD a4 r4',
  V1: '@vlead v10 o5 c+16 e16 a16 o6 c+16 o5 b8 a8 g+4 e8 c+8 | o5 d8 f+8 e8 g+8 e4 r4',
  P2: '@fw_M v9 =57 1 | @fw_M =62 4 @fw_7 =64 4 @fw_M v10 =57 4 r4',
  T: '@tbass q7 o2 a8 o3 a8 e8 c+8 o2 a8 o3 c+8 e8 g+8 | o3 d8 o2 d8 e8 o3 e8 o2 a8 o3 a8 r4',
  S: '@sgrowl v11 o2 a4 r4 a4 r4 | o2 d4 e4 a4 r4',
  drums: 'k8 h8 s8 h8 k8 k16 k16 s8 h8 | k8 s8 s16 s16 s16 s16 c4 r4',
};
// MISS — the rig skids: a line that slips down and sags
const miss = {
  t16: 6, loop: false,
  P1: '@leadG v13 o5 g8 @lead f+8 f8 @leadF e4. r8 o4 b8 | @leadD o4 a+4 b4 r2',
  P2: '@fa_dim v8 =58 4. r8 r2 | r1',
  T: '@tbass o3 e8 d+8 d8 c+4. r8 o2 b8 | o2 f+4 e4 r2',
  V1: '@vlead v10 o4 b8 a+8 a8 g+4. r8 f+8 | o4 e4 d+4 r2',
  drums: 'r2 r4 s16 s16 S8 | k4 r4 r2',
};
// CONTINUE — static on the CB and a slow heartbeat under the count
const cont = {
  t16: 8, loop: false,
  P1: '@vecho v8 o5 e8 r8 r4 e8 r8 r4 | o5 d+8 r8 r4 d+8 r8 r4 | o5 d8 r8 r4 d8 r8 r4 | o5 c+8 r8 r4 c+8 r8 r4',
  T: '@tbass [o2 e8 r8 r4 r2]2 [o2 d8 r8 r4 r2]2',
  drums: '[k8 k8 r4 r2]4',
};
// GAME OVER — two bars in E minor
const overP1 = express('@lead v12 ~3,4 o5 b4 a8 g8 f+4 d+4 | o5 e1');
const over = {
  t16: 8, loop: false,
  P1: overP1,
  P2: '@ar_m v9 =52 2 @ar_M =59 2 | @fa_m v8 =52 1',
  T: '@tbass q7 o2 e2 b2 | o2 e1',
  V2: '@vpad v9 o4 g2 f+2 | o4 g1',
  S: '@slead v7 o3 e2 d+2 | o3 e1',
  drums: 'T4 r4 T8 T8 T8 T8 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// NAME ENTRY — calm, on the CB at night (E-flat major, 112 bpm)
const EN = 'Ebmaj7 Cm7 Abmaj7 Bb Ebmaj7 Cm7 Fm7 Bb';
const enP1 = 'L @lead12 v10 ~3,4 o5 g4. f8 e-4 d4 | o5 c4 e-8 g8 b-2 | o5 a-4. g8 f4 e-4 | o5 f2. r4 | o5 g4. f8 e-4 g4 | o5 b-4 o6 c8 o5 b-8 g2 | o5 a-4 g8 f8 e-4 c4 | o5 d2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 51, vol: 7, mask: leadMask(enP1, 8, 128), scale: EB_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 34),
  V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
// THE STORY — "Hope Springs" (D major, 112 bpm), a country ballad with a harmonica
const SY = 'D G D A D G A D';
const syA = 'o5 f+4. e8 d4 f+4 | o5 g4. a8 b4 g4 | o5 a4. f+8 d4 e8 f+8 | o5 e2. r4 | o5 f+4. e8 d4 a4 | o5 b4. a8 g4 b4 | o5 a4 g8 f+8 e4 c+4 | o5 d2. r4 |';
const story = {
  t16: 8,
  P1: 'L @harp v11 ~4,5 ' + syA,
  P2: accomp(SY, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 6, scale: D_MAJ, lift: 1 }),
  T: '@tbass q8 ' + bassline(SY, ['1---5---1---5---', '1---5---8---a---'], 38),
  V2: '@vpad ' + guide(SY, '1-------1-------', 62, 7),
  drums: '[k4 h8 h8 x4 h8 h8]7 k4 h8 h8 x8 x8 c4',
};
// ENDING — the ballad again with the whole band
const ending = {
  t16: 7,
  P1: express('L @lead v13 ~3,5 ' + syA),
  P2: accomp(SY, ['0123454321012345', '0213243502132435'], { base: 50, vol: 7, scale: D_MAJ }),
  T: '@tbass q7' + boogie(SY, 38),
  V1: 'L @harp v9 ~4,5 ' + down(syA),
  V2: '@vpad ' + guide(SY, '1-------1-------', 62, 8),
  S: '@sstab v8 ' + gen(SY, '....5.......5...', 50),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8',
};
// ALL CLEAR — the title's hook, ending on a long E
const acP1 = express('@lead v14 ~3,5 ' + tiA.replace(/o6 e2\. r4 \|$/, 'o6 e1'));
const allclear = {
  t16: 7, loop: false,
  P1: acP1,
  P2: '@pg5' + riff(TI_A, ['5-5-6-6-'], 52, 9),
  T: '@tbass q7' + boogie(TI_A, 40),
  V2: '@vpad ' + guide(TI_A, '1-------1-------', 62, 9),
  S: '@sstab v9 ' + gen(TI_A, '....5.......5...', 40),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 c1',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};
// TRAINING — the boogie without the tune
const train = {
  t16: 6,
  P1: 'L @harp v9 ~4,5 ' + r1a,
  P2: 'L @pg5' + riff(R1_A, ['5-5-6-6-'], 45, 8),
  T: 'L @tbass q7' + boogie(R1_A, 33),
  drums: 'L [k8 h8 s8 h8 k8 k8 s8 h8]11 k8 h8 s8 h8 s16 s16 s16 s16 S8 c8',
};

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  warn: { A: '@sbeep =88 5 r4 =88 5 r4 =88 5', pri: 3 },
  tally: { A: '@scoin =84 3 =91 8', pri: 2 },
  stamp: { N: '@sthud #2 6', A: '@stan v12 =40 8', pri: 3 },
  // the road
  scrape: { N: '@snoise v7 #1 6', pri: 0 },
  screech: { B: '@sbrake v8 =91 10', pri: 1 },
  crash: { N: '@scrash #3 30', A: '@sdie =60 26', pri: 5 },
  hurt: { N: '@scrash v12 #5 12', A: '@stone v11 =55 3 =48 8', pri: 3 },
  lash: { N: '@snoise #7 6', A: '@sbeep v9 =84 3', pri: 2 },
  throw: { N: '@snoise v8 #6 8', pri: 1 },
  fire: { N: '@scrash v10 #8 16', pri: 2 },
  gun: { N: '@sthud #4 4 @sthud #4 4 @sthud #4 4', pri: 1 },
  harpoon: { A: '@szap =67 8', N: '@sthud #6 4', pri: 2 },
  snap: { A: '@stone =91 2 =79 4', N: '@snoise #2 6', pri: 3 },
  rev: { B: '@sgrowl =31 8 =33 8 =36 12', pri: 2 },
  clank: { A: '@stone v10 =74 2 =62 5', N: '@sthud #6 4', pri: 2 },
  ram: { N: '@scrash #4 14', A: '@stan v12 =36 10', pri: 3 },
  smash: { N: '@scrash #5 12', A: '@stone v11 =67 2 =74 2 =79 6', pri: 3 },
  smashBig: { N: '@scrash #3 22', A: '@stone =55 2 =67 2 =79 2 =86 10', pri: 4 },
  bonk: { A: '@stone v9 =84 3', pri: 0 },
  thud: { N: '@sthud #1 10', A: '@stan v12 =33 10', pri: 3 },
  item: { A: '@scoin =79 3 =83 3 =86 3 =91 12', pri: 3 },
  fill: { A: '@sbeep v7 =84 2', pri: 0 },
  star: { A: '@scoin =84 3 =91 8', pri: 2 },
  hitch: { A: '@stone =55 3 =60 3 =67 3 =72 10', N: '@sthud #3 6', pri: 4 },
  blast: { N: '@scrash #2 36', A: '@sdie v12 =48 20', pri: 4 },
  ting: { A: '@scoin v10 =96 2 =100 6', pri: 2 },
  horn: { A: '@ahorn =64 30', B: '@ahorn =60 30', pri: 3 },
  spray: { N: '@snoise v9 #1 40', pri: 3 },
  magnet: { A: '@szap =48 10 =52 10 =55 20', pri: 3 },
  drop: { A: '@stone =60 3 =55 6', N: '@sthud #6 4', pri: 2 },
  bossdie: { N: '@scrash #2 60', A: '@sdie =55 50', pri: 5 },
  jump: { A: '@sjump =55 20', B: '@sgrowl =31 20', pri: 3 },
  flame: { N: '@snoise v11 #3 30', pri: 2 },
};
window.ConvoyMusic = { insts: I, songs: { title, start, st1, st2, st3, st4, st5, warning, boss, final, clear, miss, cont, over, entry, story, ending, allclear, train }, sfx: SFX };
})();
