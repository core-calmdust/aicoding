/* =====================================================================
   立体四目並べ (cube4) on the portal's 3D table — a 3D-only title (no 2D page): the game of the 16 posts (remade 2026-11-30).
   · Rules (../board/cube4/engine.js): a square base with 4×4 posts; in turn each player drops a bead down a post that has room (4 a post);
     the first to get four of their own in a row — on a level, up a post, or slanting across the levels — wins (76 lines).
   · Modes (the card's tabs, as shogi): 対戦 (二人で対戦 = 相手 Lv.0) · レート戦 (atlas/app.js RTG, own record, sides at random) ·
     パズル (N手で勝ち: win within the set number of moves against the best defence — chapters, the puzzle of the day) ·
     レッスン (the guide talks you through lines, blocks, the cell under a threat, double threats, stacked threats, the levels).
   · Reading the board (the first concern): the posts stand wide apart and the turns stop only at angles where every bead shows;
     the mini map at the side draws the four levels flat, turned with the board (the orange corner dot = the same corner on the
     base); the ghost bead shows where a bead would land, threats show as see-through beads with rings; 段ごと lays the four
     levels side by side. Choosing = a post (its whole length is the target); touch: tap shows, a second tap drops.
   · The AI: the engine in a Worker (αβ + gravity-aware threat search), Lv.1–12 (node-limited from Lv.7).
   Rendering on demand (animations kick Table3D).
   ===================================================================== */
