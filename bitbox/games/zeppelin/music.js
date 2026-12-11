/* IRON ZEPPELIN — music and sound effects (BITBOX chip: 2A03 + VRC6).
   Channels: P1 lead · P2 written-out arpeggios / counter-line · T bass · N/D drums · V1 echo · V2 horn pad · S brass (saw).
   The instruments and the arranging helpers are the house set (the same as PETTANTAN!'s and DEEP SONAR's, claude/bitbox-spec.md §4);
   the tunes are IRON ZEPPELIN's own: minor keys, marches and brass, heavy rather than cute (こあ: DEEP SONAR's feedback).
   Every song's channels must add up to the same length (tools/bitbox-music-check.js). */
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


/* ---------------- IRON ZEPPELIN's own voices ---------------- */
// brass on the VRC6 saw: a swell into the note, a slight sag on long notes; brassS: short, punchy stabs
ins('brass', Object.assign(sus([5, 7, 9, 10, 11, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 0]), { pit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1], pitLoop: 20 }));
ins('brassS', { vol: [12, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });
// horns on the VRC6 pulse: a slow, warm swell
ins('horn', Object.assign(sus([2, 4, 6, 7, 8, 9, 9, 10, 10, 10, 9, 9, 9, 9, 8], [6, 5, 4, 3, 2, 1, 0]), { duty: [6, 6, 5, 5, 4] }));
// sound effects of the airship war
ins('sboom', { vol: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 1, 2, 3, 4, 5, 6] });
ins('sboomL', { vol: [15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], arp: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7] });
ins('sdash', { vol: [6, 9, 11, 10, 8, 6, 4, 2, 0], arp: [8, 6, 4, 2, 0] });
ins('sgun', { vol: [12, 10, 7, 4, 2, 0], arp: [0, 1, 2, 3, 4] });
ins('sbig', { vol: [15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 0, 1, 2, 3, 4, 5, 6, 7, 8] });
ins('shurt', { vol: [13, 11, 9, 7, 5, 3, 1, 0], arp: [0, 2, 4, 6] });
ins('swrench', { vol: [9, 6, 3, 0], duty: [0] });
ins('ssiren', Object.assign(sus([12, 12, 11, 11, 10], [6, 3, 0]), { duty: [1], pit: [3, 3, 3, 3, 3, 3, 3, 3, -3, -3, -3, -3, -3, -3, -3, -3], pitLoop: 0 }));
ins('sdive', { vol: [6, 8, 9, 10, 10, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 2, 1, 0], duty: [2], pit: [-4], pitLoop: 0 });
ins('sthunder', { vol: [15, 15, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], arp: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8] });

const SCALE = (root, iv) => iv.map(i => (root + i) % 12);
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HMIN = [0, 2, 3, 5, 7, 8, 11], PHR = [0, 1, 3, 5, 7, 8, 10];
// one stage tune from a chord chart and a hand-written lead, arranged in the house style plus this game's brass:
// the saw plays held chord tones under the tune (o.brass: a rhythm, 16 steps a bar of 1 3 5 8 chars), the VRC6 horn the guide tones
function tune(o) {
  const t16 = o.t16, chart = o.intro + ' ' + o.A + ' ' + o.B, bars = chart.trim().split(/\s+/).length, steps = bars * 16;
  const lead = express(o.lead), intro = o.intro.trim().split(/\s+/).length;
  return {
    t16,
    P1: lead,
    P2: accomp(chart, sec([[intro, [o.arpI || '0123454321012345']], [8, o.arpA || ['0123454321012345', '0213243502132435']], [8, o.arpB || ['F---F--.F-F-F---', 'F---F--.F---F-F-']]]), { base: o.accBase || 50, vol: o.accVol || 7, mask: leadMask(lead, t16, steps), scale: o.scale, from: intro * 16 }),
    T: '@tbass q8 ' + bassline(chart, o.bass || ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], o.bassBase || 33),
    V1: '',
    V2: rest(intro) + ' @horn ' + guide(o.A, '1-------1-------', 62, o.padVol || 9) + ' @horn ' + guide(o.B, '1-------1---1---', 60, (o.padVol || 9) + 1),
    S: o.S || ('@brass v11 ' + gen(chart, o.brass || '5-------3-------', o.brassBase || 50)),
    drums: o.drums,
    echo: [['V1', 'P1', o.echoT || 10, 7, 0, 'vecho']],
  };
}

/* =====================================================================================================
   TITLE — "Iron Zeppelin" (D minor, 112 bpm). A broad anthem: the tune climbs a fifth and falls back like a ship riding
   a swell; brass holds the chords, the snare marches.
   ===================================================================================================== */
