/* =====================================================================
   消えた所蔵品 The Missing Exhibit (deduction/vanished/, 2026-12-08) — the museum as a model: nine rooms round the great hall,
   seen from above with the ceiling taken off. The 2D page's board is this model drawn straight from above
   (deduction/vanished/tools/board.html → deduction/vanished/img/board.webp); the 3D table shows it as the game's showcase (the game itself is
   played on its own page).
     0 図書室 library  · 1 地図の間 maps   · 2 館長室 office
     3 喫茶室 cafe     · 4 大ホール hall   · 5 中庭 garden
     6 収蔵庫 vault    · 7 修復工房 workshop · 8 ミュージアムショップ shop
   Doors between neighbouring rooms; two secret passages (trapdoors) join opposite corners: library ↔ shop, office ↔ vault.
   In the great hall: the empty plinth behind the velvet ropes, where the treasure stood.
   Registers into Table3D:
     Table3D.MODELS.vanished(live)   the museum (the detectives' pawns standing about unless live)
     Table3D.vanished = { museum() → Group, center(r) → [x, z], S (room size), PITCH, TOP (floor height), pawn(hex) }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const S = 4.2, WT = .26, WH = .78, TOP = .34, PITCH = S + WT, HALF = 1.5 * S + 2 * WT, BASE = .55;
  const DOOR = 1.36;
  const center = r => [((r % 3) - 1) * PITCH, (((r / 3) | 0) - 1) * PITCH];
  const M = o => X.M(Object.assign({}, o));
  const mesh = (g, m, x, y, z) => X.mesh(g, m, x, y, z);
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const box = (w, h, d, m, x, y, z, ry) => { const o = mesh(new (T().BoxGeometry)(w, h, d), m, x, y + h / 2, z); if (ry) o.rotation.y = ry; return o; };
  const cyl = (r0, r1, h, m, x, y, z, seg) => mesh(new (T().CylinderGeometry)(r0, r1, h, seg || 24), m, x, y + h / 2, z);
  const sph = (r, m, x, y, z, sx, sy, sz) => { const o = mesh(new (T().SphereGeometry)(r, 20, 14), m, x, y, z); if (sx) o.scale.set(sx, sy, sz); return o; };
  const rbox = (w, h, d, r, m, x, y, z) => { const o = mesh(X.RB(w, h, d, r, 3), m, x, y + h / 2, z); return o; };
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tex = (key, w, h, draw) => { const t = X.canvasTex('vn' + key, SZ(w), SZ(h), draw); return t; };
  const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a})`;
  // speckle noise over a canvas (dust, pores, wear)
  function grit(g, W, H, n, a, light) { for (let i = 0; i < n; i++) { const v = light ? 255 : 0; g.fillStyle = rgba(v, v, v, a * rnd()); g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); } }
  function vignette(g, W, H, a) { const gr = g.createRadialGradient(W / 2, H / 2, W * .2, W / 2, H / 2, W * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, rgba(0, 0, 0, a)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

  /* ---------------- floors (one picture per room, 4.2 units square) ---------------- */
  const FLOOR = {
    library(g, W) {   // dark oak parquet in a basket weave (squares of four strips, turned in turn)
      g.fillStyle = '#3a2212'; g.fillRect(0, 0, W, W);
      const n = 8, u = W / n, k = 4, b = u / k;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const turn = (x + y) % 2;
        for (let i = 0; i < k; i++) { const c = 70 + rnd() * 26 | 0; g.fillStyle = `rgb(${c + 30},${c - 2},${c - 30})`;
          const px = x * u + (turn ? 0 : i * b), py = y * u + (turn ? i * b : 0), pw = turn ? u : b, ph = turn ? b : u;
          g.fillRect(px + 1, py + 1, pw - 2, ph - 2);
          for (let s2 = 0; s2 < 6; s2++) { g.fillStyle = rgba(30, 14, 4, .1 + rnd() * .12); if (turn) g.fillRect(px, py + rnd() * ph, pw, 1); else g.fillRect(px + rnd() * pw, py, 1, ph); } }
      }
      grit(g, W, W, 1500, .12);
      // a deep green rug with a gold border under the reading table
      const x0 = W * .3, y0 = W * .3, w = W * .62, h = W * .5;
      g.fillStyle = '#183a2a'; g.fillRect(x0, y0, w, h); g.strokeStyle = '#c8a050'; g.lineWidth = W * .008; g.strokeRect(x0 + W * .025, y0 + W * .025, w - W * .05, h - W * .05);
      g.strokeStyle = '#6a1a1a'; g.lineWidth = W * .018; g.strokeRect(x0 + W * .05, y0 + W * .05, w - W * .1, h - W * .1);
      for (let i = 0; i < 3000; i++) { g.fillStyle = rgba(0, 0, 0, .1); g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2, 2); }
      g.fillStyle = '#e8dcc0'; for (let i = 0; i < 20; i++) { g.fillRect(x0 + i * w / 20, y0 - W * .015, 2, W * .015); g.fillRect(x0 + i * w / 20, y0 + h, 2, W * .015); }
      vignette(g, W, W, .35);
    },
    maps(g, W) {   // deep blue carpet with a compass rose woven in
      g.fillStyle = '#1d2c55'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 9000; i++) { g.fillStyle = rgba(rnd() < .5 ? 10 : 70, rnd() < .5 ? 20 : 90, rnd() < .5 ? 60 : 150, .12); g.fillRect(rnd() * W, rnd() * W, 2, 2); }
      const c = W / 2, R = W * .36;
      g.strokeStyle = '#c9a85a'; g.lineWidth = W * .006; g.beginPath(); g.arc(c, c, R, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, R * .86, 0, 7); g.stroke();
      for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * R * .86, c + Math.sin(a) * R * .86); g.lineTo(c + Math.cos(a) * R * (i % 4 ? .92 : .98), c + Math.sin(a) * R * (i % 4 ? .92 : .98)); g.stroke(); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, l = i % 2 ? R * .5 : R * .8;
        g.fillStyle = i % 2 ? '#8a7440' : '#d8bc72'; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a + .2) * R * .16, c + Math.sin(a + .2) * R * .16); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.closePath(); g.fill();
        g.fillStyle = i % 2 ? '#5e4e2a' : '#a88c48'; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a - .2) * R * .16, c + Math.sin(a - .2) * R * .16); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.closePath(); g.fill(); }
      g.strokeStyle = '#b8984e'; g.lineWidth = W * .012; g.strokeRect(W * .05, W * .05, W * .9, W * .9);
      vignette(g, W, W, .45);
    },
    office(g, W) {   // walnut boards, a red and indigo rug
      g.fillStyle = '#3a2214'; g.fillRect(0, 0, W, W);
      const n = 12; for (let i = 0; i < n; i++) { const c = 54 + rnd() * 22 | 0; g.fillStyle = `rgb(${c + 20},${c - 6},${c - 26})`; g.fillRect(0, i * W / n + 1, W, W / n - 2);
        for (let k = 0; k < 8; k++) { g.fillStyle = rgba(20, 8, 2, .15); g.fillRect(0, i * W / n + rnd() * W / n, W, 1); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(rnd() * W, i * W / n, 2, W / n); }
      const x0 = W * .14, y0 = W * .2, w = W * .72, h = W * .62;
      g.fillStyle = '#7e1a1e'; g.fillRect(x0, y0, w, h);
      g.strokeStyle = '#1e2350'; g.lineWidth = W * .03; g.strokeRect(x0 + W * .03, y0 + W * .03, w - W * .06, h - W * .06);
      g.strokeStyle = '#d8b46a'; g.lineWidth = W * .006; g.strokeRect(x0 + W * .055, y0 + W * .055, w - W * .11, h - W * .11);
      g.fillStyle = '#1e2350'; g.beginPath(); g.ellipse(x0 + w / 2, y0 + h / 2, w * .2, h * .2, 0, 0, 7); g.fill();
      g.fillStyle = '#d8b46a'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.ellipse(x0 + w / 2 + Math.cos(a) * w * .12, y0 + h / 2 + Math.sin(a) * h * .12, w * .03, h * .015, a, 0, 7); g.fill(); }
      for (let i = 0; i < 4000; i++) { g.fillStyle = rgba(0, 0, 0, .08); g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2, 2); }
      g.fillStyle = '#e8dcc0'; for (let i = 0; i < 22; i++) { g.fillRect(x0 - W * .02, y0 + i * h / 22, W * .02, 2); g.fillRect(x0 + w, y0 + i * h / 22, W * .02, 2); }
      vignette(g, W, W, .3);
    },
    cafe(g, W) {   // black and white checker tiles
      const n = 10, u = W / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const b = (x + y) % 2; const c = b ? 34 + rnd() * 10 : 226 + rnd() * 14; g.fillStyle = `rgb(${c},${c - (b ? 0 : 4)},${c - (b ? 0 : 10)})`; g.fillRect(x * u, y * u, u, u); }
      g.strokeStyle = 'rgba(120,110,100,.5)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, W); g.stroke(); g.beginPath(); g.moveTo(0, i * u); g.lineTo(W, i * u); g.stroke(); }
      grit(g, W, W, 2500, .1); vignette(g, W, W, .28);
    },
    hall(g, W) {   // polished marble, a star inlaid round the plinth
      g.fillStyle = '#ece6da'; g.fillRect(0, 0, W, W);
      for (let k = 0; k < 40; k++) { g.strokeStyle = rgba(150, 140, 130, .08 + rnd() * .12); g.lineWidth = 1 + rnd() * 2; g.beginPath(); let x = rnd() * W, y = rnd() * W; g.moveTo(x, y); for (let i = 0; i < 12; i++) { x += (rnd() - .4) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
      const n = 6, u = W / n; g.strokeStyle = 'rgba(150,140,128,.55)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, W); g.stroke(); g.beginPath(); g.moveTo(0, i * u); g.lineTo(W, i * u); g.stroke(); }
      const c = W / 2, R = W * .42;
      g.fillStyle = '#2a2f3a'; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
      g.fillStyle = '#ece6da'; g.beginPath(); g.arc(c, c, R * .93, 0, 7); g.fill();
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, l = i % 2 ? R * .62 : R * .9; g.fillStyle = i % 4 === 0 ? '#7a1f26' : i % 2 ? '#c6a35a' : '#2a2f3a';
        g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a + .19) * R * .28, c + Math.sin(a + .19) * R * .28); g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); g.lineTo(c + Math.cos(a - .19) * R * .28, c + Math.sin(a - .19) * R * .28); g.closePath(); g.fill(); }
      g.fillStyle = '#d8d0c0'; g.beginPath(); g.arc(c, c, R * .3, 0, 7); g.fill();
      g.strokeStyle = '#c6a35a'; g.lineWidth = W * .006; g.beginPath(); g.arc(c, c, R * .3, 0, 7); g.stroke();
      const gr = g.createRadialGradient(c * .7, c * .6, 0, c, c, W * .8); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    },
    garden(g, W) {   // lawn, a gravel cross path
      g.fillStyle = '#3f6e2c'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 22000; i++) { const v = rnd(); g.fillStyle = v < .5 ? rgba(30, 70, 20, .35) : rgba(130, 180, 80, .25); g.fillRect(rnd() * W, rnd() * W, 1.5, 3); }
      const p = W * .16; g.fillStyle = '#c9b48e'; g.fillRect(W / 2 - p / 2, 0, p, W); g.fillRect(0, W / 2 - p / 2, W, p);
      g.beginPath(); g.arc(W / 2, W / 2, W * .22, 0, 7); g.fill();
      for (let i = 0; i < 9000; i++) { const x = rnd() * W, y = rnd() * W; if (Math.abs(x - W / 2) < p / 2 || Math.abs(y - W / 2) < p / 2 || Math.hypot(x - W / 2, y - W / 2) < W * .22) { g.fillStyle = rnd() < .5 ? 'rgba(90,76,56,.45)' : 'rgba(250,240,220,.4)'; g.fillRect(x, y, 2, 2); } }
      g.strokeStyle = 'rgba(70,58,40,.6)'; g.lineWidth = 3; g.strokeRect(W / 2 - p / 2, 0, p, W); g.strokeRect(0, W / 2 - p / 2, W, p);
      vignette(g, W, W, .3);
    },
    vault(g, W) {   // sealed concrete, yellow aisle lines
      g.fillStyle = '#8c8c88'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 30; i++) { const gr = g.createRadialGradient(rnd() * W, rnd() * W, 0, rnd() * W, rnd() * W, W * .3); gr.addColorStop(0, rgba(60, 60, 55, .12)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
      grit(g, W, W, 9000, .18); grit(g, W, W, 4000, .12, true);
      g.strokeStyle = 'rgba(60,60,58,.5)'; g.lineWidth = 2; [W / 3, 2 * W / 3].forEach(v => { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, W); g.stroke(); g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke(); });
      g.fillStyle = '#d8b028'; g.fillRect(W * .44, 0, W * .02, W); g.fillRect(W * .54, 0, W * .02, W);
      for (let y = 0; y < W; y += W / 10) { g.save(); g.translate(W * .5, y); g.fillStyle = '#d8b028'; g.beginPath(); g.moveTo(-W * .02, 0); g.lineTo(W * .02, W * .03); g.lineTo(-W * .02, W * .06); g.fill(); g.restore(); }
      vignette(g, W, W, .3);
    },
    workshop(g, W) {   // pale maple strips
      g.fillStyle = '#c8a678'; g.fillRect(0, 0, W, W);
      const n = 16; for (let i = 0; i < n; i++) { const c = 180 + rnd() * 30 | 0; g.fillStyle = `rgb(${c + 10},${c - 22},${c - 70})`; g.fillRect(i * W / n + 1, 0, W / n - 2, W);
        for (let k = 0; k < 10; k++) { g.fillStyle = rgba(120, 80, 40, .12); g.fillRect(i * W / n + rnd() * W / n, 0, 1, W); } g.fillStyle = 'rgba(70,40,10,.4)'; g.fillRect(i * W / n, rnd() * W, W / n, 2); }
      for (let i = 0; i < 18; i++) { g.fillStyle = rgba(80 + rnd() * 100, 60, 40 + rnd() * 120, .18); g.beginPath(); g.arc(rnd() * W, rnd() * W, 4 + rnd() * 10, 0, 7); g.fill(); }   // paint drips
      vignette(g, W, W, .28);
    },
    shop(g, W) {   // terrazzo
      g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, W, W);
      const cols = ['#7a6a58', '#a8443a', '#3a5a6a', '#e8e2d6', '#4a4038', '#b8a080'];
      for (let i = 0; i < 9000; i++) { g.fillStyle = cols[i % cols.length]; const r = 1 + rnd() * 4; g.beginPath(); g.ellipse(rnd() * W, rnd() * W, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); g.fill(); }
      g.strokeStyle = '#b8a46a'; g.lineWidth = 3; const n = 4, u = W / n; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, W); g.stroke(); g.beginPath(); g.moveTo(0, i * u); g.lineTo(W, i * u); g.stroke(); }
      vignette(g, W, W, .22);
    },
  };
  const ROOMK = ['library', 'maps', 'office', 'cafe', 'hall', 'garden', 'vault', 'workshop', 'shop'];
  const floorMat = k => mat('fl' + k, () => M({ map: tex('fl-' + k, 1024, 1024, (g, W) => { sd = 101 + k.length * 7; FLOOR[k](g, W); }), roughness: k === 'hall' ? .22 : k === 'cafe' || k === 'shop' ? .35 : .7, clearcoat: k === 'hall' ? .6 : undefined, bump: k !== 'hall' }));

  /* ---------------- materials ---------------- */
  const MT = {
    wall: () => mat('wall', () => M({ color: 0xeee6d6, roughness: .8 })),
    cap: () => mat('cap', () => M({ map: tex('cap', 512, 64, (g, W, H) => { g.fillStyle = '#5b4a3c'; g.fillRect(0, 0, W, H); grit(g, W, H, 900, .25); grit(g, W, H, 500, .15, true); }), roughness: .55 })),
    base: () => mat('base', () => M({ map: tex('base', 512, 512, (g, W) => { g.fillStyle = '#6e6458'; g.fillRect(0, 0, W, W); grit(g, W, W, 9000, .2); grit(g, W, W, 5000, .12, true);
      g.strokeStyle = 'rgba(40,34,28,.5)'; g.lineWidth = 3; for (let y = 0; y < W; y += W / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / (W / 8)) % 2 ? W / 8 : 0; x < W; x += W / 4) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + W / 8); g.stroke(); } } }), roughness: .85 })),
    oak: () => mat('oak', () => M({ map: X.wood('vnOak', '#7a4a26', '#3a1e0c', SZ(512), SZ(512), 1), roughness: .5, clearcoat: .3 })),
    walnut: () => mat('wal', () => M({ map: X.wood('vnWal', '#5a341c', '#24120a', SZ(512), SZ(512), 1.1), roughness: .4, clearcoat: .5 })),
    maple: () => mat('map', () => M({ map: X.wood('vnMap', '#d8b07a', '#9a6a3a', SZ(512), SZ(512), .8), roughness: .6 })),
    brass: () => mat('brass', () => M({ color: 0xc8a050, roughness: .3, metalness: .85 })),
    steel: () => mat('steel', () => M({ color: 0x8a9096, roughness: .4, metalness: .7 })),
    darkSteel: () => mat('dsteel', () => M({ color: 0x3a3f46, roughness: .45, metalness: .6 })),
    glass: () => mat('glass', () => M({ color: 0xcfe6f0, roughness: .05, transparent: true, opacity: .28, clearcoat: 1 })),
    velvet: () => mat('velvet', () => M({ color: 0x8a1622, roughness: .9 })),
    marble: () => mat('marb', () => M({ color: 0xf2eee6, roughness: .25, clearcoat: .5 })),
    darkMarble: () => mat('dmarb', () => M({ color: 0x30343e, roughness: .25, clearcoat: .6 })),
    green: () => mat('lamp', () => M({ color: 0x1f6a44, roughness: .3, clearcoat: .8 })),
    leaf: k => mat('leaf' + k, () => M({ color: [0x2f6a2a, 0x3a7a30, 0x285a26][k % 3], roughness: .85 })),
    paper: () => mat('paper', () => M({ color: 0xf2ead8, roughness: .85 })),
    cloth: hex => mat('cl' + hex, () => M({ color: hex, roughness: .85 })),
    crate: () => mat('crate', () => M({ map: tex('crate', 256, 256, (g, W) => { g.fillStyle = '#b08a58'; g.fillRect(0, 0, W, W); for (let i = 0; i < 6; i++) { g.fillStyle = rgba(90, 60, 30, .25); g.fillRect(0, i * W / 6, W, 2); }
      g.strokeStyle = '#7a5630'; g.lineWidth = W * .07; g.strokeRect(W * .04, W * .04, W * .92, W * .92); g.beginPath(); g.moveTo(W * .08, W * .08); g.lineTo(W * .92, W * .92); g.stroke();
      g.fillStyle = 'rgba(40,30,20,.75)'; g.font = `700 ${W * .12}px Georgia, serif`; g.textAlign = 'center'; g.fillText('FRAGILE', W / 2, W * .6); grit(g, W, W, 600, .15); }), roughness: .8 })),
  };

  /* ---------------- walls with doors ---------------- */
  function walls(g) {
    const TT = T(), wm = MT.wall(), cm = MT.cap(), L = 3 * S + 4 * WT;
    // a wall segment along x (horizontal) or z, with a door gap in the middle of each room it crosses when asked
    const seg = (x0, z0, x1, z1) => { const w = Math.abs(x1 - x0) || WT, d = Math.abs(z1 - z0) || WT; if (w < .02 || d < .02) return;
      g.add(box(w, WH, d, wm, (x0 + x1) / 2, TOP, (z0 + z1) / 2)); g.add(box(w + .02, .05, d + .02, cm, (x0 + x1) / 2, TOP + WH, (z0 + z1) / 2)); };
    const lines = [-HALF + WT / 2, -HALF + WT * 1.5 + S, HALF - WT * 1.5 - S, HALF - WT / 2];
    lines.forEach((v, li) => {
      const outer = li === 0 || li === 3;
      // horizontal line at z = v, and vertical line at x = v
      for (const horiz of [true, false]) {
        let cuts = [];
        if (!outer) for (let k = 0; k < 3; k++) { const m = (k - 1) * PITCH; cuts.push([m - DOOR / 2, m + DOOR / 2]); }
        let a = -L / 2; const pieces = [];
        cuts.sort((p, q) => p[0] - q[0]).forEach(([c0, c1]) => { pieces.push([a, c0]); a = c1; }); pieces.push([a, L / 2]);
        pieces.forEach(([p0, p1]) => horiz ? seg(p0, v, p1, v) : seg(v, p0, v, p1));
      }
    });
    // door frames: brass thresholds
    for (let r = 0; r < 9; r++) { const [x, z] = center(r);
      if (r % 3 < 2) g.add(box(WT * 1.2, .02, DOOR, MT.brass(), x + PITCH / 2, TOP, z));
      if (r < 6) g.add(box(DOOR, .02, WT * 1.2, MT.brass(), x, TOP, z + PITCH / 2)); }
  }

  /* ---------------- furniture ---------------- */
  function shelfBooks(g, x, z, w, d, rot) {   // a bookcase seen from above: the case and rows of book tops
    const grp = new (T().Group)(); grp.position.set(x, TOP, z); grp.rotation.y = rot || 0;
    grp.add(box(w, .9, d, MT.walnut(), 0, 0, 0));
    const cols = [0x7a1f26, 0x1f3a6a, 0x2a5a3a, 0x8a6a2a, 0x4a2a5a, 0x6a3a1a, 0xc8b48a];
    let u = -w / 2 + .05; while (u < w / 2 - .08) { const bw = .05 + rnd() * .05; grp.add(box(bw * .9, .06, d * .72, MT.cloth(cols[(rnd() * cols.length) | 0]), u + bw / 2, .9, -d * .04)); u += bw; }
    g.add(grp); return grp;
  }
  function chair(g, x, z, rot, m) { const c = new (T().Group)(); c.position.set(x, TOP, z); c.rotation.y = rot || 0;
    c.add(box(.42, .4, .42, m, 0, 0, 0)); c.add(box(.42, .5, .08, m, 0, .4, -.18)); g.add(c); return c; }
  function plant(g, x, z, s) { s = s || 1; g.add(cyl(.18 * s, .14 * s, .3 * s, MT.cloth(0xb85a32), x, TOP, z)); for (let i = 0; i < 5; i++) g.add(sph(.2 * s, MT.leaf(i), x + (rnd() - .5) * .22 * s, TOP + .4 * s + rnd() * .15 * s, z + (rnd() - .5) * .22 * s)); }
  function book(g, x, z, rot, hex, open) { const b = new (T().Group)(); b.position.set(x, 0, z); b.rotation.y = rot || 0;
    if (open) { b.add(box(.36, .015, .26, MT.cloth(hex), 0, 0, 0)); b.add(box(.16, .02, .23, MT.paper(), -.085, .015, 0)); b.add(box(.16, .02, .23, MT.paper(), .085, .015, 0)); }
    else b.add(box(.2, .04, .27, MT.cloth(hex), 0, 0, 0));
    g.add(b); return b; }
  function trapdoor(g, r, cx, cz, ax) {   // a secret passage: an open hatch in the floor (a dark stairwell, the top steps lit), its lid laid back flat
    const [x, z] = center(r), px = x + cx * (S / 2 - .62), pz = z + cz * (S / 2 - .62), TT = T();
    const well = tex('well', 256, 256, (c, W) => { const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, '#6a4a2a'); gr.addColorStop(1, '#050403'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
      for (let i = 0; i < 5; i++) { const y = i * W / 5; c.fillStyle = `rgba(${150 - i * 28},${110 - i * 22},${70 - i * 14},1)`; c.fillRect(W * .08, y + 4, W * .84, W / 5 - 12); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(W * .08, y + W / 5 - 10, W * .84, 6); }
      c.strokeStyle = '#2a1a0c'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, W - 10); });
    const hole = mesh(new TT.PlaneGeometry(.86, .86), M({ map: well, roughness: 1, bump: false }), px, TOP + .006, pz); hole.rotation.x = -Math.PI / 2; hole.rotation.z = cz > 0 ? Math.PI : 0; hole.castShadow = false; g.add(hole);
    // the frame and the lid, opened flat towards the room's middle, a brass ring on it
    [[0, -.45, .96, .06], [0, .45, .96, .06], [-.45, 0, .06, .96], [.45, 0, .06, .96]].forEach(([dx, dz, w, d]) => g.add(box(w, .04, d, MT.walnut(), px + dx, TOP, pz + dz)));
    const lx = ax === 'x' ? px - cx * .92 : px, lz = ax === 'x' ? pz : pz - cz * .92;
    g.add(box(.86, .05, .86, MT.oak(), lx, TOP, lz));
    [-.22, 0, .22].forEach(d => g.add(box(.86, .055, .02, mat('lidLine', () => M({ color: 0x3a2412, roughness: .8 })), lx, TOP, lz + d)));
    const ring = mesh(new TT.TorusGeometry(.09, .02, 8, 20), MT.brass(), lx - (ax === 'x' ? cx * .25 : 0), TOP + .07, lz - (ax === 'x' ? 0 : cz * .25)); ring.rotation.x = Math.PI / 2; g.add(ring);
  }

  const ROOMS = {
    library(g, x, z) {
      shelfBooks(g, x - .3, z - S / 2 + .3, S - 1.0, .45, 0);
      shelfBooks(g, x - S / 2 + .3, z + .3, S - 1.6, .45, Math.PI / 2);
      g.add(rbox(1.7, .7, .95, .06, MT.oak(), x + .45, TOP, z - .05));
      book(g, x + .2, z - .1, .3, 0x7a1f26, true).position.y = TOP + .72; book(g, x + .85, z + .05, -.4, 0x1f3a6a).position.y = TOP + .72;
      g.add(cyl(.06, .08, .02, MT.brass(), x + 1.05, TOP + .7, z - .32)); g.add(cyl(.015, .015, .32, MT.brass(), x + 1.05, TOP + .72, z - .32));
      const sh = mesh(new (T().SphereGeometry)(.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), MT.green(), x + 1.05, TOP + 1.04, z - .32); sh.scale.set(1.3, .7, .8); g.add(sh);
      chair(g, x + .45, z + .72, Math.PI, MT.cloth(0x6a2a22)); chair(g, x - .35, z - .05, Math.PI / 2, MT.cloth(0x6a2a22));
      plant(g, x + 1.55, z - 1.45, 1); g.add(cyl(.32, .36, .5, MT.walnut(), x - 1.2, TOP, z + 1.45)); g.add(sph(.18, M({ color: 0xc8a050, roughness: .3, metalness: .6 }), x - 1.2, TOP + .62, z + 1.45));
      trapdoor(g, 0, 1, 1, 'x');
    },
    maps(g, x, z) {
      // the great globe on its stand
      g.add(cyl(.42, .5, .08, MT.walnut(), x, TOP, z)); g.add(cyl(.05, .05, .55, MT.walnut(), x, TOP, z));
      const gt = tex('globe', 1024, 512, (c, W, H) => { c.fillStyle = '#d8c69a'; c.fillRect(0, 0, W, H); sd = 7;
        c.fillStyle = '#8aa070'; for (let i = 0; i < 26; i++) { c.beginPath(); const cx0 = rnd() * W, cy0 = H * .15 + rnd() * H * .7; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = 30 + rnd() * 60; c.lineTo(cx0 + Math.cos(a) * rr * 1.4, cy0 + Math.sin(a) * rr); } c.fill(); }
        c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * W / 12, 0); c.lineTo(i * W / 12, H); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * H / 6); c.lineTo(W, i * H / 6); c.stroke(); } });
      const glb = mesh(new (T().SphereGeometry)(.62, 40, 24), M({ map: gt, roughness: .4, clearcoat: .5 }), x, TOP + 1.2, z); glb.rotation.set(.4, .8, .2); g.add(glb);
      const mer = mesh(new (T().TorusGeometry)(.68, .03, 8, 48), MT.brass(), x, TOP + 1.2, z); mer.rotation.set(0, .7, .41); g.add(mer);
      // the long map table with an old chart
      const mt = tex('chart', 1024, 512, (c, W, H) => { c.fillStyle = '#e6d6aa'; c.fillRect(0, 0, W, H); sd = 9; for (let i = 0; i < 3000; i++) { c.fillStyle = rgba(120, 90, 40, .08); c.fillRect(rnd() * W, rnd() * H, 3, 3); }
        c.strokeStyle = '#6a5a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * .05, H * .7); for (let i = 0; i < 30; i++) c.lineTo(W * (.05 + i * .03), H * (.6 + Math.sin(i * .7) * .15 + rnd() * .05)); c.stroke();
        c.fillStyle = 'rgba(120,150,110,.5)'; c.beginPath(); c.moveTo(W * .05, H * .7); for (let i = 0; i < 30; i++) c.lineTo(W * (.05 + i * .03), H * (.6 + Math.sin(i * .7) * .15)); c.lineTo(W * .95, H); c.lineTo(W * .05, H); c.fill();
        c.strokeStyle = 'rgba(140,40,30,.7)'; c.setLineDash([12, 8]); c.lineWidth = 3; c.beginPath(); c.moveTo(W * .2, H * .25); c.quadraticCurveTo(W * .5, H * .05, W * .8, H * .35); c.stroke(); c.setLineDash([]);
        c.strokeStyle = '#6a5a3a'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(W * .82, H * .7); c.lineTo(W * .82 + Math.cos(a) * 60, H * .7 + Math.sin(a) * 60); c.stroke(); } c.strokeRect(10, 10, W - 20, H - 20); });
      g.add(rbox(2.6, .62, .9, .05, MT.walnut(), x, TOP, z + 1.45)); g.add(box(2.4, .01, .78, M({ map: mt, roughness: .8 }), x, TOP + .62, z + 1.45));
      g.add(box(.08, .02, .5, MT.brass(), x + .9, TOP + .63, z + 1.4, .3));   // a ruler
      // a brass astrolabe on a small table and two map chests
      g.add(cyl(.3, .3, .55, MT.walnut(), x - 1.45, TOP, z - 1.4)); const ast = mesh(new (T().TorusGeometry)(.2, .025, 8, 32), MT.brass(), x - 1.45, TOP + .7, z - 1.4); ast.rotation.x = 1.2; g.add(ast);
      g.add(rbox(1.1, .5, .5, .03, MT.oak(), x + 1.3, TOP, z - 1.65)); plant(g, x - 1.6, z + .3, .9);
    },
    office(g, x, z) {
      g.add(rbox(1.9, .74, .95, .05, MT.walnut(), x, TOP, z - .35));
      g.add(box(1.5, .01, .6, M({ color: 0x1f4a32, roughness: .7 }), x, TOP + .74, z - .38));   // the leather writing pad
      book(g, x - .45, z - .4, -.2, 0x6a3a1a, true).position.y = TOP + .76; g.add(box(.28, .02, .36, MT.paper(), x + .4, TOP + .76, z - .3, .3));
      g.add(cyl(.05, .05, .06, M({ color: 0x101820, roughness: .2, clearcoat: 1 }), x + .65, TOP + .74, z - .62));   // the inkwell
      g.add(cyl(.08, .1, .02, MT.brass(), x - .75, TOP + .74, z - .65)); g.add(cyl(.015, .015, .3, MT.brass(), x - .75, TOP + .76, z - .65));
      const sh = mesh(new (T().SphereGeometry)(.18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), MT.green(), x - .75, TOP + 1.06, z - .65); sh.scale.set(1.2, .7, .8); g.add(sh);
      // the director's chair, two guest chairs
      const ch = chair(g, x, z - 1.2, 0, M({ color: 0x5a1a16, roughness: .5, clearcoat: .4 })); ch.scale.set(1.25, 1.1, 1.15);
      chair(g, x - .5, z + .6, Math.PI, MT.cloth(0x2a3050)); chair(g, x + .5, z + .6, Math.PI, MT.cloth(0x2a3050));
      shelfBooks(g, x + S / 2 - .3, z + .0, S - 2.0, .42, -Math.PI / 2);
      // the safe in the corner
      g.add(rbox(.6, .8, .6, .04, MT.darkSteel(), x - 1.5, TOP, z - 1.5)); const dial = mesh(new (T().CylinderGeometry)(.1, .1, .03, 24), MT.brass(), x - 1.5, TOP + .82, z - 1.5); g.add(dial);
      plant(g, x + 1.6, z + 1.62, 1);
      trapdoor(g, 2, -1, 1, 'x');
    },
    cafe(g, x, z) {
      // the counter with an espresso machine and cups, three round tables with chairs
      g.add(rbox(.7, .9, 3.0, .05, MT.walnut(), x - 1.65, TOP, z - .2)); g.add(box(.72, .03, 3.02, MT.marble(), x - 1.65, TOP + .9, z - .2));
      g.add(rbox(.45, .4, .5, .05, MT.steel(), x - 1.7, TOP + .93, z - 1.0));
      [-0.3, .1, .5].forEach((dz, i) => { g.add(cyl(.06, .05, .07, MT.marble(), x - 1.55, TOP + .93, z + dz)); });
      const cake = (cx, cz) => { g.add(cyl(.14, .14, .1, MT.cloth(0xf0d8b0), cx, TOP + .93, cz)); g.add(cyl(.13, .13, .03, MT.cloth(0x8a2a2a), cx, TOP + 1.03, cz)); };
      cake(x - 1.6, z + 1.05);
      [[.2, -1.2], [1.2, .15], [.0, 1.25]].forEach(([dx, dz], i) => { const tx = x + dx, tz = z + dz;
        g.add(cyl(.05, .25, .7, MT.darkSteel(), tx, TOP, tz)); g.add(cyl(.42, .42, .04, MT.marble(), tx, TOP + .7, tz, 32));
        g.add(cyl(.06, .05, .07, MT.marble(), tx + .12, TOP + .74, tz - .05)); g.add(cyl(.09, .09, .01, MT.marble(), tx + .12, TOP + .74, tz - .05));
        [0, 2].forEach(k => { const a = k / 4 * Math.PI * 2 + i, c = chair(g, tx + Math.cos(a) * .62, tz + Math.sin(a) * .62, -a - Math.PI / 2, M({ color: 0x2a2a2a, roughness: .5 })); c.scale.set(.85, .85, .85); }); });
      plant(g, x + 1.6, z - 1.6, 1.1); plant(g, x + 1.6, z + 1.6, 1.1);
    },
    hall(g, x, z) {
      // the empty plinth (the scene of the crime) — a lifted glass case, a velvet cushion with only a dent in it — inside a ring of brass posts and velvet ropes
      g.add(cyl(.62, .7, .16, MT.darkMarble(), x, TOP, z, 40)); g.add(rbox(.9, .9, .9, .04, MT.marble(), x, TOP + .16, z));
      g.add(box(.62, .06, .62, MT.velvet(), x, TOP + 1.06, z)); const dent = mesh(new (T().CylinderGeometry)(.18, .18, .01, 24), M({ color: 0x5a0c14, roughness: .95 }), x, TOP + 1.125, z); g.add(dent);
      // the glass hood, knocked aside
      const hood = box(.78, .9, .78, MT.glass(), 0, 0, 0); hood.castShadow = false; const hg = new (T().Group)(); hg.add(hood); hg.position.set(x + .95, TOP, z + .6); hg.rotation.set(0, .5, 0); g.add(hg);
      const posts = 8, R = 1.45;
      for (let i = 0; i < posts; i++) { const a = i / posts * Math.PI * 2 + Math.PI / 8, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R;
        g.add(cyl(.12, .14, .04, MT.brass(), px, TOP, pz)); g.add(cyl(.03, .03, .72, MT.brass(), px, TOP, pz)); g.add(sph(.06, MT.brass(), px, TOP + .76, pz));
        if (i !== 5) { const b = (i + 1) / posts * Math.PI * 2 + Math.PI / 8, mid = (a + b) / 2;
          const rope = mesh(new (T().TorusGeometry)(R * Math.sin((b - a) / 2), .03, 6, 16, Math.PI), MT.velvet(), x + Math.cos(mid) * R * Math.cos((b - a) / 2), TOP + .72, z + Math.sin(mid) * R * Math.cos((b - a) / 2));
          rope.rotation.set(0, -mid + Math.PI / 2, Math.PI); g.add(rope); } }
      // a fallen rope end, the four columns of the rotunda
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const px = x + sx * (S / 2 - .45), pz = z + sz * (S / 2 - .45);
        g.add(box(.62, .12, .62, MT.marble(), px, TOP, pz)); g.add(cyl(.24, .24, 1.25, MT.marble(), px, TOP + .12, pz, 28)); g.add(box(.56, .1, .56, MT.marble(), px, TOP + 1.37, pz)); });
      // a small sign on a stand
      g.add(box(.5, .02, .3, M({ color: 0x1a1d26, roughness: .4 }), x - 1.0, TOP + .8, z + 1.05, -.3)); g.add(cyl(.02, .02, .8, MT.brass(), x - 1.0, TOP, z + 1.05));
    },
    garden(g, x, z) {
      // the fountain: a stone basin with water, a tiered bowl in the middle
      const stoneM = mat('stoneG', () => M({ color: 0xcfc6b4, roughness: .8 }));
      g.add(cyl(.95, 1.0, .32, stoneM, x, TOP, z, 48));
      g.add(cyl(.84, .84, .3, mat('water', () => M({ color: 0x3a7a8c, roughness: .06, clearcoat: 1, transparent: true, opacity: .88 })), x, TOP + .04, z, 48));
      g.add(cyl(.1, .14, .7, stoneM, x, TOP, z)); g.add(cyl(.42, .2, .14, stoneM, x, TOP + .7, z, 32)); g.add(cyl(.35, .35, .02, mat('water'), x, TOP + .82, z, 32));
      g.add(cyl(.05, .08, .3, stoneM, x, TOP + .84, z)); g.add(sph(.08, stoneM, x, TOP + 1.18, z));
      // hedges along the walls, round trees, two benches
      const hedge = (cx, cz, w, d) => { for (let u = -w / 2 + .2; u <= w / 2 - .2; u += .36) for (let v = -d / 2 + .2; v <= d / 2 - .2; v += .36) g.add(sph(.26, MT.leaf((u * 7 + v * 3) | 0), cx + u, TOP + .32, cz + v)); };
      hedge(x - 1.3, z - S / 2 + .35, 1.4, .45); hedge(x + 1.3, z - S / 2 + .35, 1.4, .45); hedge(x - 1.3, z + S / 2 - .35, 1.4, .45); hedge(x + 1.3, z + S / 2 - .35, 1.4, .45);
      [[-1.45, -1.0], [1.45, 1.0]].forEach(([dx, dz]) => { g.add(cyl(.06, .08, .7, MT.walnut(), x + dx, TOP, z + dz)); for (let i = 0; i < 7; i++) g.add(sph(.32, MT.leaf(i), x + dx + (rnd() - .5) * .5, TOP + .95 + rnd() * .3, z + dz + (rnd() - .5) * .5)); });
      [[1.45, -1.05, Math.PI / 2], [-1.45, 1.05, Math.PI / 2]].forEach(([dx, dz, r]) => { g.add(box(1.1, .08, .36, MT.oak(), x + dx, TOP + .38, z + dz, r)); [-1, 1].forEach(s => g.add(box(.08, .38, .34, MT.darkSteel(), x + dx, TOP, z + dz + s * .45))); });
      // flower beds
      for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, rr = 1.25 + rnd() * .3; g.add(sph(.06, MT.cloth([0xe85a7a, 0xf8d860, 0xf4f0f0, 0xc87ad8][i % 4]), x + Math.cos(a) * rr, TOP + .05, z + Math.sin(a) * rr)); }
    },
    vault(g, x, z) {
      // steel shelving racks with boxes, stacked crates, a trolley
      const rack = (cx, cz, w, rot) => { const grp = new (T().Group)(); grp.position.set(cx, TOP, cz); grp.rotation.y = rot || 0;
        [-1, 1].forEach(s => [-1, 1].forEach(t => grp.add(box(.05, 1.1, .05, MT.steel(), s * (w / 2 - .03), 0, t * .27))));
        for (let k = 0; k < 3; k++) grp.add(box(w, .03, .6, MT.steel(), 0, .25 + k * .4, 0));
        for (let u = -w / 2 + .25; u < w / 2 - .15; u += .42) grp.add(box(.36, .26, .44, mat('card' + ((u * 9) | 0) % 3, () => M({ color: [0xb89a6a, 0xa88a5a, 0xc8aa78][((u * 9) | 0) % 3 < 0 ? 0 : ((u * 9) | 0) % 3], roughness: .9 })), u, 1.08, 0));
        g.add(grp); };
      rack(x - .5, z - S / 2 + .45, 2.4, 0); rack(x + S / 2 - .45, z + .9, 1.8, Math.PI / 2);
      [[-.6, .4, 0], [-.6, .4, 1], [.15, .55, 0], [-.25, 1.25, 0]].forEach(([dx, dz, lv], i) => { const c = box(.62, .62, .62, MT.crate(), x + dx, TOP + lv * .62, z + dz, i * .2); g.add(c); });
      // a tall crate on its side, a pallet trolley
      g.add(box(1.4, .5, .6, MT.crate(), x - 1.3, TOP, z + 1.45, .1));
      g.add(box(.9, .08, .6, MT.darkSteel(), x + .55, TOP + .1, z + 1.6)); g.add(box(.06, .7, .5, MT.darkSteel(), x + .1, TOP + .1, z + 1.6));
      trapdoor(g, 6, 1, -1, 'z');
    },
    workshop(g, x, z) {
      // the workbench with tools, a painting on an easel, a vase being mended under a magnifier lamp, a sink
      g.add(rbox(2.6, .8, .8, .04, MT.maple(), x - .3, TOP, z - S / 2 + .55));
      [[-1.2, 0x8a8a8a], [-.9, 0xb04a2a], [-.6, 0x2a5a8a]].forEach(([dx, hex]) => g.add(box(.08, .03, .36, M({ color: hex, roughness: .4, metalness: .4 }), x + dx, TOP + .8, z - S / 2 + .55, .3)));
      g.add(cyl(.12, .12, .1, MT.cloth(0xe8e0d0), x + .1, TOP + .8, z - S / 2 + .55)); g.add(cyl(.09, .09, .02, MT.cloth(0x2a6a9a), x + .1, TOP + .9, z - S / 2 + .55));
      // the easel with a canvas (an old portrait)
      const pt = tex('portrait', 256, 320, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a2a1a'); gr.addColorStop(1, '#1a120a'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#c89a6a'; c.beginPath(); c.ellipse(W / 2, H * .38, W * .18, H * .16, 0, 0, 7); c.fill(); c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(W / 2, H * .85, W * .38, H * .28, 0, 0, 7); c.fill();
        c.strokeStyle = '#b8903a'; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14); });
      const easel = new (T().Group)(); easel.position.set(x + 1.3, TOP, z + .2); easel.rotation.y = -.5;
      easel.add(box(.04, 1.4, .04, MT.oak(), -.3, 0, 0)); easel.add(box(.04, 1.4, .04, MT.oak(), .3, 0, 0)); const cv = box(.8, .9, .04, M({ map: pt, roughness: .7 }), 0, .45, .05); cv.rotation.x = -.15; easel.add(cv);
      g.add(easel);
      // the vase on a turntable under a lamp
      g.add(rbox(1.0, .78, .8, .04, MT.maple(), x - .4, TOP, z + .55));
      const vase = mesh(new (T().LatheGeometry)([[0, 0], [.12, 0], [.16, .08], [.18, .2], [.12, .34], [.07, .42], [.1, .5]].map(([a, b]) => new (T().Vector2)(a, b)), 32), M({ color: 0x2a5a8a, roughness: .3, clearcoat: .8 }), x - .4, TOP + .8, z + .55); g.add(vase);
      g.add(box(.1, .02, .08, M({ color: 0xe8e0d0, roughness: .5 }), x - .1, TOP + .8, z + .45)); g.add(box(.08, .02, .06, M({ color: 0x2a5a8a, roughness: .3 }), x - .15, TOP + .8, z + .7));
      const arm = box(.03, .03, .7, MT.darkSteel(), x - .55, TOP + 1.25, z + .35); arm.rotation.x = .6; g.add(arm); g.add(cyl(.16, .12, .06, MT.darkSteel(), x - .45, TOP + 1.05, z + .55));
      g.add(rbox(.7, .85, .55, .05, MT.steel(), x - 1.6, TOP, z + 1.55)); g.add(box(.46, .02, .34, mat('sinkIn', () => M({ color: 0x1a1d22, roughness: .2 })), x - 1.6, TOP + .86, z + 1.55));
      chair(g, x - .4, z + 1.25, Math.PI, M({ color: 0x3a3a3a, roughness: .5 }));
    },
    shop(g, x, z) {
      // shelves of goods along the wall, a round display table of boxed games, the till
      const goods = [0xc8283a, 0x2a6ad8, 0xf0c040, 0x2ac87a, 0xe86ab0, 0xf4f0e6, 0x7a4ad8];
      const shelf = (cx, cz, w, rot) => { const grp = new (T().Group)(); grp.position.set(cx, TOP, cz); grp.rotation.y = rot || 0; grp.add(box(w, .85, .5, MT.oak(), 0, 0, 0));
        for (let u = -w / 2 + .14; u < w / 2 - .1; u += .26) { const h = .08 + rnd() * .14; grp.add(box(.22, h, .3, MT.cloth(goods[(rnd() * goods.length) | 0]), u, .85, 0)); }
        g.add(grp); };
      shelf(x, z + S / 2 - .35, S - 1.2, 0); shelf(x + S / 2 - .35, z - .3, S - 1.8, Math.PI / 2);
      g.add(cyl(.75, .75, .7, MT.walnut(), x - .1, TOP, z - .1, 40));
      [[0, 0, 0xc8283a], [.3, .2, 0x2a6ad8], [-.3, .25, 0xf0c040], [.1, -.35, 0x2ac87a], [-.35, -.2, 0xf4f0e6]].forEach(([dx, dz, hex], i) => { const b = box(.34, .06 + (i % 2) * .05, .28, MT.cloth(hex), x - .1 + dx, TOP + .7, z - .1 + dz, i * .5); g.add(b); });
      // the till counter
      { const tc = rbox(1.3, .9, .55, .04, MT.walnut(), x - 1.6, TOP, z + .45); tc.rotation.y = Math.PI / 2; g.add(tc); } g.add(rbox(.32, .2, .28, .03, MT.darkSteel(), x - 1.6, TOP + .9, z + .7));
      g.add(box(.3, .02, .22, MT.paper(), x - 1.55, TOP + .9, z + .2, .2));
      // a rack of postcards and a basket of rolled posters
      g.add(rbox(.7, .9, .36, .03, MT.walnut(), x + 1.15, TOP, z - 1.75)); for (let k = 0; k < 5; k++) g.add(box(.12, .02, .2, MT.cloth(goods[k + 1]), x + .9 + k * .13, TOP + .9, z - 1.75, (k - 2) * .08));
      g.add(cyl(.22, .18, .4, MT.cloth(0x9a7a4a), x + 1.65, TOP, z - 1.15)); for (let k = 0; k < 5; k++) { const r2 = mesh(new (T().CylinderGeometry)(.035, .035, .7, 12), MT.cloth(goods[k]), x + 1.6 + (k % 3) * .05, TOP + .55, z - 1.18 + (k % 2) * .06); r2.rotation.z = (k - 2) * .12; g.add(r2); }
      trapdoor(g, 8, -1, -1, 'x');
    },
  };

  /* ---------------- the museum ---------------- */
  function museum() {
    const TT = T(), g = new TT.Group(); sd = 11;
    const L = 3 * S + 4 * WT, B = L + 2 * BASE;
    // the stone plinth of the building, steps down at the front
    g.add(rbox(B, TOP, B, .12, MT.base(), 0, 0, 0));
    for (let r = 0; r < 9; r++) { const [x, z] = center(r), f = mesh(new TT.PlaneGeometry(S + WT, S + WT), floorMat(ROOMK[r]), x, TOP + .002, z); f.rotation.x = -Math.PI / 2; f.castShadow = false; g.add(f); }
    walls(g);
    for (let r = 0; r < 9; r++) { const [x, z] = center(r); sd = 31 + r * 17; ROOMS[ROOMK[r]](g, x, z); }
    g.userData = { center, S, PITCH, TOP, HALF: B / 2 };
    return g;
  }
  // a detective's pawn: a turned wooden figure with a coloured lacquer head
  function pawn(hex) {
    const TT = T(), g = new TT.Group(), m = M({ color: hex, roughness: .28, clearcoat: .8 });
    g.add(cyl(.2, .24, .08, m, 0, 0, 0, 28));
    const body = mesh(new TT.LatheGeometry([[0, 0], [.17, 0], [.15, .08], [.09, .3], [.06, .42], [.1, .46], [0, .48]].map(([a, b]) => new TT.Vector2(a, b)), 28), m, 0, .08, 0); g.add(body);
    g.add(sph(.12, m, 0, .66, 0));
    return g;
  }
  X.MODELS.vanished = function (live) {
    const g = museum();
    if (!live) [[0, 0xd83a3a], [4, 0x3a7ad8], [5, 0xe8b830], [7, 0x3aa86a]].forEach(([r, hex], i) => { const [x, z] = center(r), p = pawn(hex); p.position.set(x + (i % 2 ? .9 : -.9), TOP, z + 1.0); g.add(p); });
    return g;
  };
  X.vanished = { museum, center, S, PITCH, TOP, pawn, ROOMK };
})();
