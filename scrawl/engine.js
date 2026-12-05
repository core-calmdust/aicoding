/* SCRAWL — rules engine (no DOM). window.ScrawlEngine / module.exports.
   A run: 3 floors, each a pencilled dungeon on graph paper ending in a boss lair. Every round you roll dice and spend them on actions
   (move, strike, guard, class skills that want patterns: pairs, runs, odds…). Unused 1s feed the Dread track; dread draws Omens.
   Rooms draw cards (monsters, events, treasure). The torch burns one box a round; past it the dark bites.
   The engine pushes visual/sound cues onto S.fx for the page; the page empties it. Everything random goes through S.rs (seeded). */
(function (root) {
'use strict';
const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.SCRAWL_DATA;
const { CLASSES, ACTIONS, PERKS, XP_LV, MONSTERS, BOSSES, ROOM_MIX, MAPS, EVENTS, DECK_MIX, OMENS, LOOT, RELICS, SHOP, DIFFS, CHAPTERS } = D;

/* ---------- seeded random ---------- */
function rnd(S) { let t = (S.rs = (S.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (S, n) => Math.floor(rnd(S) * n);
const d6 = S => 1 + ri(S, 6);
function shuffle(S, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/* ---------- difficulty ---------- */
function diffOf(d) {
  if (typeof d === 'number') return Object.assign({}, DIFFS[d]);
  if (typeof d === 'string') return Object.assign({}, DIFFS.find(x => x.id === d) || DIFFS[1]);
  return Object.assign({}, DIFFS[1], d || {});
}
function dailySeed(dateStr) { return hashStr('scrawl-daily-' + dateStr); }

/* ---------- run setup ---------- */
function newRun(o) {
  o = o || {};
  const party = (o.party && o.party.length ? o.party : ['knight']).slice(0, 3);
  const ch = o.chapter != null ? CHAPTERS.find(c => c.id === o.chapter) : null;
  const diff = diffOf(ch ? ch.diff : (o.diff != null ? o.diff : 1));
  const seed = (o.seed != null ? o.seed : ch ? ch.seed : Math.floor(Math.random() * 1e9)) >>> 0;
  const S = {
    v: 1, seed, rs: seed ^ 0x9e3779b9, mode: o.mode || (ch ? 'chapter' : 'quick'), chapter: ch ? ch.id : null, diff, twist: ch ? ch.twist.slice() : (o.twist || []),
    floor: 0, round: 0, phase: 'roll', torch: 0, torchMax: 0, dread: 0, omenNext: 0, gold: 0, potions: diff.potions, luck: diff.luck,
    weapon: 0, armor: 0, keys: 0, gems: 0, relics: [], relicPool: null, usedOnce: {}, monatk: 0, fewer: 0,
    heroes: party.map((c, i) => mkHero(c, party.length)),
    solo: party.length === 1, map: null, pos: 0, prev: -1, trail: [], combat: null, pending: null, queue: [],
    dice: [], used: [], acts: 0, moved: false, tracked: false, acted: [], block: 0, fullBlock: false, firstHit: false,
    decks: {}, bosses: [], over: null, fx: [], log: [], floors: o.floors || 3, script: o.script ? o.script.map(r => r.slice()) : null, fixed: o.fixedMap || null, bossOv: o.bossOverride || null, monOv: o.monOverride || null, tutorial: !!o.tutorial, evOv: o.events || null,
    stats: { kills: 0, killT: [0, 0, 0, 0, 0], bosses: 0, gems: 0, goldGot: 0, rooms: 0, dmgTaken: 0, dreadTotal: 0, omens: 0, rounds: 0, events: 0, floorsDone: 0 },
  };
  S.relicPool = Object.keys(RELICS).filter(k => !RELICS[k].lock || (o.unlocked && o.unlocked.includes(RELICS[k].lock)));
  // three bosses known from the start (one per floor) — planning the party around their weaknesses is half the game
  // a boss's weakness is always a skill the player can bring: bosses weak to a class not unlocked yet are left out
  const unl = o.bossUnl || o.unlocked || [], canBring = id => { const w = BOSSES[id].weak, c = Object.keys(CLASSES).find(k => CLASSES[k].skills.includes(w)); return !CLASSES[c].unlock || unl.includes(CLASSES[c].unlock); };
  const pickBoss = f => { const all = Object.keys(BOSSES).filter(k => BOSSES[k].f === f), ok = all.filter(canBring); const ids = ok.length ? ok : all; return ids[ri(S, ids.length)]; };
  S.bosses = ch ? ch.bosses.map((b, i) => canBring(b) ? b : pickBoss(i + 1)) : [1, 2, 3].map(pickBoss);
  if (o.bosses) S.bosses = o.bosses.slice();
  if (S.twist.includes('cursed')) S.dread = 3;
  S.omenNext = omenStep(S) * (1 + Math.floor(S.dread / omenStep(S)));
  if (o.relics) o.relics.forEach(r => gainRelic(S, r, true));
  startFloor(S, 0);
  return S;
}
function mkHero(cls, n) {
  const c = CLASSES[cls]; const max = c.hp + (n === 1 || n === true ? 5 : n === 2 ? 4 : 0);
  return { cls, hp: max, max, lvl: 1, xp: 0, perks: [], poison: 0, dead: false };
}
const omenStep = S => S.diff.omen + (has(S, 'hourglass') ? 1 : 0);
const has = (S, r) => S.relics.includes(r);
const perk = (h, p) => h.perks.includes(p);
const living = S => S.heroes.filter(h => !h.dead);
const front = S => S.heroes.find(h => !h.dead);

function startFloor(S, f) {
  S.floor = f; S.combat = null; S.prev = -1; S.trail = [];
  const sz = S.diff.map, mp = MAPS[sz];
  S.map = S.fixed ? fixedMap(S, S.fixed) : genMap(S, mp, sz);
  S.pos = S.map.start; S.map.nodes[S.pos].done = true; S.map.nodes[S.pos].seen = true; reveal(S);
  // decks: events (mix by difficulty), loot, omens, monsters by tier
  const mix = DECK_MIX[S.diff.deck] || DECK_MIX.normal, ev = [];
  // events not met yet in this run come first, so a run rarely repeats a card
  S.seenEv = S.seenEv || [];
  for (const k of ['good', 'mixed', 'harsh']) { const sh = shuffle(S, Object.keys(EVENTS).filter(id => EVENTS[id].k === k)), ids = sh.filter(id => !S.seenEv.includes(id)).concat(sh.filter(id => S.seenEv.includes(id))); for (let i = 0; i < mix[k]; i++) ev.push(ids[i % ids.length]); }
  S.decks.event = S.evOv ? S.evOv.slice() : shuffle(S, ev);
  S.decks.loot = shuffle(S, LOOT.map((x, i) => i));
  if (!S.decks.omen || !S.decks.omen.length) S.decks.omen = shuffle(S, Object.keys(OMENS));
  S.decks.mon = [1, 2, 3, 4].map(t => shuffle(S, Object.keys(MONSTERS).filter(k => MONSTERS[k].t === Math.min(3, t))));
  S.torchMax = S.diff.torch + (MAPS[sz].w - 5) * 0 + (has(S, 'sparecandle') ? 2 : 0) - (S.twist.includes('haste') ? 2 : 0);
  S.torch = S.torchMax;
  if (has(S, 'clover')) S.luck++;
  S.usedOnce.loadeddie = false;
  S.hintsLeft = 3;   // the page's hint (a strong bot's suggestion) can be asked three times per floor
  S.phase = 'roll'; S.dice = []; S.used = [];
  fx(S, { t: 'floor', f });
}

/* ---------- map generation: a grid of rooms, a spanning tree of corridors plus a few loops ---------- */
function genMap(S, mp, sz) {
  const W = mp.w, H = mp.h, N = W * H, nodes = [], adj = Array.from({ length: N }, () => []);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) nodes.push({ i: y * W + x, x, y, type: 'empty', done: false, seen: false, mon: null, jx: rnd(S), jy: rnd(S), sz: rnd(S) });
  const edges = new Set(), key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
  const nb = i => { const x = i % W, y = (i / W) | 0, r = []; if (x > 0) r.push(i - 1); if (x < W - 1) r.push(i + 1); if (y > 0) r.push(i - W); if (y < H - 1) r.push(i + W); return r; };
  // the entrance: any cell on the edge (so no two dungeons start the same way); the lair is the farthest room from it
  const edge = []; for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge.push(i); }
  const start = edge[ri(S, edge.length)];
  // randomized Prim
  const inT = new Set([start]), front = nb(start).map(b => [start, b]);
  while (inT.size < N) {
    const k = ri(S, front.length), [a, b] = front.splice(k, 1)[0];
    if (inT.has(b)) continue;
    inT.add(b); edges.add(key(a, b)); nb(b).forEach(c => { if (!inT.has(c)) front.push([b, c]); });
  }
  // loops
  const all = []; for (let i = 0; i < N; i++) nb(i).forEach(j => { if (j > i && !edges.has(key(i, j))) all.push(key(i, j)); });
  shuffle(S, all).slice(0, Math.round(N * mp.loops)).forEach(k => edges.add(k));
  const flood = S.twist.includes('flood'), cost = {};
  for (const k of edges) { cost[k] = flood && rnd(S) < .28 ? 2 : 1; const [a, b] = k.split('-').map(Number); adj[a].push(b); adj[b].push(a); }
  // the lair: the farthest room from the start (by corridor steps); ties broken by straight-line distance
  const dist = bfs(adj, start, N), sx = start % W, sy = (start / W) | 0;
  let lair = 0, best = -1; for (let i = 0; i < N; i++) { const v = dist[i] * 10 + Math.hypot(i % W - sx, ((i / W) | 0) - sy); if (i !== start && v > best) { best = v; lair = i; } }
  nodes[start].type = 'start'; nodes[lair].type = 'lair';
  // contents
  const free = shuffle(S, nodes.map(n => n.i).filter(i => i !== start && i !== lair));
  const mix = Object.assign({}, ROOM_MIX[sz]);
  if (S.twist.includes('rich')) { mix.loot += .05; mix.chest += .03; mix.empty -= .08; }
  let p = 0;
  for (let s = 0; s < mp.shops; s++) nodes[free[p++]].type = 'shop';
  for (let s = 0; s < mp.shrines; s++) nodes[free[p++]].type = 'shrine';
  const rest = free.slice(p), M = rest.length, kinds = Object.keys(mix);
  let counts = kinds.map(k => Math.round(mix[k] * M)), tot = counts.reduce((a, b) => a + b, 0);
  while (tot > M) { const j = counts.indexOf(Math.max(...counts)); counts[j]--; tot--; }
  while (tot < M) { counts[kinds.indexOf('empty')]++; tot++; }
  if (S.twist.includes('elite') && S.floor === 0) { const e = Math.min(counts[0], 2); counts[0] -= e; counts[1] += e; }
  let q = 0; kinds.forEach((k, j) => { for (let c = 0; c < counts[j]; c++) nodes[rest[q++]].type = k; });
  // keep the two rooms next to the start gentle (no elite/trap right at the door)
  adj[start].forEach(j => { if (nodes[j].type === 'elite' || nodes[j].type === 'trap') nodes[j].type = 'mon'; });
  // the lair is guarded: rooms next to it are monsters or events more often
  const portals = [];
  if (S.twist.includes('portals')) {
    const cands = shuffle(S, nodes.filter(n => n.type === 'empty' || n.type === 'gem').map(n => n.i)).filter(i => Math.abs(dist[i] - dist[lair]) > 1);
    if (cands.length >= 2) { const [a, b] = cands; const k = key(a, b); if (!edges.has(k)) { edges.add(k); cost[k] = 1; adj[a].push(b); adj[b].push(a); portals.push(k); } }
  }
  return { W, H, nodes, adj, cost, start, lair, portals, fog: S.twist.includes('fog') && !has(S, 'compass') };
}
function fixedMap(S, F) {
  const W = F.w, H = F.h, nodes = [], adj = Array.from({ length: W * H }, () => []), cost = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; nodes.push({ i, x, y, type: F.types[i], done: false, seen: false, mon: null, jx: rnd(S), jy: rnd(S), sz: rnd(S) }); }
  F.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); cost[ekey(a, b)] = 1; });
  return { W, H, nodes, adj, cost, start: F.types.indexOf('start'), lair: F.types.indexOf('lair'), portals: [], fog: false };
}
function bfs(adj, s, N) { const d = new Array(N).fill(1e9); d[s] = 0; const q = [s]; while (q.length) { const a = q.shift(); for (const b of adj[a]) if (d[b] > d[a] + 1) { d[b] = d[a] + 1; q.push(b); } } return d; }
const ekey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
const ecost = (S, a, b) => S.map.cost[ekey(a, b)] || 1;
function reveal(S) { const m = S.map; m.nodes[S.pos].seen = true; m.adj[S.pos].forEach(j => m.nodes[j].seen = true); }
// least step-cost distances from a room (Dijkstra on 1/2 costs)
function dists(S, from) {
  const m = S.map, N = m.nodes.length, d = new Array(N).fill(1e9), prev = new Array(N).fill(-1); d[from] = 0;
  const q = [[0, from]];
  while (q.length) { q.sort((a, b) => a[0] - b[0]); const [c, a] = q.shift(); if (c > d[a]) continue; for (const b of m.adj[a]) { const nc = c + ecost(S, a, b); if (nc < d[b]) { d[b] = nc; prev[b] = a; q.push([nc, b]); } } }
  return { d, prev };
}
const stops = (S, i) => { const n = S.map.nodes[i]; return !n.done && (n.type === 'mon' || n.type === 'elite' || n.type === 'event' || n.type === 'shrine' || n.type === 'lair') || !!n.mon; };

