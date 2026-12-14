/* BIT8YTE — an NSF's channels, frame by frame (io/nsfin.js decode), written out as a person would have entered them:
   notes on a tempo grid, instruments with macros, effects.
     · where a note starts: sound after silence, a key-on the chip hears, a volume that attacks again, a pitch that jumps
       and stays (a jump that does not stay is the note's arpeggio)
     · a pitch that changes under a sound that does not attack again is a slur; a glide between two held pitches is a
       portamento; a fast run of pitches that repeats is one note with an arpeggio (a chord, when it is one)
     · what moves inside a note becomes its instrument's macros (volume, arpeggio, pitch, duty / wave / patch), and a
       pitch that wobbles evenly is the note's vibrato effect
     · notes whose macros agree share one instrument; a note that is the same shape softer is that instrument at a lower
       velocity; instruments that differ only in how loud they are become one instrument's velocity layers
     · the tempo is the row length that puts the most notes on the grid; bars that repeat become linked patterns
   Fine detail that fits none of this stays in the macros, so the song still plays as the NSF did.
     CS.nsfNotes.build(info, [{ song, dec }], opt) → proj */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const KIND = {}; for (const c of CS.CH) KIND[c.id] = c.kind;
const TONE = k => k !== 'noise' && k !== 'dpcm';
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// how far one step of the chip's period moves the pitch there (semitones): below it a pitch difference is the table's
function stepAt(kind, p) {
  const f = mtof(p), C = CS.CPU;
  const per = kind === 'tri' ? C / (32 * f) : kind === 'saw' ? C / (14 * f) : kind === 'ay' ? C / (32 * f) :
    kind === 'fds' ? f * 4194304 / C : kind === 'n163' ? 4096 : kind === 'fm' ? 300 : C / (16 * f);
  return 17.31 / Math.max(1, per);
}
const audible = (kind, s) => !!s && s.v > 0 && (kind === 'noise' || kind === 'dpcm' || s.p > 0) && (kind !== 'fm' || s.key);

/* ---------------- 1. where the notes are ---------------- */
function segment(id, S, len) {
  const kind = KIND[id], A = new Uint8Array(len), notes = [];
  for (let f = 0; f < len; f++) A[f] = audible(kind, S[f]) ? 1 : 0;
  if (kind === 'dpcm') {
    let cur = null;
    for (let f = 0; f < len; f++) {
      if (S[f] && S[f].k && S[f].p >= 0) { if (cur) cur.e = f; cur = { t: f, e: len, p: S[f].p }; notes.push(cur); }
      else if (cur && !A[f]) { cur.e = f; if (S[f].c) cur.cut = true; cur = null; }   // (a cut: the driver stopped it)
    }
    return notes;
  }
  // a driver that writes the key-on register every frame says nothing by it
  let kc = 0, ac = 0; for (let f = 0; f < len; f++) if (A[f]) { ac++; if (S[f].k) kc++; }
  const useK = kind === 'fm' || kc < ac * 0.5;
  const holdF = (f, p) => { let h = 0; while (f + h < len && A[f + h] && Math.abs(S[f + h].p - p) < 0.5) h++; return h; };
  const holdB = (f, p, lo) => { let h = 0; while (f - h >= lo && A[f - h] && Math.abs(S[f - h].p - p) < 0.5) h++; return h; };
  let cur = null;
  for (let f = 0; f < len; f++) {
    if (!A[f]) { if (cur) { cur.e = f; cur = null; } continue; }
    const s = S[f], pr = cur ? S[f - 1] : null;
    let on = !cur, slur = false, soft = false;
    if (!on) {
      const dv = s.v - pr.v, rising = f - 1 === cur.t || pr.v > S[f - 2].v;   // (a note's first frames are its attack)
      const dp = s.p - pr.p, jump = kind !== 'noise' && Math.abs(dp) >= 0.75 && Math.round(s.p) !== Math.round(pr.p);
      if (kind === 'fm') { if (s.k) on = true; }
      else {
        if (useK && s.k && ((dv > 0 && !rising) || dp === 0 || (jump && holdF(f, s.p) >= 3))) on = true;
        if (dv >= 3 && !rising) on = true;
        // an envelope that starts over: the level drops and then climbs again (a slow attack after a held note)
        // (or, quiet, a valley it climbs out of by 2 or more within three frames)
        if (dv < 0 && !rising && f + 3 < len && A[f + 1] && A[f + 2] && A[f + 3] && S[f + 1].v >= s.v && S[f + 1].v - s.v < 3 && Math.abs(S[f + 1].p - s.p) < 0.5 && !S[f + 1].k &&
          (dv <= -2 ? S[f + 1].v > s.v && S[f + 2].v > S[f + 1].v : Math.max(S[f + 1].v, S[f + 2].v, S[f + 3].v) - s.v >= 2 && S[f + 2].v >= S[f + 1].v)) { on = true; soft = true; }
        if (dv >= 1 && jump && !rising) on = true;
        // a new pitch on a level that falls and climbs again: the envelope started over with it
        // (not where the next frame keys on: there an arpeggio's release ends and the new note begins)
        if (jump && dv <= -2 && f + 1 < len && A[f + 1] && S[f + 1].v > s.v && !(useK && S[f + 1].k)) on = true;
      }
      if (!on && jump && holdF(f, s.p) >= 3 && holdB(f - 1, pr.p, cur.t) >= 3) { on = true; slur = true; }
    }
    if (on) { if (cur) cur.e = f; cur = { t: f, e: len, slur }; if (soft) cur.soft = true; notes.push(cur); }
  }
  if (!TONE(kind)) return notes;
  // a fast run of slurred notes whose pitches repeat is one note playing an arpeggio (or a trill)
  const out = [];
  for (let i = 0; i < notes.length;) {
    let j = i; while (j + 1 < notes.length && notes[j + 1].slur && notes[j + 1].t === notes[j].e) j++;
    if (j - i >= 2 && notes.slice(i + 1, j).every(n => n.e - n.t <= 6)) {
      const seq = []; for (let f = notes[i].t; f < notes[j].e; f++) seq.push(Math.round(S[f].p));
      let q = 0; for (let Q = 2; Q <= 24 && !q; Q++) if (seq.length >= 2 * Q && seq.every((v, k) => k < Q || v === seq[k - Q])) q = Q;
      if (q) { out.push({ t: notes[i].t, e: notes[j].e, slur: notes[i].slur }); i = j + 1; continue; }
    }
    out.push(notes[i]); i++;
  }
  // a glide from one held pitch to another inside a note: the glide is a new note sliding there (a portamento)
  const fin = [];
  for (const n of out) {
    let t0 = n.t;
    for (let f = n.t + 3; f < n.e - 3; f++) {
      const a = S[f - 1].p;
      if (Math.abs(S[f].p - a) < 0.03 || Math.abs(S[f].p - a) >= 0.75) continue;
      if (!(Math.abs(S[f - 2].p - a) < 0.03 && Math.abs(S[f - 3].p - a) < 0.03) || f - 3 < t0) continue;
      const dir = Math.sign(S[f].p - a); let g = f;
      while (g + 1 < n.e && Math.sign(S[g + 1].p - S[g].p) === dir && Math.abs(S[g + 1].p - S[g].p) > 0.03 && Math.abs(S[g + 1].p - S[g].p) < 0.75) g++;
      const b = S[g].p, held = g + 3 < n.e && [1, 2, 3].every(k => Math.abs(S[g + k].p - b) < 0.02);
      if (!held || Math.abs(b - a) < 0.9 || Math.abs(b - Math.round(b)) > 0.12 || Math.abs(a - Math.round(a)) > 0.12 || g - f > 48) { f = g; continue; }
      fin.push({ t: t0, e: f, slur: t0 === n.t ? n.slur : true }); t0 = f;
      fin[fin.length - 1].next = { port: Math.max(1, Math.round(Math.abs(b - a) / (g - f + 1) * 16)) };
      f = g;
    }
    const last = { t: t0, e: n.e, slur: t0 === n.t ? n.slur : true }; if (t0 !== n.t) last.port = fin[fin.length - 1].next.port;
    fin.push(last);
  }
  for (const n of fin) delete n.next;
  return fin;
}

