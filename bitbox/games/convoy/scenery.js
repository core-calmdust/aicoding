/* CONVOY KING — the road and what lies beside it. claude/bitbox-convoy-spec.md §5.
   The screen is a top-down window onto a stretch of road: screen y = PB - (d - cam). Each stage's road is eased between its
   keypoints (stages.js); bridges and tunnels hold their width (girder walls, darkness with the rig's headlights cutting cones
   through it). The ground beside the road is painted per theme, with things beside the road placed by a hash of the distance
   (so they are always the same in the same place). Colours are palette letters only. */
(function () {
'use strict';
const { D } = BB;
const SW = 240, OY = 16, PB = 306;
const hsh = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 1013, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);

/* ---------------- the road model ---------------- */
function roadAt(def, d) {
  const R = def.road; let i = def._ri || 0;
  if (i >= R.length || R[i][0] > d) i = 0;
  while (i + 1 < R.length && R[i + 1][0] <= d) i++;
  def._ri = i;
  const a = R[i], b = R[i + 1];
  if (!b || a[3] === 'bridge' || a[3] === 'tunnel') return { cx: a[1], hw: a[2], s: a[3], wall: a[3] === 'bridge' || a[3] === 'tunnel' };
  const t = sm(Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))));
  return { cx: a[1] + (b[1] - a[1]) * t, hw: a[2] + (b[2] - a[2]) * t, s: a[3], wall: false };
}

/* ---------------- themes: ground, road, lines ---------------- */
const TH = {
  desert: { g: 'G', g2: 'b', g3: 'c', road: '9', road2: '3', edge: 'D', lane: 'D', mid: 'm', sh: 'E', shd: 'F' },
  canyon: { g: 'd', g2: 'c', g3: 'e', road: '9', road2: '3', edge: 'D', lane: 'D', mid: 'm', sh: 'c', shd: 'e' },
  night: { g: 'I', g2: '1', g3: '2', road: '2', road2: '1', edge: '6', lane: '5', mid: 'n', sh: '1', shd: 'I' },
  rail: { g: 'E', g2: 'D', g3: '8', road: '9', road2: '3', edge: 'D', lane: 'D', mid: 'm', sh: '8', shd: '9' },
  fort: { g: 'e', g2: 'f', g3: 'd', road: 'F', road2: 'e', edge: 'E', lane: 'E', mid: 'o', sh: 'd', shd: 'f' },
};