/* ---------- dice ---------- */
function diceCount(S) {
  let n = S.solo ? 5 : Math.min(6, 4 + living(S).length);
  if (has(S, 'bonedice')) n++;
  if (S.combat && S.combat.boss && has(S, 'starchart')) n++;
  n -= S.fewer; return Math.max(3, n);
}
function roll(S) {
  if (S.phase !== 'roll' || S.over || S.pending) return false;
  const n = diceCount(S); S.fewer = 0;
  const sc = S.script && S.script.length ? S.script.shift() : null;
  S.dice = sc ? sc.slice() : Array.from({ length: n }, () => d6(S)); S.used = S.dice.map(() => false);
  S.acts = 0; S.moved = false; S.tracked = false; S.acted = S.heroes.map(() => false); S.block = 0; S.fullBlock = false; S.blockers = [];
  S.phase = 'act'; S.round++; S.stats.rounds++;
  fx(S, { t: 'roll', dice: S.dice.slice() });
  return true;
}
function reroll(S, idx) {
  if (S.phase !== 'act' || S.luck < 1 || S.pending) return false;
  idx = idx.filter(i => !S.used[i]); if (!idx.length) return false;
  S.luck--; idx.forEach(i => S.dice[i] = d6(S));
  fx(S, { t: 'reroll', idx: idx.slice(), dice: S.dice.slice() });
  return true;
}
function setDie(S, i, v) { // loaded die relic: once a floor
  if (!has(S, 'loadeddie') || S.usedOnce.loadeddie || S.used[i] || S.phase !== 'act') return false;
  S.dice[i] = v; S.usedOnce.loadeddie = true; fx(S, { t: 'reroll', idx: [i], dice: S.dice.slice() }); return true;
}

