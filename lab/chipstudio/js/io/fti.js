/* CHIP STUDIO — FamiTracker instrument files (.fti, version 2.4, what FamiTracker 0.4.6 and Dn-FamiTracker write).
     "FTI" "2.4", type (1 2A03 · 2 VRC6 · 3 VRC7 · 4 FDS · 5 N163 · 6 S5B), name (i32 length + bytes), then:
     2A03 / VRC6 / N163 / S5B: 5 macros (u8 on; i32 count, loop, release, setting; count × s8)
       2A03 adds the DPCM keys (i32 n; note+1, sample+1, pitch, delta) and their samples (i32 n; index, name, size, data)
       N163 adds i32 wave size, position, count and the waves (count × size bytes)
     VRC7: i32 patch, 8 custom bytes · FDS: 64 wave bytes, 32 modulation bytes, i32 speed, depth, delay, 3 macros
   Reading goes through the tracker importer's instIn, writing through the exporter's instOut, so a .fti and a module
   carry an instrument the same way. One .fti is one zone: the zone being edited is written. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const TYPES = [null, 'INST2A03', 'INSTVRC6', 'INSTVRC7', 'INSTFDS', 'INSTN163', 'INSTS5B'];
// the family an instrument of a tracker type becomes, when the channel being edited does not take it
const FAM_OF = { INST2A03: 'pulse', INSTVRC6: 'vpulse', INSTVRC7: 'fm', INSTFDS: 'fds', INSTN163: 'n163', INSTS5B: 'ay' };
const TAKES = { INST2A03: ['pulse', 'tri', 'noise', 'mpulse'], INSTVRC6: ['vpulse', 'saw'], INSTVRC7: ['fm'], INSTFDS: ['fds'], INSTN163: ['n163'], INSTS5B: ['ay'] };

function reader(u) {
  let p = 0; const need = n => { if (p + n > u.length) throw new Error('FTI: the file is cut off'); };
  return {
    u8() { need(1); return u[p++]; }, s8() { need(1); const v = u[p++]; return v > 127 ? v - 256 : v; },
    i32() { need(4); const v = u[p] | u[p + 1] << 8 | u[p + 2] << 16 | u[p + 3] << 24; p += 4; return v; },
    bytes(n) { need(n); const b = u.slice(p, p + n); p += n; return b; },
    str(n) { const b = this.bytes(n); let s = ''; for (const c of b) s += String.fromCharCode(c); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } },
  };
}

/* bytes → { inst, samples: [our samples from its DPCM keys], type, warn: [...] }. kind: the channel being edited */
function read(u, kind) {
  const r = reader(u instanceof Uint8Array ? u : new Uint8Array(u));
  if (String.fromCharCode(r.u8(), r.u8(), r.u8()) !== 'FTI') throw new Error('FTI: not a FamiTracker instrument');
  const vs = String.fromCharCode(r.u8(), r.u8(), r.u8()), m = /^(\d)\.(\d)$/.exec(vs); if (!m) throw new Error('FTI: unknown version ' + vs);
  const ver = +m[1] * 10 + +m[2]; if (ver < 20) throw new Error('FTI: version ' + vs + ' is too old'); if (ver > 25) throw new Error('FTI: version ' + vs + ' is newer than this reader');
  const type = TYPES[r.u8() || 1]; if (!type) throw new Error('FTI: unknown instrument type');
  const nl = r.i32(); if (nl < 0 || nl > 256) throw new Error('FTI: broken name'); const name = r.str(nl);
  const D = { macros: {}, dpcm: [] }, S = { type, name }, mc = CS.ft.MAC_OF[type];
  const macro = (withCount) => {
    const n = withCount ? r.i32() : r.i32(); if (n < 0 || n > 255) throw new Error('FTI: broken macro');
    const loop = r.i32(), rel = ver > 20 ? r.i32() : -1, set = ver >= 22 ? r.i32() : 0, v = [];
    for (let k = 0; k < n; k++) v.push(r.s8());
    return { v, loop: loop >= 0 && loop < n ? loop : -1, rel: rel >= 0 && rel < n ? rel : -1, set };
  };
  if (mc) {
    S.seq = [-1, -1, -1, -1, -1];
    const nseq = r.u8(); if (nseq > 5) throw new Error('FTI: broken macros');
    for (let t = 0; t < nseq; t++) if (r.u8() === 1) { D.macros[mc + ':' + t + ':0'] = macro(); S.seq[t] = 0; }
  }
  const samples = [];
  if (type === 'INST2A03') {
    const nk = r.i32(); if (nk < 0 || nk > 96) throw new Error('FTI: broken DPCM keys');
    S.keys = [];
    for (let k = 0; k < nk; k++) { const note = r.u8() - 1, smp = r.u8(), pitch = r.u8(), delta = ver >= 24 ? r.s8() : -1; if (smp > 0) S.keys.push({ oct: Math.floor(note / 12), note: note % 12, sample: smp - 1, pitch: pitch & 15, loop: (pitch & 0x80) ? 1 : 0, delta }); }
    const ns = r.i32(); if (ns < 0 || ns > 64) throw new Error('FTI: broken DPCM samples');
    for (let k = 0; k < ns; k++) { const ix = r.i32(), l = r.i32(); const nm = r.str(Math.max(0, Math.min(l, 256))); const sz = r.i32(); if (sz < 0 || sz > 0x10000) throw new Error('FTI: broken DPCM sample'); D.dpcm[ix] = { name: nm, data: Array.from(r.bytes(sz)) }; }
    // each key's (sample, pitch, loop, delta) as one of our samples (the DPCM row plays samples, not keys)
    const seen = new Map();
    for (const k of S.keys) { const src = D.dpcm[k.sample]; if (!src) continue; const key = [k.sample, k.pitch, k.loop, k.delta].join(); if (seen.has(key)) continue; seen.set(key, 1);
      const s = { name: src.name + (k.pitch !== 15 ? ' ' + k.pitch : ''), data: src.data.slice(), rate: k.pitch, loop: !!k.loop }; if (k.delta >= 0) s.dac = k.delta; samples.push(s); }
  } else if (type === 'INSTN163') {
    const size = r.i32(), pos = r.i32(); if (ver >= 25) r.i32(); const cnt = r.i32();
    if (size < 4 || size > 240 || cnt < 1 || cnt > 64) throw new Error('FTI: broken N163 waves');
    S.wpos = pos; S.waves = []; for (let w = 0; w < cnt; w++) S.waves.push(Array.from(r.bytes(size), x => x & 15));
  } else if (type === 'INSTVRC7') { S.patch = r.i32() & 15; S.custom = Array.from(r.bytes(8)); }
  else if (type === 'INSTFDS') {
    S.wave = Array.from(r.bytes(64), x => x & 63); S.modtab = Array.from(r.bytes(32), x => x & 7);
    const speed = r.i32(), depth = r.i32(), delay = r.i32(); S.mod = { on: depth > 0 || speed > 0 ? 1 : 0, speed, depth, delay }; S.fm = {};   // the tracker always carries a modulator; one at rest is none
    for (let k = 0; k < 3; k++) { const s = macro(true); if (k === 0 && ver <= 22) s.v = s.v.map(x => x * 2); if (s.v.length) S.fm[k] = s; }
  }
  const take = TAKES[type].includes(kind) ? kind : FAM_OF[type] === 'pulse' ? 'pulse' : TAKES[type][0];
  const warn = new Set(), inst = CS.ft.instIn(D, S, take, warn, 0);
  inst.kind = CS.famOf(take); inst.name = name || 'FTI';
  return { inst, samples, type, warn: [...warn] };
}

