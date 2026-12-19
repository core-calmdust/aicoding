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
  // a layer's canvas (CW: 512, or the spec's cw for wide pictures: a strip that scrolls); its origin at (OX, OY)
  let CW = 512; const CH = 400, OX = 96, OY = 96;
  const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return { c, g }; };
  const pools = {}; const take = () => (pools[CW] || []).pop() || mk(); const give = x => { x.g.setTransform(1, 0, 0, 1, 0, 0); x.g.globalAlpha = 1; x.g.globalCompositeOperation = 'source-over'; x.g.clearRect(0, 0, x.c.width, CH); (pools[x.c.width] = pools[x.c.width] || []).push(x); };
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
    const b = L === base, RX = b ? OX : 0, RY = b ? OY : 0, RW = b ? 320 : L.c.width, RH = b ? 240 : CH;
    const d = L.g.getImageData(RX, RY, RW, RH).data; let x0 = RW, y0 = RH, x1 = -1, y1 = -1;
    const u = new Uint32Array(d.buffer);
    if (spec && spec.clip) {   // only what lies inside the box (screen x, y, w, h): what the browser draws under a clip
      const [cx, cy, cw, ch] = spec.clip, ox = b ? 0 : sx - OX, oy = b ? 0 : sy - OY;
      for (let y = 0; y < RH; y++) { const yy = oy + y, out = yy < cy || yy >= cy + ch; for (let x = 0; x < RW; x++) if (out || ox + x < cx || ox + x >= cx + cw) u[y * RW + x] = 0; }
    }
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
  const cut = () => { shot(base, 0, 0); const g = base.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, base.c.width, CH); g.restore(); };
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
      // (where K.big puts letter i: on the font's 8-dot pitch, or where o.kern sets it)
      const lx = o.kern == null ? x0 + i * (8 * s + (o.sp || 0)) : x0 - (o.ref ? K.kx(String(o.ref).toUpperCase(), o).l : K.kx(str, o).l) + K.kx(str, o)[i];
      (cur === base ? ents : cur.pend).push([2, si, Math.round(lx + (r.dx || 0) - pad + m.e - ox), Math.round(y + (r.dy || 0) - pad + m.f - oy)]);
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
    use(s) { spec = s; CW = s && s.cw || 512; },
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
    bake(list) { const out = list.map(([str, ink, sh, ex, sc]) => { ents = []; base = take(); base.g.setTransform(1, 0, 0, 1, OX, OY); const o = D.use(base.g); text0.call(D, str, 0, 0, ink, { sh: sh || false, s: sc || 1 }); if (ex === 'ul') D.rect(0, 8, 87, 1, 'D'); D.use(o); shot(base, 0, 0); give(base); base = null; const e = ents[0]; ents = null; return e ? [e[1], e[2], e[3]] : null; }); return { out, news: news.splice(0) }; },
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
  // the title's language line (the NEOGEO's own: left/right turns it, src/front.c), in the story's glyphs, under PUSH START
  // (y 170: PUSH START is at 146 since こあ2 2026-12-19「PUSH STARTの位置は下の方がいいかも」); the two kana
  // the browser's lines don't use, from the same font (DotGothic16, SIL OFL 1.1, (c) 2020 The DotGothic16 Project
  // Authors; tools/bitbox-jpfont.py glyph_hex)
  const langLine = l => { Object.assign(GhostJP.g, { '\u307b': '00000000100017fe20102010201027fe20102010201023f02410241c23e20000', '\u3054': '0000000800243ff200080000000000000000000020004000400030080ff00000' });
    const was = G.lang; G.lang = 'ja'; G.jtext(l === 'ja' ? '\u2190 \u306b\u307b\u3093\u3054 \u2192' : '\u2190 ENGLISH \u2192', 160, 170, '8', { a: 'c' }); G.lang = was; };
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
        ['if (o.beam > 0) this.storyBeam(x + 9, ry - 21, o.aim, o.beam, 0.32, o.lv || 7);', 'if (o.beam > 0) { __L.b(x + 9, ry - 21); this.storyBeam(x + 9, ry - 21, Math.round(o.aim / 0.04) * 0.04, o.beam, 0.32, o.lv || 7); __L.e(); }'],
        ['const a = o.aim, sx = x + 2', 'const a = Math.round(o.aim / 0.04) * 0.04, sx = x + 2'],   // (the aim in steps of 0.04 rad: few pictures)
        ['if (o.light !== false) {', '__L.b(x, ry); if (o.light !== false) {'],
        ["    D.spr(o.roll ? ", "    __L.e(); D.spr(o.roll ? "],
      ]], ['drawFerris', [
        // the big wheel: its spokes and cars turn as a layer of their own over the rim and under the legs, the angle in steps
        // of 1/48 of a car's spacing (one picture a step: the cars are all alike, so 48 pictures turn it for good)
        ['a0 = S.frame / 600,', 'a0 = Math.round(S.frame / 600 / (Math.PI / 240)) * (Math.PI / 240),'],
        ['    for (let k = 0; k < 10; k++) {', '    __L.b(x, y); for (let k = 0; k < 10; k++) {'],
        ["    line(g, x, y, x - 30, y + 110, '2', 2);", "    __L.e(); line(g, x, y, x - 30, y + 110, '2', 2);"],
      ]], ['nightBack', [
        ['{ for (let i = 0; i < 60; i++)', '{ __L.b(0, 0); for (let i = 0; i < 60; i++)'],
        ["D.px(x, y, i % 3 ? '2' : '4'); } }", "D.px(x, y, i % 3 ? '2' : '4'); } __L.e(); }"],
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
        // (the stamp drawn straight on its own canvas, then turned with no smoothing: turned as it is drawn, its 1 px
        // strokes came out half see-through and were lost, the letters broken; and opaque as it lands, not 0.6)
        ["g.rotate(-0.1); g.scale(sc, sc); g.globalAlpha = k < 1 ? 0.6 : 0.9;\n      D.frame(-w / 2, -8, w, 16, 'q'); D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); D.text(st[0], 0, -3, 'q', { a: 'c', sh: false });",
         "g.rotate(-0.1); g.scale(sc, sc);\n      { const cv = document.createElement('canvas'); cv.width = w + 4; cv.height = 20; const cg = cv.getContext('2d'); cg.translate(w / 2 + 2, 10); const og = D.use(cg);\n        D.frame(-w / 2, -8, w, 16, 'q'); D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); D.text(st[0], 0, -3, 'q', { a: 'c', sh: false }); D.use(og);\n        g.imageSmoothingEnabled = false; g.drawImage(cv, -w / 2 - 2, -10); }"],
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
    // ---- the mode select (select.js, BBSel): taken in parts that src/front.c puts together where the select's state
    // says (the sliding in, the cursor, the chosen ticket, the confirm): v.p names the part (window.__SP: the patched
    // draw draws only it), at its place when everything has come in. The rows' continues: 2 (the NEOGEO's)
    sel: {
      setup(v) { G.contStock = () => 2; },
      draw(v, t) {
        const o = window.__SELO, rows = o.rows(G), P = v.p, sel = v.sel | 0;
        window.__SP = { [P]: 1 }; if (P === 'tk') __SP.tk = v.i; if (P === 'ride') __SP.ride = v.i;
        G.S = { mode: 'select', t, sel, frame: 0 };
        if (P === 'clock') { BBSel.clock(320, { selLim: 1200, selClk: t }, o); return; }
        const go = P === 'go';
        o.draw(G, { t, n: rows.length, sel, rows, cur: sel, pop: 1, enter: () => 1, go: go ? Math.min(1, t / 52) : 0, gf: go ? t : 0, old: sel, since: P === 'curt' ? t : v.since != null ? v.since : 999, best: () => 0, done: !!v.done });
      },
      dyn(str) { return /^BEST \d+$/.test(str) ? 'best' : null; },
    },
    // ---- the story (game.js drawStory, openArt): a panel a variant (the opening's three, the ending's two), t from 0
    // to the end of its wait. What moves goes in layers of its own (the wheel drifting by whole dots, the swinging CLOSED
    // sign in steps of 0.02 rad, the leaves, the bat, the beams with their aim in steps of 0.04 rad, the words that pop),
    // so that the rest of the scene is one picture; the text box types out as a layer (a column of it new a letter)
    story: {
      patches: [['drawStory', [
        ['S.frame = (S.frame || 0) + 1;', 'S.frame = t;'],
        ["if (sc !== 'park') { for (let i = 0; i < 30; i++)", "if (sc !== 'park') { __L.b(0, 0); for (let i = 0; i < 30; i++)"],
        ["R(g, x, y, 2, 2, 'lmpxC'[i % 5]); } }", "R(g, x, y, 2, 2, 'lmpxC'[i % 5]); } __L.e(); }"],
        ["    D.rect(8, 170, 304, 60, '0');", "    __L.b(8, 170); D.rect(8, 170, 304, 60, '0');"],
        ["    if (S.mode === 'opening') D.text('START = SKIP'", "    __L.e();\n    if (S.mode === 'opening') D.text('START = SKIP'"],
        // (the NEOGEO shows rows 8..231: under the text box there is no room, so the hint goes to the top left, clear of the moon)
        ["D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false })", "D.text('START = SKIP', 8, 12, '9', { sh: false })"],
      ]], ['openArt', [
        ['{ const fx = 160 - t * 0.1, fr = fx - Math.round(fx); g.save(); g.translate(fr, 0); this.drawFerris(g, Math.round(fx), 100); g.restore(); }',
         '{ const fx = Math.round(160 - t * 0.1); __L.b(fx, 100); this.drawFerris(g, fx, 100); __L.e(); }'],
        ["if (fl) { K.disc(61, 74, 10, 'n'); K.disc(61, 74, 4, 'l'); }", "if (fl) { __L.b(61, 74); K.disc(61, 74, 10, 'n'); K.disc(61, 74, 4, 'l'); __L.e(); }"],
        ["K.ftext('...', 74, 62, '8', t, 120, 170, { sh: '1', f: 12 });", "__L.b(74, 62); K.ftext('...', 74, 62, '8', t, 120, 170, { sh: '1', f: 12 }); __L.e();"],
        ['const sw = Math.sin(t / 18) * 0.25; g.save();', '__L.b(250, 98); const sw = Math.round(Math.sin(t / 18) * 0.25 / 0.02) * 0.02; g.save();'],
        ["D.text('CLOSED', 0, 5, 'D', { a: 'c', sh: false }); g.restore();", "D.text('CLOSED', 0, 5, 'D', { a: 'c', sh: false }); g.restore(); __L.e();"],
        ["K.alpha(K.clamp((Math.abs(Math.sin(t / 18)) - 0.8) / 0.15, 0, 1), () => D.text('CREAK...', 250, 128, '8', { a: 'c', sh: '1' }));",
         "__L.b(250, 128); K.alpha(Math.round(K.clamp((Math.abs(Math.sin(t / 18)) - 0.8) / 0.15, 0, 1) * 4) / 4, () => D.text('CREAK...', 250, 128, '8', { a: 'c', sh: '1' })); __L.e();"],
        ["R(g, x, y, 2, 1, i & 1 ? 'f' : 'e'); }", "__L.b(Math.round(x), Math.round(y)); R(g, Math.round(x), Math.round(y), 2, 1, i & 1 ? 'f' : 'e'); __L.e(); }"],
        ['{ const bx = 340 - (t * 1.4) % 420, by = 40 + Math.sin(t / 6) * 6, w = (t >> 2) & 1;', '{ const bx = Math.round(340 - (t * 1.4) % 420), by = Math.round(40 + Math.sin(t / 6) * 6), w = (t >> 2) & 1; __L.b(bx, by);'],
        ["R(g, bx + 4, by - w * 2, 5, 2, '1'); }", "R(g, bx + 4, by - w * 2, 5, 2, '1'); __L.e(); }"],
        ['x = 110 + go * go * 0.03 + go * 0.4, shake = t > 34 && t < 60 ? Math.sin(t * 1.9) * 1.5 : 0;', 'x = Math.round(110 + go * go * 0.03 + go * 0.4), shake = t > 34 && t < 60 ? Math.round(Math.sin(t * 1.9) * 1.5) : 0;'],
        ['if (on && x < 360) this.storyBeam(x + 42, 133, 0, 90, 0.18, 6);', 'if (on && x < 360) { __L.b(x + 42, 133); this.storyBeam(x + 42, 133, 0, 90, 0.18, 6); __L.e(); }'],
        ["if (x < 360) { D.spr('cart0',", "if (x < 360) { __L.b(x, 124); D.spr('cart0',"],
        ["if (on) { K.disc(x + 39, 133, 2, 'l'); } }", "if (on) { K.disc(x + 39, 133, 2, 'l'); } __L.e(); }"],
        ["if (t > 34 && t < 66) K.pop('RATTLE RATTLE', 140 + shake, 108, '7', t - 34, 32, { sh: '1', squash: 1 });", "if (t > 34 && t < 66) { __L.b(140 + shake, 108); K.pop('RATTLE RATTLE', 140 + shake, 108, '7', t - 34, 32, { sh: '1', squash: 1 }); __L.e(); }"],
        ["if (q < 24) K.pop(i % 2 ? 'BOO!' : 'WHEE!', gx, gy - 12, 'D', q, 24, { sh: '1' });", "if (q < 24) { const px = Math.round(gx), py = Math.round(gy) - 12; __L.b(px, py); K.pop(i % 2 ? 'BOO!' : 'WHEE!', px, py, 'D', q, 24, { sh: '1' }); __L.e(); }"],
        ['if (t > 150) this.midnightGrin(250, 40, Math.min(16, (t - 150) / 3), t);', 'if (t > 150) { __L.b(250, 40); this.midnightGrin(250, 40, Math.min(16, Math.round((t - 150) / 3)), t); __L.e(); }'],
        ["if (run > 0 && run < 0.4) K.alpha(Math.min(1, run * 12, (0.4 - run) * 10), () => D.text('EEK!', hx + run * 140, hy - 20 - run * 10, 'D', { a: 'c', sh: '1' }));",
         "if (run > 0 && run < 0.4) { const ex = Math.round(hx + run * 140), ey = Math.round(hy - 20 - run * 10); __L.b(ex, ey); K.alpha(Math.round(Math.min(1, run * 12, (0.4 - run) * 10) * 4) / 4, () => D.text('EEK!', ex, ey, 'D', { a: 'c', sh: '1' })); __L.e(); }"],
        ['if (on) this.storyBeam(122, 136, a, 220, 0.28, 7);', 'if (on) { __L.b(122, 136); this.storyBeam(122, 136, Math.round(a / 0.04) * 0.04, 220, 0.28, 7); __L.e(); }'],
        ["D.spr(blinkAt(t + 30) ? 'lumi_full_blink' : 'lumi_full', 80, 96, { s: 2 });", "__L.b(80, 96); D.spr(blinkAt(t + 30) ? 'lumi_full_blink' : 'lumi_full', 80, 96, { s: 2 }); __L.e();"],
        ["if (t > 18 && t < 44) K.pop('CLICK!', 140, 112, 'm', t - 18, 26, { sh: '1' });", "if (t > 18 && t < 44) { __L.b(140, 112); K.pop('CLICK!', 140, 112, 'm', t - 18, 26, { sh: '1' }); __L.e(); }"],
        ["if (t > 90) K.pop(\"HERE I COME!\", 100, 88 + K.bob(t, 30, 2), 'x', t - 90, 40, { sh: '1' });", "if (t > 90) { __L.b(100, 88); K.pop(\"HERE I COME!\", 100, 88 + K.bob(t, 30, 2), 'x', t - 90, 40, { sh: '1' }); __L.e(); }"],
        ["if (ride < 50) K.pop('ALL ABOARD!', cx + 20, 100, 'x', ride, 50, { sh: '1' });", "if (ride < 50) { const px = Math.round(cx + 20); __L.b(px, 100); K.pop('ALL ABOARD!', px, 100, 'x', ride, 50, { sh: '1' }); __L.e(); }"],
      ]], ['storyBeam', [['(0.97 + 0.03 * Math.sin(f * 0.23))', '0.985']]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.mode = v.mode; S.sp = v.sp; S.t = 0; S.frame = 0; },
      draw(v, t) { const S = G.S; S.mode = v.mode; S.sp = v.sp; S.t = t; S.stage = 0; G.drawStory(); },
    },
    // ---- the manor map between stages (game.js drawMap): in parts that src/scr.c puts together for the stage just
    // cleared (the windows' states, the cart riding on, the ghosts flying home). The windows' glow is held still (its
    // breath of ±0.04 is lost in the dither); the eyes in the next stage's window blink on a 48-frame round (not 50)
    map: {
      patches: [['drawMapWin', [["if (((t + ex * 7) % 50) > 6)", "if (((t + ex * 7) % 48) > 6)"], ["0.42 + 0.04 * Math.sin(t / 9 + i)", "0.42"]]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.mode = 'map'; S.round = v.round || 1; S.lit = 0; },
      draw(v, t) {
        const S = G.S, g = D.g, P = v.p; S.t = t; S.round = v.round || 1;
        if (P === 'bg') { if (!G._map) G._map = G.bakeMap(); g.drawImage(G._map, 0, 0); }
        else if (P === 'title') { D.text('MOONLIGHT MANOR', 160, 2, 'm', { a: 'c' }); if (S.round > 1) D.text('ROUND ' + S.round, 300, 2, 'x', { a: 'r' }); }
        else if (P === 'win') G.drawMapWin(g, v.i, v.st, t);
        else if (P === 'bat') { const f = v.f; __GT.R(g, -1, 0, 3, 2, '1'); __GT.R(g, -4, -(f ? 2 : 0), 3, 1, '1'); __GT.R(g, 2, -(f ? 2 : 0), 3, 1, '1'); }
        else if (P === 'gh') D.spr(v.f ? 'sheet1' : 'sheet0', 0, 0, { s: 0.5 });
        else if (P === 'flash') { g.globalAlpha = 1 - t / 10; __GT.disc(g, 0, 0, 16, 'l'); g.globalAlpha = 1; }
        else if (P === 'cart') {   // drawMap's cart from window done - 1 to done, and the lamp's light once it is there
          const done = v.done, just = done - 1, rideA = 70, rideB = 150, from = Math.max(0, just), to = Math.min(15, done), Pt = G.mapPath(from, to), R = __GT.R;
          const k = done === 0 ? 1 : Math.max(0, Math.min(1, (t - rideA) / (rideB - rideA))), e = k * k * (3 - 2 * k), [cx, cy] = Pt.at(e).map(Math.round), bob = k > 0 && k < 1 ? ((t >> 2) & 1) : 0;
          __L.b(cx, cy);
          R(g, cx - 6, cy - 6 - bob, 12, 5, '1'); R(g, cx - 5, cy - 5 - bob, 10, 3, 'q'); R(g, cx - 5, cy - 5 - bob, 10, 1, 'p');
          R(g, cx - 4, cy - 1 - bob, 2, 2, '1'); R(g, cx + 2, cy - 1 - bob, 2, 2, '1');
          R(g, cx - 2, cy - 10 - bob, 5, 4, '1'); R(g, cx - 1, cy - 9 - bob, 3, 3, 'G'); R(g, cx - 2, cy - 11 - bob, 6, 2, 'm'); R(g, cx - 4, cy - 9 - bob, 2, 3, 'd');
          if (k >= 1 && (t >> 4) & 1) { g.globalAlpha = 0.5; g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(cx + 3, cy - 8); g.lineTo(cx + 18, cy - 13); g.lineTo(cx + 18, cy - 3); g.fill(); g.globalAlpha = 1; }
          __L.e();
        } else if (P === 'name') {   // the stage's line at the foot, blinking
          const done = v.done, d = GhostStages.DEFS[Math.min(done, GhostStages.count - 1)], fl = ['1F', '2F', '3F', '4F'][done >> 2];
          __GT.R(g, 40, 228, 240, 12, '1'); D.text(fl + '  STAGE ' + (done + 1) + '  ' + d.name, 160, 230, (t >> 4) & 1 ? 'l' : '7', { a: 'c' });
        }
      },
      dyn(str) { return /^ROUND \d+$/.test(str) ? 'mround' : null; },
    },
    // ---- the name entry (game.js drawEntry): the place being written (ni 0-2) a variant, t to the 20 s; the letters and
    // the score are the NEOGEO's
    entry: {
      // (the clock 5 px lower than the browser's: its top would be off the NEOGEO's screen)
      patches: [['drawEntry', [['BBSel.entryClock(this);', 'D.g.save(); D.g.translate(0, 5); BBSel.entryClock(this); D.g.restore();']]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.mode = 'entry'; S.score = 12340; S.name = ['A', 'A', 'A']; },
      draw(v, t) { const S = G.S; S.t = t; S.ni = v.ni; G.drawEntry(); },
      dyn(str, x, y) { return /^SCORE /.test(str) ? 'escore' : y === 116 ? 'eltr' : null; },
    },
    // ---- THE END (game.js drawTheEnd): the wheel held still (the frame does not run on the game over), each firework
    // a layer (its burst in 40 steps), each lamp a layer, the train's couplings, the ticket with the score (the NEOGEO's)
    theend: {
      patches: [['drawTheEnd', [
        ["if (ph < 12) { D.rect(x, y + (12 - ph) * 4, 1, 3, 'm'); continue; }", "__L.b(x, y); if (ph < 12) { D.rect(x, y + (12 - ph) * 4, 1, 3, 'm'); __L.e(); continue; }"],
        ['const k = (ph - 12) / (per - 12), rad', 'const k = Math.round((ph - 12) / (per - 12) * 40) / 40, rad'],
        ['if (k > 0.85 && (t & 1)) continue;', 'if (k > 0.85 && (t & 1)) { __L.e(); continue; }'],
        ["if (k < 0.15) K.disc(x, y, 3 - k * 18, 'D');", "if (k < 0.15) K.disc(x, y, 3 - k * 18, 'D'); __L.e();"],
        ["R(g, lx, 140, 2, 40, '8');", "__L.b(lx, 140); R(g, lx, 140, 2, 40, '8');"],
        ["else { K.disc(lx + 1, 134, 3, '9'); }", "else { K.disc(lx + 1, 134, 3, '9'); } __L.e();"],
        ["R(g, x + 16, 170, 8, 2, '9');", "__L.b(Math.round(x) + 16, 170); R(g, Math.round(x) + 16, 170, 8, 2, '9'); __L.e();"],
        ["this.ticketCard(tx, ty, 196, 30, 48, { bg: '0' });", "__L.b(tx, ty); this.ticketCard(tx, ty, 196, 30, 48, { bg: '0' });"],
        ["D.text('SCORE ' + D.num(S.score), tx + 122, ty + 17, 'F', { a: 'c', sh: false });", "D.text('SCORE ' + D.num(S.score), tx + 122, ty + 17, 'F', { a: 'c', sh: false }); __L.e();"],
      ]]],
      setup(v) { G.newGame('normal'); const S = G.S; S.mode = 'gameover'; S.fin = 1; S.stage = 15; S.frame = 0; S.score = 123450; },
      draw(v, t) { const S = G.S; S.t = t; G.drawTheEnd(); },
      dyn(str) { return /^SCORE /.test(str) ? 'escore' : null; },
    },
    // ---- the tutorial's caption over the lesson (game.js drawTutCap): each lesson's, as it is (ok 0) and done (ok 1),
    // clear or see-through (under: the cart or a ghost behind it)
    tutcap: {
      setup(v) { G.tutKeys = () => ({ J: 'A', F: 'B' }); G.startTutorial(); },   // (the NEOGEO's buttons: A jumps, B lights)
      draw(v, t) { const S = G.S;
        if (v.les != null) { D.text('LESSON ' + (v.les + 1), 160, 120, v.b ? 'm' : '7', { a: 'c', s: 2 }); return; }   // (the intro's, blinking)
        if (v.clr) { if (t > 30) G.banner('TUTORIAL CLEAR!', 'm', -16); if (t > 90) D.text('NOW PICK A MODE AND RIDE!', 160, 136, '7', { a: 'c' }); return; }
        S.mode = 'play'; S.tut.i = v.i; S.tut.ok = v.ok; S.C = { y: v.under ? -1000 : 9999 }; S.cam = { y: 0 }; G.drawTutCap(); },
    },
    // ---- the attract: the title, the cast, the best 10 (game.js drawAttract) ----
    // the title: the midway's sky, the big wheel, the midway strip scrolling (one picture, two copies), the loop of
    // track (one long picture of two of its waves, shifted: it repeats every 160π px, 63 sleepers' worth), Stella's cart
    // and the ghosts (sprites), the logo; the best scores are the NEOGEO's
    title: {
      cw: 1024,
      patches: [['drawAttract', [
        ["g.drawImage(B.mid, -((t * 0.3) % 640), 40); g.drawImage(B.mid, 640 - ((t * 0.3) % 640), 40);",
         "{ const mx = -Math.round((t * 0.3) % 640); __L.b(mx, 40); g.drawImage(B.mid, mx, 40); __L.e(); __L.b(mx + 640, 40); g.drawImage(B.mid, mx + 640, 40); __L.e(); }"],
        ["for (let x = 0; x < SW; x++) { const y = 206 + Math.round(Math.sin((x + t * 1.6) / 40) * 4); R(g, x, y - 1, 1, 1, '7'); R(g, x, y, 1, 1, '8'); R(g, x, y + 1, 1, 1, '9'); if ((x + (t * 1.6 | 0)) % 8 < 2) R(g, x, y + 2, 1, 2, 'e'); }",
         "{ const ph = Math.round((t * 1.6) % (160 * Math.PI)) % 504; __L.b(-ph, 200); for (let x = 0; x < SW + 504; x++) { const y = 206 + Math.round(Math.sin(x / 40) * 4); R(g, x - ph, y - 1, 1, 1, '7'); R(g, x - ph, y, 1, 1, '8'); R(g, x - ph, y + 1, 1, 1, '9'); if (x % 8 < 2) R(g, x - ph, y + 2, 1, 2, 'e'); } __L.e(); }"],
        // (the screen is 16 px shorter: the copyright keeps to the bottom (oy -12), the logo comes 4 px down so its top stays on)
        ["this.logo(160, 22);", "this.logo(160, 26);"],
        // (PUSH START / INSERT COIN every frame: src/svc.c blinks it, quicker while a credit is asked for)
        ["if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 146, 'm', { a: 'c' });", "D.text(BB.startTxt(), 160, 146, 'm', { a: 'c' });"],
      ]]],
      setup(v) { G.S = G.attractState(); },
      draw(v, t) { if (v.lang) { langLine(v.lang); return; } G.S.mode = 'title'; G.S.t = t; G.drawAttract(); },
      dyn(str) { return /^NORMAL \d+ +ARCADE \d+$/.test(str) ? 'hiline' : str === 'PUSH START' ? 'start' : str === 'FREE PLAY' ? 'coin' : null; },
    },
    cast: {
      setup(v) { G.S = G.attractState(); },
      draw(v, t) { G.S.mode = 'cast'; G.S.t = t; G.drawAttract(); },
    },
    // the best 10 of a board: its heading; the rows are the NEOGEO's (rank, name, score: by where the browser writes them)
    scores: {
      setup(v) { G.S = G.attractState(); },
      draw(v, t) { const S = G.S; S.mode = 'scores'; S.t = t; S.board = v.board; S.hl = null; G.drawAttract(); },
      dyn(str, x, y) { return y < 44 ? null : x === 76 ? 'hsr' : x === 116 ? 'hsn' : x === 244 ? 'hss' : null; },
    },
  };
}

// select.js with its draw cut into parts (window.__SP says which to draw), run again in the page with BBSel.install
// caught: window.__SELO is its options (rows, draw)
function selectSource() {
  let s = require('fs').readFileSync(require('path').join(__dirname, '../../../bitbox/games/ghost/select.js'), 'utf8');
  for (const [a, b] of [
    ["    D.clear('0');", "    if (__SP.bg) { D.clear('0');"],
    ["bulbString(200, 26, 324, 34, 9, t + 7, 12);", "bulbString(200, 26, 324, 34, 9, t + 7, 12); }"],
    ["g.bulbSign('SELECT MODE', 4 - Math.round((1 - tk) * 50), t,", "if (__SP.sign) g.bulbSign('SELECT MODE', 4, t,"],
    ["const by = BY + Math.round((1 - K.out(K.k(t, 2, 16))) * 200);", "const by = BY; if (__SP.booth) {"],
    ["D.rect(BX - 4, by + BH + 2, BW + 8, 1, 'c');", "D.rect(BX - 4, by + BH + 2, BW + 8, 1, 'c'); }"],
    ["rows.forEach((r, i) => {", "rows.forEach((r, i) => { if (!__SP.go && __SP.tk !== i) return;"],
    ["if (st.enter(0) > 0.5) {", "if ((__SP.stella || __SP.go) && st.enter(0) > 0.5) {"],
    ["vy = Math.round((1 - ek) * 200);", "vy = 0;"],
    ["D.rect(VX - 6, VY - 6, VW + 12, VH + 12, 'q');", "if (__SP.vframe) { D.rect(VX - 6, VY - 6, VW + 12, VH + 12, 'q');"],
    ["{ bulb(x, VY - 5); bulb(x, VY + VH + 4); }", "{ bulb(x, VY - 5); bulb(x, VY + VH + 4); } }"],
    ["ride(g, show, t);", "if (__SP.ride != null) ride(g, __SP.ride, t);"],
    ["const shut = st.since < 18", "if (__SP.curt) { const shut = st.since < 18"],
    ["K.disc(VX + k + 4, VY + 6, 4, 'r'); D.rect(VX, VY, VW, 1, 'm');", "K.disc(VX + k + 4, VY + 6, 4, 'r'); D.rect(VX, VY, VW, 1, 'm'); }"],
    ["if (ek >= 1) {", "if (__SP.plate && ek >= 1) {"],
    ["if (!go) SL.hint(", "if (__SP.hint) SL.hint("],
    ["if (go) K.dim(", "if (false) K.dim("],
  ]) { if (s.split(a).length !== 2) throw new Error('select.js: ' + a); s = s.replace(a, b); }
  return s;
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
      __REC.use({ dim: 1, dyn: sp.dyn, lift: sp.lift, glyph: sp.glyph, cw: sp.cw, clip: V.clip });
      BBX.game.lang = V.ja ? 'ja' : 'en';   // (game.js ja(): its Japanese lines)
      sp.setup(V.v);
      const frames = [];
      let bad = 0;
      for (let t0 = V.t0; t0 <= V.t1; t0++) { const t = V.half ? V.t0 + ((t0 - V.t0) & ~V.half) : t0; const f = __REC.frame(() => sp.draw(V.v, t)); frames.push(f); if (V.check) { const n = __REC.check(() => sp.draw(V.v, t), f); if (n) { bad++; if (bad < 6) console.log(screen, V.name, 't', t, n, 'px differ'); } } }
      if (V.check) frames.bad = bad;
      __REC.use(null); BBX.game.lang = 'en';
      return { frames, bad: frames.bad || 0, news: __REC.take() };
    }, [screen, Object.assign({}, V, { half: process.env.NG8 ? (+process.env.NG8_SCR || 2) - 1 : 0 }), pageScreens.toString()]);   // (NG8, the 8 MB trial: the screens move every other frame, every NG8_SCR-th)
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
const jaOf = V => V.map(x => Object.assign({}, x, { name: x.name + 'j', ja: 1 }));   // (src/scr.c: the Japanese takes after the English, in the same order)
async function capture(p, which) {
  const want = k => !which || which.split(',').includes(k);
  const ST = await p.evaluate(() => ({ n: GhostStages.count, nw: GhostStages.DEFS.map(d => !!(d.nw && window.__GT.NWF[d.nw])) }));
  const out = [];
  if (want('intro')) {
    const V = [];
    for (let s = 0; s < ST.n; s++) for (const again of [0, 1]) for (const r of [1, 2]) V.push({ name: `s${s}${again ? 'a' : ''}${r > 1 ? 'r' : ''}`, v: { stage: s, again, round: r }, t0: again ? 60 : 0, t1: 110 + (!again && r === 1 && ST.nw[s] ? 84 : 0) });
    V.push({ name: 'bonus', v: { stage: 0, bonus: 1 }, t0: 0, t1: 110 });
    out.push({ name: 'intro', oy: -8, rec: await record(p, 'intro', V.concat(jaOf(V))) });
  }
  // clear: n plain rows (3-7), the stamp row last or not; the parade: 1 row, or 2 with PERFECT!. Index (src/scr.c):
  // n - 3; 5 + n - 4 with the stamp; 9, 10 the parade
  if (want('clear')) {
    const V = [], T = n => 90 + 24 * n + 125;
    for (let n = 3; n <= 7; n++) V.push({ name: 'n' + n, v: { n }, t0: 24, t1: T(n) });
    for (let n = 4; n <= 7; n++) V.push({ name: 'n' + n + 's', v: { n, stamp: 1 }, t0: 24, t1: T(n) });
    V.push({ name: 'b1', v: { n: 1, bonus: 1 }, t0: 24, t1: T(1) }, { name: 'b2s', v: { n: 2, bonus: 1, stamp: 1 }, t0: 24, t1: T(2) });
    out.push({ name: 'clear', oy: -8, rec: await record(p, 'clear', V) });
  }
  // the continue: YES or NO picked (0, 1), t 0..600; the game over: t 0..300
  if (want('continue')) out.push({ name: 'continue', oy: -8, rec: await record(p, 'continue', [0, 1].map(cs => ({ name: 'cs' + cs, v: { cs }, t0: 0, t1: 601 }))) });
  if (want('over')) out.push({ name: 'over', oy: -8, rec: await record(p, 'over', [{ name: 'over', v: {}, t0: 0, t1: 301 }]) });
  // ---- the story, the map, the name entry, THE END (front screens), the tutorial's caption (over the ride) ----
  if (want('story')) {
    const V = [], FULL = []; for (const [mode, n] of [['opening', 3], ['ending', 2]]) for (let sp = 0; sp < n; sp++) {
      const full = await p.evaluate(([m, sp]) => { const pn = (m === 'opening' ? __GT.OPENING : __GT.ENDING)[sp]; return pn.l.join('').length * 2 + 20; }, [mode, sp]);
      FULL.push(full); V.push({ name: mode[0] + sp, v: { mode, sp }, t0: 0, t1: full + 221 }); }
    const rec = await record(p, 'story', V.concat(jaOf(V))); rec.consts = { STORY_FULL: FULL };
    out.push({ name: 'story', oy: -8, group: 'front', rec });
  }
  if (want('map')) {
    const V = [{ name: 'bg', v: { p: 'bg' }, t0: 0, t1: 0 }, { name: 'title', v: { p: 'title' }, t0: 0, t1: 0 }, { name: 'titler', v: { p: 'title', round: 2 }, t0: 0, t1: 0 }];
    for (let i = 0; i < 16; i++) V.push({ name: 'w0_' + i, v: { p: 'win', i, st: 0 }, t0: 0, t1: 0 }, { name: 'w1_' + i, v: { p: 'win', i, st: 1 }, t0: 0, t1: 47 }, { name: 'w2_' + i, v: { p: 'win', i, st: 2 }, t0: 0, t1: 31 });
    V.push({ name: 'bat0', v: { p: 'bat', f: 0 }, t0: 0, t1: 0 }, { name: 'bat1', v: { p: 'bat', f: 1 }, t0: 0, t1: 0 }, { name: 'gh0', v: { p: 'gh', f: 0 }, t0: 0, t1: 0 }, { name: 'gh1', v: { p: 'gh', f: 1 }, t0: 0, t1: 0 }, { name: 'flash', v: { p: 'flash' }, t0: 0, t1: 9 });
    for (let d = 0; d < 16; d++) V.push({ name: 'cart' + d, v: { p: 'cart', done: d }, t0: 0, t1: 182 });
    for (let d = 0; d < 16; d++) V.push({ name: 'name' + d, v: { p: 'name', done: d }, t0: 0, t1: 31 });
    out.push({ name: 'map', oy: -8, group: 'front', rec: await record(p, 'map', V) });
  }
  if (want('entry')) out.push({ name: 'entry', oy: -8, group: 'front', rec: await record(p, 'entry', [0, 1, 2].map(ni => ({ name: 'n' + ni, v: { ni }, t0: 0, t1: 1200 }))) });
  if (want('theend')) out.push({ name: 'theend', oy: -8, group: 'front', rec: await record(p, 'theend', [{ name: 'end', v: {}, t0: 0, t1: 900 }]) });
  if (want('tutcap')) {
    const V = []; for (let i = 0; i < 10; i++) for (const ok of [0, 1]) for (const under of [0, 1]) V.push({ name: `l${i}_${ok}${under}`, v: { i, ok, under }, t0: 0, t1: 0 });
    for (let i = 0; i < 10; i++) for (const b of [0, 1]) V.push({ name: `les${i}_${b}`, v: { les: i, b }, t0: 0, t1: 0 });
    V.push({ name: 'tclr', v: { clr: 1 }, t0: 0, t1: 91 });
    V.push(...jaOf(V.slice(0, 40)));   // (the lessons' lines; LESSON n and TUTORIAL CLEAR! are English in the browser too)
    const rec = await record(p, 'tutcap', V);
    rec.consts = { TUT_CAPH: await p.evaluate(() => { const G = BBX.game, out = []; for (let i = 0; i < 10; i++) { G.S.tut.i = i; G.S.mode = 'play'; const T = G.tutLines(); const big = T.ja || T.u; out.push(T.l.length * (big ? 18 : 10) + (big ? 6 : 8)); } return out; }),
      TUT_CAPH_JA: await p.evaluate(() => { const G = BBX.game, out = []; G.lang = 'ja'; for (let i = 0; i < 10; i++) { G.S.tut.i = i; G.S.mode = 'play'; const T = G.tutLines(); const big = T.ja || T.u; out.push(T.l.length * (big ? 18 : 10) + (big ? 6 : 8)); } G.lang = 'en'; return out; }) };
    out.push({ name: 'tutcap', oy: -8, rec });
  }
  // ---- the front screens (their own palettes) ----
  // the mode select: its parts (src/front.c draw_select); index names (SCV_SEL_*) as the variants'
  if (want('select')) {
    await p.evaluate(src => { const SL0 = BBSel.install; BBSel.install = (G, o) => { window.__SELO = o; }; try { (0, eval)(src); } finally { BBSel.install = SL0; } }, selectSource());
    const V = [{ name: 'bg', v: { p: 'bg' }, t0: 0, t1: 1279 }, { name: 'sign', v: { p: 'sign' }, t0: 0, t1: 295 }, { name: 'booth', v: { p: 'booth' }, t0: 30, t1: 30 }];
    for (let i = 0; i < 4; i++) V.push({ name: 'tkoff' + i, v: { p: 'tk', i, sel: (i + 1) % 4 }, t0: 0, t1: 0 });
    for (let i = 0; i < 4; i++) V.push({ name: 'tkon' + i, v: { p: 'tk', i, sel: i }, t0: 0, t1: 109 });
    for (let i = 0; i < 4; i++) V.push({ name: 'go' + i, v: { p: 'go', sel: i }, t0: 0, t1: 52 });
    V.push({ name: 'lumi', v: { p: 'stella' }, t0: 0, t1: 0 }, { name: 'lumij', v: { p: 'stella', since: 0 }, t0: 0, t1: 0 }, { name: 'vframe', v: { p: 'vframe' }, t0: 0, t1: 11 });
    const VC = [212, 54, 100, 90];   // the peep-show window (select.js VX, VY, VW, VH): its clip
    for (let i = 0; i < 4; i++) V.push({ name: 'ride' + i, v: { p: 'ride', i }, t0: 0, t1: 1279, clip: VC });
    V.push({ name: 'curt', v: { p: 'curt' }, t0: 0, t1: 18, clip: VC });
    for (let i = 0; i < 3; i++) V.push({ name: 'plate' + i, v: { p: 'plate', sel: i }, t0: 40, t1: 40 });
    V.push({ name: 'plate3', v: { p: 'plate', sel: 3 }, t0: 32, t1: 63 }, { name: 'plate3d', v: { p: 'plate', sel: 3, done: 1 }, t0: 40, t1: 40 });
    V.push({ name: 'hint', v: { p: 'hint' }, t0: 0, t1: 31 }, { name: 'clock', v: { p: 'clock' }, t0: 0, t1: 1200 });
    out.push({ name: 'sel', oy: -8, group: 'front', rec: await record(p, 'sel', V) });
  }
  // the attract: the title (t 0..660, 12 px up: the bottom line clear of the edge), the cast (0..480), the best 10 of
  // each board (0..480)
  if (want('attract')) {
    await p.waitForFunction(() => window.GHOST_CAB && GHOST_CAB.ready, null, { timeout: 60000 });   // (the logo: the printed one in dots)
    out.push({ name: 'title', oy: -12, group: 'front', rec: await record(p, 'title', [{ name: 'title', v: {}, t0: 0, t1: 660 }, { name: 'lja', v: { lang: 'ja' }, t0: 0, t1: 0 }, { name: 'len', v: { lang: 'en' }, t0: 0, t1: 0 }]) });
    out.push({ name: 'cast', oy: -8, group: 'front', rec: await record(p, 'cast', [{ name: 'cast', v: {}, t0: 0, t1: 480 }, { name: 'castj', v: {}, t0: 0, t1: 480, ja: 1 }]) });
    out.push({ name: 'scores', oy: -8, group: 'front', rec: await record(p, 'scores', ['normal', 'arcade', 'easy'].map(board => ({ name: board, v: { board }, t0: 0, t1: 480 }))) });
  }
  return out;
}
module.exports = { record, install, capture, bake, selectSource };
