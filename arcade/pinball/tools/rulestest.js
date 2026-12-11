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
  // the rules alone (no physics: the balls never drain by themselves, so the scripted shots decide everything)
  const run = (sec) => { for (let t = 0; t < sec; t += 1 / 60) rules.tick(1 / 60); };
  const ev = e => { rules.event(Object.assign({ t: world.t }, e)); };
  const plunge = () => { ev({ type: 'plunge', k: .8 }); };
  // a ball into the dome: one of the playfield's balls drops into the scoop (as the physics would), then its switch
  const dome = () => { const b = world.balls.find(q => q.mode === 'pf'); if (b) { b.mode = 'held'; b.held = 'scoop'; T.scoops[0].held.push(b); } ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); };
  const drainAll = () => { world.balls.forEach(b => { b.mode = 'gone'; ev({ type: 'drain', ball: b.id }); }); world.balls.length = 0; };
  return { T, world, A, rules, C, run, ev, plunge, drainAll, dome };
}
const lampOn = (C, id) => !!C.lamps[id];
const shotOf = { aOrbL: { type: 'sw', dev: 'rollover', id: 'orbL', vy: 500 }, aOrbR: { type: 'sw', dev: 'rollover', id: 'orbR', vy: 500 }, aRampL: { type: 'railOut', id: 'rampL', made: true }, aRampR: { type: 'railOut', id: 'rampR', made: true }, aDrop: { type: 'sw', dev: 'drop', id: 'd1', bank: 'L' }, aTgt: { type: 'sw', dev: 'target', id: 't1' } };
const litArrows = (C, m) => Object.keys(C.lamps).filter(k => /^a[A-Z]/.test(k) && C.lamps[k] && (!m || C.lamps[k].m === m));
// play one observation round to the end by shooting every lit arrow
const inRound = C => Object.keys(C.lamps).some(k => /^star/.test(k) && C.lamps[k] && C.lamps[k].m === 'blink');
function clearOne(S) { const { C, run, dome, ev } = S; let k = 0; do { dome(); run(2.5); } while (!inRound(C) && k++ < 3); let g = 0; while (C.lamps.star1 && C.lamps.star1.m !== 'slow' && g++ < 8) { const l = litArrows(C, 'fast'); if (!l.length) break; ev(shotOf[l[0]]); run(.4); } run(3); }
// 1) the dome is lit at the start; it starts a round; the round lights only its shots and fills the star chart
{ const S = setup(), { C, ev, plunge, run, A } = S; plunge(); run(.2);
  ok(C.p.domeLit && C.lamps.aScoop && litArrows(C).length === 1, 'at the start only the dome arrow is lit: ' + litArrows(C).join(','));
  ok(A.toys.state.ready, 'the dome toy opens when a round is ready');
  ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(.1);
  const lit = litArrows(C, 'fast');
  ok(lit.length === 3 && !lit.includes('aScoop'), 'the first round (apprentice) lights three shots: ' + lit.join(','));
  ok(C.lamps.star1 && C.lamps.star1.m === 'blink' && C.lamps.star3 && !C.lamps.star4, 'the star chart shows three stars waiting');
  ok(C.lamps.round1 && C.lamps.round1.m === 'blink', 'the first moon-phase insert blinks');
  const s0 = C.p.score; ev(shotOf[lit[0]]);
  ok(C.p.score - s0 >= 100000 && C.lamps.star1.m === 'on' && litArrows(C, 'fast').length === 2, 'a lit shot catches a star (' + (C.p.score - s0) + '), its arrow goes out');
  const s1 = C.p.score; ev(shotOf[lit[0]]); ok(C.p.score - s1 < 100000, 'an unlit shot catches nothing');
  ev(shotOf[lit[1]]); ev(shotOf[lit[2]]); run(.1);
  ok(C.p.rounds === 1 && C.p.domeLit && C.lamps.round1.m === 'on', 'three stars: the constellation is complete, round 1 lit, the dome relit');
}
// 2) a round runs out → the dome goes dark; the two green targets relight it; drops add time
{ const S = setup(), { C, ev, plunge, run, T } = S; plunge(); run(.2);
  ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(2.5);
  T.drops.forEach(d => { d.down = true; }); ev({ type: 'sw', dev: 'drop', id: 'd3', bank: 'L' }); run(.1);
  ok(C.dmd && true, 'drops during a round'); run(46);
  ok(C.p.rounds === 0 && litArrows(C, 'fast').length > 0, 'the drop bank added 10 s (still running after 48 s)');
  run(6);
  ok(!C.p.domeLit && !C.lamps.aScoop && C.lamps.aTgt, 'the round runs out: the dome is dark, the target arrow points at the relight');
  ev({ type: 'sw', dev: 'target', id: 't1' }); ev({ type: 'sw', dev: 'target', id: 't2' });
  ok(C.p.domeLit && C.lamps.aScoop, 'the two green targets relight the dome');
}
// 3) three rounds → eclipse multiball → jackpots → super jackpot → promotion
{ const S = setup(), { C, ev, plunge, run, world, T } = S; plunge(); run(.2);
  clearOne(S);
  ok(C.p.lockLit && C.lamps.aScoop && C.lamps.aScoop.m === 'fast' && T.rails[0].divOn, 'a constellation lights the lock: the dome arrow flashes, the telescope diverter is switched to the dome');
  const nb = world.balls.length; S.dome(); run(2.5);
  ok(C.p.locks === 1 && !C.p.lockLit && !T.rails[0].divOn && world.trough === T.troughN - 2, 'the dome locks the ball: it goes up into the dome, a new ball is served (' + world.balls.length + ' balls, trough ' + world.trough + ')');
  ok(C.p.domeLit && C.lamps.aScoop && C.lamps.aScoop.m === 'blink', 'then the dome is lit for the next round');
  clearOne(S); S.dome(); run(2.5); ok(C.p.locks === 2, 'the second lock');
  clearOne(S); ok(C.p.lockLit && C.p.rounds === 3, 'the third constellation: the eclipse is ready at the dome');
  S.dome(); run(5.5);
  ok(C.multiball && C.inPlay === 3 && world.balls.length === 3 && C.p.locks === 0, 'the dome releases the locked balls: the eclipse multiball (' + world.balls.length + ' balls, in play ' + C.inPlay + ')');
  ok(T.movers[0].up, 'the comet sweeps across the dome during the eclipse');
  const j0 = C.p.score; ev({ type: 'sw', dev: 'mover', id: 'comet', below: true }); run(.1);
  const s0 = C.p.score; ev(shotOf.aRampL); ev(shotOf.aRampR);
  ok(C.p.score - s0 >= 1100000, 'two jackpots score ' + (C.p.score - s0) + ' (the comet raised them)');
  ok(C.lamps.aScoop && C.lamps.aScoop.m === 'fast', 'the super jackpot is lit at the dome');
  const s1 = C.p.score; S.dome(); ok(C.p.score - s1 >= 1500000, 'super jackpot ' + (C.p.score - s1));
  run(20);
  while (world.balls.length > 1) { const b = world.balls.pop(); ev({ type: 'drain', ball: b.id }); }
  ok(!C.multiball && C.p.rank === 1 && C.p.rounds === 0 && C.lamps.rank2, 'the multiball ends: promoted to assistant');
  S.dome(); run(.1); if (!inRound(C)) { run(2.5); S.dome(); run(.1); }
  ok(litArrows(C, 'fast').length === 4 && C.lamps.star4, 'an assistant\'s round has four stars');
}
// 3c) the gimmicks in a round: the comet adds time, the orrery's magnet is armed once and brings a star, the dome's doors
{ const S = setup(), { C, ev, plunge, run, T, world } = S; plunge(); run(.2);
  ok(!T.movers[0].up && !T.magnets[0].armed && !T.lifts[0].up, 'nothing moves before a round');
  S.dome(); run(2.5);
  ok(T.movers[0].up && T.magnets[0].armed && C.lamps.magL, 'a round: the comet rises, the orrery is armed (its lamps blink)');
  ev({ type: 'sw', dev: 'mover', id: 'comet', below: true }); run(.1);
  ev({ type: 'sw', dev: 'mover', id: 'comet', below: false }); run(.1);
  const got0 = Object.keys(C.lamps).filter(k => /^star/.test(k) && C.lamps[k] && C.lamps[k].m === 'on').length;
  ev({ type: 'sw', dev: 'magnet', id: 'orrery' }); ok(!T.magnets[0].armed && !C.lamps.magL, 'the catch disarms it');
  ev({ type: 'release', id: 'orrery' }); run(.1);
  const got1 = Object.keys(C.lamps).filter(k => /^star/.test(k) && C.lamps[k] && C.lamps[k].m === 'on').length;
  ok(got1 === got0 + 1, 'the ride round the sun brings a star (' + got0 + ' → ' + got1 + ')');
  ev({ type: 'release', id: 'orrery' }); run(.1);
  ok(Object.keys(C.lamps).filter(k => /^star/.test(k) && C.lamps[k] && C.lamps[k].m === 'on').length === got1, 'only once a round');
  run(41); ok(inRound(C), 'the comet added 5 s (40 s round still running at 41 s)'); run(6); ok(!inRound(C) && !T.movers[0].up, 'the round runs out, the comet sinks');
  ['u1', 'u2', 'u3'].forEach(u => ev({ type: 'sw', dev: 'target', id: u })); run(.1);
  ok(C.p.ebLit && T.lifts[0].up && T.lifts[1].up, 'the extra ball is lit: the dome\'s doors rise');
  C.p.domeLit = false; S.dome(); run(2.5); ok(!T.lifts[0].up && C.p.extra === 1, 'collected: the doors go down');
}
// 3b) a round in progress survives the drain (the dome stays lit)
{ const S = setup(), { C, ev, plunge, run, drainAll } = S; plunge(); run(.2);
  ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); run(12); drainAll(); run(8);
  ok(C.p.ball === 2 && C.p.domeLit, 'a round lost to the drain: the dome is lit again for the next ball');
}
// 4) extra ball, bonus, game over, multiplayer rotation
{ const { C, ev, plunge, run, drainAll } = setup(2); plunge(); run(.2);
  ['u1', 'u2', 'u3'].forEach(u => ev({ type: 'sw', dev: 'target', id: u }));
  ok(C.p.ebLit, 'the upper targets light the extra ball');
  C.p.domeLit = false; ev({ type: 'sw', dev: 'scoop', id: 'scoop' }); ok(C.p.extra === 1, 'the dome collects it');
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
// 7) director → the wizard at the dome
{ const S = setup(), { C, ev, plunge, run, world, T } = S; plunge(); run(.2); C.p.extra = 20; // (real drains happen between the scripted shots)
  for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) clearOne(S); S.dome(); run(5.5); ok(C.multiball, 'eclipse ' + (r + 1)); run(20); while (world.balls.length > 1) { const b = world.balls.pop(); ev({ type: 'drain', ball: b.id }); } run(.5); }
  run(9); if (!world.balls.length || C.inPlay === 0) { run(9); }
  console.log('   rank', C.p.rank, 'wizLit', C.p.wizLit, 'ball', C.p.ball, 'state', C.state, 'mb', C.multiball, 'lamps', JSON.stringify(C.lamps.aScoop), !!C.lamps.wizard); ok(C.p.rank === 3 && C.p.wizLit && C.lamps.wizard && C.lamps.aScoop.m === 'fast', 'director: the wizard insert flashes, the dome arrow points to it');
  S.dome(); run(5);
  ok(C.multiball && C.inPlay + world.trough >= 4 && T.lifts[0].up && !T.movers[0].up && litArrows(C, 'fast').length >= 4, 'the dome starts GRAND ORRERY, every shot lit (' + world.balls.length + ' balls, ' + litArrows(C, 'fast').join() + ')');
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
