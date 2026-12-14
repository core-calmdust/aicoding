/* ZENITH — the course (claude/zenith-spec.md §3).
   One segment is one world unit long; the road is 2·RW wide; a tube section curls the road up into a glass tube of
   radius TR (its floor is the road, the whole inside can be driven). The play runs on (z along, x across) like any
   racing game on a ribbon; the 3D frame of every segment (where it is, which way is forward / right / up, the bank)
   is built here once, and the renderer and the camera read it. Nothing here changes while a race runs. */
export const K = { RW: 8, TR: 9, CARW: 2.4, CARL: 4.2, BLEND: 26 };
export const F_PIT = 1, F_DASH = 2, F_JUMP = 4, F_LINE = 8, F_TUBE_DASH = 16;

// one lap of NEON SKYLINE: a highway high over a city of light. c = the turn over the section in degrees (right +),
// h = the climb, tube = a glass tube between the towers. Parts of a section: at = segment from its start, n = how long,
// x0..x1 = across the road (-1 left … 1 right).
const NEON_SKYLINE = {
  id: 'skyline', name: 'NEON SKYLINE', y0: 40,
  sec: [
    { n: 420, c: 0, h: 0, pit: [60, 300, 0.42, 1], line: 30, stand: 1, arch: [130, 230, 330] },
    { n: 260, c: 90, h: 6 },
    { n: 120, c: 0, h: 10, sign: 'crest' },
    { n: 220, c: 0, h: -34, sign: 'dive', city: 1 },
    { n: 300, c: 150, h: 8, chev: 1, city: 1 },
    { n: 200, c: 0, h: 0, dash: [[40, 6, -0.25, 0.25], [120, 6, -0.85, -0.35], [150, 6, 0.35, 0.85]], arch: [10, 90, 170] },
    { n: 160, c: -45, h: 8, chev: 1 },
    { n: 160, c: 60, h: -8, chev: 1 },
    { n: 160, c: -45, h: 6, chev: 1 },
    { n: 80, c: 0, h: 0, sign: 'tube' },
    { n: 200, c: -30, h: -6, tube: 1 },
    { n: 240, c: 90, h: 0, tube: 1 },
    { n: 200, c: -30, h: 6, tube: 1, dashT: [150, 8] },
    { n: 160, c: 0, h: 0, jump: [96, 5, -0.5, 0.5], arch: [20, 60] },
    { n: 360, c: 120, h: -12, chev: 1, city: 1 },
    { n: 120, c: 0, h: 7, sign: 'wave' }, { n: 120, c: 0, h: -7 }, { n: 120, c: 0, h: 7 }, { n: 120, c: 0, h: -7 },
    { n: 220, c: -60, h: 10, chev: 1 },
    { n: 240, c: 60, h: 0, chev: 1 },
  ],
};

