/* builds mines/i18n.js: the shared words of the sister game (puzzle/hitofude/i18n.js: rewards, gacha, rankings, sync, settings …) for the
   keys listed in SHARED, then this game's own words (tools/i18n-src.js, 14 languages each) over them. node mines/tools/build-i18n.js */
const fs = require('fs'), path = require('path');
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
global.window = {}; require('../../puzzle/hitofude/i18n.js'); const H = window.HITO_I18N;
const SHARED = ['series', 'home', 'back', 'ok', 'close', 'h.rules', 'h.levels', 'h.first', 'h.start', 'h.cont', 'h.slock', 'd.title', 'd.streak', 'd.e', 'd.m', 'd.h', 'd.short',
  'rk.title', 'rk.stars', 'rk.prep', 'rk.loading', 'rk.none', 'rk.err', 'rk.name', 'rk.join', 'rk.me', 'rk.th', 'g.pause', 'g.paused', 'g.resume', 'g.reset', 'g.hint', 'g.noHint',
  'c.time', 'c.best', 'c.newBest', 'c.hintGain', 'c.n1', 'c.again', 'c.list', 'c.next', 's.title', 's.sound', 's.vib', 's.auto', 's.name', 's.nameph', 's.lang',
  'd.none', 'r.title', 'r.stars', 'r.cleared', 'r.days', 'r.best', 'r.hints', 'p.guest', 'p.rank', 'a.title', 'a.soon', 'a.c', 'a.s', 'a.p', 'a.d', 'a.k', 'd.todayRank', 'd.start', 'd.rankNone', 'cal.note',
  'p.s', 'p.c', 'lx.new', 'lx.skip', 'at.c', 'at.s', 'at.d', 'at.k', 'a.claim', 'a.claimAll', 'a.claimN', 'a.got', 'a.coinGot', 'm.3', 'm.7', 'm.all', 'a.ic', 'a.rar', 'a.login',
  'login.t', 'login.d', 'login.day', 'gift.t', 'ga.free10', 'ga.free10s', 'ga.freeTag', 'ga.one', 'ga.ten', 'ga.tenNote', 'ga.rates', 'ga.dup', 'ga.tap', 'ga.set', 'ga.short', 'ga.btn',
  'zk.title', 'zk.mine', 'zk.book', 'zk.current', 'zk.rew', 'zk.all', 'zk.none', 'tt.pick', 'tt.lock', 'c.bonus', 'a.icAll', 'a.pull1', 'at.coll', 'c.coins', 'zk.short', 'a.short', 'c.par',
  'm.title', 'm.3s', 'm.7s', 'm.alls', 'sync.title', 'sync.on', 'sync.now', 'sync.logout', 'sync.logout.q', 'sync.out', 'sync.done', 'sync.err', 'sync.google', 'tab.home', 'tab.me'];
const SRC = require('./i18n-src.js');
const W = {}; L.forEach(l => { W[l] = {}; });
SHARED.forEach(k => L.forEach(l => { const v = H[l] && H[l][k] != null ? H[l][k] : H.en[k]; if (v == null) throw new Error('missing shared ' + k + ' ' + l); W[l][k] = v; }));
// (独立レビュー 2026-12-04) the bottom tab 「Mein Bereich」 was cut on a 360 px phone: this game says 「Profil」
W.de['tab.me'] = 'Profil';
let miss = 0;
for (const k in SRC) { const a = SRC[k]; if (a.length !== 14) { console.log('wrong count', k, a.length); miss++; } L.forEach((l, i) => { W[l][k] = a[i] != null ? a[i] : a[1]; }); }
if (miss) process.exit(1);
const out = '/* キノコスイーパー — words in 14 languages (built by tools/build-i18n.js from tools/i18n-src.js and the sister game\'s shared words). */\nwindow.MINES_I18N = ' + JSON.stringify(W, null, 0).replace(/\},"/g, '},\n"') + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'i18n.js'), out);
console.log('keys', Object.keys(W.ja).length, 'bytes', out.length);
