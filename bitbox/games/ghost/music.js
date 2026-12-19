/* GHOST TRAIN — music and sound effects (BITBOX chip: 2A03 + VRC6). claude/bitbox-ghost-spec.md §10.
   The instruments and the arranging helpers are the same as PETTANTAN!'s (games/mochi/music.js), so the two games sound
   like one series; the tunes and the extra voices (calliope, haunted organ, train whistle, music box) are this game's own.
   Every song's channels must add up to the same length: node tools/bitbox-music-check.js ghost */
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


/* ---------------- GHOST TRAIN voices ---------------- */
// the calliope (a breathy steam-organ lead for the circus), the haunted organ (VRC6 square at 50%, slow vibrato),
// the train whistle (a scoop up and a sag), a music box (story)
ins('calli', Object.assign(sus([10, 13, 12, 11, 11, 10, 10, 10, 9], [6, 4, 2, 0]), { duty: [2, 2, 1, 2, 2, 3], dutyLoop: 2 }));
ins('organ', Object.assign(sus([7, 10, 11, 11, 10, 10, 10, 10, 9], [6, 4, 2, 1, 0]), { duty: [7] }));
ins('organL', Object.assign(sus([9, 12, 12, 11, 11, 11, 10], [6, 4, 2, 1, 0]), { duty: [7, 7, 3, 3, 7, 7, 5, 5], dutyLoop: 0 }));
ins('whistle', Object.assign(sus([6, 10, 13, 14, 14, 13, 13, 12, 12, 11], [7, 4, 2, 0]), { duty: [2], pit: [-40, 10, 10, 10, 6, 4], pitLoop: -1 }));
ins('mbox', { vol: [13, 10, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], duty: [0, 1] });
ins('tbassS', { vol: [15, 15, 15, 15, 0] });   // short triangle for the oom-pah
// sound effects
ins('sclack', { vol: [6, 3, 1, 0], arp: [0, 3] });
ins('sclick', { vol: [10, 6, 2, 0], duty: [1] });
ins('shum', { vol: [3, 4, 4, 3, 3, 2, 2, 1, 0], duty: [2], pit: [0, 1, -1, 1, -1] });
ins('sfreeze', { vol: [11, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 7, 12, 19, 24], arpLoop: 0, duty: [0] });
ins('scatch', { vol: [13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [0, -6, -6, -6, -6, -6, -6, -6], pitLoop: 7, duty: [2, 1] });
ins('swoo', Object.assign(sus([2, 4, 6, 8, 9, 10, 10, 9, 9, 8, 8], [6, 4, 2, 0]), { duty: [2], pit: [0, 2, 3, 3, 2, 0, -2, -3, -3, -2], pitLoop: 0 }));
ins('sscream', { vol: [14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0], pit: [20, 16, 12, 8, 4, 0, -4, -8, -10, -12], pitLoop: 9, duty: [2, 3, 2, 1], dutyLoop: 0 });
ins('sboing', { vol: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], pit: [-20, -10, 0, 10, 20, 26, 30, 32], duty: [1] });
ins('sroar', { vol: [8, 10, 12, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], arp: [0, 1, 0, -1], arpLoop: 0 });

/* ---------------- songs ---------------- */
const A_HM = [9, 11, 0, 2, 4, 5, 7, 8], D_HM = [2, 4, 5, 7, 9, 10, 0, 1], E_HM = [4, 6, 7, 9, 11, 0, 2, 3], G_HM = [7, 9, 10, 0, 2, 3, 5, 6], C_HM = [0, 2, 3, 5, 7, 8, 10, 11], F_HM = [5, 7, 8, 10, 0, 1, 3, 4], A_MAJ = [9, 11, 1, 2, 4, 6, 8];
const bars16 = s => s.trim().split(/\s+/).length;
// a stage song: 2 bars of intro (bass and drums), then A · B · A' on a loop
function stage(o) {
  const chart = o.intro + ' ' + o.A + ' ' + o.B + ' ' + o.A2c;
  const nb = bars16(chart), steps = nb * 16;
  const p1 = express(rest(2) + ' L ' + (o.lead || '@lead v13 ~2,6') + ' ' + o.mA + o.mB + o.mA2);
  const s = {
    t16: o.t16,
    P1: p1,
    P2: accomp(chart, o.acc, { base: o.base, vol: o.accVol || 7, mask: leadMask(p1, o.t16, steps), scale: o.scale, from: 32 }),
    T: '@' + (o.bassInst || 'tbass') + ' q8 ' + bassline(chart, o.bass, o.bassBase),
    V2: o.V2 || ('@vpad ' + guide(chart, '1-------1-------', o.base + 12, 8)),
    S: o.S != null ? o.S : '@sstab v8 ' + gen(chart, '..5...5...5...5.', o.base),
    drums: o.drums,
    echo: o.echo || [['V1', 'P1', o.t16 + 4, 7, 0, 'vecho']],
  };
  return s;
}

/* TITLE — "The Midnight Waltz" (C minor, 3/4, about 130 bpm; 2026-12-16 こあ「OP曲をもっと怪しいお化け屋敷みたいな曲に」).
   A haunted-house waltz: a church bell tolls over a creeping chromatic organ line, a theremin moans in, then the ballroom
   ghosts start to dance — the oom on the triangle, the pa-pa on fast-arp chord stabs, the tune on a wobbling VRC6 organ
   with its own echo. B is the theremin over a lament bass falling by half steps (C B B♭ A A♭ G) and a ticking clock.
   Bars are 12 sixteenths; 8 intro bars + A (16) + B's first 8 = 384 steps = 24 four-four bars (about 45 s), the loop at the A. */
