// 国標麻将レッスンの検査（番の狙い方 plan・手の進め方 eff の追加分）。lesson-quality.js から呼ぶ。
// 2026-11 の講評で見つかった誤りを機械で拾う：
//  A 出題の14枚がもう和了形（どの形でも GB.shanten === -1）
//  B 目標までの距離を ai.js と別に数え直す（五門斉は5種類に組を1つずつ／七対／組合龍、1色の番は使えない牌の枚数が下限）。
//    聴牌・一向聴の問題は、ツモと打牌をたどって和了形まで数える（答えが唯一で、文の向聴数と合う）
//  D 七対：番の狙い方は、ほかの打牌で七対（や組合龍など）が目標と同じかもっと近くなる局面を出さない。
//    手の進め方は、七対などで数えると近さが変わる打牌がある局面を出さない
//  E 手の進め方の聴牌は、ツモで8点に届く待ちがあること。ロンで8点に届かない待ちがあれば本文でそう言う
//  F 「早く進めるだけなら［X］」「［X］の方が受け入れは多い」は、X が答えより本当に速い（向聴数か受け入れ）。
//    理由の文で名指しした組（［2p 3p 4p］の順子・雀頭の［6s 6s］など）にその牌が入っていて、手にあること。
//    1問の中で同じ文（牌の名前だけ違う）が4つ以上ない。「N枚に遠のく」「N from ready」の言い方をしない。聴牌で「手が進む牌」と言わない。
//    答えのあとの待ち（「待ちは［..］」）がエンジンの待ちと同じ。「両面を残した」「［a b］の両面」が答えのあとに本当にある。
//    七対のレッスンの導入で「同じ牌4枚は対子2組」を言う。手の進め方の正解の文の2文目が、続く問題で同じ形にならない。
//  E2（第2回講評）すべての打牌の聴牌を点で見る：答えが聴牌でないのに、答えでない打牌でロン8点以上の聴牌になる／答えが聴牌で、答えでない打牌の
//    ロン8点以上の残り枚数か期待値（残り×(点+24)）が答え以上 → NG。答えでない聴牌を「ロンN点どまり」「ロン8点以上の待ちはN枚」と言うなら数が合う。
//  D2（第3回）七対の答えは全部の形の向聴数・受け入れでも負けない。理由文の比べは牌も組の名前も X にして4回以上同じなら NG。
//  T1（第5回）番の狙い方の正解の文の「比べる型」（F・A・B・8点に届かない聴牌・E・速さ）が続けて同じにならない、同じ型は2問まで。
//  G 七対以外で4枚そろいの手（暗槓が上）を出さない。「戻って」「（あと［」と英語の「… Chow chow」「leaves … away」「puts you back」「no longer help」（1枚）を使わない。
module.exports = function (LS, ng, U) {
  const { P, NM, counts, famDist, spd, SHJ } = U;
  const GB = global.GB, MJ = global.MJ, GBFan = global.GBFan, GBAI = require('../ai.js');
  const KIND = t => t < 27 ? (t / 9 | 0) : t <= 30 ? 3 : 4, KR = [[0, 9], [9, 18], [18, 27], [27, 31], [31, 34]];
  const tilesOf = c => { const ts = []; c.forEach((n, t) => { for (let j = 0; j < n; j++) ts.push(t); }); return ts; };
  // ------------------------------------------------ 和了形の判定（番ごと）と、ツモ・打牌をたどった本当の距離
  const FAM = { hys: /^hys\d$/, qys: /^qys\d$/, pph: /^pph$/, wmq: /^wmq$/, sstx: /^sstx/, hl: /^hl\d/, ql: /^ql\d/, qd: /^qd$/, sbg: /^sbg/, ysbg: /^ysbg/, dyw: /^dyw$/ };
  const std = c => MJ.shantenNormal(c, 0) === -1;
  function complete(key, c) {
    const ts = []; c.forEach((n, t) => { if (n) ts.push(t); });
    if (key === 'hys') return new Set(ts.filter(t => t < 27).map(t => t / 9 | 0)).size === 1 && ts.some(t => t >= 27) && std(c);
    if (key === 'qys') return ts.every(t => t < 27) && new Set(ts.map(t => t / 9 | 0)).size === 1 && std(c);
    if (key === 'dyw') return ts.every(t => t < 27 && t % 9 >= 5) && std(c);
    if (key === 'pph') { let A = 0, B = 0; for (const n of c) { if (n === 3) A++; else if (n === 2) B++; else if (n) return false; } return A === 4 && B === 1; }
    if (key === 'qd') return GB.shantenPairs(c) === -1;
    if (key === 'wmq') return new Set(ts.map(KIND)).size === 5 && GB.shanten(c, 0) === -1;
    return GBAI.PLANS.filter(p => FAM[key].test(p.id)).some(p => { const r = c.slice(); for (const b of p.req) for (const t of [b, b + 1, b + 2]) { if (!r[t]) return false; r[t]--; } return GB.shantenSets(r, 1) === -1; });
  }
  const memo = new Map();
  function dist(key, c, cap) {   // 13枚 → 聴牌まで何枚（cap を超えたら cap+1）
    const k = key + c.join('') + '|' + cap; if (memo.has(k)) return memo.get(k);
    let res = cap + 1;
    for (let w = 0; w < 34 && res > 0; w++) { if (c[w] >= 4) continue; c[w]++; if (complete(key, c)) res = 0; c[w]--; }
    if (res > 0 && cap >= 1) outer: for (let x = 0; x < 34; x++) { if (c[x] >= 4) continue; c[x]++; for (let y = 0; y < 34; y++) { if (!c[y] || y === x) continue; c[y]--; const d = dist(key, c, Math.min(cap - 1, res - 2)); c[y]++; if (d + 1 < res) res = d + 1; if (res === 1) { c[x]--; break outer; } } c[x]--; }
    if (memo.size > 200000) memo.clear();
    memo.set(k, res); return res;
  }
  // 五門斉の距離を別に数える（5種類に面子か雀頭を1つずつ・七対で5種類・組合龍＋風と三元）：B の誤りを2つ以上の向聴でも拾う
  function wmqDist(c) {
    const cost = (g) => { const need = {}; for (const t of g) need[t] = (need[t] || 0) + 1; let m = 0; for (const t in need) m += Math.max(0, need[t] - c[t]); return m; };
    const mins = KR.map(([a, b], k) => { let s = 9, p = 9; for (let t = a; t < b; t++) { s = Math.min(s, cost([t, t, t])); p = Math.min(p, cost([t, t])); if (k < 3 && t % 9 <= 6) s = Math.min(s, cost([t, t + 1, t + 2])); } return { s, p }; });
    let best = 99; for (let k = 0; k < 5; k++) { let v = mins[k].p; for (let j = 0; j < 5; j++) if (j !== k) v += mins[j].s; best = Math.min(best, v); }
    let dp = new Map([['0|0', 0]]);
    for (let t = 0; t < 34; t++) { const nd = new Map(); for (const [kk, v] of dp) { const [p, m] = kk.split('|').map(Number); for (let q = 0; q <= 2 && p + q <= 7; q++) { const key = (p + q) + '|' + (q ? m | (1 << KIND(t)) : m), val = v + Math.max(0, 2 * q - c[t]); if (!nd.has(key) || nd.get(key) > val) nd.set(key, val); } } dp = nd; }
    best = Math.min(best, dp.get('7|31') ?? 99);
    const wd = Math.min(mins[3].s + mins[4].p, mins[3].p + mins[4].s);
    for (const kt of GBFan.KN_TILES) best = Math.min(best, kt.filter(t => !c[t]).length + wd);
    return best - 1;
  }
  const lowerFlush = (key, c) => {   // 1色の番：13枚の手で使えない牌の枚数が距離の下限
    if (key === 'dyw') return c.reduce((a, n, t) => a + (t < 27 && t % 9 >= 5 ? 0 : n), 0);
    let m = 99; for (let s = 0; s < 3; s++) m = Math.min(m, c.reduce((a, n, t) => a + ((t < 27 && (t / 9 | 0) === s) || (key === 'hys' && t >= 27) ? 0 : n), 0)); return m;
  };
  const waitsOf = c13 => { const ts = tilesOf(c13); return GBFan.waits(ts, 0).filter(w => c13[w] < 4).map(w => ({ w, ron: GBFan.calc({ melds: [], hand: ts, win: w, tsumo: false, flowers: 0, seat: 0, round: 0 }), tsumo: GBFan.calc({ melds: [], hand: ts, win: w, tsumo: true, flowers: 0, seat: 0, round: 0 }) })); };
  const g8 = c13 => { if (GB.shanten(c13, 0) !== 0) return null; let r = 0, ev = 0, rmx = 0; for (const w of waitsOf(c13)) { const left = 4 - c13[w.w]; const p = w.ron.ok ? w.ron.pts : 0; rmx = Math.max(rmx, p); if (p >= 8) { r += left; ev += left * (p + 24); } } return { r, ev, rmx }; };
  const tilesIn = s => { const m = s.match(/待ちは((?:［[^］]+］)+)/); return m ? P(m[1].replace(/[［］]/g, ' ')).sort((a, b) => a - b).join() : null; };
  const norm = s => s.replace(/［[^］]*］/g, 'X').replace(/\d+/g, 'N').replace(/[一二三四]向聴|聴牌/g, 'K');
  for (const L of LS) {
    if (L.cat !== 'plan' && L.cat !== 'eff') continue;
    if (L.cat === 'plan' && L.stages[0].steps.find(x => x.k === 'task').th === 'qd' && !L.stages[0].steps.some(x => x.k === 'info' && /同じ牌4枚/.test(x.say.ja) && /2組/.test(x.say.ja))) ng(L.id, 0, 'D seven pairs intro must say four of a kind = two pairs');
    let prevHead = '', prevCmp = '', cmpN = {};
    // 比べる型（第5回）：番の狙い方は、正解の文の比べ方が続けて同じにならず、同じ型は2問まで（七対の A・B は1問）
    const cmpOf = g => /が進む牌は［/.test(g) ? 'F' : /4面子1雀頭の聴牌（待ち/.test(g) ? 'A' : /4枚は対子2組に数える/.test(g) ? 'B' : /どまりなの|で8点に届かないの|待ちは全部自分の手/.test(g) ? 'cheap' : /ロン8点以上の待ちは\d+枚だけ/.test(g) ? 'E' : /受け入れは多い|で早いけど|4面子1雀頭で進めるなら|面子を作る(手|なら)|ふつうの形で/.test(g) ? 'fast' : '';
    L.stages.forEach((st, i) => {
      const x = st.steps.find(s => s.k === 'task'); if (!x || !x.ok || !x.ok.d) return;
      const h = P(st.pos.me), c = counts(h), ans = P(x.ok.d), types = [...new Set(h)], wrong = types.filter(t => !ans.includes(t)), a0 = ans[0];
      if (h.length !== 14) return;
      if (L.cat === 'plan') { const k = cmpOf(x.good.ja); if (k) { if (k === prevCmp) ng(L.id, i, 'T1 the same comparison type twice in a row: ' + k); cmpN[k] = (cmpN[k] || 0) + 1; if (cmpN[k] > (k === 'A' || k === 'B' ? 1 : 2)) ng(L.id, i, 'T1 comparison type used too often: ' + k); } prevCmp = k; }
      // A
      if (GB.shanten(c, 0) < 0) ng(L.id, i, 'A the 14 tiles are already a winning hand');
      // G
      if (!(L.cat === 'plan' && x.th === 'qd') && c.some(n => n === 4)) ng(L.id, i, 'G four of a kind outside Seven Pairs (a concealed kong is better)');
      for (const o of [x.good, x.bad, x.say, ...Object.values(x.why || {})]) { if (/戻って|（あと［/.test(o.ja)) ng(L.id, i, 'G wording: ' + (o.ja.match(/戻って|（あと［/) || [])[0]);
        if (/(Chow|Chows|Straight|Flush|Pungs|Types|Four|Pairs) chow\b|\bleaves [A-Z][\w ]+ (one|two|three) away|puts you back|\b(\[[^\]]+\]) no longer help\b/.test(o.en)) ng(L.id, i, 'G English: ' + o.en.slice(0, 70)); }
      // E2
      { const G8 = {}; for (const t of types) { c[t]--; G8[t] = g8(c); c[t]++; }
        const ag = ans.map(t => G8[t]), aR = ag.every(Boolean) ? Math.min(...ag.map(g => g.r)) : null, aEV = aR === null ? 0 : Math.min(...ag.map(g => g.ev));
        if (aR === null) for (const t of wrong) { const g = G8[t]; if (g && g.r === 0) { c[t]--; const tm = Math.max(0, ...waitsOf(c).map(w => w.tsumo.ok ? w.tsumo.pts : 0)); c[t]++; if (tm >= 16) ng(L.id, i, 'E2 cutting ' + NM(t) + ' gives a ready hand worth ' + tm + ' by tsumo, but the answer is not ready'); } }
        for (const t of wrong) { const g = G8[t]; if (!g || g.r === 0) continue; if (aR === null || g.r >= aR || g.ev >= aEV) ng(L.id, i, 'E2 cutting ' + NM(t) + ' gives a ron-8 ready hand (' + g.r + ' tiles) as good as the answer'); }
        for (const [tn, w] of Object.entries(x.why || {})) { const g = G8[P(tn)[0]], m = w.ja.match(/ロン(\d+)点どまり/), m2 = w.ja.match(/ロン8点以上の待ちは(\d+)枚/);
          if (m && (!g || g.r !== 0 || g.rmx !== +m[1])) ng(L.id, i, 'E2 reason for ' + tn + ': ron points');
          if (m2 && (!g || g.r !== +m2[1])) ng(L.id, i, 'E2 reason for ' + tn + ': ron-8 tiles'); } }
      // 文の言い方
      const texts = [x.good, x.bad, x.say, ...Object.values(x.why || {})];
      for (const o of texts) { if (/枚に遠のく/.test(o.ja)) ng(L.id, i, 'F wording: 「N枚に遠のく」'); if (/\d from ready/.test(o.en)) ng(L.id, i, 'F wording: "N from ready"'); }
      const nrm = {}; for (const [tn, w] of Object.entries(x.why || {})) { const k = w.ja.replace(/［[^］]*］/g, 'X').replace(/\d+/g, 'N'); nrm[k] = (nrm[k] || 0) + 1; }   // 牌も組の名前も X にして比べる
      if (Object.values(nrm).some(n => n >= 4)) ng(L.id, i, 'F the same reason sentence 4+ times in one problem');
      // 名指しした組が手にあって、その牌が入っている
      for (const [tn, w] of Object.entries(x.why || {})) {
        const t = P(tn)[0], m = w.ja.match(/^［[^］]+］は[^［。]*?(［[^］]+］)の(刻子|順子|両面|辺張|嵌張|対子|牌)/) || w.ja.match(/^［[^］]+］は(?:雀頭の)(［[^］]+］)/);
        if (!m) continue;
        const g = P(m[1].replace(/[［］]/g, ' ')), miss = (w.ja.match(/（あと(［[^］]+］)）/) || w.ja.match(/（(［[^］]+］)が来れば完成）/) || [])[1], ms = miss ? P(miss.replace(/[［］]/g, ' ')) : [];
        if (!g.includes(t)) ng(L.id, i, 'F reason for ' + tn + ' names a set without the tile');
        const need = counts(g); for (const u of ms) need[u]--; if (need.some((n, u) => n > c[u])) ng(L.id, i, 'F reason for ' + tn + ' names a set not in the hand');
      }
      const after = t => { c[t]--; const r = t; return r; }, back = t => { c[t]++; };
      if (L.cat === 'plan') {
        const key = x.th;
        const dA = (() => { c[a0]--; const d = famDist(key, c); c[a0]++; return d; })();
        const qdA = (() => { c[a0]--; const q = GB.shantenPairs(c); c[a0]++; return q; })();
        // B：ほかの数え方で数え直す
        for (const t of types) { c[t]--; const d = famDist(key, c);
          if (key === 'wmq' && wmqDist(c) !== d) ng(L.id, i, 'B All Types distance after ' + NM(t) + ': ai ' + d + ' exact ' + wmqDist(c));
          if ((key === 'hys' || key === 'qys' || key === 'dyw') && d < lowerFlush(key, c)) ng(L.id, i, 'B flush distance after ' + NM(t) + ' below the off-suit count');
          if (dA <= 1 && !(d === dA && !ans.includes(t))) { const cap = dA + (ans.includes(t) ? 0 : 1), e = dist(key, c, cap); if (ans.includes(t) ? e !== dA : e <= dA) ng(L.id, i, 'B exact distance after ' + NM(t) + ': ' + e + ' (answer ' + dA + ')'); else if (!ans.includes(t) && d === dA + 1 && e !== d) ng(L.id, i, 'B exact distance after ' + NM(t) + ' ' + e + ' vs text ' + d); }
          // D
          if (key !== 'qd' && GB.shantenPairs(c) <= dA && (key !== 'pph' || (!ans.includes(t) && GB.shantenPairs(c) < qdA))) ng(L.id, i, 'D seven pairs as close as the target after ' + NM(t));   // 碰碰和は、答えも七対を同じだけ残すならよい
          if (Math.min(GB.shantenKnittedStraight(c, 0), GB.shantenKnittedHonors(c), MJ.shantenKokushi(c)) <= dA) ng(L.id, i, 'D a special hand as close as the target after ' + NM(t));
          c[t]++; }
        // D2：七対の答えは、全部の形（4面子1雀頭と七対の向聴数と受け入れ）でも答えより良い打牌がない（第3回講評 R1）。聴牌どうしは E2（ロン8点の残り）で比べる
        if (key === 'qd') { const sp2 = t => { c[t]--; const r = spd(c, false); c[t]++; return r; }, a2 = sp2(a0); for (const t of wrong) { const q = sp2(t); if (!(q[0] === 0 && a2[0] === 0) && (q[0] < a2[0] || (q[0] === a2[0] && q[1] > a2[1]))) ng(L.id, i, 'D2 seven pairs answer loses to ' + NM(t) + ' counting every hand shape'); } }
        // F：「早く進める」の牌は本当に速い
        const sp = t => { c[t]--; const r = spd(c, key === 'qd'); c[t]++; return r; }, sA = sp(a0), faster = t => { const s = sp(t); return s[0] < sA[0] || (s[0] === sA[0] && s[1] > sA[1]); };
        const gm = x.good.ja.match(/［([^］]+)］(?:なら|の方が受け入れは多い|だけど)/); if (gm && /早|受け入れ|4面子1雀頭で進めるなら/.test(x.good.ja) && !faster(P(gm[1])[0])) ng(L.id, i, 'F good text calls ' + gm[1] + ' faster but it is not');
        const nm = x.good.ja.match(/受け入れは多い（(\d+)枚と(\d+)枚）/); if (nm && gm && (+nm[1] !== sp(P(gm[1])[0])[1] || +nm[2] !== sA[1])) ng(L.id, i, 'F acceptance numbers in good text');
        for (const [tn, w] of Object.entries(x.why || {})) if (/早く進める|受け入れはこれを切る方が多い|受け入れだけなら|切るのが早い/.test(w.ja) && !faster(P(tn)[0])) ng(L.id, i, 'F reason calls ' + tn + ' fast but it is not');
        // 聴牌の待ち
        if (dA === 0 && key === 'qd' && ans.length > 1) { const m = x.good.ja.match(/単騎待ち（残り(\d+)枚）/); for (const t of ans) { c[t]--; const ws = waitsOf(c); c[t]++; if (ws.length !== 1 || (m && 4 - c[ws[0].w] + (ws[0].w === t ? 1 : 0) !== +m[1] && ws.reduce((a, w) => a + 4 - c[w.w], 0) !== +m[1])) ng(L.id, i, 'F seven pairs: cutting ' + NM(t) + ' does not leave the single wait the text says'); } }
        if (dA === 0 && ans.length === 1) { c[a0]--; const ws = waitsOf(c); c[a0]++;
          const said = tilesIn(x.good.ja), real = ws.map(w => w.w).sort((a, b) => a - b).join();
          if (said !== null && said !== real) ng(L.id, i, 'F waits in good text ' + said + ' engine ' + real);
          const fanId = { hys: 50, qys: 22, pph: 49, wmq: 52, sstx: 41, hl: 39, ql: 28, qd: 19, sbg: 51, ysbg: 30, dyw: 36 }[key];
          const good = ws.filter(w => w.ron.ok && w.ron.pts >= 8 && w.ron.fans.some(f => f.id === fanId));
          if (!good.length) ng(L.id, i, 'E no wait reaches 8 with the target fan');
          if (good.length < ws.length && !/上がれるのは/.test(x.good.ja)) ng(L.id, i, 'E some waits miss the fan or 8, but the text does not say so'); }
        if (dA === 0 && /手が進む牌/.test(x.good.ja)) ng(L.id, i, 'F ready but says 手が進む牌');
        if (dA >= 1) { c[a0]--; const gA = g8(c); c[a0]++; if (gA && gA.r > 0 && !/聴牌/.test(x.good.ja)) ng(L.id, i, 'S1 the answer leaves a ron-8 ready hand, but the text does not say 聴牌'); }
      } else {
        // D：七対などで数えると近さが変わる打牌
        for (const t of types) { c[t]--; if (GB.shanten(c, 0) < MJ.shantenNormal(c, 0)) ng(L.id, i, 'D another hand shape is closer after ' + NM(t)); c[t]++; }
        c[a0]--; const sh = MJ.shantenNormal(c, 0);
        if (sh === 0) { const ws = waitsOf(c);
          if (!ws.some(w => w.tsumo.ok && w.tsumo.pts >= 8)) ng(L.id, i, 'E ready hand that can never reach 8');
          if (ws.some(w => !w.ron.ok || w.ron.pts < 8) && !/ロン/.test(x.good.ja)) ng(L.id, i, 'E some waits are under 8 by ron, but the text does not say so');
          const said = tilesIn(x.good.ja); if (said !== null && said !== ws.map(w => w.w).sort((a, b) => a - b).join()) ng(L.id, i, 'F waits in good text');
          if (/手が進む牌/.test(x.good.ja)) ng(L.id, i, 'F ready but says 手が進む牌'); }
        // 「［a b］の両面を残した」は答えのあとに本当にある
        if (L.id === 'e3') for (const m of x.good.ja.matchAll(/［([^ ］]+) ([^ ］]+)］の両面/g)) { const a = P(m[1])[0], b = P(m[2])[0]; if (!(b === a + 1 && a < 27 && (a / 9 | 0) === (b / 9 | 0) && a % 9 >= 1 && a % 9 <= 6 && c[a] && c[b])) ng(L.id, i, 'F open wait ' + m[0] + ' is not in the hand after the answer'); }
        c[a0]++;
        const head = norm(x.good.ja.split(/[ 　]/).slice(1).join(' ').split('。')[0]); if (head === prevHead) ng(L.id, i, 'F the same second sentence as the previous problem'); prevHead = head;
      }
    });
  }
};
