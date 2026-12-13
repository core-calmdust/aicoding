/* RAPID RAFTERS — the two bosses (claude/bitbox-rapid-spec.md §7), attached to RapidGame.
   KING SNAPPER (river 3): a crocodile as long as four rafts in the pool under the gorge. It circles; it sinks and its
   bubbles stalk the raft, then it bursts up jaws first where they stopped (move off the ring of bubbles); missed, it is
   dazed with its snout out of the water — bonk the snout. From the bank it charges across: hop over its back and it
   rams the far bank, dazed.
   WHISKERJAW (river 5): the great catfish in the maelstrom. The water turns round and pulls in. Its whiskers sweep the
   water like the hands of a clock (hop them); it inhales (paddle out) and spits rings of bubbles. Barrels ride the
   whirl: bonk one while its mouth is open and the barrel flies into it — BOOM.
   The camera stops for the fight (S.boss.cam); the arena's water comes from L.hook. */
(function () {
'use strict';
const G = window.RapidGame; if (!G) return;
const { D } = BB, Rv = window.RapidRiver, V = window.RapidView;
const OY = 16, PH = 292, clamp = Rv.clamp;
const ell = (x, y, rx, ry, c) => V.ell(D.g, x, y, rx, ry, c), disc = (x, y, r, c) => V.disc(D.g, x, y, r, c);
function ring(cx, cy, r, c, sy) { const n = Math.max(10, Math.round(r * 6.3)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * (sy || 1), c); } }
function line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n || 1), y = y0 + (y1 - y0) * i / (n || 1); D.rect(x - ((w || 1) >> 1), y - ((w || 1) >> 1), w || 1, w || 1, c); } }
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, k = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };

