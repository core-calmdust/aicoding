/* =====================================================================
   Flick Links (フリックリンクス) — rules, physics and AI (no DOM: the portal, the rules course, the worker and the Node tools share it).
   · A hole is a map of hexagonal tiles (pointy-top, axial q / r), each with a surface (fairway, rough, green, bunker, water, trees,
     roads, buildings, conveyors, craters …), a level (its height in stacked tiles) and for some a direction and extras
     (ex.u a ramp up one level towards dir, ex.a a slope arrow's push, ex.w a warp pipe's pair; a conveyor runs along dir).
     The holes are data (golf/holes.js, made by golf/tools/gen_holes.js).
   · Units: cm on the table. The tee is near the player (+y), the green far (−y).
   · One flick = { ang (rad, board x/y), pow 0..1, club 's' (a lofted shot that flies) | 'p' (a putt that rolls) }.
     simulate() steps the ball (1/240 s) and records 60 fps frames: flight (gravity, wind, tree canopies, walls), bounces, rolling
     (surface friction, the slope of ramps and craters, slope arrows, conveyors, bumpers, warp pipes), the cup, water and OB.
   · Stroke play: every player plays the hole; after the tee shots the ball farthest from the cup plays next. Water / OB: one
     penalty stroke, the ball back where it was played from. A hole is given up at twice its par.
   · AI: candidate flicks simulated and scored with the hole's value field V (strokes still to play from a point, golf/holes.js,
     computed by value iteration in the tools); the levels differ in how many flicks they consider, how much they guard against
     their own error, and how much their hand wobbles (perform).
   ===================================================================== */
