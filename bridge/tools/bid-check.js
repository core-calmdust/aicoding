// the bidding system on random deals: node bridge/tools/bid-check.js [deals] [seed]
// every auction ends, every call is legal, the contracts are spread sensibly; double-dummy: how far the final contract's
// score is from the best contract North–South / East–West could reach (a rough quality number)
const BR = require('../engine.js'), BS = require('../bidsys.js'), DDS = require('../dds.js');
const N = +process.argv[2] || 200, rng = BR.rng32(+process.argv[3] || 5);
const cnt = {}; let passout = 0, loss = 0, nDD = 0, bad = 0, long = 0, slams = 0, games = 0, parts = 0;
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + 13));
  const S = BR.newBoard(hands, i % 4, [false, false], i + 1);
  let guard = 0;
  while (S.phase === 'auction' && guard++ < 60) { const r = BS.choose(S, S.turn, 20); try { BR.call(S, S.turn, r.c); } catch (e) { bad++; console.log('ILLEGAL', e.message, S.calls.map(x => BR.callName(x.c)).join(' ')); break; } }
  if (guard >= 60) { long++; continue; }
  // every call explains without error
  S.calls.forEach((x, j) => BS.explain(S.calls, j));
  if (!S.contract) { passout++; continue; }
  const ct = S.contract, k = BR.contractName(ct); cnt[ct.level + BR.SYM[ct.strain]] = (cnt[ct.level + BR.SYM[ct.strain]] || 0) + 1;
  if (ct.level >= 6) slams++; else if (BR.contractPts(ct.level, ct.strain, 0) >= 100) games++; else parts++;
  if (i < 25) console.log(S.calls.map(x => BR.callName(x.c)).join(' '), '→', k, BR.SEATL[ct.decl], '| N', BS.feat(hands[2]).hcp, 'S', BS.feat(hands[0]).hcp);
  if (i < +process.argv[4] || 0) {
    // DD tricks of the contract vs the best making contract of the declaring side
    const tbl = DDS.table(hands); nDD++;
    const tk = tbl[ct.strain][ct.decl];
    const S2 = Object.assign({}, S, { won: [0, 0] }); S2.won[ct.decl & 1] = tk;
    const got = BR.dupScoreNS(S2) * (ct.decl & 1 ? -1 : 1);
    let best = -9999;
    for (let st = 0; st < 5; st++) for (const dc of [ct.decl, BR.partner(ct.decl)]) { const t = tbl[st][dc]; for (let lv = 1; lv <= 7; lv++) { if (t < lv + 6) break; const sc = BR.scoreParts({ level: lv, strain: st, dbl: 0 }, t, false).total; if (sc > best) best = sc; } }
    loss += Math.max(0, best - got);
  }
}
console.log('deals', N, 'passed out', passout, 'illegal', bad, 'runaway', long, 'slams', slams, 'games', games, 'parts', parts);
console.log(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 20).map(x => x.join(':')).join(' '));
if (nDD) console.log('DD: average loss vs the best making contract', (loss / nDD).toFixed(0), 'points over', nDD);
console.log('time', Date.now() - t0, 'ms');
