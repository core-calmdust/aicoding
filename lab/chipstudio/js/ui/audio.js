/* BIT8YTE — the page's side of the sound: one AudioContext and the worklet (worklet.js with the core loaded
   before it). Everything else talks to it through Audio.* . The context is made on the first tap / key (browsers start
   sound only inside a gesture) and suspended while the tab is hidden. */
(function () {
'use strict';
const V = window.CS_V || 1;
const CORE = ['js/core/blip.js', 'js/core/apu.js', 'js/core/vrc6.js', 'js/core/vrc7.js', 'js/core/fds.js', 'js/core/mmc5.js', 'js/core/n163.js', 'js/core/s5b.js', 'js/core/gb.js', 'js/core/pce.js', 'js/core/msx.js', 'js/core/fm4.js', 'js/core/sn76489.js', 'js/core/pcm.js', 'js/core/md.js', 'js/core/opn.js', 'js/core/x68k.js', 'js/core/sid.js', 'js/core/spc.js', 'js/core/paula.js', 'js/core/bubble.js', 'js/core/psx.js', 'js/core/engine.js', 'js/core/b8core.js', 'js/core/wasm.js', 'js/core/render.js', 'js/worklet.js'];
const Audio = {
  ctx: null, node: null, ready: null, onPos: null, onEnd: null, queue: [], last: null,
  /* quiet: made ahead of any gesture (the page's load): the context waits suspended while the worklet loads and takes
     the project (its samples converted before the first play asks for them); a gesture's init() then only resumes it */
  init(quiet) {
    if (this.ready) { if (!quiet) this.resume(); return this.ready; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return (this.ready = Promise.resolve(false));
    this.ctx = new AC({ latencyHint: 'interactive' });
    if (!quiet && this.ctx.state !== 'running') this.ctx.resume();
    if (!this.ctx.audioWorklet) return (this.ready = Promise.resolve(false));
    let p = Promise.resolve();
    for (const f of CORE) p = p.then(() => this.ctx.audioWorklet.addModule(f + '?v=' + V));
    this.ready = p.then(() => {
      const node = new AudioWorkletNode(this.ctx, 'chip-studio', { outputChannelCount: [2] });
      node.connect(this.ctx.destination);
      node.port.onmessage = e => { const d = e.data; if (d.type === 'pos') { this.last = d; if (this.onPos) this.onPos(d); } else if (d.type === 'end' && this.onEnd) this.onEnd(d); else if (d.type === 'engine') this.engine = d.wasm ? 'wasm' : 'js'; };
      this.node = node; for (const m of this.queue) node.port.postMessage(m); this.queue = [];
      return true;
    }).catch(err => { console.warn('chipstudio audio', err); return false; });
    // [12-16 こあ「フォーカス当ててなくても音が鳴り続けてOK」] a hidden tab plays on; back in view, a context the browser stopped is woken
    document.addEventListener('visibilitychange', () => { if (this.ctx && !document.hidden && this.ctx.state === 'suspended') this.resume(); });
    return this.ready;
  },
  post(m) { if (this.node) this.node.port.postMessage(m); else { if (m.type === 'pos') return; this.queue.push(m); } },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
};
window.StudioAudio = Audio;
})();
