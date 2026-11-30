// 国標麻将のレッスン（練習問題）の12言語の文の検査：node gbmj/tools/lesson-l10n-quality.js（lesson-quality.js からも呼ぶ）
// gbmj/lesson-l10n/drills-<lang>.js（gen-lessons.js が書く重ね書き）を lesson-drills.js と並べて見る。
//  ・番の狙い方（plan）・手の進め方（eff）は、すべての文の葉が12言語にある（ほかのレッスンはない葉は英語で出るので見ない）。
//  ・ある葉はどれも：牌の名前（5m・［E］）と数が英語の文と同じ（向聴数の言い方は「SH1」などにそろえてから比べる）。
//  ・ほかの言語の文に日本語（かな・漢字）が残っていない（中国語はかなだけ、繁体字は簡体字も）。英語の単語が残っていない（番の名前・牌の名前は除く）。
//  ・長さ：中国語は150字・韓国語は200字まで、ほかは英語の1.6倍（短い文は＋40字）まで。英語の1.3倍を超える文の数も出す（目安）。
global.window = global;
const path = require('path');
if (!global.GBFan) global.GBFan = require('../fan.js');
const TPL = require('./lesson-l10n-tpl/index.js');
const DIR = process.env.GBLS_DIR || path.join(__dirname, '..');   // 試しに作った /tmp/gbls-dev を見るとき：GBLS_DIR=/tmp/gbls-dev
const LANGS = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
const isText = o => o && typeof o === 'object' && !Array.isArray(o) && typeof o.ja === 'string' && typeof o.en === 'string';
// 向聴数の言い方 → SHn（英語・各言語）
const SHRX = {
  en: [/\b(one|two|three|four) away from ready\b/g, /\((\d)-shanten\)/g, /"(\d)-shanten"/g],
  zh: [/([一两二三四])向听/g], 'zh-TW': [/([一兩二三四])向聽/g], ko: [/(\d)샹텐/g], es: [/a (\d) de estar lista/g], fr: [/à (\d) tuiles? d'être prêt/g], de: [/noch (\d) bis bereit/g],
  pt: [/a (\d) de ficar pronto/g], ru: [/в (\d) шаг(?:е|ах) от готовности/g], tr: [/hazır olmaya (\d) taş/g], ar: [/على بُعد (\d) من الجاهزية/g], hi: [/तैयार होने से (\d) दूर/g], id: [/(\d) lagi menuju siap/g],
};
const SHTERM = /[«"„“「（(]?(\d)-(?:shanten|Shanten|шантен|شانتن|शांटेन)[»"“”」）)]?/g;
const WORDN = { one: 1, two: 2, three: 3, four: 4, '一': 1, '两': 2, '兩': 2, '二': 2, '三': 3, '四': 4 };
function tokens(s, l) {
  const tiles = new Set(), nums = [], sh = new Set();
  // 牌：［…］・[…] の中の 5m や E、かっこの外の 5m
  s = s.replace(/[［\[]([^］\]]+)[］\]]/g, (m, g) => { for (const x of g.trim().split(/\s+/)) if (/^[1-9][mps]$|^[ESWNPFC]$/.test(x)) tiles.add(x); return ' '; });
  s = s.replace(/(?<![A-Za-z0-9])([1-9][mps])(?![A-Za-z])/g, (m, x) => { tiles.add(x); return ' '; });
  for (const rx of (SHRX[l] || []).concat(l === 'en' ? [] : [SHTERM])) s = s.replace(rx, (m, d) => { sh.add('SH' + (WORDN[d] || d)); return ' '; });
  if (l === 'en') s = s.replace(/\b(\d)-shanten\b/g, (m, d) => { sh.add('SH' + d); return ' '; });
  if (l !== 'en') s = s.replace(SHTERM, (m, d) => { sh.add('SH' + d); return ' '; });
  s = s.replace(/\d+/g, m => { nums.push(+m); return ' '; });
  return { tiles, nums: new Set(nums), sh, rest: s };
}
const eq = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const fanNames = {}; for (const l of LANGS) { const F = TPL.fanName(l); fanNames[l] = GBFan.FANS.slice(1).map(f => F(f[0])).filter(Boolean).sort((a, b) => b.length - a.length); }
const EN_WORDS = /(?<!\p{L})(the|your|you're|you'd|tiles?|ready|cutting|which|with|from|only|wait|waits|drops|keeps|would|away|discard|cut|pairs?|run|runs|helpful|winning)(?!\p{L})/iu;
const ENNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, single: 1, lone: 1, both: 2, either: 2, third: 3, fourth: 4, pair: 2, pairs: 2, pung: 3, pungs: 3, chow: 3, chows: 3, run: 3, runs: 3, kind: 1, kinds: 2, set: 3, sets: 4, 'a': 1, an: 1, another: 1 };
const LATIN = new Set(['es', 'fr', 'de', 'pt', 'tr', 'id']);
const ZHTW = (() => { try { return require('./lesson-l10n-tpl/zh-TW.js').conv; } catch (e) { return null; } })();
module.exports = function check(LS, ng) {
  let n = 0, long13 = 0, nl = 0; const per = {};
  for (const l of LANGS) {
    const file = path.join(DIR, 'lesson-l10n', 'drills-' + l + '.js');
    try { require(file); } catch (e) { ng('l10n', l, 'no overlay file ' + path.relative(process.cwd(), file)); continue; }
    const O = (window.GBLessonL10N || {})[l] || {};
    for (const L of LS) {
      const need = L.cat === 'plan' || L.cat === 'eff';
      const walk = (o, m, where) => {
        if (isText(o)) {
          if (typeof m !== 'string' || !m) { if (need) ng(L.id, where, l + ': missing'); return; }
          n++; per[l] = (per[l] || 0) + 1;
          const E = tokens(o.en, 'en'), T = tokens(m, l), at = where + ' ' + l;
          if (!eq(E.tiles, T.tiles)) ng(L.id, at, 'tiles differ: ' + [...E.tiles].join(' ') + ' / ' + [...T.tiles].join(' ') + ' :: ' + m.slice(0, 70));
          const enx = new Set([...E.nums].concat((o.en.toLowerCase().match(/[a-z']+/g) || []).map(w => ENNUM[w]).filter(Boolean)));
          if ([...E.nums].some(x => !T.nums.has(x)) || [...T.nums].some(x => !enx.has(x) && x > 4)) ng(L.id, at, 'numbers differ: ' + [...E.nums].join(' ') + ' / ' + [...T.nums].join(' ') + ' :: ' + m.slice(0, 70));
          if (!eq(E.sh, T.sh)) ng(L.id, at, 'shanten differs: ' + [...E.sh].join(' ') + ' / ' + [...T.sh].join(' ') + ' :: ' + m.slice(0, 70));
          let r = T.rest; for (const f of fanNames[l]) r = r.split(f).join(' ');
          if (l === 'zh' || l === 'zh-TW') { if (/[぀-ヿ]/.test(r)) ng(L.id, at, 'kana left: ' + m.slice(0, 60)); }
          else if (/[぀-ヿ一-鿿]/.test(r)) ng(L.id, at, 'Japanese/Chinese left: ' + m.slice(0, 60));
          if (l === 'zh-TW' && ZHTW && ZHTW(r) !== r) ng(L.id, at, 'simplified characters left: ' + m.slice(0, 60));
          if (!LATIN.has(l)) { const w = r.match(/[A-Za-z]{2,}/); if (w) ng(L.id, at, 'Latin word left (' + w[0] + '): ' + m.slice(0, 60)); }
          else { const w = r.match(EN_WORDS); if (w) ng(L.id, at, 'English word left (' + w[0] + '): ' + m.slice(0, 60)); }
          const cjk = l === 'zh' || l === 'zh-TW' || l === 'ko', len = m.replace(/[［\[][^］\]]*[］\]]/g, 'XX').length, enLen = o.en.replace(/\[[^\]]*\]/g, 'XX').length;
          if (cjk ? len > (l === 'ko' ? 200 : 150) : len > Math.max(1.6 * enLen, enLen + 40)) ng(L.id, at, 'too long ' + len + ' (en ' + enLen + '): ' + m.slice(0, 60));
          if (!cjk && len > 1.3 * enLen + 5) long13++;
          if (!cjk) nl++;
          return;
        }
        if (Array.isArray(o)) { o.forEach((y, k) => walk(y, m && m[k], where)); return; }
        if (o && typeof o === 'object') for (const k in o) walk(o[k], m && m[k], k === 'stages' ? where : /^\d+$/.test(k) ? where : where + '.' + k);
      };
      const m = O[L.id];
      if (!m && need) { ng(L.id, '-', l + ': lesson missing in overlay'); continue; }
      L.stages.forEach((st, si) => walk(st, m && m.stages && m.stages[si], 'stage' + si));
      walk(L.title, m && m.title, 'title'); walk(L.point, m && m.point, 'point');
    }
  }
  console.log('l10n:', n, 'texts in', Object.keys(per).length, 'languages;', long13, 'of', nl, 'non-CJK texts are over 1.3x the English (guide only)');
};
if (require.main === module) {
  require(path.join(DIR, 'lesson-drills.js')); let bad = 0;
  module.exports(window.GBLessonDrills, (id, i, msg) => { bad++; if (bad <= 200) console.log('NG', id, i, msg); });
  console.log(bad ? bad + ' NG' : 'OK');
  process.exit(bad ? 1 : 0);
}
