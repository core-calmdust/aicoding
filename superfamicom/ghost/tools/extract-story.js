// GHOST TRAIN (SFC): capture the title, the opening (park, train, lumi) and the ending (lights, party) of the browser game
// (game.js drawAttract / openArt / drawStory) → build/story/<scene>.bin, for tools/story.js (claude/sfc-ghost-spec.md §16)
//   - the things that move: tools/scenecap.js groups ('obj': sprites), the beam's calls (storyBeam) and the ferris
//     wheel's (drawFerris) recorded, not drawn;
//   - the pictures that stay: 'front' (a 'bg' group: the mid at its place and what stands in front of it: the gate, the
//     station, the rails), and drawn here: the sky, the wheel without its cars at each step of its turn, the logo, the
//     title's mid strip and its little track, the text box with its lines as they are typed.
// usage: NODE_PATH=$(npm root -g) node tools/extract-story.js [scene,…]
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), SC = require('./scenecap');
const OUT = path.join(__dirname, '../build/story');

// the ferris wheel: N steps of its turn per spoke (10 spokes: a step is 2π / 10 / N), the cars left out (sprites)
const FN = 32;
// the CLOSED plate's swing (park) in steps of 0.03 rad (1.4 px at its ends): its turned looks come back
const XF = {
  // the words that pop in (K.pop): on whole pixels, their scale in steps of 0.05 (they come back to the same few looks)
  'js/stagecard.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-story: no ' + a); s = s.split(a).join(b); };
    rep('sc = s * (k < 1 ? C.back(k) : 1) * (o.squash && k >= 1 ? 1 + 0.06 * Math.sin(t / 7) : 1);', 'sc = Math.round(s * (k < 1 ? C.back(k) : 1) * (o.squash && k >= 1 ? 1 + 0.06 * Math.sin(t / 7) : 1) * 20) / 20;');
    rep('g.drawImage(cv, x - w / 2, y - rise - h / 2, w, h);', 'g.drawImage(cv, Math.round(x - w / 2), Math.round(y - rise - h / 2), w, h);');
    return s;
  },
  'games/ghost/game.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-story: no ' + a); s = s.split(a).join(b); };
    rep('const sw = Math.sin(t / 18) * 0.25;', 'const sw = Math.round(Math.sin(t / 18) * 0.25 / 0.03) * 0.03;');
    // the wheel: no cars when _noCar, the angle _fa when set
    rep("R(g, ex - 4, ey + 1, 8, 6, '2'); R(g, ex - 3, ey + 2, 6, 2,", "if (!this._noCar) R(g, ex - 4, ey + 1, 8, 6, '2'); if (!this._noCar) R(g, ex - 3, ey + 2, 6, 2,");
    rep('a0 = S.frame / 600,', 'a0 = this._fa != null ? this._fa : S.frame / 600,');
    // THE END (claude/sfc-ghost-spec.md §19): the sign's bulbs drawn in a colour per class (k % 3: the ROM turns them on
    // and off by their colours), its letters' sweep left to the ROM (_sw: the letter shown hot), the lamps' glow still
    rep("const bulb = (x, y) => { const k = n++, on = !off(k) && (k + chase) % 3 !== 0;", "const bulb = (x, y) => { const k = n++, on = !off(k) && (k + chase) % 3 !== 0; if (this._bcls) { D.rect(x - 1, y, 3, 1, 'ABE'[k % 3]); D.rect(x, y - 1, 1, 3, 'ABE'[k % 3]); D.px(x, y, 'GHa'[k % 3]); return; }");
    rep('(t > on0 + 40 && sweep === i)', '(this._sw != null ? this._sw === i : t > on0 + 40 && sweep === i)');
    rep('3 + ((t >> 3) + i) % 2', '(this._noFl ? 4 : 3 + ((t >> 3) + i) % 2)');
    // (the lamps' rings that pop as each comes on: drawn on the ticket's line, so they are sprites: 'pops')
    rep("if (k < 1) K.ring(lx + 1, 134, 6 + k * 8, 'm'); }", "if (k < 1) (this._rq = this._rq || []).push([lx + 1, 6 + k * 8]); }");
    rep("    if (t > 60) {\n      const k = K.back(K.k(t, 60, 76))", "    if (this._rq) { for (const q of this._rq) K.ring(q[0], 134, q[1], 'm'); this._rq = null; } if (t > 60) {\n      const k = K.back(K.k(t, 60, 76))");
    // the title's track: a wave of 256 px (not 80π: the SFC's BG1 strip repeats each 256) moved on whole pixels
    rep('Math.sin((x + t * 1.6) / 40)', 'Math.sin((x + Math.floor(t * 1.6)) * Math.PI / 128)');
    rep('Math.sin((kx + t * 1.6) / 40)', 'Math.sin((kx + Math.floor(t * 1.6)) * Math.PI / 128)');
    return s;
  },
};

