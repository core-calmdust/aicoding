/* FLARE DIVE — the stage card and the screens between stages (claude/bitbox-flare-spec.md §8, bitbox-spec §2).
   The look: the dark of the shaft, warm flare light, carved stone slabs hung on ropes, flame lettering.
   Stage card: a flare drops out of the dark, lands, and its light shows a slab lowered on two ropes (STAGE n, the shaft's
   name, how deep it starts). Clear: the beacon's fire, BEACON LIT! in flame letters, a slab tallying the lanterns lit and
   the flares kept. Continue: a flare stuck in the rock burns down as the count, a moth more at its flame every second, Flint
   huddled by it; YES / NO are two lanterns. Game over: the moths smother it, huge eyes open behind Flint and he drops
   down the shaft yelling; carved stone letters after. The end: dawn over Lantern Hollow, the light climbing
   the shaft lantern by lantern from the Heartlight. Lettering stays English (all 14 languages). */
(function () {
'use strict';
const { D } = BB, C = window.BBCard, G = window.FlareGame;
const SW = 240, SH = 320;

// ---- cached art: a dithered glow (rings of colours fading out), a carved slab ----
const CV = new Map();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function glow(r, cols) {
  const key = 'g' + r + cols.join(''); let cv = CV.get(key); if (cv) return cv;
  const n = r * 2 + 1; cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), im = g.createImageData(n, n), d = im.data, m = cols.length;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = Math.hypot(x - r, y - r) / r; if (q >= 1) continue;
    const f = q * m, i = Math.floor(f), fr = f - i;   // colour band i, blending to the next with a 4×4 dither
    const k = fr * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i; if (k >= m) continue;
    const h = BB.PAL[cols[k]]; d.set([parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255], (y * n + x) * 4);
  }
  g.putImageData(im, 0, 0); CV.set(key, cv); return cv;
}
const drawGlow = (cx, cy, r, cols) => D.g.drawImage(glow(r, cols), Math.round(cx - r), Math.round(cy - r));
// a slab of the shaft's rock: bevelled, chipped corners, cracks, iron rings for the ropes
function slab(w, h, tone) {
  const key = 's' + w + 'x' + h + tone; let cv = CV.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const P = (c, x, y, ww, hh) => { g.fillStyle = BB.PAL[c]; g.fillRect(x, y, ww || 1, hh || 1); };
  const [lo, mid, hi, edge] = tone === 'warm' ? ['f', 'e', 'd', 'c'] : ['1', '2', '3', '4'];
  P('0', 2, 0, w - 4, h); P('0', 0, 2, w, h - 4); P('0', 1, 1, w - 2, h - 2);
  P(mid, 2, 2, w - 4, h - 4);
  P(hi, 2, 2, w - 4, 1); P(hi, 2, 2, 1, h - 4); P(lo, 2, h - 3, w - 4, 1); P(lo, w - 3, 2, 1, h - 4);
  P(edge, 3, 3, w - 8, 1);
  const rnd = C.rnd(w * 31 + h);
  for (let i = 0; i < (w * h) / 90; i++) { const x = 4 + Math.floor(rnd() * (w - 8)), y = 4 + Math.floor(rnd() * (h - 8)); P(rnd() < 0.5 ? lo : hi, x, y); }
  // two cracks
  for (const sx of [Math.floor(w * 0.18), Math.floor(w * 0.83)]) { let x = sx, y = 2; for (let i = 0; i < 7; i++) { P(lo, x, y); P(hi, x + 1, y); y++; x += rnd() < 0.5 ? 1 : -1; } }
  // chipped corners
  P('0', 2, 2); P('0', w - 3, 2); P('0', 2, h - 3); P('0', w - 3, h - 3);
  CV.set(key, cv); return cv;
}
// two ropes from the top of the screen to the slab's rings
function ropes(x, y, w, sway) {
  for (const rx of [x + 14, x + w - 15]) {
    const top = -2, n = Math.max(0, y - top);
    for (let i = 0; i < n; i++) { const yy = top + i, dx = Math.round(sway * (i / Math.max(1, n))); D.px(rx + dx, yy, (yy >> 1) & 1 ? 'F' : 'd'); D.px(rx + dx + 1, yy, (yy >> 1) & 1 ? 'd' : 'f'); }
    C.ring(rx + Math.round(sway), y + 1, 2, '9'); D.px(rx + Math.round(sway), y - 1, '8');
  }
}
// flame lettering and carved lettering (BBCard styles)
const FLAME = s => ({ s, fill: ['l', 'm', 'n', 'o'], ol: '0', ol2: 'r', sh: '0', sd: 1, hi: '7' });
const CARVE = s => ({ s, fill: ['1', '0'], hi: '0', lo: '4' });
const STONE = s => ({ s, fill: ['6', '8', '9', '9'], ol: '0', sh: '1', sd: Math.max(1, s >> 1), hi: '7' });
const EMBER = s => ({ s, fill: ['n', 'o', 'q'], ol: '0', hi: 'm' });
// sparks of a flare: a few seeded embers drifting up from (x, y)
function embers(x, y, t, n, spread) {
  for (let i = 0; i < n; i++) {
    const ph = (t * (1.3 + (i % 3) * 0.4) + i * 37) % 40, k = ph / 40;
    const ex = x + Math.sin(i * 2.3 + t / 9) * spread * k + (i - n / 2) * 0.6, ey = y - ph * 0.9;
    D.px(Math.round(ex), Math.round(ey), k < 0.3 ? 'l' : k < 0.7 ? 'n' : 'o');
  }
}

