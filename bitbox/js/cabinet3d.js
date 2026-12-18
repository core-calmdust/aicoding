/* BITBOX cabinet in 3D (three.js r187, window.THREE). Two bodies: YOKO (4:3 screen) and TATE (3:4 screen).
   Built like a real upright, slim and tall: curved side panels with T-molding and side art set in a painted band, a lit
   marquee framed in the trim colour, the top and back as one sweep, a painted front with the game's name, a speaker grille, the monitor bezel with two instruction cards behind glass, a slanted control panel (printed overlay,
   ball-top lever, buttons, a red lit 1P START), the coin door with two lit coin entries, kick plate and levelling feet.
   Views: 'show' — a slow three-quarter look at the whole cabinet (attract mode; the game is shown on the screen as a
   texture, the scene re-rendered at 30 fps); 'play' — straight in front, so the screen is an exact rectangle that the
   page covers with the crisp game canvas (claude/bitbox-spec.md §3). In 'play' nothing moves, so the scene is drawn once
   and again only when the window changes size: the cabinet costs nothing while you play.
   Cab.init(canvas, { id, aspect, screenCanvas, marquee(g,w,h), card(g,w,h,'L'|'R'), panel(g,w,h), side(g,w,h,'L'|'R') → false: none,
     front(g,cx,cy,w,h): the game's name, theme?: { body, trim, ink, ball } (else THEMES[id]) })
   Cab.view('show'|'play', layoutFn)  Cab.frame(now)  Cab.screenRect()  Cab.resize()  Cab.redraw() (art changed: language, fonts, images) */
(function () {
'use strict';
let THREE, R, scene, cam, cv, o, cab, scrMesh, scrTex, dims, rig;
let still = null, sg = null, shrunk = false;
const arts = [];                    // { tex, draw } — redrawn by Cab.redraw()
// the BITBOX logo (logo.svg, tools/bitbox-logo.py): printed on the speaker panel and under the tube
const LOGO = new Image();
let mode = 'show', anim = null, dirty = true, lastT = 0, layoutFn = null;
// The hall is a row of cabinets (こあ 2026-12-11「横に何台か筐体を並べて」): the other games stand either side, SP apart, so
// the side art of each shows. Only the one in the middle is played; the others show their printed parts and a still of
// their title screen (Cab.row). Stepping along the row walks the camera (and the light pool over the middle cabinet) one
// place sideways (Cab.slideOut); the game there is then switched in on the same page (app.js) and the row is laid out
// again around it (Cab.row, Cab.setLive, Cab.settle) — the same picture, so nothing is seen to change.
// the floor, and the back of the body (slim: the cabinet is shallow front to back)
const FLOOR = -9, BACK = -2.6;
const SP = 9.7, SLIDE_MS = 420, ARRIVE_MS = 320;
// the walk to the next cabinet sets off at full speed the moment it is asked for and slows into place (it eased in
// before, so the first tenth of a second hardly moved: こあ 2026-12-12「ボタンを押した瞬間に動くくらいクイックに」)
const easeOut = k => 1 - Math.pow(1 - k, 3);
let slide = null, camX = 0, fadeIn = 0, liveId = null, wantLive = null;
// Heat (こあ 2026-12-11「スマホだとかなり熱くなる」): while the view moves, a phone draws the hall at 1.5 device pixels per
// CSS pixel (a little over half the pixels of 2×; the cabinet is in motion and the print stays readable); the frozen
// picture under the game is drawn once at the full 2×. The camera's moves are drawn at most 60 times a second (a 120 Hz
// phone would otherwise draw them twice as often), the slow sway in the hall 30 times.
const LITE = (() => { try { return (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) || Math.min(screen.width, screen.height) < 700; } catch (e) { return false; } })();
const PR_MOVE = LITE ? 1.5 : 2, PR_STILL = 2;
let prCap = PR_MOVE, lastA = -1e9;
// How often the hall is drawn (こあ 2026-12-11「フレームレートが低い？」): a PC draws every display frame; a phone at most
// 60 a second. Only once the hall has been left alone for a while (nothing touched, no drag, the view home) does a phone
// drop the slow sway to 30 a second — the only time the picture changes slowly enough not to show it
const MOVE_MS = LITE ? 12 : 0, IDLE_MS = 29, IDLE_AFTER = 12000;
let lastPoke = 0;
try { for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastPoke = performance.now(); }, { capture: true, passive: true }); } catch (e) {}
const seenIds = new Set();          // the games whose cabinets were in the picture last drawn (their demos are run, app.js)
const frus = new (window.THREE ? window.THREE.Frustum : Object)(), pv = window.THREE ? new window.THREE.Matrix4() : null;
const orb = { yaw: 0, pitch: 0, f: 0, on: false, t: 0 };   // the view turned by dragging (Cab.orbit)
const built = {};                   // game id → its cabinet, built once (userData: dims, scr: the tube, tex, art)
let placed = [];                    // the cabinets standing in the row now
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
// The cabinet's colours, one set a game (こあ 2026-12-11「黄色フレーム一色じゃなくて複数のカラーリング」): body — the painted
// cabinet (the band round the side art, the front below the panel, the marquee box, the top and back), trim — the T-molding,
// the marquee frame and the pinstripes, ink — the dark parts (kick plate, the coin door's surround), ball — the lever's top.
// A game not listed gets one of PRESETS, picked by its id (always the same one).
// where an alpha's sticker sits on the sides: its height, how far forward of the back and how high above the plinth (units)
const ALPHA_SIDE = { h: 0.72, z: 2.55, y: 1.3 };
const THEMES = {
  snow: { body: '#e9f1ff', trim: '#e2343f', ink: '#14214a', ball: '#ffc42e' },     // packed-snow white, scarf red
  mochi: { body: '#f3ead6', trim: '#e23a55', ink: '#2a1a3a', ball: '#e23a55' },    // rice-cake cream, crimson lacquer
  ghost: { body: '#16131d', trim: '#7cf0a8', ink: '#0b0a10', ball: '#7cf0a8' },    // midnight black, ghost-light green
  sonar: { body: '#14397c', trim: '#ffc22e', ink: '#0a1830', ball: '#ffc22e' },    // deep-sea navy, buoy yellow
  roller: { body: '#f2357f', trim: '#36e2ff', ink: '#2a0a24', ball: '#36e2ff' },   // hot pink, neon cyan
  fizz: { body: '#19a9d6', trim: '#ff4b3a', ink: '#082a3c', ball: '#ff4b3a' },     // soda blue, can red
  tatan: { body: '#1e6b45', trim: '#ffcf3a', ink: '#0b2016', ball: '#ffcf3a' },    // bamboo green, moon gold
  zeppelin: { body: '#6a1a26', trim: '#e8b448', ink: '#1a0a10', ball: '#e8b448' },  // oxblood hull, brass fittings
  rapid: { body: '#127a6a', trim: '#ff8a2a', ink: '#06241e', ball: '#ff8a2a' },     // jungle-river teal, sunset orange
  hook: { body: '#d61f1f', trim: '#f2c14e', ink: '#1a0a0a', ball: '#f4f2ea', ball2: '#f2c14e' },       // fire-engine red, gold-leaf lettering, white helmet (the left lever), a brass nozzle (the right)
  wreck: { body: '#4a4e5c', trim: '#ffc21a', ink: '#15141c', ball: '#ffc21a' },   // poured-concrete grey, hazard yellow
  flare: { body: '#2a1e48', trim: '#ff7a1a', ink: '#0b0614', ball: '#ffd23f' },    // basalt violet of the shaft, flare orange, a yellow spark
  convoy: { body: '#e0642a', trim: '#d8dce8', ink: '#2a0e0a', ball: '#ffc83a' },    // desert-sunset orange, chrome trim, gold crown
  penguin: { body: '#1e5aa8', trim: '#d4313c', ink: '#0a1838', ball: '#f2bd28' },   // glacier blue, scarf red, a golden-fish ball
  broom: { body: '#3a2478', trim: '#ffc83a', ink: '#120c2a', ball: '#ff6ac0' },    // night violet, lantern gold, a festival-pink ball
  cart: { body: '#7a3a1c', trim: '#ffb02a', ink: '#1c0c06', ball: '#38e0c8' },    // copper-rust red, lamp amber, an emerald ball
  pancake: { body: '#ff8ab8', trim: '#2fc8b0', ink: '#3a1628', ball: '#e8283a' },  // strawberry-milk pink, café mint, a cherry ball
  zenith: { body: '#1e0f44', trim: '#ff2a9e', ink: '#0a0420', ball: '#2ae6ff' },   // dusk indigo, neon magenta, a cyan boost light
};
const PRESETS = [
  { body: '#e8b21e', trim: '#d8321e', ink: '#2a1a08', ball: '#d8321e' },
  { body: '#1f7a4a', trim: '#ffd23f', ink: '#08261a', ball: '#ffd23f' },
  { body: '#5a2aa0', trim: '#ff8a2a', ink: '#1a0a30', ball: '#ff8a2a' },
  { body: '#e9e6ee', trim: '#2a6cf0', ink: '#1a1a2a', ball: '#2a6cf0' },
];
function themeOf(id) {
  if (THEMES[id]) return THEMES[id];
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PRESETS[h % PRESETS.length];
}

