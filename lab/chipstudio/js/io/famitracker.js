/* BIT8YTE — FamiTracker text modules in and out (the "Export text" / "Import text" format of FamiTracker,
   0CC-FamiTracker and Dn-FamiTracker: TITLE…, MACRO…, INST…, TRACK / ORDER / PATTERN / ROW).
   In: every song (TRACK) is walked the way the tracker plays it (speed / tempo, Fxx, Bxx jumps, Dxx skips, Cxx halt)
   and each note lands on the roll with its length up to the next note, cut (---) or release (===). The tracker's
   sticky state (instrument, volume column, 0xy / 3xx / 4xy / Vxx) is carried from row to row.
     0xy  → a chord (the notes x and y semitones up) played as the fast arpeggio of a layer stepping every frame, upward,
            which is the tracker's own arpeggio. Gxx delays the note, Sxx / Lxx cut / release it after xx frames.
     4xy  → vibrato (speed x, depth y), 3xx → slide (3FF, the fastest, is our slur), Vxx → duty. Others are listed
            as not carried over.
     Volume column → velocity, so the layer's velocity curve gives the same volume (layers are made linear).
   Out: rows of the song's grid (speed = frames per 16th, tempo 150), Gxx for notes off the grid, --- / === or Sxx / Lxx
   for note ends, 0xy for chords of up to 3 notes, a pattern per channel and frame (identical ones shared), Bxx back to
   the loop (Dxx where the loop is not on a frame), every (instrument, layer, chip) as one tracker instrument.
   Pitch macros and slides use the same numbers both ways (the tracker counts period steps, close to 1/16 semitone
   in the middle of the range); this is the one place the sound can move a little. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const NOTE = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
const EXP_BIT = { VRC6: 1, VRC7: 2, FDS: 4, MMC5: 8, N163: 16, '5B': 32 };
// the tracker's channel order: 2A03, VRC6, MMC5, N163, FDS, VRC7, 5B
function ftChannels(chips) {
  const ids = ['P1', 'P2', 'TRI', 'NOI', 'DPCM'];
  if (chips.VRC6) ids.push('V1', 'V2', 'SAW');
  if (chips.MMC5) ids.push('M1', 'M2');
  const nn = CS.n163Count(chips); for (let i = 0; i < nn; i++) ids.push('N' + (i + 1));
  if (chips.FDS) ids.push('FDS');
  if (chips.VRC7) for (let i = 0; i < 6; i++) ids.push('F' + (i + 1));
  if (chips['5B']) ids.push('S1', 'S2', 'S3');
  return ids;
}
// which tracker instrument type a channel plays
const INST_OF = { '2A03': 'INST2A03', MMC5: 'INST2A03', VRC6: 'INSTVRC6', VRC7: 'INSTVRC7', FDS: 'INSTFDS', N163: 'INSTN163', '5B': 'INSTS5B' };
const MAC_OF = { INST2A03: 'MACRO', INSTVRC6: 'MACROVRC6', INSTN163: 'MACRON163', INSTS5B: 'MACROS5B' };
const chOf = id => CS.CH.find(c => c.id === id);

/* ---------------- reading ---------------- */
function tokens(line) {   // words, "quoted strings" ("" inside is a quote)
  const out = []; let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c === '"') { let s = ''; i++; while (i < line.length) { if (line[i] === '"') { if (line[i + 1] === '"') { s += '"'; i += 2; continue; } i++; break; } s += line[i++]; } out.push(s); continue; }
    let s = ''; while (i < line.length && line[i] !== ' ' && line[i] !== '\t') s += line[i++]; out.push(s);
  }
  return out;
}
const afterColon = tk => { const k = tk.indexOf(':'); return k < 0 ? [] : tk.slice(k + 1); };
function parse(text) {
  const D = { title: '', author: '', copyright: '', machine: 0, rate: 0, exp: 0, n163: 0, split: 32, macros: {}, dpcm: [], insts: {}, tracks: [], grooves: {}, useGroove: new Set(), warn: [] };
  let tr = null, pat = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line || line[0] === '#') continue;
    const tk = tokens(line), cmd = tk[0].toUpperCase(), n = k => parseInt(tk[k], 10), hx = k => parseInt(tk[k], 16);
    switch (cmd) {
      case 'TITLE': D.title = tk[1] || ''; break;
      case 'AUTHOR': D.author = tk[1] || ''; break;
      case 'COPYRIGHT': D.copyright = tk[1] || ''; break;
      case 'MACHINE': D.machine = n(1); break;
      case 'FRAMERATE': D.rate = n(1); break;
      case 'EXPANSION': D.exp = n(1); break;
      case 'SPLIT': D.split = n(1); break;
      case 'N163CHANNELS': D.n163 = n(1); break;
      case 'MACRO': case 'MACROVRC6': case 'MACRON163': case 'MACROS5B': {
        const key = cmd + ':' + n(1) + ':' + n(2);
        D.macros[key] = { v: afterColon(tk).map(Number), loop: n(3), rel: n(4), set: n(5) }; break;
      }
      case 'DPCMDEF': D.dpcm[n(1)] = { size: n(2), name: tk[3] || 'Sample ' + n(1), data: [] }; D.lastDpcm = n(1); break;
      case 'DPCM': { const s = D.dpcm[D.lastDpcm]; if (s) for (const h of afterColon(tk)) if (s.data.length < s.size) s.data.push(parseInt(h, 16)); break; }
      case 'GROOVE': D.grooves[n(1)] = afterColon(tk).map(Number); break;
      case 'USEGROOVE': for (const x of afterColon(tk)) D.useGroove.add(+x - 1); break;
      case 'INST2A03': case 'INSTVRC6': case 'INSTS5B':
        D.insts[n(1)] = { type: cmd, seq: [n(2), n(3), n(4), n(5), n(6)], name: tk[7] || '', keys: [] }; break;
      case 'INSTN163':
        D.insts[n(1)] = { type: cmd, seq: [n(2), n(3), n(4), n(5), n(6)], wsize: n(7), wpos: n(8), wcount: n(9), name: tk[10] || '', waves: [] }; break;
      case 'INSTVRC7':
        D.insts[n(1)] = { type: cmd, patch: n(2), custom: tk.slice(3, 11).map(x => parseInt(x, 16)), name: tk[11] || '' }; break;
      case 'INSTFDS':
        D.insts[n(1)] = { type: cmd, mod: { on: n(2), speed: n(3), depth: n(4), delay: n(5) }, name: tk[6] || '', fm: {} }; break;
      case 'KEYDPCM': { const I = D.insts[n(1)]; if (I && I.keys) I.keys.push({ oct: n(2), note: n(3), sample: n(4), pitch: n(5), loop: n(6), lp: n(7), delta: tk[8] != null ? n(8) : -1 }); break; }
      case 'FDSWAVE': { const I = D.insts[n(1)]; if (I) I.wave = afterColon(tk).map(Number); break; }
      case 'FDSMOD': { const I = D.insts[n(1)]; if (I) I.modtab = afterColon(tk).map(Number); break; }
      case 'FDSMACRO': { const I = D.insts[n(1)]; if (I) I.fm[n(2)] = { v: afterColon(tk).map(Number), loop: n(3), rel: n(4), set: n(5) }; break; }
      case 'N163WAVE': { const I = D.insts[n(1)]; if (I) I.waves[n(2)] = afterColon(tk).map(Number); break; }
      case 'TRACK': tr = { len: n(1), speed: n(2), tempo: n(3), name: tk[4] || 'Song ' + (D.tracks.length + 1), cols: [], orders: [], pats: {} }; D.tracks.push(tr); break;
      case 'COLUMNS': if (tr) tr.cols = afterColon(tk).map(Number); break;
      case 'ORDER': if (tr) tr.orders[hx(1)] = afterColon(tk).map(x => parseInt(x, 16)); break;
      case 'PATTERN': pat = hx(1); break;
      case 'ROW': {
        if (!tr) break;
        const parts = line.split(':'), row = parseInt(parts[0].trim().split(/\s+/)[1], 16), cells = parts.slice(1).map(p => p.trim().split(/\s+/));
        const P = tr.pats[pat] || (tr.pats[pat] = {});
        cells.forEach((c, ch) => { const k = ch + ':' + row; if (c.some(x => x !== '...' && x !== '..' && x !== '.')) (P[ch] || (P[ch] = {}))[row] = c; });
        break;
      }
      default: break;   // DETUNE, BOOKMARK, JSON, PLAYBACKRATE, TUNING, … have no counterpart here
    }
  }
  return D;
}

