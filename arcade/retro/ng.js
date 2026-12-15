/* RETRO CONSOLE — NEOGEO (AES) machine: a thin wrapper over ngcore.wasm (Geolith, BSD-3-Clause; see ng/README.md) with
   nullbios, the open-source replacement BIOS from ngdevkit (LGPL-3.0). No SNK BIOS is used or needed.
   Same shape as the Mega Drive machine (md.js): runFrame(), frame(), raw(), buttons, save states. */
(function (root) {
  'use strict';
  // x = the D button; coin, svc (service) and test are the cabinet's own (player 1 only: REG_STATUS_A / REG_SYSTYPE, ngcore.c)
  const BTN = { u: 0x001, d: 0x002, l: 0x004, r: 0x008, a: 0x010, b: 0x020, c: 0x040, x: 0x080, st: 0x100, sel: 0x200, coin: 0x400, svc: 0x800, test: 0x1000 };
  const WASI = ['fd_write', 'fd_close', 'fd_seek', 'clock_time_get', 'environ_sizes_get', 'environ_get'];
  async function create(wasm, bios, rom) {
    const buf = wasm instanceof ArrayBuffer || ArrayBuffer.isView(wasm) ? wasm : await (await fetch(wasm)).arrayBuffer();
    const biosBuf = bios instanceof Uint8Array ? bios : new Uint8Array(await (await fetch(bios)).arrayBuffer());
    const wasi = {}; for (const k of WASI) wasi[k] = () => 0;
    const { instance } = await WebAssembly.instantiate(buf, { wasi_snapshot_preview1: wasi, env: {} });
    const x = instance.exports;
    if (x._initialize) x._initialize();
    const mem = () => x.memory.buffer;
    const pb = x.ng_alloc(biosBuf.length), pr = x.ng_alloc(rom.length);   // the core keeps pointers into both
    new Uint8Array(mem(), pb, biosBuf.length).set(biosBuf); new Uint8Array(mem(), pr, rom.length).set(rom);
    if (!x.ng_load(pb, biosBuf.length, pr, rom.length)) throw new Error('not a NEOGEO cartridge (.neo)');
    const ss = x.ng_state_size();
    let cardSum = -1;
    const sum = (b) => { let h = 0x811C9DC5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 0x01000193); return h >>> 0; };
    const M = {
      sys: 'ng', BTN, x,
      w: 320, h: 224, stride: 320, fps: x.ng_fps_x1000() / 1000, aspect: 1,
      pads: [0, 0],
      setButtons(p, m) { this.pads[p] = m; },
      // skip (run-ahead): 1 = this frame is never shown, nothing is drawn (ngcore ng_set_skip); 2 is taken as a full frame
      runFrame(skip) { x.ng_set_input(0, this.pads[0]); x.ng_set_input(1, this.pads[1]); if (x.ng_set_skip) x.ng_set_skip(skip === 1 ? 1 : 0); x.ng_run_frame(); },
      frame() { return new Uint8ClampedArray(mem(), x.ng_framebuffer(), 320 * 224 * 4); },
      raw() { const n = x.ng_audio_frames(); return { n, data: new Int16Array(mem(), x.ng_audio(), n * 2), rate: x.ng_audio_rate_x1000() / 1000 }; },
      ram() { return new Uint8Array(mem(), x.ng_ram(), 0x10000); },   // 68000 work RAM
      reset() { x.ng_reset(); },
      // the memory card (2 KB, the game keeps its high scores and settings there): kept by the page like battery RAM
      hasBattery() { return true; },
      getSram() { return new Uint8Array(mem(), x.ng_memcard(), 2048).slice(); },
      setSram(b) { new Uint8Array(mem(), x.ng_memcard(), 2048).set(b.subarray(0, 2048)); cardSum = sum(b); },
      sramDirty() { const c = new Uint8Array(mem(), x.ng_memcard(), 2048), s = sum(c); if (s === cardSum) return false; cardSum = s; return true; },
      snap() { return new Uint8Array(mem(), x.ng_state_save(), ss).slice(); },
      unsnap(b) { const p = x.ng_alloc(b.length); new Uint8Array(mem(), p, b.length).set(b); x.ng_state_load(p); x.ng_free(p); },
      saveState() { return b64(this.snap()); },
      loadState(s) { const b = unb64(s); if (b.length !== ss) return false; this.unsnap(b); return true; },
    };
    return M;
  }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  const api = { create, BTN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RetroNG = api;
})(typeof window !== 'undefined' ? window : globalThis);