/* ---------------- 2. what each run of slurred notes does, frame by frame ---------------- */
// the pitch a note is written at: the whole semitone it holds longest (on a tie the one it starts on)
function basePitch(S, t, e, noise) {
  const c = new Map(); for (let f = t; f < e; f++) { const p = noise ? S[f].p : Math.round(S[f].p); c.set(p, (c.get(p) || 0) + 1); }
  if (noise) return S[t].p;   // a noise note is written at the period it starts on (its arpeggio runs from there)
  let best = null, n = -1; const p0 = Math.round(S[t].p);
  for (const [p, k] of c) if (k > n || (k === n && p === p0)) { best = p; n = k; }
  return best;
}
// an even wobble around a centre: { A (semitones), P (frames), c, err }
function fitVib(x, P, q) {
  const n = x.length; let sc = 0, cc = 0, ss = 0, sn = 0, cs = 0, mean = 0;
  for (const v of x) mean += v; mean /= n;
  for (let i = 0; i < n; i++) { const w = 2 * Math.PI * i / P, s = Math.sin(w), c = Math.cos(w), v = x[i] - mean; ss += s * s; cc += c * c; cs += s * c; sn += v * s; sc += v * c; }
  const det = ss * cc - cs * cs; if (Math.abs(det) < 1e-9) return null;
  const a = (sn * cc - sc * cs) / det, b = (sc * ss - sn * cs) / det, A = Math.hypot(a, b);
  let e = 0; for (let i = 0; i < n; i++) { const w = 2 * Math.PI * i / P, v = x[i] - mean - a * Math.sin(w) - b * Math.cos(w); e += v * v; }
  // what the period table's steps alone leave (a uniform rounding of step q) is not counted against the fit
  return { A, P, c: mean, a, b, err: Math.sqrt(Math.max(0, e / n - (q || 0) * (q || 0) / 12)) / Math.max(1e-6, A) };
}
function findVib(x, known, q) {
  const n = x.length; if (n < 6) return null;
  let lo = Infinity, hi = -Infinity; for (const v of x) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (hi - lo < 1.5 / 16) return null;
  let best = null;
  const Ps = known ? [known.P] : []; if (!known) for (let P = 3; P <= 64 && P * 1.5 <= n; P++) Ps.push(P);
  for (const P of Ps) { const r = fitVib(x, P, q); if (r && (!best || r.err < best.err)) best = r; }
  if (!best || best.err > (known ? 0.3 : 0.22) || best.A < 0.75 / 16) return null;
  if (known && Math.abs(best.A - known.A) > known.A * 0.35) return null;
  return best;
}
function chainShape(id, S, notes, vibOf) {
  const kind = KIND[id], noise = kind === 'noise', t = notes[0].t, e = notes[notes.length - 1].e, L = e - t;
  const base = new Array(L), owner = new Array(L);
  for (const n of notes) { n.p = basePitch(S, n.t, n.e, noise); for (let f = n.t; f < n.e; f++) { base[f - t] = n.p; owner[f - t] = n; } }
  const vol = [], arp = [], duty = [], res = [];
  for (let i = 0; i < L; i++) {
    const s = S[t + i]; vol.push(kind === 'tri' ? 15 : s.v); duty.push(s.d | 0);
    if (noise) { arp.push(s.p - base[i]); res.push(0); continue; }
    arp.push(0); res.push(s.p - base[i]);
  }
  if (TONE(kind)) {
    // the engine's own glide for a portamento note: what is left is the residual
    for (const n of notes) if (n.port) {
      const i0 = n.t - t, from = i0 > 0 ? S[n.t - 1].p : n.p, st = n.port / 16; let p = from;
      for (let i = i0; i < n.e - t; i++) { const d = n.p - p; p = Math.abs(d) <= st ? n.p : p + Math.sign(d) * st; res[i] = S[t + i].p - p; }
    }
    // jumps inside a note are its arpeggio; a pitch that only moves smoothly is all pitch macro
    for (const n of notes) {
      let jumps = false; for (let f = n.t + 1; f < n.e; f++) if (Math.abs(S[f].p - S[f - 1].p) >= 0.6) jumps = true;
      if (!jumps) continue;
      for (let f = n.t; f < n.e; f++) { const i = f - t, a = Math.round(res[i]); arp[i] = a; res[i] -= a; }
    }
  }
  // vibrato: an even wobble from the start of the run
  let vib = null;
  if (TONE(kind) && !notes.some(n => n.port)) {
    const qs = []; for (let i = 0; i < L; i++) qs.push(stepAt(kind, S[t + i].p)); qs.sort((a, b) => a - b);
    const q = qs[qs.length >> 1], known = vibOf ? vibOf(L) : null;
    // a vibrato wobbles on one arpeggio step: a chord's notes sit apart only by the period table's own steps, which
    // repeat with the arpeggio and would pass for an even wobble
    const wobbles = k0 => { const span = new Map(); for (let i = k0; i < L; i++) { const o = span.get(arp[i]) || [Infinity, -Infinity]; span.set(arp[i], [Math.min(o[0], res[i]), Math.max(o[1], res[i])]); } return [...span.values()].some(([u, w]) => w - u >= Math.max(1.5 / 16, q * 0.75)); };
    vib = findVib(res, known, q);
    if (vib && !wobbles(0)) vib = null;
    if (vib && L < vib.P * 1.5 && !known) vib = null;
    // the channel's vibrato on a run too short (or too coarse in pitch) to show it alone: the run stays within its
    // reach; a scoop or bend at the start (a pitch macro under the vibrato) is what the frames past it leave
    let lo = Infinity, hi = -Infinity; for (const v of res) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (!vib && known && L >= 3 && hi - lo >= Math.max(1.5 / 16, q * 0.75)) {
      const reach = known.A + q * 0.75 + 0.5 / 16;
      for (const k0 of [0, 1, 2, 3, 4, 6]) {
        if (L - k0 < 3) break;
        const rest = res.slice(k0), med = rest.slice().sort((a, b) => a - b)[rest.length >> 1];
        if (!rest.every(v => Math.abs(v - med) <= reach)) continue;
        if (!wobbles(k0)) break;
        vib = { A: known.A, P: known.P, c: med, bend: k0 };
        // the bend under the vibrato: what the frames before k0 show, less the wobble carried back to them
        if (k0) { const f = fitVib(rest, known.P, q); if (f) vib.wob = i => { const w = 2 * Math.PI * (i - k0) / known.P; return f.a * Math.sin(w) + f.b * Math.cos(w); }; }
        break;
      }
    }
  }
  // the pitch macro (1/16 semitone, cumulative), with the period table's own steps taken as no change
  const R = []; let prev = 0;
  for (let i = 0; i < L; i++) {
    const want = (vib ? (vib.bend && i < vib.bend ? res[i] - (vib.wob ? vib.wob(i) : 0) : vib.c) : res[i]) * 16, q = TONE(kind) ? stepAt(kind, S[t + i].p) * 16 : 0;
    if (Math.abs(want - prev) > Math.max(0.5, q * 0.6)) prev = Math.round(want);
    R.push(prev);
  }
  const x = { kind, t, e, L, notes, vol, arp, pit: R, duty, vib, abs: base.map((b, i) => b + arp[i]), obs: TONE(kind) && !vib && !notes.some(n => n.port) ? Array.from({ length: L }, (_, i) => S[t + i].p) : null };
  // the chips' own settings
  const s0 = S[t];
  if (kind === 'fm') { x.custom = s0.x ? s0.x.slice() : null; x.sus = !!s0.sus; }
  if (kind === 'fds' || kind === 'n163') { x.wave = []; for (let i = 0; i < L; i++) x.wave.push(S[t + i].w); }
  if (kind === 'fds') { let k = -1; for (let i = 0; i < L; i++) if (S[t + i].m) { k = i; break; } if (k >= 0) { const m = S[t + k].m; x.fmod = { tab: m.tab.slice(), depth: m.depth, rate: m.rate, rel: false, delay: k }; } }
  if (kind === 'ay') {
    let np = 8, env = 0, envX = 0;
    for (let i = 0; i < L; i++) { const s = S[t + i]; if (s.d & 2) np = s.x.np; if (s.d & 4 && s.x.env) { env = s.x.env; if (s.x.ep && s.x.per) envX = Math.max(-4, Math.min(8, Math.round(Math.log2(s.x.per / 16 / s.x.ep)))); } }
    x.np = np; x.env = env; x.envX = envX;
  }
  return x;
}