// a tracker macro → ours (null when there is nothing to carry)
function macroIn(m, kind, type, warn) {
  if (!m || !m.v.length) return null;
  let v = m.v.slice(); const loop = m.loop >= 0 && m.loop < v.length ? m.loop : -1, rel = m.rel >= 0 && m.rel < v.length ? m.rel : -1;
  if (type === 0 && m.set === 1) v = v.map(x => Math.round(x / 4));                                   // VRC6 64-step volume
  if (type === 1) {
    if (m.set === 1) { warn.add('arpFixed'); return null; }
    if (m.set === 2) { let a = 0; v = v.map(x => (a += x)); warn.add('arpRel'); }                     // relative → absolute (its loop drifts no more)
    if (m.set === 3) v = v.map(x => ((x & 0x3F) > 36 ? (x & 0x3F) - 64 : x & 0x3F));
    if (kind === 'noise') v = v.map(x => -x);                                                          // the tracker's noise note goes up as the register goes down
  }
  if (type === 2) { if (m.set === 1) { let p = 0; v = v.map(x => { const d = x - p; p = x; return d; }); } v = v.map(x => -x); }   // period steps up = pitch down
  if (type === 3) v = v.map(x => -16 * x);
  return { v, loop, rel };
}
function addMacro(a, b) { if (!a) return b; if (!b) return a; const n = Math.max(a.v.length, b.v.length); const v = []; for (let i = 0; i < n; i++) v.push((a.v[Math.min(i, a.v.length - 1)] || 0) + (b.v[Math.min(i, b.v.length - 1)] || 0)); return { v, loop: a.loop, rel: a.rel }; }

