/* BITBOX CONSOLE — the ROM player page (lobby + player).
   Display: the picture always fills a 4:3 frame (こあ 2026-12-11「ドットバイドットじゃなくて4:3」), drawn sharp-bilinear
   (integer nearest-neighbour upscale, then a smooth fit) with optional scanlines, in one WebGL pass (2D canvas fallback).
   Latency (こあ 2026-12-11「ビシっと遅れないように」): inputs are read right before each emulated frame, frames are locked
   to the display's refresh when it is ~60 Hz or a multiple (no accumulator jitter), the canvas is low-latency (desynchronized), the
   audio buffer is kept short with rate control, and run-ahead (emulate one frame ahead, show it, roll back) removes
   the game's own one-frame input delay.                                                                             */
(function () {
'use strict';
const $ = (id) => document.getElementById(id);
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const isTouch = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && !matchMedia('(pointer: fine)').matches);
const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

/* ---------------- language ---------------- */
const LANGS = RETRO_LANGS.map((l) => l[0]);
let lang = (() => { let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {} if (!l) { const n = (navigator.language || 'ja').toLowerCase(); l = n.startsWith('zh') ? (/tw|hk|hant/.test(n) ? 'zh-TW' : 'zh') : n.slice(0, 2); } return LANGS.includes(l) ? l : 'en'; })();
const T = (k) => (RETRO_I18N[lang] && RETRO_I18N[lang][k]) || RETRO_I18N.en[k] || k;
const titleOf = (g) => g.title[lang] || (lang === 'ja' ? g.title.ja : g.title.en);
const ls = $('langSel');
RETRO_LANGS.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; ls.appendChild(o); });
ls.value = lang;
ls.addEventListener('change', () => { lang = ls.value; try { localStorage.setItem('aicoding-lang', lang); } catch (e) {} applyLang(); });
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T(e.dataset.t); });
  if (game) { { const S = (window.RETRO_SYSTEMS || []).find((x) => x.id === game.sys); $('ttl').innerHTML = '<span class="tn">' + esc(titleOf(game)) + '</span><small' + (S ? ` style="--sc:${S.color}"` : '') + '>' + esc(S ? S.tab : T(game.sys)) + '</small>'; } document.title = titleOf(game) + ' — ' + T(game.sys); buildPad(); }
  else { document.title = 'BITBOX CONSOLE — ' + T('lobbyT'); RetroPortal.render(); }
  if (ovKind) ovRefresh();
  showHint();
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- settings ---------------- */
const SET = Object.assign({ snd: true, scan: true, ra: true, spr: true }, LS.get('retro-set', {}));
const saveSet = () => LS.set('retro-set', SET);
function syncOpts() {
  $('optSnd').setAttribute('aria-pressed', SET.snd); $('optScan').setAttribute('aria-pressed', SET.scan);
  $('optRa').setAttribute('aria-pressed', SET.ra); $('optSpr').setAttribute('aria-pressed', SET.spr);
  $('optFull').setAttribute('aria-pressed', !!fsEl()); $('optFull').hidden = !canFull;
  document.body.classList.toggle('nocrt', !SET.scan);
}
$('btnOpt').onclick = (e) => { e.stopPropagation(); $('optPop').hidden = !$('optPop').hidden; };
document.addEventListener('pointerdown', (e) => { if (!$('optPop').hidden && !$('optPop').contains(e.target) && e.target !== $('btnOpt') && !e.target.closest('.lsel-pop')) $('optPop').hidden = true; });
$('optSnd').onclick = () => { SET.snd = !SET.snd; saveSet(); syncOpts(); applyVol(); };
$('optScan').onclick = () => { SET.scan = !SET.scan; saveSet(); syncOpts(); dirty = true; };
$('optRa').onclick = () => { SET.ra = !SET.ra; saveSet(); syncOpts(); };
// Famicom: lift the 8-sprites-a-line limit (こあ 2026-12-11, default on; off = as on real hardware)
$('optSpr').onclick = () => { SET.spr = !SET.spr; saveSet(); syncOpts(); if (M && (M.sys === 'nes' || M.sys === 'pce')) M.n.setSpriteLimit(!SET.spr); dirty = true; };
$('optFull').onclick = () => toggleFull();

/* ---------------- fullscreen (F) ---------------- */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFull() {
  if (!canFull) return;
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const d = document.documentElement; const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); }
}
['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { document.body.classList.toggle('fs', !!fsEl()); syncOpts(); layout(); }));
// in full screen the header slides away; it comes back when the mouse reaches the top
document.addEventListener('mousemove', (e) => { if (fsEl()) document.body.classList.toggle('showtop', e.clientY < 56); });

/* ---------------- lobby ---------------- */
const params = new URLSearchParams(location.search);
const game = RETRO_GAMES.find((g) => g.id === params.get('g')) || null;
const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>';
const avail = {};   // rom url → true / false (HEAD)
function checkRom(g) {
  if (g.rom in avail) return Promise.resolve(avail[g.rom]);
  return fetch(g.rom, { method: 'HEAD', cache: 'no-cache' }).then((r) => (avail[g.rom] = r.ok)).catch(() => (avail[g.rom] = false));
}
/* ---------------- audio ---------------- */
let ac = null, outNode = null, gainNode = null, audioOn = false, fill = 0, adj = 1, fillAt = 0, runAt = 0;
function audioInit() {
  if (ac) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { ac = new AC(); }
  audioGraph(ac).then((g) => { if (g && g.ctx === ac) { outNode = g.node; gainNode = g.gain; applyVol(); } });
}
// the gain and the worklet on a context (the worklet reports how full its queue is, ~every 40 ms)
function audioGraph(ctx) {
  const gain = ctx.createGain(); gain.connect(ctx.destination);
  if (ctx === ac) { gainNode = gain; applyVol(); }
  const st = () => { if (ctx !== ac) return; const on = ctx.state === 'running'; if (on && !audioOn) runAt = Date.now(); audioOn = on; showHint(); };
  ctx.onstatechange = st; st();
  if (!ctx.audioWorklet) return Promise.resolve(null);
  return ctx.audioWorklet.addModule('audio-worklet.js?v=1').then(() => {
    const node = new AudioWorkletNode(ctx, 'retro-out', { outputChannelCount: [2], numberOfInputs: 0 });
    node.connect(gain);
    node.port.onmessage = (e) => { if (node !== outNode) return; fill = e.data.fill; fillAt = Date.now(); };
    return { ctx, node, gain };
  }).catch(() => null);
}
function audioUnlock() { if (ac && ac.state !== 'running' && running && !paused) ac.resume().catch(() => {}); }
['pointerdown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, audioUnlock, true));
// The sound after the page was away (こあ2 2026-12-13「ブラウザからホームに戻って再び復活すると音が遅延することがある」, as BITBOX
// ARCADE does it, bitbox/js/chip.js Fresh): a phone can hand the context back with its output running far behind, or 'running' on a
// clock that stands still (the worklet then stops reporting, and what the emulator queued meanwhile would come out late). While the
// clock stands still nothing is queued (pushAudio); the first real tap / click / key after the page comes back (on phones and
// tablets; elsewhere only when the clock stands still) builds a new context and worklet in that gesture — which is what lets iOS
// start it — and closes the old one. The emulator is untouched: only the way out of the sound is new.
// (what tools/retro-fresh-test.js looks at: the context in use, the rebuilds)
window.RetroAudio = { get ctx() { return ac; }, get node() { return outNode; }, get frozen() { return acFrozen(); }, get on() { return running && !paused; }, log: [] };
const freshTouch = (() => { try { return matchMedia('(hover: none), (pointer: coarse)').matches; } catch (e) { return false; } })();
let acBack = false, acLast = 0, acAway = false;
// (the worklet reports every ~40 ms while its clock runs: none for 0.25 s since it last reported, or since the context started running, is a clock that stands still)
const acFrozen = () => !!(ac && outNode && ac.state === 'running' && Date.now() - Math.max(fillAt, runAt) > 250);
function audioFresh(why) {
  if (!ac || !outNode || document.hidden || ac.rebuilding) return;
  const back = acBack, fr = acFrozen();
  if (!back && !fr) return;
  acBack = false;
  if (Date.now() - acLast < 2000 || !(fr || freshTouch)) return;
  const AC = window.AudioContext || window.webkitAudioContext, old = ac, oldNode = outNode;
  let ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
  acLast = Date.now(); old.rebuilding = true;
  try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  try { const b = ctx.createBuffer(1, 1, ctx.sampleRate || 44100), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {}   // opens the output inside the gesture (iOS)
  audioGraph(ctx).then((g) => {
    old.rebuilding = false;
    if (!g || ac !== old) { try { ctx.close(); } catch (e) {} return; }
    ac = ctx; outNode = g.node; gainNode = g.gain; fill = 0; fillAt = 0; runAt = Date.now(); adj = 1; applyVol();
    if (!running || paused || document.hidden) ctx.suspend().catch(() => {});
    audioOn = ctx.state === 'running'; showHint();
    try { oldNode.disconnect(); } catch (e) {}
    old.onstatechange = null; old.close().catch(() => {});
    RetroAudio.log.push(why + (fr ? ' frozen' : ' back') + ' → ' + ctx.state); if (RetroAudio.log.length > 20) RetroAudio.log.shift();
  });
}
{
  const T = new Map();
  window.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, { capture: true, passive: true });
  window.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { const o = T.get(t.identifier); if (o && Math.hypot(t.clientX - o.x, t.clientY - o.y) > 10) o.m = true; } }, { capture: true, passive: true });
  window.addEventListener('touchend', (e) => { let tap = false; for (const t of e.changedTouches) { const o = T.get(t.identifier); T.delete(t.identifier); if (o && !o.m) tap = true; } if (tap) audioFresh('tap'); }, { capture: true, passive: true });
  window.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) T.delete(t.identifier); }, { capture: true, passive: true });
  window.addEventListener('click', () => audioFresh('click'), { capture: true, passive: true });
  window.addEventListener('keydown', (e) => { if (!e.repeat) audioFresh('key'); }, { capture: true, passive: true });
  window.addEventListener('mousedown', () => audioFresh('mouse'), { capture: true, passive: true });
  // away: the sound stops (the frames are already stopped by shared/focusgate.js); back: it goes on only if the game does
  const away = () => { if (acAway) return; acAway = true; if (ac) ac.suspend().catch(() => {}); };
  const shown = () => { if (!acAway) return; acAway = false; acBack = true; runAt = Date.now(); if (ac && running && !paused) { ac.resume().catch(() => {}); if (outNode) outNode.port.postMessage({ flush: 1 }); fill = 0; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else shown(); });
  window.addEventListener('pagehide', away); window.addEventListener('pageshow', () => { if (!document.hidden) shown(); });
}
// no zooming on a phone (こあ2 2026-12-12「コンソール、ダブルタップで拡大鏡になるので無効に」), same as BITBOX ARCADE
// (bitbox/js/app.js): iOS Safari ignores user-scalable=no, and a quick second tap on a button can still zoom despite
// touch-action, so the second of two taps close together is cancelled and its click handed to the button directly
// (the stick, A/B and SELECT/START work on pointerdown and need none); pinch / double-click zoom are refused. Several
// fingers at once (the stick held, A tapped) are only counted per finger lifted, which is what a double tap is
let tapT = 0;
window.addEventListener('touchend', (e) => {
  const t = e.timeStamp, el = e.target;
  if (e.touches.length === 0 && t - tapT < 400 && !(el.closest && el.closest('select,input,textarea'))) {
    e.preventDefault();
    const b = el.closest && el.closest('button,a,label');
    if (b && !b.closest('#pad')) b.click();
  }
  tapT = t;
}, { passive: false });
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
// no magnifier (loupe) on a phone (こあ2 2026-12-13「スマホ→まだプレイ中に拡大鏡が出る（Chrome」), same as BITBOX ARCADE: on
// iOS (Safari, and Chrome, which is WebKit there) holding a finger on the stick or a button, or tapping fast (a double tap
// held), brings up the text loupe even with user-select:none, and the double-tap guard above only acts once the finger
// lifts. Refusing touchstart stops it on every browser; the pad works on pointer events, which still arrive. The bare
// play area round the screen is covered too; the overlays, menus and the shelf keep their native taps and scrolling
const noLoupe = (el) => el && el.closest && (el.closest('#pad, #stage, #mzone, #jzone') || el.id === 'play');
window.addEventListener('touchstart', (e) => { if (noLoupe(e.target)) e.preventDefault(); }, { passive: false, capture: true });
document.addEventListener('selectstart', (e) => { const el = e.target.nodeType === 1 ? e.target : e.target.parentElement; if (!(el && el.closest && el.closest('input,textarea,select,[contenteditable]'))) e.preventDefault(); });
document.addEventListener('contextmenu', (e) => { if (noLoupe(e.target)) e.preventDefault(); });
function applyVol() { if (gainNode) gainNode.gain.value = SET.snd ? (game && game.sys === 'md' ? 0.9 : game && game.sys === 'neogeo' ? 1 : 1.25) : 0; }
// keep ~2 video frames of sound queued: enough to ride out a late frame, short enough not to lag
function rateControl() {
  if (!ac) return 1;
  const target = ac.sampleRate * 0.034;
  const e = (fill - target) / target;
  adj += (Math.max(-0.006, Math.min(0.006, e * 0.004)) - (adj - 1)) * 0.05;
  return adj;
}
function pushAudio(l, r) {
  if (!outNode || !audioOn || paused || !l.length || acFrozen()) return;
  if (fill > ac.sampleRate * 0.12) { outNode.port.postMessage({ flush: 1 }); fill = 0; }   // fell behind (tab stall): drop the backlog
  outNode.port.postMessage(r ? { l, r } : { l }, r ? [l.buffer, r.buffer] : [l.buffer]);
}

