/* BROOM EXPRESS — what stands along the route: houses, lamps, pines, bridges, rings, boats, towers … as world sprites
   (BroomArt.sprite: drawn in world units, snapped to the palette, outlined, with halved copies). claude/bitbox-broom-spec.md §5.
   Made per district on first use (the houses take the district's colours) and kept while it is played. */
(function () {
'use strict';
const A = window.BroomArt, { BP, H, rndOf, sprite } = A;
const ALLPAL = Object.values(BP);
const SP = (w, h, ax, ay, u, fn, o) => sprite(w, h, ax, ay, u, fn, Object.assign({ pal: ALLPAL }, o || {}));

/* ---------------- houses ---------------- */
// a town house's front, w × h units, standing on its bottom middle. The moon is up to the left: the left edge of each
// wall catches it, the right falls in shade. th: the district's colours.
function house(v, th, snow, rnd) {
  const tgt = v >= 12;
  const w = 4.4 + rnd() * 1.4, floors = 2 + ((rnd() * (tgt ? 2 : 3)) | 0), fh = 1.75, wallH = floors * fh + 0.5;
  const style = ['gable', 'step', 'hip', 'timber', 'gable', 'round'][(rnd() * 6) | 0];
  const roofH = style === 'hip' ? 1.6 : style === 'round' ? 1.8 : 2.4 + rnd() * 0.6;
  const H0 = wallH + roofH + 1.2;
  const wall = tgt ? 'wm4' : th.walls[(rnd() * th.walls.length) | 0];
  const lit = tgt ? 1 : 0.35 + rnd() * 0.45;
  return SP(w + 0.6, H0, (w + 0.6) / 2, H0, 26, (g) => {
    const x0 = 0.3, y0 = H0 - wallH;   // wall's top-left
    // the wall, a moonlit stripe and a shaded one
    H.rect(g, x0, y0, w, wallH, wall);
    g.fillStyle = 'rgba(190,200,255,0.18)'; g.fillRect(x0, y0, 0.35, wallH);
    g.fillStyle = 'rgba(10,6,30,0.28)'; g.fillRect(x0 + w - 0.45, y0, 0.45, wallH);
    if (style === 'timber') {   // dark beams in crosses
      g.strokeStyle = BP.wd0; g.lineWidth = 0.16;
      for (let f = 0; f <= floors; f++) { g.beginPath(); g.moveTo(x0, y0 + f * fh + 0.2); g.lineTo(x0 + w, y0 + f * fh + 0.2); g.stroke(); }
      for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(x0 + k * w / 4, y0); g.lineTo(x0 + k * w / 4, y0 + wallH); g.stroke(); }
      for (let f = 0; f < floors; f++) for (let k = 0; k < 4; k += 3) { g.beginPath(); g.moveTo(x0 + k * w / 4, y0 + f * fh + 0.2); g.lineTo(x0 + (k + 1) * w / 4, y0 + (f + 1) * fh + 0.2); g.stroke(); }
    } else if (style !== 'round') {   // brick courses / stone joints
      g.fillStyle = 'rgba(0,0,0,0.12)';
      for (let yy = y0 + 0.3; yy < y0 + wallH; yy += 0.36) g.fillRect(x0, yy, w, 0.05);
    }
    // the roof
    const rc = snow ? 'sn2' : th.roof[1 + ((rnd() * (th.roof.length - 1)) | 0)];
    if (style === 'gable' || style === 'timber') {
      H.poly(g, [x0 - 0.3, y0 + 0.1, x0 + w / 2, y0 - roofH, x0 + w + 0.3, y0 + 0.1], rc);
      H.poly(g, [x0 + w / 2, y0 - roofH, x0 + w + 0.3, y0 + 0.1, x0 + w / 2 + 0.25, y0 + 0.1], 'rf0');
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.06;
      for (let k = 1; k < 7; k++) { const t = k / 7; g.beginPath(); g.moveTo(x0 + w / 2 - (w / 2 + 0.3) * t, y0 - roofH + roofH * t); g.lineTo(x0 + w / 2 + (w / 2 + 0.3) * t, y0 - roofH + roofH * t); g.stroke(); }
      // a round attic window
      H.ell(g, x0 + w / 2, y0 - roofH * 0.42, 0.42, 0.42, 'ink'); H.ell(g, x0 + w / 2, y0 - roofH * 0.42, 0.32, 0.32, rnd() < lit ? 'win2' : 'wa1');
      if (snow) H.poly(g, [x0 - 0.35, y0 + 0.1, x0 + w / 2, y0 - roofH - 0.12, x0 + w + 0.35, y0 + 0.1, x0 + w / 2, y0 - roofH + 0.4], 'sn3');
    } else if (style === 'step') {
      const n = 4, sw = (w + 0.2) / (n * 2 - 1);
      for (let k = 0; k < n; k++) { const xx = x0 - 0.1 + k * sw, ww = w + 0.2 - k * sw * 2; H.rect(g, xx, y0 - (k + 1) * roofH / n, ww, roofH / n + 0.05, wall); H.rect(g, xx - 0.06, y0 - (k + 1) * roofH / n, ww + 0.12, 0.14, th.trim); }
      H.rect(g, x0 + w / 2 - 0.3, y0 - roofH * 0.7, 0.6, 0.8, 'ink'); H.rect(g, x0 + w / 2 - 0.22, y0 - roofH * 0.7 + 0.08, 0.44, 0.64, rnd() < lit ? 'win2' : 'wa1');
    } else if (style === 'hip') {
      H.poly(g, [x0 - 0.3, y0 + 0.1, x0 + 0.5, y0 - roofH, x0 + w - 0.5, y0 - roofH, x0 + w + 0.3, y0 + 0.1], rc);
      H.poly(g, [x0 + w - 0.5, y0 - roofH, x0 + w + 0.3, y0 + 0.1, x0 + w - 0.9, y0 + 0.1], 'rf0');
      // dormers
      for (let k = 0; k < 2; k++) { const dx = x0 + w * (0.3 + k * 0.4); H.poly(g, [dx - 0.42, y0 - 0.1, dx - 0.42, y0 - 0.8, dx, y0 - 1.2, dx + 0.42, y0 - 0.8, dx + 0.42, y0 - 0.1], wall); H.rect(g, dx - 0.24, y0 - 0.78, 0.48, 0.58, rnd() < lit ? 'win2' : 'wa1'); }
      if (snow) H.rect(g, x0 + 0.2, y0 - roofH - 0.1, w - 0.4, 0.3, 'sn3');
    } else {   // round: an onion-ish dome / a curved Dutch neck gable
      g.beginPath(); g.moveTo(x0 - 0.1, y0 + 0.1); g.quadraticCurveTo(x0 - 0.1, y0 - roofH * 0.8, x0 + w / 2, y0 - roofH); g.quadraticCurveTo(x0 + w + 0.1, y0 - roofH * 0.8, x0 + w + 0.1, y0 + 0.1); g.closePath(); H.fill(g, wall);
      g.lineWidth = 0.14; g.strokeStyle = BP[th.trim]; g.stroke();
      H.ell(g, x0 + w / 2, y0 - roofH * 0.45, 0.5, 0.5, 'ink'); H.ell(g, x0 + w / 2, y0 - roofH * 0.45, 0.38, 0.38, rnd() < lit ? 'win3' : 'wa1');
    }
    // chimney (with a cap)
    if (style !== 'step') {
      const cx = x0 + w * (rnd() < 0.5 ? 0.2 : 0.72), ctop = y0 - roofH * 0.75 - 0.6;
      H.rect(g, cx - 0.28, ctop, 0.56, roofH * 0.6 + 0.6, 'wm1'); H.rect(g, cx - 0.36, ctop - 0.1, 0.72, 0.22, 'st2');
      if (snow) H.rect(g, cx - 0.38, ctop - 0.24, 0.76, 0.16, 'sn3');
    }
    // windows, floor by floor
    const nw = w > 5.2 ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const wy = y0 + 0.45 + f * fh;
      for (let k = 0; k < nw; k++) {
        if (f === floors - 1 && k === (nw >> 1) && !tgt) continue;   // the door goes there
        const wx = x0 + w * (k + 0.5) / nw;
        const on = rnd() < lit;
        H.rect(g, wx - 0.42, wy - 0.06, 0.84, 1.22, th.trim === 'gd2' ? 'st5' : th.trim);
        H.rect(g, wx - 0.34, wy, 0.68, 1.06, on ? 'win2' : 'wa1');
        if (on) { H.rect(g, wx - 0.34, wy, 0.68, 0.32, 'win3'); H.rect(g, wx - 0.34, wy + 0.8, 0.68, 0.26, 'win1'); if (rnd() < 0.3) H.ell(g, wx + 0.08, wy + 0.72, 0.18, 0.3, 'win0'); }
        else { H.rect(g, wx - 0.3, wy + 0.06, 0.18, 0.4, 'wa3'); }
        H.rect(g, wx - 0.02, wy, 0.04, 1.06, 'ink2'); H.rect(g, wx - 0.34, wy + 0.5, 0.68, 0.04, 'ink2');
        if (rnd() < 0.3) { H.rect(g, wx - 0.46, wy + 1.06, 0.92, 0.18, 'wd2'); for (let q = 0; q < 4; q++) H.ell(g, wx - 0.33 + q * 0.22, wy + 1.0, 0.1, 0.1, ['pk1', 'red2', 'gd2', 'pk2'][q]); }
        if (!on && rnd() < 0.4) { H.rect(g, wx - 0.64, wy - 0.02, 0.24, 1.1, 'gr1'); H.rect(g, wx + 0.4, wy - 0.02, 0.24, 1.1, 'gr1'); }
      }
    }
    // the door and its lamp
    const dx = x0 + w / 2, dy = H0 - 1.45;
    if (!tgt) {
      H.rect(g, dx - 0.48, dy - 0.1, 0.96, 1.55, 'st2'); g.beginPath(); g.moveTo(dx - 0.4, H0); g.lineTo(dx - 0.4, dy + 0.3); g.quadraticCurveTo(dx, dy - 0.2, dx + 0.4, dy + 0.3); g.lineTo(dx + 0.4, H0); g.closePath(); H.fill(g, 'wd1');
      H.rect(g, dx - 0.02, dy + 0.3, 0.04, 1.1, 'wd0'); H.ell(g, dx + 0.26, dy + 0.8, 0.05, 0.05, 'gd2');
      H.ell(g, dx + 0.7, dy + 0.1, 0.16, 0.2, 'lamp');
    } else {
      // the delivery house: a green door with a wreath, a red post flag up, the porch lit
      H.rect(g, dx - 0.6, dy - 0.2, 1.2, 1.65, 'st3');
      H.rect(g, dx - 0.46, dy, 0.92, 1.45, 'gr2'); H.rect(g, dx - 0.46, dy, 0.92, 0.16, 'gr3');
      H.ell(g, dx, dy + 0.5, 0.3, 0.3, 'gr1'); H.ell(g, dx, dy + 0.5, 0.17, 0.17, 'gr2'); H.ell(g, dx, dy + 0.72, 0.1, 0.07, 'red');
      H.rect(g, dx + 0.75, dy + 0.4, 0.4, 0.3, 'red'); H.rect(g, dx + 0.75, dy + 0.4, 0.06, 1.05, 'st1'); H.rect(g, dx + 1.0, dy + 0.1, 0.06, 0.32, 'red2');
      H.ell(g, dx - 0.85, dy + 0.1, 0.18, 0.22, 'lamp');
    }
    // a shop sign on some
    if (!tgt && rnd() < 0.25) { const sx = x0 + (rnd() < 0.5 ? 0.1 : w - 0.9); H.rect(g, sx, H0 - 2.6, 0.8, 0.55, 'wd2'); H.rect(g, sx + 0.08, H0 - 2.52, 0.64, 0.39, th.trim === 'sn3' ? 'cream' : th.trim); H.ell(g, sx + 0.4, H0 - 2.32, 0.12, 0.12, 'tl2'); }
    if (snow) { H.rect(g, x0 - 0.2, H0 - 0.3, w + 0.4, 0.3, 'sn3'); }
  });
}

