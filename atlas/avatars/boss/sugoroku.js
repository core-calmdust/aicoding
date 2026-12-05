/* アトラモ（ボス）の体 — 盤双六（sugoroku、博物館の木画紫檀双六局で遊ぶ本双六）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/museum-spec.md「本双六のアトラモ」）。
   7体の体はどれも盤双六の道具・それを伝える物そのもの：
     piece   ナラニャン（Lv.1–3）       白黒の平たい駒（白い駒を立てた体、黒い駒の手）、猫の耳としっぽ。R 烏帽子、SR 狩衣の襟
     dice    スゴロクジカ（Lv.4–6）     象牙色の賽2つを重ねた体、鹿の角と耳。R 角に紅白の紐、SR 錦の袋
     tsutsu  ケントウホー（Lv.7–9）     賽を振る筒（黒漆に金の帯）、フクロウの羽角（唐から盤双六を持ち帰った遣唐使）。R 烏帽子、SR 唐風の袍
     soshi   ショウナゴピョン（Lv.10–12）和綴じの草子（『枕草子』、表紙に題箋）、兎の耳。R 花の髪飾り、SR 重ねの襟（十二単の色目）
     sai     サイノメコン（Lv.13–15）   思いどおりにならない「双六の賽」（転がる大きな賽）と賀茂川の波、狐の耳としっぽ。R 山法師の裹頭、SR 波のマント
     azekura ショウソウタカ（Lv.16–18） 正倉院の校倉（三角の木を組んだ壁・高床・寄棟の屋根）、鷹のくちばしと翼。R 屋根の金の飾り、SR 扉の錦
     ban     テンピョウドラ（Lv.19–20, UR）木画紫檀双六局そのもの（紫檀の盤、象牙・木の象嵌の花、両側に12ずつの月形）、竜の角と頭としっぽ。UR 金と星
   博物館の盤双六にはルールの案内役がないので、案内役は作らない。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell: ell0, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn: capeOn0 } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const LADDER = { 1: { col: 0xa02018, mix: .9, pat: 'urushi', rough: .15, cc: 1 }, 2: { col: 0x5a0c10, mix: 1, pat: 'nashiji', rough: .15, cc: 1, sheen: 0xffe0a0 }, 3: { col: 0x120c0e, mix: .92, pat: 'makie', rough: .12, cc: 1, sheen: 0xffe8b0, gems: [0x3a8ae8, 0xc83ac8, 0x22b890] } }   // plain wood → urushi lacquer → deep red lacquer sprinkled with nashiji gold → maki-e with raden (bridal furnishings);
  // Lv = the game tool's own material, climbing that game's historical materials (2026-12-05, LADDER above): only the tool parts change —
  // heads, ears and faces (anything inside a creature head), hats, held tools and decals keep theirs; the game's patterns (decals) stay on top.
  const HEAD_MAT = true;   // sugoroku: the dragon's arms and tail share its skin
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
    nashiji(x, W) { for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${230 + (i % 3) * 8},${180 + (i % 5) * 10},60,${.55 + (i % 4) * .1})`; x.fillRect((i * 37) % W, (i * 61 + (i >> 3)) % W, 1.6, 1.6); } },
    makie(x, W) { x.strokeStyle = '#f0c040'; x.lineWidth = 2.6; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= W; i += 3) x.lineTo(i, 30 + k * 36 + Math.sin(i / 9 + k) * 6); x.stroke(); }
      for (let i = 0; i < 16; i++) { const px = 6 + (i * 29) % 116, py = 8 + (i * 47) % 112; x.fillStyle = ['#1a6ad8', '#22b890', '#c83ac8', '#1aa8e8'][i % 4]; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14, py + 3); x.lineTo(px + 8, py + 15); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(px + 2, py + 2, 2, 1.2); } },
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
  // the patterned face's frame in this game's form: a lacquered sugoroku-board edge with the iron (gilt from SR) corner fittings of a bridal furnishing
  const FRAME = (g, p, w, h, fm, t, tier) => { const km = tier >= 2 ? fixed(0xd8b060, { rough: .3 }) : fixed(0x3a3a40, { rough: .4 });
    [[0, h / 2 + t / 2, w + 2 * t, t], [0, -h / 2 - t / 2, w + 2 * t, t], [-w / 2 - t / 2, 0, t, h], [w / 2 + t / 2, 0, t, h]].forEach(([x, y, bw, bh]) => K.sq(g, fm, [p.x + x, p.y + y, p.z + t * .25], [bw, bh, t * .7], .15));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const cx = p.x + a * (w / 2 + t / 2), cy = p.y + b * (h / 2 + t / 2), z = p.z + t * .7, L = t * 2.4;
      K.sq(g, km, [cx - a * L / 2 + a * t / 2, cy, z], [L, t * 1.1, t * .2], .2); K.sq(g, km, [cx, cy - b * L / 2 + b * t / 2, z], [t * 1.1, L, t * .2], .2); blob(g, fixed(0x1a1a1e), [cx, cy, z + t * .1], t * .22); }); };
  // the game's own pieces set out at the feet, more of them each Lv (3 / 5 / 7), the later ones in the Lv's material — for the bodies whose steps read weakly at small size
  const WEAKP = new Set(["sai", "azekura", "ban"]), PCOL = [0x1e1a1e, 0xfaf6ee];
  const pieces = (g, tier) => { const n = [0, 3, 5, 7][tier]; for (let i = 0; i < n; i++) { const a = Math.PI * (.12 + i / 6 * .76), x = Math.cos(a) * 1.0, z = .3 + Math.sin(a) * .5;
      const col = tier >= 2 && i >= 3 ? LADDER[tier].col : PCOL[i % PCOL.length], m = fixed(col, { rough: .35 });
      put(g, cyl(.11, .11, .06, m, 20), [x, .03, z]); } };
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
  const PIPS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
  // a die (s across, centre c) with pips on the given faces; the 1 red as on Japanese dice
  const die = (g, s, bm, c, faces) => { K.sq(g, bm, c, [s, s, s], .3); const h = s / 2, st = s * .26, r = s * .08, ink = fixed(0x2a2420, { rough: .5 }), red = fixed(0xc8283a, { rough: .5 });
    const ax = { top: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], right: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], left: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], front: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    Object.keys(faces).forEach(f => { const n = faces[f], [u, v, w] = ax[f]; PIPS[n].forEach(([a, b]) => { const rr = n === 1 ? r * 1.8 : r; const p = [0, 1, 2].map(k => c[k] + (u[k] * a + v[k] * b) * st + w[k] * h * .985); const d = blob(g, n === 1 ? red : ink, p, [w[0] ? rr * .3 : rr, w[1] ? rr * .3 : rr, w[2] ? rr * .3 : rr]); noShadow(d); }); }); };
  const lacq = (hex, o = {}) => fixed(hex, Object.assign({ rough: .25, rim: .2 }, o));
  // the board's face: rosewood with ivory flower inlays, the 12 crescent marks on each long side and the centre bar
  const banTex = gold => K.decal('sgb-ban' + (gold ? 'g' : ''), 160, 256, (x, W, H) => { x.fillStyle = gold ? '#e8c060' : '#5a2a1c'; x.fillRect(0, 0, W, H);
    x.strokeStyle = gold ? '#fff0b0' : '#d8c09a'; x.lineWidth = 4; x.strokeRect(6, 6, W - 12, H - 12); x.beginPath(); x.moveTo(8, H / 2); x.lineTo(W - 8, H / 2); x.stroke();
    x.fillStyle = gold ? '#fff6d0' : '#efe2c4'; for (let i = 0; i < 12; i++) { const y = 18 + i * (H - 36) / 11 + (i >= 6 ? 6 : 0) - (i >= 6 ? 0 : 0); [[18, 1], [W - 18, -1]].forEach(([cx, d]) => { x.beginPath(); x.arc(cx, y, 9, -Math.PI / 2, Math.PI / 2, d < 0); x.fill(); }); }
    const flower = (cx, cy, r) => { x.fillStyle = gold ? '#fff' : '#e8d8b0'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .6, r * .35, a, 0, 7); x.fill(); } x.fillStyle = gold ? '#c8962a' : '#3a8a6a'; x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); };
    flower(W / 2, H * .26, 16); flower(W / 2, H * .74, 16); x.strokeStyle = gold ? '#fff' : '#cdb48a'; x.lineWidth = 2; [[W / 2, H * .26], [W / 2, H * .74]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.stroke(); }); });
  // ゲーム専用の帽子：山法師の裹頭（白い布で頭を包み、目だけ出す）
  HATS.sgkato = (g, c, L) => { const m = pl(0xf4f2ec, { rough: .95 }); blob(g, m, [0, .1, -.04], [.6, .44, .58]); [-1, 1].forEach(s => blob(g, m, [s * .52, -.24, .06], [.16, .3, .26])); blob(g, m, [0, -.46, .3], [.4, .16, .2]); };

  function body(sp, tier) {
    HEADS.length = 0; FACES.length = 0;
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'piece') {
      // ナラニャン: a white piece of ban-sugoroku stood on its edge like a wheel — the face on its flat side; black pieces for paws; cat's ears and tail
      const WH = fixed(0xf6f0e2, { rough: .4 }), BK = fixed(0x26242a, { rough: .35 }), cy = 1.0, R = .78;
      put(g, cyl(R, R, .42, WH, 48), [0, cy, 0], [Math.PI / 2, 0, 0]); put(g, tor(R - .02, .04, fixed(0xd8ccb4, { rough: .5 })), [0, cy, .21]);
      [-1, 1].forEach(s => { put(g, cone(.18, .3, WH, 4), [s * .46, cy + .74, 0], [0, Math.PI / 4, -s * .4], [1, 1, .5]); put(g, cone(.09, .16, pl(0xffc8d0), 4), [s * .46, cy + .72, .05], [0, Math.PI / 4, -s * .4], [1, 1, .4]); });
      [-1, 1].forEach(s => { put(g, cyl(.16, .16, .1, BK, 24), [s * .84, cy - .12, .1], [0, 0, Math.PI / 2]); put(g, cyl(.16, .16, .1, BK, 24), [s * .3, .08, .2]); });
      [0, 1, 2, 3].forEach(i => blob(g, WH, [.62 + i * .08, .3 + i * .16, -.3], [.07, .09, .07]));
      const fs = flatF(0, cy, .215);
      eyes = face(g, fs, { er: .09, gap: .24, v: .08, eyes: 'sleepy', mouth: 'w', mw: .07, by: .1, bx: .14 });
      if (R1) hat(g, 'eboshi', m.hc || [0x2a2a38], L, [0, cy + .74, -.1], .8, -.05);
      if (R2) { const cm = pl(m.cc || 0x2f6a44); [-1, 1].forEach(s => K.sq(g, cm, [s * .3, cy - .58, .2], [.4, .2, .1], .5, [0, 0, s * .4])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.4, 0, 0];
    } else if (k === 'dice') {
      // スゴロクジカ: two dice of antler ivory stacked — the lower one the body, the upper one the head; deer antlers and ears
      const IV = fixed(0xf0e4c8, { rough: .45 });
      die(g, .86, IV, [0, .5, 0], { front: 5, right: 3, top: 2 });
      const hc = [0, 1.36, .04], S = .82; die(g, S, IV, hc, { right: 6, left: 4 });
      [-1, 1].forEach(s => { post(g, pl(0xc89a64), [s * .2, hc[1] + .4, hc[2] - .1], [s * .45, hc[1] + .95, hc[2] - .2], .035); post(g, pl(0xc89a64), [s * .36, hc[1] + .74, hc[2] - .16], [s * .16, hc[1] + 1.0, hc[2] - .2], .028); post(g, pl(0xc89a64), [s * .42, hc[1] + .86, hc[2] - .2], [s * .66, hc[1] + 1.04, hc[2] - .22], .025);
        put(g, cone(.1, .24, IV, 8), [s * .5, hc[1] + .3, hc[2] - .04], [0, 0, -s * 1.2], [1, 1, .5]); });
      blob(g, fixed(INK), [0, hc[1] - .14, hc[2] + S / 2 + .02], [.05, .04, .03]);
      [-1, 1].forEach(s => { blob(g, IV, [s * .52, .6, .06], [.08, .16, .08], [0, 0, s * .5]); blob(g, pl(0x8a5a30), [s * .24, .05, .2], [.12, .05, .16]); });
      const fs = flatF(hc[0], hc[1], hc[2] + S / 2 + .004);
      eyes = face(g, fs, { er: .085, gap: .2, v: .08, mouth: 'smile', mw: .06, my: .26, by: .1, bx: .12 });
      if (R1) setOut(g, [0xfaf6ee, 0xfaf6ee, 0xc8283a], 'die');
      if (R1) [-1, 1].forEach(s => { put(g, tor(.06, .02, pl(s < 0 ? 0xc8283a : 0xffffff)), [s * .4, hc[1] + .8, hc[2] - .17], [0, 0, 0]); blob(g, pl(s < 0 ? 0xc8283a : 0xffffff), [s * .44, hc[1] + .62, hc[2] - .15], [.025, .14, .02]); });
      if (R2) { const nb = M({ map: K.X.canvasTex('sgb-nishiki', 64, 64, (x, W) => { x.fillStyle = '#8a2030'; x.fillRect(0, 0, W, W); x.fillStyle = '#e8c060'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 5, 0, 7); x.fill(); } }), roughness: .8 }); held = new T.Group(); blob(held, nb, [0, 0, 0], [.2, .24, .16]); put(held, tor(.1, .025, pl(0xe8c060)), [0, .2, 0], [Math.PI / 2, 0, 0]); held.position.set(-.7, .5, .3); }
      head = [1.1, .8, .1]; top = [0, hc[1] + 1.1, 0, 0];
    } else if (k === 'tsutsu') {
      // ケントウホー: the dice cup (tsutsu) of black lacquer with gold bands — the owl of the envoy who brought the game from Tang
      const LQ = lacq(0x1e1a1e), GB = L ? lacq(0x8a2030) : goldM(), cy = 1.0;
      put(g, cyl(.52, .58, 1.6, LQ, 40), [0, cy, 0]); [.36, 1.0, 1.64].forEach(y => put(g, tor(y > 1.5 ? .53 : y > .9 ? .555 : .575, .03, GB), [0, y, 0], [Math.PI / 2, 0, 0]));
      blob(g, LQ, [0, cy + .8, 0], [.52, .08, .52]); die(g, .24, fixed(0xf0e4c8, { rough: .45 }), [.18, cy + .95, -.05], { top: 1, front: 3 });
      [-1, 1].forEach(s => put(g, cone(.12, .3, LQ, 4), [s * .38, cy + .94, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      const fz = .56; K.sq(g, fixed(0xf6efe0, { rough: .6 }), [0, cy + .38, fz - .02], [.7, .42, .06], .5);
      const fs = flatF(0, cy + .38, fz + .015);
      [-1, 1].forEach(s => put(g, tor(.12, .02, GB), [s * .18, cy + .4, fz + .02]));
      eyes = face(g, fs, { er: .08, gap: .18, v: .02, mouth: 'none', by: .06, bx: .12 });
      put(g, cone(.04, .1, fixed(0xe9a040), 8), [0, cy + .3, fz + .05], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => { blob(g, LQ, [s * .62, cy - .1, .06], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xe9a040), [s * .24, .05, .32], [.12, .05, .16]); });
      if (R1) hat(g, 'eboshi', m.hc || [0x2a2a38], L, [0, cy + .9, -.12], .78, -.05);
      if (R2) { const rb = pl(m.rc || 0x8a3a3a); [-1, 1].forEach(s => K.sq(g, rb, [s * .42, cy - .2, .2], [.3, 1.1, .3], .5, [0, 0, s * .12])); put(g, tor(.6, .04, goldM()), [0, cy - .78, 0], [Math.PI / 2, 0, 0]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.4, 0, 0];
    } else if (k === 'soshi') {
      // ショウナゴピョン: a thread-bound book (the soshi of the Pillow Book) standing — a paper cover with the title slip, the stitching
      // on its spine; rabbit ears
      const CV = pl(0xe8c8d0, { rough: .8 }), cy = 1.08, S = [1.12, 1.56, .28];
      K.sq(g, CV, [0, cy, 0], S, .12); K.sq(g, fixed(0xfbf6ec, { rough: .7 }), [.04, cy, 0], [1.08, 1.5, .24], .1);
      K.sq(g, fixed(0xfaf6ee, { rough: .6 }), [.22, cy + .3, S[2] / 2 + .002], [.26, .9, .02], .3);
      const ts = put(g, mesh(new T.PlaneGeometry(.18, .8), K.decal('sgb-title', 40, 180, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a2233'; x.font = 'bold 30px "Noto Serif CJK JP","Hiragino Mincho ProN",serif'; x.textAlign = 'center'; ['枕', '草', '子'].forEach((ch, i) => x.fillText(ch, W / 2, 40 + i * 50)); })), [.22, cy + .3, S[2] / 2 + .015]); noShadow(ts);
      [-.6, -.2, .2, .6].forEach(y => { blob(g, pl(0x8a2030), [-.5, cy + y, S[2] / 2 + .005], [.03, .03, .01]); put(g, cyl(.008, .008, .2, pl(0x8a2030), 4), [-.5, cy + y, 0], [Math.PI / 2, 0, 0]); });
      [-1, 1].forEach(s => { blob(g, CV, [s * .24, cy + 1.08, -.04], [.12, .36, .08], [0, 0, -s * .12]); blob(g, pl(0xffc8d0), [s * .24, cy + 1.08, .01], [.06, .26, .04], [0, 0, -s * .12]); });
      const fs = flatF(-.14, cy - .36, S[2] / 2 + .004);
      eyes = face(g, fs, { er: .08, gap: .17, v: .04, mouth: 'smile', mw: .06, my: .12, by: .08, bx: .12 });
      [-1, 1].forEach(s => { blob(g, CV, [s * .66, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xfbfaf4), [s * .24, .06, .2], [.14, .07, .2]); post(g, pl(0xfbfaf4), [s * .24, .1, .1], [s * .24, cy - .74, 0]); });
      if (R1) setOut(g, [0x1e1a1e, 0xfaf6ee]);
      if (R1) [[-.3, 0xff8fb0], [0, 0xffd65a], [.3, 0xff8fb0]].forEach(([x0, col]) => blob(g, pl(col), [x0, cy + .84, .1], .07));
      if (R2) { [0xd8607a, 0xf0c040, 0x3a8a6a, 0x6a3a8a, 0xfbfaf4].forEach((col, i) => K.sq(g, pl(col, { rough: .8 }), [0, cy - .82 + i * .06, .02], [1.2 - i * .04, .08, .36], .4)); }
      head = [1.1, .7, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'sai') {
      // サイノメコン: the die that would not obey (the cloistered emperor's "dice of sugoroku") — a big die tumbling on its corner over the
      // waves of the Kamo river; a fox's ears and tail. R: the warrior monk's white head-wrap (the third thing he could not control)
      const IV = fixed(0xf6f0e2, { rough: .45 }), cy = 1.1, S = 1.0;
      const dg = new T.Group(); die(dg, S, IV, [0, 0, 0], { top: 1, right: 3, left: 2 }); dg.position.set(0, cy, 0); dg.rotation.set(.2, .25, .28); g.add(dg);
      const wv = pl(0x3a7ac8, { rough: .5 }), wf = fixed(0xf4f8ff, { rough: .6 });
      for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * Math.PI * 1.3; const x0 = Math.sin(a) * .8, z0 = Math.cos(a) * .55; blob(g, wv, [x0, .22, z0], [.24, .2, .18]); blob(g, wf, [x0 + .04, .38, z0 + .06], [.12, .05, .08]); }
      [-1, 1].forEach(s => { put(g, cone(.14, .32, pl(0xff9a4a), 4), [s * .3, cy + .74, -.06], [0, Math.PI / 4, -s * .3], [1, 1, .5]); });
      [0, 1, 2].forEach(i => blob(g, i === 2 ? pl(0xfff4e6) : pl(0xff9a4a), [.6 + i * .14, .6 + i * .18, -.5], [.17 - i * .03, .2, .15]));
      const fs = flatF(-.02, cy + .02, S / 2 + .09);
      eyes = face(g, fs, { er: .08, gap: .2, v: .12, mouth: 'w', mw: .06, my: .32, by: .1, bx: .12 }); brows(g, fs, .2, .3);
      if (R1) hat(g, 'sgkato', [0xf4f2ec], L, [0, cy + .5, .02], .82, -.05);
      if (R2) { const cm = pl(0x2a5a9a); capeOn(g, cm); }
      head = [1.2, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'azekura') {
      // ショウソウタカ: the Shosoin storehouse — walls of triangular logs (azekura), raised on posts, a hipped tiled roof; the hawk's
      // beak and wings at its sides, the face on the doors
      const WD = pl(0x8a6a48, { rough: .8 }), DK = pl(0x5a4430, { rough: .8 }), RF = pl(0x3a3a42, { rough: .6 }), cy = 1.0;
      [-1, 1].forEach(a => [-1, 1].forEach(b => put(g, cyl(.06, .07, .5, DK, 10), [a * .5, .25, b * .4])));
      for (let i = 0; i < 7; i++) { const y = .58 + i * .14; [[0, .48, 1.2, 0], [0, -.48, 1.2, 0], [.6, 0, .96, Math.PI / 2], [-.6, 0, .96, Math.PI / 2]].forEach(([x0, z0, len, ry]) => { const lg = put(g, cyl(.08, .08, len, i % 2 ? WD : DK, 3), [x0, y, z0], [0, ry, Math.PI / 2]); lg.rotation.x = Math.PI / 6; }); }
      K.sq(g, pl(0x7a5a3a), [0, cy + .06, 0], [1.1, .96, .9], .1);
      const rf = put(g, cone(1.05, .6, RF, 4), [0, 1.86, 0], [0, Math.PI / 4, 0], [1, 1, .85]); 
      K.sq(g, pl(0x5a3420), [0, cy - .2, .6], [.5, .5, .04], .3); put(g, cyl(.02, .02, .48, fixed(0x2a2018), 6), [0, cy - .2, .63]);
      K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy + .26, .6], [.66, .34, .03], .4);
      const fs = flatF(0, cy + .26, .62);
      eyes = face(g, fs, { er: .075, gap: .18, v: .02, mouth: 'none', by: .06, bx: .12 }); brows(g, fs, .18, .14);
      put(g, cone(.06, .16, fixed(0xffc040), 8), [0, cy + .16, .68], [Math.PI / 2 + .6, 0, 0]);
      [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2].forEach(i => blob(wg, i ? pl(0x8a6a4a) : pl(0xf4e6d0), [0, -i * .12, -i * .05], [.08, .4 - i * .06, .18])); wg.position.set(s * .76, 1.1, 0); wg.rotation.z = s * .3; g.add(wg); });
      if (R1) [-1, 1].forEach(s => put(g, cone(.06, .2, fixed(0xd8b040, { rough: .3 }), 8), [s * .5, 2.18, 0], [0, 0, -s * .5]));
      if (R2) { const nb = M({ map: K.X.canvasTex('sgb-nishiki2', 64, 64, (x, W) => { x.fillStyle = '#2f6a44'; x.fillRect(0, 0, W, W); x.fillStyle = '#e8c060'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 5, 0, 7); x.fill(); } }), roughness: .8 }); K.sq(g, nb, [0, cy - .2, .63], [.52, .5, .03], .3); }
      head = [1.3, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'ban') {
      // テンピョウドラ (UR): the marquetry rosewood sugoroku board itself, stood up — rosewood with ivory inlaid flowers and the 12 crescent
      // marks on each side, the dividing bar; the dragon's head on top with horns, its tail behind. SSR / UR gold and the stars
      const RW = lacq(0x4a2018, { rough: .4 }), cy = 1.05, S = [1.0, 1.66, .3];
      K.sq(g, RW, [0, cy, 0], S, .12);
      const bt = put(g, mesh(new T.PlaneGeometry(.92, 1.56), banTex(false)), [0, cy, S[2] / 2 + .004]); noShadow(bt);
      [-1, 1].forEach(a => [-1, 1].forEach(b => put(g, cyl(.06, .08, .14, RW, 12), [a * .38, .07, b * .1])));
      const hc = V3(0, cy + 1.08, .06), GR = pl(0x2f6a44); blob(g, GR, [0, cy + 1.08, .06], [.42, .34, .38]);
      blob(g, GR, [0, cy + .98, .38], [.24, .16, .18]); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .08, cy + 1.02, .55], [.025, .02, .02]));
      [-1, 1].forEach(s => { put(g, cone(.05, .3, L ? fixed(0xfff4dc) : goldM(), 8), [s * .2, cy + 1.42, -.04], [-.3, 0, -s * .3]); blob(g, GR, [s * .4, cy + 1.14, -.02], [.1, .06, .14], [0, 0, s * .4]); });
      [0, 1, 2, 3].forEach(i => blob(g, GR, [.3 + i * .14, .3 + i * .12, -.32 - i * .1], [.12 - i * .02, .12 - i * .02, .14]));
      [-1, 1].forEach(s => blob(g, GR, [s * .6, cy + .3, .06], [.1, .18, .1], [0, 0, s * .5]));
      const hs = ell(hc, [.42, .34, .38]);
      eyes = face(g, hs, { er: .075, gap: .17, v: .06, mouth: 'none', by: .06, bx: .12 }); brows(g, hs, .17, .2);
      if (R1) hat(g, 'bigcrown', m.hc || [0xffd65a], L, [0, cy + 1.36, .02], .55, -.05);
      if (R2) capeOn(g, pl(m.cape || 0x6a3a8a));
      head = [1.3, .9, .1]; top = [0, cy + 1.8, 0, 0];
    }
    if (WEAKP.has(k)) pieces(g, tier);
    grade(g, tier);
    if (held) g.add(held);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('sugoroku', body);
})();
