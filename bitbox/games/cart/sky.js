/* CART RUSH — the backdrops (claude/bitbox-cart-spec.md §4): what is seen where nothing nearer is drawn. Each is a 360°
   panorama 2304 dots round (2π·f, so it turns at the same rate as the line), painted once on first use with canvas paths
   and ordered dither between the bands, then kept as dots. The horizon is row HOR.
   - sunset: the canyon at sundown (copper hollow's trestle): the low sun, lit cloud banks, mesas and buttes, the mining
     town's headframes far off;  aurora: the glacier at night (the ice shaft's trestles): curtains of green light, stars,
     snow peaks and the moon;  copper / crystal / magma / ice / gold: a cavern's far walls (stalactites, crystal clusters
     glowing, lava falls, golden geode walls and a ruined temple), with what moves in them (live: embers, glints, drips). */
(function () {
'use strict';
const A = window.CartArt, { BP, P, rndOf } = A;
const PW = 2304, PH = 640, HOR = 440;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// the bands over the whole panorama at once, written as dots (fast)
function bandsFast(g, stops) {
  const im = g.getImageData(0, 0, PW, PH), u = new Uint32Array(im.data.buffer);
  const pk = k => A.pack(P[k]);
  for (let s = 0; s < stops.length - 1; s++) {
    const [ya, ca] = stops[s], [yb, cb] = stops[s + 1], va = pk(ca), vb = pk(cb);
    for (let y = ya; y < Math.min(PH, yb); y++) {
      const f = (y - ya) / Math.max(1, yb - ya), o = y * PW;
      for (let x = 0; x < PW; x++) u[o + x] = f > BAY[(y & 3) * 4 + (x & 3)] / 16 ? vb : va;
    }
  }
  g.putImageData(im, 0, 0);
}
// a ridge line across the whole panorama (wraps): base y, amplitude, roughness; fills below it
function ridge(g, rnd, y0, amp, rough, col, light, lightW) {
  const pts = []; let h = 0;
  const n = 96, k = [];
  for (let i = 0; i < n; i++) k.push(rnd());
  for (let x = 0; x <= PW; x += 4) {
    const u = x / PW * n, i = Math.floor(u), f = u - i, a = k[i % n], b = k[(i + 1) % n];
    h = a + (b - a) * (f * f * (3 - 2 * f));
    const y = y0 - h * amp - Math.sin(x * 0.02) * rough * rnd();
    pts.push([x, y]);
  }
  g.beginPath(); g.moveTo(0, PH); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(PW, PH); g.closePath(); g.fillStyle = BP[col]; g.fill();
  if (light) { g.strokeStyle = BP[light]; g.lineWidth = lightW || 2; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y + 1) : g.moveTo(x, y + 1)); g.stroke(); }
  return pts;
}
// a flat-topped mesa / butte silhouette with a lit face and strata
function mesa(g, x, y, w, h, rnd) {
  const top = y - h, cap = w * (0.55 + rnd() * 0.25);
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - cap / 2 - w * 0.06, top + h * 0.28); g.lineTo(x - cap / 2, top); g.lineTo(x + cap / 2, top); g.lineTo(x + cap / 2 + w * 0.05, top + h * 0.25); g.lineTo(x + w / 2, y); g.closePath();
  g.fillStyle = BP.ms1; g.fill();
  // the face lit by the low sun (left), strata lines
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - cap / 2 - w * 0.06, top + h * 0.28); g.lineTo(x - cap / 2, top); g.lineTo(x - cap * 0.1, top); g.lineTo(x - w * 0.12, y); g.closePath(); g.fillStyle = BP.ms3; g.fill();
  g.fillStyle = BP.ms4; g.fillRect(x - cap / 2, top, cap * 0.4, 2);
  for (let k = 1; k < 5; k++) { const yy = top + h * k / 5; g.fillStyle = BP[k & 1 ? 'ms2' : 'ms0']; g.fillRect(x - cap / 2 - w * 0.05 * k / 5, yy, cap * 0.5 + w * 0.1, 1); }
  g.fillStyle = BP.ms0; g.fillRect(x + cap * 0.15, top + 3, 2, h - 3);
}
function cloud(g, x, y, w, h, rnd, body, lit, rim) {
  for (let i = 0; i < 9; i++) { const cx = x + (rnd() - 0.5) * w, cy = y + (rnd() - 0.5) * h * 0.5, rx = w * (0.15 + rnd() * 0.2), ry = h * (0.3 + rnd() * 0.3); g.fillStyle = BP[body]; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 7; i++) { const cx = x + (rnd() - 0.5) * w * 0.9, cy = y + h * 0.25, rx = w * (0.1 + rnd() * 0.18), ry = h * 0.14; g.fillStyle = BP[lit]; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  if (rim) for (let i = 0; i < 5; i++) { const cx = x + (rnd() - 0.5) * w * 0.8; g.fillStyle = BP[rim]; g.fillRect(cx - w * 0.08, y + h * 0.36, w * 0.16, 2); }
}
function stalactites(g, rnd, y0, n, cols, maxL) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * PW, w = 6 + rnd() * 26, l = 20 + rnd() * maxL;
    g.fillStyle = BP[cols[0]]; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x + w / 2, y0); g.lineTo(x + w * 0.1, y0 + l); g.closePath(); g.fill();
    g.fillStyle = BP[cols[1]]; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x - w * 0.1, y0); g.lineTo(x + w * 0.05, y0 + l * 0.95); g.closePath(); g.fill();
  }
}
function stalagmites(g, rnd, y0, n, cols, maxL) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * PW, w = 10 + rnd() * 40, l = 20 + rnd() * maxL;
    g.fillStyle = BP[cols[0]]; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x + w / 2, y0); g.lineTo(x + w * 0.05, y0 - l); g.closePath(); g.fill();
    g.fillStyle = BP[cols[1]]; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x - w * 0.15, y0); g.lineTo(x, y0 - l * 0.96); g.closePath(); g.fill();
  }
}
function crystalCluster(g, x, y, s, rnd, c) {
  const cols = c || ['cr1', 'cr2', 'cr3', 'cr4'];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6, l = s * (0.5 + rnd()), w = s * 0.18;
    const tx = x + Math.cos(a) * l, ty = y + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    g.fillStyle = BP[cols[1]]; g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(x - nx, y - ny); g.lineTo(tx - nx * 0.4, ty - ny * 0.4); g.lineTo(tx + Math.cos(a) * w, ty + Math.sin(a) * w); g.lineTo(tx + nx * 0.4, ty + ny * 0.4); g.closePath(); g.fill();
    g.fillStyle = BP[cols[3]]; g.beginPath(); g.moveTo(x - nx * 0.2, y - ny * 0.2); g.lineTo(x - nx, y - ny); g.lineTo(tx - nx * 0.4, ty - ny * 0.4); g.lineTo(tx + Math.cos(a) * w, ty + Math.sin(a) * w); g.closePath(); g.fill();
  }
}

