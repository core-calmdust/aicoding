/* BIT8YTE — Standard MIDI Files (.mid) in and out.
   In: a format 0 or 1 file is split into parts (one per track and MIDI channel that plays notes). Each part goes to a
   channel of ours with an instrument (the import dialog picks them; `guess` suggests a mapping). Notes keep their place
   in the beat: a tick becomes a 16th position (ppq / 4 ticks a 16th) and the song's tempo map turns that into frames, so
   they sit on the grid. MIDI tempo becomes frames per 16th: whole frames where it is close, else a groove that averages
   to it (7.5 → 8 7); tempo changes become song.tempo, the time signature the bar. A part's chords stay chords (on one
   channel they play as the fast arpeggio). Drums (MIDI channel 10) go to the noise channel by kind of drum, or to the
   DPCM channel sample by sample.
   Out: format 1, 480 ticks a quarter: a tempo track (from the tempo map; a groove gives its average) and a track per
   channel with notes, General MIDI programs that suit the chip, noise and DPCM on channel 10 as drums. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

function fail(m) { throw new Error('MIDI: ' + m); }

/* ---------------- reading ---------------- */
function read(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let p = 0;
  const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(u[p + i]); return s; };
  const u32 = () => { const v = (u[p] << 24 | u[p + 1] << 16 | u[p + 2] << 8 | u[p + 3]) >>> 0; p += 4; return v; };
  const u16 = () => { const v = u[p] << 8 | u[p + 1]; p += 2; return v; };
  // a RIFF-wrapped file (.rmi) holds the SMF in its data chunk
  if (str(4) === 'RIFF') { const at = (() => { for (let i = 12; i < u.length - 8; i++) if (u[i] === 0x4D && u[i + 1] === 0x54 && u[i + 2] === 0x68 && u[i + 3] === 0x64) return i; return -1; })(); if (at < 0) fail('no MThd'); p = at; }
  if (str(4) !== 'MThd') fail('not a MIDI file'); p += 4;
  const hl = u32(), format = u16(), ntr = u16(), div = u16(); p += hl - 6;
  if (div & 0x8000) fail('SMPTE time is not supported');
  const ppq = div || 480;
  const tracks = [];
  for (let k = 0; k < ntr && p + 8 <= u.length; k++) {
    const id = str(4); p += 4; const len = u32(), end = Math.min(u.length, p + len);
    if (id !== 'MTrk') { p = end; k--; continue; }
    const ev = []; let tick = 0, run = 0;
    const vlq = () => { let v = 0, c; do { c = u[p++]; v = (v << 7) | (c & 127); } while (c & 128 && p < end); return v; };
    while (p < end) {
      tick += vlq(); let st = u[p];
      if (st < 0x80) st = run; else { p++; if (st < 0xF0) run = st; }
      if (st === 0xFF) { const type = u[p++], n = vlq(); ev.push({ tick, meta: type, data: u.subarray(p, p + n) }); p += n; if (type === 0x2F) break; }
      else if (st === 0xF0 || st === 0xF7) { const n = vlq(); p += n; }
      else {
        const hi = st & 0xF0, ch = st & 15, a = u[p++], b = (hi === 0xC0 || hi === 0xD0) ? 0 : u[p++];
        ev.push({ tick, st: hi, ch, a, b });
      }
    }
    p = end; tracks.push(ev);
  }
  // tempo, time signature (from any track, as format 1 keeps them in the first)
  const tempos = [], sigs = []; let title = '';
  const text = d => { let s = ''; for (const c of d) s += String.fromCharCode(c); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } };
  tracks.forEach((ev, ti) => { for (const e of ev) {
    if (e.meta === 0x51 && e.data.length >= 3) tempos.push({ tick: e.tick, us: (e.data[0] << 16) | (e.data[1] << 8) | e.data[2] });
    if (e.meta === 0x58 && e.data.length >= 2) sigs.push({ tick: e.tick, num: e.data[0], den: 1 << e.data[1] });
    if (e.meta === 0x03 && ti === 0 && !title) title = text(e.data).trim();
  } });
  tempos.sort((a, b) => a.tick - b.tick); sigs.sort((a, b) => a.tick - b.tick);
  // parts: (track, channel) pairs with notes
  const parts = [];
  tracks.forEach((ev, ti) => {
    let tname = ''; for (const e of ev) if (e.meta === 0x03) { tname = text(e.data).trim(); break; }
    const by = new Map();
    const part = ch => { if (!by.has(ch)) by.set(ch, { track: ti, ch, name: tname, program: -1, notes: [], on: new Map(), cc: [] }); return by.get(ch); };
    for (const e of ev) {
      if (e.st == null) continue;
      const P = part(e.ch);
      if (e.st === 0xC0 && P.program < 0) P.program = e.a;
      if (e.st === 0xB0 && (e.a === 7 || e.a === 11 || e.a === 1 || e.a === 10)) P.cc.push([e.tick, e.a, e.b]);
      if (e.st === 0xB0 && (e.a === 101 || e.a === 100)) P.rpn = Object.assign(P.rpn || {}, { [e.a === 101 ? 'hi' : 'lo']: e.b });
      if (e.st === 0xB0 && e.a === 6 && P.rpn && P.rpn.hi === 0 && P.rpn.lo === 0) P.pbr = e.b;   // RPN 0: the bend range
      if (e.st === 0xE0) (P.pb || (P.pb = [])).push([e.tick, ((e.b << 7) | e.a) - 8192]);
      const off = e.st === 0x80 || (e.st === 0x90 && e.b === 0);
      if (e.st === 0x90 && e.b > 0) { const k = P.on.get(e.a) || []; k.push({ tick: e.tick, v: e.b }); P.on.set(e.a, k); }
      else if (off) { const k = P.on.get(e.a); if (k && k.length) { const s = k.shift(); P.notes.push({ tick: s.tick, dur: Math.max(1, e.tick - s.tick), p: e.a, v: s.v }); } }
    }
    for (const P of by.values()) {
      // notes never released end at the track's end
      const last = ev.length ? ev[ev.length - 1].tick : 0;
      for (const [k, list] of P.on) for (const s of list) P.notes.push({ tick: s.tick, dur: Math.max(1, last - s.tick || ppq), p: k, v: s.v });
      delete P.on; if (!P.notes.length) continue;
      P.notes.sort((a, b) => a.tick - b.tick || a.p - b.p);
      P.lo = Math.min(...P.notes.map(n => n.p)); P.hi = Math.max(...P.notes.map(n => n.p));
      P.avg = P.notes.reduce((a, n) => a + n.p, 0) / P.notes.length;
      // the most notes sounding at once
      const edges = []; for (const n of P.notes) edges.push([n.tick, 1], [n.tick + n.dur, -1]); edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let c = 0, m = 0; for (const [, d] of edges) { c += d; m = Math.max(m, c); } P.poly = m;
      P.drums = P.ch === 9; P.key = P.track + ':' + P.ch;
      parts.push(P);
    }
  });
  if (!parts.length) fail('no notes');
  const endTick = Math.max(...parts.map(P => Math.max(...P.notes.map(n => n.tick + n.dur))));
  return { format, ppq, tempos, sigs, title, parts, endTick };
}

