/* METEOR SURF — the models (claude/bitbox-meteor-spec.md §5): who is made of what, posed by a few numbers.
   Each takes a frame F (rotation m, position p, scale k: model space → the camera's frame; model space is x right,
   y up off the board, z forward along it) and a pose, and adds its solids to actor.js. */
(function () {
'use strict';
const A = window.MeteorActor, M3 = A.M3, X = A.X, mat = A.mat;
const ax = (F, v) => M3.ap(F.m, v);
const ROT = (F, m) => ({ m: M3.mul(F.m, m), p: F.p, k: F.k });
const lerp = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------------- Nova ---------------- */
const NV = {
  skin: mat('#ffd9c2', { shade: '#e8a090', out: '#8a4038' }),
  hair: mat('#ff6fb5', { shade: '#b03a8c', light: '#ffb0dc', out: '#5a1448', spec: 0.985 }),
  hairT: mat('#b98cff', { shade: '#7048d0', light: '#e2d0ff', out: '#3a1c78', emit: false }),
  glow1: mat('#ffd0ff', { emit: true, light: '#ffffff', out: '#c050c0' }),
  glow2: mat('#9ff6ff', { emit: true, light: '#ffffff', out: '#2a90c0' }),
  suit: mat('#26306e', { shade: '#141a40', light: '#4656b0', out: '#080a20' }),
  suitP: mat('#ff4d8d', { shade: '#b0205a', light: '#ff9cc0', out: '#500a28' }),
  suitW: mat('#f4f6ff', { shade: '#a8b0d8', out: '#3a4070' }),
  boot: mat('#ffffff', { shade: '#9aa8d8', out: '#30386a' }),
  bootS: mat('#36e0ff', { emit: true, out: '#0a5a80' }),
  eyeD: mat('#2a2060', { flat: true, emit: true, light: '#2a2060', out: '#140c30' }),
  eyeL: mat('#3fd6e6', { flat: true, emit: true, light: '#3fd6e6', out: '#140c30' }),
  white: mat('#ffffff', { flat: true, emit: true, light: '#ffffff' }),
  blush: mat('#ff9aa8', { shade: '#e07080', out: '#8a4038' }),
  mouth: mat('#c03050', { flat: true, emit: true, light: '#c03050' }),
  lash: mat('#1a1030', { flat: true, emit: true, light: '#1a1030' }),
  board: mat('#f6f8ff', { shade: '#8a96d0', light: '#ffffff', out: '#283068' }),
  boardC: mat('#2ee6ff', { emit: true, light: '#c8fbff', out: '#0a5a80' }),
  boardP: mat('#ff4d8d', { shade: '#b0205a', out: '#500a28' }),
  boardU: mat('#2a2f6a', { shade: '#161a40', out: '#080a20' }),
  fin: mat('#ffb347', { emit: true, light: '#fff2c0', out: '#8a4a10' }),
};
// the face, on the head's unit sphere (u right, v up, w where the face looks)
const HEADM = [NV.skin, NV.hair, NV.eyeD, NV.eyeL, NV.white, NV.blush, NV.mouth, NV.lash];
function headTex(P) {
  return (u, v, w) => {
    // the hair: the back, the top with a scalloped fringe, the sides
    const fringe = 0.2 + 0.12 * Math.abs(Math.sin(u * 5.2 + 0.6)) - 0.05 * Math.cos(u * 2);
    if (w < -0.08 || v > fringe || (Math.abs(u) > 0.74 && v > -0.42) || (Math.abs(u) > 0.62 && w < 0.35)) return 1;
    if (w < 0.25) return 0;
    for (const s of [-1, 1]) {
      const eu = u - s * 0.33, ev = v + 0.02;
      if (P.blink || (P.wink && s > 0)) { if (Math.abs(eu) < 0.13 && Math.abs(ev + 0.02 * (1 - (eu / 0.13) ** 2) * 4 - 0.02) < 0.03) return 7; continue; }
      const du = eu / 0.13, dv = ev / 0.19, q = du * du + dv * dv;
      if (q < 1) {
        if ((eu + 0.045) ** 2 + (ev - 0.075) ** 2 < 0.0022) return 4;   // the catch-light
        if ((eu - 0.04) ** 2 + (ev + 0.08) ** 2 < 0.0008) return 4;
        if (dv > 0.72) return 7;
        return dv > 0.05 ? 2 : 3;
      }
      if (q < 1.25 && dv > 0.5) return 7;                            // the lashes
      if ((u - s * 0.56) ** 2 / 0.012 + (v + 0.22) ** 2 / 0.004 < 1) return 5;
    }
    const m = P.mouth || 0;   // 0 a smile, 1 open (a shout), 2 a little 'o'
    if (m === 1) { if ((u / 0.1) ** 2 + ((v + 0.3) / 0.08) ** 2 < 1) return 6; }
    else if (m === 2) { if ((u / 0.05) ** 2 + ((v + 0.3) / 0.05) ** 2 < 1) return 6; }
    else if (Math.abs(u) < 0.1 && Math.abs(v + 0.29 - 0.07 * (u / 0.1) ** 2) < 0.022) return 6;
    return 0;
  };
}
// the suit's pattern on the torso (u, v, w on its unit sphere; w = the front)
const SUITM = [NV.suit, NV.suitP, NV.suitW];
const suitTex = (u, v, w) => (Math.abs(v - 0.15 - u * 0.25) < 0.12 ? 1 : (v > 0.62 && w > 0) ? 2 : (Math.abs(u) > 0.86 && v < 0.3) ? 1 : 0);
const BOARDM = [NV.board, NV.boardC, NV.boardP, NV.boardU];
const boardTex = (u, v, w) => v < -0.35 ? 3 : (Math.abs(u) < 0.12 && w > -0.75) ? 1 : (Math.abs(u) < 0.26 && w > -0.6 && w < 0.55) ? 2 : 0;
// the hair's tail (a comet): points from the back of the head, each lags the one before (game.js keeps them, in the
// camera's frame) — here only drawn, from P.tail (array of [x,y,z]) or a still one
function nova(F, P) {
  const c = P.crouch || 0, t = P.t || 0;
  const hipY = 0.2 - 0.065 * c, knee = 0.04 + 0.045 * c;
  const lean = P.lean || 0;   // + leans toward her front (+x)
  // the board
  A.ell(X(F, [0, 0.018, 0]), [ax(F, [1, 0, 0]), ax(F, [0, 1, 0]), ax(F, [0, 0, 1])], [0.064 * F.k, 0.021 * F.k, 0.2 * F.k], NV.board, boardTex, BOARDM);
  // the tail thruster: a little lamp in the board's tail
  A.ell(X(F, [0, 0.022, -0.17]), [ax(F, [1, 0, 0]), ax(F, [0, 1, 0]), ax(F, [0, 0, 1])], [0.02 * F.k, 0.008 * F.k, 0.022 * F.k], NV.fin);
  // the legs (feet on the board, knees out to her front, hips)
  const fF = [0, 0.045, 0.085], fB = [0, 0.045, -0.08];
  const hip = [0.012 + lean * 0.02, hipY, 0.0];
  const kF = [knee + lean * 0.01, (fF[1] + hipY) / 2 + 0.01, 0.06], kB = [knee * 0.8, (fB[1] + hipY) / 2 + 0.01, -0.05];
  A.sphere(X(F, add3(fF, [0.004, -0.008, 0.012])), 0.03 * F.k, NV.boot); A.sphere(X(F, add3(fB, [0.004, -0.008, -0.004])), 0.03 * F.k, NV.boot);
  A.capsule(X(F, fF), X(F, kF), 0.022 * F.k, NV.suit); A.capsule(X(F, kF), X(F, add3(hip, [0, 0, 0.03])), 0.026 * F.k, NV.suit);
  A.capsule(X(F, fB), X(F, kB), 0.022 * F.k, NV.suit); A.capsule(X(F, kB), X(F, add3(hip, [0, 0, -0.03])), 0.026 * F.k, NV.suit);
  A.sphere(X(F, add3(fF, [0.0, 0.012, 0.0])), 0.024 * F.k, NV.bootS); A.sphere(X(F, add3(fB, [0.0, 0.012, 0.0])), 0.024 * F.k, NV.bootS);
  // the body: leans to her front with the crouch, twists toward where she looks
  const tw = (P.twist || 0) * 0.6;
  const TB = ROT(F, M3.mul(M3.ry(tw), M3.rz(-(0.18 * c + lean * 0.35))));
  const at = (q, v) => X(F, add3(q, M3.ap(M3.mul(M3.ry(tw), M3.rz(-(0.18 * c + lean * 0.35))), v)));
  const chest = at(hip, [0, 0.085, 0]);
  A.ell(chest, [ax(TB, [0, 0, -1]), ax(TB, [0, 1, 0]), ax(TB, [1, 0, 0])], [0.052 * F.k, 0.072 * F.k, 0.046 * F.k], NV.suit, suitTex, SUITM);
  A.sphere(at(hip, [0, 0.01, 0]), 0.042 * F.k, NV.suit);
  // the arms: out for balance; the grab brings one hand down to the board's edge
  const shF = at(hip, [0, 0.13, 0.05]), shB = at(hip, [0, 0.13, -0.05]);
  const g = P.grab || 0, aF = P.armF == null ? 0.4 : P.armF, aB = P.armB == null ? 0.5 : P.armB;
  let hF = at(hip, [0.03 + 0.05 * Math.sin(aF), 0.13 - 0.1 * Math.cos(aF) + 0.04, 0.05 + 0.13 * Math.sin(aF * 0.9)]);
  const hB = at(hip, [0.02, 0.13 - 0.1 * Math.cos(aB) + 0.04, -0.05 - 0.13 * Math.sin(aB)]);
  if (g) hF = lerp(hF, X(F, [0.065, 0.03, 0.02 + (P.grabZ || 0)]), g);
  const eF = lerp(lerp(shF, hF, 0.5), at(hip, [0.06, 0.09, 0.08]), 0.35), eB = lerp(lerp(shB, hB, 0.5), at(hip, [0.05, 0.12, -0.1]), 0.3);
  A.capsule(shF, eF, 0.018 * F.k, NV.suitW); A.capsule(eF, hF, 0.016 * F.k, NV.skin); A.sphere(hF, 0.02 * F.k, NV.boot);
  A.capsule(shB, eB, 0.018 * F.k, NV.suitW); A.capsule(eB, hB, 0.016 * F.k, NV.skin); A.sphere(hB, 0.02 * F.k, NV.boot);
  // the head: looks between her front and ahead (look 0..1), nods with the crouch
  const look = P.look == null ? 0.8 : P.look, hy = (P.headYaw || 0);
  const hc = at(hip, [0.008, 0.205, 0]);
  const HF = ROT(TB, M3.mul(M3.ry(-tw - look * Math.PI / 2 + Math.PI / 2 + hy), M3.rx(-0.08 + c * 0.1)));
  // head axes: u right of the face, v up, w where it looks (the model's +x turned by `look` toward +z)
  const hw = nrm(ax(HF, [1, 0, 0])), hv = nrm(ax(HF, [0, 1, 0])), hu = cross(hv, hw);
  A.ell(hc, [hu, hv, hw], [0.088 * F.k, 0.084 * F.k, 0.084 * F.k], NV.skin, headTex(P), HEADM);
  // volume to the hair: the crown, two side locks, the antenna, a clip
  const hp = (u, v, w) => [hc[0] + (hu[0] * u + hv[0] * v + hw[0] * w) * F.k, hc[1] + (hu[1] * u + hv[1] * v + hw[1] * w) * F.k, hc[2] + (hu[2] * u + hv[2] * v + hw[2] * w) * F.k];
  A.ell(hp(0, 0.03, -0.012), [hu, hv, hw], [0.093 * F.k, 0.082 * F.k, 0.086 * F.k], NV.hair, (u, v, w) => (v < 0.1 && w > -0.2) || (w > 0.55) ? -1 : 0, [NV.hair]);
  A.ell(hp(-0.075, -0.035, 0.02), [hu, hv, hw], [0.022 * F.k, 0.06 * F.k, 0.03 * F.k], NV.hair);
  A.ell(hp(0.075, -0.035, 0.02), [hu, hv, hw], [0.022 * F.k, 0.06 * F.k, 0.03 * F.k], NV.hair);
  A.capsule(hp(0.0, 0.08, 0.01), hp(0.03 + Math.sin(t * 0.13) * 0.008, 0.135, 0.035), 0.008 * F.k, NV.hair);
  A.sphere(hp(0.068, 0.04, 0.035), 0.016 * F.k, NV.bootS);
  // the comet tail
  const tail = P.tail || null, root = hp(0, 0.04, -0.085);
  let prev = root;
  const n = tail ? tail.length : 6;
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1);
    const pt = tail ? tail[i] : add3(root, [Math.sin(t * 0.1 + i) * 0.01 * F.k, (0.01 - i * 0.012) * F.k, -0.045 * (i + 1) * F.k]);
    const r = (0.034 - q * 0.02) * F.k;
    const m = q < 0.45 ? NV.hair : q < 0.75 ? NV.hairT : q < 0.9 ? NV.glow1 : NV.glow2;
    A.capsule(prev, pt, r, m); prev = pt;
  }
  return { head: hc, root, hand: hF };
}