/* ---------------- drawing ---------------- */
// the whole background: ground, road, markings and roadside things, from the bottom of the play area to the top
function draw(def, S, theme) {
  const T = TH[theme] || TH.desert, cam = S.cam, f = S.frame || 0;
  for (let y = OY; y < PB; y += 2) {
    const d = cam + (PB - y), r = roadAt(def, d), x0 = Math.round(r.cx - r.hw), x1 = Math.round(r.cx + r.hw);
    // the ground
    if (r.s === 'bridge') gorge(theme, y, d, x0, x1, f);
    else if (r.s === 'tunnel') { D.rect(0, y, SW, 2, '1'); D.rect(x0 - 6, y, 6, 2, '2'); D.rect(x1, y, 6, 2, '2'); }
    else {
      D.rect(0, y, SW, 2, T.g);
      const cell = (d >> 1);
      for (let k = 0; k < 3; k++) { const h = hsh(cell, k); if (h < 0.5) D.rect((h * 2 * SW) | 0, y, 1 + (k & 1), 1, k ? T.g3 : T.g2); }
      // the shoulders: gravel strips just off the road
      if (r.s !== 'city') { D.rect(x0 - 8, y, 8, 2, T.sh); D.rect(x1, y, 8, 2, T.sh); if (hsh(cell, 9) < 0.5) { D.px(x0 - 3 - ((hsh(cell, 7) * 5) | 0), y, T.shd); D.px(x1 + 2 + ((hsh(cell, 8) * 5) | 0), y + 1, T.shd); } }
      else { D.rect(x0 - 10, y, 10, 2, '3'); D.rect(x1, y, 10, 2, '3'); if (((d >> 3) & 3) === 0) { D.rect(x0 - 10, y, 10, 1, '2'); D.rect(x1, y, 10, 1, '2'); } }
    }
    // the road surface
    if (r.s === 'bridge') { D.rect(x0, y, x1 - x0, 2, '9'); if (((d >> 1) % 12) === 0) D.rect(x0, y, x1 - x0, 1, '3'); }
    else if (r.s === 'dirt') { D.rect(x0, y, x1 - x0, 2, T.road); if (hsh(d >> 1, 3) < 0.4) D.px(x0 + hsh(d >> 1, 4) * (x1 - x0), y, T.road2); }
    else { D.rect(x0, y, x1 - x0, 2, r.s === 'tunnel' ? '2' : T.road); if (hsh(d >> 1, 5) < 0.3) D.px(x0 + hsh(d >> 1, 6) * (x1 - x0), y, T.road2); }
    // markings: edge lines, lane dashes, the centre line (dirt tracks have ruts instead)
    if (r.s === 'dirt') { const rut = [-0.55, -0.3, 0.3, 0.55]; for (const k of rut) if (hsh(d >> 2, k * 10 + 20) < 0.85) D.rect(Math.round(r.cx + k * r.hw), y, 2, 2, T.road2); }
    else {
      D.rect(x0 + 2, y, 1, 2, T.edge); D.rect(x1 - 3, y, 1, 2, T.edge);
      const lanes = Math.max(1, Math.round(r.hw * 2 / 30)), lw = (x1 - x0) / lanes, dash = ((d >> 3) & 3) < 2;
      for (let l = 1; l < lanes; l++) {
        const lx = Math.round(x0 + l * lw);
        if (l * 2 === lanes) { D.rect(lx - 2, y, 1, 2, T.mid); D.rect(lx + 1, y, 1, 2, T.mid); }
        else if (dash) D.rect(lx, y, 1, 2, T.lane);
      }
    }
  }
  // the things beside the road (placed per 40px cell of road, both sides)
  const top = cam + (PB - OY) + 60, c0 = Math.floor((cam - 60) / 40), c1 = Math.floor(top / 40);
  for (let c = c0; c <= c1; c++) for (const side of [0, 1]) {
    const h = hsh(c, side + 31); if (h > 0.62) continue;
    const d = c * 40 + hsh(c, side + 41) * 30, r = roadAt(def, d), y = PB - (d - cam);
    const room = side ? SW - (r.cx + r.hw + 12) : r.cx - r.hw - 12; if (room < 12) continue;
    const x = side ? r.cx + r.hw + 12 + hsh(c, side + 51) * (room - 8) : r.cx - r.hw - 12 - hsh(c, side + 51) * (room - 8);
    prop(theme, r, x, y, h / 0.62, d, f, side);
  }
}

// the deep gorge under an iron bridge (canyon) or the scrap moat (fort): the far ground, a river far below, the girders
function gorge(theme, y, d, x0, x1, f) {
  const deep = theme === 'fort' ? 'f' : '1', riv = theme === 'fort' ? 'e' : 'A';
  D.rect(0, y, SW, 2, deep);
  const rx = 120 + Math.sin(d / 90) * 50 + Math.sin(d / 37) * 12;
  D.rect(rx - 14, y, 28, 2, riv); if (theme !== 'fort') { D.rect(rx - 14 + ((d >> 2) % 9), y, 3, 1, 'z'); D.rect(rx + 6 - ((d >> 3) % 7), y + 1, 2, 1, 'y'); }
  // the cliff faces in the distance (dither toward the edges)
  if (hsh(d >> 1, 12) < 0.5) { D.px(hsh(d >> 1, 13) * 40, y, '2'); D.px(SW - hsh(d >> 1, 14) * 40, y, '2'); }
  // the truss: a chord each side, diagonals and rivets
  for (const [xa, sd] of [[x0 - 9, -1], [x1 + 1, 1]]) {
    D.rect(xa, y, 8, 2, 'r'); D.rect(sd < 0 ? xa + 6 : xa, y, 2, 2, 'q');
    const k = (d % 40 + 40) % 40, dx = k < 20 ? k * 7 / 20 : (40 - k) * 7 / 20; D.rect(xa + Math.round(dx), y, 2, 2, 'q');
    if (k < 2) { D.rect(xa, y, 8, 2, 'q'); D.px(xa + 3, y, 'n'); }
  }
}

