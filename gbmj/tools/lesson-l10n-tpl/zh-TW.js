// 繁體中文：簡体字の文（zh.js）を字ごとに繁体字へ（台湾の用字：筒子・「」）。番の名前は i18n.js の FAN['zh-TW']（そのまま）。
// 么（十三么・幺九刻）と和・干は変えない。新しい字を zh.js に足したら、ここにも足す（lesson-l10n-quality.js が簡体字の残りを見る）。
const PAIRS = '万萬与與东東两兩个個为為们們价價会會体體余餘准準凑湊几幾别別单單却卻厉厲变變叠疊后後吗嗎听聽国國复複头頭宝寶宽寬对對将將庄莊开開张張当當种種时時条條来來标標样樣决決没沒点點犹猶现現离離窍竅简簡类類组組经經虽雖让讓诀訣话話该該语語说說谁誰贵貴较較边邊过過还還这這进進远遠连連选選门門问問间間随隨难難顺順题題风風齐齊龙龍亏虧从從够夠属屬换換数數断斷着著里裡钓釣错錯饼筒关關于於';
const M = {}; for (let i = 0; i < PAIRS.length; i += 2) M[PAIRS[i]] = PAIRS[i + 1];
const conv = s => s.replace(/什么/g, '什麼').replace(/[一-鿿]/g, c => M[c] || c).replace(/“/g, '「').replace(/”/g, '」');
module.exports = K => {
  // 番の名前は変換しない：F の結果を印で囲んで、変換のあとで印を外す
  const F0 = K.F, K2 = Object.assign({}, K, { F: id => '\u0001' + F0(id) + '\u0002' });
  const L = require('./zh.js')(K2, s => { const parts = s.split(/(\u0001[^\u0002]*\u0002)/); return parts.map(p => p[0] === '\u0001' ? p.slice(1, -1) : conv(p)).join(''); });
  return L;
};
module.exports.conv = conv;
