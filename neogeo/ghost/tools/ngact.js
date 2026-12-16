// GHOST TRAIN (NEOGEO): the actors' pictures — Stella and her cart, the ghosts, the items, the checkpoint flags, the
// station, the flashlight's beam, the shots — drawn by the browser version's own code (its sprites, its glow(), its
// beamPix) in the page that tools/page.js opens, read back as RGBA and turned into NEOGEO sprite frames.
// See-through light (glows, mist, the beam) has no hardware blending on the NEOGEO. It is not forced in as a dither
// (こあ 2026-12-16「無理に半透明を入れなくて良いです」): what is nearly opaque stays opaque, the rest is left out; the
// beam keeps its bright core every frame and its body every other frame (beamSolid, beamBody; 「ライトの表現だけは
// いい感じに」).
//   const A = require('./ngact.js'); const frames = await A.capture(p);   // [{ name, w, h, ox, oy, d (RGBA), mode }]
'use strict';

// ---------------- the captures, run in the page ----------------
// Each capture draws into a canvas of w×h with the frame's origin at (-ox, -oy): spr_frame(f, x, y) puts that origin
// at x, y. `fn(g)` gets the canvas context translated to the origin; D (the arcade drawing helpers) draws into it.
function pageCaptures(which) {
  const DOTC = '7mxCphls8n9BFtqwyz';   // (the sparks' colours: tools/ngart.js writes it as DOTC)
  const GT = window.__GT, G = BBX.game, D = BB.D, PAL = BB.PAL;
  const { glow, R, disc, line, dither, canvas } = GT;
  const out = [];
  const cap = (name, w, h, ox, oy, fn, mode) => {
    const [c, g] = canvas(w, h); g.save(); g.translate(-ox, -oy); const old = D.use(g); fn(g); D.use(old); g.restore();
    out.push({ name, w, h, ox, oy, mode: mode || 'rgb', d: window.__px(c) });
  };
  const fake = (o) => Object.assign({ S: Object.assign({ cam: { x: 0, y: 0 }, frame: 0, mode: 'play', C: { x: 0, y: 0, vx: 1.6, rail: 0 } }, o || {}), capMul: () => 1, easy: () => false, L: { dark: 0 } }, {});
  const ANGS = []; for (let k = -12; k <= 12; k++) ANGS.push(k);   // the cart's tilt: k × 0.09 rad (as drawCart rounds it)
  if (which === 'cart') {
    // Stella (each pose) and the cart, rotated about the pivot (the cart's x, y - 7) as drawCart does
    const poses = ['lumi', 'lumi_blink', 'lumi_jump', 'lumi_jump_blink', 'lumi_ouch', 'lumi_cheer', 'lumi_full'];
    for (const p of poses) for (const k of ANGS) {
      const dy = p === 'lumi_cheer' ? -31 : p === 'lumi_full' ? -29 : p.startsWith('lumi_jump') ? -22 : -21;
      cap(`st_${p}_${k + 12}`, 64, 64, -32, -32, g => { g.rotate(k * 0.09); D.spr(p, -15, dy); });
    }
    for (const c of ['cart0', 'cart1']) for (const k of ANGS) cap(`${c}_${k + 12}`, 64, 48, -32, -24, g => { g.rotate(k * 0.09); D.spr(c, -16, -7); });
    // the miss: a full turn (C.rot += 0.15 a frame), in steps of 0.09
    for (let k = 0; k < 70; k++) cap(`sto_${k}`, 64, 64, -32, -32, g => { g.rotate(k * 0.09); D.spr('lumi_ouch', -15, -21); });
    for (let k = 0; k < 70; k++) cap(`cto_${k}`, 64, 48, -32, -24, g => { g.rotate(k * 0.09); D.spr('cart0', -16, -7); });
    // the arm and the flashlight, pointing at the aim (absolute): from the shoulder (the origin)
    for (const lit of [0, 1]) for (let q = 0; q <= 26; q++) {
      const a = -0.72 + q * 0.04;
      cap(`arm${lit}_${q}`, 32, 32, -16, -16, g => {
        const ex = Math.cos(a) * 9, ey = Math.sin(a) * 9;
        line(g, 0, 0, ex, ey, 'm', 2); line(g, 0, 1, ex, ey + 1, 'n');
        g.save(); g.translate(ex, ey); g.rotate(a); R(g, -1, -2, 6, 4, '1'); R(g, 0, -1, 4, 2, '8'); R(g, 4, -2, 2, 4, lit ? 'l' : '9'); g.restore();
      });
    }
    // the headlamp's glow at the front of the cart (its strength breathes: 3 steps)
    // (origin: the lamp on the nose, x + 14 from the cart's middle, PR 6634)
    for (let s = 0; s < 3; s++) { const k = 0.75 + s * 0.1; cap(`head_${s}`, 32, 32, -16, -16, g => { glow(g, 0, 0, 12, 'l', 0.4 * k); glow(g, -2, 0, 4, '7', 0.7 * k); }); }
    // the glow round a wheel kicking sparks (origin: the wheel on the rail)
    cap('sglow', 16, 16, -8, -8, g => glow(g, 0, 0, 5, 'n', 0.35));
  }
  if (which === 'ghosts') {
    const GH = GT.GH, AU = { sheet: '6', pop: 's', imp: 't', peek: 'x', bal: 'w', splash: 'x', comet: 'l', frame: 'w', spider: 'w' };
    const W = k => k === 'pop' ? 4 : k === 'comet' ? 5 : k === 'imp' || k === 'bal' || k === 'splash' || k === 'spider' ? 6 : 8;
    for (const k of ['sheet', 'pop', 'imp', 'peek', 'bal', 'splash', 'comet', 'frame', 'spider']) {
      const sp = GH[k].spr, w = W(k), iy = k === 'imp' ? -6 : 0;
      for (const f of ['0', '1', '_lit']) { if (!BB.SPR[sp + f]) continue; cap(`g_${k}${f}`, 32, 32, -16, -16, g => D.spr(sp + f, -w, -w + iy)); }
      // the aura (breathing, 4 steps) and the light round a lit ghost, behind the ghost
      if (AU[k]) for (let s = 0; s < 4; s++) { const aw = -1 + s * 2 / 3; cap(`ga_${k}_${s}`, 48, 48, -24, -24, g => glow(g, 0, iy, w + 9 + aw * 1.5, AU[k], 0.26 + 0.08 * aw)); }
      cap(`gl_${k}`, 64, 64, -32, -32, g => { glow(g, 0, 0, w + 14, 'l', 0.5); glow(g, 0, 0, w + 4, '7', 0.35); });
      // caught: shrinking into the lamp (ct 0 .. 14)
      for (let ct = 0; ct <= 14; ct++) { const q = 1 - ct / 15; cap(`gc_${k}_${ct}`, 64, 64, -32, -32, g => { glow(g, 0, 0, 10 + 14 * (1 - q), 'x', 0.6 * q); glow(g, 0, 0, 6 * q + 2, '7', 0.8 * q); g.globalAlpha = Math.max(0.2, q); D.spr(sp + '_lit', -8 * q, -8 * q, { s: Math.max(0.3, q) }); g.globalAlpha = 1; }); }
    }
    // the capture ring (24 steps) for each ghost size
    for (const w of [4, 5, 6, 8]) for (let n = 1; n <= 24; n++) cap(`ring${w}_${n - 1}`, 32, 32, -16, -16, g => { const rr = w + 4; g.fillStyle = PAL.x; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI * 2; g.fillRect(Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr), 1, 1); } });
    // PEEK: the shimmer (a see-through glimpse) and the eyes between
    cap('peek_sh', 48, 48, -24, -24, g => { glow(g, 0, 0, 14, 'x', 0.3); g.globalAlpha = 0.45; D.spr('peek0', -8, -8); g.globalAlpha = 1; });
    cap('peek_eyes', 16, 16, -8, -8, g => { R(g, -3, -2, 1, 2, 'x'); R(g, 2, -2, 1, 2, 'x'); });
    // SPLASHY under the water: the rings (45 frames), the eyes and the warning
    for (let t = 0; t < 45; t++) cap(`spl_r${t}`, 48, 16, -24, -8, g => { for (let r = 0; r < 3; r++) { const rr = ((t + r * 15) % 45) / 45 * 14 + 2; g.fillStyle = PAL[r === 0 ? 'x' : 'y']; for (let a = 0; a < 20; a++) { const q = a / 20 * Math.PI * 2; if (a % 2) g.fillRect(Math.round(Math.cos(q) * rr), Math.round(Math.sin(q) * rr * 0.3), 1, 1); } } });
    cap('spl_eyes', 16, 16, -8, -8, g => { R(g, -3, 3, 1, 1, 'B'); R(g, 2, 3, 1, 1, 'B'); });
    // the comet's tail: by its slope (vy / vx, 8 steps from 0.1 to 0.8 of -vx)
    for (let s = 0; s < 8; s++) { const r = 0.1 + s * 0.1; cap(`comet_t${s}`, 64, 48, -48, -32, g => { const vx = -2.1, vy = 2.1 * r; for (let i = 1; i < 9; i++) { const tx = Math.round(-vx * i * 2.2), ty = Math.round(-vy * i * 2.2); R(g, tx - (i < 4 ? 1 : 0), ty, i < 4 ? 3 : 2, i < 6 ? 2 : 1, i < 3 ? 'l' : i < 6 ? 'm' : 'n'); } }); }
    // BALLOONY's balloon (its string swaying: 5 steps), lit or not
    for (const lit of [0, 1]) for (let s = 0; s < 5; s++) cap(`bln${lit}_${s}`, 32, 48, -16, -32, g => { const by = -16; line(g, 0, -6, (s - 2), by + 6, '8'); disc(g, 0, by, 6, lit ? 'p' : 'u'); disc(g, -2, by - 2, 2, lit ? 's' : 'w'); R(g, -1, by + 6, 2, 2, lit ? 'p' : 'u'); });
    // THE SITTER's portrait (its eyes and the warning are drawn by the ROM)
    cap('sitter', 32, 32, -16, -16, g => { const h = g; R(h, -13, -15, 26, 30, '1'); R(h, -12, -14, 24, 28, 'n'); R(h, -12, -14, 24, 1, 'l'); R(h, -12, -14, 1, 28, 'm'); R(h, 11, -14, 1, 28, 'F'); R(h, -12, 13, 24, 1, 'F'); for (let i = 0; i < 6; i++) { R(h, -10 + i * 4, -14, 2, 1, 'm'); R(h, -10 + i * 4, 13, 2, 1, 'n'); } R(h, -9, -11, 18, 22, '1'); R(h, -8, -10, 16, 20, 'r'); dither(h, -8, -10, 16, 20, 'f', 0); R(h, -2, -17, 4, 3, 'm'); });
    cap('sitter_eyes', 16, 16, -8, -8, g => { R(g, -4, -3, 2, 2, 'p'); R(g, 2, -3, 2, 2, 'p'); });
    // DANGLER's thread (a column of dots every 2 px)
    cap('thread', 16, 16, 0, 0, g => { g.fillStyle = PAL['8']; for (let y = 0; y < 16; y += 2) g.fillRect(0, y, 1, 1); });
  }
  if (which === 'world') {
    // items (each bobs by the ROM)
    for (const n of ['ticket', 'ticket1']) cap('it_' + n, 16, 16, -4, -3, g => D.spr(n, -4, -3));
    for (let s = 0; s < 4; s++) { const a = 0.25 + 0.15 * Math.sin(s / 4 * Math.PI * 2); cap('it_batglow' + s, 32, 32, -16, -16, g => D.spr('glow', -7, -7, { a, tint: 'g' })); }
    cap('it_battery', 16, 16, -4, -6, g => D.spr('battery', -4, -6));
    cap('it_candy', 16, 16, -6, -6, g => D.spr('candy', -6, -6));
    cap('it_apple', 16, 16, -5, -6, g => D.spr('apple', -5, -6));
    // the checkpoint: its pennant waving (44 frames of f / 7), done or not; its plate; its lamp's glow
    const cpf = (g, f, done) => {
      const top = -52, x = 0, y = 0;
      R(g, x - 5, y - 3, 12, 3, '1'); R(g, x - 4, y - 3, 10, 1, '9');
      R(g, x, top, 2, y - top - 3, '9'); R(g, x, top, 1, y - top - 3, '7');
      disc(g, x + 1, top - 2, 2, done ? 'C' : 'm'); R(g, x, top - 3, 1, 1, '7');
      const Wd = 24, H = 14, body = done ? 'h' : 'p', edge = done ? 'i' : 'q';
      for (let c = 0; c < Wd; c++) {
        const k = c / Wd, dy = Math.round(Math.sin(c / 4 - f / 7) * 2 * k), hh = Math.round(H - k * 3);
        R(g, x + 2 + c, top + dy + Math.round(k * 1.5), 1, hh, body); R(g, x + 2 + c, top + dy + Math.round(k * 1.5) + hh - 1, 1, 1, edge);
        if (c === Wd - 1 || (c > Wd - 4 && c % 2)) R(g, x + 2 + c, top + dy + 1, 1, hh - 2, edge);
      }
      const mx = x + 9, my = top + Math.round(Math.sin(7 / 4 - f / 7) * 2 * 7 / Wd) + 3;
      if (done) { for (const [px, py] of [[0, 4], [1, 5], [2, 6], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1]]) R(g, mx + px, my + py, 2, 2, '7'); }
      else { g.fillStyle = PAL.l; for (const [px, py, w] of [[3, 0, 1], [3, 1, 1], [0, 2, 7], [1, 3, 5], [2, 4, 3], [1, 5, 2], [4, 5, 2], [0, 6, 1], [6, 6, 1]]) g.fillRect(mx + px, my + py, w, 1); }
    };
    for (const done of [0, 1]) for (let f = 0; f < 44; f++) cap(`cp${done}_${f}`, 48, 64, -8, -58, g => cpf(g, f, done));
    for (const [n, c, done] of [['cpp_l', 'l', 0], ['cpp_m', 'm', 0], ['cpp_d', 'C', 1]]) cap(n, 48, 16, -24, -30, g => { R(g, -21, -30, 44, 11, '0'); R(g, -20, -29, 42, 9, done ? 'j' : 'r'); D.text('CHECK', 1, -28, c, { a: 'c' }); });
    for (let s = 0; s < 3; s++) { const a = 0.3 + 0.2 * s; cap(`cpg${s}`, 32, 32, -16, -16, g => glow(g, 1, 0, 11, 'l', a)); }
    cap('cpg_d', 32, 32, -16, -16, g => glow(g, 1, 0, 8, 'C', 0.35));
    // the station (game.js drawGate): its stone and wood are in the rails layer (bakeStation, ngbg.js); here what
    // drawGate draws over them (glowing windows, the chasing bulbs, lanterns, the pennant), 32 steps of 6 frames, each
    // wave a whole number of times round in the 192 (origin: the station's anchor on the rail)
    { const B = GT.bakeStation(), P = 192;
      let src = G.drawGate.toString().replace(/^drawGate\s*\(/, 'function (').replace('f = S.frame', 'f = window.__F');
      src = src.replace(/f \/ (\d+)/g, (m, k) => `window.__w(${k})`);
      const gate = GT.ev('(' + src + ')');
      window.__w = k => window.__F / P * Math.PI * 2 * Math.max(1, Math.round(P / (Math.PI * 2 * k)));
      for (let k = 0; k < 32; k++) cap(`stn_${k}`, 320, 224, -160, -200, g => {
        window.__F = k * 6;
        const [a, ga] = canvas(320, 224), [b, gb] = canvas(320, 224);
        const self = Object.assign(fake({ frame: k * 6 }), { L: { goal: 0, rails: [], dark: 0 }, _stn: B });
        const old = D.use(ga); gate.call(self, ga, 160, 150 - 200); D.use(old);
        gb.drawImage(B.c, 160 - B.ox, 200 - B.oy);
        const da = ga.getImageData(0, 0, 320, 224), db = gb.getImageData(0, 0, 320, 224).data;
        for (let i = 0; i < da.data.length; i += 4) if (da.data[i] === db[i] && da.data[i + 1] === db[i + 1] && da.data[i + 2] === db[i + 2] && da.data[i + 3] === db[i + 3]) da.data[i + 3] = 0;
        ga.putImageData(da, 0, 0); g.drawImage(a, -160, -200);
      });
    }
    // a broken rail's warning lamp: a slow blink (32 frames) whose glow swells and fades, in 16 steps of 2 frames
    for (let k = 0; k < 16; k++) cap(`gaplamp${k}`, 32, 48, -16, -40, g => { const ph = k / 16, on = ph < 0.5, a = Math.max(0, Math.sin(ph * Math.PI * 2)); R(g, 0, -22, 2, 22, '9'); disc(g, 1, -24, 3, '1'); disc(g, 1, -24, 2, on ? 'p' : 'r'); if (a > 0.05) glow(g, 1, -24, 9 + 3 * a, 'p', 0.35 * a); if (on) R(g, 1, -25, 1, 1, '7'); });
    // a spark (a dot in each colour)
    for (let i = 0; i < DOTC.length; i++) cap(`dot_${i}`, 16, 16, 0, 0, g => R(g, 0, 0, 1, 1, DOTC[i]));
    for (let i = 0; i < DOTC.length; i++) cap(`conf_${i}`, 16, 16, 0, 0, g => R(g, 0, 0, 2, 1, DOTC[i]));
    for (let i = 0; i < DOTC.length; i++) cap(`confv_${i}`, 16, 16, 0, 0, g => R(g, 0, 0, 1, 2, DOTC[i]));
    // the fork sign
    // the BIG JUMP sign (game.js drawWorld, L.dashes): its bulbs and chevrons run on 20 and 24 frames, so 120 pictures (the
    // glow's swell bent to two turns in them)
    { const src = G.drawWorld.toString(), i0 = src.indexOf('for (const sg of L.dashes || [])'); if (i0 < 0) throw new Error('dash: no L.dashes loop');
      let d = 0, i = src.indexOf('{', i0); for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; }
      let body = src.slice(i0, i + 1); if (!body.includes('Math.sin(S.frame / 10)')) throw new Error('dash: the glow'); body = body.split('Math.sin(S.frame / 10)').join('Math.sin(S.frame / 60 * Math.PI * 2)');
      const fn = GT.ev('(function (g, S, L, wx, cy) { ' + body + ' })');
      for (let k = 0; k < 120; k++) cap(`dash_${k}`, 96, 96, -48, -88, g => fn(g, { frame: k }, { dashes: [{ x: 0, y: 0 }] }, 0, 0)); }
    cap('sign', 32, 48, -16, -46, g => { R(g, 0, -34, 2, 34, '8'); R(g, -12, -46, 26, 14, '1'); R(g, -11, -45, 24, 12, 'm'); D.text('↑', -8, -43, '1', { sh: false }); D.text('↓', 4, -43, '1', { sh: false }); });
  }
  if (which === 'shots') {
    // the bosses' and the hazards' shots (game.js drawShot), each with its origin at the shot's x, y
    const self = o => Object.assign(fake(o), { furnCanvas: G.furnCanvas, easy: () => false });
    const shot = (o, b) => g => G.drawShot.call(self(o), g, Object.assign({ x: 0, y: 0, t: 1, cap: 0 }, b));
    for (const k of [0, 1]) cap(`cell_${k}`, 32, 32, -16, -26, shot({ frame: k * 8 }, { k: 'cell' }));
    // the bony hand: the cracks and the green glow first (t 0..51), then the hand at each height (1..16), its first
    // finger waving (-1, 0, 1), hot or not (lit)
    for (let t = 0; t < 52; t++) cap(`handg_${t}`, 48, 48, -24, -36, shot({ frame: 0 }, { k: 'hand', t, ph: 0 }));
    for (let hh = 1; hh <= 16; hh++) for (const wv of [-1, 0, 1]) for (const hot of [0, 1]) {
      const fr = hot ? 2 : 0, ph = Math.asin(wv * 0.999) - fr / 5;
      cap(`hand_${(hh - 1) * 6 + (wv + 1) * 2 + hot}`, 32, 48, -16, -38, shot({ frame: fr }, { k: 'hand', t: 126 - hh / 2, ph, cap: hot }));
    }
    // the rocket: its warning on the rail (blinking), its trail, its burst ring (4 colours × 11 sizes)
    for (const on of [0, 1]) cap(`shw_${on}`, 96, 16, -48, -8, shot({ frame: on * 4 }, { k: 'shell', t: 100, ry: 0, by: -1000 }));
    cap('shr', 16, 48, -8, -8, shot({ frame: 0 }, { k: 'shell', t: 10, ry: 1000, by: 0 }));
    'pmxC'.split('').forEach((c, ci) => { for (let j = 0; j < 11; j++) cap(`shring_${ci * 11 + j}`, 64, 64, -32, -32, shot({ frame: 0 }, { k: 'shell', t: 41 + j, ry: 1000, by: 0, x: 0, y: 1000, c })); });
    // the embers (colour, spark or not, caught or not, the trailing dot -2..2)
    'pmxC'.split('').forEach((c, ci) => { for (const sp of [0, 1]) for (const cp of [0, 1]) for (let tv = -2; tv <= 2; tv++) {
      const vx = tv / 4 + 0.001 * Math.sign(tv), fr = ((sp ? 0 : 2) - ((vx * 100) | 0)) & 3;
      cap(`emb_${((ci * 2 + sp) * 2 + cp) * 5 + tv + 2}`, 16, 16, -8, -8, shot({ frame: fr }, { k: 'ember', vx, c, cap: cp }));
    } });
    // the flying furniture: the chair and the robe, hot or not, in 16 turns about their middle; landed (its foot at
    // the origin); the warning where it will land (blinking)
    ['chair', 'robe'].forEach((kind, ki) => {
      for (const hot of [0, 1]) {
        const im = G.furnCanvas.call(G, kind, !!hot);
        for (let r = 0; r < 16; r++) cap(`furn_${(ki * 2 + hot) * 16 + r}`, 40, 40, -20, -20, g => { g.rotate(r / 16 * Math.PI * 2); g.drawImage(im, -Math.round(im.width / 2), -Math.round(im.height / 2)); });
        cap(`furnl_${ki * 2 + hot}`, 32, 32, -16, -30, g => g.drawImage(im, -Math.round(im.width / 2), -im.height));
      }
      for (const on of [0, 1]) cap(`furnw_${ki * 2 + on}`, 32, 32, -16, -28, shot({ frame: on * 4 }, { k: 'furn', kind, land: 0, x: 1000, tx: 0, ty: 0 }));
    });
    // the capture bars over a furniture (14 wide) and a cog (10)
    for (const w of [14, 10]) for (let n = 0; n <= w; n++) cap(`bar${w}_${n}`, 16, 16, -8, 0, g => { R(g, -w / 2, 0, w, 2, '1'); R(g, -w / 2, 0, n, 2, 'l'); });
    // the cog (8 steps of its turn), the juggler's balls and where they come down, the manor's orb
    for (let i = 0; i < 8; i++) cap(`cog_${i}`, 32, 32, -16, -25, shot({ frame: 0 }, { k: 'cog', rot: -(i + 0.5) * (Math.PI / 2) / 8 }));
    for (let k = 0; k < 4; k++) cap(`balt_${k}`, 32, 32, -16, -24, shot({ frame: k * 4 }, { k: 'ball', t: -1, lx: 0, ly: 0 }));
    'pmx'.split('').forEach((c, ci) => cap(`ball_${ci}`, 16, 16, -8, -8, shot({ frame: 0 }, { k: 'ball', t: 0, c })));
    for (const k of [0, 1]) cap(`orb_${k}`, 16, 16, -8, -8, shot({ frame: k * 4 }, { k: 'orb' }));
  }
  if (which === 'boss') {
    // ---- the bosses (game.js drawMidnight, drawCuckoo, drawThunder, drawBoss): each cut into parts that move on their
    // own (a body that flutters, a face, a hat that rises, a pendulum that swings …), each part drawn by the browser's
    // own code: a method's body is split at its comments ("// the cape …") and only the parts wanted are run.
    const PALr = PAL;
    const T = o => { const t = Object.create(G); t.S = Object.assign({ cam: { x: 0, y: 0 }, frame: 0, mode: 'play', C: { x: 1000, y: 0 }, shots: [], gh: [] }, o || {}); return t; };
    const meth = name => { const s = G[name].toString(), m = s.match(/^[\w$]*\s*\(([^)]*)\)\s*\{([\s\S]*)\}\s*$/); if (!m) throw new Error('boss: ' + name); return { params: m[1], body: m[2] }; };
    const sects = (body, ind) => {
      const out = [{ h: '', l: [] }], re = new RegExp('^' + ind + '// ');
      for (const ln of body.split('\n')) {
        const cur = out[out.length - 1];
        if (re.test(ln)) { if (cur.l.length || !out.length) out.push({ h: ln, l: [] }); else cur.h += '\n' + ln; }
        else cur.l.push(ln);
      }
      return out;
    };
    // a function of the method's parameters that runs its opening lines and the parts whose comment holds one of keep
    const mk = (M, ind, keep, pre, params) => {
      const ss = sects(M.body, ind), used = new Set();
      let src = ss[0].h ? '' : ss[0].l.join('\n');
      for (const s of ss.slice(ss[0].h ? 0 : 1)) { const k = keep.find(k => s.h.trim().slice(3).startsWith(k)); if (k) { used.add(k); src += '\n' + s.l.join('\n'); } }
      for (const k of keep) if (!used.has(k)) throw new Error('boss: no part "' + k + '"');
      return GT.ev('(function(' + (params || M.params) + ') {' + (pre || '') + '\n' + src + '\n})');
    };
    const rep = (M, a, b) => { if (!M.body.includes(a)) throw new Error('boss: no "' + a + '"'); M.body = M.body.split(a).join(b); return M; };
    // the pixels of a that differ from b (a part drawn over the rest)
    const capDiff = (name, w, h, ox, oy, fa, fb) => {
      const [c1, g1] = canvas(w, h), [c2, g2] = canvas(w, h);
      for (const [g, fn] of [[g1, fa], [g2, fb]]) { g.save(); g.translate(-ox, -oy); const old = D.use(g); fn(g); D.use(old); g.restore(); }
      const a = g1.getImageData(0, 0, w, h), b = g2.getImageData(0, 0, w, h);
      for (let i = 0; i < a.data.length; i += 4) if (a.data[i] === b.data[i] && a.data[i + 1] === b.data[i + 1] && a.data[i + 2] === b.data[i + 2] && a.data[i + 3] === b.data[i + 3]) a.data[i + 3] = 0;
      g1.putImageData(a, 0, 0); out.push({ name, w, h, ox, oy, mode: 'rgb', d: window.__px(c1) });
    };
    const fillp = (g, c) => { g.fillStyle = PALr[c]; };
    // the boss's name and bar (bossBar), the bar's fill, the arrow that points at the weak point
    ['MR. MIDNIGHT', 'KING CUCKOO', 'THUNDERHEAD', 'THE MANOR'].forEach((n, k) => cap(`bb_name_${k}`, 128, 24, 0, 0, g => G.bossBar.call(T(), n, 0)));
    for (let n = 0; n <= 102; n++) cap(`bb_fill_${n}`, 128, 24, 0, 0, g => D.rect(9, 14, n, 3, 'm'));
    cap('larrow', 32, 16, -24, -8, g => {
      fillp(g, '1'); g.beginPath(); g.moveTo(1, 0); g.lineTo(-9, -7); g.lineTo(-9, 7); g.fill();
      fillp(g, 'm'); g.beginPath(); g.moveTo(-1, 0); g.lineTo(-8, -5); g.lineTo(-8, 5); g.fill();
      R(g, -16, -2, 8, 4, '1'); R(g, -15, -1, 7, 2, 'm');
    });
    // ---- MR. MIDNIGHT: the aura (8 breaths), the body (cape, tail, waistcoat, collar, cane, gloves: 24 steps of its
    // flutter; the hem's f / 8 is run at f / 9 so that the two loop together), the face (hat down: its eyes glowing two
    // ways; hat up: the roar three ways; each lit or not), the hat (7 tilts), the juggling balls
    const MN = rep(meth('drawMidnight'), 'f / 8', 'f / 9');
    const mnAura = mk(MN, '    ', ['a dark aura']);
    const mnBody = mk(MN, '    ', ['the cape', 'the red lining', 'a ghostly tail', 'the waistcoat', 'the high collar', 'the cane', 'white gloves']);
    const mnFace = mk(MN, '    ', ['the head', 'the long curled moustache']);
    const mnHat = mk(MN, '    ', ['the towering top hat']);
    const B0 = { st: 'closed', t: 0, wind: 0, dead: 0, hit: 0 };
    for (let k = 0; k < 8; k++) cap(`mn_aura_${k}`, 160, 150, -80, -36, g => mnAura.call(T({ frame: k * Math.PI * 2 * 23 / 8 }), g, 0, 0, B0, false, 0, 0));
    for (let k = 0; k < 24; k++) cap(`mn_body_${k}`, 112, 112, -56, -8, g => mnBody.call(T({ frame: k * Math.PI * 2 * 9 / 24 }), g, 0, 0, B0, false, 0, 0));
    // faces: 0..3 hat down (glow m / l, lit or not), 4..9 hat up (mouth 5, 6, 7, lit or not)
    [[0, 0, 0], [0, 8, 0], [0, 0, 1], [0, 8, 1], [1, 0, 0], [1, 4, 0], [1, 9, 0], [1, 0, 1], [1, 4, 1], [1, 9, 1]].forEach(([open, f, fl], s) =>
      cap(`mn_face_${s}`, 48, 48, -24, -2, g => mnFace.call(T({ frame: f }), g, 0, 0, B0, !!open, 0, fl)));
    for (let k = 0; k < 7; k++) { const tl = (k - 3) / 2; cap(`mn_hat_${k}`, 48, 48, -24, -38, g => mnHat.call(T({ frame: 7 * Math.asin(tl / 1.5) }), g, 0, 22, B0, true, 0, 0)); }
    'pmx'.split('').forEach((c, k) => cap(`mn_ball_${k}`, 16, 16, -8, -8, g => { disc(g, 0, 0, 3, '1'); disc(g, 0, 0, 2, c); R(g, -1, -1, 1, 1, '7'); }));
    ['m', 'l'].forEach((c, k) => cap(`mn_bglow_${k}`, 16, 16, -8, -8, g => disc(g, 0, 0, 5, c)));
    for (const k of [0, 1]) cap(`mn_wind_${k}`, 16, 16, -8, -8, g => { disc(g, 0, 0, 7, '1'); disc(g, 0, 0, 6, k ? 'q' : 'p'); R(g, -1, -4, 3, 5, '7'); R(g, -1, 2, 3, 2, '7'); });
    // ---- KING CUCKOO: the dotted glow round it (2), each weight on its chain at each of its 7 heights, the pendulum's rod
    // (81 angles, from the pivot), the bob's glow (4 breaths) and the bob (lit, live, hit), the house (lit or not), the
    // crown's twinkle, a dancer, the door with the cuckoo out 0..14 (its beak open or shut), the dial (angry or not, lit
    // or not; its hands are drawn on it: 32 angles each)
    const CK = meth('drawCuckoo');
    const ckRing = mk(CK, '    ', ['a ghostly glow round it']), ckWt = mk(CK, '    ', ['the weights on their chains']);
    const ckDoor = mk(CK, '    ', ["the cuckoo's door"], 'const X = x;');
    const CKD = meth('drawCuckoo'); CKD.body = CKD.body.replace(/\n\s*const ma = f \/ \(chime[^\n]*/, () => '');
    if (CKD.body === CK.body) throw new Error('boss: the dial hands');
    const ckDial = mk(CKD, '    ', ['the dial'], 'const X = x;');
    const BC = o => Object.assign({ st: 'swing', t: 0, hp: 100, max: 100, sx: 0, sy: 0, pa: 0, hit: 0, dead: 0 }, o);
    for (const k of [0, 1]) cap(`ck_ring_${k}`, 96, 80, -48, -8, g => ckRing.call(T({ frame: k * 8 }), g, 0, 0, BC({}), 0));
    [[-15, 0], [15, 2]].forEach(([dx, ph], j) => { for (let o = -3; o <= 3; o++) {
      let f = 0; while (Math.round(Math.sin(f / 30 + ph) * 3) !== o) f++;
      cap(`ck_wt_${j * 7 + o + 3}`, 16, 56, dx - 8, 48, g => ckWt.call(T({ frame: f }), g, 0, 0, BC({}), 0));
    } });
    for (let k = 0; k <= 80; k++) { const pa = (k - 40) * 0.025; cap(`ck_rod_${k}`, 112, 64, -56, -4, g => { const bx = Math.round(Math.sin(pa) * 50), by = Math.round(Math.cos(pa) * 50); line(g, 0, 0, bx, by, '1', 2); line(g, 0, 0, bx, by, 'F'); }); }
    [-1, -1 / 3, 1 / 3, 1].forEach((v, k) => cap(`ck_bglow_${k}`, 64, 64, -32, -32, g => { glow(g, 0, 0, 24 + v * 2, 'm', 0.5); glow(g, 0, 0, 14, 'l', 0.45); }));
    for (let st = 0; st < 8; st++) { const fl = st & 1, live = st & 2, hit = st & 4; cap(`ck_bob_${st}`, 32, 32, -16, -16, g => {
      disc(g, 0, 0, 9, '1'); disc(g, 0, 0, 8, fl ? '7' : live ? 'm' : 'F'); disc(g, -2, -2, 4, fl ? '7' : live ? 'l' : 'n'); disc(g, 2, 3, 3, live ? 'n' : 'f');
      if (hit) { R(g, -4, -1, 3, 1, '1'); R(g, 2, -1, 3, 1, '1'); R(g, -1, 3, 3, 1, '1'); }
      else { R(g, -4, -2, 2, 3, '1'); R(g, 2, -2, 2, 3, '1'); R(g, -1, 2, 3, 3, '1'); R(g, 0, 3, 1, 1, live ? 'q' : 'e'); } }); }
    for (const fl of [0, 1]) cap(`ck_house_${fl}`, 128, 112, -64, -36, g => g.drawImage(G.baked(fl ? 'cuckooF' : 'cuckoo', 120, 104, 60, 34, (h, cx, cy) => G.cuckooHouse(h, cx, cy, fl)), -60, -34));
    cap('ck_tw', 16, 16, -8, -36, g => { R(g, -1, -30, 3, 1, '7'); R(g, 0, -31, 1, 3, '7'); });
    cap('ck_dnc', 16, 16, -8, -12, g => { R(g, -2, -7, 5, 6, '1'); R(g, -1, -7, 3, 5, '7'); R(g, -2, -2, 5, 1, '6'); R(g, -1, -5, 1, 1, '1'); R(g, 1, -5, 1, 1, '1'); R(g, -1, -1, 3, 1, '9'); });
    for (let out = 0; out <= 14; out += 2) for (const op of [0, 1]) { if (!out && op) continue;
      cap(`ck_door_${out ? out - 1 + op : 0}`, 48, 24, -40, -8, g => ckDoor.call(T({ frame: op * 4 }), g, 0, 0, BC(out ? { st: 'chime', t: 8 + out / 2 } : {}), 0)); }
    for (let k = 0; k < 4; k++) cap(`ck_dial_${k}`, 32, 32, -16, -16, g => ckDial.call(T({ frame: 0 }), g, 0, -31, BC(k & 1 ? { hp: 10 } : {}), k >> 1));
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; cap(`ck_mh_${k}`, 32, 32, -16, -16, g => { line(g, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9, '1'); R(g, 0, 0, 1, 1, 'n'); }); cap(`ck_hh_${k}`, 32, 32, -16, -16, g => line(g, 0, 0, Math.cos(a) * 6, Math.sin(a) * 6, '1', 2)); }
    // ---- THUNDERHEAD: the cloud (as it drifts, charges, or is lit), the lightning inside it (each puff, f % 7: the
    // pixels that differ from the plain cloud), the face (eyes either way, a blink, lit; charging: its mouth's glow in
    // 4 breaths), the heart (its glow, its core, its sparks turning), a rain drop, the strikes' marks and bolts
    const TH = meth('drawThunder');
    const thCloud = mk(TH, '    ', ['the cloud', 'a rim of light']), thFace = mk(TH, '    ', ['the face']);
    const BT = o => Object.assign({ st: 'drift', t: 0, strikes: [], cyc: 1, n: 0, hp: 100, max: 100 }, o);
    [[0, 0], [1, 0], [0, 1]].forEach(([ch, fl], s) => cap(`th_cloud_${s}`, 144, 80, -72, -28, g => thCloud.call(T({ frame: 10 }), g, 0, 0, BT({ st: ch ? 'charge' : 'drift' }), fl)));
    for (let k0 = 0; k0 < 5; k0++) for (let m = 0; m < 7; m++) {
      let F = 0; for (let n = 0; n < 7; n++) { const f = 23 * (k0 + 5 * n); if (f % 7 === m) { F = f; break; } }
      capDiff(`th_zap_${k0 * 7 + m}`, 144, 80, -72, -28, g => thCloud.call(T({ frame: F }), g, 0, 0, BT({ st: 'charge' }), 0), g => thCloud.call(T({ frame: 10 }), g, 0, 0, BT({ st: 'charge' }), 0));
    }
    for (let s = 0; s < 22; s++) {
      let ch, fl, look, f;
      if (s < 6) { ch = 0; fl = s >= 3 ? 1 : 0; const q = s % 3; look = q === 1 ? 1 : -1; f = q === 2 ? 0 : 100; }
      else { const q = s - 6, gp = q & 3, r = q >> 2; ch = 1; fl = r >> 1; look = r & 1 ? 1 : -1; f = 3 * Math.asin([-1, -1 / 3, 1 / 3, 1][gp]); if (f < 0) f += 3 * Math.PI * 2; }
      cap(`th_face_${s}`, 80, 48, -40, -2, g => thFace.call(T({ frame: f, C: { x: look * 1000, y: 0 } }), g, 0, 0, BT({ st: ch ? 'charge' : 'drift' }), fl));
    }
    [-1, -1 / 3, 1 / 3, 1].forEach((v, k) => cap(`th_hglow_${k}`, 80, 80, -40, -40, g => glow(g, 0, 0, 30 + v * 3, 'm', 0.5)));
    ['m', 'l', '7'].forEach((c, k) => cap(`th_heart_${k}`, 32, 32, -16, -16, g => { disc(g, 0, 0, 10, '1'); disc(g, 0, 0, 9, c); disc(g, -2, -2, 4, '7'); }));
    for (let k = 0; k < 8; k++) cap(`th_hsp_${k}`, 48, 48, -24, -24, g => { for (let i = 0; i < 4; i++) { const a = k / 8 * Math.PI / 2 + i * 1.57; line(g, Math.cos(a) * 11, Math.sin(a) * 11, Math.cos(a + 0.4) * 17, Math.sin(a + 0.4) * 17, 'l'); } });
    cap('th_rain', 16, 16, 0, 0, g => R(g, 0, 0, 1, 4, '3'));
    // the rain whole (period 120): one frame of ~10 columns in place of 40 one-tile sprites (only ~400 distinct tiles)
    for (let f = 0; f < 120; f++) cap(`th_rains_${f}`, 160, 128, -80, 28, g => { for (let i = 0; i < 40; i++) { const rx = -60 + ((i * 37 + f * 2) % 120), ry = 30 + ((i * 53 + f * 5) % 120); R(g, rx - (ry >> 3), ry, 1, 4, '3'); } });
    for (let rr = 8; rr <= 12; rr++) for (let ph = 0; ph < 6; ph++) for (const on of [0, 1]) cap(`th_ring_${(rr - 8) * 12 + ph * 2 + on}`, 32, 16, -16, -10, g => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + ph / 6 * Math.PI * 2 / 12; R(g, Math.round(Math.cos(a) * rr), Math.round(-3 + Math.sin(a) * rr * 0.4), 1, 1, on ? 'l' : 'n'); } });
    for (const on of [0, 1]) cap(`th_spot_${on}`, 16, 32, -8, -24, g => { R(g, -1, -22, 3, 12, on ? 'l' : 'n'); R(g, -1, -8, 3, 3, on ? 'l' : 'n'); });
    // the crackle under a strike's mark, a strip of 16 px tiles (boss.c storm_crackle builds the column in RAM): base
    // b = idx * 2 + e (idx 0..35: w 4, c n/l, p 0..8, q 0..1; 36..55: w 2, c n, p 0..4, q 0..3; e the rows' parity), tile v
    // of the strip: 0 whole, 1..15 rows from v only (the top end), 16..30 rows below v - 15 only (the bottom end)
    for (let b = 0; b < 112; b++) {
      const idx = b >> 1, e = b & 1, w4 = idx < 36, w = w4 ? 4 : 2, m = w4 ? 2 : 4, M = w * 2 + 1;
      const c = w4 && (idx >= 18) ? 'l' : 'n', p = w4 ? ((idx % 18) >> 1) : ((idx - 36) >> 2), q = w4 ? (idx & 1) : ((idx - 36) & 3);
      cap(`th_ck_${b}`, 16, 496, 0, 0, g => { for (let v = 0; v < 31; v++) for (let r = 0; r < 16; r++) {
        if (v >= 1 && v <= 15 && r < v) continue;
        if (v >= 16 && r >= v - 15) continue;
        if ((r & 1) !== e || (((r >> 1) + q) % m) !== 0) continue;
        R(g, 8 - w + ((p + 5 * r) % M), v * 16 + r, 1, 1, c);
      } });
    }
    // the mark's warning column (PR 6675): the red veil the bolt will fill, |x| < 13, its two edges a little stronger; 11
    // strengths (a0 = 0.06 + 0.03 lev), the left and right 16 px of it, cut into a strip like th_ck (boss.c storm_warn)
    for (let lev = 0; lev < 11; lev++) for (const side of [0, 1]) cap(`th_wc_${lev * 2 + side}`, 16, 496, 0, 0, g => {
      const a0 = 0.06 + lev * 0.03, ae = Math.min(0.7, a0 * 2.2), x0 = side ? 0 : 3, w = 13, ex = side ? 12 : 3;
      for (let v = 0; v < 31; v++) { const r0 = v >= 1 && v <= 15 ? v : 0, r1 = v >= 16 ? v - 15 : 16; if (r1 <= r0) continue;
        g.globalAlpha = a0; R(g, x0, v * 16 + r0, w, r1 - r0, 'p'); g.globalAlpha = ae; R(g, ex, v * 16 + r0, 1, r1 - r0, 'p'); }
      g.globalAlpha = 1; });
    // the cart's dashed outline standing in the column ("at this pace you will be here")
    cap('th_wout', 32, 32, -16, -24, g => { g.globalAlpha = 0.85; const dash = (x0, y0, w, h) => { for (let i = 0; i < w; i += 3) { R(g, x0 + i, y0, 2, 1, 'p'); R(g, x0 + i, y0 + h - 1, 2, 1, 'p'); } for (let i = 0; i < h; i += 3) { R(g, x0, y0 + i, 1, 2, 'p'); R(g, x0 + w - 1, y0 + i, 1, 2, 'p'); } };
      dash(-12, -16, 26, 13); disc(g, -6, -3, 3, '1'); disc(g, 8, -3, 3, '1'); g.globalAlpha = 1; });
    ['5', 'l'].forEach((c, k) => cap(`th_cd_${k}`, 16, 16, 0, 0, g => R(g, 0, 0, 1, 2, c)));
    for (const hot of [0, 1]) for (let dx = -16; dx <= 16; dx++) cap(`th_seg_${hot * 33 + dx + 16}`, 48, 24, -20, -2, g => { g.globalAlpha = hot ? 0.45 : 0.25; line(g, 0, 0, dx, 8, 'l', 7); g.globalAlpha = 1; line(g, 0, 0, dx, 8, 'l', hot ? 4 : 3); line(g, 0, 0, dx, 8, '7', hot ? 2 : 1); });
    for (const hot of [0, 1]) for (const dir of [-1, 1]) cap(`th_fork_${hot * 2 + (dir > 0 ? 1 : 0)}`, 48, 24, -24, -2, g => { let fx = 0, fy = 0; for (let m = 0; m < 3; m++) { const nx = fx + dir * (5 + m * 2), ny = fy + 6; line(g, fx, fy, nx, ny, hot ? '7' : 'l'); fx = nx; fy = ny; } });
    for (let bolt = 1; bolt <= 10; bolt++) cap(`th_imp_${bolt - 1}`, 64, 40, -32, -32, g => { const hot = bolt > 5; disc(g, 0, -2, hot ? 9 : 6, 'l'); disc(g, 0, -2, hot ? 5 : 3, '7'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI - Math.PI, rr = 10 + (10 - bolt) * 2; R(g, Math.round(Math.cos(a) * rr), Math.round(-3 + Math.sin(a) * rr * 0.6), 2, 2, i & 1 ? 'l' : '7'); } });
    // ---- THE MANOR (drawBoss's last branch): its lines picked out by what they draw and run as they are, the house cut
    // into what moves apart (walls behind and in front of the roof sink as it dies; the roof wobbles as it runs) ----
    {
      const src = G.drawBoss.toString(), i0 = src.indexOf('const x = Math.round(B.sx), y = this.manorY()'), i1 = src.indexOf('// where to shine', i0);
      if (i0 < 0 || i1 < 0) throw new Error('boss: the manor branch');
      const lines = src.slice(i0, i1).split('\n');
      const pick = sub => { const m = lines.filter(l => l.includes(sub)); if (m.length !== 1) throw new Error('boss: manor line "' + sub + '" ×' + m.length); return m[0]; };
      const block = sub => {   // the lines from the one holding sub to its closing brace
        const k = lines.findIndex(l => l.includes(sub)); if (k < 0) throw new Error('boss: manor block "' + sub + '"');
        let depth = 0, out = [];
        for (let j = k; j < lines.length; j++) { out.push(lines[j]); for (const ch of lines[j]) { if (ch === '{') depth++; if (ch === '}') depth--; } if (depth <= 0) break; }
        return out.join('\n');
      };
      const fn = body => GT.ev('(function(g, B, fl, x, y, wob, run, fx, h) { const S = this.S;\n' + body + '\n})');
      const MB = (o) => Object.assign({ k: 'manor', st: 'win', t: 0, hp: 3, max: 3, core: 120, coreMax: 120, win: [1, 1, 1], wo: -1, wcap: [0, 0, 0], open: 0, fw: 0, fq: null, dwind: 0, hit: 0, dead: 0 }, o || {});
      const wBack = fn(pick("R(g, x + 4, y + 26 + fx * 30, 88") + '\n' + pick('for (let k = 0; k < 10; k++) R(g, x + 6'));
      const roof = fn([pick("fill(g, '1'); g.beginPath(); g.moveTo(x - 4"), pick("fill(g, '2'); g.beginPath(); g.moveTo(x + 2"), pick("fill(g, '1'); for (let r = 0; r < 4; r++)"), pick("line(g, x + 2, y + 28, x + 48, y - 4 + wob")].join('\n'));
      const wFront = fn(pick("R(g, x + 6, y + 28 + fx * 30, 2,") + '\n' + pick("if (!fl) g.drawImage(this.baked('manorFace'"));
      const rTop = fn([pick("fill(g, '4'); for (let k = 2; k < 44; k += 3)"), pick('for (const [hx, hy] of [[30, 16]'), pick("R(g, x + 66, y - 2, 8, 20, '1')")].join('\n'));
      const vane = fn(pick('{ const vx = x + 48, vy = y - 8 + Math.round(wob)'));
      const smoke = fn(pick('if (!B.dead) for (let k = 0; k < 4; k++)').replace('for (let k = 0; k < 4; k++)', 'for (let k = 0; k < 1; k++)'));
      const winB = block('for (let i = 0; i < 3; i++) {');
      const wins = [0, 1, 2].map(i => fn(pick('const open0 = i =>') + '\n' + winB.replace('for (let i = 0; i < 3; i++)', `for (let i = ${i}; i <= ${i}; i++)`)));
      const doorPre = pick('const dx = x + 38, dy = y + 54;');
      const dFrame = fn(doorPre + '\n' + pick("R(g, dx - 2, dy - 2, 24, 40, '1')"));
      const eye = fn(doorPre + '\n' + pick("if (B.st === 'door' && B.t > 40) { R(g, dx, dy, 20, 36, '0')").replace(/^\s*if \(B\.st === 'door' && B\.t > 40\)/, ''));
      const mouthBg = fn(doorPre + '\nconst m = this.MQ;\n' + pick("R(g, dx, dy, 20, 36, 'e'); R(g, dx, dy + 14 - m / 2"));
      const teeth = fn(doorPre + '\nconst m = this.MQ;\n' + pick('for (let k = 0; k < 4; k++) { R(g, dx + 1 + k * 5, dy + 14 - m / 2'));
      const wheel = fn(pick('for (const wx of [x + 18, x + 78]) {').replace('for (const wx of [x + 18, x + 78])', 'for (const wx of [0])') + ' }');
      // walls (behind the roof / in front of it), lit or not; origin the house's (x, y)
      for (const f of [0, 1]) cap(`mh_wback_${f}`, 96, 64, 0, 24, g => wBack.call(T(), g, MB(), f, 0, 0, 0, 1, 0, 96));
      for (const f of [0, 1]) cap(`mh_wfront_${f}`, 96, 64, 0, 24, g => wFront.call(T(), g, MB(), f, 0, 0, 0, 1, 0, 96));
      // the roof and its trim at 13 wobbles (-1.5 .. 1.5 by 0.25); the vane's rooster swinging 5 ways (drawn at round(wob))
      for (let q = 0; q < 13; q++) cap(`mh_roof_${q}`, 112, 48, -8, -12, g => roof.call(T(), g, MB(), 0, 0, 0, (q - 6) / 4, 1, 0, 96));
      for (let q = 0; q < 13; q++) cap(`mh_rtop_${q}`, 112, 48, -8, -12, g => rTop.call(T(), g, MB(), 0, 0, 0, (q - 6) / 4, 1, 0, 96));
      for (let k = -2; k <= 2; k++) cap(`mh_vane_${k + 2}`, 32, 32, 32, -28, g => vane.call(T({ frame: 23 * Math.asin(k / 2 * 0.999) }), g, MB(), 0, 0, 0, 0, 1, 0, 96));
      // the chimney's smoke: one puff at t (0..47), the house running or not (see-through: dithered)
      for (const run of [0, 1]) for (let t = 0; t < 48; t++) cap(`mh_smoke_${run * 48 + t}`, 64, 48, 16, -40, g => smoke.call(T({ frame: t }), g, MB(), 0, 0, 0, 0, run, 0, 96));
      // the windows: 0 shut (pane n), 1 shut (pane m), 2 broken, 3 open (the sheet ghost), 4 open and being lit; the bar 0..16
      for (let i = 0; i < 3; i++) [0, 1, 2, 3, 4].forEach(s => {
        const fr = s === 1 ? 16 * i : 16 * ((i + 1) % 3), B = MB({ win: [1, 1, 1].map((v, j) => j === i && s === 2 ? 0 : 1), wo: s >= 3 ? i : -1, hit: s === 4 ? 3 : 0, wcap: [0, 0, 0] });
        cap(`mh_win_${i * 5 + s}`, 112, 64, 0, -8, g => wins[i].call(T({ frame: fr }), g, B, 0, 0, 0, 0, 1, 0, 96));
      });
      // the bar under an open window: drawn by the same line, at fill n / 16 (the window's own frame then covers nothing of it)
      for (let n = 0; n <= 16; n++) cap(`mh_wbar_${n}`, 32, 16, -16, -4, g => { R(g, -8, 10, 16, 2, '1'); R(g, -8, 10, n, 2, 'x'); });
      // the door: its frame; the eye (the red ring of the wind-up or not, looking left / ahead / right, lit or not); the mouth
      // gaping m = 2 .. 16 by 0.5 (behind the piece it throws) and its teeth (in front)
      cap('mh_dframe', 64, 64, 24, 40, g => dFrame.call(T(), g, MB(), 0, 0, 0, 0, 1, 0, 96));
      for (const ring of [0, 1]) for (const lk of [-1, 0, 1]) for (const f of [0, 1])
        cap(`mh_eye_${(ring * 3 + lk + 1) * 2 + f}`, 32, 48, 32, 48, g => eye.call(T({ frame: ring ? 4 : 0, C: { x: 38 + lk * 100, y: 0 } }), g, MB({ st: 'door', t: 50, dwind: ring ? 5 : 0 }), f, 0, 0, 0, 0, 0, 96));
      for (let q = 0; q <= 28; q++) cap(`mh_mbg_${q}`, 32, 48, 32, 48, g => mouthBg.call(Object.assign(T(), { MQ: 2 + q / 2 }), g, MB(), 0, 0, 0, 0, 1, 0, 96));
      for (let q = 0; q <= 28; q++) cap(`mh_teeth_${q}`, 32, 48, 32, 48, g => teeth.call(Object.assign(T(), { MQ: 2 + q / 2 }), g, MB(), 0, 0, 0, 0, 1, 0, 96));
      // a wheel (its centre the origin) at 16 turns of its four spokes
      for (let k = 0; k < 16; k++) cap(`mh_wheel_${k}`, 32, 32, -16, -16, g => wheel.call(T({ frame: 3 * k / 16 * Math.PI / 2 }), g, MB(), 0, 0, -90, 0, 1, 0, 96));
    }
  }
  if (which === 'amb') {
    // the backdrop's movers (src/amb.c, game.js drawAmbient): drawn by the browser's own lines, frame by frame
    const hsh = GT.hsh;
    // fireworks over the bay (pier): the burst in raw indices (3 its colour, 4 the second colour, 5 white), coloured by
    // the palette it is drawn in (FWPAL0 + colour); u = t - 26 in steps of 2; big or not
    for (const big of [0, 1]) for (let u = 0; u < 64; u += 2) {
      cap(`fw${big}_${u >> 1}`, 128, 128, -64, -64, g => {
        const col = 'p', col2 = 'q', x = 0, y = 0, r = Math.min(big ? 40 : 28, u * (big ? 1.8 : 1.4)), fade = u > 40 ? (u - 40) / 24 : 0, nn = big ? 28 : 18;
        glow(g, x, y, (big ? 46 : 34) + u * 0.3, col, 0.5 * Math.max(0, 1 - u / 40) ** 2); if (u < 6) glow(g, x, y, 18 - u * 2, '7', 0.7);
        for (let i = 0; i < nn; i++) { const a = i / nn * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r + u * u * 0.004 * 3; if (fade > 0 && hsh(i, u) < fade) continue; R(g, Math.round(px), Math.round(py), 2, 2, u < 30 ? col : col2); if (u < 34) R(g, Math.round(x + Math.cos(a) * r * 0.82), Math.round(y + Math.sin(a) * r * 0.82 + u * u * 0.01), 1, 1, col); R(g, Math.round(x + Math.cos(a) * r * 0.6), Math.round(y + Math.sin(a) * r * 0.6 + u * u * 0.006), 1, 1, u < 20 ? '7' : col); }
      }, 'pidx');
      // its reflection in the sea: the dots half as tall, upside down (origin: where the burst's centre falls)
      cap(`fwm${big}_${u >> 1}`, 128, 64, -64, -32, g => {
        const r = Math.min(big ? 40 : 28, u * (big ? 1.8 : 1.4)), fade = u > 40 ? (u - 40) / 24 : 0, nn = big ? 28 : 18;
        for (let i = 0; i < nn; i++) { const a = i / nn * Math.PI * 2, px = Math.cos(a) * r, py = Math.sin(a) * r + u * u * 0.004 * 3; if (fade > 0 && hsh(i, u) < fade) continue; if ((u + i) % 3) R(g, Math.round(px), Math.round(-py * 0.5), 2, 1, 'q'); }
      }, 'pidx');
    }
    // the rocket going up: its head and five sparks behind, v px a frame (origin: the head)
    for (const [vi, v] of [[0, 2.5], [1, 3.5], [2, 4.5]]) for (let t = 0; t < 26; t++) cap(`fwr${vi}_${t}`, 16, 48, -8, -4, g => { const hx = Math.round(Math.sin(t / 3)); for (let i = 0; i < 6; i++) if (t - i >= 0) R(g, Math.round(Math.sin((t - i) / 3)) - hx, Math.round(i * v), 1, 2, i ? 'n' : 'l'); });
    // the parade's fireworks (the bonus run): a line of sparks going up, the burst (t 24..79, steps of 2)
    for (let t = 0; t < 24; t++) cap(`fbr_${t}`, 16, 80, -8, -72, g => { for (let i = 0; i < t; i += 3) R(g, 0, 70 - i * 3 - 70, 1, 2, '8'); });
    for (let t = 24; t < 80; t += 2) cap(`fb_${(t - 24) >> 1}`, 80, 80, -40, -40, g => {
      const col = 'p', r = Math.min(22, (t - 24) * 1.2), a = 1 - Math.max(0, t - 56) / 24;
      glow(g, 0, 0, 30, col, 0.4 * Math.max(0, 1 - (t - 24) / 50) ** 2); g.globalAlpha = a;
      for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; R(g, Math.cos(an) * r, Math.sin(an) * r + (t - 24) * 0.1, 2, 2, col); R(g, Math.cos(an) * r * 0.6, Math.sin(an) * r * 0.6, 1, 1, '7'); } g.globalAlpha = 1;
    }, 'pidx');
    // shooting stars (stars): the streak at step t (origin: its head)
    for (let t = 0; t < 26; t++) cap(`sst_${t}`, 64, 32, -56, -24, g => { const hx = Math.round(t * 4.2), hy = Math.round(t * 1.6); for (let i = 0; i < 12; i++) { const tt = t - i * 0.7; if (tt < 0) break; R(g, Math.round(tt * 4.2) - hx, Math.round(tt * 1.6) - hy, 1, 1, i < 2 ? '7' : i < 5 ? '6' : '4'); } });
    // crows: crossing the moon over the graveyard (wings up, down), and over the manor
    for (const up of [0, 1]) cap(`crowg_${up}`, 16, 16, -8, -8, g => { R(g, -2, 0, 5, 2, '0'); R(g, -4, 0, 2, 1, '0'); line(g, 0, 0, 3, up ? -4 : 3, '0'); line(g, 0, 0, -2, up ? -4 : 3, '0'); R(g, 3, 0, 2, 1, '0'); });
    for (const w of [0, 1]) cap(`crowm_${w}`, 16, 16, -8, -8, g => { R(g, 0, 0, 4, 2, '0'); R(g, -1, 0, 1, 1, '0'); R(g, 1, -1 - w * 2 + 1, 2, 1, '0'); R(g, 2, -2 + w * 2, 3, 1, '0'); R(g, -3, 1 - w, 3, 1, '0'); });
    // fireflies over the reeds (lake): the glow at 8 strengths
    for (let k = 1; k <= 8; k++) cap(`ffly_${k - 1}`, 16, 16, -8, -8, g => { glow(g, 0, 0, 6, 'g', 0.55 * k / 8); R(g, 0, 0, 1, 1, 'l'); });
    // swan boats (lake): each of the three, 80 steps of 2 frames (each wave a whole number of times round in 160)
    { const P = 160; let src = G.drawSwanBoat.toString().replace(/^drawSwanBoat\s*\(/, 'function (');
      src = src.replace(/f \/ (\d+)/g, (m, k) => `window.__w(${k})`);
      const swan = GT.ev('(' + src + ')');
      window.__w = k => window.__F / P * Math.PI * 2 * Math.max(1, Math.round(P / (Math.PI * 2 * k)));
      for (let k = 0; k < 3; k++) for (let s = 0; s < 80; s++) cap(`swan${k}_${s}`, 48, 48, -24, -32, g => { window.__F = s * 2; swan.call(G, g, 0, 0, k, s * 2); });
    }
    // will-o'-the-wisps (grave): the tail's lean (5) × the flicker
    for (const fl of [0, 1]) for (let s = 0; s < 5; s++) cap(`wisp_${fl * 5 + s}`, 32, 32, -16, -16, g => { const sn = (s - 2) / 2;
      for (let t = 1; t < 5; t++) R(g, Math.round(-sn * t), Math.round(t * 2), 1, 1, t < 3 ? 'C' : 'i');
      glow(g, 0, 0, fl ? 13 : 11, 'C', 0.45); glow(g, 0, 0, 5, 'B', 0.5); disc(g, 0, 0, fl ? 3 : 2, 'i'); disc(g, 0, -1, 2, 'C'); R(g, 0, -(fl ? 4 : 3), 1, 2, 'B'); R(g, 0, -1, 1, 1, '7'); });
    // lightning: the storm's (deep in the far clouds: its shape from lx mod 11), the manor's (8 shapes, white then pale)
    for (let v = 0; v < 11; v++) cap(`bolts_${v}`, 96, 112, -48, 0, g => { let bx = 0, by = 0; for (let k = 0; k < 8; k++) { const nx = bx + ((k * 13 + v) % 11) - 5, ny = by + 12; line(g, bx, by, nx, ny, '6'); bx = nx; by = ny; } });
    for (const c of ['7', '6']) for (let v = 0; v < 8; v++) cap(`boltm${c === '7' ? 0 : 1}_${v}`, 128, 112, -64, 0, g => { const bx = 40 + (v * 97) % 240; let x = 0, y = 0; for (let i = 0; i < 14; i++) { const nx = x + (hsh(i, bx) - 0.5) * 12, ny = y + 6; line(g, x, y, nx, ny, c); if (i === 5) { let x2 = nx, y2 = ny; for (let j = 0; j < 5; j++) { const q = x2 + 4 + hsh(j, bx + 1) * 5; line(g, x2, y2, q, y2 + 5, '5'); x2 = q; y2 += 5; } } x = nx; y = ny; } });
    // the portraits' eyes (halls): looking dx -1..1, dy 0..1; a pair or one
    for (const sep of [8, 0]) for (let dy = 0; dy < 2; dy++) for (let dx = -1; dx <= 1; dx++) cap(`peye${sep ? 0 : 1}_${dy * 3 + dx + 1}`, 16, 16, -4, -4, g => { for (const ex of sep ? [0, sep] : [0]) { R(g, ex - 1, 0, 3, 2, 'D'); R(g, ex + dx, dy, 1, 1, '0'); } });
    // the attic's round windows: rain streaming down the glass (14 steps), the lightning (fl 3, fl 1-2)
    for (let p = 0; p < 14; p++) cap(`arain_${p}`, 32, 32, -16, -16, g => { g.fillStyle = BB.PAL['5']; for (let i = 0; i < 10; i++) { const rx = -14 + (i * 7) % 28, ry = -14 + ((p * 2 + i * 13) % 28); if (rx * rx + ry * ry < 196) g.fillRect(rx, ry, 1, 3); } });
    // the funhouse mirrors (mirror): Stella and her cart, flipped, stretched tall (4 stretches) at 0.3, cut to the pane:
    // 18 cuts on the left (the pane's left edge at xa = -16..18 from her), 17 on the right (its right edge -18..14), whole
    // (origin: her x, the pane's y + 92)
    { const cuts = [[-999, 999]]; for (let xa = -14; xa <= 18; xa += 2) cuts.push([xa, xa + 48]); for (let xb = -18; xb <= 14; xb += 2) cuts.push([xb - 48, xb]);
      for (let sl = 0; sl < 4; sl++) cuts.forEach((c, ci) => cap(`mref${sl}_${ci}`, 64, 96, -32, -88, g => {
        g.save(); g.beginPath(); g.rect(Math.max(-32, c[0]), -92, Math.min(32, c[1]) - Math.max(-32, c[0]), 112); g.clip(); g.globalAlpha = 0.3;
        g.scale(-1, 1.25 + sl * 0.5 / 3); D.spr('lumi', -15, -28); D.spr('cart0', -16, -14, { tint: { q: '5', p: '6', r: '4', m: '7' } });
        g.restore(); g.globalAlpha = 1; })); }
    // the circus's spotlights: a cone from the top, 32 angles (π/2 ± 0.6) (origin: its apex)
    for (let j = 0; j < 32; j++) cap(`spot_${j}`, 448, 208, -224, 0, g => {
      const a = Math.PI / 2 + (j / 31 * 2 - 1) * 0.6;
      const gr = g.createRadialGradient(0, 0, 4, 0, 0, 300); gr.addColorStop(0, 'rgba(' + BB.RGB.l + ',0.3)'); gr.addColorStop(0.6, 'rgba(' + BB.RGB.l + ',0.14)'); gr.addColorStop(1, 'rgba(' + BB.RGB.l + ',0)'); g.fillStyle = gr;
      for (const [w, al] of [[0.12, 1], [0.16, 0.45]]) { g.globalAlpha = al; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 300, Math.sin(a - w) * 300); g.lineTo(Math.cos(a + w) * 300, Math.sin(a + w) * 300); g.fill(); }
      g.globalAlpha = 1; });
    for (const hi of [0, 1]) cap(`aflash_${hi}`, 96, 96, -48, -48, g => { glow(g, 0, 0, 40, '6', hi ? 0.6 : 0.4); disc(g, 0, 0, 16, hi ? '7' : '6'); R(g, -16, -1, 33, 2, '1'); R(g, -1, -16, 2, 33, '1'); });
  }
  if (which === 'beam') {
    // the flashlight's beam: lamp at the origin, aimed q × 0.04 from -0.72, the battery in 10 steps (its length and
    // width), drawn by the browser's own beamPix into its 320×240 canvas (lamp at 160, 120) and cut out
    const o = { };
    for (let b = 0; b < 10; b++) for (let q = 0; q <= 26; q++) {
      const bat = 5 + b * 10, a = -0.72 + q * 0.04, len = 40 + bat * 0.9, h = (10 + bat * 0.08) * Math.PI / 180;
      const bf = G.beamPix.call(o, 160, 120, a, len, h, 0.96, bat < 25, false, 240);
      const x0 = bf.x - 160, y0 = bf.y - 120;
      cap(`beam_${b * 27 + q}`, bf.w || 1, bf.h || 1, x0, y0, g => { g.drawImage(o._bc[0], bf.x, bf.y, bf.w, bf.h, x0, y0, bf.w, bf.h); });
      cap(`beamb_${b * 27 + q}`, bf.w || 1, bf.h || 1, x0, y0, g => { g.drawImage(o._bc[0], bf.x, bf.y, bf.w, bf.h, x0, y0, bf.w, bf.h); });
    }
  }
  return out;
}

