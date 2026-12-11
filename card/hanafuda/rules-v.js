/* 花札の追加ルールのルールコース — 八八・花合わせ・おいちょかぶ (hanafuda/rules-v.js)
   shared/ruletour.js のページ（課題つき）。案内役はアトラモの「モミジコン」（大百科のヒストリアで花札を案内する狐）。
   口調はちょっとふざけて、1ページ2〜3文。ja / en は文、ほかの12言語は rules-v-more.js（KEYS の順の配列）。
   rules.js が切り替えの行（こいこい｜八八｜花合わせ｜おいちょかぶ）とコースの作成を受け持つ。 */
(function () {
'use strict';
const A = window.HFApp, HF = window.HF, C = window.HFCards, V = window.HFV;
const RV = {
ja: {
  guide: 'モミジコン',
  'hachi.origin': '日本（明治〜昭和に大流行）', 'hachi.players': '3人', 'hachi.time': '1か月 約4分・12か月で約45分',
  'hachi.hist': '明治から昭和にかけて、日本でいちばん盛んに遊ばれた花札の本格派。名前は、48枚の点数の合計264点を3人で分けた「88点」から。',
  'hachi.win': '手役・出来役で2人から点をもらい、最後は取り札の点数を88点と比べて精算。12か月の合計がいちばん多い人の勝ち。',
  'hachi.cult': 'いまの花札の標準の図柄は「八八花」と呼ばれます。「はねけん」「素十六」など、遊びの言葉が役の名前に残っています。',
  'hpts.t': '札の点数と88点', 'hpts.b': '光20・タネ10・短冊5・カス1点。48枚で264点、3人で割ると88点。だから「八八」なんだコン！', 'hpts.task': 'いちばん点の高い札をタップ', 'hpts.ok': 'そう、芒に月は光で20点！ 尻尾がふくらむほどの大物だコン。', 'hpts.ng': 'おしい！ 光（20点）の札はまんまるのお月さまだコン。',
  'hfield.t': '場で倍になる', 'hfield.b': '配った場に松・桜・芒の光があれば大場で2倍、柳か桐の光なら絶場で4倍。ぜんぶの支払いが倍になるコン！', 'hfield.task': 'この場はどれ？', 'hfield.ok': '桐に鳳凰がいるから絶場、4倍！ ドキドキで耳が立つコン。', 'hfield.ng': '場をよく見て。桐に鳳凰がいると絶場だコン。',
  'htey.t': '手役', 'htey.b': '配られた7枚だけで決まる役。同じ月が3枚なら「三本」、2枚の組が3つなら「喰付」。始めに見せて2人から貫をもらうコン。', 'htey.task': 'この手札の手役は？', 'htey.ok': '松が3枚で三本、2貫！ 配られただけでもらえるなんて、ずるいくらいだコン。', 'htey.ng': '同じ月が何枚あるか数えてみて。松が3枚あるコン。',
  'hdeki.t': '出来役', 'hdeki.b': '取り札で作る役。赤短・青短は7貫、七短・四光は10貫、五光は12貫。できたら2人から1人ずつもらうコン。', 'hdeki.task': '桜のカスを出しました。赤短になる札を場から取ろう', 'hdeki.ok': '赤短の完成、7貫！ うれしくて葉っぱを落としそうだコン。', 'hdeki.ng': '文字のある赤い短冊を探して。桜の短冊だコン。',
  'hsage.t': '勝負か、下げるか', 'hsage.b': '出来役ができたら「勝負」でもらって終わるか、「下げる」で続けるか。下げたあと先に誰かが役を作ると、自分1人で払うコン。', 'hsage.task': '青短ができた。AI 1は光3枚で、桐に鳳凰が場に。どうする？', 'hsage.ok': '正解、勝負！ 四光（10貫）を1人で払うなんて、狐の毛が抜けちゃうコン。', 'hsage.ng': 'AI 1は桐の光を取れば四光。下げたら1人で払うことになるコン。',
  'hend.t': '88点で精算', 'hend.b': '役なしで終わったら、取り札の点数から88を引く。88に届かない人が、上回った人に差を払うコン。', 'hend.task': '払うのはだれ？', 'hend.ok': 'AI 2が14点足りないから払う。あなた+12、AI 1+2だコン。', 'hend.ng': '88点より少ない人をさがして。74点の人だコン。',
  'hana.origin': '日本（江戸時代〜）', 'hana.players': '3人', 'hana.time': '1か月 約4分・12か月で約45分',
  'hana.hist': '同じ月の札を合わせて取る、花札のいちばん基本の遊び方。3人で遊ぶ形が広く知られ、こいこいや八八の取り方のもとになっています。',
  'hana.win': '手札がなくなるまで取り合い、取り札の点数（88点が基準）と役の点で精算。12か月の合計がいちばん多い人の勝ち。',
  'hana.cult': '「花見で一杯」「月見で一杯」「表菅原」など、季節の行事や和歌にちなむ名前の役がたくさんあります。',
  'nflow.t': '最後まで取り合う', 'nflow.b': '取り方はこいこいと同じ。でも途中で止めない！ 3人の手札がなくなるまで、のんびり続くコン。', 'nflow.task': '場の札を取れる手札をタップ', 'nflow.ok': '萩どうしで取れた！ 猪までついてきて、ごちそうだコン。', 'nflow.ng': 'その月は場にないコン。萩を探してみて。',
  'npts.t': '点数と88点', 'npts.b': '点数は光20・タネ10・短冊5・カス1。3人なら88点がふつうで、それより多いぶんだけ得をするコン。', 'npts.task': '柳の4枚から、タネ（10点）をタップ', 'npts.ok': 'ツバメはタネで10点！ 雨の日もすいすい飛ぶコン。', 'npts.ng': 'それは別の種類。鳥の絵がタネだコン。',
  'nyaku.t': '役を作る', 'nyaku.b': '役は終わったときにまとめて数える。たとえば表菅原は松に鶴・梅に鶯・桜に幕で30点だコン。', 'nyaku.task': '桜のカスを出しました。表菅原になる札を取ろう', 'nyaku.ok': '表菅原、30点！ 春の豪華セットで、尻尾までお花見気分だコン。', 'nyaku.ng': '幕のある桜を取ると、表菅原がそろうコン。',
  'nscore.t': '役は2人からもらう', 'nscore.b': '役の点は、ほかの2人から1人ずつもらう。だから役は2倍効く！ 相手の役のぶんは払うコン。', 'nscore.task': 'あなたは猪鹿蝶（20点）。2人から合わせて何点？', 'nscore.ok': '20点×2人で40点！ 計算の速さなら負けないコン。', 'nscore.ng': '1人20点ずつ、2人から。足してみてコン。',
  'oicho.origin': '日本（江戸時代〜）', 'oicho.players': '親1人と子（この卓は4人）', 'oicho.time': '1回 約1分・12回で約15分',
  'oicho.hist': 'もとは「かぶ札」で遊ぶ数合わせ。花札でも1〜10月の40枚で遊べます。「おいちょ（8）」はポルトガル語の「oito（8）」から来たと言われます。',
  'oicho.win': '子は親と1対1で比べ、合計の下1桁が大きいほうの勝ち。いちばん強いのはカブ（9）。点の「石」を張って遊びます。',
  'oicho.cult': '「ピン（1）」「キリ」のように、カルタの数の呼び名は「ピンからキリまで」などの言葉に残っています。',
  'onum.t': '月がそのまま数', 'onum.b': '使うのは1月〜10月の40枚。月がそのまま数で、10月の紅葉は0として数えるコン。', 'onum.task': '9の札（9月）をタップ', 'onum.ok': '菊は9月、つまり9！ カブの数だコン。', 'onum.ng': 'それは別の月。菊が9月だコン。',
  'oval.t': '下1桁だけ数える', 'oval.b': '合計の下1桁だけが大事。8＋7＝15なら5（ゴケ）。9がカブでいちばん強いコン！', 'oval.task': 'この2枚はいくつ？', 'oval.ok': '8＋7＝15、下1桁で5（ゴケ）！ 十の位はポイっと捨てるコン。', 'oval.ng': '足して15、そのうち下1桁だけを見るコン。',
  'obet.t': '子は場札に張る', 'obet.b': '親が4つの場札を表で並べ、子は1つ選んで石を張る。親は子の全員と同時に勝負するコン。', 'obet.task': '張りたい場札をタップ', 'obet.ok': '張ったね！ あとは打ち札を待つだけ。わくわくで尻尾が揺れるコン。',
  'odraw.t': '3枚目を引くか', 'odraw.b': '2枚の合計が3以下なら必ず引く、7以上は引けない、4〜6は自分で決める。3枚目までだコン。', 'odraw.task': '松（1）と梅（2）で3。どうする？', 'odraw.ok': '3以下は引くしかない！ 決まりだから迷わなくていいコン。', 'odraw.ng': '3以下は必ずもう1枚。止められないコン。',
  'osp.t': 'シッピンとクッピン', 'osp.b': '子の最初の2枚が4と1なら「シッピン」で勝ち。親の9と1は「クッピン」で親の勝ち。同じ数3枚の「嵐」は3倍だコン。', 'osp.task': 'シッピンの場札をタップ', 'osp.ok': '藤（4）と松（1）でシッピン！ 引かずにそのまま勝ちだコン。', 'osp.ng': '4と1の組を探して。藤と松だコン。',
  'odeal.t': '親と勝負', 'odeal.b': '最後に親が台札をめくり、子と1人ずつ比べる。大きいほうが勝ちで、同じ数なら引き分けだコン。', 'odeal.task': '親はシチケン（7）。勝つ場札をタップ', 'odeal.ok': 'オイチョ（8）で親の7に勝ち！ 石が戻ってくるコン。', 'odeal.ng': '親の7より大きい数を探して。8の場札だコン。',
  you: 'あなた', field: '場', hand: '手札', caps: 'あなたの取り札', opp1: 'AI 1の取り札', dealer: '親', yours: 'あなたの場札',
},
en: {
  guide: 'Maplefox',
  'hachi.origin': 'Japan (hugely popular c. 1870s–1950s)', 'hachi.players': '3', 'hachi.time': 'About 4 min a month, 45 min for 12',
  'hachi.hist': 'The serious hanafuda game, the most played in Japan from the Meiji era into Shōwa. The name is “88”: all 48 cards are worth 264 points, 88 for each of three players.',
  'hachi.win': 'Hand yaku and card-set yaku collect from the other two; at the end card points are settled against 88. The highest total after twelve months wins.',
  'hachi.cult': 'The standard hanafuda design today is still called “Hachi-hachi bana”. Old gaming words such as “haneken” live on as yaku names.',
  'hpts.t': 'Card points and 88', 'hpts.b': 'Bright 20, Animal 10, Ribbon 5, Chaff 1. 264 points in all, 88 each for three — that’s the name, kon!', 'hpts.task': 'Tap the card worth the most', 'hpts.ok': 'Yes, the full moon is a Bright: 20 points! My tail puffs up for it.', 'hpts.ng': 'Close! The Bright (20) is the big round moon, kon.',
  'hfield.t': 'The field doubles', 'hfield.b': 'If the dealt field shows the pine, cherry or pampas Bright, it’s a Big field (×2); the willow or paulownia Bright makes a Grand field (×4). Every payment multiplies, kon!', 'hfield.task': 'Which field is this?', 'hfield.ok': 'The paulownia phoenix: Grand field, ×4! My ears are standing up.', 'hfield.ng': 'Look again — the paulownia phoenix means Grand field, kon.',
  'htey.t': 'Hand yaku', 'htey.b': 'Yaku of the seven dealt cards alone. Three of a month is “Three”, three pairs is “Three Pairs”. Show it first and the other two pay, kon.', 'htey.task': 'Which hand yaku is this?', 'htey.ok': 'Three pines: Three, 2 kan! Paid just for being dealt — almost unfair, kon.', 'htey.ng': 'Count the cards of each month. There are three pines, kon.',
  'hdeki.t': 'Card-set yaku', 'hdeki.b': 'Yaku from your captures: Poetry or Blue Ribbons 7 kan, Seven Ribbons or Four Brights 10, Five Brights 12. Each of the other two pays, kon.', 'hdeki.task': 'You played a cherry chaff. Capture the card that makes Poetry Ribbons', 'hdeki.ok': 'Poetry Ribbons, 7 kan! I nearly dropped my leaf.', 'hdeki.ng': 'Find the red ribbon with writing — the cherry one, kon.',
  'hsage.t': 'Stop or go on?', 'hsage.b': 'With a card-set yaku, “Stop” to collect and end, or “Go on”. If someone else then makes a yaku first, you alone pay them, kon.', 'hsage.task': 'You have Blue Ribbons. AI 1 holds three Brights; the phoenix is on the field. What now?', 'hsage.ok': 'Right, stop! Paying Four Brights (10 kan) alone would make my fur fall out.', 'hsage.ng': 'If AI 1 takes the phoenix it’s Four Brights — and you’d pay alone, kon.',
  'hend.t': 'Settling at 88', 'hend.b': 'With no card-set yaku, take 88 from each player’s card points. Whoever is short pays those above, kon.', 'hend.task': 'Who pays?', 'hend.ok': 'AI 2 is 14 short and pays: you +12, AI 1 +2, kon.', 'hend.ng': 'Find who is under 88 — the one with 74, kon.',
  'hana.origin': 'Japan (Edo period on)', 'hana.players': '3', 'hana.time': 'About 4 min a month, 45 min for 12',
  'hana.hist': 'The most basic hanafuda game: match cards of the same month. Best known for three players, it is the root of the capturing in Koi-Koi and Hachi-hachi.',
  'hana.win': 'Capture until every hand is empty, then settle by card points (88 is par) and yaku. The highest total after twelve months wins.',
  'hana.cult': 'Many yaku are named after seasonal customs and poems: Flower Viewing, Moon Viewing, Sugawara.',
  'nflow.t': 'Play to the end', 'nflow.b': 'Capture just as in Koi-Koi — but nobody stops early! Play goes on until all three hands are empty, kon.', 'nflow.task': 'Tap a hand card that can capture', 'nflow.ok': 'Clover takes clover — and the boar comes along. A feast, kon!', 'nflow.ng': 'That month isn’t on the field. Look for the bush clover, kon.',
  'npts.t': 'Points and 88', 'npts.b': 'Bright 20, Animal 10, Ribbon 5, Chaff 1. With three players 88 is par; anything above it is your gain, kon.', 'npts.task': 'Of the four willows, tap the Animal (10)', 'npts.ok': 'The swallow is the Animal, 10 points! It zips through the rain, kon.', 'npts.ng': 'Another kind. The bird is the Animal, kon.',
  'nyaku.t': 'Making yaku', 'nyaku.b': 'Yaku are counted at the end. Sugawara, for one, is the crane, the warbler and the cherry curtain: 30 points, kon.', 'nyaku.task': 'You played a cherry chaff. Capture the card that makes Sugawara', 'nyaku.ok': 'Sugawara, 30 points! A spring feast — my tail is in full bloom.', 'nyaku.ng': 'Take the cherry with the curtain to complete Sugawara, kon.',
  'nscore.t': 'Yaku pay twice', 'nscore.b': 'Each of the other two pays you your yaku’s points — so yaku count double! You pay theirs too, kon.', 'nscore.task': 'You have Boar-Deer-Butterfly (20). How much from the two others?', 'nscore.ok': '20 × 2 = 40! Nobody counts faster than me, kon.', 'nscore.ng': '20 from each of two players. Add them up, kon.',
  'oicho.origin': 'Japan (Edo period on)', 'oicho.players': 'A dealer and players (4 at this table)', 'oicho.time': 'About 1 min a round, 15 min for 12',
  'oicho.hist': 'A number game first played with “kabu” cards; hanafuda works too with the 40 cards of months 1–10. “Oicho” (8) is said to come from the Portuguese “oito”.',
  'oicho.win': 'Each player faces the dealer one to one: the higher last digit of the total wins. Kabu (9) is the best. You play with point stones.',
  'oicho.cult': 'Old card-number names live on in Japanese sayings, such as “from pin to kiri” — from top to bottom.',
  'onum.t': 'The month is the number', 'onum.b': 'Only months 1–10 are used: 40 cards. The month is the number, and October’s maple counts as 0, kon.', 'onum.task': 'Tap the 9 (September)', 'onum.ok': 'Chrysanthemum is September: 9! The kabu number, kon.', 'onum.ng': 'Another month. Chrysanthemum is September, kon.',
  'oval.t': 'Only the last digit', 'oval.b': 'Only the last digit of the total counts: 8 + 7 = 15 is 5 (goke). 9 is kabu, the best, kon!', 'oval.task': 'What are these two worth?', 'oval.ok': '8 + 7 = 15, last digit 5 (goke)! Toss the tens away, kon.', 'oval.ng': 'Add them: 15. Keep only the last digit, kon.',
  'obet.t': 'Players bet on a pile', 'obet.b': 'The dealer lays four piles face up; each player picks one and bets stones. The dealer plays everyone at once, kon.', 'obet.task': 'Tap a pile to bet on', 'obet.ok': 'Bet placed! Now we wait for the next card — my tail is wagging.',
  'odraw.t': 'A third card?', 'odraw.b': 'With 3 or less you must draw, with 7 or more you can’t, and at 4–6 you decide. Never more than three cards, kon.', 'odraw.task': 'Pine (1) and plum (2): 3. What now?', 'odraw.ok': '3 or less always draws! No need to worry, kon.', 'odraw.ng': 'At 3 or less you must take one more, kon.',
  'osp.t': 'Shippin and Kuppin', 'osp.b': 'A player’s first two cards 4 and 1 are “Shippin”: a win. The dealer’s 9 and 1 are “Kuppin”: the dealer wins. Three of a number, “Arashi”, pays triple, kon.', 'osp.task': 'Tap the Shippin pile', 'osp.ok': 'Wisteria (4) and pine (1): Shippin! It wins without a draw, kon.', 'osp.ng': 'Look for 4 and 1 — wisteria and pine, kon.',
  'odeal.t': 'Against the dealer', 'odeal.b': 'At last the dealer turns the hidden card and faces each player: the higher number wins, the same number is a tie, kon.', 'odeal.task': 'The dealer has Shichiken (7). Tap the pile that wins', 'odeal.ok': 'Oicho (8) beats the dealer’s 7! Your stones come back, kon.', 'odeal.ng': 'Find a number above the dealer’s 7 — the 8, kon.',
  you: 'You', field: 'Field', hand: 'Hand', caps: 'Your captures', opp1: 'AI 1’s captures', dealer: 'Dealer', yours: 'Your pile',
},
};
const KEYS = Object.keys(RV.ja);
self.HF_RULES_V = { RV, KEYS, add(L, arr) { if (arr.length !== KEYS.length) console.warn('rules-v', L, arr.length, KEYS.length); RV[L] = {}; KEYS.forEach((k, i) => { RV[L][k] = arr[i]; }); } };
const r = k => { const L = A.LANG(); return (RV[L] && RV[L][k]) || RV.en[k] || k; };
const E = s => A.esc(s), T = (k, v) => A.t(k, v);
const FACE = '../../images/atlas/av/momiji-0.webp';
// the shared course shows its own ✓ / ✗ mark beside the message (a face here would squeeze the text on a phone)
const say = k => E(r(k));

function row(label, ids, cls, extra) {
  return `<div class="hfr-row"><b>${E(label)}</b><div class="hfr-cards">${ids.map(id => `<div class="hf ${cls || ''}" data-id="${id}" ${extra ? extra(id) : ''}>${C.face(id)}</div>`).join('')}</div></div>`;
}
// two short rows side by side (one line of cards)
const pair = (l1, ids1, l2, ids2) => `<div class="hfr-pair">${row(l1, ids1)}${row(l2, ids2)}</div>`;
function board(api, html) {
  const b = api.board;
  b.innerHTML = `<div class="hfr">${html}</div>`;
  const w = b.clientWidth || 400, h = b.clientHeight || 300;
  // each block (a row of cards, a pair of rows, or a row of piles) is one line of cards; piles add their frame and label
  const blocks = [...b.querySelectorAll('.hfr > .hfr-row, .hfr > .hfr-piles, .hfr > .hfr-pair')];
  const rows = blocks.length || 1;
  let cw = 150;
  for (const bl of blocks) {
    const n = bl.querySelectorAll('.hf').length || 1, piles = bl.classList.contains('hfr-piles') ? bl.children.length : 0, pairGap = bl.classList.contains('hfr-pair') ? 24 : 0;
    const cg = parseFloat(getComputedStyle(bl.querySelector('.hfr-cards') || bl).columnGap) || 8;   // the row's own gap (phones held sideways: narrower)
    cw = Math.min(cw, (w - 8 - pairGap - piles * 16 - Math.max(0, piles - 1) * 8 - (piles ? (n - piles) * 4 : (n - 1) * cg)) / n);
  }
  // the buttons may wrap to two lines on a phone: measure them
  const bt = b.querySelector('.hfr-btns'), extra = (bt ? bt.offsetHeight + 8 : 0) + (b.querySelector('.hfr-piles') ? 34 : 0);
  cw = Math.max(32, Math.min(cw, (h - extra - rows * 30 - 16) / rows / 1.656));
  b.style.setProperty('--rcw', cw + 'px');
  shrinkFit(b); requestAnimationFrame(() => shrinkFit(b));
}
// then shrink until every card and button is inside the board (the shared course gives the board less room on a phone in landscape)
function shrinkFit(b) {
  const over = () => { const r = b.getBoundingClientRect(); if (!r.height) return false; return [...b.querySelectorAll('.hf, .mbtn')].some(e => { const q = e.getBoundingClientRect(); return q.bottom > r.bottom + 1 || q.top < r.top - 1 || q.right > r.right + 1 || q.left < r.left - 1; }); };
  let c = parseFloat(b.style.getPropertyValue('--rcw')) || 60;
  for (let k = 0; k < 14 && c > 22 && over(); k++) { c = Math.floor(c * .93); b.style.setProperty('--rcw', c + 'px'); }
}
const btns = list => `<div class="hfr-btns">${list.map(([a, lab]) => `<button type="button" class="mbtn" data-a="${a}">${E(lab)}</button>`).join('')}</div>`;
const tapCard = (api, sel, good, okK, ngK, also) => {
  api.board.onclick = e => {
    const c = e.target.closest(sel); if (!c) return;
    if (good(+c.dataset.id, c)) { c.classList.add('ok'); (also || []).forEach(id => api.board.querySelectorAll(`.hf[data-id="${id}"]`).forEach(x => x.classList.add('ok'))); api.ok(say(okK)); }
    else if (ngK) api.ng(say(ngK));
  };
};
const tapBtn = (api, good, okK, ngK) => { api.board.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === good) { b.classList.add('go'); api.ok(say(okK)); } else api.ng(say(ngK)); }; };
// おいちょかぶ: the number on the card
const nb = id => `data-n="${(HF.month(id) + 1) % 10}"`;   // October (maple) counts 0

