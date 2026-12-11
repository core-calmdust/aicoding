/* ドミノ — the AI off the page's thread (domino/ai.js chooseAsync / rankAsync). Messages: { id, op: 'choose' | 'rank', G, args } →
   { id, r } (r: the move, or the ranked candidates) or { id, err } */
importScripts('engine.js?v=1', 'ai.js?v=3', 'mexican.js?v=1', 'mexai.js?v=1');
self.onmessage = e => {
  const { id, op, G, args } = e.data;
  try {
    const AI = G && G.mex ? self.MexAI : self.DominoAI;
    const r = op === 'choose' ? AI.choose(G, args[0], Math.random, args[1]) : AI.rank(G, args[0]);
    self.postMessage({ id, r: op === 'choose' ? r : r.map(x => ({ m: x.m, v: x.v, n: x.n })) });
  } catch (err) { self.postMessage({ id, err: String(err && err.message || err) }); }
};
