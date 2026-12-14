/* ZENITH — the machines and their light trails (claude/zenith-spec.md §5).
   The six machine shapes of the BITBOX prototype (the same face lists), now real polygons: flat-shaded dark armour in
   the machine's colours, its edges drawn in its neon, a thin wire cage round it (the COMET OUTBURST+ ships' look),
   two engines that glow, burn long when boosting, and lay the light trail that the cars behind can SIPHON. */
import * as THREE from 'three';
import { K, frame, newFrame, surface } from 'zen/track';

export const SCHEMES = {
  red: ['#ff2e4c', '#2a1830', '#ffe0ea', '#1a0a2e', '#ff5ab4'],
  blue: ['#2a8cff', '#101c40', '#d8f4ff', '#08163a', '#4af2ff'],
  gold: ['#ffb21e', '#2c1c12', '#fff2c0', '#2a160a', '#ffd25a'],
  green: ['#94ff2a', '#16301c', '#f2ffd8', '#08281a', '#c6ff4a'],
  black: ['#2a2434', '#0c0a12', '#ffc83a', '#ff2a3a', '#ff8a2a'],
  volt: ['#ffe62a', '#1c1a22', '#ff4a2a', '#100e18', '#fff07a'],
  g1: ['#ff4ad8', '#2c1036', '#ffe0fa', '#1a0828', '#ff7ae8'],
  g2: ['#ff7a2a', '#2e1610', '#ffe8d0', '#1a0e10', '#ffae5a'],
  g3: ['#2affd0', '#0e2c30', '#e0fff8', '#061a22', '#5affe0'],
  g4: ['#d4d8ec', '#2a2c40', '#ff3a5a', '#101830', '#8ae8ff'],
  g5: ['#9a5aff', '#1c1040', '#f0e0ff', '#0e0828', '#c09aff'],
  g6: ['#d8ff3a', '#26300e', '#202a10', '#0e1a10', '#eaff7a'],
};
export const KINDS = { red: 'vector', blue: 'lance', gold: 'bison', green: 'wisp', black: 'black', volt: 'volt', g1: 'vector', g2: 'bison', g3: 'lance', g4: 'wisp', g5: 'vector', g6: 'lance' };
const NOZ = { vector: 1.05, black: 1.18, lance: 1.2, bison: 1.26, volt: 1.26, wisp: 0.35 };
export const nozOf = sch => NOZ[KINDS[sch]];
const NOZZ = { vector: -2.25, black: -2.25, lance: -2.35, bison: -2.15, volt: -2.15, wisp: -1.65 };   // where the nozzles end (z)
const NOZY = { vector: 0.26, black: 0.26, lance: 0.25, bison: 0.3, volt: 0.3, wisp: 0.28 };

