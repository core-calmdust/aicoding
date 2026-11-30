// 練習問題のレッスンのうち 点を数える（count）・待ちと8点（wait）・鳴きの判断（call）・点のやりとり（pay）の12言語の訳の検査。
//   node gbmj/tools/lesson-l10n-quality-db.js [フォルダ]   （既定は gbmj/。GBGEN_ONLY で作った /tmp/gbgen も見られる）
// ①どの言語にも全部の文がある ②数（牌の外の数字）が英語と同じ（英語にない数は 0〜4 の数え方と8点縛りの 8 だけ。アラビア語の 1・2 は単数・双数の語で書く） ③牌（［］[] の中と英語の 5m など）が英語と同じ
// ④長さ（牌は2字）：英語の1.5倍まで ⑤印（番の名前の目印）が残っていない ⑥zh-TW に簡体字が残っていない ⑦言語の文字が入っている
global.window = global;
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || path.join(__dirname, '..');
const L12 = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
const CATS = new Set(['count', 'wait', 'call', 'pay']);
let D = [], O = {};
if (require.main === module) { eval(fs.readFileSync(path.join(DIR, 'lesson-drills.js'), 'utf8'));
  for (const l of L12) eval(fs.readFileSync(path.join(DIR, 'lesson-l10n', 'drills-' + l + '.js'), 'utf8'));
  D = window.GBLessonDrills; O = window.GBLessonL10N || {}; }
const SIMP = require('./lesson-l10n-tpl/db/zh-TW.js').SIMP;
const SCRIPT = { zh: /[一-鿿]/, 'zh-TW': /[一-鿿]/, ko: /[가-힣]/, ru: /[а-яё]/i, ar: /[؀-ۿ]/, hi: /[ऀ-ॿ]/ };
const isTxt = v => v && typeof v === 'object' && typeof v.ja === 'string' && typeof v.en === 'string';
const TILE = /[［\[]([^\]］]*)[\]］]/g;
const types = tok => { const m = tok.match(/^(\d+)([mps])$/); if (m) return [...m[1]].map(d => d + m[2]); if (/^[ESWNPFC]+$/.test(tok)) return [...tok]; return []; };
function tilesOf(s, bare) {
  const out = new Set(); let m; TILE.lastIndex = 0;
  while ((m = TILE.exec(s))) for (const tok of m[1].split(/\s+/)) for (const x of types(tok)) out.add(x);
  if (bare) { const rest = s.replace(TILE, ' '); for (const tok of rest.match(bare === 'en' ? /(?<![\w'’])(\d{2,}[mps]|[ESWNPFC])(?![\w'’])/g : /(?<![\w])\d{2,}[mps](?![\w])|(?<![\w'’])([ESWNPFC])(?: \1)+(?![\w'’])/g) || []) for (const x of types(tok.replace(/ /g, ''))) out.add(x); }   // 英語は「E」だけの風も牌に数える
  return out;
}
const nums = s => { const r = s.replace(TILE, ' ').replace(/(?<![\w])\d{2,}[mps](?![\w])/g, ' ').replace(/(\d)[,.   ](?=\d{3}(?!\d))/g, '$1');
  return new Set((r.match(/\d+/g) || []).map(Number)); };
const SEG = new Intl.Segmenter('en', { granularity: 'grapheme' }), LEN = s => [...SEG.segment(s.replace(TILE, 'XX'))].length;   // 字数（結合文字は1字）
let err = 0, warn = 0, leaves = 0; const WL = {};
const bad = (msg) => { err++; if (err <= 60) console.log('NG', msg); };
// 1つの文の検査（en と訳）：問題の文の配列。lesson-l10n-check.js の練習問題の検査もこれを使う
function drillCheck(en, m, lang) {
  const out = [];
  if (/[\u0001-\u0004]/.test(m)) out.push('印が残っている');
  const ne = nums(en), nt = nums(m);
  for (const n of ne) if (!nt.has(n) && !(lang === 'ar' && (n === 1 || n === 2))) out.push(`数 ${n} がない`);
  for (const n of nt) if (!ne.has(n) && ![0, 1, 2, 3, 4, 8].includes(n)) out.push(`英語にない数 ${n}`);
  const te = [...tilesOf(en, 'en')].sort().join(), tt = [...tilesOf(m, 'tr')].sort().join();
  if (te !== tt) out.push(`牌がちがう（${tt} / en ${te}）`);
  return out;
}
module.exports = { drillCheck };
function walk(v, m, where, lang) {
  if (isTxt(v)) { leaves++;
    if (typeof m !== 'string' || !m.trim()) return bad(`${where} [${lang}] 訳がない`);
    const en = v.en;
    for (const e of drillCheck(en, m, lang)) bad(`${where} [${lang}] ${e}: ${m}  ／ en: ${en}`);
    if (LEN(m) > Math.max(1.5 * LEN(en), LEN(en) + 12)) bad(`${where} [${lang}] 長すぎる（${LEN(m)} / en ${LEN(en)}）: ${m}`);
    else if (LEN(m) > Math.max(1.3 * LEN(en), LEN(en) + 10)) { warn++; WL[lang] = (WL[lang] || 0) + 1; }
    if (lang === 'zh-TW') { const c = [...m].find(ch => SIMP.includes(ch)); if (c) bad(`${where} [zh-TW] 簡体字「${c}」: ${m}`); }
    if (SCRIPT[lang] && m !== en && /[a-z]{3}/i.test(en.replace(TILE, '')) && !SCRIPT[lang].test(m.replace(TILE, ''))) bad(`${where} [${lang}] その言語の文字がない: ${m}`);
    return;
  }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, Array.isArray(m) ? m[i] : undefined, where + '[' + i + ']', lang)); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'chk' || k === 'pos' || k === 'ok') continue; walk(x, m && typeof m === 'object' ? m[k] : undefined, where + '.' + k, lang); }
}
if (require.main === module) {
const ls = D.filter(L => CATS.has(L.cat));
for (const l of L12) for (const L of ls) walk({ title: L.title, point: L.point, stages: L.stages }, (O[l] || {})[L.id], L.id, l);
console.log(`lesson-l10n-quality-db: ${ls.length} レッスン × 12言語、文 ${leaves}、NG ${err}、長め（英語の1.3倍超）${warn}`, JSON.stringify(WL));
process.exit(err ? 1 : 0);
}
