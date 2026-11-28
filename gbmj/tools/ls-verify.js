// 国標麻将のレッスンの検査：node gbmj/tools/ls-verify.js [seed…]
// 各レッスンを台本どおりに打ち、判断ごとに盤の事実で確かめる。
//   打牌：聴牌にできるなら「8点以上で上がれる待ちの残り枚数」、できないなら「8点の聴牌に届くツモの残り枚数」の最大が答えと同じ集まり、
//         2番目は半分以下。守りの問い（safe）は「向聴数を落とさない打牌のうち、相手の8点の道に使えない牌」が答えと同じ集まり。
//         AI（Lv.20）の打牌が答えに入るかも見る（守りの問いは参考）。
//   鳴き・パス・和了：その選択肢があるか。パスの問いは「ロンすると8点未満」、和了の問いは8点以上。
//   点の問い：fan.js の計算と選択肢の答えが一致し、ほかの選択肢は違う値。
//   文：14言語そろっているか、問いの数、{x} の置き場所、日本語の長さ・語尾（〜だよ・〜よ の連続、命令口調）。
const D = require('../ls-data.js'), GB = require('../engine.js'), F = require('../fan.js'), GBAI = require('../ai.js');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const fs = require('fs'), path = require('path');
for (const l of LANGS.slice(2)) { const f = path.join(__dirname, '../ls-text', l + '.js'); if (fs.existsSync(f)) { global.GBLsData = D; require(f); } }
const NM = t => t >= 27 ? 'ESWNPFC'[t - 27] : (t % 9 + 1) + 'mps'[(t / 9) | 0];
const T = GB.T;
let bad = 0; const fail = (id, m) => { bad++; console.log('  NG', id, m); };

