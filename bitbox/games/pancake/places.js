/* PANCAKE TOWER — the five places, drawn once when entered (claude/bitbox-pancake-spec.md §5).
   Each place gives the renderer (scene.js) its floor (a 64 × 40 unit texture), its back plane (64 × 26 units at WPU
   dots a unit: a wall indoors, a backdrop outdoors with the sky showing through), a sky for the outdoors, the props that
   stand on the floor (billboards baked at 32 dots a unit) and the moving bits (wallLive / over).
   Where the cast stand is the same everywhere (POS): Bruno's station at the back middle, Coco at the left, the
   Baron's two hiding places, the two tables of the customer being served.
     1 CAFE FLUFFY — morning: mint and cream checker tiles, pink striped paper, two sunny windows, the neon sign,
       the chrome griddle counter, booths, a jukebox, pendant lamps.
     2 MARKET TERRACE — noon: cobbles, a fountain, striped awnings over fruit stalls, a town of flower boxes, blue sky.
     3 MOONLIGHT CARNIVAL — night: a boardwalk, a turning Ferris wheel, tents of bulbs, fireworks, the pancake cannon.
     4 SKY GARDEN — dusk on a rooftop: terracotta and decking, planters, a windsock, the city in the orange sky.
     5 ROYAL BANQUET — the castle hall: marble and a red carpet, arched windows on the moon, banners, chandeliers,
       the King on his throne. */