/* ---------- actions: which dice satisfy which pattern ---------- */
function need(S, a, h) {
  const n = Object.assign({}, ACTIONS[a].need), H = S.heroes[h];
  if (!H) return n;
  if (a === 'firebolt' && perk(H, 'pyro')) n.min = 4;
  if (a === 'smite' && perk(H, 'zeal')) delete n.even;
  if (a === 'backstab' && perk(H, 'shadowstep')) n.max = 3;
  if (a === 'brew' && perk(H, 'quickbrew')) delete n.min;
  if (a === 'cleave' && perk(H, 'heavycleave')) { delete n.pair; n.near = 1; }
  if (a === 'volley' && perk(H, 'eagle')) { delete n.odd; n.parity = 1; }
  return n;
}
function needFor(S, a, h) { const n = need(S, a, h); if (a === 'strike' && !S.combat && S.map && chestHere(S)) n.min = 6; return n; }
function fits(n, vals) {
  if (vals.length !== n.n) return false;
  if (n.min && vals.some(v => v < n.min)) return false;
  if (n.max && vals.some(v => v > n.max)) return false;
  if (n.even && vals.some(v => v % 2)) return false;
  if (n.odd && vals.some(v => !(v % 2))) return false;
  if (n.pair && vals[0] !== vals[1]) return false;
  if (n.near && Math.abs(vals[0] - vals[1]) > 1) return false;
  if (n.parity && vals[0] % 2 !== vals[1] % 2) return false;
  if (n.sum && vals[0] + vals[1] < n.sum) return false;
  if (n.run) { const s = vals.slice().sort((a, b) => a - b); if (s[1] !== s[0] + 1 || s[2] !== s[1] + 1) return false; }
  return true;
}
// actions a hero may take now (not checking dice)
function heroActs(S, h) {
  const H = S.heroes[h]; if (!H || H.dead) return [];
  const list = ['strike', 'guard'].concat(CLASSES[H.cls].skills);
  return list;
}
function canUse(S, a, h) {
  if (S.phase !== 'act' || S.pending || S.over) return false;
  const A = ACTIONS[a], H = h != null ? S.heroes[h] : null;
  if (a === 'move') { if (S.moved) return false; if (S.combat && S.combat.boss) return false; }
  else { if (!H || H.dead) return false; if (A.cls && A.cls !== H.cls) return false; }
  if (S.solo) { if (S.acts >= 3) return false; }
  else if (a !== 'move' && S.acted[h]) return false;
  if (a === 'track' && S.tracked) return false;
  if (A.kind === 'dmg' && !S.combat && !(a === 'strike' && chestHere(S))) return false;
  if (a === 'guard' && !S.combat) return false;
  if (a === 'bulwark' && !S.combat) return false;
  if (a === 'pick') { const n = S.map.nodes[S.pos]; if (!S.combat && !(n.type === 'chest' && !n.done)) return false; }
  if (a === 'track' && S.combat) return false;
  if (a === 'brew' && S.potions >= potionCap(S)) return false;
  return true;
}
const chestHere = S => { const n = S.map.nodes[S.pos]; return n.type === 'chest' && !n.done && !n.mon; };
const potionCap = S => 3 + (S.heroes.some(h => h.cls === 'alchemist' && !h.dead) ? 2 : 0);
// every way to pay for action a with the free dice (as index lists, distinct value sets only)
function diceOptions(S, a, h) {
  const n = needFor(S, a, h), free = S.dice.map((v, i) => i).filter(i => !S.used[i]), out = [], seen = new Set();
  const pick = (start, cur) => {
    if (cur.length === n.n) { const vals = cur.map(i => S.dice[i]); if (fits(n, vals)) { const k = vals.slice().sort().join(); if (!seen.has(k)) { seen.add(k); out.push(cur.slice()); } } return; }
    for (let j = start; j < free.length; j++) { cur.push(free[j]); pick(j + 1, cur); cur.pop(); }
  };
  pick(0, []); return out;
}