/* ---------------- the shapes (z forward = nose, y up, symmetric in x; about 5 long) ---------------- */
function hull(secs, col, colTop, F, xo, cap) {
  xo = xo || 0;
  const ring = s => {
    const [z, w, b, t, tw] = s, k = tw == null ? 0.55 : tw;
    return [[xo, b, z], [xo + w * 0.7, b, z], [xo + w, b + (t - b) * 0.3, z], [xo + w * 0.88, b + (t - b) * 0.72, z], [xo + w * k, t, z],
      [xo - w * k, t, z], [xo - w * 0.88, b + (t - b) * 0.72, z], [xo - w, b + (t - b) * 0.3, z], [xo - w * 0.7, b, z]];
  };
  const R = secs.map(ring);
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1], n = a.length;
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n, top = j === 4, upper = j === 3 || j === 5;
      F.push({ v: [a[j], b[j], b[j2], a[j2]], c: top ? colTop : upper ? col : j === 0 || j === 8 || j === 1 || j === 7 ? 'under' : col });
    }
  }
  F.push({ v: R[0].slice(), c: 'under' });
  F.push({ v: R[R.length - 1].slice().reverse(), c: cap || 'under' });
}
const quad = (F, v, c) => F.push({ v, c, two: true });
const tri = (F, v, c) => F.push({ v, c, two: true });
const stripe = (F, x, y0, y1, z0, z1, w) => quad(F, [[x - w, y0 + 0.012, z0], [x + w, y0 + 0.012, z0], [x + w, y1 + 0.012, z1], [x - w, y1 + 0.012, z1]], 'lit');
function model(kind) {
  const F = [];
  if (kind === 'vector' || kind === 'black') {
    const bl = kind === 'black', nx = bl ? 1.18 : 1.05;
    hull([[2.7, 0.05, 0.16, 0.22, 0.4], [1.7, 0.3, 0.1, 0.38], [0.5, 0.5, 0.07, 0.52], [-0.9, 0.54, 0.07, 0.56], [-1.95, 0.44, 0.1, 0.46]], 'body', 'body', F);
    hull([[1.0, 0.1, 0.44, 0.54, 0.5], [0.35, 0.24, 0.48, 0.8, 0.5], [-0.45, 0.24, 0.48, 0.76, 0.45], [-1.0, 0.12, 0.48, 0.56, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.7, 0.06, 0.14, 0.24], [0.1, 0.22, 0.08, 0.42], [-1.3, 0.28, 0.05, 0.48], [-2.25, 0.26, 0.08, 0.44]], 'body2', 'body', F, sx * nx, 'glow');
      quad(F, [[sx * 0.45, 0.3, 0.7], [sx * nx, 0.3, 0.1], [sx * nx, 0.28, -1.5], [sx * 0.45, 0.32, -1.3]], 'body');
      quad(F, [[sx * 0.25, 0.18, 2.15], [sx * 0.98, 0.13, 1.45], [sx * 1.02, 0.13, 1.22], [sx * 0.3, 0.18, 1.35]], 'trim');
      quad(F, [[sx * nx, 0.46, -1.1], [sx * nx, 0.46, -2.1], [sx * (nx + 0.08), 0.98, -2.3], [sx * (nx + 0.06), 0.9, -1.75]], bl ? 'trim' : 'body');
      stripe(F, sx * nx, 0.49, 0.5, 0.0, -2.1, 0.07);
    }
    stripe(F, 0, 0.4, 0.56, 1.7, -0.95, 0.06);
    if (bl) tri(F, [[0, 0.56, -0.7], [0, 0.56, -1.9], [0, 1.3, -2.15]], 'trim');
  } else if (kind === 'lance') {
    hull([[3.0, 0.04, 0.18, 0.24, 0.4], [1.8, 0.24, 0.12, 0.36], [0.5, 0.42, 0.08, 0.5], [-0.9, 0.46, 0.08, 0.52], [-1.9, 0.38, 0.12, 0.46]], 'body', 'body', F);
    hull([[0.8, 0.1, 0.44, 0.52, 0.5], [0.2, 0.22, 0.48, 0.78, 0.5], [-0.6, 0.2, 0.48, 0.72, 0.5], [-1.1, 0.1, 0.48, 0.54, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.0, 0.05, 0.16, 0.26], [-0.6, 0.2, 0.08, 0.4], [-1.6, 0.25, 0.06, 0.44], [-2.35, 0.22, 0.1, 0.4]], 'body2', 'body', F, sx * 1.2, 'glow');
      quad(F, [[sx * 0.35, 0.32, 0.4], [sx * 1.2, 0.28, -0.6], [sx * 1.2, 0.28, -1.6], [sx * 0.35, 0.34, -1.5]], 'body');
      quad(F, [[sx * 1.2, 0.42, -1.3], [sx * 1.2, 0.42, -2.2], [sx * 1.62, 0.58, -2.45], [sx * 1.55, 0.56, -1.85]], 'trim');
      stripe(F, sx * 1.2, 0.45, 0.46, -0.5, -2.25, 0.06);
    }
    stripe(F, 0, 0.36, 0.5, 2.2, -0.8, 0.05);
  } else if (kind === 'bison' || kind === 'volt') {
    const vo = kind === 'volt';
    hull([[2.25, 0.5, 0.1, 0.3, 0.7], [1.4, 0.8, 0.07, 0.5], [0.2, 0.92, 0.05, 0.64], [-1.0, 0.94, 0.05, 0.66], [-1.85, 0.82, 0.08, 0.58]], 'body', 'body', F);
    hull([[0.6, 0.2, 0.6, 0.72, 0.55], [0.1, 0.32, 0.64, 0.98, 0.6], [-0.7, 0.32, 0.64, 0.94, 0.55], [-1.2, 0.18, 0.64, 0.72, 0.45]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[1.2, 0.14, 0.08, 0.34], [0.6, 0.36, 0.03, 0.58], [-1.25, 0.4, 0.02, 0.62], [-2.15, 0.36, 0.05, 0.56]], 'body2', 'body', F, sx * 1.26, 'glow');
      if (vo) quad(F, [[sx * 1.26, 0.58, -0.3], [sx * 1.26, 0.58, -1.9], [sx * 1.7, 1.05, -2.25], [sx * 1.6, 0.95, -1.0]], 'trim');
      stripe(F, sx * 1.26, 0.6, 0.62, 0.8, -1.9, 0.08);
    }
    quad(F, [[-1.05, 0.08, 2.4], [1.05, 0.08, 2.4], [0.9, 0.3, 2.1], [-0.9, 0.3, 2.1]], 'trim');
    stripe(F, -0.45, 0.42, 0.64, 1.7, -0.6, 0.05); stripe(F, 0.45, 0.42, 0.64, 1.7, -0.6, 0.05);
    if (!vo) tri(F, [[0, 0.66, -0.8], [0, 0.66, -1.8], [0, 1.25, -2.05]], 'trim');
  } else {
    hull([[2.2, 0.12, 0.14, 0.26, 0.5], [1.2, 0.46, 0.09, 0.46], [0.0, 0.64, 0.07, 0.56], [-1.0, 0.62, 0.07, 0.54], [-1.65, 0.48, 0.1, 0.46]], 'body', 'body', F, 0, 'glow');
    hull([[0.75, 0.18, 0.46, 0.58, 0.6], [0.15, 0.3, 0.5, 0.86, 0.6], [-0.55, 0.28, 0.5, 0.8, 0.55], [-0.95, 0.14, 0.5, 0.58, 0.45]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      quad(F, [[sx * 0.55, 0.22, 0.9], [sx * 1.25, 0.2, -0.9], [sx * 1.25, 0.2, -1.5], [sx * 0.6, 0.24, -1.4]], 'body2');
      quad(F, [[sx * 0.62, 0.52, -0.8], [sx * 0.62, 0.52, -1.6], [sx * 0.86, 1.08, -1.85], [sx * 0.8, 1.0, -1.3]], 'trim');
      stripe(F, sx * 0.95, 0.24, 0.24, -0.4, -1.4, 0.07);
    }
    stripe(F, 0, 0.3, 0.56, 1.9, -0.7, 0.06);
  }
  return F;
}

