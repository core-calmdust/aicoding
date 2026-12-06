/* Paper Abyss v4 — 内容のデータ（DOM なし。node のツールと共用）
   区画：5列×6行の手作りの紙片。1階＝区画4枚（2×2）。
   セルの記号：
     .  床        ^ 罠（罠の山札）   W 水路（移動2）   p 薬瓶   $ 銀貨   h 薬草
     c  宝箱（道具を2枚から1枚）  R 武器棚  G 鎧掛け（どちらも道具を2枚から1枚）
     k  鍵        L 燭台（松明の欄を2つ足す）   S・B 骨の山（骨の山札）   A 祭壇（月の山札を2枚から1枚）
     ?  何かある（探索の山札）   M 行商人   F 焚き火   E 入口   D 下り階段   1〜4 敵（強さ）  X 主
   壁：'H r c' はセル(c,r)の下の辺、'V r c' はセル(c,r)の右の辺。
   区画の外周の扉：左右の辺は 2・3行目、上下の辺は 2列目。そこは床にしておく。 */
(function (G) {
'use strict';
const SECTORS = {
  start: [
    { id: 's1', rows: ['.$.B.', 'L.^..', '...1.', '.W..h', 'F.?.p', 'E....'], walls: ['H 1 0', 'H 1 1', 'V 2 2', 'V 3 2'] },
    { id: 's2', rows: ['.?..$', '.1..^', '..W..', '.LWc.', '^....', 'E.h..'], walls: ['V 1 0', 'H 3 3', 'H 3 4'] },
  ],
  mid: [
    { id: 'm1', rows: ['SB...', '.c..2', '..^..', '..?L.', 'B.1..', '.A..$'], walls: ['V 0 1', 'V 1 1', 'H 2 3', 'H 2 4'] },
    { id: 'm2', rows: ['$..^.', '.W.k.', '.W.3.', '.?...', 'R..^p', '..h..'], walls: ['H 0 3', 'V 3 2', 'V 4 2'] },
    { id: 'm3', rows: ['.h...', '..M.^', 'p....', '...?.', '^.1.c', '.L..A'], walls: ['H 2 0', 'H 2 1', 'V 4 3', 'V 5 3'] },
    { id: 'm4', rows: ['..$.B', 'G.^..', '..2..', '.W.W.', 'c...?', '.?.h.'], walls: ['V 2 0', 'H 1 3', 'H 1 4'] },
  ],
  lair: [
    { id: 'b1', rows: ['L..GL', '.....', '..X..', '.^.^.', 'h...B', '.c..A'], walls: ['H 1 0', 'H 1 4'] },
    { id: 'b2', rows: ['RL..h', '.^.^.', '..X..', '.....', 'B.c..', 'A...L'], walls: ['H 3 0', 'H 3 4'] },
  ],
  stairs: [
    { id: 't1', rows: ['A..^D', '.3...', '..B..', '.c?L.', '..W..', '$2..p'], walls: ['V 0 3', 'H 1 2', 'H 1 3'] },
    { id: 't2', rows: ['D.$..', '...3.', '.^.A.', '..?..', 'h.W.S', 'L...c'], walls: ['V 1 0', 'H 2 1', 'H 2 2'] },
  ],
};

// 統合ダイスの面：目 → 紋章。進むのに使わなかった2個の紋章は「着いたマスの種類と合ったとき」だけ効く：
// ドクロ＝骨の山（2枚から選ぶ）／銀貨＝銀貨・宝（+2）／松明＝燭台・焚き火（+2）／盾＝敵・罠の傷−1／剣＝敵に+1傷／月＝祭壇（1枚多い）
const FACE = { 1: 'skull', 2: 'coin', 3: 'torch', 4: 'shield', 5: 'sword', 6: 'moon' };

// 敵：guard＝守り（この数以上の目で1傷）、hp＝体力の箱、atk＝毎回の攻撃、trait＝ひとこと特性
const FOES = {
  rat:    { lv: 1, guard: 2, hp: 2, atk: 1, loot: 2, art: 'rat' },
  goblin: { lv: 2, guard: 3, hp: 3, atk: 2, loot: 3, art: 'goblin', trait: 'steal' },   // 傷を与えると銀貨も1枚盗む
  bones:  { lv: 2, guard: 4, hp: 2, atk: 2, loot: 2, art: 'bones', trait: 'hollow' },   // 剣の紋章の追加の傷が効かない
  warden: { lv: 3, guard: 4, hp: 4, atk: 2, loot: 5, art: 'warden' },
  elder:  { lv: 4, guard: 5, hp: 5, atk: 3, loot: 8, art: 'elder' },
  shade:  { lv: 3, guard: 4, hp: 3, atk: 2, loot: 0, art: 'shade', trait: 'grave' },    // 亡骸を守る。倒すと遺品
  scribe: { lv: 5, guard: 4, hp: 18, atk: 2, loot: 0, art: 'scribe', boss: 1, cycle: [2, 2, 4] }, // 攻撃は 2→2→4 の繰り返し。半分で守り5
};
const FOE_BY_LV = { 1: ['rat'], 2: ['goblin', 'bones'], 3: ['warden'], 4: ['elder'] };

// 道具（卓に並べる。4枚まで）。tag：w＝武器棚から出る、a＝鎧掛けから出る
const GEAR = {
  blade:   { tag: 'w', price: 9 },  // 傷を与えた回は、さらに1傷
  hammer:  { tag: 'w', price: 9 },  // 5と6の目は2傷
  bow:     { tag: 'w', price: 7 },  // 初めて戦う敵に、先に1傷
  mail:    { tag: 'a', price: 9 },  // 敵から受ける傷 −1
  tower:   { tag: 'a', price: 7 },  // 盾の紋章は2傷ふせぐ
  gloves:  { tag: '', price: 6 },   // 銀貨の紋章は、戦いで必ず1傷
  lantern: { tag: '', price: 7 },   // 松明の紋章を残した手番は、松明が減らない
  charm:   { tag: '', price: 7 },   // ドクロの紋章は、戦いで必ず1傷
  ring:    { tag: '', price: 6 },   // 月の紋章は、戦いで+1傷
  boots:   { tag: '', price: 7 },   // 進む目 +1
  rope:    { tag: '', price: 5 },   // 水路を1歩で渡る。罠を踏まずに通り抜ける
  lens:    { tag: '', price: 6 },   // 宝・祭壇で1枚多くめくる
};
const GEAR_MAX = 4;

// 月のカード（祭壇で2枚から1枚選ぶ。月の紋章が合えば1枚多い）
const MOON = ['full', 'path', 'rain', 'edge', 'veil', 'chart', 'echo', 'tide'];
// full 体力+4／path 松明の欄+4／rain 銀貨+6／edge この階：月の目は+1傷／veil 影を一度しりぞける
// chart 残りの区画を開く／echo 振り直し+2／tide 体力の上限+2

// 探索の山札（? のマス。階ごとに切り直す）
const LOOT = ['purse', 'purse', 'coins', 'coins', 'vial', 'vial', 'stub', 'shard', 'bats', 'scrap'];
// purse 銀貨+4／coins 銀貨+2／vial 薬瓶／stub 松明の欄+3／shard 振り直し+1／bats 体力−1／scrap 区画を1つ開く
// 骨の山札（骨の山。危ないが実入りもある）
const BONE = ['bsilver', 'bsilver', 'curse', 'strike', 'bquill', 'bquill'];
// bsilver 銀貨+3／curse 松明−2／strike 体力−2／bquill 振り直し+1
// 罠の山札
const TRAP = ['spikes', 'spikes', 'dart', 'dart', 'pit', 'pit'];
const TRAPS = {
  spikes: { dmg: 2 },                 // 体力−2
  dart: { dmg: 1, torch: 1, dodge: 5 }, // 体力−1・松明−1。5以上の目を残していれば避ける
  pit: { dmg: 2, dodge: 4 },          // 体力−2。4以上の目を残していれば飛び越える
};

const RULE = {
  hp: 10, torch: [13, 13, 16], rerolls: 2, rerollMax: 3, potionMax: 3, potionHeal: 5,
  coin: 3, herb: 2, candle: 2, match: { coin: 2, torch: 2 }, // match＝紋章が合ったときのおまけ
  campHeal: 4, campTorch: 4, chestSilver: 4,
  shadeHit: 3, shadeSpeed: 2,
  shop: { potion: 5, oil: 4, oilTorch: 4, gearUp: 2 }, // 道具の値段は階ごとに +2
  boonHeal: 3,
  bossHalfGuard: 5,
  score: { floor: 20, kill: 3, silver: 1, boss: 60, torch: 1 },
};

G.AbyssData = { SECTORS, FACE, FOES, FOE_BY_LV, GEAR, GEAR_MAX, MOON, LOOT, BONE, TRAP, TRAPS, RULE };
})(typeof window !== 'undefined' ? window : globalThis);
