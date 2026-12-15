/* BLOOMLINE (arcade/zenith) — the world: a valley at dusk that starts bare and blooms (claude/zenith-spec.md §4).
   Everything is drawn twice over: as wire (always) and as faces (only where the ground has come alive). The road reads
   the race's BLOOM map (sim.js) every other frame from a small texture: a sown cell fills in triangle by triangle, in the
   sower's shades (yours brighter, with flowers of your machine's colour), withers back to wire, or lies as ash where a
   machine burned its boost. The fields and the trees beside the road read the same texture (the road's edge feeds them),
   and on the last lap the whole valley comes into flower from the road outwards. */
import * as THREE from 'three';
import { K, F_PIT, F_DASH, F_JUMP, F_LINE, F_TUBE_DASH, frame, newFrame, surface } from 'zen/track';
import { BR, BC, BU, ASH } from 'zen/sim';

export const PAL = {
  bg: new THREE.Color(0x120a26), fog: new THREE.Color(0x3b2650), horizon: new THREE.Color(0xff9a6a),
  cyan: new THREE.Color(0x8ff4e0), magenta: new THREE.Color(0xffa0c8), violet: new THREE.Color(0xb49cff), gold: new THREE.Color(0xffd27a),
  wire: new THREE.Color(0x5ff0d0), leaf: new THREE.Color(0x5aa840), sun: new THREE.Color(0xffc890),
};
export const FOG = { near: 240, far: 1500 };
// where the sun stands (low in the west of the valley): shared by the sky, the fields, the trees
const SUN = new THREE.Vector3(-0.62, 0.16, -0.77).normalize();

const fogV = 'varying float vFogD;', fogVm = 'vFogD = -mv.z;';
const fogF = `uniform vec3 uFog; uniform float uFogN, uFogF; varying float vFogD;
  vec3 fogMix(vec3 c){ float f = smoothstep(uFogN, uFogF, vFogD); return mix(c, uFog, f); }
  float fogA(){ return 1.0 - smoothstep(uFogN, uFogF, vFogD); }`;
export const U = { uTime: { value: 0 }, uFog: { value: PAL.fog.clone() }, uFogN: { value: FOG.near }, uFogF: { value: FOG.far } };
// the bloom map's uniforms (one texture, shared by the road, the fields and the trees)
const BLU = { uBloom: { value: null }, uRows: { value: 1 }, uN: { value: 1 }, uMe: { value: 0 }, uMeC: { value: new THREE.Color(1, 1, 1) }, uAll: { value: 0 }, uSun: { value: SUN.clone() } };
const hashG = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const bloomG = `uniform sampler2D uBloom; uniform float uRows, uN, uMe, uAll; uniform vec3 uMeC, uSun;
  // (level 0..1, owner 0..255) of the cell at s along and u across
  vec2 bloomAt(float s, float u){ float r = floor(mod(s, uN) / ${BR}.0); return texture2D(uBloom, vec2((clamp(u, -${BU}, ${BU}) + ${BU}) / ${(2 * BU).toFixed(2)}, (r + 0.5) / uRows)).rg * vec2(1.0, 255.0); }
  float liveAt(float r, float u){ vec2 b = texture2D(uBloom, vec2((u + ${BU}) / ${(2 * BU).toFixed(2)}, (r + 0.5) / uRows)).rg * vec2(1.0, 255.0); return (b.y > 0.5 && b.y < 254.5) ? b.x : 0.0; }
  // how alive the ground is beside the road at row r on side sd, d world units out from its edge
  float fieldAt(float r, float sd, float d){
    if (r < 0.0) return uAll * (1.0 - smoothstep(200.0, 1500.0, d));
    float e = 0.0;
    for (int k = -1; k <= 1; k++) { float rr = mod(r + float(k) * 4.0 + uRows, uRows); e = max(e, max(max(liveAt(rr, sd * 0.8), liveAt(rr, sd * 0.45)), liveAt(rr, sd * 0.1) * 0.85)); }
    return max(e * (1.0 - smoothstep(0.0, 95.0, d)), uAll * (1.0 - smoothstep(60.0, 1500.0, d)));
  }`;

