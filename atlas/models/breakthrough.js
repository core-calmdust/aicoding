/* =====================================================================
   Breakthrough on the 3D table (2026-12-05) — six boards (Table3D.BOARDS.breakthrough, 'atlas-breakthrough-look') and six sets
   of pawns (Table3D.PIECES.breakthrough, 'atlas-breakthrough-pc3').
   Boards: the 2D page's own four (board/breakthrough/img bd-<look>-<n>.webp squares in the fr-<look>.webp frame, as a raised slab):
     walnut  ウォルナットの象嵌盤 (the default) · marble 大理石と孔雀石 · leather 緑の革張り · slate スレート
   and two drawn here: maple メープルとウェンジ (a tournament board, pale and dark woods in a black frame) ·
   lacquer 朱と黒の漆 (vermilion and black lacquer, a thin gold line round the field).
   Pawns (a turned pawn — foot, waist, collar, ball head — as the 2D page's top-down pawns): wood 柘植と黒檀 (the default) ·
   stone 雪花石膏と縞瑪瑙 · metal 銀と青銅 · glass シーグラスとコバルト · porcelain 白磁と瑠璃釉 · lacquer 朱漆と黒漆.
   White (col 1, P1) moves up from the near side; Black (col 2) from the far side.
   Registers into Table3D:
     Table3D.MODELS.breakthrough(live)   the board (+ a game in progress unless live)
     Table3D.breakthrough = { board(n, look), piece(col, set), R, LOOKS, SETS }
     userData: { S, top, W, H, look, pt(x, y) → [x, z] (x: column left → right, y: row far → near), piece(col) → Group }
   Units: one square is 1.0; the slab is n + 2·BW across.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const BW = .62, TH = .46, RAD = .32, R = .36;
  const LOOKS = ['walnut', 'marble', 'leather', 'slate', 'maple', 'lacquer'];
  const SETS = ['wood', 'stone', 'metal', 'glass', 'porcelain', 'lacquer'];
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../board/breakthrough/img/', s).href; } catch (e) {} return '../board/breakthrough/img/'; })();
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function phys(o) {
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined) p.color = lin(p.color);
    if (p.emissive !== undefined) p.emissive = lin(p.emissive);
    if (X.lite) { delete p.clearcoat; delete p.clearcoatRoughness; delete p.transmission; delete p.thickness; delete p.ior; delete p.sheen; return new TT.MeshStandardMaterial(p); }
    return new TT[p.clearcoat !== undefined || p.transmission !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p);
  }
  const loadImg = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const FRAME = { walnut: '#3e2414', marble: '#1d1f22', leather: '#3b1d10', slate: '#2c3238', maple: '#17130f', lacquer: '#140c0a' };
  const LINE = { walnut: 'rgba(225,190,120,.7)', marble: 'rgba(214,196,150,.75)', leather: 'rgba(222,186,96,.85)', slate: 'rgba(210,214,220,.45)', maple: 'rgba(210,190,150,.35)', lacquer: 'rgba(236,196,104,.95)' };

  /* ---------- the drawn boards: maple & wenge, vermilion & black lacquer ---------- */
  function drawField(g, n, look, F, ox, oy) {
    const s = F / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dark = (x + y) % 2 === 1, px = ox + x * s, py = oy + y * s;   // (a1 — bottom left — is dark, as on the 2D page)
      if (look === 'maple') {   // the grain drawn here (straight-grained maple / wenge's dark stripes), turning square by square as real marquetry
        g.save(); g.beginPath(); g.rect(px, py, s, s); g.clip();
        g.fillStyle = dark ? '#3b2a1f' : '#e6cfa2'; g.fillRect(px, py, s, s);
        const vert = (x * 7 + y * 3) % 2 === 1, L = Math.ceil(s);
        for (let k = 0; k < L; k += 1) {
          const w = Math.sin(k * (dark ? .55 : .23) + (x * 13 + y * 7) + Math.sin(k * .07 + x) * 2.2) * .5 + .5;
          g.fillStyle = dark ? `rgba(14,8,4,${.12 + w * .45})` : `rgba(160,112,52,${.03 + Math.pow(w, 3) * .22})`;
          if (vert) g.fillRect(px + k, py, 1, s); else g.fillRect(px, py + k, s, 1);
        }
        for (let k = 0; k < 60; k++) { g.fillStyle = dark ? `rgba(120,90,60,${.05 + rnd() * .08})` : `rgba(90,60,20,${.04 + rnd() * .06})`; const a = px + rnd() * s, b = py + rnd() * s; if (vert) g.fillRect(a, b, 1, 3 + rnd() * 10); else g.fillRect(a, b, 3 + rnd() * 10, 1); }
        g.restore();
      } else {   // lacquer: polished vermilion / black, a faint brush-mottle, deeper at the edges
        g.fillStyle = dark ? '#1a0f0c' : '#a32a1a'; g.fillRect(px, py, s, s);
        const gr = g.createRadialGradient(px + s * .4, py + s * .35, s * .05, px + s / 2, py + s / 2, s * .75);
        gr.addColorStop(0, dark ? 'rgba(90,60,50,.18)' : 'rgba(255,140,100,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = gr; g.fillRect(px, py, s, s);
        for (let k = 0; k < 40; k++) { g.fillStyle = dark ? `rgba(120,80,60,${.03 + rnd() * .04})` : `rgba(80,10,0,${.03 + rnd() * .05})`; g.fillRect(px + rnd() * s, py + rnd() * s, 2 + rnd() * s * .3, 1 + rnd() * 2); }
      }
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(1, s * .012); g.strokeRect(px, py, s, s);
    }
  }
  function frameFill(g, look, Wp, ppu) {
    if (look === 'maple') { g.fillStyle = '#1b1510'; g.fillRect(0, 0, Wp, Wp); for (let y = 0; y < Wp; y++) { const w = Math.sin(y * .31 + Math.sin(y * .013) * 5) * .5 + .5; g.fillStyle = `rgba(0,0,0,${.08 + w * .3})`; g.fillRect(0, y, Wp, 1); } for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(120,95,70,${.04 + rnd() * .06})`; g.fillRect(rnd() * Wp, rnd() * Wp, 6 + rnd() * 40, 1); } return; }
    if (look === 'lacquer') {
      g.fillStyle = '#120a08'; g.fillRect(0, 0, Wp, Wp);
      for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(110,70,50,${.02 + rnd() * .04})`; g.fillRect(rnd() * Wp, rnd() * Wp, 4 + rnd() * 60, 1 + rnd() * 2); }
      const gr = g.createRadialGradient(Wp * .35, Wp * .3, 10, Wp / 2, Wp / 2, Wp * .75); gr.addColorStop(0, 'rgba(255,240,220,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(0, 0, Wp, Wp);
      return;
    }
    g.fillStyle = FRAME[look]; g.fillRect(0, 0, Wp, Wp);
  }

  /* ---------- the top: the frame band, the field, the coordinates ---------- */
  const tops = {};
  function topTex(n, look, fl) {   // fl: the board seen from Black's side (the coordinates turned with it)
    const key = look + n + (fl ? 'f' : ''); if (tops[key]) return tops[key];
    const TT = T(), W = n + 2 * BW, ppu = SZ(LO() ? 110 : 150), Wp = Math.round(W * ppu), o = BW * ppu, F = n * ppu;
    const c = document.createElement('canvas'); c.width = c.height = Wp;
    const map = new TT.CanvasTexture(c); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    // (2026-12-11) composed ahead for each look, size and side and GPU-compressed (Table3D.ktxOr); else composed here as before
    return (tops[key] = X.ktxOr ? X.ktxOr('bk' + key, map, draw) : (draw(), map));
    function draw() {
    const g = c.getContext('2d');
    const fromImg = !(look === 'maple' || look === 'lacquer');
    const coords = () => {   // the files a… along the near edge, the ranks 1… up the left side (the view of the side below), small and engraved
      g.font = `600 ${Math.round(ppu * .26)}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const ink = look === 'marble' || look === 'slate' || look === 'maple' || look === 'lacquer' ? 'rgba(232,214,170,.62)' : 'rgba(240,214,160,.55)';
      for (let i = 0; i < n; i++) {
        const f = 'abcdefgh'[fl ? n - 1 - i : i], r = String(fl ? i + 1 : n - i);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(f, o + (i + .5) * ppu, Wp - o / 2 + 1.5); g.fillText(r, o / 2, o + (i + .5) * ppu + 1.5);
        g.fillStyle = ink; g.fillText(f, o + (i + .5) * ppu, Wp - o / 2); g.fillText(r, o / 2, o + (i + .5) * ppu);
      }
    };
    const finish = () => {
      // the stringing round the field, and a soft inner shadow where the frame steps down to the field
      g.strokeStyle = LINE[look]; g.lineWidth = ppu * (look === 'lacquer' ? .035 : .028); g.strokeRect(o - ppu * .06, o - ppu * .06, F + ppu * .12, F + ppu * .12);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = ppu * .03; g.strokeRect(o - ppu * .015, o - ppu * .015, F + ppu * .03, F + ppu * .03);
      coords();
      // a gentle vignette over the whole top (light from the room, the edges a little darker)
      const vg = g.createRadialGradient(Wp * .45, Wp * .4, Wp * .2, Wp / 2, Wp / 2, Wp * .75); vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = vg; g.fillRect(0, 0, Wp, Wp);
    };
    frameFill(g, look, Wp, ppu);
    if (!fromImg) { drawField(g, n, look, F, o, o); finish(); }
    else { g.fillStyle = look === 'marble' ? '#e8e6e0' : look === 'leather' ? '#2f6a42' : look === 'slate' ? '#9aa0a8' : '#8a6438'; g.fillRect(o, o, F, F); }
    map.needsUpdate = true;
    if (fromImg) Promise.all([loadImg(IMG + 'fr-' + look + '.webp'), loadImg(IMG + 'bd-' + look + '-' + n + '.webp')]).then(([fr, bd]) => {
      if (fr) { const tile = ppu * 3.4; for (let y = 0; y < Wp; y += tile) for (let x = 0; x < Wp; x += tile) g.drawImage(fr, x, y, tile, tile); }
      if (bd) g.drawImage(bd, o, o, F, F);
      finish(); map.needsUpdate = true; if (X.kick) X.kick(300);
    });
    }
  }

  /* ---------- the slab ---------- */
  const slabs = {};
  function slabGeo(n) {
    if (slabs[n]) return slabs[n];
    const TT = T(), W = n + 2 * BW, a = W / 2 - RAD, sh = new TT.Shape();
    sh.moveTo(-a, -W / 2); sh.lineTo(a, -W / 2); sh.absarc(a, -a, RAD, -Math.PI / 2, 0, false); sh.lineTo(W / 2, a); sh.absarc(a, a, RAD, 0, Math.PI / 2, false);
    sh.lineTo(-a, W / 2); sh.absarc(-a, a, RAD, Math.PI / 2, Math.PI, false); sh.lineTo(-W / 2, -a); sh.absarc(-a, -a, RAD, Math.PI, Math.PI * 1.5, false);
    const bv = .07, g = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .01, bevelSegments: LO() ? 3 : 5, curveSegments: LO() ? 6 : 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, bv, 0);
    const k = (W - .02) / (W + 2 * (bv - .01)); g.scale(k, 1, k);
    const P = g.attributes.position, UV = g.attributes.uv, side = new Uint8Array(P.count);
    g.groups.forEach(q => { if (q.materialIndex === 1) for (let i = q.start; i < q.start + q.count; i++) side[i] = 1; });
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (side[i]) UV.setXY(i, (x + z) / 2.4, y / TH * .3); else UV.setXY(i, x / W + .5, .5 - z / W); }
    g.computeVertexNormals(); g.computeBoundingSphere();
    return (slabs[n] = g);
  }
  function sideTex(look) {
    return mat('sideT' + look, () => {
      if (look === 'maple') return X.canvasTex('bt-ebs', 256, 64, (g, W, H) => { g.fillStyle = '#1b1510'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x++) { const w = Math.sin(x * .3 + Math.sin(x * .02) * 4) * .5 + .5; g.fillStyle = `rgba(0,0,0,${.08 + w * .3})`; g.fillRect(x, 0, 1, H); } });
      if (look === 'lacquer') return X.canvasTex('bt-lqs', 256, 64, (g, W, H) => { g.fillStyle = '#140b09'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(236,196,104,.9)'; g.fillRect(0, H * .16, W, 2); });
      const t = new (T().TextureLoader)().load(IMG + 'fr-' + look + '.webp', () => X.kick && X.kick(200)); t.encoding = T().sRGBEncoding; t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(2, 1); return t;
    });
  }
  const ROUGH = { walnut: .42, marble: .2, leather: .7, slate: .74, maple: .38, lacquer: .16 };
  function board(n, look) {
    n = [6, 7, 8].includes(+n) ? +n : 8;
    look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.breakthrough ? X.BOARDS.breakthrough.get() : 'walnut');
    const TT = T(), g = new TT.Group(), W = n + 2 * BW;
    const glossy = look === 'marble' || look === 'lacquer' || look === 'walnut' || look === 'maple';
    const topOf = fl => mat('top' + look + n + (fl ? 'f' : ''), () => phys(Object.assign({ map: topTex(n, look, fl), color: '#ffffff', roughness: ROUGH[look], metalness: 0, envMapIntensity: glossy ? 1 : .6 }, glossy && look !== 'walnut' && look !== 'maple' ? { clearcoat: .7, clearcoatRoughness: .14 } : look === 'walnut' || look === 'maple' ? { clearcoat: .35, clearcoatRoughness: .3 } : {})));
    const topM = topOf(false);
    const sideM = mat('side' + look, () => phys({ map: sideTex(look), color: look === 'marble' || look === 'slate' ? '#d8d8d8' : '#ffffff', roughness: Math.min(.8, ROUGH[look] + .05), envMapIntensity: .8 }));
    const slab = new TT.Mesh(slabGeo(n), [topM, sideM]); slab.castShadow = slab.receiveShadow = true; g.add(slab);
    Object.assign(g.userData, { S: n, top: TH + .002, W, H: W, look, pt: (x, y) => [-n / 2 + x + .5, -n / 2 + y + .5], piece: col => piece(col),
      setFlip: fl => { slab.material = [topOf(!!fl), sideM]; if (X.kick) X.kick(200); } });   // (playing Black: the coordinates as Black sees them)
    return g;
  }

  /* ---------- the pawns ---------- */
  const geos = {};
  function pawnGeo() {
    const k = LO() ? 'lo' : 'hi'; if (geos[k]) return geos[k];
    const TT = T(), V = (x, y) => new TT.Vector2(x, y), pts = [V(0, 0)];
    // the foot: a rounded base, a cove, a bead; the waist tapering up to the collar; the neck; the ball head
    const arc = (cx, cy, r, a0, a1, s) => { for (let i = 0; i <= s; i++) { const a = a0 + (a1 - a0) * i / s; pts.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } };
    pts.push(V(R - .03, 0)); arc(R - .03, .03, .03, -Math.PI / 2, 0, 3); pts.push(V(R, .07));
    arc(R - .035, .1, .035, 0, Math.PI / 2, 3);   // the top of the foot
    pts.push(V(R - .09, .14)); arc(R - .09, .17, .03, -Math.PI / 2, Math.PI / 2, 4);   // a bead
    pts.push(V(.2, .22));
    for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push(V(.2 - .085 * Math.pow(t, .8), .22 + .25 * t)); }   // the waist
    pts.push(V(.2, .49)); arc(.2, .51, .02, -Math.PI / 2, Math.PI / 2, 3); pts.push(V(.13, .53));   // the collar
    pts.push(V(.1, .56));
    const hr = .165, hc = .56 + hr * .82, a0 = -Math.PI / 2 + Math.acos(.1 / hr) * .55;   // the head, meeting the neck
    for (let i = 0; i <= 10; i++) { const a = -Math.asin(.82) + (Math.PI / 2 + Math.asin(.82)) * i / 10; pts.push(V(Math.max(.0001, Math.cos(a) * hr), hc + Math.sin(a) * hr)); }
    pts.push(V(0, hc + hr));
    const g = new TT.LatheGeometry(X.lp ? X.lp(pts, .002) : pts, LO() ? 16 : 28);
    g.computeVertexNormals(); if (X.share) X.share(g); return (geos[k] = g);
  }
  const H_PAWN = .56 + .165 * 1.82;
  // the turning rings and the grain / veins (a small canvas each)
  function grainTex(key, a, b, kind) {
    return X.canvasTex('btpc-' + key, SZ(256), SZ(256), (g, W) => {
      g.fillStyle = a; g.fillRect(0, 0, W, W); let s = key.length * 97; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      if (kind === 'wood') { for (let y = 0; y < W; y += 1) { const v = Math.sin(y * .21 + Math.sin(y * .05) * 3) * .5 + .5; g.fillStyle = b; g.globalAlpha = .08 + v * .22; g.fillRect(0, y, W, 1); } g.globalAlpha = 1; for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${.04 + r() * .06})`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1); } }
      else if (kind === 'vein') { g.strokeStyle = b; for (let i = 0; i < 9; i++) { g.globalAlpha = .15 + r() * .3; g.lineWidth = .6 + r() * 1.6; g.beginPath(); let x = r() * W, y = 0; g.moveTo(x, y); while (y < W) { x += (r() - .5) * 26; y += 10 + r() * 18; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
      else if (kind === 'band') { for (let y = 0; y < W; y++) { const v = Math.sin(y * .09 + Math.sin(y * .02) * 4); g.fillStyle = b; g.globalAlpha = Math.max(0, v) * .35; g.fillRect(0, y, W, 1); } g.globalAlpha = 1; }
      else if (kind === 'turn') { for (let y = 0; y < W; y++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.025)'; g.fillRect(0, y, W, 1); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${.03 + r() * .05})`; g.fillRect(r() * W, r() * W, 1 + r() * 3, 1); } }
    }, 1);
  }
  const SPEC = {
    wood: [() => ({ map: grainTex('box', '#e3c189', '#a87b3e', 'wood'), roughness: .42, clearcoat: .45, clearcoatRoughness: .3 }), () => ({ map: grainTex('ebo', '#2a1c14', '#090605', 'wood'), roughness: .34, clearcoat: .55, clearcoatRoughness: .25 })],
    stone: [() => ({ map: grainTex('alab', '#f1ede4', '#bdb5a6', 'vein'), roughness: .3, clearcoat: .5, clearcoatRoughness: .2 }), () => ({ map: grainTex('onyx', '#17171b', '#4a4a52', 'band'), roughness: .16, clearcoat: .8, clearcoatRoughness: .08 })],
    metal: [() => ({ map: grainTex('silv', '#d9dde2', '#9aa0a8', 'turn'), roughness: .26, metalness: .95 }), () => ({ map: grainTex('brnz', '#a8743f', '#6b3c18', 'turn'), roughness: .34, metalness: .9 })],
    glass: [() => ({ color: '#a9e2cf', roughness: .32, transmission: .5, thickness: .6, ior: 1.45, clearcoat: 1, clearcoatRoughness: .1, transparent: true, opacity: .93 }), () => ({ color: '#2848b8', roughness: .14, transmission: .45, thickness: .6, ior: 1.5, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .95 })],
    porcelain: [() => ({ color: '#f7f6f1', roughness: .18, clearcoat: 1, clearcoatRoughness: .06 }), () => ({ color: '#1f3c8a', roughness: .16, clearcoat: 1, clearcoatRoughness: .05 })],
    lacquer: [() => ({ color: '#b8321f', roughness: .2, clearcoat: 1, clearcoatRoughness: .08 }), () => ({ color: '#16100d', roughness: .18, clearcoat: 1, clearcoatRoughness: .06 })],
  };
  // a gold ring on the collar (porcelain: a cobalt / white band; lacquer: gold) — the sets that carry a trim
  const TRIM = { porcelain: ['#2a4fb0', '#f3efe2'], lacquer: ['#d9a840', '#d9a840'] };
  function pieceMat(col, set) {
    return mat('pc' + set + col, () => { const o = SPEC[set][col === 1 ? 0 : 1](); if (o.map) o.color = '#ffffff'; return phys(Object.assign({ envMapIntensity: 1.1 }, o)); });
  }
  function piece(col, set) {
    set = SETS.includes(set) ? set : (X.PIECES && X.PIECES.breakthrough ? X.PIECES.breakthrough.get() : 'wood');
    const TT = T(), g = new TT.Group(), body = new TT.Mesh(pawnGeo(), pieceMat(col, set));
    body.castShadow = body.receiveShadow = true; body.rotation.y = rnd() * Math.PI * 2; g.add(body);
    const tr = TRIM[set];
    if (tr) { const rg = mat('trimG', () => { const q = new TT.TorusGeometry(.222, .013, 6, LO() ? 20 : 36); q.rotateX(Math.PI / 2); return q; }); const m = mat('trim' + set + col, () => phys({ color: tr[col === 1 ? 0 : 1], roughness: .25, metalness: set === 'lacquer' ? .9 : 0, clearcoat: set === 'porcelain' ? 1 : undefined })); const t = new TT.Mesh(rg, m); t.position.y = .51; g.add(t); }
    g.userData = { col, h: H_PAWN, set };
    return g;
  }

  X.MODELS.breakthrough = function (live) {
    const g = board(8), U = g.userData, Y = U.top;
    if (live) return g;
    // a game in progress: White has broken through on the c-file, Black's wall holds the right
    const W0 = ['a1', 'b1', 'c1', 'e1', 'f1', 'g1', 'h1', 'a2', 'b2', 'd2', 'g2', 'h2', 'c3', 'f3', 'e4', 'c5'], B0 = ['a8', 'b8', 'd8', 'e8', 'g8', 'h8', 'a7', 'c7', 'e7', 'f7', 'h7', 'b6', 'g6', 'f6', 'd5'];
    const put = (sq, col) => { const x = 'abcdefgh'.indexOf(sq[0]), y = 8 - +sq[1], p = U.piece(col), [px, pz] = U.pt(x, y); p.position.set(px, Y, pz); g.add(p); if (X.contact) { const sh = X.contact(R * .95, .5); sh.position.set(px, Y + .001, pz); g.add(sh); } };
    W0.forEach(s => put(s, 1)); B0.forEach(s => put(s, 2));
    return g;
  };
  X.breakthrough = { board, piece, R, H: H_PAWN, LOOKS, SETS };
})();
