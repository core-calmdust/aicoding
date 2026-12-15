/* METEOR SURF — the screens round the play (claude/bitbox-meteor-spec.md §4): the title on the rolling wave, the cast,
   the best surfers, the demo, the wave's title card, READY / SURF!, the clear tally, TIME UP, CONTINUE?, GAME OVER, the
   name entry, the opening and the ending, and Don Glutton himself in his throat. The text on these screens is arcade
   English in every language (the training's lines follow the language: game.js tutLines).
   The big letters are the arcade font's dots, made once into little pictures with a gradient, an outline and a shadow
   (fancy()); the 3D people are the same solids as in play (models.js), lit and outlined by actor.js. */
(function () {
'use strict';
const G = window.MeteorGame; if (!G) return;
const { D, IN } = BB;
const R = window.MeteorRender, A = window.MeteorActor, Mo = window.MeteorModels, ST = window.MeteorStages, T = window.MeteorTube;
const SW = 640, SH = 480, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = q => { q = clamp(q, 0, 1); return 1 - (1 - q) ** 3; };
const back = q => { q = clamp(q, 0, 1); const c = 1.70158; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; };

/* ---------------- big letters ---------------- */
// fancy(str, s, o): the arcade font at s dots a dot, filled top→bottom with o.fill (2–4 colours), a gloss over the top
// third, an outline o.ol (o.w dots), an outer outline o.ol2, a drop shadow o.sh (o.sd dots down-right). Kept per look.
const FC = new Map();
function fancy(str, s, o) {
  str = String(str).toUpperCase();
  const key = str + '|' + s + '|' + JSON.stringify(o);
  let c = FC.get(key); if (c) return c;
  if (FC.size > 120) FC.clear();
  const w1 = o.w == null ? Math.max(2, Math.round(s * 0.5)) : o.w, w2 = o.ol2 ? Math.max(2, Math.round(s * 0.4)) : 0, sd = o.sd == null ? Math.round(s * 0.7) : o.sd;
  const pad = w1 + w2 + 2, tw = str.length * 8 * s - s, th = 9 * s;
  const W = tw + pad * 2 + sd, H = th + pad * 2 + sd + 2 * s;
  // the mask
  const m = BB.cv(W, H), mg = m.getContext('2d'); mg.fillStyle = '#fff';
  let x = pad; const y0 = pad + 2 * s;
  for (const ch of str) { const f = BB.FONT[ch]; if (f) { const n = f.length / 7, t = n === 10 ? -2 : 0; for (let r = 0; r < n; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') mg.fillRect(x + q * s, y0 + (r + t) * s, s, s); } x += 8 * s; }
  const tint = (col) => { const t2 = BB.cv(W, H), g2 = t2.getContext('2d'); g2.drawImage(m, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = col; g2.fillRect(0, 0, W, H); return t2; };
  c = BB.cv(W, H); const g = c.getContext('2d');
  const ring = (cv, r, dx, dy) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + r) g.drawImage(cv, xx + dx, yy + dy); };
  if (o.sh) ring(tint(o.sh), w1 + w2, sd, sd);
  if (o.ol2) ring(tint(o.ol2), w1 + w2, 0, 0);
  if (o.ol) ring(tint(o.ol), w1, 0, 0);
  // the fill
  const f = BB.cv(W, H), fg = f.getContext('2d'), gr = fg.createLinearGradient(0, y0, 0, y0 + 7 * s);
  const cols = o.fill || ['#ffffff', '#cccccc'];
  cols.forEach((cc, i) => gr.addColorStop(i / (cols.length - 1), cc));
  fg.fillStyle = gr; fg.fillRect(0, 0, W, H);
  if (o.gloss !== false) { fg.fillStyle = 'rgba(255,255,255,0.28)'; fg.fillRect(0, y0, W, Math.round(2.4 * s)); fg.fillStyle = 'rgba(255,255,255,0.5)'; fg.fillRect(0, y0, W, Math.max(1, Math.round(s * 0.35))); }
  fg.globalCompositeOperation = 'destination-in'; fg.drawImage(m, 0, 0);
  g.drawImage(f, 0, 0);
  c.ox = pad; c.oy = y0; c.tw = tw;
  FC.set(key, c); return c;
}
// draw it: x by o.a ('c' centre, 'r' right, else left edge of the letters), y the top of the letters
function ftext(str, x, y, s, o, extra) {
  const c = fancy(str, s, o), a = (extra && extra.a) || 'c', g = D.g;
  const lx = a === 'c' ? x - c.tw / 2 : a === 'r' ? x - c.tw : x;
  if (extra && (extra.k != null || extra.al != null || extra.rot)) {
    const k = extra.k == null ? 1 : extra.k;
    g.save(); g.globalAlpha = extra.al == null ? 1 : clamp(extra.al, 0, 1); g.translate(lx + c.tw / 2, y + 3.5 * s); if (extra.rot) g.rotate(extra.rot); g.scale(k, k);
    g.drawImage(c, -c.tw / 2 - c.ox, -3.5 * s - c.oy); g.restore();
  } else g.drawImage(c, Math.round(lx - c.ox), Math.round(y - c.oy));
  return c.tw;
}
const STY = {
  pink: { fill: ['#fff0fa', '#ff9ad6', '#ff4d9d', '#c02a7a'], ol: '#3a0a40', sh: '#0a0420' },
  gold: { fill: ['#fffbe0', '#ffe46a', '#ffb02a', '#e07010'], ol: '#4a1a00', sh: '#0a0420' },
  cyan: { fill: ['#ffffff', '#b8fbff', '#3fe0ff', '#1a8ad0'], ol: '#0a2050', sh: '#02061a' },
  white: { fill: ['#ffffff', '#ffffff', '#d8e0ff'], ol: '#141a40', sh: '#02061a' },
  red: { fill: ['#fff0f0', '#ff8a8a', '#ff3a4a', '#b01030'], ol: '#3a0010', sh: '#0a0010' },
  violet: { fill: ['#ffffff', '#e2c8ff', '#b07aff', '#6a3ad0'], ol: '#1a0840', sh: '#05010f' },
};
const sty = (b, o) => Object.assign({}, STY[b], o);

/* ---------------- backdrops ---------------- */
// a starfield with nebulae (for the cast, the story, the entry), made once as dots for the renderer's picture
let SKY = null;
function skyDots() {
  if (SKY) return SKY;
  const c = BB.cv(SW, SH), g = c.getContext('2d'), r = T.rnd(77);
  const gr = g.createLinearGradient(0, 0, 0, SH); gr.addColorStop(0, '#05030f'); gr.addColorStop(0.55, '#140a34'); gr.addColorStop(1, '#2a0e40'); g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
  for (const [x, y, rad, col] of [[140, 120, 220, 'rgba(255,90,200,0.16)'], [520, 300, 260, 'rgba(70,160,255,0.14)'], [330, 420, 240, 'rgba(160,90,255,0.16)']]) { const n = g.createRadialGradient(x, y, 0, x, y, rad); n.addColorStop(0, col); n.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = n; g.fillRect(0, 0, SW, SH); }
  for (let i = 0; i < 900; i++) { const b = r(); g.fillStyle = `rgba(255,${235 + r() * 20 | 0},${210 + r() * 45 | 0},${0.2 + b * 0.8})`; g.fillRect(r() * SW | 0, r() * SH | 0, b > 0.97 ? 2 : 1, b > 0.97 ? 2 : 1); }
  SKY = new Uint32Array(g.getImageData(0, 0, SW, SH).data.buffer.slice(0));
  return SKY;
}
// the renderer's picture cleared to the starfield, the depth far: for people drawn on their own
function studio(view) {
  R.begin(view, (G.L && G.L.look) || ST.LOOKS[0], {});
  R.U32.set(skyDots()); R.ZB.fill(1e9);
  A.begin('#ffb0f0', 0.5);
}
// a frame in the camera's space: at p, turned by yaw (about up) and tilt (about across), scale k
const frame = (p, yaw, tilt, k) => ({ m: A.M3.mul(A.M3.ry(yaw), A.M3.rx(tilt || 0)), p, k: k || 1 });
const camView = () => G.L ? G.view() : { C: null };

// the wave behind the title and the scores: the attract's ride. The hall's cabinets beside the one played run their
// attract too (BB.still while it draws them): there the 3D wave is drawn again only every few frames and the last one
// reused — what shows on a cabinet seen from across the hall does not need sixty a second
const STILL = { c: null, t: -99 };
function rideBack(ctx, hud) {
  const S = G.S;
  if (!S.P || !G.ensure()) { ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, SW, SH); return; }
  if (BB.still) {
    if (!STILL.c) STILL.c = BB.cv(SW, SH);
    if (Math.abs(S.t - STILL.t) >= 6) { G.drawWave(STILL.c.getContext('2d')); STILL.t = S.t; }
    ctx.drawImage(STILL.c, 0, 0);
  } else G.drawWave(ctx);
  if (hud) G.drawHud(ctx);
}
function dim(ctx, a, c) { ctx.fillStyle = c || `rgba(4,2,16,${a})`; if (c) ctx.globalAlpha = a; ctx.fillRect(0, 0, SW, SH); ctx.globalAlpha = 1; }
function vignette(ctx) {
  const g = ctx.createRadialGradient(SW / 2, SH / 2, SH * 0.35, SW / 2, SH / 2, SH * 0.85);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,0,12,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
}
// a glowing streak (a comet's tail) from (x0, y0) to its head at (x1, y1)
function streak(g, x0, y0, x1, y1, w, c, head) {
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, c); gr.addColorStop(1, '#ffffff');
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = gr; g.lineCap = 'round';
  for (const [ww, al] of [[w * 3, 0.18], [w * 1.6, 0.35], [w, 0.9]]) { g.globalAlpha = al; g.lineWidth = ww; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  if (head) { const hg = g.createRadialGradient(x1, y1, 0, x1, y1, head); hg.addColorStop(0, 'rgba(255,255,255,1)'); hg.addColorStop(0.3, c); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 1; g.fillStyle = hg; g.fillRect(x1 - head, y1 - head, head * 2, head * 2); }
  g.restore();
}
function star4(g, x, y, r, c, al) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al == null ? 1 : al; g.fillStyle = c;
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.22, y - r * 0.22); g.lineTo(x + r, y); g.lineTo(x + r * 0.22, y + r * 0.22); g.lineTo(x, y + r); g.lineTo(x - r * 0.22, y + r * 0.22); g.lineTo(x - r, y); g.lineTo(x - r * 0.22, y - r * 0.22); g.closePath(); g.fill();
  g.restore();
}

/* ---------------- the logo ---------------- */
// METEOR in hot pink to gold with a comet across its top, SURF below in cyan riding a curl of wave, Tsubu dotting it
const LOGO = { c: null };
function logoCanvas() {
  if (LOGO.c) return LOGO.c;
  const c = BB.cv(560, 230), g = c.getContext('2d'), keep = D.use(g);
  try {
    // the curl of the wave under SURF
    const wg = g.createLinearGradient(0, 120, 0, 220); wg.addColorStop(0, '#7ef6ff'); wg.addColorStop(1, '#1a4ab0');
    g.fillStyle = '#0a1a50'; g.beginPath(); g.moveTo(70, 206); g.bezierCurveTo(150, 200, 300, 222, 520, 170); g.bezierCurveTo(540, 150, 528, 124, 500, 126); g.bezierCurveTo(520, 140, 510, 160, 480, 166); g.bezierCurveTo(330, 196, 200, 180, 70, 196); g.closePath(); g.fill();
    g.fillStyle = wg; g.beginPath(); g.moveTo(74, 200); g.bezierCurveTo(150, 194, 300, 214, 514, 166); g.bezierCurveTo(530, 152, 524, 132, 504, 132); g.bezierCurveTo(514, 146, 506, 158, 480, 162); g.bezierCurveTo(330, 190, 200, 176, 74, 192); g.closePath(); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(90, 194); g.bezierCurveTo(200, 180, 330, 192, 478, 162); g.stroke();
    // the comet over METEOR
    streak(g, 20, 40, 470, 18, 5, '#ff7ad0', 22);
    // METEOR (each letter a little higher than the last, a slight tilt up), SURF
    const word = 'METEOR', s = 9;
    for (let i = 0; i < word.length; i++) { const ox = 30 + i * 72, oy = 40 - i * 3; ftext(word[i], ox, oy, s, sty('pink', { ol2: '#ffffff' }), { a: 'l' }); }
    g.save(); g.translate(130, 128); g.transform(1, 0, -0.22, 1, 0, 0);
    ftext('SURF', 0, 0, 8, sty('cyan', { ol2: '#ffffff' }), { a: 'l' });
    g.restore();
    // sparkles
    for (const [x, y, r] of [[478, 16, 14], [520, 70, 8], [36, 112, 9], [452, 120, 7]]) star4(g, x, y, r, '#fff6c0');
  } finally { D.use(keep); }
  return (LOGO.c = c);
}
G.logo = function (x, y, k) {
  const c = logoCanvas(), g = D.g; k = k || 1;
  g.drawImage(c, Math.round(x - c.width * k / 2), Math.round(y - c.height * k / 2), Math.round(c.width * k), Math.round(c.height * k));
};

/* ---------------- the attract: title → cast → best surfers → demo → … ---------------- */
const ALEN = { title: 720, cast: 1000, scores: 480, demo: 1500 };
G.stepAttract = function () {
  const S = this.S;
  if (!S.P) this.rideStart(0);
  if (S.mode !== 'cast') this.ride();
  if (S.t > ALEN[S.mode]) {
    const nx = { title: 'cast', cast: 'scores', scores: 'demo', demo: 'title' }[S.mode];
    S.mode = nx; S.t = 0;
    if (nx === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3];
    if (nx === 'demo') { this.rideStart(1 + ((S.dn = ((S.dn || 0) + 1)) % 3)); S.score = 0; }
    if (nx === 'title') this.rideStart(0);
  }
};
G.drawAttract = function (ctx) {
  const S = this.S, t = S.t, g = D.g;
  if (S.mode === 'cast') return drawCast(ctx);
  rideBack(ctx, S.mode === 'demo');
  if (S.mode === 'title') {
    vignette(ctx);
    const k = back(t / 40), bob = Math.sin(t * 0.04) * 4;
    G.logo(320, 120 + bob, 0.6 + 0.4 * k);
    // a flash over the logo now and then
    const ph = t % 300; if (ph < 30) { g.save(); g.globalCompositeOperation = 'lighter'; const x = -100 + ph * 30; const gr = g.createLinearGradient(x - 60, 0, x + 60, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(40, 20, 560, 200); g.restore(); }
    D.text('HI ' + D.num(this.hi('normal'), 8), 320, 12, '#ffd27a', { a: 'c', s: 2, sh: '#0a1030' });
    if ((t >> 5) % 2 === 0) ftext(BB.startTxt(), 320, 330, 3, STY.white);
    D.text('© 2026 CALMDUST', 320, 446, '#c8c8ff', { a: 'c', s: 2, sh: '#0a1030' });
    D.text(BB.coinTxt(), 628, 464, '#9a9ac8', { a: 'r', s: 1, sh: false });
  } else if (S.mode === 'scores') {
    dim(ctx, 0.55);
    drawBoard(ctx, S.board || 'normal', S.hl, t);
  } else if (S.mode === 'demo') {
    if ((t >> 5) % 2 === 0) ftext('DEMO PLAY', 320, 400, 3, STY.white);
    G.logo(96, 444, 0.28);
    D.text(BB.startTxt(), 628, 446, '#ffffff', { a: 'r', s: 2, sh: '#0a1030' });
  }
};
function drawBoard(ctx, board, hl, t) {
  const sc = G.scores(board);
  ftext('BEST SURFERS', 320, 34, 4, STY.gold);
  D.text(board === 'arcade' ? 'ARCADE' : board === 'easy' ? 'EASY' : 'NORMAL', 320, 82, '#7ef6ff', { a: 'c', s: 2, sh: '#0a1030' });
  const cols = ['#ffe14d', '#e0e8ff', '#ffb070'];
  sc.forEach((e, i) => {
    const y = 116 + i * 32, k = ease((t - i * 4) / 16); if (k <= 0) return;
    const x = 320 + (1 - k) * 300 * (i % 2 ? 1 : -1), me = hl && hl === e.n + e.s && (t >> 3) & 1;
    const c = me ? '#ff6fb5' : cols[i] || '#ffffff';
    if (i < 3) ftext(['1ST', '2ND', '3RD'][i], x - 200, y - 2, 2, sty(i === 0 ? 'gold' : i === 1 ? 'white' : 'pink', { sd: 1, w: 1 }), { a: 'l' });
    else D.text((i + 1) + 'TH', x - 200, y, '#9aa0d0', { s: 2, sh: '#0a1030' });
    D.text(e.n, x - 70, y, c, { s: 2, sh: '#0a1030' });
    D.text(D.num(e.s, 8), x + 200, y, c, { a: 'r', s: 2, sh: '#0a1030' });
  });
}

/* ---------------- the cast ---------------- */
const CAST = [
  { name: 'NOVA', sub: 'SURFER OF THE METEOR WAVE', l2: 'AND HER LITTLE STAR, TSUBU', c: 'pink', who: 'nova' },
  { name: 'PURURU', sub: 'SPACE JELLY', l2: 'BUMP ONE IN THE AIR: WIPEOUT!', c: 'violet', who: 'jelly' },
  { name: 'GOROGORO', sub: 'GRUMPY ROCK', l2: 'GO ROUND HIM - OR BOOST THROUGH!', c: 'gold', who: 'rock' },
  { name: 'DON GLUTTON', sub: 'THE BLACK-HOLE WHALE', l2: 'HE GULPS DOWN EVERYBODY\'S WISHES', c: 'red', who: 'boss' },
];
const PER = 250;
function drawCast(ctx) {
  const S = G.S, t = S.t, i = Math.min(CAST.length - 1, Math.floor(t / PER)), q = t - i * PER, cs = CAST[i];
  if (!G.L && S.P) G.ensure();
  if (!G.L) { ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, SW, SH); return; }
  studio(camView());
  const k = ease(q / 30), yaw = -0.6 + q * 0.006 + Math.sin(q * 0.02) * 0.15;
  person(cs.who, 170 - (1 - k) * 260, 0, yaw, q, cs.who === 'nova' ? 1.35 : 1.2);
  R.present(ctx, G.bloomK());
  // the name card: the name at the right, what it is under it; the line about it types out along the bottom
  const x = 470, y = 150, kk = back((q - 10) / 24);
  if (kk > 0) {
    const sz = Math.min(6, Math.floor(300 / (cs.name.length * 8)));
    ftext(cs.name, x, y, sz, STY[cs.c], { k: kk });
    D.text(cs.sub, Math.min(x, 628 - D.tw(cs.sub, 2) / 2), y + 70, '#ffffff', { a: 'c', s: 2, sh: '#0a1030' });
    const n = Math.max(0, Math.floor((q - 40) / 2));
    D.text(cs.l2.slice(0, n), 320 - D.tw(cs.l2, 2) / 2, 410, '#ffd27a', { s: 2, sh: '#0a1030' });
  }
  D.text('THE CAST', 24, 24, '#7ef6ff', { s: 2, sh: '#0a1030' });
  for (let j = 0; j < CAST.length; j++) D.rect(24 + j * 18, 48, 12, 4, j === i ? '#ff6fb5' : '#3a3a70');
}
// one of the cast in the studio, on the left of the screen: at screen x sx (its middle), dy up/down, turned by yaw
function person(who, sx, dy, yaw, t, big, pose) {
  const z = who === 'boss' ? 3.2 : who === 'nova' ? 0.95 : 1.1, f = R.V.f || 380;
  const x = (sx - 320) / f * z, y = (who === 'nova' ? -0.2 : who === 'boss' ? -0.1 : -0.02) + (dy || 0);
  if (who === 'nova') {
    const F = frame([x, y, z], yaw, 0.1, big);
    const P = Object.assign({ crouch: 0.35 + Math.sin(t * 0.05) * 0.1, lean: 0.1, t, look: 0.75, armF: 0.6 + Math.sin(t * 0.04) * 0.2, armB: 0.7, blink: (t % 160) < 6, mouth: 0, twist: 0.15 }, pose || {});
    Mo.nova(F, P); Mo.tsubu(F, { t, happy: 1 }); A.flush();
  } else if (who === 'jelly') { Mo.jelly(frame([x, y + Math.sin(t * 0.05) * 0.03, z], yaw, 0.15, 1.5), { t }); A.flush(); }
  else if (who === 'rock') { Mo.rock(frame([x, y, z], yaw, 0.1, 1.3), { t, ember: false }); A.flush(); }
  else if (who === 'boss') { Mo.glutton(frame([x, y, z], yaw * 0.5, 0.05, 1), { t, mouth: 0.4 + 0.4 * Math.sin(t * 0.04), look: Math.sin(t * 0.03) }); A.flush(); }
}
G.person = person; G.studio = studio; G.ftext = ftext; G.STY = STY; G.sty = sty; G.star4 = star4;

/* ---------------- a wave's title card, READY, SURF! ---------------- */
G.drawIntro = function (ctx) {
  const S = this.S, t = S.t, d = this.def(), g = D.g;
  // two bands of light sweep in, the words between them
  const k = ease(t / 24), out = t > 150 ? ease((t - 150) / 24) : 0;
  g.save(); g.globalAlpha = 0.75 * (1 - out); g.fillStyle = '#05021a'; g.fillRect(0, 150, SW, 150); g.restore();
  streak(g, -40 + (1 - k) * -600, 150, 680 * k, 150, 3, '#ff7ad0', 10);
  streak(g, 680 - (1 - k) * -600, 300, -40 + (1 - k) * 700, 300, 3, '#7ef6ff', 10);
  if (t < 10 || out >= 1) return;
  const fin = d.boss;
  ftext(fin ? 'FINAL WAVE' : 'WAVE ' + (S.stage + 1), 320 - out * 700, 170, 6, fin ? STY.red : STY.gold);
  ftext(d.look.name, 320 + out * 700, 240, 4, STY.cyan, { al: clamp((t - 20) / 14, 0, 1) });
  if (S.round > 1) D.text('ROUND ' + S.round, 320, 132, '#ffffff', { a: 'c', s: 2, sh: '#0a1030' });
  if (t > 60) D.text('TIME ' + Math.ceil(S.time / 60), 320, 316, '#ffe14d', { a: 'c', s: 2, sh: '#0a1030' });
};
G.drawReady = function (ctx) {
  const S = this.S, t = S.t;
  if (S.tut) { drawTutCard(ctx, t); return; }
  if (t < 46) ftext('READY', 320, 190, 6, STY.white, { k: back(t / 12), al: 1 - clamp((t - 36) / 10, 0, 1) });
  else ftext('SURF!', 320, 184, 8, STY.pink, { k: back((t - 46) / 10) * (1 + (t - 46) * 0.004) });
};
// TRAINING: the lesson's number and line in a box at the top (doubled dots, in every language: BB.TF)
function drawTutCard(ctx, t) {
  const inf = G.tutInfo(); if (!inf) return;
  ftext('LESSON ' + inf.n + '/' + inf.of, 320, 180, 4, STY.cyan, { k: back(t / 12) });
}
function tutBox(ctx) {
  const S = G.S, TL = G.tutLines(); if (!TL) return;
  BB.lowUI(ctx, 2, () => {
    const n = TL.l.length, lh = TL.u ? 18 : 10, h = n * lh + 10, y = 34;
    D.g.fillStyle = 'rgba(6,4,30,0.82)'; D.g.fillRect(10, y, 300, h);
    D.rect(10, y, 300, 1, '#7ef6ff'); D.rect(10, y + h - 1, 300, 1, '#2a4ab0');
    TL.l.forEach((l, i) => { const yy = y + 6 + i * lh + (TL.u ? 6 : 0); if (TL.u) BB.TF.text(l, 160, yy, '#ffffff', { a: 'c' }); else D.text(l, 160, yy, '#ffffff', { a: 'c', sh: '#000000' }); });
    if (S.tut.ok) D.text('OK!', 300, y + h + 3, (S.t >> 2) & 1 ? '#ffe14d' : '#ffffff', { a: 'r', sh: '#000000' });
  }, true);
}
// the wall gauge: the wave seen end-on (gravity down), its lips, and where Nova is on it — the camera turns with her, so
// this is what shows how high up the wall she is and how near the lip (2026-12-15, こあ「かなりわかりづらい」)
function pipeGauge(ctx) {
  const S = G.S, P = S.P; if (!P || !G.C) return;
  const lip = T.lipAt(G.C, P.s), barrel = lip > 3.0, cx = 58, cy = 340, R = 34, t = S.t;
  const at = a => [cx + Math.sin(a) * R, cy + Math.cos(a) * R];
  ctx.save();
  ctx.fillStyle = 'rgba(6,4,30,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R + 12, 0, TAU); ctx.fill();
  ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = barrel ? '#7ef6ff' : '#b98cff';
  ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = -(barrel ? Math.PI : lip) + i / 40 * 2 * (barrel ? Math.PI : lip), [x, y] = at(a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  if (!barrel) for (const sg of [-1, 1]) { const [x, y] = at(sg * lip), near = !P.air && sgn(wrapA(P.a)) === sg && Math.abs(wrapA(P.a)) > lip - 0.5; ctx.fillStyle = near && (t >> 2) & 1 ? '#ffffff' : '#ff6fb5'; ctx.beginPath(); ctx.arc(x, y, near ? 6 : 4, 0, TAU); ctx.fill(); }
  const x = cx + P.x * R, y = cy - P.y * R;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = P.wipe ? '#ff4d6d' : '#ff4d9d'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
  ctx.restore();
  D.text(barrel ? 'BARREL' : P.air ? 'AIR!' : 'WALL', cx, cy + R + 16, P.air ? '#ffe14d' : '#7ef6ff', { a: 'c', s: 1, sh: '#0a1030' });
}
// TRAINING: what to press right now, under Nova (the lesson's line at the top says why)
function coach() {
  const S = G.S, P = S.P, Tt = S.tut; if (!P || !Tt) return null;
  const goal = window.MeteorTutorial[Tt.i].goal, k = (G.tutKeys && G.tutKeys()) || { J: 'Z', F: 'X' };
  if (Tt.ok) return null;
  if (P.wipe) return P.why === 'crooked' ? ['LET GO SOONER TO LAND STRAIGHT', '#ff6d8a'] : ['WIPEOUT! KEEP GOING', '#ff6d8a'];
  if (goal === 'boost') return P.boostT > 0 ? ['SMASH THE ROCKS!', '#ffe14d'] : ['PRESS ' + k.F + ' FOR METEOR BOOST!', '#ffe14d'];
  if (goal === 'gates') return ['GATES ' + Math.min(2, Tt.gates) + '/2   KEEP RIDING!', '#7ef6ff'];
  const pre = '';
  if (!P.air) return [pre + 'HOLD ← OR →  UP THE WALL', '#7ef6ff'];
  if (goal === 'air') return ['YOU ARE FLYING!', '#ffe14d'];
  if (goal === 'grab') return P.grab > 0.4 ? ['GRAB!  HOLD IT...', '#ffe14d'] : ['HOLD ' + k.J + ' TO GRAB', '#ffe14d'];
  if (goal === 'flip') { const q = Math.abs(P.pit - (P.pit0 || 0)) / TAU; return q >= 0.25 ? ['LET GO! IT FLIPS ROUND', (t => (t >> 2) & 1 ? '#ffffff' : '#ffe14d')(S.t)] : ['HOLD ↑ OR ↓ TO FLIP', '#ffe14d']; }
  const q = Math.abs(P.yaw - (P.yaw0 || 0)) / Math.PI;
  return q >= 0.3 ? [pre + 'LET GO TO LAND!', (S.t >> 2) & 1 ? '#ffffff' : '#ffe14d'] : [pre + 'HOLD ← OR → TO SPIN', '#ffe14d'];
}
const hud0 = G.drawHud;
G.drawHud = function (ctx) {
  hud0.call(this, ctx);
  const m = this.S.mode; if (m !== 'play' && m !== 'ready') return;
  if (!this.S.att) pipeGauge(ctx);
  if (this.S.tut) { tutBox(ctx); const c = m === 'play' && coach(); if (c) D.text(c[0], SW / 2, 392, c[1], { a: 'c', s: 2, sh: '#0a1030' }); const Tt = this.S.tut; if (m === 'play' && !Tt.ok && window.MeteorTutorial[Tt.i].goal === 'combo') D.text('TRICKS ' + Math.min(3, this.S.combo.n) + '/3', SW / 2, 366, '#ff9af0', { a: 'c', s: 2, sh: '#0a1030' }); }
};

/* ---------------- WAVE CLEAR ---------------- */
G.drawClear = function (ctx) {
  const S = this.S, t = S.t, Tl = S.tally, g = D.g;
  if (S.tut) { ftext('TRAINING CLEAR!', 320, 170, 5, STY.gold, { k: back(t / 16) }); if (t > 40) D.text('NOW SURF FOR REAL!', 320, 250, '#7ef6ff', { a: 'c', s: 2, sh: '#0a1030' }); return; }
  const k = back(t / 18);
  ftext(this.def().boss ? 'WAVE CONQUERED!' : 'WAVE CLEAR!', 320, 86, 6, STY.gold, { k });
  if (t < 60) return;
  g.save(); g.globalAlpha = 0.7; g.fillStyle = '#06041e'; g.fillRect(100, 176, 440, 170); g.restore();
  D.rect(100, 176, 440, 2, '#ff7ad0'); D.rect(100, 344, 440, 2, '#7ef6ff');
  const rows = [['TIME BONUS', Tl.shown.time, Tl.time], ['STAR SHARDS  ' + S.shards, Tl.shown.shards, Tl.shards], ['TRICK POINTS', Tl.tricks, 0]];
  rows.forEach(([n, v], i) => { const y = 194 + i * 36; if (t < 66 + i * 10) return; D.text(n, 124, y, '#ffffff', { s: 2, sh: '#0a1030' }); D.text(String(v), 516, y, i === 2 ? '#ff9af0' : '#ffe14d', { a: 'r', s: 2, sh: '#0a1030' }); });
  D.text('SCORE', 124, 310, '#7ef6ff', { s: 2, sh: '#0a1030' }); D.text(D.num(S.score, 8), 516, 310, '#ffffff', { a: 'r', s: 2, sh: '#0a1030' });
};

/* ---------------- TIME UP, CONTINUE?, GAME OVER ---------------- */
G.drawTimeUp = function (ctx) {
  const t = this.S.t; dim(ctx, Math.min(0.5, t / 60));
  ftext('TIME UP', 320, 190, 8, STY.red, { k: back(t / 14), rot: Math.sin(t * 0.2) * 0.04 * Math.max(0, 1 - t / 40) });
};
G.drawContinue = function (ctx) {
  const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), g = D.g;
  if (S.P && this.ensure()) this.drawWave(ctx); else { ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, SW, SH); }
  dim(ctx, 0.6);
  ftext('CONTINUE?', 320, 70, 6, STY.pink);
  // the number: big, a ring of light running down round it
  const f = 1 - (t % 60) / 60;
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#ff7ad0'; g.lineWidth = 6; g.beginPath(); g.arc(320, 230, 70, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke(); g.restore();
  ftext(String(n), 320, 192, 11, STY.gold, { k: 1 + (1 - f) * 0.08 });
  const yes = S.cs === 0;
  ftext('YES', 230, 340, 4, yes ? STY.gold : sty('white', { fill: ['#8a8ab0', '#5a5a80'] }), { k: yes ? 1 + Math.sin(t * 0.2) * 0.05 : 0.9 });
  ftext('NO', 410, 340, 4, !yes ? STY.gold : sty('white', { fill: ['#8a8ab0', '#5a5a80'] }), { k: !yes ? 1 + Math.sin(t * 0.2) * 0.05 : 0.9 });
  D.text(window.BBSvc && !BBSvc.free() ? BB.coinTxt() : 'CONTINUE ' + BB.contN(S), 320, 420, '#c8c8ff', { a: 'c', s: 2, sh: '#0a1030' });
};
G.drawOver = function (ctx) {
  const S = this.S, t = S.t;
  if (S.P && this.ensure()) this.drawWave(ctx); else { ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, SW, SH); }
  dim(ctx, 0.65);
  if (S.fin) {
    ftext('ALL CLEAR!', 320, 120, 7, STY.gold, { k: back(t / 20) });
    if (t > 40) D.text('THANK YOU FOR SURFING!', 320, 230, '#ffffff', { a: 'c', s: 2, sh: '#0a1030' });
    if (t > 70) D.text('SCORE ' + D.num(S.score, 8), 320, 280, '#ffe14d', { a: 'c', s: 2, sh: '#0a1030' });
    return;
  }
  // GAME OVER drops in letter by letter; Tsubu's little sigh underneath
  const w = 'GAME OVER';
  for (let i = 0; i < w.length; i++) { const q = ease((t - i * 5) / 20); if (q <= 0) continue; ftext(w[i], 320 + (i - 4) * 56, 170 - (1 - q) * 200, 7, STY.red, { al: q }); }
  if (t > 90) D.text('THE WAVE ROLLS ON WITHOUT YOU...', 320, 290, '#c8c8ff', { a: 'c', s: 2, sh: '#0a1030' });
};

