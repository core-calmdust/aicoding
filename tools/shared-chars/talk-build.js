/* 共通キャラのセリフ（shared/chars/talk/<lang>.js）を作る。node tools/shared-chars/talk-build.js
   コピー元：
     g（あいさつ・呼びかけ・おわかれ・コイン・連続） … atlas/talk/<lang>.js の g（大百科のキャラとの会話、2026-11-11）から、大百科の世界に
       よらない行だけ（「一局」「ボドゲ」などの行は除く。番号は下の G）。
     b（体の形ごと） … atlas/talk/<lang>.js の s（同じゲームの大百科の生きもの）から、動物の名前や口ぐせによらない行だけ（下の B）。
   新規：t（口調4種＋レア）・like・ui … tools/shared-chars/talk-lines.json。 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'shared', 'chars', 'talk');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const NEW = JSON.parse(fs.readFileSync(path.join(__dirname, 'talk-lines.json'), 'utf8'));
// atlas g: key → indices kept
const G = { morning: [0, 2], day: [0, 1], evening: [0, 1, 2], night: [0, 2], call: [0, 1, 2], bye: [0, 1, 3, 5], coins: [0, 1], streak: [0, 1] };
// our body type → [atlas creature, indices kept]
const B = {
  tile: ['tile', [0, 1, 2, 3]], cell: ['tile', [0, 1, 2, 3]], block: ['tile', [0, 1, 2, 3]],
  dice: ['dice', [0, 1, 2, 3]], stone: ['stone', [0, 2]], pawn: ['pawn', [1, 2, 3]], rook: ['rook', [0, 1, 2, 3]],
  shogi: ['shogi', [0, 1, 3]], disk: ['disc', [2, 3]], mahjong: ['otter', [1]], domino: ['duck', [1, 2]], maze: ['mole', [0, 2]],
  ludo: ['frog', [0]], hourglass: ['camel', [0, 1, 3]], checker: ['crab', [1, 3]], hexagon: ['bee', [1, 2]], crane: ['crane', [0, 1, 2, 3]],
  coin: ['hamster', [1, 2, 3]], capsule: ['hamster', [3]], bowl: ['gem', [1, 3]], ball: ['marble', [2]],
};
fs.mkdirSync(OUT, { recursive: true });
for (const [k, lang] of LANGS.entries()) {
  global.window = {}; delete require.cache[require.resolve(path.join(ROOT, 'atlas', 'talk', lang + '.js'))];
  require(path.join(ROOT, 'atlas', 'talk', lang + '.js'));
  const A = window.AvTalkT[lang]; if (!A) throw new Error('no atlas talk for ' + lang);
  const g = {}; for (const [key, ix] of Object.entries(G)) g[key] = ix.map(i => A.g[key][i]).filter(Boolean);
  const b = {}; for (const [body, [sp, ix]] of Object.entries(B)) { const L = (A.s[sp] || []); b[body] = ix.map(i => L[i]).filter(Boolean); }
  const t = {}; for (const tone of ['genki', 'ottori', 'cool', 'kind', 'rare']) t[tone] = NEW[tone].map(row => row[k]);
  const ui = {}; for (const [key, row] of Object.entries(NEW.ui)) ui[key] = row[k];
  const data = { ui, like: NEW.like[k], g, t, b };
  fs.writeFileSync(path.join(OUT, lang + '.js'), `/* 共通キャラのセリフ（${lang}）。tools/shared-chars/talk-build.js で作る。g・b は atlas/talk/${lang}.js から（大百科のキャラとの会話）、t・like・ui は tools/shared-chars/talk-lines.json。 */\n(window.SharedTalkT = window.SharedTalkT || {})[${JSON.stringify(lang)}] = ${JSON.stringify(data)};\n`);
}
console.log('talk: ' + LANGS.length + ' languages');
