/* =====================================================================
   カーリングリバーシ — the board view (canvas). Used by the game (app.js) and the rules tour's mini boards.
   The board picture (img/bd-*.webp, tools/gen_art.py) is the 8 × 8 slab on water: field = [M, 1 − M] of the picture, a cell
   = U of it; a disc over the edge drops into the water. Discs are the stone pictures (img/st-<set>-<b|w>.webp, radius 0.44 of the picture).
   Nothing here decides anything: it draws what it is told and plays the animations (each returns a Promise).
   ===================================================================== */
(function () {
'use strict';
const E = window.ICE;
const M = 0.085, U = (1 - 2 * M) / 8, SR = 0.44;
const IMG = {};
function img(src) {
  if (IMG[src]) return IMG[src];
  const im = new Image(); im.decoding = 'async';
  const p = new Promise(res => { im.onload = () => res(im); im.onerror = () => res(null); });
  im.src = src; IMG[src] = { im, p };
  return IMG[src];
}
const BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '';
const now = () => performance.now();
const ease = t => 1 - (1 - t) * (1 - t);
const easeIO = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

class IceView {
  constructor(canvas, o) {
    this.o = o || {};
    this.cv = canvas; this.cx = canvas.getContext('2d');
    this.b = E.start();
    this.flip = new Map();       // cell → { t0, dur, from (colour shown before) }
    this.pop = new Map();        // cell → { t0, dur } (a disc settling in)
    this.moving = null;          // { x, y, p, a (rotation), alpha, scale }
    this.scene = null;           // during a flick: every disc from the simulation { pos: [[x, y, on]…], col, vel, rot }
    this.falls = [];             // discs going into the water { x, y, c, vx, vy, t0 }
    this.ghost = null;           // the disc waiting at the rim: { s, t, p }
    this.aim = null;             // { s, t, a, p, lim, guide, hint }
    this.targets = null;         // cells where the side to move may flip something
    this.last = -1;
    this.trail = null;           // { pts: [[x, y]…], t0 }
    this.marks = [];             // { x, y, kind: 'x' | 'ok', t0 }
    this.rimGlow = 0;            // 0..1: the rim lights up where a throw can start
    this.rimHover = null;        // { s, t } while the mouse is over the rim
    this.dim = 0;                // dims the field (tour pictures)
    this.hl = null;              // cells to ring (tour)
    this.rules = null;           // the optional rules of the board shown: { house, wall } (engine.js) — the house rings, the wall and its corner holes
    this.pulse = [];             // a ring round a disc that sets off a chain { q, t0, dur, c }
    this.raf = 0; this.busy = 0;
    this.setDesign(this.o.bd || 'rink', this.o.st || 'classic');
  }
  setDesign(bd, st) {
    this.bd = bd; this.st = st;
    const a = img(BASE + 'img/bd-' + bd + '.webp?v=2'), b1 = img(BASE + 'img/st-' + st + '-b.webp?v=1'), b2 = img(BASE + 'img/st-' + st + '-w.webp?v=1');
    this.I = { bd: a, s1: b1, s2: b2 };
    return Promise.all([a.p, b1.p, b2.p]).then(() => this.draw());
  }
  // css size of the square canvas
  resize(css) {
    const dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.max(80, Math.round(css * dpr));
    this.css = css;
    this.cv.style.width = css + 'px'; this.cv.style.height = css + 'px';
    if (this.cv.width !== px) { this.cv.width = px; this.cv.height = px; }
    this.draw();
  }
  get S() { return this.cv.width; }
  X(x) { return (M + U * x) * this.S; }          // cells → canvas px
  get C() { return U * this.S; }                 // one cell in canvas px
  // a pointer event → field coordinates in cells (may be outside 0..8)
  toField(e) {
    const r = this.cv.getBoundingClientRect(), k = this.S / r.width;
    const px = (e.clientX - r.left) * k, py = (e.clientY - r.top) * k;
    return [(px / this.S - M) / U, (py / this.S - M) / U];
  }
  // how far out of the field a point is (cells), and the side it is on: { s, t, out } or null inside
  rimAt(x, y) {
    const N = E.N, dT = -y, dB = y - N, dL = -x, dR = x - N, out = Math.max(dT, dB, dL, dR);
    if (out <= -0.0) return null;
    const s = out === dT ? 0 : out === dR ? 1 : out === dB ? 2 : 3;
    const t = s === 0 || s === 2 ? x : y;
    const m = this.rules && this.rules.wall ? 1 + E.R : E.R;
    return { s, t: Math.max(m, Math.min(N - m, t)), out };
  }
  set(b) { this.b = b.slice ? b.slice() : b; this.draw(); }
  /* ---------- drawing ---------- */
  draw() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.paint(); }); }
  animating() { return this.flip.size || this.pulse.length || this.pop.size || this.moving || this.scene || this.falls.length || this.marks.length || (this.trail && now() - this.trail.t0 < 2600) || this.rimGlow || this.aim || this.busy; }
  paint() {
    const c = this.cx, S = this.S, C = this.C, t = now();
    if (!S) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, S, S);
    const bd = this.I.bd.im;
    if (bd.complete && bd.naturalWidth) c.drawImage(bd, 0, 0, S, S);
    else { c.fillStyle = '#cfe0ea'; c.fillRect(0, 0, S, S); }
    if (this.rules && (this.rules.house || this.rules.wall)) this.paintRules();
    // the rim where a throw starts: a soft light along the inside of the boards
    if (this.rimGlow) this.paintRim(t);
    // the trail of the last throw (scratches in the ice, fading)
    if (this.trail) this.paintTrail(t);
    // cells to try
    if (this.targets && this.targets.length) {
      c.save();
      for (const q of this.targets) {
        const x = this.X(E.cellX(q)), y = this.X(E.cellY(q));
        c.beginPath(); c.arc(x, y, C * 0.13, 0, 7);
        c.fillStyle = 'rgba(255,214,92,.88)'; c.fill();
        c.lineWidth = Math.max(1, C * .03); c.strokeStyle = 'rgba(70,40,0,.55)'; c.stroke();
      }
      c.restore();
    }
    if (this.hl) { c.save(); for (const q of this.hl) { const x = this.X(E.cellX(q)), y = this.X(E.cellY(q)); c.beginPath(); c.arc(x, y, C * .47, 0, 7); c.lineWidth = C * .07; c.strokeStyle = 'rgba(255,204,64,' + (.55 + .35 * Math.sin(t / 220)) + ')'; c.stroke(); } c.restore(); }
    // discs going into the water (under everything on the board)
    if (this.falls.length) this.paintFalls(t);
    // discs
    if (this.scene) {
      const sc = this.scene;
      for (let k = 0; k < sc.pos.length; k++) { const [x, y, on] = sc.pos[k]; if (!on) continue; const v = sc.vel[k]; if (v) this.streak(x, y, v[0], v[1]); this.disc(x, y, sc.col[k], { rot: sc.rot[k], lift: k === sc.pos.length - 1 ? 1 : 0 }); }
    }
    else for (let i = 0; i < 64; i++) {
      const v = this.b[i]; if (!v) continue;
      let sx = 1, col = v, sc = 1;
      const f = this.flip.get(i);
      if (f) {
        const k = Math.min(1, Math.max(0, (t - f.t0) / f.dur));
        if (k >= 1) this.flip.delete(i);
        else { const a = Math.cos(Math.PI * easeIO(k)); sx = Math.abs(a); col = a > 0 ? f.from : v; sc = 1 + .18 * Math.sin(Math.PI * k); }
      }
      const pp = this.pop.get(i);
      if (pp) { const k = Math.min(1, (t - pp.t0) / pp.dur); if (k >= 1) this.pop.delete(i); else sc *= 1 + .08 * Math.sin(Math.PI * k); }
      this.disc(E.cellX(i), E.cellY(i), col, { sx, sc, rot: (i * 2.399) % 6.283 });
    }
    // a disc setting off a chain: a ring spreading out from it
    if (this.pulse.length) {
      this.pulse = this.pulse.filter(u => t - u.t0 < u.dur);
      for (const u of this.pulse) {
        const k = (t - u.t0) / u.dur; if (k < 0) continue;
        const x = this.X(E.cellX(u.q)), y = this.X(E.cellY(u.q));
        c.save(); c.globalAlpha = (1 - k) * .9; c.lineWidth = C * (.09 - .05 * k);
        c.strokeStyle = u.c === 1 ? 'rgba(255,196,80,1)' : 'rgba(120,215,255,1)';
        c.beginPath(); c.arc(x, y, C * (.42 + .4 * ease(k)), 0, 7); c.stroke(); c.restore();
      }
    }
    // last move
    if (this.last >= 0 && this.b[this.last] && !this.flip.size) {
      const x = this.X(E.cellX(this.last)), y = this.X(E.cellY(this.last));
      c.beginPath(); c.arc(x, y, C * .075, 0, 7); c.fillStyle = this.b[this.last] === 1 ? 'rgba(255,90,70,.95)' : 'rgba(225,50,40,.95)'; c.fill();
    }
    // the rim hover (mouse): where a press would put the disc
    if (this.rimHover && !this.ghost && !this.moving) { const [x, y] = E.startOf(this.rimHover, this.rules); this.disc(x, y, this.rimHover.p, { alpha: .45, rot: 0 }); }
    // aim (under the waiting disc)
    if (this.aim) this.paintAim(t);
    if (this.ghost && !this.moving) { const [x, y] = E.startOf(this.ghost, this.rules); this.disc(x, y, this.ghost.p, { rot: 0, lift: 1 }); }
    if (this.moving) {
      const m = this.moving;
      this.streak(m.x, m.y, m.vx || 0, m.vy || 0);
      this.disc(m.x, m.y, m.p, { rot: m.a || 0, alpha: m.alpha == null ? 1 : m.alpha, sc: m.scale || 1, lift: 1 });
    }
    if (this.after) this.after(c);
    // ✓ / ✕ marks
    if (this.marks.length) {
      this.marks = this.marks.filter(m => t - m.t0 < m.dur);
      for (const m of this.marks) {
        const k = (t - m.t0) / m.dur, a = k < .15 ? k / .15 : k > .7 ? (1 - k) / .3 : 1, x = this.X(m.x), y = this.X(m.y), r = C * (.3 + .06 * ease(Math.min(1, k * 3)));
        c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.lineWidth = C * .11;
        if (m.kind === 'x') { c.strokeStyle = 'rgba(40,10,10,.45)'; c.beginPath(); c.moveTo(x - r, y - r + C * .04); c.lineTo(x + r, y + r + C * .04); c.moveTo(x + r, y - r + C * .04); c.lineTo(x - r, y + r + C * .04); c.stroke(); c.strokeStyle = '#ff5a4a'; c.lineWidth = C * .085; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); }
        c.restore();
      }
    }
    if (this.dim) { c.fillStyle = 'rgba(8,16,24,' + this.dim + ')'; c.fillRect(0, 0, S, S); }
    if (this.animating()) this.draw();
  }
  disc(x, y, p, o) {
    o = o || {};
    const c = this.cx, C = this.C, im = (p === 1 ? this.I.s1 : this.I.s2).im, r = E.R * C * (o.sc || 1);
    const px = this.X(x), py = this.X(y);
    c.save();
    if (o.alpha != null && o.alpha < 1) c.globalAlpha = Math.max(0, o.alpha);
    // shadow
    const lift = o.lift ? 1.25 : 1;
    { const sx = px + r * .1 * lift, sy = py + r * .16 * lift, sw = (o.sx == null ? 1 : Math.max(.35, o.sx));
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.18);
      const a = o.lift ? .3 : .34;
      g.addColorStop(0, 'rgba(10,25,40,' + a + ')'); g.addColorStop(.72, 'rgba(10,25,40,' + (a * .8) + ')'); g.addColorStop(1, 'rgba(10,25,40,0)');
      c.save(); c.translate(sx, sy); c.scale(sw, 1); c.beginPath(); c.arc(0, 0, r * 1.18, 0, 7); c.fillStyle = g; c.fill(); c.restore(); }
    c.translate(px, py); c.scale(o.sx == null ? 1 : o.sx, 1); c.rotate(o.rot || 0);
    const d = 2 * r / (2 * SR);
    if (im.complete && im.naturalWidth) c.drawImage(im, -d / 2, -d / 2, d, d);
    else { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = p === 1 ? '#15171b' : '#eceae4'; c.fill(); }
    c.restore();
  }
  // a soft streak behind a fast disc (spray of ice), speed in cells / s
  streak(x, y, vx, vy) {
    const sp = Math.hypot(vx, vy); if (sp < 3) return;
    const c = this.cx, C = this.C, L = Math.min(2.2, sp * .045), ux = vx / sp, uy = vy / sp, x0 = this.X(x), y0 = this.X(y), x1 = this.X(x - ux * L), y1 = this.X(y - uy * L);
    const g = c.createLinearGradient(x0, y0, x1, y1), a = Math.min(.5, sp * .015);
    g.addColorStop(0, 'rgba(120,170,205,' + a + ')'); g.addColorStop(.5, 'rgba(200,228,245,' + a * .6 + ')'); g.addColorStop(1, 'rgba(235,248,255,0)');
    c.save(); c.lineCap = 'round'; c.strokeStyle = g; c.lineWidth = E.R * 1.7 * C; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.fillStyle = 'rgba(255,255,255,' + a * 1.4 + ')';
    for (let j = 1; j <= 6; j++) { const q = j / 7, s = (j % 2 ? 1 : -1) * (E.R * (.75 + .25 * Math.sin(j * 2.1))) * C; c.beginPath(); c.arc(x0 + (x1 - x0) * q - uy * s, y0 + (y1 - y0) * q + ux * s, C * (.035 - q * .02), 0, 7); c.fill(); }
    c.restore();
  }
  // a disc over the edge drops into the water: it drifts on a little, tips and sinks; rings spread on the water
  paintFalls(t) {
    const c = this.cx, C = this.C, DUR = 900;
    this.falls = this.falls.filter(f => t - f.t0 < DUR + 600);
    for (const f of this.falls) {
      const k = Math.min(1, (t - f.t0) / DUR), sp = Math.hypot(f.vx, f.vy) || 1, d = Math.min(.9, sp * .04) * ease(Math.min(1, k * 2.5));
      // drifts on over the water, but stays inside the picture (the water round the slab is ~0.8 cell wide)
      // (with the wall it went into a corner hole: it stays in the hole)
      const hole = this.rules && this.rules.wall, hl = v => v < E.N / 2 ? Math.max(.42, Math.min(.58, v)) : Math.max(E.N - .58, Math.min(E.N - .42, v));
      const lim = v => Math.max(-.42, Math.min(E.N + .42, v)), x = hole ? f.x + (hl(f.x) - f.x) * ease(Math.min(1, k * 2.5)) : lim(f.x + f.vx / sp * d), y = hole ? f.y + (hl(f.y) - f.y) * ease(Math.min(1, k * 2.5)) : lim(f.y + f.vy / sp * d), rs = hole ? .45 : 1;
      // rings
      const kr = (t - f.t0 - 120) / (DUR + 400);
      if (kr > 0 && kr < 1) { c.save(); c.strokeStyle = 'rgba(220,240,255,' + (.55 * (1 - kr)) + ')'; c.lineWidth = C * .04; for (const o of [0, .22]) { const kk = kr - o; if (kk <= 0) continue; c.beginPath(); c.ellipse(this.X(x), this.X(y), C * (.35 + 1.1 * kk) * rs, C * (.3 + .95 * kk) * rs, 0, 0, 7); c.stroke(); } c.restore(); }
      // the splash: drops thrown up ahead of the disc, falling back within half a second
      const ks = (t - f.t0 - 60) / 520;
      if (ks > 0 && ks < 1) {
        c.save(); const ux = f.vx / sp, uy = f.vy / sp, ex = ease(ks);
        for (let j = 0; j < 9; j++) {
          const an = (j - 4) * .32 + Math.sin(j * 7.3 + f.c) * .12, rr = (.35 + .55 * ((j * 37) % 9) / 9) * ex * rs, ca = Math.cos(an), sa = Math.sin(an);
          const dx = ux * ca - uy * sa, dy = uy * ca + ux * sa;
          c.fillStyle = 'rgba(235,248,255,' + (.8 * (1 - ks)) + ')';
          c.beginPath(); c.arc(this.X(x + dx * rr), this.X(y + dy * rr), C * (.05 - .025 * ks) * (1 + (j % 3) * .3), 0, 7); c.fill();
        }
        c.restore();
      }
      if (k < 1) this.disc(x, y, f.c, { alpha: 1 - k, sc: 1 - .45 * ease(k), sx: 1 - .35 * k, rot: f.rot || 0 });
    }
  }
  // the optional rules: the curling house (rings: the middle 4 cells 3 points, the 12 round them 2) and the wall with its
  // four corner holes. Drawn on the board picture, under the discs.
  paintRules() {
    const c = this.cx, C = this.C, ru = this.rules, N = E.N, X = v => this.X(v), mid = X(N / 2);
    c.save();
    if (ru.house) {
      const r2 = 2.14 * C, r1 = 1.1 * C;
      const TAU = Math.PI * 2;
      c.beginPath(); c.arc(mid, mid, r2, 0, TAU); c.moveTo(mid + r1, mid); c.arc(mid, mid, r1, 0, TAU); c.fillStyle = 'rgba(40,110,215,.22)'; c.fill('evenodd');
      c.beginPath(); c.arc(mid, mid, r1, 0, 7); c.fillStyle = 'rgba(225,60,55,.30)'; c.fill();
      c.lineWidth = Math.max(1.5, C * .035);
      c.strokeStyle = 'rgba(30,90,190,.75)'; c.beginPath(); c.arc(mid, mid, r2, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(200,45,45,.8)'; c.beginPath(); c.arc(mid, mid, r1, 0, 7); c.stroke();
      c.beginPath(); c.arc(mid, mid, C * .07, 0, 7); c.fillStyle = 'rgba(200,45,45,.85)'; c.fill();
      // the points of each ring, small, on the diagonal gaps between the cells
      c.font = `700 ${Math.round(C * .2)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const lab = (x, y, s, col) => { c.lineWidth = C * .05; c.strokeStyle = 'rgba(255,255,255,.85)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
      lab(mid, X(N / 2 - .5), '3', 'rgba(170,30,30,.95)'); lab(mid, X(N / 2 - 1.62), '2', 'rgba(20,70,165,.95)'); lab(mid, X(N / 2 - 2.6), '1', 'rgba(40,60,80,.8)');
    }
    if (ru.wall) {
      // the corner holes: open water, a dark edge under the ice
      for (const [hx, hy] of [[0, 0], [N - 1, 0], [0, N - 1], [N - 1, N - 1]]) {
        const x = X(hx + .06), y = X(hy + .06), w = C * .88, rr = C * .2;
        c.beginPath(); c.roundRect(x, y, w, w, rr);
        const g = c.createRadialGradient(x + w * .5, y + w * .55, w * .1, x + w * .5, y + w * .5, w * .75);
        g.addColorStop(0, '#1d6a95'); g.addColorStop(1, '#0a2c47'); c.fillStyle = g; c.fill();
        c.save(); c.clip();
        c.strokeStyle = 'rgba(0,10,25,.6)'; c.lineWidth = C * .16; c.beginPath(); c.roundRect(x, y - C * .02, w, w, rr); c.stroke();
        c.strokeStyle = 'rgba(190,230,255,.35)'; c.lineWidth = C * .025; c.beginPath(); c.ellipse(x + w * .5, y + w * .6, w * .22, w * .1, 0, 0, 7); c.stroke();
        c.restore();
        c.strokeStyle = 'rgba(235,248,255,.8)'; c.lineWidth = Math.max(1, C * .03); c.beginPath(); c.roundRect(x, y, w, w, rr); c.stroke();
      }
      // the wall: a low kerb round the slab (the flicked disc starts on top of it)
      const o = .3 * C, a = X(0), b = X(N), th = o;
      c.beginPath(); c.roundRect(a - th, a - th, b - a + 2 * th, b - a + 2 * th, th * .9); c.rect(a, a, b - a, b - a);
      const g = c.createLinearGradient(0, a - th, 0, b + th); g.addColorStop(0, '#3d5a73'); g.addColorStop(1, '#22384c');
      c.fillStyle = g; c.fill('evenodd');
      c.lineWidth = Math.max(1, C * .03);
      c.strokeStyle = 'rgba(190,225,250,.7)'; c.beginPath(); c.roundRect(a - th * .55, a - th * .55, b - a + th * 1.1, b - a + th * 1.1, th * .5); c.stroke();
      c.strokeStyle = 'rgba(5,15,30,.55)'; c.strokeRect(a, a, b - a, b - a);
      c.strokeStyle = 'rgba(5,15,30,.5)'; c.beginPath(); c.roundRect(a - th, a - th, b - a + 2 * th, b - a + 2 * th, th * .9); c.stroke();
    }
    c.restore();
  }
  paintRim(t) {
    const c = this.cx, S = this.S, a = this.rimGlow * (.55 + .25 * Math.sin(t / 420)), f0 = M * S, f1 = (1 - M) * S, w = M * S;
    c.save();
    const band = (x, y, w2, h2, gx0, gy0, gx1, gy1) => { const g = c.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(1, 'rgba(120,210,255,' + (.42 * a) + ')'); c.fillStyle = g; c.fillRect(x, y, w2, h2); };
    band(f0, 0, f1 - f0, w, 0, 0, 0, w);
    band(f0, f1, f1 - f0, w, 0, S, 0, f1);
    band(0, f0, w, f1 - f0, 0, 0, w, 0);
    band(f1, f0, w, f1 - f0, S, 0, f1, 0);
    c.strokeStyle = 'rgba(170,230,255,' + (.7 * a) + ')'; c.lineWidth = Math.max(1.5, S * .003); c.setLineDash([S * .012, S * .012]);
    c.strokeRect(f0 - w * .5, f0 - w * .5, f1 - f0 + w, f1 - f0 + w);
    c.restore();
  }
  paintTrail(t) {
    const tr = this.trail, k = (t - tr.t0) / 2600; if (k >= 1 && !this.moving) { this.trail = null; return; }
    const c = this.cx, C = this.C, pts = tr.pts; if (pts.length < 2) return;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalAlpha = Math.max(0, 1 - Math.max(0, k)) * .65;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = C * .06;
    c.beginPath(); c.moveTo(this.X(pts[0][0]), this.X(pts[0][1])); for (let i = 1; i < pts.length; i++) c.lineTo(this.X(pts[i][0]), this.X(pts[i][1])); c.stroke();
    c.globalAlpha *= .8; c.strokeStyle = 'rgba(90,140,180,.7)'; c.lineWidth = C * .018; c.stroke();
    c.restore();
  }
  // the aim: an arrow from the waiting disc, as long as the throw is strong; a dotted guide to the first thing it meets
  paintAim(t) {
    const A = this.aim, c = this.cx, C = this.C;
    const [x0, y0] = E.startOf(A, this.rules), [dx, dy] = E.dirOf(A), p = Math.max(0, Math.min(1, A.p));
    if (A.guide) {
      const L = this.ray(x0, y0, dx, dy);
      c.save(); c.setLineDash([C * .1, C * .12]); c.lineDashOffset = -t / 40; c.lineCap = 'round';
      c.strokeStyle = A.hint ? 'rgba(255,220,110,.85)' : 'rgba(255,255,255,.75)'; c.lineWidth = C * .045;
      c.beginPath(); c.moveTo(this.X(x0 + dx * E.R), this.X(y0 + dy * E.R)); c.lineTo(this.X(x0 + dx * L), this.X(y0 + dy * L)); c.stroke();
      c.restore();
    }
    // the pull (a slingshot): the band from where the pull started to the pointer, coloured with the strength
    if (A.from && A.to) {
      const cc = heat(p), [ax, ay] = A.from, [bx2, by2] = A.to;
      c.save(); c.lineCap = 'round';
      c.strokeStyle = 'rgba(0,20,40,.3)'; c.lineWidth = C * .1; c.beginPath(); c.moveTo(this.X(ax), this.X(ay)); c.lineTo(this.X(bx2), this.X(by2)); c.stroke();
      c.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},.9)`; c.lineWidth = C * .05; c.beginPath(); c.moveTo(this.X(ax), this.X(ay)); c.lineTo(this.X(bx2), this.X(by2)); c.stroke();
      c.fillStyle = `rgb(${cc[0]},${cc[1]},${cc[2]})`; c.strokeStyle = 'rgba(0,20,40,.4)'; c.lineWidth = C * .03;
      c.beginPath(); c.arc(this.X(bx2), this.X(by2), C * .13, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.arc(this.X(ax), this.X(ay), C * .06, 0, 7); c.fill();
      c.restore();
    }
    // the arrow: length 0.7 .. 3.4 cells, colour cool → hot with the strength
    const len = .7 + 2.7 * p, hx = x0 + dx * (E.R + len), hy = y0 + dy * (E.R + len), bx = x0 + dx * E.R * 1.05, by = y0 + dy * E.R * 1.05;
    const col = A.hint ? [255, 214, 92] : heat(p);
    const w = C * (.13 + .06 * p);
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,20,40,.35)'; c.lineWidth = w + C * .06;
    c.beginPath(); c.moveTo(this.X(bx), this.X(by)); c.lineTo(this.X(hx - dx * .25), this.X(hy - dy * .25)); c.stroke();
    c.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.lineWidth = w;
    c.beginPath(); c.moveTo(this.X(bx), this.X(by)); c.lineTo(this.X(hx - dx * .25), this.X(hy - dy * .25)); c.stroke();
    // head
    const nx = -dy, ny = dx, hs = .34 + .1 * p;
    c.beginPath(); c.moveTo(this.X(hx), this.X(hy)); c.lineTo(this.X(hx - dx * hs + nx * hs * .62), this.X(hy - dy * hs + ny * hs * .62)); c.lineTo(this.X(hx - dx * hs - nx * hs * .62), this.X(hy - dy * hs - ny * hs * .62)); c.closePath();
    c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.lineWidth = C * .04; c.strokeStyle = 'rgba(0,20,40,.4)'; c.stroke(); c.fill();
    if (A.lim) { c.strokeStyle = 'rgba(255,90,70,.9)'; c.lineWidth = C * .03; c.stroke(); }
    c.restore();
  }
  // distance along (dx, dy) from (x0, y0) to the first board edge or disc it would touch
  ray(x0, y0, dx, dy) {
    const N = E.N, R = E.R, w = this.rules && this.rules.wall ? R : 0; let best = 30;
    // the far edge of the board (there is nothing to stop it there), or the wall
    const edge = (p, d) => { if (d > 1e-9) return (N - w - p) / d; if (d < -1e-9) return (w - p) / d; return Infinity; };
    best = Math.min(best, edge(x0, dx), edge(y0, dy));
    for (let i = 0; i < 64; i++) {
      if (!this.b[i]) continue;
      const ex = E.cellX(i) - x0, ey = E.cellY(i) - y0, pr = ex * dx + ey * dy; if (pr <= 0) continue;
      const d2 = ex * ex + ey * ey - pr * pr, rr = 4 * R * R; if (d2 >= rr) continue;
      const s = pr - Math.sqrt(rr - d2); if (s > 0 && s < best) best = s;
    }
    return Math.max(E.R, best);
  }
  /* ---------- animations ---------- */
  // the flick: r from E.simulate(b, p, th, { frames: true }) on board b, played at speed k (1 = real time). Every disc moves
  // as the simulation says; a disc over the edge drops into the water. onEvent(ev) for the sounds, onFrame(speed of the
  // flicked disc) for the slide sound
  throwAnim(r, p, b, o) {
    o = o || {};
    const fr = r.frames, n = r.ids.length, evs = (r.events || []).slice(), k = o.speed || 1;
    const col = r.ids.map(q => q < 0 ? p : b[q]), rot = r.ids.map(q => q < 0 ? 0 : (q * 2.399) % 6.283), was = new Uint8Array(n).fill(1);
    this.ghost = null; this.aim = null; this.rimHover = null; this.targets = null; this.last = -1;
    this.trail = { pts: [[fr[0][(n - 1) * 3], fr[0][(n - 1) * 3 + 1]]], t0: Infinity };
    return new Promise(res => {
      const t0 = now(); this.busy++;
      const step = () => {
        const f = Math.min(fr.length - 1, ((now() - t0) / 1000) * 60 * k);
        const i = Math.floor(f), a = f - i, A = fr[i], B = fr[Math.min(fr.length - 1, i + 1)];
        const pos = [], vel = [];
        for (let m = 0; m < n; m++) {
          const on = A[m * 3 + 2] && B[m * 3 + 2];
          const x = A[m * 3] + (B[m * 3] - A[m * 3]) * a, y = A[m * 3 + 1] + (B[m * 3 + 1] - A[m * 3 + 1]) * a;
          const vx = (B[m * 3] - A[m * 3]) * 60, vy = (B[m * 3 + 1] - A[m * 3 + 1]) * 60;
          if (vx || vy) rot[m] += Math.hypot(vx, vy) / 60 * .9 * (m === n - 1 ? 1 : .5);
          if (was[m] && !on) { was[m] = 0; this.falls.push({ x: A[m * 3], y: A[m * 3 + 1], c: col[m], vx: vx || 1, vy, t0: now(), rot: rot[m] }); if (o.onFall) o.onFall(col[m]); }
          pos.push([x, y, on]); vel.push(on ? [vx, vy] : null);
        }
        this.scene = { pos, col, vel, rot };
        const L = pos[n - 1]; if (L[2]) { const tp = this.trail.pts, lp = tp[tp.length - 1]; if (Math.hypot(L[0] - lp[0], L[1] - lp[1]) > .08) tp.push([L[0], L[1]]); }
        while (evs.length && evs[0].f <= f) { const e = evs.shift(); if (o.onEvent) o.onEvent(e); }
        if (o.onFrame) o.onFrame(vel[n - 1] ? Math.hypot(vel[n - 1][0], vel[n - 1][1]) : 0);
        this.draw();
        if (f >= fr.length - 1) { this.busy--; this.trail.t0 = now(); if (o.onFrame) o.onFrame(0); res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // the discs that moved slide into their cells (r.moves), all together; then the board is the settled one, before the flips
  settle(r, p, ms) {
    const sc = this.scene; if (!sc) return Promise.resolve();
    const dur = ms || 260, n = sc.pos.length, to = new Map();
    for (const m of r.moves) to.set(m.slot, m.to);
    for (const f of r.fell) if (f.full && sc.pos[f.slot][2]) { const q = sc.pos[f.slot]; this.falls.push({ x: q[0], y: q[1], c: sc.col[f.slot], vx: 1, vy: 0, t0: now(), rot: sc.rot[f.slot] }); q[2] = 0; }   // no cell left for it
    const from = sc.pos.map(q => q.slice());
    const pre = r.board.slice(); for (const st of r.steps) for (const q of st.flips) pre[q] = 3 - st.c;
    return new Promise(res => {
      const t0 = now(); this.busy++;
      const step = () => {
        const k = Math.min(1, (now() - t0) / dur), e = easeIO(k);
        for (let m = 0; m < n; m++) { if (!from[m][2] || !to.has(m)) continue; const q = to.get(m); sc.pos[m] = [from[m][0] + (E.cellX(q) - from[m][0]) * e, from[m][1] + (E.cellY(q) - from[m][1]) * e, 1]; }
        sc.vel = sc.vel.map(() => null);
        this.draw();
        if (k >= 1) { this.busy--; this.scene = null; this.b = pre; this.draw(); res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // the disc lands in its cell (cell −1: it is gone), then the flips: each step of r.steps (engine.js chain()) spreads out
  // from its source. The flicked disc's flips first; a knocked disc's once those are over (its source rings); a flipped
  // disc's flips start as soon as that disc has turned over — the chain runs on across the board. nb: the board after it all.
  place(cell, nb, steps, o) {
    o = o || {};
    this.moving = null; this.last = cell;
    const t = now(), FL = 380, GAP = 90, done = new Map();   // cell → when its flip ends (ms from t)
    if (cell >= 0) this.pop.set(cell, { t0: t, dur: 240 });
    let end = 0, w0 = 0;
    for (const st of steps) if (st.wave === 0) { for (const q of st.flips) w0 = Math.max(w0, 120 + (this.ring(st.src, q) - 1) * GAP + FL); }
    for (const st of steps) {
      const s0 = st.wave === 0 ? 120 : st.wave === 1 ? Math.max(w0, cell >= 0 ? 260 : 0) + 140 : (done.get(st.src) || 0) + 40;
      if (st.wave >= 1) this.pulse.push({ q: st.src, t0: t + s0 - 120, dur: 520, c: st.c });
      for (const q of st.flips) {
        const d = this.ring(st.src, q), a = s0 + (d - 1) * GAP;
        this.flip.set(q, { t0: t + a, dur: FL, from: 3 - st.c, to: st.c });
        done.set(q, a + FL); end = Math.max(end, a + FL);
        if (o.onFlip) setTimeout(() => o.onFlip(d, st.wave), Math.max(0, a + 150));
      }
    }
    this.b = nb.slice();
    this.draw();
    return new Promise(res => setTimeout(res, end + 40));
  }
  ring(a, b) { return Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7))); }
  // the AI shows its throw: the disc goes to its place on the rim, the arrow grows to its strength
  showAim(th, p, ms) {
    const dur = ms || 700;
    this.ghost = { s: th.s, t: th.t, p };
    return new Promise(res => {
      const t0 = now(); this.busy++;
      const step = () => {
        const k = Math.min(1, (now() - t0) / dur), e = easeIO(Math.min(1, k * 1.25));
        this.aim = { s: th.s, t: th.t, a: th.a * Math.min(1, e * 1.4), p: th.p * e, guide: false };
        this.draw();
        if (k >= 1) { this.busy--; res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
}
function heat(p) {
  // ice blue → white → amber → red
  const S = [[0, [120, 205, 255]], [.45, [235, 246, 255]], [.75, [255, 190, 90]], [1, [255, 80, 60]]];
  for (let i = 1; i < S.length; i++) if (p <= S[i][0]) { const [a, A] = S[i - 1], [b, B] = S[i], k = (p - a) / (b - a); return A.map((v, j) => Math.round(v + (B[j] - v) * k)); }
  return S[S.length - 1][1];
}
window.IceView = IceView;
IceView.M = M; IceView.U = U; IceView.heat = heat;
})();