/* ---------------- the name entry ---------------- */
G.drawEntry = function (ctx) {
  const S = this.S, t = S.t;
  if (!G.L) { ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, SW, SH); }
  else { studio(camView()); person('nova', 150, 0, -0.5 + Math.sin(t * 0.02) * 0.3, t, 1, { mouth: 2, armF: 1.4, armB: 1.3, crouch: 0.2 }); R.present(ctx, G.bloomK()); }
  ftext('NEW RECORD!', 400, 50, 5, STY.gold, { k: 1 + Math.sin(t * 0.1) * 0.03 });
  D.text('SCORE ' + D.num(S.score, 8), 400, 120, '#ffffff', { a: 'c', s: 2, sh: '#0a1030' });
  D.text('ENTER YOUR NAME', 400, 160, '#7ef6ff', { a: 'c', s: 2, sh: '#0a1030' });
  for (let i = 0; i < 3; i++) {
    const on = i === S.ni, x = 320 + i * 80;
    ftext(S.name[i], x, 210, 7, on ? STY.pink : STY.white, { k: on ? 1 + Math.sin(t * 0.25) * 0.06 : 1 });
    D.rect(x - 26, 286, 52, 4, on && (t >> 3) & 1 ? '#ff6fb5' : '#3a3a70');
  }
  D.text('UP DOWN: LETTER   A: NEXT   B: BACK', 400, 330, '#c8c8ff', { a: 'c', s: 1, sh: '#0a1030' });
};