/* ---------------- 3. instruments ---------------- */
// a per-frame sequence → a macro that plays it back (the last value holds; a loop repeats); `zero`: past the end it adds nothing
const holdLen = a => { let h = a.length; while (h > 1 && a[h - 2] === a[a.length - 1]) h--; return h; };
function pack(raw, zero) {
  const n = raw.length; if (!n) return null;
  let h = n;
  if (zero) { while (h > 0 && raw[h - 1] === 0) h--; if (!h) return null; }
  else { while (h > 1 && raw[h - 2] === raw[n - 1]) h--; }
  let best = CS.mac(raw.slice(0, h));
  for (let q = 2; q <= Math.min(64, n >> 1); q++) {
    let i = n - 1; while (i - q >= 0 && raw[i] === raw[i - q]) i--;
    const s = Math.max(0, i + 1 - q);
    if (n - s >= 2 * q && s + q < best.v.length) best = CS.mac(raw.slice(0, s + q), s);
  }
  return best;
}
const velOf = V => Math.round(V * 127 / 15);
/* The volume a channel shows is the macro's step times the note's velocity volume V (engine: max(1, ceil(m·V/15))).
   An instrument keeps, per frame, the range of macro steps every run it plays agrees with; a run fits when some V
   leaves every frame's range open. The macro is read out of the ranges at the end. */
