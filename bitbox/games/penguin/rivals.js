/* PENGUIN SLIDER — the race (claude/bitbox-penguin-spec.md §2.4). The whole colony is fleeing the avalanche with Pino:
   a pack of penguins sets off with him from the start line, and more slide out of the side gullies down the run. They are
   in his way: they pick their own lines (round the rocks, over the crevasses, through the chutes), drift across, and a
   slider who runs into one from behind is slowed down to its pace. A dash bowls them aside; a jump clears them (LEAPFROG).
   Some trip on a rock, some miss a jump; whoever falls behind is swallowed by the snow. His place in the race shows at the
   top right and pays at the finish. Everything here lives in S (S.rv, S.rs: its own random numbers, so the run-ahead and
   the saves see the same race). */
(function () {
'use strict';
const G = window.PenguinGame, A = window.PenguinArt, { BP } = A;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const RT = {
  PACK: 8,                        // penguins on the start line with him
  BASE: [0.300, 0.372],           // their cruising speeds (Pino cruises at about 0.34–0.38, tucked 0.40)
  JOIN: [0.240, 0.290],           // the ones joining from the gullies (slower: he catches them)
  ACC: 0.005, DEC: 0.012, STEER: 0.15, SACC: 0.015, SICE: 0.006,
  JUMP: 0.235, GRAV: 0.0165, HIT: 50,
  BUMP: 0.80,                     // running into one from behind: down to its speed × this
  MISS: [0.04, 0.06, 0.10, 0.10, 0.12],   // the chance one misses its jump over a crevasse (per course)
  PLACE: [20000, 10000, 5000],    // the finish: 1st, 2nd, 3rd
};
G.RT = RT;
const rnd = S => { S.rs = (S.rs * 1664525 + 1013904223) >>> 0; return S.rs / 4294967296; };
const ORD = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'ST' : n % 10 === 2 && n % 100 !== 12 ? 'ND' : n % 10 === 3 && n % 100 !== 13 ? 'RD' : 'TH');
G.ord = ORD;

function make(S, o) {
  const r = Object.assign({ id: S.rvId++, kit: 1 + (S.rvId % 7), vx: 0, v: 0, alt: 0, va: 0, air: 0, ph: rnd(S) * 4, hitT: 0, fall: 0, out: 0, bumpT: 0, leap: 0, jz: -1, think: 0 }, o);
  r.tx = r.x; r.pref = r.x; r.look = 10 + rnd(S) * 14 | 0;
  S.rv.push(r); return r;
}
// the start line: two rows of four, the middle lane left open for Pino
G.rivalsStart = function () {
  const S = this.S, P = S.P;
  S.rv = []; S.rvId = 0; S.rs = (0x9e3779b9 ^ ((S.si || 0) * 7919 + 17)) >>> 0; S.jd = []; S.bumps = 0; S.leaps = 0;
  if (S.tut) return;
  // their pictures, made now rather than in the middle of the run (each kit sliding, leaning, in the air)
  if (!S.demo) { const si = this.lv.tk.si; for (let k = 1; k < A.KITS.length; k++) { for (const l of [-2, 0, 2]) for (const p of [0, 1]) A.rival(k, l, p, 'slide', si); A.rival(k, 0, 0, 'air', si); } }
  const xs = [-4.5, -1.6, 1.6, 4.5];
  for (let k = 0; k < RT.PACK; k++) {
    const row = k >> 2, x = xs[k & 3] + (rnd(S) - 0.5) * 0.6;
    const base = RT.BASE[0] + (RT.BASE[1] - RT.BASE[0]) * rnd(S) + (S.gm === 'hard' ? 0.008 : 0);
    make(S, { z: P.z + 3.4 + row * 3.2 + rnd(S) * 0.8, x, base });
  }
};
G.rivalsPlace = function () {
  const S = this.S, P = S.P; if (!S.rv || !P) return 1;
  let n = 1; for (const r of S.rv) if (!r.out && r.z > P.z) n++;
  return n;
};

// a rival decides its line now and then: the lanes across, scored on what is ahead within its look
function think(g, r) {
  const S = g.S, tk = g.lv.tk, z0 = r.z, bw = tk.BW[g.seg(z0)] - 1.0;
  if (rnd(S) < 0.04) r.pref = (rnd(S) - 0.5) * 2 * bw * 0.75;   // it drifts to another line now and then
  let best = r.x, bestV = -1e9;
  for (let lx = -bw; lx <= bw + 0.01; lx += 0.75) {
    let v = -Math.abs(lx - r.x) * 0.35 - Math.abs(lx - r.pref) * 0.25;
    for (let dz = 2; dz <= r.look; dz++) {
      const zn = g.zoneAt(z0 + dz, lx);
      if (zn === 'gap' && g.zoneAt(z0 + dz, 0) !== 'gap') v -= 200 / dz;   // a side crevasse (a full one is jumped)
      else if (zn === 'gap' && (g.zoneAt(z0 + dz, -bw) !== 'gap' || g.zoneAt(z0 + dz, bw) !== 'gap')) v -= 200 / dz;   // off a bridge
      else if (zn === 'powder') v -= 0.6;
      const objs = tk.OBJ[Math.floor(z0 + dz)];
      if (objs) for (const o of objs) {
        const h = o.h; if (!h) continue;
        if (h.k === 'rock' || h.k === 'spike' || h.k === 'walrus') { if (Math.abs(h.x - lx) < h.r + 0.9) v -= 300 / dz; }
        else if (h.k === 'seal') { if (Math.abs(h.x - lx) < h.r + 0.6) v -= 40 / dz; }
      }
    }
    if (v > bestV) { bestV = v; best = lx; }
  }
  r.tx = best;
}
function hitBy(g, r, h) {
  const S = g.S, P = S.P;
  if (h.k === 'snowball' || h.k === 'icicle' || h.k === 'serac') {
    const n = g.hazNow(h); if (!n || Math.abs(n.z - r.z) > 0.6) return;
    if (h.k === 'snowball' && Math.abs(r.x - n.x) < h.r + 0.4) return 1;
    if (h.k === 'icicle' && n.landed && Math.abs(r.x - n.x) < 0.9 && r.alt < 0.9) return 1;
    if (h.k === 'serac' && n.landed && Math.abs(r.x - n.x) < h.span / 2 + 0.3 && r.alt < 1.4) return 1;
    return;
  }
  if (Math.abs(h.i + 0 - r.z) > 0.55 + r.v * 0.5) return;
  const dx = Math.abs(r.x - h.x);
  if (h.k === 'seal') { if (dx < h.r + 0.4 && r.alt < 0.9 && !r.air) { r.air = 1; r.alt = 0.3; r.va = 0.3; } return; }
  if ((h.k === 'rock' || h.k === 'spike' || h.k === 'walrus') && dx < h.r + 0.3 && r.alt < h.h) return 1;
}

G.rivalsStep = function () {
  const S = this.S, P = S.P, tk = this.lv.tk; if (!S.rv || S.tut) return;
  // more of them out of the gullies ahead
  tk.joins.forEach((j, n) => {
    if (S.jd[n] || P.z < j.i - 76) return; S.jd[n] = 1;
    if (P.z > j.i - 20) return;   // already past it (a continue from a checkpoint): nobody comes out behind him
    for (let q = 0; q < j.n; q++) {
      const sd = q & 1 ? -j.sd : j.sd, bw = tk.BW[j.i] - 0.8;
      make(S, { z: j.i + q * 2.5, x: sd * bw, base: RT.JOIN[0] + (RT.JOIN[1] - RT.JOIN[0]) * rnd(S), v: 0.18, kit: 1 + ((j.r + q) % 7) });
    }
  });
  const miss = RT.MISS[S.si || 0] || 0.1;
  for (const r of S.rv) {
    if (r.out) continue;
    if (S.av && r.z < S.av.z) { r.out = 'av'; continue; }   // swallowed by the snow
    if (r.z > P.z + 240) { r.z += r.v; continue; }          // far ahead: it just slides on
    r.ph = (r.ph + 0.05 + r.v * 0.12) % 4;
    if (r.fall) { r.fall++; r.alt -= 0.004 * r.fall; r.z += r.v * 0.4; if (r.fall > 60) r.out = 'fall'; continue; }
    if (r.bumpT > 0) r.bumpT--;
    if (r.hitT > 0) r.hitT--;
    const s0 = this.seg(r.z), zone = r.air ? null : this.zoneAt(r.z, r.x), ground = this.gy(r.z), slope = ground - this.gy(r.z + 1);
    if (S.mode === 'play' && S.t === 1 && !r.v) r.v = 0.16;   // off the line with him at GO!
    let vt = r.base + (slope - 0.12) * 0.55;
    if (zone === 'ice') vt += 0.04; if (zone === 'powder') vt -= 0.1;
    if (r.hitT > 0) vt = 0.08;
    r.v += clamp(vt - r.v, -RT.DEC, r.v < 0.25 ? RT.ACC * 1.5 : RT.ACC);
    if (((S.t + r.id * 5) % 6) === 0) think(this, r);
    const acc = r.air ? 0.007 : zone === 'ice' ? RT.SICE : RT.SACC;
    const want = clamp((r.tx - r.x) * 0.6, -1, 1) * RT.STEER * (r.hitT > 0 ? 0.2 : 1);
    r.vx += clamp(want - r.vx, -acc, acc);
    r.x += r.vx;
    const bw = tk.BW[s0] - 0.55; if (Math.abs(r.x) > bw) { r.x = Math.sign(r.x) * bw; r.vx *= -0.3; }
    r.z += r.v;
    const gvel = this.gy(r.z) - ground;
    if (r.air) { r.va -= RT.GRAV; r.alt += r.va - gvel; if (r.alt <= 0) { r.alt = 0; r.air = 0; r.va = 0; } }
    else {
      // a crevasse right ahead: it jumps (now and then it balks and goes in)
      for (let dz = 0.4; dz < 1.8; dz += 0.35) if (this.zoneAt(r.z + dz, r.x) === 'gap') {
        const at = Math.floor(r.z + dz);
        if (r.jz !== at) { r.jz = at; if (rnd(S) >= miss && r.hitT <= 0) { r.air = 1; r.alt = 0.001; r.va = RT.JUMP; } }
        break;
      }
      if (!r.air && this.zoneAt(r.z, r.x) === 'gap') { r.fall = 1; continue; }
    }
    // the rocks it did not get round, a snowball, the ice falling
    if (r.hitT <= 0) for (let ii = s0 - 6; ii <= s0 + 1; ii++) {
      const objs = tk.OBJ[ii]; if (!objs) continue;
      for (const o of objs) if (o.h && hitBy(this, r, o.h)) { r.hitT = RT.HIT; r.v *= 0.35; r.vx *= 0.3; break; }
    }
  }
  // they keep a little apart from each other
  for (let a = 0; a < S.rv.length; a++) {
    const p = S.rv[a]; if (p.out || p.fall) continue;
    for (let b = a + 1; b < S.rv.length; b++) {
      const q = S.rv[b]; if (q.out || q.fall || Math.abs(p.z - q.z) > 1.2) continue;
      const dx = q.x - p.x; if (Math.abs(dx) < 1.1) { const sd = dx >= 0 ? 1 : -1; p.x -= sd * 0.03; q.x += sd * 0.03; }
    }
  }
  if (S.mode !== 'play' || P.fall) return;
  // Pino against them
  for (const r of S.rv) {
    if (r.out || r.fall) continue;
    const dz = r.z - P.z; if (Math.abs(dz) > 0.75) continue;
    const dx = r.x - P.x, over = P.alt - r.alt;
    if (over > 0.7) {   // over its head
      if (!r.leap && Math.abs(dx) < 1.2) { r.leap = 1; S.leaps++; S.score += 500; Chip.sfx('boing'); this.say('LEAPFROG! 500', BP.ye3, 0, 330); }
      continue;
    }
    if (Math.abs(dx) >= 0.95 || r.bumpT > 0 || P.hitT > 0) continue;
    const sd = dx >= 0 ? 1 : -1; r.bumpT = 24;
    if (P.dashT > 0 && S.t > 40) {   // the dash bowls it over (not the push off the line)
      r.hitT = RT.HIT; r.v *= 0.4; r.vx = sd * 0.2; S.score += 300; S.shake = Math.max(S.shake, 6);
      Chip.sfx('bonk'); this.say('OUT OF THE WAY! 300', BP.ic6, 0, 330);
      continue;
    }
    if (dz > 0) P.v = Math.min(P.v, r.v) * RT.BUMP; else r.v = Math.min(r.v, P.v) * 0.85;   // the one behind is slowed
    P.vx = -sd * 0.10; r.vx = sd * 0.09; P.x -= sd * 0.15; r.x += sd * 0.15;
    S.bumps++; S.shake = Math.max(S.shake, 6); P.chain = 0;
    Chip.sfx('bonk'); this.say(['BUMP!', 'HEY!', 'MOVE IT!', 'OOF!'][S.bumps & 3], BP.sn4, 1, 170);
  }
};

// into the picture: each one a sprite in the run (rocks stand in front of them, they in front of what is past them)
G.rivalsDraw = function (air, shadows) {
  const S = this.S, C = S.cam, si = this.lv.tk.si; if (!S.rv) return;
  for (const r of S.rv) {
    if (r.out) continue;
    const dz = r.z - C.z; if (dz < 0.5 || dz > 150) continue;
    let pose = 'slide', lean = Math.round(clamp(r.vx / 0.12, -1, 1)) * 2, ph = Math.floor(r.ph) & 1, flip = false, vs = 1, y = this.gy(r.z) + Math.max(0, r.alt);
    if (r.air) { pose = 'air'; lean = 0; ph = 0; }
    if (r.hitT > 0) { pose = 'air'; lean = 0; ph = 0; flip = ((r.hitT >> 2) & 1) === 1; vs = 0.8; }
    if (r.fall) { pose = 'fall'; lean = 0; ph = 0; }
    const sp = A.rival(r.kit, lean, ph, pose, si);
    air.push({ z: r.z, x: r.x, y, sp, flip, vs, sc: r.fall ? Math.max(0.1, 1 - r.fall / 40) : 1 });
    if (!r.fall && dz < 60) shadows.push({ z: r.z, x: r.x, rx: r.air ? 0.4 : 0.46, gy: this.gy(r.z) });
  }
};
})();
