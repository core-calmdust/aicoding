/* ダイヤモンドゲーム — AI worker. Messages: { id, cmd: 'think', s: engine state (toJSON), lv, ms? } → { id, m, v, d }
   { id, cmd: 'solve', s, si, t: target holes, max } → { id, n, line } (the puzzles' exact solver). */
importScripts('engine.js?v=2');
const E = self.DiamondEngine;
onmessage = e => {
  const q = e.data, s = E.fromJSON(q.s);
  try {
    if (q.cmd === 'solve') { const r = E.solveExact(s, q.si || 0, q.t, q.max || 10); postMessage({ id: q.id, n: r.n, line: r.line ? r.line.map(m => ({ f: m.f, t: m.t, path: m.path, j: m.j })) : null }); return; }
    const r = E.think(s, q.lv || 10, q.ms ? { ms: q.ms } : {});
    postMessage({ id: q.id, m: r && { f: r.m.f, t: r.m.t, path: r.m.path, j: r.m.j, sw: r.m.sw }, v: r ? r.v : 0, d: r ? r.d : 0 });
  } catch (err) { postMessage({ id: q.id, err: String(err) }); }
};
