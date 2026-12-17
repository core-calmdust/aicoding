// GHOST TRAIN (PC Engine): capture the opening (park, train, lumi) and the ending (lights, party) of the browser game
// (game.js openArt / drawStory) → build/story/<scene>.bin, for tools/story.js (claude/pce-ghost-spec.md §6.9). Taken from
// the SFC port's tools/extract-story.js; the PC Engine's screen is the browser's own 320 × 240 (sx, sy 0):
//   - the things that move: tools/scenecap.js groups ('obj': sprites), the beam's calls (storyBeam) and the ferris
//     wheel's (drawFerris) recorded, not drawn;
//   - the pictures that stay: 'front' (a 'bg' group: the mid at its place and what stands in front of it: the gate, the
//     station, the rails), and drawn here: the sky, the wheel without its cars at each step of its turn, the text box
//     with its lines as they are typed.
// usage: node tools/extract-story.js [scene,…]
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
    return s;
  },
};

// the scenes: sx, sy = the browser's place of the SFC screen's (0, 0); T frames
const OPEN_ = (sp) => `G.newGame('normal'); const S = G.S; S.mode = 'opening'; S.sp = ${sp}; S.stage = 0;`;
const END_ = (sp) => `G.newGame('normal'); const S = G.S; S.mode = 'ending'; S.sp = ${sp}; S.stage = 15;`;
const PANEL_T = (l) => l.join('').length * 2 + 20 + 221;
const SCENES = [
  { name: 'park', sx: 0, sy: 0, op: 0, setup: OPEN_(0), fns: ['openArt'], call: `G.openArt('park', t, G.bg('midway'));`,
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\);$", fn: 'openArt' },
      { name: 'front', kind: 'bg', fn: 'openArt', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|R\\(g, 60, 70, 2, 80, '2'\\)|if \\(fl\\) \\{ K\\.disc|R\\(g, 196, 60, 8, 92|D\\.text\\('MOONLIGHT LAND'|for \\(let x = 204; x < 296" },
      { name: 'sign', kind: 'obj', fn: 'openArt', re: 'const sw = Math\\.(round|sin)', to: 'K\\.alpha\\(K\\.clamp' },
      { name: 'creak', kind: 'obj', fn: 'openArt', re: "K\\.alpha\\(K\\.clamp\\(\\(Math\\.abs" },
      { name: 'dots', kind: 'obj', fn: 'openArt', re: "K\\.ftext\\('\\.\\.\\.'" },
      { name: 'leaves', kind: 'obj', split: true, fn: 'openArt', re: 'for \\(let i = 0; i < 8; i\\+\\+\\) \\{ const x = \\(i \\* 47' },
      { name: 'bat', kind: 'obj', fn: 'openArt', re: '\\{ const bx = 340 - ' },
    ] },
  { name: 'train', sx: 0, sy: 0, op: 1, setup: OPEN_(1), fns: ['openArt'], call: `G.openArt('train', t, G.bg('midway'));`,
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\);$", fn: 'openArt' },
      { name: 'front', kind: 'bg', fn: 'openArt', re: "g\\.drawImage\\(B\\.mid, -60, 10\\); K\\.dith\\(0, 0, 320, 150, '0', 5|this\\.storyRail\\(151, 0, SW\\)|R\\(g, 20, 100, 70, 52" },
      { name: 'cart', kind: 'obj', fn: 'openArt', re: "if \\(x < 360\\) \\{ D\\.spr\\('cart0'" },
      { name: 'rattle', kind: 'obj', fn: 'openArt', re: "K\\.pop\\('RATTLE RATTLE'" },
      { name: 'ghost', kind: 'obj', fn: 'openArt', wrap: 'ghostAt', re: 'if \\(gy > -20\\) this\\.ghostAt\\(' },
      { name: 'boo', kind: 'obj', fn: 'openArt', wrap: 'K.pop', re: "if \\(q < 24\\) K\\.pop\\(i % 2 \\? 'BOO!'" },
      { name: 'grin', kind: 'obj', fn: 'openArt', re: 'if \\(t > 150\\) this\\.midnightGrin\\(' },
    ] },
  { name: 'lumi', sx: 0, sy: 0, op: 2, setup: OPEN_(2), fns: ['openArt'], call: `G.openArt('lumi', t, G.bg('midway'));`,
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
  { name: 'lights', sx: 0, sy: 0, end: 0, setup: END_(0), fn: 'drawStory', call: 'G.drawStory();',
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\); S\\.stage = sc === 'park'" },
      { name: 'front', kind: 'bg', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|if \\(sc !== 'park'\\) \\{ for \\(let i = 0; i < 30" },
    ] },
  { name: 'party', sx: 0, sy: 0, end: 1, setup: END_(1), fn: 'drawStory', call: 'G.drawStory();',
    groups: [
      { name: 'sky', kind: 'bg', re: "g\\.drawImage\\(B\\.sky, 0, -40\\); S\\.stage = sc === 'park'" },
      { name: 'front', kind: 'bg', re: "g\\.drawImage\\(B\\.mid, -60, 10\\);$|if \\(sc !== 'park'\\) \\{ for \\(let i = 0; i < 30" },
      { name: 'party', kind: 'obj', split: true, re: "if \\(sc === 'party'\\) \\{ for \\(let i = 0; i < 5" },
    ] },
  // EASY's THE END (drawTheEnd, after the ending): the fireworks and the ticket are the ROM's own (left out here); 180
  // frames: from 148 (the train in) all repeats each 32 (frame 180 is 148's look again: the ROM plays 180, 149-179, 180 … to 900);
  // then 7 more of frame 180 with the sweep's letter i hot (_sw = i: the ROM swaps a letter's cells for the sweep)
  { name: 'theend', sx: 0, sy: 0, fn: 'drawTheEnd', setup: `G.newGame('easy'); const S = G.S; S.mode = 'gameover'; S.fin = 1; S.stage = 15; G._bcls = 1;`, call: 'G.drawTheEnd();', each: 'G._sw = t > 180 ? t - 181 : -1; if (t > 180) S.t = S.frame = 180;', T: 188,
    groups: [
      { name: 'sky', kind: 'bg', re: "const B = this\\.bg\\('midway'\\); g\\.drawImage\\(B\\.sky, 0, -40\\); this\\.drawFerris" },
      { name: 'front', kind: 'bg', re: "R\\(g, lx, 140, 2, 40, '8'\\)|if \\(on\\) \\{ g\\.save\\(\\); g\\.beginPath\\(\\); g\\.ellipse\\(lx|else \\{ K\\.disc\\(lx \\+ 1, 134|this\\.bulbSign\\('THE END'|for \\(let x = 0; x < SW; x\\+\\+\\) \\{ const y = 180" },
      { name: 'coupler', kind: 'obj', split: true, re: "R\\(g, x \\+ 16, 170, 8, 2, '9'\\)" },
      { name: 'ghosts', kind: 'obj', wrap: 'ghostAt', re: 'for \\(let p = 0; p < 2; p\\+\\+\\) this\\.ghostAt\\(' },
      { name: 'carts', kind: 'obj', split: true, re: "D\\.spr\\(\\(t >> 2\\) & 1 \\? 'cart1' : 'cart0', Math\\.round\\(x\\) - 16, 166" },
      { name: 'stella', kind: 'obj', re: 'g\\.save\\(\\); g\\.translate\\(kx \\+ 16, 173\\)' },
      { name: 'pops', kind: 'obj', wrap: 'K.ring', re: '^    if \\(this\\._rq\\) \\{' },
    ] },
];

// the lines as the browser has them (its box is 304 wide: x 18, 8 px a letter)
function pceLines(l) {
  const out = l.map((q, i) => [q, i === 0 ? 'x' : '7']);
  for (const [q] of out) if (18 + q.length * 8 - 1 > 311) throw new Error('line too long: ' + q);
  return out;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const P = await open(XF), page = P.pg;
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
  // THE END's ticket (game.js drawTheEnd at tx = ty = 0: 198 × 32 with its shadow), its score left blank (6 or 7 digits:
  // the ROM writes them), and the digits in its colour 'F'
  pics.ticket = await page.evaluate(() => {
    const G = BBX.game, D = BB.D, out = {};
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    for (const n of [6, 7]) { const c = document.createElement('canvas'); c.width = 224; c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const old = D.use(x);
      const tx = 0, ty = 0; G.ticketCard(tx, ty, 196, 30, 48, { bg: '0' });
      D.text('ADMIT', tx + 24, ty + 7, 'q', { a: 'c', sh: false }); D.text('ONE', tx + 24, ty + 17, 'q', { a: 'c', sh: false });
      D.text('THANKS FOR RIDING!', tx + 122, ty + 7, 'r', { a: 'c', sh: false }); D.text('SCORE ' + ' '.repeat(n), tx + 122, ty + 17, 'F', { a: 'c', sh: false });
      D.use(old); out['t' + n] = enc(c); out['x' + n] = Math.round(tx + 122 - D.tw('SCORE ' + ' '.repeat(n)) / 2) + 6 * 8; }
    { const c = document.createElement('canvas'); c.width = 80; c.height = 8; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const old = D.use(x); D.text('0123456789', 0, 0, 'F', { sh: false }); D.use(old); out.digits = enc(c); }
    out.y = 17;
    return out;
  });
  // the text box (320 × 70 pictures: the browser's lines 170-239): empty, then after each letter typed (game.js drawStory)
  pics.boxes = await page.evaluate(({ panels, lines }) => {
    const D = BB.D; const out = [];
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    panels.forEach((p, pi) => {
      const L = lines[pi], c = document.createElement('canvas'); c.width = 320; c.height = 70; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const total = L.reduce((a, [s]) => a + s.length, 0), frames = [];
      for (let k = 0; k <= total; k++) {
        x.clearRect(0, 0, 320, 70); const old = D.use(x);
        D.rect(8, 0, 304, 60, '0'); D.frame(8, 0, 304, 60, 'x');
        let n = k; L.forEach(([s, col], i) => { const v = s.slice(0, Math.max(0, n)); n -= s.length; if (v) D.text(v, 18, 8 + i * 14, col); });
        if (pi < 3) D.text('START = SKIP', 312, 62, '9', { a: 'r', sh: false });
        D.use(old); frames.push(enc(c));
      }
      out.push(frames);
    });
    return out;
  }, { panels, lines: panels.map(p => pceLines(p.l)) });
  fs.writeFileSync(path.join(OUT, 'pics.bin'), v8.serialize({ pics, panels: panels.map(p => ({ ...p, lines: pceLines(p.l), T: PANEL_T(p.l) })), FN }));
  // the movies
  for (const sc of SCENES) {
    if (process.argv[2] && !process.argv[2].split(',').includes(sc.name)) continue;   // (node tools/extract-story.js theend: that scene only)
    const T = sc.T || PANEL_T(panels[sc.op != null ? sc.op : 3 + sc.end].l);
    const spec = { fn: sc.fn || 'drawStory', fns: sc.fns, T, margin: 96, setup: sc.setup, call: sc.call, each: sc.each, grid: [sc.sx & 7, sc.sy & 7], groups: sc.groups, rec: ['storyBeam', 'drawFerris'] };
    const r = await SC.capture(page, spec);
    r.sx = sc.sx; r.sy = sc.sy; r.name = sc.name;
    fs.writeFileSync(path.join(OUT, sc.name + '.bin'), v8.serialize(r));
    const gs = Object.entries(r.groups).map(([n, g]) => n + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows})`)).join(' ');
    console.log(sc.name, 'T', T, 'tiles8', r.tiles8.length, 'imgs', r.imgs.length, gs);
  }
  await P.close();
})();
