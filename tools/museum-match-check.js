// 博物館「名局選」の点検 (2026-11-27; 五目並べ・連珠 2026-12-04): every game's record is played through with the room's own rules (atlas/museum/match.js — a move
// that cannot be played, a wrong capture or check mark, an ambiguous chess move stops it), and the texts are checked
// (atlas/museum/match-i18n.js: each game has its title and the rest in all 14 languages, the notes' move numbers are inside the game,
// every note in English is in each language too; zh-TW has no simplified characters). Run: node tools/museum-match-check.js  (exit 1 on any problem)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const window = { addEventListener() {}, localStorage: null }; global.window = window; global.addEventListener = () => {}; global.localStorage = { getItem: () => null, setItem() {} };
new Function('window', fs.readFileSync(path.join(root, 'atlas/museum/match-i18n.js'), 'utf8'))(window);
new Function('window', 'addEventListener', 'localStorage', fs.readFileSync(path.join(root, 'atlas/museum/match.js'), 'utf8'))(window, () => {}, global.localStorage);
const M = window.AtlasMatch, T = window.MUSEUM_MATCH_T, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
let bad = 0; const no = (m) => { bad++; console.log('✗ ' + m); };
const ids = new Set();
for (const G of M.GAMES) {
  if (ids.has(G.id)) no(`${G.id}: the id is used twice`); ids.add(G.id);
  let L; try { L = M.line(G); } catch (e) { no(`${G.id}: ${e.message}`); continue; }
  const n = L.mv.length;
  if (L.K.over && !L.K.over(L.st[n])) no(`${G.id}: the record stops before the game is over`);   // (reversi) the last move ends the game
  if (L.K.bg && L.st[n].over && G.res !== L.st[n].over.win) no(`${G.id}: res is ${G.res} but the game was won by ${L.st[n].over.win}`);   // (backgammon) the side that won
  if (L.K.disc) { const c = L.st[n].n, w = c.b > c.w ? 'b' : c.w > c.b ? 'w' : 'd'; if (G.res !== w) no(`${G.id}: res is ${G.res} but the discs say ${w} (${c.b}–${c.w})`); }
  if (L.K.gomoku) {   // (2026-12-04 五目並べ・連珠) the record is played on the 15 × 15 board (h8 first, no stone on a taken point or after a five);
    // res is b | w | d, and a five on the board at the end must be the winner's (a game may also end by resignation, with no five)
    const f = L.st[n].won; if (!['b', 'w', 'd'].includes(G.res)) no(`${G.id}: res must be b, w or d (is ${G.res})`);
    else if (f && G.res !== f.toLowerCase()) no(`${G.id}: res is ${G.res} but ${f === 'B' ? 'Black' : 'White'} has five in a row`);
    Object.values(G.mk || {}).forEach(m => [...(m.s || []), ...(m.a || []).flat()].forEach(q => { try { L.K.ix(q); } catch (e) { no(`${G.id}: mark ${q} is off the board`); } })); }
  Object.keys(G.mk || {}).forEach(p => { if (+p < 0 || +p > n) no(`${G.id}: mk ${p} is past the end (${n} moves)`); });
  for (const l of LANGS) { const x = (T[l] || {})[G.id];
    if (!x) { no(`${G.id}: no text in ${l}`); continue; }
    ['t', 'w', 'b', 'd', 'pl', 'lead'].forEach(k => { if (!x[k]) no(`${G.id} ${l}: ${k} missing`); });
    Object.keys(x.c || {}).forEach(p => { if (+p < 0 || +p > n || !/^\d+$/.test(p)) no(`${G.id} ${l}: note ${p} is outside the game (0…${n})`); });
    Object.keys(((T.en || {})[G.id] || {}).c || {}).forEach(p => { if (!x.c || x.c[p] == null) no(`${G.id} ${l}: note ${p} missing`); }); }
  console.log(`✓ ${G.id} (${G.kind}) ${n} moves, ${Object.keys(((T.ja || {})[G.id] || {}).c || {}).length} notes`);
}
for (const l of LANGS) { const u = (T[l] || {}).ui; if (!u) { no(`ui missing in ${l}`); continue; } Object.keys(T.ja.ui).forEach(k => { if (u[k] == null) no(`ui ${l}: ${k} missing`); }); }
// (2026-12-04) zh-TW must not have simplified characters: a character from SC_ONLY (simplified forms that Traditional Chinese never uses —
// not in Big5, plus 复确赶万岭; 内 彦 are the simplified forms of 內 彥, 歩 is the Japanese form of 步) or a word from SC_WORDS
// (simplified words whose characters are also Traditional, e.g. 這里 for 這裡) stops the check. Characters that are both (里 后 只 干 于 么 …) are not listed.
const SC_ONLY = new Set([...'伟万业东两个为举义乐乔书争亏亚亲仅从们会传伤侧俩倾储关兴养冈写军农冲决况净减凑凤凭凯击刘则刚创别剑剥剧劝办动劲劳势医华协单卖卫却厅厉压厌县参双发变号叹吓吗吴员响哟啰团围国图场块坚墙声壶处备复够头夹奋奖奥妇娇孙学宝实宠宫宽对寿将尔尝尽层岁岂岛岭巅巩币师带帮广庆库应废开弃张弯弹强归当录彻径忆态恶悬惧惩惯戏战户执扩扫扬抚抢护担拥拦择挠挡挣挤挥损换摄摆摇摊撑敌数断无旧时旷显晓暂术杀杂权条来杨枪标树样档桥梦检楼横欢欧残毕汇汉没泪浅测济浓涩渊渐湾溃满灭灯灵灾点烂烛烦烧热爱爷牵状犹独猎献环现琼电画疗盐监盖盘着瞒砚础确碍礼祢祸秃积称稳穷竖竞笔笼签简类粮紧纠约级纪纳纵纸纹纽线练组细织终绍经结绕给络绝统继绩续维综绿缓编缘缝缩罗罚罢聋职联肃肠肤肿胁胆脉脏脑脚脱脸腾艰艺节苏荣药莱获营萨蔼虑虚虽衅衔补袭装见观规视览觉誉计订认讨让训议记讲讶许论设访证评识诉诊词译试诗诘诚话诞询该详语误说请读课谁调谈谋谓谚谢谨谱贝负贡财责败货质购贮贯贴贵贸费赏赞赠赢赶趋跃践踪车轨转轮软轻载较辅辆辈辉输辖辙辞边达迁过迈运还这进远违连迟迹选遗遥邻酝释针钟钢钱钻铁银铺链销锁锋锐错锤锦键镇镜长门闪闭问闯闲间闷闹闻阁阅阔队阳阴阵阶际陆陈陕险随隐隶难雾静靥韧韵页顶项顺须顾顿颁预领颈频颗题颜额风飘飞饥饭饮馆馈马驱驳驶驾骆验骑骚骤鱼鲜鸟鸡鸣鹰麦黄齐齿龄龙内彦歩']);
const SC_WORDS = ['這里', '那里', '哪里', '關系', '聯系', '什么', '怎么', '干淨', '象征', '制造', '松懈', '細致', '萬裡', '西西裡', '鮑裡斯'];
(function scan(x, at) {
  if (x && typeof x === 'object') { for (const k of Object.keys(x)) scan(x[k], at + ' ' + k); return; }
  if (typeof x !== 'string') return;
  const sc = [...new Set([...x].filter(c => SC_ONLY.has(c)))], w = SC_WORDS.filter(v => x.includes(v));
  if (sc.length || w.length) no(`zh-TW${at}: simplified ${[...sc, ...w].join(' ')} (use Traditional)`);
})(T['zh-TW'] || {}, '');
console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
