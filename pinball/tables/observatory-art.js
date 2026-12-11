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
    let gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#070b1e'); gr.addColorStop(.45, '#101a3c'); gr.addColorStop(1, '#141b38'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    gr = g.createRadialGradient(X(238), Y(520), 0, X(238), Y(520), R(420)); gr.addColorStop(0, 'rgba(70,90,170,.42)'); gr.addColorStop(.55, 'rgba(40,50,110,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    // the milky way: a soft diagonal band of many faint clouds
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (lite ? 260 : 520); i++) {
      const t = r(), bx = 20 + t * 470, by = 1060 - t * 760 + (r() - .5) * 140 * (1 - Math.abs(t - .5)), rad = 14 + r() * 46;
      const cg = g.createRadialGradient(X(bx), Y(by), 0, X(bx), Y(by), R(rad)); const hue = r() < .25 ? '150,120,200' : r() < .5 ? '120,150,230' : '200,190,230';
      cg.addColorStop(0, `rgba(${hue},${.025 + r() * .035})`); cg.addColorStop(1, `rgba(${hue},0)`); g.fillStyle = cg; g.fillRect(X(bx - rad), Y(by + rad), R(rad * 2), R(rad * 2));
    }
    g.restore();
    // stars: many faint, some bright with a small halo, a few coloured
    for (let i = 0; i < (lite ? 2400 : 5200); i++) {
      const x = r() * W, y = Y0 + r() * (H - Y0), m = Math.pow(r(), 5), rad = (.18 + m * 1.1) * sc * .5;
      const col = r() < .12 ? '255,210,170' : r() < .2 ? '180,210,255' : '235,238,255';
      g.fillStyle = `rgba(${col},${.25 + m * .75})`; g.beginPath(); g.arc(X(x), Y(y), Math.max(.5, rad), 0, Math.PI * 2); g.fill();
      if (m > .45) { const hg = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), rad * 6); hg.addColorStop(0, `rgba(${col},.35)`); hg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = hg; g.fillRect(X(x) - rad * 6, Y(y) - rad * 6, rad * 12, rad * 12); }
    }

    // 2) the star chart: engraved brass circles (declination), spokes (right ascension), the ecliptic with its ticks
    const engrave = (draw, w, a) => {   // a brass line with a dark cut beside it and a light edge (an engraving under clear coat)
      g.save(); g.lineCap = 'round';
      g.strokeStyle = `rgba(10,6,2,${.55 * a})`; g.lineWidth = w * sc * 1.8; g.translate(sc * .35, sc * .35); draw(); g.stroke();
      g.translate(-sc * .35, -sc * .35); g.strokeStyle = `rgba(214,170,86,${a})`; g.lineWidth = w * sc; draw(); g.stroke();
      g.strokeStyle = `rgba(255,236,180,${.35 * a})`; g.lineWidth = w * sc * .35; g.translate(-sc * .2, -sc * .2); draw(); g.stroke(); g.restore();
    };
    const CC = [238, 560];
    [90, 150, 215, 290, 370].forEach((rr, i) => engrave(() => { g.beginPath(); g.arc(X(CC[0]), Y(CC[1]), R(rr), 0, Math.PI * 2); }, i === 2 ? .9 : .45, i === 2 ? .75 : .38));
    for (let k = 0; k < 24; k++) { const a = k * 15 * D2R; engrave(() => { g.beginPath(); g.moveTo(X(CC[0] + Math.cos(a) * 90), Y(CC[1] + Math.sin(a) * 90)); g.lineTo(X(CC[0] + Math.cos(a) * 370), Y(CC[1] + Math.sin(a) * 370)); }, .35, .3); }
    // the ecliptic: an off-centre ring with degree ticks
    const EC = [250, 600], ER = 250;
    engrave(() => { g.beginPath(); g.ellipse(X(EC[0]), Y(EC[1]), R(ER), R(ER * .93), -12 * D2R, 0, Math.PI * 2); }, 1.1, .8);
    engrave(() => { g.beginPath(); g.ellipse(X(EC[0]), Y(EC[1]), R(ER - 9), R((ER - 9) * .93), -12 * D2R, 0, Math.PI * 2); }, .5, .6);
    for (let k = 0; k < 120; k++) { const a = k * 3 * D2R, l = k % 10 === 0 ? 9 : k % 5 === 0 ? 6 : 3.5; const cs = Math.cos(-12 * D2R), sn = Math.sin(-12 * D2R); const p = (rr) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr * .93; return [EC[0] + x * cs - y * sn, EC[1] + x * sn + y * cs]; }; const p0 = p(ER - 9), p1 = p(ER - 9 + l); engrave(() => { g.beginPath(); g.moveTo(X(p0[0]), Y(p0[1])); g.lineTo(X(p1[0]), Y(p1[1])); }, .32, .55); }
    // the zodiac signs' places as small brass diamonds on the ecliptic
    for (let k = 0; k < 12; k++) { const a = (k * 30 + 15) * D2R, cs = Math.cos(-12 * D2R), sn = Math.sin(-12 * D2R), x0 = Math.cos(a) * (ER + 10), y0 = Math.sin(a) * (ER + 10) * .93, px = EC[0] + x0 * cs - y0 * sn, py = EC[1] + x0 * sn + y0 * cs; g.save(); g.translate(X(px), Y(py)); g.rotate(-a); g.fillStyle = 'rgba(214,170,86,.7)'; g.beginPath(); g.moveTo(0, -R(4)); g.lineTo(R(2.2), 0); g.lineTo(0, R(4)); g.lineTo(-R(2.2), 0); g.fill(); g.restore(); }

    // 3) the constellations: faint figures across the chart (the six of the modes, larger, round the mode ring)
    const drawConst = (key, cx, cy, size, a, rot) => {
      const C = CONST[key], cs = Math.cos(rot || 0), sn = Math.sin(rot || 0), pt = i => { const [u, v] = C.s[i]; return [cx + (u * cs - v * sn) * size, cy + (u * sn + v * cs) * size]; };
      g.save(); g.strokeStyle = `rgba(150,190,255,${.32 * a})`; g.lineWidth = R(.7); g.setLineDash([R(2.4), R(1.6)]);
      C.l.forEach(([i, j]) => { const p = pt(i), q = pt(j); g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); });
      g.setLineDash([]);
      C.s.forEach((_, i) => { const p = pt(i), rr = R(i % 3 === 0 ? 2.2 : 1.6); const hg = g.createRadialGradient(X(p[0]), Y(p[1]), 0, X(p[0]), Y(p[1]), rr * 3.2); hg.addColorStop(0, `rgba(255,250,235,${.95 * a})`); hg.addColorStop(.3, `rgba(220,230,255,${.5 * a})`); hg.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = hg; g.fillRect(X(p[0]) - rr * 3.2, Y(p[1]) - rr * 3.2, rr * 6.4, rr * 6.4); });
      g.restore();
    };
    drawConst('orion', 300, 760, 44, .9, .1); drawConst('cygnus', 128, 760, 46, .8, -.2); drawConst('scorpius', 395, 470, 50, .75, .3);
    drawConst('lyra', 96, 470, 32, .8, 0); drawConst('cassiopeia', 250, 980, 30, .85, -.1); drawConst('pegasus', 360, 640, 34, .7, .2);

    // 4) the lower field: walnut marquetry under a brass arc (the observatory's floor), gears engraved in the corners
    const floorY = 395;
    g.save();
    g.beginPath(); g.moveTo(0, Y(floorY - 40)); g.quadraticCurveTo(X(W / 2), Y(floorY + 40), X(W), Y(floorY - 40)); g.lineTo(X(W), PH); g.lineTo(0, PH); g.closePath(); g.clip();
    const wood = woodCanvas(PW, Math.round(R(floorY + 120)), r);
    g.drawImage(wood, 0, Y(floorY + 60));
    // the marquetry: a fan of lighter and darker veneer rays from the flippers' centre
    for (let k = 0; k < 18; k++) { const a0 = (180 + k * 10) * D2R - Math.PI, a1 = a0 + 10 * D2R; g.fillStyle = k % 2 ? 'rgba(255,220,170,.06)' : 'rgba(20,8,0,.12)'; g.beginPath(); g.moveTo(X(238), Y(60)); g.lineTo(X(238 + Math.cos(a0) * 700), Y(60 + Math.sin(a0) * 700)); g.lineTo(X(238 + Math.cos(a1) * 700), Y(60 + Math.sin(a1) * 700)); g.closePath(); g.fill(); }
    // brass gears engraved (outlines with teeth), half hidden under the slings
    const gear = (cx, cy, rr, teeth, a) => { engrave(() => { g.beginPath(); for (let i = 0; i <= teeth * 4; i++) { const t = i / (teeth * 4) * Math.PI * 2 + (a || 0), k = (i % 4 < 2) ? 1 : .86; const x = cx + Math.cos(t) * rr * k, y = cy + Math.sin(t) * rr * k; i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.closePath(); }, .55, .55); engrave(() => { g.beginPath(); g.arc(X(cx), Y(cy), R(rr * .42), 0, Math.PI * 2); }, .45, .5); for (let s = 0; s < 5; s++) { const t = s * Math.PI * 2 / 5 + (a || 0); engrave(() => { g.beginPath(); g.moveTo(X(cx + Math.cos(t) * rr * .42), Y(cy + Math.sin(t) * rr * .42)); g.lineTo(X(cx + Math.cos(t) * rr * .8), Y(cy + Math.sin(t) * rr * .8)); }, .4, .45); } };
    gear(118, 300, 46, 16, .1); gear(358, 300, 46, 16, .3); gear(178, 212, 22, 9, 0); gear(298, 212, 22, 9, .2); gear(238, 120, 58, 20, 0);
    g.restore();
    // the brass arc dividing the sky from the floor, with rivets
    engrave(() => { g.beginPath(); g.moveTo(0, Y(floorY - 40)); g.quadraticCurveTo(X(W / 2), Y(floorY + 40), X(W), Y(floorY - 40)); }, 2.6, 1);
    for (let k = 0; k <= 26; k++) { const t = k / 26, x = t * W, y = (1 - t) * (1 - t) * (floorY - 40) + 2 * t * (1 - t) * (floorY + 40) + t * t * (floorY - 40); g.fillStyle = 'rgba(255,225,150,.85)'; g.beginPath(); g.arc(X(x), Y(y) + R(4.2), R(1.1), 0, Math.PI * 2); g.fill(); }

    // 5) the mode ring: an engraved brass astrolabe plate under the six constellation inserts
    const RC = [238, 432];
    g.save(); gr = g.createRadialGradient(X(RC[0]), Y(RC[1]), 0, X(RC[0]), Y(RC[1]), R(80)); gr.addColorStop(0, 'rgba(22,30,70,.95)'); gr.addColorStop(.8, 'rgba(14,18,44,.95)'); gr.addColorStop(1, 'rgba(10,12,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(80), 0, Math.PI * 2); g.fill(); g.restore();
    [74, 70, 38].forEach((rr, i) => engrave(() => { g.beginPath(); g.arc(X(RC[0]), Y(RC[1]), R(rr), 0, Math.PI * 2); }, i === 0 ? 1.4 : .6, .85));
    for (let k = 0; k < 72; k++) { const a = k * 5 * D2R, l = k % 6 === 0 ? 5 : 2.5; engrave(() => { g.beginPath(); g.moveTo(X(RC[0] + Math.cos(a) * 70), Y(RC[1] + Math.sin(a) * 70)); g.lineTo(X(RC[0] + Math.cos(a) * (70 - l)), Y(RC[1] + Math.sin(a) * (70 - l))); }, .3, .7); }
    // the mode names under each insert
    g.save(); g.font = `600 ${R(5.4)}px "Cinzel", "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { const a = (90 + 60 * i) * D2R, x = RC[0] + Math.cos(a) * 56, y = RC[1] + Math.sin(a) * 56 - 15; label(MODE_NAMES[i], x, y, R(5.2)); }
    g.restore();

    // 6) the insert holes: a dark recess and a thin brass bezel under each lamp (the lit plastic is drawn by the model)
    T.lamps.forEach(l => {
      const x = X(l.x), y = Y(l.y), s = R((l.size || 9) * 1.18), rot = -((l.rot || 90) - 90) * D2R;
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(l.sx || 1, l.sy || 1);
      const shape = () => insertPath(g, l.shape, s);
      g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = R(3); g.fillStyle = '#06060a'; shape(); g.fill();
      g.shadowBlur = 0; g.lineWidth = R(1.1) / Math.max(l.sx || 1, l.sy || 1); g.strokeStyle = 'rgba(220,176,92,.9)'; shape(); g.stroke();
      g.restore();
    });

    // 7) the lanes' small engraved labels
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    label('ORBIT', 38, 522, R(5)); label('ORBIT', 454, 548, R(5)); label('TELESCOPE', 154, 520, R(4.6)); label('DOME', 209, 622, R(5)); label('ECLIPSE', 312, 572, R(4.8));
    label('2×', 196, 280, R(4.2)); label('3×', 224, 288, R(4.2)); label('4×', 252, 288, R(4.2)); label('5×', 280, 280, R(4.2));
    label('SHOOT AGAIN', 238, 214, R(4.4)); label('KICKBACK', 34, 172, R(3.4)); label('EXTRA', 238, 506, R(4.2)); label('JACKPOT', 160, 486, R(4.2));
    g.restore();

    // 8) the finish: a warm varnish, wear and a fine grain; darker under the walls' edges and toward the cabinet sides
    gr = g.createLinearGradient(0, 0, PW, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.06, 'rgba(0,0,0,0)'); gr.addColorStop(.94, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    g.fillStyle = 'rgba(255,190,110,.045)'; g.fillRect(0, 0, PW, PH);
    // the ball's wear: a faint dull path above each flipper
    [[157, 170, 1], [319, 170, -1]].forEach(([fx, fy, s]) => { const wg = g.createRadialGradient(X(fx + s * 40), Y(fy + 30), 0, X(fx + s * 40), Y(fy + 30), R(70)); wg.addColorStop(0, 'rgba(255,255,255,.05)'); wg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = wg; g.fillRect(0, 0, PW, PH); });
    grain(g, PW, PH, lite ? .045 : .055, r);

    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;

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
    const THREE = root.THREE, W = T.W, w = 1024, h = Math.round(w * 104 / W), c = canvas(w, h), g = c.getContext('2d'), r = rng(9), sx = w / W, sy = h / 104;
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
      for (let i = 0; i < 6; i++) { const yy = Y(y0) + sy * (17 + i * 6.4), ww = (X(x1) - X(x0)) * (.55 + r() * .3); g.fillStyle = 'rgba(74,50,24,.45)'; g.fillRect((X(x0) + X(x1)) / 2 - ww / 2, yy, ww, sy * 1.6); }
    };
    card(18, 128, 'OBSERVATORY'); card(W - 40 - 128, W - 40 - 18, 'ORRERY');
    // the compass rose under the flippers' gap
    const cx = X(238), cy = Y(-12), R = sy * 26;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = '#d9b36a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, R * .84, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? R * .55 : R * .95; gr = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); gr.addColorStop(0, '#fff0c4'); gr.addColorStop(1, '#a9782c'); g.fillStyle = gr; g.beginPath(); g.moveTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + .32) * R * .16, Math.sin(a + .32) * R * .16); g.lineTo(0, 0); g.lineTo(Math.cos(a - .32) * R * .16, Math.sin(a - .32) * R * .16); g.closePath(); g.fill(); }
    g.restore();
    grain(g, w, h, .06, r);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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

  /* ---------------- the toys ---------------- */
  // the dome over the scoop (it turns, its slit opens when a mode is ready) and the orrery over the pop bumpers
  function toys(THREE, pf, P, mats, T) {
    const S = .001, V3 = THREE.Vector3;
    const brass = mats.brass, copper = new THREE.MeshStandardMaterial({ color: 0xb87a48, metalness: 1, roughness: .32 });
    const patina = new THREE.MeshStandardMaterial({ color: 0x5f9a86, metalness: .4, roughness: .5 });
    /* the dome */
    const dome = new THREE.Group(); dome.position.copy(P(209, 834, 0)); pf.add(dome);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(30 * S, 31 * S, 16 * S, 40, 1, true), mats.wood); drum.position.y = 8 * S; dome.add(drum);
    const drumTop = new THREE.Mesh(new THREE.TorusGeometry(30.5 * S, 1.4 * S, 8, 40), brass); drumTop.rotation.x = Math.PI / 2; drumTop.position.y = 16 * S; dome.add(drumTop);
    const cupola = new THREE.Group(); cupola.position.y = 16 * S; dome.add(cupola);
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
    /* the orrery: a gilded sun, four planets on arms, an armillary ring, on a brass column from the orbit wall */
    const orr = new THREE.Group(); orr.position.copy(P(356, 818, 118)); pf.add(orr);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * S, 3.2 * S, 118 * S, 12), brass); col.position.copy(P(440, 828, 59)); pf.add(col);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.8 * S, 1.8 * S, 84 * S, 10), brass); arm.rotation.z = Math.PI / 2; arm.position.copy(P(398, 823, 118)); arm.rotation.y = Math.atan2(-10, 84); pf.add(arm);
    const sunM = new THREE.MeshStandardMaterial({ color: 0xffc860, emissive: 0xff9a30, emissiveIntensity: 1.2, metalness: .3, roughness: .3 });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(9 * S, 28, 18), sunM); orr.add(sun);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(58 * S, 1.1 * S, 8, 64), brass); ring.rotation.x = Math.PI / 2 - .35; orr.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(58 * S, .8 * S, 8, 64), brass); ring2.rotation.y = Math.PI / 2; orr.add(ring2);
    const planets = [[20, 3.2, 0x9fa6b0, 1.6], [30, 4.4, 0x7fb0ff, 1], [42, 3.8, 0xd07a4a, .62], [53, 6, 0xe0c090, .3]].map(([rr, sz, c, sp], i) => {
      const pg = new THREE.Group(); orr.add(pg);
      const a = new THREE.Mesh(new THREE.CylinderGeometry(.7 * S, .7 * S, rr * S, 6), brass); a.rotation.z = Math.PI / 2; a.position.x = rr / 2 * S; pg.add(a);
      const p = new THREE.Mesh(new THREE.SphereGeometry(sz * S, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: .1 })); p.position.x = rr * S; pg.add(p);
      if (i === 3) { const rg = new THREE.Mesh(new THREE.TorusGeometry(sz * 1.7 * S, sz * .25 * S, 4, 28), brass); rg.rotation.x = 1.2; p.add(rg); }
      pg.rotation.y = i * 1.7; return { pg, sp };
    });
    let domeA = 0, shut = 0, speed = 1, glow = 0;
    return {
      dome, orr, sun,
      state: { ready: false, active: false, spin: 0 },
      update(world, dt) {
        const st = this.state;
        speed += ((st.active ? 4 : 1) + st.spin - speed) * Math.min(1, dt * 2);
        st.spin = Math.max(0, st.spin - dt * 3);
        planets.forEach(o => { o.pg.rotation.y += o.sp * speed * dt * .9; });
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

  /* ---------------- the theme ---------------- */
  function make(THREE) {
    const bumperTops = [compassTex(THREE, '#ffd27a'), compassTex(THREE, '#9cc8ff'), compassTex(THREE, '#ffb27a')];
    let bi = 0;
    const dropT = faceTex(THREE, '#a9262a', 'star'), tgtG = faceTex(THREE, '#2f8a55', 'star'), tgtV = faceTex(THREE, '#6a46b8', 'star');
    const plasticM = new THREE.MeshPhysicalMaterial({ color: 0x24306a, roughness: .2, transparent: true, opacity: .82, clearcoat: 1, emissive: 0x0b1030, side: THREE.DoubleSide });
    return {
      theme: { wood: '#5b3a22', brass: 0xd8ab55, rubber: 0xf2efe6, flipperRubber: 0x9c1f26, bumperCap: 0xffb84a, rampTint: 0x9fc4ff, starPost: 'brass' },
      art: {
        playfield, backglass,
        bumperTop: () => new THREE.MeshStandardMaterial({ map: bumperTops[bi++ % 3], roughness: .3, emissive: 0xffffff, emissiveMap: bumperTops[(bi - 1) % 3], emissiveIntensity: .25 }),
        targetMat: t => new THREE.MeshStandardMaterial({ map: /^u/.test(t.id) ? tgtV : tgtG, roughness: .35 }),
        dropMat: () => new THREE.MeshStandardMaterial({ map: dropT, roughness: .35 }),
        plastic: () => plasticM,
        apronMat: T => new THREE.MeshPhysicalMaterial({ map: apron(T), roughness: .42, metalness: 0, clearcoat: .8, clearcoatRoughness: .2 }),
        toys,
      },
      modes: MODES, modeNames: MODE_NAMES, CONST,
      music: 'audio/bgm-observatory-temp.mp3',   // provisional music (from the owner); the final one will replace it
    };
  }
  (root.PinArt = root.PinArt || {}).observatory = make;
})(typeof self !== 'undefined' ? self : this);
