/* BIT8YTE — the demo songs, per hardware (CS.DEMOS[hw] = [{ id, title, genre, make() → project }]).
   The FC demo is IRON ZEPPELIN's stage 4 (BITBOX, js/core/demo-zep.js). The GB set is electronica rather than game music,
   written the way the handheld's best composers do it: a lead with a delayed vibrato and a duty that
   moves (12.5 / 25 / 50 %), a second pulse as a stereo echo or as 60 Hz chord arpeggios panned away, wave bass
   whose waves are drawn for the song (a buzzing ramp, a slap, a growl), a wave lead whose attack is a brighter wave,
   noise drums built from both noise widths (the 7-bit one for pitched toms and the kick's click), the first pulse's
   hardware sweep for zaps, and pans that move note by note (fx.pan).
   Each song is written in a small text form (phrase()):
     tokens   e5  f#4  bb3  (a note) · 40 (a MIDI number) · n7 (noise row) · c4+e4+g4 (a chord) · . (a rest)
     /n       the length in 16ths, kept until changed
     prefix   ~ slur (legato, the macros go on) · ^ or ^24 a slide from the last note (speed 1/16 semitone a frame)
     suffix   ! accent · ? soft · ' short (half the length sounds) · < or > pan the note left / right · = both
   and the chords of each bar (S.ch) drive the bass, the arpeggios and the check in tools/demotest.js. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const NN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function pitchOf(s) {
  if (/^-?\d+$/.test(s)) return +s;
  if (/^n\d+$/.test(s)) return +s.slice(1);
  const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); if (!m) throw new Error('demo: bad note ' + s);
  return NN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
// a phrase → { len (16ths), ev: [{ s, l, ps, v, slur, port, gate, pan }] }
function phrase(str, o) {
  o = o || {}; let s = 0, l = o.l || 2, v = o.v != null ? o.v : 100; const ev = [];
  for (let tok of String(str).replace(/(^|\s)\.\s+\//g, '$1./').trim().split(/\s+/)) {
    if (!tok || tok === '|') continue;
    if (/^v\d+$/.test(tok)) { v = +tok.slice(1); continue; }
    let slur = false, port = 0;
    for (;;) {
      if (tok[0] === '~') { slur = true; tok = tok.slice(1); continue; }
      const pm = /^\^(\d*)/.exec(tok); if (pm) { port = pm[1] ? +pm[1] : 24; tok = tok.slice(pm[0].length); continue; }
      break;
    }
    const sm = /^([^/!?'<>=]+)(?:\/([\d.]+))?([!?'<>=]*)$/.exec(tok); if (!sm) throw new Error('demo: bad token ' + tok);
    if (sm[2]) l = +sm[2];
    const mk = sm[3] || '';
    if (sm[1] !== '.') {
      const nv = mk.includes('!') ? (o.acc || 118) : mk.includes('?') ? (o.soft || 64) : v;
      ev.push({ s, l, ps: o.sym && /^[ROFfBTMN+-]$/.test(sm[1]) ? [sm[1]] : sm[1].split('+').map(pitchOf), v: nv, slur, port, gate: mk.includes("'") ? 0.5 : 1, pan: mk.includes('<') ? -100 : mk.includes('>') ? 100 : mk.includes('=') ? 0 : null });
    }
    s += l;
  }
  return { len: s, ev };
}
CS.demoPhrase = phrase;
// chords: C, Cm, C7, Cm7, Cmaj7, Csus4, Cdim, Cadd9, Cm9, C5 (a root and a fifth), Cm(maj7) …
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6],
  add9: [0, 4, 7, 14], m9: [0, 3, 7, 10, 14], 5: [0, 7], '7b9': [0, 4, 7, 10, 13], lyd: [0, 4, 7, 18], aug: [0, 4, 8], m6: [0, 3, 7, 9], 6: [0, 4, 7, 9] };
function chordOf(sym) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(sym); if (!m || !(m[3] in QUAL)) throw new Error('demo: bad chord ' + sym);
  return { pc: (NN[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, iv: QUAL[m[3]] };
}
CS.demoChord = chordOf;
CS.demoChords = {}; CS.demoClash = {};

/* a song being written: S.put(channel, bar, phrase, opts) and the helpers that write from the chords */
function Song(o) {
  const s = { name: o.name, title: o.title, t16: o.t16 || 6, bar: o.bar || 16, len: 16 * 16 * 128, loop: 0, tracks: {} };   // (long while written: the tempo map reaches every bar)
  if (o.groove) s.groove = o.groove.slice();
  const S = { s, ch: [], raw: {}, long: [] };
  const tm = () => CS.TM(s);
  const fr = x => { const T = tm(), a = Math.floor(x + 1e-9), f = x - a; return f < 1e-9 ? T.at(a) : T.at(a) + f * (T.at(a + 1) - T.at(a)); };
  S.fr = fr;
  S.chords = list => { S.ch = []; for (const b of list.trim().split(/\s*\|\s*/)) S.ch.push(b.split(/\s+/)); return S; };
  S.chordAt = (bar, half) => { const c = S.ch[bar] || ['C']; return c[Math.min(c.length - 1, half ? 1 : 0)]; };
  // events in 16ths (kept until the end, when the notes are made in frames)
  S.add = (id, at, e, o2) => {
    o2 = o2 || {}; const R = S.raw[id] || (S.raw[id] = []);
    R.push({ s: at + e.s, l: e.l, ps: e.ps.map(p => p + (o2.tr || 0)), v: Math.max(1, Math.min(127, Math.round(e.v * (o2.vs || 1)))), i: o2.i != null ? o2.i : 0,
      slur: e.slur, port: e.port, gate: e.gate, pan: e.pan != null ? e.pan : o2.pan != null ? o2.pan : null, fx: Object.assign({}, o2.fx || {}, e.fx || {}) });
  };
  S.put = (id, bar, str, o2) => { o2 = o2 || {}; const P = phrase(str, o2); for (const e of P.ev) S.add(id, bar * s.bar + (o2.at || 0), e, o2); return P.len; };
  // bars written one after another: a list of phrases, a bar each (a phrase may run longer: the next starts on its bar)
  S.bars = (id, bar, list, o2) => { list.forEach((str, k) => { if (str && S.put(id, bar + k, str, o2) > s.bar) S.long.push(id + ' bar ' + (bar + k + 1)); }); };
  // a rhythm grid of the bar's chord: X accent, x hit, - held on, . rest; opts.oct the lowest note's octave area
  S.comp = (id, bar, grid, o2) => {
    o2 = o2 || {}; const g = grid.replace(/\s+/g, ''), half = s.bar / 2; if (g.length % s.bar) S.long.push(id + ' comp bar ' + (bar + 1));
    for (let k = 0; k < g.length; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue;
      let l = 1; while (k + l < g.length && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(bar + Math.floor(k / s.bar), (k % s.bar) >= half)), lo = o2.lo || 57;
      let r = c.pc; while (r < lo) r += 12;
      const ps = c.iv.filter(x => !(o2.no5 && x === 7)).map(x => r + x);
      S.add(id, bar * s.bar + k, { s: 0, l, ps, v: g[k] === 'X' ? (o2.acc || 118) : (o2.v || 90), slur: false, port: 0, gate: o2.gate || 1 }, o2);
    }
  };
  // a line from the chords' roots: R root · O octave · F fifth · f fifth below · B flat seventh · T minor third ·
  // M major third · N the next chord's root (an approach) · + / - a semitone above / below the next root
  S.line = (id, bar, tpl, o2) => {
    o2 = o2 || {}; const lo = o2.lo || 33, half = s.bar / 2;
    const root = q => { let r = chordOf(q).pc; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; };
    const P = phrase(tpl, Object.assign({}, o2, { sym: true })); if (P.len % s.bar) S.long.push(id + ' line bar ' + (bar + 1) + ' (' + P.len + ')');
    for (const e of P.ev) {
      const pos = bar * s.bar + e.s, b = Math.floor(pos / s.bar), h = (pos % s.bar) >= half, two = (S.ch[b] || []).length > 1;
      const r = root(S.chordAt(b, h)), nr = root(two && !h ? S.chordAt(b, true) : S.chordAt(b + 1, false));
      const map = { R: r, O: r + 12, F: r + 7, f: r - 5, B: r + 10, T: r + 3, M: r + 4, N: nr, '+': nr + 1, '-': nr - 1 };
      e.ps = e.ps.map(p => (typeof p === 'string' ? map[p] : p));
      S.add(id, bar * s.bar, e, o2);
    }
  };
  // drums: one character a 16th (kit: character → [instrument, noise row, velocity])
  S.drums = (id, bar, grid, kit, o2) => {
    const g = grid.replace(/\s+/g, ''); if (g.length % s.bar) S.long.push(id + ' drums bar ' + (bar + 1));
    for (let k = 0; k < g.length; k++) {
      const d = kit[g[k]]; if (!d) continue;
      S.add(id, bar * s.bar + k, { s: 0, l: 1, ps: [d[1]], v: d[2], slur: false, port: 0, gate: 1, pan: d[3] != null ? d[3] : null }, Object.assign({ i: d[0] }, o2 || {}));
    }
  };
  // a copy of a channel's events from bar a to b, later (16ths), softer, elsewhere: the GB's echo, its stereo delay
  S.echo = (src, dst, a, b, delay, o2) => {
    o2 = o2 || {}; const A = a * s.bar, B = b * s.bar;
    for (const e of (S.raw[src] || []).filter(e => e.s >= A && e.s < B)) {
      if (e.s + delay >= B + (o2.spill || 0)) continue;
      S.add(dst, e.s + delay, { s: 0, l: e.l, ps: e.ps.map(p => p + (o2.tr || 0)), v: e.v * (o2.vs || 0.5), slur: e.slur, port: e.port, gate: e.gate, pan: o2.flip && e.pan ? -e.pan : o2.pan != null ? o2.pan : null }, { i: o2.i != null ? o2.i : e.i, fx: Object.assign({}, e.fx, o2.fx) });
    }
  };
  // a harmony a number of scale steps from the line (steps -2 = a third below), in a scale (pitch classes)
  S.harm = (src, dst, a, b, scale, steps, o2) => {
    o2 = o2 || {}; const A = a * s.bar, B = b * s.bar;
    const deg = p => { for (let k = 0; k < 7; k++) if (scale[k] === ((p % 12) + 12) % 12) return Math.floor(p / 12) * 7 + k; return null; };
    const at = d => Math.floor(d / 7) * 12 + scale[((d % 7) + 7) % 7];
    for (const e of (S.raw[src] || []).filter(e => e.s >= A && e.s < B)) {
      const ps = e.ps.map(p => { const d = deg(p); return d == null ? p + (o2.chrom || -3) : at(d + steps); });
      S.add(dst, e.s, { s: 0, l: e.l, ps, v: e.v * (o2.vs || 0.8), slur: e.slur, port: e.port, gate: e.gate, pan: o2.pan != null ? o2.pan : null }, { i: o2.i != null ? o2.i : e.i });
    }
  };
  // the song made: events → notes in frames (a note cut where the next starts), sections, length, loop
  S.done = (bars, loopBar, sections, pans) => {
    const len = fr(bars * s.bar), loop = loopBar < 0 ? -1 : fr(loopBar * s.bar); const clash = [];
    for (const id in S.raw) {
      const ev = S.raw[id].slice().sort((x, y) => x.s - y.s), notes = [];
      for (let k = 0; k < ev.length; k++) {
        const e = ev[k], t = Math.round(fr(e.s)); let j = k + 1; while (j < ev.length && Math.round(fr(ev[j].s)) === t) j++;
        const nx = j < ev.length ? Math.round(fr(ev[j].s)) : len;
        if (k > 0 && Math.round(fr(ev[k - 1].s)) === t) { clash.push(id + '@' + e.s); continue; }   // the first written on a tick wins (a slip: counted)
        let d = Math.round(fr(e.s + e.l)) - t; if (e.gate < 1) d = Math.max(1, Math.round(d * e.gate));
        if (t >= len) continue; d = Math.max(1, Math.min(d, nx - t, len - t));
        const fx = Object.assign({}, e.fx || {});
        if (e.slur) fx.slur = 1; if (e.port) fx.port = e.port; if (e.pan != null) fx.pan = e.pan;
        if (fx.pan != null && fx.pan === ((pans && pans[id]) || 0)) delete fx.pan;   // the track's own pan needs no note pan
        for (const k2 in fx) if (fx[k2] == null) delete fx[k2];
        for (const p of e.ps) { const n = { t, d, p, v: e.v, i: e.i }; if (Object.keys(fx).length) n.fx = Object.assign({}, fx); notes.push(n); }
      }
      s.tracks[id] = Object.assign({ notes }, (pans && pans[id] != null) ? { pan: pans[id] } : {});
    }
    s.len = len; s.loop = loop;
    if (sections) s.sections = sections.map(([at, name, color]) => ({ at, name, color: color || 0 }));
    CS.demoChords[s.name] = S.ch; CS.demoClash[s.name] = clash.length || S.long.length ? clash.concat(S.long.map(x => 'long ' + x)) : 0;   // (for tools/demotest.js: the lead against the chords, two notes written on one tick)
    return s;
  };
  return S;
}
CS.demoSong = Song;

