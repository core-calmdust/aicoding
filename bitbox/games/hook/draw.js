/* HOOK & LADDER — drawing the play: the tower, its windows and flames, the street and the truck, the ladder, the bucket,
   the people, the HUD; and the attract screens, the mode select, the name entry and the story pages.
   The screens between stages (card, clear, continue, game over, the end) are in screens.js. Attached to HookGame. */
(function () {
'use strict';
const { D } = BB;
const G = window.HookGame, SC = window.HookScenery;

const { ell, disc, line, clamp, hsh, SW, SH, PT, PB, PH, STREET, FH, FAC, WX, WW, WY0, WH, PVX, PVY, WOB: WOB_T } = G._h;
const TINTS = G.TINTS;

Object.assign(G, {
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    D.clear('0');
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    ctx.save(); ctx.translate(sh[0], sh[1]);
    ctx.beginPath(); ctx.rect(0, PT, SW, PH); ctx.clip();
    this.drawWorld();
    if (S.flash && (S.flash & 2)) { BBCard.dim(SW, SH, 'p', 4, PT, PB); }
    ctx.restore();
    this.drawHud();
    if (S.tut) this.drawTutCap();
    // the mouse's sight (a PC's second stick): where the water goes while the button is held
    const M = G.MOUSE; if (M && M.on() && (S.mode === 'play' || S.mode === 'ready')) { const x = Math.round(M.x), y = Math.round(M.y), c = M.down ? 'x' : '6'; for (const [dx, dy, w, h] of [[-7, 0, 4, 1], [4, 0, 4, 1], [0, -7, 1, 4], [0, 4, 1, 4]]) { D.rect(x + dx - 1, y + dy - 1, w + 2, h + 2, '0'); } for (const [dx, dy, w, h] of [[-7, 0, 4, 1], [4, 0, 4, 1], [0, -7, 1, 4], [0, 4, 1, 4]]) D.rect(x + dx, y + dy, w, h, c); D.px(x, y, c); }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.warnT > 0 && (S.warnT >> 3) & 1) { this.banner('WARNING!', 'p', -10); D.text(G.BOSSNAME[this.def().boss] + (this.def().lv > 1 ? ' RETURNS' : ' AWAKES'), 120, 166, 'p', { a: 'c' }); }
    if (S.mode === 'dying' && S.t > 30) this.banner(S.why === 'struct' ? 'COLLAPSE!' : S.why === 'strike' ? 'TOO MANY LOST' : S.why === 'crush' ? 'LOOK OUT!' : 'TOO HOT!', 'p');
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 20, y = 140 + (dy || 0); D.rect(120 - w / 2, y, w, 26, '0'); D.frame(120 - w / 2, y, w, 26, c); D.text(txt, 120, y + 6, c, { a: 'c', s: 2 }); },

  /* ---------------- the world ---------------- */
  drawWorld() {
    const S = this.S, def = this.def(), f = S.frame, cam = S.cam, N = this.floors(), roof = this.roofY();
    SC.sky(def, cam, f, PT, PB);
    // the tower: from the street to the roof, only the floors on the screen
    const f0 = Math.max(0, Math.floor((cam - STREET) / FH) - 1), f1 = Math.min(N - 1, Math.ceil((cam + PH - STREET) / FH) + 1);
    const tile = SC.floorTile(def.skin);
    for (let fl = Math.max(1, f0); fl <= f1; fl++) D.g.drawImage(tile, FAC, Math.round(this.sy(STREET + (fl + 1) * FH)));
    if (f0 === 0) SC.lobby(def.skin, Math.round(this.sy(STREET)), f, def.name);
    SC.corner(def.skin, Math.max(PT, Math.round(this.sy(roof))), Math.min(PB, Math.round(this.sy(STREET))));
    // the glow of the fires on the wall, then the rooms, then the flames that come out of them
    const vis = S.win.filter(w => w.f >= f0 && w.f <= f1);
    for (const w of vis) if (w.fire > 0.3) { const lv = w.fire > 0.85 ? 3 : w.fire > 0.6 ? 2 : 1, gl = SC.glow(lv); D.g.drawImage(gl, WX(w.c) + 11 - 32, Math.round(this.sy(this.winBase(w) + WY0 + WH / 2)) - 30); }
    for (const w of vis) this.drawWindow(w, f);
    for (const o of S.obs) this.drawObs(o, f);
    this.drawLoose(f);
    for (const p of S.pipes) this.drawPipe(p, f);
    if (this.drawGimmicks) this.drawGimmicks(f);
    for (const w of vis) if (w.fire > 0.55) { const x = WX(w.c), yb = Math.round(this.sy(this.winBase(w) + WY0 + WH)); SC.flame(x - 3, yb + 2, WW + 6, w.fire > 0.7 ? 22 : 10, f, w.f * 5 + w.c, (w.fire - 0.5) * 2); }
    if (this.drawSmoke) this.drawSmoke(f);
    this.drawRoof(f);
    if (this.onScreen(STREET, 60)) this.drawStreet(f);
    if (this.drawBoss) this.drawBoss();
    // the firebugs, the firebombs, what falls
    for (const g of S.bugs) this.drawBug(g, f);
    for (const m of S.bombs) { const x = Math.round(m.x), y = Math.round(this.sy(m.y)); D.rect(x - 1, y - 2, 3, 4, 'i'); D.px(x, y - 3, (f >> 1) & 1 ? 'l' : 'n'); D.px(x, y - 4, 'o'); }
    for (const d of S.deb) this.drawDebris(d, f);
    for (const fl of S.fall) { const x = Math.round(fl.x), y = Math.round(this.sy(fl.y + 14)); D.spr((fl.t >> 3) & 1 ? 'fallA' : 'fallB', x, y, { tint: TINTS[fl.tint] }); }
    // the ladder, the people sliding down it, the bucket and RUBY, the water
    this.drawLadder(f);
    this.drawBucket(f);
    for (const d of S.drops) { const x = Math.round(d.x), y = Math.round(this.sy(d.y)); D.rect(x, y, 2, 2, d.t < 10 ? '7' : 'x'); if (d.t & 1) D.px(x + 1, y - 1, 'y'); }
    // steam, sparks, explosions, points
    for (const s of S.steam) if (s.t >= 0) SC.puff(s.x, this.sy(s.y), s.r + s.t * 0.12, s.t < 14 ? '7' : '6', s.t / 40);
    for (const fx of S.fx) {
      const x = fx.x, y = this.sy(fx.y);
      if (fx.k === 'spark') D.px(x, y, fx.dust ? (fx.t < 26 ? '6' : '4') : fx.t < 10 ? 'l' : fx.t < 20 ? 'n' : 'q');
      else if (fx.k === 'boom') { const r = Math.min(16 + fx.big * 10, fx.t * (2 + fx.big)); disc(x, y, r, fx.t < 6 ? '7' : fx.t < 14 ? 'l' : 'o'); if (fx.t > 8) disc(x, y, r * 0.6, fx.t < 18 ? 'n' : 'q'); if (fx.t > 18) SC.puff(x, y - (fx.t - 18), r * 0.8, '2', (fx.t - 18) / 12); }
    }
    for (const p of S.pops) { const y = this.sy(p.y); if (y > PT && y < PB) D.text(p.n, p.x, y, (p.t >> 2) & 1 ? p.c : '7', { a: 'c' }); }
    // the people still inside but off the screen: a little HELP arrow at the edge, pointing to them
    for (const w of S.win) {
      if (!w.vic || w.vic.st !== 'wait') continue;
      const y = this.sy(this.winBase(w) + WY0 + 10), x = WX(w.c) + 11; if (y > PT + 4 && y < PB - 4) continue;
      if ((f >> 4) % 4 === 3) continue;
      const up = y <= PT + 4, ay = up ? PT + 3 : PB - 12;
      for (let i = 0; i < 4; i++) D.rect(x - i, up ? ay + i : ay + 8 - i, 1 + i * 2, 1, 'l');
      D.text('HELP', x, up ? ay + 6 : ay - 10, 'l', { a: 'c' });
    }
    if (this.drawGondHelp) this.drawGondHelp(f);
    // the fires off the screen, once the roof is waiting for them or only a few are left: a flame arrow at the edge
    const bn = this.burning();
    if (bn && (S.roofNag || bn <= 3) && (f >> 4) % 4 !== 3) for (const w of S.win) {
      if (w.fire <= 0) continue;
      const y = this.sy(this.winBase(w) + WY0 + 10), x = WX(w.c) + 11; if (y > PT + 4 && y < PB - 4) continue;
      const up = y <= PT + 4, ay = up ? PT + 3 : PB - 12, c = (f >> 2) & 1 ? 'n' : 'o';
      for (let i = 0; i < 4; i++) D.rect(x - i, up ? ay + i : ay + 8 - i, 1 + i * 2, 1, c);
      D.rect(x - 2, up ? ay + 6 : ay - 6, 5, 4, 'o'); D.rect(x - 1, up ? ay + 5 : ay - 7, 3, 2, 'n'); D.px(x, up ? ay + 4 : ay - 8, 'l');
    }
    // the wind: streaks across
    const wnd = this.windAt(S.P.y);
    if (wnd) for (let i = 0; i < 10; i++) { const y = PT + 20 + ((i * 47 + (f >> 1)) % 260), x = wnd > 0 ? ((i * 89 + f * 4) % 300) - 30 : SW - ((i * 89 + f * 4) % 300) + 30; D.rect(x, y, 14, 1, '6'); D.rect(x + (wnd > 0 ? 14 : -4), y, 4, 1, '4'); }
    // the smoke of the CHEMWORKS: only what the fire and the bucket's lamp light can be seen
    if (def.dark && !S.tut) this.drawDark(f);
  },
  drawWindow(w, f) {
    const S = this.S, x = WX(w.c), base = this.winBase(w), y = Math.round(this.sy(base + WY0 + WH)), h = WH;
    if (y > PB || y + h < PT) return;
    const g = D.g;
    if (w.k === 'x') { D.rect(x, y, WW, h, 'f'); for (let i = 0; i < 4; i++) D.rect(x, y + 2 + i * 5, WW, 3, 'd'); return; }
    if (w.fire > 0.3) {
      // the room on fire: the deep red inside, flames from the floor, the frame black with soot
      const k = w.fire;
      D.rect(x, y, WW, h, 'r'); D.rect(x, y + 4, WW, h - 4, ((f >> 2) + w.c) & 1 ? 'q' : 'r');
      SC.flame(x, y + h, WW, h + 2, f, w.f * 7 + w.c, 0.55 + k * 0.45);
      D.frame(x - 1, y - 1, WW + 2, h + 2, '0');
    } else {
      if (w.k === 'o') { D.rect(x, y, WW, h, 'm'); D.rect(x, y, WW, 3, 'n'); D.rect(x + 2, y + 3, 5, h - 3, 'n'); D.rect(x + WW - 7, y + 3, 5, h - 3, 'n'); D.rect(x + 9, y + 5, 4, 3, 'l'); }
      else { D.rect(x, y, WW, h, '1'); D.rect(x, y, WW, 2, '2'); D.px(x + 3, y + 4, '3'); D.px(x + 4, y + 3, '3'); D.px(x + WW - 6, y + h - 6, '2'); }
      if (w.vic && w.vic.st === 'wait') {
        const v = w.vic, smoke = v.p > 0.4;
        D.rect(x, y, WW, h, smoke ? 'H' : 'n'); if (smoke) SC.dfill(x, y, WW, h, '9', 3 + v.p * 8);
        const pan = v.p > 0.75, spr = pan ? 'vicP' : ((v.t >> (v.p > 0.4 ? 2 : 3)) & 1 ? 'vicA' : 'vicB');
        g.save(); g.beginPath(); g.rect(x, y, WW, h); g.clip(); D.spr(spr, x + 5 + (pan ? Math.round(Math.sin(f) * 1) : 0), y + h - 12, { tint: TINTS[v.tint] }); g.restore();
        // HELP! and the panic bar over the window
        if ((v.t >> 5) % 3 !== 2 || v.p > 0.6) { const c = v.p > 0.75 ? ((f >> 2) & 1 ? 'p' : '7') : 'l'; D.text('HELP!', x + 11, y - 10, c, { a: 'c' }); }
        D.rect(x, y - 2, WW, 2, '0'); D.rect(x, y - 2, Math.round(WW * v.p), 2, v.p > 0.75 ? 'p' : v.p > 0.4 ? 'n' : 'm');
      }
      if (w.bd && w.bd.st !== 'gone') {
        const bd = w.bd, hot = bd.st === 'swell' ? 0.5 + 0.5 * Math.sin(bd.t * (0.3 + bd.t * 0.01)) : 0.35 + 0.25 * Math.sin(f / 12);
        D.rect(x, y, WW, h, '0'); SC.dfill(x, y, WW, h, '2', 6);
        for (let i = 0; i < 3; i++) SC.puff(x + 4 + i * 7, y + 6 + ((f / 3 + i * 5) % 10), 3, '2', 0.3);
        const sc = hot > 0.7 ? 'l' : hot > 0.45 ? 'n' : 'q';
        D.rect(x - 1, y - 1, WW + 2, 1, sc); D.rect(x - 1, y + h, WW + 2, 1, sc); D.rect(x - 1, y, 1, h, sc); D.rect(x + WW, y, 1, h, sc);
        if (bd.st === 'swell') { D.rect(x + 10, y, 2, h, (f >> 1) & 1 ? 'n' : 'q'); }
        if (bd.cool > 0) { D.rect(x, y + h + 2, WW, 1, '0'); D.rect(x, y + h + 2, Math.round(WW * bd.cool / 26), 1, 'x'); }
        if (bd.st === 'blow') { const r = Math.min(60, bd.t * 4), cy = y + h / 2; ell(x + 11, cy, r, 9 + (bd.t < 10 ? bd.t : 10), bd.t < 8 ? '7' : bd.t < 20 ? 'l' : 'n'); ell(x + 11, cy, r * 0.7, 6, bd.t < 20 ? 'n' : 'o'); }
      }
      if (w.wet > 500) for (let i = 0; i < 3; i++) { const dy = ((f + i * 9) % 20); D.px(x + 4 + i * 7, y + h + dy * 0.5, 'x'); }
    }
    if (this.drawWinExtra && (w.cat || w.bars)) this.drawWinExtra(w, f);
    if (w.fire > 0.05 && w.fire <= 0.3) for (let i = 0; i < 2; i++) SC.puff(x + 6 + i * 10, y - ((f / 2 + i * 9) % 16), 3 + i, '9', ((f / 2 + i * 9) % 16) / 16);
    if (w.fire > 0.3) for (let i = 0; i < 2; i++) { const k = ((f / 2 + i * 11 + w.c * 5) % 24) / 24; SC.puff(x + 6 + i * 10 + k * 6, y - 14 - k * 24, 3 + k * 5, k < 0.4 ? '2' : '1', k); }
    if (w.gas && w.gas.st !== 'gone') {
      const g2 = w.gas, flash = g2.st === 'arm' && (g2.t >> (g2.t > 110 ? 1 : 3)) & 1, cx = x + 15, by = y + h;
      D.rect(cx, by - 12, 6, 12, flash ? '7' : 'm'); D.rect(cx, by - 9, 6, 2, 'q'); D.rect(cx + 1, by - 14, 4, 2, '8'); D.rect(cx + 1, by - 12, 1, 10, 'l');
      if (g2.st === 'arm') { D.text('!', cx + 3, by - 24, flash ? 'p' : 'l', { a: 'c' }); if (g2.cool > 0) { D.rect(cx - 2, by + 2, 10, 1, '0'); D.rect(cx - 2, by + 2, Math.round(10 * g2.cool / 20), 1, 'x'); } }
    }
  },
  drawObs(o, f) {
    const y0 = Math.round(this.sy(o.y1)), y1 = Math.round(this.sy(o.y0)), x0 = Math.round(o.x0), w = Math.round(o.x1 - o.x0);
    if (y1 < PT - 4 || y0 > PB + 4) return;
    if (o.k === 'bal') {
      // a balcony: the slab, the railing above it, its shadow
      D.rect(x0, y0, w, y1 - y0, '8'); D.rect(x0, y0, w, 1, '7'); D.rect(x0, y1 - 1, w, 1, '9'); D.rect(x0, y1, w, 2, '0');
      if (!o.loose || o.loose.st === 'set') this.railing(x0, y0, w, 0, 0);
      else if (o.loose.st === 'gone') { D.rect(x0, y0 - 3, 1, 3, '9'); D.rect(x0 + w - 1, y0 - 2, 1, 2, '9'); }   // broken stubs
    } else if (o.k === 'ac') {
      if (o.loose && o.loose.st !== 'set') return;
      D.rect(x0, y0, w, y1 - y0, '8'); D.frame(x0, y0, w, y1 - y0, '9'); for (let i = 2; i < w - 2; i += 2) D.rect(x0 + i, y0 + 2, 1, y1 - y0 - 4, '9'); disc(x0 + w - 5, y0 + (y1 - y0) / 2, 2, ((f >> 2) & 1) ? '9' : '2');
    } else if (o.k === 'neon') {
      // a neon sign hung out from the wall: a dark box, its letters lit in turn (flickering when the fire is near)
      const cols = [['p', 't'], ['x', 'y'], ['l', 'm']][o.hue], txt = ['HOTEL', 'SALE', 'OPEN', 'BAR'][o.hue % 4];
      D.rect(x0, y0, w, y1 - y0, '1'); D.frame(x0, y0, w, y1 - y0, '9'); D.rect(x0 - 3, y0 + 3, 3, 2, '9'); D.rect(x0 - 3, y1 - 5, 3, 2, '9');
      for (let i = 0; i < txt.length; i++) { const lit = this.S.power !== 0 && ((f >> 4) + i) % (txt.length + 2) < txt.length; if (lit || (this.S.power !== 0 && f % 37 < 2)) D.text(txt[i], x0 + w / 2, y0 + 4 + i * 10, lit ? cols[0] : cols[1], { a: 'c', sh: false }); }
    }
  },
  railing(x0, y0, w, dx, tilt) {
    const yy = i => Math.round(y0 - 9 + tilt * (i / w));
    for (let i = 0; i < w; i++) D.px(x0 + dx + i, yy(i), '9');
    for (let x = 0; x < w; x += 4) D.rect(x0 + dx + x, yy(x), 1, 9, '9');
    D.rect(x0 + dx, yy(0), 1, 9, '8'); D.rect(x0 + dx + w - 1, yy(w - 1), 1, 9, '8');
  },
  // the loose things on the wall (game.js buildLoose): the flower pots on their sills; what is shaking loose rattles in place
  drawLoose(f) {
    for (const L of this.S.loose || []) {
      if (L.st === 'gone') continue;
      const y = Math.round(this.sy(L.y)); if (y < PT - 20 || y > PB + 20) continue;
      const wob = L.st === 'wob', k = wob ? L.t / WOB_T : 0, jx = wob ? (((f / 3) | 0) & 1 ? 1 : -1) * (1 + Math.round(k * 2)) : 0, x = Math.round(L.x) + jx;
      if (L.k === 'pot') {
        const c = [['o', 'q', 'n'], ['C', 'i', 'D'], ['7', '8', '7']][L.col], lean = wob ? Math.round(k * 2) : 0;
        D.rect(x - 4 + lean, y - 3, 8, 6, c[0]); D.rect(x - 5 + lean, y - 4, 10, 2, c[1]); D.rect(x - 3 + lean, y + 3, 6, 1, '0'); D.rect(x - 3 + lean, y - 2, 1, 4, c[2]);
        D.rect(x - 2 + lean * 2, y - 9, 1, 5, 'h'); D.rect(x + 1 + lean * 2, y - 10, 1, 6, 'h'); D.px(x - 3 + lean * 2, y - 8, 'g'); D.px(x + 2 + lean * 2, y - 9, 'g'); D.px(x + lean * 2, y - 11, 'g');
        if (L.col === 1) { D.px(x - 2 + lean * 2, y - 10, 'p'); D.px(x + 1 + lean * 2, y - 11, 't'); }
      } else if (L.k === 'rail') { const o = L.o, x0 = Math.round(o.x0), w = Math.round(o.x1 - o.x0); this.railing(x0, Math.round(this.sy(o.y1)), w, jx, k * 6); }
      else if (L.k === 'ac' && !L.o) {
        // a window unit on two brackets; shaking loose, one bracket gives first
        const sag = Math.round(k * 3); D.rect(x - 9, y - 5 + sag, 18, 10, '8'); D.rect(x - 9, y - 5 + sag, 18, 1, '7'); D.rect(x - 9, y + 4 + sag, 18, 1, '9');
        for (let i = -7; i < 2; i += 2) D.rect(x + i, y - 3 + sag, 1, 6, '9'); ell(x + 5, y + sag, 2, 2, '9');
        line(x - 7, y + 5 + sag, x - 3, y + 8, '9'); if (k < 0.6) line(x + 7, y + 5 + sag, x + 3, y + 8, '9');
      } else if (L.k === 'ac') { const o = L.o, x0 = Math.round(o.x0) + jx, w = Math.round(o.x1 - o.x0), y0 = Math.round(this.sy(o.y1)) + Math.round(k * 2), h = Math.round(o.y1 - o.y0); D.rect(x0, y0, w, h, '8'); D.frame(x0, y0, w, h, '9'); for (let i = 2; i < w - 2; i += 2) D.rect(x0 + i, y0 + 2, 1, h - 4, '9'); D.rect(x0 + 2, y0 + h, 2, 2 - Math.round(k * 2), '9'); }
      else if (L.k === 'glass') { const wx = WX(L.w.c), wy = Math.round(this.sy(this.winBase(L.w) + WY0 + WH)); line(wx + 11, wy + 9, wx + 2 + jx, wy + 2, '7'); line(wx + 11, wy + 9, wx + 20, wy + 4 + jx, '7'); line(wx + 11, wy + 9, wx + 5, wy + 18, 'x'); line(wx + 11, wy + 9, wx + 19, wy + 16, 'x'); }
      // the shake: little marks either side
      if (wob && (f >> 2) & 1) { const hw = L.k === 'rail' ? (L.o.x1 - L.o.x0) / 2 + 3 : 8; D.rect(Math.round(L.x - hw - 3), y - 6, 2, 1, '7'); D.rect(Math.round(L.x - hw - 4), y - 3, 2, 1, '7'); D.rect(Math.round(L.x + hw + 1), y - 6, 2, 1, '7'); D.rect(Math.round(L.x + hw + 2), y - 3, 2, 1, '7'); }
    }
  },
  drawPipe(p, f) {
    const x = Math.round(p.x), y = Math.round(this.sy(p.y));
    if (y < PT - 10 || y > PB + 10) return;
    D.rect(x - 1, y - 2, 3, 16, 'q'); D.rect(x - 4, y - 4, 9, 4, 'p'); D.rect(x - 3, y - 5, 7, 1, 'p'); D.rect(x - 1, y - 7, 3, 3, 'q');
    D.px(x, y - 3, '7');
    if (p.on) { D.rect(x - 6, y - 1, 3, 3, 'x'); D.px(x - 7, y, '7'); }
    else if (!this.S.tut || this.S.tut.i === 4) { if ((f >> 4) & 1) D.text('H2O', x, y + 16, 'x', { a: 'c', sh: false }); }
  },
  drawRoof(f) {
    const S = this.S, def = this.def(), y = Math.round(this.sy(this.roofY()));
    if (y < PT - 80 || y > PB + 10) return;
    // the parapet
    D.rect(FAC, y - 6, SW - FAC, 6, def.skin === 'spire' ? '9' : 'F'); D.rect(FAC, y - 6, SW - FAC, 1, def.skin === 'spire' ? '8' : 'E'); D.rect(FAC, y, SW - FAC, 2, '0');
    // what stands on the roof
    if (def.skin === 'spire') {
      // the helipad
      D.rect(FAC + 20, y - 10, 150, 4, '2'); D.rect(FAC + 20, y - 10, 150, 1, '8'); D.text('H', FAC + 95, y - 9, 'l', { a: 'c', sh: false });
      for (let i = 0; i < 6; i++) D.px(FAC + 24 + i * 28, y - 11, (f >> 3) + i & 1 ? 'p' : 'q');
      D.rect(212, y - 70, 3, 64, '9'); for (let i = 0; i < 6; i++) line(212, y - 70 + i * 10, 220, y - 66 + i * 10, '9'); if ((f >> 4) & 1) D.rect(211, y - 74, 5, 3, 'p');
    } else {
      // a water tank on legs, a stair house
      const tx = 190; D.rect(tx - 12, y - 36, 24, 20, 'd'); for (let i = 0; i < 4; i++) D.rect(tx - 12, y - 33 + i * 5, 24, 1, 'f'); ell(tx, y - 38, 13, 3, 'e'); line(tx - 10, y - 16, tx - 12, y - 6, '9'); line(tx + 10, y - 16, tx + 12, y - 6, '9'); line(tx - 10, y - 16, tx + 12, y - 6, '9');
      D.rect(80, y - 22, 30, 16, def.skin === 'lab' ? '2' : 'f'); D.rect(78, y - 24, 34, 3, '9'); D.rect(90, y - 18, 8, 12, '1');
    }
    // the people waiting on the roof, waving (they come down the chute when the bucket arrives)
    const left = S.roofN - (S.roofSaved || 0);
    for (let i = 0; i < left; i++) D.spr((f >> 3) + i & 1 ? 'vicA' : 'vicB', 120 + i * 16, y - 18, { tint: TINTS[(i * 3 + 1) % TINTS.length] });
  },
  // the street, the truck (the turntable at PVX, PVY), the chief at the controls
  drawStreet(f) {
    const S = this.S, y = Math.round(this.sy(STREET));
    SC.street(y, f);
    // LADDER 9: the cab on the left, the turntable over the rear wheels, the lights turning
    const by = y - 4;
    D.rect(2, by - 14, 60, 12, 'q'); D.rect(2, by - 14, 60, 1, 'p'); D.rect(2, by - 7, 60, 2, '7'); D.text('9', 44, by - 13, '7', { sh: false });
    D.rect(4, by - 24, 16, 11, 'q'); D.rect(6, by - 22, 11, 6, 'x'); D.rect(6, by - 22, 11, 1, '6'); D.rect(4, by - 24, 16, 1, 'p');
    D.rect(4, by - 27, 14, 3, (f >> 3) & 1 ? 'p' : '7'); D.rect(8, by - 27, 4, 3, (f >> 3) & 1 ? '7' : 'x');
    if ((f >> 3) & 1) SC.dfill(0, by - 40, 30, 20, 'p', 2);
    for (const wx of [12, 48]) { disc(wx, by - 1, 4, '0'); disc(wx, by - 1, 2, '9'); }
    D.rect(PVX - 6, by - 20, 12, 6, '9'); D.rect(PVX - 5, by - 21, 10, 1, '8'); D.rect(PVX - 2, by - 24, 4, 4, '8');
    D.rect(22, by - 16, 40, 2, '8');   // the ladder's bed
    D.spr('chief', 66, by - 12);
  },
  // the ladder: a curve from the turntable to the bucket (it bows when the bucket swings out), two rails and the rungs,
  // the fly sections marked; the rescue chute's people on it
  ladderPt(s) {
    const S = this.S, P = S.P, x0 = PVX, y0 = PVY, x2 = P.x + P.sx - 9, y2 = P.y + 2, cx = (x0 + P.x - 9) / 2, cy = (y0 + y2) / 2, u = 1 - s;
    return [u * u * x0 + 2 * u * s * cx + s * s * x2, u * u * y0 + 2 * u * s * cy + s * s * y2];
  },
  drawLadder(f) {
    const S = this.S, P = S.P, L = Math.hypot(P.x - 9 - PVX, P.y + 2 - PVY), n = Math.max(8, Math.round(L / 3));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const s = i / n, [wx, wy] = this.ladderPt(s), x = wx, y = this.sy(wy);
      if (prev && !(y > PB + 6 && prev[1] > PB + 6) && !(y < PT - 6 && prev[1] < PT - 6)) {
        const dx = x - prev[0], dy = y - prev[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * 3, ny = dx / d * 3;
        const sec = Math.floor(s * L / 150) & 1, c1 = sec ? '6' : '8';
        line(Math.round(prev[0] + nx), Math.round(prev[1] + ny), Math.round(x + nx), Math.round(y + ny), c1);
        line(Math.round(prev[0] - nx), Math.round(prev[1] - ny), Math.round(x - nx), Math.round(y - ny), c1);
        line(Math.round(prev[0] + nx * 0.4), Math.round(prev[1] + ny * 0.4 + 1), Math.round(x + nx * 0.4), Math.round(y + ny * 0.4 + 1), '9');
        if (i % 2 === 0) line(Math.round(x + nx), Math.round(y + ny), Math.round(x - nx), Math.round(y - ny), '9');
        if (Math.abs((s * L) % 150) < 3) { D.rect(Math.round(x - 3), Math.round(y), 7, 2, 'q'); }
      }
      prev = [x, y];
    }
    for (const r of S.riders) { const [wx, wy] = this.ladderPt(1 - r.s), y = this.sy(wy); if (y > PT - 10 && y < PB + 10) D.spr('slide', Math.round(wx - 10), Math.round(y - 8), { tint: TINTS[r.tint] }); }
  },
  drawBucket(f) {
    const S = this.S, P = S.P, bx = Math.round(P.x + P.sx), by = Math.round(this.sy(P.y));
    if (S.mode === 'dying' && (S.t >> 2) & 1) return;
    if (S.mode === 'continue' || S.mode === 'gameover') return;   // the screens' story shows Ruby there
    if (P.inv > 0 && (P.inv >> 2) & 1 && S.mode === 'play') return;
    // someone climbing aboard: over the rail
    if (S.board) { const k = S.board.t / 26, x = Math.round(S.board.x + (bx - S.board.x) * k - 6), y = Math.round(this.sy(S.board.y + 14 * (1 - k)) - 6); D.spr('vicA', x, y, { tint: TINTS[S.board.tint] }); }
    if (this.drawCatRide) this.drawCatRide(bx, by, f);
    D.spr(P.spray ? 'rubyS' : 'ruby', bx - 7, by - 29, { flip: P.spray ? P.aim[0] < 0 : P.u < -0.2 });
    // the bucket: a red box with a white band and the company number, the rail on top, the nozzle on the rail
    const hot = P.heat > 60 && (f >> 2) & 1;
    D.rect(bx - 12, by - 14, 24, 13, hot ? 'o' : 'q'); D.rect(bx - 12, by - 14, 24, 1, 'p'); D.rect(bx - 12, by - 8, 24, 3, '7'); D.text('9', bx, by - 9, 'q', { a: 'c', sh: false });
    D.rect(bx - 12, by - 2, 24, 2, '1'); D.rect(bx - 13, by - 17, 26, 1, '8'); D.rect(bx - 13, by - 17, 1, 4, '8'); D.rect(bx + 12, by - 17, 1, 4, '8');
    const ax = P.spray ? P.aim[0] : 0.7, ay = P.spray ? P.aim[1] : -0.7;
    D.rect(bx - 1, by - 18, 3, 3, '9'); line(bx, by - 17, Math.round(bx + ax * 8), Math.round(by - 17 + ay * 8), 'E', 2);
    // the hook in the wall
    if (P.hook) { const hx = bx + 15, hy = by - 22; line(bx + 12, by - 15, hx, hy, '8'); D.rect(hx - 1, hy - 3, 3, 3, '7'); D.px(hx - 2, hy - 1, '7'); D.px(hx + 2, hy - 1, '7'); }
    // the heat: smoke off the bucket
    if (P.heat > 50) SC.puff(bx + Math.sin(f / 6) * 4, by - 30 - (f % 20), 3, '9', (f % 20) / 20);
  },
  drawBug(g, f) {
    const x = Math.round(g.x), y = Math.round(this.sy(g.y + 14));
    if (g.st === 'rope') { D.rect(g.rx, PT, 1, y - PT + 2, 'E'); line(g.rx, Math.max(PT, y - 40), x + 5, y + 1, 'E'); }
    if (g.st === 'fall') { D.spr('bugX', x - 6, y, { flip: g.vx < 0 }); return; }
    D.spr(g.hit ? 'bugX' : (f >> 3) & 1 ? 'bug' : 'bugF', x - 6, y, { flip: g.x > g.rx });
    if (g.st === 'rope') SC.flame(x + (g.x > g.rx ? 6 : -6) + 0, y + 11, 3, 6, f, 77, 0.8);
  },
  // what falls: drawn large, outlined in black and trailing speed lines, so it reads against the wall (a hit costs a life)
  drawDebris(d, f) {
    if (d.warn > 0) return;
    const x = Math.round(d.x), y = Math.round(this.sy(d.y));
    for (let i = 0; i < 3; i++) { const lx = x - d.hw + 2 + i * (d.hw - 2), ln = 6 + ((i * 5 + f) % 4) * 2; D.rect(lx, y - 9 - ln, 1, ln, i === 1 ? '7' : '6'); }
    const shape = (o) => {
      const R = (rx, ry, w, h, c) => D.rect(x + rx + (o ? o[0] : 0), y + ry + (o ? o[1] : 0), w, h, o ? '0' : c);
      const L = (x0, y0, x1, y1, c, w) => line(x + x0 + (o ? o[0] : 0), y + y0 + (o ? o[1] : 0), x + x1 + (o ? o[0] : 0), y + y1 + (o ? o[1] : 0), o ? '0' : c, w);
      if (d.k === 'glass') { for (let i = 0; i < 5; i++) { const a = d.r + i * 1.25; L(Math.cos(a) * 2, Math.sin(a) * 2, Math.cos(a) * 7, Math.sin(a) * 7, i & 1 ? 'x' : '7', 2); } }
      else if (d.k === 'pot') { R(-5, -3, 10, 8, 'o'); R(-6, -4, 12, 3, 'q'); R(-4, 5, 8, 1, 'f'); R(-3, -2, 2, 5, 'n'); R(-3, -10, 2, 6, 'h'); R(1, -11, 2, 7, 'h'); R(-5, -9, 2, 2, 'g'); R(3, -10, 2, 2, 'g'); R(-1, -13, 2, 2, 'g'); }
      else if (d.k === 'rail') {
        const c = Math.cos(d.r), sn = Math.sin(d.r) * 0.5;
        L(-11 * c, -11 * sn - 4, 11 * c, 11 * sn - 4, '7', 2); L(-11 * c, -11 * sn + 4, 11 * c, 11 * sn + 4, '8', 2);
        for (let i = -10; i <= 10; i += 4) L(i * c, i * sn - 4, i * c, i * sn + 4, '8');
      } else if (d.k === 'ac') { R(-10, -6, 20, 13, '8'); R(-10, -6, 20, 1, '7'); R(-10, 6, 20, 1, '9'); for (let i = -8; i < 2; i += 2) R(i, -4, 1, 9, '9'); R(3, -3, 6, 6, '9'); R(5, -1, 2, 2, (f >> 1) & 1 ? '7' : '2'); }
      else { R(-6, -5, 12, 10, '9'); R(-6, -5, 12, 2, '8'); R(-6, -5, 1, 10, '8'); R(-3, -2, 4, 4, '2'); L(2, -5, 7, -11, '8'); R(4, 1, 2, 2, '2'); }
    };
    for (const o of [[-1, 0], [1, 0], [0, -1], [0, 1]]) shape(o);
    shape(null);
  },
  // the dark: a black veil with holes where the fire and the lamp light it (dithered rims)
  drawDark(f) {
    const S = this.S, g = D.g, c = this._dk || (this._dk = document.createElement('canvas')); c.width = SW; c.height = PH;
    const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = BB.PAL['0']; x.fillRect(0, 0, SW, PH);
    x.globalCompositeOperation = 'destination-out';
    const hole = (cx, cy, r) => { cy -= PT; x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.globalAlpha = 0.5; for (let yy = -r - 8; yy <= r + 8; yy += 2) for (let xx = -r - 8; xx <= r + 8; xx += 2) { const d = Math.hypot(xx, yy); if (d > r && d < r + 8 && ((xx + yy) / 2 & 1)) x.fillRect(cx + xx, cy + yy, 2, 2); } x.globalAlpha = 1; };
    hole(S.P.x + S.P.sx, this.sy(S.P.y + 10), 40 + Math.sin(f / 9) * 2);
    for (const w of S.win) if (w.fire > 0.3) { const y = this.sy(this.winBase(w) + WY0 + 10); if (y > PT - 40 && y < PB + 40) hole(WX(w.c) + 11, y, 16 + w.fire * 14); }
    for (const w of S.win) if (w.vic && w.vic.st === 'wait') { const y = this.sy(this.winBase(w) + WY0 + 10); if (y > PT - 20 && y < PB + 20) hole(WX(w.c) + 11, y - 4, 14); }
    for (const b of S.fall) hole(b.x + 6, this.sy(b.y + 6), 12);
    if (this.onScreen(STREET, 40)) hole(40, this.sy(STREET + 10), 50);
    x.globalCompositeOperation = 'source-over';
    // the veil is not solid black: a 3/4 dither, so the tower can still be made out
    g.save(); g.globalAlpha = 1; g.drawImage(c, 0, PT); g.restore();
  },

  /* ---------------- HUD ---------------- */
  drawHud() {
    const S = this.S, P = S.P, f = S.frame;
    D.rect(0, 0, SW, PT, '0'); D.rect(0, PB, SW, SH - PB, '0');
    D.text('1UP', 2, 1, 'p'); D.text(D.num(S.score), 28, 1, '7');
    D.text('HI', 148, 1, 'p'); D.text(D.num(Math.max(S.score, this.hi(S.gm))), 166, 1, '7');
    // the building's strength: a bar across the top (red and blinking when it is almost gone)
    if (!S.tut) {
      const k = S.boss ? 1 : S.struct / 100, c = k > 0.5 ? 'h' : k > 0.25 ? 'm' : (f >> 3) & 1 ? 'p' : 'q';
      D.rect(16, 11, 190, 3, '2'); D.rect(16, 11, Math.round(190 * k), 3, c);
      // the fires still burning (the roof wants them all out): a flame and the count, white when it is done
      const bn = this.burning(); D.rect(213, 8, 3, 5, bn ? 'o' : '9'); D.rect(212, 10, 5, 4, bn ? 'n' : '9'); D.px(214, 7, bn ? 'l' : '9'); D.rect(213, 12, 3, 2, bn ? 'l' : '8');
      D.text(String(Math.min(99, bn)).padStart(2, '0'), 219, 8, bn ? ((S.roofNag && (f >> 3) & 1) ? 'p' : 'n') : 'C', { sh: false });
      D.rect(2, 10, 9, 5, '8'); D.rect(3, 8, 7, 2, '8'); D.rect(5, 7, 3, 1, '8'); D.rect(5, 12, 2, 3, '0');
    }
    const y = PB + 4;
    // lives (helmets), the lost marks
    for (let i = 0; i < Math.min(S.lives - 1, 4); i++) { const x = 2 + i * 9; D.rect(x + 1, y, 6, 3, 'p'); D.rect(x, y + 3, 8, 2, 'q'); D.px(x + 3, y + 1, '7'); }
    for (let i = 0; i < 3; i++) D.text('X', 40 + i * 8, y, i < S.strikes ? 'p' : '2', { sh: false });
    // the water tank
    D.rect(66, y, 3, 2, 'x'); D.rect(65, y + 2, 5, 4, 'x');
    D.rect(72, y + 1, 50, 5, '2'); D.rect(72, y + 1, Math.round(50 * P.water / 100), 5, P.water < 20 ? ((f >> 3) & 1 ? 'p' : 'y') : 'y'); D.rect(72, y + 1, Math.round(50 * P.water / 100), 1, 'x');
    // the heat
    D.rect(128, y + 2, 4, 4, 'o'); D.rect(129, y, 2, 2, 'n');
    D.rect(134, y + 1, 40, 5, '2'); D.rect(134, y + 1, Math.round(40 * P.heat / 100), 5, P.heat > 75 ? ((f >> 2) & 1 ? 'p' : 'l') : P.heat > 40 ? 'n' : 'o');
    // saved, the floor
    D.text(String(S.saved || 0).padStart(2, '0'), 194, y - 1, 'C'); D.rect(186, y, 5, 3, 'b'); D.rect(185, y + 3, 7, 4, 'C');
    D.text(this.floorOf(P.y) + 'F', 238, y - 1, 'l', { a: 'r' });
  },
  drawTutCap() {
    const S = this.S, tu = S.tut, lines = this.tutLines(); if (!lines) return;
    const ja = lines.ja, u = lines.u, l = lines.l || lines, lh = ja || u ? 18 : 10, h = l.length * lh + 8, y = PT + 4;
    BBCard.dith(4, y, SW - 8, h, '0', 12); D.frame(4, y, SW - 8, h, tu.ok ? 'm' : '4');
    l.forEach((s, i) => u ? BB.TF.text(s, 120, y + 4 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }) : ja ? this.jtext(s, 120, y + 4 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }) : D.text(s, 120, y + 5 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }));
    D.text((tu.i + 1) + '/' + G.TUT.length, SW - 8, y + h + 2, '8', { a: 'r' });
    // the target floor in the first lesson
    if (tu.i === 0 && !tu.ok) { const yy = Math.round(this.sy(STREET + tu.mark * FH + 6)); if ((S.frame >> 3) & 1) { D.rect(FAC, yy, SW - FAC, 1, 'l'); D.text('UP HERE', 150, yy - 10, 'l', { a: 'c' }); } }
  },

  /* ---------------- the attract loop ---------------- */
  drawAttract() {
    const S = this.S, t = S.t, f = S.frame;
    D.clear('0');
    if (S.mode === 'title') {
      this.titleScene(f);
      this.logo(120, 64);
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 120, 128, 'l', { a: 'c' });
      D.rect(0, 278, SW, 42, '0');
      D.text('NORMAL ' + D.num(this.hi('normal')), 120, 282, 'n', { a: 'c' });
      D.text('ARCADE ' + D.num(this.hi('arcade')), 120, 292, 'p', { a: 'c' });
      D.text(BB.coinTxt(), 236, 308, '9', { a: 'r', sh: false });
      D.text('© 2026 CALMDUST', 120, 306, '8', { a: 'c' });
    } else if (S.mode === 'howplay') this.drawHowPlay(t, f);
    else if (S.mode === 'cast') this.drawCast(t, f);
    else {
      this.menuBg(f);
      const bd = S.board || 'normal';
      D.text('BEST 10', 120, 14, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 120, 36, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'n', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 58 + i * 22, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 30, y, c); D.text(r.n, 70, y, c); D.text(D.num(r.s, 7), 210, y, c, { a: 'r' }); });
    }
  },
  // a burning tower in the night behind the title: the skyline, the tower, flames in its windows, the ladder rising
  titleScene(f) {
    const def = { skin: 'spire' };
    SC.sky(def, 0, f, 0, SH);
    const tile = SC.floorTile('brick'), g = D.g;
    for (let i = 0; i < 11; i++) g.drawImage(tile, FAC, 260 - (i + 1) * 32);
    for (let i = 0; i < 11; i++) for (let c = 0; c < 5; c++) {
      const x = 66 + c * 36, y = 260 - (i + 1) * 32 + 6, k = hsh(i, c);
      if (k < 0.3) { D.rect(x, y, 22, 19, 'r'); SC.flame(x, y + 19, 22, 20, f, i * 5 + c, 0.8); }
      else if (k < 0.45) { D.rect(x, y, 22, 19, 'm'); D.rect(x, y, 22, 3, 'n'); } else D.rect(x, y, 22, 19, '1');
    }
    for (let i = 0; i < 11; i++) for (let c = 0; c < 5; c++) if (hsh(i, c) < 0.18) SC.flame(66 + c * 36 - 3, 260 - (i + 1) * 32 + 27, 28, 24, f, i * 5 + c + 9, 0.9);
    SC.corner('brick', 0, 260);
    // the ladder from the bottom left, the bucket near the top, the water arcing into a window
    const bx = 150 + Math.sin(f / 70) * 8, by = 150;
    for (let s = 0; s < 1; s += 0.01) { const x = 10 + (bx - 19) * s, y = 330 - (330 - by) * s; D.px(x - 2, y, '8'); D.px(x + 2, y + 1, '8'); if (Math.round(s * 100) % 4 === 0) line(x - 2, y, x + 2, y + 1, '9'); }
    D.spr('rubyS', bx - 6, by - 26); D.rect(bx - 12, by - 14, 24, 13, 'q'); D.rect(bx - 12, by - 8, 24, 3, '7'); D.rect(bx - 13, by - 17, 26, 1, '8');
    for (let i = 0; i < 26; i++) { const k = ((i * 4 + f * 2) % 100) / 100, x = bx + 8 + k * 60, y = by - 16 - k * 70 + k * k * 50; D.rect(x, y, 2, 2, i & 1 ? 'x' : '7'); }
  },
  menuBg(f) {
    SC.sky({ skin: 'brick' }, 0, f, 0, SH);
    BBCard.dim(SW, SH, '0', 6);
  },
  drawHowPlay(t, f) {
    this.menuBg(f);
    D.text('HOW TO PLAY', 120, 8, 'm', { a: 'c', s: 2 });
    // a little tower: the bucket climbs, sprays a window, takes a man aboard, catches one who jumps
    const k = t % 660, g = D.g, x0 = 20, y0 = 34, w = 200, h = 200;
    D.rect(x0, y0, w, h, '1'); D.frame(x0, y0, w, h, '3');
    g.save(); g.beginPath(); g.rect(x0 + 1, y0 + 1, w - 2, h - 2); g.clip();
    const tile = SC.floorTile('brick');
    for (let i = 0; i < 6; i++) g.drawImage(tile, x0 + 20, y0 + h - (i + 1) * 32 - 8);
    const fire = k < 150 ? 1 : Math.max(0, 1 - (k - 150) / 60), vx = x0 + 20 + 10 + 36 * 3, vy = y0 + h - 4 * 32 - 8 + 6;
    // the burning window (floor 3, column 1) and the man at floor 4 column 3, the jumper from floor 5
    const fx = x0 + 20 + 10 + 36, fy = y0 + h - 3 * 32 - 8 + 6;
    if (fire > 0) { D.rect(fx, fy, 22, 19, 'r'); SC.flame(fx, fy + 19, 22, 20, f, 3, 0.5 + fire * 0.5); }
    if (k < 330) D.spr((f >> 3) & 1 ? 'vicA' : 'vicB', vx + 5, vy + 7, { tint: TINTS[1] });
    const by = k < 100 ? y0 + h - 10 - k * 0.9 : k < 330 ? y0 + h - 100 - Math.min(1, Math.max(0, (k - 230) / 60)) * 24 : y0 + h - 124 + Math.min(20, (k - 330) * 0.3);
    const bx = k < 230 ? x0 + 60 : k < 290 ? x0 + 60 + (k - 230) / 60 * (vx + 11 - x0 - 60) : k < 420 ? vx + 11 : vx + 11 - Math.min(40, (k - 420) * 1.2);
    for (let s = 0; s < 1; s += 0.02) { const x = x0 + 4 + (bx - 9 - x0 - 4) * s, y = y0 + h + 30 - (y0 + h + 30 - by) * s; D.px(x - 2, y, '8'); D.px(x + 2, y, '8'); }
    D.spr(k > 120 && k < 200 ? 'rubyS' : 'ruby', bx - 6, by - 26); D.rect(bx - 12, by - 14, 24, 13, 'q'); D.rect(bx - 12, by - 8, 24, 3, '7'); D.rect(bx - 13, by - 17, 26, 1, '8');
    if (k > 120 && k < 210) for (let i = 0; i < 14; i++) { const q = ((i * 7 + f * 3) % 50) / 50, x = bx - 4 - q * (bx - fx - 8), y = by - 18 - q * 40 + q * q * 30; D.rect(x, y, 2, 2, i & 1 ? 'x' : '7'); }
    if (k >= 440 && k < 600) { const jy = y0 + 30 + Math.min(1, (k - 440) / 70) ** 2 * (by - y0 - 50); if (k < 520) D.spr((f >> 3) & 1 ? 'fallA' : 'fallB', bx - 6, jy - 14, { tint: TINTS[4] }); else if (k < 600) D.text('NICE CATCH!', bx, by - 50, 'l', { a: 'c' }); }
    g.restore();
    const cap = k < 100 ? ['LEFT LEVER:', 'RUN THE LADDER OUT'] : k < 220 ? ['RIGHT LEVER:', 'SPRAY THAT WAY'] : k < 420 ? ['STOP AT THE WINDOW:', 'THEY CLIMB ABOARD'] : ['ONE JUMPS!', 'CATCH THEM IN THE BUCKET'];
    D.text(cap[0], 120, 244, 'n', { a: 'c' }); D.text(cap[1], 120, 256, '7', { a: 'c' });
    D.text('B: HOOK ON - THE LADDER', 120, 276, '8', { a: 'c' });   // (twin stick: こあ2 2026-12-18) D.text('STOPS SWAYING. BY A RED', 120, 286, '8', { a: 'c' }); D.text('VALVE, IT FILLS THE TANK.', 120, 296, '8', { a: 'c' });
  },
  drawCast(t, f) {
    this.menuBg(f);
    D.text('- LADDER 9 -', 120, 8, 'p', { a: 'c', s: 2 });
    const rows = [
      ['ruby', 'RUBY', 'ROOKIE IN THE BUCKET', null], ['chief', 'CHIEF GUS', 'AT THE TURNTABLE', null],
      ['vicA', 'CIVILIANS', 'SAVED', 500], ['fallA', 'JUMPER', 'NICE CATCH!', 1000], ['bug', 'FIREBUG', 'BUSTED!', 500],
      ['fire', 'WINDOW FIRE', 'OUT 100 / ROARING', 200], ['bd', 'BACKDRAFT', 'COOLED', 300],
    ];
    rows.forEach((r, i) => {
      if (t < 16 + i * 22) return; const y = 34 + i * 34;
      if (r[0] === 'fire') { D.rect(18, y - 2, 22, 19, 'r'); SC.flame(18, y + 17, 22, 18, f, 4, 0.9); }
      else if (r[0] === 'bd') { D.rect(18, y - 2, 22, 19, '0'); D.frame(17, y - 3, 24, 21, (f >> 3) & 1 ? 'n' : 'q'); SC.puff(28, y + 6, 4, '2', 0.3); }
      else D.spr(r[0], 23, y - 2, { tint: r[0] === 'vicA' || r[0] === 'fallA' ? TINTS[i] : null });
      D.text(r[1], 52, y, r[3] == null ? 'p' : 'n'); D.text(r[2], 52, y + 10, '8'); if (r[3] != null) D.text(String(r[3]), 232, y + 5, '7', { a: 'r' });
    });
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0'); this.menuBg(S.frame);
    D.text('SELECT MODE', 120, 16, 'm', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'SLOW FIRE - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'THE REAL ALARM'], ['ARCADE', 'NO CONTINUE', 'FASTER FLAMES'], ['TRAINING', 'LEARN BY PLAYING', G.TUT.length + ' SHORT LESSONS']];
    rows.forEach((r, i) => {
      const y = 46 + i * 56, on = S.sel === i;
      D.rect(20, y, 200, 48, on ? 'r' : '0'); D.frame(20, y, 200, 48, on ? 'p' : '9');
      const hx = 30 + (on ? Math.round(Math.sin(t / 8) * 2) : 0); D.rect(hx + 1, y + 18, 10, 5, on ? 'p' : '3'); D.rect(hx - 1, y + 23, 14, 3, on ? 'q' : '2'); D.px(hx + 5, y + 19, on ? '7' : '5');
      D.text(r[0], 52, y + 6, on ? 'l' : '8', { s: 2 }); D.text(r[1], 52, y + 24, on ? 'n' : '9'); D.text(r[2], 52, y + 34, on ? '7' : '9');
    });
    D.text('A / START = GO', 120, 290, '8', { a: 'c' });
    if (S.tutDone > 0) { S.tutDone--; this.banner('TRAINING CLEAR!', 'm', -10); }
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.menuBg(S.frame);
    D.text('NEW RECORD!', 120, 50, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 120, 96, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 120, 114, 'n', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 96 + i * 20, on = i === S.ni; D.text(S.name[i], x, 150, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 168, 14, 2, on ? 'm' : '9'); }
    D.text('UP/DOWN SELECT', 120, 200, '8', { a: 'c' }); D.text('A NEXT   B BACK', 120, 212, '8', { a: 'c' }); D.text('START = DONE', 120, 224, '8', { a: 'c' });
    D.spr('ruby', 114, 250);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  /* ---- story ---- */
  drawStory() {
    const S = this.S, pages = S.mode === 'opening' ? G.OPENING : G.ENDING, pi = Math.min(S.sp, pages.length - 1), pg = pages[pi], t = S.t;
    D.clear('0');
    if (S.mode === 'opening') this.openArt(pg.sc, t, S.frame); else this.storyPic(pg.sc, t, S.frame);
    D.rect(0, 216, SW, 104, '0'); D.rect(0, 216, SW, 1, 'p');
    let shown = Math.floor(t * 0.8);
    if (this.ja()) {
      const jl = (S.mode === 'opening' ? G.JA.op : G.JA.ed)[pi]; shown = Math.floor(t * 0.4);
      jl.forEach((l, i) => { const s = Array.from(l).slice(0, Math.max(0, shown)).join(''); shown -= Array.from(l).length; this.jtext(s, 120 - Math.min(116, this.jw(l) / 2), 226 + i * 22, '7'); });
    } else pg.l.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown)); shown -= l.length; D.text(s, 120, 232 + i * 16, '7', { a: 'c' }); });
    if ((t >> 4) & 1) D.text('A NEXT  START SKIP', 236, 310, '9', { a: 'r', sh: false });
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     city: the camera sinks from the moon down the Spire to the street; the windows go dark one by one; in the alley a tall
       thin shadow in a red top hat creeps up and looks up at the tower (HEH HEH...). match: in the dark his gloved hand
       strikes a match on the box (SKRITCH!), the flame flares up, grows eyes and a grin, and the firebugs pour out of it and
       buzz off up out of frame (BZZZ) while he laughs, lit from below. station: the alarm bell (CLANG CLANG) and the beacon,
       the doors roll up on LADDER 9, Ruby slides down the pole, grabs the bucket, the chief points — GO! GO! — and the truck
       rolls out with Ruby on the back. */
  matchstick(mx, my, f, lit) {
    // the villain's silhouette: long black coat, red top hat, a pale face with a grin
    D.rect(mx - 4, my - 30, 9, 22, '1'); D.rect(mx - 5, my - 10, 4, 10, '1'); D.rect(mx + 2, my - 10, 4, 10, '1'); D.rect(mx - 7, my - 28, 3, 14, '1'); D.rect(mx + 5, my - 28, 3, 14, '1');
    D.rect(mx - 3, my - 38, 7, 8, lit ? 'b' : '2'); D.px(mx - 1, my - 35, '0'); D.px(mx + 2, my - 35, '0'); D.rect(mx - 1, my - 32, 4, 1, (f >> 3) & 1 ? '0' : 'q');
    D.rect(mx - 4, my - 46, 9, 8, 'q'); D.rect(mx - 6, my - 39, 13, 2, 'q'); D.rect(mx - 4, my - 41, 9, 1, '1');
  },
  openArt(sc, t, f) {
    const g = D.g, C = window.BBCard;
    g.save(); g.beginPath(); g.rect(0, 0, SW, 216); g.clip();
    if (sc === 'city') {
      const H = 400, cam = C.inn(C.k(t, 0, 160)) * (H - 216);
      g.save(); g.translate(0, -Math.round(cam));
      SC.sky({ skin: 'brick' }, 0, f, 0, H);
      disc(60, 40, 16, 'D'); disc(55, 37, 14, 'E'); disc(66, 46, 3, 'E');
      // the Spire: a tall tower on the right, its windows going dark one by one
      D.rect(150, 70, 70, H - 70, '1'); D.rect(170, 40, 30, 30, '1'); D.rect(183, 14, 4, 26, '1'); D.rect(182, 12, 6, 3, 'q'); C.alpha(C.pulse(f, 32, 0), () => D.rect(182, 12, 6, 3, 'p'));
      let n = 0; for (let y = 80; y < H - 40; y += 16) for (let x = 156; x < 214; x += 12) { n++; const on = hsh(x, y) < 0.45 && t < 60 + (n * 7) % 180; D.rect(x, y, 7, 9, on ? ((x + y) % 3 ? 'm' : 'l') : '2'); }
      // the low roofs and the street at the bottom
      for (let i = 0; i < 6; i++) { const x = i * 26 - 6, h = 60 + (i * 23) % 40; D.rect(x, H - h, 24, h, '2'); D.rect(x, H - h, 24, 2, '3'); }
      D.rect(0, H - 20, SW, 20, '1'); D.rect(0, H - 20, SW, 1, '3');
      // a lamp post's pool of light, and Matchstick creeping along under it
      D.rect(110, H - 70, 2, 50, '9'); D.rect(104, H - 72, 14, 3, '9'); g.save(); g.globalAlpha = 0.18; g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(111, H - 69); g.lineTo(84, H - 20); g.lineTo(138, H - 20); g.closePath(); g.fill(); g.restore();
      if (t > 150) { const k = C.k(t, 150, 260), mx = Math.round(-10 + k * 120), stop = k >= 1; this.matchstick(mx, H - 20 - (stop ? 0 : Math.abs(Math.sin(t / 16 * Math.PI)) * 2), f, mx > 90 && mx < 132); if (!stop) C.alpha(C.k(t, 150, 162) * C.pulse(t, 32, 0.35), () => D.text('TIP TOE', mx, H - 76 + C.bob(t, 32, 1), '8', { a: 'c', sh: '0' })); if (stop && t < 400) { D.rect(mx - 1, H - 58, 3, 2, 'q'); C.pop('HEH HEH...', mx + 4, H - 78 + C.bob(t, 30, 1), 'q', t - 260, Math.max(1, 400 - 260), { sh: '0' }); } }
      g.restore();
    } else if (sc === 'match') {
      D.rect(0, 0, SW, 216, '0');
      // the matchbox and the gloved hand dragging the match along it (20–40), then the flame
      const strike = C.inn(C.k(t, 20, 40)), lit = t >= 40, k = lit ? Math.min(1, (t - 40) / 60) : 0, mx = Math.round(70 + strike * 50), my = 150;
      if (lit) { g.save(); g.globalAlpha = 0.12 + 0.1 * k; disc(mx + 34, my - 10, 40 + k * 40, 'n'); g.restore(); }
      D.rect(40, 160, 90, 26, 'q'); D.rect(40, 160, 90, 3, 'p'); D.rect(44, 168, 82, 4, 'F'); D.text('FIRE', 85, 176, 'l', { a: 'c', sh: false });
      D.rect(mx, my - 4, 34, 4, 'F'); D.rect(mx, my - 4, 34, 1, 'E'); disc(mx + 34, my - 2, 4, 'q');
      D.rect(mx - 22, my - 10, 24, 14, '2'); D.rect(mx - 24, my - 12, 10, 18, '2'); D.rect(mx - 4, my - 6, 6, 4, '3');
      if (t >= 36 && t < 52) { C.spark(mx + 34, my - 2, 6, 'l', 'n'); } if (t >= 36 && t < 64) C.pop('SKRITCH!', mx + 30, my - 36, 'l', t - 36, 28, { s: 2, rise: 6 });
      if (lit) {
        SC.flame(mx + 22, my - 2, 26, 30 + k * 50, f, 5, 1);
        if (t > 90) { const fy = my - 30 - k * 14; D.rect(mx + 28, fy, 4, 4, '0'); D.rect(mx + 38, fy, 4, 4, '0'); D.px(mx + 29, fy + 1, 'l'); D.px(mx + 39, fy + 1, 'l'); D.rect(mx + 29, fy + 9, 12, 2, '0'); D.px(mx + 28, fy + 8, '0'); D.px(mx + 41, fy + 8, '0'); }
      }
      // the firebugs pour out of the flame and buzz off upwards
      for (let i = 0; i < 10; i++) { const t0 = 120 + i * 9; if (t < t0) continue; const a = t - t0, x = mx + 34 + Math.sin(a / 7 + i) * (10 + a * 0.4) + (i - 5) * a * 0.15, y = my - 40 - a * 1.1; if (y > -20) D.spr('bug', x - 6, y, { flip: Math.cos(a / 7 + i) > 0 }); }
      if (t > 130 && t < 260) C.alpha(C.fa(t, 130, 260, 12) * C.pulse(t, 16, 0.5), () => D.text('BZZZZ', 190 + Math.sin(t * 0.9) * 2, 60 + Math.cos(t * 0.7), 'n', { a: 'c', sh: '0' }));
      // Matchstick, lit from below, laughing
      if (t > 150) { const k2 = C.out(C.k(t, 150, 180)); g.save(); g.globalAlpha = k2; this.matchstick(196, 150, f, true); g.restore(); if (t > 180) C.pop('HA HA HA!', 196, 90 + C.bob(t, 10, 1), 'q', (t - 180) % 60, 50, { sh: '0' }); }
    } else {
      // station: the bell and the beacon, the doors rolling up, Ruby down the pole, the bucket, GO! GO!, the truck out
      D.rect(0, 0, SW, 216, '1'); D.rect(10, 20, 220, 196, 'e'); for (let y = 24; y < 216; y += 6) D.rect(10, y, 220, 1, 'f');
      D.text('LADDER 9', 120, 34, 'm', { a: 'c', s: 2 });
      const ring = t < 150, out = Math.max(0, t - 260), tx = 50 + out * out * 0.012 + out * 0.4;
      // inside the bay
      D.rect(30, 60, 180, 156, '0');
      // the pole on the left and Ruby sliding down it (40–80), running to the truck (80–110), on the back step
      D.rect(44, 60, 3, 156, 'E');
      const rk = C.inn(C.k(t, 56, 90));
      // the truck
      if (tx < 300) {
        const ty = 200, x = Math.round(tx);
        D.rect(x, ty - 30, 140, 26, 'q'); D.rect(x, ty - 30, 140, 2, 'p'); D.rect(x, ty - 16, 140, 3, '7'); D.rect(x + 100, ty - 48, 40, 20, 'q'); D.rect(x + 106, ty - 44, 26, 10, 'x');
        D.rect(x + 10, ty - 36, 84, 3, '8'); for (let k = 0; k < 84; k += 8) D.rect(x + 10 + k, ty - 38, 2, 5, '8');
        disc(x + 30, ty, 9, '0'); disc(x + 120, ty, 9, '0'); disc(x + 30, ty, 4, '9'); disc(x + 120, ty, 4, '9');
        if (t > 60) { g.save(); g.globalAlpha = 0.3; g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(x + 140, ty - 20); g.lineTo(x + 240, ty - 40); g.lineTo(x + 240, ty + 6); g.closePath(); g.fill(); g.restore(); }
        this.beacon(x + 120, ty - 52, t, 0);
        if (t >= 110) D.spr('ruby', x + 2, ty - 46 + (out ? C.bob(t, 16, 1) : 0));
        if (out) C.alpha(C.pulse(t, 32, 0.3), () => D.text('WEE-OO', x + 120, ty - 72 + C.bob(t, 32, 1), 'p', { a: 'c', sh: '0' }));
      }
      if (t < 90) { if (t > 50) D.spr('slide', 38, 60 + rk * 116); if (t > 56 && t < 84) C.pop('WHEEE', 70, 94 + rk * 60, '7', t - 56, 28, {}); } else if (t < 110) D.spr('ruby', 38 + (t - 90) * 0.9, 176 - Math.abs(Math.sin((t - 90) / 10 * Math.PI)) * 2);
      if (t > 92 && t < 140) { D.rect(56, 166, 10, 10, '8'); D.rect(57, 167, 8, 2, '6'); if (t < 118) C.pop('BUCKET!', 60, 154, 'l', t - 92, 26, { rise: 4 }); }
      // the chief points: GO! GO!
      if (t > 140) { D.spr('chief', 54, 176); if (t < 300) C.pop('GO! GO!', 62, 164, 'l', (t - 140) % 40, Math.min(36, 300 - t + (t - 140) % 40), { squash: 1 }); }
      // the door rolling up over the bay (it is up by 60)
      const up = Math.min(156, t * 2.6); for (let y = 60; y < 216 - up; y += 6) { D.rect(30, y, 180, 5, '8'); D.rect(30, y + 5, 180, 1, '9'); }
      this.bell(120, 12, 8, t, ring);
      if (ring) { C.pop('CLANG', 70, 14, 'l', t % 16, 16, { sh: '0' }); C.pop('CLANG', 170, 14, 'l', (t + 8) % 16, 16, { sh: '0' }); }
    }
    g.restore();
  },
  storyPic(sc, t, f) {
    const g = D.g;
    g.save(); g.beginPath(); g.rect(0, 0, SW, 216); g.clip();
    if (sc === 'city' || sc === 'dawn') {
      SC.sky({ skin: sc === 'dawn' ? 'spire' : 'brick' }, 0, f, 0, 216);
      if (sc === 'dawn') { g.drawImage(SC.vgrad(SW, 216, ['1', 'H', 'u', 't', 'n', 'm'], [0, 0.3, 0.55, 0.75, 0.9, 1]), 0, 0); disc(120, 216, 30, 'l'); }
      // a tower on the right; a window lights, then the first flame
      D.rect(150, 40, 70, 176, sc === 'dawn' ? 'A' : '1'); for (let y = 48; y < 216; y += 16) for (let x = 156; x < 214; x += 12) D.rect(x, y, 7, 9, sc === 'dawn' ? 'z' : (hsh(x, y) < 0.15 ? 'm' : '2'));
      if (sc === 'city' && t > 200) SC.flame(168, 105, 7, 14, f, 3, Math.min(1, (t - 200) / 80));
    } else if (sc === 'match') {
      D.rect(0, 0, SW, 216, '0');
      // the cursed match struck in the dark: MATCHSTICK's gloved hand, the flame growing a face
      const k = Math.min(1, t / 120);
      D.rect(60, 150, 70, 10, 'F'); D.rect(60, 150, 70, 2, 'E'); disc(130, 155, 7, 'q'); disc(130, 154, 5, 'p');
      D.rect(40, 146, 26, 20, '2'); D.rect(42, 144, 20, 4, '2');
      if (t > 30) { SC.flame(118, 150, 26, 60, f, 5, k); if (t > 120) { D.rect(124, 120, 4, 3, '0'); D.rect(134, 120, 4, 3, '0'); D.rect(126, 130, 10, 2, '0'); D.px(126, 129, '0'); D.px(135, 129, '0'); } }
      for (let i = 0; i < 5; i++) { const x = 30 + i * 40, y = 40 + (i % 2) * 20; if (t > 160 + i * 10) { D.spr('bug', x, y, { flip: i & 1 }); } }
    } else if (sc === 'station') {
      // LADDER 9's quarters: the doors roll up, the truck's lights, the bell
      D.rect(0, 0, SW, 216, '1'); D.rect(10, 20, 220, 196, 'e'); for (let y = 24; y < 216; y += 6) D.rect(10, y, 220, 1, 'f');
      D.rect(30, 60, 180, 156, '0'); const up = Math.min(156, t * 1.2); for (let y = 60; y < 216 - up; y += 6) { D.rect(30, y, 180, 5, '8'); D.rect(30, y + 5, 180, 1, '9'); }
      D.text('LADDER 9', 120, 36, 'm', { a: 'c', s: 2 });
      if (up > 40) { const ty = 200; D.rect(50, ty - 30, 140, 26, 'q'); D.rect(50, ty - 30, 140, 2, 'p'); D.rect(50, ty - 16, 140, 3, '7'); D.rect(150, ty - 48, 40, 20, 'q'); D.rect(156, ty - 44, 26, 10, 'x'); D.rect(150, ty - 52, 40, 4, (f >> 3) & 1 ? 'p' : '7'); disc(80, ty, 9, '0'); disc(170, ty, 9, '0'); disc(80, ty, 4, '9'); disc(170, ty, 4, '9'); for (let x = 60; x < 150; x += 6) D.rect(x, ty - 36, 4, 2, '8'); }
      const sw = Math.sin(f / 3) * (t < 200 ? 3 : 0); disc(120 + sw, 12, 8, 'n'); disc(120 + sw, 11, 6, 'm');
    } else if (sc === 'heli' || sc === 'home') {
      g.drawImage(SC.vgrad(SW, 216, ['H', 'u', 't', 'n', 'm', 'l'], [0, 0.25, 0.5, 0.7, 0.85, 1]), 0, 0);
      D.rect(0, 170, SW, 46, '2'); for (let x = 0; x < SW; x += 30) D.rect(x, 140 - (x % 60) / 2, 26, 30 + (x % 60) / 2, '3');
      if (sc === 'heli') { const x = 120 + Math.sin(t / 50) * 20, y = 70; ell(x, y, 22, 9, 'q'); D.rect(x + 18, y - 3, 30, 4, 'q'); D.rect(x - 30, y - 14, 60, 2, '9'); D.rect(x - 10, y - 4, 14, 7, 'x'); D.rect(x - 14, y + 9, 30, 2, '9'); }
      else { const x = Math.min(160, -60 + t * 0.9); D.rect(x, 160, 70, 14, 'q'); D.rect(x + 50, 148, 20, 14, 'q'); D.rect(x + 54, 151, 12, 6, 'x'); D.rect(x, 166, 70, 2, '7'); disc(x + 14, 175, 5, '0'); disc(x + 58, 175, 5, '0'); D.spr('ruby', x + 20, 146); }
    }
    g.restore();
  },
  // the title logo: HOOK & LADDER in two rows of fire-red letters, gold edges, a ladder through the ampersand
  logo(cx, y) {
    const dl = this.dotLogo && this.dotLogo();
    if (dl) { D.g.drawImage(dl, Math.round(cx - dl.width / 2), y - 50); return; }
    const draw = (txt, s, yy, cols, ol) => {
      const w = D.tw(txt, s), x = Math.round(cx - w / 2);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1], [3, 3]]) D._t(txt, x + dx, yy + dy, ol, s);
      const g = D.g; cols.forEach((c, i) => { g.save(); g.beginPath(); g.rect(x - 2, yy + i * s * 7 / cols.length, w + 4, s * 7 / cols.length + 0.5); g.clip(); D._t(txt, x, yy, c, s); g.restore(); });
    };
    draw('HOOK', 4, y - 50, ['l', 'm', 'n', 'o', 'p', 'q'], '0');
    // the ampersand between two gold rules, like the lettering on the truck's door
    for (const s of [-1, 1]) { const x0 = s < 0 ? cx - 70 : cx + 18; D.rect(x0, y - 11, 52, 4, '0'); D.rect(x0 + 1, y - 10, 50, 1, 'l'); D.rect(x0 + 1, y - 9, 50, 1, 'n'); D.rect(s < 0 ? x0 + 48 : x0, y - 13, 4, 8, '0'); D.rect(s < 0 ? x0 + 49 : x0 + 1, y - 12, 2, 6, 'm'); }
    draw('&', 3, y - 19, ['7', '7', 'E', 'E'], '0');
    draw('LADDER', 4, y + 6, ['l', 'm', 'n', 'o', 'p', 'q'], '0');
    const t = this.S ? this.S.frame : 0; for (let i = 0; i < 9; i++) { const x = cx - 100 + ((i * 23 + t) % 200), yy = y - 48 + ((i * 17 + t * 2) % 90); if ((t + i) % 5) D.px(x, yy, i & 1 ? 'l' : 'n'); }
  },
});
})();