function volRange(e, V) { if (e <= 0) return [0, 0]; const lo = Math.floor((e - 1) * 15 / V) + 1, hi = Math.min(15, Math.floor(e * 15 / V)); return lo <= hi ? [lo, hi] : null; }
function fitVol(I, E, Vs) {
  for (const V of Vs) {
    const nr = []; let ok = true;
    for (let i = 0; i < E.length && ok; i++) { const r = volRange(E[i], V); if (!r) { ok = false; break; } const lo = Math.max(r[0], I.lo[i]), hi = Math.min(r[1], I.hi[i]); if (lo > hi) ok = false; else nr.push([lo, hi]); }
    if (ok) return { V, nr };
  }
  return null;
}
const allV = [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const prefix = (a, b) => { for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) return false; return true; };
const sameArr = (a, b) => (!a && !b) || (a && b && a.length === b.length && a.every((v, i) => v === b[i]));
function sameExt(a, b, waves) {
  if (a.kind === 'fm') return sameArr(a.custom, b.custom) && a.sus === b.sus;
  if (a.kind === 'fds' && JSON.stringify(a.fmod || null) !== JSON.stringify(b.fmod || null)) return false;
  if (a.kind === 'ay') return a.np === b.np && a.env === b.env && a.envX === b.envX;
  return true;
}

/* Fitting a run's volume to an instrument at velocity volume V. The instrument holds, per frame, the range of steps
   its runs agree with: the sustain (played while the note is held; past its end the last step holds) and, once two
   runs show it, the release tail (played from the note's end: what a note sounds after its gate, the same however
   long it was held). rt is how many of the run's last frames are the tail (0: none — a note cut by the next). */
