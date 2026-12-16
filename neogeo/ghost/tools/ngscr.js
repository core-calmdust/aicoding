// GHOST TRAIN (NEOGEO): the screens around the ride (the stage card, the tally, CONTINUE?, GAME OVER, the title…) taken
// from the browser version frame by frame. Each screen's own drawing (game.js drawIntro, drawClear …) runs in the page
// that tools/page.js opens, into a context that the recorder switches between canvases, so that what it draws comes
// apart into pictures that move on their own:
//   - layers: a block of the drawing between two marks put into the browser's source (__L.b(x, y) … __L.e()) goes into
//     a canvas of its own with (x, y) as its origin, so a ticket sliding in is one picture at many places;
//   - sprites: every D.spr (unrotated, unscaled, opaque) is a picture of its own at its place;
//   - the rest, in the order drawn: between two layers or sprites the drawing is one picture (its segment), so what is
//     drawn in front stays in front;
//   - K.dim (a dither of '1' over the whole screen) is not drawn: its level is kept, and the NEOGEO darkens the
//     palettes of what is behind instead (src/scr.c);
//   - texts that change with the game (scores, counts) are not drawn either: the screen's spec names them (dyn) and
//     src/scr.c writes them where and when the browser does.
// A frame is then a list of (picture, x, y) and texts, back to front. Pictures are kept once (by their pixels).
//   const R = require('./ngscr.js'); const out = await R.record(p, 'intro', variants);
'use strict';