const WALTZ = { intro: 'Cm Cm Cm Cm Cm Cm Ab G7',
  A: 'Cm Cm Fm Cm Ab Fm Ddim G7 Cm Cm Fm Db Cm G7 Cm Cm',
  B: 'Cm G/B C7/Bb F/A Fm/Ab Cm/G D7/F# G7 Cm G/B C7/Bb F/A Ab Db G7 G7',
  A2: 'Cm Cm Fm Cm Ab Fm Ddim G7 Cm Cm Fm Db Cm G7 Cm G7' };
// "Cm G/B" -> per bar { ch, bass (pitch class of the bass note) }
const wBars = s => s.trim().split(/\s+/).map(b => { const [c, sl] = b.split('/'); const ch = chord(c); return { ch, bass: sl ? PC[sl] : ch.pc }; });
// the title runs intro · A (with the chromatic run home) · the first half of B, then loops to A (2026-12-16 こあ「OPの長さにちょうどいい感じにまとめて」: 78 s → 45 s)
const W_B8 = WALTZ.B.split(' ').slice(0, 8).join(' ');
const W_ALL = wBars(WALTZ.intro + ' ' + WALTZ.A2 + ' ' + W_B8), W_IN = 8;
const inOct = (pc, base) => base + ((pc - base % 12 + 24) % 12);
// the oom: the bass note on the downbeat, in the octave nearest the last one (so the lament walks down by half steps);
// the second bar of a held chord walks to its fifth
const nearest = (pc, prev, lo, hi) => { let best = null; for (let p = lo; p <= hi; p++) if ((p % 12 + 12) % 12 === pc && (best == null || Math.abs(p - prev) < Math.abs(best - prev))) best = p; return best; };
function wLine(bs, lo, hi) {
  let prev = lo + 5;
  return bs.map((b, i) => {
    const pv = bs[i - 1], same = pv && pv.ch.pc === b.ch.pc && pv.ch.q === b.ch.q && b.bass === b.ch.pc && i % 2;
    const p = nearest(same ? (b.ch.pc + b.ch.iv[2]) % 12 : b.bass, prev, lo, hi); prev = same ? prev : p; return p;
  });
}
const wBass = (bs, lo) => wLine(bs, lo, lo + 16).map(p => ` =${p} 4 r2`).join(' |');
// the pa-pa: fast-arp chords on beats two and three
const wStab = (bs, v) => bs.map(b => ` r4 @fa_${b.ch.q} v${v} =${inOct(b.ch.pc, 55)} 4 v${v - 2} =${inOct(b.ch.pc, 55)} 4`).join(' |');
// the pad: the chord's third (or seventh) held over the bar, always the nearest move
function wPad(bs, base, v) {
  let prev = base + 4;
  return bs.map(b => {
    const r = inOct(b.ch.pc, base), cand = [b.ch.iv[1], b.ch.iv[3] != null ? b.ch.iv[3] : b.ch.iv[1]].flatMap(x => [r + x - 12, r + x, r + x + 12]).filter(p => p >= base - 3 && p <= base + 10);
    const p = cand.reduce((a, c) => Math.abs(c - prev) < Math.abs(a - prev) ? c : a, cand[0]); prev = p; return ` v${v} =${p} 2.`;
  }).join(' |');
}
// theremin: a hollow VRC6 square that swells in, wide slow vibrato and glides (p) between notes
ins('thrm', Object.assign(sus([3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 10], [7, 5, 3, 2, 1, 0]), { duty: [6, 6, 7, 7], dutyLoop: 2 }));
// the waltz organ: VRC6 at 50 % with a slow duty breath (a pipe organ's chiff, then the reed)
ins('worg', Object.assign(sus([9, 12, 12, 11, 11, 11, 10, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8], [6, 4, 2, 1, 0]), { duty: [3, 5, 7, 7, 7, 7, 7, 7, 6, 6, 5, 5, 6, 6, 7, 7], dutyLoop: 4 }));
ins('tbell', { vol: [15, 13, 12, 11, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], duty: [2, 0, 0, 1], dutyLoop: 1, arp: [12, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], arpLoop: 24 });
const wzA = 'o4 g4 a-8 g8 f+8 g8 | o5 c2. | o5 a-4 g8 f8 e-8 f8 | o5 g2. | o5 a-4 g4 f4 | o5 e-4 d-4 c4 | o5 d4 f4 a-4 | o5 g4 f8 e-8 d8 o4 b8 |' +
  'o4 g4 a-8 g8 f+8 g8 | o5 e-2. | o5 f4 a-4 o6 c4 | o6 d-2. | o5 c4 e-4 g4 | o5 a-8 g8 f8 e-8 d8 o4 b8 |';
const wzA1 = wzA + 'o5 c2. | r2. |';
const wzA2 = wzA + 'o5 c2 r4 | o5 c8 o4 b8 b-8 a8 a-8 g8 |';
const wzB = 'o5 g2. | o5 f2 d4 | o5 e2. | o5 f4 a4 o6 c4 | o6 c2 o5 a-4 | o5 g2. | o5 f+4 a4 o6 c4 | o5 b2. |' +
  'o6 c2 o5 g4 | o5 a-4 g4 f4 | o5 e2 g4 | o6 c2 o5 a4 | o5 a-2 o6 c4 | o6 d-2. | o5 b2 o6 d4 | o6 f2 o5 b4 |';
