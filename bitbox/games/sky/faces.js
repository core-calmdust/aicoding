/* SKY PINBALL — the cast's portraits and the painted scenes of the story (claude/bitbox-sky-spec.md §5).
   Lulu (ルル), the girl who flies the little airship POMPOM: an aviator's leather cap with goggles pushed up, a short
   chestnut bob, a red scarf, a brown flying jacket. Puff (プフ), the cloud spirit who rides with her (and is the magic
   post between the flippers). Captain Gusto (ガスト船長), the sky pirate: a red coat, a black tricorne with his lightning
   badge, a great black moustache. Provisional pictures (こあ 2026-12-15: the characters are drawn properly later).
   Everything is drawn once with canvas paths and snapped to the palette (SkyArt.bake), then kept. */
(function () {
'use strict';
const A = window.SkyArt, { H, SP } = A;
const FW = 150, FH = 170;
const C = new Map();
const keep = (k, f) => { let c = C.get(k); if (!c) { c = f(); C.set(k, c); } return c; };

// eyes: a big dark oval, a coloured iris, two highlights; shut: a curve; wide: round
function eyes(g, x1, x2, y, r, iris, ex) {
  for (const x of [x1, x2]) {
    if (ex === 'shut') { H.line(g, [x - r, y, x, y + r * 0.6, x + r, y], 'ink', 2.4); continue; }
    if (ex === 'happy') { H.line(g, [x - r, y + r * 0.3, x, y - r * 0.5, x + r, y + r * 0.3], 'ink', 2.6); continue; }
    const ry = ex === 'wide' ? r * 1.25 : r * 1.35, rx = ex === 'wide' ? r * 1.05 : r * 0.92;
    H.ell(g, x, y, rx + 1, ry + 1, 'ink'); H.ell(g, x, y, rx, ry, 'white');
    H.ell(g, x, y + r * 0.18, rx * 0.82, ry * 0.8, iris); H.ell(g, x, y + r * 0.3, rx * 0.45, ry * 0.45, 'ink');
    H.ell(g, x - rx * 0.32, y - ry * 0.32, rx * 0.3, ry * 0.25, 'white'); H.ell(g, x + rx * 0.3, y + ry * 0.35, rx * 0.14, ry * 0.12, 'white');
  }
}
function mouth(g, x, y, k, w) {
  w = w || 7;
  if (k === 'open') { H.ell(g, x, y + 2, w * 0.7, w * 0.6, 'red0'); H.ell(g, x, y + 4, w * 0.45, w * 0.3, 'pk2'); }
  else if (k === 'grin') { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * 1.4, x + w, y); g.closePath(); H.fill(g, 'red0'); H.rect(g, x - w * 0.7, y, w * 1.4, 2, 'white'); }
  else if (k === 'sad') H.line(g, [x - w * 0.6, y + 3, x, y - 1, x + w * 0.6, y + 3], 'ink', 2);
  else if (k === 'o') H.ell(g, x, y + 2, w * 0.35, w * 0.45, 'red0');
  else H.line(g, [x - w * 0.6, y, x, y + 3, x + w * 0.6, y], 'ink', 2);
}

/* ---------------- Lulu ---------------- */
// expr: smile | shout | joy | worry | sad | wink
function lulu(expr) {
  return keep('lulu' + expr, () => A.bake(FW, FH, g => {
    const X = 75;
    // the jacket and the scarf
    H.ell(g, X, 166, 62, 36, 'wd2'); H.ell(g, X - 10, 160, 40, 24, 'wd3'); H.rect(g, X - 26, 146, 52, 10, 'cream2');
    H.poly(g, [X - 22, 138, X + 24, 138, X + 30, 154, X - 28, 154], 'red2'); H.poly(g, [X + 14, 146, X + 36, 150, X + 44, 176, X + 26, 172], 'red1');
    H.rect(g, X - 8, 152, 16, 20, 'wd1'); H.ell(g, X, 160, 4, 4, 'ye2');
    // the neck and face
    H.rect(g, X - 8, 124, 16, 18, 'sk1');
    H.ell(g, X, 96, 38, 40, 'sk2'); H.ell(g, X + 10, 108, 26, 26, 'sk1'); H.ell(g, X - 6, 96, 34, 36, 'sk2');
    // the bob
    H.ell(g, X - 34, 100, 12, 28, 'hr1'); H.ell(g, X + 34, 100, 12, 28, 'hr1'); H.ell(g, X - 32, 96, 8, 22, 'hr2');
    H.poly(g, [X - 34, 70, X + 36, 70, X + 30, 86, X + 16, 80, X + 4, 90, X - 10, 80, X - 22, 88, X - 34, 84], 'hr1');
    // the leather cap and the goggles on it
    g.beginPath(); g.ellipse(X, 70, 42, 34, 0, Math.PI, 0); g.closePath(); H.fill(g, 'wd2');
    g.beginPath(); g.ellipse(X - 6, 66, 32, 26, 0, Math.PI, 0); g.closePath(); H.fill(g, 'wd3');
    H.ell(g, X - 40, 92, 9, 16, 'wd2'); H.ell(g, X + 40, 92, 9, 16, 'wd2'); H.rect(g, X - 44, 104, 8, 16, 'wd1'); H.rect(g, X + 36, 104, 8, 16, 'wd1');
    H.rect(g, X - 42, 52, 84, 7, 'wd1');
    for (const dx of [-17, 17]) { H.ell(g, X + dx, 54, 15, 12, 'mt1'); H.ell(g, X + dx, 54, 12, 9, 'cy1'); H.ell(g, X + dx - 4, 51, 5, 3, 'cy4'); }
    H.rect(g, X - 3, 52, 6, 5, 'mt2');
    // the face
    const ex = expr === 'joy' ? 'happy' : expr === 'wink' ? null : expr === 'worry' || expr === 'shout' ? 'wide' : expr === 'sad' ? null : null;
    eyes(g, X - 15, X + 15, 98, 8, 'te2', ex);
    if (expr === 'wink') { H.rect(g, X + 7, 98, 17, 14, 'sk2'); H.line(g, [X + 7, 100, X + 15, 96, X + 23, 100], 'ink', 2.4); }
    if (expr === 'sad' || expr === 'worry') { H.line(g, [X - 23, 84, X - 9, 88], 'hr0', 2); H.line(g, [X + 23, 84, X + 9, 88], 'hr0', 2); }
    else { H.line(g, [X - 23, 86, X - 9, 83], 'hr0', 2); H.line(g, [X + 23, 86, X + 9, 83], 'hr0', 2); }
    H.ell(g, X - 24, 112, 6, 3.5, 'pk2'); H.ell(g, X + 24, 112, 6, 3.5, 'pk2');
    H.ell(g, X + 1, 108, 1.5, 1, 'sk0');
    mouth(g, X + 1, 118, expr === 'shout' ? 'open' : expr === 'joy' ? 'grin' : expr === 'sad' ? 'sad' : expr === 'worry' ? 'o' : 'smile');
    if (expr === 'sad') H.ell(g, X - 18, 112, 2, 4, 'cy3');
    // a freckle or two
    H.rect(g, X - 26, 104, 1.5, 1.5, 'sk0'); H.rect(g, X - 22, 106, 1.5, 1.5, 'sk0'); H.rect(g, X + 22, 104, 1.5, 1.5, 'sk0');
  }));
}
/* ---------------- Puff ---------------- */
function puff(expr) {
  return keep('puff' + expr, () => A.bake(110, 90, g => {
    H.cloud(g, 55, 52, 96, 40, 'white', 'cl3', 'cl1', 4);
    const ex = expr === 'happy' ? 'happy' : expr === 'shut' ? 'shut' : null;
    eyes(g, 42, 68, 50, 5, 'cy1', ex);
    H.ell(g, 30, 60, 5, 3, 'pk3'); H.ell(g, 80, 60, 5, 3, 'pk3');
    mouth(g, 55, 62, expr === 'sad' ? 'sad' : expr === 'happy' ? 'grin' : 'smile', 5);
  }));
}
/* ---------------- Captain Gusto ---------------- */
// expr: laugh | angry | dizzy | smug
function gusto(expr) {
  return keep('gusto' + expr, () => A.bake(FW + 20, FH, g => {
    const X = 85;
    // the red coat with gold buttons and a big collar
    H.ell(g, X, 172, 80, 40, 'red1'); H.ell(g, X - 12, 166, 52, 26, 'red2');
    H.poly(g, [X - 40, 136, X - 6, 150, X - 20, 172, X - 54, 156], 'ye1'); H.poly(g, [X + 40, 136, X + 6, 150, X + 20, 172, X + 54, 156], 'ye1');
    H.rect(g, X - 10, 140, 20, 32, 'cream'); for (const y of [152, 164]) H.ell(g, X, y, 3, 3, 'ye2');
    // the face: broad, ruddy
    H.ell(g, X, 100, 42, 42, 'sk1'); H.ell(g, X - 6, 96, 36, 36, 'sk2');
    H.ell(g, X, 132, 30, 12, 'hr0');   // the beard's edge
    // the tricorne with the lightning badge
    H.poly(g, [X - 62, 70, X + 62, 70, X + 46, 40, X + 18, 46, X, 24, X - 18, 46, X - 46, 40], 'ink2');
    H.poly(g, [X - 62, 70, X + 62, 70, X + 54, 62, X - 54, 62], 'ink3'); H.rect(g, X - 56, 66, 112, 3, 'ye1');
    H.poly(g, [X + 2, 40, X - 6, 54, X, 54, X - 4, 64, X + 8, 48, X + 2, 48, X + 6, 40], 'ye2');
    // brows, eyes
    const ang = expr === 'angry' ? 1 : expr === 'laugh' ? -0.4 : 0.3;
    H.line(g, [X - 30, 82 - ang * 4, X - 8, 86 + ang * 3], 'ink', 4); H.line(g, [X + 30, 82 - ang * 4, X + 8, 86 + ang * 3], 'ink', 4);
    if (expr === 'dizzy') { for (const x of [X - 17, X + 17]) { g.beginPath(); for (let a = 0; a < 12; a += 0.4) g.lineTo(x + Math.cos(a) * a * 0.7, 96 + Math.sin(a) * a * 0.7); g.strokeStyle = SP.ink; g.lineWidth = 1.6; g.stroke(); } }
    else eyes(g, X - 17, X + 17, 96, 6, 'red1', expr === 'laugh' ? 'happy' : null);
    // the nose and the great moustache
    H.ell(g, X + 2, 108, 7, 6, 'sk0'); H.ell(g, X + 1, 106, 5, 4, 'sk1');
    H.poly(g, [X, 114, X - 14, 112, X - 32, 118, X - 46, 108, X - 40, 124, X - 22, 126, X, 120], 'ink');
    H.poly(g, [X, 114, X + 14, 112, X + 32, 118, X + 46, 108, X + 40, 124, X + 22, 126, X, 120], 'ink');
    H.ell(g, X - 30, 116, 8, 2, 'ink3'); H.ell(g, X + 30, 116, 8, 2, 'ink3');
    mouth(g, X, 126, expr === 'laugh' ? 'grin' : expr === 'angry' ? 'open' : expr === 'dizzy' ? 'o' : 'smile', 9);
    H.ell(g, X - 30, 108, 6, 3, 'pk1'); H.ell(g, X + 30, 108, 6, 3, 'pk1');
  }, { ow: 1 }));
}

/* ---------------- painted scenes (640×480) ---------------- */
// the sky (a gradient of three), the sun or the moon, the cloud sea, an island or two
function skyBase(g, top, mid, low, seaC) {
  const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low);
  g.fillStyle = gr; g.fillRect(0, 0, 640, 480);
  const r = A.rndOf(11);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const y = 300 + k * 48, x = i * 84 - 30 + (k & 1) * 40; H.cloud(g, x + r() * 30, y, 150 + r() * 60, 34 + k * 6, seaC[Math.min(4, k + 1)], seaC[Math.min(4, k + 2)], seaC[k], k * 9 + i); }
}
function island(g, x, y, s, grass, rock) {
  g.beginPath(); g.ellipse(x, y, 90 * s, 22 * s, 0, 0, Math.PI * 2); H.fill(g, grass[1]);
  g.beginPath(); g.moveTo(x - 90 * s, y); g.quadraticCurveTo(x - 50 * s, y + 70 * s, x, y + 110 * s); g.quadraticCurveTo(x + 50 * s, y + 70 * s, x + 90 * s, y); g.closePath(); H.fill(g, rock[0]);
  g.beginPath(); g.moveTo(x - 90 * s, y); g.quadraticCurveTo(x - 60 * s, y + 40 * s, x - 10 * s, y + 70 * s); g.lineTo(x - 30 * s, y + 4 * s); g.closePath(); H.fill(g, rock[1]);
  H.ell(g, x - 10 * s, y - 4 * s, 80 * s, 16 * s, grass[2]); H.ell(g, x - 20 * s, y - 8 * s, 50 * s, 9 * s, grass[3]);
}
function pompom(g, x, y, s, lit) {
  H.ell(g, x, y, 62 * s, 26 * s, 'cream'); for (let i = -3; i <= 3; i++) H.ell(g, x + i * 17 * s, y, 6 * s, 25.6 * s, 'red2');
  H.ell(g, x - 18 * s, y - 12 * s, 30 * s, 7 * s, 'white');
  H.poly(g, [x - 58 * s, y - 4 * s, x - 80 * s, y - 22 * s, x - 74 * s, y + 2 * s], 'red1'); H.poly(g, [x - 58 * s, y + 4 * s, x - 80 * s, y + 22 * s, x - 74 * s, y - 2 * s], 'red1');
  for (const dx of [-26, 26]) H.lineP(g, [[x + dx * s, y + 20 * s], [x + dx * 0.5 * s, y + 34 * s]], 'wd1', 1.2);
  H.poly(g, [x - 26 * s, y + 32 * s, x + 26 * s, y + 32 * s, x + 20 * s, y + 46 * s, x - 20 * s, y + 46 * s], 'wd2');
  H.rect(g, x - 26 * s, y + 32 * s, 52 * s, 3 * s, 'wd4');
  for (const dx of [-12, 2, 16]) { H.ell(g, x + dx * s, y + 39 * s, 3 * s, 3 * s, 'mt2'); H.ell(g, x + dx * s, y + 39 * s, 2 * s, 2 * s, lit ? 'ye3' : 'bl2'); }
  H.rect(g, x + 62 * s, y - 2 * s, 6 * s, 4 * s, 'mt1'); H.ell(g, x + 70 * s, y, 3 * s, 12 * s, 'mt2');
}
function lighthouse(g, x, y, s, lit) {
  H.poly(g, [x - 16 * s, y, x + 16 * s, y, x + 10 * s, y - 110 * s, x - 10 * s, y - 110 * s], 'cream');
  for (let k = 0; k < 3; k++) H.poly(g, [x - 15 * s + k * 2 * s, y - 20 * s - k * 34 * s, x + 15 * s - k * 2 * s, y - 20 * s - k * 34 * s, x + 14 * s - k * 2 * s, y - 34 * s - k * 34 * s, x - 14 * s + k * 2 * s, y - 34 * s - k * 34 * s], 'red2');
  H.rect(g, x - 14 * s, y - 118 * s, 28 * s, 8 * s, 'ink3');
  H.rect(g, x - 10 * s, y - 138 * s, 20 * s, 20 * s, lit ? 'ye3' : 'ink2'); H.rect(g, x - 2 * s, y - 138 * s, 4 * s, 20 * s, 'ink3');
  H.poly(g, [x - 14 * s, y - 138 * s, x + 14 * s, y - 138 * s, x, y - 156 * s], 'red1');
  if (lit) { g.globalAlpha = 0.35; H.poly(g, [x, y - 128 * s, x - 320, y - 200 * s, x - 320, y - 90 * s], 'ye4'); H.poly(g, [x, y - 128 * s, x + 320, y - 210 * s, x + 320, y - 100 * s], 'ye4'); g.globalAlpha = 1; H.star(g, x, y - 128 * s, 14 * s, 'white', 4, 0.3); }
}
function scene(k) {
  return keep('sc' + k, () => A.bake(640, 480, g => {
    if (k === 'deck' || k === 'sky') {
      skyBase(g, '#4f98f0', '#9fd0ff', '#e2f0ff', ['sea1', 'sea2', 'sea3', 'cl2', 'cl3']);
      H.ell(g, 520, 90, 34, 34, 'ye3'); H.ell(g, 520, 90, 26, 26, 'ye4');
      island(g, 140, 250, 0.7, ['gr1', 'gr2', 'gr3', 'gr4'], ['rk2', 'rk3']); island(g, 500, 230, 0.45, ['gr1', 'gr2', 'gr3', 'gr4'], ['rk2', 'rk3']);
      if (k === 'deck') {   // the gondola's deck rail across the front
        H.rect(g, 0, 380, 640, 100, 'wd2'); H.rect(g, 0, 380, 640, 8, 'wd4'); for (let x = 0; x < 640; x += 40) H.rect(g, x, 388, 6, 92, 'wd1');
        H.rect(g, 0, 420, 640, 4, 'wd3'); for (let x = 20; x < 640; x += 160) { H.ell(g, x + 60, 440, 16, 16, 'mt1'); H.ell(g, x + 60, 440, 12, 12, 'cy1'); H.ell(g, x + 56, 436, 4, 3, 'cy4'); }
      }
    } else if (k === 'night') {
      skyBase(g, '#070a24', '#141c48', '#2a3468', ['ni0', 'ni1', 'ni2', 'bl1', 'bl2']);
      const r = A.rndOf(5); for (let i = 0; i < 120; i++) H.rect(g, r() * 640, r() * 260, r() < 0.2 ? 2 : 1, r() < 0.2 ? 2 : 1, r() < 0.3 ? 'ye4' : 'white');
      island(g, 320, 300, 1.2, ['ni1', 'gr0', 'gr1', 'te1'], ['rk1', 'rk2']); lighthouse(g, 340, 296, 1.2, false);
    } else if (k === 'storm') {
      skyBase(g, '#1c2248', '#3e4a80', '#6a74a4', ['ni2', 'st1', 'st2', 'st3', 'cl1']);
      for (let i = 0; i < 6; i++) H.cloud(g, 60 + i * 110, 70 + (i & 1) * 30, 200, 50, 'st1', 'st2', 'ink2', i + 3);
      H.lineP(g, [[480, 40], [460, 110], [490, 110], [462, 190]], 'ye3', 4);
    } else if (k === 'dawn') {
      skyBase(g, '#5a3a8a', '#e86a6a', '#ffbe7a', ['pu2', 'pk1', 'ss1', 'ss2', 'ss3']);
      H.ell(g, 320, 300, 70, 70, 'ye3'); H.ell(g, 320, 300, 58, 58, 'ye4');
      island(g, 320, 300, 1.2, ['gr0', 'gr1', 'gr2', 'gr3'], ['rk1', 'rk2']); lighthouse(g, 340, 296, 1.2, true);
    } else if (k === 'map') {   // the five islands on a chart of the sky
      H.rect(g, 0, 0, 640, 480, 'cream2'); H.rect(g, 12, 12, 616, 456, 'cream');
      const r = A.rndOf(9); for (let i = 0; i < 60; i++) H.ell(g, r() * 640, r() * 480, 20 + r() * 40, 6 + r() * 8, 'cream2');
      for (let x = 40; x < 640; x += 60) H.rect(g, x, 12, 1, 456, 'cream2'); for (let y = 40; y < 480; y += 60) H.rect(g, 12, y, 616, 1, 'cream2');
      // a compass rose
      H.star(g, 570, 90, 34, 'wd3', 4, 0.25); H.star(g, 570, 90, 22, 'red2', 4, 0.3, Math.PI / 4); H.ell(g, 570, 90, 5, 5, 'cream');
    }
  }, { ow: 0 }));
}
// where the islands sit on the chart (the route the airship follows)
const MAP = [[110, 360], [230, 240], [330, 330], [450, 220], [540, 330]];
window.SkyFaces = { lulu, puff, gusto, scene, pompom, lighthouse, island, MAP, FW, FH };
})();
