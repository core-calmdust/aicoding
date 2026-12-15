/* PENGUIN SLIDER — the sliding school (claude/bitbox-penguin-spec.md §4): six lessons on the practice slope, a loop with
   fish, two crevasses, a kicker, rocks and a seal (world.js TRAIN, tk.lesson). No avalanche, nothing to lose; a fall down
   a crevasse sets him on the far side. Each lap brings the fish back. The lesson's line is drawn on the screen in the
   player's language (i18n.js pgT1–pgT6), with the count under it; OK! and the next lesson. */
(function () {
'use strict';
const G = window.PenguinGame, { D } = BB, A = window.PenguinArt, { BP } = A;
const K = () => window.BBCard;
const TUT = [
  { key: 'pgT1', goal: 'fish', n: 6 },
  { key: 'pgT2', goal: 'jump', n: 2 },
  { key: 'pgT3', goal: 'tuck', n: 90 },
  { key: 'pgT4', goal: 'dash', n: 2 },
  { key: 'pgT5', goal: 'flip', n: 1 },
  { key: 'pgT6', goal: 'rocks', n: 1 },
];
const RECKEY = 'penguin';
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, lives: 3, cont: 0, conts: 0, seed: 7, sid: Date.now(), nextLife: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0, lz: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.lv = null; this.startStage(false);
    this.lesson(0);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut, P = S.P; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.fish0 = S.fishN; tu.dash0 = P.dashN || 0; tu.flip0 = S.flips; tu.fell = 0; tu.h0 = null;
    if (TUT[i].goal === 'dash' || TUT[i].goal === 'flip') P.meter = 100;
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, P = S.P, L = TUT[tu.i], tk = this.lv.tk, ls = tk.lesson;
    // a new lap: the fish come back
    if (P.z < tu.lz - tk.N / 2) { S.got = []; tu.lz -= tk.N; }
    if (P.fall) tu.fell = 1;
    const past = z => tu.lz < z && P.z >= z;
    if (!tu.ok) {
      if (L.goal === 'fish') tu.cnt = S.fishN - tu.fish0;
      else if (L.goal === 'jump') { for (const c of tk.cre) if (past(c.i1)) { if (!tu.fell) tu.cnt++; tu.fell = 0; } }
      else if (L.goal === 'tuck') { if (P.tuck > 0.9 && !P.air && P.v > 0.2) tu.cnt++; }
      else if (L.goal === 'dash') tu.cnt = (P.dashN || 0) - tu.dash0;
      else if (L.goal === 'flip') tu.cnt = S.flips - tu.flip0;
      else if (L.goal === 'rocks') { if (past(ls.rocks - 12)) tu.h0 = S.hits; if (past(ls.rocks + 26) && tu.h0 != null) { if (S.hits === tu.h0) tu.cnt++; tu.h0 = null; } }
    }
    // keep the meter up for the lessons that need it
    if ((L.goal === 'dash' || L.goal === 'flip') && P.meter < 68 && !P.dashT) P.meter = Math.min(100, P.meter + 1);
    tu.lz = P.z;
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok) {
      tu.okT++;
      if (tu.okT > 80) {
        if (tu.i + 1 >= TUT.length) return this.endTutorial(true);
        this.lesson(tu.i + 1);
      }
    }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, sel: 1 }; this.lv = null;
    if (Chip.release) Chip.release();
    Chip.play('select'); if (done) { Chip.sfx('extend'); this.S.tutDone = 150; }
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutText() {
    const S = this.S, keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    return this.tr(TUT[S.tut.i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F);
  },
  tutLines() { const S = this.S; if (!S || !S.tut) return null; return BB.TF.lines(this.tutText(), 280); },
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g;
    if (S.mode === 'intro') return;
    const P = this.para(this.tutText(), 520), lh = 24, h = P.l.length * lh + 44, w = 560, x = 40, y = 70;
    g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? BP.ye1 : BP.ic1; g.fillRect(x, y, w, h); K().dith(x, y, w, h, BP.ink, 5);
    g.fillStyle = tu.ok ? BP.ye3 : BP.ic4; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 8, tu.ok ? BP.ye3 : BP.ic5, { sh: BP.ink });
    P.l.forEach((s, i) => this.line(P, s, 320, y + 22 + i * lh, tu.ok ? BP.ye3 : BP.sn4, { a: 'c' }));
    const by = y + h - 14;
    if (L.goal === 'tuck') { const f = Math.min(1, tu.cnt / L.n); g.fillStyle = BP.ink2; g.fillRect(x + 140, by, 280, 6); g.fillStyle = tu.ok ? BP.ye2 : BP.ic4; g.fillRect(x + 140, by, Math.round(280 * f), 6); }
    else D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, 320, by - 2, tu.ok ? BP.ye3 : BP.sn3, { a: 'c', sh: BP.ink });
    if (tu.ok) K().big('OK!', 320, y + h + 10, { s: 4, fill: [BP.ye3, BP.ye2, BP.ye1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
})();