function build(def) {
  const S = def.sec.map(s => Object.assign({}, s));
  // the climbs must come back to where they started, the turns must make one whole circle
  let hsum = 0; for (const s of S) hsum += s.h; S[S.length - 1].h -= hsum;
  let csum = 0; for (const s of S) csum += s.c; const cs = 360 / csum;
  const N = S.reduce((a, s) => a + s.n, 0);
  const A = n => new Float32Array(n);
  const C = A(N), Y = A(N + 1), B = A(N), HD = A(N + 1), WX = A(N + 1), WZ = A(N + 1), T = new Uint8Array(N), FL = new Uint8Array(N),
    FX0 = A(N), FX1 = A(N), LINE = A(N), YC = A(N), YS = A(N), SEC = new Uint16Array(N), TB = A(N);
  const OBJ = [];
  const put = (i, o) => { o.i = ((i % N) + N) % N; OBJ.push(o); };
  let i0 = 0, y = def.y0;
  S.forEach((s, si) => {
    const turn = s.c * cs * Math.PI / 180, n = s.n;
    // the turn eases in over the first quarter and out over the last: the curve per segment is a trapezoid
    const ein = Math.max(1, Math.floor(n * 0.25)), area = n - ein;
    for (let j = 0; j < n; j++) {
      const i = i0 + j;
      const k = j < ein ? (j + 0.5) / ein : j >= n - ein ? (n - j - 0.5) / ein : 1;
      C[i] = turn / area * k;
      Y[i] = y + s.h * (1 - Math.cos(Math.PI * j / n)) / 2;
      T[i] = s.tube ? 1 : 0; SEC[i] = si;
    }
    const fl = (arr, bit) => {
      if (!arr) return;
      const list = Array.isArray(arr[0]) ? arr : [arr];
      for (const [at, len, x0, x1] of list) for (let j = at; j < at + len && j < n; j++) { const i = i0 + j; FL[i] |= bit; FX0[i] = x0; FX1[i] = x1; }
    };
    fl(s.pit, F_PIT); fl(s.dash, F_DASH); fl(s.jump, F_JUMP);
    if (s.dashT) for (let j = s.dashT[0]; j < s.dashT[0] + s.dashT[1]; j++) { FL[i0 + j] |= F_TUBE_DASH; FX0[i0 + j] = -0.3; FX1[i0 + j] = 0.3; }
    if (s.line != null) { FL[i0 + s.line] |= F_LINE; put(i0 + s.line, { k: 'gate' }); }
    // the scenery: posts along both sides, chevrons on the outside of a corner, signs, the towers of the city
    if (!s.tube) {
      if (s.chev && s.c) for (let j = Math.floor(n * 0.2); j < n * 0.85; j += 12) put(i0 + j, { k: 'chev', x: s.c > 0 ? -1 : 1 });
      for (let j = 30; j < n; j += 60) put(i0 + j, { k: 'pylon' });
      if (s.sign) put(i0 + 6, { k: 'sign', s: s.sign, x: si % 2 ? 1 : -1 });
      if (s.stand) for (let j = 90; j < 300; j += 30) put(i0 + j, { k: 'screen', x: -1, f: (j / 30) & 1 });
      if (s.arch) for (const j of s.arch) put(i0 + j, { k: 'arch' });
      for (let j = 20; j < n; j += s.city ? 22 : 40) {
        const side = ((j * 7 + si) % 3) - 1 || 1;
        put(i0 + j, { k: 'tower', x: side * (3.2 + ((j * 13 + si * 5) % 11) * 0.9), h: 30 + ((j * 31 + si * 11) % 70), v: (j + si) % 4 });
      }
      for (let j = 17; j < n; j += 53) put(i0 + j, { k: 'crystal', x: (((j * 17 + si * 3) % 2) ? 1 : -1) * (2.2 + ((j * 11) % 7) * 0.5), v: (j + si) % 3 });
      if (s.dash) for (const d of (Array.isArray(s.dash[0]) ? s.dash : [s.dash])) put(i0 + d[0], { k: 'dasharch', x: (d[2] + d[3]) / 2, w: (d[3] - d[2]) / 2 });
    } else {
      for (let j = 6; j < n; j += 20) put(i0 + j, { k: 'tring' });
    }
    y += s.h; i0 += n;
  });
  Y[N] = Y[0];
  // heading and the place on the ground; the small miss in closing the loop is spread out
  let hd = 0, wx = 0, wz = 0;
  for (let i = 0; i < N; i++) { HD[i] = hd; WX[i] = wx; WZ[i] = wz; wx += Math.sin(hd + C[i] / 2); wz += Math.cos(hd + C[i] / 2); hd += C[i]; }
  HD[N] = hd; const ex = wx, ez = wz;
  for (let i = 0; i <= N; i++) { WX[i] -= ex * i / N; WZ[i] -= ez * i / N; }
  WX[N] = WX[0]; WZ[N] = WZ[0];
  for (let i = 0; i < N; i++) {
    const a = Y[(i - 1 + N) % N], b = Y[i], c2 = Y[(i + 1) % N];
    YC[i] = (a - 2 * b + c2); YS[i] = (c2 - a) / 2;
  }
  // bank: the road leans into a turn (smoothed so it rolls in and out); none inside the tube
  const raw = A(N); for (let i = 0; i < N; i++) raw[i] = T[i] ? 0 : Math.max(-0.2, Math.min(0.2, C[i] * 20));
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -24; j <= 24; j++) s += raw[(i + j + N) % N]; B[i] = s / 49; }
  // the tube's curl: the road rolls up into the tube over BLEND segments at each end
  for (let i = 0; i < N; i++) {
    if (!T[i]) continue;
    let a = 0, b = 0; while (a < K.BLEND && T[(i - a - 1 + N) % N]) a++; while (b < K.BLEND && T[(i + b + 1) % N]) b++;
    const k = Math.min(a + 0.5, b + 0.5, K.BLEND) / K.BLEND; TB[i] = k * k * (3 - 2 * k);
  }
  // the racing line: wide before a turn, the inside at its middle
  for (let i = 0; i < N; i++) {
    let s = 0; for (let j = 0; j < 90; j++) s += C[(i + j) % N] * (j < 30 ? -0.6 : 1);
    LINE[i] = Math.max(-0.62, Math.min(0.62, s * 7));
  }
  const sm = A(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -15; j <= 15; j++) s += LINE[(i + j + N) % N]; sm[i] = s / 31; } LINE.set(sm);
  // the 3D frame of every segment. World: x = WX, y = Y, z = −WZ (right-handed, y up)
  const P = A(N * 3), TF = A(N * 3), RT = A(N * 3), UP = A(N * 3);
  for (let i = 0; i < N; i++) { P[i * 3] = WX[i]; P[i * 3 + 1] = Y[i]; P[i * 3 + 2] = -WZ[i]; }
  for (let i = 0; i < N; i++) {
    const a = ((i - 1 + N) % N) * 3, b = ((i + 1) % N) * 3;
    let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    // right = forward × up(world), then the bank rolls right and up about forward
    let rx = -tz, rz = tx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; let ry = 0;
    let ux = ry * tz - rz * ty, uy = rz * tx - rx * tz, uz = rx * ty - ry * tx;
    const bk = B[i], cb = Math.cos(bk), sb = Math.sin(bk);
    const rx2 = rx * cb - ux * sb, ry2 = ry * cb - uy * sb, rz2 = rz * cb - uz * sb;
    const ux2 = ux * cb + rx * sb, uy2 = uy * cb + ry * sb, uz2 = uz * cb + rz * sb;
    TF.set([tx, ty, tz], i * 3); RT.set([rx2, ry2, rz2], i * 3); UP.set([ux2, uy2, uz2], i * 3);
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, WX[i]); x1 = Math.max(x1, WX[i]); z0 = Math.min(z0, WZ[i]); z1 = Math.max(z1, WZ[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  const tubes = []; for (let i = 0; i < N; i++) if (T[i] && !T[(i - 1 + N) % N]) { let j = i; while (T[j % N]) j++; tubes.push([i, j]); }
  return { def, name: def.name, N, C, Y, B, HD, WX, WZ, T, TB, FL, FX0, FX1, LINE, YC, YS, SEC, OBJ, P, TF, RT, UP, tubes,
    box: [x0, x1, z0, z1], ylo: y0, yhi: y1, startLine: FL.indexOf(F_LINE) };
}

export const COURSES = [build(NEON_SKYLINE)];
export const wrap = (z, N) => ((z % N) + N) % N;
export const yAt = (tk, z) => { const N = tk.N; z = wrap(z, N); const i = Math.floor(z), f = z - i; return tk.Y[i] + (tk.Y[(i + 1) % N] - tk.Y[i]) * f; };

/* The frame at a place along the course (interpolated between segments): o.p position of the centre line, o.t forward,
   o.r right, o.u up, o.tb the tube's curl (0 flat … 1 round), o.tube inside a tube. */
export function frame(tk, z, o) {
  const N = tk.N; z = wrap(z, N); const i = Math.floor(z), f = z - i, j = (i + 1) % N, a = i * 3, b = j * 3;
  const L = (arr, k) => arr[a + k] + (arr[b + k] - arr[a + k]) * f;
  o.p[0] = L(tk.P, 0); o.p[1] = L(tk.P, 1); o.p[2] = L(tk.P, 2);
  // across the seam of the loop the positions jump back to the start: use the segment's own direction instead
  if (j === 0) { o.p[0] = tk.P[a] + tk.TF[a] * f; o.p[1] = tk.P[a + 1] + tk.TF[a + 1] * f; o.p[2] = tk.P[a + 2] + tk.TF[a + 2] * f; }
  for (const [arr, v] of [[tk.TF, o.t], [tk.RT, o.r], [tk.UP, o.u]]) {
    let x = L(arr, 0), y = L(arr, 1), w = L(arr, 2); const l = Math.hypot(x, y, w) || 1; v[0] = x / l; v[1] = y / l; v[2] = w / l;
  }
  o.tb = tk.TB[i] + (tk.TB[j] - tk.TB[i]) * f; o.tube = !!tk.T[i];
  return o;
}
export const newFrame = () => ({ p: [0, 0, 0], t: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0], tb: 0, tube: false });

