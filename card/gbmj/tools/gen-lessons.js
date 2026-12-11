// 国標麻将のレッスン（練習問題つき）を作る：node gbmj/tools/gen-lessons.js → gbmj/lesson-drills.js
// 局面は決まった乱数で作り、答えはエンジンで決める（ai.js の目標の向聴数・engine.js の向聴数と受け入れ・fan.js の点）。
// 問題の条件（lesson-quality.md の①〜⑨に合わせる）：答えが合法で一意（正解の牌は2種類まで）、答えでない牌が3種類以上、
// 2番目の手との差がある、テーマに合う、同じ局面がない、易→難（差の大きい順）。不正解の文は、選んだ牌ごとに盤の事実（遠のく枚数・受け入れ・点）で言う。
global.window = global;
const MJ = require('../../../mahjong/engine.js'); global.MJ = MJ;
const GB = require('../engine.js'); global.GB = GB;
const GBFan = require('../fan.js'); global.GBFan = GBFan;
const GBAI = require('../ai.js');
const fs = require('fs'), path = require('path');
// ================================================================ 12言語の訳のしくみ（共通。G-DA・G-DB の取り決め：claude/gbmj-spec.md「レッスンの多言語化」）
// S(ja, en, { zh, 'zh-TW', ko, es, fr, de, pt, ru, tr, ar, hi, id })：3つ目は言語ごとの文（数えない属性 x）。lesson-drills.js には ja/en だけを書き、
// ほかの言語は gbmj/lesson-l10n/drills-<lang>.js（GBLessons.l10n が読んで重ねる）。
const L12 = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'tr', 'ar', 'hi', 'id'];
// 番の名前（言語ごと）：画面の I18N.fan と同じ（i18n.js の FAN 表・i18n/<lang>.js の FAN、なければ zh は中国語名・ほかは英語の定訳）
const FANL = (() => { const F = {}, src = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');
  for (const m of src.matchAll(/FAN(?:\['([\w-]+)'\]|\.(\w+)) = (\{[^\n]*\});/g)) F[m[1] || m[2]] = JSON.parse(m[3]);
  const keep = global.I18N; global.I18N = { add(l, p) { if (p && p.FAN) F[l] = p.FAN; } };
  for (const l of L12) { try { require('../i18n/' + l + '.js'); } catch (e) { /* 言語ファイルがなくても英語名 */ } }
  global.I18N = keep; return F; })();
const FL = (id, lang) => (FANL[lang] && FANL[lang][id]) || (lang === 'zh-TW' && FANL.zh && FANL.zh[id]) || (lang === 'zh' || lang === 'zh-TW' ? GBFan.FANS[id][2] : GBFan.FANS[id][3]);
// ---- 点を数える・待ち・鳴き・払い（G-DB）の訳：lesson-l10n-tpl/db/<lang>.js の言語ごとの関数。TR(key, ...) → { lang: 文 }（型のない言語は入れない＝英語にフォールバック）
// 道具（K）は lesson-l10n-tpl/index.js の kit と同じ書き方：中国語は［］（牌の絵）、ほかは英語と同じ [ ]。
const DL = (() => { const D = {};
  const NM0 = t => t < 27 ? (t % 9 + 1) + 'mps'[t / 9 | 0] : 'ESWNPFC'[t - 27];
  for (const l of L12) { const f = path.join(__dirname, 'lesson-l10n-tpl', 'db', l + '.js'); if (!fs.existsSync(f)) continue;
    const cjk = l === 'zh' || l === 'zh-TW', o = cjk ? '［' : '[', c = cjk ? '］' : ']', nm = x => typeof x === 'number' ? NM0(x) : x;
    const K = { lang: l, F: id => FL(id, l), NM: NM0, t: x => o + nm(x) + c, tl: xs => o + xs.map(nm).join(' ') + c, ts: xs => xs.map(x => o + nm(x) + c).join(cjk ? '' : ' '),
      list: (xs, w, sep) => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(sep == null ? ', ' : sep) + w + xs[xs.length - 1], cap: s => s ? s[0].toUpperCase() + s.slice(1) : s,
      items: f => f.fans.filter(x => x.id !== 81).map(x => ({ id: x.id, name: FL(x.id, l), p: x.p * x.n, n: x.n })) };
    D[l] = require(f)(K); }
  return D; })();