/* ---------- damage and effects ---------- */
function rawPower(S, a, h, vals) {
  const H = S.heroes[h], L = H ? H.lvl - 1 : 0, sum = vals.reduce((x, y) => x + y, 0);
  switch (a) {
    case 'strike': { let d = vals[0] + S.weapon + (has(S, 'whetstone') ? 1 : 0); if (H && H.cls === 'mage' && perk(H, 'sparks')) d += 1; if (has(S, 'quill') && vals[0] === 6) d *= 2; return d; }
    case 'cleave': return sum + 2 + L + S.weapon;
    case 'firebolt': return vals[0] + 4 + L + (has(S, 'grimoire') ? 2 : 0);
    case 'chain': return 11 + 2 * L + (perk(H, 'arcflow') ? 5 : 0) + (has(S, 'grimoire') ? 2 : 0);
    case 'smite': return vals[0] + L + (has(S, 'holysymbol') ? 2 : 0);
    case 'backstab': return 5 + 2 * L;
    case 'volley': return sum + 2 + L + (perk(H, 'hunter') ? 2 : 0);
    case 'bomb': return sum + 3 + L + (perk(H, 'bigbomb') ? 5 : 0) + (has(S, 'grimoire') ? 2 : 0);
    case 'guard': return vals[0] + (H && perk(H, 'shieldwall') ? 2 : 0) + (H && perk(H, 'manashield') ? vals[0] : 0);
    case 'mend': return vals[0] + L;
    case 'move': return vals[0];
    case 'track': return vals[0] + 1 + (perk(H, 'pathfinder') ? 2 : 0);
  }
  return 0;
}
// damage a hit would deal to monster M (preview and real)
function hitDamage(S, a, h, vals, M) {
  M = M || (S.combat && S.combat.m); if (!M) return 0;
  const A = ACTIONS[a], H = S.heroes[h];
  let d = rawPower(S, a, h, vals);
  if (A.dtype === 'holy' && M.undead) d *= 2;
  if (M.weak === a) d *= 2;
  if (!S.combat.hit) { if (has(S, 'drum')) d += 3; }
  if (H && H.cls === 'rogue' && perk(H, 'ambush') && !S.combat.rogueHit) d += 4;
  if (A.dtype === 'phys' && M.ethereal && !has(S, 'silverbell')) d = Math.floor(d / 2);
  if (!A.pierce && M.armor) d -= M.armor;
  if (M.swarm) d = Math.min(d, M.swarm * (M.weak === a ? 2 : 1));
  return Math.max(0, d);
}
function act(S, a, h, idx, extra) {
  extra = extra || {};
  if (!canUse(S, a, h)) return { ok: false, why: 'cannot' };
  idx = (idx || []).slice();
  if (idx.some(i => S.used[i] || i == null || i >= S.dice.length)) return { ok: false, why: 'dice' };
  const vals = idx.map(i => S.dice[i]);
  if (!fits(needFor(S, a, h), vals)) return { ok: false, why: 'pattern' };
  // move: validate the path before spending anything
  let path = null;
  if (a === 'move' || a === 'track') {
    const steps = rawPower(S, a, h, vals) + (has(S, 'chalk') ? 1 : 0) + (has(S, 'compass') ? 1 : 0);
    if (S.combat) { // flee to where we came from
      if (S.combat.boss || S.prev < 0) return { ok: false, why: 'flee' };
      path = [S.prev];
    } else {
      path = (extra.path || []).slice();
      const ok = checkPath(S, path, steps); if (!ok) return { ok: false, why: 'path' };
    }
  }
  idx.forEach(i => S.used[i] = true);
  if (a === 'move') S.moved = true; else S.acted[h] = true;
  if (a === 'track') S.tracked = true;
  S.acts++;
  fx(S, { t: 'act', a, h, idx, vals });
  const H = S.heroes[h], A = ACTIONS[a];
  if (a === 'strike' && !S.combat) { const n = S.map.nodes[S.pos]; n.done = true; n.opened = true; fx(S, { t: 'chest', i: S.pos, smash: 1 }); drawLoot(S); }
  else if (A.kind === 'dmg') {
    const M = S.combat.m, d = hitDamage(S, a, h, vals, M);
    S.combat.hit = true; if (H.cls === 'rogue') S.combat.rogueHit = true;
    M.hp = Math.max(0, M.hp - d);
    fx(S, { t: 'hit', a, h, dmg: d, weak: M.weak === a, left: M.hp });
    afterHit(S);
  } else if (a === 'guard') { const b = rawPower(S, a, h, vals); S.block += b; S.blockers.push(h); fx(S, { t: 'block', h, b }); }
  else if (a === 'bulwark') { S.fullBlock = true; fx(S, { t: 'block', h, b: 99 }); }
  else if (a === 'mend') {
    const amt = rawPower(S, a, h, vals);
    const targets = perk(H, 'sanctuary') ? living(S) : [S.heroes[extra.target != null ? extra.target : lowest(S)]];
    targets.forEach(T => { if (T && !T.dead) heal(S, T, amt, true); });
    if (perk(H, 'purify') && S.dread > 0) { S.dread--; fx(S, { t: 'dread', d: -1 }); }
  }
  else if (a === 'pick') {
    const n = S.map.nodes[S.pos];
    if (S.combat) { gain(S, { gold: 2 }); }
    else { n.done = true; n.opened = true; drawLoot(S); drawLoot(S); if (perk(H, 'greed')) drawLoot(S); fx(S, { t: 'chest', i: S.pos }); }
  }
  else if (a === 'brew') { S.potions = Math.min(potionCap(S), S.potions + 1); fx(S, { t: 'potion', d: 1 }); }
  else if (a === 'move' || a === 'track') {
    if (S.combat) flee(S); else walk(S, path);
  }
  checkOver(S);
  return { ok: true };
}
const lowest = S => { let b = -1, r = 2; S.heroes.forEach((H, i) => { if (!H.dead && H.hp / H.max < r) { r = H.hp / H.max; b = i; } }); return b < 0 ? 0 : b; };
function heal(S, H, n, cure) { const was = H.hp; H.hp = Math.min(H.max, H.hp + n); if (cure) H.poison = 0; fx(S, { t: 'heal', h: S.heroes.indexOf(H), n: H.hp - was }); }
function hurt(S, H, n, why) {
  if (!H || H.dead || n <= 0) return 0;
  H.hp -= n; S.stats.dmgTaken += n; fx(S, { t: 'hurt', h: S.heroes.indexOf(H), n, why: why || '' });
  if (H.hp <= 0) {
    if (has(S, 'phoenix') && !S.usedOnce.phoenix) { S.usedOnce.phoenix = true; H.hp = Math.ceil(H.max / 2); fx(S, { t: 'phoenix', h: S.heroes.indexOf(H) }); }
    else { H.hp = 0; H.dead = true; H.poison = 0; fx(S, { t: 'fall', h: S.heroes.indexOf(H) }); }
  }
  return n;
}
function drinkPotion(S, h) {
  if (S.potions < 1 || S.over || S.pending) return false;
  const H = S.heroes[h != null ? h : lowest(S)]; if (!H || H.dead) return false;
  S.potions--; heal(S, H, 6 + (has(S, 'medkit') ? 2 : 0) + (S.heroes.some(x => !x.dead && perk(x, 'potent')) ? 3 : 0), true);
  if (S.heroes.some(x => !x.dead && perk(x, 'catalyst')) && S.combat) { S.block += 2; fx(S, { t: 'block', h: S.heroes.indexOf(H), b: 2 }); }
  fx(S, { t: 'potion', d: -1 });
  return true;
}

