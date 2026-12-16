/* GHOST TRAIN — the coaster cart and its rails. Shared by the game and by tools/bitbox-ghost-reach.js (Node), so the
   reach check runs exactly the physics the player gets (claude/bitbox-ghost-spec.md §3).
   A rail is a list of control points [x, y] (world px, y down) joined by cosine ease, so every rise and drop is a
   smooth coaster curve. A rail that ends with no rail starting at its end point is a broken rail: the cart flies off.
   Two rails starting at one end point are a fork: ↑ takes the one that climbs, ↓ the one that drops, neither the main. */
(function (root) {
'use strict';
const K = {
  CRUISE: 1.6, FAST: 2.4, SLOW: 1.0, VMIN: 0.7, VMAX: 3.2,
  PULL: 0.03,        // share of the gap to the wanted speed closed each frame
  SLOPE: 0.05,       // speed gained per frame per unit of downhill slope
  JUMP: 4.0,         // jump speed (up), added to the rail's own vertical motion
  G_HOLD: 0.17, G_REL: 0.45, G_FALL: 0.28, VFALL: 5,
  COYOTE: 6, BUFFER: 8,
  AIR_PULL: 0.008,
  JOIN: 1.5,         // how close a rail's start must be to an end to continue on it
};

function prep(r) {
  r.x0 = r.pts[0][0]; r.x1 = r.pts[r.pts.length - 1][0];
  r.y0 = r.pts[0][1]; r.y1 = r.pts[r.pts.length - 1][1];
  return r;
}
function seg(r, x) {
  const p = r.pts; let lo = 0, hi = p.length - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (p[m][0] <= x) lo = m; else hi = m - 1; }
  return lo;
}
// height and slope (dy/dx) of a rail at x
function at(r, x) {
  if (x <= r.x0) return { y: r.y0, s: 0 };
  if (x >= r.x1) return { y: r.y1, s: 0 };
  const i = seg(r, x), a = r.pts[i], b = r.pts[i + 1], w = b[0] - a[0], t = (x - a[0]) / w, dy = b[1] - a[1];
  return { y: a[1] + dy * (1 - Math.cos(Math.PI * t)) / 2, s: dy * Math.PI / 2 * Math.sin(Math.PI * t) / w };
}
const yAt = (r, x) => at(r, x).y;
// the rails that carry on from the end of rail r
function nexts(L, r) { return L.rails.filter(q => q !== r && Math.abs(q.x0 - r.x1) < L.join && Math.abs(q.y0 - r.y1) < L.join); }
function pick(cands, inp) {
  if (cands.length === 1) return cands[0];
  const dy = q => yAt(q, q.x0 + 24) - q.y0;
  if (inp.u) return cands.reduce((a, b) => dy(b) < dy(a) ? b : a);
  if (inp.d) return cands.reduce((a, b) => dy(b) > dy(a) ? b : a);
  return cands.find(q => q.main) || cands[0];
}
function newCart(L, x) {
  // the rail under x (the main one at a fork); at a broken rail's end, step back onto the rail before it
  const under = x => L.rails.filter(q => q.x0 <= x && q.x1 > x + 24).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0))[0];
  let r = under(x); if (!r) { r = under(x - 64) || L.rails[0]; x = Math.max(r.x0, Math.min(x, r.x1 - 40)); }
  x = Math.max(r.x0, x);
  return { x, y: yAt(r, x), vx: L.cruise || K.CRUISE, vy: 0, rail: L.rails.indexOf(r), coy: 0, buf: 0, jumping: false, air: 0, tick: 0 };
}
// one 60 Hz step. inp: { l r u d jp (A pressed) jh (A held) }. Returns events: 'jump' 'land' 'fork' 'off' 'clack'
function step(C, inp, L) {
  const ev = [], cruise = L.cruise || K.CRUISE;
  const want = inp.r ? (L.fast || K.FAST) : inp.l ? (L.slow || K.SLOW) : cruise;
  if (inp.jp) C.buf = K.BUFFER;
  if (C.rail >= 0) {
    let r = L.rails[C.rail], a = at(r, C.x);
    C.vx += (want - C.vx) * K.PULL + K.SLOPE * a.s;
    C.vx = Math.max(K.VMIN, Math.min(K.VMAX, C.vx));
    if (C.buf > 0) { C.buf = 0; C.vy = C.vx * a.s - K.JUMP; C.rail = -1; C.jumping = true; C.air = 0; C.coy = 0; C.y += C.vy; C.x += C.vx; ev.push('jump'); return ev; }
    let nx = C.x + C.vx;
    while (nx >= r.x1) {
      const c = nexts(L, r);
      if (!c.length) {   // the rail is broken here: fly off with the rail's own motion
        const e = at(r, r.x1 - 0.01); C.rail = -1; C.jumping = false; C.air = 0; C.coy = K.COYOTE; C.vy = C.vx * e.s;
        C.x = nx; C.y = r.y1 + C.vy * (nx - r.x1) / C.vx; ev.push('off'); return ev;
      }
      const q = pick(c, inp); if (c.length > 1) ev.push('fork');
      r = q; C.rail = L.rails.indexOf(q);
    }
    const ox = C.x; C.x = nx; C.y = yAt(r, nx);
    if (Math.floor(nx / 16) !== Math.floor(ox / 16)) ev.push('clack');
    return ev;
  }
  // in the air
  C.air++;
  if (C.coy > 0) { C.coy--; if (C.buf > 0) { C.buf = 0; C.coy = 0; C.vy = Math.min(C.vy, 0) - K.JUMP; C.jumping = true; ev.push('jump'); } }
  if (C.buf > 0) C.buf--;
  C.vy += C.vy < 0 ? (C.jumping && inp.jh ? K.G_HOLD : K.G_REL) : K.G_FALL;
  if (C.vy > K.VFALL) C.vy = K.VFALL;
  C.vx += (want - C.vx) * K.AIR_PULL;
  C.vx = Math.max(K.VMIN, Math.min(K.VMAX, C.vx));
  const nx = C.x + C.vx, ny = C.y + C.vy;
  if (C.vy >= 0) {
    let best = null, by = 1e9;
    for (let i = 0; i < L.rails.length; i++) {
      const r = L.rails[i]; if (nx < r.x0 || nx >= r.x1) continue;
      const ry = yAt(r, nx);
      if (C.y <= ry + 2 && ny >= ry && ry < by) { best = i; by = ry; }
    }
    if (best != null) {
      C.x = nx; C.y = by; C.rail = best; C.vy = 0; C.jumping = false; C.coy = 0; ev.push('land');
      if (C.buf > 0) { const a = at(L.rails[best], nx); C.buf = 0; C.vy = C.vx * a.s - K.JUMP; C.rail = -1; C.jumping = true; C.air = 0; ev.push('jump'); }
      return ev;
    }
  }
  C.x = nx; C.y = ny;
  return ev;
}
// the rail under x nearest below y (for drawing shadows, placing things)
// a BIG JUMP ahead of x within d px, or under the cart (the bots and the check tools hold → from BIG_RUN px out)
const BIG_RUN = 260, BIG_SIGN = 200;
function bigAhead(L, x, d) { for (const g of L.gaps || []) if (g.big && g.x + g.w - x > 0 && g.x - x <= (d || BIG_RUN)) return g; return null; }   // (also while over it)
function railBelow(L, x, y) { let best = null, by = 1e9; for (const r of L.rails) { if (x < r.x0 || x >= r.x1) continue; const ry = yAt(r, x); if (ry >= y - 1 && ry < by) { by = ry; best = r; } } return best ? { r: best, y: by } : null; }