function pageRecorder() {
  if (window.__REC) return;
  const GT = window.__GT, G = BBX.game, D = BB.D, K = BBCard;
  const CW = 512, CH = 400, OX = 96, OY = 96;   // a layer's canvas; its origin at (OX, OY)
  const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return { c, g }; };
  const pool = []; const take = () => pool.pop() || mk(); const give = x => { x.g.setTransform(1, 0, 0, 1, 0, 0); x.g.globalAlpha = 1; x.g.globalCompositeOperation = 'source-over'; x.g.clearRect(0, 0, CW, CH); pool.push(x); };
  // the context the drawing sees: every call and property goes to the canvas in use
  let cur = null;
  const P = new Proxy({}, {
    get(_, k) { if (k === '__real') return cur.g; const v = cur.g[k]; return typeof v === 'function' ? v.bind(cur.g) : v; },
    set(_, k, v) { cur.g[k] = v; return true; },
  });
  const imgs = new Map(), news = [];   // picture key -> id; the pictures not yet sent
  const hash = (d) => { let h = 0x811c9dc5 | 0; const u = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const b64 = d => { let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); return btoa(s); };
  let ents = null, dimLv = 0, spec = null;
  // a canvas's drawing as a picture: its box, its key; (sx, sy): the screen point at its origin
  // (the base: only what lies on the screen)
  const shot = (L, sx, sy) => {
    const b = L === base, RX = b ? OX : 0, RY = b ? OY : 0, RW = b ? 320 : CW, RH = b ? 240 : CH;
    const d = L.g.getImageData(RX, RY, RW, RH).data; let x0 = RW, y0 = RH, x1 = -1, y1 = -1;
    const u = new Uint32Array(d.buffer);
    for (let y = 0; y < RH; y++) { const r = y * RW; let any = false; for (let x = 0; x < RW; x++) if (u[r + x]) { any = true; if (x < x0) x0 = x; break; } if (!any) continue; if (y < y0) y0 = y; y1 = y; for (let x = RW - 1; x >= 0; x--) if (u[r + x]) { if (x > x1) x1 = x; break; } }
    if (x1 < 0) return;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) c.set(d.subarray(((y0 + y) * RW + x0) * 4, ((y0 + y) * RW + x0 + w) * 4), y * w * 4);
    x0 += RX; y0 += RY;
    const key = w + 'x' + h + ':' + hash(c) + ':' + hash(c.subarray((c.length >> 3) << 2));
    let id = imgs.get(key); if (id == null) { id = imgs.size; imgs.set(key, id); news.push({ id, w, h, d: b64(c) }); if (window.__RECIMG) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(c, w, h), 0, 0); window.__RECIMG[id] = cv; } }
    ents.push([0, id, sx + x0 - OX, sy + y0 - OY]);
  };
  // the screen's own drawing outside the layers goes on in one canvas (its state, saves and transforms stay whole); when
  // a layer, a sprite or a text comes in front of it, what it holds so far becomes a picture (a segment) and it is cleared
  let base = null;
  const cut = () => { shot(base, 0, 0); const g = base.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, CW, CH); g.restore(); };
  // a user point (x, y) on the screen, under the base's transform
  const onScreen = (x, y) => { const m = base.g.getTransform(); if (m.b || m.c || m.a !== 1 || m.d !== 1) throw new Error('a layer under a rotation/scale'); return [Math.round(x + m.e - OX), Math.round(y + m.f - OY)]; };
  // the marks: a layer from here to __L.e(), its origin at the user's (x, y)
  const L_ = {
    b(x, y) {
      if (!ents) return;
      if (cur !== base) { cur.depth++; return; }   /* (a mark inside a layer: part of it) */
      const m = base.g.getTransform(), [sx, sy] = onScreen(x, y); cut();
      const L = take(); L.sx = sx; L.sy = sy; L.depth = 0; L.pend = []; L.g.setTransform(1, 0, 0, 1, m.e - sx, m.f - sy); cur = L;
    },
    e() { if (!ents) return; const L = cur; if (L !== base && L.depth) { L.depth--; return; } if (L === base) throw new Error('no layer open'); shot(L, L.sx, L.sy); ents.push(...L.pend); give(L); cur = base; },
  };
  window.__L = L_;
  const plain = () => { const m = base.g.getTransform(); return !m.b && !m.c && m.a === 1 && m.d === 1; };
  // D.spr: a picture of its own (when drawn plainly, outside a layer)
  const spr0 = D.spr;
  D.spr = function (name, x, y, o) {
    if (!ents || !spec || cur !== base || (o && (o.rot || (o.s && o.s !== 1) || (o.a != null && o.a < 1))) || !plain() || (spec.lift && !spec.lift(name))) return spr0.call(D, name, x, y, o);
    L_.b(Math.round(x), Math.round(y)); cur.g.setTransform(1, 0, 0, 1, OX, OY); spr0.call(D, name, 0, 0, o); L_.e();
  };
  // a text that changes with the game: kept as a text (the NEOGEO writes it)
  const text0 = D.text;
  D.text = function (str, x, y, c, o) {
    const tag = ents && spec && spec.dyn ? spec.dyn(String(str), x, y, c, o) : null;
    if (tag == null) return text0.call(D, str, x, y, c, o);
    const m = cur.g.getTransform(), [ox, oy] = cur === base ? [OX, OY] : [OX - cur.sx, OY - cur.sy];
    if (cur === base) cut();
    o = o || {}; (cur === base ? ents : cur.pend).push([1, tag, Math.round(x + m.e - ox), Math.round(y + m.f - oy), c || '7', o.a === 'c' ? 1 : o.a === 'r' ? 2 : 0, o.sh === false ? '' : (o.sh || '0'), o.s || 1, String(str)]);
    return D.tw(str, o.s);
  };
  // K.big: a letter the spec names (spec.glyph(str, i) → true) is left out and kept as [2, style, x, y]: the NEOGEO puts
  // the letter it wants there in that style (the round's digit on the stage card)
  const styles = new Map(), big0 = K.big;
  K.big = function (str, x, y, o) {
    if (!ents || !spec || !spec.glyph) return big0.call(K, str, x, y, o);
    str = String(str).toUpperCase(); const s = o.s || 1, w = K.w(str, o), pad = K.pad(o), fx0 = o.fx;
    const x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x), lifted = [];
    const fx = (i, n, ch) => { const r = (fx0 ? fx0(i, n, ch) : null) || {}; if (!spec.glyph(str, i)) return r; lifted.push([i, r]); return Object.assign({}, r, { hide: true }); };
    const ret = big0.call(K, str, x, y, Object.assign({}, o, { fx }));
    for (const [i, r] of lifted) {
      const st = r.c || o, sk = JSON.stringify(st, (k, v) => k === 'fx' || k === 'a' ? undefined : v); let si = styles.get(sk); if (si == null) { si = styles.size; styles.set(sk, si); }
      const m = cur.g.getTransform(), [ox, oy] = cur === base ? [OX, OY] : [OX - cur.sx, OY - cur.sy];
      if (cur === base) cut();
      (cur === base ? ents : cur.pend).push([2, si, Math.round(x0 + i * (8 * s + (o.sp || 0)) + (r.dx || 0) - pad + m.e - ox), Math.round(y + (r.dy || 0) - pad + m.f - oy)]);
    }
    return ret;
  };
  const dim0 = K.dim;
  K.dim = function (w, h, c, lv) { if (!ents || !spec || !spec.dim) return dim0.apply(K, arguments); dimLv = Math.max(dimLv, Math.round(lv)); };
  window.__REC = {
    // one frame of the screen: fn() draws it (with D.g the recorder's context); returns its list
    frame(fn) {
      ents = []; dimLv = 0; base = take(); base.g.setTransform(1, 0, 0, 1, OX, OY); cur = base; const o = D.use(P);
      try { fn(P); } finally { D.use(o); }
      if (cur !== base) throw new Error('a layer was left open');
      shot(base, 0, 0); give(base); base = null; const out = { e: ents, dim: dimLv }; ents = null; return out;
    },
    use(s) { spec = s; },
    // the entries put back together (pictures only) against the real drawing (no dim, no dynamic texts): pixels that differ
    check(fn, out) {
      const ids = new Map(); for (const [k, v] of imgs) ids.set(v, k);
      const real = document.createElement('canvas'); real.width = 320; real.height = 240; const rg = real.getContext('2d'); rg.imageSmoothingEnabled = false;
      const sp = spec; spec = { dyn: sp.dyn ? (...a) => null : null }; const o = D.use(rg); const td = D.text; D.text = function (str, x, y, c, oo) { return sp.dyn && sp.dyn(String(str), x, y, c, oo) != null ? 0 : td.call(D, str, x, y, c, oo); };
      const kd = K.dim; K.dim = () => {};
      try { fn(rg); } finally { D.use(o); D.text = td; K.dim = kd; spec = sp; }
      const comp = document.createElement('canvas'); comp.width = 320; comp.height = 240; const cg = comp.getContext('2d');
      for (const e of out.e) if (e[0] === 0) { const im = window.__RECIMG[e[1]]; cg.drawImage(im, e[2], e[3]); }
      const a = rg.getImageData(0, 0, 320, 240).data, b = cg.getImageData(0, 0, 320, 240).data; let n = 0;
      for (let i = 0; i < a.length; i += 4) if ((a[i + 3] > 0) !== (b[i + 3] > 0) || (a[i + 3] && (Math.abs(a[i] - b[i]) > 2 || Math.abs(a[i + 1] - b[i + 1]) > 2 || Math.abs(a[i + 2] - b[i + 2]) > 2))) n++;
      return n;
    },
    take() { return news.splice(0); },
    // texts drawn alone (left at 0, 0): [str, ink, sh, extra] -> [picture, dx, dy]; extra 'ul': the GHOST BONUS line under it
    bake(list) { const out = list.map(([str, ink, sh, ex]) => { ents = []; base = take(); base.g.setTransform(1, 0, 0, 1, OX, OY); const o = D.use(base.g); text0.call(D, str, 0, 0, ink, { sh: sh || false }); if (ex === 'ul') D.rect(0, 8, 87, 1, 'D'); D.use(o); shot(base, 0, 0); give(base); base = null; const e = ents[0]; ents = null; return e ? [e[1], e[2], e[3]] : null; }); return { out, news: news.splice(0) }; },
    // the letters in each style kept by K.big (spec.glyph): [style][char] -> a picture id
    glyphs(chars) { const out = []; for (const [sk, si] of styles) { const st = JSON.parse(sk); out[si] = [...chars].map(ch => { ents = []; base = take(); base.g.setTransform(1, 0, 0, 1, OX, OY); base.g.drawImage(K.glyph(ch, st), 0, 0); shot(base, 0, 0); give(base); base = null; const e = ents[0]; ents = null; return e ? [e[1], e[2], e[3]] : null; }); } return { g: out, news: news.splice(0) }; },
    P,
  };
}

