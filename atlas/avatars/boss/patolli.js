/* アトラモ（ボス）の体 — パトリ（patolli）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/patolli-spec.md「アトラモ」）。
   §0（史料で確かなことだけ）の範囲で、7体の体はどれもこのゲームの道具・記録そのもの。実在の人名・史料にない属性は付けない：
     bean    マメヒロチュン（Lv.1–3）  投げる黒い豆1粒（白い印の面が顔）、ひよこの冠羽と足。R 小さな麦わら帽、SR 豆4つの首飾り
     mat     ゴザアミピョン（Lv.4–6）  巻いたヤシのござ（ペタテ、黒いゴムの線）、ヤシの葉の耳。R 麦わら帽、SR 織りの帯
     pebble  コイシキッキ（Lv.7–9）    赤と青の小石を積んだ体、猿の耳としっぽ。R バンダナ、SR 小石の首飾り
     codex   キロクジカ（Lv.10–12）    豆の数を書きとめた古い記録の本（革表紙・留め金、Xの盤の挿絵）、鹿の角。R 羽ペン、SR 肩掛け
     hide    カキカキホー（Lv.13–15）  ゴムで描いたX形の盤の絵（なめし皮に黒い線）、フクロウの羽角と目。R めがね、SR 色の帯
     book    フクゲンベア（Lv.16–18）  1960年の復元の本（カバー付きの現代の本、Xの盤の図）、熊の耳。R 帽子、SR スカーフ
     xboard  マクイルショチトル（Lv.19–20, UR）X形の盤そのもの（4本の腕が手足、真ん中が顔）、羽と花の冠（遊びの神）。UR 金とトルコ石
   案内役 petaten（ペタテン）：生きたござの盤（平たいペタテ、上にゴムで描いたX、豆5つ、豆の手）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell: ell0, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn: capeOn0 } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const LADDER = { 1: { col: 0xa8805a, mix: .82, pat: 'fiber', rough: .85 }, 2: { col: 0x5ac88a, mix: .85, pat: 'jade', rough: .2, cc: .8 }, 3: { col: 0x2ab0b8, mix: 1, pat: 'mosaic', rough: .3, cc: .5, gems: [0x2ab0b8, 0x2a9a6a, 0xc83a2a] } }   // amate bark paper → jade → gold-and-turquoise mosaic (Mexica);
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
    mosaic(x, W) { x.fillStyle = '#3a2a1a'; x.fillRect(0, 0, W, W); const cols = ['#2ab0b8', '#1e8a9a', '#46c8c0', '#2a9a6a', '#c83a2a']; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { x.fillStyle = cols[(i * 3 + j * 5 + (i * j) % 3) % (i % 7 === 3 && j % 4 === 1 ? 5 : 4)]; const px = i * 14.2 + (j % 2) * 4, py = j * 14.2; x.beginPath(); x.moveTo(px + 1.5, py + 1); x.lineTo(px + 13, py + 2); x.lineTo(px + 12, py + 13); x.lineTo(px + 1, py + 12); x.fill(); } x.fillStyle = '#e8b830'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(10 + i * 22, 64 + Math.sin(i) * 20, 4, 0, 7); x.fill(); } },   // turquoise tesserae on dark resin, a few gold studs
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
  // the patterned face's frame in this game's form: the patolli cross — two arms of squares crossing behind the face, beans at the arm ends
  const FRAME = (g, p, w, h, fm, t, tier) => { const L = Math.max(w, h) + .35 + tier * .12, B = Math.min(w, h) * .3;
    K.sq(g, fm, [p.x, p.y, p.z - .03], [L, B, t * .6], .2); K.sq(g, fm, [p.x, p.y, p.z - .03], [B, L, t * .6], .2);
    const dk = fixed(0x3a2414, { rough: .6 }); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { for (let k = 0; k < 2; k++) { const d = (Math.max(w, h) / 2) + .05 + k * .12; K.sq(g, dk, [p.x + a * d, p.y + b * d, p.z + t * .05], a ? [.02, B * .9, .02] : [B * .9, .02, .02], .1); }
      if (tier >= 2) blob(g, fixed(0xf4ead8, { rough: .5 }), [p.x + a * L / 2, p.y + b * L / 2, p.z + .04], [.07, .05, .04]); }); };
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
  const TQ = 0x12a4b8, RD = 0xd8452c;
  // the X-shaped track: four arms of 2×(n) squares round a centre — drawn on a canvas (line colour, field colour or null)
  const xTrack = (key, line, field, n = 6) => K.decal('ptb-' + key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); if (field) { x.fillStyle = field; x.fillRect(0, 0, W, W); }
    x.strokeStyle = line; x.lineWidth = 4; const c = W / 2, s = W / (2 * n + 3);
    for (let a = 0; a < 4; a++) { x.save(); x.translate(c, c); x.rotate(a * Math.PI / 2 + Math.PI / 4); for (let i = 1; i <= n; i++) for (let j = -1; j <= 0; j++) x.strokeRect(j * s, i * s, s, s); x.restore(); }
    x.strokeRect(c - s, c - s, s * 2, s * 2); x.fillStyle = line; [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([u, v]) => { x.beginPath(); x.arc(c + u * s * n * .72, c + v * s * n * .72, s * .3, 0, 7); x.fill(); }); });
  // a petate weave (palm strips) as a texture
  const weave = (key, base, dark) => M({ map: K.X.canvasTex('ptb-wv-' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); x.fillStyle = dark; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); x.strokeStyle = 'rgba(80,50,20,.3)'; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, W); x.stroke(); x.beginPath(); x.moveTo(0, i * 16); x.lineTo(W, i * 16); x.stroke(); } }), roughness: .9 });
  const bean = (g, s, p, rot, L) => { const b = blob(g, fixed(0x1b1410, { rough: .35 }), p, [s * 1.3, s * .8, s], rot); const d = blob(g, fixed(0xfaf4ea, { rough: .5 }), [p[0], p[1] + s * .78, p[2]], [s * .3, s * .06, s * .3]); noShadow(d); return b; };

  function body(sp, tier) {
    HEADS.length = 0; FACES.length = 0;
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'bean') {
      // マメヒロチュン: one black bean of the throw, standing on end, its white mark (the scoring face) grown into the face; a chick's crest and feet
      const BN = fixed(0x1b1410, { rough: .35 }), cy = .82; blob(g, BN, [0, cy, 0], [.86, .62, .56], [0, 0, .08]); [-1, 1].forEach(s => blob(g, BN, [s * .5, cy + .08, -.02], [.42, .5, .5]));
      blob(g, fixed(0x8a7a6a, { rough: .5 }), [0, cy - .5, .28], [.18, .04, .06]);
      const wp = blob(g, fixed(0xfaf4ea, { rough: .5 }), [0, cy + .1, .44], [.42, .4, .14]);
      const ff = ell(V3(0, cy + .1, .44), [.42, .4, .14]);
      eyes = face(g, ff, { er: .08, gap: .16, v: .04, mouth: 'none', by: .08, bx: .12 });
      put(g, cone(.06, .16, pl(0xe9902a), 12), [0, cy + .06, .6], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(0xc9a46a), [(i - 1) * .08, cy + .72, -.02], [.04, .14, .04], [0, 0, (i - 1) * .5]));
      [-1, 1].forEach(s => { blob(g, pl(0xe9902a), [s * .22, .06, .22], [.12, .05, .16]); blob(g, BN, [s * .9, cy - .1, .05], [.08, .16, .1], [0, 0, s * .5]); });
      if (R1) hat(g, 'straw', m.hc || [0xd8bd7c, RD], L, [0, cy + .64, -.02], .62, -.15);
      if (R2) { put(g, tor(.4, .025, pl(0x8a5a30)), [0, cy - .3, .02], [Math.PI / 2 - .2, 0, 0]); [-.6, -.2, .2, .6].forEach(a => bean(g, .06, [Math.sin(a) * .42, cy - .36, Math.cos(a) * .38 + .14], [0, a, 0], L)); }
      head = [1.1, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'mat') {
      // ゴザアミピョン: a rolled-up petate — the woven palm mat standing as a roll, a band of black rubber lines showing; palm-leaf ears
      const WV = weave('mat', '#d8bd7c', '#c6a865'), cy = 1.0;
      put(g, cyl(.56, .56, 1.7, WV, 40), [0, cy, 0]); blob(g, pl(0xb89858), [0, cy + .85, 0], [.56, .04, .56]); put(g, tor(.36, .04, pl(0x8a6a3a)), [0, cy + .86, 0], [Math.PI / 2, 0, 0]);
      const lines = put(g, mesh(new T.CylinderGeometry(.565, .565, .5, 40, 1, true, -.8, 1.6), xTrack('mat', '#1b120d', null, 4)), [0, cy - .45, 0]); noShadow(lines);
      put(g, mesh(new T.PlaneGeometry(.56, .7), WV), [.3, cy - .3, .5], [0, .5, 0]);
      [-1, 1].forEach(s => { const e = put(g, cone(.09, .7, pl(0x6a9a3a), 8), [s * .22, cy + 1.2, -.04], [0, 0, -s * .2], [1, 1, .4]); });
      [-1, 1].forEach(s => { blob(g, pl(0xe8d8b8), [s * .6, cy - .1, .08], [.09, .18, .09], [0, 0, s * .5]); blob(g, pl(0xe8d8b8), [s * .24, .06, .34], [.14, .07, .2]); });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .57))); return { p: V3(Math.sin(a) * .57, cy + .32 + v, Math.cos(a) * .57), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy + .32, .54], [.66, .42, .06], .5);
      eyes = face(g, (u, v) => ({ p: V3(u, cy + .32 + v, .58), n: V3(0, 0, 1) }), { er: .08, gap: .17, v: .02, mouth: 'w', mw: .06, by: .08, bx: .12 });
      if (R1) hat(g, 'straw', m.hc || [0xd8bd7c, 0x1b120d], L, [0, cy + .9, -.02], .8, -.08);
      if (R2) { [RD, TQ, 0xf0c040].forEach((col, i) => put(g, cyl(.575, .575, .07, L && i === 1 ? goldM() : pl(col, { rough: .9 }), 40), [0, cy + .02 - i * .07, 0])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'pebble') {
      // コイシキッキ: the red and blue pebbles of the two players piled into a body — a big blue pebble, a red one for the head, small ones for
      // hands and feet; monkey ears and a curling tail of pebbles
      const BL = fixed(0x2f6fb8, { rough: .5 }), RE = fixed(0xc8402c, { rough: .5 });
      blob(g, BL, [0, .68, 0], [.6, .56, .52], [0, .3, .1]); const hc = V3(0, 1.48, .02); blob(g, RE, [0, 1.48, .02], [.52, .44, .46], [0, -.2, 0]);
      [-1, 1].forEach(s => { blob(g, s < 0 ? RE : BL, [s * .64, .78, .1], [.16, .14, .14]); blob(g, s < 0 ? BL : RE, [s * .26, .1, .2], [.18, .1, .16]); blob(g, BL, [s * .5, 1.54, -.02], [.16, .16, .08]); blob(g, fixed(0xf4e2c4), [s * .5, 1.54, .03], [.09, .09, .04]); });
      blob(g, fixed(0xf4e2c4, { rough: .6 }), [0, 1.38, .3], [.34, .26, .2]);
      [0, 1, 2, 3, 4].forEach(i => blob(g, i % 2 ? RE : BL, [.5 + Math.sin(i * .9) * .25, .3 + i * .17, -.42 - Math.cos(i * .9) * .12], [.08, .08, .08]));
      const fs = ell(V3(0, 1.38, .3), [.34, .26, .2]);
      eyes = face(g, ell(hc, [.52, .44, .46]), { er: .08, gap: .18, v: .1, mouth: 'none', by: .06, bx: .13, blush: false });
      blob(g, fixed(INK), [0, 1.36, .5], [.04, .03, .02]); put(g, tor(.06, .012, fixed(INK), Math.PI), [0, 1.3, .49], [0, 0, Math.PI]);
      if (R1) hat(g, 'bandana', m.hc || [0xc8402c], L, [0, 1.84, -.02], .8, -.1);
      if (R2) { put(g, tor(.42, .025, pl(0x8a5a30)), [0, 1.08, .02], [Math.PI / 2 - .2, 0, 0]); [-.7, -.35, 0, .35, .7].forEach((a, i) => blob(g, i % 2 ? (fixed(0x46c8a0, { rough: .3 })) : RE, [Math.sin(a) * .44, 1.02 - Math.abs(a) * .06, Math.cos(a) * .4 + .04], .06)); }
      head = [1.1, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'codex' || k === 'book') {
      // キロクジカ: an old book of the record (leather boards, a clasp, the page with an X board and the count of beans);
      // フクゲンベア: the 1960 book of the reconstruction (a modern book in its jacket, the diagram of the track)
      const old = k === 'codex', cv = pl(old ? 0x7a4a2a : 0x2a4a8a, { rough: old ? .8 : .5 }), cy = 1.05, S = [1.2, 1.56, .3];
      K.sq(g, cv, [0, cy, 0], S, .15);
      const pg = put(g, mesh(new T.PlaneGeometry(1.0, 1.36), K.decal('ptb-pg' + (old ? 'o' : 'n'), 200, 272, (x, W, H) => { x.fillStyle = old ? '#efe0b8' : '#fbfaf4'; x.fillRect(0, 0, W, H);
        x.fillStyle = old ? '#5a3a20' : '#2a2a38'; if (old) { for (let i = 0; i < 5; i++) x.fillRect(16, 150 + i * 20, W - 32 - (i % 2) * 30, 5); [0, 1, 2, 3].forEach(i => { x.beginPath(); x.ellipse(40 + i * 40, 250, 9, 6, 0, 0, 7); x.fill(); }); }
        else { x.font = 'bold 22px serif'; x.textAlign = 'center'; x.fillText('1960', W / 2, 260); for (let i = 0; i < 3; i++) x.fillRect(30, 205 + i * 12, W - 60, 4); } })), [0, cy, S[2] / 2 + .005]); noShadow(pg);
      const xt = put(g, mesh(new T.PlaneGeometry(.62, .62), xTrack(old ? 'cdx' : 'bk', old ? '#7a1e10' : '#2a4a8a', null, 5)), [0, cy - .1, S[2] / 2 + .01]); noShadow(xt);
      if (old) { put(g, mesh(new T.BoxGeometry(.12, .3, .36), fixed(0xc8a040, { rough: .3 })), [.62, cy, 0]); } else { K.sq(g, pl(0xf0c040), [0, cy - .6, S[2] / 2 + .012], [1.0, .14, .02], .3); }
      const fs = flatF(0, cy + .46, S[2] / 2 + .015);
      K.sq(g, fixed(old ? 0xf4e8c8 : 0xffffff, { rough: .6 }), [0, cy + .46, S[2] / 2 + .005], [.8, .38, .02], .4);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'smile', mw: .07, my: .12, by: .08, bx: .14 });
      if (old) { [-1, 1].forEach(s => { post(g, pl(0xc89a64), [s * .3, cy + .78, -.05], [s * .55, cy + 1.3, -.1], .04); post(g, pl(0xc89a64), [s * .45, cy + 1.05, -.08], [s * .25, cy + 1.32, -.1], .03); put(g, cone(.1, .24, pl(0xc89a64), 8), [s * .62, cy + .8, -.02], [0, 0, -s * 1.1], [1, 1, .5]); }); }
      else { [-1, 1].forEach(s => { blob(g, pl(0x9a7a5a), [s * .5, cy + .84, -.02], [.17, .17, .1]); blob(g, pl(0xf6e6cc), [s * .5, cy + .84, .04], [.09, .09, .04]); }); [-1, 1].forEach(s => put(g, tor(.12, .018, fixed(0x2a2233)), [s * .2, cy + .48, S[2] / 2 + .03])); }
      const lm = old ? pl(0xc89a64) : pl(0x9a7a5a);
      [-1, 1].forEach(s => { blob(g, lm, [s * .7, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, lm, [s * .26, .08, .2], [.16, .08, .2]); post(g, lm, [s * .26, .1, .1], [s * .26, cy - .7, 0]); });
      if (R1) { if (old) { held = new T.Group(); blob(held, fixed(0xfaf6ee), [0, .25, 0], [.05, .3, .03], [0, 0, -.2]); put(held, cyl(.012, .006, .3, fixed(0x5a4030), 6), [.04, -.08, 0]); held.position.set(-.82, 1.0, .3); } else hat(g, 'cap', m.hc || [0x5a4a3a], L, [0, cy + .82, -.02], .8, -.08); }
      if (R2) { const sm = pl(old ? 0x6a5a4a : (m.sc || TQ), { rough: .9 }); K.sq(g, sm, [.3, cy + .1, S[2] / 2 + .04], [.26, 1.3, .06], .5, [0, 0, -.35]); }
      head = [1.2, .7, .1]; top = [0, cy + (old ? 1.4 : 1.1), 0, 0];
    } else if (k === 'hide') {
      // カキカキホー: the board drawn in rubber — a tanned hide with the X track in black lines, standing; owl tufts and big round eyes on it
      const HD = pl(0xd8b48a, { rough: .9 }), cy = 1.05;
      const sh = new T.Shape(); [[-.6, -.8], [-.2, -.72], [0, -.86], [.2, -.72], [.6, -.8], [.66, -.3], [.74, .1], [.62, .5], [.68, .82], [.3, .76], [0, .86], [-.3, .76], [-.68, .82], [-.62, .5], [-.74, .1], [-.66, -.3]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
      put(g, mesh(new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), HD), [0, cy, -.05]);
      const xt = put(g, mesh(new T.PlaneGeometry(1.1, 1.1), xTrack('hide', '#1b120d', null, 6)), [0, cy - .12, .09]); noShadow(xt);
      [-1, 1].forEach(s => put(g, cone(.1, .3, HD, 4), [s * .52, cy + .94, 0], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      const fs = flatF(0, cy + .5, .1);
      [-1, 1].forEach(s => { put(g, cyl(.15, .15, .02, fixed(0xf4ead8), 24), [s * .2, cy + .5, .095], [Math.PI / 2, 0, 0]); });
      eyes = face(g, fs, { er: .09, gap: .2, v: 0, mouth: 'none', by: .1, bx: .14 });
      put(g, cone(.05, .12, fixed(0xe9902a), 8), [0, cy + .38, .14], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => { blob(g, HD, [s * .78, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xe9902a), [s * .24, .06, .2], [.12, .05, .16]); post(g, pl(0x7a6a5a), [s * .24, .1, .1], [s * .24, cy - .82, 0]); });
      if (R1) [-1, 1].forEach(s => put(g, tor(.16, .02, fixed(L ? 0xffd65a : 0x2a2233)), [s * .2, cy + .5, .12]));
      if (R2) { [RD, TQ, 0xf0c040].forEach((col, i) => K.sq(g, L && i === 1 ? goldM() : pl(col, { rough: .9 }), [0, cy - .72 + i * .08, .12], [1.2, .07, .05], .4)); }
      head = [1.2, .7, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'xboard' || k === 'petaten') {
      if (k === 'xboard') {
        // マクイルショチトル (UR): the X-shaped board itself standing up — four arms of squares for its arms and legs, the centre for the face;
        // a crown of feathers and flowers (the god of games); SSR / UR gold and turquoise
        const MB = pl(0xd8bd7c, { rough: .9 }), LN = fixed(0x1b120d), cy = 1.2;
        K.sq(g, MB, [0, cy, 0], [.84, .84, .2], .3);
        const armG = (ang, len, lift) => { const a = new T.Group(); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { K.sq(a, i === 4 ? (pl(RD)) : MB, [(j - .5) * .17, .5 + i * .17, 0], [.16, .16, .14], .4); } a.position.set(0, cy, 0); a.rotation.z = ang; g.add(a); return a; };
        [Math.PI * .75, -Math.PI * .75].forEach(a => armG(a)); [Math.PI * .25, -Math.PI * .25].forEach(a => armG(a));
        const fs = flatF(0, cy, .105);
        K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy, .09], [.62, .62, .04], .4);
        eyes = face(g, fs, { er: .08, gap: .17, v: .05, mouth: 'smile', mw: .06, my: .14, by: .08, bx: .12 }); brows(g, fs, .17, .2);
        const FT = [TQ, 0x2f9a5a, RD, 0xf0c040, TQ, 0x2f9a5a, RD];
        FT.forEach((col, i) => { const a = (i - 3) * .28; blob(g, L ? (i % 2 ? goldM() : gemM(TQ)) : pl(col), [Math.sin(a) * .5, cy + .74 + Math.cos(a) * .3, -.08], [.06, .3, .03], [0, 0, -a]); });
        [-.3, 0, .3].forEach((x0, i) => { blob(g, pl([0xff8fb0, 0xffd65a, 0xff8fb0][i]), [x0, cy + .5, .08], .08); });
        if (R1) { put(g, tor(.36, .05, pl(TQ)), [0, cy + .5, -.02], [Math.PI / 2, 0, 0]); }
        if (R2) capeOn(g, pl(m.cape || RD));
        if (L) [0, 1, 2, 3, 4].forEach(i => blob(g, gemM(TQ), [(i - 2) * .14, cy - .38, .14], .045));
        head = [1.3, .9, .1]; top = [0, cy + 1.3, 0, 0];
      } else {
        // ペタテン, the rules guide: a living petate — a flat woven mat cushion with the X drawn in black rubber on top, five beans on it, beans for hands
        const WV = weave('guide', '#d8bd7c', '#c6a865'), cy = .36, S = [1.8, .5, 1.6];
        K.sq(g, WV, [0, cy, 0], S, .25);
        const xt = put(g, mesh(new T.PlaneGeometry(1.4, 1.4), xTrack('guide', '#1b120d', null, 6)), [0, cy + .26, 0], [-Math.PI / 2, 0, 0]); noShadow(xt);
        [[-.3, .1], [.1, -.2], [.32, .2], [-.05, .35], [.4, -.3]].forEach(([x0, z0], i) => bean(g, .07, [x0, cy + .3, z0], [0, i, 0], false));
        K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy + .02, S[2] / 2 - .01], [.9, .34, .04], .4);
        const fs = flatF(0, cy + .02, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .085, gap: .26, v: .03, mouth: 'open', mw: .07, my: .14, by: .08, bx: .15 });
        [-1, 1].forEach(s => bean(g, .14, [s * 1.0, .3, .4], [0, 0, s * .6], false));
        head = [1.2, .8, .1]; top = [0, 1.4, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('patolli', body);
  // ペタテン: the rules course's guide (images/atlas/av/petaten-1.webp — node tools/boss-render.js --id petaten-1)
  AtlasBoss3D.guide('petaten', 'patolli', { body: 'petaten', c: [0xd8bd7c, 0x1b120d, 0xd8452c] });
})();
