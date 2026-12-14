/* CHIP STUDIO — video containers for the video export: what the browser's encoders (WebCodecs) give, put in a file.
   MP4: H.264 + AAC (or Opus where the browser has no AAC encoder), the index (moov) first so it plays while loading.
   WebM: VP9 + Opus, a cluster at each key frame, with cues so a player can seek.
   Each takes { w, h, fps, video: { codec, desc, chunks: [{ data, ts (µs), key }] },
                audio: { codec: 'aac' | 'opus', sr, ch, desc, chunks: [{ data, ts (µs), dur (µs) }] }, dur (µs) }
   and returns the file as a list of Uint8Array parts (for a Blob, so a long video is never copied into one array). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

/* ---------- MP4 (ISO BMFF) ---------- */
const u8 = a => Uint8Array.from(a);
const be32 = v => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const be16 = v => [(v >> 8) & 255, v & 255];
const fourcc = s => [...s].map(c => c.charCodeAt(0));
function cat(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return o; }
function box(type, ...body) { const b = cat(body.map(x => x instanceof Uint8Array ? x : u8(x))); return cat([u8(be32(b.length + 8)), u8(fourcc(type)), b]); }
const full = (type, ver, flags, ...body) => box(type, [ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...body);
const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].flatMap(be32);

// runs of equal values: [[count, value], ...]
function runs(a) { const r = []; for (const v of a) { const l = r[r.length - 1]; if (l && l[1] === v) l[0]++; else r.push([1, v]); } return r; }
// an MPEG-4 descriptor: tag, length in the 4-byte form, body
const desc = (tag, body) => [tag, 0x80 | ((body.length >> 21) & 127), 0x80 | ((body.length >> 14) & 127), 0x80 | ((body.length >> 7) & 127), body.length & 127, ...body];
// WebCodecs gives Opus's description as the Ogg "OpusHead" (little-endian); MP4 carries it as dOps (big-endian)
function opusHead(d, ch, sr) {
  if (d && d.length >= 19 && String.fromCharCode(...d.slice(0, 8)) === 'OpusHead') return { ch: d[9], pre: d[10] | d[11] << 8, sr: d[12] | d[13] << 8 | d[14] << 16 | d[15] << 24, gain: (d[16] | d[17] << 8) << 16 >> 16, fam: d[18], rest: d.slice(19) };
  return { ch, pre: 312, sr, gain: 0, fam: 0, rest: new Uint8Array(0) };
}