// one machine's geometries: the armour (vertex colours by part), the glowing parts, the edges and the cage
const GEO = {};
function geos(sch) {
  if (GEO[sch]) return GEO[sch];
  const kind = KINDS[sch], P = SCHEMES[sch].map(h => new THREE.Color(h));
  const dark = (c, k) => c.clone().multiplyScalar(k);
  const COL = { body: P[0], body2: dark(P[1], 1.4), trim: P[2], glass: dark(P[3], 1.2), glassH: P[3].clone().lerp(new THREE.Color(0xa070ff), 0.4), under: dark(P[1], 0.5) };
  const solid = [], sc = [], glow = [], gc = [];
  for (const f of model(kind)) {
    const v = f.v, tris = [];
    for (let k = 1; k < v.length - 1; k++) tris.push([v[0], v[k], v[k + 1]]);
    const lit = f.c === 'glow' || f.c === 'lit';
    const col = lit ? new THREE.Color(SCHEMES[sch][4]).lerp(new THREE.Color(0xffffff), f.c === 'glow' ? 0.55 : 0.2) : COL[f.c];
    for (const t of tris) {
      const P2 = lit ? glow : solid, C2 = lit ? gc : sc;
      for (const p of t) { P2.push(p[0], p[1], p[2]); C2.push(col.r, col.g, col.b); }
      if (f.two || lit) for (const p of [t[0], t[2], t[1]]) { P2.push(p[0], p[1], p[2]); C2.push(col.r, col.g, col.b); }
    }
  }
  const mk = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const body = mk(solid, sc), lit = mk(glow, gc);
  const edge = new THREE.EdgesGeometry(body, 24);
  const cg = body.clone(); cg.computeBoundingBox(); const ctr = new THREE.Vector3(); cg.boundingBox.getCenter(ctr);
  cg.translate(-ctr.x, -ctr.y, -ctr.z); cg.scale(1.1, 1.25, 1.06); cg.translate(ctr.x, ctr.y + 0.02, ctr.z);
  const cage = new THREE.EdgesGeometry(cg, 30);
  return (GEO[sch] = { body, lit, edge, cage, neon: new THREE.Color(SCHEMES[sch][4]), main: P[0] });
}

