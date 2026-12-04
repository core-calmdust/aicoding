/* AI worker for the added rules (八八・花合わせ・おいちょかぶ): {id, s, lv, seed} -> {id, action, scores} */
importScripts('engine.js?v=4', 'engine-v.js?v=2', 'ai-v.js?v=2');
self.onmessage = e => {
  const { id, s, lv, seed } = e.data;
  try {
    const r = s.g === 'oicho' ? self.HFVAI.oChoose(s, lv, seed) : self.HFVAI.choose(s, lv, seed);
    self.postMessage({ id, action: r.action, scores: r.scores });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