/* ---------------- machine ---------------- */
let M = null, running = false, paused = false, romBytes = null, dirty = false;
const disp = $('disp');
// The picture goes through WebGL when it can: one texture upload and one pass that does the sharp-bilinear fit and
// the scanlines together. The 2D canvas path below needed an upload, a full-size nearest upscale, a smooth downscale
// and 224 scanline strips every frame, about as much work as the emulation itself (こあ2 2026-12-12「スマホだと
// そこそこ熱くなる」); it stays as the fallback and looks the same.
const glv = glView(disp);
let dctx = glv ? null : disp.getContext('2d', { alpha: false, desynchronized: true });
const src = document.createElement('canvas'), sctx = glv ? null : src.getContext('2d', { alpha: false });
const big = document.createElement('canvas'), bctx = glv ? null : big.getContext('2d', { alpha: false });
let srcImg = null;

function glView(cv) {
  let gl = null;
  try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, desynchronized: true, preserveDrawingBuffer: false, powerPreference: 'low-power' }); } catch (e) {}
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || hp.precision < 16) return null;   // the fit needs pixel coordinates in the thousands
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // big = the integer nearest-neighbour upscale (k per axis) of the view; each output pixel is a bilinear sample of
  // it, as drawImage(big → box) did. Two neighbouring big pixels are either the same source pixel or two adjacent
  // ones, so that is one hardware-bilinear fetch of the source at its texel centre, moved by f only across an edge. Scanlines: the bottom bh rows of each source line's span, darkened by a
  // (the strip ends are Math.round of multiples of 1/224 or 1/240: +.001 keeps a float32 x.5 rounding up as in JS).
  const FS = `precision highp float;
uniform sampler2D t;uniform vec2 ts;uniform vec4 v;uniform vec2 k;uniform vec2 box;uniform vec3 sc;
void main(){
 vec2 o=vec2(gl_FragCoord.x,box.y-gl_FragCoord.y),bw=v.zw*k;
 vec2 u=o*bw/box-.5,i=floor(u),f=u-i;
 vec2 a=floor((clamp(i,vec2(0.),bw-1.)+.5)/k),b=floor((clamp(i+1.,vec2(0.),bw-1.)+.5)/k);
 vec2 s=v.xy+a+.5+step(a+.5,b)*f;
 vec3 c=texture2D(t,s/ts).rgb;
 if(sc.x>0.){float r=floor(o.y),y0=floor(r/sc.y);
  for(int j=-1;j<=1;j++){float e=floor((y0+float(j)+1.)*sc.y+.501);if(r>=e-sc.z&&r<e)c*=1.-sc.x;}}
 gl_FragColor=vec4(c,1.);}`;
  let prog, tex, U, tw = 0, th = 0;
  function init() {
    const sh = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    U = {}; for (const n of ['t', 'ts', 'v', 'k', 'box', 'sc']) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.t, 0); tw = th = 0;
  }
  try { init(); } catch (e) { return null; }
  let lost = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { try { init(); lost = false; dirty = true; } catch (e) {} });
  return {
    // fr: RGBA bytes, rows of `stride` pixels; v: the visible part; scan: [darkness, box rows per line, strip rows] or null
    draw(fr, stride, rows, v, k, bw, bh, scan) {
      if (lost) return;
      const bytes = new Uint8Array(fr.buffer, fr.byteOffset, stride * rows * 4);
      if (tw !== stride || th !== rows) { tw = stride; th = rows; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes); }
      else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      gl.viewport(0, 0, bw, bh);
      gl.uniform2f(U.ts, tw, th); gl.uniform4f(U.v, v.x, v.y, v.w, v.h); gl.uniform2f(U.k, k[0], k[1]); gl.uniform2f(U.box, bw, bh);
      gl.uniform3f(U.sc, scan ? scan[0] : 0, scan ? scan[1] : 1, scan ? scan[2] : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    clear() { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
  };
}

function nesMachine(rom) {
  const n = new RetroNES(rom, { sampleRate: ac ? ac.sampleRate : 48000, noSpriteLimit: SET.spr });
  const B = RetroNES.BTN;
  return {
    sys: 'nes', n, fps: 1789773 / 29780.5,
    BTN: { a: B.A, b: B.B, sel: B.SELECT, st: B.START, u: B.UP, d: B.DOWN, l: B.LEFT, r: B.RIGHT },
    setButtons(p, m) { n.setButtons(p, m); },
    runFrame(skip) { n.runFrame(skip); },   // (run-ahead: 1 = not shown, 2 = look-ahead, see nes.js runFrame)
    // the TV shows 224 of the 240 lines (top and bottom 8 hidden): the ROM keeps its HUD inside that
    view: { x: 0, y: 8, w: 256, h: 224 },
    frame() { return new Uint8ClampedArray(n.image.buffer); }, stride: 256,
    audio() { const s = n.takeSamples(); return { l: s }; },
    dropAudio() { n.takeSamples(); },
    setRate(a) { n.speedAdj = a; },
    reset() { n.reset(false); },
    hasBattery() { return n.hasBattery(); }, getSram() { return n.getSram().slice(); }, setSram(b) { n.setSram(b); },
    sramDirty() { const d = n.sramDirty; n.sramDirty = false; return d; },
    snap() { return n.snap(); }, unsnap(s) { n.unsnap(s); },
    ram() { return n.ram; },   // the 2 KB inside the console ($0000-$07FF)
    saveState() { return n.saveState(); }, loadState(s) { n.loadState(s); n.setSpriteLimit(!SET.spr); return true; },
  };
}
// PC ENGINE: the site's own core (pce/pce.js, written for it); its PSG mixed at the device rate already, the rate control
// as the NES's. Buttons I and II are 'i' and 'ii' (the touch pad prints them so); RUN is START
function pceMachine(rom) {
  const n = new RetroPCE(rom, { sampleRate: ac ? ac.sampleRate : 48000, noSpriteLimit: SET.spr });
  const B = RetroPCE.BTN;
  return {
    sys: 'pce', n, fps: 7159090 / 455 / 263,
    BTN: { i: B.I, ii: B.II, sel: B.SELECT, st: B.RUN, u: B.UP, d: B.DOWN, l: B.LEFT, r: B.RIGHT },
    setButtons(p, m) { n.setButtons(p, m); },
    runFrame(skip) { n.runFrame(skip); },   // (run-ahead: 2 = look-ahead, its sound not made)
    get view() { return { x: 0, y: 0, w: n.width, h: n.height }; },
    frame() { return new Uint8ClampedArray(n.fb.buffer); }, stride: RetroPCE.W,
    audio() { const s = n.takeSamples(), k = s.length >> 1, l = new Float32Array(k), r = new Float32Array(k); for (let i = 0; i < k; i++) { l[i] = s[2 * i]; r[i] = s[2 * i + 1]; } return { l, r }; },
    dropAudio() { n.takeSamples(); },
    setRate(a) { n.speedAdj = a; },
    reset() { n.reset(false); },
    hasBattery() { return true; }, getSram() { return n.bram.slice(); }, setSram(b) { n.setSram(b); },   // the 2 KB backup RAM
    sramDirty() { const d = n.bramDirty; n.bramDirty = false; return d; },
    snap() { return n.snap(); }, unsnap(s) { n.unsnap(s); },
    ram() { return n.ram; },   // the 8 KB work RAM ($2000-$3FFF)
    saveState() { return n.saveState(); }, loadState(s) { n.loadState(s); n.setSpriteLimit(!SET.spr); return true; },
  };
}
// NEOGEO (AES): Geolith with the CALMDUST BIOS (ng.js); the same band-limited resampler for its ~55.9 kHz stereo
async function ngMachine(rom) {
  const m = await RetroNG.create('ng/ngcore.wasm?v=3', 'ng/calmbios-aes.zip?v=2', rom);
  let rs = null, rsOut = 0;
  return Object.assign(m, {
    view: { x: 0, y: 0, w: 320, h: 224 },
    rateAdj: 1, setRate(a) { this.rateAdj = a; },
    audio() {
      const { n, data, rate } = m.raw(), out = ac ? ac.sampleRate : 48000;
      if (!rs || rsOut !== out) { rs = sincResampler(rate, out); rsOut = out; }
      return rs(n, data, rate / out * (m.rateAdj || 1) * (m.speed || 1));
    },
    dropAudio() { m.raw(); },
  });
}
async function mdMachine(rom) {
  const m = await RetroMD.create('md/mdcore.wasm?v=4', rom, { six: !!game.six });
  let rs = null, rsOut = 0;
  Object.defineProperty(m, 'view', { get() { return { x: 0, y: 0, w: m.w, h: m.h }; } });
  return Object.assign(m, {
    rateAdj: 1, setRate(a) { this.rateAdj = a; },
    // resample the core's ~53 kHz stereo to the device rate, band-limited, honouring the rate control
    audio() {
      const { n, data, rate } = m.raw(), out = ac ? ac.sampleRate : 48000;
      if (!rs || rsOut !== out) { rs = sincResampler(rate, out); rsOut = out; }
      return rs(n, data, rate / out * (m.rateAdj || 1) * (m.speed || 1));
    },
    dropAudio() { m.raw(); },   // a frame's sound that is not played (run-ahead): the resampler's place and history stay as they were
  });
}
// SUPER FAMICOM: LakeSnes (sfc.js); the DSP's 32 kHz stereo through the same band-limited resampler
// (a ROM with the marker "GTLANG" — GHOST TRAIN — takes the byte after it as the language it starts in while its
// battery RAM has none chosen: 1 Japanese, 0 English; set here from the site's)
function siteLang(rom) {
  const K = [71, 84, 76, 65, 78, 71];
  for (let i = rom.indexOf(71); i >= 0 && i < rom.length - 6; i = rom.indexOf(71, i + 1)) {
    let k = 1; while (k < 6 && rom[i + k] === K[k]) k++;
    if (k === 6) { const r = rom.slice(); r[i + 6] = lang === 'ja' ? 1 : 0; return r; }
  }
  return rom;
}
async function sfcMachine(rom) {
  const m = await RetroSFC.create('sfc/sfccore.wasm?v=1', siteLang(rom));
  let rs = null, rsOut = 0;
  Object.defineProperty(m, 'view', { get() { return { x: 0, y: 0, w: 256, h: m.h }; } });
  return Object.assign(m, {
    rateAdj: 1, setRate(a) { this.rateAdj = a; },
    audio() {
      const { n, data, rate } = m.raw(), out = ac ? ac.sampleRate : 48000;
      if (!rs || rsOut !== out) { rs = sincResampler(rate, out); rsOut = out; }
      return rs(n, data, rate / out * (m.rateAdj || 1) * (m.speed || 1));
    },
    dropAudio() { m.raw(); },
  });
}
// Band-limited resampler: Kaiser-windowed sinc, 32 taps, 1024 phases, cut-off 0.46 of the lower rate. Straight-line
// interpolation let everything above ~20 kHz and the images of the treble fold back into the audible band as a hiss
// over the cymbals and sound effects (こあ「効果音とかはちっちゃくなっただけでノイジーな感じは消えてない」).
function sincResampler(rateIn, rateOut) {
  const T = 32, H = T / 2, P = 1024, fc = Math.min(1, rateOut / rateIn) * 0.46, beta = 8.6;
  const i0 = x => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / 2 / k) * (x / 2 / k); s += t; } return s; };
  const tab = new Float32Array((P + 1) * T), ib = i0(beta);
  for (let p = 0; p <= P; p++) {
    let sum = 0;
    for (let j = 0; j < T; j++) {
      const t = j - (H - 1) - p / P, u = t / H;
      const w = Math.abs(u) >= 1 ? 0 : i0(beta * Math.sqrt(1 - u * u)) / ib;
      sum += (tab[p * T + j] = (t === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * t) / (Math.PI * t)) * w);
    }
    for (let j = 0; j < T; j++) tab[p * T + j] /= sum;
  }
  let hl = new Float32Array(T), hr = new Float32Array(T), pos = H - 1;
  return function (n, data, ratio) {   // data: interleaved stereo Int16; ratio: input samples per output sample
    const bl = new Float32Array(T + n), br = new Float32Array(T + n);
    bl.set(hl); br.set(hr);
    for (let i = 0; i < n; i++) { bl[T + i] = data[2 * i] / 32768; br[T + i] = data[2 * i + 1] / 32768; }
    const cnt = Math.max(0, Math.ceil((T + n - H - pos) / ratio)), l = new Float32Array(cnt), r = new Float32Array(cnt);
    let p = pos;
    for (let i = 0; i < cnt; i++, p += ratio) {
      const k = Math.floor(p), o = ((p - k) * P + 0.5 | 0) * T, b = k - (H - 1);
      let sl = 0, sr = 0;
      for (let j = 0; j < T; j++) { const c = tab[o + j]; sl += bl[b + j] * c; sr += br[b + j] * c; }
      l[i] = sl; r[i] = sr;
    }
    pos = p - n; hl = bl.slice(n, n + T); hr = br.slice(n, n + T);
    return { l, r };
  };
}

