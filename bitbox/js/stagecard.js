/* BITBOX — tools for the stage cards (the "STAGE 1" title each game shows as a stage opens). claude/bitbox-spec.md §2.
   window.BBCard. Each game draws its own card in its own style (games/<id>/game.js drawIntro); this file only gives the
   pieces: big lettering in the 7×7 arcade font with a gradient fill, outlines, a drop shadow, a bevel and an italic slant
   (each letter is drawn once into a small canvas and kept, so a card costs a few drawImage calls a frame), ordered
   dithering for fades in the palette, pixel circles, and easing.
   Only palette colours (BB.PAL names) ever reach the screen: the letters are built pixel by pixel, never anti-aliased.
   The story-scene helpers (fa … ftext) are the exception: fades and smooth sub-dot zooms, so the scenes move at 60 fps. */
(function () {
'use strict';
const { PAL, RGB, FONT, D } = BB;
const GC = new Map();   // style key + letter -> canvas
const INK = new Map();  // letter -> its ink row by row (kx)
const PATS = new Map(); // colour + level + phase -> a 4×4 dither pattern
const ZC = new Map(), TC = new Map();   // zspr / pop: enlarged copies of sprites and words
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const C = {
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  // 0→1 as t goes from a to b
  k(t, a, b) { return C.clamp((t - a) / (b - a), 0, 1); },
  out(k) { return 1 - (1 - k) * (1 - k) * (1 - k); },
  inn(k) { return k * k * k; },
  back(k) { const s = 1.9; k -= 1; return 1 + k * k * ((s + 1) * k + s); },
  bounce(k) {
    if (k < 1 / 2.75) return 7.5625 * k * k;
    if (k < 2 / 2.75) { k -= 1.5 / 2.75; return 7.5625 * k * k + 0.75; }
    if (k < 2.5 / 2.75) { k -= 2.25 / 2.75; return 7.5625 * k * k + 0.9375; }
    k -= 2.625 / 2.75; return 7.5625 * k * k + 0.984375;
  },
  // a damped swing: starts at 1, settles to 0
  swing(t, per, damp) { return Math.cos(t / per * Math.PI * 2) * Math.exp(-t / damp); },

  // one letter in a style, as a canvas. Style: s (scale), fill (colours top→bottom, spread over the letter's height),
  // ol/ow (outline colour and width), ol2/ow2 (a second outline outside it), sh/sd (shadow colour and offset, down-right),
  // hi (colour of the top edge of each stroke), lo (bottom edge), ital (slant in px over the letter's height),
  // bulb (draw each font dot as a round bulb of this many px instead of a square)
  glyph(ch, o) {
    const key = ch + '|' + (o.key || (o.key = C.styleKey(o)));
    let cv = GC.get(key); if (cv) return cv;
    const s = o.s || 1, ow = o.ol ? (o.ow || 1) : 0, ow2 = o.ol2 ? (o.ow2 || 1) : 0, pad = ow + ow2, sd = o.sh ? (o.sd == null ? Math.max(1, s >> 1) : o.sd) : 0;
    const it = o.ital || 0, gh = 7 * s, gw = 7 * s + it, W = gw + pad * 2 + sd, H = gh + pad * 2 + sd;
    const f = FONT[ch] || '';
    const m = new Uint8Array(W * H);   // 1 = the letter's body
    for (let y = 0; y < gh; y++) {
      const sh = Math.round(it * (1 - (y + 0.5) / gh)), fr = (y / s) | 0;
      for (let x = 0; x < 7 * s; x++) {
        const fc = (x / s) | 0;
        if (f[fr * 7 + fc] !== '#') continue;
        if (o.bulb) { const cx = fc * s + s / 2, cy = fr * s + s / 2, r = o.bulb / 2; if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r) continue; }
        m[(y + pad) * W + x + sh + pad] = 1;
      }
    }
    const cl = new Uint8Array(W * H);  // 0 none, 1 body, 2 outline, 3 outer outline
    const R = pad;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (m[y * W + x]) { cl[y * W + x] = 1; continue; }
      if (!R) continue;
      let best = 99;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H || !m[yy * W + xx]) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy)) + (Math.abs(dx) === Math.abs(dy) && Math.abs(dx) > 1 ? 0.5 : 0);
        if (d < best) best = d;
      }
      if (best <= ow) cl[y * W + x] = 2; else if (best <= pad) cl[y * W + x] = 3;
    }
    cv = BB.cv(W, H);
    const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    const put = (i, c) => { const v = RGB[c]; if (!v) return; d[i * 4] = v[0]; d[i * 4 + 1] = v[1]; d[i * 4 + 2] = v[2]; d[i * 4 + 3] = 255; };
    if (sd) for (let y = H - 1; y >= sd; y--) for (let x = W - 1; x >= sd; x--) { if (cl[(y - sd) * W + x - sd]) put(y * W + x, o.sh); }
    const fill = o.fill || ['7'], fl = fill.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = cl[y * W + x]; if (!v) continue;
      if (v === 3) { put(y * W + x, o.ol2); continue; }
      if (v === 2) { put(y * W + x, o.ol); continue; }
      let c = fill[C.clamp(((y - pad) * fl / gh) | 0, 0, fl - 1)];
      if (o.hi && (y === 0 || cl[(y - 1) * W + x] !== 1)) c = o.hi;
      else if (o.lo && (y === H - 1 || cl[(y + 1) * W + x] !== 1)) c = o.lo;
      put(y * W + x, c);
    }
    g.putImageData(img, 0, 0);
    GC.set(key, cv); return cv;
  },
  styleKey(o) { return [o.s, (o.fill || []).join(''), o.ol, o.ow, o.ol2, o.ow2, o.sh, o.sd, o.hi, o.lo, o.ital, o.bulb].join(','); },
  pad(o) { return (o.ol ? (o.ow || 1) : 0) + (o.ol2 ? (o.ow2 || 1) : 0); },
  // width of a word in a style (the letters' bodies; outlines stick out by pad(o) on each side)
  w(str, o) {
    str = String(str).toUpperCase(); const s = o.s || 1, n = str.length;
    if (o.kern == null) return n ? n * 8 * s - s + (o.sp || 0) * (n - 1) : 0;
    const xs = C.kx(o.ref ? String(o.ref).toUpperCase() : str, o); return n ? xs.r - xs.l : 0;
  },
  // a letter's ink in the 7×7 font, row by row: [first column, last column] (null for an empty row), kept
  ink(ch) {
    let r = INK.get(ch); if (r) return r;
    const f = FONT[ch] || '', n = (f.length / 7) | 0, t = n === 10 ? 2 : 0; r = [];   // (a 10-row letter: its mark sits above row 0)
    for (let y = 0; y < 7; y++) {
      let a = -1, b = -1; for (let x = 0; x < 7; x++) if (f[(y + t) * 7 + x] === '#') { if (a < 0) a = x; b = x; }
      r.push(a < 0 ? null : [a, b]);
    }
    INK.set(ch, r); return r;
  },
  // o.kern: optical spacing. Each pair of letters is set so its bodies come no closer than o.kern px, looking one row up and
  // down too (the outlines are drawn round the bodies, so a diagonal near-touch counts), instead of every letter on the
  // same 8-dot pitch (that leaves T, 1 and I, whose ink is not in the middle of their cell, looking pushed to one side).
  // A space is o.kernSp px of paper between the ink either side of it (default: 2 × kern). Returns each letter's x.
  // o.ref: centre (w, big) as if the word were o.ref, so a word that differs only in its last letter (STAGE 1 … STAGE 5)
  // keeps the same letters in the same places (and the ports' pictures, made once, still fit).
  kx(str, o) {
    const s = o.s || 1, k = o.kern, ks = o.kernSp == null ? k * 2 : o.kernSp, xs = []; let x = 0, prev = null, gap = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === ' ') { xs.push(x); gap = 1; continue; }
      const L = C.ink(ch);
      if (prev) {
        const R = C.ink(prev.ch); let need = -1e9;
        if (gap) {   // across a space: the rightmost ink before it to the leftmost ink after it
          let rr = -1, ll = 7; for (let y = 0; y < 7; y++) { if (R[y]) rr = Math.max(rr, R[y][1]); if (L[y]) ll = Math.min(ll, L[y][0]); }
          need = (rr + 1) * s - ll * s + ks;
        } else for (let y = 0; y < 7; y++) {
          if (!R[y]) continue;
          for (let d = -1; d <= 1; d++) { const l = L[y + d]; if (l) need = Math.max(need, (R[y][1] + 1) * s - l[0] * s + k); }
        }
        x = prev.x + (need === -1e9 ? 8 * s : need);
      }
      xs.push(x); prev = { ch, x }; gap = 0;
    }
    // spaces sit where they fall (nothing is drawn for them). xs.l / xs.r: where the ink starts and ends, so a word is
    // centred on its ink, not on cells that may be half empty
    let l = 1e9, r = -1e9;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === ' ') continue; const I = C.ink(str[i]);
      for (let y = 0; y < 7; y++) if (I[y]) { l = Math.min(l, xs[i] + I[y][0] * s); r = Math.max(r, xs[i] + (I[y][1] + 1) * s); }
    }
    xs.l = l === 1e9 ? 0 : l; xs.r = r === -1e9 ? 0 : r;
    return xs;
  },
  // big lettering. x, y: the top-left of the letters' bodies (a: 'c' centres on x, 'r' ends at x).
  // o.fx(i, n, ch) may return { dx, dy, hide, alpha, c } for each letter (drop-ins, waves, flashes: c swaps in another style)
  big(str, x, y, o) {
    str = String(str).toUpperCase(); const s = o.s || 1, w = C.w(str, o), pad = C.pad(o), g = D.g;
    let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    const n = str.length, xs = o.kern == null ? null : C.kx(str, o), xb = x0 - (xs && o.ref ? C.kx(String(o.ref).toUpperCase(), o).l : xs ? xs.l : 0);
    for (let i = 0; i < n; i++) {
      if (xs) x0 = xb + xs[i];
      const ch = str[i], fx = o.fx ? o.fx(i, n, ch) || {} : {};
      if (ch !== ' ' && !fx.hide) {
        const cv = C.glyph(ch, fx.c || o);
        if (fx.alpha != null && fx.alpha < 1) g.globalAlpha = Math.max(0, fx.alpha);
        g.drawImage(cv, Math.round(x0 + (fx.dx || 0) - pad), Math.round(y + (fx.dy || 0) - pad));
        g.globalAlpha = 1;
      }
      x0 += 8 * s + (o.sp || 0);
    }
    return w;
  },

  // ordered dither of a colour over a box: lv 0 (nothing) .. 16 (solid). ph shifts the pattern. Drawn with a cached 4×4
  // pattern (one fill per call, not one per pixel: the screens between stages hold a dim for seconds — bitbox-spec §3)
  pat(c, lv, ph) {
    const key = c + lv + '|' + (ph & 3); let p = PATS.get(key); if (p) return p;
    const cv = BB.cv(4, 4); const x = cv.getContext('2d'); x.fillStyle = PAL[c] || c;
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) if (BAYER[yy * 4 + ((xx + ph) & 3)] < lv) x.fillRect(xx, yy, 1, 1);
    p = D.g.createPattern(cv, 'repeat'); PATS.set(key, p); return p;
  },
  dith(x, y, w, h, c, lv, ph) {
    lv = Math.round(lv); if (lv <= 0) return; if (lv >= 16) { D.rect(x, y, w, h, c); return; }
    const g = D.g; g.fillStyle = C.pat(c, lv, ph || 0); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  },
  // a whole-screen fade toward a colour, in dither
  dim(w, h, c, lv, y0, y1) {
    lv = Math.round(lv); if (lv <= 0) return; y0 = y0 || 0; y1 = y1 == null ? h : y1;
    if (lv >= 16) { D.rect(0, y0, w, y1 - y0, c); return; }
    const g = D.g; g.fillStyle = C.pat(c, lv, 0); g.fillRect(0, y0, w, y1 - y0);
  },
  // pixel circle outline / filled disc
  ring(cx, cy, r, c) {
    if (r < 0.5) { D.px(cx, cy, c); return; }
    let x = Math.round(r), y = 0, e = 1 - x; const g = D.g; g.fillStyle = PAL[c] || c; cx = Math.round(cx); cy = Math.round(cy);
    while (x >= y) {
      for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) g.fillRect(cx + a, cy + b, 1, 1);
      y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
    }
  },
  disc(cx, cy, r, c) {
    const g = D.g; g.fillStyle = PAL[c] || c; cx = Math.round(cx); cy = Math.round(cy); const R = Math.round(r);
    for (let y = -R; y <= R; y++) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); if (hw >= 0) g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1); }
  },
  // a 4-point twinkle
  spark(x, y, r, c, c2) {
    x = Math.round(x); y = Math.round(y);
    D.rect(x - r, y, r * 2 + 1, 1, c2 || c); D.rect(x, y - r, 1, r * 2 + 1, c2 || c); D.px(x, y, c);
    if (r > 2) { D.rect(x - 1, y - 1, 3, 3, c); }
  },
  // ---- smooth motion for the story scenes (こあ2 2026-12-13「OPのアニメは滑らかにアニメーションしてほしい」, spec §2) ----
  // Everything in a story scene moves on every one of the 60 frames a second: no on/off blinks, no positions that wait on
  // t >> n, no sudden jumps in size. These give the pieces. fa: an alpha that fades in over f frames from a and out over
  // the f frames before b (0 outside)
  fa(t, a, b, f) { f = f || 8; if (t < a || t >= b) return 0; return C.clamp(Math.min((t - a) / f, (b - t) / f), 0, 1); },
  // a soft 0..1 pulse (lo..1) in place of a blink
  pulse(t, per, lo) { lo = lo == null ? 0.35 : lo; return lo + (1 - lo) * (0.5 + 0.5 * Math.cos(t / per * Math.PI * 2)); },
  // a sine bob in whole pixels (amp of 2 or more reads as motion; a 1 px toggle reads as a flicker)
  bob(t, per, amp, ph) { return Math.round(Math.sin((t / per + (ph || 0)) * Math.PI * 2) * amp); },
  // draw with an alpha (fn draws as usual)
  alpha(a, fn) { if (a <= 0) return; if (a >= 1) { fn(); return; } const g = D.g, o = g.globalAlpha; g.globalAlpha = o * a; try { fn(); } finally { g.globalAlpha = o; } },
  // a sprite at a fractional place and scale, drawn from an enlarged copy with smoothing, so a slow drift, a zoom or a
  // turn glides instead of stepping a whole dot at a time. o: flip, tint, a (alpha), rot (radians, round the anchor),
  // ax/ay (anchor as a fraction of the sprite, default 0,0 = its top left at x,y)
  zspr(name, x, y, s, o) {
    o = o || {}; s = s || 1; const m = s > 3 ? 8 : 4, key = name + '|' + (o.flip ? 1 : 0) + '|' + (o.tint || '') + '|' + m;
    const b = BB.sprCanvas(name, o.flip, o.tint); let e = ZC.get(key);   // (rebuilt when the sprite table changed: another game's sprite of that name)
    if (!e || e.b !== b) { const c = BB.cv(b.width * m, b.height * m); const x2 = c.getContext('2d'); x2.imageSmoothingEnabled = false; x2.drawImage(b, 0, 0, c.width, c.height); if (ZC.size > 300) ZC.clear(); ZC.set(key, e = { b, c }); }
    const c = e.c;
    const g = D.g, w = c.width / m * s, h = c.height / m * s, ax = (o.ax || 0) * w, ay = (o.ay || 0) * h, sm = g.imageSmoothingEnabled, ga = g.globalAlpha;
    g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
    if (o.a != null) g.globalAlpha = ga * o.a;
    if (o.rot) { g.save(); g.translate(x + ax, y + ay); g.rotate(o.rot); g.drawImage(c, -ax, -ay, w, h); g.restore(); }
    else g.drawImage(c, x, y, w, h);
    g.imageSmoothingEnabled = sm; g.globalAlpha = ga;
  },
  // a word that pops in: its size eases from 0 past full (back) and settles, centred on x,y (the middle of the word),
  // smoothly scaled from an enlarged copy; then holds and fades out. t is frames since it appeared, life its length
  // (0 = stays). o: s (final scale, default 1), sh (shadow colour, default '0'), rise (px it drifts up over its life)
  pop(str, x, y, c, t, life, o) {
    o = o || {}; if (t < 0 || (life && t >= life)) return; const s = o.s || 1, sh = o.sh == null ? '0' : o.sh, str2 = String(str).toUpperCase();
    const key = str2 + '|' + c + '|' + sh; let cv = TC.get(key); const M = 4;
    if (!cv) {
      const w = D.tw(str2, 1) + 1; cv = BB.cv(w * M, 8 * M); const prev = D.use(cv.getContext('2d'));
      if (sh !== false) D._t(str2, M, M, sh, M); D._t(str2, 0, 0, c, M); D.use(prev); if (TC.size > 200) TC.clear(); TC.set(key, cv);
    }
    const k = C.clamp(t / 10, 0, 1), sc = s * (k < 1 ? C.back(k) : 1) * (o.squash && k >= 1 ? 1 + 0.06 * Math.sin(t / 7) : 1);
    if (sc <= 0.02) return;
    const a = life ? C.clamp((life - t) / 10, 0, 1) : 1, rise = o.rise ? o.rise * C.out(C.clamp(t / (life || 60), 0, 1)) : 0;
    const g = D.g, w = cv.width / M * sc, h = cv.height / M * sc, sm = g.imageSmoothingEnabled, ga = g.globalAlpha;
    g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high'; g.globalAlpha = ga * a;
    g.drawImage(cv, x - w / 2, y - rise - h / 2, w, h);
    g.imageSmoothingEnabled = sm; g.globalAlpha = ga;
  },
  // text that fades (alpha) in its window [a, b) and may drift up; the arcade font at whole scales, smooth fade
  ftext(str, x, y, c, t, a, b, o) { const al = C.fa(t, a, b, (o && o.f) || 8); if (al <= 0) return; C.alpha(al, () => D.text(str, x, y - ((o && o.rise) ? o.rise * C.out(C.k(t, a, b)) : 0), c, o)); },
  // a small seeded random (the same blips every frame of a card)
  rnd(seed) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; },
  // typewriter: the first n letters of a line (n grows with t)
  type(str, t, rate) { return String(str).slice(0, Math.max(0, Math.floor(t * (rate || 1)))); },
  // "ROUND 2  STAGE 3" style numbering shared by the games: the stage number alone, the round before it from round 2
  num(S) { return (S.round > 1 ? S.round + '-' : '') + (S.stage + 1); },
};
window.BBCard = C;
})();
