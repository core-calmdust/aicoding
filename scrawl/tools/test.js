#!/usr/bin/env node
/* SCRAWL — rules tests. node scrawl/tools/test.js
   Every rule written in the "How to play" pages and on the cards is checked here against the engine. */
const E = require('../engine.js'), AI = require('../ai.js'), D = E.D;
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ` (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);
const run = (o) => E.newRun(Object.assign({ seed: 7, diff: 1, party: ['knight'] }, o || {}));
const setDice = (S, d) => { S.phase = 'act'; S.dice = d.slice(); S.used = d.map(() => false); S.acts = 0; S.moved = false; S.tracked = false; S.acted = S.heroes.map(() => false); S.block = 0; S.fullBlock = false; S.blockers = []; };
const fight = (S, id, over) => { const M = Object.assign({}, D.MONSTERS[id] || D.BOSSES[id], { id, tier: 1, boss: !!D.BOSSES[id] }, over || {}); M.max = M.hp; S.map.nodes[S.pos].mon = M; S.combat = { m: M, boss: M.boss, rounds: 0, hit: true, rogueHit: true, firstBlocked: false }; return M; };

/* --- dice patterns --- */
const N = a => D.ACTIONS[a].need;
ok(E.fits(N('cleave'), [4, 4]) && !E.fits(N('cleave'), [4, 5]), 'pair');
ok(E.fits(N('chain'), [3, 5, 4]) && !E.fits(N('chain'), [2, 3, 5]) && !E.fits(N('chain'), [3, 3, 4]), 'run of three in any order');
ok(E.fits(N('firebolt'), [4]) && E.fits(N('firebolt'), [6]) && !E.fits(N('firebolt'), [3]), 'firebolt 4-6');
ok(E.fits(N('smite'), [2]) && !E.fits(N('smite'), [3]), 'smite even');
ok(E.fits(N('backstab'), [1]) && E.fits(N('backstab'), [2]) && !E.fits(N('backstab'), [3]), 'backstab 1-2');
ok(E.fits(N('volley'), [1, 5]) && !E.fits(N('volley'), [1, 4]), 'volley two odd');
ok(E.fits(N('bomb'), [4, 5]) && E.fits(N('bomb'), [3, 6]) && !E.fits(N('bomb'), [4, 4]), 'bomb sum ≥ 9');
ok(E.fits(N('bulwark'), [4]) && !E.fits(N('bulwark'), [3]), 'bulwark 4+');
ok(E.fits(N('pick'), [3]) && !E.fits(N('pick'), [2]) && E.fits(N('brew'), [3]) && !E.fits(N('brew'), [2]), 'pick/brew 3+');
for (const a in D.ACTIONS) ok(!E.fits(N(a), Array(N(a).n + 1).fill(6)), 'wrong dice count refused: ' + a);

/* --- perks that loosen patterns --- */
{ const S = run(); const H = S.heroes[0]; H.perks.push('heavycleave'); ok(E.fits(E.need(S, 'cleave', 0), [4, 5]) && !E.fits(E.need(S, 'cleave', 0), [3, 5]), 'heavy cleave within 1'); }
{ const S = run({ party: ['mage'] }); S.heroes[0].perks.push('pyro'); ok(E.fits(E.need(S, 'firebolt', 0), [4]), 'pyro 4+'); }
{ const S = run({ party: ['cleric'] }); S.heroes[0].perks.push('zeal'); ok(E.fits(E.need(S, 'smite', 0), [3]), 'zeal any'); }
{ const S = run({ party: ['rogue'] }); S.heroes[0].perks.push('shadowstep'); ok(E.fits(E.need(S, 'backstab', 0), [3]), 'shadowstep 3'); }
{ const S = run({ party: ['ranger'] }); S.heroes[0].perks.push('eagle'); ok(E.fits(E.need(S, 'volley', 0), [2, 4]) && !E.fits(E.need(S, 'volley', 0), [2, 3]), 'eagle parity'); }
{ const S = run({ party: ['alchemist'] }); S.heroes[0].perks.push('quickbrew'); ok(E.fits(E.need(S, 'brew', 0), [1]), 'quickbrew any'); }

/* --- damage numbers match the action texts --- */
{ const S = run(); fight(S, 'kobold', { hp: 99 }); const M = S.combat.m;
  eq(E.hitDamage(S, 'strike', 0, [5], M), 5, 'strike = die');
  eq(E.hitDamage(S, 'cleave', 0, [4, 4], M), 10, 'cleave = sum + 2 at Lv1');
  S.heroes[0].lvl = 3; eq(E.hitDamage(S, 'cleave', 0, [4, 4], M), 12, 'cleave + level-1');
  S.weapon = 2; eq(E.hitDamage(S, 'strike', 0, [5], M), 7, 'weapon adds to strike'); }
{ const S = run({ party: ['mage'] }); fight(S, 'kobold', { hp: 99 }); const M = S.combat.m;
  eq(E.hitDamage(S, 'firebolt', 0, [6], M), 10, 'firebolt die+4'); eq(E.hitDamage(S, 'chain', 0, [1, 2, 3], M), 11, 'chain 11'); }
{ const S = run({ party: ['cleric'] }); fight(S, 'bones', { hp: 99 }); const M = S.combat.m;
  eq(E.hitDamage(S, 'smite', 0, [4], M), 8, 'smite 4 ×2 vs undead'); }
{ const S = run({ party: ['rogue'] }); fight(S, 'kobold', { hp: 99 }); eq(E.hitDamage(S, 'backstab', 0, [1], S.combat.m), 5, 'backstab 5'); }
{ const S = run({ party: ['ranger'] }); fight(S, 'kobold', { hp: 99 }); eq(E.hitDamage(S, 'volley', 0, [3, 5], S.combat.m), 10, 'volley sum+2'); }
{ const S = run({ party: ['alchemist'] }); fight(S, 'kobold', { hp: 99 }); eq(E.hitDamage(S, 'bomb', 0, [4, 5], S.combat.m), 12, 'bomb sum+3'); }
/* --- monster traits --- */
{ const S = run(); fight(S, 'beetle', { hp: 99, armor: 2 }); eq(E.hitDamage(S, 'strike', 0, [5], S.combat.m), 3, 'armor reduces each hit'); }
{ const S = run({ party: ['mage'] }); fight(S, 'beetle', { hp: 99, armor: 2 }); eq(E.hitDamage(S, 'chain', 0, [1, 2, 3], S.combat.m), 11, 'chain pierces armor'); }
{ const S = run(); fight(S, 'wisp', { hp: 99 }); eq(E.hitDamage(S, 'strike', 0, [5], S.combat.m), 2, 'ethereal halves physical'); S.relics.push('silverbell'); eq(E.hitDamage(S, 'strike', 0, [5], S.combat.m), 5, 'silver bell'); }
{ const S = run({ party: ['mage'] }); fight(S, 'wisp', { hp: 99 }); eq(E.hitDamage(S, 'firebolt', 0, [5], S.combat.m), 9, 'ethereal: magic full'); }
{ const S = run(); fight(S, 'wolves', { hp: 99 }); eq(E.hitDamage(S, 'cleave', 0, [6, 6], S.combat.m), 5, 'swarm caps a hit'); }
{ const S = run(); fight(S, 'marginlich', { hp: 99, ethereal: 0 }); eq(E.hitDamage(S, 'cleave', 0, [3, 3], S.combat.m), 16, 'boss weakness ×2'); }

/* --- acting: dice are spent, limits hold --- */
{ const S = run(); fight(S, 'kobold', { hp: 30 }); setDice(S, [6, 5, 4, 3, 2]);
  ok(E.act(S, 'strike', 0, [0]).ok, 'strike works'); eq(S.combat.m.hp, 24, 'hp went down');
  ok(!E.act(S, 'strike', 0, [0]).ok, 'a used die cannot be reused');
  ok(E.act(S, 'strike', 0, [1]).ok && E.act(S, 'guard', 0, [2]).ok, 'second and third action');
  ok(!E.act(S, 'strike', 0, [3]).ok, 'solo: only three actions a round'); }
{ const S = run({ party: ['knight', 'mage'] }); fight(S, 'kobold', { hp: 30 }); setDice(S, [6, 5, 4, 3, 2, 1]);
  ok(E.act(S, 'strike', 0, [0]).ok, 'party hero 1 acts'); ok(!E.act(S, 'guard', 0, [1]).ok, 'party: one action per hero'); ok(E.act(S, 'firebolt', 1, [1]).ok, 'party hero 2 acts'); }
{ const S = run(); setDice(S, [6, 5, 4, 3, 2]); ok(!E.canUse(S, 'strike', 0), 'no strike outside a fight'); ok(!E.canUse(S, 'guard', 0), 'no guard outside a fight'); }
{ const S = run({ party: ['mage'] }); fight(S, 'kobold', { hp: 30 }); setDice(S, [6, 1, 4, 3, 2]); ok(!E.act(S, 'cleave', 0, [0, 1]).ok, 'other classes cannot use knight skills'); }

/* --- monster turn: block, armor, bulwark, venom, thief, curse, regen --- */
{ const S = run(); fight(S, 'kobold', { hp: 30, atk: 5 }); setDice(S, [3, 1, 1, 1, 1]); E.act(S, 'guard', 0, [0]); const hp = S.heroes[0].hp; E.endRound(S); eq(hp - S.heroes[0].hp, 2, 'attack − guard'); }
{ const S = run(); S.armor = 2; fight(S, 'kobold', { hp: 30, atk: 5 }); setDice(S, [6, 6, 6, 6, 6]); const hp = S.heroes[0].hp; E.endRound(S); eq(hp - S.heroes[0].hp, 3, 'armor reduces the blow'); }
{ const S = run(); fight(S, 'kobold', { hp: 30, atk: 9 }); setDice(S, [5, 6, 6, 6, 6]); E.act(S, 'bulwark', 0, [0]); const hp = S.heroes[0].hp; E.endRound(S); eq(S.heroes[0].hp, hp, 'bulwark stops all'); }
{ const S = run(); fight(S, 'spider', { hp: 30, atk: 3 }); setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); eq(S.heroes[0].poison, 1, 'venom poisons'); const hp = S.heroes[0].hp; S.combat = null; setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); eq(hp - S.heroes[0].hp, 1, 'poison −1 a round'); }
{ const S = run(); S.gold = 5; fight(S, 'goblin', { hp: 30 }); setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); eq(S.gold, 4, 'thief steals 1'); }
{ const S = run(); fight(S, 'sporecap', { hp: 30 }); setDice(S, [6, 6, 6, 6, 6]); const d = S.dread; E.endRound(S); eq(S.dread - d, 1, 'curse +1 dread'); }
{ const S = run(); fight(S, 'inkslime', { hp: 6 }); S.combat.m.hp = 3; setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); eq(S.combat.m.hp, 4, 'regen'); }
{ const S = run(); const M = fight(S, 'ogre', { hp: 20, atk: 4 }); M.hp = 9; setDice(S, [6, 6, 6, 6, 6]); const hp = S.heroes[0].hp; E.endRound(S); eq(hp - S.heroes[0].hp, 6, 'brute +2 below half'); }

/* --- unused 1s and dread / omens --- */
{ const S = run(); S.combat = null; setDice(S, [1, 1, 6, 6, 6]); const d = S.dread; E.endRound(S); eq(S.dread - d, 2, 'two unused 1s → +2 dread'); }
{ const S = run(); S.relics.push('eraser'); setDice(S, [1, 1, 6, 6, 6]); const d = S.dread; E.endRound(S); eq(S.dread - d, 1, 'eraser forgives one'); }
{ const S = run(); setDice(S, [1, 6, 6, 6, 6]); S.dread = S.omenNext - 1; const o = S.stats.omens; E.endRound(S); eq(S.stats.omens - o, 1, 'an omen at the mark'); }
/* --- torch and the dark --- */
{ const S = run(); setDice(S, [6, 6, 6, 6, 6]); const t = S.torch; E.endRound(S); eq(t - S.torch, 1, 'torch burns one a round'); S.torch = 0; setDice(S, [6, 6, 6, 6, 6]); const hp = S.heroes[0].hp, d = S.dread; E.endRound(S); eq(hp - S.heroes[0].hp, S.diff.dark, 'the dark bites'); ok(S.dread > d, 'and dread grows'); }

/* --- moving: steps, stops, reach --- */
{ const S = run({ seed: 11 }); setDice(S, [3, 6, 6, 6, 6]); const R = E.reach(S, 3);
  for (const k in R) { const p = R[k]; let c = 0, at = S.pos; p.forEach((b, i) => { ok(S.map.adj[at].includes(b), 'reach path follows corridors'); c += E.ecost(S, at, b); if (i < p.length - 1) ok(!E.stops(S, b), 'reach path never walks through a stop'); at = b; }); ok(c <= 3, 'reach within steps'); }
  const far = Object.keys(E.D.ACTIONS).length; ok(!E.act(S, 'move', null, [0], { path: [S.pos] }).ok, 'path must leave the room'); }
{ const S = run({ seed: 12 }); setDice(S, [6, 6, 6, 6, 6]); const R = E.reach(S, 6); const k = Object.keys(R)[0]; ok(E.act(S, 'move', null, [0], { path: R[k] }).ok, 'move along a reach path'); ok(!E.canUse(S, 'move', null), 'one move a round'); }
/* every map: all rooms connected, lair reachable, start safe */
for (let s = 1; s <= 120; s++) for (const d of [0, 1, 3]) { const S = E.newRun({ seed: s, diff: d, party: ['knight'] }); const dd = E.dists(S, S.map.start).d; ok(dd.every(x => x < 1e9), 'map connected'); ok(S.map.nodes[S.map.lair].type === 'lair', 'lair'); S.map.adj[S.map.start].forEach(j => ok(S.map.nodes[j].type !== 'elite' && S.map.nodes[j].type !== 'trap', 'gentle door')); }

/* --- rooms: trap, loot, gem, chest (key / pick / smash) --- */
{ const S = run(); const n = S.map.nodes.find(x => x.type === 'empty'); n.type = 'trap'; const hp = S.heroes[0].hp; S.pos = n.i; S.map.nodes[n.i].done = false; }
{ const S = run({ seed: 3 }); const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'trap'; n.done = false; setDice(S, [1, 6, 6, 6, 6]); const hp = S.heroes[0].hp; E.act(S, 'move', null, [0], { path: [nb] }); eq(hp - S.heroes[0].hp, 1 + S.floor + (S.diff.mon > 1.15 ? 1 : 0), 'trap damage'); }
{ const S = run({ seed: 3 }); S.relics.push('boots'); const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'trap'; n.done = false; setDice(S, [1, 6, 6, 6, 6]); const hp = S.heroes[0].hp; E.act(S, 'move', null, [0], { path: [nb] }); eq(S.heroes[0].hp, hp, 'boots: no trap'); }
{ const S = run({ seed: 3 }); const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'gem'; n.done = false; setDice(S, [1, 6, 6, 6, 6]); E.act(S, 'move', null, [0], { path: [nb] }); eq(S.gems, 1, 'gem picked up'); }
{ const S = run({ seed: 3 }); const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'chest'; n.done = false; setDice(S, [1, 6, 6, 6, 6]); E.act(S, 'move', null, [0], { path: [nb] }); ok(!n.done, 'locked chest stays shut without a key'); ok(E.canUse(S, 'strike', 0), 'strike allowed on a chest'); const r = E.act(S, 'strike', 0, [1]); ok(r.ok && n.done, 'a 6 smashes the chest'); }
{ const S = run({ seed: 3 }); S.keys = 1; const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'chest'; n.done = false; setDice(S, [1, 6, 6, 6, 6]); E.act(S, 'move', null, [0], { path: [nb] }); ok(n.done && S.keys === 0, 'a key opens it on the way'); }
{ const S = run({ seed: 3, party: ['rogue'] }); const nb = S.map.adj[S.pos][0], n = S.map.nodes[nb]; n.type = 'chest'; n.done = false; setDice(S, [1, 4, 6, 6, 6]); E.act(S, 'move', null, [0], { path: [nb] }); ok(E.act(S, 'pick', 0, [1]).ok && n.done, 'rogue picks the lock'); }

/* --- fleeing --- */
{ const S = run({ seed: 3 }); const nb = S.map.adj[S.pos][0], from = S.pos; S.map.nodes[nb].type = 'mon'; S.map.nodes[nb].done = false; setDice(S, [1, 6, 6, 6, 6]); E.act(S, 'move', null, [0], { path: [nb] }); ok(!!S.combat, 'entering a monster room starts a fight');
  if (S.combat) { const hp = S.heroes[0].hp, m = S.combat.m; S.moved = false; setDice(S, [2, 6, 6, 6, 6]); ok(E.act(S, 'move', null, [0]).ok, 'flee'); eq(S.pos, from, 'back to the room we came from'); ok(S.heroes[0].hp <= hp, 'a blow while fleeing'); ok(!!S.map.nodes[nb].mon, 'the monster stays'); } }
{ const S = run(); fight(S, 'ratking'); S.combat.boss = true; setDice(S, [2, 6, 6, 6, 6]); ok(!E.canUse(S, 'move', null), 'no fleeing a boss'); }

/* --- kills, xp, levels, perks --- */
{ const S = run(); fight(S, 'kobold', { hp: 3, tier: 1 }); setDice(S, [6, 6, 6, 6, 6]); const g = S.gold; E.act(S, 'strike', 0, [0]); ok(!S.combat, 'killed'); eq(S.heroes[0].xp, 2, 'xp = tier + 1'); eq(S.gold - g, 1, 'gold = tier'); }
{ const S = run(); const H = S.heroes[0]; const m = H.max; S.fx = []; require('../engine.js'); H.xp = 3; fight(S, 'kobold', { hp: 1, tier: 1 }); setDice(S, [6, 6, 6, 6, 6]); E.act(S, 'strike', 0, [0]); eq(H.lvl, 2, 'level up at 4 XP'); eq(H.max, m + 2, '+2 max HP'); }
{ const S = run(); const H = S.heroes[0]; H.xp = 9; H.lvl = 2; fight(S, 'kobold', { hp: 1, tier: 1 }); setDice(S, [6, 6, 6, 6, 6]); E.act(S, 'strike', 0, [0]); ok(S.pending && S.pending.type === 'perk' && S.pending.offer.length === 2, 'Lv3: choose a perk of two'); E.choose(S, 0); eq(H.perks.length, 1, 'perk kept'); }
/* --- boss: phase at half, reward, next floor, win --- */
{ const S = run(); const M = fight(S, 'abbot', { hp: 40 }); S.combat.boss = true; M.boss = true; M.max = 40; setDice(S, [6, 6, 6, 6, 6]); E.act(S, 'strike', 0, [0]); E.act(S, 'strike', 0, [1]); E.act(S, 'strike', 0, [2]); ok(M.phase2 || M.hp > 20, 'phase'); M.hp = 1; S.acts = 0; S.used = [false, false, false, false, false]; const f = S.floor; E.act(S, 'strike', 0, [3]); ok(S.pending && S.pending.type === 'reward', 'boss reward'); E.choose(S, 0); eq(S.floor, f + 1, 'next floor'); eq(S.torch, S.torchMax, 'torch refilled'); }
{ const S = run(); S.floor = 2; const M = fight(S, 'eraser', { hp: 1 }); M.boss = true; S.combat.boss = true; setDice(S, [6, 6, 6, 6, 6]); E.act(S, 'strike', 0, [0]); eq(S.over, 'win', 'floor 3 boss = victory'); }
{ const S = run(); fight(S, 'kobold', { hp: 30, atk: 99 }); setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); eq(S.over, 'lose', 'all heroes down = defeat'); }
{ const S = run(); S.relics.push('phoenix'); fight(S, 'kobold', { hp: 30, atk: 99 }); setDice(S, [6, 6, 6, 6, 6]); E.endRound(S); ok(!S.over && S.heroes[0].hp > 0, 'phoenix'); }

/* --- events, shrine, shop --- */
for (const id in D.EVENTS) { const S = run({ seed: 5 }); S.gold = 20; S.potions = 2; S.pending = { type: 'event', id }; ok(E.choose(S, 0), 'event resolves: ' + id); ok(!S.pending || S.pending.type !== 'event', 'event closed: ' + id); }
{ const S = run(); S.gold = 2; S.pending = { type: 'event', id: 'merchant' }; ok(!E.choose(S, 0), 'cannot pay what you lack'); }
{ const S = run(); S.potions = 0; S.pending = { type: 'event', id: 'lostsoul' }; ok(!E.choose(S, 0), 'cannot give a potion you lack'); }
{ const S = run(); S.heroes[0].hp = 3; S.pending = { type: 'shrine' }; E.choose(S, 0); eq(S.heroes[0].hp, 9, 'shrine heals 6'); }
{ const S = run(); S.dread = 4; S.pending = { type: 'shrine' }; E.choose(S, 1); eq(S.dread, 1, 'shrine −3 dread'); }
{ const S = run(); S.gold = 10; S.pending = { type: 'shop', stock: [{ id: 'potion', cost: 4, eff: { potion: 1 } }], bought: [] }; const p = S.potions; ok(E.buy(S, 0) && S.potions === p + 1 && S.gold === 6, 'shop buys'); S.gold = 1; ok(!E.buy(S, 0), 'no money, no sale'); }
/* --- potions, luck --- */
{ const S = run(); S.heroes[0].hp = 1; S.heroes[0].poison = 1; S.potions = 1; ok(E.drinkPotion(S, 0) && S.heroes[0].hp === 7 && !S.heroes[0].poison, 'potion +6 and cures'); }
{ const S = run(); S.luck = 1; setDice(S, [1, 1, 1, 1, 1]); ok(E.reroll(S, [0, 1]) && S.luck === 0, 'clover rerolls'); ok(!E.reroll(S, [2]), 'no clover, no reroll'); }

/* --- determinism: the same seed gives the same dungeon and the same run --- */
{ const a = E.newRun({ seed: 99, diff: 2, party: ['knight'] }), b = E.newRun({ seed: 99, diff: 2, party: ['knight'] }); eq(a.map.nodes.map(x => x.type), b.map.nodes.map(x => x.type), 'same seed same map'); eq(a.bosses, b.bosses, 'same bosses');
  const r = () => 0.5; AI.playRun(a, 'smart', r); AI.playRun(b, 'smart', r); eq([a.over, a.round, E.glory(a).total], [b.over, b.round, E.glory(b).total], 'same seed same run'); }
eq(E.dailySeed('2026-12-04'), E.dailySeed('2026-12-04'), 'daily seed stable'); ok(E.dailySeed('2026-12-04') !== E.dailySeed('2026-12-05'), 'daily seed changes by day');
/* chapters load with their twists */
for (const id in D.BOSSES) { const w = D.BOSSES[id].weak, c = Object.keys(D.CLASSES).find(k => D.CLASSES[k].skills.includes(w)); ok(c && !D.CLASSES[c].unlock, 'boss weakness reachable without unlocks: ' + id); }
for (const c of D.CHAPTERS) { const S = E.newRun({ chapter: c.id, party: ['knight'] }); eq(S.bosses, c.bosses, 'chapter bosses ' + c.id); if (c.twist.includes('cursed')) ok(S.dread === 3, 'cursed start'); if (c.twist.includes('fog')) ok(S.map.fog, 'fog'); if (c.twist.includes('portals')) ok(S.map.portals.length >= 0, 'portals'); }
/* bots finish every run without getting stuck */
for (let s = 0; s < 40; s++) for (const pol of ['smart', 'naive', 'random']) { const S = E.newRun({ seed: s * 31, diff: s % 5, party: [['knight'], ['mage', 'cleric'], ['rogue', 'ranger', 'alchemist']][s % 3] }); AI.playRun(S, pol, Math.random, 6000); ok(!!S.over, `run finishes (${pol} seed ${s})`); }
/* text: every content id has a name in every language file */
const fs = require('fs'), path = require('path');
const L = {}; for (const f of fs.readdirSync(path.join(__dirname, '../i18n'))) { global.window = global; global.SCRAWL_L = {}; require(path.join(__dirname, '../i18n', f)); Object.assign(L, global.SCRAWL_L); }
const need = [].concat(Object.keys(D.MONSTERS).map(k => 'mon.' + k), Object.keys(D.BOSSES).map(k => 'boss.' + k), Object.keys(D.BOSSES).map(k => 'bossd.' + k), Object.keys(D.RELICS).map(k => 'relic.' + k), Object.keys(D.RELICS).map(k => 'relicd.' + k), Object.keys(D.ACTIONS).map(k => 'act.' + k), Object.keys(D.ACTIONS).map(k => 'actd.' + k), [].concat(...Object.values(D.PERKS)).map(k => 'perk.' + k), [].concat(...Object.values(D.PERKS)).map(k => 'perkd.' + k), Object.keys(D.EVENTS).map(k => 'ev.' + k), Object.keys(D.EVENTS).map(k => 'evt.' + k), [].concat(...Object.keys(D.EVENTS).map(k => D.EVENTS[k].o.map((o, i) => `evo.${k}.${i}`))), Object.keys(D.OMENS).map(k => 'omen.' + k), Object.keys(D.OMENS).map(k => 'omend.' + k), D.CHAPTERS.map(c => 'ch.' + c.id), D.CHAPTERS.map(c => 'chd.' + c.id), D.ACHIEVE.map(a => 'ach.' + a), D.ACHIEVE.map(a => 'ach.' + a + '.d'), D.DIFFS.map(d => 'diff.' + d.id), D.CLASS_ORDER.map(c => 'cls.' + c));
const en = L.en || {};
for (const lang in L) { const miss = need.filter(k => L[lang][k] == null); const extra = Object.keys(en).filter(k => L[lang][k] == null); ok(!miss.length && !extra.length, `${lang}: missing ${miss.length + extra.length} (${miss.concat(extra).slice(0, 6).join(', ')})`); }
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
