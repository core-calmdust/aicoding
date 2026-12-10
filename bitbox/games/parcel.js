/* PARCEL DASH — a courier crossing the city one hop at a time. Take the parcel from the depot (bottom), cross the
   roads, the rail line (watch the lights) and the canal (ride the barges), drop it at the lit house, then run back for the
   next one. Five drops clear the district. Hops are buffered, so quick swipes never get lost. */
(function () {
'use strict';
const { W, H, rnd } = BB;
const CELL = 16, OY = 16, ROWS = 14, COLS = 14, HOUSES = [1, 4, 7, 10, 12];
const ry = r => OY + r * CELL;
function mkLanes(S) {
  const lv = S.stage, sp = k => (.35 + lv * .07 + k * .12) * (rnd(S) < .5 ? -1 : 1);
  const L = [];
  L[0] = { t: 'houses' }; L[1] = { t: 'walk' };
  for (let r = 2; r <= 4; r++) { const v = sp(r - 2) * .8; const n = 2 + ((rnd(S) * 2) | 0), w = [32, 48, 32][r % 3] - Math.min(16, (lv - 1) * 4);
    const objs = []; for (let i = 0; i < n; i++) objs.push({ x: i * (W + 48) / n + rnd(S) * 20, w: Math.max(32, w) }); L[r] = { t: 'canal', v, objs }; }
  L[5] = { t: 'walk' };
  L[6] = { t: 'rail', v: 0, st: 0, timer: 120 + ((rnd(S) * 120) | 0), tx: 0, dir: rnd(S) < .5 ? 1 : -1 };
  L[7] = { t: 'walk' };
  for (let r = 8; r <= 11; r++) { const v = sp(11 - r), n = 2 + ((rnd(S) * (1 + Math.min(3, lv))) | 0), truck = r === 9 || (lv > 2 && r === 11);
    const objs = []; for (let i = 0; i < n; i++) objs.push({ x: i * (W + 40) / n + rnd(S) * 16, w: truck ? 30 : 16, c: ['R', 'B', 'y', 'E', 'Q', 'O'][(rnd(S) * 6) | 0] }); L[r] = { t: 'road', v, objs }; }
  L[12] = { t: 'walk' }; L[13] = { t: 'depot' };
  S.lanes = L;
}
function newLevel(S) { mkLanes(S); S.drops = 0; S.lit = HOUSES[(rnd(S) * HOUSES.length) | 0]; S.coins = []; respawn(S); }
function respawn(S) { S.cx = 7; S.cr = 13; S.fx = 7 * CELL + 8; S.hop = 0; S.q = []; S.carry = 1; S.dead = 0; S.time = 1800; S.best = 13; }
function laneStep(L) {
  if (L.t === 'canal' || L.t === 'road') for (const o of L.objs) { o.x += L.v; const span = W + 64; if (L.v > 0 && o.x > W + 16) o.x -= span; if (L.v < 0 && o.x + o.w < -16) o.x += span; }
  if (L.t === 'rail') { if (L.st === 0) { if (--L.timer <= 0) { L.st = 1; L.timer = 70; } }
    else if (L.st === 1) { if (--L.timer <= 0) { L.st = 2; L.tx = L.dir > 0 ? -220 : W + 20; } }
    else { L.tx += L.dir * 7; if ((L.dir > 0 && L.tx > W + 20) || (L.dir < 0 && L.tx < -240)) { L.st = 0; L.timer = 150 + ((Math.random() * 150) | 0); } } }
}
function die(S, E, why) { if (S.dead) return; S.dead = 1; S.deadT = 0; S.lives--; E.shake(6); BB.sfx(why === 'splash' ? 'pd_splash' : 'die'); E.burst(S.fx, ry(S.cr) + 8, why === 'splash' ? ['C', 'a', 'w'] : ['R', 'O', 'w'], 24, 1.8); }
BB.add({
  id: 'parcel', name: 'PARCEL DASH', color: '#ffd93b', ctrl: 'swipe', keys: {},
  music: { bpm: 144, root: 62, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], bass: 'oct', arp: 'none', drum: 'break', seed: 21, leadW: 'p25', dens: .7 },
  sfx: { pd_hop: [{ w: 'p25', f: [400, 800], d: .05, a: .1 }], pd_splash: [{ w: 'noise', bp: 900, f2: 200, d: .5, a: .4 }], pd_bell: [{ w: 'p50', f: 1200, d: .08, a: .1 }], pd_drop: [{ w: 'p25', f: 784, d: .45, a: .16, arp: [0, 4, 7, 12], ast: .07 }] },
  sprites: {
    pd_man: ['...kkk...', '..kYYYk..', '..ksssk..', '..kskskk.', '.kBBBBBk.', 'ksBBBBBsk', '.kBBBBBk.', '..kbkbk..', '..kk.kk..'],
    pd_man2: ['...kkk...', '..kYYYk..', '..ksssk..', '..kskskk.', '.kBBBBBk.', 'ksBBBBBsk', '.kBBBBBk.', '.kbk.kbk.', '.kk...kk.'],
    pd_box: ['kkkkkkk', 'kTTyTTk', 'kTTyTTk', 'ktttttk', 'kkkkkkk'],
    pd_house: ['.....kkkkkk.....', '....kRRRRRRk....', '...kRRRRRRRRk...', '..kRRRRRRRRRRk..', '.kkkkkkkkkkkkkk.', '.kTTTTTTTTTTTTk.', '.kTkkkTTTTkkkTk.', '.kTkakTTTTkakTk.', '.kTkkkTkkTkkkTk.', '.kTTTTTkTkTTTTk.', '.kTTTTTkTkTTTTk.', '.kkkkkkkkkkkkkk.'],
  },
  init(S) { Object.assign(S, { stage: 1, lives: 4 }); newLevel(S); },
  step(S, I, E) {
    if (S._banner !== S.stage) { S._banner = S.stage; E.banner('DISTRICT ' + S.stage, 70, 'Y', 'DELIVER 5 PARCELS'); }
    for (let r = 0; r < ROWS; r++) if (S.lanes[r]) laneStep(S.lanes[r]);
    const rail = S.lanes[6]; if (rail.st === 1 && rail.timer % 12 === 0) BB.sfx('pd_bell');
    if (S.clearT) { if (++S.clearT > 100) { S.clearT = 0; S.stage++; newLevel(S); } return; }
    if (S.dead) { if (++S.deadT > 60) { if (S.lives <= 0) { S.over = 1; return; } const c = S.carry; respawn(S); if (!c) { S.carry = 0; S.cr = 13; } } return; }
    // hops (one buffered)
    for (const d of I.dirs) if (S.q.length < 2) S.q.push(d);
    if (!S.hop && S.q.length) {
      const d = S.q.shift(), dc = [0, 1, 0, -1][d], dr = [-1, 0, 1, 0][d];
      const nc = Math.round((S.fx - 8) / CELL) + dc, nr = S.cr + dr;
      let ok = nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS;
      if (ok && nr === 0) ok = S.carry && nc === S.lit;   // only the lit house takes a parcel
      if (ok) { S.hop = 1; S.hfx = S.fx; S.htx = nc * CELL + 8; S.hr0 = S.cr; S.cr = nr; S.dirFace = d; BB.sfx('pd_hop');
        if (S.carry && nr < S.best) { S.best = nr; S.score += 10; } else if (!S.carry && nr > S.best) { S.best = nr; S.score += 10; } }
    }
    if (S.hop) { S.hop++; S.fx = S.hfx + (S.htx - S.hfx) * Math.min(1, S.hop / 6); if (S.hop >= 6) { S.hop = 0; S.fx = S.htx; } }
    const L = S.lanes[S.cr];
    // riding a barge, or in the water
    if (L.t === 'canal' && !S.hop) { const on = L.objs.find(o => S.fx > o.x + 2 && S.fx < o.x + o.w - 2); if (!on) { die(S, E, 'splash'); return; } S.fx += L.v; if (S.fx < 4 || S.fx > W - 4) { die(S, E, 'splash'); return; } }
    if (L.t === 'road') for (const o of L.objs) if (S.fx > o.x - 3 && S.fx < o.x + o.w + 3) { die(S, E); return; }
    if (L.t === 'rail' && L.st === 2 && S.fx > L.tx - 4 && S.fx < L.tx + 204) { die(S, E); return; }
    // coins
    if (S.t % 240 === 0 && S.coins.length < 2) { const r = [8, 9, 10, 11, 6, 2, 3, 4][(rnd(S) * 8) | 0]; S.coins.push({ c: (rnd(S) * COLS) | 0, r, t: 400 }); }
    for (const c of S.coins) { c.t--; if (c.r === S.cr && Math.abs(c.c * CELL + 8 - S.fx) < 10) { c.t = 0; S.score += 100 * S.stage; E.pop(S.fx, ry(S.cr) - 4, 100 * S.stage, 'Y'); BB.sfx('pick'); } }
    S.coins = S.coins.filter(c => c.t > 0);
    // deliver / pick up
    if (!S.hop && S.cr === 0 && S.carry) { S.carry = 0; S.drops++; const b = 200 * S.stage + Math.floor(S.time / 6); S.score += b; E.pop(S.fx, ry(0) + 4, b, 'Y'); BB.sfx('pd_drop'); E.burst(S.fx, ry(0) + 8, ['Y', 'O', 'w', 'Q'], 20, 1.6);
      S.best = 0; S.time = 1800;
      if (S.drops >= 5) { S.clearT = 1; const cb = 2000 * S.stage; S.score += cb; E.banner('DISTRICT CLEAR', 90, 'Y', 'BONUS ' + cb); BB.sfx('clear'); return; }
      S.cr = 1; S.fx = S.lit * CELL + 8; let nl; do { nl = HOUSES[(rnd(S) * HOUSES.length) | 0]; } while (nl === S.lit); S.lit = nl; }
    if (!S.hop && S.cr === 13 && !S.carry) { S.carry = 1; S.best = 13; S.time = 1800; BB.sfx('pick'); E.pop(S.fx, ry(13) - 4, 'NEXT PARCEL', 'C'); }
    if (--S.time <= 0) die(S, E);
  },
  draw(S, D) {
    D.clear('z');
    for (let r = 0; r < ROWS; r++) { const L = S.lanes[r], y = ry(r);
      if (L.t === 'houses') { D.rect(0, y, W, CELL, 'e'); for (let c = 0; c < COLS; c++) if (!HOUSES.includes(c)) { D.rect(c * CELL, y + 6, CELL, 10, 'e'); D.rect(c * CELL + 2, y + 4, 12, 9, 'E'); D.px(c * CELL + 5, y + 6, 'l'); } }
      else if (L.t === 'walk' || L.t === 'depot') { D.rect(0, y, W, CELL, L.t === 'depot' ? 'N' : 'g'); for (let x = 0; x < W; x += 16) D.rect(x, y, 1, CELL, L.t === 'depot' ? 'n' : 'G'); D.rect(0, y, W, 1, 'G'); }
      else if (L.t === 'road') { D.rect(0, y, W, CELL, 'd'); if (r !== 8) for (let x = 0; x < W; x += 16) D.rect(x + 2, y, 8, 1, 'G'); }
      else if (L.t === 'canal') { D.rect(0, y, W, CELL, 'b'); for (let x = 0; x < W; x += 12) D.rect((x + S.t * .3 * Math.sign(L.v) + r * 5) % W, y + 4 + (x % 3) * 3, 4, 1, 'B'); }
      else if (L.t === 'rail') { D.rect(0, y, W, CELL, 't'); for (let x = 0; x < W; x += 8) D.rect(x, y + 3, 3, 10, 'T'); D.rect(0, y + 5, W, 1, 'G'); D.rect(0, y + 10, W, 1, 'G'); } }
    // houses
    HOUSES.forEach(c => { const x = c * CELL, lit = c === S.lit && S.carry; D.spr('pd_house', x + 8, ry(0) + 8);
      if (lit) { const k = (S.t >> 3) % 2; D.rect(x + 3, ry(0) + 7, 3, 3, k ? 'Y' : 'O'); D.rect(x + 10, ry(0) + 7, 3, 3, k ? 'Y' : 'O'); D.text('▼', x + 5, ry(0) - 7 + k, 'Y', { sh: false }); } });
    // depot sign
    D.rect(W - 40, ry(13) + 3, 36, 10, 'k'); D.text('DEPOT', W - 38, ry(13) + 4, S.carry ? 'G' : (S.t >> 3) % 2 ? 'Y' : 'O', { sh: false });
    // barges
    for (let r = 2; r <= 4; r++) for (const o of S.lanes[r].objs) { const y = ry(r); D.rect(o.x, y + 2, o.w, 12, 'k'); D.rect(o.x + 1, y + 3, o.w - 2, 10, 't'); D.rect(o.x + 1, y + 3, o.w - 2, 2, 'T'); for (let x = 6; x < o.w - 4; x += 10) D.rect(o.x + x, y + 7, 6, 4, 'O'); }
    // coins
    for (const c of S.coins) if (c.t > 80 || (S.t >> 2) % 2) { const x = c.c * CELL + 8, y = ry(c.r) + 8, w = [3, 2, 1, 2][(S.t >> 3) % 4]; D.rect(x - w, y - 3, w * 2 + 1, 7, 'o'); D.rect(x - w + 1, y - 2, Math.max(1, w * 2 - 1), 5, 'y'); }
    // the courier
    if (!S.dead || (S.deadT >> 2) % 2) {
      const lift = S.hop ? Math.round(Math.sin(S.hop / 6 * Math.PI) * 4) : 0, y = S.hop ? ry(S.hr0) + (ry(S.cr) - ry(S.hr0)) * Math.min(1, S.hop / 6) : ry(S.cr);
      D.rect(S.fx - 4, y + 13, 9, 2, 'k');
      D.spr(S.hop ? 'pd_man2' : 'pd_man', S.fx, y + 8 - lift, { flip: S.dirFace === 3 });
      if (S.carry) D.spr('pd_box', S.fx, y + 1 - lift);
    }
    // cars and the train
    for (let r = 8; r <= 11; r++) { const L = S.lanes[r]; for (const o of L.objs) { const y = ry(r) + 2, x = Math.round(o.x);
      if (o.w > 20) { D.rect(x, y + 1, o.w, 11, 'k'); D.rect(x + 1, y + 2, o.w - 2, 8, o.c); D.rect(x + (L.v > 0 ? o.w - 9 : 1), y + 2, 8, 8, 'G'); D.rect(x + (L.v > 0 ? o.w - 7 : 3), y + 3, 4, 3, 'a'); D.rect(x + 3, y + 10, 4, 2, 'g'); D.rect(x + o.w - 7, y + 10, 4, 2, 'g'); }
      else { const f = L.v > 0; D.rect(x, y + 3, 16, 9, 'k'); D.rect(x + 1, y + 4, 14, 6, o.c); D.rect(x + (f ? 4 : 3), y + 1, 9, 4, 'k'); D.rect(x + (f ? 5 : 4), y + 2, 7, 3, o.c); D.rect(x + (f ? 9 : 5), y + 2, 3, 2, 'a'); D.rect(x + 2, y + 10, 3, 2, 'g'); D.rect(x + 11, y + 10, 3, 2, 'g'); D.rect(x + 2, y + 5, 12, 1, 'w'); }
      D.px(L.v > 0 ? x + o.w : x - 1, y + 6, 'Y'); } }
    const rl = S.lanes[6], y6 = ry(6);
    if (rl.st === 1 && (S.t >> 3) % 2) { D.rect(2, y6 - 2, 4, 4, 'R'); D.rect(W - 6, y6 - 2, 4, 4, 'R'); }
    if (rl.st === 2) { const x = Math.round(rl.tx); D.rect(x, y6 + 1, 200, 14, 'k'); for (let i = 0; i < 5; i++) { D.rect(x + i * 40 + 1, y6 + 2, 38, 12, i === (rl.dir > 0 ? 4 : 0) ? 'R' : 'G'); D.rect(x + i * 40 + 4, y6 + 4, 30, 4, 'a'); } }
    // trip timer
    const tw = Math.round(60 * S.time / 1800);
    D.rect(W - 66, H - 8, 62, 5, 'k'); D.rect(W - 65, H - 7, tw, 3, S.time < 450 ? ((S.t >> 2) % 2 ? 'R' : 'O') : 'E');
    BB.hud(S, { right: 'DROP ' + S.drops + '/5', lives: S.lives - 1 });
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'd'); D.rect(x, y + 10, 32, 1, 'G'); D.rect(x, y + 21, 32, 1, 'G');
    const cx = (t % 48) - 12; D.rect(x + cx, y + 13, 14, 6, 'R'); D.rect(x + cx + 9, y + 14, 4, 2, 'a');
    D.spr('pd_man', x + 16, y + 26); D.spr('pd_box', x + 16, y + 19);
  },
  result: S => 'DISTRICT ' + S.stage + ' · ' + S.drops + '/5',
});
})();