/* ---------------- the opening and the ending ---------------- */
// each panel: what is shown (a little scene drawn with the studio) and two lines that type out under it
const OPENING = [
  { l: ['FAR OUT IN SPACE ROLLS THE METEOR WAVE,', 'A WAVE OF LIGHT FULL OF FALLING STARS.'], show: 'wave' },
  { l: ['EVERY STAR IN IT IS A WISH', 'SOMEBODY, SOMEWHERE, MADE.'], show: 'tsubu' },
  { l: ['BUT DON GLUTTON, THE BLACK-HOLE WHALE,', 'IS GULPING DOWN THE WISHES ONE BY ONE!'], show: 'boss' },
  { l: ['NOVA GRABS HER BOARD.', '"COME ON, TSUBU - LET\'S SURF!"'], show: 'nova' },
];
const ENDING = [
  { l: ['GULP... BURP! DON GLUTTON SPITS OUT', 'EVERY WISH HE EVER SWALLOWED.'], show: 'boss' },
  { l: ['THE STARS SHOOT BACK ACROSS THE SKY', 'TO THE PEOPLE WHO WISHED THEM.'], show: 'wave' },
  { l: ['ONE OF THEM WAS DON GLUTTON\'S OWN:', '"I WISH I HAD A FRIEND TO SURF WITH."'], show: 'pair' },
  { l: ['THE WAVE ROLLS ON. SEE YOU', 'ON THE NEXT SWELL!'], show: 'nova' },
];
G.OPENING = OPENING; G.ENDING = ENDING;
const storyLen = pn => pn.l.join('').length * 2 + 30;
G.stepStory = function () {
  const S = this.S, list = S.mode === 'opening' ? OPENING : ENDING, pn = list[S.sp], full = storyLen(pn);
  const done = () => { if (S.mode === 'opening') { S.sp = 0; this.loadStage(); } else this.nextRound(); };
  if (IN.p('st') && S.t > 10) return done();
  if (S.t % 3 === 0 && S.t < full) this.sfx('type');
  if ((IN.p('a') && S.t > full) || S.t > full + 200) { S.sp++; S.t = 0; if (S.sp >= list.length) done(); return; }
  if (IN.p('a') && S.t < full) S.t = full;
};
G.drawStory = function (ctx) {
  const S = this.S, t = S.t, list = S.mode === 'opening' ? OPENING : ENDING, pn = list[Math.min(S.sp, list.length - 1)], g = D.g;
  // the picture: a wave view (the first wave, the camera drifting) or the studio
  const C = this._sC || (this._sC = T.build(ST.STAGES[0].secs)), s = 40 + t * 0.25 + S.sp * 60;
  const view = { C, s, ox: Math.sin(t * 0.01) * 0.3, oy: -0.35, roll: Math.sin(t * 0.008) * 0.2, pitch: 0.25, f: 380, cx: 320, cy: 180, look: 2.2, head: 0, skyPitch: 0, t };
  if (pn.show === 'wave') {
    R.begin(view, ST.LOOKS[0], {}); R.pipe();
    // stars falling across
    for (let k = 0; k < 12; k++) { const q = ((t * 0.6 + k * 53) % 200) / 200, x = (k * 97) % 640, pj = R.onWall(6 + (1 - q) * 50, (k / 12 - 0.5) * 2.6, 0.92, [0, 0, 0, 0]); if (pj[3] > 0) R.blit(R.glowSpr(10, '#ffe080'), pj[0], pj[1], pj[3] / 180, pj[2] - 0.05, true, 10, 10, 0.9); }
    R.present(ctx, G.bloomK());
  } else {
    studio(view);
    if (pn.show === 'tsubu') { const F = frame([0, -0.12, 0.62], Math.sin(t * 0.03) * 0.6, 0.1, 1.6); Mo.tsubu({ m: F.m, p: [0, -0.22, 0.62], k: 2.2 }, { t, happy: 1, face: [0, 0, -1] }); A.flush(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + t * 0.01; R.blit(R.glowSpr(8, '#fff6a8'), 320 + Math.cos(a) * 200, 200 + Math.sin(a) * 110, 1.4, 0.5, true, 8, 8, 0.6 + 0.4 * Math.sin(t * 0.1 + k)); } }
    else if (pn.show === 'boss') { person('boss', 320, 0.02, Math.sin(t * 0.02) * 0.4, t, 1); if (S.mode === 'opening') for (let k = 0; k < 9; k++) { const q = ((t * 0.012 + k / 9) % 1), a = k * 2.1 + q * 3; R.blit(R.glowSpr(8, '#ffe080'), 320 + Math.cos(a) * 280 * (1 - q), 230 + Math.sin(a) * 160 * (1 - q), 1.5 * (1 - q) + 0.2, 0.5, true, 8, 8, 1); } }
    else if (pn.show === 'nova') person('nova', 320, 0, -0.4 + Math.sin(t * 0.015) * 0.5, t, 1.25, { mouth: S.mode === 'ending' ? 0 : 1, armF: 1.2, armB: 1.0 });
    else if (pn.show === 'pair') { person('boss', 420, 0.05, -0.3, t, 1); person('nova', 180, 0, 0.6, t, 1, { mouth: 2 }); }
    R.present(ctx, G.bloomK());
  }
  // the words: a box at the bottom, typed out
  const n = Math.floor(t / 2);
  g.save(); g.globalAlpha = 0.8; g.fillStyle = '#06041e'; g.fillRect(40, 368, 560, 84); g.restore();
  D.rect(40, 368, 560, 2, '#ff7ad0'); D.rect(40, 450, 560, 2, '#7ef6ff');
  let left = n;
  pn.l.forEach((l, i) => { const k = Math.max(0, Math.min(l.length, left)); left -= l.length; D.text(l.slice(0, k), 64, 384 + i * 30, '#ffffff', { s: 2, sh: '#0a1030' }); });
  if (n > pn.l.join('').length && (t >> 4) & 1) D.text('A', 584, 432, '#ffe14d', { a: 'r', s: 2, sh: '#0a1030' });
  D.text('START: SKIP', 620, 12, '#8a8ab0', { a: 'r', s: 1, sh: false });
};

