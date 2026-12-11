/* DEEP SONAR — the cabinet's printed parts that are drawn so far: the marquee, the side art and the printed logo (the
   cabinet's front shows it). The instruction cards and the control panel are still the hall's plain ones. Everything is
   painted in code (no pictures to wait for), in the game's colours: the attack sub PEARL, the IRON TIDE's machines and the
   five depths of claude/bitbox-sonar-spec.md §6. Registered as BB_CABS.sonar (app.js takes a game's cab from there when
   the game itself has none). こあ 2026-12-11「Deep〜は丸ごと作り替える」. */
(function () {
'use strict';
const INK = '#06121f';
const CAB = { lang: 'ja', ready: true, onReady: null };
const FONT = "'Arial Black', 'Helvetica Neue', system-ui, sans-serif";

/* ---------------- pieces ---------------- */
// the attack sub PEARL, nose to the right, centred at (x, y), length L
function sub(g, x, y, L, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); const s = L / 100;
  g.lineJoin = 'round'; g.lineWidth = 3.2 * s; g.strokeStyle = INK;
  // the light cone ahead
  { const gr = g.createRadialGradient(46 * s, 2 * s, 0, 46 * s, 2 * s, 160 * s); gr.addColorStop(0, 'rgba(255,250,200,.55)'); gr.addColorStop(1, 'rgba(255,250,200,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.moveTo(46 * s, 2 * s); g.lineTo(200 * s, -40 * s); g.lineTo(200 * s, 52 * s); g.closePath(); g.fill(); g.restore(); }
  // propeller and its guard
  g.fillStyle = '#2b3a4e'; g.beginPath(); g.ellipse(-50 * s, 0, 5 * s, 14 * s, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#c9d4e0'; for (const a of [-0.9, 0.9]) { g.beginPath(); g.ellipse(-54 * s, a * 7 * s, 3 * s, 7 * s, a, 0, 7); g.fill(); g.stroke(); }
  // tail fins
  g.fillStyle = '#e0a21a'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-30 * s, d * 6 * s); g.lineTo(-48 * s, d * 20 * s); g.lineTo(-40 * s, d * 4 * s); g.closePath(); g.fill(); g.stroke(); }
  // hull
  const gr = g.createLinearGradient(0, -16 * s, 0, 16 * s); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.45, '#ffc22e'); gr.addColorStop(1, '#c98a10');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-44 * s, -8 * s); g.bezierCurveTo(-30 * s, -18 * s, 30 * s, -18 * s, 46 * s, -4 * s); g.bezierCurveTo(52 * s, 2 * s, 46 * s, 12 * s, 30 * s, 15 * s); g.bezierCurveTo(0, 18 * s, -36 * s, 14 * s, -44 * s, 6 * s); g.closePath(); g.fill(); g.stroke();
  // a stripe and the hull plates
  g.fillStyle = '#ff4b3a'; g.beginPath(); g.moveTo(-40 * s, 2 * s); g.lineTo(40 * s, 2 * s); g.lineTo(38 * s, 6 * s); g.lineTo(-40 * s, 6 * s); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(6,18,31,.35)'; g.lineWidth = 1.2 * s; for (const px of [-20, 0, 20]) { g.beginPath(); g.moveTo(px * s, -15 * s); g.lineTo(px * s, 15 * s); g.stroke(); }
  // the tower with its periscope
  g.strokeStyle = INK; g.lineWidth = 3 * s; g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(-10 * s, -14 * s); g.lineTo(-6 * s, -26 * s); g.lineTo(14 * s, -26 * s); g.lineTo(20 * s, -14 * s); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(4 * s, -26 * s); g.lineTo(4 * s, -36 * s); g.lineTo(11 * s, -36 * s); g.stroke();
  // the viewport
  g.fillStyle = '#7ef3ff'; g.beginPath(); g.ellipse(32 * s, -4 * s, 7 * s, 6 * s, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30 * s, -6 * s, 2 * s, 0, 7); g.fill();
  // the lamp
  g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(46 * s, 2 * s, 3 * s, 0, 7); g.fill(); g.stroke();
  g.restore();
}
// a moored mine: a spiked ball on its chain
function mine(g, x, y, r, chainTo) {
  g.save(); g.strokeStyle = 'rgba(10,20,30,.85)'; g.lineWidth = r * 0.12; g.setLineDash([r * 0.2, r * 0.12]); g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, chainTo); g.stroke(); g.setLineDash([]);
  g.lineWidth = r * 0.14; g.strokeStyle = INK;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); g.stroke(); g.fillStyle = '#5a6a78'; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, r * 0.13, 0, 7); g.fill(); }
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#8a9aaa'); gr.addColorStop(1, '#2a3440'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ff3048'; g.beginPath(); g.arc(x, y - r * 0.2, r * 0.18, 0, 7); g.fill();
  const BB = window.BBArt; if (BB) BB.glow(g, x, y - r * 0.2, r * 0.9, 'rgba(255,48,72,.7)');
  g.restore();
}
// a glowing jelly
function jelly(g, x, y, r, col) {
  const BB = window.BBArt; if (BB) BB.glow(g, x, y, r * 3, col.replace(')', ',.45)').replace('rgb', 'rgba'));
  g.save(); g.strokeStyle = col; g.lineWidth = r * 0.08; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const tx = x + (i - 2.5) * r * 0.3; g.beginPath(); g.moveTo(tx, y + r * 0.2); g.bezierCurveTo(tx - r * 0.3, y + r * 1.2, tx + r * 0.3, y + r * 1.8, tx - r * 0.1, y + r * 2.6); g.stroke(); }
  const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.4, x - r, y); g.fill();
  g.restore();
}
// the walker DREADCLAW in silhouette, two red camera eyes
function dreadclaw(g, x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = '#0a1422'; g.strokeStyle = '#1e3a52'; g.lineWidth = s * 0.02;
  // legs
  for (const d of [-1, 1]) for (const k of [0.3, 0.7]) { g.beginPath(); g.moveTo(d * s * 0.2, 0); g.lineTo(d * s * (0.45 + k * 0.2), -s * 0.12); g.lineTo(d * s * (0.55 + k * 0.25), s * 0.38); g.lineTo(d * s * (0.5 + k * 0.25), s * 0.38); g.lineTo(d * s * (0.42 + k * 0.2), -s * 0.06); g.lineTo(d * s * 0.15, s * 0.06); g.closePath(); g.fill(); g.stroke(); }
  // body and claws
  g.beginPath(); g.ellipse(0, 0, s * 0.34, s * 0.18, 0, 0, 7); g.fill(); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * s * 0.25, -s * 0.05); g.quadraticCurveTo(d * s * 0.5, -s * 0.35, d * s * 0.3, -s * 0.5); g.lineTo(d * s * 0.36, -s * 0.36); g.lineTo(d * s * 0.2, -s * 0.42); g.quadraticCurveTo(d * s * 0.38, -s * 0.28, d * s * 0.16, -s * 0.08); g.fill(); g.stroke(); }
  // periscope cameras
  for (const d of [-1, 1]) { g.fillRect(d * s * 0.08 - s * 0.015, -s * 0.34, s * 0.03, s * 0.2); g.beginPath(); g.arc(d * s * 0.08, -s * 0.34, s * 0.05, 0, 7); g.fill(); g.fillStyle = '#ff2a3a'; g.beginPath(); g.arc(d * s * 0.08, -s * 0.34, s * 0.025, 0, 7); g.fill(); g.fillStyle = '#0a1422';
    if (window.BBArt) window.BBArt.glow(g, d * s * 0.08, -s * 0.34, s * 0.14, 'rgba(255,42,58,.9)'); }
  g.restore();
}
// the printed logo: DEEP over SONAR, heavy and wide, steel-blue to aqua with an ink rim, sonar rings behind
function logo(g, cx, cy, maxW, size) {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let sz = size; const fit = () => { g.font = `900 ${sz}px ${FONT}`; return g.measureText('SONAR').width * 1.12; }; while (fit() > maxW && sz > 8) sz -= 1;
  // rings
  g.strokeStyle = 'rgba(126,243,255,.55)'; for (let i = 1; i <= 3; i++) { g.lineWidth = sz * 0.04; g.beginPath(); g.ellipse(cx, cy, sz * (1.1 + i * 0.45), sz * (0.55 + i * 0.25), 0, 0, 7); g.stroke(); }
  const word = (t, y, z, grad) => { g.font = `900 ${z}px ${FONT}`; g.save(); g.translate(cx, y); g.scale(1.12, 1);
    g.strokeStyle = INK; g.lineWidth = z * 0.26; g.strokeText(t, 0, z * 0.06); g.strokeText(t, 0, 0);
    g.strokeStyle = '#ffffff'; g.lineWidth = z * 0.1; g.strokeText(t, 0, 0);
    const gr = g.createLinearGradient(0, -z * 0.5, 0, z * 0.5); grad.forEach(([k, c]) => gr.addColorStop(k, c)); g.fillStyle = gr; g.fillText(t, 0, 0);
    g.restore(); };
  word('DEEP', cy - sz * 0.5, sz * 0.62, [[0, '#ffe58a'], [1, '#ffb21e']]);
  word('SONAR', cy + sz * 0.32, sz, [[0, '#e6fdff'], [0.45, '#7ef3ff'], [0.55, '#1a7ad0'], [1, '#0b3a8a']]);
  g.restore(); return sz;
}