Object.assign(G, {
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     town: the camera sinks from the night sky past Lantern Hollow on the rim — warm windows, strung lanterns swaying — down
       the abyss wall to the Heartlight pulsing far below. gloom: black smoke boils up out of the abyss, eyes open in it; the
       lanterns go out one by one (FFT), the windows die, and only the eyes are left. flint: in the dark a match — Flint lights
       a flare, packs the rest (one, two, three...), GLIM zips in and lights up beside him; he steps to the rim and dives,
       the camera falling after his flare. */
  hollow(y, t, lit, wind) {
    // the town on the rim at height y: the cliff edge, houses with windows, a string of lanterns between two poles
    D.rect(0, y, SW, 400, '1'); for (let x = 0; x < SW; x += 6) D.rect(x, y + ((x * 7) % 5), 6, 3, '2');
    for (let i = 0; i < 6; i++) { const x = 8 + i * 38, h = 22 + (i * 13) % 16, w = 28; D.rect(x, y - h, w, h, '2'); for (let k = 0; k < 5; k++) D.rect(x - 2 + k * 2, y - h - 6 + k, w + 4 - k * 4, 1, '3');
      for (let k = 0; k < 2; k++) { const on = lit > (i * 2 + k) / 12; D.rect(x + 5 + k * 12, y - h + 7, 6, 6, on ? ((t >> 5) + i + k) % 7 ? 'm' : 'n' : '0'); if (on) { D.g.globalAlpha = 0.25; C.disc(x + 8 + k * 12, y - h + 10, 7, 'n'); D.g.globalAlpha = 1; } } }
    D.rect(4, y - 60, 2, 60, '9'); D.rect(SW - 6, y - 60, 2, 60, '9');
    for (let i = 0; i < 9; i++) { const q = (i + 1) / 10, lx = 5 + q * (SW - 10), ly = y - 60 + Math.sin(q * Math.PI) * 16 + Math.sin(t / 20 + i) * wind; D.px(lx, ly - 4, '9'); const on = lit > i / 9;
      if (on) drawGlow(lx, ly + 2, 7, ['m', 'n', 'o']); D.spr(on ? 'lantern_on' : 'lantern_off', Math.round(lx) - 3, Math.round(ly) - 3); }
    for (let x = 0; x < SW; x++) if (((x * 13) % 7) < 3) D.px(x, y - 61 + Math.round(Math.sin(x / (SW - 10) * Math.PI) * 16), '9');
  },
  openArt(sc, t) {
    const g = D.g;
    g.save(); g.beginPath(); g.rect(0, 0, SW, 196); g.clip();
    if (sc === 'town') {
      const H = 520, cam = C.inn(C.k(t, 20, 220)) * (H - 196);
      g.save(); g.translate(0, -cam);   // (not rounded: the slow start of the pan glides instead of stepping a dot at a time)
      D.rect(0, 0, SW, H, '0'); for (let i = 0; i < 50; i++) C.alpha(C.pulse(t + i * 37, 80 + (i % 6) * 15, 0.3), () => D.px((i * 97) % 240, (i * 61) % 120, i % 9 ? (i % 3 ? '3' : '5') : '7'));
      C.disc(190, 40, 10, 'E'); C.disc(186, 37, 9, '6');
      this.hollow(150, t, 1, 2);
      // the abyss below the rim: the walls closing in, roots and drips, and the Heartlight at the bottom
      for (let y = 160; y < H; y += 4) { const w = 30 + Math.sin(y / 23) * 8 + (y - 160) * 0.08; D.rect(0, y, w, 4, '2'); D.rect(SW - w, y, w, 4, '2'); D.rect(w - 2, y, 2, 4, '3'); D.rect(SW - w, y, 2, 4, '3'); }
      for (let i = 0; i < 8; i++) { const x = i & 1 ? 200 - i * 3 : 30 + i * 3, y = 190 + i * 38; D.rect(x, y, 1, 14 + (i * 5) % 10, '2'); }
      const pulse = 1 + Math.sin(t / 14) * 0.08; drawGlow(120, H - 10, Math.round(44 * pulse), ['7', 'l', 'm', 'n', 'o', 'e']);
      for (let i = 0; i < 12; i++) { const ph = (t + i * 23) % 120, x = 120 + Math.sin(i * 2 + ph / 15) * (20 + i * 3); D.px(x, H - 20 - ph * 1.6, ph < 60 ? 'l' : 'n'); }
      g.restore();
      if (cam > 200) C.alpha(C.clamp((cam - 200) / 60, 0, 1) * C.pulse(t, 48, 0.55), () => D.text('THE HEARTLIGHT', 120, 30, 'n', { a: 'c' }));
    } else if (sc === 'gloom') {
      // the Gloom boils up from the rim's edge and the lights die one by one
      const lit = 1 - C.k(t, 60, 220);
      D.rect(0, 0, SW, 196, '0'); for (let i = 0; i < 30; i++) D.px((i * 97) % 240, (i * 61) % 80, '3');
      this.hollow(150, t, lit, 2 + (t > 60 ? 3 : 0));
      const rise = C.out(C.k(t, 10, 200));
      for (let i = 0; i < 26; i++) { const a = i * 2.3, ph = (t * 0.6 + i * 17) % 90, x = 120 + Math.sin(a + t / 40) * (40 + (i * 13) % 90), y = 196 - rise * 150 + (i * 23) % 90 - ph * 0.3; C.disc(x, y, 10 + (i % 4) * 4, i % 3 ? '1' : 'I'); C.disc(x - 2, y - 3, 6 + (i % 3) * 2, i % 2 ? '0' : '1'); }
      for (let i = 0; i < 10; i++) { const at = 80 + i * 14; if (t < at || ((t + i * 37) % 120) < 6) continue; const x = 30 + (i * 53) % 180, y = 196 - rise * 120 + (i * 29) % 60; D.rect(x - 4, y, 3, 2, 'p'); D.rect(x + 2, y, 3, 2, 'p'); }
      if (t > 70 && t < 230) { const i = Math.floor((t - 60) / 18); C.pop('FFT', 20 + ((i * 47) % 200), 74 + (i % 3) * 10, '8', (t - 60) % 18, 16, { rise: 5 }); }
      if (t > 240) { C.dim(SW, 196, '0', Math.min(14, (t - 240) / 3)); const ek = C.back(C.k(t, 244, 262)), eh = Math.max(0, ek); for (const dx of [-26, 26]) { C.disc(120 + dx, 96, 10 * eh, 'r'); C.disc(120 + dx, 96, 8 * eh, 'q'); C.disc(120 + dx, 97, 3 * eh, 'p'); } }   // (the eyes open, not appear)
    } else {
      // flint: the match, the flare, packing, GLIM, the dive
      D.rect(0, 0, SW, 196, '0');
      const dive = Math.max(0, t - 250), fall = dive * dive * 0.05;
      const fx = 100, fy = 120 - Math.min(80, fall * 0.4);
      if (t > 20 && dive === 0) {
        const r = t < 40 ? 10 + ((t * 7) % 3) : 46 + Math.sin(t / 3) * 2; drawGlow(fx + 24 + Math.max(0, t - 232) * 3, fy + 6, Math.round(r), ['l', 'm', 'n', 'o', 'e']);
      }
      // the rim's edge on the right, where he dives from
      const ry = 150, walk = Math.max(0, t - 232) * 3;
      if (dive === 0) {
        D.rect(0, ry, 200, 60, '2'); D.rect(0, ry, 200, 2, '3'); for (let x = 196; x < 204; x += 2) D.rect(x, ry + (x - 196), 2, 60, '1');
        D.spr(t > 130 && t < 220 ? 'fl_throw' : t > 232 ? 'fl_run' + ((t >> 2) & 1) : t > 220 ? 'fl_cheer' : 'fl_stand', fx + walk, ry - 36, { s: 2 });
        if (t >= 20 && t < 46) C.pop('SCRITCH', fx + 30, ry - 52, 'l', t - 20, 26, { rise: 6 });
        if (t > 30) D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', fx + 22 + walk, ry - 26);
        // the flares packed into the pouch one by one (70–190)
        const nf = Math.max(0, Math.min(6, Math.floor((t - 70) / 20)));
        if (t < 232) { D.spr('pouch', fx - 20, ry - 14); for (let i = 0; i < nf; i++) D.spr('flare_dead', fx - 24 + i * 5, ry - 24 - (i & 1) * 2); }
        if (t > 70 && t < 200) D.text('x' + nf, fx - 14, ry - 36, 'n', { a: 'c', sh: '0' });
        // GLIM zips in at 150
        if (t > 150) { const k = C.out(C.k(t, 150, 190)), gx = Math.round(-20 + k * 156 + Math.sin(t / 8) * 4), gy = Math.round(60 + k * 30 + Math.cos(t / 6) * 3); drawGlow(gx + 3, gy + 3, 14, ['l', 'C', 'i']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', gx, gy); if (t > 160 && t < 200) C.pop('BZZT!', gx + 4, gy - 8, 'C', t - 160, 40, { squash: 1 }); }
        if (t > 230) C.alpha(C.k(t, 230, 242), () => D.text('ALL THE WAY DOWN!', 120, 40 + (1 - C.out(C.k(t, 230, 244))) * 6, 'l', { a: 'c' }));
      } else {
        // the dive: Flint head-first down the shaft, the flare's light streaking, GLIM after him; the walls racing up
        for (let i = 0; i < 16; i++) { const y = ((i * 37) - dive * 6) % 196; D.rect(i & 1 ? 4 : 220, (y + 196) % 196, 16, 10, '2'); D.rect(i & 1 ? 20 : 212, (y + 220) % 196, 8, 1, '3'); }
        const dx = 120 + Math.sin(dive / 10) * 6, dy = Math.min(90, 40 + dive * 1.2);
        drawGlow(dx + 8, dy + 20, 30, ['l', 'm', 'n', 'o', 'e']); D.spr('fl_dive', dx - 8, dy - 4, { s: 2 });
        for (let j = 0; j < 4; j++) D.rect(dx - 2 + j * 4, dy - 20 - j * 6, 2, 10, 'm');
        drawGlow(dx + 30, dy - 20, 10, ['l', 'C', 'i']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', dx + 27, dy - 23);
        if (dive < 96) C.alpha(C.fa(dive, 0, 96, 8) * C.pulse(dive, 16, 0.6), () => D.text('HERE WE GOOO!', 120, 30 + C.bob(dive, 16, 1), 'n', { a: 'c' }));
      }
    }
    g.restore();
  },
  /* ---------------- the stage card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def();
    if (t > 150) return;
    const out = C.k(t, 122, 148);   // leaving: the slab is hauled up, the light dies
    // the dark closes over the shaft while the card is up
    C.dim(SW, SH, '0', 12 * C.k(t, 0, 10) * (1 - out));
    // the flare falls out of the dark and lands
    const land = 96, fk = C.k(t, 0, 22), fy = -10 + (land + 10) * C.inn(fk);
    const lit = C.k(t, 20, 30) * (1 - out);
    if (lit > 0) {
      const fl = 0.94 + 0.06 * Math.sin(t / 3) + 0.03 * Math.sin(t * 1.7);
      drawGlow(120, land + 40, Math.round(118 * lit * fl), ['n', 'o', 'e', 'f', '1']);
      drawGlow(120, land + 40, Math.round(70 * lit * fl), ['l', 'm', 'n', 'o']);
    }
    // the slab: lowered on its ropes, swinging to rest
    const W = 196, H = 118, x = 22;
    const dk = C.k(t, 18, 48), y0 = 64, y = Math.round(-H - 10 + (y0 + H + 10) * C.bounce(dk) - out * (y0 + H + 40));
    const sway = C.swing(Math.max(0, t - 40), 46, 50) * 3;
    ropes(x, y, W, sway);
    D.g.drawImage(slab(W, H, 'warm'), x, y);
    // carved frame inside the slab
    D.frame(x + 8, y + 8, W - 16, H - 16, 'f'); D.frame(x + 9, y + 9, W - 18, H - 18, 'd');
    // STAGE n in flame
    C.big('STAGE', 120, y + 16, Object.assign(CARVE(2), { a: 'c' }));
    const n = String(S.stage + 1);
    C.big(n, 120, y + 36, Object.assign(FLAME(5), { a: 'c', fx: (i) => ({ dy: Math.round(Math.sin(t / 6) * 0.6) }) }));
    // the shaft's name, cut into a strip of darker stone
    const nm = def.name; D.rect(x + 14, y + 80, W - 28, 13, '0'); D.rect(x + 15, y + 81, W - 30, 11, 'f');
    D.text(C.type(nm, t - 46, 0.7), 120, y + 83, 'm', { a: 'c' });
    // the depth it starts at
    if (t > 60) {
      const d = Math.floor(S.depth0 || 0), shown = Math.floor(d * C.out(C.k(t, 60, 84)));
      D.text('↓ ' + shown + 'M', 120, y + 99, 'c', { a: 'c' });
    }
    // the flare itself: falling with a trail, then lying lit at the slab's foot
    if (fk < 1) { for (let i = 1; i < 6; i++) D.px(120, Math.round(fy - i * 4), i < 3 ? 'n' : 'o'); D.spr((t >> 1) & 1 ? 'flare0' : 'flare1', 116, Math.round(fy) - 8); }
    else if (out < 1) {
      const fy2 = y + H + 6; D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', 116, fy2 - 8); embers(120, fy2 - 6, t, 6, 6);
      if (t < 34) C.ring(120, land + 2, (t - 22) * 4, (t & 2) ? 'l' : 'n');
    }
    // the boss's name under the card on a boss stage
    if (def.boss && t > 70 && out < 1 && ((t >> 3) & 3) !== 0) D.text('WARNING: ' + def.bossName, 120, y + H + 18, 'p', { a: 'c' });
    // NORMAL and DAILY: the shaft is a new one (spec §12), on a tag under the slab
    if ((S.gm === 'gen' || S.gm === 'daily') && t > 54 && out < 1) {
      const tag = S.gm === 'daily' ? 'DAILY ' + this.dayText(S.day) : 'NEW SHAFT', ty = y + H + (def.boss ? 30 : 18), w = D.tw(tag) + 12;
      D.rect(120 - w / 2, ty - 3, w, 13, '0'); D.frame(120 - w / 2, ty - 3, w, 13, S.gm === 'daily' ? 'p' : 'l');
      D.text(C.type(tag, t - 54, 0.8), 120, ty, S.gm === 'daily' ? 'p' : 'l', { a: 'c' });
    }
  },

  /* ---------------- BEACON LIT! ---------------- */
  drawClear() {
    const S = this.S, t = S.t, B = S.bonus || { lan: 0, of: 0, all: false, flares: 0 };
    if (t < 40) return;
    C.dim(SW, SH, '0', 10 * C.k(t, 40, 70));
    // the beacon's fire behind the title
    const fk = C.out(C.k(t, 40, 70)), fl = 0.95 + 0.05 * Math.sin(t / 4);
    drawGlow(120, 62, Math.round(80 * fk * fl), ['m', 'n', 'o', 'e', 'f']);
    // BEACON / LIT! dropping in letter by letter
    const drop = (base) => (i) => { const k = C.k(t, base + i * 3, base + i * 3 + 12); return k <= 0 ? { hide: true } : { dy: Math.round(-24 * (1 - C.back(k))) }; };
    C.big('BEACON', 120, 34, Object.assign(FLAME(3), { a: 'c', fx: drop(46) }));
    C.big('LIT!', 120, 62, Object.assign(FLAME(4), { a: 'c', fx: drop(64) }));
    if (t > 80) embers(120, 96, t, 14, 40);
    // Flint jumps for joy under the beacon with GLIM, and the moths and bats scatter from the big light
    if (t > 70) {
      const hop = (t >> 3) & 1 && t > 90 ? -4 : 0; D.spr(t > 90 && (t >> 4) & 1 ? 'fl_cheer' : 'fl_stand', 106, 262 + hop, { s: 2 });
      const gx = 140 + Math.round(Math.cos(t / 8) * 10), gy = 262 + Math.round(Math.sin(t / 8) * 6); drawGlow(gx + 3, gy + 3, 12, ['l', 'C', 'i']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', gx, gy);
      for (let i = 0; i < 6; i++) { const q = t - 70 - i * 6; if (q < 0) continue; const x = 120 + (i & 1 ? 1 : -1) * (30 + q * (1.2 + i * 0.2)), y = 100 - q * 0.4 - Math.sin(q / 6 + i) * 4; if (x > -10 && x < SW + 10) D.spr(i % 3 ? ((t >> 2) & 1 ? 'moth0' : 'moth1') : ((t >> 2) & 1 ? 'bat0' : 'bat1'), Math.round(x), Math.round(y), { flip: i & 1 }); }
    }
    // the tally slab
    if (t < 100) return;
    const W = 208, H = 132, x = 16, y = Math.round(116 + 60 * (1 - C.out(C.k(t, 100, 118))));
    D.g.drawImage(slab(W, H, 'cold'), x, y); D.frame(x + 6, y + 6, W - 12, H - 12, '1');
    // lanterns: one lights per few frames from t=130
    const nl = Math.max(1, B.of), per = Math.min(20, Math.floor(176 / nl)), lx0 = 120 - (nl * per) / 2 + per / 2 - 5;
    D.text('LANTERNS', x + 14, y + 12, '6');
    for (let i = 0; i < B.of; i++) {
      const on = i < B.lan && t > 124 + i * 6, lx = Math.round(lx0 + i * per);
      if (on) drawGlow(lx + 5, y + 32, 9, ['m', 'n', 'o']);
      D.spr(on ? 'lantern_on' : 'lantern_off', lx, y + 24);
    }
    if (!B.of) D.text('NONE IN THIS SHAFT', 120, y + 30, '9', { a: 'c' });
    if (t > 130) D.text(B.lan + ' x 500', x + W - 14, y + 12, 'm', { a: 'r' });
    // ALL LIT! stamped across
    if (B.all && t > 170) { const k = C.k(t, 170, 180), s = k < 1 ? 3 : 2; C.big('ALL LIT! +3000', 120, y + 50, Object.assign(EMBER(1), { a: 'c', fx: () => k < 1 ? { dy: Math.round((1 - k) * -6) } : null })); }
    // flares kept
    if (t > 206) {
      D.text('FLARES KEPT', x + 14, y + 68, '6'); D.text(B.flares + ' x 200', x + W - 14, y + 68, 'm', { a: 'r' });
      for (let i = 0; i < B.flares; i++) D.spr('fl_ico', 60 + i * 8 + Math.round((120 - 60) - B.flares * 4), y + 82);
    }
    if (t > 240) { D.rect(x + 12, y + 98, W - 24, 1, '1'); D.text('SCORE', x + 14, y + 106, '8'); D.text(D.num(S.score, 7), x + W - 14, y + 106, '7', { a: 'r' }); }
  },

  /* ---------------- CONTINUE? ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, cs = S.cs || 0, n = Math.max(0, 9 - Math.floor(t / 60)), part = 1 - (t % 60) / 60;
    C.dim(SW, SH, '0', 13);
    C.big('CONTINUE?', 120, 20, Object.assign(STONE(3), { a: 'c' }));
    // the flare stuck in the rock: its stick burns down with the count
    const left = (n + part) / 10, top = Math.round(176 - 80 * left), cx = 120;
    // the story: a moth comes out of the dark every second to the flame (moths eat light) and the glow shrinks with them;
    // Flint huddles on the slab with GLIM, and from three seconds left the Gloom's eyes open at the edge of the light
    const moths = Math.min(9, Math.floor(t / 60) + 1);
    drawGlow(cx, top, Math.round((40 + 6 * Math.sin(t / 3)) * (1 - moths * 0.04)), ['n', 'o', 'e', 'f']);
    D.g.drawImage(slab(80, 26, 'cold'), cx - 40, 176);
    D.rect(cx - 3, top, 7, 176 - top, 'q'); D.rect(cx - 3, top, 2, 176 - top, 'p'); D.rect(cx + 3, top, 1, 176 - top, 'r');
    for (let yy = top + 6; yy < 176; yy += 10) D.rect(cx - 3, yy, 7, 2, '7');
    // the burning tip
    C.disc(cx, top - 2, 5 + ((t >> 1) & 1), 'n'); C.disc(cx, top - 2, 3, 'l'); D.px(cx, top - 3, '7');
    embers(cx, top - 4, t, 10, 14);
    this.mothSwarm(cx, top - 2, t, moths, t % 60 / 60, 1);
    this.huddle(t, n <= 3);
    if (n <= 3) this.gloomEyes(t, 4 - n, 1);
    // the count, carved into the slab under it
    C.big(String(n), cx, 50, Object.assign(n <= 3 ? FLAME(4) : STONE(4), { a: 'c', fx: () => ({ dy: t % 60 < 6 ? -2 : 0, hide: false }) }));
    // YES / NO: two lanterns, the chosen one lit
    [['YES', 66], ['NO', 174]].forEach(([w, lx], i) => {
      const on = cs === i, ly = 214;
      D.rect(lx, ly - 18, 1, 8, '9');
      if (on) drawGlow(lx, ly, 22 + ((t >> 3) & 1), ['m', 'n', 'o', 'e']);
      D.spr(on ? 'lantern_on' : 'lantern_off', lx - 5, ly - 10, { s: 1 });
      C.big(w, lx, ly + 10, Object.assign(on ? FLAME(2) : CARVE(2), { a: 'c' }));
    });
    // credits: flare icons
    D.text('CREDIT', 120, 268, '8', { a: 'c' });
    { const n = Math.min(9, BB.contN(S)); for (let i = 0; i < n; i++) D.spr('fl_ico', 120 - n * 4 + i * 8, 280); }
  },

  /* ---------------- the story of CONTINUE? / GAME OVER (こあ 2026-12-12「幕間は物語に沿った動きのある演出に」) ---------------- */
  // moths round the flame at (x, y): n of them, the newest fluttering in from the dark (k 0..1 of its second); tight 0..1
  mothSwarm(x, y, t, n, k, tight) {
    for (let i = 0; i < n; i++) {
      const a = t * (0.07 + (i % 3) * 0.02) * (i & 1 ? 1 : -1) + i * 2.4, r = (10 + (i * 7) % 16) * tight + Math.sin(t / 5 + i) * 2;
      let mx = x + Math.cos(a) * r, my = y + Math.sin(a) * r * 0.6;
      if (i === n - 1 && k < 0.5) { const q = 1 - k * 2, sx = (i & 1 ? 1 : -1) * 130; mx += sx * q; my -= 60 * q; }
      D.spr((t + i * 3) >> 2 & 1 ? 'moth0' : 'moth1', Math.round(mx) - 4, Math.round(my) - 3);
    }
  },
  // Flint sitting on the slab's left end, GLIM bobbing by him; scared: he shivers and hugs his knees
  huddle(t, scared, x) {
    x = x == null ? 86 : x;
    D.spr(scared ? 'fl_hurt' : 'fl_stand', x + (scared && (t >> 1) & 1 ? 1 : 0), 144, { s: 2 });
    const gx = x - 18 + Math.round(Math.sin(t / 9) * 4), gy = 146 + Math.round(Math.cos(t / 7) * 3);
    drawGlow(gx + 3, gy + 3, 12, ['l', 'C', 'i']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', gx, gy);
    if (scared && (t >> 4) & 1) { D.rect(x + 2, 142, 2, 3, 'C'); D.rect(x + 26, 148, 2, 3, 'C'); }
  },
  // the Gloom's eyes opening in the dark around the light: n pairs (1..4); big: one huge pair behind the slab
  gloomEyes(t, n, alpha, big) {
    const P = [[22, 120], [204, 104], [30, 236], [196, 236]];
    for (let i = 0; i < Math.min(4, n); i++) {
      const [ex, ey] = P[i], bl = ((t + i * 37) % 150) < 6, op = Math.min(1, alpha);
      if (op <= 0) continue;
      D.g.globalAlpha = op;
      if (bl) { D.rect(ex - 7, ey, 6, 1, 'q'); D.rect(ex + 3, ey, 6, 1, 'q'); }
      else for (const dx of [-5, 5]) { D.rect(ex + dx - 3, ey - 2, 6, 4, 'q'); D.rect(ex + dx - 2, ey - 3, 4, 6, 'q'); D.rect(ex + dx - 1, ey - 1, 2, 2, 'p'); }
      D.g.globalAlpha = 1;
    }
    if (big) {
      const op = big, ex = 120, ey = 104; D.g.globalAlpha = Math.min(1, op);
      for (const dx of [-26, 26]) { C.disc(ex + dx, ey, 11, 'r'); C.disc(ex + dx, ey, 9, 'q'); C.disc(ex + dx, ey + 1, 4, 'p'); D.rect(ex + dx - 1, ey - 3, 2, 8, '0'); }
      D.g.globalAlpha = 1;
    }
  },
  /* ---------------- GAME OVER: the punch line. The moths close in and smother the flare — FFT! — and in GLIM's little
     light two huge red eyes open right behind Flint. He looks round, yelps, jumps back off the slab and drops down the
     shaft, his AAAAH... trailing away below with GLIM racing after him. Then the carved letters, faint in the dark ---------------- */
  drawOver() {
    const S = this.S, t = S.t, cx = 120;
    C.dim(SW, SH, '0', 15);
    const OUT = 26, EYE = 44, LOOK = 78, JUMP = 92;
    D.g.drawImage(slab(80, 26, 'cold'), cx - 40, 176);
    // the stub of the flare, its flame choked by the moths
    D.rect(cx - 3, 168, 7, 8, '2'); D.rect(cx - 3, 168, 2, 8, '3');
    if (t < OUT) { const fl = 1 - t / OUT; drawGlow(cx, 166, Math.round(30 * fl + 4), ['n', 'o', 'e', 'f']); C.disc(cx, 166, 2 + Math.round(3 * fl), 'n'); }
    else if (t < OUT + 40) for (let i = 0; i < 4; i++) { const q = ((t - OUT) * 0.8 + i * 6) % 30; D.px(cx + Math.round(Math.sin((t + i * 9) / 5) * 2), 164 - q, q < 15 ? '9' : '2'); }
    if (t < OUT + 30) this.mothSwarm(cx, 166, t, 9, 1, Math.max(0.1, 1 - t / OUT));
    if (t >= OUT && t < OUT + 18) D.text('FFT!', cx + 18, 150 - ((t - OUT) >> 2), '8', { a: 'c' });
    // Flint: on the slab until he jumps, then down the shaft
    if (t < JUMP) {
      const turned = t >= LOOK;
      D.spr(turned ? 'fl_hurt' : 'fl_stand', 86, 144 - (turned && t < LOOK + 6 ? 3 : 0), { s: 2, flip: turned });
      const gx = 116 + Math.round(Math.sin(t / 9) * 4), gy = 140 + Math.round(Math.cos(t / 7) * 3);
      drawGlow(gx + 3, gy + 3, 26, ['l', 'C', 'i', 'k']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', gx, gy);
      if (t >= LOOK && t < JUMP) D.text('!!', 100, 128, '7', { a: 'c' });
    } else {
      const f = t - JUMP, x = 86 - f * 1.1, y = 144 - 18 * Math.sin(Math.min(f, 10) / 10 * Math.PI / 2) + Math.max(0, f - 10) ** 2 * 0.12;
      if (y < SH) D.spr(f < 10 ? 'fl_jump' : 'fl_fall', Math.round(x), Math.round(y), { s: 2, flip: true });
      const gx = x + 30 - Math.min(f, 30), gy = Math.min(y + 10, SH + 4) - 20 + Math.max(0, 20 - f);
      if (gy < SH) { drawGlow(gx + 3, gy + 3, 14, ['l', 'C', 'i']); D.spr((t >> 1) & 1 ? 'glim0' : 'glim1', Math.round(gx), Math.round(gy)); }
      // the yell, left behind in the shaft and fading
      const word = 'AAAAAAH...', at = q => [86 - q * 1.1, 144 - 18 * Math.sin(Math.min(q, 10) / 10 * Math.PI / 2) + Math.max(0, q - 10) ** 2 * 0.12];
      for (let i = 0; i < word.length; i++) { const q = 16 + i * 4, lt = f - q; if (lt < 0) break; const [px, py] = at(q), fade = Math.max(0, 1 - lt / 50); if (fade <= 0 || py > SH) continue; D.g.globalAlpha = fade; D.text(word[i], Math.round(px + 14), Math.round(py + 4), i < 6 ? '7' : '8', { s: i < 3 ? 2 : 1 }); D.g.globalAlpha = 1; }
    }
    // the eyes behind him: open, stare, and laugh as he goes
    if (t >= EYE) {
      const op = Math.min(1, (t - EYE) / 10) * (t > 140 ? Math.max(0, 1 - (t - 140) / 30) : 1);
      this.gloomEyes(t, 4, op * 0.7, op);
      if (t > JUMP + 20 && t < 150 && (t >> 3) & 1) D.text('HEH HEH HEH', cx, 72, 'q', { a: 'c' });
    }
    // the carved letters show faint in the dark
    if (t > 150) {
      const k = C.k(t, 150, 190); D.g.globalAlpha = k;
      C.big('GAME', 120, 96, Object.assign({ s: 4, fill: ['3', '2'], ol: '0' }, { a: 'c' }));
      C.big('OVER', 120, 136, Object.assign({ s: 4, fill: ['3', '2'], ol: '0' }, { a: 'c' }));
      D.g.globalAlpha = 1;
    }
    if (t > 190) {
      D.text('SCORE ' + D.num(S.score, 7), 120, 214, '9', { a: 'c' });
      D.text('THE DARK KEEPS ITS SECRETS', 120, 234, '3', { a: 'c' });
    }
  },

  /* ---------------- THE END ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t, g = D.g;
    D.clear('0');
    // dawn over the rim
    const sky = [['I', 0], ['H', 22], ['v', 40], ['u', 54], ['o', 66], ['n', 76]];
    sky.forEach(([c, y], i) => { const y2 = i + 1 < sky.length ? sky[i + 1][1] : 86; D.rect(0, y, SW, y2 - y, c); if (i) C.dith(0, y - 4, SW, 4, c, 8); });
    const sun = C.out(C.k(t, 0, 400)); drawGlow(120, 92 - sun * 10, 26, ['l', 'm', 'n']);
    // Lantern Hollow on the rim, its windows coming on
    D.rect(0, 86, SW, 14, '1');
    for (let i = 0; i < 11; i++) {
      const hx = 4 + i * 22 + (i % 2) * 3, hh = 14 + (i * 7) % 12; if (hx > 92 && hx < 140) continue;
      D.rect(hx, 86 - hh, 16, hh, '1'); D.rect(hx + 2, 86 - hh - 4, 12, 4, '1'); D.rect(hx + 5, 86 - hh - 7, 6, 3, '1');
      if (t > 300 + i * 12) { D.rect(hx + 4, 86 - hh + 4, 3, 3, 'm'); if (i % 3) D.rect(hx + 10, 86 - hh + 4, 3, 3, 'l'); }
    }
    // the shaft: rock walls, the light climbing it lantern by lantern from the Heartlight
    D.rect(0, 100, 92, 220, '1'); D.rect(148, 100, 92, 220, '1');
    for (let y = 104; y < 320; y += 8) { D.rect(88 + ((y >> 3) % 3), y, 4, 7, '2'); D.rect(148 - ((y >> 3) % 2), y, 4, 7, '2'); }
    const climb = C.k(t, 20, 300), ly = 300 - climb * 200;
    drawGlow(120, 330, Math.round(70 + 6 * Math.sin(t / 5)), ['7', 'l', 'm', 'n', 'o']);
    for (let i = 0; i < 6; i++) {
      const y = 280 - i * 34, x = i % 2 ? 86 : 146, on = y > ly;
      if (on) drawGlow(x + 5, y + 6, 16, ['m', 'n', 'o', 'e']);
      D.spr(on ? 'lantern_on' : 'lantern_off', x, y);
    }
    // Flint and GLIM on the rim
    D.spr(t > 320 && (t >> 4) & 1 ? 'fl_cheer' : 'fl_stand', 113, 70);
    D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', 132 + Math.round(Math.sin(t / 10) * 4), 66 + Math.round(Math.cos(t / 13) * 3));
    // the words, on a slab hung across the shaft
    if (t > 110) { const sy = Math.round(128 + 40 * (1 - C.out(C.k(t, 110, 130)))); D.g.drawImage(slab(208, 116, 'cold'), 16, sy); D.frame(22, sy + 6, 196, 104, '1'); }
    if (t > 120) C.big('THE END', 120, 144, Object.assign(FLAME(3), { a: 'c', fx: (i) => { const k = C.k(t, 120 + i * 5, 136 + i * 5); return k <= 0 ? { hide: true } : { dy: Math.round(8 * (1 - C.out(k))) }; } }));
    if (t > 200) D.text('THANK YOU FOR PLAYING!', 120, 182, 'l', { a: 'c' });
    if (t > 230) { D.text('SCORE', 120, 200, '8', { a: 'c' }); D.text(D.num(S.score, 7), 120, 212, '7', { a: 'c' }); }
    if (t > 260 && S.conts === 0) D.text('NO CONTINUE!', 120, 228, 'C', { a: 'c' });
  },
  /* ---- the title: Flint drops down the dark shaft; every few seconds he lets a flare go, and as it falls its light
     shows the rock walls sliding past and lights the lanterns hung along them. FLARE in flame, DIVE in cold stone-blue. */
  drawTitle() {
    const S = this.S, t = S.t, g = D.g, CYC = 200, k = t % CYC, scroll = t * 0.9;
    D.clear('0');
    const H = 640, wall = shaftArt(H), off = Math.floor(scroll % H);
    // the faint shaft (what GLIM shows), then the part the flare lights
    g.globalAlpha = 0.4; g.drawImage(wall, 0, -off); g.drawImage(wall, 0, H - off); g.globalAlpha = 1;
    const fx = 118 + Math.round(Math.sin(t / 30) * 3), fy = 172 + Math.round(k * k * 0.012 + k * 0.4);
    if (fy < SH + 60) {
      const r = 150 - Math.max(0, k - 140) * 1.2;
      drawGlow(fx, fy - 6, Math.round(r * 0.45), ['e', 'f', 'f', '1']);
      const lit = litCanvas(); const lg = lit.getContext('2d');
      // the walls, then cut to the flare's circle (destination-in: one mask for both copies of the tiled picture)
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, SW, SH); lg.drawImage(wall, 0, -off); lg.drawImage(wall, 0, H - off);
      lg.globalCompositeOperation = 'destination-in'; lg.drawImage(glow(Math.round(r), ['7', '7', '7', '9']), Math.round(fx - r), Math.round(fy - 6 - r));
      lg.globalCompositeOperation = 'source-atop'; lg.globalAlpha = 0.45; lg.drawImage(glow(Math.round(r), ['m', 'n', 'o', 'e']), Math.round(fx - r), Math.round(fy - 6 - r)); lg.globalAlpha = 1;
      g.drawImage(lit, 0, 0);
      D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', fx - 2, fy - 8);
      if ((t & 3) === 0) for (let i = 0; i < 2; i++) D.px(fx - 3 + ((t * 7 + i * 5) % 7), fy - 12 - ((t + i * 3) % 9), 'l');
    }
    // lanterns on the walls: they scroll up with the shaft and stay lit once the flare has passed them this time round
    for (let i = 0; i < 6; i++) {
      const ly = ((i * 120 + 70 - scroll) % 720 + 720) % 720 - 40, lx = i & 1 ? 204 : 26;
      if (ly < -20 || ly > SH || (ly > 14 && ly < 132)) continue;   // never over the logo
      const on = fy > ly + 12 && k > 4 && fy - ly < 400 && Math.abs(fx - lx) < 200;
      for (let yy = ly - 14; yy < ly - 4; yy += 2) D.px(lx + 3, yy, '9');
      if (on) drawGlow(lx + 3, ly + 2, 14, ['n', 'o', 'f']);
      D.spr(on ? 'lantern_on' : 'lantern_off', lx, ly - 4);
    }
    // the logo
    C.big('FLARE', 120, 44, Object.assign(FLAME(5), { a: 'c', fx: (i) => ({ dy: Math.round(Math.sin(t / 9 + i) * 0.6) }) }));
    C.big('DIVE', 120, 92, Object.assign(COLD(5), { a: 'c' }));
    // Flint, falling in place, letting a flare go at the top of each round
    const th = k < 10;
    D.spr(th ? 'fl_throw' : (t >> 4) & 1 ? 'fl_fall' : 'fl_dive', 112, 150 + Math.round(Math.sin(t / 20) * 3));
    D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', 132 + Math.round(Math.sin(t / 13) * 4), 144 + Math.round(Math.cos(t / 11) * 3));
    if ((t >> 5) % 2 === 0) C.big(BB.startTxt(), 120, 236, { a: 'c', s: 1, fill: ['l', 'n'], sh: '0', sd: 1 });
    D.text('NORMAL ' + D.num(this.hi('normal')), 120, 262, 'x', { a: 'c' });
    D.text('© 2026 CALMDUST', 120, 300, '8', { a: 'c' }); D.text(BB.coinTxt(), 236, 310, '9', { a: 'r', sh: false });
  },
});
const COLD = s => ({ s, fill: ['6', '5', '4', '3'], ol: '0', ol2: '2', sh: '0', sd: 1, hi: '7' });
// the shaft's walls for the title, W×H tall (tiles across the scroll): jagged rock on both sides, ledges, crystals
function shaftArt(H) {
  const key = 'shaft' + H; let cv = CV.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = SW; cv.height = H; const g = cv.getContext('2d');
  const P = (c, x, y, w, h) => { g.fillStyle = BB.PAL[c]; g.fillRect(x, y, w || 1, h || 1); };
  const rnd = C.rnd(77);
  for (const side of [0, 1]) {
    let d = 30;
    for (let y = 0; y < H; y += 4) {
      // the edge wanders, and joins up with itself at the bottom so the picture tiles
      const want = 26 + Math.round(Math.sin((y / H) * Math.PI * 2 * 3 + side * 2) * 8 + Math.sin((y / H) * Math.PI * 2 * 7 + side) * 4);
      d += Math.sign(want - d) * Math.min(2, Math.abs(want - d)) + (rnd() < 0.15 ? (rnd() < 0.5 ? -1 : 1) : 0);
      const x0 = side ? SW - d : 0;
      P('2', x0, y, d, 4);
      // strata and grit
      if (y % 24 === 0) P('1', x0, y, d, 1);
      for (let i = 0; i < 3; i++) P(rnd() < 0.5 ? '3' : '1', x0 + Math.floor(rnd() * d), y + Math.floor(rnd() * 4));
      // the lit face: a highlight along the inner edge, ink on the very edge
      P('3', side ? x0 + 1 : x0 + d - 3, y, 2, 4); P('0', side ? x0 : x0 + d - 1, y, 1, 4);
    }
    // a few ledges sticking out, and a crystal cluster
    for (let i = 0; i < 5; i++) { const y = 40 + i * 128 + side * 64, w = 10 + (i * 7) % 12, x = side ? SW - 34 - w : 34; P('0', x - 1, y - 1, w + 2, 6); P('2', x, y, w, 4); P('3', x, y, w, 1); }
    for (let i = 0; i < 2; i++) { const y = 100 + i * 320 + side * 150, x = side ? SW - 30 : 28; for (const [dx, h] of [[-3, 6], [0, 9], [3, 5]]) { P('0', x + dx - 1, y - h - 1, 3, h + 2); P('x', x + dx, y - h, 1, h); P('y', x + dx + 1, y - h + 2, 1, h - 2); } }
  }
  CV.set(key, cv); return cv;
}
// for the mode select (select.js): the same glow, slabs, ropes and lettering
G._art = { drawGlow, slab, FLAME, CARVE, STONE, EMBER, COLD, embers, shaftArt };
let LIT = null;
const litCanvas = () => { if (!LIT) { LIT = document.createElement('canvas'); LIT.width = SW; LIT.height = SH; } return LIT; };
})();