/* ---------------- the little things ---------------- */
function lamp() {
  return SP(1.2, 5.2, 0.6, 5.2, 24, g => {
    H.rect(g, 0.52, 1.0, 0.16, 4.2, 'ink2'); H.rect(g, 0.55, 1.0, 0.05, 4.2, 'st3');
    H.rect(g, 0.32, 4.9, 0.56, 0.3, 'ink2'); H.rect(g, 0.42, 3.6, 0.36, 0.16, 'ink2');
    H.poly(g, [0.18, 0.5, 1.02, 0.5, 0.86, 1.25, 0.34, 1.25], 'ink');
    H.poly(g, [0.26, 0.58, 0.94, 0.58, 0.8, 1.18, 0.4, 1.18], 'lamp'); H.rect(g, 0.48, 0.66, 0.22, 0.44, 'win4');
    H.poly(g, [0.1, 0.52, 0.6, 0.12, 1.1, 0.52], 'ink2'); H.ell(g, 0.6, 0.1, 0.08, 0.08, 'gd2');
  });
}
function torch() {
  return SP(1.0, 4.6, 0.5, 4.6, 24, g => {
    H.rect(g, 0.42, 1.0, 0.16, 3.6, 'wd1'); H.rect(g, 0.25, 0.9, 0.5, 0.25, 'ink2');
    H.ell(g, 0.5, 0.6, 0.32, 0.45, 'lamp2'); H.ell(g, 0.5, 0.65, 0.2, 0.3, 'lamp'); H.ell(g, 0.5, 0.72, 0.1, 0.16, 'win4');
  });
}
function pine(v, snow) {
  const h = [6, 8, 10][v], w = h * 0.55;
  return SP(w, h + 0.6, w / 2, h + 0.6, 18, g => {
    H.rect(g, w / 2 - 0.2, h - 0.6, 0.4, 1.2, 'wd1');
    for (let k = 0; k < 4; k++) {
      const t = k / 4, yy = h * (0.1 + t * 0.7), ww = w * (0.3 + t * 0.55);
      H.poly(g, [w / 2, yy - h * 0.25, w / 2 - ww / 2, yy + h * 0.14, w / 2 + ww / 2, yy + h * 0.14], 'gr1');
      H.poly(g, [w / 2, yy - h * 0.25, w / 2 + ww / 2, yy + h * 0.14, w / 2 + ww * 0.1, yy + h * 0.14], 'gr0');
      if (snow) H.poly(g, [w / 2, yy - h * 0.25, w / 2 - ww / 2.2, yy + h * 0.1, w / 2 - ww * 0.1, yy + h * 0.05, w / 2 + ww / 3, yy + h * 0.09], 'sn3');
    }
  });
}
function ring(gold) {
  // a hoop of magic light: drawn as an outlined torus face-on
  const c1 = gold ? 'gd1' : 'mg0', c2 = gold ? 'gd2' : 'mg1', c3 = gold ? 'gd3' : 'mg2';
  return SP(2.4, 2.4, 1.2, 1.2, 40, g => {
    g.lineWidth = 0.3; g.strokeStyle = BP[c1]; g.beginPath(); g.arc(1.2, 1.2, 1.0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 0.17; g.strokeStyle = BP[c2]; g.beginPath(); g.arc(1.2, 1.2, 1.0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 0.07; g.strokeStyle = BP[c3]; g.beginPath(); g.arc(1.2, 1.2, 1.0, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; H.star(g, 1.2 + Math.cos(a) * 1.0, 1.2 + Math.sin(a) * 1.0, 0.16, c3, 4, 0.35); }
    if (gold) H.star(g, 1.2, 0.14, 0.3, 'gd3', 5);
  }, { ow: 1 });
}
function bridge(w, th) {
  // a stone arch spanning the canal: deck at 2.6–3.6 up, the arch opening 0–2.5, parapets
  const W = w * 2, Hh = 4.2;
  return SP(W, Hh, w, Hh, 18, g => {
    g.beginPath(); g.moveTo(0, 0.6); g.lineTo(W, 0.6); g.lineTo(W, Hh); g.lineTo(W - 1.4, Hh);
    g.quadraticCurveTo(W - 1.6, Hh - 3.6, w, Hh - 3.7); g.quadraticCurveTo(1.6, Hh - 3.6, 1.4, Hh); g.lineTo(0, Hh); g.closePath(); H.fill(g, 'st3');
    g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 0; x < W; x += 0.7) g.fillRect(x, 0.6, 0.06, Hh);
    for (let y = 0.9; y < Hh; y += 0.5) g.fillRect(0, y, W, 0.05);
    g.lineWidth = 0.2; g.strokeStyle = BP.st5; g.beginPath(); g.moveTo(1.4, Hh); g.quadraticCurveTo(1.6, Hh - 3.6, w, Hh - 3.7); g.quadraticCurveTo(W - 1.6, Hh - 3.6, W - 1.4, Hh); g.stroke();
    H.rect(g, 0, 0, W, 0.62, 'st4'); for (let x = 0.2; x < W; x += 0.55) H.rect(g, x, 0.12, 0.3, 0.4, 'st2');
    H.rect(g, 0, 0.55, W, 0.12, 'st5');
    H.ell(g, w, Hh - 3.3, 0.3, 0.35, 'st5'); H.ell(g, w, Hh - 3.3, 0.18, 0.22, 'st3');
    for (const x of [0.6, W - 0.6]) { H.rect(g, x - 0.06, -1.2, 0.12, 1.2, 'ink2'); H.ell(g, x, -1.3, 0.2, 0.24, 'lamp'); }
  });
}
function washing(w) {
  const W = w * 2;
  return SP(W, 1.8, w, 0.2, 18, g => {
    g.lineWidth = 0.05; g.strokeStyle = BP.st4; g.beginPath(); g.moveTo(0, 0.2); g.quadraticCurveTo(w, 0.5, W, 0.2); g.stroke();
    const cols = ['cream', 'pk2', 'scf2', 'white', 'gd2', 'hat3', 'red2', 'cream2'];
    for (let x = 0.8, k = 0; x < W - 0.8; x += 0.9 + (k % 3) * 0.2, k++) {
      const yy = 0.2 + Math.sin(x / W * Math.PI) * 0.3, c = cols[k % cols.length], kind = k % 3;
      if (kind === 0) { H.poly(g, [x - 0.3, yy, x + 0.3, yy, x + 0.36, yy + 0.9, x - 0.36, yy + 0.9], c); H.rect(g, x - 0.36, yy + 0.25, 0.72, 0.08, 'ink3'); }
      else if (kind === 1) { H.poly(g, [x - 0.4, yy, x + 0.4, yy, x + 0.3, yy + 0.55, x + 0.12, yy + 0.55, x + 0.12, yy + 1.1, x - 0.12, yy + 1.1, x - 0.12, yy + 0.55, x - 0.3, yy + 0.55], c); }
      else { H.poly(g, [x - 0.28, yy, x + 0.28, yy, x + 0.18, yy + 0.7, x - 0.18, yy + 0.7], c); H.rect(g, x - 0.28, yy, 0.56, 0.12, 'white'); }
      H.rect(g, x - 0.05, yy - 0.08, 0.1, 0.16, 'wd3');
    }
  });
}
function lanterns(w, gap) {
  const W = w * 2;
  return SP(W, 1.6, w, 0.2, 18, g => {
    g.lineWidth = 0.05; g.strokeStyle = BP.ink3; g.beginPath(); g.moveTo(0, 0.2); g.quadraticCurveTo(w, 0.6, W, 0.2); g.stroke();
    const cols = [['tl3', 'red2'], ['gd1', 'gd2'], ['pk1', 'pk2'], ['scf1', 'scf2']];
    for (let x = 0.6, k = 0; x < W - 0.4; x += 0.75, k++) {
      if (Math.abs(x - (w + gap)) < 1.2) continue;   // the gap to slip through
      const yy = 0.25 + Math.sin(x / W * Math.PI) * 0.35, c = cols[k % 4];
      H.line(g, [x, yy - 0.05, x, yy + 0.2], 'ink3', 0.04);
      H.ell(g, x, yy + 0.5, 0.26, 0.32, c[0]); H.ell(g, x - 0.06, yy + 0.45, 0.14, 0.2, c[1]);
      H.rect(g, x - 0.12, yy + 0.16, 0.24, 0.08, 'ink2'); H.rect(g, x - 0.12, yy + 0.78, 0.24, 0.08, 'ink2');
    }
  });
}
function stall() {
  return SP(3.6, 3.4, 1.8, 3.4, 20, g => {
    H.rect(g, 0.3, 1.4, 3.0, 2.0, 'wd2'); H.rect(g, 0.3, 1.4, 3.0, 0.3, 'wd3');
    for (let k = 0; k < 6; k++) H.poly(g, [k * 0.6, 0.4, k * 0.6 + 0.6, 0.4, k * 0.6 + 0.6, 1.3, k * 0.6 + 0.3, 1.55, k * 0.6, 1.3], k & 1 ? 'cream' : 'tl2');
    H.poly(g, [0, 0.4, 1.8, -0.1, 3.6, 0.4], 'tl3');
    for (let k = 0; k < 5; k++) H.ell(g, 0.6 + k * 0.6, 1.9, 0.22, 0.2, ['gd2', 'red2', 'gr3', 'pk2', 'gd1'][k]);
    H.ell(g, 1.8, 0.9, 0.24, 0.3, 'lamp');
  });
}
function boat(v) {
  return SP(5.2, 5.6, 2.6, 5.6, 16, g => {
    H.poly(g, [0.1, 4.2, 5.1, 4.2, 4.5, 5.4, 0.7, 5.4], v ? 'tl2' : 'scf0');
    H.rect(g, 0.3, 4.2, 4.6, 0.2, 'cream');
    H.rect(g, 2.5, 0.2, 0.12, 4.0, 'wd1');
    if (v) H.poly(g, [2.62, 0.4, 2.62, 3.8, 4.6, 3.8], 'cream2'); else { H.rect(g, 1.2, 3.0, 2.6, 1.2, 'wd2'); H.rect(g, 1.5, 3.3, 0.6, 0.5, 'win2'); H.rect(g, 2.7, 3.3, 0.6, 0.5, 'win2'); }
    H.ell(g, 2.56, 0.3, 0.16, 0.2, 'lamp');
  });
}
function lighthouse() {
  return SP(4.6, 22, 2.3, 22, 10, g => {
    H.poly(g, [1.1, 4, 3.5, 4, 4.0, 21, 0.6, 21], 'cream');
    for (let k = 0; k < 4; k++) H.poly(g, [1.1 + k * 0.12, 6 + k * 4, 3.5 - k * 0.12, 6 + k * 4, 3.6 - k * 0.1, 8 + k * 4, 1.0 + k * 0.1, 8 + k * 4], 'tl2');
    H.poly(g, [2.6, 4, 3.5, 4, 4.0, 21, 3.0, 21], 'rgba(10,6,30,0.3)');
    H.rect(g, 0.3, 21, 4.0, 1.0, 'st2');
    H.rect(g, 0.8, 3.4, 3.0, 0.6, 'ink2'); H.rect(g, 1.2, 1.4, 2.2, 2.0, 'win3'); H.rect(g, 1.5, 1.4, 0.2, 2.0, 'ink2'); H.rect(g, 2.9, 1.4, 0.2, 2.0, 'ink2');
    H.poly(g, [0.9, 1.4, 2.3, 0, 3.7, 1.4], 'tl1');
  });
}
function tower() {
  return SP(5, 20, 2.5, 20, 10, g => {
    H.rect(g, 0.6, 5, 3.8, 15, 'st3'); H.rect(g, 3.4, 5, 1.0, 15, 'st2');
    H.rect(g, 0.3, 4.4, 4.4, 0.8, 'st4');
    g.beginPath(); g.moveTo(0.4, 4.6); g.lineTo(2.5, 0); g.lineTo(4.6, 4.6); g.closePath(); H.fill(g, 'tl1');
    H.ell(g, 2.5, 8, 1.3, 1.3, 'cream'); H.ell(g, 2.5, 8, 1.1, 1.1, 'moon');
    g.lineWidth = 0.14; g.strokeStyle = BP.ink; g.beginPath(); g.moveTo(2.5, 8); g.lineTo(2.5, 7.1); g.moveTo(2.5, 8); g.lineTo(3.1, 8.3); g.stroke();
    for (let k = 0; k < 3; k++) { H.rect(g, 1.6, 11 + k * 3, 0.6, 1.2, 'win2'); H.rect(g, 2.8, 11 + k * 3, 0.6, 1.2, k === 1 ? 'wa1' : 'win2'); }
    H.rect(g, 1.6, 5.6, 1.8, 1.0, 'ink2');
  });
}
function belframe() {
  return SP(2.6, 0.6, 1.3, 0.3, 24, g => { H.rect(g, 0, 0.1, 2.6, 0.3, 'wd1'); H.rect(g, 0, 0.1, 2.6, 0.1, 'wd3'); });
}
function bell() {
  return SP(1.8, 2.0, 0.9, 0.1, 28, g => {
    H.rect(g, 0.82, 0, 0.16, 0.4, 'ink2');
    g.beginPath(); g.moveTo(0.5, 0.4); g.quadraticCurveTo(0.9, 0.2, 1.3, 0.4); g.lineTo(1.55, 1.5); g.quadraticCurveTo(1.7, 1.7, 1.75, 1.75); g.lineTo(0.05, 1.75); g.quadraticCurveTo(0.1, 1.7, 0.25, 1.5); g.closePath(); H.fill(g, 'gd1');
    g.beginPath(); g.moveTo(0.55, 0.45); g.lineTo(0.35, 1.5); g.lineTo(0.55, 1.6); g.lineTo(0.7, 0.45); g.closePath(); H.fill(g, 'gd3');
    H.rect(g, 0.05, 1.5, 1.7, 0.12, 'gd2'); H.ell(g, 0.9, 1.88, 0.16, 0.14, 'wd1');
  });
}
function archgate(w) {
  const W = w * 2;
  return SP(W, 7, w, 7, 12, g => {
    g.beginPath(); g.moveTo(0, 0.8); g.lineTo(W, 0.8); g.lineTo(W, 7); g.lineTo(W - 2.2, 7); g.lineTo(W - 2.2, 3.6); g.quadraticCurveTo(w, 1.0, 2.2, 3.6); g.lineTo(2.2, 7); g.lineTo(0, 7); g.closePath(); H.fill(g, 'st3');
    g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 1.2; y < 7; y += 0.6) g.fillRect(0, y, W, 0.05);
    for (let x = 0; x < W; x += 0.9) H.rect(g, x, 0.0, 0.55, 0.85, 'st4');
    H.rect(g, 0, 0.7, W, 0.18, 'st5');
    for (const x of [1.1, W - 1.1]) { H.rect(g, x - 0.55, 1.4, 1.1, 1.4, 'tl2'); H.poly(g, [x - 0.55, 2.8, x + 0.55, 2.8, x, 3.3], 'tl2'); H.star(g, x, 2.0, 0.3, 'gd2'); }
    H.rect(g, w - 0.9, 1.0, 1.8, 0.6, 'gd1'); H.rect(g, w - 0.8, 1.08, 1.6, 0.44, 'gd2');
  });
}
function keep() {
  // the princess's tower: tall, round, a lit balcony with flowers, a pennant on its cone
  return SP(7, 26, 3.5, 26, 9, g => {
    H.rect(g, 1.0, 6, 5.0, 20, 'st4'); H.rect(g, 4.6, 6, 1.4, 20, 'st3'); H.rect(g, 1.0, 6, 0.5, 20, 'st5');
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 7; y < 26; y += 0.8) g.fillRect(1.0, y, 5.0, 0.06);
    H.poly(g, [0.4, 6.4, 3.5, -1.5, 6.6, 6.4], 'hat1'); H.poly(g, [3.5, -1.5, 6.6, 6.4, 4.4, 6.4], 'hat0');
    H.rect(g, 3.45, -3.6, 0.1, 2.2, 'ink2'); H.poly(g, [3.55, -3.6, 5.4, -3.0, 3.55, -2.4], 'red2');
    H.rect(g, 0.6, 5.8, 5.8, 0.7, 'st5');
    // the balcony, 7.4 up from the ground → 26-7.4 from the top
    const by = 26 - 7.4;
    H.rect(g, 2.4, by - 2.3, 2.2, 2.3, 'ink'); H.rect(g, 2.6, by - 2.1, 1.8, 2.1, 'win3'); g.beginPath(); g.moveTo(2.4, by - 2.3); g.quadraticCurveTo(3.5, by - 3.4, 4.6, by - 2.3); H.fill(g, 'ink'); H.ell(g, 3.5, by - 2.3, 0.8, 0.6, 'win4');
    H.rect(g, 1.6, by, 3.8, 0.35, 'st5'); for (let k = 0; k < 7; k++) H.rect(g, 1.75 + k * 0.55, by - 0.9, 0.16, 0.9, 'st5'); H.rect(g, 1.6, by - 1.0, 3.8, 0.16, 'st5');
    for (let k = 0; k < 6; k++) H.ell(g, 1.9 + k * 0.65, by - 1.05, 0.24, 0.2, ['pk1', 'red2', 'pk2', 'gd2', 'pk1', 'red2'][k]);
    for (let k = 0; k < 3; k++) { H.rect(g, 3.1, 11 + k * 4.2 - (k ? 0 : 0) + (by > 15 ? 6 : 0), 0.8, 1.4, 'win2'); }
  });
}
function banner(txt) {
  // the district's name strung across the start
  return SP(14, 3.4, 7, 3.4, 16, g => {
    H.rect(g, 0.1, 0, 0.18, 3.4, 'wd1'); H.rect(g, 13.72, 0, 0.18, 3.4, 'wd1');
    g.beginPath(); g.moveTo(0.3, 0.4); g.quadraticCurveTo(7, 0.9, 13.7, 0.4); g.lineTo(13.7, 1.8); g.quadraticCurveTo(7, 2.3, 0.3, 1.8); g.closePath(); H.fill(g, 'tl2');
    g.lineWidth = 0.08; g.strokeStyle = BP.gd2; g.stroke();
    for (let k = 0; k < 18; k++) { const x = 0.7 + k * 0.72; H.poly(g, [x - 0.24, 1.95 + Math.sin(k / 17 * Math.PI) * 0.45, x + 0.24, 1.95 + Math.sin(k / 17 * Math.PI) * 0.45, x, 2.5 + Math.sin(k / 17 * Math.PI) * 0.45], ['gd2', 'scf2', 'pk2', 'cream'][k % 4]); }
  });
}
// a few capitals, 5×7 dots, for the gates' signboards
const FONT5 = { C: '01110100011000010000100000100001110', H: '10001100011000111111100011000110001', E: '11111100001000011110100001000011111', K: '10001100101010011000101001001010001',
  P: '11110100011000111110100001000010000', O: '01110100011000110001100011000101110', I: '01110001000010000100001000010001110', N: '10001110011010110011100011000110001',
  T: '11111001000010000100001000010000100', G: '01110100011000010111100011000101111', A: '01110100011000111111100011000110001', L: '10000100001000010000100001000011111' };
