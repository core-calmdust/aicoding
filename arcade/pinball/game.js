/* =====================================================================
   Pinball — the page: renderer (HDR target, bloom, tone mapping), the room and its lighting, the camera, the input,
   the physics loop, the display (DMD) and the flow between the rules and the machine.
   Shared by every table: the table is chosen by ?t=<name> (default: observatory) from PinTables / PinArt / PinRules.
   ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE, D2R = Math.PI / 180;
  const qs = new URLSearchParams(location.search);
  const TABLE = qs.get('t') || 'observatory';
  const coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 900;
  const LITE = qs.has('lite') ? qs.get('lite') !== '0' : (coarse && small);
  const $ = id => document.getElementById(id);
  const clampN = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------------- words ---------------- */
  const UI = (window.PinI18n && window.PinI18n.ui) || {};
  document.documentElement.lang = (window.PinI18n && window.PinI18n.lang) || 'ja';
  document.querySelectorAll('[data-t]').forEach(el => { const v = UI[el.dataset.t]; if (v != null) el.textContent = v; });
  if (UI.sub) document.title = 'Clockwork Observatory — ' + UI.sub;
  $('plHint').textContent = UI.plunge || '';

  /* ---------------- the table, its art, the machine ---------------- */
  const tdef = window.PinTables[TABLE], theme = window.PinArt[TABLE](THREE);
  const T = tdef.build();
  const world = window.PinPhys.World(T, (Math.random() * 1e9) | 0);
  const Model = window.PinModel(THREE, LITE);

  /* ---------------- renderer ---------------- */
  const cvs = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: false, powerPreference: 'high-performance', alpha: false });
  const DPR = Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 2);
  // dynamic resolution: start a step below the device's ratio, step down while frames run slow, try a step up after a long
  // smooth stretch (and stop trying once that failed)
  const RES = { max: DPR, min: Math.min(DPR, LITE ? .9 : 1), cur: Math.min(DPR, LITE ? 1.25 : 1.5), slow: 0, good: 0, upFails: 0, lastUp: -99 };
  renderer.setPixelRatio(RES.cur);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0a0f);
  scene.fog = new THREE.Fog(0x0b0a0f, 3.5, 9);

  /* the environment for reflections: a dim room with a few soft boxes (a warm key over the cabinet, a cool fill, a rim) */
  (function env() {
    const es = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0x1a1612, side: THREE.BackSide })); es.add(room);
    const panel = (w, h, col, k, pos, look) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(...look); es.add(m); };
    panel(4, 1.6, 0xfff0dc, 6, [0, 4, 1], [0, 0, 0]);
    panel(2.4, 2.4, 0xcfe0ff, 1.6, [-4, 1.6, -1], [0, 0, 0]);
    panel(2.4, 1.2, 0xffd6a0, 2.4, [4, 1.2, -1.5], [0, 0, 0]);
    panel(6, .4, 0xffffff, 3, [0, 2.4, -4], [0, 0, 0]);
    panel(8, 3, 0x3a2a1c, 1, [0, -2, 0], [0, 0, 0]);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .02).texture; pm.dispose();
    scene.environmentIntensity = .85;
  })();

  /* the machine */
  const mc = Model.build(T, theme.theme, theme.art, {});
  scene.add(mc.G);
  const slope = T.slope * D2R, AX = new THREE.Vector3(1, 0, 0);
  const wp = (x, y, z) => mc.P(x, y, z || 0).applyAxisAngle(AX, slope);   // table mm → world

  /* the room: a walnut desk under the cabinet, a far wall in shadow */
  const deskY = wp(0, -100, -120).y;
  {
    const dt = Model.woodTex(1024, 512, '#3b2414', '18,8,2', 5); dt.repeat.set(3, 2);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ map: dt, roughness: .55, metalness: 0 }));
    desk.rotation.x = -Math.PI / 2; desk.position.set(.25, deskY, -.4); scene.add(desk);
    // the cabinet's shadow on the desk: a soft dark pool (a shadow map over the whole desk would cost every pixel of it)
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d'), gr = sg.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    const mid = wp(T.W / 2, T.H / 2 - 40, 0); pool.rotation.x = -Math.PI / 2; pool.position.set(mid.x + .03, deskY + .002, mid.z + .05); pool.scale.set((T.W + 260) * .001, (T.H + 420) * .001 * Math.cos(T.slope * D2R), 1); scene.add(pool);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshStandardMaterial({ color: 0x17120e, roughness: .9 }));
    wall.position.set(.25, deskY + 2.2, -3.2); scene.add(wall);
  }

  /* lights: a warm key from above the player's head (shadows), a cool fill, the cabinet's own GI (warm points along the sides) */
  const hemi = new THREE.HemisphereLight(0xfff2e0, 0x2a2018, .55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1de, 1.9);
  key.position.copy(wp(240, -500, 1400)); key.target.position.copy(wp(240, 520, 0)); scene.add(key); scene.add(key.target);
  if (!LITE) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const c = key.shadow.camera; c.left = -.75; c.right = .75; c.top = .75; c.bottom = -.75; c.near = .2; c.far = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = 3; }
  // the cabinet's warm GI: a soft directional fill from the apron end and a cool one from the top (no point lights: those cost
  // every pixel of every lit surface)
  const fillW = new THREE.DirectionalLight(0xffc88a, .5); fillW.position.copy(wp(240, -300, 160)); fillW.target.position.copy(wp(240, 400, 0)); scene.add(fillW, fillW.target);
  const fillC = new THREE.DirectionalLight(0xbcd2ff, .25); fillC.position.copy(wp(240, 1500, 300)); fillC.target.position.copy(wp(240, 600, 0)); scene.add(fillC, fillC.target);
  // shadows: only the parts that never move cast, so the shadow map is drawn once (and again when a drop target moves)
  const moving = new Set();
  mc.flippers.forEach(o => o.grp.traverse(m => moving.add(m)));
  (mc.drops || []).forEach(o => o.grp.traverse(m => moving.add(m)));
  [mc.movers, mc.lifts].forEach(L => (L || []).forEach(o => o.grp.traverse(m => moving.add(m)))); (mc.diverters || []).forEach(o => o.flap.parent.traverse(m => moving.add(m)));
  if (mc.toys && mc.toys.dome) { mc.toys.dome.traverse(m => moving.add(m)); mc.toys.orr.traverse(m => moving.add(m)); }
  mc.pf.traverse(o => { if (!o.isMesh || LITE || moving.has(o)) return; if (o.material && (o.material.transparent || o.material.isMeshBasicMaterial)) return; if (o.isInstancedMesh) return; o.castShadow = true; });
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  mc.pf.children.forEach(o => { if (o.isMesh && o.material === mc.pfMat) { o.receiveShadow = !LITE; o.castShadow = false; } });

  /* ---------------- post: an HDR target (MSAA), bloom (bright pass → blurred mip chain), composite with tone mapping ---------------- */
  const post = (function () {
    const isGL2 = renderer.capabilities.isWebGL2;
    const opts = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: true };
    const rt = new THREE.WebGLRenderTarget(4, 4, Object.assign({ samples: isGL2 ? (qs.has('msaa') ? +qs.get('msaa') : LITE ? 2 : 4) : 0 }, opts));
    const N = 4, mipsA = [], mipsB = [];
    for (let i = 0; i < N; i++) { mipsA.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })); mipsB.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })); }
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs2 = new THREE.Scene(); qs2.add(quad);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, th: { value: 1.15 }, knee: { value: .6 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform float th, knee; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float s = clamp(l - th + knee, 0., 2. * knee); s = s * s / (4. * knee + 1e-4); float k = max(s, l - th) / max(l, 1e-4); gl_FragColor = vec4(min(c * k, vec3(40.)), 1.); }' });
    const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227027; c += texture2D(t, vUv + dir * 1.3846).rgb * .316216; c += texture2D(t, vUv - dir * 1.3846).rgb * .316216; c += texture2D(t, vUv + dir * 3.2308).rgb * .070270; c += texture2D(t, vUv - dir * 3.2308).rgb * .070270; gl_FragColor = vec4(c, 1.); }' });
    const up = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, lo: { value: null }, k: { value: .7 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t, lo; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb + texture2D(lo, vUv).rgb * k, 1.); }' });
    const comp = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null }, k: { value: .42 }, vig: { value: .32 }, flash: { value: new THREE.Vector3() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t, b; uniform float k, vig; uniform vec3 flash; varying vec2 vUv;\nvoid main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k + flash; vec2 q = vUv - .5; c *= 1. - vig * dot(q, q) * 2.2; gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    comp.toneMapped = true;
    function size(w, h) {
      const pr = renderer.getPixelRatio(); rt.setSize(Math.round(w * pr), Math.round(h * pr));
      let mw = Math.round(w * pr / 4), mh = Math.round(h * pr / 4);   // (the glow starts at a quarter of the screen: soft anyway, a quarter of the cost)
      for (let i = 0; i < N; i++) { mipsA[i].setSize(Math.max(1, mw), Math.max(1, mh)); mipsB[i].setSize(Math.max(1, mw), Math.max(1, mh)); mw = Math.round(mw / 2); mh = Math.round(mh / 2); }
    }
    function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs2, quadCam); }
    function render(sc, cam, flash) {
      renderer.setRenderTarget(rt); renderer.render(sc, cam);
      if (qs.get('bloom') === '0') { comp.uniforms.t.value = rt.texture; comp.uniforms.b.value = mipsA[N - 1].texture; comp.uniforms.flash.value.set(0, 0, 0); pass(comp, null); return; }
      bright.uniforms.t.value = rt.texture; pass(bright, mipsA[0]);
      for (let i = 0; i < N; i++) {
        if (i > 0) { blur.uniforms.t.value = mipsA[i - 1].texture; blur.uniforms.dir.value.set(0, 0); pass(blur, mipsA[i]); }
        const w = mipsA[i].width, h = mipsA[i].height;
        blur.uniforms.t.value = mipsA[i].texture; blur.uniforms.dir.value.set(1 / w, 0); pass(blur, mipsB[i]);
        blur.uniforms.t.value = mipsB[i].texture; blur.uniforms.dir.value.set(0, 1 / h); pass(blur, mipsA[i]);
      }
      for (let i = N - 1; i > 0; i--) { up.uniforms.t.value = mipsA[i - 1].texture; up.uniforms.lo.value = mipsA[i].texture; pass(up, mipsB[i - 1]); const tmp = mipsA[i - 1]; mipsA[i - 1] = mipsB[i - 1]; mipsB[i - 1] = tmp; }
      comp.uniforms.t.value = rt.texture; comp.uniforms.b.value = mipsA[0].texture; comp.uniforms.flash.value.copy(flash || new THREE.Vector3());
      pass(comp, null);
    }
    return { size, render, comp };
  })();

  /* ---------------- camera ---------------- */
  const cam = new THREE.PerspectiveCamera(40, 1, .02, 30);
  const camS = { pos: new THREE.Vector3(), look: new THREE.Vector3(), vp: new THREE.Vector3(), vl: new THREE.Vector3(), init: false };
  const view = { mode: 'attract', blend: 0, fy: 300, fx: T.meta.CX || T.W / 2, shake: 0, orbit: 0 };
  function spring(x, v, to, w, dt) { // critically damped
    const f = 1 + 2 * dt * w, oo = w * w, hoo = dt * oo, hhoo = dt * hoo, det = 1 / (f + hhoo);
    const nx = (f * x + dt * v + hhoo * to) * det, nv = (v + hoo * (to - x)) * det; return [nx, nv];
  }
  function springV(p, v, to, w, dt) { ['x', 'y', 'z'].forEach(k => { const r = spring(p[k], v[k], to[k], w, dt); p[k] = r[0]; v[k] = r[1]; }); }
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function playCam(out, look) {
    // follow the ball of interest. The framing is solved on the table's centre line: the screen's bottom edge rests a set
    // distance below the ball (never below the apron), its top edge never far past the arch; the width fits the table.
    const asp = cam.aspect, vf = cam.fov * D2R, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    const portrait = asp < 1, CXm = T.meta.CX || 238;
    const pitch = (portrait ? 63 : 52) * D2R;          // the line of sight's angle to the playfield
    const wantW = portrait ? 600 : 700;                // mm across the screen at the look point
    let Dm = (wantW / 2) / Math.tan(hf / 2);
    Dm = Math.min(Dm, portrait ? 1250 : 1080);
    const hgt = Dm * Math.sin(pitch), back = Dm * Math.cos(pitch);
    const lo = Math.min(89 * D2R, pitch + vf / 2), hi = Math.max(1 * D2R, pitch - vf / 2);
    const fromBottom = yb => yb + back - hgt / Math.tan(lo), fromTop = yt => yt + back - hgt / Math.tan(hi);
    const below = portrait ? 430 : 360;
    let ly = fromBottom(view.fy - below);
    const minL = fromBottom(portrait ? 12 : 0), maxL = fromTop(T.H + (portrait ? 120 : 70));
    ly = minL > maxL ? (minL + maxL) / 2 : clampN(ly, minL, maxL);
    const lx = CXm + (view.fx - CXm) * (portrait ? .1 : .25);
    look.copy(wp(lx, ly, 0));
    out.copy(wp(lx, ly - back, hgt));
  }
  function attractCam(out, look, t) {
    const asp = cam.aspect, a = Math.sin(t * .11) * (asp < 1 ? .35 : .55), r = asp < 1 ? 1.25 + .6 / asp : 1.85, c = wp(T.W / 2, T.H * (asp < 1 ? .52 : .45), 0);
    look.copy(c).add(tmpA.set(0, .05, 0));
    out.set(c.x + Math.sin(a) * r, c.y + (asp < 1 ? .55 + .35 / asp : .95) + Math.sin(t * .07) * .1, c.z + Math.cos(a) * r);
  }
  function updateCam(dt, now) {
    // the focus: in play, the lowest active ball (weighted to the one coming down)
    let best = null, by = 1e9;
    world.balls.forEach(b => { if (b.mode === 'gone' || b.mode === 'held') return; const y = b.mode === 'rail' ? b.y + 40 : b.y; const score = y - Math.min(0, b.vy) * .08; if (score < by) { by = score; best = b; } });
    if (best) { view.fy += (by - view.fy) * Math.min(1, dt * 12); view.fx += (best.x - view.fx) * Math.min(1, dt * 6); }
    else { view.fy += (220 - view.fy) * Math.min(1, dt * 1.5); }
    const tp = tmpA, tl = tmpB;
    if (view.fixed) { tp.copy(wp(...view.fixed.p)); tl.copy(wp(...view.fixed.l)); }   // (a set view for checks: table mm)
    else if (view.mode === 'attract') attractCam(tp, tl, now);
    else playCam(tp, tl);
    if (!camS.init) { camS.pos.copy(tp); camS.look.copy(tl); camS.init = true; }
    const w = view.mode === 'attract' ? 2 : view.fly > 0 ? 3 : 9.5;
    view.fly = Math.max(0, (view.fly || 0) - dt);
    springV(camS.pos, camS.vp, tp, w, dt); springV(camS.look, camS.vl, tl, w * 1.1, dt);
    cam.position.copy(camS.pos); cam.lookAt(camS.look);
    // nudge / tilt shake
    const N = world.nudge; if (N) { cam.position.x += N.x * .001; cam.position.z -= N.y * .001; }
    if (!isFinite(cam.position.x + cam.position.y + cam.position.z)) { camS.init = false; camS.vp.set(0, 0, 0); camS.vl.set(0, 0, 0); }
    if (view.shake > 0) { view.shake = Math.max(0, view.shake - dt * 3); cam.position.x += (Math.random() - .5) * view.shake * .004; cam.position.y += (Math.random() - .5) * view.shake * .004; }
  }

  /* ---------------- the display (DMD): rules draw a 128×32 frame; it is shown as amber dots on the backbox and in the HUD ---------------- */
  const DW = 128, DH = 32;
  const dmdLo = document.createElement('canvas'); dmdLo.width = DW; dmdLo.height = DH; const dl = dmdLo.getContext('2d');
  const dmdC = mc.dmd.canvas, dg = dmdC.getContext('2d'), DS = dmdC.width / DW;
  const dotMask = (() => { const c = document.createElement('canvas'); c.width = dmdC.width; c.height = dmdC.height; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { g.beginPath(); g.arc((x + .5) * DS, (y + .5) * DS, DS * .42, 0, Math.PI * 2); g.fill(); } return c; })();
  const hudDmd = $('dmd'), hg = hudDmd.getContext('2d'); hudDmd.width = dmdC.width; hudDmd.height = dmdC.height;
  let dmdT = 0;
  function drawDMD(now) {
    dl.fillStyle = '#000'; dl.fillRect(0, 0, DW, DH);
    rules.dmd(dl, DW, DH, now);
    dg.fillStyle = '#0a0503'; dg.fillRect(0, 0, dmdC.width, dmdC.height);
    dg.imageSmoothingEnabled = false; dg.drawImage(dmdLo, 0, 0, dmdC.width, dmdC.height);
    // amber tint: multiply the grey frame by the plasma colour, keep a faint glow for unlit dots
    dg.globalCompositeOperation = 'multiply'; dg.fillStyle = '#ff8a2a'; dg.fillRect(0, 0, dmdC.width, dmdC.height); dg.globalCompositeOperation = 'source-over';
    dg.drawImage(dotMask, 0, 0);
    dg.globalCompositeOperation = 'lighter'; dg.fillStyle = 'rgba(40,14,4,.5)'; dg.fillRect(0, 0, dmdC.width, dmdC.height); dg.globalCompositeOperation = 'source-over';
    mc.dmd.tex.needsUpdate = true;
    hg.clearRect(0, 0, hudDmd.width, hudDmd.height); hg.drawImage(dmdC, 0, 0);
  }

  /* ---------------- rules (the table's own, or a plain fallback) ---------------- */
  const api = {
    world, T, theme, view,
    lampIds: T.lamps.map(l => l.id),
    shake(k) { view.shake = Math.max(view.shake, k); },
    flash(r, g, b) { flashV.set(r, g, b); },
    toys: mc.toys,
    sound: (n, o) => audio && audio.play(n, o),
    music: (k) => audio && audio.music(k),
  };
  const flashV = new THREE.Vector3();
  const rules = (window.PinRules && window.PinRules[TABLE]) ? window.PinRules[TABLE](api) : plainRules(api);
  function plainRules(A) {
    let score = 0, ball = 0, state = 'over';
    return {
      start() { score = 0; ball = 1; state = 'play'; A.world.trough = T.troughN; A.world.serve(); },
      event(e) { if (e.type === 'sw') score += { bumper: 100, sling: 10, target: 500, drop: 750, spinner: 50, scoop: 2000 }[e.dev] || 10; if (e.type === 'railOut') score += 5000; if (e.type === 'drain' && A.world.ballsIn() === 0) { if (ball < 3) { ball++; A.world.serve(); } else state = 'over'; } },
      tick() {}, lamp(i, l) { return state === 'play' ? null : [l.color[0], l.color[1], l.color[2], .5 + .5 * Math.sin(performance.now() / 300 + i)]; },
      dmd(g, w, h) { g.fillStyle = '#fff'; g.font = 'bold 18px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(score.toLocaleString(), w / 2, h / 2 - 2); g.font = '8px monospace'; g.fillText('BALL ' + ball, w / 2, h - 4); },
      get over() { return state === 'over'; }, get score() { return score; }, get ball() { return ball; },
    };
  }
  let audio = window.PinAudio ? window.PinAudio(api) : null; api.audio = audio;

  /* ---------------- input ---------------- */
  const held = { left: new Set(), right: new Set(), plunger: new Set() };
  let plungeK = 0;
  function setFlip(side, src, on) { const s = held[side]; const was = s.size > 0; on ? s.add(src) : s.delete(src); const now = s.size > 0; if (was !== now) { world.flip(side, now); if (audio) audio.flip(side, now); } }
  function ballAtPlunger() { const P = T.plunger; return world.balls.some(b => b.mode === 'pf' && Math.abs(b.x - P.x) < 20 && b.y < P.y + 60 && Math.hypot(b.vx, b.vy) < 120); }
  const KEYS = { ShiftLeft: 'left', KeyZ: 'left', ArrowLeft: 'left', ShiftRight: 'right', Slash: 'right', ArrowRight: 'right', Enter: 'plunger', ArrowDown: 'plunger' };
  addEventListener('keydown', e => {
    if (e.repeat) { if (KEYS[e.code]) e.preventDefault(); return; }
    if (!started) { if (e.code === 'Enter' || e.code === 'Space') { startGame(); e.preventDefault(); } return; }
    const k = KEYS[e.code];
    if (k === 'left' || k === 'right') { setFlip(k, e.code, true); e.preventDefault(); }
    else if (k === 'plunger') { held.plunger.add(e.code); e.preventDefault(); }
    else if (e.code === 'Space') { nudge(0, 1); e.preventDefault(); }
    else if (e.code === 'KeyQ') nudge(-1, .3); else if (e.code === 'KeyE') nudge(1, .3);
    else if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k === 'left' || k === 'right') setFlip(k, e.code, false); else if (k === 'plunger') { held.plunger.delete(e.code); if (!held.plunger.size) release(); } });
  addEventListener('blur', () => { ['left', 'right'].forEach(s => { held[s].forEach(src => setFlip(s, src, false)); }); if (held.plunger.size) { held.plunger.clear(); release(); } });
  function release() { if (plungeK > .04) world.plungerRelease(); else world.plungerPull(0); plungeK = 0; }
  function nudge(dx, dy) { if (!started || paused) return; world.doNudge(dx * 260, dy * 320); view.shake = Math.max(view.shake, .6); if (audio) audio.play('nudge'); rules.nudged && rules.nudged(); }
  // touch: the left half flips left, the right half flips right; with a ball resting on the plunger, the right half pulls it
  const touchSide = new Map();
  const zone = $('touch');
  zone.addEventListener('pointerdown', e => {
    if (!started || paused) return; e.preventDefault(); zone.setPointerCapture && zone.setPointerCapture(e.pointerId);
    const right = e.clientX > innerWidth / 2;
    if (right && ballAtPlunger() && !held.right.size) { touchSide.set(e.pointerId, 'plunger'); held.plunger.add('t' + e.pointerId); return; }
    const s = right ? 'right' : 'left'; touchSide.set(e.pointerId, s); setFlip(s, 'p' + e.pointerId, true);
  });
  const up = e => { const s = touchSide.get(e.pointerId); if (!s) return; touchSide.delete(e.pointerId); if (s === 'plunger') { held.plunger.delete('t' + e.pointerId); if (!held.plunger.size) release(); } else setFlip(s, 'p' + e.pointerId, false); };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
  // a two-finger swipe up nudges (touch)
  zone.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------------- flow ---------------- */
  let started = false, paused = false, nPlayers = 1;
  function startGame() {
    if (started) return; started = true; $('title').hidden = true; $('hud').hidden = false; zone.hidden = false;
    if (audio) audio.unlock();
    view.mode = 'play'; view.fly = 1.4;
    rules.start(nPlayers);
  }
  function togglePause() { if (!started) return; paused = !paused; $('pause').hidden = !paused; if (audio) audio.pause(paused); }
  $('bStart').onclick = startGame;
  $('bResume').onclick = togglePause;
  $('bPause').onclick = togglePause;
  $('bQuit').onclick = () => { location.reload(); };
  function gameOver() { started = false; view.mode = 'attract'; $('hud').hidden = true; zone.hidden = true; $('title').hidden = false; $('lastScore').textContent = rules.score ? (UI.last ? UI.last + '  ' : '') + rules.score.toLocaleString() : ''; $('plHint').hidden = true; }

  /* ---------------- the loop ---------------- */
  function adaptRes(f, now) {
    if (document.hidden) return;
    if (f < 50) { RES.slow++; RES.good = 0; } else if (f >= 57) { RES.good++; RES.slow = 0; } else { RES.slow = 0; RES.good = 0; }
    let to = RES.cur;
    if (RES.slow >= 2 && RES.cur > RES.min) { to = Math.max(RES.min, RES.cur - .25); if (now - RES.lastUp < 6) RES.upFails++; RES.slow = 0; }
    else if (RES.good >= 5 && RES.cur < RES.max && RES.upFails < 2) { to = Math.min(RES.max, RES.cur + .25); RES.lastUp = now; RES.good = 0; }
    if (to !== RES.cur) { RES.cur = to; renderer.setPixelRatio(to); resize(); }
  }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1 ? 52 : 40; cam.updateProjectionMatrix(); post.size(w, h); }
  addEventListener('resize', resize); resize();
  let last = performance.now(), fps = 60, frames = 0, fpsT = 0;
  const CAP = qs.has('hz') ? +qs.get('hz') : 60;
  // the pace: the table's physics runs a little slower than real time (a floatier, readable ball; every path stays the same)
  const PACE = qs.has('pace') ? +qs.get('pace') : (T.meta.pace || 1);
  // out of focus (another window, another tab, minimised): the loop stops outright (no physics, no drawing) and the sound is
  // suspended; a game in play is paused with the overlay up, so it comes back only when the player says so
  let asleep = document.hidden, looping = false;
  function sleep() {
    if (asleep) return; asleep = true;
    if (started && !paused) togglePause();
    else if (audio) audio.pause(true);
  }
  function wake() {
    if (!asleep || document.hidden) return; asleep = false;
    if (audio && !paused) audio.pause(false);
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  }
  addEventListener('blur', sleep);
  addEventListener('focus', wake);
  addEventListener('pageshow', wake);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (document.hasFocus()) wake(); });
  function frame(nowMs) {
    if (asleep) { looping = false; return; }
    requestAnimationFrame(frame);
    if (nowMs - last < 1000 / CAP - 2) return;
    const now = nowMs / 1000, rawDt = (nowMs - last) / 1000; let dt = Math.min(.05, rawDt); last = nowMs;
    frames++; fpsT += rawDt; if (fpsT > 1) { fps = frames / fpsT; frames = 0; fpsT = 0; adaptRes(fps, now); if (qs.has('fps')) $('fps').textContent = fps.toFixed(0) + ' ×' + RES.cur.toFixed(2); }
    const P0 = performance.now(); let P1 = P0, P2 = P0, P3 = P0;
    if (!paused) {
      // the plunger: held → pull over ~0.9 s (eased)
      if (held.plunger.size && started) { plungeK = Math.min(1, plungeK + dt / .9); world.plungerPull(Math.pow(plungeK, .85)); }
      const evs = world.step(dt * PACE); P1 = performance.now();
      for (const e of evs) { rules.event(e); if (audio) audio.event(e); if (e.type === 'sw' && e.dev === 'bumper') { const o = mc.bumpers.find(q => q.b.id === e.id); if (o) o.flash = 1; } if (e.type === 'sw' && e.dev === 'target') { const o = mc.targets.find(q => q.t.id === e.id); if (o) o.hit = 1; } }
      rules.tick(dt, now); if (audio) audio.tick();
      if (started && rules.over) gameOver();
    }
    P2 = performance.now();
    mc.update(world, paused ? 0 : dt, now);
    mc.setLamps((i, l) => rules.lamp(i, l, now));
    flashV.multiplyScalar(Math.max(0, 1 - dt * 6));
    const P4 = performance.now();
    if (now - dmdT > 1 / 30) { dmdT = now; drawDMD(now); }
    P3 = performance.now();
    if (started) { const show = coarse && ballAtPlunger() && !held.plunger.size && !rules.core.multiball; if ($('plHint').hidden === show) $('plHint').hidden = !show; }
    updateCam(dt, now);
    const P5 = performance.now();
    post.render(scene, cam, flashV);
    const P6 = performance.now(), pr = PROF; pr.n++; pr.phys += P1 - P0; pr.rules += P2 - P1; pr.model += P4 - P2; pr.dmd += P3 - P4; pr.render += P6 - P5;
  }
  const PROF = { n: 0, phys: 0, rules: 0, model: 0, dmd: 0, render: 0 };
  // the attract mode: the display and the lamps run their show while the title is up
  $('title').hidden = false; $('hud').hidden = true; zone.hidden = true;
  looping = true; requestAnimationFrame(frame);
  window.PIN = { PROF, RES, world, T, mc, cam, view, rules, renderer, scene, start: startGame, LITE, camS, playCam };
})();
