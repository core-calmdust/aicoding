/* =====================================================================
   ドミノ on the portal's 3D table (2026-11-30).
   · Rules: ../card/domino/engine.js (DominoEngine) · computer players: ../card/domino/ai.js · where the tiles lie: ../card/domino/layout.js ·
     the tiles and the insert: atlas/models/domino.js (Table3D.domino) · texts: ../card/domino/i18n.js (+ i18n-more.js).
   · 種目 (adapter sizes) = rule × players: 12 13 14 ドロー · 22 23 24 ブロック · 32 33 34 オールファイブ (34: pairs) · 44 ペア戦.
   · You sit at the near edge (seat 0). Your hand leans back toward you, face up; the others stand their tiles up (you see the
     backs). Tap a glowing tile: if it fits one end only it goes there, otherwise green ghost tiles show where it can go — tap one.
     When nothing fits: tap the boneyard (or the HUD button) to draw; a pass is knocked on the table by itself.
   · A tile played lifts from the hand, flies in an arc, turns flat and lands with a click (a little bounce). All Fives: a
     multiple of 5 lights the ends and floats the points. The end of a hand: every hand is laid face up, the pips are counted.
   · Modes: ai · rated (atlas/app.js RTG.domino: 2 players, Block to 100) · puzzle (Atlas3D.domino.pending: a 詰めドミノ,
     ../card/domino/puzzles.js; open hands, reach the goal within the par) · online (2026-12-01, atlas/online3d.js: ctx.online =
     the match; ../card/domino/mpgame.js DominoNet runs the hidden deal — the other's hand and the boneyard are placeholders, face
     down, until the hand's keys are out; every change of the record is played here as it comes, a reload goes on from it).
   · メキシカン・トレイン (atlas/games/domino-mt.js and its engine, AI, lessons) loads only when it is chosen: atlas/lazy.js
     group "domino-mt" (deferred(): the table's api waits for the files).
   ===================================================================== */