// frames per 16th for a tempo (µs per quarter): whole frames where close, else a short groove averaging to it
function t16Of(us) {
  const f = Math.max(1, us / 4e6 * CS.FPS);
  if (Math.abs(f - Math.round(f)) < 0.06) return { t16: Math.max(1, Math.round(f)) };
  let best = null;
  for (let n = 2; n <= 4; n++) {
    const tot = Math.round(f * n), lo = Math.floor(tot / n), extra = tot - lo * n;
    const g = []; for (let i = 0; i < n; i++) g.push(lo + (i < extra ? 1 : 0));
    const err = Math.abs(tot / n - f); if (!best || err < best.err - 1e-9) best = { err, groove: g };
  }
  return best.err < Math.abs(Math.round(f) - f) ? { groove: best.groove } : { t16: Math.max(1, Math.round(f)) };
}

// the song's average tempo (µs a quarter), weighted by how long each one lasts
function avgTempo(M) {
  const t = M.tempos.length ? M.tempos : [{ tick: 0, us: 500000 }], end = Math.max(M.endTick, 1); let sum = 0, len = 0;
  t.forEach((x, k) => { const a = Math.max(0, x.tick), b = Math.min(end, k + 1 < t.length ? t[k + 1].tick : end); if (b > a) { sum += x.us * (b - a); len += b - a; } });
  return len ? sum / len : t[0].us;
}
// how many tempo settings the file would need (after merging the ones that give the same frames)
function tempoChanges(M) { let n = 0, last = ''; for (const x of M.tempos) { const k = JSON.stringify(t16Of(x.us)); if (k !== last) { n++; last = k; } } return Math.max(0, n - 1); }