function letters(g, txt, cx, y, d, c) {
  const w = txt.length * 6 * d - d; let x = cx - w / 2;
  for (const ch of txt) { const f = FONT5[ch]; if (f) for (let k = 0; k < 35; k++) if (f[k] === '1') H.rect(g, x + (k % 5) * d, y + ((k / 5) | 0) * d, d, d, c); x += 6 * d; }
}
function gate(txt) {
  // a great hoop of stars over the way on two lamp posts, its signboard lettered: CHECK POINT on the way, GOAL at the end
  return SP(16, 13, 8, 13, 20, g => {
    for (const x of [1.2, 14.8]) { H.rect(g, x - 0.5, 3, 1.0, 10, 'st3'); H.rect(g, x - 0.5, 3, 0.3, 10, 'st5'); H.rect(g, x - 0.8, 12.4, 1.6, 0.6, 'st2'); H.ell(g, x, 2.6, 0.7, 0.8, 'lamp'); }
    g.lineWidth = 0.7; g.strokeStyle = BP.gd1; g.beginPath(); g.arc(8, 8.5, 6.8, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.lineWidth = 0.35; g.strokeStyle = BP.gd2; g.beginPath(); g.arc(8, 8.5, 6.8, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.08 + k * 0.084); H.star(g, 8 + Math.cos(a) * 6.8, 8.5 + Math.sin(a) * 6.8, 0.45, 'gd3', 5); }
    // the signboard hanging from the hoop on two chains
    for (const x of [4.2, 11.8]) H.rect(g, x - 0.05, 2.0, 0.1, 1.2, 'st5');
    H.rect(g, 3.0, 3.0, 10, 1.7, 'gd1'); H.rect(g, 3.15, 3.15, 9.7, 1.4, txt === 'GOAL' ? 'hat1' : 'tl1'); H.rect(g, 3.15, 3.15, 9.7, 0.15, txt === 'GOAL' ? 'hat2' : 'tl2');
    letters(g, txt, 8, 3.5, 0.1, 'gd3');
    if (txt === 'GOAL') for (const x of [4.2, 11.8]) H.star(g, x, 3.85, 0.42, 'gd2', 5);
  });
}
function mstar() {
  // a magic star: a fat five-pointed star of light with a face of sparkle (MAGIC back), turning slowly in the air
  return SP(1.4, 1.4, 0.7, 0.7, 40, g => {
    H.star(g, 0.7, 0.74, 0.66, 'mg1', 5, 0.5); H.star(g, 0.7, 0.72, 0.54, 'mg2', 5, 0.5); H.star(g, 0.66, 0.66, 0.3, 'pk2', 5, 0.5);
    H.ell(g, 0.58, 0.56, 0.08, 0.1, 'white');
  });
}
function balloon(v) {
  const c = [['pk1', 'pk2'], ['scf1', 'scf2'], ['gd1', 'gd2']][v];
  return SP(1.4, 2.6, 0.7, 1.4, 28, g => {
    H.ell(g, 0.7, 0.7, 0.65, 0.7, c[0]); H.ell(g, 0.52, 0.5, 0.25, 0.3, c[1]); H.poly(g, [0.6, 1.36, 0.8, 1.36, 0.7, 1.5], c[0]);
    H.curve(g, [0.7, 1.5, 0.6, 1.9, 0.78, 2.2, 0.66, 2.55], 'st5', 0.04);
  });
}
function crow(f) {
  return SP(1.6, 1.0, 0.8, 0.5, 28, g => {
    const up = f ? -0.35 : 0.3;
    H.poly(g, [0.8, 0.5, 0.05, 0.5 + up, 0.5, 0.62], 'ink2'); H.poly(g, [0.8, 0.5, 1.55, 0.5 + up, 1.1, 0.62], 'ink2');
    H.ell(g, 0.8, 0.55, 0.3, 0.2, 'ink2'); H.ell(g, 0.8, 0.38, 0.17, 0.16, 'ink2'); H.ell(g, 0.74, 0.35, 0.05, 0.05, 'gd2'); H.ell(g, 0.86, 0.35, 0.05, 0.05, 'gd2');
    H.poly(g, [0.74, 0.44, 0.86, 0.44, 0.8, 0.54], 'gd1');
  });
}
function sigil() {
  // the floating envelope over a house waiting for its parcel
  return SP(1.8, 1.4, 0.9, 0.7, 36, g => {
    H.rect(g, 0.15, 0.2, 1.5, 1.0, 'cream'); H.poly(g, [0.15, 0.2, 0.9, 0.78, 1.65, 0.2], 'cream2');
    H.poly(g, [0.15, 1.2, 0.7, 0.66, 0.15, 0.3], 'white'); H.ell(g, 0.9, 0.74, 0.18, 0.18, 'red'); H.star(g, 0.9, 0.74, 0.12, 'red2', 5);
  });
}
function parcel() {
  return SP(1.0, 0.9, 0.5, 0.45, 32, g => {
    H.rect(g, 0.05, 0.1, 0.9, 0.75, 'cream'); H.rect(g, 0.05, 0.1, 0.9, 0.22, 'white'); H.rect(g, 0.43, 0.1, 0.14, 0.75, 'red'); H.rect(g, 0.05, 0.42, 0.9, 0.12, 'red');
    H.ell(g, 0.38, 0.08, 0.14, 0.1, 'red2'); H.ell(g, 0.62, 0.08, 0.14, 0.1, 'red2');
  });
}
function firework() {
  return SP(0.6, 1.2, 0.3, 0.6, 30, g => { H.rect(g, 0.15, 0.2, 0.3, 0.8, 'tl2'); H.poly(g, [0.15, 0.2, 0.3, 0, 0.45, 0.2], 'gd2'); H.rect(g, 0.27, 1.0, 0.06, 0.2, 'wd3'); });
}
function resident(v) {
  // someone at the door with their arms up (pops out after a delivery)
  const coat = ['tl2', 'scf0', 'hat2', 'gd1'][v % 4], hair = ['hair0', 'wd1', 'st5', 'hair2'][v % 4];
  return SP(1.4, 2.0, 0.7, 2.0, 30, g => {
    H.poly(g, [0.3, 0.95, 1.1, 0.95, 1.2, 2.0, 0.2, 2.0], coat);
    H.line(g, [0.35, 1.05, 0.05, 0.45], coat, 0.2); H.line(g, [1.05, 1.05, 1.35, 0.45], coat, 0.2);
    H.ell(g, 0.05, 0.4, 0.1, 0.1, 'skin1'); H.ell(g, 1.35, 0.4, 0.1, 0.1, 'skin1');
    H.ell(g, 0.7, 0.65, 0.3, 0.32, 'skin1'); H.ell(g, 0.7, 0.45, 0.32, 0.18, hair);
    H.ell(g, 0.6, 0.66, 0.04, 0.05, 'ink'); H.ell(g, 0.8, 0.66, 0.04, 0.05, 'ink'); H.ell(g, 0.7, 0.8, 0.08, 0.05, 'red');
  });
}


