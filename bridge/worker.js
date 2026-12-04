/* コントラクトブリッジ — the thinking worker (bridge/worker.js): the computer players' cards, the coach's sampling and the
   duplicate "other table". Messages: { id, job, S, p, lv, o } → { id, r }. */
importScripts('engine.js?v=1', 'dds.js?v=1', 'bidsys.js?v=1', 'ai.js?v=1');
const AI = self.BAI, BR = self.BR, BS = self.BS;
onmessage = e => {
  const { id, job, S, p, lv, o } = e.data;
  let r = null;
  try {
    if (job === 'decide') r = AI.decide(S, p, lv, Math.random);
    else if (job === 'eval') { const x = AI.evalCards(S, p, Object.assign({ n: 16, ms: 1200 }, o || {})); r = { list: x.map(y => ({ c: y.c, make: y.make, more: y.more, n: y.n, grp: y.grp })), worlds: x.worlds }; }
    else if (job === 'other') {
      // the same deal at the other table: the computer in all four seats (at most Lv.12 so it does not take long)
      const T = BR.newBoard(o.hands, o.dealer, o.vul, o.no), L = Math.min(o.lv || 10, 12);
      while (T.phase === 'auction') BR.call(T, T.turn, BS.choose(T, T.turn, L).c);
      while (T.phase === 'play') BR.play(T, T.turn, AI.decide(T, T.turn, L));
      r = { contract: T.contract, won: T.won, ns: BR.dupScoreNS(T), calls: T.calls };
    }
  } catch (err) { r = { err: String(err && err.stack || err) }; }
  postMessage({ id, r });
};
