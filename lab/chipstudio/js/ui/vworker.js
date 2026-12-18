/* BIT8YTE — the video export's helper, one of a few run side by side (js/ui/video.js keeps them busy).
   It renders the song's sound (the mix, or one channel alone for its scope) and draws frames of the video on its own
   canvas, so the page's thread only hands out the work and encodes. The core and video.js are loaded in it. */
'use strict';
let P = null, S = null, C = null, stage = 'fc', secs = 0, scene = null, cv = null, g = null;
const post = (m, tr) => self.postMessage(m, tr || []);

// the mix (48 kHz, both sides where the hardware is stereo) or a channel alone (16 kHz, as 16-bit at full scale)
function sound(m) {
  const r = new CS.Renderer(m.sr, 1024); r.setProject(P); r.setStage(stage); if (m.mute) r.setMute(new Set(m.mute)); else r.setFx(P);   // (the mix: the master's inserts)
  r.seq.load(C); r.seq.start(0); r.prime();
  const N = Math.round(secs * m.sr), out = new Float32Array(N), R = m.right && r.stereo ? new Float32Array(N) : null;
  let t0 = performance.now();
  for (let i = 0; i < N; i += 1024) {
    r.render(out, Math.min(1024, N - i), i, R);
    if (performance.now() - t0 > 100) { post({ type: 'prog', id: m.id, p: i / N }); t0 = performance.now(); }
  }
  if (!m.q) { post({ type: 'snd', id: m.id, L: out, R }, R ? [out.buffer, R.buffer] : [out.buffer]); return; }
  let pk = 0; for (let i = 0; i < N; i++) { const a = Math.abs(out[i]); if (a > pk) pk = a; }
  const q = new Int16Array(N), sc = pk > 1e-4 ? 32000 / pk : 0; for (let i = 0; i < N; i++) q[i] = out[i] * sc;
  post({ type: 'snd', id: m.id, pcm: q, live: pk > 1e-4, pk }, [q.buffer]);
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      importScripts(...m.scripts);
      const names = m.rhy; self.T = k => (k === 'rhy' ? names : null);   // the rhythm names, for the scopes' labels
      // the page's faces, so the text is drawn as on the page: each one loads when text needs it
      let fonts = !!self.fonts && typeof FontFace === 'function';
      if (fonts) for (const f of m.faces) { try { self.fonts.add(new FontFace(f.family, f.src, f.desc)); } catch (x) { /* that one */ } }
      const draw = fonts && typeof OffscreenCanvas === 'function' && !!new OffscreenCanvas(4, 4).getContext('2d') && typeof OffscreenCanvas.prototype.transferToImageBitmap === 'function';
      post({ type: 'ready', draw });
    } else if (m.type === 'song') {
      P = m.proj; S = m.song; stage = m.stage; C = CS.compile(P, S); secs = m.secs; post({ type: 'ok' });
    } else if (m.type === 'sound') sound(m);
    else if (m.type === 'scene') {
      const solo = {}; for (const id in m.len) solo[id] = { pcm: new Int16Array(0), off: 0, n: m.len[id] };
      const snd = { C, chans: m.chans, solo, secs: m.secs, frames: m.frames, env: m.env }, cc = m.cc;
      scene = CS.video.scene(m.style, P, S, snd, m.W, m.H, { ui: m.ui, mono: m.mono, style: m.style, chipColor: c => cc[c] || '#8b97a8' });
      cv = new OffscreenCanvas(m.W, m.H); g = cv.getContext('2d', { alpha: false });
      // every face the frames will need, before the first one
      const text = scene.text(); await Promise.all(m.fonts.map(f => self.fonts.load(f, text).catch(() => null)));
      post({ type: 'ok' });
    } else if (m.type === 'frames') {
      for (const id in m.sl) { const s = scene.snd.solo[id]; s.pcm = m.sl[id]; s.off = m.off; }
      for (let i = m.a; i < m.b; i++) {
        scene.draw(g, i / m.fps);
        const bm = cv.transferToImageBitmap(); post({ type: 'frame', i, bm }, [bm]);
      }
      post({ type: 'done', a: m.a });
    }
  } catch (err) { post({ type: 'err', msg: String((err && err.message) || err) }); }
};