/* A point on the driving surface: a = the distance across from the centre (world units; on a tube it is the arc,
   so a / TR is the angle round the tube). Writes the point to out.p and the surface's up (toward the tube's centre) to out.n. */
export function surface(fr, a, h, out) {
  const k = fr.tb, TR = K.TR;
  let px = fr.r[0] * a, py = fr.r[1] * a, pz = fr.r[2] * a, nx = fr.u[0], ny = fr.u[1], nz = fr.u[2];
  if (k > 0) {
    const th = a / TR, s = Math.sin(th), c = Math.cos(th);
    // on the round tube: centre (up TR) + (right·sin − up·cos)·TR
    const qx = fr.r[0] * s * TR + fr.u[0] * (1 - c) * TR, qy = fr.r[1] * s * TR + fr.u[1] * (1 - c) * TR, qz = fr.r[2] * s * TR + fr.u[2] * (1 - c) * TR;
    const mx = -fr.r[0] * s + fr.u[0] * c, my = -fr.r[1] * s + fr.u[1] * c, mz = -fr.r[2] * s + fr.u[2] * c;
    px += (qx - px) * k; py += (qy - py) * k; pz += (qz - pz) * k;
    nx += (mx - nx) * k; ny += (my - ny) * k; nz += (mz - nz) * k; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
  }
  out.p[0] = fr.p[0] + px + nx * h; out.p[1] = fr.p[1] + py + ny * h; out.p[2] = fr.p[2] + pz + nz * h;
  out.n[0] = nx; out.n[1] = ny; out.n[2] = nz;
  return out;
}