const PAGES = {
  hachi: [
    { id: 'hpts', setup(api) { board(api, row('', [45, 41, 42, 28])); tapCard(api, '.hf', id => id === 28, 'hpts.ok', 'hpts.ng'); } },
    { id: 'hfield', setup(api) { board(api, row(r('field'), [44, 13, 22, 30, 38, 6]) + btns([['ko', T('v.f.ko')], ['oba', T('v.f.oba')], ['zeppa', T('v.f.zeppa')]])); tapBtn(api, 'zeppa', 'hfield.ok', 'hfield.ng'); } },
    { id: 'htey', setup(api) { board(api, row(r('hand'), [0, 1, 2, 12, 16, 20, 24]) + btns([['kuttsuki', T('v.y.kuttsuki')], ['sanbon', T('v.y.sanbon')], ['teshi', T('v.y.teshi')]])); tapBtn(api, 'sanbon', 'htey.ok', 'htey.ng'); } },
    { id: 'hdeki', setup(api) { board(api, pair(r('caps'), [1, 5], r('hand'), [11]) + row(r('field'), [9, 10, 30, 46])); tapCard(api, '.hfr > .hfr-row .hf', id => id === 9, 'hdeki.ok', 'hdeki.ng', [11]); } },
    { id: 'hsage', setup(api) { board(api, row(r('caps'), [21, 33, 37]) + pair(r('opp1'), [0, 8, 28], r('field'), [44]) + btns([['sage', T('v.h.sage')], ['stop', T('v.h.stop')]])); tapBtn(api, 'stop', 'hsage.ok', 'hsage.ng'); } },
    { id: 'hend', setup(api) { board(api, `<div class="hfr-btns col">${[[0, 100], [1, 90], [2, 74]].map(([p, n]) => `<button type="button" class="mbtn" data-a="${p}">${E(p === 0 ? r('you') : T('v.ai', { n: p }))}　${E(T('v.pt', { n }))}</button>`).join('')}</div>`); tapBtn(api, '2', 'hend.ok', 'hend.ng'); } },
  ],
  hana: [
    { id: 'nflow', setup(api) { board(api, row(r('field'), [24, 13, 33, 6]) + row(r('hand'), [46, 25, 3])); tapCard(api, '.hfr-row:last-child .hf', id => id === 25, 'nflow.ok', 'nflow.ng', [24]); } },
    { id: 'npts', setup(api) { board(api, row('', [43, 42, 41, 40])); tapCard(api, '.hf', id => id === 41, 'npts.ok', 'npts.ng'); } },
    { id: 'nyaku', setup(api) { board(api, pair(r('caps'), [0, 4], r('hand'), [11]) + row(r('field'), [10, 8, 18, 34])); tapCard(api, '.hfr > .hfr-row .hf', id => id === 8, 'nyaku.ok', 'nyaku.ng', [11]); } },
    { id: 'nscore', setup(api) { board(api, row(r('caps'), [24, 36, 20]) + btns([['20', T('v.pt', { n: 20 })], ['40', T('v.pt', { n: 40 })], ['60', T('v.pt', { n: 60 })]])); tapBtn(api, '40', 'nscore.ok', 'nscore.ng'); } },
  ],
  oicho: [
    { id: 'onum', setup(api) { board(api, row('', [28, 32, 36, 4], 'num', nb)); tapCard(api, '.hf', id => id === 32, 'onum.ok', 'onum.ng'); } },
    { id: 'oval', setup(api) { board(api, row('', [28, 24], 'num', nb) + btns([['9', T('v.o.n9')], ['5', T('v.o.n5')], ['0', T('v.o.n0')]])); tapBtn(api, '5', 'oval.ok', 'oval.ng'); } },
    { id: 'obet', setup(api) {
      board(api, `<div class="hfr-piles">${[16, 37, 0, 26].map((id, i) => `<button type="button" class="hfr-pile" data-p="${i}"><b>${E(T('v.o.pile' + i))}</b><div class="hf num" ${nb(id)}>${C.face(id)}</div></button>`).join('')}</div>`);
      api.board.onclick = e => { const p = e.target.closest('[data-p]'); if (!p) return; p.classList.add('ok'); api.ok(say('obet.ok')); };
    } },
    { id: 'odraw', setup(api) { board(api, row(r('yours'), [0, 4], 'num', nb) + btns([['stand', T('v.o.stand')], ['draw', T('v.o.draw')]])); tapBtn(api, 'draw', 'odraw.ok', 'odraw.ng'); } },
    { id: 'osp', setup(api) {
      board(api, `<div class="hfr-piles">${[[13, 1], [27, 9], [33, 34]].map((ids, i) => `<button type="button" class="hfr-pile" data-p="${i}"><b>${E(T('v.o.pile' + i))}</b><div class="hfr-cards">${ids.map(id => `<div class="hf num" ${nb(id)}>${C.face(id)}</div>`).join('')}</div></button>`).join('')}</div>`);
      api.board.onclick = e => { const p = e.target.closest('[data-p]'); if (!p) return; if (p.dataset.p === '0') { p.classList.add('ok'); api.ok(say('osp.ok')); } else api.ng(say('osp.ng')); };
    } },
    { id: 'odeal', setup(api) {
      board(api, row(r('dealer'), [25, 37], 'num', nb) + `<div class="hfr-piles">${[[18, 6], [29, 38], [17, 5]].map((ids, i) => `<button type="button" class="hfr-pile" data-p="${i}"><b>${E(T('v.o.pile' + i))}</b><div class="hfr-cards">${ids.map(id => `<div class="hf num" ${nb(id)}>${C.face(id)}</div>`).join('')}</div></button>`).join('')}</div>`);
      api.board.onclick = e => { const p = e.target.closest('[data-p]'); if (!p) return; if (p.dataset.p === '1') { p.classList.add('ok'); api.ok(say('odeal.ok')); } else api.ng(say('odeal.ng')); };
    } },
  ],
};
const ICON = { hachi: 28, hana: 8, oicho: 32 };
// the RuleTour pages of one course (the intro first)
function pages(c) {
  const out = [{ id: c + '-intro', title: () => E(A.t('title')) + ` <small>${E(T('g.' + c))}</small>`, body: () => '',
    html: () => RuleTour.intro({ img: C.artSrc(ICON[c]), origin: E(r(c + '.origin')), players: E(r(c + '.players')), time: E(r(c + '.time')), history: E(r(c + '.hist')), win: E(r(c + '.win')), culture: E(r(c + '.cult')), lang: A.LANG() }) }];
  PAGES[c].forEach(P => out.push({ id: P.id, title: () => E(r(P.id + '.t')), body: () => say(P.id + '.b'), task: () => E(r(P.id + '.task')), setup: P.setup }));
  return out;
}
window.HFVRules = { pages, r };
// sanity: every oicho value used above (pile sums) — see tools/test-variants.js for the rules themselves
void V;
})();
