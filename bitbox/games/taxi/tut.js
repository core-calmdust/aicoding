/* GHOST TAXI — the driving school (claude/bitbox-taxi-spec.md §4): six lessons driven in the DRIVING SCHOOL town
   (town.js TRAIN: a small grid of quiet streets, road works on two of them, no traffic, no clock). A fare is always
   waiting somewhere: when one is taken home the next appears. The lesson's line is drawn on the screen in the
   player's language (i18n.js txT1–txT6), the count under it; OK! and the next lesson. Every lesson can be passed by
   just trying: nothing in it can be failed, only done again. The training tune plays throughout (Chip.hold). */
(function () {
'use strict';
const G = window.TaxiGame, { D } = BB, A = window.TaxiArt, { TP } = A;
const K = () => window.BBCard;
const TUT = [
  { key: 'txT1', goal: 'reach', n: 1 },
  { key: 'txT2', goal: 'board', n: 1 },
  { key: 'txT3', goal: 'deliver', n: 1 },
  { key: 'txT4', goal: 'dash', n: 2 },
  { key: 'txT5', goal: 'drift', n: 40 },
  { key: 'txT6', goal: 'perfect', n: 1 },
];
const RECKEY = 'taxi';
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, seed: 11, sid: Date.now(), time: 0, nextExt: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0, picks: 0, del: 0, perf: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.lv = null; this.startStage(false); this.S.time = 99 * 60; this.S.quota = 0;
    this.lesson(0);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0;
    tu.dash0 = (S.P && S.P.dashN) || 0; tu.del0 = tu.del; tu.perf0 = tu.perf;
    if (TUT[i].goal === 'dash' && S.P) S.P.mp = 100;
    if (this.onTut) this.onTut();
  },
  onPick(perfect) { const tu = this.S.tut; if (!tu) return; tu.picks++; if (perfect) tu.perf++; },
  onDeliver(perfect) { const tu = this.S.tut; if (!tu) return; tu.del++; if (perfect) tu.perf++; },
  stepTut() {
    const S = this.S, tu = S.tut, P = S.P, L = TUT[tu.i];
    // a fare is always waiting while the cab is empty
    if (!S.ride && !S.board && !S.alight && S.wait.length === 0) this.spawnFare(true);
    if (L.goal === 'dash' && !tu.ok && P.mp < 34 && P.dashT <= 0) P.mp = 100;   // the meter is filled again in this lesson
    if (!tu.ok) {
      if (L.goal === 'reach') { if (S.board || S.ride || S.wait.some(w => Math.hypot(w.x - P.x, w.y - P.y) < 2.4)) tu.cnt = 1; }
      else if (L.goal === 'board') tu.cnt = tu.picks;
      else if (L.goal === 'deliver') tu.cnt = tu.del - tu.del0;
      else if (L.goal === 'dash') tu.cnt = P.dashN - tu.dash0;
      else if (L.goal === 'drift') { if (P.drift > 0 && Math.hypot(P.vx, P.vy) > 0.05) tu.cnt++; }
      else if (L.goal === 'perfect') tu.cnt = tu.perf - tu.perf0;
    }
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
    Chip.play('select'); if (done) { Chip.sfx('bonus'); this.S.tutDone = 150; }
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutText() {
    const S = this.S, keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    return this.tr(TUT[S.tut.i].key).replace(/\{A\}/g, keys.J).replace(/\{B\}/g, keys.F);
  },
  tutLines() { const S = this.S; if (!S || !S.tut) return null; return BB.TF.lines(this.tutText(), 280); },
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g;
    if (S.mode === 'intro') return;
    const P = this.para(this.tutText(), 520), lh = 24, h = P.l.length * lh + 44, w = 560, x = 40, y = 100;
    g.fillStyle = TP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? TP.vi1 : TP.sky1; g.fillRect(x, y, w, h); K().dith(x, y, w, h, TP.ink, 5);
    g.fillStyle = tu.ok ? TP.gd2 : TP.cb3; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 8, tu.ok ? TP.gd3 : TP.cb4, { sh: TP.ink });
    P.l.forEach((s, i) => this.line(P, s, 320, y + 22 + i * lh, tu.ok ? TP.gd3 : TP.cream, { a: 'c' }));
    const by = y + h - 14;
    if (L.goal === 'drift') { const f = Math.min(1, tu.cnt / L.n); g.fillStyle = TP.ink2; g.fillRect(x + 140, by, 280, 6); g.fillStyle = tu.ok ? TP.gd2 : TP.gh2; g.fillRect(x + 140, by, Math.round(280 * f), 6); }
    else D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, 320, by - 2, tu.ok ? TP.gd3 : TP.st6, { a: 'c', sh: TP.ink });
    if (tu.ok) K().big('OK!', 320, y + h + 10, { s: 4, fill: [TP.cb5, TP.cb4, TP.cb3], ol: TP.ink, ow: 2, sh: TP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
})();
