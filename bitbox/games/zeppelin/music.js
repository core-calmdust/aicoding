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
        const ch = TL[s0 + k]; const name = (o.faPre || 'fa') + '_' + (o.faQ || ch.q); if (name !== curInst) { out += ` @${name}`; curInst = name; }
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
function bassline(chart, pats, base, scale) {
  const TL = timeline(chart); let out = '';
  for (let bar = 0; bar < TL.length / 16; bar++) {
    const pat = (Array.isArray(pats) ? pats[bar % pats.length] : pats).replace(/\s/g, ''); let i = 0;
    while (i < 16) {
      const c = pat[i]; let m = 1; while (i + m < 16 && pat[i + m] === '-') m++;
      if (c === '.') { let r = 1; while (i + r < 16 && pat[i + r] === '.') r++; out += ` r${lenTok(r)}`; i += r; continue; }
      const s = bar * 16 + i, ch = TL[s]; let j = s; while (j < TL.length && TL[j] === ch) j++; const nx = TL[Math.min(TL.length - 1, j)] || ch;
      const r = rootIn(ch, base), nr = rootIn(nx, base), f = ch.iv[2], t = ch.iv[1];
      // 'a' is the half step under the next root (the chromatic approach is meant: こあ 12-13「ジャズっぽさを入れて、明らかにおかしい
      // 部分は修正」). Only where that note sits a half step above a tone of the chord still sounding (B natural under B♭ major,
      // E natural under E♭) — a minor ninth against the chord — it takes the scale tone under the root instead.
      const rubs = q => !ch.iv.some(x => (ch.pc + x - q) % 12 === 0) && ch.iv.some(x => (ch.pc + x + 1 - q) % 12 === 0);
      let ap = nr - 1; if (scale && rubs(ap)) while (!scale.includes(((ap % 12) + 12) % 12)) ap--;
      const p = { 1: r, 3: r + t, 5: r + f, 8: r + 12, o: r + 12, f: r + f - 12, a: ap, b: nr + 2, 7: r + (ch.iv[3] != null ? ch.iv[3] : 10) }[c];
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

/* ---------------- the stage arrangement (stages, boss, final): future-bass chiptune ----------------
   こあ 2026-12-12：
   - 「並木学ばり」は速さではない：フレーズの途中で一時的に転調するフック、美しい旋律、EDM をいち早く取り入れた作風
   - 「哀愁ある古のゲーム音楽っぽい野暮ったいメロディ」ではなく「最新鋭でクラブ的なチップチューン、美しさもある」
   - 4路線の試作から A フューチャーベースを選択。「繰り返しというよりはメロディックに、並木的な転調は入れたい」
   - 「打ち込みは donut dodo を超えるレベルで細かく」
   Not anyone's songs: the manner, in our own tunes.
   - form: intro (each song its own) → A (8 bars, half-time verse) → B (8 bars, the drop) → C (8 bars, the climax), and
     every one of the 24 bars of tune is written through: no four-bar riff played twice
   - harmony: IV–V–iii–vi and its relatives with major sevenths and added ninths; in bar 7 of every section the chart
     steps sideways inside the phrase (a chromatic mediant, a half or whole step up, the flat side) and finds its way
     home through a pivot note within two beats
   - the playing, note by note (fbLead): an accent on every downbeat, softer off-beat sixteenths, 32nd-note grace notes
     (`), portamento slides into leaps (/), accents (*), a lead voice that breathes in a little flat and starts its
     vibrato late, a staccato voice for the sixteenths, a dotted-eighth echo on the VRC6
   - the band: side-chain pumping chords (pm_/pmx_: the arpeggio chord swells back in after every beat), vocal chops on the
     VRC6 pulse (chop: a pitch flick on the attack), a pumping saw bass with approach notes, a triangle sub, and drums
     written hit by hit with velocities, 32nd and triplet-32nd hat rolls, ghost notes, claps on the snare, tom fills,
     risers and reverse cymbals into every section */
ins('sawb', { vol: [14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] });
// (こあ 2026-12-12「メロウでなくハードなサウンドに」「ベースはゴリゴリのノコギリ波で（悪魔城伝説的な）」) — sawG: the saw driven
// flat out with a hard edge that never dies away inside an eighth; fbH: a hard lead, thin 12.5% duty, no scoop, a fast narrow vibrato
ins('sawG', Object.assign(sus([15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11], [7, 4, 1, 0]), { arp: [12, 0, 0], arpLoop: 2 }));
// a long held saw (stage 4's intro; made in CHIP STUDIO 2026-12-14)
ins('sawSus', {"vol":[14,14,14,13,13,13,13,13,13,13,12,12,12,12,12,12,12,11,11,11,11,11,11,11,11,11,11,10,10,10,10,10,10,10,10,10,9,9,9,9,9,9,9,9,9,9,9,8,8,8,8,7,7,7,7,7,7,7,6,6,6,6,6,6,6,5,3,3,3,3,3,3,3,3,3,2,2,2,2,2,2,1,1,0,0,0,0,0,0,0,0,0,0,0]});
ins('sawP', Object.assign(sus([3, 6, 9, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9], [5, 3, 1, 0])));     // side-chained bass
ins('sawH', Object.assign(sus([12, 13, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 0])));
ins('tpl', { vol: [11, 9, 7, 6, 5, 4, 3, 2, 1, 0], duty: [2, 1] });
// lead: breathes in 3/8 of a semitone flat, settles in three frames, holds still, then a gentle vibrato after a quarter second
const FB_VIB = [1, 1, 1, 1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1];
ins('fbL', Object.assign(sus([12, 15, 14, 13, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]),
  { duty: [2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1], dutyLoop: 14, pit: [-6, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].concat(FB_VIB), pitLoop: 15 }));
ins('fbS', { vol: [14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [1, 1, 2, 2], pit: [-4, 2, 2] });
// fbO: the lead an octave apart in a fast flicker (15 Hz) with the duty breathing — the third colour of 4面's tune
// (こあ「主旋律のサウンドを変えたりして展開を出すともっといい」)
ins('fbO', Object.assign(sus([13, 15, 14, 13, 12, 12, 12, 11, 11, 11, 11, 10], [6, 4, 2, 1, 0]), { arp: [12, 12, 0, 0], arpLoop: 0, duty: [2, 2, 2, 2, 1, 1, 1, 1], dutyLoop: 0 }));
ins('fbH', Object.assign(sus([15, 15, 14, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10], [7, 5, 3, 1, 0]),
  { duty: [0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], dutyLoop: 8, pit: Array(12).fill(0).concat([1, 1, -1, -1, -1, -1, 1, 1]), pitLoop: 12 }));
// vocal chop: a flick down from a whole step above on the attack, a vowel-ish duty turn
ins('chop', { vol: [13, 12, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [3, 3, 2, 2, 1, 1, 2], pit: [32, -8, -8, -8, -8] });
ins('chopL', Object.assign(sus([11, 12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7], [4, 2, 1, 0]), { duty: [3, 3, 2, 2, 1, 1, 1, 2, 2, 2], dutyLoop: 4, pit: [32, -8, -8, -8, -8] }));
// pumping chords: every retrigger dips and swells back like a side-chained supersaw; pmx_ runs its arpeggio at 120 Hz
for (const q in FARPS) {
  const P = Object.assign(sus([1, 3, 5, 7, 8, 9, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8], [5, 3, 2, 1, 0]), { arp: FARPS[q], arpLoop: 0, duty: [2, 2, 1, 1] });
  ins('pm_' + q, P); ins('pmx_' + q, Object.assign({}, P, { arpX: 2 }));
}
const REST = '................';
// (こあ 2026-12-12「高速すぎるアルペジオは速度を落としていい」「高速アルペジオの和音感を広げて」「ループじゃなくて上から下から
//動かす感じ」) — the backing chords spread over two octaves and walk up and back down, two frames a tone instead of one or
// half a frame. pw_: pumping (side-chain swell on every retrigger); fs_: no swell, for stabs and held chords.
const WIDE = { M: [0, 7, 12, 16, 19, 24], m: [0, 7, 12, 15, 19, 24], '7': [0, 7, 10, 16, 19, 22], m7: [0, 7, 10, 15, 19, 22], maj7: [0, 7, 11, 16, 19, 23], sus4: [0, 7, 12, 17, 19, 24], dim: [0, 6, 12, 15, 18, 24], '6': [0, 7, 9, 16, 19, 21], add9: [0, 7, 14, 16, 19, 26], '5': [0, 7, 12, 19, 24, 31] };
const upDown = a => a.concat(a.slice(1, -1).reverse()), frames = (a, k) => a.flatMap(x => Array(k).fill(x));
for (const q in WIDE) {
  const ud = frames(upDown(WIDE[q]), 2);
  ins('pw_' + q, Object.assign(sus([1, 3, 5, 7, 8, 9, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8], [5, 3, 2, 1, 0]), { arp: ud, arpLoop: 0, duty: [2, 2, 1, 1] }));
  ins('fs_' + q, Object.assign(sus([14, 13, 12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7], [5, 3, 2, 1, 0]), { arp: ud, arpLoop: 0, duty: [2, 2, 1] }));
}
// the counter-melody's voice (こあ「副旋律をもっと艶やかに・がっつり」「中域に副旋律がしっかり」): a VRC6 pulse that swells in,
// turns from 25% to a thinner 18.75% as it holds, and sings with a slow vibrato once it has held a quarter second
ins('ctr', Object.assign(sus([7, 10, 12, 13, 13, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]),
  { duty: [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2], dutyLoop: 16, pit: Array(16).fill(0).concat(FB_VIB), pitLoop: 16 }));
ins('ctrS', { vol: [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], duty: [3, 3, 2] });

// the tempo the next song is written in (each song sets it before its parts are built): lengths are worked out in ticks,
// so 32nd graces, 32nd and triplet rolls and flams stay exact at any tempo (t16 5 = 180 bpm … 8 = 112 bpm)
let T16 = 6;
function Lt(ticks) {   // an MML length that the compiler turns into exactly this many ticks at T16
  const whole = 16 * T16; let L = Math.max(1, Math.round(whole / ticks));
  for (const c of [L, L - 1, L + 1, L - 2, L + 2]) if (c > 0 && Math.round(whole / c) === ticks) return c;
  throw new Error('no length for ' + ticks + ' ticks');
}
function tickTok(n) {  // a run of n ticks as tied lengths: whole notes, halves … sixteenths, then a short remainder
  const out = []; const whole = 16 * T16;
  for (const L of [1, 2, 4, 8, 16]) while (n >= whole / L) { out.push(L); n -= whole / L; }
  if (n > 0) out.push(Lt(n));
  return out;
}

/* --- the lead, note by note --- mini language: o5, v13, @inst, r8, notes a-g [+ -] len [.]; marks before a note:
   ` = a short grace a semitone below (`` a whole step), / = portamento from the note before, * = accent.
   '|' marks bars and is checked: every bar must add up to a whole note. The whole tune sounds an octave below what is written.
   o.x2: every length doubled (a tune written for 150 bpm breathing at half speed over 180 bpm drums) */
const NPC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function fbLead(src, o) {
  o = o || {};
  const k2 = o.x2 ? 2 : 1, tk = u => { const t = u * T16 * k2 / 2; if (t !== Math.floor(t)) throw new Error('fbLead: a length that falls between ticks'); return t; };
  const len = n => { const ls = tickTok(n); return ls.map((L, i) => (i ? '^' : '') + L).join(' '); };
  const chunks = src.split('|'); let pos = 0;
  let oct = 5, base = 13, force = '', cur = '', prevP = null, out = '';
  for (const chunk of chunks) {
    const start = pos;
    let carry = '';
    for (let t of chunk.trim().split(/\s+/).filter(Boolean)) {
      let m;
      if ((m = /^([*`\/]+)(o\d)$/.exec(t))) { carry = m[1]; t = m[2]; }
      if (t === 'L') { out += ' L'; continue; }
      if ((m = /^o(\d)$/.exec(t))) { oct = +m[1]; continue; }
      if ((m = /^v(\d+)$/.exec(t))) { base = +m[1]; continue; }
      if ((m = /^@(\w+)$/.exec(t))) { force = m[1] === 'auto' ? '' : m[1]; continue; }
      if ((m = /^r(\d+)(\.*)$/.exec(t))) { let n = 32 / +m[1], a = n; for (let k = 0; k < m[2].length; k++) { a /= 2; n += a; } out += ' ' + tickTok(tk(n)).map(L => 'r' + L).join(' '); pos += n; prevP = null; continue; }
      m = /^([*`\/]*)([a-g])([+\-]?)(\d+)(\.*)$/.exec(t); if (!m) throw new Error('fbLead: ' + t);
      let n = 32 / +m[4], a = n; for (let k = 0; k < m[5].length; k++) { a /= 2; n += a; }
      if (n !== Math.floor(n)) throw new Error('fbLead length ' + t);
      const p = (oct + 1) * 12 + NPC[m[2]] + (m[3] === '+' ? 1 : m[3] === '-' ? -1 : 0) - 12;
      const marks = carry + m[1], at = pos % 32; carry = '';
      const inst = force || (n * k2 <= 2 ? 'fbS' : 'fbL');
      if (inst !== cur) { out += ' @' + inst; cur = inst; }
      let v = base + (at % 8 === 0 ? 1 : 0) - (at % 4 === 2 && n <= 2 ? 2 : at % 2 ? 2 : 0) + (marks.includes('*') ? 1 : 0);
      v = Math.max(1, Math.min(15, v));
      if (marks.includes('/') && prevP != null) out += ' p' + Math.max(8, Math.ceil(Math.abs(p - prevP) * 16 / 5));
      const T = tk(n);
      if (marks.includes('`') && n > 2) {
        const g = p - (marks.includes('``') ? 2 : 1), gt = Math.floor(T16 / 2);
        out += ` v${Math.max(1, v - 2)} =${g} ${Lt(gt)} v${v} & =${p} ${len(T - gt)}`;
      } else out += ` v${v} =${p} ${len(T)}`;
      if (marks.includes('/') && prevP != null) out += ' p0';
      pos += n; prevP = p;
    }
    if ((pos - start) % 32) throw new Error('fbLead: a bar of ' + (pos - start) + '/32 near "' + chunk.trim().slice(0, 40) + '"');
  }
  return out;
}

/* --- drums, hit by hit: a grid per piece (16 steps), x hit, X accent, g ghost, r a 32nd pair, t a triplet-32nd burst;
   hats breathe by place in the beat, the build rows ramp their velocity. Exact in ticks at any T16. --- */
const HATV = [12, 7, 10, 8, 11, 7, 10, 8, 12, 7, 10, 8, 11, 7, 10, 9];
function dgrid(g, o) {
  o = o || {}; const order = ['h', 'g', 'o', 'H', 'T', 'k', 'K', 't', 'u', 'x', 's', 'S', 'B', 'c', 'Z', 'R']; let out = '';
  const h1 = Math.floor(T16 / 2), h2 = T16 - h1, t1 = Math.floor(T16 / 3), t2 = Math.floor((T16 - t1) / 2), t3 = T16 - t1 - t2;
  for (let st = 0; st < 16; st++) {
    const hits = order.filter(p => g[p] && g[p][st] && g[p][st] !== '.');
    if (!hits.length) { out += ' r16'; continue; }
    const main = hits.find(p => 'TkKtuxsSBRZc'.includes(p));
    const ch = g[hits[hits.length - 1]][st];
    let v = main ? 15 : (HATV[st] + (o.hv || 0));
    if (o.ramp) v = Math.round(6 + 9 * st / 15);
    if (!main && ch === 'X') v = 15; if (ch === 'g') v = 6;
    v = Math.max(1, Math.min(15, v));
    const pcs = hits.join('+'), soft = hits.filter(p => 'hgsHo'.includes(p)).join('+') || pcs;
    const roll = hits.map(p => g[p][st]).find(c => c === 'r' || c === 't');
    if (roll === 'r') out += ` v${v} ${pcs}${Lt(h1)} v${Math.max(4, v - 4)} ${soft}${Lt(h2)}`;
    else if (roll === 't') out += ` v${v} ${pcs}${Lt(t1)} v${Math.max(4, v - 3)} ${soft}${Lt(t2)} v${Math.max(4, v - 5)} h${Lt(t3)}`;
    else if (hits.includes('x') && (hits.includes('S') || hits.includes('s') || hits.includes('B'))) out += ` v${v} ${hits.filter(p => p !== 'x' && p !== 's' && p !== 'S' && p !== 'B').concat('x').join('+')}${Lt(2)} ${hits.includes('B') ? 'B' : hits.includes('S') ? 'S' : 's'}${Lt(T16 - 2)}`;   // clap a hair before the snare: a flam
    else out += ` v${v} ${pcs}16`;
  }
  return out + ' |';
}
// the bar shapes; each takes the bar's place in its 8-bar phrase (i) so no two neighbouring bars play alike
const DR = {
  none: () => ' r1 |',
  kick4: () => dgrid({ k: 'x...x...x...x...', h: '..x...x...x...x.' }),
  roll8: () => dgrid({ S: 'x.x.x.x.x.x.x.x.', k: 'x...x...x...x...' }, { ramp: 1 }),
  roll16: () => dgrid({ S: 'xxxxxxxxxxxxxxxx', k: 'x...x...x.......', R: '............x...' }, { ramp: 1 }),
  half(i) {        // half-time verse: kick, a clap on three, hats on the eighths with ghosts filling in
    const h = ['x.x.x.x.x.xgx.x.', 'x.x.xgx.x.x.xgx.', 'x.x.x.xgx.x.x.r.', 'x.xgx.x.x.xgt.r.'][i % 4];
    return dgrid({ k: i % 2 ? 'x......x..x.....' : 'x.........x.....', x: '........x.......', s: i % 4 === 3 ? '........x....gx.' : '........x.......', h: i === 7 ? 'x.x.x.x.........' : h,
      t: i === 7 ? '........x.x.....' : '', u: i === 7 ? '............x.xx' : '' });
  },
  drop(i) {        // the drop: trap hats with rolls that move every bar, open hat answers, clap+snare on three, a fill to close
    const h = ['xxrxxxxxxxtxxxxx', 'xxxxrxxxxxxxtxrx', 'xxrxxxtxxxxxxrrr', 'xxxxxxrxxxtxxxxx'][i % 4];
    if (i === 7) return dgrid({ k: 'x.....x.........', x: '........x.......', S: '........x.x.xxxx', h: 'xxrxxxtx........', R: '............x...' }, { hv: 1 });
    return dgrid({ k: ['x......x..x.....', 'x.....x...x..x..', 'x......x..x.....', 'x.....x...x...x.'][i % 4], x: '........x.......', S: '........x.......', s: i % 2 ? '.............g..' : '',
      h, o: i % 2 ? '..............x.' : '', c: i === 0 ? 'x...............' : '' });
  },
  climax(i) {      // the climax: the drop's kit with the snare doubled on the and-of-four and crashes on the turns
    const h = ['xrxxxrxxxxtxxrxx', 'xxxrxxtxxxxrxxtx', 'xrxxxxtxxrxxtxxx', 'xxtxxrxxxxxxrrrr'][i % 4];
    if (i === 7) return dgrid({ k: 'x.....x...x.....', S: '....x.x.x.xxxxxx', x: '........x.......', u: '..x.....', t: '......x.', Z: '........x.......' }, { ramp: 1 });
    return dgrid({ k: ['x......x..x...x.', 'x.....x...x.x...', 'x......x..x..x..', 'x.....x...x...xx'][i % 4], x: '........x.......', S: '........x.....x.', h, o: '...x.......x....', c: i % 4 === 0 ? 'x...............' : '' }, { hv: 1 });
  },
  houseLite(i) {   // house, filtered: four on the floor, clap on two and four, closed hats, a shaker of ghosts
    if (i === 7) return dgrid({ k: 'x...x...x...x...', x: '....x.......x...', s: '..........g.xgxx', h: 'xgxgxgxgxgxg....', R: '............x...' });
    return dgrid({ k: 'x...x...x...x...', x: '....x.......x...', h: ['xgxgxgxgxgxgxgxg', 'xgxgxgxgxgxgxgrg'][i % 2], s: i % 4 === 3 ? '...............g' : '' });
  },
  house(i) {       // house: the open hat on every off-beat, a 16th shaker, ghost snares, crashes on the turns
    if (i === 7) return dgrid({ k: 'x...x...x...x...', x: '....x.......x...', S: '........x.xxxxxx', o: '..x...x.........', R: '............x...' }, { ramp: 1 });
    return dgrid({ k: 'x...x...x...x...', x: '....x.......x...', o: '..x...x...x...x.', h: ['xxgxxxgxxxgxxxgx', 'xxgxxrgxxxgxxxgx', 'xxgxxxgxxxgxxrgx', 'xxgxxxgxxrgxxxrx'][i % 4],
      s: ['......g.........', '...........g..g.', '..g.......g.....', '.......g....g..g'][i % 4], c: i === 0 || i === 4 ? 'x...............' : '' });
  },
  midLite(i) {     // mid-tempo verse: a heavy backbeat, kick on one and the and-of-two, eighth hats with ghosts
    if (i === 7) return dgrid({ k: 'x.....x.........', S: '....x.......x.xx', x: '....x.......x...', t: '........x.x.....', u: '............x...', h: 'x.x.x.x.........' });
    return dgrid({ k: ['x.....x.........', 'x.....x...x.....', 'x.....x....x....', 'x.....x...x...x.'][i % 4], S: '....x.......x...', x: '....x.......x...', h: ['x.xgx.x.x.xgx.x.', 'x.x.x.xgx.x.x.xg'][i % 2], s: i % 4 === 2 ? '.........g......' : '' });
  },
  mid(i) {         // mid-tempo drop: 16th hats with rolls, the clap doubled, crashes, a tom run to close
    if (i === 7) return dgrid({ k: 'x.....x...x.....', S: '....x.......xxxx', x: '....x...........', t: '......x.x.......', u: '.........x.x....', h: 'xxrxxxtx........', R: '............x...' }, { hv: 1 });
    return dgrid({ k: ['x.....x...x.....', 'x.....x...x..x..', 'x.....x....x....', 'x.....x...x...xx'][i % 4], S: '....x.......x...', x: '....x.......x..x', s: '.......g......g.',
      h: ['xxrxxxxxxxtxxxxx', 'xxxxxrxxxxxxxtxx', 'xxrxxxxxtxxxxxrx', 'xxxxxxtxxxxrxrrr'][i % 4], o: '..............x.', c: i === 0 ? 'x...............' : '' }, { hv: -1 });
  },
  liquidLite(i) {  // liquid verse (180 bpm): a soft two-step, rim clicks, a shaker of sixteenths
    if (i % 8 === 7) return dgrid({ k: 'x.........x.....', x: '....x.......x...', h: 'xgxgxgxgxgxg....', R: '............x...' }, { hv: -2 });
    return dgrid({ k: 'x.........x.....', x: '....x.......x...', h: ['xgxgxgxgxgxgxgxg', 'xgxgxgxgxgxgxgrg'][i % 2] }, { hv: -2 });
  },
  liquid(i) {      // liquid funk: the two-step break with ghost snares, a ride-like open hat, fills on the turns
    if (i % 8 === 7) return dgrid({ k: 'x.........x.....', S: '....x.......x.xx', s: '.g....g.gg......', h: 'xgxgxgxg........', t: '........x.......', u: '..........x.....' });
    return dgrid({ k: ['x.........x.....', 'x.........x..x..', 'x.....x...x.....', 'x.........x...x.'][i % 4], S: '....x.......x...', x: '....x.......x...', s: ['.......g.g....g.', '..g....g......g.', '.......g.g..g...', '.g.....g.g....gg'][i % 4],
      h: ['xgxgxgxgxgxgxgxg', 'xgxgxgxgxrxgxgxg'][i % 2], o: '..x.......x.....', c: i % 8 === 0 ? 'x...............' : '' }, { hv: -1 });
  },
  hard(i) {        // hard mid-tempo: double kicks, the snare and clap on two and four with a flam, crashes on every other bar, tom runs
    if (i === 7) return dgrid({ k: 'x.x...x.x.......', S: '....x...x.xxxxxx', x: '....x...........', t: '........x.x.....', u: '..........x.x...', c: 'x...............', R: '............x...' }, { hv: 2 });
    return dgrid({ k: ['x.x...x.x.x...x.', 'x.x...x.xx....x.', 'x.x...x.x.x...xx', 'x.x...xxx.x...x.'][i % 4], S: '....x.......x...', x: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: i % 2 ? '..............x.' : '', c: i % 2 ? '' : 'x...............', s: '...........g....' }, { hv: 2 });
  },
  dnbHard(i) {     // the boss break, hard (こあ「キック、ベース感、もっと重く」: the heavy kick K and snare B): the snare doubled, a ride of open hats, crashes, rolls into every fourth bar
    if (i % 4 === 3) return dgrid({ K: 'x.........x.....', B: '....x...x.x.rrrr', x: '....x...........', h: 'xxxxxxxx........', u: '........x.x.....', c: 'x...............', R: '............x...' }, { hv: 1 });
    return dgrid({ K: ['x.........x.....', 'x.........x..x..', 'x.....x...x.....', 'x.........x.x.x.'][i % 4], B: '....x.......x...', x: '....x.......x...', s: '.g....g..g....g.', h: 'xxrxxxxxxxtxxxxx', o: '..x...x...x...x.', c: i % 4 === 0 ? 'x.......x.......' : '' }, { hv: 1 });
  },
  club(i) {        // (こあ「ループシーケンスで展開するクラブっぽい感じ」) four on the floor with a hard flammed backbeat, the open hat
    // on every off-beat, sixteenth hats that breathe, a crash on each phrase, a roll to close it
    if (i % 8 === 7) return dgrid({ k: 'x...x...x...x...', S: '....x...x.xxrrrr', x: '....x...........', o: '..x...x.........', R: '............x...' }, { hv: 2 });
    return dgrid({ k: i % 4 === 3 ? 'x...x...x...x.x.' : 'x...x...x...x...', S: '....x.......x...', x: '....x.......x...', o: '..x...x...x...x.', h: ['xgxxxgxxxgxxxgxx', 'xgxxxgxxxgxrxgxx'][i % 2], c: i % 8 === 0 ? 'x...............' : '' }, { hv: 1 });
  },
  techno(i) {      // hard techno for the last boss: the heavy kick on every beat, the clap, a ride of open hats on the off-beats,
    // sixteenth hats, the heavy snare joining on the turns, crashes, a snare roll into every eighth bar
    if (i % 8 === 7) return dgrid({ K: 'x...x...x...x...', x: '....x.......x...', B: '........x.xxrrrr', o: '..x...x.........', R: '............x...' }, { hv: 2 });
    return dgrid({ K: 'x...x...x...x...', x: '....x.......x...', B: i % 4 === 3 ? '............x.x.' : '', o: '..x...x...x...x.', h: ['xxxxxxxxxxxxxxxx', 'xxxxxrxxxxxxxrxx'][i % 2], c: i % 8 === 0 ? 'x...............' : '' }, { hv: 2 });
  },
  liquidHard(i) {  // (こあ「スネアやキックをもっとバッチバチに」「スネアはもっと重いバシっとした音」: the heavy snare B) the two-step with every kick and snare at full force: the snare a flam
    // with a snare roll into it, the kick doubled, no ghost snares, bright hats, a crash at each phrase
    if (i % 8 === 7) return dgrid({ k: 'x.x.......x.x...', B: '....x...x.x.rrrr', x: '....x...........', h: 'xxxxxxxx........', t: '........x.......', u: '..........x.....', R: '............x...' }, { hv: 2 });
    return dgrid({ k: ['x.x.......x.....', 'x.x.......x..x..', 'x.x...x...x.....', 'x.x.......x.x.x.'][i % 4], B: ['....x.......x...', '....x.......x..r', '....x.......x...', '....x..r....x...'][i % 4], x: '....x.......x...',
      h: ['xxxxxxxxxxxxxxxx', 'xxxxxrxxxxxxxxrx'][i % 2], o: '..x.......x.....', c: i % 8 === 0 ? 'x...............' : '' }, { hv: 2 });
  },
  dnb(i) {         // double time for the boss: kick on one and the and-of-two, snare on two and four
    if (i === 7) return dgrid({ k: 'x.........x.....', S: '....x...x.x.xxxx', h: 'x.x.x.x.........', u: '........x.x.....', R: '............x...' });
    return dgrid({ k: ['x.........x.....', 'x.........x..x..', 'x.....x...x.....', 'x.........x...x.'][i % 4], S: '....x.......x...', x: '....x.......x...', s: i % 2 ? '.g....g.......g.' : '..g.......g.....',
      h: ['xxxxxxxxxxxxxxxx', 'xxrxxxxxxxtxxxxx'][i % 2], c: i === 0 ? 'x...............' : '' });
  },
};
const drums8 = (kind, over, n) => Array.from({ length: n || 8 }, (_, i) => (over && over[i]) || DR[kind](i % 8)).join('');
const X2 = chart => chart.trim().split(/\s+/).map(b => { const c = b.split('|'); return c.length === 2 ? c.join(' ') : b + ' ' + b; }).join(' ');

/* --- the counter-melody: a second tune in the middle (G3–C5), under the lead, that moves where the lead rests or holds and
   holds where the lead is busy. Every half bar: if the lead starts three or more notes there, a long guide tone (third or
   seventh, the nearest to where the line is); otherwise a figure of eighths that walks the chord toward the next chord's
   guide tone and leans into it from a half step below. Strong beats are always chord tones. o.lo / o.hi: the range;
   o.v: the volume; o.motion 0..1: how often a quiet half bar gets a figure rather than a held note.
   2026-12-13 (こあ「ジャズっぽさを入れて明らかにおかしい部分は修正。元は並木学的な雰囲気にしたいけどやりすぎるので抑えたのが
   現在の結果」): the half-step lean is the point and stays. Two things are put right —
   - a lean that sits a half step above a tone of the chord it sounds over (a minor ninth against the chord, e.g. B natural
     over B♭ major on the way to C) leans from the scale tone (o.scale) on that side instead;
   - a short note that came out the same as the one before was struck again (C C C C C); it is held on now (half-bar
     notes still breathe again). --- */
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
    if (!move) { const g = pick(byNear(guides, prev).concat(byNear(all, prev)), s0, 8); if (g == null) rest(8); else put('ctr', g, 8, vb); continue; }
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
    notes.forEach((p, i) => { const L = lens[i], q = clear(p, s0 + st, L) ? p : pick(byNear(ct, p), s0 + st, L); if (q == null) rest(L); else put(i === 0 || L >= 2 && i !== 1 ? 'ctr' : 'ctrS', q, L, vb + (i === 0 ? 1 : 0)); st += L; });
    if (lean == null) rest(2); else put('ctr', lean, 2, vb);
  }
  return out;
}

/* --- one song: o.secs = [{ chart, pad, padI, padV, chop, chopV, chopI, bass, bassI, bassV, tri, drums }] in order;
   o.keys = [[fromBar, toBar, semitones]]: a stretch played in another key (compileSong shifts every pitched part) --- */
function fbSong(o) {
  const t16 = T16;
  const out = { t16, P1: fbLead(o.lead, { x2: o.x2 }), P2: '', V2: '', S: '', T: '@tbass q8', V1: '', drums: '' };
  const total = o.secs.reduce((a, s) => a + s.chart.trim().split(/\s+/).length, 0) * 16;
  const mask = leadMask(out.P1.replace(/\bL\b/g, ''), t16, total); let off = 0;
  const leadP = []; for (const e of Chip_.compileLine(out.P1.replace(/\bL\b/g, ''), { t16, macros: {}, instIdx: () => 0 }).ev) for (let k = Math.round(e.t / t16); k < Math.round((e.t + e.d) / t16) && k < total; k++) leadP[k] = e.p;
  for (const s of o.secs) {
    const n = s.chart.trim().split(/\s+/).length, raw = s.raw || {};
    out.P2 += raw.P2 || (s.arp ? accomp(s.chart, s.arp, { base: s.arpBase || 50, vol: s.arpV || 8, inst: s.arpI || 'acc' }) : accomp(s.chart, s.pad || [REST], { base: 52, vol: s.padV || 6, faBase: s.faBase || 55, faPre: s.padI || 'pm', faQ: s.faQ }));
    out.V2 += raw.V2 || (s.ctr ? counter(s.chart, mask, off, Object.assign({ v: s.ctrV || 11, leadP, scale: o.scale }, s.ctr === true ? {} : s.ctr)) : accomp(s.chart, s.chop || [REST], { base: s.chopBase || 62, vol: s.chopV || 6, inst: s.chopI || 'chop' }));
    out.S += raw.S || (' @' + (s.bassI || 'sawP') + ' v' + (s.bassV || 15) + ' ' + bassline(s.chart, s.bass || [REST], s.bassBase || o.bassBase || 43, o.scale));
    out.T += raw.T || (' ' + bassline(s.chart, s.tri || [REST], o.triBase || 31, o.scale));
    off += n * 16;
    if (s.drums.split('|').filter(x => x.trim()).length !== n) throw new Error('fbSong: drums are not ' + n + ' bars');
    out.drums += s.drums;
  }
  out.drums = out.drums.replace(/\|\s*$/, '');
  if (o.keys) out.keys = o.keys;
  out.echo = [['V1', 'P1', 3 * t16 * (o.x2 ? 2 : 1), o.echoDrop || 5, 0, 'vecho']];
  return out;
}
// the section shapes most songs share (each song changes what it needs)
const VERSE = { ctr: { motion: 0.75 }, ctrV: 10, pad: ['F---F---F---F---'], padI: 'pw', padV: 4, chop: ['....3.......5...', '......4.....3...', '....3.......5.4.', '..........2.3...'], chopV: 4, bass: ['1-------1---5---', '1-------1-----a-'], bassI: 'sawH', bassV: 10, tri: ['1-------1-------'] };
const DROP = { ctr: { motion: 0.85 }, ctrV: 12, pad: ['F-F-F-F-F-F-F-F-', 'F-F-F-F-F-F-F---'], padI: 'pw', padV: 7, chop: ['5.5.5...3.4.5...', '4.4.3...2.3.5.4.', '5.5.4...3.2.3...', '4.3.2.3.4.5.4.3.'], chopV: 6, bass: ['1---1---1---1-a-', '1---1---1-8-1---'], tri: ['1-------1-------'] };
const CLIMAX = { ctr: true, ctrV: 12, pad: ['F-F-F-F-F-F-F-F-', 'F---F-F-F---F-F-'], padI: 'pw', padV: 7, chop: ['5.4.3.4.5...3.2.', '3.4.5.4.3...4.5.', '5.5.4.3.4.4.3.2.', '1.2.3.4.5.4.3.2.'], chopV: 6, bass: ['1---1---1-8-1-a-', '1-8-1---1---1-a-'], tri: ['1-------1-------'] };
const S_ = (base, more) => Object.assign({}, base, more);
// (こあ 2026-12-12「曲を終止形っぽい感じでちゃんと終わった感が出てからボスを出して欲しい」) — every stage tune ends on its
// dominant and then lands here: two bars on the tonic, the chord and bass struck with the kick, heavy snare and crash on
// the one and held for a bar, the tune's last note ringing on half a bar more, then a breath of silence before WARNING.
const CODA = (chord, o) => S_({ chart: chord + ' ' + chord, pad: ['F---------------', REST], padI: 'pw', padV: 11, bass: ['1---------------', REST], bassI: 'sawG', bassV: 14,
  tri: ['1---------------', REST], drums: dgrid({ K: 'x...............', B: 'x...............', c: 'x...............' }) + dgrid({}) }, o || {});
// (こあ 2026-12-12「ジャンルを統一すると同じような曲に聞こえる。雰囲気は統一しつつ曲ごとの個性を」) — one family, five
// rooms: 1面 a galloping sortie at sundown, 2面 breakbeat in the storm, 3面 industrial big beat, 4面 liquid funk, 5面 future bass that saves its
// biggest lift for last, the boss at 180 bpm, the final in the 1面 manner

/* STAGE 1 — "Sunset Sortie" (C minor), 150 bpm (こあ 2026-12-12「1面の曲：ちょっと呑気すぎる感じなのでもっと激しく戦いへ向かう
   ような曲に」→「転調しようとしすぎててうんざりなのと、4536進行を無しにして。イントロはいい感じ」): the ALBATROSS going out
   to war at sundown. A galloping saw bass (an eighth and two sixteenths to every beat) under power-chord stabs, the heavy kick
   and snare driving double time, a heroic minor tune, and a last charge that runs straight into the boss (stages.js bars 44).
   The whole song stays in C minor: no turns into other keys, no IV–V–iii–vi (A♭–B♭–Gm–Cm here).
   in — stop-time stabs, a roll, a pick-up (kept as it was)      A — the gallop and the call to arms over the falling i–♭VII–♭VI–V
   B — the hook over iv–v–i–♭III      C — the climb: arpeggios and a tune rising in eighths over ♭VI–♭VII–i twice
   B' — the hook again, harder      E — the charge: the call again, then hammered stop-time hits into the roll. */
T16 = 6;
DR.charge = i => {        // double time, hard: the heavy kick on the off-sixteenths, the heavy snare on two and four, crashes every four bars
  if (i % 8 === 7) return dgrid({ K: 'x.x...x.x.......', B: '....x...x.x.rrrr', x: '....x...........', h: 'x.x.x.x.........', t: '........x.x.....', u: '............x.x.', R: '............x...' }, { hv: 2 });
  return dgrid({ K: ['x.x...x.x.x.....', 'x.x...x.x.x...x.', 'x.x...x.x.x..x..', 'x.xx..x.x.x...xx'][i % 4], B: '....x.......x...', x: '....x.......x...', s: '.......g......g.',
    h: ['x.xxx.xxx.xxx.xx', 'x.xxx.xxx.xxx.rx'][i % 2], o: '..x.......x.....', c: i % 4 === 0 ? 'x...............' : '' }, { hv: 2 });
};
DR.chargeLite = i => {   // the verse: the same drive with the plain snare and eighth hats
  if (i % 8 === 7) return dgrid({ K: 'x.x...x.x.......', S: '....x...x.x.xxxx', x: '....x...........', h: 'x.x.x.x.........', R: '............x...' }, { ramp: 1 });
  return dgrid({ K: ['x.....x.x.x.....', 'x.x...x...x...x.', 'x.....x.x.x.....', 'x.x...x.x.x..x..'][i % 4], S: '....x.......x...', x: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', c: i % 8 === 0 ? 'x...............' : '' }, { hv: 1 });
};
const GALLOP = { bass: ['1-111-111-111-11', '1-111-111-111-5a'], bassI: 'sawG', bassV: 13, tri: ['1...1...1...1...'] };
const STAB = { pad: ['F..F..F.F..F..F.', 'F..F..F.F..F.FFF'], padI: 'fs', faQ: '5', padV: 7 };
// (こあ 2026-12-12「ひたすら高音域に持っていって、終止できずに次のフェイズに戻るメロディが多い」「Aメロ、Bメロ、サビを意識」)
// the song as a song: Aメロ low and spoken, landing on the tonic; Bメロ in the middle, holding its last note on the dominant;
// the サビ the high hook, every four bars a long note, landing on the tonic; then Bメロ and サビ again and the coda.
const s1A = '*o6 g8 g16 g16 o7 c8 d8 e-4 d8 c8 | o7 d4. c8 o6 b-8 a-8 b-8 o7 d8 | o7 c4. o6 b-8 a-8 g8 a-8 o7 c8 | o7 c4 d8 o6 b8 g4 r4 |' +
  '*o6 g8 g16 g16 o7 c8 d8 e-4 f8 g8 | o7 f4. e-8 d8 c8 d8 f8 | o7 e-4 c8 o6 a-8 g4 o7 d8 o6 b8 | o7 c2. r4 |';   // (12-13: A♭ fell to B by an augmented second; it steps to G now)
const s1Bm = 'o6 a-4 a-8 b-8 o7 c4 o6 b-8 a-8 | o7 c4. e-8 c4 o6 a-4 | o6 a-4 a-8 b-8 o7 c4 d8 c8 | o7 c4. o6 a-8 f2 |' +
  'o6 b-4 b-8 o7 c8 d4 e-8 d8 | o7 f4. d8 o6 b-4 o7 d4 | o7 c4 c8 d8 c4 o6 g4 | o6 b2 o7 d4 r4 |';
// (12-13: the サビ's second bar ends on G, a third under the high B♭, instead of leaping a seventh up to it from C)
const s1S6 = '*o7 g4. f8 e-8 d8 e-8 g8 | o7 a-4. g8 e-4 g4 | o7 b-4. a-8 g8 f8 g8 b-8 | o7 f2 d4 r4 |' +
  '*o7 e-4. f8 e-8 c8 e-8 a-8 | o7 a-4. g8 f4 c4 |';
const ST1_A = 'Cm Bb Ab Gsus4|G Cm Bb Ab|G Cm', ST1_B = 'Ab Ab Fm Fm Bb Bb Gsus4 G', ST1_S = 'Cm Ab Eb Bb Ab Fm Gsus4|G Cm';
const ST1_BM = { chart: ST1_B, ctr: { motion: 0.7 }, ctrV: 11, arp: ['0123454321012345', '5432101234543210', '0123432101234543', '5432123454321012'], arpV: 7, arpBase: 50,
  bass: ['1111111111111111', '1111111111111a1a'], drums: drums8('chargeLite', [null, null, null, null, DR.charge(0), DR.charge(1), DR.charge(2)]) };
const st1 = fbSong({
  scale: SCALE(0, MIN),   // the key, for the leans and approach notes that would rub against their chord (2026-12-13)
  secs: [
    { chart: 'Cm Cm Ab Bb', pad: ['F.....F.F.......', 'F.....F.F.......', 'F..F..F.F..F..F.', 'F..F..F.F..F.FFF'], padI: 'fs', faQ: '5', padV: 8,
      bass: ['1.....1.1.......', '1.....1.1.......', '1-111-111-111-11', '1-111-111-111-5a'], bassI: 'sawG', bassV: 13, tri: ['1.....1.1.......', '1.....1.1.......', '1...1...1...1...', '1...1...1...1-1-'],
      drums: dgrid({ K: 'x.....x.x.......', B: 'x.....x.x.......', c: 'x.....x.x.......' }) + dgrid({ K: 'x.....x.x.......', B: 'x.....x.x.......', c: 'x.......x.......', R: '............x...' }) + DR.chargeLite(1) + DR.roll16() },
    S_(GALLOP, S_(STAB, { chart: ST1_A, ctr: { motion: 0.8 }, ctrV: 11, drums: drums8('chargeLite') })),
    S_(GALLOP, ST1_BM),
    S_(GALLOP, { chart: ST1_S, ctr: true, ctrV: 12, pad: ['F-F-F-F-F-F-F-F-', 'F-F-F-F-F-F-F---'], padI: 'pw', padV: 8, bassV: 14, drums: drums8('charge') }),
    S_(GALLOP, ST1_BM),
    S_(GALLOP, { chart: 'Cm Ab Eb Bb Ab Fm Gsus4 G', ctr: true, ctrV: 12, pad: ['FFF-F-FFF-F-F-FF', 'F-FFF-F-FFFFFFFF'], padI: 'pw', padV: 9, bassV: 14,
      drums: DR.charge(0) + DR.charge(1) + DR.charge(2) + DR.charge(3) + dgrid({ K: 'x.....x.x.....x.', B: 'x.....x.x.....x.', c: 'x...............' }) + dgrid({ K: 'x.....x.x.....x.', B: 'x.....x.x.....x.' }) + DR.roll8() + DR.roll16() }),
    CODA('Cm', { bassV: 14 }),
  ],
  lead: 'r1 | r1 | r1 | v12 r2 o6 g8 b-8 o7 c8 d8 | L ' +
    'v13 ' + s1A +                                                         // Aメロ
    'v13 ' + s1Bm +                                                        // Bメロ
    'v14 ' + s1S6 + 'o7 c4 d8 e-8 d4 o6 b4 | o7 c2. r4 |' +                // サビ
    'v13 ' + s1Bm +                                                        // Bメロ
    'v15 ' + s1S6 + 'o7 c4 d8 e-8 d4 c4 | o7 d4. f8 d4 o6 b4 | o7 c1. r2',  // サビ, into the coda
});

// shared by the boss songs: a sequencer line: bars of 16 steps (semitones over the root, null = rest), each bar moved by tr[i]; accents on the beat
function seqLine(bars, root, inst, vol, tr, len) {
  let out = ' @' + inst;
  bars.forEach((pat, i) => { const t = (tr && tr[i]) || 0; pat.forEach((o, st) => { if (o == null) { out += ' r16'; return; } out += ` v${Math.max(1, Math.min(15, vol + (st % 4 === 0 ? 2 : 0) - (st % 2 ? 1 : 0)))} =${root + o + t} ${len || 16}`; }); });
  return out;
}
const _ = null;
const SQ = [   // the sequencer figures (E = 0)
  [0, 7, 12, 7, 10, 7, 12, 7, 0, 7, 12, 15, 14, 12, 10, 7],
  [0, 7, 12, 7, 10, 7, 12, 7, 0, 7, 12, 7, 15, 14, 12, 10],
  [0, 12, 7, 12, 10, 12, 7, 12, 0, 12, 7, 12, 15, 12, 14, 12],
  [12, 10, 7, 10, 12, 15, 14, 12, 10, 7, 5, 7, 10, 7, 3, 2],
];
const AN = [   // the VRC6's answer: off-beat stabs an octave up, interlocking with the figure
  [_, _, 12, _, _, 15, _, 12, _, _, 19, _, 17, _, 15, _],
  [_, _, 12, _, _, 15, _, 17, _, _, 19, _, 22, _, 19, _],
  [_, 24, _, 22, _, 19, _, 22, _, 24, _, 22, _, 19, _, 17],
];
const PEDAL = [[0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 10, 0, 12, 0], [0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 0, 12, 0, 10, 12, 10]];
const rep = (arr, n) => Array.from({ length: n }, (_, i) => arr[i % arr.length]);
const RC = [0, 0, 3, 3, 5, 5, 8, 10];   // the climb of the B section, over the pedal

/* STAGE 2 — "Storm Front" (G minor), 150 bpm breakbeat (こあ 2026-12-12「2、3面の曲がイメージと合わないので、一から合うと
   思う曲を」): night, rain and lightning. A chopped break instead of four on the floor; the rain is a fast arpeggio falling
   high over everything, the thunder a crash and a low tom on the turns; a rolling saw bass; a tune that runs ahead of the storm.
   in — the rain alone, a thunderclap, the break, a roll       A — the verse over the rain
   B — the drop: the pumping chords, the hook       C — the climb (the tune lifts over a rising bass), home through G major
   B' — the drop again, the climax kit.  (12-12 rewritten as Aメロ・Bメロ・サビ in G minor, below.) */
T16 = 6;
// the break (amen-like, chopped a new way every bar) and its lighter verse form; the thunder (crash + low tom) on every fourth bar
DR.breaksLite = i => {
  if (i % 8 === 7) return dgrid({ k: 'x.x.......x.....', s: '....x...x.x.xxxx', h: 'x.x.x.x.........', R: '............x...' }, { ramp: 1 });
  return dgrid({ k: ['x.x.......xx....', 'x.x.......x.....', 'x.x.......xx....', 'x.x.......x..x..'][i % 4], s: '....x.......x...', x: '....x.......x...',
    h: ['x.xgx.x.x.xgx.x.', 'x.x.x.xgx.x.x.xg'][i % 2], c: i % 4 === 0 ? 'x...............' : '', T: i % 4 === 0 ? 'x...............' : '' }, { hv: -2 });
};
DR.breaks = i => {
  if (i % 8 === 7) return dgrid({ k: 'x.x.......x.....', S: '....x...x.xrxxrr', x: '....x...........', h: 'xxrxxxtx........', t: '........x.......', u: '..........x.....', R: '............x...' }, { hv: 1 });
  return dgrid({ k: ['x.x.......xx....', 'x.x.......x..x..', 'x.x.......xx....', '..x.x.....x.x...'][i % 4], S: '....x.......x...', x: '....x.......x...',
    s: ['.......g.g.....g', '..g....g.g....g.', '.......g.g..g..g', '.g.....g.g....gg'][i % 4], h: ['xxrxxxxxxxtxxxxx', 'xxxxxrxxxxxxxrxx', 'xxrxxxxxtxxxxxxx', 'xxxxxxrxxxtxxrrr'][i % 4],
    o: i % 2 ? '..............x.' : '', c: i % 4 === 0 ? 'x...............' : '', T: i % 4 === 0 ? 'x.........x.....' : '' }, { hv: 1 });
};
// the rain: a written-out arpeggio falling from high, never the same way twice in a row
const RAIN = ['5432543254325431', '5342534253425310', '5432543254315432', '5342534254321012'];
const STORM_B = { ctr: true, ctrV: 12, pad: ['F-F-F-F-F-F-F-F-', 'F-F-F-F-F-F-F---'], padI: 'pw', padV: 7, bass: ['1-.1..8.1-.1.5a.', '1-.1..8.1-.1.8-a'], bassI: 'sawG', bassV: 13, tri: ['1-.1....1-.1....'] };
// (こあ「Aメロ、Bメロ、サビを意識」「終止できずに次のフェイズに戻るメロディを直して」) — no turns into other keys any more:
// Aメロ over the rain, landing on G; Bメロ climbing a step a bar under the same short figure and holding on D; the サビ on
// ♭VI–♭VII–i, a long note every two bars, landing on G; Bメロ and サビ again, the last one into the coda
const s2A = 'r8 o6 d8 f8 g8 b-4 a8 g8 | o6 g4. f8 e-8 f8 g8 b-8 | o6 g4 e-8 g8 b-4 a8 g8 | o6 g4 a8 f+8 d4 r4 |' +
  'r8 o6 d8 f8 g8 b-4 o7 c8 d8 | o7 e-4. d8 c8 o6 b-8 g8 b-8 | o7 c4 o6 b-8 g8 a4 f+8 a8 | o6 g2. r4 |';
const s2Bm = 'r8 o6 g16 g16 b-8 g8 r8 o7 c8 o6 b-8 g8 | r8 o6 a16 a16 o7 c8 o6 a8 r8 o7 d8 c8 o6 a8 | r8 o6 b-16 b-16 o7 d8 o6 b-8 r8 o7 e-8 d8 o6 b-8 | o7 c4. o6 a8 f4 r4 |' +
  'r8 o6 g16 g16 b-8 g8 r8 o7 c8 o6 b-8 g8 | r8 o6 a16 a16 o7 c8 o6 a8 r8 o7 d8 f8 d8 | o7 e-4 d8 c8 o6 b-4 g4 | o6 a2 f+4 r4 |';
const s2S6 = '*o7 g8. f16 g8 b-8 r16 g16 f8 e-8 g8 | o7 a8. g16 a8 o8 c8 r16 o7 a16 g8 f8 a8 | o7 b-4. a8 g4 d4 | o7 f4 d8 o6 b-8 g4 r4 |' +
  '*o7 g8. f16 g8 b-8 r16 g16 f8 e-8 d8 | o7 c4. d8 c8 o6 a8 f8 a8 |';
const ST2_BM = { chart: 'Cm7 Dm7 Ebmaj7 F Cm7 Dm7 Ebmaj7 D', ctr: { motion: 0.9 }, ctrV: 12, arp: ['5432543254325432', '0123454321012345', '5342534253425342', '0123450123454321'], arpV: 7, arpBase: 55,
  bass: ['1-.1..8.1-.1.5a.', '1-.1..8.1-.1.8-a', '1-.1..8.1-.1.5-a', '1-.1-.8.1-.1-8-a'], bassI: 'sawG', bassV: 13, tri: ['1-.1....1-.1....'], drums: drums8('breaksLite', [null, null, null, null, DR.breaks(0), DR.breaks(1), DR.breaks(2)]) };
const st2 = fbSong({
  scale: SCALE(7, MIN),   // the key, for the leans and approach notes that would rub against their chord (2026-12-13)
  bassBase: 36,   // (こあ 12-12「ノコギリのベースがオクターブ高すぎて低域の迫力がない、どっしり」) roots C2–G2, not C3–F3
  secs: [
    { chart: 'Gm7 Gm7 Ebmaj7 F', arp: RAIN, arpV: 6, arpBase: 55, tri: [REST, REST, '1-.1....1-.1....', '1-.1....1-.1-1-.'],
      bass: [REST, REST, '1-.1..8.1-.1.5a.', '1-.1..8.1-.1.8-a'], bassI: 'sawG', bassV: 12,
      drums: dgrid({ c: 'x...............', T: 'x...............', u: '..x.............' }) + dgrid({ h: 'x.x.x.x.x.x.x.x.' }, { hv: -3 }) +
        dgrid({ k: 'x.x.......xx....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }) + dgrid({ k: 'x.x.......x.....', S: '....x...x.x.xxxx', h: 'x.x.x.x.........', R: '............x...' }, { ramp: 1 }) },
    { chart: 'Gm7 Ebmaj7 Cm7 Dsus4|D Gm7 Ebmaj7 Cm7|D Gm7', ctr: { motion: 0.8 }, ctrV: 11, arp: RAIN, arpV: 6, arpBase: 55,
      bass: ['1-------..1-8---', '1-------..1-8-a-'], bassI: 'sawH', bassV: 11, tri: ['1-------1-------'], drums: drums8('breaksLite') },
    ST2_BM,
    S_(STORM_B, { chart: 'Ebmaj7 F Gm7 Gm7 Ebmaj7 F Dsus4|D Gm7', drums: drums8('breaks', [DR.climax(0)]) }),
    ST2_BM,
    S_(STORM_B, { chart: 'Ebmaj7 F Gm7 Gm7 Ebmaj7 F Dsus4 D', pad: ['FFF-F-FFF-F-F-FF', 'F-FFF-F-FFFFFFFF'], padV: 8, drums: drums8('breaks', [DR.climax(0), null, null, null, DR.climax(4)]) }),
    CODA('Gm'),
  ],
  lead: 'r1 | r1 | r1 | v12 o5 d16 f16 g16 a16 b-16 o6 c16 d16 f16 g4 r4 | L ' +
    'v13 ' + s2A +                                                          // Aメロ
    'v13 ' + s2Bm +                                                         // Bメロ
    'v14 ' + s2S6 + 'o6 g4 a8 b-8 a4 f+4 | o6 g2. r4 |' +                    // サビ
    'v13 ' + s2Bm +                                                         // Bメロ
    'v15 ' + s2S6 + 'o6 g4 a8 b-8 a4 g4 | o6 a4. o7 c8 o6 a4 f+4 | o6 g1. r2',  // サビ, into the coda
});

/* STAGE 3 — "Red Canyon" (E minor), 129 bpm industrial big beat (こあ 2026-12-12「2、3面の曲がイメージと合わないので、一から
   合うと思う曲を」): low over a burning foundry valley. Heavy and hot rather than fast: the heavy kick syncopated under a
   heavy snare on two and four, the clap and rim struck like hammers on an anvil, a gritty saw riff that follows the chords
   with octave jumps, a riff-like verse and a broad, heroic hook in G that turns to B-flat for a bar.
   in — the anvil alone, the riff, the kit, a roll       A — the riff verse       B — the hook (G major colours)
   C — the floor drops: held chords, the tune in long notes, the build       B' — the hook again, harder.
   (12-12 rewritten as Aメロ・Bメロ・サビ in E minor, below.) */
T16 = 7;
// the saw riff: 16 steps a bar of semitones over the root of the chord sounding at that step (null = rest), accents on the beat
function riffLine(chart, pats, base, inst, vol) {
  const TL = timeline(chart); let out = ' @' + inst;
  for (let s = 0; s < TL.length; s++) {
    const o = pats[Math.floor(s / 16) % pats.length][s % 16]; if (o == null) { out += ' r16'; continue; }
    const r = ((TL[s].pc - base % 12) % 12 + 12 + 5) % 12 - 5;   // the chord's root, -5 … +6 semitones from the base
    const n = o % 12 === 10 && TL[s].iv.includes(11) ? o + 1 : o;   // the flat seventh becomes the major seventh over a maj7 chord
    out += ` v${Math.max(1, Math.min(15, vol + (s % 4 === 0 ? 2 : 0) - (s % 2 ? 1 : 0)))} =${base + r + n} 16`;
  }
  return out;
}
DR.foundryLite = i => {
  if (i % 8 === 7) return dgrid({ K: 'x.....x...x.....', B: '....x...x.x.xxrr', x: '....x...........', h: 'x.x.x.x.........', t: '........x.......', u: '..........x.....', R: '............x...' }, { hv: 1 });
  return dgrid({ K: ['x.....x...x.....', 'x.....x...x..x..', 'x.....x...x.....', 'x.....x.x.x.....'][i % 4], S: '....x.......x...', x: '..x...x...x...x.',
    h: ['x.x.x.x.x.x.x.x.', 'x.x.x.xgx.x.x.x.'][i % 2], c: i % 8 === 0 ? 'x...............' : '' }, { hv: -1 });
};
DR.foundry = i => {
  if (i % 8 === 7) return dgrid({ K: 'x.....x...x.....', B: '....x...x.x.rrrr', x: '....x...........', h: 'xxrxxxtx........', t: '........x.x.....', u: '............x.x.', R: '............x...' }, { hv: 2 });
  return dgrid({ K: ['x.....x...x.....', 'x.....x...x..x..', 'x.....x.x.x.....', 'x.....x...x...x.'][i % 4], B: '....x.......x...', x: '...x..x....x..x.', s: '.......g......g.',
    h: ['xxrxxxxxxxtxxxxx', 'xxxxxrxxxxxxxtxx'][i % 2], o: '..x.......x.....', T: i % 4 === 0 ? 'x...............' : '', c: i % 4 === 0 ? 'x...............' : '' }, { hv: 2 });
};
const RIFF = [[0, _, 0, 12, _, 0, 7, _, 0, _, 0, 12, _, 10, 7, 5], [0, _, 0, 12, _, 0, 7, _, 0, 12, 0, 7, _, 5, 7, 10]];
const RIFFH = [[0, 0, 12, 0, _, 0, 7, 0, 0, 0, 12, 0, 10, 0, 7, 0], [0, 0, 12, 0, _, 0, 7, 0, 0, 12, 0, 12, 10, 7, 5, 7]];   // the drop: every sixteenth
const ANVIL = { pad: ['F-..F-..F-..F-.F', 'F-..F-..F-.F..F-'], padI: 'fs', padV: 6 };
// (こあ「Aメロ、Bメロ、サビを意識」「終止できずに次のフェイズに戻るメロディを直して」) — all in E minor now: the riff verse
// (Aメロ) landing on E; the floor drops for the Bメロ, long notes in the middle held on B; the サビ on iv–V–i in the hammered
// rhythm, landing on E; the Bメロ again over the riff, the サビ again into the coda
const ST3_A = 'Em D Cmaj7 Bsus4|B Em D Cmaj7|B7 Em', ST3_B = 'Am7 Am7 Cmaj7 Cmaj7 Am7 D Bsus4 B', ST3_S = 'Am7 B7 Em7 Em7 Am7 B7 Cmaj7|B7 Em';
const s3A = 'o6 e8. g16 r8 b8 a8 g8 e8 d8 | o6 f+4 r16 f+16 a8 o7 d8 c8 o6 a4 | o6 g8 e8 g8 b8 r8 g8 e8 g8 | o6 e4 f+8 d+8 b4 r4 |' +
  'o6 e8. g16 r8 b8 a8 g8 b8 o7 d8 | o7 d4 r16 d16 c8 o6 a8 f+8 a8 o7 c8 | o6 b4 g8 e8 f+4 d+8 f+8 | o6 e2. r4 |';
const s3Bm = 'o6 e2 a4 o7 c4 | o7 e2. c4 | o7 d2 c4 o6 b4 | o6 g2. e4 | o6 a2 o7 c4 e4 | o7 d2. o6 a4 | o6 b4 o7 e4 f+4 e4 | o7 d+2 o6 b4 r4 |';
// (12-13: the two B7 bars no longer start with a drop of a sixth and a tritone up to D♯; they start from B)
const s3S6 = '*o7 e8 e16 d16 e8 g8 r16 e16 d8 c8 o6 a8 | o6 b8 f+8 a8 b8 r16 f+16 a8 b8 o7 d+8 | o7 e4. f+8 g4 e4 | o7 d4 o6 b8 g8 e4 r4 |' +
  '*o7 e8 e16 d16 e8 a8 r16 g16 e8 c8 o6 a8 | o6 b8 o7 e8 f+8 a8 r16 f+16 d+8 o6 b8 o7 d+8 |';
const st3 = fbSong({
  scale: SCALE(4, MIN),   // the key, for the leans and approach notes that would rub against their chord (2026-12-13)
  secs: [
    { chart: 'Em Em Em Em', pad: [REST, REST, 'F-..F-..F-..F-.F', 'F-..F-..F-.F.FFF'], padI: 'fs', padV: 6, tri: [REST, REST, '1.....1...1.....', '1.....1...1.....'],
      raw: { S: ' r1' + riffLine('Em Em Em', RIFF, 40, 'sawG', 12) },
      drums: dgrid({ x: 'x..x..x...x..x..', T: 'x.......x.......' }) + dgrid({ x: 'x..x..x...x..x..', T: 'x.......x.......', h: 'x.x.x.x.x.x.x.x.' }, { hv: -2 }) +
        dgrid({ K: 'x.....x...x.....', S: '....x.......x...', x: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' }) + dgrid({ K: 'x.....x...x.....', B: '....x...x.x.xxxx', R: '............x...' }, { ramp: 1 }) },
    S_(ANVIL, { chart: ST3_A, ctr: { motion: 0.7 }, ctrV: 11, tri: ['1.....1...1.....'], raw: { S: riffLine(ST3_A, RIFF, 40, 'sawG', 13) }, drums: drums8('foundryLite') }),
    { chart: ST3_B, ctr: { motion: 0.6 }, ctrV: 11, pad: ['F---------------'], padI: 'pm', padV: 6, tri: ['1---------------', '1---------------', '1---------------', '1---------------', '1.....1...1.....'],
      raw: { S: ' r1 r1 r1 r1' + riffLine('Am7 D Bsus4 B', RIFF, 40, 'sawG', 12) },
      drums: dgrid({ x: 'x..x..x...x..x..', T: 'x.......x.......', c: 'x...............' }) + dgrid({ x: 'x..x..x...x..x..', h: 'x.x.x.x.x.x.x.x.' }, { hv: -3 }) + dgrid({ x: 'x..x..x...x..x..', T: 'x.......x.......', h: 'x.x.x.x.x.x.x.x.' }, { hv: -3 }) + dgrid({ x: 'x..x..x...x..x..', h: 'xgxgxgxgxgxgxgxg', Z: '........x.......' }) +
        dgrid({ K: 'x...x...x...x...', h: '..x...x...x...x.' }) + dgrid({ K: 'x...x...x...x...', h: '..x...x...x...x.', x: '....x.......x...' }) + DR.roll8() + DR.roll16() },
    { chart: ST3_S, ctr: true, ctrV: 12, pad: ['F-F-F-F-F-F-F-F-', 'F-F-F-F-F-F-F---'], padI: 'pw', padV: 7, tri: ['1.....1...1.....'],
      raw: { S: riffLine(ST3_S, RIFFH, 40, 'sawG', 14) }, drums: drums8('foundry') },
    S_(ANVIL, { chart: ST3_B, ctr: { motion: 0.7 }, ctrV: 11, tri: ['1.....1...1.....'], raw: { S: riffLine(ST3_B, RIFF, 40, 'sawG', 13) },
      drums: drums8('foundryLite', [null, null, null, null, DR.foundry(0), DR.foundry(1), DR.foundry(2)]) }),
    { chart: 'Am7 B7 Em7 Em7 Am7 B7 Cmaj7 B7', ctr: true, ctrV: 12, pad: ['FFF-F-FFF-F-F-FF', 'F-FFF-F-FFFFFFFF'], padI: 'pw', padV: 8, tri: ['1.....1...1.....'],
      raw: { S: riffLine('Am7 B7 Em7 Em7 Am7 B7 Cmaj7 B7', RIFFH, 40, 'sawG', 15) }, drums: drums8('foundry', [DR.climax(0), null, null, null, DR.climax(4)]) },
    CODA('Em'),
  ],
  lead: 'r1 | r1 | r1 | r1 | L ' +
    'v13 ' + s3A +                                                           // Aメロ
    'v12 ' + s3Bm +                                                          // Bメロ
    'v14 ' + s3S6 + 'o7 e4 g8 e8 d+4 f+8 d+8 | o7 e2. r4 |' +                  // サビ
    'v13 ' + s3Bm +                                                          // Bメロ
    'v15 ' + s3S6 + 'o7 e4 g8 e8 c4 o6 b4 | o7 f+4. a8 f+4 d+4 | o7 e1. r2',   // サビ, into the coda
});

/* STAGE 4 — "Moonlit Armada" (A major / F-sharp minor), liquid funk (こあ「リキッドファンク」): a two-step break at 180 bpm
   with ghost snares; the tune breathes at half speed over it (every length doubled), so each chord of the chart lasts two bars.
   In (four bars): the arpeggio alone with the tune far off, the saw bass coming in, a roll. (12-12: Aメロ・Bメロ・サビ in A major,
   below, without turns into other keys.) */
T16 = 5;
// (こあ 2026-12-12「イントロが長すぎる」「アルペジオはループでなく上から下から動かす感じに」「ベースはゴリゴリのノコギリ
// 波で（悪魔城伝説的な）」「中域に副旋律がしっかり」) — a written-out arpeggio in sixteenths that climbs and falls across two
// octaves and turns a different way every bar, an eighth-note saw bass bouncing on octaves with a chromatic step into each
// chord, and the counter-melody in the middle
const LIQ = { ctr: true, ctrV: 12, arp: ['0123454321012345', '5432101234543210', '0123432101234543', '5432123454321012'], arpV: 7, arpBase: 50,
  bass: ['1-8-1-8-5-8-1-8-', '1-8-1-8-5-1-8-a-'], bassI: 'sawG', bassV: 12, bassBase: 40, tri: ['1-------1-------', '1-------1-----a-'] };
// (こあ「4536進行を無しに」「Aメロ、Bメロ、サビを意識」「終止できずに次のフェイズに戻るメロディを直して」) — A major
// throughout, no D–E–C♯m–F♯m: Aメロ on I–vi–ii–V landing on A, Bメロ on IV and the minors, held on E, the サビ on vi–IV–I–V
// landing on A, then the サビ again into the coda. (Lengths are written at half: each written bar is one chord, two bars.)
const ST4_A = 'Amaj7 F#m7 Bm7 Esus4|E Amaj7 F#m7 Bm7|E Amaj7', ST4_B = 'Dmaj7 Dmaj7 Bm7 Bm7 C#m7 C#m7 Dmaj7 Esus4|E', ST4_S = 'F#m7 Dmaj7 Amaj7 E F#m7 Dmaj7 Bm7|E';
const s4A = 'r8 o6 c+8 e8 f+8 `a4 f+8 e8 | o6 a4. f+8 e8 f+8 a8 o7 c+8 | o7 d4. c+8 o6 b8 a8 f+8 a8 | o6 a4 b8 a8 g+4 r4 |' +
  'r8 o6 c+8 e8 a8 `o7 c+4 o6 b8 a8 | o6 a4. f+8 c+8 e8 f+8 a8 | o6 b4 a8 f+8 g+4 b8 g+8 | o6 a2. r4 |';
const s4Bm = 'o6 f+4 a8 f+8 o7 c+4 o6 a4 | o6 a4. f+8 d4 r4 | o6 f+4 a8 f+8 b4 a4 | o6 b4. a8 f+4 r4 |' +
  'o6 g+4 b8 g+8 o7 e4 c+4 | o7 c+4. o6 b8 g+4 e4 | o6 f+4 a8 o7 c+8 d4 c+4 | o6 b4 a8 b8 g+2 |';
const s4S6 = '*o7 c+8 e8 r16 f+16 e8 c+4 o6 a8 o7 c+8 | o7 d4. c+8 o6 a4 f+4 | *o7 c+8 e8 r16 a16 g+8 e4 c+8 e8 | o7 e2 o6 b4 r4 |' +
  '*o7 c+8 e8 r16 f+16 e8 c+4 e8 f+8 | o7 a4. f+8 d4 c+4 |';
// stage 4: edited by こあ in CHIP STUDIO (2026-12-14) and taken over as is (frame-timed MML, lab/chipstudio).
const st4 = {
  frames: true,
  t16: 5,
  len: 5600,
  P1: "@fbL v10 =78 40 =81 40 =85 60 v9 =88 20 v10 =88 80 =83 40 r40 L r20 v13 =73 20 v14 =76 20 v13 =78 20 v12 =80 2 v14 & =81 38 =78 20 v13 =76 20 v14 =81 60 v13 =78 20 v14 =76 20 v13 =78 20 v14 =81 20 v13 =85 20 v14 =86 60 v13 =85 20 v14 =83 20 v13 =81 20 v14 =78 20 v13 =81 20 v14 =81 40 =83 20 v13 =81 20 v14 =80 40 r60 v13 =73 20 v14 =76 20 v13 =81 20 v12 =84 2 v14 & =85 38 =83 20 v13 =81 20 v14 =81 60 v13 =78 20 v14 =73 20 v13 =76 20 v14 =78 20 v13 =81 20 v14 =83 40 =81 20 v13 =78 20 v14 =80 40 =83 40 =81 120 r40 @fbO =78 40 =81 20 v13 =78 20 v14 =85 40 =81 40 =81 60 v13 =78 20 v14 =74 40 r40 =78 40 =81 20 v13 =78 20 v14 =83 40 =81 40 =83 60 v13 =81 20 v14 =78 40 r40 =80 40 =83 20 v13 =80 20 v14 =88 40 =85 40 =85 60 v13 =83 20 v14 =80 40 =76 40 =78 40 =81 20 v13 =85 20 v14 =86 40 =85 40 =83 40 =81 20 v13 =83 20 v14 =80 80 @fbH v15 =85 20 v14 =88 20 r10 v12 =90 10 v14 =88 20 v15 =85 40 =81 20 v14 =85 20 v15 =86 60 v14 =85 20 v15 =81 40 =78 40 =85 20 v14 =88 20 r10 v12 =93 10 v14 =92 20 v15 =88 40 =85 20 v14 =88 20 v15 =88 80 =83 40 r40 =85 20 v14 =88 20 r10 v12 =90 10 v14 =88 20 v15 =85 40 =88 20 v14 =90 20 v15 =93 60 v14 =90 20 v15 =86 40 =85 40 =86 40 =85 20 v14 =83 20 v15 =80 40 =83 40 =81 120 r40 =85 20 =88 20 r10 v13 =90 10 v15 =88 20 =85 40 =81 20 =85 20 =86 60 =85 20 =81 40 =78 40 =85 20 =88 20 r10 v13 =93 10 v15 =92 20 =88 40 =85 20 =88 20 =88 80 =83 40 r40 =85 20 =88 20 r10 v13 =90 10 v15 =88 20 =85 40 =88 20 =90 20 =93 60 =90 20 =86 40 =85 40 =86 40 =85 20 =83 20 =81 40 =78 40 =81 40 =83 20 =81 20 =80 40 =83 40 =81 120 r40",
  P2: "@acc v6 =50 5 v4 =57 5 v5 =66 5 v4 =69 5 v6 =73 5 v4 =78 5 v5 =73 5 v4 =69 5 v6 =66 5 v4 =57 5 v5 =50 5 v4 =57 5 v6 =66 5 v4 =69 5 v5 =73 5 v4 =78 5 v6 =78 5 v4 =73 5 v5 =69 5 v4 =66 5 v6 =57 5 v4 =50 5 v5 =57 5 v4 =66 5 v6 =69 5 v4 =73 5 v5 =78 5 v4 =73 5 v6 =69 5 v4 =66 5 v5 =57 5 v4 =50 5 v7 =52 5 v5 =59 5 v6 =68 5 v5 =71 5 v7 =76 5 v5 =80 5 v6 =76 5 v5 =71 5 v7 =68 5 v5 =59 5 v6 =52 5 v5 =59 5 v7 =68 5 v5 =71 5 v6 =76 5 v5 =80 5 v7 =80 5 v5 =76 5 v6 =71 5 v5 =68 5 v7 =59 5 v5 =52 5 v6 =59 5 v5 =68 5 v7 =71 5 v5 =76 5 v6 =80 5 v5 =76 5 v7 =71 5 v5 =68 5 v6 =59 5 v5 =52 5 v7 =57 5 v5 =64 5 v6 =73 5 v5 =76 5 v7 =80 5 v5 =85 5 v6 =80 5 v5 =76 5 v7 =73 5 v5 =64 5 v6 =57 5 v5 =64 5 v7 =73 5 v5 =76 5 v6 =80 5 v5 =85 5 v7 =85 5 v5 =80 5 v6 =76 5 v5 =73 5 v7 =64 5 v5 =57 5 v6 =64 5 v5 =73 5 v7 =76 5 v5 =80 5 v6 =85 5 v5 =80 5 v7 =76 5 v5 =73 5 v6 =64 5 v5 =57 5 v8 =54 5 v6 =61 5 v7 =69 5 v6 =73 5 v8 =76 5 v6 =73 5 v7 =69 5 v6 =61 5 v8 =54 5 v6 =61 5 v7 =69 5 v6 =73 5 v8 =76 5 v6 =81 5 v7 =76 5 v6 =73 5 v8 =81 5 v6 =76 5 v7 =73 5 v6 =69 5 v8 =61 5 v6 =69 5 v7 =73 5 v6 =76 5 v8 =81 5 v6 =76 5 v7 =73 5 v6 =69 5 v8 =61 5 v6 =54 5 v7 =61 5 v6 =69 5 v9 =59 5 v7 =66 5 v8 =74 5 v7 =78 5 v9 =81 5 v7 =86 5 v8 =81 5 v7 =78 5 v9 =74 5 v7 =66 5 v8 =59 5 v7 =66 5 v9 =74 5 v7 =78 5 v8 =81 5 v7 =86 5 v9 =86 5 v7 =81 5 v8 =78 5 v7 =74 5 v9 =66 5 v7 =59 5 v8 =66 5 v7 =74 5 v9 =78 5 v7 =81 5 v8 =86 5 v7 =81 5 v9 =78 5 v7 =74 5 v8 =66 5 v7 =59 5 v8 =52 5 v6 =59 5 v7 =69 5 v6 =71 5 v8 =76 5 v6 =71 5 v7 =69 5 v6 =59 5 v8 =52 5 v6 =59 5 v7 =69 5 v6 =71 5 v8 =76 5 v6 =81 5 v7 =76 5 v6 =71 5 v7 =80 5 v5 =76 5 v6 =71 5 v5 =68 5 v7 =59 5 v5 =68 5 v6 =71 5 v5 =76 5 v7 =80 5 v5 =76 5 v6 =71 5 v5 =68 5 v7 =59 5 v5 =52 5 v6 =59 5 v5 =68 5 v7 =57 5 v5 =64 5 v6 =73 5 v5 =76 5 v7 =80 5 v5 =85 5 v6 =80 5 v5 =76 5 v7 =73 5 v5 =64 5 v6 =57 5 v5 =64 5 v7 =73 5 v5 =76 5 v6 =80 5 v5 =85 5 v7 =85 5 v5 =80 5 v6 =76 5 v5 =73 5 v7 =64 5 v5 =57 5 v6 =64 5 v5 =73 5 v7 =76 5 v5 =80 5 v6 =85 5 v5 =80 5 v7 =76 5 v5 =73 5 v6 =64 5 v5 =57 5 v8 =54 5 v6 =61 5 v7 =69 5 v6 =73 5 v8 =76 5 v6 =73 5 v7 =69 5 v6 =61 5 v8 =54 5 v6 =61 5 v7 =69 5 v6 =73 5 v8 =76 5 v6 =81 5 v7 =76 5 v6 =73 5 v8 =81 5 v6 =76 5 v7 =73 5 v6 =69 5 v8 =61 5 v6 =69 5 v7 =73 5 v6 =76 5 v8 =81 5 v6 =76 5 v7 =73 5 v6 =69 5 v8 =61 5 v6 =54 5 v7 =61 5 v6 =69 5 v9 =59 5 v7 =66 5 v8 =74 5 v7 =78 5 v9 =81 5 v7 =86 5 v8 =81 5 v7 =78 5 v9 =74 5 v7 =66 5 v8 =59 5 v7 =66 5 v9 =74 5 v7 =78 5 v8 =81 5 v7 =86 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =52 5 v8 =59 5 v7 =68 5 v9 =71 5 v7 =76 5 v8 =80 5 v7 =76 5 v9 =71 5 v7 =68 5 v8 =59 5 v7 =52 5 v8 =57 5 v6 =64 5 v7 =73 5 v6 =76 5 v8 =80 5 v6 =76 5 v7 =73 5 v6 =64 5 v8 =57 5 v6 =64 5 v7 =73 5 v6 =76 5 v8 =80 5 v6 =85 5 v7 =80 5 v6 =76 5 v7 =85 5 v5 =80 5 v6 =76 5 v5 =73 5 v7 =64 5 v5 =73 5 v6 =76 5 v5 =80 5 v7 =85 5 v5 =80 5 v6 =76 5 v5 =73 5 v7 =64 5 v5 =57 5 v6 =64 5 v5 =73 5 v7 =50 5 v5 =57 5 v6 =66 5 v5 =69 5 v7 =73 5 v5 =78 5 v6 =73 5 v5 =69 5 v7 =66 5 v5 =57 5 v6 =50 5 v5 =57 5 v7 =66 5 v5 =69 5 v6 =73 5 v5 =78 5 v7 =78 5 v5 =73 5 v6 =69 5 v5 =66 5 v7 =57 5 v5 =50 5 v6 =57 5 v5 =66 5 v7 =69 5 v5 =73 5 v6 =78 5 v5 =73 5 v7 =69 5 v5 =66 5 v6 =57 5 v5 =50 5 v8 =50 5 v6 =57 5 v7 =66 5 v6 =69 5 v8 =73 5 v6 =69 5 v7 =66 5 v6 =57 5 v8 =50 5 v6 =57 5 v7 =66 5 v6 =69 5 v8 =73 5 v6 =78 5 v7 =73 5 v6 =69 5 v8 =78 5 v6 =73 5 v7 =69 5 v6 =66 5 v8 =57 5 v6 =66 5 v7 =69 5 v6 =73 5 v8 =78 5 v6 =73 5 v7 =69 5 v6 =66 5 v8 =57 5 v6 =50 5 v7 =57 5 v6 =66 5 v9 =59 5 v7 =66 5 v8 =74 5 v7 =78 5 v9 =81 5 v7 =86 5 v8 =81 5 v7 =78 5 v9 =74 5 v7 =66 5 v8 =59 5 v7 =66 5 v9 =74 5 v7 =78 5 v8 =81 5 v7 =86 5 v9 =86 5 v7 =81 5 v8 =78 5 v7 =74 5 v9 =66 5 v7 =59 5 v8 =66 5 v7 =74 5 v9 =78 5 v7 =81 5 v8 =86 5 v7 =81 5 v9 =78 5 v7 =74 5 v8 =66 5 v7 =59 5 v8 =59 5 v6 =66 5 v7 =74 5 v6 =78 5 v8 =81 5 v6 =78 5 v7 =74 5 v6 =66 5 v8 =59 5 v6 =66 5 v7 =74 5 v6 =78 5 v8 =81 5 v6 =86 5 v7 =81 5 v6 =78 5 v7 =86 5 v5 =81 5 v6 =78 5 v5 =74 5 v7 =66 5 v5 =74 5 v6 =78 5 v5 =81 5 v7 =86 5 v5 =81 5 v6 =78 5 v5 =74 5 v7 =66 5 v5 =59 5 v6 =66 5 v5 =74 5 v7 =61 5 v5 =68 5 v6 =76 5 v5 =80 5 v7 =83 5 v5 =88 5 v6 =83 5 v5 =80 5 v7 =76 5 v5 =68 5 v6 =61 5 v5 =68 5 v7 =76 5 v5 =80 5 v6 =83 5 v5 =88 5 v7 =88 5 v5 =83 5 v6 =80 5 v5 =76 5 v7 =68 5 v5 =61 5 v6 =68 5 v5 =76 5 v7 =80 5 v5 =83 5 v6 =88 5 v5 =83 5 v7 =80 5 v5 =76 5 v6 =68 5 v5 =61 5 v8 =61 5 v6 =68 5 v7 =76 5 v6 =80 5 v8 =83 5 v6 =80 5 v7 =76 5 v6 =68 5 v8 =61 5 v6 =68 5 v7 =76 5 v6 =80 5 v8 =83 5 v6 =88 5 v7 =83 5 v6 =80 5 v8 =88 5 v6 =83 5 v7 =80 5 v6 =76 5 v8 =68 5 v6 =76 5 v7 =80 5 v6 =83 5 v8 =88 5 v6 =83 5 v7 =80 5 v6 =76 5 v8 =68 5 v6 =61 5 v7 =68 5 v6 =76 5 v9 =50 5 v7 =57 5 v8 =66 5 v7 =69 5 v9 =73 5 v7 =78 5 v8 =73 5 v7 =69 5 v9 =66 5 v7 =57 5 v8 =50 5 v7 =57 5 v9 =66 5 v7 =69 5 v8 =73 5 v7 =78 5 v9 =78 5 v7 =73 5 v8 =69 5 v7 =66 5 v9 =57 5 v7 =50 5 v8 =57 5 v7 =66 5 v9 =69 5 v7 =73 5 v8 =78 5 v7 =73 5 v9 =69 5 v7 =66 5 v8 =57 5 v7 =50 5 v8 =52 5 v6 =59 5 v7 =69 5 v6 =71 5 v8 =76 5 v6 =71 5 v7 =69 5 v6 =59 5 v8 =52 5 v6 =59 5 v7 =69 5 v6 =71 5 v8 =76 5 v6 =81 5 v7 =76 5 v6 =71 5 v7 =80 5 v5 =76 5 v6 =71 5 v5 =68 5 v7 =59 5 v5 =68 5 v6 =71 5 v5 =76 5 v7 =80 5 v5 =76 5 v6 =71 5 v5 =68 5 v7 =59 5 v5 =52 5 v6 =59 5 v5 =68 5 v9 =54 5 v7 =61 5 v8 =69 5 v7 =73 5 v9 =76 5 v7 =81 5 v8 =76 5 v7 =73 5 v9 =69 5 v7 =61 5 v8 =54 5 v7 =61 5 v9 =69 5 v7 =73 5 v8 =76 5 v7 =81 5 v9 =81 5 v7 =76 5 v8 =73 5 v7 =69 5 v9 =61 5 v7 =54 5 v8 =61 5 v7 =69 5 v9 =73 5 v7 =76 5 v8 =81 5 v7 =76 5 v9 =73 5 v7 =69 5 v8 =61 5 v7 =54 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =69 5 v9 =66 5 v8 =57 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =78 5 v9 =73 5 v8 =69 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =66 5 v9 =69 5 v8 =73 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =50 5 v9 =57 5 v8 =66 5 v11 =57 5 v9 =64 5 v10 =73 5 v9 =76 5 v11 =80 5 v9 =85 5 v10 =80 5 v9 =76 5 v11 =73 5 v9 =64 5 v10 =57 5 v9 =64 5 v11 =73 5 v9 =76 5 v10 =80 5 v9 =85 5 v11 =85 5 v9 =80 5 v10 =76 5 v9 =73 5 v11 =64 5 v9 =57 5 v10 =64 5 v9 =73 5 v11 =76 5 v9 =80 5 v10 =85 5 v9 =80 5 v11 =76 5 v9 =73 5 v10 =64 5 v9 =57 5 v10 =52 5 v8 =59 5 v9 =68 5 v8 =71 5 v10 =76 5 v8 =71 5 v9 =68 5 v8 =59 5 v10 =52 5 v8 =59 5 v9 =68 5 v8 =71 5 v10 =76 5 v8 =80 5 v9 =76 5 v8 =71 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =68 5 v8 =71 5 v7 =76 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =52 5 v8 =59 5 v7 =68 5 v9 =54 5 v7 =61 5 v8 =69 5 v7 =73 5 v9 =76 5 v7 =81 5 v8 =76 5 v7 =73 5 v9 =69 5 v7 =61 5 v8 =54 5 v7 =61 5 v9 =69 5 v7 =73 5 v8 =76 5 v7 =81 5 v9 =81 5 v7 =76 5 v8 =73 5 v7 =69 5 v9 =61 5 v7 =54 5 v8 =61 5 v7 =69 5 v9 =73 5 v7 =76 5 v8 =81 5 v7 =76 5 v9 =73 5 v7 =69 5 v8 =61 5 v7 =54 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =69 5 v9 =66 5 v8 =57 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =78 5 v9 =73 5 v8 =69 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =66 5 v9 =69 5 v8 =73 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =50 5 v9 =57 5 v8 =66 5 v11 =59 5 v9 =66 5 v10 =74 5 v9 =78 5 v11 =81 5 v9 =86 5 v10 =81 5 v9 =78 5 v11 =74 5 v9 =66 5 v10 =59 5 v9 =66 5 v11 =74 5 v9 =78 5 v10 =81 5 v9 =86 5 v11 =80 5 v9 =76 5 v10 =71 5 v9 =68 5 v11 =59 5 v9 =52 5 v10 =59 5 v9 =68 5 v11 =71 5 v9 =76 5 v10 =80 5 v9 =76 5 v11 =71 5 v9 =68 5 v10 =59 5 v9 =52 5 v10 =57 5 v8 =64 5 v9 =73 5 v8 =76 5 v10 =80 5 v8 =76 5 v9 =73 5 v8 =64 5 v10 =57 5 v8 =64 5 v9 =73 5 v8 =76 5 v10 =80 5 v8 =85 5 v9 =80 5 v8 =76 5 v9 =85 5 v7 =80 5 v8 =76 5 v7 =73 5 v9 =64 5 v7 =73 5 v8 =76 5 v7 =80 5 v9 =85 5 v7 =80 5 v8 =76 5 v7 =73 5 v9 =64 5 v7 =57 5 v8 =64 5 v7 =73 5 v9 =54 5 v7 =61 5 v8 =69 5 v7 =73 5 v9 =76 5 v7 =81 5 v8 =76 5 v7 =73 5 v9 =69 5 v7 =61 5 v8 =54 5 v7 =61 5 v9 =69 5 v7 =73 5 v8 =76 5 v7 =81 5 v9 =81 5 v7 =76 5 v8 =73 5 v7 =69 5 v9 =61 5 v7 =54 5 v8 =61 5 v7 =69 5 v9 =73 5 v7 =76 5 v8 =81 5 v7 =76 5 v9 =73 5 v7 =69 5 v8 =61 5 v7 =54 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =69 5 v9 =66 5 v8 =57 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =78 5 v9 =73 5 v8 =69 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =66 5 v9 =69 5 v8 =73 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =50 5 v9 =57 5 v8 =66 5 v11 =57 5 v9 =64 5 v10 =73 5 v9 =76 5 v11 =80 5 v9 =85 5 v10 =80 5 v9 =76 5 v11 =73 5 v9 =64 5 v10 =57 5 v9 =64 5 v11 =73 5 v9 =76 5 v10 =80 5 v9 =85 5 v11 =85 5 v9 =80 5 v10 =76 5 v9 =73 5 v11 =64 5 v9 =57 5 v10 =64 5 v9 =73 5 v11 =76 5 v9 =80 5 v10 =85 5 v9 =80 5 v11 =76 5 v9 =73 5 v10 =64 5 v9 =57 5 v10 =52 5 v8 =59 5 v9 =68 5 v8 =71 5 v10 =76 5 v8 =71 5 v9 =68 5 v8 =59 5 v10 =52 5 v8 =59 5 v9 =68 5 v8 =71 5 v10 =76 5 v8 =80 5 v9 =76 5 v8 =71 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =68 5 v8 =71 5 v7 =76 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =52 5 v8 =59 5 v7 =68 5 v9 =54 5 v7 =61 5 v8 =69 5 v7 =73 5 v9 =76 5 v7 =81 5 v8 =76 5 v7 =73 5 v9 =69 5 v7 =61 5 v8 =54 5 v7 =61 5 v9 =69 5 v7 =73 5 v8 =76 5 v7 =81 5 v9 =81 5 v7 =76 5 v8 =73 5 v7 =69 5 v9 =61 5 v7 =54 5 v8 =61 5 v7 =69 5 v9 =73 5 v7 =76 5 v8 =81 5 v7 =76 5 v9 =73 5 v7 =69 5 v8 =61 5 v7 =54 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =69 5 v9 =66 5 v8 =57 5 v10 =50 5 v8 =57 5 v9 =66 5 v8 =69 5 v10 =73 5 v8 =78 5 v9 =73 5 v8 =69 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =66 5 v9 =69 5 v8 =73 5 v10 =78 5 v8 =73 5 v9 =69 5 v8 =66 5 v10 =57 5 v8 =50 5 v9 =57 5 v8 =66 5 v11 =59 5 v9 =66 5 v10 =74 5 v9 =78 5 v11 =81 5 v9 =86 5 v10 =81 5 v9 =78 5 v11 =74 5 v9 =66 5 v10 =59 5 v9 =66 5 v11 =74 5 v9 =78 5 v10 =81 5 v9 =86 5 v11 =86 5 v9 =81 5 v10 =78 5 v9 =74 5 v11 =66 5 v9 =59 5 v10 =66 5 v9 =74 5 v11 =78 5 v9 =81 5 v10 =86 5 v9 =81 5 v11 =78 5 v9 =74 5 v10 =66 5 v9 =59 5 v10 =52 5 v8 =59 5 v9 =69 5 v8 =71 5 v10 =76 5 v8 =71 5 v9 =69 5 v8 =59 5 v10 =52 5 v8 =59 5 v9 =69 5 v8 =71 5 v10 =76 5 v8 =81 5 v9 =76 5 v8 =71 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =68 5 v8 =71 5 v7 =76 5 v9 =80 5 v7 =76 5 v8 =71 5 v7 =68 5 v9 =59 5 v7 =52 5 v8 =59 5 v7 =68 5 @pw_M v13 =57 80 r80",
  T: "r240 @tbass v15 =40 40 =40 10 =40 10 =40 10 =40 10 =33 40 =33 40 =33 40 =33 30 =40 10 =42 40 =42 40 =42 40 =42 30 =33 10 =35 40 =35 40 =35 40 =35 30 =38 10 =40 40 =40 40 =40 40 =40 30 =32 10 =33 40 =33 40 =33 40 =33 30 =40 10 =42 40 =42 40 =42 40 =42 30 =33 10 =35 40 =35 40 =40 40 =40 30 =32 10 =33 40 =33 40 =33 40 =33 30 =32 10 =38 40 =38 40 =38 40 =38 30 =37 10 =38 40 =38 40 =38 40 =38 30 =33 10 =35 40 =35 40 =35 40 =35 30 =33 10 =35 40 =35 40 =35 40 =35 30 =35 10 =37 40 =37 40 =37 40 =37 30 =35 10 =37 40 =37 40 =37 40 =37 30 =37 10 =38 40 =38 40 =38 40 =38 30 =38 10 =40 40 =40 40 =40 40 =40 30 =39 10 =42 40 =42 40 =42 40 =42 30 =37 10 =38 40 =38 40 =38 40 =38 30 =32 10 =33 40 =33 40 =33 40 =33 30 =39 10 =40 40 =40 40 =40 40 =40 30 =40 10 =42 40 =42 40 =42 40 =42 30 =37 10 =38 40 =38 40 =38 40 =38 30 =33 10 =35 40 =35 40 =40 40 =40 30 =32 10 =33 40 =33 40 =33 40 =33 30 =32 10 =42 40 =42 40 =42 40 =42 30 =37 10 =38 40 =38 40 =38 40 =38 30 =32 10 =33 40 =33 40 =33 40 =33 30 =39 10 =40 40 =40 40 =40 40 =40 30 =40 10 =42 40 =42 40 =42 40 =42 30 =37 10 =38 40 =38 40 =38 40 =38 30 =33 10 =35 40 =35 40 =35 40 =35 30 =38 10 =40 40 =40 40 =40 40 =40 30 =39 10 =33 80 r80",
  N: "r160 @dhat v5 #0 5 r5 v4 #0 5 r5 v5 #0 5 r5 v4 #0 5 r5 v5 #0 5 r5 v4 #0 5 r5 v5 #0 5 r5 v4 #0 5 r5 @dkick #12 5 @dhat v3 #0 5 v4 #0 5 v3 #0 5 @dsnareL v8 #5 5 @dhat v3 #0 5 v5 #0 5 v3 #0 5 @dsnareL v11 #5 5 r5 v12 #5 5 r5 @drise v10 #14 5 @dsnareL v14 #5 5 #5 5 v15 #5 5 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v4 #0 2 v2 #0 3 v6 #0 5 @dohat v5 #1 5 @dhat v6 #0 5 v4 #0 2 v2 #0 3 v6 #0 5 @dkick v10 #12 5 @drim v11 #2 2 @dsnareL v15 #5 3 @dhat v4 #0 5 @dkick v10 #12 1 @dhat v6 #0 2 v5 #0 2 @dohat #1 5 @dhat v6 #0 5 v4 #0 2 v2 #0 3 @dsnareL v15 #5 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 @dsnareL v15 #6 2 @dhat v6 #0 3 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 2 @dhat v6 #0 3 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 2 v3 #0 3 v6 #0 5 v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dkick v10 #12 5 @dhat v6 #0 2 v4 #0 3 @dsnareL v15 #6 2 @dhat v6 #0 3 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 v7 #0 5 v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @dkick v10 #12 5 @dhat v5 #0 5 @drim v11 #2 2 @dsnareL v15 #6 3 @dhat v5 #0 5 v6 #0 5 v5 #0 5 @dsnareL v15 #6 5 r5 #6 5 r5 @drise v12 #14 2 v9 #14 3 @dsnareL v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 v15 #6 2 v11 #6 3 @dcrash v12 #3 5 r155",
  D: "r240 @none v15 =0 5 r15 =1 5 r15 =1 5 r5 =1 5 r5 =1 5 =1 5 =1 5 =1 5 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r30 =0 5 =5 2 =1 3 r5 =0 1 r19 =1 5 r5 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r10 =6 2 r13 =0 5 r5 =5 2 =6 3 r5 =0 2 r8 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r25 =0 5 r5 =5 2 =6 3 =0 5 r5 =6 2 r3 =0 5 r5 =0 5 r5 =5 2 =6 3 r5 =0 5 r15 =0 5 r5 =5 2 =6 3 r15 =0 5 r5 =0 5 r5 =5 2 =6 3 r15 =6 5 r5 =6 5 r5 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 2 =6 3 =6 5 r155",
  V1: "r30 @vecho v5 =78 40 =81 40 =85 60 v4 =88 20 v5 =88 80 =83 40 r10 r50 v8 =73 20 v9 =76 20 v8 =78 20 v7 =80 2 v9 & =81 38 =78 20 v8 =76 20 v9 =81 60 v8 =78 20 v9 =76 20 v8 =78 20 v9 =81 20 v8 =85 20 v9 =86 60 v8 =85 20 v9 =83 20 v8 =81 20 v9 =78 20 v8 =81 20 v9 =81 40 =83 20 v8 =81 20 v9 =80 40 r60 v8 =73 20 v9 =76 20 v8 =81 20 v7 =84 2 v9 & =85 38 =83 20 v8 =81 20 v9 =81 60 v8 =78 20 v9 =73 20 v8 =76 20 v9 =78 20 v8 =81 20 v9 =83 40 =81 20 v8 =78 20 v9 =80 40 =83 20 v8 =80 20 v9 =81 120 r40 =78 40 =81 20 v8 =78 20 v9 =85 40 =81 40 =81 60 v8 =78 20 v9 =74 40 r40 =78 40 =81 20 v8 =78 20 v9 =83 40 =81 40 =83 60 v8 =81 20 v9 =78 40 r40 =80 40 =83 20 v8 =80 20 v9 =88 40 =85 40 =85 60 v8 =83 20 v9 =80 40 =76 40 =78 40 =81 20 v8 =85 20 v9 =86 40 =85 40 =83 40 =81 20 v8 =83 20 v9 =80 80 v10 =85 20 v9 =88 20 r10 v7 =90 10 v9 =88 20 v10 =85 40 =81 20 v9 =85 20 v10 =86 60 v9 =85 20 v10 =81 40 =78 40 =85 20 v9 =88 20 r10 v7 =93 10 v9 =92 20 v10 =88 40 =85 20 v9 =88 20 v10 =88 80 =83 40 r40 =85 20 v9 =88 20 r10 v7 =90 10 v9 =88 20 v10 =85 40 =88 20 v9 =90 20 v10 =93 60 v9 =90 20 v10 =86 40 =85 40 =86 40 =85 20 v9 =83 20 v10 =88 40 =83 40 =81 120 r40 =85 20 =88 20 r10 v8 =90 10 v10 =88 20 =85 40 =81 20 =85 20 =86 60 =85 20 =81 40 =78 40 =85 20 =88 20 r10 v8 =93 10 v10 =92 20 =88 40 =85 20 =88 20 =88 80 =83 40 r40 =85 20 =88 20 r10 v8 =90 10 v10 =88 20 =85 40 =88 20 =90 20 =93 60 =90 20 =86 40 =85 40 =86 40 =85 20 =83 20 =81 40 =78 40 =81 40 =83 20 =81 20 =80 40 =83 40 =81 120 r10",
  V2: "r320 @ctr v11 =61 10 @ctrS v10 =64 10 @ctr =68 35 @ctrS =69 15 @ctr =68 10 v11 =61 15 @ctrS v10 =64 5 @ctr =69 20 v11 =68 20 @ctrS v10 =61 10 @ctr =66 10 v12 =64 20 @ctrS v11 =69 30 =66 10 @ctr =64 10 =66 10 v12 =64 10 @ctrS v11 =66 10 @ctr =69 50 =68 10 v13 =69 15 @ctrS v12 =71 25 @ctr v13 =69 20 @ctrS v12 =71 10 @ctr =68 10 v13 =69 20 @ctrS v12 =71 20 @ctr v13 =69 10 @ctrS v12 =71 20 @ctr =69 20 @ctrS v11 =71 30 @ctr v12 =69 15 @ctrS v11 =64 5 @ctr =59 10 =69 10 =68 15 @ctrS v10 =71 25 @ctr v11 =68 20 @ctrS v10 =71 10 @ctr =67 10 v11 =68 20 @ctrS v10 =69 20 @ctr v11 =68 10 @ctrS v10 =69 20 @ctr =67 10 v11 =68 10 @ctrS v10 =69 30 @ctr v11 =68 15 @ctrS v10 =64 5 @ctr =61 10 =66 10 v12 =64 15 @ctrS v11 =66 5 @ctr =69 40 @ctrS =64 10 @ctr =66 10 v12 =64 20 @ctrS v11 =69 70 v12 =71 30 @ctr v13 =69 15 @ctrS v12 =66 5 @ctr =62 10 =69 10 v13 =68 15 @ctrS v12 =71 25 @ctr v13 =68 20 @ctrS v12 =71 10 @ctr =68 10 =61 20 @ctrS v11 =69 20 @ctr v12 =61 10 @ctrS v11 =64 10 @ctr =69 10 =60 10 =61 10 @ctrS v10 =64 10 @ctr =69 20 v11 =68 15 @ctrS v10 =69 25 @ctr v11 =66 10 @ctrS v10 =62 10 @ctr =61 35 @ctrS =62 5 @ctr =66 35 @ctrS =61 45 =66 10 @ctr =65 10 v12 =66 20 @ctrS v11 =61 30 =62 10 @ctr =66 30 @ctrS =62 30 @ctr v12 =61 15 @ctrS v11 =62 5 @ctr =66 10 =61 10 v13 =62 15 @ctrS v12 =66 5 @ctr =69 40 @ctrS =71 10 @ctr =68 10 v13 =69 20 @ctrS v12 =71 20 @ctr v13 =69 10 @ctrS v12 =71 20 @ctr =69 20 @ctrS v11 =71 30 @ctr v12 =69 15 @ctrS v11 =71 15 @ctr =69 25 @ctrS v10 =71 25 @ctr v11 =69 20 @ctrS v10 =62 10 @ctr =65 10 v11 =64 20 @ctrS v10 =59 30 =61 10 @ctr =64 10 =63 10 v11 =64 10 @ctrS v10 =61 10 @ctr =59 35 @ctrS =61 5 @ctr =64 10 =63 10 v12 =64 15 @ctrS v11 =61 5 @ctr =59 40 @ctrS =64 10 @ctr =63 10 v12 =64 20 @ctrS v11 =59 30 =61 10 @ctr =64 10 =59 10 v13 =61 10 @ctrS v12 =62 10 @ctr =66 35 @ctrS =62 5 @ctr =61 20 v13 =66 15 @ctrS v12 =62 25 @ctr v13 =61 20 @ctrS v12 =66 10 @ctr =68 10 =69 20 @ctrS v11 =71 20 @ctr v12 =69 10 @ctrS v11 =64 10 @ctr =59 10 =69 10 =68 10 @ctrS v10 =71 30 @ctr v11 =68 15 @ctrS v10 =71 25 @ctr v12 =64 10 @ctrS v11 =66 10 @ctr =69 35 @ctrS =66 5 @ctr =64 10 =66 10 v12 =64 15 @ctrS v11 =66 5 @ctr =69 40 @ctrS =64 10 @ctr =68 10 v13 =66 20 @ctrS v12 =62 20 @ctr v13 =66 10 @ctrS v12 =62 10 @ctr =61 30 @ctrS =62 10 @ctr =66 35 @ctrS =62 5 @ctr =61 10 =62 10 v14 =61 15 @ctrS v13 =64 5 @ctr =68 20 v14 =69 20 @ctrS v13 =68 40 =69 20 @ctr v14 =68 10 @ctrS v13 =69 20 @ctr =67 10 =68 10 @ctrS v12 =71 30 @ctr v13 =68 15 @ctrS v12 =71 15 @ctr =67 10 =68 15 @ctrS v11 =71 25 @ctr v12 =68 20 @ctrS v11 =59 10 @ctr =66 10 v12 =64 20 @ctrS v11 =69 30 =66 10 @ctr =64 10 =66 10 v12 =64 10 @ctrS v11 =66 10 @ctr =69 35 @ctrS =66 5 @ctr =64 10 =68 10 v13 =66 15 @ctrS v12 =62 5 @ctr =61 40 @ctrS =66 40 =62 20 @ctr v13 =61 20 v12 =66 10 =61 10 v14 =62 10 @ctrS v13 =66 10 @ctr =69 35 @ctrS =66 5 @ctr =62 10 =69 10 v14 =68 15 @ctrS v13 =71 25 @ctr v14 =68 20 @ctrS v13 =71 10 @ctr =67 10 =61 20 @ctrS v12 =69 20 @ctr v13 =61 10 @ctrS v12 =64 10 @ctr =69 10 =60 10 =61 10 @ctrS v11 =64 10 @ctr =69 20 v12 =68 15 @ctrS v11 =69 25 @ctr v12 =64 10 @ctrS v11 =66 10 @ctr =69 35 @ctrS =66 5 @ctr =64 10 =66 10 v12 =64 15 @ctrS v11 =66 5 @ctr =69 40 @ctrS =64 10 @ctr =68 10 v13 =66 20 @ctrS v12 =62 20 @ctr v13 =66 10 @ctrS v12 =62 10 @ctr =61 30 @ctrS =62 10 @ctr =66 35 @ctrS =62 5 @ctr =61 10 =62 10 v14 =61 15 @ctrS v13 =64 5 @ctr =68 20 v14 =69 20 @ctrS v13 =68 40 =69 20 @ctr v14 =68 10 @ctrS v13 =69 20 @ctr =67 10 =68 10 @ctrS v12 =71 30 @ctr v13 =68 15 @ctrS v12 =71 15 @ctr =67 10 =68 15 @ctrS v11 =71 25 @ctr v12 =68 20 @ctrS v11 =59 10 @ctr =66 10 v12 =64 20 @ctrS v11 =69 30 =66 10 @ctr =64 10 =66 10 v12 =64 10 @ctrS v11 =66 10 @ctr =69 35 @ctrS =66 5 @ctr =64 10 =68 10 v13 =66 15 @ctrS v12 =62 5 @ctr =61 40 @ctrS =66 40 =62 20 @ctr v13 =61 20 v12 =66 10 =61 10 v14 =62 10 @ctrS v13 =66 10 @ctr =69 35 @ctrS =71 15 @ctr =68 10 v14 =69 15 @ctrS v13 =71 25 @ctr v14 =69 20 @ctrS v13 =71 10 @ctr =68 10 =69 20 @ctrS v12 =71 20 @ctr v13 =69 10 @ctrS v12 =64 10 @ctr =59 10 =69 10 =68 10 @ctrS v11 =71 30 @ctr v12 =68 15 @ctrS v11 =71 25 r160",
  S: "r160 @sawSus v11 =40 80 @sawG =40 10 =52 10 =40 10 =52 10 =40 10 =52 10 =39 10 =52 10 v12 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =45 10 =57 10 =40 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =45 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =47 10 =59 10 =47 10 =59 10 =54 10 =47 10 =59 10 =38 10 =40 10 =52 10 =40 10 =52 10 =47 10 =52 10 =40 10 =52 10 =40 10 =52 10 =40 10 =52 10 =47 10 =40 10 =52 10 =44 10 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =45 10 =57 10 =40 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =45 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =40 10 =52 10 =40 10 =52 10 =47 10 =40 10 =52 10 =44 10 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =45 10 =57 10 =44 10 =38 10 =50 10 =38 10 =50 10 =45 10 =50 10 =38 10 =50 10 =38 10 =50 10 =38 10 =50 10 =45 10 =38 10 =50 10 =37 10 =38 10 =38 10 =50 10 =38 10 =45 10 =50 10 =38 10 =50 10 =38 10 =50 10 =45 10 =50 10 =38 10 =50 10 =38 10 =45 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =47 10 =59 10 =47 10 =59 10 =54 10 =47 10 =59 10 =45 10 =47 10 =47 10 =59 10 =47 10 =54 10 =59 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =47 10 =47 10 =37 10 =49 10 =37 10 =49 10 =44 10 =49 10 =37 10 =49 10 =37 10 =49 10 =37 10 =49 10 =44 10 =37 10 =49 10 =47 10 =37 10 =37 10 =49 10 =37 10 =44 10 =49 10 =37 10 =49 10 =37 10 =49 10 =44 10 =49 10 =37 10 =49 10 =37 10 =49 10 =50 10 =62 10 =50 10 =62 10 =57 10 =62 10 =50 10 =62 10 =50 10 =62 10 =50 10 =62 10 =57 10 =50 10 =62 10 =38 10 =40 10 =40 10 =52 10 =40 10 =47 10 =52 10 =40 10 =52 10 =40 10 =52 10 =47 10 =52 10 =40 10 =52 10 =40 10 =39 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =49 10 =38 10 =38 10 =50 10 =38 10 =45 10 =50 10 =38 10 =50 10 =38 10 =50 10 =45 10 =50 10 =38 10 =50 10 =38 10 =44 10 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =45 10 =57 10 =39 10 =40 10 =40 10 =52 10 =40 10 =47 10 =52 10 =40 10 =52 10 =40 10 =52 10 =47 10 =52 10 =40 10 =52 10 =40 10 =40 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =49 10 =38 10 =38 10 =50 10 =38 10 =45 10 =50 10 =38 10 =50 10 =38 10 =50 10 =45 10 =50 10 =38 10 =50 10 =38 10 =45 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =40 10 =52 10 =40 10 =52 10 =47 10 =40 10 =52 10 =44 10 =45 10 =45 10 =57 10 =45 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =44 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =49 10 =50 10 =50 10 =62 10 =50 10 =57 10 =62 10 =50 10 =62 10 =50 10 =62 10 =57 10 =62 10 =50 10 =62 10 =50 10 =44 10 =45 10 =57 10 =45 10 =57 10 =52 10 =57 10 =45 10 =57 10 =45 10 =57 10 =45 10 =57 10 =52 10 =45 10 =57 10 =39 10 =40 10 =40 10 =52 10 =40 10 =47 10 =52 10 =40 10 =52 10 =40 10 =52 10 =47 10 =52 10 =40 10 =52 10 =40 10 =40 10 =42 10 =54 10 =42 10 =54 10 =49 10 =54 10 =42 10 =54 10 =42 10 =54 10 =42 10 =54 10 =49 10 =42 10 =54 10 =49 10 =50 10 =50 10 =62 10 =50 10 =57 10 =62 10 =50 10 =62 10 =50 10 =62 10 =57 10 =62 10 =50 10 =62 10 =50 10 =45 10 =47 10 =59 10 =47 10 =59 10 =54 10 =59 10 =47 10 =59 10 =47 10 =59 10 =47 10 =59 10 =54 10 =47 10 =59 10 =38 10 =40 10 =40 10 =52 10 =40 10 =47 10 =52 10 =40 10 =52 10 =40 10 =52 10 =47 10 =52 10 =40 10 =52 10 =40 10 =39 10 v14 =45 80 r80",
};

/* STAGE 5 — "Stratosphere" (D major / B minor), 150 bpm future bass that saves its biggest lift for last
   (こあ「最後の盛り上がりがある感じで」): after the climax the drop comes back a minor third higher (F major) with the
   climax kit, and finds its way home a half step down in the last bar.
   In: two risers and a stuttering pad that speeds up into a crash.
   Turns: A bar 7 B-flat → C (F major); B bar 7 F → G (C major); C bar 7 A-flat → B-flat (E-flat major).
   (こあ 12-12「st5は以前までの曲の雰囲気の方が良かった」: the 12-12 whole-song rewrite in D major was put back to this.)
   こあ「メロが高く上がりすぎてうまく終止できてない部分は直して」: the phrase ends that climbed to a high A / B / B-flat and ran on
   into the next section now come down: Aメロ and the drop end on the leading tone held (C♯ over A), the drop's first half lands on D,
   the climax's turn bar falls back to D.
   こあ「まだちょっとメロの進行がおかしいところがある、より自然に」: the climax no longer leaps a tritone (C♯ up to G) into its
   second half but walks up to it; the drop's sixth bar answers its second bar a step higher instead of jumping to a high A (in
   the lifted last drop that was a C two octaves up); the lifted drop's turn bar falls back to the 6th, a half step above the E it
   comes home to, instead of a diminished fourth (A♭ → E). */
T16 = 6;
const s5B = '*o7 d16 d16 c+16 o6 b16 a8 b8 r16 f+16 a8 b8 o7 d8 | o7 c+8 e8 c+8 o6 a8 r16 e16 a8 o7 c+8 e8 | o7 d16 d16 c+16 o6 b16 a8 f+8 r16 a16 b8 o7 d8 f+8 | o7 e4. f+8 d4 r4 |' +
  '*o7 d16 d16 c+16 o6 b16 a8 b8 r16 o7 d16 f+8 e8 d8 | o7 c+8 e8 f+8 e8 r16 c+16 o6 b8 o7 c+8 e8 | o7 /f8 e8 c8 o6 a8 b8 o7 d8 e8 d8 | o7 e4. d8 c+2 |';
const s5Body = 'v13 r16 o6 d16 f+8 a8 b8 r8 a8 f+8 d8 | o6 e4. c+8 e8 a8 g8 e8 | o6 f+4 a8 o7 c+8 `e4 c+8 o6 a8 | o6 b2 r8 a8 b8 o7 d8 |' +
    'r16 o7 d16 c+8 o6 b8 a8 r8 b8 o7 d8 f+8 | o7 e4. c+8 o6 a8 b8 o7 c+8 d8 | o7 /d4 o6 b-8 f8 g8 o7 c8 d8 e8 | o7 f+4 e8 d8 c+2 |' +
    'v14 ' + s5B +
    'o6 b8 o7 d8 e8 g8 r8 f+8 e8 d8 | o7 c+4 e8 c+8 o6 `a4 b8 o7 c+8 | o7 d4. f+8 e8 d8 o6 b8 o7 d8 | o7 e2 c+8 d8 e8 f+8 |' +
    'o7 g4 e8 d8 o6 b8 o7 d8 e8 g8 | o7 a4. f+8 e8 c+8 o6 a8 o7 c+8 | o7 /e-4 c8 o6 a-8 b-8 o7 d8 f8 d8 | o7 d4 o6 b8 o7 d8 e4 c+4 |' +
    'v15 ' + s5B.replace(/\|\s*$/, '');
const st5 = fbSong({
  scale: SCALE(2, MAJ),   // the key, for the leans and approach notes that would rub against their chord (2026-12-13)
  secs: [
    { chart: 'Gmaj7 A', pad: ['F---F---F-F-F-F-', 'F-F-F-F-FFFFFFFF'], padI: 'pw', padV: 6, tri: ['1---------------', '1-------........'],
      drums: dgrid({ R: 'x...x...x...x...', h: '........x.x.xxxx' }) + dgrid({ S: 'x.x.x.x.xxxxxxxx', R: 'x...x...x...x...' }, { ramp: 1 }) },
    S_(VERSE, { chart: 'Gmaj7 A F#m7 Bm7 Gmaj7 A Bbmaj7|C Em7|A', drums: drums8('half') }),
    S_(DROP, { chart: 'Gmaj7 A Bm7 D Gmaj7 A Fmaj7|G Asus4|A', drums: drums8('drop') }),
    S_(CLIMAX, { chart: 'Em7 F#m7 Gmaj7 A Em7 F#m7 Abmaj7|Bb Gmaj7|A', drums: drums8('climax') }),
    S_(CLIMAX, { chart: 'Gmaj7 A Bm7 D Gmaj7 A Fmaj7|G Asus4|A', pad: ['FFF-F-FFF-F-F-FF', 'F-FFF-F-FFFFFFFF'], padV: 8, chop: ['5.4.5.3.5.4.5.3.', '4.5.4.3.2.3.4.5.'], chopV: 7, bass: ['1-8-1-8-1-8-1-a-', '1-8-1---1-8-8-a-'],
      drums: drums8('climax', [dgrid({ k: 'x......x..x...x.', x: '........x.......', S: '........x.....x.', h: 'xrxxxrxxxxtxxrxx', o: '...x.......x....', c: 'x.......x.......' }, { hv: 1 })]) }),
    S_(VERSE, { chart: 'Gmaj7 A F#m7 Bm7 Gmaj7 A Bbmaj7|C Em7|A', drums: drums8('half') }),
    S_(DROP, { chart: 'Gmaj7 A Bm7 D Gmaj7 A Fmaj7|G Asus4|A', drums: drums8('drop') }),
    S_(CLIMAX, { chart: 'Em7 F#m7 Gmaj7 A Em7 F#m7 Abmaj7|Bb Gmaj7|A', drums: drums8('climax') }),
    S_(CLIMAX, { chart: 'Gmaj7 A Bm7 D Gmaj7 A Fmaj7|G Asus4|A', pad: ['FFF-F-FFF-F-F-FF', 'F-FFF-F-FFFFFFFF'], padV: 8, chop: ['5.4.5.3.5.4.5.3.', '4.5.4.3.2.3.4.5.'], chopV: 7, bass: ['1-8-1-8-1-8-1-a-', '1-8-1---1-8-8-a-'],
      drums: drums8('climax', [dgrid({ k: 'x......x..x...x.', x: '........x.......', S: '........x.....x.', h: 'xrxxxrxxxxtxxrxx', o: '...x.......x....', c: 'x.......x.......' }, { hv: 1 })]) }),
    CODA('D'),
  ],
  keys: [[26, 33, 3], [58, 65, 3]],
  lead: 'r1 | r1 | L ' + s5Body + ' | ' + s5Body + ' o7 d1. r2',
});

/* BOSS — "Broadside" (F minor), 180 bpm (こあ「ボスは早めのテンポで」), hard on one chord (こあ 2026-12-12「通常ボスも
   メロウな感じじゃなくてワンコードっぽいハードなやつ」): the 3面 manner at double speed — F held in the driven saw all the
   way, the sequencer figure and its VRC6 answer, a hard drum-and-bass break; the development is the figure climbing over the
   pedal (F, A-flat, B-flat, D-flat, E-flat), the lead in riffs that repeat and step.
   In: three stabs climbing a step each and a held fourth over a snare roll. */
T16 = 5;
// the boss's sub: the triangle holds F1 under everything, re-struck on every beat
const SUB = (n, p) => ' v15' + ` =${p} 4`.repeat(4 * n);
const boss = fbSong({
  secs: [
    { chart: 'Fm', raw: { P2: ' @fs_5 v11 =53 16 r8 v12 =54 16 r8 v13 =56 16 r16 v14 =60 2', S: ' @sawG v15 =41 16 r8 =42 16 r8 =44 16 r16 =48 2', T: ' =29 16 r8 =30 16 r8 =32 16 r16 =36 2' },
      drums: dgrid({ K: 'x..x..x.x.......', S: 'x..x..x.xxxxxxxx', c: 'x.......x.......' }) },
    { chart: 'Fm Fm Fm Fm Fm Fm Fm Fm', raw: { P2: seqLine(rep(SQ, 8), 65, 'acc', 9), V2: seqLine(rep(AN, 8), 65, 'vpluck', 9), S: seqLine(rep(PEDAL, 8), 29, 'sawG', 14), T: SUB(8, 29) },
      drums: drums8('dnbHard') },
    { chart: 'Fm Fm Ab Ab Bb Bb Db Eb', raw: { P2: seqLine(rep([SQ[0], SQ[2]], 8), 65, 'acc', 10, RC), V2: seqLine(rep([AN[1], AN[2]], 8), 65, 'vpluck', 10, RC), S: seqLine(rep(PEDAL, 8), 29, 'sawG', 15), T: SUB(8, 29) },
      drums: drums8('dnbHard', [DR.climax(0)]) },
  ],
  lead: 'r1 | L @fbH ' +
    'v13 o6 f8 f16 f16 a-8 o7 c8 o6 b-8 a-8 g8 e-8 | o6 f4 r8 o7 c8 e-8 d-8 c8 o6 a-8 | o6 a-8 a-16 a-16 o7 c8 e-8 d-8 c8 o6 b-8 g8 | o6 a-4 r8 o7 e-8 g8 f8 e-8 c8 |' +
    'v14 *o7 f8 f16 e-16 f8 a-8 g8 f8 e-8 c8 | *o7 e-8 e-16 d-16 e-8 g8 f8 e-8 d-8 o6 b-8 | *o7 d-8 d-16 c16 d-8 f8 e-8 d-8 c8 o6 a-8 | o7 c4. o6 b-8 o7 c8 e-8 f8 g8 |' +
    'v14 *o6 f4 o7 c8 o6 f8 e-8 f8 a-8 f8 | o6 e-4 o7 c8 o6 e-8 d-8 e-8 g8 e-8 | *o6 a-4 o7 e-8 o6 a-8 g8 a-8 o7 c8 o6 a-8 | o6 g4 o7 e-8 o6 g8 f8 g8 b-8 g8 |' +
    '*o6 b-4 o7 f8 o6 b-8 a-8 b-8 o7 d-8 o6 b-8 | o7 c4 g8 c8 o6 b-8 o7 c8 e-8 c8 | *o7 d-8 o6 b-8 a-8 b-8 o7 d-8 f8 a-8 f8 | o7 e-8 c8 o6 b-8 o7 c8 o6 a-8 g8 f4',   // lands on F before going round (こあ「終止できずに次へ戻るメロディを直して」)
});

T16 = 6;

/* FINAL — "Stormcrown" (C-sharp phrygian), 150 bpm hard techno (こあ 2026-12-12「ラスボスはもっとハードに」「4536 に飽きた」
   「演歌っぽい感じがあるので、もっともっとクラブミュージックの中でもハードなやつの感じで」): no singing tune and no chord
   progression — a C-sharp pedal, the heavy kick on every beat, a rumbling saw on the sixteenths after each kick, an acid-like
   loop with the flat second in it, short riffs that hammer and stutter. The ground moves only by a half step (C♯–D–C♯–C).
   In (unchanged, こあ「イントロはいい」): a low drone, a chop arpeggio climbing out of it, the kick, the build.
   A: the loop and the riff.   B: the pedal shoves up and down a half step under an arpeggiated riff.
   C: two bars with the floor gone and a riser, then the riff flickering in octaves over the loop's harder shape. */
const ACID = [[0, 0, 12, 0, 1, 0, 12, 0, 0, 0, 10, 0, 7, 0, 13, 12], [0, 0, 12, 0, 1, 0, 12, 0, 0, 12, 10, 12, 7, 13, 12, 10], [0, 12, 0, 13, 0, 12, 0, 10, 0, 12, 0, 7, 0, 13, 12, 1]];
const RUMBLE = [[_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0], [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 12, 0]];
const OFF = [[_, _, 12, _, _, _, 12, _, _, _, 12, _, _, _, 13, _], [_, _, 12, _, _, _, 13, _, _, _, 12, _, _, 19, _, 12]];
const HB = [0, 0, 1, 1, 0, 0, -1, -1];   // the pedal's half-step shoves in B
const final = fbSong({
  secs: [
    { chart: 'C#m7 C#m7 Amaj7 G#', chop: ['0...1...2...3...', '0.1.2.3.4.5.4.3.', '012345012345012-', '0123450123450123'], chopI: 'chop', chopBase: 57, chopV: 6, tri: ['1---------------'], pad: [REST, REST, 'F---F---F---F---', 'F-F-F-F-FFFFFFFF'],
      bass: [REST, REST, '1111111111111111', '1111111111111111'], bassI: 'sawG', bassV: 12, bassBase: 40, faQ: '5', padI: 'fs',
      drums: DR.none() + dgrid({ Z: '........x.......' }) + dgrid({ k: 'x.x.x.x.x.x.x.x.', h: '..x...x...x...x.', c: 'x...............' }) + dgrid({ k: 'x.x.x.x.x.......', S: '....x.x.xxxxxxxx', R: '............x...' }, { ramp: 1 }) },
    { chart: 'C#m C#m C#m C#m C#m C#m C#m C#m', raw: { P2: seqLine(rep([ACID[0], ACID[1]], 8), 61, 'acc', 9), V2: seqLine(rep(OFF, 8), 61, 'vpluck', 9), S: seqLine(rep(RUMBLE, 8), 37, 'sawG', 14), T: SUB(8, 37) },
      drums: drums8('techno') },
    { chart: 'C#m C#m Dm Dm C#m C#m Cm Cm', raw: { P2: seqLine(rep([ACID[1], ACID[2]], 8), 61, 'acc', 10, HB), V2: seqLine(rep(OFF, 8), 61, 'vpluck', 10, HB), S: seqLine(rep(RUMBLE, 8), 37, 'sawG', 15, HB), T: SUB(2, 37) + SUB(2, 38) + SUB(2, 37) + SUB(2, 36) },
      drums: drums8('techno') },
    { chart: 'C#m C#m C#m C#m C#m C#m C#m C#m', raw: { P2: seqLine([ACID[0], ACID[0]], 61, 'acc', 6) + seqLine(rep([ACID[2], ACID[1]], 6), 61, 'acc', 11), V2: ' r1 r1' + seqLine(rep(OFF, 6), 61, 'vpluck', 10), S: ' r1 r1' + seqLine(rep(RUMBLE, 6), 37, 'sawG', 15), T: ' r1 r1' + SUB(6, 37) },
      drums: dgrid({ h: 'x.x.x.x.x.x.x.x.', Z: '........x.......' }) + dgrid({ h: 'xgxgxgxgxgxgxgxg', B: '........x.x.xxxx', R: '............x...' }, { ramp: 1 }) + drums8('techno', null, 6) },
  ],
  lead: 'r1 | r1 | r1 | r1 | L @fbH ' +
    'v13 o6 c+8 c+8 r8 c+16 d16 c+8 o5 g+8 r8 b8 | o6 c+8 c+8 r8 c+16 d16 e8 d8 c+8 o5 b8 | o6 c+8 c+8 r8 c+16 d16 c+8 o5 g+8 r8 b8 | o6 c+8 c+8 r8 c+16 d16 g+8 f+8 e8 d8 |' +
    'v14 *o6 c+8 r8 o7 c+8 r8 o6 b8 r8 g+8 r8 | *o6 a8 r8 o7 c+8 r8 o6 b8 g+8 e8 d8 | o6 c+16 c+16 r8 c+16 c+16 r8 d16 d16 r8 e8 f+8 | o6 g+4. a8 g+8 f+8 e8 d8 |' +
    'v14 *o6 c+8 e8 g+8 e8 c+8 e8 o7 c+8 o6 b8 | o6 c+8 e8 g+8 e8 o7 d8 c+8 o6 b8 g+8 | *o6 d8 f8 a8 f8 d8 f8 o7 d8 c8 | o6 d8 f8 a8 f8 o7 e-8 d8 c8 o6 a8 |' +
    '*o7 c+8 o6 g+8 e8 g+8 o7 c+8 e8 d8 c+8 | o7 c+8 o6 g+8 e8 g+8 o7 c+8 e8 g+8 e8 | *o7 c8 o6 g8 e-8 g8 o7 c8 e-8 g8 e-8 | o7 c4 o6 b8 b-8 a8 g+8 a8 b8 |' +
    'r1 | r1 | @fbO v14 o6 c+8 c+8 o7 c+8 o6 c+8 d8 c+8 o7 c+8 o6 b8 | o6 c+8 c+8 o7 c+8 o6 c+8 e8 d8 o7 c+8 o6 g+8 |' +
    'o6 e8 e8 o7 e8 o6 e8 f+8 e8 o7 e8 d8 | o6 g+8 g+8 o7 g+8 o6 g+8 a8 g+8 o7 g+8 f+8 | v15 o7 g+8 f+16 e16 f+8 e8 d+8 e8 c+8 o6 b8 | o7 c+4 r8 o6 g+8 o7 c+4 r4',   // comes down and lands on C♯ before going round
});

/* TRAINING keeps the march arrangement of the first stage tune (tune()), quiet under the lessons. */
const S1A = 'Gm Ebmaj7 Bb F Gm Ebmaj7 Abmaj7 D7', S1B = 'Ebmaj7 F Dm7 Gm Fmaj7 G Ebmaj7 D7';
const s1Lead = 'o5 d4. g8 a4 b-4 | o5 b-4. a8 g2 | o5 f4. g8 a4 b-4 | o6 c2. o5 a4 | o5 d4. g8 a4 b-4 | o6 d4. c8 o5 b-4 g4 | o6 c4. o5 b-8 a-4 e-4 | o5 f+2 a4 o6 c4 |' +
  'o6 g4. f8 d4 o5 b-4 | o6 c4. d8 e-4 f4 | o6 f4 a4 g4 f4 | o6 d2. r4 | o6 a4. g8 e4 c4 | o6 d4. e8 f+4 g4 | o6 g4. f8 e-8 d8 c8 o5 b-8 | o5 a4. b-8 a4 f+4';
const train = tune({
  t16: 8, intro: 'Gm Gm', A: S1A, B: S1B, scale: SCALE(7, MIN),
  lead: 'r1 r1 | L @lead12 v11 ~3,5 ' + s1Lead,
  bass: ['1---8---1-1-8---', '1---8---5---a---'], accVol: 6,
  arpA: ['0-2-4-5-3-2-1-3-'], arpB: ['0-2-4-5-4-3-2-1-'],
  brass: '5---------------', brassBase: 48,
  drums: 'T4 h4 s4 h4 | T4 h4 s8 s8 s8 s8 | L [T4 h8 h8 s4 h8 h8]15 T4 h8 h8 s8 s8 c4',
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
  // the broadside ready: the breech clacks shut, then a rising call and a double ring above the guns (2026-12-13)
  ready: { N: '@sgun #5 4', A: '@scoin r4 =74 2 =79 2 =86 3 r1 =91 4 r1 =91 12', B: '@sbeep v9 r4 =62 2 =67 2 =74 3 r1 =79 4 r1 =79 12', pri: 3 },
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

window.ZepMusic = { hw: true, insts: I, songs: { title, story, st1, st2, st3, st4, st5, train, boss, final, start, clear, miss, over, warning, ending, entry, allclear }, sfx: SFX };
})();
