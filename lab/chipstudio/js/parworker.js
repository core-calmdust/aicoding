/* BIT8YTE — a helper of the parallel playback (js/core/par.js; js/ui/audio.js keeps a few of them). It holds a renderer
   of its own (ParPart) and renders its share of the song a little ahead into its ring in the shared memory, as far as
   the worklet's horizon allows, then sleeps until the horizon moves (Atomics.waitAsync) or a change comes. The page
   sends the changes' bodies (the project, the song, a play, converted samples); the worklet stamps each with its block. */
'use strict';
let P = null, ctl = null, busy = false, waiting = false, again = false;
const C_H = 1, WA = typeof Atomics.waitAsync === 'function';
function fail(err) { self.postMessage({ type: 'err', msg: String((err && (err.stack || err.message)) || err) }); }
function run() {
  if (busy) { again = true; return; }
  busy = true; let st = 'idle';
  try { do { again = false; st = P.pump(); } while (again); } catch (err) { busy = false; fail(err); return; }
  busy = false;
  if (st === 'full') sleep();   // ('idle': nothing to play; 'pay': a body on its way — a message wakes it)
}
// until the worklet moves the horizon on (or a moment passes: a browser without Atomics.waitAsync)
function sleep() {
  if (waiting) return; waiting = true;
  const h = Atomics.load(ctl, C_H), wake = () => { waiting = false; run(); };
  if (WA) { const r = Atomics.waitAsync(ctl, C_H, h, 1000); if (r.async) r.value.then(wake); else setTimeout(wake, 0); }
  else setTimeout(wake, 2);
}
self.onmessage = e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      importScripts(...m.scripts);
      P = new CS.ParPart(m.sr, m.idx, m.sab); ctl = CS.parCtl(m.sab);
      m.port.onmessage = ev => { P.stamp(ev.data); run(); };
      P.onSt = d => m.port.postMessage(d);
      self.postMessage({ type: 'ready', wasm: !!P.r.w });
    } else if (m.type === 'boot') {   // what the page has sent so far (the pool joined later): applied as it is
      for (const d of m.list) P.apply(d, { now: true });
    } else if (m.type === 'pay') { P.pay(m.pid, m.m); run(); }
  } catch (err) { fail(err); }
};
