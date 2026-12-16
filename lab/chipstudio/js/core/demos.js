/* BIT8YTE — the demo songs, per hardware (CS.DEMOS[hw] = [{ id, title, genre, make() → project }]).
   The GB set is written the way the handheld's best composers do it: a lead with a delayed vibrato and a duty that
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

/* ---------------- 1. PIXEL OVERDRIVE — action stage, E minor, 150 BPM ---------------- */
function pixelOverdrive() {
  const { I, K } = kit([
    ['BASS', { kind: 'gbwave', name: 'Ramp bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15]), arp: M([12, 0]), nw: [W.saw] })] }],
    ['WLEAD', { kind: 'gbwave', name: 'Wave lead', color: CS.COLORS[6], layers: [Ly({ vol: M([15]), nw: [W.bright, W.mellow], duty: M([0, 0, 0, 0, 1]), pit: vib(18) })] }],
  ]);
  const S = Song({ name: 'overdrive', title: 'Pixel Overdrive', t16: 6 }), D = drumKit(K);
  S.chords(`Em | Em | C | D |
    Em | C | D | Bm | Em | C | Am | B |
    C | D | Em | Em | C | D | B7 | B |
    C | D | Bm | Em | Am | D | B | B |
    Am | Em | C | D | Am | Em | C | B`);
  // intro: the drums wake, the chord pad, the bass, a rising pluck
  S.comp('G2', 0, 'X---------------X---------------X---------------X-------X-------', { i: K.ARP, v: 80, acc: 92, lo: 55 });
  S.line('GW', 0, 'R/2? . /2 R/2? . /2 R/2? . /2 R/2? O/2? R/2 . /2 R/2 . /2 R/2 . /2 R/2 O/2', { i: K.BASS, v: 100 });
  S.line('GW', 2, 'R/2 O/2 R/2 O/2 R/2 O/2 R/1 R/1 O/2 R/2 O/2 R/2 O/2 R/2 O/2 N/1 N/1 +/2', { i: K.BASS, v: 112 });
  S.bars('G1', 2, ["c5/1 e5/1 g5/1 c6/1 e5/1 g5/1 c6/1 e6/1 g5/1 c6/1 e6/1 g6/1 c6/1 e6/1 g6/1 c7/1",
    "d5/1 f#5/1 a5/1 d6/1 f#5/1 a5/1 d6/1 f#6/1 a5/1 d6/1 f#6/1 a6/1 a6/2! d7/2!"], { i: K.PLUCK, v: 96 });
  ['K.......K.......', 'K.......K...h.h.', 'K...h...K...h.H.', 'K.h.S.h.K.h.SSMt'].forEach((g, b) => S.drums('GN', b, g, D));
  // A: the theme
  const A = ['b4/2 e5/2 g5/2 b5/4 a5/2 g5/2 f#5/2', 'g5/6 e5/2 c5/4 e5/2 g5/2', 'f#5/4 a5/4 d6/6 c6/1 b5/1', 'b5/12 a5/2 f#5/2',
    'b4/2 e5/2 g5/2 b5/4 a5/2 g5/2 b5/2', 'c6/6 b5/2 g5/4 e5/4', 'a5/4 c6/4 e6/4 d6/2 c6/2', 'd#6/8 b5/4 f#5/2 d#5/2'];
  S.bars('G1', 4, A, { i: K.LEAD, v: 100, acc: 118 });
  for (let b = 4; b < 12; b++) S.comp('G2', b, '..X-..X-..X-..X-', { i: K.ARP, acc: 116, lo: 57 });
  for (let b = 4; b < 12; b++) S.line('GW', b, b % 4 === 3 ? 'R/2 O/2 R/2 O/2 R/2 O/2 R/1 O/1 N/2' : 'R/2 O/2 R/2 O/2 R/2 O/2 R/2 O/2', { i: K.BASS, v: 112 });
  for (let b = 4; b < 12; b++) S.drums('GN', b, b === 4 ? 'C.H.S.HKK.H.S.H.' : b === 11 ? 'K.H.S.HKK.HKS.SS' : 'K.H.S.HKK.H.S.H.', D);
  // B: the climb, the lead echoed on the second pulse, panned left
  const B = ['c5/2 e5/2 g5/2 c6/2 b5/2 g5/2 e5/2 g5/2', 'd5/2 f#5/2 a5/2 d6/2 c6/2 a5/2 f#5/2 a5/2', 'b5/6 a5/2 g5/4 e5/4', 'f#5/2 g5/2 a5/2 g5/2 b5/8',
    'c6/2 b5/2 g5/2 e5/2 g5/2 c6/2 e6/4', 'd6/2 c6/2 a5/2 f#5/2 a5/2 d6/2 f#6/4', 'f#6/4 d#6/4 b5/4 a5/4', 'b4/2 d#5/2 f#5/2 b5/2 d#6/2 f#6/2 b6/4!'];
  S.bars('G1', 12, B, { i: K.LEAD, v: 96 });
  S.echo('G1', 'G2', 12, 20, 3, { vs: 0.6, i: K.LEAD, pan: -100 });
  for (let b = 12; b < 20; b++) S.line('GW', b, b === 19 ? 'R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 O/1 O/1 O/1 O/1 O/1 O/1 O/1 O/1' : 'R/2 R/2 R/2 R/2 R/2 R/2 R/2 O/2', { i: K.BASS, v: 112 });
  for (let b = 12; b < 20; b++) S.drums('GN', b, b === 12 ? 'C.h.S.h.K.h.S.h.' : b === 18 ? 'K.h.S.h.K.SSS.SS' : b === 19 ? 'SsSsSsSsSSSSMMtt' : 'K.h.S.h.K.h.S.h.', D);
  // C: the chorus, the chords arpeggiated at 60 Hz in a pushed rhythm
  const C = ['e6/6 d6/2 e6/4 g6/4', 'f#6/6 e6/2 d6/4 a5/4', 'b5/4 d6/4 f#6/4 e6/2 d6/2', 'e6/12 b5/2 d6/2',
    'c6/6 b5/2 a5/4 e6/4', 'd6/6 c6/2 b5/2 a5/2 f#5/4', 'd#6/4 f#6/4 b6/4 a6/2 f#6/2', 'f#6/12'];
  S.bars('G1', 20, C, { i: K.LEAD, v: 112, acc: 120 });
  for (let b = 20; b < 28; b++) S.comp('G2', b, 'x-----x-----x---', { i: K.ARP, v: 88, lo: 59 });
  for (let b = 20; b < 28; b++) S.line('GW', b, b === 27 ? 'R/1 R/1 O/2 R/1 R/1 O/2 R/1 R/1 O/2 N/1 N/1 N/1 N/1' : 'R/1 R/1 O/2 R/1 R/1 O/2 R/1 R/1 O/2 R/2 F/2', { i: K.BASS, v: 112 });
  for (let b = 20; b < 28; b++) S.drums('GN', b, b === 20 || b === 24 ? 'ChHhShhKKhHhShHh' : b === 27 ? 'KhHhShhKKhSSttMT' : 'KhHhShhKKhHhShHh', D);
  // D: the breakdown — the wave takes the tune, the pulses ripple 16ths that echo left
  const Dm = ['a4/4 c5/4 e5/6 d5/2', 'b4/8 g4/4 e4/4', 'c5/4 e5/4 g5/6 e5/2', 'f#5/8 d5/4 a4/4', 'a4/2 c5/2 e5/2 a5/6 g5/2 e5/2', 'g5/4 f#5/4 e5/4 b4/4', 'c5/4 e5/4 g5/4 c6/4', 'b5/8'];
  S.bars('GW', 28, Dm, { i: K.WLEAD, v: 120 });
  for (let b = 28; b < 36; b++) {
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 64) r += 12;
    const n = [r, r + c.iv[2], r + 12, r + c.iv[1] + 12].map(String);
    // a beat on the left, a beat on the right; the echo answers from the other side
    S.put('G1', b, [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 1].map((k, j) => n[k] + '/1' + (j % 4 === 0 ? '' : '?') + ((j >> 2) & 1 ? '>' : '<')).join(' '), { i: K.PLUCK, v: 92, soft: 70 });
  }
  S.echo('G1', 'G2', 28, 36, 3, { vs: 0.6, i: K.PLUCK, flip: true });
  for (let b = 28; b < 36; b++) S.drums('GN', b, b === 28 ? 'C.......S.......' : b === 35 ? 'K...S...SSSSMMtt' : 'K...O...S...O...', D);
  S.done(36, 4, [[0, 'Intro', 3], [4, 'Theme', 0], [12, 'Climb', 5], [20, 'Chorus', 1], [28, 'Breakdown', 6]], { G2: -100 });
  return gbProject('Pixel Overdrive', I, S.s);
}

/* ---------------- 2. NEON SKYLINE — city pop, F# minor, swung 16ths ≈ 129 BPM ---------------- */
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

/* ---------------- 3. FINAL CORE — the last boss, D minor, 180 BPM ---------------- */
function finalCore() {
  const { I, K } = kit([
    ['BASS', { kind: 'gbwave', name: 'Growl bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15]), pit: M([-16, 8, 4, 2, 1, 1]), nw: [W.growl] })] }],
    ['WLEAD', { kind: 'gbwave', name: 'Organ', color: CS.COLORS[6], layers: [Ly({ vol: M([15]), nw: [W.organ], pit: vib(10) })] }],
    ['LASER', { kind: 'pulse', name: 'Laser', color: CS.COLORS[7], layers: [Ly({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 1, 2, 1], 0) })] }],
  ]);
  const S = Song({ name: 'finalcore', title: 'Final Core', t16: 5 }), D = drumKit(K);
  S.chords(`Dm | Dm | Bb | A |
    Dm | Dm | Bb | A | Dm | Dm | Gm | A |
    Bb | C | Dm | Dm | Gm | A7 | Dm | A7b9 |
    Dm | Eb | Dm | Eb | Gm | Ab | A7 | A7b9 |
    Dm | Dm | Bb | A | Dm | Dm | Gm | A`);
  // intro: the alarm — sweeps down on the first pulse, a tritone on the second
  for (let b = 0; b < 4; b++) {
    S.put('G1', b, 'a6/4!< . /4 a6/4!> . /4', { i: K.LASER, v: 120, fx: { sw: 0x12 } });
    S.put('G2', b, b < 2 ? 'd5/4 g#4/4 d5/4 g#4/4' : 'd5/2 g#4/2 d5/2 g#4/2 d5/2 g#4/2 d5/2 g#4/2', { i: K.LEAD, v: 70 });
  }
  S.line('GW', 0, 'R/16 R/16', { i: K.BASS, v: 84, lo: 38 });
  S.line('GW', 2, 'R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 O/2 O/2 O/2 O/2', { i: K.BASS, v: 84, lo: 38 });
  S.drums('GN', 0, 'C...............C...............K.K.K.K.K.K.K.K.KKKKSSSSttMMTTTT', D);
  // A: the riff — the lead with the second pulse an octave down, echoing a 16th late on the left
  const riff = { Dm: 'd5/2 d6/1 d5/1 c6/2 d5/1 a5/1 . /1 d5/1 g#5/2 a5/2 c6/2', Bb: 'bb4/2 bb5/1 bb4/1 a5/2 bb4/1 f5/1 . /1 bb4/1 e5/2 f5/2 a5/2',
    A: 'a4/2 a5/1 a4/1 g5/2 a4/1 e5/1 . /1 a4/1 c#5/2 e5/2 g5/2', Gm: 'g4/2 g5/1 g4/1 f5/2 g4/1 d5/1 . /1 g4/1 c#5/2 d5/2 f5/2' };
  for (let b = 4; b < 12; b++) S.put('G1', b, riff[S.chordAt(b)], { i: K.LEAD, v: 100, acc: 120 });
  S.echo('G1', 'G2', 4, 12, 1, { vs: 0.7, tr: -12, i: K.PLUCK, pan: -100 });
  for (let b = 4; b < 12; b++) S.line('GW', b, 'R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 F/1 F/1 O/1 F/1', { i: K.BASS, v: 84, lo: 38 });
  for (let b = 4; b < 12; b++) S.drums('GN', b, b === 4 ? 'C.hHS.hKK.hHS.hH' : b === 11 ? 'K.hHS.hKK.SSSStt' : 'K.hHS.hKK.hHS.hH', D);
  // B: the hymn of the core — long notes, 60 Hz chords on the left
  const B = ['d6/8 f6/4 d6/4', 'e6/8 g6/4 e6/4', 'f6/6 e6/2 d6/4 a5/4', 'd6/16', 'bb5/4 d6/4 g6/6 f6/2', 'c#6/8 e6/4 g6/4', 'f6/4 e6/2 d6/2 a6/8', 'c#6/2 e6/2 g6/2 bb6/2 a6/8!'];
  S.bars('G1', 12, B, { i: K.LEAD, v: 112, acc: 122 });
  for (let b = 12; b < 20; b++) S.comp('G2', b, 'X-------x-----x-', { i: K.ARP, v: 90, acc: 104, lo: 57 });
  for (let b = 12; b < 20; b++) S.line('GW', b, 'R/1 R/1 O/1 R/1 R/1 O/1 R/1 R/1 O/1 R/1 R/1 O/1 R/1 F/1 O/1 N/1', { i: K.BASS, v: 84, lo: 38 });
  for (let b = 12; b < 20; b++) S.drums('GN', b, b === 12 || b === 16 ? 'ChHhShHhKhHhShHh' : b === 19 ? 'KhKhShKhSSSStMTT' : 'KhHhShHhKhHhShHK', D);
  // C: the chromatic climb — the lead on top, 16th arpeggios on the second pulse, the bass a half step away
  const Cl = ['a5/6 f5/2 d5/8', 'bb5/6 g5/2 eb5/8', 'a5/4 d6/4 f6/4 e6/4', 'g6/8 f6/4 eb6/4', 'd6/6 bb5/2 g5/8', 'c6/6 ab5/2 eb5/8', 'c#6/4 e6/4 g6/4 a6/4', 'bb6/8 a6/8!'];
  S.bars('G1', 20, Cl, { i: K.LEAD, v: 110 });
  for (let b = 20; b < 28; b++) {
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 62) r += 12;
    const n = [r, r + c.iv[1], r + c.iv[2], r + 12].map(String);
    S.put('G2', b, [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 3, 2].map((k, j) => n[k] + '/1' + (j % 4 ? '?' : '')).join(' '), { i: K.PLUCK, v: 96, soft: 72, pan: -100 });
    S.line('GW', b, 'R/1 R/1 R/1 R/1 O/1 R/1 R/1 R/1 R/1 R/1 O/1 R/1 R/1 O/1 R/1 R/1', { i: K.BASS, v: 84, lo: 38 });
    S.drums('GN', b, b === 20 ? 'C.hHS.hKK.hHS.hH' : b === 27 ? 'SSSSSSSSSSSSttMT' : 'K.hHS.hKK.hHS.hH', D);
  }
  // D: half-time — the organ plays the riff low, lasers fall on the beats, a pad of fifths on the left
  for (let b = 28; b < 36; b++) {
    S.put('GW', b, riff[S.chordAt(b)], { i: K.WLEAD, v: 120, tr: -12 });
    S.put('G1', b, b === 35 ? 'a6/2!< a6/2!> a6/2!< a6/2!> a6/2!< a6/2!> a6/2!< a6/2!>' : 'a6/6!< . /2 e6/6!> . /2', { i: K.LASER, v: 120, fx: { sw: 0x12 } });
    S.comp('G2', b, 'X-----------x---', { i: K.ARP, v: 86, acc: 96, lo: 50 });
    S.drums('GN', b, b === 28 ? 'C.......S.......' : b === 35 ? 'K...S...SSSSttMT' : 'K.....K.S...h.h.', D);
  }
  S.done(36, 4, [[0, 'Alarm', 2], [4, 'Riff', 1], [12, 'Hymn', 5], [20, 'Ascent', 7], [28, 'Collapse', 6]], { G2: -100 });
  return gbProject('Final Core', I, S.s);
}