function fitAt(sus, tail, r, V, rt) {
  const L = r.L, nS = L - rt, Ls = sus.length; if (nS < 1 || (rt && (!tail || tail.length < rt))) return null;
  const ns = sus.slice(), nt = tail ? tail.slice() : null;
  for (let i = 0; i < nS; i++) {
    const R = volRange(r.vol[i], V); if (!R) return null;
    const k = Math.min(i, Ls - 1), lo = Math.max(R[0], ns[k][0]), hi = Math.min(R[1], ns[k][1]); if (lo > hi) return null; ns[k] = [lo, hi];
  }
  for (let i = 0; i < rt; i++) {
    const R = volRange(r.vol[nS + i], V); if (!R) return null;
    const lo = Math.max(R[0], nt[i][0]), hi = Math.min(R[1], nt[i][1]); if (lo > hi) return null; nt[i] = [lo, hi];
  }
  return { sus: ns, tail: nt, ext: nS > Ls };
}
const FULL = () => [0, 15];
// run r on instrument I: { V, rt, sus, tail, ext } or null; a tail is found here when the instrument has none yet.
// A note that falls silent has played the whole tail (with a release point, every note's end plays it); one the next
// note cuts may have played part of it, or none.
// (A note that falls silent without the tail has decayed to nothing in the sustain: 'z', its next frame a step of 0,
// and its gate held to the next note, so the release never comes.)
const rtOpts = (r, n) => { if (!n) return [0]; if (r.silentEnd) return [n, 'z']; const o = []; for (let k = n; k >= 0; k--) o.push(k); return o; };
const zRun = r => ({ L: r.L + 1, vol: r.vol.concat([0]) });
function fitAt2(sus, tail, r, V, rt) { return rt === 'z' ? fitAt(sus, tail, zRun(r), V, 0) : fitAt(sus, tail, r, V, rt); }
function fitRun(I, r) {
  for (const rt of rtOpts(r, I.tail ? I.tail.length : 0)) for (const V of allV) { const f = fitAt2(I.sus, I.tail, r, V, rt); if (f) return Object.assign(f, { V, rt }); }
  if (I.tail || !r.silentEnd) return null;
  // the run ends unlike the instrument: that end may be the release tail; every run so far must still fit with it
  const pk = Math.max(1, ...r.vol), Vs = [pk].concat(allV.filter(v => v !== pk));
  for (let rt = 1; rt <= Math.min(24, r.L - 1); rt++) {
    for (const V of Vs) {
      let f = fitAt(Array.from({ length: Math.max(I.sus.length, r.L) }, FULL), Array.from({ length: rt }, FULL), r, V, rt);
      if (!f) continue;
      let sus = f.sus, tail = f.tail, ok = true; const pick = new Map();
      for (const q of I.runs) {
        let g = null; for (const qt of rtOpts(q, rt)) { g = fitAt2(sus, tail, q, q.V, qt); if (g) { pick.set(q, qt); break; } }
        if (!g) { ok = false; break; } sus = g.sus; tail = g.tail;
      }
      if (!ok) break;   // (another V for this run would not help the others)
      for (const [q, qt] of pick) q.rt = qt;
      I.sus = sus; I.tail = tail; return Object.assign(f, { V, rt, sus, tail });
    }
  }
  return null;
}
// pitch macros that agree to a sixteenth of a semitone are the same (what the period table rounds apart)
// a pitch macro another run's can stand for: a 1/16 off only where the chip's period table cannot tell the two apart
const DIV = { pulse: 16, vpulse: 16, mpulse: 16, tri: 32, saw: 14, ay: 16 };
const heardAs = (kind, p) => (DIV[kind] ? Math.round(CS.CPU / (DIV[kind] * mtof(p))) : Math.round(p * 16));
const prefixPit = (a, r, c) => {
  // (against the pitch the run was heard at, where it shows plainly; under a vibrato or a slide a 1/16 is lost anyway)
  const b = r.pit; for (let i = 0; i < b.length; i++) { if (a[i] == null) return false; const d = Math.abs(a[i] + c - b[i]); if (d > 1 || (d && (r.kind === 'noise' || (r.obs && heardAs(r.kind, r.abs[i] + (a[i] + c) / 16) !== heardAs(r.kind, r.obs[i]))))) return false; }
  return true;
};
// the fine tuning (1/16 semitone, a note's own) a run takes to play with another run's pitch macro: 0 when it needs
// none, null when no one detune will do (the same shape, shifted: a detuned part, the tracker's Pxx)
const pitOff = (a, r) => {
  if (prefixPit(a, r, 0)) return 0;
  if (r.kind === 'noise' || !r.pit.length || a[0] == null) return null;
  const c = r.pit[0] - a[0]; return c && Math.abs(c) <= 32 && prefixPit(a, r, c) ? c : null;
};
function instruments(runs, waves) {
  const fams = new Map();
  for (const r of runs) { const fam = CS.famOf(r.kind); if (!fam) continue; if (!fams.has(fam)) fams.set(fam, []); fams.get(fam).push(r); }
  const insts = [];
  for (const [fam, list] of fams) {
    // the longest runs first (they show the most of an instrument), the loudest first among equals (the finest steps)
    list.sort((a, b) => b.L - a.L || Math.max(...b.vol) - Math.max(...a.vol));
    const mine = [];
    for (const r of list) {
      let hit = null, fit = null, fine = 0;
      for (const I of mine) {
        const c = pitOff(I.pit, r);
        if (c == null || !prefix(I.arp, r.arp) || !prefix(I.duty, r.duty) || (r.wave && !prefix(I.wave, r.wave)) || !sameExt(I.src, r, waves)) continue;
        if (!!I.chord !== !!r.chord || (r.chord && (I.chord.cspd !== r.chord.cspd || I.chord.cdir !== r.chord.cdir))) continue;
        fit = fitRun(I, r); if (fit) { hit = I; fine = c; break; }
      }
      if (!hit) {
        hit = { fam, src: r, sus: r.vol.map(FULL), tail: null, ext: false, arp: r.arp, pit: r.pit, duty: r.duty, wave: r.wave, chord: r.chord, runs: [] };
        fit = fitAt(hit.sus, null, r, Math.max(1, ...r.vol), 0); fit.V = Math.max(1, ...r.vol); fit.rt = 0; mine.push(hit);
      }
      hit.sus = fit.sus; hit.tail = fit.tail; if (fit.ext) hit.ext = true;
      hit.runs.push(r); r.inst = hit; r.V = fit.V; r.rt = fit.rt; r.fine = fine;
    }
    // the macro: the loudest step each frame's range allows (what a run at full velocity shows)
    for (const I of mine) {
      const used = Math.max(1, ...I.runs.map(r => (r.rt === 'z' ? r.L + 1 : r.L - (r.rt || 0))));
      I.vol = I.sus.slice(0, Math.min(I.sus.length, used)).map(x => x[1]); I.rel = I.tail ? I.tail.map(x => x[1]) : null;
    }
    // instruments that differ only in loudness, at velocities that do not overlap, are one instrument's layers
    const merged = [];
    for (const I of mine) {
      I.vels = I.runs.map(r => velOf(r.V)); I.vlo = Math.min(...I.vels); I.vhi = Math.max(...I.vels);
      const host = merged.find(H => H.layers.length < 4 && H.layers[0].src.kind === I.src.kind &&
        sameMoves(H.layers[0], I) && H.layers.every(L => L.vhi < I.vlo || L.vlo > I.vhi));
      if (host) host.layers.push(I); else merged.push({ fam, layers: [I] });
    }
    for (const M of merged) { M.layers.sort((a, b) => a.vlo - b.vlo); insts.push(M); }
  }
  return insts;
}
// two shapes that move the same way (arpeggio, pitch, duty, waves, chord) and differ only in their volume
function sameMoves(A, B) {
  const n = Math.min(A.src.L, B.src.L);
  return prefix(A.arp.slice(0, n), B.arp.slice(0, n)) && prefix(A.pit.slice(0, n), B.pit.slice(0, n)) && prefix(A.duty.slice(0, n), B.duty.slice(0, n)) &&
    sameExt(A.src, B.src) && !A.chord === !B.chord && !(A.src.wave || B.src.wave) && !sameArr(A.vol, B.vol);
}
// one of our layers from a shape
function toLayer(I, waves, from) {
  const r = I.src, kind = r.kind, L = CS.layer({ from });
  if (kind === 'tri') L.vol = CS.mac([15]);
  else if (I.rel) { const S = I.ext ? CS.mac(I.vol.slice(0, holdLen(I.vol))) : pack(I.vol); L.vol = CS.mac(S.v.concat(I.rel, [0]), S.loop, S.v.length); }
  else L.vol = I.ext ? CS.mac(I.vol.slice(0, holdLen(I.vol))) : pack(I.vol);
  L.arp = r.chord ? null : pack(I.arp, false); if (L.arp && L.arp.v.length === 1 && L.arp.v[0] === 0) L.arp = null;
  L.pit = TONE(kind) ? pack(I.pit.map((v, i) => v - (i ? I.pit[i - 1] : 0)), true) : null;
  const dset = new Set(I.duty), d0 = I.duty[0] | 0;
  if (kind === 'pulse' || kind === 'mpulse' || kind === 'vpulse') { if (dset.size > 1) L.duty = pack(I.duty); else L.d = d0; }
  if (kind === 'noise') { if (dset.size > 1) L.duty = pack(I.duty); else L.mode = d0 & 1; }
  if (kind === 'fm') { if (dset.size > 1) L.duty = pack(I.duty); L.patch = d0; L.sus = !!r.sus; if (r.custom) L.custom = r.custom; }
  if (kind === 'ay') { if (dset.size > 1) L.duty = pack(I.duty); L.ay = d0 & 7; L.np = r.np; L.env = r.env; L.envX = r.envX; }
  if (kind === 'fds' || kind === 'n163') {
    const ids = [...new Set(I.wave)], loc = I.wave.map(w => ids.indexOf(w));
    if (kind === 'fds') L.fdsw = ids.map(w => waves[w].slice(0, 64)); else L.nw = ids.map(w => waves[w].slice());
    if (ids.length > 1) L.duty = pack(loc);
    if (kind === 'fds' && r.fmod) L.fmod = r.fmod;
  }
  if (r.chord) { L.cspd = r.chord.cspd; L.cdir = r.chord.cdir; }
  return L;
}
// a run that plays a fast arpeggio of distinct notes from its start, looping, is a chord on one channel
function chordOf(r) {
  if (r.notes.length !== 1 || r.L < 6) return null;
  const a = r.arp;
  for (let spd = 1; spd <= 4; spd++) for (let len = 2; len <= 6; len++) {
    const q = spd * len; if (r.L < 2 * q) continue;
    const st = []; for (let k = 0; k < len; k++) st.push(a[k * spd]);
    if (new Set(st).size !== len || Math.min(...st) !== 0) continue;
    if (!a.every((v, i) => v === st[Math.floor(i / spd) % len])) continue;
    const off = st.slice().sort((x, y) => x - y);
    for (let dir = 0; dir <= 3; dir++) { const sq = CS.chordSeq(off, dir); if (sq.length === len && sq.every((v, i) => v === st[i])) return { off, cspd: spd, cdir: dir }; }
  }
  return null;
}