/* ---------------- the road ---------------- */
function flagTex(tk) {
  const W = 256, H = Math.ceil(tk.N / W), d = new Uint8Array(W * H * 4);
  for (let i = 0; i < tk.N; i++) { d[i * 4] = tk.FL[i]; d[i * 4 + 1] = Math.round((tk.FX0[i] + 1) * 127.5); d[i * 4 + 2] = Math.round((tk.FX1[i] + 1) * 127.5); d[i * 4 + 3] = Math.round(tk.TB[i] * 255); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}
const roadVS = `attribute vec2 aUS; varying vec2 vUS; varying vec3 vN, vV; ${fogV}
  void main(){ vUS = aUS; vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz;
    vec4 mv = viewMatrix * wp; ${fogVm} gl_Position = projectionMatrix * mv; }`;
// the road's ground: one cell of the bloom map is two triangles of the wire; living cells fill in triangle by triangle
const groundF = `
  // returns the colour; a = how opaque (the tube's walls are glass where bare)
  vec3 ground(float s, float u, vec3 N, vec3 V, out float a){
    float cu = (u + ${BU}) / ${(2 * BU / BC).toFixed(4)}, cs = mod(s, uN) / ${BR}.0;
    vec2 f = vec2(fract(cu), fract(cs)), id = vec2(floor(cu), floor(cs));
    float tri = step(1.0, f.x + f.y);
    vec2 fw = vec2(fwidth(cu), fwidth(cs));
    float e = min(min(f.x, 1.0 - f.x) / fw.x, min(f.y, 1.0 - f.y) / fw.y);
    float dg = abs(f.x + f.y - 1.0) / (fw.x + fw.y);
    float wire = 1.0 - smoothstep(0.4, 1.4, min(e, dg));
    float far = smoothstep(0.18, 0.5, max(fw.x, fw.y));           // too far for single wires: a soft average instead
    wire = mix(wire, 0.16, far);
    vec2 b = bloomAt(s, u); float L = b.x, own = b.y;
    float h = h21(id + tri * 0.37), h2 = h21(id * 1.7 + 3.1);
    float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    float lit = 0.55 + 0.7 * max(dot(N, uSun), 0.0);
    vec3 c; a = 1.0;
    if (own > 254.5) {
      // ash: charcoal, embers along the wires while it is fresh
      float fl = 0.6 + 0.4 * sin(uTime * 9.0 + h * 40.0);
      c = vec3(0.04, 0.032, 0.03) + vec3(1.0, 0.36, 0.08) * wire * L * L * fl * 0.9 + vec3(0.25, 0.08, 0.02) * L * h * 0.25;
    } else {
      // bare: dark, the wires bright
      vec3 wc = mix(vec3(0.3, 0.95, 0.82), vec3(0.62, 0.5, 1.0), 0.5 + 0.5 * sin(s * 0.013 + u * 0.7));
      vec3 bare = vec3(0.012, 0.016, 0.032) + vec3(0.4, 0.22, 0.45) * fres * 0.3 + wc * wire * 0.5;
      c = bare;
      if (own > 0.5) {
        float mine = step(abs(own - uMe), 0.5);
        float th = 0.12 + h * 0.55, fill = smoothstep(th, th + 0.1, L);
        vec3 g = mix(vec3(0.13, 0.34, 0.09), vec3(0.4, 0.62, 0.17), h2);
        g = mix(g, vec3(0.2, 0.45, 0.32), h21(vec2(own, 1.0)) * 0.5);           // each sower's own shade of green
        if (mine > 0.5) g = mix(g, vec3(0.42, 0.85, 0.26), 0.45);
        // grass: tufts inside the cell (blades leaning along the road), fading out with distance
        vec2 gq = f * vec2(5.0, 9.0); float tuft = h21(floor(gq) + id * 3.7);
        float blade = smoothstep(0.55, 0.0, abs(fract(gq.x + gq.y * 0.35) - 0.5)) * smoothstep(0.0, 0.7, fract(gq.y));
        g *= mix(0.78 + 0.4 * tuft + 0.2 * blade, 1.0, far);
        // withering: the green turns to straw as the level falls
        g = mix(vec3(0.34, 0.29, 0.13), g, smoothstep(0.15, 0.6, L));
        vec3 live = g * lit + vec3(1.0, 0.7, 0.4) * fres * 0.12;
        live += (mine > 0.5 ? uMeC * 0.5 : vec3(0.6, 0.9, 0.55) * 0.12) * wire;
        // a flower in some cells: your machine's colour on your ground, pastel on others'
        float bloomK = smoothstep(0.35, 0.7, L);                       // flowers open on fresh ground and close as it withers
        if (h2 > 0.5 && L > 0.35) {
          vec2 p0 = vec2(0.25 + 0.5 * h21(id + 9.1), 0.25 + 0.5 * h21(id + 4.7));
          vec2 q = (f - p0) * vec2(${(2 * BU / BC * K.RW).toFixed(3)}, ${BR}.0);
          float r = length(q), an = atan(q.y, q.x);
          float pet = 1.0 - smoothstep(0.26, 0.34, r / (0.4 + 0.6 * bloomK) * (1.0 + 0.45 * cos(5.0 * an + h * 6.0)));
          vec3 pc = mine > 0.5 ? uMeC * 1.3 : mix(vec3(1.0, 0.82, 0.92), vec3(1.0, 0.95, 0.6), step(0.5, h21(id + 2.2)));
          live = mix(live, pc * lit, pet * bloomK * (1.0 - far * 0.6));
          live = mix(live, vec3(1.0, 0.85, 0.3), (1.0 - smoothstep(0.06, 0.1, r)) * bloomK * (1.0 - far));
        }
        c = mix(bare, live, fill);
        a = max(a, fill);
      }
    }
    return c;
  }`;
const roadFS = `uniform float uTime; uniform sampler2D uFlags; uniform float uTube; varying vec2 vUS; varying vec3 vN, vV; ${fogF} ${hashG} ${bloomG} ${groundF}
  float line(float x, float w){ float d = fwidth(x); return 1.0 - smoothstep(w - d, w + d, abs(x)); }
  vec4 flagAt(float s){ float i = floor(mod(s, uN)); vec2 uv = vec2((mod(i, 256.0) + 0.5) / 256.0, (floor(i / 256.0) + 0.5) / ${'${H}'}.0); return texture2D(uFlags, uv); }
  void main(){
    float u = vUS.x, s = vUS.y, au = abs(u);
    vec3 V = normalize(vV), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
    float a; vec3 c = ground(s, u, N, V, a);
    if (uTube > 0.5) { gl_FragColor = vec4(fogMix(c) * fogA(), (0.25 + 0.75 * a) * fogA()); return; }
    vec4 fl = flagAt(s); float F = fl.r * 255.0; float fx0 = fl.g * 2.0 - 1.0, fx1 = fl.b * 2.0 - 1.0;
    // the edge of the road: a thin warm line where the machines are held
    c += vec3(1.0, 0.8, 0.45) * (line(au - 0.86, 0.006) * 0.9 + smoothstep(0.8, 1.0, au) * 0.08);
    // the spring (pit): clear water over the cells
    if (mod(F, 2.0) >= 1.0 && u >= fx0 && u <= fx1) {
      float w = 0.5 + 0.5 * sin(s * 0.9 + u * 7.0 - uTime * 4.0);
      c = mix(c, vec3(0.1, 0.45, 0.75) * (0.6 + 0.4 * w), 0.55);
      c += vec3(0.6, 0.95, 1.0) * (line(u - fx0, 0.01) + line(u - fx1, 0.01)) * 0.8;
    }
    if (mod(floor(F / 2.0), 2.0) >= 1.0 && u >= fx0 && u <= fx1) {
      float m = (u - (fx0 + fx1) * 0.5) / max(0.01, (fx1 - fx0) * 0.5);
      float ar = step(0.5, fract((s - abs(m) * 2.0) / 2.0 - uTime * 2.5));
      c = mix(c, vec3(1.0, 0.75, 0.2) * (0.6 + 0.9 * ar), 0.85);
    }
    if (mod(floor(F / 4.0), 2.0) >= 1.0 && u >= fx0 && u <= fx1) { float b = step(0.5, fract(s / 1.25 - uTime * 2.0)); c = mix(c, vec3(0.5, 1.0, 0.45) * (0.5 + 0.8 * b), 0.8); }
    if (mod(floor(F / 8.0), 2.0) >= 1.0) { float ch = mod(floor(u * 8.0) + floor(fract(s) * 2.0), 2.0); c = mix(c, vec3(1.0, 0.96, 0.9) * (0.25 + 0.9 * ch), 0.9); }
    if (mod(floor(F / 16.0), 2.0) >= 1.0 && abs(u) < 0.35) { float ar = step(0.5, fract(s / 2.0 - uTime * 2.5)); c = mix(c, vec3(1.0, 0.75, 0.2) * (0.6 + 0.9 * ar), 0.85); }
    gl_FragColor = vec4(fogMix(c), 1.0);
  }`;

function ribbon(tk, i0, i1, cols, aOf, hOf, step, round) {
  // a strip along the course from segment i0 to i1 (inclusive), cols points across at a = aOf(k) (k 0..cols-1), h = hOf(k);
  // round: as the fully round tube whatever the curl (the tube's glass walls), with the curl kept in aK to fade them in
  const fr = newFrame(), sp = { p: [0, 0, 0], n: [0, 0, 0] };
  const rows = Math.floor((i1 - i0) / step) + 1;
  const pos = new Float32Array(rows * cols * 3), nor = new Float32Array(rows * cols * 3), us = new Float32Array(rows * cols * 2), ak = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const z = Math.min(i1, i0 + r * step);
    frame(tk, z, fr); const tb = fr.tb; if (round) fr.tb = 1;
    for (let k = 0; k < cols; k++) {
      const a = aOf(k, z); surface(fr, a, hOf ? hOf(k, z) : 0, sp);
      const o = (r * cols + k);
      pos.set(sp.p, o * 3); nor.set(sp.n, o * 3); us[o * 2] = a / K.RW; us[o * 2 + 1] = z; ak[o] = tb;
    }
  }
  const idx = [];
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) { const a = r * cols + k, b = a + 1, c = a + cols, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aUS', new THREE.BufferAttribute(us, 2)); g.setAttribute('aK', new THREE.BufferAttribute(ak, 1));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}


/* crossed glowing bars: thin neon tubes that read from any side (lines of 1px vanish at speed) */
class Bars {
  constructor() { this.p = []; this.c = []; }
  add(a, b, w, col, k) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
    // two widths across the bar: one from a helper axis, one from the cross of the two
    let h = Math.abs(d[1] / l) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let e1 = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]; let n1 = Math.hypot(...e1); e1 = e1.map(x => x / n1 * w);
    let e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]; let n2 = Math.hypot(...e2); e2 = e2.map(x => x / n2 * w);
    const cr = col.r * (k || 1), cg = col.g * (k || 1), cb = col.b * (k || 1);
    for (const e of [e1, e2]) {
      const q = [[a[0] - e[0], a[1] - e[1], a[2] - e[2]], [a[0] + e[0], a[1] + e[1], a[2] + e[2]], [b[0] + e[0], b[1] + e[1], b[2] + e[2]], [b[0] - e[0], b[1] - e[1], b[2] - e[2]]];
      for (const j of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[j]); this.c.push(cr, cg, cb); }
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
class Lines {
  constructor() { this.p = []; this.c = []; }
  add(a, b, col, k) { this.p.push(...a, ...b); const r = col.r * (k || 1), g = col.g * (k || 1), bl = col.b * (k || 1); this.c.push(r, g, bl, r, g, bl); }
  poly(pts, col, k, close) { for (let i = 0; i < pts.length - (close ? 0 : 1); i++) this.add(pts[i], pts[(i + 1) % pts.length], col, k); }
  obj(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new THREE.LineSegments(g, mat);
  }
}