/* ---------- walking the corridors ---------- */
function checkPath(S, path, steps) {
  if (!path.length) return false;
  let at = S.pos, c = 0;
  for (let k = 0; k < path.length; k++) {
    const b = path[k]; if (!S.map.adj[at].includes(b)) return false;
    c += ecost(S, at, b); if (c > steps) return false;
    if (stops(S, b) && k < path.length - 1) return false;   // cannot walk through an unresolved stop
    at = b;
  }
  return true;
}
function walk(S, path) {
  let at = S.pos;
  for (const b of path) {
    S.trail.push([at, b]); S.prev = at; at = b; S.pos = b; reveal(S);
    fx(S, { t: 'walk', a: S.prev, b });
    enter(S, b, b === path[path.length - 1]);
    if (S.combat || S.pending || S.over) break;
  }
}
function enter(S, i, last) {
  const n = S.map.nodes[i];
  if (n.type === 'shop') { if (last) S.pending = { type: 'shop', stock: shopStock(S), bought: [] }; if (!n.visited) { n.visited = true; S.stats.rooms++; } return; }
  if (n.mon) { startCombat(S, n.mon, false); return; }
  if (n.done) return;
  const first = !n.visited; n.visited = true; if (first) S.stats.rooms++;
  switch (n.type) {
    case 'mon': case 'elite': {
      const t = Math.min(4, S.floor + 1 + (n.type === 'elite' ? 1 : 0));
      const M = mkMonster(S, S.monOv && S.monOv[i] ? S.monOv[i] : drawMon(S, t), t); n.mon = M; startCombat(S, M, false); break;
    }
    case 'lair': { const M = mkBoss(S, S.bosses[S.floor]); n.mon = M; startCombat(S, M, true); break; }
    case 'event': { n.done = true; drawEvent(S); break; }
    case 'loot': n.done = true; drawLoot(S); break;
    case 'gem': n.done = true; gain(S, { gem: 1 }); break;
    case 'trap': {
      n.done = true;
      const safe = has(S, 'boots') || S.heroes.some(h => !h.dead && perk(h, 'trapper'));
      const dmg = safe ? 0 : 1 + S.floor + (S.diff.mon > 1.15 ? 1 : 0);
      fx(S, { t: 'trap', i, dmg });
      if (dmg) hurt(S, front(S), dmg, 'trap');
      break;
    }
    case 'chest': if (S.keys > 0) { S.keys--; n.done = true; n.opened = true; drawLoot(S); drawLoot(S); fx(S, { t: 'chest', i, key: 1 }); } break;
    case 'shrine': n.done = true; S.pending = { type: 'shrine' }; break;
    default: n.done = true;
  }
}
function shopStock(S) { const disc = has(S, 'purse') ? 1 : 0; return SHOP.filter(x => x.id !== 'relic' || S.relicPool.some(r => !S.relics.includes(r))).map(x => ({ id: x.id, cost: Math.max(1, x.cost - disc), eff: x.eff })); }
function buy(S, k) {
  const P = S.pending; if (!P || P.type !== 'shop') return false;
  const it = P.stock[k]; if (!it || S.gold < it.cost) return false;
  if (it.id === 'potion' && S.potions >= potionCap(S)) return false;
  if (it.id === 'relic' && P.bought.includes('relic')) return false;
  S.gold -= it.cost; P.bought.push(it.id); gain(S, it.eff); fx(S, { t: 'buy', id: it.id }); return true;
}
function leave(S) { // close a shop / informational pending
  if (!S.pending) return false;
  if (S.pending.type === 'shop') { S.map.nodes[S.pos].shopVisited = true; }
  S.pending = null; nextPending(S); return true;
}
function nextPending(S) { if (!S.pending && S.queue.length) S.pending = S.queue.shift(); checkOver(S); }
function pend(S, p) { if (S.pending) S.queue.push(p); else S.pending = p; }