/* ---------------- Tsubu (the little star on the board's nose) ---------------- */
const TS = { body: mat('#ffe14d', { shade: '#f0a020', light: '#fff6b0', out: '#8a5000' }), eye: mat('#3a2010', { flat: true, emit: true, light: '#3a2010' }), cheek: mat('#ff8a70', { flat: true, emit: true, light: '#ff8a70' }), white: NV.white };
const TSM = [TS.body, TS.eye, TS.cheek, TS.white];
const tsTex = (u, v, w) => {
  if (w < 0.3) return 0;
  for (const s of [-1, 1]) { const du = u - s * 0.28, dv = v - 0.05; if (du * du / 0.012 + dv * dv / 0.03 < 1) return (du + 0.03) ** 2 + (dv - 0.06) ** 2 < 0.002 ? 3 : 1; if ((u - s * 0.5) ** 2 / 0.01 + (v + 0.2) ** 2 / 0.006 < 1) return 2; }
  if (Math.abs(u) < 0.1 && Math.abs(v + 0.25 - 0.08 * (u / 0.1) ** 2) < 0.03) return 1;
  return 0;
};
function tsubu(F, P) {
  const t = P.t || 0, bob = Math.sin(t * 0.15) * 0.006, sq = 1 + Math.sin(t * 0.3) * 0.05 * (P.happy ? 2 : 1);
  const c = X(F, [0, 0.06 + bob, 0.15]);
  const f3 = nrm(P.face || ax(F, [0, 0, -1])), v3 = nrm(ax(F, [0, 1, 0])), u3 = cross(v3, f3);
  A.ell(c, [u3, v3, f3], [0.032 * F.k * sq, 0.03 * F.k / sq, 0.03 * F.k], TS.body, tsTex, TSM);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + Math.sin(t * 0.05) * 0.1;
    const d = [u3[0] * Math.sin(a) + v3[0] * Math.cos(a), u3[1] * Math.sin(a) + v3[1] * Math.cos(a), u3[2] * Math.sin(a) + v3[2] * Math.cos(a)];
    A.capsule(c, [c[0] + d[0] * 0.05 * F.k, c[1] + d[1] * 0.05 * F.k, c[2] + d[2] * 0.05 * F.k], 0.012 * F.k, TS.body);
  }
}