/* ---------------- the GB's sounds ---------------- */
const wv = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(15, Math.round(f(i)))));
const W = {
  saw: wv(i => 15 - i / 2),                                                     // a ramp: the buzzing rock bass
  tri: wv(i => (i < 16 ? i : 31 - i)),                                          // the soft one
  slap: wv(i => (i < 3 ? 15 : i < 14 ? 13 - (i - 3) * 0.25 : i < 16 ? 6 : i < 29 ? 2 + (i - 16) * 0.1 : 0)),   // a square with a lean: funk bass
  growl: wv(i => (i < 6 ? 15 : i < 10 ? 9 : i < 12 ? 15 : 0)),                   // a narrow pulse with a notch: nasal, angry
  bright: wv(i => (i < 10 ? 15 : i < 16 ? 15 - (i - 10) * 2.5 : i < 26 ? 0 : (i - 26) * 2.5)),
  mellow: wv(i => 7.5 + 7.5 * Math.sin(2 * Math.PI * i / 32) + 2.5 * Math.sin(4 * Math.PI * i / 32)),
  organ: wv(i => 7.5 + 4.6 * Math.sin(2 * Math.PI * i / 32) + 2.4 * Math.sin(4 * Math.PI * i / 32 + 0.4) + 1.6 * Math.sin(6 * Math.PI * i / 32)),
  bell: wv(i => 7.5 + 5 * Math.sin(2 * Math.PI * i / 32) + 2.5 * Math.sin(10 * Math.PI * i / 32)),
};
// a delayed vibrato on the pitch macro (1/16 semitone steps that sum back to 0 each cycle, 12 frames ≈ 5 Hz)
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
function kit(extra) {
  const C = CS.COLORS, I = [];
  const add = (key, o) => { I.push(o); K[key] = I.length - 1; };
  const K = {};
  add('LEAD', { kind: 'pulse', name: 'Lead', color: C[0], layers: [
    Ly({ name: 'Soft', vol: M([10, 12, 12, 11, 11, 10, 9, 7, 5, 3, 1, 0], -1, 7), duty: M([1]), pit: vib(16) }),
    Ly({ from: 64, name: 'Lead', vol: M([13, 15, 14, 13, 13, 12, 12, 10, 7, 4, 2, 0], -1, 7), duty: M([2, 2, 2, 1]), pit: vib(14) }),
    Ly({ from: 112, name: 'Accent', vol: M([15, 15, 15, 14, 14, 13, 13, 10, 7, 4, 2, 0], -1, 7), arp: M([12, 12, 0]), duty: M([0, 1, 2, 2, 1]), pit: vib(12, 1.5) }),
  ] });
  add('ARP', { kind: 'pulse', name: 'Chord', color: C[4], layers: [
    Ly({ name: 'Pad', vol: M([14, 13, 13, 12, 12, 12, 11, 8, 5, 3, 1, 0], -1, 7), duty: M([2, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1], 0), cspd: 1 }),
    Ly({ from: 100, name: 'Stab', vol: M([15, 14, 13, 11, 10, 9, 8, 6, 4, 2, 0]), duty: M([2, 2, 1]), cspd: 1 }),
  ] });
  add('PLUCK', { kind: 'pulse', name: 'Pluck', color: C[3], layers: [
    Ly({ name: 'Pluck', vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 1, 1, 2]) }),
  ] });
  add('KICK', { kind: 'noise', name: 'Kick', color: C[1], layers: [Ly({ vol: M([15, 15, 13, 10, 7, 5, 3, 1, 0]), arp: M([0, 2, 4, 6, 8, 10]), duty: M([1, 0]) })] });
  add('SNARE', { kind: 'noise', name: 'Snare', color: C[2], layers: [Ly({ vol: M([15, 14, 12, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]), arp: M([5, 3, 0, 0, 1, 1, 2, 2, 3]) })] });
  add('HAT', { kind: 'noise', name: 'Hat', color: C[3], layers: [Ly({ vol: M([11, 7, 4, 2, 1, 0]) })] });
  add('OHAT', { kind: 'noise', name: 'Open hat', color: C[10], layers: [Ly({ vol: M([10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] });
  add('CRASH', { kind: 'noise', name: 'Crash', color: C[9], layers: [Ly({ vol: M([15, 14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), arp: M([2, 1, 0]) })] });
  // the 7-bit noise has a pitch: toms that fall
  add('TOM', { kind: 'noise', name: 'Tom', color: C[8], layers: [Ly({ vol: M([15, 14, 12, 10, 9, 7, 6, 4, 3, 2, 1, 0]), arp: M([0, 0, 1, 1, 2, 2, 3, 3, 4]), duty: M([1]) })] });
  add('ZAP', { kind: 'noise', name: 'Zap', color: C[7], layers: [Ly({ vol: M([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), duty: M([1]) })] });
  for (const [key, o] of extra) add(key, o);
  return { I, K };
}
// [instrument, noise row, velocity, pan (none: the track's)]
const drumKit = K => ({
  K: [K.KICK, 6, 118], k: [K.KICK, 6, 84], S: [K.SNARE, 4, 120], s: [K.SNARE, 4, 62], h: [K.HAT, 0, 72], H: [K.HAT, 0, 110],
  O: [K.OHAT, 1, 104], C: [K.CRASH, 2, 122], T: [K.TOM, 8, 118], M: [K.TOM, 6, 118], t: [K.TOM, 4, 118], Z: [K.ZAP, 2, 112],
});
function gbProject(title, insts, song) {
  return { v: 1, av: 2, hw: 'gb', title, author: 'BIT8YTE', copyright: '', chips: {}, insts, samples: [], songs: [song] };
}

/* ---------------- the electronica set: sounds of their own (none of the game kit) ----------------
   Written after the Game Boy's own electronica (chiptronica: a few voices, space between them, the rhythm one voice at a
   time; and fast breakbeat chip music that packs several parts into one channel and plays two channels as one sound). */
// a saw drawn with K harmonics, the last one raised (a resonant filter closing as K falls): the acid waves, open → shut
const harmW = (K, res) => {
  const f = i => { let x = 0; for (let k = 1; k <= K; k++) x += Math.sin(2 * Math.PI * k * i / 32) / k * (k === K && res ? res : 1); return x; };
  let m = 0; for (let i = 0; i < 32; i++) m = Math.max(m, Math.abs(f(i))); return wv(i => 7.5 + 7.5 * f(i) / m);
};
const ACID = [harmW(9, 2.4), harmW(7, 2.1), harmW(5, 1.8), harmW(4, 1.5), harmW(3, 1.3), harmW(2, 1.1), harmW(1)];
const SQW = wv(i => (i < 16 ? 15 : 0)), ROUND = wv(i => 7.5 + 6.2 * Math.sin(2 * Math.PI * i / 32) + 1.3 * Math.sin(6 * Math.PI * i / 32));
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const eDrums = () => [
  ['KICK', { kind: 'noise', name: 'Kick', layers: [Ly({ vol: M([15, 14, 11, 8, 5, 3, 1, 0]), arp: M([0, 2, 4, 6, 8, 9, 10]), duty: M([1, 0]) })] }],
  ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([9, 5, 2, 0]) })] }],
  ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
  ['SNARE', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([14, 12, 9, 7, 5, 4, 3, 2, 1, 0]), arp: M([3, 1, 0]) })] }],
  ['CLAP', { kind: 'noise', name: 'Clap', layers: [Ly({ vol: M([13, 3, 12, 3, 12, 10, 8, 6, 4, 3, 2, 1, 0]) })] }],
  ['CLICK', { kind: 'noise', name: 'Click', layers: [Ly({ vol: M([13, 6, 2, 0]), duty: M([1]) })] }],
  ['BLIP', { kind: 'noise', name: 'Blip', layers: [Ly({ vol: M([12, 10, 7, 4, 2, 0]), arp: M([0, 1, 2]), duty: M([1]) })] }],
];

/* ---------------- 1. QUIET SPIRAL — chiptronica, D dorian, swung 16ths ≈ 112 BPM ----------------
   Five chord tones turn on the second pulse against the four 16ths of a beat (the accent walks, the pan turns left,
   middle, right); the first pulse plays patterns of its own length (7, 3, 6) rather than a tune; a sub bass; clicks
   and blips panned in the noise; gaps where all but the patterns stop. */
function quietSpiral() {
  const { I, K } = eset(eDrums().concat([
    ['GLASS', { kind: 'pulse', name: 'Glass', layers: [
      Ly({ name: 'Soft', vol: M([11, 9, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]), duty: M([2, 1, 1, 0]) }),
      Ly({ from: 100, name: 'Ring', vol: M([14, 12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0]), duty: M([2, 2, 1, 1, 0]) }),
    ] }],
    ['LEAD', { kind: 'pulse', name: 'Lead', layers: [
      Ly({ name: 'Breath', vol: M([5, 7, 9, 10, 11, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 7]), duty: M([0]), pit: vib(24, 1) }),
      Ly({ from: 96, name: 'Clear', vol: M([9, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8]), duty: M([1, 1, 1, 0]), pit: vib(20, 1) }),
      Ly({ from: 104, name: 'Prism', vol: M([12, 13, 13, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 9, 8]), duty: M([2, 1, 1, 1, 0], 1), pit: vib(20, 1), cspd: 2 }),
    ] }],
    ['SUB', { kind: 'gbwave', name: 'Sub', layers: [Ly({ vol: M([15]), nw: [ROUND] })] }],
    ['BELL', { kind: 'gbwave', name: 'Bell', layers: [Ly({ vol: M([15, 15, 15, 15, 8, 8, 8, 8, 8, 8, 4, 4, 4, 4, 4, 4, 4, 4, 0]), nw: [W.bell] })] }],
  ]));
  const S = Song({ name: 'spiral', title: 'Quiet Spiral', groove: [9, 7] });
  const D = { K: [K.KICK, 6, 112], k: [K.KICK, 6, 76], h: [K.HAT, 0, 60], H: [K.HAT, 0, 96], O: [K.OHAT, 1, 84], S: [K.SNARE, 4, 100], s: [K.SNARE, 4, 52],
    c: [K.CLICK, 2, 92, -100], C: [K.CLICK, 1, 80, 100], b: [K.BLIP, 5, 96, 100], B: [K.BLIP, 9, 104, -100] };
  const cyc = 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | Gm9 | Gm9 | Am7 | Am7';
  S.chords(`Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | ${cyc} | ${cyc} | Gm9 | Gm9 | Bbmaj7 | Am7 | ${cyc} | Dm9 | Dm9 | Bbmaj7 | Bbmaj7`);
  // the spiral: returns where the five-count stands, so the next call goes on from there
  const spiral = (a, b, k, o) => {
    o = o || {}; const st = o.step || 1;
    for (let bar = a; bar < b; bar++) {
      const c = chordOf(S.chordAt(bar)); let r = c.pc; while (r < 60) r += 12;
      const tones = [c.iv[1], c.iv[2], c.iv[3] != null ? c.iv[3] : 12, c.iv[4] != null ? c.iv[4] : 14, 12 + c.iv[1]].map(x => r + x), toks = [];
      for (let j = 0; j < 16; j += st) { const n = k % 5; toks.push(tones[n] + '/' + st + (n === 0 ? '!' : '') + ['<', '=', '>', '='][k % 4]); k++; }
      S.put('G2', bar, toks.join(' '), { i: K.GLASS, v: o.v || 78, acc: o.acc || 104, vs: o.fade ? o.fade[bar - a] : 1 });
    }
    return k;
  };
  // a pattern of L sixteenths ('x' a note, held to the next) walking through chord degrees: R 3 5 7 9 8 (an octave), + an octave up
  const cells = (id, a, b, pat, tones, o) => {
    const L = pat.length, A = a * 16, B = b * 16; let kt = 0;
    const deg = (c, t) => { const up = t.endsWith('+') ? 12 : 0, d = t.replace('+', ''); return up + (d === 'R' ? 0 : d === '3' ? c.iv[1] : d === '5' ? c.iv[2] : d === '7' ? (c.iv[3] != null ? c.iv[3] : 12) : d === '9' ? 14 : 12); };
    for (let st = A; st < B; st++) {
      if (pat[(st - A) % L] !== 'x') continue;
      let d = 1; while (st + d < B && pat[(st + d - A) % L] !== 'x') d++;
      const c = chordOf(S.chordAt(Math.floor(st / 16))); let r = c.pc; while (r < o.lo) r += 12;
      // the arpeggio for body: a note grows into the chord tones above it (a 30 Hz arpeggio on the one channel) —
      // o.arp 'acc' the first of each cycle, 'all' every note (two tones, the first of the cycle three)
      const p0 = r + deg(c, tones[kt % tones.length]), first = !(kt % tones.length), n = o.arp === 'all' ? (first ? 3 : 2) : o.arp === 'acc' && first ? 3 : 1;
      const up = []; for (let q = p0 + 1; up.length < n - 1 && q < p0 + 13; q++) if (c.iv.concat([14]).some(x => ((q - c.pc - x) % 12 + 12) % 12 === 0)) up.push(q);
      S.add(id, st, { s: 0, l: d, ps: [p0].concat(up), v: n > 1 ? Math.max(o.acc, 108) : first ? o.acc : o.v, slur: false, port: 0, gate: o.gate || 1 }, { i: o.i });
      kt++;
    }
  };
  let k = spiral(0, 20, 0);
  k = spiral(20, 24, k, { step: 2, v: 70, acc: 96 });
  k = spiral(24, 32, k);
  spiral(32, 36, k, { fade: [0.95, 0.8, 0.65, 0.5] });
  // the bass: a held root that skips, then rests
  const bA = 'R/3 . /3 R/2? . /2 O/1? R/1 . /2 F/2?', bB = 'R/4 . /2 R/2? . /4 f/2 N/2';
  for (let b = 2; b < 20; b++) S.line('GW', b, b % 2 ? bB : bA, { i: K.SUB, v: 112, soft: 84 });
  // the gap: the bell takes the wave
  S.bars('GW', 20, ['d5/4 . /2 f5/2 a5/6 . /2', 'g5/8 . /4 bb4/4', 'f5/4 . /2 a5/2 c6/6 . /2', 'b5/8 a5/4 e5/4'], { i: K.BELL, v: 100 });
  for (let b = 24; b < 32; b++) S.line('GW', b, b % 2 ? bB : bA, { i: K.SUB, v: 116, soft: 88 });
  S.line('GW', 32, 'R/16', { i: K.SUB, v: 100 }); S.line('GW', 33, 'R/8 . /8', { i: K.SUB, v: 90 });
  // the first pulse: patterns too, not a tune — a few chord tones in a cycle of their own length (7, 3, 6 sixteenths)
  // over the spiral's five and the bar's sixteen, so the three keep meeting in new places
  cells('G1', 4, 12, 'x..x.x.', ['5', '9', '8'], { lo: 50, i: K.LEAD, v: 76, acc: 88, gate: 0.85 });
  cells('G1', 12, 20, 'x..', ['3+', '9', '5+', '8'], { lo: 62, i: K.LEAD, v: 92, acc: 100, gate: 0.7, arp: 'acc' });
  S.bars('G1', 20, ['bb4/16', 'a4/16', 'a4/16', 'g4/8 e4/8'], { i: K.LEAD, v: 64 });
  cells('G1', 24, 32, 'x.x..x', ['9', '5+', '3+', '7', '8'], { lo: 62, i: K.LEAD, v: 100, acc: 102, gate: 0.8, arp: 'all' });
  cells('G1', 32, 36, 'x..x.x.', ['5', '9', '8'], { lo: 50, i: K.LEAD, v: 64, acc: 72, gate: 0.85 });
  // the rhythm: one sound at a time
  ['c.......c.....C.', 'c..C....c..C..cc', 'k..c..h.k.c.h..C', 'k..c..h.k.c.hcBB'].forEach((g, b) => S.drums('GN', b, g, D));
  const gA = 'K..h.ch.K.h.S.hc', gA2 = 'K..h.ch.K.hKS.hC', gB = 'K.hhc.hOK.hhS.hO', gB2 = 'K.hhc.hOK.h.S.bB', gap = 'K..h.ch.........', fill = 'K..h.ch.S.SsSsCc';
  for (let b = 4; b < 20; b++) {
    const B8 = b >= 12; let g = (b % 2 ? (B8 ? gB2 : gA2) : (B8 ? gB : gA));
    if (b === 11) g = fill; if (b === 15 || b === 19) g = gap;
    S.drums('GN', b, g, D);
  }
  ['', '', 'c.....c.....c...', 'c.....c.....k.kk'].forEach((g, b) => g && S.drums('GN', 20 + b, g, D));
  for (let b = 24; b < 32; b++) S.drums('GN', b, b === 31 ? fill : b === 27 ? gap : b % 2 ? gB2 : gB, D);
  ['c.......c.......', 'c.......c.....C.', 'c.......c.......'].forEach((g, b) => S.drums('GN', 32 + b, g, D));
  // the gaps: everything but the lead's tail stops for half a bar
  for (const b of [15, 19, 27]) { const A0 = b * 16 + 8, B0 = (b + 1) * 16; S.raw.G2 = S.raw.G2.filter(e => e.s < A0 || e.s >= B0); S.raw.GW = S.raw.GW.filter(e => e.s < A0 || e.s >= B0); }
  S.done(36, 4, [[0, 'Intro', 4], [4, 'Drift', 0], [12, 'Spiral', 5], [20, 'Gap', 6], [24, 'Bloom', 1], [32, 'Fade', 3]]);
  return gbProject('Quiet Spiral', I, S.s);
}