let ENV = null;
const MAT = {};
function mats(sch) {
  if (MAT[sch]) return MAT[sch];
  const g = geos(sch);
  return (MAT[sch] = {
    body: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: 0.55, roughness: 0.32, envMap: ENV, envMapIntensity: 1.25 }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    edge: new THREE.LineBasicMaterial({ color: g.neon.clone().lerp(new THREE.Color(0xffffff), 0.25), transparent: true, opacity: 0.85 }),
    cage: new THREE.LineBasicMaterial({ color: g.neon, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
  });
}
/* a reflection world for the armour: the neon of the course all round (magenta above, cyan below, bright bars) */
export function makeEnv(renderer) {
  const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float y = vD.y; vec3 c = mix(vec3(0.05,0.02,0.12), vec3(0.6,0.12,0.5), smoothstep(-0.2,0.15,y)); c = mix(c, vec3(0.08,0.02,0.2), smoothstep(0.2,0.9,y)); c += vec3(1.0,0.35,0.6) * exp(-pow(y/0.05,2.0)) * 1.2; c = mix(c, vec3(0.05,0.35,0.5), smoothstep(-0.1,-0.7,y)); gl_FragColor = vec4(c,1.0); }',
  }));
  sc.add(sky);
  for (let k = 0; k < 10; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(60, 0.6, 1.2), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x2ae6ff : 0xff2a9e }));
    m.position.set(0, 6 + k * 2, -20); m.rotation.y = k * 0.63; m.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.63); sc.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  ENV = pm.fromScene(sc, 0.02).texture;
  pm.dispose();
  for (const k in MAT) { MAT[k].body.envMap = ENV; MAT[k].body.needsUpdate = true; }
  return ENV;
}

// the engine glow and the boost flame: one soft additive sprite texture
let GLOWTEX = null;
function glowTex() {
  if (GLOWTEX) return GLOWTEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  GLOWTEX = new THREE.CanvasTexture(c); return GLOWTEX;
}
let FLAMEGEO = null;
function flameGeo() {
  if (FLAMEGEO) return FLAMEGEO;
  // a cone of light behind each nozzle (scaled in length by the boost)
  const g = new THREE.ConeGeometry(0.22, 1, 8, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
  return (FLAMEGEO = g);
}
const flameMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uK: { value: 1 } },
  vertexShader: 'varying float vZ; void main(){ vZ = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 uC; uniform float uK; varying float vZ; void main(){ float a = pow(1.0 - clamp(vZ, 0.0, 1.0), 1.6); gl_FragColor = vec4(mix(uC, vec3(1.0), 0.45 * (1.0 - vZ)) * a * uK, 1.0); }',
});

