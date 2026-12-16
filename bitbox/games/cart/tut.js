/* CART RUSH — the training ride (claude/bitbox-cart-spec.md §3): eight lessons on one practice line that goes on and on.
   The line is built as it is ridden (world.js TRAIN_PARTS, the plan): each lesson has a part of its own (side gems,
   rocks, a broken span, beams and bats, a hard bend, a yard of three lines, a fork, rocks to RUSH through); while the
   lesson is not done its part comes round again, and once it is, a quiet stretch and the next lesson's part. No cuts,
   no clock; nothing can be failed. The lesson's line is drawn at the top in the player's language (i18n.js caT1–caT8),
   with the count under it, and the pace notes call each thing as on the real shafts. The cart waits a moment at the very
   start to let the first line be read (it can lean, nothing else). The training tune plays throughout (Chip.hold). */
(function () {
'use strict';
const G = window.CartGame, { D } = BB, A = window.CartArt, { BP } = A;
const K = () => window.BBCard;
// goal: what S.pass counts for it (several add up)
const TUT = [
  { key: 'caT1', part: 'side', goal: ['side'], n: 4 },
  { key: 'caT2', part: 'rock', goal: ['rock'], n: 2 },
  { key: 'caT3', part: 'gap', goal: ['gap'], n: 1 },
  { key: 'caT4', part: 'duck', goal: ['beam', 'bats'], n: 2 },
  { key: 'caT5', part: 'curve', goal: ['curve'], n: 1 },
  { key: 'caT8', part: 'yard', goal: ['hop'], n: 2 },
  { key: 'caT6', part: 'fork', goal: ['forkG'], n: 1 },
  { key: 'caT7', part: 'rush', goal: ['rush'], n: 1 },
];
const HOLD = 80;          // frames the cart waits at the start
const AHEAD = 230;        // the line is kept built this far past the cart
const KEEP = 60;          // when a lesson is done, parts not yet begun past this are taken off for the next lesson's
const RECKEY = 'cart';
const count = (S, L) => L.goal.reduce((a, k) => a + (S.pass[k] || 0), 0);
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, sid: Date.now(), time: 0, nextExt: 1,
      tut: { i: 0, cnt: 0, ok: 0, okT: 0, cut: 0, hold: HOLD, plan: ['lead', TUT[0].part], fin: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.lv = null; this.startStage(false); this.S.time = 99 * 60;
    this.S.tut.base = 0;
    if (this.onTut) this.onTut();
  },
  tutHold() { const S = this.S; return !!(S && S.tut && S.tut.hold > 0 && S.mode === 'play'); },
  // add parts at the far end (the cart keeps its place: only what lies ahead past the fog changes)
  tutPlan(plan) { const S = this.S, z = S.P.z; S.tut.plan = plan; this.level(); S.P.z = z; },
  stepTut() {
    const S = this.S, tu = S.tut, P = S.P, L = TUT[tu.i], tk = this.lv.tk;
    if (tu.hold > 0) tu.hold--;
    if (tu.fin) { if (++tu.fin > 150) this.endTutorial(true); return; }
    if (P.z >= tk.goal) { tu.fin = 1; Chip.sfx('bonus'); this.say('TRAINING COMPLETE!', BP.gd3, 2, 150); return; }
    if (L.goal[0] === 'rush' && P.rm < 100 && P.rushT <= 0 && !tu.ok) P.rm = 100;
    if (!tu.ok) tu.cnt = count(S, L) - tu.base;
    if (!tu.ok && tu.cnt >= L.n) {
      tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut();
      // the parts still ahead and not begun are this lesson's own again: take them off, then the way on
      const plan = tu.plan.slice(); while (plan.length > 2 && tk.bz[plan.length - 1] > P.z + KEEP) plan.pop();
      const q = plan.length;
      plan.push('quiet', tu.i + 1 < TUT.length ? TUT[tu.i + 1].part : 'end');
      if (tu.i + 1 >= TUT.length) plan.splice(plan.length - 1, 0, 'quiet');
      this.tutPlan(plan);
      tu.nextZ = this.lv.tk.bz[q];   // the next lesson's line shows from the quiet stretch on
    }
    if (tu.ok && ++tu.okT > 60 && P.z >= (tu.nextZ || 0) && tu.i + 1 < TUT.length) { tu.i++; tu.ok = 0; tu.okT = 0; tu.cnt = 0; tu.base = count(S, TUT[tu.i]); if (this.onTut) this.onTut(); }
    // keep the line built ahead: the lesson not done yet → its part once more
    if (this.lv.tk.N - P.z < AHEAD && !(tu.ok && tu.i + 1 >= TUT.length)) {
      if (this.lv.tk.N > 11000) return this.endTutorial(false);
      const next = tu.ok ? null : TUT[tu.i].part;
      if (next) this.tutPlan(tu.plan.concat([next]));
    }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, sel: 1 }; this.lv = null;
    if (Chip.release) Chip.release();
    Chip.play('select'); if (done) { Chip.sfx('bonus'); this.S.tutDone = 1; }
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutText() {
    const S = this.S, keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    return this.tr(TUT[S.tut.i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F);
  },
  tutLines() { const S = this.S; if (!S || !S.tut) return null; return BB.TF.lines(this.tutText(), 280); },
  // the lesson's panel across the top (the pace notes come under it)
  tutPanelH() { const P = this.para(this.tutText(), 540); return Math.max(2, P.l.length) * 24 + 34; },
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g;
    if (S.mode === 'intro' || tu.fin) return;
    const P = this.para(this.tutText(), 540), lh = 24, h = this.tutPanelH(), w = 600, x = 20, y = 6;
    g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? BP.em0 : BP.fe1; g.fillRect(x, y, w, h); K().dith(x, y, w, h, BP.ink, 5);
    g.fillStyle = tu.ok ? BP.em2 : BP.wd4; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 7, tu.ok ? BP.em3 : BP.gd3, { sh: BP.ink });
    D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, x + w - 10, y + 7, tu.ok ? BP.em3 : BP.cream2, { a: 'r', sh: BP.ink });
    const y0 = y + 20 + (P.l.length < 2 ? lh / 2 : 0);
    P.l.forEach((s, i) => this.line(P, s, 320, y0 + i * lh, tu.ok ? BP.em3 : BP.cream, { a: 'c' }));
    if (tu.ok) K().big('OK!', x + w - 44, y + h - 30, { s: 3, fill: [BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
})();
