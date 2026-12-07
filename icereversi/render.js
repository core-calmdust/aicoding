/* =====================================================================
   氷上リバーシ — the board view (canvas). Used by the game (app.js) and the rules tour's mini boards.
   The board picture (img/bd-*.webp, tools/gen_art.py) has the rink boards round the 8 × 8 field: field = [M, 1 − M] of the
   picture, a cell = U of it. Discs are the stone pictures (img/st-<set>-<b|w>.webp, radius 0.44 of the picture).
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
    this.raf = 0; this.busy = 0;
    this.setDesign(this.o.bd || 'rink', this.o.st || 'classic');
  }
  setDesign(bd, st) {
    this.bd = bd; this.st = st;
    const a = img(BASE + 'img/bd-' + bd + '.webp?v=1'), b1 = img(BASE + 'img/st-' + st + '-b.webp?v=1'), b2 = img(BASE + 'img/st-' + st + '-w.webp?v=1');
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
    return { s, t: Math.max(E.R, Math.min(N - E.R, t)), out };
  }
  set(b) { this.b = b.slice ? b.slice() : b; this.draw(); }
  /* ---------- drawing ---------- */
  draw() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.paint(); }); }
  animating() { return this.flip.size || this.pop.size || this.moving || this.marks.length || (this.trail && now() - this.trail.t0 < 2600) || this.rimGlow || this.aim || this.busy; }
  paint() {
    const c = this.cx, S = this.S, C = this.C, t = now();
    if (!S) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, S, S);
    const bd = this.I.bd.im;
    if (bd.complete && bd.naturalWidth) c.drawImage(bd, 0, 0, S, S);
    else { c.fillStyle = '#cfe0ea'; c.fillRect(0, 0, S, S); }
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
    // discs
    for (let i = 0; i < 64; i++) {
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
    // last move
    if (this.last >= 0 && this.b[this.last] && !this.flip.size) {
      const x = this.X(E.cellX(this.last)), y = this.X(E.cellY(this.last));
      c.beginPath(); c.arc(x, y, C * .075, 0, 7); c.fillStyle = this.b[this.last] === 1 ? 'rgba(255,90,70,.95)' : 'rgba(225,50,40,.95)'; c.fill();
    }
    // the rim hover (mouse): where a press would put the disc
    if (this.rimHover && !this.ghost && !this.moving) { const [x, y] = E.startOf(this.rimHover); this.disc(x, y, this.rimHover.p, { alpha: .45, rot: 0 }); }
    // aim (under the waiting disc)
    if (this.aim) this.paintAim(t);
    if (this.ghost && !this.moving) { const [x, y] = E.startOf(this.ghost); this.disc(x, y, this.ghost.p, { rot: 0, lift: 1 }); }
    if (this.moving) {
      const m = this.moving, sp = Math.hypot(m.vx || 0, m.vy || 0);
      // a soft streak behind a fast disc (spray of ice)
      if (sp > 1.5) {
        const L = Math.min(1.8, sp * .12), ux = m.vx / sp, uy = m.vy / sp, x0 = this.X(m.x), y0 = this.X(m.y), x1 = this.X(m.x - ux * L), y1 = this.X(m.y - uy * L);
        const g = c.createLinearGradient(x0, y0, x1, y1); const a = Math.min(.5, sp * .04);
        g.addColorStop(0, 'rgba(120,170,205,' + a + ')'); g.addColorStop(.5, 'rgba(200,228,245,' + a * .6 + ')'); g.addColorStop(1, 'rgba(235,248,255,0)');
        c.save(); c.lineCap = 'round'; c.strokeStyle = g; c.lineWidth = E.R * 1.7 * C; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        // ice spray: a few bright flecks thrown off the sides
        c.fillStyle = 'rgba(255,255,255,' + a * 1.4 + ')';
        for (let j = 1; j <= 6; j++) { const q = j / 7, s = (j % 2 ? 1 : -1) * (E.R * (.75 + .25 * Math.sin(j * 2.1))) * C; c.beginPath(); c.arc(x0 + (x1 - x0) * q - uy * s, y0 + (y1 - y0) * q + ux * s, C * (.035 - q * .02), 0, 7); c.fill(); }
        c.restore();
      }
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
    const [x0, y0] = E.startOf(A), [dx, dy] = E.dirOf(A), p = Math.max(0, Math.min(1, A.p));
    if (A.guide) {
      const L = this.ray(x0, y0, dx, dy);
      c.save(); c.setLineDash([C * .1, C * .12]); c.lineDashOffset = -t / 40; c.lineCap = 'round';
      c.strokeStyle = A.hint ? 'rgba(255,220,110,.85)' : 'rgba(255,255,255,.75)'; c.lineWidth = C * .045;
      c.beginPath(); c.moveTo(this.X(x0 + dx * E.R), this.X(y0 + dy * E.R)); c.lineTo(this.X(x0 + dx * L), this.X(y0 + dy * L)); c.stroke();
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
    const N = E.N, R = E.R; let best = 30;
    // walls (only once inside)
    const wall = (p, d, lo, hi) => { if (d > 1e-9) return (hi - p) / d; if (d < -1e-9) return (lo - p) / d; return Infinity; };
    const tx = wall(x0, dx, R, N - R), ty = wall(y0, dy, R, N - R); best = Math.min(best, tx, ty);
    for (let i = 0; i < 64; i++) {
      if (!this.b[i]) continue;
      const ex = E.cellX(i) - x0, ey = E.cellY(i) - y0, pr = ex * dx + ey * dy; if (pr <= 0) continue;
      const d2 = ex * ex + ey * ey - pr * pr, rr = 4 * R * R; if (d2 >= rr) continue;
      const s = pr - Math.sqrt(rr - d2); if (s > 0 && s < best) best = s;
    }
    return Math.max(E.R, best);
  }
  /* ---------- animations ---------- */
  // the throw: frames from E.simulate (one every 1/60 s), played at speed k (1 = real time). onEvent(ev) for the sounds,
  // onFrame(speed) for the slide sound
  throwAnim(r, p, o) {
    o = o || {};
    const fr = r.frames, evs = (r.events || []).slice(), k = o.speed || 1;
    this.ghost = null; this.aim = null; this.rimHover = null;
    this.trail = { pts: [fr[0]], t0: Infinity };
    let rot = 0;
    return new Promise(res => {
      const t0 = now(); this.busy++;
      const step = () => {
        const f = Math.min(fr.length - 1, ((now() - t0) / 1000) * 60 * k);
        const i = Math.floor(f), a = f - i, A = fr[i], B = fr[Math.min(fr.length - 1, i + 1)];
        const x = A[0] + (B[0] - A[0]) * a, y = A[1] + (B[1] - A[1]) * a;
        const prev = this.moving; if (prev) rot += Math.hypot(x - prev.x, y - prev.y) * .9;
        this.moving = { x, y, p, a: rot, vx: (B[0] - A[0]) * 60, vy: (B[1] - A[1]) * 60 };
        const tp = this.trail.pts, lp = tp[tp.length - 1]; if (Math.hypot(x - lp[0], y - lp[1]) > .08) tp.push([x, y]);
        while (evs.length && evs[0].f <= f) { const e = evs.shift(); if (o.onEvent) o.onEvent(e); }
        if (o.onFrame) { const v = Math.hypot(B[0] - A[0], B[1] - A[1]) * 60; o.onFrame(v); }
        this.draw();
        if (f >= fr.length - 1) { this.busy--; this.trail.t0 = now(); if (o.onFrame) o.onFrame(0); res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // the disc slides from where it stopped to the centre of its cell
  settle(cell, p, ms) {
    const m = this.moving; if (!m) return Promise.resolve();
    const x0 = m.x, y0 = m.y, x1 = E.cellX(cell), y1 = E.cellY(cell), dur = ms || 160;
    return new Promise(res => {
      const t0 = now(); this.busy++;
      const step = () => {
        const k = Math.min(1, (now() - t0) / dur), e = easeIO(k);
        this.moving = { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e, p, a: m.a };
        this.draw();
        if (k >= 1) { this.busy--; res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // the disc lands in its cell (board b already has it), then the flips spread out from it
  place(cell, nb, flips, o) {
    o = o || {};
    this.moving = null; this.b = nb.slice(); this.last = cell;
    const t = now(); this.pop.set(cell, { t0: t, dur: 240 });
    const from = 3 - nb[cell];
    const dist = q => Math.max(Math.abs((q >> 3) - (cell >> 3)), Math.abs((q & 7) - (cell & 7)));
    let end = 0;
    for (const q of flips) { const d = dist(q), t0 = t + 120 + (d - 1) * 90; this.flip.set(q, { t0, dur: 380, from }); end = Math.max(end, t0 + 380 - t); if (o.onFlip) setTimeout(() => o.onFlip(d), Math.max(0, t0 - t + 150)); }
    this.draw();
    return new Promise(res => setTimeout(res, end + 40));
  }
  // a failed throw: a red ✕ where it stopped, then it fades away (or slides off over the boards)
  fail(r, o) {
    o = o || {};
    const m = this.moving; if (!m) return Promise.resolve();
    this.marks.push({ x: m.x, y: m.y, kind: 'x', t0: now(), dur: 1100 });
    const dur = 700, t0 = now();
    return new Promise(res => {
      this.busy++;
      const step = () => {
        const k = Math.min(1, (now() - t0) / dur);
        const sh = k < .4 ? Math.sin(k * 60) * .045 * (1 - k / .4) : 0;
        this.moving = { x: m.x + sh, y: m.y, p: m.p, a: m.a, alpha: k < .35 ? 1 : 1 - (k - .35) / .65, scale: 1 - .15 * Math.max(0, k - .35) };
        this.draw();
        if (k >= 1) { this.moving = null; this.busy--; res(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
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