/* ---------------- the side: a depth chart from the surface to the abyss ---------------- */
const STAGES = [['WRECK SHELF', 0], ['MINE FOREST', 300], ['PIPELINE TRENCH', 900], ['IRON TIDE BASE', 2000], ['THE ABYSS', 4000]];
function side(g, w, h) {
  const K = window.BBArt; if (!K) return;
  K.vgrad(g, 0, 0, w, h, [[0, '#2ab6d8'], [0.08, '#137aa8'], [0.3, '#0b3f78'], [0.55, '#07224a'], [0.78, '#040f26'], [1, '#010409']]);
  // the surface: a bright rippling band, light shafts slanting down
  { g.save(); g.globalCompositeOperation = 'lighter'; const r = K.rnd(3);
    for (let i = 0; i < 9; i++) { const x = r() * w * 1.2 - w * 0.1, bw = w * (0.04 + r() * 0.08); const gr = g.createLinearGradient(0, 0, 0, h * 0.45); gr.addColorStop(0, 'rgba(200,250,255,.28)'); gr.addColorStop(1, 'rgba(200,250,255,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + bw, 0); g.lineTo(x + bw + w * 0.35, h * 0.45); g.lineTo(x + w * 0.3, h * 0.45); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = 'rgba(230,255,255,.55)'; for (let i = 0; i < 26; i++) { const x = (i * 37) % w, y = h * (0.006 + (i % 3) * 0.006); g.beginPath(); g.ellipse(x, y, w * 0.05, h * 0.002, 0, 0, 7); g.fill(); } }
  // the wreck of a battleship lying on the shelf
  { g.save(); g.fillStyle = 'rgba(4,30,56,.85)'; g.translate(w * 0.35, h * 0.2); g.rotate(-0.22);
    g.beginPath(); g.moveTo(-w * 0.55, 0); g.lineTo(w * 0.5, -h * 0.01); g.lineTo(w * 0.6, -h * 0.045); g.lineTo(w * 0.45, h * 0.035); g.lineTo(-w * 0.5, h * 0.04); g.closePath(); g.fill();
    g.fillRect(-w * 0.2, -h * 0.04, w * 0.25, h * 0.04); g.fillRect(-w * 0.1, -h * 0.07, w * 0.08, h * 0.03); g.fillRect(w * 0.1, -h * 0.035, w * 0.18, h * 0.012); g.fillRect(-w * 0.42, -h * 0.03, w * 0.16, h * 0.01);
    g.restore(); }
  // sonar rings rippling out from PEARL across the whole sheet, blips where they touch the enemy
  const sx = w * 0.42, sy = h * 0.3;
  { g.save(); for (let i = 1; i <= 7; i++) { g.strokeStyle = `rgba(126,243,255,${0.5 - i * 0.055})`; g.lineWidth = Math.max(1.5, w * 0.008 - i * 0.4); g.beginPath(); g.arc(sx, sy, w * 0.22 * i, 0, 7); g.stroke(); } g.restore(); }
  // the depth gauge down the back edge, the five depths marked
  { const top = h * 0.03, bot = h * 0.985, dy = d => top + (bot - top) * Math.pow(d / 6500, 0.55);
    g.save(); g.strokeStyle = 'rgba(255,194,46,.8)'; g.fillStyle = 'rgba(255,194,46,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.06, top); g.lineTo(w * 0.06, bot); g.stroke();
    for (let d = 0; d <= 6500; d += 100) { const y = dy(d), big = d % 500 === 0; g.beginPath(); g.moveTo(w * 0.06, y); g.lineTo(w * (big ? 0.1 : 0.08), y); g.lineWidth = big ? 2 : 1; g.stroke(); }
    g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const [name, d] of STAGES.concat([['', 6500]])) { const y = dy(d); g.font = `800 ${w * 0.03}px ${FONT}`; g.fillStyle = 'rgba(255,194,46,.95)'; g.fillText(d + 'M', w * 0.115, y); if (name) { g.font = `700 ${w * 0.022}px system-ui,sans-serif`; g.fillStyle = 'rgba(190,240,255,.8)'; g.fillText(name, w * 0.115, y + w * 0.035); } }
    g.restore(); }
  // the mine forest: kelp and moored mines
  { const r = K.rnd(9); g.save(); g.strokeStyle = 'rgba(20,70,60,.85)'; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const x = w * (0.15 + r() * 0.8), len = h * (0.12 + r() * 0.1), base = h * 0.56; g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(x, base); for (let k = 1; k <= 10; k++) g.lineTo(x + Math.sin(k * 0.9 + i) * w * 0.03, base - len * k / 10); g.stroke(); }
    g.restore();
    mine(g, w * 0.24, h * 0.42, w * 0.06, h * 0.56); mine(g, w * 0.7, h * 0.47, w * 0.05, h * 0.56); mine(g, w * 0.86, h * 0.38, w * 0.04, h * 0.56); }
  // PEARL itself, diving
  sub(g, sx, sy, w * 0.72, 0.18);
  // a shoal of darts
  { g.save(); g.fillStyle = '#9fb0c0'; g.strokeStyle = INK; g.lineWidth = 1.5; const r = K.rnd(4); for (let i = 0; i < 6; i++) { const x = w * (0.55 + r() * 0.35), y = h * (0.13 + r() * 0.06); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.06, y - h * 0.003); g.lineTo(x + w * 0.065, y + h * 0.003); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff3048'; g.fillRect(x + w * 0.05, y - 1, 3, 2); g.fillStyle = '#9fb0c0'; } g.restore(); }
  // the title on the sea floor of the trench
  logo(g, w * 0.53, h * 0.615, w * 0.82, w * 0.2);
  // pipelines and the IRON TIDE base wall, warning stripes and red windows
  { const y0 = h * 0.7; g.save(); g.fillStyle = '#0a1a2c'; g.fillRect(0, y0, w, h * 0.12);
    g.save(); g.beginPath(); g.rect(0, y0, w, h * 0.012); g.clip(); for (let x = -40; x < w + 40; x += 22) { g.fillStyle = '#ffc22e'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 11, y0); g.lineTo(x + 11 + 14, y0 + h * 0.012); g.lineTo(x + 14, y0 + h * 0.012); g.closePath(); g.fill(); } g.restore();
    for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.16), y = y0 + h * 0.03; g.fillStyle = '#ff3048'; g.fillRect(x, y, w * 0.07, h * 0.012); K.glow(g, x + w * 0.035, y + h * 0.006, w * 0.08, 'rgba(255,48,72,.5)'); }
    g.strokeStyle = '#2a4a66'; g.lineWidth = w * 0.025; for (const yy of [y0 + h * 0.07, y0 + h * 0.09]) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    g.restore(); }
  dreadclaw(g, w * 0.5, h * 0.77, w * 0.75);
  // the abyss: great bones, glowing jellies, a gulper's eyes
  { g.save(); g.strokeStyle = 'rgba(190,200,210,.22)'; g.lineCap = 'round';
    g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(-w * 0.1, h * 0.93); g.quadraticCurveTo(w * 0.5, h * 0.88, w * 1.1, h * 0.95); g.stroke();
    for (let i = 0; i < 6; i++) { const x = w * (0.05 + i * 0.18); g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(x, h * 0.905 + Math.abs(i - 2.5) * h * 0.004); g.quadraticCurveTo(x + w * 0.1, h * 0.85, x + w * 0.02, h * 0.82); g.stroke(); }
    g.restore(); }
  jelly(g, w * 0.22, h * 0.86, w * 0.07, 'rgb(150,120,255)'); jelly(g, w * 0.8, h * 0.9, w * 0.05, 'rgb(90,255,200)'); jelly(g, w * 0.62, h * 0.835, w * 0.035, 'rgb(255,120,200)');
  for (const [x, y] of [[0.42, 0.965], [0.47, 0.962]]) { K.glow(g, w * x, h * y, w * 0.04, 'rgba(255,240,120,.9)'); g.fillStyle = '#fff8c0'; g.beginPath(); g.arc(w * x, h * y, w * 0.008, 0, 7); g.fill(); }
  // marine snow over everything
  { const r = K.rnd(31); g.fillStyle = 'rgba(220,240,255,.5)'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  K.halftone(g, 0, h * 0.5, w, h * 0.5, w * 0.03, 'rgba(126,243,255,.08)', (x, y) => 1 - (y - h * 0.5) / (h * 0.5));
  K.vignette(g, w, h, 0.4);
  K.grain(g, w, h, 5000, 0.05, 41);
}