function importText(text) { return importD(parse(text)); }
/* one layer of our instrument as a tracker instrument for a channel; seqId(macro class, type, macro) → its index */
function instOut(I, li, ch, seqId, warn) {
  const type = INST_OF[ch.chip], kind = ch.kind, noise = kind === 'noise', L = I.layers[li], mc = MAC_OF[type], R = { type, name: (I.name + (I.layers.length > 1 ? ' ' + (L.name || li + 1) : '')).slice(0, 60), seq: [-1, -1, -1, -1, -1] };
  const put = (t, m, set) => { if (m && m.v.length) R.seq[t] = seqId(mc, t, Object.assign({ set: set || 0 }, m)); };
  if (mc) {
    put(0, L.vol);
    put(1, L.arp && noise ? { v: L.arp.v.map(x => -x), loop: L.arp.loop, rel: L.arp.rel } : L.arp);
    put(2, L.pit && { v: L.pit.v.map(x => -x), loop: L.pit.loop, rel: -1 });
    if (L.duty && kind !== 'tri' && kind !== 'saw') {
      if (type === 'INSTS5B') { const np = ((L.np != null ? L.np : 8) & 31) ^ 31; put(4, { v: L.duty.v.map(x => ((x & 1) ? 0x40 : 0) | ((x & 2) ? 0x80 : 0) | ((x & 4) ? 0x20 : 0) | np), loop: L.duty.loop, rel: L.duty.rel }); }
      else put(4, L.duty);
    } else if (type === 'INSTS5B' && L.ay != null && L.ay !== 1) { const np = ((L.np != null ? L.np : 8) & 31) ^ 31, x = L.ay; put(4, { v: [((x & 1) ? 0x40 : 0) | ((x & 2) ? 0x80 : 0) | ((x & 4) ? 0x20 : 0) | np], loop: -1, rel: -1 }); }
    else if (L.d != null && L.d !== 0 && (kind === 'pulse' || kind === 'mpulse' || kind === 'vpulse')) put(4, { v: [L.d], loop: -1, rel: -1 });
    else if (noise && L.mode) put(4, { v: [1], loop: -1, rel: -1 });
    if (type === 'INSTN163') { R.waves = (L.nw && L.nw.length ? L.nw : [CS.N163_WAVE]).map(w => w.slice()); }
    if (type === 'INSTS5B' && L.env) warn.add('ayEnv');
  }
  if (type === 'INSTVRC7') {   // the tracker's VRC7 instrument has no macros and no sustain switch
    R.patch = L.patch != null ? L.patch : 1; R.custom = (L.custom || CS.VRC7_ROM[0]).slice();
    if (L.vol || L.arp || L.pit || L.duty) warn.add('fmMacros'); if (L.sus) warn.add('fmSus');
  }
  if (type === 'INSTFDS') {
    R.wave = ((L.fdsw && L.fdsw[0]) || CS.FDS_WAVE).slice(); const mo = L.fmod || { tab: CS.FDS_MOD, depth: 0, rate: 0, delay: 0 };
    R.mod = L.fmod ? mo : Object.assign({}, mo, { depth: 0 }); if (mo.rel && L.fmod && mo.depth) warn.add('fdsRel'); if (L.fdsw && L.fdsw.length > 1) warn.add('fdsWaves');
    R.fm = []; if (L.vol) R.fm.push([0, { v: L.vol.v.map(x => Math.round(x * 32 / 15)), loop: L.vol.loop, rel: L.vol.rel }]); if (L.arp) R.fm.push([1, L.arp]); if (L.pit) R.fm.push([2, { v: L.pit.v.map(x => -x), loop: L.pit.loop, rel: -1 }]);
  }
  if (L.cspd > 1 || L.cdir) warn.add('chordStyle');
  return R;
}
/* one tracker instrument (D.insts[k], its macros in D.macros) as ours, for a channel kind */
function instIn(D, S, kind, warn, fi) {
  const L = CS.layer({ name: 'Normal', cspd: 1, cdir: 0 }), I = { name: S.name || 'Inst ' + fi, layers: [L] };
  if (S.seq) {
    const M = (t) => S.seq[t] >= 0 ? D.macros[MAC_OF[S.type] + ':' + t + ':' + S.seq[t]] : null;
    L.vol = macroIn(M(0), kind, 0, warn); L.arp = macroIn(M(1), kind, 1, warn);
    L.pit = addMacro(macroIn(M(2), kind, 2, warn), macroIn(M(3), kind, 3, warn));
    const du = M(4);
    if (du && du.v.length) {
      if (S.type === 'INSTS5B') {   // mode flags in the top bits, the noise period below
        const conv = x => ((x & 0x40) ? 1 : 0) | ((x & 0x80) ? 2 : 0) | ((x & 0x20) ? 4 : 0);
        L.duty = { v: du.v.map(conv), loop: du.loop, rel: du.rel }; L.ay = conv(du.v[0]); if (du.v[0] & 0x80) L.np = (du.v[0] & 31) ^ 31;
      } else L.duty = { v: du.v.slice(), loop: du.loop >= 0 && du.loop < du.v.length ? du.loop : -1, rel: du.rel >= 0 && du.rel < du.v.length ? du.rel : -1 };
    }
    if (S.type === 'INSTN163') L.nw = S.waves.filter(Boolean).map(w => w.slice());
  }
  if (S.type === 'INSTVRC7') { L.patch = S.patch; if (S.patch === 0) L.custom = S.custom.slice(); }
  if (S.type === 'INSTFDS') {
    if (S.wave) L.fdsw = [S.wave.slice()];
    if (S.mod.on) L.fmod = { tab: (S.modtab || CS.FDS_MOD).slice(), depth: S.mod.depth, rate: S.mod.speed, rel: false, delay: S.mod.delay };
    const fm = S.fm || {};
    if (fm[0]) { const m = macroIn(fm[0], kind, 0, warn); m.v = m.v.map(x => Math.round(Math.min(32, x) * 15 / 32)); L.vol = m; }
    L.arp = macroIn(fm[1], kind, 1, warn); L.pit = macroIn(fm[2], kind, 2, warn);
  }
  return I;
}
// D: what parse() gives (the .ftm reader builds the same, js/io/ftm.js)
function importD(D) {
  const warn = new Set(D.warn || []), notes = { cut: 0, volMid: 0, fx: new Map() };
  const chips = {}; for (const k in EXP_BIT) if (D.exp & EXP_BIT[k]) chips[k] = k === 'N163' ? Math.max(1, D.n163 || 1) : true;
  const IDS = ftChannels(chips);
  const proj = CS.newProject(); proj.title = D.title || 'FamiTracker'; proj.author = D.author; proj.copyright = D.copyright; proj.chips = chips;
  if (D.machine === 1) warn.add('pal'); if (D.rate) warn.add('rate');
  // instruments: built on demand, one per (tracker instrument, noise or not)
  const made = new Map(), insts = [];
  const instFor = (fi, kind) => {
    const key = fi + (kind === 'noise' ? 'n' : '');
    if (made.has(key)) return made.get(key);
    const S = D.insts[fi]; if (!S) { made.set(key, 0); return 0; }
    const I = instIn(D, S, kind, warn, fi); I.color = CS.COLORS[insts.length % CS.COLORS.length];
    insts.push(I); made.set(key, insts.length - 1); return insts.length - 1;
  };
  // DPCM: each (sample, pitch, loop, delta) a tracker key plays becomes one of our samples
  const smp = new Map(); proj.samples = [];
  const sampleFor = (fi, note) => {
    const S = D.insts[fi], o = Math.floor(note / 12), k = S && S.keys ? S.keys.find(x => x.oct === o && x.note === note % 12) : null; if (!k) return -1;
    const key = [k.sample, k.pitch, k.loop, k.delta].join(','); if (smp.has(key)) return smp.get(key);
    const src = D.dpcm[k.sample]; if (!src) return -1;
    const s = { name: src.name + (k.pitch !== 15 ? ' ' + k.pitch : ''), data: src.data.slice(), rate: k.pitch & 15, loop: !!k.loop }; if (k.delta >= 0) s.dac = k.delta;
    proj.samples.push(s); smp.set(key, proj.samples.length - 1); return proj.samples.length - 1;
  };
  for (const fi of Object.keys(D.insts).map(Number).sort((a, b) => a - b)) for (const k of (D.insts[fi].keys || [])) sampleFor(fi, k.oct * 12 + k.note);
  const fxNo = c => { notes.fx.set(c, (notes.fx.get(c) || 0) + 1); };
  proj.songs = D.tracks.map((T, ti) => {
    let speed = T.speed || 6, tempo = T.tempo || 150, groove = null, gi = 0;
    if (D.useGroove.has(ti) && D.grooves[T.speed | 0]) { groove = D.grooves[T.speed | 0].filter(x => x > 0); speed = groove[0] || 6; }
    // a row is taken as a 16th: the tempo map follows the tracker's speed, tempo and groove changes row by row
    const rowLen = () => (groove && groove.length ? groove[gi % groove.length] : speed) * 150 / tempo;
    const setting = () => (groove && groove.length > 1 ? { groove: groove.map(x => Math.max(1, Math.round(x * 150 / tempo))) } : { t16: Math.max(1, Math.round(rowLen())) });
    const s0 = setting(), song = { name: T.name, t16: s0.t16 || s0.groove[0], bar: 16, len: 0, loop: 0, tracks: {} };
    if (s0.groove) song.groove = s0.groove;
    const tempoMap = []; let lastSet = JSON.stringify(s0), absRow = 0;
    IDS.forEach(id => { song.tracks[id] = { notes: [] }; });
    const st = IDS.map(() => ({ inst: 0, vol: 15, cur: null, arp: 0, vib: [0, 0], port: 0, duty: -1, vsl: 0, fine: 0, rtg: 0 }));
    let time = 0, fr = 0, startRow = 0; const seen = new Map(), nf = T.orders.length, frs = [];
    // our gate releases a note in its last frame (t + d - 1), the tracker on the frame of the cut / release / next
    // note: so a note ended at frame `at` is d = at - t + 1 long (a note the next one takes over never releases)
    // (a cut on DPCM stops the sample: a DPCM note otherwise plays its sample on to the end)
    const close = (s, at, cut) => { if (s.cur) { for (const n of s.cur) { n.d = Math.max(1, Math.round(at) - n.t + 1); if (cut && s.dpcm) n.fx = Object.assign(n.fx || {}, { dcut: 1 }); } s.cur = null; } };
    let guard = 0;
    while (fr < nf && !(startRow === 0 && seen.has(fr)) && guard++ < 4096) {
      if (startRow === 0) seen.set(fr, time);
      const ord = T.orders[fr] || [], fStart = time; let next = fr + 1, stop = false, endRow = T.len, r0 = startRow; startRow = 0;
      // flow effects first (they decide where the frame ends)
      for (let r = r0; r < T.len && endRow === T.len; r++) IDS.forEach((id, c) => { const cell = ((T.pats[ord[c]] || {})[c] || {})[r]; if (!cell) return; for (const e of cell.slice(3)) { const E = e[0].toUpperCase(), x = parseInt(e.slice(1), 16); if (E === 'B') { next = x; endRow = r + 1; } else if (E === 'D') { next = fr + 1; endRow = r + 1; startRow = Math.min(x, T.len - 1); } else if (E === 'C') { stop = true; endRow = r + 1; } } });
      if (next !== fr + 1) startRow = 0;
      for (let r = r0; r < endRow; r++) {
        // speed / tempo on this row
        IDS.forEach((id, c) => { const cell = ((T.pats[ord[c]] || {})[c] || {})[r]; if (!cell) return; for (const e of cell.slice(3)) { const E = e[0].toUpperCase(), x = parseInt(e.slice(1), 16); if (E === 'F') { if (x > 0) { if (x < D.split) { speed = x; groove = null; } else tempo = x; } } else if (E === 'O' && D.grooves[x]) { groove = D.grooves[x].filter(v => v > 0); gi = 0; } } });
        const rowF = rowLen(); gi++;
        { const st2 = setting(), k = JSON.stringify(st2); if (k !== lastSet) { if (absRow > 0) tempoMap.push(Object.assign({ at: absRow }, st2)); else { song.t16 = st2.t16 || st2.groove[0]; if (st2.groove) song.groove = st2.groove; else delete song.groove; } lastSet = k; } }
        absRow++;
        IDS.forEach((id, c) => {
          const cell = ((T.pats[ord[c]] || {})[c] || {})[r]; if (!cell) return;
          const s = st[c], ch = chOf(id), kind = ch.kind, [nt, ins, vl] = cell, effs = cell.slice(3);
          let delay = 0, cut = -1, relAt = -1; const one = {};   // one: effects for this row's note only
          if (ins && ins !== '..' && ins !== '&&') s.inst = parseInt(ins, 16);
          let volMid = -1; if (vl && vl !== '.') { const v = parseInt(vl, 16); if (s.cur && (!nt || nt === '...') && kind !== 'dpcm') volMid = v; s.vol = v; }
          for (const e of effs) {
            if (e === '...') continue;
            const E = e[0].toUpperCase(), x = parseInt(e.slice(1), 16);
            if (E === '0') s.arp = x; else if (E === '4') s.vib = [x >> 4, x & 15]; else if (E === '3') s.port = x;
            else if (E === 'V' && kind !== 'fds' && kind !== 'fm') s.duty = x;
            else if (E === 'G') delay = x; else if (E === 'S') cut = x; else if (E === 'L') relAt = x;
            else if (E === 'A') s.vsl = (x >> 4) - (x & 15);
            else if (E === 'P') s.fine = x - 0x80;
            else if ((E === 'Q' || E === 'R') && kind !== 'dpcm') { if (x & 15) { one.ns = (E === 'Q' ? 1 : -1) * (x & 15) * (kind === 'noise' ? -1 : 1); one.nss = (x >> 4) * 2 + 1; } }
            else if ((E === 'H' || E === 'I') && kind === 'pulse') one.sw = (E === 'H' ? 0x88 : 0x80) | (x & 0x77);
            else if (E === 'Y' && kind === 'dpcm') one.doff = x & 0x3F;
            else if (E === 'Z' && kind === 'dpcm') one.dz = x & 0x7F;
            else if (E === 'X' && (kind === 'dpcm' || kind === 'noise')) { if (kind === 'noise') s.rtg = x; else { one.rtg = x; if (s.cur && (!nt || nt === '...') && x) for (const m of s.cur) { m.fx = m.fx || {}; if (!m.fx.rtg) m.fx.rtg = x; } } }
            else if ('FBDCO'.includes(E)) {} else fxNo(E);
          }
          const at = time + delay;
          s.dpcm = kind === 'dpcm';
          // a volume column change inside a held note: the expression line (a step, from the note's own volume)
          const auto = (t, g) => { const tr = song.tracks[id], A = tr.auto || (tr.auto = {}), P = A.exp || (A.exp = []); const t0 = Math.max(0, Math.round(t)); if (P.length && P[P.length - 1][0] >= t0 - 1) P.length = P.filter(q => q[0] < t0 - 1).length; P.push([Math.max(0, t0 - 1), s.ag], [t0, g]); s.ag = g; };
          if (volMid >= 0) { if (s.nv > 0 && kind !== 'tri') { const g = Math.round(volMid / s.nv * 100); if (g > CS.AUTO_MAX) notes.volMid++; const g2 = Math.min(CS.AUTO_MAX, g); if (g2 !== (s.ag != null ? s.ag : 100)) auto(at, g2); } else if (kind !== 'tri') notes.volMid++; }
          if (nt === '---' || (nt === '===' && s.cur && s.cur[0]._rel)) close(s, at, nt === '---');
          else if (nt && nt !== '...' && nt !== '===') {
            close(s, at);
            let p;
            if (kind === 'noise') p = 15 - (parseInt(nt[0], 16) & 15);
            else if (nt[0] === '^') return;   // echo-buffer notes (0CC) are not carried
            else { const b = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[nt[0].toUpperCase()], a = nt[1] === '#' || nt[1] === '+' ? 1 : nt[1] === 'b' || nt[1] === 'f' ? -1 : 0; if (b == null) return; p = 12 * (+nt[2] + 1) + b + a; }
            if (kind === 'dpcm') { const ftNote = p - 12; const si = sampleFor(s.inst, ftNote); if (si < 0) return; p = si; }
            const i = kind === 'dpcm' ? 0 : instFor(s.inst, kind), I = insts[i];
            const v = kind === 'dpcm' ? 127 : Math.round(s.vol * 127 / 15);
            const n = { t: Math.round(at), d: 1, p, v, i };
            s.nv = kind === 'dpcm' ? 15 : s.vol; if (s.ag != null && s.ag !== 100) auto(at, 100);
            const fx = {}; if (s.vib[0] && s.vib[1]) { fx.vs = s.vib[0]; fx.vd = s.vib[1]; } if (s.port === 0xFF) fx.slur = 1; else if (s.port) fx.port = s.port; if (s.duty >= 0) fx.duty = s.duty;
            if (s.vsl && kind !== 'dpcm') fx.vsl = s.vsl; if (s.fine && kind !== 'dpcm' && kind !== 'noise') fx.fine = s.fine; if (s.rtg && kind === 'noise') fx.rtg = s.rtg;
            Object.assign(fx, one);
            if (Object.keys(fx).length) n.fx = fx;
            n._rel = !!(I && I.layers[0].vol && I.layers[0].vol.rel >= 0);
            const group = [n];
            if (s.arp && kind !== 'dpcm') { const x = s.arp >> 4, y = s.arp & 15; for (const o of [x, y]) if (o && !group.some(g => g.p === p + (kind === 'noise' ? -o : o))) group.push(Object.assign({}, n, { p: p + (kind === 'noise' ? -o : o) })); }
            song.tracks[id].notes.push(...group); s.cur = group;
          }
          if (cut >= 0 && s.cur) close(s, at + cut, true);
          if (relAt >= 0 && s.cur && s.cur[0]._rel) close(s, at + relAt);
        });
        time += rowF;
      }
      frs.push({ ord, t0: Math.round(fStart), t1: Math.round(time), full: r0 === 0 && endRow === T.len });
      if (stop) { song.loop = -1; break; }
      fr = next;
    }
    song.len = Math.max(1, Math.round(time));
    if (tempoMap.length) song.tempo = tempoMap.slice(0, 256);
    if (song.loop !== -1) song.loop = seen.has(fr) ? Math.round(seen.get(fr)) : 0;
    // a note still on at the end rings into the loop until the channel's next note there, as the tracker plays it
    st.forEach((s, c) => {
      if (!s.cur) return; const tn = song.tracks[IDS[c]].notes, lp = song.loop;
      const nx = lp >= 0 ? tn.find(n => n.t >= lp && !s.cur.includes(n)) : null;
      close(s, time + (nx ? nx.t - lp : 0));
    });
    for (const id of IDS) { const tn = song.tracks[id].notes; tn.forEach(n => { delete n._rel; }); song.tracks[id].notes = tn.filter(n => n.t < song.len); }
    // a pattern played in more than one frame of a channel becomes a linked pattern (the frames that hold the same notes)
    if (CS.links) IDS.forEach((id, c) => {
      const by = new Map();
      for (const f of frs) {
        if (!f.full || f.t1 <= f.t0) continue;
        const pat = (T.pats[f.ord[c]] || {})[c]; if (!pat || !Object.values(pat).some(cell => cell && cell[0] && cell[0] !== '...')) continue;
        const key = f.ord[c] + '/' + (f.t1 - f.t0); if (!by.has(key)) by.set(key, []); by.get(key).push(f.t0);
      }
      for (const at of by.values()) {
        if (at.length < 2) continue;
        const ln = frs.find(f => f.t0 === at[0]); const span = ln.t1 - ln.t0;
        const groups = new Map(); for (const a of at) { const sg = CS.links.sig(CS.links.inReg(song.tracks[id], a, span), a, span); if (!groups.has(sg)) groups.set(sg, []); groups.get(sg).push(a); }
        let best = null; for (const [sg, A] of groups) if (A.length >= 2 && (!best || A.length > best[1].length)) best = [sg, A];
        if (!best) continue;
        const links = song.links || (song.links = []);
        links.push({ id: links.length, ch: id, len: span, at: best[1], sig: best[0] });
      }
    });
    return song;
  });
  // over the 16 KB of sample memory, samples no note plays are left out (the rest keep their order)
  if (proj.samples.reduce((a, x) => a + ((x.data.length + 63) & ~63), 0) > 16384) {
    const used = new Set(); for (const sg of proj.songs) for (const n of (sg.tracks.DPCM || { notes: [] }).notes) used.add(n.p);
    const map = new Map(), keep = []; proj.samples.forEach((x, i) => { if (used.has(i)) { map.set(i, keep.length); keep.push(x); } });
    if (keep.length < proj.samples.length) { warn.add('unusedSmp'); proj.samples = keep; for (const sg of proj.songs) for (const n of (sg.tracks.DPCM || { notes: [] }).notes) n.p = map.get(n.p); }
  }
  if (!proj.songs.length) proj.songs = [CS.newSong('song1')];
  proj.insts = insts.length ? insts : proj.insts;
  // noise-only copies carry the tracker's direction for the arpeggio; nothing else differs
  const list = [];
  for (const k of warn) list.push(k);
  if (notes.volMid) list.push('volMid:' + notes.volMid);
  for (const [c, k] of notes.fx) list.push('fx:' + c + ':' + k);
  return { proj, warn: list };
}