const TI_A = 'Dm Bb F C Dm Bb Gm A', TI_B = 'Bb C Am Dm Gm C F A';
const tiA = 'o5 d4 a4. g8 f8 e8 | o5 f4. e8 d4 o4 b-4 | o5 c4 f4 a4. g8 | o5 g2. r4 | o5 d4 a4. o6 c8 d8 c8 | o5 b-4. a8 g4 f4 | o5 g8 a8 b-8 a8 g4 e4 | o5 a2 c+4 e4 |';
const tiB = 'o5 f4. b-8 o6 d4 c4 | o5 b-4 a8 g8 o6 c2 | o5 a4. g8 e4 c4 | o5 d2. f8 a8 | o5 b-4. a8 g4 b-4 | o6 c4. o5 b-8 a4 g4 | o5 a8 b-8 o6 c8 d8 c4 o5 a4 | o5 a2 e4 c+4';
const title = tune({
  t16: 8, intro: 'Dm Dm', A: TI_A, B: TI_B, scale: SCALE(2, HMIN),
  lead: 'r1 r1 | L @lead v13 ~3,5 ' + tiA + tiB,
  bass: ['1-1-1-5-8-5-1-1-', '1-1-1-5-8-5-3-a-'],
  arpI: '0-1-2-3-4-3-2-1-', arpA: ['0-2-1-3-2-4-3-5-', '0-1-2-3-4-3-2-1-'], arpB: ['F---F--.F-F-F---', 'F-F-F--.F---F-F-'],
  brass: ['5-------3-------', '5---3---8-------'],
  drums: 'T4 s16 s16 s8 T4 s8 s16 s16 | T4 s8 s8 T8 s16 s16 S8 S8 | L [T8 h8 s8 h8 T8 T8 s8 h16 h16]7 T8 h8 s8 h8 s16 s16 s16 s16 S8 S8 | [T8 g16 g16 s8 h8 T8 T8 s8 o8]7 T8 s16 s16 s8 Z4 S8 c8 h8',
});
const story = {
  t16: 10,
  P1: 'L @lead12 v9 ~4,4 o5 a2. g4 | o5 f2 d2 | o5 e2. g4 | o5 e1 | o5 a2. o6 c4 | o5 b-2 a2 | o5 g2 b-4 a4 | o5 a1',
  P2: arps('Dm Bb C A Dm Bb Gm A', '1---------------', 50, 'va'),
  T: '@tbass q8 ' + bassline('Dm Bb C A Dm Bb Gm A', ['1-------8-------'], 33),
  V1: '',
  V2: '@horn ' + guide('Dm Bb C A Dm Bb Gm A', '1---------------', 62, 8),
  S: '@brass v8 ' + gen('Dm Bb C A Dm Bb Gm A', '5---------------', 48),
  drums: '[T2 r2 r1]3 T2 T4 T4 | R2 Z2',
  echo: [['V1', 'P1', 14, 6, 0, 'vecho']],
};

/* ---------------- the stage arrangement (stages, boss, final) ----------------
   こあ 2026-12-12「並木学ばり」は速さではない：フレーズの途中で一時的に転調するフック、美しく哀愁のある旋律、
   EDM などの電子音楽をいち早く取り入れた作風。Not the composer's songs: their manner, in our own tunes.
   - the charts turn aside inside a phrase and come back: a Neapolitan / flat-side major seventh in bar 7 of A, and in
     B the hook phrase is answered a whole step higher (bars 5–6) before it falls home
   - the tunes are long-breathed, falling sixths and suspensions, landing on the major seventh and the ninth
   - the band is a dance band: four on the floor (triangle on every beat), open hats on the off-beat, a pumping pad
     (silent on the beat, swelling after it), a trance arpeggio, an off-beat / rolling saw bass, a dotted-eighth echo
   - every song has its own way in (see each song's intro): a lone arpeggio, a bass riff, a drum break, a chorale,
     a riser, a drone */
