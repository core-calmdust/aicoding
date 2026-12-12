/* HOOK & LADDER — the screens between: the stage card (the alarm), STAGE CLEAR (the incident report), CONTINUE?,
   GAME OVER and THE END. claude/bitbox-spec.md §2. Attached to HookGame. */
(function () {
'use strict';
const { D } = BB;
const G = window.HookGame, SC = window.HookScenery;
const { ell, disc, line, clamp, hsh, SW, SH, PT, PB } = G._h;

Object.assign(G, {
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t;
    BBCard.dim(SW, SH, '0', 10, PT, PB);
    D.text('STAGE ' + (S.stage + 1), 120, 120, 'p', { a: 'c', s: 2 });
    D.text(def.name, 120, 150, 'l', { a: 'c' });
    D.text(def.sub, 120, 164, '8', { a: 'c' });
    D.text((def.rows.length + 1) + ' FLOORS', 120, 184, '7', { a: 'c' });
  },
  drawClear() {
    const S = this.S, t = S.t;
    if (t < 200) { if ((t >> 4) & 1 || t > 60) this.banner('FIRE OUT!', 'x', -40); return; }
    BBCard.dim(SW, SH, '0', 12, PT, PB);
    D.text('STAGE CLEAR', 120, 60, 'l', { a: 'c', s: 2 });
    const tb = S.tb || {}; const rows = [['SAVED', tb.saved], ['FIRES OUT', tb.out], ['WATER', tb.water], ['BUILDING', tb.struct], ['NO MISS', tb.nomiss], ['ALL SAVED', tb.all]];
    rows.forEach((r, i) => { if (t > 220 + i * 16) { D.text(r[0], 30, 100 + i * 18, '7'); D.text(String(r[1] || 0), 210, 100 + i * 18, r[1] ? 'm' : '9', { a: 'r' }); } });
  },
  drawContinue() {
    const S = this.S, n = Math.max(0, 9 - Math.floor(S.t / 60));
    BBCard.dim(SW, SH, '0', 12, PT, PB);
    D.text('CONTINUE?', 120, 100, 'l', { a: 'c', s: 2 });
    D.text(String(n), 120, 140, 'p', { a: 'c', s: 4 });
    D.text((S.cs === 0 ? '>' : ' ') + 'YES   ' + (S.cs === 1 ? '>' : ' ') + 'NO', 120, 200, '7', { a: 'c' });
    D.text('CREDIT ' + S.cont, 120, 230, '8', { a: 'c' });
  },
  drawOver() {
    BBCard.dim(SW, SH, '0', 12, PT, PB);
    D.text('GAME OVER', 120, 150, 'p', { a: 'c', s: 2 });
  },
  drawTheEnd() {
    BBCard.dim(SW, SH, '0', 12, PT, PB);
    D.text('THE END', 120, 150, 'l', { a: 'c', s: 2 });
  },
});
})();