// one roadside thing; k 0..1 picks which
function prop(theme, r, x, y, k, d, f, side) {
  x = Math.round(x); y = Math.round(y);
  if (theme === 'desert') {
    if (k < 0.45) cactus(x, y); else if (k < 0.7) boulder(x, y, 'E', 'F'); else if (k < 0.85) { D.rect(x - 1, y - 8, 2, 10, 'F'); D.rect(x - 5, y - 8, 10, 2, 'e'); D.rect(x + 3, y + 1, 6, 1, 'b'); }
    else skull(x, y);
  } else if (theme === 'canyon') {
    if (r.s === 'bridge') return;
    if (k < 0.55) { boulder(x, y, 'o', 'e'); if (k < 0.2) boulder(x + 7, y + 4, 'c', 'd'); } else if (k < 0.8) { for (let i = 0; i < 4; i++) D.rect(x - 8 + i * 4, y - i * 3, 8, 3, i & 1 ? 'e' : 'd'); }
    else cactus(x, y);
  } else if (theme === 'night') {
    if (r.s === 'tunnel') return;
    if (k < 0.55) building(x, y, d, f, side); else if (k < 0.8) neon(x, y, d, f); else { D.rect(x - 1, y - 1, 3, 3, '8'); D.rect(side ? x - 10 : x, y, 10, 1, '9'); }
  } else if (theme === 'rail') {
    if (k < 0.4) { D.rect(x - 1, y - 6, 2, 8, 'F'); D.rect(x - 5, y - 6, 10, 1, 'e'); D.px(x - 4, y - 7, '1'); D.px(x + 3, y - 7, '1'); }
    else if (k < 0.7) { D.rect(x - 4, y - 1, 9, 1, '8'); D.rect(x - 2, y - 3, 1, 5, '8'); D.rect(x + 2, y, 1, 4, '8'); }
    else boulder(x, y, 'D', '8');
  } else if (theme === 'fort') {
    if (k < 0.4) wreck(x, y, d); else if (k < 0.65) { for (let i = 0; i < 5; i++) D.rect(x - 8 + i * 4, y - 3, 1, 7, '8'); D.rect(x - 9, y, 20, 1, '9'); }
    else if (k < 0.85) fire(x, y, f, d); else boulder(x, y, '9', '1');
  }
}
function cactus(x, y) {
  D.rect(x - 2, y - 2, 5, 5, 'i'); D.rect(x - 1, y - 6, 3, 13, 'h'); D.rect(x - 6, y - 1, 13, 3, 'h'); D.rect(x - 6, y - 4, 2, 4, 'h'); D.rect(x + 5, y, 2, 5, 'h');
  D.px(x, y - 5, 'g'); D.px(x - 5, y, 'g'); D.px(x + 2, y, 'i'); D.rect(x + 1, y + 3, 6, 2, 'c');
}
function boulder(x, y, c, s) { D.rect(x - 4, y - 3, 9, 7, '1'); D.rect(x - 3, y - 4, 7, 7, s); D.rect(x - 3, y - 4, 5, 4, c); D.px(x - 2, y - 3, '7'); D.rect(x + 3, y + 3, 5, 2, '1'); }
function skull(x, y) { D.rect(x - 2, y - 2, 5, 4, 'D'); D.px(x - 1, y - 1, '1'); D.px(x + 1, y - 1, '1'); D.rect(x - 6, y - 3, 3, 1, 'D'); D.rect(x + 4, y - 3, 3, 1, 'D'); D.rect(x - 1, y + 2, 3, 1, 'E'); }
function building(x, y, d, f, side) {
  const w = 22, h = 18, hx = side ? x - 4 : x - w + 4;
  D.rect(hx + 2, y - h + 2, w, h, '0'); D.rect(hx, y - h, w, h, 'H'); D.rect(hx, y - h, w, 1, '3'); D.rect(hx + 1, y - h + 1, w - 2, h - 2, '2');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (hsh(d + i * 7, j) < 0.55) D.rect(hx + 3 + i * 5, y - h + 3 + j * 5, 2, 2, hsh(d, i + j) < 0.5 ? 'l' : 'x');
  D.rect(hx + w - 6, y - h + 2, 3, 3, '9');   // the air conditioner on the roof
}
function neon(x, y, d, f) {
  const on = ((f + (d | 0)) >> 4) % 5 !== 0, c = ['p', 'x', 't', 'l'][((d / 40) | 0) & 3];
  D.rect(x - 9, y - 6, 18, 9, '1'); D.frame(x - 9, y - 6, 18, 9, on ? c : '2');
  if (on) { D.rect(x - 6, y - 3, 3, 3, c); D.rect(x - 1, y - 3, 3, 3, c); D.rect(x + 4, y - 3, 3, 3, c); }
  D.rect(x - 1, y + 3, 2, 4, '9');
}
function wreck(x, y, d) {
  const c = ['q', 'A', 'n', 'i'][((d / 40) | 0) & 3];
  D.rect(x - 6, y - 9, 13, 18, '1'); D.rect(x - 5, y - 8, 11, 16, c); D.rect(x - 4, y - 4, 9, 5, '9'); D.rect(x - 5, y + 4, 11, 1, '1'); D.px(x - 3, y - 7, 'o'); D.px(x + 2, y + 6, 'o'); D.px(x + 3, y - 2, 'e');
  D.rect(x - 7, y - 6, 2, 4, '0'); D.rect(x + 6, y + 2, 2, 4, '0');
}
function fire(x, y, f, d) {
  D.rect(x - 4, y + 1, 9, 3, '1'); D.rect(x - 3, y, 7, 2, '9');
  const p = (f >> 2) + (d | 0);
  for (let i = 0; i < 5; i++) { const h = 3 + ((p * 7 + i * 13) % 5); D.rect(x - 3 + i * 1.5, y - h, 2, h, i & 1 ? 'n' : 'o'); D.px(x - 3 + i * 1.5, y - h - 1, 'l'); }
}