/* ---------------- track builder (stages.js) ---------------- */
// new Track(x, y).flat(96).hill(128, 40).gap(48).dip(96, 30).fork(t => t.hill(..), t => t.dip(..)).flat(64) ...
// rt: the route a piece of track is on ('' the main line; inside a fork '/<fork>a' or '/<fork>b' added per level), kept on its marks
function Track(x, y, main, out, rt) { this.x = x; this.y = y; this.main = main !== false; this.out = out || { rails: [], marks: [], forks: [] }; this.rt = rt || ''; this.pts = [[x, y]]; }
Track.prototype = {
  to(x, y) { this.pts.push([x, y]); this.x = x; this.y = y; return this; },
  flat(n) { return this.to(this.x + n, this.y); },
  ramp(n, dy) { return this.to(this.x + n, this.y + dy); },
  hill(n, h) { const y = this.y; this.to(this.x + n / 2, y - h); return this.to(this.x + n / 2, y); },
  dip(n, d) { const y = this.y; this.to(this.x + n / 2, y + d); return this.to(this.x + n / 2, y); },
  waves(k, n, h) { for (let i = 0; i < k; i++) this.hill(n, h); return this; },
  end() { if (this.pts.length > 1) this.out.rails.push(prep({ pts: this.pts, main: this.main, rt: this.rt })); this.pts = [[this.x, this.y]]; return this; },
  gap(n, dy) { this.end(); this.x += n; this.y += dy || 0; this.pts = [[this.x, this.y]]; this.out.marks.push({ k: 'gap', x: this.x - n, w: n }); return this; },
  // a BIG JUMP (こあ 2026-12-16「長押しジャンプを使う幅広のステージ」): a gap too wide for a cruising jump (80..96px), made
  // only with → (full speed) and A held all the way; a BIG JUMP sign stands BIG_RUN px before it. Leave at least
  // BIG_RUN px without another gap in front of it, so there is room to get up to speed.
  big(n, dy) { const x0 = this.x; this.gap(n, dy); const m = this.out.marks[this.out.marks.length - 1]; m.big = true; this.out.marks.push({ k: 'dash', x: x0 - BIG_SIGN, rt: this.rt }); return this; },
  // two routes from here that meet again at the same point (each function must end at the same x and y)
  fork(fa, fb) {
    this.end();
    const id = (this.out.forks = this.out.forks || []).push(this.rt) - 1, a = new Track(this.x, this.y, this.main, this.out, this.rt + '/' + id + 'a'), b = new Track(this.x, this.y, false, this.out, this.rt + '/' + id + 'b');
    fa(a); a.end(); fb(b); b.end();
    if (Math.abs(a.x - b.x) > 0.01 || Math.abs(a.y - b.y) > 0.01) throw new Error('fork routes end apart: ' + a.x + ',' + a.y + ' / ' + b.x + ',' + b.y);
    this.x = a.x; this.y = a.y; this.pts = [[this.x, this.y]]; this.out.marks.push({ k: 'fork', x: a.pts[0][0] }); return this;
  },
  mark(k, o) { this.out.marks.push(Object.assign({ k, x: this.x, y: this.y, rt: this.rt }, o || {})); return this; },
  done() { this.end(); return this.out; },
};

root.GhostPhys = { K, at, yAt, nexts, pick, newCart, step, railBelow, bigAhead, BIG_RUN, Track, prep };
})(typeof window !== 'undefined' ? window : globalThis);
