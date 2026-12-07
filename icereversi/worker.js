/* 氷上リバーシ — the AI's thinking off the page's thread */
importScripts('engine.js?v=1');
onmessage = e => {
  const m = e.data, b = Int8Array.from(m.b);
  let res;
  if (m.kind === 'pick') res = { q: ICE.pickFor(b, m.p, m.lv) };
  else { const r = ICE.think(b, m.p, m.lv, m.seed, m.tr); res = { th: r.th, shot: r.shot, v: r.v }; }
  postMessage({ id: m.id, res });
};
