/* =====================================================================
   Pinball — "からくり天文台" (the clockwork observatory): the table's art and toys.
   Everything is painted at load time on canvases (no image files): the playfield (a star chart over deep indigo, a walnut
   marquetry lower field with brass inlay), the backglass, the bumper caps, the drop/stand-up faces, the plastics,
   and the toys (the observatory dome over the scoop, the orrery over the pop bumpers).
   ===================================================================== */
(function (root) {
  'use strict';
  const D2R = Math.PI / 180;

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // the real star patterns of the six constellations (positions relative, roughly as seen; y up), and their figure lines
  const CONST = {
    orion: { s: [[0, 1], [.62, .95], [.16, .5], [.31, .47], [.46, .44], [.05, -.05], [.7, 0], [.35, 1.25], [-.1, 1.3], [.85, 1.25]], l: [[0, 2], [2, 3], [3, 4], [4, 1], [2, 5], [4, 6], [0, 7], [1, 7], [0, 8], [1, 9]] },
    cygnus: { s: [[0, 1], [0, .55], [0, .15], [0, -.35], [-.45, .62], [-.85, .7], [.45, .5], [.82, .44]], l: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [1, 6], [6, 7]] },
    scorpius: { s: [[.8, 1], [.72, .78], [.62, .6], [.5, .42], [.35, .25], [.25, 0], [.25, -.25], [.1, -.45], [-.15, -.5], [-.35, -.35], [-.4, -.12], [.95, .82], [.88, 1.18]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [1, 11], [0, 12]] },
    lyra: { s: [[0, 1], [.22, .62], [.42, .58], [.12, .2], [.32, .16]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
    cassiopeia: { s: [[-.9, .5], [-.45, .1], [0, .35], [.45, -.05], [.9, .3]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    pegasus: { s: [[-.5, .5], [.5, .5], [.5, -.45], [-.5, -.45], [-1, .95], [1.1, -.2], [1.45, -.1], [1, .95]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [2, 5], [5, 6], [1, 7]] },
  };
  const MODES = ['orion', 'cygnus', 'scorpius', 'lyra', 'cassiopeia', 'pegasus'];
  const MODE_NAMES = ['ORION', 'CYGNUS', 'SCORPIUS', 'LYRA', 'CASSIOPEIA', 'PEGASUS'];

  /* ---------------- the playfield ---------------- */
  function playfield(T, opt) {
    const THREE = root.THREE, lite = opt && opt.lite;
    const W = T.W, H = T.H, Y0 = -60, PW = lite ? 1024 : 1536, sc = PW / W, PH = Math.round((H - Y0) * sc);
    const c = canvas(PW, PH), g = c.getContext('2d');
    const X = x => x * sc, Y = y => (H - y) * sc, R = r => r * sc;
    const r = rng(1234);

    // 1) the night: deep indigo, a warmer glow toward the centre, darker at the top
    let gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#050817'); gr.addColorStop(.4, '#0d1636'); gr.addColorStop(1, '#131a36'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    gr = g.createRadialGradient(X(238), Y(520), 0, X(238), Y(520), R(430)); gr.addColorStop(0, 'rgba(64,84,168,.38)'); gr.addColorStop(.55, 'rgba(36,46,104,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    // the milky way and the nebulae: a painted cloud field from layered noise (soft lit clouds, dark dust lanes along the band)
    {
      const NW = lite ? 160 : 240, NH = Math.round(NW * PH / PW), nc = canvas(NW, NH), ng = nc.getContext('2d'), id = ng.createImageData(NW, NH), d = id.data;
      const vn = noise2(rng(77)), vn2 = noise2(rng(78)), fbm = (f, x, y, o) => { let s = 0, a = .5, k = 1; for (let i = 0; i < o; i++) { s += a * f(x * k, y * k); a *= .5; k *= 2.03; } return s; };
      // the band: from the upper left down to the right, a gentle curve
      const bandC = t => [30 + t * 470, 1080 - t * 800 + 60 * Math.sin(t * 3.1)];
      for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
        const x = i / NW * W, y = H - j / NH * (H - Y0);
        // the distance to the band's centre line (the line's normal is near enough constant)
        const t = Math.max(0, Math.min(1, ((x - 30) * 470 + (1080 - y) * 800) / (470 * 470 + 800 * 800))), c0 = bandC(t);
        const dist = ((x - c0[0]) * 800 + (y - c0[1]) * 470) / 928, wid = 70 + 40 * Math.sin(t * 5 + 1);
        const band = Math.exp(-dist * dist / (wid * wid)) * (.55 + .45 * Math.sin(t * Math.PI));
        const n = fbm(vn, x / 70, y / 70, 5), m = fbm(vn2, x / 34, y / 34, 4);
        const dust = Math.pow(Math.max(0, 1 - Math.abs(m - .5) * 5), 3) * Math.exp(-dist * dist / (wid * wid * .25));
        let v = band * (n * 1.25 - .18) * (1 - dust * .85);
        // two faint nebulae off the band (rose, teal)
        const nb1 = Math.exp(-(((x - 410) ** 2) + ((y - 980) ** 2)) / (2 * 60 * 60)) * (n * 1.4 - .3), nb2 = Math.exp(-(((x - 70) ** 2) + ((y - 820) ** 2)) / (2 * 55 * 55)) * (m * 1.3 - .25);
        v = Math.max(0, v); const p1 = Math.max(0, nb1), p2 = Math.max(0, nb2);
        const core = Math.max(0, v - .25) * 1.6;
        const k = (j * NW + i) * 4;
        d[k] = Math.min(255, 255 * (v * .55 + core * .55 + p1 * .7 + p2 * .12));
        d[k + 1] = Math.min(255, 255 * (v * .55 + core * .42 + p1 * .22 + p2 * .45));
        d[k + 2] = Math.min(255, 255 * (v * .95 + core * .3 + p1 * .45 + p2 * .55));
        d[k + 3] = 255;
      }
      ng.putImageData(id, 0, 0);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .62; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(nc, 0, 0, PW, PH); g.restore();
    }
    // stars: many faint, some bright with a halo, a few with diffraction spikes; denser along the band
    for (let i = 0; i < (lite ? 3000 : 6400); i++) {
      let x = r() * W, y = Y0 + r() * (H - Y0);
      if (i % 3 === 0) { const t = r(); x = 30 + t * 470 + (r() - .5) * 110; y = 1080 - t * 800 + 60 * Math.sin(t * 3.1) + (r() - .5) * 110; }
      const m = Math.pow(r(), 5), rad = (.18 + m * 1.1) * sc * .5;
      const col = r() < .12 ? '255,210,170' : r() < .2 ? '180,210,255' : '235,238,255';
      g.fillStyle = `rgba(${col},${.25 + m * .75})`; g.beginPath(); g.arc(X(x), Y(y), Math.max(.5, rad), 0, Math.PI * 2); g.fill();
      if (m > .45) { const hg = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), rad * 6); hg.addColorStop(0, `rgba(${col},.35)`); hg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = hg; g.fillRect(X(x) - rad * 6, Y(y) - rad * 6, rad * 12, rad * 12); }
      if (m > .72) { g.save(); g.globalCompositeOperation = 'lighter'; [0, Math.PI / 2].forEach(a => { const L = rad * 14; const lg = g.createLinearGradient(X(x) - Math.cos(a) * L, Y(y) - Math.sin(a) * L, X(x) + Math.cos(a) * L, Y(y) + Math.sin(a) * L); lg.addColorStop(0, `rgba(${col},0)`); lg.addColorStop(.5, `rgba(${col},.55)`); lg.addColorStop(1, `rgba(${col},0)`); g.strokeStyle = lg; g.lineWidth = Math.max(.6, rad * .35); g.beginPath(); g.moveTo(X(x) - Math.cos(a) * L, Y(y) - Math.sin(a) * L); g.lineTo(X(x) + Math.cos(a) * L, Y(y) + Math.sin(a) * L); g.stroke(); }); g.restore(); }
    }

    // 2) the star chart: engraved brass circles (declination), spokes (right ascension), hour numerals, the ecliptic
    const engrave = (draw, w, a) => {   // a brass line with a dark cut beside it and a light edge (an engraving under clear coat)
      g.save(); g.lineCap = 'round';
      g.strokeStyle = `rgba(10,6,2,${.55 * a})`; g.lineWidth = w * sc * 1.8; g.translate(sc * .35, sc * .35); draw(); g.stroke();
      g.translate(-sc * .35, -sc * .35); g.strokeStyle = `rgba(214,170,86,${a})`; g.lineWidth = w * sc; draw(); g.stroke();
      g.strokeStyle = `rgba(255,236,180,${.35 * a})`; g.lineWidth = w * sc * .35; g.translate(-sc * .2, -sc * .2); draw(); g.stroke(); g.restore();
    };
    const CC = [238, 560];
    [150, 215, 290, 370].forEach((rr, i) => engrave(() => { g.beginPath(); g.arc(X(CC[0]), Y(CC[1]), R(rr), 0, Math.PI * 2); }, i === 1 ? .9 : .45, i === 1 ? .75 : .36));
    for (let k = 0; k < 24; k++) { const a = k * 15 * D2R; engrave(() => { g.beginPath(); g.moveTo(X(CC[0] + Math.cos(a) * 150), Y(CC[1] + Math.sin(a) * 150)); g.lineTo(X(CC[0] + Math.cos(a) * 370), Y(CC[1] + Math.sin(a) * 370)); }, .3, .26); }
    // the hour circle: twenty-four Roman numerals just inside the bold ring
    { const NUM = ['XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let k = 0; k < 24; k++) { const a = (90 - k * 15) * D2R, x = CC[0] + Math.cos(a) * 205, y = CC[1] + Math.sin(a) * 205; if (y < 400) continue; g.save(); g.translate(X(x), Y(y)); g.rotate(-a + Math.PI / 2); g.font = `600 ${R(5)}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(NUM[k], sc * .4, sc * .4); g.fillStyle = 'rgba(226,186,106,.8)'; g.fillText(NUM[k], 0, 0); g.restore(); } }
    // the ecliptic: an off-centre ring with degree ticks and the twelve signs' places
    const EC = [250, 600], ER = 250, ecs = Math.cos(-12 * D2R), esn = Math.sin(-12 * D2R), ep = (a, rr) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr * .93; return [EC[0] + x * ecs - y * esn, EC[1] + x * esn + y * ecs]; };
    engrave(() => { g.beginPath(); g.ellipse(X(EC[0]), Y(EC[1]), R(ER), R(ER * .93), -12 * D2R, 0, Math.PI * 2); }, 1.1, .8);
    engrave(() => { g.beginPath(); g.ellipse(X(EC[0]), Y(EC[1]), R(ER - 9), R((ER - 9) * .93), -12 * D2R, 0, Math.PI * 2); }, .5, .6);
    for (let k = 0; k < 120; k++) { const a = k * 3 * D2R, l = k % 10 === 0 ? 9 : k % 5 === 0 ? 6 : 3.5, p0 = ep(a, ER - 9), p1 = ep(a, ER - 9 + l); engrave(() => { g.beginPath(); g.moveTo(X(p0[0]), Y(p0[1])); g.lineTo(X(p1[0]), Y(p1[1])); }, .3, .6); }
    for (let k = 0; k < 12; k++) { const a = (k * 30 + 15) * D2R, p = ep(a, ER + 10); g.save(); g.translate(X(p[0]), Y(p[1])); g.rotate(-a); g.fillStyle = 'rgba(214,170,86,.75)'; g.beginPath(); g.moveTo(0, -R(4)); g.lineTo(R(2.2), 0); g.lineTo(0, R(4)); g.lineTo(-R(2.2), 0); g.closePath(); g.fill(); g.restore(); }

    // 3) the constellations: the six of tonight's sky, dotted figures with their Latin names
    const drawConst = (key, cx, cy, size, a, rot, name) => {
      const C = CONST[key], cs = Math.cos(rot || 0), sn = Math.sin(rot || 0), pt = i => { const [u, v] = C.s[i]; return [cx + (u * cs - v * sn) * size, cy + (u * sn + v * cs) * size]; };
      g.save(); g.strokeStyle = `rgba(150,190,255,${.36 * a})`; g.lineWidth = R(.7); g.setLineDash([R(2.4), R(1.6)]);
      C.l.forEach(([i, j]) => { const p = pt(i), q = pt(j); g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); });
      g.setLineDash([]);
      C.s.forEach((_, i) => { const p = pt(i), rr = R(i % 3 === 0 ? 2.2 : 1.6); const hg = g.createRadialGradient(X(p[0]), Y(p[1]), 0, X(p[0]), Y(p[1]), rr * 3.2); hg.addColorStop(0, `rgba(255,250,235,${.95 * a})`); hg.addColorStop(.3, `rgba(220,230,255,${.5 * a})`); hg.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = hg; g.fillRect(X(p[0]) - rr * 3.2, Y(p[1]) - rr * 3.2, rr * 6.4, rr * 6.4); });
      if (name) { const p = pt(0); g.font = `italic 500 ${R(4.4)}px "Cormorant Garamond", Georgia, serif`; g.textAlign = 'center'; g.fillStyle = `rgba(170,200,255,${.6 * a})`; g.fillText(name, X(cx + size * .3), Y(cy - size * .75)); }
      g.restore();
    };
    drawConst('orion', 300, 760, 44, .9, .1, 'Orion'); drawConst('cygnus', 128, 760, 46, .8, -.2, 'Cygnus'); drawConst('scorpius', 395, 470, 50, .75, .3, 'Scorpius');
    drawConst('lyra', 96, 470, 32, .8, 0, 'Lyra'); drawConst('cassiopeia', 250, 980, 30, .85, -.1, 'Cassiopeia'); drawConst('pegasus', 360, 640, 34, .7, .2, 'Pegasus');

    // 4) the lower field: the observatory's floor, walnut with maple and ebony marquetry, brass stringing, an engraved
    //    clockwork (two gear trains under the slingshots, the balance wheel with its hairspring between the flippers)
    const floorY = 395, arcY = x => { const t = x / W; return (1 - t) * (1 - t) * (floorY - 40) + 2 * t * (1 - t) * (floorY + 40) + t * t * (floorY - 40); };
    const floorPath = (off) => { g.beginPath(); g.moveTo(0, Y(floorY - 40 - off)); g.quadraticCurveTo(X(W / 2), Y(floorY + 40 - off), X(W), Y(floorY - 40 - off)); };
    g.save();
    floorPath(0); g.lineTo(X(W), PH); g.lineTo(0, PH); g.closePath(); g.clip();
    const wood = woodCanvas(PW, Math.round(R(floorY + 120)), r);
    g.drawImage(wood, 0, Y(floorY + 60));
    // a sunburst of book-matched veneer from the balance wheel: alternating light and dark leaves, fading out upward
    { const O = [238, 112];
      for (let k = 0; k < 28; k++) {
        const a0 = (k / 28) * Math.PI * 2, a1 = a0 + Math.PI * 2 / 28, L = 520;
        const lg = g.createRadialGradient(X(O[0]), Y(O[1]), R(60), X(O[0]), Y(O[1]), R(L)); const lc = k % 2 ? '255,222,170' : '18,8,2'; lg.addColorStop(0, `rgba(${lc},${k % 2 ? .07 : .13})`); lg.addColorStop(.55, `rgba(${lc},${k % 2 ? .035 : .06})`); lg.addColorStop(1, `rgba(${lc},0)`);
        g.fillStyle = lg; g.beginPath(); g.moveTo(X(O[0]), Y(O[1])); g.lineTo(X(O[0] + Math.cos(a0) * L), Y(O[1] + Math.sin(a0) * L)); g.lineTo(X(O[0] + Math.cos(a1) * L), Y(O[1] + Math.sin(a1) * L)); g.closePath(); g.fill();
        // the inlay line between two leaves (a thread of holly), fading out
        const sg = g.createLinearGradient(X(O[0]), Y(O[1]), X(O[0] + Math.cos(a0) * 300), Y(O[1] + Math.sin(a0) * 300)); sg.addColorStop(0, 'rgba(240,214,160,.32)'); sg.addColorStop(1, 'rgba(240,214,160,0)'); g.strokeStyle = sg; g.lineWidth = R(.45); g.beginPath(); g.moveTo(X(O[0] + Math.cos(a0) * 62), Y(O[1] + Math.sin(a0) * 62)); g.lineTo(X(O[0] + Math.cos(a0) * 300), Y(O[1] + Math.sin(a0) * 300)); g.stroke();
      }
    }
    // the engraved clockwork
    const gearPath = (cx, cy, rr, teeth, rot) => { g.beginPath(); const N = teeth * 4; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2 + (rot || 0), q = i % 4, k = q === 0 || q === 1 ? 1 : .88; const tt = t + (q === 1 ? -.2 : q === 2 ? .2 : 0) * Math.PI * 2 / N; const x = cx + Math.cos(tt) * rr * k, y = cy + Math.sin(tt) * rr * k; i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.closePath(); };
    const gear = (cx, cy, rr, teeth, rot, spokes) => {
      // a darker recess under the wheel (an inlay of darker wood), then the outline, the rim, the spokes and the hub
      g.save(); gearPath(cx, cy, rr, teeth, rot); g.fillStyle = 'rgba(16,7,2,.32)'; g.fill(); g.restore();
      engrave(() => gearPath(cx, cy, rr, teeth, rot), .55, .7);
      engrave(() => { g.beginPath(); g.arc(X(cx), Y(cy), R(rr * .74), 0, Math.PI * 2); }, .45, .6);
      engrave(() => { g.beginPath(); g.arc(X(cx), Y(cy), R(rr * .16), 0, Math.PI * 2); }, .5, .75);
      for (let s = 0; s < (spokes || 5); s++) { const a = rot + s * Math.PI * 2 / (spokes || 5); engrave(() => { g.beginPath(); g.moveTo(X(cx + Math.cos(a - .09) * rr * .16), Y(cy + Math.sin(a - .09) * rr * .16)); g.quadraticCurveTo(X(cx + Math.cos(a + .25) * rr * .45), Y(cy + Math.sin(a + .25) * rr * .45), X(cx + Math.cos(a) * rr * .74), Y(cy + Math.sin(a) * rr * .74)); }, .4, .55); }
      g.save(); g.fillStyle = 'rgba(226,186,106,.85)'; g.beginPath(); g.arc(X(cx), Y(cy), R(rr * .06), 0, Math.PI * 2); g.fill(); g.restore();
    };
    // the trains mesh (centre distances = the sum of the radii, nearly)
    gear(104, 304, 48, 22, .05, 6); gear(104 + 64 * Math.cos(-.95), 304 + 64 * Math.sin(-.95), 18, 9, .3, 4);
    gear(372, 304, 48, 22, .2, 6); gear(372 - 64 * Math.cos(-.95), 304 + 64 * Math.sin(-.95), 18, 9, .1, 4);
    // the balance wheel: a rim on three arms, the hairspring spiral, the screws round the rim
    { const O = [238, 112], RR = 56;
      // an ebony disc under the wheel, a maple ring inlaid round it
      gr = g.createRadialGradient(X(O[0]), Y(O[1] + 14), R(4), X(O[0]), Y(O[1]), R(RR + 8)); gr.addColorStop(0, '#2a180c'); gr.addColorStop(1, '#0e0703'); g.fillStyle = gr; g.beginPath(); g.arc(X(O[0]), Y(O[1]), R(RR + 8), 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(226,196,140,.5)'; g.lineWidth = R(2.2); g.beginPath(); g.arc(X(O[0]), Y(O[1]), R(RR + 9), 0, Math.PI * 2); g.stroke();
      engrave(() => { g.beginPath(); g.arc(X(O[0]), Y(O[1]), R(RR), 0, Math.PI * 2); }, 1.1, .9);
      engrave(() => { g.beginPath(); g.arc(X(O[0]), Y(O[1]), R(RR - 6), 0, Math.PI * 2); }, .5, .8);
      for (let s = 0; s < 3; s++) { const a = Math.PI / 2 + s * Math.PI * 2 / 3; engrave(() => { g.beginPath(); g.moveTo(X(O[0] + Math.cos(a) * 8), Y(O[1] + Math.sin(a) * 8)); g.lineTo(X(O[0] + Math.cos(a) * (RR - 6)), Y(O[1] + Math.sin(a) * (RR - 6))); }, .7, .8); }
      engrave(() => { g.beginPath(); for (let i = 0; i <= 400; i++) { const t = i / 400 * Math.PI * 2 * 4.2, rr = 7 + t * .85; const x = O[0] + Math.cos(t) * rr, y = O[1] + Math.sin(t) * rr * .98; i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } }, .35, .7);
      for (let s = 0; s < 16; s++) { const a = s * Math.PI / 8; g.fillStyle = 'rgba(236,198,118,.9)'; g.beginPath(); g.arc(X(O[0] + Math.cos(a) * (RR + 3.5)), Y(O[1] + Math.sin(a) * (RR + 3.5)), R(1.6), 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(40,20,6,.8)'; g.fillRect(X(O[0] + Math.cos(a) * (RR + 3.5)) - R(1.3), Y(O[1] + Math.sin(a) * (RR + 3.5)) - R(.25), R(2.6), R(.5)); }
      engrave(() => { g.beginPath(); g.arc(X(O[0]), Y(O[1]), R(5), 0, Math.PI * 2); }, .7, .9);
    }
    g.restore();
    // brass stringing along the horizon: a bold line, a fine one, rivets; and the field's edge darkened under it
    floorPath(0); engrave(() => floorPath(0), 2.6, 1);
    engrave(() => floorPath(9), .5, .8);
    for (let k = 0; k <= 30; k++) { const x = k / 30 * W, y = arcY(x); g.fillStyle = 'rgba(255,225,150,.85)'; g.beginPath(); g.arc(X(x), Y(y) + R(4.2), R(1.1), 0, Math.PI * 2); g.fill(); }

    // 5) the star chart (the centre dial): an enamel planisphere — the five star sockets of tonight's constellation over a
    //    guilloché ground, the four ranks round the lower rim, the eclipse at the heart, the three moon phases below
    const RC = [238, 432];
    g.save();
    gr = g.createRadialGradient(X(RC[0]), Y(RC[1] + 20), R(8), X(RC[0]), Y(RC[1]), R(82)); gr.addColorStop(0, '#1c2a66'); gr.addColorStop(.7, '#0f1840'); gr.addColorStop(1, '#070b20'); g.fillStyle = gr;
    g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = R(6); g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(80), 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
    // the guilloché: many fine rotated circles (an engine-turned rosette), clipped to the disc
    g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(74), 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(140,160,240,.16)'; g.lineWidth = Math.max(.6, R(.28));
    for (let k = 0; k < 72; k++) { const a = k * 5 * D2R; g.beginPath(); g.arc(X(RC[0] + Math.cos(a) * 22), Y(RC[1] + Math.sin(a) * 22), R(46), 0, Math.PI * 2); g.stroke(); }
    g.restore();
    [80, 76, 74].forEach((rr, i) => engrave(() => { g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(rr), 0, Math.PI * 2); }, i === 0 ? 1.6 : .5, .95));
    for (let k = 0; k < 120; k++) { const a = k * 3 * D2R, l = k % 10 === 0 ? 4 : 2; engrave(() => { g.beginPath(); g.moveTo(X(RC[0] + Math.cos(a) * 80), Y(RC[1] + Math.sin(a) * 80)); g.lineTo(X(RC[0] + Math.cos(a) * (80 + l)), Y(RC[1] + Math.sin(a) * (80 + l))); }, .3, .8); }
    // the constellation-to-be: the five sockets joined by a dotted figure line, a fine arc behind them
    engrave(() => { g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(44), Math.PI * 2 - 162 * D2R, Math.PI * 2 - 18 * D2R); }, .35, .5);
    { const st = [160, 125, 90, 55, 20].map(a => [RC[0] + Math.cos(a * D2R) * 44, RC[1] + Math.sin(a * D2R) * 44]);
      g.save(); g.strokeStyle = 'rgba(190,215,255,.55)'; g.lineWidth = R(.8); g.setLineDash([R(1.8), R(1.8)]); g.beginPath(); st.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); g.restore();
      st.forEach(([x, y]) => { g.save(); g.translate(X(x), Y(y)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = R(k % 2 ? 13 : 17); const lg = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); lg.addColorStop(0, 'rgba(220,235,255,.5)'); lg.addColorStop(1, 'rgba(220,235,255,0)'); g.strokeStyle = lg; g.lineWidth = R(.6); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); } g.restore(); });
    }
    arcText('TONIGHT’S CONSTELLATION', RC[0], RC[1], 61, 90, R(4.2), true, 'rgba(206,222,255,.85)');
    // the heart: the eclipse — a corona of brass rays round the wizard insert
    { g.save(); g.translate(X(RC[0]), Y(RC[1])); g.globalCompositeOperation = 'lighter';
      const cg = g.createRadialGradient(0, 0, R(17), 0, 0, R(34)); cg.addColorStop(0, 'rgba(255,214,140,.5)'); cg.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, R(34), 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 36; k++) { const a = k * 10 * D2R, L = R(k % 2 ? 26 : 30 + (k % 4 === 0 ? 3 : 0)); g.strokeStyle = 'rgba(255,214,140,.55)'; g.lineWidth = R(k % 2 ? .5 : .9); g.beginPath(); g.moveTo(Math.cos(a) * R(19.5), Math.sin(a) * R(19.5)); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); }
      g.restore(); }
    engrave(() => { g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(19.5), 0, Math.PI * 2); }, .8, 1);
    arcText('GRAND ORRERY', RC[0], RC[1], 40.5, 270, R(3.8), false, 'rgba(255,224,160,.95)');
    // the ranks round the lower rim: each lamp's name beside it on the arc
    ['APPRENTICE', 'ASSISTANT', 'ASTRONOMER', 'DIRECTOR'].forEach((s, i) => arcText(s, RC[0], RC[1], 69.6, 225 + i * 30, R(3.3), false, 'rgba(236,200,120,.95)'));
    engrave(() => { g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(58), Math.PI * 2 - 323 * D2R, Math.PI * 2 - 217 * D2R); }, .45, .7);
    // the three moon phases toward the eclipse (under the dial): waxing crescent, half, gibbous; numerals; the legend
    { [212, 238, 264].forEach((x, i) => { label(['I', 'II', 'III'][i], x, 325, R(4.2));
        const mx = X(x), my = Y(344), mr = R(11.5); g.save(); g.strokeStyle = 'rgba(236,200,120,.9)'; g.lineWidth = R(.7); g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.stroke(); g.restore(); });
      plaque('3 ★ CONSTELLATIONS → ECLIPSE', 238, 313.5, R(3.7)); }

    // 6) the insert holes: a dark recess and a thin brass bezel under each lamp (the lit plastic is drawn by the model)
    T.lamps.forEach(l => {
      const x = X(l.x), y = Y(l.y), s = R((l.size || 9) * 1.18), rot = -((l.rot || 90) - 90) * D2R;
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(l.sx || 1, l.sy || 1);
      const shape = () => insertPath(g, l.shape, s);
      g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = R(3); g.fillStyle = '#06060a'; shape(); g.fill();
      g.shadowBlur = 0; g.lineWidth = R(1.1) / Math.max(l.sx || 1, l.sy || 1); g.strokeStyle = 'rgba(220,176,92,.9)'; shape(); g.stroke();
      g.restore();
    });

    // 7) the shots' name plates (brass cartouches under the arrows) and the small engraved labels
    plaque('ORBIT', 40, 522, R(4.6)); plaque('TELESCOPE', 150, 528, R(4.6)); plaque('DOME', 238, 676, R(4.6)); plaque('ECLIPSE', 328, 528, R(4.8)); plaque('ORBIT', 440, 546, R(4.6));
    plaque('LIGHT DOME', 178, 594, R(3.1)); plaque('+10 SEC', 132, 418, R(3.6)); plaque('EXTRA BALL', 402, 420, R(3.4));
    label('ORRERY', 40, 590, R(2.9)); label('ORRERY', 447, 616, R(2.9));
    // the comet's path: its slot runs across the dome's front; a painted comet streams along it, its name and what it gives
    { const y = 612, x0 = 170, x1 = 306;
      g.save(); g.globalCompositeOperation = 'lighter';
      [[-1, x0 - 14], [1, x1 + 14]].forEach(([d, xe]) => { const lg = g.createLinearGradient(X(xe), 0, X(xe + d * 26), 0); lg.addColorStop(0, 'rgba(255,214,140,.55)'); lg.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(X(xe), Y(y + 5)); g.quadraticCurveTo(X(xe + d * 14), Y(y + 2), X(xe + d * 26), Y(y)); g.quadraticCurveTo(X(xe + d * 14), Y(y - 2), X(xe), Y(y - 5)); g.fill(); });
      g.restore();
      engrave(() => { g.beginPath(); g.moveTo(X(x0 - 12), Y(y + 7.5)); g.lineTo(X(x1 + 12), Y(y + 7.5)); }, .5, .9);
      engrave(() => { g.beginPath(); g.moveTo(X(x0 - 12), Y(y - 7.5)); g.lineTo(X(x1 + 12), Y(y - 7.5)); }, .5, .9);
      label('COMET  · +5 SEC ·  JACKPOT +', 238, 600.5, R(2.9)); }
    label('EXTRA BALL', 238, 542, R(3.8)); label('JACKPOT', 238, 582, R(4));
    label('2×', 196, 280, R(4.2)); label('3×', 224, 288, R(4.2)); label('4×', 252, 288, R(4.2)); label('5×', 280, 280, R(4.2));
    label('SHOOT AGAIN', 238, 214, R(4.4)); label('KICKBACK', 34, 172, R(3.4));

    // 8) the finish: a warm varnish, wear and a fine grain; darker toward the cabinet sides
    gr = g.createLinearGradient(0, 0, PW, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.06, 'rgba(0,0,0,0)'); gr.addColorStop(.94, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    g.fillStyle = 'rgba(255,190,110,.04)'; g.fillRect(0, 0, PW, PH);
    [[157, 170, 1], [319, 170, -1]].forEach(([fx, fy, s]) => { const wg = g.createRadialGradient(X(fx + s * 40), Y(fy + 30), 0, X(fx + s * 40), Y(fy + 30), R(70)); wg.addColorStop(0, 'rgba(255,255,255,.05)'); wg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = wg; g.fillRect(0, 0, PW, PH); });
    grain(g, PW, PH, lite ? .045 : .055, r);

    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;

    // text along a circle (table centre cx, cy; radius rr; centred at angle deg, table degrees): top = reads over the top
    function arcText(s, cx, cy, rr, deg, px, top, col) {
      g.save(); g.font = `600 ${px}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const ox = X(cx), oy = Y(cy), rad = R(rr), ws = [...s].map(ch => g.measureText(ch).width * 1.06), span = ws.reduce((a, b) => a + b, 0) / rad, pc = -deg * D2R;
      let acc = 0;
      [...s].forEach((ch, i) => {
        const f = (acc + ws[i] / 2) / rad, phi = top ? pc - span / 2 + f : pc + span / 2 - f; acc += ws[i];
        g.save(); g.translate(ox + Math.cos(phi) * rad, oy + Math.sin(phi) * rad); g.rotate(top ? phi + Math.PI / 2 : phi - Math.PI / 2);
        g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(ch, sc * .3, sc * .3); g.fillStyle = col || 'rgba(232,192,110,.95)'; g.fillText(ch, 0, 0); g.restore();
      });
      g.restore();
    }
    // a brass cartouche: dark enamel, a double brass rim, gilt capitals
    function plaque(s, x, y, px) {
      g.save(); g.font = `700 ${px}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(s).width, w = tw + px * 1.6, h = px * 1.9, x0 = X(x) - w / 2, y0 = Y(y) - h / 2, rr = h * .5;
      const rp = (ins) => { g.beginPath(); g.moveTo(x0 + rr, y0 + ins); g.lineTo(x0 + w - rr, y0 + ins); g.arc(x0 + w - rr, y0 + h / 2, h / 2 - ins, -Math.PI / 2, Math.PI / 2); g.lineTo(x0 + rr, y0 + h - ins); g.arc(x0 + rr, y0 + h / 2, h / 2 - ins, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
      g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = px * .6; g.shadowOffsetY = px * .15;
      const gg = g.createLinearGradient(0, y0, 0, y0 + h); gg.addColorStop(0, '#f2d08a'); gg.addColorStop(.5, '#a9782c'); gg.addColorStop(1, '#6a4818'); g.fillStyle = gg; rp(0); g.fill();
      g.shadowBlur = 0; g.shadowOffsetY = 0;
      const ge = g.createLinearGradient(0, y0, 0, y0 + h); ge.addColorStop(0, '#0b1230'); ge.addColorStop(1, '#1a2554'); g.fillStyle = ge; rp(px * .22); g.fill();
      g.strokeStyle = 'rgba(236,200,120,.75)'; g.lineWidth = Math.max(.6, px * .06); rp(px * .36); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.8)'; g.fillText(s, X(x) + px * .06, Y(y) + px * .1);
      const gt = g.createLinearGradient(0, Y(y) - px / 2, 0, Y(y) + px / 2); gt.addColorStop(0, '#fff2c4'); gt.addColorStop(.5, '#e8bd62'); gt.addColorStop(1, '#c08c34'); g.fillStyle = gt; g.fillText(s, X(x), Y(y) + px * .04);
      g.restore();
    }
    function label(s, x, y, px) { g.save(); g.font = `600 ${px}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(s, X(x) + sc * .4, Y(y) + sc * .4); g.fillStyle = 'rgba(232,192,110,.95)'; g.fillText(s, X(x), Y(y)); g.restore(); }
  }
  function insertPath(g, shape, s) {
    g.beginPath();
    if (shape === 'arrow') { g.moveTo(0, -s); g.lineTo(.62 * s, .15 * s); g.lineTo(.26 * s, .15 * s); g.lineTo(.26 * s, s); g.lineTo(-.26 * s, s); g.lineTo(-.26 * s, .15 * s); g.lineTo(-.62 * s, .15 * s); g.closePath(); }
    else if (shape === 'tri') { g.moveTo(0, -s); g.lineTo(.87 * s, .5 * s); g.lineTo(-.87 * s, .5 * s); g.closePath(); }
    else if (shape === 'rect') { g.rect(-s, -s, s * 2, s * 2); }
    else if (shape === 'star') { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? .45 * s : s; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); }
    else g.arc(0, 0, s, 0, Math.PI * 2);
  }
  // value noise on a lattice (smooth): noise2(rand) → f(x, y) in 0…1
  function noise2(rand) {
    const N = 256, P = new Float32Array(N * N); for (let i = 0; i < P.length; i++) P[i] = rand();
    const at = (i, j) => P[((j & 255) << 8) | (i & 255)], sm = t => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j); const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  }
  function woodCanvas(w, h, r) {
    const c = canvas(w, h), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a2c17'); gr.addColorStop(1, '#3a2010'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, a = .03 + r() * .1; g.strokeStyle = r() < .5 ? `rgba(20,8,2,${a})` : `rgba(140,90,50,${a * .7})`; g.lineWidth = .6 + r() * 3; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += h / 30) g.lineTo(x + Math.sin(y / h * 7 + i) * 6 + Math.sin(y / h * 31 + i * 1.3) * 1.6, y); g.stroke(); }
    for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, gg = g.createRadialGradient(x, y, 0, x, y, 30 + r() * 40); gg.addColorStop(0, 'rgba(15,5,0,.25)'); gg.addColorStop(1, 'rgba(15,5,0,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, 12, 60, 0, 0, Math.PI * 2); g.fill(); }
    return c;
  }
  function grain(g, w, h, a, r) {
    const n = canvas(256, 256), ng = n.getContext('2d'), id = ng.createImageData(256, 256);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - .5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    ng.putImageData(id, 0, 0); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  }

  /* ---------------- the backglass ---------------- */
  function backglass(opt) {
    const THREE = root.THREE, w = opt && opt.lite ? 768 : 1280, h = Math.round(w * .62), c = canvas(w, h), g = c.getContext('2d'), r = rng(77);
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#060a1c'); gr.addColorStop(.6, '#14204a'); gr.addColorStop(1, '#2a2440'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const m = Math.pow(r(), 4); g.fillStyle = `rgba(235,238,255,${.2 + m * .8})`; g.beginPath(); g.arc(r() * w, r() * h * .8, .4 + m * 1.8, 0, Math.PI * 2); g.fill(); }
    // the eclipse: a black disc with a corona
    const ex = w * .72, ey = h * .3, er = h * .13;
    for (let k = 0; k < 3; k++) { const cg = g.createRadialGradient(ex, ey, er * .9, ex, ey, er * (2.2 + k * .8)); cg.addColorStop(0, `rgba(255,230,170,${.55 - k * .15})`); cg.addColorStop(.25, `rgba(255,180,90,${.22 - k * .05})`); cg.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = cg; g.fillRect(0, 0, w, h); }
    g.fillStyle = '#05060c'; g.beginPath(); g.arc(ex, ey, er, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = h * .006; g.beginPath(); g.arc(ex, ey, er, -.4, .9); g.stroke();
    // the hill and the observatory: a domed tower with its slit open toward the eclipse, a telescope
    g.fillStyle = '#0a0b14'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .82); g.quadraticCurveTo(w * .3, h * .66, w * .62, h * .8); g.quadraticCurveTo(w * .85, h * .9, w, h * .84); g.lineTo(w, h); g.fill();
    const tx = w * .3, ty = h * .72, tw = h * .26;
    gr = g.createLinearGradient(tx - tw, 0, tx + tw, 0); gr.addColorStop(0, '#2c1b10'); gr.addColorStop(.5, '#6b4526'); gr.addColorStop(1, '#22150c'); g.fillStyle = gr; g.fillRect(tx - tw * .7, ty - tw * .2, tw * 1.4, tw * .6);
    gr = g.createLinearGradient(tx - tw, ty - tw, tx + tw, ty); gr.addColorStop(0, '#f2d08a'); gr.addColorStop(.45, '#b98a3c'); gr.addColorStop(1, '#5a3d16'); g.fillStyle = gr; g.beginPath(); g.arc(tx, ty - tw * .2, tw * .75, Math.PI, 0); g.fill();
    g.save(); g.beginPath(); g.arc(tx, ty - tw * .2, tw * .75, Math.PI, 0); g.clip(); g.fillStyle = '#0b0d1c'; g.save(); g.translate(tx, ty - tw * .2); g.rotate(.62); g.fillRect(-tw * .09, -tw, tw * .18, tw); g.restore(); g.restore();
    g.strokeStyle = '#d9b36a'; g.lineWidth = h * .012; g.beginPath(); g.moveTo(tx + tw * .05, ty - tw * .35); g.lineTo(tx + tw * .55, ty - tw * .92); g.stroke();
    // windows lit warm
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,190,90,.95)'; g.fillRect(tx - tw * .45 + i * tw * .36, ty + tw * .05, tw * .14, tw * .2); const wg = g.createRadialGradient(tx - tw * .38 + i * tw * .36, ty + tw * .15, 0, tx - tw * .38 + i * tw * .36, ty + tw * .15, tw * .4); wg.addColorStop(0, 'rgba(255,170,70,.35)'); wg.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = wg; g.fillRect(0, 0, w, h); }
    // the orrery's rings over the sky
    g.save(); g.translate(w * .72, h * .3); [1.6, 2.2, 2.9].forEach((k, i) => { g.strokeStyle = `rgba(220,180,100,${.5 - i * .1})`; g.lineWidth = h * .004; g.beginPath(); g.ellipse(0, 0, er * k * 1.6, er * k * .45, -.25, 0, Math.PI * 2); g.stroke(); const a = 1.2 + i * 1.7; g.fillStyle = ['#7fb0ff', '#e3a060', '#c8d8e8'][i]; g.beginPath(); const cs = Math.cos(-.25), sn = Math.sin(-.25), x0 = Math.cos(a) * er * k * 1.6, y0 = Math.sin(a) * er * k * .45; g.arc(x0 * cs - y0 * sn, x0 * sn + y0 * cs, h * (.018 - i * .003), 0, Math.PI * 2); g.fill(); }); g.restore();
    // the title in gilded serif capitals
    const title = 'CLOCKWORK OBSERVATORY', fs = h * .068;
    g.save(); g.font = `700 ${fs}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ty2 = h * .15, tx2 = w * .37;
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(title, tx2 + 3, ty2 + 4, w * .6);
    gr = g.createLinearGradient(0, ty2 - fs / 2, 0, ty2 + fs / 2); gr.addColorStop(0, '#fff2c4'); gr.addColorStop(.48, '#e2b55a'); gr.addColorStop(.52, '#a7772a'); gr.addColorStop(1, '#f0cf7c'); g.fillStyle = gr; g.fillText(title, tx2, ty2, w * .6);
    g.font = `500 ${fs * .42}px "Hiragino Mincho ProN", "Yu Mincho", serif`; g.fillStyle = 'rgba(240,215,160,.92)'; g.fillText('からくり天文台', tx2, ty2 + fs * .78);
    g.restore();
    // the frame: brass filigree corners and a fine border
    g.strokeStyle = 'rgba(220,180,100,.85)'; g.lineWidth = h * .008; g.strokeRect(h * .03, h * .03, w - h * .06, h - h * .06);
    g.lineWidth = h * .003; g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1);
    grain(g, w, h, .06, r);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------------- the apron: walnut under a brass edge, two cream cards, a compass rose between them ---------------- */
  function apron(T) {
    const THREE = root.THREE, W = T.W, w = 2048, h = Math.round(w * 104 / W), c = canvas(w, h), g = c.getContext('2d'), r = rng(9), sx = w / W, sy = h / 104;
    const X = x => x * sx, Y = y => (44 - y) * sy;   // table y 44 (the top edge) … −60
    g.drawImage(woodCanvas(w, h, r), 0, 0);
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // brass edge along the top outline
    const edge = [[0, 44], [96, 44], [146, 30], [330, 30], [380, 44], [W - 40, 44]];
    g.lineJoin = 'round'; g.lineCap = 'round';
    [[6, '#5a3d16'], [4, '#e2b55a'], [1.2, '#fff0c0']].forEach(([lw, col]) => { g.strokeStyle = col; g.lineWidth = lw * sx * .6; g.beginPath(); edge.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1]) + 2) : g.moveTo(X(p[0]), Y(p[1]) + 2)); g.stroke(); });
    // the cards (rules, scores): cream paper, a brass frame, lines of print, a small constellation
    const card = (x0, x1, title) => {
      const y0 = 22, y1 = -40;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X(x0) + 4, Y(y0) + 5, X(x1) - X(x0), Y(y1) - Y(y0));
      gr = g.createLinearGradient(0, Y(y0), 0, Y(y1)); gr.addColorStop(0, '#f3e8cf'); gr.addColorStop(1, '#e2d2ae'); g.fillStyle = gr; g.fillRect(X(x0), Y(y0), X(x1) - X(x0), Y(y1) - Y(y0));
      g.strokeStyle = '#b68a3e'; g.lineWidth = 3; g.strokeRect(X(x0) + 4, Y(y0) + 4, X(x1) - X(x0) - 8, Y(y1) - Y(y0) - 8);
      g.fillStyle = '#4a3218'; g.font = `700 ${sy * 7}px "Cinzel", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, (X(x0) + X(x1)) / 2, Y(y0) + sy * 8);
      return { x0, x1, y0, y1 };
    };
    // the cards tell the game in pictures (the same in every language): the left one the round → eclipse flow, the right one the ranks
    const ink = '#3a2410', inkS = 'rgba(58,36,16,.75)', gold = '#a8742a';
    const tx = (s, x, y, px, col, al) => { g.font = `700 ${sy * px}px "Cinzel", Georgia, serif`; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = col || ink; g.fillText(s, x, y); };
    const star = (x, y, rr, fill) => { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr * .45 : rr; i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill || gold; g.fill(); };
    const arrow = (x, y) => { g.fillStyle = inkS; g.beginPath(); g.moveTo(x - sy * 2, y - sy * 2.2); g.lineTo(x + sy * 2, y); g.lineTo(x - sy * 2, y + sy * 2.2); g.closePath(); g.fill(); };
    const dome = (x, y, rr) => { g.fillStyle = '#4d7f70'; g.beginPath(); g.arc(x, y, rr, Math.PI, 0); g.fill(); g.fillStyle = '#6b4526'; g.fillRect(x - rr * 1.05, y, rr * 2.1, rr * .5); g.fillStyle = '#f3e8cf'; g.fillRect(x - rr * .12, y - rr * .95, rr * .24, rr * .95); };
    const moon = (x, y, rr, ph) => { g.fillStyle = '#20263a'; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f0d690'; g.beginPath(); g.arc(x, y, rr, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, rr * Math.abs(ph), rr, 0, Math.PI / 2, -Math.PI / 2, ph > 0); g.fill(); };
    const eclipse = (x, y, rr) => { const cg = g.createRadialGradient(x, y, rr * .8, x, y, rr * 2); cg.addColorStop(0, 'rgba(230,150,40,.9)'); cg.addColorStop(1, 'rgba(230,150,40,0)'); g.fillStyle = cg; g.beginPath(); g.arc(x, y, rr * 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#120c06'; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); };
    { const k = card(16, 132, 'HOW TO PLAY'), cx0 = X(k.x0), cw = X(k.x1) - cx0, row = Y(k.y0) + sy * 25, col = i => cx0 + cw * (.12 + i * .253);
      dome(col(0), row + sy * 2.5, sy * 6.5); tx('DOME', col(0), row + sy * 9.5, 3.6);
      arrow(col(0) + cw * .127, row);
      [-1, 0, 1].forEach(i => star(col(1) + i * sy * 5, row - (i ? 0 : sy * 2.5), sy * 3.1)); tx('STARS', col(1), row + sy * 9.5, 3.6);
      arrow(col(1) + cw * .127, row);
      [-1, 0, 1].forEach((i, j) => { const bx = col(2) + i * sy * 6, by = row + sy * 1.2, rr = sy * 2.6; const bg = g.createRadialGradient(bx - rr * .35, by - rr * .4, rr * .1, bx, by, rr); bg.addColorStop(0, '#ffffff'); bg.addColorStop(.5, '#9aa0a8'); bg.addColorStop(1, '#3a3e46'); g.fillStyle = bg; g.beginPath(); g.arc(bx, by, rr, 0, Math.PI * 2); g.fill(); g.strokeStyle = gold; g.lineWidth = sy * .5; g.beginPath(); g.arc(bx, by + rr * .55, rr * 1.05, .15 * Math.PI, .85 * Math.PI); g.stroke(); }); tx('LOCK ×3', col(2), row + sy * 9.5, 3.4);
      arrow(col(2) + cw * .127, row);
      eclipse(col(3), row, sy * 4.2); tx('ECLIPSE', col(3), row + sy * 9.5, 3.4);
      g.fillStyle = 'rgba(122,88,40,.5)'; g.fillRect(cx0 + cw * .08, Y(k.y0) + sy * 39, cw * .84, sy * .5);
      // the side shots: the green targets relight the dome; the drops add time; three upper targets light the extra ball
      const r2 = Y(k.y0) + sy * 45, r3 = Y(k.y0) + sy * 53;
      g.fillStyle = '#2f8a55'; g.fillRect(cx0 + cw * .08, r2 - sy * 2.2, sy * 2.6, sy * 4.4); g.fillRect(cx0 + cw * .08 + sy * 3.6, r2 - sy * 2.2, sy * 2.6, sy * 4.4); tx('RELIGHT THE DOME', cx0 + cw * .08 + sy * 9, r2, 3.1, ink, 'left');
      g.fillStyle = '#a9262a'; [0, 1, 2].forEach(i => g.fillRect(cx0 + cw * .08 + i * sy * 3.2, r3 - sy * 2.2, sy * 2.4, sy * 4.4)); tx('+10 SEC', cx0 + cw * .08 + sy * 11, r3, 3.1, ink, 'left');
      // the comet (a small gold head and tail) +5 s; the orrery (a planet on its arm) brings a star
      { const qx = cx0 + cw * .5, qy = r3; const lg = g.createLinearGradient(qx - sy * 6, qy, qx + sy * 1, qy); lg.addColorStop(0, 'rgba(168,116,42,0)'); lg.addColorStop(1, gold); g.fillStyle = lg; g.beginPath(); g.moveTo(qx - sy * 7, qy - sy * 1.8); g.lineTo(qx, qy - sy * .9); g.lineTo(qx, qy + sy * .9); g.lineTo(qx - sy * 7, qy + sy * 1.8); g.closePath(); g.fill(); g.fillStyle = '#7a3a10'; g.beginPath(); g.arc(qx, qy, sy * 1.5, 0, Math.PI * 2); g.fill(); tx('+5 SEC', qx + sy * 3, qy, 3.1, ink, 'left'); }
      { const qx = cx0 + cw * .5, qy = r2; g.strokeStyle = gold; g.lineWidth = sy * .5; g.beginPath(); g.arc(qx, qy, sy * 2.6, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#e0a040'; g.beginPath(); g.arc(qx, qy, sy * 1, 0, Math.PI * 2); g.fill(); g.fillStyle = '#5a6070'; g.beginPath(); g.arc(qx + sy * 2.6, qy, sy * 1.1, 0, Math.PI * 2); g.fill(); star(qx + sy * 6.5, qy, sy * 1.8); tx('+1', qx + sy * 9, qy, 3.1, ink, 'left'); } }
    { const k = card(W - 40 - 132, W - 40 - 16, 'THE RANKS'), cx0 = X(k.x0), cw = X(k.x1) - cx0, top = Y(k.y0) + sy * 17;
      ['APPRENTICE', 'ASSISTANT', 'ASTRONOMER', 'DIRECTOR'].forEach((n, i) => { const y = top + i * sy * 7.4; g.fillStyle = gold; for (let j = 0; j <= i; j++) { g.beginPath(); g.arc(cx0 + cw * .1 + j * sy * 4.2, y, sy * 1.6, 0, Math.PI * 2); g.fill(); } tx(n, cx0 + cw * .36, y, 3.5, ink, 'left'); if (i < 3) { g.fillStyle = inkS; g.font = `600 ${sy * 2.6}px "Cinzel", Georgia, serif`; g.textAlign = 'right'; g.fillText('ECLIPSE ↓', cx0 + cw * .94, y + sy * 3.7); } });
      const y5 = top + 4 * sy * 7.4 + sy * 1.5; eclipse(cx0 + cw * .16, y5, sy * 3); tx('GRAND ORRERY', cx0 + cw * .36, y5, 3.7, '#7a3a10', 'left'); }
    // the compass rose under the flippers' gap
    const cx = X(238), cy = Y(-12), R = sy * 26;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = '#d9b36a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, R * .84, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? R * .55 : R * .95; gr = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); gr.addColorStop(0, '#fff0c4'); gr.addColorStop(1, '#a9782c'); g.fillStyle = gr; g.beginPath(); g.moveTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + .32) * R * .16, Math.sin(a + .32) * R * .16); g.lineTo(0, 0); g.lineTo(Math.cos(a - .32) * R * .16, Math.sin(a - .32) * R * .16); g.closePath(); g.fill(); }
    g.restore();
    grain(g, w, h, .06, r);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /* ---------------- the slingshot plastics: smoked indigo, printed art (a ringed planet, a comet), a gilt border ---------------- */
  function slingPlastic(THREE, pts, side) {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const P = pts.map(p => [cx + (p[0] - cx) * 1.28, cy + (p[1] - cy) * 1.28]);
    const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
    const N = 512, c = canvas(N, N), g = c.getContext('2d'), r = rng(side === 'L' ? 31 : 47);
    const U = x => (x - x0) / (x1 - x0) * N, V = y => (y1 - y) / (y1 - y0) * N, sc = N / Math.max(x1 - x0, y1 - y0);
    const tri = (ins) => { const q = P.map(p => [p[0] + (cx - p[0]) * ins, p[1] + (cy - p[1]) * ins]); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(U(p[0]), V(p[1])) : g.moveTo(U(p[0]), V(p[1]))); g.closePath(); };
    let gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#1a2560'); gr.addColorStop(1, '#0a0f2e'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    g.save(); tri(.06); g.clip();
    for (let i = 0; i < 260; i++) { const m = Math.pow(r(), 4); g.fillStyle = `rgba(230,236,255,${.25 + m * .7})`; g.beginPath(); g.arc(r() * N, r() * N, .6 + m * 2.2, 0, Math.PI * 2); g.fill(); }
    const mx = U(cx + (side === 'L' ? -4 : 4)), my = V(cy + 6);
    if (side === 'L') {
      // a ringed planet: banded body, the ring in front and behind
      const pr = sc * 17;
      g.save(); g.translate(mx, my); g.rotate(-.35);
      g.strokeStyle = 'rgba(240,214,150,.55)'; g.lineWidth = sc * 1.4; g.beginPath(); g.ellipse(0, 0, pr * 1.9, pr * .5, 0, Math.PI, Math.PI * 2); g.stroke();
      gr = g.createRadialGradient(-pr * .35, -pr * .35, pr * .1, 0, 0, pr); gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(.6, '#c98d48'); gr.addColorStop(1, '#5a3418'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, pr, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.arc(0, 0, pr, 0, Math.PI * 2); g.clip(); for (let k = -3; k <= 3; k++) { g.fillStyle = `rgba(${k % 2 ? '90,50,20' : '255,230,180'},.18)`; g.fillRect(-pr, k * pr * .27, pr * 2, pr * .12); } g.restore();
      g.strokeStyle = 'rgba(255,230,170,.85)'; g.lineWidth = sc * 1.6; g.beginPath(); g.ellipse(0, 0, pr * 1.9, pr * .5, 0, 0, Math.PI); g.stroke();
      g.strokeStyle = 'rgba(255,230,170,.4)'; g.lineWidth = sc * .7; g.beginPath(); g.ellipse(0, 0, pr * 1.6, pr * .4, 0, 0, Math.PI); g.stroke();
      g.restore();
    } else {
      // a comet: a bright head, a long curved dust tail and a straight ion tail
      g.save(); g.translate(mx + sc * 8, my - sc * 6); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 40; k++) { const t = k / 40, a = 2.5 + t * .25, L = sc * 50 * t; gr = g.createRadialGradient(Math.cos(a) * L, -Math.sin(a) * L * .6 + t * t * sc * 8, 0, Math.cos(a) * L, -Math.sin(a) * L * .6 + t * t * sc * 8, sc * (3 + t * 9)); gr.addColorStop(0, `rgba(255,226,170,${.22 * (1 - t)})`); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(-N, -N, N * 2, N * 2); }
      const ig = g.createLinearGradient(0, 0, -sc * 60, sc * 28); ig.addColorStop(0, 'rgba(160,210,255,.7)'); ig.addColorStop(1, 'rgba(160,210,255,0)'); g.strokeStyle = ig; g.lineWidth = sc * 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(-sc * 60, sc * 28); g.stroke();
      gr = g.createRadialGradient(0, 0, 0, 0, 0, sc * 7); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,240,255,.7)'); gr.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, sc * 7, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.restore();
    // the gilt border, a fine inner line
    g.lineJoin = 'round'; g.strokeStyle = '#e8bd62'; g.lineWidth = sc * 2.2; tri(.06); g.stroke();
    g.strokeStyle = 'rgba(255,236,190,.6)'; g.lineWidth = sc * .7; tri(.14); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.repeat.set(1 / ((x1 - x0) * .001), 1 / ((y1 - y0) * .001)); t.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0));
    return new THREE.MeshStandardMaterial({ map: t, roughness: .14, metalness: 0, transparent: true, opacity: .93, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32, side: THREE.DoubleSide });
  }

  /* ---------------- small textures and materials ---------------- */
  function compassTex(THREE, col) {
    const c = canvas(256, 256), g = c.getContext('2d');
    let gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, '#24306a'); gr.addColorStop(1, '#0c1030'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#e2b860'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? 62 : 96; g.fillStyle = k % 2 ? '#a77a2c' : col; g.beginPath(); g.moveTo(128 + Math.cos(a) * L, 128 + Math.sin(a) * L); g.lineTo(128 + Math.cos(a + .2) * 20, 128 + Math.sin(a + .2) * 20); g.lineTo(128, 128); g.lineTo(128 + Math.cos(a - .2) * 20, 128 + Math.sin(a - .2) * 20); g.closePath(); g.fill(); }
    g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(128, 128, 9, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function faceTex(THREE, base, glyph) {
    const c = canvas(128, 128), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,236,190,.9)'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 116);
    if (glyph === 'star') { g.fillStyle = 'rgba(255,240,200,.95)'; insertPath(g, 'star', 34); g.save(); g.translate(64, 64); insertPath(g, 'star', 34); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* the comet target's face: a night-blue enamel plate, a gilt comet (a bright head, a long streaming tail), a brass rim */
  function cometTex(THREE) {
    const W2 = 256, H2 = 256, c = canvas(W2, H2), g = c.getContext('2d');
    let gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#1d2b6a'); gr.addColorStop(1, '#0a1030'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
    const r = rng(77); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(230,240,255,${.25 + r() * .6})`; g.beginPath(); g.arc(r() * W2, r() * H2, .6 + r() * 1.4, 0, Math.PI * 2); g.fill(); }
    // the tail: streamers from the head to the lower left, gold to clear
    g.save(); g.translate(176, 92); g.rotate(Math.PI * .82);
    for (let k = 0; k < 9; k++) { const sp = (k - 4) * .055, L = 170 - Math.abs(k - 4) * 16; const lg = g.createLinearGradient(0, 0, L, 0); lg.addColorStop(0, 'rgba(255,236,180,.95)'); lg.addColorStop(.4, 'rgba(255,190,90,.45)'); lg.addColorStop(1, 'rgba(255,160,60,0)'); g.strokeStyle = lg; g.lineWidth = 10 - Math.abs(k - 4) * 1.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, Math.sin(sp) * L * .2, L, Math.sin(sp) * L * .9); g.stroke(); }
    g.restore();
    gr = g.createRadialGradient(176, 92, 2, 176, 92, 40); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.25, 'rgba(255,230,160,.95)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(176, 92, 40, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e8c070'; g.lineWidth = 10; g.strokeRect(5, 5, W2 - 10, H2 - 10); g.strokeStyle = 'rgba(80,50,10,.9)'; g.lineWidth = 2; g.strokeRect(12, 12, W2 - 24, H2 - 24);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // the comet's streaming tail over the carriage (a soft additive ribbon that trails behind it as it runs) and its bright head
  function cometDeco(THREE, grp, M, S) {
    const c = canvas(256, 64), g = c.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 256, 0); lg.addColorStop(0, 'rgba(255,240,200,1)'); lg.addColorStop(.25, 'rgba(255,190,100,.6)'); lg.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = lg;
    g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(128, 0, 256, 20); g.lineTo(256, 44); g.quadraticCurveTo(128, 64, 0, 32); g.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); tail.position.y = 30 * S; grp.add(tail);
    const headM = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffc070, emissiveIntensity: 2.2, roughness: .3 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(4.2 * S, 18, 12), headM); head.position.set(0, 30 * S, 0); grp.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.2 * S, 1.2 * S, 5 * S, 8), new THREE.MeshStandardMaterial({ color: 0xd8ab55, metalness: 1, roughness: .3 })); cap.position.y = 27 * S; grp.add(cap);
    let vs = 0;
    return { update(M, dt, now) {
      const v = M.vx * (M.p1[0] > M.p0[0] ? 1 : -1); vs += (v - vs) * Math.min(1, dt * 6);
      const L = 14 + Math.min(1, Math.abs(vs) / 120) * 46, dir = vs >= 0 ? -1 : 1;
      tail.scale.set(L * S, 12 * S, 1); tail.position.x = dir * L / 2 * S; tail.rotation.y = dir > 0 ? Math.PI : 0;
      mat.opacity = M.h * (.35 + .45 * Math.min(1, Math.abs(vs) / 100));
      headM.emissiveIntensity = M.h * (1.6 + .8 * Math.sin(now * 9));
    } };
  }

  /* ---------------- the toys ---------------- */
  // the dome over the scoop (it turns, its slit opens when a mode is ready) and the orrery over the pop bumpers
  function toys(THREE, pf, P, mats, T) {
    const S = .001, V3 = THREE.Vector3;
    const brass = mats.brass, copper = new THREE.MeshStandardMaterial({ color: 0xb87a48, metalness: 1, roughness: .32 });
    const patina = new THREE.MeshStandardMaterial({ color: 0x5f9a86, metalness: .4, roughness: .5 });
    /* the dome */
    const dome = new THREE.Group(); dome.position.copy(P(238, 834, 0)); pf.add(dome);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(30 * S, 31 * S, 16 * S, 40, 1, true), mats.wood); drum.position.y = 8 * S; dome.add(drum);
    const drumTop = new THREE.Mesh(new THREE.TorusGeometry(30.5 * S, 1.4 * S, 8, 40), brass); drumTop.rotation.x = Math.PI / 2; drumTop.position.y = 16 * S; dome.add(drumTop);
    // the plinth (dressed stone, eight sides), the brass bands, the lit windows round the drum, the gallery railing
    const stone = new THREE.MeshStandardMaterial({ color: 0xb9ab92, roughness: .85, metalness: 0 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(35 * S, 37 * S, 5 * S, 8), stone); plinth.position.y = -1 * S; plinth.rotation.y = Math.PI / 8; dome.add(plinth);
    const band0 = new THREE.Mesh(new THREE.TorusGeometry(31 * S, 1.1 * S, 8, 40), brass); band0.rotation.x = Math.PI / 2; band0.position.y = 1.8 * S; dome.add(band0);
    const winM = new THREE.MeshStandardMaterial({ color: 0x1a0e06, emissive: 0xffb060, emissiveIntensity: 1.6, roughness: .4 });
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8, wnd = new THREE.Mesh(new THREE.PlaneGeometry(5.5 * S, 8 * S), winM); wnd.position.set(Math.sin(a) * 31.2 * S, 8.5 * S, Math.cos(a) * 31.2 * S); wnd.rotation.y = a; dome.add(wnd);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2 * S, .5 * S, 6, 12, Math.PI), brass); arch.position.set(Math.sin(a) * 31.4 * S, 12.3 * S, Math.cos(a) * 31.4 * S); arch.rotation.y = a; dome.add(arch); }
    const gal = new THREE.Mesh(new THREE.TorusGeometry(34.5 * S, .6 * S, 6, 48), brass); gal.rotation.x = Math.PI / 2; gal.position.y = 20 * S; dome.add(gal);
    const galFloor = new THREE.Mesh(new THREE.CylinderGeometry(34.8 * S, 34.8 * S, 1.2 * S, 40, 1), mats.wood); galFloor.position.y = 15.6 * S; dome.add(galFloor);
    { const pg = new THREE.CylinderGeometry(.45 * S, .45 * S, 4.6 * S, 5), posts = new THREE.InstancedMesh(pg, brass, 32), m = new THREE.Matrix4(); for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; m.makeTranslation(Math.sin(a) * 34.5 * S, 17.8 * S, Math.cos(a) * 34.5 * S); posts.setMatrixAt(k, m); } dome.add(posts); }
    const cupola = new THREE.Group(); cupola.position.y = 16 * S; dome.add(cupola);
    // the finial: a brass ball and a spike over the cupola
    const fin = new THREE.Mesh(new THREE.SphereGeometry(2.4 * S, 14, 10), brass); fin.position.y = 31 * S; cupola.add(fin);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(.8 * S, 7 * S, 8), brass); spike.position.y = 36 * S; cupola.add(spike);
    // the cupola: a hemisphere in two halves round a slit (each half a partial sphere)
    const half = (a0, a1) => new THREE.Mesh(new THREE.SphereGeometry(30 * S, 40, 18, a0, a1 - a0, 0, Math.PI / 2), patina);
    const slit = .32;
    cupola.add(half(slit / 2, Math.PI * 2 - slit / 2));
    // ribs
    for (let k = 0; k < 8; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(30.3 * S, .9 * S, 6, 24, Math.PI / 2), brass); rib.rotation.y = k * Math.PI / 4 + Math.PI / 2; rib.rotation.x = 0; rib.rotation.order = 'YXZ'; cupola.add(rib); }
    // the shutter (slides open)
    const shutter = new THREE.Mesh(new THREE.SphereGeometry(30.6 * S, 12, 18, -slit / 2 - .02, slit + .04, 0, Math.PI / 2), copper); cupola.add(shutter);
    // the telescope inside, looking out of the slit
    const scope = new THREE.Group(); scope.position.y = 6 * S; cupola.add(scope);
    const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(4.2 * S, 5.4 * S, 46 * S, 20), brass); tubeM.position.set(0, 14 * S, 0); scope.add(tubeM);
    scope.rotation.x = 0; scope.rotation.z = -0.9;   // tilted out toward the slit (the slit faces +x in the cupola's frame)
    const slitLamp = new THREE.PointLight(0xffc070, 0, .12, 2); slitLamp.position.set(10 * S, 12 * S, 0); cupola.add(slitLamp);
    /* the orrery: a gilded sun, four planets on arms, an armillary ring, hung over the top lanes from a brass column in the
       cabinet's corner; its catching arm (a fifth arm with a magnet on a drop rod) takes the ball from the top arch */
    const OC = (T.meta && T.meta.orr) || [356, 990], MG = T.magnets && T.magnets[0];
    const OZ = 140;   // the sun's height (over the right ramp's loop round it)
    const orr = new THREE.Group(); orr.position.copy(P(OC[0], OC[1], OZ)); pf.add(orr);
    const colX = 500, colY = 962;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.8 * S, 3.6 * S, (OZ + 6) * S, 14), brass); col.position.copy(P(colX, colY, (OZ + 6) / 2)); pf.add(col);
    const colFoot = new THREE.Mesh(new THREE.CylinderGeometry(7 * S, 9 * S, 6 * S, 16), brass); colFoot.position.copy(P(colX, colY, 3)); pf.add(colFoot);
    const colCap = new THREE.Mesh(new THREE.SphereGeometry(4.4 * S, 14, 10), brass); colCap.position.copy(P(colX, colY, OZ + 6)); pf.add(colCap);
    { const L = Math.hypot(colX - OC[0], colY - OC[1]); const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.9 * S, 1.9 * S, L * S, 10), brass); arm.rotation.order = 'YXZ'; arm.rotation.y = Math.atan2(colY - OC[1], colX - OC[0]); arm.rotation.z = Math.PI / 2; arm.position.copy(P((colX + OC[0]) / 2, (colY + OC[1]) / 2, OZ + 2)); pf.add(arm);
      // a scrolled bracket under the arm (a quarter ring) where it leaves the column
      const br = new THREE.Mesh(new THREE.TorusGeometry(14 * S, 1.1 * S, 6, 16, Math.PI / 2), brass); br.rotation.order = 'YXZ'; br.rotation.y = Math.atan2(colY - OC[1], colX - OC[0]) + Math.PI; br.position.copy(P(colX - (colX - OC[0]) / L * 14, colY - (colY - OC[1]) / L * 14, OZ - 12)); pf.add(br); }
    const sunM = new THREE.MeshStandardMaterial({ color: 0xffc860, emissive: 0xff9a30, emissiveIntensity: 1.2, metalness: .3, roughness: .3 });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(9 * S, 28, 18), sunM); orr.add(sun);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(58 * S, 1.1 * S, 8, 64), brass); ring.rotation.x = Math.PI / 2 - .35; orr.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(58 * S, .8 * S, 8, 64), brass); ring2.rotation.y = Math.PI / 2; orr.add(ring2);
    const planets = [[20, 3.2, 0x9fa6b0, 1.6], [30, 4.4, 0x7fb0ff, 1], [42, 3.8, 0xd07a4a, .62], [53, 6, 0xe0c090, .3]].map(([rr, sz, c, sp], i) => {
      const pg = new THREE.Group(); orr.add(pg);
      const a = new THREE.Mesh(new THREE.CylinderGeometry(.7 * S, .7 * S, rr * S, 6), brass); a.rotation.z = Math.PI / 2; a.position.x = rr / 2 * S; pg.add(a);
      const p = new THREE.Mesh(new THREE.SphereGeometry(sz * S, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: .1 })); p.position.x = rr * S; pg.add(p);
      if (i === 3) { const rg = new THREE.Mesh(new THREE.TorusGeometry(sz * 1.7 * S, sz * .25 * S, 4, 28), brass); rg.rotation.x = 1.2; p.add(rg); }
      if (i === 1) { const mg = new THREE.Group(); mg.position.x = rr * S; pg.add(mg); const ma = new THREE.Mesh(new THREE.CylinderGeometry(.4 * S, .4 * S, 8 * S, 5), brass); ma.rotation.z = Math.PI / 2; ma.position.x = 4 * S; mg.add(ma); const mo = new THREE.Mesh(new THREE.SphereGeometry(1.5 * S, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: .7 })); mo.position.x = 8 * S; mg.add(mo); pg.userData.moon = mg; }
      pg.rotation.y = i * 1.7; return { pg, sp };
    });
    // the zodiac band: a broad gilt hoop tilted with the ecliptic, the twelve signs as studs on it
    const zod = new THREE.Mesh(new THREE.CylinderGeometry(64 * S, 64 * S, 5 * S, 72, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8ab55, metalness: 1, roughness: .28, side: THREE.DoubleSide })); zod.rotation.x = .12; orr.add(zod);
    { const sg = new THREE.SphereGeometry(1.4 * S, 8, 6), studs = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x6a8cff, emissive: 0x2040a0, emissiveIntensity: .6, roughness: .3 }), 12), m = new THREE.Matrix4(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; m.makeTranslation(Math.cos(a) * 64.6 * S, 0, Math.sin(a) * 64.6 * S); studs.setMatrixAt(k, m); } zod.add(studs); }
    // the drive under the sun: a crown wheel on the column's arm
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(12 * S, 12 * S, 2 * S, 24), brass); crown.position.y = -13 * S; orr.add(crown);
    { const tg = new THREE.BoxGeometry(2 * S, 2.4 * S, 2.6 * S), teeth = new THREE.InstancedMesh(tg, brass, 24), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; e.set(0, -a, 0); q.setFromEuler(e); m.compose(new V3(Math.cos(a) * 12.6 * S, 0, Math.sin(a) * 12.6 * S), q, new V3(1, 1, 1)); teeth.setMatrixAt(k, m); } crown.add(teeth); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.4 * S, 1.4 * S, 13 * S, 8), brass); stem.position.y = -6.5 * S; orr.add(stem);
    /* the catching arm: from the sun's pivot out to the magnet's circle, a drop rod, a brass bell with a copper coil */
    const MR = MG ? Math.hypot(MG.x - OC[0], MG.y - OC[1]) : 47.5, MA = MG ? Math.atan2(MG.y - OC[1], MG.x - OC[0]) : 1;
    const catcher = new THREE.Group(); catcher.position.y = -7 * S; orr.add(catcher);
    const cArm = new THREE.Mesh(new THREE.BoxGeometry(MR * S, 2.2 * S, 3.4 * S), brass); cArm.position.x = MR / 2 * S; catcher.add(cArm);
    const cHub = new THREE.Mesh(new THREE.CylinderGeometry(5 * S, 5 * S, 4 * S, 18), brass); catcher.add(cHub);
    const cHead = new THREE.Group(); cHead.position.x = MR * S; catcher.add(cHead);
    const cSleeve = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * S, 2.6 * S, 10 * S, 12), brass); cSleeve.position.y = -3 * S; cHead.add(cSleeve);
    const cRod = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * S, 1.1 * S, 1 * S, 8), mats.chrome || brass); cHead.add(cRod);
    const coilM = new THREE.MeshStandardMaterial({ color: 0x8a3b1c, metalness: .7, roughness: .35, emissive: 0xff7a30, emissiveIntensity: 0 });
    const cBell = new THREE.Group(); cHead.add(cBell);
    { const bell = new THREE.Mesh(new THREE.CylinderGeometry(3.4 * S, 6.4 * S, 6 * S, 20, 1, true), brass); bell.position.y = 3 * S; cBell.add(bell);
      const top = new THREE.Mesh(new THREE.SphereGeometry(3.4 * S, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass); top.position.y = 6 * S; cBell.add(top);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(5.2 * S, 1.3 * S, 8, 22), coilM); coil.rotation.x = Math.PI / 2; coil.position.y = 2.2 * S; cBell.add(coil); }
    let cupZ = OZ - 22, cAng = MA, cGlow = 0, cRad = MR;
    // under the magnet, on the arch: a brass ring set in the playfield (where the arm takes the ball)
    if (MG) { const ring = new THREE.Mesh(new THREE.TorusGeometry(15 * S, 1.2 * S, 6, 32), brass); ring.rotation.x = Math.PI / 2; ring.position.copy(P(MG.x, MG.y, .6)); pf.add(ring); }

    /* the loop's lights: a row of jewel lamps on brass cups along the outer wire of the right ramp's loop round the orrery.
       They idle in a slow chase, run with the ball (a bright head and a fading tail) and flash gold when the loop is made */
    const loopR = T.rails.find(r => r.id === 'rampR'), LR = (T.meta && T.meta.loopR) || 76, loopJ = [];
    if (loopR) {
      const pp = loopR.path, cand = [];
      pp.forEach((p, i) => { if (i > 0 && i < pp.length - 1 && Math.abs(Math.hypot(p[0] - OC[0], p[1] - OC[1]) - LR) < 2.5) cand.push(i); });
      for (let k = 0; k < cand.length; k += 2) { const i = cand[k], a = pp[i - 1], b = pp[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = -(b[1] - a[1]) / d, fy = (b[0] - a[0]) / d, p = pp[i];
        loopJ.push({ x: p[0] - fx * 21, y: p[1] - fy * 21, z: p[2] + 15, s: loopR.cum[i] }); }
    }
    const jewG = new THREE.SphereGeometry(3.3 * S, 14, 10), jewM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true });
    const jewels = new THREE.InstancedMesh(jewG, jewM, Math.max(1, loopJ.length)), cupsJ = new THREE.InstancedMesh(new THREE.CylinderGeometry(3.6 * S, 2.2 * S, 2.6 * S, 12), brass, Math.max(1, loopJ.length));
    { const m = new THREE.Matrix4(); loopJ.forEach((j, k) => { m.makeTranslation(P(j.x, j.y, j.z).x, P(j.x, j.y, j.z).y, P(j.x, j.y, j.z).z); jewels.setMatrixAt(k, m); m.makeTranslation(P(j.x, j.y, j.z - 2.4).x, P(j.x, j.y, j.z - 2.4).y, P(j.x, j.y, j.z - 2.4).z); cupsJ.setMatrixAt(k, m); jewels.setColorAt(k, new THREE.Color(0, 0, 0)); }); }
    if (loopJ.length) { pf.add(jewels); pf.add(cupsJ); }
    let loopMade = 0, loopT = 0, loopBallS = -1;
    const jc = new THREE.Color();
    function loopLights(world, dt) {
      if (!loopJ.length) return;
      loopT += dt; loopMade = Math.max(0, loopMade - dt);
      const rb = world.balls.find(b => b.mode === 'rail' && b.rail === loopR);
      if (rb) loopBallS = rb.s; else if (loopBallS > 0 && loopBallS > loopR.len * .7) { loopMade = 1.2; loopBallS = -1; } else loopBallS = -1;
      loopJ.forEach((j, k) => {
        let r = .1 + .12 * Math.max(0, Math.sin(loopT * 2.2 - k * .55)), g = r * 1.1, b2 = r * 1.8;          // the idle chase (ice blue)
        if (loopBallS >= 0) { const ds = loopBallS - j.s; const h = ds < -14 ? 0 : ds < 14 ? 1 : Math.exp(-(ds - 14) / 70); r += 6 * h; g += 5.4 * h; b2 += 7 * h; }
        if (loopMade > 0) { const f = loopMade / 1.2, on = (Math.floor(loopT * 14) + k) % 2 ? 1 : .35; r += 7 * f * on; g += 4.6 * f * on; b2 += 1.2 * f * on; }
        jewels.setColorAt(k, jc.setRGB(r, g, b2));
      });
      jewels.instanceColor.needsUpdate = true;
    }

    /* the locked balls: on a brass cradle at the front of the dome's gallery, in a row (they come and go with the locks) */
    const lockSlots = [-34, 0, 34].map(d => { const a = (d - 90) * Math.PI / 180; return [Math.cos(a) * 43, Math.sin(a) * 43]; });
    const cradle = new THREE.Group(); dome.add(cradle);
    { const arc = new THREE.Mesh(new THREE.TorusGeometry(43 * S, 2 * S, 8, 40, 84 * Math.PI / 180), brass); arc.rotation.x = Math.PI / 2; arc.rotation.z = (90 - 42) * Math.PI / 180; arc.position.y = 15.4 * S; cradle.add(arc);
      lockSlots.forEach(([x, y]) => { const cup = new THREE.Mesh(new THREE.TorusGeometry(8.6 * S, 1.6 * S, 8, 24), brass); cup.rotation.x = Math.PI / 2; cup.position.set(x * S, 17 * S, -y * S); cradle.add(cup);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * S, 2.2 * S, 16 * S, 10), brass); st.position.set(x * S, 8 * S, -y * S); cradle.add(st); }); }
    const lockBalls = lockSlots.map(([x, y]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(13.5 * S, 32, 22), mats.ball); m.position.set(x * S, 30.5 * S, -y * S); m.visible = false; m.userData.k = 0; dome.add(m); return m; });
    const lockGlowM = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const lockHalo = lockSlots.map(([x, y]) => { const h = new THREE.Mesh(new THREE.TorusGeometry(10 * S, 2.4 * S, 6, 24), lockGlowM); h.rotation.x = Math.PI / 2; h.position.set(x * S, 18.6 * S, -y * S); dome.add(h); return h; });
    let lockShown = 0, lockPend = 0, lastLocks = 0, lastRel = 0, lockGlow = 0;

    let domeA = 0, shut = 0, speed = 1, glow = 0;
    return {
      dome, orr, sun,
      state: { ready: false, active: false, spin: 0, locks: 0, lockLit: false, eclipse: false, orrery: false, release: 0 },
      update(world, dt) {
        const st = this.state;
        /* the catching arm: parked over the magnet; lowered (its coil glowing) while armed; follows the ball on its ride */
        loopLights(world, dt);
        const cb = world.carrying ? world.carrying() : null;
        let wantZ = OZ - 22, wantA = MA, wantR = MR;
        if (cb) { wantA = cb.mode === 'carry' ? Math.atan2(cb.y - OC[1], cb.x - OC[0]) : MA; wantZ = cb.z + 28; if (cb.mode === 'carry') wantR = Math.hypot(cb.x - OC[0], cb.y - OC[1]); }
        else if (st.orrery) wantZ = 31 + Math.sin(performance.now() / 260) * 1.5;
        if (cb && cb.mode === 'carry') { let d = wantA - cAng; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; cAng += d; cupZ = wantZ; }
        else { let d = wantA - cAng; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; cAng += d * Math.min(1, dt * 3); cupZ += (wantZ - cupZ) * Math.min(1, dt * (cb ? 14 : 3)); }
        catcher.rotation.y = cAng;
        cRad = cb && cb.mode === 'carry' ? wantR : cRad + (wantR - cRad) * Math.min(1, dt * 3);   // (the head slides along the arm)
        cHead.position.x = cRad * S; cArm.scale.x = cRad / MR; cArm.position.x = cRad / 2 * S;
        const drop = Math.max(1, OZ - 6 - 7 - cupZ);   // (the catcher hangs 7 mm under the sun)
        cRod.scale.y = drop; cRod.position.y = (-drop / 2) * S; cBell.position.y = (-drop - 6) * S;
        cGlow += (((cb ? 1 : 0) || (st.orrery ? .55 + .45 * Math.sin(performance.now() / 160) : 0)) - cGlow) * Math.min(1, dt * 8);
        coilM.emissiveIntensity = cGlow * 2.6;
        if (cb) st.spin = Math.max(st.spin, 2.5);
        /* the locks: balls appear on the gallery (rising into their cups), wait there glowing; at the eclipse they drop back in */
        if (st.locks < lastLocks) lockPend += lastLocks - st.locks;
        lastLocks = st.locks;
        if (st.release !== lastRel) { lockPend = Math.max(0, lockPend - (st.release - lastRel)); lastRel = st.release; }
        lockShown = st.locks + lockPend;
        lockBalls.forEach((m, i) => { const want = i < lockShown ? 1 : 0; m.userData.k += (want - m.userData.k) * Math.min(1, dt * (want ? 4 : 7)); const k = m.userData.k; m.visible = k > .02; m.position.y = (8 + 22.5 * k) * S; m.scale.setScalar(.6 + .4 * k); m.rotation.y += dt * (st.eclipse ? 6 : .4); });
        lockGlow += (((st.lockLit ? .6 + .4 * Math.sin(performance.now() / 180) : 0) + (st.eclipse ? .8 : 0)) - lockGlow) * Math.min(1, dt * 6);
        lockGlowM.opacity = Math.min(1, lockGlow) * .9; lockHalo.forEach((h, i) => { h.visible = lockGlow > .02 && (i < lockShown || st.lockLit && i === lockShown); });
        speed += ((st.active ? 4 : 1) + st.spin - speed) * Math.min(1, dt * 2);
        st.spin = Math.max(0, st.spin - dt * 3);
        planets.forEach(o => { o.pg.rotation.y += o.sp * speed * dt * .9; if (o.pg.userData.moon) o.pg.userData.moon.rotation.y += speed * dt * 3; });
        crown.rotation.y += speed * dt * .5; zod.rotation.y -= speed * dt * .05;
        winM.emissiveIntensity = 1.3 + glow * 1.2;
        ring.rotation.z += dt * .1 * speed;
        // the dome turns its slit toward the shooter (when ready) or slowly sweeps
        const want = st.ready ? -Math.PI / 2 - .2 : domeA + dt * .25;
        domeA += (want - domeA) * Math.min(1, dt * (st.ready ? 2.5 : 8)); cupola.rotation.y = domeA;
        shut += ((st.ready || st.active ? 1 : 0) - shut) * Math.min(1, dt * 3); shutter.rotation.y = shut * .7; shutter.position.y = shut * 2 * S;
        glow += ((st.ready ? 1 : st.active ? .6 : 0) - glow) * Math.min(1, dt * 4); slitLamp.intensity = glow * .25;
        sunM.emissiveIntensity = 1 + st.spin * .6 + (st.active ? .8 : 0);
      },
    };
  }

  /* the metal ramp's floor: brushed nickel, an engraved gilt rule along each edge (a scale of degrees, the ecliptic), small
     stars between; one tile is 120 mm of ramp (u across, v along) */
  function rampFloorTex(THREE) {
    const c = canvas(256, 512), g = c.getContext('2d'), r = rng(77);
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#8d949c'); gr.addColorStop(.5, '#c9cfd6'); gr.addColorStop(1, '#8d949c');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 1400; i++) { const y = r() * 512, a = .03 + r() * .06; g.fillStyle = r() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(0, y, 256, .6 + r() * .8); }
    // the dark enamel middle band and its gilt rules
    g.fillStyle = 'rgba(14,22,54,.78)'; g.fillRect(52, 0, 152, 512);
    g.fillStyle = '#e2b860'; g.fillRect(46, 0, 4, 512); g.fillRect(206, 0, 4, 512);
    g.fillStyle = 'rgba(226,184,96,.75)'; for (let k = 0; k < 32; k++) { const y = k * 16, L = k % 4 === 0 ? 14 : 7; g.fillRect(50, y, L, 2); g.fillRect(206 - L, y, L, 2); }
    // stars on the enamel
    const star = (x, y, R, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * .42 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    star(128, 128, 22, '#f0c870'); star(128, 384, 22, '#f0c870');
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(220,232,255,${.35 + r() * .5})`; g.beginPath(); g.arc(62 + r() * 132, r() * 512, .8 + r() * 1.6, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------------- the theme ---------------- */
  function make(THREE) {
    const bumperTops = [compassTex(THREE, '#ffd27a'), compassTex(THREE, '#9cc8ff'), compassTex(THREE, '#ffb27a')];
    let bi = 0;
    const cometT = cometTex(THREE), dropT = faceTex(THREE, '#a9262a', 'star'), tgtG = faceTex(THREE, '#2f8a55', 'star'), tgtV = faceTex(THREE, '#6a46b8', 'star');
    const plasticM = new THREE.MeshStandardMaterial({ color: 0x24306a, roughness: .12, transparent: true, opacity: .82, emissive: 0x0b1030, side: THREE.DoubleSide });
    return {
      theme: { wood: '#5b3a22', brass: 0xd8ab55, rubber: 0xf2efe6, flipperRubber: 0x9c1f26, bumperCap: 0xffb84a, rampTint: 0x9fc4ff, starPost: 'brass' },
      art: {
        playfield, backglass,
        bumperTop: () => new THREE.MeshStandardMaterial({ map: bumperTops[bi++ % 3], roughness: .3, emissive: 0xffffff, emissiveMap: bumperTops[(bi - 1) % 3], emissiveIntensity: .25 }),
        targetMat: t => new THREE.MeshStandardMaterial({ map: /^u/.test(t.id) ? tgtV : tgtG, roughness: .35 }),
        dropMat: () => new THREE.MeshStandardMaterial({ map: dropT, roughness: .35 }),
        moverMat: () => new THREE.MeshStandardMaterial({ map: cometT, roughness: .3, emissive: 0xffffff, emissiveMap: cometT, emissiveIntensity: .35 }),
        moverDeco: cometDeco,
        rampFloor: () => { const t = rampFloorTex(THREE); return new THREE.MeshStandardMaterial({ map: t, metalness: .6, roughness: .3, side: THREE.DoubleSide }); },
        plastic: (pts, kind) => kind === 'sling' && pts && pts.length >= 2 ? slingPlastic(THREE, pts, pts[0][0] < 238 ? 'L' : 'R') : plasticM,
        apronMat: T => new THREE.MeshStandardMaterial({ map: apron(T), roughness: .32, metalness: 0 }),
        toys,
      },
      modes: MODES, modeNames: MODE_NAMES, CONST,
      music: 'audio/bgm-observatory-temp.mp3',   // provisional music (from the owner); the final one will replace it
    };
  }
  (root.PinArt = root.PinArt || {}).observatory = make;
})(typeof self !== 'undefined' ? self : this);
