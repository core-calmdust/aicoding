/* Worker side of atlas/texgen.js: runs the pixel loops of the procedural textures (and inflates gzip data).
   Each kernel library arrives as source text (a self-contained function (X) → { name(d, W, H, p, d2) }),
   compiled once per worker; X.makeNoise is the same value-noise as Table3D.makeNoise (sent at start).
   (2026-12-09 ユーザー「スマホだと盤が出るまでに時間がかかる」) a job with a key (m.key: the kernel's source, its name, its parameters,
   the size and the noise's source) is first looked for in the device's copy (Cache Storage TC): found, its pixels are sent back at once.
   Drawn here, it is stored there a little later — when no job has come for a moment, so the encoding never holds up a board being
   drawn. Only opaque pictures are kept (a canvas round trip would round a translucent one); the copy is a WebP (PNG where WebP can't be
   written), as the baked pictures are. Anything missing (no Cache Storage, no OffscreenCanvas, a private window) → drawn as before. */
'use strict';
let X = { makeNoise: null };
const libs = new Map();
// a 2D context for kernels that draw with canvas calls (throws where OffscreenCanvas is missing → the page draws it itself)
const mk = (W, H) => new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
const TC = 'atlas-texkeep-1', TC_MAX = 200;
const CAN = typeof caches !== 'undefined' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
let tcP = null;
const tc = () => tcP || (tcP = CAN ? caches.open(TC).catch(() => null) : Promise.resolve(null));
const tcUrl = k => new URL('texkeep/' + encodeURIComponent(k), self.location.href).href;
// the device's copy → RGBA of exactly W×H (null: none, or it can't be read)
async function kept(key, W, H) {
  try {
    const c = await tc(); if (!c) return null;
    const r = await c.match(tcUrl(key)); if (!r) return null;
    const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    if (im.width !== W || im.height !== H) { im.close(); return null; }
    const g = mk(W, H); g.drawImage(im, 0, 0); im.close();
    return g.getImageData(0, 0, W, H).data;
  } catch (e) { return null; }
}
const opaque = d => { for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) return false; return true; };
// pictures waiting to be stored: written once no job has come for KEEP_MS (the pool closes a worker after 15 s idle: plenty of time)
const toKeep = []; let keepT = 0, puts = 0;
const KEEP_MS = 1200;
function keepLater(key, W, H, d, d2, W2, H2) {
  if (!CAN || !opaque(d) || (d2 && !opaque(d2))) return;
  // (copies: the arrays themselves go to the page)
  toKeep.push({ key, W, H, d: d.slice(), d2: d2 ? d2.slice() : null, W2, H2 });
  clearTimeout(keepT); keepT = setTimeout(flushKeep, KEEP_MS);
}
async function enc(d, W, H, q) {
  const oc = new OffscreenCanvas(W, H); oc.getContext('2d').putImageData(new ImageData(d, W, H), 0, 0);
  return oc.convertToBlob({ type: 'image/webp', quality: q });
}
async function flushKeep() {
  const c = await tc(); if (!c) { toKeep.length = 0; return; }
  while (toKeep.length) {
    const j = toKeep.shift();
    try {
      const b = await enc(j.d, j.W, j.H, 1), b2 = j.d2 ? await enc(j.d2, j.W2, j.H2, 1) : null;   // (quality 1: lossless — the very pixels drawn)
      if (b2) await c.put(tcUrl(j.key + '~n'), new Response(b2));
      await c.put(tcUrl(j.key), new Response(b));
      puts++;
    } catch (e) { toKeep.length = 0; return; }   // (no room left / not allowed: nothing more is kept this time)
    if (toKeep.length && busy) { clearTimeout(keepT); keepT = setTimeout(flushKeep, KEEP_MS); return; }   // (a job came: later)
  }
  // keep the copy to TC_MAX pictures: the oldest go first (Cache Storage lists them in the order they were put)
  if (puts >= 20) { puts = 0; try { const ks = await c.keys(); const n = ks.length - TC_MAX; for (let i = 0; i < n; i++) await c.delete(ks[i]); } catch (e) {} }
}
let busy = 0;
self.onmessage = async e => {
  const m = e.data;
  if ('init' in m) { try { X = { makeNoise: m.init ? new Function('return (' + m.init + ')')() : null }; } catch (err) {} return; }
  if (m.gz) {
    try { const buf = await new Response(new Blob([m.gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); self.postMessage({ buf }, [buf]); }
    catch (err) { self.postMessage({ err: String(err) }); }
    return;
  }
  busy++; clearTimeout(keepT);
  try {
    if (m.key) {
      const d = await kept(m.key, m.W, m.H), d2 = d && m.W2 ? await kept(m.key + '~n', m.W2, m.H2) : null;
      if (d && (!m.W2 || d2)) { self.postMessage({ id: m.id, d, d2 }, d2 ? [d.buffer, d2.buffer] : [d.buffer]); return; }
    }
    let L = libs.get(m.src);
    if (!L) { L = new Function('return (' + m.src + ')')()(X); libs.set(m.src, L); }
    const d = new Uint8ClampedArray(m.W * m.H * 4), d2 = m.W2 ? new Uint8ClampedArray(m.W2 * m.H2 * 4) : null;
    L[m.name](d, m.W, m.H, m.p || {}, d2, mk);
    if (m.key) keepLater(m.key, m.W, m.H, d, d2, m.W2, m.H2);
    self.postMessage({ id: m.id, d, d2 }, d2 ? [d.buffer, d2.buffer] : [d.buffer]);
  } catch (err) { self.postMessage({ id: m.id, err: String(err && err.message || err) }); }
  finally { busy--; if (toKeep.length) { clearTimeout(keepT); keepT = setTimeout(flushKeep, KEEP_MS); } }
};
