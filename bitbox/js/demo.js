/* BITBOX attract demos (claude/bitbox-spec.md §3「デモプレー」, こあ 2026-12-12「筐体画面で実際のゲームプレーをデモで流す」).
   After its title, a cabinet that nobody is playing shows a short stretch of real play, as arcade machines did: the game
   runs its own step() and draw() on a play recorded beforehand (games/<id>/demo.js, made by tools/bitbox-demo-rec.js).
   A recording is the held buttons, frame by frame, from newGame() on: the same buttons give the same play, because the
   demo runs sealed off from everything outside it:
     - input: the game reads BB.IN as usual, but sees the recorded buttons (the player's own are left untouched);
     - silence: Chip.play / sfx / stop do nothing;
     - its own save: BB.load / BB.save see a blank record of the demo's own (nothing is written, and the player's scores,
       first-time hints and play counts never change how the demo plays);
     - its own dice: Math.random is a fixed sequence, so newGame() picks the recorded seed (games roll on S.seed after).
   The demo is an attract mode of its own, { mode: 'bbdemo' }, wrapped around the game's state (inner): the game's step,
   draw and playing() are wrapped once, when the game is added (BB.add), so app.js runs it like the title — on the cabinet
   in front (step()) and on the ones beside it (app.js runStill) — and carries it along the row like any attract mode.
   It costs what the title costs: one step() and one draw() (measured 12-12: a game's play screen draws in 1.1–3.6 ms on
   a phone-sized software canvas, its title in 1.3–4.3 ms; a step is under 0.07 ms).
   It ends when the recording does, when the player is lost (the miss is shown for a moment) or the stage is cleared, then
   the attract loop goes on where the title would have gone (how to play / cast / scores).
   A game with its own demo (SHADOWPLAY's pilot, mode 'demo') has no recording and is left as it is. */
