/* ZENITH — the world: the course and the cyberspace around it (claude/zenith-spec.md §4).
   COMET OUTBURST+'s look carried further: dark polygons with bright, colourful wireframe edges, a floor grid far
   below, towers of light, data rain, a sky with a glowing horizon. The road is one dark glassy ribbon whose lines are
   drawn in its shader (no textures to blur at speed), the tube is glass with a hex lattice, the rails are neon. */
import * as THREE from 'three';
import { K, F_PIT, F_DASH, F_JUMP, F_LINE, F_TUBE_DASH, frame, newFrame, surface } from 'zen/track';

export const PAL = {
  bg: new THREE.Color(0x0b0220), fog: new THREE.Color(0x1a0638), horizon: new THREE.Color(0xff2a9e), cyan: new THREE.Color(0x2ae6ff),
  magenta: new THREE.Color(0xff2a9e), violet: new THREE.Color(0x8a4dff), gold: new THREE.Color(0xffc03a),
};
export const FOG = { near: 260, far: 1500 };

// shared shader pieces: the fog (by distance, toward the horizon colour) and the clock
const fogV = 'varying float vFogD;', fogVm = 'vFogD = -mv.z;';
const fogF = `uniform vec3 uFog; uniform float uFogN, uFogF; varying float vFogD;
  vec3 fogMix(vec3 c){ float f = smoothstep(uFogN, uFogF, vFogD); return mix(c, uFog, f); }
  float fogA(){ return 1.0 - smoothstep(uFogN, uFogF, vFogD); }`;
export const U = { uTime: { value: 0 }, uFog: { value: PAL.fog.clone() }, uFogN: { value: FOG.near }, uFogF: { value: FOG.far } };

