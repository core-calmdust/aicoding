/* HOOK & LADDER — the things the later buildings add, one every few stages (claude/bitbox-hook-spec.md §6, koa2 2026-12-12:
   "more stages, a new gimmick every few"). Each one is written in stages.js and built by game.js loadStage:
     c        a cat at the window: no one has to fetch it, but bring it down for a bonus (it runs off if its room catches)
     l        someone behind iron bars: hook the bucket on at the sill to pry them off, then they can climb in
     C<c>     a window washer's gondola working up and down two floors: the bucket cannot pass it; stop alongside it to
              take the washer off
     L<c>-<n> a glass elevator riding n floors outside the tower (no one in it): only in the way
     S<c>     a sprinkler valve: hook on beside it and the floors around it are soaked for a while
     E<a>-<b> a live wire across the wall under windows a..b: it sparks in a cycle (it flickers before), and burns the bucket
              when it is live;  K<c>  the breaker box: hook on beside it and every wire in the building goes dead
     M<c>     black smoke pouring up from a burning window (three floors above it): too hot to pass until that fire is out
   Attached to HookGame. */
(function () {
'use strict';
const { D, rng } = BB;
const G = window.HookGame, SC = window.HookScenery;
const { BARS_HP, GOND_H, WIRE_T, ell, disc, line, clamp, hsh, SW, PT, PB, STREET, FH, FAC, WX, WW, WY0, WH } = G._h;
const WIRE_WARN = 150, WIRE_LIVE = 200;                 // the wire's cycle: dead, flickering from WIRE_WARN, live from WIRE_LIVE
const SPRK_T = 150;                                      // frames the sprinklers run
const NEAR = (o, x, y) => Math.abs(o.x - x) < 20 && Math.abs(o.y - (y + 10)) < 18;   // the same reach as a standpipe

Object.assign(G, {
  /* ---------------- step ---------------- */
  stepGimmicks() {
    if (!this.S.gonds) return;
    const S = this.S, P = S.P, bx = P.x + P.sx, still = Math.abs(P.vx) < 1.6;
    const b = this.bucketBox();
    // the cats and the bars, at their windows
    for (const w of S.win) {
      const base = this.winBase(w), cx = WX(w.c) + 11, atSill = Math.abs(bx - cx) < 13 && Math.abs(P.y - (base + WY0 - 4)) < 10;
      if (w.cat && w.cat.st === 'wait') {
        const k = w.cat; k.t++;
        if (w.fire > 0.3) { k.st = 'fled'; this.pop('MEOW?!', cx, base + 40, 'n', 40); }
        else if (atSill && still && !S.board) {
          k.st = 'gone'; S.cats++; S.catRide = Math.min(2, (S.catRide || 0) + 1);
          this.addScore(2000, cx, base + 34, 'm'); this.pop('MEOW!', cx, base + 46, 'n', 50); Chip.sfx('meow');
        }
      }
      if (w.bars && w.bars.hp > 0 && w.vic && w.vic.st === 'wait' && atSill) {
        if (P.hook) {
          w.bars.hp--; w.bars.pry = 6;
          if (w.bars.hp % 7 === 0) { Chip.sfx('creak'); for (let i = 0; i < 3; i++) S.fx.push({ k: 'spark', x: cx - 8 + rng(S) * 16, y: base + WY0 + 2 + rng(S) * 14, vx: (rng(S) - 0.5) * 1.6, vy: rng(S) * 1.2, t: 0, l: 14 }); }
          if (w.bars.hp <= 0) {
            this.addScore(200, cx, base + 30, 'x'); this.pop('BARS OFF!', cx, base + 44, 'C', 50); Chip.sfx('barsoff');
            (S.junk = S.junk || []).push({ x: WX(w.c), y: base + WY0 + WH, vy: 0.6, vx: (rng(S) - 0.5) * 0.8, r: 0 });
          }
        } else if (still && !(S.barNag > 0)) { S.barNag = 120; this.pop('HOOK THE BARS!', cx, base + 46, 'l', 70); Chip.sfx('clink'); }
      }
    }
    if (S.barNag > 0) S.barNag--;
    for (let i = (S.junk || []).length - 1; i >= 0; i--) { const j = S.junk[i]; j.vy -= 0.12; j.y += j.vy; j.x += j.vx; j.r += 0.08; if (j.y < S.cam - 40) S.junk.splice(i, 1); }
    // the gondolas and the glass elevators
    for (const g of S.gonds) {
      const side = Math.abs(bx + 12 - g.x0) < 7 ? -1 : Math.abs(bx - 12 - g.x1) < 7 ? 1 : 0, dy = (P.y + 10) - (g.y + GOND_H / 2);
      // the washer's crew stops the motor while the bucket is alongside, so he can step across
      const hold = g.vic && g.vic.st === 'wait' && side && Math.abs(dy) < 26;
      if (g.vic && g.vic.st === 'wait') {
        g.vic.t++;
        if (side && Math.abs(dy) < 10 && still && !S.board) {
          g.vic.st = 'gone'; S.board = { t: 0, tint: g.vic.tint, x: side < 0 ? g.x0 + 6 : g.x1 - 6, y: g.y + 2 };
          S.saved++; this.addScore(500, (g.x0 + g.x1) / 2, g.y + 30, 'm'); this.pop('SAVED!', (g.x0 + g.x1) / 2, g.y + 40, 'C', 50); Chip.sfx('board');
        }
      }
      if (hold) { g.wait = 0; continue; }
      if (g.wait > 0) { if (--g.wait === 0) g.dir = -g.dir; continue; }
      const ny = g.y + g.dir * g.v;
      // never into the bucket: it stops, then turns back
      if (b.x1 > g.x0 && b.x0 < g.x1 && b.y1 > ny && b.y0 < ny + GOND_H) { g.wait = 40; continue; }
      g.y = ny;
      if (g.y >= g.hi) { g.y = g.hi; g.wait = g.lift ? 50 : 30; } else if (g.y <= g.lo) { g.y = g.lo; g.wait = g.lift ? 50 : 30; }
    }
    // the sprinkler valves and the breaker
    if (P.hook) {
      for (const s of S.sprk) if (!s.used && NEAR(s, bx, P.y)) {
        s.used = 1; s.t = 0; this.addScore(300, s.x, s.y + 24, 'x'); this.pop('SPRINKLERS ON!', 120, s.y + 40, 'x', 70); Chip.sfx('valve');
      }
      for (const k of S.brk) if (S.power && NEAR(k, bx, P.y)) {
        S.power = 0; this.addScore(500, k.x, k.y + 24, 'm'); this.pop('POWER OFF', 120, k.y + 40, 'm', 70); Chip.sfx('power'); S.flash = 3;
      }
    }
    for (const s of S.sprk) {
      if (!s.used || s.t >= SPRK_T) continue;
      s.t++;
      for (const w of S.win) {
        if (w.f < s.f - 1 || w.f > s.f + 2) continue;
        if (w.fire > 0) this.douse(w, 0.012);
        if (w.bd && w.bd.st !== 'gone' && s.t % 4 === 0) this.coolBd(w);
        if (w.gas && w.gas.st === 'arm') { w.gas.st = 'ok'; w.gas.t = 0; w.gas.cool = 0; }
        if (w.vic && w.vic.st === 'wait') w.vic.p = Math.max(0, w.vic.p - 0.002);
        if (s.t === SPRK_T) w.wet = Math.max(w.wet, 900);
      }
      // the bucket in the spray cools too
      if (P.y + 10 > STREET + (s.f - 1) * FH && P.y + 10 < STREET + (s.f + 3) * FH) P.heat = Math.max(0, P.heat - 0.3);
    }
    // the live wires
    if (S.power) for (const w of S.wires) {
      const ph = this.wirePh(w);
      if (ph >= WIRE_LIVE && P.inv <= 0 && b.x1 > w.x0 && b.x0 < w.x1 && b.y1 > w.y - 3 && b.y0 < w.y + 3) {
        P.heat += 28; P.inv = 50; P.vx += (bx < (w.x0 + w.x1) / 2 ? -1 : 1) * 1.2; S.flash = 6; S.shake = 8; Chip.sfx('zap');
        for (let i = 0; i < 8; i++) S.fx.push({ k: 'spark', x: bx - 10 + rng(S) * 20, y: w.y, vx: (rng(S) - 0.5) * 3, vy: rng(S) * 2, t: 0, l: 18 });
        this.pop('ZAP!', bx, P.y + 40, 'x', 40);
      }
      if (ph === WIRE_LIVE && this.onScreen(w.y, 0)) Chip.sfx('arc');
    }
    // the black smoke: as thick as the fire under it is alive
    for (const m of S.smoke) {
      const src = this.winAt(m.f, m.c), want = src && src.fire > 0.2 ? 1 : 0;
      m.k += (want - m.k) * (want ? 0.02 : 0.012); if (m.k < 0.01) m.k = 0;
      if (m.k < 0.3 || P.inv > 0) continue;
      const r = this.smokeBox(m);
      if (b.x1 > r.x0 && b.x0 < r.x1 && b.y1 > r.y0 && b.y0 < r.y1) {
        P.heat = Math.min(100, P.heat + 0.5 * m.k); if (S.frame % 14 === 0) Chip.sfx('sizzle');
        if (!(S.smokeNag > 0)) { S.smokeNag = 150; this.pop('PUT OUT THE FIRE BELOW!', 120, P.y + 46, 'p', 80); }
      }
    }
    if (S.smokeNag > 0) S.smokeNag--;
  },
  wirePh(w) { return (this.S.frame + w.ph) % WIRE_T; },
  smokeBox(m) { const base = STREET + m.f * FH, x = WX(m.c); return { x0: x - 6, x1: x + WW + 6, y0: base + WY0 + WH, y1: base + FH * 4 }; },

  /* ---------------- draw ---------------- */
  // over a window: the cat, the bars
  drawWinExtra(w, f) {
    const x = WX(w.c), y = Math.round(this.sy(this.winBase(w) + WY0 + WH)), h = WH;
    if (y > PB || y + h < PT) return;
    if (w.cat && w.cat.st === 'wait' && w.fire <= 0.3) {
      // a lamp-lit room, the cat on the sill looking out, its tail swinging; now and then a MEW
      D.rect(x, y, WW, h, 'm'); D.rect(x, y, WW, 3, 'n'); SC.dfill(x, y + 3, WW, h - 3, 'l', 4);
      this.catSpr(x + 7, y + h - 9, w.cat.t, w.c + w.f);
      if ((w.cat.t >> 5) % 5 === 0) D.text('MEW', x + 11, y - 10, 'n', { a: 'c' });
    }
    if (w.bars) {
      const hp = w.bars.hp, k = 1 - hp / BARS_HP;
      if (hp > 0) {
        // the grille: four bars set in two rails, bowing out as the hook prises them; the rivets pop
        const jig = w.bars.pry > 0 ? ((f >> 1) & 1) : 0; if (w.bars.pry > 0) w.bars.pry--;
        for (let i = 0; i < 4; i++) {
          const bxx = x + 2 + i * 6, bow = Math.round(k * 3 * (i < 2 ? -1 : 1));
          for (let yy = 0; yy < h; yy++) { const s = Math.sin(yy / h * Math.PI), xx = bxx + Math.round(bow * s) + (yy > 3 && yy < h - 3 ? jig : 0); D.rect(xx, y + yy, 2, 1, '9'); D.px(xx, y + yy, '8'); }
        }
        for (const ry of [y + 2, y + h - 4]) { D.rect(x - 1, ry, WW + 2, 2, '9'); D.rect(x - 1, ry, WW + 2, 1, '8'); D.px(x, ry, '7'); D.px(x + WW - 1, ry, k > 0.6 ? '9' : '7'); }
        if (k > 0) { D.rect(x, y + h + 2, WW, 1, '0'); D.rect(x, y + h + 2, Math.round(WW * k), 1, 'C'); }
      }
    }
  },
  // a little cat sitting, seen from behind the glass: ears, eyes that blink, the tail swinging
  catSpr(x, y, t, seed) {
    const col = ['n', '9', '7', 'f'][seed % 4], dk = col === '7' ? '8' : col === 'n' ? 'o' : '1';
    D.rect(x + 1, y + 3, 6, 6, col); D.rect(x, y + 6, 8, 3, col);           // the body
    D.rect(x + 1, y, 5, 4, col); D.px(x + 1, y - 1, col); D.px(x + 5, y - 1, col);   // the head, the ears
    D.px(x + 1, y + 8, dk); D.px(x + 6, y + 8, dk);
    const blink = (t % 150) < 6; if (!blink) { D.px(x + 2, y + 1, 'y'); D.px(x + 4, y + 1, 'y'); } else { D.px(x + 2, y + 2, dk); D.px(x + 4, y + 2, dk); }
    const sw = Math.round(Math.sin(t / 14) * 2); D.px(x + 8, y + 7, col); D.px(x + 9, y + 6 + (sw > 0 ? 0 : 1), col); D.px(x + 9 + (sw > 0 ? 1 : 0), y + 5 + (sw < 0 ? 1 : 0), col);
  },
  // on the wall: the wires, the valves, the breaker, the gondolas and elevators, the smoke; then the bars falling away
  drawGimmicks(f) {
    const S = this.S; if (!S.gonds) return;
    for (const w of S.wires) this.drawWire(w, f);
    for (const s of S.sprk) this.drawSprk(s, f);
    for (const k of S.brk) this.drawBreaker(k, f);
    for (const g of S.gonds) this.drawGond(g, f);
    for (const j of S.junk || []) {
      const x = Math.round(j.x), y = Math.round(this.sy(j.y)), c = Math.cos(j.r), s = Math.sin(j.r);
      for (let i = 0; i < 4; i++) { const ox = 3 + i * 6; line(x + ox * c, y + ox * s, x + ox * c - 18 * s, y + ox * s + 18 * c, '9'); }
    }
  },
  drawSmoke(f) {
    for (const m of this.S.smoke || []) {
      if (m.k < 0.02) continue;
      const r = this.smokeBox(m), cx = (r.x0 + r.x1) / 2, top = Math.round(this.sy(r.y1 + 16)), bot = Math.round(this.sy(r.y0));
      if (bot < PT || top > PB) continue;
      // a dark pall over the column, then billows rolling up through it (lit red from below near the fire)
      SC.dfill(r.x0 - 2, Math.max(PT, top), r.x1 - r.x0 + 4, Math.min(PB, bot) - Math.max(PT, top), '0', 11 * m.k);
      for (let i = 0; i < 14; i++) {
        const q = ((f * 0.5 + i * 8) % 112) / 112, wy = r.y0 + q * (r.y1 - r.y0 + 16), y = this.sy(wy);
        if (y < PT - 20 || y > PB + 20) continue;
        const x = cx + Math.sin(f / 30 + i * 1.7) * (3 + q * 7), rad = 7 + q * 8, fade = 1 - m.k * (1 - q * 0.5);
        SC.puff(x, y, rad, q < 0.15 ? 'r' : i % 3 ? '1' : '2', fade);
        SC.puff(x - rad * 0.3, y - rad * 0.4, rad * 0.5, '3', Math.min(1, fade + 0.4));
      }
    }
  },
  drawWire(w, f) {
    const y0 = Math.round(this.sy(w.y)); if (y0 < PT - 10 || y0 > PB + 10) return;
    const S = this.S, ph = S.power ? this.wirePh(w) : 0, live = S.power && ph >= WIRE_LIVE, warn = S.power && ph >= WIRE_WARN && !live;
    const n = w.x1 - w.x0, sag = (i) => Math.round(Math.sin(i / n * Math.PI) * 4);
    // the cable sagging from two insulators on brackets
    for (const x of [w.x0, w.x1]) { D.rect(x - 1, y0 - 3, 3, 4, '8'); D.rect(x - 2, y0 - 4, 5, 1, '7'); D.rect(x, y0 + 1, 1, 3, '9'); }
    for (let i = 0; i <= n; i++) D.px(w.x0 + i, y0 + sag(i), live ? ((i + f) % 5 ? 'y' : '7') : warn && ((i + (f >> 1)) % 9) === 0 ? 'x' : '1');
    if (warn && (f >> 2) & 1) { const i = (ph * 3) % n; D.rect(w.x0 + i - 1, y0 + sag(i) - 1, 3, 3, 'x'); D.px(w.x0 + i, y0 + sag(i) - 2, '7'); }
    if (live) {
      // the arcs: jagged white-blue lightning above and below the cable, a glow along it
      SC.dfill(w.x0, y0 - 3, n, 8, 'x', 3);
      for (let k = 0; k < 4; k++) {
        let px = w.x0 + ((f * 7 + k * 31) % n), py = y0 + sag(px - w.x0);
        for (let s = 0; s < 4; s++) { const nx = px + Math.round(hsh(f + s, k) * 8 - 4), ny = py + (k & 1 ? -1 : 1) * (2 + Math.round(hsh(k, f + s) * 3)); line(px, py, nx, ny, s < 2 ? '7' : 'y'); px = nx; py = ny; }
      }
    } else if (!S.power) { if ((f >> 5) % 6 === 0) D.px(w.x0 + 4, y0 - 5, '9'); }
  },
  drawSprk(s, f) {
    const x = Math.round(s.x), y = Math.round(this.sy(s.y)); if (y < PT - 20 || y > PB + 20) return;
    // the riser and its wheel valve, the gauge; red until opened
    D.rect(x - 1, y - 2, 3, 16, 'o'); D.rect(x - 4, y + 4, 9, 2, '9');
    const a = s.used ? s.t / 6 : 0; ell(x, y - 3, 5, 5, s.used ? '8' : 'p'); ell(x, y - 3, 3, 3, '1');
    for (let i = 0; i < 4; i++) { const q = a + i * Math.PI / 2; D.px(Math.round(x + Math.cos(q) * 4), Math.round(y - 3 + Math.sin(q) * 4), '7'); }
    D.rect(x - 1, y - 4, 3, 3, '9');
    if (!s.used) { if ((f >> 4) & 1) D.text('SPR', x, y + 16, 'p', { a: 'c', sh: false }); return; }
    if (s.t >= SPRK_T) return;
    // the sprinklers running: rain in the rooms of the floors around it, drips on the wall
    for (let fl = s.f - 1; fl <= s.f + 2; fl++) for (let c = 0; c < 5; c++) {
      const w = this.winAt(fl, c); if (!w || w.k === 'x') continue;
      const wx = WX(c), wy = Math.round(this.sy(this.winBase(w) + WY0 + WH));
      if (wy > PB || wy + WH < PT) continue;
      for (let i = 0; i < 5; i++) { const dy = (f * 3 + i * 7 + c * 5) % WH; D.rect(wx + 2 + i * 4, wy + dy, 1, 2, 'x'); }
      D.rect(wx + 4, wy + 1, 2, 1, '8'); D.rect(wx + WW - 6, wy + 1, 2, 1, '8');
    }
  },
  drawBreaker(k, f) {
    const x = Math.round(k.x), y = Math.round(this.sy(k.y)), on = this.S.power; if (y < PT - 20 || y > PB + 20) return;
    // a grey box with a yellow-black band, the lever and the lamp
    D.rect(x - 5, y - 8, 11, 16, '9'); D.frame(x - 5, y - 8, 11, 16, '1'); D.rect(x - 4, y - 7, 9, 1, '8');
    for (let i = 0; i < 9; i++) D.px(x - 4 + i, y - 5, i & 1 ? 'm' : '1');
    D.rect(x - 1, on ? y - 3 : y + 1, 3, 5, '7'); D.px(x, on ? y - 3 : y + 5, 'p');
    D.px(x + 3, y + 5, on ? ((f >> 3) & 1 ? 'p' : 'o') : '2');
    D.rect(x - 4, y + 9, 1, 4, '1'); D.rect(x + 4, y + 9, 1, 4, '1');
    if (on && (f >> 4) & 1) D.text('PWR', x, y + 14, 'm', { a: 'c', sh: false });
  },
  drawGond(g, f) {
    const S = this.S, x0 = Math.round(g.x0), w = Math.round(g.x1 - g.x0), y = Math.round(this.sy(g.y + GOND_H));
    if (g.lift) {
      // the elevator's rails up the whole run, then the glass car
      const ytop = Math.max(PT, Math.round(this.sy(g.hi + GOND_H + 6))), ybot = Math.min(PB, Math.round(this.sy(g.lo - 4)));
      if (ybot > PT && ytop < PB) { D.rect(x0 + 2, ytop, 2, ybot - ytop, '9'); D.rect(x0 + w - 4, ytop, 2, ybot - ytop, '9'); for (let yy = ytop - (ytop % 8); yy < ybot; yy += 8) { D.px(x0 + 2, yy, '8'); D.px(x0 + w - 4, yy, '8'); } }
      if (y > PB || y + GOND_H < PT) return;
      D.rect(x0, y, w, GOND_H, '8'); D.rect(x0 + 1, y + 1, w - 2, GOND_H - 2, 'w'); SC.dfill(x0 + 1, y + 1, w - 2, GOND_H - 2, 'x', 3);
      line(x0 + 4, y + GOND_H - 3, x0 + 10, y + 2, '7'); D.rect(x0, y + GOND_H - 2, w, 2, '9'); D.rect(x0 + w / 2 - 1, y - 2, 3, 2, '8');
      if ((f >> 4) & 1) D.px(x0 + w / 2, y + 3, 'm');
      return;
    }
    // two cables to the roof, the cradle, the washer waving his squeegee
    const roof = Math.round(this.sy(this.roofY()));
    for (const cx of [x0 + 3, x0 + w - 4]) D.rect(cx, Math.max(PT, roof), 1, Math.max(0, y - Math.max(PT, roof)), '8');
    if (y > PB || y + GOND_H < PT) return;
    D.rect(x0 + 2, y, 1, 7, '8'); D.rect(x0 + w - 3, y, 1, 7, '8'); D.rect(x0 + 2, y, w - 4, 1, '7');
    if (g.vic && g.vic.st === 'wait') {
      const v = g.vic, wave = (v.t >> 3) & 1;
      D.spr(wave ? 'vicA' : 'vicB', x0 + w / 2 - 6, y + 2, { tint: G.TINTS[v.tint] });
      line(x0 + w / 2 + 6, y + 2, x0 + w / 2 + 9, y - 2 + wave * 2, '9');
      if ((v.t >> 5) % 3 !== 2) D.text('HELP!', x0 + w / 2, y - 12, 'l', { a: 'c' });
    }
    D.rect(x0, y + 7, w, GOND_H - 7, 'm'); D.rect(x0, y + 7, w, 1, 'n'); D.rect(x0, y + GOND_H - 2, w, 2, 'f');
    for (let i = 4; i < w - 2; i += 6) D.rect(x0 + i, y + 9, 3, 4, 'f');
    D.rect(x0 - 2, y + 9, 3, 5, '9'); D.rect(x0 + w - 1, y + 9, 3, 5, '9');   // the motors
    if (g.wait <= 0 && (f >> 2) & 1) { D.px(x0 - 1, y + 10, 'p'); D.px(x0 + w, y + 10, 'p'); }
  },
  // the people in the gondolas, off the screen: the same HELP arrow as for the windows
  drawGondHelp(f) {
    for (const g of this.S.gonds || []) {
      if (!g.vic || g.vic.st !== 'wait') continue;
      const y = this.sy(g.y + 8), x = (g.x0 + g.x1) / 2; if (y > PT + 4 && y < PB - 4) continue;
      if ((f >> 4) % 4 === 3) continue;
      const up = y <= PT + 4, ay = up ? PT + 3 : PB - 12;
      for (let i = 0; i < 4; i++) D.rect(x - i, up ? ay + i : ay + 8 - i, 1 + i * 2, 1, 'l');
      D.text('HELP', x, up ? ay + 6 : ay - 10, 'l', { a: 'c' });
    }
  },
  // the cats that came along: sitting on the bucket's rail
  drawCatRide(bx, by, f) {
    const n = this.S.catRide || 0;
    for (let i = 0; i < n; i++) this.catSpr(i ? bx - 14 : bx + 4, by - 26, f + i * 40, i + 1);
  },
});
})();