// the scenes: sx, sy = the browser's place of the SFC screen's (0, 0); T frames
const OPEN_ = (sp) => `G.newGame('normal'); const S = G.S; S.mode = 'opening'; S.sp = ${sp}; S.stage = 0;`;
const END_ = (sp) => `G.newGame('normal'); const S = G.S; S.mode = 'ending'; S.sp = ${sp}; S.stage = 15;`;
const PANEL_T = (l) => l.join('').length * 2 + 20 + 221;
const SCENES = [
  { name: 'title', sx: 32, sy: 8, T: 661, fn: 'drawAttract',
    setup: `G.S = G.attractState(); G.S.mode = 'title';`, call: 'G.drawAttract();',
    groups: [
      { name: 'sky', kind: 'bg', re: "const B = this\\.bg\\('midway'\\); g\\.drawImage\\(B\\.sky, 0, -30\\)" },
      { name: 'ride', kind: 'obj', re: "g\\.save\\(\\); g\\.translate\\(kx, ky - 7\\)" },
      { name: 'sheets', kind: 'obj', split: true, re: 'for \\(let i = 0; i < 3; i\\+\\+\\) \\{ const gx = \\(kx \\+ 60' },
    ] },
  { name: 'park', sx: 48, sy: 8, op: 0, setup: OPEN_(0), fns: ['openArt'], call: `G.openArt('park', t, G.bg('midway'));`,
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\);$", fn: 'openArt' },
      { name: 'front', kind: 'bg', fn: 'openArt', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|R\\(g, 60, 70, 2, 80, '2'\\)|if \\(fl\\) \\{ K\\.disc|R\\(g, 196, 60, 8, 92|D\\.text\\('MOONLIGHT LAND'|for \\(let x = 204; x < 296" },
      { name: 'sign', kind: 'obj', fn: 'openArt', re: 'const sw = Math\\.(round|sin)', to: 'K\\.alpha\\(K\\.clamp' },
      { name: 'creak', kind: 'obj', fn: 'openArt', re: "K\\.alpha\\(K\\.clamp\\(\\(Math\\.abs" },
      { name: 'dots', kind: 'obj', fn: 'openArt', re: "K\\.ftext\\('\\.\\.\\.'" },
      { name: 'leaves', kind: 'obj', split: true, fn: 'openArt', re: 'for \\(let i = 0; i < 8; i\\+\\+\\) \\{ const x = \\(i \\* 47' },
      { name: 'bat', kind: 'obj', fn: 'openArt', re: '\\{ const bx = 340 - ' },
    ] },
  { name: 'train', sx: 12, sy: 8, op: 1, setup: OPEN_(1), fns: ['openArt'], call: `G.openArt('train', t, G.bg('midway'));`,
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\);$", fn: 'openArt' },
      { name: 'front', kind: 'bg', fn: 'openArt', re: "g\\.drawImage\\(B\\.mid, -60, 10\\); K\\.dith\\(0, 0, 320, 150, '0', 5|this\\.storyRail\\(151, 0, SW\\)|R\\(g, 20, 100, 70, 52" },
      { name: 'cart', kind: 'obj', fn: 'openArt', re: "if \\(x < 360\\) \\{ D\\.spr\\('cart0'" },
      { name: 'rattle', kind: 'obj', fn: 'openArt', re: "K\\.pop\\('RATTLE RATTLE'" },
      { name: 'ghost', kind: 'obj', fn: 'openArt', wrap: 'ghostAt', re: 'if \\(gy > -20\\) this\\.ghostAt\\(' },
      { name: 'boo', kind: 'obj', fn: 'openArt', wrap: 'K.pop', re: "if \\(q < 24\\) K\\.pop\\(i % 2 \\? 'BOO!'" },
      { name: 'grin', kind: 'obj', fn: 'openArt', re: 'if \\(t > 150\\) this\\.midnightGrin\\(' },
    ] },
  { name: 'lumi', sx: 32, sy: 8, op: 2, setup: OPEN_(2), fns: ['openArt'], call: `G.openArt('lumi', t, G.bg('midway'));`,
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\);$", fn: 'openArt' },
      { name: 'front', kind: 'bg', fn: 'openArt', re: "g\\.drawImage\\(B\\.mid, -60, 10\\); K\\.dith\\(0, 0, 320, 150, '0', 4|this\\.storyRail\\(151, 0, SW\\)" },
      { name: 'ghost', kind: 'obj', fn: 'openArt', wrap: 'ghostAt', re: 'this\\.ghostAt\\(hx \\+ run \\* 140' },
      { name: 'eek', kind: 'obj', fn: 'openArt', wrap: 'K.alpha', re: 'if \\(run > 0 && run < 0\\.4\\) K\\.alpha\\(' },
      { name: 'stella', kind: 'obj', fn: 'openArt', re: "D\\.spr\\(blinkAt\\(t \\+ 30\\) \\? 'lumi_full_blink'|R\\(g, 116, 132, 8, 6, '1'\\)" },
      { name: 'click', kind: 'obj', fn: 'openArt', re: "K\\.pop\\('CLICK!'" },
      { name: 'here', kind: 'obj', fn: 'openArt', re: 'K\\.pop\\("HERE I COME!"' },
      { name: 'cart', kind: 'obj', fn: 'openArt', re: "D\\.spr\\('cart0', 150, 124, \\{ s: 2 \\}\\)" },
      { name: 'ride', kind: 'obj', fn: 'openArt', re: 'this\\.storyCart\\(cx \\+ 16, 151, t' },
      { name: 'aboard', kind: 'obj', fn: 'openArt', re: "K\\.pop\\('ALL ABOARD!'" },
    ] },
  { name: 'lights', sx: 32, sy: 8, end: 0, setup: END_(0), fn: 'drawStory', call: 'G.drawStory();',
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\); S\\.stage = sc === 'park'" },
      { name: 'front', kind: 'bg', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|if \\(sc !== 'park'\\) \\{ for \\(let i = 0; i < 30" },
    ] },
  { name: 'party', sx: 32, sy: 8, end: 1, setup: END_(1), fn: 'drawStory', call: 'G.drawStory();',
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\); S\\.stage = sc === 'park'" },
      { name: 'front', kind: 'bg', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|if \\(sc !== 'park'\\) \\{ for \\(let i = 0; i < 30" },
      { name: 'party', kind: 'obj', split: true, re: "if \\(sc === 'party'\\) \\{ for \\(let i = 0; i < 5" },
    ] },
  // EASY's THE END (drawTheEnd, after the ending): the fireworks and the ticket are the ROM's own (left out here); 180
  // frames: from 148 (the train in) all repeats each 32 (frame 180 is 148's look again: the ROM plays 180, 149-179, 180 … to 900)
  { name: 'theend', sx: 32, sy: 8, T: 181, fn: 'drawTheEnd', setup: `G.newGame('easy'); const S = G.S; S.mode = 'gameover'; S.fin = 1; S.stage = 15; G._bcls = 1; G._sw = -1; G._noFl = 1;`, call: 'G.drawTheEnd();',
    groups: [
      { name: 'sky', kind: 'bg', re: "const B = this\\.bg\\('midway'\\); g\\.drawImage\\(B\\.sky, 0, -40\\); this\\.drawFerris" },
      { name: 'front', kind: 'bg', re: "R\\(g, lx, 140, 2, 40, '8'\\)|if \\(on\\) \\{ g\\.save\\(\\); g\\.beginPath\\(\\); g\\.ellipse\\(lx|else \\{ K\\.disc\\(lx \\+ 1, 134|this\\.bulbSign\\('THE END'|for \\(let x = 0; x < SW; x\\+\\+\\) \\{ const y = 180" },
      { name: 'coupler', kind: 'obj', split: true, re: "R\\(g, x \\+ 16, 170, 8, 2, '9'\\)" },
      { name: 'ghosts', kind: 'obj', wrap: 'ghostAt', re: 'for \\(let p = 0; p < 2; p\\+\\+\\) this\\.ghostAt\\(' },
      { name: 'carts', kind: 'obj', split: true, re: "D\\.spr\\(\\(t >> 2\\) & 1 \\? 'cart1' : 'cart0', Math\\.round\\(x\\) - 16, 166" },
      { name: 'stella', kind: 'obj', re: 'g\\.save\\(\\); g\\.translate\\(kx \\+ 16, 173\\)' },
      { name: 'pops', kind: 'obj', wrap: 'K.ring', re: '^    if \\(t > 60\\) \\{$' },
    ] },
];

// the SFC's own text lines (the box is the screen's width: a line of more than 31 letters is broken; claude/sfc-ghost-spec.md §16)
const WRAP = {
  "THE PARK STELLA'S GRANDPA BUILT.": ["THE PARK STELLA'S GRANDPA", 'BUILT. IT HAS BEEN DARK'],
  'IT HAS BEEN DARK FOR YEARS...': ['FOR YEARS...'],
  "STELLA TOOK GRANDPA'S FLASHLIGHT.": ["STELLA TOOK GRANDPA'S", 'FLASHLIGHT.'],
};
function sfcLines(l) {
  const out = []; l.forEach((s, i) => { const w = WRAP[s] || [s]; for (const q of w) out.push([q, i === 0 ? 'x' : '7']); });
  for (const [s] of out) if (s.length * 8 - 1 > 248) throw new Error('line too long: ' + s);
  return out;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open(XF);
  await page.evaluate(async () => { for (let i = 0; i < 60 && !BBX.game.dotLogo(); i++) await new Promise(r => setTimeout(r, 100)); });
  const _raw = (cvExpr) => `(() => { const c = ${cvExpr}; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; })()`;
  // the panels' lines (game.js OPENING / ENDING: read from the page)
  const panels = await page.evaluate(() => { const G = BBX.game; G.newGame('normal'); const S = G.S; const o = [];
    for (const [m, n] of [['opening', 3], ['ending', 2]]) for (let i = 0; i < n; i++) { S.mode = m; S.sp = i; const p = G.storyPanel(); o.push({ sc: p.sc, l: p.l }); } return o; });
  const pics = {};
  // static pictures (RGBA, 320×240 browser screens unless said)
  pics.common = await page.evaluate(({ FN }) => {
    const G = BBX.game, D = BB.D, B = G.bg('midway');
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
    const out = {};
    // the skies: title at y −30, the story at −40
    for (const [k, y] of [['skyT', -30], ['skyS', -40]]) { const [c, x] = cv(320, 240); x.drawImage(B.sky, 0, y); out[k] = enc(c); }
    out.mid = enc(B.mid);
    out.logo = enc(G.dotLogo());
    // the wheel at each step, centre (100, 100) on a 200 × 220 canvas, no cars
    G.S = G.S || {}; G._noCar = 1; out.wheel = [];
    for (let s = 0; s < FN; s++) { const [c, x] = cv(200, 220); G._fa = s / FN * Math.PI * 2 / 10; const old = D.use(x); G.drawFerris(x, 100, 100); D.use(old); out.wheel.push(enc(c)); }
    G._noCar = 0; G._fa = null;
    return out;
  }, { FN });
  // the track alone: its loop drawn as the title does (patched: a wave of 256), x 0..319 at t 0
  pics.track = await page.evaluate(() => {
    const D = BB.D, [c, g] = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 24; return [c, c.getContext('2d')]; })();
    const PAL = BB.RGB; const R = (x, y, w, h, k) => { g.fillStyle = 'rgb(' + PAL[k].join(',') + ')'; g.fillRect(x, y, w, h); };
    for (let x = 0; x < 512; x++) { const y = 10 + Math.round(Math.sin(x * Math.PI / 128) * 4); R(x, y - 1, 1, 1, '7'); R(x, y, 1, 1, '8'); R(x, y + 1, 1, 1, '9'); if (x % 8 < 2) R(x, y + 2, 1, 2, 'e'); }
    const d = g.getImageData(0, 0, 512, 24).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: 512, h: 24, b64: btoa(s), y0: 196 };
  });
  // the text box (SFC screen pictures 256 × 64, box at screen y 160): empty, then after each letter typed
  pics.boxes = await page.evaluate(({ panels, lines }) => {
    const D = BB.D; const out = [];
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    panels.forEach((p, pi) => {
      const L = lines[pi], c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const n4 = L.length > 3, y0 = n4 ? 4 : 8, dy = n4 ? 13 : 14, total = L.reduce((a, [s]) => a + s.length, 0), frames = [];
      for (let k = 0; k <= total; k++) {
        x.clearRect(0, 0, 256, 64); const old = D.use(x);
        D.rect(0, 0, 256, 60, '0'); D.frame(0, 0, 256, 60, 'x');
        let n = k; L.forEach(([s, col], i) => { const v = s.slice(0, Math.max(0, n)); n -= s.length; if (v) D.text(v, 4, y0 + i * dy, col); });
        if (pi < 3) D.text('START = SKIP', 251, 52, '9', { a: 'r', sh: false });
        D.use(old); frames.push(enc(c));
      }
      out.push(frames);
    });
    return out;
  }, { panels, lines: panels.map(p => sfcLines(p.l)) });
  // the title's lines (BG3): PUSH START, HI-SCORE and its digits' looks, ©
  pics.ttext = await page.evaluate(() => {
    const D = BB.D, c = document.createElement('canvas'); c.width = 256; c.height = 224; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    const old = D.use(x); const o = {};
    // (on BG3's rows 17 and 14: tools/story.js TT_START / TT_HI)
    x.clearRect(0, 0, 256, 224); D.text('PUSH START', 88, 136, 'm'); o.start = enc(c);
    x.clearRect(0, 0, 256, 224); D.text('HI-SCORE ', 64, 112, 'x'); o.hi = enc(c);
    x.clearRect(0, 0, 256, 224); for (let d = 0; d < 10; d++) D.text(String(d), d * 16, 112, 'x'); o.digits = enc(c);
    x.clearRect(0, 0, 256, 224); D.text('© 2026 CALMDUST', 64, 216, '8'); o.copy = enc(c);
    D.use(old); return o;
  });
  // THE END's ticket (game.js ticketCard(tx, ty, 196, 30, 48, { bg: '0' }) and its words at (0, 0): the SCORE's digits
  // left out ('SCORE' at x 72, so the digits are on the 8 × 8 grid from x 120), and the digits 0-9 on the paper
  pics.ticket = await page.evaluate(() => {
    const G = BBX.game, D = BB.D, c = document.createElement('canvas'); c.width = 200; c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    const old = D.use(x); const o = {};
    G.ticketCard(0, 0, 196, 30, 48, { bg: '0' });
    D.text('ADMIT', 24, 7, 'q', { a: 'c', sh: false }); D.text('ONE', 24, 17, 'q', { a: 'c', sh: false });
    D.text('THANKS FOR RIDING!', 122, 7, 'r', { a: 'c', sh: false }); D.text('SCORE', 72, 17, 'F', { sh: false });
    o.card = enc(c);
    // the sign at rest (its bulbs by class) with no letter hot, then letter i hot (the ROM's sweep), SFC screens
    o.signs = []; G.S.t = 200;
    for (let i = -1; i < 7; i++) { const c2 = document.createElement('canvas'); c2.width = 320; c2.height = 240; const x2 = c2.getContext('2d'); x2.imageSmoothingEnabled = false; D.use(x2);
      G._bcls = 1; G._sw = i; G.bulbSign('THE END', 26, 200, { s: 4, on0: 10, padX: 36, chains: false }); o.signs.push(enc(c2)); }
    G._bcls = 0; G._sw = null; D.use(x);
    x.clearRect(0, 0, 200, 32); for (let d = 0; d < 10; d++) { D.rect(d * 8, 16, 8, 8, 'D'); D.text(String(d), d * 8, 17, 'F', { sh: false }); } o.digits = enc(c);
    D.use(old); return o;
  });
  fs.writeFileSync(path.join(OUT, 'pics.bin'), v8.serialize({ pics, panels: panels.map(p => ({ ...p, sfc: sfcLines(p.l), T: PANEL_T(p.l) })), FN }));
  // the movies
  for (const sc of SCENES) {
    if (process.argv[2] && !process.argv[2].split(',').includes(sc.name)) continue;   // (node tools/extract-story.js theend: that scene only)
    const T = sc.T || PANEL_T(panels[sc.op != null ? sc.op : 3 + sc.end].l);
    const spec = { fn: sc.fn || 'drawStory', fns: sc.fns, T, margin: 96, setup: sc.setup, call: sc.call, grid: [sc.sx & 7, sc.sy & 7], groups: sc.groups, rec: ['storyBeam', 'drawFerris'] };
    const r = await SC.capture(page, spec);
    r.sx = sc.sx; r.sy = sc.sy; r.name = sc.name;
    fs.writeFileSync(path.join(OUT, sc.name + '.bin'), v8.serialize(r));
    const gs = Object.entries(r.groups).map(([n, g]) => n + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows})`)).join(' ');
    console.log(sc.name, 'T', T, 'tiles8', r.tiles8.length, 'imgs', r.imgs.length, gs);
  }
  await browser.close();
})();
