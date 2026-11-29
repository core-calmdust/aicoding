// 国標麻将のレッスン（練習問題）の品質検査：node gbmj/tools/lesson-quality.js
// gen-lessons.js とは別に、答えと文をエンジンで一から確かめる（claude/lesson-quality.md の①〜⑨に合わせた合否。1つでも NG なら終了コード1）。
//  ① 答えが正しい：打牌は目標までの距離（ai.js）／4面子1雀頭の向聴数と受け入れ（mahjong/engine.js）／待ちごとの点（fan.js）で一番、
//     点のクイズは fan.js の計算と同じ数、払いのクイズは 8点の決まりの計算と同じ数。
//  ② 答えがはっきり：打牌の2番目との差（目標の距離1枚以上・同じ近さなら受け入れ4枚以上・待ちの8点牌3枚以上）、正解は2種類まで。
//  ③ 簡単すぎない：答えでない牌が3種類以上、クイズの選択肢は2つ以上（数のクイズは3つ）。
//  ④ 主題：番の狙い方は「早く進めるだけ」の牌と答えがちがう問題がレッスンに3問以上。
//  ⑤ 重ならない：同じ手牌の局面が全レッスン（ルールコースも）で1つだけ。
//  ⑦⑧ 不正解の文：手にある答えでない牌すべて・クイズの不正解の選択肢すべてに理由があり、理由に書いた数が盤と合う（「聴牌まで N 枚」）。
//  文：1つの文は150字まで（牌の［］は2字と数える）、ja/en、同じレッスンで正解の文が続けて同じ書き出しにならない、「だよ。」が1つの文に2回ない、
//      数のクイズの正解の位置がレッスンの中で全部同じにならない。
//  量：レッスン31以上・問題164以上（大百科のリーチ麻雀と同じくらい）。
global.window = global;
const MJ = require('../../mahjong/engine.js'); global.MJ = MJ;
const GB = require('../engine.js'); global.GB = GB;
const GBFan = require('../fan.js'); global.GBFan = GBFan;
const GBAI = require('../ai.js');
require('../lesson-data.js'); require('../lesson-drills.js');
const D = window.GBLessonData, LS = window.GBLessonDrills;
const ZI = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 };
const P = s => { const out = []; let b = []; for (const ch of String(s).replace(/\s+/g, '')) { if (/\d/.test(ch)) b.push(+ch); else if ('mps'.includes(ch)) { const B = { m: 0, p: 9, s: 18 }[ch]; for (const n of b) out.push(B + n - 1); b = []; } else if (ZI[ch] != null) out.push(ZI[ch]); } return out; };
const NM = t => t < 27 ? (t % 9 + 1) + 'mps'[t / 9 | 0] : 'ESWNPFC'[t - 27];
const counts = ts => { const c = new Array(34).fill(0); for (const t of ts) c[t]++; return c; };
let bad = 0; const ng = (id, i, m) => { bad++; console.log('NG', id, i, m); };
const FAM = { hys: /^hys\d$/, qys: /^qys\d$/, pph: /^pph$/, wmq: /^wmq$/, sstx: /^sstx/, hl: /^hl\d/, ql: /^ql\d/, qd: /^qd$/, sbg: /^sbg/, ysbg: /^ysbg/, dyw: /^dyw$/ };
const famDist = (key, c) => { let d = 99; for (const p of GBAI.PLANS) if (FAM[key].test(p.id)) d = Math.min(d, GBAI.planShanten(p, c, [])); return d; };
function uk(c) { const sh = MJ.shantenNormal(c, 0); let n = 0; for (let x = 0; x < 34; x++) if (c[x] < 4) { c[x]++; if (MJ.shantenNormal(c, 0) < sh) n += 4 - (c[x] - 1); c[x]--; } return [sh, n]; }
function tv(c) { if (GB.shanten(c, 0) !== 0) return null; const ts = []; c.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); }); let good = 0, best = 0; for (const w of GBFan.waits(ts, 0)) { if (c[w] >= 4) continue; const f = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok && f.pts >= 8) { good += 4 - c[w]; best = Math.max(best, f.pts); } } return { good, best }; }
const len = s => s.replace(/［[^］]*］/g, 'XX').length;
const SHJ = d => d <= 0 ? '聴牌' : ['一向聴', '二向聴', '三向聴', '四向聴'][d - 1];
// 速さ：向聴数（4面子1雀頭と七対の小さい方。normalOnly なら4面子1雀頭だけ）と受け入れ
function spd(c, normalOnly) { const f = cc => normalOnly ? MJ.shantenNormal(cc, 0) : Math.min(MJ.shantenNormal(cc, 0), GB.shantenPairs(cc)); const sh = f(c); let n = 0; for (let x = 0; x < 34; x++) if (c[x] < 4) { c[x]++; if (f(c) < sh) n += 5 - c[x]; c[x]--; } return [sh, n]; }
// ---------------------------------------------------------------- 量
const nProb = LS.reduce((a, L) => a + L.stages.length, 0);
if (LS.length < 31) ng('*', '', 'lessons ' + LS.length + ' < 31');
if (nProb < 164) ng('*', '', 'problems ' + nProb + ' < 164');
// ---------------------------------------------------------------- ⑤ 局面の重なり
const posSeen = new Map();
for (const L of D.all()) L.stages.forEach((st, i) => { if (L.cat === 'pay' || L.cat === 'call') return; const k = P(st.pos.me).sort((a, b) => a - b).join(',') + '|' + JSON.stringify(st.pos.melds || []) + '|' + (st.steps.find(x => x.chk) || {}).chk?.win; if (posSeen.has(k)) ng(L.id, i, 'same position as ' + posSeen.get(k)); else posSeen.set(k, L.id + ':' + i); });
// ---------------------------------------------------------------- 問題ごと
for (const L of LS) {
  let differs = 0, prevOpen = '', ansPos = [];
  if (L.stages.length < 3) ng(L.id, '', 'only ' + L.stages.length + ' problems');
  if (L.coach) ng(L.id, '', '③ the Coach shows the answer (waits and points) — no coach in drills');
  L.stages.forEach((st, i) => {
    for (const x of st.steps) {
      for (const k of ['say', 'good', 'bad']) { const o = x[k]; if (!o) continue; if (!o.ja || !o.en) ng(L.id, i, k + ' missing ja/en'); if (len(o.ja) > 150) ng(L.id, i, k + ' too long ' + len(o.ja)); if ((o.ja.match(/だよ。/g) || []).length > 1) ng(L.id, i, k + ' だよ。×2'); }
      if (x.k === 'task') for (const [t, w] of Object.entries(x.why || {})) if (!w.ja.includes('［' + t + '］')) ng(L.id, i, '⑦ reason does not name the tile ' + t);
      for (const w of Object.values(x.why || {})) { if (!w.ja || !w.en) ng(L.id, i, 'why missing ja/en'); if (len(w.ja) > 150) ng(L.id, i, 'why too long ' + len(w.ja)); }
      if (x.k === 'task' && x.ok && x.ok.d) {
        const h = P(st.pos.me), c = counts(h), ans = P(x.ok.d), types = [...new Set(h)], wrong = types.filter(t => !ans.includes(t));
        if (ans.length > 2) ng(L.id, i, '② answers ' + ans.length);
        if (wrong.length < 3) ng(L.id, i, '③ wrong types ' + wrong.length);
        for (const t of wrong) if (!x.why || !x.why[NM(t)]) ng(L.id, i, '⑦ no reason for ' + NM(t));
        const after = t => { c[t]--; const r = f(c); c[t]++; return r; };
        let f;
        if (L.cat === 'plan') {
          f = cc => famDist(x.th, cc); const v = types.map(t => [t, after(t)]), best = Math.min(...v.map(r => r[1]));
          const got = v.filter(r => r[1] === best).map(r => r[0]).sort().join(); if (got !== ans.slice().sort().join()) ng(L.id, i, '① plan answer ' + x.ok.d + ' engine ' + got.split(',').map(Number).map(NM).join(' '));
          const second = Math.min(...v.filter(r => !ans.includes(r[0])).map(r => r[1])); if (second - best < 1) ng(L.id, i, '② plan margin');
          for (const [t, d] of v) if (!ans.includes(t)) { const w = x.why && x.why[NM(t)]; if (w && !w.ja.includes(SHJ(d))) ng(L.id, i, '⑧ reason for ' + NM(t) + ' says other than ' + SHJ(d)); }
          f = cc => spd(cc, x.th === 'qd'); const g = types.map(t => [t, after(t)]); const gb = g.reduce((m, r) => r[1][0] < m[0] || (r[1][0] === m[0] && r[1][1] > m[1]) ? r[1] : m, [99, 0]);
          if (!g.filter(r => r[1][0] === gb[0] && r[1][1] === gb[1]).some(r => ans.includes(r[0]))) differs++;   // 速さ（七対もふくむ。七対のレッスンは4面子1雀頭）だけで選ぶ牌と答えがちがう
        } else if (L.cat === 'eff') {
          f = cc => uk(cc); const v = types.map(t => [t, after(t)]);
          const bestSh = Math.min(...v.map(r => r[1][0])), bestUk = Math.max(...v.filter(r => r[1][0] === bestSh).map(r => r[1][1]));
          const got = v.filter(r => r[1][0] === bestSh && r[1][1] === bestUk).map(r => r[0]).sort().join(); if (got !== ans.slice().sort().join()) ng(L.id, i, '① eff answer ' + x.ok.d + ' engine ' + got.split(',').map(Number).map(NM).join(' '));
          for (const [t, r] of v) if (!ans.includes(t) && r[0] === bestSh && bestUk - r[1] < 4) ng(L.id, i, '② eff margin ' + NM(t));
        } else if (L.cat === 'wait') {
          f = cc => tv(cc); const v = types.map(t => [t, after(t)]).filter(r => r[1]);
          const A = v.find(r => ans.includes(r[0])); if (!A) { ng(L.id, i, '① wait answer not ready'); continue; }
          const others = v.filter(r => !ans.includes(r[0]));
          if (L.id === 'w2') { if (others.some(r => r[1].good > A[1].good || (r[1].good === A[1].good && r[1].best >= A[1].best))) ng(L.id, i, '① wait2 answer'); if (!others.some(r => r[1].good === A[1].good && A[1].best - r[1].best >= 4)) ng(L.id, i, '④ wait2 no tie'); }
          else if (others.some(r => A[1].good - r[1].good < 3)) ng(L.id, i, '② wait margin');
        }
      }
      if (x.k === 'quiz') {
        if (!(x.ans >= 0 && x.ans < x.opts.length)) ng(L.id, i, 'quiz answer index');
        if (x.opts.length < 2) ng(L.id, i, '③ options');
        x.opts.forEach((o, k) => { if (k !== x.ans && !(x.why && x.why[k]) && !x.bad) ng(L.id, i, '⑦ no reason for option ' + k); });
        if (x.chk) {
          const ck = x.chk;
          if (ck.k === 'total' || ck.k === 'yesno') {
            const f = GBFan.calc({ melds: ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), hand: P(ck.hand), win: P(ck.win)[0], tsumo: ck.tsumo, flowers: ck.fl, seat: 0, round: 0 });
            if (!f.ok) ng(L.id, i, '① not a win');
            else if (ck.k === 'total') { if (ck.opts[x.ans] !== f.total) ng(L.id, i, '① total ' + ck.opts[x.ans] + ' engine ' + f.total); if (ck.opts.length < 3) ng(L.id, i, '③ number options'); ansPos.push(x.ans); }
            else if ((x.ans === 0) !== (f.pts >= 8)) ng(L.id, i, '① yes/no');
            if (!x.good.ja.includes(String(ck.k === 'total' ? f.total : f.pts))) ng(L.id, i, '⑧ good text lacks the number');
          } else if (ck.k === 'wait8') { const v = tv(counts(P(ck.hand))); if (!v || ck.opts[x.ans] !== v.good) ng(L.id, i, '① wait8 ' + ck.opts[x.ans] + ' engine ' + (v && v.good)); ansPos.push(x.ans); }
        }
      }
      if (x.good && (x.k === 'task' || x.k === 'quiz')) { const op = x.good.ja.split(/[ 　]/)[0]; if (op === prevOpen && L.cat !== 'pay' && L.cat !== 'call') ng(L.id, i, 'same opener twice in a row: ' + op); prevOpen = op; }
    }
  });
  if (L.cat === 'plan' && differs < 3) ng(L.id, '', '④ only ' + differs + ' problems need the plan');
  if (ansPos.length >= 3 && new Set(ansPos).size === 1) ng(L.id, '', 'answer always in the same place');
}
require('./lesson-quality-plan.js')(LS, ng, { P, NM, counts, famDist, spd, SHJ, len });
console.log(bad ? bad + ' NG' : 'OK', LS.length, 'lessons', nProb, 'problems');
process.exit(bad ? 1 : 0);
