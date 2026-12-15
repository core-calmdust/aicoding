/* HOOK & LADDER — the screens between stages, built from the fire house's own things (claude/bitbox-spec.md §2):
   the stage card is the dispatch (an alarm bell on a red enamel sign in gold-leaf letters, the teleprinter ticker, the
   truck's light bar sweeping), STAGE CLEAR is the incident report on the chief's clipboard with the red rubber stamp,
   CONTINUE? is the pump's pressure gauge running down with YES / NO on brass valve tags (the fire climbing toward a woman
   at the top window, Ruby's jet falling short), GAME OVER is the backdraft that throws Ruby into the chief's net, black
   with soot, and THE END is dawn over the city with the ladder raised.
   Attached to HookGame. */
(function () {
'use strict';
const { D } = BB;
const G = window.HookGame, SC = window.HookScenery;
const { ell, disc, line, hsh, SW, SH, PT, PB } = G._h;
const TINTS = G.TINTS;
const K = () => window.BBCard;
// gold-leaf lettering, as on the doors of the truck
// Ruby after the backdraft: soot over everything but the helmet
const SOOT = { b: '9', F: '2', m: '9', n: '1', '7': '9', s: 'q' };
const GOLD = { fill: ['l', 'm', 'm', 'n', 'n', 'o', 'o'], hi: 'l', ol: 'r', sh: '0', sd: 2 };


Object.assign(G, {
  /* ---------- shared pieces ---------- */
  // a red enamel sign: gold double pinstripe, corner flourishes, chrome rivets, a gloss on the top third
  enamel(x, y, w, h) {
    const C = K(); x = Math.round(x); y = Math.round(y);
    D.rect(x + 3, y + 3, w, h, '0');
    D.rect(x, y, w, h, 'r'); D.rect(x + 1, y + 1, w - 2, h - 2, 'q'); D.rect(x + 2, y + 2, w - 4, 1, 'p');
    C.dith(x + 2, y + 3, w - 4, Math.round(h / 3), 'p', 3);
    D.frame(x + 4, y + 4, w - 8, h - 8, 'm'); D.frame(x + 6, y + 6, w - 12, h - 12, 'n');
    for (const [cx, cy, sx, sy] of [[x + 6, y + 6, 1, 1], [x + w - 7, y + 6, -1, 1], [x + 6, y + h - 7, 1, -1], [x + w - 7, y + h - 7, -1, -1]]) {
      D.rect(Math.min(cx, cx + sx * 5), cy + sy * 2, 6, 1, 'm'); D.rect(cx + sx * 2, Math.min(cy, cy + sy * 5), 1, 6, 'm'); D.px(cx + sx * 4, cy + sy * 4, 'l');
    }
    for (const [rx, ry] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]]) { D.rect(rx, ry, 2, 2, '8'); D.px(rx, ry, '7'); }
  },
  // a chain of links from (x, y0) down to y
  chain(x, y0, y) { for (let yy = Math.round(y0); yy < y; yy += 3) { D.rect(Math.round(x) - 1, yy, 3, 2, (yy / 3) & 1 ? '8' : '9'); D.px(Math.round(x), yy, '1'); } },
  // the station's alarm bell: a brass-rimmed red dome on a bracket, the hammer chattering while it rings
  bell(cx, cy, r, t, ring) {
    const C = K(); cx = Math.round(cx); cy = Math.round(cy);
    D.rect(cx - 2, cy - r - 6, 4, 7, '9'); D.rect(cx - 6, cy - r - 8, 12, 3, '8'); D.rect(cx - 6, cy - r - 8, 12, 1, '7');
    C.disc(cx, cy, r + 1, 'n'); C.disc(cx, cy, r, 'q'); C.ring(cx, cy, r, 'o'); C.ring(cx, cy, r - 3, 'r');
    C.disc(cx - Math.round(r * 0.35), cy - Math.round(r * 0.35), Math.max(1, Math.round(r * 0.3)), 'p'); D.px(cx - Math.round(r * 0.45), cy - Math.round(r * 0.45), '7');
    C.disc(cx, cy, 2, '8'); D.px(cx - 1, cy - 1, '7');
    const hit = ring && (t >> 1) & 1, hx = cx + r + (hit ? 1 : 4), hy = cy + Math.round(r * 0.5);
    line(cx + 2, cy + r + 4, hx, hy, '9', 2); D.rect(hx - 2, hy - 2, 4, 4, '8'); D.px(hx - 2, hy - 2, '7');
    if (ring) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = (-0.5 + i * 0.5), d = r + 5 + ((t + i * 2) % 4);
      const x0 = cx + s * Math.cos(a) * d, y0 = cy + Math.sin(a) * d; line(x0, y0, x0 + s * Math.cos(a) * 4, y0 + Math.sin(a) * 4, 'l');
    }
  },
  // a rotating beacon on a light bar: the beam sweeps across and back, the dome flares as it faces you
  beacon(cx, cy, t, ph) {
    const C = K(), a = t * 0.16 + ph, c = Math.cos(a), face = Math.sin(a);
    if (Math.abs(c) > 0.15) {
      const L = 90 * Math.abs(c), dir = Math.sign(c), g = D.g;
      g.fillStyle = C.pat('p', Math.round(2 + 4 * Math.abs(c)), 0);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dir * L, cy - 10 - L * 0.08); g.lineTo(cx + dir * L, cy + 10 + L * 0.08); g.closePath(); g.fill();
    }
    C.disc(cx, cy, 6, 'r'); C.disc(cx, cy, 5, face > 0.3 ? 'p' : 'q'); D.rect(cx - 2, cy - 3, 2, 2, face > 0.3 ? '7' : 's');
    if (face > 0.7) { C.ring(cx, cy, 8, 'p'); C.spark(cx, cy, 3, '7', 's'); }
  },
  personsReported() { return this.S.win.filter(w => w.vic).length + (this.S.gonds || []).filter(g => g.vic).length + (this.S.roofN || 0); },

  /* ---------- the stage card: DISPATCH ---------- */
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, C = K(), g = D.g, e = this.introLen() - 170;   // e: the card stays longer when it brings something NEW
    C.dim(SW, SH, '1', 10 * C.k(t, 0, 12) * (1 - C.k(t, 152 + e, 168 + e)), PT, PB);
    g.save(); g.beginPath(); g.rect(0, PT, SW, PB - PT); g.clip();
    // the teleprinter ticker along the top
    if (t > 4 && t < 166 + e) {
      const ty = PT + 6 + Math.round((1 - C.out(C.k(t, 4, 14))) * -16);
      D.rect(0, ty, SW, 12, '0'); D.rect(0, ty, SW, 1, 'r'); D.rect(0, ty + 11, SW, 1, 'r');
      const msg = ' ALARM ★ ' + def.sub + ' ★ ' + (def.rows.length + 1) + ' FLOORS ★ LADDER 9 RESPOND ★', w = D.tw(msg) + 8;
      const x0 = SW - ((t - 4) * 1.6) % w; for (let x = x0 - w; x < SW; x += w) D.text(msg, Math.round(x), ty + 3, 'n', { sh: false });
      if ((t >> 3) & 1) D.rect(4, ty + 3, 3, 6, 'p');
    }
    // the sign drops in on its chains, bounces, and the bell rings
    const W = 204, H = 74, sx = (SW - W) / 2, sy = Math.round(92 - (1 - C.bounce(C.k(t, 6, 30))) * 170 - C.inn(C.k(t, 146 + e, 166 + e)) * 230);
    if (sy + H + 60 > PT) {
      this.chain(sx + 30, PT, sy); this.chain(sx + W - 30, PT, sy);
      this.enamel(sx, sy, W, H);
      this.bell(120, sy - 4, 11, t, t > 26 && t < 100);
      if (S.round > 1) D.text('ROUND ' + S.round, 120, sy + 9, 'l', { a: 'c', sh: 'r' });
      const head = 'STAGE ' + C.num(S), sty = Object.assign({ s: 3, sp: head.length > 7 ? -3 : 0, a: 'c' }, GOLD);
      C.big(head, 120, sy + (S.round > 1 ? 19 : 14), Object.assign(sty, { fx: i => { const k = C.k(t, 22 + i * 3, 30 + i * 3); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -(1 - k) * 10, alpha: k } : null; } }));
      if (t > 40) { D.text(def.name, 120, sy + 46, 'D', { a: 'c', sh: 'r' }); D.text(def.sub, 120, sy + 58, 'G', { a: 'c', sh: 'r' }); }
      // the light bar under it, beacons sweeping
      if (t > 30) {
        const ly = sy + H + 18; D.rect(60, ly - 3, 120, 7, '9'); D.rect(60, ly - 3, 120, 1, '7'); D.rect(60, ly + 3, 120, 1, '1');
        for (let x = 70; x < 170; x += 8) D.rect(x, ly - 1, 4, 3, ((x >> 3) + (t >> 3)) & 1 ? 'p' : '7');
        this.beacon(60, ly, t, 0); this.beacon(180, ly, t, Math.PI);
      }
      // persons reported
      if (t > 60) {
        const py = sy + H + 40, n = this.personsReported();
        D.text('PERSONS REPORTED', 120, py, 'E', { a: 'c', sh: '0' });
        C.big(String(n), 120, py + 12, Object.assign({ s: 2, a: 'c', fx: () => (C.k(t, 60, 70) < 1 ? { alpha: C.k(t, 60, 70) } : null) }, GOLD));
        if (def.nw && !S.tut) this.newPlate(def.nw, py + 30, t);
        else for (let i = 0; i < Math.min(n, 12); i++) { if (t > 70 + i * 4) D.spr((t >> 3) + i & 1 ? 'vicA' : 'vicB', 120 - Math.min(n, 12) * 7 + i * 14, py + 34, { tint: TINTS[(i * 3 + 1) % TINTS.length] }); }
      }
    }
    g.restore();
  },

  // what this stage brings that the earlier ones did not: a hazard-striped plate, NEW! blinking on its corner
  newPlate(k, y, t) {
    const C = K(), en = G.NW[k], ja = this.ja() && G.JA.nw[k]; if (!en) return;
    if (t < 84) return;
    const h = ja ? 56 : 42, x = 18, w = SW - 36, sl = Math.round((1 - C.out(C.k(t, 84, 100))) * 260), x0 = x + sl;
    D.rect(x0 + 2, y + 2, w, h, '0');
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (i < 3 || j < 3 || i >= w - 3 || j >= h - 3) D.px(x0 + i, y + j, ((i + j) >> 2) & 1 ? 'm' : '1');
    D.rect(x0 + 3, y + 3, w - 6, h - 6, '1'); D.rect(x0 + 3, y + 3, w - 6, 1, '2');
    D.text(en[0], x0 + w / 2, y + 7, 'm', { a: 'c', sh: '0' });
    if (ja) ja.forEach((l, i) => this.jtext(l, x0 + w / 2, y + 18 + i * 18, '7', { a: 'c' }));
    else for (let i = 1; i < 3; i++) D.text(en[i], x0 + w / 2, y + 9 + i * 10, '7', { a: 'c', sh: '0' });
    // the NEW! tag
    const on = (t >> 3) & 1, tx = x0 - 4, ty = y - 6;
    D.rect(tx, ty, 30, 11, on ? 'p' : 'q'); D.rect(tx, ty, 30, 1, on ? 't' : 'p'); D.rect(tx + 1, ty + 11, 30, 1, '0');
    D.text('NEW!', tx + 15, ty + 2, '7', { a: 'c', sh: false });
  },

  /* ---------- STAGE CLEAR: FIRE OUT!, then the incident report ---------- */
  drawClear() {
    const S = this.S, t = S.t, C = K(), g = D.g;
    if (t < 204) {
      // the fire knocked down: a gold-leaf FIRE OUT! slides in on an enamel strip, steam curling up around it
      const k = C.out(C.k(t, 0, 16)), out = C.inn(C.k(t, 186, 204)), W = 196, H = 44, sx = Math.round((SW - W) / 2 - (1 - k) * 260 + out * 260), sy = 128;
      for (let i = 0; i < 10; i++) { const st = (t * 0.7 + i * 23) % 80, x = 20 + i * 22 + Math.sin(t / 20 + i) * 6; C.disc(x, sy + 60 - st, 2 + st / 14, st > 60 ? '9' : '8'); }
      this.enamel(sx, sy, W, H);
      C.big('FIRE OUT!', sx + W / 2, sy + 13, Object.assign({ s: 2, a: 'c', fx: i => { const q = C.k(t, 10 + i * 3, 18 + i * 3); return q <= 0 ? { hide: 1 } : q < 1 ? { dy: -Math.sin(q * Math.PI) * 8 } : null; } }, GOLD));
      if (t > 60) D.text(S.roofSaved < S.roofN ? 'ROOF PARTY COMING DOWN!' : 'BUILDING SAFE', 120, sy + H + 10, (t >> 4) & 1 ? 'l' : 'D', { a: 'c', sh: '0' });
      // down on the street the people she saved jump for joy and the chief throws his helmet up
      if (t > 24) {
        const up = C.out(C.k(t, 24, 40)), base = Math.round(PB - 6 - up * 34);
        D.rect(0, base + 26, SW, PB - base - 26, '1');
        for (let i = 0; i < 6; i++) { const hop = Math.max(0, Math.sin((t + i * 11) / 7)) * 8; D.spr(((t >> 3) + i) & 1 ? 'vicA' : 'vicB', 14 + i * 34 + (i > 2 ? 30 : 0), Math.round(base + 4 - hop), { s: 1.5, tint: TINTS[(i * 3 + 1) % TINTS.length] }); }
        const hk = ((t - 24) % 70) / 70, hy = base - Math.sin(hk * Math.PI) * 60;
        D.spr('chief', 112, base - 4, { s: 1.5 }); D.rect(114, Math.round(hy - 8), 18, 5, 'D'); D.rect(116, Math.round(hy - 11), 14, 4, 'D'); D.rect(120, Math.round(hy - 10), 6, 3, 'm');
        if ((t >> 4) & 1) D.text('HOORAY!', 120, base - 30, 'm', { a: 'c', sh: '0' });
      }
      return;
    }
    C.dim(SW, SH, '1', 12 * C.k(t, 204, 220), PT, PB);
    const drop = C.out(C.k(t, 206, 226)), bx = 22, by = Math.round(36 + (1 - drop) * 300), bw = 196, bh = 258;
    // the clipboard
    D.rect(bx + 3, by + 3, bw, bh, '0'); D.rect(bx, by, bw, bh, 'f'); D.rect(bx + 1, by + 1, bw - 2, bh - 2, 'e'); D.rect(bx + 1, by + 1, bw - 2, 1, 'd');
    const px = bx + 9, py = by + 14, pw = bw - 18, ph = bh - 22;
    D.rect(px + 2, py + 2, pw, ph, 'f'); D.rect(px, py, pw, ph, 'D');
    for (let y = py + 46; y < py + ph - 6; y += 16) D.rect(px + 4, y, pw - 8, 1, 'E');
    D.rect(px + 14, py + 40, 1, ph - 44, 's');
    D.rect(120 - 30, by - 4, 60, 14, '9'); D.rect(120 - 30, by - 4, 60, 2, '7'); D.rect(120 - 30, by + 9, 60, 1, '1'); D.rect(120 - 20, by - 8, 40, 5, '8'); D.rect(120 - 20, by - 8, 40, 1, '7');
    for (const rx of [94, 144]) { D.rect(rx, by + 1, 2, 2, '7'); }
    // the form
    C.big('INCIDENT REPORT', 120, py + 8, { s: 1, fill: ['1'], a: 'c' });
    D.rect(px + 10, py + 18, pw - 20, 1, 'q'); D.rect(px + 10, py + 20, pw - 20, 1, 'q');
    D.text('LADDER 9  STAGE ' + C.num(S), 120, py + 25, '9', { a: 'c', sh: false });
    D.text(this.def().name, 120, py + 34, '2', { a: 'c', sh: false });
    const tb = S.tb || {}, P = S.P;
    const rows = [['SAVED ' + (S.saved + S.roofN), tb.saved], ['FIRES OUT ' + S.out, tb.out], ['WATER ' + Math.round(P.water) + '%', tb.water], ['BUILDING ' + Math.round(S.struct) + '%', tb.struct], ['NO MISS', tb.nomiss], ['ALL SAVED', tb.all]];
    rows.forEach((r, i) => {
      if (t < 222 + i * 16) return; const y = py + 49 + i * 16, v = r[1] || 0;
      D.frame(px + 4, y - 1, 8, 8, '9'); if (v) { line(px + 5, y + 3, px + 7, y + 5, 'q'); line(px + 7, y + 5, px + 12, y - 2, 'q'); }
      D.text(r[0], px + 18, y, v ? '1' : '9', { sh: false });
      const vs = String(v), vx = px + pw - 6, lx = px + 22 + D.tw(r[0]); for (let x = lx; x < vx - D.tw(vs) - 4; x += 4) D.px(x, y + 6, '8');
      D.text(vs, vx, y, v ? 'q' : '9', { a: 'r', sh: false });
    });
    if (t > 222 + 6 * 16) {
      const y = py + 49 + 6 * 16 + 2; D.rect(px + 18, y - 3, pw - 24, 1, '1');
      const tot = (tb.saved || 0) + (tb.out || 0) + (tb.water || 0) + (tb.struct || 0) + (tb.nomiss || 0) + (tb.all || 0);
      D.text('TOTAL', px + 18, y, '1', { sh: false }); D.text(String(tot), px + pw - 6, y, 'q', { a: 'r', sh: false });
      D.text('SCORE', px + 18, y + 16, '9', { sh: false }); D.text(D.num(S.score, 7), px + pw - 6, y + 16, '1', { a: 'r', sh: false });
    }
    // the chief signs, then the stamp comes down
    if (t > 330) {
      const k = C.k(t, 330, 370), sx0 = px + pw - 70, sy0 = py + ph - 18;
      D.text('CHIEF', sx0 - 34, sy0 - 3, '9', { sh: false });
      for (let i = 0; i < Math.round(k * 50); i++) D.px(sx0 + i, sy0 + Math.round(Math.sin(i / 3) * 3 + Math.sin(i / 7) * 2), '2');
    }
    if (t > 312) {
      const k = C.k(t, 312, 318), word = S.allSaved ? 'ALL CLEAR' : 'FIRE OUT', sc = 1 + (1 - k) * 0.9;
      g.save(); g.translate(124, py + 192); g.rotate(-0.14); g.scale(sc, sc); if (k < 1) g.globalAlpha = 0.5;
      const w = D.tw(word, 2) + 16; D.frame(-w / 2, -14, w, 28, 'q'); D.frame(-w / 2 + 2, -12, w - 4, 24, 'q'); D.frame(-w / 2 + 1, -13, w - 2, 26, 'q');
      D.text(word, 0, -7, 'q', { a: 'c', s: 2, sh: false });
      C.dith(-w / 2, -14, w, 28, 'D', 3, 1);
      g.restore();
    }
    // Ruby, at the corner of the board, gives a thumbs-up
    if (t > 240) D.spr('ruby', bx + bw - 22, by + bh - 20 + Math.round(Math.max(0, Math.sin((t - 240) / 9)) * -2), { s: 2 });
  },

  /* ---------- CONTINUE?: the pump's pressure gauge ---------- */
  gaugeFace() {
    if (this._gface) return this._gface;
    const R = 54, cv = document.createElement('canvas'); cv.width = cv.height = R * 2 + 4; const old = D.use(cv.getContext('2d'));
    const C = K(), cx = R + 2, cy = R + 2;
    C.disc(cx, cy, R, '1'); C.disc(cx, cy, R - 1, '9'); C.disc(cx, cy, R - 3, '8'); C.disc(cx - 1, cy - 1, R - 5, '7'); C.disc(cx, cy, R - 6, 'D');
    C.ring(cx, cy, R - 6, '9');
    for (let i = 0; i <= 45; i++) {
      const v = i / 5, a = (225 - v / 9 * 270) * Math.PI / 180, major = i % 5 === 0, r0 = R - 10, r1 = major ? R - 16 : R - 13;
      if (v <= 3) for (let r = R - 12; r <= R - 9; r++) D.rect(Math.round(cx + Math.cos(a) * r), Math.round(cy - Math.sin(a) * r), 2, 2, 'p');
      line(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0, cx + Math.cos(a) * r1, cy - Math.sin(a) * r1, v <= 3 ? 'q' : '1');
      if (major) D.text(String(v), Math.round(cx + Math.cos(a) * (R - 23)), Math.round(cy - Math.sin(a) * (R - 23)) - 3, v <= 3 ? 'q' : '1', { a: 'c', sh: false });
    }
    D.text('PSI', cx, cy + 9, '9', { a: 'c', sh: false });
    D.use(old); return (this._gface = cv);
  },
  drawContinue() {
    const S = this.S, t = S.t, C = K(), g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), cs = S.cs || 0, late = n <= 3;
    C.dim(SW, SH, '1', Math.min(13, t / 1.5), PT, PB);
    g.save(); g.beginPath(); g.rect(0, PT, SW, PB - PT); g.clip();
    // the header sign
    const hy = Math.round(30 - (1 - C.out(C.k(t, 0, 14))) * 80); this.enamel(20, hy, 200, 34);
    C.big('CONTINUE?', 120, hy + 10, Object.assign({ s: 2, a: 'c' }, GOLD));
    // the gauge on its pipe; steam escapes as it runs low
    const cx = 120, cy = 150, R = 54;
    const p0 = hy + 37; D.rect(cx - 6, p0, 12, cy - R - p0 + 4, 'o'); D.rect(cx - 6, p0, 3, cy - R - p0 + 4, 'n'); D.rect(cx + 4, p0, 2, cy - R - p0 + 4, 'e'); D.rect(cx - 9, p0, 18, 3, 'n');
    D.rect(cx - 9, cy - R - 8, 18, 6, 'n'); D.rect(cx - 9, cy - R - 8, 18, 1, 'm'); D.rect(cx - 9, cy - R - 3, 18, 1, 'e');
    g.drawImage(this.gaugeFace(), cx - R - 2, cy - R - 2);
    const v = Math.max(0, 9 - t / 60), jit = late ? Math.sin(t * 1.9) * 0.04 : 0, a = (225 - v / 9 * 270) * Math.PI / 180 + jit;
    line(cx - Math.cos(a) * 8, cy + Math.sin(a) * 8, cx + Math.cos(a) * (R - 12), cy - Math.sin(a) * (R - 12), 'q', 2);
    C.disc(cx, cy, 5, '9'); C.disc(cx, cy, 3, '8'); D.px(cx - 1, cy - 1, '7');
    const pop = (t % 60) < 6 ? 1 - (t % 60) / 6 : 0;
    C.big(String(n), cx, cy + 21 - Math.round(pop * 3), { s: 3, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['2', '2', '1', '1', '1', '1', '1'], a: 'c', sh: late ? 'r' : '8', sd: 1 });
    if (late) for (let i = 0; i < 6; i++) { const st = (t * 1.3 + i * 13) % 40, sxp = cx + 10 + st * (i & 1 ? 0.9 : 0.5) + i, syp = cy - R - 6 - st * 0.7; C.disc(sxp, syp, 1 + st / 10, st > 28 ? '9' : '8'); }
    if (late && (t % 60) < 8) D.text('HISS!', cx + 40, cy - R - 2, 'D', { a: 'c', sh: '1' });
    // the story: the fire climbs the tower on the left a floor every two seconds toward the woman at the top window, while
    // Ruby's hose on the right reaches less far every second as the pressure runs down
    this.tower(t, Math.min(4, t / 120 + 0.5), late);
    this.rubyHose(t, v / 9, late);
    // YES / NO on brass valve tags hanging from the rail
    const ry = 222; D.rect(40, ry, 160, 3, '9'); D.rect(40, ry, 160, 1, '7'); D.rect(36, ry - 2, 6, 7, '8'); D.rect(198, ry - 2, 6, 7, '8');
    [['YES', 84], ['NO', 156]].forEach(([w, x], i) => {
      const on = cs === i, sw = on ? Math.sin(t / 8) * 0.18 : 0, tx = x, ty = ry + 3;
      g.save(); g.translate(tx, ty); g.rotate(sw);
      this.chain(0, 0, 10);
      C.disc(0, 28, 18, on ? 'o' : 'e'); C.disc(0, 28, 17, on ? 'n' : 'F'); C.disc(-1, 27, 14, on ? 'm' : 'F'); C.ring(0, 28, 14, on ? 'o' : 'e');
      C.disc(0, 14, 2, '1');
      D.text(w, 0, 25, on ? 'r' : 'f', { a: 'c', sh: false });
      g.restore();
      if (on && (t >> 3) & 1) D.text('>', x - 32, ry + 27, 'l', { sh: '0' });
    });
    D.text('CREDIT ' + BB.contN(S), 120, 284, 'm', { a: 'c', sh: '0' });
    g.restore();
  },

  /* ---------- the story of CONTINUE? / GAME OVER (こあ 2026-12-12「幕間は物語に沿った動きのある演出に」) ---------- */
  // the burning tower at the left edge: four windows, the lowest `fire` of them burning (fractions grow in); the woman in the
  // top one calls for help, and panics once the fire is under her. blast >= 0: frames since the top window blew out
  tower(t, fire, late, blast) {
    const C = K(), x = 0, w = 58, f = this.S.frame || t;
    D.rect(x, 70, w, 160, '2'); D.rect(x + w, 70, 2, 160, '1'); C.dith(x, 70, w, 160, '3', 3, 0);
    for (let y = 74; y < 230; y += 6) for (let xx = x + ((y / 6) & 1) * 5; xx < x + w; xx += 10) D.rect(xx, y, 9, 1, '1');
    D.rect(x, 66, w + 4, 4, '9'); D.rect(x, 66, w + 4, 1, '8');
    for (let i = 0; i < 4; i++) {
      const wy = 196 - i * 38, wx = x + 16, burn = Math.max(0, Math.min(1, fire - i)), top = i === 3;
      D.rect(wx - 2, wy - 2, 30, 26, '1'); D.rect(wx, wy, 26, 22, burn > 0 ? 'o' : '0'); if (burn > 0) C.dith(wx, wy, 26, 22, 'n', Math.round(burn * 4), 0);
      D.rect(wx - 3, wy + 22, 32, 3, '8');
      if (top && !(blast >= 0)) { const pan = late || burn > 0; D.spr(pan ? 'vicP' : (t >> 4) & 1 ? 'vicA' : 'vicB', wx + 5 + (pan ? ((t >> 1) & 1) : 0), wy + 4, { tint: TINTS[1] }); if ((t >> 3) & 1 || pan) D.text('HELP!', wx + 13, wy - 10, pan ? 'p' : 'D', { a: 'c', sh: '1' }); }
      if (burn > 0) SC.flame(wx + 13, wy + 22, 26 * burn, 20 + 14 * burn, f, 31 + i, burn);
      if (burn > 0.6) SC.flame(wx + 13, wy - 2, 18, 12 * burn, f, 51 + i, burn * 0.7);   // licking up the wall
    }
    if (fire > 0) for (let i = 0; i < 5; i++) { const st = (t * 0.6 + i * 31) % 120; SC.puff(10 + i * 10 + Math.sin(t / 20 + i) * 4, 220 - fire * 34 - st, 4 + st / 12, '9', st / 120); }
  },
  // Ruby in the bucket at the right, the ladder running down off the screen; p 0..1 is the water pressure: the jet reaches
  // the tower at full pressure and falls short as it drops, sputtering at the end
  rubyHose(t, p, late, soot) {
    const C = K(), bx = 212, by = 120;
    for (let i = 0; i < 12; i++) { const u = i / 11; line(bx + 4 + u * 40 - 3, by + 4 + u * 200, bx + 4 + u * 40 + 3, by + 4 + u * 200, '9'); }
    line(bx + 1, by + 4, bx + 41, by + 204, '8', 2); line(bx + 7, by + 4, bx + 47, by + 204, '7', 2);
    D.spr('rubyS', bx - 14, by - 32, { s: 2, flip: true });
    D.rect(bx - 12, by - 14, 24, 13, 'q'); D.rect(bx - 12, by - 14, 24, 1, 'p'); D.rect(bx - 12, by - 8, 24, 3, '7'); D.text('9', bx, by - 9, 'q', { a: 'c', sh: false }); D.rect(bx - 12, by - 2, 24, 2, '1');
    // the jet: a parabola out of the nozzle; it breaks up as the pressure goes
    const nx = bx - 16, ny = by - 18, vx = -(1.2 + p * 3.1), vy = -1.6 - p * 0.6;
    for (let i = 0; i < 70; i++) {
      const s = i * 1.6, x = nx + vx * s, y = ny + vy * s + 0.045 * s * s, ph = (i + (t >> 1)) % 6;
      if (y > 300 || x < 4) break; if (p < 0.35 && ph > 2) continue; if (p < 0.12 && i > 8) break;
      D.rect(Math.round(x), Math.round(y), 2, 2, ph < 2 ? '7' : 'x');
    }
    if (late && (t >> 4) & 1) D.text("C'MON!", bx - 2, by - 48, 'D', { a: 'c', sh: '1' });
  },
  // GAME OVER, the punch line: the hose gives out (PFFT...), the top window blows — BACKDRAFT! — the fireball throws Ruby off
  // the ladder, black with soot, and she drops into the chief's net at the bottom, coughing smoke; then the sign comes down
  drawOver() {
    const S = this.S, t = S.t, C = K(), g = D.g, f = S.frame || t;
    C.dim(SW, SH, '1', Math.min(13, 6 + t / 3), PT, PB);
    g.save(); g.beginPath(); g.rect(0, PT, SW, PB - PT); g.clip();
    const BL = 26, HIT = 44, LAND = 92;
    this.tower(t, 4, true, t >= BL ? t - BL : -1);
    // the backdraft: the top window blows out and a fireball rolls across to the ladder
    if (t >= BL - 8 && t < BL) for (let i = 0; i < 3; i++) D.rect(18 + i * 8, 120 - 4 + ((t + i) & 1), 6, 1, 'p');
    if (t >= BL && t < HIT + 24) {
      const k = C.k(t, BL, HIT), fx = 30 + k * 170, fy = 132 - Math.sin(k * Math.PI) * 18, r = 10 + k * 14 + (t >= HIT ? (t - HIT) * 1.4 : 0), fade = t >= HIT ? (t - HIT) / 24 : 0;
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.3, d = r * 0.45; C.disc(fx + Math.cos(a) * d - k * 8, fy + Math.sin(a) * d, r * 0.55 * (1 - fade), fade > 0.5 ? '9' : i & 1 ? 'n' : 'o'); }
      C.disc(fx, fy, r * 0.5 * (1 - fade), fade > 0.3 ? 'o' : 'm'); C.disc(fx - 2, fy - 2, r * 0.25 * (1 - fade), 'l');
      for (let i = 0; i < 8; i++) { const q = ((t - BL) * 3 + i * 9) % 30; D.px(fx - q * 2 - i, fy - 10 + i * 3, i & 1 ? 'l' : 'n'); }
      if (t < HIT + 16) D.text(t < HIT ? 'BACKDRAFT!' : 'FWOOMP!', 120, 84 - Math.round(C.k(t, BL, BL + 8) * 6), t < HIT ? 'p' : 'm', { a: 'c', s: t >= HIT && t < HIT + 4 ? 2 : 1, sh: '1' });
    }
    // Ruby: on the ladder, the hose dribbling, until the fireball reaches her; then she flies
    const bx = 212, by = 120;
    if (t < HIT) {
      for (let i = 0; i < 12; i++) { const u = i / 11; line(bx + 4 + u * 40 - 3, by + 4 + u * 200, bx + 4 + u * 40 + 3, by + 4 + u * 200, '9'); }
      line(bx + 1, by + 4, bx + 41, by + 204, '8', 2); line(bx + 7, by + 4, bx + 47, by + 204, '7', 2);
      D.spr(t < BL ? 'ruby' : 'rubyS', bx - 14, by - 32, { s: 2, flip: true });
      D.rect(bx - 12, by - 14, 24, 13, 'q'); D.rect(bx - 12, by - 14, 24, 1, 'p'); D.rect(bx - 12, by - 8, 24, 3, '7'); D.text('9', bx, by - 9, 'q', { a: 'c', sh: false }); D.rect(bx - 12, by - 2, 24, 2, '1');
      for (let i = 0; i < 3; i++) { const q = (t * 2 + i * 9) % 26; D.rect(bx - 17 - (q >> 3), by - 16 + q, 1, 2, 'x'); }
      if (t < BL) D.text('PFFT...', bx - 20, by - 46, '8', { a: 'c', sh: '1' });
    } else {
      // the bucket, empty, swings on; the ladder stays
      for (let i = 0; i < 12; i++) { const u = i / 11; line(bx + 4 + u * 40 - 3, by + 4 + u * 200, bx + 4 + u * 40 + 3, by + 4 + u * 200, '9'); }
      line(bx + 1, by + 4, bx + 41, by + 204, '8', 2); line(bx + 7, by + 4, bx + 47, by + 204, '7', 2);
      C.dith(bx - 12, by - 14, 24, 13, '1', 4, 0);
    }
    // the chief's net at the bottom
    const nx = 120, ny = 266, bounce = t >= LAND && t < LAND + 30 ? Math.round(Math.sin((t - LAND) / 30 * Math.PI * 3) * 5 * (1 - (t - LAND) / 30)) : 0;
    D.spr('chief', nx - 66, ny - 36, { s: 2 }); D.spr('chief', nx + 38, ny - 36, { s: 2, flip: true });
    ell(nx, ny + 2 + Math.max(0, bounce), 40, 7, '1'); ell(nx, ny + Math.max(0, bounce), 38, 5, '7');
    for (let x = -34; x <= 34; x += 6) D.rect(nx + x, ny - 3 + Math.max(0, bounce), 1, 6, '8');
    D.rect(nx - 40, ny - 1, 3, 3, 'q'); D.rect(nx + 37, ny - 1, 3, 3, 'q');
    if (t >= HIT) {
      // up, over and down into the net; black with soot from the blast, two white eyes, hair standing on end
      const k = Math.min(1, (t - HIT) / (LAND - HIT)), x = Math.round(bx - 14 + (nx - 14 - bx + 14) * k), y = Math.round(by - 32 + (ny - 30 - by + 32) * k - Math.sin(k * Math.PI) * 90) + (k >= 1 ? -bounce : 0);
      const rot = k < 1 ? (t - HIT) * 0.32 : 0;
      if (k < 1) for (let i = 1; i < 5; i++) SC.puff(x + 14 + i * 6, y + 14 + i * 9 * (k < 0.5 ? 1 : -1), 3 + i, '9', i / 5);
      D.spr('ruby', x, y, { s: 2, tint: SOOT, rot });
      if (k >= 1) {
        D.rect(x + 14, y + 12, 4, 4, '7'); D.rect(x + 16, y + 14, 2, 2, '0'); D.rect(x + 20, y + 12, 3, 4, '7'); D.rect(x + 21, y + 14, 2, 2, '0');
        for (let i = 0; i < 7; i++) D.rect(x + 4 + i * 3, y - 2 - ((i * 5) % 4) - ((t >> 3) + i & 1), 2, 4, '1');
        const ct = (t - LAND - 30) % 70;
        if (t > LAND + 30 && ct < 40) { const q = ct / 40; C.ring(x + 14 - q * 10, y + 20 - q * 34, 2 + q * 6, q < 0.6 ? '8' : '9'); if (ct < 16) D.text('COUGH!', x + 34, y - 6, '8', { a: 'c', sh: '1' }); }
      }
      if (t >= LAND && t < LAND + 22) D.text('BOING!', nx, ny - 54 - (t - LAND) / 3, 'D', { a: 'c', sh: '1' });
    }
    // the sign: hangs from two chains, then the left one snaps and it swings down by the right
    const W = 196, H = 44, sx = 22, T0 = 110, drop = C.out(C.k(t, T0, T0 + 16)), sy = Math.round(84 - (1 - drop) * 140), snap = T0 + 70;
    if (t > T0) {
      const ax = sx + W - 26, ay = sy;
      this.chain(ax, PT, ay);
      let ang = 0;
      if (t >= snap) { const k = C.k(t, snap, snap + 24); ang = -(C.bounce(k) * 0.5 + (k >= 1 ? C.swing(t - snap - 24, 50, 80) * 0.05 : 0)); }
      else this.chain(sx + 26 + (t > snap - 10 ? ((t & 1) ? 1 : -1) : 0), PT, ay);
      if (t >= snap && t < snap + 30) { const k = (t - snap) / 30; for (let i = 0; i < 5; i++) D.rect(sx + 26 + (i - 2) * k * 10, ay - 10 + k * k * 60 + i * 3, 3, 2, '8'); }
      g.save(); g.translate(ax, ay); g.rotate(ang); g.translate(-ax, -ay);
      this.enamel(sx, sy, W, H);
      C.big('GAME OVER', sx + W / 2, sy + 14, Object.assign({ s: 2, a: 'c' }, GOLD));
      C.dith(sx + 2, sy + 2, W * 0.4, H - 4, '1', t > snap ? 5 : 3, 1);
      g.restore();
    }
    if (t > 150) D.text('THE FIRE WON THIS ONE...', 120, 190, (t >> 5) & 1 ? 'E' : '8', { a: 'c', sh: '1' });
    if (S.score > 0 && t > 150) D.text('SCORE ' + D.num(S.score), 120, 204, '7', { a: 'c', sh: '1' });
    g.restore();
  },

  /* ---------- THE END: dawn over the city, the ladder raised ---------- */
  drawTheEnd() {
    const S = this.S, t = S.t, C = K(), g = D.g, f = S.frame || t;
    g.drawImage(SC.vgrad(SW, 236, ['1', 'H', 'u', 't', 'n', 'm', 'l'], [0, 0.22, 0.45, 0.66, 0.82, 0.93, 1]), 0, 0);
    const sun = Math.round(236 - C.out(C.k(t, 0, 240)) * 40); C.disc(120, sun, 30, 'l'); C.disc(120, sun, 24, 'D');
    for (let i = 0; i < 30; i++) { const x = (i * 97 + 13) % 240, y = (i * 61 + 7) % 90; if (((t >> 4) + i) % 6) D.px(x, y, i % 3 ? '5' : '6'); }
    // the skyline, two rows, a few windows still lit
    for (const [lay, col, base] of [[0, 'v', 230], [1, 'H', 236]]) for (let i = 0; i < 14; i++) {
      const bw = 16 + Math.floor(hsh(i, lay + 3) * 18), bh = 40 + Math.floor(hsh(i, lay + 7) * (lay ? 70 : 100)), x = Math.floor(i * 19 + hsh(i, lay) * 12) - 10;
      D.rect(x, base - bh, bw, bh, col); if (hsh(i, 5 + lay) < 0.3) D.rect(x + (bw >> 1) - 1, base - bh - 8, 2, 8, col);
      for (let y = base - bh + 5; y < base - 6; y += 8) for (let xx = x + 3; xx < x + bw - 3; xx += 6) if (hsh(xx, y + lay) < 0.1) D.rect(xx, y, 3, 4, 'm');
    }
    D.rect(0, 236, SW, 84, '1'); D.rect(0, 236, SW, 2, '9'); for (let x = (-(t >> 1)) % 30; x < SW; x += 30) D.rect(x, 290, 16, 2, '8');
    // the helicopter crossing
    { const hx = 280 - (t * 0.6) % 380, hy = 54 + Math.sin(t / 30) * 3; ell(hx, hy, 14, 6, 'q'); D.rect(hx + 10, hy - 2, 18, 3, 'q'); D.rect(hx - 6, hy - 3, 8, 5, 'x'); D.rect(hx - 18 + ((t >> 1) & 1) * 4, hy - 9, 32, 1, '9'); D.rect(hx - 8, hy + 6, 18, 1, '9'); D.rect(hx + 26, hy - 5 + ((t >> 1) & 1) * 2, 1, 6, '9'); }
    // the truck, its ladder raised over the street, Ruby on the top rung waving; the people she saved below
    const tx = 30, ty = 270;
    const lx0 = tx + 40, ly0 = ty - 18, lx1 = 196, ly1 = 132;
    for (let i = 0; i <= 14; i++) { const u = i / 14; line(lx0 + (lx1 - lx0) * u - 3, ly0 + (ly1 - ly0) * u - 3, lx0 + (lx1 - lx0) * u + 3, ly0 + (ly1 - ly0) * u + 3, '9'); }
    line(lx0 - 3, ly0 - 3, lx1 - 3, ly1 - 3, '8', 2); line(lx0 + 3, ly0 + 3, lx1 + 3, ly1 + 3, '7', 2);
    D.spr((t >> 4) & 1 ? 'rubyS' : 'ruby', lx1 - 8, ly1 - 18);
    for (let i = 0; i < 26; i++) { const u = ((t * 0.02 + i / 26) % 1), x = lx1 + 10 + u * 50, y = ly1 - 6 - Math.sin(u * Math.PI) * 30 + u * 80; if (y < 236) D.px(x, y, i % 3 ? 'x' : '7'); }
    D.rect(tx, ty - 22, 120, 22, 'q'); D.rect(tx, ty - 22, 120, 2, 'p'); D.rect(tx, ty - 10, 120, 3, '7'); D.rect(tx + 120, ty - 34, 36, 34, 'q'); D.rect(tx + 126, ty - 30, 22, 12, 'x'); D.rect(tx + 120, ty - 38, 36, 4, (f >> 3) & 1 ? 'p' : '7');
    D.text('LADDER 9', tx + 60, ty - 20, 'm', { a: 'c', sh: 'r' });
    for (const wx of [tx + 22, tx + 98, tx + 136]) { C.disc(wx, ty + 2, 9, '0'); C.disc(wx, ty + 2, 4, '9'); }
    D.spr('chief', tx + 162, ty - 16);
    for (let i = 0; i < 5; i++) D.spr(((t >> 3) + i) & 1 ? 'vicA' : 'vicB', 180 + (i % 3) * 16 - (i > 2 ? 8 : 0), 288 + (i > 2 ? 10 : 0), { tint: TINTS[(i * 3 + 1) % TINTS.length] });
    // the sign
    const drop = C.out(C.k(t, 10, 26)), sway = t >= 26 ? Math.round(C.swing(t - 26, 34, 26) * 4) : 0, W = 176, H = 46, sx = (SW - W) / 2 + sway, sy = Math.round(18 + (1 - drop) * -120);
    this.enamel(sx, sy, W, H);
    C.big('THE END', 120 + sway, sy + 12, Object.assign({ s: 3, sp: -1, a: 'c', fx: i => { const k = C.k(t, 24 + i * 4, 34 + i * 4); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -Math.sin(k * Math.PI) * 10 } : null; } }, GOLD));
    if (t > 60) { D.text('THANK YOU FOR PLAYING!', 120, sy + H + 8, 'D', { a: 'c', sh: '1' }); D.text('SCORE ' + D.num(S.score), 120, sy + H + 20, 'm', { a: 'c', sh: '1' }); }
  },
});
})();
