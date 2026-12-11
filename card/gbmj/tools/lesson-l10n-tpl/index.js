// 国標麻将のレッスン（番の狙い方 p1〜p11・手の進め方 e1〜e5）の文を、ja・en 以外の12言語で作る関数。gen-lessons.js が X(キー, 引数…) で呼ぶ。
// 言語ごとのファイル <lang>.js は、同じキーの関数（または決まった文）を持つ。引数は盤の事実だけ（牌の名前 5m、番の番号、数、向聴数）。
// 番の名前は、ゲームと同じ表（gbmj/i18n.js の FAN、ない言語は fan.js の英語名・中国語名）を node で読む。
const path = require('path');
global.window = global.window || global;
if (!global.GBFan) global.GBFan = require('../../fan.js');
const ALL12 = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
const LANGS = process.env.GBLS_LANGS ? ALL12.filter(l => process.env.GBLS_LANGS.split(',').includes(l)) : ALL12;   // 試しに一部の言語だけ：GBLS_LANGS=zh,ru
// i18n.js をブラウザの代わりの最小限で読む（I18N.FAN と I18N.fan を使う）
function loadI18N() {
  if (global.I18N && global.I18N.FAN) return global.I18N;
  const keep = { document: global.document, navigator: global.navigator, localStorage: global.localStorage };
  global.document = global.document || { readyState: 'complete', write() {}, createElement: () => ({}), head: { appendChild() {} } };
  global.navigator = global.navigator || { languages: ['en'] };
  global.localStorage = global.localStorage || { getItem: () => null, setItem() {} };
  require('../../i18n.js');
  for (const l of ALL12) require(path.join('..', '..', 'i18n', l + '.js'));   // I18N.add で登録（FAN があれば使う）
  for (const k in keep) if (keep[k] === undefined) delete global[k];
  return global.I18N;
}
const I18N = loadI18N();
const fanName = l => id => { const F = I18N.FAN[l]; if (F && F[id]) return F[id]; const f = GBFan.FANS[id]; return l === 'zh' || (l === 'zh-TW' && !F) ? f[2] : f[3]; };
// 共通の道具：牌の書き方（中国語は［］で牌の絵、ほかは英語と同じ [ ]）
function kit(l) {
  const cjk = l === 'zh' || l === 'zh-TW';
  const o = cjk ? '［' : '[', c = cjk ? '］' : ']';
  return {
    F: fanName(l),
    t: x => o + x + c,                                   // [5m]
    tl: xs => o + xs.join(' ') + c,                      // [1m 2m 3m]
    ts: xs => xs.map(x => o + x + c).join(cjk ? '' : ' '),   // [3m] [6m]
    list: (xs, w, sep) => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(sep == null ? ', ' : sep) + w + xs[xs.length - 1],
    cap: s => s ? s[0].toUpperCase() + s.slice(1) : s,
    lc: s => s ? s[0].toLowerCase() + s.slice(1) : s,
  };
}
const T = {};
for (const l of LANGS) T[l] = require('./' + l + '.js')(kit(l));
module.exports = { LANGS, T, fanName, kit };
