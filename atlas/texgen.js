/* =====================================================================
   World Board Game Atlas — procedural textures off the main thread (portal only)
   The 3D table and the board models draw their wood / marble / paper textures pixel by pixel
   (seconds of work on a phone). On the portal those loops run here, in a small pool of Web Workers,
   so the page keeps animating and scrolling while the 3D boards are prepared in the background.
     AtlasTexGen.paint(canvas, lib, name, p, after, canvas2)
        lib = function (X) { return { name(d, W, H, p, d2, mk) { …fill RGBA d (and d2)… } } } — self-contained;
        mk(W, H) gives a 2D context to draw on (an OffscreenCanvas in the worker) for kernels that use canvas calls
        (it is sent to the worker as source; X = { makeNoise }). The canvas is returned at once (blank);
        it is filled when the worker answers, then after(ctx, W, H) draws any overlay on the main thread.
     AtlasTexGen.later(depCanvases, canvas, fn)   fn(ctx, W, H) once every dep canvas is filled (composites)
     AtlasTexGen.group(name, fn)   tag the work started inside fn (one board / the room)
     AtlasTexGen.idle(names)       → Promise, resolved when that work is done (prioritize(names) first)
     AtlasTexGen.gunzip(buf)       → Promise<ArrayBuffer>, inflated in a worker
   Without workers (or with ?notexgen) everything runs synchronously, exactly as before.
   (2026-12-09) Each picture a worker draws is also kept on the device (Cache Storage 'atlas-texkeep-1', texgen-worker.js): on the next
   visit it comes back from there in a few ms instead of being drawn again (seconds on a phone). ?notexkeep turns that off.
   The game pages don't load this file: their model code keeps its synchronous path.
   ===================================================================== */
