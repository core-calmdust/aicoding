/* SKY PINBALL — the flight school (claude/bitbox-sky-spec.md §4): six lessons on the first island's table, the balls
   never run out (a drained ball comes straight back), Puff stands between the flippers and both kickbacks stay lit.
   A lesson that has gone on a while without being done brings Puff's help: the flippers go up on their own at the
   right moment, and a ball struck by a flipper is sent straight at what the lesson asks for, so every lesson can be
   finished by anyone (こあ 2026-12-15: a tutorial that is sure to be cleared). The lesson's line is drawn in the
   player's language (i18n.js skT1–skT6), the count under it; OK! and the next. The training tune plays throughout. */
(function () {
'use strict';
const G = window.SkyGame, { D, IN } = BB, A = window.SkyArt, { SP } = A, TB = window.SkyTable;
const K = () => window.BBCard;
const W = TB.build();
// goal: what counts; aim: where Puff's help sends a struck ball (table units) and how fast
const TUT = [
  { key: 'skT1', goal: 'launch', n: 1 },
  { key: 'skT2', goal: 'flip', n: 5, help: 30 },
  { key: 'skT3', goal: 'drop', n: 3, aim: [92, 420, 13], help: 20 },
  { key: 'skT4', goal: 'spin', n: 1, aim: [24, 540, 19], help: 20 },
  { key: 'skT5', goal: 'ramp', n: 1, aim: [223, 372, 20], help: 20 },
  { key: 'skT6', goal: 'nudge', n: 2 },
];
const RECKEY = 'sky';
Object.assign(G, {
  startTutorial() {
    this.S = { mode: 'intro', t: 0, gm: 'easy', si: 0, score: 0, cont: 0, conts: 0, seed: 7, sid: Date.now(), lives: 9, ballNo: 1, nextExt: 1, tut: { i: 0, cnt: 0, ok: 0, okT: 0, lt: 0, post: 1 } };
    Chip.hold('train', () => this.S && this.S.tut);
    this.startIsle(); this.S.kick = [1, 1];
    this.lesson(0); this.go();
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.lt = 0; tu.help = 0;
    S.tb.drop = [0, 0, 0]; S.dropT = 0;
    if (this.onTut) this.onTut();
  },
  // what the lesson counts: the game's own events pass through here (game.js event → tutEvent)
  tutEvent(e) {
    const S = this.S, tu = S.tut, L = TUT[tu.i]; if (!tu || tu.ok) return;
    if (L.goal === 'flip' && e.k === 'flipHit') tu.cnt++;
    if (L.goal === 'drop' && e.k === 'drop') tu.cnt++;
    if (L.goal === 'spin' && e.k === 'spin' && e.vy > 0) tu.cnt++;
    if (L.goal === 'ramp' && e.k === 'dock') tu.cnt++;
    // Puff's help: the struck ball goes where the lesson wants it
    if (tu.help && L.aim && e.k === 'flipHit') {
      const F = W.flip[e.side], b = S.tb.balls.filter(q => q.m === 't').sort((p, q) => Math.hypot(p.x - F.px, p.y - F.py) - Math.hypot(q.x - F.px, q.y - F.py))[0];
      const A = this.tutAim(L);
      if (b) { const dx = A[0] - b.x, dy = A[1] - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * A[2]; b.vy = dy / d * A[2]; tu.aimed = 70; tu.ab = S.tb.balls.indexOf(b); Chip.sfx('puff'); }
    }
  },
  // where the help aims: the drop lesson goes for a target still standing
  tutAim(L) {
    if (L.goal !== 'drop') return L.aim;
    const S = this.S, k = [1, 0, 2].find(i => !S.tb.drop[i]), t = W.drops[k == null ? 1 : k];
    return [t.cx + t.n[0] * 4, t.cy + t.n[1] * 4, L.aim[2]];
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    S.kick = [1, 1];
    if (L.goal === 'nudge' && IN.p('u')) tu.cnt++;
    if (L.goal === 'launch' && S.launched) tu.cnt = 1;
    if (L.goal === 'drop') { tu.cnt = S.tb.drop.filter(x => x).length; if (S.dropT) tu.cnt = 3; }
    if (!tu.ok) { tu.lt++; if (L.help && tu.lt > L.help * 60 && !tu.help) { tu.help = 1; this.banner('PUFF HELPS!', 'cy', 90); Chip.sfx('award'); } }
    // Puff's breath carries the struck ball all the way: it is steered at the aim until it gets there
    if (tu.aimed > 0) {
      tu.aimed--;
      const b = S.tb.balls[tu.ab], A = L.aim && this.tutAim(L);
      if (!b || b.m !== 't' || !A) tu.aimed = 0;
      else {
        const dx = A[0] - b.x, dy = A[1] - b.y, d = Math.hypot(dx, dy) || 1, v = Math.max(A[2] * 0.8, Math.hypot(b.vx, b.vy));
        if (d < 14) tu.aimed = 0;
        else {
          const k = 0.35, nx = b.vx / (Math.hypot(b.vx, b.vy) || 1) * (1 - k) + dx / d * k, ny = b.vy / (Math.hypot(b.vx, b.vy) || 1) * (1 - k) + dy / d * k, n = Math.hypot(nx, ny) || 1;
          b.vx = nx / n * v; b.vy = ny / n * v;
          if ((S.t & 3) === 0) this.fx({ k: 'spark', x: b.x, y: b.y - 4, z: b.z || 8, vx: 0, vy: -0.4, vz: 0.6, life: 16, c: 'cl3' });
        }
      }
    }
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok && ++tu.okT > 90) {
      if (tu.i + 1 >= TUT.length) return this.endTutorial(true);
      this.lesson(tu.i + 1);
    }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, sel: 1 };
    if (Chip.release) Chip.release();
    Chip.play('select'); if (done) { Chip.sfx('extra'); this.S.tutDone = 150; }
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutText() { return this.tr(TUT[this.S.tut.i].key); },
  tutLines() { const S = this.S; if (!S || !S.tut) return null; return BB.TF.lines(this.tutText(), 280); },
  drawTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i], g = D.g, t = S.t;
    if (S.mode === 'intro') return;
    const P = this.para(this.tutText(), 500), lh = 24, h = P.l.length * lh + 40, w = 540, x = 50, y = 40;
    g.globalAlpha = 0.92;
    g.fillStyle = SP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = tu.ok ? SP.te0 : SP.bl0; g.fillRect(x, y, w, h); K().dith(x, y, w, h, SP.ink, 5);
    g.globalAlpha = 1;
    g.fillStyle = tu.ok ? SP.ye2 : SP.cy1; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, x + 10, y + 7, tu.ok ? SP.ye3 : SP.cy3, { sh: SP.ink });
    P.l.forEach((s, i) => this.line(P, s, 320, y + 20 + i * lh, tu.ok ? SP.ye3 : SP.cream, { a: 'c' }));
    D.text(Math.min(tu.cnt, L.n) + ' / ' + L.n, x + w - 10, y + 7, tu.ok ? SP.ye3 : SP.st5, { a: 'r', sh: SP.ink });
    if (tu.help && !tu.ok) { D.text('PUFF HELPS: JUST FLIP!', 320, y + h + 6, (t >> 3) & 1 ? SP.cy3 : SP.cy2, { a: 'c', sh: SP.ink }); }
    // an arrow over what the lesson wants
    if (L.aim && !tu.ok) { const p = A.proj(L.aim[0], L.aim[1], 30), bob = Math.round(Math.sin(t / 6) * 4); D.text('▼', Math.round(p[0]), Math.round(p[1]) - 16 + bob, SP.ye3, { a: 'c', s: 2, sh: SP.ink }); }
    if (tu.ok) K().big('OK!', 320, y + h + 10, { s: 5, fill: [SP.ye4, SP.ye3, SP.ye2], ol: SP.ink, ow: 2, sh: SP.ink, sd: 2, a: 'c', fx: () => ({ dy: -Math.round(Math.max(0, 8 - tu.okT) * 2) }) });
  },
});
// every event reaches the lessons too
const ev0 = G.event;
G.event = function (e) { ev0.call(this, e); if (this.S.tut && this.tutEvent) this.tutEvent(e); };
})();