/* ---------------- the creatures ---------------- */
const JL = { dome: mat('#b47cff', { shade: '#6a3ad0', light: '#e6d0ff', out: '#2a1060' }), glow: mat('#7ef6ff', { emit: true, out: '#1a6a90' }), eye: TS.eye, white: NV.white, cheek: mat('#ff7ad0', { flat: true, emit: true, light: '#ff7ad0' }) };
const JLM = [JL.dome, JL.eye, JL.white, JL.cheek, JL.glow];
const jlTex = (u, v, w) => {
  if (v < -0.1) return -1;   // the dome only: the open bell
  if (w > 0.3) { for (const s of [-1, 1]) { const du = u - s * 0.3, dv = v - 0.25; if (du * du / 0.01 + dv * dv / 0.02 < 1) return (du + 0.02) ** 2 + (dv - 0.05) ** 2 < 0.0018 ? 2 : 1; if ((u - s * 0.52) ** 2 / 0.008 + (v - 0.1) ** 2 / 0.004 < 1) return 3; } }
  if (Math.abs(Math.sin(Math.atan2(u, w) * 4)) > 0.92 && v > 0.15) return 4;
  return 0;
};
// a space jelly: a dome, a frilled rim and tentacles that trail and wave
function jelly(F, P) {
  const t = P.t || 0, pul = 1 + Math.sin(t * 0.12) * 0.08;
  const c = X(F, [0, 0, 0]), u3 = ax(F, [1, 0, 0]), v3 = ax(F, [0, 1, 0]), w3 = ax(F, [0, 0, -1]);
  A.ell(c, [u3, v3, w3], [0.14 * F.k * pul, 0.12 * F.k / pul, 0.14 * F.k * pul], JL.dome, jlTex, JLM);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    let p = X(F, [Math.cos(a) * 0.1 * pul, -0.01, Math.sin(a) * 0.1 * pul]);
    for (let k = 1; k <= 3; k++) {
      const q = X(F, [Math.cos(a) * (0.1 - k * 0.012) + Math.sin(t * 0.1 + i + k) * 0.02, -0.01 - k * 0.07, Math.sin(a) * (0.1 - k * 0.012) + Math.cos(t * 0.09 + i * 2 + k) * 0.02]);
      A.capsule(p, q, (0.02 - k * 0.004) * F.k, k === 3 ? JL.glow : JL.dome); p = q;
    }
  }
}
const RK = { rock: mat('#a07a68', { shade: '#5a3a40', light: '#d8b49a', out: '#2a1418', spec: 2 }), dark: mat('#6a4a4a', { shade: '#3a2028', out: '#2a1418', spec: 2 }), eye: TS.eye, white: NV.white, ember: mat('#ff8a3a', { emit: true, light: '#ffd27a', out: '#601a00' }) };
const RKM = [RK.rock, RK.dark, RK.white, RK.eye, RK.ember];
// a grumpy rock: craters, two eyes under a heavy brow, a crack of embers (stage 3)
function rockTex(P) {
  return (u, v, w) => {
    if (w > 0.35) {
      for (const s of [-1, 1]) { const du = u - s * 0.26, dv = v - 0.08; if (du * du / 0.012 + dv * dv / 0.01 < 1) return dv > 0.06 - du * s * 0.5 ? 1 : (du * du + dv * dv < 0.0026 ? 3 : 2); }
    }
    const cr = Math.sin(u * 9.1 + v * 3.3) * Math.sin(v * 8.7 - w * 4.1) * Math.sin(w * 7.7 + u * 2.9);
    if (cr > 0.42) return 1;
    if (P.ember && Math.abs(Math.sin(u * 5 + v * 3) * 0.5 + w * 0.2 - v * 0.3) < 0.03) return 4;
    return 0;
  };
}
function rock(F, P) {
  const c = X(F, [0, 0, 0]), u3 = ax(F, [1, 0, 0]), v3 = ax(F, [0, 1, 0]), w3 = ax(F, [0, 0, -1]);
  A.ell(c, [u3, v3, w3], [0.16 * F.k, 0.13 * F.k, 0.15 * F.k], RK.rock, rockTex(P), RKM);
  A.ell(X(F, [0.09, 0.07, 0.03]), [u3, v3, w3], [0.08 * F.k, 0.07 * F.k, 0.08 * F.k], RK.rock, (u, v, w) => (Math.sin(u * 13) * Math.sin(v * 11) > 0.5 ? 1 : 0), RKM);
  A.ell(X(F, [-0.1, -0.03, -0.04]), [u3, v3, w3], [0.07 * F.k, 0.06 * F.k, 0.07 * F.k], RK.rock);
}
// a star shard (the pick-up): a spinning gem, emissive
const SH = { a: mat('#fff27a', { emit: true, light: '#ffffff', out: '#a06a00' }), b: mat('#7ef6ff', { emit: true, light: '#ffffff', out: '#106080' }), c: mat('#ff8ad8', { emit: true, light: '#ffffff', out: '#801060' }) };


