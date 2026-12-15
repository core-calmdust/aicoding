/* METEOR SURF — the five waves (claude/bitbox-meteor-spec.md §6): each a look (palette, sky) and a course (sections
   of the pipe and what lies on it). The courses are written as sections; the furniture (shards, rocks, jellies, hoops,
   gates) is laid by patterns along them, the same every time (seeded). Units: the pipe's radius is 1; a stage is
   about 1,600–2,000 units long (a minute and a half at a fair pace). */
(function () {
'use strict';
const T = window.MeteorTube, DEG = Math.PI / 180;

/* ---------------- skies (drawn once per stage into a 1024×512 panorama: x = all the way round, y = straight up at
   the top to straight down at the bottom) ---------------- */
function stars(g, w, h, r, n, big) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, b = r(), s = b > 0.985 ? 2 : 1;
    g.fillStyle = `rgba(255,${230 + (r() * 25) | 0},${200 + (r() * 55) | 0},${0.25 + b * 0.75})`; g.fillRect(x | 0, y | 0, s, s);
    if (big && b > 0.996) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect((x | 0) - 2, y | 0, 5, 1); g.fillRect(x | 0, (y | 0) - 2, 1, 5); }
  }
}
function nebula(g, w, h, r, cols, n, size) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = h * (0.15 + r() * 0.5), rad = size * (0.4 + r());
    const c = cols[(r() * cols.length) | 0];
    for (const dx of [-w, 0, w]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      gr.addColorStop(0, c.replace('A', '0.22')); gr.addColorStop(0.5, c.replace('A', '0.08')); gr.addColorStop(1, c.replace('A', '0'));
      g.fillStyle = gr; g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  }
}
function band(g, w, h, y0, y1, cols) { const gr = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0); }
// a planet: lit side, a terminator, an atmosphere rim
function planet(g, x, y, r, c0, c1, rim, ring) {
  for (const dx of [-1024, 0, 1024]) {
    const X = x + dx;
    if (ring) { g.save(); g.translate(X, y); g.scale(1, 0.28); g.strokeStyle = ring; g.lineWidth = r * 0.18; g.beginPath(); g.arc(0, 0, r * 1.75, Math.PI, Math.PI * 2); g.stroke(); g.restore(); }
    const gr = g.createRadialGradient(X - r * 0.4, y - r * 0.4, r * 0.1, X, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.beginPath(); g.arc(X, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rim; g.lineWidth = 2; g.beginPath(); g.arc(X, y, r + 1, Math.PI * 0.9, Math.PI * 1.75); g.stroke();
    if (ring) { g.save(); g.translate(X, y); g.scale(1, 0.28); g.strokeStyle = ring; g.lineWidth = r * 0.18; g.beginPath(); g.arc(0, 0, r * 1.75, 0, Math.PI); g.stroke(); g.restore(); }
  }
}
function aurora(g, w, h, r, cols) {
  for (let k = 0; k < 3; k++) {
    const base = h * (0.28 + k * 0.07), c = cols[k % cols.length];
    for (let x = 0; x < w; x++) {
      const y = base + Math.sin(x * 0.012 + k * 2) * 22 + Math.sin(x * 0.031 + k) * 9, len = 40 + Math.sin(x * 0.02 + k * 3) * 25;
      const gr = g.createLinearGradient(0, y - len, 0, y); gr.addColorStop(0, c.replace('A', '0')); gr.addColorStop(1, c.replace('A', String(0.16 + 0.1 * Math.sin(x * 0.05 + k))));
      g.fillStyle = gr; g.fillRect(x, y - len, 1, len);
    }
  }
}

/* ---------------- the looks ---------------- */
const LOOKS = [
  { id: 'aurora', name: 'AURORA BAY', deep: '#06203a', mid: '#0f6c86', hi: '#46e0d0', crest: '#e0fff6',
    flow: ['#2affc8', '#5affd8', '#9affe8', '#d0fff6', '#9affe8', '#5affd8', '#2affc8', '#14c8a0'], spark: '#fff6a8', grid: '#7ef0ff', fog: '#0c3246', fogZ: 52, seed: 3, rim: '#9affe8',
    sky(g, w, h, r) { band(g, w, h, 0, h, ['#01020c', '#081a3a', '#0e3a5a', '#0a2440', '#01020c']); aurora(g, w, h, r, ['rgba(80,255,190,A)', 'rgba(120,200,255,A)', 'rgba(200,120,255,A)']); nebula(g, w, h, r, ['rgba(60,200,255,A)', 'rgba(160,90,255,A)'], 14, 120); stars(g, w, h, r, 2600, 1); planet(g, 300, 150, 34, '#bff6ff', '#2a5a8a', '#9affe8'); } },
  { id: 'rings', name: 'RING ROAD', deep: '#2a1440', mid: '#8a4a7a', hi: '#ffb070', crest: '#fff0d0',
    flow: ['#ffd27a', '#ffe0a0', '#fff0d0', '#ffffff', '#fff0d0', '#ffe0a0', '#ffd27a', '#e8a850'], spark: '#ffffff', grid: '#ffd27a', fog: '#3a1a3a', fogZ: 56, seed: 11, rim: '#ffd8a0',
    sky(g, w, h, r) { band(g, w, h, 0, h, ['#05020a', '#1a0a2a', '#3a1a3a', '#1a0a2a', '#05020a']); nebula(g, w, h, r, ['rgba(255,150,90,A)', 'rgba(200,90,160,A)'], 12, 140); stars(g, w, h, r, 2200, 1); planet(g, 620, 170, 70, '#ffe2b0', '#8a4a3a', '#ffd8a0', 'rgba(255,220,170,0.55)'); planet(g, 140, 120, 14, '#d0d8ff', '#4a5a8a', '#ffffff'); } },
  { id: 'flare', name: 'SOLAR FLARE', deep: '#3a0810', mid: '#b02a1a', hi: '#ff9a2a', crest: '#fff6c0',
    flow: ['#ffcf3a', '#ffe070', '#fff2b0', '#ffffff', '#fff2b0', '#ffe070', '#ffcf3a', '#ff9a20'], spark: '#fff6a8', grid: '#ffcf3a', fog: '#4a1208', fogZ: 50, seed: 23, rim: '#ffd27a',
    sky(g, w, h, r) { band(g, w, h, 0, h, ['#0a0202', '#2a0806', '#5a160a', '#2a0806', '#0a0202']); for (const dx of [-w, 0, w]) { const gr = g.createRadialGradient(512 + dx, 200, 10, 512 + dx, 200, 220); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.2, 'rgba(255,200,80,0.9)'); gr.addColorStop(0.5, 'rgba(255,90,20,0.35)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.fillRect(dx + 292, -20, 440, 440); } nebula(g, w, h, r, ['rgba(255,120,40,A)', 'rgba(255,60,90,A)'], 10, 130); stars(g, w, h, r, 1200, 0); } },
  { id: 'comet', name: 'COMET TRAIL', deep: '#0a1a40', mid: '#3a6ab0', hi: '#b8e4ff', crest: '#ffffff',
    flow: ['#c8f4ff', '#e0faff', '#ffffff', '#ffffff', '#e0faff', '#c8f4ff', '#a0e0ff', '#80c8ff'], spark: '#ffffff', grid: '#a0e0ff', fog: '#14305a', fogZ: 58, seed: 37, rim: '#d8f4ff',
    sky(g, w, h, r) { band(g, w, h, 0, h, ['#01030a', '#0a1838', '#1a3a6a', '#0a1838', '#01030a']); nebula(g, w, h, r, ['rgba(140,200,255,A)', 'rgba(220,240,255,A)'], 12, 120); stars(g, w, h, r, 3000, 1); for (const dx of [-w, 0, w]) { g.save(); g.translate(760 + dx, 130); g.rotate(-0.35); const gr = g.createLinearGradient(0, 0, 360, 0); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.1, 'rgba(180,230,255,0.5)'); gr.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(360, -40); g.lineTo(360, 40); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore(); } } },
  { id: 'maw', name: "GLUTTON'S MAW", deep: '#10021e', mid: '#4a1470', hi: '#c05aff', crest: '#ffd0ff',
    flow: ['#ff5ad8', '#ff8ae6', '#ffc0f2', '#ffffff', '#ffc0f2', '#ff8ae6', '#ff5ad8', '#c030b0'], spark: '#ffe0ff', grid: '#ff5ad8', fog: '#1a0428', fogZ: 46, seed: 51, rim: '#ff9af0',
    sky(g, w, h, r) { band(g, w, h, 0, h, ['#000000', '#0a0218', '#1a0430', '#0a0218', '#000000']); for (const dx of [-w, 0, w]) { g.save(); g.translate(512 + dx, 200); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(${200 + k * 4},${80 + k * 8},255,${0.05 + k * 0.012})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 230 - k * 13, 70 - k * 4, 0, 0, Math.PI * 2); g.stroke(); } g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.restore(); } nebula(g, w, h, r, ['rgba(255,80,200,A)', 'rgba(120,60,255,A)'], 10, 140); stars(g, w, h, r, 1800, 1); } },
];

/* ---------------- the courses ----------------
   A section: n units; yaw / pitch per unit in degrees (+ turns right / climbs); lip in degrees (105 a half-pipe, 130 a
   steep wall, 180+ a barrel: the wave closed over). `ease` softens a turn's start. A pattern lays things along it. */
const SEC = (n, yaw, pitch, lip, more) => Object.assign({ n, yaw: yaw || 0, pitch: pitch || 0, lip: lip || 105 }, more || {});
const COURSES = [
  // 1 AURORA BAY: gentle swells and wide turns, one short barrel in the middle and one at the end
  [SEC(60), SEC(120, 0.4), SEC(100, -0.6, 0.2), SEC(80, 0, -0.3), SEC(140, 0.7, 0, 110), SEC(60, 0, 0, 150), SEC(90, 0.2, 0, 190, { tag: 'barrel' }), SEC(60, 0, 0, 110), SEC(160, -0.8, 0.3), SEC(120, 0.5, -0.4), SEC(140, -0.3), SEC(120, 0.9, 0.2, 115), SEC(80, 0, 0, 150), SEC(140, 0.3, 0, 195, { tag: 'barrel' }), SEC(120, 0, 0, 105)],
  // 2 RING ROAD: longer, faster, a slalom of turns, two barrels
  [SEC(60), SEC(100, 0.9), SEC(100, -0.9), SEC(100, 0.9, 0.3), SEC(100, -0.9, -0.3), SEC(80, 0, 0, 140), SEC(120, 0.5, 0, 200, { tag: 'barrel' }), SEC(80, 0, 0, 110), SEC(160, -0.4, 0.5), SEC(120, 0.6, -0.5), SEC(140, -1.0), SEC(80, 0, 0, 150), SEC(140, -0.4, 0, 200, { tag: 'barrel' }), SEC(100, 0.8, 0, 110), SEC(140, 0, 0.2, 105), SEC(120, 0, 0, 105)],
  // 3 SOLAR FLARE: steep walls, flares sweep the pipe
  [SEC(60, 0, 0, 115), SEC(120, 0.6, 0, 125), SEC(120, -0.6, 0.3, 125), SEC(100, 0.3, -0.2, 140), SEC(120, 0.8, 0, 200, { tag: 'barrel' }), SEC(100, 0, 0, 120), SEC(160, -0.9, 0.2, 125), SEC(140, 0.7, -0.4, 125), SEC(80, 0, 0, 150), SEC(160, -0.5, 0, 205, { tag: 'barrel' }), SEC(120, 0.4, 0.3, 120), SEC(140, -0.6, -0.3, 125), SEC(120, 0, 0, 115)],
  // 4 COMET TRAIL: icy, long sweeping turns and dips, the longest barrel
  [SEC(60), SEC(140, 1.0, 0.2), SEC(120, -0.5, -0.5), SEC(120, 0.5, 0.5), SEC(100, 0, 0, 150), SEC(200, 0.7, 0.2, 210, { tag: 'barrel' }), SEC(100, 0, 0, 110), SEC(160, -1.1, 0), SEC(140, 0.9, 0.3), SEC(120, -0.4, -0.5, 120), SEC(80, 0, 0, 160), SEC(160, -0.6, 0, 205, { tag: 'barrel' }), SEC(140, 0, 0, 105)],
  // 5 GLUTTON'S MAW: barrels that open and close, then the boss in his throat (an endless barrel)
  [SEC(60, 0, 0, 120), SEC(100, 0.7, 0, 160), SEC(100, -0.7, 0, 200, { tag: 'barrel' }), SEC(80, 0, 0, 130), SEC(120, 0.9, 0.3, 125), SEC(100, -0.5, -0.3, 180), SEC(140, 0.5, 0, 210, { tag: 'barrel' }), SEC(100, -0.8, 0, 130), SEC(120, 0.6, 0.4, 125), SEC(100, 0, -0.4, 170), SEC(480, 0.25, 0, 128, { tag: 'boss', lip0: 140 })],
];
// time: the clock at the start and what each checkpoint gives (seconds); the gates stand at these fractions of the course
const CLOCK = [   // (2026-12-15: the autopilot rides a wave in 60–70 s with every gate; the clock leaves it about 8 s, a wipe-out costs 1–2 s)
  { start: 32, gates: [[0.33, 23], [0.66, 23]], v: 0.3 },
  { start: 31, gates: [[0.3, 23], [0.62, 23]], v: 0.33 },
  { start: 29, gates: [[0.3, 21], [0.62, 21]], v: 0.34 },
  { start: 29, gates: [[0.3, 20], [0.62, 20]], v: 0.35 },
  { start: 44, gates: [[0.35, 35]], v: 0.35 },   // 40 → 44 (2026-12-15, the easier lever)
];

/* ---------------- the furniture ----------------
   things: { k: 'shard' | 'rock' | 'jelly' | 'hoop' | 'gate' | 'flare' | 'crystal', s (along), a (angle round the pipe),
   h (height off the wall, for what floats), extra }. Laid by patterns along each section by its kind. */
function furnish(si, C) {
  const r = T.rnd(1000 + si * 77), out = [];
  const add = o => out.push(o);
  const len = C.N;
  let s = 70;
  const lipAt = x => T.lipAt(C, x);
  const pick = arr => arr[(r() * arr.length) | 0];
  while (s < len - 40) {
    const lip = lipAt(s), barrel = lip > Math.PI * 0.95, tag = C.TAG[Math.floor(s)];
    if (tag === 'boss') break;
    const kind = barrel ? pick(['spiral', 'spiral', 'ring', 'line']) : pick(['line', 'arcL', 'arcR', 'zig', 'lipL', 'lipR', 'line', 'zig']);
    if (kind === 'line') { const a = (r() - 0.5) * 0.9; for (let k = 0; k < 8; k++) add({ k: 'shard', s: s + k * 2.2, a }); s += 22; }
    else if (kind === 'zig') { for (let k = 0; k < 10; k++) add({ k: 'shard', s: s + k * 2.2, a: Math.sin(k * 0.6) * 0.9 }); s += 26; }
    else if (kind === 'arcL' || kind === 'arcR') { const sg = kind === 'arcL' ? -1 : 1; for (let k = 0; k < 9; k++) add({ k: 'shard', s: s + k * 2, a: sg * Math.sin(k / 8 * Math.PI) * (lip - 0.2) }); s += 22; }
    else if (kind === 'lipL' || kind === 'lipR') {
      // a hoop over the lip: air up through it
      const sg = kind === 'lipL' ? -1 : 1; add({ k: 'hoop', s: s + 10, a: sg * lip, h: 0.55 + r() * 0.35 });
      for (let k = 0; k < 4; k++) add({ k: 'shard', s: s + 2 + k * 2, a: sg * (lip - 0.5 + k * 0.1) });
      s += 26;
    }
    else if (kind === 'spiral') { const sg = r() < 0.5 ? -1 : 1; for (let k = 0; k < 16; k++) add({ k: 'shard', s: s + k * 2, a: sg * k * 0.38 }); s += 36; }
    else if (kind === 'ring') { for (let k = 0; k < 10; k++) add({ k: 'shard', s: s + 6, a: (k / 10) * Math.PI * 2 - Math.PI }); s += 20; }
    // the dangers: from stage 1 a few rocks, more later; jellies from stage 2 over the lips; flares on 3; crystals on 4
    const busy = 0.25 + si * 0.12;
    if (r() < busy) { add({ k: si === 3 ? 'crystal' : 'rock', s: s + 6, a: (r() - 0.5) * 1.6 }); s += 10; }
    if (si >= 1 && !barrel && r() < 0.18 + si * 0.06) { const sg = r() < 0.5 ? -1 : 1; add({ k: 'jelly', s: s + 8, a: sg * (lip - 0.25), h: 0.35 + r() * 0.3 }); s += 12; }
    if (si === 2 && r() < 0.3) { add({ k: 'flare', s: s + 30, a: (r() - 0.5) * 2.4, w: 0.9 }); s += 10; }
    s += 8 + r() * 14;
  }
  // the checkpoints
  CLOCK[si].gates.forEach(([q, add2]) => out.push({ k: 'gate', s: Math.round(len * q), sec: add2 }));
  out.push({ k: 'goal', s: COURSES[si].reduce((a, x) => a + x.n, 0) - (si === 4 ? 0 : 30) });
  out.sort((a, b) => a.s - b.s);
  out.forEach((o, i) => { o.i = i; });
  return out;
}


/* ---------------- TRAINING: seven short lessons on a calm bay (the look of wave 1), each with one thing to do ----------------
   goal: air (over the lip once) · spin · flip · grab (a trick of that kind landed square) · combo (three tricks in one
   combo) · boost (a rock smashed with the METEOR BOOST: the gauge starts full) · gates (two checkpoint gates passed). A
   lesson that reaches its end without being done starts again. */
const TSEC = [SEC(40), SEC(140, 0.3), SEC(140, -0.3), SEC(140, 0.3), SEC(140, -0.3), SEC(140, 0.2), SEC(60)];
const TLEN = TSEC.reduce((a, x) => a + x.n, 0);
function tutThings(kind) {
  const out = [];
  for (let s = 60; s < TLEN - 60; s += 50) for (let k = 0; k < 6; k++) out.push({ k: 'shard', s: s + k * 2.2, a: Math.sin(s * 0.1) * 0.8 });
  if (kind === 'boost') for (let s = 110; s < TLEN - 60; s += 70) out.push({ k: 'rock', s, a: 0 }, { k: 'rock', s: s + 0.5, a: 0.5 }, { k: 'rock', s: s + 1, a: -0.5 });
  if (kind === 'gates') { out.push({ k: 'gate', s: 260, sec: 10 }, { k: 'gate', s: 520, sec: 10 }); }
  out.push({ k: 'goal', s: TLEN - 30 });
  out.sort((a, b) => a.s - b.s); out.forEach((o, i) => { o.i = i; });
  return out;
}
const TUT = ['air', 'spin', 'flip', 'grab', 'combo', 'boost', 'gates'].map((goal, i) => ({ i: 0, key: 'tt' + (i + 1), goal, look: LOOKS[0], secs: TSEC, clock: { start: 99, gates: [], v: 0.28 }, music: 'st1', things: tutThings(goal), gauge: goal === 'boost' ? 100 : 0 }));

const STAGES = COURSES.map((secs, i) => ({ i, look: LOOKS[i], secs, clock: CLOCK[i], music: 'st' + (i + 1), boss: i === 4 }));
window.MeteorStages = { STAGES, LOOKS, furnish };
window.MeteorTutorial = TUT;
})();