function mp4(o) {
  const V = o.video, A = o.audio, VT = 90000, MT = 1000, fdur = Math.round(VT / o.fps);
  // video: decode order is the order the encoder gave; a presentation time out of that order needs ctts
  const vpts = V.chunks.map(c => Math.round(c.ts * VT / 1e6)), sorted = vpts.slice().sort((a, b) => a - b);
  const vdts = sorted.map((t, i) => t), voff = vpts.map((t, i) => t - vdts[i]), reorder = voff.some(x => x);
  const vdel = vdts.map((t, i) => i + 1 < vdts.length ? vdts[i + 1] - t : fdur);
  const vdurT = vdts.length ? vdts[vdts.length - 1] + fdur - vdts[0] : 0;
  const atk = A ? A.sr : 48000, adel = A ? A.chunks.map(c => Math.max(1, Math.round(c.dur * atk / 1e6))) : [];
  const adurT = adel.reduce((s, x) => s + x, 0);
  const op = A && A.codec === 'opus' ? opusHead(A.desc, A.ch, A.sr) : null;
  const durMs = Math.round(Math.max(vdurT / VT, A ? (adurT - (op ? op.pre : 0)) / atk : 0) * MT);
  const vsizes = V.chunks.map(c => c.data.length), asizes = A ? A.chunks.map(c => c.data.length) : [];
  // the media interleaved by time in about half-second chunks, so a player streams both tracks evenly
  const order = []; { let i = 0, j = 0; const at = c => c.ts;
    while (i < V.chunks.length || j < (A ? A.chunks.length : 0)) {
      const tv = i < V.chunks.length ? vdts[i] / VT * 1e6 : Infinity, ta = A && j < A.chunks.length ? at(A.chunks[j]) : Infinity;
      if (tv <= ta) { const s = i; let e = i, t0 = tv; while (e < V.chunks.length && vdts[e] / VT * 1e6 < t0 + 5e5) e++; order.push(['v', s, e]); i = e; }
      else { const s = j; let e = j; const t0 = ta; while (e < A.chunks.length && at(A.chunks[e]) < t0 + 5e5) e++; order.push(['a', s, e]); j = e; }
    } }
  const build = (vco, aco) => {
    const stco = offs => full('stco', 0, 0, be32(offs.length), offs.flatMap(be32));
    const stsc = list => { const r = []; let last = -1; list.forEach((n, k) => { if (n !== last) { r.push(...be32(k + 1), ...be32(n), ...be32(1)); last = n; } }); return full('stsc', 0, 0, be32(r.length / 12), r); };
    const vch = order.filter(x => x[0] === 'v'), ach = order.filter(x => x[0] === 'a');
    const avc = cat([u8([0, 0, 0, 0, 0, 0, 0, 1, ...new Array(16).fill(0), ...be16(o.w), ...be16(o.h), ...be32(0x00480000), ...be32(0x00480000), 0, 0, 0, 0, 0, 1]),
      u8([V.name ? V.name.length : 0, ...(V.name ? fourcc(V.name) : []), ...new Array(31 - (V.name ? V.name.length : 0)).fill(0)]), u8([0, 0x18, 0xFF, 0xFF])]);
    const vstsd = full('stsd', 0, 0, be32(1), box('avc1', avc, box('avcC', V.desc)));
    const vtrak = box('trak',
      full('tkhd', 0, 3, be32(0), be32(0), be32(1), be32(0), be32(Math.round(vdurT / VT * MT)), new Array(8).fill(0), be16(0), be16(0), be16(0), be16(0), MATRIX, be32(o.w << 16), be32(o.h << 16)),
      box('mdia', full('mdhd', 0, 0, be32(0), be32(0), be32(VT), be32(vdurT), be16(0x55C4), be16(0)),
        full('hdlr', 0, 0, be32(0), fourcc('vide'), new Array(12).fill(0), fourcc('VideoHandler'), [0]),
        box('minf', full('vmhd', 0, 1, new Array(8).fill(0)), box('dinf', full('dref', 0, 0, be32(1), full('url ', 0, 1))),
          box('stbl', vstsd, full('stts', 0, 0, be32(runs(vdel).length), runs(vdel).flatMap(([n, v]) => [...be32(n), ...be32(v)])),
            reorder ? full('ctts', 1, 0, be32(runs(voff).length), runs(voff).flatMap(([n, v]) => [...be32(n), ...be32(v | 0)])) : new Uint8Array(0),
            full('stss', 0, 0, be32(V.chunks.filter(c => c.key).length), V.chunks.flatMap((c, k) => c.key ? be32(k + 1) : [])),
            stsc(vch.map(x => x[2] - x[1])), full('stsz', 0, 0, be32(0), be32(vsizes.length), vsizes.flatMap(be32)), stco(vco)))));
    let atrak = new Uint8Array(0);
    if (A) {
      const ase = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, ...be16(A.ch), ...be16(16), 0, 0, 0, 0, ...be32(Math.min(65535, A.sr) << 16)];
      let entry;
      if (op) entry = box('Opus', ase, box('dOps', [0, op.ch, ...be16(op.pre), ...be32(op.sr), ...be16(op.gain & 0xFFFF), op.fam], op.rest));
      else {
        const asc = A.desc && A.desc.length ? [...A.desc] : [0x11, 0x90];   // AAC-LC 48 kHz stereo when the encoder gives none
        const avgBr = Math.round(asizes.reduce((s, x) => s + x, 0) * 8 / Math.max(1e-3, adurT / atk));
        const dcd = desc(0x04, [0x40, 0x15, 0, 0x18, 0, ...be32(avgBr * 2), ...be32(avgBr), ...desc(0x05, asc)]);
        entry = box('mp4a', ase, full('esds', 0, 0, desc(0x03, [0, 2, 0, ...dcd, ...desc(0x06, [2])])));
      }
      // Opus starts with pre-skip samples that are not played: the edit list leaves them out
      const edts = op ? box('edts', full('elst', 0, 0, be32(1), be32(Math.round((adurT - op.pre) / atk * MT)), be32(op.pre), be16(1), be16(0))) : new Uint8Array(0);
      atrak = box('trak',
        full('tkhd', 0, 3, be32(0), be32(0), be32(2), be32(0), be32(Math.round(adurT / atk * MT)), new Array(8).fill(0), be16(0), be16(1), be16(0x0100), be16(0), MATRIX, be32(0), be32(0)),
        edts,
        box('mdia', full('mdhd', 0, 0, be32(0), be32(0), be32(atk), be32(adurT), be16(0x55C4), be16(0)),
          full('hdlr', 0, 0, be32(0), fourcc('soun'), new Array(12).fill(0), fourcc('SoundHandler'), [0]),
          box('minf', full('smhd', 0, 0, be16(0), be16(0)), box('dinf', full('dref', 0, 0, be32(1), full('url ', 0, 1))),
            box('stbl', full('stsd', 0, 0, be32(1), entry), full('stts', 0, 0, be32(runs(adel).length), runs(adel).flatMap(([n, v]) => [...be32(n), ...be32(v)])),
              stsc(ach.map(x => x[2] - x[1])), full('stsz', 0, 0, be32(0), be32(asizes.length), asizes.flatMap(be32)), stco(aco)))));
    }
    const mvhd = full('mvhd', 0, 0, be32(0), be32(0), be32(MT), be32(durMs), be32(0x00010000), be16(0x0100), new Array(10).fill(0), MATRIX, new Array(24).fill(0), be32(A ? 3 : 2));
    return box('moov', mvhd, vtrak, atrak);
  };
  const ftyp = box('ftyp', fourcc('isom'), be32(0x200), fourcc('isom'), fourcc('iso2'), fourcc('avc1'), fourcc('mp41'));
  const nv = order.filter(x => x[0] === 'v').length, na = order.filter(x => x[0] === 'a').length;
  // the moov's size does not depend on the offsets' values: measure it with zeros, then place the media after it
  const moovLen = build(new Array(nv).fill(0), new Array(na).fill(0)).length;
  let mdatBytes = 0; for (const s of vsizes) mdatBytes += s; for (const s of asizes) mdatBytes += s;
  const big = mdatBytes + 16 > 0xFFFFFFFF;
  let pos = ftyp.length + moovLen + (big ? 16 : 8); const vco = [], aco = [];
  for (const [t, s, e] of order) { (t === 'v' ? vco : aco).push(pos); for (let k = s; k < e; k++) pos += (t === 'v' ? vsizes : asizes)[k]; }
  if (pos > 0xFFFFFFFF) throw new Error('MP4: over 4 GB');
  const moov = build(vco, aco);
  const mdatHd = big ? u8([0, 0, 0, 1, ...fourcc('mdat'), ...be32(Math.floor((mdatBytes + 16) / 2 ** 32)), ...be32((mdatBytes + 16) >>> 0)]) : u8([...be32(mdatBytes + 8), ...fourcc('mdat')]);
  const parts = [ftyp, moov, mdatHd];
  for (const [t, s, e] of order) for (let k = s; k < e; k++) parts.push((t === 'v' ? V : A).chunks[k].data);
  return parts;
}