const WZ_ORG = '@worg q8 ~2,5 ', WZ_THR = '@thrm q8 ~6,5 p5 ';
const title = {
  t16: 7,
  // intro: four bell tolls over a creeping organ (G F♯ F E), the theremin moans in over the first oom-pa-pa
  V1: '@organ q8 ~2,4 v10 o4 g2. | f+2. | f2. | e2. |' + WZ_THR + 'v11 o5 c2. | e-2. | d2. | o4 b2. |' +
    ' L ' + WZ_ORG + 'v14 ' + wzA2 + WZ_THR + 'v12 ' + wzB.split('|').slice(0, 8).join('|') + ' |',
  V2: '@vpad v7 o4 c2.^2.^2.^2. |' + ' @vpad' + wPad(W_ALL.slice(4, W_IN), 60, 6) + ' | L @vpad' + wPad(W_ALL.slice(W_IN), 60, 10),
  P2: '@tbell v12 o5 c2. | c2. | c2. | c2. |' + wStab(W_ALL.slice(4, W_IN), 10) + ' | L' + wStab(W_ALL.slice(W_IN), 11),
  T: '@tbass q7 o2 c4 r2 | c4 r2 | c4 r2 | c4 r2 |' + wBass(W_ALL.slice(4, W_IN), 31) + ' | L' + wBass(W_ALL.slice(W_IN), 31),
  // the saw: a low reed like an organ's 16' stop under the waltz, louder under B (the lament doubled an octave up)
  S: 'r2. r2. r2. r2. r2. r2. r2. r2. L' + [[0, 3, 16], [16, 5, 8]].map(([k, v, n]) => ` @slead v${v}` + wLine(W_ALL.slice(W_IN + k, W_IN + k + n), 43, 58).map(p => ` =${p} 2.`).join('')).join(''),
  // drums: wind and a reverse swell in the intro, then a soft waltz kit; B ticks like a clock (rim on two and three)
  drums: 'r2. r2. r4 R2 r4 Z2 | k4 g4 g4 k4 g4 g4 k4 g4 g4 k4 h4 S8 S8 | L [k4 g4 h4 k4 h4 g8 g8 k4 g4 h4 k4 h4 h4]3 k4 g4 h4 k4 h4 g8 g8 k4 g4 s8 s8 c4 r4 R4 |' +
    ' k4 x4 x4 k4 x4 x4 k4 x4 x4 k4 x4 g8 g8 k4 x4 x4 k4 x4 x4 k4 s8 s8 s8 s8 S4 s8 s8 Z4',
  echo: [['P1', 'V1', 14, 6, 0, 'vecho']],
};

/* STORY — the waltz on a music box, slowly, with the ballroom far away (one pass, no loop). Cut down to 12 bars
   (A's first phrase, its cadence and a closing chime: 19.2 s) so it ends with the three opening panels (about 20 s). */
const wzBar = wzA.split('|').map(x => x.trim()).filter(Boolean);
const W_STY = wBars('Cm Cm Fm Cm Ab Fm Ddim G7 Cm G7 Cm Cm');
const story = {
  t16: 8,
  P1: '@mbox v12 ' + wzBar.slice(0, 8).concat(wzBar.slice(12, 14)).join(' | ') + ' | o5 c2. | o5 g8 o6 c8 e-8 g8 o7 c4 |',
  P2: W_STY.map((b, i) => i === 11 ? ' r2.' : ` r4 @va_${b.ch.q} v7 =${inOct(b.ch.pc, 60)} 4 =${inOct(b.ch.pc, 60)} 4`).join(' |'),
  T: '@tbass q5 ' + wBass(W_STY, 31),
  V2: '@vpad' + wPad(W_STY, 60, 5),
};

/* STAGE START — the whistle, then a four-beat fanfare */
const start = {
  t16: 6, loop: false,
  P1: '@whistle v14 o5 e4 a4 @lead o6 c8 e8 a8 g+8 | o6 a2 r2',
  P2: '@fa_m v10 =57 4. =57 8 =52 4 =52 4 | @fw_M =57 2 r2',
  T: '@tbass o2 a8 r8 a8 r8 e8 r8 g+8 r8 | o2 a4 r4 r2',
  V1: '@vlead v10 o5 c4 e4 a8 o6 c8 e8 d8 | o6 e2 r2',
  S: '@sstab v10 o3 a8 r8 a8 r8 e8 r8 e8 r8 | o3 a4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 s16 s16 s8 S8 | c4 r4 r2',
};

/* AGAIN — the start jingle's ending alone, for the restart after a miss or a continue (its READY is about 70 frames:
   the whole fanfare was cut off by the stage's song; こあ2 2026-12-18「再開する際のジングルが途中で終わって…区切りの
   いい形にアレンジ」). The first take ran E7 up into A major and was too cheerful (こあ2 2026-12-19「テンションが明るすぎ
   …少し抑えてゴーストトレインっぽい雰囲気で」): now a diminished-seventh creep (G♯ B D F) up into A minor, the train
   whistle sighing in on the tonic, the theremin on the minor third under it and one toll of the title's bell, no
   crash. Still too driving (こあ2 2026-12-19「もう少し勢いを抑えた感じの方がいい」): the run is two slow eighths instead
   of four sixteenths, no drums, the bass and the saw held instead of struck, the theremin glides up into the minor third,
   everything a little quieter. Same length as before (60 frames of sound, then quiet till the stage's song) */