/* ---------------- 4. the grid ---------------- */
/* onsets: [[frame, weight, channel], …]. The row length R (frames a 16th, any real number: a driver's tempo often
   gives rows of 6, 6, 7, 6 … frames) and the phase that put the notes of most channels on the grid: each channel's
   share of notes on it, the median over the channels (an echo channel, a part played a few frames late, does not pull
   the grid). Of the grids that do nearly as well, the coarsest (a few delayed notes or flams do not make it finer);
   one coarser than 10.5 frames is taken as 8ths and halved. A row of a fraction of frames becomes a groove. */
function gridScore(byCh, R) {
  // a note at t is on the grid of phase φ when floor(φ + mR) = t for some m: (t mod R) in (φ − 1, φ]
  const U = byCh.map(l => {
    const u = l.map(([t, w]) => [((t % R) + R) % R, w]).sort((a, b) => a[0] - b[0]), xs = u.map(x => x[0]), cw = [0];
    for (const x of u) cw.push(cw[cw.length - 1] + x[1]);
    return { u, xs, cw, W: cw[cw.length - 1] };
  });
  const le = (xs, x) => { let lo = 0, hi = xs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] <= x + 1e-9) lo = m + 1; else hi = m; } return lo; };
  const cnt = (C, phi) => { const a = phi - 1; let s = C.cw[le(C.xs, phi)] - C.cw[le(C.xs, a)]; if (a < 0) s += C.W - C.cw[le(C.xs, a + R)]; return s / C.W; };
  let best = null; const tried = new Set();
  for (const C of U) for (const [u] of C.u) {
    const phi = u, key = Math.round(u * 4096); if (tried.has(key)) continue; tried.add(key);
    const hs = U.map(c => cnt(c, phi)).sort((a, b) => a - b), med = hs[(hs.length - 1) >> 1], mean = hs.reduce((a, b) => a + b, 0) / hs.length;
    if (!best || med > best.med + 1e-9 || (Math.abs(med - best.med) < 1e-9 && mean > best.hit)) best = { R, phase: phi, med, hit: mean };
  }
  return best;
}
function tempo(onsets, len) {
  if (onsets.length < 4) return { t16: 6, groove: null, phase: 0, R: 6 };
  const chs = [...new Set(onsets.map(o => o[2]))];
  let byCh = chs.map(c => onsets.filter(o => o[2] === c)).filter(l => l.length >= 4);
  if (!byCh.length) byCh = [onsets];
  byCh = byCh.map(l => (l.length > 160 ? l.filter((_, i) => i % Math.ceil(l.length / 160) === 0) : l));   // a sample is enough
  const res = [];
  for (let R = 2; R <= 24 + 1e-9; R += 1 / 16) res.push(gridScore(byCh, R));
  // a row that is not a simple fraction (a tracker tempo of 142 at speed 6: 6.338 frames) is too narrow a peak for
  // that search: each candidate is followed along the song instead (each note to its nearest row, the rows' times
  // fitted by a line), and the fitted length scored
  const all = [...new Set(onsets.map(o => o[0]))].sort((a, b) => a - b);
  const seeds = res.slice().sort((a, b) => b.med - a.med || b.R - a.R).slice(0, 8);
  for (let R = 3; R <= 13; R += 1 / 8) seeds.push({ R, phase: 0 });
  for (const sd of seeds) {
    let R = sd.R, phi = sd.phase || 0;
    // over a window that doubles (so a small error in the length never puts a note on the wrong row)
    for (let win = R * 24; ; win *= 2) {
      for (let it = 0; it < 2; it++) {
        let n = 0, sk = 0, st = 0, skk = 0, skt = 0;
        for (const t of all) { if (t > all[0] + win) break; const k = Math.round((t - phi) / R), e = t - (phi + k * R); if (Math.abs(e) > R / 4) continue; n++; sk += k; st += t; skk += k * k; skt += k * t; }
        const det = n * skk - sk * sk; if (n < 6 || Math.abs(det) < 1e-9) break;
        const R2 = (n * skt - sk * st) / det; if (!(R2 >= 2 && R2 <= 24)) break; R = R2; phi = (st - R * sk) / n;
      }
      if (win > all[all.length - 1] - all[0]) break;
    }
    // (and its multiples: the fit may lock onto a fraction of the row)
    if (R >= 2 && R <= 24) for (let m = 2; m * R <= 24; m++) res.push(gridScore(byCh, m * R));
    if (R >= 2 && R <= 24) { const gs = gridScore(byCh, R); res.push(gs); }
  }
  const maxM = Math.max(...res.map(x => x.med));
  const ok = res.filter(x => x.med >= maxM - 0.1).sort((x, y) => y.R - x.R);
  // the coarsest that does well, and of the lengths within a frame's 1/16 of it the best
  let g = ok[0]; for (const x of ok) if (Math.abs(x.R - g.R) < 0.07 && x.med > g.med) g = x;
  while (g.R > 10.5) { const h = gridScore(byCh, g.R / 2); if (h.med < g.med - 0.1) break; g = h; }
  // a simple length that does as well wins (a fitted 6.05 over a short jingle is a 6)
  for (const b of [1, 2, 3, 4]) { const c = gridScore(byCh, Math.round(g.R * b) / b); if (c.med >= g.med - 0.02) { g = c; break; } }
  // the length as a fraction with a small denominator (a groove that repeats soon)
  let R = g.R, num = Math.round(R), den = 1;
  for (let b = 1; b <= 32; b++) { const a = Math.round(R * b); if (Math.abs(a / b - R) * Math.min(64, len / R) < 0.5) { num = a; den = b; break; } }
  if (den === 1 && Math.abs(num - R) > 0.004) { den = 32; num = Math.round(R * 32); }
  R = num / den; const ph = g.phase, out = { t16: Math.max(1, Math.round(R)), groove: null, phase: Math.floor(ph + 1e-9), hit: g.hit, R };
  if (den > 1) { const gr = []; for (let k = 0; k < den; k++) gr.push(Math.floor(ph + (k + 1) * R + 1e-9) - Math.floor(ph + k * R + 1e-9)); out.groove = gr; }
  return out;
}

