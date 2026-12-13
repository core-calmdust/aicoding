/* CHIP STUDIO — FamiTracker modules (.ftm / .0cc / .dnm) read directly.
   The binary module is turned into the same description the text reader makes (CS.ft.parse), so everything after
   that — the walk through the song, the instruments, the samples, the tempo map — is CS.ft.importD, shared with the
   text import. Written from the file layout of FamiTracker 0.4.x, 0CC-FamiTracker and Dn-FamiTracker
   (files 0x0200 … 0x0450): a header ("FamiTracker Module" or "Dn-FamiTracker Module", a 32-bit version), then
   blocks of a 16-byte name, a 32-bit block version and a 32-bit size, up to "END".
   Read: PARAMS, INFO, HEADER, INSTRUMENTS, SEQUENCES (+ _VRC6 _N163 _N106 _S5B), FRAMES, PATTERNS, DPCM SAMPLES,
   GROOVES, PARAMS_EXTRA (linear pitch, global tuning are noted as not carried). Others (COMMENTS, BOOKMARKS,
   DETUNETABLES, JSON, PARAMS_EMU, …) are skipped by their size. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

// effect numbers → the tracker's letters (0CC order, which the text format and our reader use)
const EFF = ['', 'F', 'B', 'D', 'C', 'E', '3', '', 'H', 'I', '0', '4', '7', 'P', 'G', 'Z', '1', '2', 'V', 'Y', 'Q', 'R', 'A', 'S', 'X',
  'M', 'H', 'I', 'J', 'W', 'H', 'I', 'J', 'W', 'H', 'I', 'L', 'O', 'T', 'Z', 'E', 'Z', '=', 'K', 'N'];
// FamiTracker 0.5.0 beta and Dn-FamiTracker store the later effects in another order than 0CC: file number → 0CC number
const FROM_050 = (() => { const f = EFF.map((_, i) => i); for (const [a, b] of [[33, 36], [34, 37], [35, 38], [36, 39], [37, 40], [38, 41], [39, 33], [40, 34], [41, 35]]) f[a] = b; return f; })();
const NOTE = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
const SND = { VRC6: 1, VRC7: 2, FDS: 4, MMC5: 8, N163: 16, '5B': 32 };
const INST_T = [null, 'INST2A03', 'INSTVRC6', 'INSTVRC7', 'INSTFDS', 'INSTN163', 'INSTS5B'];
const MAC_T = { INST2A03: 'MACRO', INSTVRC6: 'MACROVRC6', INSTN163: 'MACRON163', INSTS5B: 'MACROS5B' };
const hx = (n, w) => n.toString(16).toUpperCase().padStart(w, '0');

function fail(msg) { const e = new Error(msg); e.ftm = true; throw e; }

// a little-endian reader over one block
function Reader(u8, pos, end) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const need = n => { if (pos + n > end) fail('FTM: block ends early'); };
  return {
    get pos() { return pos; }, done: () => pos >= end, left: () => end - pos,
    u8() { need(1); return u8[pos++]; },
    s8() { need(1); return dv.getInt8(pos++); },
    i32() { need(4); const v = dv.getInt32(pos, true); pos += 4; return v; },
    bytes(n) { need(n); const b = u8.subarray(pos, pos + n); pos += n; return b; },
    str(n) { const b = this.bytes(n); let s = ''; for (const c of b) { if (!c) break; s += String.fromCharCode(c); } return dec(s); },
    cstr() { let s = ''; while (pos < end) { const c = u8[pos++]; if (!c) break; s += String.fromCharCode(c); } return dec(s); },
  };
}
// names are stored as the tracker's 8-bit text: take them as UTF-8 where that works, else as Latin-1
function dec(s) { try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }

function read(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const head = String.fromCharCode(...u8.subarray(0, 21));
  let p, dn = false;
  if (head.startsWith('FamiTracker Module')) p = 18;
  else if (head.startsWith('Dn-FamiTracker Module')) { p = 21; dn = true; }
  else fail('FTM: not a FamiTracker module');
  const ver = (u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 16) | (u8[p + 3] << 24)) & 0xFFFF; p += 4;
  if (ver < 0x0200) fail('FTM: module version ' + hx(ver, 4) + ' is too old (re-save it in FamiTracker)');
  if (ver > 0x0450) fail('FTM: module version ' + hx(ver, 4) + ' is newer than this reader knows');

  const D = { title: '', author: '', copyright: '', machine: 0, rate: 0, exp: 0, n163: 0, split: 32, macros: {}, dpcm: [], insts: {}, tracks: [], grooves: {}, useGroove: new Set(), warn: [] };
  const M = { chans: 5, speed1: 6, fxCols: [], fxConv: ver < 0x450 || dn };
  // blocks can come in any order the tracker wrote them; keep the raw ones and read in the order they depend on
  const blocks = {};
  while (p + 24 <= u8.length) {
    let id = ''; for (let i = 0; i < 16; i++) { const c = u8[p + i]; if (!c) break; id += String.fromCharCode(c); }
    if (id === 'END' || id === '') break;
    const dv = new DataView(u8.buffer, u8.byteOffset + p + 16, 8), bv = dv.getInt32(0, true), size = dv.getUint32(4, true);
    p += 24; if (size > 50000000 || p + size > u8.length) fail('FTM: broken block ' + id);
    const at = p; (blocks[id] || (blocks[id] = [])).push({ v: bv, r: () => Reader(u8, at, at + size) }); p += size;
  }
  const blk = id => (blocks[id] || [])[0];
  // every block read must end exactly at its size: what is left over (or missing) means the layout was misread
  const used = {};
  const run = (id, fn) => { const b = blk(id); if (!b) return; const r = b.r(); fn(r, b.v); used[id] = { v: b.v, left: r.left() }; };

  run('PARAMS', (r, v) => {
    if (v === 1) M.speed1 = r.i32(); else D.exp = r.u8();
    M.chans = r.i32(); D.machine = r.i32();
    if (v >= 7) { const type = r.i32(), rate = r.i32(); if (type === 1 && rate) D.rate = Math.round(1000000 / rate); }
    else D.rate = r.i32();
    if (v > 2) r.i32();                 // vibrato style (ours is the new one)
    if (v >= 9) r.i32();                // sweep reset
    if (v > 3 && v <= 6) { r.i32(); r.i32(); }   // row highlights
    if (M.chans === 5) D.exp = 0;
    if (v >= 5 && (D.exp & SND.N163)) D.n163 = r.i32();
    D.split = v >= 6 ? r.i32() : 21;
    if (v >= 8 && r.left() >= 2) { if (r.s8() || r.s8()) D.warn.push('tuning'); }   // global tuning (later files keep it in PARAMS_EXTRA too)
  });
  if (D.rate === 60 || D.rate === 50) D.rate = 0;
  run('INFO', r => { D.title = r.str(32); D.author = r.str(32); D.copyright = r.str(32); });
  run('PARAMS_EXTRA', (r, v) => { if (r.i32()) D.warn.push('linear'); if (v >= 2 && (r.s8() || r.s8())) D.warn.push('tuning'); });
  run('TUNING', (r, v) => { if (v === 1 && (r.s8() || r.s8())) D.warn.push('tuning'); });
  if (blk('DETUNETABLES')) D.warn.push('detune');

  // channel order (the tracker's, as in the text format) and which one is the noise
  const nN = (D.exp & SND.N163) ? Math.max(1, Math.min(8, D.n163 || 1)) : 0;
  const kinds = ['2A03', '2A03', '2A03', 'noise', 'dpcm'];
  if (D.exp & SND.VRC6) kinds.push('VRC6', 'VRC6', 'VRC6');
  if (D.exp & SND.MMC5) kinds.push('MMC5', 'MMC5');
  for (let i = 0; i < nN; i++) kinds.push('N163');
  if (D.exp & SND.FDS) kinds.push('FDS');
  if (D.exp & SND.VRC7) for (let i = 0; i < 6; i++) kinds.push('VRC7');
  if (D.exp & SND['5B']) kinds.push('5B', '5B', '5B');
  const NCH = M.chans;
  if (NCH !== kinds.length) D.warn.push('chans');

  let nTracks = 1;
  run('HEADER', (r, v) => {
    if (v === 1) { for (let c = 0; c < NCH; c++) { r.u8(); M.fxCols[c] = [r.u8()]; } return; }
    nTracks = r.u8() + 1; const names = [];
    if (v >= 3) for (let t = 0; t < nTracks; t++) names.push(r.cstr());
    for (let c = 0; c < NCH; c++) { r.u8(); M.fxCols[c] = []; for (let t = 0; t < nTracks; t++) M.fxCols[c][t] = r.u8(); }
    if (v >= 4) for (let t = 0; t < nTracks; t++) { r.u8(); r.u8(); }   // row highlights per song
    M.names = names;
  });
  for (let t = 0; t < nTracks; t++) D.tracks.push({ len: 64, speed: 6, tempo: D.machine === 1 ? 125 : 150, name: (M.names && M.names[t]) || (nTracks > 1 ? 'Song ' + (t + 1) : 'Song'), cols: [], orders: [], pats: {} });
  if (D.tracks[0]) D.tracks[0].cols = M.fxCols.map(x => (x[0] | 0) + 1);
  D.tracks.forEach((T, t) => { T.cols = M.fxCols.map(x => (x[t] | 0) + 1); });

  // sequences: the 2A03 block's layout changed with its versions; the expansion ones keep loop / release / setting inline
  const seqStore = (key, type, idx, s) => { D.macros[key + ':' + type + ':' + idx] = s; };
  run('SEQUENCES', (r, v) => {
    const n = r.i32();
    if (v < 3) {
      // the oldest layout: (length, value) pairs, no loop — unrolled here as plain steps
      for (let i = 0; i < n; i++) {
        const idx = r.i32(), type = v === 2 ? r.i32() : 0, cnt = r.u8(), vals = [];
        for (let j = 0; j < cnt; j++) { const val = r.s8(), len = r.u8(); for (let k = 0; k <= len && vals.length < 252; k++) vals.push(val); }
        seqStore('MACRO', type, idx, { v: vals, loop: -1, rel: -1, set: 0 });
      }
      return;
    }
    const list = [];
    for (let i = 0; i < n; i++) {
      const idx = r.i32(), type = r.i32(), cnt = r.u8(); let loop = r.i32(); if (loop === cnt) loop = -1;
      let rel = -1, set = 0; if (v === 4) { rel = r.i32(); set = r.i32(); }
      const vals = []; for (let j = 0; j < cnt; j++) vals.push(r.s8());
      const s = { v: vals, loop, rel, set }; list.push(s); seqStore('MACRO', type, idx, s);
    }
    if (v === 5) {
      // this version wrote release / setting for every slot (64 × 5), filled or not
      for (let i = 0; i < 64; i++) for (let t = 0; t < 5; t++) { const rel = r.i32(), set = r.i32(), s = D.macros['MACRO:' + t + ':' + i]; if (s && s.v.length) { s.rel = rel; s.set = set; } }
    } else if (v >= 6) for (const s of list) { s.rel = r.i32(); s.set = r.i32(); }
  });
  run('SEQUENCES_VRC6', (r, v) => {
    const n = r.i32(), list = [];
    for (let i = 0; i < n; i++) {
      const idx = r.i32(), type = r.i32(), cnt = r.u8(), loop = r.i32(); let rel = -1, set = 0;
      if (v === 4) { rel = r.i32(); set = r.i32(); }
      const vals = []; for (let j = 0; j < cnt; j++) vals.push(r.s8());
      const s = { v: vals, loop, rel, set }; list.push(s); seqStore('MACROVRC6', type, idx, s);
    }
    if (v === 5) { for (let i = 0; i < 64; i++) for (let t = 0; t < 5; t++) { const rel = r.i32(), set = r.i32(), s = D.macros['MACROVRC6:' + t + ':' + i]; if (s && s.v.length) { s.rel = rel; s.set = set; } } }
    else if (v >= 6) for (const s of list) { s.rel = r.i32(); s.set = r.i32(); }
  });
  const inlineSeq = key => (r) => {
    const n = r.i32();
    for (let i = 0; i < n; i++) {
      const idx = r.i32(), type = r.i32(), cnt = r.u8(), loop = r.i32(), rel = r.i32(), set = r.i32();
      const vals = []; for (let j = 0; j < cnt; j++) vals.push(r.s8());
      seqStore(key, type, idx, { v: vals, loop, rel, set });
    }
  };
  run('SEQUENCES_N163', inlineSeq('MACRON163')); run('SEQUENCES_N106', inlineSeq('MACRON163'));
  run('SEQUENCES_S5B', inlineSeq('MACROS5B'));

  run('INSTRUMENTS', (r, v) => {
    const n = r.i32();
    for (let i = 0; i < n; i++) {
      const idx = r.i32(), tp = INST_T[r.u8()]; if (!tp) fail('FTM: unknown instrument type');
      const I = { type: tp };
      const seqs = () => { r.i32(); const s = []; for (let k = 0; k < 5; k++) { const on = r.u8(), ix = r.u8(); s.push(on ? ix : -1); } return s; };
      if (tp === 'INST2A03') {
        I.seq = seqs(); I.keys = [];
        const key = (oct, note) => {
          const smp = r.u8(), pitch = r.u8(), delta = v > 5 ? r.s8() : -1;
          if (smp > 0 && smp <= 64) I.keys.push({ oct, note, sample: smp - 1, pitch: pitch & 15, loop: (pitch & 0x80) ? 1 : 0, lp: 0, delta: delta >= 0 ? delta : -1 });
        };
        if (v >= 7) { const c = r.i32(); for (let k = 0; k < c; k++) { const nt = r.u8(); key(Math.floor(nt / 12), nt % 12); } }
        else { const octs = v === 1 ? 6 : 8; for (let o = 0; o < octs; o++) for (let k = 0; k < 12; k++) key(o, k); }
      } else if (tp === 'INSTVRC6' || tp === 'INSTS5B') I.seq = seqs();
      else if (tp === 'INSTN163') {
        I.seq = seqs(); I.wsize = r.i32(); I.wpos = r.i32(); if (v >= 8) r.i32(); I.wcount = r.i32(); I.waves = [];
        for (let w = 0; w < I.wcount; w++) { const a = []; for (let k = 0; k < I.wsize; k++) a.push(r.u8() & 15); I.waves.push(a); }
      } else if (tp === 'INSTVRC7') { I.patch = r.i32() & 15; I.custom = []; for (let k = 0; k < 8; k++) I.custom.push(r.u8()); }
      else if (tp === 'INSTFDS') {
        I.wave = []; for (let k = 0; k < 64; k++) I.wave.push(r.u8() & 63);
        I.modtab = []; for (let k = 0; k < 32; k++) I.modtab.push(r.u8() & 7);
        const speed = r.i32(), depth = r.i32(), delay = r.i32();
        I.mod = { on: 1, speed, depth, delay }; I.fm = {};
        for (let k = 0; k < 3; k++) {
          if (v <= 2 && k === 2) break;
          const cnt = r.u8(), loop = r.i32(), rel = r.i32(), set = r.i32(), vals = [];
          for (let j = 0; j < cnt; j++) vals.push(r.s8());
          if (k === 0 && v <= 3) for (let j = 0; j < vals.length; j++) vals[j] *= 2;   // older files counted the FDS volume 0–15
          if (cnt) I.fm[k] = { v: vals, loop, rel, set };
        }
      }
      const nl = r.i32(); I.name = r.str(Math.max(0, Math.min(nl, 128)));
      D.insts[idx] = I;
    }
  });

  run('FRAMES', (r, v) => {
    if (v === 1) {
      const nf = r.i32(), nc = r.i32(), T = D.tracks[0];
      T.speed = M.speed1 < 20 ? M.speed1 : 6; if (M.speed1 >= 20) T.tempo = M.speed1;
      for (let f = 0; f < nf; f++) { const o = []; for (let c = 0; c < nc; c++) o.push(r.u8()); T.orders[f] = o; }
      return;
    }
    for (let t = 0; t < nTracks; t++) {
      const T = D.tracks[t], nf = r.i32(), speed = r.i32();
      if (v >= 3) { T.tempo = r.i32(); T.speed = speed; } else if (speed < 20) T.speed = speed; else { T.tempo = speed; T.speed = 6; }
      T.len = r.i32();
      for (let f = 0; f < nf; f++) { const o = []; for (let c = 0; c < NCH; c++) o.push(r.u8()); T.orders[f] = o; }
    }
  });

  run('PATTERNS', (r, v) => {
    if (v === 1) D.tracks[0].len = r.i32();
    while (!r.done()) {
      const t = v > 1 ? r.i32() : 0, ch = r.i32(), pat = r.i32(), items = r.i32(), T = D.tracks[t];
      if (!T) fail('FTM: pattern for a missing song');
      const P = T.pats[pat] || (T.pats[pat] = {});
      const nfx = ver === 0x0200 ? 1 : v >= 6 ? 4 : ((M.fxCols[ch] || [])[t] | 0) + 1;
      for (let i = 0; i < items; i++) {
        const row = (ver === 0x0200 || v >= 6) ? r.u8() : r.i32();
        const note = r.u8(), oct = r.u8(), inst = r.u8(); let vol = r.u8();
        const fx = [];
        for (let k = 0; k < nfx; k++) {
          let e = r.u8();
          if (e) { let x = r.u8(); if (v < 3) { if (e === 7) { e = 6; x = 0; } else if (e === 6 && x < 0xFF) x++; } fx.push([e, x]); }
          else { if (v < 6) r.u8(); fx.push(null); }
        }
        if (ver === 0x0200) { if (fx[0] && fx[0][0] === 1 && fx[0][1] < 20) fx[0][1]++; vol = vol === 0 ? 0x10 : ((vol - 1) & 15); }
        const kind = kinds[ch];
        const cell = [];
        // note
        if (note >= 1 && note <= 12) cell.push(kind === 'noise' ? hx((note - 1 + oct * 12) & 15, 1) + '-#' : NOTE[note - 1] + oct);
        else if (note === 13) cell.push('===');
        else if (note === 14) cell.push('---');
        else if (note === 15) cell.push('^-' + oct);
        else cell.push('...');
        cell.push(inst === 0xFF ? '&&' : inst >= 64 ? '..' : hx(inst, 2));
        cell.push(vol >= 16 ? '.' : hx(vol, 1));
        for (const f of fx) {
          if (!f) { cell.push('...'); continue; }
          let [e, x] = f;
          if (M.fxConv && e < FROM_050.length) e = FROM_050[e];
          if (kind === 'N163' && e === 19) e = 39;                // Y on the N163 is its wave buffer (Z)
          if (v === 3 && kind === 'VRC7' && (e === 16 || e === 17)) e = 33 - e;   // an old file's VRC7 slide direction
          if (v === 3 && kind === 'FDS' && e === 13 && x !== 0x80) x = (0x100 - x) & 0xFF;
          const L = EFF[e]; cell.push(L ? L + hx(x, 2) : '...');
        }
        if (cell.some(x => x !== '...' && x !== '..' && x !== '.')) (P[ch] || (P[ch] = {}))[row] = cell;
      }
    }
  });

  run('DPCM SAMPLES', r => {
    const n = r.u8();
    for (let i = 0; i < n; i++) {
      const idx = r.u8(), nl = r.i32(), name = r.str(Math.max(0, Math.min(nl, 256))), size = r.i32();
      const data = Array.from(r.bytes(Math.max(0, size)));
      D.dpcm[idx] = { size: data.length, name: name || 'Sample ' + idx, data };
    }
  });

  run('GROOVES', r => {
    const n = r.u8();
    for (let i = 0; i < n; i++) { const idx = r.u8(), sz = r.u8(), a = []; for (let k = 0; k < sz; k++) a.push(r.u8()); D.grooves[idx] = a; }
    const nt = r.u8(); for (let t = 0; t < nt; t++) if (r.u8() === 1) D.useGroove.add(t);
  });

  D.blocks = Object.keys(blocks).map(id => id + ' v' + blocks[id][0].v + (used[id] ? (used[id].left ? ' LEFT ' + used[id].left : '') : ' (skipped)'));
  D.ftmVersion = ver; D.dn = dn;
  return D;
}

// .ftm bytes → { proj, warn } (the text import's answer)
function importFtm(buf) { return CS.ft.importD(read(buf)); }

CS.ftm = { read, importFtm };
})(typeof window !== 'undefined' ? window : globalThis);
