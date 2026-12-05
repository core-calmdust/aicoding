/* Flick Links AI worker: { id, hid (hole id), x, y, lv, seed, inv } → { id, shot } (the flick it means; its hand's error is added by the page) */
importScripts('engine.js?v=22', 'holes.js?v=10');
self.onmessage = e => {
  const d = e.data || {};
  try { const h = self.GolfHoles.holes[d.hid]; self.postMessage({ id: d.id, shot: GolfEngine.think(h, d.x, d.y, d.lv, d.seed, d.inv, d.wet || 0) }); }
  catch (err) { self.postMessage({ id: d.id, err: String(err) }); }
};
