/* DEEP SONAR — the war on the sea floor: what lies behind and inside the cave. Only looks: nothing here collides.
   far(): a slow parallax layer of silhouettes (sunken warships, chained mines, pipelines, the enemy base, the bones of
   the abyss). surface(): what the rock is made of where it is not rock — buried hull plating, pipelines, base walls
   (drawn in strips that follow the floor and ceiling). props(): small things on the floor (drums, crates, beacons).
   Lamps (base windows, beacons) are collected while drawing and shine through the dark (lamps / glow). */
(function () {
'use strict';
const D = BB.D, COL = 4, PH = 212, SEG = 192;
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
function line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) D.px(x0 + (x1 - x0) * i / (n || 1), y0 + (y1 - y0) * i / (n || 1), c); }
function ell(cx, cy, rx, ry, c) { cx = Math.round(cx); cy = Math.round(cy); for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01)))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }

/* ---------------- strips: 192 px of plating, drawn once per kind, sliced per column ---------------- */
const STRIP = {}, SH = 26;
function strip(kind) {
  if (STRIP[kind]) return STRIP[kind];
  const c = document.createElement('canvas'); c.width = SEG; c.height = SH; const g = c.getContext('2d'), prev = D.use(g);
  const P = (x, y, k) => D.px(x, y, k);
  if (kind === 'hull') {
    // a sunken warship's side: riveted plates, seams, portholes, rust running down
    D.rect(0, 0, SEG, SH, '9'); D.rect(0, 0, SEG, 1, '1'); D.rect(0, 1, SEG, 2, '8'); D.rect(0, 3, SEG, 1, '2');
    for (let y = 9; y < SH; y += 8) D.rect(0, y, SEG, 1, '2');
    for (let x = 0; x < SEG; x += 24) { D.rect(x, 4, 1, SH - 4, '2'); D.rect(x + 1, 4, 1, SH - 4, '8'); }
    for (let x = 3; x < SEG; x += 4) for (let y = 6; y < SH; y += 8) P(x, y, (x >> 2) % 2 ? '8' : '2');
    for (let x = 12; x < SEG; x += 48) { ell(x, 15, 3, 3, '1'); ell(x, 15, 2, 2, '2'); P(x - 1, 14, 'A'); P(x, 14, '4'); }
    for (let i = 0; i < 26; i++) { const x = (hsh(i, 21) * SEG) | 0, y0 = 4 + ((hsh(i, 22) * 8) | 0), n = 4 + ((hsh(i, 23) * 16) | 0); for (let y = y0; y < Math.min(SH, y0 + n); y++) P(x + ((y >> 3) & 1), y, y < y0 + 3 ? 'd' : 'e'); }
    for (let i = 0; i < 40; i++) { const x = (hsh(i, 24) * SEG) | 0, y = 4 + ((hsh(i, 25) * (SH - 4)) | 0); P(x, y, 'f'); P(x + 1, y, 'e'); }
  } else if (kind === 'pipe') {
    // a pipeline lying along the bottom: a round pipe, flanges with bolts, a warning band now and then
    const sh = ['1', '6', '8', '8', '9', '9', '9', '2', '2', '1'];
    for (let y = 0; y < sh.length; y++) D.rect(0, y, SEG, 1, sh[y]);
    for (let x = 0; x < SEG; x += 48) { D.rect(x, -1, 5, 12, '1'); D.rect(x + 1, 0, 3, 10, '8'); D.rect(x + 1, 0, 3, 1, '6'); D.rect(x + 1, 8, 3, 2, '9'); P(x + 2, 2, '2'); P(x + 2, 6, '2'); }
    for (let x = 24; x < SEG; x += 96) for (let k = 0; k < 8; k++) for (let y = 1; y < 9; y++) P(x + k, y, ((k + y) >> 1) & 1 ? 'm' : '1');
    for (let x = 10; x < SEG; x += 16) P(x, 4, 'e');
    D.rect(0, 10, SEG, 1, '1');
  } else if (kind === 'wall') {
    // the enemy base: heavy plates, a hazard stripe along the edge, vents
    D.rect(0, 0, SEG, SH, '2'); D.rect(0, 0, SEG, 1, '1');
    for (let x = 0; x < SEG; x++) for (let y = 1; y < 5; y++) P(x, y, ((x + y) >> 2) & 1 ? 'm' : '1');
    D.rect(0, 5, SEG, 1, '1'); D.rect(0, 6, SEG, 1, '9');
    for (let x = 0; x < SEG; x += 32) { D.rect(x, 6, 1, SH, '1'); D.rect(x + 1, 6, 1, SH, '3'); for (let y = 9; y < SH; y += 6) { P(x + 4, y, '9'); P(x + 27, y, '9'); } }
    for (let y = 14; y < SH; y += 10) D.rect(0, y, SEG, 1, '1');
    for (let x = 12; x < SEG; x += 64) { D.rect(x, 9, 10, 4, '1'); for (let k = 0; k < 10; k += 2) D.rect(x + k, 10, 1, 2, '3'); }
  } else if (kind === 'bone') {
    // the abyss: the ribs of something that died here long ago
    for (let x = 6; x < SEG; x += 14) { const h = 10 + ((hsh(x, 31) * 14) | 0); for (let y = 0; y < Math.min(SH, h); y++) { D.rect(x - 2 + (y >> 3), y, 4, 1, y < 2 ? 'D' : 'E'); P(x - 2 + (y >> 3), y, '8'); } }
    for (let x = 0; x < SEG; x += 3) P(x, 0, (x >> 1) & 1 ? 'E' : '1');
  }
  D.use(prev); return (STRIP[kind] = c);
}

