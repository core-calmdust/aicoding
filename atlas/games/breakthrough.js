/* =====================================================================
   Breakthrough (Dan Troyka, 2000) on the portal's 3D table (2026-12-05).
   · The board card: Lv.1 … Lv.20 (the game's engine levels, ratings = board/breakthrough/app.js RT_LV), your side (White moves
     first), the board size (8×8 the standard game · 7×7 the original · 6×6 the small board), rated games (RTG.breakthrough in
     atlas/app.js: the 2D page's record, 5 min + 3 s) and two players on one device.
   · Table play: start(ctx) plays with ../board/breakthrough/engine.js on the page (the rules) and the same file as a Worker (the AI,
     its WebAssembly search), asked as board/breakthrough/app.js asks it ({ type: 'think', start, moves, level, rule }).
     Tap a pawn, then a glowing square: one step straight or diagonally forward; captures only diagonally forward.
     A pawn on the far row, or every enemy pawn taken, wins.
   · The move: the pawn lifts a little and glides; a captured pawn is knocked off the board and fades. The winning pawn glows.
   Board and pawns: atlas/models/breakthrough.js (the look and the set chosen in the portal's 盤 / 駒 rows).
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/breakthrough/', VER = '?v=2';   // same file / version as board/breakthrough/app.js ENGINE_URL → shared cache
  let engP = null;
  function loadEngine() {
    if (window.BreakthroughEngine) return Promise.resolve(window.BreakthroughEngine);
    return engP || (engP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = BASE + 'engine.js' + VER;
      s.onload = () => window.BreakthroughEngine ? res(window.BreakthroughEngine) : rej(new Error('engine'));
      s.onerror = () => { engP = null; rej(new Error('engine')); };
      document.head.appendChild(s);
    }));
  }
  const SIZES = [8, 7, 6], RID = { 8: 's8', 7: 's7', 6: 's6' };
  // n: the sides (White, Black) · turn: two players · own / dest: a tap that does nothing · why: how the game ended · hint
  const TX = {
    ja: { n: ['白', '黒'], turn: '{p}の番', own: '自分の駒をタップしてね', dest: '光っているマスへ動かせます', why: { goal: '相手のいちばん奥の段に駒が届きました', wipe: '相手の駒をすべて取りました', stuck: '相手が動けなくなりました' }, win: '{p}の勝ち', size: '盤の大きさ', sz: { 8: ['8×8 標準', '2001年のコンテストで優勝した標準の盤'], 7: ['7×7 考案時', 'トロイカが最初に作った大きさ'], 6: ['6×6 小さい盤', 'すぐ終わる練習向き'] } },
    en: { n: ['White', 'Black'], turn: "{p}'s turn", own: 'Tap one of your pawns', dest: 'It can move to a glowing square', why: { goal: 'A pawn reached the far row', wipe: 'Every enemy pawn was captured', stuck: 'The opponent could not move' }, win: '{p} wins', size: 'Board size', sz: { 8: ['8×8 standard', 'The board of the 2001 contest winner'], 7: ['7×7 original', "Troyka's first size"], 6: ['6×6 small', 'Quick games for practice'] } },
    zh: { n: ['白', '黑'], turn: '{p}方走', own: '请点你自己的棋子', dest: '可以走到发光的格子', why: { goal: '棋子到达了对方底线', wipe: '吃光了对方的全部棋子', stuck: '对方无子可动' }, win: '{p}方胜', size: '棋盘大小', sz: { 8: ['8×8 标准', '2001年比赛冠军的标准棋盘'], 7: ['7×7 原始', '特罗伊卡最初的尺寸'], 6: ['6×6 小棋盘', '速战速决，适合练习'] } },
    'zh-TW': { n: ['白', '黑'], turn: '{p}方走', own: '請點你自己的棋子', dest: '可以走到發光的格子', why: { goal: '棋子到達了對方底線', wipe: '吃光了對方的全部棋子', stuck: '對方無子可動' }, win: '{p}方勝', size: '棋盤大小', sz: { 8: ['8×8 標準', '2001年比賽冠軍的標準棋盤'], 7: ['7×7 原始', '特羅伊卡最初的尺寸'], 6: ['6×6 小棋盤', '速戰速決，適合練習'] } },
    ko: { n: ['백', '흑'], turn: '{p} 차례', own: '자기 말을 탭해 줘', dest: '빛나는 칸으로 움직일 수 있어요', why: { goal: '말이 상대의 맨 끝 줄에 닿았습니다', wipe: '상대 말을 모두 잡았습니다', stuck: '상대가 움직일 수 없습니다' }, win: '{p} 승리', size: '판 크기', sz: { 8: ['8×8 표준', '2001년 대회 우승작의 표준 판'], 7: ['7×7 원형', '트로이카가 처음 만든 크기'], 6: ['6×6 작은 판', '빨리 끝나는 연습용'] } },
    es: { n: ['Blancas', 'Negras'], turn: 'Turno de {p}', own: 'Toca uno de tus peones', dest: 'Puede ir a una casilla brillante', why: { goal: 'Un peón llegó a la última fila', wipe: 'Se capturaron todos los peones rivales', stuck: 'El rival no podía mover' }, win: 'Ganan {p}', size: 'Tamaño', sz: { 8: ['8×8 estándar', 'El tablero del ganador del concurso de 2001'], 7: ['7×7 original', 'El primer tamaño de Troyka'], 6: ['6×6 pequeño', 'Partidas rápidas para practicar'] } },
    fr: { n: ['Blancs', 'Noirs'], turn: 'Aux {p}', own: 'Touche un de tes pions', dest: 'Il peut aller sur une case lumineuse', why: { goal: 'Un pion a atteint la dernière rangée', wipe: 'Tous les pions adverses ont été pris', stuck: "L'adversaire ne pouvait plus jouer" }, win: 'Les {p} gagnent', size: 'Taille', sz: { 8: ['8×8 standard', 'Le plateau du lauréat du concours 2001'], 7: ['7×7 original', 'La première taille de Troyka'], 6: ['6×6 petit', 'Parties rapides pour s’entraîner'] } },
    pt: { n: ['Brancas', 'Pretas'], turn: 'Vez das {p}', own: 'Toque um dos seus peões', dest: 'Pode ir a uma casa brilhante', why: { goal: 'Um peão chegou à última fileira', wipe: 'Todos os peões rivais foram capturados', stuck: 'O rival não podia mover' }, win: 'Vitória das {p}', size: 'Tamanho', sz: { 8: ['8×8 padrão', 'O tabuleiro do vencedor do concurso de 2001'], 7: ['7×7 original', 'O primeiro tamanho de Troyka'], 6: ['6×6 pequeno', 'Partidas rápidas para treinar'] } },
    de: { n: ['Weiß', 'Schwarz'], turn: '{p} am Zug', own: 'Tippe einen deiner Bauern an', dest: 'Er kann auf ein leuchtendes Feld', why: { goal: 'Ein Bauer hat die gegnerische Grundreihe erreicht', wipe: 'Alle gegnerischen Bauern wurden geschlagen', stuck: 'Der Gegner konnte nicht ziehen' }, win: '{p} gewinnt', size: 'Brettgröße', sz: { 8: ['8×8 Standard', 'Das Brett des Siegers von 2001'], 7: ['7×7 Original', 'Troykas erste Größe'], 6: ['6×6 klein', 'Schnelle Partien zum Üben'] } },
    ru: { n: ['Белые', 'Чёрные'], turn: 'Ход: {p}', own: 'Нажмите на свою пешку', dest: 'Можно пойти на светящееся поле', why: { goal: 'Пешка дошла до последнего ряда', wipe: 'Все пешки соперника взяты', stuck: 'Сопернику некуда ходить' }, win: 'Победа: {p}', size: 'Размер доски', sz: { 8: ['8×8 стандарт', 'Доска победителя конкурса 2001 года'], 7: ['7×7 исходная', 'Первый размер Тройки'], 6: ['6×6 малая', 'Быстрые партии для тренировки'] } },
    tr: { n: ['Beyaz', 'Siyah'], turn: 'Sıra: {p}', own: 'Kendi piyonlarından birine dokun', dest: 'Parlayan kareye gidebilir', why: { goal: 'Bir piyon son sıraya ulaştı', wipe: 'Rakibin tüm piyonları alındı', stuck: 'Rakip hamle yapamadı' }, win: '{p} kazandı', size: 'Tahta boyu', sz: { 8: ['8×8 standart', '2001 yarışması birincisinin tahtası'], 7: ['7×7 özgün', 'Troyka’nın ilk boyutu'], 6: ['6×6 küçük', 'Alıştırma için hızlı oyunlar'] } },
    id: { n: ['Putih', 'Hitam'], turn: 'Giliran {p}', own: 'Ketuk salah satu bidakmu', dest: 'Bisa ke kotak yang menyala', why: { goal: 'Bidak mencapai baris terjauh', wipe: 'Semua bidak lawan tertangkap', stuck: 'Lawan tidak bisa bergerak' }, win: '{p} menang', size: 'Ukuran papan', sz: { 8: ['8×8 standar', 'Papan pemenang kontes 2001'], 7: ['7×7 asli', 'Ukuran pertama Troyka'], 6: ['6×6 kecil', 'Permainan cepat untuk latihan'] } },
    hi: { n: ['सफ़ेद', 'काला'], turn: '{p} की बारी', own: 'अपना कोई प्यादा टैप करें', dest: 'चमकते खाने में जा सकता है', why: { goal: 'प्यादा आख़िरी पंक्ति तक पहुँचा', wipe: 'विरोधी के सारे प्यादे पकड़ लिए', stuck: 'विरोधी चल नहीं सका' }, win: '{p} जीता', size: 'बोर्ड का आकार', sz: { 8: ['8×8 मानक', '2001 प्रतियोगिता के विजेता का बोर्ड'], 7: ['7×7 मूल', 'ट्रॉयका का पहला आकार'], 6: ['6×6 छोटा', 'अभ्यास के लिए जल्दी खेल'] } },
    ar: { n: ['الأبيض', 'الأسود'], turn: 'دور {p}', own: 'المس أحد بيادقك', dest: 'يمكنه الذهاب إلى مربع مضيء', why: { goal: 'وصل بيدق إلى الصف الأخير', wipe: 'أُسرت كل بيادق الخصم', stuck: 'لم يستطع الخصم الحركة' }, win: 'فوز {p}', size: 'حجم الرقعة', sz: { 8: ['8×8 قياسي', 'رقعة الفائز في مسابقة 2001'], 7: ['7×7 الأصلي', 'أول حجم صممه ترويكا'], 6: ['6×6 صغير', 'مباريات سريعة للتدريب'] } },
  };
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  /* ---------- sounds (the portal's sound switch): wood on wood ---------- */
  let AC = null;
  function ac() {
    try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {}
    try { AC = AC || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
  }
  function tone(a, t0, f0, f1, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
  }
  const SND = {
    put() { const a = ac(); if (!a) return; const t = a.currentTime; tone(a, t, 1200, 600, .06, .05, 'triangle'); tone(a, t, 220, 110, .1, .15); },
    lift() { const a = ac(); if (!a) return; const t = a.currentTime; tone(a, t, 1100, 0, .05, .03, 'triangle'); },
    take() { const a = ac(); if (!a) return; const t = a.currentTime; tone(a, t, 320, 160, .08, .14); tone(a, t + .05, 900, 1800, .14, .04, 'triangle'); },
    win() { const a = ac(); if (!a) return; const t = a.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(a, t + i * .1, f, 0, .5, .06, 'triangle')); },
    lose() { const a = ac(); if (!a) return; const t = a.currentTime; [440, 370, 294].forEach((f, i) => tone(a, t + i * .18, f, 0, .5, .05, 'sine')); },
  };
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `.bttoast{position:fixed;left:50%;bottom:calc(var(--tbclear,18px) + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:10px 18px;border-radius:99px;background:#5a3218;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);pointer-events:none}`;
    document.head.appendChild(s);
  }
  const DK = ['background:radial-gradient(circle at 40% 35%,#fff8e6,#e3c189 60%,#a87b3e)', 'background:radial-gradient(circle at 40% 35%,#6a5446,#2a1c14 60%,#090605)'];

  function start(ctx) {
    css();
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, X = TX[ctx.lang] || TX.en, B3 = T3.breakthrough;
    const L = { you: t('p.you'), ai: t('p.ai'), turn: t('p.turn'), think: t('p.think'), win: t('res.win'), lose: t('res.lose') };
    const PZ = ctx.pz || null;   // PZ: a puzzle / lesson position driven by atlas/puzzles.js · atlas/lessons3d.js (no AI: ctx.pz.moved decides; 2026-12-05)
    let START = PZ && PZ.spec ? PZ.spec : null;
    const N = PZ ? 8 : SIZES.includes(+ctx.size) ? +ctx.size : 8, rule = RID[N], board = B3.board(N); T3.show('breakthrough', board);
    const U = board.userData, Y = U.top;
    const tall = innerHeight > innerWidth * 1.15;
    if (T3.fit) T3.fit(tall ? { w: U.W + .6, d: U.H + .8, y: Y + .2, pitch: 1.0 } : { w: U.W + .3, d: U.H + .5, y: Y + .2, pitch: 1.0 });
    const pvp = !PZ && ctx.mode === 'pvp';
    const OL = ctx.online && ctx.online.board ? ctx.online : null, esc = x => String(x == null ? '' : x).replace(/[&<>\"']/g, c => '&#' + c.charCodeAt(0) + ';');   // online: the full game's record (atlas/olboard.js) — the opponent's moves come from it
    const RS = !PZ && !OL && ctx.resume && Array.isArray(ctx.resume.moves) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game — its moves
    let olIn = false;
    let human = PZ ? (PZ.me === 2 ? 2 : 1) : OL ? OL.side : pvp ? 1 : ctx.side === 2 ? 2 : 1, flip = !pvp && human === 2;
    const pname = c => X.n[c - 1];
    if (U.setFlip) U.setFlip(flip);
    let E = null;
    const scr = i => { const r = (i / N) | 0, c = i % N; return flip ? [N - 1 - c, N - 1 - r] : [c, r]; };
    const xz = i => U.pt(...scr(i));

    let pos = null, moves = [], legal = [], stopped = false, busy = true, over = false, thinking = false, sel = null, worker = null, jid = 0, toastEl = null, toastT = 0, ply = 0, hintW = null, hintJ = 0;
    const onTurn = () => { if (ctx.onTurn && pos) ctx.onTurn(pos.side, { human: pvp || pos.turn === human, ply }); };
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };
    const anim = (dur, f, done) => { const t0 = performance.now(); (function s(n) { if (stopped) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };

    /* ---------- marks ---------- */
    const hl = new TH.Group(), mv = new TH.Group(); board.add(hl, mv);
    const basic = (color, op) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
    const MAT = { last: basic(0xffc94a, .3), lastF: basic(0xffc94a, .16), sel: basic(0xffc94a, .95), dest: basic(0x3fe0c4, .92), cap: basic(0xff7a5a, .95), hint: basic(0xff7a1a, .95), win: basic(0xffe08a, .9) };
    const GEO = { sq: new TH.PlaneGeometry(.94, .94), ring: new TH.TorusGeometry(.42, .03, 8, 44), dot: new TH.CylinderGeometry(.13, .13, .012, 24) };
    GEO.sq.rotateX(-Math.PI / 2); GEO.ring.rotateX(Math.PI / 2);
    function mark(group, geo, mat, i, y = .006) { const m = new TH.Mesh(geo, mat), [x, z] = xz(i); m.position.set(x, Y + y, z); m.renderOrder = 2; group.add(m); kick(); return m; }
    const clear = g => { while (g.children.length) g.remove(g.children[0]); kick(); };
    function pulse(m, n = 2) { anim(520 * n, k => { const s = 1 + Math.sin(k * Math.PI * 2 * n) * .12 * (1 - k); m.scale.set(s, 1, s); }, () => m.scale.set(1, 1, 1)); }

    /* ---------- pawns ---------- */
    let pcs = {};   // square → { g, c }
    function mk(col, i) { const g = U.piece(col), sh = T3.contact(B3.R * .95, .5); sh.position.y = .002; g.add(sh); g.userData.sh = sh; const [x, z] = xz(i); g.position.set(x, Y, z); if (col === 2) g.rotation.y = Math.PI; board.add(g); return g; }
    function lift(g, h) { g.position.y = Y + h; g.userData.h0 = h; const sh = g.userData.sh; if (sh) { sh.position.y = .002 - h; const s = 1 + h * .5; sh.scale.set(s, s, s); sh.material.opacity = .5 / (1 + h * 1.4); } }
    const hOf = g => g.userData.h0 || 0;
    function drop(g) { board.remove(g); }
    function land(g) { anim(160, k => { const s = 1 + Math.sin(k * Math.PI) * .05; g.scale.set(s, 1 / s, s); }, () => g.scale.set(1, 1, 1)); }
    function setup() {
      Object.values(pcs).forEach(p => drop(p.g)); pcs = {};
      let n = 0; const order = []; for (let i = 0; i < N * N; i++) if (pos.owner(i)) order.push(i);
      order.sort((a, b) => scr(b)[1] - scr(a)[1] || scr(a)[0] - scr(b)[0]);
      for (const i of order) { const c = pos.owner(i), g = mk(c, i); pcs[i] = { g, c }; g.visible = false; const d = 60 + (n++) * 24; kick(200);
        later(() => { g.visible = true; anim(240, q => lift(g, (1 - q) * (1 - q) * 1.2), () => { lift(g, 0); land(g); if (n % 2) SND.put(); }); }, d); }
      return n ? 60 + n * 24 + 300 : 120;
    }
    function rebuild() { Object.values(pcs).forEach(p => drop(p.g)); pcs = {}; for (let i = 0; i < N * N; i++) { const c = pos.owner(i); if (c) pcs[i] = { g: mk(c, i), c }; } kick(300); }
    // a captured pawn is knocked off the board: away from the capturer, tumbling, and fades
    function knock(g, from) {
      const [fx, fz] = from, x0 = g.position.x, z0 = g.position.z, dx = x0 - fx, dz = z0 - fz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      g.traverse(o => { if (o.material && !o.userData.cl) { o.material = o.material.clone(); o.material.transparent = true; o.userData.cl = 1; } });
      SND.take();
      anim(520, k => { g.position.x = x0 + ux * k * 1.6; g.position.z = z0 + uz * k * 1.6; lift(g, Math.sin(k * Math.PI * .8) * .9); g.rotation.x = uz * k * 2.2; g.rotation.z = -ux * k * 2.2;
        g.traverse(o => { if (o.material && o.userData.cl) o.material.opacity = 1 - io(Math.max(0, (k - .45) / .55)); }); }, () => { g.traverse(o => { if (o.userData.cl && o.material) o.material.dispose(); }); drop(g); });
    }
    function travel(g, f, to, done) {
      const [x0, z0] = xz(f), [x1, z1] = xz(to), h0 = hOf(g);
      anim(300, k => { const q = io(k); g.position.x = x0 + (x1 - x0) * q; g.position.z = z0 + (z1 - z0) * q; lift(g, h0 * (1 - q) + Math.sin(q * Math.PI) * .32); }, () => { lift(g, 0); SND.put(); land(g); if (done) done(); });
    }

    /* ---------- position ---------- */
    function refresh() { pos = E.replay(START, moves).pos; }
    function hud(msg) {
      const num = c => pos ? pos.count(c) : 0;
      const side = c => `<span class="hs ${pos && pos.turn === c && !over ? 'on' : ''}"><i class="dk" style="${DK[c - 1]}"></i>${pvp ? pname(c) : c === human ? L.you : OL ? esc(OL.names[c - 1]) : L.ai}<b>${num(c)}</b></span>`;
      ctx.hud(`${side(1)}<span class="hm">${msg || ''}</span>${side(2)}`);
    }
    function toast(msg) {
      if (toastEl) toastEl.remove(); clearTimeout(toastT);
      toastEl = document.createElement('div'); toastEl.className = 'bttoast'; toastEl.textContent = msg; document.body.appendChild(toastEl);
      const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, 2200);
    }
    const myMove = () => !!pos && !over && (pvp || pos.turn === human);
    function showMarks() {
      clear(hl); hintJ++;
      if (moves.length) { const m = moves[moves.length - 1]; mark(hl, GEO.sq, MAT.lastF, E.mFrom(m)); mark(hl, GEO.sq, MAT.last, E.mTo(m)); }
    }
    const prompt = () => pvp ? X.turn.replace('{p}', pname(pos.turn)) : L.turn;

    /* ---------- selection ---------- */
    function drawSel() {
      clear(mv); if (!sel) return;
      mark(mv, GEO.ring, MAT.sel, sel.from, .02);
      sel.cands.forEach(m => { const to = E.mTo(m); if (pos.owner(to)) mark(mv, GEO.ring, MAT.cap, to, .02); else mark(mv, GEO.dot, MAT.dest, to, .02); });
    }
    function select(i, cands) { deselect(); sel = { from: i, cands }; drawSel(); const p = pcs[i]; if (p) { const g = p.g, h0 = hOf(g); anim(130, k => lift(g, h0 + (.22 - h0) * io(k))); } SND.lift(); }
    function deselect() { clear(mv); if (sel && pcs[sel.from]) { const g = pcs[sel.from].g, h0 = hOf(g); if (h0 > 0) anim(120, k => lift(g, h0 * (1 - k))); } sel = null; }

    /* ---------- moves ---------- */
    function play(m, done) {
      const f = E.mFrom(m), to = E.mTo(m), cap = pos.owner(to) && pos.owner(to) !== pos.owner(f);
      clear(mv); sel = null;
      moves.push(m); refresh(); ply++; legal = []; onTurn(); showMarks(); hud('');
      const p = pcs[f]; delete pcs[f];
      if (!p) { rebuild(); later(done, 200); return; }
      const victim = cap ? pcs[to] : null; pcs[to] = p;
      if (victim) later(() => knock(victim.g, xz(f)), 150);
      travel(p.g, f, to, () => later(done, victim ? 260 : 30));
    }
    function commit(m) { busy = true; if (PZ) { const before = pos.clone(); pzOn = false; play(m, () => { busy = false; pzAfter(before); }); return; } if (OL && !olIn) OL.send(moves.length, m); olIn = false; play(m, () => { busy = false; next(); }); }
    function next() {
      if (stopped) return;
      const st = E.judge(pos);
      if (st.over) return end(st);
      legal = pos.moves(); showMarks(); onTurn();
      if (pvp || pos.turn === human) { hud(prompt()); return; }
      if (OL) { olWait(); return; } aiMove();
    }
    function glowWin(st) {
      if (st.why !== 'goal') return;
      for (let i = 0; i < N * N; i++) { const r = (i / N) | 0; if (pos.owner(i) === st.winner && ((st.winner === 1 && r === 0) || (st.winner === 2 && r === N - 1))) { const p = pcs[i]; pulse(mark(hl, GEO.sq, MAT.win, i, .008), 3); if (p) anim(900, k => lift(p.g, Math.sin(k * Math.PI) * .5)); } }
    }
    function end(st) {
      over = true; busy = false; clear(mv); if (ctx.onTurn) ctx.onTurn(-1);
      const why = X.why[st.why] || ''; glowWin(st);
      if (pvp) { const wt = X.win.replace('{p}', pname(st.winner)); SND.win(); hud(wt); later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: why, pvp: true, winnerText: wt }), 1100); return; }
      const win = st.winner === human; if (win) SND.win(); else SND.lose();
      hud(win ? L.win : L.lose);
      later(() => ctx.onEnd({ win, draw: false, level: ctx.level, score: why }), 1100);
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
        if (m == null || m < 0) { try { E.setRule(rule); m = E.think(null, mvs, Math.min(ctx.level || 4, 6)).move; } catch (e) { m = -1; } }
        later(() => { if (id !== jid || over) return; thinking = false; if (m == null || !legal.includes(m)) m = legal[0]; commit(m); }, Math.max(0, 380 - (Date.now() - t0)));
      };
      worker.onmessage = e => { const r = e.data; if (r.id === id && r.type === 'result') reply(r.error ? null : r.move); };
      worker.onerror = () => { worker = null; reply(null); };
      worker.postMessage({ type: 'think', id, start: null, moves: mvs, level: Math.max(1, Math.min(20, +ctx.level || 4)), rule });
    }

    /* ---------- input ---------- */
    function cellOf(e) {
      const p = T3.pick(e, Y); if (!p) return -1;
      let c = Math.floor(p.x + N / 2), r = Math.floor(p.z + N / 2);
      if (c < 0 || c > N - 1 || r < 0 || r > N - 1) return -1;
      if (flip) { c = N - 1 - c; r = N - 1 - r; }
      return r * N + c;
    }
    function onClick(e) {
      if (PZ && !pzOn) return;
      if (over || busy || thinking || !pos || !myMove() || T3.wasDrag()) return;
      const i = cellOf(e); if (i < 0) { deselect(); return; }
      const me = pos.turn;
      if (sel) { const m = sel.cands.find(x => E.mTo(x) === i); if (m != null) { commit(m); return; } }
      if (pos.owner(i) === me) {
        if (sel && sel.from === i) { deselect(); return; }
        const c = legal.filter(m => E.mFrom(m) === i); if (!c.length) { toast(X.dest); return; }
        select(i, c); return;
      }
      if (!sel) { toast(X.own); return; }
      deselect();
    }
    ctx.el.addEventListener('click', onClick);
    const onPcs = e => { if (!stopped && pos && e.detail && e.detail.id === 'breakthrough') { sel = null; clear(mv); rebuild(); } };
    addEventListener('atlas-pieces', onPcs);

    function begin() {
      timers.forEach(clearTimeout); timers.length = 0; clear(mv); clear(hl);
      moves = OL ? OL.moves() : RS ? RS.moves.slice() : []; if (RS) ply = moves.length; over = false; busy = true; sel = null; thinking = false; jid++;
      refresh(); legal = pos.moves(); const wait = moves.length ? (rebuild(), showMarks(), 300) : setup(); hud('');
      later(() => { busy = false; next(); }, wait + 200);
    }
    /* ---------- puzzle / lesson mode (ctx.pz, 2026-12-05): a position from board/breakthrough/puzzles.json or lessons.json (8×8), no AI;
       atlas/puzzles.js · atlas/lessons3d.js judge each move (ctx.pz.moved(m, info)) and play the replies (api.pz.play). The solver is
       the game's own exact one (engine.js duelGood / duelReply / duelReplies — what board/breakthrough/app.js asks its worker), run in the
       engine worker. Marks: points [square, 'ok'|'ng'|'hl'|'ring'] or a whole move { m, cls } (a ring where it starts, a disc where
       it lands). ---------- */
    let pzOn = false, pzJ = 0;
    const pzMk = new TH.Group(); board.add(pzMk);
    const PZC = { ok: 0x2fd17a, ng: 0xff3b30, hl: 0xffb21a, ring: 0xffc928 }, pzMat = {};
    const pm = (k, op) => pzMat[k + op] || (pzMat[k + op] = basic(PZC[k] != null ? PZC[k] : PZC.hl, op));
    const GEO2 = { cup: new TH.CircleGeometry(.42, 40) }; GEO2.cup.rotateX(-Math.PI / 2);
    function pzState() { const st = E.judge(pos); return { over: !!st.over, winner: st.winner || 0, why: st.why || '', turn: pos.turn, n: moves.length }; }
    function pzAfter(before) { const m = moves[moves.length - 1]; legal = pos.moves(); over = !!E.judge(pos).over; if (PZ.moved) PZ.moved(m, Object.assign({ before }, pzState())); }
    function pzWait() { busy = false; over = !!(pos && E.judge(pos).over); legal = pos ? pos.moves() : []; pzOn = !PZ.lock && !over; showMarks(); hud(''); }
    function pzLoad(spec, me, o) {
      PZ.spec = spec || null; PZ.me = me === 2 ? 2 : 1; PZ.lock = !!(o && o.lock);
      if (!E) return;   // (the engine is still loading: it starts from PZ)
      timers.forEach(clearTimeout); timers.length = 0; jid++; pzJ++; pzOn = false; clear(pzMk); clear(mv); sel = null; clear(hl);
      START = PZ.spec; human = PZ.me; flip = human === 2; if (U.setFlip) U.setFlip(flip); E.setRule(rule);
      moves = []; over = false; busy = true; refresh(); legal = pos.moves(); const wait = setup(); hud('');
      later(() => { pzWait(); if (PZ.ready) PZ.ready(); }, wait + 150);
    }
    function pzMark(list) {
      clear(pzMk); if (list == null || !pos) return;
      const L0 = typeof list === 'number' ? [[list, 'ring']] : list;
      for (const e0 of L0) {
        const e = Array.isArray(e0) && e0[0] && typeof e0[0] === 'object' ? { m: e0[0].m, cls: e0[1] } : e0;   // ([{ m }, cls]: the lessons' marks, atlas/lessons3d.js)
        if (e && !Array.isArray(e) && e.m != null) {
          if (e.m < 0) continue; const k = e.cls || 'ok';
          mark(pzMk, GEO.ring, pm(k, .95), E.mFrom(e.m), .05); mark(pzMk, GEO2.cup, pm(k, .5), E.mTo(e.m), .012); mark(pzMk, GEO.ring, pm(k, .95), E.mTo(e.m), .05); continue;   // (the landing square ringed too: a capture's disc is under the taken pawn)
        }
        const [q, k] = Array.isArray(e) ? e : [e.at, e.cls]; if (!(q >= 0 && q < N * N)) continue;
        if (k === 'ring') { mark(pzMk, GEO2.cup, pm('hl', .4), q, .012); mark(pzMk, GEO.ring, pm('ring', 1), q, .05); continue; }
        mark(pzMk, GEO2.cup, pm(k, k === 'hl' ? .42 : .5), q, .012); if (k === 'ng') mark(pzMk, GEO.ring, pm('ng', .95), q, .05);
      }
      kick(400);
    }
    // the engine worker's exact solver (the 2D's requests): 'duel' = the first moves that win within n whatever the reply,
    // 'duelReply' = the defender's most stubborn reply, 'replies' = every move with the attacker's fastest win after it (0 = none)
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
      play: m => new Promise(res => { if (!pos || !pos.moves().includes(m)) return res(false); pzOn = false; busy = true; clear(pzMk); clear(mv); sel = null; play(m, () => { busy = false; legal = pos.moves(); over = !!E.judge(pos).over; res(true); }); }),
      undo(k = 1) { timers.forEach(clearTimeout); timers.length = 0; clear(mv); sel = null; moves.splice(Math.max(0, moves.length - k)); refresh(); legal = pos.moves(); over = false; rebuild(); clear(pzMk); showMarks(); },
      moves: () => moves.slice(),
      state: () => pos ? pzState() : {},
      mark: pzMark,
      pos: () => pos ? pos.clone() : null,
      start: () => E ? E.replay(START, []).pos : null,
      engine: () => E,
      // the first moves that win within `left` own moves whatever the reply (engine duelGood: what board/breakthrough/app.js accepts)
      good: (left, mvs) => pzAsk({ type: 'duel', moves: (mvs || moves).slice(), n: left }).then(r => r && r.list ? r.list.map(x => x.m) : []),
      // the defender's most stubborn reply (engine duelReply), `left` = the attacker's moves left after it
      reply: left => pzAsk({ type: 'duelReply', moves: moves.slice(), n: left }).then(r => r && r.move != null && r.move >= 0 ? r.move : null),
      // every move of the side to move with the attacker's fastest forced win after it (0 = none within K: a defence that holds)
      saves: (K, mvs) => pzAsk({ type: 'replies', moves: (mvs || moves).slice(), n: K }).then(r => r && r.list ? r.list : []),
      // the engine's own move at a level (the attacker's best try after a defence that holds)
      best: lv => pzAsk({ type: 'think', moves: moves.slice(), level: lv || 16 }).then(r => r && r.move != null && r.move >= 0 ? r.move : null),
    };

    hud('');
    loadEngine().then(e => { if (stopped) return; E = e; E.setRule(rule); if (PZ) { worker = newWorker(); pzLoad(PZ.spec, PZ.me, { lock: PZ.lock }); return; } if (!pvp && !OL) worker = newWorker(); begin(); }).catch(() => hud('⚠'));

    const dbg = {
      olLegal: () => pos ? pos.moves() : [], olCommit: m => { if (OL && pos && !busy && !thinking && !over) commit(m); },   // (tests: a move of the player on the table, online)
      at: i => { const [x, z] = xz(i); return T3.project(x, z, Y); },
      state: () => ({ moves: moves.length, turn: pos && pos.turn, human, pvp, over, busy, thinking, pzOn, n: N, sel: sel ? sel.from : null, pieces: Object.keys(pcs).length }),
      legal: () => legal.slice(),
      play: m => { if (busy || over || thinking || (PZ && !pzOn) || !legal.includes(m)) return false; commit(m); return true; },
      pz: () => PZ ? pzApi : null,
    };
    window.Atlas3D.breakthrough._dbg = dbg;
    const myTurn = () => !!pos && !over && !busy && !thinking && (pvp || pos.turn === human);
    const undoN = () => pvp ? 1 : 2;
    function finish(loser, why) {
      if (over || !pos) return;
      over = true; busy = false; thinking = false; jid++; hintJ++; clear(mv); sel = null; if (ctx.onTurn) ctx.onTurn(-1);
      const r = t(why === 'time' ? 'act.timeout' : 'act.resigned');
      if (pvp) { const wt = X.win.replace('{p}', pname(3 - loser)); hud(wt); return later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: t('act.pvpEnd', { p: pname(loser), r, w: wt }), pvp: true, winnerText: wt }), 200); }
      hud(L.lose); later(() => ctx.onEnd({ win: false, draw: false, level: ctx.level, score: r }), 200);
    }
    const api = {
      human: human - 1, pz: PZ ? pzApi : null,
      canUndo: () => myTurn() && moves.length >= undoN() && (pvp || moves.length - undoN() >= (human === 2 ? 1 : 0)),
      undo() { if (!api.canUndo()) return; timers.forEach(clearTimeout); timers.length = 0; jid++; deselect(); moves.splice(moves.length - undoN()); refresh(); rebuild(); ply++; busy = false; next(); },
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
            [mark(hl, GEO.ring, MAT.hint, E.mFrom(m), .03), mark(hl, GEO.dot, MAT.hint, E.mTo(m), .03)].forEach(x => pulse(x, 2));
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
        Object.values(MAT).forEach(m => m.dispose()); Object.values(GEO).forEach(g => g.dispose()); Object.values(pzMat).forEach(m => m.dispose()); GEO2.cup.dispose();
        if (window.Atlas3D.breakthrough._dbg === dbg) delete window.Atlas3D.breakthrough._dbg;
      },
      _debug: dbg,
    };
    return api;
  }

  /* ---------- the board card: Lv.1 … Lv.20 ---------- */
  const LVD = {
    ja: ['入門：目の前の取りだけを見る', '初級〜中級：取られる駒と侵入に気づく', '上級：数手先の突破を読む', '最上級：競走を読み切り、壁を崩す'],
    en: ['Beginner: sees only the capture in front of it', 'Novice–intermediate: notices hanging pawns and intruders', 'Advanced: reads breakthroughs a few moves ahead', 'Top: reads the races out and breaks walls'],
    zh: ['入门：只看眼前的吃子', '初级～中级：会注意被吃的棋子和入侵', '高级：能算几步后的突破', '最高级：算清赛跑并攻破防线'],
    'zh-TW': ['入門：只看眼前的吃子', '初級～中級：會注意被吃的棋子與入侵', '高級：能算幾步後的突破', '最高級：算清賽跑並攻破防線'],
    ko: ['입문: 눈앞의 잡기만 본다', '초급~중급: 잡힐 말과 침입을 알아챈다', '상급: 몇 수 앞의 돌파를 읽는다', '최상급: 경주를 끝까지 읽고 벽을 무너뜨린다'],
    es: ['Principiante: solo ve la captura de delante', 'Novato–intermedio: ve peones colgados e intrusos', 'Avanzado: calcula rupturas a unas jugadas', 'Experto: calcula las carreras y rompe muros'],
    fr: ['Débutant : ne voit que la prise devant lui', 'Novice–intermédiaire : repère pions en prise et intrus', 'Avancé : calcule les percées quelques coups plus loin', 'Expert : calcule les courses et brise les murs'],
    pt: ['Iniciante: só vê a captura da frente', 'Novato–intermediário: percebe peões soltos e invasores', 'Avançado: calcula rupturas alguns lances à frente', 'Especialista: calcula as corridas e rompe muralhas'],
    de: ['Anfänger: sieht nur das Schlagen direkt vor sich', 'Einsteiger–Mittel: erkennt hängende Bauern und Eindringlinge', 'Fortgeschritten: rechnet Durchbrüche ein paar Züge voraus', 'Experte: rechnet Wettläufe aus und knackt Mauern'],
    ru: ['Начальный: видит только взятие перед собой', 'Новичок–средний: замечает висящие пешки и прорывы', 'Продвинутый: считает прорывы на несколько ходов', 'Эксперт: досчитывает гонки и ломает стены'],
    tr: ['Başlangıç: yalnızca önündeki almayı görür', 'Acemi–orta: açıkta piyonları ve sızanları fark eder', 'İleri: birkaç hamle sonraki yarmaları okur', 'Uzman: yarışları sonuna dek okur, duvarları yıkar'],
    id: ['Pemula: hanya melihat tangkapan di depannya', 'Dasar–menengah: melihat bidak terancam dan penyusup', 'Mahir: membaca terobosan beberapa langkah ke depan', 'Ahli: membaca balapan sampai habis dan menjebol tembok'],
    hi: ['शुरुआती: सिर्फ़ सामने का कब्ज़ा देखता है', 'नौसिखिया–मध्यम: खुले प्यादे और घुसपैठ पहचानता है', 'उन्नत: कुछ चाल आगे की सेंध पढ़ता है', 'विशेषज्ञ: दौड़ पूरी पढ़ता है और दीवारें तोड़ता है'],
    ar: ['مبتدئ: يرى الأسر أمامه فقط', 'مبتدئ–متوسط: ينتبه للبيادق المكشوفة والمتسللين', 'متقدم: يحسب الاختراقات لبضع نقلات', 'خبير: يحسب السباقات حتى النهاية ويهدم الجدران'],
  };
  const RATING = [0, 100, 256, 395, 534, 681, 858, 1009, 1101, 1236, 1340, 1448, 1493, 1571, 1638, 1742, 1820, 1880, 1972, 2042, 2107];   // board/breakthrough/app.js RT_LV (2026-11-28 measured)
  function levelInfo(n, lang) { const D = LVD[lang] || LVD.en; return { name: '', desc: D[n <= 4 ? 0 : n <= 9 ? 1 : n <= 15 ? 2 : 3], rating: RATING[n] }; }
  const sx = l => TX[l] || TX.en;
  // the board-size cards' pictures: a small board with the two rows of pawns each side
  function kindArt(sid, v) {
    const n = SIZES.includes(+v) ? +v : 8, u = 80 / n, w = 88;
    let o = `<svg viewBox="0 0 ${w} ${w}" aria-hidden="true"><rect width="${w}" height="${w}" rx="5" fill="#4a2c18"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o += `<rect x="${4 + x * u}" y="${4 + y * u}" width="${u}" height="${u}" fill="${(x + y) % 2 ? '#7a4f2c' : '#e7cf9f'}"/>`;
    for (let x = 0; x < n; x++) for (const y of [0, 1, n - 2, n - 1]) o += `<circle cx="${4 + (x + .5) * u}" cy="${4 + (y + .5) * u}" r="${u * .32}" fill="${y < 2 ? '#2a1c14' : '#f3e3c0'}" stroke="${y < 2 ? '#000' : '#a87b3e'}" stroke-width=".6"/>`;
    return o + '</svg>';
  }
  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.breakthrough = { online: { lazy: 'olboard', board: true }, mx: true, levels: 20, sides: true, modes: ['ai', 'rated', 'pvp'], table: true, tableModes: ['ai', 'pvp'], clock: 'fis', sizes: SIZES, size0: 8, sizeLabel: l => sx(l).size,
    sizeName: (z, l) => sx(l).sz[z] ? sx(l).sz[z][0] : z + '×' + z, optInfo: (sid, v, l) => sid === 'bvSize' && sx(l).sz[v] ? { sub: sx(l).sz[v][1] } : null, kindArt, levelInfo, start, SND };
})();
