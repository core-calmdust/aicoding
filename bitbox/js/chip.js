/* BITBOX chip — main-thread side: the MML compiler, the DPCM drum samples and the player API.
   Songs are written as text per channel (claude/bitbox-spec.md §4 has the full syntax):
     o4 > <        octave / up / down          l8        default length (1 2 4 8 16 32, 12 24 = triplets)
     c d+ e- r     notes (+ # sharp, - flat), rest; a length and dots may follow: c4. e16
     ^8            tie: extend the previous note     &        slur into the next note (no re-attack)
     =60 4'14      absolute note; after the length, ' sets the key-off in frames (songs with `frames: true`, lab/chipstudio)
     @name         instrument      v0-15 volume     q1-8 gate (eighths of the note before key-off)
     ~d,s          vibrato depth (1/16 semitone) and speed      p<n> portamento speed (0 off)
     y<n> y-       duty override / back to the instrument's      k<n> transpose (semitones)
     [ ... : ... ]n repeat n times (':' = leave on the last pass)  $name macro      L loop point
   Noise notes are written #<period index 0-15>. A song's `drums` line (k s h o c t x + lengths) writes the noise and
   DPCM channels together. `echo` copies one channel into another, delayed and quieter (the classic NES echo). */
(function () {
'use strict';
const CH = ['P1', 'P2', 'T', 'N', 'D', 'V1', 'V2', 'S'];
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/* ---------------- DPCM samples (encoded as real 1-bit delta streams at 33.1 kHz) ---------------- */
function dpcmEncode(fn, secs, start) {
  const rate = 33144, n = Math.floor(rate * secs), bytes = new Uint8Array(Math.ceil(n / 8));
  let lvl = start;
  for (let i = 0; i < n; i++) {
    const want = Math.max(0, Math.min(127, fn(i / rate)));
    const bit = want > lvl ? 1 : 0;
    if (bit) { if (lvl <= 125) lvl += 2; } else if (lvl >= 2) lvl -= 2;
    if (bit) bytes[i >> 3] |= 1 << (i & 7);
  }
  return { bits: bytes, rate: 15, start, loop: false };
}
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const SAMPLES = [
  // 0 kick: a pitch-swept sine with a click
  dpcmEncode(t => { const f = 50 + 140 * Math.exp(-t * 38); const ph = 2 * Math.PI * (50 * t + 140 * (1 - Math.exp(-t * 38)) / 38); const e = Math.exp(-t * 16); return 64 + 62 * Math.sin(ph) * e + (t < 0.004 ? 30 : 0); }, 0.2, 64),
  // 1 snare: tone + noise body
  (() => { seed = 777; return dpcmEncode(t => 64 + (Math.sin(2 * Math.PI * 190 * t) * 30 * Math.exp(-t * 30) + (rnd() * 2 - 1) * 58 * Math.exp(-t * 18)), 0.18, 64); })(),
  // 2 low tom
  dpcmEncode(t => { const ph = 2 * Math.PI * (90 * t + 60 * (1 - Math.exp(-t * 20)) / 20); return 64 + 58 * Math.sin(ph) * Math.exp(-t * 11); }, 0.28, 64),
  // 3 high tom
  dpcmEncode(t => { const ph = 2 * Math.PI * (150 * t + 90 * (1 - Math.exp(-t * 20)) / 20); return 64 + 56 * Math.sin(ph) * Math.exp(-t * 12); }, 0.22, 64),
  // 4 taiko (deep drum for the festival songs)
  dpcmEncode(t => { const ph = 2 * Math.PI * (62 * t + 40 * (1 - Math.exp(-t * 14)) / 14); return 64 + 62 * Math.sin(ph) * Math.exp(-t * 7) + (t < 0.006 ? 24 : 0); }, 0.42, 64),
  // 5 clap-ish
  (() => { seed = 99; return dpcmEncode(t => { const b = (t < 0.01 || (t > 0.014 && t < 0.024) || t > 0.03) ? 1 : 0.2; return 64 + (rnd() * 2 - 1) * 60 * b * Math.exp(-t * 22); }, 0.16, 64); })(),
  // 6 heavy snare: a hard click, a low body that drops from 230 to 165 Hz and rings, a long noise tail (IRON ZEPPELIN 4面、こあ「重いバシっとした音」)
  (() => { seed = 4242; return dpcmEncode(t => { const ph = 2 * Math.PI * (165 * t + 65 * (1 - Math.exp(-t * 40)) / 40); return 64 + 44 * Math.sin(ph) * Math.exp(-t * 13) + (rnd() * 2 - 1) * 56 * Math.exp(-t * 8) * (t < 0.002 ? 0 : 1) + (t < 0.003 ? 40 : 0); }, 0.3, 64); })(),
  // 7 heavy kick: a long, deep sweep from 170 down to 42 Hz with a hard click on top (IRON ZEPPELIN のボス、こあ「キックをもっと重く」)
  dpcmEncode(t => { const ph = 2 * Math.PI * (42 * t + 128 * (1 - Math.exp(-t * 26)) / 26); return 64 + 63 * Math.sin(ph) * Math.exp(-t * 9) + (t < 0.004 ? 44 : 0); }, 0.34, 64),
];

/* ---------------- the MML compiler ---------------- */
function compileLine(src, ctx) {
  // expand macros and repeats first (textually), then scan
  src = expandMacros(src, ctx.macros || {});
  src = expandRepeats(src);
  const ev = []; let t = 0, oct = 4, len = 8, inst = 0, vol = 15, gate = 8, vibD = 0, vibS = 0, port = 0, duty = -1, tr = 0;
  let last = null, slur = false, loopAt = null;
  const whole = 16 * ctx.t16;
  const dur = (L, dots) => {
    if (ctx.frames) return L;
    let d = Math.round(whole / L); let add = d;
    for (let i = 0; i < dots; i++) { add = add / 2; d += add; }
    return Math.round(d);
  };
  let i = 0;
  const num = () => { let m = /^-?\d+/.exec(src.slice(i)); if (!m) return null; i += m[0].length; return +m[0]; };
  const lenDots = () => { let L = num(); if (L == null) L = len; let dots = 0; while (src[i] === '.') { dots++; i++; } return dur(L, dots); };
  const gateF = () => { if (src[i] !== "'") return 0; i++; return num() || 0; };   // =60 4'14: 4 frames long, key-off after 14 (held into the next note)
  while (i < src.length) {
    const c = src[i];
    if (/\s|\|/.test(c)) { i++; continue; }
    if (c === 'o') { i++; oct = num(); continue; }
    if (c === '>') { i++; oct++; continue; }
    if (c === '<') { i++; oct--; continue; }
    if (c === 'l') { i++; len = num(); continue; }
    if (c === 'v') { i++; vol = num(); continue; }
    if (c === 'q') { i++; gate = num(); continue; }
    if (c === 'k') { i++; tr = num(); continue; }
    if (c === 'p') { i++; port = num(); continue; }
    if (c === 'y') { i++; if (src[i] === '-') { i++; duty = -1; } else duty = num(); continue; }
    if (c === '~') { i++; vibD = num(); if (src[i] === ',') { i++; vibS = num(); } continue; }
    if (c === '@') { i++; const m = /^[A-Za-z0-9_]+/.exec(src.slice(i)); i += m[0].length; inst = ctx.instIdx(m[0]); continue; }
    if (c === 'L') { i++; loopAt = t; continue; }
    if (c === '&') { i++; slur = true; continue; }
    if (c === '^') { i++; const d = lenDots(); if (last) { last.d += d; } t += d; continue; }
    if (c === 'r') { i++; const d = lenDots(); t += d; last = null; slur = false; continue; }
    if (c === '=') { // absolute MIDI note (used by the pattern generators)
      i++; const p = num(); while (src[i] === ' ') i++; const d = lenDots(); const gf = gateF();
      const n = { t, p: p + tr + (ctx.tr || 0), d, inst, vol, vibD, vibS, port, duty, slur, gate, gf };
      ev.push(n); last = n; slur = false; t += d; continue;
    }
    if (c === '#') { // noise period
      i++; const p = num(); while (src[i] === ' ') i++; const d = lenDots(); const gf = gateF();
      const n = { t, p, d, inst, vol, vibD: 0, vibS: 0, port: 0, duty, slur: false, gate, gf };
      ev.push(n); last = n; t += d; continue;
    }
    if (NOTE[c] != null) {
      i++; let p = NOTE[c];
      while (src[i] === '+' || src[i] === '#' || src[i] === '-') { p += src[i] === '-' ? -1 : 1; i++; }
      const d = lenDots();
      const n = { t, p: (oct + 1) * 12 + p + tr + (ctx.tr || 0), d, inst, vol, vibD, vibS, port, duty, slur, gate };
      ev.push(n); last = n; slur = false; t += d; continue;
    }
    throw new Error('MML: unexpected "' + c + '" near ' + src.slice(Math.max(0, i - 12), i + 12));
  }
  return { ev, len: t, loopAt };
}
function expandMacros(s, M) {
  for (let k = 0; k < 8 && /\$[A-Za-z_]\w*/.test(s); k++) s = s.replace(/\$([A-Za-z_]\w*)/g, (_, n) => { if (M[n] == null) throw new Error('MML: no macro ' + n); return ' ' + M[n] + ' '; });
  return s;
}
function expandRepeats(s) {
  // innermost first
  const re = /\[([^\[\]]*)\](\d*)/;
  for (let guard = 0; re.test(s) && guard < 500; guard++) {
    s = s.replace(re, (_, body, n) => {
      n = n ? +n : 2; const parts = body.split(':');
      let out = ''; for (let k = 0; k < n; k++) out += ' ' + (k === n - 1 && parts.length > 1 ? parts[0] : parts.join(' ')) + ' ';
      return out;
    });
  }
  return s;
}
// to worklet events: [tick, pitch, gate, inst, vol, vibD, vibS, port, duty, slur]
function toEvents(notes) {
  return notes.map(n => {
    const g = n.gf ? n.gf : n.gate >= 8 ? n.d : Math.max(1, Math.round(n.d * n.gate / 8));
    return [n.t, n.p, g, n.inst, n.vol, n.vibD, n.vibS, n.port, n.duty, n.slur ? 1 : 0];
  });
}

/* drum kit -> noise + DPCM. Each piece: [noise inst, noise period, noise vol, dpcm sample or -1] */
const KIT = {
  k: ['dkick', 12, 10, 0],
  s: ['dsnare', 6, 13, 1],
  S: ['dsnareL', 5, 15, 1],
  h: ['dhat', 0, 8, -1],
  H: ['dhat', 1, 11, -1],
  o: ['dohat', 1, 9, -1],
  c: ['dcrash', 3, 12, -1],
  t: [null, 0, 0, 2],
  u: [null, 0, 0, 3],
  T: ['dkick', 13, 7, 4],
  x: ['drim', 2, 11, 5],
  R: ['drise', 14, 12, -1],     // noise riser (rises over a beat) — a pseudo effect into a new section
  Z: ['drev', 4, 12, -1],       // reverse cymbal swell
  g: ['dhat', 0, 4, -1],        // ghost hat
  B: ['dsnareL', 6, 15, 6],     // heavy snare (sample 6)
  K: ['dkick', 13, 12, 7],      // heavy kick (sample 7)
};
function compileDrums(src, ctx) {
  src = expandRepeats(expandMacros(src, ctx.macros || {}));
  const N = [], D = []; let t = 0, len = 8, vol = 15, i = 0, loopAt = null;
  const whole = 16 * ctx.t16;
  const num = () => { const m = /^\d+/.exec(src.slice(i)); if (!m) return null; i += m[0].length; return +m[0]; };
  while (i < src.length) {
    const c = src[i];
    if (/\s|\|/.test(c)) { i++; continue; }
    if (c === 'l') { i++; len = num(); continue; }
    if (c === 'v') { i++; vol = num(); continue; }
    if (c === 'L') { i++; loopAt = t; continue; }
    // stacked hits: k+h plays both
    let pieces = [c]; i++;
    while (src[i] === '+') { pieces.push(src[i + 1]); i += 2; }
    let L = num(); if (L == null) L = len; let d = Math.round(whole / L); if (src[i] === '.') { i++; d = Math.round(d * 1.5); }
    if (c !== 'r') for (const p of pieces) {
      const k = KIT[p]; if (!k) throw new Error('drum: unknown ' + p);
      if (k[0]) N.push({ t, p: k[1], d: Math.min(d, ctx.t16 * 6), inst: ctx.instIdx(k[0]), vol: Math.max(1, Math.round(k[2] * vol / 15)), vibD: 0, vibS: 0, port: 0, duty: -1, slur: false, gate: 8 });
      if (k[3] >= 0) D.push({ t, p: k[3], d, inst: 0, vol: 15, vibD: 0, vibS: 0, port: 0, duty: -1, slur: false, gate: 8 });
    }
    t += d;
  }
  return { N, D, len: t, loopAt };
}

function compileSong(def, bank) {
  const ctx = { t16: def.t16 || 6, frames: !!def.frames, macros: def.macros || {}, instIdx: n => bank.idx(n), tr: def.tr || 0 };   // frames: every length is in frames (songs written by lab/chipstudio)
  const ch = CH.map(() => null); let len = 0, loop = -1;
  CH.forEach((name, k) => {
    if (!def[name]) return;
    const r = compileLine(def[name], ctx);
    ch[k] = r.ev; len = Math.max(len, r.len); if (r.loopAt != null && loop < 0) loop = r.loopAt;
  });
  if (def.drums) {
    const r = compileDrums(def.drums, ctx);
    if (!ch[3]) ch[3] = r.N; else ch[3] = ch[3].concat(r.N).sort((a, b) => a.t - b.t);
    ch[4] = r.D; len = Math.max(len, r.len); if (r.loopAt != null && loop < 0) loop = r.loopAt;
  }
  // key changes: [fromBar, toBar, semitones] shift every pitched note that starts in those bars (not noise or samples),
  // so a section can jump to a new key without rewriting its parts
  if (def.keys) { const bar = 16 * ctx.t16; ch.forEach((c, k) => { if (!c || k === 3 || k === 4) return; for (const n of c) for (const [b0, b1, st] of def.keys) if (n.t >= b0 * bar && n.t < b1 * bar) { n.p += st; break; } }); }
  for (const e of def.echo || []) { // [to, from, delayTicks, volDrop, transpose?, inst?, { srcInst: echoInst }?]
    const to = CH.indexOf(e[0]), from = CH.indexOf(e[1]); if (!ch[from]) continue;
    const L = def.len || len, swap = {};   // (e[6]: the notes of these instruments echo on their own, e.g. a fading close)
    for (const k in e[6] || {}) swap[bank.idx(k)] = bank.idx(e[6][k]);
    const copy = ch[from].map(n => Object.assign({}, n, { t: n.t + e[2], vol: Math.max(1, n.vol - e[3]), p: n.p + (e[4] || 0), inst: swap[n.inst] != null ? swap[n.inst] : e[5] ? bank.idx(e[5]) : n.inst }))
      .filter(n => n.t < L);
    ch[to] = (ch[to] || []).concat(copy).sort((a, b) => a.t - b.t);
  }
  if (def.loop === false) loop = -1;
  const out = { len: def.len || len, loop, ch: ch.map(c => c ? toEvents(c) : []) };
  return out;
}

/* ---------------- a fresh output after the page was away ---------------- */
// (こあ2 2026-12-13「ブラウザからホームに戻って再び復活すると音が遅延することがある」, phones: iOS Safari, Android Chrome) After the
// page has been away (the home screen, another app, the screen locked), a phone can hand the context back with its output
// running far behind what it renders, or 'running' on a clock that stands still. The worklet makes every sound the moment it
// is asked for, so either way all of it comes out late, and suspend() → resume() (shared/phonesnd.js) does not always bring it
// back. So, as 大百科 does for its sounds (phonesnd v4: a sound plays when asked for, or not at all), the first real tap / click /
// key after the page comes back builds a new context and worklet in that gesture (a gesture is what lets iOS start it), the
// song carries on there from where it was (the old worklet tells where; what the game asked for since is passed on after
// it), and the old context is closed. On phones this is done after every return; elsewhere only when the clock stands still
// or the reported output delay has grown. Effects asked for while the sound is not coming out are dropped (Chip.sfx).
// Chip.fresh.log keeps the last steps (rebuild / swap / frozen / lag), Chip.fresh.lag() the reported output delay in ms.
const Fresh = {
  chip: null, next: null, busy: false, away: false, last: -1e9, base: null, clk: null, hideSnap: null,
  ask0: 0, wait: new Map(), seq: 0, tail: [], log: [],
  touch: (() => { try { return matchMedia('(hover: none), (pointer: coarse)').matches; } catch (e) { return false; } })(),   // phones and tablets
  note(ev, x) { this.log.push({ t: Date.now(), ev, x: x == null ? '' : x }); if (this.log.length > 40) this.log.shift(); },
  wall: () => Date.now() / 1000,   // (shared/focusgate.js holds performance.now while the page is hidden)
  watch(chip) {
    if (this.chip) return; this.chip = chip;
    const T = new Map();
    addEventListener('touchstart', e => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, { capture: true, passive: true });
    addEventListener('touchmove', e => { for (const t of e.changedTouches) { const o = T.get(t.identifier); if (o && Math.hypot(t.clientX - o.x, t.clientY - o.y) > 10) o.m = true; } }, { capture: true, passive: true });
    addEventListener('touchend', e => { let tap = false; for (const t of e.changedTouches) { const o = T.get(t.identifier); T.delete(t.identifier); if (o && !o.m) tap = true; } if (tap) this.act('tap'); }, { capture: true, passive: true });
    addEventListener('touchcancel', e => { for (const t of e.changedTouches) T.delete(t.identifier); }, { capture: true, passive: true });
    addEventListener('click', () => this.act('click'), { capture: true, passive: true });
    addEventListener('keydown', e => { if (!e.repeat) this.act('key'); }, { capture: true, passive: true });
    addEventListener('mousedown', () => this.act('mouse'), { capture: true, passive: true });
    const hide = () => {
      if (this.away) return; this.away = true; this.note('hidden');
      const c = chip.ctx; if (c && chip.node && c.state === 'running') this.ask(chip.node, c, 0).then(q => { if (q) this.hideSnap = q; });
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else this.shown(); });
    addEventListener('pagehide', hide); addEventListener('pageshow', () => { if (!document.hidden) this.shown(); });
    setInterval(() => this.tick(), 250);
  },
  shown() { this.clk = null; if (this.away) this.note('shown'); this.came = this.away; this.away = false; },
  // the clock: looked at every 0.25 s while the page is shown, compared over at least 0.3 s
  tick() {
    const c = this.chip.ctx; if (!c || document.hidden) return;
    const w = this.wall(); let ct = 0; try { ct = c.currentTime; } catch (e) { return; }
    if (c.state !== 'running') { this.clk = null; return; }
    if (!this.clk) { this.clk = { w, ct, f: false }; return; }
    const dt = w - this.clk.w;
    if (dt >= 0.3) { const f = ct - this.clk.ct < dt * 0.5; if (f && !this.clk.f) this.note('frozen'); this.clk = { w, ct, f }; }
    // the usual output delay of this device (measured while all is well: not just after a return)
    if (!this.came && !this.clk.f) { const l = lagOf(c); if (l != null && l >= 0) this.base = this.base == null ? l : Math.min(this.base, l); }
  },
  frozen(c) {
    if (!this.clk || c !== this.chip.ctx || c.state !== 'running') return false;
    if (this.clk.f) return true;
    const dt = this.wall() - this.clk.w; if (dt < 0.15) return false;
    let ct = 0; try { ct = c.currentTime; } catch (e) { return false; }
    return ct - this.clk.ct < dt * 0.5;
  },
  lagged(c) { const l = lagOf(c); return l != null && l > 0.15 && l - (this.base == null ? 0.05 : this.base) > 0.12; },
  lag() { const c = this.chip && this.chip.ctx; const l = c ? lagOf(c) : null; return { ms: l == null ? null : Math.round(l * 1000), base: this.base == null ? null : Math.round(this.base * 1000) }; },
  // a real gesture (a tap that did not travel, a click, a key, a mouse button): rebuild if the sound needs it
  act(why) {
    const chip = this.chip, c = chip.ctx;
    if (!c || !chip.node || this.busy || document.hidden || !c.audioWorklet) return;
    const came = this.came, fr = this.frozen(c);
    if (!came && !fr) return;
    this.came = false;
    if (this.wall() - this.last < 2) return;
    if (fr || this.touch || this.lagged(c)) this.rebuild(why + (fr ? ' frozen' : came ? ' back' : ''));
  },
  // ask a worklet where its song is (resolves null if it cannot answer: its context is not running)
  ask(node, c, ms) {
    const id = ++this.ask0, seq = this.seq;
    return new Promise(res => {
      if (!node || c.state !== 'running') return res(null);
      this.wait.set(id, q => { q.seq = seq; q.w = this.wall(); res(q); });
      try { node.port.postMessage({ type: 'snap', id }); } catch (e) { this.wait.delete(id); return res(null); }
      if (ms) setTimeout(() => { if (this.wait.delete(id)) res(null); }, ms);
    });
  },
  got(node, d) { const f = this.wait.get(d.id); if (f) { this.wait.delete(d.id); f(d); } },
  // every message for the music (not the effects) is numbered, so a rebuilt worklet can be handed what came after its snapshot
  keep(m) { if (m.type === 'sfx' || m.type === 'snap') return; this.seq++; this.tail.push({ seq: this.seq, m }); if (this.tail.length > 40) this.tail.shift(); },
  rebuild(why) {
    const chip = this.chip, old = chip.ctx, oldNode = chip.node, AC = window.AudioContext || window.webkitAudioContext, live0 = chip.live() && !chip.away;
    let ctx;
    // (an option the browser ignores, so that shared/phonesnd.js does not hand back its spare context, which was there while the page was away too)
    try { ctx = new AC({ latencyHint: 'interactive', bbFresh: 1 }); } catch (e) { return; }
    if (!ctx.audioWorklet) { try { ctx.close(); } catch (e) {} return; }
    this.busy = true; this.last = this.wall(); this.note('rebuild', why);
    try { if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    try { const b = ctx.createBuffer(1, 1, ctx.sampleRate || 44100), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {}   // opens the output inside the gesture (iOS)
    chip.bind(ctx);
    const done = ok => { this.busy = false; if (!ok) { try { ctx.close(); } catch (e) {} } };
    Promise.all([chip.attach(ctx), this.ask(oldNode, old, 150)]).then(([node, q]) => {
      if (chip.ctx !== old) return done(false);
      // the song where the old worklet has it now: it answered as the tap came, and (if its sound was coming out) went on
      // playing while the new worklet loaded — then whatever the game asked for after that
      let at = 0;
      if (q) at = q.tick + (live0 && !q.paused ? Math.round((this.wall() - q.w) * 60 * (q.tempo || 1)) : 0);
      else if ((q = this.hideSnap)) at = q.tick;
      const song = q && q.name && chip.cur === q.name ? chip.songs[q.name] : null;
      if (song && !(song.loop < 0 && at >= song.len)) node.port.postMessage({ type: 'play', song, name: q.name, tempo: q.tempo, at, snap: q });
      const from = q ? q.seq : -1;
      for (const r of this.tail) if (r.seq > from) node.port.postMessage(r.m);
      if (!q && chip.cur && chip.songs[chip.cur] && chip.songs[chip.cur].loop >= 0 && !this.tail.some(r => r.m.type === 'play')) node.port.postMessage({ type: 'play', song: chip.songs[chip.cur], name: chip.cur, tempo: 1, at: 0 });
      chip.ctx = ctx; chip.node = node; this.clk = null; this.hideSnap = null;
      if (chip.away || document.hidden) ctx.suspend();
      try { oldNode.port.postMessage({ type: 'stop' }); oldNode.disconnect(); } catch (e) {}
      // closed without going through shared/phonesnd.js's close(), which would start keeping a spare context on every tap
      try { const p = Object.getPrototypeOf(old).close.call(old); if (p && p.catch) p.catch(() => {}); } catch (e) {}
      this.note('swap', (q ? (q.name || '-') + '@' + at : 'no snap') + ' ' + ctx.state);
      done(true);
      if (chip.onState) chip.onState();
    }).catch(err => { console.warn('chip rebuild', err); this.note('fail', String(err)); done(false); });
  },
};
// the delay between what the context renders and what is heard, as the browser reports it (s)
function lagOf(c) {
  try { if (c.getOutputTimestamp && c.state === 'running') { const o = c.getOutputTimestamp(); if (o && o.contextTime > 0) { const v = c.currentTime - o.contextTime; if (v >= 0 && v < 5) return v; } } } catch (e) {}
  return typeof c.outputLatency === 'number' && c.outputLatency > 0 ? c.outputLatency + (c.baseLatency || 0) : null;
}

/* ---------------- CHIP STUDIO's songs in place of the game's (lab/chipstudio「BITBOX で鳴らす」) ---------------- */
// With ?studio=1 the songs the studio left in localStorage play instead of the game's own, for the game they were made for
// (the same music global). Nothing changes without the parameter.
function studioMusic(m) {
  try {
    if (!/[?&]studio=1/.test(location.search)) return m;
    const ov = JSON.parse(localStorage.getItem('chipstudio-bitbox') || 'null');
    if (ov && ov.global && ov.music && window[ov.global] === m) return ov.music;
  } catch (e) {}
  return m;
}

/* ---------------- player ---------------- */
const Chip = {
  ctx: null, node: null, ready: null, bank: null, songs: {}, sfxs: {}, cur: null, musVol: 0.9, sfxVol: 0.9, onEnd: null,
  defineBank(insts, hw) {
    // hw: the game's songs are mixed like the cartridge on real hardware, as an NSF player plays them (IRON ZEPPELIN)
    this.hw = !!hw;
    const names = insts.map(i => i.name);
    this.bank = { list: insts, idx: n => { const k = names.indexOf(n); if (k < 0) throw new Error('no instrument ' + n); return k; } };
  },
  // another game takes the cabinet (the hall switches games without reloading): its instruments, songs and effects
  useMusic(m) {
    m = studioMusic(m);
    this.held = null; this.stop(); this.defineBank(m.insts, m.hw); this.songs = {}; this.sfxs = {}; this.addSongs(m.songs); this.addSfx(m.sfx);
    this.post({ type: 'insts', insts: this.bank.list, samples: SAMPLES, hw: this.hw });
  },
  addSongs(defs) { for (const k in defs) this.songs[k] = compileSong(defs[k], this.bank); },
  addSfx(defs) {
    for (const k in defs) {
      const d = defs[k], ctx = { t16: 1, frames: true, macros: {}, instIdx: n => this.bank.idx(n) };
      const ch = [d.A, d.B, d.N].map(s => s ? toEvents(compileLine(s, ctx).ev) : null);
      this.sfxs[k] = { ch, pri: d.pri || 1 };
    }
  },
  init() {
    if (this.ready) return this.ready;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return (this.ready = Promise.resolve(false));
    this.ctx = new AC({ latencyHint: 'interactive' }); this.bind(this.ctx);
    // resume inside the tap/key that created it: the worklet loads asynchronously, and a resume() after that
    // is outside the gesture, which some browsers ignore
    if (this.ctx.state !== 'running') this.ctx.resume();
    if (!this.ctx.audioWorklet) { console.warn('chip: no AudioWorklet (needs https)'); return (this.ready = Promise.resolve(false)); }
    this.ready = this.attach(this.ctx).then(node => {
      this.node = node;
      // a song asked for while the worklet was still loading (e.g. the very first key pressed START) was dropped
      // before: start it now, unless it was a short jingle that has long finished (こあ 2026-12-11「BGMがならないことがある」)
      const p = this.pend; this.pend = null;
      if (p && this.cur === p.name && (p.s.loop >= 0 || Date.now() - p.when < 1500)) this.post({ type: 'play', song: p.s, name: p.name, tempo: p.tempo, at: p.at });
      return true;
    }).catch(err => { console.warn('chip', err); return false; });
    Fresh.watch(this);
    return this.ready;
  },
  // the worklet on a context: its instruments, the volumes, and the answers it sends back
  attach(ctx) {
    return ctx.audioWorklet.addModule(window.BB_CHIP_WORKLET || 'js/chip-worklet.js').then(() => {
      const node = new AudioWorkletNode(ctx, 'bitbox-chip', { outputChannelCount: [2] });
      node.connect(ctx.destination);
      node.port.onmessage = e => {
        const d = e.data;
        if (d.type === 'end') { if (node === this.node && this.onEnd) this.onEnd(this.cur); }
        else if (d.type === 'snap') Fresh.got(node, d);
      };
      node.port.postMessage({ type: 'insts', insts: this.bank.list, samples: SAMPLES, hw: this.hw });
      node.port.postMessage({ type: 'vol', m: this.musVol, s: this.sfxVol });
      return node;
    });
  },
  bind(ctx) { ctx.addEventListener('statechange', () => { if (ctx === this.ctx && this.onState) this.onState(); }); },
  // the page decides when the sound may run (the window in front, see app.js): kept here so a rebuilt context follows it
  away: false,
  setAway(out) { this.away = !!out; const c = this.ctx; if (!c) return; if (out) c.suspend(); else if (c.state !== 'running') c.resume(); },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); },
  // the sound is coming out now (a context that says 'running' while its clock stands still, after the page was away, is not)
  live() { return !!(this.ctx && this.ctx.state === 'running' && !Fresh.frozen(this.ctx)); },
  post(m) { Fresh.keep(m); if (this.node) this.node.port.postMessage(m); },
  // TRAINING keeps one tune going from the first lesson to the last (こあ 2026-12-12「チュートリアルステージは音楽が
  // 鳴り続ける（フェイズごとに切り替わらない）ように」): hold(name, keep) starts it (unless it is already on) and, while
  // keep() is true, every play(), stop(), tempo() and fade() the game asks for is let go by: the lessons, a miss, the stage card and
  // a boss can call for their own tunes as they always do. When keep() turns false (the tutorial is over: a new
  // state without .tut) the hold lets go by itself; release() lets go at once (before the tutorial's own clear jingle).
  hold(name, keep) { this.held = null; if (this.cur !== name) this.play(name); this.held = { name, keep: keep || null }; },
  release() { this.held = null; },
  holding() { const h = this.held; if (h && h.keep && !h.keep()) this.held = null; return this.held; },
  play(name, o) {
    if (this.holding()) return;
    o = o || {}; this.cur = name; const s = this.songs[name]; if (!s) return;
    if (!this.node) { this.pend = { name, s, tempo: o.tempo || 1, at: o.at || 0, when: Date.now() }; return; }
    this.post({ type: 'play', song: s, name, tempo: o.tempo || 1, at: o.at || 0 });
  },
  stop() { if (this.holding()) return; this.cur = null; this.pend = null; this.post({ type: 'stop' }); },
  pause(on) { this.post({ type: 'pause', on }); },
  tempo(v) { if (this.holding()) return; this.post({ type: 'tempo', v }); },
  fade(to, ticks) { if (this.holding()) return; this.post({ type: 'fade', to, ticks }); },
  // an effect sounds when it is asked for, or not at all (shared/phonesnd.js v4, 大百科 2026-12-07): one asked for while the context
  // makes no sound would wait in the worklet and come out late, when the context runs again
  sfx(name) { const s = this.sfxs[name]; if (s && this.live()) this.post({ type: 'sfx', sfx: s, pri: s.pri }); },
  setVol(m, s) { this.musVol = m; this.sfxVol = s; this.post({ type: 'vol', m, s }); },
  // the SOUND TEST's oscilloscope (js/service.js): an analyser fed from the chip's output (a branch: what is heard is
  // unchanged). Made on first use, and again for a new context (Fresh.rebuild hands the sound to one after the page was away)
  scope() {
    const c = this.ctx, n = this.node; if (!c || !n) return null;
    if (!this._sc || this._sc.ctx !== c || this._sc.node !== n) {
      try { const an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.6; n.connect(an); this._sc = { ctx: c, node: n, an, wave: new Uint8Array(an.fftSize), freq: new Uint8Array(an.frequencyBinCount) }; } catch (e) { return null; }
    }
    return this._sc;
  },
  compileSong, compileLine, compileDrums, SAMPLES, CH, fresh: Fresh, studio: studioMusic,
};
window.Chip = Chip;
})();