/* ---------------- input ---------------- */
// keyboard: arrows / WASD to move. Famicom: Z, Space, K = A · X, C, J = B · Enter = START · Shift, Backspace = SELECT.
// Mega Drive: A/Z = A · S/X/Space = B · D/C = C · Q W E = X Y Z · Enter = START · Shift = MODE.
// NEOGEO: Z/A/Space = A · X/S = B · C/D = C · V/F = D · Enter = START · Shift = SELECT · 5 = COIN · 9 = SERVICE ·
// F2 = TEST (the cabinet's own, as BITBOX ARCADE: the game's test mode, ng.js).
// Super Famicom: Z/Space = B · X = A · A = Y · S = X · Q W = L R · Enter = START · Shift = SELECT.   Esc / P: menu.  F: full screen.
const KEYS = {
  nes: { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r', KeyZ: 'a', Space: 'a', KeyK: 'a', KeyX: 'b', KeyC: 'b', KeyJ: 'b', Enter: 'st', ShiftLeft: 'sel', ShiftRight: 'sel', Backspace: 'sel' },
  md: { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyZ: 'a', KeyA: 'a', KeyX: 'b', KeyS: 'b', Space: 'b', KeyC: 'c', KeyD: 'c', KeyQ: 'x', KeyW: 'y', KeyE: 'z', Enter: 'st', ShiftLeft: 'mode', ShiftRight: 'mode' },
  sfc: { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyZ: 'b', Space: 'b', KeyX: 'a', KeyA: 'y', KeyS: 'x', KeyQ: 'lb', KeyW: 'rb', Enter: 'st', ShiftLeft: 'sel', ShiftRight: 'sel' },
  pce: { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r', KeyZ: 'i', Space: 'i', KeyK: 'i', KeyX: 'ii', KeyC: 'ii', KeyJ: 'ii', Enter: 'st', ShiftLeft: 'sel', ShiftRight: 'sel', Backspace: 'sel' },
  neogeo: { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyZ: 'a', KeyA: 'a', Space: 'a', KeyX: 'b', KeyS: 'b', KeyC: 'c', KeyD: 'c', KeyV: 'x', KeyF: 'x', Enter: 'st', ShiftLeft: 'sel', ShiftRight: 'sel', Digit5: 'coin', Numpad5: 'coin', Digit9: 'svc', Numpad9: 'svc', F2: 'test' },
};
// a game can swap keys round (games.js keys): ぺったんたん！ jumps with X and fans with Z, as on BITBOX ARCADE (こあ2 2026-12-14)
const keyOf = (code) => (game.keys && game.keys[code]) || KEYS[game.sys][code];
const zxSwap = () => !!(game && game.keys && game.keys.KeyZ);
const held = new Set(), tapped = new Set(); let touchHeld = new Set();   // tapped: pressed since the last frame (a quick tap still counts once)
// standard gamepad → console buttons, laid out like the original pads (Famicom: B left of A; Mega Drive: A B C in a row)
const PADMAP = {
  nes: [[0, 'b'], [2, 'b'], [1, 'a'], [3, 'a'], [8, 'sel'], [9, 'st'], [12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']],
  md: [[2, 'a'], [0, 'b'], [1, 'c'], [4, 'x'], [3, 'y'], [5, 'z'], [8, 'mode'], [9, 'st'], [12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']],
  // NEOGEO: A B C D round the face (the NEOGEO CD pad's diamond: A left... here A bottom, B right, C left, D top)
  // Super Famicom: the face buttons where they sit on its pad (B bottom, A right, Y left, X top), L R on the shoulders
  sfc: [[0, 'b'], [1, 'a'], [2, 'y'], [3, 'x'], [4, 'lb'], [5, 'rb'], [8, 'sel'], [9, 'st'], [12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']],
  // PC Engine: II left of I, as on its pad (as the Famicom's B and A)
  pce: [[0, 'ii'], [2, 'ii'], [1, 'i'], [3, 'i'], [8, 'sel'], [9, 'st'], [12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']],
  neogeo: [[0, 'a'], [1, 'b'], [2, 'c'], [3, 'x'], [8, 'sel'], [9, 'st'], [12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']],
};
// a game can lay the face buttons out like its arcade original (games.js padFace)
function padMap() {
  const base = PADMAP[game.sys], f = game.padFace;
  if (!f) return base;
  const out = base.filter(([, n]) => !(n in f));
  for (const n of Object.keys(f)) if (n !== 'show' && f[n]) for (const i of f[n]) out.push([i, n]);
  return out;
}
let padPrev = {};
// a card closed by a pad button (つづける with A): what is held then is kept from the game until it is let go, or the
// press that chose would reach the game as a jump on the next frame
let padQuiet = false; const quiet = {};
function readPads() {
  const out = [new Set(), new Set()];
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const takeQuiet = padQuiet; padQuiet = false;   // (a card the pad closes below sets it again, for the next read)
  let port = 0;
  for (const p of gps) {
    if (!p || port > 1) continue;
    const s = out[port], map = padMap();
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const q = quiet[p.index] || (quiet[p.index] = new Set());
    if (takeQuiet) { q.clear(); p.buttons.forEach((b, i) => { if (b && b.pressed) q.add(i); }); if (Math.hypot(ax, ay) > 0.45) q.add('stick'); }
    for (const i of q) if (i === 'stick' ? Math.hypot(ax, ay) <= 0.45 : !(p.buttons[i] && p.buttons[i].pressed)) q.delete(i);
    for (const [i, n] of map) if (p.buttons[i] && p.buttons[i].pressed && !q.has(i)) s.add(n);
    if (!q.has('stick')) { if (ax < -0.45) s.add('l'); if (ax > 0.45) s.add('r'); if (ay < -0.45) s.add('u'); if (ay > 0.45) s.add('d'); }
    // the pad's own buttons for the page. The menu (ポーズ): Home (16), or SELECT + START together (the console's own START
    // alone stays the game's; most browsers never hand the Home button to a page). On a card (title / pause / help): the
    // d-pad or the stick moves, A・B (bottom/right) or START choose, X・Y (left/top) or SELECT step back — as in BITBOX ARCADE.
    // The cards are worked while the machine is stopped too (loop calls readPads then)
    const now = {}; for (let i = 0; i < p.buttons.length; i++) now[i] = p.buttons[i] && p.buttons[i].pressed;
    const pr = padPrev[p.index] || {}, edge = (i) => now[i] && !pr[i];
    now.ay = ay < -0.6 ? -1 : ay > 0.6 ? 1 : 0;
    if (!ovKind && running && (edge(16) || (now[8] && now[9] && (edge(8) || edge(9))))) { s.clear(); pause(); }
    else if (ovKind) {
      if (edge(16) && running) togglePause();
      else if (edge(0) || edge(1) || (edge(9) && !now[8])) ovGo();
      else if (edge(2) || edge(3) || (edge(8) && !now[9])) ovBack();
      else if (edge(12) || (now.ay < 0 && pr.ay !== now.ay)) ovMove(-1);
      else if (edge(13) || (now.ay > 0 && pr.ay !== now.ay)) ovMove(1);
    }
    padPrev[p.index] = now;
    port++;
  }
  return out;
}
function maskOf(set) { let m = 0; for (const n of set) m |= M.BTN[n] || 0; return m; }
function inputs() {
  mzTick();
  const pads = readPads();
  const p1 = new Set([...held, ...tapped, ...touchHeld, ...pads[0]]); tapped.clear();
  if (testHold > 0) { testHold--; p1.add('test'); }   // the menu's テストモード: the TEST button held a few frames
  // a real pad cannot press opposite directions at once; games can glitch on it
  if (p1.has('l') && p1.has('r')) { p1.delete('l'); p1.delete('r'); }
  if (p1.has('u') && p1.has('d')) { p1.delete('u'); p1.delete('d'); }
  M.setButtons(0, running && !paused && !ovKind ? maskOf(p1) : 0);
  M.setButtons(1, running && !paused && !ovKind ? maskOf(pads[1]) : 0);
}
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { toggleFull(); e.preventDefault(); return; }
  if (!game) return;
  if (ovKind) {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { ovMove(-1); e.preventDefault(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { ovMove(1); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ' || (zxSwap() && e.code === 'KeyX')) { if (!e.repeat) ovGo(); e.preventDefault(); }
    else if ((e.code === 'Escape' || e.code === 'KeyP') && ovKind === 'pause') { resume(); e.preventDefault(); }
    else if ((e.code === 'Escape' || e.code === 'KeyH') && ovKind === 'help') { if (!e.repeat) ovGo(); e.preventDefault(); }
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyP') && running) { if (!e.repeat) togglePause(); e.preventDefault(); return; }
  if (e.code === 'KeyH' && !e.repeat) { helpCard(); e.preventDefault(); return; }
  const k = keyOf(e.code);
  if (k) { held.add(k); tapped.add(k); e.preventDefault(); }
}, true);
window.addEventListener('keyup', (e) => { if (!game) return; const k = keyOf(e.code); if (k) { held.delete(k); e.preventDefault(); } }, true);
window.addEventListener('blur', () => { held.clear(); });

/* ---------------- turned sideways ---------------- */
// a phone locked upright can still play sideways (こあ2 2026-12-12「コンソールは縦固定でも横向きに出来るボタンを」), as in
// BITBOX ARCADE (bitbox/js/app.js): the whole page is turned a quarter clockwise (the phone's top edge on the left, its
// home side on the right) and laid out as if the window were landscape. Layout works in those turned coordinates
// (VW × VH); finger positions from the browser are turned back with toL() (hit-testing, elementFromPoint, needs none)
let rotOn = (() => { try { return localStorage.getItem('retro-rot') === '1'; } catch (e) { return false; } })();
const isRot = () => !!game && isTouch && rotOn && innerHeight > innerWidth;
const VW = () => isRot() ? innerHeight : innerWidth, VH = () => isRot() ? innerWidth : innerHeight;
const toL = (x, y) => isRot() ? [y, innerWidth - x] : [x, y];
function applyRot() {
  const b = document.body, r = isRot();
  b.classList.toggle('rot', r);
  b.style.width = r ? innerHeight + 'px' : ''; b.style.height = r ? innerWidth + 'px' : '';
  $('btnRot').setAttribute('aria-pressed', rotOn);
  $('btnRot').hidden = !game || !isTouch || innerWidth > innerHeight;   // only a phone held upright needs it
}
$('btnRot').addEventListener('click', (e) => { e.stopPropagation(); rotOn = !rotOn; try { localStorage.setItem('retro-rot', rotOn ? '1' : '0'); } catch (err) {} $('optPop').hidden = true; layout(); });

/* touch pad */
const stick = { id: null, ox: 0, oy: 0 };   // the relative stick's finger and centre (see stickDirs)
function buildPad() {
  if (!game) return;
  if (stick.id !== null) { touches.delete(stick.id); stickEnd(); }
  $('pbtns').innerHTML = game.pad.map(([b, lbl], i) => `<button class="pb c${i + 1}" data-b="${b}"><span>${b.toUpperCase()}</span><small>${esc(T(lbl))}</small></button>`).join('');
  $('psmall').innerHTML = game.small.map(([b, lbl]) => `<button class="sb" data-b="${b}">${esc(T(lbl === 'start' ? 'start_' : lbl).toUpperCase())}</button>`).join('');
}
const touches = new Map();   // pointerId → button names
// the stick is relative (こあ2 2026-12-12「操作レバーの操作がしづらいので相対移動っぽいレバーに」): where the finger lands
// is the centre, and the way it slides from there picks the direction — wherever it goes, off the ring too (the finger
// is followed until it lifts). The centre trails the finger once it is more than a reach away, so turning back
// answers at once instead of first sliding all the way home
function stickDirs(x, y) {
  [x, y] = toL(x, y);
  const w = $('dpad').offsetWidth || 150, reach = w * 0.26, dead = w * 0.085;
  let dx = x - stick.ox, dy = y - stick.oy, d = Math.hypot(dx, dy);
  if (d > reach) { stick.ox = x - dx / d * reach; stick.oy = y - dy / d * reach; dx = x - stick.ox; dy = y - stick.oy; d = reach; }
  const s = new Set();
  if (d >= dead) {
    const a = Math.atan2(dy, dx) * 180 / Math.PI;   // 8 ways, diagonals in 45° wedges around the corners
    if (a > -157.5 && a < -22.5) s.add('u'); if (a > 22.5 && a < 157.5) s.add('d');
    if (a > 112.5 || a < -112.5) s.add('l'); if (a > -67.5 && a < 67.5) s.add('r');
  }
  const k = Math.min(1, d / reach) * w * 0.2;   // the knob leans the way the finger slides
  $('dpad').querySelector('b').style.transform = d ? `translate(calc(-50% + ${(dx / d * k).toFixed(1)}px), calc(-50% + ${(dy / d * k).toFixed(1)}px))` : '';
  return s;
}
function stickEnd() { stick.id = null; $('dpad').querySelector('b').style.transform = ''; $('dpad').classList.remove('act'); }
function padFrom(e) {
  const b = e.target.closest && e.target.closest('[data-b]');
  return new Set(b ? [b.dataset.b] : []);
}
function padUpdate() {
  const was = touchHeld;
  touchHeld = new Set(); for (const s of touches.values()) for (const b of s) touchHeld.add(b);
  for (const b of touchHeld) if (!was.has(b)) tapped.add(b);   // a flick shorter than a frame still counts once
  document.querySelectorAll('#dpad i').forEach((i) => i.classList.toggle('on', touchHeld.has(i.className.split(' ')[0])));
  document.querySelectorAll('#pad [data-b]').forEach((b) => b.classList.toggle('on', touchHeld.has(b.dataset.b)));
}
const pad = $('pad');
pad.addEventListener('pointerdown', (e) => {
  if (e.target === pad) return; e.preventDefault();
  if (e.target.closest('#dpad') && stick.id === null) {
    // a finger landing on the ring, away from the middle, means that way at once (a tap on the stick's top is up, as on
    // a real pad: menus are worked by taps — こあ2 2026-12-13「ファミコンモードセレクト…上下でも切り替えられるように」, on
    // a phone the tap gave nothing); landing in the middle, the slide from there picks the way as before
    const dp = $('dpad'), r = dp.getBoundingClientRect(), [cx, cy] = toL(r.left + r.width / 2, r.top + r.height / 2), [fx, fy] = toL(e.clientX, e.clientY);
    stick.id = e.pointerId; [stick.ox, stick.oy] = Math.hypot(fx - cx, fy - cy) > (dp.offsetWidth || 150) * 0.2 ? [cx, cy] : [fx, fy]; dp.classList.add('act');
    try { $('dpad').setPointerCapture(e.pointerId); } catch (x) {}
    touches.set(e.pointerId, stickDirs(e.clientX, e.clientY));
  } else {
    try { e.target.releasePointerCapture && e.target.releasePointerCapture(e.pointerId); } catch (x) {}
    touches.set(e.pointerId, padFrom(e));
  }
  padUpdate(); if (ovKind) ovGo();
});
pad.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  if (e.pointerId === stick.id) { touches.set(e.pointerId, stickDirs(e.clientX, e.clientY)); padUpdate(); return; }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  touches.set(e.pointerId, el && pad.contains(el) && !el.closest('#dpad') ? padFrom({ target: el }) : new Set()); padUpdate();
});
['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((ev) => pad.addEventListener(ev, (e) => {
  if (e.pointerId === stick.id) { if (ev === 'pointerleave') return; stickEnd(); }
  if (touches.delete(e.pointerId)) padUpdate();
}));
pad.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- the halves of the screen (game.touchHalf) ---------------- */
// ぺったんたん！ (こあ2 2026-12-15「ぺったんも左半分は同じ、右側どこでもタップでジャンプ」「コンソールも同じ操作系で」), as BITBOX
// ARCADE: the left half of the screen is a lever with nothing drawn — where a finger lands is the middle, the way it
// slides from there is the direction — and a touch anywhere on the right half is jump; the buttons stay, see-through,
// over the right half (the fan; jump too, so it is plain what moves the story on). The lever gives four ways, sideways
// first, so a thumb along a floor that wanders up or down does not catch a ladder (こあ2「上下移動の誤爆…はしごのところ」).
// Where up or down does something the cartridge says so (games.js nearRam: each ROM marks in work RAM 'T' 'N', 1 at a
// ladder / a pole / on one, a count of play frames; romNear below), and the lever loosens there as ARCADE's touchNear
// (こあ2 2026-12-15「スマホコンソール…ぺったんのハシゴに上りづらい」): a way 30° off level turns up / down (a short quick
// slide too, 8 px), back sideways only under 20°; away from them as ARCADE: from rest 50°, walking 62° or a quick slide
// (14 px), back under 38°. The finger held still is looked at again every frame (mzTick), so a slide held up-and-across
// catches the ladder as Pyon reaches it. Without the mark (another ROM) a middle setting: from rest 40°, walking past
// 50° or a quick slide (10 px), back sideways under 30°
const half = () => !!(game && game.touchHalf && isTouch && running);
const mz = $('mzone'), jz = $('jzone'), MZ_REACH = 34, MZ_DEAD = 8, MZ_FLICK_MS = 220;
const TANd = (a) => Math.tan(a * Math.PI / 180);
// [from rest, walking → up / down, up / down → sideways, flick px, a sideways flick turns back]
const MZ_NEAR = [TANd(30), TANd(30), TANd(20), 8, false], MZ_AWAY = [TANd(50), TANd(62), TANd(38), 14, true], MZ_MID = [TANd(40), TANd(50), TANd(30), 10, true];
const jumpKey = game && game.pad && (game.pad.find(([, l]) => l === 'jump') || [])[0];
const mzs = { id: null, ox: 0, oy: 0, ax: 0, last: null, ry: null, rh: null, cx: 0, cy: 0 };
// the cartridge's mark (read after each emulated frame, frameStep): null = none (no nearRam, or not seen), else near
let romNear = null, nearSeq = -1, nearStale = 0;
function readNear() {
  const a = game && game.nearRam; if (a == null || !M || !M.ram) return;
  const r = M.ram();
  if (r[a] === 84 && r[a + 1] === 78) {   // 'T' 'N'
    if (r[a + 3] !== nearSeq) { nearSeq = r[a + 3]; nearStale = 0; romNear = r[a + 2] === 1; }
    else if (++nearStale > 2) romNear = false;   // not playing (a menu, the stage card, a pause)
  } else romNear = null;
}
function mzRun(r, v, now) { return r && Math.sign(r.v) === Math.sign(v) && now - r.t < MZ_FLICK_MS ? { v: r.v + v, t: r.t } : { v, t: now }; }
function mzDirs(cx, cy) {
  mzs.cx = cx; mzs.cy = cy;
  const [x, y] = toL(cx, cy), now = performance.now(), m = mzs, K = romNear === null ? MZ_MID : romNear ? MZ_NEAR : MZ_AWAY;
  if (m.last) { const sx = x - m.last[0], sy = y - m.last[1];
    if (Math.abs(sy) > Math.abs(sx) * 2) { m.ry = mzRun(m.ry, sy, now); m.rh = null; }
    else if (Math.abs(sx) > Math.abs(sy) * 2) { m.rh = mzRun(m.rh, sx, now); m.ry = null; } }
  m.last = [x, y];
  let dx = x - m.ox, dy = y - m.oy, d = Math.hypot(dx, dy);
  if (d > MZ_REACH) { m.ox = x - dx / d * MZ_REACH; m.oy = y - dy / d * MZ_REACH; dx = x - m.ox; dy = y - m.oy; d = MZ_REACH; }
  const s = new Set();
  if (d < MZ_DEAD) m.ax = 0;
  else {
    const ax = Math.abs(dx), ay = Math.abs(dy), live = (r) => r && now - r.t < MZ_FLICK_MS && Math.abs(r.v) >= K[3];
    if (m.ax === 1) { if (ay > ax * K[1] || live(m.ry)) { m.ax = 2; m.ox = x; if (live(m.ry)) m.oy = y - Math.sign(m.ry.v) * MZ_DEAD * 2; } }
    else if (m.ax === 2) { if (ay < ax * K[2] || (K[4] && live(m.rh))) { m.ax = 1; m.oy = y; if (K[4] && live(m.rh)) m.ox = x - Math.sign(m.rh.v) * MZ_DEAD * 2; } }
    else m.ax = ay > ax * K[0] ? 2 : 1;
    dx = x - m.ox; dy = y - m.oy; d = Math.hypot(dx, dy);
    if (m.ax === 1 && dx) s.add(dx > 0 ? 'r' : 'l'); else if (m.ax === 2 && dy) s.add(dy > 0 ? 'd' : 'u');
  }
  { const gx = s.has('r') - s.has('l'), gy = s.has('d') - s.has('u'), dp = $('dpad'), gk = (dp.offsetWidth || 150) * 0.2;
    dp.querySelector('b').style.transform = gx || gy ? `translate(calc(-50% + ${gx * gk}px), calc(-50% + ${gy * gk}px))` : ''; dp.classList.add('act'); }
  mz.querySelector('i').style.transform = `translate(${m.ox.toFixed(1)}px, ${m.oy.toFixed(1)}px)`;
  const k = d ? Math.min(d, MZ_REACH) * 0.7 / d : 0;
  mz.querySelector('b').style.transform = `translate(${(m.ox + dx * k).toFixed(1)}px, ${(m.oy + dy * k).toFixed(1)}px)`;
  return s;
}
// the finger held still: looked at again every frame, as the cartridge's mark changes under it (inputs)
function mzTick() { if (mzs.id !== null && half()) { touches.set(mzs.id, mzDirs(mzs.cx, mzs.cy)); padUpdate(); } }
function mzEnd() { if (mzs.id !== null) { touches.delete(mzs.id); if (stick.id === null) stickEnd(); } Object.assign(mzs, { id: null, ax: 0, last: null, ry: null, rh: null }); mz.classList.remove('act'); }
mz.addEventListener('pointerdown', (e) => {
  e.preventDefault(); if (mzs.id !== null) return;
  mzs.id = e.pointerId; [mzs.ox, mzs.oy] = toL(e.clientX, e.clientY); mz.classList.add('act');
  try { mz.setPointerCapture(e.pointerId); } catch (x) {}
  touches.set(e.pointerId, mzDirs(e.clientX, e.clientY)); padUpdate();
});
mz.addEventListener('pointermove', (e) => { if (e.pointerId === mzs.id) { touches.set(e.pointerId, mzDirs(e.clientX, e.clientY)); padUpdate(); } });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => mz.addEventListener(ev, (e) => { if (e.pointerId === mzs.id) { mzEnd(); padUpdate(); } }));
const jzIds = new Set();
jz.addEventListener('pointerdown', (e) => {
  e.preventDefault(); if (!jumpKey) return;
  jzIds.add(e.pointerId); try { jz.setPointerCapture(e.pointerId); } catch (x) {}
  const [x, y] = toL(e.clientX, e.clientY); jz.querySelector('i').style.transform = `translate(${(x - jz.offsetLeft).toFixed(1)}px, ${(y - jz.offsetTop).toFixed(1)}px)`; jz.classList.add('act');
  touches.set(e.pointerId, new Set([jumpKey])); padUpdate();
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => jz.addEventListener(ev, (e) => {
  if (!jzIds.delete(e.pointerId)) return; touches.delete(e.pointerId); if (!jzIds.size) jz.classList.remove('act'); padUpdate();
}));
function halfShow() {
  // the lever is still drawn in its place, see-through and not to be held (a finger anywhere on the left half is the
  // lever), its arrows (padUpdate) and knob (mzDirs) showing the way held, so a first-timer sees there is a lever
  // (こあ2 2026-12-15「ゲーム開始時に操作レバーが無いのが初見の人からすると違和感ありあり」), as BITBOX ARCADE
  const on = half(); mz.hidden = jz.hidden = !on; $('dpad').classList.toggle('guide', on); pad.classList.toggle('half', on);
  if (!on) { mzEnd(); for (const id of jzIds) touches.delete(id); jzIds.clear(); jz.classList.remove('act'); }
  else if (stick.id !== null) { touches.delete(stick.id); stickEnd(); }
}

/* ---------------- display ---------------- */
let boxW = 0, boxH = 0, dpr = 1;
// a touch screen held sideways, or turned with btnRot (こあ2 2026-12-15「スマホ横画面、レイアウトがおかしくなってます」), as BITBOX
// ARCADE (bitbox/js/app.js lsp / placeTop / placePad): the header bar folds away into two short columns of icons at the
// left and right edges, the screen takes the whole height, and the stick and buttons sit low in the margins beside it —
// laid over the screen's lower corners when the margins are narrow (a little: a bit see-through; a lot: smaller, outlines
// only). Before, the bar stayed and the screen kept room for a stick at each side: on a phone a small screen, and with
// the halves of the screen (no stick drawn) the buttons pushed onto its edge
const LSP_SIDE = 54;   // the narrowest margin kept beside the screen: the icon columns never cover it
const HB_L = ['btnRot', 'btnHelp', 'btnSave'], HB_R = ['btnPause', 'btnOpt', 'home'];
function placeTop(on) {
  document.body.classList.toggle('lsp', on);
  for (const col of [HB_L, HB_R]) {
    let y = 8;
    for (const id of col) { const el = $(id); if (!on) { el.style.top = ''; continue; } el.style.top = y + 'px'; if (!el.hidden) y += 44; }
  }
}
function layout() {
  if (!game) return;
  applyRot();
  const W = VW(), H = VH();
  const touch = isTouch, portrait = H > W, lsp = touch && running && !portrait;
  placeTop(lsp);
  const hdr = fsEl() || lsp ? 0 : 46;
  $('pad').hidden = !touch || !running;
  halfShow();
  let aw = W - 16, ah = H - hdr - 16, top = hdr + 8;
  if (touch && running) {
    if (portrait) { ah = Math.min(ah, (H - hdr) * 0.56); }
    else { aw = W - 2 * LSP_SIDE; ah = H - 6; top = 3; }
  }
  // 4:3 always
  let w = Math.min(aw, ah * 4 / 3), h = w * 3 / 4;
  w = Math.floor(w); h = Math.floor(h);
  const st = $('stage');
  st.style.width = w + 'px'; st.style.height = h + 'px';
  st.style.left = Math.round((W - w) / 2) + 'px';
  st.style.top = Math.round(touch && running && portrait ? top : top + (ah - h) / 2) + 'px';
  if (touch && running) {
    const p = $('pad');
    if (portrait) {
      const y0 = top + h + 10, room = H - y0 - 14;
      const dp = Math.max(110, Math.min(170, room * 0.82, W * 0.42));
      p.style.top = y0 + 'px'; p.style.height = room + 'px'; p.style.bottom = '';
      p.style.setProperty('--dp', dp + 'px'); p.style.setProperty('--pbs', Math.round(dp * 0.52) + 'px');
      p.classList.remove('over', 'pghost');
    } else {
      // what each margin has to hold: the stick at the left (none with the halves of the screen), A and B at the right
      let dp = Math.max(104, Math.min(156, H * 0.42)), pbs = Math.min(78, dp * 0.52);
      const gut = (W - w) / 2, half = p.classList.contains('half'), nb = game.pad.length, row = nb * pbs + (nb - 1) * 12;
      const ov = (half ? row : Math.max(dp, row)) + 14 - gut, ghost = ov > 44;
      if (ghost) { dp = Math.min(dp, 128); pbs = Math.min(pbs, 62); }
      p.classList.toggle('over', ov > 0); p.classList.toggle('pghost', ghost);   // (not 'ghost': portal.css has a .ghost, the empty slot on the rack)
      p.style.top = ''; p.style.bottom = Math.round(Math.max(8, H * 0.04)) + 'px'; p.style.height = 'auto';
      p.style.setProperty('--dp', dp + 'px'); p.style.setProperty('--pbs', Math.round(pbs) + 'px');
    }
  }
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  boxW = Math.round(w * dpr); boxH = Math.round(h * dpr);
  if (disp.width !== boxW || disp.height !== boxH) { disp.width = boxW; disp.height = boxH; }
  const hb = $('hint'); hb.style.top = (parseFloat(st.style.top) + h + (touch && running ? -50 : 14)) + 'px';
  dirty = true;
}
window.addEventListener('resize', layout);
function draw() {
  if (!M) return;
  const v = M.view, fr = M.frame();
  if (glv) {
    const kx = Math.max(1, Math.ceil(boxW / v.w)), ky = Math.max(1, Math.ceil(boxH / v.h)), rh = boxH / v.h;
    const scan = SET.scan && rh >= 2 ? [rh >= 3 ? 0.34 : 0.24, rh, Math.max(1, Math.round(rh * 0.4))] : null;
    glv.draw(fr, M.stride, v.y + v.h, v, [kx, ky], boxW, boxH, scan);
    dirty = false; return;
  }
  if (src.width !== M.stride || src.height !== (v.y + v.h)) { src.width = M.stride; src.height = v.y + v.h; srcImg = null; }
  if (!srcImg) srcImg = sctx.createImageData(M.stride, v.y + v.h);
  srcImg.data.set(fr.subarray(0, srcImg.data.length));
  sctx.putImageData(srcImg, 0, 0);
  // sharp-bilinear: nearest-neighbour to the integer multiple at or above the target, then one smooth step down
  const kx = Math.max(1, Math.ceil(boxW / v.w)), ky = Math.max(1, Math.ceil(boxH / v.h));
  if (big.width !== v.w * kx || big.height !== v.h * ky) { big.width = v.w * kx; big.height = v.h * ky; }
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(src, v.x, v.y, v.w, v.h, 0, 0, big.width, big.height);
  dctx.imageSmoothingEnabled = true; dctx.imageSmoothingQuality = 'medium';
  dctx.drawImage(big, 0, 0, boxW, boxH);
  if (SET.scan) {
    const rh = boxH / v.h;
    if (rh >= 2) {
      // a dark band under every source line (40% of the line), as on a CRT
      dctx.fillStyle = 'rgba(0,0,0,' + (rh >= 3 ? 0.34 : 0.24) + ')';
      const bh = Math.max(1, Math.round(rh * 0.4));
      for (let y = 0; y < v.h; y++) dctx.fillRect(0, Math.round((y + 1) * rh) - bh, boxW, bh);
    }
  }
  dirty = false;
}

/* ---------------- main loop ---------------- */
let last = 0, acc = 0, syncAcc = 0, rafHz = [], syncMode = false, syncK = 1, rafMed = 60, raRun = false;
// run-ahead's cost is watched in play too: the start's measure is taken on a light screen, and a busy scene (the Super
// Famicom's PPU drawn pixel by pixel with many sprites, colour math and windows) can cost twice as much. When the two
// frames take more than 11 ms on average over the last half second, run-ahead is dropped for this session
// (こあ 2026-12-17「おばけの隊列が来るとめちゃフレームレート落ちます」)
let raCost = 0, raN = 0;
function frameStep(show) {
  inputs();
  const ra = SET.ra && raRun, t0 = ra && show ? performance.now() : 0;
  if (ra) {
    // run-ahead: emulate this frame for real (keep its sound), then one more with the same input and show that,
    // and roll back. What you press appears one frame sooner than the game itself would show it.
    // Mega Drive: the real frame skips drawing the planes (its picture is never shown) and the look-ahead frame skips
    // the sound synthesis (its sound is thrown away): about a third less work a frame, same picture and sound
    // (こあ2 2026-12-12「スマホだとそこそこ熱くなる」). Other machines ignore the argument.
    M.runFrame(1); readNear(); const a = M.audio(); pushAudio(a.l, a.r);
    if (show) { const sn = M.snap(); M.runFrame(2); M.dropAudio(); draw(); M.unsnap(sn); }
    if (show) { raCost += performance.now() - t0; if (++raN >= 30) { if (raCost / raN > 11) raRun = false; raCost = 0; raN = 0; } }   // the look-ahead frame's sound is thrown away without touching the resampler (it kept its last sample and phase: a click every frame, こあ「BGMがチリチリ」)
  } else {
    M.runFrame(); readNear(); const a = M.audio(); pushAudio(a.l, a.r);
    if (show) draw();
  }
  if (M.setRate) M.setRate(rateControl());
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!running || paused || !M) { readPads(); if (dirty && M) draw(); last = now; return; }   // the cards still answer the pad
  const dt = Math.min(now - last, 100); last = now;
  // measure the display refresh. At ~60 Hz, or a whole multiple of it (120 Hz phones, 240 Hz), lock one emulated frame to
  // every syncK refreshes: each frame stays on screen for the same time. A machine whose own rate is not 60 (NEOGEO AES
  // 59.6 Hz) runs 0.7 % fast this way, like a game on a 60 Hz TV-out; its sound is resampled by the same factor
  // (M.speed) so the queue neither fills nor runs dry, and the rate control takes care of the rest.
  // (#6182 ran fps/60 frames a refresh instead: every 2.5 s one refresh showed the same frame twice, a visible hitch,
  // こあ2 2026-12-13「60fpsからドロップして見える」. Off the 60 Hz family (144 Hz, 75 Hz) the clock-paced loop below.)
  // The refresh rate: the mean of the last 60 intervals, leaving out missed refreshes (a jittery timestamp makes one
  // interval short and the next long, so the mean is exact where a median of 1000/dt wandered by 3 % at 120 Hz and
  // dropped the lock now and then), with some hysteresis once locked.
  if (dt > 0) { rafHz.push(dt); if (rafHz.length > 60) rafHz.shift(); }
  if (rafHz.length >= 20) {
    const s = rafHz.slice().sort((a, b) => a - b), md = s[s.length >> 1], ok = s.filter((v) => v < md * 1.5);
    rafMed = 1000 * ok.length / ok.reduce((a, b) => a + b, 0);
    const k = Math.round(rafMed / 60);
    syncMode = k >= 1 && k <= 4 && Math.abs(rafMed / k - 60) < (syncMode ? 2.5 : 1.5);
    if (syncMode && k !== syncK) { syncK = k; syncAcc = 0; }
  }
  const period = 1000 / M.fps;
  M.speed = syncMode ? 60 / M.fps : 1;
  if (syncMode) {
    // refreshes since the last call (a missed one counts, so a late refresh catches up a frame), one frame every syncK
    syncAcc += Math.max(1, Math.round(dt * rafMed / 1000));
    let n = Math.min(2, Math.floor(syncAcc / syncK)); syncAcc = Math.min(syncAcc - n * syncK, syncK - 1);
    if (!n && dirty) draw();
    while (n-- > 0) frameStep(n === 0);
    acc = 0;
  } else {
    acc += dt; let n = 0;
    while (acc >= period && n < 4) { acc -= period; n++; }
    for (let i = 0; i < n; i++) frameStep(i === n - 1);
    if (!n && dirty) draw();
  }
  if (++sramTick >= 60) { sramTick = 0; keepSram(); }
}
let sramTick = 0;
requestAnimationFrame(loop);
// run-ahead costs a second frame of emulation: keep it only when the device has room (measured)
function benchRunAhead() {
  const t0 = performance.now(); let n = 0;
  const sn = M.snap();
  while (performance.now() - t0 < 60) { M.runFrame(); M.dropAudio(); n++; }
  M.unsnap(sn);
  const per = (performance.now() - t0) / n;
  raRun = per < 5.5;   // two frames + a snapshot well inside a 16.7 ms refresh
}

/* ---------------- saves ---------------- */
// Mid-game saves are switched off for now (こあ 2026-12-11「一旦セーブ機能無効に」: a resumed state left the game
// stuck). Old states are wiped on load. The cartridge's own battery RAM (high scores) still works.
const SAVES = false;
const SRAM_KEY = () => 'retro-sram-' + game.id, SAVE = () => 'retro-save-' + game.id, AUTO = () => 'retro-auto-' + game.id;
function keepSram() {
  if (!M || !M.hasBattery() || !M.sramDirty()) return;
  const b = M.getSram(); if (b) LS.set(SRAM_KEY(), RetroMD.b64(b));
}
function loadSram() { if (!M.hasBattery()) return; const s = LS.get(SRAM_KEY(), null); if (s) { try { M.setSram(RetroMD.unb64(s)); } catch (e) {} } }
let runSid = null;
function snapshot() { return { sid: runSid, sys: game.sys, rom: romId, state: M.saveState() }; }
// a state only fits the exact ROM it was taken from: after the ROM is updated an old state would run the new
// program from the old one's RAM and show garbage (and be saved again on every tab switch), so it is dropped
let romId = '';
function romHash(b) { let h = 0x811C9DC5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 0x01000193); return b.length.toString(36) + '-' + (h >>> 0).toString(36); }
function fits(s) { return !!(s && s.sys === game.sys && s.state && s.rom === romId); }
function getSave(k) { if (!SAVES) { GameSave.clear(k); return null; } if (!romId) return null; const s = GameSave.get(k); if (s && !fits(s)) { GameSave.clear(k); return null; } return s; }
function saveNow() { if (!SAVES || !M || !running) return false; keepSramForce(); return GameSave.put(SAVE(), snapshot()); }
function keepSramForce() { if (M && M.hasBattery()) { const b = M.getSram(); if (b) LS.set(SRAM_KEY(), RetroMD.b64(b)); } }
window.addEventListener('pagehide', () => { if (M && running) { keepSramForce(); if (SAVES) GameSave.put(AUTO(), snapshot()); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && M && running) { keepSramForce(); if (SAVES) GameSave.put(AUTO(), snapshot()); } });

/* ---------------- overlay cards ---------------- */
let ovKind = null, ovItems = [], ovSel = 0, testHold = 0;
function ov(kind, html, items) {
  ovKind = kind; ovItems = items; ovSel = Math.max(0, items.findIndex((i) => i.def));
  const o = $('ov'); o.hidden = false; o.innerHTML = `<div class="card">${html}</div>`;
  o.querySelectorAll('[data-k]').forEach((b) => { b.onclick = (e) => { if (b.tagName === 'A' && b.getAttribute('download') != null) return; e.preventDefault(); ovSel = +b.dataset.i; ovGo(); }; b.onmouseenter = () => { ovSel = +b.dataset.i; ovPaint(); }; });
  ovPaint(); showHint();
}
function ovPaint() { document.querySelectorAll('#ov [data-k]').forEach((b) => b.classList.toggle('sel', +b.dataset.i === ovSel)); }
function ovMove(d) { if (!ovItems.length) return; ovSel = (ovSel + d + ovItems.length) % ovItems.length; ovPaint(); }
// a pad's X・Y / SELECT on a card: the pause menu goes back to the game, the controls card closes; the title card stays
function ovBack() { if (ovKind === 'pause') resume(); else if (ovKind === 'help') ovGo(); }
function ovGo() { const it = ovItems[ovSel]; if (!it) return; if (it.href) { const a = document.querySelector(`#ov [data-i="${ovSel}"]`); if (a) a.click(); return; } it.go(); }
function ovClose() { padQuiet = true; ovKind = null; ovItems = []; $('ov').hidden = true; $('ov').innerHTML = ''; showHint(); }
function ovRefresh() { if (ovKind === 'title') titleCard(); else if (ovKind === 'pause') pauseCard(); else if (ovKind === 'help') helpCard(true); }
const mi = (it, i, extra) => it.href ? `<a class="mi dl" data-k="${it.k}" data-i="${i}" href="${it.href}" download="${it.file}"${it.zip ? ` data-zip="${it.zip}"` : ''}>${DL}<span class="zl">${esc(it.label)}</span></a>` : `<button class="mi" data-k="${it.k}" data-i="${i}">${esc(it.label)}${extra || ''}</button>`;
function keyRows() {
  const k = (s) => s.split(' ').map((x) => `<kbd>${x}</kbd>`).join('');
  const sw = zxSwap(), kk = (s) => k(s.split(' ').map((x) => sw && x === 'Z' ? 'X' : sw && x === 'X' ? 'Z' : x).join(' '));   // keyboard letters (games.js keys)
  const lbl = (b) => { const p = game.pad.find((q) => q[0] === b); return p ? T(p[1]) : game.lbl && game.lbl[b] ? T(game.lbl[b]) : ''; };
  let rows;
  if (isTouch) {
    const pb = (b) => `<kbd>${b.toUpperCase()}</kbd>`;
    // the halves of the screen (touchHalf): the left half moves, a tap on the right half is jump, the buttons as well
    const hv = game.touchHalf ? [[T('move'), `<kbd>${esc(T('tLeft'))}</kbd>`], [T('jump'), `<kbd>${esc(T('tRight'))}</kbd>`]] : [[T('move'), '<kbd>✚</kbd>']];
    rows = hv.concat(game.pad.map(([b, l]) => [T(l), pb(b)]), game.small.map(([b, l]) => [l.toUpperCase(), pb(T(l === 'start' ? 'start_' : l))]));
    rows.push([T('menu'), '<kbd>❚❚</kbd>']);
    return `<div class="keys"><b>${esc(T('keys'))}</b>${rows.map(([a, b]) => `<span>${esc(a)}</span><span>${b}</span>`).join('')}</div><p class="note">${esc(T('gamepad'))}</p>`;
  }
  if (game.sys === 'nes') rows = [[T('move'), k('← ↑ ↓ → W A S D')], ['A ' + lbl('a'), kk('Z Space')], ['B ' + lbl('b'), kk('X C')], ['START', k('Enter')], ['SELECT', k('Shift')]];
  else if (game.sys === 'neogeo') rows = [[T('move'), k('← ↑ ↓ →')], ['A ' + lbl('a'), kk('Z A Space')], ['B ' + lbl('b'), kk('X S')], ['C ' + lbl('c'), k('C D')], ['D ' + lbl('x'), k('V F')], ['START', k('Enter')], ['SELECT', k('Shift')]]
    .concat(game.test ? [['COIN · SERVICE', k('5') + ' · ' + k('9')], [T('testMode'), k('F2')]] : []);
  else if (game.sys === 'pce') rows = [[T('move'), k('← ↑ ↓ → W A S D')], ['I ' + lbl('i'), kk('Z Space')], ['II ' + lbl('ii'), kk('X C')], ['RUN', k('Enter')], ['SELECT', k('Shift')]];
  else if (game.sys === 'sfc') rows = [[T('move'), k('← ↑ ↓ →')], ['B ' + lbl('b'), kk('Z Space')], ['A ' + lbl('a'), k('X')], ['Y ' + lbl('y'), k('A')], ['X ' + lbl('x'), k('S')], ['L R', k('Q W')], ['START', k('Enter')], ['SELECT', k('Shift')]];
  else rows = [[T('move'), k('← ↑ ↓ →')], ['A ' + lbl('a'), k('Z A')], ['B ' + lbl('b'), k('X S Space')], ['C', k('C D')], ['START', k('Enter')]].concat(game.six ? [['X Y Z', k('Q W E')], ['MODE', k('Shift')]] : []);
  if (game.padFace && game.padFace.show) for (const [b, keys] of game.padFace.show) rows.push([T('padBtn') + ' ' + lbl(b), k(keys)]);
  rows.push([T('menu'), k('Esc P') + ' · ' + T('padBtn') + ' <kbd>SELECT</kbd>+<kbd>START</kbd>']);
  rows.push([T('howto'), k('H')]);
  if (canFull) rows.push([T('fsKey'), k('F')]);
  return `<div class="keys"><b>${esc(T('keys'))} · ${esc(T('gamepad'))}</b>${rows.map(([a, b]) => `<span>${esc(a)}</span><span>${b}</span>`).join('')}</div>`;
}
function titleCard(err) {
  const sv = getSave(SAVE()), au = getSave(AUTO());
  const items = [];
  if (au) items.push({ k: 'auto', label: GameSave.tx('autoGo', lang), sub: GameSave.when(au.at, lang), go: () => boot(au), def: true });
  if (sv) items.push({ k: 'cont', label: GameSave.tx('resume', lang), sub: GameSave.when(sv.at, lang), go: () => boot(sv), def: !items.length });
  items.push({ k: 'new', label: T('start'), go: () => boot(null), def: !items.length });
  items.push({ k: 'dl', label: T('dl'), href: game.rom, file: game.file, zip: game.id });
  const ready = romBytes != null;
  const html = `<h2>${esc(titleOf(game))}</h2><p class="sys2">${esc(T(game.sys + 'Sys'))}</p>` +
    (err ? `<p class="err">${esc(err)}</p>` : '') +
    (ready ? items.map((it, i) => mi(it, i, it.sub ? `<small>${esc(it.sub)}</small>` : '')).join('') + `<p class="note">${esc(T('dlNote'))}</p>` : `<p class="note">${esc(avail[game.rom] === false ? T('notReady') : T('loading'))}</p>`) +
    `<p class="note">${esc(T('batt'))}</p>`;
  ov('title', html, ready ? items : []);
}
function pauseCard() {
  const items = [{ k: 'resume', label: T('resume'), go: resume, def: true }];
  const sv = getSave(SAVE());
  if (sv) items.push({ k: 'cont', label: GameSave.tx('resume', lang), sub: GameSave.when(sv.at, lang), go: () => { try { M.loadState(sv.state); runSid = sv.sid || runSid; } catch (e) {} resume(); } });
  if (SAVES && !GameSave.phone()) items.push({ k: 'save', label: GameSave.tx('btn', lang), go: () => { if (saveNow()) GameSave.toast(null, lang); resume(); } });
  items.push({ k: 'reset', label: T('reset'), go: () => { M.reset(); resume(); } });
  // a NEOGEO cartridge with a test mode of its own (games.js test: true; F2 on a keyboard): the cabinet's TEST button
  if (game.test && M.BTN.test) items.push({ k: 'test', label: T('testMode'), go: () => { testHold = 6; resume(); } });
  items.push({ k: 'quit', label: T('quit'), go: quitAsk });
  ov('pause', `<h2>${esc(T('pause'))}</h2>` + items.map((it, i) => mi(it, i, it.sub ? `<small>${esc(it.sub)}</small>` : '')).join(''), items);
}
// the book button (こあ 2026-12-11「本のアイコンで操作方法」): the controls, over a frozen game
let helpBack = null;
function helpCard(refresh) {
  if (!game) return;
  if (!refresh) {
    if (ovKind === 'help') { ovGo(); return; }
    if (running && !paused) { paused = true; if (ac) ac.suspend().catch(() => {}); helpBack = 'run'; }
    else helpBack = ovKind;
  }
  const close = () => { if (helpBack === 'run') resume(); else if (helpBack === 'pause') pauseCard(); else if (helpBack === 'start') { ovClose(); autoStart(); } else if (helpBack === 'title') titleCard(); else ovClose(); };
  ov('help', `<h2>${esc(T('howto'))}</h2><p class="sys2">${esc(titleOf(game))} · ${esc(T(game.sys))}</p>` + keyRows() + mi({ k: 'close', label: T('close') }, 0), [{ k: 'close', label: T('close'), go: close, def: true }]);
}
$('btnHelp').onclick = (e) => { e.stopPropagation(); helpCard(); };
function togglePause() { if (!running) return; if (ovKind === 'help') { pauseCard(); return; } if (paused) resume(); else pause(); }
function pause() { if (!running || paused) return; paused = true; if (ac) ac.suspend().catch(() => {}); pauseCard(); }
function resume() { paused = false; ovClose(); if (ac) { ac.resume().catch(() => {}); if (outNode) outNode.port.postMessage({ flush: 1 }); } last = performance.now(); }
function quitAsk() {
  if (!SAVES) { keepSramForce(); stopGame(); return; }
  const old = GameSave.get(SAVE());
  GameSave.ask({ lang, over: old && old.sid !== runSid }).then((k) => {
    if (k === 'save') { saveNow(); stopGame(); }
    else if (k === 'quit') { keepSramForce(); stopGame(); }
  });
}
function stopGame() {
  keepSramForce(); GameSave.clear(AUTO());
  running = false; paused = false; held.clear(); touches.clear(); padUpdate();
  if (ac) ac.suspend().catch(() => {});
  document.body.classList.remove('playing'); $('btnPause').hidden = true; $('btnSave').hidden = true;
  M = null; if (glv) glv.clear(); else { dctx.fillStyle = '#000'; dctx.fillRect(0, 0, disp.width, disp.height); }
  location.href = './';
}
$('btnPause').onclick = () => togglePause();
$('btnSave').innerHTML = GameSave.icon;
$('btnSave').onclick = () => { if (saveNow()) GameSave.toast(null, lang); };
$('home').addEventListener('click', (e) => {
  if (!game) return;
  e.preventDefault();
  if (running) { if (!paused) pause(); quitAsk(); return; }
  location.href = './';
});

/* ---------------- start a game ---------------- */
async function boot(save) {
  audioInit(); if (ac) ac.resume().catch(() => {});
  ovClose();
  try {
    M = game.sys === 'nes' ? nesMachine(romBytes) : game.sys === 'pce' ? pceMachine(romBytes) : game.sys === 'neogeo' ? await ngMachine(romBytes) : game.sys === 'sfc' ? await sfcMachine(romBytes) : await mdMachine(romBytes);
  } catch (e) { M = null; titleCard(T('err') + ' (' + e.message + ')'); return; }
  loadSram();
  runSid = GameSave.sid();
  if (save && save.state) { try { M.loadState(save.state); runSid = save.sid || runSid; } catch (e) {} }
  GameSave.clear(AUTO());
  benchRunAhead();
  running = true; paused = false; fill = 0; adj = 1;
  if (outNode) outNode.port.postMessage({ flush: 1 });
  applyVol();
  document.body.classList.add('playing'); $('btnPause').hidden = false; $('btnSave').hidden = !SAVES || GameSave.phone();
  layout(); last = performance.now(); rafHz = [];
}
function showHint() {
  const h = $('hint');
  if (!game || !running || paused || ovKind || audioOn || !SET.snd) { h.hidden = true; return; }
  h.hidden = false; h.innerHTML = '♪ ' + esc(T('sndTap'));
}
// pause when the window goes to the back (focusgate stops the frames; stop the sound and show the menu)
window.addEventListener('blur', () => { if (running && !paused && !document.hasFocus()) pause(); });

/* ---------------- boot the page ---------------- */
// あそぶ goes straight into the game (こあ 2026-12-11「一発でゲームが出る」): carry on from an unfinished
// session when there is one, otherwise power on. A saved game is loaded from the pause menu.
function autoStart() {
  if (ovKind && ovKind !== 'title') { helpBack = 'start'; return; }
  boot(getSave(AUTO()));
}
/* ---------------- the mouse pointer (こあ 2026-12-16「コンソール版もマウスポインタが消えるように」, as BITBOX app.js curCheck) ----------------
   The system pointer is hidden while it is over the game's screen (#stage), and in full screen anywhere once the mouse
   has rested for a moment (it comes back as soon as it moves). It always shows over the controls: the header, its
   pop-up, the menus over the screen (#ov), the touch pad and the lobby's cartridge card. Checked as the mouse moves and
   a few times a second, so it also follows the screen appearing or a menu opening under a pointer that stands still. */
const CUR = { x: -1, y: -1, t: 0, off: false };
const CUR_UI = 'button,a,input,select,textarea,label,#top,.pop,#ov,#pad,#rdet';
const CUR_IDLE = 1500;   // ms of rest before the pointer goes in full screen
function curCheck() {
  if (CUR.x < 0) return;
  const el = document.elementFromPoint(CUR.x, CUR.y), st = $('stage');
  const ui = !el || !!el.closest(CUR_UI);
  const over = !ui && !$('play').hidden && st.contains(el);
  const off = !ui && (over || (!!fsEl() && performance.now() - CUR.t > CUR_IDLE));
  if (off !== CUR.off) { CUR.off = off; document.body.classList.toggle('nocur', off); }
}
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; CUR.x = e.clientX; CUR.y = e.clientY; CUR.t = performance.now(); curCheck(); }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { CUR.x = -1; if (CUR.off) { CUR.off = false; document.body.classList.remove('nocur'); } });
setInterval(curCheck, 200);

syncOpts();
if (game) {
  document.body.classList.remove('lobby');
  $('lobby').hidden = true; $('play').hidden = false;
  $('home').href = './';
  $('optRa').hidden = false;
  $('optSpr').hidden = game.sys !== 'nes' && game.sys !== 'pce';
  $('btnHelp').hidden = false;
  buildPad(); layout();
  audioInit();
  titleCard();
  checkRom(game).then((ok) => {
    if (!ok) { titleCard(); return; }
    return fetch(game.rom, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => { romBytes = new Uint8Array(b); romId = romHash(romBytes); autoStart(); });
  }).catch((e) => titleCard(T('err') + ' (' + e.message + ')'));
} else {
  $('optRa').hidden = true; $('optScan').hidden = true; $('optSpr').hidden = true;
  // the lobby is the portal (portal.js): the rack of boxes and cartridges, drawn from games.js
  RetroPortal.init({ T, esc, titleOf, lang: () => lang, avail, checkRom });
}
applyLang();
})();
