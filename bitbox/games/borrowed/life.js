/* BORROWED TIME — the street's small life (spec §Stage "the street never stands still", style doc §6.5).
   Things with a memory live in S (run-ahead safe): ravens on the lamps and the El that take off when Rook comes near
   or the shooting starts, a cat that bolts from its dumpster, the pawnbroker's brass balls that swing (and swing hard
   when shot), windows that go dark when bullets fly near them and glass that breaks when Rook shoots upward.
   Everything else is a pure function of S.t: steam from the manholes, rain dripping off the awnings, rings in the
   puddles, people passing behind lit windows, flickering TVs, lights going on and off, a newspaper on the wind,
   lightning far off. Drawn in two passes: drawLifeBack (on the wall and the street, behind the actors) and
   drawLifeFront (birds and the cat, over the props). */
(function () {
'use strict';
const G = window.BorrowedGame; if (!G) return;
const { D } = BB;
const SW = 320, GROUND = 200;
const spr = (...a) => G._spr(...a);
const RIG = window.BorrowedArt.meta.st1;
const WIN_W = 20, WIN_H = 28;
const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; };

const step0 = G.step, load0 = G.loadStage;

Object.assign(G, {
  initLife() {
    const S = this.S;
    // two or three ravens on every perch, each with its own peck rhythm
    S.rv = [];
    RIG.perch.forEach(([x, y], i) => { const n = 1 + (hash(i * 7 + 3) % 3); for (let k = 0; k < n; k++) S.rv.push({ x: x - 6 + k * 7 + (hash(i + k) % 3), y, st: 0, t: 0, ph: hash(i * 13 + k) % 90, vx: 0, vy: 0, d: k & 1 ? 1 : -1 }); });
    S.cats = [{ x: 1104, y: GROUND - 30, st: 0, t: 0, d: -1 }, { x: 330, y: GROUND, st: 0, t: 0, d: 1 }];
    S.pawn = RIG.pawn.map(() => ({ a: 0, v: 0 }));
    S.wo = {}; S.wb = {}; S.noise = 0; S.noiseX = 0;
  },
  loadStage(fresh) { load0.call(this, fresh); if (fresh || !this.S.rv) this.initLife(); },
  // a gunshot (or a bang) somewhere: birds and cats take fright, people turn their lights off
  makeNoise(x, loud) {
    const S = this.S; if (!S.rv) return;
    S.noise = Math.max(S.noise, loud ? 40 : 20); S.noiseX = x;
    if (S.tut) return;
    RIG.lit.forEach((w, i) => { if (Math.abs(w[0] - x) < 110 && !(S.wo[i] > S.t) && this.R() < (loud ? 0.25 : 0.05)) S.wo[i] = S.t + 200 + Math.floor(this.R() * 200); });
  },
  stepLife() {
    const S = this.S, P = S.P; if (!S.rv) return;
    if (S.noise > 0) S.noise--;
    let cawed = false;
    for (const r of S.rv) {
      r.t++;
      if (r.st === 0) {
        const near = Math.abs(P.x - r.x) < 46 && Math.abs(P.y - 30 - r.y) < 90, scared = S.noise > 0 && Math.abs(S.noiseX - r.x) < 150;
        if (near || scared) { r.st = 1; r.t = 0; r.d = r.x < P.x ? -1 : 1; r.vx = r.d * (0.8 + this.R() * 0.9); r.vy = -1.2 - this.R(); if (!cawed && r.x > S.cam - 20 && r.x < S.cam + SW + 20) { Chip.sfx('raven'); cawed = true; } }
      } else { r.x += r.vx; r.y += r.vy; r.vx += r.d * 0.03; r.vy -= 0.035; if (r.y < -20) r.gone = 1; }
    }
    if (S.rv.some(r => r.gone)) S.rv = S.rv.filter(r => !r.gone);
    for (const c of S.cats) {
      c.t++;
      if (c.st === 0) { if ((Math.abs(P.x - c.x) < 54) || (S.noise > 0 && Math.abs(S.noiseX - c.x) < 130)) { c.st = 1; c.t = 0; c.d = c.x < P.x ? -1 : 1; c.vy = c.y < GROUND ? -1.6 : 0; } }
      else if (!c.gone) { c.x += c.d * 2.6; if (c.y < GROUND || c.vy < 0) { c.vy += 0.25; c.y = Math.min(GROUND, c.y + c.vy); } if (c.x < S.cam - 40 || c.x > S.cam + SW + 40) c.gone = 1; }
    }
    // the brass balls: a pendulum pushed by gusts
    S.pawn.forEach((p, i) => { const gust = Math.sin(S.t / 47 + i) * Math.sin(S.t / 13) * 0.012; p.v += -0.018 * p.a - 0.02 * p.v + gust; p.a += p.v; p.a = Math.max(-16, Math.min(16, p.a)); });
  },
  // Rook's bullet against the wall's glass and the hanging sign (the bullet goes on through glass, the sign stops it)
  lifeShot(s) {
    const S = this.S; if (!S.wb) return false;
    for (let i = 0; i < RIG.pawn.length; i++) {
      const [px, py] = RIG.pawn[i], p = S.pawn[i], bx = px - p.a * 0.4;
      if (Math.abs(s.x - bx) < 8 && s.y > py + 6 && s.y < py + 28) { p.v += (s.vx > 0 ? 1 : -1) * 1.1; Chip.sfx('clang'); this.fxAdd('f.spark.' + (S.t % 2), s.x, s.y, 0, 0, 6); return true; }
    }
    if (s.y > GROUND - 76) return false;          // only shots going up reach the windows
    const tryWin = (w, key) => {
      if (S.wb[key] || s.x < w[0] || s.x > w[0] + WIN_W || s.y < w[1] || s.y > w[1] + WIN_H) return;
      S.wb[key] = 1; Chip.sfx('glass'); this.burst(s.x, s.y + 4, 'glass', 7, { dir: Math.sign(s.vx) || (this.R() < 0.5 ? -1 : 1), sy: 0.5, w: 14 }); this.makeNoise(s.x, 1);
    };
    RIG.lit.forEach((w, i) => tryWin(w, 'l' + i)); RIG.win.forEach((w, i) => tryWin(w, 'w' + i));
    return false;
  },

  /* ---------------- drawing ---------------- */
  drawLifeBack(cam, t) {
    const S = this.S, g = D.g;
    // windows: TVs flicker, people pass, lights go off and on, broken glass
    RIG.lit.forEach((w, i) => {
      const [wx, wy, kd] = w, x = wx - cam; if (x < -WIN_W || x > SW) return;
      const h = hash(i * 31 + 7);
      const off = (S.wo && S.wo[i] > t) || (h % 5 === 2 && ((t + h) % 1100) > 800);
      if (S.wb && S.wb['l' + i]) { this.drawBroken(x, wy, i); return; }
      if (off) { g.fillStyle = 'rgba(14,8,20,0.86)'; g.fillRect(x, wy, WIN_W, WIN_H); return; }
      if (kd === 'tv') {
        const k = Math.floor((t + h) / (6 + h % 9)) % 5;
        g.fillStyle = ['rgba(140,200,255,0.30)', 'rgba(90,140,220,0.18)', 'rgba(200,230,255,0.38)', 'rgba(120,160,255,0.12)', 'rgba(160,255,220,0.24)'][k];
        g.fillRect(x, wy, WIN_W, WIN_H);
      } else if (kd === 'lit') {
        const per = 520 + h % 400, k = (t + h) % per;
        if (k < 150) {   // someone crosses the room
          const dir = h & 1 ? 1 : -1, px = dir > 0 ? -10 + k * 0.25 : WIN_W + 10 - k * 0.25;
          g.save(); g.beginPath(); g.rect(x, wy, WIN_W, WIN_H); g.clip();
          spr('a.sil.' + (h & 2 ? 'man' : 'woman'), x + px, wy + WIN_H + 1 + ((k >> 3) & 1), dir > 0);
          g.restore();
        }
      }
    });
    if (S.wb) RIG.win.forEach((w, i) => { if (S.wb['w' + i]) this.drawBroken(w[0] - cam, w[1], i + 50); });
    // the pawnbroker's balls
    RIG.pawn.forEach(([px, py], i) => { const a = S.pawn ? S.pawn[i].a : 0, f = Math.max(0, Math.min(6, Math.round((a + 16) / 32 * 6))); if (px - cam > -30 && px - cam < SW + 30) spr('a.pawn.' + f, px - cam, py); });
    // steam out of the manholes: puffs swell, rise and thin out, pushed along by the wind
    for (const [hx, hy] of RIG.hole) {
      if (hx - cam < -40 || hx - cam > SW + 40) continue;
      for (let i = 0; i < 8; i++) {
        const age = (t + i * 21 + hx) % 168, x = hx - cam + Math.sin(age / 15 + i) * 3 + age * 0.14 - 4, y = hy - 2 - age * 0.5;
        spr('a.steam.' + Math.min(3, Math.floor(age / 40)), x, y, false, { a: Math.max(0, 1 - age / 168) });
      }
    }
    // rain dripping off the awnings, a splash on the pavement
    g.fillStyle = 'rgba(200,210,250,0.75)';
    for (const [a0, a1, ay] of RIG.awn) {
      if (a1 - cam < 0 || a0 - cam > SW) continue;
      for (let x = a0 + 3, j = 0; x < a1; x += 7, j++) {
        const per = 34 + (hash(x) % 5) * 6, k = (t + hash(x * 3)) % per, sx = x - cam;
        const fall = k * k * 0.06, y = ay + fall;
        if (y < GROUND + 5) g.fillRect(sx, Math.round(y), 1, 2);
        else if (y < GROUND + 14) { const s = Math.min(2, Math.floor((y - GROUND - 5) / 3)); g.fillRect(sx - 1 - s, GROUND + 5 - s, 1, 1); g.fillRect(sx + 1 + s, GROUND + 5 - s, 1, 1); }
      }
    }
    // rings in the puddles
    g.fillStyle = 'rgba(230,214,250,0.8)';
    for (const [px, py, rx] of RIG.pud) {
      if (px - cam < -20 || px - cam > SW + 20) continue;
      for (let i = 0; i < 2; i++) {
        const per = 40 + (hash(px + i) % 20), k = (t + hash(px * 7 + i)) % per, r = k / per;
        if (r > 0.8) continue;
        const cx = px - cam + ((hash(px + i * 5) % 9) - 4) * (rx / 10), R = 1 + r * rx * 0.5, ry = Math.max(0.6, R * 0.22);
        for (let q = 0; q < 12; q++) { const a = q / 12 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(py + Math.sin(a) * ry), 1, 1); }
      }
    }
  },
  drawBroken(x, y, seed) {
    const g = D.g;
    g.fillStyle = '#0a060c'; g.fillRect(x, y, WIN_W, WIN_H);
    g.fillStyle = '#5a6a8a';
    // jagged shards left in the frame
    const h = hash(seed);
    for (let k = 0; k < 6; k++) { const sx = x + (k < 3 ? 0 : WIN_W - 3), sy = y + (k % 3) * 9 + (h >> k & 3); g.fillRect(sx, sy, 3, 2 + (h >> (k + 2) & 3)); }
    g.fillStyle = '#9ab0d0'; g.fillRect(x + 1, y + 2, 1, 3); g.fillRect(x + WIN_W - 2, y + 12, 1, 2);
  },
  drawLifeFront(cam, t) {
    const S = this.S; if (!S.rv) return;
    for (const r of S.rv) {
      const x = r.x - cam; if (x < -16 || x > SW + 16) continue;
      if (r.st === 0) spr('ui.raven.' + (((t + r.ph) % 90) > 76 ? 1 : 0), x, r.y, r.d > 0);
      else spr('ui.raven.' + (2 + ((r.t >> 2) & 1)), x, r.y, r.d > 0);
    }
    for (const c of S.cats) {
      if (c.gone) continue; const x = c.x - cam; if (x < -20 || x > SW + 20) continue;
      if (c.st === 0) spr('a.cat.' + (Math.floor((t + c.x) / 10) % 6), x, c.y, c.d > 0);
      else spr('a.catr.' + ((c.t >> 2) % 4), x, c.y, c.d > 0);
    }
    // a newspaper on the wind, tumbling along the gutter now and then
    const k = (t + 300) % 820;
    if (k < 260 && !S.B) { const x = SW + 20 - k * 1.5, y = GROUND + 12 - Math.abs(Math.sin(k / 11)) * 12; spr('f.deb.paper.' + ((k >> 2) % 4), x, y); }
  },
  // lightning far off: the sky flashes white twice, a long way behind everything
  drawLightning(t) {
    const k = (t + 900) % 1500;
    if (k < 3 || (k > 6 && k < 9)) { const g = D.g; g.fillStyle = 'rgba(220,210,255,' + (k < 3 ? 0.35 : 0.2) + ')'; g.fillRect(0, 0, SW, 150); }
    if (k === 40 && this.S.mode === 'play') Chip.sfx('thunder');
  },
  step() {
    step0.call(this);
    const S = this.S;
    if (S && (S.mode === 'play' || S.mode === 'dying' || S.mode === 'clear' || S.mode === 'intro')) this.stepLife();
  },
});
})();
