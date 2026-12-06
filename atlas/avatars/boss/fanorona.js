/* アトラモ（ボス）の体 — ファノロナ（fanorona）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/fanorona-spec.md「アトラモ」）。
   7体の体はどれもファノロナの道具・盤・取り方そのもの（アカシアの一枚板の盤、焦がした溝の線と点、白いゴムの木と黒檀のつや消しの球。atlas/models/fanorona.js）：
     white    ワオッコ（Lv.1–3）       白い球の駒、ワオキツネザルの目元と耳、白黒の球を連ねたしまのしっぽ。R ヤシの葉の帽子、SR ランバ（肩布）
     node     ゼブモー（Lv.4–6）       8方向に線が交わる「強い点」を彫ったアカシアの木の塊、コブウシの角とこぶ。R 麦わら帽、SR 首の鈴と布
     black    イタズラメレオン（Lv.7–9）黒檀の球の駒（ところどころ緑に色が変わる）、カメレオンの目と巻いたしっぽ。R 葉の帽子、SR しまのスカーフ
     approach アイアイン（Lv.10–12）   「近づいて取る」を示す矢印の道しるべ（アカシア、先に白い球）、アイアイの大きな耳と長い指。R めがね、SR 学者のローブ
     chain    フォッサンン（Lv.13–15） 一列に並んだ黒い球（1手でまとめて取られる列）がしなやかな胴、フォッサの頭と長いしっぽ。R バンダナ、SR スカーフ
     egg      エピオルン（Lv.16–18）   エピオルニス（象鳥）の大きな卵（ひびから顔）、鳥の頭と脚。R 羽飾り、SR 卵のかけらの鎧
     board    インドリオ（Lv.19–20, UR）5×9の盤そのもの（アカシアの板に焦げた線と点、白黒の球の初形）、インドリの白黒の顔と耳。UR 金と星
   案内役 akashiamo（アカシアモ）：生きたアカシアの盤（平たい板に焦げた5×9の線、上に白黒の球、球の手）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell: ell0, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn: capeOn0 } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const LADDER = { 1: { col: 0x8a5a30, mix: .65, pat: 'carved', rough: .6 }, 2: { col: 0x4a1418, mix: .92, pat: 'grain', rough: .3, cc: .6 }, 3: { col: 0x22080c, mix: .96, pat: 'silver', rough: .25, cc: .8, sheen: 0xe8f0ff, gems: [0x2a5ad8, 0xd83a6a, 0x2ac87a], setting: 'silver' } }   // carved wood → rosewood (palissandre) → the grooves inlaid with silver (Madagascar);
  // Lv = the game tool's own material, climbing that game's historical materials (2026-12-05, LADDER above): only the tool parts change —
  // heads, ears and faces (anything inside a creature head), hats, held tools and decals keep theirs; the game's patterns (decals) stay on top.
  const HEAD_MAT = false;   // sugoroku: the dragon's arms and tail share its skin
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
    jewel(x, W) { PAT.brushed(x, W); x.fillStyle = '#ffd65a'; x.fillRect(0, 0, W, 6); x.fillRect(0, W - 6, W, 6); x.fillRect(0, 0, 6, W); x.fillRect(W - 6, 0, 6, W); },
  };
  const gradeTex = (key, base, hex, st) => K.X.canvasTex('atl-' + key + '-' + st.pat + st.col.toString(16), 128, 128, (x, W) => {
    const a = new T.Color(hex), b = new T.Color(st.col); a.lerp(b, st.mix);
    if (base && st.mix < .7) { x.drawImage(base, 0, 0, W, W); x.globalAlpha = st.mix; x.fillStyle = '#' + b.getHexString(); x.fillRect(0, 0, W, W); x.globalAlpha = 1; } else { x.fillStyle = '#' + a.getHexString(); x.fillRect(0, 0, W, W); }
    PAT[st.pat](x, W);
  });
  // the patterned face's frame in this game's form: the 5×9 board's edge with a row of nine balls along the top (white and black, as they start)
  const FRAME = (g, p, w, h, fm, t, tier) => {
    [[0, h / 2 + t / 2, w + 2 * t, t], [0, -h / 2 - t / 2, w + 2 * t, t], [-w / 2 - t / 2, 0, t, h], [w / 2 + t / 2, 0, t, h]].forEach(([x, y, bw, bh]) => K.sq(g, fm, [p.x + x, p.y + y, p.z + t * .25], [bw, bh, t * .7], .5));
    const n = 9, r = Math.min(t * .55, (w + 2 * t) / n * .4); for (let i = 0; i < n; i++) blob(g, fixed(i % 2 ? 0x2a2220 : 0xefe2c8, { rough: .7 }), [p.x - w / 2 - t + (w + 2 * t) * (i + .5) / n, p.y + h / 2 + t + r * .6, p.z + t * .3], r); };
  // the game's own pieces set out at the feet, more of them each Lv (3 / 5 / 7), the later ones in the Lv's material — for the bodies whose steps read weakly at small size
  const WEAKP = new Set(["black", "approach", "chain"]), PCOL = [0xefe2c8, 0x2a2220];
  const pieces = (g, tier) => { const n = [0, 3, 5, 7][tier]; for (let i = 0; i < n; i++) { const a = Math.PI * (.12 + i / 6 * .76), x = Math.cos(a) * 1.0, z = .3 + Math.sin(a) * .5;
      const col = tier >= 2 && i >= 3 ? LADDER[tier].col : PCOL[i % PCOL.length], m = fixed(col, { rough: .35 });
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
    const heads = HEADS.filter(([c, r]) => Math.max(...r) < .52);   // creature heads (a face painted on a big tool body is the tool)
    const inHead = o => { const p = new T.Vector3().setFromMatrixPosition(o.matrixWorld); return heads.some(([c, r]) => ((p.x - c.x) / (r[0] * 1.7)) ** 2 + ((p.y - c.y) / (r[1] * 1.7)) ** 2 + ((p.z - c.z) / (r[2] * 1.7)) ** 2 < 1); };
    const ok = m => m && !m.transparent && !(m.userData && (m.userData.hex === 0xffd65a || m.userData.hex === INK));
    const keyOf = m => m.map ? 'm' + m.map.uuid : (m.userData && m.userData.hex != null ? 'h' + m.userData.hex : 'c' + m.color.getHexString() + (m.emissive ? m.emissive.getHexString() : ''));
    const tool = all.filter(o => !(inHead(o) && rad(o) < .6) && rad(o) > .05), area = {}, rep = {};
    tool.forEach(o => { const ms = Array.isArray(o.material) ? o.material : [o.material], r = rad(o); ms.forEach(m => { if (!ok(m)) return; const k = keyOf(m); area[k] = (area[k] || 0) + r * r / ms.length; if (!rep[k] || r > rep[k][1]) rep[k] = [o, r]; }); });
    if (HEAD_MAT) { const ha = {}; all.filter(o => inHead(o)).forEach(o => { const ms = Array.isArray(o.material) ? o.material : [o.material], r = rad(o); ms.forEach(m => { if (ok(m)) ha[keyOf(m)] = (ha[keyOf(m)] || 0) + r * r; }); });
      Object.keys(area).forEach(k => { if ((ha[k] || 0) > area[k] * .3) delete area[k]; }); }   // the creature's own skin (head, and the arms and tail of the same skin) stays
    const keys = Object.keys(area).sort((a, b) => area[b] - area[a]); if (!keys.length) return;
    const chosen = keys.filter((k, i) => i < 3 && area[k] >= area[keys[0]] * .3), made = {};
    const upgrade = m0 => { const k = keyOf(m0); if (!ok(m0) || !chosen.includes(k)) return m0; if (made[k]) return made[k];
      const hex = m0.userData && m0.userData.hex != null ? m0.userData.hex : m0.color.clone().convertLinearToSRGB().getHex(), img = m0.map && m0.map.image && m0.map.image.width > 16 ? m0.map.image : null;
      const m = m0.clone(); m.userData = Object.assign({}, m0.userData); m.onBeforeCompile = m0.onBeforeCompile; m.map = gradeTex(k.replace(/[^a-z0-9]/gi, '').slice(0, 14), img, hex, away(st, hex, tier)); if (m.bumpMap) m.bumpMap = m.map; m.color.set(0xffffff);
      if (m.emissive && m.emissive.getHex() !== 0) { m.emissiveMap = m.map; if (tier >= 2) m.emissiveIntensity = (m0.emissiveIntensity || 1) * .45; }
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
  const flatF = (x, y, z) => (u, v) => ({ p: V3(x + u, y + v, z), n: V3(0, 0, 1) });
  const WHc = 0xefe2c8, BKc = 0x2a2220;
  const acacia = key => M({ map: K.X.canvasTex('fnb-ac-' + key, 128, 128, (x, W) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#c08a4a', '#a8723a', '#d09a58', '#8a5a2a'][i % 4]; x.fillRect(i * 16, 0, 16, W); } x.strokeStyle = 'rgba(60,30,10,.25)'; for (let i = 0; i < 20; i++) { x.beginPath(); const u = (i * 37) % W; x.moveTo(u, 0); x.bezierCurveTo(u + 6, W * .3, u - 6, W * .6, u + 3, W); x.stroke(); } }), roughness: .75 });
  const ball = (g, r, col, p, L) => blob(g, fixed(col, { rough: .8 }), p, r);
  // the board's lines: n×m points, orthogonals and the diagonals through every other point, burnt dark
  const lines = (key, cols, rows, field) => K.decal('fnb-ln-' + key, 288, 160, (x, W, H) => { x.clearRect(0, 0, W, H); if (field) { x.fillStyle = field; x.fillRect(0, 0, W, H); }
    const px = c => 16 + c * (W - 32) / (cols - 1), py = r => 16 + r * (H - 32) / (rows - 1); x.strokeStyle = '#3a1e0e'; x.lineWidth = 3.5;
    for (let r = 0; r < rows; r++) { x.beginPath(); x.moveTo(px(0), py(r)); x.lineTo(px(cols - 1), py(r)); x.stroke(); }
    for (let c = 0; c < cols; c++) { x.beginPath(); x.moveTo(px(c), py(0)); x.lineTo(px(c), py(rows - 1)); x.stroke(); }
    for (let c = 0; c < cols - 1; c++) for (let r = 0; r < rows - 1; r++) if ((c + r) % 2 === 0) { x.beginPath(); x.moveTo(px(c), py(r)); x.lineTo(px(c + 1), py(r + 1)); x.stroke(); } else { x.beginPath(); x.moveTo(px(c + 1), py(r)); x.lineTo(px(c), py(r + 1)); x.stroke(); }
    x.fillStyle = '#2a1408'; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { x.beginPath(); x.arc(px(c), py(r), 4, 0, 7); x.fill(); } });
  // ゲーム専用の帽子：ヤシの葉の帽子
  HATS.fnpalm = (g, c, L) => { const m = pl(c[0] || 0x6aa850, { rough: .9 }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(g, m, [Math.cos(a) * .28, .1, Math.sin(a) * .28], [.24, .04, .08], [0, -a, .2]); } blob(g, pl(0xc8a060), [0, .16, 0], [.22, .14, .22]); };

  function body(sp, tier) {
    HEADS.length = 0; FACES.length = 0;
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    const lamba = (col, y, R) => { const sm = pl(col, { rough: .9 }); put(g, tor(R, .09, sm), [0, y, .02], [Math.PI / 2 - .15, 0, 0]); K.sq(g, sm, [.22, y - .3, R * .9], [.18, .5, .05], .5, [0, 0, .25]); };
    if (k === 'white') {
      // ワオッコ: a matte white ball piece (rubberwood) — the ring-tailed lemur's dark eye patches and ears on it, a tail of white and black balls
      const W_ = fixed(WHc, { rough: .8 }), cy = .9, r = .78; blob(g, W_, [0, cy, 0], r);
      const hs = ell(V3(0, cy, 0), [r, r, r]);
      [-1, 1].forEach(s => { const p = hs(s * .24, .14); blob(g, fixed(0x3a3438, { rough: .6 }), [p.p.x, p.p.y, p.p.z - .03], [.16, .14, .06], [0, 0, s * .3]); });
      [-1, 1].forEach(s => { blob(g, fixed(0x5a5458), [s * .5, cy + .62, -.06], [.14, .16, .08]); });
      blob(g, fixed(INK), [0, cy - .04, r * .99], [.05, .035, .03]);
      for (let i = 0; i < 9; i++) { const a = i / 8; ball(g, .1 - a * .02, i % 2 ? BKc : WHc, [.6 + Math.sin(a * 2.4) * .3, .3 + a * 1.4, -.5 - Math.cos(a * 2.4) * .2], false); }
      [-1, 1].forEach(s => { blob(g, W_, [s * .3, .06, .3], [.15, .07, .2]); blob(g, W_, [s * .78, cy - .2, .1], [.1, .16, .1], [0, 0, s * .5]); });
      eyes = face(g, hs, { er: .085, gap: .24, v: .14, mouth: 'smile', mw: .06, my: .28, by: .12, bx: .12 });
      if (R1) hat(g, 'fnpalm', m.hc || [0x6aa850], L, [0, cy + .76, -.04], .8);
      if (R2) lamba(m.sc || 0xff8a3a, cy - .52, .5);
      head = [1.1, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'node') {
      // ゼブモー: a strong point of the board — an acacia block with the eight burnt grooves meeting at its centre; the zebu's horns, hump and ears
      const AC = acacia('node'), cy = .9, S = [1.24, 1.3, 1.0]; K.sq(g, AC, [0, cy, 0], S, .2);
      const st = K.decal('fnb-star', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#3a1e0e'; x.lineWidth = 8; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(W / 2 - Math.cos(a) * 56, W / 2 - Math.sin(a) * 56); x.lineTo(W / 2 + Math.cos(a) * 56, W / 2 + Math.sin(a) * 56); x.stroke(); } x.fillStyle = '#2a1408'; x.beginPath(); x.arc(W / 2, W / 2, 12, 0, 7); x.fill(); });
      const sp_ = put(g, mesh(new T.PlaneGeometry(.9, .9), st), [0, cy - .18, S[2] / 2 + .004]); noShadow(sp_);
      ball(g, .1, WHc, [0, cy - .18, S[2] / 2 + .06], L);
      blob(g, pl(0xe8e0d8), [0, cy + .72, -.26], [.4, .26, .3]);
      [-1, 1].forEach(s => { put(g, cone(.08, .4, fixed(0xf4ecdc), 12), [s * .44, cy + .82, -.04], [0, 0, -s * .9]); blob(g, pl(0xe8e0d8), [s * .7, cy + .5, -.02], [.18, .07, .1], [0, 0, s * .3]); });
      K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy + .38, S[2] / 2 - .01], [.8, .36, .04], .4);
      const fs = flatF(0, cy + .38, S[2] / 2 + .015);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'none', by: .06, bx: .13 });
      blob(g, pl(0xd8a8a0), [0, cy + .26, S[2] / 2 + .04], [.18, .07, .04]);
      [-1, 1].forEach(s => { blob(g, AC, [s * .3, .07, .3], [.15, .08, .2]); });
      if (R1) hat(g, 'straw', m.hc || [0xd8c080, 0xd83a4a], L, [0, cy + .7, .06], .8, -.08);
      if (R2) { lamba(m.sc || 0xd83a4a, cy - .36, .62); blob(g, goldM(), [0, cy - .7, .55], .07); }
      head = [1.2, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'black') {
      // イタズラメレオン: a matte ebony ball piece that keeps changing colour (green patches creeping over it); chameleon turret eyes, a crest,
      // a curled tail
      const B_ = fixed(BKc, { rough: .8 }), cy = .9, r = .74; blob(g, B_, [0, cy, 0], r);
      const gr = pl(0x6ad070, { rough: .6 }); [[-.4, .3, .5], [.45, -.1, .5], [.1, .55, .4], [-.2, -.35, .6]].forEach(([x0, y0, z0]) => blob(g, gr, [x0, cy + y0, z0], [.2, .16, .08]));
      const hs = ell(V3(0, cy, 0), [r, r, r]);
      [-1, 1].forEach(s => { const p = hs(s * .3, .18); blob(g, gr, [p.p.x, p.p.y, p.p.z - .04], [.17, .17, .13]); });
      [0, 1, 2].forEach(i => put(g, cone(.06, .18, pl(0xff6b9a), 6), [0, cy + .72 - i * .04, -.1 - i * .2], [-.4 - i * .3, 0, 0]));
      for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI * 1.6; blob(g, gr, [.55 + Math.cos(a) * (.3 - i * .015), .4 + Math.sin(a) * (.3 - i * .015), -.5], .07 - i * .003); }
      [-1, 1].forEach(s => { blob(g, gr, [s * .3, .06, .3], [.14, .06, .18]); });
      eyes = face(g, (u, v) => { const p = hs(u, v); p.p.addScaledVector(p.n, .1); return p; }, { er: .07, gap: .3, v: .18, mouth: 'w', mw: .06, my: .34, by: .12, bx: .06 });
      if (R1) hat(g, 'fnpalm', m.hc || [0x6ad070], L, [0, cy + .7, -.04], .76);
      if (R2) { const sm = pl(0xff6b9a); put(g, tor(.5, .08, sm), [0, cy - .5, .02], [Math.PI / 2 - .15, 0, 0]); [0, 1, 2].forEach(i => blob(g, i % 2 ? gr : sm, [.25, cy - .65 - i * .12, .5], [.08, .06, .05])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'approach') {
      // アイアイン: the signpost of the approach capture — an acacia arrow pointing forward, a white ball at its tip; the aye-aye's huge ears,
      // round eyes, and its long thin finger pointing the same way
      const AC = acacia('arrow'), cy = 1.1;
      post(g, AC, [0, 0, 0], [0, cy + .2, 0], .07);
      const ar = new T.Shape(); ar.moveTo(-.6, -.18); ar.lineTo(.3, -.18); ar.lineTo(.3, -.36); ar.lineTo(.7, 0); ar.lineTo(.3, .36); ar.lineTo(.3, .18); ar.lineTo(-.6, .18); ar.closePath();
      const am = put(g, mesh(new T.ExtrudeGeometry(ar, { depth: .12, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), AC), [0, cy - .3, -.06]);
      ball(g, .14, WHc, [.86, cy - .3, 0], L);
      const hc = V3(0, cy + .5, .02), GY = pl(0x5a4a40); blob(g, GY, [0, cy + .5, .02], [.4, .36, .36]);
      [-1, 1].forEach(s => { blob(g, GY, [s * .46, cy + .82, -.04], [.26, .32, .06], [0, 0, -s * .3]); blob(g, pl(0x3a2a24), [s * .46, cy + .82, .0], [.16, .22, .03], [0, 0, -s * .3]); });
      blob(g, pl(0xc8b8a8), [0, cy + .4, .3], [.2, .14, .1]);
      const hs = ell(hc, [.4, .36, .36]);
      [-1, 1].forEach(s => { const p = hs(s * .17, .08); blob(g, fixed(0xffc840), [p.p.x, p.p.y, p.p.z - .005], [.1, .1, .03]).lookAt(p.p.x + p.n.x, p.p.y + p.n.y, p.p.z + p.n.z); });
      eyes = face(g, hs, { er: .065, gap: .17, v: .08, mouth: 'none', by: .06, bx: .14, blush: false });
      held = new T.Group(); post(held, GY, [0, 0, 0], [.3, 0, 0], .035); post(held, GY, [.3, 0, 0], [.7, .04, .1], .012); held.position.set(.32, cy + .14, .28); held.rotation.y = -.2;
      [-1, 1].forEach(s => blob(g, AC, [s * .26, .05, .2], [.16, .05, .16]));
      if (R1) [-1, 1].forEach(s => put(g, tor(.11, .015, fixed(L ? 0xffd65a : 0x2a2233)), [s * .17, cy + .58, .38]));
      if (R1) hat(g, 'mortar', m.hc || [0x2a2233, 0xd83a4a], L, [0, cy + .86, 0], .62, -.1);
      if (R2) { const sc = pl(0xf4ead0, { rough: .8 }); K.sq(g, sc, [-.42, cy - .02, .1], [.34, .6, .03], .3); [-1, 1].forEach(t => put(g, cyl(.04, .04, .42, pl(0x8a5a2a), 10), [-.42, cy - .02 + t * .31, .11], [0, 0, Math.PI / 2])); }
      if (R2) { const rb = pl(0x5a3a7a, { rough: .9 }); K.sq(g, rb, [0, cy - .1, .02], [.5, .5, .4], .5); blob(g, goldM(), [0, cy + .05, .22], .05); }
      head = [1.2, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'chain') {
      // フォッサンン: a line of black balls — the row a single approach or withdrawal takes all at once — as the fossa's sleek long body;
      // its head at the front, a long tail of the same balls
      const B_ = fixed(BKc, { rough: .8 }), FX = pl(0xb07040);
      const at = i => [-.62 + i * .38, .48 + Math.sin(i * .8) * .04, -.05 + i * .06];
      [0, 1, 2, 3].forEach(i => ball(g, .24, BKc, at(i), L));
      put(g, cyl(.02, .02, 1.3, fixed(0xd8402c, { rough: .4 }), 8), [-.04, .48, .04], [0, 0, Math.PI / 2]);
      const hc = V3(.74, .86, .22); blob(g, FX, [.74, .86, .22], [.34, .3, .32]); blob(g, pl(0xf0d8c0), [.78, .78, .48], [.16, .1, .12]); blob(g, fixed(INK), [.8, .82, .6], [.04, .03, .02]);
      [-1, 1].forEach(s => blob(g, FX, [.74 + s * .24, 1.14, .16], [.1, .1, .06]));
      for (let i = 0; i < 6; i++) ball(g, .09 - i * .006, i % 2 ? BKc : 0x6a4a30, [-.8 - Math.sin(i * .5) * .22, .56 + i * .17, -.12 - i * .03], false);
      [[-.55, .1], [-.2, -.1], [.2, .12], [.48, -.08]].forEach(([x0, z0]) => { put(g, cyl(.05, .06, .3, FX, 10), [x0, .15, z0]); });
      const hs = ell(hc, [.34, .3, .32]);
      eyes = face(g, hs, { er: .065, gap: .15, v: .08, mouth: 'none', by: .06, bx: .11 }); brows(g, hs, .15, .18);
      if (R1) hat(g, 'bandana', m.hc || [0x2a2a38], L, [.74, 1.1, .2], .6, -.1);
      if (R2) { const sm = pl(m.sc || 0x2a2a38); put(g, tor(.28, .06, sm), [.54, .78, .16], [Math.PI / 2, .3, 0]); blob(g, sm, [.36, .66, .3], [.08, .16, .05]); }
      if (R2) { const lf = pl(0x4a7a3a, { rough: .9 }); for (let i = 0; i < 4; i++) blob(g, lf, [-.5 + i * .3, .78 - Math.abs(i - 1.5) * .03, -.02], [.2, .05, .26], [0, 0, (i - 1.5) * .12]); }
      head = [1.3, .8, .1]; top = [.9, 1.6, 0, 0];
    } else if (k === 'egg') {
      // エピオルン: a great egg of the elephant bird, cracked open at the front for its face; a stubby bird head with a crest on top, thick legs
      const EG = pl(0xf0e6d0, { rough: .7 }), cy = 1.0;
      blob(g, EG, [0, cy, 0], [.7, .92, .66]);
      const ck = K.decal('fnb-crack', 128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#8a7a60'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(i * W / 10, H / 2 + (i % 2 ? -14 : 14)); x.stroke(); });
      const cm = put(g, mesh(new T.CylinderGeometry(.69, .69, .2, 32, 1, true, -.9, 1.8), ck), [0, cy + .36, 0]); noShadow(cm);
      blob(g, pl(0x8a7a60), [0, cy + .9, -.02], [.3, .24, .28]); put(g, cone(.06, .18, fixed(0x8a8a8a), 10), [0, cy + .88, .3], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(0x6a9a5a), [(i - 1) * .08, cy + 1.14, -.06], [.04, .14, .04], [0, 0, (i - 1) * .4]));
      [-1, 1].forEach(s => { put(g, cyl(.08, .1, .3, pl(0x8a7a60), 10), [s * .24, .15, .1]); blob(g, pl(0x8a7a60), [s * .24, .03, .22], [.14, .04, .16]); });
      K.sq(g, fixed(0xfaf6ec, { rough: .6 }), [0, cy + .06, .62], [.66, .4, .06], .5);
      const fs = flatF(0, cy + .06, .66);
      eyes = face(g, fs, { er: .08, gap: .18, v: .04, mouth: 'open', mw: .06, my: .14, by: .06, bx: .13 }); brows(g, fs, .18, .16);
      if (R1) [0, 1, 2].forEach(i => blob(g, pl([0xd8402c, 0xf0c040, 0x2f8ac8][i]), [(i - 1) * .14, cy + 1.26, -.1], [.04, .2, .04], [0, 0, (i - 1) * .3]));
      if (R2) { const AR = pl(0xb08a5a, { rough: .6 }); [-1, 1].forEach(s => { K.sq(g, AR, [s * .5, cy - .2, .46], [.34, .5, .1], .5, [0, s * .6, s * .15]); put(g, tor(.16, .03, goldM()), [s * .54, cy - .2, .5], [0, s * .6, 0]); }); K.sq(g, AR, [0, cy - .58, .56], [.56, .2, .1], .5, [-.3, 0, 0]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'board' || k === 'akashiamo') {
      const guide = k === 'akashiamo', AC = acacia(guide ? 'g' : 'b');
      if (!guide) {
        // インドリオ (UR): the 5×9 board itself, stood up — the acacia slab with its burnt lines and points and the balls in the starting
        // position (White below, Black above, the middle row alternating); the indri's black-and-white face and round ears on top
        const cy = 1.0, S = [1.9, 1.2, .2]; K.sq(g, AC, [0, cy, 0], S, .15);
        const ln = put(g, mesh(new T.PlaneGeometry(1.72, .98), lines('b', 9, 5, null)), [0, cy, S[2] / 2 + .004]); noShadow(ln);
        for (let c2 = 0; c2 < 9; c2++) for (let r = 0; r < 5; r++) { if (r === 2 && c2 === 4) continue; const col = r < 2 ? BKc : r > 2 ? WHc : ((c2 % 2 === 0) !== (c2 > 4) ? BKc : WHc); ball(g, .065, col, [-.86 + c2 * .215, cy + .45 - r * .225, S[2] / 2 + .05], L); }
        [-1, 1].forEach(a => put(g, cyl(.06, .08, .4, AC, 10), [a * .7, .2, 0]));
        const hc = V3(0, cy + .92, .02), BK = pl(0x2a2a33), WH = pl(0xfbfaf4); blob(g, BK, [0, cy + .92, .02], [.42, .38, .38]); blob(g, WH, [0, cy + .86, .2], [.3, .26, .22]);
        [-1, 1].forEach(s => { blob(g, BK, [s * .4, cy + 1.2, -.02], [.14, .14, .08]); blob(g, WH, [s * .4, cy + 1.2, .03], [.07, .07, .04]); });
        blob(g, fixed(INK), [0, cy + .8, .42], [.06, .04, .03]);
        const hs = ell(V3(0, cy + .86, .2), [.3, .26, .22]);
        eyes = face(g, hs, { er: .07, gap: .13, v: .06, mouth: 'none', by: .06, bx: .1 }); brows(g, hs, .13, .16);
        [-1, 1].forEach(s => blob(g, BK, [s * 1.0, cy + .1, .04], [.1, .2, .1], [0, 0, s * .5]));
        if (R1) hat(g, 'bigcrown', m.hc || [0xffd65a], L, [0, cy + 1.24, .02], .5, -.05);
        if (R2) capeOn(g, pl(m.cape || 0xd83a4a));
        head = [1.4, .9, .1]; top = [0, cy + 1.7, 0, 0];
      } else {
        // アカシアモ, the rules guide: a living acacia board — a flat slab with the burnt 5×9 lines, a few balls on it, balls for hands
        const cy = .36, S = [2.0, .5, 1.3]; K.sq(g, AC, [0, cy, 0], S, .2);
        const ln = put(g, mesh(new T.PlaneGeometry(1.8, 1.0), lines('g', 9, 5, null)), [0, cy + .255, 0], [-Math.PI / 2, 0, 0]); noShadow(ln);
        [[-.6, -.2, 1], [-.2, .2, 2], [.4, 0, 1], [.6, -.3, 2], [0, -.25, 2]].forEach(([x0, z0, w]) => ball(g, .09, w === 1 ? WHc : BKc, [x0, cy + .34, z0], false));
        K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy, S[2] / 2 - .01], [.9, .3, .04], .4);
        const fs = flatF(0, cy, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .08, gap: .26, v: .03, mouth: 'open', mw: .07, my: .13, by: .08, bx: .15 });
        [-1, 1].forEach(s => ball(g, .16, s < 0 ? WHc : BKc, [s * 1.12, .34, .3], false));
        head = [1.2, .8, .1]; top = [0, 1.3, 0, 0];
      }
    }
    if (WEAKP.has(k)) pieces(g, tier);
    grade(g, tier);
    if (held) g.add(held);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('fanorona', body);
  // アカシアモ: the rules course's guide (images/atlas/av/akashiamo-1.webp — node tools/boss-render.js --id akashiamo-1)
  AtlasBoss3D.guide('akashiamo', 'fanorona', { body: 'akashiamo', c: [0xc08a4a, 0xefe2c8, 0x2a2220] });
})();
