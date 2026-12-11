/* =====================================================================
   ライアーダイス rules — a guided tour on the 3D table (the cloth and dice chosen in the portal, atlas/models/liarsdice.js), told by
   ラシャモ / Baizemo (a living table of green baize, av/rashamo-1, 2026-12-05; formerly ダイスン, the gacha's dice dog). The words are the 2D page's own rules tour (card/liarsdice/i18n.js r.*, 14
   languages, read into a sandbox) with the table acting each step out: every cup shaken and turned over, your cup lifted (a task:
   tap it), a bid at a seat, a raise, a dudo — every cup lifted and the dice that count lit one by one —, the ones counted as wild,
   calza, palifico, the lost die and the end. Four seats, Perudo rules (card/liarsdice/engine.js).
   Contract: AtlasRules.liarsdice = { start(ctx) → { stop(), panel } }; ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/rashamo-1.webp', BASE = '../card/liarsdice/';
  const NAME = { ja: 'ラシャモ', en: 'Baizemo', zh: '绒布台', 'zh-TW': '絨布台', ko: '라샤모', es: 'Baizemo', fr: 'Baizemo', pt: 'Baizemo', de: 'Baizemo', ru: 'Рашамо', tr: 'Baizemo', id: 'Baizemo', hi: 'राशामो', ar: 'راشامو' };
  const UI = {
    ja: { next: 'つぎへ', back: 'もどる', start: '対局してみる', again: 'もういちど', tap: 'あなたのカップをタップ' }, en: { next: 'Next', back: 'Back', start: 'Play a game', again: 'Again', tap: 'Tap your cup' },
    zh: { next: '下一步', back: '返回', start: '来玩一局', again: '再来一次', tap: '点你的骰盅' }, 'zh-TW': { next: '下一步', back: '返回', start: '來玩一局', again: '再來一次', tap: '點你的骰盅' },
    ko: { next: '다음', back: '이전', start: '대국해 보기', again: '다시 한 번', tap: '내 컵을 탭' }, es: { next: 'Siguiente', back: 'Atrás', start: 'Jugar una partida', again: 'Otra vez', tap: 'Toca tu cubilete' },
    fr: { next: 'Suivant', back: 'Retour', start: 'Jouer une partie', again: 'Encore', tap: 'Touchez votre gobelet' }, pt: { next: 'Próximo', back: 'Voltar', start: 'Jogar uma partida', again: 'De novo', tap: 'Toque no seu copo' },
    de: { next: 'Weiter', back: 'Zurück', start: 'Eine Partie spielen', again: 'Nochmal', tap: 'Tippe auf deinen Becher' }, ru: { next: 'Далее', back: 'Назад', start: 'Сыграть партию', again: 'Ещё раз', tap: 'Нажмите на свой стакан' },
    tr: { next: 'İleri', back: 'Geri', start: 'Bir oyun oyna', again: 'Tekrar', tap: 'Kupana dokun' }, id: { next: 'Lanjut', back: 'Kembali', start: 'Main satu permainan', again: 'Lagi', tap: 'Ketuk gelasmu' },
    hi: { next: 'आगे', back: 'पीछे', start: 'एक खेल खेलें', again: 'फिर से', tap: 'अपना कप टैप करें' }, ar: { next: 'التالي', back: 'رجوع', start: 'العب مباراة', again: 'مرة أخرى', tap: 'المس كوبك' },
  };
  // the steps: the 2D tour's words (k: the r.* key), what the table shows (show), the one task (tap your cup)
  const STEPS = [{ k: 'about', show: 'deal' }, { k: 'peek', show: 'peek', act: 'cup' }, { k: 'bid', show: 'bid' }, { k: 'raise', show: 'raise' }, { k: 'dudo', show: 'dudo' }, { k: 'wild', show: 'wild' },
    { k: 'calza', show: 'calza' }, { k: 'pal', show: 'pal' }, { k: 'win', show: 'win' }, { k: 'howwin', show: 'end', last: true }];
  const HANDS = [[1, 3, 3, 5, 6], [2, 3, 4, 4, 6], [1, 3, 5, 5, 6], [2, 2, 3, 4, 6]];   // you, left, far, right — five 3s on the table (2 · 1 · 1 · 1), seven with the ones (+ 1 · 1)
  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    return { chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)), blip: () => { const f = 480 + Math.random() * 220; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); }, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; } };
  })();
  let I18 = null, iP = null;
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const loadI18 = () => I18 ? Promise.resolve() : iP || (iP = Promise.all(['i18n.js?v=3', 'i18n-more.js?v=3'].map(f => fetch(BASE + f).then(r => r.text()).catch(() => ''))).then(src => { const w = { I18N: {} }; LANGS.forEach(l => { w.I18N[l] = {}; }); src.forEach(t => { try { new Function('window', 'I18N', t)(w, w.I18N); } catch (e) {} }); I18 = w.I18N; }));

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, L3 = T3.liarsdice, U0 = UI[ctx.lang] || UI.en, SND = window.Atlas3D && Atlas3D.liarsdice ? Atlas3D.liarsdice.SND : null;
    if (window.Atlas3D && Atlas3D.liarsdice && Atlas3D.liarsdice.css) Atlas3D.liarsdice.css();
    const W = k => (I18 && ((I18[ctx.lang] && I18[ctx.lang][k]) || (I18.en && I18.en[k]))) || '';
    const table = L3.table(); T3.show('liarsdice', table); T3.play(true);
    const U = table.userData, Y = U.top, N = 4;
    if (T3.fit) T3.fit(innerHeight > innerWidth * 1.15 ? { w: U.W + .4, d: U.H + 2.4, y: Y + .3, pitch: 1.0 } : { w: U.W + .2, d: U.H + 1.6, y: Y + .3, pitch: 1.0 });
    let step = 0, stopped = false, played = false, timers = [], typeT = 0, run = 0;
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const sleep = ms => new Promise(r => later(r, ms));
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const faceImg = f => `<img style="width:1.1em;height:1.1em;vertical-align:-.2em" src="${BASE}img/die-${T3.PIECES && T3.PIECES.liarsdice ? T3.PIECES.liarsdice.get() : 'bone'}-${f}.webp" alt="${f}">`;
    const bidTxt = (q, f) => (W('bid.txt') || '{q} × {f}').replace('{q}', q).replace('{f}', faceImg(f));
    /* ---------- the table: four cups, the dice, the bubbles ---------- */
    const seats = HANDS.map((h, i) => { const [x, z, a] = L3.seat(i, N), c = L3.cup(i); c.position.set(x, Y, z); c.rotation.y = a; table.add(c); return { x, z, a, cup: c, dice: [], lifted: false, hand: h.slice() }; });
    const bubs = seats.map(() => { const b = document.createElement('div'); b.className = 'ldseat'; b.innerHTML = '<div class="bub" hidden></div>'; (ctx.el.parentNode || document.body).appendChild(b); return b; });
    let raf = 0; (function place() { if (stopped) return; raf = requestAnimationFrame(place); seats.forEach((s, i) => { const p = T3.project(s.x, s.z, Y + L3.CUP.h + .35); if (p) { bubs[i].style.left = p.x + 'px'; bubs[i].style.top = p.y + 'px'; } }); })();
    const bubble = (i, html, cls) => { const b = bubs[i].querySelector('.bub'); b.hidden = !html; b.className = 'bub' + (cls ? ' ' + cls : ''); b.innerHTML = html || ''; };
    function placeDice(i, open) {
      const s = seats[i]; s.dice.forEach(d => table.remove(d)); s.dice = [];
      s.hand.forEach((f, k) => { const d = L3.die(f), a = s.a + k / s.hand.length * Math.PI * 2 + .4;
        if (i === 0 && open) d.position.set(s.x + (k - (s.hand.length - 1) / 2) * .66, Y + L3.D / 2, s.z - .1 + (k % 2) * .12); else d.position.set(s.x + Math.cos(a) * .42, Y + L3.D / 2, s.z + Math.sin(a) * .42);
        d.visible = open || s.lifted; table.add(d); s.dice.push(d); });
    }
    function cupPose(i, k) {
      const s = seats[i], c = s.cup, dx = Math.cos(s.a), dz = Math.sin(s.a), ox = i === 0 ? 2.1 : dx * .9 - dz, oz = i === 0 ? .1 : dz * .9 + dx;
      c.position.set(s.x + ox * k, Y + Math.sin(k * Math.PI) * .9 + k * L3.CUP.r1 * .92, s.z + oz * k);
      c.rotation.set(0, s.a, 0); c.rotateOnWorldAxis(new TH.Vector3(i === 0 ? 0 : dz, 0, i === 0 ? 1 : -dx).normalize(), (i === 0 ? -1.3 : 1.3) * k);
    }
    async function lift(i, on, dur = 420) { const s = seats[i]; if (s.lifted === on) return; s.lifted = on; if (on) s.dice.forEach(d => { d.visible = true; }); if (on && SND) SND.lift(); await anim(dur, k => cupPose(i, on ? io(k) : 1 - io(k))); if (!on) s.dice.forEach(d => { d.visible = false; }); }
    async function shake() { if (SND) SND.rattle(700); await anim(700, k => seats.forEach((s, i) => { const w = Math.sin(k * Math.PI * 10 + i) * (1 - k) * .16; s.cup.position.set(s.x, Y + Math.abs(Math.sin(k * Math.PI * 5)) * .35 * (1 - k), s.z); s.cup.rotation.set(w, s.a, -w); })); seats.forEach((_, i) => cupPose(i, 0)); if (SND) SND.slam(); }
    function unlight() { seats.forEach(s => s.dice.forEach(d => d.traverse(o => { if (o.userData.lit) { o.material = o.userData.m0; o.userData.lit = 0; } }))); }
    async function count(f, wild, my) {
      const lit = []; seats.forEach(s => s.dice.forEach(d => { const v = d.userData.face; if (v === f || (wild && v === 1 && f !== 1)) lit.push(d); }));
      for (let k = 0; k < lit.length; k++) { const d = lit[k], r = my;
        d.traverse(o => { if (o.isMesh && o.material && o.material.emissive !== undefined && !o.userData.lit) { o.userData.m0 = o.material; o.material = o.material.clone(); o.material.emissive = new TH.Color(0xffc94a); o.material.emissiveIntensity = .55; o.userData.lit = 1; } });
        anim(260, q => { d.position.y = Y + L3.D / 2 + Math.sin(q * Math.PI) * .35; }); if (SND) SND.tick(k); await sleep(330); if (r !== run) return lit.length; }
      return lit.length;
    }
    async function reset(open0) { seats.forEach((s, i) => { s.hand = HANDS[i].slice(); s.lifted = false; cupPose(i, 0); placeDice(i, false); }); seats.forEach((_, i) => bubble(i, '')); if (open0) { seats[0].lifted = true; cupPose(0, 1); placeDice(0, true); } }
    async function show(name) {
      const my = ++run; await reset(name !== 'deal' && name !== 'peek');
      if (name === 'deal' || name === 'peek') { await sleep(300); if (my !== run) return; await shake(); return; }
      if (name === 'bid') { await sleep(500); if (my !== run) return; bubble(1, bidTxt(3, 3)); if (SND) SND.bid(); return; }
      if (name === 'raise') { bubble(1, bidTxt(3, 3)); await sleep(700); if (my !== run) return; bubble(2, bidTxt(4, 3)); if (SND) SND.bid(); await sleep(900); if (my !== run) return; bubble(3, bidTxt(4, 5)); if (SND) SND.bid(); return; }
      if (name === 'dudo' || name === 'wild') {
        bubble(2, bidTxt(name === 'wild' ? 6 : 5, 3)); await sleep(700); if (my !== run) return; bubble(3, W('act.dudo') || 'Dudo!', 'dudo'); await sleep(600); if (my !== run) return;
        await Promise.all([1, 2, 3].map(i => lift(i, true, 520))); if (my !== run) return; await sleep(300);
        const n = await count(3, name === 'wild', my); if (my !== run) return;
        bubble(0, `${n} × ${faceImg(3)}`); return;
      }
      if (name === 'calza') { bubble(2, bidTxt(4, 6)); await sleep(700); if (my !== run) return; bubble(3, W('act.calza') || 'Calza', 'calza'); await sleep(600); if (my !== run) return; await Promise.all([1, 2, 3].map(i => lift(i, true, 520))); if (my !== run) return; await count(6, true, my); return; }
      if (name === 'pal') { seats[2].hand = [4]; placeDice(2, false); bubble(2, bidTxt(1, 4)); return; }
      if (name === 'win' || name === 'end') {
        const s = seats[1]; await sleep(500); if (my !== run) return; await lift(1, true, 500); if (my !== run) return;
        const d = s.dice[s.dice.length - 1]; if (SND) SND.lose(); const x0 = d.position.x, z0 = d.position.z; await anim(620, q => { d.position.set(x0 - s.x * .25 * q, Y + L3.D / 2 + Math.sin(q * Math.PI) * 1.4, z0 - s.z * .25 * q); d.rotation.x = q * 6; d.scale.setScalar(1 - q * .9); }); table.remove(d); s.dice.pop(); s.hand.pop();
      }
    }
    /* ---------- the guide's panel (the common .rgd look) ---------- */
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt=""></div><div class="bub"><div class="nm">${NAME[ctx.lang] || NAME.en}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
      <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${U0.back}</button><button type="button" class="sfx" data-a="sfx" aria-label="Sound"></button><span class="dots"></span><button type="button" class="btn big" data-a="next">${U0.next} ▶</button></div>`;
    ctx.panel.appendChild(el);
    const $ = s => el.querySelector(s);
    $('.dots').innerHTML = STEPS.map(() => '<i></i>').join('');
    function say(html) {
      const tx = $('.tx'); tx.innerHTML = window.TapWord ? TapWord.fix(html) : html; clearInterval(typeT);
      const nodes = []; (function walk(n) { n.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walk(c); }); })(tx);
      nodes.forEach(([n]) => { n.textContent = ''; });
      let ni = 0, ci = 0, said = 0;
      typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let k = 0; k < 2; k++) { if (ni >= nodes.length) return clearInterval(typeT); const [n, s] = nodes[ni]; n.textContent = s.slice(0, ++ci); const ch = s[ci - 1]; if (ch && !/[\s、。！？!?,.：:（）()「」—–・〜~]/.test(ch) && (said++ % 3 === 0)) SFX.blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 24);
      tx.onclick = () => { clearInterval(typeT); nodes.forEach(([n, s]) => { n.textContent = s; }); };
      const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
    }
    const textOf = s => s.k === 'about' ? `<b>${W('title')}</b><br>${W('r.about')}` : s.k === 'howwin' ? W('r.howwin') : `<b>${W('r.' + s.k + '.t')}</b><br>${W('r.' + s.k + '.b')}`;
    function buttons() {
      const s = STEPS[step], wait = s.act && !played;
      $('[data-a=back]').style.visibility = step ? '' : 'hidden';
      const nx = $('[data-a=next]'); nx.textContent = s.last ? U0.start + ' ▶' : wait ? U0.tap : U0.next + ' ▶';
      nx.disabled = !!wait; nx.classList.toggle('wait', !!wait);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      $('.pg').textContent = `${step + 1} / ${STEPS.length}`;
      let ag = el.querySelector('[data-a=again]');
      if (s.last && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + U0.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => go(0); }
      if (!s.last && ag) ag.remove();
    }
    function go(n) { step = Math.max(0, Math.min(STEPS.length - 1, n)); played = false; timers.forEach(clearTimeout); timers = []; unlight(); say(textOf(STEPS[step])); buttons(); show(STEPS[step].show); }
    async function onClick(ev) {
      const s = STEPS[step]; if (stopped || played || s.act !== 'cup' || (T3.wasDrag && T3.wasDrag())) return;
      const p = T3.pick(ev, Y); if (!p) return; const c = seats[0]; if (Math.hypot(p.x - c.x, p.z - c.z) > 1.6) return;
      played = true; await lift(0, true, 460); placeDice(0, true); SFX.chime(); say(W('r.peek.ok')); buttons();
      if (window.AtlasRgdTimer) AtlasRgdTimer(el.querySelector('[data-a="next"]'), 2600, () => step === 1); later(() => { if (step === 1) go(2); }, 2600);
    }
    $('[data-a=next]').onclick = () => { if (STEPS[step].last && ctx.onStart) ctx.onStart(); else go(step + 1); };
    $('[data-a=back]').onclick = () => go(step - 1);
    const sfxBtn = $('[data-a=sfx]'), paintSfx = () => { sfxBtn.classList.toggle('off', !SFX.on); sfxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>${SFX.on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="M16 9l6 6M22 9l-6 6"/>'}</svg>`; };
    sfxBtn.onclick = () => { SFX.toggle(); paintSfx(); }; paintSfx();
    ctx.el.addEventListener('click', onClick);
    const onKey = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (nx.disabled || (e.key === 'ArrowRight' && STEPS[step].last)) return; nx.click(); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (step) go(step - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on'));
    seats.forEach((_, i) => placeDice(i, false));
    loadI18().then(() => { if (!stopped) later(() => go(0), 200); });
    try { localStorage.setItem('aicoding-liarsdice-rules-seen', '1'); } catch (e) {}
    const dbg = { step: () => step, go: n => go(n), played: () => played, steps: STEPS.length, cup: () => { const s = seats[0]; return T3.project(s.x, s.z, Y + .6); } };
    window.__ldRules = dbg;
    return { stop() { stopped = true; cancelAnimationFrame(raf); if (window.__ldRules === dbg) delete window.__ldRules; clearInterval(typeT); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); bubs.forEach(b => b.remove()); el.remove(); }, panel: el, _debug: dbg };
  }

  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.liarsdice = { start };
})();