(function () {
  'use strict';
  const L14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const VER = '?v=3', BASE = '../board/cube4/';
  const TXo = () => window.CUBE4_TX || { en: {} };
  const tx = (l, k, v) => { const T = TXo(), s = (T[l] && T[l][k] != null ? T[l][k] : T.en[k] != null ? T.en[k] : (T.ja || {})[k]); if (typeof s !== 'string') return s; return v ? s.replace(/\{(\w+)\}/g, (m, q) => v[q] != null ? v[q] : m) : s; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, json: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } } };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayBefore = s => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- sounds (the portal's sound switch) ---------- */
  const SFX = (() => {
    const on = () => ls.get('atlas-sfx') !== '0';
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return document.hidden ? null : C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) {
      const C = on() && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02);
    }
    function noise(dur, vol, f, d = 0) { const C = on() && ac(); if (!C) return; const n = Math.floor(C.sampleRate * dur), b = C.createBuffer(1, n, C.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = C.createBufferSource(), bp = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.4; g.gain.value = vol; s.connect(bp).connect(g).connect(C.destination); s.start(C.currentTime + d); }
    return {
      place: look => { if (look === 'plywood' || look === 'walnut') { noise(.05, .55, look === 'walnut' ? 1100 : 1500); tone(look === 'walnut' ? 420 : 560, 360, .07, .06, 'triangle'); } else if (look === 'neon') { tone(880, 1320, .08, .05, 'sine'); tone(1760, 1760, .06, .025, 'sine', .03); } else if (look === 'candy') { tone(700, 1100, .07, .05, 'sine'); noise(.03, .25, 3000); } else if (look === 'marble') { tone(2400, 2200, .09, .05, 'sine'); noise(.04, .35, 3600); } else { noise(.045, .45, 2600); tone(1900, 1500, .05, .05, 'triangle'); } },
      tap: () => tone(1200, 1500, .04, .035, 'triangle'),
      turn: () => tone(500, 640, .1, .03, 'sine'),
      reach: () => { tone(660, 660, .09, .05, 'triangle'); tone(990, 990, .12, .045, 'triangle', .09); },
      dbl: () => { [660, 880, 1100].forEach((f, i) => tone(f, f, .12, .05, 'triangle', i * .07)); },
      win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .32, .06, 'triangle', i * .11)); tone(2093, 2093, .5, .03, 'sine', .45); },
      lose: () => { [392, 330, 262].forEach((f, i) => tone(f, f * .98, .28, .05, 'triangle', i * .14)); },
      nope: () => tone(300, 220, .09, .05, 'triangle'),
      ok: () => { tone(880, 880, .12, .06, 'triangle'); tone(1320, 1320, .2, .06, 'triangle', .12); },
      blip: () => tone(1500, 1500, .025, .018, 'triangle'),
      whoosh: () => noise(.25, .25, 700),
    };
  })();

  /* ---------- styles ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `
.c4ctl{position:absolute;z-index:3;right:calc(14px + env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px;pointer-events:none}
.c4ctl button{pointer-events:auto;width:52px;height:52px;border-radius:50%;border:0;background:rgba(255,255,255,.94);box-shadow:0 4px 0 rgba(0,0,0,.18),0 8px 18px -8px rgba(0,0,0,.45);display:grid;place-items:center;cursor:pointer;color:#3a2a55;font:800 10.5px/1.05 system-ui,sans-serif;padding:0;-webkit-tap-highlight-color:transparent}
.c4ctl button svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.c4ctl button.on{background:#6a2c91;color:#fff;box-shadow:0 4px 0 #3e1660,0 8px 18px -8px rgba(0,0,0,.45)}
.c4ctl button:active{transform:translateY(2px)}
.c4ctl button i{display:block;font-style:normal;margin-top:1px;white-space:nowrap}
@media (max-width:600px){.c4ctl{right:calc(8px + env(safe-area-inset-right));top:auto;bottom:calc(var(--c4bot,96px) + env(safe-area-inset-bottom));transform:none;flex-direction:column;gap:8px}.c4ctl button{width:46px;height:46px}.c4ctl button svg{width:21px;height:21px}.c4ctl button i{display:none}}
.c4map{position:absolute;z-index:3;left:calc(12px + env(safe-area-inset-left));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:7px;padding:8px 8px 8px 6px;border-radius:14px;background:rgba(255,255,255,.9);box-shadow:0 6px 20px -10px rgba(0,0,0,.5);font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none}
.c4map[hidden]{display:none}
.c4map .lv{display:flex;align-items:center;gap:5px}
.c4map .lv>b{font:900 12px/1 system-ui,sans-serif;color:#6a2c91;width:12px;text-align:center}
.c4map .gd{position:relative;display:grid;grid-template-columns:repeat(4,15px);grid-auto-rows:15px;gap:2px;padding:3px;border-radius:6px;background:#b9aacb}
.c4map .gd>u{position:absolute;width:8px;height:8px;border-radius:50%;background:#ffb020;box-shadow:0 0 0 2px #fff}
.c4map i{display:block;border-radius:50%;background:transparent;box-shadow:inset 0 0 0 1.5px rgba(60,40,90,.28);cursor:pointer;position:relative}
.c4map i.b{box-shadow:inset 0 -2px 0 rgba(0,0,0,.2),0 0 0 1.5px rgba(40,20,10,.6)}
.c4map i.nx{background:radial-gradient(circle,rgba(106,44,145,.45) 0 22%,transparent 26%);box-shadow:inset 0 0 0 1.5px rgba(106,44,145,.5)}
.c4map i.th{background:transparent;box-shadow:inset 0 0 0 3px var(--tc)}
.c4map i.th.now{animation:c4mp 1s ease-in-out infinite}
@keyframes c4mp{50%{transform:scale(1.18)}}
.c4map i.ls::after{content:'';position:absolute;inset:4px;border-radius:50%;background:#ffd23a}
.c4map i.gh{outline:2.5px solid #ffb020;outline-offset:1px}
.c4map i.wn{outline:2.5px solid #ffd23a;outline-offset:1px;animation:c4mp .8s ease-in-out infinite}
@media (max-width:600px){.c4map{left:50%;top:calc(var(--c4top,64px) + env(safe-area-inset-top));transform:translateX(-50%);flex-direction:row;gap:6px;padding:5px 7px}.c4map .lv{flex-direction:column;gap:2px}.c4map .gd{grid-template-columns:repeat(4,11px);grid-auto-rows:11px;gap:1.5px;padding:2px}.c4map .lv>b{font-size:10px}.c4map .gd>u{width:6px;height:6px}.c4map i.th{box-shadow:inset 0 0 0 2px var(--tc)}.c4map i.ls::after{inset:3px}}
.c4tip{position:fixed;z-index:75;transform:translate(-50%,-100%);padding:7px 12px;border-radius:99px;background:#2a1640;color:#fff;font:800 13px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 6px 16px -6px rgba(0,0,0,.6);opacity:0;transition:opacity .15s}
.c4tip.on{opacity:1}.c4tip b{color:#ffd76a;margin-right:6px}
.c4task{white-space:normal!important;height:auto!important;line-height:1.4;display:inline-block;background:#fff3c4!important;color:#7a4a00!important;border:2px solid #f0c24a;animation:c4tk 1.6s ease-in-out infinite}
@keyframes c4tk{50%{box-shadow:0 0 0 5px rgba(240,194,74,.35)}}
.c4toast{position:fixed;left:50%;top:calc(var(--sat,env(safe-area-inset-top)) + 74px);transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:10px 20px;border-radius:99px;background:#2a1640;border:1px solid rgba(220,170,255,.45);color:#fff;font-weight:900;font-size:15px;text-align:center;box-shadow:0 10px 30px -12px rgba(40,10,70,.8);pointer-events:none;animation:c4t .25s ease-out}
.c4toast.big{font-size:20px;padding:12px 26px;background:linear-gradient(90deg,#6a2c91,#c23aa0)}
@keyframes c4t{from{opacity:0;transform:translate(-50%,-8px)}}
.c4pzb{position:absolute;z-index:3;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:stretch;gap:6px;width:min(420px,calc(100vw - 24px));padding:10px 12px;border-radius:18px;background:rgba(255,255,255,.96);box-shadow:0 10px 30px -12px rgba(0,0,0,.5);font-family:system-ui,sans-serif}
.c4pzb .c4row{display:flex;gap:8px;align-items:center}
.c4pzb .c4ic{flex:1;height:44px;border:0;border-radius:12px;background:#f1ecf6;color:#3a2a55;display:flex;align-items:center;justify-content:center;gap:6px;font:800 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.c4pzb .c4ic svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.c4pzb .c4ic:disabled{opacity:.4}
.c4pzb .c4main{height:46px;border:0;border-radius:12px;background:#e8e3ee;color:#7a6f88;font:900 15px system-ui,sans-serif}
.c4pzb .c4main.go{background:#d64a6a;color:#fff;box-shadow:0 3px 0 #9a2a46;cursor:pointer}
.c4pzb .c4info{display:flex;justify-content:space-between;align-items:center;font:800 14px system-ui,sans-serif;color:#3a2a55}
.c4pzb .c4info b{font-size:16px}.c4pzb .c4info em{font-style:normal;color:#6a2c91;font-weight:900}
.c4pzb .quit{position:static!important;align-self:flex-end;border:0;background:none!important;box-shadow:none!important;color:#7a6f88;font:700 12.5px system-ui,sans-serif;cursor:pointer;padding:2px 4px;width:auto;height:auto}
.c4pzb .c4ic{flex-direction:row!important}
@media (max-width:600px){.c4pzb .c4ic span{display:none}}
.c4sheet{position:fixed;inset:0;z-index:95;background:rgba(20,10,40,.45);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s;font-family:system-ui,sans-serif}
.c4sheet.on{opacity:1}
.c4sheet .c4in{width:min(980px,94vw);height:min(720px,88vh);background:#fbf8ff;border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px -30px rgba(0,0,0,.6)}
.c4sheet .c4hd{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 8px;font:900 20px system-ui,sans-serif;color:#2a1640}
.c4sheet .c4hd button{border:0;background:#eee6f6;width:40px;height:40px;border-radius:50%;font-size:18px;cursor:pointer}
.c4sheet .c4tabs{display:flex;gap:8px;padding:6px 16px 10px;overflow-x:auto;flex:none}
.c4sheet .c4tabs button{flex:none;border:0;border-radius:14px;padding:8px 14px;background:#efe8f7;color:#3a2a55;font:800 14px system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:110px}
.c4sheet .c4tabs button small{font-weight:700;color:#7a6f88;font-size:12px}
.c4sheet .c4tabs button.on{background:#6a2c91;color:#fff}.c4sheet .c4tabs button.on small{color:#e6d4f4}
.c4sheet .c4tabs button.lk{opacity:.5}
.c4sheet .c4bd{flex:1;overflow-y:auto;padding:4px 16px 18px}
.c4sheet .c4cap{padding:6px 4px 12px;color:#5a4a6a;font:700 14px system-ui,sans-serif}
.c4sheet .c4grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.c4sheet .c4it{border:0;border-radius:14px;background:#fff;box-shadow:0 2px 0 #e4dcee;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;font:800 14px system-ui,sans-serif;color:#2a1640}
.c4sheet .c4it svg{width:100%;height:auto;max-width:150px}
.c4sheet .c4it i{font-style:normal;color:#e0a020;letter-spacing:1px}
.c4sheet .c4it.nx{outline:3px solid #d64a6a}.c4sheet .c4it.lk{opacity:.4;cursor:default}
.c4sheet .c4lsg{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media (max-width:700px){.c4sheet .c4in{width:100vw;height:100%;border-radius:0}.c4sheet .c4lsg{grid-template-columns:1fr}.c4sheet .c4grid{grid-template-columns:repeat(3,1fr)}}
.c4sheet .c4lc{border:0;border-radius:16px;background:#fff;box-shadow:0 2px 0 #e4dcee;padding:12px;display:flex;gap:12px;align-items:center;text-align:left;cursor:pointer;color:#2a1640;font-family:system-ui,sans-serif}
.c4sheet .c4lc svg{width:96px;height:96px;flex:none}
.c4sheet .c4lc b{display:block;font-size:16px}.c4sheet .c4lc small{display:block;color:#5a4a6a;font-size:13.5px;line-height:1.45;margin-top:3px}
.c4sheet .c4lc .c4st{display:inline-block;margin-top:6px;padding:2px 8px;border-radius:99px;background:#efe8f7;font:800 12px system-ui,sans-serif;color:#6a2c91}
.c4sheet .c4lc .c4st.ok{background:#2fa36b;color:#fff}
#bvPz.hbdy,#bvLs.hbdy{display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;gap:10px;align-items:stretch}
#bvPz.hbdy[hidden],#bvLs.hbdy[hidden]{display:none!important}
.mxb.c4b{display:flex!important;align-items:center;gap:12px;text-align:left;width:100%;padding:8px 12px!important;height:auto!important;min-height:56px;box-sizing:border-box}
.mxb.c4b>em{flex:none;font-size:14px}
.mxb.c4d{width:100%;display:flex!important;align-items:center;gap:10px;justify-content:flex-start;white-space:nowrap;padding:0 12px!important;box-sizing:border-box}
.mxb.c4d>span{font-weight:900}
.mxb.c4d small{margin-left:auto;font-size:13px;display:flex;flex-direction:column;align-items:flex-end;gap:2px;line-height:1.2;min-width:0}
.mxb.c4d small>span{opacity:.75;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mxb.c4d .hbr{font-size:12px;color:#6a2c91}
.mxb.c4b .pic{flex:none;width:64px;height:48px;display:grid;place-items:center}
.mxb.c4b .pic svg{width:64px;height:48px}
.mxb.c4b .tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.mxb.c4b .tx b{font-size:15px}.mxb.c4b .tx small{font-size:12.5px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mxb.c4b .c4bar{height:5px;border-radius:9px;background:rgba(0,0,0,.1);overflow:hidden}.mxb.c4b .c4bar i{display:block;height:100%;background:#6a2c91}
`;
    document.head.appendChild(s);
  }
  function toast(msg, big) {
    css(); const el = document.createElement('div'); el.className = 'c4toast' + (big ? ' big' : ''); el.textContent = msg; document.body.appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, big ? 1600 : 1500);
  }

  /* ---------- the data (puzzles, lessons) ---------- */
  let PZD = null, LSD = null, pzP = null, lsP = null;
  const loadPz = () => pzP || (pzP = fetch(BASE + 'puzzles.json' + VER).then(r => r.json()).then(d => (PZD = d)).catch(() => (PZD = { sets: [] })));
  const loadLs = () => lsP || (lsP = fetch(BASE + 'lessons.json' + VER).then(r => r.json()).then(d => (LSD = d)).catch(() => (LSD = { lessons: [] })));

  /* ---------- the worker ---------- */
  function worker() {
    let w = null, id = 0; const waits = new Map();
    const get = () => { if (w) return w; w = new Worker(BASE + 'engine.js' + VER); w.onmessage = e => { const f = waits.get(e.data.id); if (f) { waits.delete(e.data.id); f(e.data); } }; w.onerror = () => {}; return w; };
    return {
      ask(msg) { return new Promise(res => { const i = ++id; waits.set(i, res); try { get().postMessage(Object.assign({ id: i }, msg)); } catch (e) { waits.delete(i); res(null); } }); },
      kill() { if (w) w.terminate(); w = null; waits.forEach(f => f(null)); waits.clear(); },
    };
  }

  /* =====================================================================
     the kit: the posts on the table — framing, turning, the layouts, taps (a post is chosen, the bead drops), the ghost, the
     marks, the mini map (the four levels drawn flat beside the board: every bead readable at a glance)
     o = { T3, board, el, lang, canTap(), cands() → the cells beads would land in, tap(c), side() → the ghost's colour, pos() → the
     position (for the mini map), onView() }
     ===================================================================== */
  const SNAP0 = -.42, Q4 = Math.PI / 4;
  const snapYaw = a => SNAP0 + Math.round((a - SNAP0) / Q4) * Q4;   // (the turns that keep every bead in sight: never straight on)
  function makeKit(o) {
    css();
    const T3 = o.T3, TH = window.THREE, g = o.board;
    const U = () => g.userData;
    const touch = matchMedia('(pointer: coarse)').matches;
    const tall = () => innerHeight > innerWidth * 1.15;
    const phone = () => innerWidth <= 600;
    let view = ls.get('atlas-cube4-view') === 'flat' ? 'flat' : 'tower';
    const flatKind = () => tall() ? 'grid' : 'row';
    const kindNow = () => view === 'tower' ? 'stack' : flatKind();
    let yaw = SNAP0, stopped = false;
    g.rotation.y = yaw;
    const timers = [], later = (f, ms) => { const t = setTimeout(() => { if (!stopped) f(); }, ms); timers.push(t); return t; };
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    function anim(dur, f, done) { const t0 = performance.now(); (function s(n) { if (stopped) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); }
    const ease = k => 1 - Math.pow(1 - k, 3);

    /* the mini map: the four levels as small 4×4 grids (PC: a column at the left, level 4 on top; phones: a row under the HUD) */
    const map = document.createElement('div'); map.className = 'c4map';
    (document.getElementById('bv') || document.body).appendChild(map);
    let mapSig = '', mapQ = 0;
    const mapCell = (zz, x, y) => { // the cell shown at grid place (x, y) of level zz, turned with the board (quarter turns)
      let a = x, b = y; for (let k = 0; k < ((mapQ % 4) + 4) % 4; k++) { const t = a; a = 3 - b; b = t; }
      return a + 4 * b + 16 * zz;
    };
    function paintMap(force) {
      if (stopped) return;
      const pos = o.pos ? o.pos() : null; if (!pos) { map.hidden = true; return; } map.hidden = false;
      mapQ = Math.round((yaw - SNAP0) / (Math.PI / 2));
      if (phone()) { const hd = document.getElementById('hud'), r = hd && hd.childElementCount ? hd.getBoundingClientRect() : null; map.style.setProperty('--c4top', ((r && r.height && r.bottom < innerHeight * .3 ? r.bottom : 56) + 6) + 'px'); }
      const th1 = pos.threats(1, false), th2 = pos.threats(2, false), pl = new Set(pos.moves()), last = pos.mv[pos.mv.length - 1];
      const win = pos.win ? pos.lineCells(pos.winLine) : [];
      const sig = [pos.mv.join('.'), ghostC, mapQ, U().look, phone(), (o.marks ? o.marks() : ''), win.join(',')].join('|');
      if (sig === mapSig && !force) return; mapSig = sig;
      const col = U().COL;
      const lv = [0, 1, 2, 3]; if (!phone()) lv.reverse();
      map.innerHTML = lv.map(zz => {
        let cells = '';
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
          const c = mapCell(zz, x, y), v = pos.b[c], cls = [];
          if (v) cls.push('b'); if (c === last) cls.push('ls'); if (c === ghostC) cls.push('gh'); if (win.includes(c)) cls.push('wn');
          if (!v && pl.has(c)) cls.push('nx');
          const t1 = !v && th1.includes(c), t2 = !v && th2.includes(c);
          if (t1 || t2) cls.push('th', pl.has(c) ? 'now' : '');
          const st = v ? `background:${col[v - 1]}` : (t1 || t2) ? `--tc:${t1 && t2 ? '#ffd23a' : col[(t1 ? 1 : 2) - 1]}` : '';
          cells += `<i data-c="${c}" class="${cls.join(' ')}" style="${st}"></i>`;
        }
        const corner = (() => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((mapCell(0, x, y) & 15) === 0) return [x, y]; return [0, 0]; })();
        return `<div class="lv"><b>${zz + 1}</b><div class="gd" data-cx="${corner[0]}" data-cy="${corner[1]}">${cells}<u style="left:${corner[0] ? 'auto' : '-5px'};right:${corner[0] ? '-5px' : 'auto'};top:${corner[1] ? 'auto' : '-5px'};bottom:${corner[1] ? '-5px' : 'auto'}"></u></div></div>`;
      }).join('');
    }
    const mapT = setInterval(() => paintMap(), 220);
    map.addEventListener('click', e => {
      const i = e.target.closest('[data-c]'); if (!i || !(o.canTap && o.canTap())) return; e.stopPropagation();
      const c = pick(+i.dataset.c & 15); if (c < 0) { SFX.nope(); return; }
      if (touch && armed !== c) { armed = c; setGhost(c); tip(c); SFX.tap(); return; }
      armed = -1; setGhost(-1); tip(null); o.tap(c);
    });
    map.addEventListener('pointermove', e => { if (touch || !(o.canTap && o.canTap())) return; const i = e.target.closest('[data-c]'); const c = i ? pick(+i.dataset.c & 15) : -1; if (c !== ghostC) setGhost(c); });
    map.addEventListener('pointerleave', () => { if (!touch && armed < 0) setGhost(-1); });

    /* framing: the posts seen from above at the reading angle (pitch .75), the flat layouts nearly from above */
    const FK = { stack: 1, row: 1, grid: 1 }, FY = { stack: .25, row: 0, grid: 0 };
    let fitN = 0, fitT = 0, fitBusy = false;
    function frame(re) {
      if (!T3.fit) return;
      const k = kindNow(), s = U().size(k), q = FK[k];
      if (k === 'stack') {
        const p = .75, rot = Math.abs(Math.cos(yaw)) + Math.abs(Math.sin(yaw)), wf = s.w * rot;
        const H = s.h, vis = wf * Math.sin(p) + H * Math.cos(p);
        T3.fit({ w: (wf + .2) * q, d: vis * q, y: H * .45 + FY[k], cy: H * .45 + FY[k], pitch: p });
      } else {
        const p = k === 'grid' ? 1.12 : 1.02, vis = s.d * Math.sin(p) + .6 * Math.cos(p);
        T3.fit({ w: (s.w + .5) * q, d: (vis + .8) * q, y: U().Y0 + FY[k], cy: U().Y0 + FY[k], pitch: p });
      }
      kick(1600);
      if (!re) { fitN = 0; stillN = 0; fitBusy = true; clearTimeout(fitT); fitT = setTimeout(() => measure(), 900); }
    }
    // the free band: below the HUD (and the mini map on phones), above the bars and panels; right of the mini map on PC
    function band() {
      let top = 8, bot = innerHeight - 8, left = phone() ? 8 : 80;
      const hud = document.getElementById('hud'); if (hud && hud.childElementCount) { const r = hud.getBoundingClientRect(); if (r.height && r.bottom < innerHeight * .3) top = Math.max(top, r.bottom + 8); }
      { const r = map.getBoundingClientRect(); if (r.height && !map.hidden) { if (phone()) top = Math.max(top, r.bottom + 6); else left = Math.max(left, r.right + 10); } }
      document.querySelectorAll('#tbar, .rgd .pic, .rgd .bub, .rgd .rgd-act, .c4pzb, .npc-line').forEach(e => { const r = e.getBoundingClientRect(); if (r.height && r.top > innerHeight * .45 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none') bot = Math.min(bot, r.top - 8); });
      const right = phone() ? innerWidth - 8 : innerWidth - 80;
      return { top, bot, left, right };
    }
    let stillN = 0;
    function measure(prev) { try { measure0(prev); } catch (e) { fitBusy = false; } }
    function measure0(prev) {
      if (stopped || !T3.modelRect) return;
      const r = T3.modelRect(), b = band(); if (!r || !(r.bottom > r.top)) { if (++stillN < 25) fitT = setTimeout(() => measure(), 300); else fitBusy = false; return; }   // (no picture yet: look again)
      if (!prev) { fitT = setTimeout(() => measure(r), 160); return; }
      if (Math.abs(prev.top - r.top) + Math.abs(prev.bottom - r.bottom) + Math.abs(prev.left - r.left) > 3 && ++stillN < 25) { fitT = setTimeout(() => measure(), 280); return; }
      stillN = 0;
      const k = kindNow(), mh = r.bottom - r.top, mw = r.right - r.left, bh = b.bot - b.top, bw = b.right - b.left;
      // the band's centre is off the screen's centre when the mini map takes the left: the board is framed in the free part
      const ratio = Math.max(mh / (bh * .97), mw / (bw * .97));
      const mc = (r.top + r.bottom) / 2, bc = (b.top + b.bot) / 2, off = (mc - bc) / mh;
      const s = U().size(k), Hw = k === 'stack' ? s.h : s.d;
      let ch = false;
      if (Math.abs(ratio - 1) > .03) { FK[k] = Math.max(.5, Math.min(2.4, FK[k] * ratio)); ch = true; }
      if (Math.abs(off) > .02) { FY[k] -= off * Hw * (k === 'stack' ? .9 : .35); FY[k] = Math.max(-Hw, Math.min(Hw, FY[k])); ch = true; }
      if (window.__c4fitLog) window.__c4fitLog.push({ k, FK: FK[k], FY: FY[k], r: [Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right)], b: [Math.round(b.top), Math.round(b.bot), b.left, b.right], ratio: +ratio.toFixed(3), off: +off.toFixed(3) });
      if (ch && ++fitN < 5) { frame(true); kick(400); fitT = setTimeout(() => measure(), 700); } else fitBusy = false;
    }
    function setView(v, quick) {
      if (v === view && !quick) return;
      view = v; ls.set('atlas-cube4-view', v);
      const k = kindNow();
      const yawTo = k !== 'stack' ? 0 : SNAP0, y0 = yaw;
      if (quick) { U().place(k, 1); yaw = yawTo; g.rotation.y = yaw; frame(); paintCtl(); kick(300); refreshMarks(); paintMap(true); return; }
      SFX.whoosh();
      U()._from = null;
      anim(620, q => { U().place(k, q); const e = q * q * (3 - 2 * q); yaw = y0 + (yawTo - y0) * e; g.rotation.y = yaw; }, () => { frame(); refreshMarks(); paintMap(true); if (o.onView) o.onView(); });
      later(frame, 30); paintCtl();
    }
    // (2026-12-02 ユーザー「回して様子見するとガクガクとカメラの位置が変わったりする」) a turn keeps the camera where it is: before, the end
    // of every turn framed the board again (frame(): its width depends on the angle) and measured it a few times, so the camera
    // zoomed out in steps 1–4 s after the finger was lifted
    function turnTo(y1, dur) { const y0 = yaw; anim(dur || 380, q => { yaw = y0 + (y1 - y0) * ease(q); g.rotation.y = yaw; }, () => { paintMap(true); kick(200); }); }
    function turn(d) {
      if (kindNow() !== 'stack') { setView('tower'); return; }
      SFX.tap(); turnTo(snapYaw(yaw + d * Q4));
    }

    /* the buttons beside the board: turn left · turn right · 立体 / 段ごと */
    const ctl = document.createElement('div'); ctl.className = 'c4ctl';
    const IC = {
      l: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>',
      r: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>',
      tower: '<svg viewBox="0 0 24 24"><path d="M6 20V6M12 20V4M18 20V6"/><circle cx="6" cy="17" r="2"/><circle cx="12" cy="17" r="2"/><circle cx="12" cy="13" r="2"/><circle cx="18" cy="17" r="2"/></svg>',
      flat: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg>',
    };
    function paintCtl() {
      const L = o.lang, fl = view === 'flat';
      ctl.innerHTML = `<button type="button" data-c="l" aria-label="${esc(tx(L, 'rotL'))}" title="${esc(tx(L, 'rotL'))}"${fl ? ' hidden' : ''}>${IC.l}</button><button type="button" data-c="r" aria-label="${esc(tx(L, 'rotR'))}" title="${esc(tx(L, 'rotR'))}"${fl ? ' hidden' : ''}>${IC.r}</button><button type="button" data-c="v" aria-label="${esc(tx(L, fl ? 'tower' : 'flat'))}" title="${esc(tx(L, fl ? 'tower' : 'flat'))}">${fl ? IC.tower : IC.flat}<i>${esc(tx(L, fl ? 'tower' : 'flat'))}</i></button>`;
    }
    paintCtl();
    ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const c = b.dataset.c; if (c === 'l') turn(-1); else if (c === 'r') turn(1); else setView(view === 'tower' ? 'flat' : 'tower'); });
    (document.getElementById('bv') || document.body).appendChild(ctl);
    const ctlBottom = px => { ctl.style.setProperty('--c4bot', px + 'px'); };

    /* screen positions */
    const v3 = new TH.Vector3();
    function toScr(p) { v3.set(p[0], p[1], p[2]); g.localToWorld(v3); const cur = g.parent; if (cur) cur.worldToLocal(v3); return T3.project(v3.x, v3.z, v3.y); }
    function scr(c, dy) { const p = U().pos(c); return toScr([p[0], p[1] + (dy || 0), p[2]]); }
    function cellPx() { const a = scr(0), b = scr(1); return Math.max(14, Math.hypot(a.x - b.x, a.y - b.y)); }

    /* marks: rings round the posts (at a bead's height), the ghost, the win beam (children of the levels: they move with the layouts) */
    const bm = (color, op, add) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false, blending: add ? TH.AdditiveBlending : TH.NormalBlending });
    const ringGs = {}, ringG = r => ringGs[r] || (ringGs[r] = new TH.TorusGeometry(r, .04, 6, 36).rotateX(Math.PI / 2));
    let marks = [];
    let pulseOn = false;
    function addMark(c, kind, color, r, pulse) {
      const z = c >> 4, L = U().layer(z), S = U().S, h = 1.5, x = ((c & 3) - h) * S, zz = (((c >> 2) & 3) - h) * S;
      const rr = r ? Math.max(.3, r * .95) : .34;
      const m = new TH.Mesh(ringG(+rr.toFixed(2)), bm(color, .95)); m.position.set(x, U().BH, zz); m.renderOrder = 6; L.add(m);
      const rec = { m, c, kind, pulse, t0: performance.now() }; marks.push(rec); if (pulse) startPulse(); kick(200); return rec;
    }
    function dropMarks(kind) { marks = marks.filter(r => { if (kind && r.kind !== kind) return true; if (r.m.parent) r.m.parent.remove(r.m); r.m.traverse(q => { if (q.material) q.material.dispose(); }); return false; }); kick(150); }
    // a see-through bead (a threat: where a side would win)
    function addBead(c, p, kind) {
      const z = c >> 4, S = U().S, m = T3.cube4.piece(p, U().look);
      m.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = .42; q.material.depthWrite = false; } q.castShadow = false; });
      m.position.set(((c & 3) - 1.5) * S, U().BH, (((c >> 2) & 3) - 1.5) * S); m.scale.setScalar(.9); U().layer(z).add(m);
      const rec = { m, c, kind, pulse: false, t0: performance.now() }; marks.push(rec); kick(200); return rec;
    }
    function startPulse() {
      if (pulseOn) return; pulseOn = true;
      (function s() { if (stopped) { pulseOn = false; return; } const now = performance.now(); let any = false;
        marks.forEach(r => { if (!r.pulse) return; const age = now - r.t0; if (age < 4200) { any = true; const k = .5 + .5 * Math.sin(age / 150); r.m.material.opacity = .45 + .5 * k; r.m.scale.setScalar(1 + .12 * k); } else { r.m.material.opacity = .9; r.m.scale.setScalar(1); } });
        if (beam) { const age = now - beam.t0; any = any || age < 6000; const k = .5 + .5 * Math.sin(age / 180); beam.glow.material.opacity = .25 + .3 * k; beam.pcs.forEach(m => m.traverse(x => { if (x.material && x.material.emissive) { if (x.userData.e0 == null) { x.material = x.material.clone(); x.userData.e0 = x.material.emissiveIntensity || 0; x.material.emissive.set(beam.col); } x.material.emissiveIntensity = .25 + .55 * k; } })); }
        kick(80); if (any) setTimeout(() => requestAnimationFrame(s), 33); else pulseOn = false; })();
    }
    // the ghost: the side's bead, see-through, where it would land; and a light along the chosen post
    let ghost = null, ghostC = -1, postLit = null;
    function setGhost(c) {
      if (c === ghostC) return;
      if (ghost) { ghost.parent.remove(ghost); ghost = null; }
      if (postLit) { postLit.parent.remove(postLit); postLit.material.dispose(); postLit = null; }
      ghostC = c; dropMarks('gh');
      if (c < 0) { tip(null); kick(150); paintMap(); return; }
      const H = T3.cube4, p = o.side ? o.side() : 1, z = c >> 4, S = U().S, x = ((c & 3) - 1.5) * S, zz = (((c >> 2) & 3) - 1.5) * S;
      ghost = H.piece(p, U().look); ghost.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = .55; q.material.depthWrite = false; } q.castShadow = false; });
      ghost.position.set(x, U().BH, zz); U().layer(z).add(ghost);
      addMark(c, 'gh', '#ffd76a', .36, false);
      if (kindNow() === 'stack') { const top = U().postTop(c & 15), foot = U().postFoot(c & 15), h = top[1] - foot[1]; postLit = new TH.Mesh(new TH.CylinderGeometry(.09, .09, h, 12), bm('#ffd76a', .35, true)); postLit.position.set(top[0], foot[1] + h / 2, top[2]); postLit.renderOrder = 5; g.add(postLit); }
      kick(200); paintMap();
    }
    // the confirm tip (touch): "tap again to place" above the post
    const tipEl = document.createElement('div'); tipEl.className = 'c4tip'; document.body.appendChild(tipEl);
    function tip(c) { if (c == null || c < 0) { tipEl.classList.remove('on'); return; } const z = c >> 4, p = kindNow() === 'stack' ? toScr(U().postTop(c & 15)) : scr(c, .5); tipEl.innerHTML = `<b>${esc(tx(o.lang, 'layer', { n: z + 1 }))}</b>${esc(tx(o.lang, 'confirm'))}`; tipEl.style.left = p.x + 'px'; tipEl.style.top = Math.max(60, p.y - 10) + 'px'; tipEl.classList.add('on'); }
    // the win: a glowing rod through the line and the beads lit
    let beam = null;
    function showWin(cells, p) {
      clearWin();
      const col = U().COL[p - 1];
      const make = () => {
        const a = U().pos(cells[0]), b = U().pos(cells[cells.length - 1]), A = new TH.Vector3(...a), B = new TH.Vector3(...b), len = A.distanceTo(B) + .9;
        const grp = new TH.Group(), mid = A.clone().add(B).multiplyScalar(.5);
        const core = new TH.Mesh(new TH.CylinderGeometry(.05, .05, len, 12), bm('#ffffff', .95, true)), glow = new TH.Mesh(new TH.CylinderGeometry(.16, .16, len, 16), bm(col === '#17171f' || col === '#1d1b1a' ? '#ffd23a' : col, .45, true));
        grp.add(core, glow); grp.position.copy(mid); grp.quaternion.setFromUnitVectors(new TH.Vector3(0, 1, 0), B.clone().sub(A).normalize()); grp.renderOrder = 9; core.renderOrder = 9; glow.renderOrder = 9;
        g.add(grp); beam = { grp, glow, col: col === '#17171f' || col === '#1d1b1a' ? '#ffd23a' : col, pcs: cells.map(c => U().piece(c)).filter(Boolean), t0: performance.now() };
        anim(500, q => { grp.scale.set(1, Math.max(.001, ease(q)), 1); });
        startPulse();
      };
      cells.forEach(c => addMark(c, 'win', '#ffd23a', .4, true));
      if (kindNow() === 'stack') make(); else { later(() => setView('tower'), 500); later(make, 1200); }
      paintMap(true);
    }
    function clearWin() { if (beam) { g.remove(beam.grp); beam.grp.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); beam = null; } dropMarks('win'); }
    function refreshMarks() { if (ghostC >= 0) tip(touch && armed === ghostC ? ghostC : null); }

    /* the drop: the bead slides down its post from the top */
    function drop(c, p, cb) {
      const m = U().put(c, p), y1 = m.position.y, z = c >> 4;
      const y0 = y1 + (kindNow() === 'stack' ? (3 - z) * U().V + 1.0 : 1.2);
      m.position.y = y0;
      anim(260 + (4 - z) * 45, q => { const e = q < .82 ? (q / .82) * (q / .82) : 1 - Math.sin((q - .82) / .18 * Math.PI) * .05; m.position.y = y0 + (y1 - y0) * Math.min(1, e); }, () => { m.position.y = y1; SFX.place(U().look); if (cb) cb(); paintMap(true); });
      return m;
    }

    /* taps choose a post: the post nearest on the screen (its whole length counts), or any cell of it in the flat layouts;
       touch: the first tap shows the ghost on that post, the second drops the bead */
    let down = null, armed = -1;
    const pick = col => { const L = o.cands ? o.cands() : []; return L.find(c => (c & 15) === col) ?? -1; };
    function segDist(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1; let t = ((px - a.x) * dx + (py - a.y) * dy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(a.x + t * dx - px, a.y + t * dy - py); }
    function nearest(x, y) {
      const list = o.cands ? o.cands() : []; if (!list.length) return -1;
      const px = cellPx(); let best = -1, bd = 1e9;
      for (const c of list) {
        const col = c & 15; let d;
        if (kindNow() === 'stack') { const f = U().postFoot(col), t = U().postTop(col); d = segDist(x, y, toScr([f[0], f[1] + .1, f[2]]), toScr([t[0], t[1] + .2, t[2]])); }
        else { d = 1e9; for (let zz = 0; zz < 4; zz++) { const s = scr(col + 16 * zz); d = Math.min(d, Math.hypot(s.x - x, s.y - y)); } }
        if (d < bd) { bd = d; best = c; }
      }
      return bd < px * .48 ? best : -1;
    }
    const onDown = e => { if (stopped || (e.button != null && e.button > 0)) return; down = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw0: yaw, moved: false, t: performance.now() }; };
    const onMove = e => {
      if (stopped) return;
      if (down && e.pointerId === down.id) {
        const dx = e.clientX - down.x; if (!down.moved && Math.abs(dx) > 9) { down.moved = true; }
        if (down.moved && kindNow() === 'stack') { yaw = down.yaw0 + dx * .0085; g.rotation.y = yaw; kick(120); setGhost(-1); armed = -1; tip(null); }
        return;
      }
      if (touch || e.pointerType !== 'mouse' || !(o.canTap && o.canTap())) return;
      if (e.target && e.target.closest && e.target.closest('.c4map, .c4ctl, .c4pzb, .rgd, #tbar, #hud')) return;
      const c = nearest(e.clientX, e.clientY); if (c !== ghostC) setGhost(c);
    };
    const onUp = e => {
      if (!down || e.pointerId !== down.id) return;
      const d = down; down = null;
      if (d.moved) { if (kindNow() === 'stack') turnTo(snapYaw(yaw), 260); return; }
      if (!(o.canTap && o.canTap())) return;
      const mouse = e.pointerType === 'mouse' && !touch;
      let c = nearest(e.clientX, e.clientY);
      // the second tap: anywhere on the lit post counts (the view may have eased a little in between)
      if (!mouse && armed >= 0) { const col = armed & 15, f = U().postFoot(col), t = U().postTop(col); const dd = kindNow() === 'stack' ? segDist(e.clientX, e.clientY, toScr(f), toScr(t)) : Math.hypot(scr(armed).x - e.clientX, scr(armed).y - e.clientY); if (dd < cellPx() * .6) c = armed; }
      if (c < 0) { if (armed >= 0) { armed = -1; setGhost(-1); } return; }
      if (!mouse && armed !== c) { armed = c; setGhost(c); tip(c); SFX.tap(); return; }
      armed = -1; setGhost(-1); tip(null);
      o.tap(c);
    };
    o.el.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', () => { down = null; });
    const onResize = () => { const k = kindNow(); if (U().layout !== k) U().place(k, 1); paintMap(true); frame(); };
    addEventListener('resize', onResize);
    U().place(kindNow(), 1); g.rotation.y = yaw = kindNow() === 'stack' ? SNAP0 : 0;
    paintMap(true);
    frame();
    return {
      frame, setView, view: () => view, kind: kindNow, scr, cellPx, nearest, addMark, addBead, dropMarks, showWin, clearWin, drop, setGhost, ctlBottom, anim, later, kick, paintMap,
      postScr: col => { const f = U().postFoot(col), t = U().postTop(col); return { foot: toScr(f), top: toScr(t), mid: toScr([f[0], (f[1] + t[1]) / 2, f[2]]) }; },
      yaw: () => yaw, turnTo, fitting: () => fitBusy,
      unarm() { armed = -1; setGhost(-1); tip(null); },
      ctl, map,
      stop() { stopped = true; fitBusy = false; clearInterval(mapT); clearTimeout(fitT); timers.forEach(clearTimeout); o.el.removeEventListener('pointerdown', onDown); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('resize', onResize); ctl.remove(); map.remove(); tipEl.remove(); clearWin(); dropMarks(); if (ghost && ghost.parent) ghost.parent.remove(ghost); if (postLit && postLit.parent) postLit.parent.remove(postLit); },
    };
  }

  /* threats on the board → a see-through bead of the threatening side's colour in the empty cell; a pulsing ring when a bead
     can take that cell now (yellow), a still ring when it waits higher up a post */
  function paintThreats(kit, pos, show) {
    kit.dropMarks('th');
    if (!show || pos.over()) return;
    const pl = new Set(pos.moves()), t1 = pos.threats(1, false), t2 = pos.threats(2, false);
    for (const p of [1, 2]) for (const c of (p === 1 ? t1 : t2)) { kit.addBead(c, p, 'th'); kit.addMark(c, 'th', (p === 1 ? t2 : t1).includes(c) ? '#ffffff' : pl.has(c) ? '#ffd23a' : '#c9b8e8', .34, pl.has(c)); }
  }

  /* =====================================================================
     play: AI · rated · two players · puzzles
     ===================================================================== */
  function start(ctx) {
    css();
    const E = window.Cube4Engine, T3 = ctx.Table3D, H = T3.cube4, lang = ctx.lang, t = (k, v) => tx(lang, k, v);
    const AD = window.Atlas3D.cube4, pend = AD.pending; AD.pending = null;
    if (pend && pend.ls != null) return lessonRun(ctx, pend.ls);
    const mode = ctx.mode === 'puzzle' ? 'puzzle' : ctx.mode === 'pvp' ? 'pvp' : ctx.mode === 'rated' ? 'rated' : 'ai';
    if (mode === 'puzzle') return puzzleRun(ctx, pend);
    const z = 1, R = E.rule(z);
    const level = Math.max(1, Math.min(12, ctx.level || 1)), pvp = mode === 'pvp';
    const human = pvp ? 0 : ctx.side === 2 ? 2 : 1;   // the human's colour (1 = first)
    const board = H.board({ n: R.n, grav: R.grav }), U = () => board.userData;
    T3.show('cube4', board);
    const RS = mode !== 'rated' && ctx.resume && Array.isArray(ctx.resume.moves) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the moves so far
    let pos = new E.Pos(z); if (RS) { try { pos = E.Pos.from(z, RS.moves); } catch (e) { pos = new E.Pos(z); } }
    const W = worker();
    let over = false, busy = false, stopped = false, hintC = -1;
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const showTh = () => mode !== 'rated' && ls.get('atlas-cube4-th') !== '0';
    const myTurn = () => !over && !busy && (pvp || pos.side() === human);
    const kit = makeKit({ T3, board, el: ctx.el, lang, canTap: myTurn, side: () => pos.side(), tap: c => humanMove(c),
      cands: () => pos.moves(), pos: () => pos });
    const name = p => pvp ? t(p === 1 ? 'p1' : 'p2') : p === human ? t('you') : t('ai') + ' Lv.' + level;
    function hud(msg) {
      const col = U().COL, dot = p => `background:radial-gradient(circle at 35% 30%,#fff,${col[p - 1]} 55%,${col[p - 1]});border-radius:50%`;
      const pill = p => `<span class="hs ${pos.side() === p && !over ? 'on' : ''}"><i class="dk" style="${dot(p)}"></i>${esc(name(p))}</span>`;
      ctx.hud(`${pill(1)}<span class="hm">${msg || ''}</span>${pill(2)}`);
    }
    function after(c, by) {
      kit.dropMarks('last'); kit.addMark(c, 'last', '#ffffff', .44, false);
      if (hintC >= 0) { kit.dropMarks('hint'); hintC = -1; }
      if (pos.win) return end();
      if (pos.full()) return end();
      // a threat made: a sound and a word
      const mine = pos.threats(by, false).length;
      paintThreats(kit, pos, showTh());
      if (mine >= 2) { SFX.dbl(); if (showTh()) toast(t('dbl'), true); } else if (mine === 1 && prevTh[by] < 1) SFX.reach();
      prevTh[by] = mine;
      next();
    }
    const prevTh = [0, 0, 0];
    function next() {
      if (over || stopped) return;
      if (ctx.onTurn) ctx.onTurn(pvp ? pos.side() - 1 : pos.side() === human ? 0 : 1, { ply: pos.ply });
      if (pvp) { hud(t('pTurn', { p: name(pos.side()) })); return; }
      if (pos.side() === human) { hud(t('yourTurn')); return; }
      hud(t('aiTurn')); busy = true;
      const mv = pos.mv.slice();
      W.ask({ type: 'think', z, moves: mv, level }).then(r => {
        if (stopped || over || pos.mv.length !== mv.length) return;
        let c = r && r.move; if (!(c >= 0) || !pos.legal(c)) { const L = pos.moves(); c = L[0]; }
        pos.play(c); kit.drop(c, 3 - pos.side(), () => { busy = false; after(c, 3 - pos.side()); });
      });
    }
    function humanMove(c) {
      if (!myTurn()) return;
      if (!pos.legal(c)) { const d = pos.drop(c & 15); if (d < 0) { toast(t('full')); SFX.nope(); return; } c = d; }
      if (!pos.legal(c)) { SFX.nope(); return; }
      busy = true; const p = pos.side(); pos.play(c);
      kit.drop(c, p, () => { busy = false; after(c, p); });
    }
    function end(why, loser) {
      if (over) return; over = true; busy = true; kit.unarm(); kit.dropMarks('th');
      if (ctx.onTurn) ctx.onTurn(-1);
      const w = why === 'resign' || why === 'time' ? 3 - loser : pos.win, draw = !w;
      if (pos.win) { kit.showWin(pos.lineCells(pos.winLine), pos.win); }
      const win = !pvp && w === human;
      setTimeout(() => { if (!stopped) (draw ? SFX.turn : (win || pvp) ? SFX.win : SFX.lose)(); }, 500);
      hud(draw ? t('draw') : t('win', { p: name(w) }));
      later(() => ctx.onEnd(pvp ? { win: false, draw, pvp: true, level, score: draw ? t('draw') : t('sub', { n: pos.ply }), winnerText: draw ? '' : t('win', { p: name(w) }) } : { win, draw, level, score: draw ? t('draw') : why === 'resign' ? '' : t('sub', { n: pos.ply }), why }), pos.win ? 2600 : 900);
    }
    // a hint: the strong search's move, a gold ring for a while
    function hint() {
      if (!myTurn()) return Promise.resolve(false);
      const mv = pos.mv.slice();
      return W.ask({ type: 'think', z, moves: mv, level: 11, ms: 900 }).then(r => {
        if (stopped || over || pos.mv.length !== mv.length || !r || !(r.move >= 0)) return false;
        hintC = r.move; kit.dropMarks('hint'); kit.addMark(r.move, 'hint', '#3df59a', .44, true); toast(t('hint'));
        later(() => { if (hintC === r.move) { kit.dropMarks('hint'); hintC = -1; } }, 5000); return true;
      });
    }
    hud('');
    const onKey = e => { if (stopped) return; if (e.key === 'v' || e.key === 'V') kit.setView(kit.view() === 'tower' ? 'flat' : 'tower'); };
    addEventListener('keydown', onKey);
    if (RS && pos.ply) { pos.mv.forEach(c => U().put(c, pos.b[c])); kit.addMark(pos.mv[pos.mv.length - 1], 'last', '#ffffff', .44, false); paintThreats(kit, pos, showTh()); prevTh[1] = pos.threats(1, false).length; prevTh[2] = pos.threats(2, false).length; }   // (続きから: the saved pieces)
    later(next, 450);
    const dbg = { pos: () => pos, kit, over: () => over, busy: () => busy, human, play: c => humanMove(c), scr: c => kit.scr(c) };
    AD._dbg = dbg;
    return {
      get human() { return pvp ? 0 : human - 1; },
      canUndo: () => !over && !busy && mode !== 'rated' && pos.ply >= (pvp ? 1 : pos.side() === human ? 2 : 1) && (pvp || pos.side() === human),
      undo() {
        if (!this.canUndo()) return;
        const k = pvp ? 1 : 2; for (let i = 0; i < k && pos.ply; i++) { const c = pos.mv[pos.mv.length - 1]; pos.undo(); U().take(c); }
        kit.dropMarks('last'); if (pos.ply) kit.addMark(pos.mv[pos.mv.length - 1], 'last', '#ffffff', .44, false); paintThreats(kit, pos, showTh()); prevTh[1] = pos.threats(1, false).length; prevTh[2] = pos.threats(2, false).length; hud(pvp ? t('pTurn', { p: name(pos.side()) }) : t('yourTurn')); T3.kick(300);
      },
      hint, canHint: () => myTurn() && mode !== 'rated',
      canResign: () => !over,
      resign() { if (!over) end('resign', pvp ? pos.side() : human); },
      canSave: () => !over && !busy && pos.ply > 0,   // 途中セーブ: the moves so far
      snap: () => over || mode === 'rated' || !pos.ply ? null : { moves: pos.mv.slice(), ply: pos.ply },
      timeout(s) { if (!over) end('time', pvp ? s + 1 : s === 0 ? human : 3 - human); },
      inset: () => innerWidth <= 600 ? 12 : 18,
      stop() { stopped = true; timers.forEach(clearTimeout); W.kill(); kit.stop(); removeEventListener('keydown', onKey); if (AD._dbg === dbg) delete AD._dbg; },
      _debug: dbg,
    };
  }

  /* =====================================================================
     詰め四目 (puzzles): win within the set number of moves; the defender answers with the best defence (a forced block, otherwise
     the strong search's move). Not an instant failure: the player keeps playing until the moves run out.
     ===================================================================== */
  const PKEY = 'aicoding-cube4-pz', DKEY = 'aicoding-cube4-daily3d';
  const pread = () => ls.json(PKEY) || {};
  const SETS = () => (PZD && PZD.sets) || [];
  const NEED = 8;
  function chOpen(B, c) { if (c === 0) return true; const prev = SETS()[c - 1]; if (!prev) return false; const o = B[prev.id] || {}; return Object.keys(o).filter(k => o[k] > 0).length >= NEED; }
  function firstOpen() { const B = pread(); for (let c = 0; c < SETS().length; c++) { const S = SETS()[c]; if (!chOpen(B, c)) break; const o = B[S.id] || {}; for (let i = 0; i < S.list.length; i++) if (!o[i]) return { set: S.id, i }; } const S = SETS()[0]; return S ? { set: S.id, i: 0 } : null; }
  function dailyPick() { const all = []; SETS().forEach(S => { S.list.forEach((p, i) => { if (p.l <= 3) all.push({ set: S.id, i }); }); }); if (!all.length) return null; return all[window.Cube4Engine.hashStr('c4d:' + today()) % all.length]; }
  const dailyDone = () => { const o = ls.json(DKEY) || {}; return !!(o[today()] && o[today()].win); };
  function puzzleRun(ctx, pend) {
    const E = window.Cube4Engine, T3 = ctx.Table3D, H = T3.cube4, lang = ctx.lang, t = (k, v) => tx(lang, k, v);
    const AD = window.Atlas3D.cube4;
    let stopped = false; const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const isDaily = !pend || pend === 'daily' || pend.daily;
    let ref = pend && pend.set ? { set: pend.set, i: pend.i } : null;
    let sess = null;
    const holder = {
      get human() { return 0; }, noBar: true, noUndo: true, noHint: true, noResign: true, canUndo: () => false, canHint: () => false, canResign: () => false, undo() {}, resign() {}, hint: () => Promise.resolve(false),
      inset: () => innerWidth <= 600 ? 150 : 140,
      stop() { stopped = true; timers.forEach(clearTimeout); if (sess) sess.stop(); },
    };
    loadPz().then(() => { if (stopped) return; if (!ref) ref = isDaily ? dailyPick() || firstOpen() : firstOpen(); AD.lastPend = { set: ref.set, i: ref.i, daily: isDaily && !(pend && pend.set) }; sess = play1(ref); });
    function play1(ref) {
      const S = SETS().find(x => x.id === ref.set) || SETS()[0], P = S.list[ref.i], z = 1, R = E.rule(z);
      const board = H.board({ n: R.n, grav: R.grav }), U = () => board.userData; T3.show('cube4', board); T3.play(true);   // (shown after the data came: back to the play view)
      const pos = E.Pos.from(z, P.m), me = pos.side(), limit = P.l * 2 - 1, W = worker();
      let used = 0, over = false, busy = false, hints = 0, sStop = false;
      P.m.forEach(c => U().put(c, pos.b[c]));
      const kit = makeKit({ T3, board, el: ctx.el, lang, canTap: () => !over && !busy && pos.side() === me, side: () => pos.side(), tap: c => mv(c), cands: () => pos.moves(), pos: () => pos });
      kit.addMark(P.m[P.m.length - 1], 'last', '#ffffff', .44, false);
      const nm = () => (isDaily && !(pend && pend.set) ? t('daily') + ' · ' : '') + tx(lang, 'ch')[SETS().indexOf(S)] + ' ' + (ref.i + 1);
      const panel = document.createElement('div'); panel.className = 'c4pzb';
      const IC = { hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>', retry: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg>', ans: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.5"/></svg>', list: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>' };
      const paint = (msg, done) => { panel.innerHTML = `<div class="c4info"><b>${esc(nm())}</b><em>${esc(msg || t('pzLeft', { n: Math.max(0, Math.ceil((limit - used) / 2)) }))}</em></div><div class="c4row"><button type="button" class="c4ic" data-a="hint">${IC.hint}<span>${esc(t('lsHint'))}</span></button><button type="button" class="c4ic" data-a="retry">${IC.retry}<span>${esc(t('retry'))}</span></button><button type="button" class="c4ic" data-a="ans">${IC.ans}<span>${esc(t('pzAns'))}</span></button><button type="button" class="c4ic" data-a="list">${IC.list}<span>${esc(t('list'))}</span></button></div><button type="button" class="c4main${done ? ' go' : ''}" data-a="next">${esc(t('next'))}</button><button type="button" class="quit" data-a="quit">${esc(t('quitPz'))}</button>`; };
      paint(); (document.getElementById('bv') || document.body).appendChild(panel); kit.ctlBottom(panel.offsetHeight + 24);
      ctx.hud(`<span class="hs on"><i class="dk" style="background:${U().COL[me - 1]};border-radius:50%"></i>${esc(t('you'))}</span><span class="hm">${esc(t('pzN', { n: limit }))}</span>`);
      toast(t('pzNote'));
      function reset() { if (busy) return; while (pos.ply > P.m.length) { const c = pos.mv[pos.mv.length - 1]; pos.undo(); U().take(c); } used = 0; over = false; kit.clearWin(); kit.dropMarks(); kit.addMark(P.m[P.m.length - 1], 'last', '#ffffff', .44, false); paint(); T3.kick(300); }
      function mv(c) {
        if (over || busy || pos.side() !== me || !pos.legal(c)) return;
        busy = true; pos.play(c); used++; kit.dropMarks('hint');
        kit.drop(c, me, () => {
          kit.dropMarks('last'); kit.addMark(c, 'last', '#ffffff', .44, false);
          if (pos.win === me) return solved();
          if (used >= limit || pos.full()) return failed();
          // the defender: a forced block, else the strong search (the best defence)
          const T = pos.threats(me, true);
          const ask = T.length === 1 ? Promise.resolve({ move: T[0] }) : T.length >= 2 ? Promise.resolve({ move: E.resist(pos, T) }) : W.ask({ type: 'think', z, moves: pos.mv.slice(), level: 12, ms: 900 });
          ask.then(r => {
            if (sStop) return; let d = r && r.move; if (!(d >= 0) || !pos.legal(d)) d = pos.moves()[0];
            setTimeout(() => { if (sStop) return; pos.play(d); used++; kit.drop(d, 3 - me, () => { kit.dropMarks('last'); kit.addMark(d, 'last', '#ffffff', .44, false); busy = false; if (pos.win) return failed(); if (used >= limit) return failed(); paint(); }); }, 260);
          });
        });
      }
      function rec(win) {
        const B = pread(); B[S.id] = B[S.id] || {}; const st = win ? 1 + (hints ? 0 : 1) + (hints || retried ? 0 : 1) : 0; if (st > (B[S.id][ref.i] || 0)) B[S.id][ref.i] = st; B._last = { set: S.id, i: ref.i }; ls.set(PKEY, JSON.stringify(B));
        if (isDaily && !(pend && pend.set)) { const o = ls.json(DKEY) || {}; const d = today(); if (win || !o[d]) o[d] = { win }; ls.set(DKEY, JSON.stringify(o)); if (win) { const D = ls.json('aicoding-cube4-daily') || {}; D.days = D.days || {}; if (!D.days[d]) { D.streak = D.last === dayBefore(d) ? (D.streak || 0) + 1 : 1; D.days[d] = 1; D.last = d; D.best = Math.max(D.best || 0, D.streak); } ls.set('aicoding-cube4-daily', JSON.stringify(D)); } }
        return st;
      }
      let retried = 0;
      function solved() { over = true; busy = false; kit.showWin(pos.lineCells(pos.winLine), me); SFX.ok(); const st = rec(true); paint(t('pzWin') + ' ' + '★'.repeat(st) + '☆'.repeat(3 - st), true); toast(t('pzWin'), true); }
      function failed() { over = true; busy = false; if (pos.win) kit.showWin(pos.lineCells(pos.winLine), pos.win); rec(false); paint(t('pzOut')); }
      function showAns() { reset(); hints = 2; const pth = P.s; if (!pth || !pth.length) return; kit.dropMarks('hint'); kit.addMark(pth[0], 'hint', '#3df59a', .44, true); }
      panel.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; SFX.tap();
        if (a === 'hint') { hints++; if (hints === 1) toast(t('pzHint1')); else if (P.s && P.s.length) { kit.dropMarks('hint'); kit.addMark(P.s[0], 'hint', '#3df59a', .44, true); toast(t('pzHint2')); } }
        else if (a === 'retry') { retried++; reset(); }
        else if (a === 'ans') showAns();
        else if (a === 'list') { bookSheet(lang, k => { goTo(k); }); }
        else if (a === 'next') { const nx = nextOf(S.id, ref.i); if (nx) goTo(nx); }
        else if (a === 'quit') { const q = document.getElementById('bvQuit'); if (q) q.click(); else ctx.onEnd({ solo: true, win: false, draw: false, level: 0, title: nm(), score: '', key: 'pz', why: 'quit' }); }
      });
      function goTo(k) { sStop = true; W.kill(); kit.stop(); panel.remove(); ref = k; AD.lastPend = { set: k.set, i: k.i }; sess = play1(k); }
      window.__c4pz = { next: () => { const v = E.vcfMove(pos, me, 8, 60000); return v ? kit.scr(v.m) : null; }, pos: () => pos }; window.__c4pzKit = kit;   // (tools: board/cube4/tools/test_3d.js)
      return { stop() { sStop = true; W.kill(); kit.stop(); panel.remove(); } };
    }
    return holder;
  }
  function nextOf(set, i) { const L = SETS(), c = L.findIndex(x => x.id === set); if (c < 0) return null; if (i + 1 < L[c].list.length) return { set, i: i + 1 }; if (L[c + 1]) return { set: L[c + 1].id, i: 0 }; return null; }

  /* a small picture of a puzzle: the layers side by side (the pieces as dots) */
  function miniSvg(P, z) {
    const E = window.Cube4Engine, R = E.rule(z || 1), n = R.n, pos = E.Pos.from(z || 1, P.m), cs = 7, gap = 6, W = n * (n * cs) + (n - 1) * gap;
    let s = `<svg viewBox="-2 -2 ${W + 4} ${n * cs + 4}" xmlns="http://www.w3.org/2000/svg">`;
    for (let zz = 0; zz < n; zz++) { const ox = zz * (n * cs + gap); s += `<rect x="${ox}" y="0" width="${n * cs}" height="${n * cs}" rx="2" fill="#efe8f7" stroke="#cbbbe0"/>`;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = pos.b[x + n * y + n * n * zz]; if (v) s += `<circle cx="${ox + x * cs + cs / 2}" cy="${y * cs + cs / 2}" r="${cs * .38}" fill="${v === 1 ? '#1d1b1a' : '#f1ddb6'}" stroke="#7a5a3a" stroke-width=".7"/>`; } }
    return s + '</svg>';
  }
  /* the puzzle book: chapters (tabs) and their puzzles */
  let bookCh = -1;
  function bookSheet(lang, go) {
    loadPz().then(() => {
      css(); const old = document.getElementById('c4Book'); if (old) old.remove();
      const B = pread(), fo = firstOpen() || { set: '', i: 0 }, L = SETS(), T = (k, v) => tx(lang, k, v);
      if (bookCh < 0) bookCh = Math.max(0, L.findIndex(S => S.id === fo.set));
      const sh = document.createElement('div'); sh.className = 'c4sheet'; sh.id = 'c4Book';
      const tabs = () => L.map((S, c) => { const o = B[S.id] || {}, n = Object.keys(o).filter(k => o[k] > 0).length; return `<button type="button" data-ch="${c}" class="${c === bookCh ? 'on' : ''}${chOpen(B, c) ? '' : ' lk'}"><span>${esc(tx(lang, 'ch')[c])}</span><small>${chOpen(B, c) ? esc(T('prog', { a: n, b: S.list.length })) : '🔒'}</small></button>`; }).join('');
      const body = c => { const S = L[c], o = B[S.id] || {}, op = chOpen(B, c); return `<div class="c4cap">${esc(tx(lang, 'chd')[c])}${op ? '' : ' · 🔒 ' + esc(T('lock', { n: NEED }))}</div><div class="c4grid">${S.list.map((P, i) => `<button type="button" class="c4it${S.id === fo.set && i === fo.i ? ' nx' : ''}${op ? '' : ' lk'}" ${op ? `data-go="${S.id}:${i}"` : 'disabled'}>${miniSvg(P, S.z)}<span>${i + 1}</span><i>${o[i] ? '★'.repeat(o[i]) + '☆'.repeat(3 - o[i]) : '☆☆☆'}</i></button>`).join('')}</div>`; };
      sh.innerHTML = `<div class="c4in" role="dialog"><div class="c4hd"><span>${esc(T('book'))}</span><button type="button" data-x="1" aria-label="✕">✕</button></div><div class="c4tabs">${tabs()}</div><div class="c4bd">${body(bookCh)}</div></div>`;
      document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const close = () => { sh.classList.remove('on'); setTimeout(() => sh.remove(), 220); };
      sh.addEventListener('click', e => {
        const g = e.target.closest('[data-go]'); if (g) { const [set, i] = g.dataset.go.split(':'); close(); go({ set, i: +i }); return; }
        const tb = e.target.closest('[data-ch]'); if (tb) { bookCh = +tb.dataset.ch; sh.querySelector('.c4tabs').innerHTML = tabs(); sh.querySelector('.c4bd').innerHTML = body(bookCh); return; }
        if (e.target === sh || e.target.closest('[data-x]')) close();
      });
    });
  }
  // the card's パズル tab: the book's box (progress, next) and the puzzle of the day
  function dailyHtml(lang) {
    const B = pread(); let a = 0, all = 0; SETS().forEach(S => { const o = B[S.id] || {}; a += Object.keys(o).filter(k => o[k] > 0).length; all += S.list.length; });
    const fo = PZD ? firstOpen() : null, c = fo ? SETS().findIndex(S => S.id === fo.set) : 0;
    const o = ls.json(DKEY) || {}, d = Object.values(o), w = d.filter(x => x && x.win).length;
    const pic = `<svg viewBox="0 0 64 48"><g fill="none" stroke="#6a2c91" stroke-width="2.2"><path d="M14 12l18-7 18 7-18 7z" fill="#efe2f8"/><path d="M14 22l18 7 18-7" /><path d="M14 32l18 7 18-7"/></g><circle cx="26" cy="11" r="3" fill="#e8304a"/><circle cx="38" cy="11" r="3" fill="#2f72f0"/><circle cx="32" cy="29" r="3" fill="#e8304a"/></svg>`;
    if (!PZD) loadPz().then(() => { const el = document.getElementById('bvPz'); if (el && el.querySelector('[data-c4load]')) el.innerHTML = dailyHtml(lang); });
    return `<button type="button" class="mxb c4b" data-hbbook="1"${PZD ? '' : ' data-c4load="1"'}><span class="pic">${pic}</span><span class="tx"><b>${esc(tx(lang, 'book'))}</b><small>${fo ? esc(tx(lang, 'ch')[c] + ' · ' + tx(lang, 'stg', { s: fo.i + 1 })) : '…'}</small><span class="c4bar"><i style="width:${all ? a / all * 100 : 0}%"></i></span></span><em style="font-style:normal;font-weight:900">${a}/${all || '…'}</em></button>`
      + `<button type="button" class="mxb pzd c4d${dailyDone() ? ' pzok' : ''}" data-daily="daily"><span>${esc(tx(lang, 'daily'))}</span><small><span>${esc(tx(lang, 'dailyNote'))}</span><b class="hbr">${esc(tx(lang, 'rate'))} ${d.length ? Math.round(w / d.length * 100) + '%' : '—'}</b></small></button>`;
  }
  const dailyNext = () => dailyDone() ? (PZD ? firstOpen() : null) : 'daily';

  /* =====================================================================
     レッスン: the guide (the Lv.1–3 Atlamo) talks; each lesson = warm-up pages (no points) then questions (20 points, 75 to pass)
     lessons.json: { lessons: [{ id, z, steps: [{ kind: 'say'|'q', m (moves), ok: [cells] | goal: 'win'|'block'|'double'|'win5', mk: [cells marked], t: text key }] }] }
     ===================================================================== */
  const LKEY = 'aicoding-cube4-lessons';
  function lessonRun(ctx, id) {
    const E = window.Cube4Engine, T3 = ctx.Table3D, H = T3.cube4, lang = ctx.lang, t = (k, v) => tx(lang, k, v);
    let stopped = false, kit = null, panel = null; const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const holder = { get human() { return 0; }, noBar: true, noUndo: true, noHint: true, noResign: true, canUndo: () => false, canHint: () => false, canResign: () => false, undo() {}, resign() {}, hint: () => Promise.resolve(false),
      inset: () => panel ? panel.offsetHeight + 16 : 180,
      stop() { stopped = true; timers.forEach(clearTimeout); if (kit) kit.stop(); if (panel) panel.remove(); } };
    loadLs().then(() => { if (stopped) return; run(); });
    function run() {
      const LS = (LSD.lessons || []).find(x => x.id === id) || LSD.lessons[0]; if (!LS) return;
      const txt = (LSD.text && (LSD.text[lang] || LSD.text.en)) || {}, LT = k => (txt[k] != null ? txt[k] : ((LSD.text.en || {})[k] || ''));
      const z = 1, R = E.rule(z), board = H.board({ n: R.n, grav: R.grav }), U = () => board.userData; T3.show('cube4', board); T3.play(true);
      let pos = new E.Pos(z), step = 0, played = false, wrong = 0, pts = 0, hintN = 0, busy = false;
      const Q = LS.steps.filter(s => s.kind === 'q' && !s.free), QP = Q.length ? 20 / Q.length : 0;
      kit = makeKit({ T3, board, el: ctx.el, lang, canTap: () => { const s = LS.steps[step]; return s && s.kind === 'q' && !played && !busy; }, side: () => pos.side(), tap: c => answer(c), cands: () => pos.moves(), pos: () => pos, marks: () => (LS.steps[step].mk || []).join(',') });
      if (ctx.hud) ctx.hud(`<span class="hs on"><i class="dk" style="background:#6a2c91;border-radius:50%"></i>${esc(t('ls'))}</span><span class="hm">${esc(LT(LS.name))}</span>`);
      panel = document.createElement('div'); panel.className = 'rgd';
      panel.innerHTML = `<div class="rgd-in"><div class="pic"><img src="../images/atlas/av/boss-cube4-1-0.webp" alt=""></div><div class="bub"><div class="nm">${esc(t('gN'))}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div><div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${esc(t('lsBack'))}</button><span class="dots"></span><button type="button" class="btn big" data-a="next">${esc(t('lsNext'))} ▶</button></div>`;
      (ctx.panel || document.getElementById('bv') || document.body).appendChild(panel);
      requestAnimationFrame(() => panel.classList.add('on'));
      const $ = s => panel.querySelector(s);
      $('.dots').innerHTML = LS.steps.map(() => '<i></i>').join('');
      let typeT = 0;
      function say(html) { const el = $('.tx'); el.innerHTML = html; clearInterval(typeT); const nodes = []; (function w(n) { n.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else w(c); }); })(el); nodes.forEach(([n]) => { n.textContent = ''; }); let ni = 0, ci = 0, k = 0; typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let r = 0; r < 2; r++) { if (ni >= nodes.length) return clearInterval(typeT); const [n, s] = nodes[ni]; n.textContent = s.slice(0, ++ci); const ch = s[ci - 1]; if (ch && !/[\s、。！？!?,.]/.test(ch) && (k++ % 3 === 0)) SFX.blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 34); el.onclick = () => { clearInterval(typeT); nodes.forEach(([n, s]) => { n.textContent = s; }); }; }
      function setBoard(m) {
        const want = E.Pos.from(z, m || []);
        for (let c = 0; c < pos.N; c++) { if (pos.b[c] !== want.b[c]) { U().take(c); if (want.b[c]) U().put(c, want.b[c]); } }
        pos = want; kit.dropMarks(); kit.clearWin(); T3.kick(300);
      }
      function marks(s) { (s.mk || []).forEach(c => kit.addMark(c, 'mk', '#ffd23a', .42, true)); (s.line || []).forEach(c => kit.addMark(c, 'mk', '#ffd23a', .42, true)); if (s.line && s.line.length) { const p = pos.b[s.line.find(c => pos.b[c])] || 1; } }
      function go(i) {
        step = Math.max(0, Math.min(LS.steps.length - 1, i)); played = false; wrong = 0; hintN = 0;
        const s = LS.steps[step]; setBoard(s.m); marks(s);
        const qn = Q.indexOf(s), isP = x => x.kind !== 'q' || x.free, prepN = LS.steps.slice(0, step + 1).filter(isP).length, prepAll = LS.steps.filter(isP).length;
        $('.pg').textContent = qn >= 0 ? ' ' + t('q', { a: qn + 1, b: Q.length }) : ' ' + t('prep', { a: prepN, b: prepAll });
        say(LT(s.t)); $('.cnt').innerHTML = s.task ? `<span class="tag c4task">👆 ${esc(LT(s.task))}</span>` : '';
        paintBtns();
      }
      function paintBtns() {
        const s = LS.steps[step], wait = s.kind === 'q' && !played, last = step === LS.steps.length - 1 && (s.kind !== 'q' || played);
        $('[data-a=back]').style.visibility = step ? '' : 'hidden';
        const nx = $('[data-a=next]'); nx.disabled = wait; nx.classList.toggle('wait', wait); nx.textContent = last ? t('lsToList') : wait ? t('lsHint') : t('lsNext') + ' ▶';
        if (wait) { nx.disabled = false; nx.onclick = hint; } else nx.onclick = () => { if (last) finish(); else go(step + 1); };
        $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
        // 準備をとばす: from a warm-up page straight to the first scored question
        let sk = panel.querySelector('[data-a=skip]'); const fq = LS.steps.findIndex(x => x.kind === 'q' && !x.free), inPrep = fq > step;
        if (inPrep && !sk) { sk = document.createElement('button'); sk.type = 'button'; sk.className = 'btn ghost sm'; sk.dataset.a = 'skip'; sk.textContent = t('lsSkip'); sk.style.cssText = 'font-size:12px;padding:6px 10px'; $('.rgd-act').insertBefore(sk, $('.dots')); sk.onclick = () => go(LS.steps.findIndex(x => x.kind === 'q' && !x.free)); }
        if (!inPrep && sk) sk.remove();
      }
      function hint() {
        const s = LS.steps[step]; hintN++; SFX.tap();
        if (hintN === 1 && s.h1) say(LT(s.h1));
        else { kit.dropMarks('hint'); (s.ok || []).slice(0, 1).forEach(c => kit.addMark(c, 'hint', '#3df59a', .44, true)); }
      }
      function judge(s, c) {
        if (s.ok) return s.ok.includes(c);
        return false;
      }
      function answer(c) {
        const s = LS.steps[step]; if (!s || s.kind !== 'q' || played || busy) return;
        if (!pos.legal(c)) return;
        busy = true; const p = pos.side(); pos.play(c);
        kit.drop(c, p, () => {
          busy = false;
          if (judge(s, c)) {
            played = true; const gain = s.free ? 0 : Math.max(0, QP * (1 - .35 * Math.min(2, wrong) - .25 * Math.min(2, hintN))); pts += gain; SFX.ok();
            if (pos.win) kit.showWin(pos.lineCells(pos.winLine), pos.win);
            else if (s.goal === 'double' || s.goal === 'reach') pos.threats(p, true).forEach(x => kit.addMark(x, 'mk', '#ffd23a', .36, true));
            say(`<b>${esc(t('lsOk'))}</b> ` + LT(s.done || ''));
            paintBtns();
            const n = (LT(s.done || '') || '').length, ms = Math.min(4800, 1600 + n * 45), s0 = step; if (step < LS.steps.length - 1 && window.AtlasRgdTimer) AtlasRgdTimer($('[data-a=next]'), ms, () => step === s0); later(() => { if (played && LS.steps[step] === s && step < LS.steps.length - 1) go(step + 1); }, ms);
          } else {
            wrong++; SFX.nope(); say(LT(s.ng || '') || t('lsNg'));
            later(() => { pos.undo(); U().take(c); T3.kick(200); }, 700);
          }
        });
      }
      function finish() {
        const score = Math.round(pts / 20 * 100), o = ls.json(LKEY) || {}, prev = o[LS.id] || 0; if (score > prev) o[LS.id] = score; ls.set(LKEY, JSON.stringify(o));
        ctx.onEnd({ solo: true, win: score >= 75, draw: false, level: 0, title: LT(LS.name), score: score >= 75 ? t('lsPassMsg', { s: score }) : t('lsFailMsg', { s: score }), key: 'ls-' + LS.id, opp: t('ls'), why: score >= 75 ? 'pass' : 'fail',
          again: { label: t('lsAgain'), go: restart => restart(() => { window.Atlas3D.cube4.pending = { ls: LS.id }; }) } });
      }
      $('[data-a=back]').onclick = () => go(step - 1);
      later(() => go(0), 300);
      let finished = false; const fin0 = finish; finish = function () { finished = true; fin0(); };
      window.__c4ls = { kit, state: () => { const s = LS.steps[step]; return { step, q: s.kind === 'q', played, ok: s.ok || [], done: finished }; } };   // (tools: board/cube4/tools/test_3d.js)
      const onResize = () => kit.ctlBottom(panel.offsetHeight + 16); addEventListener('resize', onResize); later(onResize, 50);
    }
    return holder;
  }
  function lessonSheet(lang, go) {
    loadLs().then(() => {
      css(); const old = document.getElementById('c4Ls'); if (old) old.remove();
      const o = ls.json(LKEY) || {}, txt = (LSD.text && (LSD.text[lang] || LSD.text.en)) || {}, LT = k => txt[k] != null ? txt[k] : ((LSD.text.en || {})[k] || '');
      const sh = document.createElement('div'); sh.className = 'c4sheet'; sh.id = 'c4Ls';
      sh.innerHTML = `<div class="c4in" role="dialog"><div class="c4hd"><span>${esc(tx(lang, 'lsList'))}</span><button type="button" data-x="1" aria-label="✕">✕</button></div><div class="c4bd"><div class="c4lsg">${(LSD.lessons || []).map((L, i) => { const sc = o[L.id] || 0, st = L.steps.find(s => s.kind === 'q' && s.m) || L.steps[0]; return `<button type="button" class="c4lc" data-ls="${L.id}">${miniSvg({ m: st.m || [] }, L.z || 1)}<span><b>${i + 1}. ${esc(LT(L.name))}</b><small>${esc(LT(L.desc))}</small><span class="c4st${sc >= 75 ? ' ok' : ''}">${sc >= 75 ? esc(tx(lang, 'lsPass')) + ' ' + sc : sc ? esc(tx(lang, 'lsTry')) + ' ' + sc : '—'}</span></span></button>`; }).join('')}</div></div></div>`;
      document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const close = () => { sh.classList.remove('on'); setTimeout(() => sh.remove(), 220); };
      sh.addEventListener('click', e => { const b = e.target.closest('[data-ls]'); if (b) { close(); go(b.dataset.ls); return; } if (e.target === sh || e.target.closest('[data-x]')) close(); });
    });
  }
  function lessonHtml(lang) {
    const o = ls.json(LKEY) || {}, n = LSD ? (LSD.lessons || []).length : 0, ok = LSD ? (LSD.lessons || []).filter(L => (o[L.id] || 0) >= 75).length : 0;
    if (!LSD) loadLs().then(() => { const el = document.getElementById('bvLs'); if (el && el.querySelector('[data-c4load]')) el.innerHTML = lessonHtml(lang); });
    const pic = `<svg viewBox="0 0 64 48"><path d="M10 18 32 8l22 10-22 10z" fill="#efe2f8" stroke="#6a2c91" stroke-width="2.2"/><path d="M18 22v8c0 3 6 6 14 6s14-3 14-6v-8" fill="none" stroke="#6a2c91" stroke-width="2.2"/></svg>`;
    return `<button type="button" class="mxb c4b mxwide" data-c4ls="list"${LSD ? '' : ' data-c4load="1"'}><span class="pic">${pic}</span><span class="tx"><b>${esc(tx(lang, 'lsList'))}</b><small>${esc(tx(lang, 'prog', { a: ok, b: n || '…' }))}</small><span class="c4bar"><i style="width:${n ? ok / n * 100 : 0}%"></i></span></span></button>`;
  }
  function lessonNext() { const o = ls.json(LKEY) || {}; const L = (LSD && LSD.lessons) || []; const f = L.find(x => (o[x.id] || 0) < 75) || L[0]; return f ? f.id : null; }

  /* ---------- the card ---------- */
  function levelInfo(n, lang) { const b = n <= 3 ? 0 : n <= 6 ? 1 : n <= 9 ? 2 : 3; return { name: 'Lv.' + n, desc: tx(lang, 'lv')[b], who: tx(lang, 'who')[b] }; }
  css();
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.cube4 = { mx: true, levels: 12, sides: true, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'],
    levelInfo, dailyHtml, dailyNext, bookSheet, lessonHtml, lessonSheet, lessonNext, pending: null, start, makeKit, SFX, tx, L14, loadPz, loadLs };
})();