// GM drum note → noise period (ours: 0 low … 15 high) and a role for picking an instrument
function drumOf(n) {
  if (n === 35 || n === 36) return { p: 3, role: 'kick' };
  if (n === 38 || n === 40 || n === 37 || n === 39) return { p: 9, role: 'snare' };
  if (n === 42 || n === 44) return { p: 14, role: 'hat' };
  if (n === 46) return { p: 13, role: 'open' };
  if (n === 49 || n === 57 || n === 52 || n === 55) return { p: 12, role: 'open' };
  if (n === 51 || n === 53 || n === 59) return { p: 15, role: 'hat' };
  if (n >= 41 && n <= 50) return { p: 4 + Math.round((n - 41) * 4 / 9), role: 'tom' };
  return { p: 11, role: 'hat' };
}

// a mapping to start the dialog from: melodies by register to pulses, the lowest to the triangle, drums to noise
function guess(M, proj) {
  const chans = CS.channels(proj).map(c => c.id), map = {};
  const mel = M.parts.filter(P => !P.drums).sort((a, b) => b.notes.length - a.notes.length);
  const bass = mel.length > 1 ? mel.slice().sort((a, b) => a.avg - b.avg)[0] : null;
  const HM = CS.midiPlan(proj), order = HM.order.filter(id => chans.includes(id)), BASS = HM.bass, DRUM = HM.drum;
  const used = new Set();
  // a file this program wrote: tracks are named PU1, VP2 (2) …
  for (const P of M.parts) { const m = /^(\S+?)(?: \(\d+\))?$/.exec(P.name || ''), c = m && CS.channels(proj).find(x => x.short === m[1]); if (c) { map[P.key] = c.id; used.add(c.id); } }
  if (Object.keys(map).length === M.parts.length) return map;
  if (bass && !map[bass.key] && bass.avg < 60 && !used.has(BASS)) { map[bass.key] = BASS; used.add(BASS); }
  for (const P of mel) { if (map[P.key]) continue; const id = order.find(x => !used.has(x)); map[P.key] = id || ''; if (id) used.add(id); }
  for (const P of M.parts) if (P.drums && !map[P.key]) map[P.key] = DRUM;
  return map;
}
// which instrument a channel's part uses by default: by name, then any
function instFor(proj, kind, role) {
  const I = proj.insts, fam = CS.famOf ? CS.famOf(kind) : null, ok = x => !fam || !x.kind || x.kind === fam;
  const find = re => I.findIndex(x => ok(x) && re.test(x.name));
  let k = -1;
  if (role === 'kick') k = find(/kick|bd/i); else if (role === 'snare') k = find(/snare|sd/i); else if (role === 'hat') k = find(/hat|hh/i);
  else if (role === 'open') k = find(/open|crash|cym/i), k = k < 0 ? find(/hat/i) : k; else if (role === 'tom') k = find(/tom|kick/i);
  else if (kind === 'tri') k = find(/bass/i);
  else if (kind === 'fm') k = find(/fm|flute|vrc7/i); else if (kind === 'fds') k = find(/fds/i); else if (kind === 'n163') k = find(/n163|namco/i);
  else if (kind === 'ay') k = find(/5b|ay|buzz/i); else if (kind === 'saw') k = find(/saw/i);
  else k = find(/lead/i);
  // only an instrument made for the channel's family; none there yet: a new one
  if (k < 0 && fam) k = I.findIndex(x => x.kind === fam);
  if (k < 0 && fam && CS.newInst) { I.push(CS.newInst(proj, fam)); k = I.length - 1; }
  return k >= 0 ? k : 0;
}

