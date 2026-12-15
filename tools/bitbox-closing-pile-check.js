#!/usr/bin/env node
// CLOSING TIME pile-up check (the "throw many at once and they stack" bug): sets up crowded floors, a big lug in the lane,
// throws several customers in quick succession and fails if bodies keep knocking each other about (a body bowled more
// than once per throw), stay on the floor, or the popups pile up.   CANVAS=/path/to/node_modules/canvas node tools/bitbox-closing-pile-check.js [--shots DIR]
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas, Image } = require(process.env.CANVAS || 'canvas');
const ROOT = path.join(__dirname, '../bitbox/');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', MAXF = +(arg('--frames') || 60 * 400), GOD = process.argv.includes('--god'), SEED = +(arg('--seed') || 1);
class Img { set src(s) { const im = new Image(); im.onload = () => { this.width = im.width; this.height = im.height; this._im = im; this.onload && this.onload(); }; im.onerror = e => this.onerror && this.onerror(e); im.src = path.join(ROOT, s.split('?')[0]); } }
const mkCanvas = () => { const c = createCanvas(1, 1); const gc = c.getContext.bind(c); c.getContext = () => gc('2d'); return c; };
const store = {};
const sb = { console, Math, JSON, Date, Error, Array, Object, Map, Set, Uint8Array, Float32Array, Promise, setTimeout, String, Number,
  document: { createElement: () => mkCanvas() }, addEventListener() {}, navigator: {}, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  Image: Img };
sb.window = sb; vm.createContext(sb);
// drawImage of our Img wrapper
const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const di = proto.drawImage;
proto.drawImage = function (im, ...a) { return di.call(this, im && im._im ? im._im : im, ...a); };
const sounds = {};
sb.Chip = { play: n => { sounds['song:' + n] = (sounds['song:' + n] || 0) + 1; }, sfx: n => { sounds[n] = (sounds[n] || 0) + 1; }, stop() {} };
for (const f of ['js/core.js', 'games/closing/i18n.js', 'games/closing/art.js', 'games/closing/stages.js', 'games/closing/music.js', 'games/closing/game.js', 'games/closing/screens.js'])
  vm.runInContext(fs.readFileSync(ROOT + f, 'utf8'), sb, { filename: f });
const BB = sb.BB, IN = BB.IN, G = BB.GAMES.find(g => g.id === 'closing');
const cv = createCanvas(320, 240), ctx = cv.getContext('2d');
const frames = [];
const snap = tag => { BB.D.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); G.draw(ctx); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, tag + '.png'), cv.toBuffer('image/png')); } frames.push(tag); };
let held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
const tap = a => { IN.press[a] = true; };
G.boot(); G.newGame('normal');
for (let i = 0; i < 260; i++) { G.step(); IN.endStep(); if (G.S.mode === 'play') break; }
const S = G.S;

let bowls = 0, bad = 0; const sfx0 = sb.Chip.sfx; sb.Chip.sfx = n => { if (n === 'bowl') bowls++; sfx0(n); };
function throwFrom(c, dir) { S.P.x = c.x - dir * 14; S.P.y = c.y; S.P.dir = dir; S.P.st = 'free'; S.P.hold = 0;
  IN.press.a = true; G.step(); IN.endStep(); for (let k = 0; k < 24; k++) { G.step(); IN.endStep(); }
  IN.press.a = true; G.step(); IN.endStep(); }
function scene(kinds, label, throws) {
  S.cu.length = 0; S.q = []; S.total = 99; S.outs = 0; S.pops = []; S.tables.forEach(t => t.b = 0); bowls = 0; S.P.inv = 99999;
  kinds.forEach(([k, x, y]) => { const c = G.addCust(k, x, y); c.st = 'idle'; c.cd = 9999; c.t = -9999; });
  let maxPops = 0, maxStuck = 0; const log = [];
  const run = n => { for (let k = 0; k < n; k++) { G.step(); IN.endStep(); maxPops = Math.max(maxPops, S.pops.length); } };
  throws.forEach(([idx, dir], j) => { const c = S.cu[idx]; if (c.st === 'out') return; throwFrom(c, dir); run(18); if (j === throws.length - 1) { run(20); snap(label); } });
  for (let k = 0; k < 12; k++) { run(60); log.push(S.cu.map(c => c.st[0] + Math.round(c.x)).join(' ')); }
  const air = S.cu.filter(c => c.st === 'fly' || c.st === 'down' || c.st === 'land').length;
  console.log(label, 'outs', S.outs, '/', S.cu.length, 'bowls', bowls, 'maxPops', maxPops, 'stillDown', air);
  if (bowls > S.cu.length || air > 0 || maxPops > 8) { console.log('  FAIL', log.slice(-3).join(' | ')); bad++; }
}
scene([['sot', 280, 190], ['rowdy', 250, 190], ['sot', 225, 192], ['rowdy', 200, 189], ['sot', 175, 191], ['slinger', 150, 190], ['sot', 120, 190]], 'crowd', [[0, -1]]);
scene([['sot', 280, 190], ['rowdy', 250, 190], ['sot', 225, 192], ['lug', 160, 190], ['sot', 120, 190], ['rowdy', 300, 191]], 'lug', [[0, -1], [5, -1], [1, -1]]);
scene([['sot', 240, 190], ['rowdy', 215, 190], ['lug', 170, 191], ['sot', 150, 190], ['rowdy', 130, 189], ['sot', 90, 192], ['slinger', 280, 190]], 'round3', [[0, -1], [6, -1], [3, 1], [4, 1]]);
if (bad) { console.log('FAIL', bad); process.exit(1); } console.log('OK');
