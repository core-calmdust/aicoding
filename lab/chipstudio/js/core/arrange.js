/* BIT8YTE — the arrangement's edits (CS.arr): blocks of channels × bars copied, cut, pasted, moved, linked; bars put in
   or taken out of the whole song. A block is a list of channel ids (the rows, in the order shown) and a frame range
   [a, e) on bar lines. The notes stay flat in the tracks (as everywhere), so playback and the exports read them as
   before. Rules:
   - a note belongs to the bar it starts in; one that starts before a cleared range and rings into it is cut there;
   - a linked place (CS.links) that a paste or a clear touches leaves its link (it becomes its own phrase), so the
     edit does not reach the place's twins; a move of whole places keeps them linked at their new bars;
   - an echo channel's own notes are not played (CS.trackNotes): it takes no paste and is not cleared;
   - a row only goes to a channel of the same sort of voice (tone / noise / DPCM: their pitches mean different things);
     an instrument the new channel cannot play is swapped through opt.inst(note, channel). */
(function (G) {
'use strict';
const CS = G.CS;
const tone = k => (k === 'noise' || k === 'dpcm' ? k : 'tone');
const chOf = id => CS.chan(id);
const sortN = tr => tr.notes.sort((x, y) => x.t - y.t || x.p - y.p);
const echoes = (song, id) => { const tr = song.tracks[id]; return !!(tr && tr.echo && tr.echo.src); };
const opt8 = nb => (nb >= 32 ? 8 : nb >= 12 ? 4 : nb >= 4 ? 2 : 1);
// a frame on a bar line → the bar
const barOfT = (song, t) => Math.round(CS.TM(song).step(t) / song.bar);
// the regions drawn by hand (song.regions = [{ ch, at: bar, n: bars }]): kept even when empty, so a phrase has a place
// before its notes. [b0, b1) of a channel cut out of them (what is left either side stays)
// the parameters kept in range (whole numbers; lp 1 or none)
function rpNorm(R) {
  const o = {}, L = CS.RP_LIM;
  for (const k of ['tr', 'ft', 'dl']) { const v = Math.round(+R[k] || 0); if (v) o[k] = Math.max(-L[k], Math.min(L[k], v)); }
  if (R.lp) o.lp = 1;
  // [12-17 こあ「リージョン名をダブルクリックで変えられるように」] the region's own name (none: the track's)
  const nm = R.nm == null ? '' : String(R.nm).trim().slice(0, 40); if (nm) o.nm = nm;
  if (R.auto && (o.tr || o.ft || o.dl || o.lp || o.nm)) o.auto = 1; return o;
}
// a hand region kept for what it holds (made only for its parameters or its name: goes when they are all gone)
const rpKeep = R => CS.rpHas(R) || !!(R && R.nm);
function cutRegs(song, id, b0, b1) {
  if (!song.regions) return;
  const out = [];
  for (const R of song.regions) {
    if (R.ch !== id || R.at >= b1 || R.at + R.n <= b0) { out.push(R); continue; }
    if (R.at < b0) out.push(Object.assign(rpOf(R), { ch: id, at: R.at, n: b0 - R.at }));
    if (R.at + R.n > b1) out.push(Object.assign(rpOf(R), { ch: id, at: b1, n: R.at + R.n - b1 }));
  }
  song.regions = out;
}
// a region's parameters (CS.RP_KEYS: transpose, fine tune, delay, loop), carried when it is cut, copied or moved
const rpOf = R => { const o = {}; for (const k of CS.RP_KEYS) if (R && R[k]) o[k] = R[k]; if (R && R.nm) o.nm = R.nm; if (R && R.auto && rpKeep(R)) o.auto = 1; return o; };
const trk = (song, id) => song.tracks[id] || (song.tracks[id] = { notes: [] });
// a place leaves its link; links left with one place go at the end (tidy), so a move can put places back first
/* the automation (track.auto[k], CS.AUTO_KEYS) of a block: each line's points from the block's start, with the values
   at its two edges so the line is the same wherever it lands; null where the channel has none */
function autoGrab1(P, a, e) {
  P = CS.autoCut(CS.autoCut(P, a), e - 1);
  const s0 = P.find(q => q[0] === a), out = [s0 && s0[2] ? [0, s0[1], s0[2]] : [0, CS.autoAt(P, a)]]; for (const q of P) if (q[0] > a && q[0] < e - 1) out.push(q[2] ? [q[0] - a, q[1], q[2]] : [q[0] - a, q[1]]);
  if (e - 1 > a) out.push([e - 1 - a, CS.autoAt(P, e - 1)]); return out;
}
function autoGrab(song, id, a, e) {
  let o = null; for (const k of CS.autoKeysOf(song.tracks[id])) { const P = CS.autoPts(song, id, k); if (P) (o || (o = {}))[k] = autoGrab1(P, a, e); } return o;
}
// [at, at + len) of a channel's automation replaced by the block's lines (from autoGrab; a line it lacks: back to the
// line's resting value, as if never drawn); the lines outside stay
function autoPut(song, id, at, len, grab) {
  const tr = song.tracks[id]; if (!tr) return; if (Array.isArray(grab)) grab = { exp: grab };
  for (const k of CS.autoKeysOf(tr, grab)) {
    let P = CS.autoPts(song, id, k); const pts = grab && grab[k]; if (!P && !pts) continue;
    if (CS.isPar(k) && !CS.autoFits(k, id)) continue;   // (a parameter this channel's kind has not)
    const def = CS.isPar(k) && !P && pts ? pts[pts.length - 1][1] : CS.autoDef(k, tr);   // (a parameter new here: its last value holds)
    if (P) P = CS.autoCut(CS.autoCut(P, at - 1), at + len);
    const e = at + len, out = [];
    if (P) { for (const q of P) if (q[0] < at - 1) out.push(q); if (at > 0) out.push([at - 1, CS.autoAt(P, at - 1, def)]); }
    if (pts) for (const q of pts) out.push(q[2] ? [q[0] + at, q[1], q[2]] : [q[0] + at, q[1]]); else out.push([at, def], [e - 1, def]);
    const qe = P && P.find(q => q[0] === e); out.push(qe ? qe.slice() : [e, P ? CS.autoAt(P, e, def) : def]); if (P) for (const q of P) if (q[0] > e) out.push(q);
    (tr.auto || (tr.auto = {}))[k] = out;
  }
  CS.autoClean(tr); autoTrim(tr);
}
// points that change nothing (the middle of three on one straight line) taken out; a line flat at its resting value
// (100 % for the volume's own fader value and expression, 0 for modulation and bend) is none
function autoTrim(tr, keep) {   // (keep: a line kept even if it is all at its resting value — the point just put there by hand)
  if (!tr.auto) return;
  for (const k of Object.keys(tr.auto)) {
    const P = tr.auto[k]; if (!P) continue;
    const out = []; for (let i = 0; i < P.length; i++) {
      const A = out[out.length - 1], B = P[i], C = P[i + 1];
      if (A && C && !A[2] && !B[2] && Math.abs(A[1] + (C[1] - A[1]) * (B[0] - A[0]) / (C[0] - A[0]) - B[1]) < 0.05) continue;
      out.push(B);
    }
    const def = CS.autoDef(k, tr);
    if (!CS.isPar(k) && k !== keep && out.every(q => q[1] === def)) delete tr.auto[k]; else tr.auto[k] = out;   // (a parameter's line stays until it is taken out)
  }
  if (!Object.keys(tr.auto).length) delete tr.auto;
}
CS.autoTrim = autoTrim;
function drop(song, L, a) { L.at = L.at.filter(x => x !== a); }
function tidy(song) { if (!song.links) return; song.links = song.links.filter(L => L.at.length >= 2); if (!song.links.length) delete song.links; }
// the places of a channel that touch [a, e)
function touching(song, id, a, e) { const out = []; for (const L of song.links || []) if (L.ch === id) for (const x of L.at) if (x < e && x + L.len > a) out.push([L, x]); return out; }
const ARR = {
  tone,
  // can a row of channel `from` go to channel `to`?
  fits(from, to) { const A = chOf(from), B = chOf(to); return !!A && !!B && tone(A.kind) === tone(B.kind); },
  // the block's notes, times from its start, lengths cut at its end
  grab(song, ids, a, e) {
    return { len: e - a, src: { a, e, ids: ids.slice() }, rows: ids.map(id => {
      const ch = chOf(id), tr = song.tracks[id], notes = !tr || echoes(song, id) ? [] : tr.notes.filter(n => n.t >= a && n.t < e)
        .map(n => Object.assign(CS.clone(n), { t: n.t - a, d: Math.max(1, Math.min(n.d, e - n.t)) }));
      const b0 = barOfT(song, a), b1 = barOfT(song, e);
      const regs = (song.regions || []).filter(R => R.ch === id && R.at < b1 && R.at + R.n > b0).map(R => Object.assign(rpOf(R), { at: Math.max(R.at, b0) - b0, n: Math.min(R.at + R.n, b1) - Math.max(R.at, b0) }));
      return { id, kind: ch ? ch.kind : '', notes, regs, auto: echoes(song, id) ? null : autoGrab(song, id, a, e) };
    }), bars: barOfT(song, e) - barOfT(song, a) };
  },
  // empty [a, e) of the channels (their places there leave their links). Returns the number of notes taken away.
  clear(song, ids, a, e, keepTidy) {
    let n = 0;
    const b0 = barOfT(song, a), b1 = barOfT(song, e);
    for (const id of ids) {
      cutRegs(song, id, b0, b1);
      if (echoes(song, id) || !song.tracks[id]) continue;
      for (const [L, x] of touching(song, id, a, e)) drop(song, L, x);
      const tr = song.tracks[id], before = tr.notes.length;
      tr.notes = tr.notes.filter(m => !(m.t >= a && m.t < e));
      n += before - tr.notes.length;
      for (const m of tr.notes) if (m.t < a && m.t + m.d > a) m.d = a - m.t;
      autoPut(song, id, a, e - a, null);
    }
    if (!keepTidy) tidy(song);
    return n;
  },
  /* the block at frame `at`, its rows into the channels `ids` (row k → ids[k]). What was there goes. A row whose
     channel is missing, echoes or plays another sort of voice is left out (counted in skip). → { notes, skip } */
  paste(song, clip, ids, at, opt) {
    opt = opt || {}; const out = [], e = at + clip.len; let skip = 0;
    clip.rows.forEach((r, k) => {
      const id = ids[k]; if (!r.notes.length) { if (id && ARR.fits(r.id, id) && !echoes(song, id)) { ARR.clear(song, [id], at, e, true); ARR.addRegs(song, id, r.regs, barOfT(song, at)); autoPut(song, id, at, clip.len, r.auto || null); } return; }
      if (!id || !ARR.fits(r.id, id) || echoes(song, id)) { skip++; return; }
      ARR.clear(song, [id], at, e, true);
      const tr = trk(song, id), ch = chOf(id);
      const add = r.notes.map(n => { const c = Object.assign(CS.clone(n), { t: n.t + at }); if (opt.inst) c.i = opt.inst(c, ch); return c; });
      tr.notes.push(...add); sortN(tr); out.push(...add); ARR.addRegs(song, id, r.regs, barOfT(song, at)); autoPut(song, id, at, clip.len, r.auto || null);
    });
    if (!opt.keepTidy) tidy(song);
    return { notes: out, skip };
  },
  /* the block pasted as linked copies of where it was copied from: per row, the source range becomes (or already is)
     a linked place and the paste a new place of it, so an edit in one reaches the other. A row that cannot link (another
     channel, the ranges overlap, the source cuts through another place) is pasted plainly. → { notes, linked, plain, skip } */
  pasteLink(song, clip, ids, at, opt) {
    const src = clip.src, len = clip.len, out = []; let linked = 0, plain = 0, skip = 0;
    if (!src) { const r = ARR.paste(song, clip, ids, at, opt); return { notes: r.notes, linked: 0, plain: clip.rows.length - r.skip, skip: r.skip }; }
    clip.rows.forEach((r, k) => {
      const id = ids[k];
      if (!id || !ARR.fits(r.id, id) || echoes(song, id)) { if (r.notes.length) skip++; return; }
      const one = { len, src, rows: [r] };
      const same = id === r.id && (at >= src.a + len || at + len <= src.a);
      let L = same ? (song.links || []).find(x => x.ch === id && x.len === len && x.at.includes(src.a)) : null;
      const canMake = same && !L && touching(song, id, src.a, src.a + len).length === 0;
      if (!L && !canMake) { const q = ARR.paste(song, one, [id], at, Object.assign({}, opt, { keepTidy: true })); out.push(...q.notes); if (r.notes.length) plain++; return; }
      ARR.clear(song, [id], at, at + len, true);
      if (!L) L = CS.links.make(song, id, src.a, len);
      const add = CS.links.place(song, L, L.at.indexOf(src.a), at); autoPut(song, id, at, len, r.auto || null);
      out.push(...add); linked++;
    });
    tidy(song);
    return { notes: out, linked, plain, skip };
  },
  /* the block [a, e) of `ids` moved to `at` in the channels `dst` (copy: the source stays). Whole linked places that
     stay in their channel keep their link at the new bars. → paste's answer */
  move(song, ids, a, e, dst, at, copy, opt) {
    const clip = ARR.grab(song, ids, a, e), d = at - a, keep = [];
    if (!copy) {
      ids.forEach((id, k) => {
        if (dst[k] !== id) return;
        for (const L of song.links || []) if (L.ch === id) for (const x of L.at) if (x >= a && x + L.len <= e) keep.push([L, x]);
      });
      for (const [L, x] of keep) drop(song, L, x);
      ARR.clear(song, ids, a, e, true);
    }
    const r = ARR.paste(song, clip, dst, at, Object.assign({}, opt, { keepTidy: true }));
    // a place comes back where nothing else of its channel's places is now (the paste cleared the way)
    for (const [L, x] of keep) { const b = x + d; if (CS.links.free(song, L.ch, b, L.len)) { L.at.push(b); L.at.sort((p, q) => p - q); } }
    tidy(song);
    return r;
  },
  /* n bars put in before bar b (n < 0: -n bars from bar b taken out), in every channel: what follows moves, the song
     grows or shrinks, the loop point and tempo changes go with their bars, places cut by the edge leave their links. */
  bars(song, b, n) {
    if (!n) return;
    const old = CS.TM(song), bar = song.bar, a = old.at(b * bar);
    const lenB = Math.round(old.step(song.len) / bar);
    if (n < 0) { if (b >= lenB) return; n = Math.max(n, b - lenB); if (lenB + n < 1) n = 1 - lenB; if (!n) return; }   // a song keeps a bar
    const s0 = b * bar, s1 = (b - n) * bar;                 // removed 16ths [s0, s1) when n < 0
    const e = n < 0 ? old.at(s1) : a;
    // the tempo changes: those after the edge move; a cut keeps the tempo that was playing at its end
    if (song.tempo && song.tempo.length) {
      let T = song.tempo.filter(c => c && c.at > 0);
      if (n > 0) T.forEach(c => { if (c.at >= s0) c.at += n * bar; });
      else {
        const inside = T.filter(c => c.at >= s0 && c.at < s1), last = inside[inside.length - 1];
        T = T.filter(c => !(c.at >= s0 && c.at < s1)); T.forEach(c => { if (c.at >= s1) c.at -= s1 - s0; });
        if (last && !T.some(c => c.at === s0)) T.push(Object.assign({}, last, { at: s0 }));
        T.sort((x, y) => x.at - y.at);
      }
      T = T.filter(c => c.at > 0); if (T.length) song.tempo = T; else delete song.tempo;
    }
    if (Array.isArray(song.sections)) ARR.secShift(song, b, n);
    if (song.regions) {
      if (n < 0) for (const id of new Set(song.regions.map(R => R.ch))) cutRegs(song, id, b, b - n);
      for (const R of song.regions) { if (R.at >= (n > 0 ? b : b - n)) R.at += n; else if (n > 0 && R.at < b && R.at + R.n > b) R.n += n; }
      ARR.regClean(song);
    }
    const nw = CS.TM(song);
    const map = t => nw.at(old.step(t) + n * bar);           // a frame at or after the edge, in the new song
    // places: cut by the edge (or inside what goes) → out of their link; after it → moved
    for (const L of song.links || []) {
      L.at = L.at.filter(x => !(n > 0 ? x < a && x + L.len > a : x < e && x + L.len > a)).map(x => (x >= (n > 0 ? a : e) ? map(x) : x));
    }
    // the automation: the line after the edge moves with it; what is put in holds the value at the edge, what is
    // taken out jumps to the value at its end
    for (const id in song.tracks) {
      const tr = song.tracks[id]; if (!tr.auto) continue;
      for (const k of CS.autoKeysOf(tr)) {
        let P = CS.autoPts(song, id, k); if (!P) continue; P = n > 0 ? CS.autoCut(P, a) : CS.autoCut(CS.autoCut(P, a - 1), e);
        const vA = CS.autoAt(P, a), vE = CS.autoAt(P, e), out = [];
        for (const q of P) if (q[0] < a) out.push(q);
        const mv = q => (q[2] ? [map(q[0]), q[1], q[2]] : [map(q[0]), q[1]]);
        if (n > 0) { out.push([a, vA]); for (const q of P) if (q[0] >= a) out.push(mv(q)); }
        else { if (a > 0) out.push([a - 1, CS.autoAt(P, a - 1)]); const qe = P.find(q => q[0] === e); out.push(qe && qe[2] ? [a, vE, qe[2]] : [a, vE]); for (const q of P) if (q[0] > e) out.push(mv(q)); }
        tr.auto[k] = out;
      }
      CS.autoClean(tr); autoTrim(tr);
    }
    for (const id in song.tracks) {
      const tr = song.tracks[id]; if (!tr.notes) continue;
      if (n < 0) tr.notes = tr.notes.filter(m => !(m.t >= a && m.t < e));
      for (const m of tr.notes) {
        const end = m.t + m.d;
        if (m.t >= (n > 0 ? a : e)) { const t2 = map(m.t); m.d = Math.max(1, map(end) - t2); m.t = t2; }
        else if (end > a) m.d = Math.max(1, a - m.t);   // a note over the edge stops there (what is put in is silence)
      }
      sortN(tr);
    }
    const edge = n > 0 ? a : e, lenF = song.len >= edge ? map(song.len) : Math.min(song.len, a);
    if (song.loop >= 0) song.loop = song.loop >= (n > 0 ? a : e) ? map(song.loop) : song.loop >= a ? a : song.loop;
    song.len = Math.max(nw.at(bar), lenF);
    if (song.loop >= song.len) song.loop = 0;
    tidy(song);
  },
  /* ---------- regions drawn by hand ---------- */
  addRegs(song, id, regs, at) { if (!regs || !regs.length) return; const L = song.regions || (song.regions = []); for (const R of regs) L.push(Object.assign(rpOf(R), { ch: id, at: R.at + at, n: R.n })); ARR.regClean(song); },
  // a region of n bars from bar `at` in a channel (joined with ones it touches)
  regAdd(song, id, at, n) { ARR.addRegs(song, id, [{ at: 0, n: Math.max(1, n) }], Math.max(0, at)); },
  /* [12-17 こあ] a region's parameters set (patch: { tr, ft, dl, lp }, 0 / false takes one away): the region [at, at+n)
     of the channel becomes a hand-drawn one (if it is not, marked auto) so they have a place that stays put */
  rpSet(song, id, at, n, patch) {
    const L = song.regions || (song.regions = []);
    let R = L.find(q => q.ch === id && q.at === at && q.n === n);
    if (!R) { cutRegs(song, id, at, at + n); R = { ch: id, at, n, auto: 1 }; (song.regions || (song.regions = [])).push(R); }
    Object.assign(R, patch); const k = rpNorm(Object.assign({}, R, { auto: 0 })); for (const x of CS.RP_KEYS.concat('nm')) { if (k[x]) R[x] = k[x]; else delete R[x]; }
    // (one made only to hold parameters goes when they are all taken away: the notes' own region again)
    if (R.auto && !rpKeep(R)) song.regions = song.regions.filter(q => q !== R);
    ARR.regClean(song); return R;
  },
  // the name a region shows: its own, or its track's
  regName(song, ch, R) { return (R && R.nm) || CS.trackName(song, ch); },
  rpGet(song, id, at, n) { const R = (song.regions || []).find(q => q.ch === id && q.at === at && q.n === n); return Object.assign({ tr: 0, ft: 0, dl: 0, lp: 0 }, rpOf(R)); },
  regCut(song, id, b0, b1) { cutRegs(song, id, b0, b1); ARR.regClean(song); },
  // sorted, whole bars, overlapping or touching ones of a channel joined
  regClean(song) {
    if (!Array.isArray(song.regions)) { delete song.regions; return; }
    const by = {};
    for (const R of song.regions) { if (!R || typeof R.ch !== 'string' || !(R.n >= 1) || !(R.at >= 0)) continue; (by[R.ch] = by[R.ch] || []).push(Object.assign({ ch: R.ch, at: Math.round(R.at), n: Math.max(1, Math.round(R.n)) }, rpNorm(R))); }
    const out = [];
    for (const ch in by) { by[ch].sort((p, q) => p.at - q.at); for (const R of by[ch]) { const l = out[out.length - 1]; if (l && l.ch === ch && R.at < l.at + l.n) l.n = Math.max(l.n, R.at + R.n - l.at); else out.push(R); } }
    if (out.length) song.regions = out; else delete song.regions;
  },
  /* ---------- sections: named spans of bars (song.sections = [{ at: bar, name, color }], each to the next) ---------- */
  secClean(song) {
    if (!Array.isArray(song.sections)) return;
    const seen = new Set();
    song.sections = song.sections.filter(x => x && Number.isFinite(x.at) && x.at >= 0).map(x => ({ at: Math.round(x.at), name: String(x.name == null ? '' : x.name).slice(0, 40), color: Math.max(0, Math.round(+x.color || 0)) }))
      .sort((p, q) => p.at - q.at).filter(x => !seen.has(x.at) && seen.add(x.at));
  },
  // the sections with their ends (bars): [{ at, end, name, color, k }]
  secs(song, nBars) { const S = (song.sections || []).filter(x => x.at < nBars); return S.map((x, k) => ({ at: x.at, end: k + 1 < S.length ? S[k + 1].at : Math.max(x.at + 1, nBars), name: x.name, color: x.color, k })); },
  secAt(song, b, nBars) { return ARR.secs(song, nBars).find(x => b >= x.at && b < x.end) || null; },
  // bars put in (n > 0) or taken out (n < 0) at bar b: the marks after move; one inside what goes comes back at the cut
  secShift(song, b, n) {
    let S = song.sections;
    if (n > 0) S.forEach(x => { if (x.at >= b) x.at += n; });
    else {
      const e = b - n, inside = S.filter(x => x.at >= b && x.at < e), last = inside[inside.length - 1];
      S = S.filter(x => !(x.at >= b && x.at < e)); S.forEach(x => { if (x.at >= e) x.at += n; });
      if (last && !S.some(x => x.at === b)) S.push(Object.assign({}, last, { at: b }));
      song.sections = S;
    }
    ARR.secClean(song);
  },
  /* a section moved (copy: a copy put) so it starts at bar `to`: the song is cut there and the bars go in, everything
     after moves on (as dragging a section in an arrangement track). ids: the channels (all the song's). Whole linked
     places inside keep their links when moved. */
  secMove(song, k, to, copy, nBars, ids, opt) {
    const S = ARR.secs(song, nBars)[k]; if (!S) return false;
    const w = S.end - S.at; if (!copy && to >= S.at && to <= S.end) return false;
    const bar = song.bar; to = Math.max(0, Math.min(to, nBars));
    ARR.bars(song, to, w);                                   // room at `to`
    const src = to <= S.at ? S.at + w : S.at, tm = CS.TM(song);
    const a = tm.at(src * bar), e = tm.at((src + w) * bar), at = tm.at(to * bar);
    if (copy) ARR.paste(song, ARR.grab(song, ids, a, e), ids, at, opt);
    else ARR.move(song, ids, a, e, ids, at, false, opt);
    const mark = { at: to, name: S.name, color: S.color };
    if (!copy) { song.sections = (song.sections || []).filter(x => x.at !== src); ARR.bars(song, src, -w); }
    const fin = !copy && src < to ? to - w : to; mark.at = fin;
    song.sections = (song.sections || []).filter(x => x.at !== fin); song.sections.push(mark); ARR.secClean(song);
    return fin;
  },
  /* sections guessed from the notes: the song in phrases (4 bars; a new one at the loop point), phrases that sound
     alike (Jaccard of their notes ≥ 0.5) share a letter, a phrase always followed by the same other is one with it,
     and the runs of one letter are the sections. → [{ at, name, color }] */
  autoSections(song, ids, intro) {
    const tm = CS.TM(song), bar = song.bar, nb = Math.max(1, Math.ceil(tm.step(song.len) / bar - 1e-9));
    ids = ids || Object.keys(song.tracks);
    const lb = song.loop > 0 ? Math.round(tm.step(song.loop) / bar) : 0;
    // a short piece (a jingle): one section, and the part before the loop as the intro
    if (nb < 8) return lb > 0 && lb < nb ? [{ at: 0, name: intro || 'A', color: 0 }, { at: lb, name: intro ? 'A' : 'B', color: 1 }] : [{ at: 0, name: 'A', color: 0 }];
    const P = opt8(nb), starts = [];
    for (let b = 0; b < nb;) { starts.push(b); const nx = b + P; b = lb > b && lb < nx ? lb : nx; }
    const sig = (b0, b1) => { const set = new Set(), a = tm.at(b0 * bar), e = tm.at(b1 * bar); for (const id of ids) { const tr = song.tracks[id]; if (!tr || !tr.notes || (tr.echo && tr.echo.src)) continue; for (const n of tr.notes) if (n.t >= a && n.t < e) set.add(id + ':' + (n.t - a) + ':' + n.p); } return set; };
    const sim = (x, y) => { if (!x.size && !y.size) return 1; let c = 0; for (const v of x) if (y.has(v)) c++; return c / (x.size + y.size - c); };
    const ph = starts.map((b, k) => ({ at: b, end: k + 1 < starts.length ? starts[k + 1] : nb })), reps = [];
    for (const q of ph) { q.sig = sig(q.at, q.end); const w = q.end - q.at; let L = reps.findIndex(r => (r.end - r.at === w ? sim(r.sig, q.sig) : r.end - r.at > w && q.end === nb && q.sig.size ? sim(sig(r.at, r.at + w), q.sig) : 0) >= 0.5); if (L < 0) { L = reps.length; reps.push(q); } q.L = L; }
    // a letter always followed by the same other letter (and that one always preceded by it) is one phrase with it
    let it = ph.map(q => ({ at: q.at, end: q.end, L: q.L }));
    for (let guard = 0; guard < 64; guard++) {
      let hit = null;
      for (const x of new Set(it.map(q => q.L))) {
        const ix = []; it.forEach((q, i) => { if (q.L === x) ix.push(i); }); if (ix.length < 2) continue;
        const y = it[ix[0] + 1] && it[ix[0] + 1].L; if (y == null || y === x) continue;
        if (ix.some(i => !it[i + 1] || it[i + 1].L !== y)) continue;
        if (it.some((q, i) => q.L === y && (i === 0 || it[i - 1].L !== x))) continue;
        hit = [x, y]; break;
      }
      if (!hit) break;
      const out = []; for (let i = 0; i < it.length; i++) { const q = it[i]; if (q.L === hit[0]) { out.push({ at: q.at, end: it[i + 1].end, L: q.L }); i++; } else out.push(q); }
      it = out;
    }
    // runs of one letter are a section; letters by first appearance
    const order = [], out = [];
    for (const q of it) {
      if (!order.includes(q.L)) order.push(q.L);
      const last = out[out.length - 1]; if (last && last.L === q.L && !(lb && q.at === lb)) continue;
      out.push({ at: q.at, L: q.L });
    }
    // the part before the loop point, heard once, is the intro (when a name is given); the letters go on from A after it
    const isIntro = intro && lb > 0 && out.length > 1 && out[0].at === 0 && out[1].at === lb && it.filter(q => q.L === out[0].L).length === 1;
    if (isIntro) order.splice(order.indexOf(out[0].L), 1);
    return out.map((q, i) => { if (isIntro && i === 0) return { at: 0, name: intro, color: 0 }; const k = order.indexOf(q.L); return { at: q.at, name: String.fromCharCode(65 + (k % 26)) + (k >= 26 ? Math.floor(k / 26) : ''), color: k + (isIntro ? 1 : 0) }; });
  },
};
CS.arr = ARR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