// the parsed file → a song; map: part key → channel id ('' = left out); insts: part key → instrument (optional)
function toSong(M, proj, map, insts, name, opts) {
  opts = opts || {};
  const q = M.ppq / 4, song = CS.newSong(name || M.title || 'MIDI'), warn = new Set();
  // tempo map: the first tempo is the song's, later ones become changes at their 16th
  // (opts.tempo 'one': a single tempo, the average over the song, for files that drift in many small steps)
  let tps = M.tempos.length ? M.tempos : [{ tick: 0, us: 500000 }];
  if (opts.tempo === 'one' && tps.length > 1) tps = [{ tick: 0, us: avgTempo(M) }];
  const first = t16Of(tps.find(x => x.tick <= 0) ? tps.filter(x => x.tick <= 0).pop().us : tps[0].us);
  song.t16 = first.t16 || first.groove[0]; if (first.groove) song.groove = first.groove;
  const ch = []; let last = JSON.stringify(first);
  for (const x of tps) { if (x.tick <= 0) continue; const at = Math.round(x.tick / q), s = t16Of(x.us), k = JSON.stringify(s); if (k === last) continue; if (Math.abs(x.tick / q - at) > 0.01) warn.add('tempoOff'); ch.push(Object.assign({ at }, s)); last = k; }
  const dedup = []; for (const c of ch) { if (dedup.length && dedup[dedup.length - 1].at === c.at) dedup[dedup.length - 1] = c; else dedup.push(c); }
  if (dedup.length) song.tempo = dedup.slice(0, 256);
  const sig = M.sigs.find(s => s.tick === 0) || M.sigs[0]; if (sig) { song.bar = Math.max(1, Math.round(sig.num * 16 / sig.den)); if (M.sigs.length > 1) warn.add('sigs'); }
  song.len = 1; const TM = () => CS.TM(song);
  // length first (the tempo map is built up to it): to the end of the bar of the last note
  const endStep = M.endTick / q, bars = Math.ceil(endStep / song.bar - 1e-6) || 1;
  const maxL = Math.max(...CS.tempoSegs(song).map(g => g.groove ? Math.max(...g.groove) : g.t16));
  song.len = Math.ceil((bars * song.bar + 1) * maxL); song.len = Math.max(1, TM().at(bars * song.bar));
  song.loop = 0;
  const kindOf = id => (CS.chan(id) || {}).kind;
  for (const P of M.parts) {
    const id = map[P.key]; if (!id) continue;
    const kind = kindOf(id); if (!kind) continue;
    const tr = song.tracks[id] || (song.tracks[id] = { notes: [] });
    for (const n of P.notes) {
      const t = TM().at(n.tick / q), e = TM().at((n.tick + n.dur) / q);
      let p = n.p, i;
      if (kind === 'noise') { const d = P.drums ? drumOf(n.p) : { p: Math.max(0, Math.min(15, Math.round((n.p - 36) / 3))), role: '' }; p = d.p; i = insts && insts[P.key] != null && insts[P.key] >= 0 ? insts[P.key] : instFor(proj, kind, d.role); }
      else if (CS.isDrumK(kind)) { const d = drumOf(n.p), row = (kind === 'opnar' ? { kick: 5, snare: 4, hat: 0, open: 1, tom: 2 } : { kick: 4, snare: 3, hat: 0, open: 1, tom: 2 })[d.role]; p = row != null ? row : 0; i = insts && insts[P.key] != null && insts[P.key] >= 0 ? insts[P.key] : instFor(proj, kind, d.role); }
      else if (kind === 'dpcm') { const S = CS.smpOf(proj, CS.chan(id)); if (!S.length) { warn.add('noSamples'); continue; } const d = drumOf(n.p).role, re = { kick: /kick|bd/i, snare: /snare|sd/i, hat: /hat|hh/i, open: /crash|cym|open/i, tom: /tom/i }[d]; let k = re ? S.findIndex(s => re.test(s.name)) : -1; if (k < 0) k = n.p % S.length; p = k; i = 0; }
      else { i = insts && insts[P.key] != null && insts[P.key] >= 0 ? insts[P.key] : instFor(proj, kind, ''); if (p < 24 || p > 108) warn.add('range'); }
      if (P.drums && kind !== 'noise' && kind !== 'dpcm' && !CS.isDrumK(kind)) warn.add('drumsTonal');
      tr.notes.push({ t, d: Math.max(1, e - t), p, v: Math.max(1, Math.min(127, n.v)), i });
    }
    tr.notes.sort((a, b) => a.t - b.t || a.p - b.p);
    // the part's volume (CC 7), expression (CC 11), modulation (CC 1) and pitch bend become the channel's lines: CC 7
    // at 100 is the fader as written (100 %), CC 11 at 127 is 100 %, the bend in % of its range (RPN 0, else 2
    // semitones); each change a step (a sweep of many small changes is a line of steps); what never moves makes none
    if (kind !== 'dpcm' && (P.cc && P.cc.length || P.pb && P.pb.length) && !tr.auto) {
      const line = (list, f, rest) => {
        let prev = rest; const pts = [];
        for (const [tk, val] of list) {
          const g = f(val), t = Math.round(TM().at(tk / q)); if (g === prev) continue;
          while (pts.length && pts[pts.length - 1][0] >= t) pts.pop();
          if (t > 0) pts.push([t - 1, prev]); pts.push([t, g]); prev = g;
        }
        return pts.length ? pts : null;
      };
      const cc = n => (P.cc || []).filter(c => c[1] === n).sort((a, b) => a[0] - b[0]).map(c => [c[0], c[2]]), A = {};
      const v = line(cc(7), x => Math.min(CS.MIX_MAX, x), 100); if (v) A.vol = v;
      const x = line(cc(11), x => Math.round(x / 127 * 1000) / 10, 100); if (x) A.exp = x;
      if (kind !== 'noise' && !CS.isDrumK(kind)) {
        const m = line(cc(1), x => x, 0); if (m) A.mod = m;
        if (P.pbr > 0) tr.pbr = Math.min(24, P.pbr);
        const b = line((P.pb || []).slice().sort((a, b) => a[0] - b[0]), x => Math.round(x / 8192 * 1000) / 10, 0); if (b) A.pb = b;
      }
      // the pan (CC 10, stereo hardware): one value from the start is the channel's pan, a moving one its pan line
      if (CS.panKind(CS.chan(id))) {
        const pn = line(cc(10), x => Math.max(-100, Math.min(100, Math.round((x - 64) / (x >= 64 ? 63 : 64) * 100))), 0);
        if (pn && pn.length === 1 && pn[0][0] === 0) { if (pn[0][1]) tr.pan = pn[0][1]; } else if (pn) A.pan = pn;
      }
      if (Object.keys(A).length) tr.auto = A;
    }
  }
  return { song, warn: [...warn] };
}

