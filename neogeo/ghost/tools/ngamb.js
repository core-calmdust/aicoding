// GHOST TRAIN (NEOGEO): what moves in the backdrops (game.js drawWorld / drawAmbient), drawn by the browser version's
// own code into the layers of ngbg.js, one picture per phase of a clock (nph phases of step frames, game frames).
// The NEOGEO layers scroll at 0.15 (farsky), 0.35 (mid) or not at all (moon), so a thing the browser slides at
// another rate goes into the nearest of them, at a place of its own in the layer's 640 px (drawn again 640 to either
// side, so that it crosses the seam whole). A clock's period is a whole number of each thing's own cycles: where the
// browser's are not (a wheel that turns at f / 600), the phase sets the angle instead of the frame.
// What moves on its own across the screen (boats, crows, fireworks, shooting stars) is not here: those are sprites.
//   per theme: { farsky: { nph, step, back(g, f), front(g, f) }, mid: { …, rain(g, k) }, moon: { nph, step, front } }
//   rain: 8 pictures the hardware steps through by itself (auto-animation, a step every 2 frames)
//   y: farsky = screen y + 14, mid = screen y + 12, moon = screen y (the browser's own numbers, at camera 0, 0)
'use strict';
function amb() {
  const T = window.__GT, G = T.G, R = T.R, PI2 = Math.PI * 2;
  const shared = {}, gearC = {}, horseC = {};
  // a stand-in for the game at frame f (the drawing methods read this.S)
  const at = (f, o) => { const s = Object.create(G); s.S = Object.assign({ frame: f, cam: { x: 0, y: 0 }, stage: 1, mode: 'play', C: { x: -999, y: 0 }, t: 0 }, o || {}); s._baked = shared; s._gearC = gearC; s._horseC = horseC; return s; };
  const wrap = (x, fn) => { for (const d of [-640, 0, 640]) fn(x + d); };
  const shift = (g, dy, fn) => { g.save(); g.translate(0, dy); fn(); g.restore(); };
  // source with some of its text replaced (a phase in place of the frame, no cut-off at the screen's right edge)
  const pat = (src, pats) => { for (const [a, b] of pats) { if (!src.includes(a)) throw new Error('ngamb: no "' + a + '"'); src = src.split(a).join(b); } return src.replace(/\bSW \+/g, '9999 +'); };
  const method = (name, pats) => T.ev('(function ' + pat(G[name].toString(), pats || []).replace(/^[a-zA-Z]+\s*\(/, '(') + ')');
  // one theme's branch of drawAmbient, as function (g) with this = a stand-in
  const amb = (th, pats) => {
    const src = G.drawAmbient.toString(), k0 = src.indexOf(`th === '${th}'`), b0 = src.indexOf('{', k0);
    let d = 0, i = b0; for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; }
    return T.ev(`(function (g) { const S = this.S, f = S.frame, cx = S.cam.x; ${pat(src.slice(b0 + 1, i), pats || [])} })`);
  };
  const ph = (f, P, n) => f / P * PI2 * (n || 1);   // an angle that goes round n times in the clock's period P
  // f / N as the browser has it, bent to a whole number of turns in the clock's period window.__P (the nearest, at least one)
  window.__W = (f, N) => f / window.__P * PI2 * Math.max(1, Math.round(window.__P / (PI2 * N)));
  const A = {};

  // MOONLIT MIDWAY: the ferris wheel behind the far strip turns (its cars dark on the first stage: the park's lights
  // are out); string lights swing over the midway, blinking
  { const P = 384, fer = method('drawFerris', [['a0 = S.frame / 600', 'a0 = window.__a0']]), lights = amb('midway', [['540 + 540) % 540 - 60', '640 + 640) % 640 - 60'], ['k * 90', 'k * 91.43'], ['k < 6', 'k < 7']]);
    A.midway = {
      farsky: { nph: 24, step: 16, back(g, f) { window.__a0 = ph(f, P) / 10; wrap(250, x => fer.call(at(f, { stage: 0 }), g, x, 110)); } },
      mid: { nph: 4, step: 16, front(g, f) { shift(g, 12, () => lights.call(at(f), g)); } },
    };
  }
  // CAROUSEL CIRCLE: the carousel, the chair swing and the helter-skelter turn and chase their bulbs behind the far
  // strip (the carousel's horses and the swing's chairs repeat after half a turn)
  { const P = 384,
      car = method('drawCarousel', [['a0 = f / 160', 'a0 = window.__a0'], ['f / 18', 'window.__b']]),
      swi = method('drawSwinger', [['a0 = f / 70', 'a0 = window.__a1'], ['f / 90', 'window.__c']]),
      hel = method('drawHelter');
    A.carousel = { farsky: { nph: 48, step: 8, back(g, f) {
      window.__a0 = ph(f, P, 0.5); window.__b = ph(f, P, 3); window.__a1 = ph(f, P); window.__c = ph(f, P);
      const s = at(f); wrap(110, x => car.call(s, g, x, 78, 1)); wrap(330, x => swi.call(s, g, x, 78)); wrap(540, x => hel.call(s, g, x, 78));
    } } };
  }
  // CLOCKWORK HALL: the brass wheels turn behind the far strip (each a whole number of its own teeth a period; the
  // meshed ones the other way), the cuckoos come out on the hour; the grandfather clocks' pendulums swing
  { const P = 480;
    window.__gs = (sp, per) => { const k = Math.max(1, Math.round(P * Math.abs(sp) / per)); return window.__f / P * k * per * Math.sign(sp); };
    const gears = method('drawGears', [['(f * speed) % per', 'window.__gs(speed, per) % per'], ['k * 600 - ox', 'k * 640 - ox'], ['k * 760 - ox2', 'k * 640 - ox2']]);
    const MOON = '{ const sy = -Math.round(S.cam.y * 0.05);', noMoon = [MOON, 'if (0) { const sy = 0;'];
    const cuck = amb('clock', [['const sw = Math.sin', 'const sw0 = Math.sin'], ['for (const base of [mo, mo + 640]) for (let x = 0; x < 640; x += 213)', 'if (0) for (;;)'], noMoon]);
    const pend = amb('clock', [['const sw = Math.sin(f / 30 * Math.PI)', 'const sw = Math.sin(window.__p)'], ['const cuck = (f % 240) < 60', 'const cuck = 0'], noMoon]);
    // the moonlight from the great clock window (still on the screen, as the moon is): its halo, two shafts, the dust in them
    const moon = amb('clock', [['for (const base of [mo, mo + 640]) for (let x = 0; x < 640; x += 213)', 'if (0) for (;;)'], ['const cuck = (f % 240) < 60', 'const cuck = 0'], ['Math.sin(f / 40 + i)', 'Math.sin(__W(f, 40) + i)']]);
    // the well under the gallery (drawPit): the two great pendulums, the oil lanterns, between the far strip and the near
    const pit = method('drawPit', [['Math.sin(f / 52 + ph)', 'Math.sin(__W(f, 52) + ph)'], ['Math.cos(f / 52 + ph)', 'Math.cos(__W(f, 52) + ph)'], ['Math.sin(f / 7 + lx) * Math.sin(f / 13 + lx * 2)', 'Math.sin(__W(f, 7) + lx) * Math.sin(__W(f, 13) + lx * 2)']]);
    A.clock = {
      farsky: { nph: 32, step: 15, back(g, f) { window.__f = f; shift(g, 14, () => gears.call(at(f), g, 0, 0)); }, front(g, f) { window.__P = P; shift(g, 14, () => { pit.call(at(f), g, 0, 0); cuck.call(at(f), g); }); } },
      mid: { nph: 20, step: 3, front(g, f) { window.__p = ph(f, 60); shift(g, 12, () => pend.call(at(f), g)); } },
      moon: { nph: 70, step: 8, front(g, f) { window.__P = 560; moon.call(at(f), g); } },
    };
  }
  // FERRIS WHEEL: the giant wheel behind the far strip (two spokes' turn a period, so that the hub's star comes round
  // too), its bulbs chasing, the gondolas swinging
  { const P = 512, big = method('drawBigWheel', [['a0 = f / 900', 'a0 = window.__a0'], ['f / 40', 'window.__sw']]);
    A.ferris = { farsky: { nph: 32, step: 16, back(g, f) { window.__a0 = ph(f, P) / 8; window.__sw = ph(f, P, 2); wrap(250, x => big.call(at(f), g, x, 132)); } } };
  }
  // THE GRAVEYARD: the cemetery gate behind the near strip, its leaves creaking to and fro; the mist lying between the
  // stones (it stands: the browser's drifts)
  { const P = 448, gate = method('drawGraveGate'), mist = amb('grave', [['for (let i = 0; i < 7; i++)', 'if (0) for (;;)'], ['for (let k = 0; k < 3; k++) { const per = 520', 'if (0) for (let k = 0; k < 3; k++) { const per = 520']]);
    A.grave = { mid: { nph: 32, step: 14, back(g, f) { const s = at(f); wrap(250, x => gate.call(s, g, x, 216, ph(f, P) * 70)); }, front(g) { shift(g, 12, () => mist.call(at(0), g)); } } };
  }
  // MANOR HALLS: the moonlight's shafts (still), the candelabras' flames flickering
  { const P = 11, halls = amb('halls', [['fill(g, \'6\'); for (let i = 0; i < 24; i++)', 'if (0) for (let i = 0; i < 24; i++)'], ['const ccx = S.C.x - S.cam.x', 'return; const ccx = S.C.x - S.cam.x']]);
    A.halls = { mid: { nph: 11, step: 1, front(g, f) { shift(g, 12, () => halls.call(at(f), g)); } } };
  }
  // HALL OF MIRRORS: the chandeliers' candles flicker
  { const ch = method('drawChandelier');
    A.mirror = { mid: { nph: 8, step: 4, front(g, f) { const s = at(f); for (let k = 0; k < 3; k++) wrap(Math.round(k * 640 / 3) + 60, x => ch.call(s, g, x, 24, k)); } } };
  }
  // BIG TOP: the trapeze bars swing between their masts
  { const P = 288, tr = method('drawTrapeze', [['f / 46', 'window.__t']]);
    A.circus = { mid: { nph: 36, step: 8, front(g, f) { window.__t = ph(f, P); const s = at(f); for (let k = 0; k < 2; k++) wrap(k * 320 + 80, x => tr.call(s, g, x, 0, k)); } } };
  }
  // SWAN LAKE: the moon's road on the water (under the still moon): its soft column, the glints that swell and die away
  // on it and out across the lake; the mist lies low over the water
  { const P = 384, off = [['for (let k = 0; k < 5; k++)', 'if (0) for (;;)'], ['for (let k = 0; k < 3; k++)', 'if (0) for (;;)'], ['for (let i = 0; i < 10; i++)', 'if (0) for (;;)']];
    const road = amb('lake', off.concat([['Math.sin(f / 50 + y', 'Math.sin(__W(f, 50) + y'], ['ph = f / (34 + (i % 7) * 6)', 'ph = __W(f, 34 + (i % 7) * 6)'], ['Math.sin(f / 40 + i * 1.3)', 'Math.sin(__W(f, 40) + i * 1.3)'],
      ['Math.sin(f / (50 + (i % 5) * 9)', 'Math.sin(__W(f, 50 + (i % 5) * 9)'], ['Math.sin(f / 60 + i) * 2', 'Math.sin(__W(f, 60) + i) * 2']]));
    const mist = amb('lake', [['for (let y = 141; y < 240; y += 6)', 'if (0) for (;;)'], ['glow(g, 226, 141 + sy, 14,', 'if (0) glow(g, 226, 141 + sy, 14,'], ['for (let i = 0; i < 80; i++)', 'if (0) for (;;)'], ['for (let i = 0; i < 36; i++)', 'if (0) for (;;)'], ['for (let k = 0; k < 3; k++)', 'if (0) for (;;)'], ['for (let i = 0; i < 10; i++)', 'if (0) for (;;)']]);
    A.lake = {
      moon: { nph: 64, step: 6, front(g, f) { window.__P = P; road.call(at(f), g); } },
      mid: { front(g) { shift(g, 12, () => mist.call(at(0), g)); } },
    };
  }
  // TUNNEL OF TERROR: eyes open in the dark now and then
  { const ey = amb('tunnel', [['960 + 960) % 960 - 60', '640 + 640) % 640 - 60'], ['i * 120', 'i * 107'], ['i < 8', 'i < 6']]);
    A.tunnel = { mid: { nph: 37, step: 8, front(g, f) { shift(g, 12, () => ey.call(at(f), g)); } } };
  }
  // THE BELFRY: the bells sway in their arches, their wheels turning with them, the ropes swaying below
  { const P = 256, bells = amb('belfry', [['f / (ring ? 10 : 40)', '(ring ? 0 : window.__b)'], ['f / 37', 'window.__r']]);
    A.belfry = { mid: { nph: 32, step: 8, front(g, f) { window.__b = ph(f, P); window.__r = ph(f, P); shift(g, 12, () => bells.call(at(f), g)); } } };
  }
  // STAR COASTER: the constellations sparkle along their lines (still in the sky, with the moon)
  { const st = amb('stars', [['for (let k = 0; k < 2; k++)', 'if (0) for (;;)']]);
    A.stars = { moon: { nph: 60, step: 8, front(g, f) { st.call(at(f), g); } } };
  }
  // STORM CLOUDS: rain across the whole sky, slanting (2 px right and 14 down a step of the hardware's; the drops a
  // pattern that the eight steps bring back onto itself)
  const rainField = (g, k, n, dx, dy, w, h, c, seed) => {
    let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const drops = []; for (let i = 0; i < n; i++) drops.push([rnd() * 640 | 0, rnd() * 8 * dy | 0]);
    for (const [x0, y0] of drops) for (let m = -3; m <= 3; m++) { const x = ((x0 + m * 8 * dx + k * dx) % 640 + 640) % 640, y = y0 + m * 8 * dy + k * dy; if (y < -h || y > 260) continue; R(g, x, y, w, h, c); if (x + w > 640) R(g, x - 640, y, w, h, c); }
  };
  A.storm = { mid: { rain(g, k) { rainField(g, k, 64, 2, 14, 1, 5, '4', 7); } } };
  // HAUNTED MANOR: the lamps by the drive flicker; rain falls (straight, 6 px right and 14 down a step)
  { const P = 168, lamps = amb('manor', [['if (lf < 14)', 'if (0)'], ['if (lf < 6 && lf % 3 < 2)', 'if (0)'], ['for (let k = 0; k < 2; k++) { const per = 700', 'if (0) for (let k = 0; k < 2; k++) { const per = 700'], ['for (let i = 0; i < 40; i++)', 'if (0) for (;;)']]);
    A.manor = { mid: { nph: 42, step: 4, front(g, f) { shift(g, 12, () => lamps.call(at(f), g)); }, rain(g, k) { rainField(g, k, 48, 6, 14, 1, 4, '4', 11); } } };
  }
  // THE ATTIC: the rocking horse rocks on its own, spiders let themselves down on their threads and climb back
  { const P = 720, att = amb('attic', [['for (const base of [fo, fo + 640]) for (const wx of [120, 440])', 'if (0) for (;;)'], ['Math.sin(f / 22)', 'Math.sin(window.__h)']]);
    A.attic = { mid: { nph: 120, step: 6, front(g, f) { window.__h = ph(f, P, 5); shift(g, 12, () => att.call(at(f), g)); } } };
  }
  window.__AMB = A;
}
module.exports = { install: p => p.evaluate(`(${amb.toString()})()`) };