(function () {
  'use strict';
  const L14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const SIZES = [12, 13, 14, 52, 53, 54, 22, 23, 24, 32, 33, 34, 44, 62, 63, 64, 65, 66, 67, 68];   // (6x: メキシカン・トレイン, 2–8 players)   // (5x: the Draw game with the free-draw option, 2026-11-30)
  const RULE_OF = { 1: 'draw', 2: 'block', 3: 'fives', 4: 'partner', 5: 'draw', 6: 'mexican' };
  const isFree = z => Math.floor(z / 10) === 5;
  const I = () => window.DOMINO_I18N;
  // the words come per language (atlas/lazy.js '{lang}': ja, en and the page's language — card/domino/tools/i18n-split.js); another
  // language is fetched the first time it is asked for (the page's language switched), English until it is there
  const I18N_V = 1, asked = {};
  function want(lang) {
    const T = I(); if (!T || lang === 'ja' || lang === 'en' || !L14.includes(lang)) return;
    for (const part of ['i18n-more'].concat(window.MexTrain ? ['i18n-mt'] : [])) {
      const key = part + ':' + lang; if (asked[key] || (T.loaded && T.loaded[key])) continue; asked[key] = 1;
      const sc = document.createElement('script'); sc.src = '../card/domino/' + part + '/' + lang + '.js?v=' + I18N_V; document.head.appendChild(sc);
    }
  }
  const tx = (lang, k, v) => { if (!I()) return k; if (!asked['i18n-more:' + lang] || (window.MexTrain && !asked['i18n-mt:' + lang])) want(lang); return I().t(lang, k, v); };
  const sizeName = (z, lang) => { const r = RULE_OF[Math.floor(z / 10)], p = z % 10; if (r === 'mexican') return tx(lang, 'size', { r: tx(lang, 'rule.mexican'), p: tx(lang, 'pl.n', { n: p }) }); return tx(lang, 'size', { r: tx(lang, isFree(z) ? 'rule.drawFree' : 'rule.' + r), p: r === 'partner' || (r === 'fives' && p === 4) ? tx(lang, 'pl.pairs') : tx(lang, 'pl.n', { n: p }) }); };
  const LVB = n => n <= 3 ? 0 : n <= 8 ? 1 : n <= 12 ? 2 : 3;
  function levelInfo(n, lang) { const b = LVB(n); return { name: 'Lv.' + n, desc: tx(lang, 'lv.' + b), who: tx(lang, 'who.' + b) }; }

  /* ---------- sound (Web Audio, no files) ---------- */
  const SND = (() => {
    let C = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return document.hidden ? null : C; } catch (e) { return null; } };
    const noise = (a, t0, dur, vol, f, q, type) => { const n = Math.max(1, a.sampleRate * dur | 0), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1.2; const g = a.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(a.destination); s.start(t0); };
    const tone = (a, t0, f, dur, vol, type, f1) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .006); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    return {
      // the click of a tile set down: a bright tick of the edges meeting, a short hollow knock of the tile on the table
      click: (k) => at((a, t) => { noise(a, t, .018, .55 * (k || 1), 3400 + Math.random() * 900, 2.5); tone(a, t, 210 + Math.random() * 40, .07, .09 * (k || 1), 'triangle', 120); noise(a, t + .045, .012, .18 * (k || 1), 4200, 3); }),
      slide: () => at((a, t) => noise(a, t, .14, .12, 900, .7, 'lowpass')),
      lift: () => at((a, t) => noise(a, t, .03, .1, 2600, 1.5)),
      knock: () => at((a, t) => { [0, .13].forEach(d => { tone(a, t + d, 120, .09, .22, 'sine', 70); noise(a, t + d, .03, .25, 500, .8, 'lowpass'); }); }),
      shuffle: () => at((a, t) => { for (let i = 0; i < 18; i++) noise(a, t + i * .045 + Math.random() * .03, .02, .25 + Math.random() * .2, 2200 + Math.random() * 2400, 2); }),
      score: (n) => at((a, t) => [659.25, 830.6, 987.8].slice(0, n >= 15 ? 3 : 2).forEach((f, i) => tone(a, t + i * .08, f, .45, .06, 'triangle'))),
      draw: () => at((a, t) => { noise(a, t, .09, .15, 1200, .8, 'lowpass'); noise(a, t + .1, .015, .3, 3600, 2.5); }),
      turn: () => at((a, t) => tone(a, t, 880, .16, .035, 'triangle')),
      count: () => at((a, t) => tone(a, t, 1320, .05, .03, 'triangle')),
    };
  })();

  /* ---------- the HUD's style ---------- */
  const CSS = `.dmhud{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;white-space:nowrap}
.hud .dmp{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:99px;font-weight:800;font-size:14px;background:rgba(255,253,246,.72);opacity:.78}
.hud .dmp.on{opacity:1;background:#fffdf6;box-shadow:0 0 0 2.5px #f0b43c,0 3px 10px rgba(0,0,0,.18)}
.hud .dmp b{font-variant-numeric:tabular-nums;font-size:15px}.hud .dmp i{font-style:normal;font-size:12px;opacity:.7}
.hud .dmm{font-weight:800;font-size:13px;opacity:.85}.hud .dmb{padding:7px 15px;font-size:14px;white-space:nowrap}
.dmtoast{position:fixed;left:50%;top:calc(76px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;max-width:min(92vw,560px);padding:9px 18px;border-radius:99px;background:rgba(255,253,246,.97);color:#2b3044;border:1.5px solid #efe3c8;font-weight:900;font-size:15px;box-shadow:0 6px 18px rgba(60,40,10,.18);pointer-events:none;white-space:nowrap;animation:dmIn .3s cubic-bezier(.3,1.4,.5,1) both}
.dmfloat{position:fixed;z-index:86;pointer-events:none;transform:translate(-50%,-50%);font:900 26px/1 "Fredoka","Zen Maru Gothic",system-ui,sans-serif;color:#fff6c8;text-shadow:0 2px 0 #b5741a,0 0 14px rgba(255,190,60,.9),0 4px 10px rgba(0,0,0,.35);animation:dmUp 1.5s ease-out both}
.dmbub{position:fixed;z-index:86;pointer-events:none;transform:translate(-50%,-100%);padding:6px 14px;border-radius:14px;background:#fffdf6;color:#2b3044;font-weight:900;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.2);animation:dmIn .3s cubic-bezier(.3,1.4,.5,1) both}
.dmbub:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fffdf6}
.dmsum{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:88;min-width:min(420px,92vw);max-width:94vw;padding:18px 20px 16px;border-radius:22px;background:rgba(255,253,246,.97);color:#2b3044;box-shadow:0 14px 40px rgba(40,30,10,.35);border:2px solid #efe3c8;animation:dmIn .35s cubic-bezier(.3,1.4,.5,1) both;font-weight:700}
.dmsum h4{margin:0 0 4px;font-size:19px;text-align:center}.dmsum .why{text-align:center;font-size:14px;opacity:.75;margin-bottom:10px}
.dmsum table{width:100%;border-collapse:collapse;font-size:15px}.dmsum td,.dmsum th{padding:6px 8px;text-align:center;white-space:nowrap}.dmsum th{font-size:12px;opacity:.65;font-weight:800}
.hud .dmclk{font-size:12px;font-weight:800;color:#c2410c;margin-inline-start:4px}.dmsum td:first-child,.dmsum th:first-child{text-align:start}.dmsum tr.me td{background:#fff3cf}.dmsum tr.win td{color:#0f7a4c}.dmsum .gain{font-weight:900}
.dmsum .acts{display:flex;justify-content:center;margin-top:12px}.dmsum .acts button{min-width:200px}
@keyframes dmIn{from{transform:translate(-50%,-40%) scale(.7);opacity:0}}@keyframes dmUp{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-210%) scale(1)}}
.dmtoast{animation-name:dmInT}@keyframes dmInT{from{transform:translateX(-50%) translateY(-8px) scale(.85);opacity:0}}
@media (max-width:600px){.hud .dmp{padding:4px 8px;font-size:12px;gap:4px}.hud .dmp b{font-size:13px}.hud .dmp .nm{display:none}.hud .dmm{display:none}.hud .dmb{padding:6px 10px;font-size:13px}.dmsum table{font-size:14px}.dmfloat{font-size:22px}}`;

  // a part whose files load on demand (atlas/lazy.js group): the table's api is a stand-in until they have run
  function deferred(group, run) {
    let inner = null, gone = false;
    const base = { human: 0, noUndo: true, noHint: true, canUndo: () => false, canHint: () => false, canResign: () => false, snap: () => inner && inner.snap ? inner.snap() : null, canSave: () => !!(inner && inner.canSave && inner.canSave()), hint: () => Promise.resolve(false), undo() {}, resign() {}, timeout() {}, stop() { gone = true; if (inner && inner.stop) inner.stop(); } };
    (window.AtlasLazy ? AtlasLazy.need(group) : Promise.resolve()).then(() => { if (!gone) inner = run(); });
    return new Proxy(base, { get: (t, k) => (k === 'stop' ? t.stop : inner && k in inner ? inner[k] : t[k]) });
  }
  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, D = window.DominoEngine, AI = window.DominoAI, LY = window.DominoLayout, X = T3.domino, lang = ctx.lang;
    const t = (k, v) => tx(lang, k, v);
    const AD = window.Atlas3D.domino;
    const OL = ctx.mode === 'online' && ctx.online && window.DominoNet ? ctx.online : null;   // (online: the match, atlas/online3d.js)
    const mode = OL ? 'online' : ctx.mode === 'rated' ? 'rated' : ctx.mode === 'puzzle' ? 'puzzle' : 'ai';
    const PZ = mode === 'puzzle' && window.DominoPuzzles ? DominoPuzzles.get(AD.pending || AD.lastPend) : null; AD.lastPend = AD.pending || AD.lastPend; AD.pending = null;
    let sz = SIZES.includes(+ctx.size) ? +ctx.size : 22; if (mode === 'rated') sz = 22; if (PZ) sz = PZ.size;
    if (OL) sz = OL.v === 'b100' ? 22 : OL.v === 'f150' ? 32 : 12;
    // メキシカン・トレイン: its own table (atlas/games/domino-mt.js), its files first
    if (Math.floor(sz / 10) === 6 || (PZ && PZ.mex)) {
      if (!window.DominoMT3D) { if (PZ) AD.pending = PZ.id; return deferred('domino-mt', () => start(ctx)); }
      return window.DominoMT3D.start(ctx, { tx, SND, CSS, players: PZ ? PZ.n : sz % 10, PZ: PZ && PZ.mex ? PZ : null });
    }
    const rule = RULE_OF[Math.floor(sz / 10)], n = sz % 10, level = Math.max(1, Math.min(20, +ctx.level || 6));
    const board = T3.MODELS.domino(true); T3.show('domino', board);
    const U = board.userData, Y = U.top, set = X.setNow();
    const W = X.MW + .7, Dd = X.MD + .7;
    const baseFit = () => innerHeight > innerWidth * 1.15 ? { w: W + 1.7, d: Dd + 1.4, y: Y + .2, pitch: 1.12 } : { w: W - .2, d: Dd + .2, y: Y + .2, pitch: 1.06 };
    if (T3.fit) T3.fit(baseFit());
    const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
    // seats round the table: you at the near edge; the next player on your left (clockwise), the Latin partnership game the
    // other way (counter-clockwise: the next player on your right)
    const ccw = rule === 'partner';
    if (PZ && T3.fit) T3.fit(baseFit());
    const SIDES = n === 2 ? ['S', 'N'] : n === 3 ? (ccw ? ['S', 'E', 'W'] : ['S', 'W', 'E']) : (ccw ? ['S', 'E', 'N', 'W'] : ['S', 'W', 'N', 'E']);
    const teams = D.teamsOf(rule, n), paired = teams.length === 4 && teams[0] === teams[2];
    const nameOf = s => OL ? OL.names[s === 0 ? OL.me : 1 - OL.me] : s === 0 ? t('you') : paired && s === 2 ? t('partner') : n === 2 ? t('ai') : t('cpu', { n: s });
    const OT = k => window.Online3D ? Online3D.tr(lang, k) : k;
    const teamName = k => paired ? (k === 0 ? t('teamYou') : t('teamOpp')) : nameOf(k);

    let M = null, G = null, stopped = false, busy = false, over = false, tok = 0, sel = -1, ghosts = [], hintId = -1, lastSnap = null, msg = '';
    const RS = mode === 'ai' && !PZ && !OL && ctx.resume && ctx.resume.M && ctx.resume.M.G ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the match at your turn
    let svM = null;   // the match as it stood when your turn came (what a save keeps)
    const timers = [];
    const later = (f, ms) => { const my = tok; timers.push(setTimeout(() => { if (!stopped && my === tok) f(); }, ms)); };
    const sleep = ms => new Promise(r => later(r, ms));
    // (a tab in the background gets no animation frames: the moves still go on there — online the clock is running)
    const raf = f => (document.hidden ? setTimeout(() => f(performance.now()), 40) : requestAnimationFrame(f));
    const anim = (dur, f, done) => { const t0 = performance.now(), my = tok; (function s(nw) { if (stopped || my !== tok) return; const k = Math.min(1, Math.max(0, (nw - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) raf(s); else if (done) done(); })(t0); };
    const animP = (dur, f) => new Promise(r => anim(dur, f, r));
    const ez = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

    /* ---------- the tiles on the table ---------- */
    const meshes = {};   // id → Group
    const shadowOf = g => { const s = T3.contact(X.TL * .62, .32); s.position.y = .003; s.userData.contact = true; return s; };
    function mesh(id) { if (meshes[id]) return meshes[id]; const g = X.tile(id, set); g.userData.sh = shadowOf(g); board.add(g); meshes[id] = g; return g; }
    function clearTiles() { for (const id in meshes) { const g = meshes[id]; board.remove(g); if (g.userData.sh && g.userData.sh.parent) g.userData.sh.parent.remove(g.userData.sh); delete meshes[id]; } }
    // where each tile should be now (a target pose: position + quaternion)
    const tmp = new TH.Object3D();
    function targetOf(id, where) {
      tmp.position.set(0, 0, 0); tmp.quaternion.identity(); tmp.rotation.set(0, 0, 0);
      if (where.kind === 'lay') X.pose(tmp, where.p);
      else if (where.kind === 'hand') X.handPose(tmp, where.side, where.i, where.m, where.up, where.lift);
      else if (where.kind === 'shown') X.shownPose(tmp, where.side, where.i, where.m);
      else if (where.kind === 'bone') X.bonePose(tmp, where.i, where.m, SIDES);
      return { p: tmp.position.clone(), q: tmp.quaternion.clone() };
    }
    function setPose(g, P) { g.position.copy(P.p); g.quaternion.copy(P.q); }
    let layoutNow = [];
    function layoutPlaces() { layoutNow = G ? LY.place(G, X.AREA) : []; const out = {}; layoutNow.forEach(p => { out[p.id] = p; }); return out; }
    const handOrder = s => G.hands[s].slice().sort((a, b) => s === 0 ? (D.TILES[a][0] - D.TILES[b][0]) || (D.TILES[a][1] - D.TILES[b][1]) : 0);
    let myOrder = [];   // your hand as shown (kept in the order the tiles came, new ones at the right)
    function whereAll(reveal) {
      const W2 = {}, LP = layoutPlaces();
      for (const id in LP) W2[id] = { kind: 'lay', p: LP[id] };
      for (let s = 0; s < n; s++) {
        const h = s === 0 ? myOrder.filter(id => G.hands[0].includes(id)) : G.hands[s];
        h.forEach((id, i) => { W2[id] = reveal ? { kind: 'shown', side: SIDES[s], i, m: h.length } : { kind: 'hand', side: SIDES[s], i, m: h.length, up: s === 0 || (PZ && PZ.open) }; });
      }
      G.bone.forEach((id, i) => { W2[id] = { kind: 'bone', i, m: G.bone.length }; });
      return W2;
    }
    // open hands (puzzles): the others' tiles stand facing you
    function placeAll(reveal) {
      const W2 = whereAll(reveal);
      for (const id in W2) { const g = mesh(+id); setPose(g, targetOf(+id, W2[id])); faceFix(g, W2[id]); }
      for (const id in meshes) if (!W2[id]) { const g = meshes[id]; board.remove(g); if (g.userData.sh && g.userData.sh.parent) g.userData.sh.parent.remove(g.userData.sh); delete meshes[id]; }
      shadows(); if (T3.kick) T3.kick(200);
    }
    // open hands (puzzles): the opponents' standing tiles turn to face you
    function faceFix(g, w) { if (PZ && PZ.open && w.kind === 'hand' && w.side !== 'S') { const [dx, dz] = X.SIDE[w.side]; X.orient(g, [0, 1, 0], [-dx, 0, -dz]); } }
    function shadows() { for (const id in meshes) { const g = meshes[id], s = g.userData.sh; if (!s.parent) board.add(s); s.position.set(g.position.x, Y + .002, g.position.z); s.visible = g.position.y < Y + .25; } }
    // move every tile that is not where it should be (a short glide; the played tile has its own flight)
    async function settleAll(dur, skip) {
      const W2 = whereAll(false), mv = [];
      for (const id in W2) { if (skip && skip.has(+id)) continue; const g = mesh(+id), P = targetOf(+id, W2[id]); if (g.position.distanceTo(P.p) > .002 || g.quaternion.angleTo(P.q) > .002) mv.push([g, g.position.clone(), g.quaternion.clone(), P, W2[id]]); }
      if (!mv.length) return;
      await animP(dur || 240, k => { const e = ez(k); mv.forEach(([g, p0, q0, P]) => { g.position.lerpVectors(p0, P.p, e); g.quaternion.slerpQuaternions(q0, P.q, e); }); shadows(); });
      mv.forEach(([g, , , P, w]) => { setPose(g, P); faceFix(g, w); }); shadows();
    }
    // the flight of a played tile: lift from where it is, an arc to its place, turning flat, then the landing (a click and a
    // small bounce); the shadow grows sharper as it comes down
    async function fly(id, place, who) {
      const g = mesh(id), p0 = g.position.clone(), q0 = g.quaternion.clone(), P = targetOf(id, { kind: 'lay', p: place });
      const d = p0.distanceTo(P.p), dur = Math.min(620, 340 + d * 26), top = .55 + d * .06;
      SND.lift();
      const s = g.userData.sh; if (!s.parent) board.add(s);
      await animP(dur, k => {
        const e = ez(k), h = Math.sin(Math.PI * Math.min(1, k * 1.05)) * top;
        g.position.lerpVectors(p0, P.p, e); g.position.y += h * (1 - k * .15);
        g.quaternion.slerpQuaternions(q0, P.q, Math.min(1, e * 1.25));
        s.position.set(g.position.x, Y + .002, g.position.z); s.visible = true; s.material.opacity = .14 + .2 * (1 - h / Math.max(.01, top)); s.scale.setScalar(1 + h * .5);
      });
      if (stopped) return;
      setPose(g, P); s.scale.setScalar(1); s.material.opacity = .32; SND.click(who === 0 ? 1 : .85);
      // the bounce: a tiny hop and a settle (the tile rocks on its edge for a moment)
      const ax = new TH.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize();
      await animP(150, k => { const b = Math.sin(k * Math.PI) * .028 * (1 - k); g.position.y = P.p.y + b; g.quaternion.copy(P.q).multiply(new TH.Quaternion().setFromAxisAngle(ax, Math.sin(k * Math.PI * 2) * .035 * (1 - k))); });
      setPose(g, P); shadows();
    }

    /* ---------- the HUD, messages ---------- */
    let toastEl = null, toastT = 0;
    function toast(m, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'dmtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || 1700); }
    const floats = [];
    function floatAt(x, z, text, cls) { const p = T3.project(x, z, Y + .3), el = document.createElement('div'); el.className = cls || 'dmfloat'; el.textContent = text; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; document.body.appendChild(el); floats.push(el); setTimeout(() => { el.remove(); const i = floats.indexOf(el); if (i >= 0) floats.splice(i, 1); }, cls ? 1400 : 1600); }
    function seatXZ(s) { const sd = SIDES[s], [dx, dz] = X.SIDE[sd]; return sd === 'S' ? [0, X.MD / 2 - .9] : sd === 'N' ? [0, -X.MD / 2 + 1.05] : [dx * (X.MW / 2 - 1.0), X.AREA_Z]; }
    function bubble(s, text) { const [x, z] = seatXZ(s); floatAt(x, z, text, 'dmbub'); }
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function hud() {
      if (!M) return;
      const sc = M.score.map((x, i) => x + (G && !G.settled ? G.pts[i] : 0));
      const olw0 = OL && NETD && !over ? NETD.waitingFor() : -1;   // (online: the clock of the one to act, beside its score — phones too)
      const pill = k => `<span class="dmp${G && !G.over && teams[G.turn] === k ? ' on' : ''}">${OL && OL.av && !paired ? `<em class="pav">${OL.av(k === 0 ? OL.me : 1 - OL.me, 22)}</em>` : ''}<span class="nm">${esc(teamName(k))}</span><b>${sc[k]}</b>${olw0 === k ? `<small class="dmclk">⏱${Math.ceil(OL.left() / 1000)}</small>` : ''}</span>`;
      const olc = '';
      const mid = `<span class="dmm">${esc(PZ ? PZ.title(lang) + ' · ' + PZ.leftText(lang) : t('hud.target', { n: M.target }) + ' · ' + t('hud.hand', { n: M.hand }) + (D.RULES[rule].draw ? ' · ' + t('hud.bone', { n: G ? G.bone.length : 0 }) : '') + olc)}</span>`;
      const drawB = G && !G.over && G.turn === 0 && !busy && (!OL || NETD.myTurn()) && D.legal(G).some(m => m.t === 'draw') ? `<button type="button" class="btn dmb" data-dm="draw">${esc(t('btn.draw'))}</button>` : '';
      const k = M.score.length, half = Math.ceil(k / 2), ids = [...Array(k).keys()];
      ctx.hud(`<span class="dmhud">${ids.slice(0, half).map(pill).join('')}${mid}${drawB}${ids.slice(half).map(pill).join('')}</span>`);
      if (ctx.onTurn) ctx.onTurn(G && !G.over ? (teams[G.turn] === 0 ? 0 : 1) : -1, { human: G && !G.over && G.turn === 0, ply: G ? G.log.length : 0 });
    }
    function say(m) { msg = m; if (m) toast(m, 1900); }

    /* ---------- marks: your playable tiles glow, the ghosts show where the chosen one can go ---------- */
    const glowM = new TH.MeshBasicMaterial({ color: 0x3df59a, transparent: true, opacity: .55, depthWrite: false, toneMapped: false });
    const hintM = new TH.MeshBasicMaterial({ color: 0xff3d7f, transparent: true, opacity: .6, depthWrite: false, toneMapped: false });
    const selM = new TH.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: .7, depthWrite: false, toneMapped: false });
    const ringGeo = (() => { const s = new TH.Shape(), w = X.TL / 2 + .055, d = X.TW / 2 + .055, r = .1; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
      const h = new TH.Path(), iw = X.TL / 2 + .012, id = X.TW / 2 + .012; h.moveTo(-iw, -id); h.lineTo(-iw, id); h.lineTo(iw, id); h.lineTo(iw, -id); h.closePath(); s.holes.push(h); const g = new TH.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2); return g; })();
    let pulse = 0, pulseOn = false;
    const rings = [];
    function clearMarks() { rings.splice(0).forEach(r => { if (r.parent) r.parent.remove(r); }); ghosts.forEach(g => board.remove(g)); ghosts = []; if (T3.kick) T3.kick(100); }
    function ringOn(g, m, keep) { const r = new TH.Mesh(ringGeo, m); r.position.y = X.TH + .004; r.renderOrder = 4; g.add(r); if (!keep) rings.push(r); return r; }
    function myPlays() { return G && !G.over && G.turn === 0 ? D.legal(G).filter(m => m.t === 'play') : []; }
    function showMarks() {
      clearMarks(); if (busy || over || !G || G.over || G.turn !== 0) { pulseOn = false; return; }
      const P = myPlays(), ids = [...new Set(P.map(m => m.id))];
      ids.forEach(id => ringOn(mesh(id), id === sel ? selM : id === hintId ? hintM : glowM));
      if (sel >= 0) P.filter(m => m.id === sel).forEach(m => ghostFor(m));
      pulseOn = true; tickPulse();
    }
    function tickPulse() { if (!pulseOn || stopped) return; pulse++; const k = .42 + .3 * Math.sin(performance.now() / 260); glowM.opacity = k; hintM.opacity = k + .1; ghosts.forEach(g => g.traverse(o => { if (o.material && o.material.userData && o.material.userData.ghost) o.material.opacity = .45 + .25 * Math.sin(performance.now() / 260); })); if (T3.kick) T3.kick(80); setTimeout(() => requestAnimationFrame(tickPulse), 70); }
    // a ghost: the tile as it would lie after the move (a translucent copy in green)
    const ghostMat = new TH.MeshBasicMaterial({ color: 0x3df59a, transparent: true, opacity: .55, depthWrite: false, toneMapped: false }); ghostMat.userData.ghost = true;
    function ghostFor(m) {
      const G2 = D.clone(G); G2.hands = G2.hands.map(h => h.slice()); G2.log = G.log.slice(); D.apply(G2, m);
      const P = LY.place(G2, X.AREA).find(p => p.id === m.id); if (!P) return;
      const g = new TH.Group(), b = new TH.Mesh(new TH.BoxGeometry(X.TL, X.TH * .5, X.TW), ghostMat); b.position.y = X.TH * .25; g.add(b);
      const r = new TH.Mesh(ringGeo, ghostMat); r.position.y = X.TH * .5 + .003; g.add(r);
      X.pose(g, P); g.userData.move = m; board.add(g); ghosts.push(g);
    }

    /* ---------- input ---------- */
    function screenHit(e, objs, rad) {
      const cx = e.clientX, cy = e.clientY; let best = null;
      for (const o of objs) { const p = T3.project(o.position.x, o.position.z, o.position.y); const d = Math.hypot(p.x - cx, p.y - cy); if (d < rad && (!best || d < best.d)) best = { o, d }; }
      return best && best.o;
    }
    const pxPerTile = () => { const a = T3.project(0, 0, Y), b = T3.project(X.TL, 0, Y); return Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)); };
    function onClick(e) {
      if (stopped || (T3.wasDrag && T3.wasDrag()) || busy || over || !G || G.over || G.turn !== 0 || (OL && !NETD.myTurn())) return;
      const L = D.legal(G);
      if (L[0].t === 'draw') { doDraw(); return; }
      if (L.some(m => m.t === 'draw')) { const bone = G.bone.map(id => meshes[id]).filter(Boolean); if (screenHit(e, bone, pxPerTile() * 1.1)) { doDraw(); return; } }   // (the free draw: tap the boneyard itself)
      const px = pxPerTile();
      if (ghosts.length) { const gh = screenHit(e, ghosts, px * .75); if (gh) { commit(gh.userData.move); return; } }
      const mine = G.hands[0].map(id => meshes[id]).filter(Boolean);
      const hit = screenHit(e, mine, px * .55);
      if (!hit) { if (sel >= 0) { sel = -1; showMarks(); } return; }
      const id = hit.userData.id, P = L.filter(m => m.t === 'play' && m.id === id);
      if (!P.length) { toast(t('st.your')); return; }
      if (P.length === 1) { commit(P[0]); return; }
      sel = id; SND.lift(); showMarks(); say(t('st.yourPick'));
    }
    function onHud(e) { const b = e.target.closest && e.target.closest('[data-dm]'); if (!b || stopped) return; e.stopPropagation(); if (b.dataset.dm === 'draw') doDraw(); else if (b.dataset.dm === 'next') nextHand(); }
    ctx.el.addEventListener('click', onClick); document.addEventListener('click', onHud, true);
    const onKey = e => { if (stopped || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; if ((e.key === ' ' || e.key === 'Enter') && sumEl) { e.preventDefault(); nextHand(); } else if (e.key === 'd' && G && G.turn === 0 && D.legal(G).some(m => m.t === 'draw')) doDraw(); };
    document.addEventListener('keydown', onKey);

    /* ---------- the game ---------- */
    function newMatch() {
      if (OL) { M = NETD.M; return; }
      M = D.newMatch({ rule, players: n, target: PZ ? 999 : undefined, free: isFree(sz) });
      if (PZ) { M.hand = 1; }
    }
    async function deal() {
      tok++; clearMarks(); clearTiles(); hideSum();
      if (PZ) { G = PZ.setup(D, M); } else if (OL) { M = NETD.M; G = NETD.G; } else G = D.newHand(M, Math.random);
      myOrder = handOrder(0);
      // the deal: the tiles start face down in a heap in the middle and slide out to the hands
      const W2 = whereAll(false), heap = {};
      for (const id in W2) { const g = mesh(+id); g.position.set((Math.random() - .5) * 3, Y + X.TH, X.AREA_Z + (Math.random() - .5) * 2); X.orient(g, [Math.cos(+id * 2.1), 0, Math.sin(+id * 2.1)], [0, -1, 0]); heap[id] = { p0: g.position.clone(), q0: g.quaternion.clone(), P: targetOf(+id, W2[id]), w: W2[id] }; }
      shadows(); SND.shuffle(); hud();
      await animP(380, k => { for (const id in heap) { const g = meshes[id], a = +id * 1.7 + k * 6; g.position.x = heap[id].p0.x + Math.cos(a) * .12 * Math.sin(k * Math.PI); g.position.z = heap[id].p0.z + Math.sin(a) * .12 * Math.sin(k * Math.PI); } shadows(); });
      const ids = Object.keys(heap);
      await animP(560, k => { ids.forEach((id, j) => { const q = Math.min(1, Math.max(0, k * 1.6 - j / ids.length * .6)), e = ez(q), h = heap[id], g = meshes[id]; g.position.lerpVectors(h.p0, h.P.p, e); g.position.y += Math.sin(q * Math.PI) * .35; g.quaternion.slerpQuaternions(h.q0, h.P.q, e); }); shadows(); });
      for (const id in heap) { setPose(meshes[id], heap[id].P); faceFix(meshes[id], heap[id].w); }
      shadows(); SND.slide();
      if (stopped) return;
      if (PZ) say(PZ.goalText(lang));
      else if (G.forced >= 0 && G.first) say(rule === 'partner' ? t('st.lead66', { p: nameOf(G.turn) }) : t('st.lead', { p: nameOf(G.turn) }));
      else say(t('st.lead', { p: nameOf(G.turn) }));
      await sleep(PZ ? 500 : 700);
      next();
    }
    function next() {
      if (stopped || over) return;
      busy = false; sel = -1; hintId = -1; hud();
      if (OL) {   // online: the hand's end waits for the keys (the 'truth' event); the other's moves come from the record
        if (G.over || M.over || G.turn !== 0 || !NETD.myTurn()) { clearMarks(); hud(); return; }
      }
      if (G.over) { endHand(); return; }
      if (PZ && PZ.done && PZ.done(G)) { endHand(); return; }
      const L = D.legal(G);
      if (G.turn === 0) {
        if (L[0].t === 'pass') { busy = true; SND.knock(); bubble(0, t('st.pass')); later(() => commit(L[0]), 700); return; }
        if (L[0].t === 'draw') { say(t('st.draw')); showMarks(); hud(); return; }
        if (mode === 'ai' && !PZ) svM = D.cloneMatch(M);   // (途中セーブ: your turn — the match as it stands)
        SND.turn(); showMarks(); if (!msg || G.log.length) say(''); hud(); return;
      }
      // a computer player
      busy = true; clearMarks(); hud();
      if (L[0].t === 'pass') { later(() => { SND.knock(); bubble(G.turn, t('st.pass')); later(() => commit(L[0]), 520); }, 380); return; }
      later(() => {
        if (L[0].t === 'draw') { commit(L[0]); return; }
        const lv = PZ ? 20 : (paired && G.turn === 2 ? Math.max(level, 12) : level);
        if (PZ) { commit(PZ.reply(D, AI, G)); return; }
        const g0 = G, h0 = G.log.length;
        (AI.chooseAsync ? AI.chooseAsync(G, lv, { budget: 700 }) : Promise.resolve(AI.choose(G, lv, Math.random, { budget: 700 }))).then(m => { if (!stopped && !over && G === g0 && G.log.length === h0) commit(m); });
      }, 260 + Math.random() * 220);
    }
    async function doDraw() { if (busy || !G || G.turn !== 0) return; const d = D.legal(G).find(m => m.t === 'draw'); if (!d) return; commit(d); }
    async function commit(m, ev) {
      if (stopped || over) return;
      busy = true; clearMarks(); pulseOn = false;
      if (OL && !ev) {   // online: my move goes to the record; it is played here when it comes back (the 'move' event)
        olSending = true; const ok = await NETD.send(m).catch(() => false); olSending = false;
        if (!ok && !stopped) { toast(OT('moveFail')); busy = false; olPump(); next(); }
        return;
      }
      const s = ev ? ev.s : G.turn;
      if (s === 0 && m.t === 'play' && !PZ && !OL) lastSnap = D.cloneMatch(M);
      const before = G.hands[s].length;
      const r = ev ? ev.r : D.apply(G, m);
      if (m.t === 'draw') {
        if (s === 0) myOrder.push(r.drew);
        SND.draw(); const id = r.drew, g = mesh(id);
        await settleAll(260); if (stopped) return;
        void g; void before;
        hud(); if (!OL) later(next, s === 0 ? 120 : 200); return;
      }
      if (m.t === 'pass') { bubble(s, t('st.pass')); SND.knock(); if (PZ && PZ.after) PZ.after(G, m); hud(); if (OL) await sleep(380); else later(next, 380); return; }
      const P = layoutPlaces()[m.id];
      await Promise.all([fly(m.id, P, s), sleep(90).then(() => settleAll(300, new Set([m.id])))]);
      if (stopped) return;
      if (r.scored) {   // All Fives: the ends glow and the points float up
        SND.score(r.scored); const e = LY.place(G, X.AREA).ends || []; let cx = 0, cz = 0; e.forEach(q => { cx += q.x / e.length; cz += q.y / e.length; });
        floatAt(cx * X.U, X.AREA_Z + cz * X.U, '+' + r.scored); toast(t('st.scored', { p: nameOf(s), n: r.scored }));
        endGlow();
      }
      if (PZ && PZ.after) PZ.after(G, m);
      if (OL) { hud(); await sleep(r.scored ? 420 : 120); return; }   // (online: the match is settled by DominoNet)
      D.settle(M);
      hud();
      if (M.over && !G.res) { finishMatch(); return; }
      later(next, r.scored ? 520 : 180);
    }
    // the open ends light up for a moment (a score)
    function endGlow() {
      const tiles = (G.arms || []).map(A => A[A.length - 1]).filter(Boolean).map(x => meshes[x.id]).concat(G.root && !G.arms[0].length ? [meshes[G.root.id]] : []).filter(Boolean);
      const rs = tiles.map(g => ringOn(g, new TH.MeshBasicMaterial({ color: 0xffd35c, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }), true));
      anim(900, k => rs.forEach(r => { r.material.opacity = .9 * (1 - k); r.scale.setScalar(1 + k * .25); }), () => rs.forEach(r => { if (r.parent) r.parent.remove(r); r.material.dispose(); }));
    }

    /* ---------- the end of a hand ---------- */
    let sumEl = null;
    function hideSum() { if (sumEl) { sumEl.remove(); sumEl = null; } }
    async function endHand() {
      busy = true; clearMarks();
      if (OL) { M = NETD.M; G = NETD.G; await settleAll(220); if (stopped) return; }   // (online: the true hand, after the keys)
      const res = G.res || {}; D.settle(M);
      if (PZ) { finishPuzzle(); return; }
      // every hand laid down face up in front of its owner, the pips counted
      if (res.blocked) { toast(t('st.block')); SND.knock(); } else if (res.out >= 0) toast(t('st.domino', { p: nameOf(res.out) }));
      await sleep(600); if (stopped) return;
      const W2 = whereAll(true), mv = [];
      for (const id in W2) if (W2[id].kind === 'shown') { const g = mesh(+id); mv.push([g, g.position.clone(), g.quaternion.clone(), targetOf(+id, W2[id])]); }
      SND.slide();
      await animP(420, k => { const e = ez(k); mv.forEach(([g, p0, q0, P]) => { g.position.lerpVectors(p0, P.p, e); g.position.y += Math.sin(k * Math.PI) * .25; g.quaternion.slerpQuaternions(q0, P.q, e); }); shadows(); });
      mv.forEach(([g, , , P]) => setPose(g, P)); shadows();
      for (let s = 0; s < n; s++) if (G.hands[s].length) { const [x, z] = seatXZ(s); later(() => { SND.count(); floatAt(x, z, D.sumPips(G.hands[s]) + ' ' + t('pips'), 'dmbub'); }, 120 + s * 260); }
      await sleep(400 + n * 260); if (stopped) return;
      showSum(res);
    }
    function showSum(res) {
      hideSum();
      if (mode === 'ai' && !PZ && !M.over) svM = D.cloneMatch(M);   // (途中セーブ: between hands — 続きから shows this summary again)
      const k = M.score.length, rows = [];
      for (let i = 0; i < k; i++) rows.push(`<tr class="${i === 0 ? 'me' : ''}${res.win === i ? ' win' : ''}"><td>${esc(teamName(i))}</td><td>${res.teamPips ? res.teamPips[i] : '-'}</td><td class="gain">${G.pts[i] ? '+' + G.pts[i] : '0'}</td><td><b>${M.score[i]}</b></td></tr>`);
      const why = res.win >= 0 ? t('st.handWin', { p: teamName(res.win), n: res.pts }) : t('st.handTie');
      sumEl = document.createElement('div'); sumEl.className = 'dmsum';
      sumEl.innerHTML = `<h4>${esc(t('sum.title'))} · ${esc(res.blocked ? t('sum.blocked') : t('sum.out'))}</h4><div class="why">${esc(why)}</div><table><tr><th></th><th>${esc(t('sum.pips'))}</th><th>${esc(t('sum.gain'))}</th><th>${esc(t('sum.total'))} / ${M.target}</th></tr>${rows.join('')}</table><div class="acts"><button type="button" class="btn" data-dm="next">${esc(M.over ? '▶' : t('btn.next'))}</button></div>`;
      document.body.appendChild(sumEl);
      hud();
    }
    async function nextHand() {
      if (!sumEl) return; hideSum();
      if (OL) return;   // (online: the next hand is the record's — the waiting deal goes on, or the end)
      if (M.over) { finishMatch(); return; }
      await deal();
    }
    function finishMatch(resign) {
      if (OL) { if (resign) OL.resign(); return; }   // (online: the record's end, olFinish)
      if (over) return; over = true; busy = true; clearMarks(); hideSum(); hud();
      const win = !resign && M.winner === 0, line = M.score.map((x, i) => teamName(i) + ' ' + x).join(' · ');
      if (ctx.onTurn) ctx.onTurn(-1);
      setTimeout(() => { if (!stopped) ctx.onEnd({ win, draw: false, level, score: line }); }, resign ? 50 : 600);
    }
    function finishPuzzle() {
      over = true; busy = true; hud();
      const r = PZ.result(G);
      setTimeout(() => { if (!stopped) ctx.onEnd(r); }, 700);
    }

    /* ---------- online (atlas/online3d.js + ../card/domino/mpgame.js) ---------- */
    let NETD = null, olSending = false, olBusy = false, olAgain = false, olT = 0;
    const olWaitSum = () => new Promise(r => { if (!sumEl) return r(); const t0 = Date.now(); const iv = setInterval(() => { if (!sumEl || stopped || Date.now() - t0 > 9000) { clearInterval(iv); hideSum(); r(); } }, 200); });
    if (OL) {
      const N3 = OL.net, gid = OL.gid, KS = 'dmol:' + gid + ':';
      NETD = DominoNet.create({ v: OL.v, me: OL.me, uids: [OL.g.b, OL.g.w],
        io: {
          tokens: () => String((OL.g && OL.g.moves) || '').split(';').filter(Boolean),
          slot: i => N3.slot(gid, i),
          async write(i, data, tk, nt, end) {
            try {
              if (data) { const cur = await N3.slot(gid, i); if (!cur) await N3.slotPut(gid, i, JSON.stringify(data)); }
              return await N3.act(gid, i, tk + ';', JSON.stringify({ h: NETD.hand, sc: NETD.M.score }), nt, end);
            } catch (e) { console.warn(e); return false; }
          },
        },
        keys: { get: h => { try { return JSON.parse(localStorage.getItem(KS + h) || 'null'); } catch (e) { return null; } }, set: (h, k) => { try { localStorage.setItem(KS + h, JSON.stringify(k)); } catch (e) {} } } });
    }
    let olStage = '';
    async function olEvent(ev) {
      olStage = ev.type + ':start';
      if (ev.type === 'cheat') { toast(OT('illegal'), 3000); SND.knock(); console.warn('[domino online]', ev.why); OL.dispute(); return; }
      if (ev.type === 'hand') { await olWaitSum(); if (stopped) return; await deal(); return; }
      if (ev.type === 'move') { await commit(ev.m, ev); olStage = 'move:done'; return; }
      if (ev.type === 'truth') { await endHand(); return; }
    }
    // every change of the record: its new tokens one after another (animated), my own messages written by DominoNet
    async function olPump() {
      if (!OL || stopped) return;
      if (olBusy) { olAgain = true; return; }
      olBusy = true;
      try {
        do { olAgain = false; for (;;) { if (stopped) return; const ev = await NETD.step(); if (!ev) break; if (ev.type !== 'none') await olEvent(ev); } } while (olAgain && !stopped);
      } finally { olBusy = false; }
      if (stopped) return;
      if (OL.g.status !== 'play') { olFinish(); return; }
      if (G && !olSending) next(); else hud();
    }
    function olFinish() {
      const R = OL.result(); if (over || !R) return;
      if (sumEl) { olWaitSum().then(olFinish); return; }
      over = true; busy = true; clearMarks(); hideSum(); clearInterval(olT); if (ctx.onTurn) ctx.onTurn(-1);
      const why = R.why, reason = why === 'resign' ? (R.mine ? 'youResigned' : 'oppResigned') : why === 'timeout' ? (R.mine ? 'youTimeout' : 'oppTimeout') : why === 'abandon' ? (R.mine ? 'youAbandon' : 'oppAbandon') : why === 'bad' ? 'illegal' : '';
      const own = why === 'board' && M && M.over ? (M.winner === 0 ? 1 : 0) : why === 'board' ? null : undefined;   // (my own view of a match that ended on the board)
      const rt = OL.finish(own);
      Promise.resolve(rt).then(() => { try { OL.net.slotsClear(OL.gid).catch(() => {}); for (let h = 0; h < 60; h++) localStorage.removeItem('dmol:' + OL.gid + ':' + h); } catch (e) {} });
      hud(); say(R.s === 1 ? '🏆' : '');
      const line = M ? M.score.map((x, i) => teamName(i) + ' ' + x).join(' · ') : '';
      later(() => ctx.onEnd({ online: true, win: R.s === 1, draw: R.s === .5, level: 0, score: line, why: reason ? OT(reason) : '', rt, rated: OL.rated, opp: OL.names[1 - OL.me], side: OL.me }), why === 'board' ? 900 : 350);
    }
    async function olBoot() {   // a new game or a resumed one: the record so far at once (no animation), then live
      busy = true; if (T3.live) T3.live(true);   // (online: the table keeps drawing while the window is behind)
      for (;;) { const ev = await NETD.step(); if (!ev) break; if (ev.type === 'cheat') { olEvent(ev); break; } }
      if (stopped) return;
      M = NETD.M; G = NETD.G;
      if (G) { myOrder = handOrder(0); placeAll(false); }
      busy = false; hud();
      OL.on(() => { olPump(); if (!over) hud(); });
      olT = setInterval(() => { if (!stopped && !over) hud(); }, 500);
      olPump();
    }

    /* ---------- start ---------- */
    newMatch();
    if (RS) { M = D.cloneMatch(RS.M); G = M.G; myOrder = handOrder(0); placeAll(false); later(next, 500); }   // (続きから: the saved match, your turn)
    else if (OL) olBoot(); else deal();

    const api = {
      human: 0,
      noUndo: mode === 'rated' || !!PZ ? false : false,
      canUndo: () => mode === 'ai' && !busy && !over && !!lastSnap && G && G.turn === 0,
      undo() { if (!api.canUndo()) return; tok++; M = D.cloneMatch(lastSnap); G = M.G; lastSnap = null; myOrder = handOrder(0); placeAll(false); hideSum(); busy = false; next(); },
      canHint: () => mode !== 'rated' && !OL && !busy && !over && G && G.turn === 0 && myPlays().length > 1,
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const g0 = G, h0 = G.log.length; return (PZ ? Promise.resolve(PZ.hint(D, AI, G)) : AI.rankAsync ? AI.rankAsync(G, { n: 60, budget: 900 }) : Promise.resolve(AI.rank(G, { n: 60, budget: 900 }))).then(R => { if (G !== g0 || G.log.length !== h0) return false; const b = R[0] && R[0].m; if (b) { hintId = b.id; sel = b.id; showMarks(); toast(t('hint.best')); } return true; });
      },
      canResign: () => !stopped && !over && !PZ && (!!G || !!OL),
      canSave: () => !stopped && !over && !!svM,   // 途中セーブ: the match at your last turn
      snap: () => stopped || over || !svM || mode !== 'ai' || PZ ? null : JSON.parse(JSON.stringify({ M: svM })),
      resign() { finishMatch(true); },
      timeout() { if (!OL) finishMatch(true); },
      stop() {
        if (OL) { if (!over && OL.g && OL.g.status === 'play') OL.resign(); OL.stop(); clearInterval(olT); if (T3.live) T3.live(false); }   // (leaving a game in progress = resigning it)
        stopped = true; tok++; pulseOn = false; timers.forEach(clearTimeout);
        ctx.el.removeEventListener('click', onClick); document.removeEventListener('click', onHud, true); document.removeEventListener('keydown', onKey);
        css.remove(); hideSum(); if (toastEl) toastEl.remove(); floats.forEach(f => f.remove());
        [glowM, hintM, selM, ghostMat].forEach(m => m.dispose()); ringGeo.dispose();
      },
      _debug: { ol: () => NETD, M: () => M, G: () => G, net: () => NETD && { st: olStage, ob: olBusy, hidden: document.hidden, phase: NETD.phase, hand: NETD.hand, my: NETD.myTurn(), wait: NETD.waitingFor(), busy, over, cheat: NETD.cheat }, commit: m => commit(m), legal: () => D.legal(G), meshes, project: id => { const g = meshes[id]; return g && T3.project(g.position.x, g.position.z, g.position.y); }, ghosts: () => ghosts.map(g => T3.project(g.position.x, g.position.z, g.position.y)), busy: () => busy },
    };
    if (mode === 'rated' || PZ || OL) { api.noHint = mode === 'rated' || !!OL; api.noUndo = true; }
    window.__dominoTable = api;
    return api;
  }

  // the card's パズル tab (atlas/app.js #bvPz): the list (a sheet of its own) and today's puzzle; a click sets pending and starts
  const PZT = (lang, k, v) => window.DominoPuzzles ? DominoPuzzles.tx(lang, k, v) : k;
  function dailyHtml(lang) {
    const P = window.DominoPuzzles; if (!P) return '';
    const o = P.load(), n = P.all().filter(p => o[p.id] > 0).length, N = P.all().length, d = P.dread(), id = P.dailyId(), dp = P.byId(id);
    return `<button type="button" class="mxb" data-hbbook="1"><i>▦</i>${PZT(lang, 'list')}<small style="margin-inline-start:auto;opacity:.75">${n}/${N}</small></button>`
      + (dp ? `<button type="button" class="mxb pzd${P.dailyDone() ? ' pzok' : ''}" data-daily="${id}"><i>★</i><span>${PZT(lang, 'daily')}</span><small style="margin-inline-start:auto;opacity:.75">${PZT(lang, dp.theme)}${d.streak && d.last ? ' · ' + PZT(lang, 'streak', { n: d.streak }) : ''}</small></button>` : '');
  }
  const dailyNext = () => { const P = window.DominoPuzzles; return P ? (P.dailyDone() ? P.firstOpen() : P.dailyId()) : null; };
  const bookSheet = (lang, go) => { if (window.DominoPuzzles) DominoPuzzles.sheet(lang, go); };
  /* the lessons on the 3D table (atlas/lessons3d.js hands a game with adapter.lessons its own list and run): the same lessons and
     progress as the 2D page (../card/domino/lessons.js DominoLessons), told by the rules course's guide on the same table */
  const MT_LS = ['mtrules', 'mtplan', 'mtdbl', 'mtoff'];   // (= MexLearn.LIST: known before the Mexican Train files load)
  const lessons = {
    list(kind, lang) {
      const DL = window.DominoLessons; if (!DL) return [];
      const mt = (() => { const o = DL.load(); return MT_LS.map(k => ({ key: k, cat: 'mt', catName: tx(lang, 'rule.mexican'), title: tx(lang, k === 'mtrules' ? 'mt.c.title' : 'mt.l.' + k.slice(2) + '.t'), sub: tx(lang, k === 'mtrules' ? 'mt.c.sub' : 'mt.l.' + k.slice(2) + '.d'), st: o[k] && o[k].pass ? 'pass' : o[k] ? 'try' : '' })); })();
      const o = DL.load(), cat = L => L.r === 'fives' ? 'fives' : L.r === 'partner' ? 'pair' : 'base';
      return DL.all().map((L, i) => ({ key: L.id, cat: cat(L), catName: tx(lang, cat(L) === 'base' ? 'rule.block' : cat(L) === 'fives' ? 'rule.fives' : 'rule.partner'), title: tx(lang, 'ls.' + L.id + '.t'), sub: tx(lang, 'ls.' + L.id + '.d'), st: o[L.id] && o[L.id].pass ? 'pass' : o[L.id] ? 'try' : '', tag: String(i + 1) })).concat(mt);
    },
    start(ctx) {
      if (String(ctx.key || '').startsWith('mt') && !(window.MexLearn && window.DominoMT3D)) return deferred('domino-mt', () => lessons.start(ctx));   // (its files first)
      if (String(ctx.key || '').startsWith('mt') && window.MexLearn && window.DominoMT3D) {   // メキシカン・トレイン: its own table in the guided mode
        const GD = MexLearn.guide(ctx.key, ctx.lang, (k, v) => tx(ctx.lang, k, v), ctx.onDone); if (!GD) return null;
        GD.end = () => { if (ctx.onList) ctx.onList('list'); else if (ctx.onExit) ctx.onExit(); };
        if (ctx.key === 'mtrules') GD.endLabel = () => tx(ctx.lang, 'ls.list');
        return window.DominoMT3D.start(ctx, { tx, SND, CSS, players: GD.pages[0].G().n, GUIDE: GD });
      }
      const DL = window.DominoLessons, o = DL.load(), lang = ctx.lang, T = (k, v) => tx(lang, k, v);
      const L = DL.byId(ctx.key) || DL.all().find(x => !(o[x.id] && o[x.id].pass)) || DL.all()[0];
      const probs = [L.warm].concat(L.probs);
      let score = 0, hints = 0, answered = {};
      const pages = probs.map(P => ({ act: 'lesson', open: true, four: L.n === 4, G: () => DL.setup(P).G }));
      pages.push({ last: true, open: true, four: L.n === 4, G: () => DL.setup(probs[probs.length - 1]).G });
      const max = DL.PTS * 5;
      const LS = {
        pages, name: window.AtlasRules && AtlasRules.domino ? (AtlasRules.domino.TXT[lang] || AtlasRules.domino.TXT.en).name : '',
        say(i) {
          if (i === 0) return { say: '<b>' + T('ls.' + L.id + '.t') + '</b> · ' + T('ls.warm') + '<br>' + T('ls.' + L.id + '.c') };
          if (i <= 5) { hints = 0; return { say: T('ls.qn', { i, n: 5 }) + ' — ' + T('ls.q', { i }) }; }
          const pass = score >= max * DL.PASS; DL.saveRes(L.id, score, max); if (ctx.onDone) try { ctx.onDone(); } catch (e) {}
          return { say: pass ? T('ls.passed', { p: score, m: max }) : T('ls.failed', { p: score, m: max, q: max * DL.PASS }) };
        },
        task: () => T('ls.task'),
        judge(i, G, m) {
          const P = probs[i], ok = DL.isAnswer(L, P, G, m), why = DL.reason(L, P, G, m, lang);
          if (ok && i > 0 && !answered[i]) score += Math.max(0, DL.PTS - hints * DL.HINT);
          answered[i] = true;
          return { ok, say: (ok ? '✓ ' + T('ls.ok') : '✕ ' + T('ls.ng')) + ' ' + why, ans: P.ans[0][0] };
        },
        hintLabel: () => T('btn.hint'),
        hint(i, G) { hints++; const P = probs[i]; return hints >= 2 ? { say: DL.hintFor(L, P, G, lang, 2), id: P.ans[0][0] } : { say: DL.hintFor(L, P, G, lang, 1) }; },
        endLabel: () => T('ls.list'),
        end() { if (ctx.onList) ctx.onList('list'); else if (ctx.onExit) ctx.onExit(); },
        again() { score = 0; hints = 0; answered = {}; },
      };
      return window.AtlasRules.domino.start(ctx, LS);
    },
  };
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.domino = { online: { lazy: 'domino-ol', lens: l => [['d100', 12, 100], ['b100', 22, 100], ['f150', 32, 150]].map(([v, z, n]) => [v, tx(l, 'rule.' + RULE_OF[Math.floor(z / 10)]) + ' ' + n]) }, lessons, dailyHtml, dailyNext, bookSheet, mx: true, levels: 20, sides: false, modes: ['ai', 'rated'], table: true, tableModes: ['ai'], sizes: SIZES, size0: 22, kindFirst: true,
    sizeLabel: lang => tx(lang, 'rule.' + 'draw') && ({ ja: 'ルールと人数', en: 'Rules & players', zh: '规则与人数', 'zh-TW': '規則與人數', ko: '규칙과 인원', es: 'Reglas y jugadores', fr: 'Règles et joueurs', pt: 'Regras e jogadores', de: 'Regeln & Spieler', ru: 'Правила и игроки', tr: 'Kurallar ve oyuncular', id: 'Aturan & pemain', hi: 'नियम और खिलाड़ी', ar: 'القواعد واللاعبون' }[lang] || 'Rules & players'),
    sizeName, levelInfo, start, SND, L14, pending: null };
})();
