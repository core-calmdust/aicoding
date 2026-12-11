/* =====================================================================
   カーリングリバーシ (Curling Reversi) on the 3D table — a slab of ice, 8 × 8 cells, floating in a basin of water.
   The flicked discs glide on the ice; a disc pushed over the edge drops into the water and is gone (board/icereversi/engine.js).
   Four boards (Table3D.BOARDS.icereversi, chosen in the portal's 盤 row), each the 2D page's slab (../board/icereversi/img/bd-*.webp,
   its field cropped) in a basin of its own:
   · 'rink'    (the default) a white-lacquered indoor basin with a blue cap rail, navy water; matte reversi discs
   · 'lake'    a night lake: the dark clear ice with its cracks and bubbles, a snowy shore round black water; discs of polished
               granite (pale and charcoal, speckled)
   · 'glacier' the turquoise glacier ice, banks of blue-white ice round teal water; glossy glass-like discs
   · 'frost'   the green felt of an othello board, a faint hoarfrost on its nap, walnut sides, in a walnut box round dark
               green water; frosted satin discs
   The house (the curling rings: 3 / 2 / 1 points) is painted on the ice. The wall (an option): a low kerb of packed ice round
   the slab (the flicked disc starts on top of it) and the four corner cells cut out of the slab, open water below.
   Registers into Table3D:
     Table3D.MODELS.icereversi(live, look, o)   o.wall: the kerb and the corner holes · o.pro: the PRO event's house (one circle)
     Table3D.icereversi = { board(look, o), LOOKS, K }
     userData: { top, K, look, wall, S (slab side, world), WY (the water's surface), KH (the kerb's height above the ice),
                 xz(x, y) (cells → world), piece(c 1 black | 2 white) → Group (inner .userData.disc: flip it round x),
                 dot(c) → css colour, water (the water mesh) }
   Units: K world units per cell (1.05: the disc matches Table3D.rvDisc, the 8.4-wide reversi board).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const HERE = (document.currentScript && document.currentScript.src) || location.href;
  const N = 8, K = 1.05, S = N * K, R = .397 * K;
  const TOP = .46, SLAB = .3, WY = TOP - .1, KH = .075, KW = .44 * K;   // the ice's top, its thickness, the water, the kerb
  const MW = 1.55, RIM = .5, RIMH = TOP + .1;   // the water round the slab (world), the basin's rim (width, top)
  const LOOKS = ['rink', 'lake', 'glacier', 'frost', 'cave', 'crater'];
  const IV = { frost: 4, lake: 6, glacier: 6, cave: 3, crater: 1 };
  const CLEAR = { lake: 1, glacier: 1, cave: 1, crater: 1 }, DEEP = { lake: 1, crater: 1, cave: 1 };   // the boards seen into (clearIce) · with a deep layer   // the ice pictures' versions (board/icereversi/tools/gen_3d.py)
  const lookNow = () => X.BOARDS && X.BOARDS.icereversi ? X.BOARDS.icereversi.get() : 'rink';
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, share = g => { if (X.share) X.share(g); return g; }, geo = (k, f) => geos[k] || (geos[k] = share(f()));
  const LK = {
    rink: { water: ['#0c3550', '#041a2c'], shelf: 'rgba(70,190,220,1)', fleck: 'rgba(150,200,235,.16)', side: '#d4ecf8', kerb: '#e9f4fb', kerbEdge: '#9cc6e0', dots: ['#1c1d20', '#f3f1ea'] },
    lake: { water: ['#0b1820', '#03080c'], shelf: 'rgba(60,110,140,1)', fleck: 'rgba(170,200,225,.10)', side: '#5b7d96', kerb: '#cfdbe4', kerbEdge: '#7a95aa', dots: ['#2a2c30', '#dcdad4'] },
    glacier: { water: ['#0b5260', '#032c35'], shelf: 'rgba(90,220,225,1)', fleck: 'rgba(170,240,240,.14)', side: '#bff0f6', kerb: '#d9f6fa', kerbEdge: '#7fcfdc', dots: ['#0f2a3e', '#eefbff'] },
    cave: { water: ['#2a9ad0', '#0b4a80'], shelf: 'rgba(130,230,255,1)', fleck: 'rgba(200,240,255,.18)', side: '#bfe6fb', kerb: '#cfe9fb', kerbEdge: '#5d9fd2', dots: ['#0d1d33', '#e6f4ff'] },
    crater: { water: ['#0b1d22', '#020708'], shelf: 'rgba(60,200,150,1)', fleck: 'rgba(170,240,210,.12)', side: '#3d5664', kerb: '#c9d6dc', kerbEdge: '#6f8792', dots: ['#141618', '#e9ecef'] },
    frost: { water: ['#0f2b26', '#06130f'], shelf: 'rgba(70,150,130,1)', fleck: 'rgba(170,220,200,.10)', side: '#cfe6dc', kerb: '#e6efe9', kerbEdge: '#94b8a8', dots: ['#16211d', '#eef3ee'] },
  };

  /* ---------- the ice's top: the 2D slab's field (loaded) with the house painted on ---------- */
  const FIELD0 = 88 / 1024, FIELD1 = 936 / 1024;   // where the 8 × 8 field lies in the 2D slab picture
  function house(g, W, pro, look) {   // the curling house, as the 2D page paints it (render.js paintRules), in a W-pixel square of 8 cells
    const C = W / N, mid = W / 2, r2 = 2.14 * C, r1 = 1.1 * C;
    g.save();
    if (pro) {   // the PRO event (2026-12-09): one scoring circle — the red 2, the rest 1 — drawn as a small curling house
      g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.fillStyle = 'rgba(225,60,55,.32)'; g.fill();
      g.beginPath(); g.arc(mid, mid, .62 * C, 0, 7); g.moveTo(mid + .44 * C, mid); g.arc(mid, mid, .44 * C, 0, 7); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill('evenodd');
      g.lineWidth = Math.max(2, C * .035); g.strokeStyle = 'rgba(200,45,45,.85)'; g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.stroke();
      g.beginPath(); g.arc(mid, mid, C * .07, 0, 7); g.fillStyle = 'rgba(200,45,45,.9)'; g.fill();
      g.font = `800 ${Math.round(C * .22)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lab = (x, y, s, col) => { g.lineWidth = C * .06; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
      lab(mid, mid - C * .84, '2', 'rgba(170,30,30,.95)'); lab(mid, mid - C * 1.62, '1', 'rgba(40,60,80,.85)');
      g.restore(); return;
    }
    // (the ice cave's ice is blue itself: there the blue ring is drawn deeper, and edged with white, to stand out)
    const cv = look === 'cave';
    g.beginPath(); g.arc(mid, mid, r2, 0, Math.PI * 2); g.moveTo(mid + r1, mid); g.arc(mid, mid, r1, 0, Math.PI * 2); g.fillStyle = cv ? 'rgba(10,40,140,.42)' : 'rgba(40,110,215,.24)'; g.fill('evenodd');
    if (cv) { g.lineWidth = Math.max(3, C * .07); g.strokeStyle = 'rgba(235,248,255,.75)'; g.beginPath(); g.arc(mid, mid, r2 + C * .05, 0, 7); g.stroke(); g.beginPath(); g.arc(mid, mid, r1 - C * .05, 0, 7); g.stroke(); }
    g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.fillStyle = 'rgba(225,60,55,.32)'; g.fill();
    g.lineWidth = Math.max(2, C * .035);
    g.strokeStyle = 'rgba(30,90,190,.8)'; g.beginPath(); g.arc(mid, mid, r2, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(200,45,45,.85)'; g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.stroke();
    g.beginPath(); g.arc(mid, mid, C * .07, 0, 7); g.fillStyle = 'rgba(200,45,45,.9)'; g.fill();
    g.font = `800 ${Math.round(C * .22)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lab = (x, y, s, col) => { g.lineWidth = C * .06; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
    lab(mid, mid - C * .5, '3', 'rgba(170,30,30,.95)'); lab(mid, mid - C * 1.62, '2', 'rgba(20,70,165,.95)'); lab(mid, mid - C * 2.6, '1', 'rgba(40,60,80,.85)');
    g.restore();
  }
  const texs = {};
  // the field: its own art for the 3D board (board/icereversi/tools/gen_3d.py, 2048 px — the 2D slab's field was only 848 px),
  // the house painted on at full size
  function iceTex(look, pro) {
    const key = look + (pro ? 'p' : '') + SZ(2048); if (texs[key]) return texs[key];
    const TT = T(), W = SZ(2048), c = document.createElement('canvas'); c.width = c.height = W;
    const t = new TT.CanvasTexture(c); t.encoding = TT.sRGBEncoding; t.anisotropy = 8;
    // (2026-12-11) the picture with its house, composed ahead and GPU-compressed (Table3D.ktxOr); else composed here as before
    const draw = () => {
      const g = c.getContext('2d'), L = LK[look];
      g.fillStyle = L.side; g.fillRect(0, 0, W, W); house(g, W, pro, look);   // (until the picture comes)
      const img = new Image(); img.decoding = 'async';
      img.onload = () => { g.clearRect(0, 0, W, W); g.drawImage(img, 0, 0, W, W); house(g, W, pro, look); t.needsUpdate = true; if (X.kick) X.kick(300); };
      img.src = new URL('../../board/icereversi/img/ice3d-' + look + '.webp?v=' + (IV[look] || 1), HERE).href;
    };
    return (texs[key] = X.ktxOr ? X.ktxOr('irF' + look + (pro ? 'p' : '') + '-' + (IV[look] || 1), t, draw) : (draw(), t));
  }
  // its relief and finish (R: bump — skate grooves, scored lines, rime; G: roughness — polished ice glossy, scratches matte)
  function rbTex(look) {
    const key = 'rb' + look; if (texs[key]) return texs[key];
    const TT = T(), t = new TT.TextureLoader().load(new URL('../../board/icereversi/img/ice3d-' + look + '-rb.webp?v=' + (IV[look] || 1), HERE).href, () => { if (X.kick) X.kick(300); });
    t.encoding = TT.LinearEncoding; t.anisotropy = 8;
    return (texs[key] = t);
  }
  // the lake's clear ice (2026-12-09 ユーザー「湖：盤面の透明度を高くした感じでより氷っぽく」): the picture is in layers
  // (board/icereversi/tools/gen_3d.py lake) — the deep layer at the slab's bottom and the milky fracture sheets half way down (the
  // -rb picture's B) are looked at through the ice with parallax, the surface (RGBA: only what lies on it) over them. The
  // surface's own tangent frame comes from screen derivatives, so it holds however the board is turned.
  function deepTex(look) {
    const key = 'deep' + look; if (texs[key]) return texs[key];
    const TT = T(), t = new TT.TextureLoader().load(new URL('../../board/icereversi/img/ice3d-' + look + '-deep.webp?v=' + (IV[look] || 1), HERE).href, () => { if (X.kick) X.kick(300); });
    if (TT.SRGBColorSpace) t.colorSpace = TT.SRGBColorSpace; else t.encoding = TT.sRGBEncoding; t.anisotropy = 8;
    return (texs[key] = t);
  }
  // (2026-12-09 ユーザー「氷河と夜の湖の盤の下に実際に水を入れることはできないか」): under the slab, water — seen through the ice at
  // the slab's depth (the same parallax): its colour deepening with the angle, ripples that bend what lies under it, and the light
  // the waves focus on it (caustics) moving all the time on FLOW_T. The lake's deep picture lies at the bottom of that water.
  const UW = { lake: { deep: [.015, .05, .09], hi: [.35, .62, .85], k: .4, see: .9 }, glacier: { deep: [.01, .13, .18], hi: [.6, .98, 1], k: 1.2, see: .72 },
    cave: { deep: [.02, .14, .26], hi: [.75, 1, 1], k: .5, see: .9 }, crater: { deep: [.004, .01, .02], hi: [.3, .6, .55], k: .22, see: .9 } };
  function clearIce(m, look) {
    const deep = DEEP[look] ? deepTex(look) : null, aur = look === 'crater', W = UW[look] || UW.lake, v3 = a => `vec3( ${a.map(x => x.toFixed(3)).join(', ')} )`;
    m.onBeforeCompile = sh => {
      if (deep) sh.uniforms.irDeep = { value: deep };
      sh.uniforms.irT = FLOW_T;
      // (three's own names: vMapUv and colour decoding by the texture from r151, vUv and mapTexelToLinear before)
      const nu = +T().REVISION >= 151;
      sh.fragmentShader = `${deep ? 'uniform sampler2D irDeep;\n#define IR_DEEP\n' : ''}${aur ? '#define IR_AUR\n' : ''}uniform float irT;\n#define IR_UV ${nu ? 'vMapUv' : 'vUv'}\n#define IR_LIN( c ) ${nu ? '( c )' : 'mapTexelToLinear( c )'}
float irCaus( vec2 p, float t ) {
  p = mod( p, 6.2831853 ) - 250.; vec2 i = p; float c = 1.;
  for ( int n = 0; n < 4; n ++ ) { float tt = t * ( 1. - 3.5 / float( n + 1 ) ); i = p + vec2( cos( tt - i.x ) + sin( tt + i.y ), sin( tt - i.y ) + cos( tt + i.x ) );
    c += 1. / length( vec2( p.x / ( sin( i.x + tt ) / .006 ), p.y / ( cos( i.y + tt ) / .006 ) ) ); }
  c /= 4.; c = 1.17 - pow( c, 1.4 ); return clamp( pow( abs( c ), 8. ) * .6, 0., 1. );
}
` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += irAurC;`).replace('#include <map_fragment>', `
  vec3 irAurC = vec3( 0. );
#ifdef USE_MAP
  vec2 irUv = IR_UV;
  vec3 irV = normalize( vViewPosition ), irQ0 = dFdx( - vViewPosition ), irQ1 = dFdy( - vViewPosition );
  vec2 irS0 = dFdx( irUv ), irS1 = dFdy( irUv );
  vec3 irN = normalize( cross( irQ0, irQ1 ) ); if ( dot( irN, irV ) < 0. ) irN = - irN;
  vec3 irP2 = cross( irQ1, irN ), irP1 = cross( irN, irQ0 );
  float irDet = dot( irN, cross( irQ0, irQ1 ) ); irDet = abs( irDet ) < 1e-12 ? 1e-12 : irDet;
  vec3 irGU = ( irP2 * irS0.x + irP1 * irS1.x ) / irDet, irGV = ( irP2 * irS0.y + irP1 * irS1.y ) / irDet;
  float irVn = max( dot( irV, irN ), .12 ), irW = 1. / max( length( irGU ), 1e-6 );   // irW: the board's width, view units
  vec3 irDisp = ( - irV + irVn * irN ) / irVn * irW;
  vec2 irD = vec2( dot( irGU, irDisp ), dot( irGV, irDisp ) );
  // the water under the ice: its surface just under the slab, rippling (the ripples bend the view down into it)
  float irTt = irT * .55;
  vec2 irWu = irUv + irD * ${(SLAB * .55 / S).toFixed(4)};
  vec2 irRp = vec2( sin( irWu.y * 23. + irTt * 1.7 ) + sin( ( irWu.x + irWu.y ) * 17. - irTt * 1.3 ), cos( irWu.x * 21. - irTt * 1.5 ) + sin( ( irWu.x - irWu.y ) * 15. + irTt * 1.1 ) ) * .0045;
  float irCa = irCaus( ( irWu + irRp ) * 9. + 4.7, irTt * .9 ), irCb = irCaus( ( irWu - irRp * 1.3 ) * 5.3 + 1.3, irTt * .6 + 2. );
  vec3 irWater = mix( ${v3(W.deep)} * 2.2, ${v3(W.deep)}, 1. - irVn );
#ifdef IR_DEEP
  vec4 irDc = IR_LIN( texture2D( irDeep, irUv + irD * ${(SLAB * .8 / S).toFixed(4)} + irRp * 1.6 ) );
  irWater = mix( irWater, irDc.rgb * mix( .45, .9, irVn ), .6 );
#endif
  irWater += ${v3(W.hi)} * ( irCa * .55 + irCb * .3 ) * ${W.k.toFixed(2)} * mix( .5, 1., irVn );
  float irMid = texture2D( roughnessMap, irUv + irD * ${(SLAB * .35 / S).toFixed(4)} ).b;
  vec3 irC = mix( irWater, vec3( .72, .85, .91 ), irMid * .8 );
  vec4 texelColor = IR_LIN( texture2D( map, irUv ) );
#ifdef IR_DEEP
  diffuseColor.rgb *= mix( irC, texelColor.rgb, texelColor.a );
#ifdef IR_AUR
  // (the crater) the aurora in the black ice: curtains far above, so their reflection lies deep under the surface and slides
  // the most as the view turns (irD, the slab's parallax, many times over); folds that sway slowly, fine rays along each fold,
  // green below and violet at the top, breathing in and out. Weaker where frost or powder covers the ice.
  vec2 irAq = irUv * vec2( 1.15, .9 ) - irD * .7;
  float irAt = irT * .07;
  float irAu = irAq.x + .22 * sin( irAq.y * 2.7 + irAt * 2.1 ) + .09 * sin( irAq.y * 6.3 - irAt * 3.3 ) + .04 * sin( irAq.y * 13. + irAt * 5. );
  float irAf = fract( irAu * 1.1 + .2 ), irAc = exp( - pow( ( irAf - .5 ) * 7., 2. ) );
  float irAr = .55 + .45 * sin( irAu * 160. + sin( irAq.y * 9. + irAt * 4. ) * 2.5 ), irAv = fract( irAq.y * .8 + .15 * sin( irAu * 4. + irAt ) );
  float irAb = ( .55 + .45 * sin( irAt * 1.7 + irAu * 3. ) ) * smoothstep( 0., .25, irAv ) * smoothstep( 1., .55, irAv );
  vec3 irAg = mix( vec3( .08, .95, .45 ), vec3( .55, .22, .95 ), smoothstep( .45, .95, irAv ) );
  irAurC = irAg * irAc * irAr * irAb * ( 1. - texelColor.a * .85 ) * ( .11 + .5 * pow( 1. - irVn, 2. ) );   // (a reflection: faint looking straight down, strong at a low angle — Fresnel)
#endif
#else
  // (the glacier's picture is the ice itself, opaque: the water shows through it, strongest where the ice is darkest / clearest)
  float irL = dot( texelColor.rgb, vec3( .3, .55, .15 ) );
  diffuseColor.rgb *= mix( texelColor.rgb, texelColor.rgb * .35 + irC * 1.2, ${W.see.toFixed(2)} * ( .55 + .45 * smoothstep( .95, .45, irL ) ) );
#endif
#endif
`);
    };
    m.customProgramCacheKey = () => 'irclear2' + look;
    return m;
  }
  // the water's colour: deep, lighter over the ice under the surface (round the slab, at the foot of the banks), a line of foam
  // where it laps the ice. (Its swell and the drifting crumbs of ice are other maps, moved by userData.tick: see lookMats.)
  function waterTex(look) {
    return X.canvasTex('irWater' + look + SZ(1024), SZ(1024), SZ(1024), (g, W) => {
      const L = LK[look], W2 = (S + 2 * MW + .1) / 2, px = v => (v + W2) / (2 * W2) * W;
      const gr = g.createRadialGradient(W * .45, W * .4, W * .05, W / 2, W / 2, W * .75);
      gr.addColorStop(0, L.water[0]); gr.addColorStop(1, L.water[1]); g.fillStyle = gr; g.fillRect(0, 0, W, W);
      const nz = X.makeNoise(look.length * 37 + 5), img = g.getImageData(0, 0, W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = (nz(x / W * 6, y / W * 6, 3) - .5) * 22, i = (y * W + x) * 4; d[i] += v; d[i + 1] += v; d[i + 2] += v * 1.2; }
      g.putImageData(img, 0, 0);
      const loop = (pts, w, col, a) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(px(x), px(z)) : g.moveTo(px(x), px(z))); g.closePath(); g.stroke(); g.globalAlpha = 1; };
      const sq = [[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2]], bank = shore(look), u = W / (2 * W2);
      // the ice going on under the water: a turquoise glow fading out from the slab and from the banks
      for (let k = 10; k >= 1; k--) { loop(sq, u * .09 * k, L.shelf, .05); loop(bank, u * .07 * k, L.shelf, .045); }
      // foam and slush where the water laps the ice
      const fz = X.makeNoise(look.length * 11 + 2);
      [[sq, 1], [bank, 1.3]].forEach(([pts, k]) => {
        loop(pts, u * .08 * k, 'rgba(225,244,255,1)', .14); loop(pts, u * .04 * k, 'rgba(235,248,255,1)', .22); loop(pts, u * .012 * k, 'rgba(255,255,255,1)', .45);
        let sd = 7 + look.length; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < pts.length; i++) {   // clots of foam and slush along the line, some drifting off it
          const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], L2 = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / (L2 || 1), nz2 = (x1 - x0) / (L2 || 1);
          for (let j = 0, n = Math.ceil(L2 * 16); j < n; j++) {
            const t = (j + rnd()) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, o = (rnd() - .5) * .12 * k * (fz(x * 2, z * 2, 2) + .3), r = .008 + .03 * rnd() ** 2;
            g.globalAlpha = (.12 + .4 * rnd()) * (1 - Math.abs(o) * 4); g.fillStyle = '#f2faff';
            g.beginPath(); g.ellipse(px(x + nx * o), px(z + nz2 * o), u * r * (1 + rnd()), u * r, Math.atan2(z1 - z0, x1 - x0), 0, 7); g.fill();
          }
        }
        g.globalAlpha = 1;
      });
    });
  }
  // light on the moving water: soft glints along the wave crests and a few crumbs of ice, drifting with the current (an
  // emissive map, so it plays over the water's own colour; tiles seamlessly)
  function fleckTex(look) {
    const t = X.canvasTex('irGlint' + look + SZ(512), SZ(512), SZ(512), (g, W) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
      let s = look.length * 977 + 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const wrap = f => { for (const dx of [0, W, -W]) for (const dy of [0, W, -W]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
      g.lineCap = 'round';
      for (let k = 0; k < 140; k++) {   // crest glints: short arcs, mostly across the swell
        const x = rnd() * W, y = rnd() * W, len = W * (.03 + .07 * rnd()), a = -.5 + (rnd() - .5) * .5, bow = (rnd() - .3) * len * .25, al = .05 + .16 * rnd() ** 2;
        wrap(() => { g.strokeStyle = `rgba(150,215,240,${al})`; g.lineWidth = W * (.003 + .005 * rnd()); g.beginPath(); g.moveTo(x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2); g.quadraticCurveTo(x - Math.sin(a) * bow, y + Math.cos(a) * bow, x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2); g.stroke(); });
      }
      g.fillStyle = 'rgba(205,232,250,.5)';
      for (let k = 0; k < 90; k++) { const x = rnd() * W, y = rnd() * W, a = -.6 + rnd() * .3, rx = W * (.003 + rnd() * .005), ry = W * .002;
        wrap(() => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.restore(); }); }
    });
    t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(1.6, 1.6); return t;
  }
  // the swell: a tiling normal map (integer wave numbers, so it repeats seamlessly); two copies cross each other, moving
  function waveTex(k) {
    const src = X.canvasTex('irWave', 256, 256, (g, W) => {
      const img = g.createImageData(W, W), d = img.data, WV = [[1, 2, .9, .3], [3, -1, .5, 1.7], [-2, 3, .45, 4.1], [5, 2, .22, 2.2], [-4, -5, .16, .9], [7, -3, .12, 5.3], [2, 9, .08, 3.3]];
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        let hx = 0, hy = 0; for (const [a, b, amp, ph] of WV) { const c = Math.cos(2 * Math.PI * (a * x + b * y) / W + ph) * amp * 2 * Math.PI / W; hx += c * a; hy += c * b; }
        const sx = -hx * 26, sy = -hy * 26, l = Math.hypot(sx, sy, 1), i = (y * W + x) * 4;
        d[i] = (sx / l * .5 + .5) * 255; d[i + 1] = (sy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    const key = 'wv' + k; if (texs[key]) return texs[key];
    const t = src.clone(); t.encoding = T().LinearEncoding; t.wrapS = t.wrapT = T().RepeatWrapping; t.needsUpdate = true;
    if (k) { t.repeat.set(4.2, 4.2); t.rotation = .7; } else t.repeat.set(2.2, 2.2);
    return (texs[key] = t);
  }

  /* ---------- the glacier round the standard board ('rink') ---------- */
  // a point on a rounded square (half-size h, corner radius r) at the fraction s of the way round, and its outward normal
  function rrAt(h, r, s) {
    const e = 2 * (h - r), q = Math.PI * r / 2, P = 4 * (e + q); let d = ((s % 1) + 1) % 1 * P;
    const C = [[h - r, -(h - r)], [h - r, h - r], [-(h - r), h - r], [-(h - r), -(h - r)]];
    for (let k = 0; k < 4; k++) {
      const a0 = -Math.PI / 2 + k * Math.PI / 2, [cx, cz] = C[k];
      if (d <= e) { const ux = Math.cos(a0 + Math.PI / 2), uz = Math.sin(a0 + Math.PI / 2), x0 = cx + Math.cos(a0) * r - ux * e, z0 = cz + Math.sin(a0) * r - uz * e; return [x0 + ux * d, z0 + uz * d, Math.cos(a0), Math.sin(a0)]; }
      d -= e;
      if (d <= q) { const a = a0 + d / r; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }
      d -= q;
    }
    return [h - r, -h, 0, -1];
  }
  // smooth periodic wobbles round the loop (whole numbers of waves, so the loop closes)
  const wob = (s, seed) => { let v = 0, a = 1, n = 0; for (let k = 2; k < 14; k += 1 + (k % 3)) { const p = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; v += a * Math.sin(2 * Math.PI * k * s + (p - Math.floor(p)) * 6.283); n += a; a *= .66; } return v / n; };
  const GM = 96, GI = MW + S / 2, GO = GI + RIM + .1;   // samples round the glacier; its waterline's base and its outer edge (half-sizes)
  function glacierRing() {   // per sample: the waterline (x, z), its outward normal, the cliff's height
    const out = [];
    for (let i = 0; i < GM; i++) {
      const s = i / GM, [x, z, nx, nz] = rrAt(GI, .9, s), jut = .05 + .3 * (.5 + .5 * wob(s, 3.1)), top = .74 + .1 * wob(s, 7.7) + .035 * wob(s * 3, 2.3);
      const [ox0, oz0, onx, onz] = rrAt(GO, .75, s), ow = .05 * wob(s, 4.4), ox = ox0 + onx * ow, oz = oz0 + onz * ow;
      out.push({ s, x: x - nx * jut, z: z - nz * jut, nx, nz, top, ox, oz, ledge: wob(s * 1, 11.3), tw: wob(s, 5.9) });
    }
    return out;
  }
  // the water's edge round the slab's basin (for the foam on the water)
  function shore(look) {
    if (look === 'rink') return glacierRing().map(p => [p.x, p.z]);
    if (look === 'lake') return lakeRing().map(p => [p.x, p.z]);
    if (look === 'glacier') return fjordRing().map(p => [p.x, p.z]);
    if (look === 'cave') return caveRing().map(p => [p.x, p.z]);
    if (look === 'crater') return craterRing().map(p => [p.x, p.z]);
    const pts = []; for (let i = 0; i < 64; i++) { const [x, z] = rrAt(MW + S / 2, .12, i / 64); pts.push([x, z]); } return pts;
  }
  // the glacier: cliffs of faceted ice from under the water up to a lip of snow; the snow on top; the cut outer face
  // (cliff + snow: two meshes, about 1,350 triangles together — the white basin it replaces was 2,300)
  function glacierGeo() {
    return geo('irGlacier', () => {
      const TT = T(), ring = glacierRing(), cP = [], cU = [], cI = [], sP = [], sU = [], sI = [], sC = [];
      const Y0 = WY - .3;
      for (let i = 0; i <= GM; i++) {
        const p = ring[i % GM], s = i / GM, n = [p.nx, p.nz], at = (o, y) => [p.x + n[0] * o, y, p.z + n[1] * o];
        const top = p.top, oTop = top - .06;
        // cliff (inner face): under water → waterline → a ledge → the lip; outer face: under the snow's edge → the table
        const cl = [at(-.06, Y0), at(0, WY - .02), at(.035 + .05 * p.ledge, WY + (top - WY) * (.45 + .1 * p.tw)), at(.06, top)];
        const ou = [[p.ox, oTop - .05, p.oz], [p.ox + p.nx * .02, 0, p.oz + p.nz * .02]];
        [...cl, ...ou].forEach((v, k) => { cP.push(...v); cU.push(s * 22, k < 4 ? (v[1] - Y0) / (top - Y0) : v[1] / (oTop - .05) * .92); });
        // snow: the lip → a soft crest → across the top → the rounded outer edge
        const mid = [(p.x + n[0] * .06 + p.ox) / 2, top + .045 + .06 * p.tw, (p.z + n[1] * .06 + p.oz) / 2];
        // (the top is crumpled: its inner points jolted up and down, so the flat-shaded facets catch the light like pack ice
        // pressed into ridges; the hollows bluer, the crests white)
        const jt = k => { const h = Math.sin((i % GM) * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h)) - .5; };
        const sn = [at(.06, top), at(.17 + .04 * jt(7), top + .05 + .06 * jt(1)), [mid[0], mid[1] + .07 * jt(2), mid[2]], [p.ox - p.nx * .05, oTop + .04 * jt(3), p.oz - p.nz * .05], [p.ox, oTop - .05, p.oz]];
        sn.forEach((v, k) => { sP.push(...v); sU.push(s * 5, [0, .12, .55, .9, 1][k]); const f = Math.max(0, Math.min(1, (v[1] - (top - .06)) / .16)) * (k ? 1 : .4); sC.push(.62 + .36 * f, .82 + .17 * f, .93 + .07 * f); });
      }
      const strip = (I, per, from, to) => { for (let i = 0; i < GM; i++) for (let k = from; k < to; k++) { const a = i * per + k, b = a + per; I.push(a, b, a + 1, a + 1, b, b + 1); } };
      strip(cI, 6, 0, 3); strip(cI, 6, 4, 5); strip(sI, 5, 0, 4);
      const mk = (P, U, I, Cl) => { const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new TT.Float32BufferAttribute(U, 2)); if (Cl) q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
      return { cliff: mk(cP, cU, cI), snow: mk(sP, sU, sI, sC) };
    });
  }
  // the cliffs' ice: deep blue at the waterline, paler up to compacted white firn under the snow, bent layers, meltwater runnels
  function cliffTex() {
    const t = X.canvasTex('irCliff' + SZ(512), SZ(512), SZ(512), (g, W) => {
      const img = g.createImageData(W, W), d = img.data, nz = X.makeNoise(83);
      const A = [13, 91, 134], B = [58, 160, 207], Cc = [205, 239, 250];
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = 1 - y / W;
        const bend = Math.sin(2 * Math.PI * (2 * u)) * .025 + Math.sin(2 * Math.PI * (5 * u) + 1.3) * .012;
        const lay = Math.sin((v + bend) * 70) * .5 + Math.sin((v + bend * 1.6) * 190) * .25;
        const tt = Math.min(1, Math.max(0, v * 1.05 + lay * .035 + (nz(u * 8, v * 8, 3) - .5) * .12));
        const c = tt < .55 ? A.map((a, i) => a + (B[i] - a) * tt / .55) : B.map((b, i) => b + (Cc[i] - b) * (tt - .55) / .45);
        const run = Math.pow(Math.abs(Math.sin(2 * Math.PI * 9 * u + Math.sin(2 * Math.PI * 3 * u) * 2 + v * 1.5)), 40) * .35 * (1 - v);
        const line = Math.max(0, lay - .55) * .5, firn = v > .9 ? (v - .9) * 6 : 0, i = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, c[k] * (1 - line * .35) + (255 - c[k]) * (run + firn * .8));
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    t.wrapS = T().RepeatWrapping; return t;
  }
  // the glacier's top, laid along the band (u round the loop, v from the cliff's lip out): snow shaded blue in its hollows,
  // wind-scoured blue ice along the lip and in
  // patches, faint wind ripples (sastrugi) along it
  function gTopTex() {
    const t = X.canvasTex('irGTop' + SZ(1024), SZ(1024), SZ(256), (g, W, H) => {
      H = H || g.canvas.height;
      const img = g.createImageData(W, H), d = img.data, nz = X.makeNoise(97);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H, n = nz(u * 24, v * 6, 4), rip = Math.sin(2 * Math.PI * 20 * u + Math.sin(v * 9) * 2 + n * 3) * .5 + .5;
        const lip = Math.max(0, 1 - v / .14) ** 1.5 * (.6 + .4 * n), sh = .07 + (n - .5) * .22 + rip * .04;
        const r = 244 - sh * 120 - lip * 120, gg = 249 - sh * 70 - lip * 50, b = 255 - sh * 20 - lip * 10, i = (y * W + x) * 4;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      let sd = 41; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      // patches of bare blue ice where the wind scoured the snow away (soft-edged, kept off the tile's ends)
      for (let k = 0; k < 7; k++) {
        const cx = W * (.08 + .84 * rnd()), cy = H * (.15 + .5 * rnd()), rx = W * (.02 + .035 * rnd()), ry = H * (.08 + .14 * rnd());
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 1); gr.addColorStop(0, 'rgba(120,190,226,.55)'); gr.addColorStop(.6, 'rgba(160,212,238,.35)'); gr.addColorStop(1, 'rgba(200,232,248,0)');
        g.save(); g.translate(cx, cy); g.scale(rx, ry); g.translate(-cx, -cy); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 1, 0, 7); g.fill(); g.restore();
      }
    });
    t.wrapS = T().RepeatWrapping; return t;
  }
  // seracs: chunks of ice standing on the glacier in the corners, where the ice is pressed together (a squashed
  // icosahedron each, its corners pushed about: 20 triangles, faceted)
  function seracs(g, BM) {
    const TT = T(), ring = glacierRing(), bx = geo('irSerac', () => { const q = new TT.IcosahedronGeometry(.5, 0), P = q.attributes.position; let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const off = new Map(); for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); if (!off.has(k)) off.set(k, .8 + rnd() * .4); const f = off.get(k); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } q.computeVertexNormals(); return q; });
    [[.115, .55, 1], [.14, .35, .55], [.1, .78, .5], [.375, .5, .85], [.4, .75, .45], [.62, .55, .95], [.645, .32, .5], [.87, .5, .8], [.895, .72, .55], [.855, .3, .4]].forEach(([f, a, k], j) => {
      const p = ring[Math.round(f * GM) % GM], w = .3 + .32 * k, h = .2 + .32 * k;
      const x = p.x + (p.ox - p.x) * a, z = p.z + (p.oz - p.z) * a;
      const m = new TT.Mesh(bx, BM.serac); m.scale.set(w, h, w * (.75 + .25 * ((j * 37) % 10) / 10));
      m.position.set(x, p.top + h * .28, z); m.rotation.set((j % 3 - 1) * .15, j * 1.3, (j % 2 ? 1 : -1) * .1);
      m.castShadow = m.receiveShadow = true; g.add(m);
    });
  }
  // a few floes calved off the cliffs, floating at their feet (they bob on the swell: userData.tick)
  function floeGeo(k) {
    return geo('irFloe' + k, () => {
      const TT = T(), sh = new TT.Shape(), n = 7 + (k % 3); let sd = k * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = .21 * (.65 + rnd() * .5); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r * .8); }
      const q = new TT.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .015, bevelSize: .03, bevelSegments: 1, curveSegments: 1 });
      q.rotateX(-Math.PI / 2); q.translate(0, -.035, 0);
      return q;
    });
  }

  /* ---------- the night lake's shore (2026-12-09 ユーザー「周囲の白も雪の水辺みたいなモチーフにして、美しいデザインに」) ----------
     a natural shore instead of a white ring: a thin shelf of grey-blue shore ice at the waterline, then soft banks of snow
     rising in drifts and dipping in hollows, rounded off down to the table; on it dark rocks with caps of snow, clumps of
     dry reeds and cattails at the water, small pines heavy with snow on the far side, and a lantern glowing warm.
     Everything is merged by kind (snow · rocks · reeds · pines · lantern): a handful of draw calls. */
  function lakeRing() {
    const out = [];
    for (let i = 0; i < GM; i++) {
      const s = i / GM, [x, z, nx, nz] = rrAt(GI, .9, s), jut = .03 + .16 * (.5 + .5 * wob(s, 2.7));
      const top = WY + .2 + .13 * (.5 + .5 * wob(s, 6.1)) + .05 * wob(s * 2, 9.4);
      const [ox0, oz0, onx, onz] = rrAt(GO + .1, .9, s), ow = .16 + .16 * wob(s, 8.2) + .06 * wob(s * 2, 3.3), ox = ox0 + onx * ow, oz = oz0 + onz * ow;   // (the outer edge wanders: drifts, not a ring)
      out.push({ s, x: x - nx * jut, z: z - nz * jut, nx, nz, top, ox, oz, w: wob(s, 13.3), d: wob(s * 3, 4.9) });
    }
    return out;
  }
  // a few geometries in one (positions, normals, colours; each given as [geometry, matrix, colour fn (x, y, z, ny) → [r, g, b]])
  function bake(parts) {
    const TT = T(), P = [], Nn = [], Cl = [], v = new TT.Vector3(), n = new TT.Vector3(), nm = new TT.Matrix3();
    for (const [g0, m, col] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0; nm.getNormalMatrix(m);
      const pa = g.attributes.position, na = g.attributes.normal;
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(m); n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
        P.push(v.x, v.y, v.z); Nn.push(n.x, n.y, n.z); Cl.push(...col(v.x, v.y, v.z, n.y));
      }
    }
    const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new TT.Float32BufferAttribute(Nn, 3)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3));
    return q;
  }
  const mix3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * Math.max(0, Math.min(1, t)));
  const hx = c => { const q = lin(c); return [q.r, q.g, q.b]; };
  function lakeShoreGeo() {
    return geo('irLakeShore', () => {
      const TT = T(), ring = lakeRing(), P = [], U = [], Cl = [], I = [];
      const ICE = hx('#6f8ea3'), ICE2 = hx('#a9c0cf'), SNOW = hx('#f3f8fc'), HOL = hx('#b7cde0'), EDGE = hx('#dfe9f2');
      const PER = 9;
      for (let i = 0; i <= GM; i++) {
        const p = ring[i % GM], s = i / GM, at = (o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
        const bw = Math.hypot(p.ox - p.x, p.oz - p.z), top = p.top, d = .5 + .5 * p.d;
        const jt = k => { const h = Math.sin((i % GM) * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h)) - .5; };   // (wind-packed lumps)
        const V = [
          [at(-.08, WY - .12), ICE], [at(0, WY + .006), ICE], [at(.05, WY + .022), ICE2],   // under water → the shore ice's shelf
          [at(.085, WY + .05), mix3(EDGE, ICE2, .4)], [at(.13, WY + .1 + .04 * d), EDGE],            // its broken edge, the first snow
          [at(bw * (.3 + .06 * p.w), top - .04 * d), mix3(SNOW, HOL, .35 * d)],                    // the drift's face (bluer in hollows)
          [at(bw * (.55 + .08 * p.w), top + .02 + .035 * jt(1)), mix3(SNOW, HOL, Math.max(0, -jt(1)) * .7)], [[p.ox - p.nx * .1, top - .08 + .03 * jt(2), p.oz - p.nz * .1], mix3(SNOW, HOL, .25 + .3 * Math.max(0, -jt(2)))],
          [[p.ox, .0, p.oz], HOL],
        ];
        V.forEach(([v, c], k) => { P.push(...v); U.push(s * 7, k / (PER - 1)); Cl.push(...c); });
      }
      for (let i = 0; i < GM; i++) for (let k = 0; k < PER - 1; k++) { const a = i * PER + k, b = a + PER; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new TT.Float32BufferAttribute(U, 2)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setIndex(I); q.computeVertexNormals();
      return q;
    });
  }
  // a point on the shore: f round the loop, a 0 (waterline) … 1 (outer edge), and the snow's height there
  function shoreAt(ring, f, a) {
    const p = ring[Math.round(f * GM) % GM], x = p.x + (p.ox - p.x) * a, z = p.z + (p.oz - p.z) * a;
    const y = a < .12 ? WY + .03 : a < .3 ? WY + .1 + (p.top - WY - .1) * (a - .12) / .18 : p.top - .02;
    return { p, x, z, y };
  }
  function lakeProps() {
    return geo('irLakeProps', () => {
      const TT = T(), ring = lakeRing(), Mx = new TT.Matrix4(), q = new TT.Quaternion(), e = new TT.Euler();
      let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const mtx = (x, y, z, sx, sy, sz, rx, ry, rz) => new TT.Matrix4().compose(new TT.Vector3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new TT.Vector3(sx, sy, sz));
      // rocks: faceted, dark wet granite below, a cap of snow on whatever faces up
      const rockG = (() => { const g = new TT.DodecahedronGeometry(.5, 0), P = g.attributes.position, off = new Map(); for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); if (!off.has(k)) off.set(k, .78 + rnd() * .4); const f = off.get(k); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } g.computeVertexNormals(); return g; })();
      const RK = hx('#2c3238'), RK2 = hx('#48525c'), SN = hx('#eef5fa');
      const rocks = [];
      [[.03, .12, .9], [.085, .3, .55], [.2, .1, .7], [.27, .55, .5], [.36, .14, .8], [.44, .2, .45], [.55, .1, .65], [.62, .4, .5], [.71, .12, .85], [.8, .25, .55], [.92, .13, .7], [.97, .5, .45]].forEach(([f, a, k], j) => {
        const P = shoreAt(ring, f, a), w = .2 + .3 * k, h = .12 + .2 * k;
        rocks.push([rockG, mtx(P.x, P.y - h * .15, P.z, w, h, w * (.7 + .3 * rnd()), (rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .3), (x, y, z, ny) => ny > .7 && y > P.y + h * .05 ? mix3(RK2, SN, (ny - .7) / .12) : mix3(RK, RK2, (y - P.y + h * .4) / (h * .8))]);
      });
      // reeds and cattails: thin stalks leaning out of the water at the shore, in clumps; dry straw colour, brown heads
      const stalk = new TT.CylinderGeometry(.004, .007, 1, 3, 1, true), head = new TT.CylinderGeometry(.013, .013, 1, 5, 1), leaf = new TT.ConeGeometry(.012, 1, 3, 1, true);
      const ST = hx('#a8925f'), ST2 = hx('#6f5c36'), HD = hx('#4a2f1c');
      const reeds = [];
      [.05, .16, .24, .41, .5, .58, .74, .83, .9].forEach((f, j) => {
        const P0 = shoreAt(ring, f, .04);
        for (let k = 0; k < 14; k++) {
          const ox = (rnd() - .5) * .3, oz = (rnd() - .5) * .3, h = .3 + rnd() * .4, lx = (rnd() - .5) * .35, lz = (rnd() - .5) * .35;
          const x = P0.x + ox, z = P0.z + oz, y0 = WY - .01, m = mtx(x, y0 + h / 2, z, 1, h, 1, lx, 0, lz);
          reeds.push([rnd() < .6 ? stalk : leaf, m, (X_, y) => mix3(ST2, ST, (y - y0) / h)]);
          if (k % 3 === 0) { const hy = h * .82, tip = new TT.Vector3(0, hy - h / 2, 0).applyMatrix4(m.clone().multiply(new TT.Matrix4().makeScale(1, 1 / h, 1))); reeds.push([head, mtx(tip.x, tip.y, tip.z, 1, .07, 1, lx, 0, lz), () => HD]); }
        }
      });
      // pines heavy with snow (three tiers each, the white on the tiers' tops), on the far side and the corners
      const tier = new TT.ConeGeometry(1, 1, 9, 4), trunk = new TT.CylinderGeometry(.018, .025, 1, 5);
      const PG = hx('#17382c'), PG2 = hx('#25503f'), TR = hx('#3b2a1e');
      const pines = [];
      [[.3, .62, 1], [.335, .55, .7], [.42, .66, .85], [.5, .6, 1.15], [.56, .68, .75], [.66, .6, .9], [.7, .52, .65], [.13, .62, .8], [.87, .6, .85]].forEach(([f, a, k]) => {
        k *= 2.1; const P = shoreAt(ring, f, a), y0 = P.y - .02;
        pines.push([trunk, mtx(P.x, y0 + .05 * k, P.z, k, .1 * k, k), () => TR]);
        for (let t = 0; t < 3; t++) {
          const r = (.16 - t * .04) * k, h = (.2 - t * .03) * k, cy = y0 + (.09 + t * .1) * k + h / 2;
          pines.push([tier, mtx(P.x, cy, P.z, r, h, r, 0, rnd() * 3, 0), (x, y, z, ny) => { const up = (y - (cy - h / 2)) / h; return ny < -.5 ? PG : up > .7 - .08 * t ? mix3(hx('#dfeaf3'), SN, (up - .6) * 2.5) : up > .45 ? mix3(PG2, hx('#cfdfec'), (up - .45) * 2.2) : mix3(PG, PG2, up * 2); }]);
        }
      });
      // a lantern on a post near the far-left corner: a dark iron frame, the warm glass glowing (emissive), a cap of snow
      const box = new TT.BoxGeometry(1, 1, 1), L = shoreAt(ring, .37, .3), IR = hx('#1c1f22');
      const lantern = [[box, mtx(L.x, L.y + .12, L.z, .03, .24, .03), () => IR], [box, mtx(L.x, L.y + .28, L.z, .085, .012, .085), () => IR], [box, mtx(L.x, L.y + .37, L.z, .095, .015, .095), () => SN], [new TT.ConeGeometry(.07, .06, 4), mtx(L.x, L.y + .355, L.z, 1, 1, 1, 0, Math.PI / 4, 0), () => IR]];
      const glass = [[box, mtx(L.x, L.y + .32, L.z, .07, .075, .07), () => hx('#ffcf7a')]];
      return { rocks: bake(rocks), reeds: bake(reeds), pines: bake(pines), lantern: bake(lantern), glass: bake(glass), lamp: [L.x, L.y + .32, L.z] };
    });
  }

  /* ---------- the ice cave (2026-12-09 ユーザー「カーリングの盤を追加で2種」) ----------
     the board lies on the dark water of a blue ice cave: round it walls of glacier ice that the daylight comes through (deep
     blue at the water, glowing pale blue in the body, an overhanging lip), icicles hanging from the lip in fringes, ice spikes
     standing in the shallows, clusters of crystals glowing at the foot of the walls. Vertex colours, faceted. */
  function caveRing() {
    const out = [];
    for (let i = 0; i < GM; i++) {
      const s = i / GM, [x, z, nx, nz] = rrAt(GI, .9, s), jut = .02 + .14 * (.5 + .5 * wob(s, 3.9));
      const far = Math.max(0, Math.min(1, (-z - GI * .2) / (GI * .8))) * Math.max(0, 1 - Math.abs(x) / (GI * 1.25));   // (the far side: the cave's mouth rises there)
      const top = WY + .7 + .3 * (.5 + .5 * wob(s, 2.1)) + .14 * wob(s * 3, 6.6) + .75 * far;
      const [ox0, oz0, onx, onz] = rrAt(GO + .14, .9, s), ow = .14 + .12 * wob(s, 5.2), ox = ox0 + onx * ow, oz = oz0 + onz * ow;
      out.push({ s, x: x - nx * jut, z: z - nz * jut, nx, nz, top, ox, oz, w: wob(s, 9.1), o: .14 + .12 * (.5 + .5 * wob(s * 2, 1.3)) + .3 * far, far });
    }
    return out;
  }
  // the cave's lamps round the ring (s 0..1): [its colour, how much it washes the ice there]
  const CAVE_L = [[.06, '#6fe2ff'], [.27, '#ff8fd0'], [.47, '#a98cff'], [.66, '#7deccb'], [.86, '#ff9fe0']];
  function caveLamp(s) {
    let best = null, w = 0;
    for (const [c, h] of CAVE_L) { const d = Math.min(Math.abs(s - c), 1 - Math.abs(s - c)), k = Math.exp(-(d * d) / (2 * .085 * .085)); if (k > w) { w = k; best = h; } }
    return [hx(best), w];
  }
  function caveGeo() {
    return geo('irCave', () => {
      const TT = T(), ring = caveRing(), P = [], I = [], Cl = [];
      // (2026-12-09 ユーザー「氷のどうくつ：まず無駄に重い・周辺部を水晶と氷のようにキラキラ・カラーは2枚目の感じ」 — an ice cave lit
      // in pastel: the walls pale icy white-blue, deep aqua only at the water, each stretch washed by its lamp's colour — cyan,
      // pink, violet, mint — strongest in the body of the ice)
      const D = hx('#2a7fb8'), B = hx('#6cc3ea'), G = hx('#b4e4f8'), Pl = hx('#eefaff'), Tp = hx('#5fb3e2'), Tp2 = hx('#bfe6fa'), SN = hx('#ffffff');
      const lamp = s => caveLamp(s);
      const PER = 10;
      for (let i = 0; i <= GM; i++) {
        const p = ring[i % GM], at = (o, y) => [p.x + p.nx * o, y, p.z + p.nz * o], bw = Math.hypot(p.ox - p.x, p.oz - p.z), top = p.top;
        const jt = k => { const h = Math.sin((i % GM) * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h)) - .5; };
        const sc = .5 + .5 * Math.sin(i * 1.7 + p.w * 3);   // (scallops: the face is dished, lighter and darker by turns)
        const V = [
          [at(-.08, WY - .15), D], [at(0, WY), mix3(D, B, .35)],
          [at(.07 + .03 * jt(1), WY + (top - WY) * .35), mix3(mix3(B, G, .35 + .4 * sc), lamp(p.s)[0], lamp(p.s)[1] * .95)],
          [at(.12 + .04 * jt(2), WY + (top - WY) * .7), mix3(mix3(G, Pl, .25 + .45 * sc), lamp(p.s)[0], lamp(p.s)[1] * .85)],
          [at(.06 - p.o, top - .05), mix3(mix3(G, Pl, .6), lamp(p.s)[0], lamp(p.s)[1] * .35)],   // the overhang (leaning in over the water)
          [at(-.02 - p.o, top + .01), Pl],                                   // its lip: the icicles hang from here
          [at(.14 + .05 * jt(3), top + .07 + .05 * jt(4)), mix3(mix3(Tp2, SN, .25 + .5 * jt(5)), lamp(p.s)[0], lamp(p.s)[1] * .3)],
          // (the outer slope: facets of clear ice, each its own shade — deep blue to pale, the lamps' colours caught in them)
          [at(bw * (.35 + .1 * jt(8)), top - .02 + .1 * jt(9)), mix3(mix3(Tp, Tp2, .5 + .9 * jt(10)), lamp(p.s)[0], lamp(p.s)[1] * .8)],
          [at(bw * (.6 + .1 * p.w + .08 * jt(11)), (top + .03) * (.55 + .2 * jt(6))), mix3(mix3(Tp, Tp2, .3 + .9 * jt(7)), lamp(p.s)[0], lamp(p.s)[1] * .7)],
          [[p.ox, .0, p.oz], mix3(Tp, hx('#2f86c4'), .5 + jt(12))],
        ];
        V.forEach(([v, c]) => { P.push(...v); Cl.push(...c); });
      }
      for (let i = 0; i < GM; i++) for (let k = 0; k < PER - 1; k++) { const a = i * PER + k, b = a + PER; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setIndex(I);
      const f = q.toNonIndexed(); f.computeVertexNormals(); return f;
    });
  }
  // icicles in fringes under the lip (long and short together, a few very long), ice spikes in the shallows, glowing crystals
  function caveProps() {
    return geo('irCaveProps', () => {
      const TT = T(), ring = caveRing(), q = new TT.Quaternion(), e = new TT.Euler();
      let sd = 91; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const mtx = (x, y, z, sx, sy, sz, rx, ry, rz) => new TT.Matrix4().compose(new TT.Vector3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new TT.Vector3(sx, sy, sz));
      const cone = new TT.ConeGeometry(1, 1, 5, 1), tall = new TT.ConeGeometry(1, 1, 5, 1), oct = new TT.OctahedronGeometry(1, 0);
      const W = hx('#ffffff'), Lb = hx('#bfe9fb'), Bb = hx('#7cc8ee');
      const ice = [], tips = [];
      for (let i = 0; i < GM; i++) {
        const p = ring[i], n = 2 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          const f = (i + rnd()) / GM, a = Math.round(f * GM) % GM, pa = ring[a], o = -.02 - pa.o + (rnd() - .3) * .07;
          const L = (.08 + .3 * rnd() ** 1.6) * (rnd() < .1 ? 1.9 : 1) * (1 + 1.2 * pa.far), r = .014 + .022 * rnd() + L * .06, y = pa.top - .01;
          const x = pa.x + pa.nx * o, z = pa.z + pa.nz * o;
          const [lc, lw] = caveLamp(pa.s);
          ice.push([cone, mtx(x, y - L / 2, z, r, L, r, Math.PI, rnd() * 3, (rnd() - .5) * .08), (X_, yy) => mix3(mix3(W, Lb, Math.min(1, (y - yy) / L * 1.2)), lc, lw * .45)]);
          if (rnd() < .45) tips.push([x, y - L * (.55 + .4 * rnd()), z, rnd()]);   // (a sparkle on it)
        }
      }
      // ice spikes standing in the shallows at the foot of the walls (in groups)
      [.04, .13, .29, .37, .46, .61, .7, .79, .88, .95].forEach((f, j) => {
        const p = ring[Math.round(f * GM) % GM];
        for (let k = 0; k < 3 + (j % 3); k++) {
          const o = -.06 - rnd() * .22, sx = (rnd() - .5) * .3, h = .12 + rnd() * .3, r = .03 + rnd() * .04;
          const x = p.x + p.nx * o + p.nz * sx, z = p.z + p.nz * o - p.nx * sx, y0 = WY - .02;
          ice.push([tall, mtx(x, y0 + h / 2, z, r, h, r, (rnd() - .5) * .25, rnd() * 3, (rnd() - .5) * .25), (X_, yy) => mix3(Bb, W, (yy - y0) / h)]);
          tips.push([x, y0 + h * .8, z, rnd()]);
        }
      });
      // (2026-12-09 ユーザー「周辺部を水晶と氷のようにキラキラ」「周囲のクリスタルをもっと綺麗な感じにしたい」) clusters of clear
      // crystals: a tall hexagonal prism (slightly tapered, a six-faced point) at the heart of each cluster and shorter ones fanned
      // out round it, leaning away from the root — the way quartz grows from a druse. Their own material (gemMat): faceted,
      // see-through, tinted by the stretch's lamp at the root and clearing to white at the point, the facets catching light.
      const prism = new TT.CylinderGeometry(.82, 1, 1, 6, 1, true), tipG = new TT.ConeGeometry(.82, 1, 6, 1, true), gems = [], halos = [];
      const cluster = (bx, by, bz, lean, S, n, lc, lw) => {
        const out = new TT.Vector3(lean[0], 0, lean[1]);
        for (let k = 0; k < n; k++) {
          const main = k === 0, h = (main ? .34 + .3 * rnd() : .12 + .24 * rnd() ** 1.2) * S, r = (main ? .062 : .034 + .026 * rnd()) * S * (.8 + h / S * .5), tl = r * (2 + rnd() * .8);
          const az = rnd() * 6.283, spread = main ? .05 + .08 * rnd() : .16 + .3 * rnd();
          const up = new TT.Vector3(Math.cos(az) * Math.sin(spread), Math.cos(spread), Math.sin(az) * Math.sin(spread)).addScaledVector(out, main ? .12 : .2).normalize();
          const qq = new TT.Quaternion().setFromUnitVectors(new TT.Vector3(0, 1, 0), up).multiply(new TT.Quaternion().setFromAxisAngle(new TT.Vector3(0, 1, 0), rnd() * 3));
          const off = main ? 0 : (.3 + .5 * rnd()) * r * 2.4, c0 = new TT.Vector3(bx + Math.cos(az) * off, by - .01, bz + Math.sin(az) * off);
          const mid = c0.clone().addScaledVector(up, h / 2), tp = c0.clone().addScaledVector(up, h + tl / 2), tint = mix3(hx('#f0fbff'), lc, Math.min(.8, .22 + lw * .55)), ph = rnd();
          gems.push([prism, new TT.Matrix4().compose(mid, qq, new TT.Vector3(r, h, r)), tint, 0, h / (h + tl), ph], [tipG, new TT.Matrix4().compose(tp, qq, new TT.Vector3(r * .82, tl, r * .82)), tint, h / (h + tl), 1, ph]);
          const tt = c0.clone().addScaledVector(up, h + tl * .85); tips.push([tt.x, tt.y, tt.z, rnd()]);
        }
      };
      for (let j = 0; j < 34; j++) {   // on the walls' tops
        const f = (j + .6 * rnd()) / 34, p = ring[Math.round(f * GM) % GM], [lc, lw] = caveLamp(f), bw = Math.hypot(p.ox - p.x, p.oz - p.z), o = bw * (.12 + .4 * rnd());
        const bx = p.x + p.nx * o, bz = p.z + p.nz * o; cluster(bx, p.top - .015, bz, [p.nx * .4, p.nz * .4], 1.15 + .6 * rnd() * (1 + .6 * p.far), 6 + Math.floor(rnd() * 4), lc, lw);
        if (j % 2 === 0) halos.push([bx, p.top + .15, bz, lc]);
      }
      [.04, .15, .26, .35, .45, .55, .64, .74, .85, .94].forEach(f => {   // and smaller ones at the waterline, at the walls' feet
        const p = ring[Math.round(f * GM) % GM], [lc, lw] = caveLamp(f), o = .03 + rnd() * .05;
        cluster(p.x + p.nx * o, WY + .03, p.z + p.nz * o, [-p.nx * .5, -p.nz * .5], .45 + .25 * rnd(), 4 + Math.floor(rnd() * 3), lc, lw);
      });
      // sparkles: on the icicles, the spikes, the crystals, and over the walls' faces
      for (let i = 0; i < GM; i += 1) { if (rnd() < .5) continue; const p = ring[i], o = .02 + rnd() * .1, y = WY + .05 + (p.top - WY) * rnd(); tips.push([p.x + p.nx * o, y, p.z + p.nz * o, rnd()]); }
      const sp = new TT.BufferGeometry(); sp.setAttribute('position', new TT.Float32BufferAttribute(tips.flatMap(t => t.slice(0, 3)), 3)); sp.setAttribute('ph', new TT.Float32BufferAttribute(tips.map(t => t[3]), 1));
      return { ice: bake(ice), gems: gemBake(gems), sparks: sp, halos };
    });
  }
  // the crystals' geometry: flat facets (one normal per triangle), the tint, and how far up the crystal each vertex is (0 the
  // root, 1 the point) with the crystal's own phase, for gemMat
  function gemBake(parts) {
    const TT = T(), P = [], Nn = [], Cl = [], Hh = [], a = new TT.Vector3(), b = new TT.Vector3(), c = new TT.Vector3(), n = new TT.Vector3();
    for (const [g0, m, col, h0, h1, ph] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0, pa = g.attributes.position, py = (i) => pa.getY(i) + .5;
      for (let i = 0; i < pa.count; i += 3) {
        a.fromBufferAttribute(pa, i).applyMatrix4(m); b.fromBufferAttribute(pa, i + 1).applyMatrix4(m); c.fromBufferAttribute(pa, i + 2).applyMatrix4(m);
        n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
        [a, b, c].forEach((v, k) => { P.push(v.x, v.y, v.z); Nn.push(n.x, n.y, n.z); Cl.push(...col); Hh.push(h0 + (h1 - h0) * py(i + k), ph); });
      }
    }
    const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new TT.Float32BufferAttribute(Nn, 3));
    q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setAttribute('gh', new TT.Float32BufferAttribute(Hh, 2));
    return q;
  }
  // the crystals' look: clear and faceted. The back faces draw first, darker (the crystal's far side seen through it), then the
  // front: a little of the tint, what lies "behind" bent through the facet (a soft pastel sky of the cave's lamp colours), the
  // same sky reflected at grazing angles (Fresnel), a bright edge, a pale core that clears to white at the point, and a glint
  // that wanders across the facets with time — so the clusters twinkle without any outline or flat fill.
  function gemMat(back) {
    return mat('irGem' + (back ? 'B' : 'F'), () => new (T().ShaderMaterial)({ uniforms: { irT: FLOW_T }, transparent: true, depthWrite: !back, side: back ? T().BackSide : T().FrontSide, vertexColors: true,
      vertexShader: `attribute vec2 gh; varying vec3 vN, vW, vC; varying vec2 vH;
        void main() { vC = color; vH = gh; vN = normalize( mat3( modelMatrix ) * normal ); vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float irT; varying vec3 vN, vW, vC; varying vec2 vH;
        vec3 sky( vec3 d ) { float a = atan( d.z, d.x ), y = d.y;
          vec3 c = mix( vec3( .55, .86, 1. ), vec3( 1., .72, .9 ), .5 + .5 * sin( a * 2. + 1. ) );
          c = mix( c, vec3( .72, .62, 1. ), .5 + .5 * sin( a * 3. - 2. + y * 3. ) * .6 );
          return mix( c * .55, vec3( 1. ), smoothstep( .2, .95, y ) * .65 ); }
        void main() { vec3 N = normalize( vN ), V = normalize( cameraPosition - vW ); ${back ? 'N = -N;' : ''}
          float h = vH.x, fr = pow( 1. - abs( dot( N, V ) ), 2.2 );
          vec3 rf = refract( -V, N, .66 ), rl = reflect( -V, N );
          vec3 ir = .5 + .5 * cos( 6.283 * ( vec3( 0., .33, .67 ) + dot( N, V ) * 1.6 + h * .5 ) );   // (a film of rainbow on the facets)
          vec3 c = vC * ( .28 + .22 * h ) + sky( rf ) * mix( vC, vec3( 1. ), .45 ) * .6 + sky( rl ) * fr + ir * fr * .3;
          c = mix( c, vec3( 1. ), pow( h, 2.5 ) * .5 );
          float t = irT * .35 + vH.y * 6.283;
          vec3 L = normalize( vec3( cos( t ), .9 + .3 * sin( t * .7 ), sin( t ) ) );
          float g = pow( max( dot( rl, L ), 0. ), 60. ) * 1.6 + pow( max( dot( rl, normalize( vec3( -.4, 1., .5 ) ) ), 0. ), 24. ) * .35;
          c += vec3( 1. ) * g;
          ${back ? 'gl_FragColor = vec4( c * .6, .35 ); return;' : ''}
          gl_FragColor = vec4( c, clamp( .3 + fr * .6 + h * .12 + g, 0., 1. ) ); }` }));
  }
  // the sparkles' points: a soft four-pointed glint, each twinkling on its own phase on the water's clock (FLOW_T)
  function sparkMat() {
    return mat('irSparks', () => {
      const TT = T(), tex = X.canvasTex('irGlint4', 64, 64, (g, W) => { const c = W / 2, gr = g.createRadialGradient(c, c, 0, c, c, c * .5); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
        g.globalCompositeOperation = 'lighter'; [[1, .07], [.07, 1]].forEach(([a, b]) => { const l = g.createRadialGradient(c, c, 0, c, c, c); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(c, c); g.scale(a, b); g.fillStyle = l; g.beginPath(); g.arc(0, 0, c, 0, 7); g.fill(); g.restore(); }); });
      return new TT.ShaderMaterial({ uniforms: { irT: FLOW_T, map: { value: tex }, sz: { value: 170 } }, transparent: true, depthWrite: false, blending: TT.AdditiveBlending,
        vertexShader: 'attribute float ph; uniform float irT; uniform float sz; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4( position, 1. ); float w = .5 + .5 * sin( irT * ( 1.3 + ph * 2.1 ) + ph * 40. ); vA = .15 + .85 * pow( w, 4. ); gl_PointSize = sz * ( .3 + .7 * vA ) / - mv.z; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D map; varying float vA; void main() { vec4 c = texture2D( map, gl_PointCoord ); gl_FragColor = vec4( vec3( .92, .98, 1. ) * c.rgb, c.a * vA ); }' });
    });
  }

  /* ---------- the crater lake (2026-12-09) ----------
     the board lies on a frozen lake in a volcano's crater, under the aurora: round the black water a shelf of shore ice, then
     the crater's wall of dark basalt and red-brown scoria rising in ledges, snow lying on its flats and its rim; a few
     fumaroles on the wall, yellow with sulphur round their mouths, breathing steam (userData.tick). */
  function craterRing(n) {
    const out = [], M = n || GM;
    for (let i = 0; i < M; i++) {
      const s = i / M, [x, z, nx, nz] = rrAt(GI, .9, s), jut = .02 + .1 * (.5 + .5 * wob(s, 7.3));
      const top = WY + .58 + .34 * (.5 + .5 * wob(s, 4.7)) + .16 * wob(s * 3, 2.9) + .06 * wob(s * 7, 1.1);
      const [ox0, oz0, onx, onz] = rrAt(GO + .2, .9, s), ow = .16 + .14 * wob(s, 6.4), ox = ox0 + onx * ow, oz = oz0 + onz * ow;
      out.push({ s, x: x - nx * jut, z: z - nz * jut, nx, nz, top, ox, oz, w: wob(s, 12.7), sn: wob(s * 2, 5.5), rd: wob(s * 3, 8.1) });
    }
    return out;
  }
  const FUM = [.18, .46, .74];   // the fumaroles round the loop
  // (2026-12-09 ユーザー「オーロラ：周辺部の作りが荒い」) the crater's wall redone finer: twice the samples round the loop, a profile
  // of 16 points stepping up in strata (a short flat, a steep riser, again), and a picture of the rock laid over it (craterTex:
  // the reference — a crater's wall of red-brown scoria and dark basalt in bands, moss and lichen on the gentler upper slopes,
  // here under snow on the rim) — the vertex colours only shade it (wet and dark at the water, sulphur round the vents)
  const CRT_N = GM * 2;
  function craterGeo() {
    return geo('irCrater2', () => {
      const TT = T(), ring = craterRing(CRT_N), P = [], I = [], Cl = [], U = [];
      const WET = hx('#5d7380'), DRY = hx('#ffffff'), SU = hx('#e8d25a');
      // the profile: [t up the wall 0..1, out from the waterline (share of the wall's width)]; the strata's ledges in it
      const PR = [[0, 0], [.03, .05], [.1, .1], [.14, .16], [.24, .19], [.28, .25], [.4, .29], [.45, .36], [.56, .4], [.62, .47], [.74, .52], [.8, .58], [.9, .62], [.97, .68], [1, .74]];
      const PER = PR.length + 4;
      for (let i = 0; i <= CRT_N; i++) {
        const p = ring[i % CRT_N], bw = Math.hypot(p.ox - p.x, p.oz - p.z), top = p.top, H = top - WY;
        const jt = k => { const h = Math.sin((i % CRT_N) * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h)) - .5; };
        const fd = Math.min(...FUM.map(f => { const d = Math.abs(i / CRT_N - f); return Math.min(d, 1 - d); })), sul = Math.max(0, 1 - fd / .02);
        const u = i / CRT_N * 9;
        const push = (x, y, z, c, v) => { P.push(x, y, z); Cl.push(...c); U.push(u, v); };
        push(p.x - p.nx * .08, WY - .12, p.z - p.nz * .08, WET, 0);
        PR.forEach(([t, o], k) => {
          const oo = o * bw * (.9 + .1 * p.w) + .02 * jt(k) * (k ? 1 : 0), yy = WY + .004 + H * t + .012 * jt(k + 20) * (k ? 1 : 0);
          const c = t < .08 ? mix3(WET, DRY, t / .08) : mix3(DRY, SU, sul * Math.max(0, 1 - Math.abs(t - .7) / .3) * .7);
          push(p.x + p.nx * oo, yy, p.z + p.nz * oo, c, t);
        });
        const ex = (k, f, y, v) => push(p.x + (p.ox - p.x) * f, y, p.z + (p.oz - p.z) * f, DRY, v);
        ex(0, .86, top - .05 + .03 * jt(40), .9); ex(1, .93, top * .55, .62); push(p.ox, 0, p.oz, hx('#9aa3a8'), .4);
      }
      for (let i = 0; i < CRT_N; i++) for (let k = 0; k < PER - 1; k++) { const a = i * PER + k, b = a + PER; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setAttribute('uv', new TT.Float32BufferAttribute(U, 2)); q.setIndex(I);
      q.computeVertexNormals();
      return q;
    });
  }
  // the crater's rock (u round the loop, repeating; v up the wall): bands of red-brown scoria, dark basalt, ochre tuff, each
  // band's edge wandering, grain and spatter over all; moss and lichen in patches on the middle slopes; snow lying on the upper
  // bands and the rim, in drifts with soft edges
  function craterTex() {
    const key = 'irCraterTex';
    return X.canvasTex(key + SZ(1024), SZ(1024), SZ(512), (g, W, Hh) => {
      const nz = X.makeNoise(331), nz2 = X.makeNoise(97), img = g.createImageData(W, Hh), d = img.data;
      // (seamless round the loop: a noise blended with itself one period back, so u = 0 and u = 1 meet)
      const tl = (f, u, fx, y, o) => f(u * fx, y, o) * (1 - u) + f((u - 1) * fx, y, o) * u;
      const BANDS = [['#2b2725', .0], ['#4a2e26', .12], ['#5e3527', .22], ['#45332d', .32], ['#6a3e2b', .4], ['#573428', .5], ['#4c3d33', .6], ['#6f5039', .68], ['#55423a', .78], ['#4f4945', .88], ['#5d544c', 1.01]].map(([c, v]) => [hexRGB(c), v]);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = 1 - y / Hh;
        const vw = v + .07 * (tl(nz, u, 9, v * 2, 3) - .5) + .02 * (tl(nz2, u, 40, v * 9, 2) - .5);   // (the band edges wander)
        let k = 0; while (k < BANDS.length - 2 && vw > BANDS[k + 1][1]) k++;
        const [c0, v0] = BANDS[k], [c1, v1] = BANDS[k + 1], f = Math.max(0, Math.min(1, (vw - v0) / (v1 - v0))), sm = f * f * (3 - 2 * f);
        let r = c0[0] + (c1[0] - c0[0]) * sm, gg = c0[1] + (c1[1] - c0[1]) * sm, b = c0[2] + (c1[2] - c0[2]) * sm;
        const gr = (tl(nz2, u, 160, v * 60, 2) - .5) * 34 + (tl(nz, u, 50, v * 20, 3) - .5) * 30 + (Math.random() - .5) * 16; r += gr; gg += gr * .9; b += gr * .8;   // grain, spatter
        // moss / lichen on the middle slopes
        const ms = Math.max(0, Math.min(1, (tl(nz, u, 14, v * 5 + 7, 3) - .52) * 5)) * Math.max(0, 1 - Math.abs(v - .55) / .25);
        r += (88 - r) * ms * .75; gg += (118 - gg) * ms * .75; b += (62 - b) * ms * .75;
        // snow on the upper bands and the rim: drifts, thinner going down
        const sn = Math.max(0, Math.min(1, (tl(nz, u, 17, v * 6 + 2, 4) * .7 + tl(nz2, u, 60, v * 18, 2) * .3 + (v - .8) * 1.4 - .56) * 5)) * Math.min(1, Math.max(0, (v - .55) * 6));
        r += (236 - r) * sn; gg += (243 - gg) * sn; b += (248 - b) * sn;
        const i4 = (y * W + x) * 4; d[i4] = r; d[i4 + 1] = gg; d[i4 + 2] = b; d[i4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }, true);
  }
  const hexRGB = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  // boulders of basalt on the ledges (snow on whatever faces up) and the fumaroles' mouths (a low crust of sulphur)
  function craterProps() {
    return geo('irCraterProps', () => {
      const TT = T(), ring = craterRing(), q = new TT.Quaternion(), e = new TT.Euler();
      let sd = 133; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const mtx = (x, y, z, sx, sy, sz, rx, ry, rz) => new TT.Matrix4().compose(new TT.Vector3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new TT.Vector3(sx, sy, sz));
      const rockG = (() => { const g = new TT.DodecahedronGeometry(.5, 0), P = g.attributes.position, off = new Map(); for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); if (!off.has(k)) off.set(k, .78 + rnd() * .4); const f = off.get(k); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } g.computeVertexNormals(); return g; })();
      const BA = hx('#3a2a25'), BA2 = hx('#5e3f31'), SN = hx('#eef4f8'), SU = hx('#c9b13e'), SU2 = hx('#7d6a25');
      const parts = [];
      const BL = [[.03, .3, .7], [.1, .55, .45], [.25, .35, .8], [.31, .6, .5], [.4, .3, .6], [.53, .45, .9], [.6, .62, .5], [.67, .3, .65], [.83, .4, .75], [.9, .58, .5], [.97, .32, .55]];
      for (let j = 0; j < 46; j++) BL.push([rnd(), .08 + rnd() * .6, .15 + rnd() * rnd() * .8]);   // (and many smaller, scattered over the slopes)
      BL.forEach(([f, a, k]) => {
        const p = ring[Math.round(f * GM) % GM], x = p.x + (p.ox - p.x) * a, z = p.z + (p.oz - p.z) * a, y = WY + (p.top - WY) * (.62 + a * .45), w = .16 + .26 * k, h = .1 + .18 * k;
        parts.push([rockG, mtx(x, y, z, w, h, w * (.7 + .3 * rnd()), (rnd() - .5) * .4, rnd() * 6, (rnd() - .5) * .4), (X_, yy, Z_, ny) => ny > .9 && yy > y + h * .3 ? mix3(BA2, mix3(SN, hx('#9fb0bd'), .3), (ny - .9) / .08 * .8) : mix3(BA, BA2, rnd() * .5)]);
      });
      const vents = [];
      FUM.forEach(f => {
        const p = ring[Math.round(f * GM) % GM], a = .45, x = p.x + (p.ox - p.x) * a, z = p.z + (p.oz - p.z) * a, y = WY + (p.top - WY) * .82;
        // (a low crust of sulphur round each vent — pale yellow on top, ochre and rust down its sides — rather than a ring)
        for (let k = 0; k < 3; k++) { const r = .07 + .05 * k, dx = (rnd() - .5) * .08, dz = (rnd() - .5) * .08, top = y + .035 - k * .012;
          parts.push([rockG, mtx(x + dx, y - .01, z + dz, r * 2, .05 + .02 * (2 - k), r * 2 * (.8 + .3 * rnd()), 0, rnd() * 6, 0), (X_, yy, Z_, ny) => mix3(mix3(hx('#6e4a2a'), SU2, Math.min(1, (yy - y + .02) * 25)), mix3(SU, hx('#f4ecb0'), rnd() * .5), Math.max(0, ny - .55) * 2.2 * (1 - k * .25))]); }
        vents.push([x, y + .02, z]);
      });
      return { rocks: bake(parts), vents };
    });
  }

  /* the aurora over the crater (2026-12-09 ユーザー「上空部にオーロラを出してしまってもいい」): three curtains hung in arcs
     behind the far rim, folded, their lower hem waving; soft rays that drift, bright green at the hem fading up into violet,
     fading out at both ends and at the top — no hard edge anywhere. */
  function auroraGeo() {
    return geo('irAurora', () => {
      const TT = T(), P = [], A = [], I = [], SEG = 120, VS = 6;
      const CUR = [[GO * 1.55, WY + GO * .42, GO * .95, 0, 1.05], [GO * 1.85, WY + GO * .58, GO * 1.05, .37, 1.2], [GO * 2.2, WY + GO * .74, GO * .85, .71, .9]];
      CUR.forEach(([r, y0, hgt, ph, span], c) => {
        const base = P.length / 3;
        for (let i = 0; i <= SEG; i++) {
          const u = i / SEG, a = (u - .5) * span * 2 + (c - 1) * .18, fold = Math.sin(u * 7.5 + ph * 6) * .28 + Math.sin(u * 19 + ph * 3) * .07;
          const rr = r * (1 + fold * .12), x = Math.sin(a) * rr, z = -Math.cos(a) * rr, hem = y0 + Math.sin(u * 4.3 + ph * 8) * GO * .08 + Math.sin(u * 11 + ph) * GO * .025;
          for (let k = 0; k <= VS; k++) { const v = k / VS; P.push(x, hem + v * hgt * (.85 + .25 * Math.sin(u * 3 + ph * 5)), z); A.push(u, v, ph); }
        }
        for (let i = 0; i < SEG; i++) for (let k = 0; k < VS; k++) { const q = base + i * (VS + 1) + k, w = q + VS + 1; I.push(q, w, q + 1, q + 1, w, w + 1); }
      });
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('au', new TT.Float32BufferAttribute(A, 3)); q.setIndex(I);
      return q;
    });
  }
  function auroraMat() {
    return mat('irAuroraM', () => new (T().ShaderMaterial)({ uniforms: { irT: FLOW_T }, transparent: true, depthWrite: false, side: T().DoubleSide,
      // (adds light but leaves the canvas's alpha alone: the 3D view's canvas is see-through over the page, and a plain additive blend
      // wrote alpha 1 there, so the curtains showed as dark panels against the page's backdrop)
      blending: T().CustomBlending, blendSrc: T().OneFactor, blendDst: T().OneFactor, blendSrcAlpha: T().ZeroFactor, blendDstAlpha: T().OneFactor,
      vertexShader: `attribute vec3 au; uniform float irT; varying vec3 vA;
        void main() { vA = au; vec3 p = position; float t = irT * .1;
          float w = sin( au.x * 6. + t * 2.1 + au.z * 9. ) * .3 + sin( au.x * 15. - t * 2.7 ) * .08;
          p.x += w * ( .4 + .6 * au.y ); p.z += w * .5;
          p.y += sin( au.x * 5. + t * 1.4 + au.z * 4. ) * .12;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); }`,
      fragmentShader: `uniform float irT; varying vec3 vA;
        float h1( float x ) { return fract( sin( x * 12.9898 ) * 43758.5453 ); }
        float n1( float x ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( h1( i ), h1( i + 1. ), f ); }
        void main() { float t = irT * .1, u = vA.x, v = vA.y;
          float rays = .55 + .45 * n1( u * 70. + n1( u * 9. + t ) * 6. + vA.z * 40. - t * 1.5 );
          rays *= .75 + .25 * n1( u * 190. + t * 2. + vA.z * 13. );
          float pch = smoothstep( .15, .75, n1( u * 6. + t * .6 + vA.z * 11. ) );
          float hem = smoothstep( 0., .07, v ), fall = pow( 1. - v, 1.6 ), glow = exp( -v * 14. ) * .6;
          float ends = smoothstep( 0., .28, u ) * smoothstep( 1., .72, u );
          vec3 c = mix( vec3( .15, 1., .55 ), vec3( .2, .85, .75 ), smoothstep( .1, .4, v ) );
          c = mix( c, vec3( .6, .3, 1. ), smoothstep( .35, .85, v ) );
          c += vec3( .5, .6, .45 ) * glow;
          float a = hem * ( fall + glow ) * rays * ( .35 + .65 * pch ) * ends;
          gl_FragColor = vec4( c * a * .42, 1. ); }` }));
  }

  /* ---------- the glacier board's fjord (2026-12-09 ユーザー「周囲を氷河クルーズっぽい感じにしたい（水辺にクルーズ船を浮かべても良い）」) ----------
     the water is a fjord: dark rock walls round it, steep and faceted, snow lying on their ledges and tops; on the far side a
     glacier's tongue comes down to the water as a blue ice cliff; icebergs float in the channel (they bob), and a small
     white cruise ship sails slowly round the board. */
  function fjordRing() {
    const out = [];
    for (let i = 0; i < GM; i++) {
      const s = i / GM, [x, z, nx, nz] = rrAt(GI, .9, s), jut = .02 + .12 * (.5 + .5 * wob(s, 5.3));
      // the glacier's tongue on the far side (s round .5 — see rrAt: the loop starts at the near-right corner)
      const gl = Math.max(0, Math.min(1, (-z - GI + .6) / .5)) * Math.max(0, Math.min(1, 1.6 - Math.abs(x) / 1.6));   // (the far side's middle)
      const top = WY + .5 + .42 * (.5 + .5 * wob(s, 1.7)) + .16 * wob(s * 3, 8.8) - .2 * gl;
      const [ox0, oz0, onx, onz] = rrAt(GO + .1, .9, s), ow = .2 + .14 * wob(s, 2.2), ox = ox0 + onx * ow, oz = oz0 + onz * ow;
      out.push({ s, x: x - nx * jut, z: z - nz * jut, nx, nz, top, ox, oz, gl, w: wob(s, 4.4), sn: wob(s * 2, 17.1), sl: wob(s * 3, 21.7) });
    }
    return out;
  }
  function fjordGeo() {
    return geo('irFjord', () => {
      const TT = T(), ring = fjordRing(), P = [], I = [], Cl = [];
      // (2026-12-09 user 「氷河の外側周辺部分のディティール感が甘く、もっと氷と薄い水色が織りなす氷の世界観を」: the walls are
      // ice now, not dark rock — deep blue at the water, pale aqua and white above, faceted)
      const RK = hx('#1d6f9a'), RK2 = hx('#5fb6da'), RK3 = hx('#b4e3f3'), SN = hx('#f2fafe'), SH = hx('#bfe2f0'), GI1 = hx('#1f6f96'), GI2 = hx('#8fcfe6');
      const PER = 9;
      for (let i = 0; i <= GM; i++) {
        const p = ring[i % GM], at = (o, y) => [p.x + p.nx * o, y, p.z + p.nz * o], bw = Math.hypot(p.ox - p.x, p.oz - p.z), top = p.top;
        const jt = k => { const h = Math.sin((i % GM) * 12.9898 + k * 78.233) * 43758.5453; return (h - Math.floor(h)) - .5; };
        const band = y => .5 + .5 * Math.sin((y - WY) / (top - WY) * 16 + jt(20) * 1.2 + p.w * 2), streak = (i % 5 === 0 || i % 7 === 3) ? .35 : 0;   // layers of the ice, and vertical crevasse streaks
        const g = p.gl, rock = (y, k) => mix3(mix3(mix3(mix3(RK, RK2, (y - WY) / (top - WY) * 1.2 + .3 * jt(k)), RK3, band(y) * .35), hx('#0f4f78'), streak), mix3(GI1, GI2, (y - WY) / (top - WY)), g * 1.4);
        const yL = WY + (top - WY) * (.45 + .15 * jt(3)), yH = WY + (top - WY) * (.82 + .1 * jt(4));
        const V = [
          [at(-.08, WY - .15), rock(WY, 0)], [at(0, WY), rock(WY, 1)],
          [at(.05 + .04 * jt(5), yL), rock(yL, 2)], [at(.09 + .05 * jt(6), yL + .015), p.sl > -.05 ? mix3(SN, SH, .4) : rock(yL, 7)],   // a ledge, snow on it
          [at(.14 + .04 * jt(8), yH), rock(yH, 8)], [at(.2 + .05 * jt(9), top), mix3(SN, SH, .25 + .3 * jt(10))],   // the lip, the snow on top
          [at(bw * (.6 + .1 * p.w), top + .02 + .05 * jt(11)), mix3(mix3(SN, SH, .25 + .2 * jt(12)), mix3(RK2, RK3, .5 + .5 * jt(13)), Math.max(0, Math.min(1, (p.sn + .05) * 5)) * (1 - g))], [[p.ox - p.nx * .04, top - .1 - .04 * jt(14), p.oz - p.nz * .04], mix3(RK3, SH, Math.max(0, Math.min(1, -(p.sn + .2) * 5)) * .8)], [[p.ox, 0, p.oz], RK],
        ];
        V.forEach(([v, c]) => { P.push(...v); Cl.push(...c); });
      }
      for (let i = 0; i < GM; i++) for (let k = 0; k < PER - 1; k++) { const a = i * PER + k, b = a + PER; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setIndex(I);
      const f = q.toNonIndexed(); f.computeVertexNormals(); return f;   // (faceted: ice breaks in planes)
    });
  }
  // icebergs: faceted, white above, blue towards the water and under it (a squashed icosahedron, half sunk)
  function bergGeo(k) {
    return geo('irBerg' + k, () => {
      const TT = T(), g = new TT.IcosahedronGeometry(.5, 1), Pp = g.attributes.position; let sd = k * 911 + 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const off = new Map();
      for (let i = 0; i < Pp.count; i++) { const key = Pp.getX(i).toFixed(3) + Pp.getY(i).toFixed(3) + Pp.getZ(i).toFixed(3); if (!off.has(key)) off.set(key, .75 + rnd() * .45); const f = off.get(key); let y = Pp.getY(i) * f; if (y > .15) y = .15 + (y - .15) * (k % 2 ? 1.6 : .7); Pp.setXYZ(i, Pp.getX(i) * f, y, Pp.getZ(i) * f); }
      const W = hx('#f4fbff'), B = hx('#7fd0ec'), D = hx('#1f7fa8');
      return bake([[g, new TT.Matrix4(), (x, y, z, ny) => y > .08 ? mix3(B, W, Math.min(1, (y - .08) * 6 + ny * .3)) : mix3(D, B, (y + .3) * 2.5)]]);
    });
  }
  // the cruise ship: a white hull with a navy band and a pointed bow, three decks of windows (lit warm), a red funnel
  function shipGeo() {
    return geo('irShip', () => {
      const TT = T(), Mx = (x, y, z, sx, sy, sz) => new TT.Matrix4().compose(new TT.Vector3(x, y, z), new TT.Quaternion(), new TT.Vector3(sx, sy, sz));
      const hs = new TT.Shape(); hs.moveTo(-.5, -.1); hs.lineTo(.32, -.1); hs.quadraticCurveTo(.5, -.08, .6, 0); hs.quadraticCurveTo(.5, .08, .32, .1); hs.lineTo(-.5, .1); hs.quadraticCurveTo(-.56, 0, -.5, -.1);
      const hull = new TT.ExtrudeGeometry(hs, { depth: .13, bevelEnabled: false, curveSegments: 4 }); hull.rotateX(-Math.PI / 2); hull.translate(0, -.06, 0);
      const box = new TT.BoxGeometry(1, 1, 1), cyl = new TT.CylinderGeometry(.035, .042, 1, 10);
      const WH = hx('#f6f7f8'), NV = hx('#1d2f4f'), WN = hx('#ffd27a'), RD = hx('#c8322e'), DK = hx('#9aa4ad');
      const parts = [[hull, new TT.Matrix4(), (x, y) => y < -.015 ? NV : WH]];
      [[.07, .8, .17, 0], [.11, .62, .14, -.04], [.15, .44, .11, -.08]].forEach(([y, l, w, dx]) => {
        parts.push([box, Mx(dx - .05, y, 0, l, .04, w), (x, yy, z, ny) => Math.abs(ny) < .5 && yy < y + .006 && yy > y - .02 ? WN : WH]);   // a deck: its windows a warm band round it
        parts.push([box, Mx(dx - .05, y + .022, 0, l + .02, .006, w + .02), () => DK]);
      });
      parts.push([cyl, Mx(-.2, .22, 0, 1, .09, 1), (x, y) => y > .245 ? hx('#1a1a1a') : RD]);
      return bake(parts);
    });
  }

  /* ---------- materials ---------- */
  // the current (2026-12-09 ユーザー「盤周辺の水を水流な感じで水が動いている様子に」): the water runs round the slab like a
  // moat's stream — the swell, its finer ripples and the glints are all carried along a field that circles the slab (the
  // tangent of a rounded square, wandering a little), drawn as a flow map: each map is read twice, half a cycle apart, each
  // pulled downstream over its cycle, and the two are blended so that neither's reset shows. On top, the glints are read a
  // third time along the stream (round the slab, stretched with the current) so that streaks of light run with the water.
  // FLOW_T is the clock (U.tick).
  const FLOW_T = { value: 0 };
  function flowing(m) {
    const TT = T(), C = TT.ShaderChunk;
    if (!C || !C.normal_fragment_maps) return;
    m.onBeforeCompile = sh => {
      sh.uniforms.irFlowT = FLOW_T;
      sh.vertexShader = 'varying vec2 vIrP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvIrP = position.xz;');
      const sub = (chunk, from, tr, fn) => C[chunk] ? C[chunk].split(`texture2D( ${from}, v${from[0].toUpperCase() + from.slice(1)}Uv )`).join(`${fn || 'irFlowTex'}( ${from}, v${from[0].toUpperCase() + from.slice(1)}Uv, ${tr} )`) : '';
      sh.fragmentShader = `uniform float irFlowT;
varying vec2 vIrP;
#ifdef USE_NORMALMAP
uniform highp mat3 normalMapTransform;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
uniform highp mat3 clearcoatNormalMapTransform;
#endif
#ifdef USE_EMISSIVEMAP
uniform highp mat3 emissiveMapTransform;
#endif
vec2 irFlow( vec2 p ) {
  vec2 n = normalize( p * p * p + vec2( 1e-5 ) ), t = vec2( n.y, - n.x );
  float w = .5 * sin( p.x * 1.7 + p.y * 1.1 + irFlowT * .31 ) + .5 * sin( p.y * 2.3 - p.x * .8 - irFlowT * .23 );
  float v = .8 + .35 * sin( dot( p, vec2( .9, -1.3 ) ) - irFlowT * .4 );
  return normalize( t + .38 * w * n ) * v;
}
vec4 irFlowTex( sampler2D tx, vec2 uv, mat3 tr ) {
  vec2 f = irFlow( vIrP ) * vec2( 1., -1. ) * ${(.9).toFixed(3)} / ${(S + 2 * MW + .1).toFixed(3)};
  vec2 d = ( tr * vec3( f, 0. ) ).xy;
  float a = fract( irFlowT * .34 ), b = fract( irFlowT * .34 + .5 );
  vec4 c0 = texture2D( tx, uv - d * a ), c1 = texture2D( tx, uv - d * b + vec2( .37, .21 ) );
  return mix( c0, c1, abs( 1. - 2. * a ) );
}
vec4 irEmis( sampler2D tx, vec2 uv, mat3 tr ) {
  vec4 c = irFlowTex( tx, uv, tr );
#if __VERSION__ >= 300
  vec2 p = vIrP, q = p * p;
  float r = pow( dot( q, q ), .25 ), an = atan( p.y, p.x ) * .15915494;
  vec2 st = vec2( an * 6. + irFlowT * .05, r * .95 ), gx = dFdx( st ), gy = dFdy( st );
  gx.x -= 6. * floor( gx.x / 6. + .5 ); gy.x -= 6. * floor( gy.x / 6. + .5 );
  float m = .5 + .5 * sin( an * 18.849556 + irFlowT * .3 + r * 2.3 );
  c = c * .45 + textureGrad( tx, st, gx, gy ) * m * 1.6;
#endif
  return c;
}
` + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', sub('normal_fragment_maps', 'normalMap', 'normalMapTransform'))
        .replace('#include <clearcoat_normal_fragment_maps>', sub('clearcoat_normal_fragment_maps', 'clearcoatNormalMap', 'clearcoatNormalMapTransform'))
        .replace('#include <emissivemap_fragment>', sub('emissivemap_fragment', 'emissiveMap', 'emissiveMapTransform', 'irEmis'));
    };
    m.customProgramCacheKey = () => 'irflow2';
  }
  function lookMats(look) {
    return mat('irM' + look, () => {
      const TT = T(), L = LK[look], M = X.M;
      // the ice: glossy where polished, matte in the scratches and the snow (its roughness map), the grooves in relief
      const rb = rbTex(look);
      const top = new TT.MeshPhysicalMaterial({ map: iceTex(look), roughnessMap: rb, roughness: 1, bumpMap: rb, bumpScale: look === 'frost' ? 1.2 : .8, metalness: 0,
        clearcoat: look === 'frost' ? .25 : .8, clearcoatRoughness: .07, envMapIntensity: .7, specularIntensity: .9 });
      if (X.lite) { top.clearcoat = 0; }
      if (CLEAR[look]) clearIce(top, look);
      // (frost, 2026-12-09 ユーザー「周辺の白と木目がギャップあるので、全て木目に統一」: the felt board's sides and the wall's kerb are
      // walnut, as the box round it — no white rime, no pale ice edge)
      const walnut = look === 'frost' ? M({ map: X.wood('irWal', '#6a3a1e', '#2a1309', SZ(1024), SZ(1024), 1.1), roughness: .3, clearcoat: .9, clearcoatRoughness: .18, bumpScale: .004 }) : null;
      const side = walnut || new TT.MeshPhysicalMaterial({ color: lin(L.side), roughness: .12, metalness: 0, transparent: true, opacity: .82, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .1, envMapIntensity: .9 });
      // the water: its colour, the swell (two normal maps crossing; the clear coat carries the finer one) and the drifting
      // crumbs of ice, all moved by userData.tick
      const water = new TT.MeshPhysicalMaterial({ map: waterTex(look), roughness: .1, metalness: .05, normalMap: waveTex(0), normalScale: new TT.Vector2(.3, .3),
        clearcoat: X.lite ? 0 : .3, clearcoatRoughness: .03, clearcoatNormalMap: X.lite ? null : waveTex(1), clearcoatNormalScale: new TT.Vector2(.16, .16),
        emissiveMap: fleckTex(look), emissive: new TT.Color(1, 1, 1), emissiveIntensity: 1.3, envMapIntensity: 1.1, specularIntensity: .2 });
      flowing(water);
      const floor = new TT.MeshStandardMaterial({ color: lin(L.water[1]), roughness: 1 });
      const kerb = walnut || new TT.MeshPhysicalMaterial({ color: lin(L.kerb), roughness: .35, clearcoat: X.lite ? 0 : .6, clearcoatRoughness: .2, envMapIntensity: .7 });
      const kerbEdge = walnut || new TT.MeshStandardMaterial({ color: lin(L.kerbEdge), roughness: .4 });
      let rim, cap = null;
      let cliff = null, snow = null, floeSnow = null, serac = null;
      if (look === 'rink') {   // a glacier round the water: faceted blue ice cliffs, snow on top, its cut face showing the layers
        cliff = new TT.MeshPhysicalMaterial({ map: cliffTex(), roughness: .14, metalness: 0, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .1, emissive: lin('#0b4a66'), emissiveIntensity: .35, envMapIntensity: 1.1, flatShading: true });
        snow = new TT.MeshStandardMaterial({ map: gTopTex(), bumpMap: gTopTex(), bumpScale: 2, roughness: .7, envMapIntensity: .9, vertexColors: true, flatShading: true });
        floeSnow = new TT.MeshStandardMaterial({ map: snowTex(), roughness: .75, color: lin('#f2f8ff'), envMapIntensity: .8 });
        serac = new TT.MeshPhysicalMaterial({ color: lin('#a8dcf2'), roughness: .16, metalness: 0, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .12, emissive: lin('#1a86b4'), emissiveIntensity: .45, envMapIntensity: 1, flatShading: true });
        rim = snow;
      }
      else if (look === 'lake') {   // the snowy shore (vertex colours: shore ice → snow → blue hollows) and its things
        rim = new TT.MeshStandardMaterial({ map: snowTex(), bumpMap: snowTex(), bumpScale: 1.2, roughness: .85, vertexColors: true, envMapIntensity: .8 });
        snow = { rock: new TT.MeshStandardMaterial({ vertexColors: true, roughness: .7, flatShading: true, envMapIntensity: .6 }),
          reed: new TT.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: TT.DoubleSide }),
          pine: new TT.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }),
          glass: new TT.MeshStandardMaterial({ vertexColors: true, emissive: lin('#ffb24a'), emissiveIntensity: 2.2, roughness: .3 }) };
      }
      else if (look === 'glacier') {   // the fjord: faceted rock and snow (vertex colours), icebergs, the ship
        rim = new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .22, metalness: 0, clearcoat: X.lite ? 0 : .8, clearcoatRoughness: .14, flatShading: true, emissive: lin('#0e5a7a'), emissiveIntensity: .18, envMapIntensity: 1 });
        snow = { berg: new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .2, clearcoat: X.lite ? 0 : .8, clearcoatRoughness: .15, flatShading: true, emissive: lin('#0e5a7a'), emissiveIntensity: .25, envMapIntensity: 1 }),
          ship: new TT.MeshStandardMaterial({ vertexColors: true, roughness: .35, envMapIntensity: .9, emissive: lin('#3a2a10'), emissiveIntensity: .0 }) };
      }
      else if (look === 'cave') {   // the cave's walls (vertex colours, the daylight glowing through: emissive), icicles, crystals
        rim = new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, metalness: 0, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .06, flatShading: true, emissive: lin('#7fcff5'), emissiveIntensity: .22, envMapIntensity: 1.25 });
        snow = { ice: new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .06, metalness: 0, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .04, flatShading: true, emissive: lin('#bfeaff'), emissiveIntensity: .28, envMapIntensity: 1.4, transparent: true, opacity: .86 }) };
      }
      else if (look === 'crater') {   // the crater's wall (basalt, scoria, snow, sulphur), boulders, the fumaroles' steam
        rim = new TT.MeshStandardMaterial({ map: craterTex(), bumpMap: craterTex(), bumpScale: 1.4, vertexColors: true, roughness: .92, envMapIntensity: .35 });
        snow = { rock: new TT.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .5 }),
          steam: new TT.SpriteMaterial({ map: steamTex(), color: 0xe8eef2, transparent: true, opacity: .5, depthWrite: false }) };
      }
      else rim = walnut;
      return { top, side, water, floor, kerb, kerbEdge, rim, cap, cliff, snow, floeSnow, serac };
    });
  }
  // a puff of steam: a soft lumpy cloud (several blurred blobs), white
  function steamTex() {
    return X.canvasTex('irSteam', 128, 128, (g, W) => {
      let sd = 19; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 9; k++) { const x = W * (.3 + .4 * r()), y = W * (.3 + .4 * r()), rr = W * (.14 + .14 * r()), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
    });
  }
  function snowTex() {
    return X.canvasTex('irSnow' + SZ(512), SZ(512), SZ(512), (g, W) => {
      const nz = X.makeNoise(71), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = nz(x / W * 9, y / W * 9, 4), s = Math.random() < .004 ? 30 : 0, i = (y * W + x) * 4; d[i] = 214 + v * 34 + s; d[i + 1] = 224 + v * 26 + s; d[i + 2] = 238 + v * 16 + s; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    });
  }
  // the discs: two-tone like an othello disc (white half over black half), each board its own finish
  function discMats(look) {
    return mat('irD' + look, () => {
      const M = X.M;
      if (look === 'lake') {   // polished granite, speckled
        const sp = (k, a, b) => X.canvasTex('irGr' + k, 256, 256, (g, W) => { g.fillStyle = a; g.fillRect(0, 0, W, W); let s = k.length * 131 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1600; i++) { g.fillStyle = r() < .5 ? b : 'rgba(255,255,255,.18)'; g.fillRect(r() * W, r() * W, 1 + r() * 2.4, 1 + r() * 2.4); } });
        return { W: M({ map: sp('w', '#dcdad4', 'rgba(90,90,96,.55)'), roughness: .3, clearcoat: .8, clearcoatRoughness: .2, bumpScale: .001 }), B: M({ map: sp('b', '#2a2c30', 'rgba(150,150,160,.45)'), roughness: .3, clearcoat: .8, clearcoatRoughness: .2, bumpScale: .001 }) };
      }
      if (look === 'glacier') return { W: M({ color: 0xeefbff, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 }), B: M({ color: 0x0f2a3e, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 }) };
      if (look === 'cave') return { W: M({ color: 0xe4f3ff, roughness: .1, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2, sheen: .4, sheenColor: 0x9fd6ff }), B: M({ color: 0x0b1b33, roughness: .1, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 }) };
      if (look === 'crater') {   // obsidian (black volcanic glass, a smoky sheen) and pale pumice-grey stone
        const sp = (k, a, b) => X.canvasTex('irCr' + k, 256, 256, (g, W) => { g.fillStyle = a; g.fillRect(0, 0, W, W); let s = k.length * 151 + 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1300; i++) { g.fillStyle = b; g.globalAlpha = .15 + r() * .35; g.fillRect(r() * W, r() * W, 1 + r() * 1.6, 1 + r() * 1.6); } g.globalAlpha = 1; });
        return { W: M({ map: sp('w', '#e6e8ea', 'rgba(110,116,122,1)'), roughness: .45, clearcoat: .5, clearcoatRoughness: .3 }), B: M({ color: 0x111215, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 }) };
      }
      if (look === 'frost') return { W: M({ color: 0xeef3ee, roughness: .5, sheen: 1, clearcoat: .25, clearcoatRoughness: .5 }), B: M({ color: 0x16211d, roughness: .45, clearcoat: .3, clearcoatRoughness: .45 }) };
      return X.rvMats();
    });
  }
  // a disc half (white up, or black down) of its own, lighter than the shared reversi disc (560 triangles): 32 round, one
  // rounded bevel step carried by its normals, the face a fan — 160 triangles a half, 320 a disc (up to 60 on the board)
  const DH = X.rvDisc.H * (R / X.rvDisc.R), DB = .022 * (R / X.rvDisc.R);
  function discHalf(up) {
    return geo('irDisc' + (up ? 'u' : 'd'), () => {
      const TT = T(), n = 32, h = DH / 2, sg = up ? 1 : -1;
      const prof = [[R, 0, 1, 0], [R, h - DB, 1, 0], [R - DB, h, 0, 1]];   // radius, height, normal (radial, up)
      const P = [], Nn = [], UV = [], I = [];
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        prof.forEach(([r, y, nr, ny]) => { const nl = Math.hypot(nr, ny); P.push(ca * r, y * sg, sa * r); Nn.push(ca * nr / nl, ny / nl * sg, sa * nr / nl); UV.push(ca * r / (2 * R) + .5, sa * r / (2 * R) + .5); });
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 3; if (up) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); }
      const c0 = P.length / 3; P.push(0, h * sg, 0); Nn.push(0, sg, 0); UV.push(.5, .5);
      for (let i = 0; i < n; i++) { const a = i * 3 + 2, b = a + 3; if (up) I.push(c0, b, a); else I.push(c0, a, b); }
      const q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new TT.Float32BufferAttribute(Nn, 3)); q.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2)); q.setIndex(I);
      return q;
    });
  }
  function piece(look, c) {   // c 1 black, 2 white: the disc in a group, its contact shadow beside it
    const TT = T(), g = new TT.Group(), M2 = discMats(look), d = new TT.Group();
    for (const [up, m] of [[true, M2.W], [false, M2.B]]) { const h = new TT.Mesh(discHalf(up), m); h.castShadow = h.receiveShadow = true; d.add(h); }
    d.position.y = DH / 2;
    if (c === 1) d.rotation.x = Math.PI;
    g.add(d);
    const sh = X.contact(R * 1.08, .5); sh.position.y = .003; g.add(sh);
    g.userData = { disc: d, shadow: sh, c, H: DH };
    return g;
  }

  /* ---------- the slab, the kerb, the basin ---------- */
  // the slab as a shape in 0..1 (the corner cells notched out with the wall), extruded; the caps' UVs are the shape's own
  function slabGeo(wall) {
    return geo('irSlab' + (wall ? 'W' : ''), () => {
      const TT = T(), sh = new TT.Shape(), e = 1 / N;
      if (!wall) { sh.moveTo(0, 0); sh.lineTo(1, 0); sh.lineTo(1, 1); sh.lineTo(0, 1); sh.closePath(); }
      else { const P = [[e, 0], [1 - e, 0], [1 - e, e], [1, e], [1, 1 - e], [1 - e, 1 - e], [1 - e, 1], [e, 1], [e, 1 - e], [0, 1 - e], [0, e], [e, e]]; sh.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) sh.lineTo(P[i][0], P[i][1]); sh.closePath(); }
      const q = new TT.ExtrudeGeometry(sh, { depth: SLAB / S, bevelEnabled: false, curveSegments: 1 });
      q.rotateX(-Math.PI / 2); q.scale(S, S, S); q.translate(-S / 2, TOP - SLAB, S / 2);
      return q;
    });
  }
  // a rounded-rectangle ring (outer half-size o, inner half-size i, corner radius r), h high, its top at y
  function ringGeo(key, o, i, r, h, y, ri) {
    return geo(key, () => {
      const TT = T(), sh = new TT.Shape(), rr = (p, a, b) => { p.moveTo(-a + b, -a); p.lineTo(a - b, -a); p.quadraticCurveTo(a, -a, a, -a + b); p.lineTo(a, a - b); p.quadraticCurveTo(a, a, a - b, a); p.lineTo(-a + b, a); p.quadraticCurveTo(-a, a, -a, a - b); p.lineTo(-a, -a + b); p.quadraticCurveTo(-a, -a, -a + b, -a); };
      rr(sh, o, r); const hole = new TT.Path(); rr(hole, i, ri == null ? Math.max(.02, r - (o - i)) : ri); sh.holes.push(hole);
      const bv = Math.min(.08, (o - i) * .3), q = new TT.ExtrudeGeometry(sh, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelSegments: 2, curveSegments: 5 });
      q.rotateX(-Math.PI / 2); q.translate(0, y - h + bv, 0);
      const P = q.attributes.position, UV = q.attributes.uv; for (let k = 0; k < UV.count; k++) UV.setXY(k, (P.getX(k) + o) / (2 * o) + P.getY(k) * .1, (P.getZ(k) + o) / (2 * o));
      return q;
    });
  }
  // the 氷河の壁 event's wall as a glacier wall (2026-12-09 user 「氷河の壁の壁（フェルトを除く）はもっと氷河の壁っぽい感じに」):
  // a band of faceted glacier ice round the slab — the inside face straight up from the water to the kerb's lip (the height the
  // discs ride up, KH), then the ice breaks up outwards into blocks of uneven height (pressure ridges), a crest of snow, a blue
  // outer face going down to the water; deep blue at the foot, pale in the body, crevasses darker. Vertex colours, faceted.
  // (rail: カーリングリバーシの序盤のガードレール, 2026-12-10 — the same ice, a slim fence on the slab's edge: narrower, lower, no
  // outer face into the water; a little rough-cut so it does not read as a drawn line)
  function iceWallGeo(rail) {
    return geo(rail ? 'irIceRail' : 'irIceWall', () => {
      const TT = T(), n = 144, P = [], Cl = [], I = [], hi = S / 2, ho = S / 2 + (rail ? .26 : KW + .26), lip = TOP + KH;
      const D = hx('#0f5584'), Bm = hx('#3ea4d2'), Pa = hx('#a6def2'), Wt = hx('#f3fbff'), Cr = hx('#0d4a72');
      const rnd = k => { const h = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return h - Math.floor(h); };
      for (let i = 0; i <= n; i++) {
        const s = i / n, [xi, zi, nxi, nzi] = rrAt(hi, .03, s), [xo, zo, nxo, nzo] = rrAt(ho, .16, s), blk = Math.floor((i % n) / 3), b = rnd(blk), c = rnd(blk + 97);
        const L = (t, y, o) => [xi + (xo - xi) * t + nxo * (o || 0), y, zi + (zo - zi) * t + nzo * (o || 0)];
        const crest = rail ? lip + .13 + .17 * b * b + .05 * wob(s, 6.1) : lip + .07 + .3 * b * b + .05 * wob(s, 6.1), crev = c < .22, cc = col => crev ? mix3(col, Cr, .45) : col;
        const V = [
          [[xi, WY - .06, zi], D],
          [[xi, WY + (lip - WY) * .5, zi], cc(Bm)],
          [[xi, lip, zi], cc(Pa)],
          [L(.2, lip + .015 + .02 * c), Pa],
          [L(.5, crest), b > .55 ? mix3(Pa, Wt, .6 + .4 * c) : mix3(Bm, Pa, .3 + .5 * c)],
          [L(.78, crest - .03 - .07 * c), b > .55 ? mix3(Pa, Wt, .3) : cc(mix3(D, Bm, .6 + .3 * c))],
          [L(1, lip - .01), cc(Bm)],
          [rail ? L(1, TOP - .02) : L(1, WY - .06, .04), D],
        ];
        V.forEach(([v, col]) => { P.push(v[0], v[1], v[2]); Cl.push(...col); });
      }
      const per = 8; for (let i = 0; i < n; i++) for (let k = 0; k < per - 1; k++) { const a = i * per + k, b2 = a + per; I.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
      let q = new TT.BufferGeometry(); q.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); q.setAttribute('color', new TT.Float32BufferAttribute(Cl, 3)); q.setIndex(I);
      q = q.toNonIndexed(); q.computeVertexNormals(); return q;
    });
  }
  // the guard rail (the game adds it to the board while the rail stands, and sinks it): clear ice, see-through
  function rail() {
    const TT = T(), m = new TT.Mesh(iceWallGeo(true), mat('irIceRailM', () => new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, metalness: 0, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .08, flatShading: true, side: TT.DoubleSide, transparent: true, opacity: .78, depthWrite: false, emissive: lin('#0e5a80'), emissiveIntensity: .14, envMapIntensity: 1.2 })));
    m.renderOrder = 3; m.userData.keep = true; return m;
  }
  function board(look, o) {
    look = LOOKS.includes(look) ? look : lookNow(); o = o || {};
    const TT = T(), g = new TT.Group(), BM = lookMats(look), wall = !!o.wall;
    // the ice: its top textured, its sides clear ice
    const top = o.pro ? mat('irMp' + look, () => { const m = BM.top.clone(); m.map = iceTex(look, true); if (CLEAR[look]) clearIce(m, look); return m; }) : BM.top;   // the PRO event's house
    const slab = new TT.Mesh(slabGeo(wall), [top, BM.side]); slab.receiveShadow = true; slab.castShadow = true; slab.renderOrder = 2; g.add(slab);
    // the water: a plane round (and under) the slab, the basin's floor below it
    const WW = S + 2 * MW;
    const water = new TT.Mesh(geo('irWaterP', () => { const q = new TT.PlaneGeometry(WW + .1, WW + .1); q.rotateX(-Math.PI / 2); return q; }), BM.water); water.position.y = WY; water.receiveShadow = true; g.add(water);
    const floor = new TT.Mesh(geo('irFloor', () => new TT.BoxGeometry(WW + .2, .06, WW + .2)), BM.floor); floor.position.y = .03; g.add(floor);
    // the basin's rim (rink: white boards with a blue cap; lake: a snowy shore; glacier: banks of ice; frost: a walnut box)
    let O = WW / 2 + RIM; const I = WW / 2, floes = [], steam = [];
    if (look === 'rink') {   // the standard board: a glacier round the water, a few floes at the foot of its cliffs
      const GG = glacierGeo(), cl = new TT.Mesh(GG.cliff, BM.cliff), sn = new TT.Mesh(GG.snow, BM.snow);
      cl.castShadow = cl.receiveShadow = sn.castShadow = sn.receiveShadow = true; g.add(cl, sn); O = GO; seracs(g, BM);
      const ring = glacierRing();
      [[.06, 0], [.3, 1], [.47, 2], [.71, 3], [.9, 4]].forEach(([f, k]) => {
        const p = ring[Math.round(f * GM) % GM], m = new TT.Mesh(floeGeo(k), [BM.floeSnow, BM.cliff]);
        m.position.set(p.x - p.nx * .19, WY, p.z - p.nz * .19); m.rotation.y = k * 1.7; m.castShadow = m.receiveShadow = true;
        m.userData.ph = k * 1.9; g.add(m); floes.push(m);
      });
    } else if (look === 'lake') {   // a snowy shore round the black water, rocks, reeds, pines, a lantern
      const sh = new TT.Mesh(lakeShoreGeo(), BM.rim); sh.castShadow = sh.receiveShadow = true; sh.userData.keep = true; g.add(sh); O = GO;
      const LP = lakeProps(), Q = BM.snow;
      [[LP.rocks, Q.rock], [LP.reeds, Q.reed], [LP.pines, Q.pine], [LP.lantern, Q.rock], [LP.glass, Q.glass]].forEach(([gq, m]) => { const me = new TT.Mesh(gq, m); me.castShadow = m !== Q.glass; me.receiveShadow = true; me.userData.keep = true; g.add(me); });   // (keep: mergeStatic would drop the vertex colours)
      // the lantern's warm pool of light on the snow (a soft additive disc: no light of its own to cost a shadow pass)
      const glow = new TT.Mesh(geo('irGlowP', () => { const q = new TT.PlaneGeometry(1.1, 1.1); q.rotateX(-Math.PI / 2); return q; }), mat('irGlowM', () => new TT.MeshBasicMaterial({ map: X.canvasTex('irGlow', 128, 128, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,190,110,.55)'); gr.addColorStop(.4, 'rgba(255,170,90,.18)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }), transparent: true, depthWrite: false, blending: TT.AdditiveBlending })));
      glow.position.set(LP.lamp[0], LP.lamp[1] - .26, LP.lamp[2]); glow.renderOrder = 3; g.add(glow);
    } else if (look === 'glacier') {   // a fjord: rock walls with snow, a glacier's tongue, icebergs, a cruise ship
      const fj = new TT.Mesh(fjordGeo(), BM.rim); fj.castShadow = fj.receiveShadow = true; fj.userData.keep = true; g.add(fj); O = GO;
      const ch = MW / 2 + S / 2, LANE = ch - .1;   // the channel's middle (half-size) · the ship's lane (U.tick)
      [[-.95, -.55, .55, 0], [.6, -.96, .7, 1], [.97, .3, .4, 2], [-.4, .97, .32, 3], [-.97, .6, .26, 4], [.25, -.93, .22, 5], [.93, -.72, .3, 6]].forEach(([fx, fz, k, j]) => {
        const m = new TT.Mesh(bergGeo(j), BM.snow.berg); m.scale.set(k * 1.3, k, k * (1 + .3 * (j % 2))); m.position.set(fx * (ch + .45), WY - .02, fz * (ch + .45)); m.rotation.y = j * 1.9; m.castShadow = m.receiveShadow = true;
        // (2026-12-09 user 「氷河に船が貫通してるので、迂回するか当たらないように」): the berg is moved off the ship's lane, to the outer
        // side of the channel, its nearest point at least a ship's half-beam and a margin from the lane
        { const gb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox), rad = Math.hypot(Math.max(-gb.min.x, gb.max.x) * m.scale.x, Math.max(-gb.min.z, gb.max.z) * m.scale.z);
          let best = null; for (let i = 0; i < 400; i++) { const q = rrAt(LANE, .7, i / 400), d = Math.hypot(q[0] - m.position.x, q[1] - m.position.z); if (!best || d < best.d) best = { d, q }; }
          const need = rad + .28; if (best.d < need) { const [qx, qz, nx, nz] = best.q; m.position.x = qx + nx * need; m.position.z = qz + nz * need; } }
        m.userData.ph = j * 1.3; m.userData.k = k; m.userData.keep = true; g.add(m); floes.push(m);
      });
      // ice pinnacles (seracs) standing on the walls in clusters, and small brash ice along their feet (2026-12-09: the ice world)
      const FR = fjordRing();
      [[.04, .5, 1], [.07, .3, .6], [.21, .55, .8], [.33, .4, .7], [.36, .62, .45], [.58, .5, .9], [.61, .3, .5], [.79, .45, .85], [.82, .66, .5], [.95, .4, .6]].forEach(([f, a, k], j) => {
        const p = FR[Math.round(f * GM) % GM]; if (p.gl > .3) return;
        const m = new TT.Mesh(bergGeo(j + 7), BM.snow.berg), w = .22 + .2 * k;
        m.scale.set(w, w * (1.6 + .8 * (j % 3) / 2), w * .85); m.position.set(p.x + (p.ox - p.x) * a, p.top - .02, p.z + (p.oz - p.z) * a); m.rotation.y = j * 2.3;
        m.castShadow = m.receiveShadow = true; m.userData.keep = true; g.add(m);
      });
      for (let j = 0; j < 18; j++) { const p = FR[(j * 37 + 5) % GM], k = .07 + .05 * ((j * 7) % 5) / 4, m = new TT.Mesh(bergGeo(20 + (j % 5)), BM.snow.berg);
        m.scale.set(k * 1.4, k * .6, k); m.position.set(p.x - p.nx * (.12 + .1 * ((j * 3) % 4) / 3), WY - .01, p.z - p.nz * (.12 + .1 * ((j * 3) % 4) / 3)); m.rotation.y = j;
        m.userData.ph = j * .7; m.userData.k = k; m.userData.keep = true; g.add(m); floes.push(m); }
      const ship = new TT.Mesh(shipGeo(), BM.snow.ship); ship.castShadow = ship.receiveShadow = true; ship.position.set(-ch, WY + .02, -.2); g.add(ship);
      ship.userData.ship = ship.userData.keep = true; floes.push(ship);
    } else if (look === 'cave') {   // walls of blue ice round the water, icicles, ice spikes, glowing crystals
      const cv = new TT.Mesh(caveGeo(), BM.rim); cv.castShadow = cv.receiveShadow = true; cv.userData.keep = true; g.add(cv); O = GO + .14;
      const CP = caveProps(), a = new TT.Mesh(CP.ice, BM.snow.ice), b = new TT.Mesh(CP.gems, gemMat(true)), b2 = new TT.Mesh(CP.gems, gemMat(false)), sk = new TT.Points(CP.sparks, sparkMat());
      a.castShadow = b2.castShadow = true; a.userData.keep = b.userData.keep = b2.userData.keep = true; b.renderOrder = 2; b2.renderOrder = 3; sk.frustumCulled = false; sk.renderOrder = 5; g.add(a, b, b2, sk);
      // each crystal cluster's lamp: a soft halo of its colour round it (additive, faint)
      const hm = mat('irCaveHalo', () => new TT.SpriteMaterial({ map: X.canvasTex('irHaloSoft', 128, 128, (q, W) => { const c = W / 2, gr = q.createRadialGradient(c, c, 0, c, c, c); for (let k = 0; k <= 8; k++) { const u = k / 8; gr.addColorStop(u, `rgba(255,255,255,${Math.exp(-u * u * 4.5) * (1 - u)})`); } q.fillStyle = gr; q.fillRect(0, 0, W, W); }), transparent: true, opacity: .55, depthWrite: false, blending: TT.AdditiveBlending }));
      CP.halos.forEach(([x, y, z, c]) => { const m = hm.clone(); m.color = new TT.Color().fromArray(c); const h = new TT.Sprite(m); h.position.set(x, y, z); h.scale.setScalar(.75); h.renderOrder = 4; h.userData.keep = true; g.add(h); });
    } else if (look === 'crater') {   // the crater's wall, boulders, the fumaroles breathing steam
      const cr = new TT.Mesh(craterGeo(), BM.rim); cr.castShadow = cr.receiveShadow = true; cr.userData.keep = true; g.add(cr); O = GO + .2;
      const CP = craterProps(), rk = new TT.Mesh(CP.rocks, BM.snow.rock); rk.castShadow = rk.receiveShadow = true; rk.userData.keep = true; g.add(rk);
      CP.vents.forEach((v, j) => { for (let k = 0; k < 4; k++) { const sp = new TT.Sprite(BM.snow.steam.clone()); sp.userData = { steam: v, ph: k / 4 + j * .37 }; sp.renderOrder = 4; g.add(sp); steam.push(sp); } });
      // (2026-12-09 ユーザー「上空部にオーロラを出してしまってもいいかも」) the aurora itself, in the sky over the crater's far side
      // (noFrame: not measured as part of the board — table3d.js boardR — so the showcase and the picker's pictures frame the board
      // itself, not the sky; the geometry keeps its true box, which the 3D view's redraw rectangles go by)
      const au = new TT.Mesh(auroraGeo(), auroraMat()); au.frustumCulled = false; au.renderOrder = 3; au.userData.keep = au.userData.noFrame = true; g.add(au);
    } else {
      const rim = new TT.Mesh(ringGeo('irRim', O, I, .5, RIMH, RIMH, .12), BM.rim); rim.castShadow = rim.receiveShadow = true; g.add(rim);
      if (BM.cap) { const cap = new TT.Mesh(ringGeo('irCap', O + .02, O - .16, .52, .06, RIMH + .045), BM.cap); cap.castShadow = true; g.add(cap); }
    }
    // the wall: a low kerb of packed ice round the slab (inside face on the board's edge), the corner cells are holes
    if (wall) {
      const kerb = look === 'frost' ? new TT.Mesh(ringGeo('irKerb', S / 2 + KW, S / 2, .14, KH + .16, TOP + KH, .01), BM.kerb)
        : new TT.Mesh(iceWallGeo(), mat('irIceWallM', () => new TT.MeshPhysicalMaterial({ vertexColors: true, roughness: .18, metalness: 0, clearcoat: X.lite ? 0 : .9, clearcoatRoughness: .12, flatShading: true, side: TT.DoubleSide, emissive: lin('#0e5a80'), emissiveIntensity: .1, envMapIntensity: 1.05 })));
      kerb.castShadow = kerb.receiveShadow = true; kerb.userData.keep = true; g.add(kerb);
      // a dark lip inside each hole (the ice's broken edge going down into the water)
      const lipG = geo('irLip', () => { const q = new TT.BoxGeometry(K * .98, .012, K * .98); return q; });
      for (const [cx, cz] of [[0, 0], [7, 0], [0, 7], [7, 7]]) {
        const [a, b] = [(cx + .5 - N / 2) * K, (cz + .5 - N / 2) * K];
        const hole = new TT.Mesh(lipG, mat('irHoleM', () => new TT.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })));
        hole.position.set(a, WY + .006, b); g.add(hole);
      }
    }
    const U = g.userData;
    U.top = TOP; U.K = K; U.look = look; U.wall = wall; U.S = S; U.WY = WY; U.KH = KH; U.R = R; U.water = water; U.mats = BM;
    U.xz = (x, y) => [(x - N / 2) * K, (y - N / 2) * K];
    U.piece = c => piece(look, c);
    U.dot = c => LK[look].dots[c === 1 ? 0 : 1];
    U._rb = O; U._s = 2 * O;
    // the water moves (the game calls this every frame it draws, with the time in seconds): the swell's two maps drift
    // across each other, the crumbs of ice ride the current, the floes bob
    U.tick = ts => {
      FLOW_T.value = ts;   // the current (see flowing); the maps themselves stay put
      steam.forEach(sp => {   // the fumaroles: puffs rising, swelling, drifting and fading (4 a vent, in turn)
        const [x, y, z] = sp.userData.steam, u = (ts / 5 + sp.userData.ph) % 1;
        sp.position.set(x + Math.sin(ts * .4 + sp.userData.ph * 6) * .05 * u + .12 * u * u, y + u * .75, z + .06 * u * u);
        const k = .12 + u * .5; sp.scale.set(k, k, 1); sp.material.opacity = .45 * Math.min(1, u * 6) * (1 - u) ** 1.4; sp.material.rotation = sp.userData.ph * 3 + u;
      });
      floes.forEach(m => {
        if (m.userData.ship) {   // the cruise ship sails slowly round the board along the channel (one lap ≈ 3 minutes)
          const ch = MW / 2 + S / 2 - .1, u = (ts / 180) % 1, [x, z] = rrAt(ch, .7, u), [x2, z2] = rrAt(ch, .7, u + .002);
          m.position.set(x, WY + .015 + Math.sin(ts * 1.3) * .004, z); m.rotation.set(Math.sin(ts * .9) * .015, Math.atan2(-(z2 - z), x2 - x), Math.cos(ts * .7) * .02); return;
        }
        const p = m.userData.ph; m.position.y = WY + (m.userData.k ? -.02 : 0) + Math.sin(ts * 1.1 + p) * .007; m.rotation.x = Math.sin(ts * .9 + p * 1.3) * .03; m.rotation.z = Math.cos(ts * .8 + p) * .03; });
    };
    return g;
  }

  X.MODELS.icereversi = function (live, look, o) {
    const g = board(look, o);
    if (live) return g;
    // the showcase: a game under way — discs round the house, one gliding in from the near side, one sinking off the far edge
    const U = g.userData, put = (c, x, y, h) => { const m = U.piece(c), [a, b] = U.xz(x, y); m.position.set(a, TOP + (h || 0), b); g.add(m); return m; };
    const B = [[3, 3, 2], [4, 3, 1], [3, 4, 1], [4, 4, 2], [2, 3, 1], [5, 4, 1], [4, 2, 2], [3, 5, 2], [2, 2, 2], [5, 5, 1], [6, 3, 2], [1, 5, 1]];
    B.forEach(([c, r, p]) => put(p, c + .5, r + .5));
    put(1, 4.62, 8 + .397);   // the disc waiting at the near edge
    const s = put(2, 6.9, -.25, -.12); s.rotation.x = .5; s.rotation.z = .25; s.userData.shadow.visible = false;   // tipping into the water
    return g;
  };
  X.MODELS.icereversi.LOOKS = LOOKS;
  X.icereversi = { board, rail, LOOKS, K, N, TOP, fx: { FLOW_T, gemBake, bake, sparkMat, mat, geo, hx, mix3, lin } };   // (fx: the palace's parts, models/icereversi-palace.js)
})();
