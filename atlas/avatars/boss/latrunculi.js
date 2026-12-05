/* アトラモ（ボス）の体 — ルドゥス・ラトルンクロルム（latrunculi）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/latrunculi-spec.md「アトラモ」）。
   7体の体はどれもこのゲームの道具・記録そのもの：
     bone    ロマメェ（Lv.1–3）     骨の駒（旋盤で削ったV溝の円盤を3枚重ね、裏にVI）、羊の巻き毛と耳。R 羊飼いのフェルト帽、SR トガの肩帯
     glass   ガラスニャン（Lv.4–6） ローマガラスのドーム形の駒（虹色の風化）、猫の耳としっぽ。R 吹きガラスの竿、SR 首飾り
     helm    ヨウヘイツネ（Lv.7–9） 兜の駒（大理石の兜と台座＝「兵士の遊び」の傭兵）、狐の耳としっぽ。R グラディウス、SR 赤いマント
     tablet  ウァロホー（Lv.10–12） 蝋板（二つ折りのタブラ・ケラタ、いちばん古い記録を書いた学者）、フクロウの羽角。R 尖筆、SR 白いトガ
     scroll  シジンチュン（Lv.13–15）詩のパピルスの巻物（オウィディウスが詠んだ）、鳥の羽としっぽ。R 月桂冠、SR 竪琴
     scutum  レギオガミ（Lv.16–18） 軍団の盾（赤い湾曲した盾に8×8の盤と鷲）、狼の耳としっぽ。R 兜の羽飾り、SR マントと投げ槍
     slab    ピソオン（Lv.19–20, UR）掘り出された石の盤（8×8の刻線、欠けた縁）、たてがみは兜の駒の輪（『ピソ頌』の名手）。R 月桂冠、SR 紫のマント、UR 金
   案内役 tabula（タブラッコ）：生きたポンペイの赤い盤（低い台、上に8×8の格子と駒）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell: ell0, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn: capeOn0 } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const LADDER = { 1: { col: 0x9a968c, mix: .82, pat: 'stone', rough: .8 }, 2: { col: 0xa04050, mix: .82, pat: 'marble', rough: .25, cc: .7 }, 3: { col: 0x1a3a7a, mix: .85, pat: 'goldglass', rough: .1, cc: 1, gems: [0x2a6ad8, 0x2ac87a, 0xd8283c] } }   // stone → coloured marble → glass with gold leaf (Roman counters);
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
  // the patterned face's frame in this game's form: a Roman tabula ansata — a moulded rim with the dovetail "handles" left and right
  const FRAME = (g, p, w, h, fm, t, tier) => {
    [[0, h / 2 + t / 2, w + 2 * t, t], [0, -h / 2 - t / 2, w + 2 * t, t], [-w / 2 - t / 2, 0, t, h], [w / 2 + t / 2, 0, t, h]].forEach(([x, y, bw, bh]) => K.sq(g, fm, [p.x + x, p.y + y, p.z + t * .25], [bw, bh, t * .7], .3));
    const sh = new T.Shape(), a = h * .42, L = .22 + tier * .05; sh.moveTo(0, -a * .35); sh.lineTo(L, -a); sh.lineTo(L, a); sh.lineTo(0, a * .35); sh.closePath();
    [-1, 1].forEach(s => { const m = mesh(new T.ExtrudeGeometry(sh, { depth: t * .6, bevelEnabled: false }), fm); m.position.set(p.x + s * (w / 2 + t), p.y, p.z); if (s < 0) m.rotation.y = Math.PI, m.position.z += t * .6; g.add(m); }); };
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
  // R: more of the game's own pieces laid out at the feet (a craftsman's set grows)
  const setOut = (g, cols, kind = 'disc') => { for (let i = 0; i < 6; i++) { const a = Math.PI * (.15 + i / 5 * .7), p = [Math.cos(a) * .95, .05, .35 + Math.sin(a) * .45], m = fixed(cols[i % cols.length], { rough: .35 });
    if (kind === 'die') { const d = K.sq(g, m, [p[0], .1, p[2]], [.18, .18, .18], .3, [0, a, 0]); } else put(g, cyl(.11, .11, .07, m, 20), p); } };



  // (2026-12-05 review) the kit's generic hats read as add-ons: only this game's own headgear stays; the Lv is carried by the tool's material
  const capeOn = () => {};   // (review) capes are generic costume
  const GENERIC_HAT = new Set(['cap', 'straw', 'crown', 'turban', 'tiara', 'mortar', 'bigcrown', 'bandana', 'helmet', 'beret', 'tophat', 'wizard', 'hood']);
  const hat = (g, kind, hc, L, p, s = .8, rx = -.08, rz = 0) => { if (GENERIC_HAT.has(kind)) return new T.Group(); const hg = new T.Group(); HATS[kind](hg, hc, L); hg.userData.acc = true; hg.scale.setScalar(s * 1.2); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatF = (x, y, z) => (u, v) => ({ p: V3(x + u, y + v, z), n: V3(0, 0, 1) });
  const cylS = (cy, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(Math.sin(a) * r, cy + v, Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  // an 8×8 grid (the board's lines) drawn on a decal: col = the line colour, bg = the field (null: transparent)
  const grid = (key, col, bg, cracks) => K.decal('ltb-' + key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, W); }
    x.strokeStyle = col; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { const p = 8 + i * (W - 16) / 8; x.beginPath(); x.moveTo(p, 8); x.lineTo(p, W - 8); x.stroke(); x.beginPath(); x.moveTo(8, p); x.lineTo(W - 8, p); x.stroke(); }
    if (cracks) { x.strokeStyle = 'rgba(60,50,40,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * .1, W * .9); x.lineTo(W * .35, W * .62); x.lineTo(W * .3, W * .4); x.moveTo(W * .8, W * .05); x.lineTo(W * .7, W * .3); x.stroke(); } });
  // the helmet counter (the game's default piece): a Roman helmet with crest and cheek guards, on a stand and plinth (h tall)
  const helmPiece = (m, crest, h = .5) => { const g = new T.Group(), s = h / .5;
    put(g, cyl(.16 * s, .18 * s, .06 * s, m, 20), [0, .03 * s, 0]); put(g, cyl(.06 * s, .09 * s, .12 * s, m, 16), [0, .12 * s, 0]);
    blob(g, m, [0, .3 * s, 0], [.15 * s, .14 * s, .16 * s]); put(g, tor(.15 * s, .02 * s, m), [0, .24 * s, 0], [Math.PI / 2, 0, 0]);
    blob(g, crest || m, [0, .45 * s, -.01 * s], [.03 * s, .07 * s, .14 * s]); return g; };
  // ゲーム専用の帽子：フェルトの羊飼い帽（ピレウス）
  HATS.ltpileus = (g, c, L) => { const m = pl(c[0] || 0xc8a070, { rough: .9 }); blob(g, m, [0, .2, -.02], [.4, .44, .4]); put(g, tor(.42, .05, m), [0, .02, 0], [Math.PI / 2, 0, 0]); };

  function body(sp, tier) {
    HEADS.length = 0; FACES.length = 0;
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    const crimson = 0x8a2f72;
    if (k === 'bone') {
      // ロマメェ: a turned bone counter — three discs with V grooves stacked, the face on the round front of the top one; sheep's curls and ears
      const B = fixed(0xf2e8d2, { rough: .55 }), G = fixed(0xb8a888, { rough: .7 });
      [[.24, .5], [.7, .48], [1.16, .52]].forEach(([y, r], i) => { put(g, cyl(r, r * 1.02, .4, B, 40), [0, y, 0]); [-.12, .12].forEach(d => put(g, tor(r + .005, .022, G), [0, y + d, 0], [Math.PI / 2, 0, 0])); });
      const cy = 1.66, r = .58; blob(g, B, [0, cy, 0], [r, r * .8, r * .9]);
      const wool = pl(0xfffaf2, { rough: .95 }); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; blob(g, wool, [Math.cos(a) * .4, cy + .34 + Math.sin(a) * .16, -.06], [.16, .14, .16]); }
      [-1, 1].forEach(s => { blob(g, pl(0xf2e8d2), [s * .6, cy + .04, -.04], [.18, .07, .1], [0, 0, s * .4]); blob(g, pl(0xffc8d0), [s * .6, cy + .04, .01], [.1, .04, .05], [0, 0, s * .4]); });
      [-1, 1].forEach(s => blob(g, B, [s * .55, .78, .06], [.09, .17, .09], [0, 0, s * .5]));
      const hs = ell(V3(0, cy, 0), [r, r * .8, r * .9]);
      eyes = face(g, hs, { er: .085, gap: .2, v: -.02, eyes: 'sleepy', mouth: 'w', mw: .07, by: .1, bx: .13 });
      if (R1) hat(g, 'ltpileus', m.hc || [0xc8a070], L, [0, cy + .46, -.04], .72);
      if (R2) { const sm = pl(m.sc || crimson); K.sq(g, sm, [.08, .7, .44], [.2, .9, .06], .5, [0, 0, -.5]); }
      head = [1.1, .8, .1]; top = [0, cy + 1.0, 0, 0];
    } else if (k === 'glass') {
      // ガラスニャン: a domed counter of Roman glass, sea-green with an iridescent weathering crust; cat's ears and tail
      const GL = fixed(0x6fbfa8, { rough: .12, rim: .5 }), IR = M({ color: 0xd8c8ff, transparent: true, opacity: .35, roughness: .2, depthWrite: false });
      const cy = .9; blob(g, GL, [0, cy, 0], [.82, .78, .78]); put(g, cyl(.8, .78, .2, GL, 40), [0, .2, 0]); const ir = blob(g, IR, [.1, cy + .1, .04], [.8, .7, .76]); noShadow(ir);
      [[-.3, .4], [.4, .2], [.1, .6]].forEach(([u, v]) => blob(g, fixed(0xfff4c8, { rough: .5 }), [u, cy + v, .7 - Math.abs(u) * .3], [.08, .05, .02]));
      [-1, 1].forEach(s => { put(g, cone(.18, .32, GL, 4), [s * .4, cy + .74, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .6]); put(g, cone(.09, .18, pl(0xffc8d0), 4), [s * .4, cy + .72, .01], [0, Math.PI / 4, -s * .3], [1, 1, .4]); });
      [0, 1, 2, 3].forEach(i => blob(g, GL, [.6 + i * .1, .3 + i * .2, -.5 - i * .04], [.08, .1, .08]));
      [-1, 1].forEach(s => blob(g, GL, [s * .25, .06, .5], [.14, .07, .18]));
      const hs = ell(V3(0, cy, 0), [.82, .78, .78]);
      eyes = face(g, hs, { er: .1, gap: .26, v: .1, mouth: 'w', mw: .08, by: .12, bx: .14 });
      if (R1) setOut(g, [0x9ad8f0, 0x2a6ab0, 0xf4f4f8]);
      if (R1) { held = new T.Group(); put(held, cyl(.025, .025, 1.0, fixed(0x5a5a62, { rough: .3 }), 8), [0, 0, 0]); blob(held, fixed(0x9ad8f0, { rough: .1, rim: .5 }), [0, .56, 0], .14); held.position.set(-.9, .8, .3); held.rotation.z = -.3; }
      if (R2) { put(g, tor(.6, .04, pl(0xd8b040)), [0, .44, .02], [Math.PI / 2 - .2, 0, 0]); [-.3, 0, .3].forEach((a, i) => blob(g, gemM([0x46c8a0, 0xd8283c, 0x3a6ad8][i]), [Math.sin(a) * .62, .36 - Math.abs(a) * .1, Math.cos(a) * .55 + .05], .06)); }
      head = [1.2, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'helm') {
      // ヨウヘイツネ: the helmet counter — a marble Roman helmet (dome, brim, cheek guards, a crest) on its stand and plinth, the face
      // under the brim; fox ears out of the helmet and a fox tail
      const MB = fixed(0xf0ece4, { rough: .45 }), CR = pl(m.cc || 0xc83a3a);
      put(g, cyl(.62, .7, .2, MB, 32), [0, .1, 0]); put(g, cyl(.26, .36, .4, MB, 24), [0, .4, 0]);
      const cy = 1.25, hr = [.62, .62, .62]; blob(g, pl(0xff9a4a), [0, cy - .05, .02], [.52, .5, .5]);
      blob(g, MB, [0, cy + .22, -.03], [.66, .5, .64]); put(g, tor(.64, .05, MB), [0, cy + .02, -.02], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => blob(g, MB, [s * .5, cy - .2, .14], [.1, .26, .2], [0, 0, s * .15]));
      for (let i = 0; i < 7; i++) blob(g, CR, [0, cy + .74 - Math.sin(i / 6 * Math.PI) * -.08, .4 - i * .14], [.06, .16, .08]);
      [-1, 1].forEach(s => { put(g, cone(.12, .28, pl(0xff9a4a), 4), [s * .5, cy + .56, -.1], [0, Math.PI / 4, -s * .5], [1, 1, .5]); });
      [0, 1, 2].forEach(i => blob(g, i === 2 ? pl(0xfff4e6) : pl(0xff9a4a), [.55 + i * .14, .7 + i * .16, -.45 - i * .04], [.18 - i * .03, .2, .16]));
      const hs = ell(V3(0, cy - .05, .02), [.52, .5, .5]);
      eyes = face(g, hs, { er: .08, gap: .18, v: -.04, mouth: 'w', mw: .07, by: .08, bx: .12 }); if (rank >= .3) brows(g, hs, .18, .12);
      blob(g, fixed(INK), [0, cy - .14, .52], [.05, .035, .03]);
      if (R1) setOut(g, [0xf4f0e6, 0x2a2a30]);
      if (R1) { held = new T.Group(); put(held, mesh(new T.BoxGeometry(.08, .7, .02), fixed(0xd8dde6, { rough: .25 })), [0, .35, 0]); put(held, mesh(new T.BoxGeometry(.24, .05, .06), fixed(0xc8a040)), [0, 0, 0]); put(held, cyl(.04, .04, .16, pl(0x6a4028), 8), [0, -.1, 0]); held.position.set(-.8, .7, .3); held.rotation.z = .5; }
      if (R2) capeOn(g, pl(m.cape || 0xc83a3a));
      head = [1.2, .8, .1]; top = [0, cy + 1.0, 0, 0];
    } else if (k === 'tablet') {
      // ウァロホー: a wax tablet — a two-leaved wooden diptych, black wax with the grid and words scratched in it, a stylus; owl tufts
      const WD = pl(0x9a6a40, { rough: .6 }), WX = fixed(0x2a2420, { rough: .5 }), cy = 1.1;
      K.sq(g, WD, [0, cy, 0], [1.2, 1.6, .18], .15); K.sq(g, WD, [0, cy, -.16], [1.2, 1.6, .14], .15);
      const wx = put(g, mesh(new T.PlaneGeometry(1.0, .9), M({ map: K.X.canvasTex('ltb-wax', 200, 180, (x, W, H) => { x.fillStyle = '#3a2e26'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d8c8a0'; x.lineWidth = 3;
        for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(20 + i * 20, 20); x.lineTo(20 + i * 20, 100); x.stroke(); x.beginPath(); x.moveTo(20, 20 + i * 20); x.lineTo(100, 20 + i * 20); x.stroke(); }
        x.font = 'italic bold 22px serif'; x.fillStyle = '#d8c8a0'; x.fillText('LATRVN', 112, 50); x.fillText('CVLI', 120, 80); x.fillText('M·VARRO', 30, 150); }), roughness: .5 })), [0, cy - .3, .095]); noShadow(wx);
      put(g, mesh(new T.PlaneGeometry(1.0, .44), fixed(0xf2ecdc, { rough: .6 })), [0, cy + .45, .093]);
      [-1, 1].forEach(s => put(g, cone(.14, .34, WD, 4), [s * .45, cy + .9, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      [-1, 1].forEach(s => { blob(g, WD, [s * .7, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, WD, [s * .26, .08, .2], [.16, .08, .2]); post(g, WD, [s * .26, .1, .1], [s * .26, cy - .8, 0]); });
      const fs = flatF(0, cy + .45, .1);
      eyes = face(g, fs, { er: .09, gap: .22, v: 0, mouth: 'none', by: .08, bx: .14 });
      put(g, cone(.05, .12, fixed(0xe8a040), 8), [0, cy + .36, .14], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => put(g, tor(.13, .018, fixed(0x2a2233)), [s * .22, cy + .45, .12]));
      if (R1) { held = new T.Group(); put(held, cyl(.025, .01, .6, fixed(0xc8a040, { rough: .3 }), 8), [0, 0, 0]); put(held, mesh(new T.BoxGeometry(.08, .04, .02), fixed(0xc8a040)), [0, .3, 0]); held.position.set(-.82, 1.0, .3); held.rotation.z = .4; }
      if (R2) { const tg = pl(0xf6f2e8, { rough: .9 }); K.sq(g, tg, [.3, cy - .1, .14], [.42, 1.5, .08], .5, [0, 0, -.35]); put(g, tor(.1, .03, pl(crimson)), [.52, cy + .46, .16]); }
      head = [1.2, .7, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'scroll') {
      // シジンチュン: a papyrus scroll of the poems standing on end, half unrolled into wings with lines of verse; a bird's beak, crest and tail
      const PP = pl(0xe8d8a8, { rough: .8 }), RD = pl(0x8a5a30);
      put(g, cyl(.38, .38, 1.5, PP, 32), [0, .95, 0]); [.2, 1.7].forEach(y => { put(g, cyl(.1, .1, .1, RD, 12), [0, y, 0]); blob(g, RD, [0, y + (y > 1 ? .07 : -.07), 0], .08); });
      const vs = K.decal('ltb-verse', 128, 200, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#efe0b0'; x.fillRect(0, 0, W, H); x.fillStyle = '#5a4030'; for (let i = 0; i < 9; i++) x.fillRect(10, 14 + i * 20, W - 20 - (i % 3) * 14, 5); });
      [-1, 1].forEach(s => { const sh = put(g, mesh(new T.PlaneGeometry(.7, 1.1), vs), [s * .66, 1.05, .1], [0, -s * .4, s * .25]); sh.material.side = T.DoubleSide; put(g, cyl(.08, .08, 1.12, PP, 12), [s * 1.0, 1.15, -.02], [0, 0, s * .25]); });
      put(g, cone(.08, .2, fixed(0xffa940), 12), [0, 1.28, .45], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(m.cc || 0xc83a7a), [(i - 1) * .1, 1.86, -.02], [.05, .16, .05], [0, 0, (i - 1) * .4]));
      [0, 1, 2].forEach(i => blob(g, pl(0xd8c8e8), [(i - 1) * .14, .3, -.42], [.06, .05, .22], [-.5, 0, 0]));
      const hs = cylS(1.4, .39);
      eyes = face(g, hs, { er: .085, gap: .17, v: 0, mouth: 'none', by: .08, bx: .12 });
      [-1, 1].forEach(s => blob(g, pl(0xffa940), [s * .2, .05, .3], [.12, .04, .16]));
      if (R1) hat(g, 'laurel', m.hc || [0x6ad37a], L, [0, 1.76, -.02], .8, -.1);
      if (R2) { held = new T.Group(); const lm = fixed(0xc8a040, { rough: .3 }); [-1, 1].forEach(s => post(held, lm, [s * .12, 0, 0], [s * .2, .5, 0], .025)); post(held, lm, [-.22, .5, 0], [.22, .5, 0], .025); put(held, cyl(.16, .16, .06, pl(0x9a6a40), 16), [0, 0, 0], [Math.PI / 2, 0, 0]); [-.06, 0, .06].forEach(x0 => post(held, fixed(0xffffff), [x0, .03, .03], [x0, .48, .03], .006)); held.position.set(-.82, .7, .4); }
      head = [1.1, .7, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'scutum') {
      // レギオガミ: a legion's shield (scutum) — a curved red rectangle with the 8×8 board painted on it and a bronze boss with an eagle;
      // the wolf's head over its top edge, ears, a tail behind
      const RD = pl(0xb8282a, { rough: .55 }), BR = fixed(0xc8a040, { rough: .3 }), GR = pl(0x8a8a92);
      const sh = mesh(new T.CylinderGeometry(1.1, 1.1, 1.6, 32, 1, true, -.6, 1.2), RD); sh.material.side = T.DoubleSide; put(g, sh, [0, .98, -.7]);
      const gd = mesh(new T.CylinderGeometry(1.115, 1.115, 1.1, 32, 1, true, -.42, .84), grid('scutum', '#f0d070', null)); gd.material.side = T.FrontSide; put(g, gd, [0, .92, -.7]); noShadow(gd);
      [-1, 1].forEach(s => blob(g, BR, [s * .6, .98, .32], [.05, .7, .05]));
      blob(g, BR, [0, .92, .42], [.2, .2, .1]); blob(g, BR, [0, .96, .5], [.12, .06, .04]); [-1, 1].forEach(s => blob(g, BR, [s * .12, .98, .49], [.1, .04, .02], [0, 0, s * .3]));
      const cy = 2.0; blob(g, GR, [0, cy, .0], [.5, .44, .46]); blob(g, pl(0xf0ece6), [0, cy - .12, .3], [.26, .18, .2]);
      [-1, 1].forEach(s => put(g, cone(.14, .32, GR, 4), [s * .3, cy + .4, -.04], [0, Math.PI / 4, -s * .25], [1, 1, .5]));
      [-1, 1].forEach(s => blob(g, GR, [s * .62, 1.6, .38], [.12, .1, .1]));
      [0, 1, 2].forEach(i => blob(g, GR, [.7 + i * .12, .5 + i * .14, -.6], [.15, .18, .14]));
      [-1, 1].forEach(s => blob(g, GR, [s * .3, .06, .3], [.16, .07, .2]));
      const hs = ell(V3(0, cy, 0), [.5, .44, .46]);
      eyes = face(g, hs, { er: .08, gap: .18, v: .06, mouth: 'none', by: .08, bx: .12 }); brows(g, hs, .18, .2);
      blob(g, fixed(INK), [0, cy - .06, .5], [.06, .04, .03]);
      if (R1) { const hm = fixed(0xc8ccd8, { rough: .4 }); blob(g, hm, [0, cy + .18, -.02], [.52, .3, .5]); for (let i = 0; i < 6; i++) blob(g, pl(0xc83a3a), [0, cy + .48 + Math.sin(i / 5 * Math.PI) * .1, .3 - i * .14], [.06, .14, .08]); }
      if (R2) { capeOn(g, pl(m.cape || 0xc83a3a)); held = new T.Group(); post(held, pl(0x8a5a30), [0, -.8, 0], [0, .9, 0], .025); put(held, cone(.04, .3, fixed(0xd8dde6, { rough: .25 }), 6), [0, 1.05, 0]); held.position.set(-1.1, 1.0, .2); }
      head = [1.3, .9, .1]; top = [0, cy + .9, 0, 0];
    } else if (k === 'slab' || k === 'tabula') {
      const guide = k === 'tabula';
      if (!guide) {
        // ピソオン (UR): a board just dug up — a stone slab with the 8×8 lines cut in it, chipped corners, soil at the foot, standing; its mane
        // is a ring of helmet counters (black basalt and white marble), the face on a smooth patch above the grid
        const ST = pl(0xb8b0a0, { rough: .9 }), cy = 1.15;
        K.sq(g, ST, [0, cy, 0], [1.3, 1.7, .26], .3);
        const gd = put(g, mesh(new T.PlaneGeometry(1.04, 1.04), grid('slab', '#5a5246', null, true)), [0, cy - .3, .132]); noShadow(gd);
        [[-.62, .78], [.6, -.8]].forEach(([x0, y0]) => blob(g, ST, [x0, cy + y0, 0], [.12, .1, .14]));
        blob(g, pl(0x7a5a3a, { rough: 1 }), [0, .06, .05], [.9, .1, .5]); [-.5, .4, .7].forEach((x0, i) => blob(g, pl(0x9a8a70, { rough: 1 }), [x0, .1, .4 - i * .2], [.1, .07, .1]));
        for (let i = 0; i < 12; i++) { const a = -.15 + i / 11 * (Math.PI + .3); const p = helmPiece(i % 2 ? (fixed(0x2a2a2e, { rough: .4 })) : (fixed(0xf0ece4, { rough: .45 })), null, .36); p.position.set(Math.cos(a) * .86, cy + .3 + Math.sin(a) * .7, -.14); p.rotation.z = a - Math.PI / 2; g.add(p); }
        K.sq(g, fixed(0xd8d0c0, { rough: .7 }), [0, cy + .46, .13], [.8, .5, .04], .4);
        [-1, 1].forEach(s => { blob(g, pl(0xe8b860), [s * .5, cy + .82, .02], [.14, .14, .08]); blob(g, pl(0xffd0b0), [s * .5, cy + .82, .07], [.08, .08, .04]); });
        put(g, cyl(.03, .03, .6, pl(0xe8b860), 8), [.75, .5, -.3], [0, 0, -.6]); blob(g, pl(0x8a5a30), [.98, .7, -.3], [.1, .12, .1]);
        const fs = flatF(0, cy + .46, .155);
        eyes = face(g, fs, { er: .085, gap: .2, v: .02, mouth: 'smile', mw: .07, my: .14, by: .08, bx: .14 }); brows(g, fs, .2, .17);
        [-1, 1].forEach(s => blob(g, ST, [s * .78, cy - .2, .06], [.12, .2, .12], [0, 0, s * .5]));
        if (R1) hat(g, 'laurel', m.hc || [0x6ad37a], L, [0, cy + .95, -.02], .9, -.05);
        if (R2) capeOn(g, pl(m.cape || 0x6a2358));
        if (L) { const n0 = g.children.length; for (let q = 0; q < 2; q++) { const p = helmPiece(goldM(), null, .3); p.position.set(q ? .28 : -.28, cy - .3, .16); g.add(p); } }
        head = [1.3, .8, .1]; top = [0, cy + 1.3, 0, 0];
      } else {
        // タブラッコ, the rules guide: a living board — a low Pompeian-red slab, the 8×8 grid on its top with a few counters, the face on the front
        const RD = pl(0xa83226, { rough: .6 }), BK = pl(0x2a2224), cy = .48, S = [1.7, .8, 1.5];
        K.sq(g, BK, [0, .12, 0], [1.8, .24, 1.6], .25); K.sq(g, RD, [0, cy + .06, 0], S, .25);
        const gt = put(g, mesh(new T.PlaneGeometry(1.4, 1.24), grid('tabula', '#f0d8a8', '#b83a2c')), [0, cy + .47, 0], [-Math.PI / 2, 0, 0]); noShadow(gt);
        [[-2, -1, 1], [1, -2, 0], [0, 1, 1], [2, 2, 0], [-1, 2, 0]].forEach(([i, j, w]) => { const p = helmPiece(w ? fixed(0xf0ece4, { rough: .45 }) : fixed(0x2a2a2e, { rough: .4 }), null, .32); p.position.set(i * .175 + .09, cy + .47, j * .155 + .08); g.add(p); });
        const fs = flatF(0, cy + .06, S[2] / 2 + .004);
        eyes = face(g, fs, { er: .1, gap: .3, v: .04, mouth: 'open', mw: .08, my: .2, by: .1, bx: .17 });
        [-1, 1].forEach(s => { const p = helmPiece(s < 0 ? fixed(0x2a2a2e, { rough: .4 }) : fixed(0xf0ece4, { rough: .45 }), null, .4); p.position.set(s * 1.0, .3, .4); g.add(p); });
        head = [1.2, .8, .1]; top = [0, 1.7, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('latrunculi', body);
  // タブラッコ: the rules course's guide (images/atlas/av/tabula-1.webp — node tools/boss-render.js --id tabula-1)
  AtlasBoss3D.guide('tabula', 'latrunculi', { body: 'tabula', c: [0xa83226, 0xf0d8a8, 0x2a2224] });
})();