/* ---------- monsters and combat ---------- */
function drawMon(S, t) { const dk = S.decks.mon[t - 1]; if (!dk.length) S.decks.mon[t - 1] = shuffle(S, Object.keys(MONSTERS).filter(k => MONSTERS[k].t === Math.min(3, t))); return S.decks.mon[t - 1].shift(); }
function mkMonster(S, id, t) {
  const B = MONSTERS[id], el = t > 3 ? 1.4 : 1, m = S.diff.mon;
  const M = Object.assign({}, B, { id, tier: t, boss: false });
  M.max = M.hp = Math.round(B.hp * m * el * (S.heroes.length > 2 ? 1.3 : 1));
  M.atk = Math.round(B.atk * (1 + (m - 1) * .8) * (t > 3 ? 1.3 : 1)) + (t > 3 ? 1 : 0);
  return M;
}
function mkBoss(S, id) {
  const B = BOSSES[id], m = S.diff.boss;
  const M = Object.assign({}, B, { id, tier: B.f, boss: true, phase2: false });
  M.max = M.hp = Math.round(B.hp * m * (S.heroes.length > 2 ? 1.3 : 1)) + (S.bossBonus || 0);
  M.atk = Math.round(B.atk * (1 + (m - 1) * .6));
  S.bossBonus = 0;
  if (S.bossOv) Object.assign(M, S.bossOv, { max: S.bossOv.hp || M.max });
  return M;
}
function startCombat(S, M, boss) {
  S.combat = { m: M, boss, rounds: 0, hit: false, rogueHit: false, firstBlocked: false };
  fx(S, { t: 'fight', id: M.id, boss });
  if (S.heroes.some(h => !h.dead && h.cls === 'ranger')) { // the ranger's first shot
    const R = S.heroes.find(h => !h.dead && h.cls === 'ranger'); let d = 2 + R.lvl - 1 + (perk(R, 'hunter') ? 3 : 0);
    if (M.armor) d -= M.armor; if (M.swarm) d = Math.min(d, M.swarm); d = Math.max(0, d);
    M.hp = Math.max(0, M.hp - d); fx(S, { t: 'hit', a: 'firstshot', h: S.heroes.indexOf(R), dmg: d, left: M.hp });
    if (M.hp <= 0) { afterHit(S); return; }
  }
  if (M.swift) monsterHit(S, M.atk, true);
}
function afterHit(S) {
  const C = S.combat; if (!C) return; const M = C.m;
  if (M.boss && !M.phase2 && M.hp > 0 && M.hp <= M.max / 2) bossPhase(S, M);
  if (M.hp > 0) return;
  // defeated
  const n = S.map.nodes[S.pos]; n.mon = null; n.done = true; S.combat = null;
  if (M.boss) {
    S.stats.bosses++; fx(S, { t: 'slain', id: M.id, boss: true });
    gainXP(S, 4 + 2 * S.floor); gain(S, { gold: 4 + 2 * S.floor });
    if (S.floor >= S.floors - 1) { S.over = 'win'; S.stats.floorsDone = S.floors; fx(S, { t: 'win' }); return; }
    S.stats.floorsDone = S.floor + 1;
    const offer = shuffle(S, S.relicPool.filter(r => !S.relics.includes(r))).slice(0, 3);
    pend(S, { type: 'reward', offer });
    return;
  }
  S.stats.kills++; S.stats.killT[M.tier]++;
  fx(S, { t: 'slain', id: M.id });
  gainXP(S, M.tier + 1 + (has(S, 'inkwell') ? 1 : 0));
  gain(S, { gold: M.tier + (has(S, 'goldtooth') ? 1 : 0) + (S.heroes.some(h => !h.dead && perk(h, 'greed')) ? 1 : 0) });
  if (has(S, 'fang')) { const T = S.heroes[lowest(S)]; if (T && !T.dead) heal(S, T, 1); }
  for (let k = 0; k < (M.loot || 0); k++) drawLoot(S);
}
function bossPhase(S, M) {
  M.phase2 = true; const P = M.phase || {};
  if (P.atk) M.atk += P.atk; if (P.armor) M.armor = (M.armor || 0) + P.armor; if (P.regen) M.regen = (M.regen || 0) + P.regen;
  if (P.torch) { S.torch = Math.max(0, S.torch + P.torch); }
  if (P.summon) { M.summons = (M.summons || 0) + 1; }
  fx(S, { t: 'phase', id: M.id });
}
function monsterHit(S, atk, swift) {
  const C = S.combat, M = C.m;
  let T = front(S); if (!T) return;
  if (S.fullBlock) { fx(S, { t: 'blocked', all: 1 }); if (S.heroes.some(h => !h.dead && perk(h, 'riposte'))) { const d = Math.min(M.hp, 4); M.hp -= d; fx(S, { t: 'hit', a: 'riposte', dmg: d, left: M.hp }); afterHit(S); } return; }
  let d = atk;
  if (!swift) d -= S.block;
  d -= S.armor;
  if (T.cls === 'rogue' && perk(T, 'evasion')) d -= 2;
  if (!C.firstBlocked && has(S, 'wardstone')) { C.firstBlocked = true; d = 0; fx(S, { t: 'blocked', ward: 1 }); }
  d = Math.max(0, d);
  if (d > 0) {
    hurt(S, T, d, 'mon');
    if (M.venom && !T.dead) T.poison = 1;
    if (has(S, 'thorns') && M.hp > 0) { const r = Math.min(M.hp, 2); M.hp -= r; fx(S, { t: 'hit', a: 'thorns', dmg: r, left: M.hp }); afterHit(S); }
  } else fx(S, { t: 'blocked' });
}
function flee(S) {
  const C = S.combat; if (!C) return;
  const free = S.heroes.some(h => !h.dead && h.cls === 'rogue') || has(S, 'mask');
  if (!free) monsterHit(S, C.m.atk, true);
  const from = S.pos; S.combat = null;
  if (front(S)) { S.trail.push([from, S.prev]); const to = S.prev; S.prev = from; S.pos = to; fx(S, { t: 'flee', a: from, b: to }); }
}

/* ---------- end of round ---------- */
function endRound(S) {
  if (S.phase !== 'act' || S.pending || S.over) return false;
  // unused 1s darken the page
  let blots = S.dice.filter((v, i) => v === 1 && !S.used[i]).length;
  if (blots && has(S, 'eraser')) blots--;
  if (has(S, 'bonedice')) blots *= 2;
  if (blots) addDread(S, blots);
  // the monster acts
  const C = S.combat;
  if (C && C.m.hp > 0) {
    const M = C.m; C.rounds++;
    let atk = M.atk + S.monatk + (M.brute && M.hp < M.max / 2 ? 2 : 0) + (M.summons ? M.summons : 0);
    monsterHit(S, atk, false);
    if (S.combat && M.thief && !has(S, 'mask') && S.gold > 0) { const g = Math.min(S.gold, 1); S.gold -= g; fx(S, { t: 'steal', g }); }
    if (S.combat && M.curse) addDread(S, 1);
    if (S.combat && M.regen && M.hp > 0 && M.hp < M.max) { const r = Math.min(M.regen, M.max - M.hp); M.hp += r; fx(S, { t: 'regen', n: r, left: M.hp }); }
  }
  // poison and herbs
  S.heroes.forEach(H => { if (!H.dead && H.poison) hurt(S, H, 1, 'poison'); });
  if (!S.combat && has(S, 'herbs')) living(S).forEach(H => { if (H.hp < H.max) heal(S, H, 1); });
  // the torch
  if (S.torch > 0) { S.torch--; fx(S, { t: 'torch', left: S.torch }); }
  else { const T = front(S); if (T) hurt(S, T, S.diff.dark, 'dark'); addDread(S, 1); fx(S, { t: 'dark' }); }
  S.phase = 'roll'; S.dice = []; S.used = [];
  checkOver(S);
  return true;
}
function addDread(S, n) {
  S.dread = Math.max(0, S.dread + n); if (n > 0) S.stats.dreadTotal += n; fx(S, { t: 'dread', d: n });
  while (n > 0 && S.dread >= S.omenNext && !S.over) { S.omenNext += omenStep(S); drawOmen(S); }
}
function drawOmen(S) {
  if (!S.decks.omen.length) S.decks.omen = shuffle(S, Object.keys(OMENS));
  const id = S.decks.omen.shift(); S.stats.omens++;
  fx(S, { t: 'omen', id });
  OMENS[id].e.forEach(e => applyEff(S, e, 'omen'));
}

