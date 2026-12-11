/* プリズマティカ — the hint, worked out off the page's thread (the search can take a few seconds on a phone in the big boxes).
   in: { id, J, shots [{p, outs, lost}], marks [codes], seed } · out: { id, h } */
self.onmessage = e => {
  const d = e.data;
  if (!self.NeonMirrorEngine) importScripts('engine.js?v=' + (d.v || 1));
  let h = null; try { h = NeonMirrorEngine.hint(NeonMirrorEngine.parse(d.J), d.shots, d.marks, d.seed); } catch (er) { h = null; }
  self.postMessage({ id: d.id, h });
};
