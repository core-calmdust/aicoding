/* BITBOX cabinet in 3D (three.js r187, window.THREE). Two bodies: YOKO (4:3 screen) and TATE (3:4 screen).
   Built like a real upright: curved side panels with T-molding and side art, a lit marquee between aluminium strips, a
   speaker grille, the monitor bezel with two instruction cards behind glass, a slanted control panel (printed overlay,
   ball-top lever, buttons, lit 1P START), the coin door with two lit coin entries, kick plate and levelling feet.
   Views: 'show' — a slow three-quarter look at the whole cabinet (attract mode; the game is shown on the screen as a
   texture, the scene re-rendered at 30 fps); 'play' — straight in front, so the screen is an exact rectangle that the
   page covers with the crisp game canvas (claude/bitbox-spec.md §3). In 'play' nothing moves, so the scene is drawn once
   and again only when the window changes size: the cabinet costs nothing while you play.
   Cab.init(canvas, { aspect, screenCanvas, marquee(g,w,h), card(g,w,h,'L'|'R'), panel(g,w,h), side(g,w,h,'L'|'R') })
   Cab.view('show'|'play', layoutFn)  Cab.frame(now)  Cab.screenRect()  Cab.resize()  Cab.redraw() (art changed: language, fonts, images) */
(function () {
'use strict';
let THREE, R, scene, cam, cv, o, cab, scrMesh, scrTex, dims, rig;
let still = null, sg = null;
const arts = [];                    // { tex, draw } — redrawn by Cab.redraw()
// the BITBOX logo (logo.svg, tools/bitbox-logo.py): printed on the speaker panel and under the tube
const LOGO = new Image();
let mode = 'show', anim = null, dirty = true, lastT = 0, layoutFn = null;
// The hall is a row of cabinets (こあ 2026-12-11「横に何台か筐体を並べて」): the other games stand either side, SP apart, so
// the side art of each shows. Only the one in the middle is played; the others show their printed parts and a still of
// their title screen (Cab.row). Stepping along the row walks the camera (and the light pool over the middle cabinet) one
// place sideways (Cab.slideOut); the game there is then switched in on the same page (app.js) and the row is laid out
// again around it (Cab.row, Cab.setLive, Cab.settle) — the same picture, so nothing is seen to change.
const SP = 9.7, SLIDE_MS = 560, ARRIVE_MS = 320;
let slide = null, camX = 0, fadeIn = 0, liveId = null;
const built = {};                   // game id → its cabinet, built once (userData: dims, scr: the tube, tex, art)
let placed = [];                    // the cabinets standing in the row now
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.aniso || 8;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat, opt.repeat); }
  const a = { tex: t, draw: () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; draw(g, w, h); t.needsUpdate = true; } };
  a.draw(); if (!opt.once) arts.push(a);
  return t;
}
function stillTex(c) { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; return t; }
// the slim build has no Lambert: standard materials, rough unless said otherwise
const mat = (p) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.72, metalness: 0 }, p));
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); } }
// brushed metal
function brushed(g, w, h, base) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(0, y, w, 1); g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, y, Math.random() * w, 1); }
}
// a soft studio around the cabinet, so chrome and glossy plastic have something to reflect
function envMap() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a2140'); gr.addColorStop(0.5, '#120d22'); gr.addColorStop(1, '#05040a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const soft = (x, y, w, h, col) => { g.save(); g.filter = 'blur(6px)'; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); };
  soft(200, 18, 110, 22, '#fff8ee'); soft(40, 40, 70, 16, '#ff6aa8'); soft(400, 44, 80, 14, '#5fd6ff'); soft(150, 90, 40, 50, '#ffd9a0'); soft(330, 96, 34, 44, '#9a8cff');
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R); const env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return env;
}