// labels on canvases (signs, screens, the gate)
function labelTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const fogLineMat = (opacity) => new THREE.ShaderMaterial({
  uniforms: Object.assign({ uA: { value: opacity } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 color; varying vec3 vC; ${fogV} void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uA; varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(vC * uA * fogA(), 1.0); }`,
});
const holoMat = (tex, op) => new THREE.ShaderMaterial({
  uniforms: Object.assign({ uMap: { value: tex }, uA: { value: op || 1 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; ${fogV} void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform sampler2D uMap; uniform float uA; varying vec2 vUv; ${fogF}
    void main(){ vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(t.rgb * t.a * uA * fogA(), 1.0); }`,
});

/* value noise for the land (the same numbers every load) */
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 5); i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; }
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildWorld(scene, tk) {
  const W = { group: new THREE.Group(), upd: [] };
  scene.add(W.group);
  const N = tk.N, fr = newFrame(), sp = { p: [0, 0, 0], n: [0, 0, 0] };
  const H = Math.ceil(N / 256);
  // ---- the bloom map's texture (filled from the race every other frame)
  const rows = Math.ceil(N / BR), bdat = new Uint8Array(BC * rows * 2);
  const btex = new THREE.DataTexture(bdat, BC, rows, THREE.RGFormat); btex.magFilter = btex.minFilter = THREE.NearestFilter; btex.needsUpdate = true;
  BLU.uBloom.value = btex; BLU.uRows.value = rows; BLU.uN.value = N;
  let bTick = 0;
  W.setBloom = (B, meId, meCol, all) => {
    BLU.uMe.value = meId + 1; if (meCol) BLU.uMeC.value.copy(meCol); BLU.uAll.value = all || 0;
    if (!B) { if (W.bClear) return; bdat.fill(0); btex.needsUpdate = true; W.bClear = 1; return; }
    W.bClear = 0;
    if ((bTick++ & 1) && !W.bForce) return; W.bForce = 0;
    const lv = B.lvl, ow = B.own; for (let j = 0, n = lv.length; j < n; j++) { bdat[j * 2] = lv[j]; bdat[j * 2 + 1] = ow[j]; }
    btex.needsUpdate = true;
  };
  const RU = Object.assign({}, U, BLU);
  // ---- road (chunks of 200 segments, so what is out of view is skipped)
  const roadMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uFlags: { value: flagTex(tk) }, uTube: { value: 0 } }, RU), vertexShader: roadVS, fragmentShader: roadFS.replace('${H}', H), side: THREE.DoubleSide, extensions: { derivatives: true } });
  const COLS = 17;
  for (let i0 = 0; i0 < N; i0 += 200) {
    const g = ribbon(tk, i0, Math.min(N, i0 + 200), COLS, k => (k / (COLS - 1) * 2 - 1) * K.RW, null, 1);
    W.group.add(new THREE.Mesh(g, roadMat));
  }
  // the road's sides: a low edge of light (no walls: the valley shows through)
  const edgeMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aUS; varying vec2 vUS; varying float vH; ${fogV} void main(){ vUS = aUS; vH = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUS; varying float vH; ${fogF}
      void main(){
        float top = smoothstep(0.75, 0.98, vH) * 0.9 + pow(1.0 - vH, 2.0) * 0.06;
        float run = pow(max(0.0, sin((vUS.y * 0.25 - uTime * 14.0))), 30.0);
        float post = step(0.94, fract(vUS.y / 6.0)) * 0.5;
        vec3 c = vec3(1.0, 0.78, 0.45) * (top * 0.7 + post * 0.5) + vec3(1.0, 0.95, 0.8) * run * smoothstep(0.6, 1.0, vH) * 0.5;
        gl_FragColor = vec4(c * fogA(), 1.0);
      }`,
  });
  const runs = []; { let i = 0; while (i < N) { if (tk.T[i]) { i++; continue; } let j = i; while (j < N && !tk.T[j]) j++; runs.push([i, j]); i = j; } }
  for (const [a, b] of runs) for (let i0 = a; i0 < b; i0 += 200) {
    const i1 = Math.min(b, i0 + 200);
    for (const sd of [-1, 1]) {
      const g = ribbon(tk, i0, i1, 2, () => sd * K.RW * 1.0, k => k * 0.7, 1);
      const uv = new Float32Array(g.attributes.position.count * 2); for (let v = 0; v < g.attributes.position.count; v++) uv[v * 2 + 1] = v % 2;
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      W.group.add(new THREE.Mesh(g, edgeMat));
    }
  }
  // ---- the tube: a tunnel of vines; its walls are the same ground (they bloom too), glass where bare
  const tubeMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uFlags: { value: flagTex(tk) }, uTube: { value: 1 } }, RU), vertexShader: roadVS, fragmentShader: roadFS.replace('${H}', H),
    side: THREE.DoubleSide, transparent: true, depthWrite: false, extensions: { derivatives: true } });
  for (const [a, b] of tk.tubes) for (let i0 = a; i0 < b; i0 += 120) {
    const i1 = Math.min(b, i0 + 120), TC = 25;
    for (const sd of [-1, 1]) W.group.add(new THREE.Mesh(ribbon(tk, i0, i1, TC, k => sd * (K.RW + (Math.PI * K.TR - K.RW) * k / (TC - 1)), null, 1, true), tubeMat));
  }
  // ---- markers: arches of light, the start gate, the tube's mouths
  const L = new Lines(), BAR = new Bars();
  const at = (z, a, h) => { frame(tk, z, fr); surface(fr, a, h, sp); return sp.p.slice(); };
  for (const [a, b] of tk.tubes) {
    for (const z of [a, b - 1]) {
      frame(tk, z, fr);
      for (const [r0, w, col, k] of [[K.TR, 0.2, PAL.gold, 1.5], [K.TR + 1.6, 0.12, PAL.leaf, 1.4]]) {
        const pts = []; for (let q = 0; q <= 32; q++) { const th = -Math.PI + q / 32 * Math.PI * 2; surface(Object.assign({}, fr, { tb: 1 }), th * r0, r0 - K.TR, sp); pts.push(sp.p.slice()); }
        for (let q = 0; q < 32; q++) BAR.add(pts[q], pts[q + 1], w, col, k);
      }
    }
  }
  const signs = [];
  for (const o of tk.OBJ) {
    const z = o.i;
    if (o.k === 'tring') {
      frame(tk, z, fr); if (fr.tb < 0.9) continue;
      const pts = []; for (let q = 0; q <= 24; q++) { surface(fr, (-Math.PI + q / 24 * Math.PI * 2) * (K.TR + 0.25), 0, sp); pts.push(sp.p.slice()); }
      for (let q = 0; q < 24; q++) L.add(pts[q], pts[q + 1], q % 2 ? PAL.leaf : PAL.gold, 0.8);
    } else if (o.k === 'arch' || o.k === 'gate' || o.k === 'dasharch') {
      const gate = o.k === 'gate', dashA = o.k === 'dasharch';
      const w = dashA ? K.RW * (o.w + 0.15) : K.RW * 1.2, hh = gate ? 14 : dashA ? 5 : 11, xo = dashA ? o.x * K.RW : 0;
      // a pointed arch (a leaf's outline) of light, with a wire twin behind it
      const prof = [[-1, 0], [-1, 0.5], [-0.85, 0.78], [-0.5, 0.95], [0, 1.08], [0.5, 0.95], [0.85, 0.78], [1, 0.5], [1, 0]];
      const pts = prof.map(([x, y]) => at(z, xo + x * w, y * hh));
      const col = gate ? PAL.gold : dashA ? PAL.gold : PAL.cyan;
      for (let q = 0; q < pts.length - 1; q++) BAR.add(pts[q], pts[q + 1], gate ? 0.38 : 0.22, col, gate ? 1.6 : 1.2);
      const pts2 = prof.map(([x, y]) => at(z - 1.6, xo + x * (w + 0.9), y * (hh + 0.9)));
      L.poly(pts2, PAL.violet, 0.8);
      for (let q = 0; q < pts.length; q += 2) L.add(pts[q], pts2[q], PAL.violet, 0.45);
      if (gate) signs.push({ k: 'gate', z, w: w * 1.1, h: 3.2, y: hh - 3.4 });
    } else if (o.k === 'chev') signs.push({ k: 'chev', z, x: o.x });
    else if (o.k === 'sign') signs.push({ k: 'sign', z, x: o.x, s: o.s });
  }
  W.group.add(L.obj(fogLineMat(1)));
  const barMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; varying vec3 vC; ${fogV} void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(vC * fogA(), 1.0); }`,
  });
  // ---- signs: light on canvases
  const T = {
    chevL: labelTex(256, 128, (g, w, h) => chevrons(g, w, h, '#ffd27a', -1)), chevR: labelTex(256, 128, (g, w, h) => chevrons(g, w, h, '#ffd27a', 1)),
    gate: labelTex(1024, 128, (g, w, h) => { g.fillStyle = 'rgba(255,210,122,0.08)'; g.fillRect(0, 0, w, h); g.font = '600 72px Jura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.shadowColor = '#ffb060'; g.shadowBlur = 18; g.fillText('B L O O M L I N E   ·   S U N S E T   V A L E', w / 2, h / 2 + 4); }),
  };
  const signTex = {};
  const SIGN_TXT = { crest: ['CREST', '▲'], dive: ['DIVE', '▼'], tube: ['TUNNEL', '◎'], wave: ['WAVES', '∿'] };
  for (const k in SIGN_TXT) signTex[k] = labelTex(512, 256, (g, w, h) => {
    g.strokeStyle = '#ffd27a'; g.lineWidth = 5; g.shadowColor = '#ffb060'; g.shadowBlur = 14; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(255,210,122,0.08)'; g.fillRect(10, 10, w - 20, h - 20);
    g.font = '600 92px Jura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(SIGN_TXT[k][0], w / 2, h / 2 - 20);
    g.font = '400 54px Jura, sans-serif'; g.fillText(SIGN_TXT[k][1], w / 2, h / 2 + 70);
  });
  const quadAt = (z, a, h0, w, hh, mat) => {
    frame(tk, z, fr);
    const c = at(z, a, h0 + hh / 2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), mat);
    const R = new THREE.Vector3(...fr.r), Uv = new THREE.Vector3(0, 1, 0), Fw = new THREE.Vector3(...fr.t);
    m.matrix.makeBasis(R, Uv, Fw.clone().negate()); m.matrix.setPosition(c[0], c[1], c[2]); m.matrixAutoUpdate = false;
    W.group.add(m); return m;
  };
  const chevMat = [holoMat(T.chevL, 1), holoMat(T.chevR, 1)];
  for (const s of signs) {
    if (s.k === 'chev') { const sd = s.x > 0 ? 1 : -1; quadAt(s.z, sd * (K.RW + 0.6), 1.2, 5, 2.5, chevMat[sd > 0 ? 0 : 1]); }
    else if (s.k === 'sign') { quadAt(s.z, s.x * (K.RW + 7), 4, 12, 6, holoMat(signTex[s.s], 0.5)); BAR.add(at(s.z, s.x * (K.RW + 7), -4), at(s.z, s.x * (K.RW + 7), 4), 0.14, PAL.gold, 1); }
    else if (s.k === 'gate') quadAt(s.z, 0, s.y, s.w * 2, s.h, holoMat(T.gate, 1));
  }
  W.group.add(BAR.mesh(barMat));
  // ---- the valley: fields, trees, water, the hills round it; the sky
  buildValley(W, scene, tk);
  buildSky(W, scene);
  W.update = (cam, t) => { U.uTime.value = t; for (const f of W.upd) f(cam, t); };
  return W;
}

