/* SCRAWL — bots. Used by tools/sim.js (balance) and by the page's hint (the "smart" bot's suggestion).
   policies: smart (plans the round, reads the boss weaknesses, budgets the torch), naive (a first-time player: biggest die
   to the biggest effect, wanders to the nearest room, saves nothing), random (any legal move).
   decide(S, policy, rng) → one step: {type:'roll'|'reroll'|'act'|'potion'|'end'|'choose'|'buy'|'leave', ...}. */
(function (root) {
'use strict';
const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.ScrawlEngine;
const D = E.D;

/* ---------- small estimates ---------- */
const living = S => S.heroes.filter(h => !h.dead);
const hpRatio = S => { const L = living(S); return L.reduce((a, h) => a + h.hp, 0) / Math.max(1, L.reduce((a, h) => a + h.max, 0)); };
const hpSum = S => living(S).reduce((a, h) => a + h.hp, 0);
function powerEst(S) { // expected damage per round
  const L = living(S); let p = 0;
  if (S.solo) { const H = L[0]; p = 2.2 * (3.6 + S.weapon) + 1.2 * (H.lvl - 1) + skillBonus(H); }
  else L.forEach(H => p += 4.6 + S.weapon + 1 * (H.lvl - 1) + skillBonus(H));
  return p;
}
function skillBonus(H) { return { knight: 2.5, mage: 3, cleric: 1.2, rogue: 2.4, ranger: 2.4, alchemist: 2 }[H.cls] || 0; }
function tierAvg(S, t) { const ids = Object.keys(D.MONSTERS).filter(k => D.MONSTERS[k].t === Math.min(3, t)); const el = t > 3 ? 1.4 : 1; return { hp: ids.reduce((a, k) => a + D.MONSTERS[k].hp, 0) / ids.length * S.diff.mon * el, atk: ids.reduce((a, k) => a + D.MONSTERS[k].atk, 0) / ids.length * (t > 3 ? 1.3 : 1) + (t > 3 ? 1 : 0) }; }
function bossEst(S) { const B = D.BOSSES[S.bosses[S.floor]]; return { hp: B.hp * S.diff.boss + (S.bossBonus || 0), atk: B.atk + 1.2, weak: B.weak }; }
function bossRounds(S) { const b = bossEst(S), w = living(S).some(h => D.CLASSES[h.cls].skills.includes(b.weak)) ? 1.25 : 1; return b.hp / (powerEst(S) * w); }
function pathRounds(S, from) { const { d } = E.dists(S, from); return d[S.map.lair] / 3.6; }
function slack(S) { // rounds to spare before the torch dies
  return S.torch - pathRounds(S, S.pos) - bossRounds(S) - (S.combat && !S.combat.boss ? S.combat.m.hp / powerEst(S) : 0);
}
function readiness(S) { // can we take the boss now? expected hp lost vs hp+potions
  const b = bossEst(S), r = bossRounds(S), avgBlock = S.armor + (S.solo ? 1.2 : 1.6);
  const loss = Math.max(0.5, b.atk + (b.atk * .15) - avgBlock) * r;
  return (hpSum(S) + S.potions * 6) / Math.max(1, loss);
}
function effVal(S, e) {
  let v = 0; const r = hpRatio(S), hw = r < .35 ? 3 : r < .6 ? 1.8 : 1.1;
  if (e.test) { const L = living(S), bonus = L.some(h => h.perks.includes('trapper')) ? 2 : 0, p = Math.min(1, Math.max(0, (7 - (e.test - bonus)) / 6)); return p * e.pass.reduce((a, x) => a + effVal(S, x), 0) + (1 - p) * e.fail.reduce((a, x) => a + effVal(S, x), 0); }
  if (e.hp != null) v += e.hp < 0 ? e.hp * hw : Math.min(e.hp, 3);
  if (e.hpall != null) v += e.hpall * hw * living(S).length;
  if (e.heal != null) v += Math.min(e.heal, living(S).reduce((a, h) => a + h.max - h.hp, 0)) * (hw * .8);
  if (e.gold != null) v += e.half ? -S.gold / 2 * .5 : e.gold * .5;
  if (e.potion != null) v += e.potion * 4.5;
  if (e.luck != null) v += e.luck * 2.5;
  if (e.dread != null) v -= e.dread * 1.6;
  if (e.torch != null) v += e.torch * (slack(S) < 3 ? 6 : 2);
  if (e.xp != null) v += e.xp * 1.4;
  if (e.loot != null) v += e.loot * 3.5;
  if (e.relic != null) v += 8;
  if (e.gem != null) v += 3;
  if (e.maxhp != null) v += e.maxhp * (e.maxhp > 0 ? 1.5 * living(S).length : 2.5);
  if (e.poison != null) v -= 3 * hw;
  if (e.cure != null) v += living(S).some(h => h.poison) ? 3 : 0;
  if (e.weapon != null) v += 9; if (e.armor != null) v += S.armor < 3 ? 10 : 0; if (e.key != null) v += 3;
  if (e.reveal != null) v += .5;
  if (e.monster != null) { const t = S.floor + 1 + e.monster, m = tierAvg(S, t); v += (t + 1) * 1.4 - m.hp / powerEst(S) * Math.max(0, m.atk - S.armor - 1) * hw - 1.5; }
  return v;
}

/* ---------- room value (smart) ---------- */
function roomVal(S, i, sl) {
  const n = S.map.nodes[i], fog = S.map.fog && !n.seen;
  if (n.mon) return monVal(S, n.mon.tier, n.mon, sl);
  if (n.done) return n.type === 'shop' ? shopVal(S) : 0;
  if (fog) return 1.5;
  switch (n.type) {
    case 'mon': return monVal(S, S.floor + 1, null, sl);
    case 'elite': return monVal(S, S.floor + 2, null, sl);
    case 'event': { const mix = D.DECK_MIX[S.diff.deck]; return (mix.good * 4 + mix.mixed * 1 - mix.harsh * 3) / 18 + 1; }
    case 'loot': return 4; case 'gem': return 3; case 'chest': return S.keys || living(S).some(h => h.cls === 'rogue') ? 6 : 0.5;
    case 'trap': return -(1 + S.floor) * (hpRatio(S) < .4 ? 2.5 : 1.2);
    case 'shrine': { const miss = living(S).reduce((a, h) => a + h.max - h.hp, 0); return Math.max(Math.min(miss, 6 * living(S).length) * .8, S.dread % S.diff.omen >= S.diff.omen - 3 ? 4 : 2); }
    case 'shop': return shopVal(S);
    case 'lair': return lairVal(S, sl);
  }
  return .3;
}
function shopVal(S) { return S.gold >= 8 ? 6 : S.gold >= 4 ? 3 : 0; }
function monVal(S, t, M, sl) {
  const m = M ? { hp: M.hp, atk: M.atk } : tierAvg(S, t), p = powerEst(S), rounds = Math.max(1, m.hp / p);
  const hurt = Math.max(0, m.atk - S.armor - (S.solo ? 1.5 : 2.2)) * (rounds - .4);
  const r = hpRatio(S), hw = r < .3 ? 4 : r < .5 ? 2.2 : 1.1;
  return (t + 1) * 2.2 + t * .5 - hurt * hw - rounds * (sl < 2 ? 3 : sl < 5 ? 1.2 : .4);
}
function lairVal(S, sl) {
  const rd = readiness(S);
  if (sl < 1.5) return 60;
  return rd > 2.2 ? 30 : rd > 1.5 ? 12 + (6 - Math.min(6, sl)) * 3 : -5 + (4 - Math.min(4, sl)) * 6;
}
// where to stand: value of the best target reachable from here, discounted by distance
function posVal(S, from, sl, cache) {
  const { d } = E.dists(S, from); let best = -1e9;
  for (const n of S.map.nodes) { if (n.i === from) continue; const v = cache[n.i]; if (v <= 0) continue; const val = v * Math.pow(.86, d[n.i] / 3.5) - (d[n.i] / 3.5) * (sl < 3 ? 2 : .4); if (val > best) best = val; }
  return best === -1e9 ? 0 : best;
}
function bestMove(S, steps) {
  const R = E.reach(S, steps), sl = slack(S), cache = S.map.nodes.map(n => roomVal(S, n.i, sl));
  let best = null, bv = -1e9;
  const lairD = E.dists(S, S.map.lair).d;
  for (const k in R) {
    const i = +k, path = R[k]; let v = 0;
    path.forEach((j, idx) => { const n = S.map.nodes[j]; if (idx < path.length - 1 && !n.done) { if (n.type === 'loot') v += 4; else if (n.type === 'gem') v += 3; else if (n.type === 'trap') v += cache[j]; } });
    const here = cache[i];
    v += here > 0 ? here : here * 1.2;
    v += posVal(S, i, sl, cache) * .55;
    if (sl < 2) v -= lairD[i] * 2.2;
    if (v > bv) { bv = v; best = path; }
  }
  return { path: best, v: bv };
}

/* ---------- plan enumeration: sets of actions on disjoint dice ---------- */
function plans(S) {
  const out = [], acts = [];
  const hs = S.heroes.map((h, i) => i).filter(i => !S.heroes[i].dead);
  const kinds = [];
  for (const h of hs) for (const a of E.heroActs(S, h)) kinds.push([a, h]);
  kinds.push(['move', null]);
  const used = S.used.slice(), acted = S.acted.slice();
  let moved = S.moved, tracked = S.tracked, nacts = S.acts;
  const rec = (start) => {
    out.push(acts.slice());
    if (out.length > 600) return;
    for (let k = start; k < kinds.length; k++) {
      const [a, h] = kinds[k];
      // check limits against our local copies
      if (S.solo ? nacts >= 3 : (a !== 'move' && acted[h])) continue;
      if (a === 'move' && moved) continue; if (a === 'track' && tracked) continue;
      if (!E.canUse(Object.assign({}, S, { acts: 0, acted: S.heroes.map(() => false), moved: false, tracked: false }), a, h)) continue;
      const saveU = S.used; S.used = used; const opts = E.diceOptions(S, a, h); S.used = saveU;
      for (const idx of opts) {
        idx.forEach(i => used[i] = true); if (a === 'move') moved = true; else acted[h] = true; if (a === 'track') tracked = true; nacts++;
        acts.push({ a, h, idx });
        rec(a === 'move' ? k + 1 : k);   // the same kind again (solo: strike twice) is allowed, ordering fixed by k
        acts.pop(); idx.forEach(i => used[i] = false); if (a === 'move') moved = false; else acted[h] = false; if (a === 'track') tracked = false; nacts--;
      }
    }
  };
  rec(0);
  return out;
}

function evalCombat(S, plan) {
  const C = S.combat, M = C.m; let dmg = 0, block = S.block, full = S.fullBlock, heal = 0, potion = 0, mv = null, flee = false, pickG = 0, usedIdx = new Set(S.used.map((u, i) => u ? i : -1));
  for (const p of plan) {
    p.idx.forEach(i => usedIdx.add(i));
    const vals = p.idx.map(i => S.dice[i]), A = D.ACTIONS[p.a];
    if (A.kind === 'dmg') dmg += E.hitDamage(S, p.a, p.h, vals, M);
    else if (p.a === 'guard') block += E.rawPower(S, 'guard', p.h, vals);
    else if (p.a === 'bulwark') full = true;
    else if (p.a === 'mend') heal += E.rawPower(S, 'mend', p.h, vals) * (S.heroes[p.h].perks.includes('sanctuary') ? living(S).length : 1);
    else if (p.a === 'brew') potion++;
    else if (p.a === 'pick') pickG += 2;
    else if (p.a === 'move') mv = vals[0];
  }
  const ones = S.dice.filter((v, i) => v === 1 && !usedIdx.has(i)).length;
  const killed = dmg >= M.hp;
  const r = hpRatio(S), hw = r < .3 ? 4 : r < .55 ? 2.4 : 1.3;
  let v = 0;
  const miss = living(S).reduce((a, h) => a + h.max - h.hp, 0);
  if (killed) {
    v += 40 + (M.boss ? 200 : 0);
    if (mv != null && !M.boss) { const steps = E.moveSteps(S, 'move', null, mv); v += Math.max(0, bestMoveCached(S, steps)) * .6; }
  } else {
    if (mv != null) { flee = true; }
    v += dmg * (M.boss ? 2.2 : 1.6) * (1 + (dmg / M.hp) * .6);
    const atk = M.atk + S.monatk + (M.brute && M.hp - dmg < M.max / 2 ? 2 : 0) + (M.summons || 0);
    let inc = full ? 0 : Math.max(0, atk - block - S.armor);
    if (flee) { inc = (living(S).some(h => h.cls === 'rogue') ? 0 : Math.max(0, M.atk - S.armor)); v -= 25; }
    const T = E.front(S);
    v -= inc * hw * (T && inc >= T.hp ? 3 : 1);
    if (M.regen) v -= Math.min(M.regen, M.max - M.hp + dmg) * .8;
  }
  v += Math.min(heal, miss) * hw * .8 + potion * (S.potions < 2 ? 4 : 2) + pickG * .4;
  v -= ones * 1.6;
  return v;
}
let _bmKey = null, _bmVal = new Map();
function bestMoveCached(S, steps) { const k = S.pos + ':' + S.round + ':' + S.floor; if (_bmKey !== k) { _bmKey = k; _bmVal = new Map(); } if (!_bmVal.has(steps)) _bmVal.set(steps, bestMove(S, steps).v); return _bmVal.get(steps); }
function evalExplore(S, plan) {
  let v = 0, mv = null, heal = 0, usedIdx = new Set(S.used.map((u, i) => u ? i : -1)), trk = null;
  for (const p of plan) {
    p.idx.forEach(i => usedIdx.add(i)); const vals = p.idx.map(i => S.dice[i]);
    if (p.a === 'move') mv = vals[0];
    else if (p.a === 'track') trk = E.rawPower(S, 'track', p.h, vals);
    else if (p.a === 'mend') heal += E.rawPower(S, 'mend', p.h, vals) * (S.heroes[p.h].perks.includes('sanctuary') ? living(S).length : 1);
    else if (p.a === 'brew') v += S.potions < 2 ? 4.5 : 2.5;
    else if (p.a === 'pick') v += 7;
  }
  const r = hpRatio(S), hw = r < .3 ? 3 : r < .55 ? 1.8 : 1;
  const miss = living(S).reduce((a, h) => a + h.max - h.hp, 0);
  v += Math.min(heal, miss) * hw * .7;
  // movement: the best single move with the biggest step count among move/track; a second move adds a share
  const steps = [mv != null ? E.moveSteps(S, 'move', null, mv) : null, trk != null ? trk + (S.relics.includes('chalk') ? 1 : 0) : null].filter(x => x != null).sort((a, b) => b - a);
  if (steps.length) { v += bestMoveCached(S, steps[0]); if (steps[1]) v += Math.max(0, bestMoveCached(S, steps[1])) * .35; }
  const ones = S.dice.filter((x, i) => x === 1 && !usedIdx.has(i)).length;
  v -= ones * 1.6;
  return v;
}

/* ---------- policies ---------- */
function decide(S, pol, rng) {
  rng = rng || Math.random;
  if (S.over) return null;
  if (S.pending) return pending(S, pol, rng);
  if (S.phase === 'roll') return { type: 'roll' };
  if (pol === 'random') return randomStep(S, rng);
  if (pol === 'naive') return naiveStep(S, rng);
  return smartStep(S, rng);
}
function smartStep(S, rng) {
  // potion when low
  const T = E.front(S), low = living(S).find(h => h.hp <= Math.max(3, h.max * .3));
  if (low && S.potions > 0 && (S.combat || low.hp <= 3)) return { type: 'potion', h: S.heroes.indexOf(low) };
  const P = plans(S), ev = S.combat ? evalCombat : evalExplore;
  let best = null, bv = -1e9;
  for (const p of P) { const v = ev(S, p); if (v > bv) { bv = v; best = p; } }
  // reroll: if luck and the best plan is poor in a fight
  if (S.luck > 0 && S.acts === 0 && S.combat && (S.combat.boss || hpRatio(S) < .5)) {
    const M = S.combat.m, maxD = Math.max(0, ...P.map(p => p.reduce((a, x) => a + (D.ACTIONS[x.a].kind === 'dmg' ? E.hitDamage(S, x.a, x.h, x.idx.map(i => S.dice[i]), M) : 0), 0)));
    if (maxD < powerEst(S) * .75) { const idx = S.dice.map((v, i) => i).filter(i => S.dice[i] <= 2 && !S.used[i]); if (idx.length >= 2 && !living(S).some(h => h.cls === 'rogue')) return { type: 'reroll', idx }; }
  }
  if (!best || !best.length) return { type: 'end' };
  // order: in a fight, damage/defence before a move; out of a fight, move first (rooms reveal what's next)
  const order = best.slice().sort((x, y) => rankA(S, x) - rankA(S, y));
  const s = order[0];
  if (s.a === 'move' || s.a === 'track') {
    if (S.combat) return { type: 'act', a: s.a, h: s.h, idx: s.idx };
    const steps = E.moveSteps(S, s.a, s.h, S.dice[s.idx[0]]) + (s.a === 'track' ? 0 : 0);
    const st = s.a === 'track' ? E.rawPower(S, 'track', s.h, [S.dice[s.idx[0]]]) + (S.relics.includes('chalk') ? 1 : 0) + (S.relics.includes('compass') ? 1 : 0) : steps;
    const bm = bestMove(S, st);
    if (!bm.path) return { type: 'end' };
    return { type: 'act', a: s.a, h: s.h, idx: s.idx, path: bm.path };
  }
  return { type: 'act', a: s.a, h: s.h, idx: s.idx, target: s.a === 'mend' ? lowestIdx(S) : undefined };
}
const lowestIdx = S => { let b = 0, r = 9; S.heroes.forEach((h, i) => { if (!h.dead && h.hp / h.max < r) { r = h.hp / h.max; b = i; } }); return b; };
function rankA(S, x) { const k = D.ACTIONS[x.a].kind; if (S.combat) return k === 'dmg' ? 0 : k === 'block' ? 1 : k === 'move' ? 3 : 2; return k === 'move' ? 0 : 1; }

function naiveStep(S, rng) {
  // a first-time player who reads the lit buttons: the biggest number on offer, a guard when it hurts, a potion when low,
  // the nearest unexplored room, the lair when the torch runs low. No planning, no rerolls, no thought of the boss.
  const low = living(S).find(h => h.hp <= Math.max(3, h.max * .35));
  if (low && S.potions > 0) return { type: 'potion', h: S.heroes.indexOf(low) };
  const free = S.dice.map((v, i) => i).filter(i => !S.used[i]).sort((a, b) => S.dice[b] - S.dice[a]);
  if (!free.length) return { type: 'end' };
  const hs = S.heroes.map((h, i) => i).filter(i => !S.heroes[i].dead && (S.solo ? S.acts < 3 : !S.acted[i]));
  const best = (a, h) => { const o = E.diceOptions(S, a, h); if (!o.length) return null; let bi = null, bv = -1; o.forEach(idx => { const v = D.ACTIONS[a].kind === 'dmg' ? E.hitDamage(S, a, h, idx.map(i => S.dice[i])) : idx.reduce((x, i) => x + S.dice[i], 0); if (v > bv) { bv = v; bi = idx; } }); return { idx: bi, v: bv }; };
  if (S.combat) {
    const M = S.combat.m, inc = M.atk - S.armor - S.block;
    let top = null;
    for (const h of hs) for (const a of E.heroActs(S, h)) { if (D.ACTIONS[a].kind !== 'dmg' || !E.canUse(S, a, h)) continue; const b = best(a, h); if (b && (!top || b.v > top.v)) top = { a, h, idx: b.idx, v: b.v }; }
    const T = E.front(S), hurt = T && inc >= 3 && T.hp / T.max < .6 && !S.fullBlock && S.block === 0;
    if (hurt) for (const h of hs) { if (E.canUse(S, 'bulwark', h) && best('bulwark', h)) return { type: 'act', a: 'bulwark', h, idx: best('bulwark', h).idx }; if (E.canUse(S, 'guard', h)) { const g = free[free.length - 1]; if (top && top.idx.includes(g) && free.length < 2) break; return { type: 'act', a: 'guard', h, idx: [g] }; } }
    if (top) return { type: 'act', a: top.a, h: top.h, idx: top.idx };
    return { type: 'end' };
  }
  for (const h of hs) { const H = S.heroes[h]; if (H.cls === 'cleric' && H.hp < H.max - 3 && E.canUse(S, 'mend', h)) return { type: 'act', a: 'mend', h, idx: [free[0]], target: h }; }
  if (!S.moved) {
    const steps = E.moveSteps(S, 'move', null, S.dice[free[0]]), R = E.reach(S, steps);
    const lairP = R[S.map.lair];
    if (lairP && (S.torch < 6 || rng() < .25)) return { type: 'act', a: 'move', h: null, idx: [free[0]], path: lairP };
    let bestP = null, bd = 1e9;
    for (const k in R) { const n = S.map.nodes[+k]; if (n.done && !n.mon) continue; if (n.type === 'lair') continue; const d = R[k].length + rng() * 1.5; if (d < bd) { bd = d; bestP = R[k]; } }
    if (!bestP) { const { d } = E.dists(S, S.map.lair); let bk = null, bdd = 1e9; for (const k in R) if (d[+k] < bdd) { bdd = d[+k]; bk = k; } bestP = bk ? R[bk] : null; }
    if (bestP) return { type: 'act', a: 'move', h: null, idx: [free[0]], path: bestP };
  }
  for (const h of hs) { if (E.canUse(S, 'brew', h) && best('brew', h)) return { type: 'act', a: 'brew', h, idx: best('brew', h).idx }; }
  return { type: 'end' };
}
function randomStep(S, rng) {
  if (rng() < .25) return { type: 'end' };
  const P = plans(S).filter(p => p.length === 1); if (!P.length) return { type: 'end' };
  const s = P[Math.floor(rng() * P.length)][0];
  if (s.a === 'move' || s.a === 'track') {
    if (S.combat) return { type: 'act', a: s.a, h: s.h, idx: s.idx };
    const st = s.a === 'track' ? E.rawPower(S, 'track', s.h, [S.dice[s.idx[0]]]) : E.moveSteps(S, 'move', null, S.dice[s.idx[0]]);
    const R = Object.values(E.reach(S, st)); if (!R.length) return { type: 'end' };
    return { type: 'act', a: s.a, h: s.h, idx: s.idx, path: R[Math.floor(rng() * R.length)] };
  }
  return { type: 'act', a: s.a, h: s.h, idx: s.idx };
}
const PERK_PREF = { shieldwall: 6, heavycleave: 8, riposte: 5, stalwart: 7, pyro: 8, arcflow: 7, manashield: 5, sparks: 4, sanctuary: 7, zeal: 8, blessing: 5, purify: 4, shadowstep: 8, greed: 3, ambush: 6, evasion: 6, eagle: 7, pathfinder: 4, hunter: 6, trapper: 5, bigbomb: 7, potent: 6, quickbrew: 5, catalyst: 4 };
const RELIC_PREF = { whetstone: 7, breastplate: 9, grimoire: 6, holysymbol: 5, sparecandle: 6, clover: 6, medkit: 6, fang: 5, drum: 6, thorns: 5, phoenix: 9, wardstone: 7, starchart: 7, quill: 6, herbs: 6, hourglass: 5, eraser: 5, chalk: 5, compass: 6, bonedice: 6, silverbell: 4, inkwell: 5, tome: 4, goldtooth: 3, purse: 3, mask: 3, boots: 4, gempolish: 3, loadeddie: 4, crown: 5 };
function pending(S, pol, rng) {
  const P = S.pending;
  if (pol === 'random') {
    if (P.type === 'event') { const ok = D.EVENTS[P.id].o.map((o, k) => E.optionOk(S, o) ? k : -1).filter(k => k >= 0); return { type: 'choose', k: ok[Math.floor(rng() * ok.length)] }; }
    if (P.type === 'shop') return { type: 'leave' };
    if (P.type === 'shrine') return { type: 'choose', k: Math.floor(rng() * 3) };
    return { type: 'choose', k: Math.floor(rng() * (P.offer ? Math.max(1, P.offer.length) : 1)) };
  }
  if (P.type === 'event') {
    const E2 = D.EVENTS[P.id]; let bk = 0, bv = -1e9;
    E2.o.forEach((o, k) => { if (!E.optionOk(S, o)) return; const v = pol === 'naive' ? (k === 0 ? 1 : 0) : o.reduce((a, e) => a + effVal(S, e), 0); if (v > bv) { bv = v; bk = k; } });
    return { type: 'choose', k: bk };
  }
  if (P.type === 'shrine') {
    if (pol === 'naive') return { type: 'choose', k: 0 };
    const miss = living(S).reduce((a, h) => a + h.max - h.hp, 0), toOmen = S.omenNext - S.dread;
    return { type: 'choose', k: miss >= 5 ? 0 : toOmen <= 2 ? 1 : 2 };
  }
  if (P.type === 'perk') { if (pol === 'naive') return { type: 'choose', k: 0 }; return { type: 'choose', k: (PERK_PREF[P.offer[1]] || 0) > (PERK_PREF[P.offer[0]] || 0) ? 1 : 0 }; }
  if (P.type === 'reward') { if (pol === 'naive' || !P.offer.length) return { type: 'choose', k: 0 }; let bk = 0; P.offer.forEach((r, k) => { if ((RELIC_PREF[r] || 0) > (RELIC_PREF[P.offer[bk]] || 0)) bk = k; }); return { type: 'choose', k: bk }; }
  if (P.type === 'shop') {
    if (pol === 'naive') { const k = P.stock.findIndex(x => x.id === 'potion'); if (k >= 0 && S.gold >= P.stock[k].cost && S.potions < 1) return { type: 'buy', k }; return { type: 'leave' }; }
    const want = [];
    if (S.potions < 2) want.push('potion');
    if (slack(S) < 2) want.push('torch');
    want.push('armor', 'weapon', 'relic');
    if (S.potions < 3) want.push('potion');
    want.push('luck');
    for (const id of want) { const k = P.stock.findIndex(x => x.id === id); if (k >= 0 && S.gold >= P.stock[k].cost && !(id === 'relic' && P.bought.includes('relic')) && !(id === 'armor' && S.armor >= 3) && !(id === 'potion' && S.potions >= E.potionCap(S)) && !(id === 'luck' && S.luck >= 3)) return { type: 'buy', k }; }
    return { type: 'leave' };
  }
  return { type: 'choose', k: 0 };
}
function apply(S, d) {
  if (!d) return false;
  switch (d.type) {
    case 'roll': return E.roll(S);
    case 'reroll': return E.reroll(S, d.idx);
    case 'act': { const r = E.act(S, d.a, d.h, d.idx, { path: d.path, target: d.target }); return r.ok; }
    case 'potion': return E.drinkPotion(S, d.h);
    case 'end': return E.endRound(S);
    case 'choose': return E.choose(S, d.k);
    case 'buy': return E.buy(S, d.k);
    case 'leave': return E.leave(S);
  }
  return false;
}
// play a whole run with a policy; returns the final state
function playRun(S, pol, rng, maxSteps) {
  maxSteps = maxSteps || 4000; let n = 0;
  while (!S.over && n++ < maxSteps) {
    const d = decide(S, pol, rng);
    if (!apply(S, d)) { // a refused step: end the round or leave
      if (S.pending) { if (S.pending.type === 'shop') E.leave(S); else E.choose(S, 0) || E.choose(S, 1) || E.choose(S, 2) || (S.pending = null); }
      else if (S.phase === 'act') E.endRound(S); else E.roll(S);
    }
    S.fx.length = 0;
  }
  return S;
}

const API = { decide, apply, playRun, plans, slack, readiness, powerEst };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ScrawlAI = API;
})(typeof window !== 'undefined' ? window : globalThis);