(function () {
'use strict';
const REC = {};                       // game id → its recordings (played in turn)
const turn = {};                      // game id → the recording played last
const BITS = ['l', 'r', 'u', 'd', 'a', 'b'];
const OUT = ['dying', 'miss', 'gameover', 'continue', 'entry', 'ending'];   // the run is lost: shown for a moment, then the demo ends
const AFTER = 50;                     // frames of the miss / the clear shown before the demo ends
const NEXT = ['howplay', 'cast', 'scores'];

// recordings: [{ gm, dice, frames: [[mask, n], …], show, len }] — dice: the seed of the demo's Math.random (so of newGame's S.seed) — mask: bit i = BITS[i] held; show: the frame play is first
// shown (the opening before it runs unseen, at once); len: the frames shown at most
function add(id, recs) { REC[id] = recs; }

// a game's step / draw / playing(), once each (BB.add)
function wrap(gm) {
  if (gm.bbDemoWrapped) return; gm.bbDemoWrapped = true;
  const step = gm.step, draw = gm.draw, playing = gm.playing;
  gm.step = function () {
    const S = this.S;
    if (S && S.mode === 'bbdemo') return run(this, S, step, 1);
    const was = S && S.mode;
    step.call(this);
    // the title just ended (stepped on to how to play / the cast / the scores): the demo comes in between
    if (was === 'title' && this.S && NEXT.includes(this.S.mode) && (REC[this.id] || []).length) this.S = { mode: 'bbdemo', t: 0, next: this.S };
  };
  gm.draw = function (ctx) {
    const W = this.S;
    if (!W || W.mode !== 'bbdemo') return draw.call(this, ctx);
    if (!W.inner) { const o = BB.D.use(ctx); BB.D.clear('0'); BB.D.use(o); return; }
    this.S = W.inner;
    try { draw.call(this, ctx); } finally { this.S = W; }
    const cw = ctx.canvas.width, ch = ctx.canvas.height, y = W.rec.y != null ? W.rec.y : 40;
    if ((W.t >> 5) & 1) { const c = label('DEMO PLAY', '0', 2, 'G'); ctx.drawImage(c, Math.round(cw / 2 - c.width / 2), y); }
    const c = label('PUSH START', (W.t >> 4) & 1 ? 'm' : '7', 1); ctx.drawImage(c, Math.round(cw / 2 - c.width / 2), ch - 26);
  };
  gm.playing = function () { return this.S && this.S.mode === 'bbdemo' ? false : playing.call(this); };
}

// the two lines over the demo (as SHADOWPLAY's own demo has them), set in the arcade font once and kept: drawn a dot at
// a time they cost 0.4 ms a picture, more than the rest of the demo's extra over the title
const labels = new Map();
function label(str, c, s, sh) {
  const k = str + c + s; let cv = labels.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = BB.D.tw(str, s) + s; cv.height = 8 * s;
  const o = BB.D.use(cv.getContext('2d')); BB.D.text(str, 0, 0, c, { s, sh: sh || '0' }); BB.D.use(o);
  labels.set(k, cv); return cv;
}

/* ---------------- the sealed run ---------------- */
// mulberry32: the demo's Math.random
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const nop = () => {};
// seal(W) → unseal(): everything the game could reach outside itself is swapped for the demo's own
function seal(gm, W) {
  const IN = BB.IN, keep = { held: IN.held, press: IN.press, rel: IN.rel, rnd: Math.random, load: BB.load, save: BB.save,
    play: Chip.play, sfx: Chip.sfx, stop: Chip.stop, tempo: Chip.tempo, pause: Chip.pause, onStart: gm.onStart, onEnd: gm.onEnd };
  IN.held = W.held; IN.press = {}; IN.rel = {};
  Math.random = W.rnd; BB.load = () => W.save; BB.save = nop;
  Chip.play = Chip.sfx = Chip.stop = Chip.tempo = Chip.pause = nop;
  gm.onStart = gm.onEnd = null;
  return () => {
    IN.held = keep.held; IN.press = keep.press; IN.rel = keep.rel;
    Math.random = keep.rnd; BB.load = keep.load; BB.save = keep.save;
    Chip.play = keep.play; Chip.sfx = keep.sfx; Chip.stop = keep.stop; Chip.tempo = keep.tempo; Chip.pause = keep.pause;
    gm.onStart = keep.onStart; gm.onEnd = keep.onEnd;
  };
}
// the recording's buttons for frame i (the runs are walked forward: W.ri, W.rn)
function feed(W) {
  const IN = BB.IN, F = W.rec.frames;
  while (W.ri < F.length && W.rn >= F[W.ri][1]) { W.ri++; W.rn = 0; }
  const m = W.ri < F.length ? F[W.ri][0] : 0; W.rn++;
  for (let b = 0; b < BITS.length; b++) {
    const k = BITS[b], on = (m >> b) & 1, was = (W.mask >> b) & 1;
    W.held[k] = on ? 8 : 0;
    if (on && !was) IN.press[k] = true; else if (!on && was) IN.rel[k] = true;
  }
  W.mask = m;
}
// the demo's save: blank, but every first-time hint already seen (the demo plays like a regular, not a first go)
const blank = () => ({ seen: new Proxy({}, { get: () => 1 }) });
// a fresh run of recording rec (before seal: the dice, the blank save and the buttons are what seal puts in)
function prime(W, rec) {
  W.rec = rec; W.ri = 0; W.rn = 0; W.mask = 0; W.i = 0; W.end = 0; W.lives = null;
  W.held = { l: 0, r: 0, u: 0, d: 0, a: 0, b: 0, st: 0, sel: 0 }; W.rnd = dice(rec.dice || 1); W.save = blank();
}
// a new game, as START would begin it
function start(gm, rec) { gm.newGame(rec.gm || 'normal'); }
// one frame of the recording (inside seal); false once the demo is over
function frame(gm, W, step) {
  feed(W); step.call(gm); BB.IN.press = {}; BB.IN.rel = {}; W.i++;
  const S = gm.S;
  if (W.end) return --W.end > 0;
  if (W.i < W.rec.show) return true;
  if (W.lives == null) W.lives = S.lives;
  if (OUT.includes(S.mode) || S.lives < W.lives || S.mode === 'clear' || S.mode === 'bclear') { W.end = AFTER; return true; }
  return W.i < W.rec.show + W.rec.len;
}
// the wrapped step: n frames (1 from the game's own loop); the opening before rec.show runs at once, unseen
function run(gm, W, step, n) {
  W.t++;
  if (!W.inner) { const R = REC[gm.id]; turn[gm.id] = ((turn[gm.id] == null ? -1 : turn[gm.id]) + 1) % R.length; prime(W, R[turn[gm.id]]); }
  const unseal = seal(gm, W);
  let go = true;
  try {
    if (!W.inner) {
      start(gm, W.rec);
      while (go && W.i < W.rec.show) go = frame(gm, W, step);
    } else {
      gm.S = W.inner;
      for (let k = 0; k < n && go; k++) go = frame(gm, W, step);
    }
  } catch (err) { go = false; console.warn('BITBOX demo', gm.id, err); }
  finally { W.inner = gm.S; unseal(); }
  gm.S = go ? W : W.next;
}

/* ---------------- for tools/bitbox-demo-rec.js ---------------- */
// sim(gm, rec, n): play a recording (from newGame) for n frames, sealed as in the cabinet, and report each frame's
// state through look(S, i); the game's own state is put back afterwards
function sim(gm, rec, n, look) {
  const keep = gm.S, W = { mode: 'bbdemo', t: 0 }, raw = gm.bbRawStep || gm.step;
  prime(W, Object.assign({}, rec, { show: 0, len: 1e9 }));
  const unseal = seal(gm, W);
  try {
    start(gm, W.rec);
    for (let i = 0; i < n; i++) { feed(W); raw.call(gm); BB.IN.press = {}; BB.IN.rel = {}; if (look && look(gm.S, i, gm) === false) break; }
  } finally { unseal(); }
  const out = gm.S; gm.S = keep; return out;
}

// every game is wrapped as it is added (core.js BB.add)
const add0 = BB.add;
BB.add = function (g) {
  if (g && typeof g.step === 'function') { g.bbRawStep = g.step; wrap(g); }
  return add0.call(this, g);
};
BB.demo = { add, sim, REC, BITS };
})();