// ---------------- the screens (page side) ----------------
// Each: variants (what changes it beyond the clock), setup(v) (the game's state), the frames to take (t0..t1), and how
// it is drawn; patches: [function name, [from, to] …] put into the browser's source before it runs (the layer marks).
function pageScreens() {
  const GT = window.__GT, G = BBX.game, D = BB.D, K = BBCard, ST = window.GhostStages;
  return {
    // the stage card: the sign on chains, the ticket (its own layer: it slides), the conductor, the line under it
    // (every screen) the conductor: one picture at his place
    common: {
      patches: [['conductor', [
        ['const g = D.g; x = Math.round(x); y = Math.round(y);', 'const g = D.g; x = Math.round(x); y = Math.round(y); __L.b(x, y);'],
        ["R(g, X(-14, 2), y + (punch ? 3 : 0), 2, 1, 'E');\n  }", "R(g, X(-14, 2), y + (punch ? 3 : 0), 2, 1, 'E'); __L.e();\n  }"],
      ]], ['bulbSign', [
        ["    D.rect(px + 2, py + 2, pw, ph + 2, '1');", "    __L.b(px, py); D.rect(px + 2, py + 2, pw, ph + 2, '1');"],
        ['    return { px, pw, py, ph };', '    __L.e(); return { px, pw, py, ph };'],
      ]], ['nwPlate', [
        ['// the board: shadow, gold edge', '__L.b(px, py);\n    // the board: shadow, gold edge'],
        ["    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); this.nwActor(k, t, wx, wy, ww, wh); g.restore();\n    D.rect(wx, wy, ww, 1, '2');\n", ''],
        ["g.restore(); D.text('NEW!', nx + 18, ny + 2, on ? 'D' : 'E', { a: 'c', sh: '1' });", "g.restore(); D.text('NEW!', nx + 18, ny + 2, on ? 'D' : 'E', { a: 'c', sh: '1' });\n    __L.e(); __L.b(wx, wy); g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); this.nwActor(k, t, wx, wy, ww, wh); g.restore(); D.rect(wx, wy, ww, 1, '2'); __L.e();"],
      ]], ['storyRail', [
        ['const g = D.g; R(g, x0, ry, x1 - x0, 1,', '__L.b(x0, ry); const g = D.g; R(g, x0, ry, x1 - x0, 1,'],
        ["R(g, x0, ry + 5, x1 - x0, 1, '2');", "R(g, x0, ry + 5, x1 - x0, 1, '2'); __L.e();"],
      ]], ['storyCart', [
        ['if (o.beam > 0) this.storyBeam(x + 9, ry - 21, o.aim, o.beam, 0.32, o.lv || 7);', 'if (o.beam > 0) { __L.b(x + 9, ry - 21); this.storyBeam(x + 9, ry - 21, o.aim, o.beam, 0.32, o.lv || 7); __L.e(); }'],
        ['if (o.light !== false) {', '__L.b(x, ry); if (o.light !== false) {'],
        ["    D.spr(o.roll ? ", "    __L.e(); D.spr(o.roll ? "],
      ]]],
    },
    intro: {
      patches: [['drawIntro', [
        ["    D.rect(px, py, pw, ph, 'q'); D.rect(px + 1, py + 1, pw - 2, 1, 'p');", "    __L.b(px, py); D.rect(px, py, pw, ph, 'q'); D.rect(px + 1, py + 1, pw - 2, 1, 'p');"],
        ['    // a ghost peeks round the board', '    __L.e();\n    // a ghost peeks round the board'],
        ["      D.rect(tx + 2, ty + 2, tw2, th, '1');", "      __L.b(tx, ty); D.rect(tx + 2, ty + 2, tw2, th, '1');"],
        ["      // the conductor (Fuwarin in a peaked cap) swoops in and punches it: the ride is on\n", "      __L.e();\n      // the conductor (Fuwarin in a peaked cap) swoops in and punches it: the ride is on\n"],
      ]]],
      setup(v) { G.newGame(v.gm || 'normal'); const S = G.S; S.stage = v.stage; S.round = v.round || 1; if (v.bonus) S.bonusRun = 1; G.loadStage(true); if (v.again) S.miss = 1; S.t = 0; },
      draw(v, t) { G.S.t = t; G.drawIntro(); },
      dyn(str) { return /^ROUND \d+$/.test(str) ? 'round' : null; },
      // the round's digit in STAGE r-s (rounds 2-9 share one take)
      glyph(str, i) { return /^STAGE \d-/.test(str) && i === 6; },
    },
    // STAGE CLEAR: the sign (bulbSign: a layer), the ticket and its holes (a layer), the conductor; every text of the tally
    // is the NEOGEO's (its rows are the game's: the take has as many plain rows, the stamp row last when there is one)
    clear: {
      patches: [['drawClear', [
        ['    this.ticketCard(tx, ty, tw, th, 50);', '    __L.b(tx, ty); this.ticketCard(tx, ty, tw, th, 50);'],
        ["tx + 25, ty + th - 14, 'F', { a: 'c', sh: false });", "tx + 25, ty + th - 14, 'F', { a: 'c', sh: false, tag: 'no' });"],
        ["this.def().name, lx, ty + 8, 'r', { sh: false });", "this.def().name, lx, ty + 8, 'r', { sh: false, tag: 'name' });"],
        ["D.text('TIME ' + this.clock(S.tPlay || 0), lx, y, 'F', { sh: false });", "D.text('TIME ' + this.clock(S.tPlay || 0), lx, y, 'F', { sh: false, tag: 'time' });"],
        ["rx, y, 'F', { a: 'r', sh: false }); y += 10; }", "rx, y, 'F', { a: 'r', sh: false, tag: 'par' }); y += 10; }"],
        [": 'E', { sh: false });\n      if (r[0] === 'GHOST BONUS' && done) { D.rect(lx, yy + 8, 87, 1, 'D'); }", ": 'E', { sh: false, tag: 'lbl' + i });"],
        ["this.L.tkMax, rx - 48, yy, 'F', { a: 'r', sh: false });", "this.L.tkMax, rx - 48, yy, 'F', { a: 'r', sh: false, tag: 'cnt' + i });"],
        ["D.text(r[1] + ' x ' + Math.abs(r[2]), rx - 48, yy, 'F', { a: 'r', sh: false });", "D.text(r[1] + ' x ' + Math.abs(r[2]), rx - 48, yy, 'F', { a: 'r', sh: false, tag: 'cnt' + i });"],
        ["r[0] === 'TIME OVER' ? 'A' : 'q', { a: 'r', sh: false });", "r[0] === 'TIME OVER' ? 'A' : 'q', { a: 'r', sh: false, tag: 'val' + i });"],
        ['    // the rubber stamp, slammed on askew', '    __L.e();\n    // the rubber stamp, slammed on askew'],
      ]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); if (v.bonus) S.bonusRun = 1; S.mode = 'clear'; S.t = 0; S.tPlay = 3600; S.tickets = 12;
        const rows = []; for (let i = 0; i < v.n; i++) rows.push(v.stamp && i === v.n - 1 ? [v.bonus ? 'PERFECT!' : 'NO MISS', 1, 5000] : [v.bonus ? 'GHOSTS' : 'TICKETS', 12, 100]);
        S.tally = { rows, i: 0, sh: 0 }; },
      draw(v, t) { const S = G.S; S.t = t; S.tally.i = Math.max(0, Math.min(v.n, Math.floor(t / 24) - 3)); G.drawClear(); },
      dyn(str, x, y, c, o) { return o && o.tag || null; },
    },
    // CONTINUE?: the story at the left (the rail, Stella's cart and her beam, the crowd of ghosts, the grin), the booth (its
    // body, the ring of bulbs, the big number, the counter, the two tickets: each a layer); the beam's aim is kept to
    // steps of 0.04 rad so its pictures are few; the credits are the NEOGEO's
    continue: {
      patches: [['drawContinue', [
        ['const aim = -0.7 + Math.sin(t / 23) * 0.45 + Math.sin(t / 7) * (0.05 + k * 0.12), flick', 'const aim = Math.round((-0.7 + Math.sin(t / 23) * 0.45 + Math.sin(t / 7) * (0.05 + k * 0.12)) / 0.04) * 0.04, flick'],
        ['    this.midnightGrin(46, 74, ', '    __L.b(46, 74); this.midnightGrin(46, 74, '],
        ['(5 - n)) : 0, t);', '(5 - n)) : 0, t); __L.e();'],
        ["    D.rect(bx + 6, by + 4, bw - 12, 108, 'e');", "    __L.b(bx, by); D.rect(bx + 6, by + 4, bw - 12, 108, 'e');"],
        ['    const cx = 160, cy = wy + 33;', '    __L.e(); const cx = 160, cy = wy + 33;'],
        ["    K.big(String(n), cx + 1, cy - 14 - Math.round(pop * 3), Object.assign(ns, { a: 'c' }));", "    __L.b(cx, cy); K.big(String(n), cx + 1, cy - 14 - Math.round(pop * 3), Object.assign(ns, { a: 'c' })); __L.e();"],
        ["    D.rect(bx, by + 84, bw, 6, 'F'); D.rect(bx, by + 84, bw, 1, 'E'); D.rect(bx, by + 90, bw, 1, 'f');", "    __L.b(bx, by + 84); D.rect(bx, by + 84, bw, 6, 'F'); D.rect(bx, by + 84, bw, 1, 'E'); D.rect(bx, by + 90, bw, 1, 'f'); __L.e();"],
        ["      this.ticketCard(tx, ty, 52, 22, 14,", "      __L.b(tx, ty); this.ticketCard(tx, ty, 52, 22, 14,"],
        ["D.px(tx + 7, ty + 15, on ? 'q' : '9');", "D.px(tx + 7, ty + 15, on ? 'q' : '9'); __L.e();"],
      ]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'continue'; S.t = 0; S.cs = v.cs; S.cont = 2; },
      draw(v, t) { G.S.t = t; G.S.cs = v.cs; G.drawContinue(); },
      dyn(str) { return /^CREDIT /.test(str) ? 'credit' : null; },
    },
    // GAME OVER (not the ending's): the cart pounced on and ridden off, Stella on the gravel, the dark closing round her
    // (a layer; its radius in steps of 4), the grin, the sign dying, the chain and the CLOSED plate (their swing in steps)
    over: {
      patches: [['drawOver', [
        // (once the dark is up, the rail is in its picture: one row of 20 columns fewer on those lines; the cart, the
        // ghosts that crossed it are gone by then)
        ['    this.storyRail(ry, 0, SW);\n    // the cart', '    if (!(t > 120)) this.storyRail(ry, 0, SW);\n    // the cart'],
        ['if (on) this.storyBeam(fx + 3, fy + 1, 0.06, 26 + Math.max(0, 140 - t) * 0.2, 0.22, 6); }', 'if (on) { __L.b(fx, fy); this.storyBeam(fx + 3, fy + 1, 0.06, Math.round(26 + Math.max(0, 140 - t) * 0.2), 0.22, 6); __L.e(); } }'],
        ['const r = Math.max(30, 200 - (t - 120) * 1.6), lv', 'const r = Math.round(Math.max(30, 200 - (t - 120) * 1.6) / 4) * 4, lv'],
        ["      g.save(); g.beginPath(); g.rect(0, PY, SW, PH); g.arc(cxh, cyh, r, 0, Math.PI * 2, true); g.clip('evenodd'); K.dith(0, PY, SW, PH, '0', lv); g.restore();", "      __L.b(0, PY); this.storyRail(ry, 0, SW); g.save(); g.beginPath(); g.rect(0, PY, SW, PH); g.arc(cxh, cyh, r, 0, Math.PI * 2, true); g.clip('evenodd'); K.dith(0, PY, SW, PH, '0', lv); g.restore(); __L.e();"],
        ['      this.midnightGrin(cxh + 30, cyh - 56, Math.min(16, (t - 170) / 2), t);', '      __L.b(cxh + 30, cyh - 56); this.midnightGrin(cxh + 30, cyh - 56, Math.min(16, (t - 170) / 2), t); __L.e();'],
        ['sw = K.swing(t - 150, 50, 50) * 5,', 'sw = Math.round(K.swing(t - 150, 50, 50) * 5),'],
        ['      for (let x = x0; x < x1; x += 4) {', '      __L.b(0, y0); for (let x = x0; x < x1; x += 4) {'],
        ["D.px(x + 1, y, '1'); }", "D.px(x + 1, y, '1'); } __L.e();"],
        ['a = K.swing(t - 170, 46, 60) * 0.25;', 'a = Math.round(K.swing(t - 170, 46, 60) * 12.5) / 50;'],
        ['        g.save(); g.translate(180, py); g.rotate(a);', '        __L.b(180, py); g.save(); g.translate(180, py); g.rotate(a);'],
        ["D.text('CLOSED', 1, 10, 'D', { a: 'c', sh: false });\n        g.restore();", "D.text('CLOSED', 1, 10, 'D', { a: 'c', sh: false });\n        g.restore(); __L.e();"],
      ]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'gameover'; S.t = 0; S.score = 12340; },
      draw(v, t) { G.S.t = t; G.drawOver(); },
      dyn(str) { return /^SCORE /.test(str) ? 'score' : null; },
    },
  };
}

async function install(p) {
  await p.evaluate(pageRecorder);
}
// record a screen: for each variant { name, v, t0, t1 } the frames t0..t1; returns { imgs: [{ id, w, h, d: Buffer }],
// vars: [{ name, frames: [{ e, dim }] }] }
async function record(p, screen, variants) {
  await install(p);
  const imgs = [], vars = [];
  for (const V of variants) {
    const r = await p.evaluate(([screen, V, src]) => {
      const SC = eval('(' + src + ')')(); const sp = SC[screen];
      if (!window.__SCRP) window.__SCRP = {};
      if (!window.__SCRP[screen]) { for (const [fn, ed] of (window.__SCRP.common ? [] : SC.common.patches).concat(sp.patches || [])) { let s = BBX.game[fn].toString(); for (const [a, b] of ed) { if (!s.includes(a)) throw new Error(fn + ': no ' + a.slice(0, 50)); s = s.replace(a, b); } BBX.game[fn] = window.__GT.ev('(function ' + s.replace(/^\s*[a-zA-Z_$]+\s*\(/, '(') + ')'); } window.__SCRP[screen] = 1; window.__SCRP.common = 1; }
      __REC.use({ dim: 1, dyn: sp.dyn, lift: sp.lift, glyph: sp.glyph });
      sp.setup(V.v);
      const frames = [];
      let bad = 0;
      for (let t = V.t0; t <= V.t1; t++) { const f = __REC.frame(() => sp.draw(V.v, t)); frames.push(f); if (V.check) { const n = __REC.check(() => sp.draw(V.v, t), f); if (n) { bad++; if (bad < 6) console.log(screen, V.name, 't', t, n, 'px differ'); } } }
      if (V.check) frames.bad = bad;
      __REC.use(null);
      return { frames, bad: frames.bad || 0, news: __REC.take() };
    }, [screen, V, pageScreens.toString()]);
    for (const n of r.news) imgs.push({ id: n.id, w: n.w, h: n.h, d: Buffer.from(n.d, 'base64') });
    vars.push({ name: V.name, t0: V.t0, frames: r.frames, bad: r.bad });
  }
  const gl = await p.evaluate(() => __REC.glyphs('0123456789'));
  for (const n of gl.news) imgs.push({ id: n.id, w: n.w, h: n.h, d: Buffer.from(n.d, 'base64') });
  return { imgs, vars, glyphs: gl.g.length ? gl.g : null };
}
// texts as pictures: [[str, ink, sh, extra]] -> { imgs, out: [[picture, dx, dy]] } (pictures numbered after `from`)
async function bake(p, list) {
  await install(p);
  const r = await p.evaluate(l => __REC.bake(l), list);
  return { out: r.out, imgs: r.news.map(n => ({ id: n.id, w: n.w, h: n.h, d: Buffer.from(n.d, 'base64') })) };
}
// ---------------- what is taken of each screen ----------------
// intro: each stage fresh (t 0..110, + 84 with a NEW! plate) and after a miss (from 60), the parade, and round 2 (its
// digit is the NEOGEO's: every round from 2 on); variant index (src/scr.c): stage * 4 + again * 2 + (round > 1), 64 the parade
async function capture(p, which) {
  const ST = await p.evaluate(() => ({ n: GhostStages.count, nw: GhostStages.DEFS.map(d => !!(d.nw && window.__GT.NWF[d.nw])) }));
  const out = [];
  if (!which || which === 'intro') {
    const V = [];
    for (let s = 0; s < ST.n; s++) for (const again of [0, 1]) for (const r of [1, 2]) V.push({ name: `s${s}${again ? 'a' : ''}${r > 1 ? 'r' : ''}`, v: { stage: s, again, round: r }, t0: again ? 60 : 0, t1: 110 + (!again && r === 1 && ST.nw[s] ? 84 : 0) });
    V.push({ name: 'bonus', v: { stage: 0, bonus: 1 }, t0: 0, t1: 110 });
    out.push({ name: 'intro', oy: -8, rec: await record(p, 'intro', V) });
  }
  // clear: n plain rows (3-7), the stamp row last or not; the parade: 1 row, or 2 with PERFECT!. Index (src/scr.c):
  // n - 3; 5 + n - 4 with the stamp; 9, 10 the parade
  if (!which || which === 'clear') {
    const V = [], T = n => 90 + 24 * n + 125;
    for (let n = 3; n <= 7; n++) V.push({ name: 'n' + n, v: { n }, t0: 24, t1: T(n) });
    for (let n = 4; n <= 7; n++) V.push({ name: 'n' + n + 's', v: { n, stamp: 1 }, t0: 24, t1: T(n) });
    V.push({ name: 'b1', v: { n: 1, bonus: 1 }, t0: 24, t1: T(1) }, { name: 'b2s', v: { n: 2, bonus: 1, stamp: 1 }, t0: 24, t1: T(2) });
    out.push({ name: 'clear', oy: -8, rec: await record(p, 'clear', V) });
  }
  // the continue: YES or NO picked (0, 1), t 0..600; the game over: t 0..300
  if (!which || which === 'continue') out.push({ name: 'continue', oy: -8, rec: await record(p, 'continue', [0, 1].map(cs => ({ name: 'cs' + cs, v: { cs }, t0: 0, t1: 601 }))) });
  if (!which || which === 'over') out.push({ name: 'over', oy: -8, rec: await record(p, 'over', [{ name: 'over', v: {}, t0: 0, t1: 301 }]) });
  return out;
}
module.exports = { record, install, capture, bake };
