/* CART RUSH — the training ride (claude/bitbox-cart-spec.md §4): seven lessons ridden on the practice spur, a loop
   with side gems, rocks, a broken span, low beams, a hard bend and a fork (world.js TRAIN). No clock; a lesson starts
   the cart just before what it teaches (a quick cut through the dark), and each lap brings everything back. Nothing
   can be failed: a crash or a fall only costs a moment, and the lesson waits for the next try. The lesson's line is drawn
   on the screen in the player's language (i18n.js caT1–caT7), with the count under it; OK! and the next lesson. The
   training tune plays from the first lesson to the end (Chip.hold). */
(function () {
'use strict';
const G = window.CartGame, { D } = BB, A = window.CartArt, { BP } = A;
const K = () => window.BBCard;
// z0: where on the loop the cart is set down for the lesson (the TRAIN script's blocks)
const TUT = [
  { key: 'caT1', goal: 'side', n: 4, z0: 2 },
  { key: 'caT2', goal: 'rock', n: 2, z0: 62 },
  { key: 'caT3', goal: 'gap', n: 1, z0: 246 },
  { key: 'caT4', goal: 'beam', n: 2, z0: 312 },
  { key: 'caT5', goal: 'curve', n: 1, z0: 396 },
  { key: 'caT6', goal: 'forkG', n: 1, z0: 452 },
  { key: 'caT7', goal: 'rush', n: 1, z0: 150 },
];
const RECKEY = 'cart';
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, sid: Date.now(), time: 0, nextExt: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0, lz: 0, cut: 0 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.lv = null; this.startStage(false); this.S.time = 99 * 60;
    this.lesson(0, true);
    if (this.onTut) this.onTut();
  },
  // a fresh lap: every gem, rock and beam back, the switch back to SAFE
  freshLap() { const S = this.S; S.got = {}; S.smash = {}; S.cr = {}; S.fl = {}; S.warnD = {}; if (S.sw && S.sw.length) { S.sw = []; const z = S.P.z; this.level(); S.P.z = z; } },
  lesson(i, first) {
    const S = this.S, tu = S.tut, L = TUT[i], P = S.P;
    tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.base = S.pass[L.goal] || 0;
    this.freshLap();
    P.z = L.z0; P.v = first ? 0 : 0.3; P.y = 0; P.vy = 0; P.fall = 0; P.dr = 0; P.tilt = 0; P.hitT = 0; P.inv = 0; P.rushT = 0;
    P.rm = L.goal === 'rush' ? 100 : Math.min(P.rm, 60);
    tu.lz = P.z; tu.cut = first ? 0 : 24;
    this.camera(true);
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, P = S.P, L = TUT[tu.i], tk = this.lv.tk;
    if (tu.cut > 0) tu.cut--;
    if (P.z < tu.lz - tk.N / 2) this.freshLap();
    tu.lz = P.z;
    if (L.goal === 'rush' && P.rm < 100 && P.rushT <= 0 && !tu.ok) P.rm = 100;
    if (!tu.ok) tu.cnt = (S.pass[L.goal] || 0) - tu.base;
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok) {
      tu.okT++;
      if (tu.okT > 90) {
        if (tu.i + 1 >= TUT.length) return this.endTutorial(true);
        this.lesson(tu.i + 1);
      }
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
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g;
    if (S.mode === 'intro') return;
    if (tu.cut > 0) K().dim(640, 480, BP.ink, Math.round(16 * Math.min(1, tu.cut / 12)));
    const P = this.para(this.tutText(), 520), lh = 24, h = P.l.length * lh + 44, w = 560, x = 40, y = 104;
    g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? BP.em0 : BP.fe1; g.fillRect(x, y, w, h); K().dith(x, y, w, h, BP.ink, 5);
    g.fillStyle = tu.ok ? BP.em2 : BP.wd4; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 8, tu.ok ? BP.em3 : BP.gd3, { sh: BP.ink });
    P.l.forEach((s, i) => this.line(P, s, 320, y + 22 + i * lh, tu.ok ? BP.em3 : BP.cream, { a: 'c' }));
    D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, 320, y + h - 16, tu.ok ? BP.em3 : BP.cream2, { a: 'c', sh: BP.ink });
    if (tu.ok) K().big('OK!', 320, y + h + 10, { s: 4, fill: [BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
})();