ins('sawb', { vol: [14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });
ins('tpl', { vol: [11, 9, 7, 6, 5, 4, 3, 2, 1, 0], duty: [2, 1] });
const REST = '................';
const GRV = 'T8 o8 s8 o8 T8 o8 s8 h16 h16', GRV2 = 'T8 o8 s8 o8 T8 T8 s8 o8';
const BUILD = 'T8 o8 s8 o8 s16 s16 s16 s16 R4', CRASH = 'c8 o8 s8 o8 T8 o8 s8 o8';
const BODY = 'L [' + GRV + ']7 ' + BUILD + ' ' + CRASH + ' [' + GRV + ' | ' + GRV2 + ']3 ' + BUILD;
function elec(o) {
  const t16 = o.t16, chart = o.intro + ' ' + o.A + ' ' + o.B, nI = o.intro.trim().split(/\s+/).length;
  const part = (I, A, B) => sec([[nI, I], [8, A], [8, B]]);
  return {
    t16,
    P1: express(o.lead),
    P2: accomp(chart, part(o.padI || [REST], o.padA || ['.F--.F--.F--.F--'], o.padB || ['.F-F.F-F.F-F.F-F']), { base: 52, vol: o.padVol || 6, faBase: o.faBase || 55 }),
    V2: accomp(chart, part(o.arpI || [REST], o.arpA || ['0.1.2.3.4.3.2.1.'], o.arpB || ['0123432101234321']), { base: o.arpBase || 57, vol: o.arpVol || 6, inst: 'tpl' }),
    S: '@sawb ' + bassline(chart, part(o.bassI || [REST], o.bassA || ['..1-..1-..1-..1-'], o.bassB || ['.111.111.111.111', '.111.111.111.1a1']), o.bassBase || 45),
    T: '@tbass q5 ' + bassline(chart, part(o.triI || [REST], o.triA || ['1---1---1---1---'], o.triB || ['1---1---1---1---']), 33),
    V1: '',
    drums: o.drums + ' | ' + (o.body || BODY),
    echo: [['V1', 'P1', 3 * t16, 5, 0, 'vecho']],
  };
}

/* STAGE 1 — "Albatross Rising" (G minor, 129 bpm). In: a lone arpeggio, the pad, the bass, a snare build.
   Hook: bar 7 slips onto A-flat major seventh (the Neapolitan); the chorus answers itself a whole step up (F–G). */
const S1A = 'Gm Ebmaj7 Bb F Gm Ebmaj7 Abmaj7 D7', S1B = 'Ebmaj7 F Dm7 Gm Fmaj7 G Ebmaj7 D7';
const s1Lead = 'o5 d4. g8 a4 b-4 | o5 b-4. a8 g2 | o5 f4. g8 a4 b-4 | o6 c2. o5 a4 | o5 d4. g8 a4 b-4 | o6 d4. c8 o5 b-4 g4 | o6 c4. o5 b-8 a-4 e-4 | o5 f+2 a4 o6 c4 |' +
  'o6 g4. f8 d4 o5 b-4 | o6 c4. d8 e-4 f4 | o6 f4 a4 g4 f4 | o6 d2. r4 | o6 a4. g8 e4 c4 | o6 d4. e8 f+4 g4 | o6 g4. f8 e-8 d8 c8 o5 b-8 | o5 a4. b-8 a4 f+4';
const st1 = elec({
  t16: 7, intro: 'Gm Ebmaj7 Gm Ebmaj7', A: S1A, B: S1B,
  lead: 'r1 r1 r1 r1 | L @lead v13 ~3,4 ' + s1Lead,
  arpI: ['0123012301230123'], padI: [REST, '.F--.F--.F--.F--'], bassI: [REST, REST, '..1-..1-..1-..1-'], triI: [REST, REST, '1---1---1---1---'],
  drums: 'r1 | r1 | h16 h16 o8 h16 h16 o8 h16 h16 o8 h16 h16 o8 | ' + BUILD,
});
const train = tune({
  t16: 8, intro: 'Gm Gm', A: S1A, B: S1B, scale: SCALE(7, MIN),
  lead: 'r1 r1 | L @lead12 v11 ~3,5 ' + s1Lead,
  bass: ['1---8---1-1-8---', '1---8---5---a---'], accVol: 6,
  arpA: ['0-2-4-5-3-2-1-3-'], arpB: ['0-2-4-5-4-3-2-1-'],
  brass: '5---------------', brassBase: 48,
  drums: 'T4 h4 s4 h4 | T4 h4 s8 s8 s8 s8 | L [T4 h8 h8 s4 h8 h8]15 T4 h8 h8 s8 s8 c4',
});

/* STAGE 2 — "Storm Front" (C minor, 150 bpm). In: a drum break over a bass riff, the tune picks itself up.
   Hook: D-flat major seventh in bar 7; the chorus lifts from A-flat–B-flat to B-flat–C major. */
const st2 = elec({
  t16: 6, intro: 'Cm Cm', A: 'Cm Abmaj7 Fm7 G7 Cm Abmaj7 Dbmaj7 G7', B: 'Abmaj7 Bb Gm7 Cm Bbmaj7 C Abmaj7 G7',
  lead: 'r1 | r2 o5 g8 a-8 b8 o6 d8 | L @lead v13 ~2,4 ' +
    'o5 g4. o6 c8 d4 e-4 | o6 e-4. d8 c2 | o5 a-4. b-8 o6 c4 e-4 | o6 d2. o5 b4 | o5 g4. o6 c8 d4 e-4 | o6 g4. f8 e-4 c4 | o6 f4. e-8 d-4 o5 a-4 | o5 b2 o6 d4 f4 |' +
    'o6 c4. e-8 g4 e-4 | o6 d4. f8 b-4 a-4 | o6 b-4 g4 f4 d4 | o6 e-2. r4 | o6 d4. f8 a4 f4 | o6 e4. g8 o7 c4 o6 b-4 | o6 a-4. g8 f8 e-8 d8 c8 | o5 b4. o6 c8 d4 o5 b4',
  bassI: ['1.18.1.81.18.5a.'], bassA: ['1.18.1.81.18.5a.', '..1-..1-..1-..1-'],
  drums: 'T8 T8 s8 T16 T16 T8 s8 T8 s16 s16 | ' + BUILD,
});

/* STAGE 3 — "Red Canyon" (E phrygian, 129 bpm). In: the saw riff alone like a machine starting, then the drums.
   Hook: B-flat major seventh (a tritone away) in bar 7; the chorus rises from C–D to D–E major. */
const st3 = elec({
  t16: 7, intro: 'Em Em F Em', A: 'Em F Em F C D Bbmaj7 B7', B: 'Cmaj7 D Bm7 Em Dmaj7 E Cmaj7 B7', bassBase: 40,
  lead: 'r1 r1 r1 r1 | L @lead v13 ~3,4 ' +
    'o5 b4. a8 g4 e4 | o5 f4. g8 a4 o6 c4 | o5 b4. o6 c8 d4 e4 | o6 f2 e4 c4 | o6 e4. d8 c4 o5 g4 | o5 a4. b8 o6 d4 f+4 | o6 f4. d8 o5 b-4 a4 | o5 b2 d+4 f+4 |' +
    'o6 e4. g8 b4 g4 | o6 f+4. e8 d4 o5 a4 | o5 b4 o6 d4 f+4 a4 | o6 g2 e4 d4 | o6 f+4. a8 o7 c+4 o6 a4 | o6 g+4. f+8 e4 b4 | o6 g4. f+8 e8 d8 c8 o5 b8 | o5 a4. b8 o6 d+4 f+4',
  bassI: ['1111818111118181'], bassA: ['1111818111118181', '..1-..1-..1-..1-'], padI: [REST, REST, REST, '.F--.F--.F--.F--'], triI: [REST, REST, '1---1---1---1---'],
  drums: 'r1 | r1 | T8 x8 T8 x8 T8 x8 T8 x8 | T8 x8 T8 x8 s16 s16 s16 s16 R4',
});

/* STAGE 4 — "Moonlit Armada" (A minor, 129 bpm). In: a chorale of held chords, the tune heard once far off, no drums.
   Hook: the minor iv (F minor) in bar 7; the chorus lifts from F–G to G–A major. */
const st4 = elec({
  t16: 7, intro: 'Am7 Fmaj7 Am7 Fmaj7', A: 'Am7 Fmaj7 Dm7 E7 Am7 Fmaj7 Fm E7', B: 'Fmaj7 G Em7 Am7 Gmaj7 A Fmaj7 E7',
  lead: 'r1 r1 | @lead12 v10 ~4,5 o6 e4. d8 c4 o5 b4 | o5 a2. r4 | L @lead v13 ~3,4 ' +
    'o5 e4. a8 b4 o6 c4 | o6 e2 d4 c4 | o5 f4. a8 o6 c4 d4 | o5 b2. g+4 | o5 e4. a8 b4 o6 c4 | o6 a4. g8 e4 c4 | o6 c4. o5 b-8 a-4 f4 | o5 g+2 b4 o6 d4 |' +
    'o6 c4. e8 a4 g4 | o6 b4. a8 g4 d4 | o6 g4. e8 d4 o5 b4 | o6 c2. r4 | o6 d4. f+8 b4 a4 | o7 c+4. o6 b8 a4 e4 | o6 a4. g8 f8 e8 d8 c8 | o5 b4. o6 c8 d4 o5 g+4',
  padI: ['F---------------'], arpA: ['0...1...2...1...', '0.1.2.3.4.3.2.1.'], triI: [REST, REST, REST, '1---1---1---1---'],
  drums: 'r1 | r1 | r1 | r2 Z2',
});

/* STAGE 5 — "Stratosphere" (D minor, 150 bpm). In: two risers into a crash, everything at once.
   Hook: E-flat major seventh in bar 7; the chorus lifts from B-flat–C to C–D major. */
const st5 = elec({
  t16: 6, intro: 'Dm Bbmaj7', A: 'Dm Bbmaj7 Gm7 A7 Dm Bbmaj7 Ebmaj7 A7', B: 'Bbmaj7 C Am7 Dm Cmaj7 D Bbmaj7 A7',
  lead: 'r1 | r2 o6 a8 g8 f8 e8 | L @lead v14 ~3,4 ' +
    'o5 a4. o6 d8 e4 f4 | o6 f4. e8 d2 | o5 b-4. o6 c8 d4 f4 | o6 e2. c+4 | o5 a4. o6 d8 e4 f4 | o6 a4. g8 f4 d4 | o6 g4. f8 e-4 o5 b-4 | o5 a2 o6 c+4 e4 |' +
    'o6 d4. f8 a4 f4 | o6 e4. g8 o7 c4 o6 b-4 | o6 c4 e4 g4 e4 | o6 f2. r4 | o6 e4. g8 b4 g4 | o6 f+4. a8 o7 d4 c4 | o6 b-4. a8 g8 f8 e8 d8 | o6 c+4. d8 e4 o5 a4',
  padI: ['F---------------', '.F--.F--.F--.F--'], arpI: [REST, '0123432101234321'], bassI: [REST, '.111.111.111.111'], triI: [REST, '1---1---1---1---'],
  bassA: ['.111.111.111.111'],
  drums: 'R2 R2 | c8 o8 s8 o8 s16 s16 s16 s16 R4',
});

/* BOSS — "Broadside" (F minor, 150 bpm). In: one bar of hits and a snare roll, straight into it.
   Hook: G-flat major seventh in bar 7; the chorus lifts from E-flat to F major. */
const boss = elec({
  t16: 6, intro: 'Fm', A: 'Fm Dbmaj7 Bbm7 C7 Fm Dbmaj7 Gbmaj7 C7', B: 'Dbmaj7 Eb Cm7 Fm Ebmaj7 F Dbmaj7 C7', bassBase: 41,
  lead: 'r1 | L @lead v14 ~2,4 ' +
    'o5 c4. f8 g4 a-4 | o5 a-4. g8 f2 | o5 f4. a-8 b-4 o6 d-4 | o6 c2. o5 e4 | o5 c4. f8 g4 a-4 | o6 c4. o5 b-8 a-4 f4 | o5 b-4. a-8 g-4 d-4 | o5 e2 g4 b-4 |' +
    'o5 a-4. b-8 o6 c4 o5 a-4 | o5 b-4. o6 c8 e-4 d4 | o6 c4 e-4 g4 e-4 | o6 f2. r4 | o5 b-4. o6 c8 d4 o5 b-4 | o6 c4. d8 f4 e4 | o6 f4. e-8 d-8 c8 o5 b-8 a-8 | o5 g4. a-8 b-4 o6 c4',
  padI: ['F.F.F.......F-F-'], bassA: ['.111.111.111.111'], arpA: ['0123432101234321'],
  drums: 'S8 r8 S8 r8 s16 s16 s16 s16 s16 s16 s16 s16',
});

/* FINAL — "Stormcrown" (C minor, 129 bpm). In: a low drone and an arpeggio climbing out of it, the kick, the build.
   Hook: A major seventh, a half step above A-flat, in bar 7; the chorus turns to D minor–G (C major's door) before
   A-flat brings it back. */
const final = elec({
  t16: 7, intro: 'Cm Cm Abmaj7 G7', A: 'Cm Abmaj7 Fm7 G7 Cm Abmaj7 Amaj7 G7', B: 'Fm7 Bb Ebmaj7 Abmaj7 Dm7 G Abmaj7 G7', bassBase: 36,
  lead: 'r1 r1 r1 r1 | L @lead v14 ~3,4 ' +
    'o5 g2 o6 c4 d4 | o6 e-4. d8 c4 o5 g4 | o5 a-4. b-8 o6 c4 f4 | o6 d2. o5 b4 | o5 g2 o6 c4 e-4 | o6 g4. f8 e-4 c4 | o6 e4. c+8 o5 a4 g+4 | o5 g2 b4 o6 d4 |' +
    'o6 c4. e-8 f4 a-4 | o6 b-4. a-8 f4 d4 | o6 g4 f4 e-4 d4 | o6 c2. r4 | o6 f4. a8 o7 c4 o6 a4 | o6 b4. o7 c8 d4 o6 b4 | o7 c4. o6 b-8 a-8 g8 f8 e-8 | o6 d4. e-8 f4 o5 b4',
  triI: ['1---------------'], arpI: [REST, '0123450123450123', '0123450123450123', '0123450123450123'], padI: [REST, REST, '.F--.F--.F--.F--'], bassI: [REST, REST, REST, '..1-..1-..1-..1-'],
  drums: 'r1 | r1 | k4 r4 k4 r4 | k8 k8 s8 k8 s16 s16 s16 s16 R4',
});

/* ===== club-chiptune trial patterns (stage 1) ===== */
function club(o) {
  const chart = o.chart, nI = o.nI;
  const part = (I, V, Dp) => sec([[nI, I], [8, V], [8, Dp]]);

  const out = {
    t16: o.t16,
    P1: express(o.lead),
    P2: accomp(chart, part(o.padI || [R], o.padV || [R], o.padD || [R]), { base: 52, vol: o.padVol || 7, faBase: o.faBase || 55 }),
    V2: accomp(chart, part(o.chopI || [R], o.chopV || [R], o.chopD || [R]), { base: o.chopBase || 62, vol: o.chopVol || 8, inst: 'tpl' }),
    S: '@sawb ' + bassline(chart, part(o.bassI || [R], o.bassV, o.bassD), o.bassBase || 43),
    T: '@tbass q6 ' + bassline(chart, part(o.triI || [R], o.triV || [R], o.triD || [R]), 31),
    V1: '',
    drums: o.drums,
  };
  if (o.echo) out.echo = [['V1', 'P1', o.echo, 5, 0, 'vecho']];
  return out;
}
const R = '................', CP = 'Ebmaj7 F Gm7 Bbadd9';
const C16 = (CP + ' ').repeat(4).trim();
const x2 = s => s + ' ' + s;
// A — FUTURE BASS (150 bpm, half time): wide pumping chords, vocal-chop pulses, a sparse hook
const fbV = 'r4 o6 d8 e-8 r8 d8 o5 b-4 | r4 o6 c8 d8 r8 c8 o5 a4 | r4 o5 b-8 o6 c8 r8 d8 f8 d8 | o6 c2. r4 |';
const fbD = 'o6 g16 r16 g16 r16 f8 g8 r8 b-8 a8 g8 | o6 f16 r16 f16 r16 e-8 f8 r8 a8 g8 f8 | o6 d16 r16 d16 r16 c8 d8 r8 f8 g8 f8 | o6 f4 d8 c8 r2 |';
const HT = 'T4 h8 h8 S4 h8 T8', HT2 = 'T4 h16 h16 h16 h16 S4 h16 h16 T8', HTF = 'T4 h16 h16 h16 h16 S8 s16 s16 s16 s16 s16 s16';
const v1fb = club({
  t16: 6, nI: 4, chart: 'Ebmaj7 F Gm7 Bbadd9 ' + C16,
  lead: 'r1 r1 | @tpl v10 o6 g16 r16 g16 r16 f8 g8 r2 | r1 | L @leadD v13 ~2,3 ' + x2(fbV) + ' @lead v14 ' + x2(fbD),
  padI: ['F---------------', 'F---------------', '.F--.F--.F--.F--', 'F-F-F-F-FFFFFFFF'], padV: ['.F--.F--.F--.F--'], padD: ['F--F--F-..F-F-F-', 'F--F--F-.F-FF-F-'],
  chopV: [R, '....3.5.....8...'], chopD: ['5.5.8...5.3.9...', '5.5.8...3.5.8.9.'], chopBase: 64,
  bassI: [R, R, R, '1---------------'], bassV: ['1-------1---5---'], bassD: ['1-----1-----1-5-'],
  triI: [R, R, R, R], triV: ['1-------1-------'], triD: ['1-----1-----1---'],
  drums: 'r1 | r1 | T4 r4 r4 r4 | R2 s16 s16 s16 s16 s16 s16 s16 s16 | L [' + HT + ' | ' + HT2 + ']3 ' + HT + ' | ' + HTF + ' | [' + HT2 + ' | ' + HT + ']3 ' + HT2 + ' | ' + HTF,
  echo: 18,
});
// B — FRENCH HOUSE / NU-DISCO (129 bpm): four on the floor, funky octave bass, chopped chord stabs, a riff
const hsR = 'o5 b-8 o6 d8 r8 f8 r8 d8 e-8 d8 | o6 c8 r8 o5 a8 o6 c8 r8 f8 e-8 c8 | o5 b-8 o6 d8 r8 f8 r8 g8 f8 d8 | o6 c4. d8 r2 |';
const hsD = 'o6 b-8 o7 d8 r8 f8 r8 d8 e-8 d8 | o7 c8 r8 o6 a8 o7 c8 r8 f8 e-8 c8 | o6 b-8 o7 d8 r8 f8 r8 g8 f8 d8 | o7 c4. d8 r2 |';
const HS = 'T8 o8 s8 o8 T8 o8 s8 o8', HS2 = 'T8 o8 s8 o8 T8 o8 s8 h16 h16', HSF = 'T8 o8 s8 o8 s16 s16 s16 s16 s8 s8';
const v2house = club({
  t16: 7, nI: 4, chart: 'Ebmaj7 F Gm7 Bbadd9 ' + C16,
  lead: 'r1 r1 r1 r1 | L @leadD v12 ~2,4 ' + x2(hsR) + ' @lead v13 ' + x2(hsD),
  padV: ['.F.F..F..F.F..F.'], padD: ['.F.F..F..F.F..F.', 'F.F..F.F..F.F.F.'],
  chopD: ['0.2.4.2.0.2.4.2.'], chopBase: 60, chopVol: 6,
  bassI: [R, R, '1..1..8.1.1..8.5', '1..1..8.1.1..8.5'], bassV: ['1..1..8.1.1..8.5'], bassD: ['1..1..8.1.1..8.5', '1..1..8.1.18.8a.'],
  triI: [R, R, R, '1---1---1---1---'], triV: ['1---1---1---1---'], triD: ['1---1---1---1---'],
  drums: 'T4 T4 T4 T4 | T4 T4 T4 T8 h16 h16 | ' + HS + ' | ' + HSF + ' | L [' + HS + ' | ' + HS2 + ']3 ' + HS + ' | ' + HSF + ' | c8 o8 s8 o8 T8 o8 s8 o8 [' + HS2 + ' | ' + HS + ']3 ' + HSF,
  echo: 21,
});
// C — LIQUID DRUM & BASS (180 bpm): a two-step break, a long sub bass, shimmering held chords, a singing lead
const dnV = 'o6 g2. f4 | o6 f2. a4 | o6 b-2 a4 f4 | o7 c1 |';
const dnD = 'o6 g8 b-8 o7 d8 o6 b-8 a8 g8 f8 d8 | o6 f8 a8 o7 c8 o6 a8 g8 f8 e-8 c8 | o6 d8 f8 g8 b-8 a8 g8 f8 d8 | o6 c2 d4 f4 |';
const DB = 'T8 h8 s8 h8 h8 T8 s8 h8', DB2 = 'T8 h8 s8 h16 h16 h8 T8 s8 T8', DBF = 'T8 h8 s8 s16 s16 s16 s16 s16 s16 R4';
const v3dnb = club({
  t16: 5, nI: 2, chart: 'Ebmaj7 F ' + C16,
  lead: 'r1 r1 | L @lead v13 ~4,4 ' + x2(dnV) + ' @lead v14 ~2,4 ' + x2(dnD),
  padV: ['F---------------'], padD: ['F-------F---F---'], padVol: 6,
  chopV: ['0123454321012345'], chopD: ['0123454321012345', '0213243502132435'], chopBase: 57, chopVol: 5,
  bassI: [R, R], bassV: ['1-------1---5---'], bassD: ['1-------1-8-5-3-'],
  triV: ['1---------------'], triD: ['1-------1-------'],
  drums: DB + ' | ' + DBF + ' | L [' + DB + ' | ' + DB2 + ']3 ' + DB + ' | ' + DBF + ' | c8 h8 s8 h8 h8 T8 s8 h8 [' + DB2 + ' | ' + DB + ']3 ' + DBF,
  echo: 15,
});
// D — ELECTRO (150 bpm): stuttering octave-jump lead, syncopated saw stabs, hard four-on-the-floor
const elV = 'o5 g16 g16 o6 g16 r16 o5 g16 r16 o6 f8 r8 d8 e-8 r8 | o5 f16 f16 o6 f16 r16 o5 f16 r16 o6 e-8 r8 c8 d8 r8 | o5 g16 g16 o6 g16 r16 o5 g16 r16 o6 f8 r8 g8 b-8 r8 | o6 c8 d8 r8 f8 r2 |';
const EL = 'T8 h8 s8 T8 h8 T8 s8 h8', EL2 = 'T8 h8 s8 T8 h16 h16 T8 s8 s16 s16', ELF = 'T8 s16 s16 T8 s16 s16 s16 s16 s16 s16 s16 s16 s16 s16';
const v4electro = club({
  t16: 6, nI: 1, chart: 'Ebmaj7 ' + C16,
  lead: 'r1 | L @leadD v13 ' + x2(elV) + ' @lead v14 ' + x2(elV.replace(/o5/g, 'oX').replace(/o6/g, 'o7').replace(/oX/g, 'o6')),
  padI: ['F.F.F.......F-F-'], padV: [R], padD: ['F..F..F...F..F..'],
  chopV: ['8..8..5...8..3..'], chopD: ['8..8..5.8.8..3.5'], chopBase: 60,
  bassI: [R], bassV: ['1..1..1.8..8..5.'], bassD: ['1..1..1.8..8..5.', '1.11..1.8.88..a.'],
  triV: ['1---1---1---1---'], triD: ['1---1---1---1---'],
  drums: 'S8 r8 S8 r8 s16 s16 s16 s16 s16 s16 s16 s16 | L [' + EL + ' | ' + EL2 + ']3 ' + EL + ' | ' + ELF + ' | c8 h8 s8 T8 h8 T8 s8 h8 [' + EL2 + ' | ' + EL + ']3 ' + ELF,
  echo: 9,
});

/* ---------------- jingles ---------------- */
const start = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 a8. a16 a8 o6 d8 f+4 e8 f+8 | @leadD o6 a2 r2',
  P2: '@fw_M v10 =50 2 =43 4 =45 4 | @fw_M =50 2 r2',
  T: '@tbass o2 d8 r8 d8 r8 g8 r8 a8 r8 | o2 d4 r4 r2',
  V1: '@vlead v10 o5 f+8. f+16 f+8 a8 o6 d4 c+8 d8 | o6 f+2 r2',
  S: '@brass v12 o3 a2 b4 o4 c+4 | o4 d4 r4 r2',
  drums: 'T8 h8 s8 h8 T8 s16 s16 s8 S8 | c4 r4 r2',
};
const clear = {
  t16: 6, loop: false,
  P1: '@leadG v14 o5 g16 @lead b16 o6 d16 g16 b8 a8 @leadD b4 @lead g8 d8 | o6 e8 f+8 g8 a8 @leadD b4 r4',
  V1: '@vlead v10 o5 d16 g16 b16 o6 d16 d8 c8 d4 o5 b8 g8 | o6 c8 d8 e8 f+8 g4 r4',
  P2: '@fw_add9 v9 =55 1 | @fw_M =48 4 @fw_7 =50 4 @fw_M v10 =55 4 r4',
  T: '@tbass q7 o2 g8 o3 g8 o2 d8 b8 g8 b8 o3 d8 f+8 | o2 c8 o3 c8 o2 d8 o3 d8 o2 g8 o3 g8 r4',
  V2: '@horn v9 o4 b1 | o4 c4 d4 b4 r4',
  S: '@brass v11 o3 d2 g2 | o3 e4 f+4 g4 r4',
  drums: 'T8 h8 s8 h8 T8 T8 s8 h8 | T8 h8 s16 s16 s16 s16 c4 r4',
};
const miss = {
  t16: 7, loop: false,
  P1: '@leadG v13 o5 g8 @lead f+8 f8 e8 @leadF e-4. r8 | @leadD o4 g4 r4 r2',
  V1: '@vlead v9 o4 b-8 a8 a-8 g8 f+4. r8 | o4 d4 r4 r2',
  T: '@tbass o2 g4 f+4 f4 e4 | o2 e-4 r4 r2',
  S: '@brass v9 o3 d4 c+4 c4 o2 b4 | o2 b-4 r4 r2',
  drums: 'T4 r4 S8 S8 S8 S8 | Z4 c4 r2',
};
const over = {
  t16: 8, loop: false,
  P1: '@lead v13 o5 g4 f8 d8 e-4 d8 o4 b-8 | @leadF o4 a2 g2',
  V1: '@vlead v9 o5 d4 c8 o4 b-8 a4 g8 f8 | o4 f+2 d2',
  P2: '@va_m v8 =55 2 @va_M =51 2 | @va_M =50 2 @va_m =55 2',
  T: '@tbass o2 g2 e-2 | o2 d2 o1 g2',
  S: '@brass v9 o3 d2 e-2 | o3 d2 o2 b-2',
  drums: 'T2 r2 | Z2 c2',
};
const warning = {
  t16: 5, loop: false,
  P1: '@ssiren v13 o5 g+2 g+2 | g+2 g+2',
  V1: '@ssiren v10 o5 c+2 c+2 | c+2 c+2',
  T: '@tbass o2 c+8 c+8 c+8 c+8 c+8 c+8 c+8 c+8 | c+8 c+8 c+8 c+8 c+8 c+8 c+8 c+8',
  S: '@brassS v12 o3 c+4 c+4 c+4 c+4 | c+4 c+4 c+4 c+4',
  drums: 'T4 T4 T4 T4 | T8 T8 T8 T8 R4 S8 S8',
};
const ending = {
  t16: 9,
  P1: express('L @lead v12 ~3,5 ' + tiA.replace(/\|\s*$/, '').split('|').slice(0, 7).join('|') + '| o5 d1'),
  P2: arps('Dm Bb F C Dm Bb Gm|A Dm', '1-------1-------', 50, 'va'),
  T: '@tbass q8 ' + bassline('Dm Bb F C Dm Bb Gm|A Dm', ['1---8---5---8---'], 33),
  V2: '@horn ' + guide('Dm Bb F C Dm Bb Gm|A Dm', '1-------1-------', 62, 9),
  S: '@brass v9 ' + gen('Dm Bb F C Dm Bb Gm|A Dm', '5-------3-------', 48),
  V1: '',
  drums: '[T4 h4 x4 h4]7 T4 r4 Z4 c4',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
const EN = 'Bbmaj7 Gm7 Ebmaj7 F Bbmaj7 Gm7 Cm7 F';
const enP1 = 'L @lead12 v10 ~3,4 o5 d4. c8 o4 b-4 a4 | o4 g4 b-8 o5 d8 f2 | o5 e-4. d8 c4 o4 b-4 | o5 c2. r4 | o5 d4. c8 o4 b-4 o5 d4 | o5 f4 g8 f8 d2 | o5 e-4 d8 c8 o4 b-4 g4 | o4 a2. r4';
const entry = {
  t16: 8,
  P1: enP1,
  P2: accomp(EN, ['0-2-4-3-1-3-5-3-', '0-2-4-5-4-3-2-1-'], { base: 50, vol: 7, mask: leadMask(enP1, 8, 128), scale: SCALE(10, MAJ), lift: 1, inst: 'acc' }),
  T: '@tbass q8 ' + bassline(EN, ['1---5---8---5---', '8---5---3---a---'], 34),
  V1: '',
  V2: '@horn v8 ' + gen(EN, '3-------7-------', 60),
  drums: '[k4 h8 h8 x4 h8 h8]8',
  echo: [['V1', 'P1', 12, 6, 0, 'vecho']],
};
const allclear = Object.assign({}, title, { loop: false });

/* ---------------- sound effects (lengths in frames) ---------------- */
const SFX = {
  gun: { N: '@sgun v7 #9 5', pri: 0 },
  hit: { N: '@sthud #6 4', B: '@stone v7 =72 2', pri: 1 },
  clink: { B: '@sbeep v7 =100 2', pri: 0 },
  boom: { N: '@sboom #4 16', B: '@sfall v8 =60 10', pri: 2 },
  boomL: { N: '@sboomL #2 30', A: '@sfall =55 26', B: '@sfall v10 =43 28', pri: 4 },
  bsFire: { N: '@sbig #1 30', A: '@sfall =52 20', pri: 4 },
  bside: { N: '@sgun #3 6', pri: 1 },
  ready: { B: '@sbeep v8 =79 3 r2 =84 3 r2 =91 6', pri: 1 },
  nope: { B: '@sbeep v6 =52 4', pri: 0 },
  hurt: { N: '@shurt #5 8', B: '@stone v9 =48 3 =45 4', pri: 2 },
  break: { N: '@scrash #4 16', A: '@sbeep =76 4 r2 =76 4 r2 =76 4', pri: 4 },
  blown: { A: '@sfall =79 26', N: '@snoise #6 10', pri: 3 },
  wrench: { B: '@swrench =96 3', pri: 0 },
  fixed: { A: '@scoin =72 3 =79 3 =84 10', pri: 3 },
  rescue: { A: '@scoin =76 3 =81 3 =88 3 =93 10', pri: 3 },
  repair: { A: '@scoin =72 3 =76 3 =79 3 =84 12', pri: 3 },
  power: { A: '@scoin =72 3 =76 3 =79 3 =84 3 =88 3 =91 12', pri: 4 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  perfect: { A: '@scoin =79 3 =83 3 =86 3 =91 3 =95 3 =98 14', B: '@scoin v8 =72 3 =76 3 =79 3 =84 3 =88 3 =91 14', pri: 4 },
  die: { A: '@sdie =67 46', N: '@scrash #5 22', pri: 5 },
  alert: { A: '@sbeep v10 =84 4 r3 =84 4 r3 =84 4', pri: 3 },
  dive: { A: '@sdive v9 =88 22', pri: 1 },
  drop: { B: '@stone v8 =64 3 =60 5', pri: 1 },
  pop: { N: '@sthud v8 #7 4', pri: 0 },
  flak: { N: '@sthud #2 6', B: '@stone v8 =45 4', pri: 1 },
  burst: { N: '@snoise #5 10', pri: 1 },
  charge: { A: '@szap v10 =60 6 =67 6 =72 6 =79 10', pri: 3 },
  thunder: { N: '@sthunder #1 40', pri: 4 },
  launch: { N: '@sdash #8 9', pri: 0 },
  tally: { A: '@scoin =84 3 =88 3 =91 12', pri: 3 },
  ok: { A: '@scoin =79 3 =84 3 =91 12', pri: 3 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
};

window.ZepMusic = { insts: I, songs: { v1fb, v2house, v3dnb, v4electro, title, story, st1, st2, st3, st4, st5, train, boss, final, start, clear, miss, over, warning, ending, entry, allclear }, sfx: SFX };
})();
