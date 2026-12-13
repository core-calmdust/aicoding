/* BORROWED TIME — TRAINING (bitbox-spec チュートリアル): five lessons played on the real street, one line each in
   dot letters on the screen (every language: BB.TF where the arcade font lacks the letters). The gunmen hold their
   fire until the slide lesson; in the last lesson the clock runs for real from 3 seconds.
   1 shoot two gunmen · 2 aim up at the sniper in the window · 3 the left gun finds the others (three, both sides)
   4 slide under two bullets · 5 let the clock run out and drop one more in the LAST BREATH. One song throughout. */
(function () {
'use strict';
const G = window.BorrowedGame; if (!G) return;
const { D, IN } = BB;
const SW = 320, GROUND = 200, RIG = window.BorrowedArt.meta.st1;
const TUT = [
  { key: 'btTut1', goal: 'kills', n: 2 },
  { key: 'btTut2', goal: 'snipe', n: 1 },
  { key: 'btTut3', goal: 'kills', n: 3 },
  { key: 'btTut4', goal: 'dodge', n: 2 },
  { key: 'btTut5', goal: 'revive', n: 1 },
];
Object.assign(G, {
  tutNote: 'btTutNote',
  startTutorial() {
    this.S = { mode: 'play', t: 0, stage: 0, score: 0, lives: 99, nextLife: 1e12, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0,
      tut: { i: 0, cnt: 0, ok: 0, okT: 0 } };
    this.loadStage(true); this.S.mode = 'play'; this.S.t = 0; this.lesson(0);
    Chip.hold('st1', () => this.S.tut); Chip.play('st1');
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut, P = S.P;
    Object.assign(tu, { i, cnt: 0, ok: 0, okT: 0, kills: 0, dodge: 0, fire: 0, clock: 0, wave: 0, rev: S.revives || 0 });
    S.en = []; S.es = []; S.items = []; S.flames = []; S.lb = 0; P.inv = 0;
    const L = TUT[i], c = S.cam;
    if (L.goal === 'kills' && i === 0) { this.addEnemy('grunt', c + 250, GROUND, { idle: 1 }); this.addEnemy('grunt', c + 290, GROUND, { idle: 1 }); }
    if (L.goal === 'snipe') { const w = RIG.win.slice().sort((a, b) => Math.abs(a[0] - (c + 220)) - Math.abs(b[0] - (c + 220)))[0]; const e = this.addEnemy('snipe', w[0] + 10, w[1] + 28, {}); e.cd = 20; }
    if (i === 2) { this.addEnemy('grunt', c + 270, GROUND, {}); this.addEnemy('grunt', c + 300, GROUND, {}); const e = this.addEnemy('grunt', c - 20, GROUND, { from: 'l' }); e.want = 60; }
    if (L.goal === 'dodge') { tu.fire = 1; const e = this.addEnemy('grunt', c + 290, GROUND, {}); e.hp = 99; e.want = 150; e.cd = 30; }
    if (L.goal === 'revive') { tu.clock = 1; S.sec = 3; S.secF = 0; }
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    tu.wave++;
    if (tu.ok) {
      if (++tu.okT > 80) { if (tu.i + 1 >= TUT.length) { S.mode = 'clear'; S.t = 0; Chip.release(); Chip.play('clear'); return; } this.lesson(tu.i + 1); }
      return;
    }
    if (L.goal === 'kills') tu.cnt = tu.kills;
    if (L.goal === 'snipe') { tu.cnt = tu.kills; }
    if (L.goal === 'dodge') tu.cnt = tu.dodge;
    if (L.goal === 'revive') {
      tu.cnt = S.revives > tu.rev ? 1 : 0;
      // when the clock stops, a gunman steps out (he holds his fire): drop him before the breath runs out
      if (S.lb > 0 && !S.en.some(e => this.alive(e))) { const e = this.addEnemy('grunt', S.P.x + (S.P.x - S.cam < 160 ? 110 : -110), GROUND, {}); e.want = 999; }
    }
    if (tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; tu.clock = 0; S.sec = 99; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 60, t: 70, n: 'OK!', c: '#5af0ff' }); if (this.onTut) this.onTut(); }
  },
  stepTutClear() {
    const S = this.S; this.stepFx();
    if (S.t > 300 || (S.t > 120 && (IN.p('a') || IN.p('st')))) this.endTutorial(true);
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut.borrowed = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, sel: 1 }; Chip.play('title');
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut || !this.tutStr) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    const raw = this.tutStr(TUT[S.tut.i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F), s = raw.replace(/[‘’]/g, "'").toUpperCase();
    for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(raw, 296);
    const out = []; let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > 36 && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur);
    return out.length > 3 ? BB.TF.lines(raw, 296) : { l: out };
  },
  // the lesson's line on a strip of torn paper under the score, cyan once it is done
  drawTutCap() {
    const S = this.S, tu = S.tut, TL = this.tutLines(); if (!TL) return;
    const lh = TL.u ? 18 : 10, h = TL.l.length * lh + 8, y = 16, c = tu.ok ? '#5af0ff' : '#fff2c8';
    D.rect(8, y, SW - 16, h, 'rgba(14,6,20,0.82)'); D.frame(8, y, SW - 16, h, tu.ok ? '#5af0ff' : '#c8a040');
    TL.l.forEach((s, i) => TL.u ? BB.TF.text(s, 160, y + 4 + i * lh, c, { a: 'c' }) : D.text(s, 160, y + 5 + i * lh, c, { a: 'c' }));
    D.text('LESSON ' + (tu.i + 1) + '/' + TUT.length, 312, 4, '#c8a040', { a: 'r' });
    const L = TUT[tu.i]; if (L.n > 1 && !tu.ok) D.text(Math.min(tu.cnt, L.n) + '/' + L.n, 160, y + h + 4, '#5af0ff', { a: 'c' });
  },
  drawTutClear() {
    const S = this.S; if (S.t < 20) return;
    const g = D.g; g.fillStyle = 'rgba(10,4,18,0.7)'; g.fillRect(0, 96, SW, 54); D.rect(0, 96, SW, 1, '#5af0ff'); D.rect(0, 149, SW, 1, '#5af0ff');
    D.text('TRAINING CLEAR!', 160, 106, '#5af0ff', { a: 'c', s: 2 });
    if (S.t > 70) D.text('NOW PICK A MODE', 160, 130, '#fff2c8', { a: 'c' });
  },
});
})();