/* ---------------- 5. the project ---------------- */
function build(info, songs, opt) {
  opt = opt || {};
  const proj = { v: 1, title: info.title || 'NSF', author: info.author || '', copyright: info.copyright || '', chips: {}, insts: [], samples: [], songs: [] };
  for (const k in info.chips) proj.chips[k] = true;
  const waves = [], waveKey = new Map(), smpKey = new Map();
  const runsAll = [], perSong = [];
  for (const { song, dec } of songs) {
    // waves and samples of every song in one list
    const wmap = dec.waves.map(w => { const k = w.join(','); if (!waveKey.has(k)) { waveKey.set(k, waves.length); waves.push(w); } return waveKey.get(k); });
    const smap = dec.samples.map(s => { const k = s.rate + '|' + s.loop + '|' + s.data.join(','); if (!smpKey.has(k)) { smpKey.set(k, proj.samples.length); proj.samples.push({ name: 'Sample ' + (proj.samples.length + 1), data: s.data, rate: s.rate, loop: s.loop, dac: s.dac }); } return smpKey.get(k); });
    const tracks = {}, runs = [];
    let nC = 0;
    const segs = {}, onsets = [];
    for (const id of dec.ids) {
      const S = dec.ch[id], kind = KIND[id];
      if (kind === 'fds' || kind === 'n163') for (const s of S) if (s && s.w != null) s.w = wmap[s.w];
      if (kind === 'n163') for (const s of S) if (s && s.v > 0) nC = Math.max(nC, s.nC || 1);
      const notes = segment(id, S, dec.len); if (!notes.length) continue;
      segs[id] = notes; for (const n of notes) if (!n.soft) onsets.push([n.t, n.slur ? 0.25 : 1, id]);
    }
    // the grid, then the starts the levels alone could not place to the frame (a release tail running into a soft
    // attack) go to the grid line next to them
    const tm = tempo(onsets, dec.len), R = tm.R || tm.t16;
    const onGrid = t => { const m = Math.round((t - tm.phase) / R); return Math.floor(tm.phase + m * R + 1e-9) === t; };
    for (const id in segs) segs[id].forEach((n, k, A) => {
      if (!n.soft || onGrid(n.t)) return;
      const pv = A[k - 1], d = onGrid(n.t + 1) && n.t + 1 < n.e - 1 ? 1 : onGrid(n.t - 1) && pv && pv.e === n.t && n.t - 1 > pv.t + 1 ? -1 : 0;
      if (!d) return; if (pv && pv.e === n.t) pv.e += d; n.t += d;
    });
    for (const id in segs) {
      const S = dec.ch[id], kind = KIND[id], notes = segs[id];
      if (kind === 'dpcm') { tracks[id] = { notes: notes.map(n => Object.assign({ t: n.t, d: n.e - n.t + 1, p: smap[n.p], v: 127, i: 0 }, n.cut ? { fx: { dcut: 1 } } : {})) }; continue; }
      // runs: a note and the slurred notes that follow it without a break
      const chains = []; for (const n of notes) { const c = chains[chains.length - 1]; if (n.slur && c && c[c.length - 1].e === n.t) c.push(n); else chains.push([n]); }
      let rs = chains.map(c => chainShape(id, S, c, null));
      // the channel's vibrato, read from the runs long enough to show it, tried on the short ones
      const vibs = rs.filter(r => r.vib).map(r => r.vib);
      if (vibs.length) {
        vibs.sort((a, b) => a.P - b.P); const kv = vibs[vibs.length >> 1];
        rs = rs.map((r, k) => (r.vib ? r : chainShape(id, S, chains[k], () => kv).vib ? chainShape(id, S, chains[k], () => kv) : r));
      }
      rs.forEach((r, k) => { r.id = id; r.chord = chordOf(r); const nx = rs[k + 1]; r.nextT = nx ? nx.t : null; r.silentEnd = r.e < dec.len && !(nx && nx.t === r.e) && !(S[r.e] && S[r.e].v > 0); });
      runs.push(...rs); tracks[id] = { notes: [], runs: rs };
    }
    if (nC) proj.chips.N163 = Math.max(CS.n163Count(proj.chips) && proj.chips.N163 !== true ? proj.chips.N163 : 0, nC);
    runsAll.push(...runs);
    perSong.push({ song, dec, tracks, tm });
  }
  // instruments over every song, so a sound used in several songs is one instrument
  const insts = instruments(runsAll, waves);
  // each named by what it does (a chord, an arpeggio, a bend, a pluck that dies away, a held lead), numbered among
  // the ones that share a name
  const charOf = M => {
    const L = M.layers[M.layers.length - 1], kind = L.src.kind, v = L.vol || [], pk = Math.max(1, ...v), end = v.length ? v[v.length - 1] : 0;
    if (kind === 'noise') return v.length <= 8 || end === 0 && v.length <= 14 ? 'Hat' : L.arp.some(x => x) ? 'Drum' : v.length <= 30 ? 'Snare' : 'Long';
    if (L.src.chord) return 'Chord';
    if (L.arp.some(x => x)) return 'Arp';
    if (Math.abs(L.pit[0] || 0) >= 8) return 'Bend';
    { let turns = 0, dir = 0; for (let i = 1; i < L.pit.length; i++) { const d = Math.sign(L.pit[i] - L.pit[i - 1]); if (d && d !== dir) { if (dir) turns++; dir = d; } } if (turns >= 2) return 'Vibrato'; }   // (a wobble written out: one that starts late)
    if (L.rel && L.vol.length <= 4 && kind !== 'tri') return 'Release';
    if (end <= pk * 0.34 && v.length <= 24) return 'Pluck';
    return kind === 'tri' ? 'Bass' : 'Lead';
  };
  const tags = insts.map(M => (CS.FAM_LABEL[M.fam] || M.fam) + ' ' + charOf(M)), tagN = {}, tagAll = {};
  for (const t of tags) tagAll[t] = (tagAll[t] || 0) + 1;
  insts.forEach((M, k) => {
    const fam = M.fam, t = tags[k]; tagN[t] = (tagN[t] || 0) + 1;
    const I = { name: tagAll[t] > 1 ? t + ' ' + tagN[t] : t, kind: fam, color: CS.COLORS[k % CS.COLORS.length], layers: M.layers.map((L, j) => { const y = toLayer(L, waves, j ? L.vlo : 0); y.name = M.layers.length > 1 ? ['Soft', 'Normal', 'Loud', 'Accent'][j + (M.layers.length < 3 ? 1 : 0)] || 'Layer ' + (j + 1) : 'Normal'; return y; }) };
    proj.insts.push(I); for (const L of M.layers) L.index = proj.insts.length - 1;
  });
  // the notes
  for (const P of perSong) {
    const { dec } = P, s = CS.newSong(info.names && info.names[P.song] ? info.names[P.song] : opt.name ? opt.name(P.song) : 'Song ' + (P.song + 1));
    s.len = dec.len; s.loop = dec.loop;
    const onsets = [];
    for (const id in P.tracks) {
      const tr = P.tracks[id]; if (!tr.runs) { for (const n of tr.notes) onsets.push([n.t, 1, id]); s.tracks[id] = { notes: tr.notes }; continue; }
      const notes = [];
      for (const r of tr.runs) {
        const vel = velOf(r.V), ii = r.inst.index;
        r.notes.forEach((n, k) => {
          let d = n.e - n.t + 1;
          if (k === r.notes.length - 1) { if (r.rt === 'z') d = (r.nextT != null ? r.nextT : dec.len) - n.t + 1; else d -= r.rt || 0; }
          const nn = { t: n.t, d, p: n.p, v: vel, i: ii };
          const fx = {};
          if (k > 0 || n.slur && n.t > 0 && notes.length && notes[notes.length - 1].t + notes[notes.length - 1].d - 1 >= n.t) fx.slur = 1;
          if (n.port) fx.port = n.port;
          if (r.fine) fx.fine = r.fine;
          if (r.vib) { fx.vd = Math.max(1, Math.min(31, Math.round(r.vib.A * 16))); fx.vs = Math.max(1, Math.min(63, Math.round(64 / r.vib.P))); }
          if (Object.keys(fx).length) nn.fx = fx;
          if (r.chord) for (const o of r.chord.off) { const m = JSON.parse(JSON.stringify(nn)); m.p = n.p + o; notes.push(m); }
          else notes.push(nn);
          onsets.push([n.t, k ? 0.25 : 1, id]);
        });
      }
      notes.sort((a, b) => a.t - b.t || a.p - b.p);
      s.tracks[id] = { notes };
    }
    const tm = P.tm;
    s.t16 = tm.t16; if (tm.groove) s.groove = tm.groove;
    const R = tm.R || tm.t16, rows = s.loop >= 0 ? (s.len - s.loop) / R : s.len / R;
    s.bar = Math.abs(rows / 12 - Math.round(rows / 12)) < 0.01 && Math.abs(rows / 16 - Math.round(rows / 16)) > 0.01 ? 12 : 16;
    s.nsfGrid = { hit: tm.hit, phase: tm.phase };
    links(s, tm);
    delete s.nsfGrid;
    proj.songs.push(s);
  }
  if (!proj.songs.length) proj.songs.push(CS.newSong('song1'));
  return proj;
}

