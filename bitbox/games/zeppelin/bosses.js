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
const BOSS_FM = [1.3, 1.1, 0.95, 0.74, 0.72];   // HIVE quicker again (こあ 2026-12-12「4ボスが弱くなりすぎた」)

Object.assign(G, {
  startBoss() {
    const S = this.S, def = this.def(), k = def.boss;
    // each boss tougher than the one before (こあ 2026-12-12「2ボスが1ボスより弱い」「3ボスも弱い」「ボス全体的に弱い」)
    const mul = (1 + 0.12 * this.lv()) * (BOSS_HP[k] || 1);
    const parts = PARTS[k].map(([id, r, hp, need, core]) => ({ id, r, hp: Math.round(hp * mul), max: Math.round(hp * mul), need, core: !!core, x: 0, y: 0, dead: 0, flash: 0 }));
    S.boss = { k, boss: 1, sx: 420, sy: 90, t: 0, st: 'enter', parts, body: [], flash: 0, hp: 1, max: 1, x: 0, y: 0 };
    this.bossSum();
    Chip.stop(); Chip.play('warning'); S.warnT = 150;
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
  pBite(road) { return (road ? [1, 1.1, 1.45] : [1, 1.15, 1.7])[this.pRank()]; },
  fm() { const S = this.S; return BOSS_FM[S.stage] / (1 + 0.07 * this.lv()) * (S.gm === 'arcade' ? 0.92 : 1) * (S.boss.hp < S.boss.max * 0.4 ? 0.85 : 1) * [1, 1.05, 1.12][this.pRank()]; },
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
    if (B.t % Math.round(520 * fm) === phz(Math.round(520 * fm), 300)) { for (let i = 0; i < 3; i++) this.S.en.push({ id: (S.eid = (S.eid || 0) + 1), k: 'kite', x: S.cam + B.sx - 40 - i * 34, y: 40 + i * 50, vx: 0, vy: 0, hp: 3, t: 0, face: -1, y0: 40 + i * 50, flash: 0 }); Chip.sfx('drop'); }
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
    if (B.st === 'enter') { B.sx -= 1; B.sy = 90; if (B.sx <= 230) { B.st = 'fight'; B.t = 0; B.a = 0; } return; }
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
  d_maelstrom(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy);
    const arm = [[-46, -26], [46, -26], [-40, 28], [40, 28]];
    // outriggers to the rotor pods
    arm.forEach(([dx, dy]) => { line(x, y, x + dx, y + dy, '0', 4); line(x, y, x + dx, y + dy, C('9'), 2); });
    // the fortress drum: plated, ringed with gun ports, lightning rod on top
    disc(x, y, 28, '0'); disc(x, y, 27, C('2')); ell(x - 3, y - 5, 22, 18, C('3')); ell(x - 6, y - 10, 12, 8, C('4'));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + (B.spin || 0) * 0.05; D.rect(x + Math.cos(a) * 22 - 1, y + Math.sin(a) * 22 - 1, 3, 3, '0'); D.px(x + Math.cos(a) * 22, y + Math.sin(a) * 22, C(((f >> 3) + i) % 4 ? 'n' : 'l')); }
    D.rect(x - 2, y - 46, 4, 20, '0'); D.rect(x - 1, y - 45, 2, 19, C('8')); for (let k = 0; k < 3; k++) D.rect(x - 4 + k, y - 40 + k * 5, 8 - k * 2, 1, C('m'));
    if ((f >> 2) & 1) { D.px(x, y - 48, 'x'); D.px(x - 1, y - 47, '7'); }
    D.rect(x - 30, y - 2, 60, 3, C('q'));
    // the core: a grilled reactor eye, glowing when it is open
    const core = this.part('core');
    if (!core.dead) { disc(x, y + 4, 11, '0'); disc(x, y + 4, 10, this.pc(core, this.vuln(core) ? 'o' : '9')); disc(x, y + 4, 6, this.pc(core, this.vuln(core) ? ((f >> 2) & 1 ? 'l' : 'm') : '2')); if (!this.vuln(core)) { D.rect(x - 9, y + 3, 19, 2, '0'); D.rect(x - 1, y - 5, 2, 19, '0'); } }
    // the rotor pods with their spinning blades
    ['r1', 'r2', 'r3', 'r4'].forEach((id, i) => {
      const p = this.part(id), px = x + arm[i][0], py = y + arm[i][1];
      if (p.dead) { disc(px, py, 5, '1'); if ((f >> 2) & 1) D.px(px, py - 3, 'o'); return; }
      ell(px, py, 9, 6, '0'); ell(px, py, 8, 5, this.pc(p, '9')); ell(px - 2, py - 2, 4, 2, this.pc(p, '8')); D.px(px + 2, py, this.pc(p, 'p'));
      const a = (B.spin || 0) * (i % 2 ? 1 : -1), r = 20, by = py + (i < 2 ? -8 : 8);
      for (let k = -r; k <= r; k++) { const w = Math.cos(a + k * 0.02); D.px(px + k * Math.abs(Math.cos(a)), by + k * 0.06 * Math.sin(a), k % 4 ? '8' : '6'); }
      D.rect(px - 1, by - 1, 3, 3, '0');
    });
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
    if (this.part('flakA').dead && this.part('flakB').dead && B.t % Math.round(110 * fm) === phz(Math.round(110 * fm), 20)) { this.spread(gun.x, gun.y - 10, 4, 0.34, 'ebulB', 0.95); Chip.sfx('pop'); }
    for (const b of S.eb) if (b.k === 'big' && b.burstAt && b.t >= b.burstAt) { b.dead = 1; this.radial(b.x, b.y, this.loopN() >= 2 ? 11 : 8, 'shard', 0.95, 0.1); S.fx.push({ k: 'flash', x: b.x, y: b.y, t: 12, r: 18 }); Chip.sfx('burst'); }
    this.tick();
  },
  l_goliath(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x: x - 52, y: y - 2, r: 14 }, { x: x - 20, y, r: 14 }, { x: x + 20, y, r: 14 }, { x: x + 56, y, r: 14 });
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('flakA', -52, -14); set('flakB', 56, -14); set('gun', 4, -16);
  },
  d_goliath(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy), wheel = (f >> 2) & 1;
    // four cars on the rails: the flak cars at either end, the gun car in the middle, armoured, riveted, with a red band
    const car = (cx, w) => { D.rect(cx - w / 2, y - 8, w, 16, '0'); D.rect(cx - w / 2 + 1, y - 7, w - 2, 14, C('9')); D.rect(cx - w / 2 + 1, y - 7, w - 2, 2, C('8')); D.rect(cx - w / 2 + 1, y + 1, w - 2, 2, C('q')); for (let k = 3; k < w - 2; k += 5) D.px(cx - w / 2 + k, y - 3, C('6')); for (let k = 0; k < w; k += 9) { disc(cx - w / 2 + 5 + k, y + 10, 3, '0'); disc(cx - w / 2 + 5 + k, y + 10, 2, C(wheel ? '8' : '9')); } };
    car(x - 52, 30); car(x + 56, 30); car(x - 18, 36); car(x + 22, 36);
    D.rect(x - 70, y + 3, 140, 2, '0');
    // the flak turrets
    for (const [id, dx] of [['flakA', -52], ['flakB', 56]]) {
      const p = this.part(id), tx = x + dx, ty = y - 12;
      if (p.dead) { D.rect(tx - 6, ty, 12, 4, '1'); if ((f >> 2) & 1) D.px(tx, ty - 2, 'o'); continue; }
      const a = Math.atan2(this.S.P.y - ty, this.S.P.x - tx), rc = p.recoil > 0 ? p.recoil-- : 0;
      line(tx, ty, tx + Math.cos(a) * (12 - rc * 0.5), ty + Math.sin(a) * (12 - rc * 0.5), '0', 3); line(tx, ty, tx + Math.cos(a) * (11 - rc * 0.5), ty + Math.sin(a) * (11 - rc * 0.5), C('8'));
      ell(tx, ty + 1, 8, 5, '0'); ell(tx, ty + 1, 7, 4, this.pc(p, '2')); ell(tx - 2, ty - 1, 3, 1, this.pc(p, '9')); D.px(tx + 2, ty + 1, this.pc(p, 'p'));
    }
    // the great gun on its turntable: the barrel glows while it charges; a sight line shows where it will fire
    const gun = this.part('gun'), a = B.gunA == null ? -2.2 : B.gunA, gx = x + 4, gyy = y - 16;
    if (B.charge && (f >> 1) & 1) for (let r = 30; r < 200; r += 5) D.px(gx + Math.cos(a) * r, gyy + Math.sin(a) * r, 'p');
    if (!gun.dead) {
      line(gx, gyy, gx + Math.cos(a) * 28, gyy + Math.sin(a) * 28, '0', 7); line(gx, gyy, gx + Math.cos(a) * 27, gyy + Math.sin(a) * 27, this.pc(gun, B.charge ? ((f >> 1) & 1 ? 'n' : 'o') : '9'), 5); line(gx, gyy, gx + Math.cos(a) * 27, gyy + Math.sin(a) * 27, this.pc(gun, B.charge ? 'l' : '8'), 1);
      ell(gx, gyy + 2, 14, 7, '0'); ell(gx, gyy + 2, 13, 6, this.pc(gun, this.vuln(gun) ? 'd' : '2')); ell(gx - 3, gyy, 7, 2, this.pc(gun, this.vuln(gun) ? 'c' : '9'));
      disc(gx, gyy + 2, 4, '0'); disc(gx, gyy + 2, 3, this.pc(gun, this.vuln(gun) ? ((f >> 2) & 1 ? 'l' : 'n') : '3'));
    }
    // the smoke from the locomotive end
    if (f % 6 === 0) this.S.fx.push({ k: 'smoke', x: this.S.cam + x + 66, y: y - 12, vx: -B.dir * 0.3, vy: -0.6, t: 34, c: '9' });
  },

  /* ======================= 4 HIVE MOTHER: the carrier ======================= */
  b_hive(B) {
    const S = this.S, fm = this.fm(), P = S.P;
    if (B.st === 'enter') { B.sx -= 0.8; B.sy = 60; if (B.sx <= 214) { B.st = 'fight'; B.t = 0; } return; }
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
    // its searchlight finds the ship: everything fires sooner
    B.beam = Math.PI * 0.72 + Math.sin(B.t / 100) * 0.5;
    const bx = B.sx - 70, by = B.sy + 18, a = Math.atan2(P.y - by, P.x - bx); if (Math.abs(H.angDiff(B.beam, a)) < 0.12 && S.mode === 'play') { if (S.spot <= 0) S.pops.push({ x: S.cam + P.x, y: P.y - 26, t: 50, n: 'SPOTTED!', c: 'p' }); S.spot = 120; }
    this.tick();
  },
  l_hive(B, cam) {
    const x = cam + B.sx, y = B.sy;
    B.body.push({ x: x - 60, y, r: 18 }, { x: x - 20, y, r: 22 }, { x: x + 24, y, r: 22 }, { x: x + 66, y, r: 18 }, { x: x + 96, y, r: 10 });
    const set = (id, dx, dy) => { const p = this.part(id); p.x = x + dx; p.y = y + dy; };
    set('doorA', -40, 25); set('doorB', 24, 25); set('bridge', -78, 9);
  },
  d_hive(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy);
    // the searchlight beam
    const bx = x - 70, by = y + 18; for (let r = 10; r < 230; r += 2) { const hw = r * 0.1; for (let k = -hw; k <= hw; k += 2) { const px = bx + Math.cos(B.beam || 0) * r - Math.sin(B.beam || 0) * k, py = by + Math.sin(B.beam || 0) * r + Math.cos(B.beam || 0) * k; if (((px + py) | 0) % 3 === 0) D.px(px, py, '5'); } }
    // the hull: a vast flat-bellied carrier, flight deck on top with deck lights
    ell(x + 10, y, 100, 24, '0'); ell(x + 10, y, 98, 22, C('1')); ell(x + 12, y - 5, 92, 14, C('2')); ell(x + 14, y - 12, 70, 5, C('3'));
    D.rect(x - 80, y - 26, 170, 4, '0'); D.rect(x - 78, y - 25, 166, 2, C('9')); for (let k = 0; k < 20; k++) D.px(x - 76 + k * 8, y - 25, C(((f >> 3) + k) % 4 ? '2' : 'l'));
    for (let k = -80; k < 108; k += 12) for (let dy = -18; dy < 18; dy += 3) if (Math.abs(dy) < 20 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 10) / 98, 2)))) D.px(x + k, y + dy, C('0'));
    D.rect(x - 86, y + 4, 196, 2, C('q'));
    // the bridge tower at the bow with its windows and searchlight
    D.rect(x - 92, y - 2, 24, 26, '0'); D.rect(x - 91, y - 1, 22, 24, C('2')); for (let k = 0; k < 3; k++) D.rect(x - 88 + k * 7, y + 4, 4, 3, C('l'));
    const br = this.part('bridge'); if (!br.dead) { disc(x - 78, y + 9, 7, '0'); disc(x - 78, y + 9, 6, this.pc(br, this.vuln(br) ? 'n' : '9')); disc(x - 78, y + 9, 3, this.pc(br, this.vuln(br) ? ((f >> 2) & 1 ? 'l' : 'm') : '2')); }
    ell(bx, by, 4, 3, '0'); ell(bx, by, 3, 2, '7');
    // the hangar doors in the belly: shutters that roll open on a red-lit bay
    for (const [id, dx] of [['doorA', -40], ['doorB', 24]]) {
      const p = this.part(id), dx0 = x + dx, dy0 = y + 19;
      D.rect(dx0 - 14, dy0, 28, 12, '0');
      if (p.dead) { D.rect(dx0 - 13, dy0 + 1, 26, 10, '1'); if ((f >> 2) & 1) D.px(dx0, dy0 + 5, 'o'); continue; }
      const op = p.op || 0; D.rect(dx0 - 13, dy0 + 1, 26, 10, this.pc(p, op > 0 ? ((f >> 3) & 1 ? 'r' : 'q') : '2'));
      const sh = Math.round(13 * (1 - op)); D.rect(dx0 - 13, dy0 + 1, sh, 10, C('9')); D.rect(dx0 + 13 - sh, dy0 + 1, sh, 10, C('9'));
      for (let k = 0; k < sh; k += 3) { D.rect(dx0 - 13 + k, dy0 + 1, 1, 10, C('2')); D.rect(dx0 + 12 - k, dy0 + 1, 1, 10, C('2')); }
      if (op > 0.5) D.px(dx0 - 1, dy0 + 5, 'l');
    }
    // the stern: fins and the great props
    for (let k = 0; k < 16; k++) { D.rect(x + 96 + k * 0.5, y - 20 - k, 14 - k * 0.7, 1, C(k === 8 ? 'p' : 'r')); D.rect(x + 96 + k * 0.5, y + 20 + k, 14 - k * 0.7, 1, C(k === 8 ? 'p' : 'r')); }
    const p = (f >> 1) & 1; line(x + 114, y - 10 + p * 3, x + 114, y + 10 - p * 3, '8'); line(x + 116, y - 9 + p * 3, x + 116, y + 9 - p * 3, '6');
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
      // the bow ram-cannon: a sight line, then a stream of heavy shells down it
      const ram = this.part('ram');
      if (cyc === 10) { B.ramA = Math.atan2(P.y - ram.y, S.cam + P.x - ram.x); B.ramT = 60; Chip.sfx('charge'); }
      if (B.ramT > 0) { B.ramT--; if (B.ramT === 0) B.ramS = 24; }
      if (B.ramS > 0) { B.ramS--; if (B.ramS % 4 === 0) { const v = 2.6 * this.bulletV(); S.eb.push({ x: ram.x, y: ram.y, vx: Math.cos(B.ramA) * v, vy: Math.sin(B.ramA) * v, k: 'big', t: 0 }); Chip.sfx('flak'); } }
      if (cyc === 120) { this.spread(ram.x, ram.y, 5, 0.25, 'ebul', 1); }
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
  d_crown(B, sx, sy, f) {
    const C = this.bc(B), x = Math.round(sx), y = Math.round(sy);
    // the hull: 440 px of black iron, gold trim, rows of lit ports, armour belts, the crown-shaped bridge
    ell(x + 120, y, 236, 30, '0'); ell(x + 120, y, 234, 28, C('1')); ell(x + 122, y - 6, 226, 18, C('2')); ell(x + 124, y - 15, 200, 7, C('3')); ell(x + 128, y - 21, 150, 2, C('4'));
    for (let k = -100; k < 350; k += 14) { const hw = 28 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 120) / 234, 2))); for (let dy = -hw + 3; dy < hw - 2; dy += 2) D.px(x + k, y + dy, C('0')); }
    D.rect(x - 96, y + 8, 430, 2, C('m')); D.rect(x - 96, y + 10, 430, 1, C('n'));
    for (let k = 0; k < 40; k++) D.px(x - 80 + k * 10, y - 4, C(((f >> 4) + k) % 6 ? 'n' : 'l'));
    // the crown bridge on the spine
    for (let k = 0; k < 5; k++) { D.rect(x + 200 + k * 12, y - 40 + (k % 2) * 5, 6, 14 - (k % 2) * 5, '0'); D.rect(x + 201 + k * 12, y - 39 + (k % 2) * 5, 4, 13 - (k % 2) * 5, C('m')); }
    D.rect(x + 196, y - 28, 64, 6, '0'); D.rect(x + 197, y - 27, 62, 4, C('9'));
    // the stern props and fins (right end)
    for (const [id, dy] of [['propA', -26], ['propB', 36]]) {
      const p = this.part(id), px = x + 330, py = y + dy;
      line(px - 20, py - dy * 0.4, px, py, '0', 3);
      if (p.dead) { disc(px, py, 5, '1'); if ((f >> 2) & 1) D.px(px, py - 3, 'o'); continue; }
      ell(px, py, 10, 6, '0'); ell(px, py, 9, 5, this.pc(p, '9')); ell(px - 2, py - 2, 5, 2, this.pc(p, '8'));
      const b = (f >> 1) & 1; line(px + 12, py - 14 + b * 4, px + 12, py + 14 - b * 4, '6'); line(px + 13, py - 12 + b * 4, px + 13, py + 12 - b * 4, '8');
    }
    for (let k = 0; k < 20; k++) { D.rect(x + 340 + k * 0.5, y - 26 - k, 16 - k * 0.7, 1, C(k === 10 ? 'm' : 'r')); D.rect(x + 340 + k * 0.5, y + 26 + k, 16 - k * 0.7, 1, C(k === 10 ? 'm' : 'r')); }
    // the battery: gun blisters along the keel
    ['p1', 'p2', 'p3', 'p4'].forEach((id) => { const p = this.part(id), px = p.x - this.S.cam, py = p.y; if (p.dead) { disc(px, py, 4, '1'); return; } ell(px, py, 7, 5, '0'); ell(px, py, 6, 4, this.pc(p, '9')); line(px, py + 2, px - 4, py + 9, '0', 3); line(px, py + 2, px - 4, py + 8, this.pc(p, '8')); D.px(px + 2, py - 1, this.pc(p, 'p')); });
    // the bow ram-cannon (left end): a long iron prow with a muzzle that glows when it aims
    const ram = this.part('ram');
    for (let k = 0; k < 30; k++) D.rect(x - 110 - k, y - 10 + k * 0.3, 4, 20 - k * 0.6, C(k < 4 ? '9' : '8'));
    if (!ram.dead) { disc(x - 98, y + 4, 12, '0'); disc(x - 98, y + 4, 11, this.pc(ram, this.vuln(ram) ? 'd' : '2')); disc(x - 98, y + 4, 6, this.pc(ram, this.vuln(ram) ? (B.ramT > 0 ? ((f >> 1) & 1 ? 'l' : 'p') : 'o') : '9')); }
    if (B.ramT > 0 && (f >> 1) & 1) for (let r = 16; r < 260; r += 5) D.px(x - 98 + Math.cos(B.ramA) * r, y + 4 + Math.sin(B.ramA) * r, 'p');
    // the core: the reactor gondola hung under the crown, shuttered until the ram is gone
    const core = this.part('core'), cx = x + 230, cy = Math.round(y + 8 + 24 * (B.drop || 0));
    if (B.drop) for (const dx of [-14, 14]) { line(cx + dx, y + 18, cx + dx * 0.6, cy - 8, '0', 4); line(cx + dx, y + 18, cx + dx * 0.6, cy - 8, C('9'), 2); }
    if (!core.dead) {
      ell(cx, cy, 17, 14, '0'); ell(cx, cy, 16, 13, C('2')); D.rect(cx - 16, cy - 1, 33, 2, C('m'));
      if (this.vuln(core)) { disc(cx, cy, 11, this.pc(core, 'o')); disc(cx, cy, 8, this.pc(core, 'n')); disc(cx, cy, 4, this.pc(core, (f >> 2) & 1 ? 'l' : '7')); }
      else { disc(cx, cy, 11, C('1')); for (let k = -9; k <= 9; k += 3) D.rect(cx - 10, cy + k, 21, 1, C('9')); }
    } else { ell(cx, cy, 12, 8, '1'); if ((f >> 2) & 1) D.px(cx, cy - 2, 'o'); }
  },

  /* ---- shared ---- */
  tick() { const S = this.S; for (const q of (S.bossQ || [])) q.t--; const due = (S.bossQ || []).filter(q => q.t <= 0); S.bossQ = (S.bossQ || []).filter(q => q.t > 0); for (const q of due) q.fn(); },
  bc(B) { return c => B.flash ? (c === '0' || c === '1' ? c : '7') : c; },
  pc(p, c) { return p.flash ? '7' : c; },
  drawBoss() { const S = this.S, B = S.boss; if (B.st === 'die' && (B.t >> 2) & 1 && B.t > 120) return; this['d_' + B.k](B, B.sx, B.sy, S.frame); },
});
// queue a shot a few frames later (bursts); kept out of S because closures cannot be saved — the boss fight is never saved
function setTimeout0(g, t, fn) { const S = g.S; S.bossQ = S.bossQ || []; if (t <= 0) fn(); else S.bossQ.push({ t, fn }); }
})();
