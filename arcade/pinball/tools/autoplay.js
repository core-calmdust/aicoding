/* Plays whole games headless (no rendering): the physics, the table, the rules — with a simple bot on the flippers.
   node pinball/tools/autoplay.js [games=3] [table=observatory] [--seed N] [--log] [--deep]
   --deep: a helping hand drives the bot through the whole game (a round's stars are granted every few seconds; a ball is put
   into the dome's mouth when it is lit) so the locks, the eclipse, the ranks and the wizard run with real balls.
   Prints per game: the score, the play time, what the rules did (modes, multiballs, jackpots…), and any error. */
const path = require('path');
global.self = global; global.document = { documentElement: { lang: 'en' } }; global.navigator = { language: 'en' };
const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } };
const args = process.argv.slice(2), num = args.filter(a => /^\d+$/.test(a));
const games = +(num[0] || 3), TABLE = args.find(a => /^[a-z]+$/.test(a)) || 'observatory', LOG = args.includes('--log'), DEEP = args.includes('--deep');
const R = p => require(path.join(__dirname, '..', p));
R('i18n.js'); R('engine.js'); R('tables/' + TABLE + '.js'); R('rules-core.js'); R('tables/' + TABLE + '-rules.js');
const CONST = { orion: { s: [[0, 0]], l: [] }, cygnus: { s: [[0, 0]], l: [] }, scorpius: { s: [[0, 0]], l: [] }, lyra: { s: [[0, 0]], l: [] }, cassiopeia: { s: [[0, 0]], l: [] }, pegasus: { s: [[0, 0]], l: [] } };
let seed = +(args[args.indexOf('--seed') + 1]) || 11;
const UPT = { all: 0, up: 0, top: 0 };
process.on('exit', () => console.log(`all games — ball time: upper ${(100 * UPT.up / (UPT.all || 1)).toFixed(0)}%  top ${(100 * UPT.top / (UPT.all || 1)).toFixed(0)}%`));
for (let g = 0; g < games; g++) {
  const T = global.PinTables[TABLE].build(), world = global.PinPhys.World(T, seed++);
  const toys = { state: { ready: false, active: false, spin: 0 } };
  const stats = {};
  const A = { world, T, theme: { CONST }, view: {}, toys, shake() {}, flash() {}, sound() {}, music() {}, audio: null };
  const rules = global.PinRules[TABLE](A), C = rules.core;
  const origShow = C.show; C.show = o => { stats.shows = (stats.shows || 0) + 1; return origShow(o); };
  rules.start(1);
  const dt = 1 / 60; let plk = 1, t = 0, flipL = 0, flipR = 0, pull = -1, err = null, held = { left: false, right: false }, hold = { left: 0, right: 0 }, hmax = { left: 0, right: 0 }, cool = { left: 0, right: 0 };
  const count = k => { stats[k] = (stats[k] || 0) + 1; };
  let helpT = 0; const upT = { all: 0, up: 0, top: 0 };
  function deepHelp(now) {
    if (C.state !== 'play' || now - helpT < 4) return;
    const lit = Object.keys(C.lamps).filter(k => /^a[A-Z]/.test(k) && C.lamps[k] && C.lamps[k].m === 'fast');
    const inRound = Object.keys(C.lamps).some(k => /^star/.test(k) && C.lamps[k] && C.lamps[k].m === 'blink');
    const shotOf = { aOrbL: { type: 'sw', dev: 'rollover', id: 'orbL', vy: 500 }, aOrbR: { type: 'sw', dev: 'rollover', id: 'orbR', vy: 500 }, aRampL: { type: 'railOut', id: 'rampL', made: true }, aRampR: { type: 'railOut', id: 'rampR', made: true }, aDrop: { type: 'sw', dev: 'drop', id: 'd1', bank: 'L' }, aTgt: { type: 'sw', dev: 'target', id: 't1' } };
    if (inRound && lit.length) { const k = lit.find(a => shotOf[a]); if (k) { helpT = now; rules.event(Object.assign({ t: world.t }, shotOf[k])); count('help'); } return; }
    // the dome lit (a round, a lock, the eclipse, the wizard, a super jackpot): a playfield ball is put into the dome's mouth
    const dome = C.lamps.aScoop && (C.lamps.aScoop.m === 'fast' || C.lamps.aScoop.m === 'blink');
    if (dome || (C.multiball && lit.length)) {
      const b = world.balls.find(q => q.mode === 'pf' && q.y > 260 && q.y < 900); if (!b) return; helpT = now;
      if (dome) { b.x = 238; b.y = 740; b.vx = 0; b.vy = 600; b.z = 0; count('helpDome'); }
      else { const k = lit.find(a => shotOf[a]); if (k) rules.event(Object.assign({ t: world.t }, shotOf[k])); count('helpJp'); }
    }
  }
  try {
    while (!rules.over && t < (+process.env.TMAX || 600)) {
      // the bot: flip when a ball comes down near a flipper (with some human-like timing noise); plunge when resting
      const near = side => world.balls.some(b => b.mode === 'pf' && b.vy < 80 && b.y < 225 && b.y > 150 && (side === 'left' ? b.x < 238 && b.x > 100 : b.x >= 238 && b.x < 380));
      const nearU = world.balls.some(b => b.mode === 'pf' && b.y > 680 && b.y < 760 && b.x > 380 && b.x < 470 && b.vy < 0);
      ['left', 'right'].forEach(s => {
        const ht = hold[s];
        if (held[s]) { hold[s] += dt; if (hold[s] > hmax[s]) { held[s] = false; world.flip(s, false); hold[s] = 0; cool[s] = .12; } return; }
        cool[s] -= dt; if (cool[s] > 0) return;
        const fast = world.balls.some(b => b.mode === 'pf' && b.vy < -60 && b.y < 235 && b.y > 160 && (s === 'left' ? b.x < 238 && b.x > 95 : b.x >= 238 && b.x < 385));
        if (fast || (s === 'right' && nearU)) { if (Math.random() < .25) return; held[s] = true; world.flip(s, true); hold[s] = 0; hmax[s] = Math.random() < .35 ? .6 + Math.random() * 1.2 : .12 + Math.random() * .15; }
      });
      const P = T.plunger, atP = world.balls.some(b => b.mode === 'pf' && Math.abs(b.x - P.x) < 20 && b.y < P.y + 60 && Math.hypot(b.vx, b.vy) < 60);
      if (atP && pull < 0) { pull = 0; plk = .5 + Math.random() * .5; }
      if (pull >= 0) { pull += dt; world.plungerPull(Math.min(1, pull / .9) * plk); if (pull > .9) { world.plungerRelease(); pull = -1; } }
      const evs = world.step(dt);
      // where the ball spends its time: the upper third (past the shots' mouths) and the top (the lanes, the pops, the loop)
      for (const b of world.balls) { if (b.mode === 'held' || b.y < 60) continue; upT.all += dt; if (b.y > 640) upT.up += dt; if (b.y > 800) upT.top += dt; }
      for (const e of evs) {
        rules.event(e);
        if (e.type === 'railOut' && e.made) count('ramp:' + e.id);
        if (e.type === 'sw') count(e.dev === 'rollover' ? 'ro:' + e.id : e.dev);
        if (e.type === 'drain') count('drain');
      }
      rules.tick(dt, t);
      if (DEEP) deepHelp(t);
      // a stuck ball (no movement for 20 s) is a layout or rules fault
      if (process.env.DBG) for (const b of world.balls) { if (b.mode !== 'pf' || b.y < 120 || Math.hypot(b.vx, b.vy) > 2) { b._st = 0; continue; } b._st = (b._st || 0) + dt; if (b._st > 3 && !b._dumped) { b._dumped = 1;
        const near = T.prims.filter(q => { const px = q.t === 's' ? (q.ax + q.bx) / 2 : q.x, py = q.t === 's' ? (q.ay + q.by) / 2 : q.y; return Math.hypot(px - b.x, py - b.y) < 60; }).map(q => (q.kind || q.t) + ':' + (q.id || '') + ' on=' + q.on + ' ' + (q.t === 's' ? [q.ax, q.ay, q.bx, q.by] : [q.x, q.y, q.r]).map(v => +(+v).toFixed(1)).join(','));
        console.log('STUCK', b.x.toFixed(1), b.y.toFixed(1), 'z', b.z, 'vz', b.vz, JSON.stringify(b).slice(0, 300)); console.log(near.join('\n')); console.log('lifts', T.lifts.map(L => L.id + ' up=' + L.up + ' h=' + L.h.toFixed(2)).join(' '), 'movers', T.movers.map(M => M.id + ' up=' + M.up + ' h=' + M.h.toFixed(2) + ' x=' + M.x.toFixed(0)).join(' ')); } }
      t += dt;
    }
  } catch (e) { err = e.stack; }
  const p = C.players[0];
  if (!rules.over) console.log('   balls at end:', world.balls.map(b => b.mode + ' ' + b.x.toFixed(1) + ',' + b.y.toFixed(1) + ' v=' + Math.hypot(b.vx, b.vy).toFixed(0) + (b.held ? ' held:' + b.held : '')).join(' | '), 'C.state=' + C.state, 'timers=' + C.timers.length);
  console.log(`game ${g + 1}: score ${C.fmt(p ? p.score : 0)}  time ${t.toFixed(0)}s  over=${rules.over}  rank=${p && p.rank} obs=${p && p.obs} mb=${p && p.mb} wiz=${p && p.wizards} ebGot=${p && p.ebGot}`);
  console.log(`    ball time: upper ${(100 * upT.up / (upT.all || 1)).toFixed(0)}%  top ${(100 * upT.top / (upT.all || 1)).toFixed(0)}%`); UPT.up += upT.up; UPT.top += upT.top; UPT.all += upT.all;
  console.log('   ', Object.entries(stats).sort().map(([k, v]) => k + '=' + v).join(' '));
  if (err) console.log('ERROR', err);
}
