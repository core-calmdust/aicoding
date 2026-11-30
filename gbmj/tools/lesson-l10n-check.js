// 国標麻将のルールコース（lesson-data.js RULES・CATS）の訳の検査：node gbmj/tools/lesson-l10n-check.js [lang…]
// 重ね書き gbmj/lesson-l10n/rules-<lang>.js（12言語）を lesson-data.js の l10n と同じ graft で重ね、英語の文の葉ごとに
//   ・14言語すべてに文がある（ja・en は lesson-data.js、ほかは重ね書き）。重ね書きに、英語にない葉（場所のずれ）がない
//   ・数字（牌の［…］の外）が英語と同じ（並べ替えて比べる）、牌の［…］の中身（5m など）が英語と同じ
//   ・英語の文にある番の名前（FANS の英語名）が、その言語の番の名前で入っている（zh は fan.js の簡体字、zh-TW・ko は i18n.js の FAN、ほかは英語名）
//   ・長さの目安：英語の 1.45 倍を超えたら注意（中・日・韓は数えない）
// を確かめる。drills-<lang>.js（gen-lessons.js が作る）があれば、その数字と牌も同じように見る（ないのはかまわない）。
const fs = require('fs'), path = require('path');
global.window = global; global.navigator = { languages: ['en'] }; global.localStorage = { getItem: () => null };
const GBFan = require('../fan.js'); global.GBFan = GBFan;
global.document = { readyState: 'complete' };
require('../i18n.js');
delete global.document;
require('../lesson-data.js');
try { require('../lesson-drills.js'); } catch (e) { }
const D = window.GBLessonData, I18N = window.I18N;
const LANGS = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
const want = process.argv.slice(2).length ? process.argv.slice(2) : LANGS;
const dir = path.join(__dirname, '..', 'lesson-l10n');
let bad = 0, warn = 0;
const ng = (...a) => { bad++; console.log('NG', ...a); };
const isTx = o => o && typeof o === 'object' && typeof o.en === 'string';
// 文の葉：[場所, 文の物]
function leaves(o, p, out, skip) {
  if (isTx(o)) { out.push([p, o]); return out; }
  if (Array.isArray(o)) o.forEach((x, i) => leaves(x, p + '.' + i, out, skip));
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (skip.includes(k)) continue; leaves(o[k], p + '.' + k, out, skip); }
  return out;
}
const SKIP = ['pos', 'at', 'ok', 'k', 'on', 'ans', 'id', 'kind', 'cat', 'end', 'coach'];
const ruleLeaves = () => {
  const out = [];
  for (const L of D.RULES) leaves({ title: L.title, point: L.point, stages: L.stages }, L.id, out, SKIP);
  for (const c of D.CATS) { leaves(c.name, '_cats.' + c.id + '.name', out, []); leaves(c.desc, '_cats.' + c.id + '.desc', out, []); }
  return out;
};
// 重ね書きの葉（文字列）の場所
function mLeaves(m, p, out) { if (typeof m === 'string') out.push(p); else if (m && typeof m === 'object') for (const k of Object.keys(m)) mLeaves(m[k], p + '.' + k, out); return out; }
// 数字と牌
const TILE = /[［\[]([0-9mpsESWNPFC ]+)[］\]]/g;
const tiles = s => (String(s).match(TILE) || []).map(x => x.slice(1, -1).trim()).sort().join('|');
const nums = s => (String(s).replace(TILE, ' ').match(/\d+/g) || []).sort().join(',');
// 番の名前
const FN = [];
for (let i = 1; i < GBFan.FANS.length; i++) FN.push({ id: i, en: GBFan.FANS[i][3] });
FN.sort((a, b) => b.en.length - a.en.length);
const fanIn = s => { const ids = []; let x = String(s); for (const f of FN) { const re = new RegExp('(^|[^A-Za-z])' + f.en.replace(/[-/]/g, '\\$&') + '(?![A-Za-z])', 'g'); if (re.test(x)) { ids.push(f.id); x = x.replace(re, '$1#'); } } return ids; };
const noFan = s => { let x = String(s); for (const f of FN) x = x.split(f.en).join(' '); return x; };
const fanName = (lang, id) => lang === 'zh' ? GBFan.FANS[id][2] : (I18N.FAN[lang] && I18N.FAN[lang][id]) || GBFan.FANS[id][3];
const CJK = ['ja', 'zh', 'zh-TW', 'ko'];
// 番の名前でなく、ボタンの名前として出てくるところ（その言語のボタンの言葉で書く）
const ALLOW = { 'g13.stages.0.steps.4.say': [67] };

