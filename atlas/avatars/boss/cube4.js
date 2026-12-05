/* アトラモ（ボス）の体 — 立体四目並べ（cube4）。2026-12-05 ゴルフ水準に作り直し（手順は claude/atlamo-howto.md、表は claude/cube4-spec.md「アトラモ」）。
   7体の体はどれもこのゲームの道具そのもの（16本の棒の盤：合板の台・棒・穴あきの玉）。ボスごとに盤の6種の見た目（合板・キャンディ・大理石・
   ネオン・胡桃・アクリル）の1つを使う：
     bead   キューピヨ（Lv.1–2）   穴あきの玉1個（白木）。頭から棒が1本ぬけ出る。R 帽子、SR 合板の台座とスカーフ
     stack  ダンダヌキ（Lv.3–4）   1本の棒に4段の玉（キャンディ：いちごとミントの玉＝お団子）。R 信楽たぬきの笠、SR 腹巻きと通い帳
     slant  ナナメジカ（Lv.5–6）   段をまたいで斜めに並ぶ4つの玉と金の斜めの棒（大理石：翡翠とオニキス）、金の棒の角。R ティアラ、SR マント
     reach  リーチーター（Lv.7–8） 横に3つ並んだ玉と、光る空きのマス（ネオン）。R バンダナ、SR ゴーグルとなびくスカーフ
     layer  ツラヌキツネ（Lv.9–10）1段ぶんの4×4の板（胡桃と象牙・紅の玉）を真鍮の棒が貫く。R 真鍮の槍、SR マント
     core   コアラビ（Lv.11）      中心の2×2×2（7本のラインが通る8マス）を閉じこめたアクリルの箱。R 角帽、SR ストールとめがね
     cube   テッセラゴン（Lv.12, UR）盤そのもの：合板の胴、背中に4×4の棒と玉、棒の角、合板の翼。UR は四次元立方体の光の線と金の対角線
   案内役 postmo（ポストモ）：生きた合板の台（16本の短い棒が髪、玉の手）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell: ell0, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn: capeOn0 } = AtlasBoss3D.kit;
  // the six boards of the game (atlas/models/cube4.js): [bead A, bead B], the post, the base
  const LOOK = {
    plywood: { b: [0x1d1b1a, 0xf8f0e0], post: 0xefd6a6, base: 0xd9ae74 },
    candy: { b: [0xff6f8e, 0x5fd8b8], post: 'stripe', base: 0xffd6e8 },
    marble: { b: [0x22b07e, 0x1c1c24], post: 'gold', base: 0xf2f0ea },
    neon: { b: [0x2ef3ff, 0xff3fd2], post: 0x2a2a34, base: 0x15151c, glow: 1 },
    walnut: { b: [0xf4ead2, 0xc0213a], post: 'brass', base: 0x6a4028 },
    acrylic: { b: [0xe8304a, 0x2f72f0], post: 0xd8dde6, base: 0xf6f8fa, glass: 1 },
  };
  const tex = (key, w, h, draw) => K.X.canvasTex(key, w, h, draw);
  // birch plywood: the layered edge (thin light and dark bands), the face a pale grain
  const plyEdge = () => M({ map: tex('c4b-plyedge', 128, 128, (x, W, H) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#c99a5e' : '#ecc994'; x.fillRect(0, i * H / 16, W, H / 16 + 1); } x.fillStyle = 'rgba(120,80,40,.25)'; for (let i = 0; i < 16; i += 2) x.fillRect(0, i * H / 16, W, 1.5); }), roughness: .6 });
  const plyTop = () => M({ map: tex('c4b-plytop', 128, 128, (x, W) => { x.fillStyle = '#e4bd84'; x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(170,120,70,.35)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 8 + i * 14); x.bezierCurveTo(W * .3, 2 + i * 14, W * .6, 16 + i * 14, W, 6 + i * 14); x.stroke(); } }), roughness: .6 });
  const stripeM = () => M({ map: tex('c4b-stripe', 64, 64, (x, W) => { x.fillStyle = '#fff6fa'; x.fillRect(0, 0, W, W); x.fillStyle = '#ff6f8e'; for (let i = -W; i < W * 2; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, 0); x.lineTo(i + 8 + W, W); x.lineTo(i + W, W); x.fill(); } }), roughness: .4 });
  const plyBox = (g, w, h, d, p, L) => { const e = plyEdge(), t = plyTop(); return put(g, mesh(new T.BoxGeometry(w, h, d), [e, e, t, t, e, e]), p); };
  const postM = (lk, L) => { const k = LOOK[lk].post; if (L || k === 'gold') return goldM(); if (k === 'brass') return fixed(0xd2a64c, { rough: .3 }); if (k === 'stripe') return stripeM(); return fixed(k, { rough: lk === 'acrylic' ? .2 : .45 }); };
  const beadM = (lk, i, L) => { const c = LOOK[lk].b[i];
    if (lk === 'neon') { const m = fixed(i ? 0xb0107e : 0x0aa8c0, { rough: .25 }); if (m.emissive) { m.emissive.set(c); m.emissiveIntensity = .32; } return m; }
    if (lk === 'acrylic' || lk === 'marble') return fixed(c, { rough: .22, rim: .3 });
    return pl(c, { rough: .5 }); };
  // a bead with its hole (r across, a little squashed), centre p; returns the mesh
  const bead = (g, r, m, p, hole = true) => { const b = blob(g, m, p, [r, r * .86, r]); if (hole) { const h = put(g, cyl(r * .22, r * .22, .01, fixed(0x2a2018)), [p[0], p[1] + r * .86 - .002, p[2]]); noShadow(h); } return b; };
  const post = (g, m, a, b, r = .03) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const LADDER = { 1: { col: 0x40b8f0, mix: .72, pat: 'acrylic', rough: .08, cc: 1 }, 2: { col: 0x3a4250, mix: 1, pat: 'brushed', rough: .25, cc: .8, sheen: 0xffffff }, 3: { col: 0x2a3aa8, mix: .9, pat: 'jewel', rough: .15, cc: 1, sheen: 0xfff0c0, gems: [0xd8283c, 0x2a6ad8, 0x2ac87a] } }   // plastic → acrylic → brushed metal → royal-blue anodised metal set with square-cut stones;
  // Lv = the game tool's own material, climbing that game's historical materials (2026-12-05, LADDER above): only the tool parts change —
  // heads, ears and faces (anything inside a creature head), hats, held tools and decals keep theirs; the game's patterns (decals) stay on top.
  const HEAD_MAT = false;
  const FACES = [];   // faces drawn on the tool: [centre, normal, gap, first child, last child] — their spot keeps its own colour when the tool darkens
  const face = (g, surf, o = {}) => { const n0 = g.children.length, c = surf(0, (o.v || 0) - (o.gap || .3) * .3), r = face0(g, surf, o); FACES.push([c.p.clone(), c.n.clone(), o.gap || .3, n0, g.children.length, o.er || .1]); return r; };
  const HEADS = [];
  const ell = (c, r) => { HEADS.push([c.clone ? c.clone() : V3(...c), Array.isArray(r) ? r : [r, r, r]]); return ell0(c, r); };
  const PAT = {
    crackle(x, W) { x.strokeStyle = 'rgba(20,40,40,.35)'; x.lineWidth = 1; for (let i = 0; i < 26; i++) { let px = (i * 53) % W, py = (i * 31) % W; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += Math.sin(i * 7 + k) * 18; py += Math.cos(i * 3 + k) * 18; x.lineTo(px, py); } x.stroke(); } },
    glaze(x, W) { const gr = x.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,40,.25)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc((i * 37) % W, (i * 59) % W, 1.2, 0, 7); x.fill(); } },
    lapisgold(x, W) { for (let i = 0; i < 70; i++) { x.fillStyle = i % 3 ? 'rgba(255,214,90,.9)' : 'rgba(220,230,255,.6)'; x.beginPath(); x.arc((i * 47) % W, (i * 71) % W, 1 + (i % 3) * .6, 0, 7); x.fill(); } x.fillStyle = '#e8b830'; [0, W / 2].forEach(y => x.fillRect(0, y + 28, W, 5)); },
    fiber(x, W) { for (let i = 0; i < 60; i++) { x.strokeStyle = i % 2 ? 'rgba(90,60,30,.35)' : 'rgba(255,240,210,.35)'; x.lineWidth = 1 + (i % 3); x.beginPath(); const y = (i * 23) % W; x.moveTo(0, y); x.bezierCurveTo(W * .3, y + 6, W * .6, y - 6, W, y + 3); x.stroke(); } },
    jade(x, W) { for (let i = 0; i < 18; i++) { const gr = x.createRadialGradient((i * 41) % W, (i * 67) % W, 2, (i * 41) % W, (i * 67) % W, 26); gr.addColorStop(0, i % 2 ? 'rgba(220,255,230,.45)' : 'rgba(10,70,40,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); } },
    mosaic(x, W) { x.fillStyle = '#d8a020'; x.fillRect(0, 0, W, W); const cols = ['#2ab0b8', '#1e8a9a', '#46c8c0', '#2a9a6a', '#c83a2a']; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { x.fillStyle = cols[(i * 3 + j * 5 + (i * j) % 3) % (i % 7 === 3 && j % 4 === 1 ? 5 : 4)]; const px = i * 14.2 + (j % 2) * 4, py = j * 14.2; x.beginPath(); x.moveTo(px + 1.5, py + 1); x.lineTo(px + 13, py + 2); x.lineTo(px + 12, py + 13); x.lineTo(px + 1, py + 12); x.fill(); } },
    carved(x, W) { PAT.grain(x, W); x.strokeStyle = 'rgba(50,25,10,.75)'; x.lineWidth = 3; [[0, 22, W, 22], [0, W - 22, W, W - 22], [22, 0, 22, W], [W - 22, 0, W - 22, W]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }); x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2, 30); x.lineTo(W - 30, W / 2); x.lineTo(W / 2, W - 30); x.lineTo(30, W / 2); x.closePath(); x.stroke(); },
    urushi(x, W) { const gr = x.createLinearGradient(0, 0, W, W); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.4, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); },
    nashiji(x, W) { for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${230 + (i % 3) * 8},${180 + (i % 5) * 10},60,${.55 + (i % 4) * .1})`; x.fillRect((i * 37) % W, (i * 61 + (i >> 3)) % W, 1.6, 1.6); } },
    makie(x, W) { PAT.nashiji(x, W); x.strokeStyle = '#f0c040'; x.lineWidth = 2.6; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= W; i += 3) x.lineTo(i, 30 + k * 36 + Math.sin(i / 9 + k) * 6); x.stroke(); }
      for (let i = 0; i < 7; i++) { const px = 12 + i * 17, py = 18 + (i % 3) * 38; x.fillStyle = ['#1a6ad8', '#22b890', '#c83ac8', '#1aa8e8'][i % 4]; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 7, py + 2); x.lineTo(px + 4, py + 8); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(px + 2, py + 2, 2, 1.2); } },
    stone(x, W) { for (let i = 0; i < 400; i++) { x.fillStyle = i % 2 ? 'rgba(40,40,40,.18)' : 'rgba(255,255,255,.2)'; x.fillRect((i * 29) % W, (i * 53 + (i >> 4)) % W, 2, 2); } },
    marble(x, W) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { x.beginPath(); let y = k * 30; x.moveTo(0, y); for (let i = 0; i <= W; i += 8) x.lineTo(i, y + Math.sin(i / 13 + k * 2) * 10 + i * .25); x.stroke(); } x.strokeStyle = 'rgba(80,20,30,.45)'; x.lineWidth = 1.2; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, k * 37 + 10); for (let i = 0; i <= W; i += 8) x.lineTo(i, k * 37 + 10 + Math.cos(i / 11 + k) * 8 + i * .2); x.stroke(); } },
    goldglass(x, W) { for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(255,214,80,.92)'; const px = (i * 43) % W, py = (i * 29) % W; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 22, py + 4); x.lineTo(px + 18, py + 20); x.lineTo(px + 2, py + 16); x.fill(); x.strokeStyle = 'rgba(120,70,10,.6)'; x.stroke(); }
      const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.3)'); gr.addColorStop(.55, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); },
    grain(x, W) { for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? 'rgba(60,30,10,.35)' : 'rgba(255,220,170,.18)'; x.lineWidth = 1.5; x.beginPath(); const u = (i * 5) % W; x.moveTo(u, 0); x.bezierCurveTo(u + 9, W * .3, u - 9, W * .6, u + 4, W); x.stroke(); } },
    silver(x, W) { PAT.grain(x, W); x.strokeStyle = '#eef2f8'; x.lineWidth = 3; [[0, 22, W, 22], [0, W - 22, W, W - 22], [22, 0, 22, W], [W - 22, 0, W - 22, W]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
      x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2, 30); x.lineTo(W - 30, W / 2); x.lineTo(W / 2, W - 30); x.lineTo(30, W / 2); x.closePath(); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(W / 2, W / 2, 5, 0, 7); x.fill(); },
    clay(x, W) { for (let i = 0; i < 300; i++) { x.fillStyle = i % 3 ? 'rgba(90,40,20,.18)' : 'rgba(255,230,200,.2)'; x.beginPath(); x.arc((i * 31) % W, (i * 57 + (i >> 4)) % W, .9 + (i % 2), 0, 7); x.fill(); } },
    tile(x, W) { PAT.glaze(x, W); x.strokeStyle = 'rgba(250,246,236,.9)'; x.lineWidth = 3; for (let i = 0; i <= W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
      x.strokeStyle = 'rgba(30,110,90,.7)'; x.lineWidth = 2; for (let i = 0; i < W; i += 32) for (let j = 0; j < W; j += 32) x.strokeRect(i + 6, j + 6, 20, 20); },
    azulejo(x, W) { x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, W, W); x.strokeStyle = '#1e48a8'; x.fillStyle = '#1e48a8'; x.lineWidth = 2.4;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = 32 + i * 64, cy = 32 + j * 64; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 9, 3.5, a, 0, 7); x.fill(); } x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fillStyle = '#f0e0b0'; x.fill(); x.fillStyle = '#1e48a8'; x.strokeRect(cx - 30, cy - 30, 60, 60); }
      x.strokeStyle = '#1e48a8'; x.lineWidth = 2; for (let i = 0; i <= W; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } },
    leather(x, W) { for (let i = 0; i < 500; i++) { x.fillStyle = i % 2 ? 'rgba(30,15,5,.16)' : 'rgba(255,220,180,.1)'; x.fillRect((i * 23) % W, (i * 41 + (i >> 5)) % W, 2, 1.4); } x.strokeStyle = 'rgba(250,236,200,.85)'; x.setLineDash([5, 4]); x.lineWidth = 1.6; [10, W - 10].forEach(y => { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }); x.setLineDash([]); },
    silverrim(x, W) { PAT.leather(x, W); [[0, 0], [0, W - 18]].forEach(([a, y]) => { const gr = x.createLinearGradient(0, y, 0, y + 18); gr.addColorStop(0, '#9aa4b0'); gr.addColorStop(.5, '#f4f8fc'); gr.addColorStop(1, '#8a94a0'); x.fillStyle = gr; x.fillRect(0, y, W, 18); });
      x.fillStyle = '#5a6470'; for (let i = 6; i < W; i += 16) { x.beginPath(); x.arc(i, 9, 2, 0, 7); x.fill(); x.beginPath(); x.arc(i, W - 9, 2, 0, 7); x.fill(); } },
    filigree(x, W) { PAT.leather(x, W); x.strokeStyle = '#f0c040'; x.lineWidth = 1.4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = 16 + i * 32, cy = 16 + j * 32; x.beginPath(); for (let a = 0; a < 12; a += .25) x.lineTo(cx + Math.cos(a) * a * 1.1, cy + Math.sin(a) * a * 1.1); x.stroke(); }
      const gr = x.createLinearGradient(0, 0, 0, 16); gr.addColorStop(0, '#b07a10'); gr.addColorStop(.5, '#ffe080'); gr.addColorStop(1, '#a06a08'); x.fillStyle = gr; x.fillRect(0, 0, W, 14); x.fillRect(0, W - 14, W, 14); },
    acrylic(x, W) { const gr = x.createLinearGradient(0, 0, W, W); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.25, 'rgba(255,255,255,.05)'); gr.addColorStop(.7, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.4)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, 0, W, 4); x.fillRect(0, 0, 4, W); },
    brushed(x, W) { for (let i = 0; i < W; i++) { x.fillStyle = `rgba(${i % 3 ? 255 : 30},${i % 3 ? 255 : 30},${i % 3 ? 255 : 30},${.06 + (i * 7 % 5) * .02})`; x.fillRect(0, i, W, 1); } const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,.2)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); },
    jewel(x, W) { PAT.brushed(x, W); const cols = ['#d8283c', '#2a6ad8', '#2ac87a', '#e8c020']; for (let i = 0; i < 8; i++) [[i * 16 + 3, 3], [i * 16 + 3, W - 13], [3, i * 16 + 3], [W - 13, i * 16 + 3]].forEach(([px, py], k) => { x.fillStyle = cols[(i + k) % 4]; x.fillRect(px, py, 10, 10); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(px + 2, py + 2, 3, 3); }); },   // platinum set with a ring of square-cut stones
  };
  const gradeTex = (key, base, hex, st) => K.X.canvasTex('atl-' + key + '-' + st.pat + st.col.toString(16), 128, 128, (x, W) => {
    const a = new T.Color(hex), b = new T.Color(st.col); a.lerp(b, st.mix);
    if (base && st.mix < .7) { x.drawImage(base, 0, 0, W, W); x.globalAlpha = st.mix; x.fillStyle = '#' + b.getHexString(); x.fillRect(0, 0, W, W); x.globalAlpha = 1; } else { x.fillStyle = '#' + a.getHexString(); x.fillRect(0, 0, W, W); }
    PAT[st.pat](x, W);
  });
  // the patterned face's frame in this game's form: the edge of a 4×4×4 cube seen from the front — a thin rim with a small cube at each corner standing forward
  const FRAME = (g, p, w, h, fm, t, tier) => {
    [[0, h / 2 + t / 2, w + 2 * t, t * .5], [0, -h / 2 - t / 2, w + 2 * t, t * .5], [-w / 2 - t / 2, 0, t * .5, h], [w / 2 + t / 2, 0, t * .5, h]].forEach(([x, y, bw, bh]) => K.sq(g, fm, [p.x + x, p.y + y, p.z + t * .2], [bw, bh, t * .4], .2));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => K.sq(g, fm, [p.x + a * (w / 2 + t / 2), p.y + b * (h / 2 + t / 2), p.z + t * .6], [t * 1.6, t * 1.6, t * 1.6], .25)); };
  // the game's own pieces set out at the feet, more of them each Lv (3 / 5 / 7), the later ones in the Lv's material — for the bodies whose steps read weakly at small size
  const WEAKP = new Set(["bead", "stack", "slant", "reach", "layer", "core"]), PCOL = [0xff3a6a, 0x3a8aff, 0xf6f8fa];
  const pieces = (g, tier) => { const n = [0, 3, 5, 7][tier]; for (let i = 0; i < n; i++) { const a = Math.PI * (.12 + i / 6 * .76), x = Math.cos(a) * 1.0, z = .3 + Math.sin(a) * .5;
      const col = tier >= 2 && i % 2 === 0 ? LADDER[tier].col : PCOL[i % PCOL.length], m = fixed(col, { rough: tier >= 2 ? .15 : .35 });
      blob(g, m, [x, .1, z], .1); } };
  // SR and up move away from the tool's own N colour: the same historical material, its lightness pushed to the far side (a dark tool gets the light
  // grade of it, a light tool the deep one), so a higher Lv never drifts back towards N
  const away = (st, hex, tier) => { if (tier < 2) return st; const b = new T.Color(hex), hb = {}, c = new T.Color(st.col), hc = {}; b.getHSL(hb); c.getHSL(hc);
    const l = hb.l < .32 ? Math.max(hc.l, .5 + (tier - 2) * .08) : hb.l > .62 ? Math.min(hc.l, .3 - (tier - 2) * .06) : hc.l; if (Math.abs(l - hc.l) < .01) return st; c.setHSL(hc.h, Math.max(hc.s, .35), l); return Object.assign({}, st, { col: c.getHex() }); };
  const grade = (g, tier) => {
    if (tier < 1) return; const st = LADDER[Math.min(3, tier)], all = [];
    const walk = o => { if (o.userData.acc || o.userData.fx) return; if (o.isMesh && !/Plane|Circle|Shape/.test(o.geometry.type)) all.push(o); o.children.forEach(walk); };
    g.children.forEach(walk); g.updateMatrixWorld(true);
    const rad = o => { o.geometry.computeBoundingSphere(); const s = new T.Vector3(); o.getWorldScale(s); return o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z); };
    const heads = HEADS.filter(([c, r]) => Math.max(...r) < .56);   // creature heads (a face painted on a big tool body is the tool; cube4 heads are its own beads)
    const inHead = o => { const p = new T.Vector3().setFromMatrixPosition(o.matrixWorld); return heads.some(([c, r]) => ((p.x - c.x) / (r[0] * 1.7)) ** 2 + ((p.y - c.y) / (r[1] * 1.7)) ** 2 + ((p.z - c.z) / (r[2] * 1.7)) ** 2 < 1); };
    const ok = m => m && (!m.transparent || m.opacity > .05) &&   /* cube4: its glass and acrylic parts are the tool */ !(m.userData && (m.userData.hex === 0xffd65a || m.userData.hex === INK));
    const keyOf = m => m.map ? 'm' + m.map.uuid : (m.userData && m.userData.hex != null ? 'h' + m.userData.hex : 'c' + m.color.getHexString() + (m.emissive ? m.emissive.getHexString() : ''));
    const faceOn = o => o.geometry.type === 'SphereGeometry' && FACES.some(([c]) => new T.Box3().setFromObject(o).expandByScalar(.04).containsPoint(c));   // cube4: a bead carrying a face is the creature's head
    const tool = all.filter(o => !(inHead(o) && rad(o) < .6) && !faceOn(o) && rad(o) > .05), area = {}, rep = {};
    tool.forEach(o => { const ms = Array.isArray(o.material) ? o.material : [o.material], r = rad(o); ms.forEach(m => { if (!ok(m)) return; const k = keyOf(m); area[k] = (area[k] || 0) + Math.min(r, .6) ** 2 / ms.length; if (!rep[k] || r > rep[k][1]) rep[k] = [o, r]; }); });
    if (HEAD_MAT) { const ha = {}; all.filter(o => inHead(o)).forEach(o => { const ms = Array.isArray(o.material) ? o.material : [o.material], r = rad(o); ms.forEach(m => { if (ok(m)) ha[keyOf(m)] = (ha[keyOf(m)] || 0) + r * r; }); });
      Object.keys(area).forEach(k => { if ((ha[k] || 0) > area[k] * .3) delete area[k]; }); }   // the creature's own skin (head, and the arms and tail of the same skin) stays
    const amax = Math.max(0, ...Object.values(area)), big = k => k[0] === 'm' && area[k] >= amax * .2; const keys = Object.keys(area).sort((a, b) => (big(b) - big(a)) || area[b] - area[a]); if (!keys.length) return;   // cube4: the plywood / acrylic of the cube itself first, before the many beads
    const chosen = keys.filter((k, i) => i < 3 && area[k] >= area[keys[0]] * .3), made = {};
    const upgrade = m0 => { const k = keyOf(m0); if (!ok(m0) || !chosen.includes(k)) return m0; if (made[k]) return made[k];
      const hex = m0.userData && m0.userData.hex != null ? m0.userData.hex : m0.color.clone().convertLinearToSRGB().getHex(), img = m0.map && m0.map.image && m0.map.image.width > 16 ? m0.map.image : null;
      const m = m0.clone(); m.userData = Object.assign({}, m0.userData); m.onBeforeCompile = m0.onBeforeCompile; m.map = gradeTex(k.replace(/[^a-z0-9]/gi, '').slice(0, 14), img, hex, away(st, hex, tier)); if (m.bumpMap) m.bumpMap = m.map; m.color.set(0xffffff);
      if (m.emissive && m.emissive.getHex() !== 0) { m.emissiveMap = m.map; if (tier >= 2) m.emissiveIntensity = (m0.emissiveIntensity || 1) * .45; }
      if (m0.transparent) m.opacity = Math.min(.75, m0.opacity + .25 + tier * .14);   // the clear box takes on the tint of each grade
      m.roughness = st.rough; if ('clearcoat' in m) { m.clearcoat = st.cc || 0; m.clearcoatRoughness = .08; } if ('sheen' in m && m.sheenColor && st.sheen) { m.sheen = 1; m.sheenColor.set(st.sheen); }
      if (m.userData.u && m.userData.u.uRim) m.userData.u.uRim.value = st.rim == null ? .16 : st.rim;
      m.needsUpdate = true; return made[k] = m; };
    const orig = new Map(); tool.forEach(o => { const m0 = o.material; o.material = Array.isArray(m0) ? m0.map(upgrade) : upgrade(m0); if (o.material !== m0) orig.set(o, m0); });
    const lum = h => { const c = new T.Color(h); return c.r * .3 + c.g * .59 + c.b * .11; }, newL = lum(st.col) * st.mix + .5 * (1 - st.mix);
    const on0 = c => { let L0 = null; orig.forEach((m0, o) => { if (L0 != null || Array.isArray(m0)) return; if (new T.Box3().setFromObject(o).expandByScalar(.06).containsPoint(c)) L0 = m0.userData && m0.userData.hex != null ? lum(m0.userData.hex) : m0.color.r * .3 + m0.color.g * .59 + m0.color.b * .11; }); return L0 != null && L0 > newL + .08; };   // only where the grade would darken the face
    FACES.forEach(([c0, n, gap, a0, a1, er]) => { let c = c0;   // a face painted on a graded part: a plate of the part's own first material under it, the face lifted onto the plate
      if (a1 <= a0) return; if (!on0(c)) return; const fb = new T.Box3(); for (let i = a0; i < a1; i++) g.children[i].traverse(q => { if (q.isMesh && !(q.material && q.material.transparent)) fb.expandByObject(q); }); if (fb.isEmpty()) return; /* eyes and mouth, not the blush decals */ c = fb.getCenter(new T.Vector3()); const fs = fb.getSize(new T.Vector3());
      let on = null; orig.forEach((m0, o) => { if (on || Array.isArray(m0)) return; const bb = new T.Box3().setFromObject(o).expandByScalar(.06); if (bb.containsPoint(c)) on = [o, m0]; }); if (!on) return;
      const lift = .03, pl0 = blob(g, on[1], [c.x + n.x * lift * .5, c.y + n.y * lift * .5, c.z + n.z * lift * .5], [fs.x / 2 + er * 1.6, fs.y / 2 + er * 1.5, lift * .9]); pl0.lookAt(pl0.position.clone().add(n));
      for (let i = a0; i < a1; i++) g.children[i].position.addScaledVector(n, lift); });
    // a face carrying the game's pattern (a decal plane facing the front) gets an edge of the same material: the board's own frame climbs too
    let best = null;
    g.traverse(o => { if (!o.isMesh || o.geometry.type !== 'PlaneGeometry' || o.userData.fx) return; let q = o.parent, acc = false; while (q) { if (q.userData && q.userData.acc) acc = true; q = q.parent; } if (acc) return;
      const n = V3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion())); if (n.z < .8) return; const s = new T.Vector3(); o.getWorldScale(s);
      const w = o.geometry.parameters.width * s.x, h = o.geometry.parameters.height * s.y; if (w * h > .35 && (!best || w * h > best[1] * best[2])) best = [o, w, h]; });
    if (best && Object.keys(made).length) { const [o, w, h] = best, p = new T.Vector3().setFromMatrixPosition(o.matrixWorld), t = .09 + tier * .045; FRAME(g, p, w, h, Object.values(made)[0], t, tier); }
    if (false && tier >= 3 && st.gems) {   // (review: identical studs on every boss read as a shared add-on) the treasure's own stones, set in gold on the front of the tool
      const big = rep[chosen[0]][0], P = big.geometry.attributes.position, N = big.geometry.attributes.normal; if (!N) return; const nm = new T.Matrix3().getNormalMatrix(big.matrixWorld), cand = [];
      for (let i = 0; i < P.count; i += 5) { const n = V3(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); if (n.z > .8) cand.push([V3(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(big.matrixWorld), n]); }
      const pick = []; cand.sort((a, b) => b[0].y - a[0].y || a[0].x - b[0].x); for (const cn of cand) { if (inHead({ matrixWorld: new T.Matrix4().makeTranslation(cn[0].x, cn[0].y, cn[0].z) })) continue; if (pick.every(p => p[0].distanceTo(cn[0]) > .34)) pick.push(cn); if (pick.length >= 4) break; }
      pick.forEach(([p, n], i) => { blob(g, gemM(st.gems[i % st.gems.length]), [p.x + n.x * .03, p.y + n.y * .03, p.z + n.z * .03], .06); const rim = put(g, tor(.066, .018, st.setting === 'silver' ? fixed(0xe8eef4, { rough: .2 }) : goldM()), [p.x + n.x * .02, p.y + n.y * .02, p.z + n.z * .02]); rim.lookAt(rim.position.clone().add(n)); });
    }
  };



  // (2026-12-05 review) the kit's generic hats read as add-ons: only this game's own headgear stays; the Lv is carried by the tool's material
  const capeOn = () => {};   // (review) capes are generic costume
  const GENERIC_HAT = new Set(['cap', 'straw', 'crown', 'turban', 'tiara', 'mortar', 'bigcrown', 'bandana', 'helmet', 'beret', 'tophat', 'wizard', 'hood']);
  const hat = (g, kind, hc, L, p, s = .8, rx = -.08, rz = 0) => { if (GENERIC_HAT.has(kind)) return new T.Group(); const hg = new T.Group(); HATS[kind](hg, hc, L); hg.userData.acc = true; hg.scale.setScalar(s * 1.2); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const scarf = (g, col, y, R = .42, L) => { const sm = pl(col); put(g, tor(R, .09, sm), [0, y, .02], [Math.PI / 2 - .1, 0, 0]); blob(g, sm, [.2, y - .24, R * .92], [.08, .2, .05], [0, 0, .25]); if (L) blob(g, goldM(), [0, y - .02, R + .08], [.08, .08, .04]); };
  // ゲーム専用の帽子：信楽たぬきの笠（ダンダヌキ）・ゴーグル付きの帽子（リーチーター）
  HATS.c4kasa = (g, c, L) => { const m = pl(c[0] || 0xd8b070, { rough: .9 }); put(g, cone(.78, .36, m, 40), [0, .18, 0]); put(g, tor(.6, .04, pl(c[1] || 0x8a4a2a)), [0, .08, 0], [Math.PI / 2, 0, 0]); };
  // the won diagonal (four glowing gold beads) and the tesseract (a cube in a cube, glowing lines) for the top boss
  const glowM = (hex, k = .8) => { const m = fixed(hex, { rough: .2 }); if (m.emissive) { m.emissive.set(hex); m.emissiveIntensity = k; } return m; };
  const tesseract = (g, c, s) => { const lm = glowM(0x9fe8ff, .9), n0 = g.children.length, P = [];
    [s * .5].forEach(r => { for (let i = 0; i < 8; i++) P.push([c[0] + (i & 1 ? r : -r), c[1] + (i & 2 ? r : -r), c[2] + (i & 4 ? r : -r) * .7]); });
    const E = []; for (let i = 0; i < 8; i++) for (let b = 1; b < 8; b <<= 1) if (!(i & b)) E.push([i, i | b]);   // (2026-12-05) only the inner cube: the outer frame and its struts cluttered the UR
    E.forEach(([a, b]) => { const o = post(g, lm, P[a], P[b], .012); noShadow(o); });
    g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };

  function body(sp, tier) {
    HEADS.length = 0; FACES.length = 0;
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'bead') {
      // キューピヨ: one white-wood bead with a face, a birch dowel through it (sticking out of the top like a chick's tuft, a black bead on it)
      const lk = 'plywood', B = beadM(lk, 1), PM = postM(lk, L), hc = V3(0, .9, 0), r = .74;
      if (R2) { plyBox(g, 1.3, .14, 1.1, [0, .07, 0], L); }
      const y0 = R2 ? .14 : 0;
      hc.y += y0; bead(g, r, B, [0, hc.y, 0], false);
      post(g, PM, [0, hc.y + .3, 0], [0, hc.y + 1.06, 0], .04);
      bead(g, .17, beadM(lk, 0), [0, hc.y + 1.0, 0]);
      put(g, cone(.09, .2, pl(0xff9a3a), 16), [0, hc.y - .08, r * .98], [Math.PI / 2, 0, 0]);   // the beak
      [-1, 1].forEach(s => { blob(g, beadM(lk, 0), [s * .74, hc.y - .1, .05], [.12, .22, .16], [0, 0, s * .5]);   // little black-bead wings
        blob(g, pl(0xffa94a), [s * .26, y0 + .07, .2], [.15, .07, .2]); });
      eyes = face(g, ell(hc, [r, r * .86, r]), { er: .1, gap: .27, v: .12, mouth: 'none', by: .14, bx: .14 });
      if (R1) hat(g, 'cap', m.hc || [0x6a2c91, 0xffffff], L, [0, hc.y + .5, -.04], .82, -.12);
      if (R2) scarf(g, m.sc || c[2], hc.y - .52, .42, L);
      held = PROPS.piece ? null : null;
      head = [1.1, .8, .1]; top = [0, hc.y + 1.3, 0, 0];
    } else if (k === 'stack') {
      // ダンダヌキ: one striped candy post with four beads on it — strawberry, mint, strawberry and the head (mint): a skewer of dango
      const lk = 'candy', A = beadM(lk, 0), Bm = beadM(lk, 1), PM = postM(lk, L);
      post(g, PM, [0, 0, 0], [0, 2.62, 0], .045);
      put(g, cyl(.32, .36, .08, pl(LOOK[lk].base), 24), [0, .04, 0]);
      const ys = [.46, 1.0, 1.52], rs = [.46, .5, .48];
      ys.forEach((y, i) => bead(g, rs[i], i % 2 ? Bm : A, [0, y, 0]));
      const hc = V3(0, 2.1, 0), r = .58; bead(g, r, Bm, [0, hc.y, 0]);
      // the tanuki: round ears, the dark mask round the eyes, a pale belly on the middle bead, a striped bushy tail
      const brown = pl(0x8a5a3a), dark = pl(0x4a3020);
      [-1, 1].forEach(s => { blob(g, brown, [s * .42, hc.y + .44, -.06], [.16, .16, .1]); blob(g, pl(0xffc8d0), [s * .42, hc.y + .44, -.01], [.09, .09, .05]); });
      const hs = ell(hc, [r, r * .86, r]);
      [-1, 1].forEach(s => { const p = hs(s * .25, .02); blob(g, dark, [p.p.x, p.p.y, p.p.z - .03], [.17, .14, .08], [0, 0, s * .3]); });
      { const p = V3(0, 1.0, .44); blob(g, pl(0xfff4e6), [0, 1.0, .3], [.3, .3, .22]); }
      [0, 1, 2].forEach(i => blob(g, i % 2 ? dark : brown, [.4 + i * .08, .5 + i * .14, -.42 - i * .04], [.2 - i * .02, .18, .2]));
      [-1, 1].forEach(s => { blob(g, Bm, [s * .5, 1.5, .1], [.1, .18, .1], [0, 0, s * .6]); blob(g, A, [s * .22, .1, .28], [.14, .08, .18]); });
      eyes = face(g, hs, { er: .085, gap: .25, v: .02, mouth: 'smile', mw: .08, by: .12, bx: .14 });
      blob(g, fixed(INK, { rough: .45 }), [0, hc.y - .1, r * .97], [.07, .05, .04]);
      if (R1) hat(g, 'c4kasa', m.hc || [0xd8b070, 0x8a4a2a], L, [0, hc.y + .44, -.02], .92);
      if (R2) { put(g, tor(.5, .09, pl(0xe8304a)), [0, 1.0, 0], [Math.PI / 2, 0, 0]);   // the haramaki
        const bk = new T.Group(); K.sq(bk, pl(0x2a3a7a), [0, 0, 0], [.34, .44, .1], .3); K.sq(bk, fixed(0xfff8e8), [.02, 0, 0], [.3, .4, .08], .3); bk.position.set(-.62, 1.2, .3); bk.rotation.set(0, .3, .2); g.add(bk); }
      head = [1.1, .8, .1]; top = [0, 2.9, 0, 0];
    } else if (k === 'slant') {
      // ナナメジカ: four beads in a slanting line across the layers (onyx, jade, onyx and the jade head) on a gold rod — the deer's long neck;
      // gold-dowel antlers with jade tips, four gold legs
      const lk = 'marble', J = beadM(lk, 0), O = beadM(lk, 1), PM = postM(lk, true);
      const P = t => [-.5 + t * .62, .82 + t * 1.12, -.28 + t * .42];
      post(g, PM, P(-.12), P(1.08), .032);
      [[0, .34, O], [.36, .38, J], [.68, .38, O]].forEach(([t, r, mm]) => bead(g, r, mm, P(t), false));
      const hp = P(1), hc = V3(...hp), r = .52; bead(g, r, J, hp, false);
      [[-.62, .0, -.4], [-.34, .0, -.12], [.06, .0, -.1], [.34, .0, .16]].forEach(([x0, , z0], i) => { const top_ = i < 2 ? P(.02) : P(.62); post(g, PM, [x0, .06, z0], [top_[0] + x0 * .15, top_[1] - .18, top_[2] + z0 * .15], .05); put(g, cyl(.07, .08, .12, fixed(0x1c1c24, { rough: .4 }), 12), [x0, .06, z0]); });
      const spotW = fixed(0xf6fff8, { rough: .5 }); [[.36, .3, .26], [.36, -.1, .34], [.36, .18, -.2], [0, .2, .26], [0, -.1, .3], [.68, .28, .22]].forEach(([t, dy, dz]) => { const q = P(t); blob(g, spotW, [q[0] + .06, q[1] + dy, q[2] + dz], [.06, .05, .04]); });
      [-1, 1].forEach(s => { post(g, PM, [hc.x + s * .2, hc.y + .36, hc.z - .1], [hc.x + s * .5, hc.y + .9, hc.z - .2], .028); post(g, PM, [hc.x + s * .38, hc.y + .66, hc.z - .15], [hc.x + s * .2, hc.y + 1.0, hc.z - .22], .022);
        bead(g, .07, J, [hc.x + s * .5, hc.y + .92, hc.z - .2], false); bead(g, .06, J, [hc.x + s * .2, hc.y + 1.02, hc.z - .22], false);
        blob(g, J, [hc.x + s * .52, hc.y + .22, hc.z - .06], [.22, .1, .08], [0, 0, s * .45]); blob(g, pl(0xffd0dc), [hc.x + s * .52, hc.y + .22, hc.z - .01], [.14, .05, .04], [0, 0, s * .45]); });
      blob(g, pl(0xfff4e6), [P(-.06)[0], P(-.06)[1] + .05, P(-.06)[2] - .2], [.12, .14, .1]);   // the white tail
      const hs = ell(hc, [r, r * .86, r]);
      eyes = face(g, hs, { er: .09, gap: .22, v: .02, eyes: 'bead', mouth: 'smile', mw: .07, by: .12, bx: .13 });
      blob(g, fixed(INK, { rough: .45 }), [hc.x, hc.y - .12, hc.z + r * .96], [.06, .045, .04]);
      [-1, 1].forEach(s => { const p = hs(s * .3, .14); const l = mesh(new T.CylinderGeometry(.008, .008, .07, 5), fixed(INK)); l.position.copy(p.p).addScaledVector(p.n, .01); l.rotation.z = s * .9; g.add(l); });
      if (R1) hat(g, 'tiara', m.hc || [0xffd65a], L, [hc.x, hc.y + .4, hc.z - .02], .75, -.15);
      if (R2) { capeOn(g, pl(m.cape || 0x6a2c91)); put(g, tor(.3, .05, pl(0xffd65a)), [P(.7)[0], P(.7)[1] + .1, P(.7)[2]], [Math.PI / 2 - .4, 0, 0]); }
      head = [1.1, .8, .1]; top = [hc.x, hc.y + 1.1, hc.z, 0];
    } else if (k === 'reach') {
      // リーチーター: three magenta neon beads in a row (the cheetah's body and head) and the fourth place of the line still empty, a glowing
      // cyan ring in front of its nose (the threat); black-glass posts for legs, spots, the cheetah's tear lines, a ringed tail
      const lk = 'neon', Mg = beadM(lk, 1), Cy = beadM(lk, 0), PM = postM(lk, false), dir = [1, .12, .1];
      const at = i => [-.62 + i * .5, .78 + i * .06, -.06 + i * .05];
      post(g, fixed(0x6a6a7a, { rough: .3 }), at(-.4), at(2.5), .025);
      [0, 1].forEach(i => bead(g, .38, Mg, at(i), false));
      const hp = at(2), hc = V3(hp[0] + .08, hp[1] + .18, hp[2] + .02), r = .5; bead(g, r, Mg, [hc.x, hc.y, hc.z], false);
      const slot = [hc.x + .5, hc.y - .12, hc.z + .42], ring = glowM(0x2ef3ff, 1); ring.transparent = true; ring.opacity = .9;
      const rg = put(g, tor(.26, .03, ring), slot, [0, .5, 0]); noShadow(rg);
      const gh = blob(g, M({ color: 0x2ef3ff, transparent: true, opacity: .22, roughness: .1, depthWrite: false }), slot, [.24, .21, .24]); noShadow(gh);
      put(g, cyl(.24, .24, .02, glowM(0x2ef3ff, .5), 24), [slot[0], 0.01, slot[2]]);
      post(g, PM, [slot[0], 0, slot[2]], [slot[0], slot[1] + .5, slot[2]], .025);
      const spot = fixed(0x3a1030, { rough: .5 });
      [[0, .2, .3], [0, -.1, .34], [1, .15, .32], [1, .25, -.05], [0, .3, -.1]].forEach(([i, dy, dz]) => blob(g, spot, [at(i)[0] + (dz > 0 ? .05 : -.1), at(i)[1] + dy, at(i)[2] + dz], [.06, .05, .04]));
      [[-.62, -.14], [-.5, .16], [.3, -.12], [.42, .2]].forEach(([x0, z0]) => { post(g, PM, [x0, 0, z0], [x0 * .9, .66, z0 * .4], .035); put(g, cyl(.07, .08, .05, glowM(0x2ef3ff, .7), 12), [x0, .025, z0]); });
      [0, 1, 2, 3, 4].forEach(i => blob(g, i % 2 ? Cy : Mg, [-1.0 - i * .06, .9 + i * .16, -.12 - i * .03], [.09, .09, .09]));
      [-1, 1].forEach(s => { put(g, cone(.11, .2, Mg, 12), [hc.x + s * .3, hc.y + .44, hc.z - .1], [0, 0, -s * .35], [1, 1, .6]); put(g, cone(.06, .11, fixed(0x3a1030), 12), [hc.x + s * .3, hc.y + .43, hc.z - .07], [0, 0, -s * .35], [1, 1, .4]); });
      const hs = ell(hc, [r, r * .86, r]);
      eyes = face(g, hs, { er: .09, gap: .22, v: .06, mouth: 'w', mw: .08, by: .1, bx: .13 });
      [-1, 1].forEach(s => { const p = hs(s * .28, -.1); const l = mesh(new T.CylinderGeometry(.016, .016, .2, 6), fixed(0x2a0a20)); l.position.copy(p.p).addScaledVector(p.n, .01); l.rotation.set(0, 0, s * .25); g.add(l); });
      blob(g, fixed(INK, { rough: .45 }), [hc.x, hc.y - .08, hc.z + r * .97], [.065, .045, .04]);
      brows(g, hs, .22, .26);
      if (R1) { const hb = glowM(0x2ef3ff, .5); put(g, tor(.44, .06, hb), [hc.x, hc.y + .2, hc.z - .02], [Math.PI / 2 - .25, 0, 0]); [-1, 1].forEach(s => blob(g, hb, [hc.x - .5, hc.y + .05 - s * .06, hc.z - .32], [.05, .16, .04], [0, 0, s * .6]));
        [[-.5, .16], [.42, .2]].forEach(([x0, z0]) => put(g, cyl(.065, .065, .09, hb, 12), [x0 * .95, .36, z0 * .7])); }
      if (R2) { const gm = fixed(0x1a1a24, { rough: .3 }); put(g, tor(.5, .035, gm), [hc.x, hc.y + .2, hc.z], [Math.PI / 2 - .1, 0, 0]);
        [-1, 1].forEach(s => { const p = hs(s * .22, .3); const ln = put(g, tor(.1, .03, gm), [p.p.x, p.p.y, p.p.z + .02]); const gl = blob(g, M({ color: 0xff3fd2, transparent: true, opacity: .45, roughness: .1 }), [p.p.x, p.p.y, p.p.z + .02], [.09, .09, .02]); noShadow(gl); });
        const sm = pl(m.sc || 0x2ef3ff); put(g, tor(.3, .07, sm), [at(1)[0] + .2, at(1)[1] + .32, at(1)[2]], [Math.PI / 2, .2, 0]); [0, 1, 2].forEach(i => blob(g, sm, [at(1)[0] - .1 - i * .26, at(1)[1] + .36 + i * .06, at(1)[2] - .1], [.16, .05, .08], [0, 0, .15])); }
      head = [1.2, .9, .1]; top = [hc.x, hc.y + .8, hc.z, 0];
    } else if (k === 'layer') {
      // ツラヌキツネ: one layer of the cube — a walnut 4×4 board standing up, ivory and crimson beads in its holes, pierced by brass posts
      // that come out below as its legs; fox ears at the top corners, the face on an ivory panel, a bushy tail of crimson-tipped walnut
      const lk = 'walnut', WD = pl(LOOK[lk].base, { rough: .55 }), IV = beadM(lk, 0), CR = beadM(lk, 1), PM = postM(lk, L);
      const cy = 1.32, S = [1.36, 1.66, .2]; K.sq(g, WD, [0, cy, 0], S, .22);
      const front = K.sqs(V3(0, cy, 0), S, .22), fz = S[2] / 2;
      K.sq(g, fixed(0xf6ecd8, { rough: .5 }), [0, cy + .4, fz - .02], [.96, .56, .06], .4);
      const grid = [[1, 0, 2, 1], [0, 2, 1, 0], [2, 1, 0, 2], [0, 0, 1, 2]];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = (i - 1.5) * .27, y0 = cy - .1 - j * .26, v = grid[j][i];
        const h = put(g, cyl(.065, .065, .02, fixed(0x2a1a10)), [x0, y0, fz + .005], [Math.PI / 2, 0, 0]); noShadow(h);
        if (v) blob(g, v === 1 ? IV : CR, [x0, y0, fz + .03], [.1, .1, .07]); }
      [-1, 1].forEach(s => { const x0 = s * .135; post(g, PM, [x0, 0, 0], [x0, cy - .2, 0], .035); blob(g, PM, [x0, .04, .02], [.08, .05, .1]); });
      post(g, PM, [0, cy + .7, -.02], [0, cy + 1.08, -.02], .03); blob(g, PM, [0, cy + 1.1, -.02], .06);   // a post piercing out of the top: its finial
      [-1, 1].forEach(s => { const e = put(g, cone(.2, .44, WD, 4), [s * .5, cy + .96, 0], [0, Math.PI / 4, -s * .22], [1, 1, .4]); put(g, cone(.11, .26, fixed(0xf6ecd8), 4), [s * .5, cy + .93, .05], [0, Math.PI / 4, -s * .22], [1, 1, .3]); });
      [0, 1, 2].forEach(i => blob(g, WD, [.62 + i * .12, .55 + i * .2, -.3 - i * .06], [.2 - i * .02, .24, .18], [0, 0, -.4]));
      blob(g, CR, [.92, 1.05, -.42], [.14, .16, .14]);
      [-1, 1].forEach(s => blob(g, WD, [s * .76, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]));
      const fs = (u, v) => { const r0 = front(u, v + .4); r0.p.z = fz + .015; r0.n.set(0, 0, 1); return r0; };
      eyes = face(g, fs, { er: .085, gap: .22, v: 0, mouth: 'smile', mw: .07, by: .1, bx: .14 });
      if (rank >= .55) brows(g, fs, .22, .17);
      if (R1) { const lance = new T.Group(); post(lance, PM, [0, -.9, 0], [0, 1.1, 0], .03); put(lance, cone(.07, .22, PM, 8), [0, 1.2, 0]); bead(lance, .1, CR, [0, .7, 0], false); lance.position.set(-.86, 1.0, .25); lance.rotation.z = .12; g.add(lance); }
      if (R2) { capeOn(g, pl(m.cape || 0x23305a)); const bt = pl(m.cape || 0x23305a); [-1, 1].forEach(s => blob(g, bt, [s * .13, cy + .06, fz + .06], [.13, .08, .05], [0, 0, s * .3])); blob(g, L ? gemM(0xc0213a) : pl(0xc0213a), [0, cy + .06, fz + .09], .05);
        [-1, 1].forEach(s => blob(g, bt, [s * .66, cy + .55, .04], [.14, .1, .14])); }
      head = [1.2, .7, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'core') {
      // コアラビ: the core of the cube — the 2×2×2 middle cells (each on 7 lines) shut in a clear acrylic box on a white plinth: ruby and
      // sapphire glass beads on four chrome posts inside; big round koala ears and nose on the box
      const lk = 'acrylic', PM = postM(lk, L), R_ = beadM(lk, 0), Bl = beadM(lk, 1), cy = 1.08, S = [1.3, 1.24, 1.08];
      K.sq(g, fixed(0xf6f8fa, { rough: .35 }), [0, .12, 0], [1.2, .24, 1.0], .3);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x0 = (i - .5) * .5, z0 = (j - .5) * .42; post(g, PM, [x0, .24, z0], [x0, cy + .5, z0], .025);
        for (let q = 0; q < 2; q++) bead(g, .18, (i + j + q) % 2 ? R_ : Bl, [x0, cy - .2 + q * .38, z0], false); }
      const gm = M({ color: 0xdff2ff, transparent: true, opacity: .2, roughness: .05, depthWrite: false }); const box = K.sq(g, gm, [0, cy, 0], S, .2); noShadow(box);
      const edge = fixed(0xbfe6ff, { rough: .1 }); [-1, 1].forEach(a => [-1, 1].forEach(b => { const e = put(g, cyl(.015, .015, S[1] * .9, edge, 6), [a * S[0] * .47, cy, b * S[2] * .45]); noShadow(e); }));
      const grey = pl(0xa8aeb8), inner = pl(0xf2e2e8);
      [-1, 1].forEach(s => { blob(g, grey, [s * .66, cy + .6, -.05], [.32, .32, .14]); blob(g, inner, [s * .66, cy + .6, .02], [.2, .2, .06]); });
      const fz = S[2] / 2, fs = (u, v) => ({ p: V3(u, cy + .1 + v, fz + .045), n: V3(0, 0, 1) });
      K.sq(g, fixed(0xeef0f4, { rough: .6 }), [0, cy + .14, fz + .02], [.98, .62, .04], .5);
      eyes = face(g, fs, { er: .1, gap: .3, v: .12, mouth: 'none', by: .16, bx: .14 });
      K.sq(g, fixed(0x3a3a46, { rough: .35 }), [0, cy + .06, fz + .07], [.24, .18, .08], .4);
      [-1, 1].forEach(s => { blob(g, grey, [s * .74, cy - .2, .14], [.12, .2, .12], [0, 0, s * .5]); blob(g, grey, [s * .3, .06, .4], [.16, .07, .16]); });
      held = PROPS.book([0, 0, 0x2f72f0]); held.position.set(-.82, .82, .36); held.rotation.set(0, .4, .2);
      if (R1) hat(g, 'mortar', m.hc || [0x2a2a38, 0x2f72f0], L, [0, cy + .66, -.04], .9, -.05);
      if (R2) { const st = pl(0x2f72f0); [-1, 1].forEach(s => K.sq(g, st, [s * .34, cy - .1, fz + .02], [.16, .9, .04], .4)); [-1, 1].forEach(s => put(g, tor(.13, .018, fixed(L ? 0xffd65a : 0x2a2233)), [s * .3, cy + .22, fz + .03])); }
      head = [1.2, .8, .1]; top = [0, cy + 1.0, 0, 0];
    } else if (k === 'cube') {
      // テッセラゴン (UR): the board itself as a dragon — a long plywood body (the base) on four post legs, the 4×4 posts down its back with
      // beads stacked on them (the cube), a big plywood head raised on a neck of beads, post horns, plywood wings, a tail of beads.
      // R a crown, SR a cape, SSR / UR gold posts, the won diagonal glowing gold and the tesseract (a cube in a cube) of light behind
      const lk = 'plywood', PM = postM(lk, L), Bk = beadM(lk, 0), Wt = beadM(lk, 1);
      plyBox(g, 1.5, .5, 1.5, [0, .5, -.35], false);
      [-1, 1].forEach(a => [-1, 1].forEach(b => { post(g, PM, [a * .55, 0, -.35 + b * .52], [a * .55, .3, -.35 + b * .52], .07); blob(g, fixed(0xc99a5e, { rough: .6 }), [a * .55, .04, -.3 + b * .52], [.12, .06, .14]); }));
      const fill = [[1, 2, 1, 2], [2, 1, 1], [1, 2], [2, 1, 2, 1], [1, 2, 1], [2, 2], [1, 1, 2, 2], [2, 1, 2], [1, 2, 2], [2, 2, 1, 1], [1, 1], [2, 1, 1], [2, 1, 2, 1], [1, 2, 2], [2, 1], [1, 2, 1, 2]];
      const win = glowM(0xffd23a, .9);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = (i - 1.5) * .34, z0 = -.35 + (j - 1.5) * .34, ph = 1.05;
        post(g, PM, [x0, .75, z0], [x0, .75 + ph, z0], .024);
        (fill[i * 4 + j] || []).forEach((cc, q) => { const won = L && i === j && q === 3 - j; bead(g, .13, won ? win : cc === 1 ? Bk : Wt, [x0, .87 + q * .23, z0], false); }); }
      [0, 1].forEach(i => bead(g, .26 - i * .02, i ? Wt : Bk, [0, .82 + i * .3, .5 + i * .1], false));
      const hc = V3(0, 1.72, .72), HS = [1.12, .86, .8]; plyBox(g, HS[0], HS[1], HS[2], [0, hc.y, hc.z], L);
      const HM = fixed(0xf6ecd8, { rough: .4 });
      [-1, 1].forEach(s => { const hn = new T.Group(); put(hn, cyl(.07, .1, .36, HM, 12), [0, .18, 0]); put(hn, cone(.07, .3, HM, 12), [0, .5, -.04], [-.3, 0, 0]); hn.position.set(s * .36, hc.y + .4, hc.z - .14); hn.rotation.set(-.45, 0, -s * .45); g.add(hn); });
      [0, 1, 2].forEach(i => put(g, cone(.08, .2, plyTop(), 4), [0, hc.y + .46 - i * .04, hc.z + .16 - i * .26], [-.3, Math.PI / 4, 0]));
      [-1, 1].forEach(s => put(g, cone(.035, .1, fixed(0xffffff), 8), [s * .1, hc.y - .3, hc.z + HS[2] / 2 + .02], [Math.PI, 0, 0]));
      [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2].forEach(i => put(wg, mesh(new T.BoxGeometry(.05, .14, .9 - i * .18), plyEdge()), [0, i * .3, -i * .14], [-.25 + i * .25, 0, 0])); [0, 1, 2].forEach(i => post(wg, PM, [0, 0, .4], [0, i * .3 + .05, -.35 - i * .1], .02)); wg.position.set(s * .86, 1.1, -.4); wg.rotation.set(0, s * .25, s * .7); g.add(wg); });
      [0, 1, 2, 3].forEach(i => bead(g, .22 - i * .035, i % 2 ? Wt : Bk, [.35 + i * .2, .38 + i * .06, -1.15 - i * .14], false));
      const fs = (u, v) => ({ p: V3(u, hc.y + .1 + v, hc.z + HS[2] / 2 + .004), n: V3(0, 0, 1) });
      eyes = face(g, fs, { er: .11, gap: .26, v: .04, mouth: 'open', mw: .1, my: .3, by: .12, bx: .16 }); brows(g, fs, .26, .24);
      if (R1) hat(g, 'crown', m.hc || [0xffd65a], L, [0, hc.y + .43, hc.z - .02], .9, -.06);
      if (R2) { capeOn(g, pl(m.cape || 0x6a2c91)); put(g, tor(.36, .06, pl(0xffd65a)), [0, 1.0, .58], [Math.PI / 2 - .3, 0, 0]); }
      if (L) { tesseract(g, [0, 1.7, -.7], 1.15); }
      head = [1.5, .9, .1]; top = [0, 2.9, 0, 0];
    } else if (k === 'postmo') {
      // ポストモ, the rules guide: a living plywood base — a thick plywood cushion with its layered edge, sixteen short posts on top for hair
      // (beads on some), the face on the front, beads for hands, a bead in each hand
      const cy = .5, S = [1.6, .86, 1.36]; plyBox(g, S[0], S[1], S[2], [0, cy + .06, 0], false);
      const PM = postM('plywood', false), Bk = beadM('plywood', 0), Wt = beadM('plywood', 1);
      const fill = [[1], [], [2, 1], [], [], [2], [], [1], [2], [], [1, 2], [], [], [1], [], [2]];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = (i - 1.5) * .34, z0 = (j - 1.5) * .28; post(g, PM, [x0, cy + .49, z0], [x0, cy + .49 + .5, z0], .024);
        (fill[i * 4 + j] || []).forEach((cc, q) => bead(g, .12, cc === 1 ? Bk : Wt, [x0, cy + .6 + q * .22, z0], false)); }
      const fs = (u, v) => ({ p: V3(u, cy + .06 + v, S[2] / 2 + .004), n: V3(0, 0, 1) });
      eyes = face(g, fs, { er: .1, gap: .3, v: .06, mouth: 'open', mw: .08, my: .2, by: .11, bx: .17 });
      [-1, 1].forEach(s => { bead(g, .2, s < 0 ? Bk : Wt, [s * .98, cy + .1, .3], false); blob(g, fixed(0xc99a5e, { rough: .6 }), [s * .5, .04, .4], [.16, .06, .16]); });
      head = [1.2, .8, .1]; top = [0, 1.9, 0, 0];
    }
    if (WEAKP.has(k)) pieces(g, tier);
    grade(g, tier);
    if (held) g.add(held);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  AtlasBoss3D.body('cube4', body);
  // ポストモ: the rules course's guide (images/atlas/av/postmo-1.webp — node tools/boss-render.js --id postmo-1)
  AtlasBoss3D.guide('postmo', 'cube4', { body: 'postmo', c: [0xd9ae74, 0xf8f0e0, 0x1d1b1a] });
})();
