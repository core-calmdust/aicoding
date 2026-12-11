/* =====================================================================
   ダイヤモンドゲーム (Chinese checkers) on the 3D table — six boards and six marble sets.
   The 121 holes come from the game's own engine (board/diamond/engine.js: CELLS sx / sy, one hole = 1.0 unit; x right, z toward you).
   Every board and set is a luxury object (user 2026-11-30: no cheap plastic look) — solid woods, stone, lacquer, leather,
   brass and gold; glass, crystal, metal and stone for the marbles.
   Boards (Table3D.BOARDS.diamond, 'atlas-diamond-look'):
     'walnut' (the default) ウォールナットと真鍮 — solid walnut, camps of dyed veneer marquetry, a brass rim, brass-lined holes
     'ebony'   黒檀と白蝶貝 — ebony with mother-of-pearl camps tinted in the six colours, brass stringing
     'marble'  大理石と真鍮 — Carrara marble, brass lines round the camps, brass-lined holes
     'obsidian' 黒曜石と金 — polished black obsidian, gold inlaid lattice, camps of coloured glass inlay
     'lacquer' 漆と金蒔絵 — black urushi, gold maki-e lattice and asanoha camps
     'leather' 革張りと金箔押し — oxblood leather on a walnut frame, gold-tooled fillets, coloured leather onlays, brass grommets
   Marbles (Table3D.PIECES.diamond, 'atlas-diamond-pc3'):
     'blown' 手吹きガラス (clear glass, a cat's-eye vane) · 'crystal' カットクリスタル (brilliant-cut) · 'metal' 削り出しの金属
     (polished, turned rings) · 'stone' 天然石 (carnelian, amethyst, malachite, lapis, tiger's eye, moonstone) · 'pearl' 真珠 ·
     'enamel' 七宝 (cloisonné: coloured enamel in gold wire)
   The king (Japanese rule) wears a small gold crown.
   Registers into Table3D:
     Table3D.MODELS.diamond(live)   board (+ a three-player game in progress unless live)
     Table3D.diamond = { board(look), piece(k, king, set), LOOKS, SETS, COL, pos(i) → [x, z], R }
     userData: { top, rest (height of a marble's centre over the top), pos(i) → [x, z], piece(k, king) → Group }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const LOOKS = ['walnut', 'ebony', 'marble', 'obsidian', 'lacquer', 'leather'];
  const SETS = ['blown', 'crystal', 'metal', 'stone', 'pearl', 'enamel'];
  // point colours (as the 2D board): bottom red, lower-left purple, upper-left green, top blue, upper-right yellow, lower-right white
  const COL = [0xd8433b, 0x8a5cc9, 0x2f9e5b, 0x2f6fd0, 0xe9b72c, 0xece5d6];
  const CSS = ['#d8433b', '#8a5cc9', '#2f9e5b', '#2f6fd0', '#e9b72c', '#ece5d6'];
  const GEM = ['#8e1f24', '#55357f', '#17603f', '#1c4282', '#a97a22', '#cfc6b3'];   // the camps on the boards: deep jewel tones (garnet, amethyst, emerald, sapphire, topaz, pearl)
  const R = .34, TH = .44, SPAN = 8.6;   // marble radius, slab thickness, half the square the top texture covers
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, geo = (k, f) => { if (geos[k]) return geos[k]; const g = f(); if (X.share) X.share(g); return (geos[k] = g); };
  function phys(o) { const TT = T(), p = Object.assign({}, o); if (p.color !== undefined && typeof p.color !== 'object') p.color = lin(p.color); if (X.lite) { ['clearcoat', 'clearcoatRoughness', 'transmission', 'sheen', 'ior', 'thickness'].forEach(k => delete p[k]); return new TT.MeshStandardMaterial(p); } return new TT[p.clearcoat !== undefined || p.transmission !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p); }
  const E = () => window.DiamondEngine;
  const pos = i => { const c = E().CELLS[i]; return [c.sx, c.sy]; };

  /* ---------- the star outline (rounded) ---------- */
  function outline(padTip, padIn) {
    const e = E(), tips = e.APEX.map(i => pos(i)), corners = [];
    e.CELLS.forEach((c, i) => { const a = [c.x, c.y, c.z].filter(v => Math.abs(v) === 4).length; if (a >= 2 && e.PT[i] === -1) corners.push(pos(i)); });
    const all = tips.map(p => ({ p, t: 1 })).concat(corners.map(p => ({ p, t: 0 }))).sort((a, b) => Math.atan2(a.p[1], a.p[0]) - Math.atan2(b.p[1], b.p[0]));
    return all.map(o => { const [x, y] = o.p, r = Math.hypot(x, y), k = (r + (o.t ? padTip : padIn)) / r; return { x: x * k, y: y * k, t: o.t }; });
  }
  function starShape(padTip, padIn, fr) {
    const TT = T(), P = outline(padTip, padIn), sh = new TT.Shape(), n = P.length;
    for (let k = 0; k < n; k++) {
      const v = P[k], p = P[(k + n - 1) % n], q = P[(k + 1) % n], r = v.t ? fr : fr * .7;
      const dp = Math.hypot(p.x - v.x, p.y - v.y), dq = Math.hypot(q.x - v.x, q.y - v.y);
      const a = { x: v.x + (p.x - v.x) / dp * r, y: v.y + (p.y - v.y) / dp * r }, b = { x: v.x + (q.x - v.x) / dq * r, y: v.y + (q.y - v.y) / dq * r };
      if (k === 0) sh.moveTo(a.x, a.y); else sh.lineTo(a.x, a.y);
      sh.quadraticCurveTo(v.x, v.y, b.x, b.y);
    }
    sh.closePath(); return sh;
  }
  // canvas path of the same outline (texture space: ppu pixels per unit, origin at the centre)
  function starPath(g, padTip, padIn, fr, ppu, C) {
    const P = outline(padTip, padIn), n = P.length; g.beginPath();
    for (let k = 0; k < n; k++) {
      const v = P[k], p = P[(k + n - 1) % n], q = P[(k + 1) % n], r = v.t ? fr : fr * .7;
      const dp = Math.hypot(p.x - v.x, p.y - v.y), dq = Math.hypot(q.x - v.x, q.y - v.y);
      const ax = v.x + (p.x - v.x) / dp * r, ay = v.y + (p.y - v.y) / dp * r, bx = v.x + (q.x - v.x) / dq * r, by = v.y + (q.y - v.y) / dq * r;
      if (k === 0) g.moveTo(C + ax * ppu, C + ay * ppu); else g.lineTo(C + ax * ppu, C + ay * ppu);
      g.quadraticCurveTo(C + v.x * ppu, C + v.y * ppu, C + bx * ppu, C + by * ppu);
    }
    g.closePath();
  }
  function triPath(g, k, pad, ppu, C) {   // the camp triangle of point k, padded
    const e = E(), cs = e.CAMP10[k].map(pos), ap = pos(e.APEX[k]);
    const far = cs.map(p => ({ p, d: Math.hypot(p[0] - ap[0], p[1] - ap[1]) })).sort((a, b) => b.d - a.d);
    const b1 = far[0].p, b2 = far.find(o => Math.hypot(o.p[0] - b1[0], o.p[1] - b1[1]) > 2.5).p;
    const cx = (ap[0] + b1[0] + b2[0]) / 3, cy = (ap[1] + b1[1] + b2[1]) / 3;
    const V = [ap, b1, b2].map(([x, y]) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), q = (r + pad) / r; return [C + (cx + dx * q) * ppu, C + (cy + dy * q) * ppu]; });
    g.beginPath(); g.moveTo(V[0][0], V[0][1]); g.lineTo(V[1][0], V[1][1]); g.lineTo(V[2][0], V[2][1]); g.closePath();
  }
  const lattice = (g, ppu, C) => { const e = E(); g.beginPath(); for (let i = 0; i < e.N; i++) for (const d of [0, 2, 4]) { const j = e.NB[i * 6 + d]; if (j < 0) continue; const [x0, y0] = pos(i), [x1, y1] = pos(j); g.moveTo(C + x0 * ppu, C + y0 * ppu); g.lineTo(C + x1 * ppu, C + y1 * ppu); } };
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* ---------- the top pictures, one per look (canvas, square, SPAN units each side of the centre) ---------- */
  function topTex(look) {
    const ppu = SZ(LO() ? 64 : 104), Wd = Math.round(SPAN * 2 * ppu), C = Wd / 2;
    return X.canvasTex('dmTop-' + look + '-' + ppu, Wd, Wd, (g) => {
      const e = E(), rr = rnd(look.length * 977 + 13);
      const fillStar = (fill) => { starPath(g, 1.05, .62, .55, ppu, C); g.fillStyle = fill; g.fill(); };
      const holes = (rim, rimW, inner) => { for (let i = 0; i < e.N; i++) { const [x, y] = pos(i); g.beginPath(); g.arc(C + x * ppu, C + y * ppu, ppu * .19, 0, Math.PI * 2); if (inner) { g.fillStyle = inner; g.fill(); } if (rim) { g.strokeStyle = rim; g.lineWidth = ppu * rimW; g.stroke(); } } };
      g.clearRect(0, 0, Wd, Wd);
      const clipStar = () => { starPath(g, 1.05, .62, .55, ppu, C); g.clip(); };
      // wood grain (flat-sawn): long wavy fibres, darker latewood bands, pores
      const grain = (a, b, n, alpha) => { g.save(); clipStar(); g.fillStyle = a; g.fillRect(0, 0, Wd, Wd); for (let k = 0; k < n; k++) { const y = rr() * Wd, amp = 10 + rr() * 50, ph = rr() * 6; g.strokeStyle = rr() < .6 ? b : 'rgba(255,230,200,.10)'; g.globalAlpha = alpha * (.3 + rr() * .7); g.lineWidth = .6 + rr() * (rr() < .1 ? 7 : 2.4); g.beginPath(); for (let x = -20; x <= Wd + 20; x += 24) { const yy = y + Math.sin(x / Wd * 6.2 + ph) * amp + Math.sin(x / Wd * 23 + ph * 2) * amp * .12; x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); } g.globalAlpha = 1; g.restore(); };
      const veins = (n, col, w) => { g.save(); clipStar(); for (let v = 0; v < n; v++) { let x = rr() * Wd, y = rr() * Wd, a = rr() * Math.PI * 2; g.strokeStyle = col(); g.lineWidth = w * (.4 + rr()); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 70; q++) { a += (rr() - .5) * .55; x += Math.cos(a) * ppu * .28; y += Math.sin(a) * ppu * .28; g.lineTo(x, y); } g.stroke(); } g.restore(); };
      const camps = (fn) => { for (let k = 0; k < 6; k++) { g.save(); triPath(g, k, .62, ppu, C); g.clip(); fn(k); g.restore(); } };
      const campLine = (col, w, pad = .62) => { for (let k = 0; k < 6; k++) { triPath(g, k, pad, ppu, C); g.strokeStyle = col; g.lineWidth = ppu * w; g.stroke(); } };
      const nacre = k => { g.fillStyle = GEM[k]; g.fillRect(0, 0, Wd, Wd); for (let n = 0; n < 420; n++) { const x = rr() * Wd, y = rr() * Wd, r0 = ppu * (.08 + rr() * .4); const gr = g.createRadialGradient(x, y, 0, x, y, r0); const h = Math.floor(rr() * 360); gr.addColorStop(0, `hsla(${h},70%,85%,.28)`); gr.addColorStop(1, `hsla(${h},70%,85%,0)`); g.fillStyle = gr; g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2); } g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, Wd, Wd); };
      g.clearRect(0, 0, Wd, Wd);
      if (look === 'walnut') {
        grain('#86532c', 'rgba(38,16,4,.5)', 420, .55);   // (2026-11-30: a warm, mid-brown walnut — told apart from the black boards at a glance)
        g.save(); clipStar(); for (let n = 0; n < 14; n++) { const y = rr() * Wd, h0 = ppu * (.4 + rr() * 1.2), gr = g.createLinearGradient(0, y - h0, 0, y + h0); gr.addColorStop(0, 'rgba(255,214,160,0)'); gr.addColorStop(.5, `rgba(255,214,160,${.05 + rr() * .07})`); gr.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = gr; g.fillRect(0, y - h0, Wd, h0 * 2); } g.restore();   // the figure's light bands
        camps(k => { grain(GEM[k], 'rgba(0,0,0,.35)', 90, .4); g.fillStyle = 'rgba(40,20,8,.18)'; g.fillRect(0, 0, Wd, Wd); });
        campLine('#d8b25e', .07); campLine('rgba(20,10,2,.6)', .025, .5);
        starPath(g, .86, .48, .5, ppu, C); g.strokeStyle = '#d8b25e'; g.lineWidth = ppu * .045; g.stroke();
        holes('#d8b25e', .07, '#140802');
      } else if (look === 'ebony') {
        // Macassar ebony (2026-11-30): black with bold ginger-brown stripes, so it never reads as plain black stone
        g.save(); clipStar(); g.fillStyle = '#0f0a08'; g.fillRect(0, 0, Wd, Wd);
        for (let n = 0; n < 34; n++) { const y = rr() * Wd, w = ppu * (.06 + rr() * .34), amp = 8 + rr() * 30, ph = rr() * 6; g.strokeStyle = `rgba(${120 + rr() * 50},${66 + rr() * 30},${30 + rr() * 16},${.35 + rr() * .4})`; g.lineWidth = w; g.beginPath(); for (let x = -20; x <= Wd + 20; x += 24) { const yy = y + Math.sin(x / Wd * 5.2 + ph) * amp + Math.sin(x / Wd * 19 + ph) * amp * .15; x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
        g.restore(); grain('rgba(0,0,0,0)', 'rgba(0,0,0,.5)', 360, .45);
        camps(k => { nacre(k); g.fillStyle = 'rgba(255,250,244,.32)'; g.fillRect(0, 0, Wd, Wd); });   // mother-of-pearl: pale, tinted, shimmering
        campLine('#e2c27a', .06);
        g.strokeStyle = 'rgba(226,194,122,.32)'; g.lineWidth = ppu * .022; lattice(g, ppu, C); g.stroke();
        starPath(g, .86, .48, .5, ppu, C); g.strokeStyle = '#e2c27a'; g.lineWidth = ppu * .05; g.stroke(); starPath(g, .74, .38, .5, ppu, C); g.strokeStyle = 'rgba(226,194,122,.5)'; g.lineWidth = ppu * .02; g.stroke();
        holes('#e2c27a', .065, '#060403');
      } else if (look === 'marble') {
        g.save(); clipStar(); g.fillStyle = '#eeebe6'; g.fillRect(0, 0, Wd, Wd); const gr = g.createLinearGradient(0, 0, Wd, Wd); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(200,196,190,.3)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); g.restore();
        veins(46, () => `rgba(${70 + rr() * 40},${76 + rr() * 40},${92 + rr() * 30},${.18 + rr() * .3})`, 2.6);
        camps(k => { g.fillStyle = GEM[k]; g.globalAlpha = .92; g.fillRect(0, 0, Wd, Wd); g.globalAlpha = 1; veins(10, () => `rgba(255,255,255,${.1 + rr() * .2})`, 2); });
        campLine('#b8893a', .07);
        starPath(g, .9, .5, .5, ppu, C); g.strokeStyle = '#b8893a'; g.lineWidth = ppu * .06; g.stroke();
        holes('#b8893a', .075, '#3a342e');
      } else if (look === 'obsidian') {
        g.save(); clipStar(); g.fillStyle = '#07080b'; g.fillRect(0, 0, Wd, Wd); const gr = g.createRadialGradient(C * .7, C * .6, 0, C, C, Wd * .7); gr.addColorStop(0, 'rgba(60,70,90,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); g.restore();
        veins(10, () => `rgba(120,130,160,${.05 + rr() * .08})`, 1.2);
        camps(k => { const ap = pos(E().APEX[k]); const gr = g.createRadialGradient(C + ap[0] * ppu, C + ap[1] * ppu, 0, C + ap[0] * ppu, C + ap[1] * ppu, ppu * 4.4); gr.addColorStop(0, GEM[k]); gr.addColorStop(.75, GEM[k]); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.globalAlpha = .95; g.fillRect(0, 0, Wd, Wd); g.globalAlpha = 1; });
        campLine('#e9c770', .055);
        // (2026-11-30) the obsidian's own marks: a bright inlaid gold lattice over the whole star and a silvery sheen band (the glass-black stone catching the light)
        g.save(); clipStar(); const sh = g.createLinearGradient(0, Wd * .2, Wd, Wd * .8); sh.addColorStop(0, 'rgba(170,185,215,0)'); sh.addColorStop(.46, 'rgba(170,185,215,.0)'); sh.addColorStop(.5, 'rgba(190,205,235,.16)'); sh.addColorStop(.54, 'rgba(170,185,215,0)'); g.fillStyle = sh; g.fillRect(0, 0, Wd, Wd); g.restore();
        g.strokeStyle = 'rgba(240,206,118,.85)'; g.lineWidth = ppu * .032; lattice(g, ppu, C); g.stroke();
        starPath(g, .88, .5, .5, ppu, C); g.strokeStyle = '#e9c770'; g.lineWidth = ppu * .06; g.stroke(); starPath(g, .74, .38, .5, ppu, C); g.strokeStyle = '#e9c770'; g.lineWidth = ppu * .025; g.stroke();
        holes('#e9c770', .06, '#000');
      } else if (look === 'lacquer') {
        g.save(); clipStar(); g.fillStyle = '#0d0a0a'; g.fillRect(0, 0, Wd, Wd); const gr = g.createRadialGradient(C * .8, C * .7, 0, C, C, Wd * .6); gr.addColorStop(0, 'rgba(70,20,16,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); g.restore();
        camps(k => {
          g.fillStyle = GEM[k]; g.globalAlpha = .82; g.fillRect(0, 0, Wd, Wd); g.globalAlpha = 1;
          g.strokeStyle = 'rgba(232,196,110,.6)'; g.lineWidth = ppu * .02; const s2 = ppu * .5;   // asanoha (hemp-leaf) in gold
          for (let y = -1; y < Wd / s2 / .866 + 1; y++) for (let x = -1; x < Wd / s2 + 1; x++) { const cx = (x + (y % 2) * .5) * s2, cy = y * s2 * .866; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a * Math.PI / 3 + Math.PI / 6) * s2 * .577, cy + Math.sin(a * Math.PI / 3 + Math.PI / 6) * s2 * .577); g.stroke(); } }
        });
        campLine('#e8c46e', .06);
        g.strokeStyle = 'rgba(232,196,110,.55)'; g.lineWidth = ppu * .03; lattice(g, ppu, C); g.stroke();
        g.save(); clipStar(); for (let n = 0; n < 260; n++) { g.fillStyle = `rgba(240,205,120,${.3 + rr() * .5})`; g.beginPath(); g.arc(rr() * Wd, rr() * Wd, ppu * (.01 + rr() * .02), 0, Math.PI * 2); g.fill(); } g.restore();   // gold flakes (nashiji)
        starPath(g, .88, .5, .5, ppu, C); g.strokeStyle = '#e8c46e'; g.lineWidth = ppu * .07; g.stroke();
        holes('#e8c46e', .05, '#050303');
      } else {   // leather
        g.save(); clipStar(); g.fillStyle = '#7a4a26'; g.fillRect(0, 0, Wd, Wd);
        for (let n = 0; n < 9000; n++) { const v = rr(); g.fillStyle = v < .5 ? `rgba(40,18,6,${.05 + rr() * .12})` : `rgba(200,140,90,${.03 + rr() * .07})`; g.fillRect(rr() * Wd, rr() * Wd, 1 + rr() * 3, 1 + rr() * 2); }
        const gr = g.createRadialGradient(C, C, Wd * .1, C, C, Wd * .55); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); g.restore();
        camps(k => { g.fillStyle = GEM[k]; g.fillRect(0, 0, Wd, Wd); for (let n = 0; n < 2500; n++) { g.fillStyle = `rgba(0,0,0,${.04 + rr() * .08})`; g.fillRect(rr() * Wd, rr() * Wd, 1 + rr() * 2, 1 + rr() * 2); } g.fillStyle = 'rgba(40,10,5,.22)'; g.fillRect(0, 0, Wd, Wd); });
        campLine('#e6c06a', .045, .66); campLine('#e6c06a', .02, .48);
        const tool = (pt, pi) => { starPath(g, pt, pi, .5, ppu, C); g.strokeStyle = '#e6c06a'; g.lineWidth = ppu * .035; g.stroke(); };
        tool(.9, .52); tool(.78, .4);
        g.save(); g.fillStyle = '#e6c06a'; const O = outline(.84, .46); for (let k = 0; k < O.length; k++) { const a0 = O[k], b0 = O[(k + 1) % O.length], L = Math.hypot(b0.x - a0.x, b0.y - a0.y), n = Math.floor(L / .28); for (let q = 1; q < n; q++) { const x = a0.x + (b0.x - a0.x) * q / n, y = a0.y + (b0.y - a0.y) * q / n; g.beginPath(); g.arc(C + x * ppu, C + y * ppu, ppu * .025, 0, Math.PI * 2); g.fill(); } } g.restore();   // a tooled dot border
        holes('#e6c06a', .07, '#120404');
      }
    });
  }
  // a relief map for the holes (the dimples catch the light): one small canvas shared by every look
  function holeBump() {
    const ppu = SZ(LO() ? 24 : 40), Wd = Math.round(SPAN * 2 * ppu), C = Wd / 2;
    return X.canvasTex('dmBump-' + ppu, Wd, Wd, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, Wd, Wd); const e = E(); for (let i = 0; i < e.N; i++) { const [x, y] = pos(i), gr = g.createRadialGradient(C + x * ppu, C + y * ppu, 0, C + x * ppu, C + y * ppu, ppu * .26); gr.addColorStop(0, '#202020'); gr.addColorStop(.7, '#404040'); gr.addColorStop(.82, '#a8a8a8'); gr.addColorStop(1, '#808080'); g.fillStyle = gr; g.beginPath(); g.arc(C + x * ppu, C + y * ppu, ppu * .26, 0, Math.PI * 2); g.fill(); } });
  }
  const LOOK = {   // slab, top roughness / clearcoat, base, the rim, the holes' lining
    walnut: { side: 'wood', rough: .46, cc: .7, ccr: .18, base: 0x2a170b, rim: 0xd8b25e, cup: 0x140802 },
    ebony: { side: 0x1a1210, rough: .3, cc: .9, ccr: .08, base: 0x0b0806, rim: 0xe2c27a, cup: 0x060403 },
    marble: { side: 0xe8e4dd, rough: .16, cc: 1, ccr: .05, base: 0xb8893a, baseMetal: 1, rim: 0xc49545, cup: 0x3a342e },
    obsidian: { side: 0x0a0b0e, rough: .06, cc: 1, ccr: .02, base: 0x14110c, rim: 0xe9c770, cup: 0x000000 },
    lacquer: { side: 0x0c0808, rough: .14, cc: 1, ccr: .03, base: 0x5a1510, rim: 0xe8c46e, cup: 0x050303 },
    leather: { side: 'wood', rough: .62, cc: .15, ccr: .5, base: 0x2a170b, rim: 0xe6c06a, cup: 0x1a0c04 },
  };
  function board(look) {
    look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.diamond ? X.BOARDS.diamond.get() : 'walnut');
    const TT = T(), L = LOOK[look], g = new TT.Group();
    const sh = starShape(1.05, .62, .55), bv = .07;
    const slabG = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: LO() ? 2 : 4, curveSegments: LO() ? 4 : 8 });
    slabG.rotateX(Math.PI / 2); slabG.translate(0, TH - bv, 0);   // shape y → +z (toward you); the top at y = TH
    const sideM = phys({ color: L.side === 'wood' ? 0xffffff : L.side, roughness: Math.max(.2, L.rough), clearcoat: L.cc, clearcoatRoughness: L.ccr, envMapIntensity: 1 });
    if (L.side === 'wood' && X.wood) sideM.map = X.wood('dmWalS', '#7d4b28', '#2e170a', 512, 512, 1.4);
    if (look === 'ebony' && X.wood) { sideM.map = X.wood('dmEbS', '#5a3519', '#0a0605', 512, 512, 1.6); sideM.color.set(0xffffff); }   // (Macassar stripes round the edge too)
    if (look === 'marble') sideM.map = topTex('marble');
    const slab = new TT.Mesh(slabG, sideM); slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    // the top face: one shape with UVs in the texture's square
    const topG = new TT.ShapeGeometry(starShape(1.05, .62, .55), LO() ? 4 : 8); topG.rotateX(-Math.PI / 2);   // facing up (the star is symmetric top ↔ bottom)
    { const uv = topG.attributes.uv, p = topG.attributes.position; for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + SPAN) / (SPAN * 2), 1 - (p.getZ(k) + SPAN) / (SPAN * 2)); }
    const topM = phys({ map: topTex(look), roughness: L.rough, clearcoat: L.cc, clearcoatRoughness: L.ccr, bumpMap: holeBump(), bumpScale: look === 'leather' ? .04 : .025, envMapIntensity: 1 });
    const top = new TT.Mesh(topG, topM); top.position.y = TH + .002; top.receiveShadow = true; g.add(top);
    // the metal rim: a half-round brass / gold moulding along the star's edge (a real object catching the light)
    const rimM = phys({ color: L.rim, roughness: .22, metalness: 1, envMapIntensity: 1.5 });
    { const pts = starShape(.99, .58, .53).getSpacedPoints(LO() ? 240 : 480).map(p => new TT.Vector3(p.x, 0, p.y)); pts.pop(); const curve = new TT.CatmullRomCurve3(pts, true, 'centripetal');
      const rim = new TT.Mesh(new TT.TubeGeometry(curve, LO() ? 180 : 360, .055, LO() ? 5 : 8, true), rimM); rim.position.y = TH + .01; rim.scale.y = .55; rim.castShadow = true; g.add(rim); }
    // a plinth / underside: a slightly smaller dark star (walnut: a foot; glass: the black stand with a lit edge)
    const baseG = new TT.ExtrudeGeometry(starShape(.7, .4, .5), { depth: .12, bevelEnabled: false, curveSegments: 4 }); baseG.rotateX(Math.PI / 2); baseG.translate(0, .02, 0);
    const base = new TT.Mesh(baseG, phys({ color: L.base, roughness: .4, metalness: L.baseMetal || 0, envMapIntensity: 1 })); base.position.y = -.12; base.receiveShadow = true; g.add(base);
    // dimples: a shallow cup in each hole (instanced) so a marble sits IN the board
    const cupG = geo('cup', () => { const a = []; const n = LO() ? 3 : 4; for (let k = 0; k <= n; k++) { const q = k / n * Math.PI / 2; a.push(new TT.Vector2(Math.sin(q) * .19, -Math.cos(q) * .07)); } const lg = new TT.LatheGeometry(a, LO() ? 10 : 14); return lg; });
    const cupM = phys({ color: L.cup, roughness: .6, side: TT.BackSide, envMapIntensity: .5 });
    const e = E(), cups = new TT.InstancedMesh(cupG, cupM, e.N), m4 = new TT.Matrix4();
    const ringG = geo('hring', () => { const t = new TT.TorusGeometry(.205, .016, 4, LO() ? 12 : 16); t.rotateX(Math.PI / 2); return t; });
    const rings = new TT.InstancedMesh(ringG, rimM, e.N);
    for (let i = 0; i < e.N; i++) { const [x, z] = pos(i); m4.makeTranslation(x, TH + .004, z); cups.setMatrixAt(i, m4); m4.makeTranslation(x, TH + .006, z); rings.setMatrixAt(i, m4); }
    cups.receiveShadow = true; rings.receiveShadow = true; g.add(cups, rings);
    g.userData = { look, top: TH, rest: TH + R * .62, pos, R, piece: (k, king) => piece(k, king), W: 2 * (6 + 1.05), H: 2 * (6.93 + 1.05) };
    return g;
  }

  /* ---------- marbles ---------- */
  function swirlTex() { return X.canvasTex('dmSwirl', SZ(256), SZ(256), (g, W) => { g.clearRect(0, 0, W, W); for (let k = 0; k < 3; k++) { g.save(); g.translate(W / 2, W / 2); g.rotate(k * Math.PI * 2 / 3); const gr = g.createLinearGradient(0, -W * .5, 0, W * .5); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -W * .46); g.bezierCurveTo(W * .3, -W * .2, -W * .3, W * .2, 0, W * .46); g.bezierCurveTo(-W * .12, W * .2, W * .12, -W * .2, 0, -W * .46); g.fill(); g.restore(); } }); }
  // natural stones, one per colour: carnelian · amethyst · malachite · lapis lazuli · tiger's eye · moonstone
  function stoneTex(k) {
    return X.canvasTex('dmStone' + k, SZ(512), SZ(256), (g, W, H) => {
      H = H || W / 2; const r = rnd(k * 71 + 5);
      const band = (cols, n, amp, wl) => { for (let y = 0; y < H; y++) { const t = y / H; let v = 0; for (let q = 0; q < n; q++) v += Math.sin(t * wl * (q + 1) + q * 1.7) / (q + 1); const c = cols[Math.floor((v * amp + 10) % cols.length)]; g.fillStyle = c; g.fillRect(0, y, W, 1); } };
      if (k === 0) { band(['#c03a22', '#c84428', '#d0522e', '#b8361e', '#cc4a2a'], 4, 1.6, 9); g.fillStyle = 'rgba(255,200,150,.12)'; for (let n = 0; n < 60; n++) { g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 6 + r() * 14, 0, 0, Math.PI * 2); g.fill(); } }
      else if (k === 1) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5a2f8f'); gr.addColorStop(.5, '#8e5cc9'); gr.addColorStop(1, '#4a2577'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let n = 0; n < 90; n++) { g.fillStyle = `rgba(${r() < .5 ? '230,210,255' : '40,10,70'},${.08 + r() * .14})`; g.beginPath(); const x = r() * W, y = r() * H, s = 6 + r() * 26; g.moveTo(x, y - s); g.lineTo(x + s * .6, y); g.lineTo(x, y + s); g.lineTo(x - s * .6, y); g.fill(); } }
      else if (k === 2) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const d = Math.hypot(x - W * .3, (y - H * .5) * 2) + Math.sin(x / 23) * 8, v = Math.sin(d / 5.2); g.fillStyle = v > .55 ? '#0b4a2c' : v > -.1 ? '#1f8a52' : v > -.6 ? '#2fae6a' : '#5fd096'; g.fillRect(x, y, 2, 1); } }
      else if (k === 3) { g.fillStyle = '#1f3f9a'; g.fillRect(0, 0, W, H); for (let n = 0; n < 220; n++) { g.fillStyle = `rgba(${r() < .5 ? '10,25,80' : '70,110,210'},${.15 + r() * .3})`; g.beginPath(); g.arc(r() * W, r() * H, 3 + r() * 14, 0, Math.PI * 2); g.fill(); } for (let n = 0; n < 160; n++) { g.fillStyle = `rgba(232,200,110,${.6 + r() * .4})`; g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2); } for (let n = 0; n < 18; n++) { g.fillStyle = 'rgba(235,235,240,.22)'; g.beginPath(); g.ellipse(r() * W, r() * H, 6 + r() * 18, 2 + r() * 6, r() * 3, 0, Math.PI * 2); g.fill(); } }
      else if (k === 4) { band(['#7a4810', '#a86e1e', '#c98a2a', '#8f5a16', '#d9a03a', '#9a6418'], 3, 1.4, 5); const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, 'rgba(255,225,150,0)'); sk.addColorStop(.45, 'rgba(255,225,150,.35)'); sk.addColorStop(.55, 'rgba(255,225,150,.35)'); sk.addColorStop(1, 'rgba(255,225,150,0)'); g.fillStyle = sk; g.fillRect(0, 0, W, H); }
      else { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f4f2ee'); gr.addColorStop(.5, '#e6e4ea'); gr.addColorStop(1, '#f7f6f2'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let n = 0; n < 50; n++) { g.fillStyle = `rgba(${r() < .6 ? '150,180,235' : '255,255,255'},${.06 + r() * .12})`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, Math.PI * 2); g.fill(); } }
    });
  }
  // cloisonné: the colour in cells of gold wire (scrolls and petals); the second canvas marks the wire as metal
  function enamelTex(k, metal) {
    return X.canvasTex('dmEnamel' + k + (metal ? 'm' : ''), SZ(512), SZ(256), (g, W, H) => {
      H = H || W / 2; const r = rnd(k * 13 + 3);
      if (metal) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, CSS[k]); gr.addColorStop(.5, k === 5 ? '#f6f1e4' : CSS[k]); gr.addColorStop(1, CSS[k]); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(255,255,255,${.04 + r() * .06})`; g.beginPath(); g.arc(r() * W, r() * H, 6 + r() * 20, 0, Math.PI * 2); g.fill(); } }
      g.strokeStyle = metal ? '#fff' : '#e3b54e'; g.lineWidth = W / 170; g.lineCap = 'round';
      const n = 6;
      for (let q = 0; q < n; q++) { const cx = (q + .5) * W / n, cy = H / 2; for (let p = 0; p < 6; p++) { g.save(); g.translate(cx, cy); g.rotate(p * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(W * .03, -H * .08, W * .05, -H * .02, 0, -H * .2); g.bezierCurveTo(-W * .05, -H * .02, -W * .03, -H * .08, 0, 0); g.stroke(); g.restore(); } g.beginPath(); g.arc(cx, cy, W * .012, 0, Math.PI * 2); g.stroke(); }
      for (const y of [H * .12, H * .88]) { g.beginPath(); for (let x = 0; x <= W; x += 4) { const yy = y + Math.sin(x / W * Math.PI * 12) * H * .03; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
      g.beginPath(); g.moveTo(0, H * .02); g.lineTo(W, H * .02); g.moveTo(0, H * .98); g.lineTo(W, H * .98); g.stroke();
    });
  }
  // turned rings on the machined metal (a bump map of fine lathe lines and two grooves)
  function latheTex() { return X.canvasTex('dmLathe', 16, SZ(256), (g, W, H) => { H = H || 256; for (let y = 0; y < H; y++) { const t = y / H, groove = Math.abs(t - .3) < .012 || Math.abs(t - .7) < .012; const v = groove ? 40 : 128 + Math.sin(y * 2.1) * 18; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, W, 1); } }); }
  // a jeweller's light box for the marbles: black surroundings, two big soft boxes, a strip light and a warm bounce — the
  // high-contrast reflections that make glass, crystal and polished metal read as precious (the room's own light is soft)
  let studio = null;
  function studioEnv() {
    if (studio !== null) return studio;
    try {
      const TT = T(), R0 = X.renderer && X.renderer(); if (!R0 || !TT.PMREMGenerator) return (studio = undefined);
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#62626c'); bg.addColorStop(.45, '#24242a'); bg.addColorStop(.6, '#2e2a26'); bg.addColorStop(1, '#4a4034'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
      const box = (x, y, w, h, col, blur) => { g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); };
      box(120, 70, 210, 150, '#ffffff', 6); box(600, 90, 170, 120, '#fff4e4', 6); box(380, 20, 260, 26, '#ffffff', 3); box(860, 160, 90, 200, '#dfe8ff', 8);
      box(0, 400, 1024, 112, '#6a5a44', 30);
      const tx = new TT.CanvasTexture(c); tx.mapping = TT.EquirectangularReflectionMapping; tx.encoding = TT.sRGBEncoding;
      const pm = new TT.PMREMGenerator(R0); studio = pm.fromEquirectangular(tx).texture; pm.dispose(); tx.dispose();
    } catch (e) { studio = undefined; }
    return studio;
  }
  function pieceMat(k, set) {
    return mat(set + k, () => { const m0 = pieceMat0(k, set), env = studioEnv(); if (env) m0.envMap = env; return m0; });
  }
  function pieceMat0(k, set) {
    return (() => {
      const c = COL[k], TT = T();
      if (set === 'blown') {   // (2026-11-30) real glass: transmission with refraction (ior 1.52), the colour from absorption through its depth (attenuation), the vane and the seeds seen bent through it; lite: the old see-through shell
        if (X.lite) { const m = phys({ color: c, roughness: 0, metalness: .35, transparent: true, opacity: .38, envMapIntensity: 3.4 }); m.depthWrite = false; return m; }
        const tint = new TT.Color(c).lerp(new TT.Color(0xffffff), .55);
        const m = phys({ color: tint.getHex(), roughness: .015, metalness: 0, transmission: 1, thickness: R * 1.7, ior: 1.52, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2 });
        if ('attenuationColor' in m) { m.attenuationColor = new TT.Color(c).convertSRGBToLinear ? new TT.Color(c).convertSRGBToLinear() : new TT.Color(c); m.attenuationDistance = R * 2; }
        if ('specularIntensity' in m) m.specularIntensity = 1;
        return m;
      }
      if (set === 'crystal') { const m = phys({ color: new TT.Color(c).multiplyScalar(.8).getHex(), roughness: 0, metalness: .78, transparent: true, opacity: .9, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 4 }); m.flatShading = true; return m; }
      if (set === 'metal') { const mc = [0xb8483a, 0x7a5aa8, 0x3f8a5a, 0x3a64b0, 0xd9a933, 0xd8d4cc][k]; return phys({ color: mc, roughness: .17, metalness: 1, clearcoat: .8, clearcoatRoughness: .06, bumpMap: latheTex(), bumpScale: .004, envMapIntensity: 1.7 }); }
      if (set === 'pearl') { const pc = new TT.Color(c).lerp(new TT.Color(0xffffff), .5); const m = phys({ color: pc.getHex(), roughness: .26, metalness: .08, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.5 }); if (!X.lite && 'sheen' in m) { try { m.sheen = 1; if (m.sheenColor) m.sheenColor.set(0xffe2ee); } catch (e) {} } return m; }
      if (set === 'enamel') { const m = phys({ map: enamelTex(k), color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.4 }); return m; }
      return phys({ map: stoneTex(k), color: 0xffffff, roughness: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.2 });   // stone
    })();
  }
  const crownM = () => mat('crown', () => phys({ color: 0xffcf5a, roughness: .22, metalness: 1, envMapIntensity: 1.6 }));
  function crown() {   // a gold coronet: a band whose top rises in ten points, a pearl on every other point
    const TT = T(), g = new TT.Group();
    const band = geo('crBand', () => {
      const n = 20, r0 = .2, r1 = .175, y0 = 0, pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2, top = i % 2 ? .1 : .2, c = Math.cos(q), s = Math.sin(q); pos.push(c * r0, y0, s * r0, c * r1 * .96, top, s * r1 * .96); }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const bg = new TT.BufferGeometry(); bg.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); return bg;
    });
    const m = mat('crownD', () => { const mm = phys({ color: 0xffcf5a, roughness: .18, metalness: 1, envMapIntensity: 1.8 }); mm.side = TT.DoubleSide; return mm; });
    g.add(new TT.Mesh(band, m));
    const lip = new TT.Mesh(geo('crLip', () => { const t = new TT.TorusGeometry(.2, .016, 6, 28); t.rotateX(Math.PI / 2); return t; }), crownM()); g.add(lip);
    const pm = mat('crPearl', () => phys({ color: 0xfff6ea, roughness: .25, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.4 }));
    for (let a = 0; a < 5; a++) { const q = (a * 2 + 1) / 10 * Math.PI * 2 + Math.PI / 10 * 0, b = new TT.Mesh(geo('crP', () => new TT.SphereGeometry(.024, 10, 8)), pm); const qq = (a * 4) / 20 * Math.PI * 2; b.position.set(Math.cos(qq) * .168, .215, Math.sin(qq) * .168); g.add(b); }
    const gem = new TT.Mesh(geo('crG', () => new TT.OctahedronGeometry(.035, 0)), mat('crGem', () => { const mm = phys({ color: 0xc0182a, roughness: 0, metalness: .3, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.4 }); mm.flatShading = true; return mm; })); gem.position.set(0, .06, .2); g.add(gem);
    return g;
  }
  // k: the colour's point (0..5); king: the Japanese rule's king; set: one of SETS. The group's origin is the marble's resting
  // point on the board top (y = 0 is the top surface), so the adapter places it at y = userData.top.
  function piece(k, king, set) {
    set = SETS.includes(set) ? set : (X.PIECES && X.PIECES.diamond ? X.PIECES.diamond.get() : 'marble');
    const TT = T(), g = new TT.Group(), M = pieceMat(k, set), seg = LO() ? 18 : 32, ring = LO() ? 12 : 20;
    let body, h = R * 2 * .82;
    if (set === 'crystal') {   // a brilliant cut, table up: crown, girdle, pavilion (8 facets round — flat shaded)
      const cg = geo('cry', () => { const a = [[0, -.06], [.12, .03], [.27, .19], [.34, .28], [.345, .31], [.29, .4], [.2, .47], [0, .47]]; const lg = new TT.LatheGeometry(a.map(([x, y]) => new TT.Vector2(x, y)), 16); return lg.toNonIndexed ? lg.toNonIndexed() : lg; });
      body = new TT.Mesh(cg, M); body.rotation.y = Math.PI / 16; h = .47;
      const core = new TT.Mesh(geo('cryC', () => new TT.ConeGeometry(.2, .26, 16, 1).rotateX(Math.PI)), mat('cryC' + k, () => new TT.MeshBasicMaterial({ color: new TT.Color(COL[k]).lerp(new TT.Color(0xffffff), .55), transparent: true, opacity: .55, depthWrite: false })));
      core.position.y = .14; g.add(core);
    } else {
      body = new TT.Mesh(geo('sph' + seg, () => new TT.SphereGeometry(R, seg, ring)), M); body.position.y = R * .62;
      if (set === 'blown') {   // the cat's-eye vane inside and a few seeds (the little air bubbles of hand-blown glass), seen through the glass; lite: a back-face shell for the body
        if (X.lite) { const inner = new TT.Mesh(geo('sphIn', () => new TT.SphereGeometry(R * .97, seg, ring)), mat('glIn' + k, () => new TT.MeshStandardMaterial({ color: new TT.Color(COL[k]).multiplyScalar(.85), emissive: new TT.Color(COL[k]).multiplyScalar(.3), side: TT.BackSide, roughness: .2, metalness: .1 })));
          inner.position.y = R * .62; inner.renderOrder = 2; g.add(inner); }
        else { const sm = mat('seed', () => new TT.MeshStandardMaterial({ color: 0xffffff, roughness: 0, metalness: .6, envMapIntensity: 3 })), sr = rnd(k * 31 + 5);
          for (let b = 0; b < 4; b++) { const q = new TT.Mesh(geo('seedG', () => new TT.SphereGeometry(1, 6, 4)), sm), r0 = R * (.35 + sr() * .45), a0 = sr() * Math.PI * 2, y0 = (sr() - .5) * R * .9; q.scale.setScalar(R * (.025 + sr() * .03)); q.position.set(Math.cos(a0) * r0, R * .62 + y0, Math.sin(a0) * r0); g.add(q); } }
        const vm = mat('vane' + k, () => { const c = new TT.Color(COL[k]); return new TT.MeshStandardMaterial({ color: c, map: swirlTex(), alphaTest: .35, side: TT.DoubleSide, roughness: .35, emissive: new TT.Color(COL[k]).multiplyScalar(.35) }); });
        body.renderOrder = 3; for (let v = 0; v < 3; v++) { const pl = new TT.Mesh(geo('vane', () => new TT.PlaneGeometry(R * 1.45, R * 1.45)), vm); pl.position.y = R * .62; pl.rotation.set(.35, v * Math.PI / 3 + .3, .2); g.add(pl); }
      }
      if (set === 'stone' || set === 'enamel') body.rotation.set(.25, k * 1.1, .15);
    }
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    if (king) { const c = crown(); c.position.y = h - .02; g.add(c); h += .16; }
    const sh = X.contact ? X.contact(R * .95, .5) : null; if (sh) { sh.position.y = .004; g.add(sh); g.userData.sh = sh; }
    g.userData.h = h; g.userData.k = k; g.userData.set = set;
    return g;
  }

  X.MODELS.diamond = function (live) {
    const g = board(), U = g.userData, Y = U.top;
    if (live || !E()) return g;
    // a showcase: three players racing across the star (Japanese colours: red, green, yellow)
    const s = E().newGame('std', 3), rng = rnd(7);
    for (let k = 0; k < 24; k++) { const ms = E().moves(s); ms.sort((a, b) => E().gain(s, b, s.turn) - E().gain(s, a, s.turn)); E().apply(s, ms[Math.floor(rng() * Math.min(3, ms.length))]); }
    for (let i = 0; i < E().N; i++) { const v = s.b[i]; if (!v) continue; const p = piece(s.pts[(v & 15) - 1], false); const [x, z] = pos(i); p.position.set(x, Y, z); g.add(p); }
    g.scale.setScalar(.62);
    return g;
  };
  X.diamond = { board, piece, LOOKS, SETS, COL, CSS, pos, R, TH };
})();
