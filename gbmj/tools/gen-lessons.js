// 国標麻将のレッスン（練習問題つき）を作る：node gbmj/tools/gen-lessons.js → gbmj/lesson-drills.js
// 局面は決まった乱数で作り、答えはエンジンで決める（ai.js の目標の向聴数・engine.js の向聴数と受け入れ・fan.js の点）。
// 問題の条件（lesson-quality.md の①〜⑨に合わせる）：答えが合法で一意（正解の牌は2種類まで）、答えでない牌が3種類以上、
// 2番目の手との差がある、テーマに合う、同じ局面がない、易→難（差の大きい順）。不正解の文は、選んだ牌ごとに盤の事実（遠のく枚数・受け入れ・点）で言う。
global.window = global;
const MJ = require('../../mahjong/engine.js'); global.MJ = MJ;
const GB = require('../engine.js'); global.GB = GB;
const GBFan = require('../fan.js'); global.GBFan = GBFan;
const GBAI = require('../ai.js');
const fs = require('fs'), path = require('path');
const S = (ja, en) => ({ ja, en });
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
const OP = k => S(OPJ[k % OPJ.length], OPE[k % OPE.length]);
const AJ = ts => ts.map(t => '［' + NM(t) + '］').join('か'), AE = ts => ts.map(t => '[' + NM(t) + ']').join(' or ');
// ---------------------------------------------------------------- レッスン：番の狙い方
const PLAN_LS = [
  { id: 'p1', key: 'hys', fan: 50, title: S('混一色を狙う', 'Aim for Half Flush'), point: S('1色＋字牌だけで6点', 'One suit plus honours: 6 points'),
    intro: [S('「混一色」は、萬子・筒子・索子のうち1色と字牌だけで作る手。6点だから、箭刻や門前清（2点）がつけば8点になるよ。', 'Half Flush uses one suit plus honours only. It\'s 6 points, so a dragon pung or Fully Concealed (2) makes 8.'),
      S('ほかの色の牌は使えない。手の中で多い色を1つ決めて、ほかの色から捨てていこう。', 'Other suits are no use. Pick the suit you hold most of and throw the others.')],
    gen: rand => { const s = Math.floor(rand() * 3), main = ALL.filter(t => t < 27 && (t / 9 | 0) === s), hon = ALL.filter(t => t >= 27), off = ALL.filter(t => t < 27 && (t / 9 | 0) !== s);
      return deal(rand, 9 + Math.floor(rand() * 2), main).concat(deal(rand, 3, hon)).concat(deal(rand, 1 + Math.floor(rand() * 2), off)).slice(0, 14); } },
  { id: 'p2', key: 'qys', fan: 22, title: S('清一色を狙う', 'Aim for Full Flush'), point: S('1色だけで24点', 'One suit only: 24 points'),
    intro: [S('「清一色」は1色だけで作る手。字牌も使えない、そのかわり24点の大きな番だよ。', 'Full Flush uses a single suit — no honours — and is worth a big 24 points.'), S('ほかの色の牌と字牌を捨てて、1色に集めよう。', 'Throw the other suits and the honours, and gather one suit.')],
    gen: rand => { const s = Math.floor(rand() * 3), main = ALL.filter(t => t < 27 && (t / 9 | 0) === s), other = ALL.filter(t => !(t < 27 && (t / 9 | 0) === s));
      return deal(rand, 11 + Math.floor(rand() * 2), main).concat(deal(rand, 2, other)).slice(0, 14); } },
  { id: 'p3', key: 'pph', fan: 49, multi: true, title: S('碰碰和を狙う', 'Aim for All Pungs'), point: S('刻子4つで6点', 'Four pungs: 6 points'),
    intro: [S('「碰碰和」は、順子を使わず刻子（同じ牌3枚）4つと雀頭で作る手。6点。対子がたくさんあるときの狙いだよ。', 'All Pungs: four pungs and a pair, no chows. 6 points — aim for it when you hold many pairs.'), S('対子は残して、ひとりぼっちの牌から捨てよう。', 'Keep the pairs and throw the loners.')],
    gen: rand => { const pairs = deal(rand, 5, ALL.filter((t, i) => true)).filter((t, i, a) => a.indexOf(t) === i).slice(0, 4); const h = []; pairs.forEach((t, i) => { h.push(t, t); if (i < 1) h.push(t); }); return h.concat(deal(rand, 14 - h.length, ALL.filter(t => !pairs.includes(t)))).slice(0, 14); } },
  { id: 'p4', key: 'wmq', fan: 52, title: S('五門斉を狙う', 'Aim for All Types'), point: S('萬筒索・風・三元を全部使って6点', 'Characters, dots, bamboo, a wind and a dragon: 6 points'),
    intro: [S('「五門斉」は、萬子・筒子・索子・風牌・三元牌の5種類をぜんぶ使う手。6点。どれか1種類でも欠けたら成り立たないよ。', 'All Types uses all five kinds: characters, dots, bamboo, a wind and a dragon. 6 points — miss one kind and it\'s gone.'), S('1枚しかない種類を捨てると五門斉が遠くなる。同じ種類が多いところから捨てよう。', 'If a kind has only one tile, keep it. Throw from kinds you have plenty of.')],
    gen: rand => deal(rand, 14, ALL) },
  { id: 'p5', key: 'sstx', fan: 41, blocks: true, title: S('三色三同順を狙う', 'Aim for Mixed Triple Chow'), point: S('萬筒索で同じ数の順子、8点', 'The same chow in all three suits: 8 points'),
    intro: [S('「三色三同順」は、萬子・筒子・索子で同じ数の順子（たとえば［1m 2m 3m 1p 2p 3p 1s 2s 3s］）を作る手。これだけで8点！', 'Mixed Triple Chow: the same chow in all three suits, like [1m 2m 3m 1p 2p 3p 1s 2s 3s]. That alone is 8 points!'), S('どの数の三同順が近いかを見て、関係ない牌から捨てよう。', 'See which number is closest and throw what doesn\'t belong.')],
    gen: rand => { const b = Math.floor(rand() * 7), core = [b, b + 1, b + 2, 9 + b, 10 + b, 11 + b, 18 + b, 19 + b, 20 + b]; const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p6', key: 'hl', fan: 39, blocks: true, title: S('花龍を狙う', 'Aim for Mixed Straight'), point: S('123・456・789を3色でばらばらに、8点', '123, 456, 789 in three different suits: 8 points'),
    intro: [S('「花龍」は、123・456・789の3つの順子を、萬子・筒子・索子に1つずつ分けて作る手。8点！', 'Mixed Straight: 123, 456 and 789, one in each suit. 8 points!'), S('どの色にどの順子を割り当てるかを決めて、使わない牌を捨てよう。', 'Decide which suit gets which run, and throw the tiles you won\'t use.')],
    gen: rand => { const perm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(rand() * 6)]; const core = []; perm.forEach((s, k) => core.push(s * 9 + k * 3, s * 9 + k * 3 + 1, s * 9 + k * 3 + 2)); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 5) % 9); return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p7', key: 'ql', fan: 28, blocks: true, title: S('清龍を狙う', 'Aim for Pure Straight'), point: S('1色で123・456・789、16点', '123, 456, 789 in one suit: 16 points'),
    intro: [S('「清龍」は、同じ色で123・456・789の3つの順子を作る手。16点の大物だよ。', 'Pure Straight: 123, 456 and 789 all in one suit. A big 16 points.'), S('その色の1〜9を集めて、関係のない牌から捨てよう。', 'Collect 1 to 9 of that suit and throw the rest.')],
    gen: rand => { const s = Math.floor(rand() * 3), core = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => s * 9 + n); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p8', key: 'qd', fan: 19, multi: true, title: S('七対を狙う', 'Aim for Seven Pairs'), point: S('対子7つで24点', 'Seven pairs: 24 points'),
    intro: [S('「七対」は対子（同じ牌2枚）を7つそろえる手。24点！ 面子を作らなくていいから、対子が多いときに狙えるよ。', 'Seven Pairs: seven pairs, worth 24! No sets needed, so go for it when you have lots of pairs.'), S('対子は残して、1枚しかない牌から捨てよう。同じ牌3枚は1枚多い。', 'Keep the pairs and throw singles. Three of a kind has one tile too many.')],
    gen: rand => { const ps = deal(rand, 9, ALL).filter((t, i, a) => a.indexOf(t) === i).slice(0, rand() < .5 ? 6 : 5); if (ps.length === 5) ps.push(ps[0]); const h = []; ps.forEach(t => h.push(t, t)); return h.concat(deal(rand, 14 - h.length, ALL.filter(t => !ps.includes(t)))).slice(0, 14); } },
  { id: 'p9', key: 'sbg', fan: 51, blocks: true, title: S('三色三歩高を狙う', 'Aim for Mixed Shifted Chows'), point: S('3色で1つずつずれた順子、6点', 'Chows in three suits, each one step up: 6 points'),
    intro: [S('「三色三歩高」は、萬子・筒子・索子で1つずつ数がずれた順子（たとえば［2m 3m 4m 3p 4p 5p 4s 5s 6s］）を作る手。6点だから、門前清や平和がつけば8点に届くよ。', 'Mixed Shifted Chows: one chow in each suit, each one step higher, like [2m 3m 4m 3p 4p 5p 4s 5s 6s]. It\'s 6 points — add Fully Concealed or All Chows to reach 8.'),
      S('三色三同順とちがって、数がそろっていなくていい。どの3つの順子が近いかを見て、関係ない牌から捨てよう。', 'Unlike Mixed Triple Chow, the numbers step up. Find the three closest chows and throw what doesn\'t belong.')],
    gen: rand => { const b = Math.floor(rand() * 5), pm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(rand() * 6)], core = []; pm.forEach((su, k) => core.push(su * 9 + b + k, su * 9 + b + k + 1, su * 9 + b + k + 2)); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p10', key: 'ysbg', fan: 30, blocks: true, title: S('一色三歩高を狙う', 'Aim for Pure Shifted Chows'), point: S('1色でずれた順子3つ、16点', 'Three shifted chows in one suit: 16 points'),
    intro: [S('「一色三歩高」は、同じ色で1つずつ（または2つずつ）ずれた順子を3つ作る手。たとえば［1m 2m 3m 2m 3m 4m 3m 4m 5m］。16点もある！', 'Pure Shifted Chows: three chows in one suit, each one (or two) steps up, like [1m 2m 3m 2m 3m 4m 3m 4m 5m]. A big 16 points!'),
      S('同じ牌が2枚・3枚あっても、ずれた順子に使えることが多い。重なりを崩さないように、関係ない牌から捨てよう。', 'Doubled tiles often belong to the overlapping chows. Keep them, and throw what doesn\'t fit.')],
    gen: rand => { const su = Math.floor(rand() * 3) * 9, st = rand() < .7 ? 1 : 2, b = Math.floor(rand() * (st === 1 ? 5 : 3)), core = []; for (let k = 0; k < 3; k++) core.push(su + b + k * st, su + b + k * st + 1, su + b + k * st + 2); const drop = Math.floor(rand() * 9); const h = core.filter((x, i) => i !== drop && i !== (drop + 4) % 9); return h.concat(deal(rand, 14 - h.length, ALL)).slice(0, 14); } },
  { id: 'p11', key: 'dyw', fan: 36, title: S('大于五を狙う', 'Aim for Upper Four'), point: S('6〜9の牌だけで12点', 'Only 6 to 9: 12 points'),
    intro: [S('「大于五」は、数牌の6・7・8・9だけで作る手。字牌も5以下も使えない、そのかわり12点。数が大きい牌ばかりの手で狙えるよ。', 'Upper Four uses only the number tiles 6, 7, 8 and 9 — no honours, nothing 5 or below. It\'s worth 12.'),
      S('色はばらばらでもいい。5以下の牌と字牌から捨てていこう。', 'Any suits are fine. Throw tiles of 5 or less, and honours.')],
    gen: rand => { const hi = ALL.filter(t => t < 27 && t % 9 >= 5), lo = ALL.filter(t => !(t < 27 && t % 9 >= 5)); return deal(rand, 11 + Math.floor(rand() * 2), hi).concat(deal(rand, 3, lo)).slice(0, 14); } },
];
const SUITJ = ['萬子', '筒子', '索子'], SUITE = ['characters', 'dots', 'bamboo'];
// その牌が目標の形のどこに入っているか（盤の事実：手の中の枚数・色）
function planRole(key, t, c14) {
  const n = c14[t], J = NM(t);
  if (key === 'qd') return n >= 2 ? S(`［${J}］は対子の牌。`, `[${J}] is part of a pair.`) : null;
  if (key === 'pph') return n >= 3 ? S(`［${J}］は刻子の牌。`, `[${J}] is part of a pung.`) : n === 2 ? S(`［${J}］は対子で、刻子のもと。`, `[${J}] is a pair — a pung in the making.`) : null;
  if (key === 'hys') return t >= 27 ? S(`［${J}］は字牌で、混一色に使える。`, `[${J}] is an honour, which Half Flush can use.`) : S(`［${J}］は集めている${SUITJ[t / 9 | 0]}の牌。`, `[${J}] is in the suit you're collecting.`);
  if (key === 'qys') return S(`［${J}］は集めている${SUITJ[t / 9 | 0]}の牌。`, `[${J}] is in the suit you're collecting.`);
  if (key === 'dyw') return t < 27 && t % 9 >= 5 ? S(`［${J}］は6〜9の牌。`, `[${J}] is a 6-to-9 tile.`) : null;
  if (key === 'wmq') { const kind = t >= 31 ? 4 : t >= 27 ? 3 : t / 9 | 0; const same = c14.reduce((a, v, x) => a + ((x >= 31 ? 4 : x >= 27 ? 3 : x / 9 | 0) === kind ? v : 0), 0); const KJ = ['萬子', '筒子', '索子', '風牌', '三元牌'][kind], KE = ['characters', 'dots', 'bamboo', 'winds', 'dragons'][kind]; return same === 1 ? S(`［${J}］は手の中でただ1枚の${KJ}。`, `[${J}] is your only tile of ${KE}.`) : null; }
  return null;
}
function planLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  const fanJ = FJ(L.fan), fanE = FE(L.fan), pts = GBFan.FANS[L.fan][1];
  for (let tries = 0; tries < 120000 && out.length < (L.blocks ? 300 : 90); tries++) {
    const h = L.gen(rand); if (L.blocks) { const k = 1 + Math.floor(rand() * 2); for (let j = 0; j < k; j++) { const b = Math.floor(rand() * 3) * 9 + Math.floor(rand() * 8), sh = rand() < .5 ? [b, b] : [b, b + 1]; h.splice(Math.floor(rand() * h.length), 1, sh[0]); h.splice(Math.floor(rand() * h.length), 1, sh[1]); } }
    const nz = Math.floor(rand() * 3); for (let j = 0; j < nz; j++) h.splice(Math.floor(rand() * h.length), 1, ALL[Math.floor(rand() * 34)]); h.sort((a, b) => a - b);
    if (h.length !== 14 || counts(h).some(x => x > 4)) continue;
    const key = STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const P = discardProblem(h, c => famDist(L.key, c), (a, b) => a < b);
    if (P.best > 2 || P.ans.length > (L.multi ? 2 : 1)) continue;
    const wrong = P.rows.filter(r => !P.ans.includes(r.t)); if (wrong.length < 3) continue;
    const gen = discardProblem(h, c => { const u = ukeire(c); return [u.sh, -u.n]; }, (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])).ans;
    const differs = !gen.some(t => P.ans.includes(t));
    out.push({ h, ans: P.ans, best: P.best, rows: P.rows, near: wrong.filter(r => r.v - P.best === 1).length, differs, gen, key });
  }
  if (process.env.DBG) console.log(L.id, out.length, out.filter(x => x.differs).length);
  // 1問目は形を見れば分かる問題、2問目からは「手を早く進めるだけ」の牌と答えが違う問題（目標を考えないと解けない）
  const easy = out.filter(x => !x.differs).sort((a, b) => a.near - b.near)[0];
  const hard = out.filter(x => x.differs).sort((a, b) => a.near - b.near);
  const chosen = (easy ? [easy] : []).concat(hard.filter((x, i, a) => a.findIndex(y => y.ans.join() === x.ans.join()) === i)).slice(0, NQ);
  if (chosen.length < NQ) for (const x of hard) { if (chosen.length >= NQ) break; if (!chosen.includes(x)) chosen.push(x); }
  if (chosen.length < NQ) { if (chosen.filter(x => x.differs).length < 3) throw new Error(L.id + ': differs < 3'); for (const x of out.filter(y => !y.differs).sort((a, b) => b.near - a.near)) { if (chosen.length >= NQ) break; if (!chosen.includes(x) && !chosen.some(y => y.ans.join() === x.ans.join())) chosen.push(x); } }
  chosen.sort((a, b) => (a.differs - b.differs) || (a.near - b.near));
  if (chosen.length < NQ) { if (process.env.DBG) return []; throw new Error(L.id + ': only ' + chosen.length + ' problems'); }
  const sayJ = [`この手も${fanJ}を狙える。どれを捨てる？`, `${fanJ}に向けて、いらない牌を1枚。`, `${fanJ}の形をよく見て、1枚捨てよう。`, `${fanJ}にいちばん近づく1枚は？`];
  const sayE = [`This hand can aim for ${fanE} too. Which tile goes?`, `Which tile does ${fanE} not need?`, `Look at the ${fanE} shape and discard one.`, `Which discard brings ${fanE} closest?`];
  return chosen.map((x, i) => { seen.add(x.key);
    const c14 = counts(x.h), A = x.ans, bJ = x.best ? `聴牌まで${x.best}枚` : '聴牌', bE = x.best ? `${x.best} from ready` : 'ready';
    const why = {};
    for (const r of x.rows) if (!A.includes(r.t)) {
      const role = planRole(L.key, r.t, c14), fast = x.differs && x.gen.includes(r.t);
      const head = fast ? S(`早く進めるだけなら［${NM(r.t)}］だけど、`, `[${NM(r.t)}] is fine for speed, but `) : S('', '');
      const tail = S(`捨てると${fanJ}の聴牌まで${r.v}枚に遠のく（${AJ(A)}を捨てれば${bJ}）。`, `throwing it leaves ${fanE} ${r.v} from ready (${bE} with ${AE(A)}).`);
      why[NM(r.t)] = S(head.ja + (role ? role.ja : '') + (!role && !fast ? `［${NM(r.t)}］を` : '') + tail.ja, (role ? role.en + ' ' : '') + (fast ? `It's the fast choice, but throwing it leaves` : `Throwing [${NM(r.t)}] leaves`) + ` ${fanE} ${r.v} from ready (${bE} with ${AE(A)}).`);
    }
    const AM = A.map(t => '［' + NM(t) + '］').join('も') + (A.length > 1 ? 'も' : 'は'), main = [0, 1, 2].reduce((m, k) => c14.slice(k * 9, k * 9 + 9).reduce((a, b) => a + b, 0) > c14.slice(m * 9, m * 9 + 9).reduce((a, b) => a + b, 0) ? k : m, 0), fits = t => L.key === 'dyw' ? t < 27 && t % 9 >= 5 : L.key === 'qys' ? t < 27 && (t / 9 | 0) === main : L.key === 'hys' ? t >= 27 || (t / 9 | 0) === main : true, extra = A.every(t => c14[t] >= 2 && fits(t)), useJ = extra ? `${fanJ}には1枚余る` : `${fanJ}に使えない`;
    const v = i + L.id.length, op = OP(v), G = '［' + NM(x.gen[0]) + '］', useE = extra ? 'is one too many for' : 'is no use for';
    const midJ = x.differs ? [`早く進めるだけなら${G}だけど、${AM}${useJ}。`, `${G}を切りたくなるけど、${AM}${useJ}。`, `速さだけなら${G}。でも${fanJ}を狙うなら、${AM}${useJ}。`][v % 3] : [`${AM}${useJ}牌。`, `${fanJ}の形に入らないのは${AJ(A)}。`, `${AM}${useJ}。よく見つけたね。`][v % 3];
    const midE = x.differs ? [`[${NM(x.gen[0])}] would be faster, but ${AE(A)} ${useE} ${fanE}.`, `[${NM(x.gen[0])}] is tempting, but ${AE(A)} ${useE} ${fanE}.`, `Speed says [${NM(x.gen[0])}], but ${AE(A)} ${useE} ${fanE}.`][v % 3] : `${AE(A)} ${useE} ${fanE}.`;
    const endJ = x.best ? [`${fanJ}の聴牌まであと${x.best}枚。`, `あと${x.best}枚で${fanJ}の聴牌だよ。`, `これで${fanJ}の聴牌まで${x.best}枚。`][(v + 1) % 3] : [`これで${fanJ}の聴牌！`, `${fanJ}の聴牌になったね。`][v % 2];
    const goodJ = `${op.ja} ${midJ}${endJ}`, goodE = `${op.en} ${midE} ` + (x.best ? `${x.best} from ready.` : `You're ready!`);
    return { pos: { me: STR(x.h.filter((t, k) => k !== x.h.length - 1)) + ' ' + NM(x.h[x.h.length - 1]) }, end: 'stop',
      steps: [{ k: 'task', on: 'turn', say: i === 0 ? S(`${fanJ}（${pts}点）を目指そう。いらない牌を1枚捨てて！`, `Go for ${fanE} (${pts} pts). Discard the tile you don't need.`) : S(sayJ[(i - 1) % 4], sayE[(i - 1) % 4]),
        ok: { d: A.map(NM).join(' ') }, good: S(goodJ, goodE), bad: S(`${fanJ}の形に入らない牌を探そう。`, `Find the tile that doesn't fit ${fanE}.`), why, th: L.key }] };
  });
}
// ---------------------------------------------------------------- レッスン：手の進め方（向聴数→受け入れ、4面子1雀頭の形で数える）
const near2 = (c, t) => t < 27 && [-2, -1, 1, 2].some(d => { const u = t + d; return u >= 0 && u < 27 && (u / 9 | 0) === (t / 9 | 0) && c[u]; });
const hasRyan = c => { for (let t = 0; t < 27; t++) if (t % 9 >= 1 && t % 9 <= 6 && c[t] && c[t + 1]) return true; return false; };
function shapeOf(c, t) {   // 答えの牌が入っていた形（嵌張・辺張）
  if (t >= 27) return null; const n = t % 9, su = (t / 9 | 0) * 9, h = u => u >= su && u < su + 9 && c[u];
  const J = (a, b, k) => S(`［${NM(a)} ${NM(b)}］の${k[0]}`, `the ${k[1]} [${NM(a)} ${NM(b)}]`), KA = ['嵌張', 'closed wait'], PE = ['辺張', 'edge wait'];
  if (n === 0 && h(t + 1)) return J(t, t + 1, PE); if (n === 8 && h(t - 1)) return J(t - 1, t, PE);
  if (n === 1 && h(t - 1) && !h(t + 1)) return J(t - 1, t, PE); if (n === 7 && h(t + 1) && !h(t - 1)) return J(t, t + 1, PE);
  if (h(t + 2) && !h(t + 1)) return J(t, t + 2, KA); if (h(t - 2) && !h(t - 1)) return J(t - 2, t, KA);
  return null;
}
const EFF_LS = [
  { id: 'e1', title: S('孤立した字牌から', 'Lone honours first'), point: S('1枚だけの字牌は使いにくい', 'A lone honour is hard to use'),
    theme: x => x.ans.every(t => t >= 27 && x.c[t] === 1), multi: true,
    why: S('1枚だけの字牌は、同じ牌があと2枚来ないと面子にならない。', 'A lone honour needs two more of the same to make a set.'),
    intro: [S('どの番を狙うかまだ決まらないときは、まず手を早く進めよう。字牌は順子にならないから、1枚だけの字牌はいちばん使いにくい。', 'Before you settle on a fan, just move the hand forward. Honours can\'t make runs, so a lone honour is the least useful tile.')] },
  { id: 'e2', title: S('端の牌から', 'Edges before the middle'), point: S('1・9は順子の形が1通り', 'A 1 or 9 joins only one run'),
    theme: x => x.ans.every(t => t < 27 && (t % 9 === 0 || t % 9 === 8) && x.c[t] === 1 && !near2(x.c, t)),
    why: S('1や9は、順子にするなら123か789の1通りしかない。', 'A 1 or a 9 fits only one run: 123 or 789.'),
    intro: [S('数牌でも、1と9は順子になる形が少ない（123・789だけ）。真ん中の牌より先に手放しやすいよ。', 'A 1 or a 9 fits only one run (123 or 789), so it usually goes before the middle tiles.')] },
  { id: 'e3', title: S('両面を残す', 'Keep the open waits'), point: S('両面は8枚、嵌張・辺張は4枚', 'An open wait takes 8 tiles, a closed one 4'),
    theme: x => x.ans.length === 1 && x.ans[0] < 27 && x.c[x.ans[0]] === 1 && near2(x.c, x.ans[0]) && hasRyan(x.c) && x.rows.some(r => !x.ans.includes(r.t) && r.v[0] === x.best),
    why: S('嵌張や辺張は、来る牌が1種類（4枚）だけ。両面なら2種類（8枚）。', 'A closed or edge wait takes one kind (4 tiles); an open wait takes two (8).'),
    intro: [S('［4p 5p］のように両側が空いた形は、3p・6pの8枚で順子になる。［4p 6p］のような間の形は5pの4枚だけ。受け入れの多い形を残そう。', '[4p 5p] becomes a run with any 3p or 6p — 8 tiles. [4p 6p] needs a 5p — 4 tiles. Keep the wider shapes.')] },
  { id: 'e4', title: S('聴牌までの近さ', 'Closest to ready'), point: S('面子と面子のもとを壊さない', 'Don\'t break sets or near-sets'),
    theme: x => x.ans.length === 1 && x.ans[0] < 27 && !x.c.some((v, t) => t >= 27 && v === 1) && x.rows.filter(r => r.v[0] > x.best).length >= 3,
    why: S('ほかの牌は面子や面子のもとに入っていて、捨てると聴牌が遠のく。', 'The other tiles sit in sets or near-sets; throwing them sets you back.'),
    intro: [S('「あと何枚で聴牌か」を向聴数という。字牌も端の牌もないときは、捨てたあとの向聴数を数えて、いちばん小さくなる牌を選ぼう。', 'How far you are from ready is called shanten. With no loose honours or edges, count it: discard so it stays lowest.')] },
  { id: 'e5', title: S('同じ近さなら受け入れで', 'Ties go to acceptance'), point: S('手が進む牌の枚数で比べる', 'Compare how many tiles help'),
    theme: x => x.ans.length === 1 && x.rows.filter(r => !x.ans.includes(r.t) && r.v[0] === x.best).length >= 2 && x.rows.every(r => x.ans.includes(r.t) || r.v[0] > x.best || x.uk + r.v[1] >= 4),
    why: S('近さが同じなら、手が進む牌が多い方が早く聴牌できる。', 'When the distance is equal, more helpful tiles means getting ready sooner.'),
    intro: [S('どれを捨てても聴牌までの近さが同じなら、次に「手が進む牌が何枚あるか（受け入れ）」で比べよう。', 'If every discard leaves you equally close, compare how many tiles would move you forward — the acceptance.')] },
];
function effLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  for (let tries = 0; tries < 80000 && out.length < 30; tries++) {
    const w = winHand(rand, {}); if (!w) continue; const h = w.slice(); const nr = 2 + Math.floor(rand() * 3);
    for (let j = 0; j < nr; j++) h.splice(Math.floor(rand() * h.length), 1, ALL[Math.floor(rand() * 34)]);
    const c = counts(h); if (c.some(v => v > 4)) continue; h.sort((a, b) => a - b); const key = STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const P = discardProblem(h, cc => { const u = ukeire(cc); return [u.sh, -u.n]; }, (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]));
    const ans = P.ans, wrong = P.rows.filter(r => !ans.includes(r.t));
    if (ans.length > (L.multi ? 2 : 1) || wrong.length < 3 || P.best[0] > 2) continue;
    if (wrong.some(r => r.v[0] === P.best[0] && -P.best[1] + r.v[1] < 4)) continue;   // 同じ近さで受け入れの差が4枚未満の牌がある：答えがはっきりしない
    const x = { h, c, ans, best: P.best[0], uk: -P.best[1], rows: P.rows, key, hard: wrong.filter(r => r.v[0] === P.best[0]).length };
    if (!L.theme(x)) continue;
    out.push(x);
  }
  const chosen = out.sort((a, b) => a.hard - b.hard || b.best - a.best).filter((x, i, a) => i === 0 || x.ans.join() !== a[i - 1].ans.join()).slice(0, NQ);
  if (chosen.length < NQ) throw new Error(L.id + ': only ' + chosen.length);
  const say = [S('いちばんいらない牌はどれ？ 1枚捨てよう。', 'Which tile do you need least? Discard it.'), S('手を早く進める1枚を選んで捨てて！', 'Discard the tile that moves your hand on fastest.'), S('さあ、この手は何を捨てる？', 'What goes from this hand?'), S('聴牌にいちばん近づく1枚は？', 'Which discard keeps you closest to ready?'), S('ここで何を切る？', 'What do you cut here?')];
  return chosen.map((x, i) => { seen.add(x.key);
    const why = {}, bJ = x.best ? `聴牌まで${x.best}枚` : '聴牌', bE = x.best ? `${x.best} from ready` : 'ready';
    for (const r of x.rows) if (!x.ans.includes(r.t)) why[NM(r.t)] = r.v[0] > x.best
      ? S(`［${NM(r.t)}］は${x.c[r.t] >= 3 ? '刻子の牌。' : x.c[r.t] === 2 ? '対子の牌。' : near2(x.c, r.t) ? 'となりの牌とつながっている。' : ''}捨てると聴牌まで${r.v[0]}枚に遠のく（${AJ(x.ans)}を捨てれば${bJ}）。`.replace('は捨てると', 'を捨てると'), `Throwing [${NM(r.t)}] puts you ${r.v[0]} from ready (${bE} with ${AE(x.ans)}).`)
      : S(`［${NM(r.t)}］でも近さは同じだけど、手が進む牌が${-r.v[1]}枚に減る（${AJ(x.ans)}を捨てれば${x.uk}枚）。`, `[${NM(r.t)}] keeps you as close, but only ${-r.v[1]} tiles move you on (${x.uk} with ${AE(x.ans)}).`);
    const g = x.best === 0 ? S(`待ちは${x.uk}枚。`, `You're ready, waiting on ${x.uk} tiles.`) : S(`${bJ}で、手が進む牌は${x.uk}枚。`, `${bE}, with ${x.uk} tiles to move on.`);
    return { pos: { me: STR(x.h.slice(0, 13)) + ' ' + NM(x.h[13]) }, end: 'stop',
      steps: [{ k: 'task', on: 'turn', say: say[i % 5], ok: { d: x.ans.map(NM).join(' ') },
        good: (() => { const v = i + L.id.length, op = OP(v), wr = x.rows.filter(r => !x.ans.includes(r.t));
          const same = wr.filter(r => r.v[0] === x.best).sort((a, b) => a.v[1] - b.v[1])[0], near = wr.slice().sort((a, b) => a.v[0] - b.v[0] || a.v[1] - b.v[1])[0], tm = same || near;
          const cmp = same ? S(`［${NM(tm.t)}］と迷うけど、手が進む牌は${x.uk}枚と${-tm.v[1]}枚で差がつく。`, `[${NM(tm.t)}] is close, but it leaves ${-tm.v[1]} helpful tiles against ${x.uk}.`) : S(`［${NM(tm.t)}］を切ると聴牌まで${tm.v[0]}枚に遠のく。`, `Cutting [${NM(tm.t)}] would put you ${tm.v[0]} from ready.`);
          const sh = L.id === 'e3' ? shapeOf(x.c, x.ans[0]) : null, head = sh ? S(`${sh.ja}を外して、両面を残したね。`, `You broke ${sh.en} and kept the open shapes.`) : L.why;
          const g2 = same ? (x.best ? S(`これで聴牌まであと${x.best}枚。`, `${x.best} from ready.`) : S('これで聴牌！', 'You\'re ready!')) : g;
          return S(`${op.ja} ${head.ja}${cmp.ja}${g2.ja}`, `${op.en} ${head.en} ${cmp.en} ${g2.en}`); })(), bad: S('ほかの牌とつながっていない牌を探そう。', 'Look for a tile that doesn\'t connect.'), why }] };
  });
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
const COUNT_LS = [
  { id: 'c1', title: S('番を足して数える', 'Add up the fan'), point: S('当てはまる番を全部足す', 'Add every fan that fits'), kind: {}, tsumo: false, fl: 0, max: 4,
    intro: [S('和了した手の点は、当てはまる番を全部足して数えるよ。手牌を見て、何点になるか当ててみよう。', 'A winning hand\'s points are the sum of every fan it has. Look at the hand and guess the total.')] },
  { id: 'c2', title: S('花牌も足す', 'Add the flowers'), point: S('花牌は1枚1点、最後に足す', 'Flowers: 1 point each, added last'), kind: {}, tsumo: false, fl: 2,
    intro: [S('花牌は1枚1点。8点縛りには数えないけど、上がった点には足すよ。', 'Each flower is 1 point. It doesn\'t count toward the 8 needed, but it adds to the points of a win.')] },
  { id: 'c3', title: S('ツモとロンで変わる番', 'Tsumo or ron'), point: S('門前のツモは不求人4点', 'A concealed tsumo scores 4'), kind: {}, tsumo: true, fl: 0,
    intro: [S('鳴かずにツモで上がると「不求人」4点。ロンなら「門前清」2点。同じ手でも上がり方で点が変わるよ。', 'Winning by tsumo without calls scores Fully Concealed Self-drawn (4); by ron it\'s Fully Concealed (2). The same hand changes value.')] },
  { id: 'c4', title: S('1色の手を数える', 'Counting a one-suit hand'), point: S('混一色6・清一色24', 'Half Flush 6, Full Flush 24'), kind: { suit: 'r', hon: true }, tsumo: false, fl: 0, need: [50, 22],
    intro: [S('1色と字牌の手は混一色6点、1色だけなら清一色24点。大きな番がつく手を数えてみよう。', 'One suit plus honours is Half Flush (6); one suit only is Full Flush (24). Count some bigger hands.')] },
  { id: 'c5', title: S('刻子の手を数える', 'Counting a pung hand'), point: S('碰碰和6・暗刻・幺九刻', 'All Pungs 6, concealed pungs, terminal pungs'), kind: { pung: true }, tsumo: false, fl: 0, need: [49],
    intro: [S('刻子4つの手は碰碰和6点。鳴かずに作った刻子は「暗刻」、1・9・字牌の刻子は「么九刻」1点…と、刻子にはいろいろな番がつくよ。', 'Four pungs make All Pungs (6). Concealed pungs and pungs of terminals or honours score extra too.')] },
  { id: 'c7', title: S('鳴いた手を数える', 'Counting a melded hand'), point: S('鳴くと門前清はつかない', 'No Fully Concealed after a call'), kind: {}, tsumo: false, fl: 0, meld: true,
    intro: [S('チーやポンをした手は、門前清（2点）も不求人（4点）もつかない。のこった番だけで数えよう。鳴いた面子は画面の右下に並んでいるよ。', 'After a chi or pon there is no Fully Concealed (2) or concealed Self-drawn (4). Count only the fan that remain. Your called sets sit at the lower right.')] },
  { id: 'c6', title: S('上がれる？ 上がれない？', 'Can you win?'), point: S('番だけで8点あるか', 'Is it 8 without flowers?'), kind: {}, tsumo: false, fl: 3, yesno: true,
    intro: [S('いちばん大事なのは「8点あるか」。花牌は数えないで、番だけで8点に届くか判断しよう。', 'What matters most: is it 8? Leave the flowers out and check whether the fan alone reach 8.')] },
];
function fanList(f, ja) { return f.fans.filter(x => x.id !== 81).map(x => ja ? FJ(x.id) + (x.p * x.n) + (x.n > 1 ? `（${x.n}つ）` : '') : FE(x.id) + (x.n > 1 ? ' ×' + x.n : '') + ' ' + x.p * x.n).join(ja ? '・' : ', '); }
function countLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  for (let tries = 0; tries < 60000 && out.length < 16; tries++) {
    const kind = Object.assign({}, L.kind); if (kind.suit === 'r') kind.suit = Math.floor(rand() * 3);
    const ts = winHand(rand, kind); if (!ts) continue;
    let rest = ts.slice(), melds = [];
    if (L.meld) { const sets = ts.sets.slice().sort(() => rand() - .5).slice(0, 1 + Math.floor(rand() * 2)); for (const st of sets) { const tt = st.k === 'c' ? [st.t, st.t + 1, st.t + 2] : [st.t, st.t, st.t]; for (const u of tt) rest.splice(rest.indexOf(u), 1); melds.push({ k: st.k === 'c' ? 'chi' : 'pon', t: st.t }); } }
    const win = rest[Math.floor(rand() * rest.length)], hand = rest.slice(); hand.splice(hand.indexOf(win), 1);
    const key = 'c' + STR(ts) + win + melds.length; if (seen.has(key) || out.some(o => o.key === key)) continue;
    const f = GBFan.calc({ melds, hand, win, tsumo: L.tsumo, flowers: L.fl, seat: 0, round: 0 });
    if (!f.ok) continue;
    const nf = f.fans.filter(x => x.id !== 81).length;
    if (L.yesno) { if (Math.abs(f.pts - 8) > 3 || nf > 5) continue; if (out.filter(o => (o.f.pts >= 8) === (f.pts >= 8)).length >= NQ / 2) continue; }
    else { if (f.pts < 8 || f.pts > 36 || nf > (L.max || 5)) continue; if (L.need && !f.fans.some(x => L.need.includes(x.id))) continue; }
    if (L.tsumo && !f.fans.some(x => x.id === 56)) continue;
    out.push({ ts, hand, win, f, key, nf, melds });
  }
  out.sort((a, b) => a.nf - b.nf);
  const chosen = L.yesno ? [out.find(o => o.f.pts >= 8), out.find(o => o.f.pts < 8)].concat(out).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, NQ) : out.filter((x, i, a) => a.findIndex(y => y.f.total === x.f.total && y.nf === x.nf) === i).slice(0, NQ);
  if (chosen.length < NQ) throw new Error(L.id + ': only ' + chosen.length);
  if (L.yesno) chosen.sort((a, b) => Math.abs(b.f.pts - 8) - Math.abs(a.f.pts - 8));
  return chosen.map((x, i) => { seen.add(x.key);
    const tot = x.f.total, pts = x.f.pts, ja = fanList(x.f, true), en = fanList(x.f, false);
    const how = L.tsumo ? S('ツモ', 'by tsumo') : S('ロン', 'by ron');
    const handS = '［' + STR(x.hand) + '］＋［' + NM(x.win) + '］', handE = '[' + STR(x.hand) + '] + [' + NM(x.win) + ']';
    const chickJ = x.f.fans.some(y => y.id === 43) ? '（ほかの番が1つもない手は「無番和」8点）' : '', chickE = x.f.fans.some(y => y.id === 43) ? ' (a hand with no other fan scores Chicken Hand, 8)' : '';
    const sumJ = L.fl ? `番は${ja}で${pts}点、花牌${L.fl}枚を足して${tot}点` : `${ja}で${tot}点`, sumE = L.fl ? `Fan: ${en} = ${pts}, plus ${L.fl} flowers: ${tot}` : `${en} = ${tot}`;
    let step;
    if (L.yesno) {
      const ok = pts >= 8;
      step = { k: 'quiz', say: S(`${handS}を${how.ja}。花牌は${L.fl}枚ある。上がれる？`, `${handE} ${how.en}, with ${L.fl} flowers. Can you win?`),
        opts: [S('上がれる', 'Yes'), S('上がれない（8点に足りない）', 'No (under 8)')], ans: ok ? 0 : 1,
        good: S(ok ? `${OP(i + 4).ja} 番だけで${pts}点（${ja}）。8点に届いている。` : `${OP(i + 4).ja} 番は${pts}点（${ja}）。花牌を足すと${tot}点でも、8点縛りは番だけで数える。`, ok ? `Yes! The fan alone come to ${pts} (${en}).` : `Right! The fan are only ${pts} (${en}). With flowers it's ${tot}, but the 8 counts fan only.`),
        bad: S('花牌を除いて、番だけで8点あるか数えよう。', 'Leave out the flowers and count the fan.'),
        why: { [ok ? 1 : 0]: ok ? S(`番だけで${pts}点（${ja}）あるから上がれる。`, `The fan alone make ${pts} (${en}), so you can win.`) : S(`番は${pts}点（${ja}）。花牌${L.fl}枚は8点縛りに数えないので、上がれない。`, `The fan are ${pts} (${en}). Flowers don't count toward the 8, so you can't win.`) } };
    } else {
      const fs = x.f.fans.filter(y => y.id !== 81), small = fs.reduce((m, y) => y.p * y.n < m.p * m.n ? y : m, fs[0]);
      const cand = [];
      if (L.meld) cand.push([tot + 2, S(`鳴いているので門前清（2点）はつかない。${sumJ}。`, `You called, so there's no Fully Concealed (2). ${sumE}.`)]);
      if (L.fl) cand.push([tot - L.fl, S(`それは花牌${L.fl}枚を足す前の点。花牌も1枚1点で足すよ。`, `That's before the ${L.fl} flowers. Add 1 point per flower.`)]);
      if (L.tsumo) cand.push([tot - 2, S(`門前のツモは門前清2点ではなく不求人4点。${sumJ}。`, `A concealed tsumo is Self-drawn concealed (4), not Fully Concealed (2). ${sumE}.`)]);
      cand.push([tot - small.p * small.n, S(`${FJ(small.id)}（${small.p * small.n}点）を数え忘れているよ。${sumJ}。`, `You missed ${FE(small.id)} (${small.p * small.n}). ${sumE}.`)]);
      cand.push([tot + 2, S(`数えすぎ。${sumJ}。`, `Too many. ${sumE}.`)], [tot + small.p * small.n + 1, S(`数えすぎ。${sumJ}。`, `Too many. ${sumE}.`)], [tot - 3, S(`足りない。${sumJ}。`, `Too few. ${sumE}.`)]);
      const opts = [[tot, null]]; for (const c of cand) if (opts.length < 3 && c[0] > 0 && !opts.some(o => o[0] === c[0])) opts.push(c);
      for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
      const why = {}; opts.forEach((o, k) => { if (o[1]) why[k] = o[1]; });
      const mJ = x.melds.length ? x.melds.map(m => `［${STR(m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : [m.t, m.t, m.t])}］を${m.k === 'chi' ? 'チー' : 'ポン'}`).join('、') + '。' : '', mE = x.melds.length ? x.melds.map(m => `${m.k === 'chi' ? 'Chi' : 'Pon'} [${STR(m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : [m.t, m.t, m.t])}]`).join(', ') + '. ' : '';
      step = { k: 'quiz', say: S(`${mJ}${handS}を${how.ja}${L.fl ? `。花牌は${L.fl}枚` : ''}。何点？`, `${mE}${handE} ${how.en}${L.fl ? `, ${L.fl} flowers` : ''}. How many points?`),
        opts: opts.map(o => S(o[0] + '点', o[0] + ' pts')), ans: opts.findIndex(o => o[0] === tot),
        good: S(`${OP(i + L.id.length).ja} ${sumJ}。${chickJ}`, `${OP(i + L.id.length).en} ${sumE}.${chickE}`), bad: S(`${sumJ}。`, `${sumE}.`), why };
    }
    step.chk = { k: L.yesno ? 'yesno' : 'total', hand: STR(x.hand), win: NM(x.win), melds: x.melds.map(m => ({ k: m.k, t: NM(m.t) })), tsumo: !!L.tsumo, fl: L.fl, opts: L.yesno ? null : step.opts.map(o => parseInt(o.ja)) };
    return { pos: Object.assign({ me: STR(x.hand), first: 1, fl: L.fl }, x.melds.length ? { melds: x.melds.map(m => ({ k: m.k, t: NM(m.t) })) } : {}), end: 'stop', steps: [step] };
  });
}
// ---------------------------------------------------------------- レッスン：待ちと8点
const WAIT_LS = [
  { id: 'w3', title: S('上がれる牌を数える', 'Count the winning tiles'), point: S('8点に届く待ちだけを数える', 'Count only the waits worth 8'), quiz: true,
    intro: [S('聴牌していても、待ちの牌ごとに点がちがう。8点に届かない牌は、出ても上がれない。上がれる牌が何枚あるかを数えてみよう（自分の手にある分は引く）。', 'Even when ready, each waiting tile scores differently. A wait under 8 can\'t win. Count how many tiles can really win — minus the ones in your own hand.')] },
  { id: 'w1', title: S('8点で上がれる待ち', 'Waits worth 8'), point: S('8点に届く牌が多い聴牌を', 'Keep the wait with more 8-point wins'),
    intro: [S('聴牌のとり方がいくつかあるときは、「8点以上で上がれる牌が何枚あるか」で選ぼう。上がれない待ちは、来ても上がれない！', 'When you can get ready in more than one way, count how many winning tiles give 8 or more. A wait under 8 is no wait at all!')] },
  { id: 'w2', title: S('点の高い待ちを選ぶ', 'Choose the stronger wait'), point: S('同じ枚数なら点の高い方', 'Same count? Take the higher score'), alt: true,
    intro: [S('8点で上がれる牌の数が同じなら、上がったときの点が高い方を選ぼう。', 'If the number of 8-point winning tiles is equal, take the wait that scores more.')] },
];
function tenpaiValue(c13, fl) {
  const ts = []; c13.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); });
  if (GB.shanten(c13, 0) !== 0) return null;
  const ws = GBFan.waits(ts, 0); let good = 0, best = 0; const det = [];
  for (const w of ws) { if (c13[w] >= 4) continue; const f = GBFan.calc({ melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }); const left = 4 - c13[w]; det.push({ w, pts: f.ok ? f.pts : 0, left }); if (f.ok && f.pts >= 8) { good += left; best = Math.max(best, f.pts); } }
  return { good, best, det };
}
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
function waitLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  for (let tries = 0; tries < 200000 && out.length < 12; tries++) {
    const base = patternHand(rand); if (!base) continue;
    const h = base.slice(); h.splice(Math.floor(rand() * 14), 1); const extra = ALL[Math.floor(rand() * 34)]; h.push(extra); if (counts(h)[extra] > 4) continue; h.sort((a, b) => a - b);
    const key = 'w' + STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const c = counts(h), types = [...new Set(h)], rows = [];
    for (const t of types) { c[t]--; const v = tenpaiValue(c, 0); c[t]++; if (v) rows.push({ t, v }); }
    if (rows.length < 2 || rows.some(r => r.v.det.some(d => d.pts > 40))) continue;
    const score = r => L.alt ? r.v.good * 100 + r.v.best : r.v.good;
    const bestS = Math.max(...rows.map(score)); const ans = rows.filter(r => score(r) === bestS).map(r => r.t);
    if (ans.length > 1 || rows.find(r => r.t === ans[0]).v.good === 0) continue;
    const others = rows.filter(r => !ans.includes(r.t));
    const a0 = rows.find(q => q.t === ans[0]).v, g2 = Math.max(...others.map(r => r.v.good));
    if (L.alt) { if (g2 !== a0.good || !others.some(r => r.v.good === a0.good && a0.best - r.v.best >= 4)) continue; }
    else if (!others.length || a0.good - g2 < 3) continue;
    if (types.length - ans.length < 3) continue;
    out.push({ h, ans, rows, key });
  }
  const chosen = out.filter((x, i, a) => a.findIndex(y => y.ans[0] === x.ans[0]) === i).slice(0, 5); if (chosen.length < 5) throw new Error(L.id + ': only ' + chosen.length);
  return chosen.map((x, i) => { seen.add(x.key);
    const A = x.rows.find(r => r.t === x.ans[0]).v, dj = v => v.det.map(d => d.pts >= 8 ? `［${NM(d.w)}］${d.pts}点` : `［${NM(d.w)}］8点未満`).join('・'), de = v => v.det.map(d => d.pts >= 8 ? `[${NM(d.w)}] ${d.pts}` : `[${NM(d.w)}] under 8`).join(', ');
    const why = {};
    for (const t of [...new Set(x.h)]) if (!x.ans.includes(t)) { const r = x.rows.find(q => q.t === t);
      why[NM(t)] = r ? (L.alt && r.v.good === A.good ? S(`［${NM(t)}］でも8点以上の牌は${r.v.good}枚で同じ。でも待ちは${dj(r.v)}で、［${NM(x.ans[0])}］の${dj(A)}より安い。`, `[${NM(t)}] also leaves ${r.v.good} winning tiles, but its waits (${de(r.v)}) score less than [${NM(x.ans[0])}]'s (${de(A)}).`)
          : S(`［${NM(t)}］でも聴牌だけど、待ちは${dj(r.v)}。8点以上で上がれる牌は${r.v.good}枚で、［${NM(x.ans[0])}］を捨てれば${A.good}枚。`, `[${NM(t)}] is ready too, but its waits are ${de(r.v)}: ${r.v.good} tile${r.v.good === 1 ? '' : 's'} win with 8+. Throwing [${NM(x.ans[0])}] gives ${A.good}.`))
        : S(`［${NM(t)}］を捨てると聴牌にならない。`, `Throwing [${NM(t)}] doesn't make you ready.`); }
    return { pos: { me: STR(x.h.slice(0, 13)) + ' ' + NM(x.h[13]) }, end: 'stop',
      steps: [{ k: 'task', on: 'turn', say: L.alt ? S('8点以上で上がれる牌の数が同じ聴牌がある。上がったときの点が高い方を選んで1枚捨てよう。', 'Two ways to get ready leave the same number of 8-point winners. Choose the one that scores more.') : S('聴牌のとり方がいくつかある。8点以上で上がれる牌がいちばん多くなる1枚を捨てよう。', 'There are several ways to get ready. Discard so the most tiles win with 8 or more.'),
        ok: { d: NM(x.ans[0]) }, good: S(`${OP(i + 2).ja} 待ちは${dj(A)}。8点以上で上がれる牌が${A.good}枚${L.alt ? `で、いちばん高いのは${A.best}点` : ''}。`, `${OP(i + 2).en} Waits: ${de(A)} — ${A.good} tiles win with 8+.`), bad: S('捨てる牌ごとに、待ちとその点を数えてみよう。', 'For each discard, list the waits and count their points.'), why }] };
  });
}
function waitCountLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  for (let tries = 0; tries < 200000 && out.length < 10; tries++) {
    const base = patternHand(rand); if (!base) continue;
    const h = base.slice(); h.splice(Math.floor(rand() * 14), 1); h.sort((a, b) => a - b);
    const key = 'q' + STR(h); if (seen.has(key) || out.some(o => o.key === key)) continue;
    const c = counts(h), v = tenpaiValue(c, 0); if (!v || v.det.length < 2) continue;
    const bad = v.det.filter(d => d.pts < 8), all = v.det.reduce((a, d) => a + d.left, 0);
    if (!bad.length || !v.good || v.det.some(d => d.pts > 40)) continue;
    out.push({ h, v, all, bad, key });
  }
  const chosen = out.sort((a, b) => a.v.det.length - b.v.det.length).slice(0, 5); if (chosen.length < 5) throw new Error(L.id + ': only ' + chosen.length);
  return chosen.map((x, i) => { seen.add(x.key);
    const dj = x.v.det.map(d => d.pts >= 8 ? `［${NM(d.w)}］${d.pts}点（残り${d.left}枚）` : `［${NM(d.w)}］8点未満`).join('・'), de = x.v.det.map(d => d.pts >= 8 ? `[${NM(d.w)}] ${d.pts} (${d.left} left)` : `[${NM(d.w)}] under 8`).join(', ');
    const cand = [[x.v.good, null], [x.all, S(`それは待ち全部の枚数。${x.bad.map(d => '［' + NM(d.w) + '］').join('・')}は8点に届かないので上がれない。`, `That's every waiting tile. ${x.bad.map(d => '[' + NM(d.w) + ']').join(', ')} can't win: under 8.`)], [x.v.good + 4, S(`多すぎ。待ちは${dj}。`, `Too many. Waits: ${de}.`)], [Math.max(1, x.v.good - 4), S(`少なすぎ。待ちは${dj}。`, `Too few. Waits: ${de}.`)], [x.v.good + 2, S(`多すぎ。待ちは${dj}。`, `Too many. Waits: ${de}.`)]];
    const opts = []; for (const c of cand) if (opts.length < 3 && !opts.some(o => o[0] === c[0])) opts.push(c);
    for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
    const why = {}; opts.forEach((o, k) => { if (o[1]) why[k] = o[1]; });
    return { pos: { me: STR(x.h), first: 1 }, end: 'stop', steps: [{ k: 'quiz', say: S(`この手［${STR(x.h)}］は聴牌。ロンで8点以上で上がれる牌は何枚？`, `This hand [${STR(x.h)}] is ready. How many tiles win with 8 or more by ron?`),
      opts: opts.map(o => S(o[0] + '枚', o[0] + ' tiles')), ans: opts.findIndex(o => o[0] === x.v.good),
      chk: { k: 'wait8', hand: STR(x.h), opts: opts.map(o => o[0]) }, good: S(`${OP(i + 3).ja} 待ちは${dj}。上がれるのは${x.v.good}枚。`, `${OP(i + 3).en} Waits: ${de}. ${x.v.good} can win.`), bad: S(`待ちは${dj}。`, `Waits: ${de}.`), why }] };
  });
}
// ---------------------------------------------------------------- レッスン：点のやりとり（クイズ）
const PAY_LS = [
  { id: 'y1', title: S('ロンの支払い', 'Paying on a ron'), point: S('捨てた人は番＋8、ほかは8', 'Discarder: fan + 8; others: 8') },
  { id: 'y2', title: S('ツモの支払い', 'Paying on a tsumo'), point: S('3人とも番＋8', 'All three: fan + 8') },
  { id: 'y3', title: S('誤和了と頭ハネ', 'False wins and head bump'), point: S('8点未満の宣言は30点の損', 'A false win costs 30') },
];
function payLesson(L, seedBase) {
  const rand = rng(seedBase), out = [];
  const ptsList = [8, 9, 10, 12, 13, 16, 20, 24, 26, 32].sort(() => rand() - .5);
  const W = ['右の人', '向かいの人', '左の人'], WE = ['the right player', 'the player opposite', 'the left player'];
  for (let i = 0; i < 4; i++) {
    const p = ptsList[i];
    if (L.id === 'y1') {
      const k = Math.floor(rand() * 3), q = i % 2;
      const ans = q === 0 ? p + 8 : p + 24, opts = q === 0 ? [p, p + 8, p + 24] : [p + 8, p + 16, p + 24];
      out.push(q === 0 ? { k: 'quiz', say: S(`あなたが${p}点の手を${W[k]}からロン。${W[k]}が払うのは？`, `You ron a ${p}-point hand off ${WE[k]}. How much does that player pay?`), opts: opts.map(n => S(n + '点', n + ' pts')), ans: 1, good: S(`正解！ ${p}＋8＝${ans}点。`, `Right! ${p} + 8 = ${ans}.`), bad: S(`捨てた人は番の点＋基本の8点。${p}＋8＝${ans}点。`, `The discarder pays the fan plus 8: ${p} + 8 = ${ans}.`) }
        : { k: 'quiz', say: S(`${p}点の手をロン。あなたが全員から受け取る合計は？`, `You ron a ${p}-point hand. How much do you collect in all?`), opts: opts.map(n => S(n + '点', n + ' pts')), ans: 2, good: S(`正解！ 捨てた人から${p + 8}点、ほかの2人から8点ずつで${ans}点。`, `Right! ${p + 8} from the discarder, 8 each from the other two: ${ans}.`), bad: S(`捨てた人から${p}＋8、ほかの2人から8点ずつ。合計${ans}点。`, `${p} + 8 from the discarder and 8 each from the others: ${ans}.`) });
    } else if (L.id === 'y2') {
      const q = i % 2, ans = q === 0 ? p + 8 : 3 * (p + 8);
      const opts = q === 0 ? [8, p, p + 8] : [p + 24, 2 * (p + 8), 3 * (p + 8)];
      out.push(q === 0 ? { k: 'quiz', say: S(`${p}点の手をツモ。ほかの1人が払うのは？`, `You tsumo a ${p}-point hand. How much does each other player pay?`), opts: opts.map(n => S(n + '点', n + ' pts')), ans: 2, good: S(`そう、${p}＋8＝${ans}点。`, `Yes, ${p} + 8 = ${ans}.`), bad: S(`ツモは3人とも番の点＋8点。${p}＋8＝${ans}点。`, `On a tsumo everyone pays fan + 8: ${ans}.`) }
        : { k: 'quiz', say: S(`${p}点の手をツモ。受け取る合計は？`, `You tsumo a ${p}-point hand. How much do you collect in all?`), opts: opts.map(n => S(n + '点', n + ' pts')), ans: 2, good: S(`正解！ (${p}＋8)×3＝${ans}点。`, `Right! (${p} + 8) × 3 = ${ans}.`), bad: S(`3人から${p}＋8点ずつ。(${p}＋8)×3＝${ans}点。`, `${p} + 8 from each of three: ${ans}.`) });
    } else {
      const qs = [
        { k: 'quiz', say: S('8点に足りない手で和了を宣言した。あなたの損は？', 'You declared a win under 8 points. How much do you lose?'), opts: [S('10点', '10'), S('30点', '30'), S('0点', '0')], ans: 1, good: S('正解。3人に10点ずつで30点。その局はもう上がれない。', 'Right: 10 to each of three, 30 — and no more winning that hand.'), bad: S('誤和了は3人に10点ずつ払うので30点の損。', 'A false win pays 10 to each of the three: 30.') },
        { k: 'quiz', say: S('右の人の捨て牌で、あなたと向かいの人が同時にロン。上がれるのは？', 'You and the player opposite both ron the right player\'s discard. Who wins?'), opts: [S('あなた', 'You'), S('向かいの人', 'The player opposite'), S('2人とも', 'Both')], ans: 1, good: S('正解！ 捨てた人の下家に近い順。右の人の次は向かいの人だよ（頭ハネ）。', 'Right! The one nearest after the discarder wins: after the right player comes the player opposite.'), bad: S('同時のロンは、捨てた人の次の人から近い順に1人だけ。右の人の次は向かいの人。', 'Only one wins: the nearest after the discarder. After the right player comes the player opposite.') },
        { k: 'quiz', say: S('左の人の捨て牌で、あなたと右の人が同時にロン。上がれるのは？', 'You and the right player both ron the left player\'s discard. Who wins?'), opts: [S('あなた', 'You'), S('右の人', 'The right player'), S('2人とも', 'Both')], ans: 0, good: S('そう、左の人の次はあなた。あなたが上がるよ。', 'Yes — you come right after the left player, so you win.'), bad: S('左の人の次に打つのはあなた。近い順なので、あなたが上がる。', 'You play right after the left player, so you are nearest: you win.') },
        { k: 'quiz', say: S('誤和了したあと、その局で同じ牌が出たら？', 'After a false win, the same tile comes again that hand. Can you win now?'), opts: [S('上がれる', 'Yes'), S('もう上がれない', 'No, not this hand')], ans: 1, good: S('正解。誤和了した人は、その局はもう上がれないんだ。', 'Right. After a false win you can\'t win that hand.'), bad: S('誤和了すると、その局はもう上がれない決まりだよ。', 'After a false win you can\'t win again that hand.') },
      ];
      out.push(qs[i]);
    }
  }
  return out.map(st => ({ pos: { me: '123m 456p 789s 234s 5s', first: 1, noHand: true }, end: 'stop', steps: [st] }));
}
// ---------------------------------------------------------------- レッスン：鳴きの判断（クイズ、点はエンジンで確かめる）
const CALL_LS = [
  { id: 'k1', title: S('鳴くと消える番', 'Fan lost by calling'), point: S('門前清2・不求人4がなくなる', 'You lose Fully Concealed and Self-drawn') },
  { id: 'k2', title: S('鳴いても残る番', 'Fan that survive a call'), point: S('混一色・碰碰和・花龍は鳴いてもOK', 'Half Flush, All Pungs, Mixed Straight still count') },
  { id: 'k3', title: S('鳴いて8点を作る', 'Calling to make 8'), point: S('全求人・箭刻で点を足す', 'Melded Hand and dragon pungs add points') },
];
function callLesson(L) {
  const P = s => { const out = []; let b = []; for (const ch of s.replace(/\s+/g, '')) { if (/\d/.test(ch)) b.push(+ch); else if ('mps'.includes(ch)) { const B = { m: 0, p: 9, s: 18 }[ch]; for (const n of b) out.push(B + n - 1); b = []; } else out.push({ E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 }[ch]); } return out; };
  const calls = [];
  const pts = (hand, win, melds, tsumo) => { calls.push({ me: hand, melds: (melds || []).map(([k, t]) => ({ k, t })) }); const r = GBFan.calc({ melds: (melds || []).map(([k, t]) => ({ k, t: P(t)[0] })), hand: P(hand), win: P(win)[0], tsumo: !!tsumo, flowers: 0, seat: 0, round: 0 }); if (!r.ok) throw new Error('call lesson: not a win ' + hand + ' + ' + win); return r; };
  const Q = [];
  if (L.id === 'k1') {
    const a = pts('123m 456p 789s 234s 5s', '5s'), b = pts('456p 789s 234s 5s', '5s', [['chi', '1m']]);
    Q.push({ say: S(`［123m 456p 789s 234s 5s］で五索待ち（花龍）。ロンで${a.pts}点。もし［123m］をチーで作っていたら？`, `[123m 456p 789s 234s 5s] waits on 5 bamboo (Mixed Straight): ${a.pts} by ron. What if the 123m had been a chi?`), opts: [S(a.pts + '点のまま', 'Still ' + a.pts), S(b.pts + '点', b.pts + ' pts')], ans: 1, good: S(`そう、門前清2点がなくなって${b.pts}点。${b.pts >= 8 ? 'それでも8点あるから上がれる。' : '8点を切ってしまう！'}`, `Yes — Fully Concealed (2) is gone: ${b.pts}.`), bad: S(`鳴くと門前清（2点）が消えて${b.pts}点になるよ。`, `Calling drops Fully Concealed (2): ${b.pts}.`) });
    const c = pts('123m 456m 789m 234s 5s', '5s', null, true), d = pts('456m 789m 234s 5s', '5s', [['chi', '1m']], true);
    Q.push({ say: S(`清龍の手［123m 456m 789m 234s 5s］を門前でツモると${c.pts}点。［123m］をチーしていたら？`, `The Pure Straight [123m 456m 789m 234s 5s] scores ${c.pts} on a concealed tsumo. With the 123m chi'd?`), opts: [S(d.pts + '点', d.pts + ' pts'), S(c.pts + '点', c.pts + ' pts')], ans: 0, good: S(`正解。不求人4点が自摸1点になって${d.pts}点。`, `Right — Self-drawn concealed (4) becomes Self-drawn (1): ${d.pts}.`), bad: S(`鳴くと不求人（4点）がなくなり、ただの自摸1点に。${d.pts}点だよ。`, `After a call there's no concealed self-draw (4), just Self-drawn (1): ${d.pts}.`) });
    const e = pts('234m 345p 456s 77s 88s', '7s'), f = pts('234m 456s 77s 88s', '7s', [['chi', '3p']]);
    Q.push({ say: S(`［234m 345p 456s 77s 88s］三色三歩高の聴牌。ロンなら${e.pts}点。［345p］をチーしていたら上がれる？`, `[234m 345p 456s 77s 88s] Mixed Shifted Chows: ${e.pts} by ron. With the 345p chi'd, can you win?`), opts: [S('上がれる', 'Yes'), S('上がれない', 'No')], ans: f.pts >= 8 ? 0 : 1, good: S(f.pts >= 8 ? `そう、上がれる。門前清2点が消えても、${fanList(f, true)}で${f.pts}点。` : `そう、${f.pts}点で8点に足りない。門前清2点が大事だったんだ。`, f.pts >= 8 ? `Yes, ${f.pts}.` : `Right — only ${f.pts}. Fully Concealed (2) mattered.`), bad: S(f.pts >= 8 ? `鳴いても${fanList(f, true)}で${f.pts}点。8点あるから上がれる。` : `鳴くと門前清が消えて${f.pts}点。8点に届かない。`, f.pts >= 8 ? `It's ${f.pts}, enough.` : `Without Fully Concealed it's ${f.pts}: under 8.`) });
  } else if (L.id === 'k2') {
    const a = pts('2m 3m 4m 6m 7m 8m E', 'E', [['pon', 'C'], ['chi', '1m']]);
    Q.push({ say: S(`中をポン、［123m］をチーして［234m 678m E］の東単騎。東で上がると何点？`, `Pon of Red, chi of 123m, then [234m 678m E] waiting on East. Points?`), opts: [S('上がれない', 'Can\'t win'), S(a.pts + '点', a.pts + ' pts')], ans: 1, good: S(`正解。混一色6・箭刻2…で${a.pts}点。混一色は鳴いても消えないよ。`, `Right: Half Flush 6, dragon pung 2… ${a.pts}. Half Flush survives calls.`), bad: S(`混一色は鳴いても成り立つ。${fanList(a, true)}で${a.pts}点。`, `Half Flush still counts after calls: ${a.pts}.`) });
    const b = pts('9p 9p 4s 4s', '4s', [['pon', '2m'], ['pon', '7p'], ['pon', 'C']]);
    Q.push({ say: S(`中など3つポンして［99p 44s］のシャンポン待ち。四索で上がると？`, `Three pons including Red, waiting on [99p 44s]. Win on the 4 bamboo?`), opts: [S('上がれない', 'Can\'t win'), S(b.pts + '点で上がれる', b.pts + ' pts')], ans: b.pts >= 8 ? 1 : 0, good: S(`そう、碰碰和は鳴いても6点。${fanList(b, true)}で${b.pts}点。`, `Yes: All Pungs still gives 6. ${b.pts} in all.`), bad: S(`碰碰和は鳴いても成り立つ。${b.pts}点あるよ。`, `All Pungs survives calls: ${b.pts}.`) });
    const c = pts('456p 789s 55m 6m 7m', '8m', [['chi', '1m']]);
    Q.push({ say: S(`［123m］をチー、［456p 789s 55m 67m］。八萬で上がると？`, `Chi of 123m, then [456p 789s 55m 67m]. Win on the 8 characters?`), opts: [S(c.pts + '点', c.pts + ' pts'), S('上がれない', 'Can\'t win')], ans: c.pts >= 8 ? 0 : 1, good: S(`正解。花龍は鳴いても8点。${fanList(c, true)}で${c.pts}点。`, `Right: Mixed Straight still counts — ${c.pts}.`), bad: S(`花龍は鳴いても8点。${c.pts}点あるよ。`, `Mixed Straight survives the call: ${c.pts}.`) });
  } else {
    const a = pts('5p', '5p', [['chi', '2m'], ['pon', 'F'], ['chi', '6s'], ['pon', '9p']]);
    Q.push({ say: S(`4つ鳴いて残り1枚［5p］の単騎。ロンで上がると？`, `Four calls, one tile [5p] left. Win by ron?`), opts: [S('全求人がついて' + a.pts + '点', 'Melded Hand: ' + a.pts), S('上がれない', 'Can\'t win')], ans: a.pts >= 8 ? 0 : 1, good: S(`そう！ 全求人6点・箭刻2点…で${a.pts}点。`, `Yes! Melded Hand 6, dragon pung 2… ${a.pts}.`), bad: S(`4つ鳴いて単騎のロンは全求人6点。${a.pts}点あるよ。`, `Four calls and a single-wait ron is Melded Hand (6): ${a.pts}.`) });
    const b = pts('5p', '5p', [['chi', '2m'], ['pon', 'F'], ['chi', '6s'], ['pon', '9p']], true);
    Q.push({ say: S(`同じ手［5p］をツモで上がったら？`, `The same hand, but by tsumo?`), opts: [S(b.pts >= 8 ? b.pts + '点' : '8点に足りない', b.pts >= 8 ? b.pts + ' pts' : 'Under 8'), S(a.pts + '点', a.pts + ' pts')], ans: 0, good: S(`正解。全求人はロンだけ。ツモだと${b.pts}点。`, `Right: Melded Hand is only by ron. By tsumo: ${b.pts}.`), bad: S(`全求人はロンで上がったときだけ。ツモなら${b.pts}点。`, `Melded Hand needs a ron. By tsumo it's ${b.pts}.`) });
    const c = pts('5s', '5s', [['pon', 'P'], ['pon', 'F'], ['chi', '2p'], ['chi', '7m']]);
    Q.push({ say: S(`白と發をポン、2つチーして、残り［5s］の単騎。五索のロンで？`, `Pons of White and Green, two chis, one tile [5s] left. Ron on the 5 bamboo?`), opts: [S(c.pts + '点', c.pts + ' pts'), S('4点', '4 pts')], ans: 0, good: S(`正解！ 双箭刻6点などで${c.pts}点。`, `Right! Two Dragon Pungs (6) and more: ${c.pts}.`), bad: S(`箭刻が2つで「双箭刻」6点になる。${c.pts}点。`, `Two dragon pungs make Two Dragon Pungs (6): ${c.pts}.`) });
  }
  const show = { k1: [0, 2, 4], k2: [0, 1, 2], k3: [0, 0, 2] }[L.id];
  return Q.map((q, i) => ({ pos: Object.assign({ first: 1 }, calls[show[i]]), end: 'stop', steps: [Object.assign({ k: 'quiz' }, q)] }));
}
// ---------------------------------------------------------------- まとめ
const lessons = [];
const intro = (L, stages) => { const i = (L.intro || []).map(s => ({ k: 'info', say: s })); if (stages[0]) stages[0].steps = i.concat(stages[0].steps); return stages; };
PLAN_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'plan', title: L.title, point: L.point, stages: intro(L, planLesson(L, 1000 + k)) }));
EFF_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'eff', title: L.title, point: L.point, stages: intro(L, effLesson(L, 2000 + k)) }));
COUNT_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'count', title: L.title, point: L.point, stages: intro(L, countLesson(L, 3000 + k)) }));
WAIT_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'wait', title: L.title, point: L.point, stages: intro(L, (L.quiz ? waitCountLesson : waitLesson)(L, 4000 + k)) }));
CALL_LS.forEach(L => lessons.push({ id: L.id, kind: 'lesson', cat: 'call', title: L.title, point: L.point, stages: callLesson(L) }));
PAY_LS.forEach((L, k) => lessons.push({ id: L.id, kind: 'lesson', cat: 'pay', title: L.title, point: L.point, stages: payLesson(L, 5000 + k) }));
for (const L of lessons) console.log(L.id, L.stages.length, 'stages');
fs.writeFileSync(path.join(__dirname, '..', 'lesson-drills.js'), '/* 自動生成：node gbmj/tools/gen-lessons.js（手で直さない）。国標麻将のレッスンと練習問題（答えはエンジンで確かめたもの） */\nwindow.GBLessonDrills = ' + JSON.stringify(lessons) + ';\n');
