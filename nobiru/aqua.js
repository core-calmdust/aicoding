/* にょろろんアナゴン — the aquarium behind every screen (2026-12-05 ユーザー「UIの感じをもっとドット絵水族館っぽく」「AとBを時間帯によって
   切り替える感じで二通り用意して良い（どちらかに固定もできるように）」).
   Two looks of one aquarium: よる (A, the night aquarium: deep blue water, light shafts, jellyfish, plankton) and ひる (B, the day
   aquarium: bright water under a rippling surface, weeds, rocks, a few fish). The same pieces, only the colours, the light and the
   creatures change. Auto (the default) follows the device's clock: ひる from 6:00 to 17:59, よる otherwise; it changes only on a
   screen change (never during a stage). A setting can fix it (localStorage 'aicoding-nobiru-aq': auto / day / night).
   The picture is pixel art drawn once per look and window size (a canvas a third of the screen, scaled up with whole pixels and
   image-rendering: pixelated); the motion is a handful of CSS-animated sprites (bubbles, a jellyfish or two fish) that move in pixel
   steps — nothing is drawn per frame by script.
   API: NobiAqua.mode() / setMode(m) / tone() / apply() → true if the look changed / onChange(fn) / tank(w, h) → a data URL of a
   side-view tank (the home's hero) / art(el) */
