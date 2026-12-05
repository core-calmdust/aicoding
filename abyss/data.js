/* Paper Abyss — 内容のデータ（DOM なし。node のツールと共用）
   区画：5列×6行の手作りの紙片。1階＝区画4枚（2×2）。
   セルの記号：
     .  床        ^ トゲ罠      W 水路（移動2）  p 薬瓶（未鑑定）  $ 銀貨     h 薬草
     c  宝箱      k 鍵（扉B）   L 燭台（松明の呼応）  S ドクロ印  B 骨の山（ドクロの呼応）
     A  祭壇（月の呼応）  R 武器棚（剣の呼応）  G 鎧掛け（盾の呼応）  ? 銀の削りマス
     M  行商人    F 焚き火      E 入口      D 下り階段    1〜4 敵（強さ）
   壁：'H r c' はセル(c,r)の下の辺、'V r c' はセル(c,r)の右の辺。
   区画の外周の扉：左右の辺は 2・3行目、上下の辺は 2列目。そこは床にしておく。 */
(function (G) {
'use strict';
const SECTORS = {
  start: [
    { id: 's1', rows: ['.$.S.', 'L.^..', '...1.', '.W..h', 'F.^.p', 'E....'], walls: ['H 1 0', 'H 1 1', 'V 2 2', 'V 3 2'] },
    { id: 's2', rows: ['.?..$', '.1..^', '..W..', '.LWc.', '^....', 'E.h..'], walls: ['V 1 0', 'H 3 3', 'H 3 4'] },
  ],
  mid: [
    { id: 'm1', rows: ['SB...', '.c..2', '..^..', '..?L.', 'B.1..', '.A..$'], walls: ['V 0 1', 'V 1 1', 'H 2 3', 'H 2 4'] },
    { id: 'm2', rows: ['$..^.', '.W.k.', '.W.3.', '.?...', 'R..^p', '..h..'], walls: ['H 0 3', 'V 3 2', 'V 4 2'] },
    { id: 'm3', rows: ['.h...', '..M.^', 'p....', '...?.', '^.1.c', '.L...'], walls: ['H 2 0', 'H 2 1', 'V 4 3', 'V 5 3'] },
    { id: 'm4', rows: ['..$.B', 'G.^..', '..2..', '.W.W.', 'c...S', '.?.h.'], walls: ['V 2 0', 'H 1 3', 'H 1 4'] },
  ],
  lair: [
    { id: 'b1', rows: ['LR.GL', '.....', '..X..', '.^.^.', 'S...B', '.c..A'], walls: ['H 1 0', 'H 1 4'] },
    { id: 'b2', rows: ['RL..G', '.^.^.', '..X..', '.....', 'B.c.S', 'A...L'], walls: ['H 3 0', 'H 3 4'] },
  ],
  stairs: [
    { id: 't1', rows: ['S..^D', '.3...', '..B..', '.c?L.', '..W..', '$2..p'], walls: ['V 0 3', 'H 1 2', 'H 1 3'] },
    { id: 't2', rows: ['D.$..', '...4.', '.^.A.', '..?..', 'h.W.S', 'L...c'], walls: ['V 1 0', 'H 2 1', 'H 2 2'] },
  ],
};

// 統合ダイスの面：目 → 紋章（全ダイス共通。tools/unified_ev.py で採用した割り当て A）
const FACE = { 1: 'skull', 2: 'loot', 3: 'sword', 4: 'torch', 5: 'shield', 6: 'moon' };
// 紋章と呼応する印
const ECHO = { sword: 'R', shield: 'G', loot: 'c', torch: 'L', moon: 'A', skull: 'SB' };

// 敵（表：出目 1-2 / 3-4 / 5-6 の攻撃）
const FOES = {
  rat: { lv: 1, guard: 3, hp: 3, atk: [1, 1, 2], loot: 1, art: 'rat' },
  goblin: { lv: 2, guard: 4, hp: 5, atk: [1, 2, 3], loot: 3, art: 'goblin' },
  bones: { lv: 2, guard: 4, hp: 4, atk: [1, 2, 3], loot: 2, art: 'bones' },
  warden: { lv: 3, guard: 5, hp: 8, atk: [2, 2, 4], loot: 4, art: 'warden' },
  warden2: { lv: 4, guard: 5, hp: 11, atk: [2, 3, 4], loot: 6, art: 'elder' },
  inkpot: { lv: 1, guard: 3, hp: 4, atk: [0, 0, 0], loot: 0, art: 'scribe', passive: 1 },
  shade: { lv: 2, guard: 4, hp: 4, atk: [1, 2, 3], loot: 0, art: 'shade' },
  scribe: { lv: 5, guard: 5, hp: 24, atk: [1, 1, 2], loot: 20, art: 'scribe', boss: 1, armor: 3 },
};
// 階ごとに敵の強さを足す（どの階も +1）
const FLOOR_LV = { 1: 1, 2: 1, 3: 1 };
const FOE_BY_LV = { 1: ['rat'], 2: ['goblin', 'goblin', 'rat'], 3: ['warden', 'goblin'], 4: ['warden2'] };

// 薬：色は冒険ごとに入れ替え。値段で正体の見当がつく（行商人の買い値）
const POTIONS = {
  heal: { price: 6 },   // 体力 +5
  light: { price: 5 },  // 松明欄を3つ消す
  might: { price: 7 },  // この階の武器 +1
  poison: { price: 1 }, // 体力 −3
};
const POT_COLORS = ['red', 'blue', 'amber', 'green'];

// 行商人の品
// 値段は階ごとに上がる（×1・×1.3・×1.6）。武器・鎧・体力の上限は冒険のあいだずっと残る
const SHOP = [
  { id: 'torch', price: 8 },   // 松明欄を6つ消す
  { id: 'jerky', price: 5 },   // 食料 +1
  { id: 'tonic', price: 7 },   // 鑑定済みの回復薬（体力 +6）
  { id: 'whet', price: 12 },   // 武器 +1（ずっと）
  { id: 'plate', price: 14 },  // 鎧 +1（ずっと）
  { id: 'heart', price: 12 },  // 体力の上限 +3
];

// 宝箱の表（出目）
const CHEST = { 1: 'trap', 2: 'coin', 3: 'coin', 4: 'torch', 5: 'potion', 6: 'gear' };
// 亡骸の表
const REMAINS = { 1: 'shade', 2: 'coin', 3: 'coin', 4: 'relic', 5: 'relic', 6: 'map' };
// 削りマスの中身（重み）
const SCRATCH = [['potion', 25], ['coin', 25], ['trap', 20], ['foe', 15], ['herb', 15]];
// 月：祝福と凶兆
const BLESS = ['heal3', 'torch2', 'might'];
const OMEN = ['torch1', 'wake', 'hurt1'];

const DIFF = {
  easy: { torch: 17, hp: 30, food: 3, boss: 50, dark: 1, ink: [1, 2, 3] },
  normal: { torch: 13, hp: 25, food: 3, boss: 57, dark: 2, dark1: 6, ink: [0, 1, 2] },
  hard: { torch: 10, hp: 24, food: 2, boss: 58, dmg: 1, dark: 3, ink: [0, 0, 1] },
};

// 時間の決まり：新しい区画を開くと松明欄を塗る数、階段を降りたときに戻る松明（最大の割合）、階段での体力回復
const RULE = {
  unfoldTorch: 1,   // 新しい区画を開くと松明欄を1つ塗る
  torchCarry: .5,   // 2階へ降りたとき、残りの松明に最大の半分を足す（使い切っていると苦しい）
  bossFull: 1,      // 最後の階（ボス）へ降りたときは松明が満タンに戻り、
  bossTorch: 10,    // さらに欄が10増える（長いボス戦のぶん）
  stairsHeal: 0,    // 階段では体力は戻らない（回復は焚き火・薬草・薬で）
  shadeHit: .5,     // 影につかまると、体力の半分か最大の50%の多いほうを失う
  shadeAcc: 1,      // 影は追うほど速くなる（1手番目2マス、2手番目3マス…）
  darkDrain: 1,     // 最後の階より上で松明が尽きているあいだ、毎手番 体力 −1（難易度の dark で上書き）
  bossInk: [0, 1, 1], // 書記の攻撃に足すインク（出目1-2/3-4/5-6）。インクは鎧を通り、少なくとも1しみ込む
  inkpot: 1,        // 書記の第3段階でインク壺が出る。壊すと松明の減りと主のインクが止まる
  enrageAt: 11,     // 主が起きて11手番で激昂（鎧が剥がれ、攻撃+1）。ボス戦が長引きすぎないように
  weaponCap: 9,     // 武器の合計の上限
  miracleFloor: 1,  // 奇跡の「武器+1」はその階だけ
  // 点：寄り道で稼ぐより、時間内に抜けるほうが報われる
  turnPar: 40, turnScore: 0, turnCap: 20,
  effTurns: 21, effSlack: 4, effExplore0: .75, effExplore: .9, effBonus: 250,  // 「早く広く」：21手番以内に地図の90%で満額 +250。25手番・75%で0へ（連続）
  torchScore: 0, exploreScore: 10, killScore: 2, silverWin: .3,
};

G.ScrawlData = { RULE, FLOOR_LV, SECTORS, FACE, ECHO, FOES, FOE_BY_LV, POTIONS, POT_COLORS, SHOP, CHEST, REMAINS, SCRATCH, BLESS, OMEN, DIFF };
})(typeof window !== 'undefined' ? window : globalThis);