function build(main) {
  const art = o;   // this cabinet's printed parts (the draw functions below are kept and called again by Cab.redraw)
  const small = Math.min(screen.width, screen.height) < 700, Q = small ? 0.62 : 1;   // phones: lighter sheets for what is seen small
  const yoko = art.aspect !== 'tate';
  const sw = yoko ? 4 : 3, sh = yoko ? 3 : 4;                       // screen
  const bw = sw + (yoko ? 2.3 : 2.1), bh = sh + 1.1;                // bezel: an instruction card each side of the screen
  const hw = bw / 2, top = bh / 2, bot = -bh / 2, FL = -8;          // FL: the floor
  dims = { sw, sh, bw, bh };
  cab = new THREE.Group(); if (main) scene.add(cab);
  const lam = mat({ color: 0x17141f, roughness: 0.5, envMapIntensity: 0.5 });             // black laminate
  const lamIn = mat({ color: 0x0b0a10, roughness: 0.8 });
  const tmold = mat({ color: 0xffc22e, roughness: 0.32, envMapIntensity: 0.9 });         // T-molding
  const chrome = mat({ color: 0xe6e8f0, metalness: 1, roughness: 0.18 });
  const alu = mat({ color: 0xb8bcc8, metalness: 1, roughness: 0.34 });
  const blackPl = mat({ color: 0x0d0c12, roughness: 0.35, envMapIntensity: 0.8 });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

  /* ---- side panels: one curved profile (z forward, y up) ---- */
  const C = { kz: 1.55, cpz: 2.25, cpTop: bot - 0.5, cpBot: bot - 0.98, cpBack: 0.5, bz: 0.36, mqz: 0.92, roof: top + 1.78 };
  const prof = new THREE.Shape();
  prof.moveTo(-3.6, FL); prof.lineTo(C.kz, FL); prof.lineTo(C.kz, bot - 1.35);
  prof.quadraticCurveTo(C.kz, C.cpBot, C.cpz - 0.25, C.cpBot); prof.quadraticCurveTo(C.cpz, C.cpBot, C.cpz, C.cpBot + 0.22);
  prof.lineTo(C.cpz, C.cpTop - 0.06); prof.quadraticCurveTo(C.cpz, C.cpTop, C.cpz - 0.18, C.cpTop + 0.05);
  prof.lineTo(C.cpBack + 0.2, bot - 0.02); prof.quadraticCurveTo(C.bz, bot + 0.02, C.bz, bot + 0.3);
  prof.lineTo(C.bz, top - 0.2); prof.quadraticCurveTo(C.bz, top + 0.34, C.mqz, top + 0.5);
  prof.lineTo(C.mqz, C.roof - 0.25); prof.quadraticCurveTo(C.mqz, C.roof, C.mqz - 0.3, C.roof);
  prof.lineTo(-3.4, C.roof); prof.quadraticCurveTo(-3.6, C.roof, -3.6, C.roof - 0.2); prof.closePath();
  const TH = 0.16, BV = 0.035;
  const sideGeo = new THREE.ExtrudeGeometry(prof, { depth: TH, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 3, curveSegments: 18 });
  const zN = z => (z + 3.6) / (C.mqz + 3.6), yN = y => (y - FL) / (C.roof - FL);
  const sideH = 1024, sideW = Math.round(sideH * (C.mqz + 3.6) / (C.roof - FL));
  // one printed sheet for both sides: the right side reads it with u mirrored, so its text still reads the right way
  const sideTex = canvasTex(Math.round(sideW * Q), Math.round(sideH * Q), (g, w, h) => {
    g.fillStyle = '#121019'; g.fillRect(0, 0, w, h);
    if (art.side) art.side(g, w, h, 'L');
    noise(g, w, h, 3000, 0.05);
  });
  const sideMat = mat({ map: sideTex, roughness: 0.45, envMapIntensity: 0.6 });
  for (const s of ['L', 'R']) {
    const m = new THREE.Mesh(sideGeo, [lamIn, tmold]); m.rotation.y = -Math.PI / 2;
    m.position.x = s === 'L' ? -hw - BV : hw + TH + BV; cab.add(m);
    const pts = prof.getPoints(18), shp = new THREE.Shape(s === 'L' ? pts : pts.map(p => new THREE.Vector2(-p.x, p.y)));
    const ag = new THREE.ShapeGeometry(shp, 18), uv = ag.attributes.uv, pos = ag.attributes.position;
    for (let i = 0; i < uv.count; i++) { const z = s === 'L' ? pos.getX(i) : -pos.getX(i); uv.setXY(i, s === 'L' ? zN(z) : 1 - zN(z), yN(pos.getY(i))); }
    const sa = new THREE.Mesh(ag, sideMat);
    sa.rotation.y = s === 'L' ? -Math.PI / 2 : Math.PI / 2;
    sa.position.x = (s === 'L' ? -1 : 1) * (hw + TH + 2 * BV + 0.003); cab.add(sa);
  }

  /* ---- bezel, screen, instruction cards, glass ---- */
  const bezelTex = canvasTex(1024, Math.round(1024 * bh / bw), (g, w, h) => {
    const k = w / bw, sx = (bw - sw) / 2 * k, sy = (bh - sh) / 2 * k;
    g.fillStyle = '#08070c'; g.fillRect(0, 0, w, h);
    // a printed frame round the tube: two thin lines, rounded corners
    g.strokeStyle = '#2e2a44'; g.lineWidth = 3; rr(g, sx - 16, sy - 16, sw * k + 32, sh * k + 32, 14); g.stroke();
    g.strokeStyle = '#ffc22e'; g.globalAlpha = 0.55; g.lineWidth = 2; rr(g, sx - 22, sy - 22, sw * k + 44, sh * k + 44, 18); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#000'; rr(g, sx - 12, sy - 12, sw * k + 24, sh * k + 24, 12); g.fill();
    if (LOGO.complete && LOGO.naturalWidth) { const lh = k * 0.11, lw = lh * LOGO.naturalWidth / LOGO.naturalHeight; g.globalAlpha = 0.85; g.drawImage(LOGO, w / 2 - lw / 2, sy + sh * k + k * 0.05, lw, lh); g.globalAlpha = 1; }
  });
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat({ map: bezelTex, roughness: 0.4 }));
  cab.add(bezel);
  // the frame the bezel sits in (inside of the cabinet between the side panels)
  const sill = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.06, C.cpBack + 0.1), lam); sill.position.set(0, bot - 0.03, (C.cpBack + 0.1) / 2 - 0.05); cab.add(sill);
  scrTex = new THREE.CanvasTexture(art.live || art.screenCanvas); scrTex.magFilter = THREE.NearestFilter; scrTex.minFilter = THREE.LinearFilter; scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.generateMipmaps = false;
  scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
  scrMesh.position.z = 0.01; cab.add(scrMesh);
  cab.userData = { dims, scr: scrMesh, art, live: art.live ? scrTex : null, still: art.live ? null : scrTex };
  // instruction cards (portrait, 1:4) left and right of the tube
  const GAPC = 0.24, chh = Math.min(bh - 0.6, ((bw - sw) / 2 - GAPC - 0.07) * 4), cw = chh / 4;   // a little air between the tube and the cards (こあ 2026-12-11)   // fits a laptop window under the header
  for (const s of ['L', 'R']) {
    const tex = canvasTex(512, Math.round(512 * chh / cw), (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); if (art.card) art.card(g, w, h, s); });
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(cw, chh), mat({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
    card.position.set((s === 'L' ? -1 : 1) * (sw / 2 + GAPC + cw / 2), 0, 0.006); cab.add(card);
  }
  // glass over the whole bezel: a faint diagonal sheen
  const glassTex = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const band = (x, wd, a) => { const gr = g.createLinearGradient(x, 0, x + wd, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.transform(1, 0, -0.55, 1, 0, 0); g.fillStyle = gr; g.fillRect(x, 0, wd, h); g.restore(); };
    band(120, 120, 0.09); band(270, 40, 0.07); band(420, 90, 0.05);
  }, { once: true });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, toneMapped: false }));
  glass.position.z = 0.05; glass.renderOrder = 2; cab.add(glass); Cab._glass = glass;
  // retainers top and bottom of the glass
  for (const y of [top + 0.02, bot - 0.02]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.07, 0.08), alu); b.position.set(0, y, 0.06); cab.add(b); }

  /* ---- speaker panel and marquee ---- */
  const spLen = Math.hypot(C.mqz - 0.08, 0.5), spAng = Math.atan2(C.mqz - 0.08, 0.5);
  const grille = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#121018'; g.fillRect(0, 0, w, h);
    for (const cx of [w * 0.2, w * 0.8]) {
      g.fillStyle = '#07060b'; rr(g, cx - 150, 18, 300, h - 36, 40); g.fill();
      g.fillStyle = '#2a2738'; for (let y = 28; y < h - 26; y += 9) for (let x = cx - 138 + ((y / 9) % 2) * 4.5; x < cx + 138; x += 9) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (LOGO.complete && LOGO.naturalWidth) { const lh = 62, lw = lh * LOGO.naturalWidth / LOGO.naturalHeight; g.drawImage(LOGO, w / 2 - lw / 2, h / 2 - 44, lw, lh); }
    g.fillStyle = '#8a84a8'; g.font = '600 15px system-ui,sans-serif'; g.fillText('A R C A D E   S Y S T E M', w / 2, h / 2 + 34);
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(bw, spLen), mat({ map: grille, roughness: 0.6 }));
  sp.rotation.x = -(Math.PI / 2 - spAng); sp.position.set(0, top + 0.27, (C.mqz + 0.08) / 2 - 0.04); cab.add(sp);
  const mqH = C.roof - 0.26 - (top + 0.56), mqY = top + 0.56 + mqH / 2;
  const mqTex = canvasTex(Math.round(1536 * Q), Math.round(1536 * Q * mqH / bw), (g, w, h) => { if (art.marquee) art.marquee(g, w, h); });
  const lit = new THREE.MeshBasicMaterial({ map: mqTex, toneMapped: false });
  const mq = new THREE.Mesh(new THREE.BoxGeometry(bw, mqH, 0.5), [lamIn, lamIn, lamIn, lamIn, lit, lamIn]);
  mq.position.set(0, mqY, C.mqz - 0.3); cab.add(mq);
  for (const y of [mqY + mqH / 2, mqY - mqH / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.09, 0.1), alu); b.position.set(0, y, C.mqz - 0.02); cab.add(b); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.26, 0.9), lam); cap.position.set(0, C.roof - 0.13, C.mqz - 0.45); cab.add(cap);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.1, 4.6), lam); roof.position.set(0, C.roof - 0.05, -1.3); cab.add(roof);
  const back = new THREE.Mesh(new THREE.BoxGeometry(bw, C.roof - FL, 0.1), lam); back.position.set(0, (C.roof + FL) / 2, -3.55); cab.add(back);

  /* ---- control panel ---- */
  const cpLen = Math.hypot(C.cpz - C.cpBack, bot - C.cpTop), cpAng = Math.atan2(bot - C.cpTop, C.cpz - C.cpBack);
  const L = art.layoutPanel || { stick: [-2.05, 0.05], a: [1.15, 0.12], b: [2.05, -0.02], start: [-0.1, -0.42] };
  const cpTex = canvasTex(Math.round(2048 * Q), Math.round(2048 * Q * cpLen / bw), (g, w, h) => { if (art.panel) art.panel(g, w, h, Object.assign({ bw, len: cpLen }, L)); });
  const cp = new THREE.Group(); cp.rotation.x = cpAng; cp.position.set(0, (bot + C.cpTop) / 2, (C.cpz + C.cpBack) / 2); cab.add(cp);
  const cpSlab = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.1, cpLen), [lam, lam, mat({ map: cpTex, roughness: 0.38, envMapIntensity: 0.7 }), lam, lam, lam]);
  cpSlab.position.y = -0.05; cp.add(cpSlab);
  // the front edge: rolled, with T-molding
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, bw, 16), tmold); lip.rotation.z = Math.PI / 2; lip.position.set(0, -0.06, cpLen / 2 + 0.01); cp.add(lip);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(bw, C.cpTop - C.cpBot, 0.1), lam); apron.position.set(0, (C.cpTop + C.cpBot) / 2 - 0.08, C.cpz - 0.06); cab.add(apron);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(bw, Math.hypot(C.cpz - C.kz, 0.3)), lamIn); under.rotation.x = Math.PI / 2 + 0.4; under.position.set(0, C.cpBot - 0.12, (C.cpz + C.kz) / 2); cab.add(under);
  const onPanel = (x, along, obj) => { obj.position.set(x, 0, along); cp.add(obj); return obj; };
  // lever: dust washer, chrome shaft, a glossy ball
  const stick = new THREE.Group();
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 32), blackPl); washer.position.y = 0.008;
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.08, 16), blackPl); boot.position.y = 0.05;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), chrome); shaft.position.y = 0.3;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 32, 20), mat({ color: 0xe8203f, roughness: 0.16, envMapIntensity: 1.2 })); ball.position.y = 0.6;
  stick.add(washer, boot, shaft, ball); Cab._stick = stick;
  onPanel(L.stick[0], L.stick[1], stick);
  // buttons: a black bezel ring and a concave cap
  const btn = (color, r = 0.2) => {
    const gq = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.06, r + 0.07, 0.05, 40), blackPl); ring.position.y = 0.025;
    const capM = mat({ color, roughness: 0.22, envMapIntensity: 1.1 });
    const capS = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 40), capM); capS.position.y = 0.07;
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.01, 40), mat({ color: new THREE.Color(color).multiplyScalar(0.82), roughness: 0.3 })); dish.position.y = 0.11;
    gq.add(ring, capS, dish); return gq;
  };
  onPanel(L.a[0], L.a[1], btn(0xffc81e)); onPanel(L.b[0], L.b[1], btn(0x22b8e8));
  // 1P START: a small square, lit
  const st = new THREE.Group();
  const stRing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.24), blackPl); stRing.position.y = 0.02;
  const stTex = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#fff2c2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8321e'; g.font = '800 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1P', w / 2, h * 0.36); g.font = '800 22px system-ui,sans-serif'; g.fillText('START', w / 2, h * 0.72); }, { once: true });
  const stCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.17), [glow(0xfff2c2), glow(0xfff2c2), new THREE.MeshBasicMaterial({ map: stTex, toneMapped: false }), glow(0xfff2c2), glow(0xfff2c2), glow(0xfff2c2)]);
  stCap.position.y = 0.06; st.add(stRing, stCap); onPanel(L.start[0], L.start[1], st);

  /* ---- lower body, coin door, kick plate, feet ---- */
  const lowH = (bot - 1.35) - (FL + 0.3);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(bw, lowH + 0.4, 0.1), lam); lower.position.set(0, FL + 0.3 + lowH / 2 + 0.1, 1.4); cab.add(lower);
  const doorW = 2.3, doorH = 2.6, doorY = bot - 1.35 - 0.55 - doorH / 2;
  const doorTex = canvasTex(512, Math.round(512 * doorH / doorW), (g, w, h) => {
    brushed(g, w, h, '#8d909e');
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, 'rgba(255,255,255,.18)'); grd.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; rr(g, 14, 14, w - 28, h - 28, 10); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; rr(g, 18, 18, w - 36, h - 36, 8); g.stroke();
    // price labels on the coin entries
    for (const x of [w * 0.3, w * 0.7]) {
      g.fillStyle = '#16141c'; rr(g, x - 56, h * 0.035, 112, 46, 6); g.fill();
      g.fillStyle = '#ffc22e'; g.font = '800 26px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¥100', x, h * 0.035 + 24);
    }
    // the cash box door below
    g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, w * 0.2, h * 0.62, w * 0.6, h * 0.3, 8); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; rr(g, w * 0.2, h * 0.62, w * 0.6, h * 0.3, 8); g.stroke();
    g.fillStyle = '#16141c'; g.font = '700 20px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('1 COIN  1 PLAY', w / 2, h * 0.585);
    g.font = '600 13px system-ui,sans-serif'; g.fillStyle = 'rgba(22,20,28,.75)'; g.fillText('© 2026 CALMDUST', w / 2, h * 0.965);
    noise(g, w, h, 2500, 0.08);
  }, { once: true });
  const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.05), [alu, alu, alu, alu, mat({ map: doorTex, metalness: 0.85, roughness: 0.38 }), alu]);
  door.position.set(0, doorY, 1.47); cab.add(door);
  for (const s of [-1, 1]) {   // coin entries: a lit red insert with the slot, a reject button, a return cup
    const x = s * doorW * 0.2, y = doorY + doorH / 2 - 0.72;   // under the ¥100 plate
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.08), mat({ color: 0x24222c, metalness: 0.6, roughness: 0.4 })); body.position.set(x, y, 1.52); cab.add(body);
    const ins = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.42), glow(0xff3048)); ins.position.set(x, y + 0.04, 1.561); cab.add(ins);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.26), new THREE.MeshBasicMaterial({ color: 0x1a0306 })); slot.position.set(x, y + 0.05, 1.562); cab.add(slot);
    const rej = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 20), chrome); rej.rotation.x = Math.PI / 2; rej.position.set(x, y - 0.25, 1.57); cab.add(rej);
    const cup = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), mat({ color: 0x24222c, metalness: 0.6, roughness: 0.4 })); cup.position.set(x, y - 0.6, 1.53); cab.add(cup);
    const cupIn = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), new THREE.MeshBasicMaterial({ color: 0x050507 })); cupIn.position.set(x, y - 0.6, 1.582); cab.add(cupIn);
  }
  for (const y of [doorY + doorH / 2 - 0.62 * doorH - 0.42, doorY + doorH / 2 - 1.12]) {   // the cash door's lock, and one between the return cups
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24), chrome); lock.rotation.x = Math.PI / 2; lock.position.set(0, y, 1.5); cab.add(lock); }
  const kickTex = canvasTex(512, 64, (g, w, h) => { brushed(g, w, h, '#6d707c'); }, { once: true });
  const kick = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.3, 0.06), [alu, alu, alu, alu, mat({ map: kickTex, metalness: 0.9, roughness: 0.42 }), alu]); kick.position.set(0, FL + 0.17, C.kz + 0.06); cab.add(kick);
  for (const x of [-hw + 0.1, hw - 0.1]) for (const z of [-3.3, 1.3]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 20), blackPl); f.position.set(x, FL + 0.025, z); cab.add(f); }
  // a soft contact shadow under the cabinet
  const shTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { once: true });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(bw + 3.2, 7.6), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, FL + 0.01, -0.9); cab.add(shadow);
  if (!main) return;

  /* ---- the hall: a carpet with a cosmic pattern, dark walls ---- */
  const carpet = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#100c22'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 0.12);
    const cols = ['#ff4d8d', '#34d3ff', '#ffd23f', '#8a5cff', '#3ee6a0'];
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = rnd() * h, c = cols[i % 5], k = rnd();
      g.save(); g.globalAlpha = 0.55; g.translate(x, y); g.scale(0.8, 0.8); g.rotate(rnd() * 6.3); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = 'round';
      if (k < 0.3) { g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-7, -10, 0, 10, 7, 0); g.bezierCurveTo(10, -5, 14, -3, 16, 0); g.stroke(); }
      else if (k < 0.55) { g.beginPath(); g.arc(0, 0, 7, 0, 7); g.stroke(); }
      else if (k < 0.75) { g.beginPath(); for (let j = 0; j < 5; j++) { const a = j * 2.513; g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); g.lineTo(Math.cos(a + 1.256) * 3.4, Math.sin(a + 1.256) * 3.4); } g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(8, -8); g.lineTo(-8, 8); g.stroke(); }
      g.restore();
    }
  }, { repeat: 7, once: true });
  carpet.repeat.set(7 * 130 / 44, 7);   // the row runs far to either side
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 44), mat({ map: carpet, roughness: 0.95, envMapIntensity: 0.1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FL, -1); scene.add(floor);
  // lights: a cool key from the front left, warm marquee spill, the screen's glow
  scene.add(new THREE.HemisphereLight(0x8a80c8, 0x140c22, 0.9));
  const key = new THREE.DirectionalLight(0xfff2e6, 1.7); key.position.set(-6, 7, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7a8cff, 0.9); rim.position.set(8, 4, -6); scene.add(rim);
  // the lights of the cabinet in front of you: they walk along with the camera
  rig = new THREE.Group(); scene.add(rig);
  const sglow = new THREE.PointLight(0x7fd0ff, 10, 7, 2); sglow.position.set(0, -0.6, 2.2); rig.add(sglow);
  const mglow = new THREE.PointLight(0xffc4e0, 6, 5, 2); mglow.position.set(0, C.roof + 0.2, 1.8); rig.add(mglow);
  const pool = new THREE.SpotLight(0xffe6c8, 60, 30, 0.5, 0.7, 1.6); pool.position.set(0, 12, 6); pool.target.position.set(0, -4, 0.5); rig.add(pool, pool.target);
}
const Cab = {
  ok: false,
  init(canvas, opts) {
    THREE = window.THREE; if (!THREE) return false;
    cv = canvas; o = opts;
    try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return false; }
    R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07050f); scene.fog = new THREE.Fog(0x07050f, 30, 62);
    scene.environment = envMap();
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    build(true); built[o.id] = cab; liveId = o.id; this.ok = true; this.resize();
    this.arrive();
    LOGO.onload = () => this.redraw(); LOGO.src = (o.logo || 'logo.svg') + '?v=1';
    return true;
  },
  // art changed (language, a font or an image arrived): paint every printed part again
  redraw() { if (!this.ok) return; for (const a of arts) a.draw(); dirty = true; },
  resize() {
    if (!this.ok) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    // keep the drawing buffer within what the browser will give: past it (a big Mac screen at 2x is ~4500 px wide) the
    // buffer is silently clamped while three.js keeps the full-size viewport, so the picture is cut and shifted and the
    // screen no longer lines up with #scr (seams of old screen showing at the top, こあ 2026-12-11)
    const gl = R.getContext(), mx = Math.min(4096, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096, ...(gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096]));
    let pr = Math.min(2, window.devicePixelRatio || 1, mx / w, mx / h);
    R.setPixelRatio(pr); R.setSize(w, h, false);
    if (gl.drawingBufferWidth < cv.width || gl.drawingBufferHeight < cv.height) { pr *= Math.min(gl.drawingBufferWidth / cv.width, gl.drawingBufferHeight / cv.height) * 0.98; R.setPixelRatio(pr); R.setSize(w, h, false); }
    cam.aspect = w / h; cam.updateProjectionMatrix();
    if (mode === 'play' && !anim) { this.place(this.playPose()); }
    dirty = true;
  },
  // straight-on pose that puts the screen at the rectangle layoutFn wants ({cx, cy, h} in CSS px)
  playPose() {
    const w = cv.clientWidth, h = cv.clientHeight, L = layoutFn(w, h, dims);
    const fov = cam.fov * Math.PI / 180, d = dims.sh * h / (L.h * 2 * Math.tan(fov / 2));
    const Hv = 2 * d * Math.tan(fov / 2), Wv = Hv * w / h;
    const yc = (L.cy - h / 2) * Hv / h, xc = -(L.cx - w / 2) * Wv / w;
    return { p: new THREE.Vector3(xc, yc, d), q: new THREE.Quaternion() };
  },
  // the slow sway runs on the wall clock, so the page opened by a step picks it up exactly where the last one left it
  showPose() {
    const a = 0.42 + Math.sin(Date.now() * 0.00018) * 0.16, dist = 24, w = cv.clientWidth, h = cv.clientHeight;
    const portrait = h > w * 1.1, k = portrait ? Math.min(1.75, 0.95 * h / w) : 1;
    const p = new THREE.Vector3(camX + Math.sin(a) * dist * k, 1.6, Math.cos(a) * dist * k);
    const m = new THREE.Matrix4().lookAt(p, new THREE.Vector3(camX, -1.7, 0), new THREE.Vector3(0, 1, 0));
    return { p, q: new THREE.Quaternion().setFromRotationMatrix(m) };
  },
  place(pose) { cam.position.copy(pose.p); cam.quaternion.copy(pose.q); cam.updateMatrixWorld(); },
  view(m, lay, instant) {
    if (!this.ok) { mode = m; return; }
    if (lay) layoutFn = lay;
    if (instant) { mode = m; anim = null; this.place(m === 'play' ? this.playPose() : this.showPose()); dirty = true; return; }   // the page opening: no swing in from nowhere
    const from = { p: cam.position.clone(), q: cam.quaternion.clone() };
    mode = m; anim = { from, t0: performance.now(), dur: m === 'play' ? 900 : 1100 };
    dirty = true;
  },
  mode() { return mode; },
  busy() { return !!anim || !!slide; },
  // the row: [{ k, id, art }] — the cabinet of game id at position k (…, -1 left, 0 the one played, +1 right, …). art is
  // like Cab.init's (its aspect, printed parts, and screenCanvas: a still of its title screen). A game's cabinet is built
  // once; where it stands twice the copies share its meshes and textures. Beyond ±2 they wait out of sight and are shown
  // only while walking along the row.
  row(list) {
    if (!this.ok) return;
    for (const c of placed) scene.remove(c);
    placed = [];
    for (const { k, id, art } of list) {
      if (!built[id]) {
        const keep = [o, cab, scrMesh, scrTex, dims];
        o = art; build(false); built[id] = cab;
        [o, cab, scrMesh, scrTex, dims] = keep;
      }
      const c = built[id].parent ? built[id].clone() : built[id];
      c.position.x = k * SP; c.userData.k = k; c.visible = Math.abs(k) <= 2; scene.add(c); placed.push(c);
    }
    dirty = true;
  },
  // the game played now: its tube shows canvas (the live screen); the one before goes back to its still
  setLive(id, canvas) {
    if (!this.ok || !built[id]) return;
    const old = built[liveId];
    if (old && liveId !== id) { const u = old.userData; if (!u.still) u.still = stillTex(u.art.screenCanvas); u.still.needsUpdate = true; u.scr.material.map = u.still; u.scr.material.needsUpdate = true; }
    const u = built[id].userData;
    if (!u.live || u.live.image !== canvas) { if (u.live) u.live.dispose(); u.live = stillTex(canvas); }
    u.scr.material.map = u.live; u.scr.material.needsUpdate = true;
    liveId = id; scrTex = u.live; scrMesh = u.scr; dims = u.dims; dirty = true;
  },
  // a still was redrawn (a game's title arrived, the language changed)
  touch() { for (const id in built) { const u = built[id].userData; if (id !== liveId && u.still) u.still.needsUpdate = true; } dirty = true; },
  // dir +1: walk on to the next cabinet on the right, -1: back to the one on the left. done() runs on arrival; the walk
  // then holds there (busy) until Cab.settle()
  slideOut(dir, done) {
    if (!this.ok || mode !== 'show') { done(); return; }
    for (const c of placed) c.visible = true;
    slide = { t0: performance.now(), dir, done };
  },
  // after the row was laid out around the cabinet walked to: the camera is back at 0 in front of it — the same view
  settle() { if (!this.ok) return; slide = null; camX = 0; rig.position.x = 0; for (const c of placed) c.visible = Math.abs(c.userData.k) <= 2; dirty = true; },
  // the page opens: the hall comes up out of the dark once the first frames (shaders, textures) are drawn
  arrive() { fadeIn = 3; cv.style.transition = 'none'; cv.style.opacity = '0'; },
  // a quick dip to the dark and back (switching to a game that is not next to this one)
  dip(mid) { cv.style.transition = 'opacity 140ms ease-in'; cv.style.opacity = '0'; setTimeout(() => Promise.resolve(mid()).then(() => { fadeIn = 2; }), 150); },
  // called every animation frame; returns true when it drew
  frame(now) {
    if (!this.ok) return false;
    if (fadeIn && --fadeIn === 0) { cv.style.transition = `opacity ${ARRIVE_MS}ms ease-out`; cv.style.opacity = '1'; }   // after the first frames (shaders, textures)
    if (slide && slide.t0 != null) {
      const k = Math.min(1, (now - slide.t0) / SLIDE_MS);
      camX = slide.dir * SP * ease(k); rig.position.x = camX;
      this.place(this.showPose()); this.thaw(); scrTex.needsUpdate = true; R.render(scene, cam);
      if (k >= 1) { const f = slide.done; slide.done = null; if (f) f(); }   // holds (busy) until the game is switched in and Cab.settle()
      return true;
    }
    if (anim) {
      const k = Math.min(1, (now - anim.t0) / anim.dur), e = ease(k);
      const to = mode === 'play' ? this.playPose() : this.showPose();
      cam.position.lerpVectors(anim.from.p, to.p, e); cam.quaternion.slerpQuaternions(anim.from.q, to.q, e); cam.updateMatrixWorld();
      if (k >= 1) { anim = null; if (mode === 'play') { this.place(this.playPose()); dirty = true; } }
      else this.thaw();
      scrTex.needsUpdate = true; R.render(scene, cam); return true;
    }
    if (mode === 'show') {
      this.thaw();
      if (now - lastT < 33) return false; lastT = now;
      this.place(this.showPose()); scrTex.needsUpdate = true; R.render(scene, cam); return true;
    }
    // the frozen frame lies under #scr: draw its tube black, so an edge of it peeking past #scr never shows an old picture
    if (dirty) { dirty = false; const mt = scrMesh.material; mt.color.setRGB(0, 0, 0); R.render(scene, cam); this.freeze(); mt.color.setRGB(1, 1, 1); return true; }
    return false;
  },
  // the screen's rectangle in CSS px (valid in 'play' once the move has ended)
  screenRect() {
    if (!this.ok) return null;
    const w = cv.clientWidth, h = cv.clientHeight;
    const pr = (x, y) => { const v = new THREE.Vector3(x, y, 0.01).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    const a = pr(-dims.sw / 2, dims.sh / 2), b = pr(dims.sw / 2, -dims.sh / 2);
    return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
  },
  // where the control panel sits on screen (to line the touch controls up with it)
  panelY() { if (!this.ok) return null; const v = new THREE.Vector3(0, -dims.bh / 2 - 0.4, 1.2).project(cam); return (1 - v.y) / 2 * cv.clientHeight; },
  invalidate() { dirty = true; },
  // tooling (screenshots): look from p at t
  lookFrom(p, t) { mode = 'debug'; anim = null; cam.position.set(...p); cam.lookAt(...t); cam.updateMatrixWorld(); this.thaw(); R.render(scene, cam); },
  // in play the scene stands still: copy the frame into a plain 2D canvas and put the WebGL canvas away, so the page
  // composites a flat picture (no GPU work at all while playing; also sidesteps compositing glitches of an idle GL layer)
  freeze() {
    if (!still) { still = document.createElement('canvas'); still.className = 'cab-still'; still.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; cv.parentNode.insertBefore(still, cv.nextSibling); sg = still.getContext('2d'); }
    if (still.width !== cv.width || still.height !== cv.height) { still.width = cv.width; still.height = cv.height; }
    sg.drawImage(cv, 0, 0); still.hidden = false; cv.style.visibility = 'hidden';
  },
  thaw() { if (still && !still.hidden) { still.hidden = true; cv.style.visibility = ''; } },
};
window.Cab = Cab;
})();