/* ---------------- the valley ---------------- */
// the land: near the road it comes up to the road's edge (the road lies on it), further out it is hills, at the rim
// mountains. Every vertex knows the nearest road row and how far out it is, so it can bloom from the road's edge.
function buildValley(W, scene, tk) {
  const CELL = 12, M = 760;
  const x0 = tk.box[0] - M, x1 = tk.box[1] + M, z0 = -tk.box[3] - M, z1 = -tk.box[2] + M;
  const nx = Math.ceil((x1 - x0) / CELL) + 1, nz = Math.ceil((z1 - z0) / CELL) + 1;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R0 = Math.min(x1 - x0, z1 - z0) * 0.5;
  const WATER = tk.ylo - 20; W.water = WATER;
  // the course's points in buckets
  const HS = 64, hash = new Map(), N = tk.N, P = tk.P, RT = tk.RT;
  for (let i = 0; i < N; i += 2) { const k = Math.floor(P[i * 3] / HS) + ',' + Math.floor(P[i * 3 + 2] / HS); (hash.get(k) || hash.set(k, []).get(k)).push(i); }
  const near = (x, z, rmax) => {
    const gx = Math.floor(x / HS), gz = Math.floor(z / HS), n = Math.ceil(rmax / HS); let best = rmax * rmax, bi = -1;
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const i of hash.get((gx + a) + ',' + (gz + b)) || []) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < best) { best = d; bi = i; } }
    return bi;
  };
  const natural = (x, z) => {
    const r = Math.hypot(x - cx, z - cz);
    const hills = (fbm(x * 0.004, z * 0.004, 5) - 0.45) * 120 + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 14;
    const rim = sstep(R0 * 0.55, R0 * 1.05, r) * (160 + fbm(x * 0.006 + 7, z * 0.006, 4) * 260);
    return tk.ylo - 8 + hills + rim;
  };
  // ground height and the bloom link of a point
  const probe = (x, z) => {
    const nat = natural(x, z), i = near(x, z, 260);
    if (i < 0) return { h: nat, row: -1, sd: 0, d: 999 };
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], rx = RT[i * 3], ry = RT[i * 3 + 1], rz = RT[i * 3 + 2];
    const fl = Math.hypot(rx, rz) || 1, a = ((x - px) * rx + (z - pz) * rz) / fl / fl;
    const lim = tk.T[i] ? K.TR * 1.05 : K.RW;
    const d = Math.abs(a) - lim;
    const road = py + ry * Math.max(-lim, Math.min(lim, a)) - (tk.T[i] ? 1.2 : 0.7);
    let h;
    if (d < 0) h = road - 2.5;
    else { const w = sstep(0, 120, d); h = road + (nat - road) * w; }
    return { h, row: Math.floor(i / BR), sd: a < 0 ? -1 : 1, d: Math.max(0, d) };
  };
  const nv = nx * nz, pos = new Float32Array(nv * 3), aB = new Float32Array(nv * 3), hts = new Float32Array(nv);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * CELL, z = z0 + j * CELL, q = probe(x, z), v = j * nx + i;
    pos[v * 3] = x; pos[v * 3 + 1] = q.h; pos[v * 3 + 2] = z; hts[v] = q.h;
    aB[v * 3] = q.row; aB[v * 3 + 1] = q.sd; aB[v * 3 + 2] = q.d;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let o = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;   // the diagonal from b (i+1, j) to c (i, j+1)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  const VU = Object.assign({ uOrg: { value: new THREE.Vector2(x0, z0) }, uCell: { value: CELL }, uWater: { value: WATER } }, U, BLU);
  const landMat = new THREE.ShaderMaterial({
    uniforms: VU, extensions: { derivatives: true },
    vertexShader: `attribute vec3 aB; varying float vF; varying vec3 vW; ${fogV} ${bloomG}
      void main(){ vF = fieldAt(aB.x, aB.y, aB.z); vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vec4 mv = viewMatrix * wp; ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uCell, uWater, uAll; uniform vec2 uOrg; uniform vec3 uSun; varying float vF; varying vec3 vW; ${fogF} ${hashG}
      void main(){
        vec2 gg = (vW.xz - uOrg) / uCell; vec2 f = fract(gg), id = floor(gg);
        float tri = step(1.0, f.x + f.y);
        vec2 fw = fwidth(gg);
        float e = min(min(f.x, 1.0 - f.x) / fw.x, min(f.y, 1.0 - f.y) / fw.y), dg = abs(f.x + f.y - 1.0) / (fw.x + fw.y);
        float wire = 1.0 - smoothstep(0.4, 1.4, min(e, dg));
        float far = smoothstep(0.12, 0.45, max(fw.x, fw.y)); wire = mix(wire, 0.1, far);
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); if (N.y < 0.0) N = -N;
        float h = h21(id + tri * 0.37);
        float alive = smoothstep(0.1 + h * 0.75, 0.2 + h * 0.75, vF);
        float hy = vW.y - uWater;
        // living: meadow low, drier grass and rock higher and on steep sides, snow on the rim's peaks
        vec3 g = mix(vec3(0.16, 0.38, 0.1), vec3(0.42, 0.6, 0.18), h21(id * 1.3));
        g = mix(g, vec3(0.55, 0.5, 0.3), smoothstep(60.0, 160.0, hy) * 0.7);
        g = mix(g, vec3(0.42, 0.38, 0.36), smoothstep(0.35, 0.7, 1.0 - N.y));
        g = mix(g, vec3(0.92, 0.94, 1.0), smoothstep(230.0, 300.0, hy));
        float lit = 0.4 + 0.85 * max(dot(N, uSun), 0.0);
        vec3 live = g * lit * vec3(1.0, 0.92, 0.85);
        vec3 wc = mix(vec3(0.3, 0.95, 0.8), vec3(0.65, 0.5, 1.0), smoothstep(0.0, 1.0, sin(vW.x * 0.004 + vW.z * 0.003) * 0.5 + 0.5));
        wc = mix(wc, vec3(0.9, 0.95, 1.0), smoothstep(200.0, 300.0, hy));
        vec3 bare = vec3(0.008, 0.01, 0.022) + wc * wire * 0.38;
        vec3 c = mix(bare, live + vec3(0.6, 0.9, 0.55) * wire * 0.08, alive);
        if (hy < 0.0) c *= 0.6;
        gl_FragColor = vec4(fogMix(c), 1.0);
      }`,
  });
  const land = new THREE.Mesh(g, landMat); land.frustumCulled = false; W.group.add(land);
  // ---- water: the low parts of the valley are lakes (a wire sheet over dark water; it takes the sky's colour)
  const wg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); wg.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uSun: BLU.uSun }), transparent: true, depthWrite: false, extensions: { derivatives: true },
    vertexShader: `varying vec3 vW; ${fogV} void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vec4 mv = viewMatrix * wp; ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vW; ${fogF}
      void main(){
        vec3 V = normalize(cameraPosition - vW); float fres = pow(1.0 - max(V.y, 0.0), 4.0);
        vec2 p = vW.xz / 6.0 + vec2(sin(vW.z * 0.05 + uTime * 0.6), cos(vW.x * 0.05 + uTime * 0.5)) * 0.15;
        vec2 f = abs(fract(p) - 0.5) / fwidth(p); float w = 1.0 - min(min(f.x, f.y), 1.0);
        float far = smoothstep(0.2, 0.6, max(fwidth(p).x, fwidth(p).y)); w = mix(w, 0.08, far);
        vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0)); float sp = pow(max(dot(R, uSun), 0.0), 60.0);
        vec3 c = vec3(0.02, 0.05, 0.12) + vec3(1.0, 0.55, 0.4) * fres * 0.35 + vec3(0.4, 0.8, 1.0) * w * 0.25 + vec3(1.0, 0.75, 0.5) * sp * 0.8;
        gl_FragColor = vec4(fogMix(c), 0.88);
      }`,
  }));
  water.position.set(cx, WATER, cz); water.renderOrder = 1; W.group.add(water);
  // ---- trees: wire always; their leaves and trunks grow in where the field beside them is alive
  const hAt = (x, z) => { const fi = (x - x0) / CELL, fj = (z - z0) / CELL, i = Math.max(0, Math.min(nx - 2, Math.floor(fi))), j = Math.max(0, Math.min(nz - 2, Math.floor(fj))), u = fi - i, v = fj - j;
    const a = hts[j * nx + i], b = hts[j * nx + i + 1], c = hts[(j + 1) * nx + i], d = hts[(j + 1) * nx + i + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
  const kinds = [treeGeo('pine'), treeGeo('round')], inst = [[], []];
  for (let z = z0 + 20; z < z1 - 20; z += 9) for (let x = x0 + 20; x < x1 - 20; x += 9) {
    const jx = x + (hash2(x, z) - 0.5) * 8, jz = z + (hash2(z, x) - 0.5) * 8;
    const i = near(jx, jz, 260); let d = 999, row = -1, sd = 0;
    if (i >= 0) { const px = P[i * 3], pz = P[i * 3 + 2], rx = RT[i * 3], rz = RT[i * 3 + 2], fl = Math.hypot(rx, rz) || 1, a = ((jx - px) * rx + (jz - pz) * rz) / fl / fl; d = Math.abs(a) - (tk.T[i] ? K.TR : K.RW); row = Math.floor(i / BR); sd = a < 0 ? -1 : 1; }
    if (d < 5) continue;
    const dens = d < 150 ? 0.42 - d * 0.0012 : 0.14;
    const wood = fbm(jx * 0.006 + 3, jz * 0.006, 3);
    if (hash2(jx * 0.7, jz * 1.3) > dens * (0.4 + wood * 1.4)) continue;
    const y = hAt(jx, jz); if (y < WATER + 1.5 || y > WATER + 230) continue;
    const k = y > WATER + 120 || hash2(jx, jz * 2.1) < 0.45 ? 0 : 1;
    inst[k].push([jx, y, jz, 1.3 + hash2(jx * 3.1, jz) * 1.5, hash2(jz * 1.7, jx) * 6.28, hash2(jx * 0.3, jz * 0.9), row, sd, Math.max(0, d)]);
  }
  W.trees = [];
  kinds.forEach((geo, k) => addTrees(W, geo, inst[k]));
  W.treeCount = inst[0].length + inst[1].length;
  // the trees' life: the same rule as fieldAt in the shaders, on the CPU, a slice of the trees each frame
  let tk2 = 0;
  W.treeLife = (B, all, now) => {
    const lv = B ? B.lvl : null, ow = B ? B.own : null, rows = B ? B.rows : 1;
    const live = (r, u) => { const j = r * BC + Math.max(0, Math.min(BC - 1, Math.floor((u + BU) / (2 * BU) * BC))), o = ow[j]; return o && o !== ASH ? lv[j] / 255 : 0; };
    for (const T of W.trees) {
      const n = T.list.length, ch = Math.ceil(n / 6), a = (tk2 % 6) * ch, b = Math.min(n, a + ch);
      for (let k = now ? 0 : a; k < (now ? n : b); k++) {
        const t = T.list[k], row = t[6], sd = t[7], d = t[8];
        let F = all * (1 - sstep(row < 0 ? 200 : 60, 1500, d));
        if (lv && row >= 0) {
          let e = 0; for (let q = -1; q <= 1; q++) { const rr = ((row + q * 4) % rows + rows) % rows; e = Math.max(e, live(rr, sd * 0.8), live(rr, sd * 0.45), live(rr, sd * 0.1) * 0.85); }
          F = Math.max(F, e * (1 - sstep(0, 95, d)));
        }
        const th = 0.12 + t[5] * 0.7, tgt = sstep(th, th + 0.12, F);
        T.iG[k] = now ? tgt : T.iG[k] + Math.max(-0.08, Math.min(0.25, tgt - T.iG[k]));
      }
      T.gA.needsUpdate = true;
    }
    tk2++;
  };
}
// a tree: faces with a part per vertex (0 trunk, 1 leaves) and its edges
function treeGeo(kind) {
  const parts = [];
  if (kind === 'pine') { for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(2.4 - i * 0.6, 3.2, 6); c.translate(0, 2.6 + i * 1.8, 0); parts.push([c, 1]); } }
  else { const a = new THREE.IcosahedronGeometry(2.6, 0); a.translate(0, 4.2, 0); const b = new THREE.IcosahedronGeometry(1.7, 0); b.translate(1.4, 5.0, 0.6); parts.push([a, 1], [b, 1]); }
  const t = new THREE.CylinderGeometry(0.28, 0.42, 2.6, 5); t.translate(0, 1.3, 0); parts.push([t, 0]);
  const pos = [], part = [], ep = [];
  for (const [geo, p] of parts) {
    const g = geo.toNonIndexed(), a = g.attributes.position; for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); part.push(p); }
    const e = new THREE.EdgesGeometry(geo, 1).attributes.position; for (let i = 0; i < e.count; i++) ep.push(e.getX(i), e.getY(i), e.getZ(i));
  }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('part', new THREE.Float32BufferAttribute(part, 1)); f.computeVertexNormals();
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
  return { f, e };
}
function addTrees(W, geo, list) {
  if (!list.length) return;
  const n = list.length, iP = new Float32Array(n * 4), iR = new Float32Array(n * 2), iG = new Float32Array(n);
  list.forEach((t, k) => { iP.set([t[0], t[1], t[2], t[3]], k * 4); iR.set([t[4], t[5]], k * 2); });
  // how alive each tree's ground is: worked out on the CPU from the bloom map every few frames (cheaper than per vertex)
  const gA = new THREE.InstancedBufferAttribute(iG, 1); gA.setUsage(THREE.DynamicDrawUsage);
  const mk = base => { const g = new THREE.InstancedBufferGeometry().copy(base); g.instanceCount = n;
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 4)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(iR, 2)); g.setAttribute('iG', gA); return g; };
  W.trees.push({ list, iG, gA });
  const place = `float cr = cos(iR.x), sr = sin(iR.x); vec3 p = position; p = vec3(p.x * cr - p.z * sr, p.y, p.x * sr + p.z * cr);`;
  const grow = `float gr = iG;`;
  const faces = new THREE.Mesh(mk(geo.f), new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, BLU),
    vertexShader: `attribute vec4 iP; attribute vec2 iR; attribute float iG; attribute float part; varying vec3 vC; varying float vL; uniform vec3 uSun; ${fogV}
      void main(){ ${grow} ${place}
        float s = iP.w * gr; vec3 n = normal; n = vec3(n.x * cr - n.z * sr, n.y, n.x * sr + n.z * cr);
        vec3 leaf = iR.y > 0.9 ? vec3(0.95, 0.6, 0.75) : mix(vec3(0.12, 0.36, 0.12), vec3(0.42, 0.62, 0.18), iR.y);
        vC = part > 0.5 ? leaf : vec3(0.36, 0.22, 0.14); vL = 0.42 + 0.8 * max(dot(n, uSun), 0.0);
        vec4 mv = viewMatrix * vec4(p * s + iP.xyz, 1.0); ${fogVm} gl_Position = gr < 0.01 ? vec4(0.0, 0.0, -2.0, 1.0) : projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vL; ${fogF} void main(){ gl_FragColor = vec4(fogMix(vC * vL * vec3(1.0, 0.92, 0.85)), 1.0); }`,
  }));
  // the wire is drawn opaque (not added): a forest of thousands of trees would otherwise pile up into a white haze
  const edges = new THREE.LineSegments(mk(geo.e), new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, BLU),
    vertexShader: `attribute vec4 iP; attribute vec2 iR; attribute float iG; varying vec3 vC; ${fogV}
      void main(){ ${grow} ${place}
        vec3 wc = mix(vec3(0.3, 0.95, 0.8), vec3(0.65, 0.5, 1.0), iR.y);
        vC = mix(wc * 0.42, vec3(0.16, 0.3, 0.12), gr);
        vec4 mv = viewMatrix * vec4(p * iP.w * 1.02 + iP.xyz, 1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(fogMix(vC), 1.0); }`,
  }));
  faces.frustumCulled = edges.frustumCulled = false;
  W.group.add(faces, edges);
}

