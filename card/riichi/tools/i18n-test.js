// 麻雀（riichi/）の言語ファイル riichi/i18n/<lang>.js の検査：riichi で出す文言（card/mahjong/i18n.js の S から雀華だけの JANKA_ONLY を除いたもの）・
// 役の名前・役の説明（yakudesc.js）・オンラインのロビー（online.js の TX の英語と EMO）・段位の名前（rank.js）が12言語そろっているか、{変数} が英語と同じか。
// 役の名前はレッスン（card/mahjong/lesson-l10n/<lang>.js の yaku 表）とも突き合わせる（大文字小文字は問わない。三元牌は画面の「Yakuhai: 」などの前置きを外して比べてよい）。
// node riichi/tools/i18n-test.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
global.window = global; window.JANKA_CLASSIC = true;
global.localStorage = { getItem: () => null, setItem() {} }; global.document = { readyState: 'complete', documentElement: {} };
require(path.join(ROOT, 'card/mahjong/i18n.js'));
require(path.join(ROOT, 'card/mahjong/yakudesc.js'));
require(path.join(ROOT, 'card/mahjong/rank.js'));
const ol = fs.readFileSync(path.join(ROOT, 'card/mahjong/online.js'), 'utf8'), OLK = new Set();
{ const re = /TX\(\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*\)/g; let m; while ((m = re.exec(ol))) OLK.add(m[2].replace(/\\'/g, "'")); }
{ const m = ol.match(/const EMO = (\[[^\n]*\]);/); for (const [, e] of eval(m[1])) OLK.add(e); }
const ex = new Set(I18N.JANKA_ONLY), KEYS = Object.keys(I18N.S.en).filter(k => !ex.has(k));
const vars = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
const tags = s => (String(s).match(/<\/?\w+>/g) || []).length;
let bad = 0;
for (const code of I18N.CODES) {
  if (code === 'ja' || code === 'en') continue;
  const f = path.join(ROOT, 'card/riichi/i18n', code + '.js');
  if (!fs.existsSync(f)) { console.log(code, 'ファイルなし'); bad++; continue; }
  require(f);
  const S = I18N.S[code] || {}, Y = I18N.YAKU[code] || {}, D = I18N.YDESC[code] || {}, O = I18N.OL[code] || {}, err = [];
  const miss = KEYS.filter(k => S[k] == null); if (miss.length) err.push('なし:' + miss.join(','));
  const extra = Object.keys(S).filter(k => !KEYS.includes(k)); if (extra.length) err.push('余分:' + extra.join(','));
  for (const k of KEYS) { const e = I18N.S.en[k], v = S[k]; if (v == null) continue;
    if (Array.isArray(e)) { if (!Array.isArray(v) || v.length !== e.length) err.push('配列:' + k); }
    else if (typeof e === 'object') { for (const x in e) if (!v[x]) err.push('項目:' + k + '.' + x); }
    else if (vars(v) !== vars(e)) err.push('変数:' + k);
    else if (tags(v) !== tags(e)) err.push('タグ:' + k); }
  const ym = Object.keys(I18N.YAKU.en).filter(k => !Y[k]); if (ym.length) err.push('役なし:' + ym.join(','));
  const dm = Object.keys(YAKU_DESC.en).filter(k => !D[k]); if (dm.length) err.push('説明なし:' + dm.join(','));
  const om = [...OLK].filter(k => !O[k]); if (om.length) err.push('ロビーなし:' + om.join(' | '));
  const oe = Object.keys(O).filter(k => !OLK.has(k)); if (oe.length) err.push('ロビー余分:' + oe.join(' | '));
  { let LY = null; global.MJLessonL10n = window.MJLessonL10n = { add: (x, d) => { LY = d.yaku; } };
    const lf = path.join(ROOT, 'card/mahjong/lesson-l10n', code + '.js');
    if (fs.existsSync(lf)) { delete require.cache[lf]; require(lf); }
    const eq = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
    const yd = LY ? Object.keys(LY).filter(k => Y[k] && !eq(Y[k], LY[k]) && !(/^(haku|hatsu|chun)$/.test(k) && eq(Y[k].replace(/^[^:：]+?\s*[:：]\s*/, ''), LY[k]))) : [];
    if (yd.length) err.push('役名がレッスンと違う:' + yd.map(k => k + '=' + Y[k] + '/' + LY[k]).join(',')); }
  const rm = MJRank.list.filter(r => !r.name[code]).map(r => r.name.en); if (rm.length) err.push('段位なし:' + rm.join(','));
  if (err.length) bad++;
  console.log(code.padEnd(6), err.length ? 'NG ' + err.join(' / ') : 'OK');
}
console.log(bad ? 'NG ' + bad : 'すべてOK');
process.exit(bad ? 1 : 0);
