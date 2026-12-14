/* ZENITH GP — the course: sections → per-segment arrays (claude/bitbox-zenith-spec.md §3).
   One segment is one world unit long. The road is 2·RW wide; a tube section wraps the road into a glass tube of radius
   TR (its floor is the road; the whole inside can be driven). Every array is built once at load; nothing here changes
   while a race runs. */
(function () {
'use strict';
const K = { RW: 8, TR: 9, RAIL: 1.1, DECK: 2.6, CARW: 2.4, CARL: 4.2 };
// one lap of NEON SKYLINE (a highway high over the city at dusk). c = the turn over the section in degrees (right +),
// h = the climb, tube = a glass tube between the towers. Flags on parts of a section: at = segment from its start, n = how long,
// x0..x1 = across the road (-1 left … 1 right).
const NEON_SKYLINE = {
  id: 'bay', name: 'NEON SKYLINE', y0: 40,
  sec: [
    { n: 420, c: 0, h: 0, pit: [60, 300, 0.42, 1], line: 30, lamps: 1, stand: 1, arch: [130, 230, 330] },
    { n: 260, c: 90, h: 6, lamps: 1 },
    { n: 120, c: 0, h: 10, sign: 'crest' },
    { n: 220, c: 0, h: -34, sign: 'dive', city: 1 },
    { n: 300, c: 150, h: 8, chev: 1, city: 1 },
    { n: 200, c: 0, h: 0, dash: [[40, 6, -0.25, 0.25], [120, 6, -0.85, -0.35], [150, 6, 0.35, 0.85]], lamps: 1, arch: [10, 90, 170] },
    { n: 160, c: -45, h: 8, chev: 1 },
    { n: 160, c: 60, h: -8, chev: 1 },
    { n: 160, c: -45, h: 6, chev: 1 },
    { n: 80, c: 0, h: 0, lamps: 1, sign: 'tube' },
    { n: 200, c: -30, h: -6, tube: 1 },
    { n: 240, c: 90, h: 0, tube: 1 },
    { n: 200, c: -30, h: 6, tube: 1, dashT: [150, 8] },
    { n: 160, c: 0, h: 0, jump: [96, 5, -0.5, 0.5], lamps: 1, arch: [20, 60] },
    { n: 360, c: 120, h: -12, chev: 1, city: 1 },
    { n: 120, c: 0, h: 7, sign: 'wave' }, { n: 120, c: 0, h: -7 }, { n: 120, c: 0, h: 7 }, { n: 120, c: 0, h: -7 },
    { n: 220, c: -60, h: 10, chev: 1 },
    { n: 240, c: 60, h: 0, chev: 1, lamps: 1 },
  ],
};
// flag bits
const F_PIT = 1, F_DASH = 2, F_JUMP = 4, F_LINE = 8, F_TUBE_DASH = 16;

function build(def) {
  const S = def.sec;
  // the climbs must come back to where they started, the turns must make one whole circle
  let hsum = 0; for (const s of S) hsum += s.h; S[S.length - 1].h -= hsum;
  let csum = 0; for (const s of S) csum += s.c; const cs = 360 / csum;
  const N = S.reduce((a, s) => a + s.n, 0);
  const A = n => new Float32Array(n);
  const C = A(N), Y = A(N + 1), B = A(N), HD = A(N + 1), WX = A(N + 1), WZ = A(N + 1), T = new Uint8Array(N), FL = new Uint8Array(N),
    FX0 = A(N), FX1 = A(N), LINE = A(N), YC = A(N), YS = A(N), SEC = new Uint16Array(N);
  const OBJ = Array.from({ length: N }, () => null);
  const put = (i, o) => { i = ((i % N) + N) % N; (OBJ[i] || (OBJ[i] = [])).push(o); };
  let i0 = 0, y = def.y0;
  S.forEach((s, si) => {
    const turn = s.c * cs * Math.PI / 180, n = s.n;
    // the turn eases in over the first quarter and out over the last: the curve per segment is a trapezoid
    const ein = Math.max(1, Math.floor(n * 0.25)), area = n - ein;   // trapezoid area in "full" segments
    for (let j = 0; j < n; j++) {
      const i = i0 + j;
      const k = j < ein ? (j + 0.5) / ein : j >= n - ein ? (n - j - 0.5) / ein : 1;
      C[i] = turn / area * k;
      Y[i] = y + s.h * (1 - Math.cos(Math.PI * j / n)) / 2;
      T[i] = s.tube ? 1 : 0; SEC[i] = si;
    }
    const fl = (arr, bit) => { if (!arr) return; const list = Array.isArray(arr[0]) ? arr : [arr]; for (const [at, len, x0, x1] of list) for (let j = at; j < at + len && j < n; j++) { const i = i0 + j; FL[i] |= bit; FX0[i] = x0; FX1[i] = x1; } };
    fl(s.pit, F_PIT); fl(s.dash, F_DASH); fl(s.jump, F_JUMP);
    if (s.dashT) for (let j = s.dashT[0]; j < s.dashT[0] + s.dashT[1]; j++) { FL[i0 + j] |= F_TUBE_DASH; FX0[i0 + j] = -0.3; FX1[i0 + j] = 0.3; }
    if (s.line != null) { FL[i0 + s.line] |= F_LINE; put(i0 + s.line, { k: 'gate' }); }
    // the scenery: lamps on both sides, chevrons on the outside of a corner, signs, the city towers out in the bay
    if (!s.tube) {
      for (let j = 8; j < n; j += 16) {
        if (s.lamps || s.chev) { put(i0 + j, { k: 'lamp', x: -1.18 }); put(i0 + j, { k: 'lamp', x: 1.18 }); }
        else if (j % 32 === 8) { put(i0 + j, { k: 'post', x: -1.16 }); put(i0 + j, { k: 'post', x: 1.16 }); }
      }
      if (s.chev && s.c) for (let j = Math.floor(n * 0.2); j < n * 0.85; j += 10) put(i0 + j, { k: 'chev', x: s.c > 0 ? -1.2 : 1.2, f: s.c > 0 ? 1 : 0 });
      for (let j = 12; j < n; j += 24) put(i0 + j, { k: 'pillar' });
      if (s.sign) put(i0 + 6, { k: 'sign', s: s.sign, x: si % 2 ? 1.5 : -1.5 });
      if (s.stand) for (let j = 90; j < 300; j += 30) put(i0 + j, { k: 'screen', x: -1.75, f: (j / 30) & 1 });
      if (s.arch) for (const j of s.arch) put(i0 + j, { k: 'arch' });
      // the towers rise out of the city on both sides (thicker where a section is marked city)
      for (let j = 20; j < n; j += s.city ? 30 : 58) { const side = ((j * 7 + si) % 3) - 1 || 1; put(i0 + j, { k: 'tower', x: side * (4 + ((j * 13 + si * 5) % 9)), h: 18 + ((j * 31 + si * 11) % 26), v: (j + si) % 3 }); }
      for (let j = 17; j < n; j += 41) put(i0 + j, { k: 'buoy', x: (((j * 17 + si * 3) % 2) ? 1 : -1) * (3 + ((j * 11) % 7)) });
      if (s.dash) for (const d of (Array.isArray(s.dash[0]) ? s.dash : [s.dash])) put(i0 + d[0], { k: 'dasharch', x: (d[2] + d[3]) / 2 });
    } else {
      for (let j = 6; j < n; j += 20) put(i0 + j, { k: 'tpillar' });
    }
    y += s.h; i0 += n;
  });
  Y[N] = Y[0];
  // heading and world position (for the sea, the sun and the map); the small miss in closing the loop is spread out
  let hd = 0, wx = 0, wz = 0;
  for (let i = 0; i < N; i++) { HD[i] = hd; WX[i] = wx; WZ[i] = wz; wx += Math.sin(hd + C[i] / 2); wz += Math.cos(hd + C[i] / 2); hd += C[i]; }
  HD[N] = hd; const ex = wx, ez = wz;
  for (let i = 0; i <= N; i++) { WX[i] -= ex * i / N; WZ[i] -= ez * i / N; }
  WX[N] = WX[0]; WZ[N] = WZ[0];
  for (let i = 0; i < N; i++) {
    const a = Y[(i - 1 + N) % N], b = Y[i], c2 = Y[(i + 1) % N];
    YC[i] = (a - 2 * b + c2); YS[i] = (c2 - a) / 2;
    B[i] = 0;
  }
  // bank: the road leans into a turn (smoothed so it rolls in and out); none inside the tube
  const raw = A(N); for (let i = 0; i < N; i++) raw[i] = T[i] ? 0 : Math.max(-0.16, Math.min(0.16, C[i] * 17));
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -20; j <= 20; j++) s += raw[(i + j + N) % N]; B[i] = s / 41; }
  // the racing line: wide before a turn, the inside at its middle (a look ahead over the curve to come)
  for (let i = 0; i < N; i++) {
    let s = 0; for (let j = 0; j < 90; j++) s += C[(i + j) % N] * (j < 30 ? -0.6 : 1);
    LINE[i] = Math.max(-0.62, Math.min(0.62, s * 7));
  }
  const sm = A(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -15; j <= 15; j++) s += LINE[(i + j + N) % N]; sm[i] = s / 31; } LINE.set(sm);
  // the map: the loop squeezed into a box
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, WX[i]); x1 = Math.max(x1, WX[i]); z0 = Math.min(z0, WZ[i]); z1 = Math.max(z1, WZ[i]); }
  // tube ranges (start, end) for the renderer
  const tubes = []; for (let i = 0; i < N; i++) if (T[i] && !T[(i - 1 + N) % N]) { let j = i; while (T[j % N]) j++; tubes.push([i, j]); }
  return { def, N, C, Y, B, HD, WX, WZ, T, FL, FX0, FX1, LINE, YC, YS, SEC, OBJ, tubes, box: [x0, x1, z0, z1], startLine: FL.indexOf(F_LINE) };
}
const yAt = (tk, z) => { const N = tk.N; z = ((z % N) + N) % N; const i = Math.floor(z), f = z - i; return tk.Y[i] + (tk.Y[(i + 1) % N] - tk.Y[i]) * f; };
window.ZenithTrack = { K, F_PIT, F_DASH, F_JUMP, F_LINE, F_TUBE_DASH, COURSES: [build(NEON_SKYLINE)], yAt };
})();
