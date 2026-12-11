// 国標麻将のレッスン（練習問題）の品質検査：node gbmj/tools/lesson-quality.js
// gen-lessons.js とは別に、答えと文をエンジンで一から確かめる（claude/lesson-quality.md の①〜⑨に合わせた合否。1つでも NG なら終了コード1）。
//  ① 答えが正しい：打牌は目標までの距離（ai.js）／4面子1雀頭の向聴数と受け入れ（card/mahjong/engine.js）／待ちごとの点（fan.js）で一番、
//     点のクイズは fan.js の計算と同じ数、払いのクイズは 8点の決まりの計算と同じ数。
//  ② 答えがはっきり：打牌の2番目との差（目標の距離1枚以上・同じ近さなら受け入れ4枚以上・待ちの8点牌3枚以上）、正解は2種類まで。
//  ③ 簡単すぎない：答えでない牌が3種類以上、クイズの選択肢は2つ以上（数のクイズは3つ）。
//  ④ 主題：番の狙い方は「早く進めるだけ」の牌と答えがちがう問題がレッスンに3問以上。
//  ⑤ 重ならない：同じ手牌の局面が全レッスン（ルールコースも）で1つだけ。
//  ⑦⑧ 不正解の文：手にある答えでない牌すべて・クイズの不正解の選択肢すべてに理由があり、理由に書いた数が盤と合う（「聴牌まで N 枚」）。
//  文：1つの文は150字まで（牌の［］は2字と数える）、ja/en、同じレッスンで正解の文が続けて同じ書き出しにならない、「だよ。」が1つの文に2回ない、
//      数のクイズの正解の位置がレッスンの中で全部同じにならない。
//  量：レッスン31以上・問題164以上（大百科のリーチ麻雀と同じくらい）。
//  （2026-11-30 追加）数のクイズ：選択肢の重複なし、答えの順位（最小・中・最大）が1レッスンの半分を超えて同じにならない、上がれる牌の枚数の答えが半分を超えて同じにならない。
//      点・待ち・鳴きのレッスンの文に出る番で、ルールコースで説明していないものは、そのレッスンの説明（info）に「番名（説明）」がある。
//      風の刻子がある点のクイズは問いかけに「◯場の◯家」があり、卓の親・場と合う（席・場はエンジンにも渡す）。待ちのレッスンの問いかけは「ロン」と言う。
//      払いのクイズは game.js の endWin・falseHu と同じ計算・頭ハネは捨てた人の下家からの順で確かめる。鳴きのクイズは鳴き×切る牌ごとにエンジンで待ちとロンの点を数え直し、
//      答え＝ロン8点以上の牌がいちばん多い組み合わせ（ほかより3枚以上多い。全求人の単騎はほかが0枚）、どの組み合わせも8点に届かなければ「見送る」。
//      英語：「1 tiles」「a 8-point」、番の英語名の取りちがえ（Fully Concealed (2)・Concealed Hand (4)）。
global.window = global;
const MJ = require('../../mahjong/engine.js'); global.MJ = MJ;
const GB = require('../engine.js'); global.GB = GB;
const GBFan = require('../fan.js'); global.GBFan = GBFan;
const GBAI = require('../ai.js');
require('../lesson-data.js'); require('../lesson-drills.js');
const { GBRound, GBMatch } = require('../game.js');
const D = window.GBLessonData, LS = window.GBLessonDrills;
const ZI = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 };
const P = s => { const out = []; let b = []; for (const ch of String(s).replace(/\s+/g, '')) { if (/\d/.test(ch)) b.push(+ch); else if ('mps'.includes(ch)) { const B = { m: 0, p: 9, s: 18 }[ch]; for (const n of b) out.push(B + n - 1); b = []; } else if (ZI[ch] != null) out.push(ZI[ch]); } return out; };
const NM = t => t < 27 ? (t % 9 + 1) + 'mps'[t / 9 | 0] : 'ESWNPFC'[t - 27];
const counts = ts => { const c = new Array(34).fill(0); for (const t of ts) c[t]++; return c; };
let bad = 0; const ng = (id, i, m) => { bad++; console.log('NG', id, i, m); };
const FAM = { hys: /^hys\d$/, qys: /^qys\d$/, pph: /^pph$/, wmq: /^wmq$/, sstx: /^sstx/, hl: /^hl\d/, ql: /^ql\d/, qd: /^qd$/, sbg: /^sbg/, ysbg: /^ysbg/, dyw: /^dyw$/ };
const famDist = (key, c) => { let d = 99; for (const p of GBAI.PLANS) if (FAM[key].test(p.id)) d = Math.min(d, GBAI.planShanten(p, c, [])); return d; };
function uk(c) { const sh = MJ.shantenNormal(c, 0); let n = 0; for (let x = 0; x < 34; x++) if (c[x] < 4) { c[x]++; if (MJ.shantenNormal(c, 0) < sh) n += 4 - (c[x] - 1); c[x]--; } return [sh, n]; }
function tv(c) { if (GB.shanten(c, 0) !== 0) return null; const ts = []; c.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); }); let good = 0, best = 0, ts8 = 0; for (const w of GBFan.waits(ts, 0)) { if (c[w] >= 4) continue; const f = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }), g = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: true, flowers: 0, seat: 0, round: 0 }); if (g.ok && g.pts >= 8) ts8 += 4 - c[w]; if (f.ok && f.pts >= 8) { good += 4 - c[w]; best = Math.max(best, f.pts); } } return { good, best, ts8 }; }
const len = s => s.replace(/［[^］]*］/g, 'XX').length;
const SHJ = d => d <= 0 ? '聴牌' : ['一向聴', '二向聴', '三向聴', '四向聴'][d - 1];
// 速さ：向聴数（4面子1雀頭と七対の小さい方。normalOnly なら4面子1雀頭だけ）と受け入れ
function spd(c, normalOnly) { const f = cc => normalOnly ? MJ.shantenNormal(cc, 0) : Math.min(MJ.shantenNormal(cc, 0), GB.shantenPairs(cc)); const sh = f(c); let n = 0; for (let x = 0; x < 34; x++) if (c[x] < 4) { c[x]++; if (f(c) < sh) n += 5 - c[x]; c[x]--; } return [sh, n]; }
const WJ = ['東', '南', '西', '北'];
const BASE = new Set([19, 22, 28, 39, 41, 49, 50, 51, 52, 53, 56, 59, 62, 63]);   // ルールコースで説明した番（gen-lessons.js と同じ）
const FAN_NAMES = GBFan.FANS.slice(1).map(f => [f[0], f[4]]).filter(([id]) => id !== 81).sort((a, b) => b[1].length - a[1].length);
const RULES_TXT = JSON.stringify(D.RULES.map(L => L.stages)), TAUGHT = new Set([...BASE].concat(GBFan.FANS.slice(1).map(f => f[0]).filter(id => id !== 81 && RULES_TXT.includes(GBFan.FANS[id][4]))));   // ルールコースで説明した番
function fansIn(text) { const ids = new Set(); let t = text; for (const [id, nm] of FAN_NAMES) if (t.includes(nm)) { ids.add(id); t = t.split(nm).join('＃'); } return ids; }
function fakeRound() { return { P: [0, 1, 2, 3].map(() => ({ hand: [], penalty: 0, dead: false })), emit() {}, robTile: null }; }
function payCheck(ck) { const r = fakeRound(); GBRound.prototype.endWin.call(r, ck.win, ck.how === 'ron' ? ck.from : null, 0, { total: ck.tot }, ck.how); return Math.abs(r.result.pay[ck.who]); }
function falseCheck(who) { const r = fakeRound(); GBRound.prototype.falseHu.call(r, 0, { pts: 5 }); return Math.abs(who === 'me' ? r.P[0].penalty : r.P[3].penalty); }
const MT = (k, b) => k === 'chi' ? [b, b + 1, b + 2] : [b, b, b];
function passCount(ck) {   // 見送ったあと、引けばロン8点以上の聴牌になる牌の枚数（河の［X］と、聴牌のために切る牌も見えている牌）
  const H = P(ck.hand), melds = ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), X = P(ck.x)[0], vis = counts(H.concat([X], melds.flatMap(m => MT(m.k, m.t)))); let n = 0;
  const g8 = (h, d) => { if (GB.shanten(counts(h), melds.length) !== 0) return 0; const v = counts(h.concat([X, d], melds.flatMap(m => MT(m.k, m.t)))); let g = 0;
    for (const w of GBFan.waits(h, melds.length)) { if (v[w] >= 4) continue; const f = GBFan.calc({ melds, hand: h, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok && f.pts >= 8) g += 4 - v[w]; } return g; };
  for (let t = 0; t < 34; t++) { if (vis[t] >= 4) continue; const h = H.concat([t]); if ([...new Set(h)].some(d => { const h2 = h.slice(); h2.splice(h2.indexOf(d), 1); return g8(h2, d) > 0; })) n += 4 - vis[t]; }
  return n;
}
function callCheck(ck) {   // 鳴き×切る牌ごとに：鳴いたあとの待ち・ロンの点・8点以上の残り枚数。答えの番号を返す（見送る＝最後）
  const H = P(ck.hand), melds = ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), X = P(ck.x)[0];
  const rows = ck.opts.map(o => { const t = P(o.t)[0], use = MT(o.k, t); const h = H.slice(); let ok = true; let skipX = true; for (const u of use) { if (u === X && skipX) { skipX = false; continue; } const j = h.indexOf(u); if (j < 0) ok = false; else h.splice(j, 1); }
    if (o.k === 'chi' && ck.from !== 3) ok = false; const d = P(o.d)[0], j = h.indexOf(d); if (j < 0) ok = false; else h.splice(j, 1); if (!ok) return { g8: -1, best: 0 };
    const md = melds.concat([{ k: o.k, t }]), vis = counts(h.concat(md.flatMap(m => MT(m.k, m.t)), [d])); let g8 = 0, best = 0;
    if (GB.shanten(counts(h), md.length) === 0) for (const w of GBFan.waits(h, md.length)) { if (vis[w] >= 4) continue; const f = GBFan.calc({ melds: md, hand: h, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok && f.pts >= 8) { g8 += 4 - vis[w]; best = Math.max(best, f.pts); } }
    return { g8, best }; });
  if (rows.some(r => r.g8 < 0)) return -2;
  const top = Math.max(...rows.map(r => r.g8)); if (top <= 0) return ck.opts.length;
  const a = rows.findIndex(r => r.g8 === top);
  if (rows.some((r, k) => k !== a && (top >= 4 ? r.g8 > top - 3 : r.g8 > 0))) return -3;   // 2番目との差（3枚以上。全求人の単騎はほかが0枚）
  return a;
}
// ---------------------------------------------------------------- 量
const nProb = LS.reduce((a, L) => a + L.stages.length, 0);
if (LS.length < 31) ng('*', '', 'lessons ' + LS.length + ' < 31');
if (nProb < 164) ng('*', '', 'problems ' + nProb + ' < 164');
// ---------------------------------------------------------------- ⑤ 局面の重なり
const posSeen = new Map();
for (const L of D.all()) L.stages.forEach((st, i) => { if (L.cat === 'pay' || L.cat === 'call') return; const k = P(st.pos.me).sort((a, b) => a - b).join(',') + '|' + JSON.stringify(st.pos.melds || []) + '|' + (st.steps.find(x => x.chk) || {}).chk?.win; if (posSeen.has(k)) ng(L.id, i, 'same position as ' + posSeen.get(k)); else posSeen.set(k, L.id + ':' + i); });
// ---------------------------------------------------------------- 問題ごと
for (const L of LS) {
  let differs = 0, prevOpen = '', ansPos = [], ranks = [], wait8 = [], bigs = [], ynPos = [];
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
        for (const t of wrong) if (!x.why || !x.why[NM(t)]) { if (L.cat === 'wait' && x.bad && x.bad.ja.includes('聴牌にならない')) { c[t]--; const rd = GB.shanten(c, 0) === 0; c[t]++; if (!rd) continue; } ng(L.id, i, '⑦ no reason for ' + NM(t)); }   // 待ち：聴牌にならない牌は共通の bad
        const after = t => { c[t]--; const r = f(c); c[t]++; return r; };
        let f;
        if (L.cat === 'plan') {
          const pairUk = cc => { let n = 0; for (let y = 0; y < 34; y++) if (cc[y] === 1 || cc[y] === 3) n += 4 - cc[y]; return n; };   // 七対は同じ近さなら待ち・受け入れの多い方（2枚以上の差）
          const CH = x.th !== 'qd' && !(x.th === 'pph' && ans.length > 1), planUk = cc => { const d = famDist(x.th, cc); let n = 0; for (let y = 0; y < 34; y++) if (cc[y] < 4) { cc[y]++; if (famDist(x.th, cc) < d) n += 5 - cc[y]; cc[y]--; } return n; };   // 順子の番の一向聴は、同じ距離なら目標が進む牌の多い方（4枚以上の差）
          f = cc => x.th === 'qd' ? famDist('qd', cc) * 100 - pairUk(cc) / 2 : CH && famDist(x.th, cc) === 1 ? 1000 - planUk(cc) / 4 : CH ? famDist(x.th, cc) * 1000 : famDist(x.th, cc); const v = types.map(t => [t, after(t)]), best = Math.min(...v.map(r => r[1]));
          const got = v.filter(r => r[1] === best).map(r => r[0]).sort().join(); if (got !== ans.slice().sort().join()) ng(L.id, i, '① plan answer ' + x.ok.d + ' engine ' + got.split(',').map(Number).map(NM).join(' '));
          const second = Math.min(...v.filter(r => !ans.includes(r[0])).map(r => r[1])); if (second - best < 1) ng(L.id, i, '② plan margin');
          for (const [t, d0] of v) if (!ans.includes(t)) { const d = x.th === 'qd' ? Math.round(d0 / 100) : CH ? Math.round(d0 / 1000) : d0, w = x.why && x.why[NM(t)]; if (w && !w.ja.includes(SHJ(d))) ng(L.id, i, '⑧ reason for ' + NM(t) + ' says other than ' + SHJ(d)); }
          f = cc => spd(cc, x.th === 'qd'); const g = types.map(t => [t, after(t)]); const gb = g.reduce((m, r) => r[1][0] < m[0] || (r[1][0] === m[0] && r[1][1] > m[1]) ? r[1] : m, [99, 0]);
          if (!g.filter(r => r[1][0] === gb[0] && r[1][1] === gb[1]).some(r => ans.includes(r[0]))) differs++;   // 速さ（七対もふくむ。七対のレッスンは4面子1雀頭）だけで選ぶ牌と答えがちがう
        } else if (L.cat === 'eff') {
          f = cc => uk(cc); const v = types.map(t => [t, after(t)]);
          const bestSh = Math.min(...v.map(r => r[1][0])), bestUk = Math.max(...v.filter(r => r[1][0] === bestSh).map(r => r[1][1]));
          // 場と席の決まった字牌の問題（x.vw）：受け入れが同じ1枚きりの字牌どうしは、役になる字牌（三元・場の風・自分の風）を残す
          const keepV = x.vw ? P(x.vw.keep)[0] : -1, valH = t => t >= 31 || t - 27 === x.vw.seat || t - 27 === x.vw.round;
          if (x.vw && !(valH(keepV) && !ans.some(valH))) ng(L.id, i, '① eff answer keeps the wrong honour (seat/round wind or dragon)');
          const got = v.filter(r => r[1][0] === bestSh && r[1][1] === bestUk && r[0] !== keepV).map(r => r[0]).sort().join(); if (got !== ans.slice().sort().join()) ng(L.id, i, '① eff answer ' + x.ok.d + ' engine ' + got.split(',').map(Number).map(NM).join(' '));
          for (const [t, r] of v) if (!ans.includes(t) && t !== keepV && r[0] === bestSh && bestUk - r[1] < 4) ng(L.id, i, '② eff margin ' + NM(t));
        } else if (L.cat === 'wait') {
          f = cc => tv(cc); const v = types.map(t => [t, after(t)]).filter(r => r[1]);
          const A = v.find(r => ans.includes(r[0])); if (!A) { ng(L.id, i, '① wait answer not ready'); continue; }
          const others = v.filter(r => !ans.includes(r[0]));
          if (L.id === 'w2') { if (others.some(r => r[1].good > A[1].good || (r[1].good === A[1].good && r[1].best >= A[1].best))) ng(L.id, i, '① wait2 answer'); const same = others.filter(r => r[1].good === A[1].good); if (!same.length || !same.every(r => A[1].best - r[1].best >= 4)) ng(L.id, i, '④ wait2: not 4+ points above every tie'); if (others.some(r => r[1].ts8 > A[1].ts8)) ng(L.id, i, '① wait2: another discard has more 8-point tsumo tiles'); }
          else if (others.some(r => A[1].good - r[1].good < 3)) ng(L.id, i, '② wait margin');
        }
      }
      if (x.k === 'quiz') {
        if (!(x.ans >= 0 && x.ans < x.opts.length)) ng(L.id, i, 'quiz answer index');
        if (new Set(x.opts.map(o => o.ja)).size !== x.opts.length || new Set(x.opts.map(o => o.en)).size !== x.opts.length) ng(L.id, i, '③ duplicate options');
        const nums = x.opts.map(o => (o.ja.match(/^(-?\d+)(点|枚)$/) || [])[1]);
        if (x.opts.length >= 3 && nums.every(v => v != null)) { const vs = nums.map(Number); if (new Set(vs).size !== vs.length) ng(L.id, i, '③ duplicate numbers'); ranks.push(vs.filter(v => v < vs[x.ans]).length === 0 ? 'min' : vs.filter(v => v > vs[x.ans]).length === 0 ? 'max' : 'mid'); }
        if (x.opts.length < 2) ng(L.id, i, '③ options');
        x.opts.forEach((o, k) => { if (k !== x.ans && !(x.why && x.why[k]) && !x.bad) ng(L.id, i, '⑦ no reason for option ' + k); });
        if (x.chk) {
          const ck = x.chk;
          if (ck.k === 'total' || ck.k === 'yesno') {
            const f = GBFan.calc({ melds: ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), hand: P(ck.hand), win: P(ck.win)[0], tsumo: ck.tsumo, flowers: ck.fl, seat: ck.seat || 0, round: ck.round || 0 });
            if (!f.ok) ng(L.id, i, '① not a win');
            else if (ck.k === 'total') { if (ck.opts[x.ans] !== f.total) ng(L.id, i, '① total ' + ck.opts[x.ans] + ' engine ' + f.total); if (ck.opts.length < 3) ng(L.id, i, '③ number options'); ansPos.push(x.ans); }
            else { const tsf = GBFan.calc({ melds: ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), hand: P(ck.hand), win: P(ck.win)[0], tsumo: true, flowers: 0, seat: ck.seat || 0, round: ck.round || 0 }), at = x.opts[x.ans].ja;
              const want = f.pts >= 8 ? '番だけで8点以上' : tsf.ok && tsf.pts >= 8 ? 'ロンでは足りない。でもツモなら上がれる' : 'ロンでもツモでも8点未満';
              if (!at.startsWith(want)) ng(L.id, i, '① yes/no: ' + at + ' should be ' + want);
              if (x.opts.some(o => o.ja.includes('ちょうど8点')) && f.pts !== 8) ng(L.id, i, '③ the exactly-8 option on a hand that is not exactly 8');
              const ts = GBFan.calc({ melds: ck.melds.map(m => ({ k: m.k, t: P(m.t)[0] })), hand: P(ck.hand), win: P(ck.win)[0], tsumo: true, flowers: 0, seat: ck.seat || 0, round: ck.round || 0 });
              ynPos.push(x.ans); }
            if (ck.k === 'total' && f.ok) for (const [k, w] of Object.entries(x.why || {})) {   // 誤答の理由の文と値の突き合わせ
              const v = ck.opts[k], tot = f.total, J = w.ja, fp = id => f.fans.find(y => y.id === id); let want = null, m;
              if ((m = J.match(/^(.+?)を(\d)つしか数えていない/))) { const y = f.fans.find(z => GBFan.FANS[z.id][4] === m[1]); want = y ? tot - y.p * (y.n - +m[2]) : -1; }
              else if ((m = J.match(/^(.+?)(\d+)点（(\d)つ）(を数え忘れて|が抜けて|を見落とした)/)) || (m = J.match(/^(.+?)(\d+)点(を数え忘れて|が抜けて|を見落とした)/))) { const y = f.fans.find(z => GBFan.FANS[z.id][4] === m[1]); want = y && y.p * y.n === +m[2] ? tot - +m[2] : -1; }
              else if ((m = J.match(/^(.+?)に(.+?)(\d+)点も足して/))) want = fansIn(m[1]).size && !f.fans.some(z => GBFan.FANS[z.id][4] === m[2]) ? tot + +m[3] : -1;
              else if ((m = J.match(/^花牌(\d+)枚を足し忘れて/))) want = tot - +m[1];
              else if (/^花牌を1枚2点で数えて/.test(J)) want = tot + ck.fl;
              else if (/^ロンなのに不求人4点/.test(J) || /^鳴いているのに門前清2点/.test(J)) want = tot + 2;
              else if (/^不求人4点のかわりに門前清2点/.test(J)) want = tot - 2;
              if (J.includes('正しくは')) ng(L.id, i, '⑦ the reason repeats the answer (正しくは…)');
              if (want != null && want !== v) ng(L.id, i, '⑧ the reason for ' + v + ' points does not match its number (' + want + '): ' + J.slice(0, 30));
            }
            if (!x.good.ja.includes(String(ck.k === 'total' ? f.total : f.pts))) ng(L.id, i, '⑧ good text lacks the number');
            if ((ck.k === 'total' || ck.k === 'yesno') && !ck.tsumo) { const hh = P(ck.hand), w = P(ck.win)[0], ds = GBFan.decomp(counts(hh.concat([w])), 4 - ck.melds.length), pw = d => d.sets.some(q => q.k === 'p' && q.t === w);
              if (counts(hh)[w] >= 2 && ds.some(pw) && ds.some(d => !pw(d) && d.pair !== w)) ng(L.id, i, 'the ron tile can finish a pung or a chow (melded or concealed is unclear)'); }
            if (ck.k === 'total' || ck.k === 'yesno') { const ff = f.fans.filter(y => y.id !== 81 && !({ c3: [56], c4: [50, 22], c5: [49, 33, 12] }[L.id] || []).includes(y.id) && y.p >= 6).sort((a, b) => b.p * b.n - a.p * a.n)[0]; if (ff) bigs.push(ff.id); }
            if (ck.k === 'total' || ck.k === 'yesno') { const all = counts(P(ck.hand).concat(P(ck.win), ck.melds.flatMap(m => { const b = P(m.t)[0]; return m.k === 'chi' ? [b, b + 1, b + 2] : [b, b, b]; })));
              const sr = (st.pos.dealer != null ? (4 - st.pos.dealer) % 4 : 0) + ',' + (st.pos.wind || 0); if (sr !== (ck.seat || 0) + ',' + (ck.round || 0)) ng(L.id, i, 'seat/round of the table ' + sr + ' differ from the check ' + ck.seat + ',' + ck.round);
              if ([27, 28, 29, 30].some(t => all[t] >= 3) && !x.say.ja.includes(`${WJ[ck.round || 0]}場の${WJ[ck.seat || 0]}家`)) ng(L.id, i, 'wind pung but the question does not say the round and seat'); }
          } else if (ck.k === 'wait8') { const v = tv(counts(P(ck.hand))); if (!v || ck.opts[x.ans] !== v.good) ng(L.id, i, '① wait8 ' + ck.opts[x.ans] + ' engine ' + (v && v.good)); ansPos.push(x.ans); wait8.push(v ? v.good : -1); }
          else if (ck.k === 'pay') { const v = payCheck(ck); if (ck.opts[x.ans] !== v) ng(L.id, i, '① pay ' + ck.opts[x.ans] + ' game.js ' + v); if (x.opts.map(o => parseInt(o.ja)).join() !== ck.opts.join()) ng(L.id, i, 'pay options differ from the check'); }
          else if (ck.k === 'false') { const v = falseCheck(ck.who); if (ck.v[x.ans] !== v) ng(L.id, i, '① false win ' + ck.v[x.ans] + ' game.js ' + v); }
          else if (ck.k === 'head') { const first = [1, 2, 3].map(k => (ck.from + k) % 4).find(q => ck.ron.includes(q)); if (ck.v !== first) ng(L.id, i, '① head bump'); const lab = ['あなた', '右の人', '向かいの人', '左の人'][first]; if (x.opts[x.ans].ja !== lab) ng(L.id, i, '① head bump answer ' + x.opts[x.ans].ja + ' should be ' + lab); }
          else if (ck.k === 'call') { const want = callCheck(ck); if (want !== x.ans) ng(L.id, i, '① call answer ' + x.ans + ' engine ' + want); if (x.opts.length < 3) ng(L.id, i, '③ call options ' + x.opts.length);
            if (x.ans === x.opts.length - 1) { const n = passCount(ck), m = x.good.ja.match(/そういう牌が(\d+)枚/), said = m ? +m[1] : null; if (said !== n || ck.passN !== n) ng(L.id, i, '⑧ pass count says ' + said + ' engine ' + n); } }
          else if (ck.k === 'tie') { const M = new GBMatch({ seed: 1 }); M.scores = ck.scores.slice(); const tp = M.tablePoints(); if (tp[0] !== ck.v[0] || tp[1] !== ck.v[1] || (x.opts[x.ans].ja !== (tp[0] === tp[1] ? 'どちらも' + tp[0] + '点' : tp[0] + '点と' + tp[1] + '点') && x.opts[x.ans].ja !== tp[0] + '点')) ng(L.id, i, '① tie table points ' + tp.join()); }
        }
      }
      if (x.good && (x.k === 'task' || x.k === 'quiz')) { const op = x.good.ja.split(/[ 　]/)[0]; if (op === prevOpen && L.cat !== 'pay' && L.cat !== 'call') ng(L.id, i, 'same opener twice in a row: ' + op); prevOpen = op; }
    }
  });
  if (L.cat === 'plan' && differs < 3) ng(L.id, '', '④ only ' + differs + ' problems need the plan');
  if (ansPos.length >= 3 && new Set(ansPos).size === 1) ng(L.id, '', 'answer always in the same place');
  if (ranks.length >= 2) for (const r of ['min', 'mid', 'max']) if (ranks.filter(z => z === r).length > ranks.length / 2) ng(L.id, '', '③ the answer is the ' + r + ' value in ' + ranks.filter(z => z === r).length + ' of ' + ranks.length + ' number quizzes');
  if (L.cat === 'count') { const tots = L.stages.map(st => st.steps.find(x => x.chk && x.chk.k === 'total')).filter(Boolean).map(x => x.chk.opts[x.ans]); for (const t of new Set(tots)) if (tots.filter(z => z === t).length > 2) ng(L.id, '', '⑤ the answer ' + t + ' points in ' + tots.filter(z => z === t).length + ' problems'); }
  if (L.cat === 'count') { const kinds = L.stages.flatMap(st => st.steps.filter(x => x.k === 'quiz' && x.chk && x.chk.k === 'total').flatMap(x => Object.values(x.why || {}).map(w => w.ja.split('。')[0].replace(/［[^］]*］/g, '□').replace(/\d+/g, 'N')))); for (const k of new Set(kinds)) if (kinds.filter(z => z === k).length > (/^(花牌|不求人|鳴いているのに|□を自分の風|□を場の風|□はあなたの風|いまは)/.test(k) || (L.id === "c5" && k.startsWith("ロンで完成した")) ? 3 : 2)) ng(L.id, '', '⑤ the same wrong answer ' + kinds.filter(z => z === k).length + ' times: ' + k.slice(0, 24)); }
  if (L.id === 'w2') { const ds = L.stages.map(st => ((st.steps.find(x => x.k === 'task') || {}).good || { ja: '' }).ja.match(/差は([^・。]+)/)).filter(Boolean).map(m => m[1]); for (const d of new Set(ds)) if (ds.filter(z => z === d).length > 2) ng(L.id, '', '⑤ the same deciding fan in ' + ds.filter(z => z === d).length + ' problems: ' + d); }
  if (ynPos.length >= 3 && new Set(ynPos).size < 3) ng(L.id, '', '③ yes/no answers in only ' + new Set(ynPos).size + ' places');
  for (const b of new Set(bigs)) if (bigs.filter(z => z === b).length > 2) ng(L.id, '', '⑤ the main fan ' + GBFan.FANS[b][4] + ' in ' + bigs.filter(z => z === b).length + ' problems');
  if (wait8.length >= 2) for (const v of new Set(wait8)) if (wait8.filter(z => z === v).length > wait8.length / 2) ng(L.id, '', '③ the answer is ' + v + ' tiles in ' + wait8.filter(z => z === v).length + ' of ' + wait8.length);
  if (['count', 'wait', 'call'].includes(L.cat)) {   // 番の注：出題の前（info・問いかけ・選択肢）に手の番を並べない。ルールコースで教えていない番は、答えたあとの文で1問に1回だけ説明する（前の問題の good で説明した番はくり返さない）
    const intro = (L.stages[0].steps.filter(x => x.k === 'info').map(x => x.say.ja)).join(''), done = new Set();
    for (const [si, st] of L.stages.entries()) { const nw = new Set(), texts = [];
      for (const x of st.steps) {
        if (x.k === 'info') { if (si > 0 || /出てくる番/.test(x.say.ja)) ng(L.id, si, '④ a fan list before the question: ' + x.say.ja.slice(0, 20)); continue; }
        for (const o of [x.say].concat(x.opts || [])) if (o && o.ja) for (const id of fansIn(o.ja)) if (!TAUGHT.has(id) && !intro.includes(GBFan.FANS[id][4])) ng(L.id, si, '④ the question names a fan before the answer: ' + GBFan.FANS[id][4]);
        for (const o of [x.good].concat(Object.values(x.why || {}))) if (o && o.ja) texts.push([o, o === x.good]);
      }
      const glossed = new Map();
      for (const [o, g] of texts) for (const id of fansIn(o.ja)) { const nm = GBFan.FANS[id][4]; if (o.ja.includes(nm + '＝')) { glossed.set(id, (glossed.get(id) || 0) + 1); if (g) nw.add(id); }
        if (TAUGHT.has(id) && o.ja.includes(nm + '＝')) ng(L.id, si, '④ a note on a fan the rules course already teaches: ' + nm); }
      for (const [id, n] of glossed) if (n > 1) ng(L.id, si, '④ the same note twice in one problem: ' + GBFan.FANS[id][4]);
      for (const [o] of texts) for (const id of fansIn(o.ja)) { const nm = GBFan.FANS[id][4];
        if (TAUGHT.has(id) || done.has(id) || glossed.has(id) || intro.includes(nm + '（') || new RegExp('^' + nm + '\\d+点(（\\dつ）)?(を数え忘れているよ|が抜けているよ|を見落としたね)。.+').test(o.ja)) continue;
        ng(L.id, si, '④ fan not explained where it first appears: ' + nm); }
      for (const id of nw) done.add(id); }
  }
  if (['count', 'wait', 'call'].includes(L.cat)) {   // 答えに要る番は、ルールコースかそのレッスンの導入で教えた番だけ
    const intro = (L.stages[0].steps.filter(x => x.k === 'info').map(x => x.say.ja)).join('');
    const ok = id => id === 81 || TAUGHT.has(id) || intro.includes(GBFan.FANS[id][4]);
    L.stages.forEach((st, si) => { for (const x of st.steps) { const ck = x.chk || {}, bad = new Set();
      const md = (ck.melds || []).map(m => ({ k: m.k, t: P(m.t)[0] }));
      if (ck.k === 'total' || ck.k === 'yesno') { const f = GBFan.calc({ melds: md, hand: P(ck.hand), win: P(ck.win)[0], tsumo: ck.tsumo, flowers: 0, seat: ck.seat || 0, round: ck.round || 0 }); if (f.ok) for (const y of f.fans) if (!ok(y.id)) bad.add(y.id);
        if (ck.k === 'yesno') { const g = GBFan.calc({ melds: md, hand: P(ck.hand), win: P(ck.win)[0], tsumo: true, flowers: 0, seat: ck.seat || 0, round: ck.round || 0 }); if (g.ok) for (const y of g.fans) if (!ok(y.id)) bad.add(y.id); } }
      if (ck.k === 'wait8') { const h = P(ck.hand), c = counts(h); for (const w of GBFan.waits(h, 0)) { if (c[w] >= 4) continue; const f = GBFan.calc({ melds: [], hand: h, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok) for (const y of f.fans) if (!ok(y.id)) bad.add(y.id); } }
      if (x.k === 'task' && L.cat === 'wait') { const h = P(st.pos.me), c = counts(h); for (const t of [...new Set(h)]) { c[t]--; if (GB.shanten(c, 0) === 0) { const hh = []; c.forEach((n, u) => { for (let j = 0; j < n; j++) hh.push(u); }); for (const w of GBFan.waits(hh, 0)) { if (c[w] >= 4) continue; const f = GBFan.calc({ melds: [], hand: hh, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok) for (const y of f.fans) if (!ok(y.id)) bad.add(y.id); } } c[t]++; } }
      if (ck.k === 'call') { const H = P(ck.hand), X = P(ck.x)[0]; for (const o of ck.opts) { const t = P(o.t)[0], use = MT(o.k, t), h = H.slice(); let skip = true; for (const u of use) { if (u === X && skip) { skip = false; continue; } h.splice(h.indexOf(u), 1); } h.splice(h.indexOf(P(o.d)[0]), 1);
        const m2 = md.concat([{ k: o.k, t }]); if (GB.shanten(counts(h), m2.length) === 0) for (const w of GBFan.waits(h, m2.length)) { const f = GBFan.calc({ melds: m2, hand: h, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); if (f.ok) for (const y of f.fans) if (!ok(y.id)) bad.add(y.id); } } }
      for (const id of bad) ng(L.id, si, '④ the answer needs a fan not taught before the question: ' + GBFan.FANS[id][4]); } });
  }
  if (['count', 'wait', 'call', 'pay'].includes(L.cat)) { const st0 = L.stages[0], k0 = st0.steps.findIndex(x => x.k !== 'info'); if (k0 > 2) ng(L.id, 0, 'too many info steps before the first question: ' + k0);
    if (['count', 'wait', 'call', 'pay'].includes(L.cat)) for (const [si, st] of L.stages.entries()) for (const x of st.steps) if (x.k === 'quiz' || x.k === 'task') for (const [k, w] of Object.entries(x.why || {})) if (w.ja.length > 25 && w.en.length < w.ja.length * 0.9) ng(L.id, si, 'English reason much shorter than Japanese: ' + w.en.slice(0, 40)); }
  if (L.cat === 'wait') L.stages.forEach((st, i) => st.steps.forEach(x => { if ((x.k === 'task' || x.k === 'quiz') && !x.say.ja.includes('ロン')) ng(L.id, i, 'wait question does not say ron'); }));
  if (['count', 'wait', 'call', 'pay'].includes(L.cat)) for (const [si, st] of L.stages.entries()) for (const x of st.steps) for (const o of [x.say, x.good, x.bad].concat(Object.values(x.why || {}), x.opts || [])) if (o && o.en) {   // (番の狙い方・手の進め方は担当が別：p1・p9 の導入に「Fully Concealed (2)」が残る)
    if (/\b1 (tiles|flowers|points|pts)\b/.test(o.en) || /\b\d+ \d+-point\b/.test(o.en) || /^\[[^\]]+\] also gets you ready/.test(o.en) || /The gap to/.test(o.en) || /gives \[[^\]]+\] scores/.test(o.en) || /\ba (8|11|18|8\d)\b/.test(o.en)) ng(L.id, si, 'English number: ' + o.en.slice(0, 60));
    if (/Fully Concealed( Hand)? \(2\)|(?<!Fully )Concealed Hand \(4\)|Self-drawn concealed|concealed Self-drawn/i.test(o.en)) ng(L.id, si, 'English fan name swapped: ' + o.en.slice(0, 60)); }
}
require('./lesson-quality-plan.js')(LS, ng, { P, NM, counts, famDist, spd, SHJ, len });
require('./lesson-l10n-quality.js')(LS, ng);   // 12言語の重ね書き（lesson-l10n/drills-<lang>.js）：番の狙い方・手の進め方は全部の文、どの文も牌・数・残った日本語/英語・長さ
console.log(bad ? bad + ' NG' : 'OK', LS.length, 'lessons', nProb, 'problems');
process.exit(bad ? 1 : 0);