const again = {
  t16: 6, loop: false,
  P1: '@lead v9 o5 b8 o6 d8 | @whistle v9 o5 a4. r4.',
  P2: '@fa_dim v6 =56 4 | @tbell v8 o5 a4. r4.',
  T: '@tbass o2 e4 | o2 a4. r4.',
  V1: '@thrm q8 ~6,5 p5 v8 o5 g+4 | o6 c4. r4.',
  V2: '@vpad v5 r4 | o4 e4. r4.',
  S: '@slead v3 o3 e4 | o3 a4. r4.',
  drums: 'r4 | r4. r4.',
};

/* STAGE 1 — "Moonlit Midway" (D minor, 150 bpm): a carnival two-step */
const st1 = stage({
  t16: 6, base: 50, bassBase: 38, scale: D_HM,
  intro: 'Dm A7', A: 'Dm A7 Dm A7 Gm Dm A7 Dm', B: 'Bb F Gm A7 Bb F Gm|A7 Dm', A2c: 'Dm A7 Dm A7 Gm Dm A7 Dm',
  mA: 'o5 d8 r16 d16 f8 a8 o6 d4 c8 o5 a8 | o5 g8 r16 g16 e8 c+8 o4 a4 r8 o5 c+8 | o5 d8 r16 d16 f8 a8 o6 d8 f8 e8 d8 | o6 c+4 o5 a8 e8 c+4 r4 |' +
    'o5 b-8 a8 g8 b-8 o6 d4 c8 o5 b-8 | o5 a8 g8 f8 a8 o6 d4 o5 a4 | o5 g8 f8 e8 g8 c+8 e8 a8 g8 | o5 f4 d4 d8 r8 r4 |',
  mB: 'o5 f4. d8 b-4 a8 g8 | o5 a4. f8 c4 r4 | o5 g8 a8 b-8 o6 c8 d4 c8 o5 b-8 | o5 a2 e4 r4 |' +
    'o5 f8 g8 a8 b-8 o6 d4. c8 | o6 c8 o5 a8 f8 a8 o6 c4 f4 | o6 e8 d8 c+8 o5 b-8 a8 g8 f8 e8 | o5 d2 r2 |',
  mA2: 'o5 d8 r16 d16 f8 a8 o6 d4 c8 o5 a8 | o5 g8 r16 g16 e8 c+8 o4 a4 r8 o5 c+8 | o5 d8 r16 d16 f8 a8 o6 d8 f8 e8 d8 | o6 c+4 o5 a8 e8 c+4 r4 |' +
    'o5 b-8 a8 g8 b-8 o6 d4 c8 o5 b-8 | o5 a8 g8 f8 a8 o6 d8 f8 a8 o7 d8 | o6 c+8 o5 b-8 a8 g8 e8 c+8 e8 g8 | o5 f8 e8 d8 c+8 d4 r4 |',
  acc: sec([[2, ['0..2..3.0..2..3.']], [8, ['0.2.1.2.0.2.1.2.', '0.3.1.3.0.3.2.3.']], [8, ['F---F---F---F-F-']], [8, ['0.2.1.2.0.2.1.2.', '0.3.1.3.0.3.2.3.']]]),
  bass: ['1...5...1...5...', '1...5...8.5.3.a.'],
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 R4 s8 S8 | L [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 | [k8 g16 g16 s8 h8 k8 h8 s8 o8]7 k8 s16 s16 s8 Z4 S8 c8 h8 | [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 s16 s16 R4 S8 c8',
});

/* STAGE 2 — "Hall of Mirrors" (E minor, 128 bpm): chromatic slides, everything a little crooked */
const st2 = stage({
  t16: 7, base: 52, bassBase: 40, scale: E_HM, accVol: 6,
  intro: 'Em B7', A: 'Em Cmaj7 Am B7 Em Cmaj7 F#dim B7', B: 'Am D G C F#dim B7 Em B7', A2c: 'Em Cmaj7 Am B7 Em Cmaj7 F#dim B7',
  mA: 'o5 b4 o6 c8 o5 b8 a+8 b8 g4 | o5 e4 g8 b8 o6 d4 c4 | o6 c8 o5 b8 a8 g8 f+8 e8 d+8 e8 | o5 f+2 d+4 r4 |' +
    'o5 b4 o6 c8 o5 b8 a+8 b8 o6 e4 | o6 d8 c8 o5 b8 g8 e4 g4 | o5 a8 g8 f+8 e8 d+8 c8 o4 b8 a8 | o4 b2 r4 o5 d+8 f+8 |',
  mB: 'o5 e4. a8 o6 c4 o5 b8 a8 | o5 f+4. a8 o6 d4 c8 o5 a8 | o5 b4. g8 d4 g8 b8 | o6 c2 o5 g4 e4 |' +
    'o5 a8 o6 c8 e-8 c8 o5 a8 f+8 e-8 c8 | o5 d+8 f+8 a8 b8 o6 d+4 o5 b4 | o5 g8 f+8 e8 d+8 e8 g8 b8 o6 e8 | o6 d+2 o5 b4 r4 |',
  mA2: 'o5 b4 o6 c8 o5 b8 a+8 b8 g4 | o5 e4 g8 b8 o6 d4 c4 | o6 c8 o5 b8 a8 g8 f+8 e8 d+8 e8 | o5 f+2 d+4 r4 |' +
    'o5 b4 o6 c8 o5 b8 a+8 b8 o6 e4 | o6 g8 f+8 e8 d8 c8 o5 b8 g8 e8 | o5 a8 o6 c8 e-8 f+8 a8 f+8 e-8 c8 | o5 b2 r2 |',
  acc: sec([[2, ['0...2...1...3...']], [8, ['0.21.3.20.21.3.2']], [8, ['0..2..3..2..1.3.', 'F---F---F---F---']], [8, ['0.21.3.20.21.3.2']]]),
  bass: ['1.......8...5...', '1...3...5...a...'],
  V2: '@vpad ' + guide('Em B7 Em Cmaj7 Am B7 Em Cmaj7 F#dim B7 Am D G C F#dim B7 Em B7 Em Cmaj7 Am B7 Em Cmaj7 F#dim B7', '1-------1-------', 64, 8),
  drums: 'k4 h8 h8 x4 h8 h8 | k4 h8 h8 x4 R4 | L [k8 h8 x8 h8 r8 k8 s8 h8]7 k8 h8 x8 h8 k8 s16 s16 S8 c8 | [k8 g16 g16 x8 h8 k8 k8 s8 o8]7 k8 x16 x16 s8 Z4 S8 c8 h8 | [k8 h8 x8 h8 r8 k8 s8 h8]7 k8 h8 s8 s16 s16 R4 S8 c8',
});

/* STAGE 3 — "The Big Top" (G minor, 180 bpm): a spooky circus march, oom-pah and a calliope */
const st3 = stage({
  t16: 5, base: 55, bassBase: 31, scale: G_HM, lead: '@calli v13 ~2,5', bassInst: 'tbassS',
  intro: 'Gm D7', A: 'Gm D7 Gm D7 Cm Gm D7 Gm', B: 'Eb Bb Cm D7 Eb Bb Cm|D7 Gm', A2c: 'Gm D7 Gm D7 Cm Gm D7 Gm',
  mA: 'o5 d8 c+8 d8 g8 b-4 g4 | o5 a8 g+8 a8 o6 c8 o5 a4 f+4 | o5 d8 c+8 d8 g8 b-8 o6 d8 c8 o5 b-8 | o5 a4 o6 d4 o5 a4 r4 |' +
    'o5 g8 f+8 g8 o6 c8 e-4 c4 | o5 b-8 a8 b-8 o6 d8 g4 d4 | o6 c8 o5 b-8 a8 g8 f+8 e8 d8 c8 | o5 b-4 g4 g8 r8 r4 |',
  mB: 'o5 g4. b-8 o6 e-4 d8 c8 | o5 b-4. f8 d4 f8 b-8 | o6 c8 d8 e-8 d8 c8 o5 b-8 a8 g8 | o5 f+2 a4 r4 |' +
    'o5 g8 b-8 o6 e-8 g8 f8 e-8 d8 c8 | o6 d4 o5 b-4 f4 b-4 | o6 c8 e-8 d8 c8 o5 b-8 a8 g8 f+8 | o5 g2 r2 |',
  mA2: 'o5 d8 c+8 d8 g8 b-4 g4 | o5 a8 g+8 a8 o6 c8 o5 a4 f+4 | o5 d8 c+8 d8 g8 b-8 o6 d8 c8 o5 b-8 | o5 a4 o6 d4 o5 a4 r4 |' +
    'o5 g8 f+8 g8 o6 c8 e-4 c4 | o5 b-8 a8 b-8 o6 d8 g4 b-4 | o6 a8 g8 f+8 e8 d8 c8 o5 b-8 a8 | o5 g4 d4 g4 r4 |',
  acc: sec([[2, ['..0...1...0...1.']], [8, ['..01..12..01..12']], [8, ['F---F---F---F---', '..23..23..23..34']], [8, ['..01..12..01..12']]]),
  bass: ['1...5...1...5...', '1...5...1.5.3.a.'],
  drums: 'k8 r8 s8 r8 k8 r8 s8 r8 | k8 r8 s8 r8 R4 c4 | L [k8 h8 s8 h8 k8 h8 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 | [k8 h8 s8 h8 k8 h8 s16 s16 s8]7 S8 S8 S8 S8 Z4 c8 h8 | [k8 h8 s8 h8 k8 h8 s8 h8]7 k8 h8 s8 s16 s16 R4 S8 c8',
});

/* STAGE 4 — "Tunnel of Terror" (C minor, 128 bpm): a creeping bass ostinato, long cold notes */
const st4 = stage({
  t16: 7, base: 48, bassBase: 36, scale: C_HM, accVol: 6, lead: '@lead12 v12 ~3,5',
  intro: 'Cm Cm', A: 'Cm Cm Ab G Cm Cm Fm G', B: 'Ab Bb Cm Cm Ab Bb G G', A2c: 'Cm Cm Ab G Cm Cm Fm G',
  mA: 'o4 g2 o5 c4 e-4 | o5 d2 c4 o4 b4 | o5 c2 e-4 a-4 | o5 g2. r4 |' +
    'o5 g4 f8 e-8 d4 c4 | o5 e-4 d8 c8 o4 b4 g4 | o5 a-4 g8 f8 e-4 d4 | o5 d2 o4 b4 r4 |',
  mB: 'o5 c8 e-8 a-8 g8 a-4 e-4 | o5 d8 f8 b-8 a-8 b-4 f4 | o5 g8 a-8 g8 f8 e-8 d8 c8 o4 b8 | o5 c2 r2 |' +
    'o5 e-8 a-8 o6 c8 o5 b-8 a-4 g4 | o5 f8 b-8 o6 d8 c8 o5 b-4 a-4 | o5 g4 b4 o6 d4 f4 | o6 d2 o5 b4 r4 |',
  mA2: 'o4 g2 o5 c4 e-4 | o5 d2 c4 o4 b4 | o5 c2 e-4 a-4 | o5 g2. r4 |' +
    'o5 g4 a-8 b-8 o6 c4 e-4 | o6 d4 c8 o5 b8 g4 e-4 | o5 f4 a-8 o6 c8 o5 b4 g4 | o5 c2 r2 |',
  acc: sec([[2, ['0...............']], [8, ['0..1..2..1..2.3.']], [8, ['0..1..2..1..2.3.', 'F-------F-------']], [8, ['0..1..2..1..2.3.']]]),
  bass: ['1.1.8.1.b.1.8.5.', '1.1.8.1.3.1.5.a.'],
  S: '@sstab v8 ' + gen('Cm Cm Cm Cm Ab G Cm Cm Fm G Ab Bb Cm Cm Ab Bb G G Cm Cm Ab G Cm Cm Fm G', '1...............', 36),
  drums: 'T4 r4 T4 r4 | T4 r4 T8 T8 R4 | L [T8 h8 r8 h8 x8 h8 r8 h8]7 T8 h8 x8 h8 T8 x16 x16 S8 c8 | [T8 g16 g16 h8 h8 x8 T8 r8 o8]7 T8 x16 x16 x8 Z4 S8 c8 h8 | [T8 h8 r8 h8 x8 h8 r8 h8]7 T8 h8 x8 s16 s16 R4 S8 c8',
});

/* STAGE 5 — "The Haunted Manor" (F minor, 150 bpm): the organ takes the tune, gothic and grand */
const st5 = stage({
  t16: 6, base: 53, bassBase: 29, scale: F_HM, lead: '@organL v13 ~3,4',
  intro: 'Fm C7', A: 'Fm Db Bbm C7 Fm Db Gb C7', B: 'Db Eb Cm Fm Bbm C7 Fm C7', A2c: 'Fm Db Bbm C7 Fm Db Gb C7',
  mA: 'o5 c4 f4 a-4 g8 f8 | o5 a-4. f8 d-4 f4 | o5 f8 g8 a-8 b-8 o6 c8 d-8 c8 o5 b-8 | o5 b-4 g4 e4 c4 |' +
    'o5 c4 f4 a-4 o6 c4 | o6 d-4. c8 o5 a-4 f4 | o5 b-8 a-8 g-8 b-8 o6 d-4 c8 o5 b-8 | o5 c2 r4 e8 g8 |',
  mB: 'o5 a-4. b-8 o6 c4 d-4 | o5 b-4. g8 e-4 b-4 | o6 c8 o5 b-8 a-8 g8 a-8 g8 f8 e-8 | o5 f2 c4 r4 |' +
    'o5 f8 a-8 b-8 o6 d-8 f4 e-8 d-8 | o6 c4 o5 b-4 g4 e4 | o5 f8 g8 a-8 b-8 o6 c8 e-8 d-8 c8 | o6 c2 o5 e4 g4 |',
  mA2: 'o5 c4 f4 a-4 g8 f8 | o5 a-4. f8 d-4 f4 | o5 f8 g8 a-8 b-8 o6 c8 d-8 c8 o5 b-8 | o5 b-4 g4 e4 c4 |' +
    'o5 c4 f4 a-4 o6 c4 | o6 f4. e-8 d-4 c4 | o5 b-8 o6 d-8 g-8 f8 e8 c8 o5 b-8 g8 | o5 f2 r2 |',
  acc: sec([[2, ['0.1.2.3.4.3.2.1.']], [8, ['0123432101234321']], [8, ['F---F---F---F---', '0123432101234321']], [8, ['0123432101234321']]]),
  bass: ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'],
  V2: '@organ ' + guide('Fm C7 Fm Db Bbm C7 Fm Db Gb C7 Db Eb Cm Fm Bbm C7 Fm C7 Fm Db Bbm C7 Fm Db Gb C7', '1-------1-------', 60, 7),
  drums: 'k8 h8 s8 h8 k8 h8 s8 h8 | k8 h8 s8 h8 R4 S8 c8 | L [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8 | [k8 g16 g16 s8 h8 k8 k8 s8 o8]7 k8 s16 s16 s8 Z4 S8 c8 h8 | [k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 s16 s16 R4 S8 c8',
});

/* BOSS — "Showdown at Midnight" (E minor, 180 bpm) */
const BS = 'Em C D B7 Em C Am B7';
const bsP1 = express('L @lead v13 ~2,6 ' +
  'o5 e8 e8 g8 e8 b8 e8 a8 g8 | o5 e8 e8 g8 e8 o6 c8 o5 b8 g8 e8 | o5 f+8 f+8 a8 f+8 o6 d8 c+8 o5 a8 f+8 | o5 d+4 f+4 b4 a4 |' +
  'o5 e8 e8 g8 e8 b8 e8 o6 d8 c8 | o5 b8 g8 e8 g8 o6 c4 o5 b8 a8 | o5 a8 o6 c8 e8 c8 o5 a8 g8 f+8 e8 | o5 d+2 f+4 b4 |');
const boss = {
  t16: 5,
  P1: bsP1 + ' ' + bsP1.replace('L ', ''),
  P2: accomp(BS + ' ' + BS, sec([[8, ['0101232301012323']], [8, ['F-F-F-F-F-F-F-F-']]]), { base: 52, vol: 7, mask: leadMask(bsP1 + ' ' + bsP1.replace('L ', ''), 5, 256), scale: E_HM }),
  T: '@tbass q8 ' + bassline(BS + ' ' + BS, ['1818181818181818', '1818181858585a5a'], 28),
  V2: '@vlead v9 ' + gen(BS + ' ' + BS, '1-------3-------', 64),
  S: '@sstab v10 ' + gen(BS + ' ' + BS, '1.1.1.1.1.1.1.1.', 40),
  drums: 'L [k16 k16 h8 s8 h8 k16 k16 h8 s8 h8]7 k8 s8 s8 s16 s16 R4 S8 c8 | [k8 h8 s8 k8 k8 h8 s8 o8]7 S8 S8 S8 S8 Z4 c4',
  echo: [['V1', 'P1', 9, 7, 0, 'vecho']],
};

/* CLEAR — a bright run up and a ring of the bell (A major) */
const clear = {
  t16: 6, loop: false,
  P1: '@lead v14 o5 e16 f+16 g+16 a16 b16 o6 c+16 d16 e16 a4 g+8 a8 | @leadD o6 a2 r2',
  P2: '@fw_M v10 =57 2 =62 4 =64 4 | @fw_M =57 2 r2',
  T: '@tbass o2 a8 r8 a8 r8 d8 r8 e8 r8 | o2 a4 r4 r2',
  V1: '@vlead v11 o5 c+16 d16 e16 f+16 g+16 a16 b16 o6 c+16 e4 e8 e8 | o6 e2 r2',
  S: '@sstab v10 o3 a8 r8 a8 r8 d8 r8 e8 r8 | o3 a4 r4 r2',
  drums: 'k8 h8 s8 h8 k8 s16 s16 s8 S8 | c4 r4 r2',
};
/* MISS — falling away */
const miss = {
  t16: 7, loop: false,
  P1: '@lead v13 o5 e8 d+8 d8 c+8 @leadF c2 | r1',
  P2: '@va_dim v9 =57 2 r2 | r1',
  T: '@tbass o2 a8 g+8 g8 f+8 f2 | r1',
  drums: 'r2 S8 r8 r4 | r1',
};
/* GAME OVER */
const over = {
  t16: 8, loop: false,
  P1: express('@lead v13 o5 a4 e4 c4 o4 a4 | o4 g+2 a2'),
  P2: '@va_m v8 =57 2 =53 2 | @va_7 =52 2 @va_m =57 2',
  T: '@tbass o2 a2 f2 | o2 e2 a2',
  S: '@sstab v8 o2 a2 f2 | o2 e2 a2',
  drums: 'Z2 r2 | r2 c2',
};
/* NAME ENTRY, and the ENDING (the same tune, slower and faster) */
const EN = 'A F#m D E A F#m D|E A';
const enP1 = express('L @lead v13 ~2,6 o5 c+8 e8 a8 e8 c+4 e4 | o5 c+8 f+8 a8 f+8 c+4 o4 a4 | o4 a8 o5 d8 f+8 a8 b4 a4 | o5 g+8 f+8 e8 d8 e2 |' +
  'o5 c+8 e8 a8 o6 c+8 e4 c+4 | o5 b8 a8 f+8 a8 o6 c+4 o5 a4 | o5 f+8 a8 o6 d8 c+8 o5 b8 a8 g+8 b8 | o5 a2 r2 |');
const mkEnd = t16 => ({
  t16,
  P1: enP1,
  P2: accomp(EN, ['0123432101234321'], { base: 57, vol: 7, mask: leadMask(enP1, t16, 128), scale: A_MAJ }),
  T: '@tbass q8 ' + bassline(EN, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 33),
  V2: '@vpad ' + guide(EN, '1-------1-------', 64, 8),
  drums: '[k8 h8 s8 h8 k8 k8 s8 h8]7 k8 h8 s8 h8 k8 s16 s16 S8 c8',
  echo: [['V1', 'P1', t16 + 4, 7, 0, 'vecho']],
});
const entry = mkEnd(8), ending = mkEnd(6);
/* FIN — the same tune once through for the ending's two story panels and EASY's THE END, closing instead of looping
   (こあ2 2026-12-19「ループしてつながるような感じ…シーンの終わり目と一緒に終わるような形に（曲調はそのままで、最後だけ）」):
   bars 1-6 as the ending's; bar 7's drum fill now leads into the close; bar 8 lands on A with a crash, the lead runs up the
   A chord to the high A, and the whole chord (lead, its echo, the shimmer, the pad) dies away over a beat and a half
   into the 9th bar's silence: gone by frame ~795, as the panels turn (798) and THE END closes (800).
   The parade keeps 'ending' on its loop. */
const fade = (from, n) => { const out = []; for (let k = 0; k < n; k++) out.push(Math.max(0, Math.round(from * (1 - (k + 1) / n)))); return out; };
ins('leadZ', { vol: [13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 10].concat(fade(10, 58)), duty: DSWEEP, dutyLoop: 5 });
ins('vechoZ', { vol: [9, 10, 9, 9, 8].concat(fade(8, 56)), duty: [1] });
ins('fw_Mz', { vol: [12, 11, 10, 10, 9, 9, 9, 8].concat(fade(8, 62)), arp: FARPW.M, arpLoop: 0, duty: [2, 2, 1] });
ins('vpadZ', { vol: [2, 4, 6, 7, 8].concat(Array(45).fill(8), fade(8, 68)), duty: [5] });
const FN7 = 'A F#m D E A F#m D|E';
const fnP1_7 = enP1.replace(/\| o5 @leadD a2 r2 \|$/, '|');
if (fnP1_7 === enP1) throw new Error('fin: the ending tune\'s last bar moved');
const fnP1 = fnP1_7 + ' @lead o5 a4 e16 a16 o6 c+16 e16 @leadZ a2 | ^4 r2. |';
const fin = {
  t16: 6, loop: false,
  P1: fnP1,
  P2: accomp(FN7, ['0123432101234321'], { base: 57, vol: 7, mask: leadMask(fnP1, 6, 112), scale: A_MAJ }) + ' @fw_M v9 =57 4 r4 @fw_Mz v10 =57 2 | ^4 r2.',
  T: '@tbass q8 ' + bassline(FN7, ['1-1-8-8-1-1-8-8-', '8-5-3-1-8-5-1-a-'], 33) + ' =33 4 r8 =40 16 =44 16 =45 4. r8 | r1',
  V2: '@vpad ' + guide(FN7, '1-------1-------', 64, 8) + ' @vpadZ v8 =61 1 | ^4 r2.',
  drums: '[k8 h8 s8 h8 k8 k8 s8 h8]6 k8 h8 s8 h8 k8 s16 s16 S8 S16 S16 | k+c4 s16 s16 s16 s16 k+c2 | r1',
  echo: [['V1', 'P1', 10, 7, 0, 'vecho', { leadZ: 'vechoZ' }]],
};

/* ---------------- sound effects ---------------- */
const SFX = {
  jump: { A: '@sjump =60 14', pri: 1 },
  land: { N: '@sthud #10 5', pri: 0 },
  clack: { N: '@sclack v5 #12 3', pri: 0 },
  clack2: { N: '@sclack v4 #13 3', pri: 0 },
  fork: { A: '@sclick =84 2 r2 =79 3', N: '@sthud #9 3', pri: 2 },
  click: { A: '@sclick =91 3', pri: 1 },
  dud: { A: '@sbeep v7 =48 4 r2 =48 4', pri: 1 },
  hum: { B: '@shum =79 9', pri: 0 },
  low: { A: '@sbeep v8 =88 3 r3 =84 3', pri: 1 },
  freeze: { B: '@sfreeze =72 14', pri: 1 },
  catch0: { A: '@scatch =84 22', B: '@stone v8 =72 3 =79 3 =84 8', pri: 3 },
  catch1: { A: '@scatch =86 22', B: '@stone v8 =74 3 =81 3 =86 8', pri: 3 },
  catch2: { A: '@scatch =88 22', B: '@stone v8 =76 3 =83 3 =88 8', pri: 3 },
  catch3: { A: '@scatch =91 22', B: '@stone v8 =79 3 =86 3 =91 8', pri: 3 },
  catch4: { A: '@scatch =93 22', B: '@stone v8 =81 3 =88 3 =93 8', pri: 3 },
  battery: { A: '@scoin =72 3 =76 3 =79 3 =84 3 =88 10', pri: 3 },
  item: { A: '@scoin =79 3 =83 3 =86 3 =91 12', pri: 3 },
  cp: { A: '@scoin =76 4 =81 4 =88 10', pri: 2 },
  tier: { A: '@scoin =79 3 =84 3 =88 3 =91 6 r2 =88 3 =96 16', B: '@stone v8 =67 6 =72 6 =76 18', pri: 4 },
  oneup: { A: '@scoin =72 4 =76 4 =79 4 =84 4 =79 4 =84 14', pri: 4 },
  boing: { B: '@sboing v8 =60 12', pri: 0 },
  fizz: { N: '@snoise #4 8', A: '@szap =84 6', pri: 1 },
  toss: { B: '@stone v8 =67 3 =72 3 =76 6', pri: 1 },
  cape: { N: '@sgust #3 16', pri: 1 },
  hat: { A: '@stone v10 =79 3 =84 3 =91 8', pri: 2 },
  bosshit: { N: '@sthud v9 #6 3', A: '@sbeep v6 =96 2', pri: 1 },
  bossdie: { A: '@sdie =84 50', N: '@scrash #3 40', B: '@sfall =72 40', pri: 5 },
  roar: { N: '@sroar #13 40', B: '@swoo v10 =43 40', pri: 3 },
  spit: { B: '@swoo v8 =60 12', N: '@snoise v6 #7 8', pri: 1 },
  chomp: { N: '@sthud v7 #9 4', pri: 0 },
  thud: { N: '@scrash #12 24', A: '@stan =31 12', pri: 3 },
  creak: { B: '@swoo v7 =55 16', pri: 1 },
  glass: { N: '@scrash #1 20', A: '@scoin =96 3 =91 3 =98 8', pri: 3 },
  scream: { A: '@sscream =88 40', N: '@scrash v8 #5 18', pri: 5 },
  fall: { A: '@sfall =84 40', pri: 5 },
  tally: { A: '@scoin =84 3 =91 6', pri: 2 },
  move: { A: '@sbeep v9 =76 3', pri: 1 },
  select: { A: '@scoin =72 3 =79 3 =84 10', pri: 2 },
  coin: { A: '@scoin =83 4 =88 22', pri: 2 },
  pause: { A: '@stone =72 4 =67 4 =72 8', pri: 2 },
  tick: { A: '@sbeep v6 =96 2', pri: 0 },
};
// tickets in a row climb a scale (A minor pentatonic up)
const PENT = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27];
for (let i = 0; i < 12; i++) SFX['tk' + i] = { A: `@scoin =${81 + PENT[i]} 2 =${88 + PENT[i]} 6`, pri: 1 };

window.GhostMusic = { insts: I, songs: { title, story, start, again, st1, st2, st3, st4, st5, boss, clear, miss, over, entry, ending, fin }, sfx: SFX };
})();