// ---------------- in Node: the dither, the frames ----------------
// see-through pixels: opaque from SOLID up, left out below it (no dither)
const SOLID = 176;
function solidAlpha(d, w, h) {
  for (let o = 3; o < d.length; o += 4) d[o] = d[o] >= SOLID ? 255 : 0;
}
// the beam: its bright core (the browser's opacity 128 up), shown every frame; its body is beamBody
function beamSolid(d, w, h) {
  for (let o = 3; o < d.length; o += 4) d[o] = d[o] >= 128 ? 255 : 0;
}
// the beam's body (こあ 2026-12-16「ライトの表現だけはいい感じに」): the cone between its core and its faint end, solid,
// shown every other frame (draw.c draw_beam) — the NEOGEO's own see-through, half the light over the stage under it
const BODY_LO = 48;
function beamBody(d, w, h) {
  for (let o = 3; o < d.length; o += 4) d[o] = d[o] >= BODY_LO && d[o] < 128 ? 255 : 0;
}
// the beam's colours (256 steps from pale yellow to white, beamPix) onto one ramp of 15, so that every beam tile shares one
// palette: the nearest of 15 colours spaced along the ramp's own path
let RAMP = null;
function rampBeam(d) {
  if (!RAMP) {   // l → D → 7 (the light), m → l (a weak cell's warmer light): BB.PAL
    const l = [255, 242, 122], D = [249, 246, 232], W = [255, 255, 255], m = [255, 210, 63], mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    RAMP = [];
    for (let i = 0; i < 6; i++) RAMP.push(mix(l, D, i / 5));
    for (let i = 1; i < 5; i++) RAMP.push(mix(D, W, i / 4));
    for (let i = 0; i < 5; i++) RAMP.push(mix(m, l, i / 5));
  }
  for (let o = 0; o < d.length; o += 4) {
    if (!d[o + 3]) continue;
    let bi = 0, bd = Infinity; for (let i = 0; i < RAMP.length; i++) { const q = RAMP[i], e = (d[o] - q[0]) ** 2 + (d[o + 1] - q[1]) ** 2 + (d[o + 2] - q[2]) ** 2; if (e < bd) { bd = e; bi = i; } }
    d[o] = RAMP[bi][0]; d[o + 1] = RAMP[bi][1]; d[o + 2] = RAMP[bi][2];
  }
}
// a frame drawn in the stand-in colours (p, q, 7: PIDX) to raw indices 3, 4, 5 (the nearest; slots 1, 2 are the text's), cropped (mode 'idx')
let PIDX = null;
function toIdx(d, w, h) {
  const ix = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let i = 0; i < w * h; i++) { if (!d[i * 4 + 3]) continue;
    let bi = 0, bd = Infinity; PIDX.forEach((q, k) => { const e = (d[i * 4] - q[0]) ** 2 + (d[i * 4 + 1] - q[1]) ** 2 + (d[i * 4 + 2] - q[2]) ** 2; if (e < bd) { bd = e; bi = k; } });
    ix[i] = bi + 3; const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { mode: 'idx', d: ix, box: x1 < 0 ? { x0: 0, y0: 0, w: 1, h: 1 } : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}
// Things the browser draws see-through as a whole (the peeker's shimmer, the manor's smoke) are the thing itself, not
// a glow round it: they stay, solid where they are at least 0.6 of their own strongest (over all the frames of the set,
// so that a fade still fades). The glows and veils round things (the ghosts' auras, the lamps', the spotlights, the
// bosses' halos) are left out (solidAlpha drops them).
const GLOWS = /^(ga_|gl_|head|sglow|it_batglow|cpg|handg|mn_aura|ck_bglow|th_hglow|spot|aflash|th_seg)/;
// the will-o'-the-wisps: drawn see-through all through their flicker (the fireworks' sparks are opaque already)
const SPARKS = /^wisp/;
const group = n => n.replace(/_?\d+$/, '');
// the thunderhead's warning column (th_wc_<lev·2+side>): its veil left out, its two edges kept, dashed while it is weak
function warnCol(d, w, h, lev) {
  let mx = 0; for (let o = 3; o < d.length; o += 4) if (d[o] > mx) mx = d[o];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4 + 3; d[o] = mx && d[o] >= mx * 0.9 && (lev >= 5 || (y & 3) < 2) ? 255 : 0; }
}
async function capture(p, which) {
  if (!PIDX) PIDX = await p.evaluate(() => ['p', 'q', '7'].map(l => BB.RGB[l]));
  const r = await p.evaluate(pageCaptures, which);
  const gmax = {};
  for (const f of r) { const d = Buffer.from(f.d, 'base64'), k = group(f.name); let m = gmax[k] || 0; for (let o = 3; o < d.length; o += 4) if (d[o] > m) m = d[o]; gmax[k] = m; }
  return r.map(f => {
    const d = Buffer.from(f.d, 'base64'), k = group(f.name);
    if (f.name.startsWith('beam_')) { rampBeam(d); beamSolid(d, f.w, f.h); }
    else if (f.name.startsWith('beamb_')) { rampBeam(d); beamBody(d, f.w, f.h); }
    else if (k === 'th_wc') warnCol(d, f.w, f.h, +f.name.slice(6) >> 1);
    else if (SPARKS.test(f.name)) {   /* (each frame by its own strongest; the faint last frames of a fade left out) */
      let m = 0; for (let o = 3; o < d.length; o += 4) if (d[o] > m) m = d[o];
      const t = m < gmax[k] * 0.25 ? 256 : Math.max(8, Math.round(m * 0.5)); for (let o = 3; o < d.length; o += 4) d[o] = d[o] >= t ? 255 : 0; }
    else if (gmax[k] < SOLID && !GLOWS.test(f.name)) { const t = Math.max(8, Math.round(gmax[k] * 0.6)); for (let o = 3; o < d.length; o += 4) d[o] = d[o] >= t ? 255 : 0; }
    else solidAlpha(d, f.w, f.h);
    if (f.mode === 'pidx') return Object.assign(f, toIdx(d, f.w, f.h, f.pidx));
    return Object.assign(f, { d });
  });
}
module.exports = { capture, solidAlpha, pageCaptures };
