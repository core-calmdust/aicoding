/* BIT8YTE — the PCM sample library (proj.pcm), for the hardware that plays recorded sound from memory: the MD's DAC
   (and, as they come, the AES's and PC-98's ADPCM, the X68K's PCM, the SNES's BRR). Unlike the Famicom's DPCM samples
   (proj.samples, 1-bit deltas) these keep the sound itself:
     entry = { name, sr (Hz), d (base64 of 16-bit little-endian samples) | kit (one of CS.PCM_KIT: made here, nothing
               stored), loop (-1, or the sample it loops back to), root (the MIDI note it plays at its own rate, 60) }
   A note on a PCM channel names its sample by number, as on the DPCM channel. The built-in kit is synthesised here
   (no recording of anyone's), the same on every machine and every load. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const KIT_SR = 22050;
// a small deterministic noise (mulberry32)
const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; };
// a biquad (RBJ): 'lp', 'hp', 'bp' at f Hz, quality q
function biquad(type, f, q, sr) {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
  let b0, b1, b2; const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = a; b1 = 0; b2 = -a; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const exp = (t, tau) => Math.exp(-t / tau);
// each sound: seconds long, a function of (time, noise) → sample
const KIT = {
  kick: { s: 0.42, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); let ph = 0; const hp = biquad('hp', 1500, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr, f = 46 + 120 * exp(t, 0.032); ph += 2 * Math.PI * f / sr;
      const body = Math.sin(ph) * exp(t, 0.24) * Math.min(1, t / 0.0015), click = hp(n()) * exp(t, 0.004) * 0.5;
      o[i] = Math.tanh((body + click) * 1.6) / Math.tanh(1.6); }
    return o; } },
  punch: { s: 0.28, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); let ph = 0; const bp = biquad('bp', 3200, 1.2, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr, f = 58 + 150 * exp(t, 0.022); ph += 2 * Math.PI * f / sr;
      const body = Math.sin(ph + 0.6 * Math.sin(ph) * exp(t, 0.03)) * exp(t, 0.13), click = bp(n()) * exp(t, 0.006) * 0.9;
      o[i] = Math.tanh((body + click) * 2.4) / Math.tanh(2.4); }
    return o; } },
  snare: { s: 0.3, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const bp = biquad('bp', 3800, 0.6, sr), hp = biquad('hp', 900, 0.7, sr); let p1 = 0, p2 = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; p1 += 2 * Math.PI * (190 + 40 * exp(t, 0.01)) / sr; p2 += 2 * Math.PI * 334 / sr;
      const tone = (Math.sin(p1) * 0.7 + Math.sin(p2) * 0.35) * exp(t, 0.045), nz = hp(bp(n())) * exp(t, 0.11) * 2.2;
      o[i] = Math.tanh((tone + nz) * 1.3) * Math.min(1, t / 0.0008); }
    return o; } },
  clap: { s: 0.34, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const bp = biquad('bp', 1250, 1.1, sr), bp2 = biquad('bp', 2600, 0.9, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; let e = 0;
      for (const at of [0, 0.011, 0.022]) if (t >= at) e = Math.max(e, exp(t - at, 0.006));
      if (t >= 0.03) e = Math.max(e, 0.55 * exp(t - 0.03, 0.09));
      const x = n(); o[i] = Math.tanh((bp(x) * 3 + bp2(x) * 1.5) * e); }
    return o; } },
  rim: { s: 0.09, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const bp = biquad('bp', 2000, 3, sr); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += 2 * Math.PI * 1700 / sr; o[i] = Math.tanh((Math.sin(ph) * exp(t, 0.012) + bp(n()) * exp(t, 0.006) * 3) * 1.4); }
    return o; } },
  hat: { s: 0.08, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const hp = biquad('hp', 7000, 0.8, sr), hp2 = biquad('hp', 5000, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = hp(hp2(n())) * exp(t, 0.018) * 2.2; }
    return o; } },
  ohat: { s: 0.42, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const hp = biquad('hp', 6500, 0.8, sr), hp2 = biquad('hp', 4500, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = hp(hp2(n())) * (exp(t, 0.16) * Math.min(1, t / 0.002)) * 2; }
    return o; } },
  shaker: { s: 0.14, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const hp = biquad('hp', 5200, 0.9, sr), lp = biquad('lp', 9500, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.sin(Math.PI * Math.min(1, t / 0.14)) ** 2; o[i] = lp(hp(n())) * e * 2.4; }
    return o; } },
  ltom: { s: 0.5, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); let ph = 0; const lp = biquad('lp', 2500, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += 2 * Math.PI * (92 + 60 * exp(t, 0.06)) / sr; o[i] = Math.tanh((Math.sin(ph) * exp(t, 0.22) + lp(n()) * exp(t, 0.01) * 0.4) * 1.5); }
    return o; } },
  htom: { s: 0.4, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); let ph = 0; const lp = biquad('lp', 3000, 0.7, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += 2 * Math.PI * (150 + 80 * exp(t, 0.05)) / sr; o[i] = Math.tanh((Math.sin(ph) * exp(t, 0.17) + lp(n()) * exp(t, 0.008) * 0.4) * 1.5); }
    return o; } },
  crash: { s: 1.3, make(sr, n) {
    const o = new Float32Array(Math.round(this.s * sr)); const hp = biquad('hp', 3200, 0.7, sr), bp = biquad('bp', 6000, 0.5, sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr, x = n(); o[i] = (hp(x) * 0.8 + bp(x) * 0.9) * exp(t, 0.42) * Math.min(1, t / 0.003) * 1.4; }
    return o; } },
};
CS.PCM_KIT = ['kick', 'punch', 'snare', 'clap', 'rim', 'hat', 'ohat', 'shaker', 'ltom', 'htom', 'crash'];
CS.PCM_KIT_NAMES = { kick: 'Kick', punch: 'Punch kick', snare: 'Snare', clap: 'Clap', rim: 'Rim', hat: 'Closed hat', ohat: 'Open hat', shaker: 'Shaker', ltom: 'Low tom', htom: 'High tom', crash: 'Crash' };
// the built-in kit as library entries
CS.pcmKit = () => CS.PCM_KIT.map(k => ({ name: CS.PCM_KIT_NAMES[k], kit: k, sr: KIT_SR, loop: -1 }));
/* ---- the samples as numbers ---- */
const cache = new Map();
(CS.SCACHE = CS.SCACHE || {}).pcm = cache;   // (filled from the page's helper too: js/ui/prep.js)
// (by hand: the AudioWorklet's scope has no atob)
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', B64I = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) B64I[B64.charCodeAt(i)] = i;
function b64dec(s) {
  let n = s.length; while (n && s[n - 1] === '=') n--;
  const o = new Uint8Array((n * 3) >> 2); let acc = 0, bits = 0, j = 0;
  for (let i = 0; i < n; i++) { const v = B64I[s.charCodeAt(i) & 127]; if (v < 0) continue; acc = (acc << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; o[j++] = (acc >> bits) & 255; } }
  return j === o.length ? o : o.subarray(0, j);
}
function b64enc(u8) {
  if (typeof btoa === 'function') { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
  if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
  // (the AudioWorklet's scope has neither: the PS1's octave copies are made there, CS.psxUpOf)
  const o = []; let i = 0;
  for (; i + 2 < u8.length; i += 3) { const v = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2]; o.push(B64[v >> 18] + B64[(v >> 12) & 63] + B64[(v >> 6) & 63] + B64[v & 63]); }
  if (i < u8.length) { const v = (u8[i] << 16) | ((u8[i + 1] || 0) << 8); o.push(B64[v >> 18] + B64[(v >> 12) & 63] + (i + 1 < u8.length ? B64[(v >> 6) & 63] : '=') + '='); }
  return o.join('');
}
// an entry's sound, -1 … 1 at entry.sr (cached by the entry's content)
CS.pcmFloat = function (e) {
  if (!e) return new Float32Array(0);
  const key = e.kit ? 'kit:' + e.kit + ':' + (e.sr || KIT_SR) : e.d ? 'd:' + e.d.length + ':' + e.d.slice(0, 64) + e.d.slice(e.d.length >> 1, (e.d.length >> 1) + 64) + e.d.slice(-64) : '';
  if (cache.has(key)) return cache.get(key);
  let o;
  const XK = CS.PCM_XKIT && CS.PCM_XKIT[e.kit];   // (an instrument made by a machine's own file: spc.js's)
  if (e.kit && XK) { o = XK.make(); if (e.dec > 1) o = CS.pcmDecim(o, e.dec | 0, XK.loopAt); }   // (the Amiga's: at a lower rate, CS.amigaKit)
  else if (e.kit && KIT[e.kit]) { const K = KIT[e.kit]; o = K.make(e.sr || KIT_SR, rng(0x5EED + CS.PCM_KIT.indexOf(e.kit) * 7919)); let pk = 0; for (const v of o) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < o.length; i++) o[i] = o[i] / pk * 0.97; }
  else if (e.d) { const b = b64dec(e.d), n = b.length >> 1; o = new Float32Array(n); const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < n; i++) o[i] = dv.getInt16(2 * i, true) / 32768; }
  else o = new Float32Array(0);
  if (cache.size > 400) cache.clear();   // (a PS1 song holds a hundred and more: a smaller cache was cleared again and again)
  cache.set(key, o); return o;
};
/* a sound taken down to 1/k of its rate (a windowed-sinc low-pass at 0.45 of the new Nyquist); from `ls` on it repeats
   (a looped instrument), so the filter reads across the loop's turn as the chip will play it, and the loop stays seamless */
