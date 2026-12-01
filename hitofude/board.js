/* HitoBoard — the drawing board of ひとふでライン: one canvas, the figure, the pen, and every effect.
   HitoBoard.create(canvas, opts) → board
     opts: { theme, mini (rules-tour boards), sound (HitoSound), haptics, onMove(st, ev), onDone(st), onDead(st), onStart(st) }
     board.load(P [, st]) · board.undo() · board.reset() · board.hint(h) · board.setTheme(t) · board.resize() · board.state
   Input: press near a point to start there; drag — the ink follows the line nearest the finger and fills it as the finger
   moves; the line is drawn when the finger reaches the next point (snap). Dragging back over the last line rewinds it.
   Each pointer sample (coalesced events too) is processed at once; fast strokes are cut into short steps so no point is
   skipped. The canvas is redrawn only while something moves (pen, animation) — idle costs nothing. */
(function () {
'use strict';
const HE = window.HitofudeEngine;
const now = () => performance.now();
const ease = { out3: x => 1 - Math.pow(1 - x, 3), inOut: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, outBack: x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// themes: page colours live in CSS; these are the board's
const THEMES = {
  leaf:   { bg: '#ffffff', line: '#e2e6e3', node: '#2fbf63', ink0: '#3bcf6e', ink1: '#0f9448', glow: '#2fbf63', pot1: '#ff7a59', pot2: '#4a7dff', arrow: '#b5bdb7', dark: false },
  sakura: { bg: '#fff7f8', line: '#f1e1e5', node: '#ef7396', ink0: '#f58aa8', ink1: '#c9346a', glow: '#ef7396', pot1: '#1fa39b', pot2: '#5560e0', arrow: '#d6bcc3', dark: false },
  ocean:  { bg: '#f5f8ff', line: '#dfe6f3', node: '#3a7bd5', ink0: '#4f93ec', ink1: '#1c3f9e', glow: '#3a7bd5', pot1: '#ff7a59', pot2: '#9b5cf0', arrow: '#b5c0d6', dark: false },
  sumi:   { bg: '#f4eee2', line: '#e0d5c2', node: '#3b3431', ink0: '#4a413c', ink1: '#0d0b0a', glow: '#c8432b', pot1: '#d24a2c', pot2: '#2f5fa8', arrow: '#b9ab94', dark: false },
  citrus: { bg: '#fffcf3', line: '#eee6d0', node: '#f39a1e', ink0: '#f08c0a', ink1: '#e8481f', glow: '#f39a1e', pot1: '#2e74ff', pot2: '#1f9e5a', arrow: '#d3c7a8', dark: false },
  night:  { bg: '#11141d', line: '#2a3040', node: '#62f0c4', ink0: '#5ff2c6', ink1: '#7c9dff', glow: '#62f0c4', pot1: '#ff6fae', pot2: '#ffb547', arrow: '#4a5268', dark: true },
};

function create(cv, opts = {}) {
  const ctx = cv.getContext('2d', { desynchronized: true, alpha: true }) || cv.getContext('2d');
  let T = THEMES[opts.theme] || THEMES.leaf, C = {};
  const setColors = () => { C = {}; for (const k in T) if (typeof T[k] === 'string') C[k] = hex2rgb(T[k]); };
  setColors();
  let P = null, st = null;
  let W = 0, Hh = 0, dpr = 1, sc = 1, ox = 0, oy = 0, unit = 40, LW = 6, NR = 6, SNAP = 22, START_R = 28;
  let geo = [];            // per edge: lanes[] of { pts: [[x,y]…], cum: [], len }
  let lanes = [];          // per edge: per pass: { p, from, col, anim } (displayed fill 0..1)
  const fx = [];           // running effects
  let pen = null;          // { id, x, y, px, py (predicted) }
  let pre = null;          // live preview { k, lane, from, t, back }
  let preShow = 0;         // eased preview length
  let raf = 0, lastAct = 0, frameT = [], lat = [], evTS = 0, hintFx = null, deadFx = null, cleared = false, frozen = false;
  const nodeFx = [];       // per node: { pop: t0 }
  const hap = ms => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

  // ---------------------------------------------------------- layout
  function layout() {
    const r = cv.getBoundingClientRect(); W = r.width; Hh = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, opts.mini ? 2 : 2.5);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(Hh * dpr));
    if (!P) return;
    const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
    (P.edges).forEach(E => { if (E.q) { const a = P.nodes[E.a], b = P.nodes[E.b]; for (let i = 0; i <= 8; i++) { const t = i / 8, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * E.q[0] + t * t * b[0], y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * E.q[1] + t * t * b[1]; xs.push(x); ys.push(y); } } });
    const mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys);
    const fw = Math.max(1, Mx - mx), fh = Math.max(1, My - my);
    // the smallest distance between two points, in figure units: sets line widths and snap radii
    let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
    const pad = opts.mini ? 22 : clamp(Math.min(W, Hh) * .085, 24, 64);
    sc = Math.min((W - pad * 2) / fw, (Hh - pad * 2) / fh);
    if (!isFinite(sc) || sc <= 0) sc = 1;
    // small figures shouldn't fill a big screen edge to edge: the gap between the two closest points stays under a third of the board
    if (md * sc > Math.min(W, Hh) * .36) sc = Math.min(W, Hh) * .36 / md;
    ox = (W - fw * sc) / 2 - mx * sc; oy = (Hh - fh * sc) / 2 - my * sc;
    unit = md * sc;
    const base = Math.min(W, Hh);
    LW = clamp(Math.min(unit * .14, base * .025), opts.mini ? 4 : 5, opts.mini ? 8 : 12);
    NR = LW * 1.12;
    SNAP = clamp(unit * .36, 13, 38);
    START_R = clamp(unit * .48, 22, 46);
    buildGeo();
  }
  const X = p => [p[0] * sc + ox, p[1] * sc + oy];
  function polyOf(E) {
    const a = X(P.nodes[E.a]), b = X(P.nodes[E.b]);
    if (!E.q) return [a, b];
    const q = X(E.q), out = [], n = 28;
    for (let i = 0; i <= n; i++) { const t = i / n; out.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * q[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * q[1] + t * t * b[1]]); }
    return out;
  }
  function offsetPoly(pts, d) {
    return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      // ends stay on the point (the lanes meet at the dots)
      const f = pts.length === 2 ? 1 : Math.min(1, Math.min(i, pts.length - 1 - i) / 3 + .35); return [p[0] + nx * d * f, p[1] + ny * d * f]; });
  }
  function laneGeo(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] || 1 }; }
  function buildGeo() {
    geo = P.edges.map(E => {
      const pts = polyOf(E);
      if (E.cnt === 2) {
        const g = LW * .78;
        // a straight double line: the two lanes run parallel and meet at the points
        if (pts.length === 2) { const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, k = Math.min(L * .18, LW * 3);
          const mk = s => { const out = [a]; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; out.push([a[0] + ux * k + nx * g * s, a[1] + uy * k + ny * g * s]); out.push([b[0] - ux * k + nx * g * s, b[1] - uy * k + ny * g * s]); out.push(b); return out; };
          return { lanes: [laneGeo(mk(1)), laneGeo(mk(-1))], mid: laneGeo(pts) }; }
        return { lanes: [laneGeo(offsetPoly(pts, g)), laneGeo(offsetPoly(pts, -g))], mid: laneGeo(pts) };
      }
      const g = laneGeo(pts); return { lanes: [g], mid: g };
    });
  }

  // ---------------------------------------------------------- geometry helpers
  function project(g, from, E, x, y) {   // closest point on lane g, measured from the end at point `from`
    let best = Infinity, bs = 0; const pts = g.pts;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py);
      if (d < best) { best = d; bs = g.cum[i - 1] + Math.sqrt(L2) * t; }
    }
    const s = from === E.a ? bs : g.len - bs;
    return { d: best, t: s / g.len };
  }
  function pointAt(g, from, E, t) {   // the point at fraction t from `from`
    let s = (from === E.a ? t : 1 - t) * g.len; const c = g.cum, p = g.pts;
    for (let i = 1; i < p.length; i++) if (s <= c[i] || i === p.length - 1) { const f = c[i] - c[i - 1] ? (s - c[i - 1]) / (c[i] - c[i - 1]) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; }
    return p[p.length - 1];
  }
  function tracePart(g, from, E, t0, t1) {   // path along the lane from fraction t0 to t1 (measured from `from`)
    const fwd = from === E.a, s0 = (fwd ? t0 : 1 - t1) * g.len, s1 = (fwd ? t1 : 1 - t0) * g.len, p = g.pts, c = g.cum;
    const pt = s => { for (let i = 1; i < p.length; i++) if (s <= c[i] || i === p.length - 1) { const f = c[i] - c[i - 1] ? (s - c[i - 1]) / (c[i] - c[i - 1]) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; } return p[p.length - 1]; };
    const out = [pt(s0)]; for (let i = 1; i < p.length - 1; i++) if (c[i] > s0 && c[i] < s1) out.push(p[i]); out.push(pt(s1));
    if (!fwd) out.reverse();
    return out;
  }
  const strokePts = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };

  // ---------------------------------------------------------- colours of the ink
  function inkCol(i, ink) {
    if (ink === 1) return C.pot1; if (ink === 2) return C.pot2;
    const n = Math.max(1, P.total - 1); return mix(C.ink0, C.ink1, clamp(i / n, 0, 1));
  }

  // ---------------------------------------------------------- load / state
  function load(p, s) {
    P = p; st = s || HE.newState(P); cleared = false; frozen = false; fx.length = 0; hintFx = deadFx = null; pre = null; pen = null;
    lanes = P.edges.map(E => Array.from({ length: E.cnt }, () => ({ p: 0, from: E.a, col: C.ink0, a: null })));
    st.path.forEach((m, i) => { const L = lanes[m.e][m.pass - 1]; L.p = 1; L.from = m.from; L.col = inkCol(i, m.ink); });
    for (let i = 0; i < P.N; i++) nodeFx[i] = null;
    layout(); kick();
  }
  function setTheme(name) { T = THEMES[name] || THEMES.leaf; setColors(); if (P) st.path.forEach((m, i) => { lanes[m.e][m.pass - 1].col = inkCol(i, m.ink); }); kick(); }

  // ---------------------------------------------------------- actions
  function commit(k, fromT) {
    const i = st.path.length, from = st.head;
    HE.take(P, st, k); const m = st.path[i], L = lanes[k][m.pass - 1];
    L.from = from; L.col = inkCol(i, m.ink); L.born = now(); L.a = { t0: now(), p0: clamp(fromT || 0, 0, 1), p1: 1, dur: 95 + (1 - (fromT || 0)) * 120, sheen: true };
    L.p = L.a.p0;
    arrive(m.to, i + 1);
    if (opts.sound) opts.sound.line(i, P.total);
    hap(9);
    deadFx = null;
    if (opts.onMove) opts.onMove(st, { type: 'line', k });
    if (HE.done(st)) finish();
    else if (!HE.moves(P, st).length) dead();
  }
  function arrive(v, step) {
    const [x, y] = X(P.nodes[v]), col = st.path.length ? lanes[st.path[st.path.length - 1].e][st.path[st.path.length - 1].pass - 1].col : C.node;
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 560, col, r0: NR, r1: NR + Math.max(unit * .5, LW * 4.2), w: LW * .55 });
    fx.push({ k: 'ripple', x, y, t0: now() + 85, dur: 640, col, r0: NR, r1: NR + Math.max(unit * .72, LW * 5.6), w: LW * .3 });
    // a few drops of ink thrown off the point
    const n = opts.mini ? 3 : 5, a0 = Math.random() * Math.PI * 2;
    for (let j = 0; j < n; j++) { const a = a0 + j * Math.PI * 2 / n + (Math.random() - .5) * .6, sp = LW * (2.6 + Math.random() * 1.6); fx.push({ k: 'drop', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t0: now(), dur: 300 + Math.random() * 120, r: LW * (.17 + Math.random() * .12), col }); }
    nodeFx[v] = { t0: now() };
  }
  function back() {
    const m = HE.undo(P, st); if (!m) return null;
    const L = lanes[m.e][m.pass - 1]; L.a = { t0: now(), p0: L.p, p1: 0, dur: 170 }; L.from = m.from;
    if (opts.sound) opts.sound.back(st.path.length, P.total);
    hap(5); deadFx = null; cleared = false;
    const [x, y] = X(P.nodes[m.from]); fx.push({ k: 'ripple', x, y, t0: now(), dur: 360, col: C.line, r0: NR * 1.6, r1: NR, w: LW * .4, inward: true });
    if (opts.onMove) opts.onMove(st, { type: 'back' });
    return m;
  }
  function undo() { if (frozen) return; if (!st.path.length) { if (st.head >= 0) { st.head = -1; st.start = -1; if (opts.onMove) opts.onMove(st, { type: 'unstart' }); } kick(); return; } back(); kick(); }
  function reset(fast) {
    if (frozen && !cleared) return;
    // rewind every line, last first, in a quick cascade
    const n = st.path.length;
    st.path.slice().reverse().forEach((m, j) => { const L = lanes[m.e][m.pass - 1]; L.a = { t0: now() + j * Math.min(45, 380 / Math.max(1, n)), p0: L.p, p1: 0, dur: fast ? 90 : 160 }; });
    if (n && opts.sound) opts.sound.back(0, P.total);
    const s = HE.newState(P); st.rem = s.rem; st.path = []; st.head = -1; st.start = -1; st.ink = 0;
    cleared = false; frozen = false; deadFx = null; hintFx = null; pre = null;
    if (opts.onMove) opts.onMove(st, { type: 'reset' });
    kick();
  }
  function dead() {
    deadFx = { t0: now() };
    if (opts.sound) setTimeout(() => opts.sound.dead(), 120);
    hap([8, 70, 8]);
    if (opts.onDead) opts.onDead(st);
  }
  function finish() {
    cleared = true; frozen = true; pre = null;
    const t0 = now() + 90, n = st.path.length, dur = clamp(n * 34, 420, 900);
    fx.push({ k: 'sweep', t0, dur });
    fx.push({ k: 'bloom', t0: t0 + dur - 120, dur: 900 });
    st.path.forEach((m, i) => { const [x, y] = X(P.nodes[m.to]); fx.push({ k: 'ripple', x, y, t0: t0 + dur * (i + 1) / n, dur: 520, col: lanes[m.e][m.pass - 1].col, r0: NR, r1: NR + LW * 3.4, w: LW * .35 }); });
    if (opts.sound) setTimeout(() => opts.sound.clear(P.total), 60);
    hap([14, 50, 22, 50, 40]);
    const P0 = P; setTimeout(() => { if (opts.onDone && P === P0 && cleared) opts.onDone(st); }, dur + 650);
    kick();
  }
  function startAt(v) {
    HE.startAt(P, st, v);
    const [x, y] = X(P.nodes[v]);
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 520, col: P.pot[v] ? (P.pot[v] === 1 ? C.pot1 : C.pot2) : C.node, r0: NR, r1: NR + LW * 4, w: LW * .5 });
    nodeFx[v] = { t0: now() }; hintFx = hintFx && hintFx.start === v ? null : hintFx;
    if (opts.sound) opts.sound.start(); hap(6);
    if (opts.onStart) opts.onStart(st);
    if (opts.onMove) opts.onMove(st, { type: 'start' });
  }
  // a hint from the engine: { back, start, next: { e, from, to } }
  function showHint(h) {
    if (!h) return;
    for (let i = 0; i < h.back; i++) back();
    if (h.restart) { reset(true); }
    if (st.head < 0 && h.start != null) hintFx = { t0: now(), start: h.start, next: h.next };
    else hintFx = { t0: now(), next: h.next };
    if (opts.sound) opts.sound.hint();
    kick();
  }

  // ---------------------------------------------------------- input
  function local(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function nearestNode(x, y, R) { let b = -1, bd = R; for (let i = 0; i < P.N; i++) { if (!P.deg[i]) continue; const [nx, ny] = X(P.nodes[i]), d = Math.hypot(nx - x, ny - y); if (d < bd) { bd = d; b = i; } } return b; }
  function feed(x, y) {
    // cut long jumps into short steps
    const last = pen && pen.lx != null ? [pen.lx, pen.ly] : [x, y];
    const dist = Math.hypot(x - last[0], y - last[1]), steps = Math.max(1, Math.ceil(dist / (SNAP * .45)));
    for (let s = 1; s <= steps; s++) step(last[0] + (x - last[0]) * s / steps, last[1] + (y - last[1]) * s / steps);
    if (pen) { pen.lx = x; pen.ly = y; }
  }
  function step(x, y) {
    if (frozen || st.head < 0) return;
    for (let guard = 0; guard < 6; guard++) {
      const h = st.head, [hx, hy] = X(P.nodes[h]);
      let best = null, near = null;
      for (const k of P.adj[h]) {
        if (!HE.canTake(P, st, k, h)) continue;
        const E = P.edges[k], pass = E.cnt - st.rem[k], g = geo[k].lanes[pass] || geo[k].mid, r = project(g, h, E, x, y);
        if (r.t <= 0.001) continue;
        // the finger already at a line's far point (a corner cut short, a quick stroke): that point wins over the nearest line
        const [ex, ey] = X(P.nodes[HE.other(E, h)]), de = Math.hypot(x - ex, y - ey);
        if (de < SNAP * .8 && r.t > .5 && r.d < SNAP * .9 && (!near || de < near.de)) near = { k, de, t: r.t };
        const sc2 = r.d - r.t * 2;   // a little preference for the line the finger has already gone further along
        if (!best || sc2 < best.s) best = { k, lane: pass, t: r.t, d: r.d, s: sc2, back: false };
      }
      const lm = st.path[st.path.length - 1];
      // (a double line with a pass left: going back along it is its second pass, not a rewind — Undo still rewinds it)
      if (lm && !(st.rem[lm.e] > 0 && HE.canTake(P, st, lm.e, h))) {
        const E = P.edges[lm.e], g = geo[lm.e].lanes[lm.pass - 1], r = project(g, h, E, x, y);
        if (r.t > 0.001 && (!best || r.d - r.t * 2 < best.s)) best = { k: lm.e, lane: lm.pass - 1, t: r.t, d: r.d, s: r.d, back: true };
      }
      const far = Math.hypot(x - hx, y - hy);
      if (!best || far < NR * 1.2 || best.d > Math.max(SNAP * 2.2, unit * .55)) { pre = best && far >= NR * 1.2 && best.d <= Math.max(SNAP * 2.2, unit * .55) ? best : null; if (pre && pre.back) pre = Object.assign({}, pre); return; }
      const E = P.edges[best.k], to = HE.other(E, h), [tx, ty] = X(P.nodes[to]), dTo = Math.hypot(x - tx, y - ty);
      if (best.back) {
        if (dTo < SNAP * .9 || (best.t > .9 && best.d < SNAP)) { back(); pre = null; continue; }
        pre = best; return;
      }
      if (dTo < SNAP || (best.t > .92 && best.d < SNAP * 1.15)) { commit(best.k, best.t); pre = null; if (frozen) return; continue; }
      // the nearest line isn't reaching its point, but the finger is already at another line's far point (a corner cut short)
      if (near && near.k !== best.k) { commit(near.k, near.t); pre = null; if (frozen) return; continue; }
      pre = best; return;
    }
  }
  function down(e) {
    if (!P || frozen) return;
    if (opts.sound) opts.sound.unlock();
    const [x, y] = local(e);
    const v = nearestNode(x, y, START_R);
    if (st.head >= 0 && st.path.length) {
      const [hx, hy] = X(P.nodes[st.head]);
      if (Math.hypot(x - hx, y - hy) > START_R * 1.25) {
        // not at the pen: show where it is
        fx.push({ k: 'ripple', x: hx, y: hy, t0: now(), dur: 620, col: C.glow, r0: NR * 1.2, r1: NR + LW * 5, w: LW * .5 });
        if (opts.onMove) opts.onMove(st, { type: 'miss' });
        kick(); return;
      }
    } else if (v >= 0) { if (st.head !== v) startAt(v); }
    else { kick(); return; }
    pen = { id: e.pointerId, x, y, lx: x, ly: y, px: x, py: y };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    lastAct = now(); kick();
    e.preventDefault();
  }
  function move(e) {
    if (!pen || e.pointerId !== pen.id) return;
    const t0m = performance.now();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    (list && list.length ? list : [e]).forEach(ev => { const [x, y] = local(ev); feed(x, y); });
    const [x, y] = local(e); pen.x = x; pen.y = y; pen.px = x; pen.py = y; if (!evTS) evTS = e.timeStamp;
    // the tip of the tether runs a hair ahead (predicted events) so the line never lags the finger
    const pr = e.getPredictedEvents ? e.getPredictedEvents() : null;
    if (pr && pr.length) { const [qx, qy] = local(pr[pr.length - 1]); if (Math.hypot(qx - x, qy - y) < 40) { pen.px = qx; pen.py = qy; } }
    lastAct = now(); draw(); kick();
    hlat.push(performance.now() - t0m); if (hlat.length > 600) hlat.shift();
  }
  function up(e) {
    if (!pen || (e && e.pointerId !== pen.id)) return;
    if (pre && !pre.back) fx.push({ k: 'pull', pre: Object.assign({}, pre), head: st.head, t0: now(), dur: 150 });
    pen = null; pre = null; lastAct = now(); kick();
  }
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  cv.style.touchAction = 'none';

  // ---------------------------------------------------------- drawing
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const busy = draw(t);
    if (evTS) { lat.push(performance.now() - evTS); if (lat.length > 600) lat.shift(); evTS = 0; }
    if (pen) { frameT.push(t); if (frameT.length > 600) frameT.shift(); } else if (frameT.length && frameT[frameT.length - 1] !== -1) frameT.push(-1);
    if (busy) kick();
  }
  function chevrons(g, E, col, alpha) {
    const n = Math.max(1, Math.min(3, Math.round(g.len / (LW * 9))));
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1), p = pointAt(g, E.a, E, t), q = pointAt(g, E.a, E, Math.min(1, t + .02)), a = Math.atan2(q[1] - p[1], q[0] - p[0]), s = LW * .95;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-s * .55, -s); ctx.lineTo(s * .55, 0); ctx.lineTo(-s * .55, s);
      ctx.strokeStyle = rgb(col, alpha); ctx.lineWidth = Math.max(1.6, LW * .34); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    }
  }
  function draw(tNow) {
    const t = now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    if (!P) return false;
    let busy = !!pen;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const deadA = deadFx ? clamp((t - deadFx.t0) / 300, 0, 1) : 0;
    // 1) lines still to draw
    P.edges.forEach((E, k) => {
      geo[k].lanes.forEach((g, li) => {
        const L = lanes[k][li]; if (L.p >= 1 && !L.a) return;
        strokePts(g.pts);
        let c = E.col ? (E.col === 1 ? mix(C.line, C.pot1, .55) : mix(C.line, C.pot2, .55)) : C.line;
        if (deadFx && st.rem[k] > 0) { const w = .5 + .5 * Math.sin((t - deadFx.t0) / 260 - k * .7); c = mix(c, C.glow, .25 * deadA * w); }
        ctx.strokeStyle = rgb(c); ctx.lineWidth = E.cnt === 2 ? LW * .78 : LW;
        if (E.col === 2) ctx.setLineDash([LW * .1, LW * 1.25]); else if (E.col === 1) ctx.setLineDash([LW * 2.4, LW * 1.1]);
        ctx.stroke(); ctx.setLineDash([]);
      });
      if (E.dir) chevrons(geo[k].mid, E, C.arrow, 1);
    });
    if (deadFx) busy = busy || t - deadFx.t0 < 2600;
    // 2) the ink
    const sheen = [];
    P.edges.forEach((E, k) => {
      geo[k].lanes.forEach((g, li) => {
        const L = lanes[k][li];
        if (L.a) {
          const f = clamp((t - L.a.t0) / L.a.dur, 0, 1); L.p = L.a.p0 + (L.a.p1 - L.a.p0) * (L.a.p1 > L.a.p0 ? ease.out3(f) : ease.inOut(f));
          if (L.a.sheen) sheen.push({ g, E, from: L.from, f, col: L.col });
          if (f >= 1) { L.p = L.a.p1; if (L.a.sheen && f >= 1) { L.a.sheenEnd = L.a.sheenEnd || t; if (t - L.a.sheenEnd > 260) L.a = null; else busy = true; } else L.a = null; } else busy = true;
        }
        if (L.p <= 0.001) return;
        const pts = tracePart(g, L.from, E, 0, L.p);
        const w = E.cnt === 2 ? LW * 1.05 : LW * 1.42;
        // fresh ink is wet and light, and settles to its colour
        const wet = L.born ? clamp(1 - (t - L.born) / 650, 0, 1) : 0; if (wet > 0) busy = true; else L.born = 0;
        const colW = wet > 0 ? mix(L.col, [255, 255, 255], .28 * wet) : L.col;
        // soft shadow, the ink, and a wet highlight down its middle
        if (!T.dark) { strokePts(pts.map(p => [p[0], p[1] + w * .14])); ctx.strokeStyle = rgb(L.col, .16); ctx.lineWidth = w * 1.08; ctx.stroke();
          // a soft rim where the ink soaks into the paper (wider while it is wet)
          strokePts(pts); ctx.strokeStyle = rgb(L.col, .1 + .08 * wet); ctx.lineWidth = w * (1.42 + .25 * wet); ctx.stroke(); }
        else { strokePts(pts); ctx.strokeStyle = rgb(L.col, .22); ctx.lineWidth = w * 2.4; ctx.stroke(); }
        strokePts(pts); ctx.strokeStyle = rgb(colW); ctx.lineWidth = w; ctx.stroke();
        strokePts(pts); ctx.strokeStyle = rgb(mix(L.col, [255, 255, 255], .55), .32); ctx.lineWidth = w * .3; ctx.stroke();
        if (E.dir && L.p >= 1) chevrons(geo[k].mid, E, [255, 255, 255], .85);
      });
    });
    // the sheen of fresh ink: a light running along the line just drawn
    sheen.forEach(s => { const L0 = clamp(s.f * 1.25 - .25, 0, 1), L1 = clamp(s.f * 1.25, 0, 1); if (L1 - L0 <= 0) return; const pts = tracePart(s.g, s.from, s.E, L0, L1); strokePts(pts); ctx.strokeStyle = rgb([255, 255, 255], .55 * (1 - s.f)); ctx.lineWidth = LW * .9; ctx.stroke(); });
    // 3) the live line: ink along the chosen line up to the finger, and a light tether from the pen to the finger
    if (pre && pen && st.head >= 0) {
      const E = P.edges[pre.k], g = geo[pre.k].lanes[pre.lane] || geo[pre.k].mid, h = st.head;
      preShow += (pre.t - preShow) * .65; if (Math.abs(pre.t - preShow) < .002) preShow = pre.t;
      if (pre.back) {
        // rewinding the last line: show it shrinking under the finger
        const L = lanes[pre.k][pre.lane], i = st.path.length - 1, col = L.col;
        const pts = tracePart(g, HE.other(E, h), E, 1 - pre.t, 1); strokePts(pts); ctx.strokeStyle = rgb(C.line); ctx.lineWidth = LW * 1.5; ctx.stroke();
        strokePts(pts); ctx.strokeStyle = rgb(col, .35); ctx.lineWidth = LW * 1.2; ctx.stroke();
      } else {
        const col = inkCol(st.path.length, P.edges[pre.k].col ? st.ink : st.ink);
        const pts = tracePart(g, h, E, 0, clamp(preShow, 0, 1)); strokePts(pts);
        ctx.strokeStyle = rgb(mix(col, [255, 255, 255], .18), .92); ctx.lineWidth = (E.cnt === 2 ? LW * 1.05 : LW * 1.42) * .96; ctx.stroke();
        const tip = pts[pts.length - 1]; ctx.beginPath(); ctx.arc(tip[0], tip[1], LW * .82, 0, 7); ctx.fillStyle = rgb(mix(col, [255, 255, 255], .1)); ctx.fill();
      }
    }
    if (pen && st.head >= 0) {
      const [hx, hy] = X(P.nodes[st.head]), col = inkCol(st.path.length, st.ink);
      const gx = pen.px, gy = pen.py;
      const grd = ctx.createLinearGradient(hx, hy, gx, gy); grd.addColorStop(0, rgb(col, .55)); grd.addColorStop(1, rgb(col, .22));
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(gx, gy); ctx.strokeStyle = grd; ctx.lineWidth = LW * 1.05; ctx.stroke();
      ctx.beginPath(); ctx.arc(gx, gy, LW * 1.25, 0, 7); ctx.fillStyle = rgb(col, .2); ctx.fill();
    }
    // the pull-back of an unfinished stroke when the finger lifts
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (f.k !== 'pull') continue; const a = clamp((t - f.t0) / f.dur, 0, 1); if (a >= 1 || f.head !== st.head) { fx.splice(i, 1); continue; } busy = true;
      const E = P.edges[f.pre.k], g = geo[f.pre.k].lanes[f.pre.lane] || geo[f.pre.k].mid, pts = tracePart(g, f.head, E, 0, f.pre.t * (1 - ease.out3(a))); if (pts.length < 2) continue; strokePts(pts); ctx.strokeStyle = rgb(inkCol(st.path.length, st.ink), .7 * (1 - a)); ctx.lineWidth = LW * 1.3; ctx.stroke(); }
    // 4) points
    for (let i = 0; i < P.N; i++) {
      if (!P.deg[i]) continue;
      const [x, y] = X(P.nodes[i]); let r = NR;
      const nf = nodeFx[i]; if (nf) { const a = (t - nf.t0) / 420; if (a < 1) { r = NR * (1 + .55 * Math.sin(Math.PI * clamp(a, 0, 1)) * (1 - a * .4)); busy = true; } else nodeFx[i] = null; }
      if (P.pot[i]) {
        const pc = P.pot[i] === 1 ? C.pot1 : C.pot2, R = r * 1.62;
        ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = rgb(pc); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = rgb(T.dark ? [17, 20, 29] : [255, 255, 255], .9); ctx.lineWidth = Math.max(1.5, R * .16); ctx.stroke();
        // the glyph: a dot (1) or a diamond (2), so the two inks differ in shape too
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        if (P.pot[i] === 1) { ctx.beginPath(); ctx.arc(x, y, R * .34, 0, 7); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(x, y - R * .46); ctx.lineTo(x + R * .4, y); ctx.lineTo(x, y + R * .46); ctx.lineTo(x - R * .4, y); ctx.closePath(); ctx.fill(); }
      } else {
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = rgb(C.node); ctx.fill();
      }
    }
    // the pen: a glowing ring round the point it rests on
    if (st.head >= 0 && !cleared) {
      const [x, y] = X(P.nodes[st.head]), col = st.ink ? (st.ink === 1 ? C.pot1 : C.pot2) : C.glow;
      const idle = t - lastAct, br = idle < 5000 ? .5 + .5 * Math.sin(t / 380) : .5; if (idle < 5000) busy = true;
      const R = NR * (2.15 + .18 * br) * (P.pot[st.head] ? 1.25 : 1);
      const gr = ctx.createRadialGradient(x, y, NR * .6, x, y, R * 1.25); gr.addColorStop(0, rgb(col, .32)); gr.addColorStop(1, rgb(col, 0));
      ctx.beginPath(); ctx.arc(x, y, R * 1.25, 0, 7); ctx.fillStyle = gr; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = rgb(col, .45 + .2 * br); ctx.lineWidth = Math.max(1.5, LW * .32); ctx.stroke();
      if (deadFx) { const a = clamp((t - deadFx.t0) / 2400, 0, 1); for (let j = 0; j < 3; j++) { const q = clamp(a * 3 - j, 0, 1); if (q <= 0 || q >= 1) continue; ctx.beginPath(); ctx.arc(x, y, R * (1 + q * 1.1), 0, 7); ctx.strokeStyle = rgb(mix(col, [255, 170, 60], .6), .5 * (1 - q)); ctx.lineWidth = LW * .4; ctx.stroke(); } }
    }
    // 5) hint: the start point (a dashed ring turning) and the next line (ink flowing along it)
    if (hintFx) {
      busy = true; const a = (t - hintFx.t0) / 1000;
      if (hintFx.start != null && st.head < 0) { const [x, y] = X(P.nodes[hintFx.start]), R = NR * 2.8 + Math.sin(a * 4) * NR * .3; ctx.save(); ctx.translate(x, y); ctx.rotate(a * 1.4); ctx.setLineDash([LW * .9, LW * .7]); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.strokeStyle = rgb(C.glow, .9); ctx.lineWidth = LW * .45; ctx.stroke(); ctx.restore(); ctx.setLineDash([]); }
      const n = hintFx.next;
      if (n && (st.head === n.from || (st.head < 0 && hintFx.start === n.from)) && st.rem[n.e] > 0) {
        const E = P.edges[n.e], g = geo[n.e].lanes[E.cnt - st.rem[n.e]] || geo[n.e].mid, ph = (a * .9) % 1;
        for (let j = 0; j < 4; j++) { const q = (ph + j / 4) % 1, pp = pointAt(g, n.from, E, q); ctx.beginPath(); ctx.arc(pp[0], pp[1], LW * (.42 + .25 * Math.sin(q * Math.PI)), 0, 7); ctx.fillStyle = rgb(C.glow, .85 * Math.sin(q * Math.PI)); ctx.fill(); }
      } else if (!(hintFx.start != null && st.head < 0)) hintFx = null;
    }
    // 6) effects
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; if (f.k === 'pull') continue;
      const a = (t - f.t0) / f.dur; if (a < 0) { busy = true; continue; } if (a >= 1) { fx.splice(i, 1); continue; } busy = true;
      if (f.k === 'ripple') { const e = ease.out3(a), r = f.r0 + (f.r1 - f.r0) * e; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(.1, r), 0, 7); ctx.strokeStyle = rgb(f.col, (f.inward ? .5 : .55) * (1 - a)); ctx.lineWidth = Math.max(.5, f.w * (1 - a * .7)); ctx.stroke(); }
      else if (f.k === 'drop') { const e = ease.out3(a), x = f.x + f.vx * e * 3.2, y = f.y + f.vy * e * 3.2; ctx.beginPath(); ctx.arc(x, y, f.r * (1 - a * .6), 0, 7); ctx.fillStyle = rgb(f.col, .8 * (1 - a)); ctx.fill(); }
      else if (f.k === 'sweep') {
        // a bright bead running the whole stroke in the order it was drawn
        const n = st.path.length, pos = ease.inOut(a) * n, seg = Math.min(n - 1, Math.floor(pos)), m = st.path[seg]; if (!m) continue;
        const E = P.edges[m.e], g = geo[m.e].lanes[m.pass - 1], q = pos - seg, p = pointAt(g, m.from, E, q);
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        const gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], LW * 4.2); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.35, rgb(mix(C.ink0, [255, 255, 255], .5), .55)); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath(); ctx.arc(p[0], p[1], LW * 4.2, 0, 7); ctx.fillStyle = gr; ctx.fill();
        // the stretch just behind the bead glows white
        for (let j = Math.max(0, seg - 2); j <= seg; j++) { const mm = st.path[j], EE = P.edges[mm.e], gg = geo[mm.e].lanes[mm.pass - 1], t1 = j < seg ? 1 : q; const pts = tracePart(gg, mm.from, EE, 0, t1); if (pts.length < 2) continue; strokePts(pts); ctx.strokeStyle = `rgba(255,255,255,${.45 * (1 - (seg - j) / 3)})`; ctx.lineWidth = LW * .7; ctx.stroke(); }
        ctx.restore();
      } else if (f.k === 'bloom') {
        // the whole figure glows once, then settles
        const g = Math.sin(Math.PI * clamp(a, 0, 1)) * (1 - a * .3);
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        st.path.forEach(m => { const E = P.edges[m.e], gg = geo[m.e].lanes[m.pass - 1], L = lanes[m.e][m.pass - 1]; strokePts(gg.pts);
          ctx.strokeStyle = rgb(mix(L.col, [255, 255, 255], .35), .28 * g); ctx.lineWidth = LW * (1.6 + 3.2 * g); ctx.stroke();
          strokePts(gg.pts); ctx.strokeStyle = rgb([255, 255, 255], .5 * g); ctx.lineWidth = LW * .55; ctx.stroke(); });
        ctx.restore();
      }
    }
    return busy || fx.length > 0;
  }
  // frame-time stats for the tests (window.__hitoFrames)
  function frames() { const d = []; for (let i = 1; i < frameT.length; i++) if (frameT[i] >= 0 && frameT[i - 1] >= 0) d.push(frameT[i] - frameT[i - 1]); return d; }
  const hlat = [];

  const ro = window.ResizeObserver ? new ResizeObserver(() => { if (P) { layout(); kick(); } }) : null; if (ro) ro.observe(cv);
  return {
    load, undo, reset, setTheme, showHint, kick, frames, latency: () => lat.slice(), handlerLatency: () => hlat.slice(), clearStats() { lat.length = 0; frameT.length = 0; hlat.length = 0; },
    resize() { if (P) { layout(); kick(); } },
    get state() { return st; }, get puzzle() { return P; }, get cleared() { return cleared; },
    set frozen(v) { frozen = v; }, get frozen() { return frozen; },
    // tests and the rules tour: where a point is on screen
    nodeXY(i) { const r = cv.getBoundingClientRect(), [x, y] = X(P.nodes[i]); return [r.left + x, r.top + y]; },
    get metrics() { return { LW, NR, SNAP, START_R, unit }; },
    clearHint() { hintFx = null; kick(); },
    // a pen driven by code (the home screen's demo): local coordinates; 'down' | 'move' | 'up'
    synth(type, x, y) {
      if (!P) return;
      if (type === 'down') { if (frozen) return; const v = nearestNode(x, y, START_R); if (v < 0) return; if (st.head !== v) startAt(v); pen = { id: -1, x, y, lx: x, ly: y, px: x, py: y }; }
      else if (type === 'move' && pen) { feed(x, y); pen.x = pen.px = x; pen.y = pen.py = y; }
      else if (type === 'up') up();
      lastAct = now(); kick();
    },
    localXY(i) { return X(P.nodes[i]); },
    lanePts(k, from) { const E = P.edges[k], g = geo[k].mid; return from === E.a ? g.pts.slice() : g.pts.slice().reverse(); },
    destroy() { if (ro) ro.disconnect(); cancelAnimationFrame(raf); },
  };
}
// a still picture of a figure (level cards, theme tiles): lines in the theme's grey, the first `ink` fraction of a solution inked
function thumb(cv, P, theme, o = {}) {
  const T = THEMES[theme] || THEMES.leaf, c = cv.getContext('2d'), r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  const W = o.w || r.width || 80, Hh = o.h || r.height || 80; cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, Hh);
  if (o.bg) { c.fillStyle = T.bg; c.fillRect(0, 0, W, Hh); }
  const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
  P.edges.forEach(E => { if (E.q) { xs.push((P.nodes[E.a][0] + 2 * E.q[0] + P.nodes[E.b][0]) / 4); ys.push((P.nodes[E.a][1] + 2 * E.q[1] + P.nodes[E.b][1]) / 4); } });
  const mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys), pad = o.pad != null ? o.pad : Math.min(W, Hh) * .13;
  const s = Math.min((W - 2 * pad) / Math.max(1, Mx - mx), (Hh - 2 * pad) / Math.max(1, My - my)), ox = (W - (Mx - mx) * s) / 2 - mx * s, oy = (Hh - (My - my) * s) / 2 - my * s;
  const X = p => [p[0] * s + ox, p[1] * s + oy], lw = Math.max(1.6, Math.min(W, Hh) * (o.lw || .035));
  const path = E => { const a = X(P.nodes[E.a]), b = X(P.nodes[E.b]); c.beginPath(); c.moveTo(a[0], a[1]); if (E.q) { const q = X(E.q); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); } else c.lineTo(b[0], b[1]); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  const inked = new Set();
  if (o.ink) { const sol = HE.solve(P, { budget: 30000 }); if (sol) sol.path.slice(0, Math.round(sol.path.length * o.ink)).forEach(m => inked.add(m.e)); }
  const a0 = hex2rgb(T.ink0), a1 = hex2rgb(T.ink1);
  P.edges.forEach((E, k) => { path(E); c.strokeStyle = inked.has(k) ? rgb(mix(a0, a1, k / Math.max(1, P.edges.length - 1))) : (E.col ? (E.col === 1 ? T.pot1 : T.pot2) + '88' : T.line); c.lineWidth = inked.has(k) ? lw * 1.35 : lw; c.stroke(); });
  P.nodes.forEach((p, i) => { if (!P.deg[i]) return; const [x, y] = X(p); c.beginPath(); c.arc(x, y, lw * (P.pot[i] ? 1.6 : 1.05), 0, 7); c.fillStyle = P.pot[i] ? (P.pot[i] === 1 ? T.pot1 : T.pot2) : T.node; c.fill(); });
}
window.HitoBoard = { create, THEMES, thumb };
})();