const base = ruleLeaves();
for (const [p, o] of base) if (!o.ja || !o.en) ng('ja/en', p);
for (const lang of want) {
  const f = path.join(dir, 'rules-' + lang + '.js');
  if (!fs.existsSync(f)) { ng(lang, 'ファイルなし', path.relative(process.cwd(), f)); continue; }
  require(f);
  const M = window.GBLessonL10N && window.GBLessonL10N[lang];
  if (!M) { ng(lang, 'GBLessonL10N に登録なし'); continue; }
  // 英語にない場所
  const known = new Set(base.map(x => x[0]));
  const extra = [];
  for (const id of Object.keys(M)) if (D.RULES.some(L => L.id === id) || id === '_cats') for (const p of mLeaves(M[id], id, [])) if (!known.has(p)) extra.push(p);
  if (extra.length) ng(lang, '英語にない場所:', extra.slice(0, 8).join(' '), extra.length > 8 ? '…' + extra.length : '');
  D.applyL10n(lang);
  let n = 0, miss = [];
  for (const [p, o] of base) {
    const s = o[lang];
    if (typeof s !== 'string' || !s.trim()) { miss.push(p); continue; }
    n++;
    if (s === o.en && /[a-z]{4}/.test(noFan(s)) && !['es', 'fr', 'de', 'pt', 'tr', 'id'].includes(lang)) { warn++; console.log('注意', lang, p, '英語のまま'); }
    if (nums(s) !== nums(o.en)) ng(lang, p, '数字', '[' + nums(o.en) + '] → [' + nums(s) + ']', '|', s);
    if (tiles(s) !== tiles(o.en)) ng(lang, p, '牌', '[' + tiles(o.en) + '] → [' + tiles(s) + ']', '|', s);
    for (const id of fanIn(o.en)) { if ((ALLOW[p] || []).includes(id)) continue; const nm = fanName(lang, id); if (!s.includes(nm)) ng(lang, p, '番の名前がない:', nm, '(' + GBFan.FANS[id][3] + ')', '|', s); }
    if (!CJK.includes(lang) && s.length > Math.max(24, o.en.length * 1.45)) { warn++; console.log('注意', lang, p, '長い', s.length + '/' + o.en.length); }
    if (s.length > 260) ng(lang, p, '長すぎる', s.length);
  }
  if (miss.length) ng(lang, '訳がない', miss.length + '件:', miss.slice(0, 6).join(' '));
  // レッスン（drills-<lang>.js）：あれば数字と牌だけ（基準は lesson-l10n-quality-db.js の drillCheck）
  const { drillCheck } = require('./lesson-l10n-quality-db.js'), QL = require('./lesson-l10n-quality.js');
  const fd = path.join(dir, 'drills-' + lang + '.js');
  let nd = 0;
  if (fs.existsSync(fd)) {
    require(fd); D.applyL10n(lang);
    for (const L of D.lessons()) for (const [p, o] of leaves({ title: L.title, point: L.point, stages: L.stages }, L.id, [], SKIP)) {
      const s = o[lang]; if (typeof s !== 'string') continue; nd++;
      if (L.cat === 'plan' || L.cat === 'eff') { const E = QL.tokens(o.en, 'en'), T = QL.tokens(s, lang);   // 番の狙い方・手の進め方は lesson-l10n-quality.js の基準（向聴数の言い方をそろえ、牌と数は集合で）
        if (!QL.numsOk(o.en, E, T) || !QL.eq(E.sh, T.sh)) ng(lang, p, '数字', '[' + [...E.nums, ...E.sh] + '] → [' + [...T.nums, ...T.sh] + ']', '|', s);
        if (!QL.eq(E.tiles, T.tiles)) ng(lang, p, '牌', '[' + [...E.tiles] + '] → [' + [...T.tiles] + ']', '|', s); continue; }
      for (const e of drillCheck(o.en, s, lang)) ng(lang, p, e, '|', s);   // 練習問題は lesson-l10n-quality-db.js と同じ基準（英語の分け方 123m / 456m・風の E も牌、数え方の 1〜4・8 は足してよい）
    }
  }
  console.log(lang.padEnd(6), 'ルールコース', n + ' / ' + base.length, fs.existsSync(fd) ? 'レッスン ' + nd : '(drills なし)');
}
console.log(bad ? 'NG ' + bad : 'すべてOK', warn ? '（注意 ' + warn + '）' : '');
process.exit(bad ? 1 : 0);
