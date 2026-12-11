// ルールコースとレッスンのほかの12言語（mahjong/lesson-l10n/<lang>.js）の点検。node mahjong/tools/lesson-l10n-test.js [lang...]
//   1. lessons.js のすべての文（RULES・LESSONS・CATS・LV・DSAY・DALT・SAY、r1 の最初の1文は3通り）が各言語にあり、数字が英語と同じ
//   2. explain のテンプレート（lessons.js の E('key', …)）と練習問題の解説のテンプレートがそろい、英語と同じ差しこみ口を使う
//   3. drills.js の解説（notes）がすべて型に読み戻せて、数字が英語と同じ
//   4. 全レッスン・全練習問題の全打牌の解説を各言語で組み立てて、英語のまま・undefined・NaN・{ } が残らない
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..');
global.window = global;
global.I18N = { lang: 'en' };
const MJ = require('../engine.js'); global.MJ = MJ;
global.MJGame = require('../game.js');
require('../drills.js');
const LS = require('../lessons.js'); global.MJLessons = LS;
const X = require('../lesson-l10n.js');
const only = process.argv.slice(2), LANGS = only.length ? only : X.LANGS;
let bad = 0; const err = (...a) => { bad++; if (bad < 200) console.log(...a); };
const digs = s => String(s).replace(/(\d)[,.\s  ٬](?=\d{3}\b)/g, '$1').match(/\d/g) || [];
// the numbers of a translation are those of the English; a digit may stand for a number the English writes as a word (three out → 3)
const WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, twice: 2, double: 2, first: 1, second: 2, triple: 3, single: 1, both: 2, pair: 2, pairs: 2, a: 1, an: 1, each: 1, per: 1, one: 1, doubles: 2, extra: 1 };
function numOk(x, en) {
  const a = digs(x), b = digs(en), left = a.slice();
  for (const d of b) { const i = left.indexOf(d); if (i < 0) return false; left.splice(i, 1); }
  const words = (String(en).toLowerCase().match(/[a-z]+/g) || []).map(w => WORD[w]).filter(Boolean).map(String);
  return left.every(d => words.includes(d));
}
// the English of every text, by path (taken before KJ.apply changed r1.intro.0's English)
const EN = {};
X.eachText(LS, (p, o) => { EN[p] = o.en; });
EN['r1.intro.0#classic'] = "Hi! Let's learn mahjong together, right here at a real table.";
{ const src = fs.readFileSync(path.join(DIR, '../riichi/ls-voice.js'), 'utf8'), m = /'r1\.intro\.0': "([^"]*)"/.exec(src); EN['r1.intro.0#kj'] = m ? m[1] : ''; }
// the template keys lessons.js uses, with their English
const src = fs.readFileSync(path.join(DIR, 'lessons.js'), 'utf8');
const TKEYS = new Set();
for (const m of src.matchAll(/E\(([^{]*?), \{/g)) for (const k of m[1].matchAll(/'(\w+)'/g)) TKEYS.add(k[1]);
const NOTE = ['say', 'sayNo', 'right', 'look', 'star', 'pWin', 'pWeak', 'pBreak', 'dRight', 'dWrong'], WHY = ['gen', 'hon3', 'kabe0', 'suji0', 'hon2', 'hon', 'term', 'mid', 'suji', 'kabe'];
const YAKU = ['riichi', 'pinfu', 'tanyao', 'iipeikou', 'haku', 'hatsu', 'chun', 'seat_wind', 'round_wind', 'chiitoi', 'chanta', 'ittsu', 'sanshoku', 'sanshoku_k', 'toitoi', 'sanankou', 'shousangen', 'honroutou', 'honitsu', 'junchan', 'ryanpeikou', 'chinitsu', 'dora'];
const KJ = require('../../card/riichi/ls-voice.js');   // (the Atlas's guide changes r1's first English line: read after the English above)
const notes = [];
for (const th in window.MJDrills) window.MJDrills[th].forEach((d, i) => { if (d.notes) for (const k in d.notes) notes.push([th + '#' + i + ':' + k, d.notes[k].en]); });

const T = id => id >> 2;
async function explainAll(lang) {
  I18N.lang = lang; const out = [];
  for (const ls of LS.LESSONS.concat(LS.RULES)) {
    const stg = [{ pos: ls.pos, beats: ls.beats }].concat(ls.drills || []);
    for (const [k, st] of stg.entries()) {
      const b = st.beats.find(x => x.on === 'turn' && x.explain); if (!b) continue;
      let done = false;
      const me = { interactive: true, async turn(g) {
        if (done) return { act: 'discard', id: g.P[0].hand[0] }; done = true;
        for (const t of [...new Set(g.P[0].hand.map(T))].sort((a, c) => a - c)) for (const act of (b.ok && b.ok.riichi ? ['riichi', 'discard'] : ['discard']))
          out.push([ls.id + '#' + k + ' ' + MJ.NAMES[t] + ' ' + act, LS.explain(b, t, g, 0, false, act)]);
        throw 'stop'; }, async react() { return { act: 'pass' }; } };
      const ai = { async turn(g, s, o) { return { act: 'discard', id: o.drawn != null ? o.drawn : g.P[s].hand[0] }; }, async react() { return { act: 'pass' }; } };
      const g = new LS.LessonGame({ agents: [me, ai, ai, ai], chars: [null, null, null, null], rules: { length: 'east', skills: false }, ui: async () => {}, seed: 1, oya: 0, pos: st.pos });
      try { await g.run(); } catch (e) { if (e !== 'stop') err(lang, ls.id + '#' + k, 'game error', e); }
    }
  }
  return out;
}
(async () => {
  const en = await explainAll('en');
  for (const lang of LANGS) {
    const f = path.join(DIR, 'lesson-l10n', lang + '.js');
    if (!fs.existsSync(f)) { err(lang, 'no file'); continue; }
    require(f);
    const d = X.data(lang), A = X.at(lang);
    if (!d) { err(lang, 'not added'); continue; }
    // 1. texts
    for (const p in EN) { const x = d.text[p];
      if (typeof x !== 'string' || !x.trim()) { err(lang, 'missing text', p); continue; }
      if (!numOk(x, EN[p])) err(lang, 'numbers differ', p, '|', x, '|', EN[p]);
      if (/\{|\}|undefined/.test(x)) err(lang, 'odd text', p, x); }
    for (const p in d.text) if (!(p in EN)) err(lang, 'unknown text key', p);
    // 2. templates
    for (const k of TKEYS) if (typeof d.tpl[k] !== 'string') err(lang, 'missing template', k);
    for (const k in d.tpl) if (!TKEYS.has(k)) err(lang, 'unknown template', k);
    for (const k of NOTE) if (typeof (d.note || {})[k] !== 'string') err(lang, 'missing note template', k);
    for (const k of WHY) if (typeof ((d.note || {}).why || {})[k] !== 'string') err(lang, 'missing why', k);
    for (const k of YAKU) if (!d.yaku || !d.yaku[k]) err(lang, 'missing yaku', k);
    if (!Array.isArray(d.open) || !d.open.length) err(lang, 'no open');
    // 3. notes
    for (const [k, e] of notes) { const x = A.noteOrNull(e);
      if (x == null) { err(lang, 'note not read', k, e); continue; }
      if (!numOk(x, e)) err(lang, 'note numbers differ', k, '|', x, '|', e);
      if (/undefined|NaN|\{|\}/.test(x)) err(lang, 'odd note', k, x); }
    // 4. every explanation
    const ex = await explainAll(lang);
    ex.forEach(([k, x], i) => {
      if (!x && en[i][1]) err(lang, 'empty explain', k);
      if (x && x === en[i][1] && /[a-z]{3}/.test(x)) err(lang, 'explain still English', k, x);
      if (/undefined|NaN|\{|\}/.test(x)) err(lang, 'odd explain', k, x);
      if (!numOk(x, en[i][1])) err(lang, 'explain numbers differ', k, '|', x, '|', en[i][1]); });
    console.log(lang, 'texts', Object.keys(EN).length, 'notes', notes.length, 'explains', ex.length);
  }
  I18N.lang = 'en';
  console.log(bad ? 'NG ' + bad : 'OK');
  process.exit(bad ? 1 : 0);
})();