/* ---------------- Don Glutton in his throat ---------------- */
G.drawBoss = function (V) {
  const S = this.S, B = S.boss, t = S.t;
  // he swims ahead of her (BOSSZ, a little nearer when he spits), big in the throat, swaying round its middle
  const dz = G.BOSSZ + 0.6 + Math.sin(B.t * 0.012) * 0.5 - (B.spit || 0) * 0.02, sway = Math.sin(B.t * 0.02) * 0.2;
  const p = R.toCam(dz, sway, -0.08 + Math.sin(B.t * 0.03) * 0.06, [0, 0, 0]);
  const ux = R.dirCam(1, 0, 0), uy = R.dirCam(0, 1, 0), uz = R.dirCam(0, 0, 1);
  let k = 0.86, spin = 0;
  if (B.dead) { const q = clamp(B.dead / 160, 0, 1); k *= 1 - q * 0.9; spin = q * q * 9; }
  const ry = A.M3.ry(Math.sin(B.t * 0.015) * 0.25), rz = [Math.cos(spin), -Math.sin(spin), 0, Math.sin(spin), Math.cos(spin), 0, 0, 0, 1];
  const m = A.M3.mul([ux[0], uy[0], uz[0], ux[1], uy[1], uz[1], ux[2], uy[2], uz[2]], A.M3.mul(ry, rz));
  // the accretion ring round him: a tilted ellipse of glows, the back half behind him (deeper), the front half over
  const ring = (front) => {
    for (let q = 0; q < 36; q++) {
      const a = q / 36 * TAU + B.t * 0.03, cz = Math.sin(a); if ((cz < 0) !== front) continue;
      const x = Math.cos(a) * 1.25 * k, y = cz * 0.2 + Math.cos(a) * 0.08, z = cz * 0.6;
      const pj = R.project(dz + z, sway + x, -0.08 + y, [0, 0, 0, 0]); if (pj[3] <= 0) continue;
      R.blit(R.glowSpr(12, q % 3 ? '#ff5ad8' : '#ffd27a'), pj[0], pj[1], pj[3] / 90, pj[2] + (front ? -1 : 1), true, 12, 12, 0.8);
    }
  };
  ring(false);
  Mo.glutton({ m, p, k }, { t: B.t, mouth: B.dead ? 1 : B.mouth, hit: B.hit, hurt: B.hit ? 1 : B.hp < 30 ? 0.4 : 0, look: clamp(-S.P.a * 0.6, -1, 1) });
  A.flush();
  ring(true);
  // the wishes he has eaten, spiralling into his mouth (spilling out again when he is beaten)
  for (let q = 0; q < 10; q++) {
    let f = ((B.t * 0.008 + q / 10) % 1); if (B.dead) f = 1 - f;
    const a = q * 2.4 + f * 4, rr = 0.9 * (1 - f);
    const pj = R.project(dz - 3 * (1 - f), sway + Math.cos(a) * rr, -0.08 + Math.sin(a) * rr - 0.15, [0, 0, 0, 0]); if (pj[3] <= 0) continue;
    R.blit(R.glowSpr(8, '#ffe080'), pj[0], pj[1], pj[3] / 120, pj[2] - 0.5, true, 8, 8, 0.9);
  }
};
})();
