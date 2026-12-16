/* =====================================================================
   モグラたたきリバーシ Whack-a-Mole Reversi — rules tour on the 3D table, told by ピコモグ / Pikomole (a mole in a
   black-and-white helmet, av/pikomogu-1). The words: atlas/rules/molereversi-i18n.js (MR_RULES_I18N).
   Pages: hello · whack a black helmet (a disc goes in, flips) · a half helmet (both may play: first come) · a white helmet
   (try it: it spends the wave's whack) · the waves (one whack a wave: pick the mole that flips the most) · let a mole
   go (it puts the disc itself on its way down) · a short rally against
   the Lv.1 AI (3 plays) · the end (the last mole → the count) → play.
   The table, the moles and the hammer are the game's own (Atlas3D.molereversi.start with ctx.tour: no spawner, no AI,
   the course puts the moles itself and hears every whack).
   Contract: AtlasRules.molereversi = { start(ctx) → { stop(), panel } } — ctx = { el, Table3D, lang, panel, onStart(), onExit() }.
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/pikomogu-1.webp';
  const B = rows => { const b = new Int8Array(64); rows.forEach((r, i) => { for (let c = 0; c < 8; c++) b[i * 8 + c] = r[c] === '.' ? 0 : +r[c]; }); return b; };
  const START = ['........', '........', '........', '...21...', '...12...', '........', '........', '........'];
  // (found by search over random games: one square both may play — e6; a middle game; one empty square left, black's)
  const BOTH = ['........', '........', '...1....', '..2222..', '.11111..', '.....21.', '........', '........'];
  const MID = ['........', '....2...', '.1.222..', '..12222.', '.12122..', '.211111.', '......1.', '........'];
  const END = ['11111.21', '11122222', '11222121', '12112211', '12221111', '12122121', '12212221', '22222221'];
  const PAGES = [
    { id: 'intro', b: START },
    { id: 'put', b: START, moles: 1 },
    { id: 'both', b: BOTH, moles: 3 },
    { id: 'wrong', b: START, moles: 2 },
    { id: 'wave', b: MID, moles: 1, max: 3 },
    // a mole let go: on its way down it puts the disc itself (waves: one move a wave, whack or not)
    { id: 'auto', b: MID, moles: 1, max: 1, wave: 1, rule: { LIFE: 1.9 } },
    { id: 'rally', b: MID, live: 1 },
    { id: 'end', b: END, moles: 1 },
    { id: 'last', b: END, last: true },
  ];

  function start(ctx) {
    const T3 = ctx.Table3D, E = window.MoleEngine, MG = window.Atlas3D && Atlas3D.molereversi, lang = ctx.lang;
    const I = window.MR_RULES_I18N || {}, L = I[lang] || I.en;
    const fill = (s, o) => { s = String(s == null ? '' : s); if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const PG = pg => L[pg.id];   // [say, task, ok, (ng | mid), (task 2)]
    let stopped = false, step = 0, played = false, timers = [], game = null, sub = 0, puts = 0, best = 0;
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const P = () => PAGES[step];

    /* ---------- the table: the game's own ---------- */
    game = MG.start({ Table3D: T3, t: () => '', lang, mode: 'ai', level: 1, el: ctx.el, hud: null, onEnd() {}, onTurn: null,
      tour: { onHit: (c, sq, r) => hitDone(c, sq, r), onOver: r => overDone(r), onAuto: c => { if (!stopped && !played && P().id === 'auto' && c === 1) ok(PG(P())[2]); } } });
    if (T3.play) T3.play(true);
    const fitNow = () => { if (!game || !T3.fit) return; const d = game.tour.dims, port = innerHeight > innerWidth * 1.1; T3.fit(port ? { w: d.S + .6, d: d.S + 2.6, y: d.Y, pitch: 1.25 } : { w: d.S + 2.6, d: d.S + 3.6, y: d.Y, pitch: 1.12 }); };
    const onResize = () => { fitNow(); lockH(); };
    addEventListener('resize', onResize);
    fitNow();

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
      + '.rgd .urh .tg{display:flex;gap:6px;flex-wrap:wrap}.rgd .urh .tg span{padding:2px 10px;border-radius:99px;background:#f6ecdf;border:1.5px solid #e0c4a2;font-size:12.5px;font-weight:700}'
      + '.rgd .urt{animation:mrP 1.6s ease-in-out infinite}@keyframes mrP{50%{box-shadow:0 3px 0 #e6b43a,0 0 0 5px rgba(240,194,74,.28)}}'
      + '@media (max-width:600px) and (max-height:720px){.rgd .tx{font-size:13.5px;line-height:1.55;min-height:0}.rgd .cnt{margin-top:4px}}';
    document.head.appendChild(css);
    // the guide's voice: a soft blip as the words type out (every guided course has it — common rule)
    let ACx = null;
    const blip = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(); if (ACx.state === 'suspended') ACx.resume(); const f = 430 + Math.random() * 200, t = ACx.currentTime, o = ACx.createOscillator(), g = ACx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < .5 ? 1.25 : .82), t + .06); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g); g.connect(ACx.destination); o.start(t); o.stop(t + .08); } catch (e) {} };
    const SNDbad = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; const C = ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(), t = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(220, t + .22); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .26); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + .28); } catch (e) {} };
    const SNDgood = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return; const C = ACx = ACx || window.__atlasAC || new (window.AudioContext || window.webkitAudioContext)(), t0 = C.currentTime; [660, 880, 1320].forEach((f, i) => { const t = t0 + i * .07, o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + .27); }); } catch (e) {} };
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
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const tag = (html, bg, col) => `<span class="tag" style="white-space:normal;height:auto;line-height:1.35;display:inline-block${bg ? `;background:${bg};color:${col}` : ''}">${html}</span>`;
    const task = html => `<span class="tag urt" style="white-space:normal;height:auto;line-height:1.4;display:inline-block;background:#fff3c4;color:#7a4a00;border:2px solid #f0c24a;box-shadow:0 3px 0 #e6b43a;font-weight:900">${html}</span>`;
    const chips = () => `<div class="urh"><div class="tg">${(L.c || []).map(s => `<span>${esc(s)}</span>`).join('')}</div></div>`;
    let msgT = 0;
    const cnt = html => { $('.cnt').innerHTML = html || ''; msg(''); };
    function msg(html) { const m = $('.urm'); clearTimeout(msgT); m.innerHTML = html || ''; m.classList.toggle('on', !!html); if (html) msgT = setTimeout(() => m.classList.remove('on'), 3400); }
    function ng(text) { msg(`<span>${text}</span>`); SNDbad(); const b = $('.bub'); if (b.animate) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
    const waiting = () => !!P().moles || !!P().live ? !played : false;
    function buttons() {
      const pg = P(), wait = waiting();
      $('[data-a=back]').style.visibility = step ? '' : 'hidden';
      const nx = $('[data-a=next]');
      nx.textContent = (window.TapWord ? TapWord.fix : x => x)(pg.last ? L.start + ' ▶' : wait ? L.wait : L.next + ' ▶');
      nx.disabled = wait; nx.classList.toggle('wait', wait);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      $('.pg').textContent = `${step + 1} / ${PAGES.length}`;
      let ag = el.querySelector('[data-a=again]');
      if (pg.last && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + L.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => go(0); }
      if (!pg.last && ag) ag.remove();
    }
    const bodyOf = pg => pg.id === 'intro' || pg.last ? L[pg.id] : PG(pg)[0];
    // the bubble keeps the height of its tallest page (no jumping)
    let lockW = 0;
    function lockH() {
      const bub = $('.bub'), tx = $('.tx'), cn = $('.cnt'), w = bub.clientWidth; if (!w || w === lockW) return; lockW = w;
      const keep = [tx.innerHTML, cn.innerHTML]; bub.style.minHeight = ''; let mx = 0;
      const meas = (t, c) => { tx.innerHTML = t; cn.innerHTML = c; mx = Math.max(mx, bub.offsetHeight); };
      PAGES.forEach(pg => {
        if (pg.id === 'intro') return meas(bodyOf(pg), chips());
        if (pg.last) return meas(bodyOf(pg), '');
        const W = PG(pg); [W[1], W[2], W[4]].filter(Boolean).forEach(s => meas(bodyOf(pg), task('🔨 ' + fill(s, { n: 3, b: 40, w: 24 }))));
      });
      tx.innerHTML = keep[0]; cn.innerHTML = keep[1]; bub.style.minHeight = mx + 'px';
    }

    /* ---------- the moles of a page ---------- */
    // kinds: 1 black's squares, 2 white's, 3 both (a page's moles go on every square of that kind, up to max)
    function putMoles(kind, max) {
      const G = game.tour.G(); let n = 0;
      const sqs = []; for (let s = 0; s < 64; s++) if (G.kinds[s] === kind && !E.moleAt(G, s)) sqs.push(s);
      // the squares nearest the middle first (easy to see)
      sqs.sort((a, b) => Math.hypot((a & 7) - 3.5, (a >> 3) - 3.5) - Math.hypot((b & 7) - 3.5, (b >> 3) - 3.5));
      for (const s of sqs) { if (max && n >= max) break; if (game.tour.mole(s)) n++; }
      return n;
    }
    function setPage() {
      const pg = P(); sub = 0; puts = 0;
      game.tour.set(B(pg.b), { hits: pg.hits || [0, 0], wave: pg.wave, rule: pg.rule });
      if (pg.moles) later(() => { if (P() === pg && !played) { putMoles(pg.moles, pg.max); if (pg.id === 'wave') { const G = game.tour.G(); best = Math.max(0, ...G.moles.filter(m => !m.gone).map(m => E.flips(G.board, m.sq, 1).length)); } } }, 300);
      if (pg.live) later(() => { if (P() === pg && !played) game.tour.live(pg.live); }, 600);
    }
    function go(nn) {
      step = Math.max(0, Math.min(PAGES.length - 1, nn)); played = false;
      timers.forEach(clearTimeout); timers = [];
      const pg = P(); lockH(); cnt('');
      setPage();
      say(bodyOf(pg));
      if (pg.id === 'intro') cnt(chips());
      else if (!pg.last) cnt(task('🔨 ' + fill(PG(pg)[1], { n: 0 })));
      buttons();
    }
    function ok(text) {
      played = true; cnt(tag(`✓ ${text}`, '#e8f8ee', '#16784a')); SNDgood(); buttons();
      if (P().live) game.tour.set(game.tour.G().board, { hits: [0, 0], instant: true });   // (the rally stops: no more moles, no AI)
      if (!P().last) {
        const s0 = step, ms = 1100 + Math.min(1700, text.replace(/<[^>]+>/g, '').length * 28);   // (2026-12-16 ユーザー「次へが機能するまでの時間が長い」: shorter, and 次へ works at once)
        if (window.AtlasRgdTimer) AtlasRgdTimer($('[data-a=next]'), ms, () => step === s0);
        later(() => { if (step === s0 && played) go(step + 1); }, ms);
      }
    }
    function hitDone(c, sq, r) {
      if (stopped || played) return;
      const pg = P(), W = PG(pg); if (!W || pg.last || pg.id === 'intro') return;
      if (c !== 1) return;
      const s0 = step;
      if (r.r === 'miss') return ng(L.wrong[3]);
      if (pg.id === 'put' && r.r === 'put') return ok(fill(W[2], { n: r.flips.length }));
      if (pg.id === 'both' && r.r === 'put') return ok(W[2]);
      if (pg.id === 'wrong' && r.r === 'stun') return ok(W[2]);
      if (pg.id === 'wave') {
        if (r.r !== 'put') return;
        if (r.flips.length >= best) return ok(fill(W[2], { n: r.flips.length }));
        ng(W[3]); later(() => { if (step === s0 && !played) setPage(); }, 900);
        return;
      }
      if (pg.id === 'auto') { if (r.r === 'put' || r.r === 'stun') { ng(W[3]); later(() => { if (step === s0 && !played) setPage(); }, 900); } return; }
      if (pg.id === 'rally' && r.r === 'put') { puts++; if (puts >= 3) return ok(W[2]); cnt(task('🔨 ' + fill(W[1], { n: puts }))); return; }
      if (pg.id === 'end') return;   // (the count comes with the end of the game)
      if (r.r === 'stun') { ng(L.wrong[0].replace(/<[^>]+>/g, '').split(/[。.!！]/)[0]); later(() => { if (step === s0 && !played) setPage(); }, 900); }
    }
    function overDone(r) {
      if (stopped || played || P().id !== 'end') return;
      ok(fill(PG(P())[2], { b: r.b, w: r.w }));
    }
    $('[data-a=next]').onclick = () => { if (P().last) ctx.onStart(); else go(step + 1); };
    $('[data-a=back]').onclick = () => { if ((!step || P().last) && ctx.onExit) ctx.onExit(); else if (step) go(step - 1); };   // (the last page's もどる: back to the 3D view — the common rule)
    const onKey = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (!nx.disabled && !(e.key === 'ArrowRight' && P().last)) nx.click(); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (step) go(step - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on'));
    say('…'); buttons();
    later(() => go(0), 300);
    const sess = {
      stop() { stopped = true; clearInterval(typeT); timers.forEach(clearTimeout); if (game) { try { game.stop(); } catch (e) {} game = null; } removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey, true); css.remove(); el.remove(); },
      panel: el,
      _debug: { step: () => step, played: () => played, go, game: () => game },
    };
    window.__rulesSess = sess;
    return sess;
  }
  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.molereversi = { start };
})();
