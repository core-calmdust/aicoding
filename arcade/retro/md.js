/* RETRO CONSOLE — Mega Drive / Genesis machine: a thin wrapper over mdcore.wasm (MIT, see md/README.md).
   Same shape as the NES machine in app.js: runFrame(), frame(), audio(), buttons, battery RAM, save states. */
(function () {
  'use strict';
  const BTN = { u: 0x001, d: 0x002, l: 0x004, r: 0x008, b: 0x010, c: 0x020, a: 0x040, st: 0x080, z: 0x100, y: 0x200, x: 0x400, mode: 0x800 };

  // opts.six: plug in a 6-button pad. Off by default: a 3-button game that strobes TH more than twice within
  // 1.5 ms walks a real 6-button pad into its X/Y/Z/MODE cycle and loses the d-pad (ぺったんたん！ did).
  async function create(url, rom, opts) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('mdcore.wasm ' + res.status);
    const buf = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(buf, {});
    const x = instance.exports;
    x.md_init(1);                                      // ABGR words = RGBA bytes
    if (rom.length > 0x800000) throw new Error('ROM is larger than 8 MiB');
    new Uint8Array(x.memory.buffer).set(rom, x.md_rom_buffer());
    if (!x.md_load(rom.length, 0)) throw new Error('not a Mega Drive ROM');
    x.md_set_six_button(0, opts && opts.six ? 1 : 0); x.md_set_six_button(1, 0);
    // no output low-pass (md_set_audio_filter stays off): it only made the sound smaller and duller (こあ「丸ないほうがいいかも」).
    // The fizz is fixed at its sources in the core instead — see md/README.md
    const mem = () => x.memory.buffer;
    const M = {
      sys: 'md', BTN,
      get w() { return x.md_width(); }, get h() { return x.md_height(); },
      stride: 320, fps: x.md_fps_x1000() / 1000, aspect: 1,   // the Mega Drive's H40 pixel is about square on a TV
      pads: [0, 0],
      setButtons(p, m) { this.pads[p] = m; },
      // skip (run-ahead, see app.js frameStep): 1 = the picture will not be shown (only the sprite pass runs, for the
      // flags the game can read), 2 = the sound will be thrown away (only the YM timers run). The frame the game plays
      // is the same either way; the shown picture and the played sound are bit-identical to a full frame.
      runFrame(skip) { x.md_set_input(0, this.pads[0]); x.md_set_input(1, this.pads[1]); x.md_set_skip(skip | 0); x.md_run_frame(); },
      // RGBA bytes of the visible picture, rows of `stride` pixels
      frame() { return new Uint8ClampedArray(mem(), x.md_framebuffer(), 320 * x.md_height() * 4); },
      // interleaved int16 stereo at `rate`
      raw() { const n = x.md_audio_frames(); return { n, data: new Int16Array(mem(), x.md_audio(), n * 2), rate: x.md_audio_rate_x1000() / 1000 }; },
      ram() { return new Uint8Array(mem(), x.md_ram(), 0x10000); },   // 68000 work RAM (0xFF0000-)
      reset() { x.md_reset(); },
      hasBattery() { return x.md_sram_size() > 0; },
      getSram() { const n = x.md_sram_size(); return n ? new Uint8Array(mem(), x.md_sram(), n).slice() : null; },
      setSram(b) { const n = Math.min(x.md_sram_size(), b.length); if (n) new Uint8Array(mem(), x.md_sram(), n).set(b.subarray(0, n)); },
      sramDirty() { return !!x.md_sram_dirty(); },
      // run-ahead's snapshot stays in the core's own buffer (no 200 KB copy and garbage every frame); snap → unsnap
      // pairs never interleave with saveState/loadState (both are synchronous)
      snap() { return x.md_state_save(x.md_state_buffer()); },
      unsnap(n) { x.md_state_load(x.md_state_buffer(), n); },
      saveState() { const p = x.md_state_buffer(), n = x.md_state_save(p); return b64(new Uint8Array(mem(), p, n)); },
      loadState(s) {
        const b = unb64(s); if (b.length !== x.md_state_size()) return false;
        const p = x.md_state_buffer(); new Uint8Array(mem(), p, b.length).set(b); return !!x.md_state_load(p, b.length);
      },
    };
    return M;
  }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  window.RetroMD = { create, BTN, b64, unb64 };
})();
