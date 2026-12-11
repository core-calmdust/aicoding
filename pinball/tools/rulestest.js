/* Drives the rules with scripted switch events (no physics) and checks what they do.
   node pinball/tools/rulestest.js [table=observatory] */
const path = require('path');
global.self = global; global.document = { documentElement: { lang: 'en' } }; global.navigator = { language: 'en' };
const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } };
const TABLE = process.argv[2] || 'observatory';
const R = p => require(path.join(__dirname, '..', p));
R('i18n.js'); R('engine.js'); R('tables/' + TABLE + '.js'); R('rules-core.js'); R('tables/' + TABLE + '-rules.js');
const CONST = new Proxy({}, { get: () => ({ s: [[0, 0]], l: [] }) });
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
function setup(players) {
  const T = global.PinTables[TABLE].build(), world = global.PinPhys.World(T, 5);
  const A = { world, T, theme: { CONST }, view: {}, toys: { state: { ready: false, active: false, spin: 0 } }, shake() {}, flash() {}, sound() {}, music() {} };
  const rules = global.PinRules[TABLE](A), C = rules.core; rules.start(players || 1);
  const run = (sec) => { for (let t = 0; t < sec; t += 1 / 60) { world.step(1 / 60).forEach(e => rules.event(e)); rules.tick(1 / 60); } };
  const ev = e => { rules.event(Object.assign({ t: world.t }, e)); };
  const plunge = () => { ev({ type: 'plunge', k: .8 }); };
  const drainAll = () => { world.balls.forEach(b => { b.mode = 'gone'; ev({ type: 'drain', ball: b.id }); }); world.balls.length = 0; };
  return { T, world, A, rules, C, run, ev, plunge, drainAll };
}
const lampOn = (C, id) => !!C.lamps[id];
// 1) a mode: lit at the start → the dome starts it; its shots score; it times out
{ const { C, ev, plunge, run, A } = setup(); plunge(); run(.2);
  ok(C.p.modeLit && lampOn(C, 'aScoop'), 'mode lit at the start, the dome arrow flashes');
  ok(A.toys.state.ready, 'the dome toy opens when a mode is ready');
  ev({ type: 'sw', dev: 'scoop', id: 'scoop', ball: 1 });
  ok(C.p.played[0] === 1 && lampOn(C, 'mode1'), 'the dome starts ORION');
  const s0 = C.p.score; const lit = Object.keys(C.lamps).filter(k => /^a/.test(k) && C.lamps[k] && C.lamps[k].m === 'fast');
  ok(lit.length === 2, 'ORION lights two shots: ' + lit.join(','));
  const shotOf = { aOrbL: { type: 'sw', dev: 'rollover', id: 'orbL', vy: 500 }, aOrbR: { type: 'sw', dev: 'rollover', id: 'orbR', vy: 500 }, aRampL: { type: 'railOut', id: 'rampL', made: true }, aRampR: { type: 'railOut', id: 'rampR', made: true }, aDrop: { type: 'sw', dev: 'drop', id: 'd1', bank: 'L' }, aTgt: { type: 'sw', dev: 'target', id: 't1' } };
  ev(shotOf[lit[0]]); ok(C.p.score - s0 >= 150000, 'a lit ORION shot scores ' + (C.p.score - s0));
  run(31); ok(!lampOn(C, 'aScoop') || C.lamps.aScoop.m !== 'fast', 'the mode ends after 30 s');
  ok(C.p.sel === 1, 'the selection moves on to the next constellation');
}
// 2) the stand-ups relight the dome; the slings move the selection
{ const { C, ev, plunge, run } = setup(); plunge(); run(.2);
  ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(31);
  ok(!C.p.modeLit, 'after a mode the dome is unlit');
  ev({ type: 'sw', dev: 'target', id: 't1' }); ev({ type: 'sw', dev: 'target', id: 't2' });
  ok(C.p.modeLit, 'the two stand-ups light the next mode');
  const s = C.p.sel; ev({ type: 'sw', dev: 'sling', id: 'slingL' }); ok(C.p.sel !== s, 'a sling moves the selection (' + s + '→' + C.p.sel + ')');
}
// 3) locks → eclipse multiball → jackpots → super jackpot
{ const { C, ev, plunge, run, world } = setup(); plunge(); run(.2);
  for (let k = 0; k < 3; k++) { world.T.drops.forEach(d => { d.down = true; }); ev({ type: 'sw', dev: 'drop', id: 'd3', bank: 'L' }); run(1); ev({ type: 'railOut', id: 'rampR', made: true }); run(.3); }
  run(3);
  ok(C.multiball && C.inPlay >= 2, 'three locks start the eclipse multiball (' + world.balls.length + ' balls)');
  const s0 = C.p.score; ev({ type: 'railOut', id: 'rampL', made: true }); ev({ type: 'railOut', id: 'rampR', made: true });
  ok(C.p.score - s0 >= 1000000, 'two jackpots score ' + (C.p.score - s0));
  ok(lampOn(C, 'aScoop') && C.lamps.aScoop.m === 'fast', 'the super jackpot is lit at the dome');
  const s1 = C.p.score; ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); ok(C.p.score - s1 >= 1500000, 'super jackpot ' + (C.p.score - s1));
  run(20); // save over
  // drain down to one ball
  while (world.balls.length > 1) { const b = world.balls.pop(); ev({ type: 'drain', ball: b.id }); }
  ok(!C.multiball, 'the multiball ends at one ball');
}
// 4) extra ball, bonus, game over, multiplayer rotation
{ const { C, ev, plunge, run, drainAll } = setup(2); plunge(); run(.2);
  ['u1', 'u2', 'u3'].forEach(u => ev({ type: 'sw', dev: 'target', id: u }));
  ok(C.p.ebLit, 'the upper targets light the extra ball');
  C.p.modeLit = false; ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); ok(C.p.extra === 1, 'the dome collects it');
  ['lane1', 'lane2', 'lane3'].forEach(l => ev({ type: 'sw', dev: 'rollover', id: l, vy: -100 }));
  ok(C.p.bx === 2, 'three lanes: bonus 2x');
  for (let i = 0; i < 10; i++) ev({ type: 'sw', dev: 'bumper', id: 'pop1' });
  run(11); const before = C.p.score; drainAll(); run(8);
  ok(C.cur === 0 && C.p.ball === 1 && C.p.score > before, 'the extra ball: the same player shoots again, the bonus is added (' + (C.p.score - before) + ')');
  drainAll(); run(8); ok(C.cur === 1, 'then player 2');
  let guard = 0; while (!C.done && guard++ < 20) { run(.5); drainAll(); run(8); }
  ok(C.done, 'the game ends after 3 balls each');
}
// 5) tilt
{ const { C, ev, plunge, run } = setup(); plunge(); run(.2);
  for (let i = 0; i < 3; i++) { ev({ type: 'nudge', bob: 900 }); run(1.2); }
  ok(C.tilted, 'three warnings tilt'); const s = C.p.score; ev({ type: 'sw', dev: 'bumper', id: 'pop1' }); ok(C.p.score === s, 'no scoring while tilted');
}
// 6) skill shot and super skill shot
{ const { C, ev, plunge, run, T } = setup(); const lane = 0; C.p && (C.p.lanes = [0, 0, 0]);
  run(.1); const sk = Object.keys(C.lamps).find(k => /^lane/.test(k) && C.lamps[k] && C.lamps[k].m === 'fast');
  plunge(); const s = C.p.score; ev({ type: 'sw', dev: 'rollover', id: sk, vy: -200 }); ok(C.p.score - s >= 250000, 'skill shot on the flashing lane (' + sk + ')');
}
{ const { C, ev, run, T } = setup(); T.flippers[0].on = true; ev({ type: 'plunge', k: .9 }); T.flippers[0].on = false; run(2);
  const s = C.p.score; ev({ type: 'railOut', id: 'rampL', made: true }); ok(C.p.score - s >= 1000000, 'super skill shot (left flipper held, then the left ramp)');
}
// 7) all six modes → the wizard mode
{ const { C, ev, plunge, run, world } = setup(); plunge(); run(.2);
  for (let i = 0; i < 6; i++) { C.p.modeLit = true; ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(31); }
  ok(C.p.played.every(Boolean) && lampOn(C, 'wizard'), 'all six played: the wizard insert flashes');
  ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(5);
  ok(C.multiball && C.inPlay + world.trough >= 4 && world.balls.length >= 2 && C.p.wizards === 1, 'the dome starts GRAND ORRERY (' + world.balls.length + ' balls, trough ' + world.trough + ', inPlay ' + C.inPlay + ', ball ' + C.p.ball + ')');
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
