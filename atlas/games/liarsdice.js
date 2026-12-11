/* =====================================================================
   Liar's dice on the portal's 3D table (2026-12-05) — Perudo rules (ones wild, palifico, calza), 2–6 players, you and the AI.
   · The board card: Lv.1 … Lv.20 (card/liarsdice/ai.js, the same for every computer player), the number of players (2–6, default 4).
   · Table play: start(ctx) runs the game with ../card/liarsdice/engine.js (LD: the rules) and ../card/liarsdice/ai.js (LDAI.decide, a few
     milliseconds a move — on the page, no worker). The words are the 2D page's own (card/liarsdice/i18n.js + i18n-more.js, 14 languages,
     read into a sandbox).
   · The round: every cup rattles (shaken, the dice sound) and is turned over onto the cloth; yours is lifted aside and your dice
     show in front of you. A bid goes up beside the seat that made it. Dudo / calza: every cup is lifted, the dice that count are lit
     one by one while the count goes up, the verdict, and the lost die flies off the loser's place (a won die drops in).
   · Your turn: the bar under the table — quantity (− / +), the six faces (a face that cannot be bid is dimmed), Dudo, Calza, Bid.
     Keys: 1–6 face, ↑ ↓ quantity, Enter bid, D dudo, C calza. Hint = the coach's choice (LDAI.coach) set in the bar.
   Table, cups and dice: atlas/models/liarsdice.js (the cloth and the dice chosen in the portal's 盤 / 駒 rows).
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../card/liarsdice/', VER = '?v=1';
  let engP = null, I18 = null;
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const js = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  function loadEngine() {
    if (window.LD && window.LDAI && I18) return Promise.resolve();
    return engP || (engP = (window.LD ? Promise.resolve() : js(BASE + 'engine.js' + VER)).then(() => window.LDAI ? 0 : js(BASE + 'ai.js' + VER))
      .then(() => Promise.all(['i18n.js?v=3', 'i18n-more.js?v=3'].map(f => fetch(BASE + f).then(r => r.text()).catch(() => ''))))
      .then(src => { const w = { I18N: {} }; LANGS.forEach(l => { w.I18N[l] = {}; }); src.forEach(t => { try { new Function('window', 'I18N', t)(w, w.I18N); } catch (e) {} }); I18 = w.I18N; })
      .catch(e => { engP = null; throw e; }));
  }
  const fill = (s, v) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
  // the atlas' own words: the players row of the card, the next-round button
  const TX = {
    ja: { pl: '人数', pls: '{n}人', plSub: ['ふたりで読み合う短い勝負', '3人の卓', '標準の4人卓', '5人の卓', '6人の大きな卓'], next: 'つぎのラウンド', bidT: '宣言', diceLeft: '残り{n}個', place: '{p}位', count: '数えると…' },
    en: { pl: 'Players', pls: '{n} players', plSub: ['A short duel of reads', 'A table of three', 'The standard table of four', 'A table of five', 'A big table of six'], next: 'Next round', bidT: 'Bid', diceLeft: '{n} left', place: '#{p}', count: 'Counting…' },
    zh: { pl: '人数', pls: '{n}人', plSub: ['两人对读的短局', '三人桌', '标准四人桌', '五人桌', '六人大桌'], next: '下一轮', bidT: '叫数', diceLeft: '剩{n}个', place: '第{p}名', count: '数一数…' },
    'zh-TW': { pl: '人數', pls: '{n}人', plSub: ['兩人對讀的短局', '三人桌', '標準四人桌', '五人桌', '六人大桌'], next: '下一輪', bidT: '叫數', diceLeft: '剩{n}個', place: '第{p}名', count: '數一數…' },
    ko: { pl: '인원', pls: '{n}명', plSub: ['둘이 읽어 내는 짧은 승부', '3인 테이블', '표준 4인 테이블', '5인 테이블', '6인 큰 테이블'], next: '다음 라운드', bidT: '선언', diceLeft: '남은 {n}개', place: '{p}위', count: '세어 보면…' },
    es: { pl: 'Jugadores', pls: '{n} jugadores', plSub: ['Un duelo corto de lecturas', 'Mesa de tres', 'La mesa estándar de cuatro', 'Mesa de cinco', 'Mesa grande de seis'], next: 'Siguiente ronda', bidT: 'Apuesta', diceLeft: 'quedan {n}', place: '{p}.º', count: 'Contando…' },
    fr: { pl: 'Joueurs', pls: '{n} joueurs', plSub: ['Un court duel de lecture', 'Table de trois', 'La table standard de quatre', 'Table de cinq', 'Grande table de six'], next: 'Manche suivante', bidT: 'Enchère', diceLeft: '{n} restants', place: '{p}e', count: 'On compte…' },
    pt: { pl: 'Jogadores', pls: '{n} jogadores', plSub: ['Um duelo curto de leitura', 'Mesa de três', 'A mesa padrão de quatro', 'Mesa de cinco', 'Mesa grande de seis'], next: 'Próxima rodada', bidT: 'Aposta', diceLeft: 'restam {n}', place: '{p}º', count: 'Contando…' },
    de: { pl: 'Spieler', pls: '{n} Spieler', plSub: ['Ein kurzes Duell der Deutungen', 'Ein Tisch zu dritt', 'Der übliche Vierertisch', 'Ein Tisch zu fünft', 'Ein großer Tisch zu sechst'], next: 'Nächste Runde', bidT: 'Ansage', diceLeft: 'noch {n}', place: 'Platz {p}', count: 'Gezählt…' },
    ru: { pl: 'Игроки', pls: '{n} игроков', plSub: ['Короткая дуэль догадок', 'Стол на троих', 'Обычный стол на четверых', 'Стол на пятерых', 'Большой стол на шестерых'], next: 'Следующий раунд', bidT: 'Ставка', diceLeft: 'осталось {n}', place: '{p}-е место', count: 'Считаем…' },
    tr: { pl: 'Oyuncu', pls: '{n} oyuncu', plSub: ['Kısa bir tahmin düellosu', 'Üç kişilik masa', 'Standart dört kişilik masa', 'Beş kişilik masa', 'Altı kişilik büyük masa'], next: 'Sonraki tur', bidT: 'Teklif', diceLeft: '{n} kaldı', place: '{p}.', count: 'Sayılıyor…' },
    id: { pl: 'Pemain', pls: '{n} pemain', plSub: ['Duel singkat saling menebak', 'Meja bertiga', 'Meja standar berempat', 'Meja berlima', 'Meja besar berenam'], next: 'Ronde berikutnya', bidT: 'Tawaran', diceLeft: 'sisa {n}', place: 'ke-{p}', count: 'Dihitung…' },
    hi: { pl: 'खिलाड़ी', pls: '{n} खिलाड़ी', plSub: ['दो लोगों का छोटा अंदाज़ा-मुक़ाबला', 'तीन की मेज़', 'चार की सामान्य मेज़', 'पाँच की मेज़', 'छह की बड़ी मेज़'], next: 'अगला दौर', bidT: 'बोली', diceLeft: '{n} बचे', place: '{p}वाँ', count: 'गिनती…' },
    ar: { pl: 'اللاعبون', pls: '{n} لاعبين', plSub: ['مبارزة قصيرة في قراءة الخصم', 'طاولة لثلاثة', 'الطاولة المعتادة لأربعة', 'طاولة لخمسة', 'طاولة كبيرة لستة'], next: 'الجولة التالية', bidT: 'مزايدة', diceLeft: 'بقي {n}', place: 'المركز {p}', count: 'العدّ…' },
  };
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  /* ---------- sounds: the rattle of dice in a leather cup, the cup set down, a die lost ---------- */
  let AC = null;
  function ac() {
    try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {}
    try { AC = AC || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
  }
  function tone(a, t0, f0, f1, dur, vol, type) { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); }
  function click(a, t0, f, vol) { const n = Math.round(a.sampleRate * .03), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2; g.gain.value = vol; s.connect(bp).connect(g).connect(a.destination); s.start(t0); }
  const SND = {
    rattle(ms) { const a = ac(); if (!a) return; const t = a.currentTime, n = Math.round((ms || 700) / 38); for (let i = 0; i < n; i++) click(a, t + i * .038 + Math.random() * .02, 1800 + Math.random() * 1600, .18 + Math.random() * .12); },
    slam() { const a = ac(); if (!a) return; const t = a.currentTime; tone(a, t, 150, 70, .16, .22); click(a, t, 900, .25); },
    lift() { const a = ac(); if (!a) return; tone(a, a.currentTime, 320, 520, .12, .05, 'triangle'); },
    bid() { const a = ac(); if (!a) return; tone(a, a.currentTime, 660, 880, .09, .05, 'triangle'); },
    tick(k) { const a = ac(); if (!a) return; tone(a, a.currentTime, 700 + k * 40, 0, .1, .06, 'triangle'); },
    lose() { const a = ac(); if (!a) return; const t = a.currentTime; [440, 370].forEach((f, i) => tone(a, t + i * .14, f, 0, .3, .05)); },
    gain() { const a = ac(); if (!a) return; const t = a.currentTime; [660, 880, 1100].forEach((f, i) => tone(a, t + i * .08, f, 0, .3, .05, 'triangle')); },
    win() { const a = ac(); if (!a) return; const t = a.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(a, t + i * .1, f, 0, .5, .06, 'triangle')); },
  };
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `
.ldbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ldb,18px) + 8px + env(safe-area-inset-bottom));z-index:89;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:20px;background:rgba(255,253,246,.96);border:2px solid #efe3c8;box-shadow:0 12px 30px -12px rgba(40,30,10,.45);color:#2b3044;font-weight:800;max-width:calc(100vw - 16px);transition:opacity .2s,transform .2s}
.ldbar.off{opacity:0;pointer-events:none;transform:translateX(-50%) translateY(10px)}
.ldbar .q{display:flex;align-items:center;gap:4px;background:#f4ecdc;border-radius:14px;padding:4px}
.ldbar .q button{width:36px;height:36px;border:0;border-radius:11px;background:#fff;color:#2b3044;font:900 20px/1 system-ui;cursor:pointer;box-shadow:0 1px 0 #e2d6bf}
.ldbar .q button:disabled{opacity:.35;cursor:default}
.ldbar .q b{min-width:34px;text-align:center;font:900 24px/1 system-ui;font-variant-numeric:tabular-nums}
.ldbar .fs{display:flex;gap:4px}
.ldbar .fs button{width:44px;height:44px;padding:3px;border-radius:11px;border:2px solid transparent;background:transparent;cursor:pointer;position:relative}
.ldbar .fs button img{width:100%;height:100%;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
.ldbar .fs button.on{border-color:#2b3044;background:#fff}
.ldbar .fs button:disabled{opacity:.28;cursor:default}
.ldbar .fs button small{position:absolute;left:50%;bottom:-15px;transform:translateX(-50%);font:800 10px/1 system-ui;color:#8a7d66;white-space:nowrap}
.ldbar .acts{display:flex;gap:6px}
.ldbar .acts button{height:46px;padding:0 14px;border-radius:14px;border:2px solid #e2d6bf;background:#fff;color:#2b3044;font:900 15px/1.1 system-ui;cursor:pointer;white-space:nowrap}
.ldbar .acts button.go{background:#2f6a4e;border-color:#2f6a4e;color:#fff}
.ldbar .acts button.dudo{color:#b3322a;border-color:#e9b7a8}
.ldbar .acts button:disabled{opacity:.35;cursor:default}
.ldseat{position:fixed;z-index:50;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:4px;transition:opacity .2s}
.ldseat .nm{padding:4px 10px;border-radius:99px;background:rgba(255,253,246,.94);color:#2b3044;font:800 13px/1.2 system-ui;box-shadow:0 2px 8px rgba(0,0,0,.25);display:flex;gap:6px;align-items:center;white-space:nowrap}
.ldseat .nm i{display:inline-flex;gap:2px}.ldseat .nm i u{width:7px;height:7px;border-radius:2px;background:#d9c8a2;display:block}.ldseat .nm i u.on{background:#2b3044}
.ldseat.turn .nm{background:#ffe08a;box-shadow:0 0 0 3px rgba(255,224,138,.55),0 2px 8px rgba(0,0,0,.25)}
.ldseat.out{opacity:.45}
.ldseat .bub{padding:6px 12px;border-radius:14px;background:#fff;color:#2b3044;font:900 16px/1.1 system-ui;box-shadow:0 4px 14px rgba(0,0,0,.3);display:flex;align-items:center;gap:5px;white-space:nowrap}
.ldseat .bub img{width:24px;height:24px}
.ldseat .bub.dudo{background:#b3322a;color:#fff}.ldseat .bub.calza{background:#2f6a4e;color:#fff}
.ldseat .bub[hidden]{display:none}
.ldcount{position:fixed;left:50%;top:39%;transform:translate(-50%,-50%);z-index:88;pointer-events:none;text-align:center;color:#fff;text-shadow:0 3px 12px rgba(0,0,0,.6)}
.ldcount b{display:block;font:900 60px/1 system-ui}.ldcount span{display:inline-block;margin-top:8px;padding:8px 16px;border-radius:14px;background:rgba(20,16,12,.78);font:800 16px/1.35 system-ui;max-width:min(86vw,520px)}
.ldnext{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ldb,18px) + 12px + env(safe-area-inset-bottom));z-index:89;height:48px;padding:0 22px;border-radius:16px;border:0;background:#2f6a4e;color:#fff;font:900 16px/1 system-ui;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);cursor:pointer}
.ldtoast{position:fixed;left:50%;bottom:calc(var(--ldb,18px) + 92px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:10px 18px;border-radius:99px;background:#24402f;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);pointer-events:none}
.ldf{width:1.1em;height:1.1em;vertical-align:-.2em}
@media (max-width:600px){.ldbar{flex-wrap:wrap;justify-content:center;gap:8px 8px;padding:8px 8px 10px;width:calc(100vw - 16px)}.ldbar .fs button{width:40px;height:40px}.ldbar .acts{width:100%;justify-content:center}.ldbar .acts button{flex:1 1 0;min-width:0;padding:0 6px;font-size:14px}.ldbar .fs button small{display:none}.ldseat .nm{font-size:12px;padding:3px 8px}.ldseat .bub{font-size:14px}.ldcount b{font-size:56px}.ldcount{top:auto;bottom:calc(var(--ldb,18px) + 76px + env(safe-area-inset-bottom));transform:translateX(-50%)}}
[dir=rtl] .ldbar .q b{direction:ltr}`;
    document.head.appendChild(s);
  }

  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, X = TX[ctx.lang] || TX.en, L3 = T3.liarsdice;
    const LV = Math.max(1, Math.min(20, +ctx.level || 4)), NP = [2, 3, 4, 5, 6].includes(+ctx.size) ? +ctx.size : 4;
    const table = L3.table(); T3.show('liarsdice', table);
    const U = table.userData, Y = U.top;
    const tall = innerHeight > innerWidth * 1.15;
    if (T3.fit) T3.fit(tall ? { w: U.W - 1.8, d: U.H + 3.2, y: Y + .3, pitch: 1.0 } : { w: U.W + .2, d: U.H + 2.2, y: Y + .3, pitch: 1.0 });
    const RS = ctx.mode !== 'rated' && ctx.resume && ctx.resume.G && Array.isArray(ctx.resume.G.dice) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the game at your turn (the dice as rolled) or between rounds
    let svG = null;   // what a save keeps: { G, between }
    let stopped = false, G = null, busy = true, over = false, toastEl = null, toastT = 0, bar = null, nextBtn = null, cnt = null, raf = 0;
    const W = k => { const I = I18 || {}; const x = (I[ctx.lang] && I[ctx.lang][k]) || (I.en && I.en[k]) || ''; return x; };
    const names = () => [W('you') || t('p.you'), ...[1, 2, 3, 4, 5].map(i => W('bot.' + i) || 'AI ' + i)];
    const SET = () => (T3.PIECES && T3.PIECES.liarsdice ? T3.PIECES.liarsdice.get() : 'bone');
    const faceImg = f => `<img class="ldf" src="${BASE}img/die-${SET()}-${f}.webp" alt="${f}">`;
    const bidTxt = (q, f) => fill(W('bid.txt') || '{q} × {f}', { q, f: faceImg(f) });
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const sleep = ms => new Promise(r => later(r, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });

    /* ---------- the seats: a cup, the dice under it (or yours in front of you), a name plate and the last bid ---------- */
    const seats = [];
    for (let i = 0; i < NP; i++) {
      const [x, z, a] = L3.seat(i, NP), c = L3.cup(i), sh = T3.contact ? T3.contact(L3.CUP.r1 * 1.05, .55) : null;
      c.position.set(x, Y, z); c.rotation.y = a; table.add(c); if (sh) { sh.position.set(x, Y + .002, z); table.add(sh); }
      const el = document.createElement('div'); el.className = 'ldseat'; el.innerHTML = '<div class="bub" hidden></div><div class="nm"></div>'; (ctx.el.parentNode || document.body).appendChild(el);
      seats.push({ x, z, a, cup: c, sh, dice: [], el, lifted: false });
    }
    function placeLabels() {
      if (stopped) return; raf = requestAnimationFrame(placeLabels);
      { const tb = document.getElementById('tbar'), r = tb && tb.offsetParent ? tb.getBoundingClientRect() : null, v = (r && r.height ? Math.max(10, innerHeight - r.top) : 10) + 'px';   // (clear of the bottom buttons: --tbclear also counts a phone HUD that sits at the top here)
        if (v !== ldb) document.documentElement.style.setProperty('--ldb', ldb = v); }
      seats.forEach((s, i) => { const p = T3.project(s.x, s.z, Y + L3.CUP.h + .35); if (!p) return; s.el.style.left = p.x + 'px'; s.el.style.top = (i === 0 ? p.y + 6 : p.y) + 'px'; });
    }
    let ldb = '';
    raf = requestAnimationFrame(placeLabels);
    function plate(i) {
      const s = seats[i], d = G ? G.dice[i] : 5, nm = names()[i];
      s.el.querySelector('.nm').innerHTML = `${nm}<i>${Array.from({ length: 5 }, (_, k) => `<u class="${k < d ? 'on' : ''}"></u>`).join('')}</i>${d ? '' : ' · ' + (W('seat.out') || 'Out')}`;
      s.el.classList.toggle('out', !!G && d === 0); s.el.classList.toggle('turn', !!G && !over && G.phase === 'bid' && G.round && G.round.turn === i);
    }
    const plates = () => seats.forEach((_, i) => plate(i));
    function bubble(i, html, cls) { const b = seats[i].el.querySelector('.bub'); b.hidden = !html; b.className = 'bub' + (cls ? ' ' + cls : ''); b.innerHTML = html || ''; }
    const clearBubbles = () => seats.forEach((_, i) => bubble(i, ''));

    // the dice of a seat: a little cluster under its cup; yours in a row in front of your cup
    function placeDice(i, hand, mineOpen) {
      const s = seats[i]; s.dice.forEach(d => table.remove(d)); s.dice = [];
      const n = hand.length, R = n <= 1 ? 0 : .42;
      hand.forEach((f, k) => {
        const d = L3.die(f), a = s.a + k / Math.max(1, n) * Math.PI * 2 + .4;
        if (i === 0 && mineOpen) d.position.set(s.x + (k - (n - 1) / 2) * .66, Y + L3.D / 2, s.z - .1 + (k % 2) * .12);
        else d.position.set(s.x + Math.cos(a) * R * (n === 2 ? .7 : 1), Y + L3.D / 2, s.z + Math.sin(a) * R * (n === 2 ? .7 : 1));
        d.rotation.y = (k * 1.7 + i) % 6.28 * .3; d.visible = i === 0 ? !!mineOpen : s.lifted; table.add(d); s.dice.push(d);
      });
    }
    // a cup: down over the dice, or lifted aside (tipped back and set beside, mouth toward the dice)
    function cupPose(i, k) {   // k 0 = down, 1 = lifted aside
      const s = seats[i], c = s.cup, dx = Math.cos(s.a), dz = Math.sin(s.a);
      const ox = i === 0 ? 2.1 : dx * .9 + (-dz) * 1.0, oz = i === 0 ? .1 : dz * .9 + dx * 1.0;
      c.position.set(s.x + ox * k, Y + Math.sin(k * Math.PI) * .9 + k * L3.CUP.r1 * .92, s.z + oz * k);
      c.rotation.set(0, s.a, 0); c.rotateOnWorldAxis(new TH.Vector3(i === 0 ? 0 : dz, 0, i === 0 ? 1 : -dx).normalize(), (i === 0 ? -1.3 : 1.3) * k);
      if (s.sh) { s.sh.position.set(c.position.x, Y + .002, c.position.z); s.sh.material.opacity = .55 * (1 - k * .5); }
    }
    async function lift(i, on, dur = 380) { const s = seats[i]; if (s.lifted === on) return; s.lifted = on; if (on) { s.dice.forEach(d => { d.visible = true; }); SND.lift(); } await anim(dur, k => cupPose(i, on ? io(k) : 1 - io(k))); if (!on && i !== 0) s.dice.forEach(d => { d.visible = false; }); }
    async function shakeAll() {
      const live = seats.map((_, i) => i).filter(i => G.dice[i] > 0);
      seats.forEach((s, i) => { if (G.dice[i] === 0) { s.cup.visible = false; if (s.sh) s.sh.visible = false; } });
      SND.rattle(760);
      await anim(760, k => live.forEach(i => { const s = seats[i], c = s.cup, w = Math.sin(k * Math.PI * 10 + i) * (1 - k) * .16; c.position.set(s.x + Math.sin(k * 40 + i) * .05 * (1 - k), Y + Math.abs(Math.sin(k * Math.PI * 5)) * .35 * (1 - k), s.z); c.rotation.set(w, s.a, -w); }));
      live.forEach(i => cupPose(i, 0)); SND.slam();
    }

    /* ---------- the bar (your turn) ---------- */
    let selQ = 1, selF = 2;
    function buildBar() {
      bar = document.createElement('div'); bar.className = 'ldbar off';
      bar.innerHTML = `<div class="q"><button type="button" data-q="-1" aria-label="−">−</button><b></b><button type="button" data-q="1" aria-label="+">+</button></div>
        <div class="fs">${[1, 2, 3, 4, 5, 6].map(f => `<button type="button" data-f="${f}"><img alt="${f}"><small></small></button>`).join('')}</div>
        <div class="acts"><button type="button" class="dudo" data-a="dudo"></button><button type="button" data-a="calza"></button><button type="button" class="go" data-a="bid"></button></div>`;
      document.body.appendChild(bar);
      bar.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled || !myTurn()) return;
        if (b.dataset.q) { selQ = Math.max(1, Math.min(LD.total(G), selQ + +b.dataset.q)); paintBar(); return; }
        if (b.dataset.f) { selF = +b.dataset.f; const m = LD.minQ(LD.bidCtx(G, 0), selF); if (selQ < m) selQ = m; paintBar(); return; }
        if (b.dataset.a === 'bid') return human({ t: 'bid', q: selQ, f: selF });
        if (b.dataset.a === 'dudo') return human({ t: 'dudo' });
        if (b.dataset.a === 'calza') return human({ t: 'calza' });
      });
    }
    function paintBar() {
      if (!bar || !G || !G.round) return;
      const cx = LD.bidCtx(G, 0), tot = LD.total(G);
      bar.querySelectorAll('.fs button').forEach(b => { const f = +b.dataset.f, m = LD.minQ(cx, f); b.querySelector('img').src = `${BASE}img/die-${SET()}-${f}.webp`; b.disabled = m > tot; b.classList.toggle('on', f === selF); b.querySelector('small').textContent = m <= tot ? fill(W('min.q') || '{q}', { q: m }) : ''; });
      if (LD.minQ(cx, selF) > tot) { for (let f = 2; f <= 7; f++) { const ff = f === 7 ? 1 : f; if (LD.minQ(cx, ff) <= tot) { selF = ff; break; } } }
      const m = LD.minQ(cx, selF); if (selQ < m) selQ = m; if (selQ > tot) selQ = tot;
      bar.querySelector('.q b').textContent = selQ;
      bar.querySelector('[data-q="-1"]').disabled = selQ <= m; bar.querySelector('[data-q="1"]').disabled = selQ >= tot;
      const ok = LD.legalBid(cx, selQ, selF);
      const go = bar.querySelector('[data-a=bid]'); go.innerHTML = fill(W('act.bidN') || '{b}', { b: bidTxt(selQ, selF) }); go.disabled = !ok;
      const du = bar.querySelector('[data-a=dudo]'); du.textContent = (W('act.dudo') || 'Dudo').replace(/!$/, ''); du.disabled = !LD.canDudo(G, 0);
      const ca = bar.querySelector('[data-a=calza]'); ca.textContent = W('act.calza') || 'Calza'; ca.hidden = !G.R.calza; ca.disabled = !LD.canCalza(G, 0); ca.title = W('calza.t') || '';
      bar.querySelectorAll('.fs button').forEach(b => b.classList.toggle('on', +b.dataset.f === selF));
    }
    const showBar = on => { if (bar) bar.classList.toggle('off', !on); };
    const myTurn = () => !!G && !over && !busy && G.phase === 'bid' && G.round.turn === 0;

    /* ---------- status line (the HUD) ---------- */
    function hud(msg) {
      const r = G && G.round, prev = G && LD.last(G);
      const badge = r ? (r.pal >= 0 ? `<span class="hs">${W('pal.badge') || 'Palifico'}</span>` : G.R.wild ? `<span class="hs">${W('wild.on') || ''}</span>` : '') : '';
      ctx.hud(`<span class="hs">${r ? fill(W('round.no') || '#{n}', { n: r.no }) : ''}<b>${G ? LD.total(G) : ''}</b></span><span class="hm">${msg != null ? msg : prev ? bidTxt(prev.q, prev.f) : ''}</span>${badge}`);
    }
    function toast(msg) {
      if (toastEl) toastEl.remove(); clearTimeout(toastT);
      toastEl = document.createElement('div'); toastEl.className = 'ldtoast'; toastEl.innerHTML = msg; document.body.appendChild(toastEl);
      const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, 2600);
    }

    /* ---------- the game ---------- */
    async function round() {
      if (stopped) return;
      busy = true; showBar(false); clearBubbles(); if (nextBtn) { nextBtn.remove(); nextBtn = null; }
      LD.startRound(G);
      for (let i = 0; i < NP; i++) { if (seats[i].lifted) await lift(i, false, 220); placeDice(i, G.hands[i], false); }
      plates(); hud('');
      await shakeAll(); if (stopped) return;
      await sleep(250); await lift(0, true, 420); placeDice(0, G.hands[0], true);
      if (G.round.pal >= 0) toast(fill(W('pal.round') || '', { n: names()[G.round.pal] }));
      busy = false; turn();
    }
    async function resumeRound() {   // 続きから: the round as saved — the dice in their cups, yours shown, your turn
      busy = true; showBar(false); clearBubbles();
      for (let i = 0; i < NP; i++) placeDice(i, G.hands[i], false);
      plates(); hud('');
      await sleep(400); if (stopped) return; await lift(0, true, 420); placeDice(0, G.hands[0], true);
      busy = false; turn();
    }
    function turn() {
      if (stopped || over) return;
      plates(); const p = G.round.turn;
      if (p === 0) {
        const cx = LD.bidCtx(G, 0), prev = cx.prev;
        if (prev) { selF = prev.f; selQ = LD.minQ(cx, selF); if (selQ > LD.total(G)) { selF = 0; } } else { selF = G.hands[0].find(f => f !== 1) || 2; selQ = Math.max(1, Math.min(LD.supportOf(G.hands[0], selF, LD.wildOn(G)), LD.total(G))); }
        if (!selF) selF = 2;
        paintBar(); showBar(true);
        if (ctx.mode !== 'rated') svG = { G: JSON.parse(JSON.stringify(G)), between: false };   // (途中セーブ: your turn — the dice as rolled)
        hud(prev ? fill(W('ab.raise') || '{b}', { b: bidTxt(prev.q, prev.f) }) : (W('ab.open') || ''));
        if (ctx.onTurn) ctx.onTurn(0, { human: true });
        return;
      }
      showBar(false); hud(fill(W('ab.wait') || '{n}', { n: names()[p] }));
      if (ctx.onTurn) ctx.onTurn(1, { human: false });
      later(() => { if (over || stopped || G.round.turn !== p) return; let a; try { a = LDAI.decide(G, p, LV); } catch (e) { a = LD.canDudo(G, p) ? { t: 'dudo' } : { t: 'bid', q: 1, f: 2 }; } apply(p, a); }, 700 + Math.random() * 600);
    }
    function human(a) {
      if (!myTurn()) return;
      if (a.t === 'bid' && !LD.legalBid(LD.bidCtx(G, 0), a.q, a.f)) { toast(W('msg.illegal') || ''); return; }
      showBar(false); apply(0, a);
    }
    async function apply(p, a) {
      let res;
      try { res = LD.act(G, p, a); } catch (e) { if (p === 0) toast(W('err.illegal') || ''); else turn(); return; }
      if (a.t === 'bid') { bubble(p, bidTxt(a.q, a.f)); SND.bid(); hud(''); turn(); return; }
      bubble(p, a.t === 'dudo' ? (W('act.dudo') || 'Dudo!') : (W('act.calza') || 'Calza'), a.t);
      busy = true; await reveal(res);
    }
    async function reveal(res) {
      plates(); hud(W('rev.open') || '');
      await sleep(500);
      await Promise.all(seats.map((s, i) => G.hands[i] !== undefined && (res.diceBefore[i] > 0) && i !== 0 ? lift(i, true, 520) : null));
      seats.forEach((s, i) => { if (res.diceBefore[i] > 0) placeDice(i, res.hands[i], i === 0); s.dice.forEach(d => { d.visible = res.diceBefore[i] > 0; }); });
      await sleep(400);
      // the dice that count, lit one by one
      const f = res.bid.f, wild = res.wild, lit = [];
      seats.forEach((s, i) => s.dice.forEach(d => { const v = d.userData.face; if (v === f || (wild && v === 1 && f !== 1)) lit.push(d); }));
      cnt = document.createElement('div'); cnt.className = 'ldcount'; cnt.innerHTML = `<b>0</b><span>${bidTxt(res.bid.q, f)}</span>`; document.body.appendChild(cnt);
      for (let k = 0; k < lit.length; k++) {
        if (stopped) return; const d = lit[k];
        d.traverse(o => { if (o.isMesh && o.material && o.material.emissive !== undefined && !o.userData.lit) { o.material = o.material.clone(); o.material.emissive = new TH.Color(0xffc94a); o.material.emissiveIntensity = .55; o.userData.lit = 1; } });
        anim(260, q => { d.position.y = Y + L3.D / 2 + Math.sin(q * Math.PI) * .35; });
        cnt.querySelector('b').textContent = k + 1; SND.tick(k); await sleep(Math.max(140, 420 - k * 25));
      }
      await sleep(350);
      const nm = names(), msg = res.t === 'dudo' ? fill(res.ok ? W('rev.true') : W('rev.false'), { c: res.n, n: nm[res.loser] }) : res.ok ? fill(res.gainer >= 0 ? W('rev.calzaOkGain') : W('rev.calzaOk'), { n: nm[res.by] }) : fill(W('rev.calzaNg'), { c: res.n, n: nm[res.by] });
      cnt.querySelector('span').innerHTML = msg; hud(msg);
      // the lost die flies off the loser's place; a won die drops in
      if (res.loser >= 0) { const s = seats[res.loser], d = s.dice[s.dice.length - 1]; if (d) { SND.lose(); const x0 = d.position.x, z0 = d.position.z, dx = s.x * .25, dz = s.z * .25; await anim(620, q => { d.position.set(x0 + dx * q, Y + L3.D / 2 + Math.sin(q * Math.PI) * 1.4, z0 + dz * q); d.rotation.x = q * 6; d.scale.setScalar(1 - q * .9); }); table.remove(d); s.dice.pop(); } }
      if (res.gainer >= 0) { const s = seats[res.gainer], d = L3.die(1 + Math.floor(Math.random() * 6)); d.position.set(s.x, Y + 2, s.z + .2); table.add(d); s.dice.push(d); SND.gain(); await anim(420, q => { d.position.y = Y + L3.D / 2 + (1 - q) * (1 - q) * 1.6; }); }
      plates();
      if (G.over) return end();
      if (ctx.mode !== 'rated') svG = { G: JSON.parse(JSON.stringify(G)), between: true };   // (途中セーブ: between rounds)
      await sleep(600);
      nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'ldnext'; nextBtn.textContent = X.next + ' ▶'; document.body.appendChild(nextBtn);
      const go = () => { if (cnt) { cnt.remove(); cnt = null; } round(); };
      nextBtn.onclick = go; later(() => { if (nextBtn) go(); }, 6500);
    }
    function end() {
      over = true; busy = false; showBar(false); if (ctx.onTurn) ctx.onTurn(-1);
      const pl = LD.places(G), mine = pl.indexOf(0) + 1, win = mine === 1;
      if (win) SND.win(); else SND.lose();
      hud(fill(W('ab.over') || '#{p}', { p: mine }));
      later(() => { if (cnt) { cnt.remove(); cnt = null; } ctx.onEnd({ win, draw: false, level: ctx.level, score: win ? (W('res.win') || '') : fill(W('res.place') || X.place, { p: mine }) }); }, 2200);
    }
    const onKey = e => {
      if (!myTurn() || e.metaKey || e.ctrlKey || e.altKey) return; const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable]')) return;
      if (/^[1-6]$/.test(e.key)) { const b = bar.querySelector(`[data-f="${e.key}"]`); if (b && !b.disabled) b.click(); }
      else if (e.key === 'ArrowUp') bar.querySelector('[data-q="1"]').click(); else if (e.key === 'ArrowDown') bar.querySelector('[data-q="-1"]').click();
      else if (e.key === 'Enter') bar.querySelector('[data-a=bid]').click(); else if (e.key === 'd' || e.key === 'D') bar.querySelector('[data-a=dudo]').click(); else if (e.key === 'c' || e.key === 'C') bar.querySelector('[data-a=calza]').click(); else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    const onPcs = e => { if (!stopped && G && e.detail && e.detail.id === 'liarsdice') { seats.forEach((s, i) => { const h = G.phase === 'bid' ? G.hands[i] : s.dice.map(d => d.userData.face); placeDice(i, h, i === 0 && s.lifted); }); paintBar(); } };
    addEventListener('atlas-pieces', onPcs);
    hud('');
    loadEngine().then(() => { if (stopped) return; if (RS) { G = JSON.parse(JSON.stringify(RS.G)); buildBar(); plates(); if (RS.between) { round(); return; } resumeRound(); return; } G = LD.newGame({ players: NP, rules: LD.PRESETS.perudo, starter: Math.floor(Math.random() * NP) }); buildBar(); plates(); round(); }).catch(() => hud('⚠'));

    const dbg = {
      state: () => G && { phase: G.phase, turn: G.round && G.round.turn, dice: G.dice.slice(), over, busy, my: myTurn(), last: LD.last(G), total: LD.total(G) },
      act: a => human(a),
      coach: () => LDAI.coach(G, 0).opts[0].a,
      next: () => nextBtn && nextBtn.click(),
    };
    window.Atlas3D.liarsdice._dbg = dbg;
    const api = {
      human: 0, pz: null,
      canUndo: () => false, undo() {},
      canHint: () => myTurn(),
      hint() { if (!myTurn()) return Promise.resolve(false); try { const c = LDAI.coach(G, 0), a = c.opts[0].a; if (a.t === 'bid') { selQ = a.q; selF = a.f; paintBar(); toast((W('hint.say') || '') + ' ' + bidTxt(a.q, a.f)); } else toast((W('hint.say') || '') + ' ' + (a.t === 'dudo' ? W('act.dudo') : W('act.calza'))); } catch (e) { return Promise.resolve(false); } return Promise.resolve(true); },
      canDraw: () => false,
      canResign: () => !!G && !over,
      canSave: () => !!G && !over && !!svG,
      snap: () => !G || over || !svG || ctx.mode === 'rated' ? null : JSON.parse(JSON.stringify(svG)),
      resign() { if (!G || over) return; over = true; busy = false; showBar(false); if (ctx.onTurn) ctx.onTurn(-1); hud(t('act.resigned')); later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: t('act.resigned') }), 300); },
      timeout() { api.resign(); },
      stop() {
        stopped = true; cancelAnimationFrame(raf); document.documentElement.style.removeProperty("--ldb"); timers.forEach(clearTimeout); clearTimeout(toastT); if (toastEl) toastEl.remove(); if (bar) bar.remove(); if (nextBtn) nextBtn.remove(); if (cnt) cnt.remove();
        seats.forEach(s => s.el.remove()); document.removeEventListener('keydown', onKey); removeEventListener('atlas-pieces', onPcs);
        if (window.Atlas3D.liarsdice._dbg === dbg) delete window.Atlas3D.liarsdice._dbg;
      },
      _debug: dbg,
    };
    return api;
  }

  /* ---------- the board card: Lv.1 … Lv.20, the number of players ---------- */
  const LVD = {
    ja: ['入門：自分のダイスもときどき見落とす', '初級〜中級：宣言から相手の手を読み始める', '上級：卓から見た確率で、はったりも混ぜる', '最上級：ラウンドの先まで試して選ぶ'],
    en: ['Beginner: sometimes overlooks its own dice', 'Novice–intermediate: starts to read hands from the bids', 'Advanced: thinks how the table sees a bid, and bluffs', 'Top: plays the round out to choose'],
    zh: ['入门：有时连自己的骰子都会看漏', '初级～中级：开始从叫数读对手的手', '高级：从全桌的角度算概率，也会虚张声势', '最高级：把这一轮推演到底再选择'],
    'zh-TW': ['入門：有時連自己的骰子都會看漏', '初級～中級：開始從叫數讀對手的手', '高級：從全桌的角度算機率，也會虛張聲勢', '最高級：把這一輪推演到底再選擇'],
    ko: ['입문: 가끔 자기 주사위도 놓친다', '초급~중급: 선언으로 상대 손을 읽기 시작한다', '상급: 테이블이 보는 확률로 생각하고 허세도 섞는다', '최상급: 라운드 끝까지 시험해 보고 고른다'],
    es: ['Principiante: a veces no mira ni sus dados', 'Novato–intermedio: empieza a leer manos por las apuestas', 'Avanzado: piensa cómo ve la mesa una apuesta, y farolea', 'Experto: juega la ronda hasta el final para elegir'],
    fr: ['Débutant : oublie parfois ses propres dés', 'Novice–intermédiaire : commence à lire les mains d’après les enchères', 'Avancé : pense à ce que voit la table, et bluffe', 'Expert : joue la manche jusqu’au bout pour choisir'],
    pt: ['Iniciante: às vezes esquece os próprios dados', 'Novato–intermediário: começa a ler mãos pelas apostas', 'Avançado: pensa em como a mesa vê a aposta, e blefa', 'Especialista: joga a rodada até o fim para escolher'],
    de: ['Anfänger: übersieht manchmal die eigenen Würfel', 'Einsteiger–Mittel: liest Hände aus den Ansagen', 'Fortgeschritten: denkt, wie der Tisch eine Ansage sieht, und blufft', 'Experte: spielt die Runde zu Ende durch, um zu wählen'],
    ru: ['Начальный: иногда не смотрит даже на свои кости', 'Новичок–средний: начинает читать руки по ставкам', 'Продвинутый: думает, как стол видит ставку, и блефует', 'Эксперт: проигрывает раунд до конца, чтобы выбрать'],
    tr: ['Başlangıç: bazen kendi zarlarını bile kaçırır', 'Acemi–orta: tekliflerden elleri okumaya başlar', 'İleri: masanın teklifi nasıl gördüğünü düşünür, blöf yapar', 'Uzman: seçmek için turu sonuna kadar dener'],
    id: ['Pemula: kadang lupa melihat dadunya sendiri', 'Dasar–menengah: mulai membaca tangan dari tawaran', 'Mahir: memikirkan cara meja melihat tawaran, dan menggertak', 'Ahli: memainkan ronde sampai habis untuk memilih'],
    hi: ['शुरुआती: कभी-कभी अपने पासे भी नहीं देखता', 'नौसिखिया–मध्यम: बोलियों से हाथ पढ़ना शुरू करता है', 'उन्नत: सोचता है मेज़ बोली को कैसे देखती है, और झांसा देता है', 'विशेषज्ञ: चुनने से पहले पूरा दौर आज़माता है'],
    ar: ['مبتدئ: ينسى أحيانًا النظر إلى نرده', 'مبتدئ–متوسط: يبدأ قراءة الأيدي من المزايدات', 'متقدم: يفكر كيف ترى الطاولة المزايدة، ويخادع', 'خبير: يجرّب الجولة حتى نهايتها قبل أن يختار'],
  };
  const RATING = [0, 400, 600, 625, 905, 935, 1055, 1215, 1285, 1370, 1445, 1525, 1665, 1695, 1725, 1755, 1785, 1810, 1840, 1870, 1900];   // card/liarsdice/rated.js RT_LV
  function levelInfo(n, lang) { const D = LVD[lang] || LVD.en; return { name: '', desc: D[n <= 4 ? 0 : n <= 8 ? 1 : n <= 16 ? 2 : 3], rating: RATING[n] }; }
  const sx = l => TX[l] || TX.en;
  // the players cards' pictures: the cloth with that many cups round it
  function kindArt(sid, v) {
    const n = [2, 3, 4, 5, 6].includes(+v) ? +v : 4;
    let o = '<svg viewBox="0 0 88 88" aria-hidden="true"><rect x="2" y="12" width="84" height="64" rx="16" fill="#4a2a16"/><rect x="8" y="18" width="72" height="52" rx="11" fill="#2f6a4e"/>';
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * Math.PI * 2, x = 44 + Math.cos(a) * 24, y = 44 + Math.sin(a) * 15; o += `<ellipse cx="${x}" cy="${y + 4}" rx="7" ry="3" fill="rgba(0,0,0,.3)"/><path d="M${x - 6} ${y + 3} L${x - 5} ${y - 6} Q${x} ${y - 9} ${x + 5} ${y - 6} L${x + 6} ${y + 3} Q${x} ${y + 6} ${x - 6} ${y + 3}Z" fill="${i ? '#5e321a' : '#c9874a'}"/>`; }
    return o + '</svg>';
  }
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.liarsdice = { mx: true, levels: 20, sides: false, modes: ['ai', 'rated'], table: true, tableModes: ['ai'], sizes: [2, 3, 4, 5, 6], size0: 4, sizeLabel: l => sx(l).pl,
    sizeName: (z, l) => fill(sx(l).pls, { n: z }), optInfo: (sid, v, l) => sid === 'bvSize' && sx(l).plSub[(+v) - 2] ? { sub: sx(l).plSub[(+v) - 2] } : null, kindArt, levelInfo, start, SND, css };
})();