/* bars that hold the same notes in a channel become linked patterns: four bars where they can, then two, then one */
function links(s, tm) {
  const R = tm.R || tm.t16, barF = Math.round(s.bar * R); if (Math.abs(barF - s.bar * R) > 1e-6) return;
  const LK = CS.links, out = [], taken = {};
  for (const B of [4, 2, 1]) {
    const len = barF * B;
    for (const id in s.tracks) {
      const tr = s.tracks[id], by = new Map(), used = taken[id] || (taken[id] = []);
      for (let a = tm.phase; a + len <= s.len; a += len) {
        if (used.some(([x, y]) => a < y && x < a + len)) continue;
        const ns = LK.inReg(tr, a, len); if (ns.length < 2) continue;
        const k = LK.sig(ns, a, len); if (!by.has(k)) by.set(k, []); by.get(k).push(a);
      }
      for (const [sig, at] of by) {
        if (at.length < 2) continue;
        const free = at.filter(a => !used.some(([x, y]) => a < y && x < a + len)); if (free.length < 2) continue;
        out.push({ id: out.length, ch: id, len, at: free, sig }); for (const a of free) used.push([a, a + len]);
      }
    }
  }
  if (out.length) s.links = out;
}

CS.nsfNotes = { build, segment, tempo, pack };
})(typeof globalThis !== 'undefined' ? globalThis : this);
