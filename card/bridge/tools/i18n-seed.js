// copies the texts shared with hearts (designs, dialog words, names) into bridge: i18n-src/<lang>.shared.json and i18n-shared.json (ja / en)
const fs = require('fs'), path = require('path'), vm = require('vm');
const H = path.join(__dirname, '../../../hearts'), B = path.join(__dirname, '..');
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(H, 'i18n.js'), 'utf8'), ctx); vm.runInContext(fs.readFileSync(path.join(H, 'i18n-more.js'), 'utf8'), ctx);
const KEYS = Object.keys(ctx.I18N.ja).filter(k => /^(felt|back|court)\./.test(k) || ['close', 'yes', 'no', 'cancel', 'on', 'off', 'series', 'back', 'new.back', 'new.court', 'new.felt', 'tab.game', 'tab.rules', 'tab.design', 'tab.play', 'set.h', 'set.anim', 'set.sound', 'set.speed', 'sp.slow', 'sp.normal', 'sp.fast', 'set.tap1', 'set.tap1.h', 'st.reset', 'st.resetQ', 'resigned', 'resignQ', 'btn.settings', 'btn.sound', 'tips.h', 'tips.more', 'tips.less', 'bot.1', 'bot.2', 'bot.3', 'you', 'btn.rules', 'btn.lesson', 'btn.stats', 'btn.hint', 'btn.resign', 'btn.new.s', 'btn.play', 'btn.playC', 'st.h', 'st.none', 'st.games', 'st.gwin', 'st.byLv', 'r.final', 'ol.tag', 'side.coach', 'side.log', 'side.record', 'gl.tab', 'new.h', 'set.coach', 'coach.off', 'log.trick', 'log.none', 'ck.calc', 'ck.pick', 'ck.notTurn', 'err.illegal', 'o.level', 'credit', 'tu.tab'].includes(k));
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const shared = {};
for (const l of L) { const d = {}; for (const k of KEYS) if (ctx.I18N[l] && ctx.I18N[l][k] != null) d[k] = ctx.I18N[l][k]; shared[l] = d; if (l !== 'ja' && l !== 'en') fs.writeFileSync(path.join(B, 'i18n-src', l + '.shared.json'), JSON.stringify(d, null, 0)); }
fs.writeFileSync(path.join(B, 'tools', 'shared-ja-en.json'), JSON.stringify({ ja: shared.ja, en: shared.en }, null, 1));
console.log(KEYS.length, 'keys', KEYS.filter(k => !/^(felt|back|court)\./.test(k)).join(' '));