CS.pcmDecim = function (x, k, ls) {
  const n = Math.floor(x.length / k), out = new Float32Array(n), H = 8 * k, fc = 0.45 / k, L = ls >= 0 ? x.length - ls : 0, w = [];
  for (let j = -H; j <= H; j++) { const u = j / (H + 1), win = 0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u); w.push((j === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * j) / (Math.PI * j)) * win); }
  const at = i => (i < 0 ? 0 : i < x.length ? x[i] : L > 0 ? x[ls + ((i - ls) % L)] : 0);
  let sum = 0; for (const v of w) sum += v;
  for (let o = 0; o < n; o++) { let a = 0; const c = o * k; for (let j = -H; j <= H; j++) a += w[j + H] * at(c + j); out[o] = a / sum; }
  return out;
};
// sound (-1 … 1) to the stored form
CS.pcmEncode = function (x) { const b = new Uint8Array(x.length * 2), dv = new DataView(b.buffer); for (let i = 0; i < x.length; i++) dv.setInt16(2 * i, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), true); return b64enc(b); };
// the library a project plays (a new project for a PCM machine gets the kit)
CS.pcmOf = proj => (proj && proj.pcm) || [];
// the sound at another rate (the samples' resampler, dmc.js)
CS.pcmResample = (x, sr, to) => (CS.dmc && CS.dmc.resample ? CS.dmc.resample(x, sr, to) : x);
// an entry as 8-bit unsigned (the YM2612's DAC): 0-255, 128 the middle
// (with the entry's gain, e.g: 0 … 2, 1 as stored)
CS.pcmU8 = function (e) { const x = CS.pcmFloat(e), g = e && e.g != null ? e.g : 1, o = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) o[i] = Math.max(0, Math.min(255, Math.round(128 + x[i] * g * 127))); return o; };
CS.PCM_RATES = [8000, 11025, 13250, 16000, 18000, 22050, 26000, 32000];
CS.pcmSecs = e => { const x = CS.pcmFloat(e); return x.length / ((e && e.sr) || KIT_SR); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
