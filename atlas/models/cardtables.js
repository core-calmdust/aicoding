/* =====================================================================
   The card games on the portal's chabudai — showcase models in the spirit of
   the Solitaire mat (table3d.js MODELS.solitaire: a baize top on a wooden rim, real
   cards with printed faces): each game's 2D table rebuilt as a small 3D table.
     poker      an oval table: teal baize, a padded black leather rail on a walnut edge,
                the printed POKER logo, five community cards (a flop and a turn), two hole
                cards, chip stacks, the dealer button
     blackjack  a half-moon table: the printed arc "BLACKJACK PAYS 3 TO 2", seven betting
                circles, the dealer's hand (one card face down), a player's hand, chips, the
                card shoe and the discard tray
     baccarat   a rounded table: the PLAYER / BANKER boxes, the curved betting layout, both
                hands dealt (a natural 9 for the Banker), chips, the shoe
     guandan    (2026-12-07) a deep red table: three pairs on the table, a hand with both jokers, the other seats' backs
     hanafuda   (2026-12-07) a dark teal table with the game's own card pictures (card/hanafuda/img/cards)
     hearts     (2026-12-07) the blue felt, a trick with the queen of spades, your hand, rose backs, taken tricks, a score pad
     bridge     (2026-12-07) a square purple table: the dummy in suit columns, quitted tricks, the 4♠ bid card
   Cards: the same printed faces / back as the Solitaire mat (cream face, red lattice back).
   Static showcases: these games are played in 2D (atlas/app.js CARD2D).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const { M, mesh, RB, canvasTex, wood } = X;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const SUIT = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const CW = 1.04, CD = 1.46, CH = .03;

  /* ---------- shared parts ---------- */
  function face(r, s) {   // the Solitaire mat's card face
    return canvasTex('solC' + r + s, 160, 224, (c, w, h) => {
      c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); const red = s === 1 || s === 2; c.fillStyle = red ? '#c0232e' : '#1f1f26';
      c.font = 'bold 44px Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(RK[r - 1], 12, 10); c.font = '34px serif'; c.fillText(SUIT[s], 14, 56);
      if (r > 10) { c.strokeStyle = '#a8873f'; c.lineWidth = 4; c.strokeRect(40, 36, 80, 152); c.font = 'italic bold 70px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RK[r - 1], 80, 112); }
      else { c.font = '96px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(SUIT[s], 84, 128); }
    });
  }
  function joker(red) {   // グアンダン's two jokers: JOKER down the corners and a star in the middle (red = the big one)
    return canvasTex('gdJoker' + (red ? 'R' : 'B'), 160, 224, (c, w, h) => {
      c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, h); const col = red ? '#c0232e' : '#1f1f26'; c.fillStyle = col;
      c.font = 'bold 22px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; 'JOKER'.split('').forEach((ch, i) => { c.fillText(ch, 18, 22 + i * 22); c.save(); c.translate(w - 18, h - 22 - i * 22); c.rotate(Math.PI); c.fillText(ch, 0, 0); c.restore(); });
      c.strokeStyle = '#a8873f'; c.lineWidth = 3; c.strokeRect(36, 30, 88, 164);
      c.save(); c.translate(w / 2, h / 2); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 36; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
      c.fillStyle = red ? '#e8b730' : '#9aa3ad'; c.fill(); c.lineWidth = 3; c.strokeStyle = col; c.stroke(); c.restore();
    });
  }
  const backTex = () => canvasTex('solBack', 160, 224, (c, w, h) => { c.fillStyle = '#9b1c2b'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; for (let i = -h; i < w + h; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } c.strokeStyle = '#fbf3e2'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); });
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function card(g, r, s, up, x, y, z, ry = 0) {
    const edge = mat('edge', () => M({ color: 0xf2ead8, roughness: .6 })), mb = mat('back', () => M({ map: backTex(), roughness: .5, bump: false }));
    const top = up ? mat('f' + r + s, () => M({ map: r === 'JR' || r === 'JB' ? joker(r === 'JR') : face(r, s), roughness: .45, bump: false })) : mb;
    const m = mesh(RB(CW, CH, CD, .012, 1), [edge, edge, top, mb, edge, edge], x, y + CH / 2, z); m.rotation.y = ry; g.add(m); return m;
  }
  // a casino chip: a short cylinder with a printed face (rim stripes, a ring and the value)
  const CHIP = { 1: ['#e9e4d8', '#1d1f2a'], 5: ['#c8262f', '#ffffff'], 25: ['#1f7a4c', '#ffffff'], 100: ['#1c1d24', '#ffffff'], 500: ['#6a2b9a', '#ffffff'] };
  function chipTex(v) {
    return canvasTex('chip' + v, SZ(128), SZ(128), (c, w) => {
      const [bg, fg] = CHIP[v], r = w / 2; c.fillStyle = bg; c.beginPath(); c.arc(r, r, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = fg; for (let k = 0; k < 8; k++) { c.save(); c.translate(r, r); c.rotate(k / 8 * Math.PI * 2); c.fillRect(-w * .05, -r, w * .1, r * .26); c.restore(); }
      c.strokeStyle = fg; c.globalAlpha = .7; c.lineWidth = w * .02; c.beginPath(); c.arc(r, r, r * .62, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = fg; c.font = `bold ${Math.round(w * .26)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(v), r, r + w * .02);
    });
  }
  const chipGeo = () => mat('chipGeo', () => new (T().CylinderGeometry)(.3, .3, .07, 28));
  function chips(g, x, y, z, list) {   // list: values bottom → top
    list.forEach((v, k) => {
      const side = mat('cs' + v, () => M({ color: parseInt(CHIP[v][0].slice(1), 16), roughness: .4 })), tp = mat('ct' + v, () => M({ map: chipTex(v), roughness: .35, bump: false }));
      const m = mesh(chipGeo(), [side, tp, tp], x + (k % 3 === 1 ? .015 : 0), y + .035 + k * .07, z + (k % 2 ? .01 : 0)); m.rotation.y = k * .7; g.add(m);
    });
  }
  // the table: a baize top (printed layout on a canvas) inside a padded leather rail on a wooden edge.
  // shape(ctx2d-like path builder for a THREE.Shape, inset) gives the outline
  function table(key, shapeFn, W, D, printFn, felt) {   // felt: [centre, edge] of the baize (default: the casino green)
    const TT = T(), g = new TT.Group();
    // shapeFn draws in plan coordinates (x right, z towards the player); the shape's y is −z (rotateX(−π/2) below turns it back)
    const outline = inset => { const s = new TT.Shape(), q = { moveTo: (x, z) => s.moveTo(x, -z), lineTo: (x, z) => s.lineTo(x, -z), absarc: (x, z, r, a0, a1, cw) => s.absarc(x, -z, r, -a0, -a1, !cw) }; shapeFn(q, inset); return s; };
    // wooden edge (bottom) and leather rail (top), extruded rings
    // (the outline as clean points: no repeated point where a line meets an arc or the path closes — those broke the
    // triangulation of the ring: see-through patches and a notch in the rail)
    const pts = inset => { const out = []; for (const p of outline(inset).getPoints(40)) { const q = out[out.length - 1]; if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 1e-4) out.push(p); } if (out.length > 2 && out[0].distanceTo(out[out.length - 1]) < 1e-4) out.pop(); return out; };
    const ring = (outer, inner, h, bev) => { const s = new TT.Shape(pts(outer)); s.holes.push(new TT.Path(pts(inner)));
      const geo = new TT.ExtrudeGeometry(s, { depth: h, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 1 }); geo.rotateX(-Math.PI / 2); return geo; };
    const woodM = mat('rimWood', () => M({ map: wood('ctWood', '#6a3f22', '#341a0b'), roughness: .38, clearcoat: .5, clearcoatRoughness: .25 }));
    const leather = mat('leather', () => M({ color: 0x1e1814, roughness: .72, metalness: 0, envMapIntensity: .35 }));   // padded leather: satin, not glossy (at a low angle a clear coat mirrored the room's wood: the rail looked see-through)
    g.add(mesh(ring(0, .5, .32, .04), woodM, 0, 0, 0));
    g.add(mesh(ring(.06, .52, .16, .1), leather, 0, .38, 0));
    // the rings' inner walls (round the hole) come out of the extrusion facing away from the baize: seen from across the
    // table they were culled and the far rail looked see-through — both rings are drawn double-sided
    woodM.side = leather.side = T().DoubleSide;
    // the baize: a flat shape with the printed layout (UVs from the plan view)
    const top = new TT.ShapeGeometry(new TT.Shape(pts(.48)), 1); top.rotateX(-Math.PI / 2);
    const P = top.attributes.position, UV = top.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, P.getX(i) / W + .5, .5 - P.getZ(i) / D);
    const tex = canvasTex(key, SZ(1024), Math.round(SZ(1024) * D / W), (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h * .45, w * .05, w / 2, h / 2, w * .62); gr.addColorStop(0, (felt || [])[0] || '#24806a'); gr.addColorStop(1, (felt || [])[1] || '#0e4a3c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.04)`; c.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); }
      c.save(); c.scale(w / W, h / D); c.translate(W / 2, D / 2); printFn(c); c.restore();
    });
    const baize = mesh(top, M({ map: tex, roughness: .95, bump: false }), 0, .3, 0); baize.receiveShadow = true; g.add(baize);
    // a dark base under the baize (seen through nothing, casts the table's shadow)
    { const bm = M({ color: 0x0b2a22 }); bm.shadowSide = TT.DoubleSide;   // (a one-sided plane facing up casts nothing in three's shadow pass: the cards' and chips' shadows fell through the table)
      const bs = mesh(new TT.ShapeGeometry(new TT.Shape(pts(.4)), 1).rotateX(-Math.PI / 2), bm, 0, .02, 0); bs.castShadow = true; bs.receiveShadow = false; g.add(bs); }
    g.userData.top = .31;
    return g;
  }
  const ink = (c, a = .4) => { c.strokeStyle = `rgba(232,228,214,${a})`; c.fillStyle = `rgba(232,228,214,${a})`; };
  const text = (c, s, x, y, size, a = .5, font = 'Georgia, serif', ls = 0) => { ink(c, a); c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (ls) { try { c.letterSpacing = ls + 'px'; } catch (e) {} } c.fillText(s, x, y); if (ls) { try { c.letterSpacing = '0px'; } catch (e) {} } };
  const arcText = (c, s, cx, cy, R, a0, a1, size, a = .5) => { ink(c, a); c.font = `${size}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = s.length; for (let i = 0; i < n; i++) { const t = a0 + (a1 - a0) * (i + .5) / n; c.save(); c.translate(cx + Math.cos(t) * R, cy + Math.sin(t) * R); c.rotate(t - Math.PI / 2); c.fillText(s[i], 0, 0); c.restore(); } };
  function shoe(g, x, z, ry) {   // a card shoe: a dark wooden box with a slanted front and the deck inside
    const TT = T(), sg = new TT.Group(), box = mat('shoe', () => M({ color: 0x2a1c14, roughness: .35, clearcoat: .5 }));
    sg.add(mesh(RB(1.3, .55, 1.8, .06, 2), box, 0, .275, 0));
    const deck = mesh(new TT.BoxGeometry(1.08, .3, 1.5), [mat('edge', () => M({ color: 0xf2ead8, roughness: .6 })), mat('edge'), mat('back', () => M({ map: backTex(), roughness: .5, bump: false })), mat('edge'), mat('edge'), mat('edge')], 0, .5, .05); sg.add(deck);
    const lip = mesh(RB(1.3, .1, .3, .03, 1), box, 0, .2, .95); lip.rotation.x = -.5; sg.add(lip);
    sg.position.set(x, .31, z); sg.rotation.y = ry; g.add(sg);
  }

  /* ---------- poker: an oval table ---------- */
  X.MODELS.poker = function () {
    const W = 10.4, D = 6.4;
    const oval = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = b; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, 0, r, Math.PI / 2, Math.PI * 1.5, false); };
    const g = table('pkFelt', oval, W, D, c => {
      ink(c, .25); c.lineWidth = .04; c.beginPath(); const a = W / 2 - 1.3, b = D / 2 - 1.3; c.moveTo(-a + b, -b); c.lineTo(a - b, -b); c.arc(a - b, 0, b, -Math.PI / 2, Math.PI / 2); c.lineTo(-a + b, b); c.arc(-a + b, 0, b, Math.PI / 2, Math.PI * 1.5); c.stroke();
      for (let i = 0; i < 5; i++) { c.lineWidth = .025; c.strokeRect(-2.9 + i * 1.2 - .52, -.95, 1.04, 1.46); }
      text(c, 'POKER', 0, 1.15, .52, .32, 'Georgia, serif', 3); text(c, 'WORLD BOARD GAME ATLAS', 0, 1.65, .2, .28, 'Georgia, serif', 2);
    });
    const Y = g.userData.top;
    [[12, 0, 1], [7, 1, 1], [7, 3, 1], [2, 2, 1]].forEach(([r, s], i) => card(g, r, s, true, -2.9 + i * 1.2, Y, -.22));   // flop + turn (the river still to come)
    card(g, 1, 0, true, -.35, Y, 1.75, -.12); card(g, 1, 2, true, .45, Y + CH, 1.7, .1);   // your hole cards: aces
    card(g, 1, 0, false, -3.4, Y, -1.6, .5); card(g, 1, 0, false, -3.1, Y + CH, -1.55, .35);   // an opponent's
    card(g, 1, 0, false, 3.2, Y, -1.5, -.4); card(g, 1, 0, false, 3.5, Y + CH, -1.6, -.55);
    chips(g, -1.3, Y, .95, [25, 25, 5, 5, 5]); chips(g, -.7, Y, 1.0, [100, 100, 25]); chips(g, .9, Y, -1.55, [5, 5, 1, 1]);
    chips(g, -3.6, Y, .3, [100, 100, 100, 25, 25, 25, 5]); chips(g, 3.6, Y, .2, [500, 100, 100, 25]);
    const TT = T(), btn = mesh(new TT.CylinderGeometry(.24, .24, .06, 28), [mat('dbs', () => M({ color: 0xf4efe2, roughness: .4 })), mat('dbt', () => M({ map: canvasTex('dealerBtn', 128, 128, (c, w) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, w); c.fillStyle = '#1d1f2a'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DEALER', w / 2, w / 2); }), roughness: .4, bump: false })), mat('dbt')], 1.6, Y + .03, 1.6);
    g.add(btn);
    g.scale.setScalar(.93);
    return g;
  };

  /* ---------- blackjack: a half-moon table ---------- */
  X.MODELS.blackjack = function () {
    const R = 5.4, D0 = 1.1;   // the round side faces the players (near), the straight side the dealer (far)
    // the plan (x, z) spans −R…R and −D0…R − D0
    const W = 2 * R, D = R + D0, cz = (R - D0) / 2;
    const g0 = table('bjFelt', (s, k) => { const r = R - k; s.moveTo(-r, -D0 + k - cz); s.lineTo(r, -D0 + k - cz); s.absarc(0, -D0 + k - cz, r, 0, Math.PI, false); }, W, D, c => {
      const oz = -D0 - cz;
      arcText(c, 'BLACKJACK PAYS 3 TO 2', 0, oz, 3.25, Math.PI * .78, Math.PI * .22, .34, .5);
      arcText(c, 'DEALER MUST STAND ON ALL 17s', 0, oz, 2.75, Math.PI * .72, Math.PI * .28, .18, .38);
      ink(c, .32); c.lineWidth = .05; c.beginPath(); c.arc(0, oz, 2.3, Math.PI * .2, Math.PI * .8); c.stroke(); c.beginPath(); c.arc(0, oz, 1.95, Math.PI * .2, Math.PI * .8); c.stroke();
      arcText(c, 'INSURANCE PAYS 2 TO 1', 0, oz, 2.12, Math.PI * .7, Math.PI * .3, .15, .45);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (.12 + i * .76 / 6); ink(c, .4); c.lineWidth = .045; c.beginPath(); c.arc(Math.cos(a) * 4.15, oz + Math.sin(a) * 4.15, .42, 0, Math.PI * 2); c.stroke(); }
    });
    const g = g0, Y = g.userData.top, oz = -D0 - cz;
    // dealer: a ten up, the hole card down
    card(g, 10, 1, true, -.6, Y, oz + .95); card(g, 1, 0, false, .5, Y, oz + .95);
    // the middle seat: a soft 19 (ace + eight) with a bet
    const a3 = Math.PI * .5, sx = Math.cos(a3) * 4.15, sz = oz + Math.sin(a3) * 4.15;
    card(g, 1, 3, true, sx - .3, Y, sz - 1.3, -.1); card(g, 8, 2, true, sx + .1, Y + CH, sz - 1.15, .12);
    chips(g, sx, Y, sz, [25, 25, 5, 5]);
    [1, 2, 4, 5].forEach(i => { const a = Math.PI * (.12 + i * .76 / 6); chips(g, Math.cos(a) * 4.15, Y, oz + Math.sin(a) * 4.15, i % 2 ? [100, 25] : [5, 5, 5]); });
    // the dealer's chip rack along the straight side
    const TT = T(), rack = mat('rack', () => M({ color: 0x2a1c14, roughness: .35, clearcoat: .5 }));
    g.add(mesh(RB(3.6, .2, .7, .05, 2), rack, 0, Y + .1, oz + .1));
    [100, 25, 5, 1, 500].forEach((v, i) => { for (let k = 0; k < 3; k++) { const m = mesh(chipGeo(), [mat('cs' + v, () => M({ color: parseInt(CHIP[v][0].slice(1), 16), roughness: .4 })), mat('ct' + v, () => M({ map: chipTex(v), roughness: .35, bump: false })), mat('ct' + v)], -1.44 + i * .72, Y + .32, oz + .1 - .12 + k * .12); m.rotation.x = Math.PI / 2; g.add(m); } });
    shoe(g, 3.6, oz + .9, -.5);
    g.scale.setScalar(.9);
    return g;
  };

  /* ---------- baccarat: a rounded table with the PLAYER / BANKER layout ---------- */
  X.MODELS.baccarat = function () {
    const W = 10.4, D = 6.8;
    const rr = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = 2.6 - k; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
    const g = table('bcFelt', rr, W, D, c => {
      ink(c, .38); c.lineWidth = .045; [-1, 1].forEach(s => c.strokeRect(s * 1.55 - 1.25, -2.65, 2.5, 1.7));
      [['PLAYER', -1.55], ['BANKER', 1.55]].forEach(([t, x]) => { ink(c, .45); c.lineWidth = .03; c.strokeRect(x - .75, -2.95, 1.5, .4); text(c, t, x, -2.75, .24, .6, 'Georgia, serif', 2); });
      const oz = -4.6; ['PLAYER 1:1', 'BANKER 0.95:1', 'TIE 8:1'].forEach((t, i) => { const R0 = 7.6 - i * .75; ink(c, .35); c.lineWidth = .04; c.beginPath(); c.arc(0, oz, R0, Math.PI * .3, Math.PI * .7); c.stroke(); arcText(c, t, 0, oz, R0 - .38, Math.PI * .62, Math.PI * .38, .26, .48); });
      ink(c, .35); c.beginPath(); c.arc(0, oz, 5.35, Math.PI * .3, Math.PI * .7); c.stroke();
    });
    const Y = g.userData.top;
    // Player: 4 + 3 = 7; Banker: K + 9 = 9 (a natural)
    card(g, 4, 2, true, -2.0, Y, -1.8, -.05); card(g, 3, 0, true, -1.1, Y, -1.8, .05);
    card(g, 13, 3, true, 1.1, Y, -1.8, -.04); card(g, 9, 1, true, 2.0, Y, -1.8, .06);
    chips(g, -.1, Y, .55, [100, 100, 25]); chips(g, -2.4, Y, 1.6, [25, 5, 5]); chips(g, 2.3, Y, 1.7, [500, 100]); chips(g, .7, Y, 2.1, [5, 5]);
    shoe(g, 4.0, -1.6, -.4);
    g.scale.setScalar(.93);
    return g;
  };

  /* ---------- グアンダン (2026-12-07): the deep red felt of the game's own table — a trick of three pairs on the table, your hand of
     two decks' worth with both jokers and the level card, the other three seats' backs ---------- */
  X.MODELS.guandan = function () {
    const W = 10.4, D = 7.4;
    const rr = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = 2.2 - k; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
    const g = table('gdFelt', rr, W, D, c => {
      ink(c, .22); c.lineWidth = .03; c.strokeRect(-3.4, -1.75, 6.8, 2.3);
      text(c, '掼蛋', 0, .95, .62, .2, '"Noto Serif SC", "Songti SC", serif'); text(c, 'GUANDAN', 0, 1.5, .24, .26, 'Georgia, serif', 3);
      ink(c, .3); c.lineWidth = .03; c.strokeRect(-4.55, -2.75, 1.3, .62); text(c, 'LEVEL 2', -3.9, -2.44, .2, .5, 'Georgia, serif', 1);
    }, ['#a3262f', '#4e0c14']);
    const Y = g.userData.top;
    // the trick on the table: three pairs 3-3 4-4 5-5, laid overlapping
    [[3, 0], [3, 1], [4, 2], [4, 3], [5, 1], [5, 0]].forEach(([r, s], i) => card(g, r, s, true, -1.55 + i * .62, Y + i * CH, -.7, (i - 2.5) * .02));
    // your hand, fanned: both jokers, the level card (2♥ — the wild one), aces, a king, queens …
    const H = [['JR', 0], ['JB', 0], [2, 1], [1, 0], [1, 1], [13, 2], [12, 3], [12, 0], [10, 1], [7, 2]];
    H.forEach(([r, s], i) => { const t = (i - (H.length - 1) / 2) / H.length, x = t * 5.8, z = 1.8 + Math.abs(t) * .4; card(g, r, s, true, x, Y + i * CH, z, -t * .5); });
    // the other three seats: a short fan of backs each
    const backs = (x, z, ry, n) => { for (let i = 0; i < n; i++) { const t = i - (n - 1) / 2; card(g, 1, 0, false, x + Math.cos(ry) * t * .28, Y + i * CH, z - Math.sin(ry) * t * .28, ry + t * .06); } };
    backs(-4.1, .1, Math.PI / 2, 6); backs(4.1, .1, -Math.PI / 2, 6); backs(0, -2.3, 0, 7);
    g.scale.setScalar(.93);
    return g;
  };

  /* ---------- 花札 (2026-12-07): a dark teal mat with the game's own cards (card/hanafuda/img/cards — CC BY-SA 4.0, see its LICENSE.md):
     eight cards on the field, the black-backed stock, your hand, the other player's backs and a small pile of captures ---------- */
  const HW = .86, HD = 1.42, HH = .05, hfPics = {};
  function hfPic(name) {   // the card's picture, drawn smaller into a canvas (the files are 640 px wide: a fraction of that is plenty on the table)
    if (hfPics[name]) return hfPics[name];
    const TT = T(), cv = document.createElement('canvas'); cv.width = SZ(256); cv.height = SZ(424);
    const cx = cv.getContext('2d'); cx.fillStyle = name.startsWith('back') ? '#1d1b1a' : '#efe6d0'; cx.fillRect(0, 0, cv.width, cv.height);
    const t = new TT.CanvasTexture(cv); t.encoding = TT.sRGBEncoding; t.anisotropy = 4;
    const im = new Image(); im.decoding = 'async'; im.onload = () => { cx.drawImage(im, 0, 0, cv.width, cv.height); t.needsUpdate = true; }; im.src = '../card/hanafuda/img/cards/' + name + '.webp';
    return (hfPics[name] = t);
  }
  function hfCard(g, name, x, y, z, ry = 0) {
    const edge = mat('hfEdge', () => M({ color: 0x1d1b1a, roughness: .6 })), bk = mat('hfBack', () => M({ map: hfPic('back-black'), roughness: .32, clearcoat: .45, clearcoatRoughness: .3, bump: false }));   // (the lacquered black back)
    const top = name ? mat('hf-' + name, () => M({ map: hfPic(name), roughness: .5, bump: false })) : bk;
    const m = mesh(RB(HW, HH, HD, .02, 1), [edge, edge, top, bk, edge, edge], x, y + HH / 2, z); m.rotation.y = ry; g.add(m); return m;
  }
  X.MODELS.hanafuda = function () {
    const W = 10.4, D = 7.4;
    const rr = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = 1.2 - k; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
    const g = table('hfFelt', rr, W, D, c => {
      text(c, '花札', 0, 1.0, .5, .16, '"Noto Serif JP", "Hiragino Mincho ProN", serif'); text(c, 'KOI-KOI', 0, 1.45, .2, .22, 'Georgia, serif', 3);
    }, ['#2b5d68', '#0f2a31']);
    const Y = g.userData.top;
    // the field: two rows of four
    ['jan-tanzaku', 'mar-kasu1', 'may-tane', 'aug-hikari', 'sep-tanzaku', 'nov-tane', 'feb-tane', 'dec-kasu1'].forEach((n, i) => hfCard(g, n, -1.65 + (i % 4) * 1.1, Y, -1.05 + (i / 4 | 0) * 1.62, ((i * 37) % 7 - 3) * .012));
    // the stock: a squared pile of black backs
    for (let i = 0; i < 7; i++) hfCard(g, null, -3.85 + (i % 2) * .012, Y + i * HH, -.2 - (i % 3) * .01, .05 - i * .008);
    // your hand
    const H = ['matsu-tsuru', 'jan-kasu1', 'apr-tane', 'jul-tanzaku', 'oct-tane', 'kiri-houou'];
    H.forEach((n, i) => { const t = (i - (H.length - 1) / 2) / H.length; hfCard(g, n, t * 5.2, Y + i * HH * .6, 2.15 + Math.abs(t) * .3, -t * .4); });
    // the other player's hand (backs) and your captures
    for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 6; hfCard(g, null, t * 4.2, Y + i * HH * .6, -2.3 - Math.abs(t) * .15, t * .3); }
    [['mar-hikari', 0], ['mar-tanzaku', 1], ['kiku-sakazuki', 2]].forEach(([n, i]) => hfCard(g, n, 3.3 + i * .32, Y + i * HH, 1.0 + i * .05, -.08 + i * .05));
    g.scale.setScalar(.93);
    return g;
  };

  /* ---------- shared for ハーツ / コントラクトブリッジ (2026-12-07): a card with a back of its own (each game's default back in 2D) ---------- */
  // an arch of letters over a point, read from the near side (the 2D felts' curved print): centre (cx, cz) below the arch, radius R
  const arch = (c, s, cx, cz, R, span, size, a = .5, ls = 0) => { ink(c, a); c.font = `${size}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = s.length;
    for (let i = 0; i < n; i++) { const t = Math.PI * 1.5 + span * ((i + .5) / n - .5); c.save(); c.translate(cx + Math.cos(t) * R, cz + Math.sin(t) * R); c.rotate(t + Math.PI / 2); c.fillText(s[i], 0, 0); c.restore(); } };
  function cardB(g, r, s, up, x, y, z, ry, back) {
    const edge = mat('edge', () => M({ color: 0xf2ead8, roughness: .6 }));
    const top = up ? mat('f' + r + s, () => M({ map: face(r, s), roughness: .45, bump: false })) : back;
    const m = mesh(RB(CW, CH, CD, .012, 1), [edge, edge, top, back, edge, edge], x, y + CH / 2, z); m.rotation.y = ry || 0; g.add(m); return m;
  }
  const fanOf = (g, n, cx, cz, ry, step, Y, back) => { for (let i = 0; i < n; i++) { const t = i - (n - 1) / 2, c = Math.cos(ry), s = Math.sin(ry);
    cardB(g, 1, 0, false, cx + c * t * step, Y + i * CH, cz - s * t * step + Math.abs(t) * .025 * (Math.abs(c) > .5 ? 1 : 0), ry + t * .045, back); } };

  /* ---------- ハーツ (2026-12-07): the blue felt of the game's own table with its printed arc (HEARTS · WORLD BOARD GAME ATLAS), a trick in the
     middle where the queen of spades has just been dropped on a heart lead, your hand, the other three seats' backs (the rose back: a burgundy
     guilloché with a gold frame and a heart medallion, as in 2D), the tricks already taken and a score pad ---------- */
  function roseBack() {
    return canvasTex('htRoseBack', 160, 224, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w * .35, h); gr.addColorStop(0, '#9b2340'); gr.addColorStop(1, '#4f0b1d'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.save(); c.translate(w / 2, h / 2); c.strokeStyle = 'rgba(255,210,190,.13)'; c.lineWidth = 1; for (let r = 5; r < 140; r += 5) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); } c.restore();
      c.strokeStyle = 'rgba(255,255,255,.05)'; for (let i = -h; i < w + h; i += 7) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h * .58, h); c.stroke(); c.beginPath(); c.moveTo(i + h * .58, 0); c.lineTo(i, h); c.stroke(); }
      c.lineWidth = 6; c.strokeStyle = '#f6ead0'; c.strokeRect(3, 3, w - 6, h - 6); c.lineWidth = 4; c.strokeStyle = '#7b1530'; c.strokeRect(8, 8, w - 16, h - 16);
      c.lineWidth = 2; c.strokeStyle = 'rgba(243,213,138,.8)'; c.strokeRect(12, 12, w - 24, h - 24);
      c.save(); c.translate(w / 2, h / 2); c.strokeStyle = 'rgba(243,213,138,.65)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(243,213,138,.9)'; c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-15, -2, -9, -15, 0, -7); c.bezierCurveTo(9, -15, 15, -2, 0, 9); c.fill(); c.restore();
    });
  }
  X.MODELS.hearts = function () {
    const W = 10.4, D = 7.4, TT = T();
    const rr = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = 2.2 - k; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
    const g = table('htFelt', rr, W, D, c => {
      arch(c, 'HEARTS', 0, 2.1, 3.55, .62, .46, .3);   // (the 2D felt's arc over the trick)
      arch(c, 'WORLD BOARD GAME ATLAS', 0, 2.1, 3.12, .86, .15, .26);
      ink(c, .16); c.lineWidth = .025; c.beginPath(); c.arc(0, .12, 1.5, 0, Math.PI * 2); c.stroke();
    }, ['#2b69a6', '#0f2a4d']);
    const Y = g.userData.top, back = mat('htBack', () => M({ map: roseBack(), roughness: .42, clearcoat: .35, clearcoatRoughness: .35, bump: false }));
    // the trick: West led 5♥, North 10♥, East dropped the Q♠ (no hearts left), you follow with 3♥ — North takes the queen
    [[5, 1, -.78, .15, Math.PI / 2 + .1], [10, 1, 0, -.55, .06], [12, 0, .8, .12, -Math.PI / 2 - .14], [3, 1, .05, .9, -.08]].forEach(([r, s, x, z, ry], i) => cardB(g, r, s, true, x, Y + i * CH, z, ry, back));
    // your hand: hearts and spades left, the 2♣ long gone
    const H = [[1, 0], [11, 0], [4, 0], [13, 1], [8, 1], [2, 1], [12, 2], [6, 2], [10, 3]];   // (three tricks gone and this one played: nine left)
    H.forEach(([r, s], i) => { const t = (i - (H.length - 1) / 2) / H.length; cardB(g, r, s, true, t * 5.4, Y + i * CH, 2.0 + Math.abs(t) * .4, -t * .5, back); });
    fanOf(g, 9, -3.9, .05, Math.PI / 2, .3, Y, back); fanOf(g, 9, 3.9, .05, -Math.PI / 2, .3, Y, back); fanOf(g, 9, 0, -2.4, 0, .3, Y, back);
    // tricks already taken: small squared piles of backs (North's and yours)
    const pile = (x, z, n, ry) => { for (let i = 0; i < n; i++) cardB(g, 1, 0, false, x + (i % 2) * .02, Y + i * CH, z - (i % 3) * .015, ry + (i % 2 ? .04 : -.03), back); };
    pile(2.6, -2.25, 12, -.35);   // (North has taken all three so far)
    // the score pad and a pencil
    const pad = canvasTex('htPad', SZ(256), SZ(320), (c, w, h) => {
      c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(70,110,170,.45)'; c.lineWidth = w * .006; for (let y = h * .2; y < h; y += h * .1) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.strokeStyle = 'rgba(190,60,70,.55)'; [.25, .5, .75].forEach(f => { c.beginPath(); c.moveTo(w * f, h * .06); c.lineTo(w * f, h); c.stroke(); });
      c.fillStyle = '#2b2f45'; c.font = `bold ${Math.round(w * .085)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      ['YOU', 'W', 'N', 'E'].forEach((s, i) => c.fillText(s, w * (.125 + i * .25), h * .13));
      c.font = `${Math.round(w * .09)}px "Comic Sans MS", "Segoe Print", cursive`; c.fillStyle = '#28305a';
      [[3, 8, 13, 2], [5, 21, 13, 13], [26, 21, 13, 18]].forEach((row, j) => row.forEach((v, i) => c.fillText(String(v), w * (.125 + i * .25), h * (.25 + j * .1))));
      c.strokeStyle = '#28305a'; c.lineWidth = w * .008; c.beginPath(); c.moveTo(w * .04, h * .43); c.lineTo(w * .21, h * .3); c.stroke();   // (a moon shot crossed out)
    });
    const padM = mesh(RB(1.2, .06, 1.5, .04, 1), [mat('padE', () => M({ color: 0xe8e0cc, roughness: .8 })), mat('padE'), mat('padT', () => M({ map: pad, roughness: .85, bump: false })), mat('padE'), mat('padE'), mat('padE')], -2.6, Y + .03, -2.2);
    padM.rotation.y = .38; g.add(padM);
    const pen = new TT.Group(), wood = mat('penW', () => M({ color: 0xe9b949, roughness: .5 }));
    const body = mesh(new TT.CylinderGeometry(.055, .055, 1.6, 6), wood, 0, 0, 0); body.rotation.z = Math.PI / 2; pen.add(body);
    const tip = mesh(new TT.ConeGeometry(.055, .2, 6), mat('penT', () => M({ color: 0xe8cfa2, roughness: .7 })), -.9, 0, 0); tip.rotation.z = Math.PI / 2; pen.add(tip);
    const er = mesh(new TT.CylinderGeometry(.057, .057, .16, 10), mat('penE', () => M({ color: 0xe58aa0, roughness: .8 })), .88, 0, 0); er.rotation.z = Math.PI / 2; pen.add(er);
    pen.position.set(-2.35, Y + .13, -2.05); pen.rotation.y = -.75; g.add(pen);
    g.scale.setScalar(.93);
    return g;
  };

  /* ---------- コントラクトブリッジ (2026-12-07): a square card table in the game's purple felt (N / E / S / W printed at the sides), the dummy laid
     face up in four suit columns at North, your hand (the declarer, South), the defenders' backs (the ornate back, the game's default),
     the trick in play, each player's own row of quitted tricks (won upright, lost crosswise — the duplicate way) and the contract
     card 4♠ from the bidding box ---------- */
  const imgTex = (key, url, w, h, bg) => mat('img:' + key, () => { const TT = T(), cv = document.createElement('canvas'); cv.width = SZ(w); cv.height = SZ(h);
    const cx = cv.getContext('2d'); cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height); const t = new TT.CanvasTexture(cv); t.encoding = TT.sRGBEncoding; t.anisotropy = 4;
    const im = new Image(); im.decoding = 'async'; im.onload = () => { const px = cv.width * .045, py = cv.height * .0325; cx.drawImage(im, px, py, cv.width - px * 2, cv.height - py * 2); t.needsUpdate = true; }; im.src = url; return t; });
  X.MODELS.bridge = function () {
    const W = 9.6, D = 9.6;
    const sq = (s, k) => { const a = W / 2 - k, b = D / 2 - k, r = .9 - k * .8; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
    const g = table('brFelt', sq, W, D, c => {
      arch(c, 'CONTRACT BRIDGE', 0, 4.2, 3.4, .82, .34, .28);   // (under the trick, read from South)
      arch(c, 'WORLD BOARD GAME ATLAS', 0, 4.2, 3.0, .74, .14, .24);
      [['N', 0, -4.05, 0], ['E', 4.05, 0, Math.PI / 2], ['S', 0, 4.05, Math.PI], ['W', -4.05, 0, -Math.PI / 2]].forEach(([s, x, z, a]) => { c.save(); c.translate(x, z); c.rotate(a); text(c, s, 0, 0, .34, .3, 'Georgia, serif'); c.restore(); });
    }, ['#6b44a0', '#24123d']);
    const Y = g.userData.top, back = imgTex('brOrnate', '../puzzle/solitaire/img/back-ornate.webp', 160, 224, '#ffffff');
    const bk = mat('brBack', () => M({ map: back, roughness: .45, bump: false }));
    // the dummy (North): four columns, the top card of each nearest the far side, overlapping towards the middle
    const dummy = [[0, [1, 13, 11, 4]], [1, [12, 9, 3]], [2, [10, 7]], [3, [8]]];   // (two tricks gone, the 2♦ just played: ten left; face() suits 0 ♠ 1 ♥ 2 ♦ 3 ♣)
    dummy.forEach(([s, rs], ci) => rs.forEach((r, k) => cardB(g, r, s, true, -1.75 + ci * 1.17, Y + k * CH, -3.1 + k * .42, 0, bk)));
    // your hand (South): eleven left (two tricks quitted, your card to this one still to come)
    const H = [[7, 0], [12, 0], [10, 0], [9, 0], [8, 0], [1, 1], [10, 1], [1, 2], [5, 2], [13, 3], [2, 3]];
    H.forEach(([r, s], i) => { const t = (i - (H.length - 1) / 2) / H.length; cardB(g, r, s, true, .25 + t * 5.0, Y + i * CH, 3.05 + Math.abs(t) * .4, -t * .48, bk); });
    fanOf(g, 10, -3.75, -.45, Math.PI / 2, .28, Y, bk); fanOf(g, 10, 3.75, -.45, -Math.PI / 2, .28, Y, bk);
    // the trick in play: West led the K♦, the dummy's 2♦ (pulled out toward the middle), East's 9♦
    cardB(g, 13, 2, true, -.75, Y, -.15, Math.PI / 2 + .06, bk); cardB(g, 2, 2, true, .02, Y, -.95, .03, bk); cardB(g, 9, 2, true, .78, Y + CH, -.1, -Math.PI / 2 - .08, bk);
    // quitted tricks in front of each player: won = upright, lost = crosswise, overlapping in a row
    const row = (x0, z0, dx, dz, ry, list) => list.forEach((won, i) => cardB(g, 1, 0, false, x0 + dx * i, Y + i * CH, z0 + dz * i, ry + (won ? 0 : Math.PI / 2), bk));
    row(2.0, 1.85, .3, 0, 0, [1, 0]); row(-2.6, -2.0, 0, .3, Math.PI / 2, [0, 1]); row(2.6, 1.0, 0, -.3, Math.PI / 2, [0, 1]);
    // the contract: 4♠ from the bidding box, stood up in its little tray
    const bid = canvasTex('brBid4S', SZ(128), SZ(256), (c, w, h) => {
      c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f2a6b'; c.lineWidth = w * .05; c.strokeRect(w * .06, h * .03, w * .88, h * .94);
      c.fillStyle = '#1f1f26'; c.font = `bold ${Math.round(w * .5)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('4', w / 2, h * .26); c.font = `${Math.round(w * .56)}px serif`; c.fillText('♠', w / 2, h * .52);
      c.font = `bold ${Math.round(w * .2)}px Georgia, serif`; c.fillText('4♠', w / 2, h * .85);
    });
    const TT = T(), tray = mat('brTray', () => M({ color: 0x2a1c14, roughness: .35, clearcoat: .5 }));
    const bx = -3.5, bz = 3.0, box = new TT.Group();
    box.add(mesh(RB(1.5, .34, .9, .05, 2), tray, 0, .17, 0));
    for (let i = 0; i < 5; i++) box.add(mesh(RB(.24, .62, .05, .01, 1), mat('bidSide', () => M({ color: 0xf3efe4, roughness: .6 })), -.5 + i * .25, .45, -.15 + (i % 2) * .05));
    const bc = mesh(RB(.62, 1.15, .03, .02, 1), [mat('bidE', () => M({ color: 0xf0ecdf, roughness: .6 })), mat('bidE'), mat('bidE'), mat('bidE'), mat('bidF', () => M({ map: bid, roughness: .5, bump: false })), mat('bidE')], .42, .72, .3);
    bc.rotation.x = -.22; box.add(bc);
    box.position.set(bx, Y, bz); box.rotation.y = .5; g.add(box);
    g.scale.setScalar(.93);
    return g;
  };
})();
