/* BIT8YTE — a helper of the WAV export (App.wavJob): it renders its share of the song (CS.wav.part: a stack's units, or
   the whole of a single machine) and hands the blocks back; the page mixes them (CS.wav.mix) into the same bytes the
   one-thread export writes. */
'use strict';
self.onmessage = e => {
  const m = e.data;
  try {
    const t0 = performance.now(); importScripts(...m.scripts);
    // the samples the page has converted already (CS.SCACHE, as the worklet gets them)
    if (m.cache) { const S = CS.SCACHE; for (const k in m.cache) { const M = S && S[k]; if (M) for (const [key, v] of m.cache[k]) if (!M.has(key)) M.set(key, v); } }
    const t1 = performance.now();
    const r = CS.wav.part(m.proj, m.song, m.o, m.own, m.first), tr = [];
    (function walk(x) {   // the sample buffers go back without a copy
      if (!x || typeof x !== 'object') return;
      if (ArrayBuffer.isView(x)) { if (!tr.includes(x.buffer)) tr.push(x.buffer); return; }
      for (const k in x) walk(x[k]);
    })(r);
    self.postMessage({ type: 'done', r, ms: [Math.round(t1 - t0), Math.round(performance.now() - t1)] }, tr);   // (ms: loading, rendering)
  } catch (err) { self.postMessage({ type: 'err', msg: String((err && (err.stack || err.message)) || err) }); }
};
