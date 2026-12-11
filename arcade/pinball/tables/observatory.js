/* =====================================================================
   Pinball — the first table's layout (real size, mm; see pinball/engine.js for the frame). No DOM.
   The layout of a modern single-level machine:
     · bottom: two flippers (3 in bats, a 44 mm gap), inlanes / outlanes, slingshots, a kickback in the left outlane
     · right: the shooter lane (plunger), its gate into the top arch; the skill-shot lanes under the arch
     · the shots in a fan, each facing the other flipper: the drop bank (left bulge), the left orbit (spinner), the left
       ramp, the dome (scoop) between two stand-ups, the right ramp, the right orbit, the extra-ball stand-ups (right bulge)
     · the ramps come back to their own side's inlane (left ramp → left flipper → right ramp → right flipper: a combo loop);
       the right ramp is the big one: a metal ramp up the right, a wireform once round the orrery, down the right side
     · the right orbit and the plunge go round the arch and down the left orbit; a ball round the arch from the left orbit
       is turned back by the top-right gate into the top lanes and the pops
     · upper right: three pop bumpers under the top lanes
   ===================================================================== */
(function (root) {
  'use strict';
  const P = root.PinPhys || (typeof require !== 'undefined' ? require('../engine.js') : null);
  const W = 514, H = 1080, CX = 238;           // the playfield (20.25 in wide); CX: the middle of the play area (left of the shooter lane)
  const D2R = Math.PI / 180;
  const ORR = [356, 984];                       // the orrery's centre (its sun) over the top lanes and the bumpers
  const LOOP_R = 76;                            // the right ramp's wireform circles the orrery at this radius

  function build() {
    const B = P.Builder({ W, H, slope: 6.5, balls: 4, drainY: -30, meta: { name: 'observatory', CX, pace: .8, orr: ORR, loopR: LOOP_R } });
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
    B.gate('g_shooter', [476, 798], [512, 830], { dir: 1 });   // up only: a ball coming round the arch can't fall back into the lane

    /* ---- the bottom: flippers, inlanes, outlanes, slingshots ---- */
    // 3 in bats (64 mm pivot to tip); the tips' rubbers 44 mm apart at rest
    B.flipper('fl', 154, 172, { side: 'left', len: 64, torque: 3.8e7, swing: 58, rest: -33 * D2R });
    B.flipper('fr', mx(154), 172, { side: 'right', len: 64, torque: 3.8e7, swing: 58, rest: (180 + 33) * D2R });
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

    /* ---- the orbits: lanes along both sides joined over the top (a ball made up one comes down the other) ---- */
    B.wall([[70, 594], [60, 660], [64, 740], [82, 820], [116, 880]], { r: 2, mat: 'metal', h: 40, style: 'orbit' });
    B.post(70, 590, 6, { style: 'rubberPost' });
    B.wall([[70, 590], [86, 578]], { r: 2, mat: 'metal', h: 32, style: 'guide' });
    B.spinner('spin', [20, 650], [58, 650]);
    B.rollover('orbL', 38, 700);
    B.wall([[434, 646], [436, 700], [436, 880], [428, 912]], { r: 2, mat: 'metal', h: 40, style: 'orbit' });
    B.post(432, 640, 6, { style: 'rubberPost' });
    B.wall([[474, 640], [474, 590], [468, 556], [452, 530], [432, 516], [420, 508], [426, 488], [446, 426], [460, 376], [460, 345]], { r: 2, mat: 'metal', h: 40, style: 'rail' });
    B.rollover('orbR', 455, 720);

    /* ---- the side faces: the drop bank on the left bulge (it faces the right flipper), the extra-ball stand-ups on the right
       bulge (they face the left flipper) — the outermost shots of the fan, clear of the ramps' and orbits' lines ---- */
    const dn = [76 / 83.1, -34 / 83.1], dp = (k, off) => [64 + (24 - 64) * k + dn[0] * off, 466 + (376 - 466) * k + dn[1] * off];
    const DK = [[.12, .34], [.38, .6], [.64, .86]];
    DK.forEach(([k0, k1], i) => B.drop('d' + (i + 1), dp(k0, 5), dp(k1, 5), { bank: 'L' }));
    // the right bulge's face from (424, 502) to (446, 432): three stand-ups on it, rubber posts at its ends
    const en = [-70 / 73.4, -22 / 73.4], ep = (k, off) => [424 + 22 * k + en[0] * off, 502 - 70 * k + en[1] * off];
    DK.forEach(([k0, k1], i) => B.target('u' + (3 - i), ep(k1, 4), ep(k0, 4)));
    B.post(424, 502, 5, { style: 'rubberPost' }); B.post(446, 432, 5, { style: 'rubberPost' });

    /* ---- the left ramp (telescope): its mouth faces the right flipper; clear plastic up, a wireform down the left side to
       the LEFT inlane (so the left flipper can shoot the right ramp next) ---- */
    const lrA = [90, 593], lrB = [152, 617];
    B.wall([[82, 576], lrA, [94, 690], [64, 708]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.wall([[160, 604], lrB, [156, 700]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.post(lrA[0], lrA[1], 5, { style: 'metalPost' }); B.post(lrB[0], lrB[1], 5, { style: 'metalPost' });
    const rampL = B.rail('rampL', { entry: { a: lrB, b: lrA }, path: rail3([[121, 620, 0], [124, 700, 24], [124, 790, 48], [112, 860, 64], [84, 892, 72], [54, 876, 74], [40, 820, 72], [36, 720, 64], [34, 620, 54], [34, 520, 42], [38, 440, 28], [50, 392, 15], [62, 368, 6]], 6), exit: { at: [72, 350], dir: -78 * D2R, k: .4 }, style: 'clear', wireFrom: .5 });
    // the diverter at the ramp's top: when it is switched (the lock is lit), the ball leaves on a wireform behind the dome and
    // drops into it through the back (it lands in the dome's scoop, as if shot there)
    {
      let bi = 0, bd = 1e9; rampL.path.forEach((p, i) => { const d = Math.hypot(p[0] - 114, p[1] - 856); if (d < bd) { bd = d; bi = i; } });
      const q = rampL.path[bi];
      B.branch('rampL', { at: rampL.cum[bi] / rampL.len, into: 'scoop', path: rail3([q, [140, 892, q[2] - 4], [184, 910, q[2] - 10], [222, 904, q[2] - 18], [240, 884, 30], [238, 866, 20], [238, 852, 12]], 5).slice(1) });
    }
    /* ---- the right ramp (eclipse): faces the left flipper. A polished metal ramp climbs the right side past the pop bumpers,
       a chrome wireform carries the ball once round the orrery (an orbit round the sun, rising as it goes), crosses over its
       own climb and comes down the right side to the RIGHT inlane ---- */
    const rrA = [326, 617], rrB = [388, 593];
    B.wall([[318, 604], rrA, [322, 700]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.wall([[396, 576], rrB, [386, 690]], { r: 2, mat: 'plastic', h: 30, style: 'rampSide' });
    B.post(rrA[0], rrA[1], 5, { style: 'metalPost' }); B.post(rrB[0], rrB[1], 5, { style: 'metalPost' });
    {
      const climb = rail3([[357, 620, 0], [358, 690, 20], [372, 752, 34], [404, 806, 44], [428, 862, 52], [434, 914, 58]], 6);
      // the loop climbs steadily in true height (the playfield's tilt counted: the wire rises most where the loop comes down the
      // table), so a ball that doesn't make it always rolls back out of the mouth (never rests in a hollow)
      const SN = Math.sin(6.5 * D2R), CS = Math.cos(6.5 * D2R), zFor = (y, h) => (h - y * SN) / CS;
      const loop = [], th0 = -20 * D2R, th1 = 282 * D2R, LN = 38, H0 = 62 * CS + (ORR[1] + Math.sin(th0) * LOOP_R) * SN;
      for (let k = 0; k <= LN; k++) { const t = k / LN, a = th0 + (th1 - th0) * t, y = ORR[1] + Math.sin(a) * LOOP_R; loop.push([ORR[0] + Math.cos(a) * LOOP_R, y, zFor(y, H0 + 28 * t)]); }
      const hE = H0 + 28, down = rail3([loop[LN], [410, 914, zFor(914, hE + 2)], [444, 904, zFor(904, hE + 3)], [466, 876, zFor(876, hE + 1)], [471, 800, 84], [468, 700, 70], [460, 600, 55], [458, 530, 44], [452, 450, 30], [432, 396, 16], [416, 368, 6]], 6).slice(1);
      const path = smooth(climb.concat(loop.slice(1), down));
      B.rail('rampR', { entry: { a: rrB, b: rrA }, path, exit: { at: [404, 350], dir: -102 * D2R, k: .4 }, style: 'metal', wireFrom: climb.length, side: .02 });
    }

    /* ---- the centre: the dome (scoop) on the middle line with a wide mouth, the two green stand-ups either side ---- */
    B.wall([[205, 698], [212, 730], [212, 770], [226, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.wall([[271, 698], [264, 730], [264, 770], [250, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.wall([[226, 794], [238, 801], [250, 794]], { r: 2, mat: 'metal', h: 36, style: 'scoop' });
    B.post(205, 694, 4, { style: 'rubberPost' }); B.post(271, 694, 4, { style: 'rubberPost' });
    B.scoop('scoop', 238, 774, { r: 20, vmax: 6500, eject: [-96 * D2R, 1250] });
    // the dome's stone base stands on the playfield: a ball going up past the scoop glances off it
    B.post(238, 834, 36, { vis: false, mat: 'wood' });
    // (each stand-up stands a full ball and more off the mouth's post: the channel between the telescope ramp's wall and the
    // dome must let a ball out)
    B.target('t1', [164, 652], [176, 666]);
    B.target('t2', [300, 666], [312, 652]);
    // behind each stand-up, a guide from the ramp's wall down onto its top end: a ball in the pocket beside the dome rolls off
    // toward the mouth's post (out), never into the corner between the wall and the target
    B.wall([[156, 688], [176, 667]], { r: 2, mat: 'metal', h: 30, style: 'guide' });
    B.wall([[322, 688], [300, 667]], { r: 2, mat: 'metal', h: 30, style: 'guide' });
    // and the pocket is closed from above: a wall from each ramp's inner wall up to the dome's stone base (a ball coming down
    // behind the dome slides off it under the ramp and out of the ramp's mouth)
    B.wall([[156, 700], [178, 768], [206, 812]], { r: 2, mat: 'metal', h: 36, style: 'guide' });
    B.wall([[322, 700], [298, 768], [270, 812]], { r: 2, mat: 'metal', h: 36, style: 'guide' });
    // the comet: a moving target that sweeps across the front of the dome in a slot (up during a round and the eclipse)
    B.mover('comet', [188, 612], [288, 612], { w: 26, speed: 125, pause: .4 });
    // the dome's doors: two brass blades that rise at the mouth's posts and fan out into a wide funnel (the extra ball, the wizard)
    B.lift('wingL', [[205, 694], [188, 662]]); B.lift('wingR', [[271, 694], [288, 662]]);

    /* ---- the upper right: the top lanes, the pop bumpers (the plunge feeds them) ---- */
    [290, 336, 382, 428].forEach(x => { B.wall([[x, 928], [x, 954]], { r: 2.5, mat: 'metal', h: 32, style: 'laneGuide' }); B.post(x, 956, 4, { style: 'metalPost' }); B.post(x, 926, 4.5, { style: 'rubberPost' }); });
    B.rollover('lane1', 313, 944); B.rollover('lane2', 359, 944); B.rollover('lane3', 405, 944);
    B.bumper('pop1', 318, 866); B.bumper('pop2', 396, 862); B.bumper('pop3', 356, 800);
    B.wall([[284, 930], [282, 892]], { r: 2, mat: 'metal', h: 32, style: 'guide' });
    // the top-right one-way gate across the arch: the plunge and the right orbit go through it; a ball round the arch from the
    // left orbit is turned back off it into the top lanes, down through the pop bumpers
    B.gate('g_top', [431, 960], [459, 981], { dir: 1 });
    B.post(284, 934, 4.5, { style: 'rubberPost' });
    // the orrery's magnet: on the top arch, where every orbit passes (under the orrery's catching arm). Armed, it catches the
    // ball, the arm lifts it, swings it round the gilded sun as a planet and sets it down in the middle top lane
    {
      // (it moves in under the loop's wireform before it rises, then circles inside it, high over the lanes)
      const OC = ORR, R = 40, a0 = Math.atan2(1031 - OC[1], 380 - OC[0]), a1 = Math.atan2(944 - OC[1], 359 - OC[0]) + Math.PI * 2, ride = [[380, 1031, 16], [OC[0] + Math.cos(a0) * R, OC[1] + Math.sin(a0) * R, 24], [OC[0] + Math.cos(a0) * R, OC[1] + Math.sin(a0) * R, 117]];
      for (let k = 1; k <= 40; k++) { const a = a0 + (a1 - a0) * k / 40; ride.push([OC[0] + Math.cos(a) * R, OC[1] + Math.sin(a) * R, 117]); }
      ride.push([359, 944, 40], [359, 944, 0]);
      B.magnet('orrery', 380, 1031, { r: 26, hold: .55, ride, rideT: 3.4, out: [-90 * D2R, 260] });
    }

    /* ---- the inserts (lamps): shot arrows, the constellation ring, the lanes, the bonus, the locks ---- */
    const L = (id, x, y, o) => B.lamp(id, x, y, o);
    const AMB = [1, .72, .28], GOLD = [1, .84, .42], ICE = [.55, .8, 1], RED = [1, .3, .22], GRN = [.4, 1, .55], VIO = [.78, .5, 1], WHT = [1, .96, .9];
    // shot arrows (rot: the direction they point, degrees; 90 = up the table)
    L('aOrbL', 40, 548, { shape: 'arrow', rot: 100, size: 13, color: ICE, sy: 1.3 });
    L('aDrop', 112, 398, { shape: 'arrow', rot: 156, size: 11, color: RED, sy: 1.25 });
    L('aRampL', 136, 556, { shape: 'arrow', rot: 112, size: 14, color: GOLD, sy: 1.35 });
    L('aScoop', 238, 640, { shape: 'arrow', rot: 90, size: 13, color: VIO, sy: 1.3 });
    L('aTgt', 196, 630, { shape: 'arrow', rot: 118, size: 10, color: GRN, sy: 1.2 });
    L('aRampR', 340, 556, { shape: 'arrow', rot: 68, size: 14, color: AMB, sy: 1.35 });
    L('aOrbR', 442, 574, { shape: 'arrow', rot: 80, size: 13, color: ICE, sy: 1.3 });
    // jackpot: a long insert under the dome's arrow (the jackpots are the two ramps, the super the dome)
    L('jackpot', 238, 566, { shape: 'rect', size: 6, sx: 2.6, sy: 1, rot: 90, color: GOLD });
    // the star chart (the centre dial): the five stars of tonight's constellation (they fill as the shots are made), the four
    // ranks round the lower rim, the three clear rounds (moon phases → the eclipse) under it, the wizard in the middle
    const RC = [238, 432];
    [160, 125, 90, 55, 20].forEach((a, i) => L('star' + (i + 1), RC[0] + Math.cos(a * D2R) * 44, RC[1] + Math.sin(a * D2R) * 44, { shape: 'star', size: 10, color: [.75, .88, 1], glow: .7 }));
    [225, 255, 285, 315].forEach((a, i) => L('rank' + (i + 1), RC[0] + Math.cos(a * D2R) * 58, RC[1] + Math.sin(a * D2R) * 58, { shape: 'circle', size: 7, color: GOLD }));
    [212, 238, 264].forEach((x, i) => L('round' + (i + 1), x, 344, { shape: 'circle', size: 8, color: [1, .7, .3] }));
    L('wizard', RC[0], RC[1], { shape: 'circle', size: 17, color: WHT, glow: .8 });
    L('extra', 238, 527, { shape: 'circle', size: 8, color: [1, .55, .2] });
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
    L('t1', 182, 646, { shape: 'circle', size: 5.5, color: GRN }); L('t2', 294, 646, { shape: 'circle', size: 5.5, color: GRN });
    DK.forEach(([k0, k1], i) => { const p = ep((k0 + k1) / 2, 18); L('u' + (3 - i), p[0], p[1], { shape: 'circle', size: 5.5, color: VIO }); });
    DK.forEach(([k0, k1], i) => { const p = dp((k0 + k1) / 2, 22); L('d' + (i + 1), p[0], p[1], { shape: 'rect', size: 4, sx: 1.6, rot: -24 + 90, color: RED }); });
    L('orbR', 455, 690, { shape: 'circle', size: 5.5, color: ICE });
    // the orrery's catch is armed (once a round): a small gold planet by each orbit's mouth (both orbits pass under it)
    L('magL', 40, 577, { shape: 'circle', size: 6, color: GOLD, glow: .6 }); L('magR', 447, 603, { shape: 'circle', size: 6, color: GOLD, glow: .6 });

    return B.T;
  }
  // a light smoothing of a rail path (a few passes of neighbour averaging, ends kept)
  function smooth(pts) { let p = pts; for (let k = 0; k < 3; k++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [0, 1, 2].map(j => (p[i - 1][j] + 2 * q[j] + p[i + 1][j]) / 4)); return p; }

  const api = { build, W, H, CX, ORR, LOOP_R };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  (root.PinTables = root.PinTables || {}).observatory = api; root.PinTable = api;
})(typeof self !== 'undefined' ? self : this);