const MADE = {};
function make(key) {
  const c = A.cv(PW, PH), g = c.getContext('2d'), rnd = rndOf({ sunset: 3, aurora: 5, copper: 7, crystal: 9, magma: 11, ice: 13, gold: 17 }[key] || 1);
  const live = { pts: [], kind: key };
  if (key === 'sunset') {
    bandsFast(g, [[0, 'sk0'], [120, 'sk1'], [230, 'sk2'], [320, 'sk3'], [390, 'sk4'], [432, 'sk5'], [446, 'sk4'], [470, 'ms2'], [PH, 'ms1']]);
    // the sun, low over the far rim, its glow ring
    const sx = 700, sy = 404;
    for (let r = 90; r > 30; r -= 12) { g.fillStyle = BP[r > 66 ? 'sk3' : r > 48 ? 'sk4' : 'sk5']; g.globalAlpha = 0.35; g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = BP.sk6; g.beginPath(); g.arc(sx, sy, 28, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.white; g.beginPath(); g.arc(sx - 4, sy - 4, 16, 0, Math.PI * 2); g.fill();
    // cloud banks lit from below
    for (let i = 0; i < 14; i++) { const x = rnd() * PW, y = 150 + rnd() * 200, w = 160 + rnd() * 260; cloud(g, x, y, w, 40 + rnd() * 30, rnd, y > 280 ? 'sk3' : 'sk2', y > 280 ? 'sk4' : 'sk3', 'sk5'); }
    for (let i = 0; i < 40; i++) { g.fillStyle = BP.sk5; g.fillRect(rnd() * PW, 330 + rnd() * 90, 30 + rnd() * 80, 1); }
    // far ridge, mesas, near ridge
    ridge(g, rnd, 432, 40, 6, 'sk2', 'sk3');
    for (let i = 0; i < 16; i++) mesa(g, rnd() * PW, 446, 60 + rnd() * 160, 40 + rnd() * 70, rnd);
    // the mining town far off: headframes with a light or two
    for (let i = 0; i < 4; i++) { const x = 1100 + i * 260 + rnd() * 80, y = 444; g.fillStyle = BP.ms0; g.fillRect(x - 10, y - 46, 3, 46); g.fillRect(x + 10, y - 46, 3, 46); g.fillRect(x - 12, y - 48, 27, 3); g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 1, y - 46); g.lineTo(x + 12, y); g.strokeStyle = BP.ms0; g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.arc(x + 1, y - 52, 7, 0, Math.PI * 2); g.stroke(); for (let k = 0; k < 6; k++) g.fillRect(x - 30 + k * 9, y - 8 - (k % 3) * 3, 8, 8 + (k % 3) * 3); live.pts.push({ x: x - 24 + (i * 7) % 30, y: y - 6, col: BP.f4, r: 3, a: 0.6 }); }
    ridge(g, rnd, 470, 26, 4, 'ms1', 'ms2');
    // birds
    for (let i = 0; i < 12; i++) { const x = rnd() * PW, y = 220 + rnd() * 120; g.strokeStyle = BP.sk1; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x, y + 3); g.lineTo(x + 5, y); g.stroke(); }
  } else if (key === 'aurora') {
    bandsFast(g, [[0, 'nt0'], [180, 'nt1'], [340, 'nt2'], [430, 'nt3'], [446, 'ic1'], [PH, 'nt1']]);
    for (let i = 0; i < 900; i++) { g.fillStyle = BP[rnd() < 0.85 ? 'gy2' : 'white']; g.fillRect(rnd() * PW, rnd() * 400, 1, 1); }
    // the aurora curtains: soft vertical streaks along a wave
    for (let band = 0; band < 3; band++) {
      const y0 = 90 + band * 50, amp = 40 + band * 10, ph = rnd() * 6;
      for (let x = 0; x < PW; x += 2) {
        const yy = y0 + Math.sin(x * 0.004 + ph) * amp + Math.sin(x * 0.013) * 12, l = 60 + Math.sin(x * 0.02 + ph) * 30 + rnd() * 20;
        const f = 0.5 + 0.5 * Math.sin(x * 0.006 + band);
        g.globalAlpha = 0.18 + f * 0.25; g.fillStyle = BP[band === 1 ? 'au2' : 'au1']; g.fillRect(x, yy, 2, l);
        g.globalAlpha = 0.1 + f * 0.2; g.fillStyle = BP.au3; g.fillRect(x, yy + l * 0.8, 2, l * 0.15);
      }
    }
    g.globalAlpha = 1;
    // the moon
    g.fillStyle = BP.ic5; g.beginPath(); g.arc(1500, 120, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.ic3; g.beginPath(); g.arc(1494, 116, 5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(1506, 128, 3, 0, Math.PI * 2); g.fill();
    // snow peaks: dark faces, moonlit snow on the left slopes
    for (let layer = 0; layer < 2; layer++) {
      const pts = ridge(g, rnd, 446 - layer * 0, 120 - layer * 50, 10, layer ? 'ic0' : 'nt2', layer ? 'ic3' : 'ic2', 2);
      for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i], [x0, y0] = pts[i - 1]; if (y < y0 && rnd() < 0.7) { g.fillStyle = BP[layer ? 'ic4' : 'ic2']; g.fillRect(x, y + 1, 4, 3 + rnd() * 10); } void x0; }
    }
    // pines on the near snow
    for (let i = 0; i < 160; i++) { const x = rnd() * PW, y = 452 + rnd() * 10, h = 8 + rnd() * 14; g.fillStyle = BP.gr0; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.35, y); g.lineTo(x + h * 0.35, y); g.closePath(); g.fill(); g.fillStyle = BP.ic3; g.fillRect(x - 1, y - h + 2, 2, 2); }
  } else {
    // a cavern's far side: dark at the top (the roof), stalactites hanging, the far wall with its features, mist low
    const th = {
      copper: { b: ['ink', 'rk0', 'rk1', 'rk1', 'rk0'], st: ['rk1', 'rk2'], wall: ['rk1', 'rk2', 'rk3'], mist: 'rk2', glint: ['cu3', 'f4'] },
      crystal: { b: ['ink', 'nt0', 'nt1', 'cr0', 'nt0'], st: ['nt1', 'nt2'], wall: ['nt1', 'nt2', 'cr0'], mist: 'cr1', glint: ['cr4', 'vi4'] },
      magma: { b: ['ink', 'rk0', 'ms0', 'f0', 'rk0'], st: ['rk0', 'ms0'], wall: ['rk0', 'ms0', 'rk1'], mist: 'f1', glint: ['f3', 'f4'] },
      ice: { b: ['ink', 'nt0', 'nt1', 'ic0', 'nt0'], st: ['ic0', 'ic1'], wall: ['ic0', 'ic1', 'nt2'], mist: 'ic1', glint: ['ic4', 'ic5'] },
      gold: { b: ['ink', 'rk0', 'rk1', 'gd0', 'rk1'], st: ['rk1', 'rk2'], wall: ['rk1', 'rk2', 'gd0'], mist: 'gd0', glint: ['gd3', 'gd4'] },
    }[key] || {};
    bandsFast(g, [[0, th.b[0]], [140, th.b[1]], [320, th.b[2]], [430, th.b[3]], [470, th.b[4]], [PH, th.b[4]]]);
    // far wall: two ridges of rock rising from the mist, pillars joining roof and floor
    ridge(g, rnd, 470, 140, 12, th.wall[0], th.wall[1]);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * PW, w = 30 + rnd() * 60;
      g.fillStyle = BP[th.wall[0]]; g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * 0.2, 250, x - w * 0.7, 470); g.lineTo(x + w * 0.7, 470); g.quadraticCurveTo(x + w * 0.2, 250, x + w, 0); g.closePath(); g.fill();
      g.fillStyle = BP[th.wall[1]]; g.fillRect(x - w * 0.35, 120, 3, 300);
    }
    stalactites(g, rnd, 0, 220, th.st, 130);
    ridge(g, rnd, 482, 60, 8, th.wall[1], th.wall[2]);
    stalagmites(g, rnd, 486, 120, [th.wall[0], th.wall[2]], 80);
    if (key === 'crystal') {
      for (let i = 0; i < 46; i++) { const x = rnd() * PW, y = 300 + rnd() * 170; crystalCluster(g, x, y, 14 + rnd() * 30, rnd, rnd() < 0.5 ? ['cr1', 'cr2', 'cr3', 'cr4'] : ['vi1', 'vi2', 'vi3', 'vi4']); live.pts.push({ x, y: y - 14, col: rnd() < 0.5 ? BP.cr3 : BP.vi3, r: 10 + rnd() * 16, a: 0.4, tw: 1 }); }
      for (let i = 0; i < 30; i++) { const x = rnd() * PW, y = 20 + rnd() * 80; crystalCluster(g, x, y, 10 + rnd() * 16, rnd); live.pts.push({ x, y, col: BP.cr4, r: 8, a: 0.35, tw: 1 }); }
    }
    if (key === 'magma') {
      // lava falls pouring from the far wall into the glow below
      for (let i = 0; i < 9; i++) { const x = 100 + i * 250 + rnd() * 80, y0 = 160 + rnd() * 120, w = 8 + rnd() * 14; for (let y = y0; y < 480; y++) { g.fillStyle = BP[(y + x) % 7 < 2 ? 'f4' : 'f2']; g.fillRect(x - w / 2 + Math.sin(y * 0.05) * 2, y, w, 1); } live.pts.push({ x, y: 470, col: BP.f3, r: 40, a: 0.5 }, { x, y: y0 + 40, col: BP.f2, r: 18, a: 0.4 }); live.falls = (live.falls || []).concat([{ x, y0, w }]); }
      g.fillStyle = BP.f1; g.fillRect(0, 478, PW, 6); g.fillStyle = BP.f2; for (let x = 0; x < PW; x += 3) if (rnd() < 0.4) g.fillRect(x, 478 + (rnd() * 5 | 0), 3, 1);
    }
    if (key === 'ice') {
      for (let i = 0; i < 60; i++) { const x = rnd() * PW, l = 40 + rnd() * 120; g.fillStyle = BP.ic2; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x, l); g.fill(); g.fillStyle = BP.ic4; g.fillRect(x - 3, 0, 2, l * 0.7); }
      for (let i = 0; i < 12; i++) { const x = rnd() * PW; for (let y = 100; y < 470; y += 2) { g.fillStyle = BP[(y >> 3) & 1 ? 'ic3' : 'ic2']; g.fillRect(x + Math.sin(y * 0.05) * 3, y, 10, 2); } }
    }
    if (key === 'gold') {
      // the ruined temple carved into the far wall, light falling from a crack in the roof
      for (let i = 0; i < 3; i++) {
        const cx = 300 + i * 780, by = 470;
        g.fillStyle = BP.rk2; g.fillRect(cx - 150, by - 40, 300, 40); g.fillStyle = BP.gd0; g.fillRect(cx - 150, by - 40, 300, 3);
        for (let k = 0; k < 6; k++) { const x = cx - 125 + k * 50; g.fillStyle = BP.rk3; g.fillRect(x - 9, by - 200, 18, 160); g.fillStyle = BP.gd1; g.fillRect(x - 9, by - 200, 4, 160); g.fillStyle = BP.rk2; g.fillRect(x - 13, by - 210, 26, 12); g.fillRect(x - 13, by - 48, 26, 10); if (k === 2) { g.fillStyle = BP.rk1; g.fillRect(x - 9, by - 120, 18, 80); } }
        g.fillStyle = BP.rk3; g.beginPath(); g.moveTo(cx - 160, by - 210); g.lineTo(cx, by - 270); g.lineTo(cx + 160, by - 210); g.closePath(); g.fill(); g.fillStyle = BP.gd2; g.beginPath(); g.moveTo(cx - 20, by - 236); g.lineTo(cx, by - 256); g.lineTo(cx + 20, by - 236); g.closePath(); g.fill();
        live.pts.push({ x: cx, y: by - 246, col: BP.gd3, r: 24, a: 0.5 });
      }
      for (let i = 0; i < 400; i++) { g.fillStyle = BP[rnd() < 0.5 ? 'gd2' : 'gd3']; g.fillRect(rnd() * PW, 200 + rnd() * 270, 2, 2); }
      for (let i = 0; i < 5; i++) { const x = rnd() * PW; g.globalAlpha = 0.12; g.fillStyle = BP.gd4; g.beginPath(); g.moveTo(x - 20, 0); g.lineTo(x + 20, 0); g.lineTo(x + 120, 470); g.lineTo(x + 40, 470); g.closePath(); g.fill(); g.globalAlpha = 1; }
    }
    if (key === 'copper') {
      // old workings on the far wall: scaffolds and ladders, a lantern here and there
      for (let i = 0; i < 10; i++) { const x = rnd() * PW, y = 300 + rnd() * 120; g.strokeStyle = BP.wd1; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(x + k * 14, y); g.lineTo(x + k * 14, y + 60); } g.moveTo(x - 2, y + 4); g.lineTo(x + 44, y + 4); g.moveTo(x - 2, y + 34); g.lineTo(x + 44, y + 34); g.stroke(); g.fillStyle = BP.f4; g.fillRect(x + 20, y - 2, 3, 4); live.pts.push({ x: x + 21, y, col: BP.f3, r: 10, a: 0.55 }); }
      for (let i = 0; i < 160; i++) { g.fillStyle = BP[rnd() < 0.5 ? 'cu2' : 'vd2']; g.fillRect(rnd() * PW, 180 + rnd() * 290, 2, 2); }
    }
    // the mist over the far floor
    for (let y = 440; y < 500; y++) { g.globalAlpha = 0.05 + 0.25 * (1 - Math.abs(y - 470) / 30); g.fillStyle = BP[th.mist]; g.fillRect(0, y, PW, 1); }
    g.globalAlpha = 1;
    for (let i = 0; i < 260; i++) { g.fillStyle = BP[th.glint[(rnd() * 2) | 0]]; g.fillRect(rnd() * PW, 60 + rnd() * 420, 1, 1); }
  }
  const d = new Uint32Array(g.getImageData(0, 0, PW, PH).data.buffer.slice(0));
  for (let i = 0; i < d.length; i++) d[i] = (d[i] | 0xff000000) >>> 0;
  return { w: PW, h: PH, hor: HOR, d, live: liveFor(live) };
}
const sxOf = (px, off, BW) => { let x = px - off + BW / 2; x = ((x % PW) + PW) % PW; if (x > BW + 200) x -= PW; return x; };
// what moves in a backdrop: glows on its lamps and crystals, embers rising over the lava, stars twinkling
function liveFor(L) {
  return (u32, kb, BW, BH, off, dy, t, glows) => {
    for (const p of L.pts) {
      const x = sxOf(p.x, off, BW); if (x < -p.r || x > BW + p.r) continue;
      const y = p.y + dy; if (y < -40 || y > BH + 40) continue;
      const q = (y | 0) * BW + (x | 0); if (q >= 0 && q < BW * BH && kb[q]) continue;
      glows.push({ x, y, r: p.r, col: p.col, a: p.a * (p.tw ? 0.7 + 0.3 * Math.sin(t * 0.05 + p.x) : 1), k: 65000 });
    }
    if (L.kind === 'magma') {
      for (let n = 0; n < 40; n++) {
        let h = Math.imul(n + 1, 2654435761) >>> 0; const rr = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
        const px = rr() * PW, sp = 0.4 + rr() * 0.8, yy = 470 - ((t * sp + rr() * 400) % 400) + dy, x = sxOf(px + Math.sin(t * 0.02 + n) * 10, off, BW);
        if (x < 0 || x >= BW || yy < 0 || yy >= BH) continue; const q = (yy | 0) * BW + (x | 0); if (kb[q]) continue;
        u32[q] = 0xff2a9cff; if (x + 1 < BW) u32[q + 1] = 0xff1c64e2;
      }
    }
    if (L.kind === 'aurora' || L.kind === 'sunset') {
      let s = (t * 2654435761) >>> 0;
      for (let n = 0; n < 5; n++) { s = (s * 1103515245 + 12345) >>> 0; const x = s % BW; s = (s * 1103515245 + 12345) >>> 0; const y = s % Math.max(1, (dy + 300) | 0); const q = y * BW + x; if (y > 0 && x > 0 && x < BW - 1 && y < BH - 1 && !kb[q]) { u32[q] = 0xffffffff; u32[q - 1] = u32[q + 1] = u32[q - BW] = u32[q + BW] = 0xffd6c4b9; } }
    }
  };
}
function pano(key) {
  if (!key || key === 'dark') return null;
  if (key === 'dawn') key = 'gold';
  return MADE[key] || (MADE[key] = make(key));
}
window.CartSky = { pano, PW, PH, HOR };
})();