// Memory (こあ 2026-12-11「メモリ問題とかスマホでも大丈夫そうですか」): a printed sheet is painted into its canvas, sent to the
// GPU at once (R.initTexture), and the canvas is then shrunk to 1×1 — the picture lives on the GPU only, not twice. iOS
// Safari stops drawing canvases past a total size, and seven cabinets of sheets were ~140 MB of canvas. Redrawing a sheet
// (Cab.redraw: language, fonts, a lost GPU context) gives the canvas its size back, paints, sends and shrinks it again.
// Detail by distance (こあ 2026-12-12「GPUのテクスチャ：圧縮したりして軽減できませんか」). The sheets are painted at run time
// (the language, the fonts), so they cannot be shipped pre-compressed; instead each cabinet keeps its sheets at the size
// its place in the row needs. own.lod: 0 the cabinet in front (every sheet full size: it is zoomed into), 1 its
// neighbours (the instruction cards, bezel, panel and grille — seen small from the hall — at half size, a quarter of
// the memory), 2 the far ends of the row (only seen while walking: every sheet at half). opt.lod gives a sheet's scale
// at each level. A sheet below full size is painted at full size on a shared scratch canvas (the games' art draws in
// its own pixel units) and shrunk onto the texture's canvas. Cab.row changes the levels; the sheets are painted again a
// few at a time between frames (paintQ).
// Opening the hall (こあ 2026-12-12「BITBOXを開いた直後ゲーム機を作っているからだいぶ重くなる」): a cabinet's sheets are not
// painted while it is built. They wait in paintQ and are painted one by one between frames (pump), each once, when that
// cabinet's art is complete (art.ready(): the game's scripts, print fonts and pictures are in) — before, every sheet was
// painted three or four times in the first seconds (plain stand-ins before the game's scripts came, again for the
// language, again when the logo loaded, again when the fonts came) in a few long stalls. A cabinet stands in the row
// only once all its sheets are painted (own.ready), so nothing is seen half printed; the hall fades in once the cabinet
// in front and its neighbours are ready (gate), and is not drawn at all while it waits in the dark.
// 3: the rest of the list further along the row (app.js layRow, past ±3): printed ahead so a quick walk finds them
// standing, at a quarter of the size until they come near
const LOD_SMALL = [1, 0.5, 0.5, 0.25], LOD_BIG = [1, 1, 0.5, 0.25];
let curOwn = null;                  // the cabinet being built (its sheets take its level)
const paintQ = [];                  // sheets waiting to be painted: new ones, a new level, or new art (Cab.redraw(id))
let lodHold = 0;                    // no painting until then (a moment after arriving: a quick next step goes first)
const ART_WAIT = 2500;              // a cabinet whose art is still not complete after this long is painted as it is
let gate = null;                    // the hall in the dark until its cabinets are ready: { t0, max, at, fade }
let scratch = null;
function canvasTex(w, h, draw, opt = {}) {
  const own = opt.once ? null : curOwn;
  const c = document.createElement('canvas'); c.width = own ? 1 : w; c.height = own ? 1 : h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.aniso || 8;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat, opt.repeat); }
  // up: the size last sent to the GPU. three.js gives a texture its storage once, at the first upload, and later uploads
  // only write into it — a sheet painted at another size (its level of detail changed, or after a lost GPU context, when
  // three.js sent the shrunk 1×1 canvas again) overflowed it and the GPU kept nothing: black cabinets (こあ2 2026-12-13
  // 「こういう画面になることもある」). A sheet whose size changed lets go of the old storage first (draw below).
  t.onUpdate = () => { a.up = c.width + 'x' + c.height; if (!opt.once && c.width > 1) { c.width = 1; c.height = 1; } };
  const a = { tex: t, own, done: false, up: null, scale: () => (opt.lod && own ? opt.lod[own.lod] : 1), at: 1, draw: () => {
    const sc = a.scale(); a.at = sc;
    let dg = g;
    if (sc < 1) { if (!scratch) scratch = document.createElement('canvas'); scratch.width = w; scratch.height = h; dg = scratch.getContext('2d'); }
    else if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    dg.setTransform(1, 0, 0, 1, 0, 0); dg.clearRect(0, 0, w, h); dg.imageSmoothingEnabled = true; dg.imageSmoothingQuality = 'high'; draw(dg, w, h);
    if (sc < 1) {
      const pw = Math.max(1, Math.round(w * sc)), ph = Math.max(1, Math.round(h * sc));
      c.width = pw; c.height = ph; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(scratch, 0, 0, pw, ph); scratch.width = scratch.height = 1;
    }
    if (a.up && a.up !== c.width + 'x' + c.height) t.dispose();
    t.needsUpdate = true;
    if (!opt.once && R) R.initTexture(t);
    if (!a.done) { a.done = true; if (own && --own.left === 0) cabReady(own); }
  } };
  if (own) { arts.push(a); own.left++; paintQ.push(a); } else a.draw();
  return t;
}
// may this sheet be painted now? (its cabinet's art is complete, or has been waited for long enough)
function canPaint(a, now) { const ow = a.own, ar = ow && ow.art; return !ar || !ar.ready || now > ow.deadline || ar.ready(); }
// paint waiting sheets, the cabinet in front first, until the time budget (ms) is spent (always at least one)
function pump(now, budget) {
  const t0 = performance.now(); let did = false;
  for (let i = 0; i < paintQ.length;) {
    const a = paintQ[i]; if (!canPaint(a, now)) { i++; continue; }
    paintQ.splice(i, 1); a.draw(); did = true;
    if (performance.now() - t0 > budget) break;
  }
  if (did) dirty = true;
}
function sortQ() { paintQ.sort((p, q) => p.own.pri - q.own.pri); }   // stable: a cabinet's sheets stay in their order
// a cabinet is standing (and seen) only once all its sheets are painted
const up = c => { const b = built[c.userData.id], ow = b && b.userData.own; return !ow || ow.ready; };
function cabReady(own) {
  own.ready = true; dirty = true;
  for (const c of placed) if (c.userData.id === own.id) c.visible = Math.abs(c.userData.k) <= 2 || !!slide || orb.f > 0.02;
}
// the hall comes up once the cabinet in front is ready and the two beside it (the slow sway brings their edges into view)
// and any further one the camera sees (a wide window) — or a little after the one in front, if a neighbour's scripts are
// slow to come — and in any case after gate.max
function gateOpen(now) {
  const m = built[liveId], mo = m && m.userData.own;
  if (mo && mo.ready) {
    if (!gate.at) { gate.at = now; pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv); }
    if (now > gate.at + 1200 || placed.every(c => Math.abs(c.userData.k) > 2 || up(c) || Math.abs(c.userData.k) === 2 && !frus.intersectsSphere(new THREE.Sphere(new THREE.Vector3(c.position.x, -2.6, -0.2), 7.8)))) return true;
  }
  return now > gate.t0 + gate.max;
}
// The BITBOX logo (logo.svg) on every cabinet: one sharp texture drawn large once, shared by small planes laid on the
// bezel and the speaker panel (こあ 2026-12-12「BITBOXのロゴが他と比べてボケて見える」: painted into those sheets it was
// only 18–62 px tall)
let logoMat = null;
function logoDecal(on, h, y, a) {
  if (!logoMat) logoMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.62, visible: false, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), logoMat);
  m.userData.logoH = h; m.position.set(0, y, 0.004); m.scale.set(h * 407 / 118, h, 1); on.add(m);
  if (a < 1) { m.material = logoMat.clone(); m.material.opacity = a; m.userData.ownMat = true; }
  (logoDecal.all || (logoDecal.all = [])).push(m);
}
function logoReady() {
  if (!LOGO.naturalWidth) return;
  const ar = LOGO.naturalWidth / LOGO.naturalHeight, H = 256, W = Math.round(H * ar);
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(LOGO, 0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  for (const m of logoDecal.all || []) { m.material.map = t; m.material.visible = true; m.material.needsUpdate = true; m.scale.x = m.userData.logoH * ar; }
  logoMat.map = t; logoMat.visible = true; logoMat.needsUpdate = true; logoTexReady = t;
}
let logoTexReady = null, carpetTex = null;
// one tile of the carpet along the row, in world units (the floor is 130 wide, the pattern repeats 7 × 130 / 44 times)
const CARPET_TILE = 44 / 7;
// a tube's picture (a game's still, or the live screen). Its GPU storage is made the size of the first upload; the live
// canvas changes size between a yoko and a tate game, and an upload of another size then overflows and leaves the old
// picture (こあ 2026-12-13「別のゲームが表示されるバグ」: DEMOLITION DROP's tube kept PETTANTAN!'s title, squashed). up
// records the size uploaded, and fresh() lets the storage go before an upload of another size
function stillTex(c) {
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false;
  t.onUpdate = () => { t.up = t.image.width + 'x' + t.image.height; };
  return t;
}
function fresh(t) { if (!t) return; if (t.up && t.up !== t.image.width + 'x' + t.image.height) { t.dispose(); t.up = null; } t.needsUpdate = true; }
// the slim build has no Lambert: standard materials, rough unless said otherwise
const mat = (p) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.72, metalness: 0 }, p));
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// a fine speckle (n specks over w×h, each up to alpha a): one 256 px tile of the same density, made once and laid as a
// pattern (painting thousands of specks one by one, on every sheet, every time, was a good part of a cabinet's cost)
const noiseTiles = {};
function noise(g, w, h, n, a) {
  const d = n / (w * h), key = d.toFixed(6) + '/' + a;
  let t = noiseTiles[key];
  if (!t) {
    t = noiseTiles[key] = document.createElement('canvas'); t.width = t.height = 256; const tg = t.getContext('2d');
    for (let i = 0, m = Math.round(d * 65536); i < m; i++) { tg.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; tg.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1); }
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
// brushed metal
function brushed(g, w, h, base) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(0, y, w, 1); g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, y, Math.random() * w, 1); }
}
// a soft studio around the cabinet, so chrome and glossy plastic have something to reflect
function envMap() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a2140'); gr.addColorStop(0.5, '#120d22'); gr.addColorStop(1, '#05040a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const soft = (x, y, w, h, col) => { g.save(); g.filter = 'blur(6px)'; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); };
  soft(200, 18, 110, 22, '#fff8ee'); soft(40, 40, 70, 16, '#ff6aa8'); soft(400, 44, 80, 14, '#5fd6ff'); soft(150, 90, 40, 50, '#ffd9a0'); soft(330, 96, 34, 44, '#9a8cff');
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R); const env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return env;
}

// Draw calls (claude/bitbox-spec.md §3): a cabinet was ~65 draws — a box with a printed face drew each of its 6 sides apart,
// and small parts of one material (the two coin-slot lights, a button's flange and plunger…) one draw each. Once built:
// a mesh's faces are regrouped so each material draws once, and opaque, untextured, plain meshes sharing a material are
// baked into one mesh in the cabinet's space. Left alone: anything textured, transparent, ordered or kept by reference.
function mergeParts(cab) {
  cab.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(cab.matrixWorld).invert();
  const keep = new Set([cab.userData.scr, Cab._glass].filter(Boolean));
  const multi = [], byMat = new Map();
  cab.traverse(m => {
    if (!m.isMesh || keep.has(m) || m.renderOrder) return;
    if (Array.isArray(m.material)) { multi.push(m); return; }
    const mt = m.material; if (mt.transparent || mt.map || m.userData.logoH != null || m.userData.ownMat) return;
    if (!byMat.has(mt)) byMat.set(mt, []); byMat.get(mt).push(m);
  });
  // faces of one material together: 6 draws of a textured box become 2
  for (const m of multi) {
    const g = m.geometry; if (!g.index || !g.groups.length) continue;
    const mats = [...new Set(g.groups.map(q => m.material[q.materialIndex]))]; if (mats.length === g.groups.length) continue;
    const src = g.index.array, out = []; const groups = [];
    for (let k = 0; k < mats.length; k++) { const start = out.length; for (const q of g.groups) if (m.material[q.materialIndex] === mats[k]) for (let i = q.start; i < q.start + q.count; i++) out.push(src[i]); groups.push({ start, count: out.length - start, materialIndex: k }); }
    const ng = g.clone(); ng.setIndex(out); ng.clearGroups(); for (const q of groups) ng.addGroup(q.start, q.count, q.materialIndex);
    m.geometry = ng; m.material = mats; g.dispose();
  }
  // same material, one mesh
  for (const [mt, list] of byMat) {
    if (list.length < 2) continue;
    const parts = list.map(m => { const g = (m.geometry.index ? m.geometry : m.geometry.clone()).clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!g.index) { const a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(i); g.setIndex(a); } return g; });
    const names = ['position', 'normal', 'uv'].filter(n => parts.every(g => g.attributes[n]));
    const geo = new THREE.BufferGeometry(); let base = 0; const idx = [];
    for (const n of names) { const sz = parts[0].attributes[n].itemSize, tot = parts.reduce((a, g) => a + g.attributes[n].count, 0), arr = new Float32Array(tot * sz); let o = 0; for (const g of parts) { const at = g.attributes[n]; for (let i = 0; i < at.count; i++) for (let c = 0; c < sz; c++) arr[o++] = at.getComponent(i, c); } geo.setAttribute(n, new THREE.BufferAttribute(arr, sz)); }
    for (const g of parts) { for (const v of g.index.array) idx.push(v + base); base += g.attributes.position.count; g.dispose(); }
    geo.setIndex(idx); geo.computeBoundingSphere();
    for (const m of list) { m.parent.remove(m); m.geometry.dispose(); }
    cab.add(new THREE.Mesh(geo, mt));
  }
}

