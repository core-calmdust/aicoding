/* PANCAKE TOWER — TRAINING (claude/bitbox-pancake-spec.md §4): six lessons in Café Fluffy after closing. Bruno throws
   gently, one thing at a time, right where it can be caught; no hearts are lost and the customer waits for ever. Each
   lesson counts something the player does (catches, PERFECTs, righting the lean, a pour, dodged burnt ones, a served
   tower); OK! and the next. Every lesson can always be finished: the throws keep coming until it is done, and in the
   lean lesson the tower cannot fall. The training tune plays throughout (Chip.hold). */
(function () {
'use strict';
const G = window.PancakeGame, { D } = BB, A = window.PancakeArt, { PP } = A, T = G.T;
const K = () => window.BBCard;
const TUT = [
  { key: 'ptT1', goal: 'catch', n: 3 },
  { key: 'ptT2', goal: 'perfect', n: 2 },
  { key: 'ptT3', goal: 'lean', n: 3 },
  { key: 'ptT4', goal: 'pour', n: 1 },
  { key: 'ptT5', goal: 'dodge', n: 3 },
  { key: 'ptT6', goal: 'serve', n: 1 },
];
const RECKEY = 'pancake';
Object.assign(G, {
  TUT,
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, seed: 7, rs: 77, sid: Date.now(), lives: 3, nextLife: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.startStage(false);
    this.lesson(0);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0;
    tu.c0 = S.tally.catch; tu.p0 = S.tally.perf; tu.pour0 = S.pours || 0; tu.d0 = S.dodged || 0; tu.s0 = S.tally.served; tu.armed = 0; tu.kick = 60;
    if (TUT[i].goal === 'pour') S.syrup = 100;
    S.next = 50;
    if (this.onTut) this.onTut();
  },
  // what Bruno throws in each lesson: one at a time, close by
  tutThrow() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], P = S.P;
    if (tu.ok || S.items.length) return;
    if (--S.next > 0) return;
    S.next = 46;
    const g = L.goal, n = this.height();
    if (g === 'dodge') { this.launch('burnt', 'bruno', 110, [Math.max(-T.XMAX + 0.4, Math.min(T.XMAX - 0.4, P.x + (this.rand() < 0.5 ? -0.5 : 0.5))), P.z]); return; }
    if ((g === 'lean' || g === 'pour') && n >= 4) return;
    if (g === 'serve' && n >= S.O.need) return;
    // close to Pom: a short skate away (in the first lesson a little to the side, so that she has to move)
    const off = g === 'catch' ? (this.rand() < 0.5 ? -1 : 1) * (0.9 + this.rand() * 0.8) : (this.rand() - 0.5) * 2.4;
    const x = Math.max(-T.XMAX + 0.4, Math.min(T.XMAX - 0.4, P.x + off));
    this.launch(g === 'serve' && n === S.O.need - 1 ? 'golden' : 'plain', 'bruno', g === 'catch' ? 120 : 108, [x, Math.max(T.ZLO + 0.2, Math.min(T.ZHI - 0.2, P.z))]);
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], TT = S.T;
    if (!tu.ok) {
      if (L.goal === 'catch') tu.cnt = S.tally.catch - tu.c0;
      else if (L.goal === 'perfect') tu.cnt = S.tally.perf - tu.p0;
      else if (L.goal === 'pour') tu.cnt = (S.pours || 0) - tu.pour0;
      else if (L.goal === 'dodge') tu.cnt = (S.dodged || 0) - tu.d0;
      else if (L.goal === 'serve') tu.cnt = S.tally.served - tu.s0;
      else if (L.goal === 'lean' && this.height() >= 3) {
        // the tower is pushed over now and then (it cannot fall in this lesson): skate under it until it stands
        const k = this.leanK();
        if (!tu.armed && --tu.kick <= 0 && Math.abs(k) < 0.2) { TT.u = (Math.abs(S.P.x) > 2 ? -Math.sign(S.P.x) : this.rand() < 0.5 ? -1 : 1) * 0.6 * T.LIM; tu.armed = 2; Chip.sfx('creak'); }
        if (tu.armed === 2 && Math.abs(k) < 0.15) { tu.cnt++; tu.armed = 0; tu.kick = 50; Chip.sfx('perfect'); }
        if (Math.abs(k) > 0.9) TT.u *= 0.9;
      }
    }
    // the pour lesson: the tower is unsteady until syrup is poured
    if (L.goal === 'pour' && !tu.ok && TT.L.length >= 3 && !TT.glue && Math.abs(this.leanK()) < 0.3 && (S.t & 63) === 0) TT.u += 0.25 * (S.t & 64 ? 1 : -1);
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok && L.goal !== 'serve') {
      tu.okT++;
      if (tu.okT > 80) { if (tu.i + 1 < TUT.length) this.lesson(tu.i + 1); }
    }
    if (tu.ok && L.goal === 'serve') tu.okT++;
  },
  // in training, B serves only in the last lesson, and the tower cannot fall in the lean lesson
  tutCanServe() { const S = this.S; return !S.tut || TUT[S.tut.i].goal === 'serve'; },
  tutNoFall() { const S = this.S; return !!S.tut && (TUT[S.tut.i].goal === 'lean' || TUT[S.tut.i].goal === 'pour' || TUT[S.tut.i].goal === 'serve'); },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, sel: 3 };
    if (Chip.release) Chip.release();
    Chip.play('select'); if (done) { Chip.sfx('extend'); this.S.tutDone = 150; this.S.sel = 0; }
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
    if (S.mode !== 'play') return;
    // along the top, where nothing flies (the throws pass y 80…400; the order ticket steps aside in training; こあ 2026-12-16
    // 「チュートリアルの文章がパンケーキとかぶってみづらい」: it sat over the middle of the room before)
    const w = 624, x = 8, y = 4, P = this.para(this.tutText(), w - 24), lh = P.k === 'g7' ? 18 : 20, h = 24 + P.l.length * lh + 2;
    D.rect(x - 3, y - 3, w + 6, h + 6, PP.ink); D.rect(x, y, w, h, tu.ok ? PP.gr1 : PP.br0); K().dith(x, y, w, h, PP.ink, 4);
    D.rect(x, y, w, 2, tu.ok ? PP.gd3 : PP.pk2); D.rect(x, y + h - 2, w, 2, tu.ok ? PP.gd3 : PP.pk2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 8, tu.ok ? PP.gd3 : PP.pk3, { sh: PP.ink });
    // the order ticket is not shown in training: the tower's height goes in the middle of the header
    if (S.O) { const n = this.height(); D.text('HEIGHT ' + n + '/' + S.O.need, x + w / 2, y + 8, n >= S.O.need ? PP.gr3 : PP.wh1, { a: 'c', sh: PP.ink }); }
    D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, x + w - 10, y + 8, tu.ok ? PP.gd3 : PP.wh1, { a: 'r', sh: PP.ink });
    P.l.forEach((s, i) => this.line(P, s, x + w / 2, y + 22 + i * lh, tu.ok ? PP.gd4 : PP.wh2, { a: 'c' }));
    if (tu.ok) K().big('OK!', 320, y + h + 10, G.BIG('gold', 4, { a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) }));
  },
});
})();
