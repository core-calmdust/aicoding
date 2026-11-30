// 繁體中文：zh.js の文を字ごとに繁体字（台湾の用字：筒子・么九・怎麼・「」）に直して使う。zh.js では么九を「幺」、怎么の「么」と書き分けている。番の名前は i18n.js の FAN['zh-TW']（K.F）で、直さない。
// zh.js に新しい字を足したら、ここにも足す（lesson-l10n-quality.js が簡体字の残りを見る）。
const PAIRS = '万萬与與东東两兩个個从從会會侧側凑湊几幾则則别別办辦单單却卻厉厲双雙变變后後吗嗎听聽国國复複够夠实實对對将將带帶庄莊开開张張强強当當总總戏戲损損换換摆擺数數断斷无無时時杠槓条條来來标標样樣没沒游遊点點现現画畫确確种種组組细細经經结結给給继繼续續罚罰规規计計认認让讓记記试試话話课課谁誰负負赔賠赛賽轮輪较較边邊过過还還这這进進连連选選递遞里裡钓釣错錯门門间間顺順题題颠顛风風饼筒齐齊龙龍着著减減幺么么麼';
const M = {}; for (let i = 0; i < PAIRS.length; i += 2) M[PAIRS[i]] = PAIRS[i + 1];
const conv = s => s.replace(/[一-鿿]/g, c => M[c] || c).replace(/“/g, '「').replace(/”/g, '」');
module.exports = K => require('./zh.js')(K, conv);
module.exports.conv = conv;
module.exports.SIMP = Object.keys(M).filter(c => c !== '么').join('');   // 么は繁体字でも使う（么九刻）