/* ---------------- the sky: dusk over the valley ---------------- */
function buildSky(W, scene) {
  const g = new THREE.Group(); scene.add(g);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, uSun: BLU.uSun },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float y = vD.y, s = max(dot(vD, uSun), 0.0);
        vec3 top = vec3(0.03, 0.04, 0.14), mid = vec3(0.2, 0.12, 0.34), hor = vec3(0.98, 0.56, 0.42);
        vec3 c = mix(mid, top, smoothstep(0.02, 0.65, y));
        c = mix(c, hor, exp(-max(y, 0.0) / 0.07) * (0.55 + 0.45 * pow(s, 2.0)));
        c += vec3(1.0, 0.7, 0.45) * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.5);
        c += vec3(1.0, 0.92, 0.78) * smoothstep(0.9993, 0.9996, s) * 1.6;           // the sun's disc
        c = mix(c, vec3(0.05, 0.04, 0.1), smoothstep(0.0, -0.3, y));
        vec2 sp = vec2(atan(vD.z, vD.x) * 220.0, y * 220.0); vec2 cell = floor(sp); float st = h(cell);
        float tw = 0.6 + 0.4 * sin(uTime * 2.0 + st * 40.0);
        c += vec3(0.85, 0.88, 1.0) * step(0.997, st) * smoothstep(0.15, 0.45, y) * tw * (1.0 - length(fract(sp) - 0.5) * 1.6) * 0.8;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  dome.frustumCulled = false; g.add(dome);
  // clouds: long low-poly shapes lit from below by the sun, with a wire edge
  const cg = new THREE.IcosahedronGeometry(1, 1), ce = new THREE.EdgesGeometry(cg);
  const cm = new THREE.MeshBasicMaterial({ color: 0x5a3a5e, fog: false, transparent: true, opacity: 0.9 });
  const cl = new THREE.LineBasicMaterial({ color: 0xffb488, fog: false, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2 + hash2(k, 3) * 0.3, r = 2600 + hash2(k, 7) * 600, y = 420 + hash2(k, 11) * 520;
    const grp = new THREE.Group(); grp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); grp.scale.set(260 + hash2(k, 5) * 260, 34 + hash2(k, 9) * 30, 120 + hash2(k, 13) * 90); grp.rotation.y = -a;
    grp.add(new THREE.Mesh(cg, cm), new THREE.LineSegments(ce, cl)); g.add(grp);
  }
  W.upd.push(cam => { g.position.copy(cam.position); });
}

function chevrons(g, w, h, col, dir) {
  g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h);
  g.strokeStyle = col; g.lineWidth = 14; g.lineJoin = 'miter'; g.shadowColor = col; g.shadowBlur = 14;
  for (let k = 0; k < 3; k++) {
    const x = w * (0.22 + k * 0.28);
    g.beginPath(); g.moveTo(x - dir * 22, 22); g.lineTo(x + dir * 22, h / 2); g.lineTo(x - dir * 22, h - 22); g.stroke();
  }
  g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
}

