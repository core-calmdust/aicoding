// GHOST TRAIN (PC Engine): the track (rails, ties, trestles) drawn column by column from the ROM's stage data, the
// way the ROM draws it (integer maths only), checked against the browser's own drawing (build/art/track<N>.png).
//   node pcengine/ghost/tools/track-ref.js [stage...]   prints the pixels that differ
'use strict';
const fs = require('fs'), path = require('path');
const { stage } = require('./stage.js');
// the data the ROM gets for a stage's track
function trackData(n) {
  const { L } = stage(n); const Ph = globalThis.GhostPhys;
  const rails = L.rails.map((r, ri) => {
    const x0 = Math.floor(r.x0), x1 = Math.ceil(r.x1);            // drawn for x0 <= wx < x1
    const ys = []; for (let x = x0; x < x1; x++) ys.push(Math.round(Ph.yAt(r, x)));
    const posts = []; for (let wx = Math.ceil(x0 / 32) * 32; wx < x1; wx += 32) posts.push({ wx, y8: Math.round(Ph.yAt(r, wx) * 256), led: wx + 32 < r.x1 });
    const endStub = !Ph.nexts(L, r).length && r.x1 < L.x1 - 1 ? { x: Math.round(r.x1), y: Math.round(r.y1) } : null;
    const startStub = ri && !L.rails.some(q => q !== r && Math.abs(q.x1 - r.x0) < 1.5 && Math.abs(q.y1 - r.y0) < 1.5) ? { x: Math.round(r.x0), y: Math.round(r.y0) } : null;
    return { x0, x1, ys, posts, endStub, startStub };
  });
  return { L, rails, H: L.H };
}
// draw world columns [X, X + 8) into put(x, y, colourIndex) — colours: 0 post0, 1 post1, 2 rail0, 3 rail1, 4 rail2, 5 tie
function drawColumn(D, X, put) {
  const gy = D.H, X1 = X + 8;
  const P = (x, y, c) => { if (x >= X && x < X1 && y >= 0) put(x, y, c); };
  const rnd = (v) => Math.floor((v + 4096) / 8192);   // v in 1/8192 px (8.8 × 32)
  for (const r of D.rails) {
    if (r.x1 + 4 < X || r.x0 - 34 > X1) continue;
    for (let j = 0; j < r.posts.length; j++) {
      const p = r.posts[j]; if (p.wx - 1 >= X1 || p.wx + 31 < X) continue;
      // the post: rows round(y + 3) .. + round(gy - y - 3)
      const top = Math.floor((p.y8 + 3 * 256 + 128) / 256), h = Math.floor(((gy - 3) * 256 - p.y8 + 128) / 256);
      for (let y = top; y < top + h; y++) { P(p.wx - 1, y, 1); P(p.wx, y, 0); P(p.wx + 1, y, 0); }
      if (!p.led) continue;
      const Y = p.y8 * 32, dY = r.posts[j + 1].y8 - p.y8;
      for (let k = 0; ; k++) {
        const a8 = p.y8 + (12 + k * 28) * 256, b8 = r.posts[j + 1].y8 + (12 + k * 28) * 256;
        if (Math.min(a8, b8) > (gy - 4) * 256) break;
        for (let i = 2; i <= 30; i++) { const yy = rnd(Y + dY * i + (12 + 28 * k) * 8192); if (yy < gy) P(p.wx + i, yy, 0); }
        for (let i = 3; i <= 29; i += 2) {
          const ya = rnd(Y + dY * i + (14 + 28 * k) * 8192 + 24 * i * 256), yb = rnd(Y + dY * i + (38 + 28 * k) * 8192 - 24 * i * 256);
          if (ya < gy - 1) P(p.wx + i, ya, 0); if (yb < gy - 1) P(p.wx + i, yb, 0);
        }
      }
    }
    for (let wx = Math.max(r.x0, X); wx < Math.min(r.x1, X1); wx++) {
      const y = r.ys[wx - r.x0];
      P(wx, y - 2, 3); P(wx, y - 1, 2); P(wx, y, 4);
      if ((wx & 7) < 2) { P(wx, y + 1, 5); P(wx, y + 2, 5); }
    }
    if (r.endStub) { const { x, y } = r.endStub; P(x, y - 3, 2); P(x + 1, y - 3, 2); P(x, y - 2, 2); P(x + 1, y - 2, 2); P(x + 1, y - 4, 4); P(x + 2, y - 4, 4); }
    if (r.startStub) { const { x, y } = r.startStub; for (let yy = y - 2; yy <= y; yy++) { P(x - 2, yy, 4); P(x - 1, yy, 4); } }
  }
}
module.exports = { trackData, drawColumn };
if (require.main === module) {
  const { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();
  const list = process.argv.slice(2).map(Number); const ns = list.length ? list : [...Array(16).keys()];
  const { execFileSync } = require('child_process');
  for (const n of ns) {
    const D = trackData(n);
    const info = JSON.parse(fs.readFileSync(path.join(__dirname, `../build/art/track${n}.json`)));
    // /tmp/trk<N>.raw: the ROM's world x (the course's x + 640), for world-preview.py and sweep-bg.py; the browser's
    // drawing (x >= 0) is compared with its part from 640 on
    const W = info.W, H = D.H, WR = W + 640; const buf = Buffer.alloc(WR * H, 255);
    for (let X = -640; X < W; X += 8) drawColumn(D, X, (x, y, c) => { if (y < H && x + 640 >= 0) buf[y * WR + x + 640] = c; });
    fs.writeFileSync(path.join('/tmp', `trk${n}.raw`), buf);
    const sub = Buffer.alloc(W * H); for (let y = 0; y < H; y++) buf.copy(sub, y * W, y * WR + 640, y * WR + 640 + W);
    const raw = path.join('/tmp', `trkc${n}.raw`); fs.writeFileSync(raw, sub);
    const out = execFileSync('python3', [path.join(__dirname, 'track-cmp.py'), String(n), raw, String(W), String(H)]).toString();
    process.stdout.write(out);
  }
}