(function (root) {
  'use strict';
  const S = 7;                          // hex circumradius (cm): flat-top tiles, 12.1 cm across the flats (top to bottom)
  const SQ3 = Math.sqrt(3), FLAT = SQ3 * S;  // centre to centre of neighbours
  const H = 2.4;                        // one level of height (a stacked tile)
  const BR = .9, CUPR = 1.9;            // ball and cup radii
  const G = 520;                        // gravity on the table (cm/s², slower than real so a flight reads)
  const STEP = .55;                     // a step the ball rolls over; higher is a wall
  const DT = 1 / 240, FPS = 60, TMAX = 16;
  const CMAX = 50;                      // the full lofted shot's carry on level ground, calm, earth gravity
  const LOFT = 40 * Math.PI / 180;
  const PUTT_V = 90;                    // the full putt (cm/s)
  const CANOPY = 8;                    // trees stand this high above their tile
  const MILLR = 5.2, MILLW = 2.4;          // the windmill's sail length (cm) and its turn (rad/s)
  const BLDG = 3;                       // a building (a block, a machine, a dome) stands this many levels above its tile
  const PUSH = 26, CONV = 150;          // slope arrows / conveyors (cm/s²)
  const ITEMR = 1.7;                    // an item capsule's pick-up radius
  // the skills an item gives (one use each, up to 2 held): power — the flick goes 1.5× (a putt 1.4×) as far · spin — it stops
  // where it first lands · calm — no wind · magnet — the cup draws it in (2.2× as wide, takes it faster) · ghost — trees and
  // buildings do not stop it in flight · float — it skips over water · guide — the whole path is shown while aiming
  const SKILLS = ['power', 'spin', 'calm', 'magnet', 'ghost', 'float', 'guide'];
  // axial neighbours, flat-top (columns run along y: 2 = straight up the board towards the green, 5 = back to the tee);
  // DIRV their unit vectors in board x / y (y towards the player)
  const NB = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const center = (q, r) => [S * 1.5 * q, S * SQ3 * (r + q / 2)];
  const DIRV = NB.map(([q, r]) => { const [x, y] = center(q, r); const d = Math.hypot(x, y); return [x / d, y / d]; });
  // surfaces: mu = rolling deceleration (cm/s²), e = bounce (vertical), f = the speed kept on landing, hz = a hazard (water / acid)
  const SURF = {
    T: { mu: 85, e: .3, f: .46 }, F: { mu: 85, e: .3, f: .46 }, R: { mu: 104, e: .24, f: .42 },   /* (2026-12-04 ユーザー：草のペナルティが重すぎる — 190 / .28 before) */ G: { mu: 44, e: .2, f: .5 },
    B: { mu: 700, e: 0, f: .07 }, W: { hz: 1, mu: 0, e: 0, f: 0 }, L: { hz: 1, mu: 0, e: 0, f: 0 }, X: { mu: 150, e: .18, f: .32, tree: 1 },
    V: { void: 1 }, A: { mu: 40, e: .42, f: .66 }, S: { mu: 52, e: .4, f: .6 }, H: { mu: 46, e: .4, f: .8, bld: 1 },
    M: { mu: 44, e: .45, f: .64 }, C: { mu: 46, e: .42, f: .6, conv: 1 }, K: { mu: 44, e: .45, f: .64, bump: 1 }, P: { mu: 44, e: .42, f: .6, warp: 1 },
    D: { mu: 100, e: .2, f: .42 }, O: { mu: 100, e: .2, f: .42, crater: 1 }, E: { mu: 100, e: .2, f: .42, bld: 1, dome: 1 },
    Y: { mu: 60, e: .45, f: .62 }, N: { mu: 115, e: .22, f: .4 },
    // (2026-12-04 コース拡充) snow fields: ice (it slides on and on) and deep snow (it plugs where it lands); the volcano: lava (a hazard)
    // and geysers (a vent that throws a rolling ball high, along its dir); the jungle: rapids (a river that carries the ball, no penalty)
    I: { mu: 13, e: .32, f: .88, ice: 1 }, Z: { mu: 300, e: .04, f: .14 }, Q: { hz: 1, lava: 1, mu: 0, e: 0, f: 0 }, J: { mu: 70, e: .3, f: .5, jump: 1 },
    U: { mu: 22, e: .3, f: .7, conv: 1, rap: 1 },
    // (2026-12-04 コース拡充 第2弾) the sky islands: fans (an updraft that holds a ball in the air over them, a hop from the middle);
    // the reef: bubble vents (a gentle lift) and water all round (drag on every flight, see h.drag); the haunted manor: a cursed floor
    // (rolling over its sigil turns the ball back); the toy box: a windmill whose sails sweep round the middle of its tile
    // (2026-12-05 新コース：お菓子の国) jelly: a ball that lands on it springs up again and keeps its pace (the way over the chocolate);
    // caramel: it sticks where it lands and a roll dies in it. The chocolate river is water in another colour (W)
    // (2026-12-05 新コース：スターダスト) a gravity well: within two tiles of it everything — rolling or in flight — is drawn towards its
    // middle (most strongly half way in), so a shot past it bends and a ball that stops too near slides in
    // (2026-12-05 新コース：クロックタワー) a gear: a wheel turning under the ball — whatever rolls onto it is carried round (dir odd: the
    // other way) and thrown off its rim; only at its very middle does a ball lie still. The clock's hands are the windmill's sails (w)
    r: { mu: 50, e: .4, f: .6, gear: 1 },
    // (2026-12-05 新コース：巨人の食卓) a spoon: a ball that comes to rest in its bowl is flung — once a shot — up and on along the tile's dir
    s: { mu: 120, e: .15, f: .4, cat: 1 },
    // (2026-12-05 新コース：クリスタルケイブ) a boost crystal: a ball rolling over it is driven on the way it is already going (not a set
    // way, as the arrows are); cave moss: deep and wet, it holds a ball
    x: { mu: 30, e: .35, f: .95, boost: 1 }, m: { mu: 260, e: .1, f: .3 },
    g: { mu: 70, e: .3, f: .5, grav: 1 },
    j: { mu: 60, e: .86, f: .93, jelly: 1 }, c: { mu: 430, e: .02, f: .1, sticky: 1 },
    f: { mu: 60, e: .35, f: .55, fan: 1 }, b: { mu: 90, e: .25, f: .45, bub: 1 }, k: { mu: 70, e: .3, f: .5, curse: 1 }, w: { mu: 50, e: .4, f: .6, mill: 1 },
  };
  const isPlay = c => { const s = SURF[c]; return !!s && !s.void; };

  /* ---------- the hole ---------- */
  // h = { id, th, par, wind:[wx,wy], g (gravity factor), t: [[q, r, code, lv, dir, x]], tee:[q, r], cup:[x, y], V: {…} }
  function prep(h) {
    if (h._m) return h;
    const m = new Map();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, top = 0;
    h.t.forEach(a => {
      const [q, r, c, lv, dir, ex] = a, [x, y] = center(q, r);
      const o = { q, r, c, lv: lv || 0, dir: dir == null ? -1 : dir, ex: ex == null ? null : ex, x, y, s: SURF[c] || SURF.R, i: m.size };
      m.set(q + ',' + r, o);
      x0 = Math.min(x0, x - S); x1 = Math.max(x1, x + S); y0 = Math.min(y0, y - FLAT / 2); y1 = Math.max(y1, y + FLAT / 2);
      top = Math.max(top, (o.lv + (o.s.bld ? BLDG : 0)) * H);
    });
    h._m = m; h._b = { x0, x1, y0, y1, top };
    h._list = [...m.values()];
    // warp pipes: pairs by ex
    const wp = {}; h._list.forEach(o => { if (o.s.warp && o.ex) (wp[o.ex.w] = wp[o.ex.w] || []).push(o); }); h._warp = wp; h._grav = h._list.filter(o => o.s.grav);
    const tt = m.get(h.tee[0] + ',' + h.tee[1]); h._tee = tt ? [tt.x, tt.y] : [0, 0];
    h._gm = h.g || 1;
    return h;
  }
  function hexAt(x, y) {   // the axial hex containing board point x, y (flat-top)
    const qf = (2 / 3 * x) / S, rf = (-x / 3 + SQ3 / 3 * y) / S, sf = -qf - rf;
    let q = Math.round(qf), r = Math.round(rf); const s = Math.round(sf);
    const dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - sf);
    if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
    return [q, r];
  }
  const tileAt = (h, x, y) => { const [q, r] = hexAt(x, y); return h._m.get(q + ',' + r) || null; };
  // the ground's height under x, y on tile o (the top of a building: its roof)
  function groundOf(o, x, y) {
    if (!o) return -1e9;
    if (o.s.void) return -1e9;
    let z = o.lv * H;
    if (o.s.bld) return z + BLDG * H;
    if (o.ex && o.ex.u && o.dir >= 0) {   // a ramp: up one level towards dir
      const [dx, dy] = DIRV[o.dir], u = (x - o.x) * dx + (y - o.y) * dy;
      z += H * Math.max(0, Math.min(1, u / FLAT + .5));
    } else if (o.s.crater) {
      const d = Math.hypot(x - o.x, y - o.y), R = S * .86;
      if (d < R) z -= 2.6 * (1 - (d / R) * (d / R));
    }
    if (o.s.hz) z -= .6;
    return z;
  }
  // gravity wells: the pull at x, y (cm/s²) — nothing at the middle and at the rim, the most half way in
  const GRAVR = FLAT * 2.05, GRAVA = 190, _pv = [0, 0];
  function pullOf(h, x, y) { let ax = 0, ay = 0; for (const o of h._grav) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy); if (d < GRAVR && d > .05) { const a = GRAVA * Math.sin(Math.PI * d / GRAVR) / d; ax += dx * a; ay += dy * a; } } _pv[0] = ax; _pv[1] = ay; return _pv; }
  const ground = (h, x, y) => groundOf(tileAt(h, x, y), x, y);
  // slope arrows (ex.a): a gentle push along dir on that tile
  const arrowOf = o => o && o.dir >= 0 && o.ex && o.ex.a ? o.ex.a : 0;

  /* ---------- shots ---------- */
  // the clubs (2026-12-04 ユーザー：クラブを選べる方が): d ドライバー (far, low, runs on) · s アイアン (as before) · w ウェッジ (short, high,
  // stops; the one for the sand) · p パター (rolls). cmax: the full carry (cm, ×the gravity), loft, roll: how much of its speed a landing keeps
  const CLUBS = { d: { cmax: 60, loft: 24, roll: 1.2 }, s: { cmax: CMAX, loft: 40, roll: 1 }, w: { cmax: 34, loft: 54, roll: .55 }, p: { putt: 1 } };
  // the lie (2026-12-04 ユーザー：サンドのデメリットが低い): from a bunker only the wedge gets out cleanly; the rough holds back the long clubs
  const LIE = { B: { d: .3, s: .45, w: .85, p: .35 }, R: { d: .9, s: .97, w: 1, p: .9 }, N: { d: .85, s: .95, w: 1, p: .82 }, X: { d: .85, s: .95, w: 1, p: .82 } };
  function launch(h, shot, lie) {
    const p = Math.max(0, Math.min(1, shot.pow)), a = shot.ang, boost = shot.sk === 'power' ? 1 : 0, C = CLUBS[shot.club] || CLUBS.s, lk = (LIE[lie] || {})[shot.club] || 1;
    if (C.putt) { const v = (5 + (PUTT_V - 5) * Math.pow(p, 1.5)) * (boost ? 1.4 : 1) * lk; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, air: false }; }
    const LF = C.loft * Math.PI / 180, carry = (2.5 + (C.cmax - 2.5) * Math.pow(p, 1.25)) * (boost ? 1.5 : 1) * lk, v = Math.sqrt(carry * G / Math.sin(2 * LF));
    return { vx: Math.cos(a) * v * Math.cos(LF), vy: Math.sin(a) * v * Math.cos(LF), vz: v * Math.sin(LF), air: true };
  }
  // the turf's own say (2026-12-04 ユーザー：確定要素が強い → リアルな感じ): each flick has its own small luck — a gust in the wind, a kick on
  // each landing, the grain of the turf where it rolls onto a new tile. Seeded by the flick itself (both online players see the same);
  // o.nominal: none of it (the aiming guide, the AI's first look)
  // o.nowind: no wind at all (2026-12-07 ユーザー：風は読み要素 → the aiming guide is drawn in still air; the wind is the player's to read)
  function luckOf(shot) { let s = 2166136261; for (const v of [Math.round(shot.ang * 1e4), Math.round(shot.pow * 1e4), (shot.club || 's').charCodeAt(0)]) { s ^= v & 0xffffffff; s = Math.imul(s, 16777619) >>> 0; } return rng(s); }

  // simulate one flick of the ball at (x, y). o.frames: record 60 fps frames [x, y, z, …]. o.fast: no events / frames
  // → { end: [x, y], z, res: 'rest' | 'cup' | 'water' | 'ob', frames, events: [{ t, k, v }], tAir }
  function simulate(h, x, y, shot, o) {
    prep(h); o = o || {};
    const t0 = tileAt(h, x, y), L = launch(h, shot, t0 && t0.c), gm = h._gm, g = G * gm, sk = shot.sk || '', LU = o.nominal ? null : luckOf(shot), CL = CLUBS[shot.club] || CLUBS.s;
    const gust = LU ? 1 + gauss(LU) * .22 : 1, gA = LU ? gauss(LU) * .12 : 0, W0 = sk === 'calm' || o.nowind ? [0, 0] : h.wind || [0, 0], W = [(W0[0] * Math.cos(gA) - W0[1] * Math.sin(gA)) * gust, (W0[0] * Math.sin(gA) + W0[1] * Math.cos(gA)) * gust];
    const kick = (k) => { if (!LU) return; const a = gauss(LU) * k, f = 1 + gauss(LU) * k * .8, c = Math.cos(a), sn = Math.sin(a), ux = vx * c - vy * sn, uy = vx * sn + vy * c; vx = ux * f; vy = uy * f; };
    const ghost = sk === 'ghost', float = sk === 'float', CR = sk === 'magnet' ? CUPR * 2.2 : CUPR, CAPK = sk === 'magnet' ? 1.6 : 1;
    let spin = sk === 'spin';
    // the items still on the board ([x, y, kind] …): the ball picks up those it passes close to (rolling, or low in flight)
    const items = o.items || null, got = [];
    let vx = L.vx, vy = L.vy, vz = L.vz, air = L.air;
    let cur = tileAt(h, x, y), z = groundOf(cur, x, y);
    if (z < -1e8) z = 0;
    const cx = h.cup[0], cy = h.cup[1];
    const frames = o.frames ? [x, y, z] : null, events = o.fast ? null : [];
    let lastJump = -1, wallT = -1, wN = [0, 0], gapT = null, t = 0, nextF = 1 / FPS, res = 'rest', tree = false, still = 0, lastWarp = null, lastBump = -1, tAir = 0, landed = 0, flung = false;
    const ev = (k, v, ex) => { if (events) events.push(Object.assign({ t, k, v: v || 0 }, ex || {})); };
    const out = r => { res = r; };
    for (let n = 0; t < TMAX; n++) {
      t += DT;
      if (air) {
        tAir += DT;
        vx += W[0] * DT; vy += W[1] * DT; vz -= g * DT;
        if (h._grav.length) { const p = pullOf(h, x, y); vx += p[0] * .62 * DT; vy += p[1] * .62 * DT; }
        if (h.drag) { const k = 1 - h.drag * DT; vx *= k; vy *= k; vz *= 1 - h.drag * .6 * DT; }
        { const ft = tileAt(h, x, y); if (ft && ft.s.fan && z < ft.lv * H + 46) vz += g * 1.55 * DT; }
        const nx = x + vx * DT, ny = y + vy * DT, nz = z + vz * DT;
        const nt = tileAt(h, nx, ny), gz = groundOf(nt, nx, ny);
        // into the trees: the canopy catches it (once), it drops
        // (2026-12-04 ユーザー：林のタイルからウェッジが全く飛ばない — a ball played from under the trees was caught by its own tile's canopy
        // at once: the canopy only catches a ball coming down into it from another tile — a rising ball finds its way out between the trunks)
        if (nt && nt.s.tree && nt !== t0 && vz < 0 && nz < nt.lv * H + CANOPY && !tree && !ghost && nt !== gapT && !(LU && LU() < .35 && (gapT = nt))) { tree = true; vx *= .32; vy *= .32; vz = Math.min(vz, 0) * .3; ev('tree', Math.hypot(vx, vy) * 5); }   // (a gap in the leaves now and then; a lower canopy)
        if (gz < -1e8) {   // over a chasm / off the board: it falls; gone when it is well below the board
          x = nx; y = ny; z = nz; cur = nt;
          if (z < -3 * H) { out('ob'); break; }
        } else if (nz <= gz) {
          // landing on top of the tile (it came from above its top), or a side wall (a higher tile, a building) hit in flight
          const wall = z < gz - .4 && nt !== cur;
          if (wall && ghost && nt.s.bld) { x = nx; y = ny; z = nz; cur = nt; }
          else if (wall) {
            const [ex, ey] = edgeNormal(cur, nt, x, y, nx, ny), d = vx * ex + vy * ey;
            if (d < 0) { vx -= 1.45 * d * ex; vy -= 1.45 * d * ey; } vx *= .7; vy *= .7;
            ev('wall', Math.abs(d));
          } else {
            x = nx; y = ny; cur = nt; z = gz;
            if (nt.s.bld) { ev('roof', -vz); out('ob'); break; }
            if (nt.s.hz && !(float && -vz > 25)) { ev('splash', -vz); out('water'); break; }
            // straight into the cup
            const dc = Math.hypot(x - cx, y - cy);
            if (dc < CR - .4 && Math.hypot(vx, vy) < 30 * CAPK && -vz < 120) { ev('cup', 1); res = 'cup'; x = cx; y = cy; break; }
            const s = nt.s.hz ? { e: .55, f: .88 } : nt.s, vh = Math.hypot(vx, vy);
            ev(nt.s.hz ? 'skip' : 'land', -vz, { s: nt.c });
            landed++;
            vz = -vz * s.e; { const rf = Math.min(.97, s.f * (landed === 1 ? CL.roll || 1 : 1)); vx *= rf; vy *= rf; }
            kick(nt.c === 'G' ? .05 : nt.c === 'F' || nt.c === 'T' ? .1 : .16);
            if (spin && !nt.s.hz) { spin = false; vx *= .12; vy *= .12; vz *= .3; ev('spin', vh); }
            if ((vz < 38 || s.e === 0) && !nt.s.hz) { air = false; vz = 0; }
            else if (nt.s.hz && vz < 38) vz = 38;
            if (nt.c === 'B') { vx *= .4; vy *= .4; }
            void vh;
          }
        } else { x = nx; y = ny; z = nz; cur = nt; }
      } else {
        // rolling
        const s = cur ? cur.s : SURF.F;
        let ax = 0, ay = 0;
        // slope of the ground (ramps, craters) — within this tile
        const e = .3, gx = (groundOf(cur, x + e, y) - groundOf(cur, x - e, y)) / (2 * e), gy = (groundOf(cur, x, y + e) - groundOf(cur, x, y - e)) / (2 * e);
        if (isFinite(gx) && isFinite(gy) && Math.abs(gx) < 5 && Math.abs(gy) < 5) { ax -= g * .72 * gx; ay -= g * .72 * gy; }
        const ar = arrowOf(cur); if (ar) { ax += DIRV[cur.dir][0] * PUSH * ar; ay += DIRV[cur.dir][1] * PUSH * ar; }
        if (h._grav.length) { const p = pullOf(h, x, y); ax += p[0]; ay += p[1]; }
        if (s.boost) { const v = Math.hypot(vx, vy); if (v > 4) { ax += vx / v * 240; ay += vy / v * 240; } }
        if (s.gear) { const dx = x - cur.x, dy = y - cur.y, d = Math.hypot(dx, dy); if (d > .2) { const k = CONV * Math.min(1, d / 1.6) / d * (cur.dir & 1 ? -1 : 1); ax -= dy * k; ay += dx * k; } }
        if (s.conv && cur.dir >= 0) { const k = s.rap ? 1.5 : 1; ax += DIRV[cur.dir][0] * CONV * k; ay += DIRV[cur.dir][1] * CONV * k; }
        // (2026-12-04 ユーザー：ベルトと壁でボールが引っかかる) pushed (belt, arrow) against a wall it just touched: the push into the wall is
        // taken out, so the ball slides along the wall instead of bouncing on the spot
        if (t - wallT < .15) { const dn = ax * wN[0] + ay * wN[1]; if (dn < 0) { ax -= dn * wN[0]; ay -= dn * wN[1]; } }
        let mu = s.mu * (cur && cur.s.tree ? 1.8 : 1) * (gm < 1 ? .75 + .25 * gm : 1);
        vx += ax * DT; vy += ay * DT;
        let sp = Math.hypot(vx, vy);
        const dv = mu * DT;
        if (sp <= dv) {
          // at rest unless the push beats friction
          if (Math.hypot(ax, ay) <= mu * 1.02) { vx = vy = 0; still++; if (still > 6) { if (s.cat && !flung && cur.dir >= 0) { flung = true; still = 0; vx = DIRV[cur.dir][0] * 46; vy = DIRV[cur.dir][1] * 46; vz = 235; air = true; ev('geyser', 60); } else break; } }
          else { vx = ax * DT * .5; vy = ay * DT * .5; }
        } else { vx -= vx / sp * dv; vy -= vy / sp * dv; still = 0; }
        sp = Math.hypot(vx, vy);
        const nx = x + vx * DT, ny = y + vy * DT, nt = tileAt(h, nx, ny), gz = groundOf(nt, nx, ny);
        if (gz < -1e8) { x = nx; y = ny; cur = nt; air = true; vz = 0; ev('edge', sp); }
        else if (gz - z > STEP) {   // a wall (a higher tile, a building): bounce back off the edge between the tiles
          const [ex, ey] = edgeNormal(cur, nt, x, y, nx, ny), d = vx * ex + vy * ey;
          wallT = t; wN = [ex, ey];
          if (d < 0) { vx -= (d > -12 ? 1.05 : 1.5) * d * ex; vy -= (d > -12 ? 1.05 : 1.5) * d * ey; vx *= .8; vy *= .8; }
          ev('wall', Math.abs(d));
        } else if (gz < z - STEP) { x = nx; y = ny; cur = nt; air = true; vz = 0; ev('drop', sp); }
        else {
          x = nx; y = ny; z = gz;
          if (nt !== cur) { cur = nt; if (nt.s.hz) { ev('splash', sp); out('water'); break; } kick(nt.c === 'G' ? .012 : .035); }
        }
        if (cur && cur.s.hz) { ev('splash', sp); out('water'); break; }
        // the cup
        const dc = Math.hypot(x - cx, y - cy);
        if (dc < CR) {
          const cap = 42 * CAPK * (1 - dc / CR * .6);
          if (sp < cap) { ev('cup', 1); res = 'cup'; x = cx; y = cy; break; }
          // a lip-out: the rim turns it a little and slows it
          if (!o._lip || o._lip < t - .05) { o._lip = t; const nxx = (x - cx) / (dc || 1), nyy = (y - cy) / (dc || 1), cr = vx * nyy - vy * nxx; const k = .35 * (1 - dc / CR); vx += -nyy * cr * k; vy += nxx * cr * k; vx *= .82; vy *= .82; ev('lip', sp); }
        }
        // a bumper's post (the middle of a K tile)
        if (cur && cur.s.bump) {
          const bx = x - cur.x, by = y - cur.y, bd = Math.hypot(bx, by), R = 2.6 + BR;
          if (bd < R && lastBump !== cur.i) {
            const nxx = bx / (bd || 1), nyy = by / (bd || 1), d = vx * nxx + vy * nyy;
            if (d < 0) { vx -= 2 * d * nxx; vy -= 2 * d * nyy; const k = Math.max(1.15, 85 / Math.max(1, Math.hypot(vx, vy))); vx *= Math.min(k, 3); vy *= Math.min(k, 3); }
            x = cur.x + nxx * R; y = cur.y + nyy * R; lastBump = cur.i; ev('bump', Math.hypot(vx, vy));
          } else if (bd >= R + .5) lastBump = -1;
        }
        // a fan's hub / a bubble vent: a hop up (gentler than a geyser's), the way it was going
        if (cur && (cur.s.fan || cur.s.bub) && lastJump !== cur.i && Math.hypot(x - cur.x, y - cur.y) < 2.6) { vz = cur.s.fan ? 150 : 120; air = true; lastJump = cur.i; vx *= .9; vy *= .9; ev(cur.s.fan ? 'fan' : 'bubble', 1); }
        // the cursed sigil: the ball is turned back the way it came
        if (cur && cur.s.curse && lastJump !== cur.i && Math.hypot(x - cur.x, y - cur.y) < 2.6) { vx *= -.8; vy *= -.8; lastJump = cur.i; ev('curse', Math.hypot(vx, vy)); }
        // the windmill: one sail pair (two arms) turning about the tile's middle; an arm meeting the ball strikes it aside
        if (cur && cur.s.mill) {
          const bx = x - cur.x, by = y - cur.y, rr = Math.hypot(bx, by);
          if (rr > 2.2 && rr < MILLR) {   // (the hub is a tunnel: the ball runs under it)
            const th = (t + ((shot && shot.mt) || 0)) * MILLW + cur.i * 1.3, phi = Math.atan2(by, bx);   // (shot.mt: where the sails stood when the ball was struck — they turn all the time, 2026-12-05)
            for (let k = 0; k < 2; k++) { const a = th + k * Math.PI, dA = Math.atan2(Math.sin(phi - a), Math.cos(phi - a));
              if (Math.abs(dA) * rr < BR + .5) { const sg = dA >= 0 ? 1 : -1, nx = -Math.sin(a) * sg, ny = Math.cos(a) * sg, d = vx * nx + vy * ny, arm = MILLW * rr * (sg > 0 ? 1 : -1);
                const rel = d - Math.max(0, arm); if (rel < 0) { vx -= 1.6 * rel * nx; vy -= 1.6 * rel * ny; }
                x = cur.x + Math.cos(a + sg * (BR + .55) / rr) * rr; y = cur.y + Math.sin(a + sg * (BR + .55) / rr) * rr; ev('mill', Math.abs(rel)); break; } }
          }
        }
        // a geyser: rolling over the vent (the middle of a J tile) throws the ball up, on along the tile's dir (or the way it was going)
        if (cur && cur.s.jump && lastJump !== cur.i && Math.hypot(x - cur.x, y - cur.y) < 2.8) {
          const sp2 = Math.max(Math.hypot(vx, vy), 55), d = cur.dir >= 0 ? DIRV[cur.dir] : [vx / (Math.hypot(vx, vy) || 1), vy / (Math.hypot(vx, vy) || 1)];
          vx = d[0] * sp2 * .9; vy = d[1] * sp2 * .9; vz = 230; air = true; lastJump = cur.i; ev('geyser', sp2);
        } else if (cur && !cur.s.jump && !cur.s.fan && !cur.s.bub && !cur.s.curse) lastJump = -1;
        // a warp pipe: rolling into the mouth (the middle of the tile) brings it out of its partner's, along that tile's dir
        if (cur && cur.s.warp && cur !== lastWarp) {
          if (Math.hypot(x - cur.x, y - cur.y) < 2.4) {
            const pair = (h._warp[cur.ex && cur.ex.w] || []).find(w => w !== cur);
            if (pair) { const sp2 = Math.max(Math.hypot(vx, vy), 40), d = pair.dir >= 0 ? DIRV[pair.dir] : [0, -1]; x = pair.x + d[0] * 3; y = pair.y + d[1] * 3; vx = d[0] * sp2; vy = d[1] * sp2; cur = pair; lastWarp = pair; z = groundOf(pair, x, y); ev('warp', sp2, { a: cur.i }); }
          }
        } else if (cur && !cur.s.warp) lastWarp = null;
      }
      if (items) for (let i = 0; i < items.length; i++) { const it = items[i]; if (!it || got.includes(i)) continue; if (Math.hypot(x - it[0], y - it[1]) < ITEMR + BR && z < groundOf(tileAt(h, it[0], it[1]), it[0], it[1]) + 4.5) { got.push(i); ev('item', 1, { i }); } }
      if (frames && t >= nextF) { frames.push(x, y, z); nextF += 1 / FPS; }
    }
    // (2026-12-04 ユーザー：カップインが一時停止するよう) into the cup: the ball runs on from where it reached the rim to the middle and
    // drops below the surface in a few frames, instead of appearing at the middle at once and resting there
    if (frames && res === 'cup' && frames.length >= 3) {
      const n0 = frames.length - 3, ex = frames[n0], ey = frames[n0 + 1], ez = frames[n0 + 2], gz = groundOf(tileAt(h, cx, cy), cx, cy);
      for (let i = 1; i <= 14; i++) { const k = i / 14, e2 = 1 - (1 - k) * (1 - k); frames.push(ex + (cx - ex) * Math.min(1, e2 * 1.4), ey + (cy - ey) * Math.min(1, e2 * 1.4), Math.min(ez, gz) - BR * 2.6 * k * k); }
    } else if (frames) frames.push(x, y, z);
    return { end: [x, y], z, res, frames, events, tAir, landed, got };
  }
  // the outward normal of the wall between tile a (where the ball is) and b (the one it would enter), pointing back into a
  function edgeNormal(a, b, x, y, nx, ny) {
    if (a && b && a !== b) { const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
    const dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d];
  }

  /* ---------- the value field: strokes still to play from a point ---------- */
  // V.t[i] per tile (by its index in h.t), V.g = [[x, y, v] …] the fine samples on the green
  function value(h, x, y) {
    prep(h);
    if (!h.V) return Math.hypot(x - h.cup[0], y - h.cup[1]) / 50 + 1;
    const o = tileAt(h, x, y); if (!o || o.s.void || o.s.hz || o.s.bld) return 9;
    const lieV = o.c === 'B' ? .45 : 0;   // (a bunker costs more now: only a wedge gets out — 2026-12-04)
    return lieV + value0(h, x, y, o);
  }
  function value0(h, x, y, o) {
    const dc = Math.hypot(x - h.cup[0], y - h.cup[1]);
    if (o.c === 'G' && h.V.g && h.V.g.length) {   // on the green: the nearest fine samples on the same tile level
      let ws = 0, vs = 0;
      for (const s of h.V.g) { const d = Math.hypot(s[0] - x, s[1] - y); if (d > 16) continue; const w = 1 / (d * d + 4); ws += w; vs += w * s[2]; }
      if (ws > 0) return Math.max(dc < 3 ? 1 : 1.02, vs / ws);
    }
    // the tile and its level neighbours, weighted by distance
    let ws = 0, vs = 0; const own = h.V.t[o.i];
    const add = (t, w) => { const v = h.V.t[t.i]; if (v == null || v >= 9) return; ws += w; vs += w * v; };
    add(o, 1 / (Math.hypot(x - o.x, y - o.y) ** 2 + 9));
    for (const [dq, dr] of NB) { const t = h._m.get((o.q + dq) + ',' + (o.r + dr)); if (!t || t.c !== o.c || Math.abs(t.lv - o.lv) > 0 || t.s.hz || t.s.void) continue; add(t, 1 / (Math.hypot(x - t.x, y - t.y) ** 2 + 9)); }
    return ws ? vs / ws : (own == null ? 9 : own);
  }

  /* ---------- items (the item rule): three capsules per hole, placed from the hole's own id (the same on every device) ---------- */
  function itemsOf(h) {
    prep(h); if (h._items) return h._items;
    let sd = 0; for (const ch of h.id || 'x') sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;
    const R = rng(sd + 77), tee = h._tee, cup = h.cup, L = Math.hypot(cup[0] - tee[0], cup[1] - tee[1]) || 1;
    const ok = h._list.filter(o => !o.s.void && !o.s.hz && !o.s.bld && !o.s.tree && !o.s.warp && !o.s.bump && o.c !== 'T' && o.c !== 'G' && !(o.ex && o.ex.u)).map(o => {
      const tt = ((o.x - tee[0]) * (cup[0] - tee[0]) + (o.y - tee[1]) * (cup[1] - tee[1])) / (L * L); return { o, tt };
    }).filter(a => a.tt > .15 && a.tt < .9);
    const out = [], kinds = SKILLS.slice();
    for (let k = 0; k < 3 && ok.length; k++) {
      const band = ok.filter(a => a.tt >= .15 + k * .25 - .05 && a.tt < .15 + (k + 1) * .25 + .1), from = band.length ? band : ok;
      const a = from[Math.floor(R() * from.length)]; ok.splice(ok.indexOf(a), 1);
      const kind = kinds.splice(Math.floor(R() * kinds.length), 1)[0];
      out.push([Math.round((a.o.x + (R() - .5) * 4) * 100) / 100, Math.round((a.o.y + (R() - .5) * 4) * 100) / 100, kind]);
    }
    return (h._items = out);
  }

  /* ---------- rules ---------- */
  // a match: { holes: [hole ids], n players, first }
  function newMatch(o) {
    const n = o.n || 2;
    return { holes: o.holes.slice(), hi: 0, n, order: Array.from({ length: n }, (_, i) => (i + (o.first || 0)) % n),
      card: Array.from({ length: n }, () => []), balls: null, turn: -1, over: false, holeOver: false,
      itemsOn: !!o.items, items: [], inv: Array.from({ length: n }, () => []) };
  }
  function teeSpots(h, n) { prep(h); const [x, y] = h._tee; return Array.from({ length: n }, (_, i) => [x + (i - (n - 1) / 2) * 2.8, y + 1.5]); }
  function startHole(m, h) {
    prep(h);
    const sp = teeSpots(h, m.n);
    m.balls = sp.map(([x, y], i) => ({ x, y, z: ground(h, x, y), lx: x, ly: y, st: 0, done: false, tee: true, p: i }));
    m.holeOver = false; m.par = h.par; m.cap = 2 * h.par;
    m.items = m.itemsOn ? itemsOf(h).map(a => a.slice()) : [];
    m.turn = nextTurn(m, h);
    return m;
  }
  // who plays: on the tee in the honour order; then the ball farthest from the cup (not holed)
  function nextTurn(m, h) {
    const left = m.balls.filter(b => !b.done); if (!left.length) return -1;
    const tee = m.order.map(i => m.balls[i]).find(b => !b.done && b.tee); if (tee) return tee.p;
    let best = null, bd = -1; m.order.forEach(i => { const b = m.balls[i]; if (b.done) return; const d = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]); if (d > bd + 1e-6) { bd = d; best = b; } });
    return best.p;
  }
  // the result of a flick for the ball to play → { m (new match), info: { res, pen, holed, gaveUp } }
  function apply(m, h, sim, sk) {
    const M = clone(m), b = M.balls[M.turn], info = { res: sim.res, pen: 0, holed: false, gaveUp: false, p: M.turn, got: [], used: sk || '' };
    b.st++; b.tee = false;
    // the skill used is spent; items picked up are held (up to 2; a third replaces the oldest) and leave the board
    const inv = M.inv[b.p]; if (sk) { const i = inv.indexOf(sk); if (i >= 0) inv.splice(i, 1); }
    (sim.got || []).forEach(i => { const it = M.items[i]; if (!it) return; M.items[i] = null; inv.push(it[2]); if (inv.length > 2) inv.shift(); info.got.push(it[2]); });
    if (sim.res === 'water' || sim.res === 'ob') { b.st++; info.pen = 1; b.x = b.lx; b.y = b.ly; }
    else if (sim.res === 'cup') { b.done = true; info.holed = true; b.x = h.cup[0]; b.y = h.cup[1]; }
    else { b.x = sim.end[0]; b.y = sim.end[1]; }
    b.z = ground(h, b.x, b.y); b.lx = b.x; b.ly = b.y;
    if (!b.done && b.st >= M.cap) { b.done = true; b.st = M.cap; info.gaveUp = true; }
    if (b.done) M.card[b.p][M.hi] = b.st;
    M.turn = nextTurn(M, h);
    if (M.turn < 0) {
      M.holeOver = true;
      // the honour on the next tee: the lowest score on this hole first (ties keep the order)
      const sc = M.card.map(c => c[M.hi]);
      M.order = M.order.slice().sort((a, c) => sc[a] - sc[c]);
      if (M.hi >= M.holes.length - 1) M.over = true;
    }
    return { m: M, info };
  }
  function nextHole(m) { const M = clone(m); M.hi++; return M; }
  const total = (m, p) => m.card[p].reduce((a, v) => a + (v || 0), 0);
  function winner(m) {   // -1 a tie
    const t = m.card.map((c, p) => total(m, p)), lo = Math.min(...t), w = t.filter(v => v === lo).length > 1 ? -1 : t.indexOf(lo);
    return w;
  }
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- AI ---------- */
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function gauss(R) { let u = 0, v = 0; while (u === 0) u = R(); while (v === 0) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // the hand's error of a level (1..20) or of a person (lv 0): angle sd (rad) and the relative power sd
  function handOf(lv, club) {
    const dk = club === 'd' ? 1.35 : club === 'w' ? .8 : 1;   // (the driver is the hardest to hit straight)
    if (!lv) return club === 'p' ? { a: .006, p: .03 } : { a: .012 * dk, p: .035 * dk };
    const k = (lv - 1) / 19;
    // (2026-12-04 ユーザー：AIは下〜中を強めに、上ももう少し強く) every hand steadier, the lower and middle levels most
    if (club !== 'p') return { a: (.045 * Math.pow(1 - k, 1.6) + .009 - .0065 * k) * dk, p: (.11 * Math.pow(1 - k, 1.6) + .026 - .019 * k) * dk };
    return club === 'p' ? { a: .03 * Math.pow(1 - k, 1.6) + .004 - .003 * k, p: .09 * Math.pow(1 - k, 1.6) + .02 - .014 * k } : { a: .07 * Math.pow(1 - k, 1.6) + .009, p: .17 * Math.pow(1 - k, 1.6) + .026 };
  }
  function wobble(shot, seed, lv) {
    const R = rng(seed || 7), e = handOf(lv || 0, shot.club), pk = .5 + .5 * shot.pow;
    const o = { ang: shot.ang + gauss(R) * e.a * pk, pow: Math.max(0, Math.min(1, shot.pow * (1 + gauss(R) * e.p))), club: shot.club }; if (shot.sk) o.sk = shot.sk; return o;
  }
  const perform = (shot, lv, seed) => wobble(shot, seed, lv);
  // the cost of a finished flick: strokes still to play after it (penalty strokes counted; water / OB back to the start)
  // (2026-12-04 ユーザー：AIが池ポチャを繰り返す) a hazard is judged dearer than the stroke it costs (pen: the AI's dislike of it), so a
  // shot that only sometimes finds the water is not chosen over a safe one that is nearly as good
  function costOf(h, x, y, sim, v0, pen) {
    if (sim.res === 'cup') return 0;
    if (sim.res === 'water' || sim.res === 'ob') return (pen || 1) + v0;
    // (2026-12-04 ユーザー：最上級でも高いタイルを越せず打ち切りに) a flick that leaves the ball where it was (a wall in the way, the map's value
    // there too hopeful) is a stroke thrown away: counted so, the AI lofts over the step instead of nudging the wall again
    const v = value(h, sim.end[0], sim.end[1]);
    if (Math.hypot(sim.end[0] - x, sim.end[1] - y) < 4) return Math.max(v, v0) + 1;
    if (v >= v0 - .05 && Math.hypot(sim.end[0] - h.cup[0], sim.end[1] - h.cup[1]) > Math.hypot(x - h.cup[0], y - h.cup[1]) - 2) return v + .6;   // (no better and no nearer: as good as wasted)
    return v;
  }
  // the levels: angles × powers looked at, how many of the best are re-checked against the hand's error, and how many samples
  function plan(lv) {
    const k = (lv - 1) / 19;
    return { na: Math.round(18 + 54 * k), np: Math.round(6 + 10 * k), top: Math.round(3 + 9 * k), ns: Math.round(5 + 6 * Math.sqrt(k)), slop: .5 * Math.pow(1 - k, 1.8) + .02 };
  }
  // think(h, x, y, lv, seed) → { ang, pow, club } (what it means to play; its hand's error is added by perform)
  function think(h, x, y, lv, seed, inv, wet) {
    prep(h); lv = Math.max(1, Math.min(20, lv || 10));
    const R = rng(seed || 1), P = plan(lv), here = tileAt(h, x, y), v0 = value(h, x, y);
    const PEN = 1.9 + 1.4 * (wet || 0);   // (a hazard counted as ~2 strokes when choosing: the AI keeps clear of the water)
    const dc = Math.hypot(h.cup[0] - x, h.cup[1] - y), toCup = Math.atan2(h.cup[1] - y, h.cup[0] - x);
    const onGreen = here && here.c === 'G';
    const flat = here && (here.c === 'F' || here.c === 'A' || here.c === 'M' || here.c === 'S' || here.c === 'D' || here.c === 'T');
    const clubs = onGreen ? ['p'] : here && here.c === 'B' ? ['w', 's'] : dc < 26 && flat ? ['p', 'w', 's'] : dc < 40 ? ['w', 's', 'p'] : lv < 6 || wet ? ['s', 'w'] : ['d', 's', 'w'];   // (the driver: not for the weakest hands, nor again after a wet one)
    const pows = n => Array.from({ length: n }, (_, i) => Math.pow((i + 1) / n, .9));
    // the best flicks with one skill (or none): searched, refined, judged against the hand's own error
    function search(sk, k) {
      const tried = [], na = Math.max(8, Math.round(P.na * k)), np = Math.max(4, Math.round(P.np * k));
      clubs.forEach(club => {
        const angs = []; for (let i = 0; i < na; i++) angs.push([toCup + (i / na) * 2 * Math.PI, 0]);
        for (let i = -12; i <= 12; i++) angs.push([toCup + i * .012 * (club === 'p' ? 1 : 2.2), 1]);
        const kk = clubs.length > 2 && club !== clubs[0] ? .6 : 1; if (kk < 1) angs.splice(Math.round(na * kk), na - Math.round(na * kk));
        angs.forEach(([ang, fine]) => { for (const pw of pows(fine ? Math.round(np * 1.6) : np)) {
          const shot = { ang, pow: pw, club }; if (sk) shot.sk = sk;
          const sim = simulate(h, x, y, shot, { fast: true, nominal: true });
          tried.push({ shot, c: costOf(h, x, y, sim, v0, PEN) + (club === 's' && onGreen ? .3 : 0) });
        } });
      });
      tried.sort((a, b) => a.c - b.c);
      // (2026-12-04) the best few dozen judged again with the hand's likely misses (a little short, a little wide): a full carry over the
      // water that the slightest miss drops in no longer outranks the lay-up short of it
      const eh0 = c => handOf(lv, c);
      const best = tried.slice(0, 40); best.forEach(t => { let c = t.c; const eh = eh0(t.shot.club); const PERT = wet || t.shot.club === 'd' ? [[0, -1.3], [1.2, -.4], [-1.2, -.4], [0, -2.6], [0, 1.3], [2.4, -1], [-2.4, -1]].map(([a2, b2]) => [a2 * (1 + .25 * Math.min(3, wet || 0)), b2 * (1 + .25 * Math.min(3, wet || 0))]) : [[0, -1.3], [1.2, -.4], [-1.2, -.4]];   // (2026-12-05 ユーザー：最上級でも段差を越えられないことがある — after a failed flick from this spot the misses are reckoned wider: the carry that only just clears is no longer chosen)
        for (const [da, dp] of PERT) { const w = Object.assign({}, t.shot, { ang: t.shot.ang + da * eh.a, pow: Math.max(.02, t.shot.pow * (1 + dp * eh.p)) }); c += costOf(h, x, y, simulate(h, x, y, w, { fast: true }), v0, PEN); } t.c = c / (PERT.length + 1); });
      best.sort((a, b) => a.c - b.c);
      const top = best.slice(0, P.top), more = [];
      top.forEach(t => { for (const da of [-.006, .006]) for (const dp of [-.03, 0, .03]) { const shot = Object.assign({}, t.shot, { ang: t.shot.ang + da, pow: Math.max(.02, Math.min(1, t.shot.pow + dp)) }); more.push({ shot, c: costOf(h, x, y, simulate(h, x, y, shot, { fast: true }), v0, PEN) }); } });
      const pool = top.concat(more).sort((a, b) => a.c - b.c).slice(0, P.top + 2);
      pool.forEach(t => {
        if (P.ns <= 1) { t.e = t.c; return; }
        let s = t.c;
        for (let i = 0; i < P.ns * (wet ? 3 : 1); i++) { const w = wobble(t.shot, (R() * 1e9) | 0, lv); s += costOf(h, x, y, simulate(h, x, y, w, { fast: true }), v0, PEN); }
        t.e = s / (P.ns * (wet ? 3 : 1) + 1);
      });
      return pool.sort((a, b) => a.e - b.e);
    }
    let pool = search('', 1);
    // a skill in hand: worth it when it saves a good part of a stroke (the weaker levels use theirs more freely)
    const sks = (inv || []).filter(k => k && k !== 'guide');
    if (sks.length) {
      const gain = lv < 6 ? .05 : .22;
      [...new Set(sks)].forEach(sk => { const p2 = search(sk, .6); if (p2[0] && p2[0].e < pool[0].e - gain) pool = p2; });
    }
    let pick = pool[0];
    if (P.slop > .05 && !wet) {   // (after a ball in the water from here: no gambling — the safest of the good ones)
     const ok = pool.filter(t => t.e <= pool[0].e + P.slop); pick = ok[Math.floor(R() * ok.length)] || pool[0]; }
    return Object.assign({}, pick.shot);
  }
  // the aim guide: where a flick goes with no error (the first stretch of its path: the flight to the first landing, or the roll)
  function guide(h, x, y, shot) { const sim = simulate(h, x, y, shot, { frames: true }); return sim; }

  const api = { MILLR, MILLW, CLUBS, LIE, luckOf, SKILLS, ITEMR, itemsOf, S, H, BR, CUPR, FLAT, G, DIRV, NB, SURF, CMAX, PUTT_V, CANOPY, BLDG, center, hexAt, prep, tileAt, ground, groundOf, simulate, value, launch,
    newMatch, startHole, apply, nextHole, nextTurn, total, winner, think, perform, wobble, handOf, guide, clone, rng, isPlay, plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GolfEngine = api;
})(typeof self !== 'undefined' ? self : this);