export function makeCar(sch) {
  const g = geos(sch), m = mats(sch);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(new THREE.Mesh(g.body, m.body), new THREE.Mesh(g.lit, m.lit), new THREE.LineSegments(g.edge, m.edge), new THREE.LineSegments(g.cage, m.cage));
  const kind = KINDS[sch], nx = NOZ[kind], nz = NOZZ[kind], ny = NOZY[kind];
  const xs = kind === 'wisp' ? [0] : [-nx, nx];
  const spm = new THREE.SpriteMaterial({ map: glowTex(), color: g.neon, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const glows = [], flames = [];
  for (const x of xs) {
    const s = new THREE.Sprite(spm); s.position.set(x, ny, nz - 0.05); s.scale.setScalar(1.1); body.add(s); glows.push(s);
    const fm = flameMat.clone(); fm.uniforms.uC.value = g.neon.clone(); fm.uniforms.uK = { value: 1 };
    const f = new THREE.Mesh(flameGeo(), fm); f.position.set(x, ny, nz); body.add(f); flames.push(f);
    if (kind === 'wisp') f.scale.set(1.8, 1.8, 1);
  }
  // the hover light on the road under it
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.6), new THREE.MeshBasicMaterial({ map: glowTex(), color: g.neon.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = -0.38; root.add(pad);
  root.userData = { body, glows, flames, pad, sch, xs, nz, ny };
  return root;
}

/* placing a car of the race on the course: position, the frame turned by its yaw, the lean, the hover */
const _fr = newFrame(), _sp = { p: [0, 0, 0], n: [0, 0, 0] };
const _m = new THREE.Matrix4(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
export function carAcross(c) { return c.tubeT ? c.th * K.TR : c.x * K.RW; }
export function placeCar(obj, c, tk, t, ghost) {
  frame(tk, c.z, _fr);
  const a = carAcross(c), hov = 0.62 + Math.sin(t * 0.13 + c.id * 1.7) * 0.05;
  surface(_fr, a, 0, _sp);
  const n = _sp.n;
  // forward along the road, right across it at this place (on a tube the right turns with the angle)
  _u.set(n[0], n[1], n[2]);
  _f.set(_fr.t[0], _fr.t[1], _fr.t[2]);
  // a right-handed basis: the model's +z (nose) along the road, +y up, so its +x is the machine's LEFT (u x f).
  // (the old basis used f x u = right for +x, a mirror: three turned it into the nearest rotation and the
  // machines faced backwards)
  _r.crossVectors(_u, _f).normalize(); _f.crossVectors(_r, _u).normalize();
  _m.makeBasis(_r, _u, _f);
  obj.quaternion.setFromRotationMatrix(_m);
  // its own turn (yaw), lean into the steer and a slight pitch in the air
  // (+yaw turns about +y toward +x = left, so a right turn is negative; a roll about +z drops the right side)
  _e.set(-(c.air ? Math.min(0.25, c.vy * 1.5) : 0), -(c.yaw * 0.45 + (c.spin || 0) * 2.5), c.steer * 0.32 + (c.sideT > 0 ? c.sideDir * 0.4 : 0), 'YXZ');
  _q2.setFromEuler(_e); obj.quaternion.multiply(_q2);
  const h = hov + (c.air || 0);
  obj.position.set(_sp.p[0] + n[0] * h, _sp.p[1] + n[1] * h, _sp.p[2] + n[2] * h);
  const ud = obj.userData;
  const burn = c.burn ? 1 : 0, dsh = c.dashT > 0 ? 1 : 0;
  for (const f of ud.flames) { const L = 0.9 + burn * (2.8 + Math.sin(t * 0.9 + c.id) * 0.4) + dsh * 1.6 + c.v * 0.3; f.scale.z = L; f.material.uniforms.uK.value = 0.55 + burn * 0.9 + dsh * 0.5; }
  for (const s of ud.glows) s.scale.setScalar(1.0 + burn * 0.9 + dsh * 0.5 + Math.sin(t * 0.7 + c.id) * 0.06);
  ud.pad.visible = !c.air || c.air < 4;
  obj.visible = !c.gone;
  if (ghost) obj.traverse(o => { if (o.material && !o.userData.gh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; o.userData.gh = 1; } });
}

/* ---------------- the light trails ---------------- */
// every machine lays two thin trails of light from its engines along where it has just been (exactly where the
// SIPHON looks for them: from the car back to TRAIL1, bending toward its trailing place tx)
export class Trails {
  constructor(scene, nCars) {
    this.SEG = 26; this.n = nCars + 1;
    const ribbons = this.n * 2 * 2;   // two engines × (flat + upright)
    const vcount = ribbons * this.SEG * 2;
    this.pos = new Float32Array(vcount * 3); this.col = new Float32Array(vcount * 3);
    const idx = [];
    for (let r = 0; r < ribbons; r++) for (let s = 0; s < this.SEG - 1; s++) { const a = (r * this.SEG + s) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(idx);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  update(race, tk, t, ghostCar) {
    const S = race.S, P = race.P, pos = this.pos, col = this.col, SEG = this.SEG;
    pos.fill(0); col.fill(0);
    const cars = ghostCar ? S.cars.concat([ghostCar]) : S.cars;
    const fr = _fr, sp = _sp, c3 = new THREE.Color();
    cars.forEach((c, ci) => {
      if (c.gone || c.air > 1 || ci >= this.n) return;
      const dzP = race.gap(P, c); if (dzP < -40 || dzP > 420) return;
      const mine = P.drLead === c.id && P.drN > 0 && !c.ghost;
      c3.set(SCHEMES[c.sch][4]);
      const k0 = (c.burn ? 0.55 : 0.3) * (mine ? 2.0 + 0.5 * Math.sin(t * 0.5) : 1) * (c === P ? 0.5 : 1) * (c.ghost ? 0.4 : 1);
      const len = 12 + c.v * 8, nx = nozOf(c.sch) * 0.9;
      const xs = KINDS[c.sch] === 'wisp' ? [-0.25, 0.25] : [-nx, nx];
      xs.forEach((xo, e) => {
        for (let s = 0; s < SEG; s++) {
          const q = s / (SEG - 1), dz = 2.0 + q * len;
          const qq = Math.min(1, Math.max(0, (dz - 2.5) / 19.5 * 1.6));
          const across = c.tubeT ? race.trailX(c, qq) * K.TR : race.trailX(c, qq) * K.RW;
          frame(tk, c.z - dz, fr);
          if (c.tubeT && !fr.tube) fr.tb = 0;
          surface(fr, across + xo, 0.32, sp);
          const fade = Math.pow(1 - q, 1.4) * Math.min(1, q * 6 + 0.25) * k0;
          // the flat ribbon (across the surface) and the upright one (along the surface's up)
          const w = 0.07 + q * 0.08, hgt = 0.06 + q * 0.06;
          const rx = fr.r, n = sp.n;
          for (let kind = 0; kind < 2; kind++) {
            const rb = ((ci * 2 + e) * 2 + kind), o = (rb * SEG + s) * 2;
            const dx = kind ? n[0] * hgt : rx[0] * w, dy = kind ? n[1] * hgt : rx[1] * w, dzz = kind ? n[2] * hgt : rx[2] * w;
            pos[o * 3] = sp.p[0] - dx; pos[o * 3 + 1] = sp.p[1] - dy; pos[o * 3 + 2] = sp.p[2] - dzz;
            pos[o * 3 + 3] = sp.p[0] + dx; pos[o * 3 + 4] = sp.p[1] + dy; pos[o * 3 + 5] = sp.p[2] + dzz;
            const r = c3.r * fade + fade * 0.12, gg = c3.g * fade + fade * 0.12, b = c3.b * fade + fade * 0.12;
            col.set([r, gg, b, r, gg, b], o * 3);
          }
        }
      });
    });
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
}
