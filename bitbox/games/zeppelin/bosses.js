/* IRON ZEPPELIN — the five bosses. claude/bitbox-zeppelin-spec.md §4.
   The scroll stops; the boss comes in. Each is built of parts: weak parts carry their own HP and can be destroyed (some only
   after others are gone, some only while open); the rest of the body turns shots aside with a clink. The core part's fall
   ends the fight. Every heavy attack is shown before it lands (a glowing muzzle, a sight line, a warning column).
   Positions are kept in screen x (sx); world x = S.cam + sx (the camera does not move during the fight). */
(function () {
'use strict';
const G = window.ZepGame, { D } = BB, H = G._h, { ell, disc, ring, line, clamp } = H, SC = window.ZepScenery;
const PH = 212;

// part list: [id, radius, hp, needs (ids that must fall first), core?]
const PARTS = {
  thunder: [['top', 9, 30, []], ['keelA', 8, 26, []], ['keelB', 8, 26, []], ['bridge', 10, 70, ['top', 'keelA', 'keelB'], 1]],
  maelstrom: [['r1', 9, 22, []], ['r2', 9, 22, []], ['r3', 9, 22, []], ['r4', 9, 22, []], ['core', 11, 80, ['r1', 'r2', 'r3', 'r4'], 1]],
  goliath: [['flakA', 8, 24, []], ['flakB', 8, 24, []], ['gun', 11, 90, ['flakA', 'flakB'], 1]],
  hive: [['doorA', 10, 30, []], ['doorB', 10, 30, []], ['bridge', 10, 80, ['doorA', 'doorB'], 1]],
  crown: [['propA', 9, 30, []], ['propB', 9, 30, []], ['p1', 7, 14, ['propA', 'propB']], ['p2', 7, 14, ['propA', 'propB']], ['p3', 7, 14, ['propA', 'propB']], ['p4', 7, 14, ['propA', 'propB']], ['ram', 12, 60, ['p1', 'p2', 'p3', 'p4']], ['core', 13, 120, ['ram'], 1]],
};

// toughness and fire rate by boss, rising through the game (fm: the wait between shots, smaller = more often)
const BOSS_HP = { thunder: 0.9, maelstrom: 1.1, goliath: 1.7, hive: 1.75, crown: 1.25 };
// a phase inside a period that a faster fire rate may have shortened below it
const phz = (per, k) => Math.min(k, per - 1);
// HIVE MOTHER's searchlight lock: frames for the sight to close, the beam's turn while locked (rad/frame: the ship at full
// speed outruns it), how far off the beam breaks the lock, and the rest before it can lock again
const HIVE_LOCK = 54, HIVE_TRACK = 0.008, HIVE_BREAK = 0.16, HIVE_REST = 150;
const BOSS_FM = [1.3, 1.1, 0.95, 0.74, 0.72];   // (the 2nd round on ×0.85 in fm(): a little more fire, こあ2 2026-12-14)   // HIVE quicker again (こあ 2026-12-12「4ボスが弱くなりすぎた」)

// drawing helpers for the bosses (こあ 2026-12-12「ボス全体が書き込み増やしてカッコよく」)
// plate frames with rivet lines across an ellipse of iron (centre cx, cy, half-axes rx, ry), every step px from x0 to x1
function plates(C, cx, cy, rx, ry, step, x0, x1, hi, lo) {
  for (let k = x0; k < x1; k += step) { const hw = ry * Math.sqrt(Math.max(0, 1 - Math.pow((k - cx) / rx, 2))); if (hw < 4) continue;
    for (let dy = -hw + 2; dy < hw - 1; dy++) D.px(k, cy + dy, C(dy < -ry * 0.4 ? (hi || '2') : (lo || '1')));
    for (let dy = -hw + 4; dy < hw - 2; dy += 4) D.px(k + 2, cy + dy, C(dy < -ry * 0.4 ? '5' : dy < ry * 0.2 ? '4' : '3')); }
}
// a seam along an ellipse of iron at height dy, broken every 8 px
function seam(C, cx, cy, rx, ry, dy, c, x0, x1) { for (let k = x0; k < x1; k++) { const hw = ry * Math.sqrt(Math.max(0, 1 - Math.pow((k - cx) / rx, 2))); if (Math.abs(dy) < hw - 2 && (k & 7) !== 5) D.px(k, cy + dy, C(c)); } }
// a row of lit portholes that wink on and off
function ports(C, x0, n, step, y, f, seed) { for (let k = 0; k < n; k++) { const px = x0 + k * step; D.rect(px, y, 3, 2, C('0')); D.px(px + 1, y, C(((f >> 5) + k * 3 + (seed || 0)) % 7 ? 'l' : 'n')); } }
// a lattice girder: two rails and a zigzag brace
function girder(C, x0, y0, x1, y1, w) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * (w || 3), ny = dx / L * (w || 3);
  line(x0 + nx, y0 + ny, x1 + nx, y1 + ny, '0', 2); line(x0 - nx, y0 - ny, x1 - nx, y1 - ny, '0', 2);
  line(x0 + nx, y0 + ny, x1 + nx, y1 + ny, C('8')); line(x0 - nx, y0 - ny, x1 - nx, y1 - ny, C('9'));
  const n = Math.max(2, Math.round(L / 6)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = i & 1 ? 1 : -1;
    line(x0 + dx * a + nx * s, y0 + dy * a + ny * s, x0 + dx * b - nx * s, y0 + dy * b - ny * s, C('9')); }
}
// smoke and sparks where a boss is badly hurt
function hurtSmoke(C, pts, f, hurt) { if (hurt < 0.45) return; pts.forEach(([px, py], i) => { const t = ((f + i * 23) % 40) / 40; disc(px + t * 18, py - t * 16, 1 + t * 3, C(t < 0.3 ? 'o' : '9')); if ((f + i * 7) % 11 === 0) D.px(px + 2, py + 2, C('l')); }); }
const hurtOf = B => B.max ? 1 - B.hp / B.max : 0;
// polished gunmetal, shaded pixel by pixel (こあ2 2026-12-16「ラスボスの砲台（グレーの部分）をもっと金属光沢っぽいのを出した
// リアリティを感じられるドットに」): an ellipse lit from the upper left with the 4×4 Bayer dither between the steps of
// 1-2-9-8-6, a hard white glint and its soft halo, the dark band where the horizon is mirrored, a sky-coloured rim light below
// (the sunset under her), and the black outline. col maps the colours (this.pc for the white flash when hit)
const BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], METAL = ['1', '2', '9', '8', '6'];
function metalBall(cx, cy, rx, ry, col, rim) {
  ell(cx, cy, rx + 1, ry + 1, '0');
  for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
    const u = dx / (rx + 0.5), v = dy / (ry + 0.5), d = u * u + v * v; if (d > 1) continue;
    const nz = Math.sqrt(1 - d), lit = Math.max(0, -0.55 * u - 0.62 * v + 0.56 * nz), x = cx + dx, y = cy + dy;
    const g1 = (u + 0.38) * (u + 0.38) + (v + 0.46) * (v + 0.46);
    let c;
    if (g1 < 0.035) c = '7';
    else if (g1 < 0.09) c = '6';
    else if (v > 0.12 && v < 0.34 && d < 0.9) c = (v < 0.17 || v > 0.3) && BAY4[(y & 3) * 4 + (x & 3)] < 8 ? '9' : '2';   // the mirrored horizon
    else if (v > 0.55 && d > 0.55) c = BAY4[(y & 3) * 4 + (x & 3)] < (d > 0.8 ? 12 : 5) ? (rim || 'u') : '2';   // light from the sky below
    else { const t = Math.min(0.999, 0.12 + lit * 0.95) * (METAL.length - 1), i = t | 0; c = METAL[i + ((t - i) * 16 > BAY4[(y & 3) * 4 + (x & 3)] ? 1 : 0)] || '6'; }
    if (d > 0.82 && v > -0.3 && c !== (rim || 'u') && c !== '7') c = c === '6' ? '8' : c === '8' ? '9' : c === '9' ? '2' : '1';   // the edge turns away
    D.px(x, y, col(c));
  }
}