/* ---------------- tunnels: darkness with lit spans ---------------- */
// the play area rows inside a tunnel are darkened except where something lights them: spans [x0, x1] per row from the
// lights (the rig's headlight cone, the enemies' lamps, the lamps on the tunnel ceiling). Darkness is a palette colour laid
// over solid, with a dithered edge, so no blended colours appear
function darken(def, S, lights) {
  const cam = S.cam;
  for (let y = OY; y < PB; y += 2) {
    const d = cam + (PB - y), r = roadAt(def, d); if (r.s !== 'tunnel') continue;
    const sp = [];
    // ceiling lamps every 90 px, a pool of orange light on each lane
    const lk = ((d % 90) + 90) % 90; if (lk < 14) { const w = 14 - Math.abs(lk - 7) * 1.4; sp.push([r.cx - r.hw * 0.5 - w, r.cx - r.hw * 0.5 + w, 1], [r.cx + r.hw * 0.5 - w, r.cx + r.hw * 0.5 + w, 1]); }
    for (const L of lights) { const s = L(y); if (s) sp.push(s); }
    sp.sort((a, b) => a[0] - b[0]);
    // paint the dark in the gaps between lit spans, a dithered rim of 3px at each edge of a span
    let x = 0;
    const dark = (a, b) => { a = Math.max(0, Math.round(a)); b = Math.min(SW, Math.round(b)); if (b > a) D.rect(a, y, b - a, 2, '0'); };
    const rim = (a, b) => { a = Math.max(0, Math.round(a)); b = Math.min(SW, Math.round(b)); for (let xx = a; xx < b; xx++) if ((xx + y) & 1) D.rect(xx, y, 1, 1, '0'); else D.rect(xx, y + 1, 1, 1, '0'); };
    const gap = (a, b) => { if (b - a <= 6) { rim(a, b); return; } rim(a, a + 3); dark(a + 3, b - 3); rim(b - 3, b); };
    for (const [a, b] of sp) { if (a > x) gap(x === 0 ? -3 : x, a); x = Math.max(x, b); }
    if (x < SW) gap(x, SW + 3);
  }
}

window.ConvoyScenery = { roadAt, draw, darken, hsh, TH };
})();