function build(main, lod = 0) {
  const art0 = arts.length;
  // deadline: the cabinet in front waits for its art at most ART_WAIT; the others wait for their game's scripts as long as
  // they take, then ART_WAIT for its fonts and pictures (Cab.redraw(id), when the scripts are in)
  curOwn = { lod, id: o.id, art: o, left: 0, ready: false, pri: main ? 0 : 9, deadline: main ? performance.now() + ART_WAIT : Infinity };
  const art = o;   // this cabinet's printed parts (the draw functions below are kept and called again by Cab.redraw)
  const small = Math.min(screen.width, screen.height) < 700, Q = small ? 0.62 : 1;   // phones: lighter sheets for what is seen small
  const yoko = art.aspect !== 'tate';
  const sw = yoko ? 4 : 3, sh = yoko ? 3 : 4;                       // screen
  // bezel: an instruction card each side of the screen. An upright (tate) game's cards stand the whole height of the
  // window in front of the screen (こあ2 2026-12-13「縦：画面の高さいっぱいにインストを貼ってちょうど収まるように」):
  // 1:4 cards CH_TATE tall, a little taller than the tube (their foot level with the BITBOX logo under it), and the bezel
  // (so the cabinet) as wide as they need
  const GAPC = 0.24, CH_TATE = 4.3, CY_TATE = -0.035;                               // a little air between the tube and the cards (こあ 2026-12-11)
  const bw = yoko ? sw + 2.3 : sw + 2 * (GAPC + CH_TATE / 4 + 0.08), bh = sh + 1.1;
  const hw = bw / 2, top = bh / 2, bot = -bh / 2, FL = FLOOR;     // FL: the floor
  dims = { sw, sh, bw, bh };
  cab = new THREE.Group(); if (main) scene.add(cab);
  const TM = Object.assign({}, themeOf(art.id), art.theme || {});
  const lam = mat({ color: 0x17141f, roughness: 0.5, envMapIntensity: 0.5 });             // black laminate (inside parts)
  const lamIn = mat({ color: 0x0b0a10, roughness: 0.8 });
  const body = mat({ color: TM.body, roughness: 0.34, envMapIntensity: 0.75 });           // the painted cabinet
  const bodyIn = mat({ color: new THREE.Color(TM.body).multiplyScalar(0.55), roughness: 0.6, envMapIntensity: 0.4 });
  const ink = mat({ color: TM.ink, roughness: 0.4, envMapIntensity: 0.6 });
  const tmold = mat({ color: TM.trim, roughness: 0.28, envMapIntensity: 0.9 });          // T-molding
  const chrome = mat({ color: 0xe6e8f0, metalness: 1, roughness: 0.18 });
  const alu = mat({ color: 0xb8bcc8, metalness: 1, roughness: 0.34 });
  const blackPl = mat({ color: 0x0d0c12, roughness: 0.35, envMapIntensity: 0.8 });
  const glowM = {}, glow = (c) => glowM[c] || (glowM[c] = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));   // one per colour (merged below)

  /* ---- side panels: one curved profile (z forward, y up) ----
     Slim and tall (こあ 2026-12-11「これくらいスマートに」): a shallow body, the top running back from the marquee into one
     long sweep down the back, the marquee box standing out over a recessed screen, the panel jutting out over the front. */
  // y0: the sides stand on a dark plinth set back from them, so the cabinet seems to float over its own glow
  const PH = 0.34, y0 = FL + PH;
  const C = { cpz: 2.25, cpTop: bot - 0.5, cpBot: bot - 0.98, cpBack: 0.5, bz: 0.36, mqz: 0.98, roof: top + 1.82, bk: BACK, foot: 1.62 };
  // the front below the panel: one sweep, tucked in under the panel and swinging out again to the foot
  const FR = [[C.cpz - 0.3, C.cpBot], [0.98, C.cpBot - 0.05], [0.9, y0 + 2.3], [C.foot, y0]];
  const bz3 = (P, t, i) => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; };
  const prof = new THREE.Shape();
  prof.moveTo(C.bk + 0.34, y0); prof.lineTo(C.foot, y0);
  prof.bezierCurveTo(FR[2][0], FR[2][1], FR[1][0], FR[1][1], FR[0][0], FR[0][1]);
  prof.quadraticCurveTo(C.cpz, C.cpBot, C.cpz, C.cpBot + 0.22);
  prof.lineTo(C.cpz, C.cpTop - 0.06); prof.quadraticCurveTo(C.cpz, C.cpTop, C.cpz - 0.18, C.cpTop + 0.05);
  prof.lineTo(C.cpBack + 0.2, bot - 0.02); prof.quadraticCurveTo(C.bz, bot + 0.02, C.bz, bot + 0.3);
  prof.lineTo(C.bz, top - 0.2); prof.quadraticCurveTo(C.bz, top + 0.34, C.mqz, top + 0.5);
  prof.lineTo(C.mqz, C.roof - 0.4); prof.quadraticCurveTo(C.mqz, C.roof, C.mqz - 0.42, C.roof);
  // the top and back, one curve, the back leaning in a little toward the floor: the path the top-and-back sheet follows too
  const SH = [[C.bk + 1.7, C.roof], [C.bk + 0.35, C.roof - 0.1], [C.bk, C.roof - 1.5], [C.bk, C.roof - 3.4]];
  prof.lineTo(SH[0][0], SH[0][1]); prof.bezierCurveTo(SH[1][0], SH[1][1], SH[2][0], SH[2][1], SH[3][0], SH[3][1]);
  prof.closePath();
  const TH = 0.14, BV = 0.035;
  // the solid side: the long sweeps (cubic) in 24 steps as before, the small rounded corners (quadratic) in 10, straight runs
  // in one — the same outline with ~40% fewer triangles (the side art keeps prof.getPoints(24))
  const sidePts = [];
  for (const cv of prof.curves) { const n = cv.isLineCurve ? 1 : cv.isCubicBezierCurve ? 24 : 10; const pts = cv.getPoints(n); for (let i = sidePts.length ? 1 : 0; i < pts.length; i++) sidePts.push(pts[i]); }
  if (sidePts.length > 1 && sidePts[0].distanceTo(sidePts[sidePts.length - 1]) < 1e-6) sidePts.pop();
  const sideGeo = new THREE.ExtrudeGeometry(new THREE.Shape(sidePts), { depth: TH, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 3, curveSegments: 1 });
  const zN = z => (z - C.bk) / (C.cpz - C.bk), yN = y => (y - y0) / (C.roof - y0);
  const sideH = 1600, sideW = Math.round(sideH * (C.cpz - C.bk) / (C.roof - y0));
  const ppx = sideH / (C.roof - y0);   // sheet px per unit
  // the side: the game's side art in a panel inset from the edge, a band of the body colour round it and a pinstripe of
  // the trim between (the way a printed side sits on a painted cabinet). The right side has its own sheet with the art
  // turned over, so its text still reads the right way (the band follows the outline on both).
  const outline = prof.getPoints(24);
  const sideArt = document.createElement('canvas');
  // what of the side art shows (こあ 2026-12-12「ロゴが中途半端に切れてる」): the art is painted as a box from the back to the
  // marquee's front, but the sheet is cut to the side's outline and then loses a band of body colour round it, so the back
  // (leaning in toward the floor), the top corner and the screen's notch eat into the box. Worked out once per size by
  // filling the outline on a small canvas and rubbing out the band: span(y) is the art's visible [x0, x1] on row y (px of
  // the art), box(y0, y1) the span showing on every row between (where a title can go). The game's side() gets it as its
  // 5th argument and puts its title (and anything else that must read whole) inside it (BBArt.fit).
  const safeMemo = {};
  const sideSafe = (aw, sw, h, path, inset, side = 'L') => {
    const key = aw + 'x' + h + side; if (safeMemo[key]) return safeMemo[key];
    if (side === 'R') {
      const l = sideSafe(aw, sw, h, path, inset, 'L');
      return (safeMemo[key] = { w: aw, h, span: y => { const [a, b] = l.span(y); return [aw - b, aw - a]; },
        box(y0, y1) { const b = l.box(y0, y1); return { x0: aw - b.x1, x1: aw - b.x0, cx: aw - b.cx, w: b.w }; } });
    }
    const s = 0.25, cw = Math.ceil(sw * s), ch = Math.ceil(h * s), c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d'); x.scale(s, s); path(x); x.fillStyle = '#fff'; x.fill();
    x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = 2 * inset; x.stroke();
    const d = x.getImageData(0, 0, cw, ch).data, L = new Float32Array(ch), R = new Float32Array(ch);
    for (let y = 0; y < ch; y++) {
      let best = -1, bl = 0, run = -1;   // the longest run of the row inside
      for (let i = 0; i <= cw; i++) {
        const on = i < cw && d[(y * cw + i) * 4 + 3] > 200;
        if (on && run < 0) run = i; else if (!on && run >= 0) { if (i - run > bl) { bl = i - run; best = run; } run = -1; }
      }
      // past aw the art goes on turned over (below the panel's front edge): a title running up to aw would show again
      // there, mirrored, so on those rows it keeps a margin clear of the fold
      const r = (best + bl - 1) / s;
      if (best < 0) { L[y] = aw / 2; R[y] = aw / 2; } else { L[y] = (best + 1) / s; R[y] = r > aw ? aw * 0.9 : r; }
    }
    c.width = c.height = 1;
    const row = y => Math.max(0, Math.min(ch - 1, Math.round(y * s)));
    return (safeMemo[key] = {
      w: aw, h,
      span: y => [L[row(y)], R[row(y)]],
      box(y0, y1) { let a = 0, b = aw; for (let i = row(Math.min(y0, y1)); i <= row(Math.max(y0, y1)); i++) { a = Math.max(a, L[i]); b = Math.min(b, R[i]); } return { x0: a, x1: b, cx: (a + b) / 2, w: Math.max(0, b - a) }; },
    });
  };
  // a game without printed side art: the body colour deepening to the floor, three stripes sweeping up to the front
  // (the trim, white, and the body's own light) and the game's name across them
  const plainSide = (g, w, h, safe) => {
    const dk = new THREE.Color(TM.body).multiplyScalar(0.45).getStyle(), gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, dk); gr.addColorStop(1, TM.ink); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const lt = new THREE.Color(TM.body).lerp(new THREE.Color(0xffffff), 0.35).getStyle();
    [TM.trim, '#f4f0ff', lt].forEach((c, i) => { const y0 = h * 0.66 + i * w * 0.075, y1 = h * 0.4 + i * w * 0.075, t = w * 0.05;
      g.fillStyle = c; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(w * 0.4, y0 - h * 0.02, w * 0.6, y1 + h * 0.06, w, y1); g.lineTo(w, y1 + t); g.bezierCurveTo(w * 0.6, y1 + h * 0.06 + t, w * 0.4, y0 - h * 0.02 + t, 0, y0 + t); g.fill(); });
    if (art.front) { const b = safe ? safe.box(h * 0.3 - w * 0.3, h * 0.3 + w * 0.3) : { x0: 0, x1: w }, fw = Math.min(w * 0.82, (b.x1 - b.x0) * 0.9);
      g.save(); g.translate((b.x0 + b.x1) / 2, h * 0.3); g.rotate(-0.12); art.front(g, 0, 0, fw, fw * 0.61); g.restore(); }
  };
  const sideSheet = s => canvasTex(Math.round(sideW * Q), Math.round(sideH * Q), (g, w, h) => {
    const k = w / sideW * ppx, X = z => (z - C.bk) * k, Y = y => (C.roof - y) * k;
    g.fillStyle = TM.body; g.fillRect(0, 0, w, h);
    // the game paints its side from the back to the front of the marquee (as its sheet has always been laid out); below
    // the control panel the body reaches further forward, and there the art carries on mirrored, so nothing is smeared
    const aw = Math.round(X(C.mqz));
    if (sideArt.width !== aw || sideArt.height !== h) { sideArt.width = aw; sideArt.height = h; }
    const ag = sideArt.getContext('2d'); ag.setTransform(1, 0, 0, 1, 0, 0); ag.clearRect(0, 0, aw, h);
    ag.imageSmoothingEnabled = true; ag.imageSmoothingQuality = 'high';
    ag.fillStyle = '#121019'; ag.fillRect(0, 0, aw, h);
    const path = (c = g) => { c.beginPath(); outline.forEach((p, i) => i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))); c.closePath(); };
    const band = (TM.band != null ? TM.band : 0.2) * k, pin = 0.045 * k;
    // the right sheet turns the art over (its back is the art's right edge), so its visible part is the left's turned
    // over too, and the side is painted again for it with that: each side's title sits whole in what that side shows
    const safe = sideSafe(aw, w, h, path, band + pin + 0.08 * k, s);
    Cab.sideSafe = safe;   // the last one worked out, for the printed parts' previews (games/<id>/cab/_cab.html)
    if (!art.side || art.side(ag, aw, h, s, safe) === false) plainSide(ag, aw, h, safe);
    g.save(); path(); g.clip();
    if (s === 'L') { g.drawImage(sideArt, 0, 0); g.save(); g.translate(2 * aw, 0); g.scale(-1, 1); g.drawImage(sideArt, 0, 0); g.restore(); }
    else { g.save(); g.translate(aw, 0); g.scale(-1, 1); g.drawImage(sideArt, 0, 0); g.restore(); g.drawImage(sideArt, aw, 0); }
    sideArt.width = sideArt.height = 1;   // only needed while the side is painted (memory, see canvasTex)
    g.lineJoin = 'round';
    path(); g.strokeStyle = TM.trim; g.lineWidth = 2 * (band + pin); g.stroke();
    path(); g.strokeStyle = TM.body; g.lineWidth = 2 * band; g.stroke();
    g.restore();
    // the collector's plate: this cabinet's number in the series, low on the side toward the back (on the right sheet
    // it is drawn turned over, as that sheet is seen from the other face, so it reads the right way there too)
    if (art.no && window.BBArt) {
      const ps = 0.34 * k, px = X(C.bk + 0.54) + ps * 1.6 + band, py = Y(y0 + 0.2) - band - ps * 0.5;
      g.save(); if (s === 'R') { g.translate(px * 2, 0); g.scale(-1, 1); }
      window.BBArt.plate(g, px, py, ps, art.no, art.title || '', TM.trim, TM.ink); g.restore();
    }
    // an alpha's sticker (js/alpha.js), low on the side toward the front, over the art and inside the band (turned over
    // on the right sheet like the plate, so it reads the right way)
    if (art.alpha && window.BBAlpha) {
      const ah = ALPHA_SIDE.h * k, ax = X(C.bk + ALPHA_SIDE.z), ay = Y(y0 + ALPHA_SIDE.y);
      g.save(); path(); g.clip(); if (s === 'R') { g.translate(ax * 2, 0); g.scale(-1, 1); }
      window.BBAlpha.badge(g, ax, ay, ah, -0.1, art.alpha); g.restore();
    }
    noise(g, w, h, 2600, 0.04);
  }, { lod: LOD_BIG });
  for (const s of ['L', 'R']) {
    const m = new THREE.Mesh(sideGeo, [bodyIn, tmold]); m.rotation.y = -Math.PI / 2;
    m.position.x = s === 'L' ? -hw - BV : hw + TH + BV; cab.add(m);
    const pts = prof.getPoints(24), shp = new THREE.Shape(s === 'L' ? pts : pts.map(p => new THREE.Vector2(-p.x, p.y)));
    const ag = new THREE.ShapeGeometry(shp, 24), uv = ag.attributes.uv, pos = ag.attributes.position;
    for (let i = 0; i < uv.count; i++) { const z = s === 'L' ? pos.getX(i) : -pos.getX(i); uv.setXY(i, zN(z), yN(pos.getY(i))); }
    const sa = new THREE.Mesh(ag, mat({ map: sideSheet(s), roughness: 0.4, envMapIntensity: 0.65 }));
    sa.rotation.y = s === 'L' ? -Math.PI / 2 : Math.PI / 2;
    sa.position.x = (s === 'L' ? -1 : 1) * (hw + TH + 2 * BV + 0.003); cab.add(sa);
  }
  // a sheet bent along a path of (z, y) points, spanning the body between the side panels; v runs along the path
  const sheet = (pts, m) => {
    const pos = [], nor = [], uv = [], idx = []; let len = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tz = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tz, ty) || 1;
      if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      for (const x of [-hw, hw]) { pos.push(x, p[1], p[0]); nor.push(0, -tz / l, ty / l); uv.push(x < 0 ? 0 : 1, len); }
      if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); }
    });
    for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i] / len;   // v: 1 at the start of the path, 0 at its end
    const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gq.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gq.setIndex(idx);
    const mm = m.clone(); mm.side = THREE.DoubleSide; const me = new THREE.Mesh(gq, mm); cab.add(me); return { mesh: me, len };
  };
  // the top and back: one painted sheet
  {
    const pts = [[C.mqz - 0.42, C.roof]];
    for (let i = 0; i <= 20; i++) pts.push([bz3(SH, i / 20, 0), bz3(SH, i / 20, 1)]);
    pts.push([C.bk + 0.34, y0]);
    sheet(pts, body);
  }

  /* ---- bezel, screen, instruction cards, glass ---- */
  const bezelTex = canvasTex(1024, Math.round(1024 * bh / bw), (g, w, h) => {
    const k = w / bw, sx = (bw - sw) / 2 * k, sy = (bh - sh) / 2 * k;
    g.fillStyle = '#08070c'; g.fillRect(0, 0, w, h);
    // a printed frame round the tube: two thin lines, rounded corners
    g.strokeStyle = '#2e2a44'; g.lineWidth = 3; rr(g, sx - 16, sy - 16, sw * k + 32, sh * k + 32, 14); g.stroke();
    g.strokeStyle = TM.trim; g.globalAlpha = 0.6; g.lineWidth = 2; rr(g, sx - 22, sy - 22, sw * k + 44, sh * k + 44, 18); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#000'; rr(g, sx - 12, sy - 12, sw * k + 24, sh * k + 24, 12); g.fill();
  }, { lod: LOD_SMALL });
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat({ map: bezelTex, roughness: 0.4 }));
  // the BITBOX logo under the tube: its own sharp decal, not painted into the bezel sheet (it came out soft there)
  logoDecal(bezel, 0.15, -(sh / 2 + 0.05 + 0.075), 0.92);
  cab.add(bezel);
  // the frame the bezel sits in (inside of the cabinet between the side panels)
  const sill = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.06, C.cpBack + 0.1), lam); sill.position.set(0, bot - 0.03, (C.cpBack + 0.1) / 2 - 0.05); cab.add(sill);
  // the live screen only on the first cabinet (Cab.init): one built again later (Cab.row) for the game first played shows
  // its still until Cab.setLive, never the live canvas, which by then holds another game's screen
  const live = main && art.live;
  scrTex = stillTex(live || art.screenCanvas);
  scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
  scrMesh.position.z = 0.01; cab.add(scrMesh);
  cab.userData = { dims, scr: scrMesh, art, live: live ? scrTex : null, still: live ? null : scrTex };
  // instruction cards (portrait, 1:4) left and right of the tube
  const chh = yoko ? Math.min(bh - 0.6, ((bw - sw) / 2 - GAPC - 0.07) * 4) : CH_TATE, cw = chh / 4;   // yoko: fits a laptop window under the header
  const cy = yoko ? 0 : CY_TATE;
  // what app.js layout keeps in the window in front of the screen: the cards' outer edges (span) and, a tate game's, the
  // top of the frame round the tube to the foot of the logo under it (above and below the screen's centre)
  dims.span = sw + 2 * (GAPC + cw); dims.top = Math.max(sh / 2 + 0.13, cy + chh / 2); dims.bot = Math.min(-(sh / 2 + 0.21), cy - chh / 2);
  for (const s of ['L', 'R']) {
    // the cards are drawn on a 512-wide sheet; a tate game's, seen almost the window's height in front of the screen, at
    // 1.5× that (the same drawing, scaled) so they stay sharp on a big monitor
    const CK = yoko || small ? 1 : 1.5, cpw = 512, cph = Math.round(512 * chh / cw);
    const tex = canvasTex(cpw * CK, cph * CK, (g, w, h) => { g.scale(w / cpw, h / cph); g.fillStyle = '#f4efe2'; g.fillRect(0, 0, cpw, cph); if (art.card) art.card(g, cpw, cph, s); }, { lod: LOD_SMALL });
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(cw, chh), mat({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
    card.position.set((s === 'L' ? -1 : 1) * (sw / 2 + GAPC + cw / 2), cy, 0.006); cab.add(card);
  }
  // glass over the whole bezel: a faint diagonal sheen
  const glassTex = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const band = (x, wd, a) => { const gr = g.createLinearGradient(x, 0, x + wd, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.transform(1, 0, -0.55, 1, 0, 0); g.fillStyle = gr; g.fillRect(x, 0, wd, h); g.restore(); };
    band(120, 120, 0.09); band(270, 40, 0.07); band(420, 90, 0.05);
  }, { once: true });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, toneMapped: false }));
  glass.position.z = 0.05; glass.renderOrder = 2; cab.add(glass); Cab._glass = glass;
  // retainers top and bottom of the glass
  for (const y of [top + 0.02, bot - 0.02]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.07, 0.08), alu); b.position.set(0, y, 0.06); cab.add(b); }

  /* ---- speaker panel and marquee ---- */
  const spLen = Math.hypot(C.mqz - 0.08, 0.5), spAng = Math.atan2(C.mqz - 0.08, 0.5);
  const grille = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#121018'; g.fillRect(0, 0, w, h);
    for (const cx of [w * 0.2, w * 0.8]) {
      g.fillStyle = '#07060b'; rr(g, cx - 150, 18, 300, h - 36, 40); g.fill();
      g.fillStyle = '#2a2738'; for (let y = 28; y < h - 26; y += 9) for (let x = cx - 138 + ((y / 9) % 2) * 4.5; x < cx + 138; x += 9) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#8a84a8'; g.font = '600 15px system-ui,sans-serif'; g.fillText('A R C A D E   S Y S T E M', w / 2, h / 2 + 34);
  }, { lod: LOD_SMALL });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(bw, spLen), mat({ map: grille, roughness: 0.6 }));
  sp.rotation.x = -(Math.PI / 2 - spAng); sp.position.set(0, top + 0.27, (C.mqz + 0.08) / 2 - 0.04); cab.add(sp);
  logoDecal(sp, 74 / 128 * spLen, (14 / 128) * spLen, 1);   // the logo between the speakers (the sheet keeps the words under it)
  const mqH = C.roof - 0.26 - (top + 0.56), mqY = top + 0.56 + mqH / 2;
  const mqTex = canvasTex(Math.round(1536 * Q), Math.round(1536 * Q * mqH / bw), (g, w, h) => { if (art.marquee) art.marquee(g, w, h); if (art.alpha && window.BBAlpha) window.BBAlpha.sash(g, w, h, h * 0.34, art.alpha); }, { lod: LOD_BIG });
  const lit = new THREE.MeshBasicMaterial({ map: mqTex, toneMapped: false });
  const mq = new THREE.Mesh(new THREE.BoxGeometry(bw, mqH, 0.5), [lamIn, lamIn, lamIn, lamIn, lit, lamIn]);
  mq.position.set(0, mqY, C.mqz - 0.3); cab.add(mq);
  // the marquee's frame: thin strips of the trim colour top and bottom
  for (const y of [mqY + mqH / 2, mqY - mqH / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.06, 0.08), tmold); b.position.set(0, y, C.mqz - 0.02); cab.add(b); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.2, 0.5), body); cap.position.set(0, C.roof - 0.1 - 0.02, C.mqz - 0.3); cab.add(cap);

  /* ---- control panel ---- */
  const cpLen = Math.hypot(C.cpz - C.cpBack, bot - C.cpTop), cpAng = Math.atan2(bot - C.cpTop, C.cpz - C.cpBack);
  // a gun cabinet (games.js gun: SNOWBALL FRONT): the toy blaster lies in its holster where the lever would stand, its
  // trigger is A; the one big button on the right is B, START between them
  const GUN = !!art.gun;
  // a twin-stick cabinet (games.js twin: HOOK & LADDER, こあ2 2026-12-18「ツインスティック向けに統一」): two levers, the left
  // moves and the right aims (stick2, its ball the colour TM.ball2), one button (B) just inside the right lever, START
  const TWIN = !!art.twin;
  const L = art.layoutPanel || (TWIN ? { stick: [-1.95, 0.05], stick2: [1.75, 0.05], a: null, b: [0.72, 0.22], start: [-0.3, -0.42] } : GUN ? { stick: [-1.3, -0.12], a: null, b: [1.45, 0.04], start: [0.05, -0.42] } : { stick: [-2.05, 0.05], a: [1.2, 0.14], b: [1.85, -0.1], start: [-0.1, -0.42] });
  const cpTex = canvasTex(Math.round(2048 * Q), Math.round(2048 * Q * cpLen / bw), (g, w, h) => { if (art.panel) art.panel(g, w, h, Object.assign({ bw, len: cpLen }, L)); }, { lod: LOD_SMALL });
  const cp = new THREE.Group(); cp.rotation.x = cpAng; cp.position.set(0, (bot + C.cpTop) / 2, (C.cpz + C.cpBack) / 2); cab.add(cp);
  const cpSlab = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.1, cpLen), [ink, ink, mat({ map: cpTex, roughness: 0.38, envMapIntensity: 0.7 }), ink, ink, ink]);
  cpSlab.position.y = -0.05; cp.add(cpSlab);
  // the front edge: rolled, with T-molding
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, bw, 16), tmold); lip.rotation.z = Math.PI / 2; lip.position.set(0, -0.06, cpLen / 2 + 0.01); cp.add(lip);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(bw, C.cpTop - C.cpBot, 0.1), body); apron.position.set(0, (C.cpTop + C.cpBot) / 2 - 0.08, C.cpz - 0.06); cab.add(apron);
  const onPanel = (x, along, obj) => { obj.position.set(x, 0, along); cp.add(obj); return obj; };
  // the parts as they are made (こあ 2026-12-12「レバーが高い・ボタンが大きい・形がリアルと違う」): drawn in millimetres from the
  // makers' sizes and set at the cabinet's scale (MM: the 4:3 tube ≈ a 25" monitor, 508 mm across = 4 units)
  const MM = 1 / 127;
  const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * MM, y * MM)), seg);
  // lever: a Japanese ball-top stick (Sanwa JLF + LB-35) — a thin black dust washer, an 8 mm chrome shaft, the φ35 ball
  // about 64 mm above the deck
  const stick = new THREE.Group();
  const washer = new THREE.Mesh(lathe([[23.6, 0], [24, 0.3], [23.6, 1.1], [21.5, 1.6], [0, 1.6]], 40), blackPl);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4 * MM, 4 * MM, 36 * MM, 14), chrome); shaft.position.y = 19 * MM;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(17.5 * MM, 28, 16), mat({ color: TM.ball || 0xe8203f, roughness: 0.16, envMapIntensity: 1.2 })); ball.position.y = 46.5 * MM;
  stick.add(washer, shaft, ball); Cab._stick = stick;
  if (!GUN) onPanel(L.stick[0], L.stick[1], stick);
  if (L.stick2) { const s2 = stick.clone(); s2.children[2] = s2.children[2].clone(); s2.children[2].material = mat({ color: TM.ball2 || 0x22b8e8, roughness: 0.16, envMapIntensity: 1.2 }); onPanel(L.stick2[0], L.stick2[1], s2); }
  else {
    // the blaster (mm, its own frame: barrel along -z, its top +y), laid on its side in a black moulded cradle, the
    // cable running from the butt of the grip into the panel
    const gm = (c, r = 0.32) => mat({ color: c, roughness: r, envMapIntensity: 1 });
    const gRed = gm(0xe2343f), gYel = gm(0xffc42e, 0.28), gBlu = gm(0x3b6fe0, 0.4), gInk = mat({ color: 0x15131c, roughness: 0.55 }), gCrd = mat({ color: 0x1c2a5c, roughness: 0.5 });
    const mesh = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x * MM, y * MM, z * MM); o.rotation.set(rx, ry, rz); return o; };
    const cyl = (r0, r1, len, seg = 28) => new THREE.CylinderGeometry(r0 * MM, r1 * MM, len * MM, seg);
    const rbox = (w, h, d, r) => { const sh = new THREE.Shape(), x = -w / 2, y = -h / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: d - 6, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 3, curveSegments: 6 }); geo.translate(0, 0, -(d - 6) / 2); geo.scale(MM, MM, MM); return geo; };
    const gun = new THREE.Group();
    gun.add(mesh(cyl(21, 23, 200), gRed, 0, 0, -50, Math.PI / 2));                 // the barrel
    gun.add(mesh(cyl(27, 27, 18), gYel, 0, 0, -152, Math.PI / 2));                 // the muzzle ring
    gun.add(mesh(new THREE.TorusGeometry(19 * MM, 4 * MM, 10, 28), gInk, 0, 0, -161));   // and its dark mouth
    gun.add(mesh(cyl(31, 31, 52, 6), gYel, 0, 10, -14, Math.PI / 2));            // the drum (hexagonal)
    gun.add(mesh(rbox(46, 60, 84, 12), gRed, 0, -6, 66, 0, Math.PI / 2 * 0));       // the receiver
    const grip = mesh(rbox(40, 108, 46, 14), gBlu, 0, -72, 82, -0.32); gun.add(grip);
    gun.add(mesh(new THREE.BoxGeometry(8 * MM, 24 * MM, 10 * MM), gYel, 0, -40, 40, -0.2));   // the trigger
    gun.add(mesh(new THREE.TorusGeometry(20 * MM, 4 * MM, 8, 24, Math.PI), gBlu, 0, -38, 38, 0, Math.PI / 2, Math.PI));   // its guard
    gun.add(mesh(new THREE.SphereGeometry(9 * MM, 16, 10), gYel, 0, 32, 70));        // the sight
    const cable = new THREE.CatmullRomCurve3([[0, -128, 104], [0, -150, 150], [0, -140, 210], [0, -110, 250]].map(([x, y, z]) => new THREE.Vector3(x * MM, y * MM, z * MM)));
    gun.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 24, 5 * MM, 8), gInk));
    gun.rotation.z = Math.PI / 2;                                                 // on its side: its top to the cabinet's middle
    gun.position.set(-38 * MM, 36 * MM, -14 * MM);
    const holster = new THREE.Group();
    holster.add(mesh(rbox(200, 320, 12, 26), gCrd, 0, 6, 0, -Math.PI / 2));           // the cradle's floor
    for (const sx of [-1, 1]) holster.add(mesh(rbox(16, 290, 30, 7), gCrd, sx * 92, 15, -6, -Math.PI / 2));   // its two walls
    holster.add(gun); holster.scale.setScalar(0.82); Cab._stick = holster;   // a toy of about 27 cm
    onPanel(L.stick[0], L.stick[1], holster);
  }
  // buttons: Sanwa OBSF-30 — the snap-in body's flange and the plunger in the same coloured plastic; a low φ33 flange
  // rounded over to a φ26 mouth, the φ24 plunger standing 3.5 mm proud of it, its rim rounded and its face a shallow dish
  const BEZEL = [[16.5, 0], [16.5, 0.5], [16.2, 1.6], [15.4, 2.3], [14.2, 2.6], [13.2, 2.4], [13, 1.4], [12.4, 1.2]];
  const PLUNGER = [[11.9, 1.2], [12, 4.8], [11.85, 5.5], [11.4, 5.95], [10.8, 6.1], [10.2, 6.0], [8, 5.55], [5, 5.2], [2, 5.04], [0, 5.02]];
  const btn = (color) => {
    const gq = new THREE.Group(), m = mat({ color, roughness: 0.24, envMapIntensity: 1.1 });
    gq.add(new THREE.Mesh(lathe(BEZEL), m), new THREE.Mesh(lathe(PLUNGER), m)); return gq;
  };
  if (L.a) onPanel(L.a[0], L.a[1], btn(0xffc81e));
  if (GUN) { const big = btn(0x3b6fe0); big.scale.setScalar(2.3); onPanel(L.b[0], L.b[1], big); }   // the big DUCK button (φ76)
  else onPanel(L.b[0], L.b[1], btn(0x22b8e8));
  // 1P START: a lit push button in the manner of a coin door's reject button (こあ 2026-12-12「スタートボタンもデザイン性
  // 高く、赤黒白系」): a square housing of matte black plastic, chamfered, and set down inside its window a red lit face with
  // white lettering between double rules
  const st = new THREE.Group();
  {
    const rrs = (sh, w, h, r, hole) => { const x = -w / 2, y = -h / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
    const SW = 22, SH = 19;                                   // the lit face (mm)
    const outer = rrs(new THREE.Shape(), 33 * MM, 31 * MM, 2.6 * MM);
    outer.holes.push(rrs(new THREE.Path(), (SW + 1.6) * MM, (SH + 1.6) * MM, 1 * MM));
    const hg = new THREE.ExtrudeGeometry(outer, { depth: 2.6 * MM, bevelEnabled: true, bevelThickness: 1.1 * MM, bevelSize: 1.1 * MM, bevelSegments: 2, curveSegments: 4 });
    hg.rotateX(-Math.PI / 2);                                  // the shape lies on the deck, extruded upwards
    const housing = new THREE.Mesh(hg, mat({ color: 0x151318, roughness: 0.78, envMapIntensity: 0.5 })); housing.position.y = 1.1 * MM;
    const stTex = canvasTex(256, Math.round(256 * SH / SW), (g, w, h) => {
      const k = w / SW;                                        // px per mm
      const gr = g.createRadialGradient(w / 2, h * 0.45, 2, w / 2, h * 0.45, w * 0.62);
      gr.addColorStop(0, '#ff3a3a'); gr.addColorStop(0.55, '#e0141e'); gr.addColorStop(1, '#8a0612'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.08)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);   // the moulded diffuser's fine ribs
      g.fillStyle = '#fff6f0'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const rule = (y) => { g.fillRect(2.2 * k, y, w - 4.4 * k, 0.5 * k); g.fillRect(2.2 * k, y + 0.95 * k, w - 4.4 * k, 0.5 * k); };
      rule(2.1 * k);
      g.save(); g.translate(w / 2, 11.6 * k); g.scale(0.86, 1); g.font = `900 ${Math.round(8.6 * k)}px "Arial Black","Helvetica Neue",system-ui,sans-serif`; g.fillText('1P', 0, 0); g.restore();
      rule(12.7 * k);
      g.font = `800 ${Math.round(2.5 * k)}px "Helvetica Neue",Arial,system-ui,sans-serif`; g.fillText('S T A R T', w / 2, 17.4 * k);
      // a soft bloom round the lettering, as light through a diffuser
      const v = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,0,8,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    }, { once: true });
    const edge = glow(0x9a0a14);
    const face = new THREE.Mesh(new THREE.BoxGeometry(SW * MM, 3 * MM, SH * MM), [edge, edge, new THREE.MeshBasicMaterial({ map: stTex, toneMapped: false }), edge, edge, edge]);
    face.position.y = 2.6 * MM;                                // its top 1 mm down inside the housing's window
    st.add(housing, face);
  }
  onPanel(L.start[0], L.start[1], st);

  /* ---- the front below the panel: a painted sheet following the sweep, the coin entry, the game's name; the plinth ---- */
  const FN = 40, fpts = []; for (let i = 0; i <= FN; i++) fpts.push([bz3(FR, i / FN, 0), bz3(FR, i / FN, 1)]);
  const flen = fpts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - fpts[i - 1][0], p[1] - fpts[i - 1][1]) : 0, 0);
  // where along the sweep (0..1 of its length) the coin entry and the name sit, and the point and slope there
  const along = f => { let acc = 0; for (let i = 1; i <= FN; i++) { const d = Math.hypot(fpts[i][0] - fpts[i - 1][0], fpts[i][1] - fpts[i - 1][1]); if (acc + d >= f * flen) { const k = (f * flen - acc) / d, a = fpts[i - 1], b = fpts[i]; return { z: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ang: Math.atan2(b[0] - a[0], -(b[1] - a[1])) }; } acc += d; } return { z: C.foot, y: y0, ang: 0 }; };
  const COIN = 0.27, CW = 0.92, CH = 1.12;
  const frontTex = canvasTex(Math.round(1024 * Q), Math.round(1024 * Q * flen / bw), (g, w, h) => {
    const k = w / bw;
    g.fillStyle = TM.body; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(0.12, 'rgba(0,0,0,0)'); sh.addColorStop(0.85, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    // two fine pinstripes down either side, as on the side panels
    g.fillStyle = TM.trim; for (const x of [0.16, bw - 0.16 - 0.045]) g.fillRect(x * k, 0, 0.045 * k, h);
    // the game's name, below the coin entry
    const ny = (COIN * flen + CH / 2 + 0.3) * k, nh = Math.min(1.7 * k, h - ny - 0.4 * k);
    if (art.front) { g.save(); art.front(g, w / 2, ny + nh / 2, w - 1.2 * k, nh); g.restore(); }
    // an alpha's sticker beside the coin entry (js/alpha.js), as large as the room between it and the pinstripe allows
    if (art.alpha && window.BBAlpha) {
      const room = bw / 2 - CW / 2 - 0.16 - 0.28, ah = Math.min(0.62, room / (3.45 * window.BBAlpha.ratio(art.alpha) / window.BBAlpha.ratio('alpha')));
      window.BBAlpha.badge(g, w / 2 + (CW / 2 + 0.1 + room / 2) * k, (COIN * flen + CH * 0.42) * k, ah * k, -0.1, art.alpha);
    }
    noise(g, w, h, 1800, 0.04);
  }, { lod: LOD_BIG });
  sheet(fpts, mat({ map: frontTex, roughness: 0.34, envMapIntensity: 0.7 }));
  const slitM = new THREE.MeshBasicMaterial({ color: 0x050407 });
  // the coin entry: a smoked-glass plate in a thin chrome rim, two coin slots lit in the trim colour, a slim return pocket
  {
    const P = along(COIN + CH / 2 / flen), coin = new THREE.Group(); coin.position.set(0, P.y, P.z + 0.005); coin.rotation.x = -P.ang; cab.add(coin);
    const coinTex = canvasTex(256, Math.round(256 * CH / CW), (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22202c'); gr.addColorStop(1, '#0c0b12'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const k = w / CW;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const sx of [-0.2, 0.2]) {
        const x = w / 2 + sx * k;
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `700 ${Math.round(0.085 * k)}px system-ui,sans-serif`; g.fillText('¥100', x, 0.13 * k);
      }
      g.fillStyle = 'rgba(255,255,255,.4)'; g.font = `600 ${Math.round(0.06 * k)}px system-ui,sans-serif`; g.fillText('1 COIN  1 PLAY', w / 2, h - 0.33 * k);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.font = `600 ${Math.round(0.045 * k)}px system-ui,sans-serif`; g.fillText('© 2026 CALMDUST', w / 2, h - 0.08 * k);
      // the glass: a soft diagonal sheen
      const s2 = g.createLinearGradient(0, 0, w, h); s2.addColorStop(0, 'rgba(255,255,255,.10)'); s2.addColorStop(0.45, 'rgba(255,255,255,0)'); g.fillStyle = s2; g.fillRect(0, 0, w, h);
    }, { once: true });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.06, CH + 0.06, 0.03), chrome); rim.position.z = 0.015; coin.add(rim);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, 0.035), [blackPl, blackPl, blackPl, blackPl, mat({ map: coinTex, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 }), blackPl]); glass.position.z = 0.02; coin.add(glass);
    for (const sx of [-0.2, 0.2]) {   // a coin slot: a glowing ring round a dark slit
      const ringG = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.01), glow(TM.trim)); ringG.position.set(sx, CH / 2 - 0.42, 0.04); coin.add(ringG);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.27, 0.012), slitM); slit.position.set(sx, CH / 2 - 0.42, 0.042); coin.add(slit);
    }
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.012), slitM); pocket.position.set(0, -CH / 2 + 0.43, 0.04); coin.add(pocket);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.03), chrome); lip.position.set(0, -CH / 2 + 0.37, 0.05); coin.add(lip);
  }
  // the plinth: dark, set back on every side, and a pool of the trim colour on the floor round it
  const plW = bw + 2 * (TH + 2 * BV) - 0.36, plD = C.foot - C.bk - 0.7;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(plW, PH, plD), ink); plinth.position.set(0, FL + PH / 2, (C.foot + C.bk) / 2 + 0.05); cab.add(plinth);
  const aura = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); const c = new THREE.Color(TM.trim); const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; gr.addColorStop(0, `rgba(${rgb},.55)`); gr.addColorStop(0.45, `rgba(${rgb},.22)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { once: true });
  const glowFloor = new THREE.Mesh(new THREE.PlaneGeometry(plW + 1.6, plD + 1.6), new THREE.MeshBasicMaterial({ map: aura, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glowFloor.rotation.x = -Math.PI / 2; glowFloor.position.set(0, FL + 0.015, plinth.position.z); glowFloor.renderOrder = 1; cab.add(glowFloor);
  // a soft contact shadow under the cabinet
  const shTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { once: true });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(bw + 2.6, C.cpz - C.bk + 1.6), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, FL + 0.01, (C.bk + C.cpz) / 2); cab.add(shadow);
  mergeParts(cab);   // fewer draw calls: same-material parts in one mesh, each material's faces in one group
  cab.userData.arts = arts.slice(art0); cab.userData.own = curOwn;   // this cabinet's sheets (Cab.row lets go of a cabinet no longer in the row)
  if (!main) return;

  /* ---- the hall: a carpet with a cosmic pattern, dark walls ---- */
  const carpet = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#100c22'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 0.12);
    const cols = ['#ff4d8d', '#34d3ff', '#ffd23f', '#8a5cff', '#3ee6a0'];
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = rnd() * h, c = cols[i % 5], k = rnd();
      g.save(); g.globalAlpha = 0.55; g.translate(x, y); g.scale(0.8, 0.8); g.rotate(rnd() * 6.3); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = 'round';
      if (k < 0.3) { g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-7, -10, 0, 10, 7, 0); g.bezierCurveTo(10, -5, 14, -3, 16, 0); g.stroke(); }
      else if (k < 0.55) { g.beginPath(); g.arc(0, 0, 7, 0, 7); g.stroke(); }
      else if (k < 0.75) { g.beginPath(); for (let j = 0; j < 5; j++) { const a = j * 2.513; g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); g.lineTo(Math.cos(a + 1.256) * 3.4, Math.sin(a + 1.256) * 3.4); } g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(8, -8); g.lineTo(-8, 8); g.stroke(); }
      g.restore();
    }
  }, { repeat: 7, once: true });
  carpet.repeat.set(7 * 130 / 44, 7);   // the row runs far to either side
  carpetTex = carpet;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 44), mat({ map: carpet, roughness: 0.95, envMapIntensity: 0.1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FL, -1); scene.add(floor);
  // lights: a cool key from the front left, warm marquee spill, the screen's glow
  scene.add(new THREE.HemisphereLight(0x8a80c8, 0x140c22, 0.9));
  const key = new THREE.DirectionalLight(0xfff2e6, 1.7); key.position.set(-6, 7, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7a8cff, 0.9); rim.position.set(8, 4, -6); scene.add(rim);
  // the lights of the cabinet in front of you: they walk along with the camera
  rig = new THREE.Group(); scene.add(rig);
  const sglow = new THREE.PointLight(0x7fd0ff, 10, 7, 2); sglow.position.set(0, -0.6, 2.2); rig.add(sglow);
  const mglow = new THREE.PointLight(0xffc4e0, 6, 5, 2); mglow.position.set(0, C.roof + 0.2, 1.8); rig.add(mglow);
  const pool = new THREE.SpotLight(0xffe6c8, 60, 30, 0.5, 0.7, 1.6); pool.position.set(0, 12, 6); pool.target.position.set(0, -4, 0.5); rig.add(pool, pool.target);
}
const Cab = {
  ok: false,
  theme: id => themeOf(id),   // a game's cabinet colours (the game list's cards, js/library.js)
  init(canvas, opts) {
    THREE = window.THREE; if (!THREE) return false;
    cv = canvas; o = opts;
    // (a phone, LITE: no antialiasing — こあ2 2026-12-14「スマホ→アンチエイリアスは切って良いです」; the 4× samples were most of
    // what the hall cost the GPU there, resolved every frame)
    try { R = new THREE.WebGLRenderer({ canvas, antialias: !LITE, alpha: false, powerPreference: 'low-power' }); } catch (e) { return false; }
    // the GPU context lost and given back (a phone pausing the tab): the sheets kept no canvas (canvasTex), so paint them again
    canvas.addEventListener('webglcontextrestored', () => { setTimeout(() => { this.redraw(); this.touch(); dirty = true; }, 0); });
    R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07050f); scene.fog = new THREE.Fog(0x07050f, 30, 62);
    scene.environment = envMap();
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    build(true); built[o.id] = cab; liveId = o.id; this.ok = true; this.resize();
    this.arrive();
    // the logo is a decal of its own: no sheet needs painting again when it arrives
    LOGO.onload = () => { logoReady(); dirty = true; }; LOGO.src = (o.logo || 'logo.svg') + '?v=6';
    return true;
  },
  // art changed (language, a font or an image arrived): paint every printed part again
  // id: only that game's cabinet (its scripts, fonts or pictures arrived)
  // Painted again a few at a time between frames (paintQ), once that game's art is complete; the old print stays until
  // then. With no id (the language changed, the GPU context came back) the cabinet in front is painted at once and the
  // others after it.
  redraw(id) {
    if (!this.ok) return;
    const now = performance.now(), again = b => { const ow = b.userData.own; if (ow) ow.deadline = now + ART_WAIT; for (const a of b.userData.arts || []) if (!paintQ.includes(a)) paintQ.push(a); };
    if (id) { if (built[id]) again(built[id]); }
    else {
      for (const k in built) if (k !== liveId) again(built[k]);
      const b = built[liveId]; if (b) for (const a of b.userData.arts || []) { const i = paintQ.indexOf(a); if (i >= 0) paintQ.splice(i, 1); a.draw(); }
    }
    sortQ(); dirty = true;
  },
  resize() {
    if (!this.ok) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    // keep the drawing buffer within what the browser will give: past it (a big Mac screen at 2x is ~4500 px wide) the
    // buffer is silently clamped while three.js keeps the full-size viewport, so the picture is cut and shifted and the
    // screen no longer lines up with #scr (seams of old screen showing at the top, こあ 2026-12-11)
    const gl = R.getContext(), mx = Math.min(4096, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096, ...(gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096]));
    let pr = Math.min(prCap, window.devicePixelRatio || 1, mx / w, mx / h);
    R.setPixelRatio(pr); R.setSize(w, h, false); shrunk = false;
    if (gl.drawingBufferWidth < cv.width || gl.drawingBufferHeight < cv.height) { pr *= Math.min(gl.drawingBufferWidth / cv.width, gl.drawingBufferHeight / cv.height) * 0.98; R.setPixelRatio(pr); R.setSize(w, h, false); }
    cam.aspect = w / h; cam.updateProjectionMatrix();
    if (mode === 'play' && !anim) { this.place(this.playPose()); }
    dirty = true;
  },
  // the drawing buffer's density: PR_MOVE while the view moves, PR_STILL for the frozen frame in play
  density(cap) { if (cap === prCap) return; prCap = cap; this.resize(); },
  // straight-on pose that puts the screen at the rectangle layoutFn wants ({cx, cy, h} in CSS px)
  playPose() {
    const w = cv.clientWidth, h = cv.clientHeight, L = layoutFn(w, h, dims);
    const fov = cam.fov * Math.PI / 180, d = dims.sh * h / (L.h * 2 * Math.tan(fov / 2));
    const Hv = 2 * d * Math.tan(fov / 2), Wv = Hv * w / h;
    const yc = (L.cy - h / 2) * Hv / h, xc = -(L.cx - w / 2) * Wv / w;
    return { p: new THREE.Vector3(xc, yc, d), q: new THREE.Quaternion() };
  },
  // the slow sway runs on the wall clock, so the page opened by a step picks it up exactly where the last one left it
  showPose() {
    const w = cv.clientWidth, h = cv.clientHeight, f = orb.f;
    const a = 0.42 + Math.sin(Date.now() * 0.00018) * 0.16 * (1 - f) + orb.yaw;
    const portrait = h > w * 1.1, k = portrait ? Math.min(1.75, 0.95 * h / w) : 1;
    const dist = (portrait ? 24 : 28) * k;   // a wide window is filled by the cabinet's height, a tall one by its width
    const el = Math.max(-0.04, Math.min(0.85, Math.atan2(3.4, dist) + orb.pitch)), T = new THREE.Vector3(camX, -2.2, 0);
    const p = new THREE.Vector3(camX + Math.sin(a) * Math.cos(el) * dist, T.y + Math.sin(el) * dist, Math.cos(a) * Math.cos(el) * dist);
    const m = new THREE.Matrix4().lookAt(p, T, new THREE.Vector3(0, 1, 0));
    return { p, q: new THREE.Quaternion().setFromRotationMatrix(m) };
  },
  // dragging in the hall turns the view round the cabinet (こあ 2026-12-11「マウスでドラッグすると筐体をぐるっと見わたせる」):
  // its neighbours step aside out of the way; let go and, after a while, the view drifts back to the slow sway in front
  orbit(dx, dy) {
    if (!this.ok || mode !== 'show' || slide || anim) return;
    orb.on = true; orb.yaw -= dx * 0.0065; orb.pitch = Math.max(-0.16, Math.min(0.72, orb.pitch + dy * 0.004)); orb.t = performance.now();
  },
  orbitEnd() { orb.on = false; orb.t = performance.now(); },
  orbiting() { return orb.on || orb.f > 0.02; },
  place(pose) { cam.position.copy(pose.p); cam.quaternion.copy(pose.q); cam.updateMatrixWorld(); },
  view(m, lay, instant) {
    if (!this.ok) { mode = m; return; }
    if (lay) layoutFn = lay;
    if (instant) { mode = m; anim = null; this.place(m === 'play' ? this.playPose() : this.showPose()); dirty = true; return; }   // the page opening: no swing in from nowhere
    const from = { p: cam.position.clone(), q: cam.quaternion.clone() };
    mode = m; anim = { from, t0: performance.now(), dur: m === 'play' ? 900 : 1100 };
    dirty = true;
  },
  mode() { return mode; },
  busy() { return !!anim || !!slide; },
  // the row: [{ k, id, art }] — the cabinet of game id at position k (…, -1 left, 0 the one played, +1 right, …). art is
  // like Cab.init's (its aspect, printed parts, and screenCanvas: a still of its title screen). A game's cabinet is built
  // once; where it stands twice the copies share its meshes and textures. Beyond ±2 they wait out of sight and are shown
  // only while walking along the row.
  row(list) {
    if (!this.ok) return;
    for (const c of placed) scene.remove(c);
    // the cabinet built first (Cab.init) stood in the scene on its own as well as in the row: drawn twice over, the same
    // place, every frame. Every cabinet is now only in the row (the first time a game stands there it is its own build)
    for (const id in built) if (built[id].parent) built[id].parent.remove(built[id]);
    // a cabinet no longer in the row (more games than places in it) is let go: its meshes, materials and sheets
    const keep = new Set(list.map(e => e.id)); keep.add(liveId);
    for (const id in built) if (!keep.has(id)) this.drop(id);
    placed = [];
    // each cabinet's level of detail by its place: the one in front 0, the neighbours 1, ±3 2, further along 3
    const lv = {}; for (const { k, id } of list) lv[id] = Math.min(lv[id] == null ? 9 : lv[id], k === 0 ? 0 : Math.abs(k) <= 2 ? 1 : Math.abs(k) === 3 ? 2 : 3);
    if (lv[liveId] == null) lv[liveId] = 0;
    const pri = {}; for (const { k, id } of list) pri[id] = Math.min(pri[id] == null ? 9 : pri[id], Math.abs(k));
    pri[liveId] = 0;
    for (const id in built) {
      const own = built[id].userData.own; if (!own) continue;
      own.pri = pri[id] != null ? pri[id] : 9;
      if (own.lod === lv[id]) continue;
      own.lod = lv[id];
      for (const a of built[id].userData.arts) if (a.done && a.scale() !== a.at && !paintQ.includes(a)) paintQ.push(a);
    }
    for (const { k, id, art } of list) {
      if (!built[id]) {
        const keep = [o, cab, scrMesh, scrTex, dims];
        o = art; build(false, lv[id]); built[id] = cab; cab.userData.own.pri = pri[id];
        [o, cab, scrMesh, scrTex, dims] = keep;
      }
      const c = built[id].parent ? built[id].clone() : built[id];
      c.position.x = k * SP; c.userData.k = k; c.userData.id = id; c.visible = Math.abs(k) <= 2 && up(c); scene.add(c); placed.push(c);
    }
    sortQ(); dirty = true;
    if (wantLive && built[wantLive[0]]) this.setLive(wantLive[0], wantLive[1]);
  },
  // free a built cabinet (GPU buffers and textures; its sheets leave Cab.redraw's list); built again if it comes back
  drop(id) {
    const c = built[id]; if (!c) return;
    const own = new Set(c.userData.arts || []);
    for (let i = arts.length - 1; i >= 0; i--) if (own.has(arts[i])) arts.splice(i, 1);
    for (let i = paintQ.length - 1; i >= 0; i--) if (own.has(paintQ[i])) paintQ.splice(i, 1);
    const seen = new Set();
    c.traverse(m => {
      if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); }
      for (const mt of m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []) {
        if (seen.has(mt)) continue; seen.add(mt);
        for (const k of ['map', 'emissiveMap']) if (mt[k] && !seen.has(mt[k]) && mt[k] !== scene.environment) { seen.add(mt[k]); mt[k].dispose(); }
        mt.dispose();
      }
    });
    const u = c.userData; if (u.still) u.still.dispose(); if (u.live && u.live !== scrTex) u.live.dispose();
    delete built[id];
  },
  // the game played now: its tube shows canvas (the live screen); the one before goes back to its still
  setLive(id, canvas) {
    if (!this.ok) return;
    if (!built[id]) { wantLive = [id, canvas]; return; }   // not built yet: as soon as Cab.row builds it
    wantLive = null;
    const old = built[liveId];
    if (old && liveId !== id) { const u = old.userData; if (!u.still) u.still = stillTex(u.art.screenCanvas); fresh(u.still); u.scr.material.map = u.still; u.scr.material.needsUpdate = true; }
    const u = built[id].userData;
    if (!u.live || u.live.image !== canvas) { if (u.live) u.live.dispose(); u.live = stillTex(canvas); }
    fresh(u.live);
    u.scr.material.map = u.live; u.scr.material.needsUpdate = true;
    liveId = id; scrTex = u.live; scrMesh = u.scr; dims = u.dims; dirty = true;
  },
  // a still was redrawn (a game's title arrived, the language changed)
  // ids: only these (the demos that moved, app.js); else all
  touch(ids) { for (const id of ids || Object.keys(built)) { const b = built[id]; if (!b) continue; const u = b.userData; if (id !== liveId && u.still) fresh(u.still); } dirty = true; },
  // is game id's cabinet in the picture (as last drawn)?
  seen(id) { return seenIds.has(id); },
  // will the next Cab.frame(now) draw? (app.js draws the game for the tube only then)
  // the least time between two pictures of the hall (see MOVE_MS)
  showGap(now) { return LITE && !orb.on && orb.f < 0.02 && !orb.yaw && !orb.pitch && now - Math.max(lastPoke, orb.t) > IDLE_AFTER ? IDLE_MS : MOVE_MS; },
  due(now) {
    if (!this.ok) return false;
    if (slide || anim) return now - lastA >= MOVE_MS;
    return mode === 'show' && now - lastT >= this.showGap(now);
  },
  // dir +1: walk on to the next cabinet on the right, -1: back to the one on the left. done() runs on arrival; the walk
  // then holds there (busy) until Cab.settle()
  slideOut(dir, done) {
    if (!this.ok || mode !== 'show') { done(); return; }
    orb.yaw = orb.pitch = orb.f = 0; orb.on = false;
    for (const c of placed) { c.visible = up(c); c.position.x = c.userData.k * SP; }
    slide = { t0: performance.now(), dir, done };
  },
  // after the row was laid out around the cabinet walked to: the camera is back at 0 in front of it — the same view
  // the row is laid out again round the cabinet walked to and the camera put back at 0: the carpet is moved the same
  // step, so the floor under the camera stays where it was (it seemed to be redrawn on every step, こあ 2026-12-12)
  settle() { if (!this.ok) return; if (slide && carpetTex) carpetTex.offset.x = ((carpetTex.offset.x + slide.dir * SP / CARPET_TILE) % 1 + 1) % 1; slide = null; lodHold = performance.now() + 300; camX = 0; orb.yaw = orb.pitch = orb.f = 0; rig.position.x = 0; for (const c of placed) c.visible = Math.abs(c.userData.k) <= 2 && up(c); dirty = true; },
  // the page opens: the hall comes up out of the dark once its cabinets are painted (gate) and the first frames (shaders,
  // textures) are drawn
  arrive() { gate = { t0: performance.now(), max: 4000, at: 0, fade: 3 }; fadeIn = 0; cv.style.transition = 'none'; cv.style.opacity = '0'; },
  // a quick dip to the dark and back (switching to a game that is not next to this one)
  dip(mid) { cv.style.transition = 'opacity 140ms ease-in'; cv.style.opacity = '0'; setTimeout(() => Promise.resolve(mid()).then(() => { gate = { t0: performance.now(), max: 2500, at: 0, fade: 2 }; }), 150); },
  // called every animation frame; returns true when it drew
  frame(now) {
    if (!this.ok) return false;
    // sheets to paint (new cabinets, a new level, new art): a few at a time, never while the camera moves nor while a game
    // is played in front of the screen; in the dark before the hall comes up, more at a time (nothing is drawn then)
    // (the moment after arriving is skipped while a cabinet beside the one in front is still unprinted: it is a gap in the row)
    if (paintQ.length && !slide && !anim && !fadeIn && (now > lodHold || placed.some(c => Math.abs(c.userData.k) <= 1 && !up(c))) && (gate || mode !== 'play')) pump(now, gate ? 40 : 6);
    if (gate) { if (!gateOpen(now)) return false; fadeIn = gate.fade; gate = null; }
    if (fadeIn && --fadeIn === 0) { cv.style.transition = `opacity ${ARRIVE_MS}ms ease-out`; cv.style.opacity = '1'; }   // after the first frames (shaders, textures)
    if ((slide && slide.t0 != null) || anim) { if (now - lastA < MOVE_MS) return false; lastA = now; this.density(PR_MOVE); }
    if (slide && slide.t0 != null) {
      const k = Math.min(1, (now - slide.t0) / SLIDE_MS);
      camX = slide.dir * SP * easeOut(k); rig.position.x = camX;
      this.place(this.showPose()); this.thaw(); fresh(scrTex); this.render();
      if (k >= 1) { const f = slide.done; slide.done = null; if (f) f(); }   // holds (busy) until the game is switched in and Cab.settle()
      return true;
    }
    if (anim) {
      const k = Math.min(1, (now - anim.t0) / anim.dur), e = ease(k);
      const to = mode === 'play' ? this.playPose() : this.showPose();
      cam.position.lerpVectors(anim.from.p, to.p, e); cam.quaternion.slerpQuaternions(anim.from.q, to.q, e); cam.updateMatrixWorld();
      if (k >= 1) { anim = null; if (mode === 'play') { this.place(this.playPose()); dirty = true; } }
      else this.thaw();
      fresh(scrTex); this.render(); return true;
    }
    if (mode === 'show') {
      this.thaw();
      if (now - lastT < this.showGap(now)) return false;   // (29 for 30 a second: a frame a hair short at 60 / 120 Hz must not skip one)
      this.density(PR_MOVE);
      const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
      // after a few seconds left alone the turned view comes home the short way round; the neighbours step back in
      if (!orb.on && now - orb.t > 3500) {
        orb.yaw = Math.atan2(Math.sin(orb.yaw), Math.cos(orb.yaw));
        const kk = 1 - Math.exp(-dt * 1.6); orb.yaw -= orb.yaw * kk; orb.pitch -= orb.pitch * kk;
        if (Math.abs(orb.yaw) < 0.002 && Math.abs(orb.pitch) < 0.002) orb.yaw = orb.pitch = 0;
      }
      const want = orb.on || Math.abs(orb.yaw) > 0.08 || orb.pitch > 0.08 ? 1 : 0;
      orb.f += (want - orb.f) * (1 - Math.exp(-dt * 4));
      // turning the view (こあ 2026-12-11「筐体回転する時は隣のやつとかも一緒に回るように」): the row stays where it stands and the
      // camera swings round the whole hall; the far ones (±3) are shown too, and a cabinet the camera passes through is hidden
      this.place(this.showPose());
      for (const c of placed) {
        const kq = c.userData.k; c.position.x = kq * SP;
        const far = Math.abs(kq) <= 2 || orb.f > 0.02, dx = cam.position.x - c.position.x, dz = cam.position.z + 0.2;
        c.visible = far && dx * dx + dz * dz > 30 && up(c);
      } fresh(scrTex); this.render(); return true;
    }
    // the frozen frame lies under #scr: draw its tube black, so an edge of it peeking past #scr never shows an old picture
    if (dirty) { if (shrunk) this.resize(); this.density(PR_STILL); dirty = false; const mt = scrMesh.material; mt.color.setRGB(0, 0, 0); R.render(scene, cam); this.freeze(); mt.color.setRGB(1, 1, 1); return true; }
    return false;
  },
  // the screen's rectangle in CSS px (valid in 'play' once the move has ended)
  screenRect() {
    if (!this.ok) return null;
    const w = cv.clientWidth, h = cv.clientHeight;
    const pr = (x, y) => { const v = new THREE.Vector3(x, y, 0.01).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    const a = pr(-dims.sw / 2, dims.sh / 2), b = pr(dims.sw / 2, -dims.sh / 2);
    return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
  },
  // where the control panel sits on screen (to line the touch controls up with it)
  panelY() { if (!this.ok) return null; const v = new THREE.Vector3(0, -dims.bh / 2 - 0.4, 1.2).project(cam); return (1 - v.y) / 2 * cv.clientHeight; },
  invalidate() { dirty = true; },
  // draw the scene, and note which cabinets are in the picture
  render() {
    R.render(scene, cam);
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv);
    seenIds.clear();
    for (const c of placed) if (c.visible && frus.intersectsSphere(new THREE.Sphere(new THREE.Vector3(c.position.x, -2.6, -0.2), 7.8))) seenIds.add(c.userData.id);
  },
  // tooling (screenshots): look from p at t
  lookFrom(p, t) { mode = 'debug'; anim = null; cam.position.set(...p); cam.lookAt(...t); cam.updateMatrixWorld(); this.thaw(); R.render(scene, cam); },
  // in play the scene stands still: copy the frame into a plain 2D canvas and put the WebGL canvas away, so the page
  // composites a flat picture (no GPU work at all while playing; also sidesteps compositing glitches of an idle GL layer)
  freeze() {
    if (!still) { still = document.createElement('canvas'); still.className = 'cab-still'; still.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; cv.parentNode.insertBefore(still, cv.nextSibling); sg = still.getContext('2d'); }
    if (still.width !== cv.width || still.height !== cv.height) { still.width = cv.width; still.height = cv.height; }
    sg.drawImage(cv, 0, 0); still.hidden = false; cv.style.visibility = 'hidden';
    // the hidden WebGL canvas gives up its drawing buffer while the game is played (with 4× antialiasing a phone's full
    // screen buffer is ~40 MB of GPU memory); it gets its size back before the next picture (thaw, the frozen frame)
    R.setSize(1, 1, false); shrunk = true;
  },
  thaw() { if (shrunk) this.resize(); if (still && !still.hidden) { still.hidden = true; cv.style.visibility = ''; } },
};
window.Cab = Cab;
})();
