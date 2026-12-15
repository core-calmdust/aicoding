/* RAPID RAFTERS — the stage card, the screens between stages and the logo (claude/bitbox-spec.md §2, the rapid spec §9).
   The look: an expedition down a jungle river — carved plank signs hung on ropes, a parchment map with the route inked
   on it, the golden idol pieced together, the water itself. Letters from BBCard (bitbox/js/stagecard.js) in two styles:
   WOOD (carved, warm) and WATER (pale foam on blue). The text on these screens is English in every language. */
(function () {
'use strict';
const G = window.RapidGame; if (!G) return;
const { D } = BB, K = window.BBCard, V = window.RapidView;
const SW = 240, SH = 320, OY = 16, PH = 292;
const { blitRot, raftCanvas, logCanvas, crocCanvas } = G.art;
const STAGES = window.RapidStages;
const IDOL = [
  '..0.0.0.0.0.0..', '..00000000000..', '...000000000...', '...0e00000e0...', '...000000000...', '...00eeeee00...', '....0000000....',
  '..33333333333..', '.1133333333322.', '11.333333333.22', '11.333333333.22', '11.3333e3333.22', '11.333333333.22', '.1.333333333.2.',
  '...333333333...', '...333.3.333...', '444444444444444', '.4444444444444.', '..44444444444..', '444444444444444',
];

const WOOD = { fill: ['G', 'G', 'c', 'c', 'd', 'd', 'e'], ol: 'f', sh: '0', sd: 2, hi: 'b' };
const WATER = { fill: ['7', 'x', 'x', 'y', 'y', 'z'], ol: 'A', ol2: '1', sh: '0', sd: 2, hi: '7' };
const GOLD = { fill: ['l', 'l', 'm', 'm', 'n', 'o'], ol: 'e', ol2: '1', sh: '0', sd: 2, hi: '7' };
const RED = { fill: ['s', 'p', 'p', 'q', 'q', 'r'], ol: '1', sh: '0', sd: 2, hi: 's' };
const sty = (base, o) => Object.assign({}, base, o);

const KIKI = [
  ['THE FLOOD IS COMING!', 'RING THE BELLS, RIO!'],
  ['MORE LOGS, MORE SPEED!', 'BONK THE CROCS AWAY!'],
  ['FALLS AHEAD! HOP AT THE', 'LIP FOR A BIG AIR!'],
  ['DARK IN THERE... KEEP', 'CLOSE TO THE TORCHES!'],
  ['THE MAELSTROM! THE BIG', 'CATFISH IS WAITING!'],
];

Object.assign(G, {
  /* ---------------- pieces ---------------- */
  // a carved plank board: boards with grain and knots, darker edges, nail heads
  plank(x, y, w, h, seed) {
    const r = K.rnd(seed || 7); x = Math.round(x); y = Math.round(y);
    D.rect(x + 3, y + 3, w, h, '0');
    const n = Math.max(1, Math.round(h / 14)), bh = Math.floor(h / n);
    for (let i = 0; i < n; i++) {
      const py = y + i * bh, hh = i === n - 1 ? h - i * bh : bh, c = i % 2 ? 'c' : 'd';
      D.rect(x, py, w, hh, c); D.rect(x, py, w, 1, i % 2 ? 'G' : 'c'); D.rect(x, py + hh - 1, w, 1, 'e');
      for (let k = 0; k < 6; k++) { const gx = x + 4 + Math.floor(r() * (w - 20)), gy = py + 3 + Math.floor(r() * Math.max(1, hh - 6)), gl = 6 + Math.floor(r() * 14); D.rect(gx, gy, gl, 1, i % 2 ? 'd' : 'e'); }
      if (r() < 0.7) { const kx = x + 10 + Math.floor(r() * (w - 20)), ky = py + (hh >> 1); D.rect(kx - 2, ky - 1, 5, 3, 'e'); D.px(kx, ky, 'f'); }
    }
    D.rect(x, y, 1, h, 'G'); D.rect(x + w - 1, y, 1, h, 'f');
    for (const [nx, ny] of [[x + 4, y + 4], [x + w - 6, y + 4], [x + 4, y + h - 6], [x + w - 6, y + h - 6]]) { D.rect(nx, ny, 2, 2, '9'); D.px(nx, ny, '8'); }
  },
  // a rope from (x0, y0) to (x1, y1), twisted
  rope(x0, y0, x1, y1) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); D.rect(x, y, 2, 1, (i >> 1) & 1 ? 'F' : 'E'); }
  },
  // a lashing of rope round a board's edge
  lash(x, y, h) { for (let i = 0; i < h; i += 2) D.rect(x - 1, y + i, 4, 1, (i >> 1) & 1 ? 'F' : 'E'); },
  // parchment: cream paper, a darker scorched border, stains; ww = the width unrolled so far (from the middle)
  parchment(x, y, w, h, ww) {
    ww = ww == null ? w : ww; const cx = x + w / 2, x0 = Math.round(cx - ww / 2), x1 = Math.round(cx + ww / 2);
    D.rect(x0 + 3, y + 3, x1 - x0, h, '0');
    D.rect(x0, y, x1 - x0, h, 'a'); K.dith(x0, y, x1 - x0, h, 'b', 5, 0);
    K.dith(x0, y, x1 - x0, 3, 'G', 10, 1); K.dith(x0, y + h - 3, x1 - x0, 3, 'G', 10, 2);
    D.rect(x0, y, 1, h, 'c'); D.rect(x1 - 1, y, 1, h, 'c'); D.rect(x0, y, x1 - x0, 1, 'c'); D.rect(x0, y + h - 1, x1 - x0, 1, 'c');
    // the rolls at both ends while it unrolls
    for (const rx of [x0 - 3, x1 - 2]) { D.rect(rx, y - 2, 5, h + 4, 'G'); D.rect(rx, y - 2, 1, h + 4, 'a'); D.rect(rx + 4, y - 2, 1, h + 4, 'c'); D.rect(rx + 1, y - 3, 3, 1, 'e'); D.rect(rx + 1, y + h + 2, 3, 1, 'e'); }
    return [x0, x1];
  },
  // the golden idol in five pieces (0 the feathered head, 1 and 2 the arms, 3 the body, 4 the pedestal); have[i] = found;
  // ruby eyes and a ruby on the belly; glow 0..1 a dithered shine behind it. cx, cy: the middle; s: the pixel size
  idolArt(cx, cy, have, s, glow, t) {
    s = s || 1; const x0 = Math.round(cx - 7.5 * s), y0 = Math.round(cy - 10 * s), at = (x, y) => { const r = IDOL[y]; return r && x >= 0 && x < 15 ? r[x] : '.'; };
    if (glow > 0) { const r = 15 * s; K.dith(cx - r, cy - r - 2 * s, r * 2, r * 2 + 4 * s, 'm', Math.round(glow * 5), (t >> 3) & 3); }
    const pc = (x, y) => { const c = at(x, y); if (c === 'e') return y < 7 ? 0 : 3; return c === '.' ? -1 : +c; };
    for (let y = 0; y < IDOL.length; y++) for (let x = 0; x < 15; x++) if (pc(x, y) >= 0) D.rect(x0 + x * s - 1, y0 + y * s - 1, s + 2, s + 2, '1');
    for (let y = 0; y < IDOL.length; y++) for (let x = 0; x < 15; x++) {
      const p = pc(x, y); if (p < 0) continue; const on = have[p], c = at(x, y);
      let col = on ? 'm' : '2';
      if (pc(x, y - 1) !== p || pc(x - 1, y) !== p) col = on ? 'l' : '3';
      else if (pc(x, y + 1) !== p || pc(x + 1, y) !== p) col = on ? 'n' : '1';
      if (c === 'e') col = on ? ((t >> 4) % 5 ? 'q' : 'p') : '1';
      D.rect(x0 + x * s, y0 + y * s, s, s, col);
    }
    if (have[0] && (t >> 2) % 16 === 0) K.spark(x0 + 4 * s, y0 + 3 * s, 2, '7');
  },
  // waves along the bottom of a box: two rows of moving crests
  waterBand(y0, y1, t, cols) {
    cols = cols || ['A', 'z', 'y', 'x'];
    D.rect(0, y0, SW, y1 - y0, cols[0]);
    K.dith(0, y0, SW, Math.min(10, y1 - y0), cols[1], 8, 0);
    for (let row = 0; row < 3; row++) { const y = y0 + 2 + row * 7; if (y > y1 - 2) break; for (let x = -12; x < SW + 12; x += 16) { const xx = x + ((t * (row + 1) * 0.4 + row * 5) % 16); D.rect(xx, y, 6, 1, row ? cols[2] : cols[3]); D.rect(xx + 1, y - 1, 3, 1, cols[3]); } }
  },
  drawStageNum() { const S = this.S; return (S.round > 1 ? S.round + '-' : '') + (S.stage + 1); },

  /* ---------------- the stage card ----------------
     A river sign drops in on two ropes and swings; the stage's name on a smaller plank below; the expedition map unrolls
     with the route so far; Kiki flies in with a warning. Everything leaves upward as the music starts (t 140–170). */
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, g = D.g;
    K.dim(SW, SH, '1', 9 * K.k(t, 0, 12) * (1 - K.k(t, 150, 168)), OY, SH);
    const drop = K.out(K.k(t, 0, 18)), up = K.inn(K.k(t, 140, 162));
    const sway = t >= 18 ? Math.round(K.swing(t - 18, 36, 28) * 6) : 0;
    const W = 176, H = 44, sx = 120 - W / 2 + sway, sy = Math.round(42 - (1 - drop) * 110 - up * 160 + (t >= 18 && t < 22 ? 2 : 0));
    g.save(); g.beginPath(); g.rect(0, OY, SW, PH); g.clip();
    // the ropes and the sign
    for (const rx of [sx + 20, sx + W - 22]) this.rope(rx - sway, OY, rx, sy + 2);
    this.plank(sx, sy, W, H, 3 + S.stage);
    this.lash(sx + 20, sy, H); this.lash(sx + W - 22, sy, H);
    if (S.round > 1) D.text('ROUND ' + S.round, 120 + sway, sy + 4, 'l', { a: 'c', sh: 'f' });
    const head = 'RIVER ' + this.drawStageNum();
    K.big(head, 120 + sway, sy + (S.round > 1 ? 16 : 12), sty(WOOD, { s: 2, a: 'c', sp: head.length > 7 ? -1 : 0, fx: i => { const k = K.k(t, 12 + i * 3, 22 + i * 3); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -(1 - K.out(k)) * 16 } : null; } }));
    // the name plank, a beat behind
    let ny = sy + H + 12;
    if (t > 26) {
      const s2 = t >= 30 ? Math.round(K.swing(t - 30, 30, 22) * 7) : 0, nw = D.tw(def.name) + 22, nx = 120 - (nw >> 1) + sway + s2;
      ny = sy + H + 10 + Math.round((1 - K.out(K.k(t, 26, 38))) * -12);
      for (const rx of [nx + 8, nx + nw - 9]) this.rope(rx - s2, sy + H, rx, ny);
      D.rect(nx + 2, ny + 2, nw, 14, '0'); D.rect(nx, ny, nw, 14, 'e'); D.rect(nx, ny, nw, 1, 'd'); D.rect(nx, ny + 13, nw, 1, 'f');
      D.text(def.name, nx + (nw >> 1), ny + 4, 'l', { a: 'c', sh: 'f' });
    }
    // the map: unrolls from the middle
    if (t > 40) {
      const mw = 204, mh = 92, mx = 18, my = Math.round(150 - up * 220), ww = mw * K.out(K.k(t, 40, 62));
      const [x0, x1] = this.parchment(mx, my, mw, mh, ww);
      g.save(); g.beginPath(); g.rect(x0 + 1, my + 1, x1 - x0 - 2, mh - 2); g.clip();
      this.drawRouteMap(mx, my, mw, mh, t);
      g.restore();
    }
    g.restore();
    // Kiki flies in with a warning
    if (t > 64 && t < 150) {
      const k = K.out(K.k(t, 64, 80)), kx = Math.round(260 - k * 70), ky = 262 + Math.round(Math.sin(t / 6) * 2);
      const q = S.round > 1 && S.stage === 0 ? ['ROUND ' + S.round + '! THE RIVER', 'RUNS FASTER NOW!'] : KIKI[S.stage % KIKI.length];
      const bw = 196, bx = 8, by = 250;
      if (k >= 1) {
        D.rect(bx + 2, by + 2, bw, 28, '0'); D.rect(bx, by, bw, 28, '7'); D.frame(bx, by, bw, 28, '1');
        for (let i = 0; i < 5; i++) D.rect(bx + bw - 1, by + 10 + i, 5 - i, 1, '7');
        D.text(K.type(q[0], t - 82, 0.9), bx + 6, by + 5, '1', { sh: false });
        if (t > 82 + q[0].length / 0.9) D.text(K.type(q[1], t - 82 - q[0].length / 0.9, 0.9), bx + 6, by + 16, 'q', { sh: false });
      }
      D.spr('kiki_side', kx + 6, ky, { flip: true }); if ((t >> 2) & 1) D.rect(kx + 4, ky + 4, 3, 3, 'h');
    }
  },
  // the route: the river inked across the map, the five rivers marked, crossed off when run, the idol pieces found
  drawRouteMap(mx, my, mw, mh, t) {
    const S = this.S, pts = [];
    for (let i = 0; i <= 60; i++) { const k = i / 60, x = mx + 16 + k * (mw - 32), y = my + 50 + Math.sin(k * 7.2 + 0.6) * 14 + Math.sin(k * 17) * 3; pts.push([x, y]); }
    // hills and trees inked in
    for (let i = 0; i < 9; i++) { const x = mx + 14 + i * 22, y = my + 22 + (i % 3) * 4; D.px(x, y, 'e'); D.rect(x - 1, y + 1, 3, 1, 'e'); D.rect(x, y + 2, 1, 2, 'F'); }
    for (let i = 0; i < 6; i++) { const x = mx + 24 + i * 32, y = my + 78 - (i % 2) * 3; D.rect(x - 3, y, 7, 1, 'F'); D.rect(x - 1, y - 1, 3, 1, 'F'); }
    for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i]; D.rect(x, y - 1, 4, 3, 'z'); D.rect(x, y - 1, 4, 1, 'y'); }
    // the compass rose
    const cx = mx + mw - 16, cy = my + 14; D.rect(cx - 5, cy, 11, 1, 'e'); D.rect(cx, cy - 5, 1, 11, 'e'); D.px(cx, cy - 6, 'q'); D.text('N', cx - 3, cy - 14, 'e', { sh: false });
    const reach = S.stage + 1;
    for (let i = 0; i < 5; i++) {
      const [x, y] = pts[Math.round(6 + i * 12)];
      if (i < S.stage) { D.rect(x - 3, y - 3, 7, 7, 'e'); D.px(x - 2, y - 2, 'q'); D.px(x + 2, y + 2, 'q'); D.px(x + 2, y - 2, 'q'); D.px(x - 2, y + 2, 'q'); D.px(x, y, 'q'); }
      else { D.rect(x - 3, y - 3, 7, 7, '1'); D.rect(x - 2, y - 2, 5, 5, i === S.stage && (t >> 3) & 1 ? 'p' : 'a'); }
      D.text(String(i + 1), x - 3, y + 7, i === S.stage ? 'q' : 'e', { sh: false });
      if (S.idols && S.idols[i]) D.spr('idol', x - 5, y - 16);
    }
    // the raft drifts to tonight's river
    const k = K.out(K.k(t, 66, 100)), i0 = Math.max(0, 6 + (reach - 2) * 12), i1 = 6 + (reach - 1) * 12, pi = Math.round(i0 + (i1 - i0) * k), [rx, ry] = pts[Math.min(60, pi)];
    { const x = Math.round(rx) - 5, y = Math.round(ry) - 12 + ((t >> 4) & 1); D.rect(x, y, 11, 8, 'f'); for (let i = 0; i < 3; i++) { D.rect(x + 1 + i * 3, y + 1, 3, 6, i % 2 ? 'c' : 'd'); D.px(x + 1 + i * 3, y + 1, 'G'); } D.rect(x, y + 2, 11, 1, 'E'); D.rect(x, y + 5, 11, 1, 'E'); D.rect(x + 4, y - 3, 3, 3, 'q'); D.px(x + 5, y - 4, 'D'); }
    // the villages to warn, stamped: three bells on every river
    if (t > 104) { const n = (this.def().cps || []).length, st = K.k(t, 104, 110), sx = mx + 10, sy = my + 9; if (n && (st >= 1 || (t & 1))) { D.frame(sx - 3, sy - 3, 82, 14, 'q'); D.text(n + ' BELLS', sx + 12, sy, 'q', { sh: false }); for (let i = 0; i < 2; i++) { const bx = sx + 3 + i * 70, by = sy + 1; D.rect(bx - 1, by, 3, 1, 'q'); D.rect(bx - 2, by + 1, 5, 3, 'q'); D.rect(bx - 3, by + 4, 7, 1, 'q'); D.px(bx, by + 5, 'q'); } } }
  },

  /* ---------------- RIVER CLEAR ----------------
     The raft glides in (the game keeps it moving); the sign drops; the expedition ledger counts the bonuses; the idol
     piece flies into its place on the idol. */
  drawClear() {
    const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
    K.dim(SW, SH, '1', 10 * K.k(t, 10, 30), OY, SH);
    if (t < 12) return;
    // the sign
    const d = K.bounce(K.k(t, 12, 40)), sy = Math.round(26 + (d - 1) * 80);
    K.big('RIVER', 120, sy + 4, sty(WATER, { s: 3, a: 'c' }));
    K.big('CLEAR!', 120, sy + 34, sty(GOLD, { s: 3, a: 'c', fx: i => ({ dy: Math.round(Math.sin(t / 8 + i * 0.8) * 2) }) }));
    for (let i = 0; i < 6; i++) { const a = t / 20 + i * 1.05, r = 96 + Math.sin(t / 7 + i) * 4; if ((t + i * 7) % 24 < 16) K.spark(120 + Math.cos(a) * r, sy + 34 + Math.sin(a) * 30, (t + i) % 12 < 6 ? 2 : 1, 'l', 'm'); }
    // the ledger
    if (t > 40) {
      const lx = 18, ly = 108, lw = 140, lh = 120, ww = lw * K.out(K.k(t, 40, 58));
      const [x0, x1] = this.parchment(lx, ly, lw, lh, ww);
      g.save(); g.beginPath(); g.rect(x0 + 1, ly + 1, x1 - x0 - 2, lh - 2); g.clip();
      const row = (i, a, b, c) => { const y = ly + 10 + i * 18; if (t < 58 + i * 10) return; D.text(a, lx + 8, y, 'e', { sh: false }); D.text(b, lx + lw - 8, y, c || '1', { a: 'r', sh: false }); D.rect(lx + 8, y + 10, lw - 16, 1, 'G'); };
      row(0, 'TIME LEFT', String(T.left || 0) + 'S', T.left > 10 ? '1' : 'q');
      row(1, 'BELLS RUNG', (T.bells || 0) + '/' + (T.of || 0));
      row(2, 'TIME BONUS', String(T.time), T.time ? 'q' : '9');
      if (t > 88) { const y = ly + 10 + 3 * 18; D.text('LOGS', lx + 8, y, 'e', { sh: false }); for (let i = 0; i < S.R.logs; i++) { D.rect(lx + 48 + i * 6, y - 1, 5, 9, 'f'); D.rect(lx + 49 + i * 6, y - 1, 3, 8, 'd'); D.rect(lx + 49 + i * 6, y - 1, 3, 1, 'G'); } D.rect(lx + 8, y + 10, lw - 16, 1, 'G'); }
      row(4, 'LOGS BONUS', String(T.logs), T.logs ? 'q' : '9');
      if (t > 112) D.text('SCORE ' + D.num(S.score, 7), lx + lw / 2, ly + lh - 14, 'r', { a: 'c', sh: false });
      g.restore();
    }
    // the idol: the piece found on this river flies into place
    if (t > 50) {
      const ix = 194, iy = 160, have = S.idols.slice(); const fresh = T.idol && t < 140; if (fresh) have[S.stage] = 0;
      D.rect(ix - 26, iy - 40, 52, 92, '0'); D.frame(ix - 26, iy - 40, 52, 92, 'n'); K.dith(ix - 25, iy - 39, 50, 90, '2', 8, 0); D.text('IDOL', ix, iy - 34, 'n', { a: 'c', sh: false });
      this.idolArt(ix, iy, have, 2, T.idol ? 0.3 + 0.2 * Math.sin(t / 6) : 0, t);
      if (fresh && t > 100) { const k = K.inn(K.k(t, 100, 140)); D.spr('idol', Math.round(60 + (ix - 65) * k), Math.round(260 + (iy - 265) * k)); }
      if (t > 140 && T.idol && t < 150) K.disc(ix, iy, (t - 140) * 3, 'l');
      D.text(S.idols.filter(Boolean).length + '/5', ix, iy + 38, T.idol ? 'm' : '9', { a: 'c' });
    }
    // Rio and Kiki cheer at the bottom
    if (t > 30) { const jy = Math.abs(Math.sin(t / 10)) * 6; D.spr('rio_cheer', 40, 262 - jy); D.spr('kiki' + ((t >> 3) & 1), 64, 254 + Math.sin(t / 7) * 4); }
  },

  /* ---------------- CONTINUE? ----------------
     The raft is gone: Rio clings to one log in the dark water, the countdown floats on a life ring, Kiki holds on. */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60;
    K.dim(SW, SH, '0', 12, OY, SH);
    this.waterBand(170, SH, t, ['1', 'A', 'z', 'y']);
    for (let i = 0; i < 14; i++) { const x = (i * 53 + t * 0.6) % SW, y = 182 + (i * 37) % 130; D.rect(x, y, 5, 1, 'z'); }
    K.big('CONTINUE?', 120, 40, sty(WATER, { s: 2, a: 'c', fx: i => ({ dy: Math.round(Math.sin(t / 10 + i * 0.6) * 2) }) }));
    // the life ring with the count
    const ry = 110 + Math.round(Math.sin(t / 14) * 3), pop = 1 + (1 - K.out(K.k(f, 0, 0.25))) * 0.25;
    const R = Math.round(30 * pop);
    K.disc(120 + 3, ry + 3, R, '0'); K.disc(120, ry, R, 'p'); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; for (let k = -3; k <= 3; k++) { const aa = a + k * 0.07; K.disc(120 + Math.cos(aa) * (R - 7), ry + Math.sin(aa) * (R - 7), 6, '7'); } }
    K.disc(120, ry, R - 14, '1'); K.ring(120, ry, R, 'r'); K.ring(120, ry, R - 14, 'r');
    K.big(String(n), 120, ry - 10, sty(n <= 3 ? RED : GOLD, { s: 3, a: 'c' }));
    // the story: a piranha more circles Rio's log every second, closing in; from three seconds left a snapper glides in
    const ly = 208 + Math.sin(t / 12) * 2;
    this.piranhas(120, ly + 4, t, Math.min(9, Math.floor(t / 60) + 1), f, 1 - t / 900);
    if (n <= 3) { const ck = K.out(K.k(t, 360, 420)), cx = Math.round(260 - ck * 84); blitRot(crocCanvas(false), cx, ly + 6 + Math.sin(t / 15) * 2, -Math.PI / 2); if ((t >> 2) & 1) { D.px(cx - 14, ly + 4, 'l'); D.px(cx - 14, ly + 9, 'l'); } }
    blitRot(logCanvas(true), 120, ly + 8, Math.PI / 2 + Math.sin(t / 20) * 0.08);
    D.spr('rio_side', 112 + (n <= 3 && (t >> 1) & 1 ? 1 : 0), ly - 14); D.spr('kiki_side', 118, ly - 26 + Math.round(Math.sin(t / 9)));
    if (n <= 3 && t % 60 < 30) D.text(n <= 1 ? 'YIKES!' : '!', 136, ly - 32, 'p', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 100 + i * 20, y = ly + 14; D.rect(x + Math.sin(t / 6 + i) * 3, y, 4, 1, 'x'); }
    // YES / NO
    const sel = S.cs == null ? 0 : S.cs;
    [['YES', 70], ['NO', 170]].forEach(([w, x], i) => { const on = sel === i; if (on) { D.rect(x - 28, 256, 56, 18, '1'); D.frame(x - 28, 256, 56, 18, (t >> 3) & 1 ? 'm' : 'n'); } D.text(w, x, 261, on ? 'm' : '9', { a: 'c' }); if (on) D.text('>', x - 22, 261, 'm'); });
    D.text('CREDIT ' + BB.contN(S), 120, 292, '8', { a: 'c' });
  },

  // piranha fins circling (x, y): n of them, the newest racing in (k 0..1 of its second); r: how wide the ring is (0..1)
  piranhas(x, y, t, n, k, r) {
    for (let i = 0; i < n; i++) {
      const a = t * 0.05 * (i & 1 ? 1 : -1) + i * 0.7, rr = (26 + (i % 3) * 9) * Math.max(0.45, r);
      let px = x + Math.cos(a) * rr * 1.4, py = y + Math.sin(a) * rr * 0.55;
      if (i === n - 1 && k < 0.5) { const q = 1 - k * 2; px += (i & 1 ? 1 : -1) * 140 * q; }
      D.rect(px - 3, py + 2, 7, 1, 'x'); D.rect(px - 1, py - 2, 2, 4, '1'); D.rect(px, py - 3, 2, 5, 'q'); D.px(px + 1, py - 3, 'p');
      D.rect(px - 5 + ((t >> 2) + i & 1), py + 3, 3, 1, 'z');
    }
  },
  /* ---------------- GAME OVER ----------------
     The snapper bites the last log in two, Kiki can't hold Rio up — SPLASH; the words float on the river like loose logs
     and sink one by one, Rio's helmet is left turning in the current with Kiki on it. */
  drawOver() {
    const S = this.S, t = S.t, g = D.g;
    K.dim(SW, SH, '0', 4 + 10 * K.k(t, 0, 40), OY, SH);
    const wl = 176;
    g.save(); g.beginPath(); g.rect(0, OY, SW, SH - OY); g.clip();
    this.waterBand(wl, SH, t, ['1', 'A', 'z', 'y']);
    const word = 'GAME OVER', o = sty(WOOD, { s: 3 }), w = K.w(word, o), x0 = 120 - w / 2;
    for (let i = 0; i < word.length; i++) {
      if (word[i] === ' ') continue;
      const drop = K.out(K.k(t, 4 + i * 5, 26 + i * 5)), sink = K.inn(K.k(t, 150 + i * 14, 230 + i * 14));
      const y = Math.round(-40 + drop * (wl - 16 + 40) + Math.sin(t / 11 + i) * 2 + sink * 40);
      if (drop <= 0) continue;
      g.save(); g.beginPath(); g.rect(0, 0, SW, wl + 2); g.clip();
      K.big(word[i], x0 + i * 24, y, o);
      g.restore();
      // the part under the water, seen through it
      if (y + 24 > wl) { g.save(); g.beginPath(); g.rect(0, wl + 2, SW, 40); g.clip(); g.globalAlpha = 0.35; K.big(word[i], x0 + i * 24, y, o); g.globalAlpha = 1; g.restore(); D.rect(x0 + i * 24 - 2, wl + 1, 28, 1, 'x'); }
      if (sink > 0.2 && sink < 1) for (let b = 0; b < 3; b++) { const by = wl - ((t * 0.8 + b * 9 + i * 5) % 26); K.ring(x0 + i * 24 + 10 + Math.sin(t / 5 + b) * 3, by, 1 + (b & 1), '6'); }
    }
    // the story, the punch line of CONTINUE?: the snapper lunges and bites Rio's last log in two — CHOMP! — Kiki grabs her
    // by the helmet and flaps like mad, but Rio is too heavy: SPLASH. Only the helmet floats on, Kiki riding it
    { const CH = 16, SPL = 64, ly = 250, gz = D.g; gz.save(); gz.translate(120, ly); gz.scale(2, 2); gz.translate(-120, -ly);   // at double size
      if (t < CH) { const cx = Math.round(200 - K.inn(t / CH) * 52); blitRot(crocCanvas(t > 4), cx, ly + 2, -Math.PI / 2); }
      else { const sink = t > 110 ? Math.min(1, (t - 110) / 30) : 0, cx = 148 + Math.sin(t / 20) * 3; if (sink < 1) { blitRot(crocCanvas(false), cx, ly + 2, -Math.PI / 2, { a: 1 - sink }); if (t < 110) { D.g.save(); D.g.beginPath(); D.g.rect(cx - 24, ly - 6, 12, 14); D.g.clip(); blitRot(logCanvas(true), cx - 18, ly + 2, Math.PI / 2 + 0.3); D.g.restore(); if ((t >> 3) & 1) D.text('CRUNCH', cx + 4, ly - 16, 'h', { a: 'c' }); } } }
      // the log: whole, then two halves drifting apart
      const sp = t < CH ? 0 : Math.min(30, (t - CH) * 0.6), g2 = D.g;
      for (const [s0, dx] of [[0, -1], [1, 1]]) { g2.save(); g2.beginPath(); g2.rect(s0 ? 120 : 0, 0, s0 ? SW : 120, SH); g2.clip(); blitRot(logCanvas(true), 120 + dx * sp, ly + 8 + (t >= CH ? dx * Math.sin(t / 9) * 2 : 0), Math.PI / 2 + (t >= CH ? dx * 0.25 : 0)); g2.restore(); if (t >= CH && t < CH + 14) D.text('CHOMP!', 120, ly - 30, '7', { a: 'c' }); }
      if (t < SPL) {
        const lift = t < CH ? 0 : Math.min(20, (t - CH) * 1.4) - Math.max(0, t - CH - 24) * 0.5, ry = ly - 14 - lift, flap = (t >> 1) & 1;
        D.spr('rio_side', 112 + ((t >> 2) & 1), Math.round(ry));
        if (t >= CH) { D.spr('kiki' + flap, 114, Math.round(ry - 14 - flap * 2)); if ((t >> 3) & 1) D.text('FLAP!', 140, Math.round(ry - 20), 'm', { a: 'c' }); }
        else D.spr('kiki_side', 118, ly - 26);
      } else if (t < SPL + 26) { const q = (t - SPL) / 26; K.ring(120, ly + 2, 4 + q * 16, q < 0.5 ? '7' : 'z'); for (let i = 0; i < 6; i++) D.px(120 + Math.cos(i) * q * 18, ly - 8 - Math.sin(q * Math.PI) * 14 + i, '7'); D.text('SPLASH!', 120, ly - 30 - q * 6, 'x', { a: 'c' }); }
      if (t > SPL + 20 && t < SPL + 120) for (let b = 0; b < 3; b++) { const by = ly - ((t * 0.7 + b * 9) % 18); K.ring(120 + Math.sin(t / 5 + b) * 3, by + 6, 1 + (b & 1), '6'); }
      gz.restore();
    }
    // Rio's helmet turning on the water, Kiki perched on it
    if (t > 60) { const hx = 120 + Math.sin(t / 60) * 70, hy = wl + 22 + Math.sin(t / 13) * 2; if (t > 90) D.spr('kiki_side', Math.round(hx - 4), Math.round(hy - 12)); D.rect(hx - 6, hy + 2, 13, 3, 'E'); D.rect(hx - 4, hy - 2, 9, 5, 'D'); D.rect(hx - 4, hy + 1, 9, 1, 'q'); D.rect(hx - 3, hy - 2, 4, 1, '7'); D.rect(hx - 8, hy + 5, 17, 1, 'z'); }
    g.restore();
    if (t > 120) D.text('SCORE ' + D.num(S.score, 7), 120, 300, '7', { a: 'c' });
  },

  /* ---------------- THE END ----------------
     Sunset on the calm river below the falls: the idol whole and shining over the water, the raft drifting home. */
  drawTheEnd() {
    const S = this.S, t = S.t, g = D.g;
    D.clear('0');
    // the sky in bands, dithered between
    const bands = [['v', 0], ['u', 36], ['o', 70], ['n', 100], ['m', 126], ['l', 146]];
    for (let i = 0; i < bands.length; i++) { const [c, y] = bands[i], y1 = i < bands.length - 1 ? bands[i + 1][1] : 170; D.rect(0, y, SW, y1 - y, c); if (i < bands.length - 1) K.dith(0, y1 - 6, SW, 6, bands[i + 1][0], 8, 0); }
    // the sun, half down, and the far hills
    K.disc(120, 146, 30, 'l'); K.disc(120, 146, 24, '7');
    for (let x = 0; x < SW; x++) { const h = 150 + Math.round(Math.sin(x / 23) * 6 + Math.sin(x / 9 + 1) * 3); D.rect(x, h, 1, 170 - h, 'v'); }
    for (const px of [18, 44, 196, 224]) { D.rect(px, 120, 2, 50, '1'); for (let k = 0; k < 5; k++) { const a = -2.6 + k * 0.6; for (let r = 0; r < 14; r++) D.px(px + Math.cos(a) * r, 120 + Math.sin(a) * r * 0.6 + r * r * 0.03, '1'); } }
    // the river with the sun's glitter on it
    D.rect(0, 170, SW, 150, 'H'); K.dith(0, 170, SW, 40, 'u', 6, 0);
    for (let i = 0; i < 26; i++) { const y = 174 + i * 5, w = Math.max(2, 30 - i), x = 120 - w + ((t * 0.3 + i * 7) % 6) - 3; if ((t + i * 3) % 18 < 14) D.rect(x, y, w * 2, 1, i < 8 ? 'l' : 'n'); }
    // the raft, drifting, the two of them
    const rx = 120 + Math.sin(t / 90) * 40, ry = 236 + Math.sin(t / 30) * 1.5;
    blitRot(raftCanvas(6), rx, ry, Math.sin(t / 50) * 0.05);
    D.spr('rio_cheer', rx - 8, ry - 22); D.spr('kiki_side', rx + 8, ry - 30 + Math.round(Math.sin(t / 8) * 2));
    // the idol, whole and shining
    const iy = 96 + Math.sin(t / 40) * 3, all = S.idols.every(Boolean);
    if (t > 40) { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t / 80, r1 = 28 + ((t + i * 4) % 16); D.rect(120 + Math.cos(a) * r1, iy + Math.sin(a) * r1, 2, 2, 'l'); } this.idolArt(120, iy, all ? [1, 1, 1, 1, 1] : S.idols, 2, 0.4 + 0.2 * Math.sin(t / 7), t); }
    K.big('THE END', 120, 18, sty(GOLD, { s: 3, a: 'c', fx: i => { const k = K.k(t, 10 + i * 5, 26 + i * 5); return k <= 0 ? { hide: 1 } : { dy: Math.round(-(1 - K.out(k)) * 20) }; } }));
    if (t > 120) D.text(all ? 'THE GOLDEN IDOL IS WHOLE!' : 'THE RIVER RUNS ON...', 120, 262, all ? 'l' : 'G', { a: 'c' });
    if (t > 160) D.text('SCORE ' + D.num(S.score, 7), 120, 278, '7', { a: 'c' });
    if (t > 200) D.text('THANK YOU FOR PLAYING!', 120, 300, 'm', { a: 'c' });
  },

  /* ---------------- the story (opening and ending) ----------------
     Each panel a small painting over the top 206 px; the words below in a dark panel framed in wood. */
  drawStory() {
    const S = this.S, list = S.mode === 'opening' ? G.OPENING : G.ENDING, pn = list[S.sp], t = S.t, g = D.g;
    D.clear('0');
    g.save(); g.beginPath(); g.rect(0, 0, SW, 208); g.clip(); this.drawStoryArt(pn.sc, t); g.restore();
    // the frame: a wooden bar across, the panel below
    D.rect(0, 206, SW, 6, 'd'); D.rect(0, 206, SW, 1, 'G'); D.rect(0, 211, SW, 1, 'e');
    for (let x = 6; x < SW; x += 38) { D.rect(x, 206, 2, 6, 'e'); D.px(x, 207, 'c'); }
    D.rect(0, 212, SW, 108, '1'); K.dith(0, 212, SW, 108, '0', 6, 0);
    D.rect(4, 216, 2, 100, 'd'); D.rect(SW - 6, 216, 2, 100, 'd');
    let n = Math.floor(t / 2);
    pn.l.forEach((ln, i) => { const v = ln.slice(0, Math.max(0, n)); n -= ln.length; if (v) D.text(v, 14, 224 + i * 14, '7'); });
    if (n > 0 && (t >> 4) & 1) D.text('↓', 222, 296, 'm', { sh: false });
    D.text('START = SKIP', 232, 310, '9', { a: 'r', sh: false });
  },
  // the side view of the raft: log ends in a row, the deck on top. x: middle, y: the waterline
  sideRaft(x, y, n) {
    const w = n * 7; x = Math.round(x - w / 2); y = Math.round(y);
    D.rect(x - 1, y - 9, w + 2, 3, 'f'); D.rect(x - 1, y - 9, w + 2, 1, 'c');
    for (let i = 0; i < n; i++) { const cx = x + i * 7 + 3, cy = y - 3; K.disc(cx, cy, 3.5, 'f'); K.disc(cx, cy, 2.6, 'G'); K.ring(cx, cy, 1.4, 'c'); D.px(cx, cy, 'd'); }
    D.rect(x + 2, y - 9, 2, 9, 'E'); D.rect(x + w - 4, y - 9, 2, 9, 'E');
  },
  // the big catfish from the side, rising out of the water: head at x, its waterline at y; m mouth 0..1, up = how far out
  sideCatfish(x, y, m, up, t) {
    const g = D.g, hy = y - up;
    g.save(); g.beginPath(); g.rect(0, 0, SW, y); g.clip();
    // the head: a great flat dome, the mouth across the front
    for (let k = 0; k < 2; k++) { const c = k ? '3' : '1'; for (let yy = -40; yy <= 20; yy++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (yy / (yy < 0 ? 40 : 24)) ** 2)) * (58 - k * 1)); D.rect(x - w, hy + yy + 40, w * 2 + 1, 1, c); } }
    K.dith(x - 50, hy + 2, 60, 26, '4', 6, 0);
    for (const [dx, dy] of [[-30, 14], [20, 8], [-6, 22], [34, 26], [-40, 32]]) D.rect(x + dx, hy + dy, 4, 2, '2');
    // the mouth
    const mo = Math.round(4 + m * 30), my = hy + 44;
    D.rect(x - 44, my - 2, 88, 4 + mo, '1'); if (mo > 6) { D.rect(x - 40, my, 80, mo, '0'); D.rect(x - 30, my + mo - 6, 60, 6, 'r'); D.rect(x - 40, my, 80, 1, 'q'); }
    // eyes: little and yellow, far apart
    for (const ex of [-36, 36]) { D.rect(x + ex - 3, hy + 22, 7, 6, '1'); D.rect(x + ex - 2, hy + 23, 5, 4, 'm'); D.rect(x + ex, hy + 24, 2, 3, '0'); }
    g.restore();
    // the barbels, curling out over the water
    for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { let px = x + sd * 42, py = my + 2 - k * 6; for (let i = 0; i < 46 - k * 14; i++) { const a = sd * (0.2 + i * 0.05) + Math.sin(t / 12 + i / 6) * 0.2; px += Math.cos(a) * sd; py += Math.sin(a) * 0.9 - 0.2; if (py < y + 4) { D.rect(px, py, 2, 2, '1'); D.px(px, py, '4'); } } }
    // the water breaking round it
    for (let i = -64; i <= 64; i += 3) { const h = 2 + ((i * 7 + (t >> 1)) % 5); D.rect(x + i, y - h, 2, h, (i >> 1) & 1 ? '7' : 'x'); }
  },
  // the river at night / in a storm / at dawn: sky bands from cs, the far bank, the water from ws
  storyBG(cs, ws, t, rain) {
    const hh = 150 / cs.length; cs.forEach((c, i) => { D.rect(0, i * hh, SW, hh + 1, c); if (i < cs.length - 1) K.dith(0, (i + 1) * hh - 5, SW, 5, cs[i + 1], 8, 0); });
    D.rect(0, 150, SW, 60, ws[0]); K.dith(0, 150, SW, 10, ws[1], 8, 0);
    for (let i = 0; i < 24; i++) { const x = (i * 37 + t * (0.3 + (i % 3) * 0.2)) % (SW + 20) - 10, y = 156 + (i * 13) % 50; D.rect(x, y, 5 + (i % 3) * 2, 1, ws[2]); }
    if (rain) for (let i = 0; i < 60; i++) { const x = (i * 97 + t * 3) % 260 - 10, y = (i * 53 + t * 9) % 210; D.rect(x, y, 1, 4, '9'); }
  },
  jungleEdge(y, c) { for (let x = -4; x < SW + 8; x += 9) { const h = 10 + ((x * 7) % 13); K.disc(x, y - h * 0.4, h * 0.6, c); } D.rect(0, y - 2, SW, 4, c); },
  palmSil(x, y, h, c) { for (let i = 0; i < h; i++) D.rect(x + Math.round(Math.sin(i / h * 1.4) * 5), y - i, 2, 1, c); const tx = x + Math.round(Math.sin(1.4) * 5), ty = y - h; for (let k = 0; k < 6; k++) { const a = -2.9 + k * 0.55; for (let r = 0; r < 16; r++) D.px(tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.7 + r * r * 0.035, c); } },
  drawStoryArt(sc, t) {
    const g = D.g;
    if (sc === 'idol') {   // night: the stepped shrine on the bank, the idol glowing on top, torches, the moon on the water
      this.storyBG(['0', '1', 'I', 'H'], ['1', 'A', 'z'], t);
      for (let i = 0; i < 30; i++) { const x = (i * 97 + 13) % SW, y = (i * 61 + 7) % 90; K.alpha(K.pulse(t + i * 41, 90 + (i % 5) * 17, 0.2), () => D.px(x, y, i % 4 ? '6' : '7')); }
      K.disc(196, 34, 13, 'E'); K.disc(193, 31, 11, 'D');
      for (let i = 0; i < 18; i++) if ((t + i * 5) % 30 < 22) D.rect(186 + Math.sin(i + t / 20) * 4, 160 + i * 3, 20 - i, 1, 'E');
      this.jungleEdge(150, 'k'); this.palmSil(20, 150, 46, 'k'); this.palmSil(222, 152, 40, 'k');
      for (let k = 0; k < 5; k++) { const w = 100 - k * 18, y = 146 - k * 14; D.rect(120 - w / 2, y, w, 14, k % 2 ? '9' : '8'); D.rect(120 - w / 2, y, w, 1, '6'); D.rect(120 - w / 2, y + 13, w, 1, '1'); for (let x = 120 - w / 2 + 6; x < 120 + w / 2; x += 12) D.rect(x, y + 4, 1, 9, '9'); }
      D.rect(114, 132, 12, 28, '1'); // the stair
      for (let y = 134; y < 160; y += 3) D.rect(115, y, 10, 1, '9');
      const glow = 0.5 + 0.3 * Math.sin(t / 10); K.dith(84, 40, 72, 60, 'm', Math.round(glow * 5), (t >> 3) & 3);
      this.idolArt(120, 70, [1, 1, 1, 1, 1], 2, 0, t);
      for (const tx of [76, 162]) { D.rect(tx, 118, 2, 14, 'e'); const f = (t >> 2) & 1; D.rect(tx - 1, 113 - f, 4, 5 + f, 'n'); D.rect(tx, 114, 2, 3, 'l'); K.dith(tx - 10, 104, 22, 22, 'n', 3, f); }
      // (the opening, played out — bitbox-spec §2) the river people round the shrine: bowing to the idol in turn, a
      // drummer beating time (BOM BOM), fireflies over the bank, and a canoe gliding past on the calm water
      for (let i = 0; i < 4; i++) { const vx = [80, 98, 142, 160][i], ph = (t / 16 + i) % 4, bw = ph < 1 ? Math.sin(ph * Math.PI) : 0, bow = bw > 0.5, vy = 146, bh = Math.round(11 - bw * 4), hy = Math.round(14 - bw * 5);   // (a smooth bow down and up)
        D.rect(vx - 2, vy - bh, 5, bh, '0'); K.disc(vx, vy - hy, 3, '0'); D.px(vx + (i < 2 ? 2 : -2), vy - hy, 'n'); if (!bow) { D.rect(vx - 4, vy - 10 - Math.sin((t + i * 7) / 8) * 1.5, 2, 5, '0'); D.rect(vx + 3, vy - 10 - Math.sin((t + i * 11) / 8 + 1) * 1.5, 2, 5, '0'); } }
      { const dx = 52, hit = (t % 30) < 4; D.rect(dx - 4, 142, 9, 8, 'e'); D.rect(dx - 4, 142, 9, 1, 'c'); D.rect(dx - 9, 136 + (hit ? 2 : 0), 4, 1, 'k'); if (t > 30) K.pop('BOM', dx, 128, 'n', t % 30, 22, { rise: 5 }); }
      for (let i = 0; i < 10; i++) { const fx = (i * 53 + Math.sin(t / 20 + i) * 10) % SW, fy = 100 + (i * 17) % 40 + Math.sin(t / 13 + i * 2) * 6; K.alpha(K.pulse(t + i * 13, 40 + i * 3, 0), () => D.px(fx, fy, 'h')); }
      { const cx = ((t * 0.5) % (SW + 60)) - 30, cy = 186; D.rect(cx - 14, cy, 28, 3, 'e'); D.rect(cx - 12, cy + 3, 24, 1, 'f'); K.disc(cx, cy - 4, 2, 'k'); D.rect(cx - 1, cy - 2, 3, 3, 'k'); D.rect(cx + 2, cy - 4.5 + Math.sin(t / 10) * 1.5, 1, 10, 'e'); }
    } else if (sc === 'gulp') {   // the storm: the catfish rises, the idol tumbles into its mouth
      this.storyBG(['0', '1', '2', '1'], ['1', '2', '9'], t, true);
      const fl = (t % 140) < 8 && (t % 140) !== 3; if (fl) K.dim(SW, 210, '6', 5, 0, 210);
      if ((t % 140) < 8) { let x = 60, y = 0; for (let i = 0; i < 14; i++) { const nx = x + ((i * 7) % 5 - 2) * 4, ny = y + 8; D.rect(Math.min(x, nx), y, Math.abs(nx - x) + 2, 8, '7'); x = nx; y = ny; } }
      // (the opening, played out) after the gulp it sinks back, and a whirlpool opens where it went down
      const up = 60 * K.out(K.k(t, 10, 70)) - 70 * K.inn(K.k(t, 200, 260)), m = K.k(t, 50, 80) - K.k(t, 150, 170);
      if (up > -10) this.sideCatfish(120, 176, m, Math.max(0, up), t);
      if (t > 190) { const wk = K.k(t, 190, 260); for (let i = 0; i < 30; i++) { const a = i * 0.7 + t / 8, r = (4 + i * 2.2) * wk; D.rect(120 + Math.cos(a) * r, 184 + Math.sin(a) * r * 0.25, 4, 1, i % 3 ? '7' : 'x'); } }
      if (t > 146 && t < 196) K.alpha(K.fa(t, 146, 196, 6), () => K.big('GULP!', 120, 40, sty(GOLD, { s: 3, a: 'c', fx: i => { const kk = K.k(t, 146 + i * 2, 156 + i * 2); return kk <= 0 ? { hide: 1 } : { dy: Math.round((1 - K.back(kk)) * -12) }; } })));
      if (t > 160 && t < 240) K.pop('NOOO!', 40 + Math.sin(t / 3) * 1.5, 136, '7', t - 160, 80, { squash: 1 });
      if (t < 150) { const k = K.k(t, 70, 150), ix = 160 - k * 40, iy = 30 + k * k * 120, a = t / 8; if (k < 0.96) { g.save(); g.translate(ix, iy); g.rotate(a); D.spr('idol', -5, -5); g.restore(); } }
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + t / 30, r = 70 + (i % 3) * 8; D.rect(120 + Math.cos(a) * r, 182 + Math.sin(a) * r * 0.15, 6, 1, '7'); }
    } else if (sc === 'flood') {   // grey morning: the flood comes down the valley from the hills; on the bank a village rings its bell
      this.storyBG(['9', '8', '9', '2'], ['F', 'e', 'E'], t, true);
      // the hills and the valley the river comes down
      for (let x = 0; x < SW; x++) { const h = 40 + Math.sin(x / 31) * 14 + Math.sin(x / 13) * 5 - Math.max(0, 30 - Math.abs(x - 150) * 0.6); D.rect(x, 150 - h, 1, h, x % 3 ? '2' : '3'); }
      // the flood wave: a brown wall with a churning crest, coming nearer (bigger, lower) panel by panel
      const k = K.out(K.k(t, 0, 220)), wy = 124 + k * 18, wh = 16 + k * 40;
      g.save(); g.beginPath(); g.rect(0, 0, SW, 152); g.clip();
      for (let x = 0; x < SW; x++) {
        // the front stands tallest where it bursts out of the valley (x 150) and leans forward, foam pouring off it
        const v = Math.max(0, 1 - Math.abs(x - 150) / 90), top = wy - v * wh + Math.sin(x / 7 + t / 4) * 2 + Math.sin(x / 3 - t / 2);
        D.rect(x, top, 1, 200, 'F'); D.rect(x, top + 5, 1, 4 + v * wh * 0.8, 'e'); if (v > 0.2) D.rect(x, top + 5, 1, 2 + v * 4, 'f');
        D.rect(x, top, 1, 4 + v * 3, 'D'); D.px(x, top + 4 + v * 3, 'E');
        if ((x + t) % 4 === 0) D.px(x, top - 2, 'D'); if ((x * 7 + t) % 13 === 0) D.rect(x, top - 4 - v * 8 - (t + x) % 6, 1, 2, 'D');
        if (v > 0.3 && (x * 5 + t * 2) % 9 === 0) D.rect(x, top + 10 + ((t + x * 3) % (8 + v * 10)), 1, 3, 'E');   // foam streaming down its face
      }
      // spray thrown up off the crest, thickest at the front
      for (let i = 0; i < 16; i++) { const x = 70 + i * 11 + Math.sin(t / 9 + i) * 3, v = Math.max(0, 1 - Math.abs(x - 150) / 90), r = 2 + v * 5 + ((t / 3 + i) % 3); if (v <= 0.1) continue; const y = wy - v * wh - r * 0.6 - ((t + i * 5) % 8) * 0.5; K.disc(x, y, r, i % 3 ? 'E' : 'D'); K.disc(x - 1, y - 1, r * 0.6, 'D'); }
      for (let i = 0; i < 6; i++) { const x = (i * 47 + t * 0.6) % SW, y = wy + 8 + (i % 3) * 6; D.rect(x, y, 9, 2, 'f'); }
      g.restore();
      // the village on its stilts, the bell post, the bell swinging, villagers pointing upriver
      for (let i = 0; i < 2; i++) { const hx = 8 + i * 34, hy = 128 - i * 6; D.rect(hx + 2, hy + 14, 2, 30, 'f'); D.rect(hx + 22, hy + 14, 2, 30, 'f'); D.rect(hx, hy + 4, 26, 12, 'f'); D.rect(hx + 1, hy + 5, 24, 10, 'd'); D.rect(hx + 10, hy + 8, 6, 7, '1'); for (let r = 0; r < 8; r++) D.rect(hx - 3 + r, hy + 4 - r, 32 - r * 2, 1, r % 2 ? 'F' : 'E'); }
      D.rect(84, 92, 3, 70, 'f'); D.rect(84, 92, 1, 70, 'e'); D.rect(76, 90, 26, 3, 'f');
      const sw = Math.sin(t / 5) * 0.6, bx = 96 + Math.sin(sw) * 8, by = 94 + Math.cos(sw) * 10;
      for (let i = 0; i <= 8; i++) D.px(96 + (bx - 96) * i / 8, 93 + (by - 98) * i / 8, 'E'); K.disc(bx, by, 5, '1'); K.disc(bx, by - 1, 4, 'm'); D.rect(bx - 6, by + 2, 13, 3, '1'); D.rect(bx - 5, by + 2, 11, 2, 'n');
      K.alpha(K.pulse(t, 16, 0), () => { for (const [dx, dy] of [[-10, -6], [10, -6], [-12, 0], [12, 0]]) D.px(bx + dx, by + dy, 'l'); });
      if (t > 40 && t < 170) K.alpha(K.fa(t, 40, 170, 8), () => { D.rect(104, 64, 86, 14, '7'); D.frame(104, 64, 86, 14, '1'); D.text('DING DONG!', 147, 67, 'q', { a: 'c', sh: false }); });
      for (let i = 0; i < 3; i++) { const vx = 20 + i * 12, vy = 120 - i * 2, up = 0.5 + 0.5 * Math.sin(t / 5 + i * 2); D.rect(vx, vy - 9, 4, 4, 'r'); D.rect(vx, vy - 5, 4, 6, 'qxg'[i]); D.rect(vx + 4, vy - 7 - up * 2, 4, 1, 'r'); }
    } else if (sc === 'raft') {   // dawn at the jetty: Rio ties the last log, Kiki flaps about
      this.storyBG(['H', 'u', 't', 's'], ['A', 'z', 'y'], t);
      g.save(); g.beginPath(); g.rect(0, 0, SW, 150); g.clip(); K.disc(176, 150, 22, 'm'); K.disc(176, 150, 16, 'l'); g.restore();
      this.jungleEdge(150, 'j'); this.palmSil(14, 150, 50, 'k'); this.palmSil(60, 150, 34, 'k');
      // the jetty
      D.rect(0, 150, 84, 6, 'd'); D.rect(0, 150, 84, 1, 'G'); for (let x = 4; x < 84; x += 16) { D.rect(x, 156, 3, 34, 'e'); D.rect(x, 156, 1, 34, 'd'); }
      for (let i = 0; i < 3; i++) { const bx = 14 + i * 14; D.rect(bx, 142, 10, 8, 'd'); D.rect(bx, 142, 10, 1, 'c'); D.rect(bx + 4, 142, 2, 8, 'e'); }
      // (the opening, played out) the logs roll off the jetty one by one and get lashed on (TUG TUG), then Rio pushes off
      // and the raft swings out into the current and away downriver
      const nl = Math.min(7, 3 + Math.floor(Math.max(0, t - 20) / 24)), go = Math.max(0, t - 200), rx = 130 + Math.sin(t / 30) * 2 + go * go * 0.012, ry = 176 + Math.sin(t / 14);
      if (nl < 7 && t > 20) { const q = ((t - 20) % 24) / 24, lx = 70 + q * (rx - 70 - 20), ly = 146 + q * q * 30; K.disc(lx, ly, 3.5, 'f'); K.disc(lx, ly, 2.6, 'G'); }
      this.sideRaft(rx, ry, nl);
      if (t > 20 && t < 190) K.pop('TUG TUG', rx, ry - 60, 'G', (t - 20) % 24, 22, { rise: 4 });
      g.save(); g.translate(rx - 10, ry - 45); g.scale(2, 2); D.spr(go > 0 ? 'rio_cheer' : 'rio_side', 0, 0); g.restore();
      if (go > 0) { D.rect(rx + 12, ry - 30, 2, 34, 'e'); for (let i = 0; i < 4; i++) D.rect(rx - 40 - i * 10 - (t % 10), ry - 1 + (i & 1), 8, 1, '7'); if (go < 84) K.pop('DOWNRIVER!', rx - 10, ry - 66, 'm', go, 84, { squash: 1 }); }
      const kx = 170 + Math.sin(t / 16) * 14 + Math.max(0, t - 200) ** 2 * 0.012, ky = 80 + Math.sin(t / 7) * 6; D.spr('kiki_side', kx, ky, { flip: Math.cos(t / 16) < 0 });
      if (t > 60 && t < 140) K.alpha(K.fa(t, 60, 140, 8), () => { D.rect(kx - 40, ky - 22, 66, 14, '7'); D.frame(kx - 40, ky - 22, 66, 14, '1'); D.text('SQUAWK!', kx - 7, ky - 19, 'q', { a: 'c', sh: false }); });
    } else if (sc === 'burp') {   // the storm breaks: the catfish's mouth flies open and out shoots the idol
      this.storyBG(['1', '2', '3', '4'], ['A', 'z', 'y'], t);
      const m = K.k(t, 20, 40), up = 40;
      this.sideCatfish(120, 182, m, up, t);
      if (t > 36) { const k = K.out(K.k(t, 36, 90)), iy = 160 - k * 120; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t / 10, r = 10 + (t % 20); if (k > 0.8) D.rect(120 + Math.cos(a) * r, iy + Math.sin(a) * r, 2, 2, i % 2 ? 'l' : '7'); } this.idolArt(120, iy, [1, 1, 1, 1, 1], 2, k > 0.8 ? 0.5 : 0, t); }
      if (t > 30 && t < 90) { const k = K.k(t, 30, 40); K.big('BURP!', 120, 186 - 140 + Math.round((1 - k) * 10), sty(GOLD, { s: 2, a: 'c' })); }
      for (let i = 0; i < 6; i++) { const y = 176 - ((t * 1.5 + i * 17) % 60); K.ring(70 + i * 20 + Math.sin(t / 7 + i) * 3, y, 2 + (i % 2), '6'); }
    } else if (sc === 'calm') {   // sunset, the river still, home
      const bands = ['v', 'u', 'o', 'n', 'm']; this.storyBG(bands, ['H', 'u', 'n'], t);
      g.save(); g.beginPath(); g.rect(0, 0, SW, 150); g.clip(); K.disc(120, 150, 26, 'l'); K.disc(120, 150, 20, '7'); g.restore();
      this.jungleEdge(150, 'v'); this.palmSil(30, 150, 44, '1'); this.palmSil(206, 150, 50, '1');
      for (let i = 0; i < 12; i++) { const w = Math.max(2, 26 - i * 2); if ((t + i * 3) % 18 < 14) D.rect(120 - w, 156 + i * 4, w * 2, 1, 'l'); }
      const rx = 120 + Math.sin(t / 60) * 30;
      this.sideRaft(rx, 186, 6); g.save(); g.translate(rx - 12, 152); D.spr('rio_cheer', 0, 0); g.restore(); D.spr('kiki_side', rx + 6, 146 + Math.round(Math.sin(t / 8) * 2));
      this.idolArt(rx + 22, 170, [1, 1, 1, 1, 1], 1, 0.3, t);
    }
  },

  /* ---------------- out of the game: the cast (a page of field notes), the scores, the mode select, the name entry --- */
  // the title's river, rolling by under a dither of night
  riverBG(t, lv) {
    this.stepTitleRiver(); const cam = 1600 + ((t * 0.8) % 1400), g = D.g;
    g.save(); g.beginPath(); g.rect(0, 0, SW, SH); g.clip();
    V.drawBase(this.titleV, cam, 0, SH, 0); V.drawWater(this.titleV, cam, 0, SH, t, true); V.drawRocks(this.titleV, cam, 0, SH); V.drawBase(this.titleV, cam, 0, SH, 1);
    g.restore(); K.dim(SW, SH, '0', lv == null ? 10 : lv, 0, SH);
  },
  sprAt(name, x, y, sc, o) { const g = D.g; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(sc, sc); D.spr(name, 0, 0, o); g.restore(); },
  drawCast(t) {
    const g = D.g; this.riverBG(t, 12);
    const px = 10, py = 8, pw = 220, ph = 304, ww = pw * K.out(K.k(t, 0, 20));
    const [x0, x1] = this.parchment(px, py, pw, ph, ww); if (t < 20) return;
    g.save(); g.beginPath(); g.rect(x0, py, x1 - x0, ph); g.clip();
    K.big('FIELD NOTES', 120, py + 10, sty(WOOD, { s: 2, a: 'c', sp: -2 }));
    D.rect(px + 12, py + 30, pw - 24, 1, 'c');
    const rows = [
      ['RIO', 'THE RIVER GUIDE', 'q', () => this.sprAt('rio_side', 22, -4, 2)],
      ['KIKI', 'SPOTS DANGER FIRST', 'i', () => this.sprAt('kiki_side', 26, 0, 2, { flip: true })],
      ['SNAPPERS', 'LOGS WITH TEETH', 'j', () => blitRot(crocCanvas(((t >> 4) & 1) === 1), 38, 12, Math.PI / 2)],
      ['PIRANHAS', 'BAT THEM AWAY', 'q', () => this.sprAt('pir' + ((t >> 3) & 1), 22, 6, 2)],
      ['MONKEYS', 'BAT COCONUTS BACK', 'd', () => this.sprAt('monkey' + ((t >> 4) & 1), 24, -2, 2)],
      ['HIPPOS', 'HOP ON = BOUNCE', '9', () => { V.ell(g, 38, 12, 14, 10, '1'); V.ell(g, 38, 11, 13, 9, '9'); V.ell(g, 36, 8, 8, 5, '8'); D.rect(32, 14, 2, 2, '1'); D.rect(42, 14, 2, 2, '1'); D.rect(30, 4, 3, 3, '9'); D.rect(44, 4, 3, 3, '9'); }],
      ['BATS', 'DOWN IN THE CAVE', 'v', () => this.sprAt('bat' + ((t >> 3) & 1), 24, 4, 2)],
    ];
    rows.forEach((r, i) => {
      const at = 24 + i * 22; if (t < at) return; const y = py + 38 + i * 34, k = K.out(K.k(t, at, at + 12));
      g.save(); g.translate(px + Math.round((1 - k) * -40), y); r[3](); g.restore();
      D.text(r[0], px + 64, y + 4, r[2], { sh: false }); D.text(r[1], px + 64, y + 16, 'e', { sh: false });
      if (i < rows.length - 1) for (let x = px + 14; x < px + pw - 14; x += 4) D.px(x, y + 29, 'G');
    });
    if (t > 210) { const st = (t >> 4) & 1; D.frame(px + 30, py + ph - 26, pw - 60, 18, 'q'); D.text('READ THE WATER!', 120, py + ph - 21, st ? 'q' : 'r', { a: 'c', sh: false }); }
    g.restore();
  },
  drawScores(t) {
    const S = this.S, bd = S.board || 'normal', g = D.g; this.riverBG(t, 11);
    const sw = 180, sx = 30, sy = 16 + Math.round((1 - K.out(K.k(t, 0, 18))) * -80);
    for (const rx of [sx + 24, sx + sw - 26]) this.rope(rx, 0, rx, sy + 2);
    this.plank(sx, sy, sw, 40, 11); this.lash(sx + 24, sy, 40); this.lash(sx + sw - 26, sy, 40);
    K.big('BEST 10', 120, sy + 6, sty(WOOD, { s: 2, a: 'c' }));
    D.text(bd.toUpperCase(), 120, sy + 26, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'l', { a: 'c', sh: 'f' });
    const ly = 72, lh = 228, ww = 216 * K.out(K.k(t, 10, 30));
    const [x0, x1] = this.parchment(12, ly, 216, lh, ww); if (t < 30) return;
    g.save(); g.beginPath(); g.rect(x0, ly, x1 - x0, lh); g.clip();
    this.scores(bd).forEach((r, i) => {
      if (t < 30 + i * 6) return; const y = ly + 12 + i * 21, hl = S.hl === r.n + r.s, c = hl ? ((t >> 3) & 1 ? 'q' : 'e') : i < 3 ? ['n', 'd', 'e'][i] : '1';
      if (i < 3) this.idolArt(32, y + 3, [1, 1, 1, 1, 1], 0.5, 0, t);
      D.text(String(i + 1).padStart(2, ' ') + '.', 44, y, c, { sh: false }); D.text(r.n, 82, y, c, { sh: false }); D.text(D.num(r.s, 7), 214, y, c, { a: 'r', sh: false });
      for (let x = 24; x < 216; x += 4) D.px(x, y + 13, 'G');
    });
    g.restore();
  },
  drawSelect() {
    const S = this.S, t = S.t, g = D.g; this.riverBG(t + 300, 9);
    K.big('SELECT', 120, 18, sty(WATER, { s: 3, a: 'c' })); K.big('MODE', 120, 46, sty(WOOD, { s: 2, a: 'c' }));
    const items = [['EASY', 'GENTLE WATER', 'C'], ['NORMAL', 'THE REAL RIVER', 'l'], ['ARCADE', 'NO CONTINUES', 'p'], ['TRAINING', 'LEARN THE RIVER', 'x']];
    items.forEach((it, i) => {
      const on = S.sel === i, y = 82 + i * 50, sw = on ? 200 : 176, sx = 120 - sw / 2 + (on ? Math.round(Math.sin(t / 10) * 2) : 0);
      this.plank(sx, y, sw, 38, 21 + i);
      if (!on) K.dith(sx, y, sw, 38, '1', 8, 0);
      if (on) { D.frame(sx - 2, y - 2, sw + 4, 42, (t >> 3) & 1 ? 'm' : 'n'); blitRot(raftCanvas(3), sx + 18, y + 19, Math.sin(t / 8) * 0.15); D.spr('kiki' + ((t >> 3) & 1), sx + sw - 24, y + 6 + Math.round(Math.sin(t / 6) * 2)); }
      K.big(it[0], 120 + (on ? 6 : 0), y + 6, sty(on ? GOLD : WOOD, { s: 2, a: 'c', sp: it[0].length > 6 ? -2 : 0 }));
      D.text(it[1], 120 + (on ? 6 : 0), y + 26, on ? '7' : 'G', { a: 'c', sh: 'f' });
    });
    D.text('↑↓ SELECT   A START', 120, 296, '8', { a: 'c' });
  },
  drawEntry() {
    const S = this.S, t = S.t, g = D.g; this.riverBG(t, 10);
    K.big('WELL', 120, 22, sty(GOLD, { s: 3, a: 'c' })); K.big('PADDLED!', 120, 50, sty(GOLD, { s: 3, a: 'c', sp: -2, fx: i => ({ dy: Math.round(Math.sin(t / 9 + i * 0.7) * 2) }) }));
    this.parchment(30, 92, 180, 122);
    D.text('SIGN THE LOG BOOK', 120, 102, 'e', { a: 'c', sh: false });
    D.text('SCORE ' + D.num(S.score, 7), 120, 118, 'q', { a: 'c', sh: false });
    for (let i = 0; i < 3; i++) { const x = 84 + i * 28, on = i === S.ni; this.plank(x - 2, 136, 26, 32, 40 + i); K.big(S.name[i], x + 11, 142, sty(on && (t >> 3) & 1 ? GOLD : WOOD, { s: 2, a: 'c' })); if (on) D.rect(x, 172, 22, 2, (t >> 3) & 1 ? 'q' : 'e'); }
    D.text('↑↓ LETTER  A NEXT', 120, 184, 'e', { a: 'c', sh: false }); D.text('B BACK  START DONE', 120, 196, 'e', { a: 'c', sh: false });
    const jy = Math.abs(Math.sin(t / 10)) * 6; this.sprAt('rio_cheer', 104, 230 - jy, 2); this.sprAt('kiki_side', 150, 236 + Math.sin(t / 7) * 4, 2, { flip: true });
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },

  /* ---------------- the logo ----------------
     RAPID in foaming water letters with spray thrown off the top, RAFTERS carved in wood and lashed onto three logs;
     an oar crossed behind. cx, y: the middle of the logo. */
  logo(cx, y) {
    const t = (this.S && this.S.t) || 0;
    // three logs, lashed
    for (let k = 0; k < 3; k++) { const ly = y + 4 + k * 9; D.rect(cx - 92, ly + 2, 184, 8, '0'); D.rect(cx - 94, ly, 188, 8, 'd'); D.rect(cx - 94, ly, 188, 2, 'c'); D.rect(cx - 94, ly + 7, 188, 1, 'e'); for (let x = -86; x < 90; x += 23) D.rect(cx + x + ((k * 9) % 14), ly + 3, 8, 1, 'e'); D.rect(cx - 96, ly, 3, 8, 'G'); D.px(cx - 95, ly + 3, 'c'); D.rect(cx + 93, ly, 3, 8, 'G'); D.px(cx + 94, ly + 4, 'c'); }
    for (const lx of [cx - 74, cx + 72]) for (let i = 0; i < 27; i += 2) D.rect(lx, y + 4 + i, 4, 1, (i >> 1) & 1 ? 'F' : 'E');
    K.big('RAFTERS', cx, y + 7, sty(WOOD, { s: 3, a: 'c', sp: -1 }));
    // RAPID: water, leaning forward, spray off the tops
    K.big('RAPID', cx, y - 38, sty(WATER, { s: 4, a: 'c', ital: 4, sp: -2 }));
    for (let i = 0; i < 10; i++) { const k = ((t * 0.6 + i * 13) % 30) / 30, x = cx - 70 + i * 15 + k * 8, yy = y - 40 - Math.sin(k * Math.PI) * 10; if (k < 0.9) D.rect(x, yy, 2, 1, k < 0.5 ? '7' : 'x'); }
  },
});
})();
