/* BORROWED TIME — the screens around the play: title, cast, best 10, name entry, and the stage card, STAGE CLEAR,
   CONTINUE?, GAME OVER and THE END as little noir scenes (spec §Screens, bitbox-spec 幕間: the story told in pictures).
   - stage card: the old squad photo drops onto the screen; a red pencil rings CROW's face — TARGET. Below, Rook
     stands in the rain winding the key in his chest: tick, tick, tick… the heart catches. ASH AVENUE.
   - STAGE CLEAR: the same photo; the pencil crosses CROW out. The seconds he has left are counted into the score.
   - CONTINUE?: Rook down on one knee in the rain; every second a raven lands closer and the heart glows dimmer.
   - GAME OVER: the pocket watch close up — the hand creeps to twelve and stops, the glass cracks: TIME'S UP.
     The ravens lift off.
   - THE END: the photo with one face crossed out, four left — Rook walks off into the rain. …TO BE CONTINUED. */
(function () {
'use strict';
const G = window.BorrowedGame; if (!G) return;
const { D, IN } = BB;
const SW = 320, SH = 240, GROUND = 200;
const spr = (...a) => G._spr(...a), sprRot = (...a) => G._sprRot(...a);
const META = window.BorrowedArt.meta;
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const back = t => { t = Math.max(0, Math.min(1, t)); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const CREAM = '#fff2c8', RED = '#ff5a4a', CYAN = '#5af0ff', BRASS = '#e8c860', DUSK = '#c8b8d8';

function dim(a, c) { const g = D.g; g.fillStyle = c || ('rgba(12,4,18,' + a + ')'); g.fillRect(0, 0, SW, SH); }
function stamp(text, x, y, t, col, s) {   // a rubber stamp that slams down: big, then settles
  if (t < 0) return;
  s = s || 2;
  const k = Math.min(1, t / 8), sc = 1 + (1 - k) * 1.5;
  const g = D.g; g.save(); g.translate(x, y); g.rotate(-0.14); g.scale(sc, sc);
  const w = D.tw(text, s) + 12, h = 8 * s + 10;
  g.globalAlpha = k;
  D.frame(-w / 2, -h / 2, w, h, col); D.frame(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, col);
  D.text(text, 0, -4 * s, col, { a: 'c', s, sh: false });
  g.restore();
}
// a hand-drawn pencil ring: k 0→1 draws it round, wobbling a little
function ring(x, y, rx, ry, k, col) {
  const g = D.g; if (k <= 0) return;
  g.strokeStyle = col || '#d8202a'; g.lineWidth = 2; g.beginPath();
  const n = Math.floor(40 * Math.min(1.15, k));
  for (let i = 0; i <= n; i++) { const a = -2.2 + i / 40 * Math.PI * 2.15, w = 1 + Math.sin(i * 1.7) * 0.06; const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
}
function cross(x, y, r, k, col) {
  const g = D.g; if (k <= 0) return;
  g.strokeStyle = col || '#d8202a'; g.lineWidth = 2; g.beginPath();
  const a = Math.min(1, k * 2), b = Math.max(0, Math.min(1, k * 2 - 1));
  g.moveTo(x - r, y - r); g.lineTo(x - r + 2 * r * a, y - r + 2 * r * a);
  if (b > 0) { g.moveTo(x + r, y - r); g.lineTo(x + r - 2 * r * b, y - r + 2 * r * b); }
  g.stroke();
}
// the photo, with its rings and crosses
function photo(x, y, rot, marks) {
  const g = D.g; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(rot || 0);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-64, -38, 134, 86);
  spr('ui.photo', 0, 0);
  if (marks) marks(META['ui.photo']);
  g.restore();
}
// Rook standing, any upper frame (for the screens)
function rook(x, y, lk, uk, flip, t) {
  const hip = META['r.lo.' + lk].hip, um = META[uk] || {}, d = flip ? -1 : 1, kn = um.kn || [3, -11];
  spr('r.sc.a' + ((t >> 2) % 6), x + (hip[0] + kn[0]) * d, y + hip[1] + kn[1], flip);
  spr('r.fa.0.0', x + (hip[0] + (um.sh || [0, -11])[0]) * d, y + hip[1] + (um.sh || [0, -11])[1], flip);
  spr('r.lo.' + lk, x, y, flip); spr(uk, x + hip[0] * d, y + hip[1], flip);
}

Object.assign(G, {
  logo(cx, y) { spr('ui.logo', cx, y); },
  // the timed sounds of the scenes (called from step, never from draw)
  cue() {
    const S = this.S, t = S.t;
    if (S.mode === 'intro') { if (t === 20 || t === 52 || t === 84 || t === 116) Chip.sfx('wind'); if (t === 150) Chip.sfx('beat'); if (t === 96) Chip.sfx('stamp'); }
    if (S.mode === 'clear' && t === 60) Chip.sfx('stamp');
    if (S.mode === 'gameover' && !S.fin) { if (t > 20 && t < 140 && t % 30 === 0) Chip.sfx('tick'); if (t === 150) Chip.sfx('glass'); if (t === 190) Chip.sfx('stamp'); if (t === 230) Chip.sfx('raven'); }
    if (S.mode === 'gameover' && S.fin && t === 120) Chip.sfx('stamp');
  },

  /* ---------------- title / cast / best 10 ---------------- */
  drawAttract() {
    const S = this.S, t = S.t, g = D.g;
    if (S.mode === 'title') {
      const cam = 300 + t * 0.4;
      this.drawBack(cam, t); this.drawNear(cam); this.drawNeon(cam, t); this.drawLampGlow(cam);
      dim(0.35);
      // Rook in the foreground, the scarf in the wind, the heart beating
      rook(92, GROUND, 'idle' + ((t >> 3) % 6), 'r.up.f.s.0', false, t);
      if ((t % 50) < 6) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(90,240,255,0.6)'; g.fillRect(96, GROUND - 26, 3, 3); g.globalCompositeOperation = 'source-over'; }
      this.drawRain(t);
      if (t % 420 < 3 || (t % 420 > 6 && t % 420 < 8)) dim(0, 'rgba(230,220,255,0.35)');   // lightning
      this.logo(176, 58 + Math.round(Math.sin(t / 40) * 1));
      D.text('HIS HEART RUNS ON SECONDS', 176, 116, DUSK, { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text('PUSH START', 176, 150, BRASS, { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 228, '#a898b8', { a: 'c' });
      return;
    }
    if (S.mode === 'cast') {
      this.drawBack(1200, t); dim(0.65); this.drawRain(t);
      D.text('- THE CAST -', 160, 10, BRASS, { a: 'c' });
      const rows = [
        [() => rook(36, 62, 'idle' + ((t >> 3) % 6), 'r.up.f.s.0', false, t), 'ROOK', 'DEAD MAN - 60 SECONDS AT A TIME', CYAN],
        [() => spr('e.grunt.idle' + ((t >> 3) % 6), 36, 98), 'MURDER GUNMAN', 'DRUM-FED TOMMY GUN', '#c8c4d8'],
        [() => spr('e.brute.aim' + ((t >> 4) & 1), 36, 134), 'BRUTE', 'SAWED-OFF - DROPS A WATCH', '#ffb03a'],
        [() => spr('e.jack.run' + ((t >> 2) % 6), 36, 170), 'JACKDAW', 'KNIFE - LEAPS AT YOU', '#ff8a9a'],
        [() => spr('b.crow.lean0', 46, 214), 'CROW', 'TRAITOR NO.1 - BLACK WING', RED],
      ];
      rows.forEach(([d, n, s, c], i) => { if (t < 20 + i * 24) return; d(); D.text(n, 76, 40 + i * 36, c); D.text(s, 76, 52 + i * 36, CREAM); });
      return;
    }
    // best 10
    this.drawBack(800, t); dim(0.7); this.drawRain(t);
    const gm = S.board || 'normal', sc = this.scores(gm);
    D.text('BEST 10', 160, 12, BRASS, { a: 'c', s: 2 }); D.text(gm.toUpperCase(), 160, 32, CYAN, { a: 'c' });
    sc.forEach((r, i) => {
      const y = 50 + i * 17, hl = S.hl === r.n + r.s && (t >> 3) & 1;
      D.text(String(i + 1).padStart(2, ' '), 84, y, i < 3 ? BRASS : DUSK); D.text(r.n, 116, y, hl ? RED : CREAM); D.text(D.num(r.s, 7), 240, y, hl ? RED : CREAM, { a: 'r' });
    });
  },
  drawEntry() {
    const S = this.S;
    this.drawBack(600, S.t); dim(0.72); this.drawRain(S.t);
    D.text('NAME ENTRY', 160, 40, BRASS, { a: 'c', s: 2 });
    D.text('SCORE ' + D.num(S.score, 7), 160, 78, CREAM, { a: 'c' });
    S.name.forEach((ch, i) => { const x = 124 + i * 36, on = S.ni === i; D.rect(x - 12, 104, 24, 30, on ? '#3a1822' : '#1a0c14'); D.frame(x - 12, 104, 24, 30, on && (S.t >> 3) % 2 ? BRASS : '#8a7a9a'); D.text(ch, x, 112, on ? BRASS : CREAM, { a: 'c', s: 2 }); });
    D.text('↑↓ LETTER  A NEXT  B BACK', 160, 160, DUSK, { a: 'c' });
  },

  /* ---------------- the stage card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t;
    if (t > 200) { dim(Math.max(0, 0.5 - (t - 200) / 40 * 0.5)); }
    else dim(0.5);
    const y = -60 + back((t - 4) / 26) * 130;
    if (t < 230) photo(160, y, -0.05 + Math.sin(t / 30) * 0.01, f => {
      ring(f.crow[0], f.crow[1] + 6, 11, 13, (t - 40) / 40);
      for (let i = 0; i < 6; i++) if (i !== 2) { const p = f.faces[i]; if (i === 0) continue; D.text('?', p[0], p[1] - 2, '#d8202a', { sh: false }); }
    });
    if (t >= 96 && t < 230) stamp('TARGET', 206, y + 30, t - 96, '#d8202a', 1);
    if (t > 110 && t < 230) {
      const n = Math.floor((t - 110) / 3);
      D.text('STAGE 1'.slice(0, n), 160, 128, BRASS, { a: 'c', s: 1 });
      D.text('ASH AVENUE'.slice(0, Math.max(0, n - 8)), 160, 140, CREAM, { a: 'c', s: 2 });
    }
    if (t > 150 && t < 200 && (t >> 3) & 1) D.text('TICK... TOCK...', 160, 166, CYAN, { a: 'c' });
  },

  /* ---------------- STAGE CLEAR ---------------- */
  drawClear() {
    const S = this.S, t = S.t, b = S.bonus;
    dim(Math.min(0.62, t / 60));
    const y = -60 + back((t - 10) / 24) * 118;
    photo(160, y, 0.04, f => { ring(f.crow[0], f.crow[1] + 6, 11, 13, 1); cross(f.crow[0], f.crow[1] + 6, 11, (t - 40) / 24); });
    if (t > 60) stamp('1 DOWN', 216, y + 30, t - 60, '#d8202a', 1);
    if (t < 100) return;
    const rows = [['TIME LEFT', b.time / 100 + ' SEC  x100', b.time], ['GUNMEN', S.kills + '  x50', b.kills], ['NO HIT', b.life ? 'BONUS' : '-', b.life]];
    rows.forEach(([n, d, v], i) => {
      if (t < 110 + i * 20) return;
      const yy = 116 + i * 16;
      D.text(n, 40, yy, BRASS); D.text(d, 190, yy, CREAM, { a: 'r' }); D.text(String(v), 270, yy, CYAN, { a: 'r' });
    });
    if (t > 180) { D.rect(52, 164, 218, 1, '#8a6a3a'); D.text('TOTAL', 52, 170, BRASS); D.text(String(S.bonusPaid), 270, 170, RED, { a: 'r' }); }
    if (t > 300 && (t >> 4) & 1) D.text('4 MORE ON THE LIST', 160, 196, DUSK, { a: 'c' });
  },

  /* ---------------- CONTINUE? ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, g = D.g, n = Math.min(10, Math.floor(t / 60)), left = Math.max(0, 9 - n);
    const cam = Math.round(S.cam);
    this.drawBack(cam, t); this.drawNear(cam);
    dim(0, 'rgba(10,8,30,0.55)');
    // Rook down on one knee, clutching the heart
    const x = 150, hip = META['r.lo.kneel'].hip;
    spr('r.lo.kneel', x, GROUND); spr('r.up.heartd', x + hip[0], GROUND + hip[1]);
    const glow = Math.max(0, 1 - n / 10) * (0.5 + 0.5 * Math.sin(t / (6 + n)));
    if (glow > 0.05) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(90,240,255,' + (0.7 * glow) + ')'; g.fillRect(x + hip[0] + 3, GROUND + hip[1] - 9, 3, 3); g.globalCompositeOperation = 'source-over'; }
    // every second another raven lands nearer
    const spots = [[262, GROUND], [44, GROUND], [230, GROUND], [80, GROUND], [210, GROUND], [104, GROUND], [196, GROUND], [118, GROUND], [182, GROUND], [168, GROUND - 22]];
    for (let i = 0; i < Math.min(10, n + 1); i++) {
      const k = Math.min(1, (t - i * 60) / 24); if (k <= 0) continue;
      const [sx, sy] = spots[i], fx = sx + (1 - k) * (sx > 160 ? 90 : -90), fy = sy - (1 - k) * 90;
      const fr = k < 1 ? 2 + ((t >> 2) & 1) : ((t + i * 17) % 90 < 12 ? 1 : 0);
      spr('ui.raven.' + fr, fx, fy, sx < 160);
    }
    this.drawRain(t);
    D.text('CONTINUE?', 160, 26, CREAM, { a: 'c', s: 2 });
    D.text(String(left), 160, 52, left <= 3 ? RED : CYAN, { a: 'c', s: 3 });
    const yes = S.cs === 0;
    D.text('YES', 120, 88, yes ? ((t >> 3) & 1 ? BRASS : CREAM) : '#7a6a8a', { a: 'c' }); D.text('NO', 200, 88, !yes ? ((t >> 3) & 1 ? BRASS : CREAM) : '#7a6a8a', { a: 'c' });
    D.text('>', yes ? 104 : 188, 88, BRASS);
    D.text('CREDIT ' + S.cont, 160, 228, DUSK, { a: 'c' });
  },

  /* ---------------- GAME OVER ---------------- */
  drawOver() {
    const S = this.S, t = S.t, g = D.g;
    D.rect(0, 0, SW, SH, '#0c0610');
    this.drawRain(t);
    const cx = 160, cy = 118 + Math.round(back(t / 30) * 0) ;
    spr('ui.watch', cx, cy);
    // the hand creeps to twelve, a tick a half second, and stops
    const steps = Math.min(4, Math.floor(t / 30)), a = -Math.PI / 2 - (4 - steps) * (Math.PI / 30) * 1.0;
    g.strokeStyle = '#1a1010'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38); g.stroke();
    g.strokeStyle = '#c02232'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(-Math.PI / 2 + 0.02) * 26, cy + Math.sin(-Math.PI / 2 + 0.02) * 26); g.stroke();
    D.rect(cx - 2, cy - 2, 4, 4, '#1a1010');
    if (t >= 150) spr('ui.crack', cx, cy);
    if (t >= 190) stamp("TIME'S UP", 160, 196, t - 190, RED, 2);
    // ravens on the bow, then off into the rain
    for (let i = 0; i < 3; i++) {
      const k = Math.max(0, (t - 230 - i * 8) / 50), x = cx - 14 + i * 14 + k * (i - 1) * 120, y = cy - 62 - k * 110;
      spr('ui.raven.' + (k > 0 ? 2 + ((t >> 2) & 1) : ((t + i * 13) % 70 < 8 ? 1 : 0)), x, y, i === 0);
    }
    if (t > 260) D.text('GAME OVER', 160, 18, CREAM, { a: 'c', s: 2 });
  },

  /* ---------------- THE END ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t;
    const cam = STAGE_ARENA();
    this.drawBack(cam, t); this.drawNear(cam);
    dim(0.45);
    // Rook walks off into the rain, toward the moon
    const wx = 140 + t * 0.5, run = 'run' + (Math.floor(t / 5) % 12), hip = META['r.lo.' + run].hip;
    if (wx < 360) { spr('r.sc.r' + ((t >> 2) % 6), wx + hip[0] + 3, GROUND + hip[1] - 11); spr('r.lo.' + run, wx, GROUND); spr('r.up.f.r.0', wx + hip[0], GROUND + hip[1]); }
    this.drawRain(t);
    photo(108, -60 + back((t - 20) / 30) * 120, -0.06, f => {
      ring(f.crow[0], f.crow[1] + 6, 11, 13, 1); cross(f.crow[0], f.crow[1] + 6, 11, 1);
      for (let i = 1; i < 6; i++) if (i !== 2) ring(f.faces[i][0], f.faces[i][1] + 2, 7, 9, (t - 60 - i * 12) / 20);
    });
    if (t >= 120) stamp('4 TO GO', 196, 92, t - 120, '#d8202a', 1);
    if (t > 170) D.text('...TO BE CONTINUED', 160, 150, CREAM, { a: 'c', s: 1 });
    if (t > 220) D.text('SCORE ' + D.num(S.score, 7), 160, 170, BRASS, { a: 'c' });
    if (t > 260 && (t >> 4) & 1) D.text('THANK YOU FOR PLAYING', 160, 214, DUSK, { a: 'c' });
  },
});
const STAGE_ARENA = () => window.BorrowedStage.arena;
// hook the cues into step
const step0 = G.step;
G.step = function () { step0.call(this); if (this.cue && this.S) this.cue(); };
})();