Object.assign(G, {
  startBoss() {
    const S = this.S, def = this.def(), k = def.boss;
    // each boss tougher than the one before (こあ 2026-12-12「2ボスが1ボスより弱い」「3ボスも弱い」「ボス全体的に弱い」)
    const mul = (1 + 0.12 * this.lv()) * (BOSS_HP[k] || 1);
    const parts = PARTS[k].map(([id, r, hp, need, core]) => ({ id, r, hp: Math.round(hp * mul), max: Math.round(hp * mul), need, core: !!core, x: 0, y: 0, dead: 0, flash: 0 }));
    S.boss = { k, boss: 1, sx: 420, sy: 90, t: 0, st: 'enter', parts, body: [], flash: 0, hp: 1, max: 1, x: 0, y: 0 };
    this.bossSum();
    Chip.stop(); Chip.play('warning'); S.warnT = 150; S.shake = Math.max(S.shake || 0, 10);   // (the WARNING lands with a jolt)
  },
  bossSum() { const B = this.S.boss; B.hp = B.parts.reduce((a, p) => a + Math.max(0, p.hp), 0); B.max = B.parts.reduce((a, p) => a + p.max, 0); },
  part(id) { return this.S.boss.parts.find(p => p.id === id); },
  vuln(p) { return !p.dead && p.need.every(id => this.part(id).dead) && p.open !== false; },
  // for the heavy shells: what of the boss is there to hit
  bossParts() { const B = this.S.boss; if (!B || B.st !== 'fight') return []; return B.parts.filter(p => !p.dead).concat(B.body); },
  bossShot(x, y, n) {
    const S = this.S, B = S.boss; if (!B || B.st !== 'fight') return false;
    // a weak part that can be hit takes a shell a little outside its outline; a locked one only turns aside what strikes it
    // squarely, so it never shields a part behind it. Armour around an opened core does not stop shells either.
    for (const p of B.parts) { if (p.dead) continue; const v = this.vuln(p); if (Math.hypot(p.x - x, p.y - y) < p.r + (v ? 3 : -2)) { if (v) this.hitPart(p, n); else this.clink(x, y); return true; } }
    for (const b of B.body) if (Math.hypot(b.x - x, b.y - y) < b.r && !B.parts.some(p => this.vuln(p) && Math.hypot(p.x - b.x, p.y - b.y) < b.r)) { this.clink(x, y); return true; }
    return false;
  },
  clink(x, y) { const S = this.S; S.fx.push({ k: 'chunk', x, y, vx: -1, vy: (Math.random() - 0.5) * 2, t: 8, c: '8' }); if (S.frame % 3 === 0) Chip.sfx('clink'); },
  bossBurst(x, y, R) { const B = this.S.boss; if (!B || B.st !== 'fight') return; for (const p of B.parts) if (this.vuln(p) && Math.hypot(p.x - x, p.y - y) < R + p.r) this.hitPart(p, 6, true); },
  hitPart(p, n, byBS) {
    const S = this.S, B = S.boss; if (p.dead) return;
    p.hp -= n; p.flash = 4; B.flash = 2; this.addScore(10); if (S.frame % 2 === 0) Chip.sfx('hit');
    if (p.hp > 0) { this.bossSum(); return; }
    p.hp = 0; p.dead = 1; this.boom(p.x, p.y, 2);
    if (byBS && S.bside) S.bside.n++;
    if (p.core) { B.st = 'die'; B.t = 0; S.eb = []; Chip.stop(); Chip.sfx('boomL'); this.addScore(10000 * (S.stage + 1), p.x, p.y - 30, 'm'); }
    else { this.addScore(2000, p.x, p.y - 16, 'm'); const left = B.parts.filter(q => !q.dead && !q.core).length; if (!left) S.pops.push({ x: S.cam + 160, y: 60, t: 80, n: 'THE CORE IS OPEN!', c: 'l' }); }
    this.bossSum();
  },
  // the ship scraping the boss's hull: a knock, and a push away
  bossRam() {
    const S = this.S, B = S.boss, P = S.P; if (!B || B.st !== 'fight' || P.inv > 0) return;
    for (const b of B.body.concat(B.parts.filter(p => !p.dead))) {
      const dx = b.x - (S.cam + P.x), dy = b.y - P.y;
      if (Math.abs(dx) < 46 + b.r && Math.abs(dy) < 16 + b.r && G.hitsShip(b.x - Math.sign(dx) * b.r * 0.7, b.y - Math.sign(dy) * b.r * 0.5)) {
        if (!(S.frame % 20)) this.damage(H.SCROLL * 0 + 8, b.x - Math.sign(dx) * b.r, b.y);
        P.vx -= Math.sign(dx) * 0.6; P.vy -= (P.y < 44 ? -1 : Math.sign(dy)) * 0.3; return;   // never pushed into the top of the screen
      }
    }
  },
  stepBoss() {
    const S = this.S, B = S.boss; B.t++;
    if (B.flash > 0) B.flash--; for (const p of B.parts) if (p.flash > 0) p.flash--;
    if (S.warnT > 0) { S.warnT--; if (S.warnT === 0) Chip.play(B.k === 'crown' ? 'final' : 'boss'); }
    if (B.st === 'die') {
      this.layout();
      if (B.t % 7 === 0) { const p = B.body[(B.t / 7 | 0) % Math.max(1, B.body.length)] || { x: S.cam + B.sx, y: B.sy, r: 20 }; this.boom(p.x + (Math.random() - 0.5) * p.r * 2, p.y + (Math.random() - 0.5) * p.r, B.t % 21 === 0 ? 2 : 1); }
      B.sy += 0.3 + B.t * 0.01;
      if (B.t === 60) S.flash = 6;
      if (B.t > 190) { S.boss = null; S.bossDone = 1; S.mode = 'clear'; S.t = 0; S.eb = []; }
      return;
    }
    this['b_' + B.k](B);
    this.layout();
  },
  layout() { const B = this.S.boss; B.body = []; this['l_' + B.k](B, this.S.cam); B.x = this.S.cam + B.sx; B.y = B.sy; },
  // the wait between a boss's shots: its own pace (BOSS_FM), a little shorter each level and on ARCADE, shorter when hurt.
  // The stage's easing and the SPOTTED rush do not apply. (こあ 2026-12-12「3-4ボス以降ははっきり回避が難しく理不尽」)
  // the rank (こあ 2026-12-12「Pが少ない時は少ない時用にボスの調整を…Pがある方が楽にクリアできるようにはしたい」): with fewer
  // guns the shells bite deeper and the boss fires a little less often, so two ships lost at a boss never leave it out of reach,
  // yet full power still wins faster: guns × bite on a boss ≈ 1.7 at P1, 2.3 at P2, 2.5–3 at P3 (the spread)
  pRank() { const p = this.S.power; return this.S.tut || p >= 3 ? 0 : p === 2 ? 1 : 2; },
  // (こあ「ランク調整は道中もした方が良い」) on the way the planes take the same deeper bite, a little less of it
  // …but from the 2nd round on (and on ARCADE, which plays as the 2nd) only 0.4 of it (こあ2 2026-12-16「2、3周目のランク、Pが
  // 少ない時に効き過ぎ（ACモードも）」「弱くなりすぎてる」): a ship that has lost its guns there should still be in a real fight
  rkMul(a) { return 1 + (a[this.pRank()] - 1) * (this.loopN() >= 2 ? 0.4 : 1); },
  pBite(road) { return this.rkMul(road ? [1, 1.1, 1.45] : [1, 1.15, 1.7]); },
  fm() { const S = this.S; return BOSS_FM[S.stage] / (1 + 0.07 * this.lv()) * (S.gm === 'arcade' ? 0.92 : 1) * (this.loopN() >= 2 ? 0.85 : 1) * (S.boss.hp < S.boss.max * 0.4 ? 0.85 : 1) * this.rkMul([1, 1.05, 1.12]) * [1, 1.04, 1.08][this.arcEase()] * (S.gm === 'arcade' && !S.tut && S.round === 1 ? [1.18, 1.06, 1.06, 1.06, 1.06][S.stage] : 1) / BB.rk(S, 0.07); },   // ARCADE's 1st round: a little less (こあ2 2026-12-15「全体的にもう少し球数を抑えて」; 12-16「もうちょっとだけ引き締める」: was 1.25/1.1)
  shootAt(x, y, k, spd) { this.aimed(x, y, k, spd); },

  /* ======================= 1 THUNDERHEAD: the armoured cruiser ======================= */
  b_thunder(B) {
    const S = this.S, fm = this.fm();
    if (B.st === 'enter') { B.sx -= 1; B.sy = 86; if (B.sx <= 226) { B.st = 'fight'; B.t = 0; } return; }
    B.sx = 226 + Math.sin(B.t / 140) * 16; B.sy = 86 + Math.sin(B.t / 90) * 30;
    const top = this.part('top'), kA = this.part('keelA'), kB = this.part('keelB'), br = this.part('bridge');
    const cyc = B.t % Math.round(150 * fm);
    const L = this.loopN(), keel = (p) => L >= 2 ? this.spread(p.x - 6, p.y + 4, 3, 0.22, 'ebul', 1) : this.aimed(p.x - 6, p.y + 4, 'ebul', 1);   // the rounds: a three-way from the keel guns, the fan twice
    if (!kA.dead && cyc === 20) for (let i = 0; i < 3; i++) setTimeout0(this, 7 * i, () => !kA.dead && keel(kA));
    if (!kB.dead && cyc === 70) for (let i = 0; i < 3; i++) setTimeout0(this, 7 * i, () => !kB.dead && keel(kB));
    if (!top.dead && B.t % Math.round(190 * fm) === phz(Math.round(190 * fm), 100)) { this.spread(top.x - 10, top.y - 2, 5, 0.22, 'ebulB', 0.95); if (L >= 3) setTimeout0(this, 22, () => !top.dead && this.spread(top.x - 10, top.y - 2, 4, 0.22, 'ebulB', 0.95)); Chip.sfx('pop'); }
    // the mine racks: three kite mines dropped behind the ship's path (they float, then burst when shot)
    if (B.t % Math.round(520 * fm) === phz(Math.round(520 * fm), 300)) { for (let i = 0; i < 3; i++) this.S.en.push({ id: (S.eid = (S.eid || 0) + 1), k: 'kite', x: S.cam + B.sx - 40 - i * 34, y: 40 + i * 50, vx: 0, vy: 0, hp: 3, t: 0, face: -1, y0: 40 + i * 50, flash: 0, rise: 80 + i * 12, riseN: 80 + i * 12 }); Chip.sfx('drop'); }
    // GNATs launched to come round behind the ALBATROSS
    if (B.t % Math.round(700 * fm) === phz(Math.round(700 * fm), 450)) { S.warn.push({ y: S.P.y < 106 ? 160 : 50, t: 0 }); Chip.sfx('alert'); }
    if (top.dead && kA.dead && kB.dead && B.t % Math.round(70 * fm) === 0) { this.spread(br.x - 10, br.y, 3, 0.3, 'ebul', 1.1); Chip.sfx('pop'); }
    this.tick();
  },
  l_thunder(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x: x + 10, y, r: 20 }, { x: x + 46, y, r: 18 }, { x: x - 26, y, r: 18 }, { x: x + 76, y: y - 2, r: 14 }, { x: x - 58, y, r: 12 });
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('top', -8, -26); set('keelA', -46, 24); set('keelB', 30, 28); set('bridge', -16, 19);
  },
  // the cruiser (こあ 2026-12-12「1ボスの飛行船をもっと書き込み増やす感じでカッコよく」): a long black-iron hull in riveted plates
  // with a red-and-gold stripe and lit portholes, the storm-bolt crest on its flank, an armoured citadel with two smoking
  // funnels, a radio mast and pennant, twin lightning rods crackling at the stern, a cruciform tail with four props on
  // outriggers, a ram, a bridge gondola hung on struts with a searchlight — and the three turrets
  d_thunder(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), hurt = B.max ? 1 - B.hp / B.max : 0;
    // funnel smoke trailing astern (behind everything)
    for (let i = 0; i < 9; i++) { const t = ((f * 0.7 + i * 11) % 99) / 99, px = x + 24 + (i & 1) * 12 + t * 70, py = y - 40 - t * 14 + Math.sin(f / 13 + i) * 2, r = 2 + t * 5;
      disc(px, py, r, C(t > 0.6 ? '9' : hurt > 0.5 ? '1' : '8')); if (r > 3) disc(px - 1, py - 1, r - 2, C(t > 0.6 ? '8' : hurt > 0.5 ? '9' : '6')); }
    // the stern: outrigger arms and four props, the cruciform tail with its stripes
    for (const dy of [-1, 1]) {
      line(x + 54, y + dy * 12, x + 72, y + dy * 26, '0', 3); line(x + 54, y + dy * 12, x + 72, y + dy * 26, C('9'));
      ell(x + 74, y + dy * 26, 7, 3, '0'); ell(x + 74, y + dy * 26, 6, 2, C('3')); D.px(x + 70, y + dy * 26 - 1, C('5'));
      const bl = (f >> 1) % 3; line(x + 82, y + dy * 26 - 8 + bl * 2, x + 82, y + dy * 26 + 8 - bl * 2, C('8')); line(x + 83, y + dy * 26 - 6 + bl, x + 83, y + dy * 26 + 6 - bl, C('6')); D.rect(x + 80, y + dy * 26 - 1, 2, 2, C('n'));
    }
    for (const dy of [-12, 12]) { line(x + 86, y + dy - 7, x + 86, y + dy + 7, '1', 2); const pp = (f >> 1) & 1; line(x + 90, y + dy - 7 + pp * 3, x + 90, y + dy + 7 - pp * 3, C('8')); }
    for (let k = 0; k < 16; k++) { const w = 16 - k * 0.7, c = k === 6 || k === 7 ? 'D' : k === 9 ? 'm' : 'q';
      D.rect(x + 64 + k * 0.7, y - 15 - k, w, 1, C(c)); D.rect(x + 64 + k * 0.7, y + 15 + k, w, 1, C(c)); }
    line(x + 64, y - 15, x + 76, y - 30, '0'); line(x + 64, y + 15, x + 76, y + 30, '0');
    // the hull: dark iron, shaded in bands, the light along its back
    ell(x + 6, y, 84, 23, '0'); ell(x + 6, y, 82, 21, C('1')); ell(x + 6, y - 1, 80, 19, C('2')); ell(x + 8, y - 5, 75, 13, C('3')); ell(x + 10, y - 11, 60, 6, C('4')); ell(x + 12, y - 15, 40, 2, C('5')); D.rect(x - 8, y - 18, 36, 1, C('6'));
    // plates: frames every 10 px with a rivet line, two seams along the length, a darker belly
    for (let k = -70; k < 84; k += 10) { const hw = 20 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 6) / 81, 2))); for (let dy = -hw + 2; dy < hw - 1; dy++) D.px(x + k, y + dy, C(dy < -8 ? '2' : '1'));
      for (let dy = -hw + 4; dy < hw - 2; dy += 4) D.px(x + k + 2, y + dy, C(dy < -8 ? '5' : dy < 4 ? '4' : '3')); }
    for (const [dy, c] of [[-9, '2'], [-2, '2'], [12, '1']]) for (let k = -72; k < 84; k++) { const hw = 21 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 6) / 82, 2))); if (Math.abs(dy) < hw - 2 && (k & 7) !== 5) D.px(x + k, y + dy, C(c)); }
    for (let k = -66; k < 80; k++) { const hw = 21 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 6) / 82, 2))); if (hw > 14) D.px(x + k, y + 16, C(k & 1 ? '1' : '0')); }
    // the stripe: red with a gold rule above and below, portholes lit along it
    D.rect(x - 70, y + 3, 150, 1, C('m')); D.rect(x - 70, y + 4, 150, 3, C('q')); D.rect(x - 70, y + 5, 150, 1, C('p')); D.rect(x - 70, y + 7, 150, 1, C('n'));
    for (let k = 0; k < 13; k++) { const px = x - 58 + k * 10; if (px > x - 40 && px < x + 4) continue; D.rect(px, y - 1, 3, 2, C('0')); D.px(px + 1, y - 1, C(((f >> 5) + k * 3) % 7 ? 'l' : 'n')); }
    // the crest on the flank: a storm-bolt in a gold ring
    { const cx = x + 44, cy = y - 3; disc(cx, cy, 7, '0'); disc(cx, cy, 6, C('n')); disc(cx, cy, 5, C('r')); disc(cx, cy, 4, C('q'));
      const zz = [[1, -4], [-1, -1], [1, -1], [-1, 3]]; for (let i = 0; i < 3; i++) line(cx + zz[i][0], cy + zz[i][1], cx + zz[i + 1][0], cy + zz[i + 1][1], C((f >> 3) & 1 ? 'l' : 'm')); }
    // the ram at the bow: banded iron, rivets, a blinking running light
    for (let k = 0; k < 20; k++) D.rect(x - 74 - k, y - 6 + k * 0.3, 4, 12 - k * 0.6, C(k < 3 ? '9' : k % 6 === 5 ? '3' : '8'));
    line(x - 94, y + 0, x - 76, y - 5, C('6')); for (let k = 0; k < 5; k++) { D.px(x - 70 + k * 4, y - 3, C('6')); D.px(x - 70 + k * 4, y + 9, C('9')); }
    D.px(x - 72, y - 9, C((f >> 4) & 1 ? 'p' : 'r'));
    // the citadel on the back: an armoured deckhouse with a window row, two funnels banded in red, the radio mast and pennant
    { const cx = x + 16, cy = y - 22; D.rect(cx - 2, cy - 7, 34, 9, '0'); D.rect(cx - 1, cy - 6, 32, 8, C('3')); D.rect(cx - 1, cy - 6, 32, 2, C('5')); D.rect(cx - 1, cy, 32, 1, C('2'));
      for (let k = 0; k < 6; k++) D.rect(cx + 2 + k * 5, cy - 3, 2, 2, C(((f >> 4) + k) % 4 ? 'l' : 'n'));
      for (const fx of [cx + 6, cx + 18]) { D.rect(fx - 1, cy - 18, 8, 12, '0'); D.rect(fx, cy - 17, 6, 11, C('9')); D.rect(fx, cy - 17, 2, 11, C('8')); D.rect(fx, cy - 14, 6, 2, C('q')); D.rect(fx, cy - 17, 6, 1, C('1')); }
      line(cx + 30, cy - 6, cx + 30, cy - 28, '0', 2); line(cx + 30, cy - 6, cx + 30, cy - 28, C('8')); line(cx + 25, cy - 22, cx + 35, cy - 22, C('8'));
      line(cx + 30, cy - 28, x + 74, y - 28, C('9'));   // the aerial wire to the tail
      const fl = (f >> 2) & 3; for (let k = 0; k < 9; k++) D.rect(cx + 31 + k, cy - 28 + Math.round(Math.sin(k / 2 + fl) * 1), 1, Math.max(1, 4 - (k >> 1)), C(k < 3 ? 'm' : 'q'));
      D.px(cx + 30, cy - 29, C((f >> 3) & 1 ? 'p' : 'q')); }
    // the lightning rods astern of the citadel, crackling between their tips
    { const r1 = x + 52, r2 = x + 62, ty = y - 28; for (const rx of [r1, r2]) { line(rx, y - 17, rx, ty, '0', 3); line(rx, y - 17, rx, ty, C('8')); disc(rx, ty, 2, C('6')); D.px(rx, ty, C('7')); }
      if ((f >> 1) % 5 < 3) { let px = r1, py = ty; for (let k = 1; k <= 5; k++) { const nx = r1 + (r2 - r1) * k / 5, ny = ty + (k < 5 ? Math.round(Math.sin(f * 1.7 + k * 2.3) * 3) : 0); line(px, py, nx, ny, C(k & 1 ? 'x' : '7')); px = nx; py = ny; } } }
    // the bridge gondola on its struts: framed windows, a searchlight beneath
    line(x - 30, y + 13, x - 28, y + 17, C('9')); line(x + 6, y + 13, x + 4, y + 17, C('9')); line(x - 12, y + 14, x - 12, y + 17, C('9'));
    D.rect(x - 36, y + 15, 48, 13, '0'); D.rect(x - 35, y + 16, 46, 11, C('2')); D.rect(x - 35, y + 16, 46, 2, C('4')); D.rect(x - 35, y + 25, 46, 2, C('1'));
    for (let k = 0; k < 7; k++) { D.rect(x - 32 + k * 6, y + 19, 4, 3, C('1')); D.rect(x - 31 + k * 6, y + 19, 2, 2, C(((f >> 4) + k) % 5 ? 'l' : 'n')); }
    D.rect(x - 38, y + 18, 3, 7, C('9')); D.rect(x + 12, y + 18, 3, 7, C('9'));
    disc(x + 2, y + 29, 3, '0'); disc(x + 2, y + 29, 2, C('m')); D.px(x + 2, y + 29, C('7'));
    // smoke and sparks once it is badly hurt
    if (hurt > 0.45) for (let i = 0; i < 3; i++) { const t = ((f + i * 23) % 40) / 40; disc(x - 40 + i * 38 + t * 20, y - 14 - t * 16, 1 + t * 3, C(t < 0.3 ? 'o' : '9')); if ((f + i * 7) % 11 === 0) D.px(x - 36 + i * 38, y - 10, C('l')); }
    // the turrets
    const tur = (id, dx, dy, dn) => { const pt = this.part(id), tx = x + dx, ty = y + dy; if (pt.dead) { disc(tx, ty, 6, '1'); disc(tx, ty, 4, '0'); if ((f >> 2) & 1) D.px(tx, ty - 2, 'o'); return; }
      const a = Math.atan2(this.S.P.y - ty, this.S.P.x - tx); line(tx, ty, tx + Math.cos(a) * 14, ty + Math.sin(a) * 14, '0', 4); line(tx, ty, tx + Math.cos(a) * 13, ty + Math.sin(a) * 13, C('9'), 2); D.px(tx + Math.cos(a) * 13, ty + Math.sin(a) * 13, C('1'));
      ell(tx, ty + (dn ? -2 : 2), 10, 3, '0'); ell(tx, ty, 9, 6, '0'); ell(tx, ty, 8, 5, this.pc(pt, '3')); ell(tx - 1, ty + (dn ? 1 : -2), 6, 2, this.pc(pt, '5')); D.rect(tx - 7, ty + (dn ? -1 : 1), 14, 1, this.pc(pt, '2'));
      for (let k = -6; k <= 6; k += 3) D.px(tx + k, ty + (dn ? -1 : 1), this.pc(pt, '6')); D.px(tx + 3, ty, this.pc(pt, 'p')); };
    tur('top', -8, -26, 0); tur('keelA', -46, 24, 1); tur('keelB', 30, 28, 1);
    const br = this.part('bridge'); if (!br.dead) { disc(x - 16, y + 19, 8, '0'); disc(x - 16, y + 19, 7, C('n')); disc(x - 16, y + 19, 6, this.pc(br, this.vuln(br) ? 'n' : '9')); disc(x - 16, y + 19, 3, this.pc(br, this.vuln(br) ? ((f >> 2) & 1 ? 'l' : 'm') : '2')); }
  },

  /* ======================= 2 MAELSTROM: the rotor fortress ======================= */
  b_maelstrom(B) {
    const S = this.S, fm = this.fm(), left = B.parts.filter(p => !p.core && !p.dead).length;
    // it glides in, slowing, to exactly where its orbit starts (a = 0: 254, 96), so there is no jump when the fight begins
    // (こあ 12-12「2ボス：登場してから定位置にガクっと動くのをやめて」: it used to stop at 230, 90 and snap 24 px back)
    if (B.st === 'enter') { B.sx -= Math.max(0.3, Math.min(1, (B.sx - 254) * 0.025)); B.sy = 96; if (B.sx <= 254.3) { B.sx = 254; B.st = 'fight'; B.t = 0; B.a = 0; } return; }
    B.a = (B.a || 0) + 0.006 * (1 + (4 - left) * 0.25);
    B.sx = 220 + Math.cos(B.a) * 34; B.sy = 96 + Math.sin(B.a * 2) * 40;
    B.spin = (B.spin || 0) + 0.3 + (4 - left) * 0.08;
    const core = this.part('core'), cyc = B.t % Math.round(300 * fm);
    // the spiral: four arms turning, for two seconds
    const L = this.loopN(), arms = L >= 2 ? 5 : 4, dir = L >= 3 && ((B.t / Math.round(300 * fm)) | 0) % 2 ? -1 : 1;   // the rounds: a fifth arm, then the turn reversed
    if (cyc > 40 && cyc < 160 && cyc % 9 === 0) { for (let i = 0; i < arms; i++) { const a = dir * B.t * 0.045 + i * Math.PI * 2 / arms, v = 1.15 * this.bulletV(); S.eb.push({ x: core.x, y: core.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: 'ebulB', t: 0 }); } if (cyc % 27 === 0) Chip.sfx('pop'); }
    // the lightning rod calls a bolt down on the ALBATROSS (warned)
    if (cyc === 200) { S.bolts.push({ sx: clamp(S.P.x, 30, 290), t: 0 }); Chip.sfx('charge'); }
    // live rotors snipe
    for (const p of B.parts) if (!p.core && !p.dead && (B.t + p.r * 13 + p.id.charCodeAt(1) * 31) % Math.round(130 * fm) === 0) this.aimed(p.x, p.y, 'ebul', 1);
    if (!left && B.t % Math.round(90 * fm) === 0) { this.radial(core.x, core.y, 10, 'ebul', 0.9, B.t * 0.1); Chip.sfx('pop'); }
    this.tick();
  },
  l_maelstrom(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x, y, r: 26 });
    const arm = [[-46, -26], [46, -26], [-40, 28], [40, 28]];
    ['r1', 'r2', 'r3', 'r4'].forEach((id, i) => { const p = this.part(id); p.x = x + arm[i][0]; p.y = y + arm[i][1]; });
    const c = this.part('core'); c.x = x; c.y = y + 4;
  },
  // the rotor fortress (こあ「ボス全体が書き込み増やしてカッコよく」): a storm wall of whirling cloud behind it; an armoured drum
  // in riveted segments with a gold-and-red girdle, a glazed cupola, a ring of lit gun ports, a lightning mast with insulators
  // and an anemometer, a vent skirt glowing beneath; four lattice outriggers to armoured rotor nacelles, and the reactor eye
  d_maelstrom(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), sp = B.spin || 0, hurt = hurtOf(B);
    const arm = [[-46, -26], [46, -26], [-40, 28], [40, 28]];
    // the storm it stirs: broken arcs of cloud and rain turning round it
    for (let k = 0; k < 3; k++) { const R = 38 + k * 9, n = 26 + k * 6; for (let i = 0; i < n; i++) { if ((i + k) % 5 > 2) continue; const a = i / n * Math.PI * 2 + sp * (0.05 - k * 0.012) * (k & 1 ? -1 : 1);
      D.px(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.8, C(k === 0 ? '5' : k === 1 ? '4' : '3')); D.px(x + Math.cos(a + 0.03) * R, y + Math.sin(a + 0.03) * R * 0.8, C(k === 0 ? '4' : '3')); } }
    // the outriggers: lattice girders, a pipe along each
    arm.forEach(([dx, dy]) => { girder(C, x + dx * 0.45, y + dy * 0.45, x + dx * 0.88, y + dy * 0.88, 3); line(x + dx * 0.45, y + dy * 0.45 + 1, x + dx * 0.88, y + dy * 0.88 + 1, C('q')); });
    // the drum: dark iron shaded in rings, the light from above-left
    disc(x, y, 29, '0'); disc(x, y, 28, C('1')); disc(x - 1, y - 1, 26, C('2')); ell(x - 3, y - 5, 22, 18, C('3')); ell(x - 6, y - 10, 14, 9, C('4')); ell(x - 8, y - 13, 7, 4, C('5')); D.px(x - 10, y - 15, C('6'));
    // the vent skirt under the drum: louvres glowing with the reactor's heat
    D.rect(x - 14, y + 24, 28, 10, '0'); D.rect(x - 13, y + 25, 26, 8, C('2')); D.rect(x - 13, y + 25, 26, 1, C('4')); for (let k = 0; k < 6; k++) { D.rect(x - 11 + k * 4, y + 27, 2, 5, C('1')); D.px(x - 11 + k * 4, y + 31, C(((f >> 2) + k) % 3 ? 'o' : 'n')); }
    for (let k = 0; k < 3; k++) { const t = ((f + k * 13) % 39) / 39; D.px(x - 8 + k * 8, y + 35 + t * 8, C(t < 0.5 ? 'n' : 'o')); }
    // the segment seams and rivets, turning with it
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + sp * 0.02; for (let r = 12; r < 27; r++) if (r % 3) D.px(x + Math.cos(a) * r, y + Math.sin(a) * r, C(Math.sin(a) < -0.3 ? '2' : '1')); D.px(x + Math.cos(a + 0.12) * 25, y + Math.sin(a + 0.12) * 25, C(Math.sin(a) < 0 ? '5' : '4')); }
    // the girdle: gold rules round a red band, the gun ports lit along it
    D.rect(x - 28, y - 3, 56, 1, C('m')); D.rect(x - 28, y - 2, 56, 4, C('q')); D.rect(x - 28, y - 1, 56, 1, C('p')); D.rect(x - 28, y + 2, 56, 1, C('n'));
    for (let i = 0; i < 9; i++) { const px = x - 24 + i * 6; if (Math.abs(px - x) < 12) continue; D.rect(px, y - 1, 3, 2, C('0')); D.px(px + 1, y - 1, C(((f >> 3) + i) % 4 ? 'n' : 'l')); }
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i - 5.5) / 12 * Math.PI * 1.1; if (i % 2) continue; D.rect(x + Math.cos(a) * 21 - 1, y + Math.sin(a) * 21 - 1, 3, 3, '0'); D.px(x + Math.cos(a) * 21, y + Math.sin(a) * 21, C(((f >> 3) + i) % 4 ? 'n' : 'l')); }
    // the cupola on top: glazed, with a brass frame
    ell(x, y - 26, 10, 6, '0'); ell(x, y - 26, 9, 5, C('9')); ell(x, y - 27, 7, 3, C('A')); for (let k = -6; k <= 6; k += 3) line(x + k, y - 30, x + k * 1.2, y - 24, C('F')); ell(x - 2, y - 28, 2, 1, C('x')); D.rect(x - 10, y - 22, 20, 1, C('m'));
    // the lightning mast: insulator rings, an anemometer turning at the top, a crackle to the spar
    D.rect(x - 2, y - 52, 4, 22, '0'); D.rect(x - 1, y - 51, 2, 21, C('8')); for (let k = 0; k < 4; k++) { D.rect(x - 4 + (k & 1), y - 46 + k * 5, 8 - (k & 1) * 2, 2, '0'); D.rect(x - 3 + (k & 1), y - 46 + k * 5, 6 - (k & 1) * 2, 1, C(k & 1 ? 'n' : 'm')); }
    { const a = f * 0.25; for (let i = 0; i < 3; i++) { const aa = a + i * 2.09, ex = x + Math.cos(aa) * 6, ey = y - 55 + Math.sin(aa) * 2; line(x, y - 55, ex, ey, C('9')); disc(ex, ey, 1, C('6')); } D.px(x, y - 56, C('7')); }
    line(x + 2, y - 40, x + 14, y - 44, C('9')); D.px(x + 14, y - 44, C('6'));
    if ((f >> 2) & 1) { let px = x + 2, py = y - 48; for (let k = 1; k <= 4; k++) { const nx = x + 2 + k * 3, ny = y - 48 + k + Math.round(Math.sin(f * 1.9 + k * 2.1) * 2); line(px, py, nx, ny, C(k & 1 ? 'x' : '7')); px = nx; py = ny; } }
    // the core: a grilled reactor eye in a brass bezel, glowing when it is open
    const core = this.part('core');
    if (!core.dead) { disc(x, y + 4, 13, '0'); disc(x, y + 4, 12, C('F')); disc(x, y + 4, 11, C('m')); disc(x, y + 4, 10, this.pc(core, this.vuln(core) ? 'o' : '9')); disc(x, y + 4, 6, this.pc(core, this.vuln(core) ? ((f >> 2) & 1 ? 'l' : 'm') : '2'));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; D.px(x + Math.cos(a) * 11.5, y + 4 + Math.sin(a) * 11.5, C('0')); }
      if (!this.vuln(core)) { for (let k = -8; k <= 8; k += 4) D.rect(x - 9, y + 3 + k * 0.5, 19, 1, '0'); D.rect(x - 9, y + 3, 19, 2, '0'); D.rect(x - 1, y - 5, 2, 18, '0'); }
      else { disc(x - 3, y + 1, 2, this.pc(core, '7')); } }
    else { disc(x, y + 4, 9, '1'); if ((f >> 2) & 1) D.px(x, y + 2, 'o'); }
    // the rotor nacelles: armoured pods with a brass rim, an intake grille, exhaust glow, and the blades a blur over them
    ['r1', 'r2', 'r3', 'r4'].forEach((id, i) => {
      const p = this.part(id), px = x + arm[i][0], py = y + arm[i][1], up = i < 2;
      if (p.dead) { disc(px, py, 6, '1'); disc(px, py, 4, '0'); if ((f >> 2) & 1) D.px(px, py - 3, 'o'); const t = (f % 30) / 30; disc(px + t * 6, py - 4 - t * 12, 1 + t * 2, C('9')); return; }
      const by = py + (up ? -9 : 9);
      line(px, py, px, by, '0', 3); line(px, py, px, by, C('8'));
      ell(px, py, 10, 7, '0'); ell(px, py, 9, 6, this.pc(p, '9')); ell(px - 1, py - 2, 7, 3, this.pc(p, '8')); ell(px - 3, py - 3, 3, 1, this.pc(p, '6'));
      D.rect(px - 9, py, 18, 1, this.pc(p, 'm')); for (let k = -6; k <= 6; k += 2) D.px(px + k, py + 2, this.pc(p, '2')); D.px(px + 3, py - 1, this.pc(p, 'p'));
      D.rect(px + (arm[i][0] > 0 ? 8 : -10), py - 1, 2, 3, C(((f >> 1) & 1) ? 'n' : 'o'));
      const a = sp * (i % 2 ? 1 : -1), r = 21;
      for (let k = -r; k <= r; k++) { const ax = px + k * Math.abs(Math.cos(a)), ay = by + k * 0.06 * Math.sin(a); D.px(ax, ay, k % 4 ? '8' : '6'); if (Math.abs(k) > r - 3) D.px(ax, ay, C('q')); }
      for (let k = -r; k <= r; k += 2) { const yy = Math.round(Math.sqrt(Math.max(0, 1 - (k / r) ** 2)) * 3); D.px(px + k, by - yy, (k + (f >> 1)) % 4 ? '9' : '6'); D.px(px + k, by + yy, (k + (f >> 1)) % 4 ? '9' : '8'); }
      disc(px, by, 2, '0'); D.px(px, by, C('m'));
    });
    hurtSmoke(C, [[x - 18, y - 12], [x + 14, y - 6], [x - 4, y + 14]], f, hurt);
    // the wind streaks it throws
    for (let i = 0; i < 8; i++) { const yy = (i * 29 + f * 2) % PH, xx = ((x - 40 - f * 4 - i * 47) % 320 + 320) % 320; if (i % 2) D.rect(xx, yy, 12, 1, '4'); }
  },

  /* ======================= 3 IRON GOLIATH: the railway gun ======================= */
  b_goliath(B) {
    const S = this.S, fm = this.fm(), P = S.P;
    const gy = SC.groundY(this.def()) - 14;
    if (B.st === 'enter') { B.sx -= 1.2; B.sy = gy; if (B.sx <= 220) { B.st = 'fight'; B.t = 0; B.dir = -1; } return; }
    // it runs up and down the line under the ship
    const sp = 0.45 + (this.part('flakA').dead ? 0.15 : 0) + (this.part('flakB').dead ? 0.15 : 0);
    B.sx += B.dir * sp; if (B.sx < 70) B.dir = 1; if (B.sx > 250) B.dir = -1; B.sy = gy;
    for (const id of ['flakA', 'flakB']) { const p = this.part(id); if (!p.dead) { p.cd = (p.cd == null ? (id === 'flakA' ? 40 : 100) : p.cd) - 1; if (p.cd <= 0) { p.cd = Math.round(150 * fm); this.flakShot({ x: p.x, y: p.y + 8 }); p.recoil = 6; if (this.loopN() >= 3) setTimeout0(this, 26, () => !p.dead && this.flakShot({ x: p.x, y: p.y + 8 })); } } }
    // the big gun: aims, glows for a second, fires a heavy shell that bursts at the ship's height
    const gun = this.part('gun');
    B.gunA = B.gunA == null ? -2.2 : B.gunA;
    const want = Math.atan2(P.y - gun.y, S.cam + P.x - gun.x);
    if (!B.charge) { B.gunA += clamp(H.angDiff(B.gunA, want), -0.03, 0.03); B.cd = (B.cd == null ? 120 : B.cd) - 1; if (B.cd <= 0) { B.charge = 60; Chip.sfx('charge'); } }
    else { B.charge--; if (B.charge === 0) { B.cd = Math.round(210 * fm); const v = 2.2 * this.bulletV(), d = Math.hypot(S.cam + P.x - gun.x, P.y - gun.y); S.eb.push({ x: gun.x + Math.cos(B.gunA) * 26, y: gun.y + Math.sin(B.gunA) * 26, vx: Math.cos(B.gunA) * v, vy: Math.sin(B.gunA) * v, k: 'big', t: 0, fuse: 999 }); S.eb[S.eb.length - 1].burstAt = Math.max(30, Math.round((d - 40) / v)); this.boom(gun.x + Math.cos(B.gunA) * 26, gun.y + Math.sin(B.gunA) * 26, 0); S.shake = 6; } }
    // the hull guns: a three-round burst along the line; once both flak towers are down, a fan from the deck instead
    // (not both at once: こあ 2026-12-12「3-3ボス：もう少し回避できる要素があると良い」)
    if (!(this.part('flakA').dead && this.part('flakB').dead) && B.t % Math.round(190 * fm) === phz(Math.round(190 * fm), 50)) for (let i = 0; i < 3; i++) setTimeout0(this, 6 * i, () => this.aimed(gun.x - 14, gun.y - 6, 'ebul', 1.05));
    // (こあ2 2026-12-16「AC2周目（実質3周目）は3ボスがかなりきつい」: the fan no longer comes while the big gun is charging or its shell is
    // still flying — the shards of the burst and a fan on top of them were the most of what hit — and from the 2nd round on it is
    // a little rarer, since that round's burst already throws more shards)
    const fanP = Math.round((this.loopN() >= 2 ? 135 : 110) * fm);
    if (this.part('flakA').dead && this.part('flakB').dead && B.t % fanP === phz(fanP, 20) && !(B.charge > 0) && !S.eb.some(b => b.k === 'big')) { this.spread(gun.x, gun.y - 10, 4, 0.34, 'ebulB', 0.95); Chip.sfx('pop'); }
    for (const b of S.eb) if (b.k === 'big' && b.burstAt && b.t >= b.burstAt) { b.dead = 1; this.radial(b.x, b.y, this.loopN() >= 3 ? 10 : this.loopN() >= 2 ? 9 : 8, 'shard', 0.95, 0.1); /* (was 11 from the 2nd round: wider gaps to slip through) */ S.fx.push({ k: 'flash', x: b.x, y: b.y, t: 12, r: 18 }); Chip.sfx('burst'); }
    this.tick();
  },
  l_goliath(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x: x - 52, y: y - 2, r: 14 }, { x: x - 20, y, r: 14 }, { x: x + 20, y, r: 14 }, { x: x + 56, y, r: 14 });
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('flakA', -52, -14); set('flakB', 56, -14); set('gun', 4, -16);
  },
  // the railway gun (こあ「ボス全体が書き込み増やしてカッコよく」): four armoured cars on sprung bogies with turning spoked wheels and
  // couplings; riveted plates, a red-and-gold band, hazard chevrons; flak cars with ring shields and shell crates; the gun cars
  // on a toothed turntable with recoil cylinders under a banded barrel and a muzzle brake; the engine's stack and headlamp
  d_goliath(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), hurt = hurtOf(B), roll = (B.sx || 0) / 4;
    // the underframe, couplings and bogies with spoked wheels that turn as it runs
    D.rect(x - 70, y + 4, 144, 3, '0'); D.rect(x - 70, y + 5, 144, 1, C('9'));
    for (const cx of [x - 37, x + 2, x + 39]) { D.rect(cx - 3, y + 2, 6, 3, '0'); D.rect(cx - 2, y + 3, 4, 1, C('8')); }
    for (const [cx, w] of [[x - 52, 30], [x + 56, 30], [x - 18, 36], [x + 22, 36]]) for (const bx of [cx - w / 2 + 7, cx + w / 2 - 7]) {
      D.rect(bx - 6, y + 6, 12, 3, '0'); D.rect(bx - 5, y + 6, 10, 1, C('9'));
      for (const wx of [bx - 3, bx + 3]) { disc(wx, y + 10, 3, '0'); disc(wx, y + 10, 2, C('9')); for (let i = 0; i < 2; i++) { const aa = roll + i * Math.PI / 2; D.px(wx + Math.round(Math.cos(aa) * 2), y + 10 + Math.round(Math.sin(aa) * 2), C('6')); } D.px(wx, y + 10, C('m')); }
    }
    // the cars: sloped armour, plates and rivets, the band, chevrons at the ends
    const car = (cx, w) => { const l = cx - w / 2;
      D.rect(l, y - 9, w, 15, '0'); D.rect(l + 1, y - 8, w - 2, 13, C('9')); D.rect(l + 1, y - 8, w - 2, 2, C('8')); D.rect(l + 2, y - 8, w - 4, 1, C('6')); D.rect(l + 1, y + 3, w - 2, 2, C('2'));
      for (let k = 6; k < w - 3; k += 6) { D.rect(l + k, y - 6, 1, 7, C('2')); for (let r = -5; r < 2; r += 3) D.px(l + k + 2, y + r, C('8')); }
      D.rect(l + 1, y - 1, w - 2, 1, C('m')); D.rect(l + 1, y, w - 2, 2, C('q')); D.rect(l + 1, y + 2, w - 2, 1, C('r'));
      for (const ex of [l + 1, l + w - 4]) for (let k = 0; k < 3; k++) D.px(ex + k, y - 5 + k, C(k & 1 ? '0' : 'm')); };
    car(x - 52, 30); car(x + 56, 30); car(x - 18, 36); car(x + 22, 36);
    // the engine at the right: a cab with lit windows, the stack, a headlamp
    D.rect(x + 60, y - 18, 12, 10, '0'); D.rect(x + 61, y - 17, 10, 9, C('2')); D.rect(x + 62, y - 15, 3, 3, C('l')); D.rect(x + 67, y - 15, 3, 3, C(((f >> 4) & 3) ? 'l' : 'n'));
    D.rect(x + 66, y - 26, 5, 9, '0'); D.rect(x + 67, y - 25, 3, 8, C('1')); D.rect(x + 65, y - 27, 7, 2, '0'); D.rect(x + 66, y - 26, 5, 1, C('q'));
    disc(x + 72, y - 4, 2, '0'); D.px(x + 72, y - 4, C('l')); if ((f >> 3) & 1) D.px(x + 74, y - 4, C('D'));
    // the flak cars: a ring shield round the gun, shell crates on the deck
    for (const [id, dx] of [['flakA', -52], ['flakB', 56]]) {
      const p = this.part(id), tx = x + dx, ty = y - 12;
      D.rect(tx + (dx < 0 ? -13 : 8), y - 13, 6, 4, '0'); D.rect(tx + (dx < 0 ? -12 : 9), y - 12, 4, 2, C('F')); D.px(tx + (dx < 0 ? -11 : 10), y - 12, C('m'));
      ell(tx, ty + 3, 10, 4, '0'); ell(tx, ty + 3, 9, 3, C('2')); D.rect(tx - 9, ty + 3, 18, 1, C('m'));
      if (p.dead) { D.rect(tx - 6, ty, 12, 4, '1'); if ((f >> 2) & 1) D.px(tx, ty - 2, 'o'); const t = (f % 34) / 34; disc(tx + t * 6, ty - 4 - t * 14, 1 + t * 3, C('9')); continue; }
      const a = Math.atan2(this.S.P.y - ty, this.S.P.x - tx), rc = p.recoil > 0 ? p.recoil-- : 0;
      for (const o of [-1.5, 1.5]) { const ox = -Math.sin(a) * o, oy = Math.cos(a) * o; line(tx + ox, ty + oy, tx + ox + Math.cos(a) * (12 - rc * 0.5), ty + oy + Math.sin(a) * (12 - rc * 0.5), '0', 2); line(tx + ox, ty + oy, tx + ox + Math.cos(a) * (11 - rc * 0.5), ty + oy + Math.sin(a) * (11 - rc * 0.5), C('8')); }
      ell(tx, ty + 1, 8, 5, '0'); ell(tx, ty + 1, 7, 4, this.pc(p, '2')); ell(tx - 2, ty - 1, 4, 1, this.pc(p, '9')); D.px(tx + 2, ty + 1, this.pc(p, 'p')); D.rect(tx - 6, ty + 3, 12, 1, this.pc(p, '1'));
    }
    // the great gun on its toothed turntable: recoil cylinders, a banded barrel and a muzzle brake; it glows while it charges
    const gun = this.part('gun'), a = B.gunA == null ? -2.2 : B.gunA, gx = x + 4, gyy = y - 16, ca = Math.cos(a), sa = Math.sin(a);
    ell(gx, y - 9, 20, 5, '0'); ell(gx, y - 9, 19, 4, C('9')); ell(gx, y - 10, 17, 2, C('8')); for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2 + roll * 0.2; if (Math.sin(t) > 0) D.px(gx + Math.cos(t) * 19, y - 9 + Math.sin(t) * 4, C(i & 1 ? '0' : '6')); }
    if (B.charge && (f >> 1) & 1) for (let r = 30; r < 200; r += 5) D.px(gx + ca * r, gyy + sa * r, 'p');
    if (!gun.dead) {
      for (const o of [-4, 4]) line(gx - sa * o, gyy + ca * o, gx - sa * o + ca * 12, gyy + ca * o + sa * 12, '0', 2);
      line(gx, gyy, gx + ca * 28, gyy + sa * 28, '0', 7); line(gx, gyy, gx + ca * 27, gyy + sa * 27, this.pc(gun, B.charge ? ((f >> 1) & 1 ? 'n' : 'o') : '9'), 5); line(gx - sa, gyy + ca, gx + ca * 27 - sa, gyy + sa * 27 + ca, this.pc(gun, B.charge ? 'l' : '8'), 1);
      for (const r of [9, 15, 21]) line(gx + ca * r - sa * 3, gyy + sa * r + ca * 3, gx + ca * r + sa * 3, gyy + sa * r - ca * 3, '0', 2);
      { const mx = gx + ca * 29, my = gyy + sa * 29; line(mx - sa * 5, my + ca * 5, mx + sa * 5, my - ca * 5, '0', 4); line(mx - sa * 4, my + ca * 4, mx + sa * 4, my - ca * 4, C('8'), 2); }
      ell(gx, gyy + 2, 14, 7, '0'); ell(gx, gyy + 2, 13, 6, this.pc(gun, this.vuln(gun) ? 'd' : '2')); ell(gx - 3, gyy, 8, 3, this.pc(gun, this.vuln(gun) ? 'c' : '9')); ell(gx - 4, gyy - 1, 4, 1, this.pc(gun, this.vuln(gun) ? 'G' : '8'));
      for (let k = -10; k <= 10; k += 4) D.px(gx + k, gyy + 6, this.pc(gun, '1'));
      disc(gx, gyy + 2, 4, '0'); disc(gx, gyy + 2, 3, this.pc(gun, this.vuln(gun) ? ((f >> 2) & 1 ? 'l' : 'n') : '3'));
    } else { ell(gx, gyy + 2, 12, 6, '1'); if ((f >> 2) & 1) D.px(gx, gyy, 'o'); }
    hurtSmoke(C, [[x - 30, y - 10], [x + 36, y - 10]], f, hurt);
    // the smoke from the engine's stack
    if (f % 6 === 0) this.S.fx.push({ k: 'smoke', x: this.S.cam + x + 68, y: y - 28, vx: -B.dir * 0.3, vy: -0.6, t: 34, c: '9' });
  },

  /* ======================= 4 HIVE MOTHER: the carrier ======================= */
  b_hive(B) {
    const S = this.S, fm = this.fm(), P = S.P;
    if (B.st === 'enter') { B.sx -= 0.8; B.sy = 62; if (B.sx <= 214) { B.st = 'fight'; B.t = 0; } return; }
    B.sx = 214 + Math.sin(B.t / 160) * 20; B.sy = 62 + Math.sin(B.t / 70) * 14;
    // the hangar doors open in turn and launch GNATs; they can be hit only while open
    for (const [id, off] of [['doorA', 0], ['doorB', 220]]) {
      const p = this.part(id); if (p.dead) continue;
      const c = (B.t + off) % Math.round(440 * fm);
      p.open = c > 60 && c < 220; p.op = clamp(c < 60 ? 0 : c < 80 ? (c - 60) / 20 : c < 200 ? 1 : c < 220 ? (220 - c) / 20 : 0, 0, 1);
      if (c === 90 || c === 130 || c === 170) { S.en.push({ id: (S.eid = (S.eid || 0) + 1), k: 'gnat', x: p.x - 6, y: p.y + 6, vx: -1.6, vy: 0.6, hp: 1, t: 0, face: -1, y0: p.y, flash: 0, path: 'swoop', ty: clamp(P.y + (c - 130) * 0.6, 30, 180), shoot: c === 130 || (this.loopN() >= 3 && c === 170) }); Chip.sfx('launch'); }
    }
    // the bomb bay over the ship
    const br = this.part('bridge');
    if (Math.abs(S.cam + P.x - (S.cam + B.sx)) < 70 && P.y > B.sy + 30 && B.t % Math.round(60 * fm) === 0) { S.eb.push({ x: S.cam + B.sx + (Math.random() - 0.5) * 40, y: B.sy + 26, vx: -0.2, vy: 0.4, k: 'bomb', g: 0.05 * this.bulletV(), t: 0 }); Chip.sfx('drop'); }
    const open2 = this.part('doorA').dead && this.part('doorB').dead;   // the doors down: the ring from the bridge takes the fan's place
    if (!open2 && B.t % Math.round(120 * fm) === phz(Math.round(120 * fm), 60)) { this.spread(br.x - 8, br.y + 4, 3, 0.3, 'ebul', 1); Chip.sfx('pop'); }
    // the gun galleries along the hull: a sweeping line of shots, port to stern
    if ((B.t + 60) % Math.round(360 * fm) === 0) for (let i = 0; i < 3; i++) setTimeout0(this, 8 * i, () => this.aimed(S.cam + B.sx - 40 + i * 30, B.sy + 18, 'ebulB', 0.95));
    const per2 = Math.max(86, Math.round(96 * fm));   // the last stand keeps its gaps however late the round
    if (open2 && B.t % per2 === phz(per2, 30)) { this.radial(br.x, br.y, 8, 'ebulB', 0.9, B.t * 0.07); }
    if (open2 && B.t % per2 === phz(per2, 74)) this.aimed(br.x - 8, br.y + 4, 'ebul', 1);
    // its searchlight (こあ 2026-12-18「4ボス：スポットされて何か問題ありますか？」→ the old SPOTTED only hurried the GNATs, so it
    // meant next to nothing here): the beam sweeps; when it finds the ship it LOCKS ON — it turns red and follows the ship,
    // slower than the ship can fly, while a sight closes round it (HIVE_LOCK frames). Slip out of the beam and the lock is
    // lost; still in it when the sight closes and the three gun galleries answer down the beam (two shots each). Then the
    // light rests a while (HIVE_REST) before it can lock again. The SPOTTED x2 of the way does not apply to a boss.
    const sweep = Math.PI * 0.72 + Math.sin(B.t / 100) * 0.5;
    const bx = B.sx - 70, by = B.sy + 18, a = Math.atan2(P.y - by, P.x - bx), play = S.mode === 'play';
    if (B.beam == null) B.beam = sweep;
    if (B.lock > 0) {
      B.beam += clamp(H.angDiff(B.beam, a), -HIVE_TRACK, HIVE_TRACK); B.lock--;
      if (!play || Math.abs(H.angDiff(B.beam, a)) > HIVE_BREAK) { B.lock = 0; B.rest = HIVE_REST >> 1; if (play) { S.pops.push({ x: S.cam + P.x, y: P.y - 26, t: 40, n: 'LOST', c: 'm' }); Chip.sfx('nope'); } }
      else if (B.lock === 0) {
        B.rest = HIVE_REST; Chip.sfx('flak'); const n = S.gm === 'easy' ? 1 : 2;
        for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) setTimeout0(this, i * 5 + j * 12, () => this.aimed(S.cam + B.sx - 40 + i * 30, B.sy + 18, 'ebulB', 1));
      }
      else if (B.lock % 12 === 0) Chip.sfx('alert');
    } else {
      if (B.rest > 0) B.rest--;
      B.beam += clamp(H.angDiff(B.beam, sweep), -0.02, 0.02);   // back to the sweep after a lock
      if (!B.rest && play && Math.abs(H.angDiff(B.beam, a)) < 0.12 && Math.hypot(P.x - bx, P.y - by) < 230) {
        B.lock = B.lock0 = HIVE_LOCK; Chip.sfx('alert'); S.pops.push({ x: S.cam + P.x, y: P.y - 26, t: 50, n: 'SPOTTED!', c: 'p' });
      }
    }
    this.tick();
  },
  l_hive(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x: x - 60, y, r: 18 }, { x: x - 20, y, r: 22 }, { x: x + 24, y, r: 22 }, { x: x + 66, y, r: 18 }, { x: x + 96, y, r: 10 });
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('doorA', -40, 25); set('doorB', 24, 25); set('bridge', -78, 9);
  },
  // the carrier (こあ「ボス全体が書き込み増やしてカッコよく」): a vast iron hull in riveted plates, a red-and-gold stripe with lit
  // ports, the hive crest glowing on its flank; a flight deck with runway marks, edge lights, parked GNATs, an island with a
  // turning radar dish and masts; the armoured bridge tower and its searchlight; chevroned hangar bays beneath on a keel
  // girder; engine nacelles and the great props astern
  d_hive(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), hurt = hurtOf(B);
    // the searchlight beam
    const lk = B.lock > 0 && B.st === 'fight' && this.S.mode === 'play';
    const bx = x - 70, by = y + 18; for (let r = 10; r < 230; r += 2) { const hw = r * 0.1; for (let k = -hw; k <= hw; k += 2) { const px = bx + Math.cos(B.beam || 0) * r - Math.sin(B.beam || 0) * k, py = by + Math.sin(B.beam || 0) * r + Math.cos(B.beam || 0) * k; if (((px + py) | 0) % (lk ? 2 : 3) === 0) D.px(px, py, lk ? (r < 230 * (1 - B.lock / HIVE_LOCK) || (f >> 1) & 1 ? 'p' : 'q') : '5'); } }
    // the stern: fins, nacelles and props (behind the hull)
    for (let k = 0; k < 16; k++) { D.rect(x + 96 + k * 0.5, y - 20 - k, 14 - k * 0.7, 1, C(k === 8 ? 'm' : k > 12 ? 'r' : 'q')); D.rect(x + 96 + k * 0.5, y + 20 + k, 14 - k * 0.7, 1, C(k === 8 ? 'm' : k > 12 ? 'r' : 'q')); }
    for (const dy of [-14, 14]) { ell(x + 104, y + dy, 9, 4, '0'); ell(x + 104, y + dy, 8, 3, C('9')); ell(x + 102, y + dy - 1, 5, 1, C('8')); D.px(x + 97, y + dy, C(((f >> 1) & 1) ? 'n' : 'o'));
      const pp = (f >> 1) % 3; line(x + 114, y + dy - 9 + pp * 2, x + 114, y + dy + 9 - pp * 2, C('8')); line(x + 115, y + dy - 7 + pp, x + 115, y + dy + 7 - pp, C('6')); D.rect(x + 112, y + dy - 1, 2, 2, C('m')); }
    // the hull: banded shading, plates and seams, a darker belly
    ell(x + 10, y, 101, 25, '0'); ell(x + 10, y, 99, 23, C('1')); ell(x + 11, y - 2, 96, 20, C('2')); ell(x + 12, y - 6, 90, 14, C('3')); ell(x + 14, y - 12, 72, 6, C('4')); ell(x + 16, y - 16, 46, 2, C('5'));
    plates(C, x + 10, y, 99, 23, 12, x - 82, x + 106);
    seam(C, x + 10, y, 99, 23, -9, '2', x - 88, x + 108); seam(C, x + 10, y, 99, 23, 14, '1', x - 88, x + 108);
    for (let k = -80; k < 100; k++) { const hw = 23 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 10) / 99, 2))); if (hw > 16) D.px(x + k, y + 18, C(k & 1 ? '1' : '0')); }
    // the stripe with lit ports, broken by the crest
    D.rect(x - 86, y + 3, 196, 1, C('m')); D.rect(x - 86, y + 4, 196, 3, C('q')); D.rect(x - 86, y + 5, 196, 1, C('p')); D.rect(x - 86, y + 7, 196, 1, C('n'));
    for (let k = 0; k < 18; k++) { const px = x - 62 + k * 9; if (px > x + 44 && px < x + 78) continue; D.rect(px, y - 2, 3, 2, C('0')); D.px(px + 1, y - 2, C(((f >> 5) + k * 3) % 7 ? 'l' : 'n')); }
    // the hive crest: three hexagons in gold, the middle one glowing like a cell full of light
    { const hx = (cx, cy, c, fill) => { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI * 2 + Math.PI / 6; pts.push([cx + Math.cos(t) * 5, cy + Math.sin(t) * 5]); } for (let i = 0; i < 6; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], C(c)); disc(cx, cy, 3, C(fill)); };
      const cx = x + 61, cy = y - 4, glow = (f >> 3) % 4; disc(cx, cy, 11, '0'); hx(cx - 5, cy - 3, 'n', 'r'); hx(cx + 5, cy - 3, 'n', 'r'); hx(cx, cy + 5, 'n', 'r'); hx(cx, cy - 1, 'm', glow ? 'n' : 'l'); D.px(cx, cy - 1, C('l')); }
    // the flight deck: a long slab with runway dashes and edge lights, two GNATs parked, the island with masts and a radar dish
    D.rect(x - 80, y - 27, 172, 5, '0'); D.rect(x - 79, y - 26, 170, 3, C('9')); D.rect(x - 79, y - 26, 170, 1, C('8')); D.rect(x - 79, y - 23, 170, 1, C('2'));
    for (let k = 0; k < 14; k++) D.rect(x - 72 + k * 12, y - 25, 6, 1, C('E'));
    for (let k = 0; k < 22; k++) D.px(x - 78 + k * 8, y - 27, C(((f >> 3) + k) % 4 ? '2' : 'l'));
    for (const gx of [x - 54, x - 34]) { D.rect(gx - 4, y - 30, 9, 3, '0'); D.rect(gx - 3, y - 29, 7, 1, C('q')); D.px(gx + 3, y - 30, C('8')); line(gx - 4, y - 31, gx - 1, y - 29, '0'); }
    { const ix = x + 40, iy = y - 27; D.rect(ix - 4, iy - 12, 26, 12, '0'); D.rect(ix - 3, iy - 11, 24, 11, C('3')); D.rect(ix - 3, iy - 11, 24, 2, C('5')); D.rect(ix - 3, iy - 3, 24, 1, C('2'));
      for (let k = 0; k < 4; k++) D.rect(ix - 1 + k * 6, iy - 7, 3, 2, C(((f >> 4) + k) % 5 ? 'l' : 'n')); D.rect(ix - 3, iy - 5, 24, 1, C('m'));
      line(ix + 18, iy - 12, ix + 18, iy - 26, '0', 2); line(ix + 18, iy - 12, ix + 18, iy - 26, C('8')); line(ix + 14, iy - 22, ix + 22, iy - 22, C('8')); D.px(ix + 18, iy - 27, C((f >> 3) & 1 ? 'p' : 'q'));
      line(ix + 18, iy - 26, x + 104, y - 22, C('9'));
      const w = Math.round(Math.abs(Math.cos(f / 22)) * 6) + 1; line(ix + 4, iy - 12, ix + 4, iy - 16, C('8')); ell(ix + 4, iy - 18, w, 2, '0'); ell(ix + 4, iy - 18, Math.max(1, w - 1), 1, C('6')); D.px(ix + 4, iy - 18, C('x')); }
    // the bridge tower at the bow: armour, two rows of lit windows, a beacon, the searchlight housing
    D.rect(x - 93, y - 6, 26, 32, '0'); D.rect(x - 92, y - 5, 24, 30, C('2')); D.rect(x - 92, y - 5, 24, 3, C('4')); D.rect(x - 92, y + 22, 24, 3, C('1')); D.rect(x - 92, y - 1, 24, 1, C('m'));
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) D.rect(x - 90 + k * 6, y + 1 + r * 6, 4, 3, C(((f >> 4) + k + r * 2) % 6 ? 'l' : 'n'));
    line(x - 80, y - 6, x - 80, y - 14, '0', 2); D.px(x - 80, y - 15, C((f >> 2) & 1 ? 'p' : 'r'));
    const br = this.part('bridge'); if (!br.dead) { disc(x - 78, y + 9, 8, '0'); disc(x - 78, y + 9, 7, C('m')); disc(x - 78, y + 9, 6, this.pc(br, this.vuln(br) ? 'n' : '9')); disc(x - 78, y + 9, 3, this.pc(br, this.vuln(br) ? ((f >> 2) & 1 ? 'l' : 'm') : '2')); }
    else { disc(x - 78, y + 9, 5, '1'); if ((f >> 2) & 1) D.px(x - 78, y + 7, 'o'); }
    ell(bx, by, 5, 4, '0'); ell(bx, by, 4, 3, C('9')); ell(bx, by, 3, 2, '7');
    // the keel girder and the hangar bays: chevrons round each door, shutters that roll open on a red-lit bay
    girder(C, x - 60, y + 23, x + 50, y + 23, 2);
    for (const [id, dx] of [['doorA', -40], ['doorB', 24]]) {
      const p = this.part(id), dx0 = x + dx, dy0 = y + 19;
      D.rect(dx0 - 16, dy0 - 1, 32, 15, '0'); for (let k = 0; k < 8; k++) { D.rect(dx0 - 15 + k * 4, dy0 + 12, 2, 1, C(k & 1 ? '0' : 'm')); }
      if (p.dead) { D.rect(dx0 - 13, dy0 + 1, 26, 10, '1'); if ((f >> 2) & 1) D.px(dx0, dy0 + 5, 'o'); const t = (f % 30) / 30; disc(dx0 + t * 8, dy0 - t * 10, 1 + t * 3, C('9')); continue; }
      const op = p.op || 0; D.rect(dx0 - 13, dy0 + 1, 26, 10, this.pc(p, op > 0 ? ((f >> 3) & 1 ? 'r' : 'q') : '2'));
      if (op > 0) for (let k = 0; k < 3; k++) D.px(dx0 - 8 + k * 8, dy0 + 2, this.pc(p, (f >> 2) & 1 ? 'l' : 'n'));
      const sh = Math.round(13 * (1 - op)); D.rect(dx0 - 13, dy0 + 1, sh, 10, C('9')); D.rect(dx0 + 13 - sh, dy0 + 1, sh, 10, C('9'));
      for (let k = 0; k < sh; k += 3) { D.rect(dx0 - 13 + k, dy0 + 1, 1, 10, C('2')); D.rect(dx0 + 12 - k, dy0 + 1, 1, 10, C('2')); }
      if (op > 0.5) D.px(dx0 - 1, dy0 + 5, 'l');
    }
    hurtSmoke(C, [[x - 20, y - 14], [x + 20, y - 12], [x + 76, y - 10]], f, hurt);
  },

  /* ======================= 5 STORMCROWN: the flagship ======================= */
  b_crown(B) {
    const S = this.S, fm = this.fm(), P = S.P;
    // the hull is longer than the screen: it slides to show the part being fought
    const phase = !this.part('propA').dead || !this.part('propB').dead ? 0 : ['p1', 'p2', 'p3', 'p4'].some(id => !this.part(id).dead) ? 1 : !this.part('ram').dead ? 2 : 3;
    const view = [-120, 130, 150, -70][phase];
    if (B.st === 'enter') { B.sx -= 1.2; B.sy = 56; if (B.sx <= view) { B.st = 'fight'; B.t = 0; } B.view = B.sx; return; }
    B.view += clamp(view - B.view, -0.8, 0.8); B.sx = B.view; B.sy = 56 + Math.sin(B.t / 120) * 8;
    // the hull spans the screen: the sky above it is closed, so the ALBATROSS is eased down under the keel instead of being
    // pinned between the hull and the top of the screen (こあ 2026-12-12「5ボス：上に挟まれやすい」)
    if (S.mode === 'play') { const floor = B.sy + 40; if (P.y < floor && P.x > B.sx - 110 && P.x < B.sx + 300) { P.y += Math.min(2.5, floor - P.y); P.vy = Math.max(P.vy, 0); } }
    const cyc = B.t % Math.round(200 * fm);
    if (phase === 0) {
      // the stern: the props blow the ALBATROSS back; gunners on the fins
      for (const id of ['propA', 'propB']) { const p = this.part(id); if (!p.dead && (B.t + (id === 'propA' ? 0 : 50)) % Math.round(100 * fm) === 0) this.spread(p.x, p.y, 3, 0.3, 'ebul', 1); }
      if (S.mode === 'play') { P.vx -= 0.03; }
      if (cyc === 120) { S.warn.push({ y: P.y < 106 ? 170 : 60, t: 0 }); Chip.sfx('alert'); }
    } else if (phase === 1) {
      // the broadside battery: the gun ports fire in a ripple down the line
      ['p1', 'p2', 'p3', 'p4'].forEach((id, i) => { const p = this.part(id); if (!p.dead && (B.t + i * 16) % Math.round(110 * fm) === 0) { if (this.loopN() >= 2) this.spread(p.x, p.y + 4, 2, 0.32, 'ebul', 1.1); else this.aimed(p.x, p.y + 4, 'ebul', 1.1); this.S.fx.push({ k: 'muz', x: p.x, y: p.y + 4, t: 4, a: Math.PI / 2 }); } });
      if (cyc === 60) { this.radial(S.cam + B.sx + 80, B.sy + 30, 12, 'ebulB', 0.8, B.t * 0.05); Chip.sfx('pop'); }
    } else if (phase === 2) {
      // the bow ram-cannon (こあ2 2026-12-16「ラスボスのこの攻撃フェイズがヌルすぎるので、もっと面白く」, all modes): it was one
      // stream down a sight line and a long wait. Now three moves in turn, each read from its sight lines before it fires:
      //   0 SWEEP   — a stream of heavy shells that keeps turning after the ship (slower than the ship can fly: keep moving)
      //   1 TRIDENT — three sight lines, then streams down all three at once (sit in a gap, and change gap as they close)
      //   2 STARSHELL — three slow shells lobbed in a fan that burst into rings of shards at the ship's distance
      // and between them the deck guns along the keel drop a short fan, so the wait is never empty.
      // One move at a time: the next starts only after the last has fired its last shell and a rest (shorter as the fire rate
      // rises) has passed — never on a clock, which at the later rounds' pace began a move over one still running
      const ram = this.part('ram'), per = Math.round(200 * fm), ax = S.cam + P.x - ram.x, aim = Math.atan2(P.y - ram.y, ax);
      const idle = !(B.ramT > 0) && !(B.ramS > 0); if (idle) B.ramW = (B.ramW == null ? 30 : B.ramW) - 1;
      if (idle && B.ramW <= 0) {
        const mv = (B.ramN = (B.ramN || 0) + 1) % 3; B.ramW = Math.max(24, Math.round(per * 0.4));
        B.ramMv = mv; B.ramA = aim; B.ramT = mv === 1 ? 46 : 40; Chip.sfx('charge');
        B.ramAs = mv === 1 ? [aim - 0.42, aim, aim + 0.42] : mv === 2 ? [aim - 0.42, aim, aim + 0.42] : [aim];
      }
      if (B.ramT > 0) { B.ramT--; if (B.ramT === 0) B.ramS = B.ramMv === 0 ? 36 : B.ramMv === 1 ? 25 : 21; }
      if (B.ramS > 0) {
        B.ramS--; const v = 2.6 * this.bulletV(), shot = (a, sp) => S.eb.push({ x: ram.x, y: ram.y, vx: Math.cos(a) * v * (sp || 1), vy: Math.sin(a) * v * (sp || 1), k: 'big', t: 0 });
        if (B.ramMv === 0) { B.ramA += clamp(H.angDiff(B.ramA, aim), -0.007, 0.007); B.ramAs = [B.ramA]; if (B.ramS % 4 === 0) { shot(B.ramA); Chip.sfx('flak'); } }
        else if (B.ramMv === 1) { if (B.ramS % 5 === 0) { for (const a of B.ramAs || []) shot(a); Chip.sfx('flak'); } }
        else if (B.ramS % 10 === 0) {   // one lobbed shell at a time, left of the fan to right; each bursts a little short of where the ship was, so the ring can be read
          const a = (B.ramAs || [B.ramA, B.ramA, B.ramA])[2 - B.ramS / 10], d = Math.hypot(ax, P.y - ram.y), sp = 0.55;
          S.eb.push({ x: ram.x, y: ram.y, vx: Math.cos(a) * v * sp, vy: Math.sin(a) * v * sp, k: 'big', t: 0, burstAt: Math.round(clamp(d - 44, 50, 200) / (v * sp)) }); Chip.sfx('flak');
        }
        if (B.ramS === 0) { B.ramAs = null; B.keelT = 16; }
      }
      // the keel guns: a short fan from under the hull once the cannon has done (never on top of a stream)
      if (B.keelT > 0 && --B.keelT === 0) { this.spread(S.cam + B.sx + 40, B.sy + 30, B.ramMv === 2 ? 3 : 4, 0.3, 'ebulB', 0.95); Chip.sfx('pop'); }
    } else {
      // the core: lowered out of the hull on its struts, open, desperate
      const c = this.part('core'); if ((B.drop || 0) < 1) { if (!B.drop) Chip.sfx('charge'); B.drop = Math.min(1, (B.drop || 0) + 1 / 70); }
      // one thing at a time, in turn: two rings (the second turned half a gap), a lightning column, an aimed fan. Under the
      // keel there is little room, so the patterns never overlap (こあ 2026-12-12「3-4ボス以降ははっきり回避が難しく理不尽」)
      const per = Math.round(250 * fm), q = B.t % per;
      if (q === 0 || q === Math.round(per * 0.2)) { this.radial(c.x, c.y, 10, 'ebulB', 0.85, (B.t / per | 0) * 0.7 + (q ? Math.PI / 10 : 0)); Chip.sfx('pop'); }
      if (q === Math.round(per * 0.42)) { S.bolts.push({ sx: clamp(P.x, 30, 290), t: 0 }); Chip.sfx('charge'); }
      if (q === Math.round(per * 0.75)) this.spread(c.x, c.y, this.loopN() >= 3 ? 5 : 3, this.loopN() >= 3 ? 0.26 : 0.3, 'ebul', 1);   // the 3rd round on: a five-way
    }
    // the starshells burst (still after the ram has fallen, for those in flight)
    for (const b of S.eb) if (b.k === 'big' && b.burstAt && b.t >= b.burstAt) { b.dead = 1; this.radial(b.x, b.y, this.loopN() >= 2 ? 10 : 8, 'shard', 0.85, b.t * 0.1); S.fx.push({ k: 'flash', x: b.x, y: b.y, t: 12, r: 18 }); Chip.sfx('burst'); }
    this.tick();
  },
  l_crown(B, cam) {
    const x = cam + B.sx, y = B.sy;
    for (let k = -2; k <= 7; k++) B.body.push({ x: x + k * 40, y: y - 2, r: k === 7 ? 18 : 24 });   // the stern tapers: the props stand clear of it
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('propA', 330, -26); set('propB', 330, 36);
    set('p1', 20, 26); set('p2', 60, 28); set('p3', 100, 28); set('p4', 140, 26);
    set('ram', -98, 4); set('core', 230, 8 + 24 * (B.drop || 0));   // the reactor stays up in the hull until the ram falls, then is lowered
  },
  // the flagship (こあ「ボス全体が書き込み増やしてカッコよく」): 440 px of black iron in riveted plates, a double gold-and-red
  // belt, two rows of lit ports, an armour belt along the keel, the royal crest at the bow; on the spine deckhouses, three
  // funnels banded in red with their smoke, masts strung with wire and pennants, and the jewelled crown bridge
  d_crown(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), hurt = hurtOf(B);
    // funnel smoke trailing astern (behind everything)
    for (const fx of [x + 52, x + 84, x + 116]) for (let i = 0; i < 5; i++) { const t = ((f * 0.6 + i * 19 + fx) % 95) / 95, px = fx + 4 + t * 60, py = y - 52 - t * 12 + Math.sin(f / 15 + i) * 2, r = 2 + t * 5;
      disc(px, py, r, C(t > 0.6 ? '9' : hurt > 0.5 ? '1' : '8')); if (r > 3) disc(px - 1, py - 1, r - 2, C(t > 0.6 ? '8' : '6')); }
    // the hull: shaded bands, plates and seams
    ell(x + 120, y, 236, 30, '0'); ell(x + 120, y, 234, 28, C('1')); ell(x + 122, y - 4, 228, 22, C('2')); ell(x + 122, y - 8, 222, 16, C('3')); ell(x + 124, y - 15, 196, 8, C('4')); ell(x + 128, y - 21, 150, 3, C('5')); D.rect(x + 40, y - 25, 160, 1, C('6'));
    plates(C, x + 120, y, 234, 28, 14, x - 104, x + 352);
    seam(C, x + 120, y, 234, 28, -12, '2', x - 110, x + 354); seam(C, x + 120, y, 234, 28, 18, '1', x - 110, x + 354);
    // the armour belt along the keel, then the double belt of gold and red, two rows of lit ports
    for (let k = -96; k < 340; k++) { const hw = 28 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 120) / 234, 2))); if (hw > 20) { D.px(x + k, y + 21, C('0')); D.px(x + k, y + 22, C(k & 1 ? '1' : '2')); } }
    D.rect(x - 96, y + 7, 430, 1, C('m')); D.rect(x - 96, y + 8, 430, 2, C('q')); D.rect(x - 96, y + 10, 430, 1, C('m')); D.rect(x - 96, y + 11, 430, 2, C('r')); D.rect(x - 96, y + 13, 430, 1, C('n'));
    D.rect(x - 90, y - 12, 420, 1, C('F'));
    ports(C, x - 70, 38, 10, y - 5, f, 0); ports(C, x - 64, 36, 10, y + 1, f, 4);
    // the royal crest at the bow: a gold crown with red stones in a ring
    { const cx = x - 46, cy = y - 4; disc(cx, cy, 10, '0'); disc(cx, cy, 9, C('n')); disc(cx, cy, 8, C('r')); disc(cx, cy, 7, C('1'));
      D.rect(cx - 5, cy + 1, 11, 3, C('m')); for (let i = 0; i < 3; i++) { line(cx - 5 + i * 5, cy + 1, cx - 5 + i * 5, cy - 4 + (i === 1 ? -1 : 0), C('m')); D.px(cx - 5 + i * 5, cy - 5 + (i === 1 ? -1 : 0), C(((f >> 3) + i) % 3 ? 'q' : 'p')); }
      D.px(cx, cy + 2, C('q')); }
    // the spine: deckhouses with lit windows, small guns, masts with wire and pennants, three funnels
    for (const [hx, w, h] of [[x - 20, 40, 7], [x + 40, 96, 9], [x + 150, 40, 7], [x + 280, 34, 6]]) {
      const hw = 28 * Math.sqrt(Math.max(0, 1 - Math.pow((hx + w / 2 - x - 120) / 234, 2))), top = y - Math.round(hw) - h + 3;
      D.rect(hx - 1, top - 1, w + 2, h + 1, '0'); D.rect(hx, top, w, h, C('3')); D.rect(hx, top, w, 2, C('5')); D.rect(hx, top + h - 2, w, 1, C('2'));
      for (let k = 3; k < w - 3; k += 6) D.rect(hx + k, top + 3, 2, 2, C(((f >> 4) + k) % 7 ? 'l' : 'n'));
      ell(hx + 6, top - 1, 4, 2, '0'); ell(hx + 6, top - 1, 3, 1, C('9')); line(hx + 6, top - 2, hx, top - 5, '0', 2); }
    for (const fx of [x + 52, x + 84, x + 116]) { D.rect(fx - 1, y - 52, 10, 20, '0'); D.rect(fx, y - 51, 8, 19, C('9')); D.rect(fx, y - 51, 3, 19, C('8')); D.rect(fx, y - 46, 8, 3, C('q')); D.rect(fx, y - 45, 8, 1, C('m')); D.rect(fx, y - 51, 8, 1, C('1')); }
    for (const [mx, mh] of [[x + 20, 30], [x + 176, 34]]) { line(mx, y - 26, mx, y - 26 - mh, '0', 2); line(mx, y - 26, mx, y - 26 - mh, C('8')); line(mx - 5, y - 20 - mh, mx + 5, y - 20 - mh, C('8'));
      const fl = (f >> 2) & 3; for (let k = 0; k < 8; k++) D.rect(mx + 1 + k, y - 26 - mh + Math.round(Math.sin(k / 2 + fl)), 1, Math.max(1, 4 - (k >> 1)), C(k < 3 ? 'm' : 'q')); D.px(mx, y - 27 - mh, C((f >> 3) & 1 ? 'p' : 'q')); }
    line(x + 20, y - 56, x + 176, y - 60, C('9')); line(x + 176, y - 60, x + 340, y - 24, C('9'));
    // the crown bridge: a base with lit windows, five gold spires tipped with jewels that flash in turn
    D.rect(x + 194, y - 32, 68, 10, '0'); D.rect(x + 195, y - 31, 66, 8, C('9')); D.rect(x + 195, y - 31, 66, 2, C('8')); D.rect(x + 195, y - 24, 66, 1, C('m'));
    for (let k = 0; k < 9; k++) D.rect(x + 198 + k * 7, y - 28, 4, 2, C(((f >> 4) + k) % 5 ? 'l' : 'n'));
    for (let k = 0; k < 5; k++) { const hx = x + 200 + k * 12, hh = 14 - Math.abs(k - 2) * 3 + (k === 2 ? 4 : 0); D.rect(hx - 1, y - 32 - hh, 8, hh + 1, '0'); D.rect(hx, y - 31 - hh, 6, hh, C('m')); D.rect(hx, y - 31 - hh, 2, hh, C('l')); D.rect(hx + 5, y - 31 - hh, 1, hh, C('n'));
      disc(hx + 3, y - 34 - hh, 2, '0'); D.px(hx + 3, y - 34 - hh, C(((f >> 3) + k) % 5 ? 'q' : 'p')); D.px(hx + 2, y - 35 - hh, C('s')); }
    // the stern props and fins (right end)
    for (const [id, dy] of [['propA', -26], ['propB', 36]]) {
      const p = this.part(id), px = x + 330, py = y + dy;
      line(px - 20, py - dy * 0.4, px, py, '0', 3);
      if (p.dead) { disc(px, py, 5, '1'); if ((f >> 2) & 1) D.px(px, py - 3, 'o'); continue; }
      metalBall(px, py, 9, 5, c => this.pc(p, c));
      const b = (f >> 1) & 1; line(px + 12, py - 14 + b * 4, px + 12, py + 14 - b * 4, '6'); line(px + 13, py - 12 + b * 4, px + 13, py + 12 - b * 4, '8');
    }
    for (let k = 0; k < 20; k++) { D.rect(x + 340 + k * 0.5, y - 26 - k, 16 - k * 0.7, 1, C(k === 10 ? 'm' : 'r')); D.rect(x + 340 + k * 0.5, y + 26 + k, 16 - k * 0.7, 1, C(k === 10 ? 'm' : 'r')); }
    // the battery: gun blisters along the keel
    // each a polished gunmetal dome on a riveted ring, its barrel following the ship below (down and ahead), a red sight lamp
    ['p1', 'p2', 'p3', 'p4'].forEach((id) => { const p = this.part(id), px = p.x - this.S.cam, py = p.y, pc = c => this.pc(p, c); if (p.dead) { disc(px, py, 4, '1'); D.px(px - 1, py - 1, '9'); return; }
      const P = this.S.P, a = Math.max(Math.PI * 0.3, Math.min(Math.PI * 0.95, Math.atan2(P.y - py, P.x - px))), ca = Math.cos(a), sa = Math.sin(a);
      const bx = px + ca * 3, by = py + 1 + sa * 3, ex = px + ca * 11, ey = py + 1 + sa * 11;
      line(bx, by, ex, ey, '0', 4); line(bx, by, ex, ey, pc('9'), 2); line(bx - sa * 0.6, by + ca * 0.6 - 0.6, ex - sa * 0.6, ey + ca * 0.6 - 0.6, pc('6'));   // the barrel, with its lit edge
      disc(ex, ey, 2, '0'); D.px(ex - 1, ey - 1, pc('8')); D.px(ex + ca, ey + sa, '0');   // the muzzle ring and bore
      D.rect(px - 8, py - 4, 17, 3, '0'); D.rect(px - 7, py - 3, 15, 1, pc('9')); for (let k = -6; k <= 6; k += 3) D.px(px + k, py - 3, pc(k < 0 ? '6' : '8'));   // the riveted ring at the keel
      metalBall(px, py, 6, 4, pc); D.px(px + 3, py + 1, pc((f >> 3) & 1 ? 'p' : 'q')); });
    // the bow ram-cannon (left end): a long iron prow with a muzzle that glows when it aims
    const ram = this.part('ram');
    for (let k = 0; k < 30; k++) D.rect(x - 110 - k, y - 10 + k * 0.3, 4, 20 - k * 0.6, C(k < 4 ? '9' : k % 8 === 6 ? 'm' : k % 8 === 7 ? 'F' : k & 1 ? '8' : '6'));
    line(x - 140, y + 0, x - 112, y - 9, C('7')); for (let k = 0; k < 6; k++) D.px(x - 108 + k * 5, y - 7, C('6'));
    if (!ram.dead) { disc(x - 98, y + 4, 12, '0'); disc(x - 98, y + 4, 11, this.pc(ram, this.vuln(ram) ? 'd' : '2')); disc(x - 98, y + 4, 6, this.pc(ram, this.vuln(ram) ? (B.ramT > 0 ? ((f >> 1) & 1 ? 'l' : 'p') : 'o') : '9')); }
    // the sight lines: blinking while it charges; for the sweep, a steady line that turns with the stream
    if (!ram.dead && B.ramAs && ((B.ramT > 0 && (f >> 1) & 1) || (B.ramS > 0 && B.ramMv === 0))) for (const a of B.ramAs) for (let r = 16; r < (B.ramMv === 2 ? 120 : 260); r += 5) D.px(x - 98 + Math.cos(a) * r, y + 4 + Math.sin(a) * r, B.ramS > 0 ? 'q' : 'p');
    // the core: the reactor gondola hung under the crown, shuttered until the ram is gone
    const core = this.part('core'), cx = x + 230, cy = Math.round(y + 8 + 24 * (B.drop || 0));
    if (B.drop) for (const dx of [-14, 14]) { line(cx + dx, y + 18, cx + dx * 0.6, cy - 8, '0', 4); line(cx + dx, y + 18, cx + dx * 0.6, cy - 8, C('9'), 2); }
    if (!core.dead) {
      ell(cx, cy, 17, 14, '0'); ell(cx, cy, 16, 13, C('2')); D.rect(cx - 16, cy - 1, 33, 2, C('m'));
      if (this.vuln(core)) { disc(cx, cy, 11, this.pc(core, 'o')); disc(cx, cy, 8, this.pc(core, 'n')); disc(cx, cy, 4, this.pc(core, (f >> 2) & 1 ? 'l' : '7')); }
      else { disc(cx, cy, 11, C('1')); for (let k = -9; k <= 9; k += 3) D.rect(cx - 10, cy + k, 21, 1, C('9')); }
    } else { ell(cx, cy, 12, 8, '1'); if ((f >> 2) & 1) D.px(cx, cy - 2, 'o'); }
    hurtSmoke(C, [[x + 10, y - 18], [x + 140, y - 20], [x + 260, y - 14]], f, hurt);
  },

  /* ---- shared ---- */
  tick() { const S = this.S; for (const q of (S.bossQ || [])) q.t--; const due = (S.bossQ || []).filter(q => q.t <= 0); S.bossQ = (S.bossQ || []).filter(q => q.t > 0); for (const q of due) q.fn(); },
  bc(B) { return c => B.flash ? (c === '0' || c === '1' ? c : '7') : c; },
  // the STORMCROWN as the ending shows her going down: every part shot away, drawn once into a canvas 490×100 with her own
  // origin at (124, 66) (the ending's 'fall' scene tilts and sinks it)
  crownWreck() {
    if (this._cw) return this._cw;
    const S = this.S, keep = S.boss;
    S.boss = { k: 'crown', boss: 1, sx: 0, sy: 0, t: 0, st: 'fight', parts: PARTS.crown.map(([id, r, hp, need, core]) => ({ id, r, hp: 0, max: 1, need, core: !!core, x: 0, y: 0, dead: 1, flash: 0 })), body: [], flash: 0, hp: 0, max: 1, x: 0, y: 0 };
    const cv = BB.cv(490, 100), prev = D.use(cv.getContext('2d'));
    try { this.d_crown(S.boss, 124, 66, 0); } finally { D.use(prev); S.boss = keep; }
    // burnt and in shadow: each colour a step or two darker, toward the soot (the fire is what lights her now)
    { const g = cv.getContext('2d'), im = g.getImageData(0, 0, 490, 100), d = im.data, R = BB.RGB, key = {}, DARK = { '7': '8', '6': '9', '5': '3', '4': '2', '3': '2', '2': '1', '8': '9', '9': '2', 'l': 'n', 'm': 'o', 'n': 'o', 'p': 'q', 'q': 'r', 'x': 'z', 'y': 'A' };
      for (const k in R) key[R[k].join()] = k;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const k = key[d[i] + ',' + d[i + 1] + ',' + d[i + 2]], to = k && DARK[k]; if (to) { const c = R[to]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
      g.putImageData(im, 0, 0); }
    return (this._cw = cv);
  },
  pc(p, c) { return p.flash ? '7' : c; },
  drawBoss() { const S = this.S, B = S.boss; if (B.st === 'die' && (B.t >> 2) & 1 && B.t > 120) return; this['d_' + B.k](B, B.sx, B.sy, S.frame); },
});
// queue a shot a few frames later (bursts); kept out of S because closures cannot be saved — the boss fight is never saved
function setTimeout0(g, t, fn) { const S = g.S; S.bossQ = S.bossQ || []; if (t <= 0) fn(); else S.bossQ.push({ t, fn }); }
})();
