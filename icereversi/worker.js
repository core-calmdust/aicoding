/* カーリングリバーシ — the AI's thinking off the page's thread */
importScripts('engine.js?v=29');
onmessage = e => {
  const m = e.data, b = Int8Array.from(m.b), o = m.o ? Object.assign({}, m.o, { crack: m.o.crack ? Uint8Array.from(m.o.crack) : null, frz: m.o.frz ? Uint8Array.from(m.o.frz) : null }) : undefined;
  const r = ICE.think(b, m.p, m.lv, m.seed, m.left, m.rules, o);
  postMessage({ id: m.id, res: { th: r.th, shot: r.shot, v: r.v } });
};