/* ---------- cards: events, loot ---------- */
function drawEvent(S) {
  if (!S.decks.event.length) S.decks.event = shuffle(S, Object.keys(EVENTS).filter(k => EVENTS[k].k !== 'harsh'));
  const id = S.decks.event.shift(); S.stats.events++; S.seenEv = S.seenEv || []; if (!S.seenEv.includes(id)) S.seenEv.push(id);
  fx(S, { t: 'event', id });
  pend(S, { type: 'event', id });
}
function optionOk(S, o) {
  for (const e of o) { if (e.cost === 'potion' && S.potions < 1) return false; if (typeof e.cost === 'number' && S.gold < (has(S, 'purse') ? Math.max(1, e.cost - 1) : e.cost)) return false; }
  return true;
}
function choose(S, k) {
  const P = S.pending; if (!P || S.over) return false;
  if (P.type === 'event') {
    const E = EVENTS[P.id], o = E.o[k]; if (!o || !optionOk(S, o)) return false;
    S.pending = null; P.res = [];
    for (const e of o) {
      if (e.test) {
        const H = front(S); let v = d6(S), bonus = S.heroes.some(h => !h.dead && perk(h, 'trapper')) ? 2 : 0;
        const pass = v + bonus >= e.test; fx(S, { t: 'test', v, need: e.test, bonus, pass });
        (pass ? e.pass : e.fail).forEach(x => applyEff(S, x, 'event'));
      } else applyEff(S, e, 'event');
      if (S.over) break;
    }
    fx(S, { t: 'chose', id: P.id, k });
    nextPending(S); return true;
  }
  if (P.type === 'shrine') {
    S.pending = null;
    if (k === 0) living(S).forEach(H => heal(S, H, 6, true));
    else if (k === 1) { S.dread = Math.max(0, S.dread - 3); fx(S, { t: 'dread', d: -3 }); }
    else { gain(S, { luck: 1 }); living(S).forEach(H => H.poison = 0); }
    nextPending(S); return true;
  }
  if (P.type === 'perk') {
    const H = S.heroes[P.h], p = P.offer[k]; if (!p) return false;
    S.pending = null; H.perks.push(p);
    if (p === 'stalwart') { H.max += 5; H.hp += 5; }
    if (p === 'blessing') gain(S, { luck: 2 });
    fx(S, { t: 'perk', h: P.h, p });
    nextPending(S); return true;
  }
  if (P.type === 'reward') {
    S.pending = null;
    const r = P.offer[k]; if (r) gainRelic(S, r); else gain(S, { gold: 10 });
    nextFloor(S); return true;
  }
  return false;
}
function nextFloor(S) {
  const f = S.floor + 1;
  living(S).forEach(H => { H.poison = 0; heal(S, H, Math.ceil(H.max * .4)); });
  startFloor(S, f);
  nextPending(S);
}
function drawLoot(S) {
  if (!S.decks.loot.length) S.decks.loot = shuffle(S, LOOT.map((x, i) => i));
  const L = LOOT[S.decks.loot.shift()];
  fx(S, { t: 'loot', eff: L });
  gain(S, L);
}
function gain(S, e) { for (const k in e) applyEff(S, { [k]: e[k] }, 'gain'); }
function applyEff(S, e, src) {
  const T = front(S);
  if (e.hp != null) { if (e.hp < 0) hurt(S, T, -e.hp, src); else if (T) heal(S, T, e.hp); }
  if (e.hpall != null) living(S).forEach(H => hurt(S, H, -e.hpall, src));
  if (e.heal != null) living(S).forEach(H => heal(S, H, e.heal));
  if (e.gold != null) {
    if (e.half) { const g = Math.floor(S.gold / 2); S.gold -= g; fx(S, { t: 'gold', d: -g }); }
    else { const c = e.gold < 0 && has(S, 'purse') && e.cost ? 1 : 0; const d = Math.max(-S.gold, e.gold + c); S.gold += d; if (d > 0) S.stats.goldGot += d; fx(S, { t: 'gold', d }); }
  }
  if (e.potion != null) { const was = S.potions; S.potions = Math.max(0, Math.min(potionCap(S), S.potions + e.potion)); fx(S, { t: 'potion', d: S.potions - was }); }
  if (e.luck != null) { S.luck = Math.max(0, S.luck + e.luck); fx(S, { t: 'luck', d: e.luck }); }
  if (e.dread != null) { if (e.dread > 0) addDread(S, e.dread); else { S.dread = Math.max(0, S.dread + e.dread); fx(S, { t: 'dread', d: e.dread }); } }
  if (e.torch != null) { S.torch = Math.max(0, S.torch + e.torch); fx(S, { t: 'torchd', d: e.torch }); }
  if (e.xp != null) gainXP(S, e.xp + (has(S, 'tome') ? 1 : 0));
  if (e.loot != null) for (let k = 0; k < e.loot; k++) drawLoot(S);
  if (e.relic != null) { const pool = S.relicPool.filter(r => !S.relics.includes(r)); if (pool.length) gainRelic(S, pool[ri(S, pool.length)]); else gain(S, { gold: 6 }); }
  if (e.gem != null) { S.gems += e.gem; S.stats.gems += e.gem; fx(S, { t: 'gem', d: e.gem }); }
  if (e.maxhp != null) { if (e.maxhp > 0) living(S).forEach(H => { H.max += e.maxhp; H.hp += e.maxhp; }); else if (T) { T.max = Math.max(4, T.max + e.maxhp); T.hp = Math.min(T.hp, T.max); } fx(S, { t: 'maxhp', d: e.maxhp }); }
  if (e.poison != null && T) { T.poison = 1; fx(S, { t: 'poison', h: S.heroes.indexOf(T) }); }
  if (e.cure != null) living(S).forEach(H => H.poison = 0);
  if (e.weapon != null) { S.weapon += e.weapon; fx(S, { t: 'weapon', d: e.weapon }); }
  if (e.armor != null) { S.armor = Math.min(3, S.armor + e.armor); fx(S, { t: 'armor', d: e.armor }); }
  if (e.key != null) { S.keys += e.key; fx(S, { t: 'key', d: e.key }); }
  if (e.reveal != null) { const hid = shuffle(S, S.map.nodes.filter(n => !n.seen).map(n => n.i)).slice(0, e.reveal); hid.forEach(i => S.map.nodes[i].seen = true); fx(S, { t: 'reveal', ids: hid }); }
  if (e.monster != null) {
    if (S.combat) S.combat.m.atk += 1;
    else { const t = Math.min(4, S.floor + 1 + e.monster), M = mkMonster(S, drawMon(S, t), t); if (e.swiftfirst) M.swift = 1; S.map.nodes[S.pos].mon = M; startCombat(S, M, false); }
  }
  if (e.bosshp != null) { S.bossBonus = (S.bossBonus || 0) + e.bosshp; if (S.combat && S.combat.boss) { S.combat.m.hp += e.bosshp; S.combat.m.max += e.bosshp; } fx(S, { t: 'bosshp', d: e.bosshp }); }
  if (e.monatk != null) { S.monatk += e.monatk; fx(S, { t: 'monatk', d: e.monatk }); }
  if (e.fewerdice != null) { S.fewer += e.fewerdice; }
  checkOver(S);
}
function gainRelic(S, r, silent) {
  if (S.relics.includes(r)) return; S.relics.push(r);
  if (r === 'breastplate') S.armor = Math.min(3, S.armor + 1);
  if (r === 'purse') S.gold += 6;
  if (r === 'compass' && S.map) { S.map.fog = false; }
  if (r === 'sparecandle' && S.map) S.torch += 2;
  if (!silent) fx(S, { t: 'relic', id: r });
}
function gainXP(S, n) {
  if (n <= 0) return;
  living(S).forEach((H, _) => {
    const h = S.heroes.indexOf(H), was = H.lvl; H.xp += n;
    while (H.lvl < XP_LV.length && H.xp >= XP_LV[H.lvl]) {
      H.lvl++; H.max += 2; H.hp = Math.min(H.max, H.hp + 2);
      fx(S, { t: 'level', h, lvl: H.lvl });
      if (H.lvl === 3 || H.lvl === 5) {
        const pool = PERKS[H.cls].filter(p => !H.perks.includes(p));
        const off = shuffle(S, pool.slice()).slice(0, 2);
        if (off.length) pend(S, { type: 'perk', h, offer: off });
      }
    }
    if (H.lvl > was) {} // nothing else
  });
  fx(S, { t: 'xp', n });
}
function checkOver(S) {
  if (S.over) return;
  if (!S.heroes.some(h => !h.dead)) { S.over = 'lose'; S.pending = null; S.queue = []; fx(S, { t: 'lose' }); }
}
function fx(S, e) { S.fx.push(e); }

