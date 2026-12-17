/* BIT8YTE — the sound's helper (a Worker, js/ui/audio.js keeps it). [12-17 こあ「曲を鳴らしている途中でデモ曲を切り替えると
   音がなりっぱなし」] A project's samples are converted to each chip's form (PS1 ADPCM, PCM8, BRR, the ADPCM ROMs …)
   when the worklet takes the project; for a big library that is a second or two, and the worklet's thread then stood
   still: the device played the last sound over and over. The conversion is done here instead, the results go to the
   worklet's caches (CS.SCACHE, the same keys there), and the worklet's setProject only finds them. */
'use strict';
let R = null; const sent = {};
self.onmessage = e => {
  const m = e.data;
  if (m.type === 'init') { importScripts(...m.scripts); return; }
  if (m.type !== 'prep') return;
  const out = {};
  try {
    if (!R || R.sr !== m.sr) R = new CS.Renderer(m.sr, 128);
    R.setProject(m.proj);
    // what this side has made and has not sent yet (the worklet keeps what it has had)
    for (const k in CS.SCACHE) {
      const S = sent[k] || (sent[k] = new Set()), L = [];
      for (const [key, v] of CS.SCACHE[k]) if (!S.has(key)) { S.add(key); L.push([key, v]); }
      if (S.size > 4000) S.clear();
      if (L.length) out[k] = L;
    }
  } catch (err) { console.warn('chipstudio prep', err); }
  self.postMessage({ id: m.id, c: out });
};
