/* =====================================================================
   Ultimate Tic-Tac-Toe on the portal's 3D table (2026-12-05).
   · The board card: Lv.1 … Lv.20 (the game's engine levels, ratings = board/uttt/app.js RT_LV), your mark (× moves first), rated games
     (RTG.uttt in atlas/app.js: the 2D page's record, 5 min + 3 s) and two players on one device. The standard rules (board/uttt/engine.js
     'std': sent to a decided board, play anywhere; a drawn small board is nobody's; no line on the big board = a draw).
   · Table play: start(ctx) plays with ../board/uttt/engine.js on the page (the rules) and the same file as a Worker (the AI, its WebAssembly
     search), asked as board/uttt/app.js asks it ({ type: 'think', start, moves, level, rule }).
     Tap an empty cell of the small board you were sent to (a thin chalk / gold frame round it; the whole board framed when you may
     play anywhere). A mark is drawn (chalk, brush, ink) or a token is set down; a won small board gets its big mark, a drawn one
     is dimmed; three won boards in a row are struck through.
   Board and marks: atlas/models/uttt.js (the look and the set chosen in the portal's 盤 / 駒 rows).
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/uttt/', VER = '?v=2';   // same file / version as board/uttt/app.js ENGINE_URL → shared cache
  let engP = null;
  function loadEngine() {
    if (window.UtttEngine) return Promise.resolve(window.UtttEngine);
    return engP || (engP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = BASE + 'engine.js' + VER;
      s.onload = () => window.UtttEngine ? res(window.UtttEngine) : rej(new Error('engine'));
      s.onerror = () => { engP = null; rej(new Error('engine')); };
      document.head.appendChild(s);
    }));
  }
  // n: the sides · turn: two players · sent / any: where the move must go · why: how the game ended
  const TX = {
    ja: { n: ['×', '○'], turn: '{p}の番', sent: '光っている小盤のあいたマスに置けます', taken: 'そのマスはもう埋まっています', why: { line: '大盤で3つ並びました', count: '取った小盤の数で決まりました', full: '置ける所がなくなりました' }, win: '{p}の勝ち', draw: '引き分け' },
    en: { n: ['X', 'O'], turn: "{p}'s turn", sent: 'Play an empty cell of the glowing small board', taken: 'That cell is taken', why: { line: 'Three small boards in a row', count: 'Decided by the boards won', full: 'No cell left to play' }, win: '{p} wins', draw: 'Draw' },
    zh: { n: ['×', '○'], turn: '{p}方走', sent: '请下在发光的小棋盘的空格里', taken: '这一格已经有子了', why: { line: '大棋盘上连成三个', count: '按赢得的小棋盘数决定', full: '没有可以下的格子了' }, win: '{p}方胜', draw: '和棋' },
    'zh-TW': { n: ['×', '○'], turn: '{p}方走', sent: '請下在發光的小棋盤的空格裡', taken: '這一格已經有子了', why: { line: '大棋盤上連成三個', count: '按贏得的小棋盤數決定', full: '沒有可以下的格子了' }, win: '{p}方勝', draw: '和棋' },
    ko: { n: ['×', '○'], turn: '{p} 차례', sent: '빛나는 작은 판의 빈칸에 둘 수 있어요', taken: '이미 표시된 칸이에요', why: { line: '큰 판에서 세 개가 이어졌어요', count: '이긴 작은 판의 수로 정해졌어요', full: '둘 곳이 없어요' }, win: '{p} 승리', draw: '무승부' },
    es: { n: ['X', 'O'], turn: 'Turno de {p}', sent: 'Juega en una casilla libre del tablerito iluminado', taken: 'Esa casilla está ocupada', why: { line: 'Tres tableritos en línea', count: 'Decidido por los tableritos ganados', full: 'No quedan casillas' }, win: 'Gana {p}', draw: 'Tablas' },
    fr: { n: ['X', 'O'], turn: 'Au tour de {p}', sent: 'Jouez une case libre de la petite grille éclairée', taken: 'Cette case est prise', why: { line: 'Trois petites grilles alignées', count: 'Décidé par les grilles gagnées', full: 'Plus aucune case libre' }, win: '{p} gagne', draw: 'Match nul' },
    pt: { n: ['X', 'O'], turn: 'Vez de {p}', sent: 'Jogue numa casa livre do tabuleirinho iluminado', taken: 'Essa casa já está ocupada', why: { line: 'Três tabuleirinhos em linha', count: 'Decidido pelos tabuleirinhos ganhos', full: 'Não há mais casas' }, win: '{p} vence', draw: 'Empate' },
    de: { n: ['X', 'O'], turn: '{p} am Zug', sent: 'Setze in ein freies Feld des leuchtenden kleinen Bretts', taken: 'Das Feld ist schon besetzt', why: { line: 'Drei kleine Bretter in einer Reihe', count: 'Nach gewonnenen Brettern entschieden', full: 'Kein Feld mehr frei' }, win: '{p} gewinnt', draw: 'Remis' },
    ru: { n: ['X', 'O'], turn: 'Ход: {p}', sent: 'Ставьте в свободную клетку подсвеченного малого поля', taken: 'Эта клетка занята', why: { line: 'Три малых поля в ряд', count: 'Решило число выигранных полей', full: 'Свободных клеток не осталось' }, win: 'Победа: {p}', draw: 'Ничья' },
    tr: { n: ['X', 'O'], turn: 'Sıra: {p}', sent: 'Parlayan küçük tahtanın boş karesine oyna', taken: 'O kare dolu', why: { line: 'Üç küçük tahta yan yana', count: 'Kazanılan tahta sayısıyla belirlendi', full: 'Oynanacak kare kalmadı' }, win: '{p} kazandı', draw: 'Berabere' },
    id: { n: ['X', 'O'], turn: 'Giliran {p}', sent: 'Isi petak kosong di papan kecil yang menyala', taken: 'Petak itu sudah terisi', why: { line: 'Tiga papan kecil sejajar', count: 'Ditentukan oleh papan kecil yang dimenangi', full: 'Tidak ada petak tersisa' }, win: '{p} menang', draw: 'Seri' },
    hi: { n: ['X', 'O'], turn: '{p} की बारी', sent: 'चमकते छोटे बोर्ड के खाली खाने में चलें', taken: 'वह खाना भरा है', why: { line: 'बड़े बोर्ड पर तीन एक कतार में', count: 'जीते गए छोटे बोर्डों से फ़ैसला', full: 'कोई खाना नहीं बचा' }, win: '{p} जीता', draw: 'बराबरी' },
    ar: { n: ['X', 'O'], turn: 'دور {p}', sent: 'العب في خانة فارغة من الرقعة الصغيرة المضيئة', taken: 'هذه الخانة مشغولة', why: { line: 'ثلاث رقع صغيرة في صف', count: 'حُسمت بعدد الرقع المكسوبة', full: 'لم تبقَ خانات' }, win: 'فوز {p}', draw: 'تعادل' },
  };
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  /* ---------- sounds (the portal's sound switch): chalk on slate, a token set down ---------- */
  let AC = null;
  function ac() {
    try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {}
    try { AC = AC || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
  }
  function tone(a, t0, f0, f1, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
  }
  // a short burst of filtered noise: the scratch of a chalk / pen stroke
  function scratch(a, t0, dur, vol, f) {
    const n = Math.round(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / n * Math.PI * 6)) * Math.sin(i / n * Math.PI);
    const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f || 2600; bp.Q.value = .9; g.gain.value = vol;
    s.connect(bp).connect(g).connect(a.destination); s.start(t0);
  }
  const SND = {
    draw(set) { const a = ac(); if (!a) return; const t = a.currentTime; if (set === 'token') { tone(a, t, 900, 500, .05, .05, 'triangle'); tone(a, t, 200, 110, .09, .14); return; } scratch(a, t, .1, .22, set === 'chalk' ? 2400 : 3600); scratch(a, t + .13, .1, .2, set === 'chalk' ? 2200 : 3400); },
    big() { const a = ac(); if (!a) return; const t = a.currentTime; [660, 880].forEach((f, i) => tone(a, t + i * .08, f, 0, .3, .05, 'triangle')); },
    win() { const a = ac(); if (!a) return; const t = a.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(a, t + i * .1, f, 0, .5, .06, 'triangle')); },
    lose() { const a = ac(); if (!a) return; const t = a.currentTime; [440, 370, 294].forEach((f, i) => tone(a, t + i * .18, f, 0, .5, .05, 'sine')); },
    lift() { const a = ac(); if (!a) return; tone(a, a.currentTime, 1100, 0, .05, .03, 'triangle'); },
  };
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `.uttoast{position:fixed;left:50%;bottom:calc(var(--tbclear,18px) + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:10px 18px;border-radius:99px;background:#26302b;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);pointer-events:none}`;
    document.head.appendChild(s);
  }
  const DKI = p => `background:#2c3a33 url(${BASE}img/mk-chalk-${p === 1 ? 'x' : 'o'}-0.webp) center/86% no-repeat;border-radius:6px`;

  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, X = TX[ctx.lang] || TX.en, U3 = T3.uttt;
    const L = { you: t('p.you'), ai: t('p.ai'), turn: t('p.turn'), think: t('p.think'), win: t('res.win'), lose: t('res.lose'), draw: t('res.draw') };
    const rule = 'std', board = U3.board(); T3.show('uttt', board);
    const U = board.userData, Y = U.top;
    const tall = innerHeight > innerWidth * 1.15;
    if (T3.fit) T3.fit(tall ? { w: U.W + 1.4, d: U.H + 1.2, y: Y + .2, pitch: 1.0 } : { w: U.W + .3, d: U.H + .5, y: Y + .2, pitch: 1.0 });
    const PZ = ctx.pz || null;   // PZ: a puzzle / lesson position driven by atlas/puzzles.js · atlas/lessons3d.js (no AI: ctx.pz.moved decides; 2026-12-05)
    let START = PZ && PZ.spec ? PZ.spec : null;
    const pvp = !PZ && ctx.mode === 'pvp';
    const OL = ctx.online && ctx.online.board ? ctx.online : null, esc = x => String(x == null ? '' : x).replace(/[&<>\"']/g, c => '&#' + c.charCodeAt(0) + ';');   // online: the full game's record (atlas/olboard.js) — the opponent's moves come from it
    const RS = !PZ && !OL && ctx.resume && Array.isArray(ctx.resume.moves) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game — its moves
    let olIn = false;
    let human = PZ ? (PZ.me === 2 ? 2 : 1) : OL ? OL.side : pvp ? 1 : ctx.side === 2 ? 2 : 1;
    const pname = c => X.n[c - 1];
    const SET = () => (T3.PIECES && T3.PIECES.uttt ? T3.PIECES.uttt.get() : 'chalk');
    const slate = () => U.look === 'slate';
    let E = null;
    const xz = m => U.cell(m);

    let pos = null, moves = [], legal = [], stopped = false, busy = true, over = false, thinking = false, worker = null, jid = 0, toastEl = null, toastT = 0, ply = 0, hintW = null, hintJ = 0;
    const onTurn = () => { if (ctx.onTurn && pos) ctx.onTurn(pos.side, { human: pvp || pos.turn === human, ply }); };
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const anim = (dur, f, done) => { const t0 = performance.now(); (function s(n) { if (stopped) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };

    /* ---------- marks on the board: the frame of the board(s) to play, the last move, the hint ---------- */
    const hl = new TH.Group(), fx = new TH.Group(), pcsG = new TH.Group(); board.add(pcsG, fx, hl);
    const basic = (color, op) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
    const MAT = { frameC: basic(0xf4f1e6, .78), frameG: basic(0xf0c24a, .9), glowC: basic(0xf4f1e6, .07), glowG: basic(0xffd36a, .09), last: basic(0xffd36a, .85), lastC: basic(0xfaf6e8, .7), hint: basic(0xff8a3a, .95), veil: basic(0x000000, .22), veilL: basic(0xffffff, .2) };
    const GEO = { bar: new TH.BoxGeometry(1, .006, 1), sq: new TH.PlaneGeometry(1, 1), dot: new TH.CylinderGeometry(.14, .14, .012, 24) };
    GEO.sq.rotateX(-Math.PI / 2);
    const clear = g => { while (g.children.length) g.remove(g.children[0]); kick(); };
    // a thin frame (four bars) round a square of side s centred at (x, z)
    function frame(group, x, z, s, w, m, y = .012) { [[0, -s / 2, s + w, w], [0, s / 2, s + w, w], [-s / 2, 0, w, s + w], [s / 2, 0, w, s + w]].forEach(([dx, dz, a, b]) => { const q = new TH.Mesh(GEO.bar, m); q.scale.set(a, 1, b); q.position.set(x + dx, Y + y, z + dz); q.renderOrder = 3; group.add(q); }); kick(); }
    function fill(group, x, z, s, m, y = .008) { const q = new TH.Mesh(GEO.sq, m); q.scale.set(s, 1, s); q.position.set(x, Y + y, z); q.renderOrder = 2; group.add(q); return q; }
    function showMarks() {
      clear(hl); hintJ++;
      if (!pos || over) return;
      const bs = pos.boards(), fm = slate() ? MAT.frameC : MAT.frameG, gm = slate() ? MAT.glowC : MAT.glowG;
      if (bs.length === 1) { const [x, z, s] = U.boardAt(bs[0]); fill(hl, x, z, s * 1.04, gm); frame(hl, x, z, s * 1.05, .045, fm); }
      else if (bs.length > 1) frame(hl, 0, 0, U.F * .975, .05, fm);   // anywhere: one quiet frame round the whole board
      if (moves.length) { const m = moves[moves.length - 1], [x, z] = xz(m); frame(hl, x, z, U.CELL * .92, .03, slate() ? MAT.lastC : MAT.last, .014); }
    }
    function pulse(m, n = 2) { anim(520 * n, k => { const s = 1 + Math.sin(k * Math.PI * 2 * n) * .14 * (1 - k); m.scale.set(s, 1, s); }, () => m.scale.set(1, 1, 1)); }

    /* ---------- the marks ---------- */
    let pcs = {}, bigs = {}, lineObj = null;
    function putMark(m, p, animate) {
      const set = SET(), o = U3.mark(p, set, m * 7 + (p === 2 ? 3 : 0)), [x, z] = xz(m);
      o.position.set(x, Y + .004, z); pcsG.add(o); pcs[m] = o;
      if (!animate) return o;
      if (set === 'token') { o.position.y = Y + 1; anim(260, k => { o.position.y = Y + .004 + (1 - k) * (1 - k) * 1; }, () => { o.position.y = Y + .004; anim(140, k => { const s = 1 + Math.sin(k * Math.PI) * .06; o.scale.set(s, 1 / s, s); }, () => o.scale.set(1, 1, 1)); }); }
      else { o.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.opacity = 0; q.userData.cl = 1; } }); o.scale.set(.82, 1, .82);
        anim(300, k => { o.traverse(q => { if (q.userData.cl) q.material.opacity = io(k); }); const s = .82 + .18 * io(k); o.scale.set(s, 1, s); }); }
      SND.draw(set); return o;
    }
    // a small board was decided: the won one gets its large mark (the small marks dimmed under it), a drawn one is dimmed
    function closeBoard(b, own, animate) {
      if (bigs[b]) return; const [x, z, s] = U.boardAt(b), set = SET();
      const g = new TH.Group(); bigs[b] = g; fx.add(g);
      const v = fill(g, x, z, s * 1.02, own === 3 || set === 'token' ? MAT.veil : slate() ? MAT.veil : MAT.veilL, .006);
      if (own === 3) return;
      const o = U3.big(own, set, b); o.position.set(x, Y + (set === 'token' ? .004 : .01), z); g.add(o);
      // (tokens: the small ones of a won board are taken off — the big token stands there alone)
      if (set === 'token') for (let c = 0; c < 9; c++) { const q = pcs[b * 9 + c]; if (!q) continue; delete pcs[b * 9 + c]; if (!animate) { pcsG.remove(q); continue; } anim(260, k => { const sc = 1 - io(k); q.scale.set(sc, sc, sc); }, () => pcsG.remove(q)); }
      if (!animate) return;
      v.material = v.material.clone(); const op = v.material.opacity; v.material.opacity = 0;
      o.traverse(q => { if (q.material && set !== 'token') { q.material = q.material.clone(); q.material.opacity = 0; q.userData.cl = 1; } });
      if (set === 'token') { o.position.y = Y + 1.4; anim(360, k => { o.position.y = Y + .004 + (1 - k) * (1 - k) * 1.4; v.material.opacity = op * k; }); }
      else anim(420, k => { v.material.opacity = op * k; o.traverse(q => { if (q.userData.cl) q.material.opacity = io(k); }); const sc = .9 + .1 * io(k); o.scale.set(sc, 1, sc); });
      SND.big();
    }
    function strike(st) {
      if (lineObj || !st || st.why !== 'line') return;
      const L3 = E.bigLine(pos); if (!L3) return;
      const [x0, z0] = U.boardAt(L3[0]), [x1, z1] = U.boardAt(L3[2]), dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) + U3.S * .9;
      const o = U3.line(st.winner, SET(), len); o.position.set((x0 + x1) / 2, Y + .03, (z0 + z1) / 2); o.rotation.y = -Math.atan2(dz, dx); fx.add(o); lineObj = o;
      o.material = o.material.clone(); o.material.opacity = 0; o.scale.set(.2, 1, 1); anim(520, k => { o.material.opacity = io(Math.min(1, k * 1.6)); o.scale.set(.2 + .8 * io(k), 1, 1); });
    }
    function rebuild() {
      clear(pcsG); clear(fx); pcs = {}; bigs = {}; lineObj = null;
      for (let m = 0; m < 81; m++) { const p = pos.at(m); if (p) putMark(m, p, false); }
      for (let b = 0; b < 9; b++) if (pos.own[b]) closeBoard(b, pos.own[b], false);
      kick(300);
    }

    /* ---------- position ---------- */
    function refresh() { pos = E.replay(START, moves).pos; }
    function hud(msg) {
      const num = c => pos ? pos.count(c) : 0;
      const side = c => `<span class="hs ${pos && pos.turn === c && !over ? 'on' : ''}"><i class="dk" style="${DKI(c)}"></i>${pvp ? pname(c) : c === human ? L.you : OL ? esc(OL.names[c - 1]) : L.ai}<b>${num(c)}</b></span>`;
      ctx.hud(`${side(1)}<span class="hm">${msg || ''}</span>${side(2)}`);
    }
    function toast(msg) {
      if (toastEl) toastEl.remove(); clearTimeout(toastT);
      toastEl = document.createElement('div'); toastEl.className = 'uttoast'; toastEl.textContent = msg; document.body.appendChild(toastEl);
      const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, 2200);
    }
    const prompt = () => pvp ? X.turn.replace('{p}', pname(pos.turn)) : L.turn;

    /* ---------- moves ---------- */
    function play(m, done) {
      const p = pos.turn, before = pos.own.slice();
      moves.push(m); refresh(); ply++; legal = []; onTurn(); hud('');
      putMark(m, p, true);
      let closed = false; for (let b = 0; b < 9; b++) if (!before[b] && pos.own[b]) { closed = true; const bb = b, ow = pos.own[b]; later(() => closeBoard(bb, ow, true), 280); }
      showMarks();
      later(done, closed ? 760 : 320);
    }
    function commit(m) { busy = true; if (PZ) { pzOn = false; play(m, () => { busy = false; pzAfter(); }); return; } if (OL && !olIn) OL.send(moves.length, m); olIn = false; play(m, () => { busy = false; next(); }); }
    function next() {
      if (stopped) return;
      const st = E.judge(pos);
      if (st.over) return end(st);
      legal = pos.moves(); showMarks(); onTurn();
      if (pvp || pos.turn === human) { hud(prompt()); return; }
      if (OL) { olWait(); return; } aiMove();
    }
    function end(st) {
      over = true; busy = false; clear(hl); if (ctx.onTurn) ctx.onTurn(-1);
      strike(st); const why = X.why[st.why] || '';
      if (st.draw) { hud(pvp ? X.draw : L.draw); later(() => ctx.onEnd({ win: false, draw: true, level: ctx.level, score: why, pvp }), 1200); return; }
      if (pvp) { const wt = X.win.replace('{p}', pname(st.winner)); SND.win(); hud(wt); later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: why, pvp: true, winnerText: wt }), 1300); return; }
      const win = st.winner === human; if (win) SND.win(); else SND.lose();
      hud(win ? L.win : L.lose);
      later(() => ctx.onEnd({ win, draw: false, level: ctx.level, score: why }), 1300);
    }

    /* ---------- online: the opponent's move from the record ---------- */
    function olWait() {
      thinking = true; hud(t('p.oppTurn')); const n = moves.length;
      OL.next(n).then(m => { if (stopped || over || moves.length !== n) return; thinking = false; if (m == null) return; if (!legal.includes(m)) { if (OL.onResync) OL.onResync(); return; } olIn = true; commit(m); });
    }

    /* ---------- AI: the game's engine worker ---------- */
    function newWorker() { const w = new Worker(BASE + 'engine.js' + VER); w.postMessage({ type: 'newgame', id: 0, rule }); return w; }
    function aiMove() {
      thinking = true; hud(L.think);
      if (!worker) worker = newWorker();
      const id = ++jid, mvs = moves.slice(), t0 = Date.now();
      const reply = m => {
        if (stopped || id !== jid || over) return;
        if (m == null || m < 0) { try { m = E.think(null, mvs, 1).move; } catch (e) { m = -1; } }
        later(() => { if (id !== jid || over) return; thinking = false; if (m == null || !legal.includes(m)) m = legal[0]; commit(m); }, Math.max(0, 420 - (Date.now() - t0)));
      };
      worker.onmessage = e => { const r = e.data; if (r.id === id && r.type === 'result') reply(r.error ? null : r.move); else if (r.type === 'werror') { worker = null; reply(null); } };
      worker.onerror = () => { worker = null; reply(null); };
      worker.postMessage({ type: 'think', id, start: null, moves: mvs, level: Math.max(1, Math.min(20, +ctx.level || 4)), rule });
    }

    /* ---------- input ---------- */
    function cellOf(e) { const p = T3.pick(e, Y); if (!p) return -1; return U.pick(p.x, p.z); }
    function onClick(e) {
      if (PZ && !pzOn) return;
      if (over || busy || thinking || !pos || !(pvp || pos.turn === human) || T3.wasDrag()) return;
      const m = cellOf(e); if (m < 0) return;
      if (legal.includes(m)) { commit(m); return; }
      toast(pos.at(m) ? X.taken : X.sent);
    }
    ctx.el.addEventListener('click', onClick);
    const onPcs = e => { if (!stopped && pos && e.detail && e.detail.id === 'uttt') { rebuild(); if (over) strike(E.judge(pos)); showMarks(); if (PZ) pzMark(pzLast); } };
    addEventListener('atlas-pieces', onPcs);

    function begin() {
      timers.forEach(clearTimeout); timers.length = 0; clear(hl);
      moves = OL ? OL.moves() : RS ? RS.moves.slice() : []; if (RS) ply = moves.length; over = false; busy = true; thinking = false; jid++;
      refresh(); legal = pos.moves(); rebuild(); hud('');
      later(() => { busy = false; next(); }, 400);
    }
    /* ---------- puzzle / lesson mode (ctx.pz, 2026-12-05): a position from board/uttt/puzzles.json or lessons.json, no AI; atlas/puzzles.js ·
       atlas/lessons3d.js judge each move (ctx.pz.moved(m, info)) and play the replies (api.pz.play). The solver is the game's own exact
       one (engine.js duelGood / duelReply — what board/uttt/app.js asks its worker), run in the engine worker. Marks: cells [m, 'ok'|'ng'|'hl'|'ring']
       or { m, cls } (a disc and a frame on the cell), { zone: b, cls } (a frame round small board b). ---------- */
    let pzOn = false, pzJ = 0, pzLast = null;
    const pzMk = new TH.Group(); board.add(pzMk);
    const PZC = { ok: 0x2fd17a, ng: 0xff3b30, hl: 0xffb21a, ring: 0xffc928 }, pzMat = {};
    const pm = (k, op) => pzMat[k + op] || (pzMat[k + op] = basic(PZC[k] != null ? PZC[k] : PZC.hl, op));
    function pzState() { const st = E.judge(pos); return { over: !!st.over, winner: st.winner || 0, why: st.why || '', turn: pos.turn, n: moves.length, forced: pos.boards().length === 1 ? pos.boards()[0] : -1 }; }
    function pzAfter() { const m = moves[moves.length - 1]; legal = pos.moves(); over = !!E.judge(pos).over; if (over) strike(E.judge(pos)); if (PZ.moved) PZ.moved(m, pzState()); }
    function pzWait() { busy = false; over = !!(pos && E.judge(pos).over); legal = pos && !over ? pos.moves() : []; pzOn = !PZ.lock && !over; showMarks(); hud(''); }
    function pzLoad(spec, me, o) {
      PZ.spec = spec || null; PZ.me = me === 2 ? 2 : 1; PZ.lock = !!(o && o.lock);
      if (!E) return;   // (the engine is still loading: it starts from PZ)
      timers.forEach(clearTimeout); timers.length = 0; jid++; pzJ++; pzOn = false; pzLast = null; clear(pzMk); clear(hl);
      START = PZ.spec; human = PZ.me; moves = []; over = false; busy = true; refresh(); legal = pos.moves(); rebuild(); showMarks(); hud('');
      later(() => { pzWait(); if (PZ.ready) PZ.ready(); }, 350);
    }
    function pzMark(list) {
      clear(pzMk); pzLast = list; if (list == null || !pos) return;
      const L0 = typeof list === 'number' ? [[list, 'ring']] : list, slt = slate();
      for (const e0 of L0) {
        const e = Array.isArray(e0) && e0[0] && typeof e0[0] === 'object' ? { m: e0[0].m, cls: e0[1] } : e0;   // ([{ m }, cls]: the lessons' marks)
        if (e && !Array.isArray(e) && e.zone != null) { if (!(e.zone >= 0 && e.zone < 9)) continue; const [x, z, s] = U.boardAt(e.zone), k = e.cls || 'hl'; fill(pzMk, x, z, s * 1.03, pm(k, slt ? .14 : .12), .009); if (k === 'hl') dashed(pzMk, x, z, s * 1.06, .06, pm(k, .95), .018); else frame(pzMk, x, z, s * 1.06, .06, pm(k, .95), .018); continue; }   // (gold = dashed: the 2D's 「点線の小盤」 the hints name)
        const [q, k0] = e && !Array.isArray(e) ? [e.m != null ? e.m : e.at, e.cls || 'ok'] : e; const k = k0 || 'ring';
        if (!(q >= 0 && q < 81)) continue; const [x, z] = xz(q);
        if (k === 'ring') { frame(pzMk, x, z, U.CELL * .9, .04, pm('ring', 1), .018); continue; }
        fill(pzMk, x, z, U.CELL * .86, pm(k, k === 'hl' ? .4 : .45), .009); frame(pzMk, x, z, U.CELL * .9, .04, pm(k, .95), .018);
      }
      kick(400);
    }
    // a dashed frame (8 dashes a side) round a square of side s centred at (x, z)
    function dashed(group, x, z, s, w, m, y) { const n = 8, d = s / n; for (let i = 0; i < n; i++) { const o = -s / 2 + d * (i + .5); [[o, -s / 2, d * .6, w], [o, s / 2, d * .6, w], [-s / 2, o, w, d * .6], [s / 2, o, w, d * .6]].forEach(([dx, dz, a, b]) => { const q = new TH.Mesh(GEO.bar, m); q.scale.set(a, 1, b); q.position.set(x + dx, Y + y, z + dz); q.renderOrder = 3; group.add(q); }); } kick(); }
    function pzAsk(msg) {
      const j = ++pzJ;
      return new Promise(res => {
        if (!worker) worker = newWorker();
        worker.onmessage = e => { const r = e.data; if (r.id === -j && r.type === 'result') res(r.error ? null : r); };
        worker.onerror = () => { worker = null; res(null); };
        worker.postMessage(Object.assign({ id: -j, start: START, rule }, msg));
      });
    }
    const pzApi = {
      load: (spec, me, o) => pzLoad(spec, me, o),
      wait: pzWait,
      play: m => new Promise(res => { if (!pos || E.judge(pos).over || !pos.moves().includes(m)) return res(false); pzOn = false; busy = true; clear(pzMk); pzLast = null; play(m, () => { busy = false; legal = pos.moves(); over = !!E.judge(pos).over; if (over) strike(E.judge(pos)); res(true); }); }),
      undo(k = 1) { timers.forEach(clearTimeout); timers.length = 0; moves.splice(Math.max(0, moves.length - k)); refresh(); legal = pos.moves(); over = false; rebuild(); clear(pzMk); pzLast = null; showMarks(); },
      moves: () => moves.slice(),
      state: () => pos ? pzState() : {},
      mark: pzMark,
      pos: () => pos ? E.replay(START, moves).pos : null,
      start: () => E ? E.replay(START, []).pos : null,
      engine: () => E,
      // the first moves that win within `left` own moves whatever the reply (engine duelGood: what board/uttt/app.js accepts)
      good: (left, mvs) => pzAsk({ type: 'duel', moves: (mvs || moves).slice(), n: left }).then(r => r && r.list ? r.list.map(x => x.m) : []),
      // the defender's most stubborn reply (engine duelReply), `left` = the attacker's moves left after it
      reply: left => pzAsk({ type: 'duelReply', moves: moves.slice(), n: left }).then(r => r && r.move != null && r.move >= 0 ? r.move : null),
    };

    hud('');
    loadEngine().then(e => { if (stopped) return; E = e; E.setRule(rule); if (PZ) { worker = newWorker(); pzLoad(PZ.spec, PZ.me, { lock: PZ.lock }); return; } if (!pvp && !OL) worker = newWorker(); begin(); }).catch(() => hud('⚠'));

    const dbg = {
      olLegal: () => pos ? pos.moves() : [], olCommit: m => { if (OL && pos && !busy && !thinking && !over) commit(m); },   // (tests: a move of the player on the table, online)
      at: m => { const [x, z] = xz(m); return T3.project(x, z, Y); },
      state: () => ({ moves: moves.length, turn: pos && pos.turn, human, pvp, over, pzOn, busy, thinking, boards: pos ? pos.boards() : [], own: pos ? Array.from(pos.own) : [], marks: Object.keys(pcs).length }),
      legal: () => legal.slice(),
      play: m => { if (busy || over || thinking || (PZ && !pzOn) || !legal.includes(m)) return false; commit(m); return true; },
      pz: () => PZ ? pzApi : null,
    };
    window.Atlas3D.uttt._dbg = dbg;
    const myTurn = () => !!pos && !over && !busy && !thinking && (pvp || pos.turn === human);
    const undoN = () => pvp ? 1 : 2;
    function finish(loser, why) {
      if (over || !pos) return;
      over = true; busy = false; thinking = false; jid++; hintJ++; clear(hl); if (ctx.onTurn) ctx.onTurn(-1);
      const r = t(why === 'time' ? 'act.timeout' : 'act.resigned');
      if (pvp) { const wt = X.win.replace('{p}', pname(3 - loser)); hud(wt); return later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: t('act.pvpEnd', { p: pname(loser), r, w: wt }), pvp: true, winnerText: wt }), 200); }
      hud(L.lose); later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: r }), 200);
    }
    const api = {
      human: human - 1, pz: PZ ? pzApi : null,
      canUndo: () => myTurn() && moves.length >= undoN() && (pvp || moves.length - undoN() >= (human === 2 ? 1 : 0)),
      undo() { if (!api.canUndo()) return; timers.forEach(clearTimeout); timers.length = 0; jid++; moves.splice(moves.length - undoN()); refresh(); rebuild(); ply++; busy = false; next(); },
      canHint: () => myTurn(),
      hint() {
        if (!myTurn()) return Promise.resolve(false);
        const j = ++hintJ, mvs = moves.slice();
        return new Promise(res => {
          if (!hintW) hintW = newWorker();
          hintW.onmessage = e => {
            const r = e.data; if (r.type !== 'result' || r.id !== j) return;
            if (stopped || j !== hintJ || over || moves.length !== mvs.length) return res(true);
            const m = r.error ? -1 : r.move; if (m == null || !legal.includes(m)) return res(false);
            const [x, z] = xz(m), d = new TH.Mesh(GEO.dot, MAT.hint); d.position.set(x, Y + .03, z); d.renderOrder = 4; hl.add(d); frame(hl, x, z, U.CELL * .9, .035, MAT.hint, .016); pulse(d, 3);
            res(true);
          };
          hintW.onerror = () => { hintW = null; res(false); };
          hintW.postMessage({ type: 'think', id: j, start: null, moves: mvs, level: 14, rule });
        });
      },
      canDraw: () => false,
      canResign: () => !!pos && !over,
      canSave: () => !!pos && !over && moves.length > 0,   // 途中セーブ: the moves (種目 / size are the saved settings)
      snap: () => !pos || over || PZ || OL || !moves.length ? null : { moves: JSON.parse(JSON.stringify(moves)), ply: moves.length },
      resign() { if (pos && !over) finish(pvp ? pos.turn : human, 'resign'); },
      timeout(side) { finish(side + 1, 'time'); },
      stopInput() { over = true; thinking = false; if (typeof deselect === 'function') deselect(); },   // (online: the record ended the game — a resignation, time)
      stop() {
        stopped = true; jid++;
        timers.forEach(clearTimeout); clearTimeout(toastT); if (toastEl) toastEl.remove();
        ctx.el.removeEventListener('click', onClick); removeEventListener('atlas-pieces', onPcs);
        if (worker) worker.terminate(); worker = null; if (hintW) hintW.terminate(); hintW = null;
        Object.values(MAT).forEach(m => m.dispose()); Object.values(GEO).forEach(g => g.dispose()); Object.values(pzMat).forEach(m => m.dispose());
        if (window.Atlas3D.uttt._dbg === dbg) delete window.Atlas3D.uttt._dbg;
      },
      _debug: dbg,
    };
    return api;
  }

  /* ---------- the board card: Lv.1 … Lv.20 ---------- */
  const LVD = {
    ja: ['入門：すぐ取れる小盤だけを見る', '初級〜中級：相手をどこへ送るかを考え始める', '上級：数手先の送り合いを読む', '最上級：大盤の並びまで読み切る'],
    en: ['Beginner: sees only the small board it can win now', 'Novice–intermediate: starts to think where it sends you', 'Advanced: reads the sending a few moves ahead', 'Top: reads through to the lines of the big board'],
    zh: ['入门：只看马上能赢的小棋盘', '初级～中级：开始考虑把对手送到哪里', '高级：能算几步后的互相送棋', '最高级：一直算到大棋盘的连线'],
    'zh-TW': ['入門：只看馬上能贏的小棋盤', '初級～中級：開始考慮把對手送到哪裡', '高級：能算幾步後的互相送棋', '最高級：一直算到大棋盤的連線'],
    ko: ['입문: 바로 이길 수 있는 작은 판만 본다', '초급~중급: 상대를 어디로 보낼지 생각하기 시작한다', '상급: 몇 수 앞의 보내기를 읽는다', '최상급: 큰 판의 줄까지 읽어 낸다'],
    es: ['Principiante: solo ve el tablerito que gana ya', 'Novato–intermedio: empieza a pensar adónde te envía', 'Avanzado: calcula los envíos unas jugadas adelante', 'Experto: calcula hasta las líneas del tablero grande'],
    fr: ['Débutant : ne voit que la petite grille qu’il gagne tout de suite', 'Novice–intermédiaire : commence à penser où il vous envoie', 'Avancé : calcule les renvois quelques coups plus loin', 'Expert : calcule jusqu’aux lignes de la grande grille'],
    pt: ['Iniciante: só vê o tabuleirinho que ganha já', 'Novato–intermediário: começa a pensar para onde te manda', 'Avançado: calcula os envios alguns lances à frente', 'Especialista: calcula até as linhas do tabuleiro grande'],
    de: ['Anfänger: sieht nur das kleine Brett, das er gleich gewinnt', 'Einsteiger–Mittel: denkt daran, wohin er dich schickt', 'Fortgeschritten: rechnet das Hin- und Herschicken voraus', 'Experte: rechnet bis zu den Reihen des großen Bretts'],
    ru: ['Начальный: видит только малое поле, которое выигрывает сразу', 'Новичок–средний: начинает думать, куда вас отправить', 'Продвинутый: считает пересылки на несколько ходов', 'Эксперт: досчитывает до линий большого поля'],
    tr: ['Başlangıç: yalnızca hemen kazanacağı küçük tahtayı görür', 'Acemi–orta: seni nereye göndereceğini düşünmeye başlar', 'İleri: birkaç hamle sonraki gönderişleri okur', 'Uzman: büyük tahtanın sıralarına kadar okur'],
    id: ['Pemula: hanya melihat papan kecil yang bisa langsung dimenangi', 'Dasar–menengah: mulai memikirkan ke mana mengirimmu', 'Mahir: membaca kiriman beberapa langkah ke depan', 'Ahli: membaca sampai deretan di papan besar'],
    hi: ['शुरुआती: सिर्फ़ वही छोटा बोर्ड देखता है जो तुरंत जीत सके', 'नौसिखिया–मध्यम: सोचने लगता है कि आपको कहाँ भेजे', 'उन्नत: कुछ चाल आगे तक भेजने का हिसाब पढ़ता है', 'विशेषज्ञ: बड़े बोर्ड की कतारों तक पढ़ लेता है'],
    ar: ['مبتدئ: يرى فقط الرقعة الصغيرة التي يكسبها فورًا', 'مبتدئ–متوسط: يبدأ في التفكير أين يرسلك', 'متقدم: يحسب الإرسال لبضع نقلات', 'خبير: يحسب حتى صفوف الرقعة الكبيرة'],
  };
  const RATING = [0, 100, 246, 551, 709, 831, 953, 1075, 1172, 1294, 1428, 1562, 1684, 1781, 1879, 1976, 2074, 2171, 2305, 2403, 2500];   // board/uttt/app.js RT_LV
  function levelInfo(n, lang) { const D = LVD[lang] || LVD.en; return { name: '', desc: D[n <= 4 ? 0 : n <= 9 ? 1 : n <= 15 ? 2 : 3], rating: RATING[n] }; }
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.uttt = { online: { lazy: 'olboard', board: true }, mx: true, levels: 20, sides: true, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'], clock: 'fis', levelInfo, start, SND };
})();