/* ---------------- the small things by the way (decor, never in the flying room: claude/bitbox-broom-spec.md §5) ---------------- */
function barrel() {
  return SP(1.0, 1.2, 0.5, 1.2, 28, g => {
    g.beginPath(); g.moveTo(0.12, 0.08); g.quadraticCurveTo(0.0, 0.6, 0.12, 1.15); g.lineTo(0.88, 1.15); g.quadraticCurveTo(1.0, 0.6, 0.88, 0.08); g.closePath(); H.fill(g, 'wd2');
    H.rect(g, 0.12, 0.08, 0.2, 1.07, 'wd3'); H.rect(g, 0.68, 0.08, 0.2, 1.07, 'wd1');
    for (const y of [0.22, 0.95]) H.rect(g, 0.04, y, 0.92, 0.09, 'st1');
    H.ell(g, 0.5, 0.1, 0.38, 0.08, 'wd3'); H.ell(g, 0.5, 0.1, 0.3, 0.05, 'wd1');
  });
}
function crates() {
  return SP(1.9, 1.8, 0.95, 1.8, 26, g => {
    const box = (x, y, w, h) => { H.rect(g, x, y, w, h, 'wd3'); H.rect(g, x, y, w, 0.12, 'wd4'); H.rect(g, x + w - 0.12, y, 0.12, h, 'wd1'); g.strokeStyle = BP.wd1; g.lineWidth = 0.07; g.beginPath(); g.moveTo(x + 0.08, y + 0.1); g.lineTo(x + w - 0.1, y + h - 0.08); g.stroke(); H.rect(g, x + 0.08, y + h * 0.45, w - 0.16, 0.08, 'wd1'); };
    box(0.05, 0.85, 0.95, 0.92); box(0.95, 0.95, 0.85, 0.82); box(0.4, 0.1, 0.8, 0.76);
    H.rect(g, 0.55, 0.35, 0.5, 0.25, 'cream2'); H.rect(g, 0.62, 0.42, 0.36, 0.05, 'tl2');
  });
}
function planter(v) {
  // a stone tub with a clipped bay tree (v 1) or flowers (v 0)
  return SP(1.6, v ? 3.0 : 1.3, 0.8, v ? 3.0 : 1.3, 24, g => {
    const H0 = v ? 3.0 : 1.3;
    H.poly(g, [0.15, H0 - 0.75, 1.45, H0 - 0.75, 1.3, H0, 0.3, H0], 'st4'); H.rect(g, 0.1, H0 - 0.85, 1.4, 0.15, 'st5'); H.poly(g, [1.1, H0 - 0.75, 1.45, H0 - 0.75, 1.3, H0, 1.0, H0], 'st3');
    if (v) { H.rect(g, 0.74, 0.9, 0.12, 1.4, 'wd1'); H.ell(g, 0.8, 0.75, 0.62, 0.68, 'gr1'); H.ell(g, 0.68, 0.6, 0.42, 0.42, 'gr2'); H.ell(g, 0.6, 0.48, 0.18, 0.16, 'gr3'); }
    else { for (let k = 0; k < 6; k++) { H.ell(g, 0.3 + k * 0.2, H0 - 0.92 + (k & 1) * 0.08, 0.16, 0.14, 'gr2'); } for (let k = 0; k < 5; k++) H.ell(g, 0.35 + k * 0.22, H0 - 1.0 - (k & 1) * 0.1, 0.09, 0.09, ['pk1', 'gd2', 'red2', 'pk2', 'cream'][k]); }
  });
}
function bench() {
  return SP(2.4, 1.2, 1.2, 1.2, 24, g => {
    for (const x of [0.25, 2.0]) { H.rect(g, x, 0.55, 0.14, 0.65, 'ink2'); H.rect(g, x - 0.04, 1.1, 0.22, 0.1, 'ink2'); }
    H.rect(g, 0.1, 0.62, 2.2, 0.14, 'wd3'); H.rect(g, 0.1, 0.62, 2.2, 0.05, 'wd4');
    H.rect(g, 0.1, 0.1, 2.2, 0.12, 'wd3'); H.rect(g, 0.1, 0.3, 2.2, 0.12, 'wd2'); H.rect(g, 0.2, 0.1, 0.1, 0.55, 'ink2'); H.rect(g, 2.1, 0.1, 0.1, 0.55, 'ink2');
  });
}
function fountain() {
  return SP(3.6, 3.4, 1.8, 3.4, 20, g => {
    H.ell(g, 1.8, 2.9, 1.75, 0.45, 'st3'); H.rect(g, 0.05, 2.9, 3.5, 0.45, 'st3'); H.ell(g, 1.8, 2.9, 1.75, 0.42, 'st5'); H.ell(g, 1.8, 2.92, 1.55, 0.32, 'wa2'); H.ell(g, 1.6, 2.88, 0.7, 0.12, 'wa4');
    H.rect(g, 1.62, 1.4, 0.36, 1.5, 'st4'); H.rect(g, 1.62, 1.4, 0.1, 1.5, 'st5'); H.ell(g, 1.8, 1.4, 0.85, 0.22, 'st4'); H.ell(g, 1.8, 1.38, 0.72, 0.14, 'wa3');
    g.lineWidth = 0.08; g.strokeStyle = BP.mg3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(1.8, 0.8); g.quadraticCurveTo(1.8 + sd * 0.9, 0.2, 1.8 + sd * 1.3, 2.8); g.stroke(); }
    H.rect(g, 1.76, 0.25, 0.08, 1.15, 'mg2'); H.ell(g, 1.8, 0.25, 0.14, 0.12, 'white');
  });
}
function buoy() {
  return SP(0.9, 1.8, 0.45, 1.8, 28, g => {
    H.poly(g, [0.2, 1.3, 0.7, 1.3, 0.85, 1.65, 0.05, 1.65], 'red'); H.rect(g, 0.05, 1.45, 0.8, 0.1, 'white');
    H.poly(g, [0.32, 0.4, 0.58, 0.4, 0.66, 1.3, 0.24, 1.3], 'red2'); H.rect(g, 0.28, 0.75, 0.34, 0.14, 'white');
    H.rect(g, 0.38, 0.12, 0.14, 0.3, 'ink2'); H.ell(g, 0.45, 0.12, 0.12, 0.12, 'gd2');
    H.ell(g, 0.45, 1.68, 0.5, 0.1, 'wa3');
  });
}
function snowman() {
  return SP(1.5, 2.4, 0.75, 2.4, 26, g => {
    H.ell(g, 0.75, 1.85, 0.6, 0.52, 'sn3'); H.ell(g, 0.95, 1.95, 0.32, 0.38, 'sn2');
    H.ell(g, 0.75, 1.05, 0.44, 0.4, 'sn3'); H.ell(g, 0.92, 1.12, 0.22, 0.26, 'sn2');
    H.ell(g, 0.75, 0.52, 0.32, 0.3, 'sn3');
    H.rect(g, 0.45, 0.72, 0.62, 0.14, 'red'); H.rect(g, 0.88, 0.72, 0.16, 0.45, 'red2');
    H.rect(g, 0.5, 0.18, 0.5, 0.1, 'ink2'); H.rect(g, 0.58, -0.02, 0.34, 0.22, 'ink2'); H.rect(g, 0.58, 0.14, 0.34, 0.05, 'tl2');
    H.ell(g, 0.66, 0.48, 0.04, 0.05, 'ink'); H.ell(g, 0.84, 0.48, 0.04, 0.05, 'ink'); H.poly(g, [0.75, 0.55, 1.05, 0.6, 0.75, 0.62], 'lamp2');
    for (const y of [0.95, 1.15]) H.ell(g, 0.75, y, 0.04, 0.04, 'ink');
    H.line(g, [0.35, 1.0, 0.0, 0.7], 'wd1', 0.06); H.line(g, [1.15, 1.0, 1.45, 0.75], 'wd1', 0.06);
  });
}
function post() {
  // a snow pole marking the lane: red and white, a cap of snow
  return SP(0.5, 2.2, 0.25, 2.2, 28, g => { for (let k = 0; k < 5; k++) H.rect(g, 0.17, 0.25 + k * 0.38, 0.16, 0.38, k & 1 ? 'white' : 'red'); H.ell(g, 0.25, 0.22, 0.2, 0.1, 'sn3'); H.ell(g, 0.25, 2.12, 0.24, 0.08, 'sn3'); });
}
function woodpile() {
  return SP(2.0, 1.3, 1.0, 1.3, 26, g => {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { const x = 0.3 + r * 0.22 + k * 0.45, y = 1.05 - r * 0.36; H.ell(g, x, y, 0.22, 0.2, 'wd2'); H.ell(g, x, y, 0.13, 0.12, 'wd4'); H.ell(g, x, y, 0.05, 0.05, 'wd3'); }
    H.ell(g, 0.95, 0.25, 0.75, 0.16, 'sn3'); H.ell(g, 0.8, 0.22, 0.4, 0.08, 'white');
  });
}
function flagpole(v) {
  // a tall pole on the causeway's parapet with a long hanging banner (a crescent and a star)
  const c = v ? ['hat1', 'hat2', 'gd2'] : ['tl1', 'tl2', 'gd2'];
  return SP(1.6, 8.0, 0.4, 8.0, 14, g => {
    H.rect(g, 0.32, 0.4, 0.14, 7.6, 'ink2'); H.rect(g, 0.34, 0.4, 0.04, 7.6, 'st3'); H.ell(g, 0.39, 0.32, 0.14, 0.14, 'gd2');
    H.rect(g, 0.45, 0.7, 1.0, 0.1, 'ink2');
    g.beginPath(); g.moveTo(0.5, 0.8); g.lineTo(1.4, 0.8); g.lineTo(1.4, 3.5); g.lineTo(0.95, 3.1); g.lineTo(0.5, 3.5); g.closePath(); H.fill(g, c[1]);
    H.poly(g, [1.15, 0.8, 1.4, 0.8, 1.4, 3.5, 1.15, 3.3], c[0]); H.rect(g, 0.5, 0.8, 0.9, 0.1, c[2]);
    H.ell(g, 0.92, 1.8, 0.3, 0.3, c[2]); H.ell(g, 1.02, 1.72, 0.25, 0.25, c[1]); H.star(g, 0.98, 2.45, 0.14, c[2], 5);
    H.rect(g, 0.25, 7.8, 0.3, 0.2, 'st2');
  });
}
function statue() {
  // a stone knight with a sword before him on a plinth, moonlit on the left
  return SP(1.8, 4.6, 0.9, 4.6, 18, g => {
    H.rect(g, 0.2, 3.3, 1.4, 1.3, 'st3'); H.rect(g, 0.1, 3.2, 1.6, 0.2, 'st4'); H.rect(g, 0.1, 4.45, 1.6, 0.15, 'st4'); H.rect(g, 1.2, 3.3, 0.4, 1.3, 'st2');
    H.poly(g, [0.5, 1.4, 1.3, 1.4, 1.4, 3.2, 0.4, 3.2], 'st4'); H.poly(g, [1.0, 1.4, 1.3, 1.4, 1.4, 3.2, 1.05, 3.2], 'st3');
    H.ell(g, 0.9, 1.05, 0.3, 0.34, 'st4'); H.rect(g, 0.62, 0.95, 0.56, 0.1, 'st2'); H.poly(g, [0.75, 0.72, 0.9, 0.35, 1.05, 0.72], 'st5');
    H.ell(g, 0.5, 1.55, 0.2, 0.18, 'st5'); H.ell(g, 1.3, 1.55, 0.2, 0.18, 'st3');
    H.rect(g, 0.86, 1.7, 0.08, 1.5, 'st6'); H.rect(g, 0.7, 1.85, 0.4, 0.08, 'st5');
    H.rect(g, 0.5, 1.4, 0.08, 1.8, 'st5');
  });
}
function floatlamp(v) {
  const c = [['tl3', 'red2'], ['gd1', 'gd2'], ['pk1', 'pk2']][v];
  return SP(0.9, 0.8, 0.45, 0.8, 30, g => { H.ell(g, 0.45, 0.7, 0.42, 0.1, 'wa3'); H.poly(g, [0.15, 0.65, 0.75, 0.65, 0.7, 0.2, 0.2, 0.2], c[0]); H.poly(g, [0.2, 0.62, 0.45, 0.62, 0.42, 0.22, 0.24, 0.22], c[1]); H.rect(g, 0.15, 0.15, 0.6, 0.08, 'ink2'); });
}