/* ---------- glory (score) ---------- */
function glory(S) {
  const st = S.stats, parts = {
    kills: st.killT[1] * 2 + st.killT[2] * 4 + st.killT[3] * 6 + st.killT[4] * 8,
    bosses: [0, 10, 25, 45][Math.min(3, st.bosses)],
    gems: S.gems * (3 + (has(S, 'gempolish') ? 2 : 0)),
    gold: Math.floor(S.gold / 3),
    rooms: Math.floor(st.rooms / 2),
    relics: S.relics.length * 2,
    win: S.over === 'win' ? 20 + Math.round(10 * living(S).reduce((a, h) => a + h.hp / h.max, 0) / S.heroes.length) : 0,
    dread: -Math.floor(S.dread / 2),
  };
  let tot = Object.values(parts).reduce((a, b) => a + b, 0);
  const mult = [0.8, 1, 1.25, 1.5, 1.8][DIFFS.findIndex(d => d.id === S.diff.id)] || 1;
  tot = Math.max(0, Math.round(tot * mult * (has(S, 'crown') ? 1.25 : 1)));
  return { parts, mult, total: tot };
}
function rank(S) { const g = glory(S).total, m = glory(S).mult; const r = g / m; return S.over !== 'win' ? (r >= 60 ? 'C' : 'D') : r >= 150 ? 'S' : r >= 125 ? 'A' : r >= 100 ? 'B' : 'C'; }

/* ---------- helpers for the page and the bots ---------- */
function reach(S, steps) { // rooms reachable with this many steps (not passing through stops), with the cheapest path to each
  const m = S.map, N = m.nodes.length, best = new Array(N).fill(1e9), prev = new Array(N).fill(-1); best[S.pos] = 0;
  const q = [S.pos];
  while (q.length) { const a = q.shift(); if (a !== S.pos && stops(S, a)) continue; for (const b of m.adj[a]) { const c = best[a] + ecost(S, a, b); if (c <= steps && c < best[b]) { best[b] = c; prev[b] = a; q.push(b); } } }
  const out = {}; for (let i = 0; i < N; i++) if (i !== S.pos && best[i] <= steps) { const p = []; let x = i; while (x !== S.pos) { p.unshift(x); x = prev[x]; } out[i] = p; }
  return out;
}
function moveSteps(S, a, h, v) { return rawPower(S, a, h, [v]) + (has(S, 'chalk') ? 1 : 0) + (has(S, 'compass') ? 1 : 0); }
function clone(S) { const C = JSON.parse(JSON.stringify(S)); return C; }

const API = { D, needFor, newRun, roll, reroll, setDie, act, canUse, diceOptions, need, fits, hitDamage, rawPower, endRound, choose, buy, leave, drinkPotion, glory, rank, reach, moveSteps, dists, clone, heroActs, living, front, optionOk, diffOf, dailySeed, hashStr, potionCap, ecost, stops, diceCount, rnd };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ScrawlEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