function visible(r) { const c = new Array(34).fill(0); for (let i = 0; i < 4; i++) { for (const d of r.P[i].discards) if (!d.claimed) c[T(d.id)]++; for (const m of r.P[i].melds) for (const id of m.ids) c[T(id)]++; } return c; }
function tenpaiV8(hand, melds, un) {
  let v8 = 0, vall = 0;
  for (const w of F.waits(hand, melds.length)) { const x = F.calc({ melds, hand, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); vall += un(w); if (x.ok && x.pts >= 8) v8 += un(w); }
  return { v8, vall };
}
function discardTable(r) {
  const me = r.P[0], hand = me.hand.map(T), melds = r.meldsOf(0), vis = visible(r), cnt = GB.counts(hand);
  const un = t => Math.max(0, 4 - cnt[t] - vis[t]);
  const rows = [];
  for (const d of [...new Set(hand)]) {
    const h = hand.slice(); h.splice(h.indexOf(d), 1);
    const sh = GB.shanten(GB.counts(h), melds.length);
    let v8 = 0;
    if (sh === 0) v8 = tenpaiV8(h, melds, un).v8;
    else if (sh === 1) {   // 8点の聴牌に届くツモの残り枚数
      for (let x = 0; x < 34; x++) { const u = un(x) - (x === d ? 0 : 0); if (u <= 0) continue; const h2 = h.concat([x]); let ok = false;
        for (const d2 of new Set(h2)) { const h3 = h2.slice(); h3.splice(h3.indexOf(d2), 1); if (GB.shanten(GB.counts(h3), melds.length)) continue; if (tenpaiV8(h3, melds, un).v8 > 0) { ok = true; break; } }
        if (ok) v8 += u; }
    }
    rows.push({ d, sh, v8 });
  }
  return rows;
}
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
function checkTurn(ls, b, r, k, seed) {
  const held = new Set(r.P[0].hand.map(T)), ans = D.P(b.ok.d).filter(t => held.has(t)), rows = discardTable(r), mn = Math.min(...rows.map(x => x.sh));
  const at = rows.filter(x => x.sh === mn);
  if (b.safe) {
    const dang = t => b.safe.tiles ? D.P(b.safe.tiles).includes(t) : ((t < 27 && 'mps'[(t / 9) | 0] === b.safe.suit) || (b.safe.honors && t >= 27));
    // 相手の副露が言うとおりか（一色：副露がすべてその色、三色：その2つの順子）
    const ms = r.P[b.safe.seat].melds;
    if (b.safe.suit && !ms.every(m => 'mps'[(m.t / 9) | 0] === b.safe.suit)) fail(ls.id, 'safe: melds not one suit');
    const safe = at.filter(x => !dang(x.d)).map(x => x.d);
    if (!sameSet(safe, ans)) fail(ls.id, `beat ${k}: safe set ${safe.map(NM)} ≠ answer ${ans.map(NM)}`);
    if (at.length < 3) fail(ls.id, `beat ${k}: only ${at.length} discards keep the shanten`);
    return `safe ${ans.map(NM)} among ${at.map(x => NM(x.d)).join(' ')}`;
  }
  const best = Math.max(...at.map(x => x.v8));
  const win = at.filter(x => x.v8 === best).map(x => x.d);
  if (best <= 0) fail(ls.id, `beat ${k}: no discard keeps an 8-point way`);
  if (!sameSet(win, ans)) fail(ls.id, `beat ${k}: best ${win.map(NM)} (${best}) ≠ answer ${ans.map(NM)}`);
  const second = Math.max(0, ...at.filter(x => !win.includes(x.d)).map(x => x.v8));
  if (second > best * 0.67) fail(ls.id, `beat ${k}: margin small (${best} vs ${second})`);
  if (rows.length < 3 && !b.two) fail(ls.id, `beat ${k}: fewer than 3 choices`);
  const ai = GBAI.create({ level: 20, seed }).decide(r, 0, r.options(0));
  const aiOk = ai.type === 'discard' && ans.includes(T(ai.id));
  if (!aiOk) fail(ls.id, `beat ${k}: AI Lv.20 discards ${ai.type === 'discard' ? NM(T(ai.id)) : ai.type}`);
  return `${mn ? 'shanten ' + mn + ' acc8' : 'tenpai v8'} ${best} vs ${second}, AI ${aiOk ? 'agrees' : 'differs'}`;
}
function winOf(r) {   // 次の自分の和了（いま出ている捨て牌でロン）の計算
  return r.score(0, r.discard, 'ron');
}
function checkQuiz(ls, b, r, k) {
  const truth = b.q === 'skip' ? null : b.q === 'pts' ? winOf(r).pts : b.q === 'total' ? winOf(r).total : b.q === 'payer' ? winOf(r).total + 8
    : b.q === 'payDeal' ? b.pts + 8 : b.q === 'payOther' ? 8 : b.q === 'payTsumo' ? b.pts + 8 : NaN;
  if (b.q === 'skip') {
    const x = winOf(r), ids = x.fans.map(f => f.id);
    b.choices.forEach((c, i) => { const inIt = ids.includes(c.fan); if (i === b.ans ? inIt : !inIt) fail(ls.id, `quiz ${k}: fan ${c.fan} ${inIt ? 'is' : 'is not'} counted`); });
    return `skip: counted ${ids.join(',')}`;
  }
  b.choices.forEach((c, i) => { if (i === b.ans ? c !== truth : c === truth) fail(ls.id, `quiz ${k}: choice ${c} vs truth ${truth}`); });
  return `quiz ${b.q} = ${truth}`;
}
function run(ls, seed) {
  const r = D.makeRound(ls, seed), beats = ls.beats.slice(); let k = 0; const notes = [];
  for (let guard = 0; guard < 400; guard++) {
    if (r.phase === 'end') break;
    if (ls.end === 'beats' && !beats.length) break;
    for (const p of r.waiting().filter(x => x !== 0)) { if (r.phase === 'end' || !r.waiting().includes(p)) continue; r.act(p, D.botAct(r, p)); }
    if (r.phase === 'end' || !r.waiting().includes(0)) continue;
    r.audit();
    const b = beats[0], ph = r.phase === 'turn' ? 'turn' : 'claim';
    if (b && b.on === 'quiz') { notes.push(checkQuiz(ls, b, r, k)); beats.shift(); k++; continue; }
    if (!b || b.on !== ph) { r.act(0, ph === 'claim' ? { type: 'pass' } : { type: 'discard', id: r.drawn }); continue; }
    beats.shift();
    const opts = r.options(0);
    let a;
    if (b.ok.d) { notes.push(checkTurn(ls, b, r, k, seed)); const ts = D.P(b.ok.d); a = opts.find(o => o.type === 'discard' && ts.includes(T(o.id))); if (!a) { fail(ls.id, `beat ${k}: no such tile`); return notes; } }
    else {
      const want = b.ok.act === 'hu' ? 'hu' : b.ok.act;
      a = opts.find(o => o.type === want);
      if (!a) { fail(ls.id, `beat ${k}: no option ${want} (have ${opts.map(o => o.type)})`); return notes; }
      if (want === 'pass') { const h = opts.find(o => o.type === 'hu'); if (!h || !h.low) fail(ls.id, `beat ${k}: pass beat without a low win`); else notes.push(`pass (ron would be ${h.pts})`); }
      if (want === 'hu') { if (a.low) fail(ls.id, `beat ${k}: win under 8`); notes.push(`win ${a.pts}${a.fan.flowers ? '+' + a.fan.flowers : ''} (${a.fan.fans.map(f => f.id).join(',')})`);
        const g = D.TX.ja.ls[ls.id].b[k][1], m = /(\d+)点です/.exec(g); if (m && ls.cat !== 'cnt' && +m[1] !== a.pts) fail(ls.id, `beat ${k}: text says ${m[1]} but ${a.pts}`); }
      if (want === 'chi') a = opts.find(o => o.type === 'chi');
    }
    r.act(0, a); k++;
  }
  if (beats.length) fail(ls.id, `beats left: ${beats.length}`);
  if (ls.end === 'hand' && !(r.result && r.result.type === 'win' && r.result.p === 0)) fail(ls.id, 'the hand did not end with your win');
  return notes;
}
function checkText(ls) {
  for (const l of LANGS) {
    const X = D.TX[l]; if (!X) { fail(ls.id, 'no text ' + l); continue; }
    const x = X.ls && X.ls[ls.id]; if (!x) { fail(ls.id, 'no lesson text ' + l); continue; }
    if (!x.t || !x.p || !x.i || !x.i.length) fail(ls.id, l + ': title/point/intro');
    if (!x.b || x.b.length !== ls.beats.length) fail(ls.id, `${l}: ${x.b ? x.b.length : 0} beats of text for ${ls.beats.length}`);
    else x.b.forEach((b, i) => { if (b.length !== 3 || b.some(s => !s)) fail(ls.id, `${l}: beat ${i} text`); if (/\{x\}/.test(b[1]) || (/\{x\}/.test(b[2]) && !(ls.beats[i].on === 'quiz' || ls.beats[i].safe))) fail(ls.id, `${l}: {x} out of place`); });
    for (const k of ['next', 'start', 'hint', 'quit', 'now', 'pass', 'fail', 'list', 'again', 'nextL', 'line', 'say100', 'sayPass', 'sayFail', 'title', 'new', 'best', 'qn', 'wrongQ']) if (!X.ui || !X.ui[k]) fail(ls.id, l + ': ui.' + k);
    for (const c of D.CATS) if (!X.cats || !X.cats[c]) fail(ls.id, l + ': cat ' + c);
  }
  // 日本語の文：長さと語尾
  const x = D.TX.ja.ls[ls.id], all = x.i.concat(...x.b);
  for (const s of all) {
    if (s.length > 110) fail(ls.id, 'ja too long (' + s.length + '): ' + s.slice(0, 20));
    if (/(しろ|なさい|だろう?[。！]|せよ)/.test(s)) fail(ls.id, 'ja rough ending: ' + s.slice(0, 24));
  }
  const ends = all.map(s => /(だよ|よ)[。！]?$/.test(s.trim()));
  for (let i = 1; i < ends.length; i++) if (ends[i] && ends[i - 1]) fail(ls.id, 'ja: 〜よ twice in a row');
  const yo = ends.filter(Boolean).length; if (yo > 1) fail(ls.id, 'ja: 〜よ ' + yo + ' times');
}
const seeds = process.argv.slice(2).map(Number); if (!seeds.length) seeds.push(1, 2, 3);
let n = 0;
for (const ls of D.LESSONS) {
  checkText(ls);
  for (const s of seeds) { const notes = run(ls, s); if (s === seeds[0]) console.log(ls.id, '|', notes.join(' | ')); n++; }
}
// 重ならない：同じ手牌（種類）のレッスンがない
const keys = D.LESSONS.map(l => D.P(l.pos.me + (l.pos.drawn || '')).sort((a, b) => a - b).join());
keys.forEach((k, i) => { if (keys.indexOf(k) !== i) fail(D.LESSONS[i].id, 'same hand as ' + D.LESSONS[keys.indexOf(k)].id); });
console.log(bad ? `${bad} problem(s)` : `all ${D.LESSONS.length} lessons OK (${n} runs)`);
process.exit(bad ? 1 : 0);
