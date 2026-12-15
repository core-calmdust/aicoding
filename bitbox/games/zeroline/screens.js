/* ZERO LINE — the screens around the play: title, cast, best 10, mode select, name entry, and the mission card,
   STAGE CLEAR, CONTINUE?, GAME OVER and THE END as little scenes in orbit (spec §7, bitbox-spec 幕間).
   - mission card: a holo briefing unfolds out of a line — the station's outline with a red blip, the mission typed in —
     then folds back into a line and snaps away. GO!
   - CONTINUE?: Naira adrift outside the station on her safety line; at the airlock a goon saws at the line, one strand
     a second (the line frays, she spins slower and slower).
   - GAME OVER: the punchline — the line snaps, the goon waves bye-bye, Naira tumbles off towards the Earth and becomes
     a little shooting star over it. The stamp comes down.
   - STAGE CLEAR: the mission report on the holo panel: the crew cut loose, the goons slammed by gravity, the bonus.
   - THE END: Naira on THE CLAMP's smoking hull at the big window, the crew saluting in a row, Earth below. */
(function () {
'use strict';
const G = window.ZerolineGame; if (!G) return;
const { D, IN } = BB;
const { CEIL, FLOOR } = window.ZerolineGeom;
const SW = 320, SH = 240;
const spr = (...a) => G._spr(...a);
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const CYAN = '#7ae8ff', GOLD = '#ffd040', CREAM = '#f4f2ee', ORANGE = '#ff8a1e', RED = '#ff4a3a', INK = '#0c1428';
const META = () => window.ZerolineArt.meta;

function dim(a) { const g = D.g; g.fillStyle = 'rgba(6,10,24,' + a + ')'; g.fillRect(0, 0, SW, SH); }
function stamp(text, x, y, t, col, s) {   // a stamp that slams down: big, then settles
  if (t < 0) return;
  s = s || 2;
  const k = Math.min(1, t / 8), sc = 1 + (1 - k) * 1.5;
  const g = D.g; g.save(); g.translate(x, y); g.rotate(-0.12); g.scale(sc, sc);
  const w = D.tw(text, s) + 12, h = 8 * s + 10;
  g.globalAlpha = k;
  D.frame(-w / 2, -h / 2, w, h, col); D.frame(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, col);
  D.text(text, 0, -4 * s, col, { a: 'c', s, sh: false });
  g.restore();
}
// a holo panel: translucent blue with scan lines and a cyan frame; k 0..1 opens it from a line in the middle
function holo(x, y, w, h, k, t) {
  const g = D.g, hh = Math.max(1, Math.round(h * k)), yy = Math.round(y + (h - hh) / 2);
  g.save(); g.globalAlpha = 0.72; D.rect(x, yy, w, hh, '#0a2a48'); g.globalAlpha = 0.18;
  for (let j = yy + ((t >> 1) & 1); j < yy + hh; j += 2) D.rect(x, j, w, 1, CYAN);
  g.globalAlpha = 1; D.frame(x, yy, w, hh, CYAN);
  if (hh > 6) { D.rect(x - 2, yy - 2, 6, 2, CYAN); D.rect(x + w - 4, yy - 2, 6, 2, CYAN); D.rect(x - 2, yy + hh, 6, 2, CYAN); D.rect(x + w - 4, yy + hh, 6, 2, CYAN); }
  g.restore();
  return hh >= h - 1;
}
const typed = (s, t, rate) => s.slice(0, Math.max(0, Math.floor(t / (rate || 2))));
// Naira composed from her legs and her torso; g < 0 draws her on the ceiling
function naira(x, y, lo, upk, flip, g) {
  const lk = 'n.lo.' + lo + (g < 0 ? '^' : ''), m = META()[lk]; if (!m) return;
  spr(lk, x, y, flip); spr(upk + (g < 0 ? '^' : ''), x + m.hip[0] * (flip ? -1 : 1), y + m.hip[1], flip);
}
function earth(t) {
  // the space layer only (stars, Earth's limb): the scenes outside the station
  const sp = G._layers.space1; if (sp) D.g.drawImage(sp, -Math.round((t * 0.05) % Math.max(1, sp.width - SW)), 0);
}

Object.assign(G, {
  ensureLevel() { if (!this.L) this.L = this.makeLevel(window.ZerolineStages[0]); },
  corridor(cam) { this.ensureLevel(); this.drawBack(cam); this.drawDecks(cam); },

  /* ---------------- title / cast / best 10 ---------------- */
  drawAttract() {
    const S = this.S, t = S.t;
    if (S.mode === 'title') {
      const cam = (t * 1.4) % 760;
      this.corridor(cam);
      // Naira runs along the floor with the heavy rail; a goon on the ceiling looks down at her — !?
      const nx = 110 + Math.sin(t / 50) * 12;
      naira(nx, FLOOR, 'run' + (Math.floor(t / 3) % 12), 'n.up.H.f.' + ((t >> 2) % 3 === 0 ? 1 : 0), false, 1);
      const gx = 300 - ((t * 0.6) % 140);
      spr('g.alert' + ((t >> 3) & 1) + '^', gx, CEIL, true);
      if ((t >> 4) & 1) D.text('!?', gx - 4, CEIL + 50, '#ffffff', { a: 'c' });
      dim(0.22);
      spr('logo', 160, 64 + Math.round(Math.sin(t / 30) * 2));
      D.text('DOWN THE SPACE ELEVATOR', 160, 116, CREAM, { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 160, 152, GOLD, { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 228, '#c8c4d8', { a: 'c' });
      return;
    }
    if (S.mode === 'cast') {
      this.corridor(1200); dim(0.62);
      D.text('- THE CAST -', 160, 10, GOLD, { a: 'c' });
      const rows = [
        ['n', 'NAIRA', 'ORBITAL - TROOPER', CYAN],
        ['g.idle0', 'GOON', 'NO MAG - BOOTS', '#c8e070'],
        ['b.idle0', 'BRUISER', 'MAG BOOTS - ON', '#ff8a7a'],
        ['d.0', 'DRONE', 'SPIDER - DRONE', '#ffb03a'],
        ['c.tied0', 'CREW', 'CUT THEM - LOOSE', '#7ef0a0'],
        ['boss', 'THE CLAMP', 'STAGE 1 - BOSS', RED],
      ];
      rows.forEach(([k, n, d, c], i) => {
        if (t < i * 36) return;
        const cx = 54 + (i % 3) * 106, y = 72 + Math.floor(i / 3) * 100;
        if (k === 'n') naira(cx, y, 'idle' + [0, 1, 2, 2, 1, 0][(t >> 3) % 6], 'n.up.pistol.f.0', false, 1);
        else if (k === 'boss') { const g = D.g; g.save(); g.translate(cx, y - 24); g.scale(0.36, 0.36); spr('bo.body', 0, 0); g.restore(); }
        else if (k === 'd.0') spr('d.' + ((t >> 2) & 3), cx, y - 18, true);
        else spr(k, cx, y, true);
        const ds = d.split(' - ');
        D.text(n, cx, y + 5, c, { a: 'c' }); D.text(ds[0], cx, y + 15, '#e8e8f4', { a: 'c', sh: false }); if (ds[1]) D.text(ds[1], cx, y + 24, '#e8e8f4', { a: 'c', sh: false });
      });
      return;
    }
    this.corridor(2100); dim(0.68);
    const gm = S.board || 'normal', sc = this.scores(gm);
    D.text('BEST 10', 160, 12, GOLD, { a: 'c', s: 2 }); D.text(gm.toUpperCase(), 160, 32, CYAN, { a: 'c' });
    sc.forEach((e, i) => { const y = 50 + i * 17, hl = S.hl && e.n + e.s === S.hl; const c = hl && (t >> 3) % 2 ? GOLD : i === 0 ? ORANGE : CREAM; D.text(String(i + 1).padStart(2, ' '), 90, y, c); D.text(e.n, 120, y, c); D.text(D.num(e.s, 7), 230, y, c, { a: 'r' }); });
  },
  drawEntry() {
    const S = this.S;
    this.corridor(400); dim(0.72);
    D.text('NAME ENTRY', 160, 40, GOLD, { a: 'c', s: 2 });
    D.text('SCORE ' + D.num(S.score, 7), 160, 78, CREAM, { a: 'c' });
    S.name.forEach((ch, i) => { const x = 124 + i * 36, on = S.ni === i; D.rect(x - 12, 104, 24, 30, on ? '#123a5a' : '#0a1a2c'); D.frame(x - 12, 104, 24, 30, on && (S.t >> 3) % 2 ? GOLD : '#4a7aa8'); D.text(ch, x, 112, on ? GOLD : CREAM, { a: 'c', s: 2 }); });
    D.text('↑↓ LETTER  A NEXT  B BACK', 160, 160, '#c8c4d8', { a: 'c' });
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },

  /* ---------------- mode select ---------------- */
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  drawSelect() {
    const S = this.S, t = S.t;
    this.corridor(300 + t * 0.4); dim(0.45);
    D.text('SELECT MODE', 160, 14, GOLD, { a: 'c', s: 2 });
    const cs = this.contStock();
    const rows = [['EASY', '3 HITS - PER LIFE', '3 CONTINUES', '#7ef0a0'], ['NORMAL', '1 HIT - THE REAL JOB', cs + ' CONTINUE' + (cs > 1 ? 'S' : ''), GOLD], ['ARCADE', 'FAST - ANGRY GANG', 'NO CONTINUE', RED]];
    rows.forEach(([n, a, b, c], i) => {
      const on = S.sel === i, x = 18 + i * 98, y = 52 + (on ? -4 : 0);
      D.g.globalAlpha = 0.9; D.rect(x, y, 90, 150, on ? '#123a5a' : '#0a1a2c'); D.g.globalAlpha = 1; D.frame(x, y, 90, 150, on ? CYAN : '#3a5a7a');
      D.rect(x + 4, y + 4, 82, 14, on ? ORANGE : '#3a4a5a'); D.text(n, x + 45, y + 7, on ? INK : CREAM, { a: 'c', sh: false });
      // a little floor and ceiling inside the card
      D.rect(x + 4, y + 22, 82, 2, '#4a5a72'); D.rect(x + 4, y + 96, 82, 2, '#4a5a72');
      const cx = x + 45, fl = y + 96, ce = y + 24;
      D.g.save(); D.g.beginPath(); D.g.rect(x + 1, y + 20, 88, 80); D.g.clip();
      if (i === 0) { naira(cx - 14, fl, 'idle' + [0, 1, 2, 2, 1, 0][(t >> 3) % 6], 'n.up.pistol.f.0', false, 1); spr('c.cheer' + ((t >> 3) & 1), cx + 22, fl, true); }
      else if (i === 1) {
        // the gravity flips: a goon on the ceiling loses his footing and lands flat beside her
        naira(cx - 18, fl, 'idle0', 'n.up.pistol.u.0', false, 1);
        const k = (t % 100) / 70, gy = ce + 44 + Math.min(1, k) * Math.min(1, k) * 28;
        if (k < 0.15) spr('g.idle0^', cx + 22, ce, true); else if (k < 1) spr('g.panic' + ((t >> 2) & 1), cx + 22, gy, true); else spr('g.flat0', cx + 22, fl, true);
      } else { naira(cx - 16, fl, 'run' + (Math.floor(t / 3) % 12), 'n.up.pistol.f.' + ((t >> 2) % 3), false, 1); spr('b.fire' + ((t >> 1) & 1), cx + 26, fl, true); if ((t >> 2) & 1) spr('x.b.ebolt', cx + 6 - ((t * 2) % 30), fl - 26); }
      D.g.restore();
      D.text(a.split(' - ')[0], cx, y + 106, CREAM, { a: 'c', sh: false });
      if (a.includes(' - ')) D.text(a.split(' - ')[1], cx, y + 116, CREAM, { a: 'c', sh: false });
      D.text(b, cx, y + 132, on ? c : '#8a9ab0', { a: 'c', sh: false });
      if (on) D.frame(x - 2, y - 2, 94, 154, (t >> 3) & 1 ? GOLD : CREAM);
    });
    if ((t >> 5) % 2 === 0) D.text('← →  CHOOSE    A  START', 160, 220, CREAM, { a: 'c' });
  },

  /* ---------------- the mission card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def();
    // open 0–20, type 20–110, hold, fold 150–166, GO! after
    const k = t < 150 ? ease(t / 20) : 1 - ease((t - 150) / 16);
    if (t < 168) {
      const x = 60, y = 44, w = 200, h = 104;
      const open = holo(x, y, w, h, k, t);
      if (open && t < 150) {
        // the station's outline with a blinking blip at the top
        const sx = x + 34, sy = y + 18;
        D.rect(sx, sy, 1, 70, CYAN); D.rect(sx - 10, sy + 4, 21, 6, CYAN); D.rect(sx - 6, sy + 12, 13, 3, CYAN);
        D.rect(sx - 14, sy + 6, 4, 2, CYAN); D.rect(sx + 11, sy + 6, 4, 2, CYAN);
        for (let j = sy + 18; j < sy + 70; j += 6) D.rect(sx - 1, j, 3, 1, CYAN);
        if ((t >> 3) & 1) { D.rect(sx - 2, sy + 5, 5, 4, RED); }
        D.text(typed('MISSION ' + (S.stage + 1), t - 20), x + 64, y + 12, GOLD, { sh: false });
        D.text(typed(def.name, t - 44), x + 64, y + 28, CREAM, { sh: false, s: 1 });
        D.text(typed(def.sub, t - 70, 1), x + 64, y + 46, CYAN, { sh: false });
        D.text(typed(def.sub2 || '', t - 92, 1), x + 64, y + 58, CYAN, { sh: false });
        if (t > 112 && (t & 8)) D.text('GO DOWN THE LINE', x + 64, y + 82, ORANGE, { sh: false });
        if (t >= 20 && t < 120 && (t & 3) === 0 && !BB.ahead) Chip.sfx('type');
      }
    }
    if (t === 2 && !BB.ahead) Chip.sfx('pip');
    if (t > 166) {
      const k2 = Math.min(1, (t - 166) / 10);
      if (window.BBCard) BBCard.big('GO!', 160, 96 - (1 - k2) * 20, { s: 4, fill: ['l', 'm', 'n'], ol: '1', ow: 2, sh: '0', a: 'c' });
      else D.text('GO!', 160, 100, GOLD, { a: 'c', s: 4 });
    }
  },

  /* ---------------- STAGE CLEAR: the mission report ---------------- */
  drawClear() {
    const S = this.S, t = S.t, b = S.bonus;
    if (t < 60) return;
    const x = 64, y = 30, w = 192, h = 170;
    if (!holo(x, y, w, h, ease((t - 60) / 20), t)) return;
    D.text('MISSION REPORT', 160, y + 8, CYAN, { a: 'c', sh: false });
    D.rect(x + 8, y + 18, w - 16, 1, CYAN);
    D.text('STAGE ' + (S.stage + 1) + ' CLEAR!', 160, y + 24, GOLD, { a: 'c', sh: false });
    const n = Math.min(S.saved, Math.max(0, (t - 100) >> 3));
    D.text('CREW SAVED ' + S.saved, x + 10, y + 42, CREAM, { sh: false }); D.text(String(b.crew), x + w - 10, y + 42, CREAM, { a: 'r', sh: false });
    for (let i = 0; i < Math.min(n, 8); i++) spr('c.salute0', x + 22 + i * 20, y + 90, true);
    D.text('SLAMS ' + (S.slams || 0) + '  FLIPS ' + (S.flips || 0), x + 10, y + 96, '#a8d8f0', { sh: false });
    D.text('TIME ' + S.time, x + 10, y + 108, CREAM, { sh: false }); D.text(String(b.time), x + w - 10, y + 108, CREAM, { a: 'r', sh: false });
    D.text('LIVES ' + S.lives, x + 10, y + 120, CREAM, { sh: false }); D.text(String(b.life), x + w - 10, y + 120, CREAM, { a: 'r', sh: false });
    D.rect(x + 8, y + 132, w - 16, 1, CYAN);
    D.text('TOTAL', x + 10, y + 138, CREAM, { sh: false }); D.text(String(S.bonusPaid), x + w - 10, y + 138, GOLD, { a: 'r', sh: false });
    if (t > 210) stamp('STATION SECURED', 160, y + 158, t - 210, ORANGE, 1);
    if (t === 210 && !BB.ahead) Chip.sfx('stamp');
  },

  /* ---------------- CONTINUE? : the safety line ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60));
    earth(t);
    // the station's airlock on the left, a goon in it sawing at the line
    D.rect(0, 70, 60, 110, '#3a4458'); D.rect(0, 70, 60, 4, '#7a8498'); D.rect(0, 176, 60, 4, '#7a8498'); D.rect(56, 70, 4, 110, '#222838');
    D.rect(10, 84, 40, 80, '#141a28');
    const saw = (t >> 2) & 1;
    spr('g.aim0', 36 + saw, 160, false);
    // the line: from the airlock to Naira drifting out right; it thins with every second
    const nx = 200 + Math.sin(t / 40) * 14, ny = 116 + Math.cos(t / 53) * 10, strands = n + 1;
    const g = D.g; g.save(); g.strokeStyle = '#d8d0b8'; g.lineWidth = Math.max(0.6, strands / 3);
    g.beginPath(); g.moveTo(52, 132); g.quadraticCurveTo(120, 150 + Math.sin(t / 30) * 8, nx, ny); g.stroke(); g.restore();
    if (saw && (t & 4)) spr('x.spark' + ((t >> 3) & 1), 54, 132);
    // Naira, limp, slowly turning (slower as the line frays)
    const a = t * (0.006 + n * 0.002);
    g.save(); g.translate(nx, ny); g.rotate(a); spr('n.die2', 0, 14); g.restore();
    D.text('CONTINUE?', 160, 22, GOLD, { a: 'c', s: 2 });
    D.text(String(n), 160, 48, n <= 3 ? RED : CREAM, { a: 'c', s: 4 });
    D.text((S.cs === 0 && (t & 16) ? '> ' : '  ') + 'YES', 130, 198, S.cs === 0 ? GOLD : '#c8c4d8', { a: 'c' });
    D.text((S.cs === 1 && (t & 16) ? '> ' : '  ') + 'NO', 200, 198, S.cs === 1 ? GOLD : '#c8c4d8', { a: 'c' });
    D.text('CREDIT ' + S.cont, 312, 228, CREAM, { a: 'r' });
    if ((t % 20) === 0 && !BB.ahead) Chip.sfx('saw');
  },

  /* ---------------- GAME OVER: cut loose ---------------- */
  drawOver() {
    const S = this.S, t = S.t;
    earth(t);
    D.rect(0, 70, 60, 110, '#3a4458'); D.rect(0, 70, 60, 4, '#7a8498'); D.rect(0, 176, 60, 4, '#7a8498'); D.rect(56, 70, 4, 110, '#222838');
    D.rect(10, 84, 40, 80, '#141a28');
    // the goon waves bye-bye
    spr(t > 30 ? 'g.throw' + ((t >> 4) & 1) : 'g.aim0', 36, 160, false);
    if (t > 40 && t < 140 && (t & 16)) D.text('BYE-BYE!', 40, 66, '#ffd0a0', { a: 'c' });
    const g = D.g;
    if (t < 16) { g.save(); g.strokeStyle = '#d8d0b8'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(52, 132); g.lineTo(200, 116); g.stroke(); g.restore(); }
    else { // the cut ends whip away
      g.save(); g.strokeStyle = '#d8d0b8'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(52, 132); g.lineTo(60 + Math.cos(t / 4) * 10, 150 + (t - 16) * 0.3); g.stroke(); g.restore();
    }
    if (t === 16 && !BB.ahead) Chip.sfx('snap');
    // Naira tumbles off toward the Earth, smaller and smaller, then a shooting star
    const k = Math.min(1, t / 180), x = 200 + k * 60, y = 116 + k * k * 90, sc = 1 - k * 0.85;
    if (k < 1) { g.save(); g.translate(x, y); g.rotate(t * 0.05); g.scale(sc, sc); spr('n.die2', 0, 14); g.restore(); }
    else {
      const s = t - 180, sx = 260 + s * 1.6, sy = 206 + s * 0.4;
      if (s < 60) { g.save(); g.globalAlpha = 1 - s / 60; D.rect(sx, sy, 2, 2, '#ffffff'); for (let i = 1; i < 10; i++) { g.globalAlpha = (1 - s / 60) * (1 - i / 10); D.rect(sx - i * 3, sy - i * 0.75, 2, 1, '#ffe0a0'); } g.restore(); }
      if (s === 2 && !BB.ahead) Chip.sfx('pip');
    }
    if (t > 60) stamp('GAME OVER', 160, 70, t - 60, RED, 3);
    if (t === 60 && !BB.ahead) Chip.sfx('stamp');
  },

  /* ---------------- THE END (stage 1 for now: TO BE CONTINUED) ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t;
    this.corridor(this.L ? this.L.def.lock : 3560);
    // the wreck of THE CLAMP on the deck, smoking; Naira stands on it; the crew salute in a row
    spr('bo.body2', 230, FLOOR - 50);
    for (let i = 0; i < 4; i++) spr('x.smoke' + ((t >> 4) + i) % 4, 200 + i * 18, FLOOR - 100 - ((t + i * 20) % 60), false, { a: 0.8 });
    naira(232, FLOOR - 112, 'idle0', 'n.up.pistol.u.0', true, 1);
    const crew = Math.max(3, Math.min(6, S.saved || 3));
    for (let i = 0; i < crew; i++) spr(t > 60 + i * 10 ? 'c.salute0' : 'c.cheer' + ((t >> 3) & 1), 26 + i * 22, FLOOR, false);
    dim(0.12);
    D.text('THE END', 160, 30, GOLD, { a: 'c', s: 3 });
    if (t > 90) D.text('...TO BE CONTINUED', 160, 62, CREAM, { a: 'c' });
    if (t > 120) D.text('NEXT: DOWN THE SHAFT', 160, 76, CYAN, { a: 'c' });
    if (t > 150) D.text('SCORE ' + D.num(S.score, 7), 160, 96, CREAM, { a: 'c' });
  },
});
})();