Object.assign(G, {
  bossHp() { const S = this.S; return (S.gm === 'easy' ? 4 : 6) + (S.round - 1) * 2; },
  bossStart() {
    const S = this.S, def = this.def(), cam = S.cam, cy = cam + PH / 2 + 10;
    const B = S.boss = { k: def.boss, cam, cx: 120, cy, hp: this.bossHp(), t: 0, st: 'enter', x: 120, y: cam + PH + 40, ang: Math.PI, hurt: 0, waves: [], bar: [], bub: [], whisk: 0 };
    B.max = B.hp;
    Chip.stop(); Chip.play(def.boss === 'whisker' ? 'boss2' : 'boss'); Chip.sfx('roar'); S.shake = 20;
    this.hookWater();
    S.pops.push({ x: 120, y: cam + 200, t: 100, n: def.boss === 'whisker' ? 'WHISKERJAW!' : 'KING SNAPPER!', c: 'p' });
  },
  // the arena's water: a slow turn in the pool (Snapper), a whirlpool that pulls in (Whiskerjaw)
  hookWater() {
    const S = this.S, B = S.boss, L = this.L;
    if (!B) { L.hook = null; return; }
    L.hook = (x, y, t, out) => {
      const b = this.S.boss; if (!b) return false;
      const dx = x - b.cx, dy = y - b.cy, d = Math.hypot(dx, dy) || 1;
      if (b.k === 'snapper') { const m = 0.35; out.x = -dy / d * m; out.y = dx / d * m; out.f = 0.1; out.rap = 0; out.eddy = 0; return true; }
      const fast = b.hp <= b.max / 2 ? 1.3 : 1, pull = b.st === 'inhale' ? 0.75 : 0.22;
      const tw = 1.25 * fast * clamp(d / 50, 0.3, 1);
      out.x = -dy / d * tw - dx / d * pull; out.y = dx / d * tw - dy / d * pull; out.f = 0.6; out.rap = 1; out.eddy = 0;
      return true;
    };
  },
  bossRespawn() { const B = this.S.boss; if (B && B.k === 'whisker') { this.S.R.x = B.cx; this.S.R.y = B.cy - 100; } },
  bossStep() {
    const S = this.S, B = S.boss; B.t++;
    if (B.hurt > 0) B.hurt--;
    // flotsam: now and then a log drifts into the arena from upstream (a hit snaps a log for good, so the fight needs
    // a way to mend the raft — こあ2 2026-12-13)
    if (S.mode === 'play' && B.st !== 'dead' && B.t % 540 === 300 && S.R.logs < 6 && !S.en.some(e => e.k === 'log' && !e.dead)) S.en.push({ k: 'log', x: 70 + Math.random() * 100, y: S.cam + 24, t: 0, st: 'idle', vx: 0, vy: 0.5, ang: 0.4, va: 0.03, oi: -1 });
    if (B.k === 'snapper') this.snapStep(B); else this.whiskStep(B);
    // wave rings (the tail's slap, the catfish's spit) push the raft
    for (const w of B.waves) { w.r += w.v; w.t++; }
    B.waves = B.waves.filter(w => w.t < 70);
    if (B.st === 'dead' && B.t > 200 && S.mode === 'play') { this.L.hook = null; const keep = B; this.toClear(); S.boss = keep; S.boss.over = 1; }
  },
  bossHit(B, x, y) {
    const S = this.S; B.hp--; B.hurt = 24; S.shake = 12; Chip.sfx('boom'); this.starFx(x, y); this.spray(x, y, 14, '7');
    this.addScore(1000, x, y + 20, 'm');
    if (B.hp <= 0) { B.st = 'dead'; B.t = 0; Chip.stop(); Chip.sfx('roar'); this.addScore(B.k === 'snapper' ? 10000 : 20000, 120, B.cy + 60, 'm'); S.pops.push({ x: 120, y: B.cy + 40, t: 150, n: B.k === 'snapper' ? 'SNAPPED!' : 'BURP!', c: 'm' }); return true; }
    return false;
  },

  /* ---------------- KING SNAPPER ---------------- */
  snapStep(B) {
    const S = this.S, R = S.R, H = Math.min(1.3, this.hard());
    const head = () => [B.x + Math.sin(B.ang) * 34, B.y + Math.cos(B.ang) * 34];
    const goCircle = () => { B.st = 'circle'; B.t = 0; B.ph = Math.atan2(B.x - B.cx, B.y - B.cy); };
    switch (B.st) {
      case 'enter': B.y -= 1.2; B.ang = Math.PI; if (B.y < B.cy + 70) goCircle(); break;
      case 'circle': {
        B.ph += 0.016 * H; const tx = B.cx + Math.sin(B.ph) * 78, ty = B.cy + Math.cos(B.ph) * 96;
        B.ang = Math.atan2(tx - B.x, ty - B.y); B.x += (tx - B.x) * 0.2; B.y += (ty - B.y) * 0.2;
        if (B.t % 70 === 35) { B.waves.push({ x: B.x - Math.sin(B.ang) * 40, y: B.y - Math.cos(B.ang) * 40, r: 4, v: 1.4, t: 0, hitR: 0 }); Chip.sfx('splash'); }
        if (B.t > 110 + (B.hp % 2) * 30) { if (B.hp <= B.max - 2 && (B.n = (B.n || 0) + 1) % 2 === 0) { B.st = 'side'; B.t = 0; B.side = R.x < 120 ? 1 : -1; } else { B.st = 'dive'; B.t = 0; } }
        break;
      }
      case 'dive': if (B.t > 30) { B.st = 'stalk'; B.t = 0; B.bx = B.x; B.by = B.y; } break;
      case 'stalk': {
        const dx = R.x - B.bx, dy = R.y - B.by, d = Math.hypot(dx, dy) || 1, sp = 1.5 * H;
        B.bx += dx / d * Math.min(sp, d); B.by += dy / d * Math.min(sp, d);
        if (B.t > 110 || (B.t > 50 && d < 6)) { B.st = 'rise'; B.t = 0; Chip.sfx('eyes'); }
        break;
      }
      case 'rise': if (B.t > 34 / H) { B.st = 'snap'; B.t = 0; B.x = B.bx; B.y = B.by - 30; B.ang = 0; Chip.sfx('chomp'); S.shake = 10; this.spray(B.bx, B.by, 16, '7'); } break;
      case 'snap': {
        const [hx, hy] = head();
        if (B.t < 12 && R.z < 6 && Math.hypot(R.x - hx, R.y - hy) < 20) this.hit(R.x < hx ? -1 : 1, 'boss');
        if (B.t > 16) { B.st = 'dazed'; B.t = 0; }
        break;
      }
      case 'side': {   // swims to the bank, glares (red eyes), then charges straight across
        const tx = B.cx - B.side * 100, ty = clamp(R.y, B.cam + 60, B.cam + PH - 50);
        B.x += (tx - B.x) * 0.08; B.y += (ty - B.y) * 0.08; B.ang = B.side > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (B.t > 70) { B.st = 'charge'; B.t = 0; Chip.sfx('snap'); B.cyL = B.y; }
        break;
      }
      case 'charge': {
        B.x += B.side * 3.6 * H; B.ang = B.side > 0 ? Math.PI / 2 : -Math.PI / 2;
        // its back is low: a hop clears it
        const over = Math.abs(R.y - B.y) < 14 && Math.abs(R.x - B.x) < 40;
        if (over && R.z > 1 && !B.cleared) { B.cleared = 1; this.addScore(500, R.x, R.y + 20, 'x'); S.pops.push({ x: R.x, y: R.y + 32, t: 50, n: 'OVER!', c: 'x' }); }
        else if (over && R.z <= 1) { if (this.hit(R.x < B.x ? -1 : 1, 'boss')) { R.vy = R.y > B.y ? 2 : -0.5; } }
        if ((B.side > 0 && B.x > B.cx + 92) || (B.side < 0 && B.x < B.cx - 92)) { B.st = 'dazed'; B.t = -30; B.cleared = 0; S.shake = 14; Chip.sfx('thunk'); this.spray(B.x + B.side * 30, B.y, 14, '7'); }
        break;
      }
      case 'dazed': {
        const [hx, hy] = head();
        if (this.oarHits(hx, hy, 8) && !B.hurt) { if (!this.bossHit(B, hx, hy)) { B.st = 'retreat'; B.t = 0; } }
        else if (B.t > 80) { B.st = 'retreat'; B.t = 0; }
        break;
      }
      case 'retreat': if (B.t > 40) goCircle(); break;
      case 'dead': B.ang += 0.01; B.y += 0.2; break;
    }
    // its body is a wall while it is up (not while it sinks or stalks)
    if (['circle', 'enter', 'side', 'dazed'].includes(B.st) && R.z < 4) {
      for (let k = -1; k <= 2; k++) {
        const px = B.x + Math.sin(B.ang) * k * 14, py = B.y + Math.cos(B.ang) * k * 14, d = Math.hypot(R.x - px, R.y - py);
        if (d < 18) { const ux = (R.x - px) / (d || 1), uy = (R.y - py) / (d || 1); R.x = px + ux * 18; R.y = py + uy * 18; R.vx = ux * 1.6; R.vy = uy * 1.2; if (B.st === 'circle' || B.st === 'enter') this.hit(ux < 0 ? 1 : -1, 'boss'); break; }
      }
    }
    for (const w of B.waves) { const d = Math.hypot(R.x - w.x, R.y - w.y); if (Math.abs(d - w.r) < 4 && R.z < 2 && d > 1) { R.vx += (R.x - w.x) / d * 0.25; R.vy += (R.y - w.y) / d * 0.25; } }
  },
  snapDraw(B, sy, top) {
    const t = this.S.frame, Y = sy(B.y);
    if (!top) {
      for (const w of B.waves) ring(w.x, sy(w.y), w.r, w.t < 30 ? '7' : 'x', 0.8);
      if (B.st === 'stalk' || B.st === 'rise') {
        for (let k = 0; k < 6; k++) { const a = t * 0.2 + k, r = (k * 3 + t) % 8; if ((t + k * 5) % 10 < 7) ring(B.bx + Math.cos(a) * r, sy(B.by) + Math.sin(a) * r * 0.6, 1.5, '7'); }
        if (B.st === 'rise') { const k = B.t / 34; ring(B.bx, sy(B.by), 6 + k * 14, (B.t >> 2) & 1 ? 'q' : '7', 0.7); ring(B.bx, sy(B.by), 4 + k * 10, 'x', 0.7); }
        return;
      }
      if (B.st === 'dive') { D.g.globalAlpha = Math.max(0.15, 1 - B.t / 30); }
      if (B.st === 'retreat') { D.g.globalAlpha = Math.max(0.15, 1 - B.t / 40); }
      this.drawSnapper(B.x, Y, B.ang, B.st === 'snap' || B.st === 'charge' || (B.st === 'side' && B.t > 40), B.st === 'dead', B.hurt > 0 && (t & 2));
      D.g.globalAlpha = 1;
      if (B.st === 'dazed') { const hx = B.x + Math.sin(B.ang) * 34, hy = Y - Math.cos(B.ang) * 34; for (let k = 0; k < 4; k++) { const a = t / 7 + k * 1.57; D.px(hx + Math.cos(a) * 8, hy - 8 + Math.sin(a) * 3, k % 2 ? 'l' : '7'); } if (B.t > 0 && (t >> 4) % 2) D.text('BONK IT!', hx, hy - 22, 'm', { a: 'c' }); }
      if (B.st === 'side' && B.t > 30) { for (let x = 0; x < 240; x += 6) if (((x >> 3) + (t >> 2)) % 3 === 0) D.px(x, Y, 'q'); }
      return;
    }
    // the health bar
    this.bossBar(B, 'KING SNAPPER');
  },
  // a crocodile seen from above, about 84 px from snout to tail, heading ang (0 = up the screen, toward larger y)
  drawSnapper(x, Y, ang, open, belly, flash) {
    const s = Math.sin(ang), c = -Math.cos(ang), px = -c, py = s;   // forward (screen) and its right
    const body = flash ? '7' : belly ? 'E' : 'i', dark = belly ? 'F' : 'j', hi = belly ? 'D' : 'h', t = this.S.frame;
    const at = (f, r) => [x + s * f + px * r, Y + c * f + py * r];
    // tail (swishes), legs, body, head
    for (let f = -48; f < -20; f += 2) { const w = Math.max(1, (f + 50) / 5), sw = Math.sin(t / 8 + f / 6) * (f + 20) * -0.15, [cx, cy] = at(f, sw); ell(cx, cy, w + 1, w + 1, '1'); ell(cx, cy, w, w, body); if (!belly && f % 6 === 0) { const [bx, by] = at(f, sw); D.px(bx, by, dark); } }
    for (const [f, sd] of [[-14, 1], [-14, -1], [10, 1], [10, -1]]) { const k = Math.sin(t / 6 + f) * 3, [lx, ly] = at(f + k, sd * 15); ell(lx, ly, 3, 3, '1'); ell(lx, ly, 2, 2, body); }
    for (let f = -22; f <= 18; f += 2) { const w = 11 - Math.abs(f + 2) * 0.12, [cx, cy] = at(f, 0); ell(cx, cy, w + 1, w + 1, '1'); }
    for (let f = -22; f <= 18; f += 2) { const w = 11 - Math.abs(f + 2) * 0.12, [cx, cy] = at(f, 0); ell(cx, cy, w, w, body); }
    if (!belly) for (let f = -20; f <= 14; f += 5) for (const r of [-5, 0, 5]) { const [bx, by] = at(f, r); D.rect(bx - 1, by - 1, 2, 2, r ? dark : hi); }
    else for (let f = -18; f <= 14; f += 3) { const [bx, by] = at(f, 0); D.rect(bx - 5, by, 10, 1, 'D'); }
    // the head: two jaws, open shows the pink and the teeth
    const gap = open ? 7 : 0;
    for (const jd of [-1, 1]) for (let f = 18; f <= 38; f += 2) { const w = 7 - (f - 18) * 0.15, [cx, cy] = at(f, jd * (gap * (f - 18) / 20 + (open ? 2 : 0) + (open ? 0 : 0)) * 1); ell(cx, cy, w + 1, w * 0.8 + 1, '1'); ell(cx, cy, w, w * 0.8, body); }
    if (open) { for (let f = 22; f <= 36; f += 2) { const [cx, cy] = at(f, 0); ell(cx, cy, Math.max(1, gap * (f - 18) / 20), 2, 't'); } for (let f = 22; f <= 36; f += 4) for (const jd of [-1, 1]) { const [tx, ty] = at(f, jd * (gap * (f - 18) / 20 + 1)); D.px(tx, ty, '7'); } }
    for (const r of [-6, 6]) { const [ex, ey] = at(20, r); D.rect(ex - 2, ey - 2, 4, 4, '1'); D.rect(ex - 1, ey - 1, 3, 3, belly ? 'F' : open ? 'p' : 'm'); D.px(ex, ey, '0'); }
    const [nx, ny] = at(37, 0); D.px(nx - 2, ny, '1'); D.px(nx + 2, ny, '1');
  },
  bossBar(B, name) {
    const w = 120, x = 60, y = OY + 4;
    D.rect(x - 1, y - 1, w + 2, 6, '0'); D.rect(x, y, w, 4, '1'); D.rect(x, y, Math.round(w * Math.max(0, B.hp) / B.max), 4, B.hurt ? '7' : 'q'); D.rect(x, y, Math.round(w * Math.max(0, B.hp) / B.max), 1, 'p');
    D.text(name, 120, y + 7, 'p', { a: 'c' });
  },

  /* ---------------- WHISKERJAW ---------------- */
  whiskStep(B) {
    const S = this.S, R = S.R, H = Math.min(1.3, this.hard()), half = B.hp <= B.max / 2;
    B.mouth = Math.max(0, (B.mouth || 0) + (B.st === 'inhale' ? 0.08 : -0.08)); if (B.mouth > 1) B.mouth = 1;
    switch (B.st) {
      case 'enter': B.x = B.cx; B.y = B.cy; if (B.wa == null) B.wa = Math.atan2(R.x - B.cx, R.y - B.cy); B.whisk = 0; if (B.t > 100) { B.st = 'sweep'; B.t = 0; B.wa += Math.PI / 2; } break;
      case 'sweep': {
        B.whisk = Math.min(1, B.t / 60);
        if (B.t > 60) B.wa += 0.021 * H * (half ? 1.25 : 1);
        if (B.t > 300) { B.st = 'inhale'; B.t = 0; Chip.sfx('gulp'); S.pops.push({ x: 120, y: B.cy - 70, t: 80, n: 'PADDLE OUT!', c: 'm' }); }
        break;
      }
      case 'inhale': {   // turns to face the raft, mouth wide
        B.whisk = Math.max(0, B.whisk - 0.05);
        const want = Math.atan2(R.x - B.cx, R.y - B.cy); let da = ((want - B.wa) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; B.wa += clamp(da, -0.03, 0.03);
        if (B.t > 170) { B.st = 'spit'; B.t = 0; }
        break;
      }
      case 'spit': if (B.t === 20 || (half && B.t === 60)) { const gap = Math.atan2(R.x - B.cx, R.y - B.cy) + (B.t === 20 ? 1.6 : -1.6); B.bub.push({ r: 22, gap, t: 0 }); Chip.sfx('gulp'); } if (B.t > 110) { B.st = 'sweep'; B.t = 0; } break;
      case 'dead': B.whisk = Math.max(0, B.whisk - 0.02); break;
    }
    // barrels ride the whirl; up to two at a time
    if (B.st !== 'dead' && B.st !== 'enter' && B.bar.length < 2 && B.t % 140 === 70) { const a = Math.random() * 6.28; B.bar.push({ x: B.cx + Math.sin(a) * 90, y: B.cy + Math.cos(a) * 90, st: 'ride', t: 0 }); }
    for (const b of B.bar) {
      b.t++;
      if (b.st === 'ride') {
        const f = Rv.flow(this.L, b.x, b.y, S.frame); b.x += f.x * 0.9; b.y += f.y * 0.9;
        const d = Math.hypot(b.x - B.cx, b.y - B.cy); if (d < 46) { b.x = B.cx + (b.x - B.cx) / d * 46; b.y = B.cy + (b.y - B.cy) / d * 46; }
        if (this.oarHits(b.x, b.y, 6)) { b.st = 'fly'; b.t = 0; const [mx, my] = this.mouthAt(B), dx = mx - b.x, dy = my - b.y, m = Math.hypot(dx, dy) || 1; b.vx = dx / m * 4.2; b.vy = dy / m * 4.2; Chip.sfx('bat'); this.starFx(b.x, b.y); S.R.hit = 1; }
        if (R.z < 4 && this.raftTouch(b.x, b.y, 5, 5)) { const s = b.x > R.x ? 1 : -1; b.x += s * 3; }
      } else if (b.st === 'fly') {
        b.x += b.vx; b.y += b.vy; b.z = Math.sin(Math.min(1, b.t / 18) * Math.PI) * 14;
        const [mx, my] = this.mouthAt(B);
        if (Math.hypot(b.x - mx, b.y - my) < 14 || Math.hypot(b.x - B.cx, b.y - B.cy) < 20) {
          if (B.mouth > 0.5 && B.st !== 'dead') { b.dead = 1; this.bossHit(B, mx, my); for (let i = 0; i < 10; i++) this.S.fx.push({ k: 'chip', x: B.cx, y: B.cy, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, z: 4, vz: 2, t: 34 }); }
          else { b.st = 'bounce'; b.t = 0; b.vx = -b.vx * 0.5; b.vy = -b.vy * 0.5; Chip.sfx('thunk'); }
        }
      } else if (b.st === 'bounce') { b.x += b.vx; b.y += b.vy; b.vx *= 0.95; b.vy *= 0.95; if (b.t > 30) b.st = 'ride'; }
    }
    B.bar = B.bar.filter(b => !b.dead);
    // whiskers: two (four when angry) lines from the head out across the water; hop them
    if (B.whisk >= 1 && R.z < 2.5 && B.st !== 'dead') {
      for (const w of this.whiskers(B)) if (segDist(R.x, R.y, w[0], w[1], w[2], w[3]) < Rv.halfW(R.logs) * 0.6 + 4) { this.hit(Math.random() < 0.5 ? -1 : 1, 'whisker'); break; }
    }
    // bubble rings: big floating bubbles, a gap to slip through (not hoppable)
    for (const r of B.bub) {
      r.r += 1.1; r.t++;
      const d = Math.hypot(R.x - B.cx, R.y - B.cy);
      if (Math.abs(d - r.r) < 7) { const a = Math.atan2(R.x - B.cx, R.y - B.cy); let da = Math.abs(((a - r.gap) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (da > 0.55) this.hit(Math.random() < 0.5 ? -1 : 1, 'bubble'); }
    }
    B.bub = B.bub.filter(r => r.r < 170);
    // touching the head (or the open mouth) hurts and throws the raft out
    const d = Math.hypot(R.x - B.cx, R.y - B.cy);
    if (d < 26 && B.st !== 'dead') { const ux = (R.x - B.cx) / (d || 1), uy = (R.y - B.cy) / (d || 1); R.x = B.cx + ux * 27; R.y = B.cy + uy * 27; R.vx = ux * 2; R.vy = uy * 2; this.hit(ux < 0 ? 1 : -1, 'boss'); }
  },
  // the barbels: a long pair from the corners of the mouth (one hop clears both), a shorter chin pair when angry
  whiskers(B) {
    const out = [], len = 108 * B.whisk, a0 = B.wa;
    const pairs = [[0.13, len, 18]]; if (B.hp <= B.max / 2) pairs.push([0.5, len * 0.7, 14]);
    for (const [sp, l, o] of pairs) for (const sd of [-1, 1]) {
      const a = a0 + sd * sp, ox = B.cx + Math.sin(a0 + sd * 0.6) * o, oy = B.cy + Math.cos(a0 + sd * 0.6) * o;
      out.push([ox, oy, B.cx + Math.sin(a) * l, B.cy + Math.cos(a) * l]);
    }
    return out;
  },
  mouthAt(B) { return [B.cx + Math.sin(B.wa) * 14, B.cy + Math.cos(B.wa) * 14]; },
  whiskDraw(B, sy, top) {
    const t = this.S.frame, Y = sy(B.cy), g = D.g;
    if (!top) {
      // the funnel of the whirlpool: a dark eye, foam arms winding in
      V.ddisc(g, B.cx, Y, 62, '1', 1); V.ddisc(g, B.cx, Y, 44, '1', 2);
      const rot = t * 0.035 * (B.hp <= B.max / 2 ? 1.3 : 1);
      for (let arm = 0; arm < 6; arm++) for (let r = 160; r > 34; r -= 1.5) {
        const a = arm * 1.047 + rot + (160 - r) * 0.03, x = B.cx + Math.sin(a) * r, yy = Y - Math.cos(a) * r * 0.9;
        if (((r | 0) + arm * 7 + (t >> 1)) % 13 < 2) continue;
        const c = r > 125 ? '9' : r > 80 ? '8' : '7'; D.rect(x, yy, 2, 1, c); if (r < 110) D.px(x, yy + 1, r > 70 ? '9' : '8');
      }
      for (const r of B.bub) for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; let da = Math.abs(((a - r.gap) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (da < 0.55) continue; const bx = B.cx + Math.sin(a) * r.r, by = Y - Math.cos(a) * r.r; ell(bx, by, 4, 4, '1'); ell(bx, by, 3, 3, 'x'); D.px(bx - 1, by - 1, '7'); }
      if (B.st === 'enter') g.globalAlpha = 0.25 + Math.min(1, B.t / 100) * 0.75;
      this.drawCatfish(B.cx, Y, B.wa, B.mouth || 0, B.st === 'dead', B.hurt > 0 && (t & 2), t);
      g.globalAlpha = 1;
      // whiskers
      if (B.whisk > 0) for (const w of this.whiskers(B)) {
        const n = Math.hypot(w[2] - w[0], w[3] - w[1]) | 0, solid = B.whisk >= 1;
        for (let k = 0; k <= n; k++) { const x = w[0] + (w[2] - w[0]) * k / n, yy = sy(w[1] + (w[3] - w[1]) * k / n) + Math.sin(k / 6 + t / 4) * 1.5; if (!solid && (k + (t >> 1)) % 4 > 1) continue; D.rect(x - 1, yy - 1, 3, 3, '1'); D.px(x, yy, k > n - 6 ? 'G' : 'E'); }
      }
      // barrels
      for (const b of B.bar) { const by = sy(b.y) - (b.z || 0); D.spr('barrel', b.x - 5, by - 5); if (b.st === 'ride' && B.mouth > 0.5 && (t >> 3) & 1) D.text('!', b.x, by - 16, 'm', { a: 'c' }); }
      return;
    }
    this.bossBar(B, 'WHISKERJAW');
    if (B.st === 'inhale' && B.mouth > 0.5 && (t >> 4) & 1) D.text('HIT THE BARREL IN!', 120, OY + 24, 'x', { a: 'c' });
  },
  // the great catfish from above, its head on the eye of the whirl, facing ang (the way the barbels point), the long
  // body trailing round behind it; belly up when beaten
  drawCatfish(x, Y, ang, m, dead, flash, t) {
    const s = Math.sin(ang), c = -Math.cos(ang), px = -c, py = s;
    const at = (f, r) => [x + s * f + px * r, Y + c * f + py * r];
    const bod = flash ? '7' : dead ? 'E' : '3', dk = dead ? 'F' : '2', hi = dead ? 'D' : '4', rim = '1';
    // the body: bends with the turn of the water
    const seg = []; for (let f = -8; f >= -92; f -= 4) { const k = -f / 92, bend = Math.sin(t / 14 - k * 3) * 6 * k - k * k * 26; seg.push([f, bend, Math.max(3, 19 - k * 15)]); }
    for (const [f, bd, w] of seg) { const [cx, cy] = at(f, bd); ell(cx, cy, w + 1, w + 1, rim); }
    for (const [f, bd, w] of seg) { const [cx, cy] = at(f, bd); ell(cx, cy, w, w, dk); }
    for (const [f, bd, w] of seg) if (w > 6) { const [cx, cy] = at(f, bd); ell(cx, cy, w - 4, w - 4, bod); if (!dead && (f / 4) % 3 === 0) D.rect(cx - 1, cy - 1, 3, 2, dk); }
    // tail fin and the side fins
    { const [f, bd] = seg[seg.length - 1], [tx, ty] = at(f - 6, bd); for (const sd of [-1, 1]) { const [ex, ey] = at(f - 16, bd + sd * 10); for (let i = 0; i <= 8; i++) ell(tx + (ex - tx) * i / 8, ty + (ey - ty) * i / 8, 3 - i * 0.25, 3 - i * 0.25, dk); } }
    for (const sd of [-1, 1]) { const fl = Math.sin(t / 6) * 3; for (let i = 0; i < 6; i++) { const [fx, fy] = at(-14 - i * 2 + fl, sd * (24 + i * 2)); ell(fx, fy, 3, 3, dk); } }
    // the broad flat head
    const [hx, hy] = at(2, 0); ell(hx, hy, 28, 28, rim); ell(hx, hy, 27, 27, bod);
    { const [gx, gy] = at(-2, -6); ell(gx, gy, 14, 12, hi); }
    if (!dead) for (const [f, r] of [[-10, -12], [-6, 14], [4, -18], [-14, 4], [8, 16]]) { const [sx, sy] = at(f, r); D.rect(sx - 1, sy, 3, 2, dk); }
    // the mouth across the front of the head
    const [mx, my] = at(16, 0);
    for (let r = -17; r <= 17; r++) { const [ax, ay] = at(16 + 3 * (1 - (r / 17) ** 2), r); D.rect(ax, ay, 1, 1, rim); }
    if (m > 0.15) { const o = m * 12; for (let r = -14; r <= 14; r++) { const d = o * Math.sqrt(1 - (r / 15) ** 2); for (let k = 0; k <= d; k++) { const [ax, ay] = at(16 - k + d * 0.4, r); D.px(ax, ay, k > d - 2 ? 'r' : k < 2 ? '1' : '0'); } } }
    // little yellow eyes, wide apart
    for (const sd of [-1, 1]) { const [ex, ey] = at(10, sd * 20); D.rect(ex - 2, ey - 2, 5, 5, '1'); D.rect(ex - 1, ey - 1, 3, 3, dead ? '9' : 'm'); D.px(ex, ey, dead ? '1' : '0'); if (dead) { D.px(ex - 1, ey - 1, '1'); D.px(ex + 1, ey + 1, '1'); } }
  },
  bossDraw(top) {
    const S = this.S, B = S.boss; if (!B) return;
    const sy = y => OY + PH - (y - Math.floor(S.cam));
    if (B.k === 'snapper') this.snapDraw(B, sy, top); else this.whiskDraw(B, sy, top);
  },
});
})();