const TR = (key, ...a) => { const o = {}; for (const l of L12) { const v = DL[l] && DL[l][key]; if (v == null) continue; o[l] = typeof v === 'function' ? v(...a) : v; } return o; };
const TRJ = (...xs) => { const g = (x, l) => typeof x === 'string' ? x : x[l], o = {}; for (const l of L12) if (xs.every(x => g(x, l) != null)) o[l] = xs.map(x => g(x, l)).join(''); return o; };   // 言語ごとにつなぐ（文字列はどの言語にも同じ）
const TRB = o => o && o.x ? o.x : o;   // 文の訳の入れ物（S の3つ目）
// ================================================================
// 文：S(ja, en, { zh, 'zh-TW', ko, es, fr, de, pt, ru, tr, ar, hi, id })。3つ目（ほかの12言語）は lesson-drills.js には書かず（数えない属性 x）、
// gbmj/lesson-l10n/drills-<lang>.js に書く（ない言語は英語で出る）。番の狙い方・手の進め方の文は lesson-l10n-tpl/<lang>.js の言語ごとの関数で作る：X(キー, 引数…)。
const TPL = require('./lesson-l10n-tpl/index.js'), LX = TPL.LANGS;
const S = (ja, en, x) => { const o = { ja, en }; if (x) Object.defineProperty(o, 'x', { value: x, writable: true, configurable: true }); return o; };
const xv = (v, l) => v && typeof v === 'object' && !Array.isArray(v) && 'ja' in v && 'en' in v ? (v.x ? v.x[l] : undefined) : v;   // 引数が文なら、その言語の文
const X = (key, ...a) => { const o = {}; for (const l of LX) { const f = TPL.T[l][key]; if (f == null) throw new Error('lesson-l10n-tpl/' + l + ': no ' + key); const v = typeof f === 'function' ? f(...a.map(y => xv(y, l))) : f; if (v != null) o[l] = v; } return o; };
const SX = (ja, en, key, ...a) => S(ja, en, X(key, ...a));
const XF = f => { const o = {}; for (const l of LX) { const v = f(l, TPL.T[l]); if (v != null) o[l] = v; } return o; };   // 言語ごとに組み立てる（f(言語, その言語の関数)）
const NM = t => t < 27 ? (t % 9 + 1) + 'mps'[t / 9 | 0] : 'ESWNPFC'[t - 27];
const STR = ts => { const g = { m: [], p: [], s: [], z: [] }; for (const t of ts.slice().sort((a, b) => a - b)) { if (t < 27) g['mps'[t / 9 | 0]].push(t % 9 + 1); else g.z.push('ESWNPFC'[t - 27]); } return ['m', 'p', 's'].filter(k => g[k].length).map(k => g[k].join('') + k).concat(g.z.length ? [g.z.join(' ')] : []).join(' '); };
const JN = t => t < 27 ? ['一', '二', '三', '四', '五', '六', '七', '八', '九'][t % 9] + ['萬', '筒', '索'][t / 9 | 0] : ['東', '南', '西', '北', '白', '發', '中'][t - 27];
const EN = t => t < 27 ? (t % 9 + 1) + ' ' + ['characters', 'dots', 'bamboo'][t / 9 | 0] : ['East', 'South', 'West', 'North', 'White Dragon', 'Green Dragon', 'Red Dragon'][t - 27];
const FJ = id => GBFan.FANS[id][4], FE = id => GBFan.FANS[id][3];
const counts = ts => { const c = new Array(34).fill(0); for (const t of ts) c[t]++; return c; };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const NQ = 6;   // 1つのレッスンの問題数（番・手の進め方・点を数える）
const seen = new Set();   // 同じ局面（どのレッスンでも）を2度使わない
// 受け入れ：向聴数を1つ下げる牌の種類と、まだ見えていない枚数（自分の手だけを見る）
function ukeire(c13) {
  const sh = MJ.shantenNormal(c13, 0); let n = 0; const ts = [];
  for (let x = 0; x < 34; x++) if (c13[x] < 4) { c13[x]++; if (MJ.shantenNormal(c13, 0) < sh) { n += 4 - (c13[x] - 1) - 0; ts.push(x); } c13[x]--; }
  return { sh, n: n, ts };
}
// ---------------------------------------------------------------- 手牌の作り方
function deal(rand, n, allow) {   // n 枚、allow（種類の配列）から（4枚まで）
  const pool = []; for (const t of allow) for (let k = 0; k < 4; k++) pool.push(t);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n).sort((a, b) => a - b);
}
const ALL = [...Array(34).keys()];
// ---------------------------------------------------------------- 目標（番）の距離
const PL = GBAI.PLANS;
const fam = { hys: p => /^hys\d$/.test(p.id), qys: p => /^qys\d$/.test(p.id), pph: p => p.id === 'pph', wmq: p => p.id === 'wmq', sstx: p => /^sstx/.test(p.id), hl: p => /^hl\d/.test(p.id), ql: p => /^ql\d/.test(p.id), qd: p => p.id === 'qd', sbg: p => /^sbg/.test(p.id), ysbg: p => /^ysbg/.test(p.id), dyw: p => p.id === 'dyw' };
function famDist(key, c13) { let d = 99; for (const p of PL) if (fam[key](p)) d = Math.min(d, GBAI.planShanten(p, c13, [])); return d; }
// ---------------------------------------------------------------- 向聴数の言い方・速さ・形の分け方（番の狙い方と手の進め方で使う）
const SHJ = d => d <= 0 ? '聴牌' : ['一向聴', '二向聴', '三向聴', '四向聴'][d - 1];
const SHE = d => d <= 0 ? 'ready' : ['one', 'two', 'three', 'four'][d - 1] + ' away from ready';
const SHP = d => d <= 0 ? '' : `（聴牌まであと${d}枚）`;   // 初めて言うときの言いかえ
const tilesOf = c => { const ts = []; c.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); }); return ts; };
const TJ = ts => '［' + ts.map(NM).join(' ') + '］', TE = ts => '[' + ts.map(NM).join(' ') + ']';
const TJs = ts => ts.map(t => '［' + NM(t) + '］').join(''), TEs = ts => ts.map(t => '[' + NM(t) + ']').join(' ');
// 速さ：向聴数と受け入れ（normalOnly＝4面子1雀頭だけ、ふだんは七対の向聴数も見て小さい方）
function speed(c13, normalOnly) {
  const f = cc => normalOnly ? MJ.shantenNormal(cc, 0) : Math.min(MJ.shantenNormal(cc, 0), GB.shantenPairs(cc));
  const sh = f(c13); let n = 0; const ts = [];
  for (let x = 0; x < 34; x++) if (c13[x] < 4) { c13[x]++; if (f(c13) < sh) { n += 5 - c13[x]; ts.push(x); } c13[x]--; }
  return { sh, n, ts };
}
// 4面子1雀頭（k 面子＋雀頭）の分け方で、向聴数がいちばん小さくなるものを全部（説明に使う。数は engine の向聴数と同じ）
function decomps(c, k) {
  const cc = c.slice(), cur = []; let best = 99; const res = new Map();
  (function rec(i, M, T, P) {
    while (i < 34 && !cc[i]) i++;
    if (i >= 34) { const s = 2 * k - 2 * M - Math.min(T, k - M) - P; const key = cur.map(g => g.g + g.ts.join('.')).sort().join('|'); if (s < best) { best = s; res.clear(); } if (s === best && res.size < 300) res.set(key, cur.slice()); return; }
    const take = (g, ts, dM, dT, dP) => { for (const t of ts) cc[t]--; cur.push({ g, ts }); rec(i, M + dM, T + dT, P + dP); cur.pop(); for (const t of ts) cc[t]++; };
    if (M < k) { if (cc[i] >= 3) take('pung', [i, i, i], 1, 0, 0); if (i < 27 && i % 9 <= 6 && cc[i + 1] && cc[i + 2]) take('chow', [i, i + 1, i + 2], 1, 0, 0); }
    if (cc[i] >= 2) { if (!P) take('pair', [i, i], 0, 0, 1); if (M + T < k) take('pp', [i, i], 0, 1, 0); }
    if (M + T < k && i < 27) { if (i % 9 <= 7 && cc[i + 1]) take('ta', [i, i + 1], 0, 1, 0); if (i % 9 <= 6 && cc[i + 2]) take('ka', [i, i + 2], 0, 1, 0); }
    take('one', [i], 0, 0, 0);
  })(0, 0, 0, 0);
  return { sh: Math.max(-1, best), list: [...res.values()] };
}
const isRyan = g => g.g === 'ta' && g.ts[0] % 9 >= 1 && g.ts[0] % 9 <= 6;
// 形の名前（ja/en）
const GD = g => ({ g: g.g, ry: isRyan(g), ts: g.ts.map(NM) });   // 形の中身（ほかの言語の文に渡す）
function groupName(g) {
  const J = TJ(g.ts), E = TE(g.ts);
  switch (g.g) {
    case 'pung': return S(`${J}の刻子`, `the pung ${E}`);
    case 'chow': return S(`${J}の順子`, `the chow ${E}`);
    case 'pair': return S(`雀頭の${J}`, `the pair ${E}`);
    case 'pp': return S(`${J}の対子`, `the pair ${E}`);
    case 'ta': return isRyan(g) ? S(`${J}の両面`, `the open wait ${E}`) : S(`${J}の辺張`, `the edge wait ${E}`);
    case 'ka': return S(`${J}の嵌張`, `the closed wait ${E}`);
  }
  return null;
}
// 聴牌の待ちと点（ロン・ツモ）
function waitInfo(c13) {
  const ts = tilesOf(c13);
  return GBFan.waits(ts, 0).filter(w => c13[w] < 4).map(w => {
    const r = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }), z = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: true, flowers: 0, seat: 0, round: 0 });
    return { w, ron: r.ok ? r.pts : 0, tsumo: z.ok ? z.pts : 0, fans: r.ok ? r.fans.map(f => f.id) : [], left: 4 - c13[w] };
  });
}
// 8点で上がれる見込み：聴牌ならツモで8点の待ちがある、一向聴なら手が進む牌のどれかで、そういう聴牌になれる
function can8(c13, sh) {
  if (sh <= 0) return waitInfo(c13).some(w => w.tsumo >= 8);
  if (sh >= 2) return true;
  for (let x = 0; x < 34; x++) if (c13[x] < 4) { c13[x]++; let ok = false;
    if (MJ.shantenNormal(c13, 0) < sh) for (let y = 0; y < 34 && !ok; y++) if (c13[y]) { c13[y]--; if (MJ.shantenNormal(c13, 0) === 0 && waitInfo(c13).some(w => w.tsumo >= 8)) ok = true; c13[y]++; }
    c13[x]--; if (ok) return true; }
  return false;
}
// ---------------------------------------------------------------- 1つの打牌問題
function discardProblem(hand14, score, better) {   // score(c13) → 値（小さいほど良い）。answers：最良の牌の種類
  const c = counts(hand14), types = [...new Set(hand14)];
  const rows = types.map(t => { c[t]--; const v = score(c, t); c[t]++; return { t, v }; });
  const best = rows.reduce((m, r) => better(r.v, m) ? r.v : m, rows[0].v);
  const ans = rows.filter(r => JSON.stringify(r.v) === JSON.stringify(best)).map(r => r.t);
  return { rows, ans, best };
}
// ---------------------------------------------------------------- 文
const pick = (rand, a) => a[Math.floor(rand() * a.length)];
// 正解のひとこと（チュンパイの口調。問題ごとに変える：同じレッスンで続けて同じにならない）
const OPJ = ['正解！', 'そのとおり！', 'ばっちり！', 'お見事！', 'いいね！', 'さすが！'], OPE = ['Right!', 'Exactly!', 'Spot on!', 'Nicely done!', 'Good call!', 'Well played!'];
const OP = k => S(OPJ[k % OPJ.length], OPE[k % OPE.length], TR('op', k));
const AJ = ts => ts.map(t => '［' + NM(t) + '］').join('か'), AE = ts => ts.map(t => '[' + NM(t) + ']').join(' or ');
const AJM = ts => ts.map(t => '［' + NM(t) + '］').join('も'), AEN = ts => ts.map(t => '[' + NM(t) + ']').join(' and ');
const WTJ = ws => ws.map(w => '［' + NM(w.w) + '］').join(''), WTE = ws => ws.map(w => '[' + NM(w.w) + ']').join(' ');
// ---------------------------------------------------------------- レッスン：番の狙い方
// 目標の順子（core から2枚抜いたもの）に、面子1つ・雀頭1つ・ばらの牌を足して14枚にする（pool：足す牌の候補）
function fillHand(rand, h, pool) {
  const P = pool || ALL, t = P[Math.floor(rand() * P.length)];
  if (t < 27 && t % 9 <= 6 && rand() < .5) h.push(t, t + 1, t + 2); else h.push(t, t, t);
  const p = P[Math.floor(rand() * P.length)]; h.push(p, p);
  return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14);
}
const PLAN_LS = [
  { id: 'p1', key: 'hys', fan: 50, title: S('混一色を狙う', 'Aim for Half Flush'), point: S('1色＋字牌だけで6点', 'One suit plus honours: 6 points'),
    intro: [S('「混一色」は、萬子・筒子・索子のうち1色と字牌だけで作る手。6点だから、箭刻（2点）や、鳴かずに上がる門前清（ロン2点・ツモなら不求人4点）で8点になるよ。', 'Half Flush uses one suit plus honours only. It\'s 6 points: add a Dragon Pung (2), Concealed Hand (2, by ron) or Fully Concealed Hand (4, by tsumo) to reach 8.'),
      S('ほかの色の牌は使えない。手の中で多い色を1つ決めて、ほかの色から捨てていこう。', 'Other suits are no use. Pick the suit you hold most of and throw the others first.')],
    gen: rand => { const s = Math.floor(rand() * 3); if (rand() < .6) { const w = winHand(rand, { suit: s, hon: true }); if (w) { const h = w.slice(), off = ALL.filter(t => t < 27 && (t / 9 | 0) !== s); h.splice(Math.floor(rand() * 14), 1, off[Math.floor(rand() * off.length)]); for (let j = 0, n = Math.floor(rand() * 2) + 1; j < n; j++) h.splice(Math.floor(rand() * 14), 1, ALL[Math.floor(rand() * 34)]); return h; } }
      const main = ALL.filter(t => t < 27 && (t / 9 | 0) === s), hon = ALL.filter(t => t >= 27), off = ALL.filter(t => t < 27 && (t / 9 | 0) !== s);
      return deal(rand, 9 + Math.floor(rand() * 2), main).concat(deal(rand, 3 + Math.floor(rand() * 2), hon)).concat(deal(rand, Math.floor(rand() * 3), off)).slice(0, 14); } },
  { id: 'p2', key: 'qys', fan: 22, title: S('清一色を狙う', 'Aim for Full Flush'), point: S('1色だけで24点', 'One suit only: 24 points'),
    intro: [S('「清一色」は1色だけで作る手。字牌も使えない、そのかわり24点の大きな番なの。', 'Full Flush uses a single suit — no honours — and is worth a big 24 points.'), S('ほかの色の牌と字牌を捨てて、1色に集めよう。', 'Throw the other suits and the honours, and gather one suit.')],
    gen: rand => { const s = Math.floor(rand() * 3); if (rand() < .6) { const w = winHand(rand, { suit: s }); if (w) { const h = w.slice(); for (let j = 0, n = 1 + Math.floor(rand() * 3); j < n; j++) h.splice(Math.floor(rand() * 14), 1, ALL[Math.floor(rand() * 34)]); return h; } }
      const main = ALL.filter(t => t < 27 && (t / 9 | 0) === s), other = ALL.filter(t => !(t < 27 && (t / 9 | 0) === s));
      const k = Math.floor(rand() * 3); return deal(rand, 14 - k, main).concat(deal(rand, k, other)).slice(0, 14); } },
  { id: 'p3', key: 'pph', fan: 49, multi: true, title: S('碰碰和を狙う', 'Aim for All Pungs'), point: S('刻子4つで6点', 'Four pungs: 6 points'),
    intro: [S('「碰碰和」は、順子を使わず刻子（同じ牌3枚）4つと雀頭で作る手。6点。対子がたくさんあるときの狙いよ。', 'All Pungs: four pungs and a pair, no chows. 6 points — aim for it when you hold many pairs.'), S('対子は残して、ひとりぼっちの牌から捨てよう。', 'Keep the pairs and throw the loners.')],
    gen: rand => { if (rand() < .4) { const ts = deal(rand, 8, ALL).filter((t, i, a) => a.indexOf(t) === i).slice(0, 5), h = []; ts.forEach((t, i) => { h.push(t, t); if (i < 2) h.push(t); }); const b = Math.floor(rand() * 3) * 9 + Math.floor(rand() * 8); h.push(b, b + 1); return h.slice(0, 14); }
      const pairs = deal(rand, 6, ALL).filter((t, i, a) => a.indexOf(t) === i).slice(0, 4), np = 1 + Math.floor(rand() * 3); const h = []; pairs.forEach((t, i) => { h.push(t, t); if (i < np) h.push(t); }); return h.concat(deal(rand, 14 - h.length, ALL.filter(t => !pairs.includes(t)))).slice(0, 14); } },
  { id: 'p4', key: 'wmq', fan: 52, title: S('五門斉を狙う', 'Aim for All Types'), point: S('萬筒索・風・三元を全部使って6点', 'Characters, dots, bamboo, a wind and a dragon: 6 points'),
    intro: [S('「五門斉」は、萬子・筒子・索子・風牌・三元牌の5種類をぜんぶ使う手。6点だから、箭刻や門前清などあと2点がいるの。4つの面子と雀頭を、5つの種類に1つずつ割りふろう。', 'All Types uses all five kinds: characters, dots, bamboo, a wind and a dragon. 6 points — one set or the pair in each kind. It\'s 6, so you need 2 more (a Dragon Pung, Concealed Hand…).'), S('1枚しかない種類を捨てると五門斉が遠くなる。牌が多すぎる種類から捨てよう。', 'If a kind has only one tile, keep it. Throw from a kind that has more than it needs.')],
    gen: rand => { const KR = [[0, 9], [9, 18], [18, 27], [27, 31], [31, 34]], pk = Math.floor(rand() * 5), h = [];
      KR.forEach(([a, b], k) => { const t = a + Math.floor(rand() * (b - a)); if (k === pk) h.push(t, t); else if (k < 3 && t % 9 <= 6 && rand() < .65) h.push(t, t + 1, t + 2); else h.push(t, t, t); });
      for (let j = 0, n = 2 + Math.floor(rand() * 2); j < n; j++) h.splice(Math.floor(rand() * h.length), 1);
      return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p5', key: 'sstx', fan: 41, blocks: true, title: S('三色三同順を狙う', 'Aim for Mixed Triple Chow'), point: S('萬筒索で同じ数の順子、8点', 'The same chow in all three suits: 8 points'),
    intro: [S('「三色三同順」は、萬子・筒子・索子で同じ数の順子（たとえば［1m 2m 3m 1p 2p 3p 1s 2s 3s］）を作る手。これだけで8点！', 'Mixed Triple Chow: the same chow in all three suits, like [1m 2m 3m 1p 2p 3p 1s 2s 3s]. That alone is 8 points!'), S('どの数の三同順が近いかを見て、関係ない牌から捨てよう。', 'See which number is closest and throw what doesn\'t belong.')],
    gen: rand => { const b = Math.floor(rand() * 7), core = [b, b + 1, b + 2, 9 + b, 10 + b, 11 + b, 18 + b, 19 + b, 20 + b]; const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return fillHand(rand, h); } },
  { id: 'p6', key: 'hl', fan: 39, blocks: true, title: S('花龍を狙う', 'Aim for Mixed Straight'), point: S('123・456・789を3色でばらばらに、8点', '123, 456, 789 in three different suits: 8 points'),
    intro: [S('「花龍」は、123・456・789の3つの順子を、萬子・筒子・索子に1つずつ分けて作る手。8点！', 'Mixed Straight: 123, 456 and 789, one in each suit. 8 points!'), S('どの色にどの順子を割り当てるかを決めて、使わない牌を捨てよう。', 'Decide which suit gets which run, and throw the tiles you won\'t use.')],
    gen: rand => { const perm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(rand() * 6)]; const core = []; perm.forEach((s, k) => core.push(s * 9 + k * 3, s * 9 + k * 3 + 1, s * 9 + k * 3 + 2)); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 5) % 9); return fillHand(rand, h); } },
  { id: 'p7', key: 'ql', fan: 28, blocks: true, title: S('清龍を狙う', 'Aim for Pure Straight'), point: S('1色で123・456・789、16点', '123, 456, 789 in one suit: 16 points'),
    intro: [S('「清龍」は、同じ色で123・456・789の3つの順子を作る手。16点の大物よ。', 'Pure Straight: 123, 456 and 789 all in one suit. A big 16 points.'), S('その色の1〜9を1枚ずつ集めよう。重なった牌は、残りの面子と雀頭に使えるかを見てから捨てよう。', 'Collect one each of 1 to 9 in that suit. With doubled tiles, check whether the last set or the pair needs them before you throw one.')],
    gen: rand => { const s = Math.floor(rand() * 3), core = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => s * 9 + n); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return fillHand(rand, h, ALL.filter(t => (t / 9 | 0) !== s || t >= 27)); } },
  { id: 'p8', key: 'qd', fan: 19, multi: true, title: S('七対を狙う', 'Aim for Seven Pairs'), point: S('対子7つで24点', 'Seven pairs: 24 points'),
    intro: [S('「七対」は対子（同じ牌2枚）を7つそろえる手。24点！ 面子を作らなくていいから、対子が多いときに狙えるよ。', 'Seven Pairs: seven pairs, worth 24! No sets needed, so go for it when you have lots of pairs.'), S('国標では、同じ牌4枚を対子2組に数えていい（リーチ麻雀とちがうよ）。1枚しかない牌と、3枚ある牌の1枚が余り。', 'In Chinese Official rules, four of a kind counts as two pairs (unlike riichi). Singles are spare, and so is the third of three.')],
    gen: rand => { const ps = deal(rand, 9, ALL).filter((t, i, a) => a.indexOf(t) === i).slice(0, rand() < .75 ? 6 : 5); if (ps.length === 5) ps.push(ps[0]); const h = []; ps.forEach(t => h.push(t, t)); return h.concat(deal(rand, 14 - h.length, ALL.filter(t => !ps.includes(t)))).slice(0, 14); } },
  { id: 'p9', key: 'sbg', fan: 51, blocks: true, title: S('三色三歩高を狙う', 'Aim for Mixed Shifted Chows'), point: S('3色で1つずつずれた順子、6点', 'Chows in three suits, each one step up: 6 points'),
    intro: [S('「三色三歩高」は、萬子・筒子・索子で1つずつ数がずれた順子（たとえば［2m 3m 4m 3p 4p 5p 4s 5s 6s］）を作る手。6点だから、門前清や平和がつけば8点に届くよ。', 'Mixed Shifted Chows: one chow in each suit, each one step higher, like [2m 3m 4m 3p 4p 5p 4s 5s 6s]. It\'s 6 points — add Concealed Hand (2) or All Chows (2) to reach 8.'),
      S('三色三同順とちがって、数がそろっていなくていい。どの3つの順子が近いかを見て、関係ない牌から捨てよう。', 'Unlike Mixed Triple Chow, the numbers step up. Find the three closest chows and throw what doesn\'t belong.')],
    gen: rand => { const b = Math.floor(rand() * 5), pm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(rand() * 6)], core = []; pm.forEach((su, k) => core.push(su * 9 + b + k, su * 9 + b + k + 1, su * 9 + b + k + 2)); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return fillHand(rand, h); } },
  { id: 'p10', key: 'ysbg', fan: 30, blocks: true, title: S('一色三歩高を狙う', 'Aim for Pure Shifted Chows'), point: S('1色でずれた順子3つ、16点', 'Three shifted chows in one suit: 16 points'),
    intro: [S('「一色三歩高」は、同じ色で1つずつ（または2つずつ）ずれた順子を3つ作る手。たとえば［1m 2m 3m 2m 3m 4m 3m 4m 5m］。16点もある！', 'Pure Shifted Chows: three chows in one suit, each one (or two) steps up, like [1m 2m 3m 2m 3m 4m 3m 4m 5m]. A big 16 points!'),
      S('同じ牌が2枚・3枚あっても、ずれた順子に使えることが多い。重なりを崩さないように、関係ない牌から捨てよう。', 'Doubled tiles often belong to the overlapping chows. Keep them, and throw what doesn\'t fit.')],
    gen: rand => { const s = Math.floor(rand() * 3), su = s * 9, st = rand() < .7 ? 1 : 2, b = Math.floor(rand() * (st === 1 ? 5 : 3)), core = []; for (let k = 0; k < 3; k++) core.push(su + b + k * st, su + b + k * st + 1, su + b + k * st + 2); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return fillHand(rand, h, ALL.filter(t => (t / 9 | 0) !== s || t >= 27)); } },
  { id: 'p11', key: 'dyw', fan: 36, title: S('大于五を狙う', 'Aim for Upper Four'), point: S('6〜9の牌だけで12点', 'Only 6 to 9: 12 points'),
    intro: [S('「大于五」は、数牌の6・7・8・9だけで作る手。字牌も5以下も使えない、そのかわり12点。数が大きい牌ばかりの手で狙えるよ。', 'Upper Four uses only the number tiles 6, 7, 8 and 9 — no honours, nothing 5 or below. It\'s worth 12.'),
      S('色はばらばらでもいい。5以下の牌と字牌から捨てていこう。', 'Any suits are fine. Throw tiles of 5 or less, and honours.')],
    gen: rand => { const hi = ALL.filter(t => t < 27 && t % 9 >= 5), lo = ALL.filter(t => !(t < 27 && t % 9 >= 5)); const k = 1 + Math.floor(rand() * 3); return deal(rand, 14 - k, hi).concat(deal(rand, k, lo)).slice(0, 14); } },
];
const AX = (o, key) => { Object.defineProperty(o, 'x', { value: X(key), writable: true, configurable: true }); return o; };
for (const L of PLAN_LS) { AX(L.title, L.id + '.title'); AX(L.point, L.id + '.point'); L.intro.forEach((s, k) => AX(s, L.id + '.i' + k)); }
const SUITJ = ['萬子', '筒子', '索子'], SUITE = ['characters', 'dots', 'bamboo'];
const KINDJ = ['萬子', '筒子', '索子', '風牌', '三元牌'], KINDE = ['characters', 'dots', 'bamboo', 'winds', 'dragons'];
const KIND = t => t < 27 ? (t / 9 | 0) : t <= 30 ? 3 : 4, KRANGE = [[0, 9], [9, 18], [18, 27], [27, 31], [31, 34]];
const FAMV = { qys: 24, qd: 24, ql: 16, ysbg: 16, dyw: 12, hl: 8, sstx: 8, hys: 6, pph: 6, wmq: 6, sbg: 6 };
// 目標の形の組（答えのあとの13枚で、目標にいちばん近い分け方）：{ pl, groups:[{g, ts（目標の牌）, have（手にある牌）}] }
function planShape(key, c13) {
  let pl = null, d = 99; for (const p of PL) if (fam[key](p)) { const v = GBAI.planShanten(p, c13, []); if (v < d) { d = v; pl = p; } }
  const groups = [];
  if (pl.kind === 'chows') {
    const r = c13.slice();
    for (const b of pl.req) { const ts = [b, b + 1, b + 2], have = ts.filter(t => r[t] > 0 && r[t]-- > 0); groups.push({ g: 'req', ts, have }); }
    const dd = decomps(r, 1).list[0] || []; for (const g of dd) if (g.g !== 'one') groups.push({ g: g.g, ts: g.ts, have: g.ts });
  } else if (pl.kind === 'types') {
    const kc = KRANGE.map(([a, b], k) => { let set = null, pair = null;
      for (let t = a; t < b; t++) { const cand = [[t, t, t]].concat(k < 3 && t % 9 <= 6 ? [[t, t + 1, t + 2]] : []);
        for (const ts of cand) { const have = []; const cc = c13.slice(); for (const u of ts) if (cc[u]) { cc[u]--; have.push(u); } if (!set || have.length > set.have.length) set = { g: ts[0] === ts[1] ? 'pung' : 'chow', ts, have }; }
        const hp = Math.min(2, c13[t]); if (!pair || hp > pair.have.length) pair = { g: 'pair', ts: [t, t], have: Array(hp).fill(t) }; }
      return { set, pair }; });
    let bs = 99, pk = 0; for (let k = 0; k < 5; k++) { let s = 2 - kc[k].pair.have.length; for (let j = 0; j < 5; j++) if (j !== k) s += 3 - kc[j].set.have.length; if (s < bs) { bs = s; pk = k; } }
    for (let k = 0; k < 5; k++) groups.push(Object.assign({ kind: k }, k === pk ? kc[k].pair : kc[k].set));
  } else if (pl.kind === 'std' || pl.kind === 'pung') {
    const cc = c13.slice(); if (pl.allow) for (let t = 0; t < 34; t++) if (!pl.allow.has(t)) cc[t] = 0;
    if (pl.kind === 'pung') { for (let t = 0; t < 34; t++) if (cc[t] >= 3) groups.push({ g: 'pung', ts: [t, t, t], have: [t, t, t] }); else if (cc[t] === 2) groups.push({ g: 'pp', ts: [t, t], have: [t, t] }); }
    else { const dd = decomps(cc, 4).list[0] || []; for (const g of dd) if (g.g !== 'one') groups.push({ g: g.g, ts: g.ts, have: g.ts }); }
  } else if (pl.kind === 'pairs') { for (let t = 0; t < 34; t++) if (c13[t] >= 2) groups.push({ g: 'pp', ts: [t, t], have: [t, t] }); }
  return { pl, d, groups };
}
// 牌がどの組に入っているか（説明の文）
// 聴牌の8点：ロンで8点以上の待ちの残り r・ツモでだけ届く残り t・最高点 mx・期待値 ev（残り×(点+24)）・待ちの残り all・待ち ws・形の待ち raw
function g8(c13) {
  if (GB.shanten(c13, 0) !== 0) return null;
  const ws = waitInfo(c13); let r = 0, t = 0, mx = 0, ev = 0, all = 0, rmx = 0, tmx = 0;
  for (const w of ws) { all += w.left; rmx = Math.max(rmx, w.ron); tmx = Math.max(tmx, w.tsumo); if (w.ron >= 8) { r += w.left; mx = Math.max(mx, w.ron); ev += w.left * (w.ron + 24); } else if (w.tsumo >= 8) t += w.left; }
  return { r, t, mx, ev, all, ws, rmx, tmx, raw: GBFan.waits(tilesOf(c13), 0) };
}
const planUk = (key, c13) => { const d = famDist(key, c13); let n = 0; for (let x = 0; x < 34; x++) if (c13[x] < 4) { c13[x]++; if (famDist(key, c13) < d) n += 5 - c13[x]; c13[x]--; } return n; };   // 目標の番が進む牌の残り
const pairUk = c => { let n = 0; for (let x = 0; x < 34; x++) if (c[x] === 1 || c[x] === 3) n += 4 - c[x]; return n; };   // 七対の受け入れ（対子を1組ふやす牌の残り）
// その牌が目標の形のどこにいるか（k：切ったときに何が起きるか）
const AX2 = (o, key, ...a) => { Object.defineProperty(o, 'x', { value: X(key, ...a), writable: true, configurable: true }); return o; };
const AXF = (o, f) => { Object.defineProperty(o, 'x', { value: XF(f), writable: true, configurable: true }); return o; };
const PRE = (role, o, key, ...a) => { const core = X(key, ...a); return AXF(o, (l, T) => role ? T.cat(role.x[l], core[l]) : core[l]); };   // 形の文（role）＋理由の文
function roleOf(key, t, shape, c14, fanJ, fanE, kr, fanId) {
  const J = NM(t), g = shape.groups.find(x => x.have.includes(t)); kr = kr || 0;
  const done = (gg) => { const rest = gg.ts.slice(); for (const u of gg.have) rest.splice(rest.indexOf(u), 1); return Object.assign(rest.length ? S(`（${TJ(rest)}が来れば完成）`, ` (${TE(rest)} completes it)`) : S('', ''), { rest: rest.map(NM) }); };
  if (key === 'qd') return c14[t] === 4 ? Object.assign(SX(`［${J}］の4枚は対子2組分（国標ではOK）。`, `Your four [${J}] count as two pairs here.`, 'r.qd4', J), { k: 'qd4' }) : c14[t] >= 2 ? Object.assign([S(`［${J}］は対子で、七対の1組。`, `[${J}] is a pair — one of your seven.`), S(`［${J}］はもうそろった対子。`, `[${J}] is a finished pair.`), S(`［${J}］の2枚で、もう七対の1組になっている。`, `Your two [${J}] already make one of the seven pairs.`)].map((o, q) => AX2(o, 'r.qdp', J, q))[kr % 3], { k: 'qdp' }) : null;
  if (key === 'pph') return c14[t] >= 3 ? Object.assign(SX(`［${J}］はもうできた刻子。`, `[${J}] is a finished pung.`, 'r.pung', J), { k: 'pung' }) : c14[t] === 2 ? Object.assign(SX(`［${J}］は対子で、もう1枚来れば刻子。`, `One more [${J}] turns this pair into a pung.`, 'r.pp', J), { k: 'pp' }) : null;
  if (key === 'wmq') { const k = KIND(t), gg = shape.groups.find(x => x.kind === k), same = c14.reduce((a, v, x) => a + (KIND(x) === k ? v : 0), 0);
    if (same === 1) return Object.assign(SX(`［${J}］は手の中でただ1枚の${KINDJ[k]}。`, `[${J}] is your only tile of ${KINDE[k]}.`, 'r.kind', J, k), { k: 'kind' });
    if (gg && gg.have.includes(t)) { const d = done(gg); return Object.assign(gg.g === 'pair' ? SX(`［${J}］は${KINDJ[k]}の雀頭${TJ(gg.ts)}の牌${d.ja}。`, `[${J}] is in your ${KINDE[k]} pair ${TE(gg.ts)}${d.en}.`, 'r.kpair', J, k, gg.ts.map(NM), d.rest) : SX(`［${J}］は${KINDJ[k]}の面子${TJ(gg.ts)}の牌${d.ja}。`, `[${J}] is in your ${KINDE[k]} set ${TE(gg.ts)}${d.en}.`, 'r.kset', J, k, gg.ts.map(NM), d.rest), { k: 'kset', kind: k }); }
    return null; }
  if (g && g.g === 'req') { const d = done(g); return Object.assign(SX(`［${J}］は${fanJ}の${TJ(g.ts)}の牌${d.ja}。`, `[${J}] belongs to ${TE(g.ts)}, one of the runs for ${fanE}${d.en}.`, 'r.req', J, fanId, g.ts.map(NM), d.rest), { k: 'req', pos: d.ja ? -1 : g.ts.indexOf(t), ts: g.ts }); }
  if (g) { const n = groupName(g); if (n) return Object.assign(SX(`［${J}］は${n.ja}の牌。`, `[${J}] is in ${n.en}.`, 'r.grp', J, GD(g)), { k: g.g === 'chow' || g.g === 'pung' ? 'set' : g.g === 'pair' ? 'pair' : g.g === 'pp' ? 'pp2' : 'ta' }, g.g === 'chow' ? { pos: g.ts.indexOf(t), ts: g.ts, chow: true } : {}); }
  if (key === 'hys') return t >= 27 ? Object.assign(SX(`［${J}］は字牌で、混一色に使える。`, `[${J}] is an honour, which Half Flush can use.`, 'r.hon', J, fanId), { k: 'gen' }) : shape.pl.allow.has(t) ? Object.assign(SX(`［${J}］は集めている${SUITJ[t / 9 | 0]}の牌。`, `[${J}] is in the suit you're collecting.`, 'r.suit', J, t / 9 | 0), { k: 'gen' }) : null;
  if (key === 'qys') return shape.pl.allow.has(t) ? Object.assign(SX(`［${J}］は集めている${SUITJ[t / 9 | 0]}の牌。`, `[${J}] is in the suit you're collecting.`, 'r.suit', J, t / 9 | 0), { k: 'gen' }) : null;
  if (key === 'dyw') return t < 27 && t % 9 >= 5 ? Object.assign(SX(`［${J}］は6〜9の牌。`, `[${J}] is a 6-to-9 tile.`, 'r.dyw', J), { k: 'gen' }) : null;
  return null;
}
// 切ったときに何が起きるか（理由の文の後半。中身で分ける）
function consOf(k, d, fanJ, fanE, kind, fanId) { const o = consOf0(k, d, fanJ, fanE, kind); return AX2(o, 'c', k || '', d, fanId, kind); }
function consOf0(k, d, fanJ, fanE, kind) {
  const D = SHJ(d), E = SHE(d);
  switch (k) {
    case 'req': return S(`切ると${fanJ}の順子が欠けて、${D}に下がる。`, `Cutting it breaks one of the runs: ${fanE} drops to ${E}.`);
    case 'set': return S(`切ると面子がくずれて、${fanJ}は${D}に下がる。`, `Cutting it breaks a set: ${fanE} drops to ${E}.`);
    case 'pair': return S(`雀頭がなくなって、${fanJ}は${D}に下がるの。`, `You'd lose your pair: ${fanE} drops to ${E}.`);
    case 'pp2': return S(`対子がくずれて、${fanJ}は${D}になる。`, `It breaks a pair: ${fanE} drops to ${E}.`);
    case 'ta': return S(`面子のもとが1つ減って、${fanJ}は${D}に下がる。`, `You'd lose a near-set: ${fanE} drops to ${E}.`);
    case 'pung': return S(`刻子をくずすと、${fanJ}は${D}に下がるの。`, `Breaking the pung drops ${fanE} to ${E}.`);
    case 'pp': return S(`刻子のもとが1つ減って、${fanJ}は${D}。`, `You'd lose a pung-to-be: ${fanE} drops to ${E}.`);
    case 'qdp': return S(`対子が1組減って、${fanJ}は${D}に下がるの。`, `Cutting one loses a pair: ${fanE} drops to ${E}.`);
    case 'qd4': return S(`くずすと対子が1組減って、${fanJ}は${D}。`, `Breaking them loses a pair: ${fanE} drops to ${E}.`);
    case 'kind': return S(`その種類がなくなるから、${fanJ}は${D}に下がる。`, `That kind would be gone: ${fanE} drops to ${E}.`);
    case 'kset': return S(`${KINDJ[kind]}の組がくずれて、${fanJ}は${D}。`, `It breaks your ${KINDE[kind]} group: ${fanE} drops to ${E}.`);
  }
  return S(`切ると${fanJ}は${D}に下がる。`, `Cutting it drops ${fanE} to ${E}.`);
}
const LC = e => { const t = e.replace(/^Cutting it /, 'it ').replace(/^Cutting one /, 'cutting one ').replace(/^Breaking /, 'breaking ').replace(/^You'd /, "you'd ").replace(/^That /, 'that ').replace(/^It /, 'it '); return t[0].toLowerCase() + t.slice(1); };
const OPJ2 = ['正解！', 'そのとおり！', 'ばっちり！', 'お見事！', 'いいね！', 'さすがね！'], OPE2 = ['Right!', 'Exactly!', 'Spot on!', 'Nicely done!', 'Good call!', 'Well played!'];
const OPA = (li, i) => { const k = (li * 5 + i) % 6; return SX(OPJ2[k], OPE2[k], 'op', k); };   // ほめ言葉：レッスンごとに始めの位置をずらす
function planLesson(L, seedBase) {
  const rand = rng(seedBase), out = [], li = PLAN_LS.indexOf(L);
  const fanJ = FJ(L.fan), fanE = FE(L.fan), pts = GBFan.FANS[L.fan][1];
  const R = {}; const rj = k => { R[k] = (R[k] || 0) + 1; }; let tieN = 0;   // 一向聴の同じ距離どうしを受け入れで比べるのは400局面まで（遅いので）
  const normalOnly = L.key === 'qd';   // 七対のレッスンは「4面子1雀頭で進めるなら」と比べる
  const score = L.key === 'qd' ? c => [famDist('qd', c), -pairUk(c)] : c => [famDist(L.key, c), 0];
  const better = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  for (let tries = 0; tries < 300000 && out.length < (L.blocks ? 2500 : 2500); tries++) {
    const h = L.gen(rand); if (L.blocks) { const k = 1 + Math.floor(rand() * 2); for (let j = 0; j < k; j++) { const b = Math.floor(rand() * 3) * 9 + Math.floor(rand() * 8), sh = rand() < .5 ? [b, b] : [b, b + 1]; h.splice(Math.floor(rand() * h.length), 1, sh[0]); h.splice(Math.floor(rand() * h.length), 1, sh[1]); } }
    const nz = Math.floor(rand() * 3); for (let j = 0; j < nz; j++) h.splice(Math.floor(rand() * h.length), 1, ALL[Math.floor(rand() * 34)]); h.sort((a, b) => a - b);
    if (h.length !== 14 || counts(h).some(x => x > 4)) continue;
    const key = STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const c14 = counts(h); if (GB.shanten(c14, 0) < 0) { rj('win'); continue; }   // もう和了形（どの形でも）の手は出さない
    // 局面の作り方：七対以外は4枚そろい（暗槓が上）を出さない。暗刻3つの手はほかの打牌でも三暗刻の聴牌になりやすいので、下の「すべての打牌の8点」で確かめる
    if (L.key !== 'qd' && c14.some(v => v === 4)) { rj('quad'); continue; }
    let offpair = false;   // 1色の番で別の色の対子がある手（どれかを切ると別の色を雀頭にした聴牌になりやすい。下の8点の検査で確かめ、レッスンに3問まで）
    if (L.key === 'hys' || L.key === 'qys') { const su = [0, 1, 2].reduce((m, s) => c14.slice(s * 9, s * 9 + 9).reduce((a, b) => a + b) > c14.slice(m * 9, m * 9 + 9).reduce((a, b) => a + b) ? s : m, 0);
      offpair = c14.some((v, t) => v >= 2 && ((t < 27 && (t / 9 | 0) !== su) || (L.key === 'qys' && t >= 27))); }
    const P = discardProblem(h, score, better);
    // 順子の番の一向聴：目標の距離が同じ打牌どうしは、目標が進む牌（planUk）の多い方。差は4枚以上
    if (L.key !== 'qd' && P.best[0] === 1 && P.ans.length > (L.key === 'pph' ? 2 : 1) && P.ans.length <= 3 && tieN < 400) { tieN++;
      const uk = P.ans.map(t => { c14[t]--; const n = planUk(L.key, c14); c14[t]++; return { t, n }; }).sort((a, b) => b.n - a.n);
      if (uk[0].n - uk[1].n < 4) { rj('far/multi'); continue; }
      for (const r of P.rows) { const u = uk.find(q => q.t === r.t); if (u) { r.puk = u.n; r.tie = u !== uk[0]; } }
      P.ans = [uk[0].t]; P.puk = uk[0].n;
    }
    if (P.best[0] > (L.blocks ? 1 : 2) || P.ans.length > (L.multi ? 2 : 1)) { rj('far/multi'); continue; }   // 順子の番は聴牌か一向聴
    const best = P.best[0], wrong = P.rows.filter(r => !P.ans.includes(r.t)); if (wrong.length < 3) continue;
    if (L.key === 'qd' && (best > 1 || wrong.some(r => r.v[0] === best && r.v[1] - P.best[1] < (best ? 4 : 2)))) { rj('qdmargin'); continue; }   // 七対は一向聴まで。同じ近さなら残りの差は聴牌2枚・一向聴4枚以上
    for (const r of P.rows) { r.d = r.v[0]; }
    // ほかの打牌で、もっと高い番（七対は同じ点でも）に同じかもっと近くなる手は出さない（強い打ち手はそちらを選ぶ）
    let rival = false; const qdA = (() => { c14[P.ans[0]]--; const q = GB.shantenPairs(c14); c14[P.ans[0]]++; return q; })();
    for (const r of P.rows) { c14[r.t]--;
      if (L.key !== 'qd' && GB.shantenPairs(c14) <= best && (L.key !== 'pph' || (!P.ans.includes(r.t) && GB.shantenPairs(c14) < qdA))) rival = true;   // 碰碰和は、答えも七対を同じだけ残すなら（対子を残す手筋）出してよい
      if (Math.min(GB.shantenKnittedStraight(c14, 0), GB.shantenKnittedHonors(c14), MJ.shantenKokushi(c14)) <= best) rival = true;
      for (const f in FAMV) if (!rival && f !== L.key && f !== 'qd' && FAMV[f] > FAMV[L.key] && famDist(f, c14) <= best) rival = true;   // 七対は上の行で見る
      c14[r.t]++; if (rival) break; }
    if (rival) { rj('rival'); continue; }
    // すべての打牌の聴牌を点で見る：答えでない打牌で、答えと同じかもっと上がりやすい8点の聴牌（ロン）がある手は出さない
    for (const r of P.rows) { c14[r.t]--; r.g = g8(c14); c14[r.t]++; }
    const ag = P.rows.filter(r => P.ans.includes(r.t)).map(r => r.g);
    if (best === 0 && ag.some(g => !g || !g.ws.some(w => w.fans.includes(L.fan) && w.ron >= 8))) { rj('wait8'); continue; }
    const aR = best === 0 ? Math.min(...ag.map(g => g.r)) : 0, aEV = best === 0 ? Math.min(...ag.map(g => g.ev)) : 0;
    if (wrong.some(r => r.g && r.g.r > 0 && (best > 0 || r.g.r >= aR || r.g.ev >= aEV))) { rj('alt8'); continue; }
    if (best > 0 && wrong.some(r => r.g && r.g.tmx >= 16)) { rj('alt8'); continue; }   // ツモなら16点以上の聴牌を見送らせる問題も出さない（ロンで届かなくても強い打ち手は取る）
    const waits = best === 0 ? ag[0].ws : null;
    const sp = P.rows.map(r => { c14[r.t]--; const s = speed(c14, normalOnly); c14[r.t]++; return { t: r.t, s }; });
    if (L.key === 'qd') {   // 七対の答えは、全部の形（4面子1雀頭と七対）の向聴数と受け入れでも負けないこと
      const all = P.rows.map(r => { c14[r.t]--; const s = speed(c14, false); c14[r.t]++; return { t: r.t, s }; }), aS = all.find(q => q.t === P.ans[0]).s;
      if (all.some(q => !P.ans.includes(q.t) && !(aS.sh === 0 && q.s.sh === 0) && (q.s.sh < aS.sh || (q.s.sh === aS.sh && q.s.n > aS.n)))) { rj('qdall'); continue; } }   // 聴牌どうしは下の「すべての打牌の8点」で比べる
    const sBest = sp.reduce((m, x) => x.s.sh < m.sh || (x.s.sh === m.sh && x.s.n > m.n) ? x.s : m, sp[0].s);
    const gen = sp.filter(x => x.s.sh === sBest.sh && x.s.n === sBest.n).map(x => x.t);
    const spA0 = sp.find(x => x.t === P.ans[0]).s;
    const differs = !gen.some(t => P.ans.includes(t)) && (sBest.sh < spA0.sh || sBest.n - spA0.n >= 3);   // 速さだけの牌と答えがはっきりちがう（向聴数か受け入れ3枚以上）
    const a0 = P.ans[0], kindA = L.key === 'qd' ? (c14[a0] >= 3 ? 'extra' : 'unfit') : L.key === 'pph' ? 'unfit' : (() => { c14[a0]--; const sh = planShape(L.key, c14); c14[a0]++; return sh.groups.some(g => g.have.includes(a0)) ? 'extra' : sh.pl.allow && !sh.pl.allow.has(a0) ? 'unfit' : 'loose'; })();
    // 答えの種類（手筋をばらけさせる）
    const atype = L.key === 'qd' ? (best === 0 ? 'ten' : 'ish') + (c14[a0] >= 3 ? 't' : 's') + (c14.some(v => v === 4) ? 'q' : '')
      : L.key === 'pph' ? (best === 0 ? (waits.length >= 2 ? 'shanpon' : 'tanki') : 'ish' + best)
      : kindA + (c14[a0] >= 2 ? '2' : '1') + (a0 >= 27 ? 'z' : '') + (best ? 'i' : '');
    const allGood = !waits || waits.every(w => w.fans.includes(L.fan) && w.ron >= 8);
    if (L.key === 'qd' && P.ans.length > 1 && !ag.every(g => g && g.ws.length === 1 && g.ws[0].ron >= 8 && g.all === ag[0].all)) { rj('qdmulti'); continue; }   // 答え2つの七対は、どちらも単騎待ち1つで残りが同じ
    // 比べる相手の型：F＝同じ一向聴で目標が進む牌の枚数、cheap＝速いけど8点に届かない聴牌、E＝8点以上の聴牌どうし、fast＝向聴数・受け入れ、A・B＝七対（4面子1雀頭の聴牌／同じ牌4枚）
    const gG0 = P.rows.find(r => r.t === gen[0]).g;
    let cmp = P.puk != null ? 'F' : !differs ? 'none' : gG0 && gG0.r === 0 ? 'cheap' : gG0 ? 'E' : 'fast';
    if (L.key === 'qd') cmp = P.puk != null ? 'F' : differs ? 'fast' : 'none';
    if (L.key === 'qd') { const altT = wrong.filter(r => r.g && r.g.r === 0 && r.g.all >= 5).sort((a, b) => b.g.all - a.g.all)[0]; if (altT) cmp = 'A'; else if (c14.some((v, t) => v === 4 && !P.ans.includes(t))) cmp = 'B'; }
    out.push({ h, cmp, ans: P.ans, best, puk: P.puk, rows: P.rows, near: wrong.filter(r => r.d - best === 1).length, differs, gen, sp, key, atype, waits, allGood, ag: ag[0], offpair });
  }
  if (process.env.DBG) console.log(JSON.stringify(R)), console.log(L.id, JSON.stringify(out.reduce((m, x) => (m[x.cmp + ':' + x.atype + (x.differs ? 'D' : '')] = (m[x.cmp + ':' + x.atype + (x.differs ? 'D' : '')] || 0) + 1, m), {})), out.length, out.filter(x => x.differs).length, [...new Set(out.map(x => x.atype))].join(','));
  // 1問目は形を見れば分かる問題（1色の番は「別の色が1枚だけ」）、2問目からは「手を早く進めるだけ」の牌と答えが違う問題。
  // 答えの種類と答えの牌をなるべくばらけさせ、待ちがどれも目標の番で8点になる問題を先に。
  const pref = (a, b) => (b.allGood - a.allGood) || (a.near - b.near);
  const easyPool = out.filter(x => !x.differs && (!['hys', 'qys', 'dyw'].includes(L.key) || x.atype.startsWith('unfit1'))).sort((a, b) => a.best - b.best || pref(a, b));
  const chosen = easyPool.length ? [easyPool[0]] : [];
  let strict = true;
  const ok = x => !chosen.includes(x) && !chosen.some(y => y.ans.join() === x.ans.join()) && !(x.differs && chosen.some(y => y.differs && y.cmp === x.cmp && y.gen[0] === x.gen[0])) && !(strict && x.cmp !== 'none' && chosen.filter(y => y.cmp === x.cmp).length >= 2) && !(L.key === 'qd' && x.h && counts(x.h).some(v => v === 4) && chosen.filter(y => counts(y.h).some(v => v === 4)).length >= 3) && !(strict && L.key === 'qd' && chosen.filter(y => y.atype.replace('q', '') === x.atype.replace('q', '')).length >= 2) && !(x.offpair && chosen.filter(y => y.offpair).length >= 3) && !((L.blocks || L.key === 'pph') && x.best >= 1 && chosen.filter(y => y.best >= 1).length >= (L.key === 'pph' ? 3 : 2));
  const hard = out.filter(x => x.differs).sort(pref);
  for (const ty of L.key === 'qd' ? ['A', 'B', 'A', 'B'] : ['A', 'B', 'F', 'E', 'F']) { const x = out.filter(y => y.cmp === ty && ok(y) && y !== chosen[0]).sort((a, b) => (b.differs - a.differs) || pref(a, b))[0]; if (x && chosen.length < NQ - 1) chosen.push(x); }   // 比べる相手の型をまぜる（七対は A・B、ほかは F・E）
  if (L.blocks || L.key === 'pph') for (const pass of [0, 1]) for (const x of out.filter(y => y.best >= 1).sort((a, b) => (b.differs - a.differs) || pref(a, b))) { if (chosen.filter(y => y.best >= 1).length >= 2) break; if (ok(x) && x !== chosen[0] && (pass || !chosen.some(y => y.best >= 1 && y.cmp === x.cmp))) chosen.push(x); }   // 一向聴の問題を2問（比べる型がちがうもの）   // 一向聴の問題を2問
  for (let round = 0; round < 3 && chosen.length < NQ; round++)
    for (const x of hard) { if (chosen.length >= NQ) break; if (!ok(x)) continue; const types = chosen.map(y => y.atype); if (round === 0 && types.includes(x.atype)) continue; if (round === 1 && types.filter(t => t === x.atype).length >= 2) continue; chosen.push(x); }
  if (chosen.length < NQ) for (const x of out.filter(y => !y.differs).sort(pref)) { if (chosen.length >= NQ) break; if (ok(x) && !chosen.some(y => y.atype === x.atype)) chosen.push(x); }
  if (chosen.length < NQ) for (const x of out.filter(y => !y.differs).sort(pref)) { if (chosen.length >= NQ) break; if (ok(x)) chosen.push(x); }
  strict = false; if (chosen.length < NQ) for (const x of out.slice().sort((a, b) => (chosen.filter(y => y.cmp === a.cmp).length - chosen.filter(y => y.cmp === b.cmp).length) || pref(a, b))) { if (chosen.length >= NQ) break; if (ok(x)) chosen.push(x); }   // 足りなければ型の上限をはずす（少ない型から）   // 足りなければ型の上限をはずす
  for (const x of hard) { if (chosen.filter(y => y.differs).length >= 3) break; if (chosen.includes(x) || chosen.some(y => y.ans.join() === x.ans.join())) continue; if (x.cmp !== 'none' && chosen.filter(y => y.cmp === x.cmp).length >= 2) continue; const k = chosen.map((y, j) => [y, j]).reverse().find(([y, j]) => j > 0 && !y.differs); if (!k) break; chosen[k[1]] = x; }   // 「速さだけの牌と答えがちがう」問題を3問以上
  if (chosen.filter(x => x.differs).length < 3) throw new Error(L.id + ': differs < 3 ' + chosen.map(x => x.cmp).join());
  // 並べ方：1問目は易しい問題、あとは聴牌→一向聴（易→難）。同じ「比べる型」が続かないようにする
  const first = chosen[0], rest = chosen.slice(1).sort((a, b) => a.best - b.best || (a.differs - b.differs) || (a.near - b.near) || (b.allGood - a.allGood));
  // 並べ方をすべて試して、「同じ型が続く」回数がいちばん少なく、その中で易→難（向聴数の小さい順）にいちばん近いものを選ぶ
  let bestOrd = rest, bestCost = 1e9;
  (function perm(a, k) { if (k === a.length) { const seq = [first].concat(a); let cost = 0; for (let j = 1; j < seq.length; j++) { if (seq[j].cmp !== 'none' && seq[j].cmp === seq[j - 1].cmp) cost += 1000; const pre = { p5: ['E'], p6: ['cheap', 'E'], p9: ['F'], p10: ['cheap', 'F'] }[L.id]; if (pre && pre[j - 1] && seq[j].cmp !== pre[j - 1]) cost += 100; for (let m = 1; m < j; m++) if (seq[m].best > seq[j].best) cost += 10; } cost += a.reduce((t, y, j) => t + Math.abs(rest.indexOf(y) - j), 0); if (cost < bestCost) { bestCost = cost; bestOrd = a.slice(); } return; }
    for (let j = k; j < a.length; j++) { [a[k], a[j]] = [a[j], a[k]]; perm(a, k + 1); [a[k], a[j]] = [a[j], a[k]]; } })(rest.slice(), 0);
  chosen.splice(0, chosen.length, first, ...bestOrd);
  if (chosen.length < NQ) { if (process.env.DBG) return []; throw new Error(L.id + ': only ' + chosen.length + ' problems'); }
  const F0 = L.fan;
  const theme = AX2({ hys: S(`${fanJ}の色に寄せるなら、どれを切る？`, `Leaning into one suit for ${fanE} — what goes?`), qys: S('1色にまとめるなら、どれを切る？', `Gathering one suit — which tile goes?`), pph: S('刻子を4つ作るなら、いらないのはどれ？', 'Four pungs — which tile is not needed?'),
    wmq: S('5つの種類を残すなら、どれを切る？', 'Keeping all five kinds — which tile goes?'), qd: S('対子を7つにするなら、どれを切る？', 'Seven pairs — which tile goes?'), dyw: S('6〜9だけにするなら、どれを切る？', 'Only 6 to 9 — which tile goes?') }[L.key] || S(`どの順子で${fanJ}を作る？ いらない牌を1枚。`, `Which runs make ${fanE}? Discard one tile.`), 'y.' + (['hys', 'qys', 'pph', 'wmq', 'qd', 'dyw'].includes(L.key) ? L.key : 'chows'), F0);
  const sayAll = [theme, SX(`この手も${fanJ}を狙えるの。どれを捨てる？`, `This hand can aim for ${fanE} too. Which tile goes?`, 'y.s1', F0), SX(`${fanJ}にいちばん近づく1枚は？`, `Which discard brings ${fanE} closest?`, 'y.s2', F0), SX(`${fanJ}の形に分けてみて。余る牌はどれかな？`, `Split the hand into the ${fanE} shape. Which tile is spare?`, 'y.s3', F0), SX(`${fanJ}に向けて、いらない牌を1枚。`, `Which tile does ${fanE} not need?`, 'y.s4', F0)];
  return chosen.map((x, i) => { seen.add(x.key);
    const c14 = counts(x.h), A = x.ans, a0 = A[0];
    c14[a0]--; const shape = planShape(L.key, c14); c14[a0]++;
    const spA = x.sp.find(s => s.t === a0).s, ready = x.best === 0, aG = x.ag;
    const why = {}; let kr = 0, kq = 0, kt = 0, kp = 0;
    for (const r of x.rows) if (!A.includes(r.t)) {
      const role = roleOf(L.key, r.t, shape, c14, fanJ, fanE, kr++, F0), s = x.sp.find(q => q.t === r.t).s, fast = x.differs && x.gen[0] === r.t, J = NM(r.t), g = r.g;
      const rj = role ? role.ja : '', re = role ? role.en + ' ' : '';
      let o;
      const AN = A.map(NM);
      if (r.tie) o = [SX(`［${J}］を切っても${fanJ}は${SHJ(r.d)}のままだけど、${fanJ}が進む牌は${r.puk}枚に減る（${AJ(A)}なら${x.puk}枚）。`, `Cutting [${J}] keeps ${fanE} ${SHE(r.d)}, but only ${r.puk} tiles move it on (${x.puk} with ${AE(A)}).`, 'w.tie0', J, F0, r.d, r.puk, x.puk, AN),
        PRE(role, S(`${rj}${SHJ(r.d)}は同じでも、${fanJ}に近づく牌が${r.puk}枚だけ（${AJ(A)}を切れば${x.puk}枚）。`, `${re}Same ${SHE(r.d)}, but only ${r.puk} tiles bring ${fanE} closer (${x.puk} if you cut ${AE(A)}).`), 'w.tie1', r.d, r.puk, F0, x.puk, AN)][role ? kt++ % 2 : 0];
      else if (L.key === 'qd' && r.d === x.best) {   // 七対で近さが同じ：残りの枚数で負ける
        c14[r.t]--; const n = pairUk(c14), w = g ? g.raw : []; c14[r.t]++;
        const m0 = -x.rows.find(q => q.t === a0).v[1];
        o = ready ? SX(`［${J}］を切っても聴牌だけど、${TJs(w)}の単騎で残りは${n}枚だけ（${AJ(A)}を切れば${-x.rows.find(q => q.t === a0).v[1]}枚）。`, `Cutting [${J}] leaves a single wait on ${TEs(w)} with only ${n} left (${-x.rows.find(q => q.t === a0).v[1]} if you cut ${AE(A)}).`, 'w.qdr', J, w.map(NM), n, m0, AN)
          : [SX(`［${J}］を切っても${SHJ(r.d)}だけど、対子になる牌は${n}枚に減る（${AJ(A)}なら${-x.rows.find(q => q.t === a0).v[1]}枚）。`, `Cutting [${J}] keeps you ${SHE(r.d)}, but only ${n} tiles make a pair (${-x.rows.find(q => q.t === a0).v[1]} with ${AE(A)}).`, 'w.qd0', J, r.d, n, m0, AN),
             SX(`1枚きりの［${J}］は、あと3枚のどれが来ても対子になる大事な牌。切っても${SHJ(r.d)}だけど、受け入れは${n}枚。`, `The lone [${J}] pairs with any of 3 tiles. Cutting it keeps you ${SHE(r.d)}, but leaves ${n}.`, 'w.qd1', J, r.d, n),
             SX(`［${J}］を切ると、対子を作れる牌が［${J}］の3枚ぶん減って${n}枚。${SHJ(r.d)}のままでも損なの。`, `Cutting [${J}] loses its 3 pairing tiles: ${n} left, still ${SHE(r.d)}.`, 'w.qd2', J, n, r.d)][c14[r.t] === 1 ? kq++ % 3 : 0];
      } else if (g && g.all === 0) o = PRE(role, S(`${rj}切ると聴牌の形にはなるけど、待ちの${TJs(g.raw)}は4枚とも自分の手の中で上がれないの。${fanJ}は${SHJ(r.d)}。`, `${re}Cutting it makes a ready shape, but all four ${TEs(g.raw)} are in your own hand — no win. ${fanE}: ${SHE(r.d)}.`), 'w.own', g.raw.map(NM), F0, r.d);
      else if (g && g.r === 0) o = PRE(role, S(`${rj}切れば聴牌するけど、待ちの${WTJ(g.ws)}はロン${g.rmx}点どまり（ツモなら${g.tmx}点）でロンでは上がれない。${fanJ}は${SHJ(r.d)}に下がる。`, `${re}Cutting it gets you ready, but ${WTE(g.ws)} by ron scores only ${g.rmx} (${g.tmx} by tsumo). ${fanE} drops to ${SHE(r.d)}.`), 'w.cheap', g.ws.map(w => NM(w.w)), g.rmx, g.tmx, F0, r.d);
      else if (g) o = PRE(role, S(`${rj}切っても聴牌するけど、ロン8点以上の待ちは${g.r}枚（${AJ(A)}なら${aG.r}枚）。${fanJ}としては${SHJ(r.d)}。`, `${re}Cutting it still gets you ready, but only ${g.r} tile${g.r === 1 ? '' : 's'} win${g.r === 1 ? 's' : ''} by ron with 8+ (${aG.r} with ${AE(A)}). For ${fanE}: ${SHE(r.d)}.`), 'w.alt', g.r, aG.r, AN, F0, r.d);
      else if (fast && L.key === 'qd') { const c = consOf(role ? role.k : '', r.d, fanJ, fanE, undefined, F0); o = PRE(role, S(`${rj}4面子1雀頭で見れば切るのが早い牌だけど、${c.ja}`, `${re}Playing for four sets and a pair, it's the one to cut — but ${LC(c.en)}`), 'w.qdfast', c); }
      else if (fast) { const c = consOf(role ? role.k : '', r.d, fanJ, fanE, role && role.kind, F0); o = s.sh < spA.sh ? PRE(role, S(`${rj}早く進めるならこれ（${SHJ(s.sh)}）だけど、${c.ja.replace(/^切ると/, '')}`, `${re}It's the fast cut (${SHE(s.sh)}), but ${LC(c.en)}`), 'w.fast1', s.sh, c) : PRE(role, S(`${rj}受け入れはこれを切る方が多い（${s.n}枚）けど、${c.ja.replace(/^切ると/, '')}`, `${re}Cutting it keeps the most helpful tiles (${s.n}), but ${LC(c.en)}`), 'w.fast2', s.n, c); }
      else if (s.sh <= x.best && r.d > x.best && L.key !== 'qd') { const c = consOf(role ? role.k : '', r.d, fanJ, fanE, role && role.kind, F0); o = [PRE(role, S(`${rj}切っても${SHJ(s.sh)}は保てるけど、${c.ja.replace(/^切ると/, '')}`, `${re}Cutting it still keeps you ${SHE(s.sh)}, but ${LC(c.en)}`), 'w.keep1', s.sh, c), PRE(role, S(`${rj}手全体では${SHJ(s.sh)}のままでも、${fanJ}としては${SHJ(r.d)}に下がるの。`, `${re}The hand stays ${SHE(s.sh)}, but ${fanE} drops to ${SHE(r.d)}.`), 'w.keep2', s.sh, F0, r.d)][kp++ % 2]; }
      else if (role && role.chow && role.pos >= 0) {   // 4つ目の面子などの順子：端か真ん中かで書き分ける
        const [a, b, c3] = role.ts;
        o = role.pos === 1 ? SX(`［${J}］は${TJ(role.ts)}の順子の真ん中。抜くと順子が割れて、${fanJ}は${SHJ(r.d)}に下がる。`, `[${J}] is the middle of the run ${TE(role.ts)}; without it the run splits and ${fanE} drops to ${SHE(r.d)}.`, 'w.chowMid', J, role.ts.map(NM), F0, r.d)
          : SX(`［${J}］を切ると${TJ(role.ts)}の順子が${TJ(role.pos === 0 ? [b, c3] : [a, b])}だけになって、${fanJ}は${SHJ(r.d)}。`, `Cut [${J}] and the run ${TE(role.ts)} shrinks to ${TE(role.pos === 0 ? [b, c3] : [a, b])}, so ${fanE} drops to ${SHE(r.d)}.`, 'w.chowEnd', J, role.ts.map(NM), (role.pos === 0 ? [b, c3] : [a, b]).map(NM), F0, r.d); }
      else if (role && role.k === 'req' && role.pos >= 0) {   // そろった順子の牌：どこが抜けるかで書き分ける
        const [a, b, c3] = role.ts, D = SHJ(r.d), E = SHE(r.d);
        o = role.pos === 1 ? SX(`［${J}］は${fanJ}の${TJ(role.ts)}の真ん中。抜けると順子が2つに割れて、${D}に下がる。`, `[${J}] is the middle of ${TE(role.ts)}, a run for ${fanE}; without it the run splits in two and ${fanE} drops to ${E}.`, 'w.reqMid', J, role.ts.map(NM), F0, r.d)
          : role.pos === 0 ? SX(`［${J}］を切ると、${fanJ}の${TJ(role.ts)}が${TJ([b, c3])}だけになって${D}。`, `Cut [${J}] and your ${TE(role.ts)} run shrinks to ${TE([b, c3])}, so ${fanE} drops to ${E}.`, 'w.reqEnd', J, role.ts.map(NM), [b, c3].map(NM), F0, r.d)
          : SX(`［${J}］がないと${TJ([a, b])}が残るだけで、${fanJ}の順子がひとつ欠ける。${D}に下がるの。`, `Without [${J}], your ${TE(role.ts)} run shrinks to ${TE([a, b])}, and ${fanE} drops to ${E}.`, 'w.reqEnd2', J, role.ts.map(NM), [a, b].map(NM), F0, r.d); }
      else { const c = consOf(role ? role.k : '', r.d, fanJ, fanE, role && role.kind, F0); o = role ? AXF(S(rj + c.ja, re + c.en), (l, T) => T.cat(role.x[l], c.x[l])) : SX(`［${J}］を${c.ja.replace(/^切ると/, '切ると')}`.replace('［' + J + '］を切ると', '［' + J + '］を切ると'), `[${J}]: ${c.en}`, 'w.def', J, c); }
      why[J] = o;
    }
    // 答えの牌が「使えない」か「1枚余る」か（牌ごと）
    const useOf = t => { const n = c14[t]; c14[t]--; const sh2 = planShape(L.key, c14); c14[t]++; const used = sh2.groups.some(g => g.have.includes(t));
      if (L.key === 'qd') return n >= 3 ? S(`［${NM(t)}］は3枚のうち1枚が余る`, `the third [${NM(t)}] is spare`) : S(`［${NM(t)}］は1枚きりで対子にならない`, `the lone [${NM(t)}] makes no pair`);
      if (L.key === 'pph') return S(`［${NM(t)}］は1枚きりで刻子にならない`, `the lone [${NM(t)}] makes no pung`);
      if (L.key === 'wmq') { const kk = KIND(t), gg = sh2.groups.find(g => g.kind === kk); return S(`［${NM(t)}］は余り。${KINDJ[kk]}は${TJ(gg.ts)}の${gg.g === 'pair' ? '雀頭' : '面子'}1つで足りる`, `[${NM(t)}] is spare: one ${gg.g === 'pair' ? 'pair' : 'set'} ${TE(gg.ts)} covers the ${KINDE[kk]}`); }
      if (used) return S(`［${NM(t)}］は${n}枚のうち1枚が${fanJ}には余る`, `one of your ${n} [${NM(t)}] is spare for ${fanE}`);
      const allowed = sh2.pl.allow ? sh2.pl.allow.has(t) : true;
      if (allowed) return sh2.pl.kind === 'chows' ? S(`［${NM(t)}］はどの順子にも面子にも入らない`, `[${NM(t)}] fits none of the runs or sets`) : S(`［${NM(t)}］は${fanJ}に使える牌だけど、どの面子にもつながらない`, `[${NM(t)}] suits ${fanE} but joins no set`);
      return S(`［${NM(t)}］は${fanJ}に使えない`, `[${NM(t)}] is no use for ${fanE}`); };
    const uses = A.map(useOf); let useJ = uses.map(u => u.ja).join('し、'), useE0 = uses.map(u => u.en).join('; ');
    if (A.length === 2 && L.key === 'pph') { useJ = `${AJM(A)}も1枚きりで刻子にならない`; useE0 = `the lone ${AEN(A)} make no pung`;
      if (A[0] < 27 && A[1] === A[0] + 1 && (A[0] / 9 | 0) === (A[1] / 9 | 0)) { useJ = `両面の${TJ(A)}をくずして、対子を残すのが碰碰和の形。${AJM(A)}も刻子にならない`; useE0 = `break the open wait ${TE(A)} and keep the pairs: neither tile makes a pung`; } }
    if (A.length === 2 && L.key === 'qd' && (c14[A[0]] >= 3) === (c14[A[1]] >= 3)) { const t3 = c14[A[0]] >= 3; useJ = `${AJM(A)}も${t3 ? '3枚のうち1枚が余る' : '1枚きりで対子にならない'}`; useE0 = t3 ? `the third ${AEN(A)} are both spare` : `the lone ${AEN(A)} make no pair`; }
    // 目標の形（順子の番は割り当て）
    const req = shape.groups.filter(g => g.g === 'req').map(g => TJ(g.ts)).join(''), reqE = shape.groups.filter(g => g.g === 'req').map(g => TE(g.ts)).join(' ');
    const v = i + li, op = OPA(li, i), G = x.gen[0], sG = x.sp.find(s => s.t === G).s, gG = x.rows.find(r => r.t === G).g;
    let fastJ = '', fastE = '';
    const tieR = x.rows.filter(r => r.tie).sort((a, b) => b.puk - a.puk)[0], altA = L.key === 'qd' ? x.rows.filter(r => !A.includes(r.t) && r.g && r.g.r === 0 && r.g.all >= 5).sort((a, b) => b.g.all - a.g.all)[0] : null, quadT = L.key === 'qd' ? c14.findIndex((n, t) => n === 4 && !A.includes(t)) : -1;
    if (tieR) { fastJ = `［${NM(tieR.t)}］を切っても${SHJ(x.best)}だけど、${fanJ}が進む牌は［${NM(a0)}］なら${x.puk}枚、［${NM(tieR.t)}］なら${tieR.puk}枚。`; fastE = `Cutting [${NM(tieR.t)}] also keeps ${fanE} ${SHE(x.best)}, but only ${tieR.puk} tiles move it on (${x.puk} with [${NM(a0)}] gone). `; }
    else if (altA) { fastJ = `［${NM(altA.t)}］を切れば4面子1雀頭の聴牌（待ち${altA.g.all}枚）だけど、ロン${altA.g.rmx}点どまり（ツモ${altA.g.tmx}点）。`; fastE = `Cutting [${NM(altA.t)}] makes a four-sets-and-a-pair ready hand (${altA.g.all} waiting tiles), but it scores only ${altA.g.rmx} by ron (${altA.g.tmx} by tsumo). `; }
    else if (quadT >= 0 && x.cmp === 'B') { fastJ = `［${NM(quadT)}］の4枚は対子2組に数えるから、4枚目を切らなくていいの。`; fastE = `Your four [${NM(quadT)}] count as two pairs, so there's no need to cut the fourth. `; }
    else if (L.key === 'qd' && ready && A.length === 1 && x.cmp === 'none') { const r2 = x.rows.filter(r => !A.includes(r.t) && r.d === x.best).sort((a, b) => a.v[1] - b.v[1])[0];
      if (r2 && r2.g) { c14[r2.t]--; const n2 = pairUk(c14); c14[r2.t]++; fastJ = `［${NM(r2.t)}］を切ると${TJs(r2.g.raw)}の単騎で残り${n2}枚、［${NM(a0)}］を切れば${WTJ(x.waits)}が${aG.all}枚。`; fastE = `Cutting [${NM(r2.t)}] leaves a single wait on ${TEs(r2.g.raw)} with ${n2} left; cutting [${NM(a0)}] leaves ${WTE(x.waits)} with ${aG.all}. `; } }
    else if (x.differs) {
      if (L.key === 'qd' && x.gen.length > 1) { const pr = x.gen.every(t => c14[t] === 2); fastJ = pr ? `4面子1雀頭で進めるなら対子を1つくずすところだけど、` : `4面子1雀頭で進めるなら切る牌が変わるけど、`; fastE = pr ? `Playing for four sets and a pair, you'd break up a pair. But ` : `Playing for four sets and a pair, you'd cut something else. But `; }
      else if (L.key === 'qd') { fastJ = [`4面子1雀頭で進めるなら［${NM(G)}］だけど、`, `ふつうの形で面子を作るなら［${NM(G)}］を切るところだけど、`, `面子を作る手なら［${NM(G)}］が先だけど、`][v % 3]; fastE = `Playing for four sets and a pair, [${NM(G)}] would go. But `; }
      else if (gG && gG.all === 0) { fastJ = `［${NM(G)}］を切ると聴牌の形だけど、待ちは全部自分の手の中。`; fastE = `Cutting [${NM(G)}] looks ready, but every wait is in your own hand. `; }
      else if (gG && gG.r === 0) { fastJ = [`［${NM(G)}］なら聴牌だけど、待ちの${WTJ(gG.ws)}はロン${gG.rmx}点どまりなの（ツモなら${gG.tmx}点）。`, `［${NM(G)}］を切っても聴牌するけど、ロンだと${gG.rmx}点で8点に届かないの（ツモなら${gG.tmx}点）。`][v % 2]; fastE = `[${NM(G)}] would get you ready, but ${WTE(gG.ws)} by ron scores only ${gG.rmx} (${gG.tmx} by tsumo). `; }
      else if (gG) { fastJ = `［${NM(G)}］でも聴牌だけど、ロン8点以上の待ちは${gG.r}枚だけ。`; fastE = `[${NM(G)}] also gets you ready, but only ${gG.r} tile${gG.r === 1 ? '' : 's'} win${gG.r === 1 ? 's' : ''} by ron with 8+. `; }
      else if (sG.sh < spA.sh) { fastJ = `［${NM(G)}］なら${SHJ(sG.sh)}で早いけど、`; fastE = `[${NM(G)}] would be faster (${SHE(sG.sh)}), but `; }
      else { fastJ = `［${NM(G)}］の方が受け入れは多い（${sG.n}枚と${spA.n}枚）けど、`; fastE = `[${NM(G)}] keeps more helpful tiles (${sG.n} vs ${spA.n}), but `; }
    }
    const useE = fastE && !/\. $/.test(fastE) ? useE0 : useE0[0].toUpperCase() + useE0.slice(1);
    const planJ = req ? `${req}で${fanJ}を作る形。` : '', planE = req ? `Build ${fanE} from ${reqE}. ` : '';
    let endJ, endE;
    if (ready && A.length > 1) { endJ = `どちらを切っても七対の聴牌で、残した方の単騎待ち（残り${aG.r}枚）。`; endE = `Either way you're ready, waiting on the one you keep (${aG.r} left).`; }
    else if (ready) {
      const good = x.waits.filter(w => w.fans.includes(L.fan) && w.ron >= 8), badW = x.waits.filter(w => !good.includes(w)), W = WTJ(x.waits);
      endJ = badW.length ? `待ちは${W}。${fanJ}の8点以上で上がれるのは${WTJ(good)}よ。` : [`これで${fanJ}の聴牌ね。待ちは${W}で、ロン8点以上が${aG.r}枚残ってる。`, `${fanJ}の聴牌よ！ 待ちは${W}、いちばん高くて${aG.mx}点。`, `待ちは${W}。${fanJ}で上がれる聴牌になったの。`][v % 3];
      endE = badW.length ? `Waits: ${WTE(x.waits)}; only ${WTE(good)} wins with ${fanE} for 8+.` : [`You're ready for ${fanE}: ${WTE(x.waits)}, with ${aG.r} tile${aG.r === 1 ? '' : 's'} that win${aG.r === 1 ? 's' : ''} by ron for 8+.`, `Ready for ${fanE} on ${WTE(x.waits)} — up to ${aG.mx} points.`, `Waiting on ${WTE(x.waits)} — a win with ${fanE}.`][v % 3];
    } else { endJ = [`これで${fanJ}の${SHJ(x.best)}${i === 0 ? SHP(x.best) : ''}。`, `${fanJ}の${SHJ(x.best)}${i === 0 ? SHP(x.best) : ''}に進んだね。`, `${fanJ}の${SHJ(x.best)}${i === 0 ? SHP(x.best) : ''}をキープよ。`][(v + 1) % 3]; endE = `${fanE} is ${SHE(x.best)}${x.best === 1 ? ' (1-shanten)' : x.best === 2 ? ' (2-shanten)' : ''}.`;
      if (aG && aG.r > 0) { endJ += `しかも今は${WTJ(aG.ws)}待ちで、ロン${aG.mx}点まで上がれる聴牌よ。`; endE += ` And you're already ready on ${WTE(aG.ws)}, up to ${aG.mx} by ron.`; }
      if (aG && aG.r === 0) { endJ += `手は聴牌の形でも、${WTJ(aG.ws)}待ちはロン${aG.rmx}点で上がれないの。`; endE += ` The hand is ready in shape, but ${WTE(aG.ws)} scores only ${aG.rmx} by ron (${aG.tmx} by tsumo).`; } }
    let goodJ = `${op.ja} ${planJ}${fastJ}${useJ}。${endJ}`; const goodE = `${op.en} ${planE}${fastE}${useE}. ${endE}`;
    if (goodJ.length > 150) goodJ = `${op.ja} ${fastJ}${useJ}。${endJ}`;   // 長すぎるときは順子の割り当ての文を省く
    // ほかの12言語：上と同じ分かれ方を、言語ごとの関数で（[キー, 引数…]）
    const useD = (() => { const one = t => { const n = c14[t]; c14[t]--; const sh2 = planShape(L.key, c14); c14[t]++; const used = sh2.groups.some(g => g.have.includes(t)), T = NM(t);
        if (L.key === 'qd') return n >= 3 ? ['u.qd3', T] : ['u.qd1', T];
        if (L.key === 'pph') return ['u.pph1', T];
        if (L.key === 'wmq') { const kk = KIND(t), gg = sh2.groups.find(g => g.kind === kk); return ['u.wmq', T, kk, gg.ts.map(NM), gg.g === 'pair']; }
        if (used) return ['u.used', T, n, F0];
        if (sh2.pl.allow ? sh2.pl.allow.has(t) : true) return sh2.pl.kind === 'chows' ? ['u.chows', T] : ['u.suits', T, F0];
        return ['u.none', T, F0]; };
      if (A.length === 2 && L.key === 'pph') return [A[0] < 27 && A[1] === A[0] + 1 && (A[0] / 9 | 0) === (A[1] / 9 | 0) ? ['u.pphRy', A.map(NM)] : ['u.pph2', A.map(NM)]];
      if (A.length === 2 && L.key === 'qd' && (c14[A[0]] >= 3) === (c14[A[1]] >= 3)) return [['u.qd2', A.map(NM), c14[A[0]] >= 3]];
      return A.map(one); })();
    const fastD = (() => { const T = NM;
      if (tieR) return ['f.tie', T(tieR.t), x.best, F0, x.puk, T(a0), tieR.puk];
      if (altA) return ['f.altA', T(altA.t), altA.g.all, altA.g.rmx, altA.g.tmx];
      if (quadT >= 0 && x.cmp === 'B') return ['f.quad', T(quadT)];
      if (L.key === 'qd' && ready && A.length === 1 && x.cmp === 'none') { const r2 = x.rows.filter(r => !A.includes(r.t) && r.d === x.best).sort((a, b) => a.v[1] - b.v[1])[0];
        if (r2 && r2.g) { c14[r2.t]--; const n2 = pairUk(c14); c14[r2.t]++; return ['f.qdS', T(r2.t), r2.g.raw.map(T), n2, T(a0), x.waits.map(w => T(w.w)), aG.all]; } return null; }
      if (!x.differs) return null;
      if (L.key === 'qd' && x.gen.length > 1) return ['f.qdPr', x.gen.every(t => c14[t] === 2)];
      if (L.key === 'qd') return ['f.qdG', T(G), v % 3];
      if (gG && gG.all === 0) return ['f.own', T(G)];
      if (gG && gG.r === 0) return ['f.cheap', T(G), gG.ws.map(w => T(w.w)), gG.rmx, gG.tmx, v % 2];
      if (gG) return ['f.alt', T(G), gG.r];
      if (sG.sh < spA.sh) return ['f.faster', T(G), sG.sh];
      return ['f.more', T(G), sG.n, spA.n]; })();
    const endD = (() => { const T = NM;
      if (ready && A.length > 1) return [['e.qd2', aG.r]];
      if (ready) { const good = x.waits.filter(w => w.fans.includes(L.fan) && w.ron >= 8), badW = x.waits.filter(w => !good.includes(w));
        return [badW.length ? ['e.bad', x.waits.map(w => T(w.w)), good.map(w => T(w.w)), F0] : ['e.r', v % 3, F0, x.waits.map(w => T(w.w)), aG.r, aG.mx]]; }
      const o = [['e.ish', (v + 1) % 3, F0, x.best, i === 0]];
      if (aG && aG.r > 0) o.push(['e.plusR', aG.ws.map(w => T(w.w)), aG.mx]);
      if (aG && aG.r === 0) o.push(['e.plusR0', aG.ws.map(w => T(w.w)), aG.rmx, aG.tmx]);
      return o; })();
    const reqD = shape.groups.filter(g => g.g === 'req').map(g => g.ts.map(NM));
    const goodX = XF((l, T) => { const call = d => { const f = T[d[0]]; if (f == null) throw new Error('lesson-l10n-tpl/' + l + ': no ' + d[0]); return f(...d.slice(1)); };
      const gd = pl => T.planGood(op.x[l], pl, fastD ? call(fastD) : '', fastD ? T.open(fastD[0]) : false, useD.length > 1 ? T['u.join'](useD.map(call)) : call(useD[0]), endD.map(call));
      const full = gd(reqD.length ? T.pl(F0, reqD) : ''); return reqD.length && full.length > 1.3 * goodE.length ? gd('') : full; });   // 長すぎるときは順子の割り当ての文を省く
    const extra = x.atype.startsWith('extra');
    const badH = L.key === 'wmq' ? SX('5つの種類それぞれに、面子か雀頭が1つずつ。牌が多すぎる種類を探そう。', 'One set or the pair per kind. Look for a kind with more tiles than it needs.', 'b.wmq')
      : L.key === 'qd' ? SX('対子にならない牌、3枚目の牌を探そう。残りの多い待ちを残すのがコツよ。', 'Look for a single, or the third of three — and keep the wait with more tiles left.', 'b.qd')
      : L.key === 'pph' ? SX('対子と刻子は残して、刻子にならない牌を探そう。', 'Keep the pairs and pungs; find the tile that will never be a pung.', 'b.pph')
      : L.blocks ? (extra ? SX(`どの順子で${fanJ}を作るか決めて、重なった牌のうち使わない1枚を探そう。`, `Fix the runs for ${fanE}, then find the doubled tile you won't need.`, 'b.blkX', F0) : SX(`どの順子で${fanJ}を作るか決めて、どこにも入らない牌を探そう。`, `Fix the runs for ${fanE}, then find the tile that fits nowhere.`, 'b.blk', F0))
      : extra ? SX(`${fanJ}の形に分けてみて、1枚余る牌を探そう。`, `Split the hand for ${fanE} and find the tile left over.`, 'b.extra', F0) : x.atype.startsWith('loose') ? SX(`${fanJ}に使える牌でも、どこにもつながらない牌があるの。`, `Some tiles suit ${fanE} yet join nothing — find one.`, 'b.loose', F0) : SX(`${fanJ}の形に入らない牌を探そう。`, `Find the tile that doesn't fit ${fanE}.`, 'b.unfit', F0);
    const say = i === 0 ? SX(`${fanJ}（${pts}点）を目指そう。いらない牌を1枚捨てて！`, `Go for ${fanE} (${pts} pts). Discard the tile you don't need.`, 'y.first', F0, pts) : sayAll[(i - 1 + li) % sayAll.length];
    return { pos: { me: STR(x.h.filter((t, k) => k !== x.h.length - 1)) + ' ' + NM(x.h[x.h.length - 1]) }, end: 'stop',
      steps: [{ k: 'task', on: 'turn', say, ok: { d: A.map(NM).join(' ') }, good: S(goodJ, goodE, goodX), bad: badH, why, th: L.key }] };
  });
}
// ---------------------------------------------------------------- レッスン：手の進め方（向聴数→受け入れ、4面子1雀頭の形で数える）
const near1 = (c, t) => t < 27 && [-1, 1].some(d => { const u = t + d; return u >= 0 && u < 27 && (u / 9 | 0) === (t / 9 | 0) && c[u]; });
const near2 = (c, t) => t < 27 && [-2, -1, 1, 2].some(d => { const u = t + d; return u >= 0 && u < 27 && (u / 9 | 0) === (t / 9 | 0) && c[u]; });
const lone = (c, t) => c[t] === 1 && !near2(c, t);
const penEdge = (c, t) => { if (t >= 27 || c[t] !== 1) return false; const n = t % 9; if (n === 0) return c[t + 1] === 1 && !c[t + 2] && !c[t + 3]; if (n === 8) return c[t - 1] === 1 && !c[t - 2] && !c[t - 3]; return false; };   // 12 や 89 の辺張の端（ほかにつながりがない）
function shapeOf(c, t) {   // 答えの牌が入っていた形（嵌張・辺張）
  if (t >= 27) return null; const n = t % 9, su = (t / 9 | 0) * 9, h = u => u >= su && u < su + 9 && c[u];
  const J = (a, b, k) => S(`［${NM(a)} ${NM(b)}］の${k[0]}`, `the ${k[1]} [${NM(a)} ${NM(b)}]`), KA = ['嵌張', 'closed wait'], PE = ['辺張', 'edge wait'];
  if (n === 0 && h(t + 1) && !h(t + 2)) return J(t, t + 1, PE); if (n === 8 && h(t - 1) && !h(t - 2)) return J(t - 1, t, PE);
  if (n === 1 && h(t - 1) && !h(t + 1) && !h(t + 2)) return J(t - 1, t, PE); if (n === 7 && h(t + 1) && !h(t - 1) && !h(t - 2)) return J(t, t + 1, PE);
  if (h(t + 2) && !h(t + 1) && !h(t - 1) && !h(t - 2)) return J(t, t + 2, KA); if (h(t - 2) && !h(t - 1) && !h(t + 1) && !h(t + 2)) return J(t - 2, t, KA);
  return null;
}
// 14枚の手で、その牌がどんな形にいるか（盤の事実だけ）
function tileShape(c, t) {
  const J = NM(t);
  if (c[t] >= 3) return S(`［${J}］は刻子の牌`, `[${J}] is in a pung`);
  if (c[t] === 2) return S(`［${J}］は対子の牌`, `[${J}] is part of a pair`);
  if (t < 27) { const su = (t / 9 | 0) * 9, h = u => u >= su && u < su + 9 && c[u];
    if (h(t - 1) && h(t + 1)) return S(`［${J}］は${TJ([t - 1, t, t + 1])}の順子の牌`, `[${J}] is in the chow ${TE([t - 1, t, t + 1])}`);
    if (h(t + 1) && h(t + 2)) return S(`［${J}］は${TJ([t, t + 1, t + 2])}の順子の牌`, `[${J}] is in the chow ${TE([t, t + 1, t + 2])}`);
    if (h(t - 1) && h(t - 2)) return S(`［${J}］は${TJ([t - 2, t - 1, t])}の順子の牌`, `[${J}] is in the chow ${TE([t - 2, t - 1, t])}`);
    if (h(t - 1) || h(t + 1)) { const a = h(t - 1) ? t - 1 : t, g = { g: 'ta', ts: [a, a + 1] }; return S(`［${J}］は${groupName(g).ja}の牌`, `[${J}] is in ${groupName(g).en}`); }
    if (h(t - 2) || h(t + 2)) { const a = h(t - 2) ? t - 2 : t; return S(`［${J}］は${TJ([a, a + 2])}の嵌張の牌`, `[${J}] is in the closed wait ${TE([a, a + 2])}`); } }
  return null;
}
const RUNS = t => { const n = t % 9, su = t - n, out = []; for (let b = n - 2; b <= n; b++) if (b >= 0 && b <= 6) out.push([su + b, su + b + 1, su + b + 2].map(u => u % 9 + 1).join('')); return out; };
const EFF_LS = [
  { id: 'e1', title: S('孤立した字牌から', 'Lone honours first'), point: S('1枚だけの字牌は使いにくい', 'A lone honour is hard to use'), multi: true,
    theme: x => x.ans.every(t => t >= 27 && x.c[t] === 1),
    bad: S('1枚しかない字牌を探そう。', 'Look for an honour you hold only one of.'), say: S('1枚だけの字牌はある？ いちばん使いにくい牌を切ろう。', 'Any lone honours? Cut the least useful tile.'),
    intro: [S('どの番を狙うかまだ決まらないときは、まず手を早く進めよう。字牌は順子にならないから、1枚だけの字牌はいちばん使いにくい。', 'Before you settle on a fan, just move the hand forward. Honours can\'t make runs, so a lone honour is the least useful tile.'),
      S('聴牌まであと1枚を「一向聴」、あと2枚を「二向聴」というの。このレッスンは4面子1雀頭の形で数えよう。', 'One tile from ready is "1-shanten", two is "2-shanten". Here we count for four sets and a pair.')] },
  { id: 'e2', title: S('端の牌から', 'Edges before the middle'), point: S('1・9は順子の形が1通り', 'A 1 or 9 joins only one run'),
    theme: x => (x.ans.length === 1 && x.ans[0] < 27 && x.ans[0] % 9 >= 2 && x.ans[0] % 9 <= 6 && lone(x.c, x.ans[0]) && !x.c.some((v, t) => t >= 27 && v === 1) && x.rows.some(r => penEdge(x.c, r.t) && r.v[0] === x.best)) || x.ans.length === 1 && x.ans.every(t => t < 27 && (t % 9 === 0 || t % 9 === 8) && (lone(x.c, t) || penEdge(x.c, t))) && !x.c.some((v, t) => t >= 27 && v === 1) && x.rows.some(r => r.t < 27 && r.t % 9 >= 1 && r.t % 9 <= 7 && lone(x.c, r.t) && r.v[0] === x.best),   // 端は、ひとりぼっちか辺張の1枚。比べるのは2〜8のひとりぼっち
    bad: S('ひとりぼっちの数牌を比べて、端の1・9を探そう。', 'Compare the lone number tiles and find the 1 or 9.'), say: S('ひとりぼっちの数牌が2つ。先に切るのはどっち？', 'Two lone number tiles. Which goes first?'),
    intro: [S('数牌でも、1と9は順子になる形が少ない（123・789だけ）。ひとりぼっちの牌が2つあるなら、真ん中の牌より先に端の牌を手放そう。', 'A 1 or a 9 fits only one run (123 or 789). With two lone tiles, let the edge one go before the middle one.')] },
  { id: 'e3', title: S('両面を残す', 'Keep the open waits'), point: S('両面は2種8枚、嵌張・辺張は1種4枚', 'An open wait takes 8 tiles, a closed one 4'),
    theme: x => x.ans.length === 1 && x.ans[0] < 27 && x.c[x.ans[0]] === 1 && !!x.brk && !!x.ryan && !x.c.some((v, t) => v === 1 && lone(x.c, t)),
    bad: S('嵌張や辺張の形を探して、受け入れの少ない形から1枚外そう。', 'Find a closed or edge shape and break the one that takes fewer tiles.'), say: S('両面と嵌張・辺張、くずすならどっち？', 'An open wait or a closed one — which do you break?'),
    intro: [S('［4p 5p］のように両側が空いた形（両面）は、3p・6pの2種8枚で順子になる。［4p 6p］のような間の形（嵌張）や［1p 2p］（辺張）は1種4枚だけ。受け入れの多い形を残そう。', '[4p 5p] — an open wait — becomes a run with any 3p or 6p: 8 tiles. [4p 6p] or [1p 2p] takes one kind only: 4 tiles. Keep the wider shapes.')] },
  { id: 'e4', title: S('聴牌までの近さ', 'Closest to ready'), point: S('向聴数を数えて選ぶ', 'Count the shanten'),
    theme: x => x.ans.length === 1 && !x.c.some((v, t) => v && lone(x.c, t)) && x.hard <= (x.best === 2 ? 5 : x.best ? 3 : 1) && x.rows.filter(r => r.v[0] > x.best).length >= 4,
    bad: S('1枚ずつ、捨てたあとの向聴数を数えてみよう。', 'For each tile, count the shanten after throwing it.'), say: S('ひとりぼっちの牌はない。向聴数を数えて1枚切ろう。', 'No lone tiles here. Count the shanten and cut one.'),
    intro: [S('ひとりぼっちの牌がない手は、どの牌も何かの形に入っているの。こんなときは捨てたあとの向聴数（聴牌まであと何枚か）を1枚ずつ数えて、いちばん小さく残る牌を選ぼう。聴牌が取れる手もあるよ。', 'When no tile stands alone, every tile is in some shape. Count the shanten (tiles from ready) after each discard, and pick the one that keeps it lowest.')] },
  { id: 'e5', title: S('同じ近さなら受け入れで', 'Ties go to acceptance'), point: S('手が進む牌の枚数で比べる', 'Compare how many tiles help'),
    theme: x => x.ans.length === 1 && !lone(x.c, x.ans[0]) && !x.c.some((v, t) => t >= 27 && v === 1) && x.rows.filter(r => !x.ans.includes(r.t) && r.v[0] === x.best).length >= 2,
    bad: S('捨てたあとに手が進む牌が何種・何枚あるかを比べよう。', 'Compare how many kinds and tiles move you on after each discard.'), say: S('どれを切っても近さは同じ。受け入れがいちばん多いのは？', 'Every cut keeps the same distance. Which leaves the most helpful tiles?'),
    intro: [S('どれを捨てても向聴数が同じなら、次は「手が進む牌が何枚あるか（受け入れ）」で比べよう。', 'If every discard leaves the same shanten, compare how many tiles would move you forward — the acceptance.')] },
];
for (const L of EFF_LS) { for (const f of ['title', 'point', 'bad', 'say']) AX(L[f], L.id + '.' + f); L.intro.forEach((s, k) => AX(s, L.id + '.i' + k)); }
// 牌の形と、切ったときに何がくずれるか（盤の事実だけ）
function tileShape2(c, t) {
  const J = NM(t), mk = (ja, en, cj, ce, sd) => Object.assign(S(ja, en), { cj, ce, sd: Object.assign({ J }, sd) });   // sd：ほかの言語の文に渡す形の中身
  if (c[t] >= 3) return mk(`［${J}］は刻子の牌`, `[${J}] is in a pung`, '刻子がくずれて', 'it breaks a pung', { k: 'pung' });
  if (c[t] === 2) return mk(`［${J}］は対子の牌`, `[${J}] is part of a pair`, t >= 27 ? '字牌の対子がくずれて' : '対子がくずれて', 'it breaks a pair', { k: 'pair', hon: t >= 27 });
  if (t < 27) { const su = (t / 9 | 0) * 9, h = u => u >= su && u < su + 9 && c[u];
    for (const b of [t - 1, t, t - 2]) if (b >= su && b + 2 < su + 9 && [b, b + 1, b + 2].every(h)) { const R3 = [b, b + 1, b + 2], rest = R3.filter(u => u !== t);
      return t === b + 1 ? mk(`［${J}］は${TJ(R3)}の真ん中`, `[${J}] is the middle of the run ${TE(R3)}`, '順子が2つに割れて', 'it splits the run', { k: 'mid', ts: R3.map(NM) })
        : mk(`［${J}］は${TJ(R3)}の端の牌`, `[${J}] is an end of the run ${TE(R3)}`, `${TJ(rest)}だけが残って`, `it leaves only ${TE(rest)}`, { k: 'end', ts: R3.map(NM), rest: rest.map(NM) }); }
    if (h(t - 1) || h(t + 1)) { const a = h(t - 1) ? t - 1 : t, g = { g: 'ta', ts: [a, a + 1] }, ry = isRyan(g); return mk(`［${J}］は${groupName(g).ja}の牌`, `[${J}] is in ${groupName(g).en}`, ry ? '両面がくずれて' : '辺張がなくなって', ry ? 'it breaks an open wait' : 'it loses an edge wait', { k: ry ? 'ry' : 'pe', ts: g.ts.map(NM) }); }
    if (h(t - 2) || h(t + 2)) { const a = h(t - 2) ? t - 2 : t; return mk(`［${J}］は${TJ([a, a + 2])}の嵌張の牌`, `[${J}] is in the closed wait ${TE([a, a + 2])}`, '嵌張がなくなって', 'it loses a closed wait', { k: 'ka', ts: [a, a + 2].map(NM) }); } }
  return null;
}
function effLesson(L, seedBase) {
  const rand = rng(seedBase), out = [], li = 11 + EFF_LS.indexOf(L);
  for (let tries = 0; tries < 300000 && out.length < 60; tries++) {
    const w = winHand(rand, {}); if (!w) continue; const h = w.slice(); const nr = 2 + Math.floor(rand() * (L.id === 'e4' ? 5 : 3));
    for (let j = 0; j < nr; j++) h.splice(Math.floor(rand() * h.length), 1, ALL[Math.floor(rand() * 34)]);
    const c = counts(h); if (c.some(v => v >= 4)) continue;   // 4枚そろい（暗槓が上）は使わない
    h.sort((a, b) => a - b); const key = STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    if (GB.shanten(c, 0) < 0) continue;   // もう和了形の手は出さない
    const P = discardProblem(h, cc => { const u = ukeire(cc); return [u.sh, -u.n]; }, (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]));
    // e1：1枚きりの字牌が2つで、片方だけが役になる字牌（三元牌・場の風・自分の風）なら、客風の方を切る（場と席はここで決める）
    let vw = null;
    if (L.id === 'e1' && P.ans.length === 2 && P.best[0] >= 1 && P.ans.every(t => t >= 27 && c[t] === 1) && out.filter(o => o.vw).length < 2) {
      const [p0, q0] = P.ans, val = (t, se, ro) => t >= 31 || t - 27 === se || t - 27 === ro, opts = [];
      for (let se = 0; se < 4; se++) for (let ro = 0; ro < 2; ro++) { const a = val(p0, se, ro), b = val(q0, se, ro); if (a !== b) opts.push({ seat: se, round: ro, keep: a ? p0 : q0, cut: a ? q0 : p0 }); }
      if (opts.length) { vw = opts[Math.floor(rand() * opts.length)]; P.ans = [vw.cut]; }
    }
    const ans = P.ans, wrong = P.rows.filter(r => !ans.includes(r.t));
    if (ans.length > (L.multi ? 2 : 1) || wrong.length < 3 || P.best[0] > 2) continue;
    if (wrong.some(r => r.v[0] === P.best[0] && -P.best[1] + r.v[1] < 4 && !(vw && r.t === vw.keep))) continue;   // 同じ近さで受け入れの差が4枚未満の牌がある：答えがはっきりしない
    // 七対・組合龍などの形で数えると近さが変わる打牌がある手は使わない（このレッスンは4面子1雀頭で数える）
    if (P.rows.some(r => { c[r.t]--; const d = GB.shanten(c, 0) < MJ.shantenNormal(c, 0); c[r.t]++; return d; })) continue;
    // 聴牌の8点：答えでない打牌で、答えと同じかもっと上がりやすい8点の聴牌（ロン）があれば使わない
    for (const r of P.rows) { c[r.t]--; r.g = g8(c); c[r.t]++; }
    const ag = P.rows.find(r => r.t === ans[0]).g;
    if (P.best[0] === 0 && wrong.some(r => r.g && r.g.r > 0 && (r.g.r >= ag.r || r.g.ev >= ag.ev))) continue;
    const x = { h, c, ans, best: P.best[0], uk: -P.best[1], rows: P.rows, key, hard: wrong.filter(r => r.v[0] === P.best[0]).length, ag, vw };
    const same = wrong.filter(r => r.v[0] === x.best).sort((a, b) => a.v[1] - b.v[1]);
    c[ans[0]]--;
    if (L.id === 'e3') {   // 外す嵌張・辺張（相手の牌は答えのあとひとりぼっち）と、いちばん迷う牌がくずす両面
      c[ans[0]]++; const D5 = decomps(c, 5).list; c[ans[0]]--;
      x.brk = (() => { for (const d of D5) { const gg = d.find(q => q.ts.includes(ans[0]) && (q.g === 'ka' || (q.g === 'ta' && !isRyan(q))) && q.ts.every(u => c[u] + (u === ans[0] ? 1 : 0) === 1)); if (gg) return gg; } return null; })();
      const partner = x.brk && x.brk.ts.find(u => u !== ans[0]);
      if (!x.brk || !same.length) { c[ans[0]]++; continue; }
      // 答えのあとのどの分け方でも、相手の牌は面子（順子・刻子）に入らない。迷う牌は両面に入っている
      const D4 = decomps(c, 4).list;
      for (const r of same) { if (x.ryan) break; for (const d of D4) { const g = d.find(q => isRyan(q) && q.ts.includes(r.t)); if (g && !D4.some(dd => dd.some(q => (q.g === 'chow' || q.g === 'pung') && q.ts.includes(partner)))) { x.ryan = g; x.tm = r; break; } } }
      if (!x.ryan) { c[ans[0]]++; continue; }
    }
    x.uts = ukeire(c).ts; x.waits = x.best === 0 ? waitInfo(c) : null;
    const ok8 = can8(c, x.best); c[ans[0]]++;
    if (!ok8) continue;                                     // 8点に届かない手（形式聴牌など）は教えない
    if (x.waits && x.waits.some(w => w.ron < 8)) x.ronLow = true;
    if (!L.theme(x)) continue;
    x.allW = x.rows.every(r => ans.includes(r.t) || r.v[0] > x.best);
    if (L.id === 'e4' && out.filter(y => y.best === x.best).length >= 20) continue;   // 聴牌・一向聴・二向聴を同じくらい集める
    out.push(x);
  }
  const pool = out.sort((a, b) => (!!a.ronLow - !!b.ronLow) || (L.id === 'e4' ? b.allW - a.allW : 0) || a.hard - b.hard || b.best - a.best);
  const chosen = [];
  if (L.id === 'e1') chosen.push(...pool.filter(y => y.vw).slice(0, 2));
  if (L.id === 'e2') { const mi = pool.find(y => y.ans[0] % 9 >= 2 && y.ans[0] % 9 <= 6); if (mi) chosen.push(mi); }   // 端でも辺張なら残す問題
  if (L.id === 'e2') { const pe = pool.find(y => !lone(y.c, y.ans[0])); if (pe) chosen.push(pe); const t28 = pool.find(y => !chosen.includes(y) && y.rows.some(r => r.t < 27 && (r.t % 9 === 1 || r.t % 9 === 7) && lone(y.c, r.t) && r.v[0] === y.best) && !y.rows.some(r => r.t < 27 && r.t % 9 >= 2 && r.t % 9 <= 6 && lone(y.c, r.t) && r.v[0] === y.best)); if (t28) chosen.push(t28); }   // 辺張の端を切る問題と、2・8のひとりぼっちと比べる問題   // 役になる字牌と客風を比べる問題
  if (L.id === 'e3') { const pe = pool.find(y => y.brk && y.brk.g === 'ta'); if (pe) chosen.push(pe); }   // 辺張を外す問題を1問
  if (L.id === 'e5') { const sh = pool.filter(y => { const s = y.rows.filter(r => !y.ans.includes(r.t) && r.v[0] === y.best).sort((a, b) => a.v[1] - b.v[1])[0]; return s && tileShape2(y.c, s.t) && /両面|嵌張|辺張/.test(tileShape2(y.c, s.t).ja); }).sort((a, b) => { const r = y => { const s = y.rows.filter(q => !y.ans.includes(q.t) && q.v[0] === y.best).sort((p, q) => p.v[1] - q.v[1])[0]; return /両面/.test(tileShape2(y.c, s.t).ja) ? 0 : 1; }; return r(a) - r(b); }).slice(0, 2); chosen.push(...sh); }   // 両面の牌と比べる問題を先に   // 迷う牌が両面・嵌張・辺張の牌：形の名前で言える問題
  if (L.id === 'e4') for (const bb of [0, 2, 1, 1, 2, 1, 0, 1, 1, 1]) { if (chosen.length >= NQ) break; const x = pool.find(y => y.best === bb && !chosen.includes(y) && !chosen.some(z => z.ans.join() === y.ans.join())); if (x) chosen.push(x); }   // 聴牌・一向聴・二向聴をまぜる
  for (const x of pool) { if (chosen.length >= NQ) break; if (chosen.includes(x) || chosen.some(y => y.ans.join() === x.ans.join())) continue; chosen.push(x); }
  for (const x of pool) { if (chosen.length >= NQ) break; if (!chosen.includes(x)) chosen.push(x); }
  if (process.env.DBG) console.log(L.id, 'pool best', pool.map(x => x.best).join(''));
  if (chosen.length < NQ) throw new Error(L.id + ': only ' + chosen.length);
  chosen.sort((a, b) => a.hard - b.hard || b.best - a.best);
  const sayAll = [SX('いちばんいらない牌はどれ？ 1枚捨てよう。', 'Which tile do you need least? Discard it.', 'z.s0'), SX('手を早く進める1枚を選んで捨てて！', 'Discard the tile that moves your hand on fastest.', 'z.s1'), SX('さあ、この手は何を捨てる？', 'What goes from this hand?', 'z.s2'), SX('聴牌にいちばん近づく1枚は？', 'Which discard keeps you closest to ready?', 'z.s3'), SX('ここで何を切るかな？', 'What do you cut here?', 'z.s4'), L.say];
  return chosen.map((x, i) => { seen.add(x.key);
    const A = x.ans, a0 = A[0], v = i + li, op = OPA(li, i), wr = x.rows.filter(r => !A.includes(r.t)), ready = x.best === 0;
    const ukW = n => ready ? `待ちが${n}枚` : `受け入れが${n}枚`, ukE = n => ready ? `${n} winning tile${n === 1 ? '' : 's'}` : `${n} helpful tile${n === 1 ? '' : 's'}`;
    const keepJ = ready ? `${AJ(A)}なら聴牌` : `${AJ(A)}なら${SHJ(x.best)}のまま`, keepE = ready ? `${AE(A)} keeps you ready` : `${AE(A)} keeps you ${SHE(x.best)}`;
    const why = {}; let ks = 0, kw = 0;
    for (const r of wr) { const J = NM(r.t), sh = tileShape2(x.c, r.t);
      const AN = A.map(NM), KP = { r: ready, A: AN, d: x.best };
      why[J] = r.v[0] > x.best
        ? (sh ? [SX(`${sh.ja}。切ると${sh.cj}、${SHJ(r.v[0])}に下がる（${keepJ}）。`, `${sh.en}; cutting it ${sh.ce.replace(/^it /, '')} and drops you to ${SHE(r.v[0])} (${keepE}).`, 'v.a', sh.sd, r.v[0], KP),
              SX(`${sh.ja}だから、手放すと${sh.cj}${SHJ(r.v[0])}になるの。`, `${sh.en}, so letting it go ${sh.ce.replace(/^it /, '')}: ${SHE(r.v[0])}.`, 'v.b', sh.sd, r.v[0]),
              SX(`［${J}］を切ると${sh.cj}、聴牌が遠くなる（${SHJ(r.v[0])}）。${sh.ja}よ。`, `Cutting [${J}] ${sh.ce.replace(/^it /, '')} and pushes ready further off (${SHE(r.v[0])}).`, 'v.c', sh.sd, r.v[0])][kw++ % 3]
          : SX(`［${J}］はひとりぼっちに見えるけど、切ると${SHJ(r.v[0])}に下がる（${keepJ}）。`, `[${J}] looks alone, but cutting it drops you to ${SHE(r.v[0])} (${keepE}).`, 'v.lone', J, r.v[0], KP))
        : [SX(`［${J}］でも${ready ? '聴牌' : SHJ(x.best) + 'のまま'}だけど、${ukW(-r.v[1])}に減る（${AJ(A)}なら${x.uk}枚）。`, `[${J}] keeps you ${SHE(x.best)}, but with only ${ukE(-r.v[1])} (${x.uk} with ${AE(A)}).`, 'v.s0', J, KP, -r.v[1], x.uk),
           SX(`${sh ? sh.ja + '。' : `［${J}］は、`}切っても${ready ? '聴牌' : SHJ(x.best)}だけど、${ready ? '待ち' : '受け入れ'}は${-r.v[1]}枚。${AJ(A)}を切る方が${x.uk + r.v[1]}枚多いの。`, `${sh ? sh.en + '. ' : `[${J}]: `}Cutting it keeps you ${SHE(x.best)}, but ${AE(A)} leaves ${x.uk + r.v[1]} more.`, 'v.s1', sh ? sh.sd : null, J, KP, -r.v[1], x.uk + r.v[1])][ks++ % 2]; }
    // 比べる牌（迷いやすい牌）：レッスンごと
    const same = wr.filter(r => r.v[0] === x.best).sort((a, b) => a.v[1] - b.v[1]);
    const worse = wr.filter(r => r.v[0] > x.best).sort((a, b) => a.v[0] - b.v[0] || a.v[1] - b.v[1]);
    let tm;
    if (L.id === 'e1') tm = same.find(r => r.t >= 27) || same.find(r => lone(x.c, r.t)) || same[0] || worse.find(r => r.t >= 27 && x.c[r.t] === 2) || worse.find(r => lone(x.c, r.t)) || worse.find(r => x.c[r.t] <= 2) || worse[0];
    else if (L.id === 'e2') tm = a0 % 9 >= 2 && a0 % 9 <= 6 ? same.find(r => penEdge(x.c, r.t)) : same.find(r => r.t < 27 && r.t % 9 >= 1 && r.t % 9 <= 7 && lone(x.c, r.t));
    else if (L.id === 'e3') tm = x.tm;
    else if (L.id === 'e4') tm = worse.find(r => near2(x.c, r.t) && x.c[r.t] === 1) || worse[0];
    else tm = same[0];
    const tJ = NM(tm.t), tSame = tm.v[0] === x.best, tn = -tm.v[1];
    const cmp = tSame ? SX(`［${tJ}］と迷うけど、${ready ? '待ち' : '受け入れ'}は${x.uk}枚と${tn}枚で差がつくの。`, `[${tJ}] is close, but it leaves ${ukE(tn)} against ${x.uk}.`, 'm.same', tJ, tn, x.uk, ready)
      : SX(`［${tJ}］を切ると${SHJ(tm.v[0])}に下がる。`, `Cutting [${tJ}] drops you to ${SHE(tm.v[0])}.`, 'm.worse', tJ, tm.v[0]);
    let head;
    const AJs = AJM(A), AEs = AEN(A);
    if (L.id === 'e1' && x.vw) { const K = NM(x.vw.keep), C = NM(a0), kn = x.vw.keep >= 31 ? S('三元牌', 'a dragon') : x.vw.keep - 27 === x.vw.round ? S('場の風', 'the round wind') : S('自分の風', 'your seat wind'), fan2 = x.vw.keep >= 31 ? S('箭刻', 'Dragon Pung') : x.vw.keep - 27 === x.vw.round ? S('圏風刻', 'Prevalent Wind') : S('門風刻', 'Seat Wind');
      head = [S(`［${K}］も［${C}］も1枚きりの字牌。でも［${K}］は${kn.ja}で、刻子になれば${fan2.ja}2点。［${C}］はどちらでもない客風で、刻子でも么九刻1点だけ。だから［${C}］から切るの。`, `[${K}] and [${C}] are both lone honours, but [${K}] is ${kn.en}: as a pung it scores ${fan2.en} (2). [${C}] is a guest wind, worth only 1 as a pung, so it goes first.`),
        S(`受け入れは同じでも、字牌の値打ちがちがうの。${kn.ja}の［${K}］は刻子で${fan2.ja}2点、客風の［${C}］は么九刻1点。8点に近いのは［${K}］を残す方よ。`, `Same acceptance, different value: ${kn.en} [${K}] gives ${fan2.en} (2) as a pung, the guest wind [${C}] only 1. Keep [${K}].`)][out.indexOf(x) % 2 === 0 ? (chosen.filter(y => y.vw).indexOf(x) % 2) : (chosen.filter(y => y.vw).indexOf(x) % 2)];
      why[K] = S(`［${K}］も1枚きりで受け入れは同じだけど、${kn.ja}。刻子になれば${fan2.ja}2点で、8点に近づくから残すの。`, `[${K}] is just as lone, but it is ${kn.en}: a pung would add ${fan2.en} (2), so keep it.`); x.noCmp = true; }
    else if (L.id === 'e1') head = A.length > 1 ? [S(`${AJs}も1枚だけの字牌。どちらから切ってもいいの。`, `${AEs} are both lone honours — either can go.`), S(`1枚きりの字牌が2つ。${AJs}も面子になるにはあと2枚いるから、どちらを切っても同じよ。`, `Two lone honours: ${AEs} each need two more, so either can go.`)][v % 2] : [
      S(`［${NM(a0)}］は1枚だけの字牌。同じ牌があと2枚来ないと面子にならないの。`, `[${NM(a0)}] is a lone honour: it needs two more of the same to make a set.`),
      S(`字牌は順子にならないから、1枚きりの［${NM(a0)}］がいちばん使いにくいのよ。`, `Honours make no runs, so the lone [${NM(a0)}] is the least useful tile.`),
      S(`［${NM(a0)}］はどの牌ともつながらない。重なるのを待つより、先に手放そう。`, `[${NM(a0)}] connects with nothing. Let it go rather than wait for a match.`),
      S(`数牌なら両どなりとつながるけど、字牌の［${NM(a0)}］は同じ牌しか仲間がいないの。`, `A number tile has neighbours; the honour [${NM(a0)}] only pairs with itself.`)][v % 4];
    else if (L.id === 'e2' && a0 % 9 >= 2 && a0 % 9 <= 6) { const pt = tm.t % 9 === 0 ? tm.t + 1 : tm.t - 1, pen = TJ([Math.min(tm.t, pt), Math.max(tm.t, pt)]);   // 端でも切らない：辺張は面子のもと
      head = S(`端の［${tJ}］でも、${pen}の辺張なら面子のもと。ひとりぼっちの［${NM(a0)}］より手を進めるから、今回は真ん中の方を切るの。`, `Even the edge [${tJ}] counts when it forms the edge wait ${pen}; it does more than the lone [${NM(a0)}], so the middle tile goes this time.`);
      x.cmp2 = S(`［${tJ}］を切ると${ready ? '待ち' : '受け入れ'}は${tn}枚（［${NM(a0)}］なら${x.uk}枚）。`, `Cutting [${tJ}] leaves ${ukE(tn)} (${x.uk} with [${NM(a0)}]).`); }
    else if (L.id === 'e2') { const rs = RUNS(tm.t), mid = rs.join('・'), nn = rs.length, edge = RUNS(a0)[0], pen = !lone(x.c, a0), pt = a0 % 9 === 0 ? a0 + 1 : a0 - 1;
      head = pen ? [S(`［${NM(a0)}］は${TJ([Math.min(a0, pt), Math.max(a0, pt)])}の辺張の端。辺張は［${NM(a0 % 9 === 0 ? a0 + 2 : a0 - 2)}］の1種しか受けないから、ひとりぼっちでも${mid}の${nn}通りに使える［${tJ}］より先に外すの。`, `[${NM(a0)}] is the end of an edge wait that takes only one kind; the lone [${tJ}] still fits ${nn} runs (${mid.replace(/・/g, ', ')}), so the edge goes first.`),
          S(`つながっていても辺張は受けが狭い。［${NM(a0)}］を外して、${mid}の${nn}通りになれる［${tJ}］を残そう。`, `An edge wait is narrow even when connected: cut [${NM(a0)}] and keep [${tJ}], which fits ${nn} runs.`)][v % 2]
        : [S(`［${NM(a0)}］も［${tJ}］もひとりぼっちだけど、${a0 % 9 + 1}は${edge}の1通り、${tm.t % 9 + 1}は${mid}の${nn}通りの順子に入れるの。`, `[${NM(a0)}] and [${tJ}] are both alone, but ${a0 % 9 + 1} joins only ${edge}, while ${tm.t % 9 + 1} joins ${mid.replace(/・/g, ', ')}.`),
        S(`端の［${NM(a0)}］は${edge}にしかならない。［${tJ}］なら${mid}${nn > 2 ? 'のどれにも' : 'の2通りに'}なれるよ。`, `The edge [${NM(a0)}] only makes ${edge}; [${tJ}] can make ${mid.replace(/・/g, ', ')}.`),
        S(`ひとりぼっち同士なら端から。［${NM(a0)}］が入る順子は${edge}だけ、［${tJ}］は${mid}。`, `Between two loners, the edge goes first: [${NM(a0)}] fits ${edge} only, [${tJ}] fits ${mid.replace(/・/g, ', ')}.`)][v % 3];
      x.cmp2 = S(`［${tJ}］を切ると${ready ? '待ち' : '受け入れ'}は${tn}枚（［${NM(a0)}］なら${x.uk}枚）。`, `Cutting [${tJ}] leaves ${ukE(tn)} (${x.uk} with [${NM(a0)}]).`); }
    else if (L.id === 'e3') { const sh = groupName(x.brk), ry = groupName(x.ryan);
      head = [S(`${sh.ja}を外して、${ry.ja}を残したね。［${tJ}］を切ると、その両面がくずれるの。`, `You broke ${sh.en} and kept ${ry.en}. Cutting [${tJ}] would break that open wait.`),
        S(`${sh.ja}は1種しか受けない。［${tJ}］を切ってしまうと、2種で受ける${ry.ja}の方がくずれるのよ。`, `${sh.en[0].toUpperCase() + sh.en.slice(1)} takes one kind; cutting [${tJ}] would break ${ry.en}, which takes two.`),
        S(`両面の${TJ(x.ryan.ts)}は2種で受けられる。だから［${tJ}］は残して、1種だけの${sh.ja}から外したのね。`, `The open ${TE(x.ryan.ts)} takes two kinds, so [${tJ}] stays and ${sh.en} goes.`)][v % 3];
      { const s0 = same[0], n0 = -s0.v[1], W = ready ? '待ち' : '受け入れ';
        x.cmp3 = s0.t === tm.t ? S(`［${NM(a0)}］を切れば${W}は${x.uk}枚、［${tJ}］なら${tn}枚。`, `Cutting [${NM(a0)}] leaves ${ukE(x.uk)}; cutting [${tJ}], ${tn}.`)
          : S(`［${NM(a0)}］を切れば${W}は${x.uk}枚。次に良い［${NM(s0.t)}］でも${n0}枚、両面をくずす［${tJ}］なら${tn}枚。`, `Cutting [${NM(a0)}] leaves ${ukE(x.uk)}; the next best, [${NM(s0.t)}], leaves ${n0}, and [${tJ}] (breaking the open wait) ${tn}.`); } }
    else if (L.id === 'e4') { const vv = chosen.slice(0, i).filter(y => (y.best === 0) === ready && (y.rows.every(r => y.ans.includes(r.t) || r.v[0] > y.best)) === wr.every(r => r.v[0] > x.best)).length + (ready ? 0 : 1), s0 = tileShape2(x.c, a0), only = wr.every(r => r.v[0] > x.best), D = SHJ(x.best) + (i === 0 ? SHP(x.best) : '');
      head = ready ? [S(`ひとりぼっちの牌はないけど、1枚ずつ数えると［${NM(a0)}］を切れば聴牌よ。`, `No loners, but counting tile by tile, [${NM(a0)}] gets you ready.`), S(`${s0 ? s0.ja : `［${NM(a0)}］は形の中の牌`}だけど、切れば聴牌になるの。`, `${s0 ? s0.en : `[${NM(a0)}] sits in a shape`}, yet cutting it makes you ready.`)][vv % 2]
        : only ? [S(`ひとりぼっちの牌がない手は、向聴数を数えよう。［${NM(a0)}］を切っても${D}のまま。`, `No loners here, so count the shanten: cutting [${NM(a0)}] keeps you ${SHE(x.best)}.`),
          S(`${s0 ? s0.ja : `［${NM(a0)}］は形の中の牌`}だけど、切っても${D}のまま。ほかの牌は切ると下がるの。`, `${s0 ? s0.en : `[${NM(a0)}] sits in a shape`}, yet cutting it keeps you ${SHE(x.best)}; every other cut drops you.`),
          S(`1枚ずつ数えると、切っても${D}のままなのは［${NM(a0)}］だけ。`, `Count tile by tile: only [${NM(a0)}] keeps you ${SHE(x.best)}.`)][vv % 3]
        : [S(`ひとりぼっちの牌がない手は、向聴数を数えよう。［${NM(a0)}］を切っても${D}のまま。`, `No loners here, so count the shanten: cutting [${NM(a0)}] keeps you ${SHE(x.best)}.`),
          S(`${s0 ? s0.ja : `［${NM(a0)}］は形の中の牌`}だけど、切っても${D}のまま。`, `${s0 ? s0.en : `[${NM(a0)}] sits in a shape`}, yet cutting it keeps you ${SHE(x.best)}.`),
          S(`1枚ずつ数えてみよう。［${NM(a0)}］なら${D}のまま、受け入れもいちばん多いの。`, `Count tile by tile: [${NM(a0)}] keeps you ${SHE(x.best)} with the most helpful tiles.`)][vv % 3]; }
    else { const tsB = (() => { x.c[tm.t]--; const u = ukeire(x.c).ts; x.c[tm.t]++; return u; })(), lost = x.uts.filter(t => !tsB.includes(t) && t !== tm.t), Lj = TJs(lost.slice(0, 3)) + (lost.length > 3 ? 'など' : ''), Le = TEs(lost.slice(0, 3)) + (lost.length > 3 ? ' and more' : ''), many = lost.length > 1;
      const sh = tileShape2(x.c, tm.t);
      if (sh && /両面|嵌張|辺張/.test(sh.ja)) head = [S(`${sh.ja}。だから［${tJ}］を切ると、${Lj}を引いても手が進まなくなるの。［${NM(a0)}］を切る方が手が広いよ。`, `${sh.en}, so cutting [${tJ}] means ${Le} ${many ? 'no longer help' : 'no longer helps'}. Cutting [${NM(a0)}] keeps the hand wider.`), S(`形で見よう。${sh.ja}で、${Lj}を受ける形。この形は残して、［${NM(a0)}］から切るのね。`, `Look at the shapes: ${sh.en}, waiting for ${Le}. Keep it and cut [${NM(a0)}] instead.`)][i % 2];
      else head = [S(`［${NM(a0)}］も［${tJ}］も${ready ? '聴牌' : SHJ(x.best) + 'のまま'}。でも［${tJ}］を切ると、${Lj}を引いても手が進まなくなるの。`, `[${NM(a0)}] and [${tJ}] both keep you ${SHE(x.best)}, but without [${tJ}], ${Le} ${many ? 'no longer help' : 'no longer helps'}.`),
        S(`近さが同じなら受け入れで比べる。［${NM(a0)}］を切れば${x.uts.length}種、［${tJ}］だと${tsB.length}種の牌で手が進むよ。`, `Same distance, so compare acceptance: cutting [${NM(a0)}] leaves ${x.uts.length} kinds that help, cutting [${tJ}] only ${tsB.length}.`),
        S(`${sh ? sh.ja + 'で' : `［${tJ}］は`}、${Lj}を引いたときに手を進める牌。同じ${SHJ(x.best)}でも、［${NM(a0)}］を切る方が手が広いの。`, `${sh ? sh.en : `[${tJ}] is the tile`} that makes ${Le} useful. Same shanten, but cutting [${NM(a0)}] keeps the hand wider.`)][v % 3];
      x.cmpE5 = [S(`受け入れは［${NM(a0)}］なら${x.uk}枚、［${tJ}］なら${tn}枚。`, `Acceptance: ${x.uk} with [${NM(a0)}] cut, ${tn} with [${tJ}].`), S(`［${NM(a0)}］を切れば${x.uk}枚、［${tJ}］だと${tn}枚。その差${x.uk - tn}枚よ。`, `${x.uk} helpful tiles against ${tn} — ${x.uk - tn} more.`)][v % 2]; }
    let end;
    if (ready) { const low = x.waits.filter(w => w.ron < 8);
      end = low.length ? S(`待ちは${WTJ(x.waits)}。ただし${WTJ(low)}はロンだと8点に届かないから、ツモか手替わりを待とう。`, `Waits: ${WTE(x.waits)}. But ${WTE(low)} by ron is under 8 — wait for a tsumo or a better shape.`) : S(`待ちは${WTJ(x.waits)}の${x.uk}枚ね。`, `You're ready, waiting on ${WTE(x.waits)}: ${x.uk} tiles.`); }
    else { const D = SHJ(x.best) + (i === 0 && L.id !== 'e4' ? SHP(x.best) : '');
      end = [S(`${AJ(A)}を切れば${D}のままで、受け入れは${x.uk}枚。`, `Cutting ${AE(A)} keeps you ${SHE(x.best)}, with ${x.uk} helpful tiles.`), S(`${AJ(A)}を切ったあとの受け入れは${x.uk}枚よ。`, `After cutting ${AE(A)}, ${x.uk} tiles help.`), S(`${AJ(A)}を切って${D}、手が進む牌は${x.uk}枚。`, `Cut ${AE(A)}: you're ${SHE(x.best)}, and ${x.uk} tiles move you on.`)][v % 3]; }
    if (L.id === 'e4' && !ready) end = [S(`［${NM(a0)}］を切ったあとの受け入れは${x.uk}枚。`, `After cutting [${NM(a0)}], ${x.uk} tiles help.`), S(`［${NM(a0)}］を切れば、手が進む牌は${x.uk}枚あるの。`, `Cut [${NM(a0)}] and ${x.uk} tiles move you on.`)][v % 2];
    // ほかの12言語：上と同じ分かれ方を、言語ごとの関数で（[キー, 引数…]）
    const AN = A.map(NM), N0 = NM(a0);
    const headD = (() => {
      if (L.id === 'e1' && x.vw) { const K = NM(x.vw.keep), kn = x.vw.keep >= 31 ? 'd' : x.vw.keep - 27 === x.vw.round ? 'r' : 's', f2 = { d: 59, r: 60, s: 61 }[kn];
        AX2(why[K], 'h.vwWhy', K, kn, f2); return ['h.vw', chosen.filter(y => y.vw).indexOf(x) % 2, K, N0, kn, f2]; }
      if (L.id === 'e1') return A.length > 1 ? ['h.e1two', AN, v % 2] : ['h.e1one', N0, v % 4];
      if (L.id === 'e2' && a0 % 9 >= 2 && a0 % 9 <= 6) { const pt = tm.t % 9 === 0 ? tm.t + 1 : tm.t - 1; return ['h.e2mid', tJ, [Math.min(tm.t, pt), Math.max(tm.t, pt)].map(NM), N0]; }
      if (L.id === 'e2') { const rs = RUNS(tm.t), nn = rs.length, edge = RUNS(a0)[0], pen = !lone(x.c, a0), pt = a0 % 9 === 0 ? a0 + 1 : a0 - 1;
        return pen ? ['h.e2pen', N0, [Math.min(a0, pt), Math.max(a0, pt)].map(NM), NM(a0 % 9 === 0 ? a0 + 2 : a0 - 2), tJ, nn, rs, v % 2] : ['h.e2lone', N0, tJ, a0 % 9 + 1, edge, tm.t % 9 + 1, rs, nn, v % 3]; }
      if (L.id === 'e3') return ['h.e3', GD(x.brk), GD(x.ryan), tJ, v % 3];
      if (L.id === 'e4') { const vv = chosen.slice(0, i).filter(y => (y.best === 0) === ready && (y.rows.every(r => y.ans.includes(r.t) || r.v[0] > y.best)) === wr.every(r => r.v[0] > x.best)).length + (ready ? 0 : 1), s0 = tileShape2(x.c, a0), only = wr.every(r => r.v[0] > x.best);
        return ready ? ['h.e4r', N0, s0 ? s0.sd : null, vv % 2] : [only ? 'h.e4o' : 'h.e4n', N0, x.best, i === 0, s0 ? s0.sd : null, vv % 3]; }
      const tsB = (() => { x.c[tm.t]--; const u = ukeire(x.c).ts; x.c[tm.t]++; return u; })(), lost = x.uts.filter(t => !tsB.includes(t) && t !== tm.t), sh = tileShape2(x.c, tm.t);
      if (sh && /両面|嵌張|辺張/.test(sh.ja)) return ['h.e5s', sh.sd, tJ, lost.slice(0, 3).map(NM), lost.length > 3, N0, i % 2];
      return ['h.e5n', N0, tJ, ready, x.best, lost.slice(0, 3).map(NM), lost.length > 3, x.uts.length, tsB.length, sh ? sh.sd : null, v % 3]; })();
    const cmpD = L.id === 'e2' ? ['m.e2', tJ, tn, N0, x.uk, ready] : L.id === 'e5' ? ['m.e5', N0, x.uk, tJ, tn, v % 2]
      : L.id === 'e3' ? (same[0].t === tm.t ? ['m.e3a', N0, x.uk, tJ, tn, ready] : ['m.e3b', N0, x.uk, NM(same[0].t), -same[0].v[1], tJ, tn, ready]) : null;
    const endD = (() => { if (ready) { const low = x.waits.filter(w => w.ron < 8); return low.length ? ['n.low', x.waits.map(w => NM(w.w)), low.map(w => NM(w.w))] : ['n.wait', x.waits.map(w => NM(w.w)), x.uk]; }
      if (L.id === 'e4') return ['n.e4', N0, x.uk, v % 2];
      return ['n.i', AN, x.best, i === 0, x.uk, v % 3]; })();
    const lowEnd = ready && endD[0] === 'n.low';
    const goodX = XF((l, T) => { const call = d => { if (!d) return ''; const f = T[d[0]]; if (f == null) throw new Error('lesson-l10n-tpl/' + l + ': no ' + d[0]); return f(...d.slice(1)); };
      const hd = call(headD), en = call(endD);
      if (L.id === 'e2') return T.cat(op.x[l], hd, call(cmpD), ready ? en : '');
      if (L.id === 'e5' || L.id === 'e3') return T.cat(op.x[l], hd, call(cmpD), lowEnd ? en : '');
      const e2 = tSame ? (ready ? (lowEnd ? en : '') : T['n.short'](x.best, i === 0 && L.id !== 'e4')) : en;
      return T.cat(op.x[l], hd, x.noCmp ? '' : cmp.x[l], e2); });
    const SG = (ja, en) => S(ja, en, goodX);
    if (L.id === 'e2') return mk(x, i, SG(`${op.ja} ${head.ja}${x.cmp2.ja}${ready ? end.ja : ''}`, `${op.en} ${head.en} ${x.cmp2.en}${ready ? ' ' + end.en : ''}`), why);
    if (L.id === 'e5' || L.id === 'e3') { const cm = L.id === 'e5' ? x.cmpE5 : x.cmp3; return mk(x, i, SG(`${op.ja} ${head.ja}${cm.ja}${ready && end.ja.includes('ロン') ? end.ja : ''}`, `${op.en} ${head.en} ${cm.en}${ready && end.ja.includes('ロン') ? ' ' + end.en : ''}`), why); }
    // 比べた文で枚数を言ったときは、最後は短く
    if (tSame) end = ready ? (end.ja.includes('ロン') ? S(end.ja.replace(/^待ちは[^。]*。ただし/, 'ただし'), end.en) : S('', '')) : S(`これで${SHJ(x.best)}${i === 0 && L.id !== 'e4' ? SHP(x.best) : ''}。`, `You're ${SHE(x.best)}.`);
    return mk(x, i, SG(`${op.ja} ${head.ja}${x.noCmp ? '' : cmp.ja}${end.ja}`, `${op.en} ${head.en}${x.noCmp ? '' : ' ' + cmp.en}${end.en ? ' ' + end.en : ''}`), why);
  });
  function mk(x, i, good, why) {
    const sy = sayAll[(i + li) % sayAll.length], w = x.vw;
    return { pos: Object.assign({ me: STR(x.h.slice(0, 13)) + ' ' + NM(x.h[13]) }, w ? posWind(w.seat, w.round) : {}), end: 'stop',
      steps: [Object.assign({ k: 'task', on: 'turn', say: w ? S(seatS(w.seat, w.round).ja + sy.ja, seatS(w.seat, w.round).en + sy.en, XF((l, T) => T.cat(T.seat(w.seat, w.round), sy.x[l]))) : sy, ok: { d: x.ans.map(NM).join(' ') }, good, bad: L.bad, why }, w ? { vw: { seat: w.seat, round: w.round, keep: NM(w.keep) } } : {})] };
  }
}
// ---------------------------------------------------------------- レッスン：点を数える（クイズ）
function winHand(rand, kind) {   // 4面子1雀頭をつくる
  for (let k = 0; k < 500; k++) {
    const sets = [], c = new Array(34).fill(0);
    const suitOnly = kind.suit != null ? kind.suit : null;
    for (let i = 0; i < 4; i++) {
      const chow = kind.pung ? false : kind.chow ? true : rand() < .6;
      const pool = ALL.filter(t => (suitOnly == null || (t < 27 ? (t / 9 | 0) === suitOnly : kind.hon)) && (chow ? t < 27 && t % 9 <= 6 : true));
      const b = pool[Math.floor(rand() * pool.length)]; if (b == null) break;
      const ts = chow ? [b, b + 1, b + 2] : [b, b, b]; ts.forEach(x => c[x]++); sets.push({ k: chow ? 'c' : 'p', t: b });
    }
    const pp = ALL.filter(t => suitOnly == null || (t < 27 ? (t / 9 | 0) === suitOnly : kind.hon)); const pr = pp[Math.floor(rand() * pp.length)]; c[pr] += 2;
    if (c.some(x => x > 4) || sets.length < 4) continue;
    const ts = []; c.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); });
    ts.sets = sets; ts.pair = pr;
    return ts;
  }
  return null;
}
// ---------------------------------------------------------------- 点を数える・待ち・鳴き・払いの共通（2026-11-30 作り直し：誤答はよくある誤解から、答えの順位をそろえる、初めて出る番に注、席と場の風を書く）
// ルールコース（lesson-data.js g1〜g9）で説明した番。これ以外の番が答えの内訳・理由に出たら、そのレッスンの最初に短い注（GL）を出す。
const BASE = new Set([19, 22, 28, 39, 41, 49, 50, 51, 52, 53, 56, 59, 62, 63]);
const GL = {   // 番の短い説明（ja, en）。ここにない番（BASE 以外）が出る局面は使わない
  12: ['暗刻4つ', ''], 21: ['2・4・6・8の刻子と雀頭だけ', 'even-numbered pungs and pair only'],
  23: ['同じ色で同じ順子3つ', 'the same chow three times in one suit'], 24: ['同じ色で1つずつずれた刻子3つ', 'three pungs one step apart in one suit'],
  26: ['4・5・6の牌だけ', 'only 4, 5 and 6'], 30: ['同じ色で1つか2つずつずれた順子3つ', 'three chows in one suit, each 1 or 2 steps up'],
  32: ['同じ数の刻子が3色', 'the same pung in all three suits'], 33: ['暗刻3つ', ''],
  36: ['6〜9の牌だけ', 'only 6 to 9'], 37: ['1〜4の牌だけ', 'only 1 to 4'], 40: ['上下対称の形の牌だけ', 'only tiles that look the same upside down'],
  42: ['3色で1つずつずれた刻子', 'pungs one step apart in three suits'], 43: ['ほかに番が1つもない手', 'a hand with no other fan'],
  54: ['三元牌の刻子2つ', ''], 55: ['どの面子と雀頭にも1・9・字牌', 'a terminal or honour in every set and the pair'],
  60: ['場の風の刻子', 'a pung of the round wind'], 61: ['自分の風の刻子', 'a pung of your seat wind'],
  64: ['同じ牌4枚を槓にせず使う', 'all four of a tile used without a kong'], 65: ['同じ数の刻子が2色', 'the same pung in two suits'],
  66: ['暗刻2つ', ''], 68: ['1・9・字牌が1枚もない', 'no terminals or honours'],
  69: ['同じ色で同じ順子2つ', 'the same chow twice in one suit'], 70: ['同じ数の順子が2色', 'the same chow in two suits'],
  71: ['同じ色で6つ続く順子2つ', 'two chows making 1–6, 4–9 etc. in one suit'], 72: ['同じ色の123と789', '123 and 789 in one suit'],
  73: ['1・9・風牌の刻子。場風・自風は別の番', 'a pung of 1s, 9s or a wind; round and seat winds score their own fan'],
  75: ['数牌が2色だけ', 'only two of the three suits'], 76: ['字牌が1枚もない', ''],
  77: ['12で3、89で7を待つ', 'waiting on 3 with 12, or 7 with 89'], 78: ['13で2のように間を待つ', 'waiting in the middle, like 2 with 13'],
  79: ['雀頭の1枚を待つ', 'waiting on the pair tile'], 80: ['ツモで上がる', 'winning by tsumo'],
};
const OPOFF = L => [...L.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 6;   // 書き出しの回り方をレッスンごとにずらす
const OPL = (L, i) => OP(i + OPOFF(L)).ja + ' ', OPLE = (L, i) => OP(i + OPOFF(L)).en + ' ';
const OPT = (L, i) => TRJ(TR('op', i + OPOFF(L)), TR('sp'));   // 訳：ほめ言葉＋区切り（言語ごと）
const TRO = o => { const r = {}, b = TRB(o); for (const l of L12) if (b && b[l] != null) r[l] = b[l]; return r; };   // 文の訳の部分だけ
const GLS = { 12: '暗刻4つ', 33: '暗刻3つ', 66: '暗刻2つ', 64: '4枚使い', 65: '同じ数の刻子2色', 68: '1・9・字なし', 69: '同じ順子2つ', 70: '同じ順子2色', 71: '6つ続く順子', 72: '123と789', 73: '1・9・風の刻子', 75: '2色だけ', 76: '字なし', 77: '12で3待ち', 78: '間待ち', 79: '雀頭待ち', 80: 'ツモ', 55: '全部に1・9・字', 40: '上下対称の牌だけ', 54: '三元の刻子2つ', 60: '場の風の刻子', 61: '自分の風の刻子', 30: 'ずれた順子3つ', 26: '4〜6だけ', 36: '6〜9だけ', 37: '1〜4だけ', 43: '番なし' };   // 長い文に入れる短い説明
const OKF = id => id === 81 || BASE.has(id) || !!GL[id];
// ルールコース（lesson-data.js）で説明した番：答えに要る番はこれか、そのレッスンの導入に出る番だけ（説明していない番は答えたあとの文で注）
const RULES_TXT = (() => { require('../lesson-data.js'); return JSON.stringify(global.window.GBLessonData.RULES.map(L => L.stages)); })();
const TAUGHT = new Set([...BASE].concat(GBFan.FANS.slice(1).map(f => f[0]).filter(id => id !== 81 && RULES_TXT.includes(GBFan.FANS[id][4]))));
const introFans = L => new Set((L.intro || []).flatMap(t => [...fansIn(t.ja)]));
const KNOWN = (L, id) => id === 81 || TAUGHT.has(id) || introFans(L).has(id);
const WJ = ['東', '南', '西', '北'], WEN = ['East', 'South', 'West', 'North'];
const seatS = (seat, round) => S(`${WJ[round]}場の${WJ[seat]}家${seat === 0 ? '（親）' : ''}で、`, `${WEN[round]} round, you are ${WEN[seat]}${seat === 0 ? ' (dealer)' : ''}. `, TR('seat', seat, round));
const posWind = (seat, round) => (seat || round) ? { dealer: (4 - seat) % 4, wind: round } : {};
const PL1 = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const AN = n => (n === 8 || n === 11 || n === 18 || (n >= 80 && n < 90) ? 'an ' : 'a ') + n;
const ptsOf = f => f.fans.reduce((a, y) => a + (y.id === 81 ? 0 : y.p * y.n), 0);
function fanList(f, ja) { return f.fans.filter(x => x.id !== 81).map(x => ja ? FJ(x.id) + (x.p * x.n) + (x.n > 1 ? `（${x.n}つ）` : '') : FE(x.id) + (x.n > 1 ? ' ×' + x.n : '') + ' (' + x.p * x.n + ')').join(ja ? '・' : ', '); }
const MT = m => m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : [m.t, m.t, m.t];
const windPung = (hand, win, melds) => { const c = counts(hand.concat([win])); for (const m of melds) for (const u of MT(m)) c[u]++; return [27, 28, 29, 30].some(t => c[t] >= 3); };
const pickN = (rand, a, n) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b.slice(0, n); };
// 数の3択：誤答 cand（{v, pr, ja, en}）から、答えが小・中・大になるように2つ選ぶ。r=0 最小、1 中、2 最大。選べなければ null
function pickByRank(tot, cand, r, need, used) {
  if (used && used.__cap) cand = cand.filter(c => (used[c.ty] || 0) < (c.pr === 0 ? 3 : 2));   // 同じ種類の誤答は1レッスン2問まで（そのレッスンの主題の誤解は3問まで）   // 同じ種類の誤答は1レッスン2問まで
  const sc = c => c.pr + (used && c.ty ? 2.5 * (used[c.ty] || 0) : 0);
  const lo = cand.filter(c => c.v < tot && c.v > 0).sort((a, b) => sc(a) - sc(b)), hi = cand.filter(c => c.v > tot).sort((a, b) => sc(a) - sc(b));
  const pair2 = a => a.length < 2 ? a : [a[0], a.slice(1).find(c => c.ty !== a[0].ty) || a[1]];   // 2つの誤答は別の種類の誤解に
  const two = r === 0 ? pair2(hi) : r === 2 ? pair2(lo) : [lo[0], hi[0]].filter(Boolean);
  if (two.length < 2 || two[0].v === two[1].v) return null;
  if (need && !two.some(c => c.pr === 0)) return null;
  return two;
}
const RANKS = [1, 2, 0, 2, 0, 1, 1, 0, 2];   // 1レッスンの中で答えの順位（最小・中・最大）を同じ数ずつ
function rankSelect(pool, n, ok, noRelax, relaxTy) {   // pool：易→難。各 slot に RANKS の順位を当てて、その順位で選べる最初の問題。同じ種類の誤答はなるべく続けない
  const out = [], used = { __cap: !relaxTy };
  const cap = p => (!p.big || out.filter(o => o.x.big === p.big).length < 2) && (!p.f || out.filter(o => o.x.f && o.x.f.total === p.f.total).length < 2);   // 主役の番・合計が同じ問題は2問まで
  for (let k = 0; k < n; k++) { const r = RANKS[k], fr = p => !out.some(o => o.x === p) && cap(p); let x = pool.find(p => fr(p) && ok(p, r, true, used)), strict = true; if (!x && !noRelax) { x = pool.find(p => fr(p) && ok(p, r, false, used)); strict = false; } if (!x) return null;
    const two = ok(x, r, strict, used); for (const c of two) used[c.ty] = (used[c.ty] || 0) + 1; out.push({ x, r, two }); }
  return out;
}
// ---------------------------------------------------------------- レッスン：点を数える（クイズ）
const COUNT_LS = [
  { id: 'c1', title: S('番を足して数える', 'Add up the fan', TR('c1.t')), point: S('当てはまる番を全部足す', 'Add every fan that fits', TR('c1.p')), kind: {}, tsumo: false, fl: 0, max: 4, noWind: true,
    only: new Set([39, 41, 50, 52, 28, 22, 49, 51, 59, 62, 63, 68, 70, 73, 75, 76, 77, 78, 79]),
    intro: [S('和了した手の点は、当てはまる番を全部足して数えるよ。このレッスンはどれもロンで上がった手。鳴いていないから門前清2点がつく。', 'A win scores the sum of every fan it has. Every hand here wins by ron without calls, so each gets Concealed Hand (2).', TR('c1.i'))] },
  { id: 'c2', title: S('花牌も足す', 'Add the flowers', TR('c2.t')), point: S('花牌は1枚1点、最後に足す', 'Flowers: 1 point each, added last', TR('c2.p')), kind: {}, tsumo: false, fl: 'r', theme: true,
    intro: [S('花牌は1枚1点。8点縛りには数えないけど、上がった点には最後に足すよ。花牌の枚数は問題ごとにちがうから、よく見てね。', 'Each flower is 1 point. It doesn\'t count toward the 8 needed, but it is added to the points of a win. The number of flowers changes from hand to hand.', TR('c2.i'))] },
  { id: 'c3', title: S('ツモとロンで変わる番', 'Tsumo or ron', TR('c3.t')), point: S('門前のツモは不求人4点', 'A concealed tsumo scores 4', TR('c3.p')), kind: {}, tsumo: true, fl: 0, theme: true,
    intro: [S('鳴かずにツモで上がると不求人4点、ロンなら門前清2点。不求人には門前清と自摸（1点）が含まれるから、いっしょには足さないよ。', 'A concealed tsumo scores Fully Concealed Hand (4); a concealed ron scores Concealed Hand (2). Fully Concealed Hand includes Concealed Hand and Self-Drawn (1), so don\'t add those too.', TR('c3.i'))] },
  { id: 'c4', title: S('1色の手を数える', 'Counting a one-suit hand', TR('c4.t')), point: S('混一色6・清一色24', 'Half Flush 6, Full Flush 24', TR('c4.p')), kind: { suit: 'r', hon: true }, tsumo: false, fl: 0, need: [50, 22],
    intro: [S('1色と字牌の手は混一色6点、1色だけなら清一色24点。混一色には缺一門、清一色には無字と缺一門が含まれるから、足さないよ。', 'One suit plus honours is Half Flush (6); one suit only is Full Flush (24). Half Flush includes One Voided Suit, and Full Flush includes No Honors too — don\'t add them.', TR('c4.i'))] },
  { id: 'c5', title: S('刻子の手を数える', 'Counting a pung hand', TR('c5.t')), point: S('ロンで完成した刻子は明刻', 'A pung finished by ron is melded', TR('c5.p')), kind: { pung: true }, tsumo: false, fl: 0, need: [49], theme: true, ronPung: true,
    intro: [S('刻子4つは碰碰和6点。鳴かずに作った刻子は暗刻だけど、ロンした牌で完成した刻子は明刻あつかい（ツモなら暗刻）。だからシャンポン待ちをロンすると、暗刻は1つ減るよ。', 'Four pungs are All Pungs (6). A pung you build without calling is concealed — but a pung finished by a ron tile counts as melded (by tsumo it stays concealed). So a ron on a two-pair wait loses one concealed pung.', TR('c5.i'))] },
  { id: 'c6', title: S('上がれる？ 上がれない？', 'Can you win?', TR('c6.t')), point: S('番だけで8点あるか', 'Is it 8 without flowers?', TR('c6.p')), kind: {}, tsumo: false, fl: 'r', yesno: true,
    intro: [S('いちばん大事なのは「8点あるか」。花牌は上がった点には足すけど、8点縛りには数えない。ロンかツモかでも点が変わる（門前のツモは不求人4点）。番だけで8点に届くか判断しよう。', 'What matters most: is it 8? Flowers add to the points of a win, but not toward the 8. Ron or tsumo can change the score too (a concealed tsumo scores Fully Concealed Hand, 4). Check whether the fan alone reach 8.', TR('c6.i'))] },
  { id: 'c7', title: S('鳴いた手を数える', 'Counting a melded hand', TR('c7.t')), point: S('鳴くと門前清はつかない', 'No Concealed Hand after a call', TR('c7.p')), kind: {}, tsumo: false, fl: 0, meld: true, theme: true,
    intro: [S('チーやポンをした手は、門前清（2点）も不求人（4点）もつかない。のこった番だけで数えよう。鳴いた面子は画面の右下に並んでいるよ。', 'After a chi or pon there is no Concealed Hand (2) or Fully Concealed Hand (4). Count only the fan that remain. Your called sets sit at the lower right.', TR('c7.i'))] },
  { id: 'c8', title: S('風の刻子を数える', 'Counting wind pungs', TR('c8.t')), point: S('場の風・自分の風は2点ずつ', 'Round and seat wind: 2 each', TR('c8.p')), kind: {}, tsumo: false, fl: 0, winds: true, theme: true, strict: true,
    intro: [S('風の刻子は、場の風なら圏風刻2点、自分の風なら門風刻2点、どちらでもなければ么九刻1点。自分の風は親が東、親の下家（右）が南、向かいが西、上家（左）が北。場の風は4局ごとに東→南→西→北。', 'A wind pung scores Prevalent Wind (2) for the round wind, Seat Wind (2) for yours, else Pung of Terminals or Honors (1). The dealer is East, the dealer\'s right South, opposite West, left North. The round wind moves every four hands.', TR('c8.i'))] },
];
// よくある誤解から誤答を作る（どれも理由を言える）。pr：0＝そのレッスンの主題の誤解、1＝含まれる番を足した、2＝小さい番の数え忘れ、3＝大きい番の数え忘れ
const INCL = [[56, 62, 'm'], [56, 80, 'm'], [33, 66, 'm'], [12, 49, 'm'], [54, 59, 'x2'], [22, 76, 'm'], [22, 75, 'm'], [50, 75, 'm'], [53, 79, 'm'], [63, 76, 'm'], [68, 76, 'm'], [41, 70, 'm'], [28, 71, 'm'], [19, 62, 'm']];
let MISN = 0;
const HINT = {   // 数え忘れた番の見分け方（ひとこと）
  62: '鳴いていなければ、ロンでも門前清がつく。', 73: '1・9や風の刻子を1つずつ見よう。', 76: '字牌が1枚もなければ無字。', 75: '萬筒索のうち1色がまったくないね。',
  79: '雀頭の1枚だけを待つ形なの。', 78: '間の1枚だけを待つ形なの。', 77: '端の外側の1枚だけを待つ形なの。', 70: '2色に同じ数の順子があるね。', 69: '同じ色に同じ順子が2つあるね。',
  71: '同じ色で順子2つが6つ続いているね。', 72: '同じ色に123と789があるね。', 63: '順子4つと数牌の雀頭なら平和。', 68: '1・9・字牌が1枚もないね。', 64: '同じ牌4枚を槓にせず使っているね。',
  66: '鳴かずに作った刻子が2つあるね。', 59: '三元牌の刻子は箭刻。', 49: '刻子が4つそろっているね。', 50: '1色と字牌だけだね。', 51: '3色の順子が1つずつずれているね。', 52: '萬筒索・風・三元が全部そろっているね。',
  56: '門前でツモったら不求人。', 65: '同じ数の刻子が2色にあるね。', 80: '鳴いた手でもツモなら自摸1点。', 54: '三元牌の刻子が2つあるね。', 60: '場の風の刻子なの。', 61: '自分の風の刻子なの。',
};
const HINT_E = {
  62: 'with no calls, a ron still scores it.', 73: 'check each pung of 1s, 9s or winds.', 76: 'there is not a single honour.', 75: 'one of the three suits is missing.',
  79: 'you were waiting on the pair tile alone.', 78: 'you were waiting on the middle tile alone.', 77: 'you were waiting on the outside tile of 12 or 89.', 70: 'two suits share the same chow.', 69: 'one suit has the same chow twice.',
  71: 'two chows run on for six tiles in one suit.', 72: 'one suit has 123 and 789.', 63: 'four chows and a number pair make All Chows.', 68: 'there is no terminal or honour at all.', 64: 'all four of a tile are used without a kong.',
  66: 'two pungs were built without calling.', 59: 'any pung of dragons scores it.', 49: 'there are four pungs.', 50: 'only one suit plus honours.', 51: 'the three suits\' chows step up one by one.', 52: 'all five kinds are there.',
  56: 'a concealed tsumo is Fully Concealed Hand.', 65: 'two suits have the same pung.', 80: 'a tsumo after calls scores Self-Drawn (1).', 54: 'there are two dragon pungs.', 60: 'it is a pung of the round wind.', 61: 'it is a pung of your seat wind.',
};
function countMistakes(L, x) {
  const f = x.f, tot = f.total, out = [], has = id => f.fans.find(y => y.id === id), o = x.o;
  let ty = '';
  const add = (v, pr, ja, en, tr) => out.push({ v, pr, ja, en, ty, tr });
  if (x.fl) { ty = 'fl-'; add(tot - x.fl, 0, `花牌${x.fl}枚を足し忘れているよ。`, `That leaves out the ${PL1(x.fl, 'flower')}.`, TR('c.m.fl-', x.fl)); ty = 'fl+'; add(tot + x.fl, 0, '花牌を1枚2点で数えているよ。花牌は1枚1点。', 'That counts each flower as 2; it\'s 1 each.', TR('c.m.fl+')); }
  ty = 'meld'; if (L.meld) add(tot + 2, 0, '鳴いているのに門前清2点を足しているよ。', 'That adds Concealed Hand (2), but you called.', TR('c.m.meld'));
  ty = 'tsu2'; if (L.tsumo) add(tot - 2, 0, '不求人4点のかわりに門前清2点で数えているよ。門前のツモは不求人。', 'That scores Concealed Hand (2) instead of Fully Concealed Hand (4). A concealed tsumo is Fully Concealed Hand.', TR('c.m.tsu2'));
  if (!L.tsumo && f.form === 'std' && counts(x.hand)[x.win] >= 2) {   // ロンで完成した刻子を暗刻と数えた（鳴いた手も）
    const g = GBFan.calc(Object.assign({}, o, { tsumo: true }));
    ty = 'ronpung'; if (g.ok && g.form === 'std') { const c4 = g.fans.some(y => y.id === 12), v = g.fans.reduce((a, y) => a + ([56, 80, 81].includes(y.id) ? 0 : y.p * y.n), 0) + (c4 || x.melds.length ? 0 : 2) + x.fl;
      const nm = c4 ? '四暗刻' : g.fans.some(y => y.id === 33) ? '三暗刻' : '双暗刻';
      if (v > tot) add(v, L.ronPung || x.melds.length ? 0 : 1, `ロンで完成した［${STR([x.win, x.win, x.win])}］も暗刻と数えて、${nm}にしているよ。ロンで完成した刻子は明刻。`,
        `That counts the pung finished by ron on [${NM(x.win)}] as concealed (${c4 ? 'Four Concealed Pungs' : nm === '三暗刻' ? 'Three Concealed Pungs' : 'Two Concealed Pungs'}); a pung finished by ron counts as melded.`, TR('c.m.ronpung', x.win, c4 ? 12 : nm === '三暗刻' ? 33 : 66)); }
  }
  if (L.winds) {   // 席・場の風の取りちがえ（風の刻子ごとに）
    const all = counts(x.hand.concat([x.win], x.melds.flatMap(MT)));
    const other = k => [0, 1, 2, 3].find(z => z !== k && all[27 + z] < 3);
    for (const w of [27, 28, 29, 30].filter(t => all[t] >= 3)) { const k = w - 27, J = `［${STR([w, w, w])}］`;
      const vs = [];
      if (k !== x.seat) vs.push([k, x.round, `${J}を自分の風と思って門風刻にしているよ。あなたは${WJ[x.seat]}家。`, `That scores ${NM(w)} as your seat wind; you are ${WEN[x.seat]}.`, TR('c.m.wSeat', w, x.seat)]);
      else vs.push([other(k), x.round, `${J}はあなたの風（${WJ[x.seat]}家）。么九刻ではなく門風刻2点だよ。`, `${NM(w)} is your seat wind (${WEN[x.seat]}): it scores Seat Wind (2), not a Pung of Terminals or Honors.`, TR('c.m.wSeatOk', w, x.seat)]);
      if (k !== x.round) vs.push([x.seat, k, `${J}を場の風と思って圏風刻にしているよ。いまは${WJ[x.round]}場。`, `That scores ${NM(w)} as the round wind; it is the ${WEN[x.round]} round.`, TR('c.m.wRound', w, x.round)]);
      else vs.push([x.seat, other(k), `いまは${WJ[x.round]}場だから、${J}は場の風。么九刻ではなく圏風刻2点だよ。`, `It is the ${WEN[x.round]} round, so ${NM(w)} scores Prevalent Wind (2), not a Pung of Terminals or Honors.`, TR('c.m.wRoundOk', w, x.round)]);
      for (const [s2, r2, ja, en, tr] of vs) { ty = 'w' + (s2 !== x.seat ? 's' : 'r') + (k === (s2 !== x.seat ? x.seat : x.round) ? '-' : '+'); const g = GBFan.calc(Object.assign({}, o, { seat: s2, round: r2 })); if (g.ok && g.total !== tot) add(g.total, 0, ja, en, tr); }
    }
  }
  ty = 'ron4'; if (!L.tsumo && has(62)) add(tot + 2, 1, 'ロンなのに不求人4点で数えているよ。不求人はツモのときだけ。', 'That scores Fully Concealed Hand (4), but that is only for a tsumo.', TR('c.m.ron4'));
  for (const [big, small, how] of INCL) if (has(big) && !has(small)) { ty = 'inc' + big + '-' + small; const p = GBFan.FANS[small][1] * (how === 'x2' ? 2 : 1);
    add(tot + p, L.tsumo && big === 56 ? 0 : 1, `${FJ(big)}に${FJ(small)}${p}点も足しているよ。${FJ(big)}には${FJ(small)}が含まれるから足さない。`, `That adds ${FE(small)} (${p}) on top of ${FE(big)}, which already includes it, so don't add it.`, TR('c.m.inc', big, small, p)); }
  for (const y of f.fans) { if ((y.id === 60 || y.id === 61) && !has(73)) { ty = 'yinc'; add(tot + 1, L.winds ? 0 : 1, `${FJ(y.id)}に么九刻1点も足しているよ。${FJ(y.id)}には么九刻が含まれる。`, `That adds a Pung of Terminals or Honors (1) on top of ${FE(y.id)}, which includes it.`, TR('c.m.yinc', y.id)); } }
  for (const y of f.fans) { if (y.id === 81 || y.id === 43 || y.p > 6 || (L.winds && [60, 61].includes(y.id))) continue; const p = y.p * y.n, pr = y.p <= 2 ? 2 : 3; ty = 'fg' + y.id;
    const fw = ['を数え忘れているよ。', 'が抜けているよ。', 'を見落としたね。'][MISN++ % 3]; add(tot - p, pr, (y.n > 1 ? `${FJ(y.id)}${p}点（${y.n}つ）` : `${FJ(y.id)}${p}点`) + fw + (HINT[y.id] || ''), `That misses ${FE(y.id)}${y.n > 1 ? ' ×' + y.n : ''} (${p})` + (HINT_E[y.id] ? ': ' + HINT_E[y.id] : '.'), TR('c.m.fg', y.id, y.n, p, !!HINT_E[y.id]));
    ty = 'fn' + y.id; for (let k = 1; k < y.n; k++) add(tot - y.p * (y.n - k), pr, `${FJ(y.id)}を${k}つしか数えていないよ。${y.n}つある。`, `That counts only ${['', 'one', 'two', 'three'][k]} ${FE(y.id)}; there are ${y.n}.`, TR('c.m.fn', y.id, k, y.n)); }   // 値は tot − p×(n−k)（k つだけ数えた）
  const seen2 = new Map(); for (const c of out.sort((a, b) => a.pr - b.pr)) if (c.v >= 5 && c.v !== tot && !seen2.has(c.v)) seen2.set(c.v, c);
  return [...seen2.values()];
}
function countLesson(L, seedBase) {
  const rand = rng(seedBase), pool = [];
  for (let tries = 0; tries < (L.only ? 1500000 : 400000) && pool.length < 200; tries++) {
    const kind = Object.assign({}, L.kind); if (kind.suit === 'r') kind.suit = Math.floor(rand() * 3); if (L.need && L.need.includes(22)) kind.hon = rand() < .5;
    const ts = winHand(rand, kind); if (!ts) continue;
    let rest = ts.slice(), melds = [];
    if (L.meld) { const sets = ts.sets.slice().sort(() => rand() - .5).slice(0, 1 + Math.floor(rand() * 2)); for (const st of sets) { const tt = st.k === 'c' ? [st.t, st.t + 1, st.t + 2] : [st.t, st.t, st.t]; for (const u of tt) rest.splice(rest.indexOf(u), 1); melds.push({ k: st.k === 'c' ? 'chi' : 'pon', t: st.t }); } }
    const win = rest[Math.floor(rand() * rest.length)], hand = rest.slice(); hand.splice(hand.indexOf(win), 1);
    const wp = windPung(hand, win, melds); if (L.noWind && wp) continue; if (L.winds && !wp) continue;
    const seat = L.winds ? Math.floor(rand() * 4) : 0, round = L.winds ? Math.floor(rand() * 4) : 0;
    const fl = L.fl === 'r' ? (L.yesno ? 2 : 1) + Math.floor(rand() * 3) : L.fl;
    const key = 'c' + STR(ts) + win + melds.length; if (seen.has(key) || pool.some(o => o.key === key)) continue;
    const o = { melds, hand, win, tsumo: L.tsumo, flowers: fl, seat, round }, f = GBFan.calc(o);
    if (!f.ok || !f.fans.every(y => OKF(y.id) && KNOWN(L, y.id)) || (L.only && !f.fans.every(y => L.only.has(y.id)))) continue;   // 答えの番はルールコースかこのレッスンの導入で教えた番だけ
    const nf = f.fans.filter(x => x.id !== 81).length;
    if (L.yesno) { if (f.pts > 10 || f.pts < 5 || nf > 5) continue; if (f.pts < 8 && f.pts + fl < 8) continue; }
    else { if (f.pts < 8 || f.pts > 36 || nf > (L.max || 5)) continue; if (L.need && !f.fans.some(x => L.need.includes(x.id))) continue; }
    if (L.tsumo && !f.fans.some(x => x.id === 56)) continue;
    if (L.ronPung && !hand.some((t, i, a) => a.filter(u => u === t).length === 2 && t === win)) continue;   // シャンポン待ちのロン
    if (L.winds && f.fans.some(y => y.id === 43)) continue;
    { const cc = counts(hand.concat([win])), ds = GBFan.decomp(cc, 4 - melds.length), pw = d => d.sets.some(q => q.k === 'p' && q.t === win);   // ロンの牌が刻子にも順子にも入る手は使わない（明刻か暗刻かが分かれる）
      if (counts(hand)[win] >= 2 && ds.some(pw) && ds.some(d => !pw(d) && d.pair !== win)) continue; }
    const MSKIP = { c3: [56], c4: [50, 22], c5: [49, 33, 12] }[L.id] || [], bg = f.fans.filter(y => y.id !== 81 && !MSKIP.includes(y.id) && y.p >= 6).sort((a, b) => b.p * b.n - a.p * a.n)[0], x = { ts, hand, win, f, key, nf, melds, fl, seat, round, o, wp, big: bg ? bg.id : 0 };
    if (!L.yesno) { x.mis = countMistakes(L, x); if (x.mis.length < 2) continue; }
    pool.push(x);
  }
  pool.sort((a, b) => a.nf - b.nf || a.f.total - b.f.total);
  let chosen;
  if (L.yesno) {
    const fk = x => x.f.fans.filter(y => y.id !== 81).map(y => y.id + 'x' + y.n).join(), pat = ['n', 'y8', 't7', 'y', 't6', 'y8'], used = new Set(); chosen = [];
    const tsuPts = o => { const g = GBFan.calc(Object.assign({}, o.o, { tsumo: true })); return g.ok ? g.pts : 0; };
    const src = { n: pool.filter(o => o.f.pts < 8 && tsuPts(o) < 8), t7: pool.filter(o => o.f.pts === 7 && tsuPts(o) >= 8), t6: pool.filter(o => o.f.pts === 6 && tsuPts(o) >= 8), y: pool.filter(o => o.f.pts > 8), y8: pool.filter(o => o.f.pts === 8) };
    for (const want of pat) { const x = src[want].find(o => !used.has(o) && !chosen.some(c => fk(c.x) === fk(o)) && chosen.filter(c => c.x.big === o.big).length < 2) || src[want].find(o => !used.has(o) && !chosen.some(c => fk(c.x) === fk(o))); if (!x) throw new Error(L.id + ': yes/no ' + want); used.add(x); chosen.push({ x }); }
  } else {
    const fk = x => x.f.fans.map(y => y.id + 'x' + y.n).join(); let uniq = pool.filter((x, i, a) => a.findIndex(y => fk(y) === fk(x)) === i);
    if (L.need && L.need.includes(22)) { const a = uniq.filter(x => x.f.fans.some(y => y.id === 22)), b = uniq.filter(x => !a.includes(x)); uniq = []; for (let k = 0; k < Math.max(a.length, b.length); k++) { if (b[k]) uniq.push(b[k]); if (a[k]) uniq.push(a[k]); } }
    const okF = (p, r, strict, used) => pickByRank(p.f.total, p.mis, r, L.theme && strict, used); chosen = rankSelect(uniq, NQ, okF, L.strict) || rankSelect(uniq, NQ, okF, L.strict, true);
    if (!chosen) throw new Error(L.id + ': rank select failed (' + uniq.length + ' in pool)');
    chosen.sort((a, b) => a.x.nf - b.x.nf || a.x.f.total - b.x.f.total);
  }
  return chosen.map(({ x, two }, i) => { seen.add(x.key);
    const tot = x.f.total, pts = x.f.pts, ja = fanList(x.f, true), en = fanList(x.f, false), fl = x.fl;
    const how = L.tsumo ? S('ツモ', 'by tsumo') : S('ロン', 'by ron');
    const handS = '［' + STR(x.hand) + '］＋［' + NM(x.win) + '］', handE = '[' + STR(x.hand) + '] + [' + NM(x.win) + ']';
    const ws = (x.wp || L.winds) ? seatS(x.seat, x.round) : S('', ''), WS = (x.wp || L.winds) ? TRO(ws) : '';
    const chickJ = x.f.fans.some(y => y.id === 43) ? '番が1つもない手は無番和8点で上がれる。' : '', chickE = x.f.fans.some(y => y.id === 43) ? ' A hand with no fan at all scores Chicken Hand (8).' : '';
    const sumJ = fl ? `番が${ja}で${pts}点。花牌${fl}枚を足して${tot}点` : `${ja}で${tot}点`, sumE = fl ? `fan ${en} = ${pts}, plus ${PL1(fl, 'flower')} = ${tot}` : `${en} = ${tot}`;
    const mJ = x.melds.length ? x.melds.map(m => `［${STR(MT(m))}］を${m.k === 'chi' ? 'チー' : 'ポン'}`).join('、') + '。' : '', mE = x.melds.length ? x.melds.map(m => `${m.k === 'chi' ? 'Chi' : 'Pon'} [${STR(MT(m))}]`).join(', ') + '. ' : '';
    let step;
    if (L.yesno) {
      const ok = pts >= 8, gt = GBFan.calc(Object.assign({}, x.o, { tsumo: true })), tsu = gt.ok ? gt.pts : 0, tw = !ok && tsu >= 8, tj = fanList(gt, true), te = fanList(gt, false);
      const O = [S('番だけで8点以上。上がれる', 'Your fan total is 8 or more: you can win', TR('c.yn.o0')), S('ロンでもツモでも8点未満。上がれない', 'Under 8 by ron and by tsumo: you can\'t win', TR('c.yn.o1')), S('番は8点未満。でも花牌を足せば上がれる', 'Your fan total is under 8, but the flowers make it: you can win', TR('c.yn.o2')),
        pts === 8 ? S('番はちょうど8点。8点ちょうどでは上がれない', 'Your fan total is exactly 8, and exactly 8 isn\'t enough', TR('c.yn.o3a')) : S('ロンでは足りない。でもツモなら上がれる', 'Not enough by ron, but a tsumo would win', TR('c.yn.o3b'))];
      const flW = S(`花牌${fl}枚を足すと${tot}点でも、8点縛りは番だけで数えるよ。`, `With ${PL1(fl, 'flower')} it's ${tot}, but the 8 counts fan only.`, TR('c.yn.flw', fl, tot));
      const W = ok ? [null, S(`あなたの番は${ja}で${pts}点。ロンでも8点に届いているよ。`, `Your fan: ${en} = ${pts}. That reaches 8 even by ron.`, TR('c.yn.ok1', x.f, pts)), S(`花牌がなくても、番だけで${pts}点（${ja}）ある。`, `Even without flowers your fan make ${pts} (${en}).`, TR('c.yn.ok2', x.f, pts)),
          pts === 8 ? S('8点ちょうどでも上がれる。8点「以上」なら上がれるよ。', 'Exactly 8 is enough: the rule is 8 or more.', TR('c.yn.ok3a')) : S(`ロンでも番だけで${pts}点。ツモを待たなくても上がれるよ。`, `Even by ron your fan make ${pts}: no need to wait for a tsumo.`, TR('c.yn.ok3b', pts))]
        : tw ? [S(`ロンだと番は${ja}で${pts}点。8点に足りないよ。`, `By ron your fan are ${en} = ${pts}: under 8.`, TR('c.yn.tw0', x.f, pts)), S(`ツモなら門前清2点が不求人4点になって${tsu}点。8点に届くよ。`, `By tsumo Concealed Hand (2) becomes Fully Concealed Hand (4): ${tsu}, enough.`, TR('c.yn.tw1', tsu)), flW, null]
        : [S(`あなたの番は${ja}で${pts}点。8点に足りないよ。`, `Your fan: ${en} = ${pts}, under 8.`, TR('c.yn.no0', x.f, pts)), null, flW, S(`ツモでも番は${tsu}点で、8点に届かないよ。`, `Even a tsumo makes only ${tsu}: under 8.`, TR('c.yn.no3', tsu))];
      const key = ok ? 0 : tw ? 3 : 1, PERMS = [[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0], [1, 3, 0, 2], [2, 0, 3, 1], [3, 0, 1, 2], [1, 2, 3, 0]], tgt = (i * 3 + OPOFF(L)) % 4, perm = PERMS.find(p => p.indexOf(key) === tgt), opts = perm.map(k => O[k]), why = {};   // 答えの位置を問題ごとに散らす
      perm.forEach((k, j) => { if (W[k]) why[j] = W[k]; });
      const gJ = ok ? `${OPL(L, i + 4)}番だけで${pts}点（${ja}）。ロンでもツモでも上がれる。` : tw ? `${OPL(L, i + 4)}ロンだと${pts}点で足りない。ツモなら${tsu}点（${tj}）で上がれる。花牌は8点縛りに数えないよ。` : `${OPL(L, i + 4)}番は${pts}点（${ja}）、ツモでも${tsu}点。花牌を足すと${tot}点でも、8点縛りは番だけで数える。`;
      const gE = ok ? `${OPLE(L, i + 4)}Your fan alone total ${pts} (${en}): a win by ron or tsumo.` : tw ? `${OPLE(L, i + 4)}By ron it's only ${pts}, but a tsumo makes ${tsu} (${te}). Flowers don't count toward 8.` : `${OPLE(L, i + 4)}Your fan: ${en} = ${pts}, and ${tsu} by tsumo. With flowers it's ${tot}, but the 8 counts fan only.`;
      const gT = TRJ(OPT(L, i + 4), ok ? TR('c.yn.gOk', pts, x.f) : tw ? TR('c.yn.gTw', pts, tsu, gt) : TR('c.yn.gNo', x.f, pts, tsu, tot));
      step = { k: 'quiz', say: S(`${ws.ja}手は［${STR(x.hand)}］で、［${NM(x.win)}］で上がれる形。ロンかツモで［${NM(x.win)}］が来たら上がれる？ 花牌は${fl}枚ある。`, `${ws.en}Your hand [${STR(x.hand)}] completes with [${NM(x.win)}]. If [${NM(x.win)}] comes by ron or tsumo, can you win? You have ${PL1(fl, 'flower')}.`, TRJ(WS, TR('c.yn.say', STR(x.hand), x.win, fl))), opts, ans: perm.indexOf(key),
        good: S(len(gJ) <= 150 ? gJ : gJ.replace(/（[^）]*）で上がれる/, 'で上がれる'), gE, gT),
        bad: S('花牌を除いて、番だけで8点あるか数えよう。', 'Leave out the flowers and count the fan.', TR('c.yn.bad')), why };
    } else {
      const opts = [{ v: tot }].concat(two).sort((a, b) => a.v - b.v), why = {};
      opts.forEach((c, k) => { if (c.v === tot) return; why[k] = S(c.ja, c.en, c.tr); });
      step = { k: 'quiz', say: S(`${ws.ja}${mJ}${handS}を${how.ja}${fl ? `。花牌は${fl}枚` : ''}。何点？`, `${ws.en}${mE}${handE} ${how.en}${fl ? `, ${PL1(fl, 'flower')}` : ''}. How many points?`, TRJ(WS, TR('c.q.say', x.melds.map(m => ({ k: m.k, s: STR(MT(m)) })), STR(x.hand), x.win, !!L.tsumo, fl))),
        opts: opts.map(o => S(o.v + '点', o.v + ' pts', TR('pts', o.v))), ans: opts.findIndex(o => o.v === tot),
        good: (() => { let gj = `${OPL(L, i)}${sumJ}。${chickJ}`, ge = `${OPLE(L, i)}${sumE[0].toUpperCase() + sumE.slice(1)}.${chickE}`, gt = TRJ(OPT(L, i), TR('c.q.sum', x.f, pts, fl, tot), chickE ? TR('c.q.chick') : '');
          if (L.need && x.f.form === 'std' && !x.melds.length) { const d = GBFan.decomp(counts(x.hand.concat([x.win])), 4)[0]; if (d) { const sp = d.sets.map(q => STR(q.k === 'c' ? [q.t, q.t + 1, q.t + 2] : [q.t, q.t, q.t])).concat([STR([d.pair, d.pair])]); const add = `分け方は［${sp.join(' ')}］。`; if (len(gj + add) <= 150) { gj += add; ge += ` Split: ${sp.join(' / ')}.`; gt = TRJ(gt, TR('c.q.split', sp)); } } }
          if (L.ronPung) { const g = GBFan.calc(Object.assign({}, x.o, { tsumo: true })); if (g.ok && g.fans.some(y => y.id === 12)) { const add = `ツモなら四暗刻で${g.total}点！`; if (len(gj + add) <= 150) { gj += add; ge += ` By tsumo it would be Four Concealed Pungs: ${g.total}!`; gt = TRJ(gt, TR('c.q.c4', g.total)); } } }
          return S(gj, ge, gt); })(), bad: S('番を1つずつ確かめて、数え直してみよう。', 'Check the fan one by one and count again.', TR('c.q.bad')), why };
    }
    step.chk = { k: L.yesno ? 'yesno' : 'total', hand: STR(x.hand), win: NM(x.win), melds: x.melds.map(m => ({ k: m.k, t: NM(m.t) })), tsumo: !!L.tsumo, fl, seat: x.seat, round: x.round, opts: L.yesno ? null : step.opts.map(o => parseInt(o.ja)) };
    return { pos: Object.assign({ me: STR(x.hand), first: 1, fl }, posWind(x.seat, x.round), x.melds.length ? { melds: x.melds.map(m => ({ k: m.k, t: NM(m.t) })) } : {}), end: 'stop', steps: [step] };
  });
}
const len = s => s.replace(/［[^］]*］/g, 'XX').length;
// ---------------------------------------------------------------- レッスン：待ちと8点
const WAIT_LS = [
  { id: 'w3', title: S('上がれる牌を数える', 'Count the winning tiles', TR('w3.t')), point: S('ロンで8点に届く待ちだけを数える', 'Count only the waits worth 8 by ron', TR('w3.p')), quiz: true,
    intro: [S('待ちの牌ごとに点がちがう。ロンで8点に届かない牌は、出ても上がれない（ツモなら不求人4点で届くこともある）。ロンで8点以上になる牌があと何枚あるか、自分の手にある分を引いて数えよう。', 'Each waiting tile scores differently. A tile under 8 by ron can\'t be won off a discard (a tsumo may reach 8 with Fully Concealed Hand). Count the tiles left that win with 8+ by ron, minus the ones in your hand.', TR('w3.i'))] },
  { id: 'w1', title: S('8点で上がれる待ち', 'Waits worth 8', TR('w1.t')), point: S('ロンで8点に届く牌が多い聴牌を', 'Keep the wait with more 8-point rons', TR('w1.p')),
    intro: [S('聴牌のとり方がいくつかあるときは、「ロンで8点以上になる牌が何枚あるか」で選ぼう。ロンで8点に届かない待ちは、出ても上がれない（ツモなら不求人で届くこともある）。', 'When you can get ready in more than one way, count the tiles that win with 8 or more by ron. A wait under 8 can\'t take a discard (a tsumo with Fully Concealed Hand might reach 8).', TR('w1.i'))] },
  { id: 'w2', title: S('点の高い待ちを選ぶ', 'Choose the stronger wait', TR('w2.t')), point: S('同じ枚数なら点の高い方', 'Same count? Take the higher score', TR('w2.p')), alt: true,
    intro: [S('ロンで8点以上になる牌の数が同じなら、上がったときの点が高い方を選ぼう。', 'If two ways leave the same number of tiles that win with 8 by ron, take the one that scores more.', TR('w2.i'))] },
];
function tenpaiValue(c13) {   // 待ちごとのロン・ツモの点（席・場は東。風の対子・刻子のある手は使わない）
  const ts = []; c13.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); });
  if (GB.shanten(c13, 0) !== 0) return null;
  const ws = GBFan.waits(ts, 0); let good = 0, best = 0; const det = [];
  for (const w of ws) { if (c13[w] >= 4) continue; const o = { melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }, f = GBFan.calc(o), g = GBFan.calc(Object.assign({}, o, { tsumo: true }));
    const left = 4 - c13[w]; det.push({ w, pts: f.ok ? f.pts : 0, tsu: g.ok ? g.pts : 0, left, f, own: c13[w] }); if (f.ok && f.pts >= 8) { good += left; best = Math.max(best, f.pts); } }
  const ts8 = det.reduce((a, d) => a + (d.tsu >= 8 ? d.left : 0), 0);   // ツモで8点以上になる枚数
  return { good, best, det, ts8 };
}
const bigFan = f => f.fans.filter(y => y.id !== 81).sort((a, b) => b.p * b.n - a.p * a.n)[0];
function patternHand(rand) {   // 8点以上になりやすい形（花龍・三色三同順・清龍・混一色・碰碰和）に、面子1つと雀頭を足す
  const k = Math.floor(rand() * 5); let core = [];
  if (k === 0) { const pm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(rand() * 6)]; pm.forEach((s, j) => core.push(s * 9 + j * 3, s * 9 + j * 3 + 1, s * 9 + j * 3 + 2)); }
  else if (k === 1) { const b = Math.floor(rand() * 7); for (const s of [0, 9, 18]) core.push(s + b, s + b + 1, s + b + 2); }
  else if (k === 2) { const s = Math.floor(rand() * 3) * 9; for (let n = 0; n < 9; n++) core.push(s + n); }
  else if (k === 3) return winHand(rand, { suit: Math.floor(rand() * 3), hon: true });
  else return winHand(rand, { pung: true });
  const set = rand() < .5 ? (() => { const b = Math.floor(rand() * 3) * 9 + Math.floor(rand() * 7); return [b, b + 1, b + 2]; })() : (() => { const t = Math.floor(rand() * 34); return [t, t, t]; })();
  const pr = Math.floor(rand() * 34); const ts = core.concat(set, [pr, pr]);
  if (counts(ts).some(x => x > 4)) return null; return ts.sort((a, b) => a - b);
}
const noWindPair = h => { const c = counts(h); return [27, 28, 29, 30].every(t => c[t] < 2); };
const waitsOk = v => v.det.every(d => d.f.ok && d.f.fans.every(y => OKF(y.id) && TAUGHT.has(y.id)) && d.pts <= 40);   // 待ちの点に要る番はルールコースで教えた番だけ
const pairsForm = d => d.f.ok && d.f.form === 'pairs';
const dW = d => d.pts >= 8 ? `［${NM(d.w)}］${d.pts}点${pairsForm(d) ? '（七対）' : ''}` : `［${NM(d.w)}］${d.pts}点${d.tsu >= 8 ? `（ツモなら${d.tsu}点）` : ''}`;
const dWE = d => `[${NM(d.w)}] ${d.pts}${pairsForm(d) ? ' (Seven Pairs)' : ''}${d.pts < 8 && d.tsu >= 8 ? ` (${d.tsu} by tsumo)` : ''}`;
function waitLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  for (let tries = 0; tries < 300000 && out.length < 14; tries++) {
    const base = patternHand(rand); if (!base) continue;
    const h = base.slice(); h.splice(Math.floor(rand() * 14), 1); const extra = ALL[Math.floor(rand() * 34)]; h.push(extra); if (counts(h)[extra] > 4) continue; h.sort((a, b) => a - b);
    if (!noWindPair(h)) continue;
    const key = 'w' + STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const c = counts(h), types = [...new Set(h)], rows = [];
    for (const t of types) { c[t]--; const v = tenpaiValue(c); c[t]++; if (v) rows.push({ t, v }); }
    if (rows.length < 2 || !rows.every(r => waitsOk(r.v))) continue;
    const score = r => L.alt ? r.v.good * 100 + r.v.best : r.v.good;
    const bestS = Math.max(...rows.map(score)); const ans = rows.filter(r => score(r) === bestS).map(r => r.t);
    if (ans.length > 1 || rows.find(r => r.t === ans[0]).v.good === 0) continue;
    const others = rows.filter(r => !ans.includes(r.t));
    const a0 = rows.find(q => q.t === ans[0]).v, g2 = Math.max(...others.map(r => r.v.good));
    if (L.alt) { const same = others.filter(r => r.v.good === a0.good); if (g2 !== a0.good || !same.length || !same.every(r => a0.best - r.v.best >= 4) || !others.every(r => a0.ts8 >= r.v.ts8)) continue; }   // 同じ枚数の候補すべてと4点以上の差、ツモで8点以上の枚数もほかより少なくない
    else if (!others.length || a0.good - g2 < 3) continue;
    if (types.length - ans.length < 3) continue;
    out.push({ h, ans, rows, key });
  }
  const diffOf = x => { const A = x.rows.find(r => r.t === x.ans[0]).v, top = A.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0], comp = x.rows.filter(r => r.t !== x.ans[0] && r.v.good === A.good).sort((a, b) => b.v.best - a.v.best)[0]; if (!comp) return 0;
    const ct = comp.v.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0], cn = id => (ct.f.fans.find(y => y.id === id) || { n: 0 }).n, d = top.f.fans.filter(y => y.id !== 81 && y.n > cn(y.id)).sort((a, b) => b.p * (b.n - cn(b.id)) - a.p * (a.n - cn(a.id)))[0]; return d ? d.id : 0; };
  const chosen = []; for (const x of out) { if (chosen.length >= 5) break; if (chosen.some(y => y.ans[0] === x.ans[0])) continue; if (L.alt && chosen.filter(y => diffOf(y) === diffOf(x)).length >= 2) continue; chosen.push(x); }   // w2：差を生む番が同じ問題は2問まで
  if (chosen.length < 5) throw new Error(L.id + ': only ' + chosen.length);
  const sayJ = L.alt ? ['ロンで8点以上になる牌の数が同じ聴牌がある。上がったときの点が高い方を選んで1枚捨てよう。', 'どちらを切っても、ロンで上がれる枚数は同じ。点の高い待ちを残す1枚は？', '枚数が同じなら点で選ぶ。待ちごとのロンの点を比べて切ろう。', 'ロンで8点に届く牌の数は同じ。大きな番が残るのはどれを切ったとき？', 'ロンの点が高い方の待ちを残して聴牌しよう。']
    : ['聴牌のとり方がいくつかある。ロンで8点以上になる牌がいちばん多くなる1枚を捨てよう。', 'どれを切れば、ロンで8点に届く牌がいちばん多い？', '待ちごとにロンの点を数えて、8点に届く牌が多い聴牌を選ぼう。', 'ロンで8点未満の待ちは、出ても上がれない。上がれる牌が多くなる1枚は？', 'ロンで8点以上の牌がいちばん多くなる1枚を切ろう。大きな番が残るかな？'];
  const sayE = L.alt ? ['Two ways to get ready leave the same number of 8-point rons. Choose the one that scores more.', 'Either way the number of winning tiles is the same. Which discard keeps the bigger wait?', 'Same count, so choose by points. Compare the ron score of each wait.', 'Which discard keeps the bigger fan?', 'Get ready with the wait that scores more by ron.']
    : ['There are several ways to get ready. Discard so the most tiles win with 8 or more by ron.', 'Which discard leaves the most tiles that win with 8 by ron?', 'Count the ron points of each wait and keep the one with more 8-point tiles.', 'A wait under 8 can\'t take a ron. Which discard leaves more winners?', 'Discard so the most tiles win with 8+ by ron. Does a big fan survive?'];
  return chosen.map((x, i) => { seen.add(x.key);
    const A = x.rows.find(r => r.t === x.ans[0]).v, dj = v => v.det.map(dW).join('・'), de = v => v.det.map(dWE).join(', '), waitsE = v => v.det.map(d => `[${NM(d.w)}] scores ${d.pts}`).join(' and '); const givesE = v => new Set(v.det.map(d => d.pts)).size === 1 ? v.det.map(d => `[${NM(d.w)}]`).join(' or ') + ` for ${v.det[0].pts}` : v.det.map(d => `[${NM(d.w)}] (${d.pts})`).join(' or ');
    const top = A.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0];
    const why = {};
    for (const t of [...new Set(x.h)]) if (!x.ans.includes(t)) { const r = x.rows.find(q => q.t === t);
      const W = r ? (L.alt && r.v.good === A.good ? S(`［${NM(t)}］を切ってもロンで8点以上の牌は${r.v.good}枚で同じ。でも待ちは${dj(r.v)}で、［${NM(x.ans[0])}］を切った${dj(A)}より安い。`, `Discarding [${NM(t)}] also leaves ${PL1(r.v.good, 'winning tile')}, but ${waitsE(r.v)} — discarding [${NM(x.ans[0])}] gives ${givesE(A)}.`, TR('w.whyAlt', t, r.v.good, r.v.det, x.ans[0], A.det))
          : S(`［${NM(t)}］を切っても聴牌だけど、待ちは${dj(r.v)}。ロンで8点以上の牌は${r.v.good}枚で、［${NM(x.ans[0])}］を捨てれば${A.good}枚。`, `Discarding [${NM(t)}] also gets you ready, ${r.v.det.length === 1 ? `but the only wait is [${NM(r.v.det[0].w)}] (${r.v.det[0].pts} points)` : 'waiting on ' + r.v.det.map(d => `[${NM(d.w)}] (${d.pts})`).join(' and ')}: ${r.v.good === 0 ? 'no tile wins' : PL1(r.v.good, 'tile') + (r.v.good === 1 ? ' wins' : ' win')} with 8+ by ron. Discarding [${NM(x.ans[0])}] gives ${A.good}.`, TR('w.why', t, r.v.det, r.v.good, x.ans[0], A.good)))
        : null;   // 聴牌にならない牌は共通の bad（1行）
      if (W) why[NM(t)] = len(W.ja) <= 150 ? W : S(`［${NM(t)}］を切ると、ロンで8点以上の牌は${r.v.good}枚（［${NM(x.ans[0])}］なら${A.good}枚）。`, W.en, TRO(W)); }
    const c4 = top.tsu >= 64 ? top : null, tsJ = c4 ? `しかも［${NM(c4.w)}］はツモなら四暗刻で${c4.tsu}点！` : '', tsE = c4 ? ` And a tsumo on [${NM(c4.w)}] is Four Concealed Pungs: ${c4.tsu}!` : '';
    const one = A.det.filter(d => d.pts >= 8).length === 1, brJ = `［${NM(top.w)}］は${fanList(top.f, true)}で${top.pts}点`, brE = `[${NM(top.w)}]: ${fanList(top.f, false)} = ${top.pts}`;
    let dfJ = '', dfE = '';
    if (L.alt) {   // 枚数が同じでいちばん高いほかの切り方と比べ、差を生む番を言う
      const comp = x.rows.filter(r => r.t !== x.ans[0] && r.v.good === A.good).sort((a, b) => b.v.best - a.v.best)[0], ct = comp.v.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0];
      const cn = id => (ct.f.fans.find(y => y.id === id) || { n: 0 }).n, diff = top.f.fans.filter(y => y.id !== 81 && y.n > cn(y.id)).sort((a, b) => b.p * (b.n - cn(b.id)) - a.p * (a.n - cn(a.id)));
      if (diff.length) { dfJ = `［${NM(comp.t)}］を切った［${NM(ct.w)}］${ct.pts}点との差は${diff.slice(0, 2).map(y => FJ(y.id)).join('・')}。`; dfE = ` Discarding [${NM(comp.t)}] instead waits on [${NM(ct.w)}] for ${ct.pts}; the difference is ${diff.slice(0, 2).map(y => FE(y.id)).join(' and ')}.`; }
    }
    const cands = [`${OPL(L, i)}待ちは${dj(A)}。ロンで8点以上の牌が${A.good}枚。${brJ}。${dfJ}${tsJ}`, `${OPL(L, i)}ロンで8点以上の牌が${A.good}枚。${brJ}。${dfJ}${tsJ}`, `${OPL(L, i)}待ちは${dj(A)}。ロンで8点以上の牌が${A.good}枚。${dfJ}${tsJ}`];
    const g = cands.find(c => len(c) <= 150) || cands[2];
    const gE = `${OPLE(L, i)}Waits: ${de(A)} — ${PL1(A.good, 'tile')} win with 8+ by ron. ${brE}.${dfE}${tsE}`;
    let dfA = null; if (L.alt) { const comp = x.rows.filter(r => r.t !== x.ans[0] && r.v.good === A.good).sort((a, b) => b.v.best - a.v.best)[0], ct = comp.v.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0];   // 訳に渡す（上の dfE と同じ値）
      const cn = id => (ct.f.fans.find(y => y.id === id) || { n: 0 }).n, diff = top.f.fans.filter(y => y.id !== 81 && y.n > cn(y.id)).sort((a, b) => b.p * (b.n - cn(b.id)) - a.p * (a.n - cn(a.id)));
      if (diff.length) dfA = { t: comp.t, w: ct.w, pts: ct.pts, ids: diff.slice(0, 2).map(y => y.id) }; }
    const gT = TRJ(OPT(L, i), TR('w.good', A.det, A.good, top, dfA, c4 ? { w: c4.w, tsu: c4.tsu } : null));
    return { pos: { me: STR(x.h.slice(0, 13)) + ' ' + NM(x.h[13]) }, end: 'stop',
      steps: [{ k: 'task', on: 'turn', say: S(sayJ[i % 5], sayE[i % 5], TR('w.say', L.alt ? 1 : 0, i % 5)), ok: { d: NM(x.ans[0]) },
        good: Object.assign(S(g, gE, gT), { _alts: cands.slice(1) }), bad: S('その牌を切ると聴牌にならない（聴牌まで1枚に戻る）。どれを切ると聴牌か、待ちとロンの点を数えてみよう。', 'That discard leaves you one tile from ready. Find the discards that get you ready, and count each wait\'s ron points.', TR('w.bad')), why }] };
  });
}
function waitCountLesson(L, seedBase) {
  const rand = rng(seedBase), pool = [];
  for (let tries = 0; tries < 400000 && pool.length < 60; tries++) {
    const base = patternHand(rand); if (!base) continue;
    const h = base.slice(); h.splice(Math.floor(rand() * 14), 1); h.sort((a, b) => a - b);
    if (!noWindPair(h)) continue;
    const key = 'q' + STR(h); if (seen.has(key) || pool.some(o => o.key === key)) continue;
    const c = counts(h), v = tenpaiValue(c); if (!v || v.det.length < 2 || !waitsOk(v)) continue;
    const bad = v.det.filter(d => d.pts < 8), goodW = v.det.filter(d => d.pts >= 8), all = v.det.reduce((a, d) => a + d.left, 0);
    if (!bad.length || !v.good) continue;
    const mis = [], add = (val, pr, ja, en, ty, tr) => { if (val > 0 && val !== v.good && !mis.some(m => m.v === val)) mis.push({ v: val, pr, ja, en, ty, tr }); };
    const ts = bad.filter(d => d.tsu >= 8);
    if (ts.length) add(v.good + ts.reduce((a, d) => a + d.left, 0), 0, `ツモでなら8点に届く${ts.map(d => '［' + NM(d.w) + '］').join('')}まで数えているよ。ロンだと${ts.map(d => d.pts).join('・')}点で上がれない。`, `That includes ${ts.map(d => '[' + NM(d.w) + ']').join(' ')}, which reach${ts.length === 1 ? 'es' : ''} 8 only by tsumo.`, 'tsu', TR('q.m.tsu', ts.map(d => d.w)));
    if (goodW.some(d => d.own)) add(goodW.length * 4, 0, `手の中にある${goodW.filter(d => d.own).map(d => '［' + NM(d.w) + '］' + d.own + '枚').join('・')}を引き忘れているよ。自分の手にある牌は、もう出てこない。`, `That forgets to subtract the copies in your hand: those can't come out.`, 'own', TR('q.m.own'));
    add(all, 1, `それは待ち全部の枚数。${bad.map(d => '［' + NM(d.w) + '］').join('')}はロンで${bad.map(d => d.pts).join('・')}点だから8点に届かないよ。`, `That's every waiting tile. ${bad.map(d => '[' + NM(d.w) + ']').join(' ')} score${bad.length === 1 ? 's' : ''} under 8 by ron.`, 'all', TR('q.m.all', bad.map(d => d.w)));
    if (goodW.length > 1) for (const d of goodW) add(v.good - d.left, 2, `［${NM(d.w)}］（ロン${d.pts}点）の待ちを見落としているよ。1枚ずつ足して、待ちを全部探そう。`, `That misses the [${NM(d.w)}] wait (${d.pts} by ron). Try adding each tile to find every wait.`, 'miss', TR('q.m.miss', d.w, d.pts));
    if (mis.length < 2) continue;
    pool.push({ h, v, all, bad, key, mis, nw: v.det.length, own: v.det.some(d => d.own) });
  }
  pool.sort((a, b) => a.nw - b.nw || b.own - a.own);
  const chosen = [], used = {}; for (let k = 0; k < 6; k++) { const r = RANKS[k]; const x = pool.find(p => !chosen.some(o => o.x === p) && chosen.filter(o => o.x.v.good === p.v.good).length < 2 && (k > 2 || !chosen.length || chosen.some(o => o.x.own) || p.own) && pickByRank(p.v.good, p.mis, r, false, used)); if (!x) throw new Error(L.id + ': rank ' + k); const two = pickByRank(x.v.good, x.mis, r, false, used); for (const c of two) used[c.ty] = (used[c.ty] || 0) + 1; chosen.push({ x, two }); }
  if (!chosen.some(o => o.x.nw >= 3)) throw new Error(L.id + ': no 3-wait hand');
  chosen.sort((a, b) => a.x.nw - b.x.nw);
  return chosen.map(({ x, two }, i) => { seen.add(x.key);
    const dj = x.v.det.map(d => d.pts >= 8 ? `［${NM(d.w)}］${d.pts}点（残り${d.left}枚）` : `［${NM(d.w)}］${d.pts}点${d.tsu >= 8 ? `（ツモなら${d.tsu}点）` : ''}`).join('・'), de = x.v.det.map(d => d.pts >= 8 ? `[${NM(d.w)}] ${d.pts} (${d.left} left)` : `[${NM(d.w)}] ${d.pts}${d.tsu >= 8 ? ` (${d.tsu} by tsumo)` : ''}`).join(', ');
    const opts = [{ v: x.v.good }].concat(two).sort((a, b) => a.v - b.v), why = {};
    opts.forEach((o, k) => { if (o.v !== x.v.good) why[k] = S(o.ja, o.en, o.tr); });
    const tw = x.v.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0], g0 = `${OPL(L, i + 3)}待ちは${dj}。ロンで上がれるのは${x.v.good}枚。`, gx = g0 + `［${NM(tw.w)}］は${fanList(tw.f, true)}。`;
    const g1 = len(gx) <= 150 ? gx : g0;
    return { pos: { me: STR(x.h), first: 1 }, end: 'stop', steps: [{ k: 'quiz', say: S(`この手［${STR(x.h)}］は聴牌。ロンで8点以上になる牌は、あと何枚ある？`, `This hand [${STR(x.h)}] is ready. How many tiles are left that win with 8 or more by ron?`, TR('q.say', STR(x.h))),
      opts: opts.map(o => S(o.v + '枚', PL1(o.v, 'tile'), TR('tiles', o.v))), ans: opts.findIndex(o => o.v === x.v.good),
      chk: { k: 'wait8', hand: STR(x.h), opts: opts.map(o => o.v) }, good: S(len(g1) <= 150 ? g1 : `${OPL(L, i + 3)}ロンで上がれるのは${x.v.good}枚。`, `${OPLE(L, i + 3)}Waits: ${de}. ${PL1(x.v.good, 'tile')} can win by ron.${len(gx) <= 150 ? ` [${NM(tw.w)}]: ${fanList(tw.f, false)}.` : ''}`, TRJ(OPT(L, i + 3), TR('q.good', x.v.det, x.v.good, len(gx) <= 150 ? tw : null))), bad: S('待ちを全部探して、ロンの点を1つずつ数えよう。', 'Find every wait and count its ron points.', TR('q.bad')), why }] };
  });
}
// ---------------------------------------------------------------- レッスン：点のやりとり（クイズ。払いは game.js の endWin・falseHu と同じ計算）
const PAY_LS = [
  { id: 'y1', title: S('ロンの支払い', 'Paying on a ron', TR('y1.t')), point: S('捨てた人は番＋8、ほかは8', 'Discarder: points + 8; others: 8', TR('y1.p')) },
  { id: 'y2', title: S('ツモの支払い', 'Paying on a tsumo', TR('y2.t')), point: S('3人とも番＋8', 'All three: points + 8', TR('y2.p')) },
  { id: 'y3', title: S('誤和了と頭ハネ', 'False wins and the first in turn', TR('y3.t')), point: S('8点未満の宣言は30点の損', 'A false win costs 30', TR('y3.p')) },
  { id: 'y4', title: S('親・流局・順位', 'Dealer, draws and ranks', TR('y4.t')), point: S('流局は払いなし、親は毎局交代、点は0から・順位点は4・2・1・0', 'No payments on a draw, the deal moves every hand, scores start at 0, table points 4-2-1-0', TR('y4.p')) },
];
// 払いの計算（game.js の endWin と同じ）：how 'ron'|'tsumo'、winner 0-3、from（ロンの放銃者）、tot（花牌込みの点）
function payOf(how, winner, from, tot) { const pay = [0, 0, 0, 0]; for (let k = 1; k < 4; k++) { const q = (winner + k) % 4, v = how === 'tsumo' || q === from ? tot + 8 : 8; pay[q] -= v; pay[winner] += v; } return pay; }
const PAYG = {   // 払いの正解の文（問題ごとに、払う人の立場で言う）
  y1: [(p, f, v) => [`右の人は捨てた人だから、番${p}＋基本の8＝${v}点。ほかの2人は8点ずつ。`, `The right player dealt in, so they pay ${p} + the base 8 = ${v}. The other two pay 8 each.`],
    (p, f, v) => [`捨てた人から${p + 8}点、ほかの2人から8点ずつで、合計${v}点。`, `${p + 8} from the discarder and 8 from each of the other two: ${v} in all.`],
    (p, f, v) => [`あなたは捨てていないから、基本の8点だけ。番の点は捨てた右の人が払うよ。`, `You didn't deal in, so you pay just the base 8. The right player pays the fan.`],
    (p, f, v) => [`花牌も払いに入るよ。番${p}＋花牌${f}＋基本の8＝${v}点。`, `Flowers are paid too: fan ${p} + ${PL1(f, 'flower')} + the base 8 = ${v}.`],
    (p, f, v) => [`親でも払いは同じ。${p}＋8＝${v}点で、倍にはならないよ。`, `Dealer or not, it's the same: ${p} + 8 = ${v}, nothing doubled.`]],
  y2: [(p, f, v) => [`ツモは3人とも同じ額。${p}＋8＝${v}点ずつ払うよ。`, `On a tsumo all three pay the same: ${p} + 8 = ${v} each.`],
    (p, f, v) => [`3人から${p + 8}点ずつで、${p + 8}×3＝${v}点。`, `${p + 8} from each of three: ${p + 8} × 3 = ${v}.`],
    (p, f, v) => [`ツモのときは、捨てていないあなたも番の点を払う。${p}＋8＝${v}点。`, `On a tsumo you pay the fan too, even without dealing in: ${p} + 8 = ${v}.`],
    (p, f, v) => [`花牌も足して、番${p}＋花牌${f}＋8＝${v}点ずつ。`, `Add the flowers: fan ${p} + ${PL1(f, 'flower')} + 8 = ${v} each.`],
    (p, f, v) => [`左の人の花牌も払いに入る。番${p}＋花牌${f}＋8＝${v}点。`, `The left player's flowers count too: fan ${p} + ${PL1(f, 'flower')} + 8 = ${v}.`]],
};
function payLesson(L, seedBase) {
  const rand = rng(seedBase), PS = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 26, 32];
  const W = ['あなた', '右の人', '向かいの人', '左の人'], WE = ['you', 'the right player', 'the player opposite', 'the left player'];
  const Q = [], num = (n) => S(n + '点', n + (n === 1 ? ' pt' : ' pts'), TR('ypts', n));
  // 数の3択の型：q（文・答え・誤答の候補）を作る
  const T = {
    y1: [
      p => ({ say: S(`あなたが${p}点の手を右の人からロン。右の人が払うのは？`, `You ron ${AN(p)}-point hand off the right player. How much does the right player pay?`), v: p + 8, chk: ['ron', 0, 1, p, 1],
        mis: [[p, '基本の8点を足し忘れているよ。捨てた人は番の点＋8点。', 'That forgets the base 8: the discarder pays points + 8.'], [p + 24, 'それはあなたが全員から受け取る合計。', 'That is what you collect from all three.'], [2 * (p + 8), 'リーチ麻雀のような倍の払いはない。', 'Nothing is doubled here.']] }),
      p => ({ say: S(`${p}点の手を向かいの人からロン。あなたが全員から受け取る合計は？`, `You ron ${AN(p)}-point hand off the player opposite. How much do you collect in all?`), v: p + 24, chk: ['ron', 0, 2, p, 0],
        mis: [[p + 8, 'それは捨てた人の払いだけ。ほかの2人も8点ずつ払う。', 'That is only the discarder\'s share; the other two pay 8 each.'], [3 * (p + 8), 'それはツモの合計。ロンでは捨てた人だけが番の点を払う。', 'That is a tsumo total; on a ron only the discarder pays the points.'], [p + 16, 'ほかの2人のうち1人分の8点を忘れているよ。', 'That misses one of the other two players\' 8.']] }),
      p => ({ say: S(`向かいの人が${p}点の手を右の人からロン。あなたが払うのは？`, `The player opposite rons ${AN(p)}-point hand off the right player. How much do you pay?`), v: 8, chk: ['ron', 2, 1, p, 0],
        mis: [[p + 8, 'それは捨てた右の人の払い。', 'That is what the discarder (right player) pays.'], [p, 'ほかの人が払うのは番の点ではなく基本の8点。', 'Others pay the base 8, not the points.'], [16, '基本の8点は1人8点だけ。', 'The base is 8 per player, no more.']] }),
      p => { const f = 1 + Math.floor(rand() * 3); return { fl: f, say: S(`番が${p}点、花牌が${f}枚の手を左の人からロン。左の人が払うのは？`, `You ron off the left player: fan ${p}, ${PL1(f, 'flower')}. How much does the left player pay?`), v: p + f + 8, chk: ['ron', 0, 3, p + f, 3],
        mis: [[p + 8, `花牌${f}枚を足し忘れているよ。花牌は8点縛りには数えないけど、払いには入る。`, `That leaves out the ${PL1(f, 'flower')}; they don't count toward 8 but are paid.`], [p + f, '基本の8点を足し忘れているよ。', 'That forgets the base 8.'], [p + 2 * f + 8, '花牌を1枚2点で数えているよ。', 'That counts each flower as 2.']] }; },
      p => (p = p % 2 ? p + 1 : p, { say: S(`あなたは親（東家）。${p}点の手を右の人からロン。右の人が払うのは？`, `You are the dealer (East). You ron ${AN(p)}-point hand off the right player. How much does the right player pay?`), v: p + 8, chk: ['ron', 0, 1, p, 1],
        mis: [[Math.round((p + 8) * 1.5), '親でも1.5倍にはならない。国標麻将に親の特別な払いはない。', 'No ×1.5 for the dealer: there is no dealer bonus here.'], [p, '基本の8点を足し忘れているよ。', 'That forgets the base 8.'], [2 * (p + 8), '親でも倍にはならない。', 'The dealer doesn\'t get double.']] }),
    ],
    y2: [
      p => ({ say: S(`${p}点の手をツモ。ほかの1人が払うのは？`, `You tsumo ${AN(p)}-point hand. How much does each other player pay?`), v: p + 8, chk: ['tsumo', 0, -1, p, 1],
        mis: [[p, '基本の8点を足し忘れているよ。ツモは3人とも番の点＋8点。', 'That forgets the base 8: on a tsumo all three pay points + 8.'], [8, 'それはロンのときの、捨てていない人の払い。ツモは3人とも番の点＋8点。', 'That is a bystander\'s share on a ron; on a tsumo everyone pays points + 8.'], [3 * (p + 8), 'それは3人分の合計。', 'That is the total from all three.']] }),
      p => ({ say: S(`${p}点の手をツモ。受け取る合計は？`, `You tsumo ${AN(p)}-point hand. How much do you collect in all?`), v: 3 * (p + 8), chk: ['tsumo', 0, -1, p, 0],
        mis: [[p + 24, 'それはロンの合計。ツモは3人とも番の点＋8点を払う。', 'That is a ron total; on a tsumo all three pay points + 8.'], [p + 8, 'それは1人分。3人から受け取る。', 'That is one player\'s share; three pay.'], [4 * (p + 8), '払うのはほかの3人だけ。', 'Only the other three pay.']] }),
      p => ({ say: S(`左の人が${p}点の手をツモ。あなたが払うのは？`, `The left player tsumos ${AN(p)}-point hand. How much do you pay?`), v: p + 8, chk: ['tsumo', 3, -1, p, 0],
        mis: [[8, 'ロンとちがって、ツモは3人とも番の点も払う。', 'Unlike a ron, on a tsumo everyone pays the points too.'], [3 * (p + 8), 'それは左の人が受け取る合計。', 'That is what the left player collects in all.'], [p, '基本の8点を足し忘れているよ。', 'That forgets the base 8.']] }),
      p => { const f = 1 + Math.floor(rand() * 3); return { fl: f, say: S(`番が${p}点、花牌が${f}枚の手をツモ。ほかの1人が払うのは？`, `You tsumo: fan ${p}, ${PL1(f, 'flower')}. How much does each other player pay?`), v: p + f + 8, chk: ['tsumo', 0, -1, p + f, 1],
        mis: [[p + 8, `花牌${f}枚を足し忘れているよ。`, `That leaves out the ${PL1(f, 'flower')}.`], [3 * (p + f + 8), 'それは3人分の合計。', 'That is the total from all three.'], [p + f, '基本の8点を足し忘れているよ。', 'That forgets the base 8.'], [p + 2 * f + 8, '花牌を1枚2点で数えているよ。', 'That counts each flower as 2.']] }; },
      p => { const f = 1 + Math.floor(rand() * 3); return { fl: f, say: S(`左の人が番${p}点、花牌${f}枚の手をツモ。あなたが払うのは？`, `The left player tsumos: fan ${p}, ${PL1(f, 'flower')}. How much do you pay?`), v: p + f + 8, chk: ['tsumo', 3, -1, p + f, 0],
        mis: [[p + 8, `花牌${f}枚を足し忘れているよ。花牌も払いに入る。`, `That leaves out the ${PL1(f, 'flower')}; flowers are paid too.`], [f + 8, 'ツモは番の点も払うよ。', 'On a tsumo you pay the fan too.'], [3 * (p + f + 8), 'それは左の人が受け取る合計だよ。', 'That is what the left player collects in all.'], [p + 2 * f + 8, '花牌を1枚2点で数えているよ。', 'That counts each flower as 2.']] }; },
    ],
  };
  if (T[L.id]) {
    const ps = pickN(rand, PS, 5), out = [], cs = T[L.id].map((mk, k) => { const c = mk(ps[k]); c.p = c.chk[3] - (c.fl || 0); const kk = `y.${L.id}.${k}.`; c.say = S(c.say.ja, c.say.en, TR(kk + 'say', c.p, c.fl || 0)); c.mis = c.mis.map((m, j) => ({ v: m[0], pr: j, ja: m[1], en: m[2], tr: TR(kk + 'm' + j, c.p, c.fl || 0) })).filter((m, j, a) => m.v > 0 && m.v !== c.v && a.findIndex(z => z.v === m.v) === j); return c; });
    let asg = null; for (let code = 0; code < 243 && !asg; code++) { const rs = [0, 1, 2, 3, 4].map(k => Math.floor(code / 3 ** k) % 3); if ([0, 1, 2].some(r => rs.filter(z => z === r).length > 2)) continue; if (rs.every((r, k) => pickByRank(cs[k].v, cs[k].mis, r))) asg = rs; }
    if (!asg) throw new Error(L.id + ': pay ranks');
    for (let k = 0; k < 5; k++) {
      const q = Object.assign(cs[k], { two: pickByRank(cs[k].v, cs[k].mis, asg[k]) });
      const opts = [{ v: q.v }].concat(q.two).sort((a, b) => a.v - b.v), why = {}; opts.forEach((o, j) => { if (o.v !== q.v) why[j] = S(o.ja, o.en, o.tr); });
      const [how, win, from, tot, who] = q.chk, fj = tot !== q.p ? `（番${q.p}＋花牌${tot - q.p}）` : '', fe = tot !== q.p ? ` (fan ${q.p} + ${PL1(tot - q.p, 'flower')})` : '';
      out.push({ k: 'quiz', say: q.say, opts: opts.map(o => num(o.v)), ans: opts.findIndex(o => o.v === q.v), good: (() => { const G = PAYG[L.id][k](q.p, q.fl || 0, q.v); return S(`${OPL(L, k + L.id.length)}${G[0]}`, `${OPLE(L, k + L.id.length)}${G[1]}`, TRJ(OPT(L, k + L.id.length), TR(`y.g.${L.id}.${k}`, q.p, q.fl || 0, q.v))); })(),
        bad: S('払う人ごとに、番の点＋8点か、8点かを考えよう。', 'For each payer: points + 8, or just 8?', TR('y.bad')), why, chk: { k: 'pay', how, win, from, tot, who, opts: opts.map(o => o.v) } });
    }
    return out.map(st => ({ pos: { me: '123m 456p 789s 234s 5s', first: 1, noHand: true }, end: 'stop', steps: [st] }));
  }
  let qs;
  if (L.id === 'y3') qs = [
    { k: 'quiz', say: S('8点に足りない手で和了を宣言した（誤和了）。あなたの損は？', 'You declared a win under 8 points (a false win). How much do you lose?'), opts: [num(8), num(10), num(30)], ans: 2, good: S(`${OPL(L, 1)}ほかの3人に10点ずつで30点の損。`, `${OPLE(L, 1)}10 to each of the other three: you lose 30.`), bad: S('誤和了はほかの3人に10点ずつ払う。', 'A false win pays 10 to each of the other three.'),
      why: { 0: S('基本の8点の払いとはちがう。誤和了の罰は1人10点で、ほかの3人に払う。', 'It isn\'t the base 8: the penalty is 10 to each of the other three.'), 1: S('10点は1人分。ほかの3人に払うので30点。', '10 is one player\'s share; you pay all three: 30.') }, chk: { k: 'false', who: 'me', v: [8, 10, 30] } },
    { k: 'quiz', say: S('左の人が誤和了した。あなたがもらうのは？', 'The left player made a false win. How much do you get?'), opts: [num(0), num(10), num(30)], ans: 1, good: S(`${OPL(L, 2)}誤和了した人は、ほかの3人に10点ずつ払う。`, `${OPLE(L, 2)}The false winner pays 10 to each of the other three.`), bad: S('誤和了の罰はほかの3人で分ける。', 'The penalty is shared by the other three.'),
      why: { 0: S('誤和了の罰は、ほかの3人がもらう。あなたも10点。', 'The other three are paid, you included: 10.'), 2: S('30点は払う人の損の合計。1人がもらうのは10点。', '30 is the total loss; each of the three gets 10.') }, chk: { k: 'false', who: 'other', v: [0, 10, 30] } },
    { k: 'quiz', say: S('誤和了したあと、その局で8点以上の手になって、上がれる牌が出た。どうなる？', 'After your false win, your hand reaches 8 and a winning tile comes the same hand. What happens?'), opts: [S('上がれる', 'You can win'), S('もう上がれない', 'You can\'t win this hand'), S('30点を返してもらえば上がれる', 'You can win if the 30 is returned')], ans: 1,
      good: S(`${OPL(L, 3)}誤和了した人は、その局はもう上がれない。局は続くので、ほかの人は上がれるよ。`, `${OPLE(L, 3)}After a false win you can't win that hand. The hand goes on, and others can still win.`), bad: S('誤和了すると、その局はもう上がれない決まり。', 'After a false win you can\'t win again that hand.'),
      why: { 0: S('誤和了した人は、その局が終わるまで上がれない。', 'A false winner can\'t win until the hand ends.'), 2: S('罰の30点は返らない。その局はもう上がれない。', 'The 30 isn\'t returned, and you can\'t win this hand.') } },
    { k: 'quiz', say: S('右の人の捨て牌で、あなたと向かいの人が同時にロン（どちらも8点以上）。上がれるのは？', 'You and the player opposite both ron the right player\'s discard (both 8+). Who wins?'), opts: [S('あなた', 'You'), S('向かいの人', 'The player opposite'), S('2人とも', 'Both')], ans: 1,
      good: S(`${OPL(L, 4)}捨てた人から見て、下家→対面→上家の順で先の1人だけ。右の人の下家は向かいの人だよ。`, `${OPLE(L, 4)}Only the first in turn after the discarder wins. After the right player comes the player opposite.`), bad: S('捨てた人の次の人から順に見て、先の1人だけが上がれる。', 'Only one wins: the first in turn after the discarder.'),
      why: { 0: S('右の人の次に打つのは向かいの人。あなたはその次なので上がれない。', 'After the right player comes the player opposite; you are after them.'), 2: S('国標麻将では、同時のロンでも上がれるのは1人だけ。', 'Only one player can win a discard here.') }, chk: { k: 'head', from: 1, ron: [0, 2], v: 2 } },
    { k: 'quiz', say: S('向かいの人の捨て牌で、あなた・右の人・左の人の3人が同時にロン（どれも8点以上）。上がれるのは？', 'You, the right player and the left player all ron the discard of the player opposite (all 8+). Who wins?'), opts: [S('あなた', 'You'), S('右の人', 'The right player'), S('左の人', 'The left player')], ans: 2,
      good: S(`${OPL(L, 5)}向かいの人の下家は左の人。3人でも、捨てた人の次から順に見て先の1人だけが上がるよ。`, `${OPLE(L, 5)}The left player plays right after the player opposite. Even with three rons, only the first in turn wins.`), bad: S('捨てた人の次の人から順に見て、先の1人だけが上がれる。', 'Only one wins: the first in turn after the discarder.'),
      why: { 0: S('向かいの人の次は左の人、その次があなた。先の左の人が上がる。', 'After the player opposite comes the left player, then you: the left player wins.'), 1: S('右の人は、向かいの人から見ていちばん後。先の左の人が上がる。', 'The right player is last in turn after the player opposite; the left player wins.') }, chk: { k: 'head', from: 2, ron: [0, 1, 3], v: 3 } },
  ];
  else qs = [
    { k: 'quiz', say: S('流局した。あなたは聴牌、ほかの3人はノーテン。もらえる点は？', 'The wall runs out. You are ready; the other three are not. How much do you get?'), opts: [S('点は動かない', 'No points move'), S('ノーテンの3人から1点ずつ', '1 from each not-ready player'), S('ノーテンの3人から8点ずつ', '8 from each not-ready player')], ans: 0,
      good: S(`${OPL(L, 1)}国標麻将の流局は、点のやりとりがない。ノーテン罰符はないよ。`, `${OPLE(L, 1)}A drawn hand exchanges no points. There is no penalty for not being ready.`), bad: S('流局では点が動かない。', 'No points move on a draw.'),
      why: { 1: S('ノーテン罰符はリーチ麻雀の決まり。国標麻将の流局は0点。', 'Not-ready penalties belong to riichi; here a draw pays nothing.'), 2: S('流局では基本の8点も払わない。上がった人がいないから。', 'No one won, so no base 8 is paid either.') }, chk: { k: 'draw' } },
    { k: 'quiz', say: S('東家（親）が上がった。次の局の親は？', 'The dealer (East) won. Who deals the next hand?'), opts: [S('同じ人がもう一度', 'The same player again'), S('下家（右）の人', 'The player to the right'), S('上家（左）の人', 'The player to the left')], ans: 1,
      good: S(`${OPL(L, 2)}国標麻将に連荘はない。親は上がっても流局しても、毎局となりへ回るよ。`, `${OPLE(L, 2)}No repeat deals: the dealer passes on every hand, win or draw.`), bad: S('親は毎局、下家へ回る。', 'The deal passes to the right every hand.'),
      why: { 0: S('リーチ麻雀の連荘はない。親は毎局となりへ回る。', 'No repeat deals here; the deal always moves on.'), 2: S('打つ順と同じで、親は右どなり（下家）へ回る。東家の次は南家だよ。', 'The deal follows the turn order: it moves to the right (South comes after East).') }, chk: { k: 'dealer' } },
    { k: 'quiz', say: S('このゲームで、全部の局が終わって点はあなた30・右の人30・向かいの人−10・左の人−50。あなたの順位点は？', 'In this game the match ends: you 30, the right player 30, opposite −10, left −50. What are your table points?'), opts: [num(2), num(3), num(4)], ans: 2,
      good: S(`${OPL(L, 3)}このゲームでは、同じ点なら同じ順位の点。あなたと右の人はどちらも1位で4点、向かいの人は3位で1点だよ（大会によっては分け合うこともある）。`, `${OPLE(L, 3)}In this game equal scores get the same place: you and the right player are both 1st with 4, and opposite is 3rd with 1 (some tournaments split the points instead).`), bad: S('このゲームでは、同じ点なら同じ順位の点になる。', 'In this game, equal scores get the same place.'),
      why: { 0: S('右の人と同じ点だから、2位にはならない。このゲームでは2人とも1位の4点。', 'You tie with the right player, so you aren\'t 2nd: in this game both get 1st place\'s 4.'), 1: S('分け合う大会もあるけど、このゲームでは2人とも1位の4点。', 'Some tournaments split the points, but in this game both get 1st place\'s 4.') }, chk: { k: 'tie', scores: [30, 30, -10, -50], v: [4, 4] } },
    { k: 'quiz', say: S('試合が始まるときの持ち点は？', 'How many points does each player start a match with?'), opts: [S('0点から', 'From 0'), S('25000点から', 'From 25,000'), S('30000点から', 'From 30,000')], ans: 0,
      good: S(`${OPL(L, 4)}点は0から始まって、払えばマイナスになる。上がりで少しずつ増やしていくよ。`, `${OPLE(L, 4)}Scores start at 0 and can go below zero.`), bad: S('国標麻将の点は0から始まる。', 'Scores start at 0.'),
      why: { 1: S('25000点はリーチ麻雀の持ち点。国標麻将は0から。', '25,000 is the riichi starting stack; here everyone starts at 0.'), 2: S('30000点はリーチ麻雀の返し点。国標麻将は0から始まって、マイナスにもなる。', '30,000 is the riichi target score; here scores start at 0 and can go negative.') }, chk: { k: 'start' } },
    { k: 'quiz', say: S('試合の終わりの順位点。2位は何点？', 'Table points at the end of a match: how many for 2nd place?'), opts: [num(1), num(2), num(4)], ans: 1,
      good: S(`${OPL(L, 5)}順位点は1位4・2位2・3位1・4位0。2位は2点だよ。`, `${OPLE(L, 5)}Table points: 1st 4, 2nd 2, 3rd 1, 4th 0. 2nd gets 2.`), bad: S('順位点は1位4・2位2・3位1・4位0。', 'Table points: 4, 2, 1, 0.'),
      why: { 0: S('1点は3位の順位点。2位は2点。', '1 is for 3rd place; 2nd gets 2.'), 2: S('4点は1位の順位点。2位は2点。', '4 is for 1st place; 2nd gets 2.') }, chk: { k: 'rank', v: 2 } },
  ];
  qs.forEach((st, qi) => { const kk = `y.${L.id}.${qi}.`, tx = (o, k) => o && !L12.some(l => l in TRB(o)) ? S(o.ja, o.en, TR(kk + k)) : o;   // 訳（問題ごとの文。数の選択肢は num で訳ずみ）
    st.say = tx(st.say, 'say'); st.opts = st.opts.map((o, j) => tx(o, 'o' + j)); st.bad = tx(st.bad, 'bad'); for (const j of Object.keys(st.why)) st.why[j] = tx(st.why[j], 'w' + j);
    st.good = S(st.good.ja, st.good.en, TRJ(OPT(L, qi + 1), TR(kk + 'good'))); });
  if (L.id === 'y4') qs = [qs[0], qs[1], qs[3], qs[4], qs[2]];   // 同点の問題は順位点を聞いたあと
  return qs.map(st => ({ pos: { me: '123m 456p 789s 234s 5s', first: 1, noHand: true }, end: 'stop', steps: [st] }));
}
// ---------------------------------------------------------------- レッスン：鳴きの判断（鳴く？見送る？ どの鳴きで8点が残る？ 局面と答えはエンジンで決める）
// 13枚（副露ぶんは少ない）の手に、ほかの人が［X］を捨てた。鳴いたら一番いい1枚を切る。ロンで8点以上になる待ちが残る鳴きが正解、どれも残らなければ見送る。
const NM2 = ts => ts.map(NM).join(' ');
const visOf = (hand, melds) => counts(hand.concat(melds.flatMap(MT)));
function tenpaiOf(h, md, extra) {   // extra：ほかに見えている牌（切った牌・河の牌）
    // 鳴いたあとの13枚相当の手：待ちごとのロン・ツモの点（席・場は東。風の対子のある手は使わない）
  const cc = counts(h); if (GB.shanten(cc, md.length) !== 0) return null; const vis = visOf(h.concat(extra || []), md), det = []; let g8 = 0, gAll = 0, best = 0, tsu = 0;
  for (const w of GBFan.waits(h, md.length)) { if (vis[w] >= 4) continue; const left = 4 - vis[w];
    const o = { melds: md, hand: h, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }, f = GBFan.calc(o), g = GBFan.calc(Object.assign({}, o, { tsumo: true })); if (!f.ok) continue;
    det.push({ w, pts: f.pts, tsu: g.ok ? g.pts : 0, left, f }); gAll += left; tsu = Math.max(tsu, g.ok ? g.pts : 0); if (f.pts >= 8) { g8 += left; best = Math.max(best, f.pts); } }
  return det.length ? { det, g8, gAll, best, tsu, top: det.slice().sort((a, b) => b.pts - a.pts)[0] } : null;
}
// 鳴きの選択肢（チーの形・ポン）× 鳴いたあとに切る牌：聴牌するものだけ
function callEval(hand, melds, X, from) {
  const c = counts(hand), out = [];
  const tryCall = (k, t, use) => { const h = hand.slice(); for (const u of use) { const i = h.indexOf(u); if (i < 0) return; h.splice(i, 1); } const md = melds.concat([{ k, t }]);
    for (const d of [...new Set(h)]) { const h2 = h.slice(); h2.splice(h2.indexOf(d), 1); const r = tenpaiOf(h2, md, [d]); out.push({ k, t, use, md, d, r }); } };
  if (X < 27 && from === 3) for (const b of [X - 2, X - 1, X]) if (b >= 0 && (b / 9 | 0) === (X / 9 | 0) && b % 9 <= 6) tryCall('chi', b, [b, b + 1, b + 2].filter(u => u !== X));
  if (c[X] >= 2) tryCall('pon', X, [X, X]);
  return out;
}
function passEval(hand, melds, X) {   // 見送ったあと：聴牌まで何枚、引けばロン8点以上の聴牌になる牌の枚数（河の［X］と、聴牌のために切る牌も見えている牌に数える）
  const cc = counts(hand), sh = GB.shanten(cc, melds.length); let n = 0; const ts = []; let ex = null;
  if (sh !== 1) return { sh, n, ts };
  const vis = visOf(hand.concat([X]), melds);
  for (let t = 0; t < 34; t++) { if (vis[t] >= 4) continue; const h = hand.concat([t]); let bestR = null;
    for (const d of [...new Set(h)]) { const h2 = h.slice(); h2.splice(h2.indexOf(d), 1); const r = tenpaiOf(h2, melds, [X, d]); if (r && r.g8 > 0 && (!bestR || r.g8 > bestR.r.g8)) bestR = { d, r }; }
    if (bestR) { n += 4 - vis[t]; ts.push(t); if (!ex || 4 - vis[t] > ex.left || (4 - vis[t] === ex.left && bestR.r.g8 > ex.r.g8)) ex = { t, d: bestR.d, r: bestR.r, left: 4 - vis[t] }; } }
  return { sh, n, ts, ex };
}
function callGenHand(rand, L, type) {   // 和了形から「鳴く面子」S と、もとからの副露 M を選び、鳴く前の手を作る
  const pk = Math.floor(rand() * 6), kind = pk === 0 ? { suit: Math.floor(rand() * 3), hon: true } : pk === 1 ? { pung: true } : {};
  let ts; if (pk >= 4) { ts = patternHand(rand); if (!ts) return null; const d = GBFan.decomp(counts(ts), 4)[0]; if (!d) return null; ts.sets = d.sets; ts.pair = d.pair; } else ts = winHand(rand, kind);
  if (!ts || !ts.sets) return null;
  const nm = type === 'M' ? 3 : L.melds[0] + Math.floor(rand() * (L.melds[1] - L.melds[0] + 1)), order = pickN(rand, ts.sets.map((s, i) => i), 4);
  const Si = order[0], Mi = order.slice(1, 1 + nm), Sset = ts.sets[Si];
  const X = Sset.k === 'c' ? Sset.t + Math.floor(rand() * 3) : Sset.t, from = Sset.k === 'c' ? 3 : 1 + Math.floor(rand() * 3);
  const rest = counts(ts); for (const i of [Si].concat(Mi)) for (const u of MT(ts.sets[i])) rest[u]--;
  const conc = []; rest.forEach((n, t) => { for (let j = 0; j < n; j++) conc.push(t); });
  const w = conc[Math.floor(rand() * conc.length)]; conc.splice(conc.indexOf(w), 1);
  const d = Math.floor(rand() * 34), sx = MT(Sset).slice(); sx.splice(sx.indexOf(X), 1);
  const H = conc.concat(sx, [d]).sort((a, b) => a - b);
  const melds = Mi.map(i => ({ k: ts.sets[i].k === 'c' ? 'chi' : 'pon', t: ts.sets[i].t }));
  const all = counts(H.concat(melds.flatMap(MT), [X])); if (all.some(v => v > 4) || [27, 28, 29, 30].some(t => all[t] >= 2) || counts(H).some(v => v >= 4)) return null;   // (手に同じ牌4枚は槓の選択肢が出るので使わない)
  return { H, melds, X, from };
}
const CALL_LS = [
  { id: 'k1', title: S('鳴く？ 見送る？', 'Call or pass?', TR('k1.t')), point: S('鳴いて切ったあと、ロンで8点の待ちが残るか', 'After the call and discard, is there an 8-point ron?', TR('k1.p')), melds: [0, 0], types: ['A', 'B', 'A', 'B', 'B'],
    intro: [S('鳴くと門前清2点（ロン）と不求人4点（ツモ）がなくなる。鳴くか見送るかは「鳴いて1枚切ったあと、ロンで8点以上の待ちが残るか」で決めよう。チーは上家（左の人）の捨て牌だけ。', 'A call removes Concealed Hand (2, ron) and Fully Concealed Hand (4, tsumo). Call only if, after the call and a discard, a wait still scores 8 by ron. Chi only from the left player.', TR('k1.i'))] },
  { id: 'k2', title: S('鳴いても残る大きな番', 'Big fan that survive a call', TR('k2.t')), point: S('混一色・碰碰和などは鳴いても下がらない', 'Half Flush, All Pungs and co. keep their value', TR('k2.p')), melds: [0, 1], types: ['A', 'A', 'B', 'A', 'B'], keepBig: true,
    intro: [S('混一色・碰碰和・花龍・三色三同順・清龍などは、鳴いても点が下がらない。こういう番が残るなら、鳴いて早く聴牌するのが強いよ。', 'Half Flush, All Pungs, Mixed Straight, Mixed Triple Chow, Pure Straight and the like keep their value after calls. If one survives, calling to get ready fast is strong.', TR('k2.i'))] },
  { id: 'k3', title: S('どの鳴き方で8点が残るか', 'Which call keeps 8?', TR('k3.t')), point: S('チーの形と切る牌で点が変わる', 'The chi shape and the discard change the score', TR('k3.p')), melds: [0, 2], types: ['C', 'C', 'M', 'B', 'C'],
    intro: [S('鳴き方がいくつかあるときは、どの面子を作り、どれを切ると8点の番が残るかで選ぼう。4つ鳴いて残り1枚の単騎をロンすると全求人6点だよ。', 'With several ways to call, choose the set and the discard that keep an 8-point fan. Four calls and a ron on the last single tile score Melded Hand (6).', TR('k3.i'))] },
];
const CALLKEY = o => o.k + o.t;
function callLesson(L, seedBase) {
  const rand = rng(seedBase), pool = { A: [], B: [], C: [], M: [] };
  for (let tries = 0; tries < 400000 && L.types.some(t => pool[t].length < 5); tries++) {
    const type = L.types[tries % L.types.length], g = callGenHand(rand, L, type); if (!g) continue;
    const key = 'k' + STR(g.H) + '|' + g.melds.map(m => m.k + m.t).join() + '|' + g.X; if (seen.has(key) || Object.values(pool).flat().some(o => o.key === key)) continue;
    const all = callEval(g.H, g.melds, g.X, g.from), ten = all.filter(o => o.r); if (!ten.length) continue;
    if (!ten.every(o => o.r.det.every(d => d.f.fans.every(y => OKF(y.id) && TAUGHT.has(y.id)) && d.pts <= 40))) continue;
    if (GB.shanten(counts(g.H), g.melds.length) !== 1) continue;
    const calls = [...new Set(all.map(CALLKEY))], best = ten.slice().sort((a, b) => b.r.g8 - a.r.g8 || b.r.best - a.r.best)[0];
    let t = null, opts = null;
    const isM = best.r.g8 > 0 && best.r.det.some(d => d.pts >= 8 && d.f.fans.some(y => y.id === 53));
    let ps = null;
    if (best.r.g8 >= 4 || isM) {   // 鳴いて8点の聴牌がとれる：答えはその鳴き＋切る牌（ほかの組み合わせは3枚以上少ない。全求人の単騎はほかが0枚）
      const rest = ten.filter(o => o !== best); if (rest.some(o => o.r.g8 > (isM ? 0 : best.r.g8 - 3) || (o.r.g8 > 0 && o.r.best > best.r.best))) continue;
      const otherCall = rest.filter(o => CALLKEY(o) !== CALLKEY(best)), same = rest.filter(o => CALLKEY(o) === CALLKEY(best));
      if (isM) t = 'M'; else if (calls.length >= 2 && otherCall.length) t = 'C'; else if (calls.length === 1 && same.length && !g.melds.length) t = 'A';
      if (t === 'A' && L.keepBig && bigFan(best.r.det.find(d => d.pts >= 8).f).p < 6) t = null;
      if (t === 'A' && L.id === 'k2' && !g.melds.length && rand() < .3) t = null;
      if (t) opts = [best].concat((t === 'C' ? otherCall.concat(same) : same.concat(otherCall)).filter((o, i, a) => a.indexOf(o) === i && !a.slice(0, i).some(z => CALLKEY(z) === CALLKEY(o) && z.r.top.pts === o.r.top.pts)).slice(0, 2));
    } else if (!g.melds.length && ten.length >= 2 && L.types.includes('B') && pool.B.length < 5 && ten.every(o => o.r.tsu < 8 && o.r.g8 === 0) && (L.id !== 'k1' || ten.some(o => o.r.top.pts + 2 >= 8)) && (ps = passEval(g.H, g.melds, g.X)).n >= 8) {
      t = 'B'; opts = ten.slice().sort((a, b) => b.r.top.pts - a.r.top.pts).filter((o, i, a) => a.findIndex(z => CALLKEY(z) === CALLKEY(o) && z.d === o.d) === i).slice(0, 2);
    }
    if (!t || !L.types.includes(t) || pool[t].length >= 5 || opts.length < 2) continue;
    opts.sort((a, b) => (a.k === 'pon') - (b.k === 'pon') || a.t - b.t || a.d - b.d);
    pool[t].push({ g, opts, ps: ps || { n: 0 }, key, t, ans: t === 'B' ? opts.length : opts.indexOf(best) });
  }
  const chosen = []; for (const t of L.types) { const x = pool[t].find(p => !chosen.includes(p) && !chosen.some(c => c.ans === p.ans && c.t === p.t)) || pool[t].find(p => !chosen.includes(p)); if (!x) throw new Error(L.id + ': no ' + t + ' problem (' + pool[t].length + ')'); chosen.push(x); }
  const WHO = ['', '右の人', '向かいの人', '左の人（上家）'], WHOE = ['', 'the right player', 'the player opposite', 'the left player'];
  return chosen.map((x, i) => { seen.add(x.key);
    const { H, melds, X, from } = x.g, ans = x.ans;
    const cn = o => o.k === 'pon' ? S('ポン', 'pon') : S(`［${NM2(o.use)}］でチー`, `chi with [${NM2(o.use)}]`);
    const name = o => S(`${cn(o).ja}して［${NM(o.d)}］を切る`, `${cn(o).en[0].toUpperCase() + cn(o).en.slice(1)}, discard [${NM(o.d)}]`);
    const opts = x.opts.map(o => S(name(o).ja, name(o).en, TR('k.opt', o))).concat([S('見送る', 'Pass', TR('k.pass'))]);
    const wj = r => r.det.map(d => `［${NM(d.w)}］`).join(''), we = r => r.det.map(d => `[${NM(d.w)}]`).join(' ');
    const why = {};
    x.opts.forEach((o, k) => { if (k === ans) return; const top = o.r.top;
      const d = S(`${cn(o).ja}して［${NM(o.d)}］を切ると${wj(o.r)}待ち。ロンで${top.pts >= 8 ? `いちばん高くて${top.pts}点、8点に届く牌は${o.r.g8}枚だけ（答えは${x.opts[ans] ? x.opts[ans].r.g8 : 0}枚）` : `${top.pts}点までで8点に届かない`}。`,
        `${name(o).en}: wait on ${we(o.r)}, ${top.pts >= 8 ? `at most ${top.pts} by ron and only ${PL1(o.r.g8, 'tile')} reach 8` : `at most ${top.pts} by ron: under 8`}.`, TR('k.why', o, x.opts[ans] ? x.opts[ans].r.g8 : 0));
      why[k] = len(d.ja) <= 150 ? d : S(`${cn(o).ja}して［${NM(o.d)}］を切ると、ロンで${top.pts}点${top.pts >= 8 ? `。8点に届く牌は${o.r.g8}枚だけ` : 'で8点に届かない'}。`, d.en, TRO(d)); });
    if (ans !== x.opts.length) { const a = x.opts[ans]; why[x.opts.length] = S(`見送るとまだ聴牌まで1枚。${cn(a).ja}して［${NM(a.d)}］を切れば、今すぐロン8点以上の聴牌になる。`, `Passing leaves you one tile from ready; ${cn(a).en} and discarding [${NM(a.d)}] gets you ready for 8+ by ron now.`, TR('k.whyPass', a)); }
    let good;
    if (ans < x.opts.length) { const o = x.opts[ans], top = o.r.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0];
      const gJ = `${OPL(L, i + 1)}${wj(o.r)}待ちで、ロン8点以上の牌は${o.r.g8}枚。［${NM(top.w)}］なら${top.pts}点（${fanList(top.f, true)}）。`;
      good = S(len(gJ) <= 150 ? gJ : `${OPL(L, i + 1)}${wj(o.r)}待ち。［${NM(top.w)}］のロンで${top.pts}点。`, `${OPLE(L, i + 1)}Waiting on ${we(o.r)}: ${PL1(o.r.g8, 'tile')} win with 8+ by ron; [${NM(top.w)}] scores ${top.pts} (${fanList(top.f, false)}).`, TRJ(OPT(L, i + 1), TR('k.goodA', o.r.det, o.r.g8, top)));
    } else { const o = x.opts[0], top = o.r.top, ex = x.ps.ex, et = ex.r.det.filter(d => d.pts >= 8).sort((a, b) => b.pts - a.pts)[0];
      const gA = `${OPL(L, i + 1)}鳴くとロン${top.pts}点までで上がれない。見送って［${NM(ex.t)}］を引き［${NM(ex.d)}］を切れば、［${NM(et.w)}］のロンで${et.pts}点（${fanList(et.f, true)}）。そういう牌が${x.ps.n}枚ある。`;
      const gB = `${OPL(L, i + 1)}鳴くとロン${top.pts}点まで。見送って［${NM(ex.t)}］を引けば、ロン${et.pts}点（${fanList(et.f, true)}）の聴牌。そういう牌が${x.ps.n}枚。`;
      good = S(len(gA) <= 150 ? gA : gB, `${OPLE(L, i + 1)}Calling gets you at most ${top.pts} by ron. Pass: draw [${NM(ex.t)}] and discard [${NM(ex.d)}], and a ron on [${NM(et.w)}] scores ${et.pts} (${fanList(et.f, false)}). ${PL1(x.ps.n, 'tile')} can do that.`, TRJ(OPT(L, i + 1), TR('k.goodB', top.pts, ex, et, x.ps.n)));
      x.passN = x.ps.n; }
    const kj = o => (o.k === 'chi' ? [o.t, o.t + 1, o.t + 2] : [o.t]).includes(o.d), KJ = S('国標麻将には喰い替えの禁止はないよ。', ' Swap-calling is allowed in this rule.', TR('k.kj'));
    if (ans < x.opts.length && kj(x.opts[ans]) && len(good.ja + KJ.ja) <= 150) good = S(good.ja + KJ.ja, good.en + KJ.en, TRJ(TRO(good), TRO(KJ)));
    x.opts.forEach((o, k) => { if (k !== ans && kj(o) && why[k] && len(why[k].ja + KJ.ja) <= 150) why[k] = S(why[k].ja + KJ.ja, why[k].en + KJ.en, TRJ(TRO(why[k]), TRO(KJ))); });
    const mJ = melds.length ? melds.map(m => `［${STR(MT(m))}］`).join('') + 'を鳴いている。' : '', mE = melds.length ? 'You have called ' + melds.map(m => `[${STR(MT(m))}]`).join(' ') + '. ' : '';
    const say = S(`${mJ}${WHO[from]}が［${NM(X)}］を捨てた。手は［${STR(H)}］。どうする？`, `${mE}${WHOE[from][0].toUpperCase() + WHOE[from].slice(1)} discards [${NM(X)}]. Your hand: [${STR(H)}]. What do you do?`, TR('k.say', melds.map(m => STR(MT(m))), from, X, STR(H)));
    return { pos: Object.assign({ me: STR(H), first: 1 }, melds.length ? { melds: melds.map(m => ({ k: m.k, t: NM(m.t) })) } : {}), end: 'stop',
      steps: [{ k: 'quiz', say, opts, ans, good, bad: S('鳴いて切ったあとの待ちと、そのロンの点を数えてみよう。', 'Work out the wait after each call and discard, and its ron points.', TR('k.bad')), why,
        chk: { k: 'call', passN: x.passN, hand: STR(H), melds: melds.map(m => ({ k: m.k, t: NM(m.t) })), x: NM(X), from, opts: x.opts.map(o => ({ k: o.k, t: NM(o.t), d: NM(o.d) })) } }] };
  });
}
// ---------------------------------------------------------------- 番の注（そのレッスンの文に出る、ルールコースで説明していない番）
const FAN_NAMES = GBFan.FANS.slice(1).map(f => [f[0], f[4]]).filter(([id]) => id !== 81).sort((a, b) => b[1].length - a[1].length);
function fansIn(text) { const ids = new Set(); let t = text; for (const [id, nm] of FAN_NAMES) if (t.includes(nm)) { ids.add(id); t = t.split(nm).join('＃'); } return ids; }
const LL = t => Math.max(len(t), t.length);   // 吹き出しの字数（lesson-check.js は牌の［］もそのまま数える）
function glossSteps(stages) {   // 番の注は答えたあとの文（good・why）の最後に「（番名＝説明）」。出題の前には出さない。前の問題の good で説明した番はくり返さない
  const done = new Set();
  for (const st of stages) {
    const newly = new Set(), inStage = new Set();
    for (const x of st.steps) for (const o of [x.good].concat(Object.values(x.why || {}))) { if (!o || !o.ja) continue;
      const need = t => [...fansIn(t)].filter(id => !TAUGHT.has(id) && !done.has(id) && !inStage.has(id) && !(HINT[id] && t.includes(FJ(id)) && t.includes(HINT[id])));   // 見分け方のひとことがある番は説明ずみ
      const ids = need(o.ja); if (!ids.length) continue;
      for (const id of ids) if (!GL[id]) throw new Error('no gloss for ' + FJ(id));
      const add = (ids) => '（' + ids.map(id => FJ(id) + '＝' + GL[id][0]).join('、') + '）';
      let use = ids.slice(); while (use.length && LL(o.ja + add(use)) > 150) use.pop();
      let txt = o.ja + add(use);
      if (use.length < ids.length) { const sh = '（' + ids.map(id => FJ(id) + '＝' + (GLS[id] || GL[id][0])).join('、') + '）'; use = ids.slice();
        if (LL(o.ja + sh) <= 150) txt = o.ja + sh; else { const alt = (o._alts || []).map(a => { const n2 = need(a); return [a + (n2.length ? add(n2) : ''), a + (n2.length ? '（' + n2.map(id => FJ(id) + '＝' + (GLS[id] || GL[id][0])).join('、') + '）' : '')]; }).flat().find(a => LL(a) <= 150); if (!alt) throw new Error('gloss does not fit: ' + o.ja); txt = alt; use = need(alt.replace(/（[^（）]*＝[^）]*）$/, '')); } }
      o.ja = txt; const ie = use.filter(id => GL[id][1]); if (ie.length) o.en = o.en + ' (' + ie.map(id => FE(id) + ': ' + GL[id][1]).join('; ') + ')';
      if (ie.length) { const gx = TR('gloss', ie); const ob = TRB(o); for (const l of L12) if (ob && typeof ob[l] === 'string') { if (gx[l] == null) throw new Error('no ' + l + ' gloss: ' + ie); ob[l] += gx[l]; } }   // 訳も英語と同じ番に注
      for (const id of use) inStage.add(id); if (x.good === o) for (const id of use) newly.add(id); }   // 1問に1回
    for (const id of newly) done.add(id);
  }
  for (const st of stages) for (const x of st.steps) if (x.good) delete x.good._alts;
  return [];
}
// ---------------------------------------------------------------- まとめ
const lessons = [];
const intro = (L, stages) => { const i = (L.intro || []).map(s => ({ k: 'info', say: s })); if (stages[0]) stages[0].steps = i.concat(stages[0].steps); return stages; };
const introG = (L, stages) => { const g = glossSteps(stages); intro(L, stages); if (stages[0]) { const n = (L.intro || []).length; stages[0].steps.splice(n, 0, ...g); } return stages; };   // 導入のあとに番の注
// 開発用：GBGEN_ONLY=count,wait のように分類を絞ると、その分類だけ作って GBGEN_OUT（既定 /tmp/gbgen）に書く（gbmj/ の中は変えない）
const ONLY = process.env.GBGEN_ONLY ? new Set(process.env.GBGEN_ONLY.split(',')) : null, want = c => !ONLY || ONLY.has(c);
if (want('plan')) PLAN_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'plan', title: L.title, point: L.point, stages: intro(L, planLesson(L, 1000 + k)) }));
if (want('eff')) EFF_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'eff', title: L.title, point: L.point, stages: intro(L, effLesson(L, 2000 + k)) }));
if (want('count')) COUNT_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'count', title: L.title, point: L.point, stages: introG(L, countLesson(L, 3000 + k)) }));
if (want('wait')) WAIT_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'wait', title: L.title, point: L.point, stages: introG(L, (L.quiz ? waitCountLesson : waitLesson)(L, 4000 + k)) }));
if (want('call')) CALL_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'call', title: L.title, point: L.point, stages: introG(L, callLesson(L, 6000 + k)) }));
if (want('pay')) PAY_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'pay', title: L.title, point: L.point, stages: intro(L, payLesson(L, 5000 + k)) }));
for (const L of lessons) console.log(L.id, L.stages.length, 'stages');
// 書き出し：lesson-drills.js は ja/en だけ（訳のキーを落とす）。12言語は lesson-l10n/drills-<lang>.js に、レッスンと同じ形で文だけ（GBLessons.l10n が重ねる。ない文は英語）
const OUT = ONLY ? (process.env.GBGEN_OUT || '/tmp/gbgen') : path.join(__dirname, '..');
fs.mkdirSync(path.join(OUT, 'lesson-l10n'), { recursive: true });
const isTxt = v => v && typeof v === 'object' && !Array.isArray(v) && typeof v.ja === 'string' && typeof v.en === 'string';
const jaEn = (k, v) => isTxt(v) && L12.some(l => l in v) ? Object.fromEntries(Object.entries(v).filter(([kk]) => !L12.includes(kk))) : v;
fs.writeFileSync(path.join(OUT, 'lesson-drills.js'), '/* 自動生成：node gbmj/tools/gen-lessons.js（手で直さない）。国標麻将のレッスンと練習問題（答えはエンジンで確かめたもの） */\nwindow.GBLessonDrills = ' + JSON.stringify(lessons, jaEn) + ';\n');
function mirror(v, l) {   // 文（{ja, en, …}）→ その言語の文字列。配列は位置を保つ（ない文は null）、オブジェクトは文のあるキーだけ
  if (isTxt(v)) { const t = v.x ? v.x[l] : v[l]; return typeof t === 'string' ? t : undefined; }
  if (Array.isArray(v)) { const a = v.map(x => mirror(x, l)); return a.some(x => x !== undefined) ? a.map(x => x === undefined ? null : x) : undefined; }
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { const m = mirror(x, l); if (m !== undefined) o[k] = m; } return Object.keys(o).length ? o : undefined; }
  return undefined;
}
for (const l of L12) { const M = {}; for (const L of lessons) { const m = mirror({ title: L.title, point: L.point, stages: L.stages }, l); if (m) M[L.id] = m; }
  fs.writeFileSync(path.join(OUT, 'lesson-l10n', 'drills-' + l + '.js'), `/* 自動生成：node gbmj/tools/gen-lessons.js（手で直さない）。練習問題のレッスンの ${l} の文（lesson-drills.js と同じ形。ない文は英語） */\n(window.GBLessonL10N = window.GBLessonL10N || {})['${l}'] = Object.assign((window.GBLessonL10N || {})['${l}'] || {}, ${JSON.stringify(M)});\n`); }
