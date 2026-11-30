// 国標麻将のルールコースとレッスンの検査（node gbmj/tools/lesson-check.js [id…]）。
// 各ステージを lessons.js と同じ作り方（局面・台本・CPU の捨て方）で頭から打ち、
//   ・牌の数（同じ牌が5枚以上にならない、手の枚数）
//   ・課題の答えがその局面で合法で、和了の課題は8点以上、パスの課題は（低い和了などの）選択肢がある
//   ・打牌の課題の答えの集まり（ok.d）が手にあり、答えでない牌が3種類以上ある（簡単すぎない）
//   ・和了まで打つステージが本当に自分の和了で終わる
//   ・ルールコースの結果の文に、合計の点とついた番の名前（ja は番種名、en は FANS の英語名）が全部ある。課題の「ボタンは N点」が和了の点と同じ
//   ・クイズの答えが選択肢の中にあり、誤答の説明（why）が誤答の選択肢だけにある
//   ・局面の kong（槓の補充の牌）・left（山の残り）も lessons.js と同じに作る
// を確かめる。和了の番の内訳を表示する（結果の吹き出しの文と照らし合わせる）。
global.window = global;
const GB = require('../engine.js'); global.GB = GB;
const GBFan = require('../fan.js'); global.GBFan = GBFan;
const { GBRound } = require('../game.js'); global.GBRound = GBRound;
require('../lesson-data.js');
try { require('../lesson-drills.js'); } catch (e) { }
const D = window.GBLessonData;
const P = s => { const out = []; let buf = []; for (const ch of String(s).replace(/\s+/g, '')) { if (/\d/.test(ch)) buf.push(+ch); else if ('mps'.includes(ch)) { const b = { m: 0, p: 9, s: 18 }[ch]; for (const n of buf) out.push(b + n - 1); buf = []; } else { const h = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 }[ch]; if (h != null) out.push(h); } } return out; };
const T = GB.T;
let bad = 0;
const fail = (L, si, msg) => { bad++; console.log('NG', L.id, 'stage', si, msg); };
function build(L, si) {
  const ps = L.stages[si].pos, used = new Set(), seed = [...(L.id + ':' + si)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const take = ty => { for (let k = 0; k < 4; k++) if (!used.has(ty * 4 + k)) { used.add(ty * 4 + k); return ty * 4 + k; } throw new Error('5th ' + ty); };
  const first = ps.first || 0;
  const me = P(ps.me).map(take);
  const melds = (ps.melds || []).map(m => { const b = P(m.t)[0], ts = m.k === 'chi' ? [b, b + 1, b + 2] : [b, b, b]; const ids = ts.map(take); return { k: m.k, t: b, ids, from: m.from ?? 3, got: ids[m.k === 'chi' ? 0 : 2] }; });
  const want = (first === 0 ? 14 : 13) - 3 * melds.length;
  if (me.length !== want) throw new Error('hand of ' + me.length + ' (want ' + want + ')');
  const scr = [0, 1, 2, 3].map(s => (ps.script && ps.script[s] || []).map(x => take(P(x)[0])));
  let flN = 136 + (ps.fl || 0);   // (draws の 'fl'：花牌を引く。補充は山のうしろ＝kong の牌から)
  const dq = [0, 1, 2, 3].map(s => (ps.draws && ps.draws[s] || []).map(x => x === 'fl' ? flN++ : take(P(x)[0])));
  const kq = (ps.kong || []).map(x => x === 'fl' ? flN++ : take(P(x)[0]));
  const avoid = new Set(P(ps.avoid || ''));
  const rest = []; for (let x = 0; x < 136; x++) if (!used.has(x)) rest.push(x);
  const rnd = GB.rng(seed); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const pick = n => { const out = []; for (let i = 0; i < rest.length && out.length < n; i++) if (!avoid.has(rest[i] >> 2)) out.push(rest.splice(i--, 1)[0]); return out; };
  const r = new GBRound({ rand: GB.rng(seed + 1), dealer: ps.dealer || 0, wind: ps.wind || 0 });
  for (let s = 0; s < 4; s++) { const Q = r.P[s]; Q.melds = []; Q.discards = []; Q.flowers = []; Q.dead = false; Q.penalty = 0; }
  r.P[0].hand = me; r.P[0].melds = melds;
  for (let s = 1; s < 4; s++) { const n = 13 + (s === first ? 1 : 0) - scr[s].length; r.P[s].hand = scr[s].concat(pick(Math.max(0, n))); }
  for (const Q of r.P) Q.hand.sort((a, b) => a - b);
  for (let k = 0; k < (ps.fl || 0); k++) r.P[0].flowers.push(136 + k);
  r.wall = rest.slice().concat(dq.flat(), kq.slice().reverse()); r.front = 0; r.back = r.wall.length;
  if (ps.left != null) r.front = Math.max(0, r.back - ps.left - kq.length);
  const drawQ = dq.map(q => q.slice()), draw0 = r.draw.bind(r);
  r.draw = (p, fb) => { if (!fb && drawQ[p].length) { const id = drawQ[p].shift(), i = r.wall.indexOf(id, r.front); if (i >= 0 && i < r.back) [r.wall[i], r.wall[r.front]] = [r.wall[r.front], r.wall[i]]; } return draw0(p, fb); };
  r.cur = first; r.phase = 'turn'; r.claimedTurn = false; r.events = []; r.log = []; r.firstTurn = false; r.afterKong = false;
  r.drawn = first === 0 ? me[me.length - 1] : null;
  r.P[0].hand.sort((a, b) => a - b);
  r._scr = scr; r._bt = [0, 0, 0, 0];
  return r;
}
function botAct(r, p) {
  if (r.phase !== 'turn') return { type: 'pass' };
  const q = r._scr[p], k = r._bt[p]++;
  if (q && q[k] != null && r.P[p].hand.includes(q[k])) return { type: 'discard', id: q[k] };
  const h = r.P[p].hand, mine = r.P[0].hand.map(T), near = ty => mine.some(m => m === ty || (ty < 27 && m < 27 && (m / 9 | 0) === (ty / 9 | 0) && Math.abs(m - ty) <= 2));
  const safe = h.filter(id => !near(T(id)));
  const pickId = safe.includes(r.drawn) ? r.drawn : safe.length ? safe[safe.length - 1] : (r.drawn != null && h.includes(r.drawn) ? r.drawn : h[h.length - 1]);
  return { type: 'discard', id: pickId };
}
const fanText = f => f.fans.map(x => GBFan.FANS[x.id][4] + x.p * x.n).join('・') + (f.flowers ? '・花' + f.flowers : '') + ' = ' + f.total;
function runStage(L, si, verbose) {
  const st = L.stages[si];
  let r; try { r = build(L, si); } catch (e) { return fail(L, si, e.message); }
  const tasks = st.steps.filter(x => x.k === 'task');
  let ti = 0, guard = 0;
  // 最後で止めるステージの終わりが説明・クイズなら、そのとき CPU の番であること（自分の番だと、卓がこちらの打牌を待ったまま止まる）
  const tailTalk = st.end === 'stop' && st.steps[st.steps.length - 1].k !== 'task';
  const stuckAtEnd = () => { const ws = r.waiting(); if (tailTalk && ws.length && ws.every(p => p === 0)) fail(L, si, 'the stage ends with a talk step while it is your move (the table would wait for you)'); };
  if (!tasks.length) return stuckAtEnd();
  while (r.phase !== 'end' && guard++ < 400) {
    const ws = r.waiting();
    for (const p of ws.filter(x => x !== 0)) { if (r.phase === 'end' || !r.waiting().includes(p)) continue; r.act(p, botAct(r, p)); }
    if (r.phase === 'end') break;
    if (!r.waiting().includes(0)) continue;
    const opts = r.options(0), task = tasks[ti];
    const isClaim = r.phase === 'claim';
    if (!task) { if (st.end === 'stop') return; if (isClaim) { r.act(0, { type: 'pass' }); continue; } return fail(L, si, 'no task left but my turn'); }
    if ((task.on === 'claim') !== isClaim) {
      if (isClaim) { r.act(0, { type: 'pass' }); continue; }   // (an unexpected claim: the lesson says to pass)
      return fail(L, si, 'task ' + ti + ' waits for ' + task.on + ' but it is my turn');
    }
    const ok = task.ok || {};
    let a = null;
    if (ok.act) { a = opts.find(o => o.type === ok.act); if (!a) return fail(L, si, 'task ' + ti + ': no option ' + ok.act + ' (' + opts.map(o => o.type).join(',') + ')'); if (ok.act === 'hu' && a.low) return fail(L, si, 'task ' + ti + ': win is only ' + a.pts); if (ok.act === 'pass' && opts.length < 2) return fail(L, si, 'task ' + ti + ': pass but nothing else to choose'); }
    else {
      const want = ok.d ? P(ok.d) : null, have = new Set(r.P[0].hand.map(T));
      if (want) { const ids = want.filter(x => have.has(x)); if (!ids.length) return fail(L, si, 'task ' + ti + ': answer ' + ok.d + ' not in hand'); const wrong = [...have].filter(x => !want.includes(x)); if (wrong.length < 3) fail(L, si, 'task ' + ti + ': only ' + wrong.length + ' wrong choices'); a = { type: 'discard', id: r.P[0].hand.find(id => T(id) === ids[0]) }; }
      else a = { type: 'discard', id: r.drawn };
    }
    if (verbose && a.type === 'hu') console.log('  ', L.id, si, 'win', fanText(a.fan));
    // 課題の文に「ボタンは N点」とあれば、和了の選択肢の点と同じ（ルールコース）
    { const m = (task.say.ja || '').match(/ボタンは(\d+)点/), h = opts.find(o => o.type === 'hu'); if (m && (!h || h.pts !== +m[1])) fail(L, si, 'task ' + ti + ': says the button shows ' + m[1] + ' but it is ' + (h ? h.pts : 'none')); }
    r.act(0, a); ti++;
    if (ti >= tasks.length && st.end === 'stop') return stuckAtEnd();
  }
  if (st.end === 'hand') {
    if (!r.result || r.result.type !== 'win' || r.result.p !== 0) return fail(L, si, 'the hand did not end in your win');
    if (verbose) console.log('  ', L.id, si, 'result', fanText(r.result.fan));
    // 結果の文（ルールコース）：合計の点と、ついた番の名前が全部書いてある
    const rs = st.steps.find(x => x.k === 'result');
    if (rs && L.kind === 'rule') {
      const f = r.result.fan, ja = rs.say.ja, en = rs.say.en;
      if (!ja.includes(f.total + '点')) fail(L, si, 'result text lacks the total ' + f.total);
      for (const x of f.fans) { const F = GBFan.FANS[x.id]; if (!ja.includes(F[4] + (x.n > 1 ? '' : '')) ) fail(L, si, 'result text lacks ' + F[4]); if (!en.includes(F[3])) fail(L, si, 'result en lacks ' + F[3]); }
    }
  }
  if (ti < tasks.length) fail(L, si, 'tasks left: ' + (tasks.length - ti));
}
const ids = process.argv.slice(2);
const list = D.all().filter(L => !ids.length || ids.includes(L.id));
for (const L of list) {
  // 文の長さ（吹き出し：1つの文は 150字まで）・ja/en がそろっている
  for (const st of L.stages) for (const x of st.steps) for (const k of ['say', 'good', 'bad']) { const o = x[k]; if (!o) continue; if (!o.ja || !o.en) { bad++; console.log('NG', L.id, k, 'missing ja/en'); } if (o.ja && o.ja.length > 150) { bad++; console.log('NG', L.id, k, 'ja too long', o.ja.length); } }
  // 手順の at は配列、課題の why は 牌の名前 → 文
  for (const st of L.stages) for (const x of st.steps) {
    if (x.at != null && !Array.isArray(x.at)) { bad++; console.log('NG', L.id, 'step at is not an array'); }
    if (x.k === 'task') for (const [t, w] of Object.entries(x.why || {})) if (!P(t).length || !w.ja || !w.en) { bad++; console.log('NG', L.id, 'task why', t); }
  }
  // クイズ：選択肢2つ以上・答えが選択肢の中・誤答の説明（why）は誤答の選択肢だけ
  for (const st of L.stages) for (const x of st.steps) if (x.k === 'quiz') {
    if (!x.opts || x.opts.length < 2 || !(x.ans >= 0 && x.ans < x.opts.length)) { bad++; console.log('NG', L.id, 'quiz answer out of range'); }
    for (const k of Object.keys(x.why || {})) if (+k === x.ans || +k >= x.opts.length) { bad++; console.log('NG', L.id, 'quiz why for', k); }
    for (const o of x.opts) if (!o.ja || !o.en) { bad++; console.log('NG', L.id, 'quiz option missing ja/en'); }
  }
  for (let si = 0; si < L.stages.length; si++) runStage(L, si, ids.length > 0 || L.kind === 'rule');
}
console.log(bad ? bad + ' NG' : 'OK', list.length, 'lessons', list.reduce((a, L) => a + L.stages.length, 0), 'stages');
process.exit(bad ? 1 : 0);
