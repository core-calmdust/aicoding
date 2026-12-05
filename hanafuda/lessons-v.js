/* 花札の追加ルールのレッスン — 八八・花合わせ・おいちょかぶ (hanafuda/lessons-v.js)
   lessons.js の一覧の上の「ルールの切り替え」で選ぶ。各ルール：準備（読むだけ）＋採点つき3問。
   答えは tools/lesson-v-verify.js で確かめる（取る札＝点と役の計算、下げ・3枚目＝AI の読み・数え上げ）。
   進み具合は こいこい と同じ aicoding-hanafuda-lessons（id はルールごとの接頭辞つき）。 */
(function () {
'use strict';
const A = window.HFApp, HF = window.HF, C = window.HFCards;
const STORE = 'aicoding-hanafuda-lessons';
// rows: [label key, card ids, opts]; tapRow: the row to tap; btns: [[value, label key]]
const CATS = {
  hachi: { prep: { id: 'hp', rows: [['cards', [0, 1, 2, 12, 13, 20, 24]]] }, items: [
    { id: 'h1', rows: [['caps', [1, 5]], ['played', [11]], ['field', [8, 9, 30, 46]]], tapRow: 2, only: [8, 9], ans: 9 },
    { id: 'h2', rows: [['hand', [4, 5, 6, 20, 21, 36, 37]]], btns: [['sanbon', 'v.y.sanbon'], ['kuttsuki', 'v.y.kuttsuki'], ['haneken', 'v.y.haneken']], ans: 'haneken' },
    { id: 'h3', rows: [['caps', [1, 5, 9, 2, 6]], ['opp1', [21, 37, 14, 18]], ['field', [33, 34, 44, 26]]], btns: [['sage', 'v.h.sage'], ['stop', 'v.h.stop']], ans: 'stop' },
  ] },
  hana: { prep: { id: 'np', rows: [['cards', [0, 4, 8]], ['cards', [24, 36, 20]]] }, items: [
    { id: 'n1', rows: [['caps', [0, 4]], ['field', [8, 28, 13, 46]], ['hand', [10, 30, 14]]], tapRow: 2, ans: 10 },
    { id: 'n2', rows: [['opp1', [24, 36]], ['field', [20, 29, 13, 46]], ['hand', [23, 30]]], tapRow: 2, ans: 23 },
    { id: 'n3', rows: [['field', [8, 9, 10, 45]], ['hand', [3, 30, 11]]], tapRow: 1, ans: 11 },
  ] },
  oicho: { prep: { id: 'op', rows: [['cards', [36, 0, 4, 8]], ['cards', [24, 28, 32]]], num: true }, items: [
    { id: 'o1', rows: [['yours', [12, 36]]], num: true, btns: [['stand', 'v.o.stand'], ['draw', 'v.o.draw']], ans: 'draw' },
    { id: 'o2', rows: [['yours', [13, 0]]], num: true, btns: [['stand', 'v.o.stand'], ['draw', 'v.o.draw']], ans: 'stand' },
    { id: 'o3', rows: [['piles', [9, 2, 20, 33]]], num: true, tapRow: 0, ans: 2 },
  ] },
};
const LV = {
ja: {
  'c.hachi': '八八', 'c.hachi.d': '出来役の取り方、手役の見分け方、下げるか勝負かの判断。', 'c.hana': '花合わせ', 'c.hana.d': '役になる取り方、相手の役のじゃま、場に3枚ある月。', 'c.oicho': 'おいちょかぶ', 'c.oicho.d': '3枚目を引くか、シッピン、どの場札に多く張るか。',
  'hp.t': '光・タネ・短冊・カス', 'hp.b': '上の7枚は左から光（20点）・短冊（5点）・カス（1点）・タネ（10点）…。点の合計を88点と比べるのが八八の精算です。',
  'h1.t': '光か、出来役か', 'h1.q': '松と梅の赤短を持っています。桜のカスを出すと場の桜は2枚。どちらを取りますか？', 'h1.ok': '桜の短冊で赤短の完成、7貫（84文）を2人からもらえます。光の20点より、出来役のほうがずっと大きい。', 'h1.ng': '桜に幕は20点ですが、桜の短冊なら赤短の完成で7貫×2人。出来役を優先しましょう。',
  'h2.t': '手役を見分ける', 'h2.q': '配られた7枚です。この手役はどれ？', 'h2.ok': '梅が3枚、牡丹が2枚、紅葉が2枚で「3・2・2」＝はねけん、7貫です。', 'h2.ng': '月ごとの枚数を数えると3・2・2。この形は「はねけん」（7貫）です。',
  'h3.t': '下げるのは危ない', 'h3.q': '赤短ができました。AI 1は牡丹と紅葉の青短を持ち、場に菊の青短があります。', 'h3.ok': 'AI 1は菊の札で青短。下げたあとに作られると、あなた1人で2人分を払います。勝負で7貫を確保。', 'h3.ng': '下げたあとAI 1が菊の青短を取ると、あなたが1人で14貫を払うことに。ここは勝負です。',
  'np.t': '役は札の組み合わせ', 'np.b': '上は表菅原（松に鶴・梅に鶯・桜に幕、30点）、下は猪鹿蝶（20点）。役の点は、ほかの2人から1人ずつもらいます。',
  'n1.t': 'いちばん得な取り方', 'n1.q': "鶴と鶯を持っています。どの手札で取るのがいちばん得？", 'n1.ok': "桜のカスで桜に幕。表菅原（30点）がそろい、幕は光で20点。", 'n1.ng': "芒に月は20点だけで役になりません。桜に幕なら表菅原30点＋20点。",
  'n2.t': '相手の役をじゃまする', 'n2.q': 'AI 1は猪と鹿を持っています。場に牡丹に蝶と芒に雁。どちらを取りますか？', 'n2.ok': '牡丹のカスで蝶を取れば、AI 1の猪鹿蝶（2人から20点ずつ）を止められます。点も同じ10点です。', 'n2.ng': '雁も10点ですが、蝶を残すとAI 1が猪鹿蝶を作るかも。同じ10点なら蝶です。',
  'n3.t': '場に3枚ある月', 'n3.q': '場に桜が3枚あります。どの手札を出しますか？', 'n3.ok': '4枚目の桜を出すと3枚まとめて取れます。幕（20点）と短冊も一度に手に入ります。', 'n3.ng': '桜のカスなら場の桜3枚をまとめて取れます。幕も短冊もついてきます。',
  'op.t': '数の呼び名', 'op.b': '紅葉は0（ブタ）、松1（ピン）、梅2（ニゾウ）、桜3（サンタ）…芒8（オイチョ）、菊9（カブ）。月がそのまま数です。',
  'o1.t': '4は引く？', 'o1.q': '藤（4）と紅葉（0）で4（ヨツヤ）。もう1枚引きますか？', 'o1.ok': "4で止めると親に負けやすい（全通りの計算で、止めると1回あたり−0.38、引くと−0.21）。3枚目は5〜9になるのも0〜3になるのも半々ですが、引いたほうが損が小さい。", 'o1.ng': "4で止めると親に勝てることが少ない。半々でも5以上を狙って引いたほうが得です。",
  'o2.t': 'シッピン', 'o2.q': '藤（4）と松（1）。合計は5ですが…', 'o2.ok': '4と1の「シッピン」。3枚目を引くと消えてしまうので、止めれば勝ちです。', 'o2.ng': '3枚目を引くとシッピンが消えます。このまま止めるのが正解。',
  'o3.t': 'どこに多く張る？', 'o3.q': '場札は桜・松・牡丹・菊。いちばん多く張りたいのは？', 'o3.ok': '1の松は、2枚目が4ならシッピン。6,000回の勝負で、子が勝ち越したのは1と4の場札だけでした。', 'o3.ng': '9の菊は強そうでも、2枚目しだいでほぼ五分。シッピンの見込みがある1（松）が有利です。',
  cards: '札', caps: 'あなたの取り札', played: '出した札', field: '場', hand: '手札', opp1: 'AI 1の取り札', yours: 'あなたの場札', piles: '場札',
},
en: {
  'c.hachi': 'Hachi-hachi', 'c.hachi.d': 'Taking card-set yaku, spotting hand yaku, and stop or go on.', 'c.hana': 'Hana-awase', 'c.hana.d': 'Captures that make yaku, blocking a rival, three of a month.', 'c.oicho': 'Oicho-kabu', 'c.oicho.d': 'A third card or not, Shippin, and which pile to back.',
  'hp.t': 'Brights, Animals, Ribbons, Chaff', 'hp.b': 'From the left: a Bright (20), a Ribbon (5), Chaff (1), an Animal (10)… Hachi-hachi settles your card total against 88.',
  'h1.t': 'A Bright or a yaku?', 'h1.q': 'You hold the pine and plum poetry ribbons. You play a cherry chaff; two cherries are on the field. Which do you take?', 'h1.ok': 'The cherry ribbon completes Poetry Ribbons: 7 kan (84 mon) from each of two. Far more than a 20-point Bright.', 'h1.ng': 'The curtain is 20 points, but the cherry ribbon makes Poetry Ribbons: 7 kan × 2. Yaku first.',
  'h2.t': 'Spot the hand yaku', 'h2.q': 'Your seven dealt cards. Which hand yaku?', 'h2.ok': 'Three plums, two peonies, two maples: 3-2-2 is Full House, 7 kan.', 'h2.ng': 'Count each month: 3, 2, 2. That shape is Full House (7 kan).',
  'h3.t': 'Going on is risky', 'h3.q': 'You made Poetry Ribbons. AI 1 has the peony and maple blue ribbons; the chrysanthemum blue ribbon is on the field.', 'h3.ok': 'Any chrysanthemum gives AI 1 Blue Ribbons — after “go on” you’d pay both shares alone. Stop and bank 7 kan.', 'h3.ng': 'If AI 1 takes the chrysanthemum ribbon after you go on, you pay 14 kan alone. Stop here.',
  'np.t': 'Yaku are sets', 'np.b': 'Top: Sugawara (crane, warbler, cherry curtain, 30). Bottom: Boar-Deer-Butterfly (20). Each of the other two pays you a yaku’s points.',
  'n1.t': 'The best capture', 'n1.q': "You hold the crane and the warbler. Which hand card captures best?", 'n1.ok': "Cherry chaff takes the curtain: Sugawara (30) is complete, and the curtain itself is a 20-point Bright.", 'n1.ng': "The moon is 20 points but makes no yaku. The curtain gives Sugawara 30 + 20.",
  'n2.t': 'Block a rival', 'n2.q': 'AI 1 has the boar and deer. The butterfly and the geese are on the field. Which do you take?', 'n2.ok': 'Peony chaff takes the butterfly and stops AI 1’s Boar-Deer-Butterfly (20 from each). Same 10 points, too.', 'n2.ng': 'The geese are 10 points as well, but leaving the butterfly may hand AI 1 a yaku. Take the butterfly.',
  'n3.t': 'Three of a month', 'n3.q': 'Three cherry cards lie on the field. Which hand card do you play?', 'n3.ok': 'The fourth cherry takes all three at once — the curtain (20) and the ribbon too.', 'n3.ng': 'The cherry chaff captures all three cherries, curtain and ribbon included.',
  'op.t': 'Names of the numbers', 'op.b': 'Maple 0 (buta), pine 1 (pin), plum 2 (nizō), cherry 3 (santa)… pampas 8 (oicho), chrysanthemum 9 (kabu). The month is the number.',
  'o1.t': 'Draw at 4?', 'o1.q': 'Wisteria (4) and maple (0): 4 (yotsuya). One more card?', 'o1.ok': "A 4 usually loses to the dealer (counted over every case: standing −0.38 per round, drawing −0.21). A third card is as likely to give 0–3 as 5–9, but drawing loses less.", 'o1.ng': "Standing on 4 rarely beats the dealer. Even at even odds, drawing for 5 or more is better.",
  'o2.t': 'Shippin', 'o2.q': 'Wisteria (4) and pine (1). The total is 5, but…', 'o2.ok': '4 and 1 is Shippin. A third card would spoil it; standing wins.', 'o2.ng': 'A third card cancels Shippin. Stand.',
  'o3.t': 'Where to bet big?', 'o3.q': 'The piles show cherry, pine, peony and chrysanthemum. Which deserves the biggest bet?', 'o3.ok': 'The pine (1) becomes Shippin if a 4 comes. Over 6,000 deals, only piles starting 1 or 4 won on average.', 'o3.ng': 'The 9 looks strong but is about even. The 1 (pine) may become Shippin.',
  cards: 'Cards', caps: 'Your captures', played: 'Played', field: 'Field', hand: 'Hand', opp1: 'AI 1’s captures', yours: 'Your pile', piles: 'Piles',
},
};
const KEYS = Object.keys(LV.ja);
self.HF_LESSONS_V = { LV, KEYS, add(L, arr) { if (arr.length !== KEYS.length) console.warn('lessons-v', L, arr.length, KEYS.length); LV[L] = {}; KEYS.forEach((k, i) => { LV[L][k] = arr[i]; }); } };
const t = k => { const L = A.LANG(); return (LV[L] && LV[L][k]) || LV.en[k] || A.t(k); };
const E = s => A.esc(s);
let prog = {};
const loadP = () => { try { prog = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { prog = {}; } };
const saveP = () => { try { const cur = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; localStorage.setItem(STORE, JSON.stringify(Object.assign(cur, prog))); } catch (e) {} };
const M = () => document.getElementById('lessonModal');
const nb = id => `data-n="${(HF.month(id) + 1) % 10}"`;   // October (maple) counts 0
let rule = 'hachi';
function list(r, head) {
  rule = r; loadP();
  const c = CATS[r], n = c.items.filter(i => prog[i.id]).length, all = [c.prep, ...c.items];
  M().innerHTML = head + `<div class="ls-head"><b>${E(t('c.' + r))}</b><span>${E(t('c.' + r + '.d'))}</span><div class="ls-bar"><i style="width:${100 * n / c.items.length}%"></i></div></div>
    <div class="ls-grid">${all.map((it, i) => { const id0 = it.rows[it.rows.length - 1][1][0]; return `<button type="button" class="ls-item" data-vit="${it.id}"><div class="ls-thumb${it.num || (CATS[r] === CATS.oicho) ? ' num' : ''}">${C.face(id0)}</div><div><small>${i ? 'STEP ' + i : E(A.t('v.l.prep'))} ・ ${E(A.t(prog[it.id] ? 'v.l.done' : 'v.l.todo'))}</small><b>${E(t(it.id + '.t'))}</b><p>${E(t(it.id + (i ? '.q' : '.b')))}</p></div></button>`; }).join('')}</div>
    <div class="modal-actions"><button type="button" class="mbtn" data-close>${E(A.t('close'))}</button></div>`;
  M().dataset.cur = ''; M().dataset.vcur = '';
}
function find(id) { for (const r in CATS) { const c = CATS[r]; if (c.prep.id === id) return { r, it: c.prep, prep: true }; const it = c.items.find(i => i.id === id); if (it) return { r, it }; } return null; }
function item(id) {
  const { r, it, prep } = find(id); rule = r;
  const tapRow = prep ? -1 : it.tapRow;
  const rows = it.rows.map(([lab, ids], ri) => `<div class="hfr-row"><b>${E(t(lab))}</b><div class="hfr-cards">${ids.map(cid => `<div class="hf ${it.num || r === 'oicho' ? 'num ' : ''}${ri === tapRow && (!it.only || it.only.includes(cid)) ? 'tap' : ''}" data-id="${cid}" ${r === 'oicho' ? nb(cid) : ''}>${C.face(cid)}</div>`).join('')}</div></div>`).join('');
  const btns = it.btns ? `<div class="hfr-btns">${it.btns.map(([v, k]) => `<button type="button" class="mbtn" data-va="${v}">${E(A.t(k))}</button>`).join('')}</div>` : '';
  M().innerHTML = `<h2>${E(t(id + '.t'))}</h2><p class="ls-q">${E(t(id + (prep ? '.b' : '.q')))}</p><div class="hfr ls-board">${rows}${btns}</div><div class="ls-fb" id="lsFb"></div>
    <div class="modal-actions"><button type="button" class="mbtn" data-vlist data-ovback-close>${E(A.t('v.l.back'))}</button><button type="button" class="mbtn go" data-vnext style="${prep ? '' : 'display:none'}">${E(A.t(prep ? 'v.l.got' : 'v.l.next'))}</button></div><button type="button" class="ls-quit" data-close>${E(A.t('v.l.quit'))}</button>`;
  const b = M().querySelector('.ls-board');
  const per = Math.max(...it.rows.map(x => x[1].length)), nr = it.rows.length;
  // the answer buttons may wrap on a phone: measure them; cards never below 34px
  const fit = () => { const w = b.clientWidth || 600, h = b.clientHeight || 360, bt = b.querySelector('.hfr-btns'), extra = bt ? bt.offsetHeight + 8 : 0;
    b.style.setProperty('--rcw', Math.max(34, Math.min(120, (w - 24 - (per - 1) * 8) / per, (h - extra - nr * 30 - 16) / nr / 1.656)) + 'px'); };
  // then shrink until the board shows everything (a phone in landscape has little height)
  const fit2 = () => { fit(); let c = parseFloat(b.style.getPropertyValue('--rcw')); for (let k = 0; k < 12 && c > 26 && b.scrollHeight > b.clientHeight + 1; k++) { c = Math.floor(c * .93); b.style.setProperty('--rcw', c + 'px'); } };
  fit2(); requestAnimationFrame(fit2);
  if (prep) { prog[id] = 1; saveP(); }
  M().dataset.cur = ''; M().dataset.vcur = id;
}
function answer(ok, id) {
  const fb = document.getElementById('lsFb');
  fb.innerHTML = `<b class="${ok ? 'ok' : 'ng'}">${E(A.t(ok ? 'v.l.ok' : 'v.l.ng'))}</b> ${E(t(id + (ok ? '.ok' : '.ng')))}`;
  A.sfx(ok ? 'ok' : 'ng');
  if (ok) { prog[id] = 1; saveP(); M().querySelector('[data-vnext]').style.display = ''; }
}
document.addEventListener('click', e => {
  const m = M(); if (!m || !m.contains(e.target)) return;
  const li = e.target.closest('[data-vit]'); if (li) { item(li.dataset.vit); return; }
  if (e.target.closest('[data-vlist]')) { window.HFLsBack = Date.now(); window.HFLessons.open(rule); return; }
  if (e.target.closest('[data-vnext]')) {
    const c = CATS[rule], all = [c.prep.id, ...c.items.map(i => i.id)], i = all.indexOf(m.dataset.vcur);
    if (i + 1 < all.length) item(all[i + 1]); else window.HFLessons.open(rule);
    return;
  }
  const id = m.dataset.vcur; if (!id) return;
  const f = find(id); if (!f || f.prep) return;
  const it = f.it;
  if (m.querySelector('[data-vnext]').style.display === '') return;   // already answered
  const card = e.target.closest('.hf.tap'); if (card && !it.btns) { const ok = +card.dataset.id === it.ans; card.classList.add(ok ? 'ok' : 'bad'); answer(ok, id); return; }
  const ch = e.target.closest('[data-va]'); if (ch && it.btns) { const ok = ch.dataset.va === it.ans; ch.classList.add(ok ? 'go' : 'bad'); answer(ok, id); }
});
window.HFVLessons = { list, CATS, count: r => CATS[r].items.length, passed: r => { loadP(); return CATS[r].items.filter(i => prog[i.id]).length; } };
})();
