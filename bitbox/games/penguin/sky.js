/* PENGUIN SLIDER — the sky round each course (claude/bitbox-penguin-spec.md §4): a 360° panorama, 2388×700 (2π·f wide, so
   it turns with the run at the rate the ground does), painted once when the course starts. Its horizon row is PHOR.
   - day (SNOWCAP SUMMIT): a clear morning, the sun up to the left with its halo, a few clouds, three ranges of peaks
     (the far ones pale with haze, the near ones with sunlit snow faces and blue shadow faces), a glacier tongue;
   - cave (CRYSTAL CAVERN): the light of the sky far up through the glacier, blue ice cliffs climbing to it;
   - aurora (AURORA GORGE): the night, stars and the Milky Way, a moon, the aurora's curtains (they ripple: live),
     dark ranges with moonlit snow;
   - storm (BLIZZARD PASS): grey cloud, the peaks only as shapes in it;
   - sunset (GLACIER FALLS): violet to orange to gold, the sun going down on the sea, lit clouds, purple ranges.
   live: what moves (render.js liveSky): the aurora's curtains and the sun's flare. */
(function () {
'use strict';
const A = window.PenguinArt, { BP, hex, pack, rndOf, mix } = A;
const PW = 2388, PH = 700, PHOR = 470;
function grad(g, stops) { const lg = g.createLinearGradient(0, 0, 0, PH); for (const [t, c] of stops) lg.addColorStop(t, c); g.fillStyle = lg; g.fillRect(0, 0, PW, PH); }
// a range of peaks along the horizon: base y, height, roughness; lit (the sunny face colour), dark, snow (the snow line)
function range(g, rnd, base, hgt, o) {
  const pts = []; let x = -40;
  while (x < PW + 80) { const h = hgt * (0.45 + rnd() * 0.55); pts.push([x, base - h]); x += 60 + rnd() * (o.step || 140); pts.push([x, base - h * (0.35 + rnd() * 0.3)]); x += 30 + rnd() * 60; }
  // the body
  g.fillStyle = o.dark; g.beginPath(); g.moveTo(-40, PH); for (const [px, py] of pts) g.lineTo(px, py); g.lineTo(PW + 80, PH); g.closePath(); g.fill();
  // faces lit from the left: each peak's left flank to its foot
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
    if (ay < by) {   // a peak at a, falling to b: the left of a is lit, its right side (to b) in shade
      const [px, py] = k > 0 ? pts[k - 1] : [ax - 80, ay + hgt * 0.5];
      g.fillStyle = o.lit; g.beginPath(); g.moveTo(ax, ay); g.lineTo(px, py); g.lineTo(px + (ax - px) * 0.3, base + 30); g.lineTo(ax + (bx - ax) * 0.25, base + 30); g.closePath(); g.fill();
      // snow on the upper part of both faces
      if (o.snow) {
        const sl = ay + (base - ay) * (o.snowLine || 0.45);
        g.fillStyle = o.snow; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (px - ax) * ((sl - ay) / Math.max(1, py - ay)), sl);
        for (let q = 0; q < 5; q++) g.lineTo(ax + (px - ax) * ((sl - ay) / Math.max(1, py - ay)) * (1 - q / 5) + (rnd() - 0.5) * 8, sl + (rnd() - 0.3) * 14);
        g.lineTo(ax + (bx - ax) * ((sl - ay) / Math.max(1, by - ay)) * 0.8, sl); g.closePath(); g.fill();
        if (o.snowS) { g.fillStyle = o.snowS; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (bx - ax) * ((sl - ay) / Math.max(1, by - ay)) * 0.8, sl); g.lineTo(ax + 4, sl + 6); g.closePath(); g.fill(); }
      }
      // gullies: thin dark lines down the lit face
      g.strokeStyle = o.dark; g.lineWidth = 1;
      for (let q = 0; q < 3; q++) { const t = 0.2 + q * 0.25; g.beginPath(); g.moveTo(ax + (px - ax) * t * 0.5, ay + (py - ay) * t * 0.5); g.lineTo(ax + (px - ax) * t * 0.5 + (rnd() - 0.5) * 10, base); g.stroke(); }
    }
  }
  // haze at the foot
  if (o.haze) { const lg = g.createLinearGradient(0, base - hgt * 0.4, 0, base + 10); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, o.haze); g.fillStyle = lg; g.fillRect(0, base - hgt * 0.4, PW, hgt * 0.4 + 40); }
}
function cloud(g, rnd, x, y, w, lit, shade, body) {
  for (let k = 0; k < 9; k++) { const cx = x + (rnd() - 0.5) * w, cy = y + (rnd() - 0.5) * w * 0.12, r = w * (0.12 + rnd() * 0.12); g.fillStyle = body; g.beginPath(); g.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = lit; g.beginPath(); g.ellipse(cx - r * 0.2, cy - r * 0.2, r * 0.7, r * 0.32, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = shade; g.beginPath(); g.ellipse(x, y + w * 0.08, w * 0.45, w * 0.05, 0, 0, Math.PI * 2); g.fill();
}
function stars(g, rnd, n, y1) { for (let i = 0; i < n; i++) { const x = rnd() * PW, y = rnd() * y1, b = rnd(); g.fillStyle = b < 0.7 ? '#9aa6d8' : b < 0.93 ? '#e6ecff' : '#fff6d0'; g.fillRect(x, y, 1, 1); if (b > 0.97) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } } }
function sunDisc(g, x, y, r, core, glow) {
  const rg = g.createRadialGradient(x, y, 0, x, y, r * 6); rg.addColorStop(0, glow); rg.addColorStop(0.3, glow.replace(/[\d.]+\)$/, '0.25)')); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
  g.fillStyle = core; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
// the dots: posterise the painted picture into bands with an ordered dither (so gradients read as an 80s board's)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function quantise(d, step) {
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = (y * PW + x) * 4, th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * step;
    for (let c = 0; c < 3; c++) { const v = d[i + c] + th; d[i + c] = Math.max(0, Math.min(255, Math.round(v / step) * step)); }
  }
}
const PAINT = {
  day(g, rnd, live) {
    grad(g, [[0, BP.sk0], [0.35, BP.sk1], [0.6, BP.sk2], [0.66, BP.sk3], [0.7, BP.sk4], [1, BP.sk4]]);
    sunDisc(g, 520, 170, 22, '#fffbe6', 'rgba(255,250,220,0.85)');
    live.sun = { x: 520, y: 170 };
    for (let k = 0; k < 9; k++) cloud(g, rnd, rnd() * PW, 120 + rnd() * 200, 140 + rnd() * 160, '#ffffff', 'rgba(120,150,200,0.5)', '#e8f2ff');
    range(g, rnd, PHOR - 30, 170, { dark: '#8fa8d0', lit: '#b9cbea', snow: '#e8f0fc', snowS: '#c8d6f0', snowLine: 0.7, haze: 'rgba(210,228,250,0.9)', step: 200 });
    range(g, rnd, PHOR - 6, 150, { dark: '#4f6a9e', lit: '#7c96c8', snow: '#f4f8ff', snowS: '#a8bde4', snowLine: 0.55, haze: 'rgba(200,220,248,0.7)' });
    range(g, rnd, PHOR + 12, 110, { dark: '#2c3f6c', lit: '#5b74a8', snow: '#ffffff', snowS: '#9fb2da', snowLine: 0.5, step: 110 });
    // the glacier filling the valley below
    g.fillStyle = '#dbe8fa'; g.fillRect(0, PHOR + 4, PW, PH - PHOR); for (let k = 0; k < 160; k++) { g.fillStyle = rnd() < 0.5 ? '#c4d6f2' : '#ffffff'; g.fillRect(rnd() * PW, PHOR + 6 + rnd() * 80, 20 + rnd() * 60, 1); }
  },
  cave(g, rnd, live) {
    grad(g, [[0, '#cfeaff'], [0.18, '#6ab0e8'], [0.4, BP.ic2], [0.62, BP.ic1], [1, BP.ic0]]);
    // ice cliffs climbing to the light, layered
    for (let L = 0; L < 3; L++) {
      const base = PHOR + 40 - L * 30, col = [BP.ic1, BP.ic2, BP.ic3][L], hi = [BP.ic2, BP.ic3, BP.ic4][L];
      g.fillStyle = col; g.beginPath(); g.moveTo(0, PH); let x = 0; g.lineTo(0, base - 200);
      while (x < PW) { x += 30 + rnd() * 70; g.lineTo(x, base - 120 - rnd() * 260 + L * 40); }
      g.lineTo(PW, PH); g.closePath(); g.fill();
      for (let k = 0; k < 60; k++) { g.fillStyle = hi; g.fillRect(rnd() * PW, base - 300 + rnd() * 300, 2, 30 + rnd() * 120); }
    }
    for (let k = 0; k < 220; k++) { g.fillStyle = rnd() < 0.5 ? BP.ln1 : BP.ln2; g.fillRect(rnd() * PW, 200 + rnd() * 300, 2, 2); }
  },
  aurora(g, rnd, live) {
    grad(g, [[0, BP.nt0], [0.4, BP.nt1], [0.62, BP.nt2], [0.68, BP.nt3], [1, BP.nt1]]);
    // the Milky Way: a broad dusty band of tiny stars
    for (let i = 0; i < 2400; i++) { const t = rnd(), x = t * PW, y = 60 + Math.sin(t * Math.PI * 2) * 90 + (rnd() - 0.5) * 80 * (0.5 + rnd()); g.fillStyle = rnd() < 0.6 ? '#3a4a8c' : '#7a86c8'; g.fillRect(x, y, 1, 1); }
    stars(g, rnd, 900, PHOR - 40);
    // the moon
    g.fillStyle = 'rgba(200,220,255,0.15)'; g.beginPath(); g.arc(1700, 140, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2f4ff'; g.beginPath(); g.arc(1700, 140, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8cee8'; g.beginPath(); g.arc(1695, 137, 5, 0, Math.PI * 2); g.arc(1708, 148, 4, 0, Math.PI * 2); g.fill();
    // the aurora's curtains (their base colour; the ripple is laid live)
    live.curtains = [];
    for (let k = 0; k < 7; k++) {
      const x0 = rnd() * PW, w = 300 + rnd() * 400, y0 = 120 + rnd() * 80, h = 120 + rnd() * 120, magenta = rnd() < 0.3;
      live.curtains.push({ x0, w, y0, h, ph: rnd() * 6, magenta });
      for (let x = 0; x < w; x += 2) {
        const t = x / w, yy = y0 + Math.sin(t * 6 + k) * 30, a = Math.sin(t * Math.PI) * 0.5;
        const lg = g.createLinearGradient(0, yy - h, 0, yy); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.6, magenta ? `rgba(160,90,230,${a * 0.5})` : `rgba(60,230,160,${a * 0.5})`); lg.addColorStop(1, magenta ? `rgba(220,140,255,${a})` : `rgba(150,255,200,${a})`);
        g.fillStyle = lg; g.fillRect((x0 + x) % PW, yy - h, 2, h);
      }
    }
    range(g, rnd, PHOR - 16, 170, { dark: '#0e1838', lit: '#1d2c5c', snow: '#8a9ed4', snowS: '#4a5c96', snowLine: 0.55, step: 180 });
    range(g, rnd, PHOR + 10, 120, { dark: '#080e26', lit: '#16224a', snow: '#6a80c0', snowS: '#2c3a70', snowLine: 0.5 });
  },
  storm(g, rnd, live) {
    grad(g, [[0, '#5c6a80'], [0.4, '#8794a8'], [0.65, '#b4bfce'], [1, '#c8d0dc']]);
    for (let k = 0; k < 30; k++) cloud(g, rnd, rnd() * PW, 60 + rnd() * 340, 200 + rnd() * 260, '#aab6c6', 'rgba(70,80,100,0.4)', '#8e9aae');
    range(g, rnd, PHOR - 10, 160, { dark: '#9aa6b8', lit: '#aeb9c8', snow: '#c4ccd8', snowLine: 0.6, haze: 'rgba(190,200,214,0.95)', step: 220 });
    range(g, rnd, PHOR + 10, 110, { dark: '#7e8ba0', lit: '#98a4b6', snow: '#c0c9d6', snowLine: 0.5, haze: 'rgba(196,206,220,0.9)' });
  },
  sunset(g, rnd, live) {
    grad(g, [[0, BP.ss0], [0.3, BP.ss1], [0.5, BP.ss2], [0.62, BP.ss3], [0.67, BP.ss4], [0.69, BP.ss5], [1, BP.ss4]]);
    stars(g, rnd, 160, 120);
    sunDisc(g, 1194, PHOR - 26, 44, '#fff2c0', 'rgba(255,200,120,0.9)');
    live.sun = { x: 1194, y: PHOR - 26 };
    for (let k = 0; k < 14; k++) { const y = 140 + rnd() * 260; cloud(g, rnd, rnd() * PW, y, 180 + rnd() * 220, y > 300 ? '#ffd08a' : '#ff9a8a', 'rgba(90,30,80,0.5)', y > 300 ? '#e8708a' : '#a04a86'); }
    // the sea at the horizon (straight ahead, where the run ends), the sun's road on it
    g.fillStyle = BP.sea1; g.fillRect(0, PHOR - 8, PW, PH - PHOR + 8);
    for (let y = PHOR - 8; y < PH; y += 2) { const w = 8 + rnd() * 60 * (1 + (y - PHOR) / 80); g.fillStyle = rnd() < 0.5 ? '#ffd27a' : '#ff9656'; g.fillRect(1194 - w / 2 + (rnd() - 0.5) * 40, y, w, 1); }
    for (let k = 0; k < 400; k++) { g.fillStyle = rnd() < 0.5 ? BP.sea2 : BP.sea0; g.fillRect(rnd() * PW, PHOR - 6 + rnd() * 120, 10 + rnd() * 30, 1); }
    // purple ranges either side (none straight ahead: the sea)
    g.save(); g.beginPath(); g.rect(0, 0, 900, PH); g.rect(1490, 0, PW - 1490, PH); g.clip();
    range(g, rnd, PHOR - 4, 190, { dark: '#4a2858', lit: '#8a4a70', snow: '#ffb0a0', snowS: '#b06a8a', snowLine: 0.5, step: 160 });
    range(g, rnd, PHOR + 14, 130, { dark: '#2c1840', lit: '#5c3060', snow: '#f08a8a', snowS: '#7a3a6a', snowLine: 0.45 });
    g.restore();
  },
};
const CACHE = {};
function build(st, si) {
  const key = st.sky + '|' + si; if (CACHE[key]) return CACHE[key];
  const c = BB.cv(PW, PH), g = c.getContext('2d'), rnd = rndOf(9000 + (si + 1) * 97), live = {};
  PAINT[st.sky](g, rnd, live);
  const im = g.getImageData(0, 0, PW, PH); quantise(im.data, st.sky === 'storm' ? 10 : 12);
  const d = new Uint32Array(im.data.buffer.slice(0)), G = A.gradeOf(si);
  // the cavern and the practice slope keep the sky's own colours (the grade is for the things in its light)
  if (st.sky !== 'day' && st.sky !== 'aurora' && st.sky !== 'sunset' && st.sky !== 'storm' && st.sky !== 'cave') for (let i = 0; i < d.length; i++) d[i] = A.gradeWord(d[i], G);
  for (let i = 0; i < d.length; i++) d[i] |= 0xff000000;
  const r = { pano: d, live };
  for (const k in CACHE) delete CACHE[k];
  return (CACHE[key] = r);
}
window.PenguinSky = { build, PW, PH, PHOR };
})();