/* ---------------- 2. PRISM BREAKS — breakbeat chip, F minor, 180 BPM ----------------
   Chopped breaks with ghost notes and 32nd rolls, hats thrown left and right; a dub bass that slides; offbeat skank
   chords on the second pulse that, in the second part, turns into the lead's twin (a few cents sharp, the other side):
   two channels as one sound; a breakdown of sparks; the lead echoed across at the end. */
function prismBreaks() {
  // the sounds as こあ set them in the app (2026-12-16, read back from the VGM it exported): a falling grace on the lead,
  // a quicker decay, a bass wave of its own with a chirp at the start, a deeper kick, a crisper 7-bit snare
  const kick = Ly({ vol: M([15, 14, 11, 8, 0]), arp: M([0, 9]), duty: M([1, 0]) });
  const snare = Ly({ vol: M([13, 12, 13, 11, 0]), arp: M([5, 2, 1, 2]), duty: M([1]) });
  const drums = eDrums().map(([k, o]) => [k, k === 'KICK' ? Object.assign({}, o, { layers: [kick] }) : k === 'SNARE' ? Object.assign({}, o, { layers: [snare] })
    : k === 'HAT' ? Object.assign({}, o, { layers: [Ly({ vol: M([13, 5, 2, 0]) })] }) : o]);
  const { I, K } = eset(drums.concat([
    ['LEAD', { kind: 'pulse', name: 'Lead', layers: [
      Ly({ name: 'Echo', vol: M([11, 11, 7, 7, 5, 5, 3, 3, 1, 1]), duty: M([2, 1]), pit: vib(10, 1) }),
      Ly({ from: 81, name: 'Bite', vol: M([15, 15, 10, 8, 7, 7, 5, 5, 2, 2]), duty: M([2, 1]), pit: vib(10, 1) }),
      Ly({ from: 101, name: 'Fall', vol: M([15, 15, 10, 8, 7, 7, 5, 5, 2, 2]), arp: M([-7, 8, 0]), duty: M([2, 1]), pit: vib(10, 1) }),
      Ly({ from: 112, name: 'Punch', vol: M([15, 13, 12, 10, 10, 9, 9, 8, 5, 4]), arp: M([12, -9, 0]), duty: M([2, 2, 1]), pit: vib(10, 1) }),
    ] }],
    ['SKANK', { kind: 'pulse', name: 'Skank', layers: [Ly({ vol: M([13, 11, 8, 5, 2, 0]), duty: M([2, 1]), cspd: 1 })] }],
    ['SPARK', { kind: 'pulse', name: 'Spark', layers: [Ly({ vol: M([12, 9, 6, 4, 0]), duty: M([0]) })] }],
    ['DUB', { kind: 'gbwave', name: 'Dub bass', layers: [Ly({ vol: M([15]), arp: M([-8, 7, -2, 0]), nw: [Array.from('bcdddefffedddca98653211000112356', c => parseInt(c, 16))] })] }],
  ]));
  const S = Song({ name: 'prism', title: 'Prism Breaks', t16: 5 });
  const D = { K: [K.KICK, 6, 118], k: [K.KICK, 6, 80], S: [K.SNARE, 4, 116], s: [K.SNARE, 4, 56], h: [K.HAT, 0, 64, -100], H: [K.HAT, 0, 100, 100],
    O: [K.OHAT, 1, 92, 100], c: [K.CLICK, 2, 96, -100], b: [K.BLIP, 5, 100, 100], X: [K.CLAP, 3, 112] };
  const cyc = 'Fm9 | Fm9 | Dbmaj7 | Eb | Bbm9 | Bbm9 | Dbmaj7 | C7';
  S.chords(`Fm9 | Fm9 | Dbmaj7 | C7 | ${cyc} | ${cyc} | Dbmaj7 | Dbmaj7 | Bbm9 | C7 | ${cyc}`);
  // the breaks (a roll of 32nds where a bar's last beat is left empty)
  const br = ['K.h.S.hsK.KhS.hs', 'K.hKS.hsKhKhs.Sh', 'K.h.S.hsK.KhS.cb', 'K.hKS.hsKhKh....'];
  const roll = b => S.put('GN', b, '. /12 v60 n4/0.5 v70 n4/0.5 v80 n4/0.5 v88 n4/0.5 v96 n4/0.5 v104 n4/0.5 v112 n4/0.5 v120 n4/0.5', { i: K.SNARE });
  for (let b = 0; b < 20; b++) { S.drums('GN', b, br[b % 4], D); if (b % 4 === 3) roll(b); }
  ['K.......S.......', 'K..c....S..c.b..', 'K..c..c.S..c.bcb', 'KcSsKcSs........'].forEach((g, j) => S.drums('GN', 20 + j, g, D));
  roll(23);
  // (こあ's edit: the hats of bar 6 and the first of bar 7 played by the snare, a ghost roll)
  for (const e of S.raw.GN) if (e.i === K.HAT && e.s >= 5 * 16 && e.s <= 6 * 16 + 2) e.i = K.SNARE;
  for (let b = 24; b < 32; b++) { S.drums('GN', b, b === 31 ? 'KcSsKcSsK.Kh....' : br[b % 4] === br[3] ? br[0] : br[b % 4], D); }
  roll(31);
  // the dub bass
  const dA = 'R/3 . /1 R/1 . /1 F/2 . /2 B/2 R/1 . /1 O/2', dB = 'R/2 . /2 R/1 R/1 . /2 F/3 . /1 ^R/2 N/2';
  for (let b = 2; b < 20; b++) S.line('GW', b, b % 2 ? dB : dA, { i: K.DUB, v: 116, lo: 36 });
  S.line('GW', 20, 'R/16', { i: K.DUB, v: 110, lo: 36 }); S.line('GW', 21, '^O/8 R/8', { i: K.DUB, v: 104, lo: 36 });
  S.line('GW', 22, 'R/12 ^F/4', { i: K.DUB, v: 110, lo: 36 }); S.line('GW', 23, 'R/8 . /8', { i: K.DUB, v: 110, lo: 36 });
  for (let b = 24; b < 32; b++) S.line('GW', b, b % 2 ? dB : dA, { i: K.DUB, v: 120, lo: 36 });
  // skank: the chord on every offbeat (the right)
  for (let b = 0; b < 12; b++) S.comp('G2', b, b < 4 ? '..x...x...x...X.' : '..x-..x-..x-..X-', { i: K.SKANK, v: 92, acc: 104, lo: 60, pan: 100 });
  const LA = ['c6/3 ab5/1 . /2 g5/2 f5/4 ^ab5/4', 'g5/2 f5/1 eb5/1 c5/2 eb5/2 f5/8', 'ab5/3 f5/1 . /2 eb5/2 db5/4 c6/4', 'bb5/6 g5/2 eb5/2 f5/2 g5/4',
    'f5/3 db5/1 . /2 c5/2 bb4/4 ^db5/4', 'c5/2 db5/2 f5/2 ab5/2 c6/8', 'c6/2 ab5/2 f5/2 ab5/2 eb6/4 c6/4', 'e6/6 d6/2 c6/4 bb5/4'];
  const LB = ['f6/2 eb6/2 c6/2 ab5/2 g5/4 c6/4', 'eb6/3 f6/1 . /2 c6/2 ab5/8', 'f6/2 eb6/2 db6/2 c6/2 ab5/4 f5/4', 'g5/2 bb5/2 eb6/2 f6/2 g6/8',
    'f6/2 db6/2 bb5/2 ab5/2 f5/4 ab5/4', 'c6/3 db6/1 . /2 f6/2 db6/8', 'c6/2 db6/2 eb6/2 f6/2 ab6/4 f6/4', 'g6/4 e6/4 c6/4 bb5/2 g5/2'];
  S.bars('G1', 4, LA, { i: K.LEAD, v: 104 });
  S.bars('G1', 12, LB, { i: K.LEAD, v: 112, acc: 122, pan: -100 });
  S.bars('G2', 12, LB, { i: K.LEAD, v: 100, acc: 112, pan: 100, fx: { fine: 3 } });
  // the breakdown: sparks of the chord, thrown about
  for (let b = 20; b < 24; b++) {
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 72) r += 12;
    const t = c.iv.map(x => r + x), ix = [0, 2, 1, 3, 2, 0, 3, 1, 2, 3, 0, 2, 1, 3, 2, 3];
    S.put('G1', b, ix.map((n, j) => t[n % t.length] + '/1' + (j % 3 === 0 ? '<' : j % 3 === 1 ? '>' : '=')).join(' '), { i: K.SPARK, v: 88 });
    S.comp('G2', b, b === 23 ? 'x-------x-x-x-x-' : 'x---------------', { i: K.SKANK, v: 84, lo: 60, pan: 100 });
  }
  S.bars('G1', 24, LA, { i: K.LEAD, v: 112, acc: 122 });
  S.echo('G1', 'G2', 24, 32, 3, { vs: 0.6, pan: 100 });
  S.done(32, 4, [[0, 'Break', 4], [4, 'Prism', 0], [12, 'Twin', 1], [20, 'Sparks', 6], [24, 'Echo', 5]]);
  return gbProject('Prism Breaks', I, S.s);
}

/* ---------------- 3. ACID LATTICE — electronica, F phrygian over a pedal, 112 BPM ----------------
   The acid line stays on F and turns in cycles of 7, 5 and 9 sixteenths (b2 and minor-third steps, slides), its
   waves rewritten frame by frame and opening wider section by section; the chords move above the pedal (Fm9, Dbmaj7,
   Gbmaj7, an open fifth on C). The kick is on the second pulse in a broken pattern, with the echoes of the cold
   stabs between its hits; the noise plays hats in fives against a half-time snare; a ghost tone floats in the middle. */