/* ---------------- writing ---------------- */
const GM = { pulse: 80, vpulse: 80, mpulse: 80, tri: 38, saw: 81, fm: 62, fds: 79, n163: 88, ay: 80, gbwave: 87 };
function dpcmDrum(name, k) {
  if (/kick|bd/i.test(name)) return 36; if (/snare|sd/i.test(name)) return 38; if (/open/i.test(name)) return 46; if (/hat|hh/i.test(name)) return 42;
  if (/crash|cym/i.test(name)) return 49; if (/tom/i.test(name)) return 45 + (k % 4) * 2; if (/clap/i.test(name)) return 39; return 37 + (k % 8);
}
function write(proj, song) {
  const PPQ = 480, TM = CS.TM(song), tick = t => Math.max(0, Math.round(TM.step(t) * PPQ / 4));
  const vlq = v => { const b = [v & 127]; while ((v >>= 7)) b.unshift((v & 127) | 128); return b; };
  const track = evs => { evs.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = []; let last = 0; for (const [t, , bytes] of evs) { out.push(...vlq(t - last), ...bytes); last = t; } out.push(0, 0xFF, 0x2F, 0); return [0x4D, 0x54, 0x72, 0x6B, out.length >>> 24 & 255, out.length >> 16 & 255, out.length >> 8 & 255, out.length & 255, ...out]; };
  const txt = s => [...unescape(encodeURIComponent(String(s || '')))].map(c => c.charCodeAt(0));
  const meta = (t, type, d) => [t, 0, [0xFF, type, ...vlq(d.length), ...d]];
  // tempo track
  const t0 = [meta(0, 0x03, txt(CS.songTitle(song) || proj.title || 'BIT8YTE'))];
  const bar = song.bar || 16, num = bar % 4 === 0 ? bar / 4 : bar, den = bar % 4 === 0 ? 4 : 16;
  t0.push(meta(0, 0x58, [num, Math.log2(den), 24, 8]));
  for (const sg of CS.tempoSegs(song)) {
    const f = sg.groove ? sg.groove.reduce((a, b) => a + b, 0) / sg.groove.length : sg.t16;
    const us = Math.round(f * 4 / CS.FPS * 1e6); t0.push(meta(sg.at * PPQ / 4, 0x51, [us >> 16 & 255, us >> 8 & 255, us & 255]));
  }
  if (song.loop >= 0 && song.loop < song.len) t0.push(meta(tick(song.loop), 0x06, txt('loopStart')));
  t0.push(meta(tick(song.len), 0x06, txt('loopEnd')));
  const tracks = [track(t0)];
  let mch = 0; const nextCh = () => { const c = mch; mch = (mch + 1) % 16; if (mch === 9) mch = 10; return c === 9 ? nextCh() : c; };
  for (const c of CS.channels(proj)) {
    const ns = ((song.tracks[c.id] || {}).notes || []).filter(n => n.t < song.len && !n.mu); if (!ns.length) continue;
    const drum = c.kind === 'noise' || c.kind === 'dpcm' || CS.isDrumK(c.kind), ch = drum ? 9 : nextCh();
    // a note that starts while the same key still sounds (an echo, a layered part) cannot share a MIDI channel with
    // it — its note-off would be taken for the other's — so it goes to a second track, "PU1 (2)", on its own channel
    const layers = []; const sorted = ns.slice().sort((a, b) => a.t - b.t || a.p - b.p);
    for (const n of sorted) {
      const key = drum ? -1 : n.p, end = n.t + n.d;
      let k = 0; while (layers[k] && layers[k].some(m => m.k === key && m.e > n.t && m.t !== n.t)) k++;
      (layers[k] || (layers[k] = [])).push({ n, k: key, t: n.t, e: end });
    }
    layers.forEach((Lr, li) => {
    const lch = li === 0 || drum ? ch : nextCh(), ev = [meta(0, 0x03, txt(c.short + (li ? ' (' + (li + 1) + ')' : '')))];
    if (!drum) ev.push([0, 1, [0xC0 | lch, GM[c.kind] || 80]]);
    // stereo hardware: the channel's pan (and its pan line) as CC 10
    if (CS.panKind(c)) {
      const cc10 = v => Math.max(0, Math.min(127, Math.round(64 + v * (v < 0 ? 64 : 63) / 100))), N = CS.autoPts(song, c.id, 'pan');
      if (!N) { const pan = CS.panOf(song, c.id); if (pan) ev.push([0, 1, [0xB0 | lch, 10, cc10(pan)]]); }
      else { let last = 64; const ts = new Set([0]); for (let k = 0; k < N.length; k++) { ts.add(N[k][0]); if (k + 1 < N.length && N[k + 1][1] !== N[k][1]) for (let t = N[k][0] + 2; t < N[k + 1][0]; t += 2) ts.add(t); }
        for (const t of [...ts].sort((a, b) => a - b)) { const v = cc10(CS.panAt(song, c.id, t)); if (v !== last) ev.push([tick(t), 1, [0xB0 | lch, 10, v]]); last = v; } }
    }
    // the fader (and its volume line) as the channel's volume (CC 7, 100 = as written), expression as CC 11 (127 =
    // 100 %), modulation as CC 1, the bend as pitch bend (with its range as RPN 0): at the start, at each point, and
    // along a slope every 2 frames, where the value changes
    if (!drum) {
      const tr = song.tracks[c.id], tsOf = P => { const ts = new Set([0]); if (P) for (let k = 0; k < P.length; k++) { ts.add(P[k][0]); if (k + 1 < P.length && (P[k + 1][1] !== P[k][1])) for (let t = P[k][0] + 2; t < P[k + 1][0]; t += 2) ts.add(t); } return [...ts].filter(t => t < song.len).sort((a, b) => a - b); };
      const out = (P, val, rest, put) => { let last = rest; for (const t of tsOf(P)) { const v = val(t); if (v !== last) put(t, v); last = v; } };
      const V = CS.autoPts(song, c.id, 'vol'); out(V, t => Math.max(0, Math.min(127, Math.round(CS.faderAt(song, c.id, t)))), 100, (t, v) => ev.push([tick(t), 1, [0xB0 | lch, 7, v]]));
      const X = CS.autoPts(song, c.id, 'exp'); if (X) out(X, t => Math.max(0, Math.min(127, Math.round(CS.autoAt(X, t) / 100 * 127))), 127, (t, v) => ev.push([tick(t), 1, [0xB0 | lch, 11, v]]));
      const M = CS.autoPts(song, c.id, 'mod'); if (M) out(M, t => Math.max(0, Math.min(127, Math.round(CS.autoAt(M, t, 0)))), 0, (t, v) => ev.push([tick(t), 1, [0xB0 | lch, 1, v]]));
      const B = CS.autoPts(song, c.id, 'pb');
      if (B) {
        const r = CS.pbRange(tr); ev.push([0, 1, [0xB0 | lch, 101, 0]], [0, 1, [0xB0 | lch, 100, 0]], [0, 1, [0xB0 | lch, 6, r]], [0, 1, [0xB0 | lch, 38, 0]]);
        out(B, t => { let v = CS.autoAt(B, t, 0); if (tr && tr.pbs) v = CS.pbSnap(v, r); return Math.max(0, Math.min(16383, 8192 + Math.round(v / 100 * 8192))); }, 8192, (t, v) => ev.push([tick(t), 1, [0xE0 | lch, v & 127, v >> 7]]));
      }
    }
    for (const { n } of Lr) {
      let key = n.p;
      if (c.kind === 'noise') key = n.p <= 4 ? 36 : n.p <= 10 ? 38 : n.p <= 13 ? 46 : 42;
      else if (CS.isDrumK(c.kind)) key = CS.drumGM(c.kind, n.p);
      else if (c.kind === 'dpcm') key = dpcmDrum((CS.smpOf(proj, c)[n.p] || {}).name || '', n.p);
      key = Math.max(0, Math.min(127, key));
      const a = tick(n.t), b = Math.max(a + 1, tick(Math.min(song.len, n.t + n.d)));
      ev.push([a, 2, [0x90 | lch, key, Math.max(1, Math.min(127, n.v | 0))]], [b, 0, [0x80 | lch, key, 0]]);
    }
    tracks.push(track(ev));
    });
  }
  const head = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, tracks.length >> 8, tracks.length & 255, PPQ >> 8, PPQ & 255];
  return new Uint8Array([].concat(head, ...tracks));
}

CS.smf = { read, guess, toSong, write, t16Of, instFor, avgTempo, tempoChanges };
})(typeof window !== 'undefined' ? window : globalThis);
