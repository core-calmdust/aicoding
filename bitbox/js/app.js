/* BITBOX ARCADE — the hall: the row of 3D cabinets, the screen, input, menus and saving around the game played.
   The games beside it stand in the row too; stepping to one switches the game in this same page (bind), so full screen,
   the sound and the view carry on.
   Fixed 60 Hz game steps (input latched in core.js, read by the very next step), locked to the display at 60/120 Hz;
   the screen is drawn every display frame.
   In play the 3D cabinet stands still (drawn once) and the game canvas sits exactly over its screen. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const { D, IN } = BB;
// the game played now, and what follows from it (set again by bind() when another game is switched in)
let game = BB.GAMES.find(g => g.id === window.BB_GAME) || BB.GAMES[0];
let AR, PADL, SAVE, twinOn = false, halfOn = false, halfAOn = false, flipWas = false;   // twinOn: the aim stick stands in place of B (twinCheck)
const I18N0 = {}; for (const l in BB_I18N) I18N0[l] = Object.assign({}, BB_I18N[l]);   // the hall's own words
function setGame(g) {
  game = g; AR = g.w / g.h;   // 4:3 (yoko) or 3:4 (tate)
  // the game's own words (pad labels, its how-to lines …) are mixed into the hall's table
  for (const l in BB_I18N) BB_I18N[l] = Object.assign({}, I18N0[l]);
  if (g.i18n) for (const l in g.i18n) BB_I18N[l] = Object.assign(BB_I18N[l] || {}, g.i18n[l]);
  PADL = Object.assign({ a: 'jump', b: 'fan' }, g.padLabels || {});
  SAVE = 'bitbox-save-' + g.id;
  BB.IN.keys = g.keys || null;   // the game's own keyboard layout (ぺったんたん！: X jump, Z fan)
  BBMenu.KEYS.apply(g);           // and the player's own keys and buttons for it, if set (the key / pad config)
  BB.useSprites(g.id);
}
let svc = null;   // the TEST MODE while it is on (js/service.js; enterTest below)
let dbgM = null;   // the DEBUG MENU while it is open (js/debug.js, F3; openDbg below)
let dirtyScr = true;   // the screen must be drawn again even if the game has not stepped (present() below)
setGame(game);

/* ---------------- language ---------------- */
const LANGS = BB_LANGS.map(l => l[0]);
let lang = (() => { let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {} if (!l) { const n = (navigator.language || 'ja').toLowerCase(); l = n.startsWith('zh') ? (/tw|hk|hant/.test(n) ? 'zh-TW' : 'zh') : n.slice(0, 2); } return LANGS.includes(l) ? l : 'en'; })();
const T = k => (BB_I18N[lang] && BB_I18N[lang][k]) || BB_I18N.en[k] || k;
// a game's printed parts: its own (game.cab), else ones registered for it (BB_CABS[id])
const cabOf = g => (g && g.cab) || (window.BB_CABS || {})[g && g.id] || null;
// cab: false when only the game changed (bind): the printed parts are already in this language, and painting every
// cabinet's sheets again stalled the hall for seconds after each step (こあ 2026-12-12「ボタンを押した瞬間に動くくらいクイックに」)
function applyLang(cab = true) {
  dirtyScr = true;
  // the story is drawn in Japanese for 'ja'; the printed cards and the stills of every game in the row follow the language
  for (const g of BB.GAMES) { g.lang = lang; const c = cabOf(g); if (c) c.lang = lang; }
  BB.TF.setLang(lang, 9);   // the tutorial lines' dot letters (js/tutfont/<lang>.js; keep the number in step with the files)
  if (cab && window.Cab && Cab.ok) { stills(); Cab.redraw(); }
  $('padA').dataset.t = PADL.a; $('padB').dataset.t = PADL.b; $('padAim').dataset.t = PADL.aim || PADL.b;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  $('btnHow').setAttribute('aria-label', T('howto')); $('btnPause').setAttribute('aria-label', T('pause'));
  if (window.BBLib) BBLib.words();
  hint();
}
const ls = $('langSel'); BB_LANGS.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; ls.appendChild(o); }); ls.value = lang;
ls.addEventListener('change', () => { lang = ls.value; try { localStorage.setItem('aicoding-lang', lang); } catch (e) {} applyLang(); });

/* ---------------- settings ---------------- */
// run-ahead is on from the start (こあ2 2026-12-15, like CONSOLE's): a setting saved before then (no aheadV) kept the old
// default's off with the others, so its ahead is dropped once; a choice made after that is kept
const rec = BB.load(); const SET0 = Object.assign({}, rec.set || {}); if (!SET0.aheadV) delete SET0.ahead;
const SET = Object.assign({ snd: true, crt: true, glow: true, ahead: true, fsMax: false }, SET0, { aheadV: 1 });
function saveSet() { const r = BB.load(); r.set = SET; BB.save(r); }
function applySet() {
  dirtyScr = true;
  $('optSnd').setAttribute('aria-pressed', SET.snd); $('optFull').hidden = !canFull(); $('optFsv').hidden = !canFull(); for (const b of $('optFsv').querySelectorAll('button')) b.setAttribute('aria-checked', (b.dataset.v === 'max') === !!SET.fsMax); $('optCrt').setAttribute('aria-pressed', SET.crt); $('optGlow').setAttribute('aria-pressed', SET.glow); $('optAhead').setAttribute('aria-pressed', SET.ahead);
  document.body.classList.toggle('nocrt', !SET.crt); demoMute = null; vol();
}
$('btnOpt').onclick = e => { e.stopPropagation(); $('optPop').hidden = !$('optPop').hidden; };
document.addEventListener('pointerdown', e => { if (!$('optPop').hidden && !e.target.closest('#optPop,#btnOpt,.lsel-pop')) $('optPop').hidden = true; });
$('optSnd').onclick = () => { SET.snd = !SET.snd; saveSet(); applySet(); unlock(); };
$('optCrt').onclick = () => { SET.crt = !SET.crt; saveSet(); applySet(); };
$('optGlow').onclick = () => { SET.glow = !SET.glow; saveSet(); applySet(); };
$('optAhead').onclick = () => { SET.ahead = !SET.ahead; saveSet(); applySet(); };
$('optFull').onclick = () => toggleFull();
// what full screen shows (こあ2 2026-12-19「フルスクリーン時にUIを表示するか、ゲーム画面の最大表示（今のSFCとかと同じような拡大
// スタイル）にするかを歯車で選べるように」): ui = the cabinet, its cards and the bar round the screen, as before; max = the screen
// alone, as big as the window takes it, on black (fsMaxSync). Chosen any time; it shows once in full screen in front of the screen
for (const b of $('optFsv').querySelectorAll('button')) b.onclick = () => { const v = b.dataset.v === 'max'; if (v === !!SET.fsMax) return; SET.fsMax = v; saveSet(); applySet(); relayout(); };
$('optTest').onclick = () => { $('optPop').hidden = true; enterTest(); };
// the key / pad config from the settings too (in a run it pauses first, and comes back to the pause menu)
$('optKeys').onclick = () => { $('optPop').hidden = true; if (ovKind || svc) return; const inRun = game.playing() && !(game.noPauseMenu || ['gameover', 'entry', 'ending']).includes(game.S.mode); showKeys(inRun ? () => pauseMenu() : null); };
// the music's volume: off with the sound setting, and while the attract runs with DEMO SOUND OFF (SW2, js/service.js) and
// no credit is in (a credit wakes the cabinet: see coinWake)
let demoMute = null;
const demoQuiet = () => !!(window.BBSvc && BBSvc.demoOff() && !svc && !game.playing() && view === 'play' && (BBSvc.free() || BBSvc.credits < 1));
function vol() {
  const m = demoQuiet();
  if (m === demoMute) return; demoMute = m;
  Chip.setVol(SET.snd && !m ? 0.9 : 0, SET.snd ? 0.9 : 0);
}

/* ---------------- sound ---------------- */
{ const gm = Chip.studio(game.music); Chip.defineBank(gm.insts, gm.hw); Chip.addSongs(gm.songs); Chip.addSfx(gm.sfx); }   // (Chip.studio: CHIP STUDIO's songs with ?studio=1)
// The chip is made as the page opens. The cabinet stands silent in the hall; choosing it zooms in to the screen, the title
// comes up there and the title song (the OP) starts once the camera has arrived (こあ 2026-12-11「筐体を選択したら画面が拡大して、
// タイトル画面が出て、音楽がなる」). Without the 3D hall the screen is in front from the start and the OP plays as before.
// Where the browser holds audio until the first click / tap / key, a line under the start hint says so.
let audioOn = false;
function sndLive() { return !!(Chip.ctx && Chip.ctx.state === 'running'); }
Chip.init().then(ok => {
  if (!ok) return; applySet();
  if (view === 'play' && !game.playing() && !Chip.cur) Chip.play('title');
  Chip.onState = hint;   // (chip.js may hand the sound to a new context after the page was away: its state changes come here too)
  if (document.hidden || !document.hasFocus()) { away = true; Chip.setAway(true); }
  hint();
});
function unlock() {
  away = false; Chip.setAway(false);
  if (audioOn) return; audioOn = true;
  if (Chip.ready && view === 'play' && !wantOP && !game.playing() && !Chip.cur) Chip.play('title');
  setTimeout(hint, 50);
}
addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });
['touchend', 'click'].forEach(t => addEventListener(t, unlock, { capture: true }));   // iOS Safari counts these, not pointerdown, as the gesture that may start audio
// no zooming on a phone (こあ 2026-12-11「スマホだとダブルタップで拡大しちゃったりするので無効に」): iOS Safari ignores
// user-scalable=no, and a quick second tap on a button can still zoom despite touch-action, so the second of two taps
// close together is cancelled (its click is handed to the button directly; the stick and A/B work on pointerdown and need
// none), and pinch / double-click zoom are refused. Several fingers at once (the stick held, A tapped) are only counted
// per finger lifted, which is what a double tap is
let tapT = 0;
addEventListener('touchend', e => {
  const t = e.timeStamp, el = e.target;
  if (e.touches.length === 0 && t - tapT < 400 && !(el.closest && el.closest('select,input,textarea'))) {
    e.preventDefault();
    const b = el.closest && el.closest('button,a,label,.mi');
    if (b && !b.classList.contains('pb')) b.click();
  }
  tapT = t;
}, { passive: false });
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
// no magnifier (loupe) on a phone (こあ2 2026-12-13「スマホ→まだプレイ中に拡大鏡が出る（Chrome」): on iOS (Safari, and
// Chrome, which is WebKit there) holding a finger on the stick or A/B, or tapping them fast (a double tap held), brings up
// the text loupe / callout even with user-select:none, and the double-tap guard above only acts once the finger lifts.
// Refusing touchstart is what stops it on every browser; the stick, A/B, the screen and the 3D hall all work on pointer
// events, which still arrive, and need no click (the move / jump halves of the screen as well). Menus, the list and the overlays keep their native taps and scrolling
const noLoupe = el => el && el.closest && el.closest('#pad, #scr, #gl, #mzone, #jzone, #azone');   // (the touch halves too)
addEventListener('touchstart', e => { if (noLoupe(e.target)) e.preventDefault(); }, { passive: false, capture: true });
document.addEventListener('selectstart', e => { const el = e.target.nodeType === 1 ? e.target : e.target.parentElement; if (!(el && el.closest && el.closest('input,textarea,select,[contenteditable]'))) e.preventDefault(); });
document.addEventListener('contextmenu', e => { if (noLoupe(e.target)) e.preventDefault(); });
// no sound while the window is not in front (another window, another tab, the phone's home screen): the game loop is
// already frozen by shared/focusgate.js, and the chip runs on the audio thread, so it is silenced here
let away = false;
function checkAway() {
  const out = document.hidden || (document.hasFocus && !document.hasFocus());
  if (out === away) return; away = out;
  if (!Chip.ctx) return;
  Chip.setAway(out);
}
addEventListener('blur', () => setTimeout(checkAway, 0)); addEventListener('focus', checkAway);
document.addEventListener('visibilitychange', checkAway); addEventListener('pagehide', () => { if (Chip.ctx) { away = true; Chip.setAway(true); } }); addEventListener('pageshow', checkAway);
setInterval(checkAway, 500);

/* ---------------- turned sideways ---------------- */
// a phone locked upright can still be held sideways (こあ 2026-12-11「縦固定でも横もちできるように回転ボタンが欲しい」): the whole
// page is turned a quarter clockwise and laid out as if the window were landscape. Everything inside works in those
// turned coordinates (VW × VH); pointer positions from the browser are turned back with toL()
let rotOn = (() => { try { return localStorage.getItem('bitbox-rot') === '1'; } catch (e) { return false; } })();
const isRot = () => rotOn && innerHeight > innerWidth;
const VW = () => isRot() ? innerHeight : innerWidth, VH = () => isRot() ? innerWidth : innerHeight;
const toL = (x, y) => isRot() ? [y, innerWidth - x] : [x, y];
function applyRot() {
  const b = document.body, r = isRot();
  b.classList.toggle('rot', r);
  b.style.width = r ? innerHeight + 'px' : ''; b.style.height = r ? innerWidth + 'px' : '';
  $('btnRot').setAttribute('aria-pressed', rotOn);
  $('btnRot').hidden = innerWidth > innerHeight;   // only a phone held upright needs it
}
$('btnRot').onclick = e => { e.stopPropagation(); rotOn = !rotOn; try { localStorage.setItem('bitbox-rot', rotOn ? '1' : '0'); } catch (err) {} relayout(); };
function relayout() { if (ovKind) fitOv(); applyRot(); if (has3d) Cab.resize(); placeScreen(); hint(); tutCap(); if (window.BBLib && BBLib.fit) BBLib.fit(); }
applyRot();