(function () {
'use strict';
const A = window.PancakeArt, SC = window.PancakeScene, { PP, H, cv } = A;
const { WPU, XW, WH, ZW, prop } = SC;
const U = 32;   // props: dots a unit
const POS = { bruno: [0, 13], coco: [-6.2, 11.5], baron: [[8.6, 14], [-9.2, 9]], tables: [[-4.6, 4.8], [4.6, 4.8]] };
const R0 = A.rndOf;

/* ---------------- the back plane: draw in units (x −32…32, y 0…26 up), fn(g) with g scaled ---------------- */
function wallPic(fn, o) {
  const w = XW * 2 * WPU, h = WH * WPU;
  return A.bake(w, h, g => {
    g.save(); g.translate(w / 2, h); g.scale(WPU, -WPU); fn(g); g.restore();
    // the light every back plane shares: shade under the ceiling, the floor's bounce at the foot with a dark contact line,
    // and a fine grain (paint, plaster, stone)
    const top = g.getImageData(0, 0, w, 1).data; let open = false; for (let i = 3; i < top.length; i += 16) if (top[i] < 128) { open = true; break; }
    if (!open) H.grad(g, 0, 0, w, h * 0.3, [[0, 'ink', 0.5], [1, 'ink', 0]], 'source-atop');
    H.grad(g, 0, h - 2.2 * WPU, w, 2.2 * WPU, [[0, 'ink', 0], [0.75, 'ink', 0.22], [1, 'ink', 0.5]], 'source-atop');
    H.grain(g, w, h, 6, 9);
  }, Object.assign({ ow: 0 }, o));
}
// helpers in wall units (y up): a rect from (x, y) w × h
const W = {
  r(g, x, y, w, h, c) { H.rect(g, x, y, w, h, c); },
  // text is drawn upright: the wall's y is flipped, so letters are set at a scale that flips them back
  txt(g, s, x, y, size, c, o) { g.save(); g.translate(x, y); g.scale(1 / WPU, -1 / WPU); g.font = `${o && o.b ? 900 : 700} ${size * WPU}px ${(o && o.f) || 'Arial Black, Arial, sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o && o.st) { g.strokeStyle = A.col(o.st); g.lineWidth = size * WPU * 0.18; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = A.col(c); g.fillText(s, 0, 0); g.restore(); },
  win(g, x, y, w, h, frame, view) {   // a window: frame, view (fn drawing in the window's box), mullions, sill
    W.r(g, x - 0.3, y - 0.4, w + 0.6, h + 0.7, frame[0]); W.r(g, x - 0.15, y - 0.2, w + 0.3, h + 0.35, frame[1]);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); view(g, x, y, w, h); g.restore();
    W.r(g, x + w / 2 - 0.08, y, 0.16, h, frame[1]); W.r(g, x, y + h * 0.55, w, 0.14, frame[1]);
    W.r(g, x - 0.5, y - 0.55, w + 1, 0.3, frame[0]); W.r(g, x - 0.4, y - 0.35, w + 0.8, 0.1, frame[2] || frame[1]);
  },
};

/* ---------------- props: little helpers drawing in units, foot at 0,0, up −y ---------------- */
const P_ = {
  plant(g, pot, leaf) {
    H.poly(g, [-0.5, 0, 0.5, 0, 0.62, -0.9, -0.62, -0.9], pot[0]); H.rect(g, -0.7, -1.05, 1.4, 0.22, pot[1]); H.poly(g, [-0.2, 0, 0.5, 0, 0.62, -0.9, 0.1, -0.9], pot[2] || pot[0]);
    const R = R0(7); H.line(g, [0, -1, 0.05, -2.2], 'br2', 0.12);
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.6, d = 0.5 + R() * 0.9; H.ell(g, Math.cos(a) * d * 0.9, -1.9 + Math.sin(a) * d * 0.7, 0.42, 0.24, leaf[i % 3], a); }
  },
  lamp(g, c) {   // a pendant lamp: the cord goes up out of the picture
    H.line(g, [0, -0.2, 0, -3], 'ink', 0.06); H.half(g, 0, 0, 0.62, 0.5, c[0], true); H.half(g, -0.05, -0.03, 0.5, 0.38, c[1], true); H.ell(g, 0, 0.02, 0.62, 0.1, c[0]); H.ell(g, 0, 0.06, 0.26, 0.14, 'gd4');
  },
  crate(g, w, h, wood, fill) {
    H.rect(g, -w / 2, -h, w, h, wood[1]); for (let i = 0; i < 3; i++) H.rect(g, -w / 2, -h + i * h / 3 + 0.04, w, 0.06, wood[0]);
    H.rect(g, -w / 2, -h, 0.12, h, wood[2]); H.rect(g, w / 2 - 0.12, -h, 0.12, h, wood[0]);
    if (fill) for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.25 + i * (w - 0.5) / 6; H.ell(g, x, -h - 0.12 + (i & 1) * 0.08, 0.22, 0.2, fill[0]); H.ell(g, x - 0.06, -h - 0.17 + (i & 1) * 0.08, 0.08, 0.07, fill[1]); }
  },
  table(g, cloth) {   // an empty café table with two chairs
    for (const sd of [-1, 1]) { H.rect(g, sd * 0.9 - 0.06, -1.1, 0.1, 1.1, 'mt1'); H.rect(g, sd * 0.9 - 0.35, -0.7, 0.7, 0.12, 'rd2'); H.rect(g, sd * (0.9 + 0.3) - 0.05, -1.5, 0.1, 0.8, 'mt1'); H.ell(g, sd * 1.2, -1.55, 0.1, 0.1, 'mt2'); }
    H.rect(g, -0.06, -1, 0.12, 1, 'mt1'); H.ell(g, 0, -0.02, 0.4, 0.08, 'mt1');
    H.ell(g, 0, -1.02, 0.95, 0.24, cloth[0]); H.ell(g, 0, -1.06, 0.95, 0.22, cloth[1]); H.ell(g, 0.3, -1.14, 0.12, 0.08, 'wh2');
  },
  post(g, h, c, light) {   // a lamp post
    H.rect(g, -0.08, -h, 0.16, h, c[0]); H.rect(g, -0.04, -h, 0.05, h, c[1]); H.rect(g, -0.2, -0.25, 0.4, 0.25, c[0]);
    H.poly(g, [-0.3, -h, 0.3, -h, 0.2, -h - 0.5, -0.2, -h - 0.5], c[0]); H.rect(g, -0.18, -h - 0.45, 0.36, 0.38, light); H.poly(g, [-0.32, -h - 0.5, 0, -h - 0.78, 0.32, -h - 0.5], c[0]);
  },
};

/* ---------------- the stations (stand in every place, drawn with its colours) ---------------- */
// Bruno's griddle counter: 5 units wide, 1.1 high; chrome griddle with a hood; plates stacked at the end
function griddle(c) {
  return prop([-3, -2.8, 3, 0.05], U, g => {
    // the counter: a tiled front with a chrome kick plate and a lit edge, the chrome top
    H.rect(g, -2.6, -1.1, 5.2, 1.1, c[0]); H.rect(g, -2.6, -1.1, 5.2, 0.2, c[1]);
    for (let i = 0; i < 6; i++) { H.rect(g, -2.4 + i * 0.85, -0.85, 0.7, 0.62, c[2]); H.rect(g, -2.4 + i * 0.85, -0.85, 0.7, 0.08, c[1]); H.glow(g, -2.2 + i * 0.85, -0.72, 0.25, 0.12, 'white', 0.25); }
    H.rect(g, -2.6, -0.18, 5.2, 0.18, 'mt1'); H.rect(g, -2.6, -0.18, 5.2, 0.04, 'mt3');
    H.rect(g, -2.7, -1.22, 5.4, 0.16, 'mt3'); H.rect(g, -2.7, -1.1, 5.4, 0.04, 'mt1'); H.rect(g, -2.7, -1.22, 5.4, 0.03, 'mt4');
    // the hot plate glowing a little, three pancakes on it
    H.rect(g, -1.4, -1.34, 2.8, 0.14, 'mt1'); H.rect(g, -1.35, -1.36, 2.7, 0.05, 'mt2'); H.glow(g, 0, -1.3, 1.6, 0.2, 'or2', 0.35);
    for (const x of [-0.8, 0.1, 0.9]) { H.ell(g, x, -1.38, 0.32, 0.06, 'pc2'); H.ell(g, x, -1.4, 0.28, 0.05, 'pc4'); H.ell(g, x - 0.08, -1.41, 0.12, 0.02, 'pc5'); }
    // a stack of plates, the syrup jug, a bowl of batter with its whisk, a butter dish, the order bell
    for (let i = 0; i < 6; i++) H.ell(g, 2.1, -1.26 - i * 0.07, 0.36, 0.08, i & 1 ? 'mt3' : 'mt4');
    H.rr(g, -2.4, -1.75, 0.42, 0.52, 0.1, 'sy2'); H.rect(g, -2.3, -1.9, 0.2, 0.16, 'sy1'); H.rect(g, -2.34, -1.68, 0.08, 0.36, 'sy4');
    H.half(g, -1.75, -1.24, 0.34, 0.26, 'wh1', false); H.ell(g, -1.75, -1.25, 0.34, 0.08, 'pc5'); H.line(g, [-1.7, -1.3, -1.5, -1.75], 'mt2', 0.05); H.ell(g, -1.47, -1.8, 0.07, 0.1, 'mt3');
    H.ell(g, 1.45, -1.25, 0.28, 0.06, 'wh2'); H.rect(g, 1.3, -1.38, 0.3, 0.12, 'bt2'); H.rect(g, 1.3, -1.38, 0.3, 0.03, 'bt3');
    H.half(g, 1.85, -1.22, 0.14, 0.12, 'gd2', true); H.rect(g, 1.83, -1.38, 0.04, 0.05, 'gd3');
  });
}
const pick = (L, sp) => L[sp] || L;
// the other guests of a place, so it is never empty: at each table spot [x, z, table?], two diners eating side by side
// (fixed species and shirts per spot, so a place looks the same each visit); cloth: the table's colours
const GUESTS = ['rabbit', 'dog', 'sheep', 'owl', 'frog', 'cat'];
function diners(props, spots, cloth, seed) {
  const C = window.PancakeChars; let k = seed || 0;
  for (const [x, z, table] of spots) {
    if (table) props.push({ c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, cloth)), x, z });
    for (const sd of [-1, 1]) {
      const sp = GUESTS[k % GUESTS.length], c = C.pic('customer', { sp, mood: (k & 1) ? 'eat' : 'happy', c: (k * 3 + 1) % 8 }, 0.95, 50);
      props.push({ c, x: x + sd * 1.45, z: z - 0.1, flip: sd > 0, sh: 0 }); k++;
    }
  }
}

/* ---------------- things drawn over a place every frame (in front of everything, under the HUD) ---------------- */
// strings of pennants hung across the square near the camera: each [colours, depth (units in front of the camera), height]
function bunting(ctx, cam, t, ...rows) {
  for (const [cols, d, h] of rows) {
    const s = SC.F / d, y0 = SC.HOR - (h - cam.y) * s, sag = 0.9 * s, span = 9 * s, off = ((-cam.x * s) % span + span) % span - span;
    for (let x0 = off - span; x0 < 640 + span; x0 += span) {
      ctx.strokeStyle = PP.ink; ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const u = i / 16, x = x0 + u * span, y = y0 + Math.sin(u * Math.PI) * sag; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      for (let i = 1; i < 12; i++) {
        const u = i / 12, x = x0 + u * span, y = y0 + Math.sin(u * Math.PI) * sag, w = span / 12 * 0.42, fl = Math.sin(t * 0.08 + i + x0 * 0.01) * w * 0.25, c = PP[cols[i % cols.length]];
        ctx.fillStyle = PP.ink; ctx.beginPath(); ctx.moveTo(x - w - 1, y - 1); ctx.lineTo(x + w + 1, y - 1); ctx.lineTo(x + fl, y + w * 2.2 + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.lineTo(x + fl, y + w * 2.2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.2, y); ctx.lineTo(x + fl * 0.6, y + w * 1.6); ctx.closePath(); ctx.fill();
      }
    }
  }
}
// two or three pigeons crossing the sky now and then
function pigeons(ctx, cam, t) {
  for (let k = 0; k < 3; k++) {
    const per = 900 + k * 230, ph = (t + k * 311) % per; if (ph > 300) continue;
    const dir = k & 1 ? -1 : 1, x = dir > 0 ? -30 + ph * 2.4 : 670 - ph * 2.4, y = 40 + k * 18 + Math.sin(ph * 0.05) * 6, fl = (t >> 2) & 1;
    ctx.fillStyle = PP.gy1; ctx.fillRect(Math.round(x) - 3, Math.round(y), 7, 3); ctx.fillStyle = PP.gy3;
    if (fl) { ctx.fillRect(Math.round(x) - 7, Math.round(y) - 3, 5, 2); ctx.fillRect(Math.round(x) + 3, Math.round(y) - 3, 5, 2); }
    else { ctx.fillRect(Math.round(x) - 7, Math.round(y) + 2, 5, 2); ctx.fillRect(Math.round(x) + 3, Math.round(y) + 2, 5, 2); }
  }
}
// a string of carnival bulbs looping overhead near the camera, chasing
function bulbs(ctx, cam, t) {
  const d = 6, s = SC.F / d, y0 = SC.HOR - (5.9 - cam.y) * s, span = 7 * s, off = ((-cam.x * s) % span + span) % span - span;
  for (let x0 = off - span; x0 < 640 + span; x0 += span) {
    ctx.strokeStyle = PP.ink; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const u = i / 16; const x = x0 + u * span, y = y0 + Math.sin(u * Math.PI) * s * 0.7; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const u = i / 10, x = x0 + u * span, y = y0 + Math.sin(u * Math.PI) * s * 0.7 + 4, on = ((i + (t >> 3)) % 3) !== 0, c = [PP.gd3, PP.pk3, PP.sb3][i % 3];
      ctx.globalCompositeOperation = 'lighter';
      if (on) { const gr = ctx.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, c + '88'); gr.addColorStop(1, c + '00'); ctx.fillStyle = gr; ctx.fillRect(x - 18, y - 18, 36, 36); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = PP.ink; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 7, 8); ctx.fillStyle = on ? PP.white : c; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 6);
      if (on) { ctx.fillStyle = c; ctx.fillRect(Math.round(x) - 2, Math.round(y) + 1, 5, 3); }
    }
  }
}
// the setting sun over the city: a soft glare and a few streaks across the lens
function sunGlare(ctx, cam, t) {
  const off = Math.round(((-cam.x * 2 + t * 0.02) % 320 + 320) % 320) - 160, x = off - 160 + 640, y = SC.HOR - 300 + 276;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, 220); gr.addColorStop(0, 'rgba(255,220,140,0.55)'); gr.addColorStop(0.25, 'rgba(255,150,80,0.22)'); gr.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = gr; ctx.fillRect(x - 220, y - 220, 440, 440);
  for (const [k, r, a] of [[0.35, 14, 0.16], [0.62, 9, 0.12], [0.85, 22, 0.08]]) { const fx = x + (320 - x) * k * 2, fy = y + (300 - y) * k * 2, g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, r); g2.addColorStop(0, `rgba(255,200,150,${a})`); g2.addColorStop(1, 'rgba(255,200,150,0)'); ctx.fillStyle = g2; ctx.fillRect(fx - r, fy - r, r * 2, r * 2); }
  ctx.restore();
}

/* ===================================================================================================== CAFE FLUFFY */
SC.places.cafe = (st, train) => {
  const R = R0(11);
  const floor = SC.floorTex((g, X, Z) => {
    const s = SC.FPU;
    H.rect(g, 0, 0, X(32), Z(-18), 'br2');
    // wooden boards outside the tiled middle
    for (let x = -32; x < 32; x += 0.5) { H.rect(g, X(x), 0, 0.5 * s, Z(-18), ((x * 2) & 3) === 0 ? 'br3' : 'br2'); H.rect(g, X(x), 0, 1, Z(-18), 'br1'); }
    for (let z = -18; z < 22; z += 2.3) for (let x = -32; x < 32; x += 0.5) if (R() < 0.5) H.rect(g, X(x), Z(z + (R() - 0.5)), 0.5 * s, 1, 'br1');
    // the checker
    for (let z = -12; z < 22; z++) for (let x = -11; x < 11; x++) {
      const on = (x + z) & 1, x0 = X(x), y0 = Z(z + 1);
      H.rect(g, x0, y0, s, s, on ? 'mn2' : 'wh2'); H.rect(g, x0, y0, s, 1, on ? 'mn3' : 'white'); H.rect(g, x0, y0 + s - 1, s, 1, on ? 'mn1' : 'wh1');
      if (R() < 0.08) H.rect(g, x0 + R() * s, y0 + R() * s, 3, 1, on ? 'mn1' : 'wh1');   // scuffs
    }
    // the edge of the tiles: a red trim
    H.rect(g, X(-11) - 4, Z(22), 4, Z(-12) - Z(22), 'rd1'); H.rect(g, X(11), Z(22), 4, Z(-12) - Z(22), 'rd1');
    // the rug before the counter (an oval of pink with a pancake on it)
    H.ell(g, X(0), Z(10.2), 4.6 * s, 1.4 * s, 'pk1'); H.ell(g, X(0), Z(10.2), 4.3 * s, 1.2 * s, 'pk2'); H.ell(g, X(0), Z(10.2), 3.6 * s, 0.9 * s, 'pk3');
    H.ell(g, X(0), Z(10.2), 1.2 * s, 0.4 * s, 'pc3'); H.ell(g, X(0), Z(10.25), 1.1 * s, 0.32 * s, 'pc4');
    // the room's ambient: a little darker than the sun, so the light can fall in pools
    H.rect(g, 0, 0, X(32), Z(-18), 'rgba(40,20,50,0.16)');
    // the glaze of the tiles: the windows, the neon sign and the lamps mirrored as soft streaks toward the camera
    for (const wx of [-14, 9]) H.beam(g, [X(wx + 0.5), Z(21.9), X(wx + 4.5), Z(21.9), X(wx + 5.5), Z(14), X(wx + 1.5), Z(14)], 'sb4', 0.45, 0, Z(22), 0, Z(14));
    H.beam(g, [X(-5), Z(21.9), X(5), Z(21.9), X(4), Z(17), X(-4), Z(17)], 'pk3', 0.35, 0, Z(22), 0, Z(17));
    for (const [x, z] of [[-4, 6], [4, 6], [-4, 12], [4, 12], [0, 18], [-8, 16], [8, 16]]) { H.glow(g, X(x), Z(z), 2.6 * s, 1.4 * s, 'gd3', 0.28); H.glow(g, X(x), Z(z), 0.7 * s, 0.4 * s, 'gd4', 0.35); }
    // morning sun from the two windows: long slanted pools, brightest by the wall, the window's cross in shade
    for (const wx of [-14, 9]) {
      H.beam(g, [X(wx), Z(21.8), X(wx + 6), Z(21.8), X(wx + 10), Z(6), X(wx + 4), Z(6)], 'or4', 0.75, 0, Z(22), 0, Z(6));
      H.beam(g, [X(wx + 2.7), Z(21.8), X(wx + 3.3), Z(21.8), X(wx + 7.3), Z(6), X(wx + 6.7), Z(6)], 'ink', 0.25, 0, Z(22), 0, Z(6), 'source-over');
    }
    // the shade under the counter and along the booths
    H.glow(g, X(0), Z(13.2), 6 * s, 1.2 * s, 'ink', 0.45, 'source-over');
  });
  const wall = wallPic(g => {
    // wainscot and the striped paper
    W.r(g, -32, 0, 64, 26, 'pk3');
    for (let x = -32; x < 32; x += 1) W.r(g, x, 3.4, 0.5, 22.6, 'pk4');
    for (let x = -31.5; x < 32; x += 2) for (let y = 5; y < 26; y += 2.4) H.heart(g, x + ((y * 10) & 1 ? 0.5 : 0), y, 0.16, 'pk2');
    W.r(g, -32, 0, 64, 3.4, 'mn2'); for (let x = -32; x < 32; x += 1.6) { W.r(g, x + 0.12, 0.4, 1.36, 2.6, 'mn3'); W.r(g, x + 0.2, 0.5, 1.2, 2.4, 'mn2'); }
    W.r(g, -32, 3.3, 64, 0.35, 'wh2'); W.r(g, -32, 3.25, 64, 0.08, 'wh1'); W.r(g, -32, 0, 64, 0.3, 'mn0');
    // the crown moulding at the top
    W.r(g, -32, 24.4, 64, 1.6, 'wh2'); W.r(g, -32, 24.4, 64, 0.3, 'wh0');
    // the two windows on the sunny street
    const street = (g, x, y, w, h) => {
      W.r(g, x, y, w, h, 'sb2'); W.r(g, x, y + h * 0.55, w, h * 0.45, 'sb3');
      H.ell(g, x + w * 0.8, y + h * 0.82, 0.9, 0.9, 'gd4');
      for (let i = 0; i < 5; i++) { const bx = x + i * w / 4 - 0.6, bh = 2 + ((i * 7) % 3); W.r(g, bx, y, w / 4 + 0.2, bh, ['or3', 'pk3', 'gd3', 'wh1', 'sb4'][i]); W.r(g, bx + 0.3, y + bh - 1.0, 0.5, 0.6, 'sb1'); H.poly(g, [bx - 0.2, y + bh, bx + w / 8 + 0.1, y + bh + 1, bx + w / 4 + 0.4, y + bh], 'rd2'); }
      for (let i = 0; i < 3; i++) { H.ell(g, x + 1 + i * w / 2.5, y + 1.6, 0.9, 1.1, 'gr2'); H.ell(g, x + 0.8 + i * w / 2.5, y + 1.9, 0.5, 0.6, 'gr3'); }
      W.r(g, x, y, w, 0.6, 'gy3');
    };
    for (const wx of [-14, 9]) {
      W.win(g, wx, 5.2, 5, 7.5, ['wh1', 'wh2', 'white'], street);
      // the awning over each window, red and white
      for (let i = 0; i < 6; i++) H.poly(g, [wx - 0.6 + i * 1.03, 13.6, wx + 0.43 + i * 1.03, 13.6, wx + 0.43 + i * 1.03, 13, wx - 0.6 + i * 1.03, 13], i & 1 ? 'wh2' : 'rd2');
      for (let i = 0; i < 6; i++) H.half(g, wx - 0.08 + i * 1.03, 13, 0.52, 0.3, i & 1 ? 'wh2' : 'rd2', false);
    }
    // the neon sign over the kitchen door: CAFE FLUFFY in pink on a dark board, a pancake stack between the words
    W.r(g, -6.4, 14.6, 12.8, 4.4, 'ink'); W.r(g, -6.2, 14.8, 12.4, 4.0, 'pu1');
    W.txt(g, 'CAFE', -3.4, 17.3, 1.6, 'pk4', { st: 'pk1' }); W.txt(g, 'FLUFFY', 0, 15.7, 1.3, 'mn4', { st: 'mn1' });
    for (let i = 0; i < 3; i++) H.ell(g, 3.4, 16.6 + i * 0.45, 1.2, 0.3, i === 2 ? 'pc5' : 'pc3');
    H.rect(g, 3.1, 18.0, 0.6, 0.35, 'bt2');
    // the kitchen door (round window) and two menu boards
    W.r(g, -2.2, 0.3, 4.4, 9.4, 'wh1'); W.r(g, -2, 0.3, 4, 9.2, 'mn1'); W.r(g, -1.8, 0.3, 1.7, 9, 'mn2'); W.r(g, 0.1, 0.3, 1.7, 9, 'mn2');
    H.ell(g, -0.95, 6.6, 0.7, 0.7, 'mt3'); H.ell(g, 0.95, 6.6, 0.7, 0.7, 'mt3'); H.ell(g, -1.05, 6.7, 0.4, 0.4, 'sb3'); H.ell(g, 0.85, 6.7, 0.4, 0.4, 'sb3');
    for (const mx of [-7.6, 7.6]) {
      W.r(g, mx - 2.5, 5.5, 5, 6.4, 'br2'); W.r(g, mx - 2.2, 5.8, 4.4, 5.8, 'gr0');
      W.txt(g, 'MENU', mx, 10.8, 0.8, 'wh2');
      const items = mx < 0 ? ['PANCAKE  3', 'BERRY    4', 'CHOCO    4', 'BUTTER   1'] : ['SYRUP    1', 'COFFEE   2', 'MILK     2', 'TOWER   99'];
      items.forEach((s, i) => W.txt(g, s, mx, 9.6 - i * 0.95, 0.5, i === 3 && mx > 0 ? 'gd3' : 'wh1', { f: 'monospace' }));
    }
    // shelves with jars and the round clock
    for (const sx of [-24, 18]) {
      for (let k = 0; k < 2; k++) { W.r(g, sx, 7 + k * 3.4, 6, 0.3, 'br3'); W.r(g, sx, 6.8 + k * 3.4, 6, 0.2, 'br1'); for (let i = 0; i < 5; i++) { const c = ['rd2', 'yl2', 'sy2', 'gr3', 'bl3'][(i + k * 2) % 5]; W.r(g, sx + 0.4 + i * 1.15, 7.3 + k * 3.4, 0.8, 1.1 + (i & 1) * 0.4, 'sb4'); W.r(g, sx + 0.5 + i * 1.15, 7.35 + k * 3.4, 0.6, 0.8 + (i & 1) * 0.3, c); W.r(g, sx + 0.38 + i * 1.15, 8.4 + k * 3.4 + (i & 1) * 0.4, 0.84, 0.22, 'wh0'); } }
    }
    H.ell(g, 0, 21.6, 1.5, 1.5, 'br2'); H.ell(g, 0, 21.6, 1.3, 1.3, 'wh2'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; H.rect(g, Math.cos(a) * 1.05 - 0.05, 21.6 + Math.sin(a) * 1.05 - 0.05, 0.1, 0.1, 'ink'); }
    H.line(g, [0, 21.6, 0, 22.5], 'ink', 0.12); H.line(g, [0, 21.6, 0.6, 21.3], 'ink', 0.1);
    // framed pictures of famous towers
    for (const [px, py, k] of [[-20, 15, 0], [-27, 13, 1], [14.5, 16, 2], [25, 14, 3]]) {
      W.r(g, px - 1.4, py - 1.7, 2.8, 3.4, 'gd1'); W.r(g, px - 1.2, py - 1.5, 2.4, 3, ['sb3', 'pk4', 'mn4', 'gd4'][k]);
      for (let i = 0; i < 4 + k; i++) H.ell(g, px, py - 1.1 + i * 0.42, 0.8 - i * 0.03, 0.18, i & 1 ? 'pc4' : 'pc3');
    }
    // the booths along the sides (their backs against the wall)
    for (const bx of [-30, -25, 21, 26]) { W.r(g, bx, 0.3, 4, 3.8, 'rd1'); W.r(g, bx + 0.2, 0.3, 3.6, 3.6, 'rd2'); for (let i = 0; i < 4; i++) W.r(g, bx + 0.3 + i * 0.9, 0.5, 0.1, 3.2, 'rd1'); }
    W.r(g, -32, 0, 64, 26, 'rgba(60,20,60,0.14)');
    // the light on the wall: sun round the windows, the neon's pink halo, the shade under shelves, awnings and frames
    for (const wx of [-14, 9]) { H.glow(g, wx + 2.5, 9, 6, 6, 'gd4', 0.35); H.grad(g, wx - 0.6, 11.8, 6.2, 1.2, [[0, 'ink', 0], [1, 'ink', 0.35]], 'source-over'); }
    H.glow(g, 0, 16.8, 9, 4.5, 'pk3', 0.4); H.glow(g, 0, 16.8, 5, 2.4, 'pk4', 0.3);
    for (const sx of [-24, 18]) for (let k = 0; k < 2; k++) H.grad(g, sx, 6.0 + k * 3.4, 6, 0.8, [[0, 'ink', 0.4], [1, 'ink', 0]], 'source-over');
    for (const [px, py] of [[-20, 15], [-27, 13], [14.5, 16], [25, 14]]) H.grad(g, px - 1.2, py - 2.3, 2.8, 0.6, [[0, 'ink', 0.35], [1, 'ink', 0]], 'source-over');
    H.grad(g, -32, 3.7, 64, 0.8, [[0, 'ink', 0.3], [1, 'ink', 0]], 'source-over');
  });
  const pots = [['wh1', 'wh2', 'wh0'], ['rd1', 'rd2'], ['mn1', 'mn2']], leaves = ['gr1', 'gr2', 'gr3'];
  const lampC = ['mn2', 'mn3'];
  const props = [
    { c: griddle(['mn1', 'mn2', 'mn3']), x: 0, z: 13.4 },
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, pots[0], leaves)), x: -11.5, z: 8 },
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, pots[0], leaves)), x: 11.5, z: 8 },
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, pots[2], leaves)), x: -10.5, z: 17 },
    // the jukebox
    { c: prop([-1, -2.6, 1, 0], U, g => { H.rr(g, -0.9, -2.4, 1.8, 2.4, 0.3, 'rd1'); H.half(g, 0, -1.7, 0.9, 0.8, 'rd2', true); H.half(g, 0, -1.7, 0.66, 0.6, 'gd3', true); for (let i = 0; i < 5; i++) H.rect(g, -0.55 + i * 0.27, -2.1, 0.1, 0.4, 'or2'); H.rect(g, -0.7, -1.6, 1.4, 0.7, 'wh2'); for (let i = 0; i < 4; i++) H.rect(g, -0.6, -1.5 + i * 0.16, 1.2, 0.06, 'mt1'); H.rect(g, -0.7, -0.7, 1.4, 0.5, 'mt1'); }), x: 10, z: 16 },
    // the gumball machine
    { c: prop([-0.5, -1.9, 0.5, 0], U, g => { H.rect(g, -0.08, -0.9, 0.16, 0.9, 'rd1'); H.poly(g, [-0.35, -0.9, 0.35, -0.9, 0.25, -0.6, -0.25, -0.6], 'rd2'); H.ell(g, 0, -1.3, 0.45, 0.45, 'sb4'); for (let i = 0; i < 9; i++) H.ell(g, (i % 3 - 1) * 0.2, -1.1 - Math.floor(i / 3) * 0.2, 0.09, 0.09, ['rd2', 'yl2', 'bl2', 'gr3'][i & 3]); H.half(g, 0, -1.72, 0.22, 0.12, 'rd2', true); }), x: -9.4, z: 5 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['rd1', 'wh2'])), x: -9, z: 9 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['rd1', 'wh2'])), x: 9, z: 9.5 },
  ];
  diners(props, [[-9, 9], [9, 9.5], [-13.5, 15, 1], [14, 15.5, 1]], ['rd1', 'wh2'], 1);
  // the pendant lamps hang over the floor
  for (const [x, z] of [[-4, 6], [4, 6], [-4, 12], [4, 12], [0, 18], [-8, 16], [8, 16]]) props.push({ c: prop([-0.8, -3.2, 0.8, 0.3], U, g => P_.lamp(g, lampC)), x, z, y: 5.6 });
  return {
    floor, wall, props, ceil: PP.pk3, gloss: 0.22,
    // sunbeams through the windows with dust turning in them, the lamps' warm halos, the neon's glow
    over: SC.atmo({
      steam: [{ x: 0, y: 1.5, z: 13.4 }],
      shafts: [-14, 9].map(wx => ({ q: [[wx, 12.7, 21.9], [wx + 5, 12.7, 21.9], [wx + 9.5, 0, 7], [wx + 4.5, 0, 7]], c: 'gd4', a: 0.4 })),
      glows: [[-4, 6], [4, 6], [-4, 12], [4, 12], [0, 18], [-8, 16], [8, 16]].map(([x, z]) => ({ x, y: 5.45, z, r: 1.3, c: 'gd3', a: 0.35 }))
        .concat([{ x: 0, y: 16.8, z: 21.8, r: 4, c: 'pk2', a: 0.18, f: 0.2, fl: 0.04 }]),
      motes: { c: 'gd4', n: 70, box: [-15, 15, 0.5, 9, 8, 20], a: 0.55 },
      vign: 0.42, vc: 'pk0', grade: ['or3', 0.18, 'soft-light'],
    }),
    fog: null,
  };
};

/* ===================================================================================================== MARKET TERRACE */
function skyCanvas(stops, deco) {
  const c = cv(960, 480), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 380);
  stops.forEach(([k, cc]) => gr.addColorStop(k, A.col(cc))); g.fillStyle = gr; g.fillRect(0, 0, 960, 480);
  if (deco) deco(g);
  return A.toCanvas(A.finish(c, null, null, 0), 960, 480);
}
// banded sky (palette colours in hard bands with a dither between): stops of [row, colour]
function bands(g, rows) {
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, c0] = rows[i], [y1] = rows[i + 1];
    H.rect(g, 0, y0, 960, y1 - y0, c0);
    const nx = rows[i + 1][1]; for (let y = y1 - 6; y < y1; y++) for (let x = 0; x < 960; x++) if (((x + y) & 1) === 0 && (y - (y1 - 6)) > ((x >> 1) & 3) * 0.6) H.rect(g, x, y, 1, 1, nx);
  }
}
const skyDraw = (c, speed) => (ctx, cam, t) => { const off = Math.round(((-cam.x * 2 + t * (speed || 0)) % 320 + 320) % 320) - 160; ctx.drawImage(c, off - 160, SC.HOR - 300); };
function cloud(g, x, y, s, c) { for (const [dx, dy, r] of [[0, 0, 1], [1.1, 0.2, 0.8], [-1.1, 0.25, 0.75], [0.5, -0.5, 0.75], [-0.5, -0.4, 0.7]]) H.ell(g, x + dx * s, y + dy * s, r * s, r * s * 0.8, c[0]); for (const [dx, dy, r] of [[0, -0.1, 0.8], [0.9, 0.1, 0.6], [-0.9, 0.15, 0.55], [0.4, -0.55, 0.55]]) H.ell(g, x + dx * s - s * 0.1, y + dy * s - s * 0.12, r * s, r * s * 0.7, c[1]); }

SC.places.market = () => {
  const R = R0(23);
  const floor = SC.floorTex((g, X, Z) => {
    const s = SC.FPU;
    H.rect(g, 0, 0, X(32), Z(-18), 'gy2');
    // cobbles in staggered rows, a lighter ring round the fountain
    for (let z = -18; z < 22; z += 0.5) {
      const off = ((z * 2) & 1) * 0.3;
      for (let x = -32 + off; x < 32; x += 0.62) {
        const c = R() < 0.15 ? 'gy3' : R() < 0.5 ? 'gy2' : 'or3' === 'x' ? 'gy2' : 'gy4';
        H.rr(g, X(x) + 1, Z(z + 0.5) + 1, 0.62 * s - 2, 0.5 * s - 2, 4, R() < 0.12 ? 'br3' : c === 'gy4' ? 'gy3' : c);
        H.rect(g, X(x) + 3, Z(z + 0.5) + 2, 0.62 * s - 8, 2, 'gy4');
      }
    }
    // the warm sandstone path down the middle
    for (let z = -18; z < 22; z += 1) for (let x = -3; x < 3; x += 1) { H.rect(g, X(x) + 1, Z(z + 1) + 1, s - 2, s - 2, ((x + z) & 1) ? 'br4' : 'br5'); H.rect(g, X(x) + 1, Z(z + 1) + 1, s - 2, 2, 'or4'); }
    H.rect(g, X(-3) - 3, 0, 3, Z(-18), 'br2'); H.rect(g, X(3), 0, 3, Z(-18), 'br2');
    // shadows of the awnings, flower petals
    for (const [x0, x1] of [[-20, -11], [11, 20]]) for (let z = 13; z < 22; z += 0.5) for (let x = x0; x < x1; x += 0.25) if (((x * 4 + z * 2) | 0) & 1) H.rect(g, X(x), Z(z), 0.25 * s, 0.5 * s * 0.5, 'gy1');
    for (let i = 0; i < 260; i++) H.rect(g, X(-30 + R() * 60), Z(-16 + R() * 37), 3, 2, ['pk3', 'wh2', 'yl3'][i % 3]);
    // the noon light: the sun high and a little left, the parasols' and the stalls' soft shade, the lamp posts' short
    // shadows, a warm bloom on the sandstone, the fountain's wet ring
    H.grad(g, 0, 0, X(32), Z(-18), [[0, 'gd4', 0.18], [0.5, 'gd4', 0], [1, 'gd4', 0.1]], 'lighter', true);
    for (const [x, z] of [[-10.5, 9], [10.6, 9]]) H.glow(g, X(x + 0.5), Z(z - 0.3), 3 * s, 1.6 * s, 'ink', 0.55, 'source-over');
    for (const [x, z] of [[-6.2, 11.5], [10.5, 14], [0, 13.4]]) H.glow(g, X(x + 0.3), Z(z - 0.5), 2.2 * s, 1 * s, 'ink', 0.45, 'source-over');
    for (const x of [-8.4, 8.4]) H.beam(g, [X(x - 0.15), Z(6), X(x + 0.15), Z(6), X(x + 1.5), Z(4.2), X(x + 1.2), Z(4.2)], 'ink', 0.4, X(x), Z(6), X(x + 1.4), Z(4.2), 'source-over');
    H.glow(g, X(0), Z(4), 4 * s, 10 * s, 'gd4', 0.16);
    H.glow(g, X(-3), Z(20.5), 4 * s, 1.6 * s, 'bl1', 0.35, 'source-over');
  });
  const sky = skyCanvas([[0, 'sb1'], [1, 'sb3']], g => {
    bands(g, [[0, 'sb0'], [70, 'sb1'], [170, 'sb2'], [250, 'sb3'], [300, 'sb4'], [480, 'sb4']]);
    for (const [x, y, s] of [[120, 90, 26], [380, 60, 34], [620, 110, 22], [820, 70, 30], [520, 190, 18]]) cloud(g, x, y, s, ['wh2', 'white']);
    // the far hills and a windmill on them
    H.blob(g, [-20, 300, 140, 250, 320, 270, 520, 238, 720, 262, 980, 244, 980, 330, -20, 330], 'gr3');
    H.blob(g, [-20, 312, 200, 282, 420, 296, 660, 276, 980, 290, 980, 330, -20, 330], 'gr2');
  });
  const wall = wallPic(g => {
    // the town behind the stalls: tall houses with flower boxes, a clock tower in the middle
    const RR = R0(5);
    for (let x = -32; x < 32;) {
      const w = 3 + RR() * 2.5, h = 9 + RR() * 7, c = ['wh1', 'or4', 'pk4', 'yl3', 'sb4', 'gr4'][Math.floor(RR() * 6)];
      W.r(g, x, 0, w, h, c); W.r(g, x + w - 0.4, 0, 0.4, h, 'wh0');
      H.poly(g, [x - 0.3, h, x + w / 2, h + 2.4, x + w + 0.3, h], 'rd1'); H.poly(g, [x + w / 2, h + 2.4, x + w + 0.3, h, x + w / 2, h], 'rd0');
      for (let yy = 5; yy < h - 1.5; yy += 2.6) for (let k = 0; k < Math.floor(w / 1.4); k++) { const wx = x + 0.5 + k * 1.4; W.r(g, wx, yy, 0.8, 1.3, 'sb1'); W.r(g, wx, yy + 0.8, 0.8, 0.5, 'sb2'); W.r(g, wx - 0.1, yy - 0.25, 1, 0.25, 'gr2'); H.ell(g, wx + 0.2, yy - 0.05, 0.16, 0.16, 'rd2'); H.ell(g, wx + 0.6, yy - 0.05, 0.16, 0.16, 'pk3'); }
      x += w;
    }
    // the clock tower
    W.r(g, -2, 0, 4, 21, 'br4'); W.r(g, -2, 0, 0.6, 21, 'br5'); W.r(g, 1.4, 0, 0.6, 21, 'br3'); H.poly(g, [-2.6, 21, 0, 25.5, 2.6, 21], 'bl1');
    H.ell(g, 0, 17.4, 1.4, 1.4, 'wh2'); H.ell(g, 0, 17.4, 1.2, 1.2, 'white'); H.line(g, [0, 17.4, 0, 18.3], 'ink', 0.14); H.line(g, [0, 17.4, 0.7, 17.4], 'ink', 0.12);
    // the stalls along the front: striped awnings, crates of fruit
    const fruit = [['rd2', 'rd4'], ['yl2', 'yl3'], ['or2', 'or3'], ['gr3', 'gr4'], ['bl2', 'bl3'], ['pu3', 'pu4']];
    for (let i = 0; i < 9; i++) {
      const x = -30 + i * 6.8, c = [['rd2', 'wh2'], ['mn2', 'wh2'], ['yl2', 'wh2'], ['pk2', 'wh2'], ['bl2', 'wh2']][i % 5];
      if (Math.abs(x + 3) < 6) continue;
      W.r(g, x + 0.2, 0, 0.25, 5, 'br1'); W.r(g, x + 5.6, 0, 0.25, 5, 'br1');
      W.r(g, x, 0, 6, 2.2, 'br3'); W.r(g, x, 2.0, 6, 0.3, 'br4');
      for (let k = 0; k < 3; k++) { const fx = x + 0.6 + k * 1.8, f = fruit[(i + k) % 6]; W.r(g, fx, 2.2, 1.6, 0.7, 'br2'); for (let q = 0; q < 4; q++) H.ell(g, fx + 0.25 + q * 0.37, 3.0 + (q & 1) * 0.12, 0.24, 0.22, f[0]); for (let q = 0; q < 3; q++) H.ell(g, fx + 0.45 + q * 0.37, 3.35, 0.22, 0.2, f[1 - (q & 1)]); }
      for (let k = 0; k < 8; k++) H.poly(g, [x - 0.4 + k * 0.85, 6.4, x + 0.45 + k * 0.85, 6.4, x + 0.45 + k * 0.85, 4.9, x - 0.4 + k * 0.85, 4.9], c[k & 1]);
      for (let k = 0; k < 8; k++) H.half(g, x + 0.02 + k * 0.85, 4.9, 0.43, 0.32, c[k & 1], false);
      W.r(g, x - 0.5, 6.4, 6.9, 0.25, 'br2');
    }
    // the fountain in the middle: two basins, water
    H.ell(g, -3, 0.8, 4.2, 1, 'gy3'); W.r(g, -7.2, 0, 8.4, 0.9, 'gy3'); W.r(g, -7.2, 0.7, 8.4, 0.25, 'gy4'); H.ell(g, -3, 1.0, 3.8, 0.5, 'sb2');
    W.r(g, -3.3, 0.9, 0.6, 2.8, 'gy3'); H.ell(g, -3, 3.7, 1.8, 0.4, 'gy4'); H.ell(g, -3, 3.8, 1.5, 0.25, 'sb2');
  });
  const props = [
    { c: griddle(['br2', 'br3', 'br4']), x: 0, z: 13.4 },
    { c: prop([-1.4, -1.6, 1.4, 0], U, g => { P_.crate(g, 2.4, 1.1, ['br1', 'br3', 'br4'], ['rd2', 'rd4']); }), x: -6.2, z: 11.5 },
    { c: prop([-1.4, -1.6, 1.4, 0], U, g => P_.crate(g, 2.4, 1.1, ['br1', 'br3', 'br4'], ['yl2', 'yl3'])), x: 10.5, z: 14 },
    { c: prop([-0.5, -5.2, 0.5, 0], U, g => P_.post(g, 4.4, ['bu1', 'gy1'], 'gd3')), x: -8.4, z: 6 },
    { c: prop([-0.5, -5.2, 0.5, 0], U, g => P_.post(g, 4.4, ['bu1', 'gy1'], 'gd3')), x: 8.4, z: 6 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['mn1', 'wh2'])), x: -10.5, z: 9 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['mn1', 'wh2'])), x: 10.6, z: 9 },
    // big parasols over the near tables
    ...[[-10.5, 9], [10.6, 9]].map(([x, z]) => ({ c: prop([-2.2, -4.4, 2.2, 0], U, g => { H.rect(g, -0.05, -3.4, 0.1, 3.4, 'wh1'); for (let i = 0; i < 6; i++) H.poly(g, [0, -4.3, -2 + i * 0.67, -3.4, -1.33 + i * 0.67, -3.4], i & 1 ? 'wh2' : 'pk2'); for (let i = 0; i < 6; i++) H.half(g, -1.67 + i * 0.67, -3.4, 0.34, 0.16, i & 1 ? 'wh2' : 'pk2', false); }), x, z: z + 0.01 })),
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, ['br2', 'br3'], ['gr1', 'gr2', 'gr3'])), x: -12, z: 15 },
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, ['br2', 'br3'], ['gr1', 'gr2', 'gr3'])), x: 12.5, z: 4 },
  ];
  diners(props, [[-10.5, 9], [10.6, 9], [-15, 16, 1]], ['mn1', 'wh2'], 2);
  return { floor, wall, props, sky: skyDraw(sky, 0.05),
    // the noon sun: a warm haze, the fountain glinting, bunting strung across the square overhead, pigeons
    over: SC.atmo({
      steam: [{ x: 0, y: 1.5, z: 13.4 }],
      glows: [{ x: -3, y: 3.4, z: 21.8, r: 2.2, c: 'sb4', a: 0.3, f: 0.3, fl: 0.15 }, { x: 0, y: 1.2, z: 13.4, r: 1.6, c: 'or3', a: 0.25, f: 0.4, fl: 0.1 }],
      motes: { c: 'white', n: 26, box: [-12, 12, 0.5, 7, 4, 20], a: 0.35, vy: 0.0003 },
      grade: ['gd3', 0.16, 'soft-light'], vign: 0.3, vc: 'br1',
      extra: (ctx, cam, t) => { bunting(ctx, cam, t, [['rd2', 'wh2', 'gd2', 'sb2', 'gr3'], 12, 7.6]); pigeons(ctx, cam, t); },
    }),
    wallLive(ctx, cam, t, wp, wk) {
      // the fountain's jet: drops rising and falling (on the back plane)
      const fx = wp.x + (-3) * WPU * wk, fy = wp.y - 3.9 * WPU * wk;
      for (let i = 0; i < 14; i++) { const ph = ((t * 0.02 + i / 14) % 1), x = fx + Math.sin(i * 2.3) * ph * 18 * wk, y = fy - (ph * 2.2 - ph * ph * 2.2) * 30 * wk; ctx.fillStyle = i & 1 ? PP.sb4 : PP.white; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
    },
  };
};

/* ===================================================================================================== MOONLIGHT CARNIVAL */
SC.places.carnival = () => {
  const R = R0(31);
  const floor = SC.floorTex((g, X, Z) => {
    const s = SC.FPU;
    // boardwalk planks running away from the camera, nail heads, a few with paint
    for (let x = -32; x < 32; x += 0.7) {
      const c = R() < 0.3 ? 'br2' : R() < 0.6 ? 'br3' : 'br1';
      H.rect(g, X(x), 0, 0.7 * s, Z(-18), c); H.rect(g, X(x), 0, 2, Z(-18), 'br0'); H.rect(g, X(x) + 3, 0, 2, Z(-18), c === 'br1' ? 'br2' : 'br4');
      for (let z = -18; z < 22; z += 2 + R() * 3) { H.rect(g, X(x), Z(z), 0.7 * s, 2, 'br0'); H.rect(g, X(x) + 4, Z(z) + 4, 2, 2, 'gy3'); H.rect(g, X(x) + 0.7 * s - 6, Z(z) + 4, 2, 2, 'gy3'); }
    }
    // the bulb light pools in the evening (warm patches), confetti
    // night over the boards (blue, darker away from the lights), then the warm pools of the lamp posts, the tents' glow
    // spilling out along the back, the cannon's and the cart's light, a sheen of the bulbs on the varnish
    H.rect(g, 0, 0, X(32), Z(-18), 'rgba(22,16,70,0.42)');
    for (const [x, z, r] of [[-8.4, 4, 4], [8.4, 4, 4], [-12, 15, 3], [12, 15, 3], [0, 18, 3.4], [8.6, 9, 2.6], [1.6, 13.2, 3]]) { H.glow(g, X(x), Z(z), r * s, r * 0.75 * s, 'or3', 0.5); H.glow(g, X(x), Z(z), r * 0.4 * s, r * 0.3 * s, 'gd4', 0.35); }
    for (const x of [-27.5, -20, 8, 16, 24, 30]) H.beam(g, [X(x - 3), Z(21.9), X(x + 3), Z(21.9), X(x + 2), Z(16), X(x - 2), Z(16)], 'or3', 0.4, 0, Z(22), 0, Z(16));
    for (let i = 0; i < 40; i++) { const x = -14 + (i * 7.3) % 28, z = 2 + (i * 5.1) % 18; H.glow(g, X(x), Z(z), 0.5 * s, 0.12 * s, ['gd4', 'pk3', 'sb3'][i % 3], 0.4); }
    for (let i = 0; i < 500; i++) H.rect(g, X(-30 + R() * 60), Z(-16 + R() * 37), 3, 3, ['pk2', 'yl2', 'sb2', 'gr3', 'rd2'][i % 5]);
  });
  const sky = skyCanvas([[0, 'pu0'], [1, 'pu2']], g => {
    bands(g, [[0, 'pu0'], [90, 'bl0'], [190, 'pu1'], [260, 'pu2'], [300, 'pu3'], [480, 'pu3']]);
    const RR = R0(9); for (let i = 0; i < 160; i++) { const x = RR() * 960, y = RR() * 250; H.rect(g, x, y, RR() < 0.15 ? 2 : 1, RR() < 0.15 ? 2 : 1, RR() < 0.3 ? 'gd4' : 'wh2'); }
    H.ell(g, 760, 80, 34, 34, 'gd4'); H.ell(g, 772, 72, 30, 30, 'pu0');   // a crescent moon
    H.blob(g, [-20, 300, 200, 282, 460, 292, 700, 276, 980, 288, 980, 330, -20, 330], 'pu1');
  });
  // the Ferris wheel: 6 frames of its turn (8 spokes: a turn of 1/8 repeats)
  const WHEEL = [];
  for (let f = 0; f < 6; f++) {
    const rot = f / 6 * Math.PI / 4, rr = 6.5, u = WPU;
    WHEEL.push(A.bake(Math.ceil(rr * 2 * u + 40), Math.ceil(rr * 2 * u + 40), g => {
      const c = rr * u + 20; g.translate(c, c);
      for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4; H.line(g, [0, 0, Math.cos(a) * rr * u, Math.sin(a) * rr * u], 'pu3', 3); }
      g.beginPath(); g.arc(0, 0, rr * u, 0, Math.PI * 2); g.strokeStyle = PP.pu4; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.arc(0, 0, rr * u * 0.7, 0, Math.PI * 2); g.strokeStyle = PP.pu3; g.lineWidth = 2; g.stroke();
      for (let i = 0; i < 24; i++) { const a = rot + i * Math.PI / 12; H.ell(g, Math.cos(a) * rr * u, Math.sin(a) * rr * u, 2.5, 2.5, i & 1 ? 'gd3' : 'pk3'); }
      for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, x = Math.cos(a) * rr * u, y = Math.sin(a) * rr * u; H.rr(g, x - 9, y + 3, 18, 14, 4, ['rd2', 'sb2', 'gd2', 'gr3'][i & 3]); H.rect(g, x - 6, y + 6, 12, 5, 'gd4'); H.line(g, [x, y, x, y + 4], 'mt2', 1.5); }
      H.ell(g, 0, 0, 10, 10, 'gd2'); H.ell(g, 0, 0, 5, 5, 'gd4');
    }, { ow: 1 }));
  }
  const wall = wallPic(g => {
    // the wheel's legs (the wheel itself turns: wallLive)
    H.line(g, [-14, 0, -11, 11], 'pu2', 0.5); H.line(g, [-8, 0, -11, 11], 'pu2', 0.5); H.line(g, [-13, 3, -9, 3], 'pu2', 0.25);
    // striped tents with bulbs along their edges
    for (const [x, w, h, c] of [[-31, 7, 8, ['rd2', 'wh2']], [-23, 6, 6, ['bl2', 'wh2']], [5, 6, 7, ['gr2', 'yl2']], [12, 8, 9, ['rd2', 'yl2']], [21, 6, 7, ['pu3', 'wh2']], [27, 6, 6, ['bl2', 'yl2']]]) {
      for (let k = 0; k < 8; k++) { const x0 = x + k * w / 8; H.poly(g, [x0, 0, x0 + w / 8, 0, x0 + w / 8, h * 0.6, x0, h * 0.6], c[k & 1]); }
      for (let k = 0; k < 8; k++) { const x0 = x + k * w / 8; H.poly(g, [x0, h * 0.6, x0 + w / 8, h * 0.6, x + w / 2, h], c[(k + 1) & 1]); }
      H.rect(g, x + w / 2 - 0.08, h, 0.16, 1.4, 'gd1'); H.poly(g, [x + w / 2, h + 1.4, x + w / 2 + 1.2, h + 1.1, x + w / 2, h + 0.8], c[0]);
      for (let k = 0; k <= 8; k++) H.ell(g, x + k * w / 8, h * 0.6, 0.14, 0.14, 'gd4');
      W.r(g, x + w * 0.35, 0, w * 0.3, h * 0.42, 'ink');
    }
    // the carousel's top in the middle back
    W.r(g, -5, 0, 10, 4.2, 'pu1'); for (let k = 0; k < 10; k++) W.r(g, -4.8 + k, 0, 0.12, 4.2, 'gd2');
    H.poly(g, [-6, 4.2, 6, 4.2, 0, 8], 'rd2'); for (let k = 0; k < 6; k++) H.poly(g, [-6 + k * 2, 4.2, -5 + k * 2, 4.2, 0, 8], 'wh2');
    for (let k = 0; k <= 12; k++) H.ell(g, -6 + k, 4.1, 0.18, 0.18, 'gd4');
    W.txt(g, 'PANCAKE FAIR', 0, 12.5, 1.3, 'gd4', { st: 'rd1' });
    // strings of bulbs across the top
    for (let k = 0; k < 3; k++) { const y0 = 15 + k * 2.6; for (let x = -32; x < 32; x += 0.6) { const y = y0 - Math.abs(Math.sin((x + k * 4) / 8 * Math.PI)) * 1.6; H.rect(g, x, y, 0.6, 0.06, 'ink'); if (((x * 10) | 0) % 12 === 0) H.ell(g, x, y - 0.2, 0.18, 0.2, ['gd4', 'pk3', 'sb3'][k]); } }
  });
  // the pancake cannon (Bruno's station here): a brass barrel on a red carriage
  const cannon = prop([-2.4, -3.2, 2.4, 0.05], U, g => {
    for (const sd of [-1, 1]) { H.ell(g, sd * 1.4, -0.7, 0.7, 0.7, 'br1'); H.ell(g, sd * 1.4, -0.7, 0.56, 0.56, 'br3'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; H.line(g, [sd * 1.4, -0.7, sd * 1.4 + Math.cos(a) * 0.5, -0.7 + Math.sin(a) * 0.5], 'br1', 0.08); } H.ell(g, sd * 1.4, -0.7, 0.14, 0.14, 'gd2'); }
    H.rect(g, -1.4, -1.2, 2.8, 0.6, 'rd1'); H.rect(g, -1.4, -1.2, 2.8, 0.15, 'rd2');
    g.save(); g.translate(0, -1.4); g.rotate(-0.5); H.rr(g, -0.7, -2.2, 1.4, 2.6, 0.5, 'gd1'); H.rr(g, -0.55, -2.2, 0.6, 2.6, 0.3, 'gd2'); H.ell(g, 0, -2.2, 0.72, 0.3, 'gd0'); H.ell(g, 0, -2.2, 0.5, 0.2, 'bu0'); H.rect(g, -0.75, -1.2, 1.5, 0.2, 'gd3'); g.restore();
  });
  const props = [
    { c: cannon, x: 1.6, z: 13.2 },
    { c: griddle(['pu1', 'pu2', 'pu3']), x: -1.6, z: 13.6 },
    { c: prop([-1.4, -1.6, 1.4, 0], U, g => P_.crate(g, 2.4, 1.1, ['br1', 'br3', 'br4'], ['pk2', 'pk4'])), x: -6.2, z: 11.5 },
    // a popcorn cart and a balloon seller's bunch
    { c: prop([-1.4, -3.4, 1.4, 0], U, g => { for (const sd of [-1, 1]) H.ell(g, sd * 0.8, -0.3, 0.3, 0.3, 'mt1'); H.rect(g, -1.1, -1.6, 2.2, 1.2, 'rd2'); H.rect(g, -1.1, -1.6, 2.2, 0.2, 'wh2'); H.rect(g, -1, -2.8, 2, 1.2, 'sb4'); for (let i = 0; i < 14; i++) H.ell(g, -0.8 + (i % 5) * 0.4, -1.8 - Math.floor(i / 5) * 0.3, 0.16, 0.14, 'yl3'); H.poly(g, [-1.3, -2.8, 1.3, -2.8, 0, -3.3], 'rd2'); }), x: 9.6, z: 8 },
    { c: prop([-1.3, -5, 1.3, 0], U, g => { for (let i = 0; i < 7; i++) { const x = (i % 4 - 1.5) * 0.6, y = -3.4 - Math.floor(i / 4) * 0.8 + (i & 1) * 0.2; H.line(g, [0, -1, x, y], 'wh1', 0.04); H.ell(g, x, y, 0.4, 0.48, ['rd2', 'sb2', 'gd2', 'pk2', 'gr3', 'pu3', 'or2'][i]); H.ell(g, x - 0.12, y - 0.16, 0.1, 0.14, 'white'); } H.rect(g, -0.08, -1, 0.16, 1, 'br2'); }), x: -9.8, z: 7 },
    { c: prop([-0.5, -5.2, 0.5, 0], U, g => P_.post(g, 4.4, ['gd0', 'gd1'], 'gd4')), x: -8.4, z: 4 },
    { c: prop([-0.5, -5.2, 0.5, 0], U, g => P_.post(g, 4.4, ['gd0', 'gd1'], 'gd4')), x: 8.4, z: 4 },
  ];
  diners(props, [[-11.5, 10, 1], [11.5, 10.5, 1], [-15, 17, 1]], ['pu2', 'wh2'], 3);
  return { floor, wall, props, sky: skyDraw(sky, 0),
    // the fair at night: the bulbs' halos, the lamp posts, the popcorn cart and the cannon's fire, sparks drifting up,
    // the sky flashing when a firework bursts
    over: SC.atmo({
      steam: [{ x: -1.6, y: 1.5, z: 13.6 }],
      glows: [[-8.4, 4.6, 4], [8.4, 4.6, 4]].map(([x, y, z]) => ({ x, y, z, r: 2.4, c: 'gd3', a: 0.4, f: 0.11, fl: 0.08 }))
        .concat([{ x: 8.6, y: 2.2, z: 9, r: 2, c: 'gd4', a: 0.3 }, { x: -1.6, y: 1.2, z: 13.6, r: 1.8, c: 'pk3', a: 0.3 }, { x: 1.6, y: 1.4, z: 13.2, r: 2, c: 'or3', a: 0.25, f: 0.3, fl: 0.2 }])
        .concat([-27.5, -20, 8, 16, 24, 30].map(x => ({ x, y: 6.5, z: 21.8, r: 4, c: 'gd3', a: 0.16, f: 0.07 }))),
      motes: { c: 'gd3', n: 40, box: [-14, 14, 0.2, 9, 2, 20], a: 0.6, vy: 0.0012 },
      grade: ['pu2', 0.22, 'soft-light'], vign: 0.6, vc: 'pu0',
      extra: (ctx, cam, t) => {
        // a firework's flash lights the whole fair for a moment
        for (let k = 0; k < 2; k++) { const per = 170 + k * 60, ph = (t + k * 90) % per; if (ph > 26) continue; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - ph / 26) * 0.12; ctx.fillStyle = [PP.pk3, PP.gd3, PP.sb3, PP.gr4][(Math.floor(t / per) + k) & 3]; ctx.fillRect(0, 0, 640, 480); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
        bulbs(ctx, cam, t);
      },
    }),
    wallLive(ctx, cam, t, wp, wk) {
      const c = WHEEL[Math.floor(t / 10) % 6], s = wk, w = Math.round(c.width * s), h = Math.round(c.height * s);
      const x = wp.x + (-11) * WPU * wk, y = wp.y - 11 * WPU * wk;
      ctx.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
      // fireworks bursting high over the fair, now and then
      for (let k = 0; k < 2; k++) {
        const per = 170 + k * 60, ph = (t + k * 90) % per; if (ph > 70) continue;
        const fx = 140 + ((Math.floor((t + k * 90) / per) * 211 + k * 300) % 360), fy = 40 + k * 30, r = ph * 0.9, cc = [PP.pk3, PP.gd3, PP.sb3, PP.gr4][(Math.floor(t / per) + k) & 3];
        ctx.fillStyle = cc; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; ctx.fillRect(Math.round(fx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r * 0.9 + ph * ph * 0.004), ph > 50 ? 1 : 2, ph > 50 ? 1 : 2); }
      }
    },
  };
};

/* ===================================================================================================== SKY GARDEN */
SC.places.roof = () => {
  const R = R0(41);
  const floor = SC.floorTex((g, X, Z) => {
    const s = SC.FPU;
    H.rect(g, 0, 0, X(32), Z(-18), 'or1');
    // terracotta tiles in the middle, decking boards outside
    for (let x = -32; x < 32; x += 0.5) { H.rect(g, X(x), 0, 0.5 * s, Z(-18), ((x * 2) & 1) ? 'br3' : 'br4'); H.rect(g, X(x), 0, 1, Z(-18), 'br1'); }
    for (let z = -12; z < 22; z += 1) for (let x = -10; x < 10; x += 1) { const c = R() < 0.3 ? 'or1' : R() < 0.6 ? 'or2' : 'sy2'; H.rect(g, X(x) + 1, Z(z + 1) + 1, s - 2, s - 2, c); H.rect(g, X(x) + 2, Z(z + 1) + 2, s - 4, 2, 'or3'); }
    // the long sunset light and the railing's shadow
    for (let z = 19; z < 22; z += 0.25) H.rect(g, 0, Z(z), X(32), 2, 'or0');
    // the low sun behind the city: the floor glows toward the edge and dims toward the camera, the glare in the middle
    // where the sun is, the stair hut's and the planters' long shadows reaching forward
    H.grad(g, 0, Z(22), X(32), Z(-18) - Z(22), [[0, 'gd4', 0.35], [0.35, 'or3', 0.12], [1, 'or3', 0]], 'lighter');
    H.grad(g, 0, Z(22), X(32), Z(-18) - Z(22), [[0, 'pu1', 0], [0.5, 'pu1', 0.15], [1, 'pu1', 0.4]]);
    H.glow(g, X(4), Z(19), 8 * s, 6 * s, 'gd4', 0.3);
    for (const x of [-12, -6, 4, 9, 24, 17.5]) H.beam(g, [X(x - 1.6), Z(21.8), X(x + 1.6), Z(21.8), X(x + 2.5), Z(14), X(x - 0.5), Z(14)], 'pu1', 0.5, 0, Z(22), 0, Z(14), 'source-over');
    for (let i = 0; i < 160; i++) { const x = -30 + R() * 60, z = -16 + R() * 37; H.ell(g, X(x), Z(z), 3, 2, ['gr3', 'yl2', 'or3'][i % 3]); }   // leaves blown about
  });
  const sky = skyCanvas([[0, 'pu1'], [1, 'or3']], g => {
    bands(g, [[0, 'pu1'], [60, 'pu2'], [120, 'pk1'], [180, 'or1'], [230, 'or2'], [270, 'or3'], [300, 'or4'], [480, 'or4']]);
    H.ell(g, 640, 276, 46, 46, 'gd3'); H.ell(g, 640, 276, 38, 38, 'gd4');
    for (const [x, y, s] of [[200, 160, 22], [420, 120, 28], [780, 190, 20]]) cloud(g, x, y, s, ['pk2', 'or3']);
    // the city below in silhouette, a few windows lit
    const RR = R0(3); for (let x = -10; x < 970;) { const w = 18 + RR() * 30, h = 26 + RR() * 70; H.rect(g, x, 300 - h, w, h + 40, 'pu1'); for (let k = 0; k < 10; k++) if (RR() < 0.6) H.rect(g, x + 3 + RR() * (w - 6), 300 - h + 5 + RR() * (h - 10), 3, 3, 'gd3'); x += w + 2; }
  });
  const wall = wallPic(g => {
    // the roof edge: a white railing on a low wall, the water tower and the stair hut, ivy
    W.r(g, -32, 0, 64, 1.6, 'wh1'); W.r(g, -32, 1.4, 64, 0.3, 'wh2'); W.r(g, -32, 0, 64, 0.2, 'gy2');
    for (let x = -32; x < 32; x += 0.8) W.r(g, x, 1.6, 0.12, 1.8, 'wh2'); W.r(g, -32, 3.3, 64, 0.22, 'wh2');
    // the water tower (left)
    for (const lx of [-22, -18]) W.r(g, lx, 0, 0.3, 6, 'br1'); H.line(g, [-22, 1, -18, 5], 'br1', 0.18); H.line(g, [-18, 1, -22, 5], 'br1', 0.18);
    W.r(g, -23, 6, 6, 5, 'br2'); for (let i = 0; i < 6; i++) W.r(g, -23 + i, 6, 0.12, 5, 'br1'); W.r(g, -23.2, 7, 6.4, 0.25, 'gy1'); W.r(g, -23.2, 9.6, 6.4, 0.25, 'gy1'); H.poly(g, [-23.4, 11, -16.6, 11, -20, 13], 'br1');
    // the stair hut (right) with a door and a lantern
    W.r(g, 14, 0, 7, 6.5, 'wh1'); W.r(g, 14, 0, 0.5, 6.5, 'wh2'); H.poly(g, [13.6, 6.5, 21.4, 6.5, 21.4, 7.4, 13.6, 7.4], 'gy1');
    W.r(g, 16, 0, 2.4, 4.6, 'gr1'); W.r(g, 16.2, 0, 2, 4.4, 'gr2'); H.ell(g, 17.8, 2.2, 0.15, 0.15, 'gd2'); H.ell(g, 19.6, 4.6, 0.4, 0.5, 'gd3');
    for (let i = 0; i < 40; i++) { const x = 14 + (i * 0.37) % 7, y = 6.4 - (i * 0.53) % 4; H.ell(g, x, y, 0.35, 0.25, ['gr1', 'gr2', 'gr3'][i % 3]); }
    // planters with tall flowers along the edge
    for (const px of [-12, -6, 4, 9, 24]) { W.r(g, px - 1.6, 0, 3.2, 1.4, 'br2'); W.r(g, px - 1.6, 1.2, 3.2, 0.3, 'br3'); for (let i = 0; i < 6; i++) { const fx = px - 1.3 + i * 0.52, fh = 1.6 + (i % 3) * 0.6; H.line(g, [fx, 1.4, fx, 1.4 + fh], 'gr2', 0.1); H.ell(g, fx, 1.4 + fh, 0.28, 0.28, ['rd2', 'yl2', 'pk2', 'wh2'][i & 3]); H.ell(g, fx, 1.4 + fh, 0.1, 0.1, 'gd2'); } }
    // the windsock's pole (the sock itself flies in wallLive)
    W.r(g, 1.2, 0, 0.18, 9, 'gy3'); H.ell(g, 1.29, 9, 0.25, 0.25, 'rd2');
    // strings of little lights
    for (let x = -32; x < 32; x += 0.5) { const y = 8 - Math.abs(Math.sin(x / 6 * Math.PI)) * 1.2; H.rect(g, x, y, 0.5, 0.05, 'ink'); if (((x * 2) | 0) % 3 === 0) H.ell(g, x, y - 0.18, 0.16, 0.16, 'gd4'); }
  });
  const props = [
    { c: griddle(['or0', 'or1', 'or2']), x: 0, z: 13.4 },
    { c: prop([-1.4, -1.6, 1.4, 0], U, g => P_.crate(g, 2.4, 1.1, ['br1', 'br3', 'br4'], ['gr3', 'gr4'])), x: -6.2, z: 11.5 },
    { c: prop([-1, -4.2, 1, 0], U, g => { H.rect(g, -0.9, -1, 1.8, 1, 'wh1'); H.rect(g, -0.9, -1, 1.8, 0.2, 'wh2'); H.rect(g, -0.1, -2.4, 0.2, 1.4, 'br1'); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; H.ell(g, Math.cos(a) * 0.7, -3 + Math.sin(a) * 0.7, 0.45, 0.4, ['gr1', 'gr2', 'gr3'][i % 3]); } H.ell(g, 0, -3, 0.6, 0.6, 'gr2'); for (let i = 0; i < 5; i++) H.ell(g, Math.cos(i) * 0.5, -3 + Math.sin(i) * 0.5, 0.12, 0.12, 'or2'); }), x: -10.5, z: 6 },
    { c: prop([-1, -4.2, 1, 0], U, g => { H.rect(g, -0.9, -1, 1.8, 1, 'wh1'); H.rect(g, -0.9, -1, 1.8, 0.2, 'wh2'); H.rect(g, -0.1, -2.4, 0.2, 1.4, 'br1'); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; H.ell(g, Math.cos(a) * 0.7, -3 + Math.sin(a) * 0.7, 0.45, 0.4, ['gr1', 'gr2', 'gr3'][i % 3]); } H.ell(g, 0, -3, 0.6, 0.6, 'gr2'); }), x: 10.5, z: 6 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['or1', 'wh2'])), x: -9.5, z: 10.5 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['or1', 'wh2'])), x: 9.6, z: 11 },
    { c: prop([-0.8, -3, 0.8, 0], U, g => P_.plant(g, ['wh1', 'wh2'], ['gr1', 'gr2', 'gr3'])), x: 12.4, z: 15 },
  ];
  diners(props, [[-9.5, 10.5], [9.6, 11], [14, 17, 1]], ['or1', 'wh2'], 4);
  // the windsock: its fill follows the wind (S.wind passed through t as an object: see game.js)
  return { floor, wall, props, sky: skyDraw(sky, 0.02),
    // dusk: the low sun's glare over the city, its warm light on everything, the string lights coming on
    over: SC.atmo({
      steam: [{ x: 0, y: 1.5, z: 13.4 }],
      glows: [{ x: 0, y: 1.2, z: 13.4, r: 1.6, c: 'or3', a: 0.25, f: 0.4, fl: 0.1 }, { x: 19.6, y: 4.6, z: 21.8, r: 1.6, c: 'gd3', a: 0.35 }]
        .concat(Array.from({ length: 21 }, (_, i) => { const x = -30 + i * 3; return { x, y: 8 - Math.abs(Math.sin(x / 6 * Math.PI)) * 1.2 - 0.2, z: 21.8, r: 0.9, c: 'gd3', a: 0.3, f: 0.09, fl: 0.15 }; })),
      grade: ['or2', 0.26, 'soft-light'], vign: 0.45, vc: 'pu1',
      extra: (ctx, cam, t) => { sunGlare(ctx, cam, t); },
    }),
    wallLive(ctx, cam, t, wp, wk, wind) {
      const x = wp.x + 1.29 * WPU * wk, y = wp.y - 9 * WPU * wk, w = wind || 0, k = Math.min(1, Math.abs(w)), dir = w >= 0 ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const len = (6 + i * 0) * wk, droop = (1 - k) * (i + 1) * 3 * wk + Math.sin(t * 0.3 + i) * 1.2 * wk;
        ctx.fillStyle = i & 1 ? PP.wh2 : PP.or2; ctx.fillRect(Math.round(x + dir * (i * len * (0.4 + 0.6 * k))) - (dir < 0 ? Math.round(len) : 0), Math.round(y + droop - (3 - i * 0.4) * wk), Math.round(len), Math.max(2, Math.round((6 - i * 0.8) * wk)));
      }
    },
  };
};

/* ===================================================================================================== ROYAL BANQUET */
SC.places.castle = () => {
  const R = R0(53);
  const floor = SC.floorTex((g, X, Z) => {
    const s = SC.FPU;
    // marble: big diagonal checks of cream and rose, veins
    for (let z = -18; z < 22; z += 1.5) for (let x = -32; x < 32; x += 1.5) { const on = (Math.round(x / 1.5) + Math.round(z / 1.5)) & 1; H.rect(g, X(x), Z(z + 1.5), 1.5 * s, 1.5 * s, on ? 'pk4' : 'wh1'); H.rect(g, X(x), Z(z + 1.5), 1.5 * s, 1, 'wh0'); H.rect(g, X(x), Z(z + 1.5), 1, 1.5 * s, 'wh0'); }
    for (let i = 0; i < 140; i++) { const x = -30 + R() * 60, z = -16 + R() * 37; H.curve(g, [X(x), Z(z), X(x + 0.4), Z(z + 0.3), X(x + 0.2), Z(z + 0.8)], 'wh0', 1); }
    // the red carpet up the middle with gold borders
    H.rect(g, X(-2.6), 0, 5.2 * s, Z(-18), 'gd1'); H.rect(g, X(-2.4), 0, 4.8 * s, Z(-18), 'rd1'); H.rect(g, X(-2.1), 0, 4.2 * s, Z(-18), 'rd2');
    for (let z = -18; z < 22; z += 1.2) { H.rect(g, X(-0.3), Z(z), 0.6 * s, 0.1 * s, 'gd2'); H.rect(g, X(-0.1), Z(z) - 0.1 * s, 0.2 * s, 0.3 * s, 'gd2'); }
    // moonlight from the windows: pale bands
    // night in the hall: the marble dims away from the lights; the chandeliers' warm pools; the moon through the four
    // windows in long cool bands; the carpet's pile catching the candlelight
    H.rect(g, 0, 0, X(32), Z(-18), 'rgba(40,20,60,0.4)');
    for (const [x, z] of [[-4, 7], [4, 7], [0, 16], [-8, 14], [8, 14]]) { H.glow(g, X(x), Z(z), 4.2 * s, 3 * s, 'gd3', 0.42); H.glow(g, X(x), Z(z), 1.4 * s, 1 * s, 'gd4', 0.3); }
    for (const wx of [-18, -9, 9, 18]) H.beam(g, [X(wx - 1.5), Z(21.8), X(wx + 1.5), Z(21.8), X(wx + 3), Z(10), X(wx), Z(10)], 'bl3', 0.5, 0, Z(22), 0, Z(10));
    H.grad(g, X(-2.4), 0, 4.8 * s, Z(-18), [[0, 'ink', 0.25], [0.3, 'ink', 0], [0.7, 'ink', 0], [1, 'ink', 0.25]], 'source-over', true);
  });
  const wall = wallPic(g => {
    // stone blocks
    W.r(g, -32, 0, 64, 26, 'gy2');
    for (let y = 0; y < 26; y += 1.2) for (let x = -32 + ((y / 1.2) & 1) * 1.2; x < 32; x += 2.4) { W.r(g, x + 0.06, y + 0.06, 2.28, 1.08, R() < 0.3 ? 'gy3' : 'gy2'); W.r(g, x + 0.06, y + 1.0, 2.28, 0.12, 'gy1'); }
    // tall arched windows with the moon and stars, stained-glass tops
    for (const wx of [-18, -9, 9, 18]) {
      W.r(g, wx - 2, 4, 4, 11, 'gy4'); W.r(g, wx - 1.7, 4.2, 3.4, 10.6, 'bl0'); H.half(g, wx, 15, 2, 2, 'gy4', false);
      g.save(); g.beginPath(); g.rect(wx - 1.7, 4.2, 3.4, 10.6); g.arc(wx, 14.8, 1.7, 0, Math.PI); g.clip();
      W.r(g, wx - 2, 4, 4, 13, 'bl0'); for (let i = 0; i < 12; i++) H.rect(g, wx - 1.6 + ((i * 1.37) % 3.2), 5 + ((i * 2.1) % 9), 0.1, 0.1, 'wh2');
      if (wx === 9) { H.ell(g, wx + 0.4, 12, 1, 1, 'gd4'); }
      for (let k = 0; k < 6; k++) { const a = Math.PI * k / 6; H.poly(g, [wx, 14.8, wx + Math.cos(a) * 1.7, 14.8 + Math.sin(a) * 1.7, wx + Math.cos(a + Math.PI / 6) * 1.7, 14.8 + Math.sin(a + Math.PI / 6) * 1.7], ['rd2', 'bl2', 'gd2', 'gr2', 'pu3', 'rd2'][k]); }
      W.r(g, wx - 0.06, 4.2, 0.12, 10.6, 'gy3'); W.r(g, wx - 1.7, 9.5, 3.4, 0.12, 'gy3');
      g.restore();
    }
    // banners between the windows: the King's pancake crest
    for (const bx of [-13.5, 13.5, -24, 24]) { W.r(g, bx - 1.2, 9, 2.4, 9, 'rd1'); W.r(g, bx - 1, 9.4, 2, 8.4, 'rd2'); H.poly(g, [bx - 1.2, 9, bx, 7.8, bx + 1.2, 9], 'rd1'); W.r(g, bx - 1.4, 18, 2.8, 0.3, 'gd2'); for (let i = 0; i < 3; i++) H.ell(g, bx, 12 + i * 0.6, 0.8 - i * 0.1, 0.25, 'gd2'); H.rect(g, bx - 0.25, 13.7, 0.5, 0.3, 'gd4'); }
    // the throne dais in the middle: steps, a gold throne back with a pancake crown on top
    W.r(g, -6, 0, 12, 0.8, 'rd1'); W.r(g, -5, 0.8, 10, 0.8, 'rd2'); W.r(g, -4, 1.6, 8, 0.8, 'rd1');
    W.r(g, -2.6, 2.4, 5.2, 6.4, 'gd1'); W.r(g, -2.2, 2.4, 4.4, 6, 'rd2'); H.half(g, 0, 8.8, 2.6, 1.6, 'gd1', false); for (let i = 0; i < 3; i++) H.ell(g, 0, 10.6 + i * 0.6, 1.2 - i * 0.12, 0.3, i === 2 ? 'gd4' : 'gd2');
    // the long banquet tables at the sides with candles
    for (const tx of [-30, -27, 21, 24]) { W.r(g, tx, 0, 6, 1.6, 'wh1'); W.r(g, tx, 1.4, 6, 0.25, 'wh2'); for (let i = 0; i < 3; i++) { W.r(g, tx + 1 + i * 2, 1.65, 0.16, 0.8, 'wh2'); H.ell(g, tx + 1.08 + i * 2, 2.6, 0.12, 0.2, 'gd3'); } }
    // night in the hall: the stone in shadow, warm where the candles and the chandeliers reach, the moon cold in the
    // glass, the throne lit from below
    W.r(g, -32, 0, 64, 26, 'rgba(30,14,50,0.38)');
    for (const tx of [-30, -27, 21, 24]) for (let i = 0; i < 3; i++) H.glow(g, tx + 1.08 + i * 2, 2.8, 2.6, 2.2, 'gd3', 0.28);
    for (const x of [-4, 4, 0, -8, 8]) H.glow(g, x * 1.3, 12, 7, 5, 'or3', 0.2);
    for (const wx of [-18, -9, 9, 18]) { H.glow(g, wx, 10, 4, 7, 'bl3', 0.22); H.grad(g, wx - 2.2, 3.4, 4.4, 0.8, [[0, 'ink', 0], [1, 'ink', 0.4]], 'source-over'); }
    H.glow(g, 0, 4, 7, 6, 'gd3', 0.3);
    for (const bx of [-13.5, 13.5, -24, 24]) H.grad(g, bx + 1.2, 9, 0.9, 9, [[0, 'ink', 0.4], [1, 'ink', 0]], 'source-over', true);
  });
  const chand = prop([-1.6, -2.6, 1.6, 0.4], U, g => {
    H.line(g, [0, -1, 0, -3], 'gd1', 0.08); H.ell(g, 0, -0.2, 1.4, 0.3, 'gd1'); H.ell(g, 0, -0.3, 1.2, 0.2, 'gd2');
    for (let i = 0; i < 7; i++) { const x = -1.2 + i * 0.4; H.rect(g, x - 0.06, -0.8, 0.12, 0.5, 'wh2'); H.ell(g, x, -0.92, 0.08, 0.14, 'gd4'); H.line(g, [x, -0.1, x, 0.25], 'sb4', 0.05); }
    H.ell(g, 0, 0.3, 0.2, 0.3, 'sb4');
  });
  const armor = prop([-0.8, -3.6, 0.8, 0], U, g => {
    H.rect(g, -0.7, -0.3, 1.4, 0.3, 'gy1'); for (const sd of [-1, 1]) H.rect(g, sd * 0.25 - 0.16, -1.6, 0.32, 1.3, 'mt2');
    H.rr(g, -0.5, -2.8, 1, 1.3, 0.3, 'mt2'); H.rr(g, -0.42, -2.75, 0.4, 1.1, 0.2, 'mt3'); H.ell(g, 0, -3.1, 0.38, 0.42, 'mt2'); H.rect(g, -0.3, -3.15, 0.6, 0.1, 'ink'); H.poly(g, [0, -3.5, 0.15, -3.9, -0.1, -3.9], 'rd2');
    H.line(g, [0.65, -0.2, 0.65, -3.6], 'br2', 0.08); H.poly(g, [0.5, -3.6, 0.8, -3.6, 0.65, -4], 'mt3');
  });
  const props = [
    { c: griddle(['gd0', 'gd1', 'gd2']), x: 0, z: 13.4 },
    { c: prop([-1.4, -1.6, 1.4, 0], U, g => P_.crate(g, 2.4, 1.1, ['rd0', 'rd1', 'rd2'], ['gd2', 'gd4'])), x: -6.2, z: 11.5 },
    { c: armor, x: -10.5, z: 12 }, { c: armor, x: 10.5, z: 12, flip: true }, { c: armor, x: -12, z: 6 }, { c: armor, x: 12, z: 6, flip: true },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['rd1', 'wh2'])), x: -9.5, z: 9 },
    { c: prop([-1.6, -1.7, 1.6, 0], U, g => P_.table(g, ['rd1', 'wh2'])), x: 9.6, z: 9 },
  ];
  diners(props, [[-9.5, 9], [9.6, 9], [-14, 16, 1], [14, 16, 1]], ['rd1', 'wh2'], 5);
  for (const [x, z] of [[-4, 7], [4, 7], [0, 16], [-8, 14], [8, 14]]) props.push({ c: chand, x, z, y: 6.4 });
  return { floor, wall, props, ceil: PP.gy1, gloss: 0.2,
    // the banquet by candlelight: the chandeliers' warm halos, moonlight slanting through the tall windows with dust in
    // it, the candles on the long tables flickering
    over: SC.atmo({
      steam: [{ x: 0, y: 1.5, z: 13.4 }],
      shafts: [-18, -9, 9, 18].map(wx => ({ q: [[wx - 1.7, 16, 21.9], [wx + 1.7, 16, 21.9], [wx + 3.4, 0, 10], [wx, 0, 10]], c: 'bl3', a: 0.22 })),
      glows: [[-4, 7], [4, 7], [0, 16], [-8, 14], [8, 14]].map(([x, z]) => ({ x, y: 5.9, z, r: 2.6, c: 'gd3', a: 0.38, f: 0.13, fl: 0.07 }))
        .concat([-30, -27, 21, 24].flatMap(tx => [1, 3, 5].map(i => ({ x: tx + i + 0.08, y: 2.6, z: 21.8, r: 0.7, c: 'gd3', a: 0.4, f: 0.3, fl: 0.25 }))))
        .concat([{ x: 0, y: 1.2, z: 13.4, r: 1.8, c: 'or3', a: 0.3, f: 0.4, fl: 0.1 }, { x: 0, y: 10.8, z: 21.8, r: 3, c: 'gd3', a: 0.2 }]),
      motes: { c: 'gd4', n: 60, box: [-20, 20, 0.5, 12, 8, 21], a: 0.45 },
      grade: ['pu1', 0.16, 'soft-light'], vign: 0.55, vc: 'pu0',
    }),
  };
};

window.PancakePlaces = { POS, U, griddle };
})();
