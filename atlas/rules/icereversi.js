/* =====================================================================
   カーリングリバーシ Curling Reversi — rules tour on the 3D table, told by ハウザラシ / Housel (the seal on the house,
   av/hauzarashi-1, atlas/avatars/boss/icereversi.js). The words: atlas/rules/icereversi-i18n.js (IR_RULES_I18N).
   Pages: hello · flick a disc onto the board · stop on a gold dot to flip · knock a white disc into the water · push your own
   disc to sandwich · two mistakes (watch: too hard, your own disc knocked off) · the house scores (tap a 3) · the wall rule
   (watch, on the walled board) · the end and the sweep → play.
   The board, the flick, the guides and the playback are the game's own (Atlas3D.icereversi.start with ctx.tour: the course
   sets the positions and judges each flick). The flicks that page asks for are helped a little: a flick near one that does
   the page's job (rim ±0.6 cells, angle ±0.15 rad, power ±20 %) is played as the nearest one that does.
   Contract: AtlasRules.icereversi = { start(ctx) → { stop(), panel } } — ctx = { el, Table3D, lang, panel, onStart(), onExit() }.
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/hauzarashi-1.webp';
  const boardOf = spec => { const b = new Int8Array(64); for (const [cells, p] of spec) for (const c of cells.split(' ')) { if (c) b[(+c[1] - 1) * 8 + 'abcdefgh'.indexOf(c[0])] = p; } return b; };
  const cellOf = c => (+c[1] - 1) * 8 + 'abcdefgh'.indexOf(c[0]);
  // a position at the end of a game (the 2D tour's): gaps where discs went into the water
  const endBoard = () => { const rows = ['.1211..1', '2221111.', '.21221.1', '1121221.', '22.21211', '.2212.22', '1112122.', '..1.22.2'], b = new Int8Array(64); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r * 8 + c] = rows[r][c] === '.' ? 0 : +rows[r][c]; return b; };
  const knocked = (r, c) => r.fell.filter(f => f.c === c && f.sq >= 0).length;
  const TOUCH = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  const PAGES = [
    { id: 'intro', board: [['d5 e4', 1], ['d4 e5', 2]] },
    { id: 'throw', kind: 'shot', board: [['d5 e4', 1], ['d4 e5', 2]], ok: r => r.cell >= 0, ng: () => 'throw.ng' },
    // (phones only — 2026-12-09 ユーザー「スマホに関する情報はPCだと不要、スマホだときちんと分割して」: moving the view with a finger and
    //  pinching were a second paragraph on the flick's page; on a phone they are a page of their own, tried on the board, and a
    //  computer never shows them)
    // (the mouse's own page, 2026-12-10 ユーザー「PCでも関係ないところをドラッグで盤の位置を移動できるように（ルールにも追記）」)
    { id: TOUCH ? 'view' : 'viewm', kind: 'view', board: [['d5 e4', 1], ['d4 e5', 2]] },
    { id: 'flip', kind: 'shot', board: [['c3 d4 e5 f6 d6', 1], ['d5 e4 c5 e6 f4 c4', 2]], targets: true, ok: r => r.by[1] > 0, n: r => r.by[1], ng: r => r.cell < 0 ? 'flip.ng0' : 'flip.ng', help: true },
    { id: 'knock', kind: 'shot', board: [['d5 e4 b2', 1], ['d4 e5 g3 g6', 2]], hl: ['g3', 'g6'], ok: r => knocked(r, 2) > 0, n: r => knocked(r, 2), ng: () => 'knock.ng', help: true },
    // a knocked disc sandwiches: black f4 knocked on to e4 closes d4 c4 against b4 (a4 behind keeps the row from sliding away)
    { id: 'push', kind: 'shot', board: [['b4 f4', 1], ['a4 c4 d4', 2]], hl: ['f4'], ok: r => r.steps.some(s => s.wave === 1), n: r => r.by[1], ng: () => 'push.ng', help: true },
    { id: 'water', kind: 'demo', board: [['d5 e4 b7 c7', 1], ['d4 e5 f3', 2]], shots: 'water' },
    { id: 'house', kind: 'tap', board: [['d4 b6 f3', 1], ['e5 g7 c5', 2]] },
    { id: 'wall', kind: 'demo', wall: true, board: [['e4 f6 g5', 1], ['e5 f4 b2', 2]], shots: 'wall' },
    { id: 'end', last: true, end: true },
  ].filter(Boolean);

  function start(ctx) {
    const T3 = ctx.Table3D, E = window.ICE, IRG = window.Atlas3D && Atlas3D.icereversi, I = window.IR_RULES_I18N || { UI: {}, HELLO: {}, VOICE: {} };
    const lang = ctx.lang, L = Object.assign({}, I.UI.en, I.UI[lang] || {}), VO = Object.assign({}, I.VOICE.en, I.VOICE[lang] || {});
    const IRT = (window.IR_I18N && (IR_I18N[lang] || IR_I18N.en)) || {}, IRE = (window.IR_I18N && IR_I18N.en) || {};
    const irt = (k, o) => { let s = IRT[k] != null ? IRT[k] : IRE[k] != null ? IRE[k] : ''; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const T = (k, o) => { let s = VO[k] == null ? '' : VO[k]; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const dbg = {};
    let stopped = false, step = 0, sub = 0, played = false, busy = false, timers = [], game = null, gWall = null, demoOn = false;
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const sleep = ms => new Promise(r => later(r, ms));
    const P = () => PAGES[step];
    const B0 = pg => pg.end ? endBoard() : boardOf(pg.board || []);
    const rulesOf = wall => ({ house: true, wall: !!wall, chain: false });

    /* ---------- the table: the game's own, driven page by page (a new one only when the wall rule changes) ---------- */
    const fitNow = () => { if (!game || !T3.fit) return; const d = game.tour.dims, port = innerHeight > innerWidth * 1.1; T3.fit(port ? { w: d.S + .6, d: d.S + 2.6, y: d.Y, pitch: 1.2 } : { w: d.S + 4.6, d: d.S + 6.4, y: d.Y, pitch: 1.12 }); };
    function ensureGame(wall) {
      if (game && gWall === !!wall) return;
      if (game) { try { game.stop(); } catch (e) {} game = null; }
      gWall = !!wall;
      game = IRG.start({ Table3D: T3, t: () => '', lang, mode: 'pvp', level: 1, side: 1, size: wall ? 1 : 0, el: ctx.el, hud: null, onEnd() {}, onTurn: null,
        tour: { onShot: r => shotDone(r), tap: (x, y) => tapAt(x, y), assist: (th, b) => assist(th, b) } });
      if (T3.play) T3.play(true);   // (Table3D.show puts the table back in the showcase's turning view: the wall page's board spun round — 2026-12-09)
      fitNow();
    }
    const onResize = () => { fitNow(); const w = lockW; lockH(); if (lockW !== w) part(); };
    // the view page: done once a finger has moved the view (a slide that the game lets the view take — Table3D.panGate) or two
    // fingers have pinched
    const vw = { pts: new Map() };
    const vDown = e => { const g = window.Table3D && Table3D.panGate; vw.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: !g || !!g(e) }); };
    const vMove = e => { const q = vw.pts.get(e.pointerId); if (!q || P().kind !== 'view' || played) return;
      if (vw.pts.size >= 2 ? Math.hypot(e.clientX - q.x, e.clientY - q.y) > 24 : q.pan && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 48) { vw.pts.clear(); ok(P().id + '.ok'); } };
    const vUp = e => vw.pts.delete(e.pointerId);
    const vWheel = () => { if (P().kind === 'view' && !played) ok(P().id + '.ok'); };
    ctx.el.addEventListener('pointerdown', vDown, true); ctx.el.addEventListener('pointermove', vMove, true); ctx.el.addEventListener('pointerup', vUp, true); ctx.el.addEventListener('pointercancel', vUp, true); ctx.el.addEventListener('wheel', vWheel, { passive: true });
    addEventListener('resize', onResize);

    // the help: the nearest flick round the player's that does the page's job (rim, angle and power steps), or the player's own
    function assist(th, b) {
      const pg = P(); dbg.inTh = th; dbg.outTh = th; if (!pg.help || !pg.ok) return th;
      const ru = rulesOf(gWall), sim = x => E.simulate(b, 1, x, { rules: ru });
      if (pg.ok(sim(th))) return th;
      const m = gWall ? 1 + E.R : E.R, AM = E.DIM.ANG_MAX;
      let best = null, bd = 1e9;
      for (let dt = -.6; dt <= .6001; dt += .1) for (let da = -.15; da <= .1501; da += .025) for (let dp = -.2; dp <= .2001; dp += .025) {
        const t = th.t + dt, a = th.a + da, p = th.p + dp;
        if (t < m || t > E.N - m || Math.abs(a) > AM || p < .02 || p > 1) continue;
        const d = Math.abs(dt) / .6 + Math.abs(da) / .15 + Math.abs(dp) / .2; if (d >= bd) continue;
        const x = { s: th.s, t, a, p }; if (pg.ok(sim(x))) { best = x; bd = d; }
      }
      dbg.outTh = best || th; return best || th;
    }
    // the two 'mistakes' and the two wall flicks, found by search so they keep working if the physics is retuned (the 2D tour's)
    function waterShots(b) {
      const ru = rulesOf(false); let lost = null, own = null;
      for (let p = .75; p > .3 && !lost; p -= .05) { const th = { s: 3, t: 7.5, a: 0, p }, r = E.simulate(b, 1, th, { rules: ru }); if (r.cell < 0 && !r.fell.some(f => f.sq >= 0)) lost = th; }
      for (let p = .9; p > .3 && !own; p -= .05) for (const a of [0, .03, -.03, .06, -.06]) { const th = { s: 3, t: 6.5, a, p }, r = E.simulate(b, 1, th, { rules: ru }); if (knocked(r, 1)) { own = th; break; } }
      return [lost, own].filter(Boolean);
    }
    function wallShots(b) {
      const ru = rulesOf(true); let bounce = null, hole = null;
      for (let p = .95; p > .4 && !bounce; p -= .025) for (const tt of [2.5, 5.5, 6.5]) { const th = { s: 0, t: tt, a: 0, p }, r = E.simulate(b, 1, th, { rules: ru, frames: true }); if (r.cell >= 0 && !r.fell.length && r.moves.length === 1 && r.events.some(e => e.k === 'wall') && (r.cell >> 3) < 6) { bounce = th; break; } }
      const q = 9, X = E.cellX(q), Y = E.cellY(q);
      for (const tt of [6.2, 5.6, 6.6, 5]) { if (hole) break; const x0 = tt, y0 = E.N + E.R, a = Math.atan2(X - x0, -(Y - y0));
        for (let p = .9; p > .35 && !hole; p -= .025) for (const da of [0, .01, -.01, .02, -.02]) { const th = { s: 2, t: tt, a: a + da, p }, r = E.simulate(b, 1, th, { rules: ru }); if (r.cell >= 0 && r.fell.length === 1 && r.fell[0].sq === q && r.moves.length === 1) { hole = th; break; } } }
      return [bounce, hole].filter(Boolean);
    }

    /* ---------- the guide panel (the shared .rgd look of every tour) ---------- */
    const el = document.createElement('div'); el.className = 'rgd'; el.dir = lang === 'ar' ? 'rtl' : 'ltr';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt=""></div><div class="bub"><div class="urm" role="status" aria-live="polite"></div><div class="nm">${L.name}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
      <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${L.back}</button><span class="dots"></span><button type="button" class="btn big" data-a="next">${L.next} ▶</button></div>`;
    ctx.panel.appendChild(el);
    const $ = s => el.querySelector(s);
    $('.dots').innerHTML = PAGES.map(() => '<i></i>').join('');
    const css = document.createElement('style');
    css.textContent = '.rgd .urm{position:absolute;left:12px;right:12px;bottom:calc(100% + 8px);display:flex;justify-content:center;pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s}.rgd .urm.on{opacity:1;transform:none}'
      + '.rgd .urm span{background:#fff0ee;color:#c23a2a;border:2px solid #f3c4bc;border-radius:14px;padding:6px 14px;font:800 14px/1.4 var(--round,inherit);box-shadow:0 6px 16px -8px rgba(120,30,0,.5);text-align:center}'
      + '.rgd .urh{display:grid;gap:6px;font-size:14px;line-height:1.6;color:#4a4f66}.rgd .urh .tg{display:flex;gap:6px;flex-wrap:wrap}.rgd .urh .tg span{padding:2px 10px;border-radius:99px;background:#e8f3fb;border:1.5px solid #b9d9ef;font-size:12.5px;font-weight:700}'
      + '.rgd .urt{background:#fff3c4;color:#7a4a00;border:2px solid #f0c24a;font-weight:900;box-shadow:0 3px 0 #e6b43a;animation:irP 1.6s ease-in-out infinite}@keyframes irP{50%{box-shadow:0 3px 0 #e6b43a,0 0 0 5px rgba(240,194,74,.28)}}'
      + '.rgd .tx .urh{margin-top:4px;cursor:default}.rgd .cnt .tag{text-wrap:balance}@media (max-width:600px){.rgd .cnt .tag{font-size:13px;letter-spacing:.02em;padding:4px 12px}}'
      + '@media (max-width:600px) and (max-height:720px){.rgd .tx{font-size:13.5px;line-height:1.55;min-height:0}.rgd .cnt{margin-top:4px}}';
    document.head.appendChild(css);
    // the guide's voice: a soft blip as the words type out (every guided course has it — common rule)
    let ACx = null;
    const blip = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(); if (ACx.state === 'suspended') ACx.resume(); const f = 430 + Math.random() * 200, t = ACx.currentTime, o = ACx.createOscillator(), g = ACx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < .5 ? 1.25 : .82), t + .06); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g); g.connect(ACx.destination); o.start(t); o.stop(t + .08); } catch (e) {} };
    let typeT = 0;
    function say(html) {
      const tx = $('.tx'); tx.innerHTML = window.TapWord ? TapWord.fix(html) : html; clearInterval(typeT);
      const nodes = []; (function walkN(nd) { nd.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walkN(c); }); })(tx);
      nodes.forEach(([nd]) => { nd.textContent = ''; });
      let ni = 0, ci = 0, bc = 0;
      typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let q = 0; q < 3; q++) { if (ni >= nodes.length) return clearInterval(typeT); const [nd, s] = nodes[ni]; const ch = s[ci]; nd.textContent = s.slice(0, ++ci); if (ch && !/[\s、。，．,.!?！？…—「」（）()]/.test(ch) && ++bc % 3 === 0) blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 22);
      tx.onclick = () => { clearInterval(typeT); nodes.forEach(([nd, s]) => { nd.textContent = s; }); };
      const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
    }
    const cnt = html => { $('.cnt').innerHTML = html || ''; msg(''); };
    const tag = (html, bg, col) => `<span class="tag" style="white-space:normal;height:auto;line-height:1.35;display:inline-block${bg ? `;background:${bg};color:${col}` : ''}">${html}</span>`;
    const task = html => `<span class="tag urt" style="white-space:normal;height:auto;line-height:1.4;display:inline-block;background:#fff3c4;color:#7a4a00;border:2px solid #f0c24a">${html}</span>`;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const chips = () => `<div class="urh"><div class="tg"><span>📍 ${esc(irt('intro.origin'))}</span><span>👥 ${esc(irt('intro.players'))}</span><span>⏱ ${esc(irt('intro.time'))}</span></div></div>`;
    const endCap = () => { const b = endBoard(), [x, o] = E.points(b, rulesOf(false)); return irt('tr.end.cap', { b: x, w: o, c: irt(x > o ? 'black' : 'white') }); };
    let msgT = 0;
    function msg(html) { const m = $('.urm'); clearTimeout(msgT); m.innerHTML = html || ''; m.classList.toggle('on', !!html); if (html) msgT = setTimeout(() => m.classList.remove('on'), 3400); }
    const SNDbad = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; const C = ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(), t = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(220, t + .22); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .26); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + .28); } catch (e) {} };
    const SNDgood = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; const C = ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(), t0 = C.currentTime; [660, 880, 1320].forEach((f, i) => { const t = t0 + i * .07, o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + .27); }); } catch (e) {} };
    function ng(text) { msg(`<span>${text}</span>`); SNDbad(); const b = $('.bub'); if (b.animate) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
    const waiting = () => P().id !== 'intro' && !P().last && !played && lastSub();
    function buttons() {
      const pg = P(), wait = waiting();
      $('[data-a=back]').style.visibility = step || sub ? '' : 'hidden';
      const nx = $('[data-a=next]');
      nx.textContent = (window.TapWord ? TapWord.fix : x => x)(pg.last && lastSub() ? L.start + ' ▶' : wait ? (pg.kind === 'demo' ? L.watch : L.tapIt) : L.next + ' ▶');
      const hold = wait && (pg.kind !== 'demo' || demoOn); nx.disabled = hold; nx.classList.toggle('wait', hold);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      const [pn, pa] = partCount(); $('.pg').textContent = `${pn} / ${pa}`;
      let ag = el.querySelector('[data-a=again]');
      if (pg.last && lastSub() && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + L.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => go(0); }
      if (!(pg.last && lastSub()) && ag) ag.remove();
    }
    const bodyOf = pg => pg.id === 'intro' ? (I.HELLO[lang] || I.HELLO.en) : `<b>${T(pg.id + '.t')}</b>　${T(pg.id + '.b', { n: E.STOCK, s: E.SWEEP })}`;
    // phones: a page's words come in a few short parts (つぎへ goes through them), so the bubble stays small and the board big —
    // 2026-12-10 ユーザー「スマホルールコース、文字数多すぎて盤が小さく表示されてしまう。程よく分割してください」. Cut between
    // sentences (a sentence too long for a part, at its commas), never inside a <b>; packed into the fewest parts that fit, as even
    // as they go. What fits: the bubble one height on every part (BUDGET: 3 lines of words + the tallest task line), and the board
    // framed above the whole panel (data-fit-whole, app.js fitStage), so it stays put from part to part. A part with no task line
    // under it (the hello, the end) fills that room with words — 2026-12-10 ユーザー「これは統合できそう＆1/10が続いてるので
    // ページ数を適正値にしてください」: the hello's chips share its last part, and the page count counts the parts.
    // The task line stays under every part (the board can be tried at once); a computer shows each page whole.
    const BUDGET_LINES = 3;
    const splitOn = () => innerWidth <= 600 || innerHeight <= 520;
    const SENT = /([。！？]+|[.!?।؟…]+(?=[」』）)"'’”]*(?:\s+(?!\p{Ll})|$)))[」』）)"'’”]*\s*/gu, CLAUSE = /([、，；：]|[,;:](?=\s)|\s[—–](?=\s))\s*/gu;
    function cutAt(html, re) {   // the pieces keep their own spaces: joined with '' they give the words back as written
      const out = []; let cur = '', depth = 0;
      for (const tk of html.match(/<[^>]*>|[^<]+/g) || []) {
        if (tk[0] === '<') { depth += tk[1] === '/' ? -1 : /\/>$|^<br/i.test(tk) ? 0 : 1; cur += tk; continue; }
        if (depth > 0) { cur += tk; continue; }
        re.lastIndex = 0; let last = 0;
        while (re.exec(tk)) { cur += tk.slice(last, re.lastIndex); last = re.lastIndex; if (cur.trim()) out.push(cur); cur = ''; }
        cur += tk.slice(last);
      }
      if (cur.trim()) out.push(cur);
      return out.length ? out : [html];
    }
    const txLH = tx => parseFloat(getComputedStyle(tx).lineHeight) || 24;
    let partsW = 0, partsC = new Map(), budget = 0;
    function partsOf(pg) {
      if (!splitOn()) return [bodyOf(pg)];
      const bub = $('.bub'), tx = $('.tx'), cn = $('.cnt'), w = bub.clientWidth; if (!w) return [bodyOf(pg)];
      if (w !== partsW) { partsW = w; partsC = new Map(); budget = 0; }
      if (partsC.has(pg.id)) return partsC.get(pg.id);
      // measured on the bubble itself (its words and its foot), unlocked for the while
      const keep = [tx.innerHTML, cn.innerHTML, bub.style.minHeight, tx.style.minHeight], fx = window.TapWord ? TapWord.fix : x => x;
      bub.style.minHeight = ''; tx.style.minHeight = '0';
      const bubOf = (t, c) => { tx.innerHTML = fx(t.trim()); cn.innerHTML = c; return bub.offsetHeight; };
      if (!budget) {   // 3 lines of words over the tallest task line of the course
        tx.style.minHeight = Math.ceil(txLH(tx) * BUDGET_LINES) + 'px';
        PAGES.forEach(q => { if (q.id !== 'intro' && !q.last) budget = Math.max(budget, bubOf('', task(`👆 ${T(q.id + '.k')}`))); });
        tx.style.minHeight = '0'; budget += 1;
      }
      const head = pg.id === 'intro' ? '' : `<b>${T(pg.id + '.t')}</b>　`;
      // the units: sentences; one too tall alone, its clauses packed greedily
      const S = [];
      cutAt(pg.id === 'intro' ? bodyOf(pg) : T(pg.id + '.b', { n: E.STOCK, s: E.SWEEP }), SENT).forEach(st => {
        const f = footOf(pg, false);
        if (bubOf((S.length ? '' : head) + st, f) <= budget) return S.push(st);
        let cur = ''; cutAt(st, CLAUSE).forEach(c => { if (cur && bubOf((S.length ? '' : head) + cur + c, f) > budget) { S.push(cur); cur = ''; } cur += c; }); if (cur) S.push(cur);
      });
      const n = S.length, H = {}, h = (i, j) => { const k = i + ',' + j; if (H[k] == null) H[k] = bubOf((i ? '' : head) + S.slice(i, j).join(''), footOf(pg, j === n)); return H[k]; };
      // fewest parts that fit (a unit too long for one part stands alone), then the most even (the smallest tallest part)
      const best = [{ k: 0, mx: 0, cut: [] }];
      for (let j = 1; j <= n; j++) {
        let b = null;
        for (let i = 0; i < j; i++) { const hh = h(i, j); if (hh > budget && j - i > 1) continue; const p = best[i], c = { k: p.k + 1, mx: Math.max(p.mx, hh), cut: p.cut.concat(i) }; if (!b || c.k < b.k || (c.k === b.k && c.mx < b.mx)) b = c; }
        best[j] = b;
      }
      tx.innerHTML = keep[0]; cn.innerHTML = keep[1]; bub.style.minHeight = keep[2]; tx.style.minHeight = keep[3];
      const cut = best[n].cut.concat(n), parts = [];
      for (let q = 0; q + 1 < cut.length; q++) parts.push(((q ? '' : head) + S.slice(cut[q], cut[q + 1]).join('')).trim());
      partsC.set(pg.id, parts); return parts;
    }
    // the page count: every part of every page (phones), the place of the part on show
    const partCount = () => { let all = 0, at = 0; PAGES.forEach((q, i) => { const k = partsOf(q).length; if (i < step) at += k; all += k; }); return [at + sub + 1, all]; };
    const lastSub = () => sub >= partsOf(P()).length - 1;
    // what the bubble's foot shows under a page's part: the task under every part; the chips (hello) and the end's score under the last
    const footOf = (pg, last) => pg.id === 'intro' ? (last ? chips() : '') : pg.last ? (last ? tag('🏁 ' + esc(endCap()), '#e8f3fb', '#1f5a8a') : '') : task(`👆 ${T(pg.id + '.k')}`);
    let lockW = 0;
    function lockH() {
      const bub = $('.bub'), tx = $('.tx'), cn = $('.cnt'), w = bub.clientWidth; if (!w || w === lockW) return; lockW = w;
      tx.style.minHeight = splitOn() ? '0' : ''; el.dataset.fitWhole = splitOn() ? '1' : '';   // (phones: the bubble keeps one height and the board is framed above all of it)
      const keep = [tx.innerHTML, cn.innerHTML]; bub.style.minHeight = ''; let mx = 0;
      const meas = (t, c) => { tx.innerHTML = t; cn.innerHTML = c; mx = Math.max(mx, bub.offsetHeight); };
      PAGES.forEach(pg => { const ps = partsOf(pg); ps.forEach((t, i) => { const last = i === ps.length - 1; meas(t, footOf(pg, last)); if (!pg.last && pg.id !== 'intro') meas(t, tag(`✓ ${T(pg.id + '.ok', { n: 3 })}`)); }); });
      tx.innerHTML = keep[0]; cn.innerHTML = keep[1]; bub.style.minHeight = mx + 'px';
    }

    /* ---------- pages ---------- */
    function setPage() {
      const pg = P();
      game.tour.set(B0(pg), { targets: !!pg.targets, hl: (pg.hl || []).map(cellOf), play: pg.kind === 'shot' && !played, n: 2 });
    }
    function go(nn) {
      step = Math.max(0, Math.min(PAGES.length - 1, nn)); sub = 0; played = false; busy = false; demoOn = false;
      timers.forEach(clearTimeout); timers = [];
      const pg = P(); lockH(); cnt('');
      ensureGame(pg.wall); setPage();
      part();
    }
    // a page's part on show (phones: つぎへ / もどる step through the parts before the page changes)
    function part(n) {
      const pg = P(), ps = partsOf(pg); if (n != null) sub = Math.max(0, Math.min(ps.length - 1, n)); else sub = Math.min(sub, ps.length - 1);
      say(ps[sub]); if (!played) cnt(footOf(pg, lastSub()));
      buttons();
    }
    function ok(key, o) {
      played = true; busy = false; demoOn = false;
      cnt(tag(`✓ ${T(key, o)}`, '#e8f8ee', '#16784a')); SNDgood(); buttons();
      if (!P().last && lastSub()) {   // (solved before the last part: no moving on by itself — つぎへ reads the rest first)
        const s0 = step, ms = 1800 + Math.min(3200, T(key, o).replace(/<[^>]+>/g, '').length * 45);
        if (window.AtlasRgdTimer) AtlasRgdTimer($('[data-a=next]'), ms, () => step === s0);
        later(() => { if (step === s0 && played) go(step + 1); }, ms);
      }
    }
    function shotDone(r) {
      if (stopped) return;
      const pg = P(), s0 = step; if (pg.kind !== 'shot' || played) return;
      if (pg.ok(r)) return ok(pg.id + '.ok', { n: pg.n ? pg.n(r) : 0 });
      ng(T(pg.ng(r)));
      later(() => { if (step === s0 && !played) setPage(); }, 1500);
    }
    function tapAt(x, y) {
      const pg = P(); if (stopped || played) return;
      if (pg.kind === 'demo') return demo();
      if (pg.kind !== 'tap') return;
      if (x < 0 || y < 0 || x >= E.N || y >= E.N) return;
      const q = Math.floor(y) * 8 + Math.floor(x), b = B0(pg); if (!b[q]) return;
      if (E.HOUSE[q] === 3) ok('house.ok'); else ng(T('house.ng', { n: E.HOUSE[q] }));
    }
    async function demo() {
      const pg = P(); if (demoOn || played || pg.kind !== 'demo') return;
      demoOn = true; buttons(); cnt('');
      const s0 = step, b0 = B0(pg), list = pg.shots === 'wall' ? wallShots(b0) : waterShots(b0);
      for (const th of list) {
        if (stopped || step !== s0) return;
        setPage(); await sleep(450); if (stopped || step !== s0) return;
        await game.tour.show(th); if (stopped || step !== s0) return;
        await sleep(900);
      }
      if (stopped || step !== s0) return;
      ok(pg.id + '.ok');
    }
    $('[data-a=next]').onclick = () => { if (!lastSub()) part(sub + 1); else if (P().last) ctx.onStart(); else if (P().kind === 'demo' && !played) demo(); else go(step + 1); };
    const back = () => { if (sub) part(sub - 1); else if (step) go(step - 1); };
    $('[data-a=back]').onclick = () => { if (sub && !(P().last && lastSub())) part(sub - 1); else if ((!step || P().last) && ctx.onExit) ctx.onExit(); else back(); };   // (the last page's もどる: back to the 3D view — the common rule, 2026-11-17)
    const onKey = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (!nx.disabled && !(e.key === 'ArrowRight' && P().last && lastSub())) nx.click(); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); back(); }
    };
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on'));
    ensureGame(false); if (T3.play) T3.play(true); fitNow(); game.tour.set(B0(PAGES[0]), {});
    say('…'); buttons();
    later(() => go(0), 300);
    const sess = {
      stop() { stopped = true; clearInterval(typeT); timers.forEach(clearTimeout); if (game) { try { game.stop(); } catch (e) {} game = null; } removeEventListener('resize', onResize); ctx.el.removeEventListener('pointerdown', vDown, true); ctx.el.removeEventListener('pointermove', vMove, true); ctx.el.removeEventListener('pointerup', vUp, true); ctx.el.removeEventListener('pointercancel', vUp, true); ctx.el.removeEventListener('wheel', vWheel); document.removeEventListener('keydown', onKey, true); el.remove(); css.remove(); },
      panel: el,
      _debug: { dbg, step: () => step, sub: () => sub, parts: () => PAGES.map(partsOf), played: () => played, go, game: () => game, demo, assist: th => assist(th, game.tour.G().board) },
    };
    window.__rulesSess = sess;
    return sess;
  }
  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.icereversi = { start };
})();
