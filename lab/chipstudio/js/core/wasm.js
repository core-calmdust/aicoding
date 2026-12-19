/* BIT8YTE — the sound engine in WebAssembly (native/src, built into b8core.js): the chips, their band-limited buffers
   and the output stage, the same samples as the scripts (render.js uses it when it is ready; CS.noWasm keeps the
   scripts). Its functions of the real line (sin, exp, pow …) are this scope's own Math, so the
   two agree to the bit. Compiled at once where the scope allows it (the AudioWorklet, the workers, node); on the
   page's own thread, which allows only small modules at once, in the background (CS.wasmReady).
   The master's inserts (native/src/mfx.c, b8mfx.js, built with SIMD) are a module of their own, CS.WM (mfx.js WChain;
   CS.wasmMfxReady on the page's thread); where it cannot be made (no SIMD) the inserts stay the scripts'. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
if (typeof WebAssembly === 'undefined') return;
// base64 to bytes (the AudioWorklet's scope has no atob)
function bytes(s) {
  const T = new Uint8Array(128); const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < 64; i++) T[A.charCodeAt(i)] = i;
  let n = s.length; while (n && s[n - 1] === '=') n--;
  const o = new Uint8Array((n * 3) >> 2); let j = 0;
  for (let i = 0; i < n; i += 4) {
    const a = T[s.charCodeAt(i)], b = T[s.charCodeAt(i + 1)], c = i + 2 < n ? T[s.charCodeAt(i + 2)] : 0, d = i + 3 < n ? T[s.charCodeAt(i + 3)] : 0, v = (a << 18) | (b << 12) | (c << 6) | d;
    o[j++] = v >> 16; if (j < o.length) o[j++] = (v >> 8) & 255; if (j < o.length) o[j++] = v & 255;
  }
  return o;
}
const M = Math, IMP = { m: { sin: M.sin, cos: M.cos, tan: M.tan, exp: M.exp, log: M.log, log2: M.log2, pow: M.pow, tanh: M.tanh, random: M.random } };
// the machines by their number in the engine (render.c HW_…)
const HWN = { fc: 0, gb: 1, pce: 2, msx: 3, md: 4, sms: 5, pc88: 6, pc98: 7, aes: 8, x68k: 9, c64: 10, sfc: 11, amiga: 12, bubble: 13, ps1: 14 };
function ready(inst) {
  const X = inst.exports, mem = X.memory;
  let f32 = null, u8 = null;
  const F = () => (f32 && f32.buffer === mem.buffer ? f32 : (f32 = new Float32Array(mem.buffer)));
  const U = () => (u8 && u8.buffer === mem.buffer ? u8 : (u8 = new Uint8Array(mem.buffer)));
  const gone = typeof FinalizationRegistry !== 'undefined' ? new FinalizationRegistry(p => X.core_free(p)) : null;
  // a renderer's chips (render.js Renderer: one of these each)
  class Core {
    constructor(sr, block) { this.p = X.core_new(sr, block); this.block = block; if (gone) gone.register(this, this.p, this); }
    free() { if (!this.p) return; if (gone) gone.unregister(this); X.core_free(this.p); this.p = 0; }
    hw(id, stereo, g) { X.core_set_hw(this.p, HWN[id] || 0, stereo ? 1 : 0, g); }
    stage(h1, h2, lpA, reset) { X.core_stage(this.p, h1, h2, lpA, reset ? 1 : 0); }
    settle(n) { X.core_settle(this.p, n); }   // the output stage follows its input for n samples (render.js settle)
    master(v, raw) { X.core_master(this.p, v, raw ? 1 : 0); }
    chips(flags, sep) { X.core_chips(this.p, flags, sep); }
    dc(on) { X.core_dc(this.p, on ? 1 : 0); }
    mute(slot, m) { X.core_mute(this.p, slot, m); }
    gain(slot, g) { X.core_gain(this.p, slot, g); }
    dmem(d) { U().set(d, X.core_dmem(this.p)); }
    write(a, v, t) { X.core_write(this.p, a, v, t); }
    pcmClear() { X.core_pcm_clear(this.p); }
    lv(kind, ch) { return X.core_lv(this.p, kind, ch); }   // a channel's level for the meters (render.js LV)
    // a bus slot's DAC model (render.js setDac, dac.js CS.dacCoefs): its numbers, on, new (from the chip's gain g0)
    dac(i, C, on, fresh, g0) {
      let q = 0; if (C) { q = X.b8_malloc(C.length * 8); new Float64Array(mem.buffer, q, C.length).set(C); }
      X.core_dac(this.p, i, q, on ? 1 : 0, fresh ? 1 : 0, g0 == null ? 1 : g0); if (q) X.b8_mfree(q);
    }
    dacGain(i, g) { X.core_dac_gain(this.p, i, g); }
    dacFast(f) { if (X.core_dac_fast) X.core_dac_fast(this.p, f ? 1 : 0); }   // (the song stopped: the noise lets go fast)
    dacIsDone(i) { return !!X.core_dac_done(this.p, i); }
    dacOff(i) { X.core_dac_off(this.p, i); }
    n163mux(m) { X.core_n163mux(this.p, m ? 1 : 0); }
    // one sample's data: kind (render.c mach_pcm_add), its array (null: an empty entry), and its numbers
    pcm(kind, d, a, b) {
      if (!d) { X.core_pcm_add(this.p, kind, 0, -1, a || 0, b || 0, 0); return; }
      const by = new Uint8Array(d.buffer, d.byteOffset, d.byteLength), q = X.b8_malloc(Math.max(1, by.length));
      U().set(by, q); X.core_pcm_add(this.p, kind, q, d.length, a || 0, b || 0, 0); X.b8_mfree(q);
    }
    // the block: the chips to len cycles, n samples into out[off ..] (and outR[off ..]); the block's peaks
    render(len, n, out, off, outR) {
      X.core_render(this.p, len, n, outR ? 1 : 0);
      const H = F(), l = X.core_outL(this.p) >> 2; out.set(H.subarray(l, l + n), off);
      if (outR) { const r = X.core_outR(this.p) >> 2; outR.set(H.subarray(r, r + n), off); }
      return [X.core_peak(this.p, 0), X.core_peak(this.p, 1)];
    }
  }
  CS.W = { Core, HWN };
}
// a module now where the scope allows it, else in the background: the promise says whether it came
function make(b64, imp, done) {
  let mod = null, ok = false;
  try { mod = new WebAssembly.Module(bytes(b64)); } catch (e) { mod = null; }
  if (mod) { try { done(new WebAssembly.Instance(mod, imp)); ok = true; } catch (e) { ok = false; } }
  return ok ? Promise.resolve(true) : WebAssembly.instantiate(bytes(b64), imp).then(r => { done(r.instance); return true; }, () => false);
}
if (CS.B8CORE) CS.wasmReady = make(CS.B8CORE, IMP, ready);
// the master's inserts: their functions of the real line, and the EQ bands' coefficients asked of the script (mfx.js CS.mfxCoefs)
const IMPM = { m: { sin: M.sin, cos: M.cos, tan: M.tan, exp: M.exp, log: M.log, log10: M.log10, log2: M.log2, pow: M.pow, tanh: M.tanh, mfxc: (t, f, g, q, s, fs, dst) => CS.mfxCoefs(t, f, g, q, s, fs, dst) } };
if (CS.B8MFX) CS.wasmMfxReady = make(CS.B8MFX, IMPM, inst => { CS.WM = { X: inst.exports }; });
})(typeof globalThis !== 'undefined' ? globalThis : this);