(function () {
  'use strict';
  const SRC = (() => { try { return new URL('texgen-worker.js?v=2', document.currentScript.src).href; } catch (e) { return 'texgen-worker.js?v=2'; } })();
  let OK = typeof Worker === 'function' && typeof ImageData === 'function' && !/[?&]notexgen\b/.test(location.search);
  // (2026-12-02, memory) phones: at most 2 workers (each holds its own copy of the drawing code and its pixel buffers); and on every
  // device the pool closes when it has had nothing to draw for a while (REST ms) — a fresh one is made for the next job
  const POOL = Math.max(1, Math.min(matchMedia('(pointer: coarse)').matches ? 2 : 4, (navigator.hardwareConcurrency || 4) - 1));
  const REST = 15000;
  const workers = [], queue = [], running = new Map();
  const pend = new WeakMap();   // canvas → Promise (filled)
  const G = new Map();          // group → Set<Promise>
  let cur = '', seq = 0, libSeq = 0;
  const libSrc = new WeakMap(), libLocal = new WeakMap();
  const X = () => window.Table3D;

  const mk2d = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  function local(lib) { let L = libLocal.get(lib); if (!L) { L = lib(X()); libLocal.set(lib, L); } return L; }
  // (2026-12-02) a texture that could not be drawn (no memory: the worker's and then the page's own try both failed) is tried again a
  // little later instead of staying blank — a blank face texture showed as a solid black piece (shogi on an iPhone under load)
  function runOrRetry(job) {
    try { runHere(job); return true; } catch (x) {
      console.warn('[texgen] ' + job.name + ': ' + (x && x.message || x));
      job.tries = (job.tries || 0) + 1;
      if (job.tries <= 5) { setTimeout(() => { queue.push(job); pump(); }, 800 * Math.pow(2, job.tries - 1)); return false; }
      return true;   // (given up: the job ends as before)
    }
  }
  function runHere(job) {
    const { c, c2, name, p } = job, g = c.getContext('2d'), img = g.createImageData(c.width, c.height), img2 = c2 ? c2.getContext('2d').createImageData(c2.width, c2.height) : null;
    local(job.lib)[name](img.data, c.width, c.height, p, img2 && img2.data, mk2d);
    put(job, img, img2);
  }
  function put(job, img, img2) {
    const { c, c2, after } = job;
    const g = c.getContext('2d'); g.putImageData(img, 0, 0);
    if (img2) c2.getContext('2d').putImageData(img2, 0, 0);
    if (after) after(g, c.width, c.height);
    touched(c); if (c2) touched(c2);
  }
  // how far each group has got (2026-12-08, the loading bar — atlas/progress.js): pictures started / finished since the group was last idle
  const N = new Map();   // group → { t, d }
  function track(promise, ...cs) {
    cs.forEach(c => c && pend.set(c, promise));
    const set = G.get(cur) || (G.set(cur, new Set()), G.get(cur)); set.add(promise);
    const n = N.get(cur) || (N.set(cur, { t: 0, d: 0 }), N.get(cur)); n.t++;
    const off = () => { set.delete(promise); n.d++; if (!set.size) { n.t = 0; n.d = 0; } };
    promise.then(off, off);
    return promise;
  }
  // [done, total] of the pictures under way for these groups (0, 0 when none)
  function progress(names) { let d = 0, t = 0; names.forEach(k => { const n = N.get(k); if (n && n.t) { d += Math.min(n.d, n.t); t += n.t; } }); return [d, t]; }

  /* ---------- the worker pool ---------- */
  function spawn() {
    let w; try { w = new Worker(SRC); } catch (e) { OK = false; return null; }
    w.busy = 0;
    w.onmessage = e => {
      const m = e.data, job = running.get(m.id); running.delete(m.id); w.busy = 0; w.job = null; clearTimeout(w.dog);
      if (job) {
        let end = true;
        if (m.err || !m.d) { console.warn('[texgen] ' + job.name + ': ' + (m.err || 'no data') + ' — drawn on the main thread'); end = runOrRetry(job); }
        else { try { put(job, new ImageData(m.d, job.c.width, job.c.height), m.d2 ? new ImageData(m.d2, job.c2.width, job.c2.height) : null); } catch (x) { console.warn(x); end = runOrRetry(job); } }
        if (end) job.done();
      }
      pump();
    };
    w.onerror = e => { e.preventDefault && e.preventDefault(); lost(w); };
    const mk = X() && X().makeNoise; w.postMessage({ init: mk ? mk.toString() : '' });
    workers.push(w); return w;
  }
  // a worker that failed or went silent (its job longer than DOG ms — a phone short of memory can stall or lose it): drop it and
  // draw its job here (or later); the pool makes a fresh worker for the next job
  const DOG = 20000;
  function lost(w) {
    clearTimeout(w.dog); try { w.terminate(); } catch (e) {}
    const i = workers.indexOf(w); if (i >= 0) workers.splice(i, 1);
    const job = w.job && running.get(w.job.id); w.job = null;
    if (job) { running.delete(job.id); if (runOrRetry(job)) job.done(); }
    pump();
  }
  let restT = 0;
  function rest() {   // the pool, idle: closed after REST ms with no job (a worker busy or a job queued keeps it)
    clearTimeout(restT);
    restT = setTimeout(() => { if (queue.length || running.size) return; workers.splice(0).forEach(w => { clearTimeout(w.dog); try { w.terminate(); } catch (e) {} }); }, REST);
  }
  function pump() {
    rest();
    while (queue.length) {
      let w = workers.find(x => !x.busy);
      if (!w && workers.length < POOL) w = spawn();
      if (!w) { if (!OK) { while (queue.length) { const j = queue.shift(); if (runOrRetry(j)) j.done(); } } return; }
      const job = queue.shift(); w.busy = 1; running.set(job.id, job); w.job = job; clearTimeout(w.dog); w.dog = setTimeout(() => lost(w), DOG);
      let src = libSrc.get(job.lib); if (!src) { src = job.lib.toString(); libSrc.set(job.lib, src); }
      w.postMessage({ id: job.id, src, name: job.name, p: job.p, W: job.c.width, H: job.c.height, W2: job.c2 ? job.c2.width : 0, H2: job.c2 ? job.c2.height : 0, key: job.keep || '' });
    }
  }

  /* ---------- baked kernels (2026-11-12): the slow ones are images (atlas/tools/texbake.py → img/tex/k/<key>.webp, window.ATLAS_KL) ----------
     key = the kernel's source, its name, its parameters and the size: a changed kernel gets a new key (and is drawn live until baked again).
     The image is the kernel's own output; after() still draws its overlay on top. */
  const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const libHash = new WeakMap();
  function klKey(job) {
    let lh = libHash.get(job.lib); if (!lh) { let src = libSrc.get(job.lib); if (!src) { src = job.lib.toString(); libSrc.set(job.lib, src); } lh = fnv(src); libHash.set(job.lib, lh); }
    // (2026-12-02) a job that carries pixels (the shogi faces: the glyph's 256×296 RGBA) is never baked: no key — stringifying the
    // array made a ~2.5 MB string per face (45 faces when a shogi board appears), a load of memory and seconds of work on a phone
    const pv = job.p || {}; for (const k in pv) if (ArrayBuffer.isView(pv[k]) || pv[k] instanceof ArrayBuffer) return null;
    let ps = ''; try { ps = JSON.stringify(pv); } catch (e) { return null; }
    return job.name + '-' + lh + fnv(ps) + '-' + job.c.width + 'x' + job.c.height + (job.c2 ? '-' + job.c2.width + 'x' + job.c2.height : '');
  }
  // the device's copy of the pictures (texgen-worker.js): off with ?notexkeep
  const KEEP = !/[?&]notexkeep\b/.test(location.search);
  let nzH = ''; const nzHash = () => nzH || (nzH = fnv(String(X().makeNoise)));
  const KL_HERE = (() => { try { return new URL('img/tex/k/', document.currentScript.src).href; } catch (e) { return 'img/tex/k/'; } })();
  function fromBake(job, key, v) {
    const load = (f) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = KL_HERE + f + '.webp?v=' + v; });
    return Promise.all([load(key), job.c2 ? load(key + '-n') : null]).then(([a, b]) => {
      const g = job.c.getContext('2d'); g.drawImage(a, 0, 0, job.c.width, job.c.height);
      if (b) job.c2.getContext('2d').drawImage(b, 0, 0, job.c2.width, job.c2.height);
      if (job.after) job.after(g, job.c.width, job.c.height);
      touched(job.c); if (job.c2) touched(job.c2);
    });
  }
  // the bake tool: every kernel drawn here and now, timed, its raw output kept (window.__klRec = [])
  function record(job, key) {
    const t0 = performance.now(), { c, c2, name, p } = job, img = new ImageData(c.width, c.height), img2 = c2 ? new ImageData(c2.width, c2.height) : null;
    local(job.lib)[name](img.data, c.width, c.height, p, img2 && img2.data, mk2d);
    const ms = performance.now() - t0, raw = (im) => { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; k.getContext('2d').putImageData(im, 0, 0); return k; };
    window.__klRec.push({ key, ms, c: raw(img), c2: img2 && raw(img2) });
    put(job, img, img2);
  }

  function paint(c, lib, name, p = {}, after = null, c2 = null) {
    const job = { id: ++seq, c, c2, lib, name, p, after, group: cur };
    if (window.__klRec && X() && X().makeNoise) { record(job, klKey(job)); return c; }
    if (!OK || !X() || !X().makeNoise) { runHere(job); return c; }
    const B = window.ATLAS_KL, key = klKey(job), v = key && B && B[key];
    // (2026-12-09) a picture drawn once is kept on the device (the worker's Cache Storage, texgen-worker.js): the key also carries the
    // noise's own source, so a change to either draws it anew
    if (key && KEEP) job.keep = key + '-' + nzHash();
    if (v) {   // a baked one: the image(s), or the worker if they fail to load
      track(fromBake(job, key, v).catch(() => new Promise(res => { job.done = res; queue.push(job); pump(); })), c, c2);
      return c;
    }
    track(new Promise(res => { job.done = res; }), c, c2);
    queue.push(job); pump();
    return c;
  }
  function later(deps, c, fn) {
    const ds = deps.filter(Boolean).map(ready);
    if (!ds.some(Boolean) || !OK) { fn(c.getContext('2d'), c.width, c.height); touched(c); return c; }
    track(Promise.all(ds).then(() => { try { fn(c.getContext('2d'), c.width, c.height); } catch (e) { console.warn(e); } touched(c); }), c);
    return c;
  }
  const ready = c => (c && pend.get(c)) || null;
  function group(name, fn) { const old = cur; cur = name; try { return fn(); } finally { cur = old; } }
  function prioritize(names) {
    const hit = queue.filter(j => names.includes(j.group)); if (!hit.length) return;
    const rest = queue.filter(j => !names.includes(j.group)); queue.length = 0; queue.push(...hit, ...rest);
  }
  function busy(names) { return names.some(n => G.get(n) && G.get(n).size); }
  const settle = () => idle([...G.keys()]);   // everything started so far
  function idle(names) {
    const all = []; names.forEach(n => { const s = G.get(n); if (s) s.forEach(p => all.push(p)); });
    return all.length ? Promise.all(all).then(() => idle(names)) : Promise.resolve();
  }

  /* ---------- textures already on the GPU (a board shown before its pictures were done): upload again ---------- */
  const dirty = new Set(); let raf = 0;
  function touched(c) { dirty.add(c); if (!raf) raf = requestAnimationFrame(flush); }
  // (2026-12-02) every cached texture of that picture is marked, not only those in the room's scene at that moment: a board built
  // or uploaded ahead (the neighbours' preUpload, a board waiting for its swap, a heavy machine where the pictures come late)
  // kept the blank first upload for good — the shogi faces showed as solid black pieces on 今日の一問, on PC too
  function flush() {
    raf = 0; const T = X(); if (!T) { dirty.clear(); return; }
    let hit = false;
    const mark = t => { if (t && t.isTexture && dirty.has(t.image)) { t.needsUpdate = true; hit = true; } };
    const tc = T._texCache; if (tc) for (const k in tc) mark(tc[k]);
    const sc = T._scene && T._scene();
    if (sc) sc.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) for (const k in m) mark(m[k]); });
    dirty.clear(); if (hit && T.kick) T.kick(200);
  }

  /* ---------- gzip in a worker (the AI weights) ---------- */
  function gunzip(buf) {
    if (!OK || typeof DecompressionStream === 'undefined') return Promise.reject(new Error('no worker gunzip'));
    return new Promise((res, rej) => {
      let w; try { w = new Worker(SRC); } catch (e) { return rej(e); }
      w.onmessage = e => { w.terminate(); e.data && e.data.buf ? res(e.data.buf) : rej(new Error(e.data && e.data.err || 'gunzip')); };
      w.onerror = e => { w.terminate(); rej(e); };
      w.postMessage({ gz: buf }, [buf]);
    });
  }

  window.AtlasTexGen = { paint, later, ready, group, idle, settle, busy, prioritize, progress, gunzip, get on() { return OK; } };
})();
