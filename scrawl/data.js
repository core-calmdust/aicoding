/* SCRAWL — content data (classes, skills, perks, monsters, bosses, events, omens, loot, relics, chapters, difficulty).
   Pure data, no DOM. Names and texts live in i18n/<lang>.js under the same ids; effect lines are composed from templates.
   Shared by the page and node tools (tools/test.js, tools/sim.js). */
(function (root) {
'use strict';

/* ---- heroes ---- */
// hp: base max HP (solo hero +5). skills: the two class actions. Colours are muted inks for the sheet.
const CLASSES = {
  knight:    { hp: 14, skills: ['cleave', 'bulwark'],  ink: '#7b5a3c', unlock: null },
  mage:      { hp: 13, skills: ['firebolt', 'chain'],  ink: '#4b6488', unlock: null },
  cleric:    { hp: 10, skills: ['mend', 'smite'],      ink: '#5f7a4f', unlock: null },
  rogue:     { hp: 10, skills: ['backstab', 'pick'],   ink: '#6b5279', unlock: null },
  ranger:    { hp: 13, skills: ['volley', 'track'],    ink: '#4e7468', unlock: 'ranger' },
  alchemist: { hp: 10, skills: ['brew', 'bomb'],       ink: '#8a5a48', unlock: 'alchemist' },
};
const CLASS_ORDER = ['knight', 'mage', 'cleric', 'rogue', 'ranger', 'alchemist'];

/* ---- actions ----
   need: the dice pattern.  one:any die · one:min/max/even/odd · pair (two equal) · run3 (three in a row) · odd2 (two odd) · sum2 (two dice summing ≥ n)
   kind: dmg (damage to the monster), block, heal, move, util.  dtype: phys / magic / holy (ethereal monsters halve phys). */
const ACTIONS = {
  strike:   { need: { n: 1 },               kind: 'dmg',   dtype: 'phys' },
  guard:    { need: { n: 1 },               kind: 'block' },
  move:     { need: { n: 1 },               kind: 'move' },
  cleave:   { need: { n: 2, pair: 1 },      kind: 'dmg',   dtype: 'phys', cls: 'knight' },
  bulwark:  { need: { n: 1, min: 4 },       kind: 'block', cls: 'knight' },
  firebolt: { need: { n: 1, min: 4 },       kind: 'dmg',   dtype: 'magic', pierce: 1, cls: 'mage' },
  chain:    { need: { n: 3, run: 1 },       kind: 'dmg',   dtype: 'magic', pierce: 1, cls: 'mage' },
  mend:     { need: { n: 1 },               kind: 'heal',  cls: 'cleric' },
  smite:    { need: { n: 1, even: 1 },      kind: 'dmg',   dtype: 'holy', cls: 'cleric' },
  backstab: { need: { n: 1, max: 2 },       kind: 'dmg',   dtype: 'phys', cls: 'rogue' },
  pick:     { need: { n: 1, min: 3 },       kind: 'util',  cls: 'rogue' },
  volley:   { need: { n: 2, odd: 1 },       kind: 'dmg',   dtype: 'phys', cls: 'ranger' },
  track:    { need: { n: 1 },               kind: 'move',  cls: 'ranger' },
  brew:     { need: { n: 1, min: 3 },       kind: 'util',  cls: 'alchemist' },
  bomb:     { need: { n: 2, sum: 9 },       kind: 'dmg',   dtype: 'magic', pierce: 1, cls: 'alchemist' },
};

/* ---- perks: two offered at level 3 and level 5 (one of each pair is kept) ---- */
const PERKS = {
  knight:    ['shieldwall', 'heavycleave', 'riposte', 'stalwart'],
  mage:      ['pyro', 'arcflow', 'manashield', 'sparks'],
  cleric:    ['sanctuary', 'zeal', 'blessing', 'purify'],
  rogue:     ['shadowstep', 'greed', 'ambush', 'evasion'],
  ranger:    ['eagle', 'pathfinder', 'hunter', 'trapper'],
  alchemist: ['bigbomb', 'potent', 'quickbrew', 'catalyst'],
};
const XP_LV = [0, 4, 10, 18, 28, 40, 55];   // total XP to reach level 1..7

/* ---- monsters ----
   tier 1..3 (floor 1..3; elite rooms draw one tier up, tier 4 = tier 3 with +40 %).
   art: silhouette id for art.js.  traits: armor N (each hit −N), regen N, swift (hits when the fight starts), venom (poison 1 a round
   until healed), ethereal (physical damage halved), undead (holy ×2), swarm N (one hit deals at most N), thief (steals gold),
   curse (+1 dread a round), brute (+2 attack below half HP). */
const MONSTERS = {
  rat:      { t: 1, hp: 5,  atk: 1, art: 'rat' },
  inkslime: { t: 1, hp: 6,  atk: 1, art: 'slime', regen: 1 },
  bones:    { t: 1, hp: 6,  atk: 2, art: 'skeleton', undead: 1 },
  goblin:   { t: 1, hp: 5,  atk: 2, art: 'goblin', thief: 1 },
  bat:      { t: 1, hp: 4,  atk: 2, art: 'bat', swift: 1 },
  spider:   { t: 1, hp: 5,  atk: 1, art: 'spider', venom: 1 },
  beetle:   { t: 1, hp: 6,  atk: 1, art: 'beetle', armor: 1 },
  wisp:     { t: 1, hp: 4,  atk: 2, art: 'wisp', ethereal: 1 },
  sporecap: { t: 1, hp: 7,  atk: 1, art: 'mushroom', curse: 1 },
  kobold:   { t: 1, hp: 6,  atk: 2, art: 'kobold' },

  ghoul:    { t: 2, hp: 12, atk: 3, art: 'ghoul', undead: 1, venom: 1 },
  orc:      { t: 2, hp: 14, atk: 4, art: 'orc' },
  claygolem:{ t: 2, hp: 12, atk: 3, art: 'golem', armor: 2 },
  banshee:  { t: 2, hp: 10, atk: 4, art: 'banshee', ethereal: 1, undead: 1 },
  wolves:   { t: 2, hp: 14, atk: 3, art: 'wolf', swarm: 5 },
  mimic:    { t: 2, hp: 12, atk: 4, art: 'mimic', loot: 2 },
  cultist:  { t: 2, hp: 10, atk: 3, art: 'cultist', curse: 1 },
  harpy:    { t: 2, hp: 10, atk: 4, art: 'harpy', swift: 1 },
  bigooze:  { t: 2, hp: 15, atk: 2, art: 'bigooze', regen: 2 },
  hobgob:   { t: 2, hp: 13, atk: 3, art: 'hobgob', thief: 1, brute: 1 },

  wraith:   { t: 3, hp: 19, atk: 5, art: 'knight', undead: 1, ethereal: 1 },
  ogre:     { t: 3, hp: 24, atk: 5, art: 'ogre', brute: 1 },
  basilisk: { t: 3, hp: 20, atk: 4, art: 'serpent', venom: 1, armor: 1 },
  gargoyle: { t: 3, hp: 18, atk: 5, art: 'gargoyle', armor: 3 },
  hydra:    { t: 3, hp: 22, atk: 4, art: 'hydra', regen: 3, swarm: 7 },
  necro:    { t: 3, hp: 18, atk: 5, art: 'necro', undead: 1, curse: 1 },
  shade:    { t: 3, hp: 16, atk: 6, art: 'shade', ethereal: 1, swift: 1 },
  minotaur: { t: 3, hp: 26, atk: 6, art: 'minotaur' },
  imps:     { t: 3, hp: 20, atk: 4, art: 'imp', swarm: 6, thief: 1 },
  drake:    { t: 3, hp: 22, atk: 5, art: 'drake', swift: 1, armor: 1 },
};

/* ---- bosses: one per floor, three candidates each; the run shows all three in advance (with their weakness) ----
   weak: the action that deals double damage.  phase: at half HP it gains the listed traits / attack. */
const BOSSES = {
  ratking:   { f: 1, hp: 28, atk: 3, art: 'ratking',  weak: 'cleave',     swarm: 7, phase: { atk: 1, summon: 'rat' } },
  bonewarden:{ f: 1, hp: 30, atk: 3, art: 'bonewarden', weak: 'smite',  undead: 1, armor: 1, phase: { atk: 2 } },
  inkmother: { f: 1, hp: 32, atk: 3, art: 'inkmother', weak: 'firebolt', regen: 2, phase: { regen: 2 } },
  mirrorknight:{ f: 2, hp: 46, atk: 5, art: 'mirrorknight', weak: 'chain', armor: 3, phase: { atk: 1, armor: 1 } },
  broodqueen:{ f: 2, hp: 44, atk: 5, art: 'broodqueen', weak: 'backstab',  venom: 1, swift: 1, phase: { summon: 'spider' } },
  abbot:     { f: 2, hp: 42, atk: 5, art: 'abbot',    weak: 'smite',    undead: 1, curse: 1, phase: { atk: 2 } },
  paperwyrm: { f: 3, hp: 66, atk: 6, art: 'paperwyrm', weak: 'firebolt', swift: 1, armor: 1, phase: { atk: 2 } },
  eraser:    { f: 3, hp: 62, atk: 7, art: 'eraser',   weak: 'backstab', curse: 1, phase: { torch: -2, atk: 1 } },
  marginlich:{ f: 3, hp: 60, atk: 6, art: 'marginlich', weak: 'cleave', undead: 1, ethereal: 1, phase: { regen: 3 } },
};

/* ---- room types on the map ---- */
// mon (monster), elite (monster one tier up), event (?), loot (treasure), chest (locked: rogue's pick, a key, or a 6 to smash),
// trap, shrine, shop, gem, empty. start, lair.
const ROOM_MIX = { // share of the non-special rooms per map size (shop/shrine counts are fixed below)
  S: { mon: .30, elite: .04, event: .20, loot: .12, chest: .06, trap: .08, gem: .08, empty: .12 },
  M: { mon: .30, elite: .06, event: .20, loot: .11, chest: .06, trap: .08, gem: .08, empty: .11 },
  L: { mon: .30, elite: .08, event: .20, loot: .10, chest: .06, trap: .08, gem: .08, empty: .10 },
};
const MAPS = { S: { w: 4, h: 4, shops: 1, shrines: 1, loops: .18 }, M: { w: 5, h: 5, shops: 1, shrines: 2, loops: .2 }, L: { w: 6, h: 6, shops: 2, shrines: 2, loops: .22 } };

/* ---- events: kind good / mixed / harsh; each option is a list of effects (a test rolls one die: pass ≥ min) ----
   effects: hp (front hero; negative = damage), hpall, heal (all), gold, potion, luck, dread, torch, xp, loot, relic, gem,
            monster (tier offset), maxhp, poison, cure, key, reveal */
const EVENTS = {
  fountain:  { k: 'mixed', o: [[{ test: 3, pass: [{ heal: 5 }], fail: [{ poison: 1 }] }], []] },
  bridge:    { k: 'harsh', o: [[{ test: 4, pass: [{ xp: 2 }], fail: [{ hp: -3 }] }], [{ torch: -1 }]] },
  merchant:  { k: 'good',  o: [[{ gold: -4, cost: 4 }, { potion: 1 }, { luck: 1 }], []] },
  library:   { k: 'good',  o: [[{ xp: 3 }], [{ torch: -1 }, { relic: 1 }]] },
  idol:      { k: 'mixed', o: [[{ gold: 6 }, { dread: 2 }], []] },
  ambush:    { k: 'harsh', o: [[{ monster: 0, swiftfirst: 1 }]] },
  lostsoul:  { k: 'good',  o: [[{ potion: -1, cost: 'potion' }, { luck: 2 }], []] },
  collapse:  { k: 'harsh', o: [[{ torch: -1 }], [{ hp: -3 }]] },
  campsite:  { k: 'good',  o: [[{ heal: 4 }]] },
  gamble:    { k: 'mixed', o: [[{ gold: -3, cost: 3 }, { test: 4, pass: [{ gold: 8 }], fail: [] }], []] },
  shrine2:   { k: 'mixed', o: [[{ hp: -2 }, { maxhp: 2 }], []] },
  gas:       { k: 'harsh', o: [[{ test: 3, pass: [], fail: [{ hpall: -2 }, { poison: 1 }] }]] },
  oldmap:    { k: 'good',  o: [[{ reveal: 4 }, { gem: 1 }]] },
  echoes:    { k: 'harsh', o: [[{ dread: 2 }], [{ hp: -2 }, { dread: 1 }]] },
  armory:    { k: 'good',  o: [[{ test: 3, pass: [{ weapon: 1 }], fail: [{ gold: 2 }] }]] },
  well:      { k: 'mixed', o: [[{ gold: -2, cost: 2 }, { luck: 1 }, { dread: -2 }], []] },
  rift:      { k: 'harsh', o: [[{ monster: 1 }], [{ dread: 3 }]] },
  hermit:    { k: 'good',  o: [[{ cure: 1 }, { heal: 3 }, { dread: -1 }]] },
  pit:       { k: 'harsh', o: [[{ test: 4, pass: [], fail: [{ hp: -4 }] }]] },
  statue:    { k: 'mixed', o: [[{ test: 5, pass: [{ relic: 1 }], fail: [{ hp: -3 }, { dread: 1 }] }], []] },
  stash:     { k: 'good',  o: [[{ gold: 4 }, { potion: 1 }]] },
  mirror:    { k: 'mixed', o: [[{ xp: 2 }, { dread: 1 }], [{ torch: -1 }]] },
  thieves:   { k: 'harsh', o: [[{ gold: -99, half: 1 }], [{ monster: 0 }]] },
  spring:    { k: 'good',  o: [[{ heal: 99 }, { torch: -1 }], [{ heal: 3 }]] },
  bones2:    { k: 'mixed', o: [[{ loot: 1 }, { monster: 0 }], []] },
  candle:    { k: 'good',  o: [[{ torch: 2 }]] },
  whisper:   { k: 'harsh', o: [[{ luck: -1 }, { dread: 1 }], [{ hp: -3 }]] },
  forge:     { k: 'mixed', o: [[{ gold: -5, cost: 5 }, { armor: 1 }], [{ test: 5, pass: [{ weapon: 1 }], fail: [{ hp: -2 }] }]] },
  chasm:     { k: 'harsh', o: [[{ test: 3, pass: [{ gem: 1 }], fail: [{ hp: -3 }, { torch: -1 }] }], [{ torch: -2 }]] },
  bard:      { k: 'good',  o: [[{ luck: 1 }, { xp: 1 }]] },
  rot:       { k: 'harsh', o: [[{ potion: -1, cost: 'potion' }], [{ poison: 2 }]] },
  altar:     { k: 'mixed', o: [[{ hp: -3 }, { xp: 4 }], [{ gold: -4, cost: 4 }, { dread: -3 }], []] },
};
const DECK_MIX = { // how many of each kind go into an event deck of 18
  mild:   { good: 9, mixed: 6, harsh: 3 },
  normal: { good: 7, mixed: 6, harsh: 5 },
  harsh:  { good: 5, mixed: 6, harsh: 7 },
  cruel:  { good: 3, mixed: 6, harsh: 9 },
};

/* ---- omens: drawn each time dread passes a mark ---- */
const OMENS = {
  wanderer: { e: [{ monster: 0, here: 1 }] },
  gutter:   { e: [{ torch: -2 }] },
  hex:      { e: [{ maxhp: -2 }] },
  stir:     { e: [{ bosshp: 6 }] },
  pickpock: { e: [{ gold: -99, half: 1 }] },
  sour:     { e: [{ potion: -1 }] },
  chill:    { e: [{ hpall: -2 }] },
  unease:   { e: [{ luck: -1 }, { hp: -1 }] },
  frenzy:   { e: [{ monatk: 1 }] },
  smudge:   { e: [{ fewerdice: 1 }] },
};

/* ---- loot (treasure deck per floor) ---- */
const LOOT = [
  { gold: 3 }, { gold: 4 }, { gold: 5 }, { gold: 6 }, { potion: 1 }, { potion: 1 }, { weapon: 1 }, { armor: 1 },
  { luck: 1 }, { reveal: 3 }, { relic: 1 }, { gem: 1 }, { torch: 2 }, { xp: 3 }, { key: 1 }, { gold: 4, potion: 1 },
];

/* ---- relics (passives). lock: the achievement that unlocks it (null = from the start) ---- */
const RELICS = {
  clover:   { lock: null },  // +1 luck at each floor start
  whetstone:{ lock: null },  // strike +1
  breastplate:{ lock: null },// armor +1
  sparecandle:{ lock: null },// torch +2 each floor
  chalk:    { lock: null },  // every move +1 step
  fang:     { lock: null },  // heal 1 on every kill
  goldtooth:{ lock: null },  // +1 gold on every kill
  hourglass:{ lock: null },  // omens one dread later
  medkit:   { lock: null },  // potions heal +2
  grimoire: { lock: null },  // magic damage +2
  holysymbol:{ lock: null }, // holy damage +2
  eraser:   { lock: null },  // the first unused 1 each round adds no dread
  boots:    { lock: null },  // traps deal no damage
  purse:    { lock: null },  // +6 gold, shop prices −1
  thorns:   { lock: null },  // when hit, deal 2 back
  drum:     { lock: null },  // the first hit of each fight +3
  inkwell:  { lock: null },  // +1 XP per kill
  mask:     { lock: null },  // thieves steal nothing, fleeing costs nothing
  phoenix:  { lock: 'win1' },        // once a run, a fallen hero rises with half HP
  quill:    { lock: 'kills50' },     // a 6 used to strike deals double
  starchart:{ lock: 'boss3' },       // one extra die in boss fights
  gempolish:{ lock: 'gems20' },      // gems are worth +2 glory
  herbs:    { lock: 'floors10' },    // heal 1 at the end of each round outside a fight
  wardstone:{ lock: 'party1' },      // the first hit of each fight is blocked
  tome:     { lock: 'lv5' },         // +1 XP from every XP effect
  bonedice: { lock: 'dread30' },     // one extra die every round, unused 1s add 2 dread
  silverbell:{ lock: 'win3' },       // ethereal monsters take full physical damage
  loadeddie:{ lock: 'daily1' },      // once a floor, set one die to any face
  compass:  { lock: 'chapter4' },    // see every room, events included; +1 step per move
  crown:    { lock: 'nightmare' },   // +25 % glory
};
const ACHIEVE = ['win1', 'kills50', 'boss3', 'gems20', 'floors10', 'party1', 'lv5', 'dread30', 'win3', 'daily1', 'chapter4', 'nightmare', 'ranger', 'alchemist'];

/* ---- shop stock ---- */
const SHOP = [
  { id: 'potion', cost: 4, eff: { potion: 1 } },
  { id: 'luck', cost: 3, eff: { luck: 1 } },
  { id: 'weapon', cost: 8, eff: { weapon: 1 } },
  { id: 'armor', cost: 9, eff: { armor: 1 } },
  { id: 'torch', cost: 4, eff: { torch: 2 } },
  { id: 'relic', cost: 12, eff: { relic: 1 } },
];

/* ---- difficulty ----
   map: size; torch: rounds per floor (before the dark sets in); deck: event mix; boss/mon: HP & attack multipliers; omen: dread per omen;
   luck: starting clovers; potions: starting potions. */
const DIFFS = [
  { id: 'novice',     map: 'S', torch: 13, deck: 'mild',   boss: .8,  mon: .85, omen: 6, luck: 2, potions: 2, dark: 1 },
  { id: 'adventurer', map: 'M', torch: 15, deck: 'normal', boss: 1.08, mon: 1.05, omen: 5, luck: 1, potions: 1, dark: 2 },
  { id: 'veteran',    map: 'M', torch: 14, deck: 'harsh',  boss: 1.28, mon: 1.2, omen: 5, luck: 1, potions: 1, dark: 2 },
  { id: 'heroic',     map: 'L', torch: 16, deck: 'harsh',  boss: 1.48, mon: 1.36, omen: 4, luck: 1, potions: 0, dark: 3 },
  { id: 'nightmare',  map: 'L', torch: 15, deck: 'cruel',  boss: 1.6, mon: 1.45, omen: 4, luck: 0, potions: 0, dark: 3 },
];

/* ---- campaign chapters: a fixed seed, a difficulty and a twist ----
   twists: fog (rooms hidden until next to you), flood (some corridors cost 2 steps), elite (+1 tier monsters on floor 1),
   cursed (start with 3 dread), rich (more treasure), haste (−2 torch), portals (two linked rooms), lantern (no omen on floor 1) */
const CHAPTERS = [
  { id: 'cellar',   seed: 1101, diff: 0, twist: [],                 bosses: ['ratking', 'broodqueen', 'paperwyrm'] },
  { id: 'crypt',    seed: 2207, diff: 1, twist: ['flood'],          bosses: ['bonewarden', 'abbot', 'marginlich'] },
  { id: 'archive',  seed: 3313, diff: 1, twist: ['fog'],            bosses: ['inkmother', 'mirrorknight', 'eraser'] },
  { id: 'warren',   seed: 4421, diff: 2, twist: ['elite', 'rich'],  bosses: ['ratking', 'broodqueen', 'paperwyrm'] },
  { id: 'mirrors',  seed: 5531, diff: 2, twist: ['portals'],        bosses: ['bonewarden', 'mirrorknight', 'marginlich'] },
  { id: 'tower',    seed: 6643, diff: 3, twist: ['haste', 'rich'],  bosses: ['inkmother', 'abbot', 'paperwyrm'] },
  { id: 'abyss',    seed: 7759, diff: 3, twist: ['fog', 'cursed'],  bosses: ['ratking', 'mirrorknight', 'eraser'] },
  { id: 'margin',   seed: 8867, diff: 4, twist: ['flood', 'elite'], bosses: ['bonewarden', 'broodqueen', 'marginlich'] },
];

const D = { CLASSES, CLASS_ORDER, ACTIONS, PERKS, XP_LV, MONSTERS, BOSSES, ROOM_MIX, MAPS, EVENTS, DECK_MIX, OMENS, LOOT, RELICS, ACHIEVE, SHOP, DIFFS, CHAPTERS };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.SCRAWL_DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
