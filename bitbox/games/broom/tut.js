/* BROOM EXPRESS — the training flight (claude/bitbox-broom-spec.md §4): six lessons flown on the practice meadow, a
   loop with rings, two houses and washing lines (world.js TRAIN). No clock, nine parcels; each lap brings the rings and
   the houses back. The lesson's line is drawn on the screen in the player's language (i18n.js brT1–brT6: the game's own
   16-dot glyphs for Japanese, the hall's dot letters for the other scripts the arcade font cannot spell), with the
   count under it; OK! and the next lesson. The training tune plays from the first lesson to the end (Chip.hold). */
(function () {
'use strict';
const G = window.BroomGame, { D } = BB, A = window.BroomArt, { BP } = A;
const K = () => window.BBCard;
const TUT = [
  { key: 'brT1', goal: 'ring', n: 3 },
  { key: 'brT2', goal: 'boost', n: 2 },
  { key: 'brT3', goal: 'deliver', n: 1 },
  { key: 'brT4', goal: 'low', n: 120 },
  { key: 'brT5', goal: 'line', n: 2 },
  { key: 'brT6', goal: 'perfect', n: 1 },
];
const RECKEY = 'broom';
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, seed: 7, sid: Date.now(), time: 0, spare: 9, nextExt: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0, lz: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.lv = null; this.startStage(false); this.S.time = 99 * 60;
    this.lesson(0);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.hits = S.hits; tu.rings = S.ringN; tu.dash0 = (S.P && S.P.dashN) || 0; if (TUT[i].goal === 'boost' && S.P) S.P.mp = 100;
    S.parcels = Math.max(S.parcels, 9);
    if (TUT[i].goal === 'deliver' || TUT[i].goal === 'perfect') S.tdone = [];   // the houses come back: earlier deliveries don't count
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, P = S.P, L = TUT[tu.i], tk = this.lv.tk;
    // a new lap: the rings and the houses come back, the bag is filled
    if (P.z < tu.lz - tk.N / 2) { S.got = []; S.tdone = []; S.parcels = Math.max(S.parcels, 9); }
    // what the lesson counts
    if (!tu.ok) {
      if (L.goal === 'ring') tu.cnt = S.ringN - tu.rings;
      else if (L.goal === 'boost') { tu.cnt = (P.dashN || 0) - (tu.dash0 || 0); }
      else if (L.goal === 'low') { if (P.lowT > 0) tu.cnt++; }
      else if (L.goal === 'deliver' || L.goal === 'perfect') { let n = 0; S.tdone.forEach(d => { if (d && d.g !== 'M' && (L.goal === 'deliver' || d.g === 'P')) n++; }); tu.cnt = n; }
      else if (L.goal === 'line') {
        for (const h of tk.haz) if (h.k === 'washing' && tu.lz < h.i && P.z >= h.i) { if (S.hits === tu.hits) tu.cnt++; tu.hits = S.hits; }
      }
    }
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
    Chip.play('select'); if (done) { Chip.sfx('bonus'); this.S.tutDone = 150; }
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutText() {
    const S = this.S, keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    return this.tr(TUT[S.tut.i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F);
  },
  // the lines as the hall asks for them (BB.TF sets), for anything outside that reads the lesson
  tutLines() { const S = this.S; if (!S || !S.tut) return null; return BB.TF.lines(this.tutText(), 280); },
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g, t = S.t;
    if (S.mode === 'intro') return;
    const P = this.para(this.tutText(), 520), lh = 24, h = P.l.length * lh + 44, w = 560, x = 40, y = 92;
    g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? BP.hat1 : BP.sky1; g.fillRect(x, y, w, h); K().dith(x, y, w, h, BP.ink, 5);
    g.fillStyle = tu.ok ? BP.gd2 : BP.mg1; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 8, tu.ok ? BP.gd3 : BP.mg2, { sh: BP.ink });
    P.l.forEach((s, i) => this.line(P, s, 320, y + 22 + i * lh, tu.ok ? BP.gd3 : BP.cream, { a: 'c' }));
    // the count: a bar for the timed ones, n / m for the others
    const by = y + h - 14;
    if (L.goal === 'low') { const f = Math.min(1, tu.cnt / L.n); g.fillStyle = BP.ink2; g.fillRect(x + 140, by, 280, 6); g.fillStyle = tu.ok ? BP.gd2 : BP.mg1; g.fillRect(x + 140, by, Math.round(280 * f), 6); }
    else D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, 320, by - 2, tu.ok ? BP.gd3 : BP.st6, { a: 'c', sh: BP.ink });
    if (tu.ok) K().big('OK!', 320, y + h + 10, { s: 4, fill: [BP.gd3, BP.gd2, BP.gd1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
})();
