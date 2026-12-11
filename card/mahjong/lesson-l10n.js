// 雀華・大百科の麻雀：ルールコースとレッスンのほかの12言語（2026-11-30）。
// lessons.js の文章は { ja, en } のまま。言語ごとのファイル mahjong/lesson-l10n/<lang>.js が、
//   text … 同じ場所（レッスンid.パス、例 'r3.beats.0.say'・'dsay.e1.0'・'dalt.w.1'・'lv.0'・'cat.eff.name'・'say.0'）の文、
//   tpl  … lessons.js の explain が組み立てる英語の1文ごとのテンプレート（E(key, parts, English) の key）、
//   note … 練習問題の解説（drills.js の notes：英語を型に読み戻して、その言語のテンプレートで組み直す）のテンプレート、
//   tile / yaku / sep / pl … 牌の名前・役の名前・並べ方・複数形
// を持ち、その言語を選んだときだけ読みこむ（MJLessonL10n.need(lang)）。読みこむと各 { ja, en } に o[lang] を足す。
// テンプレート：{k} 値・{K} 大文字は牌（番号か番号の配列）・{K:f} 牌の形（言語ごと：冠詞つきなど）・{k^} 先頭を大文字・
// {n|a|b|c} 数 n による複数形（pl(n) が何番目を使うか）。
// 検証：node mahjong/tools/lesson-l10n-test.js（全テキスト・全テンプレート・全練習問題の解説が12言語にあり、数字が英語と同じか）
(function (root) {
'use strict';
const LANGS = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
const V = 3;   // (the language files' version: raise it when one changes)
const D = {}, AT = {}, waits = {};
const doc = typeof document !== 'undefined' ? document : null;
const BASE = (() => { try { const s = doc && doc.currentScript && doc.currentScript.src; return s ? s.replace(/[^/]*$/, '') : '../mahjong/'; } catch (e) { return '../mahjong/'; } })();

// ---------------------------------------------------------------- filling a template
const TL = '(?:[1-9] (?:characters|dots|bamboo)|East|South|West|North|White|Green|Red)';
const tileOfEn = s => { const h = ['East', 'South', 'West', 'North', 'White', 'Green', 'Red'].indexOf(s); if (h >= 0) return 27 + h;
  const m = /^([1-9]) (characters|dots|bamboo)$/.exec(s); return m ? ['characters', 'dots', 'bamboo'].indexOf(m[2]) * 9 + (+m[1]) - 1 : -1; };
const listOfEn = s => s.split(', ').map(tileOfEn);
function make(lang, d) {
  const pl = d.pl || (() => 0);
  const tile = (t, f) => typeof d.tile === 'function' ? d.tile(t, f) : t >= 27 ? d.tile.h[t - 27] : d.tile.fmt.replace('{n}', t % 9 + 1).replace('{s}', d.tile.s[(t / 9) | 0]);
  const list = (ts, f) => { const a = ts.map(t => tile(t, f)); return d.and && a.length > 1 ? a.slice(0, -1).join(d.sep) + d.and + a[a.length - 1] : a.join(d.sep); };
  const cap = x => x ? x.charAt(0).toLocaleUpperCase(lang) + x.slice(1) : x;
  const fill = (s, a) => s.replace(/\{(\w+)(?::(\w+))?(\^)?((?:\|[^|}]*)+)?\}/g, (m, k, f, up, forms) => {
    let v = a[k];
    if (forms) { const fs = forms.slice(1).split('|'); return fs[Math.min(fs.length - 1, pl(+v))]; }
    if (/^[A-Z]/.test(k)) v = Array.isArray(v) ? list(v, f) : tile(v, f);
    v = v == null ? '' : String(v);
    return up ? cap(v) : v;
  });
  const f = (k, a) => { const s = d.tpl[k]; if (s == null) throw new Error('lesson-l10n ' + lang + ': no template ' + k); return fill(s, a || {}); };
  const yk = ys => ys.map(y => d.yaku[y] || y).join(d.sep);
  // a drill's note (drills.js, written in English by mahjong/tools/drills-more.js): read back into its parts, then said in this language
  const N = d.note;
  const S = '[Dd]iscarding the (' + TL + '), you wait on (' + TL + '(?:, ' + TL + ')*) \\((\\d+) tiles\\) (?:for (.+?): (\\d+) points|with no yaku — no ron)';
  const YE = { 'riichi': 'riichi', 'pinfu': 'pinfu', 'all simples': 'tanyao', 'pure double run': 'iipeikou', 'White': 'haku', 'Green': 'hatsu', 'Red': 'chun', 'seat wind': 'seat_wind', 'round wind': 'round_wind', 'seven pairs': 'chiitoi', 'outside hand': 'chanta', 'pure straight': 'ittsu', 'mixed triple run': 'sanshoku', 'triple pungs': 'sanshoku_k', 'all pungs': 'toitoi', 'three concealed pungs': 'sanankou', 'little dragons': 'shousangen', 'all terminals & honours': 'honroutou', 'half flush': 'honitsu', 'pure outside': 'junchan', 'twice pure double': 'ryanpeikou', 'full flush': 'chinitsu', 'the dora': 'dora', 'dora': 'dora' };
  const say = m => m[5] ? fill(N.say, { T: tileOfEn(m[1]), W: listOfEn(m[2]), n: +m[3], y: yk(m[4].split(', ').map(x => YE[x] || x)), p: +m[5] }) : fill(N.sayNo, { T: tileOfEn(m[1]), W: listOfEn(m[2]), n: +m[3] });
  const WHY = { "is in the riichi player's river (genbutsu): it can't deal in": 'gen', 'is an honour with three out: almost safe': 'hon3', 'is a no-chance tile: the wall rules out a two-sided wait': 'kabe0',
    'is suji: a two-sided wait on it would be furiten': 'suji0', 'is an honour with two out': 'hon2', 'is an honour nobody has thrown — it can still hit a pair wait': 'hon',
    'is a non-suji terminal — a bit dangerous': 'term', 'is a middle tile with no suji: the most dangerous': 'mid' };
  const why = w => { if (WHY[w]) return fill(N.why[WHY[w]], {});
    let m = new RegExp('^is suji of the (' + TL + '(?:, ' + TL + ')*) in the riichi river: a two-sided wait on it would be furiten$').exec(w); if (m) return fill(N.why.suji, { L: listOfEn(m[1]) });
    m = new RegExp('^is beyond the wall of (' + TL + '(?:, ' + TL + ')*) \\(all four out\\): no two-sided wait can use it$').exec(w); if (m) return fill(N.why.kabe, { L: listOfEn(m[1]) });
    return null; };
  function note(en) {
    let m;
    if (en === 'That breaks your tenpai. Stay tenpai and pick the higher-scoring discard.') return fill(N.star, {});
    if ((m = new RegExp('^Right! (' + S + ')\\. (' + S + ')\\.$').exec(en))) return fill(N.right, { a: say(m.slice(1, 7)), b: say(m.slice(7, 13)) });
    if ((m = new RegExp('^(' + S + ')\\. Look for the shape with (.+)!$').exec(en))) return fill(N.look, { s: say(m.slice(1, 7)), y: d.yaku[YE[m[7]]] || m[7] });
    if ((m = new RegExp('^Game on! Discard the (' + TL + ') and riichi, waiting on (' + TL + '(?:, ' + TL + ')*) \\((\\d+) tiles\\)\\. A good tenpai is worth pushing\\.$').exec(en))) return fill(N.pWin, { T: tileOfEn(m[1]), W: listOfEn(m[2]), n: +m[3] });
    if ((m = new RegExp('^The (' + TL + ') is tenpai too, but only (\\d+) tiles\\. Fight with the better wait!$').exec(en))) return fill(N.pWeak, { T: tileOfEn(m[1]), n: +m[2] });
    if ((m = new RegExp('^The (' + TL + ') breaks your tenpai\\. With a two-sided tenpai, riichi and fight!$').exec(en))) return fill(N.pBreak, { T: tileOfEn(m[1]) });
    if ((m = new RegExp('^Right! The (' + TL + ') (.+)\\.$').exec(en))) { const w = why(m[2]); if (w != null) return fill(N.dRight, { T: tileOfEn(m[1]), w }); }
    if ((m = new RegExp("^The (" + TL + ") (.+)\\. There's a safer tile!$").exec(en))) { const w = why(m[2]); if (w != null) return fill(N.dWrong, { T: tileOfEn(m[1]), w }); }
    return null;
  }
  return { lang, d, f, fill, tile, list, cap, open: d.open || ['OK!'], note: en => { const x = note(en); return x == null ? en : x; }, noteOrNull: note };
}

// ---------------------------------------------------------------- putting the texts into MJLessons
const SKIP = { pos: 1, drills: 1, notes: 1, ok: 1, hint: 1 };
function eachText(LS, fn) {
  const walk = (o, p) => { if (!o || typeof o !== 'object') return; if (typeof o.ja === 'string' && typeof o.en === 'string') { fn(p, o); return; }
    for (const k in o) if (!SKIP[k]) walk(o[k], p ? p + '.' + k : k); };
  for (const l of LS.RULES.concat(LS.LESSONS)) walk(l, l.id);
  LS.CATS.forEach(c => walk(c, 'cat.' + c.id));
  (LS.LV || []).forEach((o, i) => fn('lv.' + i, o));
  for (const k in LS.DSAY || {}) LS.DSAY[k].forEach((o, i) => fn('dsay.' + k + '.' + i, o));
  for (const k in LS.DALT || {}) LS.DALT[k].forEach((o, i) => fn('dalt.' + k + '.' + i, o));
  (LS.SAY || []).forEach((o, i) => fn('say.' + i, o));
}
// the first page of the rules course has three versions: 雀華's 小町, the classic table with no guide, the Atlas's クジャクパイ (card/riichi/ls-voice.js)
const variant = p => p !== 'r1.intro.0' ? p : root.KJVoice ? p + '#kj' : root.JANKA_CLASSIC ? p + '#classic' : p;
function apply(LS, lang) {
  const d = D[lang]; if (!LS || !d) return;
  LS.__l10n = LS.__l10n || {}; if (LS.__l10n[lang]) return; LS.__l10n[lang] = true;
  eachText(LS, (p, o) => { const x = d.text[variant(p)]; if (x != null) o[lang] = x; });
  if (root.KJVoice && root.KJVoice.GUIDE && root.KJVoice.GUIDE.name && d.guide) root.KJVoice.GUIDE.name[lang] = root.KJVoice.GUIDE.name[lang] || d.guide;
}
function add(lang, d) {
  D[lang] = d; AT[lang] = make(lang, d);
  if (root.MJLessons) apply(root.MJLessons, lang);
  (waits[lang] || []).forEach(f => f()); delete waits[lang];
}
function need(lang) {
  if (!LANGS.includes(lang) || D[lang]) { if (D[lang] && root.MJLessons) apply(root.MJLessons, lang); return Promise.resolve(); }
  return new Promise(ok => {
    const first = !waits[lang]; (waits[lang] = waits[lang] || []).push(ok);
    if (!first || !doc) return;
    const sc = doc.createElement('script'); sc.src = BASE + 'lesson-l10n/' + lang + '.js?v=' + V; sc.onerror = () => { (waits[lang] || []).forEach(f => f()); delete waits[lang]; };
    doc.head.appendChild(sc);
  });
}
const ready = lang => !!AT[lang];
root.MJLessonL10n = { LANGS, V, add, need, ready, at: l => AT[l], apply, eachText, text: (l, p) => D[l] && D[l].text[p], data: l => D[l], make };
// on the page's first load, the chosen language's file comes with this one (the lessons can open at once)
if (doc && doc.readyState === 'loading' && root.I18N && LANGS.includes(root.I18N.lang)) doc.write('<script src="' + BASE + 'lesson-l10n/' + root.I18N.lang + '.js?v=' + V + '"><\/script>');
if (typeof module !== 'undefined' && module.exports) module.exports = root.MJLessonL10n;
})(typeof window !== 'undefined' ? window : globalThis);
