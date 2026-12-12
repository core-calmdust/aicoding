/* DEMOLITION DROP — music and sound effects (BITBOX chip: 2A03 + VRC6). All songs are new; the instruments and the
   arranging helpers are the house set shared with ぺったんたたん！ (claude/bitbox-spec.md §4).
   Channels: P1 lead · P2 written-out accompaniment · T bass · N/D drums · V1 echo · V2 pad or harmony · S saw. */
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
   The songs of DEMOLITION DROP — all new. Late-80s arcade action: driving eighth-note bass, a lead that rides on top
   of the chords, written-out accompaniment that answers it (the house arranging helpers above), the saw stabbing
   the off-beats. Every song is built by band(): an intro, then sections of 8 bars, looping after the intro.
   ===================================================================================================== */
const SC = {
  Am: [9, 11, 0, 2, 4, 5, 7, 8], Em: [4, 6, 7, 9, 11, 0, 2, 3], F: [5, 7, 9, 10, 0, 2, 4], Dm: [2, 4, 5, 7, 9, 10, 0, 1],
  Gmix: [7, 9, 11, 0, 2, 4, 5, 6], Cm: [0, 2, 3, 5, 7, 8, 10, 11], Bm: [11, 1, 2, 4, 6, 7, 9, 10], Fm: [5, 7, 8, 10, 0, 1, 3, 4],
  Bb: [10, 0, 2, 3, 5, 7, 9], D: [2, 4, 6, 7, 9, 11, 1],
};
const down = s => s.replace(/o(\d)/g, (m, d) => 'o' + (+d - 1));
const nbars = c => bars(c).length;
// o: { t16, scale, acc (accompaniment base), bass (bass base), intro: { c, m, acc, bass, dr }, secs: [{ c, m, ins, v, acc, bass, dr, fill, saw, pad }] }
function band(o) {
  const I0 = o.intro, nI = nbars(I0.c), allC = [I0.c].concat(o.secs.map(s => s.c)).join(' '), nAll = nbars(allC);
  const lead = '@leadS v12 ' + I0.m + ' L ' + o.secs.map(s => `@${s.ins || 'lead'} v${s.v || 13} ${s.vib || '~2,6'} ${s.m}`).join(' ');
  const P1 = express(lead);
  const P2 = accomp(allC, sec([[nI, I0.acc]].concat(o.secs.map(s => [nbars(s.c), s.acc]))), { base: o.acc, vol: 7, mask: leadMask(P1, o.t16, nAll * 16), scale: o.scale, from: nI * 16 });
  const T = '@tbass q8 ' + bassline(I0.c, I0.bass, o.bass) + o.secs.map(s => bassline(s.c, s.bass, o.bass)).join('');
  const sawOf = s => s.saw === 'lead' ? ' @slead v10 ~3,6 ' + down(s.m) : s.saw === 'bass' ? ' @sbass v9 ' + gen(s.c, '1.1.1.1.1.1.1.1.', o.bass + 7) : s.saw === 'rest' ? rest(nbars(s.c)) : ' @sstab v8 ' + gen(s.c, '..5...5...5..5..', o.acc + 1);
  const S = ' @sstab v8 ' + gen(I0.c, '..5...5...5..5..', o.acc + 1) + o.secs.map(sawOf).join('');
  const padOf = s => s.pad === 'lead' ? ' @vlead v9 ' + down(s.m) : s.pad === 'rest' ? rest(nbars(s.c)) : ' @vpad ' + guide(s.c, s.pad || '1-------1-------', 62, 8);
  const V2 = rest(nI) + o.secs.map(padOf).join('');
  const drums = I0.dr + ' | L ' + o.secs.map(s => `[${s.dr}]${nbars(s.c) - 1} ${s.fill} |`).join(' ');
  return { t16: o.t16, P1, P2, T, V1: '', V2, S, drums, echo: [['V1', 'P1', o.t16 + 3, 7, 0, 'vecho']] };
}
const INTRO_DR = 'k8 h8 s8 h8 k8 k8 s8 h8 | k8 h8 s8 h8 R4 S8 S8';
const ARP_A = ['0123454321012345', '0213243502132435'], ARP_F = ['F---F--.F-F-F---', 'F---F--.F---F-F-'], ARP_8 = ['0-2-4-5-3-2-1-3-', '0-2-4-5-4-3-2-1-'];
const BASS_8 = ['1-8-1-8-5-8-1-8-', '1-8-5-8-3-1-5-a-'], BASS_R = ['1.1.8.1.1.1.8.a.', '1.1.8.1.5.3.1.a.'], BASS_G = ['1.11.11.8.88.88.', '8.55.33.1.11.5a.'];