/* ---------------- 4. SKYWARD — the ending, D major → E major, 112 BPM ---------------- */
function skyward() {
  const { I, K } = kit([
    ['BASS', { kind: 'gbwave', name: 'Warm bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 9], -1, -1), nw: [W.tri] })] }],
    ['BELL', { kind: 'pulse', name: 'Bell', color: CS.COLORS[11], layers: [Ly({ vol: M([12, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), duty: M([0, 0, 1]), arp: M([12, 0]) })] }],
  ]);
  const S = Song({ name: 'skyward', title: 'Skyward', t16: 8 }), D = drumKit(K);
  S.chords(`D | Bm | G | A |
    D | A | Bm | F#m | G | D | Em | A |
    G | A | F#m | Bm | G | A | D | Dlyd |
    E | B | C#m | G#m | A | E | F#m | A7`);
  // intro: bells in 8ths over a wide pad (the pad on the left, the bells in the middle)
  for (let b = 0; b < 4; b++) {
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 74) r += 12;
    const n = [r, r + c.iv[1], r + c.iv[2], r + 12].map(String);
    S.put('G1', b, [0, 2, 1, 3, 0, 2, 1, 2].map(k => n[k] + '/2').join(' '), { i: K.BELL, v: 100 });
    S.comp('G2', b, 'x---------------', { i: K.ARP, v: 84, lo: 55 });
  }
  S.line('GW', 0, 'R/16 R/16 R/16 R/8 R/4 O/4', { i: K.BASS, v: 110, lo: 33 });
  S.drums('GN', 2, 'K...............', D); S.drums('GN', 3, 'K...K.K.MMMMTTtt', D);
  // A: the theme, echoed three 16ths later on the left, the right gets the notes that end a phrase
  const A = ['f#5/4 a5/4 d6/6 c#6/2', 'c#6/4 e6/4 a5/8', 'b5/4 d6/4 f#6/6 e6/2', 'c#6/12 a5/2 c#6/2', 'd6/4 b5/4 g5/4 b5/2 d6/2', 'f#6/8 e6/4 d6/4', 'e6/4 g6/4 b5/4 d6/2 e6/2', 'c#6/8 e6/4 a6/4'];
  const bass = 'R/4 . /2 R/2 O/4 F/2 R/2';
  S.bars('G1', 4, A, { i: K.LEAD, v: 104 });
  S.echo('G1', 'G2', 4, 12, 3, { vs: 0.6, i: K.LEAD, pan: -100 });
  for (let b = 4; b < 12; b++) { S.line('GW', b, bass, { i: K.BASS, v: 112 }); S.drums('GN', b, b === 4 ? 'C.h.S.hKK.h.S.hO' : b === 11 ? 'K.h.S.hKK.SSMMtt' : 'K.h.S.hKK.h.S.hO', D); }
  // B: the rise, the lead and a third under it (left), the bells sparkle an octave up in the gaps
  const B = ['b5/6 a5/2 g5/4 d6/4', 'c#6/6 b5/2 a5/4 e6/4', 'f#6/6 e6/2 c#6/4 a5/4', 'b5/6 c#6/2 d6/4 f#6/4', 'g6/6 f#6/2 d6/4 b5/4', 'a6/6 g6/2 e6/4 c#6/4', 'd6/8 f#6/4 a6/4', 'd6/4 e6/4 f#6/4 g#6/4!'];
  S.bars('G1', 12, B, { i: K.LEAD, v: 110 });
  S.harm('G1', 'G2', 12, 19, [2, 4, 6, 7, 9, 11, 1], -2, { vs: 0.7, i: K.LEAD, pan: -100 });
  S.put('G2', 19, 'b5/4 c#6/4 d6/4 e6/4', { i: K.LEAD, v: 80, pan: -100 });
  for (let b = 12; b < 20; b++) { S.line('GW', b, b === 19 ? 'R/2 R/2 R/2 R/2 R/2 R/2 ^e2/4' : 'R/2 R/2 O/2 R/2 R/2 R/2 O/2 F/2', { i: K.BASS, v: 112, lo: 38 }); S.drums('GN', b, b === 12 ? 'ChHhShhKKhHhShHh' : b === 19 ? 'KhKhShKhSSSSMMtt' : 'KhHhShhKKhHhShHh', D); }
  // C: the key goes up a step — the theme again, a third under it, the chords ringing at 60 Hz
  S.bars('G1', 20, A.slice(0, 7), { i: K.LEAD, v: 120, acc: 122, tr: 2 });
  S.put('G1', 27, 'c#6/4 e6/4 g6/4 a6/4!', { i: K.LEAD, v: 120 });
  S.harm('G1', 'G2', 20, 28, [4, 6, 8, 9, 11, 1, 3], -2, { vs: 0.66, i: K.LEAD, pan: -100 });
  for (let b = 20; b < 28; b++) {
    S.line('GW', b, b === 27 ? 'R/2 R/2 R/2 R/2 O/2 O/2 N/2 ^N/2' : 'R/2 R/2 O/2 R/2 R/2 R/2 O/2 F/2', { i: K.BASS, v: 112, lo: 38 });
    S.drums('GN', b, b === 20 || b === 24 ? 'ChHhShhKKhHhShHh' : b === 27 ? 'KhKhShKhSSSSttMT' : 'KhHhShhKKhHhShHh', D);
  }
  S.done(28, 4, [[0, 'Dawn', 3], [4, 'Theme', 0], [12, 'Rise', 5], [20, 'Skyward', 1]], { G2: -100 });
  return gbProject('Skyward', I, S.s);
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
const kit2 = (S, D, b, k, c) => { S.drums('H5', b, k, D); S.drums('H6', b, c, D); };

/* ---------------- PCE 1. TURBO HORIZON — a shooter's first stage, C minor, 180 BPM ---------------- */
function turboHorizon() {
  const { I, K } = pceKit([
    ['BASS', { kind: 'pcewave', name: 'Slap bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 14, 14, 13, 13, 12], -1, -1), nw: PW.slap, duty: M([0, 0, 1, 1, 1, 2]), arp: M([12, 0]) })] }],
    ['STR', { kind: 'pcewave', name: 'Strings', color: CS.COLORS[6], layers: [Ly({ vol: M([4, 6, 8, 9, 10, 11, 11, 12, 12, 12, 9, 6, 3, 1, 0], -1, 10), nw: [PW.string], pit: vib(20) })] }],
  ]);
  const S = Song({ name: 'horizon', title: 'Turbo Horizon', t16: 5 }), D = pceDrums(K);
  S.chords(`Cm | Ab | Bb | G7 |
    Cm | Ab | Bb | Gm | Cm | Ab | Fm7 | G7 |
    Abmaj7 | Bb | Gm7 | Cm | Fm7 | Bb | Ebmaj7 | G7 |
    Ab | Bb | Gm | Cm | Ab | Bb | G | G7 |
    Fm | Gm | Ab | Bb | Fm | Gm | Ab Bb | G7`);
  // intro: the engines start — a rising chord roll, the bass climbing, toms
  for (let b = 0; b < 4; b++) S.comp('H3', b, 'x-x-x-x-x-x-x-x-', { i: K.ARP, v: 70 + b * 10, lo: 60, pan: -45 });
  S.line('H4', 0, 'R/4 R/4 R/4 R/4 R/2 R/2 R/2 R/2 R/2 R/2 R/2 R/2 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 N/1 N/1 N/1 N/1', { i: K.BASS, v: 90 });
  S.bars('H1', 0, ['', '', 'd6/4 f6/4 bb6/4 d7/4', 'b6/16'], { i: K.LEAD, v: 100 });
  for (let b = 0; b < 4; b++) kit2(S, D, b, b < 2 ? 'K.......K.......' : b === 2 ? 'K...K...K...K...' : 'K.K.K.K.S.S.SSSS', b < 3 ? (b === 0 ? 'C...............' : '..h...h...h...h.') : 'TTMMtt..........');
  // A: the theme; CH2 doubles the lead a few cents sharp on the right — the chorus
  const A = ['g5/2 c6/2 d6/2 eb6/4 d6/2 c6/2 g5/2', 'c6/6 bb5/2 ab5/4 eb5/4', 'd6/4 f6/4 bb6/6 ab6/1 g6/1', 'g6/12 f6/2 d6/2',
    'g5/2 c6/2 d6/2 eb6/4 f6/2 g6/2 c7/2', 'c7/6 bb6/2 ab6/4 eb6/4', 'f6/4 ab6/4 c7/4 bb6/2 ab6/2', 'b6/8 g6/4 d6/2 f6/2'];
  S.bars('H1', 4, A, { i: K.LEAD, v: 104, pan: -20 });
  S.echo('H1', 'H2', 4, 12, 0, { vs: 0.78, pan: 70, fx: { fine: 3 } });
  for (let b = 4; b < 12; b++) {
    S.comp('H3', b, '..X-..x-..X-..x-', { i: K.ARP, acc: 112, v: 96, lo: 57, pan: -55 });
    S.line('H4', b, b % 4 === 3 ? 'R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 F/1 F/1 O/1 F/1 N/1 N/1 +/1 N/1' : 'R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 R/1 R/1 O/1 R/1 B/1 B/1 O/1 B/1', { i: K.BASS, v: 90, soft: 70 });
    kit2(S, D, b, b === 11 ? 'K..KS..KK.K.SSSS' : 'K..KS..KK.K.S..K', b === 4 ? 'C.h.O.h.h.h.O.h.' : 'h.h.O.h.h.h.O.h.');
  }
  // B: the bridge — the strings take the tune, the lead answers from the left, CH2 a third under it
  const B = ['eb6/2 g6/2 c7/4 bb6/2 g6/2 eb6/4', 'f6/2 bb6/2 d7/4 c7/2 bb6/2 f6/4', 'd6/2 f6/2 bb6/4 g6/2 f6/2 d6/4', 'eb6/12 d6/2 c6/2',
    'c6/2 f6/2 ab6/4 g6/2 f6/2 c6/4', 'd6/2 f6/2 bb6/4 ab6/2 f6/2 d6/4', 'g6/6 f6/2 eb6/4 bb6/4', 'b5/4 d6/4 f6/4 g6/4!'];
  S.bars('H1', 12, B, { i: K.LEAD, v: 98, pan: -20 });
  S.harm('H1', 'H2', 12, 20, [0, 2, 3, 5, 7, 8, 10], -2, { vs: 0.74, pan: 60, chrom: -4 });
  for (let b = 12; b < 20; b++) {
    S.comp('H3', b, 'x---------------', { i: K.STR, v: 110, lo: 55, pan: -60 });
    S.line('H4', b, 'R/2 . /1 R/1 O/2 R/2 . /1 R/1 O/2 F/2 R/2', { i: K.BASS, v: 90 });
    kit2(S, D, b, b === 19 ? 'K.S.K.S.SSSSSSSS' : 'K...S...K.K.S...', b === 12 ? 'C.h.h.h.h.h.h.hO' : b === 19 ? '........TTMMttMM' : 'h.h.h.h.h.h.h.hO');
  }
  // C: the chorus — the lead with its chorus double, 60 Hz chords pushing the off-beats, the kick on every beat
  const Cc = ['c7/6 bb6/2 c7/4 eb7/4', 'd7/6 c7/2 bb6/4 f6/4', 'g6/4 bb6/4 d7/4 c7/2 bb6/2', 'c7/12 g6/2 bb6/2',
    'ab6/6 g6/2 ab6/4 c7/4', 'bb6/6 ab6/2 bb6/4 d7/4', 'b6/4 d7/4 g7/4 f7/2 d7/2', 'b6/16!'];
  S.bars('H1', 20, Cc, { i: K.LEAD, v: 114, acc: 124, pan: -20 });
  S.echo('H1', 'H2', 20, 28, 0, { vs: 0.8, pan: 70, fx: { fine: 3 } });
  for (let b = 20; b < 28; b++) {
    S.comp('H3', b, 'x-----x-----x---', { i: K.ARP, v: 94, lo: 60, pan: -55 });
    S.line('H4', b, 'R/1 R/1 O/1 R/1 R/1 O/1 R/1 R/1 O/1 R/1 R/1 O/1 R/1 F/1 O/1 N/1', { i: K.BASS, v: 90, soft: 70 });
    kit2(S, D, b, b === 27 ? 'K.K.S.K.SSSSSSSS' : 'K...S...K...S...', b === 20 || b === 24 ? 'C.hhO.hhh.hhO.hh' : 'h.hhO.hhh.hhO.hh');
  }
  // D: the bass solo — 16th arpeggios thrown left and right note by note, the strings sustain
  const sol = ['R/2 . /1 O/1 R/1 F/1 O/2 R/1 B/1 O/1 F/1 R/2 B/2', 'R/1 R/1 O/2 . /1 R/1 F/1 O/1 B/2 O/1 F/1 R/1 F/1 B/1 O/1'];
  for (let b = 28; b < 36; b++) {
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 67) r += 12;
    const n = [r, r + c.iv[1], r + c.iv[2], r + 12], seq = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 3, 2];
    for (let j = 0; j < 16; j++) S.add('H1', b * 16 + j, { s: 0, l: 1, ps: [n[seq[j]] + (S.ch[b].length > 1 && j >= 8 ? chordOf(S.ch[b][1]).pc - c.pc : 0)], v: j % 4 ? 78 : 100, slur: false, port: 0, gate: 1, pan: Math.round(80 * Math.sin(j * Math.PI / 4)) }, { i: K.PLUCK });
    S.comp('H3', b, 'x---------------', { i: K.STR, v: 100, lo: 55, pan: -60 });
    S.line('H4', b, sol[b & 1], { i: K.BASS, v: 96, soft: 74 });
    kit2(S, D, b, b === 35 ? 'K.......SSSSSSSS' : 'K.......S.....K.', b === 28 ? 'C...O...h...O...' : b === 35 ? 'h.h.h.h.TTTTMMtt' : 'h...O...h...O...');
  }
  S.echo('H1', 'H2', 28, 36, 3, { vs: 0.55, flip: true, i: K.PLUCK });
  S.done(36, 4, [[0, 'Launch', 3], [4, 'Stage 1', 0], [12, 'Clouds', 5], [20, 'Boost', 1], [28, 'Bass solo', 6]], { H2: 70, H3: -55 });
  return pceProject('Turbo Horizon', I, S.s);
}

/* ---------------- PCE 2. CRIMSON BLADE — an RPG battle, A minor, ≈ 163 BPM ---------------- */
function crimsonBlade() {
  const { I, K } = pceKit([
    ['BASS', { kind: 'pcewave', name: 'Pick bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 14, 13, 13, 12], -1, -1), nw: [PW.brass[4], PW.string], duty: M([0, 1]) })] }],
    ['ORGAN', { kind: 'pcewave', name: 'Organ', color: CS.COLORS[6], layers: [Ly({ vol: M([13, 13, 12, 12, 12, 12, 11, 8, 5, 2, 0], -1, 7), nw: [PW.organ], cspd: 1 })] }],
    ['GUIT', { kind: 'pcewave', name: 'Lead guitar', color: CS.COLORS[7], layers: [
      Ly({ vol: M([14, 15, 15, 14, 14, 13, 13, 10, 7, 4, 2, 0], -1, 7), nw: [PW.brass[4], PW.brass[3], PW.string], duty: M([0, 1, 2, 2, 1, 1], 2), pit: vib(10, 1.5) }),
      Ly({ from: 112, name: 'Bend', vol: M([15, 15, 15, 14, 14, 13, 13, 10, 7, 4, 2, 0], -1, 7), nw: [PW.brass[4], PW.string], duty: M([0, 0, 1], 1), pit: M([-32, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0, 0, 2, 3, 1, -1, -3, -3, -3, -3, -1, 1, 3, 3], 14) }),
    ] }],
  ]);
  const S = Song({ name: 'crimson', title: 'Crimson Blade', groove: [6, 5] }), D = pceDrums(K);
  S.chords(`Am | Am |
    Am | F | G | Am | Am | F | G | E |
    Dm | Em | F | G | Dm | Em | F | E7 |
    F | G | Em | Am | F | G | E7 | E7`);
  // the riff, in unison on the guitar, its double and the bass
  const riff = 'a4/1 a4/1 c5/1 a4/1 d5/1 a4/1 e5/2 g5/1 e5/1 d5/1 c5/1 d5/1 c5/1 a4/2';
  for (let b = 0; b < 2; b++) { S.put('H1', b, riff, { i: K.GUIT, v: 110, pan: -25 }); S.put('H2', b, riff, { i: K.GUIT, v: 100, tr: -12, pan: 35 }); S.put('H4', b, riff, { i: K.BASS, v: 96, tr: -24 }); }
  kit2(S, D, 0, 'K.K.S.K.K.K.S.K.', 'C.h.h.h.h.h.h.h.'); kit2(S, D, 1, 'K.K.S.K.K.K.SSSS', 'h.h.h.h.h.h.TTtt');
  // A: the guitar sings, the organ holds the chords, the second channel answers a 16th later
  const A = ['e5/4 a5/4 c6/6 b5/2', 'a5/4 f5/4 c6/8', 'b5/4 d6/4 g6/6 f6/2', 'e6/12 d6/2 c6/2', 'e5/4 a5/4 c6/4 e6/4', 'f6/6 e6/2 c6/4 a5/4', 'd6/4 g6/4 b6/4 a6/2 g6/2', 'g#6/8 e6/4 b5/4'];
  S.bars('H1', 2, A, { i: K.GUIT, v: 104, acc: 118, pan: -25 });
  S.echo('H1', 'H2', 2, 10, 1, { vs: 0.55, pan: 60 });
  // B: the march — the organ stabs, the guitar climbs, its third underneath
  const B = ['f6/6 e6/2 d6/4 a5/4', 'g6/6 e6/2 b5/4 e6/4', 'a6/6 g6/2 f6/4 c6/4', 'b6/8 d7/4 g6/4', 'a6/6 f6/2 d6/4 f6/4', 'g6/4 b6/4 e7/8!', 'c7/6 a6/2 f6/4 a6/4', 'g#6/4 b6/4 d7/4 e7/4!'];
  S.bars('H1', 10, B, { i: K.GUIT, v: 104, acc: 120, pan: -25 });
  S.harm('H1', 'H2', 10, 18, [9, 11, 0, 2, 4, 5, 7], -2, { vs: 0.72, pan: 55, chrom: -4 });
  // C: the chorus — the guitar an octave lower, the second channel the octave above: a wall
  const Cc = ['c7/8 a6/4 c7/4', 'd7/8 b6/4 g6/4', 'e7/6 d7/2 b6/4 g6/4', 'a6/12 c7/2 e7/2', 'f7/6 e7/2 c7/4 a6/4', 'd7/6 b6/2 g6/4 d7/4', 'e7/4 g#6/4 b6/4 d7/4', 'e7/16!'];
  S.bars('H1', 18, Cc, { i: K.GUIT, v: 112, acc: 122, tr: -12, pan: -25 });
  S.echo('H1', 'H2', 18, 26, 0, { vs: 0.6, tr: 12, pan: 55 });
  for (let b = 2; b < 26; b++) {
    const sec = b < 10 ? 0 : b < 18 ? 1 : 2;
    S.comp('H3', b, sec === 1 ? 'X--.X--.X-.X--.-' : 'x---------------', { i: K.ORGAN, v: 100, acc: 108, lo: 57, pan: -50 });
    S.line('H4', b, sec === 1 ? 'R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 R/1 O/1 R/1 F/1 N/1' : b % 4 === 1 ? 'R/2 R/1 R/1 O/2 R/1 R/1 F/2 R/1 R/1 N/1 N/1 -/1 N/1' : 'R/2 R/1 R/1 O/2 R/1 R/1 F/2 R/1 R/1 O/2 B/2', { i: K.BASS, v: 92, lo: 33 });
    const last = b === 9 || b === 17 || b === 25;
    kit2(S, D, b, last ? 'K.K.S.K.SSSSSSSS' : sec === 2 ? 'KKS.KKS.KKS.KKSK' : 'K.K.S..KK.K.S..K', (b === 2 || b === 10 || b === 18) ? 'C.h.O.h.h.h.O.h.' : last ? 'h.h.h.h.TTMMttMM' : 'h.h.O.h.h.h.O.h.');
  }
  S.done(26, 2, [[0, 'Encounter', 2], [2, 'Clash', 0], [10, 'March', 5], [18, 'Resolve', 1]], { H2: 55, H3: -50 });
  return pceProject('Crimson Blade', I, S.s);
}

/* ---------------- PCE 3. MOONLIT BAZAAR — fusion, F minor, swung ≈ 138 BPM ---------------- */
function moonlitBazaar() {
  const { I, K } = pceKit([
    ['SAX', { kind: 'pcewave', name: 'Synth sax', color: CS.COLORS[0], layers: [
      Ly({ vol: M([10, 13, 14, 15, 15, 14, 14, 13, 13, 10, 7, 4, 2, 0], -1, 9), nw: PW.sax, duty: M([2, 1, 0, 0, 0, 1, 1, 1, 1, 2], 5), pit: M([-12, 4, 3, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], 16) }),
      Ly({ from: 112, name: 'Growl', vol: M([15, 15, 15, 15, 14, 14, 14, 13, 13, 10, 7, 4, 2, 0], -1, 9), nw: PW.sax, duty: M([0, 0, 1, 0, 0, 1], 0), pit: M([-24, 6, 6, 4, 4, 2, 2, 0, 0, 0, 0, 0, 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], 12) }),
    ] }],
    ['BASS', { kind: 'pcewave', name: 'Slap bass', color: CS.COLORS[5], layers: [Ly({ vol: M([15, 15, 15, 14, 13, 12, 12], -1, -1), nw: PW.slap, duty: M([0, 0, 1, 1, 2]), arp: M([12, 0]) })] }],
    ['EP', { kind: 'pcewave', name: 'E. piano', color: CS.COLORS[11], layers: [Ly({ vol: M([15, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 0]), nw: [PW.bell, PW.sine], duty: M([0, 0, 1]), cspd: 2 })] }],
  ]);
  const S = Song({ name: 'bazaar', title: 'Moonlit Bazaar', groove: [7, 6] }), D = pceDrums(K);
  S.chords(`Dbmaj7 | Cm7 | Bbm7 | C7 |
    Fm7 | Dbmaj7 | Bbm7 | C7 | Fm7 | Dbmaj7 | Gbmaj7 | C7 |
    Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | Bbm7 | C7 | Fm7 | C7 |
    Fm7 | Dbmaj7 | Bbm7 | C7 | Fm7 | Dbmaj7 | Gbmaj7 | C7`);
  const slap = 'R/2? . /1 O/1 R/1 R/1? O/2 F/2 R/1? B/1 O/2 R/2', slap2 = 'R/2? . /1 O/1 R/1 R/1? O/2 R/1 F/1 O/1 B/1 ^N/2 . /2';
  for (let b = 0; b < 28; b++) {
    S.line('H4', b, b % 4 === 3 ? slap2 : slap, { i: K.BASS, v: 100, soft: 76, lo: 29 });
    S.comp('H3', b, b % 2 ? 'x--x--x---X--x--' : 'X--x---x--x--x--', { i: K.EP, v: 96, acc: 112, lo: 60, pan: b % 2 ? 45 : -45 });
    const sec = b < 4 ? 0 : 1, fill = b % 8 === 3 || b === 27;
    kit2(S, D, b, fill ? 'K..KS..KK.K.SsSS' : 'K..KS..kK.K.S..k', b === 0 || b === 4 || b === 12 || b === 20 ? 'C.hhO.hhh.hhO.hh' : fill ? 'h.hhO.hh..TTMMtt' : sec ? 'h.hhO.hhh.hhO.hh' : 'h.h.h.h.h.h.h.h.');
  }
  S.bars('H1', 3, ['. /8 g5/2 bb5/2 c6/2 e6/2!'], { i: K.SAX, v: 100, pan: -15 });
  const A = ['c6/3 eb6/1 f6/4 ab6/4 g6/2 f6/2', 'f6/6 eb6/2 c6/4 ab5/4', 'db6/4 f6/4 ab6/6 bb6/2', 'g6/8 e6/4 c6/2 bb5/2',
    'c6/2 f6/2 ab6/2 c7/6 bb6/2 ab6/2', 'f6/4 ab6/4 c7/6 db7/2', 'bb6/6 ab6/2 f6/4 db6/4', 'e6/4 g6/4 bb6/4 c7/4!'];
  S.bars('H1', 4, A, { i: K.SAX, v: 104, acc: 118, pan: -15 });
  // the double: the same line 8 cents sharp on the right (a chorus), softer
  S.echo('H1', 'H2', 4, 12, 0, { vs: 0.7, pan: 75, fx: { fine: 2 } });
  const B = ['f6/6 db6/2 bb5/4 db6/4', 'g6/6 db6/2 bb5/4 eb6/4', 'c7/6 bb6/2 g6/4 eb6/4', 'f6/12 eb6/2 db6/2', 'db7/6 c7/2 bb6/4 f6/4', 'e6/4 g6/4 bb6/4 c7/4', 'ab6/6 g6/2 f6/4 c6/4', 'e6/8 g6/4 bb6/4!'];
  S.bars('H1', 12, B, { i: K.SAX, v: 108, acc: 120, pan: -15 });
  S.harm('H1', 'H2', 12, 20, [5, 7, 8, 10, 0, 1, 3], -2, { vs: 0.72, pan: 70, chrom: -3 });
  const Cs = ['f5/1 ab5/1 c6/1 eb6/1 f6/2 eb6/1 c6/1 ab5/2 c6/2 ^f6/4', 'ab6/2 f6/1 eb6/1 c6/2 db6/2 f6/2 ab6/2 c7/4', 'bb6/1 ab6/1 f6/1 db6/1 f6/1 ab6/1 bb6/1 db7/1 f7/4 db7/2 bb6/2',
    'c7/2 bb6/1 g6/1 e6/2 c6/2 db6/1 e6/1 g6/1 bb6/1 c7/4', 'ab6/4 g6/2 f6/2 eb6/2 c6/2 eb6/2 f6/2', 'ab6/1 bb6/1 c7/1 db7/1 f7/4 eb7/2 db7/2 c7/4', 'bb6/4 db7/2 bb6/2 f6/2 db6/2 bb5/2 db6/2', 'e6/2 g6/2 bb6/2 c7/2 e7/8!'];
  S.bars('H1', 20, Cs, { i: K.SAX, v: 108, acc: 122, pan: -15 });
  S.echo('H1', 'H2', 20, 28, 3, { vs: 0.5, pan: 75 });
  S.done(28, 4, [[0, 'Dusk', 4], [4, 'Stroll', 0], [12, 'Lanterns', 5], [20, 'Sax solo', 6]], { H2: 75 });
  return pceProject('Moonlit Bazaar', I, S.s);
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

/* ---------------- FC: the first visit's tour (lead with velocity accents, the fast arp, bass, drums, VRC6) ---------------- */
CS.demoFC = function () {
  const p = CS.newProject('fc'), s = p.songs[0]; s.name = 'demo'; s.len = 6 * 16 * 4; s.loop = 0;
  const N = (id, arr) => { s.tracks[id] = { notes: arr.map(([t, d, pp, v, i]) => ({ t: t * 6, d: d * 6, p: pp, v, i })) }; };
  N('P1', [[0, 3, 76, 110, 0], [4, 2, 79, 80, 0], [6, 2, 81, 60, 0], [8, 6, 83, 116, 0], [16, 3, 81, 100, 0], [20, 2, 79, 70, 0], [22, 2, 76, 60, 0], [24, 8, 74, 90, 0],
    [32, 3, 76, 110, 0], [36, 2, 79, 80, 0], [38, 2, 81, 70, 0], [40, 6, 83, 120, 0], [48, 2, 86, 100, 0], [50, 2, 84, 70, 0], [52, 4, 83, 90, 0], [56, 8, 81, 112, 0]]);
  N('P2', [[0, 8, 64, 60, 1], [8, 8, 62, 60, 1], [16, 8, 60, 100, 1], [24, 8, 62, 100, 1], [32, 8, 64, 60, 1], [40, 8, 62, 60, 1], [48, 8, 60, 100, 1], [56, 8, 62, 110, 1]]);
  const B = []; [52, 50, 48, 50].forEach((r, k) => { for (let i = 0; i < 8; i++) B.push([k * 16 + i * 2, 1.5, i % 4 === 3 ? r + 12 : r, i === 0 ? 110 : 80, 2]); });
  N('TRI', B.concat(B.map(b => [b[0] + 64, b[1], b[2], b[3], b[4]])).filter(b => b[0] < 64));
  const D = []; for (let i = 0; i < 64; i += 2) { if (i % 8 === 0) D.push([i, 1, 12, 100, 3]); else if (i % 8 === 4) D.push([i, 1, 6, 100, 4]); else D.push([i, 1, 1, i % 4 === 2 ? 110 : 70, 5]); }
  N('NOI', D);
  N('V1', [[0, 16, 71, 90, 6], [16, 16, 67, 90, 6], [32, 16, 71, 90, 6], [48, 16, 69, 90, 6]]);
  N('SAW', [[12, 4, 59, 100, 7], [28, 4, 57, 100, 7], [44, 4, 59, 100, 7], [60, 4, 62, 100, 7]]);
  s.tracks.P2.notes.forEach(n => { n.d -= 1; });
  p.title = 'BIT8YTE demo';
  return p;
};

CS.DEMOS = {
  fc: [{ id: 'bit8yte', title: 'BIT8YTE demo', genre: 'tour', key: 'Em', make: () => CS.demoFC() }],
  gb: [
    { id: 'overdrive', title: 'Pixel Overdrive', genre: 'action', key: 'Em', make: pixelOverdrive },
    { id: 'skyline', title: 'Neon Skyline', genre: 'citypop', key: 'F#m', make: neonSkyline },
    { id: 'finalcore', title: 'Final Core', genre: 'boss', key: 'Dm', make: finalCore },
    { id: 'skyward', title: 'Skyward', genre: 'ending', key: 'D → E', make: skyward },
  ],
  pce: [
    { id: 'horizon', title: 'Turbo Horizon', genre: 'shmup', key: 'Cm', make: turboHorizon },
    { id: 'crimson', title: 'Crimson Blade', genre: 'battle', key: 'Am', make: crimsonBlade },
    { id: 'bazaar', title: 'Moonlit Bazaar', genre: 'fusion', key: 'Fm', make: moonlitBazaar },
  ],
  msx: [
    { id: 'sortie', title: 'Starlight Sortie', genre: 'shmup', key: 'Dm', make: starlightSortie },
    { id: 'harbor', title: 'Harbor Lights', genre: 'citypop', key: 'F', make: harborLights },
    { id: 'knight', title: 'Crystal Knight', genre: 'battle', key: 'Am', make: crystalKnight },
  ],
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