/* ---------------- the road ---------------- */
// flags of each segment for the shader: r = flags, g/b = across from/to (0..255 ↔ −1..1), a = the tube's curl
function flagTex(tk) {
  const W = 256, H = Math.ceil(tk.N / W), d = new Uint8Array(W * H * 4);
  for (let i = 0; i < tk.N; i++) { d[i * 4] = tk.FL[i]; d[i * 4 + 1] = Math.round((tk.FX0[i] + 1) * 127.5); d[i * 4 + 2] = Math.round((tk.FX1[i] + 1) * 127.5); d[i * 4 + 3] = Math.round(tk.TB[i] * 255); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}
const roadVS = `attribute vec2 aUS; varying vec2 vUS; varying vec3 vN, vV; ${fogV}
  void main(){ vUS = aUS; vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz;
    vec4 mv = viewMatrix * wp; ${fogVm} gl_Position = projectionMatrix * mv; }`;
const roadFS = `uniform float uTime, uN; uniform sampler2D uFlags; varying vec2 vUS; varying vec3 vN, vV; ${fogF}
  float line(float x, float w){ float d = fwidth(x); return 1.0 - smoothstep(w - d, w + d, abs(x)); }
  vec4 flagAt(float s){ float i = floor(mod(s, uN)); vec2 uv = vec2((mod(i, 256.0) + 0.5) / 256.0, (floor(i / 256.0) + 0.5) / ${'${H}'}.0); return texture2D(uFlags, uv); }
  void main(){
    float u = vUS.x, s = vUS.y, au = abs(u);
    vec4 fl = flagAt(s); float F = fl.r * 255.0; float fx0 = fl.g * 2.0 - 1.0, fx1 = fl.b * 2.0 - 1.0;
    vec3 V = normalize(vV), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
    float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    // dark glass: violet deep down, the horizon's pink in the glancing reflection
    vec3 c = mix(vec3(0.018, 0.010, 0.050), vec3(0.05, 0.02, 0.11), 0.5 + 0.5 * sin(s * 0.02));
    c += vec3(0.35, 0.05, 0.30) * fres * 0.22;
    // the fine grid of the surface
    float g = max(line(fract(s / 8.0 + 0.5) - 0.5, 0.008), line(fract(u * 4.0 + 0.5) - 0.5, 0.012));
    c += vec3(0.22, 0.10, 0.55) * g * 0.35;
    // lane lines: dashed, a little cyan
    float lane = line(au - 0.5, 0.008) * step(0.5, fract(s / 10.0));
    c += vec3(0.25, 0.85, 1.0) * lane * 0.55;
    // the edges: a neon band (magenta left, cyan right) with chevrons running forward
    float edge = smoothstep(0.84, 0.97, au);
    vec3 ec = u < 0.0 ? vec3(1.0, 0.16, 0.62) : vec3(0.16, 0.9, 1.0);
    float chev = step(0.55, fract((s - au * 6.0) / 6.0));
    c += ec * edge * (0.35 + 0.4 * chev);
    c += ec * line(au - 0.84, 0.006) * 0.9;
    // pit strip: pink diagonal hatching
    if (mod(F, 2.0) >= 1.0 && u >= fx0 && u <= fx1) {
      float h = step(0.5, fract((s + u * 8.0) / 3.0));
      c = mix(c, vec3(0.9, 0.12, 0.55), 0.22 + 0.25 * h);
      c += vec3(1.0, 0.3, 0.75) * (line(u - fx0, 0.01) + line(u - fx1, 0.01));
    }
    // dash plate: gold arrows sweeping forward
    if (mod(floor(F / 2.0), 2.0) >= 1.0 && u >= fx0 && u <= fx1) {
      float m = (u - (fx0 + fx1) * 0.5) / max(0.01, (fx1 - fx0) * 0.5);
      float ar = step(0.5, fract((s - abs(m) * 2.0) / 2.0 - uTime * 2.5));
      c = mix(c, vec3(1.0, 0.75, 0.15) * (0.6 + 0.9 * ar), 0.85);
    }
    // jump plate: green bands
    if (mod(floor(F / 4.0), 2.0) >= 1.0 && u >= fx0 && u <= fx1) { float b = step(0.5, fract(s / 1.25 - uTime * 2.0)); c = mix(c, vec3(0.3, 1.0, 0.5) * (0.5 + 0.8 * b), 0.8); }
    // the line: a chequer of light
    if (mod(floor(F / 8.0), 2.0) >= 1.0) { float ch = mod(floor(u * 8.0) + floor(fract(s) * 2.0), 2.0); c = mix(c, vec3(0.9, 0.95, 1.0) * (0.25 + 0.9 * ch), 0.9); }
    // tube dash
    if (mod(floor(F / 16.0), 2.0) >= 1.0 && abs(u) < 0.35) { float ar = step(0.5, fract(s / 2.0 - uTime * 2.5)); c = mix(c, vec3(1.0, 0.75, 0.15) * (0.6 + 0.9 * ar), 0.85); }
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
const fogLineMat = (opacity) => new THREE.ShaderMaterial({
  uniforms: Object.assign({ uA: { value: opacity } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 color; varying vec3 vC; ${fogV} void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uA; varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(vC * uA * fogA(), 1.0); }`,
});
// labels on canvases (signs, screens, the gate)
function labelTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const holoMat = (tex, op) => new THREE.ShaderMaterial({
  uniforms: Object.assign({ uMap: { value: tex }, uA: { value: op || 1 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; ${fogV} void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform sampler2D uMap; uniform float uA, uTime; varying vec2 vUv; ${fogF}
    void main(){ vec4 t = texture2D(uMap, vUv); float scan = 0.82 + 0.18 * sin(vUv.y * 140.0 - uTime * 6.0); gl_FragColor = vec4(t.rgb * t.a * uA * scan * fogA(), 1.0); }`,
});

export function buildWorld(scene, tk) {
  const W = { group: new THREE.Group(), upd: [] };
  scene.add(W.group);
  const N = tk.N, fr = newFrame(), sp = { p: [0, 0, 0], n: [0, 0, 0] };
  const FLOOR = tk.ylo - 90; W.floorY = FLOOR;
  const H = Math.ceil(N / 256);
  // ---- road (chunks of 200 segments, so what is out of view is skipped)
  const roadMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uFlags: { value: flagTex(tk) }, uN: { value: N } }, U), vertexShader: roadVS, fragmentShader: roadFS.replace('${H}', H), side: THREE.DoubleSide, extensions: { derivatives: true } });
  const COLS = 17;
  for (let i0 = 0; i0 < N; i0 += 200) {
    const g = ribbon(tk, i0, Math.min(N, i0 + 200), COLS, k => (k / (COLS - 1) * 2 - 1) * K.RW, null, 1);
    const m = new THREE.Mesh(g, roadMat); W.group.add(m);
  }
  // the slab under the road: dark sides going down (not in the tube)
  const slabMat = new THREE.MeshBasicMaterial({ color: 0x07021a });
  // ---- rails: neon walls on both edges (not in the tube), with runner lights
  const railMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aUS; varying vec2 vUS; varying float vH; ${fogV} void main(){ vUS = aUS; vH = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUS; varying float vH; ${fogF}
      void main(){
        vec3 col = vUS.x < 0.0 ? vec3(1.0, 0.16, 0.62) : vec3(0.16, 0.9, 1.0);
        float top = smoothstep(0.8, 0.98, vH) * 1.1 + pow(1.0 - vH, 3.0) * 0.05;
        float run = pow(max(0.0, sin((vUS.y * 0.25 - uTime * 18.0))), 24.0);
        float grid = step(0.92, fract(vUS.y / 2.0)) * 0.25;
        vec3 c = col * (top + 0.025 + grid * 0.4) + vec3(1.0) * run * smoothstep(0.7, 1.0, vH) * 0.7;
        gl_FragColor = vec4(c * fogA(), 1.0);
      }`,
  });
  const runs = []; { let i = 0; while (i < N) { if (tk.T[i]) { i++; continue; } let j = i; while (j < N && !tk.T[j]) j++; runs.push([i, j]); i = j; } }
  for (const [a, b] of runs) for (let i0 = a; i0 < b; i0 += 200) {
    const i1 = Math.min(b, i0 + 200);
    for (const sd of [-1, 1]) {
      const g = ribbon(tk, i0, i1, 2, () => sd * K.RW * 1.0, k => k * 1.15, 1);
      const uv = new Float32Array(g.attributes.position.count * 2); for (let v = 0; v < g.attributes.position.count; v++) uv[v * 2 + 1] = v % 2;
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      W.group.add(new THREE.Mesh(g, railMat));
      // the slab's side
      const s = ribbon(tk, i0, i1, 2, () => sd * K.RW, k => -k * 2.2, 2);
      W.group.add(new THREE.Mesh(s, slabMat));
    }
    // underside
    const u = ribbon(tk, i0, i1, 2, k => (k ? 1 : -1) * K.RW, () => -2.2, 2);
    W.group.add(new THREE.Mesh(u, slabMat));
  }
  // ---- the tube: glass with a hex lattice, the walls beyond the road strip
  const tubeMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aUS; attribute float aK; varying vec2 vUS; varying float vK; ${fogV} void main(){ vUS = aUS; vK = aK; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUS; varying float vK; ${fogF}
      float line(float x, float w){ float d = fwidth(x); return 1.0 - smoothstep(w - d, w + d, abs(x)); }
      void main(){
        float a = vUS.x * ${(K.RW / K.TR).toFixed(5)}; // angle round the tube
        float s = vUS.y;
        // a hex lattice: three families of lines
        vec2 p = vec2(a * 9.0 / 3.14159 * 2.0, s / 3.0);
        float h = max(max(line(fract(p.x) - 0.5, 0.02), line(fract(p.x * 0.5 + p.y * 0.866) - 0.5, 0.02)), line(fract(-p.x * 0.5 + p.y * 0.866) - 0.5, 0.02));
        float ring = line(fract(s / 20.0) - 0.5, 0.004);
        float pulse = pow(max(0.0, sin(s * 0.08 - uTime * 10.0)), 16.0);
        vec3 c = vec3(0.004, 0.002, 0.012) + vec3(0.1, 0.5, 0.9) * h * 0.22 + vec3(1.0, 0.2, 0.7) * ring * 0.6 + vec3(0.4, 0.9, 1.0) * pulse * h * 0.6;
        gl_FragColor = vec4(c * fogA() * vK, 1.0);
      }`,
  });
  for (const [a, b] of tk.tubes) for (let i0 = a; i0 < b; i0 += 120) {
    const i1 = Math.min(b, i0 + 120);
    const TC = 25;
    for (const sd of [-1, 1]) {
      const g = ribbon(tk, i0, i1, TC, k => sd * (K.RW + (Math.PI * K.TR - K.RW) * k / (TC - 1)), null, 1, true);
      W.group.add(new THREE.Mesh(g, tubeMat));
    }
  }
  // ---- neon lines: structure under the road, pylons, arches, chevrons, the gate (one geometry each kind)
  const L = new Lines(), BAR = new Bars();
  const at = (z, a, h) => { frame(tk, z, fr); surface(fr, a, h, sp); return sp.p.slice(); };
  const sideCol = sd => sd < 0 ? PAL.magenta : PAL.cyan;
  // the truss under the road: two rails and braces every 6 segments
  for (const [a, b] of runs) {
    for (let i = a; i < b - 6; i += 6) {
      for (const sd of [-1, 1]) {
        L.add(at(i, sd * K.RW * 0.7, -3.4), at(i + 6, sd * K.RW * 0.7, -3.4), PAL.violet, 0.5);
        L.add(at(i, sd * K.RW * 0.7, -3.4), at(i + 6, sd * K.RW, -2.2), PAL.violet, 0.35);
      }
      L.add(at(i, -K.RW * 0.7, -3.4), at(i, K.RW * 0.7, -3.4), PAL.violet, 0.3);
      // the edge line of the road's top
      for (const sd of [-1, 1]) L.add(at(i, sd * K.RW, 1.15), at(i + 6, sd * K.RW, 1.15), sideCol(sd), 0.9);
    }
  }
  // rings of the tube and its mouths
  for (const [a, b] of tk.tubes) {
    for (const z of [a, b - 1]) {
      frame(tk, z, fr);
      const pts = []; for (let k = 0; k <= 32; k++) { const th = -Math.PI + k / 32 * Math.PI * 2; const fr2 = Object.assign({}, fr, { tb: 1 }); surface(fr2, th * K.TR, 0, sp); pts.push(sp.p.slice()); }
      for (let k = 0; k < 32; k++) BAR.add(pts[k], pts[k + 1], 0.18, PAL.magenta, 1.6);
      const pts2 = []; for (let k = 0; k <= 32; k++) { const th = -Math.PI + k / 32 * Math.PI * 2; const fr2 = Object.assign({}, fr, { tb: 1 }); surface(fr2, th * (K.TR + 1.6), -1.6, sp); pts2.push(sp.p.slice()); }
      for (let k = 0; k < 32; k++) BAR.add(pts2[k], pts2[k + 1], 0.12, PAL.cyan, 1.2);
    }
  }
  const signs = [];
  for (const o of tk.OBJ) {
    const z = o.i;
    if (o.k === 'tring') {
      // a ring of light round the tube every 20 segments (bright where the tube is fully round)
      frame(tk, z, fr); if (fr.tb < 0.9) continue;
      const pts = []; for (let k = 0; k <= 24; k++) { surface(fr, (-Math.PI + k / 24 * Math.PI * 2) * (K.TR + 0.25), 0, sp); pts.push(sp.p.slice()); }
      for (let k = 0; k < 24; k++) BAR.add(pts[k], pts[k + 1], 0.07, k % 2 ? PAL.cyan : PAL.violet, 1.1);
    } else if (o.k === 'pylon') {
      // a column from under the road down to the floor: wire box with rings
      const c = at(z, 0, -3.4), bw = 2.2;
      frame(tk, z, fr);
      const cx = c[0], cz = c[2], top = c[1], bot = FLOOR;
      const cor = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + (fr.r[0] * x + fr.t[0] * y) * bw, cz + (fr.r[2] * x + fr.t[2] * y) * bw]);
      for (let k = 0; k < 4; k++) { L.add([cor[k][0], top, cor[k][1]], [cor[k][0], bot, cor[k][1]], PAL.violet, 0.8); }
      for (let y = bot; y < top; y += 9) for (let k = 0; k < 4; k++) L.add([cor[k][0], y, cor[k][1]], [cor[(k + 1) % 4][0], y, cor[(k + 1) % 4][1]], PAL.violet, 0.45);
      BAR.add([cx, top, cz], [cx, bot, cz], 0.35, PAL.cyan, 0.35);
    } else if (o.k === 'arch' || o.k === 'gate' || o.k === 'dasharch') {
      // a hexagonal arch over the road
      const gate = o.k === 'gate', dashA = o.k === 'dasharch';
      const w = dashA ? K.RW * (o.w + 0.15) : K.RW * 1.25, hh = gate ? 13 : dashA ? 5 : 10, xo = dashA ? o.x * K.RW : 0;
      const pts = [[-w, 0], [-w, hh * 0.62], [-w * 0.6, hh], [w * 0.6, hh], [w, hh * 0.62], [w, 0]].map(([x, y]) => at(z, xo + x, y));
      const col = gate ? PAL.cyan : dashA ? PAL.gold : (z % 3 ? PAL.magenta : PAL.violet);
      for (let k = 0; k < pts.length - 1; k++) BAR.add(pts[k], pts[k + 1], gate ? 0.4 : 0.26, col, gate ? 1.8 : 1.4);
      // a second, offset frame of thin lines (the wire cage)
      const pts2 = [[-w - 1, 0], [-w - 1, hh * 0.62 + 0.5], [-w * 0.6 - 0.6, hh + 1], [w * 0.6 + 0.6, hh + 1], [w + 1, hh * 0.62 + 0.5], [w + 1, 0]].map(([x, y]) => at(z - 1.5, xo + x, y));
      L.poly(pts2, PAL.violet, 0.9);
      for (let k = 0; k < 6; k++) L.add(pts[k], pts2[k], PAL.violet, 0.5);
      if (gate) signs.push({ k: 'gate', z, w: w * 1.2, h: 3.2, y: hh - 3.6 });
    } else if (o.k === 'chev') {
      signs.push({ k: 'chev', z, x: o.x, s: o.x });
    } else if (o.k === 'sign') {
      signs.push({ k: 'sign', z, x: o.x, s: o.s });
    } else if (o.k === 'screen') {
      signs.push({ k: 'screen', z, x: o.x, f: o.f });
    }
  }
  const lineMat = fogLineMat(1);
  W.group.add(L.obj(lineMat));
  const barMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; varying vec3 vC; ${fogV} void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(vC * fogA(), 1.0); }`,
  });
  W.group.add(BAR.mesh(barMat));
  // ---- signs and screens: holograms on canvases
  const T = {
    chevL: labelTex(256, 128, (g, w, h) => chevrons(g, w, h, '#ff2a9e', -1)), chevR: labelTex(256, 128, (g, w, h) => chevrons(g, w, h, '#2ae6ff', 1)),
    gate: labelTex(1024, 128, (g, w, h) => { g.fillStyle = 'rgba(42,230,255,0.10)'; g.fillRect(0, 0, w, h); g.font = '600 76px Jura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8fbff'; g.shadowColor = '#2ae6ff'; g.shadowBlur = 18; g.fillText('Z E N I T H   ·   N E O N   S K Y L I N E', w / 2, h / 2 + 4); }),
  };
  const signTex = {};
  const SIGN_TXT = { crest: ['CREST', '▲'], dive: ['DIVE', '▼'], tube: ['TUBE', '◎'], wave: ['WAVES', '∿'] };
  for (const k in SIGN_TXT) signTex[k] = labelTex(512, 256, (g, w, h) => {
    g.strokeStyle = '#ffc03a'; g.lineWidth = 6; g.shadowColor = '#ffc03a'; g.shadowBlur = 16; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(255,192,58,0.10)'; g.fillRect(10, 10, w - 20, h - 20);
    g.font = '600 96px Jura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff4d8'; g.fillText(SIGN_TXT[k][0], w / 2, h / 2 - 20);
    g.font = '400 54px Jura, sans-serif'; g.fillText(SIGN_TXT[k][1], w / 2, h / 2 + 70);
  });
  const SCREENS = ['ZENITH GP', 'BURN · SIPHON · CHARGE', 'HYPERLANE 9', 'NEON SKYLINE'];
  const scrTex = SCREENS.map((s, i) => labelTex(512, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, i % 2 ? '#2a0a5a' : '#3a0638'); grd.addColorStop(1, '#06102a'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = i % 2 ? '#2ae6ff' : '#ff2a9e'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    g.font = '600 ' + (s.length > 12 ? 44 : 70) + 'px Jura, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.shadowColor = i % 2 ? '#2ae6ff' : '#ff2a9e'; g.shadowBlur = 20; g.fillText(s, w / 2, h / 2);
  }));
  const quadAt = (z, a, h0, w, hh, mat, face) => {
    // a panel standing on the course frame: across a, from height h0, w wide, hh tall; faces back along the course
    frame(tk, z, fr);
    const c = at(z, a, h0 + hh / 2);
    const geo = new THREE.PlaneGeometry(w, hh);
    const m = new THREE.Mesh(geo, mat);
    const R = new THREE.Vector3(...fr.r), Uv = new THREE.Vector3(0, 1, 0), Fw = new THREE.Vector3(...fr.t);
    if (face) { // turned toward the road's centre
      const toC = R.clone().multiplyScalar(-Math.sign(a));
      const right = new THREE.Vector3().crossVectors(Uv, toC).normalize();
      m.matrix.makeBasis(right, Uv, toC);
    } else m.matrix.makeBasis(R, Uv, Fw.clone().negate());
    m.matrix.setPosition(c[0], c[1], c[2]); m.matrixAutoUpdate = false;
    W.group.add(m);
    return m;
  };
  const chevMat = [holoMat(T.chevL, 1), holoMat(T.chevR, 1)];
  for (const s of signs) {
    if (s.k === 'chev') {
      // on the outside of a corner, facing the drivers coming (turned a little toward them)
      const sd = s.x > 0 ? 1 : -1;
      const m = quadAt(s.z, sd * (K.RW + 0.4), 1.4, 6, 3, chevMat[sd > 0 ? 0 : 1], false);
      void m;
    } else if (s.k === 'sign') {
      quadAt(s.z, s.x * (K.RW + 7), 4, 12, 6, holoMat(signTex[s.s], 1), false);
      const p0 = at(s.z, s.x * (K.RW + 7), 0), p1 = at(s.z, s.x * (K.RW + 7), 4);
      BAR.add(p0, p1, 0.15, PAL.gold, 1);
    } else if (s.k === 'screen') {
      quadAt(s.z, -(K.RW + 9), 3, 16, 8, holoMat(scrTex[(s.z / 30 | 0) % scrTex.length], 0.95), false);
    } else if (s.k === 'gate') {
      quadAt(s.z, 0, s.y, s.w * 2, s.h, holoMat(T.gate, 1), false);
    }
  }
  W.group.add(BAR.mesh(barMat));   // (the sign posts added above)
  // ---- the city: towers of light rising from the floor, crystals floating by the road
  buildCity(W, tk, FLOOR);
  // ---- the floor grid far below, following the camera
  const floorMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uCam: { value: new THREE.Vector3() } }, U), transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW; ${fogV} void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vec4 mv = viewMatrix * wp; ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uCam; varying vec3 vW; ${fogF}
      float grid(vec2 p, float w){ vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
      void main(){
        vec2 p = vW.xz;
        float g1 = grid(p / 24.0, 1.0), g2 = grid(p / 120.0, 1.6);
        float d = length(vW.xz - uCam.xz);
        float fade = 1.0 - smoothstep(300.0, 2600.0, d);
        float wave = 0.6 + 0.4 * sin(d * 0.02 - uTime * 3.0);
        vec3 c = vec3(0.5, 0.15, 0.9) * g1 * 0.35 + mix(vec3(1.0, 0.15, 0.6), vec3(0.15, 0.85, 1.0), 0.5 + 0.5 * sin(p.x * 0.002 + p.y * 0.0017)) * g2 * 0.75 * wave;
        gl_FragColor = vec4(c * fade, 1.0);
      }`,
    blending: THREE.AdditiveBlending,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.frustumCulled = false;
  scene.add(floor);
  // the floor's own dark (so the sky's glow does not show under the grid)
  const under = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshBasicMaterial({ color: 0x05010f })); under.rotation.x = -Math.PI / 2; under.position.y = FLOOR - 0.5; under.frustumCulled = false; scene.add(under);
  W.upd.push(cam => { floor.position.x = under.position.x = cam.position.x; floor.position.z = under.position.z = cam.position.z; floorMat.uniforms.uCam.value.copy(cam.position); });
  // ---- sky
  buildSky(W, scene, tk, FLOOR);
  // ---- data rain round the camera
  buildRain(W, scene, FLOOR);
  W.update = (cam, t) => { U.uTime.value = t; for (const f of W.upd) f(cam, t); };
  return W;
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

/* towers of light: dark glass boxes with a grid of bright edges; a few with lit window bands */
function buildCity(W, tk, FLOOR) {
  const fr = newFrame(), sp = { p: [0, 0, 0], n: [0, 0, 0] };
  const L = new Lines(), faces = [];
  const cols = [PAL.cyan, PAL.violet, PAL.magenta, new THREE.Color(0x5a8cff)];
  // nothing may stand in the road: a grid of the course's points to test against
  const HS = 32, hash = new Map();
  for (let i = 0; i < tk.N; i += 2) { const x = tk.P[i * 3], z = tk.P[i * 3 + 2], k = Math.floor(x / HS) + ',' + Math.floor(z / HS); (hash.get(k) || hash.set(k, []).get(k)).push(i); }
  const clear = (x, z, r, yTop) => {
    const gx = Math.floor(x / HS), gz = Math.floor(z / HS), n = Math.ceil((r + K.TR + 4) / HS);
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const i of hash.get((gx + a) + ',' + (gz + b)) || []) {
      if (Math.hypot(tk.P[i * 3] - x, tk.P[i * 3 + 2] - z) < r + K.TR + 4 && yTop > tk.P[i * 3 + 1] - 6) return false;
    }
    return true;
  };
  W.clear = clear;
  const put = (cx, cz, bw, bd, top, ci, rot) => {
    if (!clear(cx, cz, Math.hypot(bw, bd), top)) return;
    const c = Math.cos(rot), s = Math.sin(rot);
    const cor = [[-bw, -bd], [bw, -bd], [bw, bd], [-bw, bd]].map(([x, y]) => [cx + x * c - y * s, cz + x * s + y * c]);
    const col = cols[ci % cols.length];
    for (let k = 0; k < 4; k++) L.add([cor[k][0], FLOOR, cor[k][1]], [cor[k][0], top, cor[k][1]], col, 0.95);
    const step = 8;
    for (let y = FLOOR + step; y <= top; y += step) for (let k = 0; k < 4; k++) L.add([cor[k][0], y, cor[k][1]], [cor[(k + 1) % 4][0], y, cor[(k + 1) % 4][1]], col, y + step > top ? 1 : 0.32);
    // vertical mullions on the broad sides
    for (const [p, q] of [[0, 1], [3, 2]]) for (let f = 0.25; f < 1; f += 0.25) {
      const x = cor[p][0] + (cor[q][0] - cor[p][0]) * f, z = cor[p][1] + (cor[q][1] - cor[p][1]) * f; L.add([x, FLOOR, z], [x, top, z], col, 0.18);
    }
    faces.push({ cx, cz, bw, bd, top, rot, ci });
  };
  for (const o of tk.OBJ) {
    if (o.k !== 'tower') continue;
    frame(tk, o.i, fr); surface(fr, o.x * K.RW, 0, sp);
    const bw = 5 + (o.v * 3 + (o.i % 5)) * 1.2, bd = 5 + ((o.i * 7) % 6) * 1.3;
    const top = sp.p[1] + o.h - 55;
    put(sp.p[0], sp.p[2], bw, bd, top, o.v + (o.i % 3), Math.atan2(fr.t[0], fr.t[2]));
  }
  // an outer ring of tall far towers so the horizon is never empty
  const cx = (tk.box[0] + tk.box[1]) / 2, cz = -(tk.box[2] + tk.box[3]) / 2;
  const R0 = Math.max(tk.box[1] - tk.box[0], tk.box[3] - tk.box[2]) * 0.62 + 200;
  for (let k = 0; k < 70; k++) {
    const a = k / 70 * Math.PI * 2 + (k % 3) * 0.02, r = R0 + ((k * 37) % 9) * 40;
    put(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 14 + (k % 4) * 6, 14 + ((k * 5) % 3) * 6, tk.yhi + 40 + ((k * 53) % 7) * 30, k, a);
  }
  W.group.add(L.obj(fogLineMat(1)));
  // the dark glass of the towers (one instanced box)
  const box = new THREE.BoxGeometry(2, 1, 2); box.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(box, new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: true,
    vertexShader: `varying vec3 vL; ${fogV} void main(){ vL = position; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; varying vec3 vL; ${fogF} void main(){ vec3 c = vec3(0.006, 0.002, 0.02) + vec3(0.03, 0.006, 0.06) * vL.y; gl_FragColor = vec4(fogMix(c), 0.88); }`,
  }), faces.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  faces.forEach((f, k) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -f.rot); m4.compose(new THREE.Vector3(f.cx, FLOOR, f.cz), q, new THREE.Vector3(f.bw, f.top - FLOOR, f.bd)); im.setMatrixAt(k, m4); });
  im.frustumCulled = false;
  W.group.add(im);
  // crystals floating beside the road: icosahedra, dark faces with neon edges, turning slowly
  const ico = new THREE.IcosahedronGeometry(1, 0), edges = new THREE.EdgesGeometry(ico);
  const crys = tk.OBJ.filter(o => o.k === 'crystal');
  const cmat = new THREE.MeshStandardMaterial({ color: 0x1a0a3a, metalness: 0.4, roughness: 0.3, flatShading: true, emissive: 0x12042a });
  const eg = new THREE.InstancedBufferGeometry().copy(edges); eg.instanceCount = crys.length;
  const offs = new Float32Array(crys.length * 4), ccol = new Float32Array(crys.length * 3);
  crys.forEach((o, k) => {
    frame(tk, o.i, fr); surface(fr, o.x * K.RW * 1.6, 8 + (o.i % 7) * 2, sp);
    if (!clear(sp.p[0], sp.p[2], 6, sp.p[1] + 6)) sp.p[1] = -9999;   // (hidden far below)
    const s = 2.2 + (o.i % 4) * 0.9; offs.set([sp.p[0], sp.p[1], sp.p[2], s], k * 4);
    const c = cols[o.v]; ccol.set([c.r, c.g, c.b], k * 3);
  });
  eg.setAttribute('aOff', new THREE.InstancedBufferAttribute(offs, 4)); eg.setAttribute('aCol', new THREE.InstancedBufferAttribute(ccol, 3));
  const rot = `float a = uTime * 0.6 + aOff.x * 0.01; mat3 R = mat3(cos(a),0.0,-sin(a), 0.0,1.0,0.0, sin(a),0.0,cos(a)); float b = uTime * 0.37 + aOff.z * 0.013; R = R * mat3(1.0,0.0,0.0, 0.0,cos(b),sin(b), 0.0,-sin(b),cos(b));`;
  const ce = new THREE.LineSegments(eg, new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aOff; attribute vec3 aCol; varying vec3 vC; uniform float uTime; ${fogV} void main(){ ${rot} vC = aCol; vec3 p = R * position * aOff.w * 1.04 + aOff.xyz; vec4 mv = viewMatrix * vec4(p,1.0); ${fogVm} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; ${fogF} void main(){ gl_FragColor = vec4(vC * 1.3 * fogA(), 1.0); }`,
  }));
  ce.frustumCulled = false; W.group.add(ce);
  // the faces turn with the edges: the same rotation in the instanced mesh's shader
  cmat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = 'attribute vec4 aOff; uniform float uTime;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n ${rot} objectNormal = R * objectNormal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = R * position * aOff.w + aOff.xyz;`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;');
  };
  const cg = new THREE.InstancedBufferGeometry().copy(ico); cg.instanceCount = crys.length;
  cg.setAttribute('aOff', new THREE.InstancedBufferAttribute(offs, 4));
  const cm = new THREE.Mesh(cg, cmat); cm.frustumCulled = false; W.group.add(cm);
}