/* ---------------- the marquee: PEARL pinging across a dark sea, the title in its rings ---------------- */
function marquee(g, w, h) {
  const K = window.BBArt;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e5a8e'); gr.addColorStop(0.5, '#072a58'); gr.addColorStop(1, '#020a1c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (K) {
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = w * (i / 6), g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(200,250,255,.18)'); g2.addColorStop(1, 'rgba(200,250,255,0)'); g.fillStyle = g2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.04, 0); g.lineTo(x + w * 0.12, h); g.lineTo(x + w * 0.07, h); g.closePath(); g.fill(); } g.restore();
    g.save(); for (let i = 1; i <= 6; i++) { g.strokeStyle = `rgba(126,243,255,${0.45 - i * 0.06})`; g.lineWidth = 3; g.beginPath(); g.arc(w * 0.17, h * 0.55, h * 0.3 * i, 0, 7); g.stroke(); } g.restore();
  }
  sub(g, w * 0.17, h * 0.55, h * 1.1, -0.05);
  mine(g, w * 0.82, h * 0.42, h * 0.13, h * 1.1); mine(g, w * 0.93, h * 0.62, h * 0.09, h * 1.1);
  if (K) { jelly(g, w * 0.72, h * 0.62, h * 0.07, 'rgb(150,120,255)'); K.stars(g, 0, 0, w, h, 90, 3, 'rgba(220,240,255,.8)'); }
  logo(g, w * 0.5, h * 0.52, w * 0.42, h * 0.38);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

window.SONAR_CAB = Object.assign(CAB, { marquee, side, logo });
(window.BB_CABS = window.BB_CABS || {}).sonar = CAB;
})();