/* ---------- WebM (Matroska) ---------- */
// an EBML element: id bytes, size as a vint (8 bytes when asked, so a placeholder keeps its length), body
function vint(n, len) { len = len || (n < 127 ? 1 : n < 16383 ? 2 : n < 2097151 ? 3 : n < 268435455 ? 4 : 8); const b = new Array(len); let v = n; for (let i = len - 1; i >= 0; i--) { b[i] = v % 256; v = Math.floor(v / 256); } b[0] |= 1 << (8 - len); return b; }
const idb = id => { const b = []; let v = id; while (v > 0) { b.unshift(v & 255); v = Math.floor(v / 256); } return b; };
function el(id, body, szLen) { const b = body instanceof Uint8Array ? body : Array.isArray(body) ? cat(body.map(x => x instanceof Uint8Array ? x : u8(x))) : u8(body); return cat([u8(idb(id)), u8(vint(b.length, szLen)), b]); }
const uint = (id, v, n) => { const b = []; let x = v; do { b.unshift(x % 256); x = Math.floor(x / 256); } while (x > 0); while (n && b.length < n) b.unshift(0); return el(id, u8(b)); };
const flt = (id, v) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v); return el(id, new Uint8Array(d.buffer)); };
const str = (id, s) => el(id, u8(fourcc(s)));
function webm(o) {
  const V = o.video, A = o.audio;
  const op = A ? opusHead(A.desc, A.ch, A.sr) : null;
  const head = el(0x1A45DFA3, [uint(0x4286, 1), uint(0x42F7, 1), uint(0x42F2, 4), uint(0x42F3, 8), str(0x4282, 'webm'), uint(0x4287, 4), uint(0x4285, 2)]);
  const durMs = o.dur / 1000;
  const info = el(0x1549A966, [uint(0x2AD7B1, 1000000), flt(0x4489, durMs), str(0x4D80, 'CHIP STUDIO'), str(0x5741, 'CHIP STUDIO')]);
  const vtr = el(0xAE, [uint(0xD7, 1), uint(0x73C5, 1), uint(0x9C, 0), uint(0x83, 1), str(0x86, V.wcodec || 'V_VP9'), uint(0x23E383, Math.round(1e9 / o.fps)), el(0xE0, [uint(0xB0, o.w), uint(0xBA, o.h)])].concat(V.desc && V.desc.length ? [el(0x63A2, V.desc)] : []));
  let tracks = [vtr];
  if (A) {
    const ohead = u8([...fourcc('OpusHead'), 1, op.ch, op.pre & 255, op.pre >> 8, op.sr & 255, (op.sr >> 8) & 255, (op.sr >> 16) & 255, op.sr >>> 24, op.gain & 255, (op.gain >> 8) & 255, op.fam, ...op.rest]);
    tracks.push(el(0xAE, [uint(0xD7, 2), uint(0x73C5, 2), uint(0x9C, 0), uint(0x83, 2), str(0x86, 'A_OPUS'), el(0x63A2, ohead), uint(0x56AA, Math.round(op.pre / 48000 * 1e9)), uint(0x56BB, 80000000), el(0xE1, [flt(0xB5, A.sr), uint(0x9F, A.ch)])]));
  }
  const trk = el(0x1654AE6B, tracks);
  // the blocks in time order; a new cluster at each video key frame (or when the 16-bit relative time would overflow)
  const ev = V.chunks.map(c => ({ t: c.ts / 1000, tr: 1, key: !!c.key, d: c.data })).concat(A ? A.chunks.map(c => ({ t: c.ts / 1000, tr: 2, key: true, d: c.data })) : []);
  ev.sort((a, b) => a.t - b.t || a.tr - b.tr);
  const clusters = []; let cur = null;
  for (const e of ev) {
    const tc = Math.round(e.t);
    if (!cur || (e.tr === 1 && e.key && tc !== cur.t) || tc - cur.t > 30000) { cur = { t: tc, blocks: [], key: e.tr === 1 && e.key }; clusters.push(cur); }
    const rel = tc - cur.t;
    cur.blocks.push(el(0xA3, cat([u8([0x80 | e.tr, (rel >> 8) & 255, rel & 255, e.key ? 0x80 : 0]), e.d])));
  }
  const cl = clusters.map(c => { const body = [uint(0xE7, c.t)].concat(c.blocks); let n = 0; for (const b of body) n += b.length; return { c, parts: [u8([...idb(0x1F43B675), ...vint(n, 8)])].concat(body), len: n + 12 }; });
  // the seek head points at Info, Tracks and Cues; its positions are 8-byte numbers so its size is known before them
  const seek = (id, pos) => el(0x4DBB, [el(0x53AB, u8(idb(id))), uint(0x53AC, pos, 8)]);
  const seekLen = el(0x114D9B74, [seek(0x1549A966, 0), seek(0x1654AE6B, 0), seek(0x1C53BB6B, 0)]).length;
  const infoAt = seekLen, trkAt = infoAt + info.length; let pos = trkAt + trk.length;
  const cues = [];
  for (const x of cl) { if (x.c.key) cues.push(el(0xBB, [uint(0xB3, x.c.t), el(0xB7, [uint(0xF7, 1), uint(0xF1, pos)])])); pos += x.len; }
  const cueEl = el(0x1C53BB6B, cues.length ? cues : [el(0xBB, [uint(0xB3, 0), el(0xB7, [uint(0xF7, 1), uint(0xF1, trkAt + trk.length)])])]);
  const sh = el(0x114D9B74, [seek(0x1549A966, infoAt), seek(0x1654AE6B, trkAt), seek(0x1C53BB6B, pos)]);
  let segLen = sh.length + info.length + trk.length + cueEl.length; for (const x of cl) segLen += x.len;
  const parts = [head, u8([...idb(0x18538067), ...vint(segLen, 8)]), sh, info, trk];
  for (const x of cl) parts.push(...x.parts);
  parts.push(cueEl);
  return parts;
}
CS.mux = { mp4, webm };
})(typeof globalThis !== 'undefined' ? globalThis : this);
