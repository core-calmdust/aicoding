// 段位戦 (ranked play, ユーザー 2026-11-14): the ladder after 麻雀天聖's 段位戦 — 見習い, 10級 … 1級, 初段 … 十段, then titles that
// grow grander rank by rank, up to 雀神. In the kyu ranks points only add up: 1st/2nd/3rd/4th = 8/2/1/0 in an East game,
// 16/4/2/0 in an East-South game. From 初段 (2026-11-16, ユーザー「段まで行くとレートの＋−もついて降級もするように」) 3rd and 4th lose
// points — more the higher the rank — and a rank can be lost; never below 初段 (FLOOR). Every second rank gives a reward character (the summer series, not in the gacha).
(function (root) {
'use strict';
const L = (ja, en) => ({ ja, en });
// [points needed, name, tier]  tier: the look of the badge — kyu bronze · dan silver · dan2 gold · t1 crimson · t2 violet · t3 rainbow
const RAW = [
  [0, L('見習い', 'Apprentice'), 'kyu'],
  [1, L('10級', '10 Kyu'), 'kyu'], [5, L('9級', '9 Kyu'), 'kyu'], [10, L('8級', '8 Kyu'), 'kyu'], [20, L('7級', '7 Kyu'), 'kyu'],
  [30, L('6級', '6 Kyu'), 'kyu'], [40, L('5級', '5 Kyu'), 'kyu'], [50, L('4級', '4 Kyu'), 'kyu'], [60, L('3級', '3 Kyu'), 'kyu'],
  [80, L('2級', '2 Kyu'), 'kyu'], [100, L('1級', '1 Kyu'), 'kyu'],
  [120, L('初段', '1 Dan'), 'dan'], [140, L('二段', '2 Dan'), 'dan'], [170, L('三段', '3 Dan'), 'dan'], [200, L('四段', '4 Dan'), 'dan'], [230, L('五段', '5 Dan'), 'dan'],
  [260, L('六段', '6 Dan'), 'dan2'], [300, L('七段', '7 Dan'), 'dan2'], [350, L('八段', '8 Dan'), 'dan2'], [400, L('九段', '9 Dan'), 'dan2'], [450, L('十段', '10 Dan'), 'dan2'],
  [500, L('名人', 'Master'), 't1'], [550, L('雀豪', 'Champion'), 't1'], [600, L('雀聖', 'Saint'), 't1'], [650, L('雀帝', 'Emperor'), 't1'],
  [700, L('覇王', 'Overlord'), 't2'], [750, L('龍姫', 'Dragon Princess'), 't2'], [810, L('鳳凰', 'Phoenix'), 't2'],
  [870, L('天華', 'Heavenly Bloom'), 't3'], [930, L('天后', 'Celestial Empress'), 't3'], [1000, L('雀神', 'Goddess of Mahjong'), 't3'],
];
// the names in the other 12 languages (2026-11-30, card/riichi/ in 14 languages; the Atlas' card reads them too):
// [見習い, N級, N段 (1 = 初段), 名人 … 雀神 (the ten titles)]
const T12 = {
  zh: ['见习', n => n + '级', n => (['初', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n - 1]) + '段', ['名人', '雀豪', '雀圣', '雀帝', '霸王', '龙姬', '凤凰', '天华', '天后', '雀神']],
  'zh-TW': ['見習', n => n + '級', n => (['初', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n - 1]) + '段', ['名人', '雀豪', '雀聖', '雀帝', '霸王', '龍姬', '鳳凰', '天華', '天后', '雀神']],
  ko: ['견습', n => n + '급', n => n === 1 ? '초단' : n + '단', ['명인', '작호', '작성', '작제', '패왕', '용희', '봉황', '천화', '천후', '작신']],
  es: ['Aprendiz', n => n + ' kyu', n => n + ' dan', ['Maestro', 'Campeón', 'Santo', 'Emperador', 'Señor supremo', 'Princesa dragón', 'Fénix', 'Flor celestial', 'Emperatriz celestial', 'Diosa del mahjong']],
  fr: ['Apprenti', n => n + ' kyu', n => n + ' dan', ['Maître', 'Champion', 'Saint', 'Empereur', 'Suzerain', 'Princesse dragon', 'Phénix', 'Fleur céleste', 'Impératrice céleste', 'Déesse du mahjong']],
  pt: ['Aprendiz', n => n + ' kyu', n => n + ' dan', ['Mestre', 'Campeão', 'Santo', 'Imperador', 'Soberano', 'Princesa dragão', 'Fênix', 'Flor celestial', 'Imperatriz celestial', 'Deusa do mahjong']],
  de: ['Lehrling', n => n + '. Kyu', n => n + '. Dan', ['Meister', 'Champion', 'Heiliger', 'Kaiser', 'Gebieter', 'Drachenprinzessin', 'Phönix', 'Himmelsblüte', 'Himmelskaiserin', 'Göttin des Mahjong']],
  ru: ['Ученик', n => n + ' кю', n => n + ' дан', ['Мастер', 'Чемпион', 'Святой', 'Император', 'Владыка', 'Принцесса-дракон', 'Феникс', 'Небесный цветок', 'Небесная императрица', 'Богиня маджонга']],
  tr: ['Çırak', n => n + '. kyu', n => n + '. dan', ['Usta', 'Şampiyon', 'Ermiş', 'İmparator', 'Hükümdar', 'Ejder Prenses', 'Anka', 'Göksel Çiçek', 'Göksel İmparatoriçe', 'Mahjong Tanrıçası']],
  id: ['Murid', n => 'Kyu ' + n, n => 'Dan ' + n, ['Master', 'Juara', 'Bijak', 'Kaisar', 'Penguasa', 'Putri Naga', 'Phoenix', 'Bunga Surgawi', 'Permaisuri Surgawi', 'Dewi Mahjong']],
  hi: ['शिष्य', n => n + ' क्यू', n => n + ' डान', ['उस्ताद', 'चैंपियन', 'संत', 'सम्राट', 'अधिपति', 'ड्रैगन राजकुमारी', 'फ़ीनिक्स', 'स्वर्गिक पुष्प', 'स्वर्गिक साम्राज्ञी', 'माहजोंग की देवी']],
  ar: ['متدرّب', n => 'كيو ' + n, n => 'دان ' + n, ['أستاذ', 'بطل', 'حكيم', 'إمبراطور', 'السيّد الأعلى', 'أميرة التنين', 'العنقاء', 'زهرة السماء', 'إمبراطورة السماء', 'إلهة الماجونغ']],
};
RAW.forEach(([, nm], i) => { for (const l in T12) { const [ap, kyu, dan, ti] = T12[l]; nm[l] = i === 0 ? ap : i <= 10 ? kyu(11 - i) : i <= 20 ? dan(i - 10) : ti[i - 21]; } });
// the reward characters (chars.js marks them with .reward = the rank's index)
const REWARD = { 2: 'nagisa', 4: 'karin', 6: 'hatsuyuki', 8: 'natsume', 10: 'homura', 12: 'kaoru', 14: 'mio', 16: 'kasumi',
  18: 'yuhi', 20: 'aoi', 22: 'shirayuri', 24: 'yugiri', 26: 'ginka', 28: 'renge', 30: 'ajisai' };
const LIST = RAW.map(([pt, name, tier], i) => ({ i, pt, name, tier, reward: REWARD[i] || null }));
const POINTS = { east: [8, 2, 1, 0], south: [16, 4, 2, 0] };
// [1st, 2nd, 3rd, 4th] in an East game from 初段 by the badge's tier (an East-South game: ×2)
// (2026-11-16, ユーザー「減点がきつい。段位が上がって楽しいを土台に」) small losses: even with every place equally often the points still climb
const DAN = { dan: [8, 3, 0, -2], dan2: [8, 3, -1, -3], t1: [8, 3, -1, -4], t2: [8, 3, -2, -5], t3: [8, 3, -2, -6] };
const FLOOR = 120;   // 初段
function table(pt, len) { const r = at(pt), m = len === 'south' ? 2 : 1; return DAN[r.tier] ? DAN[r.tier].map(v => v * m) : POINTS[len]; }
// the points a place earns now (pt: before the game) and the new total (never below 初段 once reached)
function apply(pt, len, place) { const g = table(pt, len)[place]; let np = pt + g; if (pt >= FLOOR) np = Math.max(FLOOR, np); return { gain: np - pt, pt: np }; }
function at(pt) { let r = LIST[0]; for (const x of LIST) if (pt >= x.pt) r = x; return r; }
function next(pt) { return LIST.find(x => x.pt > pt) || null; }
// (2026-11-14, ユーザー: not the same level over and over — fine steps): a fractional level 0〜4 that climbs with every point:
// 見習い 0 → 1級 1.3 → 五段 2.3 → 十段 3.3 → 雀神 4 (straight lines between). ai.js rolls between the two whole levels.
// (2026-11-15, ユーザー: 見習い is just right, but the climb from there was too steep) a gentler slope: 1級 0.6 → 五段 1.5 → 十段 2.6
const CURVE = [[0, 0], [100, 0.6], [230, 1.5], [450, 2.6], [1000, 4]];
function botLv(pt) { for (let k = 1; k < CURVE.length; k++) { const [x0, y0] = CURVE[k - 1], [x1, y1] = CURVE[k]; if (pt <= x1) return +(y0 + (y1 - y0) * Math.max(0, pt - x0) / (x1 - x0)).toFixed(3); } return 4; }
// the strength as shown: the nearest level's name and the exact value
function botName(pt, lvNames) { const v = botLv(pt); return `${lvNames[Math.max(0, Math.min(4, Math.floor(v + .0001)))]} Lv${v.toFixed(1)}`; }
root.MJRank = { list: LIST, at, next, botLv, botName, POINTS, REWARD, table, apply, FLOOR };
})(window);