/* ---------------- per district ---------------- */
const CACHE = {};
function forStage(st, si) {
  const key = st.key;
  if (CACHE[key]) return CACHE[key];
  const rnd = rndOf(300 + si * 131), snow = !!st.snow;
  const S = { house: [], lamp: lamp(), torch: torch(), pine: [0, 1, 2].map(v => pine(v, snow || st.key === 'train')), ring: ring(0), gring: ring(1),
    stall: stall(), boat: [boat(0), boat(1)], lighthouse: lighthouse(), tower: tower(), belframe: belframe(), bell: bell(), keep: keep(),
    banner: banner(st.name), gate: gate('GOAL'), cpgate: gate('CHECK POINT'), mstar: mstar(), balloon: [0, 1, 2].map(balloon), crow: [crow(0), crow(1)], sigil: sigil(), parcel: parcel(), firework: firework(),
    resident: [0, 1, 2, 3].map(resident), span: {},
    barrel: barrel(), crates: crates(), planter: [planter(0), planter(1)], bench: bench(), fountain: fountain(), buoy: buoy(), snowman: snowman(), post: post(),
    woodpile: woodpile(), flagpole: [flagpole(0), flagpole(1)], statue: statue(), floatlamp: [0, 1, 2].map(floatlamp) };
  for (let v = 0; v < 16; v++) S.house.push(house(v, st.th, snow, rnd));
  // the spanning things are made for the widths they span
  S.spanOf = (k, w, gap) => {
    const key2 = k + '|' + w.toFixed(1) + '|' + (gap || 0);
    if (!S.span[key2]) S.span[key2] = k === 'bridge' ? bridge(w, st.th) : k === 'washing' ? washing(w) : k === 'lanterns' ? lanterns(w, gap || 0) : archgate(w);
    return S.span[key2];
  };
  CACHE[key] = S;
  for (const k in CACHE) if (k !== key) delete CACHE[k];   // keep one district's pictures at a time
  return S;
}

window.BroomProps = { forStage };
})();
