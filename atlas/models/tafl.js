/* =====================================================================
   Hnefatafl on the 3D table — six boards and six sets of pieces (2026-12-10; Table3D.BOARDS.tafl / PIECES.tafl)
     'oak'      the first board (atlas/table3d.js MODELS.tafl): an oak board with a carved grid, knotwork corners and throne, a
                rune-carved walnut frame — the default
     'royal'    a collector's board: Macassar ebony frame in piano lacquer, an amboyna band in double gold stringing, quartered
                bird's-eye maple squares (the grain turned square by square), the attackers' squares in amboyna, ebony refuges with a
                mother-of-pearl and gold sun-cross; on a black lacquer plinth
     'mono'     「四つの石」 modern / abstract: honed warm-white mineral on a black plinth with a shadow gap; the field nested squares of
                four stones round the throne (after Albers, whole cells: SPEC.albers), a hairline groove grid, black squares on the
                refuges, a black disc in a brass ring on the throne, a dot on each start square, a brass hairline in the frame
     'sami'     the Sámi tablut that Linnaeus saw in Lapland (1732): reindeer hide stitched with pewter thread and red and blue wool,
                laid in a masur-birch frame engraved with the knife-handle patterns of duodji
     'steel'    the Viking swordsmith (2026-12-11, in place of the Oseberg oak — ユーザー「木材系が続いているので大きくイメージが違うものに」):
                pattern-welded steel, etched — the cells in turn the twisted-rod herringbone and the folded billet's waves —, brass wire
                beaten into the grid, a forged iron frame inlaid with a silver zigzag over a copper hatch (the Viking stirrups and
                spearheads), heat-blued start squares, a silver ring and copper sun-cross on the refuges, a gilt sun-wheel on the throne
     'teak'     Danish modern (2026-12-11, in place of Baltic amber — ユーザー「琥珀の盤駒がちょっといまいち」): oiled teak with the grain
                turned square by square, fumed-oak start squares, sterling stringing, a row of sterling beads on a fumed-oak strip round
                the frame, repoussé blossom bosses at its corners, sterling refuges (a blossom disc; the throne a planished plaque)
   (board/tafl/tools/gen_tafl3d.py bakes board/tafl/img/3d-<look>-c|n|r.webp — the top: frame, margin and the field's ground —,
    3d-<look>-a-c|n|r.webp — an atlas of the cell swatches and the marks — and 3d-<look>-s|sn|sr.webp — the sides; the rule set's
    field (n × n, corner or edge escape, the attackers' start squares) is laid out from the atlas here, at run time)
   Sets: 'carved' (walnut and bone, the oak board's), 'royal' (ebony and boxwood with gold), 'mono' (black pucks, white spheres, a
   white column king under a brass sphere), 'antler' (reindeer antler and smoked curly birch), 'umbo' (Viking shield bosses: blackened
   iron and bronze, riveted; the king a gilt spangenhelm banded in silver — in place of the Birka glass set), 'silver' (fumed oak and satin sterling,
   Danish modern: soft turned forms, the king under a sterling acorn; in place of the amber set)
   Table3D.MODELS.tafl(live, o) keeps the first board's interface: o.n = 11 | 9 | 7, o.edge, o.home, o.key;
   userData { top, S, n, cs, cell(f, r) → [x, z], piece(k: 1 att | 2 def | 3 king), FW (the board's width), look }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X || !X.MODELS || !X.MODELS.tafl) return;
  const ORIG = X.MODELS.tafl;   // the oak board
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const S = 8.6;
  const LOOKS = ['oak', 'steel', 'royal', 'mono', 'sami', 'teak'], SETS = ['carved', 'umbo', 'royal', 'mono', 'antler', 'silver'];   // (2026-12-11 ユーザー「とてもカッコ良いので盤駒を2番目に」: steel / umbo second)
  const SET_OF = { oak: 'carved', royal: 'royal', mono: 'mono', sami: 'antler', steel: 'umbo', teak: 'silver' };
  const OLD = { amber: 'teak', oseberg: 'steel' }, OLDS = { amber: 'silver', glass: 'umbo' };   // (2026-12-11: the amber and the Oseberg boards and their sets were replaced; a saved pick reads as the new one)
  const lookOk = k => LOOKS.includes(OLD[k] || k) ? OLD[k] || k : 'oak', setOk = k => SETS.includes(OLDS[k] || k) ? OLDS[k] || k : 'carved';
  const curLook = () => { try { const B = X.BOARDS && X.BOARDS.tafl; if (B) return lookOk(B.get()); } catch (e) {} return 'oak'; };
  const curSet = look => { try { const P = X.PIECES && X.PIECES.tafl; if (P) return setOk(P.get()); } catch (e) {} return SET_OF[look] || 'carved'; };
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../board/tafl/img/', s).href; } catch (e) {} return '../board/tafl/img/'; })();
  const V = 1;   // the pictures' version (?v=)
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function phys(o) {   // lite: the standard shader (no clearcoat / sheen)
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined && typeof p.color === 'string') p.color = lin(p.color);
    if (X.lite) { delete p.clearcoat; delete p.clearcoatRoughness; return new TT.MeshStandardMaterial(p); }
    return new TT[p.clearcoat !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p);
  }

  /* ---------- the boards ---------- */
  // FW: the board's width; TH: the slab; bv: its edge's bevel; cr: corner radius; lw: the grid line (world units);
  // A / B: cell swatches in the atlas (x, y, size) — B alternates with A (the quartered maple); home: the attackers' start squares
  // (crop: a slice of the swatch per cell; over: a mark laid over the cell); top / side: the lacquer
  const SPEC = {
    royal: { FW: 10.4, TH: .44, bv: .07, cr: .1, lw: .06, A: [0, 512, 512], B: [512, 512, 512], home: { at: [512, 0, 256], crop: true },
      corner: [0, 0, 256], throne: [256, 0, 256], ground: '#d9bb86',
      top: { ns: .5, cc: 1, ccr: .035, env: 1.1 }, side: { cc: 1, ccr: .05, env: 1.1 },
      plinth: { h: .14, inset: .2, color: '#0b0806', rough: .22, cc: 1 } },
    teak: { FW: 10.4, TH: .4, bv: .05, cr: .06, lw: .045, A: [0, 512, 512], B: [512, 512, 512], vary: .04, home: { at: [512, 0, 256], crop: true },
      corner: [0, 0, 256], throne: [256, 0, 256], ground: '#a8743f',
      top: { ns: .55, cc: .35, ccr: .22, env: 1.0 }, side: { cc: .35, ccr: .25, env: .95 },
      plinth: { h: .12, inset: .34, color: '#1e140c', rough: .55 } },
    sami: { FW: 10.6, TH: .5, bv: .06, cr: .08, lw: .06, rep: .2, home: { over: [512, 0, 256, 256] },
      corner: [0, 0, 256], throne: [256, 0, 256], ground: '#94603c',
      top: { ns: 1, env: .7 }, side: { env: .8 } },
    steel: { FW: 10.6, TH: .42, bv: .035, cr: .04, lw: .05, A: [0, 512, 512], B: [512, 512, 512], home: { at: [512, 0, 256], crop: true },
      corner: [0, 0, 256], throne: [256, 0, 256], ground: '#8d9095',
      top: { ns: .6, env: 1.1 }, side: { env: 1.05 },
      plinth: { h: .1, inset: .3, color: '#16171a', rough: .45, metal: .6 } },
    mono: { FW: 10.2, TH: .34, bv: .03, cr: .03, lw: .045, home: { over: [512, 0, 256, 256] },
      noX: true, albers: { base: [235, 231, 223], tones: [[233, 228, 218], [222, 211, 190], [206, 182, 143], [186, 146, 96]] },
      corner: [0, 0, 256], throne: [256, 0, 256], ground: '#ebe7df',
      top: { ns: .7, env: .8 }, side: { env: .8 },
      plinth: { h: .2, inset: .3, color: '#161616', rough: .6 } },
  };
  // the field laid out for a rule set, on three canvases (colour, normal, roughness / metalness), from the top and the atlas pictures
  const pics = {}, comp = {};
  function loadImg(src) { return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
  function picsOf(look) {   // (phones: the top at 1024, -h, as their canvases are 1024)
    const h = LO() ? '-h' : '';
    return pics[look + h] || (pics[look + h] = Promise.all(['c' + h, 'n' + h, 'r' + h, 'a-c', 'a-n', 'a-r'].map(k => loadImg(IMG + `3d-${look}-${k}.webp?v=${V}`))));
  }
  const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  function layout(look, o, cv) {
    const P = SPEC[look];
    return picsOf(look).then(im => {
      if (im.some(x => !x)) return false;
      const [tc, tn, tr, ac, an, ar] = im, W = cv[0].width, k = W / P.FW, f0 = (P.FW - S) / 2 * k, n = o.n, s = S * k / n, A2 = 2048 / W;   // (A2: atlas px per canvas px — the atlas is drawn at the top's density)
      const ctx = cv.map(c => { const g = c.getContext('2d'), z = c.width / W; g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return g; });   // (a smaller canvas — the roughness — drawn in the colour's coordinates)
      const src = [[tc, ac], [tn, an], [tr, ar]];
      ctx.forEach((g, i) => g.drawImage(src[i][0], 0, 0, W, W));
      const mid = n >> 1, home = new Set(o.home || []);
      if (!o.home) {   // (as the oak board: the usual start squares for n)
        if (n === 11) [[0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [1, 5]].forEach(([a, b]) => [[a, b], [b, a], [n - 1 - a, b], [b, n - 1 - a]].forEach(([x, y]) => home.add(y * n + x)));
        else for (let q = 0; q < n; q++) if ((q >= mid - (n === 9 ? 1 : 0) && q <= mid + (n === 9 ? 1 : 0)) || q === mid) [[q, 0], [0, q], [q, n - 1], [n - 1, q]].forEach(([x, y]) => home.add(y * n + x));
      }
      const special = new Set([mid * n + mid]); if (!o.edge) [0, n - 1, n * (n - 1), n * n - 1].forEach(i => special.add(i));
      const blit = (rect, x, y, w, h) => ctx.forEach((g, i) => g.drawImage(src[i][1], rect[0], rect[1], rect[2], rect[3], x, y, w, h));
      if (P.albers) {   // nested squares of four stones round the throne (after Albers), whole cells, each edge a fine joint
        const g = ctx[0], base = P.albers.base, sz = [n, n - 2, n - 4, n > 7 ? 3 : 1];
        P.albers.tones.forEach((c, j) => {
          const w = sz[j] * s, x = f0 + (n - sz[j]) / 2 * s;
          if (j) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(' + c.map((v, q) => Math.min(255, Math.round(v / base[q] * 255))).join(',') + ')'; g.fillRect(x, x, w, w); }
          g.globalCompositeOperation = 'source-over';
        });
      }
      const R = rnd(4242 + n * 7);
      const crop = (sw, i, x, y) => {   // a slice of a swatch, at its own place (and turned half round every other time)
        const cp = Math.min(sw[2], s * A2), ox = sw[0] + R() * (sw[2] - cp), oy = sw[1] + R() * (sw[2] - cp);
        blit([ox, oy, cp, cp], x, y, s + .6, s + .6);
      };
      for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) {
        const i = r * n + f, x = f0 + f * s, y = f0 + r * s;
        if (special.has(i)) continue;
        if (home.has(i) && P.home && P.home.crop) { crop(P.home.at, i, x, y); continue; }
        if (P.A) crop(P.B && (P.mixAB ? R() < .5 : (f + r) % 2) ? P.B : P.A, i, x, y);
        if (P.glowCell) {   // a polished slab of amber: brighter where the light passes through, deeper towards its edges
          const g = ctx[0], gr = g.createRadialGradient(x + s * .38, y + s * .36, 0, x + s * .5, y + s * .5, s * .78);
          gr.addColorStop(0, 'rgba(255,226,150,.22)'); gr.addColorStop(.55, 'rgba(255,200,120,0)'); gr.addColorStop(1, 'rgba(60,14,0,.34)'); g.fillStyle = gr; g.fillRect(x, y, s, s);
        }
        if (P.vary) { const g = ctx[0], v = (R() - .5) * 2 * P.vary; g.fillStyle = v < 0 ? `rgba(70,20,0,${-v})` : `rgba(255,214,120,${v})`; g.fillRect(x, y, s, s); }   // (each slice its own depth of colour)
        if (home.has(i) && P.home && P.home.over) { const a = P.home.over; blit(a, x, y, s, s); }
      }
      special.forEach(i => { const f = i % n, r = (i / n) | 0, a = i === mid * n + mid ? P.throne : P.corner; if (a) blit([a[0], a[1], a[2], a[2]], f0 + f * s, f0 + r * s, s, s); });
      // the grid: a segment per cell edge (P.rep: segments of that length, the stitches keep their size), then the crossings
      const lw = P.lw * k, LW = 48;
      const seg = (H, x, y) => { const m = P.rep ? Math.max(1, Math.round(S / n / P.rep)) : 1, l = s / m; for (let q = 0; q < m; q++) H ? blit([0, 256, 256, LW], x + q * l, y - lw / 2, l + .4, lw) : blit([256, 256, LW, 256], x - lw / 2, y + q * l, lw, l + .4); };
      for (let j = 0; j <= n; j++) for (let q = 0; q < n; q++) { seg(true, f0 + q * s, f0 + j * s); seg(false, f0 + j * s, f0 + q * s); }
      if (!P.noX) for (let j = 0; j <= n; j++) for (let q = 0; q <= n; q++) blit([320, 256, LW, LW], f0 + q * s - lw / 2, f0 + j * s - lw / 2, lw, lw);
      return true;
    });
  }
  // baked fields (KTX2, board/tafl/tools/bake_tafl_ktx2.js, 2026-12-11): the three canvases of a look and rule, laid out ahead and GPU-
  // compressed (ETC1S, 2048, the same on phones) — no layout on the page, a quarter to an eighth
  // of the GPU memory. KTX[look]: the rule keys baked (n + 'e' for an edge escape + the rule's own key). Anything else, or a file
  // that will not load, is laid out on canvases as before.
  const KH = { c: '-h', n: '-h', r: '-h' };   // (phones: the 1024 copies, -h — the same download as the WebP they had; 2026-12-11 ユーザー「通信量を下げつつ」)
  const RK = ['11', '11etawlbwrdd', '9e', '7', '7ardri'], KTX = { royal: RK, mono: RK, sami: RK, steel: RK, teak: RK }, KV = 3;
  function canvasMaps(look, o, W, RW) {   // the canvases (W: the colour's and normal's size; RW the roughness's, 1024 on the page)
    const P = SPEC[look];
    const cv = [0, 1, 2].map(i => { const c = document.createElement('canvas'); c.width = c.height = i === 2 ? (RW || Math.min(W, 1024)) : W; const g = c.getContext('2d'); g.fillStyle = i === 0 ? P.ground : i === 1 ? '#8080ff' : '#ff9900'; g.fillRect(0, 0, c.width, c.height); return c; });
    return { cv, done: layout(look, o, cv) };
  }
  function topMats(look, o) {
    const n = o.n, rk = n + (o.edge ? 'e' : '') + (o.home && o.key || ''), key = look + rk;   // (rk: what the layout depends on — n, the edge, a start of its own)
    if (comp[key]) return comp[key];
    const TT = T(), P = SPEC[look];
    const mk = (c, i) => { const t = new TT.CanvasTexture(c); if (i === 0) t.encoding = TT.sRGBEncoding; t.anisotropy = 8; return t; };
    const m = P.top;
    const baked = (KTX[look] || []).includes(rk) && X.ktx2;
    let tx;
    if (baked) {   // stand-ins (the ground, a flat normal, the roughness) until the files come
      tx = [P.ground, '#8080ff', '#ff9900'].map((f, i) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 4, 4); return mk(c, i); });
    } else {
      const { cv, done } = canvasMaps(look, o, LO() ? 1024 : 2048);
      tx = cv.map(mk);
      done.then(ok => { if (ok) { tx.forEach(t => { t.needsUpdate = true; }); if (X.kick) X.kick(400); } });
    }
    const M0 = phys(Object.assign({ map: tx[0], normalMap: tx[1], normalScale: new TT.Vector2(m.ns, m.ns), roughnessMap: tx[2], metalnessMap: tx[2], roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: m.env },
      m.cc ? { clearcoat: m.cc, clearcoatRoughness: m.ccr } : {}, P.glow ? { emissive: 0xffffff, emissiveMap: tx[0], emissiveIntensity: P.glow } : {}));
    const use = t => { M0.map = t[0]; M0.normalMap = t[1]; M0.roughnessMap = M0.metalnessMap = t[2]; if (P.glow) M0.emissiveMap = t[0]; if (X.kick) X.kick(400); };
    if (baked) Promise.all(['c', 'n', 'r'].map(k => X.ktx2(IMG + `k/${look}-${rk}-${k}${LO() ? KH[k] : ''}.ktx2?v=${KV}`))).then(kt => {
      if (kt.every(Boolean)) { kt.forEach(t => { t.anisotropy = 8; }); use(kt); return; }
      kt.forEach(t => t && t.dispose());
      const { cv, done } = canvasMaps(look, o, LO() ? 1024 : 2048), t2 = cv.map(mk);   // (no files: laid out here, as before)
      done.then(ok => { if (ok) use(t2); });
    });
    return (comp[key] = M0);
  }
  if (X.MODELS) X.__taflCompose = (look, o, W) => { const { cv, done } = canvasMaps(look, o, W, W); return done.then(ok => ok ? cv : null); };   // (the baking tool)
  const smaps = {};
  function sideMat(look) {
    return mat('side-' + look, () => {
      const TT = T(), L = new TT.TextureLoader(), done = () => { if (X.kick) X.kick(300); }, P = SPEC[look].side;
      const ld = (k, srgb) => { const t = L.load(IMG + `3d-${look}-${k}.webp?v=${V}`, done); if (srgb) t.encoding = TT.sRGBEncoding; t.wrapS = TT.RepeatWrapping; t.anisotropy = 4; return t; };
      return phys(Object.assign({ map: ld('s', true), normalMap: ld('sn'), roughnessMap: ld('sr'), metalnessMap: ld('sr'), roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: P.env || 1 },
        P.cc ? { clearcoat: P.cc, clearcoatRoughness: P.ccr } : {}));
    });
  }
  // the slab: a rounded square extruded with a bevel; the top (flat face + the upper part of the edge) and the sides apart
  const geos = {}, gkey = k => k + (LO() ? '-lo' : '');
  function outline(w, cr) {
    const TT = T(), sh = new TT.Shape(), h = w / 2, a = h - cr;
    if (cr < .005) { sh.moveTo(-h, -h); sh.lineTo(h, -h); sh.lineTo(h, h); sh.lineTo(-h, h); sh.lineTo(-h, -h); return sh; }
    sh.moveTo(-a, -h); sh.lineTo(a, -h); sh.absarc(a, -a, cr, -Math.PI / 2, 0, false); sh.lineTo(h, a); sh.absarc(a, a, cr, 0, Math.PI / 2, false);
    sh.lineTo(-a, h); sh.absarc(-a, a, cr, Math.PI / 2, Math.PI, false); sh.lineTo(-h, -a); sh.absarc(-a, -a, cr, Math.PI, Math.PI * 1.5, false);
    return sh;
  }
  function smoothN(g, cosMin) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, map = new Map(), key = i => Math.round(P[i * 3] * 2e3) + ',' + Math.round(P[i * 3 + 1] * 2e3) + ',' + Math.round(P[i * 3 + 2] * 2e3);
    for (let i = 0; i < n; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = []); a.push(i); }
    const out = new Float32Array(N.length);
    for (let i = 0; i < n; i++) {
      const a = map.get(key(i)), nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let sx = 0, sy = 0, sz = 0;
      for (const j of a) { const mx = N[j * 3], my = N[j * 3 + 1], mz = N[j * 3 + 2]; if (mx * nx + my * ny + mz * nz >= cosMin) { sx += mx; sy += my; sz += mz; } }
      const l = Math.hypot(sx, sy, sz) || 1; out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l;
    }
    N.set(out); g.attributes.normal.needsUpdate = true;
  }
  function slabGeos(look) {
    const key = gkey('slab-' + look); if (geos[key]) return geos[key];
    const TT = T(), P = SPEC[look], W = P.FW, TH = P.TH, bv = P.bv;
    const g0 = new TT.ExtrudeGeometry(outline(W, P.cr), { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .004, bevelSegments: LO() ? 3 : 6, curveSegments: LO() ? 4 : 8, steps: 1 });
    g0.rotateX(-Math.PI / 2); g0.translate(0, bv, 0);
    const kk = (W - .004) / (W + 2 * (bv - .004)); g0.scale(kk, 1, kk);
    const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); smoothN(g, .5);
    const Pp = g.attributes.position, N = g.attributes.normal, nt = Pp.count / 3, top = [], side = [];
    for (let t = 0; t < nt; t++) { let ny = 0, yy = 0; for (let j = 0; j < 3; j++) { ny += N.getY(t * 3 + j); yy += Pp.getY(t * 3 + j); } (ny / 3 > .5 && yy / 3 > TH * .5 ? top : side).push(t); }
    const build = (tris, uvf) => {
      const gg = new TT.BufferGeometry(), p = new Float32Array(tris.length * 9), nn = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
      tris.forEach((t, i) => { for (let j = 0; j < 3; j++) { const s = t * 3 + j, o = i * 3 + j; p.set([Pp.getX(s), Pp.getY(s), Pp.getZ(s)], o * 3); nn.set([N.getX(s), N.getY(s), N.getZ(s)], o * 3); const [u, v] = uvf(Pp.getX(s), Pp.getY(s), Pp.getZ(s), N.getX(s), N.getZ(s)); uv[o * 2] = u; uv[o * 2 + 1] = v; } });
      gg.setAttribute('position', new TT.BufferAttribute(p, 3)); gg.setAttribute('normal', new TT.BufferAttribute(nn, 3)); gg.setAttribute('uv', new TT.BufferAttribute(uv, 2));
      gg.computeBoundingSphere(); if (X.share) X.share(gg); return gg;
    };
    const topG = build(top, (x, y, z) => [x / W + .5, .5 - z / W]);
    const sideG = build(side, (x, y, z, nx, nz) => { const along = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? -z : z) + (nx > 0 ? W : 3 * W) : (nz > 0 ? x : -x) + (nz > 0 ? 0 : 2 * W); return [along / (W * 1.4), y / TH]; });
    g0.dispose(); if (g !== g0) g.dispose();
    return (geos[key] = { topG, sideG });
  }
  function board(look, o) {
    const TT = T(), P = SPEC[look], g = new TT.Group(), n = o.n || 11, cs = S / n;
    const { topG, sideG } = slabGeos(look), base = P.plinth ? P.plinth.h : P.feet ? P.feet.h : 0;
    const top = new TT.Mesh(topG, topMats(look, Object.assign({}, o, { n }))), side = new TT.Mesh(sideG, sideMat(look));
    top.castShadow = top.receiveShadow = side.castShadow = side.receiveShadow = true;
    top.position.y = side.position.y = base; g.add(top, side);
    if (P.plinth) {
      const q = P.plinth, w = P.FW - 2 * q.inset, key = gkey('plinth-' + look);
      const pg = geos[key] || (geos[key] = (() => { const e = new TT.ExtrudeGeometry(outline(w, Math.max(.02, P.cr - q.inset * .5)), { depth: q.h - .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 6 }); e.rotateX(-Math.PI / 2); e.translate(0, .01, 0); if (X.share) X.share(e); return e; })());
      const pm = mat('plinth-' + look, () => phys(Object.assign({ color: q.color, roughness: q.rough, metalness: q.metal || 0, envMapIntensity: 1 }, q.cc ? { clearcoat: q.cc, clearcoatRoughness: .06 } : {})));
      const pl = new TT.Mesh(pg, pm); pl.castShadow = pl.receiveShadow = true; g.add(pl);
    }
    if (P.feet) {   // ball feet
      const q = P.feet, key = gkey('feet-' + look), fg = geos[key] || (geos[key] = (() => { const e = new TT.SphereGeometry(q.r, LO() ? 14 : 24, LO() ? 10 : 16); e.translate(0, q.r * .92, 0); if (X.share) X.share(e); return e; })());
      const fm = mat('feet-' + look, () => phys({ color: q.color, roughness: .2, metalness: 1, envMapIntensity: 1.3 })), o2 = P.FW / 2 - q.inset;
      for (const [x, z] of [[-o2, -o2], [o2, -o2], [-o2, o2], [o2, o2]]) { const f = new TT.Mesh(fg, fm); f.position.set(x, 0, z); f.castShadow = true; g.add(f); }
    }
    const Y = base + P.TH + .002;
    g.userData = { look, top: Y, S, n, cs, FW: P.FW, cell: (f, r) => [X.cellPos(n, S, f), X.cellPos(n, S, r)], piece: null };
    return g;
  }

  /* ---------- the pieces ---------- */
  // k: 1 attacker, 2 defender, 3 king; r0: the piece's radius on this board (as the oak board: min(.42, cell × .4))
  const pgeo = {};
  function lathe(key, pts, seg, tol) {
    const k = gkey(key); if (pgeo[k]) return pgeo[k];
    const TT = T(), g = new TT.LatheGeometry((X.lp || (a => a))(pts, tol || .01).map(([a, b]) => new TT.Vector2(Math.max(.0005, a), b)), seg || (LO() ? 10 : 16));
    if (X.share) X.share(g); return (pgeo[k] = g);
  }
  function carvedSet(k, r0) {   // the oak board's own pieces (atlas/table3d.js MODELS.tafl: dark walnut attackers, bone defenders, a crowned king)
    const TT = T(), p = new TT.Group();
    const MAT = {
      1: mat('cv1', () => X.M({ map: X.wood('tfa', '#4a2c1c', '#1c0f08', 256, 256, 1.6), roughness: .32, clearcoat: .55, clearcoatRoughness: .3 })),
      2: mat('cv2', () => X.M({ map: X.wood('tfd', '#f4ead4', '#cdb689', 256, 256, 1.2), roughness: .34, clearcoat: .5, clearcoatRoughness: .3 })),
      gold: mat('cvg', () => X.M({ color: 0xf0c050, metalness: .7, roughness: .28 })),
    };
    const prof = (h, kk) => [[0, 0], [kk, 0], [kk * 1.02, h * .08], [kk * .9, h * .2], [kk * .62, h * .42], [kk * .5, h * .62], [kk * .6, h * .74], [kk * .48, h * .86], [kk * .26, h * .97], [0, h]];
    const key = 'cv' + (k === 3 ? 'k' : 'p') + r0.toFixed(3);
    p.add(X.mesh(lathe(key, k === 3 ? prof(r0 * 2.9, r0 * 1.1) : prof(r0 * 2.0, r0), 16), MAT[k === 1 ? 1 : 2]));
    if (k === 3) {
      const h = r0 * 2.9, band = X.mesh(new TT.CylinderGeometry(r0 * .44, r0 * .5, r0 * .3, 24, 1, true), MAT.gold); band.position.y = h * .86; band.material.side = TT.DoubleSide; p.add(band);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = X.mesh(new TT.ConeGeometry(r0 * .1, r0 * .32, 10), MAT.gold); c.position.set(Math.cos(a) * r0 * .44, h * .86 + r0 * .26, Math.sin(a) * r0 * .44); p.add(c); }
    }
    return p;
  }
  function piece(set, k, r0) {
    set = setOk(set);
    let p;
    if (set === 'carved' || !SETS_IMPL[set]) p = carvedSet(k, r0);
    else p = SETS_IMPL[set](k, r0);
    p.userData.kind = k;
    p.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return p;
  }
  const SETS_IMPL = {};
  // helpers: a profile [r, y] in units of r0 (an arc appended by arc(cx, cy, R, a0, a1) in degrees, upward = 90)
  const arc = (cy, R, a0, a1, n = 9, cx = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return o; };
  const sc = (pts, r0) => pts.map(([a, b]) => [a * r0, b * r0]);
  function part(geo, m, y = 0) { const TT = T(), o = new TT.Mesh(geo, m); o.position.y = y; return o; }
  function ringGeo(key, R, tube, rs, ts) { const k = gkey(key); if (pgeo[k]) return pgeo[k]; const g = new (T().TorusGeometry)(R, tube, rs || 4, ts || (LO() ? 12 : 18)); g.rotateX(Math.PI / 2); if (X.share) X.share(g); return (pgeo[k] = g); }
  function grainTex(key, base, streak, kk) {   // a fine grain along the piece (u round, v up the lathe)
    const NZ = X.makeNoise ? X.makeNoise(733) : ((x, y) => .5 + .25 * Math.sin(x * 3.1 + y * 1.7));
    return X.canvasTex(key, 256, 256, (g, W, H) => {
      const img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H, s = wrapN(NZ, u, v, 3, 40, 3), s2 = wrapN(NZ, u, v, 24, 160, 2), t = Math.min(1, Math.max(0, (s - .35) * kk + (s2 - .5) * .35));
        const i = (y * W + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = base[c] + (streak[c] - base[c]) * t; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  // royal: Staunton-turned men in gloss ebony and boxwood with a gold collar; the king taller, a gold coronet with a ball finial
  SETS_IMPL.royal = (k, r0) => {
    const TT = T(), p = new TT.Group(), dark = k === 1;
    const body = dark ? mat('ry1', () => phys({ map: grainTex('tfRyE', [24, 15, 10], [58, 36, 22], 1.6), color: 0xffffff, roughness: .3, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.15 }))
      : mat('ry2', () => phys({ map: grainTex('tfRyB', [240, 220, 172], [218, 190, 134], 1.4), color: 0xffffff, roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.05 }));
    const gold = mat('ryG', () => phys({ color: '#e7c06a', roughness: .2, metalness: 1, envMapIntensity: 1.35 }));
    if (k !== 3) {
      const P = [[0, 0], [1, 0], [1.02, .05], [.99, .11], [1.0, .15], [.9, .2], [.74, .27], [.66, .36], [.55, .55], [.46, .85], [.4, 1.12], [.54, 1.16], [.57, 1.22], [.54, 1.28], [.38, 1.31], [.32, 1.36], ...arc(1.66, .36, -62, 90, 7)];
      p.add(part(lathe('ryP' + r0.toFixed(3), sc(P, r0)), body));
      p.add(part(ringGeo('ryR' + r0.toFixed(3), r0 * .56, r0 * .035), gold, r0 * 1.19));
    } else {
      const P = [[0, 0], [1.1, 0], [1.12, .06], [1.08, .13], [1.1, .18], [.98, .24], [.8, .32], [.7, .44], [.58, .7], [.5, 1.2], [.44, 1.62], [.6, 1.67], [.64, 1.74], [.6, 1.8], [.44, 1.84], [.4, 1.9], [.5, 2.05], [.56, 2.25], [.5, 2.36], [0, 2.4]];
      p.add(part(lathe('ryK' + r0.toFixed(3), sc(P, r0)), body));
      p.add(part(ringGeo('ryKR' + r0.toFixed(3), r0 * .62, r0 * .04), gold, r0 * 1.71));
      // the coronet: an open band with six points, a pearl on each, and a ball finial on a short stem
      const cr = new TT.Group(), h0 = r0 * 2.2;
      const band = part(lathe('ryCB' + r0.toFixed(3), sc([[.56, 0], [.6, .04], [.6, .2], [.56, .22]], r0), LO() ? 10 : 16), gold, h0); cr.add(band);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2, c = new TT.Mesh(pgeo[gkey('ryCS')] || (pgeo[gkey('ryCS')] = new TT.ConeGeometry(.12, .34, 6)), gold);
        c.scale.setScalar(r0); c.position.set(Math.cos(a) * r0 * .58, h0 + r0 * .36, Math.sin(a) * r0 * .58); cr.add(c);
        const b = new TT.Mesh(pgeo[gkey('ryCP')] || (pgeo[gkey('ryCP')] = new TT.SphereGeometry(.06, 6, 4)), gold); b.scale.setScalar(r0); b.position.set(Math.cos(a) * r0 * .58, h0 + r0 * .56, Math.sin(a) * r0 * .58); cr.add(b);
      }
      cr.add(part(lathe('ryFin' + r0.toFixed(3), sc([[0, 0], [.1, 0], [.07, .14], [.06, .22], ...arc(.38, .17, -70, 90, 5)], r0), 10), gold, r0 * 2.36));
      p.add(cr);
    }
    return p;
  };

  // a drawn texture (u round the lathe, v up its profile), repeating round
  // noise that closes round the lathe (u wraps): the two ends faded into one another
  const wrapN = (NZ, u, v, su, sv, o) => (1 - u) * NZ(u * su + 50, v * sv, o) + u * NZ((u - 1) * su + 50, v * sv, o);
  function ptex(key, w, h, draw) { const t = X.canvasTex(key, w, h, draw); t.wrapS = T().RepeatWrapping; return t; }
  // mono: black and white, as plain as can be — black pucks with a soft shoulder, white spheres on a low foot, the king a white
  // column under a brass sphere (the four-stones board's brass)
  SETS_IMPL.mono = (k, r0) => {
    const TT = T(), p = new TT.Group();
    const blk = mat('mnB', () => phys({ color: '#141414', roughness: .52, metalness: 0, envMapIntensity: .9 }));
    const wht = mat('mnW', () => phys({ color: '#efece6', roughness: .42, metalness: 0, envMapIntensity: .95 }));
    const brass = mat('mnG', () => phys({ color: '#c9a35a', roughness: .3, metalness: 1, envMapIntensity: 1.2 }));
    const R = r0.toFixed(3);
    if (k === 1) p.add(part(lathe('mnA' + R, sc([[0, 0], [.92, 0], [.98, .03], [1, .08], [1, .44], ...arc(.44, .14, 0, 90, 4, .86), [.6, .6], [0, .62]], r0), LO() ? 14 : 24), blk));
    else if (k === 2) {
      p.add(part(lathe('mnF' + R, sc([[0, 0], [.62, 0], [.66, .03], [.62, .12], [.42, .16], [0, .16]], r0)), wht));
      p.add(part(lathe('mnS' + R, sc([...arc(.86, .78, -90, 90, 11)], r0)), wht));
    } else {
      p.add(part(lathe('mnK' + R, sc([[0, 0], [.74, 0], [.78, .03], [.78, .06], [.62, .09], [.6, 1.8], [.64, 1.84], [0, 1.85]], r0)), wht));
      p.add(part(ringGeo('mnKR' + R, r0 * .61, r0 * .03), brass, r0 * 1.84));
      p.add(part(lathe('mnKS' + R, sc(arc(2.26, .42, -90, 90, 10), r0)), brass));
    }
    return p;
  };
  // antler: the Sami knife-maker's turnings — attackers of smoked curly birch with an antler collar, defenders of reindeer antler
  // (the porous core showing on the top), the king of antler, taller, a crown of five tines and a soot-filled zigzag band
  SETS_IMPL.antler = (k, r0) => {
    const TT = T(), p = new TT.Group(), R = r0.toFixed(3);
    const birch = mat('anB', () => phys({ map: grainTex('tfAnB', [86, 48, 22], [46, 22, 9], 1.8), color: 0xffffff, roughness: .45, metalness: 0, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .9 }));
    const antler = mat('anA', () => phys({ map: ptex('tfAnA2', 256, 256, (g, W, H) => {   // ivory-white antler: fine streaks up the piece, a little darker in places
      const NZ = X.makeNoise ? X.makeNoise(911) : ((x, y) => .5), img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H, a = wrapN(NZ, u, v, 5, 2, 3), b = wrapN(NZ, u, v, 60, 3, 2), t = Math.min(1, Math.max(0, (a - .42) * 1.4)), st = Math.max(0, b - .6) * 1.6;
        const i = (y * W + x) * 4; d[i] = 238 - 26 * t - 30 * st; d[i + 1] = 228 - 30 * t - 34 * st; d[i + 2] = 204 - 34 * t - 40 * st; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }), color: 0xffffff, roughness: .38, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: .95 }));
    const core = mat('anC', () => phys({ map: ptex('tfAnCore2', 128, 128, (g, W, H) => {   // the antler cut across: a dense rim, a finely porous heart
      const NZ = X.makeNoise ? X.makeNoise(377) : ((x, y) => .5), img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const r = Math.hypot(x - W / 2, y - H / 2) / (W / 2), heart = Math.max(0, 1 - Math.max(0, r - .45) / .12), p = NZ(x / 3.2, y / 3.2, 2), pore = p > .6 ? Math.min(1, (p - .6) * 3) * heart : 0;
        const i = (y * W + x) * 4; d[i] = 236 - 10 * heart - 70 * pore; d[i + 1] = 226 - 14 * heart - 80 * pore; d[i + 2] = 200 - 18 * heart - 84 * pore; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }), color: 0xffffff, roughness: .6, metalness: 0 }));
    const band = mat('anZ', () => { const t = ptex('tfAnZ', 512, 64, (g, W, H) => {
      g.fillStyle = '#e6d8b8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2a1a0e'; g.lineWidth = 3.2; g.lineJoin = 'miter';
      g.beginPath(); for (let i = 0; i <= 24; i++) { const x = i / 24 * W, y = i % 2 ? H * .22 : H * .78; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.lineWidth = 2; [H * .06, H * .94].forEach(y => { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); });
      g.fillStyle = '#2a1a0e'; for (let i = 0; i < 24; i++) { const x = (i + .5) / 24 * W, up = i % 2; g.beginPath(); g.moveTo(x - 6, up ? H * .94 : H * .06); g.lineTo(x + 6, up ? H * .94 : H * .06); g.lineTo(x, up ? H * .7 : H * .3); g.fill(); }
    }); return phys({ map: t, color: 0xffffff, roughness: .5, metalness: 0 }); });
    const capDisc = (y, rr) => { const g = pgeo[gkey('anCap' + rr.toFixed(3))] || (pgeo[gkey('anCap' + rr.toFixed(3))] = new TT.CircleGeometry(rr, LO() ? 10 : 16).rotateX(-Math.PI / 2)); return part(g, core, y); };
    if (k === 1) {
      p.add(part(lathe('anP' + R, sc([[0, 0], [.98, 0], [1, .06], [.96, .14], [.78, .22], [.62, .4], [.56, .62], [.6, .8], [.66, .84], ...arc(1.02, .62, -10, 90, 6)], r0)), birch));
      p.add(part(lathe('anPc' + R, sc([[.6, 0], [.665, .01], [.67, .1], [.6, .11]], r0), LO() ? 10 : 16), antler, r0 * .76));
    } else if (k === 2) {
      p.add(part(lathe('anD' + R, sc([[0, 0], [.9, 0], [.93, .05], [.86, .12], [.66, .22], [.5, .4], [.44, .62], [.48, .8], [.6, .9], [.64, .96], [.6, 1.0], [.54, 1.04], [.6, 1.14], [.62, 1.26], [.58, 1.32], [0, 1.32]], r0)), antler));
      p.add(capDisc(r0 * 1.321, r0 * .58));
    } else {
      p.add(part(lathe('anK' + R, sc([[0, 0], [1.04, 0], [1.07, .06], [.98, .14], [.74, .26], [.56, .5], [.5, .9], [.54, 1.3], [.64, 1.46], [.7, 1.54], [.66, 1.58], [.71, 1.6], [.72, 1.9], [.66, 1.96], [0, 1.96]], r0)), antler));
      const bd = new TT.Mesh(pgeo[gkey('anKB' + R)] || (pgeo[gkey('anKB' + R)] = new TT.CylinderGeometry(r0 * .705, r0 * .7, r0 * .3, LO() ? 12 : 20, 1, true)), band); bd.position.y = r0 * 1.74; p.add(bd);
      p.add(capDisc(r0 * 1.961, r0 * .66));
      for (let i = 0; i < 5; i++) {   // the tines, leaning out a little, worn round at the tips
        const a = i / 5 * Math.PI * 2 + .3, t = new TT.Mesh(lathe('anT' + R, sc([[0, 0], [.13, 0], [.1, .3], [.06, .46], [0, .5]], r0), 6), antler);
        t.position.set(Math.cos(a) * r0 * .5, r0 * 1.93, Math.sin(a) * r0 * .5); t.rotation.set(Math.sin(a) * .22, 0, -Math.cos(a) * .22); p.add(t);
      }
    }
    return p;
  };
  // a beaten surface as a normal map (u round the lathe: the dents close round it); n: how many dents, r: their size (px of 256)
  function dentN(key, n0, n = 2600, r = 3, amp = .35) {
    const t = ptex(key, 256, 256, (g, W, H) => {
      const hgt = new Float32Array(W * H), rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(n0);
      for (let q = 0; q < n; q++) { const cx = rnd() * W, cy = rnd() * H, rr = r + rnd() * r, a = .5 + rnd() * .5;
        for (let y = Math.max(0, cy - rr | 0); y < Math.min(H, cy + rr + 1); y++) for (let dx = -rr | 0; dx <= rr; dx++) { const x = ((cx + dx | 0) % W + W) % W, d = Math.hypot(dx, y - cy) / rr; if (d < 1) hgt[y * W + x] -= a * (1 - d * d); } }
      const img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const h = i => hgt[i], gx = h(y * W + (x + 1) % W) - h(y * W + (x + W - 1) % W), gy = h(Math.min(H - 1, y + 1) * W + x) - h(Math.max(0, y - 1) * W + x);
        let nx = -gx * amp, ny = gy * amp, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const i = (y * W + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }); t.repeat.set(2, 1); return t;
  }
  // rivets: little domes in a ring, one geometry (one draw for them all)
  function rivetGeo(key, n, R, rr, y) {
    const k = gkey(key); if (pgeo[k]) return pgeo[k];
    const TT = T(), s = new TT.SphereGeometry(rr, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), sp = s.attributes.position.array, sn = s.attributes.normal.array;
    const P = new Float32Array(sp.length * n), N = new Float32Array(sn.length * n);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + Math.PI / n, cx = Math.cos(a) * R, cz = Math.sin(a) * R;
      for (let j = 0; j < sp.length; j += 3) { const o = i * sp.length + j; P[o] = sp[j] + cx; P[o + 1] = sp[j + 1] * .8 + y; P[o + 2] = sp[j + 2] + cz; N[o] = sn[j]; N[o + 1] = sn[j + 1]; N[o + 2] = sn[j + 2]; }
    }
    s.dispose();
    const g = new TT.BufferGeometry(); g.setAttribute('position', new TT.BufferAttribute(P, 3)); g.setAttribute('normal', new TT.BufferAttribute(N, 3)); g.computeBoundingSphere();
    if (X.share) X.share(g); return (pgeo[k] = g);
  }
  // umbo: Viking shield bosses (2026-12-11, in place of the Birka glass — ユーザー「オーセベリとセットの駒を大きくイメージが違うものに」):
  // a flange riveted round a domed boss, beaten by hand — the attackers oil-blackened iron with bronze rivets, the defenders
  // bronze with silvered rivets; the king a gilt spangenhelm, its four ribs and brow band silver, on a bronze flange
  SETS_IMPL.umbo = (k, r0) => {
    const TT = T(), p = new TT.Group(), R = r0.toFixed(3);
    const iron = mat('umI', () => phys({ color: '#5b5e64', roughness: .34, metalness: .88, envMapIntensity: 1.35, normalMap: dentN('tfUmD', 1066, 700, 6, .28), normalScale: new TT.Vector2(.5, .5) }));
    const bronze = mat('umB', () => phys({ color: '#b48f5c', roughness: .3, metalness: .95, envMapIntensity: 1.35, normalMap: dentN('tfUmD', 1066, 700, 6, .28), normalScale: new TT.Vector2(.4, .4) }));
    const gilt = mat('umG', () => phys({ color: '#d8b46a', roughness: .17, metalness: 1, envMapIntensity: 1.55, normalMap: dentN('tfUmD', 1066, 700, 6, .28), normalScale: new TT.Vector2(.55, .55) }));
    const silv = mat('umS', () => phys({ color: '#d3d6da', roughness: .22, metalness: .9, envMapIntensity: 1.45 }));
    // the boss: a flange (a turned-down rim), a short wall, a dome with a small button (units of r0; h: the dome's top)
    const umbo = (fl, w, h) => [[0, 0], [fl * 1.02, .035], [fl, .075], [w + .04, .095], [w * .96, .34], [w * 1.02, .37],
      ...Array.from({ length: 6 }, (_, i) => { const a = (i + 1) / 7 * Math.PI / 2; return [w * 1.02 * Math.cos(a), .37 + (h - .45) * Math.sin(a)]; }), [.15, h - .05], [.11, h], [0, h]];
    if (k !== 3) {
      const body = k === 1 ? iron : bronze, rv = k === 1 ? bronze : silv;
      p.add(part(lathe('umP' + R, sc(umbo(1, .64, 1.12), r0), LO() ? 14 : 20, .004), body));
      p.add(part(rivetGeo('umR' + R, 5, r0 * .83, r0 * .075, r0 * .075), rv));
    } else {   // the king: the spangenhelm, pointed, on a wider flange
      const hp = t => [.76 * Math.pow(Math.cos(t * Math.PI / 2), .55), .16 + t * 1.6];   // the helmet's profile (t 0 → 1: brow → apex)
      const prof = [[0, 0], [1.12, 0], [1.15, .03], [1.12, .075], [.8, .09], [.76, .12]];
      p.add(part(lathe('umKf' + R, sc(prof.slice(0, 6).concat([[0, .12]]), r0), LO() ? 14 : 22), bronze));
      p.add(part(lathe('umKh' + R, sc([[.76, .12], ...Array.from({ length: 9 }, (_, i) => hp(i / 8)), [0, 1.76]], r0), LO() ? 12 : 16, .002), gilt));
      const rk = gkey('umKr' + R);   // the four ribs (spangen): slices of the same profile, a little proud of it
      const rib = pgeo[rk] || (pgeo[rk] = (() => { const g = new TT.LatheGeometry(Array.from({ length: 9 }, (_, i) => { const [a, b] = hp(i / 8 * .97); return new TT.Vector2(Math.max(.0005, (a + .028)) * r0, b * r0); }), 2, -.11, .22); if (X.share) X.share(g); return g; })());
      for (let i = 0; i < 4; i++) { const m = new TT.Mesh(rib, silv); m.rotation.y = i * Math.PI / 2 + Math.PI / 4; p.add(m); }
      p.add(part(ringGeo('umKb2' + R, r0 * .765, r0 * .055, 4, 16), silv, r0 * .2));   // the brow band
      p.add(part(lathe('umKk' + R, sc(arc(0, .11, -90, 90, 4), r0), 8), silv, r0 * 1.74));   // the knob at the apex
      p.add(part(rivetGeo('umKv' + R, 6, r0 * .95, r0 * .07, r0 * .075), silv));
    }
    return p;
  };
  // silver: Danish modern (2026-12-11, in place of amber and jet) — soft turned forms; the attackers fumed oak with a sterling collar,
  // the defenders satin sterling (planished: a fine hammered dimpling in the normals), the king a sterling baluster under an acorn
  // (the silversmith's acorn: a dimpled cup, a smooth nut). The sterling is satin, half metal: a mirror would show the dark room.
  SETS_IMPL.silver = (k, r0) => {
    const TT = T(), p = new TT.Group(), R = r0.toFixed(3);
    const oak = mat('svO', () => phys({ map: grainTex('tfSvO', [44, 30, 20], [96, 70, 50], 1.5), color: 0xffffff, roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .25, envMapIntensity: 1.0 }));
    const dents = (key, n0) => dentN(key, n0);
    const ster = mat('svS', () => phys({ color: '#d2d4d7', roughness: .26, metalness: .85, envMapIntensity: 1.45, normalMap: dents('tfSvD2', 4242), normalScale: new TT.Vector2(.18, .18) }));
    const sterP = mat('svP', () => phys({ color: '#dcdee1', roughness: .16, metalness: .9, envMapIntensity: 1.5 }));   // (the polished parts: the collar, the nut)
    if (k === 1) {   // a low, soft bell of fumed oak, a sterling collar at its waist, a round crown
      p.add(part(lathe('svA' + R, sc([[0, 0], [.96, 0], [1, .05], [.98, .12], [.86, .3], [.66, .52], [.52, .74], [.5, .86], ...arc(1.12, .34, -50, 90, 6)], r0)), oak));
      p.add(part(ringGeo('svAR' + R, r0 * .52, r0 * .05), sterP, r0 * .8));
    } else if (k === 2) {   // a planished sterling pebble on a narrow foot, a polished bead at its crown
      p.add(part(lathe('svD2' + R, sc([[0, 0], [.76, 0], [.8, .04], [.75, .1], [.84, .16], [.96, .3], [.99, .46], [.92, .64], [.74, .82], [.46, .96], [.14, 1.02], [0, 1.03]], r0)), ster));
      p.add(part(lathe('svDb' + R, sc(arc(.0, .12, -90, 90, 4), r0), 8), sterP, r0 * 1.04));
    } else {   // the king: a sterling baluster, a fumed-oak band, the acorn on top
      p.add(part(lathe('svK' + R, sc([[0, 0], [1.04, 0], [1.07, .05], [1.0, .12], [.84, .24], [.66, .44], [.56, .74], [.54, 1.04], [.6, 1.24], [.66, 1.34], [.6, 1.42], [.4, 1.46], [.3, 1.5], [0, 1.5]], r0)), ster));
      p.add(part(lathe('svKb' + R, sc([[.55, 0], [.58, .02], [.58, .12], [.55, .14]], r0), LO() ? 10 : 16), oak, r0 * 1.12));
      const cup = sc([[.0, 0], [.16, 0], [.3, .06], [.4, .16], [.42, .26], [.4, .3], [0, .3]], r0), nut = sc([[0, 0], [.3, 0], ...arc(.06, .3, 0, 90, 6).slice(1).map(([a, b]) => [a, b * 1.6])], r0);
      p.add(part(lathe('svKc' + R, cup), ster, r0 * 1.48));
      p.add(part(lathe('svKn' + R, nut), sterP, r0 * 1.74));
      p.add(part(lathe('svKs' + R, sc([[0, 0], [.05, 0], [.04, .14], [0, .16]], r0), 8), sterP, r0 * 2.24));
    }
    return p;
  };

  /* ---------- Table3D.MODELS.tafl ---------- */
  const START = '...aaaaa........a................a....d....aa...ddd...aaa.ddkdd.aaa...ddd...aa....d....a................a........aaaaa...';
  X.MODELS.tafl = function (live, o = {}) {
    const look = o.look ? lookOk(o.look) : curLook(), set = o.set ? setOk(o.set) : curSet(look), n = o.n || 11;
    let g;
    if (look === 'oak' || !SPEC[look]) { g = ORIG(true, o); g.userData.FW = S + 1.1; g.userData.look = 'oak'; }
    else g = board(look, Object.assign({}, o, { n }));
    const U = g.userData, r0 = Math.min(.42, U.cs * .4);
    U.piece = kk => piece(o.set ? set : curSet(look), kk, r0); U.set = set;   // (the set read each time: a new pick reaches a board already on the table)
    if (live) return g;
    const moved = { 16: 13, 40: 46 };   // a couple of opening moves for a lived-in look (cells r*11+c)
    [...START].forEach((ch, i) => {
      if (ch === '.') return; const j = moved[i] ?? i, p = U.piece(ch === 'a' ? 1 : ch === 'd' ? 2 : 3), [x, z] = U.cell(j % 11, j / 11 | 0);
      p.position.set(x, U.top, z); g.add(p); const sh = X.contact(r0 * .9); sh.position.set(x, U.top + .002, z); g.add(sh);
    });
    return g;
  };
  X.tafl = { LOOKS, SETS, SET_OF, board: (look, o) => X.MODELS.tafl(true, Object.assign({}, o || {}, { look })), piece, SPEC, _impl: SETS_IMPL };
})();
