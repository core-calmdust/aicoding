/* チャトラジ — AI worker. { id, cmd: 'think', s: engine state (toJSON), lv, ms? } → { id, plan: [{ f, t, d, pr }], v } */
importScripts('engine.js?v=1');
const E = self.ChaturajiEngine;
onmessage = e => {
  const q = e.data;
  try { const s = E.fromJSON(q.s), r = E.think(s, q.lv || 5, q.ms ? { ms: q.ms } : {}); postMessage({ id: q.id, plan: r ? r.plan.map(m => ({ f: m.f, t: m.t, d: m.d, pr: m.pr | 0 })) : [], v: r ? r.v : 0 }); }
  catch (err) { postMessage({ id: q.id, plan: [], err: String(err) }); }
};