function writer() {
  const out = [];
  return { out, u8(v) { out.push(v & 255); }, i32(v) { out.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255); },
    str(s) { const b = unescape(encodeURIComponent(s)); this.i32(b.length); for (let i = 0; i < b.length; i++) out.push(b.charCodeAt(i)); } };
}
/* our instrument (one zone, li) for a channel → { file: Uint8Array, type, warn } */
function write(I, li, ch) {
  const seqs = [null, null, null, null, null], warn = new Set();
  const R = CS.ft.instOut(I, li, ch, (mc, t, m) => { seqs[t] = m; return 0; }, warn);
  const w = writer(), type = TYPES.indexOf(R.type);
  'FTI2.4'.split('').forEach(c => w.u8(c.charCodeAt(0))); w.u8(type);
  const name = I.layers.length > 1 ? R.name : I.name; w.str(name.slice(0, 60));
  const mac = (m, withByteCount) => { const v = m.v.slice(0, 254); w.i32(v.length); w.i32(m.loop >= 0 && m.loop < v.length ? m.loop : -1); w.i32(m.rel >= 0 && m.rel < v.length ? m.rel : -1); w.i32(m.set || 0); for (const x of v) w.u8(x); };
  if (CS.ft.MAC_OF[R.type]) { w.u8(5); for (let t = 0; t < 5; t++) { if (R.seq[t] >= 0 && seqs[t]) { w.u8(1); mac(seqs[t]); } else w.u8(0); } }
  if (R.type === 'INST2A03') { w.i32(0); w.i32(0); }
  else if (R.type === 'INSTN163') { const W = R.waves, sz = Math.max(4, Math.min(240, W[0].length)); w.i32(sz); w.i32(0); w.i32(W.length); for (const wave of W) for (let k = 0; k < sz; k++) w.u8(wave[k] | 0); }
  else if (R.type === 'INSTVRC7') { w.i32(R.patch); for (let k = 0; k < 8; k++) w.u8(R.custom[k] | 0); }
  else if (R.type === 'INSTFDS') {
    for (let k = 0; k < 64; k++) w.u8(R.wave[k] | 0); const tab = R.mod.tab || CS.FDS_MOD; for (let k = 0; k < 32; k++) w.u8(tab[k] | 0);
    w.i32(R.mod.rate | 0); w.i32(R.mod.depth | 0); w.i32(R.mod.delay | 0);
    const fm = {}; for (const [k, m] of R.fm) fm[k] = m; for (let k = 0; k < 3; k++) mac(fm[k] || { v: [], loop: -1, rel: -1 });
  }
  if (I.layers.length > 1) warn.add('ftiZone');
  return { file: Uint8Array.from(w.out), type: R.type, warn: [...warn] };
}
CS.fti = { read, write, TYPES };
})(typeof globalThis !== 'undefined' ? globalThis : this);