/* ---------------- Don Glutton (the boss): a black-hole whale who eats wishing stars ----------------
   Model space: x right, y up, z away from the camera (his face looks at −z). A round night-sky body with stars in it,
   a pale belly, a white napkin bib with polka dots tied at his neck, big round eyes under angry brows, little fins,
   and a mouth that opens onto the swirl of the hole inside him. P: { t, mouth 0..1, hit (frames of flash), hurt 0..1 } */
const GL = {
  body: mat('#2c1466', { shade: '#140838', light: '#5a3aa8', out: '#05010f' }),
  star: mat('#fff6c0', { emit: true, light: '#ffffff', out: '#05010f' }),
  belly: mat('#6a4ab8', { shade: '#3a2478', light: '#9a80e0', out: '#05010f' }),
  bib: mat('#ffffff', { shade: '#c0c8f0', light: '#ffffff', out: '#3a3a70' }),
  dot: mat('#ff6fb5', { shade: '#c04a8a', out: '#3a3a70' }),
  lip: mat('#ff5ad8', { emit: true, light: '#ffd0ff', out: '#3a0a40' }),
  hole: mat('#05010a', { flat: true, emit: true, light: '#05010a', out: '#000000' }),
  swirl: mat('#c05aff', { emit: true, light: '#ffb0ff', out: '#000000' }),
  white: mat('#ffffff', { shade: '#d0d8ff', light: '#ffffff', out: '#1a1040' }),
  pupil: mat('#1a0830', { flat: true, emit: true, light: '#1a0830' }),
  iris: mat('#ffcf3a', { emit: true, light: '#fff2a0', out: '#5a3000' }),
  brow: mat('#140838', { shade: '#08021a', out: '#000000' }),
  tooth: mat('#ffffff', { shade: '#c8d0f0', out: '#2a2060' }),
  flash: mat('#ffffff', { emit: true, light: '#ffffff', out: '#ffffff' }),
};
const GLM = [GL.body, GL.star, GL.belly, GL.lip, GL.hole];
function gluttonTex(P) {
  const mo = 0.08 + 0.3 * (P.mouth || 0);
  return (u, v, w) => {
    // the mouth: a wide grin on the front, open by P.mouth (a hole through to the swirl inside), a glowing lip round it
    if (w > 0.2) {
      const mv = v + 0.22, q = (u / 0.62) ** 2 + (mv / mo) ** 2;
      if (q < 1) return -1;
      if (q < 1.35) return 3;
    }
    if (w > 0.1 && v < -0.05 && Math.abs(u) < 0.75) return 2;
    // stars in the night of his skin
    const h = Math.sin(u * 91.7 + v * 47.3 + w * 13.1) * 43758.5453; const fr = h - Math.floor(h);
    if (fr > 0.985) return 1;
    return 0;
  };
}
const swirlTex = t => (u, v, w) => { const a = Math.atan2(v, u), r = Math.hypot(u, v); return Math.sin(a * 3 + r * 9 - t * 0.2) > 0.55 ? 1 : 0; };
function glutton(F, P) {
  const t = P.t || 0, k = F.k, fl = P.hit && (P.hit >> 1) & 1;
  const breathe = 1 + Math.sin(t * 0.05) * 0.03;
  const u3 = ax(F, [1, 0, 0]), v3 = ax(F, [0, 1, 0]), w3 = ax(F, [0, 0, -1]);
  const body = fl ? GL.flash : GL.body;
  // the swirl inside, seen through the open mouth
  A.ell(X(F, [0, -0.2, 0.25]), [u3, v3, w3], [0.62 * k, 0.4 * k, 0.4 * k], GL.swirl, swirlTex(t), [GL.hole, GL.swirl]);
  // the body
  A.ell(X(F, [0, 0, 0]), [u3, v3, w3], [1.0 * k * breathe, 0.82 * k / breathe, 0.95 * k], body, fl ? null : gluttonTex(P), GLM);
  // teeth: two square-ish buck teeth hanging from the top lip
  const mo = 0.08 + 0.3 * (P.mouth || 0);
  for (const s of [-1, 1]) A.ell(X(F, [s * 0.1, -0.22 + mo * 0.8 - 0.04, -0.86]), [u3, v3, w3], [0.075 * k, 0.07 * k, 0.04 * k], GL.tooth);
  // the bib: a white sheet over his chest, polka dots, tied with two ears at the back of his neck
  A.ell(X(F, [0, -0.52, -0.58]), [u3, v3, w3], [0.62 * k, 0.34 * k, 0.12 * k], GL.bib, (u, v, w) => (w < 0 ? -1 : (Math.sin(u * 14) * Math.sin(v * 14) > 0.6 ? 1 : 0)), [GL.bib, GL.dot]);
  for (const s of [-1, 1]) A.ell(X(F, [s * 0.86, 0.02, -0.18]), [u3, v3, w3], [0.1 * k, 0.16 * k, 0.06 * k], GL.bib);
  // the eyes: big, round, angry; the irises gold, looking at her (P.look: −1..1 across)
  const lk = P.look || 0, hurt = P.hurt || 0;
  for (const s of [-1, 1]) {
    const e = X(F, [s * 0.34, 0.34, -0.72]);
    A.ell(e, [u3, v3, w3], [0.2 * k, 0.22 * k * (1 - hurt * 0.6), 0.14 * k], GL.white);
    A.ell(X(F, [s * 0.34 + lk * 0.05, 0.31, -0.84]), [u3, v3, w3], [0.1 * k, 0.12 * k * (1 - hurt * 0.6), 0.04 * k], GL.iris, (u, v) => (u * u + v * v < 0.3 ? 1 : (u + 0.4) ** 2 + (v - 0.45) ** 2 < 0.05 ? 2 : 0), [GL.iris, GL.pupil, GL.white]);
    // the brow: a heavy slab slanting down to his nose
    A.capsule(X(F, [s * 0.14, 0.52 - 0.0, -0.8]), X(F, [s * 0.56, 0.64, -0.68]), 0.06 * k, GL.brow);
  }
  // the fins, flapping; the tail fluke up behind
  const fp = Math.sin(t * 0.08) * 0.25;
  for (const s of [-1, 1]) A.ell(X(F, [s * 1.02, -0.3, 0.1]), [nrm(add3(u3, [0, s * fp, 0])), v3, w3], [0.34 * k, 0.07 * k, 0.2 * k], body);
  A.ell(X(F, [0, 0.72 + Math.sin(t * 0.06) * 0.05, 0.7]), [u3, v3, w3], [0.42 * k, 0.12 * k, 0.12 * k], body);
}

window.MeteorModels = { glutton, GL, nova, tsubu, jelly, rock, NV, TS, JL, RK, SH, nrm, cross, lerp, add3 };
})();