/* TITLE — "Wrecking Crew" (A minor, 128 bpm): a riff on the low strings, then the hook climbs out of it */
const title = band({ t16: 7, scale: SC.Am, acc: 45, bass: 33,
  intro: { c: 'Am Am', m: 'o4 a8 a8 o5 c8 o4 a8 o5 d8 c8 o4 a8 g8 | o4 a8 a8 o5 c8 o4 a8 o5 e4 d8 c8 |', acc: ['F---F--.F-F-F---'], bass: ['1.1.8.1.1.1.8.1.'], dr: INTRO_DR },
  secs: [
    { c: 'Am F G Am Am F G|E Am', m: 'o5 a8 a8 o6 c8 o5 a8 g8 e8 d8 e8 | o5 f4 a8 o6 c8 o5 a4 r4 | o5 g8 g8 b8 g8 f8 d8 c8 d8 | o5 e2. r4 | o5 a8 a8 o6 c8 o5 a8 o6 e8 d8 c8 o5 a8 | o6 c4 o5 a8 f8 a4 o6 c4 | o5 b8 a8 g8 b8 g+8 e8 g+8 b8 | o5 a2 r2 |',
      acc: ARP_A, bass: BASS_8, dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: 'k8 h8 s8 h8 s16 s16 s16 s16 S8 c8' },
    { c: 'F G Em Am F G E E', m: 'o6 c4. o5 a8 f4 a4 | o5 b4. g8 d4 g4 | o5 b8 o6 c8 d8 e8 d8 c8 o5 b8 g8 | o6 c2 o5 a4 r4 | o6 f4. e8 d8 c8 o5 a8 o6 c8 | o6 d4. c8 o5 b8 a8 g8 b8 | o5 g+8 b8 o6 d8 e8 d8 o5 b8 g+8 b8 | o5 e2 g+4 b4 |',
      ins: 'lead', v: 14, acc: ARP_F, bass: BASS_R, dr: 'k8 o8 s8 h16 h16 k8 k8 s8 o8', fill: 'k8 h8 s8 h8 R4 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* STAGE 1 — "Midnight Hotel" (E minor, 150 bpm): nervous eighths in the bass, a lead that keeps looking over its shoulder */
const st1 = band({ t16: 6, scale: SC.Em, acc: 47, bass: 35,
  intro: { c: 'Em D', m: 'o4 b8 b8 o5 e8 o4 b8 o5 d8 e8 g8 e8 | o5 f+8 f+8 a8 f+8 d4 e8 f+8 |', acc: ['0123454321012345'], bass: ['1-1-8-1-1-1-8-a-'], dr: INTRO_DR },
  secs: [
    { c: 'Em C D B7 Em C Am|B7 Em', m: 'o5 e8 g8 a8 b8 r8 b8 a8 g8 | o5 e8 g8 e8 d8 e4 r4 | o5 f+8 a8 o6 d8 o5 a8 b8 a8 f+8 a8 | o5 b4. a8 g8 f+8 d+8 f+8 | o5 e8 g8 a8 b8 r8 o6 e8 d8 o5 b8 | o6 c8 o5 b8 a8 g8 e4 r8 g8 | o5 a8 o6 c8 o5 b8 a8 g8 f+8 d+8 f+8 | o5 e2 r4 o4 b8 o5 d8 |',
      acc: ARP_A, bass: BASS_8, dr: 'k8 h16 h16 s8 h8 k8 k16 h16 s8 o8', fill: 'k8 h8 s8 h8 k8 s16 s16 S8 c8' },
    { c: 'C D Bm Em C D B7 B7', m: 'o5 g4. e8 g8 a8 g8 e8 | o5 f+4. d8 f+8 a8 f+8 d8 | o5 b4 a8 b8 o6 d4 o5 b8 a8 | o5 g2 e4 r4 | o6 c4. o5 b8 a8 g8 e8 g8 | o5 a4. g8 f+8 e8 d8 f+8 | o5 b8 a8 b8 o6 c8 o5 b8 a8 g8 f+8 | o5 d+2 f+4 a4 |',
      ins: 'lead12', v: 10, acc: ARP_F, bass: BASS_R, dr: 'k8 g16 g16 s8 h8 k16 k16 h8 s8 h8', fill: 'k8 h8 s8 h8 s16 s16 s16 s16 S8 c8', saw: 'lead', pad: 'rest' },
    { c: 'Em C D B7 Em C Am|B7 Em', m: 'o5 e8 g8 a8 b8 r8 b8 a8 g8 | o5 e8 g8 e8 d8 e4 r4 | o5 f+8 a8 o6 d8 o5 a8 b8 a8 f+8 a8 | o5 b4. a8 g8 f+8 d+8 f+8 | o5 e8 g8 a8 b8 r8 o6 e8 d8 o5 b8 | o6 c8 o5 b8 a8 g8 e4 r8 g8 | o5 a8 o6 c8 o5 b8 a8 g8 f+8 d+8 f+8 | o5 e2 r2 |',
      v: 14, acc: ARP_8, bass: BASS_8, dr: 'k8 h16 h16 s8 h8 k8 k16 h16 s8 o8', fill: 'k8 k8 S8 k8 R4 S8 c8', pad: 'lead' },
  ] });

/* STAGE 2 — "Shop Till You Drop" (F major, 150 bpm): bouncy, a department-store jingle that won't stay polite */
const st2 = band({ t16: 6, scale: SC.F, acc: 48, bass: 34,
  intro: { c: 'F C', m: 'o5 c8 f8 a8 f8 c8 f8 a8 o6 c8 | o5 b-4 g4 e4 g4 |', acc: ['F-F-F-F-F-F-F-F-'], bass: ['1-8-1-8-1-8-1-8-'], dr: INTRO_DR },
  secs: [
    { c: 'F Dm Bb C F Dm Gm|C F', m: 'o5 c8 f8 a8 f8 c8 f8 a8 o6 c8 | o6 d4 c8 o5 a8 f4 r8 d8 | o5 d8 f8 b-8 f8 d8 f8 b-8 o6 d8 | o6 c4. o5 b-8 a8 g8 e8 g8 | o5 c8 f8 a8 f8 o6 c8 f8 e8 c8 | o6 d8 c8 o5 a8 f8 d4 f8 a8 | o5 b-8 a8 g8 b-8 o6 c8 o5 b-8 a8 g8 | o5 f2 r4 c8 e8 |',
      ins: 'leadS', acc: ['0-2-4-5-4-2-0-2-', '0-3-5-3-1-3-5-3-'], bass: ['1.8.1.8.5.8.1.8.', '1.8.5.8.3.8.5.a.'], dr: 'k8 h8 s8 h16 k16 h8 k8 s8 o8', fill: 'k8 s16 s16 s8 s16 s16 S16 S16 S16 S16 S8 c8' },
    { c: 'Bb C Am Dm Gm C F C', m: 'o5 f4 b-4 o6 d4 c8 o5 b-8 | o5 a4 g4 e4 g4 | o5 a8 b-8 o6 c8 e8 d8 c8 o5 b-8 a8 | o5 f2 d4 r4 | o5 g4 b-4 o6 d4 f4 | o6 e4. d8 c8 o5 b-8 a8 g8 | o5 a8 o6 c8 f8 c8 a8 f8 c8 o5 a8 | o5 g2 c4 e4 |',
      acc: ARP_A, bass: BASS_8, dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: 'k8 h8 s8 h8 R4 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* STAGE 3 — "Steel Skeleton" (D minor, 150 bpm): hammered, industrial, the heavy kit */
const st3 = band({ t16: 6, scale: SC.Dm, acc: 50, bass: 38,
  intro: { c: 'Dm Dm', m: 'o4 d8 d8 o5 d8 o4 d8 o5 c8 o4 d8 a8 b-8 | o4 d8 d8 o5 d8 o4 d8 o5 f8 e8 d8 c+8 |', acc: ['F---F---F---F---'], bass: ['1.11.11.1.11.11.'], dr: 'K8 h8 B8 h8 K8 K8 B8 h8 | K8 h8 B8 h8 R4 B8 B8' },
  secs: [
    { c: 'Dm Bb C Dm Dm Bb Gm|A Dm', m: 'o5 d8 r8 d8 f8 a4 g8 f8 | o5 f8 e8 d8 e8 f4 r4 | o5 e8 r8 e8 g8 o6 c4 o5 b-8 a8 | o5 a2. r4 | o5 d8 r8 d8 f8 a8 o6 d8 c8 o5 a8 | o5 b-8 a8 g8 f8 d4 r8 f8 | o5 g8 f8 e8 g8 c+8 e8 a8 g8 | o5 f2 d4 r4 |',
      ins: 'leadS', acc: ARP_A, bass: BASS_G, dr: 'K8 h8 B8 h8 K8 K8 B8 h8', fill: 'K8 h8 B8 h8 B16 B16 B16 B16 S8 c8', saw: 'bass' },
    { c: 'Gm A Dm Dm Bb C A A', m: 'o5 b-4. a8 g4 d4 | o5 c+4. d8 e4 a4 | o5 f8 e8 d8 e8 f8 a8 o6 d8 f8 | o6 e2 d4 r4 | o6 d4. c8 o5 b-8 a8 g8 f8 | o5 g4. f8 e8 d8 c8 e8 | o5 c+8 e8 a8 o6 c+8 e8 c+8 o5 a8 e8 | o5 a2 c+4 e4 |',
      v: 14, acc: ARP_F, bass: BASS_R, dr: 'K8 h8 B8 k8 K8 h8 B8 o8', fill: 'K8 B16 B16 B8 B16 B16 Z4 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* STAGE 4 — "On the Air" (G mixolydian, 150 bpm): bright synth-pop with the flat seventh of a TV theme */
const st4 = band({ t16: 6, scale: SC.Gmix, acc: 47, bass: 35,
  intro: { c: 'G F', m: 'o5 d8 g8 b8 g8 o6 d8 c8 o5 b8 g8 | o5 a4 f4 c4 f8 a8 |', acc: ['0123454321012345'], bass: ['1-8-1-8-1-8-5-8-'], dr: INTRO_DR },
  secs: [
    { c: 'G F C G G F C|D G', m: 'o5 d8 g8 b8 g8 o6 d8 c8 o5 b8 g8 | o5 a4 f4 c4 f8 a8 | o5 g8 o6 c8 e8 c8 o5 g8 o6 c8 d8 e8 | o6 d2 o5 b4 r4 | o5 d8 g8 b8 g8 o6 d8 g8 f8 d8 | o6 c8 o5 a8 f8 a8 o6 c4 o5 a4 | o5 g8 e8 g8 o6 c8 o5 f+8 a8 o6 c8 d8 | o5 b2 r4 d8 e8 |',
      acc: ARP_A, bass: BASS_8, dr: 'k8 o8 s8 o8 k8 k8 s8 o8', fill: 'k8 o8 s8 o8 R4 S8 c8' },
    { c: 'Em C D G Em C Am|D D', m: 'o5 g4. e8 g8 b8 o6 e4 | o6 e4. d8 c8 o5 b8 g4 | o5 a8 b8 o6 c8 d8 e8 d8 c8 o5 a8 | o5 b2 g4 r4 | o5 e8 g8 b8 o6 e8 g8 e8 d8 o5 b8 | o6 c4. o5 b8 a8 g8 e8 g8 | o5 a8 o6 c8 e8 c8 o5 f+8 a8 o6 d8 c8 | o5 a2 f+4 a4 |',
      ins: 'lead12', v: 10, acc: ARP_F, bass: BASS_R, dr: 'k8 h16 h16 s8 h8 k16 k16 h8 s8 h8', fill: 'k8 h8 s8 h8 s16 s16 S16 S16 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* STAGE 5 — "Krush Tower" (C minor, 180 bpm): the last climb down, heroic and pushing */
const st5 = band({ t16: 5, scale: SC.Cm, acc: 48, bass: 36,
  intro: { c: 'Cm Ab|Bb', m: 'o5 c8 e-8 g8 o6 c8 o5 b-8 g8 e-8 g8 | o5 a-8 o6 c8 e-8 c8 o5 b-8 o6 d8 f8 d8 |', acc: ['0123454321012345'], bass: ['1.11.11.8.88.88.'], dr: INTRO_DR },
  secs: [
    { c: 'Cm Ab Bb Cm Cm Ab Fm|G Cm', m: 'o5 g4 o6 c8 e-8 d4 c8 o5 b-8 | o5 a-4. g8 f8 e-8 c8 e-8 | o5 f8 g8 b-8 o6 d8 f4 e-8 d8 | o6 c2. r4 | o5 g8 o6 c8 e-8 g8 f8 e-8 d8 c8 | o6 c4 o5 a-8 f8 a-4 o6 c4 | o5 a-8 g8 f8 a-8 b8 d8 f8 b8 | o6 c2 r4 o5 g8 b8 |',
      v: 14, acc: ARP_A, bass: BASS_G, dr: 'k8 h8 s8 h8 k16 k16 h8 s8 h8', fill: 'k8 h8 s8 h8 s16 s16 S16 S16 S8 c8' },
    { c: 'Ab Bb Gm Cm Ab Bb G G', m: 'o6 c4. e-8 d8 c8 o5 a-8 o6 c8 | o6 d4. f8 e-8 d8 o5 b-8 o6 d8 | o6 d8 e-8 d8 c8 o5 b-8 a-8 g8 b-8 | o6 c2 o5 g4 r4 | o6 e-4. d8 c8 o5 a-8 o6 c8 e-8 | o6 f4. e-8 d8 o5 b-8 o6 d8 f8 | o6 g8 f8 e-8 d8 o5 b8 o6 d8 f8 d8 | o5 b2 o6 d4 f4 |',
      v: 14, acc: ARP_F, bass: BASS_R, dr: 'k8 o8 s8 o8 k8 k8 s8 o8', fill: 'k8 s16 s16 S8 s16 s16 S8 R4 c8', saw: 'lead', pad: 'rest' },
  ] });

/* BOSS — "Bull Run" (B minor, 180 bpm): galloping bass, a lead that charges in 16th pickups */
const boss = band({ t16: 5, scale: SC.Bm, acc: 47, bass: 35,
  intro: { c: 'Bm F#', m: 'o4 b8 b8 o5 d8 o4 b8 o5 f+8 e8 d8 o4 b8 | o4 a+8 a+8 o5 c+8 o4 a+8 o5 f+4 e8 c+8 |', acc: ['F---F---F---F---'], bass: ['1.11.11.1.11.11.'], dr: 'T8 s8 T8 s8 T8 s8 T8 s8 | R2 S8 S8 S8 c8' },
  secs: [
    { c: 'Bm G A F# Bm G Em|F# Bm', m: 'o5 f+8 r16 f+16 f+8 d8 o4 b4 o5 a8 f+8 | o5 g8 f+8 e8 d8 e4 r4 | o5 e8 r16 e16 e8 c+8 o4 a4 o5 g8 e8 | o5 f+2 a+4 o6 c+4 | o5 f+8 r16 f+16 f+8 b8 o6 d4 c+8 o5 b8 | o5 b8 a8 g8 f+8 g4 b4 | o5 e8 g8 b8 g8 f+8 a+8 o6 c+8 e8 | o6 d2 o5 b4 r4 |',
      v: 14, acc: ARP_A, bass: BASS_G, dr: 'T8 h8 s8 k8 T8 h8 s8 o8', fill: 'T8 s16 s16 S8 s16 s16 S8 S8 S8 c8', saw: 'bass' },
    { c: 'G A Bm Bm G A F# F#', m: 'o5 b4. o6 d8 c+8 o5 b8 a8 g8 | o5 a4. o6 c+8 o5 b8 a8 g8 e8 | o5 f+8 g8 a8 b8 o6 c+8 d8 e8 f+8 | o6 f+2 d4 r4 | o6 g4. f+8 e8 d8 o5 b8 o6 d8 | o6 e4. d8 c+8 o5 a8 o6 c+8 e8 | o6 f+8 e8 c+8 o5 a+8 f+8 a+8 o6 c+8 e8 | o6 f+2 o5 a+4 o6 c+4 |',
      v: 14, acc: ARP_F, bass: BASS_R, dr: 'k8 h8 s8 h8 k8 k8 s8 h8', fill: 'k8 h8 s8 h8 s16 s16 S16 S16 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* FINAL — "The Krusher" (F minor, 180 bpm): the drill under the floor; the leading tone pulls at every phrase end */
const final = band({ t16: 5, scale: SC.Fm, acc: 48, bass: 34,
  intro: { c: 'Fm Db|Eb', m: 'o5 f8 r8 f8 a-8 o6 c8 o5 a-8 f8 e8 | o5 d-8 f8 a-8 f8 e-8 g8 b-8 g8 |', acc: ['F---F---F---F---'], bass: ['1.11.11.8.88.88.'], dr: 'K8 h8 B8 h8 K8 K8 B8 h8 | K8 h8 B8 h8 R4 B8 B8' },
  secs: [
    { c: 'Fm Db Eb Fm Fm Db Bbm|C Fm', m: 'o6 c4 c8 d-8 c4 o5 a-8 f8 | o5 a-8 b-8 o6 c8 d-8 f4 e-8 d-8 | o6 e-4 e-8 f8 e-4 o5 b-8 g8 | o6 c2. r4 | o6 f4 f8 e8 f4 c8 o5 a-8 | o6 d-4 c8 o5 b-8 a-4 f4 | o5 b-8 o6 c8 d-8 f8 e8 g8 b-8 g8 | o6 f2 r4 c8 e8 |',
      v: 14, acc: ARP_A, bass: BASS_G, dr: 'K8 h16 h16 B8 h8 K8 K8 B8 h8', fill: 'K8 B16 B16 B8 B16 B16 Z4 S8 c8', saw: 'bass' },
    { c: 'Db Eb Cm Fm Db Eb C C', m: 'o6 f4. e-8 d-4 o5 a-4 | o6 g4. f8 e-4 o5 b-4 | o6 c8 d8 e-8 f8 g8 f8 e-8 d8 | o6 c2 o5 a-4 r4 | o6 a-4. g8 f8 e-8 d-8 f8 | o6 g4. f8 e-8 d8 e-8 g8 | o6 e8 g8 b-8 g8 e8 c8 o5 b-8 g8 | o5 e2 g4 b-4 |',
      v: 14, acc: ARP_F, bass: BASS_R, dr: 'K8 h8 B8 k8 K8 h8 B8 o8', fill: 'K8 B16 B16 B8 B16 B16 S8 S8 S8 c8', saw: 'lead', pad: 'rest' },
  ] });

/* STORY — "Midnight Charges" (B-flat major, 112 bpm): the tale told over a soft shuffle */
const STC = 'Bb Gm Eb F Bb Gm Cm|F Bb';
const stP1 = express('L @lead12 v11 ~3,4 o5 d4. f8 b-4 a8 g8 | o5 f4 d4 o4 b-2 | o5 e-4. g8 b-4 o6 c8 o5 b-8 | o5 a2. r4 | o5 d4. f8 b-4 o6 d8 c8 | o5 b-4 g4 d2 | o5 e-8 f8 g8 b-8 a8 g8 f8 e-8 | o5 d2. r4');
const story = {
  t16: 8, P1: stP1,
  P2: accomp(STC, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 46, vol: 7, mask: leadMask(stP1, 8, 128), scale: SC.Bb, lift: 1 }),
  T: '@tbass q8 ' + bassline(STC, ['1---5---8---5---', '8---5---3---a---'], 34),
  V1: '', V2: '@vpad ' + guide(STC, '1-------1-------', 62, 8),
  drums: 'L [k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};

/* STAGE START — two bars of fanfare in E */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 e16 g+16 b8 o6 e8 o5 b8 o6 g+4 f+8 e8 | o6 e4 b4 r2',
  P2: '@fw_M v10 =52 2 =57 4 =59 4 | @fw_M =52 2 r2',
  T: '@tbass o2 e8 r8 e8 r8 a8 r8 b8 r8 | o2 e4 o3 e4 r2',
  V1: '@vlead v11 o4 b16 o5 e16 g+8 b8 g+8 o6 e4 d+8 c+8 | o5 b4 o6 e4 r2',
  S: '@sstab v10 o3 b8 r8 b8 r8 o4 c+8 r8 d+8 r8 | o3 e4 b4 r2',
  drums: 'k8 k8 s8 h8 k16 k16 s8 S8 S8 | c4 k4 r2',
};
/* STAGE CLEAR — up and out into the street */
const clear = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 g8 b8 o6 d8 g8 f+8 d8 e8 f+8 | o6 g4 d8 o5 b8 o6 c8 e8 d8 c8 | o5 b2 o6 g2',
  P2: '@fw_M v10 =55 4 =60 4 =62 4 =55 4 | =55 4 =59 4 =60 4 =62 4 | @fw_M =55 1',
  T: '@tbass o2 g4 o3 d4 g4 d4 | o2 e4 b4 a4 o3 d4 | o2 g1',
  V1: '@vlead v10 o5 d8 g8 b8 o6 d8 c8 o5 a8 b8 o6 c8 | o5 b4 g8 g8 a8 o6 c8 o5 b8 a8 | o5 g2 o6 d2',
  S: '@sstab v9 o3 b4 b4 b4 b4 | o3 b4 b4 o4 c4 d4 | o3 b1',
  drums: 'k8 h8 s8 h8 k8 k8 s8 h8 | k8 h8 s8 h8 k8 s16 s16 S8 S8 | c1',
};
/* MISS — the floor gives out */
const miss = {
  t16: 7, loop: false,
  P1: '@leadF v13 o5 e8 d+8 d8 c+8 c4 o4 b4 | o4 a+1',
  T: '@tbass o3 e4 d4 c4 o2 b4 | o2 a+1',
  V2: '@vpad v9 o4 g2 f+2 | o4 f1',
  drums: 'r2 S8 r8 S8 r8 | c1',
};
/* GAME OVER — the dust settles */
const over = {
  t16: 8, loop: false,
  P1: '@lead v12 ~3,4 o5 a4 g8 f8 e4 c4 | o5 d2 o4 b2 | o4 a1',
  T: '@tbass q7 o2 a2 f2 | o2 g2 e2 | o2 a1',
  V2: '@vpad v9 o4 c2 a2 | o4 b2 g+2 | o4 a1',
  drums: 'T4 r4 T8 T8 T8 T8 | T4 r4 T4 r4 | Z2 c2',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
/* NAME ENTRY — after the shift, D major, 112 bpm */
const EN = 'Dmaj7 Bm7 Gmaj7 A Dmaj7 Bm7 Em7 A';
const enP1 = 'L @lead12 v10 ~3,4 o5 f+4. e8 d4 c+4 | o5 b4 d8 f+8 a2 | o5 g4. f+8 e4 d4 | o5 e2. r4 | o5 f+4. e8 d4 f+4 | o5 a4 b8 a8 f+2 | o5 g4 f+8 e8 d4 o4 b4 | o5 c+2. r4';
const entry = {
  t16: 8, P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 7, mask: leadMask(enP1, 8, 128), scale: SC.D, lift: 1 }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 34),
  V1: '', V2: '@vpad v8 ' + gen(EN, '3-------7-------', 60),
  drums: 'L [k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
/* ALL CLEAR — the title's hook in daylight */
const AC = 'Am F G Am Am F G|E A';
const acP1 = express('@lead v14 ~3,5 o5 a8 a8 o6 c8 o5 a8 g8 e8 d8 e8 | o5 f4 a8 o6 c8 o5 a4 r4 | o5 g8 g8 b8 g8 f8 d8 c8 d8 | o5 e2. r4 | o5 a8 a8 o6 c8 o5 a8 o6 e8 d8 c8 o5 a8 | o6 c4 o5 a8 f8 a4 o6 c4 | o5 b8 a8 g8 b8 g+8 b8 o6 d8 e8 | o6 c+1');
const allclear = {
  t16: 7, loop: false, P1: acP1,
  P2: accomp(AC, ['0123432101234543', '0213243502132435'], { base: 45, vol: 8, mask: leadMask(acP1, 7, 128), scale: SC.Am }),
  T: '@tbass q8 ' + bassline(AC, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 33),
  V2: '@vpad ' + guide(AC, '1-------1-------', 62, 9),
  S: '@sstab v9 ' + gen(AC, '..5...5...5...5.', 46),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h16 h16]7 c1',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho']],
};

/* ---------------- sound effects (lengths in frames) ---------------- */
ins('sdrop', { vol: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-4], pitLoop: 0, duty: [2] });
ins('sclang', { vol: [15, 12, 14, 11, 12, 9, 10, 7, 8, 5, 6, 3, 4, 2, 1, 0], arp: [0, 19, 0, 19, 0, 12], arpLoop: 0, duty: [0] });
ins('scrunch', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 2, 4, 5, 6, 7, 8, 8, 9] });
ins('swhoosh', { vol: [3, 6, 9, 11, 12, 11, 9, 7, 5, 3, 1, 0], arp: [6, 5, 4, 3, 2, 1, 0, 0] });
ins('srise', { vol: [10, 11, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2, 0], pit: [8], pitLoop: 0, duty: [1] });
const SFX = {
  jump: { A: '@sjump =60 14', pri: 1 },
  land: { N: '@sthud #11 5', pri: 0 },
  swing: { N: '@swhoosh #5 12', pri: 1 },
  wind: { A: '@srise v9 =55 6', pri: 1 },
  dive: { A: '@sdrop =79 16', N: '@swhoosh #3 12', pri: 2 },
  crash: { N: '@scrunch #6 20', B: '@stan v12 =36 10', pri: 3 },
  thud: { N: '@scrash v11 #9 14', B: '@stan v13 =31 12', pri: 2 },
  clang: { A: '@sclang =84 18', N: '@sthud #2 4', pri: 3 },
  crush: { A: '@spetta =72 4 r1 @stan =48 8', N: '@ssquish #9 10', pri: 3 },
  squash: { A: '@spetta v10 =79 3 =67 6', N: '@ssquish #10 6', pri: 2 },
  bonk: { A: '@stone =72 3 =79 3 =88 8', N: '@sthud #7 6', pri: 3 },
  boing: { A: '@sspring =60 14', pri: 2 },
  rescue: { A: '@scoin =76 3 =79 3 =84 3 =88 3 =91 10', pri: 3 },
  cash: { A: '@scoin =84 3 =91 12', pri: 2 },
  item: { A: '@scoin =79 3 =83 3 =86 3 =91 12', pri: 3 },
  helm: { A: '@sclang =91 10', N: '@sthud #4 5', pri: 4 },
  mega: { A: '@srise =60 8 =67 8 =72 14', N: '@scrash v8 #3 20', pri: 4 },
  glass: { N: '@snoise #1 22', A: '@sbeep v8 =100 2 =96 2 =103 2 =98 3', pri: 3 },
  creak: { B: '@stone v9 =41 6 =40 10', pri: 1 },
  crumble: { N: '@scrunch v10 #9 22', pri: 2 },
  crate: { N: '@scrunch #8 12', A: '@stone v9 =55 3 =50 6', pri: 2 },
  defuse: { A: '@scoin =84 3 =88 3 =91 3 =96 3 =100 12', pri: 4 },
  tick: { A: '@sbeep v7 =96 2', pri: 1 },
  boom: { N: '@scrash #15 40', B: '@stan v15 =24 24', pri: 5 },
  zap: { A: '@szap =84 10', pri: 2 },
  weld: { A: '@sbeep v6 =98 2 r1 =98 2 r1 =98 2', pri: 1 },
  tink: { A: '@stone v7 =91 3', pri: 0 },
  pebble: { N: '@sthud v8 #5 4', pri: 0 },
  rumble: { N: '@scrash v7 #15 30', pri: 1 },
  throw: { N: '@snoise #6 10', pri: 1 },
  drill: { N: '@scrunch #12 40', A: '@szap v8 =40 30', pri: 4 },
  hiss: { N: '@snoise v9 #1 24', pri: 2 },
  bosshit: { A: '@sclang =79 12', N: '@scrash #6 20', B: '@stan v15 =28 16', pri: 5 },
  stamp: { N: '@sthud #12 6', B: '@stan v14 =29 10', pri: 3 },
  die: { A: '@sdie =72 46', N: '@scrash #5 22', pri: 5 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  door: { B: '@stone =60 4 =64 4 =67 4 =72 12', pri: 3 },
};
window.WreckMusic = { insts: I, songs: { title, start, st1, st2, st3, st4, st5, boss, final, story, clear, miss, over, entry, allclear }, sfx: SFX };
})();