/* which plating a 192-px piece of floor (fl = 1) or ceiling (fl = 0) is made of, per stage theme */
const SURF = {
  shelf: [['hull', 0.55], ['hull', 0.2]],
  kelp: [['hull', 0.3], ['wall', 0.0]],
  trench: [['pipe', 0.6], ['wall', 0.3]],
  reef: [['wall', 0.75], ['wall', 0.75]],
  abyss: [['bone', 0.35], ['bone', 0.1]],
};
function kindAt(theme, n, seg, fl) {
  const s = SURF[theme]; if (!s) return null; const [k, p] = s[fl ? 0 : 1];
  if (seg < 2) return null;
  return hsh(seg, n * 13 + fl) < p ? k : null;
}

const S = {
  lamps: [],
  begin() { this.lamps.length = 0; },
  /* ---------------- far layer ---------------- */
  far(def, cam, f, th) {
    this.isFar = true;
    const par = 0.3, span = 150, pc = cam * par, i0 = Math.floor(pc / span) - 1;
    const sc = def.n <= 2 ? 'A' : '1', sd = def.n <= 2 ? '2' : '0';
    for (let i = i0; i < i0 + 5; i++) {
      const x = Math.round(i * span - pc), h = hsh(i, def.n * 5), h2 = hsh(i, def.n * 5 + 1), gy = PH - 8 - Math.round(h2 * 18);
      // rock beneath everything
      ell(x + 75, PH + 6, 70, 20 + h * 26, sc);
      switch (th) {
        case 'shelf': if (h < 0.55) this.warship(x + 20, gy - 4, h2 < 0.5 ? -1 : 1, sc, sd, f); else if (h < 0.8) this.plane(x + 40, gy, sc, sd); else this.rocks(x, gy, sc); break;
        case 'kelp': this.kelp(x, gy, sc, sd, f, i); if (h < 0.7) this.mines(x + 30, gy, sc, sd, f, i); else this.wrecksub(x + 30, gy, sc, sd); break;
        case 'trench': this.pipeline(x, gy, span, sc, sd, f, i); if (h < 0.5) this.rig(x + 60, gy, sc, sd, f, i); break;
        case 'reef': this.base(x, gy, sc, sd, f, i, h); break;
        case 'abyss': if (h < 0.6) this.ribs(x + 20, gy + 8, sc, sd); else this.spire(x + 50, gy, sc); break;
        default: this.rocks(x, gy, sc);
      }
    }
    this.isFar = false;
  },
  rocks(x, gy, c) { ell(x + 40, gy + 10, 30, 22, c); ell(x + 90, gy + 14, 22, 14, c); },
  warship(x, gy, tilt, c, d, f) {
    // a battleship on the bottom, listing: hull, decks, two gun turrets, a funnel, a broken mast
    const L = 110, sl = tilt * 0.08;
    for (let k = 0; k < L; k++) { const y = Math.round(gy + k * sl), hh = 14 - Math.round(Math.pow(Math.abs(k - L / 2) / (L / 2), 4) * 8); D.rect(x + k, y - hh, 1, hh + 12, c); }
    const at = k => Math.round(gy + k * sl);
    D.rect(x + 28, at(28) - 22, 34, 8, c); D.rect(x + 36, at(36) - 30, 16, 8, c); D.rect(x + 42, at(42) - 40, 6, 10, c);
    line(x + 46, at(46) - 40, x + 52, at(46) - 60, c); line(x + 52, at(46) - 60, x + 58, at(46) - 52, c);
    D.rect(x + 70, at(70) - 26, 9, 12, c); D.rect(x + 69, at(70) - 27, 11, 2, d);
    for (const tx of [14, 88]) { ell(x + tx, at(tx) - 16, 7, 4, c); D.rect(x + tx - (tx < 50 ? 16 : -2), at(tx) - 19, 14, 2, c); D.rect(x + tx - (tx < 50 ? 16 : -2), at(tx) - 16, 14, 1, c); }
    for (let k = 8; k < L - 8; k += 7) D.px(x + k, at(k) - 4, d);
    for (let k = 10; k < L; k += 13) D.rect(x + k, at(k) + 2, 3, 2, d);
  },
  plane(x, gy, c, d) {
    // a wrecked flying boat, nose down in the silt
    line(x, gy - 4, x + 56, gy - 18, c); line(x, gy - 3, x + 56, gy - 17, c); line(x, gy - 2, x + 56, gy - 16, c); line(x + 1, gy - 1, x + 54, gy - 14, c);
    D.rect(x + 14, gy - 12, 34, 2, c); D.rect(x + 10, gy - 10, 6, 3, d); D.rect(x + 44, gy - 15, 6, 3, d);
    line(x + 56, gy - 18, x + 60, gy - 30, c); line(x + 57, gy - 18, x + 61, gy - 30, c); D.rect(x + 52, gy - 22, 12, 2, c);
  },
  kelp(x, gy, c, d, f, i) { for (let k = 0; k < 4; k++) { const kx = x + 10 + k * 37 + Math.round(hsh(i * 4 + k, 41) * 12), h = 60 + hsh(i * 4 + k, 42) * 90; for (let y = 0; y < h; y++) { const sx = Math.round(Math.sin((y + f * 0.6) / 14 + k) * 3 * y / h); D.px(kx + sx, gy - y, c); if (y % 9 === 4) { D.px(kx + sx + 1, gy - y, c); D.px(kx + sx + 2, gy - y - 1, c); } } } },
  mines(x, gy, c, d, f, i) {
    // mines on long chains, swaying a little
    for (let k = 0; k < 3; k++) {
      const mx = x + k * 34, top = gy - 50 - Math.round(hsh(i * 3 + k, 43) * 70), sw = Math.round(Math.sin(f / 70 + k) * 2);
      for (let y = top + 6; y < gy; y += 2) D.px(mx + Math.round(sw * (gy - y) / (gy - top)), y, c);
      ell(mx + sw, top, 6, 6, c); for (const [dx, dy] of [[0, -8], [0, 8], [-8, 0], [8, 0], [-6, -6], [6, -6], [-6, 6], [6, 6]]) D.px(mx + sw + dx, top + dy, c);
      D.rect(mx - 4, gy - 3, 8, 3, c); D.px(mx + sw, top, d);
    }
  },
  wrecksub(x, gy, c, d) { ell(x + 40, gy - 6, 42, 7, c); D.rect(x + 30, gy - 20, 14, 10, c); D.rect(x + 36, gy - 28, 2, 8, c); line(x + 82, gy - 6, x + 90, gy - 14, c); for (let k = 10; k < 76; k += 8) D.px(x + k, gy - 6, d); },
  pipeline(x, gy, span, c, d, f, i) {
    const py = 120 + ((hsh(Math.floor(i / 3), 51) * 30) | 0);
    D.rect(x, py, span + 1, 7, c); D.rect(x, py + 1, span + 1, 1, d);
    for (let k = 0; k < span; k += 50) { D.rect(x + k, py - 1, 4, 9, c); line(x + k + 2, py + 7, x + k - 8, gy, c); line(x + k + 2, py + 7, x + k + 12, gy, c); D.rect(x + k - 10, gy - 2, 24, 3, c); }
  },
  rig(x, gy, c, d, f, i) {
    // a drilling frame: lattice legs, a derrick, a lamp that blinks
    for (let y = 0; y < 70; y++) { D.px(x + Math.round(y * 0.2), gy - y, c); D.px(x + 30 - Math.round(y * 0.2), gy - y, c); if (y % 10 === 0) D.rect(x + Math.round(y * 0.2), gy - y, 30 - Math.round(y * 0.4) + 1, 1, c); if (y % 10 === 5) line(x + Math.round(y * 0.2), gy - y + 5, x + 30 - Math.round(y * 0.2), gy - y - 5, c); }
    D.rect(x + 8, gy - 78, 15, 8, c); D.rect(x + 14, gy - 96, 3, 18, c);
    this.lamp(x + 15, gy - 97, (f + i * 37) % 90 < 10 ? 'p' : 'q', 10);
  },
  base(x, gy, c, d, f, i, h) {
    // the enemy base: towers with lit windows, domes, a crane, beacons
    const tw = 18 + ((h * 14) | 0), th = 60 + ((hsh(i, 61) * 60) | 0);
    D.rect(x + 10, gy - th, tw, th + 10, c); D.rect(x + 8, gy - th - 4, tw + 4, 4, c); D.rect(x + 10 + (tw >> 1), gy - th - 18, 2, 14, c);
    this.lamp(x + 11 + (tw >> 1), gy - th - 19, (f + i * 29) % 60 < 8 ? 'p' : 'q', 12);
    for (let wy = gy - th + 8; wy < gy - 6; wy += 9) for (let wx = x + 13; wx < x + 8 + tw; wx += 6) if (hsh(wx * 7 + wy, i) > 0.45) this.lamp(wx, wy, hsh(wx + wy, 62) > 0.8 ? 'x' : 'm', 0, 2);
    ell(x + 70, gy, 30, 22, c); D.rect(x + 40, gy, 61, 10, c);
    for (let k = -2; k <= 2; k++) this.lamp(x + 70 + k * 9, gy - 8 - (k === 0 ? 4 : Math.abs(k) === 1 ? 2 : 0), 'x', 0, 1);
    // crane
    D.rect(x + 112, gy - 80, 4, 90, c); D.rect(x + 96, gy - 82, 40, 3, c); for (let y = gy - 79; y < gy - 40; y += 2) D.px(x + 132, y, c); D.rect(x + 129, gy - 40, 7, 5, c);
    this.lamp(x + 135, gy - 83, (f + i * 13) % 40 < 20 ? 'p' : 'r', 0);
  },
  ribs(x, gy, c, d) { D.rect(x, gy - 10, 100, 5, c); for (let k = 0; k < 7; k++) { const rx = x + 8 + k * 13, h = 50 - Math.abs(k - 3) * 7; for (let y = 0; y < h; y++) { const bend = Math.round(Math.pow(y / h, 2) * 10); D.rect(rx + bend, gy - 10 - y, 3, 1, c); } } ell(x + 108, gy - 14, 14, 10, c); D.rect(x + 100, gy - 18, 6, 4, d); },
  spire(x, gy, c) { for (let y = 0; y < 120; y++) { const w = Math.max(1, Math.round(16 * (1 - y / 120)) + (y % 17 < 3 ? 2 : 0)); D.rect(x - (w >> 1), gy - y, w, 1, c); } },
  lamp(x, y, c, r, s) { x = Math.round(x); y = Math.round(y); this.lamps.push({ x, y, c, r: r || 0, s: s || 1, far: this.isFar }); },

  /* ---------------- the plating of floor and ceiling, one column at a time ---------------- */
  surface(def, theme, ci, x, t, b, f) {
    const wx = ci * COL, seg = Math.floor(wx / SEG), u = wx - seg * SEG;
    if (b < PH) { const k = kindAt(theme, def.n, seg, 1); if (k) { const s = strip(k), h = Math.min(SH, PH - b + 2); D.g.drawImage(s, u, 0, COL, h, x, b - (k === 'pipe' ? 4 : 0), COL, h); this.cap(k, u, x, b, 1, f, seg); } }
    if (t > 0) { const k = kindAt(theme, def.n, seg, 0); if (k) { const s = strip(k), h = Math.min(SH, t + 2); D.g.save(); D.g.translate(0, t); D.g.scale(1, -1); D.g.drawImage(s, u, 0, COL, h, x, k === 'pipe' ? -4 : 0, COL, h); D.g.restore(); this.cap(k, u, x, t, -1, f, seg); } }
  },
  cap(k, u, x, y, dir, f, seg) {
    // the ends of a piece and its lights
    if (k === 'wall' && u % 64 === 40) this.lamp(x + 1, y + dir * 9, (f + seg * 17) % 50 < 25 ? 'p' : 'q', 8);
    if (k === 'pipe' && u === 120 && dir > 0) this.lamp(x + 2, y - 5, (f + seg * 11) % 70 < 10 ? 'l' : 'n', 6);
    if (k === 'hull' && u === 84 && dir > 0) { D.rect(x, y - 6, 2, 6, '9'); D.rect(x - 2, y - 7, 6, 1, '8'); }
  },

  /* ---------------- small things on the floor ---------------- */
  props(def, theme, ci, x, b, f) {
    if (b >= PH - 2) return;
    const hv = hsh(ci, def.n * 17 + 3); if (hv > 0.11) return;
    const seg = Math.floor(ci * COL / SEG); if (kindAt(theme, def.n, seg, 1) === 'pipe') return;
    const k = Math.floor(hv / 0.11 * 5);
    if (theme === 'abyss') { if (k < 2) { D.rect(x, b - 3, 5, 3, 'E'); D.px(x + 1, b - 4, 'D'); D.px(x + 2, b - 2, '1'); } return; }
    if (k === 0) { D.rect(x, b - 5, 5, 5, 'e'); D.rect(x, b - 4, 5, 1, 'd'); D.rect(x, b - 2, 5, 1, 'd'); D.rect(x + 1, b - 5, 3, 1, 'c'); }                 // an oil drum
    else if (k === 1) { D.rect(x - 1, b - 4, 7, 4, 'F'); D.rect(x - 1, b - 4, 7, 1, 'E'); D.px(x + 2, b - 3, 'e'); D.rect(x - 1, b - 2, 7, 1, 'e'); }    // a crate
    else if (k === 2) { line(x - 2, b, x + 6, b - 6, '9'); line(x - 1, b, x + 7, b - 6, '8'); D.px(x + 2, b - 3, '2'); }                                    // a bent girder
    else if (k === 3 && def.n >= 2) { D.rect(x, b - 4, 3, 4, '9'); D.rect(x - 1, b - 5, 5, 1, '8'); this.lamp(x + 1, b - 6, (f + ci * 7) % 64 < 8 ? 'p' : 'r', 7); }   // a beacon
    else { D.rect(x - 2, b - 2, 8, 2, '9'); D.px(x, b - 3, '8'); D.px(x + 3, b - 3, '2'); }                                                               // rubble
  },

  /* ---------------- lamps: their glow into the light map, then the lamps themselves over the dark ---------------- */
  glow(add, open) { for (const l of this.lamps) if ((!l.far || open(l.x, l.y)) && l.r && (l.c === 'p' || l.c === 'l' || l.c === 'x' || l.c === 'm')) add(l.x, l.y, l.r, 0.6); },
  shine(open) { for (const l of this.lamps) { if (l.far && !open(l.x, l.y)) continue; D.px(l.x, l.y, l.c); if (l.s > 1) D.px(l.x + 1, l.y, l.c); } },
};
window.SonarScenery = S;
})();
