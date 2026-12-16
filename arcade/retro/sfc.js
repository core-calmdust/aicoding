/* RETRO CONSOLE — Super Famicom / SNES machine: a thin wrapper over sfccore.wasm (LakeSnes, MIT; see sfc/README.md).
   Same shape as the Mega Drive machine (md.js): runFrame(), frame(), raw(), buttons, battery RAM, save states. */
(function () {
  'use strict';
  // LakeSnes's own bit order: B Y SELECT START UP DOWN LEFT RIGHT A X L R (lb / rb: the shoulder buttons)
  const BTN = { b: 0x001, y: 0x002, sel: 0x004, st: 0x008, u: 0x010, d: 0x020, l: 0x040, r: 0x080, a: 0x100, x: 0x200, lb: 0x400, rb: 0x800 };
  async function create(url, rom) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('sfccore.wasm ' + res.status);
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
    const x = instance.exports;
    x.sfc_init();
    // a copier header (512 bytes in front of the ROM) is not the cartridge
    const body = (rom.length & 0x7fff) === 512 ? rom.subarray(512) : rom;
    new Uint8Array(x.memory.buffer).set(body, x.sfc_rom_buffer(body.length));
    if (!x.sfc_load(body.length)) throw new Error('not a Super Famicom ROM');
    const mem = () => x.memory.buffer;
    const fps = x.sfc_fps_x1000() / 1000;
    // the DSP makes 32040 samples in 60 of the emulator's frames (LakeSnes apu.c); played at the real frame rate
    const rate = 32040 * fps / 60;
    const M = {
      sys: 'sfc', BTN,
      w: 256, get h() { return x.sfc_height(); }, stride: 256, fps,
      pads: [0, 0],
      setButtons(p, m) { this.pads[p] = m; },
      // skip (run-ahead): 1 = the picture is not drawn (the sprites are still evaluated, for the flags the game can read)
      runFrame(skip) { x.sfc_set_input(0, this.pads[0]); x.sfc_set_input(1, this.pads[1]); x.sfc_run_frame(skip === 1 ? 1 : 0); },
      frame() { return new Uint8ClampedArray(mem(), x.sfc_framebuffer(), 256 * x.sfc_height() * 4); },
      raw() { const n = x.sfc_audio_frames(); return { n, data: new Int16Array(mem(), x.sfc_audio(), n * 2), rate }; },
      ram() { return new Uint8Array(mem(), x.sfc_ram(), 0x20000); },   // work RAM ($7E0000-$7FFFFF)
      reset() { x.sfc_reset(0); },
      hasBattery() { return x.sfc_sram_size() > 0; },
      getSram() { const n = x.sfc_sram_size(); return n ? new Uint8Array(mem(), x.sfc_sram(), n).slice() : null; },
      setSram(b) { const n = Math.min(x.sfc_sram_size(), b.length); if (n) { new Uint8Array(mem(), x.sfc_sram(), n).set(b.subarray(0, n)); x.sfc_sram_dirty(); } },
      sramDirty() { return !!x.sfc_sram_dirty(); },
      // run-ahead's snapshot stays in the core's own buffer (no copy and garbage every frame)
      snap() { return x.sfc_state_save(x.sfc_state_buffer()); },
      unsnap(n) { x.sfc_state_load(x.sfc_state_buffer(), n); },
      saveState() { const p = x.sfc_state_buffer(), n = x.sfc_state_save(p); return RetroMD.b64(new Uint8Array(mem(), p, n)); },
      loadState(s) {
        const b = RetroMD.unb64(s); if (b.length !== x.sfc_state_size()) return false;
        const p = x.sfc_state_buffer(); new Uint8Array(mem(), p, b.length).set(b); return !!x.sfc_state_load(p, b.length);
      },
    };
    return M;
  }
  window.RetroSFC = { create, BTN };
})();
