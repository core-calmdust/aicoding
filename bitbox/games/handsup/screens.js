/* HANDS UP! — the screens around the play: title, cast, best 10, mode select, name entry, and the stage card,
   STAGE CLEAR, CONTINUE?, GAME OVER and THE END as little scenes on the market street (spec §7, bitbox-spec 幕間).
   - stage card: a WANTED poster of Nico flutters down and is nailed up, the stage's name is stamped on it — then her
     spring glove shoots in and snatches the poster off the wall. GO!
   - CONTINUE?: Nico is down in the street; with every second another guard steps in and levels his gun at her.
   - GAME OVER: the punchline — two guards carry her off by the arms and legs, she pulls a face; the stamp comes down.
   - STAGE CLEAR: the police report on a clipboard: the cuffed guards counted one by one, the stolen guns, the bonus.
   - THE END: the IRON DUCHESS smoking in the harbour, the cuffed guards in a row, Nico on a crate with a stolen watch. */
(function () {
'use strict';
const G = window.HandsupGame; if (!G) return;
const { D, IN } = BB;
const GROUND = window.HandsupGround, SW = 320, SH = 240;
const spr = (...a) => G._spr(...a);
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const back = t => { t = Math.max(0, Math.min(1, t)); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const INK = '#2a1426', CREAM = '#fff4dc', GOLD = '#ffd23f', TEAL = '#5ee0d0', RED = '#e2343e';

function dim(a) { const g = D.g; g.fillStyle = 'rgba(20,8,24,' + a + ')'; g.fillRect(0, 0, SW, SH); }
function stamp(text, x, y, t, col, s) {   // a rubber stamp that slams down: big, then settles with a shake
  if (t < 0) return;
  const k = Math.min(1, t / 8), sc = (s || 2) * (1 + (1 - k) * 1.5);
  const g = D.g; g.save(); g.translate(x, y); g.rotate(-0.12); g.scale(sc / (s || 2), sc / (s || 2));
  const w = D.tw(text, s || 2) + 12, h = 8 * (s || 2) + 10;
  g.globalAlpha = k;
  D.frame(-w / 2, -h / 2, w, h, col); D.frame(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, col);
  D.text(text, 0, -4 * (s || 2), col, { a: 'c', s: s || 2, sh: false });
  g.restore();
}

Object.assign(G, {
  /* ---------------- title / cast / best 10 ---------------- */
  logo(cx, y) { spr('logo', cx, y); },
  drawAttract() {
    const S = this.S, t = S.t;
    if (S.mode === 'title') {
      const cam = t * 1.6;
      this._drawLayers(['sky1', 'far1', 'mid1'], cam);
      for (let x = -((cam | 0) % 64); x < SW; x += 64) spr('ground' + (Math.floor(((cam | 0) + x) / 64) & 1), x, GROUND);
      // Nico runs with a gatling she just lifted, a guard (unarmed, furious) chasing her
      const run = 'run' + (Math.floor(t / 3) % 12), hip = window.HandsupArt.meta['n.lo.' + run].hip;
      const nx = 150 + Math.sin(t / 50) * 10;
      spr('e.musket.shock', nx - 70 - Math.sin(t / 37) * 6, GROUND + ((t >> 2) & 1) * -1, false);
      spr('n.lo.' + run, nx, GROUND); spr('n.up.gatling.f.0', nx + hip[0], GROUND + hip[1]);
      dim(0.18);
      this.logo(160, 62 + Math.round(Math.sin(t / 30) * 2));
      D.text('THE PICKPOCKET OF PORT HOARD', 160, 112, CREAM, { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 160, 150, GOLD, { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 228, '#c8c4d8', { a: 'c' });
      return;
    }
    if (S.mode === 'cast') {
      this._drawLayers(['sky1', 'far1', 'mid1'], 900); dim(0.6);
      D.text('- THE CAST -', 160, 12, GOLD, { a: 'c' });
      const rows = [
        ['n', 'NICO', 'EX-PICKPOCKET - STEALS GUNS', TEAL],
        ['e.musket.aim', 'MUSKETEER', 'HOARD GUARD - BLUNDERBUSS', '#ff8a9a'],
        ['e.heavy.aim', 'HEAVY', 'HOARD GUARD - GATLING', '#ffb03a'],
        ['e.grenadier.aim', 'GRENADIER', 'HOARD GUARD - ROCKET', '#c8e070'],
      ];
      rows.forEach(([k, n, d, c], i) => {
        if (t < i * 40) return;
        const y = 70 + (i >> 1) * 94, cx0 = (i & 1) * 160;
        if (k === 'n') { spr('n.lo.idle0', cx0 + 80, y); spr('n.up.pistol.f.s' + ((t >> 3) & 3), cx0 + 80 + window.HandsupArt.meta['n.lo.idle0'].hip[0], y + window.HandsupArt.meta['n.lo.idle0'].hip[1]); }
        else spr(k, cx0 + 80, y, true);
        const ds = d.split(' - ');
        D.text(n, cx0 + 80, y + 6, c, { a: 'c' }); D.text(ds[0], cx0 + 80, y + 16, '#e8e0f0', { a: 'c', sh: false }); if (ds[1]) D.text(ds[1], cx0 + 80, y + 25, '#e8e0f0', { a: 'c', sh: false });
      });
      if (t > 200) { D.text('BOSS', 160, 214, '#ff6a5a', { a: 'c' }); D.text('THE IRON DUCHESS', 160, 226, CREAM, { a: 'c' }); }
      return;
    }
    this._drawLayers(['sky1', 'far1', 'mid1'], 1600); dim(0.66);
    const gm = S.board || 'normal', sc = this.scores(gm);
    D.text('BEST 10', 160, 12, GOLD, { a: 'c', s: 2 }); D.text(gm.toUpperCase(), 160, 32, TEAL, { a: 'c' });
    sc.forEach((e, i) => { const y = 50 + i * 17, hl = S.hl && e.n + e.s === S.hl; const c = hl && (t >> 3) % 2 ? GOLD : i === 0 ? '#ffb03a' : CREAM; D.text(String(i + 1).padStart(2, ' '), 90, y, c); D.text(e.n, 120, y, c); D.text(D.num(e.s, 7), 230, y, c, { a: 'r' }); });
  },
  drawEntry() {
    const S = this.S;
    this._drawLayers(['sky1', 'far1', 'mid1'], 400); dim(0.7);
    D.text('NAME ENTRY', 160, 40, GOLD, { a: 'c', s: 2 });
    D.text('SCORE ' + D.num(S.score, 7), 160, 78, CREAM, { a: 'c' });
    S.name.forEach((ch, i) => { const x = 124 + i * 36, on = S.ni === i; D.rect(x - 12, 104, 24, 30, on ? '#3a2040' : '#1a0c1e'); D.frame(x - 12, 104, 24, 30, on && (S.t >> 3) % 2 ? GOLD : '#8a7a9a'); D.text(ch, x, 112, on ? GOLD : CREAM, { a: 'c', s: 2 }); });
    D.text('↑↓ LETTER  A NEXT  B BACK', 160, 160, '#c8c4d8', { a: 'c' });
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  drawSelect() {
    const S = this.S, t = S.t;
    this._drawLayers(['sky1', 'far1', 'mid1'], 200 + t * 0.3); dim(0.45);
    D.text('SELECT MODE', 160, 14, GOLD, { a: 'c', s: 2 });
    const rows = [['EASY', '3 HITS - PER LIFE', '3 CONTINUES', '#7ef0a0'], ['NORMAL', '1 HIT - REAL JOB', this.contStock() + ' CONTINUE' + (this.contStock() > 1 ? 'S' : ''), GOLD], ['ARCADE', 'FAST - GUARDS', 'NO CONTINUE', '#ff6a5a']];
    rows.forEach(([n, a, b, c], i) => {
      const on = S.sel === i, x = 18 + i * 98, y = 52 + (on ? -4 : 0);
      D.rect(x, y, 90, 150, on ? '#f6e8c8' : '#a89880'); D.frame(x, y, 90, 150, INK);
      D.rect(x + 4, y + 4, 82, 14, on ? RED : '#7a4a40'); D.text(n, x + 45, y + 7, CREAM, { a: 'c', sh: false });
      // a scene per mode: Nico idle / stealing / under fire
      const cx = x + 45, cy = y + 96;
      if (i === 0) { spr('n.lo.idle0', cx - 10, cy); spr('n.up.pistol.f.s' + ((t >> 3) & 3), cx - 10, cy - 24); spr('e.musket.up' + ((t >> 3) & 1), cx + 22, cy, true); }
      else if (i === 1) { spr('n.sn' + Math.min(6, (t >> 2) % 14 >> 1), cx - 20, cy); spr((t >> 2) % 14 > 6 ? 'e.musket.shock' : 'e.musket.aim', cx + 26, cy, true); }
      else { spr('n.lo.run' + (Math.floor(t / 3) % 12), cx - 14, cy); spr('n.up.pistol.f.1', cx - 14, cy - 24); spr('e.heavy.fire', cx + 24, cy, true); if ((t >> 2) & 1) spr('x.b.enemy', cx + 4 - ((t * 2) % 30), cy - 24); }
      D.text(a.split(' - ')[0], cx, y + 104, INK, { a: 'c', sh: false });
      if (a.includes(' - ')) D.text(a.split(' - ')[1], cx, y + 114, INK, { a: 'c', sh: false });
      D.text(b, cx, y + 130, on ? '#8a1e30' : '#5a4a40', { a: 'c', sh: false });
      if (on) D.frame(x - 2, y - 2, 94, 154, (t >> 3) & 1 ? GOLD : CREAM);
    });
    if ((t >> 5) % 2 === 0) D.text('← →  CHOOSE    A  START', 160, 220, CREAM, { a: 'c' });
  },

  /* ---------------- the stage card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def();
    const cx = 160;
    // the poster flutters down (0–40), is nailed (40), stamped (60), snatched (130–150)
    let py = -80 + ease(t / 40) * 180, px = cx + Math.sin(t / 6) * (t < 40 ? 8 * (1 - t / 40) : 0), rot = t < 40 ? Math.sin(t / 5) * 0.2 * (1 - t / 40) : 0;
    if (t >= 130) { const k = (t - 130) / 18; px = cx - ease(k) * 260; rot = -k * 0.6; }
    if (t < 150) {
      const g = D.g; g.save(); g.translate(px, py); g.rotate(rot);
      spr('wanted', 0, 0);
      if (t >= 40) { D.rect(-2, -58, 4, 4, '#8a92aa'); D.px(-1, -57, '#ffffff'); }
      if (t >= 60) {
        g.save(); g.rotate(-0.16);
        const k = Math.min(1, (t - 60) / 6);
        g.globalAlpha = k;
        D.rect(-46, 22, 92, 30, 'rgba(180,30,40,0.18)'); D.frame(-46, 22, 92, 30, '#c8283a'); D.frame(-44, 24, 88, 26, '#c8283a');
        D.text('STAGE ' + (S.stage + 1), 0, 27, '#c8283a', { a: 'c', sh: false }); D.text(def.name, 0, 39, '#c8283a', { a: 'c', sh: false });
        g.restore();
      }
      g.restore();
    }
    if (t >= 118 && t < 150) {   // the spring glove comes in from Nico and grabs it
      const P = S.P, k = t < 130 ? (t - 118) / 12 : 1;
      const sx = P.x - S.cam + 14, sy = P.y - 34, gx = t < 130 ? sx + (px - 20 - sx) * ease(k) : px - 20;
      D.rect(sx, sy, gx - sx, 1, '#b8c2d6'); for (let x = sx; x < gx; x += 3) D.rect(x, sy - 2, 1, 5, '#8a92aa');
      spr('n.sn4', 0, -999);
      D.rect(gx - 3, sy - 3, 7, 7, '#e0602a'); D.frame(gx - 3, sy - 3, 7, 7, INK);
    }
    if (t === 40 && !BB.ahead) Chip.sfx('clank');
    if (t === 60 && !BB.ahead) Chip.sfx('stamp');
    if (t === 130 && !BB.ahead) Chip.sfx('snatch');
    D.text(def.sub, cx, 200, CREAM, { a: 'c' });
    if (t > 150) { const k = Math.min(1, (t - 150) / 10); window.BBCard ? BBCard.big('GO!', cx, 96 - (1 - k) * 20, { s: 4, fill: ['l', 'm', 'n'], ol: '1', ow: 2, sh: '0', a: 'c' }) : D.text('GO!', cx, 100, GOLD, { a: 'c', s: 4 }); }
  },

  /* ---------------- STAGE CLEAR: the police report ---------------- */
  drawClear() {
    const S = this.S, t = S.t, b = S.bonus;
    if (t < 60) return;
    const k = ease((t - 60) / 24), y = 240 - k * 200;
    D.rect(70, y, 180, 170, '#7a4a2a'); D.frame(70, y, 180, 170, INK);
    D.rect(78, y + 10, 164, 154, '#f6ecd8'); D.frame(78, y + 10, 164, 154, '#c8b088');
    D.rect(136, y - 4, 48, 14, '#8a92aa'); D.frame(136, y - 4, 48, 14, INK);
    D.text('POLICE REPORT', 160, y + 16, '#3a2a4a', { a: 'c', sh: false });
    D.rect(86, y + 26, 148, 1, '#c8b088');
    D.text('STAGE ' + (S.stage + 1) + ' CLEAR!', 160, y + 32, '#c8283a', { a: 'c', sh: false });
    const n = Math.min(S.arrests, Math.max(0, (t - 100) >> 3));
    D.text('ARRESTS ' + S.arrests, 88, y + 50, '#3a2a4a', { sh: false });
    for (let i = 0; i < Math.min(n, 12); i++) spr('x.cuffs', 96 + i * 12, y + 68);
    if (S.arrests > 12 && n > 12) D.text('+' + (n - 12), 240, y + 64, '#3a2a4a', { a: 'r', sh: false });
    D.text(String(b.arrests), 232, y + 50, '#3a2a4a', { a: 'r', sh: false });
    D.text('STOLEN  ' + S.stolen, 88, y + 82, '#3a2a4a', { sh: false }); D.text(String(b.stolen), 232, y + 82, '#3a2a4a', { a: 'r', sh: false });
    D.text('LIVES   ' + S.lives, 88, y + 96, '#3a2a4a', { sh: false }); D.text(String(b.life), 232, y + 96, '#3a2a4a', { a: 'r', sh: false });
    D.rect(86, y + 110, 148, 1, '#c8b088');
    D.text('TOTAL', 88, y + 118, '#3a2a4a', { sh: false }); D.text(String(S.bonusPaid), 232, y + 118, '#c8283a', { a: 'r', sh: false });
    if (t > 200) stamp('CASE CLOSED', 170, y + 142, t - 200, '#c8283a', 1);
    if (t === 200 && !BB.ahead) Chip.sfx('stamp');
  },

  /* ---------------- CONTINUE? : the guards close in ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60));
    this._drawLayers(this.def().layers, S.cam);
    for (let x = -((S.cam | 0) % 64); x < SW; x += 64) spr('ground' + (Math.floor(((S.cam | 0) + x) / 64) & 1), x, GROUND);
    dim(0.35 + (9 - n) * 0.03);
    const cx = 160;
    spr('n.die3', cx, GROUND, false);
    // one guard steps in per second, alternating sides, and levels his weapon
    const ring = [['musket', -1, 44], ['musket', 1, 46], ['heavy', -1, 78], ['grenadier', 1, 80], ['musket', -1, 110], ['musket', 1, 112], ['heavy', 1, 142], ['grenadier', -1, 144], ['musket', 1, 172]];
    const cnt = Math.min(ring.length, Math.floor(t / 60) + 1);
    for (let i = 0; i < cnt; i++) {
      const [k, side, d] = ring[i], since = t - i * 60, k2 = ease(since / 30);
      const x = cx + side * (d + (1 - k2) * 140), walking = since < 30;
      spr('e.' + k + '.' + (walking ? 'walk' + ((since >> 3) % 6) : 'aim'), x, GROUND, side > 0);
    }
    if (n <= 3 && (t & 8)) D.text('!', cx, GROUND - 40, '#ff6a5a', { a: 'c', s: 2 });
    D.text('CONTINUE?', 160, 30, GOLD, { a: 'c', s: 2 });
    D.text(String(n), 160, 60, n <= 3 ? '#ff6a5a' : CREAM, { a: 'c', s: 4 });
    D.text((S.cs === 0 && (t & 16) ? '> ' : '  ') + 'YES', 130, 110, S.cs === 0 ? GOLD : '#c8c4d8', { a: 'c' });
    D.text((S.cs === 1 && (t & 16) ? '> ' : '  ') + 'NO', 200, 110, S.cs === 1 ? GOLD : '#c8c4d8', { a: 'c' });
    D.text('CREDIT ' + S.cont, 312, 228, CREAM, { a: 'r' });
  },

  /* ---------------- GAME OVER: carried off ---------------- */
  drawOver() {
    const S = this.S, t = S.t;
    this._drawLayers(this.def().layers, S.cam);
    for (let x = -((S.cam | 0) % 64); x < SW; x += 64) spr('ground' + (Math.floor(((S.cam | 0) + x) / 64) & 1), x, GROUND);
    dim(0.3);
    // two guards carry Nico off to the right, she sticks her tongue out (and pockets the guard's watch on the way)
    const x = 60 + t * 0.7, bob = (t >> 3) & 1;
    spr('e.musket.walk' + ((t >> 3) % 6), x - 22, GROUND, false);
    spr('n.die1', x, GROUND - 26 - bob, true);
    spr('e.heavy.walk' + (((t >> 3) + 3) % 6), x + 24, GROUND, false);
    if (t > 70 && t < 160 && (t & 16)) D.text('BLEH!', x - 6, GROUND - 74, '#ff9ab0', { a: 'c' });
    if (t > 40) stamp('GAME OVER', 160, 80, t - 40, '#ff4a5a', 3);
    if (t === 40 && !BB.ahead) Chip.sfx('stamp');
  },

  /* ---------------- THE END (stage 1 for now: TO BE CONTINUED) ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t;
    this._drawLayers(['sky1', 'far1', 'mid1'], 3100);
    for (let x = 0; x < SW; x += 32) spr('track', x, GROUND);
    // the locomotive nose-down in the harbour (far right), smoking
    const g = D.g; g.save(); g.translate(330, GROUND + 30); g.rotate(0.5); spr('b.bodyx', 120, 0); g.restore();
    for (let i = 0; i < 4; i++) spr('x.smoke' + ((t >> 4) + i) % 4, 270 + i * 8, GROUND - 60 - ((t + i * 20) % 80), false, { a: 0.8 });
    // the cuffed guards in a row
    for (let i = 0; i < Math.min(6, S.arrests || 4); i++) spr('e.' + ['musket', 'heavy', 'grenadier'][i % 3] + '.cuffed', 30 + i * 26, GROUND, false);
    spr('crate3', 190, GROUND); spr('n.win' + ((t >> 4) & 1), 210, GROUND - 28);
    dim(0.12);
    D.text('THE END', 160, 40, GOLD, { a: 'c', s: 3 });
    if (t > 90) D.text('...TO BE CONTINUED', 160, 74, CREAM, { a: 'c' });
    if (t > 150) D.text('SCORE ' + D.num(S.score, 7), 160, 96, CREAM, { a: 'c' });
  },
});
})();