/* ---------------- screens ---------------- */
// the game's own low-res screens (this one and each neighbour's still) are uploaded to the 3D tube every frame the hall
// draws: kept in plain memory (willReadFrequently), so the upload is a plain copy. A GPU canvas made Safari (WebKit) wait
// for its drawing and read it back for every upload (measured in WebKitGTK: ~30 ms each for 320×240, ~135 ms a frame —
// こあ 2026-12-12「Mac の Safari だとフレームレートが低い」); Chrome copied them on the GPU either way
const SCR2D = { willReadFrequently: true };
const low = document.createElement('canvas'); low.width = game.w; low.height = game.h; let lg = low.getContext('2d', SCR2D);
const disp = $('disp');
// The screen in front goes through WebGL when it can (BITBOX heat, こあ2 2026-12-13「スマホはまだ熱くなるゲームがある」): one
// upload of the small game picture and one pass that does the sharp n× stretch, the CRT colour grading, the light glow
// and the scanlines together. The 2D canvas went over the whole big screen three times a frame (the stretch, the glow
// laid with 'lighter', the scanlines) and the page compositor blended it a fourth (a 2D canvas has alpha); this one is
// written once and is opaque. The 2D path below stays as the fallback (no WebGL, a lost context, ?gl=0) and looks the
// same (compared frame by frame: within 1/255 of it)
// (a software renderer — no GPU: SwiftShader, llvmpipe — keeps the 2D path: there the page is composited without the
// GPU too, and the WebGL picture would be read back every frame. ?gl=1 forces WebGL, ?gl=0 the 2D path, for checking)
const glv = (() => { try { const q = new URLSearchParams(location.search).get('gl'); return q === '0' ? null : glScreen(disp, q === '1'); } catch (e) { return null; } })();
const dg = glv ? null : disp.getContext('2d');
function glScreen(cv, force) {
  // tried on a spare canvas first: a canvas keeps the first kind of context it is asked for, and #disp may need 2D
  const probe = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
  if (!probe && !force) return null;
  if (probe && !force) {
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const r = String(ext ? probe.getParameter(ext.UNMASKED_RENDERER_WEBGL) : probe.getParameter(probe.RENDERER));
    const lose = probe.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r)) return null;
  }
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || hp.precision < 16) return null;   // pixel coordinates in the thousands
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // o: this pixel of the screen canvas from its top-left (centres at .5). The game dot under it (each dot an n×n block,
  // as drawImage with smoothing off); the grading as the canvas filter saturate(1.08) contrast(1.03) does it (each step
  // clamped); the glow as the small picture stretched smoothly over the screen and added ('lighter'); then the scanline
  // darkness of this row (the same table the 2D path painted: one value a row)
  const FS = `precision highp float;
uniform sampler2D lo,gw,sl;uniform vec2 gs,ds,ge;uniform vec3 on;uniform mat3 sat;
void main(){
 vec2 o=vec2(gl_FragCoord.x,ds.y-gl_FragCoord.y);
 vec3 c=texture2D(lo,(floor(o*gs/ds)+.5)/gs).rgb;
 if(on.x>0.){c=clamp(sat*c,0.,1.);c=clamp((c-.5)*1.03+.5,0.,1.);c=floor(c*255.+.002)/255.;}
 if(on.y>0.)c=min(floor((c+texture2D(gw,o/(ds*ge)).rgb)*255.+.5)/255.,1.);
 if(on.z>0.)c=floor(c*(1.-texture2D(sl,vec2((floor(o.y)+.5)/ds.y,.5)).a)*255.+.002)/255.;
 gl_FragColor=vec4(c,1.);}`;
  let U = null, T = null, lost = false;
  const sz = {};   // the size each texture was last given (texImage2D), else texSubImage2D into it
  function init() {
    const sh = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ['lo', 'gw', 'sl', 'gs', 'ds', 'ge', 'on', 'sat']) U[n] = gl.getUniformLocation(prog, n);
    T = ['lo', 'gw', 'sl'].map((n, i) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      const f = n === 'gw' ? gl.LINEAR : gl.NEAREST;
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(U[n], i); return t;
    });
    // CSS saturate(1.08) (column-major for GLSL)
    const s = 1.08, m = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
    gl.uniformMatrix3fv(U.sat, false, new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]));
    sz.lo = sz.gw = sz.sl = '';
  }
  function up(i, key, src, w, h) {
    gl.activeTexture(gl.TEXTURE0 + i);
    if (sz[key] !== w + 'x' + h) { sz[key] = w + 'x' + h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  try { init(); } catch (e) { return null; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { try { init(); lost = false; dirtyScr = true; dirtyGlow = true; } catch (e) {} });
  let glowOn = false;
  return {
    // the scanline table (a row of alpha values, one a screen row): built with the scanlines (buildScan)
    scan(c) { if (!lost) up(2, 'sl', c, c.width, c.height); },
    // the glow picture (BBGlow canvas), or null: nothing lit
    glow(G) { glowOn = !!G; if (G && !lost) up(1, 'gw', G.canvas, G.canvas.width, G.canvas.height); },
    keepGlow(on) { glowOn = on; },
    draw(src, gw, gh, grade, glowK, scanOn) {
      if (lost) return;
      up(0, 'lo', src, src.width, src.height);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.gs, gw, gh); gl.uniform2f(U.ds, cv.width, cv.height);
      gl.uniform2f(U.ge, glowK ? glowK[0] : 1, glowK ? glowK[1] : 1);
      gl.uniform3f(U.on, grade ? 1 : 0, glowOn && glowK ? 1 : 0, scanOn ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
const isTouch = () => matchMedia('(pointer:coarse)').matches || IN.last === 'touch';
const HDR = 46;
// a touch screen held sideways (こあ 2026-12-11「スマホ横持ち：UIよりゲームのメイン画面をしっかり大きく」): in front of the screen
// the header bar folds away into two short columns of icons at the left and right edges, and the screen takes the whole
// height; the stick and A/B sit low in the margins beside it (laid over the screen's corners when the margins are narrow)
const lsp = () => isTouch() && VW() > VH();
const SIDE = 54;   // the narrowest margin kept beside the screen: the icon columns never cover it
// upright window, upright game: the height kept under the screen for the stick and A/B (the stick 120–150 px across,
// its 6 px foot, 10 px above and below)
const PAD_DP = w => Math.max(120, Math.min(150, w * 0.34)), PAD_T = w => PAD_DP(w) + 26;
// where the screen goes: { cx, cy, h } in CSS px
function layout(w, h, dims) {
  const portrait = h > w;
  if (fsMax() && !isTouch()) {
    // full screen, the screen as big as it goes (as BITBOX CONSOLE's player: 8 px kept round it, the bar slid away)
    const m = 8, sh = Math.min(h - 2 * m, (w - 2 * m) / AR);
    return { cx: w / 2, cy: h / 2, h: sh };
  }
  if (portrait && AR < 1) {
    // an upright (tate) game held upright (こあ 2026-12-12「縦型ゲームはもう少しゲーム画面を大きく、コントローラとはあまり被さない程度で」):
    // the screen takes all the height the stick and A/B leave free (PAD_T below it), just under the header, as wide as
    // the window allows less a sliver of bezel (never narrower than before); a tall window's height to spare goes a third above, the rest to the pad
    const top = HDR + 4, sh = Math.max(120, Math.min((w - 12) / AR, h - top - PAD_T(w)));
    return { cx: w / 2, cy: top + sh / 2 + Math.max(0, h - top - PAD_T(w) - sh) / 3, h: sh };
  }
  if (portrait) {   // the screen edge to edge across the width, in the middle of the window; header above, pad below
    const sh = Math.min(w / AR, (h - HDR) * 0.62);
    return { cx: w / 2, cy: Math.max(HDR + sh / 2 + 4, h / 2), h: sh };
  }
  if (isTouch()) { const sh = Math.min(h - 6, (w - 2 * SIDE) / AR); return { cx: w / 2, cy: h / 2, h: sh }; }
  if (AR < 1 && dims && dims.sw < dims.sh) {
    // an upright (tate) game in a wide window (こあ2 2026-12-13「縦：画面の高さいっぱいにインストを貼ってちょうど収まるように」):
    // the instruction cards beside the screen run from just under the header to just above the window's foot, the
    // screen in the same scale between them (the frame round it and the logo under it in the window too); a window too
    // narrow for that keeps both cards whole across its width and centres the lot in the height under the header
    const m = 8, k = Math.min((h - HDR - 2 * m) / (dims.top - dims.bot), (w - 32) / dims.span);
    const used = (dims.top - dims.bot) * k;
    return { cx: w / 2, cy: HDR + m + ((h - HDR - 2 * m) - used) / 2 + dims.top * k, h: dims.sh * k };
  }
  const avail = h - HDR - 10, sh = Math.min(avail * 0.92, (w * 0.64) / AR);   // leave the bezel art visible beside the screen
  return { cx: w / 2, cy: HDR + avail / 2, h: sh };
}
// full screen with the screen as big as it goes: in front of the screen (not in the hall, nor with the game list up). A touch
// screen keeps its own layouts (they already give the screen all the room the pad leaves) and its bar (the pause and the
// settings have no key there); only the cabinet round the screen goes dark
const fsMax = () => !!SET.fsMax && isFull() && view === 'play' && !libOn;
function fsMaxSync() {
  const on = fsMax() && !(has3d && Cab.busy()), b = document.body;   // (the cabinet fades out once the camera is up to the screen, back in as it leaves)
  b.classList.toggle('fsmax', on); b.classList.toggle('fstop', on && !isTouch());
  if (!on) b.classList.remove('showtop');
}
// the bar comes back while the mouse is at the top of the window, or its settings are open
addEventListener('mousemove', e => { if (document.body.classList.contains('fstop')) document.body.classList.toggle('showtop', e.clientY < 56 || !$('optPop').hidden); }, { passive: true });
let rect = null;
const SCR_MAX = 1.3e6;   // the most dots the screen canvas is given (320×240 at 4×: 1280×960)
let nFull = 1;           // the n the screen would have had without SCR_MAX (the scanlines keep its look)
function placeScreen() {
  const w = VW(), h = VH();
  if (Cab.ok) rect = Cab.screenRect();
  if (!rect || !Cab.ok) { const L = layout(w, h); rect = { x: L.cx - L.h * AR / 2, y: L.cy - L.h / 2, w: L.h * AR, h: L.h }; }
  const s = $('scr'); s.style.left = rect.x + 'px'; s.style.top = rect.y + 'px'; s.style.width = rect.w + 'px'; s.style.height = rect.h + 'px';
  // the screen canvas holds the game at a whole n× (each dot a sharp n×n block); the browser stretches it the last bit to
  // the screen's size as it composites the page (BITBOX heat, こあ 2026-12-11「スマホだとかなり熱くなる」: before, every frame
  // was also resampled into a second full-resolution canvas — one big pass less per frame, and a smaller canvas to keep).
  // n is the whole multiple at or just under the device pixels; when that leaves more than a third to stretch (small
  // screens at 1×), one more, so the browser shrinks a little instead of blurring a big stretch
  // On a big screen n is capped (こあ2 2026-12-13「フルスクにしたときにフレームレートが落ちることがある？」): full screen on a
  // 2560 monitor made the canvas 1600×1200, on one at 2× 3200×2400, and every frame goes over all of it (the stretch,
  // the glow, the scanlines). Past SCR_MAX dots it stays at the largest n within it and the browser stretches the rest:
  // smoothly up to 1.34× as for any screen, beyond that (a 2× screen) dot for dot (image-rendering: pixelated), as the
  // dots are already big there, so they stay sharp
  const dpr = Math.min(3, devicePixelRatio || 1), r = Math.min(rect.w * dpr / game.w, rect.h * dpr / game.h);
  let n = Math.max(1, Math.floor(r)); if (r / n > 1.34) n++;
  nFull = n; const nMax = Math.max(1, Math.floor(Math.sqrt(SCR_MAX / (game.w * game.h)))); if (n > nMax) n = nMax;
  disp.style.imageRendering = r / n > 1.34 ? 'pixelated' : '';
  if (disp.width !== game.w * n || disp.height !== game.h * n) { disp.width = game.w * n; disp.height = game.h * n; }
  buildScan(); dirtyScr = true;
  placePad(); fsMaxSync();
}
function padSize(w, h) { const dp = Math.max(104, Math.min(156, h * 0.42)); return { dp, pbs: Math.min(78, dp * 0.52) }; }
// the header's icons in two columns at the sides while playing sideways on a touch screen (lsp); otherwise the bar
const HB_L = ['btnRot', 'btnHow'], HB_R = ['btnPause', 'btnOpt', 'home'];   // home at the right end (こあ 2026-12-12)
function placeTop() {
  const on = view === 'play' && lsp(), b = document.body;
  b.classList.toggle('lsp', on);
  for (const col of [HB_L, HB_R]) {
    let y = 8;
    for (const id of col) { const el = $(id); if (!on) { el.style.top = ''; continue; } el.style.top = y + 'px'; if (!el.hidden && getComputedStyle(el).display !== 'none') y += 44; }
  }
}
function placePad() {
  placeTop();
  const pad = $('pad'); const show = isTouch() && (view === 'play' || game.playing());
  pad.hidden = !show; if (!show) return;
  const w = VW(), h = VH(), portrait = h > w, twin = twinOn;
  if (portrait) {
    const top = (rect ? rect.y + rect.h : h * 0.5) + 10, room = h - top - 10;
    const dp = AR < 1 ? Math.max(120, Math.min(190, room - 26, w * 0.44)) : Math.max(120, Math.min(190, room * 0.8, w * 0.44));
    // twin (two sticks and A): both sticks and the button share the width, A riding up between them
    const dpT = dp;   // (twin: the aim stick alone on the right)
    pad.style.top = top + 'px'; pad.style.height = room + 'px'; pad.style.bottom = '';
    pad.style.setProperty('--dp', dpT + 'px'); pad.style.setProperty('--pbs', Math.min(96, dpT * 0.56) + 'px');
    pad.classList.remove('over', 'ghost');
  } else {
    const P = padSize(w, h), gut = rect ? rect.x : w;
    // margins too narrow for the stick or A/B: they lie over the screen's lower corners — a little: a bit see-through;
    // a lot (a phone turned with the rotate button, the browser's bars eating the width): smaller, drawn as outlines only
    const ov = (twin ? P.dp : halfOn ? (halfAOn ? 2 * P.pbs + 12 : P.pbs) : Math.max(P.dp, 2 * P.pbs + 12)) + 14 - gut, ghost = ov > 44;
    if (ghost) { P.dp = Math.min(P.dp, 128); P.pbs = Math.min(P.pbs, 62); }
    pad.classList.toggle('over', ov > 0); pad.classList.toggle('ghost', ghost);
    pad.style.top = ''; pad.style.bottom = Math.max(8, h * 0.04) + 'px'; pad.style.height = 'auto';
    pad.style.setProperty('--dp', P.dp + 'px'); pad.style.setProperty('--pbs', P.pbs + 'px');
  }
}
// scanlines are painted into the screen canvas (a CSS repeating gradient over it misrendered on some GPUs)
const scan = document.createElement('canvas');
function buildScan() {
  // (WebGL: the same rows as a table one dot wide a row, laid on its side: H×1)
  const W = glv ? disp.height : disp.width, H = glv ? 1 : disp.height;
  scan.width = W; scan.height = H; const g = scan.getContext('2d'), k = disp.height / game.h, u = nFull;
  if (u >= 2) {                              // too small to show lines: leave it clear
    // each line where it lay at the whole-device-pixel size u (a canvas capped smaller than that, SCR_MAX, draws the
    // same band, a row it covers in part a little lighter), so the lines look the same as before the cap
    for (let y = 0; y < game.h; y++) {
      const a = Math.round((y + 0.62) * u) / u * k, b = Math.round((y + 1) * u) / u * k;
      for (let r = Math.floor(a); r < b; r++) {
        const c = Math.min(b, r + 1) - Math.max(a, r); if (c <= 0.01) continue;
        g.fillStyle = 'rgba(0,0,0,' + (0.26 * Math.min(1, c)).toFixed(3) + ')';
        if (glv) g.fillRect(r, 0, 1, 1); else g.fillRect(0, r, scan.width, 1);
      }
    }
  }
  if (glv) glv.scan(scan);
}
// a game whose draw throws would leave the screen black (GHOST TRAIN stage 3, a missing sprite): the error is reported
// once and the frame keeps what was drawn up to it, so the game goes on
const drawErr = new Set();
// The picture changes only when the game has stepped (60 a second), so it is drawn only then: on a 120 Hz phone that
// is every other display frame, and nothing at all while paused or under a menu. dirtyScr asks for one more drawing
// (the screen resized, the language or the CRT setting changed, another game switched in; declared at the top)
const GLOWS = {}; let glowTick = 0, dirtyGlow = true;
// the colour grading of the CRT setting (saturate a little, contrast a little): put on the game's own small picture on its
// way to the stretch (a canvas filter over 320×240), where the browser has it; it used to be a CSS filter the browser ran
// over the whole big canvas every frame (こあ2 2026-12-13, full screen slowing down). Else the CSS filter (body.cssgrade)
const GRADE = 'saturate(1.08) contrast(1.03)', GRADE_OK = 'filter' in CanvasRenderingContext2D.prototype;
const grade = document.createElement('canvas'), gg = grade.getContext('2d');   // (on the GPU: it only feeds the stretch)
document.body.classList.toggle('cssgrade', !GRADE_OK && !glv);   // (WebGL grades in its pass)
const glowOf = (w, h) => GLOWS[w + 'x' + h] || (GLOWS[w + 'x' + h] = BBGlow.make(w, h, BB.u({ w, h })));   // (blocks of 4×4 dots, 8×8 on a 640×480 board: the same halo on the glass)
// a game that takes the TEST MODE's SW1 (its new runs go through BB.dipRun): its title shows a changed rank (core.js rankLine)
const dipOf = new Map(), usesDip = g => { if (!dipOf.has(g)) dipOf.set(g, /dipRun/.test(String(g.newGame))); return dipOf.get(g); };
function present() {
  if (dirtyScr) dirtyGlow = true;
  dirtyScr = false;
  try {
    // (a 640×480 game, BB.u 2: the hall's own pictures are drawn at 320×240 and doubled — BB.lowUI)
    const k = BB.u(game);
    if (svc) BB.lowUI(lg, k, () => svc.draw(D.g)); else if (boot) BB.lowUI(lg, k, () => boot.draw(D.g));
    else { BB.rankLine = game.S && game.S.mode === 'title' && usesDip(game) ? BB.rankTxt(game.id, game.w / k < 300) : ''; BB.rankUp = game.w / k < 300 ? 2 : 1;   // (upright: the copyright shares the coins' line, so a line higher)
      try { game.draw(lg); } finally { BB.rankLine = ''; } if (window.BBSvc && BBSvc.ovOn()) BB.lowUI(lg, k, (w, h) => BBSvc.overlay(game, w, h), true); }   // (CREDIT / INSERT COIN with coins on)
    if (dbgOn()) { BB.lowUI(lg, k, () => BBDbg.hud(game, D.g), true); if (dbgM) BB.lowUI(lg, k, () => dbgM.draw(D.g), true); }   // (the DEBUG MENU over the still game, INFO in the corner)
  }
  catch (err) { const m = game.id + ': ' + err.message; if (!drawErr.has(m)) { drawErr.add(m); console.error('BITBOX draw', m, err); } }
  if (view !== 'play') return;
  if (glv) {   // one pass (glScreen): the stretch, the grading, the glow and the scanlines
    if (SET.glow && window.BBGlow && game.glow !== 0) {
      const G = glowOf(game.w, game.h);
      if (isTouch() && (glowTick ^= 1) && !dirtyGlow) glv.keepGlow(G.had);   // (the phone's halo at 30, as below)
      else { dirtyGlow = false; glv.glow(G.calc(lg, game.glow || 1, SET.crt) ? G : null); }
      glv.draw(low, game.w, game.h, SET.crt, [G.tw * G.B / game.w, G.th * G.B / game.h], SET.crt);
    } else { glv.keepGlow(false); glv.draw(low, game.w, game.h, SET.crt, null, SET.crt); }
    return;
  }
  dg.imageSmoothingEnabled = false;
  const graded = SET.crt && GRADE_OK;
  if (graded) {
    if (grade.width !== low.width || grade.height !== low.height) { grade.width = low.width; grade.height = low.height; }
    gg.filter = GRADE; gg.clearRect(0, 0, grade.width, grade.height); gg.drawImage(low, 0, 0);
  }
  dg.drawImage(graded ? grade : low, 0, 0, disp.width, disp.height);
  // the light glow (js/glow.js, こあ2 2026-12-12「光に対してグローがかかったりみたいなリッチなエフェクト」): lamps, flames,
  // neon and sparks get a soft halo over the sharp dots, under the scanlines. Only here in front of the screen, only on
  // the frames drawn; game.glow scales it per game (0 = none). On a touch screen (BITBOX heat, §3) the halo is worked out
  // every other frame and laid again in between: the dots move at 60, their soft halo at 30 (a step behind at most, not seen)
  if (SET.glow && window.BBGlow && game.glow !== 0) {
    const G = glowOf(game.w, game.h);
    if (isTouch() && (glowTick ^= 1) && !dirtyGlow) G.again(dg, disp.width, disp.height);
    else { dirtyGlow = false; G.run(lg, dg, disp.width, disp.height, game.glow || 1, graded); }
  }
  if (SET.crt) dg.drawImage(scan, 0, 0);
}
// Run-ahead (こあ2 2026-12-13「エミュの1フレ早くみたいなのと同じ感じであればON/OFFできる形で」, the setting「遅延をさらに減らす
// （先読み）」as on BITBOX CONSOLE, off by default): after the frame's real step, the game is stepped once more on a copy
// of its state with the same buttons held, that next frame is what is shown, and the copy is thrown away — the picture is
// a frame ahead of the game, so what a press does shows a frame (1/60 s) sooner. The real frame is drawn first as always
// (some games move their effects as they draw, and those are kept in the state); the copy's step makes no sound, saves
// nothing and calls none of the hall's hooks (start, end, tutorial). A game keeps what it plays in game.S and the level
// it changes in game.L (game.aheadKeys names others, SHADOWPLAY's world); effects worked out only while drawing look
// at BB.ahead to stand still in the copy (RAPID RAFTERS' flow lines, FLARE DIVE's remembered map). Checked by stepping
// all 13 games 2,000–3,000 frames with random play, with and without: the state and every real frame's picture match.
const AHEAD_MUTE = ['sfx', 'play', 'stop', 'hold', 'release', 'tempo', 'fade', 'pause'];
const aheadOn = () => SET.ahead && !libOn && view === 'play' && !paused && !ovKind && !game.noAhead && game.playing() && !(has3d && Cab.busy());
function presentAhead() {
  const g = game, keep = {}, sv = {}, cb = [g.onStart, g.onEnd, g.onTut], bs = BB.save;
  try { g.draw(lg); } catch (err) {}   // the real frame (its effects), then drawn over by the one ahead
  for (const k of g.aheadKeys || ['S', 'L']) if (g[k] != null) keep[k] = g[k];
  let c = null; try { c = structuredClone(keep); } catch (err) {}
  if (!c) { present(); return; }
  for (const m of AHEAD_MUTE) { sv[m] = Chip[m]; Chip[m] = () => {}; }
  BB.save = () => {}; g.onStart = g.onEnd = g.onTut = () => {}; BB.ahead = true;
  let ok = true;
  try { Object.assign(g, c); const dg = dbgOn(); if (dg) BBDbg.pre(g); g.step(); if (dg) BBDbg.post(g); } catch (err) { ok = false; }
  BB.ahead = false; for (const m of AHEAD_MUTE) Chip[m] = sv[m]; BB.save = bs; [g.onStart, g.onEnd, g.onTut] = cb;
  if (ok) present();   // (with the copy)
  Object.assign(g, keep);
  if (!ok) present();
}

/* ---------------- the cabinet ---------------- */
let view = 'show';
// Each game in the row has its art: the printed parts (game.cab: marquee/card/panel/side, lang, ready, onReady, like
// MOCHI_CAB) once its scripts are in, else plain ones; and a still of its title screen for its tube when not played.
const ARTS = {};
const gameOf = id => BB.GAMES.find(g => g.id === id) || null;
const wanted = new Set(), broken = new Set();   // the games whose scripts were asked for (loadNear): their cabinets wait for their own art (unless they failed to load)
function artFor(e) {
  if (ARTS[e.id]) return ARTS[e.id];
  const tate = e.ori === 'tate', still = document.createElement('canvas'), [rw, rh] = resOf(e); still.width = rw; still.height = rh;
  const sg = still.getContext('2d', SCR2D); sg.fillStyle = '#000'; sg.fillRect(0, 0, still.width, still.height);
  // its printed parts: the game's own (game.cab), else ones registered for it (BB_CABS[id], a game whose cab is partly drawn)
  const CAo = () => { const g = gameOf(e.id); return (g && g.cab) || (window.BB_CABS || {})[e.id] || null; };
  // the title screen's logo, drawn where the game draws it (game.logoAt, else the middle of the top) and cut to what it
  // covers; before the game's scripts are in, its name in the arcade font. Drawn into the box mw×mh round (cx, cy).
  const dotLogo = (g, cx, cy, mw, mh) => {
    const gm = gameOf(e.id);
    const [rw, rh] = resOf(e), c = document.createElement('canvas'); c.width = rw; c.height = rh; const cg = c.getContext('2d'); const prev = D.use(cg);
    if (gm && gm.logo) { const at = gm.logoAt || [gm.w / 2, gm.h * 0.2]; BB.useSprites(gm.id); gm.logo(at[0], at[1]); BB.useSprites(game.id); }
    else D.text(e.title, rw / 2, rh * 0.42, 'm', { a: 'c', s: 2 * BB.u({ w: rw, h: rh }), sh: '1' });
    D.use(prev);
    const px = cg.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return;
    const lw = x1 - x0 + 1, lh = y1 - y0 + 1, k = Math.max(1, Math.floor(Math.min(mw / lw, mh / lh) * 4) / 4);
    g.imageSmoothingEnabled = false; g.drawImage(c, x0, y0, lw, lh, Math.round(cx - lw * k / 2), Math.round(cy - lh * k / 2), lw * k, lh * k);
  };
  return (ARTS[e.id] = {
    id: e.id, aspect: tate ? 'tate' : 'yoko', screenCanvas: still,
    alpha: e.pre ? 'pre' : e.alpha ? 'alpha' : false,
    twin: !!e.twin,   // games.js twin: a twin-stick cabinet (two levers and one button: cabinet3d.js)
    gun: !!e.gun,   // games.js gun: a gun cabinet (the blaster in its holster, one big button: cabinet3d.js)   // games.js pre / alpha: the PRE-ALPHA / ALPHA mark on its cabinet (js/alpha.js)
    no: Math.max(1, (window.BB_LIST || []).findIndex(x => x.id === e.id) + 1), title: e.title,   // the collector's plate on the side
    // is the art complete? (Cab paints a cabinet's sheets once, when this says so: all the game's scripts are in (adopt)
    // and its print fonts and pictures have arrived. A game not being loaded is printed with the stand-ins at once)
    ready() { if (!adopted.has(e.id)) return e.id !== game.id && (!wanted.has(e.id) || broken.has(e.id)); const cb = cabOf(gameOf(e.id)); return !cb || !!cb.ready; },
    marquee(g, w, h) {
      const CA = CAo(); if (CA && CA.marquee) return CA.marquee(g, w, h);
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b1450'); gr.addColorStop(1, '#0d0820'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      dotLogo(g, w / 2, h / 2, w * 0.86, h * 0.84);
    },
    // the game's name on the painted front under the control panel: the printed logo (game.cab.logo), else the title
    // screen's dot logo
    front(g, cx, cy, mw, mh) {
      const CA = CAo();
      if (CA && CA.logo) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = mh * 0.03; g.shadowBlur = mh * 0.04; CA.logo(g, cx, cy, mw, Math.min(mh * 0.42, mw * 0.16)); return; }
      dotLogo(g, cx, cy, mw, mh * 0.8);
    },
    card(g, w, h, side) { const CA = CAo(); if (CA && CA.card) return CA.card(g, w, h, side); g.fillStyle = '#120d2a'; g.fillRect(0, 0, w, h); },
    panel(g, w, h, L) { const CA = CAo(); if (CA && CA.panel) return CA.panel(g, w, h, L); g.fillStyle = '#1b1640'; g.fillRect(0, 0, w, h); },
    side(g, w, h, s, safe) { const CA = CAo(); if (!CA || !CA.side) return false; CA.side(g, w, h, s, safe); return true; },   // false: the cabinet paints a plain one; safe: what of it shows (cabinet3d.js sideSafe)
  });
}
// the tube of a game standing beside the one played: its own attract loop (title, cast, scores …), kept in the art (a.S)
// and run by the game's step() — pure in the attract modes (no input, no sound) — while the hall is in view (BB.still is
// true while it draws: a game may reuse a picture there, as METEOR SURF does its 3D wave) (こあ
// 2026-12-11「隣のゲームが動くように（重くない程度に）」: 30 pictures a second, only while looking at the row, and only the
// cabinets the camera actually sees — a phone held upright sees the middle one and the edges of its neighbours)
const ATTRACT = ['title', 'cast', 'scores', 'howplay', 'demo', 'bbdemo'];   // demo: SHADOWPLAY's own; bbdemo: a recorded play (demo.js)
function runStill(gm, n) {
  const a = ARTS[gm.id]; if (!a) return;
  if (!a.S || !ATTRACT.includes(a.S.mode)) { a.S = gm.attractState(); n = Math.max(n, 100); }   // start a little into the title
  const c = a.screenCanvas, g2 = c.getContext('2d'), keep = gm.S, prev = D.use(g2);
  try { BB.useSprites(gm.id); gm.S = a.S; for (let i = 0; i < n; i++) gm.step(); a.S = gm.S; BB.still = true; gm.draw(g2); }   // (a.S = gm.S: the step may hand over a new state, the demo's)
  catch (err) { a.S = null; g2.fillStyle = '#000'; g2.fillRect(0, 0, c.width, c.height); }
  finally { BB.still = false; gm.S = keep; D.use(prev); BB.useSprites(game.id); }
}
const drawStill = gm => runStill(gm, 0);
let stillAcc = 0;
function animStills(dt) {
  stillAcc += dt; if (stillAcc < 1000 / 30 - 2) return;   // 30 pictures a second (they were 15: こあ「フレームレートが低い？」)
  const n = Math.min(8, Math.round(stillAcc / (1000 / 60))); stillAcc = 0;
  const seen = [];
  for (const id in ARTS) { const gm = gameOf(id); if (gm && gm !== game && Cab.seen(id)) { runStill(gm, n); seen.push(id); } }
  if (seen.length) Cab.touch(seen);
}
function stills() { for (const id in ARTS) { const gm = gameOf(id); if (gm && gm !== game) drawStill(gm); } if (window.Cab && Cab.ok) Cab.touch(); }
// a game's scripts arrived: its art follows the language, and its cards are drawn again once its fonts and pictures are in
// (once per game: loadNear hands back the games already in after every step; only that game's cabinet is painted again)
const adopted = new Set();
function adopt(gm) {
  if (!gm) return;
  gm.lang = lang; const cb = cabOf(gm); if (cb) cb.lang = lang;
  if (adopted.has(gm.id)) return; adopted.add(gm.id);
  if (cb) cb.onReady = () => { if (gm !== game) drawStill(gm); if (has3d) { Cab.redraw(gm.id); Cab.touch([gm.id]); } };
  if (gm !== game) drawStill(gm);
  if (has3d) { Cab.redraw(gm.id); Cab.touch([gm.id]); }
}
// a game's screen size: its own (once its scripts are in), else games.js res (a 640×480 board: res: [640, 480]), else by ori
function resOf(e) { const gm = gameOf(e.id); return gm ? [gm.w, gm.h] : e.res ? e.res.slice() : e.ori === 'tate' ? [240, 320] : [320, 240]; }
window.BB_RES = resOf;   // (js/library.js)
const ENTRY = id => (window.BB_LIST || []).find(g => g.id === id) || { id, ori: game.h > game.w ? 'tate' : 'yoko', title: id.toUpperCase() };
const art0 = Object.assign({}, artFor(ENTRY(game.id)), { live: low });
const has3d = !!window.THREE && Cab.init($('gl'), art0);
ARTS[game.id] = art0;
adopt(game);
if (!has3d) document.body.classList.add('no3d');
if (!has3d) { $('gl').style.background = 'radial-gradient(circle at 50% 40%,#2b2350,#07050f 70%)'; }
function setView(v, instant) {
  dirtyScr = true;
  if (v === 'play' && view === 'play') { document.body.classList.remove('attract'); placePad(); hint(); return; }   // already in front of the screen
  view = v === 'play' || !has3d ? 'play' : 'show';
  document.body.classList.toggle('attract', v !== 'play');
  document.body.classList.toggle('hall', view === 'show');
  if (has3d) { Cab.view(v, layout, instant); $('scr').hidden = true; }
  else { $('scr').hidden = false; placeScreen(); }
  placePad(); fsMaxSync(); hint(); tutCap();
}
function hint() {
  const el = $('startHint');
  document.body.classList.toggle('ingame', inGame() && !libOn);
  if (window.BBLib) placeSw();
  const coinOn = !!(window.BBSvc && !BBSvc.free() && view === 'play' && !svc && !libOn && (!game.playing() || (game.S && game.S.mode === 'continue')));
  $('btnCoin').hidden = !(coinOn && isTouch());
  const show = !game.playing() && !ovKind && !libOn && !boot && !svc && !dbgM;
  el.hidden = !show; if (!show) { $('cabDots').style.bottom = '24px'; return; }
  { el.textContent = ''; const g = document.createElement('b'); g.className = 'go'; g.textContent = isTouch() ? T('tapStart') : IN.last === 'pad' ? T('padStart').replace(/\bA\b/, padKeys().J) : T('keyStart').replace(/\/ Z\b/, '/ ' + kbKeys().J); el.appendChild(g); }
  if (view === 'play' && Chip.ctx && !sndLive() && !audioOn) { const m = document.createElement('small'); m.textContent = '♪ ' + T('sndTap'); el.appendChild(m); }
  // the key hints stand side by side in one row under the start line (こあ 2026-12-16「コンパクトに」; the debug key is not named)
  const row = document.createElement('div'); row.className = 'keys';
  // keyboard players: F toggles full screen (shown while the cabinet stands in the hall, こあ 2026-12-11)
  // in front of the screen at the title: X (the fan button: X / Y on a pad) or Esc steps back to the hall (こあ 2026-12-11)
  if (view === 'play' && has3d && !game.playing()) { const m = document.createElement('small'); m.className = 'fk'; const k = document.createElement('kbd'); k.textContent = isTouch() ? 'B' : IN.last === 'pad' ? 'SELECT / X' : 'Esc'; m.append(k, ' ' + T('back')); row.appendChild(m); }
  if (view === 'show' && has3d && !isTouch() && IN.last !== 'pad') { const m = document.createElement('small'); m.className = 'fk'; const k = document.createElement('kbd'); k.textContent = '⟲'; m.append(k, ' ' + T('orbit')); row.appendChild(m); }
  if ((view === 'show' || !has3d) && LIST.length > 1 && !isTouch()) { const m = document.createElement('small'); m.className = 'fk'; const k = document.createElement('kbd'); k.textContent = IN.last === 'pad' ? 'SELECT' : 'L'; m.append(k, ' ' + T('libKey')); row.appendChild(m); }   // the game list
  if (coinOn && !isTouch()) { const m = document.createElement('small'); m.className = 'fk'; const k = document.createElement('kbd'); k.textContent = IN.last === 'pad' ? 'SELECT' : '5'; m.append(k, ' ' + T('coinIn')); row.prepend(m); }
  if (!isTouch() && canFull()) { const m = document.createElement('small'); m.className = 'fk'; const k = document.createElement('kbd'); k.textContent = 'F'; m.append(k, ' ' + T('full')); row.appendChild(m); }
  if (row.childNodes.length) el.appendChild(row);
  const hb = isTouch() && VH() > VW() ? Math.max(12, VH() * 0.03) + 200 : view === 'play' && lsp() ? 8 : 24;
  el.style.bottom = hb + 'px';
  $('cabDots').style.bottom = (hb + el.offsetHeight + 14) + 'px';
}
// the tutorial's line: the game draws it on the screen in dot letters, in every language (js/tutfont.js; こあ2 2026-12-13
// 「もっとインゲームっぽいフォントに」: no HTML caption over the screen any more)
function hookTut(g) { g.tutStr = k => T(k); g.tutKeys = tutKeys; g.onTut = tutCap; }
// the keyboard letters for A and B: Z and X, or the other way round in a game that swaps them (game.keys: ぺったんたん！)
// — or the player's own, from the key / pad config (the first key of each)
const kbKeys = () => { const c = BBMenu.KEYS.get(game).kb, K = BBMenu.KEYS.kname; return { J: K(c.a[0] || 'KeyZ'), F: K(c.b[0] || 'KeyX') }; };
const padKeys = () => { const c = BBMenu.KEYS.get(game).pad, P = BBMenu.KEYS.pname; return { J: P(c.a[0] != null ? c.a[0] : 0), F: P(c.b[0] != null ? c.b[0] : 2) }; };
const tutKeys = () => isTouch() ? { J: 'A', F: 'B', touch: 1 } : IN.last === 'pad' ? padKeys() : kbKeys();   // pad: fan is X/Y (core.js)
function tutCap() { dirtyScr = true; }
hookTut(game);
addEventListener('resize', relayout);

/* ---------------- overlays ---------------- */
// The menus over the screen (pause, how to play, the key / pad config, continue?) are one look: the logo's cream and ink
// with hard ink shadows and the cube's pink / cyan / yellow (as the game list; こあ2 2026-12-16「BITBOXロゴに合うUIに全体を
// リデザイン」), a band of the game's own colours with its marquee on top. Every choice is a .mi button; ← → ↑ ↓ move between
// them by where they stand (navOv), A picks, B / START / SELECT / Esc goes back. items: { k, label, icon, cls, kbd, at: 'top',
// run (picked without closing) }; o: { cls, head, sel, step (called first each step; true = it took the input), paint(el) }
let ovKind = null, ovItems = [], ovSel = 0, ovDone = null, ovStep = null;
const MI = (it, i) => `<button class="mi${it.cls ? ' ' + it.cls : ''}" data-i="${i}" type="button">${it.icon ? `<i class="ic">${it.icon}</i>` : ''}<span class="lb">${it.label}</span>${it.kbd ? `<kbd class="kh">${it.kbd}</kbd>` : ''}</button>`;
function overlay(kind, title, items, body, onPick, o = {}) {
  ovKind = kind; ovItems = items; ovSel = o.sel || 0; ovDone = onPick; ovStep = o.step || null;
  const ov = $('ov'); ov.hidden = false;
  const top = [], rest = [];
  items.forEach((it, i) => { if (it.at === 'top') top.push(MI(it, i)); else if (it.at !== 'body') rest.push(MI(it, i)); });
  ov.innerHTML = `<div class="card${o.cls ? ' ' + o.cls : ''}${rest.length >= 6 ? ' wide' : ''}">${o.head || ''}<div class="cin">${title ? `<h2>${title}</h2>` : ''}${top.length ? `<div class="mtop">${top.join('')}</div>` : ''}${body || ''}${rest.length ? `<div class="mis n${rest.length}">${rest.join('')}</div>` : ''}</div></div>`;
  ov.querySelectorAll('.mi').forEach(b => b.onclick = e => { e.stopPropagation(); ovSel = +b.dataset.i; pickOv(ovSel); });
  ov.onclick = e => { if (e.target === ov && kind !== 'cont') closeOv('back'); };
  if (o.paint) o.paint(ov);
  fitOv(); markOv(!!o.keep); hint(); tutCap();
  if (document.fonts) document.fonts.ready.then(() => { if (ovKind === kind) fitOv(); });   // (the label font may arrive late)
}
// a tile's label stays on one line in every language (こあ2 2026-12-16「設定＝折り返さないようにしたい」): too long for its tile,
// the row's labels all step down together to the size the longest one needs (not below 10px)
function fitOv() {
  const lbs = [...$('ov').querySelectorAll('.mis .mi.tile .lb')]; if (!lbs.length) return;
  for (const l of lbs) l.style.fontSize = '';
  let k = 1;
  for (const l of lbs) if (l.clientWidth && l.scrollWidth > l.clientWidth + 0.5) k = Math.min(k, l.clientWidth / l.scrollWidth);
  if (k < 1) { const f = parseFloat(getComputedStyle(lbs[0]).fontSize); const px = Math.max(10, Math.floor(f * k * 10 - 1) / 10) + 'px'; for (const l of lbs) l.style.fontSize = px; }
}
function markOv(scroll) {
  const kb = IN.last !== 'touch';
  $('ov').querySelectorAll('.mi').forEach(b => { const on = +b.dataset.i === ovSel && kb; b.classList.toggle('sel', on); if (on && scroll) keepIn(b); });
}
// (not scrollIntoView: it would move the page too)
function keepIn(b) { const c = b.closest('.card'); if (!c) return; const r = b.getBoundingClientRect(), cr = c.getBoundingClientRect(); if (r.bottom > cr.bottom - 8) c.scrollTop += r.bottom - cr.bottom + 12; else if (r.top < cr.top + 8) c.scrollTop -= cr.top - r.top + 12; }
function pickOv(i) { const it = ovItems[i]; if (!it) return; Chip.sfx('select'); if (it.run) { it.run(); return; } closeOv(it.k); }
function closeOv(k) { const f = ovDone; $('ov').hidden = true; $('ov').innerHTML = ''; ovKind = null; ovItems = []; ovDone = null; ovStep = null; hint(); tutCap(); if (f) f(k); }
// the next button that way: the nearest whose span overlaps (else the least off to the side); up and down wrap around
function navOv(d) {
  const els = [...$('ov').querySelectorAll('.mi')]; if (!els.length) return null;
  const cur = els.find(e => +e.dataset.i === ovSel); if (!cur) return +els[0].dataset.i;
  const R = e => e.getBoundingClientRect(), r0 = R(cur), v = d === 'u' || d === 'd', sg = d === 'd' || d === 'r' ? 1 : -1;
  const gap = (a0, a1, b0, b1) => Math.max(0, Math.max(a0, b0) - Math.min(a1, b1));
  let best = null, bs = 1e9, wrap = null, ws = 1e9;
  for (const e of els) {
    if (e === cur) continue; const r = R(e);
    const p = v ? ((r.top + r.bottom) - (r0.top + r0.bottom)) / 2 * sg : ((r.left + r.right) - (r0.left + r0.right)) / 2 * sg;
    const g = v ? gap(r.left, r.right, r0.left, r0.right) : gap(r.top, r.bottom, r0.top, r0.bottom);
    const side = v ? Math.abs((r.left + r.right) - (r0.left + r0.right)) / 2 : Math.abs((r.top + r.bottom) - (r0.top + r0.bottom)) / 2;
    const s = p + side * 0.15 + (g > 0 ? 1e4 + g * 3 : 0);   // in line first (spans overlapping), then the nearest
    if (p > 6) { if (s < bs) { bs = s; best = e; } }
    else if (v && p < -6) { if (s < ws) { ws = s; wrap = e; } }   // the far end, for wrapping
  }
  const e = best || wrap; return e ? +e.dataset.i : null;
}
function stepOv() {
  if (ovStep && ovStep()) return;
  const d = IN.p('u') ? 'u' : IN.p('d') ? 'd' : IN.p('l') ? 'l' : IN.p('r') ? 'r' : null;
  if (d) { const n = navOv(d); if (n != null && n !== ovSel) { ovSel = n; Chip.sfx('move'); } markOv(true); }
  if (IN.p('a')) pickOv(ovSel);
  else if (IN.p('b') || IN.p('st') || IN.p('sel')) closeOv('back');
}
// the band on top of a menu: the game's colours and its marquee, a sticker with the menu's name over its lower edge
function ovHead(name, sub) {
  const th = has3d && Cab.theme ? Cab.theme(game.id) : { body: '#3a2a6e', trim: '#ffd23f', ink: '#1d140c' };
  return `<div class="mhd" style="--tb:${th.body};--tt:${th.trim}"><canvas class="mq" width="720" height="180"></canvas></div><div class="mst"><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
}
function paintHead(ov) {
  const cv = ov.querySelector('canvas.mq'); if (!cv) return;
  const a = ARTS[game.id] || artFor(ENTRY(game.id)), g = cv.getContext('2d');
  try { g.save(); a.marquee(g, 720, 180); g.restore(); } catch (err) { cv.hidden = true; }
}
const ICON = BBMenu.ICON, KEYS = BBMenu.KEYS;
// how to play, drawn (こあ2 2026-12-16「遊び方：グラフィカルにわかりやすいUIに」): the controls of a keyboard, a pad or a touch screen
// as pictures — the keys as caps, the pad's d-pad and face buttons, the touch buttons — each with what it does, in cards.
// They follow the key / pad config. A tab for each kind of control (the one in use first)
const devNow = () => isTouch() ? 'touch' : IN.last === 'pad' ? 'pad' : 'kb';
function howBody(dev) {
  const cards = BBMenu.how(game, dev, T, PADL);
  return `<div class="hgrid ${dev}">${cards.map(c => `<div class="hc${c.sys ? ' sys' : ''}"><div class="hg">${c.g}</div><p>${c.v}</p></div>`).join('')}</div>${game.startTutorial ? `<p class="tnote"><i>${ICON.tut}</i><span>${T(game.tutNote || 'tutNote')}</span></p>` : ''}`;
}
function showHow(after, dev, sel) {
  pausedForOv();
  dev = dev || devNow();
  const can = !!game.startTutorial && (!game.playing() || game.S.mode === 'select');   // from the title or the mode select the tutorial can start right away
  const devs = isTouch() ? ['touch', 'pad', 'kb'] : ['kb', 'pad'];
  const DN = { kb: T('kcKb'), pad: T('kcPad'), touch: T('kcTouch') };
  const items = devs.map(d => ({ at: 'top', cls: 'tab' + (d === dev ? ' on' : ''), icon: ICON[d === 'kb' ? 'kb' : d], label: DN[d], run: () => showHow(after, d, ovSel) }));
  const n0 = items.length;
  if (can) items.push({ k: 'tut', label: T('tutGo'), icon: ICON.tut, cls: 'pri' });
  if (dev !== 'touch') items.push({ k: 'keys', label: T('kcT'), icon: ICON.pad });
  items.push({ k: 'ok', label: T('close'), icon: ICON.close });
  overlay('how', '', items, howBody(dev), k => {
    if (k === 'tut') { resume(); if (window.BBSvc && !BBSvc.take()) return; Chip.sfx('coin'); game.startTutorial(); runSid = null; setView('play'); return; }
    if (k === 'keys') return showKeys(() => showHow(after, dev), dev === 'pad' ? 'pad' : 'kb');
    if (after) after();
  }, { cls: 'how', head: ovHead(T('howto'), ''), paint: paintHead, sel: sel != null ? sel : n0 + (can ? 0 : items.length - n0 - 1) });
}
$('btnHow').onclick = () => { if (ovKind) return; const wasPlay = game.canSave() || (game.playing() && game.S.mode !== 'gameover'); showHow(() => { if (wasPlay) pauseMenu(); }); };
let paused = false;
function pausedForOv() { if (game.playing()) { paused = true; Chip.pause(true); } }
// the pause menu, drawn (こあ2 2026-12-16「ストップボタン時のUI自体グラフィカルに」): the game's band, where the run stands, a big
// RESUME, the other choices as icon tiles, and quitting apart at the bottom
function pauseMenu(sel) {
  if (!game.playing() || (game.noPauseMenu || ['gameover', 'entry', 'ending']).includes(game.S.mode)) return;
  if (!paused) Chip.sfx('pause');
  paused = true; Chip.pause(true);
  const startKey = isTouch() ? '' : IN.last === 'pad' ? 'START' : KEYS.kname(KEYS.get(game).kb.st[0] || 'Enter');
  const items = [{ k: 'resume', label: T('resume'), icon: ICON.play, cls: 'big go', kbd: startKey }, { k: 'reset', label: T('pReset'), icon: ICON.power, cls: 'tile cy' }, { k: 'how', label: T('howto'), icon: ICON.how, cls: 'tile ye' }];
  if (!isTouch() || IN.last === 'pad') items.push({ k: 'keys', label: T('kcT'), icon: ICON.pad, cls: 'tile pk' });
  if (!GameSave.phone() && game.canSave()) items.push({ k: 'save', label: T('save'), icon: ICON.save, cls: 'tile pa' });
  items.push({ k: 'quit', label: T('quit'), icon: ICON.quit, cls: 'wide quit' });
  const S = game.S, chips = [];
  const lab = game.canSave() ? (game.saveLabel ? game.saveLabel(S) : S.stage != null ? 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : '') : '') : '';
  if (lab) chips.push(`<span class="ps1">${BBMenu.esc(lab)}</span>`);
  if (typeof S.score === 'number') chips.push(`<span class="ps2"><small>SCORE</small>${BB.D.num(S.score, 6)}</span>`);
  overlay('pause', '', items, chips.length ? `<div class="pst" dir="ltr">${chips.join('')}</div>` : '', k => {
    if (k === 'resume' || k === 'back') return resume();
    // RESET: as the board's reset switch — the run is dropped and the cabinet starts over from the BITBOX logo, then its title
    if (k === 'reset') { resume(); runSid = null; wantOP = false; Chip.release(); Chip.stop(); IN.clear(); booted.delete(game.id); game.S = game.attractState(); if (bootFor(game)) boot.go(); else Chip.play('title'); dirtyScr = true; hint(); return; }
    if (k === 'how') return showHow(() => pauseMenu(2));
    if (k === 'keys') return showKeys(() => pauseMenu(3));
    if (k === 'save') { doSave(); GameSave.toast(null, lang); return pauseMenu(items.findIndex(it => it.k === 'save')); }
    if (k === 'quit') return askQuit(() => toAttract(), () => pauseMenu(items.length - 1));
  }, { cls: 'pause', head: ovHead('PAUSE', ''), paint: paintHead, sel });
}
function resume() { paused = false; Chip.pause(false); IN.clear(); }
$('btnPause').onclick = () => { if (svc) { if (svc.page === 'main') exitTest(); else svc.back(); return; } if (!ovKind) pauseMenu(); };

/* ---------------- the key / pad config (こあ2 2026-12-16「キー・パッドコンフィグをつけて欲しい」) ---------------- */
// js/menus.js KEYS keeps it per game. A row per action (the ways, A and B named as the game uses them, START, a pad's
// SELECT), a few slots in each: pick a slot, then press the key or button for it (the same one again clears it; Backspace
// or Delete clears, Esc cancels; a pad gives up after 6 seconds). A key taken from another action leaves it; one that had
// only it gets the slot's old key. The row of an action lights while it is held, to try the keys. Reset goes back to the game's own
let kc = null;   // { dev, listen: { act, slot, t0, held }, msg }
function showKeys(after, dev, sel) {
  pausedForOv();
  dev = dev || (IN.last === 'pad' ? 'pad' : 'kb');
  kc = { dev, after, listen: null, msg: kc && kc.dev === dev ? kc.msg : '' };
  renderKeys(sel);
}
function renderKeys(sel) {
  const { dev } = kc, c = KEYS.get(game), tab = dev === 'pad' ? c.pad : c.kb, acts = dev === 'pad' ? KEYS.PAD_ACTS : KEYS.KB_ACTS;
  const N = dev === 'pad' ? KEYS.PAD_SLOTS : KEYS.KB_SLOTS;
  const name = a => ({ u: T('kcU'), d: T('kcD'), l: T('kcL'), r: T('kcR'), a: T(PADL.a), b: T(PADL.b), st: T('kcSt'), sel: T('kcSel') })[a];
  const items = [{ at: 'top', cls: 'tab' + (dev === 'kb' ? ' on' : ''), icon: ICON.kb, label: T('kcKb'), run: () => { kc.dev = 'kb'; kc.listen = null; kc.msg = ''; renderKeys(0); } },
    { at: 'top', cls: 'tab' + (dev === 'pad' ? ' on' : ''), icon: ICON.pad, label: T('kcPad'), run: () => { kc.dev = 'pad'; kc.listen = null; kc.msg = ''; renderKeys(1); } }];
  let rows = '';
  for (const a of acts) {
    let slots = '';
    for (let s = 0; s < N; s++) {
      const v = tab[a][s], i = items.length, L = kc.listen && kc.listen.act === a && kc.listen.slot === s;
      const txt = L ? '?' : v == null ? '+' : dev === 'pad' ? KEYS.pname(v) : KEYS.kname(v);
      items.push({ at: 'body', run: () => listenKey(a, s, i) });
      slots += `<button class="mi ks${v == null ? ' em' : ''}${dev === 'pad' && v != null && v < 4 && !L ? ' pf' : ''}${L ? ' ls' : ''}${txt.length > 2 ? ' w' : ''}" data-i="${i}" type="button" dir="ltr">${BBMenu.esc(txt)}</button>`;
      if (v == null) break;   // one empty slot after the keys set
    }
    rows += `<div class="kr" data-a="${a}"><span class="ksg">${BBMenu.actSign(a)}</span><span class="kn">${name(a)}</span><span class="kss">${slots}</span></div>`;
  }
  const set = dev === 'pad' ? c.padSet : c.kbSet;
  items.push({ k: 'reset', label: T('kcReset'), icon: ICON.reset, cls: set ? '' : 'dim', run: () => { if (!set) return; KEYS.put(game, dev, null); kc.listen = null; kc.msg = T('kcDone0'); renderKeys(ovSel); } });
  items.push({ k: 'ok', label: T('close'), icon: ICON.close });
  const L = kc.listen, msg = L ? (dev === 'pad' ? T('kcPressPad') : T('kcPressKey')) : kc.msg || T(dev === 'pad' ? 'kcNotePad' : 'kcNote');
  const pad = dev === 'pad' ? (navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected)) : null;
  const body = `<div class="kcw ${dev}${L ? ' listening' : ''}">${dev === 'pad' ? `<p class="kpn">${pad ? '🎮 ' + BBMenu.esc(pad.id.replace(/\s*\(.*$/, '').slice(0, 48)) : T('kcNoPad')}</p>` : ''}<div class="krs">${rows}</div><p class="kmsg${L ? ' on' : ''}">${msg}</p></div>`;
  overlay('keys', '', items, body, k => { const f = kc && kc.after; kc = null; if (f) f(); else resume(); },
    { cls: 'keys', head: ovHead(T('kcT'), ''), paint: paintHead, sel: sel != null ? sel : 2, step: stepKeys });
}
function listenKey(act, slot, i) {
  if (kc.listen && kc.listen.act === act && kc.listen.slot === slot) { kc.listen = null; renderKeys(i); return; }
  const held = new Set(); const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected);
  if (p) p.buttons.forEach((b, k) => { if (b.pressed) held.add(k); });
  kc.listen = { act, slot, t0: performance.now(), held }; kc.msg = '';
  renderKeys(i);
}
function kcSet(v) {
  const L = kc.listen, dev = kc.dev, c = KEYS.get(game), acts = dev === 'pad' ? KEYS.PAD_ACTS : KEYS.KB_ACTS;
  const r = v === null ? KEYS.clear(dev === 'pad' ? c.pad : c.kb, acts, L.act, L.slot) : KEYS.assign(dev === 'pad' ? c.pad : c.kb, acts, L.act, L.slot, v);
  kc.listen = null;
  if (r === 'need') { kc.msg = T('kcNeed'); Chip.sfx('move'); }
  else if (r !== 'same') { KEYS.put(game, dev, r); kc.msg = ''; Chip.sfx('select'); }
  renderKeys(ovSel);
}
// a key while a slot listens: taken before the game's own input sees it
addEventListener('keydown', e => {
  if (ovKind !== 'keys' || !kc || !kc.listen || kc.dev !== 'kb') return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  if (e.code === 'Escape') { kc.listen = null; renderKeys(ovSel); return; }
  if (e.code === 'Backspace' || e.code === 'Delete') { kcSet(null); return; }
  if (KEYS.RESERVED.has(e.code)) { kc.msg = T('kcResv').replace('{k}', KEYS.kname(e.code)); kc.listen = null; Chip.sfx('move'); renderKeys(ovSel); return; }
  kcSet(e.code);
}, { capture: true });
function stepKeys() {
  if (!kc) return false;
  // try the keys: an action's row lights while it is held
  $('ov').querySelectorAll('.kr').forEach(r => r.classList.toggle('lit', !!IN.held[r.dataset.a]));
  const L = kc.listen; if (!L) return false;
  if (kc.dev === 'pad') {
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected);
    if (p) p.buttons.forEach((b, k) => { if (!b.pressed) L.held.delete(k); });
    const k = p ? p.buttons.findIndex((b, k) => b.pressed && !L.held.has(k) && KEYS.PAD_OK(k)) : -1;
    if (k >= 0) { kcSet(k); IN.clear(); return true; }
    if (performance.now() - L.t0 > 6000) { kc.listen = null; renderKeys(ovSel); }
  }
  return true;   // nothing else moves while a slot listens
}

/* ---------------- the DEBUG MENU (js/debug.js) ---------------- */
// F3 in a game still being made (games.js pre / alpha / dev, or ?debug=1): the menu over the game's screen, the game
// standing still under it. From the hall it steps up to the screen first. A run started in it (a stage chosen) goes
// through start() below: the hall set for play as START would
const dbgOn = () => !!(window.BBDbg && BBDbg.enabled(game));
function openDbg() {
  if (dbgM) { closeDbg(); return; }
  if (!dbgOn() || svc || switching || (has3d && Cab.busy())) return;
  if (window.BBLib && BBLib.on) BBLib.close(true);
  if (ovKind) closeOv();
  if (boot) { boot = null; game.S = game.attractState(); }
  if (has3d && view !== 'play') { booted.add(game.id); approach(false); }
  paused = false; Chip.pause(true); IN.clear();
  dbgM = BBDbg.make(game, {
    start(fn) {
      boot = null; wantOP = false; Chip.release(); Chip.stop(); runSid = null;
      fn();
      if (game.onStart) game.onStart();
      setView('play'); hint();
    },
  });
  dirtyScr = true; hint();
}
function closeDbg() { dbgM = null; Chip.pause(false); IN.clear(); dirtyScr = true; hint(); }

/* ---------------- the TEST MODE (js/service.js) ---------------- */
// the TEST switch: F2, or TEST MODE in the settings. It takes the screen over (in front of it); a run being played ends
// first (asking about a save, as quitting does). EXIT restarts the cabinet: the boot logo, then the title
function enterTest() {
  if (svc || !window.BBSvc || switching || (has3d && Cab.busy())) return;
  if (ovKind) closeOv();
  if (game.playing() && game.S.mode !== 'select') { paused = true; Chip.pause(true); askQuit(() => { resume(); enterTest2(); }, () => resume()); return; }
  enterTest2();
}
function enterTest2() {
  if (window.BBLib && BBLib.on) BBLib.close(true);
  resume(); boot = null; wantOP = false; Chip.release(); Chip.stop(); game.S = game.attractState();
  BBSvc.giveBack(); svc = BBSvc.make(game);
  setView('play');
  dirtyScr = true; hint(); vol();
}
function exitTest() {
  svc = null; Chip.stop(); IN.clear(); booted.delete(game.id); game.S = game.attractState();
  if (bootFor(game)) boot.go(); else Chip.play('title');
  dirtyScr = true; hint(); vol();
}
// A coin (or SERVICE) dropped into a silent attract (DEMO SOUND OFF): the cabinet goes back to its title and the title song
// starts from its top, as the board wakes on a credit, rather than unmuting the loop wherever it had got to (こあ2 2026-12-15
// 「DIPで待機中サウンドをOFFにしてる時…コインを入れたらタイトル曲が最初からなるように」)
function coinWake(f) {
  const was = demoQuiet(); f();
  if (!was || demoQuiet() || boot || wantOP || (has3d && Cab.busy())) return;
  Chip.release(); Chip.stop(); game.S = game.attractState(); Chip.play('title'); dirtyScr = true; vol();
}
// the coin slot on a touch screen (shown while coins are asked for)
$('btnCoin').onclick = e => { e.stopPropagation(); if (window.BBSvc && !svc) { coinWake(() => BBSvc.coin(game.id)); dirtyScr = true; hint(); } };
function doSave() { if (!game.canSave()) return false; GameSave.put(SAVE, { sid: game.S.sid, S: game.snapshot() }); return true; }
function askQuit(yes, no) {
  if (!game.canSave()) { yes(); return; }
  const old = GameSave.get(SAVE);
  GameSave.ask({ lang, over: old && old.sid !== game.S.sid }).then(k => { if (k === 'save') { doSave(); yes(); } else if (k === 'quit') yes(); else if (no) no(); });
}
/* the home button and the BITBOX logo in the header (こあ2 2026-12-16「ホームボタン・BITBOXロゴを押すとゲーム一覧に戻るように
   （筐体から飛んだ人は筐体に、一覧画面からの人は一覧画面に）」): from a game (in front of its screen, playing, paused, the TEST
   MODE) they step back to the game list the player came from: the row of cabinets, or the list view when the game was
   started from there (origin, set as the screen is approached). A run that can be saved asks first, as quitting does.
   In the hall / list itself the home button keeps going to the site's top, and the logo does nothing */
let origin = 'hall';
function inGame() { return !!svc || (has3d ? view === 'play' : game.playing() || !!(game.S && game.S.mode === 'select')); }
function goHall() {
  if (ovKind) closeOv();
  if (svc) { svc = null; IN.clear(); }
  const lib = origin === 'lib' && LIST.length > 1;
  resume(); boot = null; game.S = game.attractState(); Chip.stop(); wantOP = false; setView('show', lib);
  Chip.sfx('select');
  if (lib && !BBLib.on) BBLib.open();
}
function homeKey(e) {
  if (!inGame() || (window.BBLib && BBLib.on)) return false;
  e.preventDefault();
  if ((has3d && Cab.busy()) || switching) return true;
  if (game.playing() && game.canSave()) { if (ovKind) closeOv(); paused = true; Chip.pause(true); askQuit(goHall, () => resume()); return true; }
  goHall(); return true;
}
$('home').addEventListener('click', homeKey);
{ const b = document.querySelector('#top .brand'); if (b) b.addEventListener('click', homeKey); }   // (no focus: Enter is START)

/* ---------------- game flow ---------------- */
// START first shows the mode select on the screen (NORMAL with continues / ARCADE without); the run begins when one is picked
function startNew() { Chip.sfx('coin'); game.selectMode(); runSid = null; if (game.skipSelect) game.skipSelect(); setView('play'); }
function hookRun(g) { g.onStart = () => { runSid = game.S.sid; }; g.onEnd = onEnd; }
let runSid = null;
function startFromAttract() {
  if (window.BBSvc && !BBSvc.take()) { dirtyScr = true; return; }   // coins on and no credit: INSERT COIN flashes
  const sv = GameSave.get(SAVE);
  if (sv && sv.S) {
    overlay('cont', T('contQ'), [{ k: 'cont', label: T('cont') + ' — ' + (game.saveLabel ? game.saveLabel(sv.S) : 'STAGE ' + (sv.S.stage + 1) + (sv.S.round > 1 ? ' / ROUND ' + sv.S.round : '')), icon: ICON.play, cls: 'big go' }, { k: 'new', label: T('newg'), icon: ICON.restart, cls: 'wide' }], `<p class="when">${GameSave.when(sv.at, lang)}</p>`, k => {
      // a save is good for one go (こあ 2026-12-11「再開したらセーブデータは消して、テンポラリなセーブに」): taken out as it is resumed
      if (k === 'cont') { Chip.sfx('coin'); GameSave.clear(SAVE); game.restore(JSON.parse(JSON.stringify(sv.S))); runSid = sv.sid; Chip.play(game.resumeSong(game.S)); setView('play'); }
      else if (k === 'new') startNew();
    }, { cls: 'cont', head: ovHead('SAVE DATA', ''), paint: paintHead });
    return;
  }
  startNew();
}
// Esc at the title (in front of the screen) steps back to the hall instead of starting (core.js maps Esc to START)
addEventListener('keydown', e => {
  if (e.code !== 'Escape' || !has3d || view !== 'play' || game.playing() || ovKind || svc || dbgM || Cab.busy()) return;
  e.preventDefault(); e.stopImmediatePropagation(); toAttract();
}, { capture: true });
function toAttract() { resume(); boot = null; game.S = game.attractState(); Chip.stop(); wantOP = false; setView('show'); }
/* the BITBOX logo and sound logo as a game starts (js/bootlogo.js; こあ2 2026-12-13「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを
   起動時につけてください」): once per game per visit, when its screen is reached. While the camera zooms in the tube is dark
   (the logo's first frame); it runs once the camera has arrived (loop), then the title and its tune come up. Any button,
   a tap or a click skips it */
let boot = null;
const booted = new Set();
function bootFor(g) {
  if (!window.BBBoot || booted.has(g.id)) return false;
  booted.add(g.id); boot = BBBoot.make(g.w / BB.u(g), g.h / BB.u(g)); dirtyScr = true; hint(); return true;
}
function endBoot() { boot = null; game.S = game.attractState(); dirtyScr = true; if (!game.playing()) Chip.play('title'); hint(); }
// from the hall: step up to the cabinet. The camera zooms in to the title screen; the OP starts when it arrives (in loop)
let wantOP = false;
function approach(viaLib) {
  origin = viaLib ? 'lib' : 'hall';
  game.S = game.attractState(); Chip.stop(); Chip.sfx('select'); const b = bootFor(game); setView('play');
  if (has3d) wantOP = true; else if (b) boot.go(); else Chip.play('title');
}
// after a game the camera stays on the screen (title / BEST 10 run there): START or A plays again at once (こあ 2026-12-11)
const onEnd = () => { const sv = GameSave.get(SAVE); if (sv && sv.sid === runSid) GameSave.clear(SAVE); runSid = null; document.body.classList.add('attract'); hint(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && game.playing() && !paused && !ovKind) pauseMenu(); });

/* ---------------- touch input ---------------- */
const dpad = $('dpad');
// the stick is relative (こあ2 2026-12-12、CONSOLE と揃えて「アーケードも」): where the finger lands is the centre, and the way
// it slides from there picks the direction — wherever it goes, off the ring too (the finger is captured until it lifts).
// The centre trails the finger once it is more than a reach away, so turning back answers at once instead of first
// sliding all the way home. All in turned coordinates (toL), so it works the same with the page turned sideways
let dpId = null, dpW = 150, dpO = [0, 0];   // the pad's size is measured once per touch: reading it on every move forced a layout
function dpSet(x, y) {
  [x, y] = toL(x, y);
  const reach = dpW * 0.26, dead = dpW * 0.085;
  let dx = x - dpO[0], dy = y - dpO[1], d = Math.hypot(dx, dy);
  if (d > reach) { dpO = [x - dx / d * reach, y - dy / d * reach]; dx = x - dpO[0]; dy = y - dpO[1]; d = reach; }
  const want = { l: 0, r: 0, u: 0, d: 0 };
  if (d >= dead) { const a = Math.atan2(dy, dx), s8 = Math.round(a / (Math.PI / 4)); const m = ((s8 % 8) + 8) % 8;
    if (m === 0 || m === 1 || m === 7) want.r = 1; if (m === 3 || m === 4 || m === 5) want.l = 1; if (m === 1 || m === 2 || m === 3) want.d = 1; if (m === 5 || m === 6 || m === 7) want.u = 1; }
  for (const k in want) { if (want[k]) IN.down(k, 4); else IN.up(k, 4); dpad.querySelector('i.' + k).classList.toggle('on', !!want[k]); }
  const k = Math.min(1, d / reach) * dpW * 0.2;   // the knob leans the way the finger slides
  dpad.querySelector('b').style.transform = d ? `translate(calc(-50% + ${(dx / d * k).toFixed(1)}px), calc(-50% + ${(dy / d * k).toFixed(1)}px))` : '';
}
function dpClear() { for (const k of ['l', 'r', 'u', 'd']) { IN.up(k, 4); dpad.querySelector('i.' + k).classList.remove('on'); } dpad.querySelector('b').style.transform = ''; dpad.classList.remove('act'); }
dpad.addEventListener('pointerdown', e => { e.preventDefault(); if (dpId !== null) return; IN.last = 'touch'; dpId = e.pointerId; dpW = dpad.offsetWidth || 150; dpO = toL(e.clientX, e.clientY); dpad.classList.add('act'); dpad.setPointerCapture(e.pointerId); dpSet(e.clientX, e.clientY); });
dpad.addEventListener('pointermove', e => { if (e.pointerId === dpId) dpSet(e.clientX, e.clientY); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(ev, e => { if (e.pointerId === dpId) { dpId = null; dpClear(); } });
document.querySelectorAll('.pb').forEach(b => {
  const k = b.dataset.b;
  b.addEventListener('pointerdown', e => { e.preventDefault(); IN.last = 'touch'; b.setPointerCapture(e.pointerId); IN.down(k, 4); b.classList.add('on'); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { IN.up(k, 4); b.classList.remove('on'); });
});
// the aim stick of a twin-stick game (game.twinTouch(), IRON ZEPPELIN — こあ2 2026-12-13「スマホ→ツインスティックに」): it
// gives the way the guns should face as IN.aim2 (an angle; null when let go). Since こあ2 2026-12-15「右側も相対移動右半分で」
// it is the right half of the screen (#azone), relative like the left: where the finger lands is the middle, the way it
// slides from there is the aim (the middle trails the finger past the reach, so turning back answers at once). Both
// sticks are drawn (levAt): see-through in their places at rest, and under the finger, held, wherever it lands
// (こあ2「左右ともにレバー表示はないとわかりづらい…指を置き直した位置にレバーが表示される感じに」)
const apad = $('apad'), az = $('azone'); let apId = null, apC = [0, 0], apW = 150;
// a tap does not aim (こあ2 2026-12-15「右レバーダブルタップでブロードサイド、その際にブレが起きないよう対策」): a touch aims
// only once it has slid a little (a tenth of the stick) or been held 130 ms; one let go before that is a tap. A second
// touch within 300 ms of a tap, near it, fires the broadside, and that touch does not aim either until it slides or is
// held the same way. So a double tap leaves the guns where they were
const AP_HOLD = 130, AP_GAP = 300;
let apPend = false, apT0 = 0, apP0 = [0, 0], apLast = [0, 0], apTapAt = -1e9, apTapP = [0, 0], apFireUp = 0;
function apSet(x, y) {
  apLast = [x, y];
  [x, y] = toL(x, y);
  if (apPend) {
    if (Math.hypot(x - apP0[0], y - apP0[1]) < apW * 0.1 && performance.now() - apT0 < AP_HOLD) return;
    apPend = false;
  }
  let dx = x - apC[0], dy = y - apC[1], d = Math.hypot(dx, dy); const reach = apW * 0.36;
  if (d > reach) { apC = [x - dx / d * reach, y - dy / d * reach]; dx = x - apC[0]; dy = y - apC[1]; d = reach; }
  // calm (こあ2 2026-12-14「右側がクイックすぎて操作しづらい」): a middle that does nothing, entered and left at different
  // radii so a thumb resting at its edge does not flicker; back inside it the last way is kept (a small slip of the
  // thumb does not swing the guns), and how far it is pushed past it goes as IN.aim2m (0..1, the turn speed)
  const dead = apW * (IN.aim2 == null ? 0.12 : 0.08);
  if (d >= dead) { IN.aim2 = Math.atan2(dy, dx); IN.aim2m = Math.min(1, (d - apW * 0.08) / (reach - apW * 0.08)); }
  else if (IN.aim2 != null) IN.aim2m = 0;
  levKnob(apad, dx, dy, d, reach);
}
function apClear() { apId = null; apPend = false; IN.aim2 = null; IN.aim2m = 0; apad.classList.remove('fire'); levHome(apad); az.classList.remove('act'); }
// a drawn stick (the move lever or the aim stick of a twin game) brought under the finger while it is held, and home
function levAt(el, cx, cy) {
  el.style.transform = ''; const r = el.getBoundingClientRect(), [hx, hy] = toL(r.left + r.width / 2, r.top + r.height / 2), [fx, fy] = toL(cx, cy);
  el.style.transform = `translate(${(fx - hx).toFixed(1)}px, ${(fy - hy).toFixed(1)}px)`; el.classList.add('act', 'held');
}
function levHome(el) { el.style.transform = ''; el.classList.remove('act', 'held'); levKnob(el, 0, 0, 0, 1); }
function levKnob(el, dx, dy, d, reach) {
  const k = Math.min(1, d / reach) * (el.offsetWidth || 150) * 0.2;
  el.querySelector('b').style.transform = d ? `translate(calc(-50% + ${(dx / d * k).toFixed(1)}px), calc(-50% + ${(dy / d * k).toFixed(1)}px))` : '';
}
az.addEventListener('pointerdown', e => {
  e.preventDefault(); if (apId !== null) return; IN.last = 'touch'; apId = e.pointerId;
  apW = apad.offsetWidth || 150; apC = apP0 = toL(e.clientX, e.clientY); apPend = true; apT0 = performance.now();
  levAt(apad, e.clientX, e.clientY); az.classList.add('act');
  // the second tap: the broadside, at once (A is pressed for this step and let go the frame after, twinCheck)
  if (apT0 - apTapAt < AP_GAP && Math.hypot(apP0[0] - apTapP[0], apP0[1] - apTapP[1]) < apW * 0.45) { apTapAt = -1e9; IN.down('a', 4); apFireUp = 2; apad.classList.add('fire'); }
  az.setPointerCapture(e.pointerId); apSet(e.clientX, e.clientY);
});
az.addEventListener('pointermove', e => { if (e.pointerId === apId) apSet(e.clientX, e.clientY); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) az.addEventListener(ev, e => {
  if (e.pointerId !== apId) return;
  if (ev === 'pointerup' && apPend && !apFireUp && !apad.classList.contains('fire')) { apTapAt = performance.now(); apTapP = apP0; }   // a tap: the first of a double tap?
  apClear();
});
// the left half of the screen moves the ship (こあ2 2026-12-15「画面左半分（レバーなし）相対移動」): no lever is drawn; where a finger
// lands is the middle, the way it slides from there is the direction (as the stick, dpSet), with a faint ring under it
const mz = $('mzone'); let mzId = null, mzO = [0, 0];
const MZ_REACH = 34, MZ_DEAD = 8;
// A game with touch4 (ぺったんたん！, こあ2 2026-12-15「上下移動の誤爆がちょいちょいある。はしごのところ」) gets four ways with
// the sideways ones first instead of eight: a ladder or a drop-through is taken by up or down alone, and a thumb
// sliding along a floor that wanders a little up or down (as thumbs do) must not catch a ladder on the way past. So,
// away from a ladder: from rest a way within 40° of upright is up / down; once walking it takes a steep 62° (or a quick
// slide that is mostly up / down, MZ_FLICK) to turn up / down, and 38° to turn back sideways.
// Where up or down does something (game.touchNear(): at a ladder, a pole, on one) that strictness made climbing hard
// (こあ2 2026-12-15「ハシゴの近くで上を押しても登らなくなって逆に難しくなりました」): there a way 30° off level is
// enough (a short quick slide too, MZ_FLICK_NEAR), and back to sideways only under 20°. The finger held still is
// looked at again every frame (mzTick), so a slide held up-and-across catches the ladder as Pyon reaches it.
// A turn re-centres the slide on the new axis, so the old way's offset does not linger (mzAx: 0 none, 1 sideways, 2 up / down)
let mzAx = 0, mzL = null, mzAy = null, mzAh = null, mzP = null;   // mzL: the last point; mzAy / mzAh: a run of steps up / down or sideways; mzP: the finger (page px)
const MZ_FLICK = 14, MZ_FLICK_NEAR = 8, MZ_FLICK_MS = 220;
const TAN = a => Math.tan(a * Math.PI / 180), T20 = TAN(20), T30 = TAN(30), T38 = TAN(38), T50 = TAN(50), T62 = TAN(62);
// a run of steps that go mostly one way (twice as much as the other), the same sign, begun less than MZ_FLICK_MS ago
function mzRun(r, v, now) { return r && Math.sign(r.v) === Math.sign(v) && now - r.t < MZ_FLICK_MS ? { v: r.v + v, t: r.t } : { v, t: now }; }
function mzAxis(x, y, dx, dy, d) {
  const now = performance.now();
  if (mzL) { const sx = x - mzL[0], sy = y - mzL[1];
    if (Math.abs(sy) > Math.abs(sx) * 2) { mzAy = mzRun(mzAy, sy, now); mzAh = null; }
    else if (Math.abs(sx) > Math.abs(sy) * 2) { mzAh = mzRun(mzAh, sx, now); mzAy = null; } }
  mzL = [x, y];
  if (d < MZ_DEAD) { mzAx = 0; return 0; }
  const near = !!(game.touchNear && game.touchNear()), fl = near ? MZ_FLICK_NEAR : MZ_FLICK;
  const ax = Math.abs(dx), ay = Math.abs(dy), live = r => r && now - r.t < MZ_FLICK_MS && Math.abs(r.v) >= fl;
  if (mzAx === 1) { if (ay > ax * (near ? T30 : T62) || live(mzAy)) { mzAx = 2; mzO = [x, live(mzAy) ? y - Math.sign(mzAy.v) * MZ_DEAD * 2 : mzO[1]]; } }
  else if (mzAx === 2) { if (ay < ax * (near ? T20 : T38) || (!near && live(mzAh))) { mzAx = 1; mzO = [live(mzAh) ? x - Math.sign(mzAh.v) * MZ_DEAD * 2 : mzO[0], y]; } }
  else mzAx = ay > ax * (near ? T30 : T50) ? 2 : 1;
  return mzAx;
}
function mzTick() { if (mzId !== null && mzP && game.touch4) mzSet(mzP[0], mzP[1]); }
function mzSet(x, y) {
  mzP = [x, y]; [x, y] = toL(x, y);
  let dx = x - mzO[0], dy = y - mzO[1], d = Math.hypot(dx, dy);
  if (d > MZ_REACH) { mzO = [x - dx / d * MZ_REACH, y - dy / d * MZ_REACH]; dx = x - mzO[0]; dy = y - mzO[1]; d = MZ_REACH; }
  const want = { l: 0, r: 0, u: 0, d: 0 };
  if (game.touch4) {
    const a = mzAxis(x, y, dx, dy, d); dx = x - mzO[0]; dy = y - mzO[1]; d = Math.hypot(dx, dy);
    if (a === 1 && dx) want[dx > 0 ? 'r' : 'l'] = 1; else if (a === 2 && dy) want[dy > 0 ? 'd' : 'u'] = 1;
  } else if (d >= MZ_DEAD) { const a = Math.atan2(dy, dx), m = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
    if (m === 0 || m === 1 || m === 7) want.r = 1; if (m === 3 || m === 4 || m === 5) want.l = 1; if (m === 1 || m === 2 || m === 3) want.d = 1; if (m === 5 || m === 6 || m === 7) want.u = 1; }
  for (const k in want) { if (want[k]) IN.down(k, 4); else IN.up(k, 4); }
  if (halfOn) guideSet(want);
  else if (twinOn) { for (const k in want) dpad.querySelector('i.' + k).classList.toggle('on', !!want[k]); levKnob(dpad, dx, dy, d, MZ_REACH); }
  const ring = mz.querySelector('i'), dot = mz.querySelector('b');
  ring.style.transform = `translate(${mzO[0].toFixed(1)}px, ${mzO[1].toFixed(1)}px)`;
  dot.style.transform = `translate(${(mzO[0] + (d ? dx / d * Math.min(d, MZ_REACH) * 0.7 : 0)).toFixed(1)}px, ${(mzO[1] + (d ? dy / d * Math.min(d, MZ_REACH) * 0.7 : 0)).toFixed(1)}px)`;
}
function mzClear() { mzId = null; mzAx = 0; mzL = mzAy = mzAh = mzP = null; for (const k of ['l', 'r', 'u', 'd']) IN.up(k, 4); mz.classList.remove('act'); guideSet(null); levHome(dpad); }
// the drawn lever of a half-touch game (twinCheck): the arrows of the way held lit, the knob leaning that way; null: at rest
function guideSet(want) {
  for (const k of ['l', 'r', 'u', 'd']) dpad.querySelector('i.' + k).classList.toggle('on', !!(want && want[k]));
  const x = want ? want.r - want.l : 0, y = want ? want.d - want.u : 0, n = Math.hypot(x, y), k = (dpad.offsetWidth || 150) * 0.2;
  dpad.querySelector('b').style.transform = n ? `translate(calc(-50% + ${(x / n * k).toFixed(1)}px), calc(-50% + ${(y / n * k).toFixed(1)}px))` : '';
  dpad.classList.toggle('act', !!want);
}
// a flipper game (game.flipTouch(); made for SKY PINBALL, which was dropped 2026-12-16): the left half is the left flipper and the right half (jzone) the right one,
// held while the finger stays down; a quick slide up on either half nudges the table (u, a tap of a few frames)
const flipOn = () => halfOn && !!(game.flipTouch && game.flipTouch());
let nudgeT = 0, flipY = new Map();
function flipSlide(e) { const y0 = flipY.get(e.pointerId); if (y0 == null) return; const y = toL(e.clientX, e.clientY)[1]; if (y0 - y > 26) { flipY.set(e.pointerId, -1e9); IN.down('u', 4); nudgeT = 6; } else if (y > y0) flipY.set(e.pointerId, y); }
mz.addEventListener('pointerdown', e => { if (!flipOn()) return; e.preventDefault(); e.stopImmediatePropagation(); IN.last = 'touch'; flipY.set(e.pointerId, toL(e.clientX, e.clientY)[1]); IN.down('l', 4); mz.classList.add('act'); mz.setPointerCapture(e.pointerId); });
mz.addEventListener('pointermove', e => { if (flipOn() && flipY.has(e.pointerId)) { e.stopImmediatePropagation(); flipSlide(e); } });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) mz.addEventListener(ev, e => { if (!flipY.has(e.pointerId) || !jzIds) return; flipY.delete(e.pointerId); e.stopImmediatePropagation(); if (![...flipY.keys()].some(k => !jzIds.has(k))) { IN.up('l', 4); mz.classList.remove('act'); } });
mz.addEventListener('pointerdown', e => { e.preventDefault(); if (mzId !== null) return; IN.last = 'touch'; mzId = e.pointerId; mzO = toL(e.clientX, e.clientY); mz.classList.add('act'); if (twinOn) levAt(dpad, e.clientX, e.clientY); mz.setPointerCapture(e.pointerId); mzSet(e.clientX, e.clientY); });
mz.addEventListener('pointermove', e => { if (e.pointerId === mzId) mzSet(e.clientX, e.clientY); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) mz.addEventListener(ev, e => { if (e.pointerId === mzId) mzClear(); });
// the right half of a half-touch game (game.halfTouch(), ぺったんたん！ — こあ2 2026-12-15「右側どこでもタップでジャンプ、うちわだけボタン」):
// a touch anywhere there holds A for as long as it stays down (a long press jumps higher), with a faint ring under the
// finger; B keeps its button, laid over this half. A second finger landing while the first still holds presses A again,
// so a quick re-tap is never swallowed
const jz = $('jzone'), jzIds = new Map();
function jzRing(e) { const [x, y] = toL(e.clientX, e.clientY); jz.querySelector('i').style.transform = `translate(${(x - jz.offsetLeft).toFixed(1)}px, ${(y - jz.offsetTop).toFixed(1)}px)`; }
function jzClear() { jzIds.clear(); IN.up('a', 4); jz.classList.remove('act'); }
jz.addEventListener('pointerdown', e => {
  e.preventDefault(); IN.last = 'touch'; if (jzIds.size) IN.up('a', 4);
  jzIds.set(e.pointerId, 1); IN.down('a', 4); jz.setPointerCapture(e.pointerId); jzRing(e); jz.classList.add('act');
  if (flipOn()) flipY.set(e.pointerId, toL(e.clientX, e.clientY)[1]);
});
jz.addEventListener('pointermove', e => { if (flipOn() && flipY.has(e.pointerId)) flipSlide(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) jz.addEventListener(ev, e => {
  flipY.delete(e.pointerId); if (!jzIds.delete(e.pointerId)) return; if (!jzIds.size) { IN.up('a', 4); jz.classList.remove('act'); }
});
// checked every display frame (a compare, no layout unless it flips): the stick shows only while the game wants it
function twinCheck() {
  mzTick();
  if (nudgeT && !--nudgeT) IN.up('u', 4);
  if (apFireUp && !--apFireUp) IN.up('a', 4);
  if (apPend && apId !== null && performance.now() - apT0 >= AP_HOLD) apSet(apLast[0], apLast[1]);   // held still: it aims now
  const ok = isTouch() && !ovKind && !paused, on = ok && !!(game.twinTouch && game.twinTouch());
  // (half stays through a pause or menu, which lies over it: the controls behind the menu do not change shape)
  const half = isTouch() && !on && !!(game.halfTouch && game.halfTouch());
  // A comes back (see-through, like B) where the game says so: outside the action (the opening's pages, menus — こあ2
  // 2026-12-15「オープニングの文字送りなどでAボタンが消えるとわかりにくくなります」), so it is plain what to press; the right half still takes it
  const showA = half && !!(game.halfA && game.halfA());
  const flip = half && !!(game.flipTouch && game.flipTouch());
  if (on === twinOn && half === halfOn && showA === halfAOn && flip === flipWas) return;
  flipWas = flip;
  halfAOn = showA;
  // twin: A and B give way to the left half (mzone, moves) and the right half (azone, aims; a double tap is A).
  // half: A gives way to the left half (mzone) and the right half (jzone, a tap anywhere there is A); B stays
  twinOn = on; halfOn = half; const mzOn = on || half, pd = $('pad'), pB = pd.querySelector('.pbB'), pA = pd.querySelector('.pbA');
  apad.hidden = !on; mz.hidden = !mzOn; jz.hidden = !half;
  // half: the lever is still drawn in its place, see-through and not to be held (a finger anywhere on the left half is the
  // lever), its arrows and knob showing the way held, so a first-timer sees there is a lever (こあ2 2026-12-15「ゲーム開始時に
  // 操作レバーが無いのが初見の人からすると違和感ありあり」; guideSet). The twin's left half stays bare (こあ2「レバーなし」)
  // twin: both sticks drawn (see-through at rest, under the finger while held: levAt), the right half aims (azone)
  // (a twin game with twinB keeps B as a button beside the aim half: HOOK & LADDER's hook, こあ2 2026-12-18)
  const keepB = on && !!game.twinB;
  pB.hidden = on && !keepB; $('dpad').hidden = false; dpad.classList.toggle('guide', half || on); apad.classList.toggle('guide', on); az.hidden = !on; mz.classList.toggle('lev', on);
  if (flip) { $('dpad').hidden = true; pB.hidden = true; }   // a flipper game: the halves are the flippers, nothing drawn over them
  if (!half) guideSet(null); pA.hidden = mzOn && !showA; pd.classList.toggle('twin', on); pd.classList.toggle('twinB', keepB); pd.classList.toggle('half', half);
  if (!on) apClear(); if (!mzOn) mzClear(); if (!half) jzClear();
  if (mzOn && dpId !== null) { dpId = null; dpClear(); }
  if (pA.hidden) { IN.up('a', 4); pA.classList.remove('on'); }
  if (on && !keepB) { IN.up('b', 4); pB.classList.remove('on'); }
  placePad();
}
// tap the cabinet / screen to start (attract)
// in the hall a sideways swipe steps to the next / previous cabinet instead (more than one game, spec §1)
let swipe = null;
$('gl').addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') IN.last = 'touch';
  if (game.playing() || ovKind || view !== 'show') return;   // (a swipe while walking is taken as the next step)
  // a mouse drags the view round the cabinet; a click (no drag) steps up to it
  if (e.pointerType === 'mouse' && has3d) { swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: true, lx: e.clientX, ly: e.clientY, moved: 0 }; $('gl').setPointerCapture(e.pointerId); return; }
  if (LIST.length < 2) { if (!(has3d && Cab.busy())) approach(); return; }
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
$('gl').addEventListener('pointermove', e => {
  const s0 = swipe; if (!s0 || !s0.mouse || s0.id !== e.pointerId) return;
  let [x, y] = toL(e.clientX, e.clientY); const [lx, ly] = toL(s0.lx, s0.ly); s0.lx = e.clientX; s0.ly = e.clientY;
  s0.moved += Math.hypot(x - lx, y - ly);
  if (s0.moved > 5) { Cab.orbit(x - lx, y - ly); document.body.classList.add('orbiting'); }
});
$('gl').addEventListener('lostpointercapture', () => { if (swipe && swipe.mouse) { swipe = null; Cab.orbitEnd(); document.body.classList.remove('orbiting'); } });
$('gl').addEventListener('pointerup', e => {
  const s0 = swipe; swipe = null;
  if (s0 && s0.mouse) { Cab.orbitEnd(); document.body.classList.remove('orbiting'); if (s0.moved <= 5 && s0.id === e.pointerId && !game.playing() && !ovKind && view === 'show' && !Cab.busy()) approach(); return; }
  if (!s0 || s0.id !== e.pointerId || game.playing() || ovKind || view !== 'show') return;
  let [dx, dy] = toL(e.clientX, e.clientY); const [sx, sy] = toL(s0.x, s0.y); dx -= sx; dy -= sy;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  else if (Math.hypot(dx, dy) < 24 && !(has3d && Cab.busy())) approach();
});
$('gl').addEventListener('pointercancel', () => { swipe = null; });
$('scr').addEventListener('pointerdown', e => { if (boot) { if (boot.running && !boot.step(true)) endBoot(); return; } if (!game.playing() && !ovKind) (view === 'show' ? approach : startFromAttract)(); });
addEventListener('touchstart', () => { if (IN.last !== 'touch') { IN.last = 'touch'; placeScreen(); hint(); } }, { passive: true });

/* ---------------- full screen (F key, the options) ---------------- */
function canFull() { const el = document.documentElement; return !!(el.requestFullscreen || el.webkitRequestFullscreen); }
function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function toggleFull() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { const r = f.call(el); if (r && r.catch) r.catch(() => {}); } }
}
addEventListener('keydown', e => {
  if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
  e.preventDefault(); toggleFull();
});
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (has3d) Cab.resize(); placeScreen(); hint(); $('optFull').setAttribute('aria-pressed', isFull()); });

/* ---------------- the mouse pointer (こあ 2026-12-16「フルスクやゲームの上にポインタがあるときは消える」) ----------------
   The system pointer is hidden while it is over the game's screen (#scr: the games that aim with the mouse draw their
   own sight there), and in full screen anywhere once the mouse has rested for a moment (it comes back as soon as it
   moves). It always shows over the controls: the header, its pop-ups, the menus over the screen, the game list and the
   pad, and while the mouse drags the view round the cabinet in the hall. Checked as the mouse moves and a few times a
   second, so it also follows the screen appearing or a menu opening under a pointer that stands still. */
const CUR = { x: -1, y: -1, t: 0, off: false };
const CUR_UI = 'button,a,input,select,textarea,label,#top,.pop,#ov,#lib,#pad';
const CUR_IDLE = 1500;   // ms of rest before the pointer goes in full screen
function curCheck() {
  if (CUR.x < 0) return;
  const el = document.elementFromPoint(CUR.x, CUR.y), scr = $('scr');
  const ui = !el || !!el.closest(CUR_UI);
  const over = !ui && !scr.hidden && scr.contains(el);
  const off = !ui && !(swipe && swipe.mouse) && (over || (isFull() && performance.now() - CUR.t > CUR_IDLE));
  if (off !== CUR.off) { CUR.off = off; document.body.classList.toggle('nocur', off); }
}
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; CUR.x = e.clientX; CUR.y = e.clientY; CUR.t = performance.now(); curCheck(); }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { CUR.x = -1; if (CUR.off) { CUR.off = false; document.body.classList.remove('nocur'); } });
setInterval(curCheck, 200);

/* ---------------- other games (spec §1) ---------------- */
// one game per page (?g=<id>, see games.js): switching loads the page for the other game. In the hall ◀ ▶ step through
// the cabinets; the header's list picks one from anywhere (asking to save first while a game is on, like the home link)
// a game still being made (dev: true in games.js) opens only by its ?g= address and is listed only while it is open
const LIST = (window.BB_LIST || []).filter(g => !g.dev || g.id === game.id);
let gi = LIST.findIndex(g => g.id === game.id);
const at = i => LIST[((i % LIST.length) + LIST.length) % LIST.length];
// the row around the game played: ±3 (beyond ±2 out of sight until walked to), and the games either side loaded
// Past ±3 the rest of the list stands further along (up to ±6, each game once): built and printed in the hall's idle
// moments (the far ones at half size, Cab lod 2), so walking quickly along the row never reaches a cabinet that has yet
// to be printed — with 12 games each lap used to throw away and print anew the ones past ±3, and a quick walk outran the
// printing, leaving gaps in the row (こあ2 2026-12-13「早くスクロールすると筐体が出ない」)
const rowSpan = () => { const n = LIST.length, r = Math.max(3, Math.min(6, n >> 1)); return [-Math.max(3, Math.min(6, n - 1 - r)), r]; };
function layRow() {
  if (!has3d) return;
  const list = [{ k: 0, id: game.id, art: ARTS[game.id] }];
  const [k0, k1] = rowSpan();
  if (LIST.length > 1) for (let k = k0; k <= k1; k++) if (k) { const e = at(gi + k); list.push({ k, id: e.id, art: artFor(e) }); }
  Cab.row(list);
}
// The two beside the one played first: ±2 are asked for only once those are in and printed (or after 2 s), so on a slow
// connection the cabinets the hall shows first do not share it with the ones it does not (こあ 2026-12-12「新規にロード
// した際の読み込みが遅い」). (-2 before +2: the slow sway looks from the right, so a wide window sees the one on the left)
function loadNear() {
  if (LIST.length < 2) return;
  const [k0, k1] = rowSpan(), far = [];
  for (let k = 3; k <= Math.max(-k0, k1); k++) { if (k <= k1) far.push(k); if (-k >= k0) far.push(-k); }
  const ks = [1, -1, -2, 2, ...far].filter(k => at(gi + k).id !== game.id);
  for (const k of ks) wanted.add(at(gi + k).id);
  const go = k => { const id = at(gi + k).id; return BB_LOAD(id).then(g => { if (g) adopt(g); else broken.add(id); return g; }); };
  const printed = g => { const cb = cabOf(g); return !g || !cb || cb.ready; };
  const near = ks.filter(k => Math.abs(k) === 1).map(go);
  Promise.all(near).then(gs => new Promise(res => { const t0 = performance.now(); (function chk() { if (gs.every(printed) || performance.now() - t0 > 2000) res(); else setTimeout(chk, 80); })(); }))
    .then(() => { for (const k of ks) if (Math.abs(k) === 2) go(k); for (const k of ks) if (Math.abs(k) > 2) go(k); });   // (BB_LOAD runs them one after another)
}
let switching = false;
// switch to game id in this page. dir ±1: stepped along the row in the hall — the camera walks to the next cabinet first
function goGame(id, dir) {
  if (id === game.id || switching) return;
  if (game.playing() && game.canSave()) { paused = true; Chip.pause(true); askQuit(() => { resume(); game.S = game.attractState(); goGame(id, 0); }, () => resume()); return; }
  switching = true;
  const load = BB_LOAD(id);
  const walk = dir && has3d && view === 'show';
  if (walk) { Chip.sfx('move'); Cab.slideOut(dir, () => load.then(g => { if (g) bind(g); Cab.settle(); switching = false; const d = nextStep; nextStep = 0; if (d) step(d); })); }
  else if (has3d) Cab.dip(() => load.then(g => { if (g) bind(g); switching = false; }));
  else load.then(g => { if (g) bind(g); switching = false; });
}
// the game at the middle of the row becomes the one played
function bind(g) {
  dirtyScr = true;
  resume(); Chip.stop(); wantOP = false; boot = null;
  // the demo on each tube carries on where it was (こあ 2026-12-11「左右スクロールでタイトル画面に戻さない」): the game left
  // keeps running its attract loop as a neighbour, the one arrived at picks its neighbour's loop up
  const was = game;
  if (ARTS[was.id]) ARTS[was.id].S = ATTRACT.includes(was.S && was.S.mode) && !was.playing() ? was.S : null;
  was.S = was.attractState();
  setGame(g); adopt(g); drawStill(was);
  low.width = g.w; low.height = g.h; lg = low.getContext('2d', SCR2D);
  Chip.useMusic(g.music);
  hookTut(g); hookRun(g); runSid = null;
  g.boot(); try { g.draw(lg); } catch (e) {}   // its tube is never shown blank for a frame
  const aS = ARTS[g.id] && ARTS[g.id].S; if (aS && ATTRACT.includes(aS.mode) && view === 'show') g.S = aS;
  gi = LIST.findIndex(e => e.id === g.id);
  if (!LIST[gi] || !LIST[gi].dev) { try { localStorage.setItem('bitbox-last', g.id); } catch (e) {} }
  try { history.replaceState(null, '', '?g=' + encodeURIComponent(g.id)); } catch (e) {}
  if (has3d) { Cab.setLive(g.id, low); layRow(); }
  markRow(); loadNear();
  applyLang(false); placeScreen(); hint(); tutCap();
  if (view === 'play') { if (has3d) Cab.view('play', layout, true); placeScreen(); if (!game.playing()) { if (bootFor(g)) boot.go(); else Chip.play('title'); } }
  else if (playAfter === g.id) setTimeout(() => { if (view === 'show' && game === g && !game.playing()) approach(true); }, has3d ? 260 : 0);   // あそぶ in the list: once it has come up
  playAfter = null;
}
// a press while walking is kept and taken as soon as the walk arrives (so quick presses walk on without a pause)
let nextStep = 0;
function step(d) { if (LIST.length < 2) return; if (has3d && (Cab.busy() || switching)) { nextStep = d; return; } goGame(at(gi + d).id, d); }
function markRow() {
  $('cabDots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === gi));
  if (window.BBLib) BBLib.mark();
}
/* the game list (js/library.js): the other view of the hall, switched by the pill at its top left (#viewSw), L or a pad's
   SELECT. Picking a game there walks to it (the next one along) or dips to it (a far one); あそぶ then steps up to its screen */
let libOn = false, playAfter = null;
function libPick(id, play) {
  BBLib.close(false);
  if (id === game.id) { if (play && view === 'show' && !(has3d && Cab.busy())) approach(true); else Chip.sfx('select'); return; }
  playAfter = play ? id : null;
  const i = LIST.findIndex(e => e.id === id), d = i - gi;
  goGame(id, Math.abs(d) === 1 ? d : Math.abs(d) === LIST.length - 1 ? -Math.sign(d) : 0);
}
function canLib() { return LIST.length > 1 && !game.playing() && !ovKind && !svc && (view === 'show' || !has3d) && !(has3d && Cab.busy()) && !switching; }
function toggleLib() { if (BBLib.on) { BBLib.close(true); return; } if (!canLib()) return; Chip.sfx('select'); BBLib.open(); }
BBLib.init({
  list: LIST, art: id => ARTS[id] || artFor(ENTRY(id)), game: gameOf, current: () => game, live: low, T: k => T(k), theme: id => Cab.theme(id),
  ready: id => { const a = ARTS[id] || artFor(ENTRY(id)); return a.ready() || broken.has(id); },
  run: (gm, n) => runStill(gm, n),
  pick: libPick,
  shown(o) {
    libOn = o; dirtyScr = true;
    if (o) for (const e of LIST) if (!wanted.has(e.id) && e.id !== game.id) { wanted.add(e.id); BB_LOAD(e.id).then(g => { if (g) adopt(g); else broken.add(e.id); }); }   // every card's art
    $('gl').style.visibility = o ? 'hidden' : '';
    if (!o && has3d) Cab.invalidate();
    hint();
  },
});
addEventListener('keydown', e => {
  if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,select,textarea')) { e.preventDefault(); toggleLib(); return; }
  if (BBLib.on && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!BBLib.esc()) BBLib.close(true); }
}, { capture: true });
function placeSw() { $('viewSw').hidden = LIST.length < 2 || !(BBLib.on || (!game.playing() && !ovKind && (view === 'show' || !has3d))); }
if (LIST.length > 1) {
  $('cabPrev').onclick = () => step(-1); $('cabNext').onclick = () => step(1);
  $('cabPrev').hidden = $('cabNext').hidden = false;
  // where along the row this cabinet stands: one dot a game, this one lit (its name is on the marquee)
  const dots = $('cabDots');
  dots.innerHTML = LIST.map(g => `<i title="${g.title}"></i>`).join(''); dots.hidden = false;
}
layRow(); markRow();
loadNear();

/* ---------------- the loop ---------------- */
// Steps are locked to the display when it runs at 60 Hz (one step every frame) or 120 Hz (every other frame). A plain
// accumulator sat right on the step boundary there (the first frame time is one whole step), so the tiny jitter of frame
// times left about one frame in eight with no step — a press made then waited a whole extra frame — and the next with
// two. Locked, frame times are rounded to whole display frames and a step runs once 3/4 of one has built up, so jitter
// can never tip it. Other refresh rates (75, 90, 144 Hz …) keep the plain accumulator.
const STEP = 1000 / 60;
let acc = 0, last = performance.now(), wasBusy = false, avgDt = STEP, seenDt = 0;
function loop(now) {
  requestAnimationFrame(loop);
  BB.pollPad(game.padR, game.padL); twinCheck();
  let dt = now - last; last = now; if (dt > 100) dt = 100;
  if (dt > 2 && dt < 40) { avgDt += (dt - avgDt) * 0.1; seenDt++; }
  const per = Math.max(1, Math.round(STEP / avgDt)), fr = STEP / per;
  let th = STEP;
  if (seenDt >= 8 && per <= 2 && Math.abs(avgDt - fr) < fr * 0.05) {
    const k = Math.round(dt / fr); if (Math.abs(dt - k * fr) < fr * 0.25) dt = k * fr;
    th = STEP * 0.75;
  }
  let n = 0;
  if (window.BBDbg && BBDbg.takeOpen()) openDbg();
  if (dbgM) {   // the DEBUG MENU: the game stands still under it
    const r = dbgM.step(); IN.endStep(); dirtyScr = true;
    if (r === 'close') closeDbg();
  }
  else if (ovKind) { stepOv(); IN.endStep(); }
  else if (libOn) { BBLib.step(IN); IN.endStep(); if (!game.playing()) { acc += dt; while (acc >= th && n < 4) { acc -= STEP; n++; game.step(); } if (n === 4) acc = 0; } }   // (the attract loop runs on: the card of the game in front shows it)
  else if (!paused) {
    // GAME SPEED (the DEBUG MENU): ×1/4 … ×4 while a run is played; STOP holds it, F4 steps one frame
    const dsp = dbgOn() && game.playing() ? BBDbg.speed : 1;
    if (dsp === 0) { acc = BBDbg.takeStep() ? th : 0; } else acc += dt * dsp;
    while (acc >= th && n < (dsp > 1 ? 8 : 4)) {
      acc -= STEP; n++;
      if (svc) {   // the TEST MODE runs in place of the game; F2 again on its menu leaves (as the switch flipped back)
        if (svc.step() === 'exit' || (IN.p('test') && svc.page === 'main')) exitTest();
        IN.endStep(); continue;
      }
      if (IN.p('test') && !boot) { IN.endStep(); enterTest(); break; }
      // the operator's keys: 5 a coin, 9 SERVICE (a credit for nothing); with coins on, a pad's SELECT is the coin too
      if (IN.p('coin')) { coinWake(() => BBSvc.coin(game.id)); hint(); }
      if (IN.p('svc')) { coinWake(() => BBSvc.service()); hint(); }
      if (IN.p('sel') && !BBSvc.free() && view === 'play' && (!game.playing() || game.S.mode === 'continue')) { IN.press.sel = false; coinWake(() => BBSvc.coin(game.id)); hint(); }
      if (boot) {   // the boot logo runs in place of the game (any button skips it); it waits while the camera moves
        if (boot.running && !boot.step(IN.p('a') || IN.p('b') || IN.p('st') || IN.p('sel'))) endBoot();
        IN.endStep(); continue;
      }
      if (!game.playing()) {
        const busy = has3d && Cab.busy();
        if ((IN.p('b') || IN.p('sel')) && view === 'play' && has3d) { if (!busy) toAttract(); }
        else if (IN.p('sel') && (view === 'show' || !has3d)) { if (!busy) toggleLib(); }
        else if (IN.p('st') || IN.p('a')) { if (!busy) (view === 'show' ? approach : startFromAttract)(); }
        else if (view === 'show' && (IN.p('l') || IN.p('r'))) step(IN.p('r') ? 1 : -1);   // ← → / A D / the pad's left and right: along the row (kept while walking: step)
      }
      else if ((IN.p('st') || IN.p('sel')) && !(game.noPause || ['entry', 'select', 'continue', 'opening', 'ending', 'eserve', 'etear']).includes(game.S.mode)) { pauseMenu(); IN.endStep(); break; }
      BBSvc.gate(game);   // (CONTINUE? with no credit: YES waits for a coin)
      if (dbgOn()) BBDbg.pre(game);
      game.step();
      if (dbgOn()) BBDbg.post(game);
      // the bookkeeping, and the credits spent on a start or a continue. With coins a tutorial is played once for its credit
      // and then the cabinet goes back to its title (こあ2 2026-12-15「コインオペでもチュートリアルは一回はみられるように（み終わったら終わり）」)
      if (BBSvc.track(game, 1) === 'tutOver') { Chip.release(); Chip.stop(); game.S = game.attractState(); Chip.play('title'); if (game.onEnd) game.onEnd(); }
      IN.endStep();
    }
    if (n >= 4) acc = 0;
    vol();
  } else IN.endStep();
  // in front of the screen: drawn when the game stepped. In the hall the game is seen only as the cabinet's tube, so it
  // is drawn only for the frames the 3D view draws (30 a second; 60 while the camera moves)
  if (dbgOn()) BBDbg.tick();
  const due = libOn ? n > 0 : has3d && view !== 'play' || (has3d && Cab.busy()) ? Cab.due(now) : n > 0 || dirtyScr;
  if (due) { if (n > 0 && aheadOn()) presentAhead(); else present(); }
  if (libOn) { if (!document.hidden) BBLib.tick(dt); }
  else if (has3d && view === 'show' && LIST.length > 1 && !document.hidden) animStills(dt);
  if (has3d && !libOn) {
    Cab.frame(now);
    const busy = Cab.busy();
    if (wasBusy && !busy && view === 'play') { placeScreen(); present(); $('scr').hidden = false; if (wantOP) { wantOP = false; if (boot) boot.go(); else if (!game.playing() && !Chip.cur) Chip.play('title'); } }
    if (!wasBusy && busy) { $('scr').hidden = true; fsMaxSync(); }
    wasBusy = busy;
  }
}
hookRun(game);
// (applyLang(false): the cabinets are painted in this language once their art is in, Cab paintQ)
game.boot(); applyLang(false); applySet(); setView('show', true); placeScreen();
if (!has3d && bootFor(game)) boot.go();   // (no 3D hall: the screen is in front from the start)
requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
window.BBX = { get game() { return game; }, get svc() { return svc; }, enterTest, exitTest, goGame, ARTS, setView, get view() { return view; }, startNew, pauseMenu, get ov() { return ovKind; }, Cab };
})();