/* the sky: a deep violet dome, a burning horizon band, a ringed giant and stars; it rides with the camera */
function buildSky(W, scene, tk, FLOOR) {
  const g = new THREE.Group(); scene.add(g);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float y = vD.y;
        vec3 top = vec3(0.02, 0.005, 0.06), mid = vec3(0.13, 0.02, 0.26), hor = vec3(1.0, 0.18, 0.55), low = vec3(0.05, 0.01, 0.12);
        vec3 c = mix(mid, top, smoothstep(0.05, 0.7, y));
        float band = exp(-pow((y + 0.02) / 0.07, 2.0));
        c += hor * band * 0.55 + vec3(1.0, 0.5, 0.25) * exp(-pow((y + 0.01) / 0.02, 2.0)) * 0.35;
        c = mix(c, low, smoothstep(0.0, -0.25, y));
        // stars
        vec2 sp = vec2(atan(vD.z, vD.x) * 220.0, y * 220.0); vec2 cell = floor(sp); float st = h(cell);
        float tw = 0.6 + 0.4 * sin(uTime * 2.0 + st * 40.0);
        c += vec3(0.8, 0.85, 1.0) * step(0.9965, st) * smoothstep(0.08, 0.3, y) * tw * (1.0 - length(fract(sp) - 0.5) * 1.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  dome.frustumCulled = false; g.add(dome);
  // the ringed giant low in the sky (polygon body, wire lattice, a ring of light)
  const planet = new THREE.Group(); g.add(planet);
  const pb = new THREE.Mesh(new THREE.IcosahedronGeometry(420, 2), new THREE.MeshBasicMaterial({ color: 0x14052e }));
  const pw = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(424, 2)), new THREE.LineBasicMaterial({ color: 0x8a4dff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  const ringG = new THREE.RingGeometry(560, 900, 96, 1);
  const ring = new THREE.Mesh(ringG, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vP; void main(){ float r = length(vP); float b = sin(r * 0.09) * 0.5 + 0.5; b *= smoothstep(560.0, 620.0, r) * (1.0 - smoothstep(820.0, 900.0, r));
      float lines = step(0.96, fract(r / 18.0)); vec3 c = mix(vec3(1.0, 0.2, 0.65), vec3(0.2, 0.85, 1.0), smoothstep(600.0, 880.0, r)); gl_FragColor = vec4(c * (b * 0.35 + lines * 0.6), 1.0); }`,
  }));
  ring.rotation.x = Math.PI / 2 - 0.32; ring.rotation.y = 0.25;
  planet.add(pb, pw, ring);
  planet.position.set(-1500, 620, -2600);
  planet.lookAt(0, 0, 0);
  // a sun of stripes setting into the horizon on the other side (the cyberspace's dawn)
  const sun = new THREE.Mesh(new THREE.CircleGeometry(520, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 520.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vP; void main(){ float y = vP.y; vec3 c = mix(vec3(1.0, 0.12, 0.5), vec3(1.0, 0.78, 0.3), smoothstep(-0.6, 0.8, y));
      float gap = y < 0.25 ? step(0.5 + 0.35 * (0.25 - y), fract(y * 9.0 - uTime * 0.3)) : 1.0; float edge = 1.0 - smoothstep(0.96, 1.0, length(vP));
      gl_FragColor = vec4(c * gap * edge * 0.9, 1.0); }`,
  }));
  sun.position.set(2600, 140, 1600); sun.lookAt(0, 140, 0);
  g.add(sun);
  W.upd.push(cam => { g.position.copy(cam.position); planet.rotation.z += 0.0002; });
}