(function () {
  'use strict';
  const KEY = 'aicoding-nobiru-aq', MODES = ['auto', 'day', 'night'];
  const mode = () => { try { const m = localStorage.getItem(KEY); return MODES.includes(m) ? m : 'auto'; } catch (e) { return 'auto'; } };
  const autoTone = (d = new Date()) => { const h = d.getHours(); return h >= 6 && h < 18 ? 'day' : 'night'; };
  const tone = () => { const m = mode(); return m === 'auto' ? autoTone() : m; };
  const PAL = {
    night: { water: ['#0a1830', '#0c2140', '#0e2a4f', '#10335e', '#123b6a'], ray: '#3a7cb0', sand: ['#2d3a56', '#344262', '#3d4c6e'], weed: ['#1c6a60', '#2a8a78'],
      rock: ['#1f2a42', '#34415f'], speck: '#7fe9ff', bub: '#8fdcff', glow: 1 },
    day: { water: ['#c4f3f5', '#9ce6ee', '#78d7e6', '#5bc6dc', '#43b3d1'], ray: '#f2feff', sand: ['#f3dfac', '#e8cf96', '#dabd80'], weed: ['#3a964a', '#5cbc58'],
      rock: ['#8c92a2', '#b3b8c6'], speck: '#ffffff', bub: '#ffffff', surface: 1 },
  };
  // ---- pixel helpers (a small seeded random, so a look is the same every time)
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  function water(g, x0, y0, w, h, cols) {
    const n = cols.length, bh = h / n;
    for (let y = 0; y < h; y++) { const b = Math.min(n - 1, Math.floor(y / bh)), f = y - b * bh;
      if (b + 1 < n && f > bh - 3) { for (let x = 0; x < w; x++) px(g, x0 + x, y0 + y, (x + y) & 1 ? cols[b + 1] : cols[b]); } else px(g, x0, y0 + y, cols[b], w, 1); }
  }
  function rays(g, x0, y0, w, h, c, a) {
    g.globalAlpha = a; const n = Math.max(2, Math.round(w / 60));
    for (let k = 0; k < n; k++) { const sx = x0 + (k + .3 + rnd() * .4) * w / n - h * .18, sw = 5 + rnd() * 9;
      for (let y = 0; y < h; y++) { if ((y & 3) === 3) continue; px(g, sx + y * .35, y0 + y, c, Math.max(1, sw * (1 - y / h * .6)), 1); } }
    g.globalAlpha = 1;
  }
  function sand(g, x0, y0, w, h, cols) {
    for (let x = 0; x < w; x++) { const top = Math.round(Math.sin((x + x0) / 13) * 2 + Math.sin((x + x0) / 5.3)); px(g, x0 + x, y0 + top, cols[0]); px(g, x0 + x, y0 + top + 1, cols[1], 1, 4); px(g, x0 + x, y0 + top + 5, cols[2], 1, h); }
    for (let i = 0; i < w * h / 16; i++) px(g, x0 + rnd() * w, y0 + 5 + rnd() * (h - 5), rnd() < .5 ? cols[0] : cols[1]);
  }
  function weed(g, x, yb, hgt, cols, ph) {
    for (let y = 0; y < hgt; y++) { const o = Math.round(Math.sin((y + ph) / 4) * 1.6); px(g, x + o, yb - y, cols[0], 2, 1); if (y % 5 === 2 && y < hgt - 2) px(g, x + o + (y % 10 < 5 ? 2 : -2), yb - y, cols[1], 2, 1); }
  }
  function rock(g, cx, cy, rx, ry, cols) { for (let y = -ry; y <= 0; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) px(g, cx + x, cy + y, x < -rx / 3 && y < -ry / 2 ? cols[1] : cols[0]); }
  // ---- one scene: water, light, the sand floor with weeds and rocks; opts.surface draws the water line at the top
  function scene(g, W, H, t, o = {}) {
    const P = PAL[t]; seed = 7 + (W * 31 + H) % 997;
    water(g, 0, 0, W, H, P.water); rays(g, 0, 0, W, H * .75, P.ray, t === 'day' ? .22 : .14);
    if (P.surface && o.surface !== false) for (let x = 0; x < W; x++) { const yy = 1 + Math.round(Math.sin(x / 6)); px(g, x, yy, '#ffffff'); px(g, x, yy + 1, P.water[1]); }
    const sh = Math.max(12, Math.min(34, Math.round(H * (o.sand || .09)))); sand(g, 0, H - sh, W, sh, P.sand);
    const yb = H - sh + 2, n = Math.max(2, Math.round(W / 70));
    for (let k = 0; k < n; k++) { const x = Math.round((k + .5) * W / n + (rnd() - .5) * 30); weed(g, x, yb, 14 + rnd() * Math.min(40, H * .12), P.weed, k * 3); if (rnd() < .6) weed(g, x + 5, yb, 8 + rnd() * 18, P.weed, k * 5 + 2); }
    for (let k = 0; k < n; k++) rock(g, Math.round((k + .1 + rnd() * .8) * W / n), yb + 2, 5 + Math.round(rnd() * 6), 3 + Math.round(rnd() * 3), P.rock);
    // still specks: plankton glow at night, tiny bubbles by day
    g.globalAlpha = t === 'night' ? .55 : .7; for (let i = 0; i < W * H / 260; i++) px(g, rnd() * W, rnd() * (H - sh), P.speck); g.globalAlpha = 1;
  }
  // ---- the page's background: a fixed canvas, a third of the screen
  let cv = null, fx = null, drawn = '';
  const SC = () => (innerWidth >= 1040 ? 4 : 3);
  function draw() {
    if (!cv) return; const t = tone(), s = SC(), W = Math.ceil(innerWidth / s), H = Math.ceil(Math.max(innerHeight, screen.height || 0) / s), key = t + W + 'x' + H;
    if (key === drawn) return; drawn = key; cv.width = W; cv.height = H; cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    scene(cv.getContext('2d'), W, H, t);
    if (fx) fx.dataset.t = t;
  }
  // sprites (data URLs made once): a bubble, a jellyfish, a fish (pixel masks)
  const SPR = {
    bub: ['.##.', '#..#', '#.##', '.##.'],
    jelly: ['...####...', '.########.', '##########', '##.####.##', '##########', '.#.#..#.#.', '.#.#..#.#.', '#..#..#..#', '...#..#...', '..#....#..'],
    fish: ['.....##.....', '...######..#', '.#########.#', '##.########.', '##########.#', '..#######..#', '....###.....'],
  };
  function sprite(m, col, hi) { const c = document.createElement('canvas'); c.width = m[0].length; c.height = m.length; const g = c.getContext('2d');
    m.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') px(g, x, y, hi && y < 2 && x > 1 ? hi : col); })); return c.toDataURL(); }
  /* (2026-12-07 ユーザー「背景の水族館が動くようにしてほしい（魚が泳いだり空気が上に上がったり）」) the tank is alive: fish of a few kinds cross it at
     their own depths and speeds (two frames each: the tail beats), a small school keeps together, bubbles rise in strings from the sand
     and sway, and by night jellyfish drift and little lantern fish glow. All of it is CSS animation of small sprites (transform /
     translate only), moving in steps; nothing is drawn per frame by script. Reduced motion: still. */
  // two-frame sprites (side by side in one picture): '#' body, 'w' stripe, 'o' eye, 'd' fin / shade, 'l' light belly
  const FISH = {
    clown: [['#...#####...', '##.##w##w#..', '#####w##w#o.', '##.##w##w##.', '#...#####...'], ['....#####...', '#..##w##w#..', '#####w##w#o.', '#..##w##w##.', '....#####...']],
    blue: [['#....###....', '##..#####d..', '###########.', '#########o##', '###lllllll#.', '##..#####...', '#....###....'], ['.....###....', '#...#####d..', '##.########.', '#########o##', '##.lllllll#.', '#...#####...', '.....###....']],
    slim: [['#.####.', '#####o#', '#.####.'], ['.#####.', '#####o#', '.#####.']],
    puff: [['..####..', '.######.', '#######o', '########', '#.####l.', '...ll...'], ['..####..', '.######.', '.######o', '########', '..####l.', '...ll...']],
  };
  function sheet(frames, C) { const w = frames[0][0].length, h = frames[0].length, c = document.createElement('canvas'); c.width = w * 2; c.height = h; const g = c.getContext('2d');
    frames.forEach((m, f) => m.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; px(g, f * w + x, y, ch === 'o' ? C.o : ch === 'w' ? C.w : ch === 'd' ? C.d : ch === 'l' ? C.l : (y === 0 || (y === 1 && ch === '#' && m[0][x] !== '#')) ? C.h : C.b); })));
    return { url: c.toDataURL(), w, h }; }
  function makeFx() {
    fx = document.createElement('div'); fx.className = 'aqfx'; fx.setAttribute('aria-hidden', 'true');
    const b = sprite(SPR.bub, 'rgba(255,255,255,.9)'), j = sprite(SPR.jelly, '#c9a8ff', '#efe4ff'), j2 = sprite(SPR.jelly, '#8fe6ff', '#e4fbff'), j3 = sprite(SPR.jelly, '#ffb0d8', '#ffe6f2');
    const S = {
      clown: sheet(FISH.clown, { b: '#ff8f3f', h: '#ffb070', w: '#fff6ee', o: '#2a1a16', d: '#c9601f', l: '#ffc89a' }),
      pink: sheet(FISH.clown, { b: '#ff86ae', h: '#ffb0cb', w: '#fff0f6', o: '#3a1826', d: '#d85a86', l: '#ffc8dc' }),
      blue: sheet(FISH.blue, { b: '#4f8fe0', h: '#86b6f2', w: '#ffffff', o: '#10203a', d: '#f2c94c', l: '#cfe3fb' }),
      yel: sheet(FISH.blue, { b: '#f2c94c', h: '#f8e08a', w: '#ffffff', o: '#3a2a10', d: '#e08a3a', l: '#fff3c4' }),
      slim: sheet(FISH.slim, { b: '#dff3f8', h: '#ffffff', w: '#fff', o: '#2a4a5a', d: '#b0d0da', l: '#fff' }),
      puff: sheet(FISH.puff, { b: '#f6d98a', h: '#fbeab8', w: '#fff', o: '#3a2a18', d: '#d8b05a', l: '#fff8e0' }),
      glow: sheet(FISH.slim, { b: '#7ff0ff', h: '#d8fbff', w: '#fff', o: '#0a2a40', d: '#4fc8e0', l: '#fff' }),
      glow2: sheet(FISH.clown, { b: '#6fd8c8', h: '#b8f4ea', w: '#e8fffa', o: '#0a2a30', d: '#3aa898', l: '#c8f8f0' }),
    };
    let h = '';
    // one fish: kind, depth (% of the height), seconds to cross, delay, pixel size, r = right to left, cls = d (day) / n (night)
    const fish = (k, y, d, w, sc, r, cls, bob) => { const F = S[k]; h += `<i class="aqs ${cls}${r ? ' r' : ''}" style="--y:${y}%;--d:${d}s;--w:${w}s;--bob:${bob || 10}px;--bd:${(3 + (y % 5) * .6).toFixed(1)}s"><b style="width:${F.w * sc}px;height:${F.h * sc}px;--fw:${F.w * sc}px;background-image:url(${F.url})"></b></i>`; };
    fish('clown', 16, 34, -4, 4, 0, 'd'); fish('blue', 30, 46, -20, 4, 1, 'd', 16); fish('pink', 47, 28, -12, 3, 0, 'd'); fish('yel', 63, 52, -30, 4, 1, 'd', 14); fish('puff', 76, 64, -8, 4, 0, 'd', 6); fish('clown', 86, 40, -26, 3, 1, 'd');
    // a school of small silver fish that keeps together (one way by day, the other by night as lantern fish)
    [[0, 0], [26, -10], [46, 8], [70, -4], [18, 16], [58, 20], [90, 10]].forEach(([dx, dy], k) => { h += `<i class="aqs d sch" style="--y:38%;--d:30s;--w:${(-6 - dx / 40).toFixed(2)}s;--bob:8px;--bd:${3.2 + (k % 3) * .4}s;margin-top:${dy}px"><b style="width:${S.slim.w * 3}px;height:${S.slim.h * 3}px;--fw:${S.slim.w * 3}px;background-image:url(${S.slim.url})"></b></i>`; });
    [[0, 0], [30, 12], [60, -6], [84, 10], [44, 24]].forEach(([dx, dy], k) => { h += `<i class="aqs n r sch" style="--y:58%;--d:38s;--w:${(-10 - dx / 34).toFixed(2)}s;--bob:8px;--bd:${3.4 + (k % 3) * .5}s;margin-top:${dy}px"><b class="gl" style="width:${S.glow.w * 3}px;height:${S.glow.h * 3}px;--fw:${S.glow.w * 3}px;background-image:url(${S.glow.url})"></b></i>`; });
    fish('glow2', 24, 44, -18, 3, 0, 'n', 12); fish('glow2', 78, 56, -34, 4, 1, 'n', 10);
    // bubbles: strings rising from four places on the sand, and a few on their own; each sways as it rises
    const col = (x, n, d0) => { for (let k = 0; k < n; k++) h += `<i class="aqb" style="--x:calc(${x}% + ${(k * 7) % 11 - 5}px);--d:${d0 + (k % 3) * 1.3}s;--w:${(-(k * (d0 / n)) - (x % 7)).toFixed(1)}s;--s:${k % 3 === 0 ? 4 : k % 3 === 1 ? 2 : 3};--sw:${4 + (k % 3) * 3}px;--sd:${1.6 + (k % 4) * .4}s;background-image:url(${b})"></i>`; };
    col(7, 5, 9); col(31, 4, 11); col(58, 5, 10); col(84, 4, 12);
    for (let i = 0; i < 6; i++) h += `<i class="aqb" style="--x:${(14 + i * 15.3 + (i * 37 % 9)).toFixed(1)}%;--d:${13 + (i * 7) % 8}s;--w:${-((i * 5.3) % 14).toFixed(1)}s;--s:${i % 2 ? 3 : 4};--sw:${6 + (i % 3) * 3}px;--sd:${2 + (i % 3) * .5}s;background-image:url(${b})"></i>`;
    // jellyfish by night: they pulse up and down and drift slowly sideways
    h += `<i class="aqj n" style="--x:82%;--y:18%;--d:9s;--dr:70s;--dx:-120px;background-image:url(${j})"></i><i class="aqj n" style="--x:9%;--y:46%;--d:12s;--w:-5s;--dr:90s;--dx:140px;background-image:url(${j2})"></i><i class="aqj n" style="--x:46%;--y:70%;--d:10s;--w:-3s;--dr:80s;--dx:-90px;background-image:url(${j3})"></i>`;
    fx.innerHTML = h; return fx;
  }
  function mount() {
    if (cv || !document.body) return;
    cv = document.createElement('canvas'); cv.className = 'aqbg'; cv.setAttribute('aria-hidden', 'true');
    document.body.prepend(makeFx()); document.body.prepend(cv);
    let w = innerWidth, hh = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - hh) < 160) return; w = innerWidth; hh = innerHeight; clearTimeout(draw.t); draw.t = setTimeout(draw, 150); });
    // (2026-12-07 ユーザー「ブラウザフォーカスを外した時は描画を止める」) the page not in front (the tab hidden, or another window or app in front):
    // every CSS animation of the page stands still (the fish, the bubbles, the gacha machine, the bubbles of the keys) — the canvas
    // loops are already held by shared/focusgate.js. ?nofreeze turns it off (tests), as there.
    const nofreeze = /[?&]nofreeze\b/.test(location.search);
    const away = () => { const off = !nofreeze && (document.hidden || !document.hasFocus()); document.body.classList.toggle('aqhid', off); document.body.classList.toggle('nofocus', off); };
    document.addEventListener('visibilitychange', away); addEventListener('blur', away); addEventListener('focus', away); addEventListener('pageshow', away);
    addEventListener('pointermove', () => { if (document.body.classList.contains('nofocus')) away(); }, true); away();
  }
  let cur = null; const fns = [];
  function apply() {
    mount(); const t = tone(); const ch = t !== cur; cur = t; document.body.dataset.aq = t; draw();
    if (ch) fns.forEach(f => { try { f(t); } catch (e) {} }); return ch;
  }
  function setMode(m) { if (!MODES.includes(m)) return; try { localStorage.setItem(KEY, m); } catch (e) {} apply(); }
  // the home's hero: a side-view tank (data URL, cached by look and size)
  const tcache = {};
  function tank(w, h) { const t = tone(), k = t + w + 'x' + h; if (tcache[k]) return tcache[k]; const c = document.createElement('canvas'); c.width = w; c.height = h;
    scene(c.getContext('2d'), w, h, t, { sand: .16 }); return (tcache[k] = c.toDataURL()); }
  window.NobiAqua = { mode, setMode, tone, autoTone, apply, onChange: f => fns.push(f), tank, MODES };
  if (document.body) apply(); else addEventListener('DOMContentLoaded', apply);
})();