/* ---------------- writing ---------------- */
const q = s => '"' + String(s || '').replace(/"/g, '""') + '"';
const hex = (n, w) => n.toString(16).toUpperCase().padStart(w, '0');
function exportText(proj) {
  const chips = Object.assign({}, proj.chips || {}), IDS = ftChannels(chips), warn = new Set();
  let exp = 0; for (const k in EXP_BIT) if (CS.chipOn(proj, k) && k !== '2A03') exp |= EXP_BIT[k];
  const out = [];
  out.push('# FamiTracker text export (BIT8YTE)', '', '# INFO block', 'TITLE           ' + q(proj.title), 'AUTHOR          ' + q(proj.author), 'COPYRIGHT       ' + q(proj.copyright), '');
  out.push('# PARAMS block', 'MACHINE         0', 'FRAMERATE       0', 'EXPANSION       ' + exp, 'VIBRATO         1', 'SPLIT           32', '');
  if (chips.N163) out.push('# N163 block', 'N163CHANNELS    ' + CS.n163Count(chips), '');
  // instruments: one per (instrument, layer, tracker instrument type)
  const seqs = [], seqKey = new Map(), finsts = [], fkey = new Map();
  const seqId = (mc, type, m) => {
    const k = mc + ':' + type + ':' + JSON.stringify(m); if (seqKey.has(k)) return seqKey.get(k);
    const id = seqs.filter(s => s.mc === mc && s.type === type).length; seqs.push({ mc, type, id, m }); seqKey.set(k, id); return id;
  };
  const instId = (ii, li, ch) => {
    const type = INST_OF[ch.chip], kind = ch.kind, noise = kind === 'noise', k = ii + ':' + li + ':' + type + (noise ? 'n' : '') + ':' + (kind === 'saw' ? 's' : '');
    if (fkey.has(k)) return fkey.get(k);
    const R = instOut(proj.insts[ii], li, ch, seqId, warn);
    finsts.push(R); fkey.set(k, finsts.length - 1); return finsts.length - 1;
  };
  // DPCM: one instrument maps sample k to the k-th note
  let dpcmInst = -1;
  const songsOut = [];
  const grooves = [], grooveId = g => { const k = g.join(' '); let i = grooves.findIndex(x => x.join(' ') === k); if (i < 0) { i = grooves.length; grooves.push(g.slice()); } return i; };
  proj.songs.forEach((s, si) => {
    const base = Math.max(1, s.t16 || 6), TMs = CS.TM(s);
    let t16 = base;
    for (let d = base; d >= 1 && TMs.simple; d--) {
      if (base % d) continue; t16 = d;
      // each note start on a row of its own, and a note's cut / release not on the row where the next note starts
      // (a row's effects all wait for its Gxx delay)
      const ok = IDS.every(id => {
        const gs = CS.chordGroups(CS.trackNotes(s, id), id === 'DPCM'), seen = new Set();
        return gs.every((g, k) => {
          const r = Math.floor(g[0].t / d); if (seen.has(r)) return false; seen.add(r);
          if (id === 'DPCM') return true;
          const next = k + 1 < gs.length ? gs[k + 1][0].t : s.len, end = g[0].t + g.reduce((a, b) => Math.max(a, b.d), 0) - 1;
          return !(end < next && next < s.len && Math.floor(end / d) === Math.floor(next / d) && Math.floor(end / d) !== r);
        });
      });
      if (ok) break;
    }
    // rows: t16-frame rows, or with a tempo map one row a 16th, placed by it (speed changes and grooves as Fxx / Oxx)
    const rows = Math.max(1, TMs.simple ? Math.ceil(s.len / t16) : Math.ceil(TMs.step(s.len) - 1e-9)), sub = TMs.simple ? base / t16 : 1;
    const RS = r => (TMs.simple ? r * t16 : TMs.at(r)), RO = t => (TMs.simple ? Math.floor(t / t16) : Math.floor(TMs.step(t) + 1e-9));
    if (t16 > 31) warn.add('slow');
    const loopRow = s.loop >= 0 ? RO(s.loop) : -1; if (s.loop > 0 && s.loop !== RS(loopRow)) warn.add('loopGrid');
    const grid = IDS.map(() => new Array(rows).fill(null));   // cells: { n, i, v, fx: [] }
    const cell = (c, r) => grid[c][r] || (grid[c][r] = { n: '...', i: -1, v: -1, fx: [] });
    IDS.forEach((id, c) => {
      const ch = chOf(id), kind = ch.kind; if (!CS.chipOn(proj, ch.chip)) return;
      if (CS.mixOf(s, id) <= 0 && !CS.autoPts(s, id, 'vol')) return;   // (a fader at 0: the channel is silent)
      const groups = CS.chordGroups(CS.trackNotes(s, id), kind === 'dpcm').filter(g => g[0].t < s.len);
      const sticky = { arp: 0, vib: 0, port: 0, duty: -1, vsl: 0, fine: 0, rtg: 0 };
      groups.forEach((g, gi) => {
        const n = g[0], top = g.reduce((a, b) => (b.v > a.v ? b : a), n), d = g.reduce((a, b) => Math.max(a, b.d), 0);
        const r = RO(n.t), off = n.t - RS(r); if (r >= rows) return;
        const C = cell(c, r); if (C.n !== '...') { warn.add('crowded'); return; }
        if (off) C.fx.push('G' + hex(off, 2));
        const fx0 = n.fx || {};
        if (kind === 'dpcm') {
          if (fx0.doff) C.fx.push('Y' + hex(fx0.doff & 0x3F, 2));
          if (fx0.dz != null) C.fx.push('Z' + hex(fx0.dz & 0x7F, 2));
          if (fx0.rtg) {   // the tracker retriggers a sample only on rows that carry Xxx: every row the note lasts
            const last = Math.min(rows - 1, RO(n.t + d - 1)); for (let rr = r; rr <= last; rr++) { const E = rr === r ? C : cell(c, rr); if (rr > r && E.n !== '...') break; E.fx.push('X' + hex(Math.min(255, fx0.rtg), 2)); }
          }
          if (dpcmInst < 0) { dpcmInst = finsts.length; finsts.push({ type: 'INST2A03', name: 'DPCM', seq: [-1, -1, -1, -1, -1], dpcm: true }); }
          const k = n.p; if (k < 0 || k >= 96) return; C.n = NOTE[k % 12] + Math.floor(k / 12); C.i = dpcmInst;
          // a cut stops the sample where the note ends (without one it plays out, as in the tracker)
          const next = gi + 1 < groups.length ? groups[gi + 1][0].t : s.len, end = n.t + d - 1;
          if (fx0.dcut && end < next && end < s.len) {
            const er = RO(end), eo = end - RS(er);
            if (er < rows) { if (er === r) C.fx.push('S' + hex(end - n.t, 2)); else { const E = cell(c, er); if (E.n === '...') { if (eo) E.fx.push('S' + hex(eo, 2)); else E.n = '---'; } } }
          }
        } else {
          const I = proj.insts[n.i]; if (!I) return; const li = CS.layerOf(I, top.v), L = I.layers[li];
          C.i = instId(n.i, li, ch);
          if (kind === 'noise') C.n = hex(15 - (n.p & 15), 1) + '-#';
          else { if (n.p < 12 || n.p > 107) { warn.add('range'); C.n = '...'; C.i = -1; return; } C.n = NOTE[n.p % 12] + (Math.floor(n.p / 12) - 1); }
          const vol = CS.mixVol(CS.noteVol(false, L, top), CS.gainAt(s, id, n.t)); C.v = vol;
          // the tracker's sticky effects: set when they change, cleared when the next note goes without
          let arp = 0; if (g.length > 1) { const o = g.map(m => (kind === 'noise' ? n.p - m.p : m.p - n.p)).filter(x => x > 0).sort((a, b) => a - b); if (o.length > 2 || o.some(x => x > 15)) warn.add('chord'); arp = ((o[0] || 0) << 4) | (o[1] || 0); }
          if (arp !== sticky.arp) { C.fx.push('0' + hex(arp, 2)); sticky.arp = arp; }
          const fx = n.fx || {}, vib = fx.vd ? ((Math.min(15, fx.vs || 0) << 4) | Math.min(15, fx.vd)) : 0;
          if (vib !== sticky.vib) { C.fx.push('4' + hex(vib, 2)); sticky.vib = vib; }
          // a slur (the pitch changes, nothing restarts) is the tracker's fastest portamento, 3FF
          const port = fx.slur ? 255 : Math.min(254, fx.port || 0); if (port !== sticky.port) { C.fx.push('3' + hex(port, 2)); sticky.port = port; }
          if (fx.duty != null && fx.duty >= 0) { if (fx.duty !== sticky.duty) { C.fx.push('V' + hex(fx.duty, 2)); sticky.duty = fx.duty; } }
          else if (sticky.duty >= 0) { C.fx.push('V' + hex(L.d != null ? L.d : 2, 2)); sticky.duty = -1; }
          // the effects added in phase 5: A, P and (noise) X are sticky in the tracker, Q / R and H / I belong to the row
          const vsl = Math.max(-15, Math.min(15, fx.vsl || 0)), va = vsl > 0 ? vsl << 4 : -vsl;
          if (vsl !== sticky.vsl) { C.fx.push('A' + hex(va, 2)); sticky.vsl = vsl; }
          const fine = kind === 'noise' ? 0 : Math.max(-128, Math.min(127, fx.fine || 0)); if (fine !== sticky.fine) { C.fx.push('P' + hex(0x80 + fine, 2)); sticky.fine = fine; }
          if (fx.ns) { const up = (fx.ns > 0) !== (kind === 'noise'); if (Math.abs(fx.ns) > 15) warn.add('nsRange'); C.fx.push((up ? 'Q' : 'R') + hex((Math.max(0, Math.min(15, Math.round(((fx.nss || 16) - 1) / 2))) << 4) | Math.min(15, Math.abs(fx.ns)), 2)); }
          if (fx.sw && kind === 'pulse') C.fx.push((fx.sw & 8 ? 'H' : 'I') + hex(fx.sw & 0x77, 2));
          if (kind === 'noise') { const rt = Math.min(127, fx.rtg || 0); if (rt !== sticky.rtg) { C.fx.push('X' + hex(rt, 2)); sticky.rtg = rt; } }
          else if (fx.rtg) warn.add('rtg');
          // the end: at the next note nothing; else a cut (or a release, when the instrument has one) on its row
          const next = gi + 1 < groups.length ? groups[gi + 1][0].t : s.len, end = n.t + d - 1;   // the frame its gate releases it
          if (end < next && end < s.len) {
            const er = RO(end), eo = end - RS(er), rel = L.vol && L.vol.rel >= 0;
            if (er < rows) {
              if (er === r) C.fx.push((rel ? 'L' : 'S') + hex(end - n.t, 2));   // after the row's delay
              else { const E = cell(c, er); if (E.n === '...') { if (eo) E.fx.push((rel ? 'L' : 'S') + hex(eo, 2)); else E.n = rel ? '===' : '---'; } }
            }
          }
          // the volume and expression lines: while the note is held, the volume column follows them on the rows it changes
          if (CS.autoPts(s, id, 'exp') || CS.autoPts(s, id, 'vol')) {
            const nv = CS.noteVol(false, L, top), last = Math.min(rows - 1, RO(Math.min(next, n.t + d) - 1)); let pv = vol;
            for (let rr = r + 1; rr <= last; rr++) { const E = grid[c][rr]; if (E && (E.n !== '...' || E.v >= 0)) break; const v2 = CS.mixVol(nv, CS.gainAt(s, id, RS(rr))); if (v2 !== pv) { cell(c, rr).v = v2; pv = v2; } }
          }
        }
      });
    });
    // frames: pattern length = a bar of 16ths ×4 (≤ 256); the loop starts a frame; Bxx back to it at the end
    let PL = Math.min(256, Math.max(16, (s.bar || 16) * 4 * sub));
    // linked patterns: frames of 4, 2 or 1 bars, the longest that starts and ends every place on a frame, so each
    // place is one pattern the frames share
    if (s.links && s.links.length) {
      const onRow = t => RS(RO(t)) === t, fit = pl => s.links.every(K => K.at.every(a => onRow(a) && onRow(a + K.len) && RO(a) % pl === 0 && (RO(a + K.len) - RO(a)) % pl === 0));
      for (const k of [4, 2, 1]) { const pl = Math.min(256, Math.round((s.bar || 16) * k * sub)); if (pl >= 1 && fit(pl)) { PL = pl; break; } }
    }
    const starts = []; for (let r = 0; r < rows; r += PL) { if (loopRow > 0 && r < loopRow && r + PL > loopRow) { starts.push(r); starts.push(loopRow); r = loopRow - PL; continue; } starts.push(r); }
    const uniq = [...new Set(starts)].sort((a, b) => a - b), frames = uniq.map((r0, k) => ({ r0, r1: Math.min(rows, k + 1 < uniq.length ? uniq[k + 1] : rows) }));
    const loopFrame = loopRow >= 0 ? Math.max(0, frames.findIndex(f => f.r0 === loopRow)) : -1;
    const fxCols = IDS.map((id, c) => Math.max(1, ...grid[c].map(x => (x ? x.fx.length : 0))));
    // the tempo map: the speed / groove at each change, and again where the loop starts (a jump back keeps the speed)
    let speedHead = Math.min(31, t16), grooveHead = -1;
    if (!TMs.simple) {
      const SG = CS.tempoSegs(s), put = (r, g) => { if (r >= rows) return; const C = cell(0, r); C.fx.push(g.groove ? 'O' + hex(grooveId(g.groove), 2) : 'F' + hex(Math.min(31, g.t16), 2)); fxCols[0] = Math.max(fxCols[0], C.fx.length); if (g.t16 > 31) warn.add('slow'); };
      if (SG[0].groove) grooveHead = grooveId(SG[0].groove); else speedHead = Math.min(31, SG[0].t16);
      for (let k = 1; k < SG.length; k++) put(SG[k].at, SG[k]);
      if (loopRow > 0 && SG.length > 1 && !SG.some(g => g.at === loopRow)) { let g = SG[0]; for (const x of SG) if (x.at <= loopRow) g = x; put(loopRow, g); if (g.groove && (loopRow - g.at) % g.groove.length) warn.add('loopGroove'); }
    }
    frames.forEach((f, k) => {   // flow control on the first channel's last column
      const last = f.r1 - 1, C = cell(0, last), isEnd = k === frames.length - 1;
      if (isEnd) C.fx.push(loopFrame >= 0 ? 'B' + hex(loopFrame, 2) : 'C00');
      else if (f.r1 - f.r0 < PL) C.fx.push('D00');
      fxCols[0] = Math.max(fxCols[0], C.fx.length);
    });
    for (let c = 0; c < fxCols.length; c++) if (fxCols[c] > 4) { warn.add('fxCols'); fxCols[c] = 4; }
    const text = (C, c) => {
      if (!C) C = { n: '...', i: -1, v: -1, fx: [] };
      const f = []; for (let e = 0; e < fxCols[c]; e++) f.push(C.fx[e] || '...');
      return C.n + ' ' + (C.i >= 0 ? hex(C.i, 2) : '..') + ' ' + (C.v >= 0 ? hex(C.v, 1) : '.') + ' ' + f.join(' ');
    };
    const pats = IDS.map(() => new Map()), order = [];
    frames.forEach(f => {
      order.push(IDS.map((id, c) => {
        const lines = []; for (let r = f.r0; r < f.r1; r++) lines.push(text(grid[c][r], c));
        const key = lines.join('|'); if (!pats[c].has(key)) pats[c].set(key, { id: pats[c].size, lines }); return pats[c].get(key).id;
      }));
    });
    if (pats.some(m => m.size > 256)) warn.add('patterns');
    songsOut.push({ s, PL, order, pats, fxCols, frames, speed: grooveHead >= 0 ? grooveHead : speedHead, groove: grooveHead >= 0, si });
  });
  // sequences, samples, instruments
  out.push('# SEQUENCES block');
  for (const q2 of seqs) out.push(`${q2.mc.padEnd(9)} ${String(q2.type).padStart(3)} ${String(q2.id).padStart(3)} ${String(q2.m.loop).padStart(3)} ${String(q2.m.rel).padStart(3)} ${String(q2.m.set || 0).padStart(3)} : ${q2.m.v.join(' ')}`);
  out.push('', '# DPCM SAMPLES block');
  (proj.samples || []).forEach((sm, k) => {
    const b = sm.data || []; out.push(`DPCMDEF ${String(k).padStart(3)} ${String(b.length).padStart(5)} ${q(sm.name)}`);
    for (let i = 0; i < b.length; i += 32) out.push('DPCM : ' + b.slice(i, i + 32).map(x => hex(x & 255, 2)).join(' '));
  });
  out.push('', '# INSTRUMENTS block');
  finsts.forEach((R, k) => {
    const id = String(k).padStart(3);
    if (R.type === 'INSTVRC7') out.push(`INSTVRC7 ${id} ${String(R.patch).padStart(3)} ${R.custom.map(x => hex(x, 2)).join(' ')} ${q(R.name)}`);
    else if (R.type === 'INSTFDS') {
      out.push(`INSTFDS  ${id} ${R.mod.depth > 0 ? 1 : 0} ${R.mod.rel ? 0 : R.mod.rate | 0} ${R.mod.depth | 0} ${R.mod.delay | 0} ${q(R.name)}`);
      out.push(`FDSWAVE  ${id} : ${R.wave.join(' ')}`, `FDSMOD   ${id} : ${R.mod.tab.join(' ')}`);
      for (const [t, m] of R.fm) out.push(`FDSMACRO ${id} ${t} ${m.loop} ${m.rel} 0 : ${m.v.join(' ')}`);
    } else if (R.type === 'INSTN163') {
      const ws = Math.max(4, R.waves[0].length);
      out.push(`INSTN163 ${id} ${R.seq.map(x => String(x).padStart(3)).join(' ')} ${ws} 0 ${R.waves.length} ${q(R.name)}`);
      R.waves.forEach((w, i) => out.push(`N163WAVE ${id} ${i} : ${w.join(' ')}`));
    } else {
      out.push(`${R.type.padEnd(8)} ${id} ${R.seq.map(x => String(x).padStart(3)).join(' ')} ${q(R.name)}`);
      if (R.dpcm) (proj.samples || []).forEach((sm, i) => { if (i < 96) out.push(`KEYDPCM ${id} ${Math.floor(i / 12)} ${i % 12} ${i} ${sm.rate != null ? sm.rate & 15 : 15} ${sm.loop ? 1 : 0} 0 ${sm.dac != null ? sm.dac : -1}`); });
    }
  });
  out.push('');
  if (grooves.length) {
    out.push('# GROOVES block'); grooves.slice(0, 32).forEach((g, i) => out.push(`GROOVE ${String(i).padStart(3)} ${String(g.length).padStart(3)} : ${g.join(' ')}`)); out.push('');
    const use = songsOut.filter(S => S.groove).map(S => S.si + 1); if (use.length) out.push('USEGROOVE : ' + use.join(' '), '');
    if (grooves.length > 32) warn.add('grooves');
  }
  for (const S of songsOut) {
    out.push('# track HEADER block', `TRACK ${String(S.PL).padStart(3)} ${String(Math.min(31, S.speed)).padStart(3)} 150 ${q(CS.songTitle(S.s))}`, 'COLUMNS : ' + S.fxCols.join(' '), '', '# track FRAMES block');
    S.order.forEach((o, k) => out.push(`ORDER ${hex(k, 2)} : ${o.map(x => hex(x, 2)).join(' ')}`));
    out.push('', '# track PATTERNS block');
    const maxP = Math.max(...S.pats.map(m => m.size));
    for (let p = 0; p < maxP; p++) {
      out.push('PATTERN ' + hex(p, 2));
      const lines = S.pats.map((m, c) => { for (const v of m.values()) if (v.id === p) return v.lines; return null; });
      for (let r = 0; r < S.PL; r++) out.push('ROW ' + hex(r, 2) + ' : ' + lines.map((L, c) => (L && L[r]) || ('... .. . ' + new Array(S.fxCols[c]).fill('...').join(' '))).join(' : '));
    }
    out.push('');
  }
  out.push('# End of export', '');
  return { text: out.join('\n'), warn: [...warn] };
}

CS.ft = { parse, importText, importD, exportText, channels: ftChannels, instIn, instOut, INST_OF, MAC_OF };
})(typeof window !== 'undefined' ? window : globalThis);