/* data rain: thin falling lines round the camera (COMET OUTBURST's rain, in 3D) */
function buildRain(W, scene, FLOOR) {
  const n = 420, pos = new Float32Array(n * 6), col = new Float32Array(n * 6), seed = [];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 700, len = 6 + Math.random() * 26;
    seed.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: Math.random() * 260, len, v: 0.6 + Math.random() * 1.4 });
    const c = Math.random() < 0.6 ? PAL.cyan : Math.random() < 0.5 ? PAL.magenta : PAL.violet, k2 = 0.35 + Math.random() * 0.5;
    col.set([c.r * k2, c.g * k2, c.b * k2, 0, 0, 0], k * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.LineSegments(g, fogLineMat(1)); m.frustumCulled = false; scene.add(m);
  let last = 0;
  W.upd.push((cam, t) => {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    const cx = cam.position.x, cz = cam.position.z, base = FLOOR;
    for (let k = 0; k < n; k++) {
      const s = seed[k]; s.y -= s.v * 60 * dt * 1.4; if (s.y < 0) s.y += 260;
      const x = cx + s.x, z = cz + s.z, y = base + s.y;
      pos[k * 6] = x; pos[k * 6 + 1] = y + s.len; pos[k * 6 + 2] = z; pos[k * 6 + 3] = x; pos[k * 6 + 4] = y; pos[k * 6 + 5] = z;
    }
    g.attributes.position.needsUpdate = true;
  });
}
