/* =====================================================================
   Pinball — the first table's layout (real size, mm; see pinball/engine.js for the frame). No DOM.
   The layout of a modern single-level machine:
     · bottom: two flippers (a 2 in gap), inlanes / outlanes, slingshots, a kickback in the left outlane
     · right: the shooter lane (plunger), its gate into the top arch; the skill-shot lanes under the arch
     · left: the left orbit (a spinner at its mouth), the drop-target bank, the left ramp (clear plastic → a wireform to the
       right inlane)
     · centre: the scoop (mode start), three stand-ups, the centre ramp (→ a wireform to the left inlane)
     · upper right: three pop bumpers under the top lanes, the right orbit coming down onto the upper-right flipper
   ===================================================================== */
(function (root) {
  'use strict';
  const P = root.PinPhys || (typeof require !== 'undefined' ? require('../engine.js') : null);
  const W = 514, H = 1080, CX = 238;           // the playfield (20.25 in wide); CX: the middle of the play area (left of the shooter lane)
  const D2R = Math.PI / 180;

  function build() {
    const B = P.Builder({ W, H, slope: 6.5, balls: 4, drainY: -30, meta: { name: 'observatory', CX, pace: .8 } });
    const mx = x => 2 * CX - x, mir = p => [mx(p[0]), p[1]];
    const ARC_C = [265, 830], ARC_R = 247;
    const rail3 = (ctrl, n) => { const pts = []; for (let i = 0; i < ctrl.length - 1; i++) { const a = ctrl[i], c = ctrl[i + 1]; for (let k = 0; k < n; k++) { const t = k / n; pts.push([0, 1, 2].map(j => a[j] + (c[j] - a[j]) * t)); } } pts.push(ctrl[ctrl.length - 1].slice()); return smooth(pts); };

    /* ---- the outer walls ---- */
    const arch = B.arcPts(ARC_C[0], ARC_C[1], ARC_R, 0, Math.PI, 64);
    // the right side rail, the top arch, the left side rail down to the left orbit's bulge (it turns a ball coming down the orbit
    // out into the playfield), the bulge's lower face (the drop targets) down to the left outlane
    B.wall([[512, 20], [512, 830]].concat(arch.slice(1)).concat([[18, 760], [18, 572], [22, 540], [36, 512], [58, 490], [70, 480], [64, 466]]), { r: 2, mat: 'metal', h: 60, style: 'rail' });
    B.wall([[64, 466], [26, 384], [17, 360], [16, 345]], { r: 2, mat: 'metal', h: 40, style: 'rail' });
    // the shooter lane's inner wall (open at the top: the ball runs on into the arch), the one-way gate over it
    B.wall([[476, 20], [476, 790]], { r: 2, mat: 'wood', h: 40, style: 'lane' });
    B.gate('g_shooter', [476, 806], [512, 806], { dir: -1 });

    /* ---- the bottom: flippers, inlanes, outlanes, slingshots ---- */
    B.flipper('fl', 160, 170, { side: 'left' });
    B.flipper('fr', mx(160), 170, { side: 'right' });
    // the outer outlane walls, curving to the drain
    const outW = [[16, 345], [16, 110], [26, 64], [60, 30], [100, 20]];
    B.wall(outW, { r: 2, mat: 'metal', h: 40, style: 'apron' }); B.wall(outW.map(mir), { r: 2, mat: 'metal', h: 40, style: 'apron' });
    // the separators: a post on top, the inlane side curving to the flipper base, the outlane side down to the drain
    const sep = [[52, 352], [52, 272], [58, 252], [74, 238], [150, 190]];
    B.wall(sep, { r: 2, mat: 'metal', h: 32, style: 'guide' }); B.wall(sep.map(mir), { r: 2, mat: 'metal', h: 32, style: 'guide' });
    const sepO = [[52, 272], [52, 110], [64, 84]];
    B.wall(sepO, { r: 2, mat: 'metal', h: 32, style: 'guide' }); B.wall(sepO.map(mir), { r: 2, mat: 'metal', h: 32, style: 'guide' });
    B.post(53, 355, 4.8, { style: 'rubberPost' }); B.post(mx(53), 355, 4.8, { style: 'rubberPost' });
    // slingshots: the kicking rubber (top → bottom-inner); rubber round the other two sides
    const sA = [98, 352], sB = [98, 284], sC = [150, 254];
    B.sling('slingL', sA, sC); B.band([sA, sB, sC], { r: 3.2, posts: true, pr: 5 });
    B.sling('slingR', mir(sC), mir(sA)); B.band([mir(sA), mir(sB), mir(sC)], { r: 3.2, posts: true, pr: 5 });
    B.rollover('inL', 76, 312); B.rollover('inR', mx(76), 312);
    B.rollover('outL', 34, 312); B.rollover('outR', mx(34), 312);
    B.kicker('kick', 34, 130, { dir: 90 * D2R, v: 3000, armed: false });

    /* ---- the shooter lane ---- */
    B.plunger(494, 58, { w: 32, max: 72, vmax: 5600 });

    /* ---- the left side: the left orbit (spinner), the drop targets ---- */
    B.wall([[70, 594], [60, 660], [64, 740], [82, 820], [116, 880]], { r: 2, mat: 'metal', h: 40, style: 'orbit' });
    B.post(70, 590, 6, { style: 'rubberPost' });
    B.wall([[70, 590], [110, 574]], { r: 2, mat: 'metal', h: 32, style: 'guide' });
    B.spinner('spin', [20, 650], [58, 650]);
    B.rollover('orbL', 38, 700);
    // three drop targets on the bulge's face (it faces the right flipper)
    const dn = [76 / 83.1, -34 / 83.1], dp = (k, off) => [64 + (24 - 64) * k + dn[0] * off, 466 + (376 - 466) * k + dn[1] * off];
    [[.12, .34], [.38, .6], [.64, .86]].forEach(([k0, k1], i) => B.drop('d' + (i + 1), dp(k0, 5), dp(k1, 5), { bank: 'L' }));
    /* ---- the left ramp: a clear plastic ramp up the left, over the top, a wireform down to the right inlane ---- */
    const lrA = [120, 590], lrB = [184, 608];
    B.wall([[110, 574], lrA, [118, 664]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.wall([[190, 597], lrB, [182, 690]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.post(lrA[0], lrA[1], 5, { style: 'metalPost' }); B.post(lrB[0], lrB[1], 5, { style: 'metalPost' });
    B.rail('rampL', { entry: { a: lrB, b: lrA }, path: rail3([[152, 612, 0], [142, 690, 24], [130, 780, 48], [142, 868, 68], [182, 932, 80], [250, 964, 86], [330, 962, 82], [394, 940, 78], [440, 890, 75], [462, 820, 71], [464, 740, 66], [462, 640, 56], [460, 540, 46], [452, 452, 34], [432, 392, 20], [414, 362, 10]], 6), exit: { at: [401, 344], dir: -97 * D2R, k: .35 }, style: 'clear', wireFrom: .55 });

    /* ---- the centre: the scoop, the stand-ups, the right ramp ---- */
    B.wall([[180, 698], [186, 730], [186, 770], [196, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.wall([[239, 698], [233, 730], [233, 768], [222, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.wall([[196, 794], [209, 801], [222, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.post(180, 694, 4, { style: 'rubberPost' }); B.post(239, 694, 4, { style: 'rubberPost' });
    B.scoop('scoop', 209, 774, { r: 20, vmax: 6500, eject: [-90.5 * D2R, 1250] });
    B.target('t1', [244, 690], [259, 695]);
    B.target('t2', [263, 698], [278, 703]);
    // the right ramp: its mouth faces the left flipper
    const rrA = [283, 650], rrB = [347, 664];
    B.wall([[273, 632], rrA, [281, 726]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.wall([[357, 646], rrB, [339, 738]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.post(rrA[0], rrA[1], 5, { style: 'metalPost' }); B.post(rrB[0], rrB[1], 5, { style: 'metalPost' });
    B.rail('rampR', { entry: { a: rrB, b: rrA }, path: rail3([[315, 664, 0], [312, 740, 24], [292, 800, 44], [244, 842, 60], [182, 852, 66], [126, 832, 64], [96, 782, 60], [82, 700, 52], [78, 600, 44], [76, 500, 34], [76, 420, 22], [76, 374, 10]], 6), exit: { at: [76, 344], dir: -90 * D2R, k: .35 }, style: 'clear', wireFrom: .5 });

    /* ---- the upper right: the top lanes, the pop bumpers, the right orbit, the upper flipper ---- */
    [290, 336, 382, 428].forEach(x => { B.wall([[x, 928], [x, 954]], { r: 2.5, mat: 'metal', h: 32, style: 'laneGuide' }); B.post(x, 956, 4, { style: 'metalPost' }); B.post(x, 926, 4.5, { style: 'rubberPost' }); });
    B.rollover('lane1', 313, 944); B.rollover('lane2', 359, 944); B.rollover('lane3', 405, 944);
    B.bumper('pop1', 318, 866); B.bumper('pop2', 396, 862); B.bumper('pop3', 356, 800);
    // the bumper pocket's left side (a guide from the top lanes down)
    B.wall([[268, 930], [266, 892]], { r: 2, mat: 'metal', h: 32, style: 'guide' });
    B.post(268, 934, 4.5, { style: 'rubberPost' });
    // the right orbit: its inner wall from the mouth up to the arch; the bulge under it turns a ball coming down out to the left
    B.wall([[434, 646], [436, 700], [436, 880], [428, 912]], { r: 2, mat: 'metal', h: 40, style: 'orbit' });
    B.post(432, 640, 6, { style: 'rubberPost' });
    B.wall([[474, 640], [474, 590], [468, 556], [452, 530], [432, 516], [420, 508], [426, 488], [446, 426], [460, 376], [460, 345]], { r: 2, mat: 'metal', h: 40, style: 'rail' });
    B.band([[424, 502], [446, 432]], { r: 3, posts: true, pr: 5 });
    B.rollover('orbR', 455, 720);
    // the upper-right flipper on the orbit's inner wall, under the bumpers; it shoots the upper-left stand-ups and the scoop
    B.flipper('fu', 419, 704, { side: 'right', len: 50, r0: 10.5, r1: 5.5, rest: 222 * D2R, swing: 48, mass: 2 });
        const ut = [[190, 878], [214, 896], [238, 912]];
    ut.forEach(([x, y], i) => { const dx = .6 * 9, dy = .8 * 9; B.target('u' + (i + 1), [x - dx, y - dy], [x + dx, y + dy]); });

    /* ---- the inserts (lamps): shot arrows, the constellation ring, the lanes, the bonus, the locks ---- */
    const L = (id, x, y, o) => B.lamp(id, x, y, o);
    const AMB = [1, .72, .28], GOLD = [1, .84, .42], ICE = [.55, .8, 1], RED = [1, .3, .22], GRN = [.4, 1, .55], VIO = [.78, .5, 1], WHT = [1, .96, .9];
    // shot arrows (rot: the direction they point, degrees; 90 = up the table)
    L('aOrbL', 38, 548, { shape: 'arrow', rot: 92, size: 13, color: ICE, sy: 1.3 });
    L('aDrop', 112, 398, { shape: 'arrow', rot: 156, size: 12, color: RED, sy: 1.25 });
    L('aRampL', 154, 548, { shape: 'arrow', rot: 97, size: 14, color: GOLD, sy: 1.35 });
    L('aScoop', 209, 648, { shape: 'arrow', rot: 91, size: 13, color: VIO, sy: 1.3 });
    L('aTgt', 254, 640, { shape: 'arrow', rot: 88, size: 11, color: GRN, sy: 1.2 });
    L('aRampR', 312, 596, { shape: 'arrow', rot: 84, size: 14, color: AMB, sy: 1.35 });
    L('aOrbR', 454, 574, { shape: 'arrow', rot: 90, size: 13, color: ICE, sy: 1.3 });
    // jackpot: a long insert in front of the left ramp
    L('jackpot', 160, 500, { shape: 'rect', size: 6, sx: 2.6, sy: 1, rot: 97, color: GOLD });
    // the star chart (the centre dial): the five stars of tonight's constellation (they fill as the shots are made), the four
    // ranks round the lower rim, the three clear rounds (moon phases → the eclipse) under it, the wizard in the middle
    const RC = [238, 432];
    [160, 125, 90, 55, 20].forEach((a, i) => L('star' + (i + 1), RC[0] + Math.cos(a * D2R) * 44, RC[1] + Math.sin(a * D2R) * 44, { shape: 'star', size: 10, color: [.75, .88, 1], glow: .7 }));
    [225, 255, 285, 315].forEach((a, i) => L('rank' + (i + 1), RC[0] + Math.cos(a * D2R) * 58, RC[1] + Math.sin(a * D2R) * 58, { shape: 'circle', size: 7, color: GOLD }));
    [212, 238, 264].forEach((x, i) => L('round' + (i + 1), x, 344, { shape: 'circle', size: 8, color: [1, .7, .3] }));
    L('wizard', RC[0], RC[1], { shape: 'circle', size: 17, color: WHT, glow: .8 });
    L('extra', 238, 520, { shape: 'circle', size: 8, color: [1, .55, .2] });
    // the bonus multipliers and shoot again
    [[196, 292], [224, 300], [252, 300], [280, 292]].forEach(([x, y], i) => L('bx' + (i + 2), x, y, { shape: 'circle', size: 6.5, color: GOLD }));
    L('shootAgain', 238, 232, { shape: 'tri', size: 11, color: RED, rot: 90 });
    // in/outlanes, the kickback, the spinner
    L('inL', 76, 290, { shape: 'arrow', rot: -60, size: 7, color: GOLD }); L('inR', 400, 290, { shape: 'arrow', rot: -120, size: 7, color: GOLD });
    L('outL', 34, 286, { shape: 'arrow', rot: -90, size: 7, color: RED }); L('outR', 442, 286, { shape: 'arrow', rot: -90, size: 7, color: RED });
    L('kickback', 34, 190, { shape: 'arrow', rot: 90, size: 9, color: GRN });
    L('spin', 38, 616, { shape: 'circle', size: 6, color: ICE });
    // the top lanes
    [313, 359, 405].forEach((x, i) => L('lane' + (i + 1), x, 912, { shape: 'circle', size: 6, color: GOLD }));
    // the stand-ups and drops
    L('t1', 250, 676, { shape: 'circle', size: 5.5, color: GRN }); L('t2', 270, 684, { shape: 'circle', size: 5.5, color: GRN });
    [[190, 878], [214, 896], [238, 912]].forEach(([x, y], i) => L('u' + (i + 1), x + 13, y - 10, { shape: 'circle', size: 5.5, color: VIO }));
    [[.23], [.49], [.75]].forEach(([k], i) => { const p = dp(k, 22); L('d' + (i + 1), p[0], p[1], { shape: 'rect', size: 4, sx: 1.6, rot: -24 + 90, color: RED }); });
    L('orbR', 455, 690, { shape: 'circle', size: 5.5, color: ICE });

    return B.T;
  }
  // a light smoothing of a rail path (a few passes of neighbour averaging, ends kept)
  function smooth(pts) { let p = pts; for (let k = 0; k < 3; k++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [0, 1, 2].map(j => (p[i - 1][j] + 2 * q[j] + p[i + 1][j]) / 4)); return p; }

  const api = { build, W, H, CX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  (root.PinTables = root.PinTables || {}).observatory = api; root.PinTable = api;
})(typeof self !== 'undefined' ? self : this);
