/* BITBOX cabinet in 3D (three.js r187, window.THREE). Two bodies: YOKO (4:3 screen) and TATE (3:4 screen).
   Views: 'show' — a slow three-quarter look at the whole cabinet (attract mode; the game is shown on the screen as a
   texture, the scene re-rendered at 30 fps); 'play' — straight in front, so the screen is an exact rectangle that the
   page covers with the crisp game canvas (claude/bitbox-spec.md §3). In 'play' nothing moves, so the scene is drawn once
   and again only when the window changes size: the cabinet costs nothing while you play.
   Cab.init(canvas, { aspect, marquee(g,w,h), bezel(g,w,h,'L'|'R'), panel(g,w,h), screenCanvas })
   Cab.view('show'|'play', layoutFn)  Cab.frame(now)  Cab.screenRect()  Cab.resize() */
(function () {
'use strict';
let THREE, R, scene, cam, cv, o, cab, scrMesh, scrTex, dims;
let still = null, sg = null;
let mode = 'show', anim = null, dirty = true, lastT = 0, rect = null, layoutFn = null, showT = 0;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

function canvasTex(w, h, draw, nearest) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; }
  return t;
}
// the slim build has no Lambert: a rough, non-metal standard material looks the same and costs little here
const mat = (p) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.72, metalness: 0 }, p));
function build() {
  const yoko = o.aspect !== 'tate';
  const sw = yoko ? 4 : 3, sh = yoko ? 3 : 4;                       // screen size
  const bw = sw + (yoko ? 2.3 : 2.1), bh = sh + 1.1;           // side art panels ~1.1 wide: what a wide window shows beside the screen                         // bezel
  const hw = bw / 2, top = bh / 2, bot = -bh / 2;
  dims = { sw, sh, bw, bh };
  cab = new THREE.Group(); scene.add(cab);
  const body = mat({ color: 0x1b1640 });
  const trim = mat({ color: 0x0c0a1c });
  const chrome = mat({ color: 0x9aa0c8, emissive: 0x111122 });
  // side panels: one profile, extruded through the panel thickness
  const prof = [[-3.6, -8], [1.35, -8], [1.35, bot - 1.05], [1.95, bot - 0.95], [1.95, bot - 0.42], [0.25, bot + 0.05], [0.25, top], [0.6, top + 0.05], [0.6, top + 1.3], [-0.2, top + 1.5], [-3.6, top + 1.5]];
  const shp = new THREE.Shape(); prof.forEach(([z, y], i) => i ? shp.lineTo(z, y) : shp.moveTo(z, y));
  const sideArt = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1b1640'; g.fillRect(0, 0, w, h);
    const st = ['#ff4d6d', '#ffd23f', '#2ec4e6'];
    st.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 300 + i * 34); g.lineTo(w, 140 + i * 34); g.lineTo(w, 160 + i * 34); g.lineTo(0, 320 + i * 34); g.fill(); });
    if (o.side) o.side(g, w, h);
  });
  const sideGeo = new THREE.ExtrudeGeometry(shp, { depth: 0.18, bevelEnabled: false });
  // map UVs of the big faces: ExtrudeGeometry gives shape coords as UV; normalise them
  const uv = sideGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 3.6) / 5.6, (uv.getY(i) + 8) / (top + 9.5));
  const sideMat = [mat({ map: sideArt }), trim];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(sideGeo, sideMat); m.rotation.y = -Math.PI / 2; m.position.x = s * (hw + (s > 0 ? 0.18 : 0)); cab.add(m); }
  // bezel (art around the screen)
  const bezelTex = canvasTex(1024, Math.round(1024 * bh / bw), (g, w, h) => {
    g.fillStyle = '#120d2a'; g.fillRect(0, 0, w, h);
    const sx = (bw - sw) / 2 / bw * w, sy = (bh - sh) / 2 / bh * h, sww = sw / bw * w, shh = sh / bh * h;
    // the two art panels
    const pw = sx - 18;
    for (const [side, x] of [['L', 10], ['R', w - 10 - pw]]) {
      const c = document.createElement('canvas'); c.width = 200; c.height = Math.round(200 * (h - 20) / pw); const cg = c.getContext('2d'); cg.imageSmoothingEnabled = false;
      if (o.bezel) o.bezel(cg, c.width, c.height, side);
      g.drawImage(c, x, 10, pw, h - 20);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(x + 1.5, 11.5, pw - 3, h - 23);
    }
    // screen surround
    g.fillStyle = '#000'; g.fillRect(sx - 10, sy - 10, sww + 20, shh + 20);
    g.strokeStyle = '#3d3a7a'; g.lineWidth = 4; g.strokeRect(sx - 12, sy - 12, sww + 24, shh + 24);
  });
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat({ map: bezelTex, emissive: 0x222222, emissiveMap: bezelTex }));
  bezel.position.z = 0.0; cab.add(bezel);
  // screen
  scrTex = new THREE.CanvasTexture(o.screenCanvas); scrTex.magFilter = THREE.NearestFilter; scrTex.minFilter = THREE.LinearFilter; scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.generateMipmaps = false;
  scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: scrTex }));
  scrMesh.position.z = 0.01; cab.add(scrMesh);
  // glass edge (a thin frame that catches light)
  const fr = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.24, 0.06, 0.06), chrome); fr.position.set(0, sh / 2 + 0.12, 0.03); cab.add(fr);
  const fr2 = fr.clone(); fr2.position.y = -sh / 2 - 0.12; cab.add(fr2);
  // marquee: a lit box above the bezel
  const mqTex = canvasTex(1024, 160, (g, w, h) => { if (o.marquee) o.marquee(g, w, h); });
  const mq = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.25, 0.6), [trim, trim, trim, trim, new THREE.MeshBasicMaterial({ map: mqTex }), trim]);
  mq.position.set(0, top + 0.68, 0.3); cab.add(mq);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.2, 1.4), body); hood.position.set(0, top + 1.42, -0.1); cab.add(hood);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.12, 4.0), body); roof.position.set(0, top + 1.45, -1.7); cab.add(roof);
  // control panel: a slanted slab, printed top
  const cpTex = canvasTex(1024, 256, (g, w, h) => { if (o.panel) o.panel(g, w, h); });
  const cpLen = Math.hypot(1.7, 0.47), cpAng = Math.atan2(0.47, 1.7);
  const cp = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.12, cpLen), [body, body, mat({ map: cpTex }), body, body, body]);
  cp.rotation.x = cpAng; cp.position.set(0, bot - 0.25, 1.0); cab.add(cp);
  const cpFront = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.62, 0.1), trim); cpFront.position.set(0, bot - 0.72, 1.9); cab.add(cpFront);
  // stick and buttons, placed on the slanted surface
  const onPanel = (x, along, obj) => { obj.position.set(x, 0.06, along); cp.add(obj); return obj; };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), mat({ color: 0xff3b5c, emissive: 0x330010 }));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 10), chrome); shaft.position.y = 0.3; ball.position.y = 0.6;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 24), trim);
  const stick = new THREE.Group(); stick.add(base, shaft, ball);
  onPanel(-2.0, 0.1, stick);
  const btn = (color) => { const gq = new THREE.Group(); const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 24), trim); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24), mat({ color, emissive: color, emissiveIntensity: 0.25 })); cap.position.y = 0.07; gq.add(ring, cap); return gq; };
  onPanel(1.3, 0.25, btn(0xffd23f)); onPanel(2.1, 0.05, btn(0x2ec4e6));
  onPanel(0.0, -0.35, (() => { const b = btn(0xffffff); b.scale.set(0.6, 0.6, 0.6); return b; })());
  // lower body and coin door
  const lower = new THREE.Mesh(new THREE.BoxGeometry(bw, 8 + bot - 1.05, 0.1), body); lower.position.set(0, (-8 + bot - 1.05) / 2, 1.3); cab.add(lower);
  const doorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#26214a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa0c8'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    for (const x of [70, 150]) { g.fillStyle = '#111'; g.fillRect(x, 60, 36, 70); g.fillStyle = '#ff4d6d'; g.fillRect(x + 6, 70, 24, 40); g.fillStyle = '#ffe8f0'; g.fillRect(x + 15, 76, 6, 28); }
    g.fillStyle = '#9aa0c8'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText('100', 88, 160); g.fillText('100', 168, 160);
    g.fillStyle = '#111'; g.fillRect(80, 190, 96, 30);
  });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mat({ map: doorTex, emissive: 0x331111, emissiveMap: doorTex })); door.position.set(0, -4.9, 1.36); cab.add(door);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.3, 0.2), trim); kick.position.set(0, -7.85, 1.32); cab.add(kick);
  const back = new THREE.Mesh(new THREE.BoxGeometry(bw, top + 9.5, 0.1), body); back.position.set(0, (top + 1.5 - 8) / 2, -3.55); cab.add(back);
  // floor and the room
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#3a2a6e'); gr.addColorStop(0.55, '#160f30'); gr.addColorStop(1, '#07050f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,120,255,.12)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    const sh2 = g.createRadialGradient(w / 2, h / 2 + 10, 4, w / 2, h / 2 + 10, 90); sh2.addColorStop(0, 'rgba(0,0,0,.85)'); sh2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh2; g.fillRect(0, 0, w, h);
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -8.01, -1); scene.add(floor);
  // lights
  scene.add(new THREE.HemisphereLight(0x8070d0, 0x100820, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 6, 10); scene.add(key);
  const glow = new THREE.PointLight(0x66ccff, 18, 9, 2); glow.position.set(0, 0, 2.5); scene.add(glow);
  const warm = new THREE.PointLight(0xff7ab0, 14, 8, 2); warm.position.set(0, top + 1.0, 2.2); scene.add(warm);
}
const Cab = {
  ok: false,
  init(canvas, opts) {
    THREE = window.THREE; if (!THREE) return false;
    cv = canvas; o = opts;
    try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return false; }
    R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07050f); scene.fog = new THREE.Fog(0x07050f, 34, 70);
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    build(); this.ok = true; this.resize(); return true;
  },
  resize() {
    if (!this.ok) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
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
  showPose(t) {
    const a = 0.42 + Math.sin(t * 0.00018) * 0.16, dist = 23, w = cv.clientWidth, h = cv.clientHeight;
    const portrait = h > w * 1.1, k = portrait ? Math.min(1.75, 0.95 * h / w) : 1;
    const p = new THREE.Vector3(Math.sin(a) * dist * k, 1.2, Math.cos(a) * dist * k);
    const m = new THREE.Matrix4().lookAt(p, new THREE.Vector3(0, -1.9, 0), new THREE.Vector3(0, 1, 0));
    return { p, q: new THREE.Quaternion().setFromRotationMatrix(m) };
  },
  place(pose) { cam.position.copy(pose.p); cam.quaternion.copy(pose.q); cam.updateMatrixWorld(); },
  view(m, lay) {
    if (!this.ok) { mode = m; return; }
    if (lay) layoutFn = lay;
    const from = { p: cam.position.clone(), q: cam.quaternion.clone() };
    mode = m; anim = { from, t0: performance.now(), dur: m === 'play' ? 900 : 1100 };
    dirty = true;
  },
  mode() { return mode; },
  busy() { return !!anim; },
  // called every animation frame; returns true when it drew
  frame(now) {
    if (!this.ok) return false;
    if (anim) {
      const k = Math.min(1, (now - anim.t0) / anim.dur), e = ease(k);
      const to = mode === 'play' ? this.playPose() : this.showPose(now);
      cam.position.lerpVectors(anim.from.p, to.p, e); cam.quaternion.slerpQuaternions(anim.from.q, to.q, e); cam.updateMatrixWorld();
      if (k >= 1) { anim = null; if (mode === 'play') { this.place(this.playPose()); dirty = true; } }
      else this.thaw();
      scrTex.needsUpdate = true; R.render(scene, cam); return true;
    }
    if (mode === 'show') {
      this.thaw();
      if (now - lastT < 33) return false; lastT = now;
      this.place(this.showPose(now)); scrTex.needsUpdate = true; R.render(scene, cam); return true;
    }
    if (dirty) { dirty = false; scrTex.needsUpdate = true; R.render(scene, cam); this.freeze(); return true; }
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
