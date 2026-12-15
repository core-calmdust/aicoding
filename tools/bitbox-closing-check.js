#!/usr/bin/env node
// CLOSING TIME (bitbox/games/closing) check without a browser: node-canvas stands in for the page, an autopilot plays
// (walks up to the nearest customer, grabs, turns left and throws him out; shoves punchers and mugs) and reports
// errors, rounds cleared, misses and the sounds used; with --shots DIR it saves frames and every screen as PNG.
//   npm i canvas (anywhere; CANVAS=/path/to/node_modules/canvas), then   node tools/bitbox-closing-check.js [--shots DIR] [--gm easy|normal|arcade] [--frames N] [--idle]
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
G.boot();
G.selectMode(); if (SHOTS) snap('select');
G.newGame(GM); if (G.S.seed != null) G.S.seed = SEED;
for (let i = 0; i < 90; i++) { G.step(); IN.endStep(); } if (SHOTS) snap('intro');
let f = 0, misses = 0, lastShot = 0, rounds = [], throwsN = 0, carryT = 0;
const S0 = () => G.S;
if (GOD) G.S.lives = 99;
while (f < MAXF) {
  f++; const S = G.S;
  if (S.mode === 'intro' && S.t > 60) tap('a');
  if (S.mode === 'continue') tap('a');
  if (S.mode === 'gameover' || S.mode === 'entry' || S.mode === 'title' || S.mode === 'scores') break;
  if (S.mode === 'dying' && S.t === 1) misses++;
  if (S.mode === 'clear' && S.t === 1) rounds.push({ round: S.round + 1, f, outs: S.outs, best: S.best, clock: Math.round(S.clock / 60), dmg: S.dmg });
  if (S.mode === 'clear' && S.t === 200 && SHOTS) snap('clear' + (S.round + 1));
  if (S.mode === 'play' && process.argv.includes('--idle')) { /* stand still: time up, misses, continue */ }
  else if (S.mode === 'play') {
    const P = S.P; let mx = 0, my = 0;
    if (P.st === 'carry') {
      carryT++;
      // walk toward the door a little, facing left, then throw
      mx = -1;
      if (carryT > 6 && P.dir < 0) { tap('a'); throwsN++; carryT = 0; }
    } else if (P.st === 'free') {
      carryT = 0;
      const cs = S.cu.filter(c => G.touchable(c));
      let best = null, bd = 1e9;
      for (const c of cs) { const d = Math.abs(c.x - P.x) + Math.abs(c.y - P.y) * 2; if (d < bd) { bd = d; best = c; } }
      if (best) {
        // stand on the customer's right so the throw goes left to the door
        const wantX = best.x + 14, dx = wantX - P.x, dy = best.y - P.y;
        if (Math.abs(dy) > 3) my = Math.sign(dy);
        if (Math.abs(dx) > 3) mx = Math.sign(dx);
        const rel = (best.x - P.x) * P.dir;
        if (Math.abs(dx) <= 6 && Math.abs(dy) <= 5) {
          if (P.dir > 0) mx = -1;   // turn to face it
          else if (best.k === 'lug' && best.st !== 'dazed') { if ((f & 7) === 0) tap('b'); }
          else if (rel > 0) tap('a');
        }
        if ((best.st === 'wind' || best.st === 'swing') && Math.abs(best.x - P.x) < 28 && Math.abs(dy) < 8 && (f & 3) === 0) tap('b');
      }
      for (const m of S.mugs || []) if (Math.abs(m.x - P.x) < 26 && Math.abs(m.y - P.y) < 10 && (m.x - P.x) * P.dir > 0) tap('b');
    }
    set('l', mx < 0); set('r', mx > 0); set('u', my < 0); set('d', my > 0);
    if (SHOTS && f - lastShot > 900) { snap('f' + f); lastShot = f; }
  }
  try { G.step(); } catch (e) { console.log('ERROR at f', f, 'mode', S.mode, e.stack.split('\n').slice(0, 4).join(' | ')); process.exit(1); }
  if (f % 7 === 0) { try { snap('_'); frames.pop(); } catch (e) { console.log('DRAW ERROR f', f, S.mode, e.stack.split('\n').slice(0, 4).join(' | ')); process.exit(1); } }
  IN.endStep();
}
const S = G.S;
console.log(JSON.stringify({ f, mode: S.mode, fin: S.fin || 0, round: S.round + 1, score: S.score, misses, throwsN, rounds, lives: S.lives }));
console.log('sounds', JSON.stringify(sounds));
if (SHOTS) {
  const shot = (m, t, o) => { G.S = Object.assign(G.S, { mode: m, t }, o || {}); snap(m + (o && o.fin ? '_end' : '')); };
  const keep = G.S;
  try {
    shot('continue', 250, { cs: 0, cont: 2 }); shot('gameover', 140, { fin: 0 }); shot('gameover', 260, { fin: 1 });
    G.S = G.attractState(); G.S.t = 100; snap('title'); G.S.t = 140; snap('title2'); G.S.mode = 'cast'; G.S.t = 300; snap('cast'); G.S.mode = 'scores'; G.S.t = 20; snap('scores');
    G.S = Object.assign({}, keep, { mode: 'entry', t: 10, name: ['B', 'E', 'L'], ni: 1 }); snap('entry');
  } catch (e) { console.log('SCREEN ERROR', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