function acidLattice() {
  const { I, K } = eset(eDrums().concat([
    ['ACID', { kind: 'gbwave', name: 'Acid', layers: [
      Ly({ name: 'Shut', vol: M([15]), nw: ACID, duty: M([4, 5, 6]) }),
      Ly({ from: 90, name: 'Open', vol: M([15]), nw: ACID, duty: M([2, 3, 4, 5, 6]) }),
      Ly({ from: 115, name: 'Accent', vol: M([15]), nw: ACID, duty: M([0, 0, 1, 2, 3, 4, 5]) }),
    ] }],
    ['PKICK', { kind: 'pulse', name: 'Pulse kick', layers: [Ly({ vol: M([15, 15, 13, 10, 7, 4, 2, 0]), arp: M([36, 24, 15, 9, 5, 2, 0]), duty: M([2]) })] }],
    ['STAB', { kind: 'pulse', name: 'Cold stab', layers: [Ly({ vol: M([14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([1, 0]), cspd: 1 })] }],
    ['SEQ', { kind: 'pulse', name: 'Hard seq', layers: [
      Ly({ name: 'Tick', vol: M([13, 11, 8, 5, 3, 1, 0]), duty: M([2, 0]) }),
      Ly({ from: 110, name: 'Crack', vol: M([15, 14, 11, 8, 5, 3, 1, 0]), arp: M([12, 0]), duty: M([3, 2, 0]) }),
    ] }],
    ['GHOST', { kind: 'pulse', name: 'Ghost', layers: [Ly({ vol: M([3, 4, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 13, 12, 12, 12, 11, 11]), duty: M([0]), pit: vib(30, 1) })] }],
  ]));
  const S = Song({ name: 'lattice', title: 'Acid Lattice', t16: 8 });
  const D = { h: [K.HAT, 0, 70, -100], H: [K.HAT, 0, 100, 100], O: [K.OHAT, 1, 96, 100], S: [K.SNARE, 4, 104], X: [K.CLAP, 3, 100], c: [K.CLICK, 2, 84, 100], C: [K.CLICK, 1, 76, -100], b: [K.BLIP, 7, 90, -100] };
  const cyc = 'Fm9 | Fm9 | Fm9 | Fm9 | Dbmaj7 | Dbmaj7 | Gbmaj7 | C5';
  S.chords(`Fm9 | Fm9 | Fm9 | Fm9 | ${cyc} | ${cyc} | Dbmaj7 | Dbmaj7 | Gbmaj7 | Gbmaj7 | ${cyc}`);
  // the acid on the pedal: [semitones from F, ! wide / ? shut, slide]; null a rest
  const F2 = 41, nm = p => ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'][p % 12] + (Math.floor(p / 12) - 1);   // (a name: a number after ^ would be read as the slide's speed)
  const acid = (a, b, cyc7, o) => {
    let k = 0;
    for (let bar = a; bar < b; bar++) {
      const t = [];
      for (let j = 0; j < 16; j++, k++) { const c = cyc7[k % cyc7.length]; t.push(c ? (c[2] ? '^' : '') + nm(F2 + c[0]) + '/1' + (c[1] || '') : './1'); }
      S.put('GW', bar, t.join(' '), { i: K.ACID, v: o.v, acc: o.acc, soft: o.soft });
    }
  };
  const A7 = [[0, '!'], [0, '?'], [12, ''], null, [1, '', 1], [0, '?'], [7, '!']];
  const A5 = [[0, '!'], [13, '', 1], [12, '?'], [3, '!'], [0, '?']];
  const A9 = [[0, '!'], [0, '?'], [12, '!', 1], [10, ''], [0, '?'], [1, '!', 1], [7, ''], [12, '?'], [15, '!', 1]];
  acid(0, 4, A7, { v: 70, acc: 92, soft: 60 });
  acid(4, 12, A7, { v: 92, acc: 116, soft: 66 });
  acid(12, 20, A5, { v: 100, acc: 124, soft: 70 });
  acid(20, 24, A7, { v: 66, acc: 84, soft: 58 });
  acid(24, 32, A9, { v: 104, acc: 127, soft: 72 });
  // the kick: broken, on the second pulse
  const kA = 'x.....x...x.....', kB = 'x..x......x..x..', kick = (a, b, g) => { for (let bar = a; bar < b; bar++) { const P = g(bar); for (let j = 0; j < 16; j++) if (P[j] === 'x') S.add('G2', bar * 16 + j, { s: 0, l: 1, ps: [36], v: 120, slur: false, port: 0, gate: 1 }, { i: K.PKICK }); } };
  kick(4, 20, b => (b % 2 ? kB : kA)); kick(24, 32, b => (b % 4 === 3 ? 'x..x..x...x.xxxx' : b % 2 ? kB : kA));
  // cold stabs, echoed on the second pulse between the kicks
  for (let b = 4; b < 12; b++) S.comp('G1', b, b % 2 ? '.....x-......x--' : '..x--.......x---', { i: K.STAB, v: 120, lo: 60 });
  for (let b = 20; b < 24; b++) S.comp('G1', b, b % 2 ? '................' : 'x---------------', { i: K.STAB, v: 124, lo: 60 });
  for (let b = 24; b < 28; b++) S.comp('G1', b, b % 2 ? '.....x-......x--' : '..x--.......x---', { i: K.STAB, v: 127, lo: 60 });
  S.echo('G1', 'G2', 4, 12, 3, { vs: 0.5, pan: 100 });
  S.echo('G1', 'G2', 20, 24, 6, { vs: 0.55, pan: 100 }); S.echo('G1', 'G2', 20, 24, 12, { vs: 0.35, pan: -100 }); S.echo('G1', 'G2', 20, 24, 18, { vs: 0.2, pan: 100 });
  S.echo('G1', 'G2', 24, 28, 3, { vs: 0.5, pan: 100 });
  // where long tones were: a hard 16th sequence of the chord in a cycle of six (against the acid's five and nine),
  // cracking open on the first of each cycle; its echo between the kicks on the other side
  cellLine(S, 'G1', 12, 20, 'x', ['8', '5+', '8+', '3+', '7', '9'], { lo: 60, i: K.SEQ, v: 96, acc: 118, gate: 0.6, pan: () => -100 });
  cellLine(S, 'G1', 28, 32, 'x.xxx.xx', ['8', '5+', '8+', '3+', '7', '9'], { lo: 60, i: K.SEQ, v: 100, acc: 122, gate: 0.6, pan: () => -100 });
  S.echo('G1', 'G2', 12, 20, 3, { vs: 0.45, pan: 100, spill: 0 }); S.echo('G1', 'G2', 28, 32, 3, { vs: 0.45, pan: 100 });
  // where a kick falls, the echoes give way
  const kt = new Set(S.raw.G2.filter(e => e.i === K.PKICK).map(e => e.s));
  S.raw.G2 = S.raw.G2.filter(e => e.i === K.PKICK || !kt.has(e.s));
  // the noise: hats in a cycle of five over a half-time snare (the bar's grid wins where it has a hit)
  const noise = (a, b, base, five) => { let k = 0; for (let bar = a; bar < b; bar++) { const g = typeof base === 'function' ? base(bar) : base; let o = ''; for (let j = 0; j < 16; j++, k++) o += g[j] !== '.' ? g[j] : five[k % five.length]; S.drums('GN', bar, o, D); } };
  noise(0, 4, b => (b === 3 ? '............bbbb' : '................'), 'c....');
  noise(4, 12, b => (b % 4 === 3 ? '........S...S.SS' : '........S.......'), 'h.hC.');
  noise(12, 20, b => (b % 4 === 3 ? '....X...S..XS.SS' : '....X...S.......'), 'h.Hh.O..h.');
  noise(20, 24, '................', 'c......');
  noise(24, 32, b => (b % 4 === 3 ? '....X...S..XSSSS' : '....X...S.......'), 'hHh.O');
  S.done(32, 4, [[0, 'Pedal', 4], [4, 'Lattice', 0], [12, 'Ghost', 1], [20, 'Void', 6], [24, 'Wide', 5]], { G2: 0 });
  return gbProject('Acid Lattice', I, S.s);
}

/* ---------------- 4. NEON SKYLINE — city pop, F# minor, swung 16ths ≈ 129 BPM ---------------- */
function neonSkyline() {
  const { I, K } = kit([
    ['BASS', { kind: 'gbwave', name: 'Slap bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 15, 15, 9], -1, -1), arp: M([12, 0]), nw: [W.slap] })] }],
    ['KEYS', { kind: 'pulse', name: 'EP comp', color: CS.COLORS[11], layers: [
      Ly({ name: 'Comp', vol: M([15, 14, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 3, 2, 1, 0]), duty: M([2, 2, 1, 1, 1, 1, 0], 6), cspd: 2 }),
      Ly({ from: 110, name: 'Hit', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 1]), cspd: 2 }),
    ] }],
  ]);
  const S = Song({ name: 'skyline', title: 'Neon Skyline', groove: [8, 6] }), D = drumKit(K);
  D.h[3] = -100; D.H[3] = -100; D.O[3] = 100;   // closed hats on the left, the open hat on the right
  S.chords(`Dmaj7 | C#7 | Bm7 | C#7 |
    Dmaj7 | C#7 | F#m7 | E7 | Dmaj7 | C#7 | F#m7 | F#m7 |
    Bm7 | C#m7 | Dmaj7 | E | C#m7 | F#m7 | Bm7 | C#7 |
    Dmaj7 | C#7 | F#m7 | E7 | Dmaj7 | C#7 | F#m7 | F#m7`);
  const funk = 'R/2 . /1 R/1? O/2 R/1? R/1 . /2 F/2 O/1? B/1 O/2',
    funk2 = 'R/2 . /1 R/1? O/2 R/1? R/1 . /2 O/1 F/1 R/1? ^N/1 . /2';
  for (let b = 0; b < 28; b++) S.line('GW', b, b % 4 === 3 ? funk2 : funk, { i: K.BASS, v: 112, soft: 72, lo: 33 });
  // the keys: maj7 / dom7 voicings, a four-note arpeggio every two frames, in a syncopated comp
  for (let b = 0; b < 28; b++) S.comp('G2', b, b % 2 ? 'x--x--x---X--x--' : 'X--x---x--x--x--', { i: K.KEYS, v: 96, acc: 116, lo: 57 });
  S.bars('G1', 3, ['. /8 g#5/2 b5/2 c#6/2 e6/2!'], { i: K.LEAD, v: 100 });
  for (let b = 0; b < 4; b++) S.drums('GN', b, b < 2 ? 'k.h.s.hhk.h.s.hO' : b === 2 ? 'K.h.S.hhK.hKS.hO' : 'K.h.S.hhK.SsSsMt', D);
  // A: the verse, panned notes answer each other
  const A = ['c#6/3 a5/1 f#5/2 e5/2 f#5/4 a5/4', 'b5/2 g#5/2 e#5/4 g#5/2 b5/2 c#6/4', 'a5/3 g#5/1 f#5/2 c#5/2 e5/4 f#5/4', 'g#5/2 b5/2 d6/4 c#6/2 b5/2 g#5/4',
    'c#6/3 a5/1 f#5/2 e5/2 f#5/2 a5/2 c#6/2 e6/2', 'e#6/6 c#6/2 b5/4 g#5/4', 'a5/2 c#6/2 e6/4 f#6/6 e6/1 c#6/1', 'f#5/12'];
  S.bars('G1', 4, A, { i: K.LEAD, v: 100 });
  // B: the chorus, a third below on the second pulse (the keys rest), echo of the rhythm on the hats
  const B = ['d6/4 c#6/2 b5/2 a5/4 f#5/4', 'e6/4 c#6/4 b5/4 g#5/4', 'a5/2 b5/2 c#6/4 f#6/6 e6/2', 'e6/8 d6/2 c#6/2 b5/4',
    'e6/4 g#6/4 e6/2 c#6/2 b5/4', 'a5/6 c#6/2 e6/4 a6/4', 'f#6/6 e6/2 d6/4 b5/4', 'e#6/8 g#6/4 b6/4!'];
  S.bars('G1', 12, B, { i: K.LEAD, v: 112, acc: 120 });
  for (const id of ['G2']) S.raw[id] = S.raw[id].filter(e => e.s < 12 * 16 || e.s >= 20 * 16);
  S.harm('G1', 'G2', 12, 20, [9, 11, 1, 2, 4, 6, 8], -2, { vs: 0.72, i: K.LEAD, pan: -100 });
  // C: the solo, licks with slides, echoed left three 16ths later (the keys come back)
  const Cs = ['f#5/1 a5/1 c#6/1 e6/1 f#6/2 e6/1 c#6/1 a5/2 c#6/2 ^e6/4', 'f6/2 e6/1 c#6/1 b5/2 g#5/2 f5/2 g#5/2 b5/4',
    'a5/1 b5/1 c#6/1 e6/1 f#6/1 e6/1 c#6/1 b5/1 a5/2 f#5/2 e5/2 f#5/2', 'g#5/2 b5/2 d6/2 e6/2 g#6/4 ^a6/2 g#6/2',
    'a6/4 f#6/2 e6/2 c#6/2 a5/2 c#6/2 e6/2', 'f6/2 g#6/2 b6/4 a6/2 g#6/2 f6/4', 'f#6/2 e6/1 c#6/1 e6/2 c#6/1 a5/1 c#6/2 a5/1 f#5/1 a5/2 c#6/2', 'f#6/12'];
  S.bars('G1', 20, Cs, { i: K.LEAD, v: 108 });
  for (let b = 4; b < 28; b++) {
    const g = b % 8 === 7 ? 'K.h.S.hhK.hKSsSs' : b % 2 ? 'K.h.S.hhK.hKS.hO' : 'K.h.S.hhK.h.S.hO';
    S.drums('GN', b, b === 12 || b === 20 ? 'C' + g.slice(1) : g, D);
  }
  S.done(28, 4, [[0, 'Intro', 4], [4, 'Verse', 0], [12, 'Chorus', 1], [20, 'Solo', 6]], { G2: -100 });
  // the chorus answers left and right: every other phrase of the lead goes right
  return gbProject('Neon Skyline', I, S.s);
}

/* ---------------- the PC Engine's sounds: six 32-step 5-bit waves, the last two can play noise ----------------
   Its craft: waves that change every frame while a note sounds (a brass that opens like a filter, a bass that darkens
   after its slap), a lead doubled a few cents sharp on a second channel thrown to the other side (a chorus), pans in
   fine steps note by note, a kick played on a wave with a falling pitch beside the noise snare. */
const pw = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(31, Math.round(15.5 + 15.5 * f(i / 32)))));
const SIN = x => Math.sin(2 * Math.PI * x), SAW = x => 1 - 2 * x;
const blend = (a, b, k) => x => (1 - k) * a(x) + k * b(x);
const norm = f => { let m = 0; for (let i = 0; i < 32; i++) m = Math.max(m, Math.abs(f(i / 32))); return x => f(x) / (m || 1); };
const PW = {
  brass: [0, 0.3, 0.6, 0.85, 1].map(k => pw(blend(SIN, SAW, k))),                                // a filter that opens
  sax: [pw(norm(x => SIN(x) + 0.55 * SIN(3 * x) + 0.3 * SIN(5 * x) + 0.12 * SIN(2 * x))), pw(norm(x => SIN(x) + 0.32 * SIN(3 * x) + 0.1 * SIN(2 * x))), pw(norm(x => SIN(x) + 0.18 * SIN(3 * x)))],
  organ: pw(norm(x => SIN(x) + 0.8 * SIN(2 * x) + 0.55 * SIN(3 * x) + 0.4 * SIN(4 * x) + 0.25 * SIN(6 * x) + 0.18 * SIN(8 * x))),
  slap: [pw(norm(x => SAW(x) * 0.6 + (x < 0.5 ? 0.6 : -0.6))), pw(norm(x => SIN(x) + 0.5 * SIN(2 * x) + 0.3 * SIN(3 * x))), pw(norm(x => SIN(x) + 0.2 * SIN(2 * x)))],
  string: pw(norm(x => SAW(x) * 0.8 + 0.25 * SIN(x))),
  pluck: [pw(x => (x < 0.25 ? 1 : -1)), pw(x => (x < 0.375 ? 0.8 : -0.8)), pw(norm(x => SIN(x) + 0.3 * SIN(3 * x)))],
  sine: pw(SIN),
  bell: pw(norm(x => SIN(x) + 0.45 * SIN(4 * x) + 0.25 * SIN(7 * x))),
};
function pceKit(extra) {
  const C = CS.COLORS, I = [], K = {};
  const add = (key, o) => { I.push(o); K[key] = I.length - 1; };
  add('LEAD', { kind: 'pcewave', name: 'Lead', color: C[0], layers: [
    Ly({ name: 'Soft', vol: M([11, 12, 12, 12, 11, 11, 10, 7, 4, 2, 0], -1, 7), nw: PW.brass, duty: M([0, 1, 2, 2, 1]), pit: vib(16) }),
    Ly({ from: 64, name: 'Brass', vol: M([12, 14, 15, 15, 14, 14, 13, 10, 7, 4, 2, 0], -1, 7), nw: PW.brass, duty: M([0, 1, 2, 3, 4, 4, 3]), pit: vib(14) }),
    Ly({ from: 112, name: 'Accent', vol: M([15, 15, 15, 15, 14, 14, 13, 10, 7, 4, 2, 0], -1, 7), nw: PW.brass, duty: M([4, 4, 3, 4, 4, 3]), pit: M([-16, 8, 4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], 14) }),
  ] });
  add('ARP', { kind: 'pcewave', name: 'Chord', color: C[4], layers: [
    Ly({ name: 'Pad', vol: M([9, 11, 12, 12, 12, 11, 11, 8, 5, 3, 1, 0], -1, 7), nw: PW.pluck, duty: M([0, 1, 2], -1), cspd: 1 }),
    Ly({ from: 100, name: 'Stab', vol: M([15, 14, 12, 11, 10, 9, 8, 6, 4, 2, 0]), nw: PW.pluck, duty: M([0, 0, 1, 2]), cspd: 1 }),
  ] });
  add('PLUCK', { kind: 'pcewave', name: 'Pluck', color: C[3], layers: [Ly({ vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: PW.pluck, duty: M([0, 1, 2]) })] });
  add('KICK', { kind: 'pcewave', name: 'Kick', color: C[1], layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [PW.sine], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] });
  add('SNARE', { kind: 'pcewave', name: 'Snare', color: C[2], layers: [Ly({ noi: true, vol: M([15, 14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]), arp: M([0, 0, -3, -3, -5, -5, -6]) })] });
  add('HAT', { kind: 'pcewave', name: 'Hat', color: C[3], layers: [Ly({ noi: true, vol: M([11, 7, 4, 2, 1, 0]) })] });
  add('OHAT', { kind: 'pcewave', name: 'Open hat', color: C[10], layers: [Ly({ noi: true, vol: M([10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] });
  add('CRASH', { kind: 'pcewave', name: 'Crash', color: C[9], layers: [Ly({ noi: true, vol: M([15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), arp: M([4, 2, 0]) })] });
  add('TOM', { kind: 'pcewave', name: 'Tom', color: C[8], layers: [Ly({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 7, 5, 3, 1, 0]), nw: [PW.sine], pit: M([48, -16, -12, -8, -8, -6, -6, -4, -4, -4]) })] });
  for (const [key, o] of extra) add(key, o);
  return { I, K };
}
// two drum channels: the kick (a wave) and the snare (noise) on CH5, the cymbals and the toms on CH6
const pceDrums = K => ({
  K: [K.KICK, 40, 106], k: [K.KICK, 40, 82], S: [K.SNARE, 76, 112], s: [K.SNARE, 76, 66],
  h: [K.HAT, 96, 74], H: [K.HAT, 96, 112], O: [K.OHAT, 92, 104], C: [K.CRASH, 84, 124], T: [K.TOM, 43, 120], M: [K.TOM, 48, 120], t: [K.TOM, 53, 120],
});
function pceProject(title, insts, song) {
  return { v: 1, av: 2, hw: 'pce', title, author: 'BIT8YTE', copyright: '', chips: {}, insts, samples: [], songs: [song] };
}
// the drum grids of a bar on the two drum channels

/* ---------------- the PC Engine's electronica: six channels for patterns, micro-percussion and space ---------------- */
// a pattern of L sixteenths ('x' a note held to the next, 'y' a 32nd pair) walking through chord degrees R 3 5 7 9 8 (+ an
// octave up); o.pan(k) the pan of the k-th note (the PC Engine's balance is fine: any value from -100 to 100)
function cellLine(S, id, a, b, pat, tones, o) {
  const L = pat.length, A = a * S.s.bar, B = b * S.s.bar; let kt = o.k0 || 0;
  const deg = (c, t) => { const up = t.endsWith('+') ? 12 : 0, d = t.replace('+', ''); return up + (d === 'R' ? 0 : d === '3' ? c.iv[1] : d === '5' ? c.iv[2] : d === '7' ? (c.iv[3] != null ? c.iv[3] : 12) : d === '9' ? 14 : 12); };
  for (let st = A; st < B; st++) {
    const ch = pat[(st - A + (o.off || 0)) % L]; if (ch !== 'x' && ch !== 'y') continue;
    let d = 1; while (st + d < B && !'xy'.includes(pat[(st + d - A + (o.off || 0)) % L])) d++;
    const c = chordOf(S.chordAt(Math.floor(st / S.s.bar))); let r = c.pc; while (r < o.lo) r += 12;
    const p = r + deg(c, tones[kt % tones.length]), v = kt % tones.length ? o.v : o.acc, pan = o.pan ? Math.round(o.pan(kt)) : null;
    if (ch === 'y') { for (const h of [0, 0.5]) S.add(id, st + h, { s: 0, l: 0.5, ps: [p], v: h ? v * 0.7 : v, slur: false, port: 0, gate: 1, pan }, { i: o.i }); }
    else S.add(id, st, { s: 0, l: d, ps: [p], v, slur: false, port: 0, gate: o.gate || 1, pan }, { i: o.i });
    kt++;
  }
  return kt;
}
const pceDrumSet = () => [
  ['KICK', { kind: 'pcewave', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [PW.sine], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] }],
  ['SNARE', { kind: 'pcewave', name: 'Snare', layers: [Ly({ noi: true, vol: M([14, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -3, -5]) })] }],
  ['TICK', { kind: 'pcewave', name: 'Tick', layers: [Ly({ noi: true, vol: M([10, 4, 1, 0]) })] }],
  ['OHAT', { kind: 'pcewave', name: 'Open hat', layers: [Ly({ noi: true, vol: M([9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
  ['CLICK', { kind: 'pcewave', name: 'Click', layers: [Ly({ vol: M([15, 6, 0]), nw: [pw(x => (x < 0.12 ? 1 : x < 0.5 ? -0.3 : 0.2))] })] }],
];

/* ---------------- PCE 1. MICRO SIGNAL — glitch house, G minor, ≈ 129 BPM ----------------
   Clicks and ticks on three channels, placed in the stereo field note by note; a sine bass that slides; cut-up chord
   stabs that stutter in 32nds; high sine pings in a cycle of five; a drop where only the bass and the clicks remain. */
function microSignal() {
  const { I, K } = eset(pceDrumSet().concat([
    ['STAB', { kind: 'pcewave', name: 'Cut stab', layers: [Ly({ vol: M([15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [PW.bell, PW.sine], duty: M([0, 1]), cspd: 2 })] }],
    ['PING', { kind: 'pcewave', name: 'Ping', layers: [Ly({ vol: M([13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]), nw: [PW.sine] })] }],
    ['BASS', { kind: 'pcewave', name: 'Sine bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 13, 12]), nw: [pw(norm(x => SIN(x) + 0.22 * SIN(2 * x)))] })] }],
    ['GRAIN', { kind: 'pcewave', name: 'Grain', layers: [Ly({ vol: M([12, 5, 0]), nw: [pw(x => (x < 0.06 ? 1 : x < 0.3 ? -1 : 0))] })] }],
  ]));
  const S = Song({ name: 'micro', title: 'Micro Signal', t16: 7 });
  const D = { K: [K.KICK, 40, 112], k: [K.KICK, 40, 80], S: [K.SNARE, 76, 96], s: [K.SNARE, 76, 56],
    t: [K.TICK, 100, 60, -70], T: [K.TICK, 100, 96, 70], O: [K.OHAT, 92, 84, 40], c: [K.CLICK, 72, 92, -40], C: [K.CLICK, 79, 100, 50] };
  const cyc = 'Gm9 | Gm9 | Gm9 | Gm9 | Ebmaj7 | Ebmaj7 | Cm9 | Cm9';
  S.chords(`Gm9 | Gm9 | Gm9 | Gm9 | ${cyc} | ${cyc} | Gm9 | Gm9 | Ebmaj7 | Cm9 | ${cyc}`);
  // H5: the kick (and a soft snare) · H6: ticks in a cycle of seven against the bar, clicks thrown wide
  const seven = (a, b, base) => { let k = 0; for (let bar = a; bar < b; bar++) { const g = base(bar); let o = ''; for (let j = 0; j < 16; j++, k++) o += g[j] !== '.' ? g[j] : 'tT.tc.T'[k % 7]; S.drums('H6', bar, o, D); } };
  seven(0, 32, b => (b >= 20 && b < 24 ? '................' : b % 4 === 3 ? '..O...O...O.CCCC' : '..O...O...O...O.'));
  for (let b = 4; b < 32; b++) {
    if (b >= 20 && b < 24) { S.drums('H5', b, b === 23 ? 'K...............' : '................', D); continue; }
    S.drums('H5', b, b % 4 === 3 ? 'K..k..K...K.S.SS' : b % 2 ? 'K.....K..kK.S...' : 'K..k..K...K.S...', D);
  }
  // H3: grains — short bright blips in 32nds, a different place each bar
  const grain = ['y...x..y....x.y.', '..y...x...y..y..', 'x..y...y..x...y.', '...y.x...y...yy.'];
  for (let b = 0; b < 32; b++) if (b < 12 || b >= 20) cellLine(S, 'H3', b, b + 1, grain[b % 4], ['8+', '5+', '9+'], { lo: 67, i: K.GRAIN, v: 80, acc: 96, pan: k => [-80, 60, -30, 90, -60, 20][k % 6] });
  // H4: the bass, slides between the beats
  const bA = 'R/2 . /1 R/1 . /2 ^O/1 R/1 . /2 R/1 F/1 . /2 ^B/2', bB = 'R/3 . /1 R/1 . /1 O/1 R/1 . /2 T/1 F/1 ^R/2 . /2';
  for (let b = 4; b < 32; b++) S.line('H4', b, b >= 20 && b < 24 ? (b % 2 ? 'R/16' : 'R/8 ^O/4 R/4') : b % 2 ? bB : bA, { i: K.BASS, v: 112, lo: 31 });
  // H1: cut stabs, some of them stuttering in 32nds; panned left / right by turns
  const stab = (a, b, grids) => { for (let bar = a; bar < b; bar++) S.comp('H1', bar, grids[bar % grids.length], { i: K.STAB, v: 112, acc: 124, lo: 62, pan: bar % 2 ? 45 : -45 }); };
  stab(4, 20, ['..X.....x.....x.', '....x.x....X....']); stab(24, 32, ['..X.....x.....x.', '....x.x....X..x.']);
  for (const b of [7, 11, 15, 19, 27, 31]) { const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 62) r += 12; S.raw.H1 = S.raw.H1.filter(e => e.s < b * 16 + 12 || e.s >= (b + 1) * 16); for (let j = 0; j < 8; j++) S.add('H1', b * 16 + 12 + j / 2, { s: 0, l: 0.5, ps: c.iv.slice(0, 3).map(x => r + x), v: 120 - j * 8, slur: false, port: 0, gate: 1, pan: j % 2 ? 70 : -70 }, { i: K.STAB }); }
  // H2: pings, five against the bar, sweeping across
  cellLine(S, 'H2', 12, 20, 'x..x.', ['9+', '5+', '3+', '8+', '7+'], { lo: 67, i: K.PING, v: 100, acc: 114, pan: k => 80 * Math.sin(k * 0.7) });
  cellLine(S, 'H2', 24, 32, 'x..x.', ['9+', '5+', '3+', '8+', '7+'], { lo: 67, i: K.PING, v: 106, acc: 120, pan: k => 80 * Math.sin(k * 0.7) });
  S.done(32, 4, [[0, 'Boot', 4], [4, 'Signal', 0], [12, 'Pings', 1], [20, 'Drop', 6], [24, 'Return', 5]]);
  return pceProject('Micro Signal', I, S.s);
}

/* ---------------- PCE 2. PHASE GARDEN — chiptronica, A dorian, swung 16ths ≈ 112 BPM ----------------
   Three wave channels play chord-tone cycles of 7, 5 and 3 sixteenths, each in a wave of its own and a place of its
   own; a pad whose wave morphs slowly from a sine to a saw and back (the driver now keeps its phase, so it is smooth);
   a round bass; a kick and snare kept simple; ticks and an open hat in fives. */
function phaseGarden() {
  const { I, K } = eset(pceDrumSet().concat([
    ['PLUCK', { kind: 'pcewave', name: 'Pluck', layers: [Ly({ vol: M([14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: PW.pluck, duty: M([0, 1, 2]) })] }],
    ['BELL', { kind: 'pcewave', name: 'Bell', layers: [Ly({ vol: M([13, 11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [PW.bell] })] }],
    ['GLASS', { kind: 'pcewave', name: 'Glass', layers: [Ly({ vol: M([10, 8, 6, 5, 4, 3, 2, 1, 0]), nw: [PW.sine] })] }],
    ['PAD', { kind: 'pcewave', name: 'Morph pad', layers: [Ly({ vol: M([3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 10]), nw: PW.brass, duty: M([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1], 0), pit: vib(30, 1) })] }],
    ['BASS', { kind: 'pcewave', name: 'Round bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13]), nw: [pw(norm(x => SIN(x) + 0.35 * SIN(2 * x) + 0.1 * SIN(3 * x)))] })] }],
  ]));
  const S = Song({ name: 'garden', title: 'Phase Garden', groove: [9, 7] });
  const D = { K: [K.KICK, 40, 108], k: [K.KICK, 40, 76], S: [K.SNARE, 76, 92], s: [K.SNARE, 76, 50],
    t: [K.TICK, 100, 68, -60], T: [K.TICK, 100, 96, 60], O: [K.OHAT, 92, 88, 30], c: [K.CLICK, 72, 92, -50] };
  const cyc = 'Am9 | Am9 | Fmaj7 | Fmaj7 | Dm9 | Dm9 | Em7 | Em7';
  S.chords(`Am9 | Am9 | Fmaj7 | Fmaj7 | ${cyc} | ${cyc} | Dm9 | Dm9 | Fmaj7 | Em7 | ${cyc} | Am9 | Am9 | Fmaj7 | Fmaj7`);
  let k1 = 0, k2 = 0, k3 = 0;
  k2 = cellLine(S, 'H2', 0, 36, 'x', ['3', '5', '7', '9', '3+'], { lo: 57, i: K.BELL, v: 86, acc: 108, pan: k => [-60, -20, 20, 60, 20, -20][k % 6] });
  k1 = cellLine(S, 'H1', 4, 20, 'x..x.x.', ['5', '9', '8'], { lo: 50, i: K.PLUCK, v: 100, acc: 116, pan: () => -35 });
  cellLine(S, 'H1', 24, 36, 'x..x.x.', ['5', '9', '8'], { lo: 50, i: K.PLUCK, v: 100, acc: 116, pan: () => -35, k0: k1 });
  k3 = cellLine(S, 'H3', 12, 20, 'x..', ['9+', '5+', '8+', '3+'], { lo: 64, i: K.GLASS, v: 80, acc: 92, pan: () => 55 });
  cellLine(S, 'H3', 24, 32, 'x.x..x', ['9+', '5+', '3+', '7+', '8+'], { lo: 64, i: K.GLASS, v: 84, acc: 96, pan: () => 55, k0: k3 });
  // the pad: the chord's third and seventh held two bars, an octave below the cycles (it takes the bass's place in the gap)
  for (let b = 20; b < 24; b++) { const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 57) r += 12; S.add('H4', b * 16, { s: 0, l: 16, ps: [r + (b % 2 ? c.iv[3] || 11 : c.iv[1])], v: 110, slur: false, port: 0, gate: 1, pan: 0 }, { i: K.PAD }); }
  const bA = 'R/3 . /3 R/2? . /2 O/1? R/1 . /2 F/2?', bB = 'R/4 . /2 R/2? . /4 f/2 N/2';
  for (let b = 2; b < 20; b++) S.line('H4', b, b % 2 ? bB : bA, { i: K.BASS, v: 116, soft: 92, lo: 33 });
  for (let b = 24; b < 34; b++) S.line('H4', b, b >= 32 ? 'R/16' : b % 2 ? bB : bA, { i: K.BASS, v: 116, soft: 92, lo: 33 });
  // H5: kick and snare, simple; H6: ticks in fives, an open hat
  for (let b = 4; b < 34; b++) { if (b >= 20 && b < 24) continue; S.drums('H5', b, b % 4 === 3 ? 'K.....k.S...k.Ss' : 'K.....k.S.......', D); }
  let k = 0; for (let b = 0; b < 36; b++) { let o = ''; const base = b >= 20 && b < 24 ? '................' : '......O.......O.'; for (let j = 0; j < 16; j++, k++) o += base[j] !== '.' ? base[j] : (b < 2 || b >= 34) && k % 5 ? '.' : 't.Tc.'[k % 5]; S.drums('H6', b, o, D); }
  // where the bass rests (the gap), the pad's morph is heard alone with the bell
  S.done(36, 4, [[0, 'Seed', 4], [4, 'Cycles', 0], [12, 'Glass', 1], [20, 'Morph', 6], [24, 'Garden', 5], [32, 'Dusk', 3]]);
  return pceProject('Phase Garden', I, S.s);
}

/* ---------------- PCE 3. VECTOR BLOOM — demoscene chiptune, E major, 180 BPM ----------------
   The tracker-scene way, fast and bright: major-seventh chords spun at 60 Hz on one channel, a pulse lead whose width
   sweeps (a PWM made of five waves) with a little octave blip at each accent, its echo three sixteenths later a few
   cents sharp on the other side, an octave-jumping bass, four-on-the-floor kicks with a noise snare, open hats on the
   off-beats; a break where the chords and the bass run alone under a 32nd sparkle; the theme again with a third above. */
function vectorBloom() {
  const PULSE = [0.5, 0.4, 0.3, 0.2, 0.125].map(d => pw(x => (x < d ? 1 : -1)));
  const { I, K } = eset(pceDrumSet().concat([
    ['LEAD', { kind: 'pcewave', name: 'PWM lead', layers: [
      Ly({ name: 'Lead', vol: M([13, 14, 14, 13, 13, 12, 12, 12, 11, 11, 11, 10], -1, 9), nw: PULSE, duty: M([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 3, 3, 2, 2, 1, 1], 0), pit: vib(14, 1) }),
      Ly({ from: 112, name: 'Blip', vol: M([15, 15, 14, 14, 13, 13, 12, 12, 12, 11, 11, 11], -1, 9), nw: PULSE, arp: M([12, 12, 0]), duty: M([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 3, 3, 2, 2, 1, 1], 0), pit: vib(14, 1) }),
    ] }],
    ['CHORD', { kind: 'pcewave', name: '60 Hz chord', layers: [Ly({ vol: M([12, 11, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5]), nw: [PULSE[1], PULSE[3]], duty: M([0, 0, 0, 1], 3), cspd: 1 })] }],
    ['BASS', { kind: 'pcewave', name: 'Octave bass', layers: [Ly({ vol: M([15, 15, 14, 13, 12, 11, 11, 10]), nw: [pw(norm(x => SAW(x) * 0.7 + (x < 0.5 ? 0.45 : -0.45))), pw(norm(x => SAW(x) * 0.5 + SIN(x) * 0.6))], duty: M([0, 0, 1]) })] }],
    ['SPARK', { kind: 'pcewave', name: 'Sparkle', layers: [Ly({ vol: M([11, 8, 6, 4, 2, 0]), nw: [PW.bell] })] }],
    ['CRASH', { kind: 'pcewave', name: 'Crash', layers: [Ly({ noi: true, vol: M([14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), arp: M([4, 2, 0]) })] }],
  ]));
  const S = Song({ name: 'bloom', title: 'Vector Bloom', t16: 5 });
  const D = { K: [K.KICK, 40, 116], k: [K.KICK, 40, 88], S: [K.SNARE, 76, 116], s: [K.SNARE, 76, 72],
    t: [K.TICK, 100, 64, -40], T: [K.TICK, 100, 90, 40], O: [K.OHAT, 92, 92, 25], C: [K.CRASH, 84, 120] };
  const A = 'Emaj7 | G#m7 | Amaj7 | B | Emaj7 | G#m7 | F#m7 | Bsus4 B';
  S.chords(`Emaj7 | G#m7 | Amaj7 | Bsus4 B | ${A} |
    C#m7 | G#m7 | Amaj7 | Emaj7 | C#m7 | G#m7 | Amaj7 | Bsus4 B |
    Amaj7 | B | G#m7 | C#m7 | ${A}`);
  // H3: the chords spun at 60 Hz, a pulse on every eighth and the push before the beat
  for (let b = 0; b < 32; b++) S.comp('H3', b, b < 20 || b >= 24 ? 'X-x-.x-xX-x-.x-x' : 'X---x---X---x-x-', { i: K.CHORD, v: 80, acc: 98, lo: 62, gate: 0.9 });
  // H4: the octave bass (the last bar of a phrase walks to the next root)
  const oct = 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1', walk = 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 F/1 O/1 N/2 -/1 N/1';
  for (let b = 2; b < 32; b++) S.line('H4', b, b % 4 === 3 ? walk : oct, { i: K.BASS, v: 106, soft: 86, lo: 28 });
  // H5: the kick on every beat, the snare on two and four; H6: open hats on the off-beats, ticks between
  for (let b = 2; b < 32; b++) {
    const brk = b >= 20 && b < 24, fill = b === 11 || b === 19 || b === 31, roll = b === 23;
    S.drums('H5', b, roll ? 'K...S...SsSsSSSS' : brk ? 'K.......K.......' : fill ? 'K...S...K.K.SsSS' : b === 3 ? 'K...S...K...SSSS' : 'K...S...K..kS...', D);
    S.drums('H6', b, [4, 12, 24].includes(b) ? 'C.tTO.tTt.O.tTO.' : brk ? 't.T.t.T.t.T.tTtT' : 't.O.t.OTt.O.t.OT', D);
  }
  // H1: the theme (and its echo on H2, three sixteenths later, sharp and on the right)
  const TA = ['b5/2 e6/2 g#6/3! f#6/1 g#6/2 b6/4 g#6/2', 'f#6/3! d#6/1 b5/2 d#6/2 f#6/6 g#6/2', 'e6/2 c#6/2 e6/2 a6/3! g#6/1 e6/4 c#6/2', 'd#6/3! f#6/3 b6/4 a6/2 f#6/2 d#6/2',
    'b5/2 e6/2 g#6/3! f#6/1 g#6/2 b6/2 d#7/4', 'c#7/2! b6/2 g#6/2 f#6/2 d#6/4 f#6/4', 'e6/3! f#6/3 a6/4 g#6/2 a6/2 c#7/2', 'b6/6! e6/2 d#6/8'];
  const TB = ['g#6/3! g#6/3 b6/2 c#7/3 b6/1 g#6/2 e6/2', 'd#6/3! f#6/3 g#6/2 b6/6 a#6/1 b6/1', 'c#7/3! b6/3 a6/2 e6/4 g#6/4', 'b6/2! g#6/2 e6/2 d#6/2 e6/8',
    'g#6/3! g#6/3 b6/2 c#7/3 e7/3 c#7/2', 'd#7/6! b6/2 f#6/4 g#6/4', 'e7/3! c#7/3 a6/2 c#7/2 e7/2 g#7/4', 'f#7/4! e7/4 d#7/8!'];
  const LO = { i: K.LEAD, v: 100, acc: 122, pan: -30 };
  S.bars('H1', 4, TA, LO); S.bars('H1', 12, TB, LO); S.bars('H1', 24, TA, LO);
  S.echo('H1', 'H2', 4, 20, 3, { vs: 0.5, pan: 70, fx: { fine: 2 }, spill: 3 });
  // the break: a 32nd sparkle walking up the chords on H2, the lead answering in long notes
  cellLine(S, 'H2', 20, 24, 'y.x.y.x.', ['R+', '3+', '5+', '7+', '8+', '7+', '5+', '3+'], { lo: 64, i: K.SPARK, v: 84, acc: 104, pan: k => 70 * Math.sin(k * 0.5) });
  S.bars('H1', 20, ['e6/8 c#6/8', 'd#6/8 f#6/8', 'g#6/8 d#6/8', 'g#6/4 b6/4 c#7/4 e7/4!'], { i: K.LEAD, v: 88, acc: 120, pan: -30 });
  // the last time round: a third above on H2, detuned, wide
  S.harm('H1', 'H2', 24, 32, [4, 6, 8, 9, 11, 1, 3], 2, { vs: 0.66, pan: 65 });
  for (const e of S.raw.H2) if (e.s >= 24 * 16) e.fx = { fine: 2 };
  S.done(32, 4, [[0, 'Boot', 4], [4, 'Rush', 0], [12, 'Lift', 1], [20, 'Break', 6], [24, 'Bloom', 5]], { H1: -30, H2: 60, H3: 0, H4: 0, H5: 0, H6: 0 });
  return pceProject('Vector Bloom', I, S.s);
}

/* ---------------- the MSX's sounds ----------------
   Three songs, three set-ups of the machine: the SCC cartridge alone (a shooter: the wave lead whose waves open like a
   filter, its chorus double, 60 Hz chords, a slap bass on CH4 with its octave ghost on CH5 — the two share one wave
   memory, as on the chip — and the PSG's drums, square echo and buzz), the FM cartridge alone (city pop: the OPLL's
   synth lead, piano chords spread over three voices, strings, synth bass and the rhythm section, the PSG's sparkle,
   echo and shaker) and both (an RPG battle on fifteen channels). */
const sw = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * f(i / 32)))));
const SQ = x => (x < 0.5 ? 1 : -1);
const SW = {
  brass: [0, 0.35, 0.65, 0.9].map(k => sw(norm(blend(SIN, SAW, k)))),                       // the filter opens
  slap: [sw(norm(x => 0.55 * SAW(x) + 0.6 * SQ(x))), sw(norm(x => SIN(x) + 0.45 * SIN(2 * x) + 0.25 * SIN(3 * x))), sw(norm(x => SIN(x) + 0.15 * SIN(2 * x)))],
  pluck: [sw(x => (x < 0.25 ? 1 : -1)), sw(x => (x < 0.375 ? 0.85 : -0.85)), sw(norm(x => SIN(x) + 0.3 * SIN(3 * x)))],
  string: sw(norm(x => SAW(x) * 0.8 + 0.3 * SIN(x))),
  bell: sw(norm(x => SIN(x) + 0.5 * SIN(4 * x) + 0.25 * SIN(7 * x))),
};
function msxKit(extra) {
  const C = CS.COLORS, I = [], K = {};
  const add = (key, o) => { I.push(o); K[key] = I.length - 1; };
  for (const [key, o] of extra) add(key, o);
  return { I, K, add };
}
const SCC_LEAD = () => ({ kind: 'sccwave', name: 'Lead', color: CS.COLORS[0], layers: [
  Ly({ name: 'Soft', vol: M([10, 12, 12, 12, 11, 11, 10, 7, 4, 2, 0], -1, 7), nw: SW.brass, duty: M([0, 1, 2, 2, 1]), pit: vib(16) }),
  Ly({ from: 64, name: 'Brass', vol: M([12, 14, 15, 15, 14, 14, 13, 10, 7, 4, 2, 0], -1, 7), nw: SW.brass, duty: M([0, 1, 2, 3, 3, 2]), pit: vib(14) }),
  Ly({ from: 112, name: 'Accent', vol: M([15, 15, 15, 15, 14, 14, 13, 10, 7, 4, 2, 0], -1, 7), nw: SW.brass, duty: M([3, 3, 2, 3, 3, 2]), pit: M([-16, 8, 4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], 14) }),
] });
const PSG_KIT = () => [
  ['PKICK', { kind: 'ay', name: 'PSG kick', color: CS.COLORS[1], layers: [Ly({ ay: 3, np: 20, vol: M([15, 15, 13, 11, 9, 7, 5, 3, 1, 0]), pit: M([48, -24, -24, -24, -24, -16]), duty: M([3, 3, 1]) })] }],
  ['PSNARE', { kind: 'ay', name: 'PSG snare', color: CS.COLORS[2], layers: [Ly({ ay: 3, np: 6, vol: M([15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -12, -12]), duty: M([3, 2]) })] }],
  ['PHAT', { kind: 'ay', name: 'PSG hat', color: CS.COLORS[3], layers: [Ly({ ay: 2, np: 1, vol: M([11, 7, 4, 2, 0]) })] }],
  ['POHAT', { kind: 'ay', name: 'PSG open hat', color: CS.COLORS[10], layers: [Ly({ ay: 2, np: 1, vol: M([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
];
// PSG drums on one channel (the PSG has one noise): [instrument, pitch, velocity]
const psgDrums = K => ({ K: [K.PKICK, 36, 120], k: [K.PKICK, 36, 90], S: [K.PSNARE, 60, 118], s: [K.PSNARE, 60, 72], h: [K.PHAT, 60, 80], H: [K.PHAT, 60, 112], O: [K.POHAT, 60, 104] });
// the OPLL's drums: a character → the rows struck together (0 HH · 1 CYM · 2 TOM · 3 SD · 4 BD) and the velocity
const RHY = {
  K: [[4], 120], k: [[4], 92], S: [[3], 118], s: [[3], 70], h: [[0], 78], H: [[0], 110], c: [[1], 96], C: [[1, 4], 124],
  X: [[0, 4], 112], Y: [[0, 3], 116], T: [[2], 118], t: [[2], 96], R: [[3], 88],
};
function rhythm(S, id, bar, grid, i) {
  const g = grid.replace(/\s+/g, ''); if (g.length % S.s.bar) S.long.push(id + ' rhythm bar ' + (bar + 1));
  for (let k = 0; k < g.length; k++) { const d = RHY[g[k]]; if (d) S.add(id, bar * S.s.bar + k, { s: 0, l: 1, ps: d[0], v: d[1], slur: false, port: 0, gate: 1 }, { i }); }
}
// a chord's tones spread over several channels (FM chords: one voice a channel, no arpeggio): X accent, x hit, - held
function spread(S, ids, bar, grid, o) {
  const g = grid.replace(/\s+/g, ''), half = S.s.bar / 2;
  for (let k = 0; k < g.length; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < g.length && g[k + l] === '-') l++;
    const c = chordOf(S.chordAt(bar + Math.floor(k / S.s.bar), (k % S.s.bar) >= half)); let r = c.pc; while (r < (o.lo || 57)) r += 12;
    const tones = c.iv.length > 3 && !o.root ? c.iv.slice(1) : c.iv;   // a seventh chord: its 3rd, 5th and 7th (the bass has the root)
    ids.forEach((id, j) => { const iv = tones[j % tones.length] + 12 * Math.floor(j / tones.length); S.add(id, bar * S.s.bar + k, { s: 0, l, ps: [r + iv], v: g[k] === 'X' ? (o.acc || 116) : (o.v || 92), slur: false, port: 0, gate: o.gate || 1 }, o); });
  }
}
// a held voice on a chord tone (0 root · 1 third · 2 fifth · 3 seventh) near `lo`, a note a chord (half bars when two)
function guide(S, id, bar, deg, o) {
  const two = (S.ch[bar] || []).length > 1;
  for (let h = 0; h < (two ? 2 : 1); h++) {
    const c = chordOf(S.chordAt(bar, h === 1)); let p = c.pc + c.iv[Math.min(deg, c.iv.length - 1)]; while (p < (o.lo || 60)) p += 12;
    S.add(id, bar * S.s.bar + h * S.s.bar / 2, { s: 0, l: two ? S.s.bar / 2 : S.s.bar, ps: [p], v: o.v || 90, slur: false, port: 0, gate: 1 }, o);
  }
}
// 16th arpeggios of the bar's chord, up and down (the PSG's sparkle)
function sparkle(S, id, bar, o) {
  const half = S.s.bar / 2, seq = o.seq || [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3];
  for (let j = 0; j < 16; j++) {
    const c = chordOf(S.chordAt(bar, j >= half)); let r = c.pc; while (r < (o.lo || 72)) r += 12;
    const n = [r, r + c.iv[1], r + c.iv[2], r + 12];
    S.add(id, bar * S.s.bar + j, { s: 0, l: 1, ps: [n[seq[j]]], v: j % 4 ? (o.soft || 70) : (o.v || 92), slur: false, port: 0, gate: o.gate || 1 }, o);
  }
}
function msxProject(title, insts, song, chips) {
  return { v: 1, av: 2, hw: 'msx', title, author: 'BIT8YTE', copyright: '', chips, insts, samples: [], songs: [song] };
}

/* ---------------- MSX 1. STARLIGHT SORTIE — the SCC cartridge, a shooter, D minor, 180 BPM ---------------- */
function starlightSortie() {
  const { I, K } = msxKit([['LEAD', SCC_LEAD()],
    ['ARP', { kind: 'sccwave', name: 'Chord', color: CS.COLORS[4], layers: [
      Ly({ name: 'Pad', vol: M([9, 11, 12, 12, 12, 11, 11, 8, 5, 3, 1, 0], -1, 7), nw: SW.pluck, duty: M([0, 1, 2], -1), cspd: 1 }),
      Ly({ from: 100, name: 'Stab', vol: M([15, 14, 12, 11, 10, 9, 8, 6, 4, 2, 0]), nw: SW.pluck, duty: M([0, 0, 1, 2]), cspd: 1 })] }],
    ['BASS', { kind: 'sccwave', name: 'Slap bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 14, 14, 13, 13, 12], -1, -1), nw: SW.slap, duty: M([0, 0, 1, 1, 1, 2]), arp: M([12, 0]) })] }],
    ['STR', { kind: 'sccwave', name: 'Strings', color: CS.COLORS[6], layers: [Ly({ vol: M([4, 6, 8, 9, 10, 11, 11, 12, 12, 12, 9, 6, 3, 1, 0], -1, 10), nw: [SW.string], pit: vib(20) })] }],
    ...PSG_KIT(),
    ['ECHO', { kind: 'ay', name: 'Square echo', color: CS.COLORS[7], layers: [Ly({ ay: 1, vol: M([13, 13, 12, 12, 11, 11, 10, 10, 9, 8, 6, 4, 0]), pit: vib(12), curve: 0.4 })] }],
    ['BUZZ', { kind: 'ay', name: 'Buzz', color: CS.COLORS[8], layers: [Ly({ ay: 4, env: 8, envX: 0, vol: M([15]) })] }],
  ]);
  const S = Song({ name: 'sortie', title: 'Starlight Sortie', t16: 5 }), D = psgDrums(K);
  S.chords(`Dm | Bb | C | A7 |
    Dm | Bb | C | Dm | Gm | Bb | A | A7 |
    Bb | C | Am | Dm | Gm | C | F | A7 |
    Dm | C | Bb | A | Dm | C | Bb A | Dm`);
  // intro: the chords roll in, the bass and the buzz climb, the lead rises
  for (let b = 0; b < 4; b++) S.comp('K3', b, 'x-x-x-x-x-x-x-x-', { i: K.ARP, v: 66 + b * 10, lo: 62 });
  S.line('K4', 0, 'R/4 R/4 R/4 R/4 R/2 R/2 R/2 R/2 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1', { i: K.BASS, v: 96 });
  S.line('K4', 2, 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 N/1 N/1 N/1 N/1 -/1 -/1 -/1 -/1', { i: K.BASS, v: 100 });
  S.line('K5', 2, '. /2 O/2 . /2 O/2 . /2 O/2 . /2 O/2 . /2 O/2 . /2 O/2 . /2 O/2 O/1 O/1 O/1 O/1', { i: K.BASS, v: 72 });
  S.line('A3', 0, 'R/16 R/16 R/8 R/8 N/16', { i: K.BUZZ, v: 100, lo: 38 });
  S.bars('K1', 2, ['c6/4 e6/4 g6/4 c7/4', 'c#7/8 a6/4 e6/4'], { i: K.LEAD, v: 100 });
  S.echo('K1', 'K2', 2, 4, 0, { vs: 0.72, fx: { fine: 3 } });
  ['K...............', 'K.......K.......', 'K...h...K...h.h.', 'K.h.S.h.K.SsS.SS'].forEach((g, b) => S.drums('A1', b, g, D));
  S.put('A2', 0, '. /16', {});
  for (let b = 0; b < 4; b++) guide(S, 'A2', b, 1, { i: K.ECHO, v: 70, lo: 64 });
  // A: the theme, doubled a few cents sharp (the SCC's chorus); the square echoes it an octave up, 3 16ths late
  const A = ['d5/2 f5/2 a5/2 d6/6 c6/2 a5/2', 'bb5/6 a5/2 f5/4 d5/4', 'e5/4 g5/4 c6/6 bb5/2', 'a5/12 f5/2 e5/2',
    'g5/2 bb5/2 d6/2 g6/6 f6/2 d6/2', 'f6/6 d6/2 bb5/4 f5/4', 'e6/4 c#6/4 a5/4 e5/4', 'c#6/8 e6/4 g6/4'];
  S.bars('K1', 4, A, { i: K.LEAD, v: 104, acc: 118 });
  S.echo('K1', 'K2', 4, 12, 0, { vs: 0.72, fx: { fine: 3 } });
  S.echo('K1', 'A2', 4, 12, 3, { vs: 0.6, tr: 12, i: K.ECHO });
  // B: the strings take the chords, the lead climbs with its third underneath
  const B = ['d6/6 c6/2 bb5/4 f5/4', 'e6/6 d6/2 c6/4 g5/4', 'c6/4 e6/4 a6/6 g6/2', 'f6/12 e6/2 d6/2',
    'd6/4 g6/4 bb6/6 a6/2', 'g6/6 f6/2 e6/4 c6/4', 'a6/4 f6/4 c6/4 a5/4', 'c#6/4 e6/4 g6/4 a6/4!'];
  S.bars('K1', 12, B, { i: K.LEAD, v: 100, acc: 120 });
  S.harm('K1', 'K2', 12, 20, [2, 4, 5, 7, 9, 10, 0], -2, { vs: 0.72, chrom: -4 });
  for (let b = 12; b < 20; b++) guide(S, 'A2', b, 2, { i: K.ECHO, v: 64, lo: 69 });
  // C: the chorus — 60 Hz chords pushing the off-beats, the buzz under the bass at the turns
  const Cc = ['a6/6 g6/2 f6/4 d6/4', 'e6/6 f6/2 g6/4 e6/4', 'f6/6 d6/2 bb5/4 d6/4', 'c#6/8 a5/4 e6/4',
    'd6/2 f6/2 a6/2 d7/6 c7/2 a6/2', 'g6/6 e6/2 c6/4 g6/4', 'f6/4 d6/4 e6/4 c#6/4', 'd6/16!'];
  S.bars('K1', 20, Cc, { i: K.LEAD, v: 112, acc: 124 });
  S.echo('K1', 'K2', 20, 28, 0, { vs: 0.74, fx: { fine: 3 } });
  S.echo('K1', 'A2', 20, 28, 3, { vs: 0.55, tr: 12, i: K.ECHO });
  for (let b = 4; b < 28; b++) {
    const sec = b < 12 ? 0 : b < 20 ? 1 : 2, turn = b % 4 === 3;
    if (sec === 1) S.comp('K3', b, 'x---------------', { i: K.STR, v: 108, lo: 57 });
    else S.comp('K3', b, sec === 2 ? 'x-----x-----x---' : '..X-..x-..X-..x-', { i: K.ARP, acc: 112, v: 94, lo: 60 });
    S.line('K4', b, turn ? 'R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 F/1 F/1 O/1 F/1 N/1 N/1 +/1 N/1' : 'R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 B/1 B/1 O/1 B/1', { i: K.BASS, v: 92, soft: 72 });
    S.line('K5', b, '. /2 O/1 . /3 O/1 . /3 O/1 . /3 O/1 . /1', { i: K.BASS, v: 66 });
    if (turn) S.line('A3', b, '. /8 R/4 N/4', { i: K.BUZZ, v: 100, lo: 38 });
    S.drums('A1', b, b === 27 ? 'K.K.S.K.SsSsSSSS' : turn ? 'K..KS..KK.K.SsSS' : sec === 2 ? 'K.hKS.h.K.hKS.hh' : 'K.h.S.hKK.h.S.h.', D);
  }
  S.done(28, 4, [[0, 'Launch', 3], [4, 'Stage 1', 0], [12, 'Nebula', 5], [20, 'Boost', 1]]);
  return msxProject('Starlight Sortie', I, S.s, { SCC: true, OPLL: false });
}

/* ---------------- MSX 2. HARBOR LIGHTS — the FM cartridge, city pop, F major, swung ≈ 120 BPM ---------------- */
function harborLights() {
  const { I, K } = msxKit([
    ['LEAD', { kind: 'fm', name: 'Lead', color: CS.COLORS[0], layers: [Ly({ patch: 10, sus: true, vol: M([14, 15], -1, -1), pit: vib(18), curve: 0.4 }), Ly({ from: 112, name: 'Accent', patch: 10, sus: true, vol: M([15]), pit: M([-12, 4, 4, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], 18) })] }],
    ['BASS', { kind: 'fm', name: 'Synth bass', color: CS.COLORS[5], layers: [Ly({ patch: 13, vol: M([15]) })] }],
    ['EP', { kind: 'fm', name: 'Piano', color: CS.COLORS[11], layers: [Ly({ patch: 3, vol: M([11]), curve: 0.6 }), Ly({ from: 110, name: 'Stab', patch: 3, vol: M([13]), curve: 0.6 })] }],
    ['STR', { kind: 'fm', name: 'Strings', color: CS.COLORS[6], layers: [Ly({ patch: 1, sus: true, vol: M([8, 10, 12, 13, 14, 14, 15]), pit: vib(24), curve: 0.5 })] }],
    ['KIT', { kind: 'opllr', name: 'Kit', color: CS.COLORS[1], layers: [Ly({ vol: M([13]) })] }],
    ['SPARK', { kind: 'ay', name: 'Sparkle', color: CS.COLORS[4], layers: [Ly({ ay: 1, vol: M([12, 11, 10, 9, 8, 7, 6, 5]), curve: 0.4 })] }],
    ['ECHO', { kind: 'ay', name: 'Square echo', color: CS.COLORS[7], layers: [Ly({ ay: 1, vol: M([13, 13, 13, 12, 12, 12, 11, 11, 10, 9, 8, 6, 4, 0]), pit: vib(14), curve: 0.4 })] }],
    ['SHAKE', { kind: 'ay', name: 'Shaker', color: CS.COLORS[3], layers: [Ly({ ay: 2, np: 0, vol: M([11, 9, 7, 0]), curve: 0.4 }), Ly({ from: 100, name: 'Accent', ay: 2, np: 0, vol: M([13, 11, 9, 7, 0]), curve: 0.4 })] }],
  ]);
  const S = Song({ name: 'harbor', title: 'Harbor Lights', groove: [8, 7] });
  S.chords(`Bbmaj7 | Am7 | Gm7 | C7 |
    Fmaj7 | Em7 A7 | Dm7 | Cm7 F7 | Bbmaj7 | Am7 | Gm7 | C7 |
    Bbmaj7 | C | Am7 | Dm7 | Gm7 | C7 | Fmaj7 | A7`);
  const A = ['a5/6 g5/2 a5/4 c6/4', 'b5/6 a5/2 c#6/4 e6/4', 'd6/12 c6/2 a5/2', 'g5/4 bb5/4 a5/4 c6/4',
    'd6/6 c6/2 bb5/4 f5/4', 'e6/6 d6/2 c6/4 a5/4', 'f6/4 d6/4 bb5/6 a5/2', 'g5/8 bb5/4 e6/4'];
  const B = ['f6/6 d6/2 a6/4 f6/4', 'g6/6 e6/2 c6/4 g6/4', 'e6/4 g6/4 c7/6 a6/2', 'a6/12 f6/2 d6/2',
    'bb6/6 a6/2 g6/4 d6/4', 'e6/4 g6/4 bb6/4 c7/4', 'a6/8 c7/4 e7/4!', 'c#7/8 a6/4 e6/4'];
  S.bars('L1', 3, ['. /8 c6/2 d6/2 e6/2 g6/2'], { i: K.LEAD, v: 96 });
  S.bars('L1', 4, A, { i: K.LEAD, v: 100, acc: 118 });
  S.bars('L1', 12, B, { i: K.LEAD, v: 104, acc: 120 });
  S.echo('L1', 'A2', 4, 20, 3, { vs: 0.6, tr: 12, i: K.ECHO });
  S.put('A2', 0, '. /16', {});
  for (let b = 0; b < 3; b++) guide(S, 'A2', b, 1, { i: K.ECHO, v: 64, lo: 69 });
  for (let b = 0; b < 20; b++) {
    const sec = b < 4 ? 0 : b < 12 ? 1 : 2, turn = b % 4 === 3;
    // the piano's chords over three voices, pushed; the bass with ghost notes; the strings hold a third
    spread(S, ['L3', 'L4', 'L5'], b, sec === 0 ? 'x---------------' : b % 2 ? '..x-..X-...x-.x-' : 'X--x---x..x-..x-', { i: K.EP, v: 86, acc: 112, lo: 60 });
    S.line('L2', b, sec === 0 ? 'R/6 R/2 O/4 R/4' : turn ? 'R/2 . /1 O/1 R/2 F/2 O/1 R/1 B/2 N/2 +/2' : 'R/3 R/1 O/2 R/2 F/3 R/1 O/2 F/2', { i: K.BASS, v: 104, lo: 29 });
    guide(S, 'L6', b, sec === 2 ? 3 : 1, { i: K.STR, v: 100, lo: 64 });
    sparkle(S, 'A1', b, { i: K.SPARK, v: sec ? 84 : 72, soft: 60, lo: 76 });
    S.drums('A3', b, 'h.h.H.h.h.h.H.hh', { h: [K.SHAKE, 60, 80], H: [K.SHAKE, 60, 112] });
    rhythm(S, 'LR', b, sec === 0 ? (b === 3 ? 'K.......S.R.SSTT' : 'K.....h.K.h.....') : b === 4 || b === 12 ? 'C.h.Y.h.X.h.Y.hc' : turn ? 'X.h.Y.hKX.h.YSTt' : 'X.h.Y.hkX.hKY.h.', K.KIT);
  }
  S.done(20, 4, [[0, 'Dusk', 4], [4, 'Promenade', 0], [12, 'Lights', 1]]);
  return msxProject('Harbor Lights', I, S.s, { SCC: false, OPLL: 'r' });
}

/* ---------------- MSX 3. CRYSTAL KNIGHT — everything at once (PSG, SCC, FM and its drums), an RPG battle, A minor, 150 BPM ---------------- */
function crystalKnight() {
  const { I, K } = msxKit([['LEAD', SCC_LEAD()],
    ['ARP', { kind: 'sccwave', name: 'Chord', color: CS.COLORS[4], layers: [Ly({ vol: M([12, 11, 10, 10, 9, 9, 9, 8, 6, 4, 2, 0], -1, 8), nw: SW.pluck, duty: M([0, 1, 2]), cspd: 1 })] }],
    ['BASS', { kind: 'sccwave', name: 'Pick bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 14, 13, 13, 12], -1, -1), nw: [SW.brass[3], SW.string], duty: M([0, 1]) })] }],
    ['BRASS', { kind: 'fm', name: 'Brass', color: CS.COLORS[7], layers: [Ly({ patch: 7, sus: true, vol: M([11]) }), Ly({ from: 110, name: 'Stab', patch: 7, vol: M([13]) })] }],
    ['STR', { kind: 'fm', name: 'Strings', color: CS.COLORS[6], layers: [Ly({ patch: 1, sus: true, vol: M([9, 11, 13, 14, 15]), pit: vib(24), curve: 0.5 })] }],
    ['HORN', { kind: 'fm', name: 'Horn', color: CS.COLORS[9], layers: [Ly({ patch: 9, sus: true, vol: M([15]), pit: vib(20), curve: 0.5 })] }],
    ['FBASS', { kind: 'fm', name: 'Wood bass', color: CS.COLORS[8], layers: [Ly({ patch: 14, vol: M([14]) })] }],
    ['KIT', { kind: 'opllr', name: 'Kit', color: CS.COLORS[1], layers: [Ly({ vol: M([15]) })] }],
    ['SPARK', { kind: 'ay', name: 'Sparkle', color: CS.COLORS[3], layers: [Ly({ ay: 1, vol: M([12, 11, 10, 9, 8, 7, 6]), curve: 0.4 })] }],
    ['ECHO', { kind: 'ay', name: 'Square echo', color: CS.COLORS[10], layers: [Ly({ ay: 1, vol: M([13, 13, 12, 12, 11, 11, 10, 10, 9, 8, 6, 4, 0]), pit: vib(12), curve: 0.4 })] }],
    ['SHAKE', { kind: 'ay', name: 'Shaker', color: CS.COLORS[2], layers: [Ly({ ay: 2, np: 1, vol: M([11, 9, 7, 0]), curve: 0.4 })] }],
  ]);
  const S = Song({ name: 'knight', title: 'Crystal Knight', t16: 6 });
  S.chords(`Am | F | G | E |
    Am | G | F | E | Am | G | F G | Am |
    Dm | G | C | Am | Dm | E | F | E7 |
    F | G | Em | Am | F | G | E | E7`);
  S.bars('K1', 2, ['g5/4 b5/4 d6/4 g6/4', 'g#6/8 e6/4 b5/4'], { i: K.LEAD, v: 104 });
  const A = ['e5/2 a5/2 c6/2 e6/6 d6/2 c6/2', 'd6/6 b5/2 g5/4 b5/4', 'c6/6 a5/2 f5/4 a5/4', 'b5/8 g#5/4 e5/4',
    'a5/2 c6/2 e6/2 a6/6 g6/2 e6/2', 'g6/6 f6/2 d6/4 b5/4', 'a6/4 f6/4 g6/4 b6/4', 'a6/12 . /4'];
  const B = ['f6/6 e6/2 d6/4 a5/4', 'b5/6 c6/2 d6/4 g6/4', 'e6/6 d6/2 c6/4 g5/4', 'a5/8 c6/4 e6/4',
    'd6/4 f6/4 a6/6 g6/2', 'g#6/6 f6/2 e6/4 b5/4', 'c7/6 a6/2 f6/4 a6/4', 'g#6/4 b6/4 d7/4 e7/4!'];
  const Cc = ['a6/6 g6/2 a6/4 c7/4', 'b6/6 a6/2 g6/4 d7/4', 'b6/4 g6/4 e6/6 f#6/2', 'e6/12 c6/2 d6/2',
    'f6/6 e6/2 f6/4 a6/4', 'g6/6 f6/2 g6/4 b6/4', 'g#6/4 b6/4 e7/4 d7/2 b6/2', 'e7/16!'];
  S.bars('K1', 4, A, { i: K.LEAD, v: 104, acc: 118 }); S.bars('K1', 12, B, { i: K.LEAD, v: 104, acc: 120 }); S.bars('K1', 20, Cc, { i: K.LEAD, v: 112, acc: 124 });
  S.echo('K1', 'K2', 2, 12, 0, { vs: 0.72, fx: { fine: 3 } });
  S.harm('K1', 'K2', 12, 20, [9, 11, 0, 2, 4, 5, 7], -2, { vs: 0.7, chrom: -4 });
  S.echo('K1', 'K2', 20, 28, 0, { vs: 0.74, fx: { fine: 3 } });
  S.echo('K1', 'A2', 4, 28, 3, { vs: 0.55, tr: 12, i: K.ECHO });
  // the horn answers a sixth below in the chorus, a third below in the march
  S.harm('K1', 'L5', 12, 20, [9, 11, 0, 2, 4, 5, 7], -2, { vs: 0.8, i: K.HORN, chrom: -4 });
  S.harm('K1', 'L5', 20, 28, [9, 11, 0, 2, 4, 5, 7], -5, { vs: 0.8, i: K.HORN, chrom: -8 });
  for (let b = 0; b < 4; b++) guide(S, 'L5', b, 0, { i: K.HORN, v: 90, lo: 57 });
  for (let b = 4; b < 12; b++) guide(S, 'L5', b, 2, { i: K.HORN, v: 84, lo: 60 });
  S.put('A2', 0, '. /16', {});
  for (let b = 0; b < 4; b++) guide(S, 'A2', b, 2, { i: K.ECHO, v: 66, lo: 72 });
  for (let b = 0; b < 28; b++) {
    const sec = b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : 3, turn = b % 4 === 3, last = b === 11 || b === 19 || b === 27;
    // the brass stabs over three FM voices; the strings hold; the SCC rolls 60 Hz chords
    spread(S, ['L1', 'L2', 'L3'], b, sec === 0 ? 'X-----X-----X---' : sec === 2 ? 'X--.X--.X-.X--.-' : 'X---------x-x---', { i: K.BRASS, v: 92, acc: 114, lo: 57, root: true });
    guide(S, 'L4', b, sec === 3 ? 2 : 1, { i: K.STR, v: 100, lo: 64 });
    S.comp('K3', b, sec === 1 ? '..x-..x-..x-..x-' : 'x-x-x-x-x-x-x-x-', { i: K.ARP, v: sec === 0 ? 70 + b * 8 : 84, lo: 64 });
    const bl = sec === 2 ? 'R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 O/1 R/1 F/1 N/1' : turn ? 'R/2 R/1 R/1 O/2 R/1 R/1 F/2 R/1 R/1 N/1 N/1 -/1 N/1' : 'R/2 R/1 R/1 O/2 R/1 R/1 F/2 R/1 R/1 O/2 B/2';
    S.line('K4', b, bl, { i: K.BASS, v: 94, lo: 33 });
    S.line('K5', b, '. /2 O/1 . /3 O/1 . /3 O/1 . /3 O/1 . /1', { i: K.BASS, v: 64, lo: 33 });
    S.line('L6', b, sec === 0 ? 'R/16' : 'R/4 R/4 R/4 R/4', { i: K.FBASS, v: 96, lo: 33 });
    sparkle(S, 'A1', b, { i: K.SPARK, v: 80, soft: 58, lo: 81 });
    S.drums('A3', b, sec === 2 ? 'h.h.h.h.h.h.h.h.' : 'hhhhhhhhhhhhhhhh', { h: [K.SHAKE, 60, 76] });
    rhythm(S, 'LR', b, sec === 0 ? (b === 3 ? 'K.K.S.K.SSSSTTtt' : 'C.....h.K.h.....') : last ? 'X.X.Y.X.SRSRTTtt' : (b % 8 === 4) ? 'C.h.Y.hkX.hkY.h.' : sec === 2 ? 'X.hKY.hKX.hKYKhK' : 'X.hkY.hkX.hkY.hK', K.KIT);
  }
  S.done(28, 4, [[0, 'Encounter', 2], [4, 'Crystal', 0], [12, 'March', 5], [20, 'Resolve', 1]]);
  return msxProject('Crystal Knight', I, S.s, { SCC: true, OPLL: 'r' });
}

/* ---------------- FC: IRON ZEPPELIN's stage 4 (BITBOX), the first visit's song too (js/core/demo-zep.js) ---------------- */
CS.demoFC = function () {
  const Z = CS.DEMO_ZEP, p = CS.newProject('fc'), s = Z.song;
  p.title = Z.title; p.chips = Object.assign({}, Z.chips); p.insts = JSON.parse(JSON.stringify(Z.insts)); p.samples = JSON.parse(JSON.stringify(Z.samples));
  const tracks = {};
  for (const id in s.tracks) tracks[id] = { notes: s.tracks[id].map(a => { const n = { t: a[0], d: a[1], p: a[2], v: a[3], i: a[4] }; if (a[5]) n.fx = Object.assign({}, a[5]); return n; }) };
  p.songs = [{ name: s.name, t16: s.t16, bar: s.bar, len: s.len, loop: s.loop, tracks }];
  return p;
};

CS.DEMOS = {
  fc: [{ id: 'zeppelin4', title: 'IRON ZEPPELIN — Stage 4', genre: 'stage', key: '', chip: 'VRC6', make: () => CS.demoFC() }],
  gb: [
    { id: 'spiral', title: 'Quiet Spiral', genre: 'chiptronica', key: 'Dm', make: quietSpiral },
    { id: 'prism', title: 'Prism Breaks', genre: 'breakbeat', key: 'Fm', make: prismBreaks },
    { id: 'lattice', title: 'Acid Lattice', genre: 'idm', key: 'Fm', make: acidLattice },
    { id: 'skyline', title: 'Neon Skyline', genre: 'citypop', key: 'F#m', make: neonSkyline },
  ],
  pce: [
    { id: 'micro', title: 'Micro Signal', genre: 'glitch', key: 'Gm', make: microSignal },
    { id: 'garden', title: 'Phase Garden', genre: 'chiptronica', key: 'Am', make: phaseGarden },
    { id: 'bloom', title: 'Vector Bloom', genre: 'demoscene', key: 'E', make: vectorBloom },
  ],
  msx: [
    { id: 'sortie', title: 'Starlight Sortie', genre: 'shmup', key: 'Dm', make: starlightSortie },
    { id: 'harbor', title: 'Harbor Lights', genre: 'citypop', key: 'F', make: harborLights },
    { id: 'knight', title: 'Crystal Knight', genre: 'battle', key: 'Am', make: crystalKnight },
  ],
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
