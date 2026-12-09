/* カーリングリバーシ — the AI's thinking off the page's thread */
importScripts('engine.js?v=14');
onmessage = e => {
  const m = e.data, b = Int8Array.from(m.b);
  const r = ICE.think(b, m.p, m.lv, m.seed, m.left, m.rules);
  postMessage({ id: m.id, res: { th: r.th, shot: r.shot, v: r.v } });
};
