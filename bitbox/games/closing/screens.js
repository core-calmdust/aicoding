/* CLOSING TIME — the screens around the play, all little scenes in the bar (bitbox-spec 幕間: no black bar + text).
   - title: the neon sign; under it Belle walks up to a sot, lifts him and throws him out through the swing doors.
   - round card: a chalkboard drops in (ROUND n / its name / THE RUSTY ANCHOR 11:58 PM); Mo rings the bell.
   - ROUND CLEAR: Belle dusts off her hands, the door sign turns to CLOSED, the night's bar tab counts the bonus.
   - CONTINUE?: Belle is down on the floor, the customers laugh; the wall clock counts the seconds.
   - GAME OVER: the punchline — the bar stays open: the sign turns back to OPEN and the regulars raise their mugs.
   - THE END: the empty bar at midnight, the chairs up, Belle and Mo. */
(function () {
'use strict';
const G = window.ClosingGame; if (!G) return;
const { D } = BB;
const SW = 320, SH = 240;
const spr = (...a) => G._spr(...a);
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const INK = '#2a1426', CREAM = '#fff4dc', GOLD = '#ffd23f', PINK = '#ff5a9a', TEAL = '#5af0e0', CHALK = '#e8ecef';

function dim(a) { const g = D.g; g.fillStyle = 'rgba(16,6,18,' + a + ')'; g.fillRect(0, 0, SW, SH); }
function board(x, y, w, h) {   // a chalkboard in a wooden frame
  D.rect(x - 4, y - 4, w + 8, h + 8, '#6a3a22'); D.frame(x - 4, y - 4, w + 8, h + 8, '#1a0c10'); D.frame(x - 3, y - 3, w + 6, h + 6, '#9a5a2c');
  D.rect(x, y, w, h, '#22302c'); D.frame(x, y, w, h, '#1a0c10');
  const g = D.g; g.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 5; i++) g.fillRect(x + 6 + i * (w / 5), y + 3, w / 7, 1);
}
function stamp(text, x, y, t, col, s) {
  if (t < 0) return;
  const k = Math.min(1, t / 8), sc = 1 + (1 - k) * 1.5;
  const g = D.g; g.save(); g.translate(x, y); g.rotate(-0.1); g.scale(sc, sc);
  const w = D.tw(text, s || 2) + 12, h = 8 * (s || 2) + 10;
  g.globalAlpha = k;
  D.frame(-w / 2, -h / 2, w, h, col); D.frame(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, col);
  D.text(text, 0, -4 * (s || 2), col, { a: 'c', s: s || 2, sh: false });
  g.restore();
}
function neonText(text, x, y, col, s, t) {   // big lettering with a glow (GAME OVER, ALL CLEAR)
  const g = D.g, on = t == null || (t >> 2) % 9 !== 0;
  g.save(); g.shadowColor = col; g.shadowBlur = on ? 8 : 0;
  D.text(text, x, y, on ? col : '#4a3a4a', { a: 'c', s: s || 2, sh: false });
  g.restore();
}

Object.assign(G, {
  logo(cx, y) { const L = this._layer('logo'); if (L) D.g.drawImage(L, Math.round(cx - L.width / 2), Math.round(y - L.height / 2)); },
  // the attract scene's little play: Belle throws a sot out (a loop of 260 frames)
  demoScene(t) {
    const S = this.S, T = t % 260;
    const bx = T < 60 ? 300 - T * 1.8 : 192, sx = 160;
    S.doorT = T >= 150 && T < 180 ? 180 - T : 0; S.moCheer = T >= 150 && T < 200 ? 1 : 0;
    this.drawRoom({ clock: 0.3 });
    dim(0.3);
    let bk, cust = null;
    if (T < 60) { bk = 'b.walk' + (Math.floor(T / 4) % 8); cust = ['c.sot.idle' + ((T >> 5) & 1), sx, 196]; }
    else if (T < 68) { bk = 'b.grab'; cust = ['c.sot.shock', sx + 8, 196]; }
    else if (T < 78) { bk = 'b.lift'; cust = ['c.sot.shock', bx - 2, 196 - (T - 68) * 4.4]; }
    else if (T < 110) { bk = 'b.carry' + ((T >> 4) & 1 ? '1' : ''); }
    else if (T < 126) { bk = T < 115 ? 'b.throw0' : 'b.throw1'; }
    else bk = 'b.idle' + ((T >> 3) & 3);
    spr('x.shadow', bx, 196); spr(bk, bx, 196, true);
    if (T >= 78 && T < 115) { spr('c.sot.held' + ((T >> 3) & 1), bx, 196 - 52, false); }
    if (cust) { spr('x.shadow', cust[1], 196); spr(cust[0], cust[1], cust[2], T >= 60); }
    if (T >= 115 && T < 150) { const k = (T - 115) / 35; spr('c.sot.fly' + ((T >> 2) & 3), bx - k * 200, 196 - 40 + k * 10 - 12, true); }
    if (T >= 150 && T < 200) { D.text('OUT!', 34, 150 - (T - 150) * 0.3, PINK, { a: 'c' }); D.text('100', 34, 162 - (T - 150) * 0.3, CREAM, { a: 'c' }); }
  },
  drawAttract() {
    const S = this.S, t = S.t;
    if (S.mode === 'title') {
      this.demoScene(t);
      this.logo(160, 58 + Math.round(Math.sin(t / 30) * 2));
      D.text('THE BOUNCER OF THE RUSTY ANCHOR', 160, 110, CREAM, { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 214, GOLD, { a: 'c' });
      D.text(BB.coinTxt(), 160, 228, '#c8c4d8', { a: 'c', sh: false });
      return;
    }
    if (S.mode === 'cast') {
      this.drawRoom({ clock: 0.5, nosign: 1 }); dim(0.72);
      D.text('- TONIGHT AT THE RUSTY ANCHOR -', 160, 14, GOLD, { a: 'c' });
      const rows = [
        ['b.idle', 'BELLE', ['THE', 'BOUNCER'], TEAL, null],
        ['c.sot.idle', 'SOT', ['SLEEPY', 'DRUNK'], '#c8d8ff', 100],
        ['c.rowdy.punch0', 'ROWDY', ['SWINGS', 'FISTS'], '#9ae07a', 200],
        ['c.slinger.toss0', 'SLINGER', ['THROWS', 'MUGS'], '#ff8a6a', 300],
        ['c.lug.idle', 'BIG LUG', ['SHOVE', 'FIRST'], '#ffb03a', 500],
      ];
      rows.forEach(([k, n, d, c, p], i) => {
        if (t < i * 36) return;
        const x = 32 + i * 64, y = 96;
        const key = k.endsWith('idle') ? k + (k[0] === 'b' ? ((t >> 3) & 3) : ((t >> 5) & 1)) : k;
        spr('x.shadow', x, y); spr(key, x, y, i > 0);
        D.text(n, x, y + 10, c, { a: 'c' });
        d.forEach((w, j) => D.text(w, x, y + 24 + j * 11, CREAM, { a: 'c', sh: false }));
        if (p) D.text(p, x, y + 50, GOLD, { a: 'c', sh: false });
      });
      if (t > 200) {
        D.text('THROW THEM OUT THE DOOR.', 160, 176, CREAM, { a: 'c' });
        D.text('ONE THROW, MANY OUT = CHAIN!', 160, 192, PINK, { a: 'c' });
        D.text('UNDER THE WINDOW: UP + THROW = X2', 160, 208, TEAL, { a: 'c' });
      }
      return;
    }
    this.drawRoom({ clock: 0.8, nosign: 1 }); dim(0.5);
    board(64, 20, 192, 196);
    const gm = S.board || 'normal', sc = this.scores(gm);
    D.text('BEST 10', 160, 28, CHALK, { a: 'c', s: 2, sh: false }); D.text(gm.toUpperCase(), 160, 48, TEAL, { a: 'c', sh: false });
    sc.forEach((e, i) => { const y = 64 + i * 15, hl = S.hl && e.n + e.s === S.hl; const c = hl && (t >> 3) % 2 ? GOLD : i === 0 ? '#ffb03a' : CHALK; D.text(String(i + 1).padStart(2, ' '), 82, y, c, { sh: false }); D.text(e.n, 112, y, c, { sh: false }); D.text(D.num(e.s, 7), 236, y, c, { a: 'r', sh: false }); });
  },
  drawEntry() {
    const S = this.S;
    this.drawRoom({ clock: 1, nosign: 1 }); dim(0.55);
    // the bar tab: sign it with three letters
    D.rect(84, 34, 152, 160, '#f4ecd8'); D.frame(84, 34, 152, 160, '#8a7a68');
    for (let y = 40; y < 190; y += 10) D.rect(88, y + 8, 144, 1, '#e0d4bc');
    D.text('THE RUSTY ANCHOR', 160, 42, '#8a2a3a', { a: 'c', sh: false });
    D.text('YOUR TAB', 160, 58, INK, { a: 'c', s: 2, sh: false });
    D.text('SCORE ' + D.num(S.score, 7), 160, 84, INK, { a: 'c', sh: false });
    D.text('SIGN HERE', 160, 104, '#8a7a68', { a: 'c', sh: false });
    S.name.forEach((ch, i) => { const x = 124 + i * 36, on = S.ni === i; D.rect(x - 12, 116, 24, 30, on ? '#ffe8c0' : '#efe4cc'); D.frame(x - 12, 116, 24, 30, on && (S.t >> 3) % 2 ? '#c0303a' : '#8a7a68'); D.text(ch, x, 124, on ? '#c0303a' : INK, { a: 'c', s: 2, sh: false }); });
    D.text('↑↓ LETTER  A NEXT  B BACK', 160, 206, CREAM, { a: 'c' });
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  drawSelect() {
    const S = this.S, t = S.t;
    this.drawRoom({ clock: 0.2, nosign: 1 }); dim(0.5);
    D.text("TONIGHT'S MENU", 160, 12, GOLD, { a: 'c', s: 2 });
    const cs = this.contStock();
    const rows = [['EASY', 'HOUSE ALE', '5 HEARTS', '3 CONTINUES', '#7ef0a0'], ['NORMAL', 'THE USUAL', '3 HEARTS', cs + ' CONTINUE' + (cs > 1 ? 'S' : ''), GOLD], ['ARCADE', 'LAST ORDERS', 'FAST CROWD', 'NO CONTINUE', '#ff6a5a']];
    rows.forEach(([n, a, b, c, col], i) => {
      const on = S.sel === i, x = 8 + i * 104, y = 40 + (on ? -4 : 0);
      board(x + 4, y + 4, 92, 150);
      D.text(n, x + 50, y + 10, on ? col : CHALK, { a: 'c', sh: false });
      D.text(a, x + 50, y + 24, CHALK, { a: 'c', sh: false });
      const cx = x + 50, cy = y + 104;
      if (i === 0) { spr('c.sot.idle' + ((t >> 5) & 1), cx + 12, cy, true); spr('b.idle' + ((t >> 3) & 3), cx - 14, cy); }
      else if (i === 1) { spr('b.carry' + ((t >> 4) & 1 ? '1' : ''), cx, cy); spr('c.rowdy.held' + ((t >> 3) & 1), cx, cy - 52); }
      else { spr('b.shove1', cx - 14, cy); spr((t >> 4) & 1 ? 'c.lug.hit' : 'c.lug.punch0', cx + 16, cy, true); }
      D.text(b, cx, y + 120, CHALK, { a: 'c', sh: false });
      D.text(c, cx, y + 134, on ? col : '#9aa8a0', { a: 'c', sh: false });
      if (on) D.frame(x - 2, y - 2, 104, 162, (t >> 3) & 1 ? GOLD : CREAM);
    });
    if ((t >> 5) % 2 === 0) D.text('← →  CHOOSE    A  START', 160, 214, CREAM, { a: 'c' });
  },

  /* ---------------- the round card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def();
    const y = -120 + ease(t / 30) * 170 - (t > 170 ? ease((t - 170) / 25) * 220 : 0);
    const g = D.g; g.save(); g.translate(160, y); g.rotate(t < 40 ? Math.sin(t / 4) * 0.05 * (1 - t / 40) : 0);
    D.rect(-1, -60, 2, 20, '#3a2418'); D.rect(-30, -42, 60, 2, '#3a2418');
    board(-90, -40, 180, 96);
    D.text(def.name, 0, -30, CHALK, { a: 'c', s: 2, sh: false });
    D.text(def.sub, 0, -6, GOLD, { a: 'c', sh: false });
    D.text('THE RUSTY ANCHOR', 0, 12, CHALK, { a: 'c', sh: false });
    D.text('11:58 PM', 0, 26, PINK, { a: 'c', sh: false });
    D.text('EMPTY THE BAR!', 0, 40, TEAL, { a: 'c', sh: false });
    g.restore();
    if (t > 110 && t < 200) stamp('EVERYBODY OUT!', 160, 170, t - 110, '#ff5a9a', 2);
  },
  drawMiss() {
    const S = this.S;
    if (S.timeUp && S.t > 40) neonText('TIME UP', 160, 96, '#ff6a8a', 3, S.t);
  },
  drawClear() {
    const S = this.S, t = S.t, b = S.bonus;
    dim(Math.min(0.4, t / 60));
    // the door sign turns over to CLOSED
    spr('ui.sign' + (t < 30 ? 0 : 1), 30, 70 + (t < 30 ? Math.sin(t / 3) * 2 : 0));
    if (t > 20) neonText('ROUND CLEAR', 160, 26, TEAL, 2, t);
    // the night's bar tab slides in
    if (t < 40) return;
    const x = 320 - ease((t - 40) / 30) * 166, W = 154;
    D.rect(x, 52, W, 158, '#f4ecd8'); D.frame(x, 52, W, 158, '#8a7a68');
    for (let i = 0; i < 14; i++) D.rect(x + 3 + i * 11, 208, 6, 3, '#f4ecd8');
    D.text('THE RUSTY ANCHOR', x + W / 2, 58, '#8a2a3a', { a: 'c', sh: false });
    D.rect(x + 8, 70, W - 16, 1, '#c8b8a0');
    const lines = [['OUT X' + S.outs, ''], ['BEST CHAIN X' + S.best, b.chain], ['TIME LEFT ' + Math.ceil(S.clock / 60) + 'S', b.time], ['NO DAMAGE ' + (S.dmg ? '-' : 'OK'), b.clean]];
    lines.forEach(([a, p], i) => {
      if (t < 70 + i * 14) return;
      const yy = 78 + i * 18;
      D.text(a, x + 8, yy, INK, { sh: false });
      if (p !== '') D.text(String(p), x + W - 8, yy, '#2a6a3a', { a: 'r', sh: false });
    });
    if (t > 130) { D.rect(x + 8, 152, W - 16, 1, INK); D.text('TOTAL', x + 8, 160, INK, { sh: false }); D.text(D.num(S.bonusPaid, 6), x + W - 8, 160, '#c0303a', { a: 'r', sh: false }); }
    if (t > 150) stamp('PAID', x + W / 2, 188, t - 150, '#c0303a', 2);
  },

  /* ---------------- continue / game over / the end ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60));
    this.drawRoom({ clock: 1, nosign: 1 }); dim(0.45);
    // the customers laugh at Belle sitting on the floor
    const ring = [['slinger', 92, 200], ['rowdy', 122, 216], ['sot', 200, 214], ['lug', 232, 198]];
    ring.forEach(([k, x, y], i) => { spr('x.shadow', x, y); spr('c.' + k + '.idle' + (((t + i * 20) >> 4) & 1), x, y - (((t + i * 9) >> 3) & 1), x > 160); });
    spr('x.shadow', 160, 210); spr('b.sit', 160, 210); this.stars(158, 178, t);
    // the wall clock, big
    const cx = 160, cy = 76, g = D.g;
    g.fillStyle = '#6a3a22'; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(cx, cy, 25, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c0303a'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - (t % 60) / 60)); g.stroke();
    D.text(String(n), cx, cy - 8, INK, { a: 'c', s: 2, sh: false });
    neonText('CONTINUE?', 160, 22, PINK, 2);
    D.rect(92, 116, 136, 26, 'rgba(16,6,18,0.7)');
    D.text('YES', 126, 122, S.cs === 0 ? GOLD : '#8a7a9a', { a: 'c', s: 2 }); D.text('NO', 196, 122, S.cs === 1 ? GOLD : '#8a7a9a', { a: 'c', s: 2 });
    D.text(svcCont(S), 160, 228, CREAM, { a: 'c' });
  },
  drawOver() {
    const S = this.S, t = S.t;
    this.drawRoom({ clock: 1, nosign: 1 }); dim(0.35);
    // the regulars stay and raise their mugs; Belle sits by the door
    const ring = [['sot', 120, 196], ['slinger', 170, 182], ['rowdy', 214, 208], ['lug', 262, 190]];
    ring.forEach(([k, x, y], i) => { spr('x.shadow', x, y); spr('c.' + k + (k === 'slinger' ? '.toss0' : '.idle' + (((t + i * 16) >> 4) & 1)), x, y - (((t + i * 9) >> 3) & 1) * 2, true); });
    spr('x.shadow', 44, 210); spr('b.sit', 44, 210); this.stars(42, 178, t);
    spr('ui.sign' + (t < 60 ? 1 : 0), 30, 70);
    if (t > 60) neonText('GAME OVER', 160, 50, PINK, 3, t);
    if (t > 100) D.text('THE BAR STAYS OPEN...', 160, 86, CREAM, { a: 'c' });
  },
  drawTheEnd() {
    const S = this.S, t = S.t;
    S.moCheer = 1; S.doorT = 0;
    this.drawRoom({ clock: 1, nosign: 1 }); dim(0.4);
    spr('p.table.whole', 112, 188); spr('p.table.whole', 214, 208);
    spr('x.shadow', 160, 204); spr('b.win' + ((t >> 4) & 1), 160, 204);
    spr('ui.sign1', 30, 100);
    neonText('ALL CLEAR!', 160, 20, TEAL, 3, t);
    if (t > 60) D.text('THE RUSTY ANCHOR IS CLOSED.', 160, 52, CREAM, { a: 'c' });
    if (t > 120) D.text('MIDNIGHT. GOOD NIGHT, BELLE.', 160, 66, GOLD, { a: 'c' });
    if (t > 200) D.text('SCORE ' + D.num(S.score, 7), 160, 226, CREAM, { a: 'c' });
  },
});
function svcCont(S) { const n = BB.contN(S); return (window.BBSvc && !BBSvc.free() ? 'CREDIT ' : 'CONTINUES LEFT ') + n; }
})();
