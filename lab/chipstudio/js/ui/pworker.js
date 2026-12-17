/* BIT8YTE — a helper of the preset library (js/ui/presetlib.js): it renders presets on the channel being edited and
   sends back their pictures (CS.presetRun, CS.presetPicture), so the page's thread stays free. The core is loaded in it. */
'use strict';
let P = null;
self.onmessage = e => {
  const m = e.data;
  if (m.type === 'init') { importScripts(...m.scripts); self.postMessage({ type: 'ready' }); return; }
  if (m.type === 'proj') { P = m.proj; return; }
  if (m.type === 'job') {
    let pic = null;
    try {
      const { r, secs } = CS.presetRun(P, m.ch, m.p, m.vel, m.sr), N = Math.round(secs * m.sr), o = new Float32Array(N);
      for (let i = 0; i < N; i += 512) r.render(o, Math.min(512, N - i), i);
      if (r.free) r.free();
      pic = CS.presetPicture(o, m.sr, m.p, secs);
    } catch (x) { self.postMessage({ type: 'pic', id: m.id, err: String(x && x.message || x) }); return; }
    self.postMessage({ type: 'pic', id: m.id, pic }, [pic.pk.buffer, pic.rm.buffer, pic.sc.buffer]);
  }
};
