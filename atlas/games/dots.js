/* =====================================================================
   Dots and Boxes on the portal.
   • The board card: 10 AI levels (names / descriptions from the full game,
     board/dots/i18n.js 'lv' / 'lvd'; ratings from its rated ladder, board/dots/rated.js
     RT_LV for 4×4), first / second, board size 3×3 · 4×4 · 5×5 boxes (4×4 as
     in the 2D game), AI game or two players. フル機能 opens board/dots/?skin=atlas.
   • ちゃぶ台で遊ぶ (table: true): the game is played in the spiral notebook
     (atlas/models/dots.js) with the game's own AI worker (../board/dots/engine.js:
     the same search, solvers and opening book as the full game).
     Tap between two dots: the player's ballpoint pen (red = first, blue =
     second) lifts off the table, draws the line on the page with an animated
     stroke and stays hovering; a closed box is hatched and initialled in the
     closer's ink and that player draws again. The page is a canvas texture,
     redrawn only when a line is committed; the running stroke is a ribbon.
   Adapter contract: see atlas/games/reversi.js.
   ===================================================================== */
(function () {
  'use strict';
  const BASE = '../board/dots/', EV = '20261115p';   // same engine file (and cache key) as the full game
  const LV = {"ja":["","入門","初級","初級+","中級","中級+","上級","達人","名人","超人","最強"],"en":["","Beginner","Novice","Novice+","Intermediate","Intermediate+","Advanced","Expert","Master","Grandmaster","Strongest"],"zh":["","入门","初级","初级+","中级","中级+","高级","达人","大师","宗师","最强"],"ko":["","입문","초급","초급+","중급","중급+","상급","달인","명인","초인","최강"],"es":["","Principiante","Novato","Novato+","Intermedio","Intermedio+","Avanzado","Experto","Maestro","Gran maestro","Máximo"],"fr":["","Débutant","Novice","Novice+","Intermédiaire","Intermédiaire+","Avancé","Expert","Maître","Grand maître","Maximal"],"pt":["","Iniciante","Novato","Novato+","Intermediário","Intermediário+","Avançado","Expert","Mestre","Grão-mestre","Máximo"],"de":["","Anfänger","Neuling","Neuling+","Mittel","Mittel+","Fortgeschritten","Experte","Meister","Großmeister","Stärkste"],"hi":["","शुरुआती","नौसिखिया","नौसिखिया+","मध्यम","मध्यम+","उन्नत","विशेषज्ञ","उस्ताद","महाउस्ताद","सबसे मज़बूत"],"ar":["","مبتدئ","مستجد","مستجد+","متوسط","متوسط+","متقدم","خبير","أستاذ","أستاذ كبير","الأقوى"], "ru": ['', 'Начальный', 'Новичок', 'Новичок+', 'Средний', 'Средний+', 'Продвинутый', 'Эксперт', 'Мастер', 'Гроссмейстер', 'Сильнейший'], "zh-TW": ['', '入門', '初級', '初級+', '中級', '中級+', '高級', '最高級', '大師', '特級大師', '最強'], "id": ['', 'Pemula', 'Dasar', 'Dasar+', 'Menengah', 'Menengah+', 'Mahir', 'Ahli', 'Master', 'Grandmaster', 'Terkuat'], "tr": ['', 'Başlangıç', 'Acemi', 'Acemi+', 'Orta', 'Orta+', 'İleri', 'Uzman', 'Usta', 'Büyük usta', 'En güçlü']};
  const LVD = {"ja":["","でたらめに引く","取れる箱は取る","3辺目を渡さない","渡すなら最小の鎖","鎖を数える・ダブルディール","3手読み＋鎖解析","深読み＋終盤完全読み","完全読みソルバー（3×3は全解析）","3秒・並列探索＋5×5終盤の高速完全読み、4×4は完全プレイ","5秒・並列探索＋5×5終盤の高速完全読み、4×4は完全プレイ"],"en":["","draws at random","takes any free box","never gives a 3rd side","sacrifices the smallest chain","counts chains, double-deals","3-ply search + chain analysis","deep search + exact endgame","exact solver (3×3 fully solved)","3 s, parallel search + fast exact 5×5 endgames; perfect play on 4×4","5 s, parallel search + fast exact 5×5 endgames; perfect play on 4×4"],"zh":["","随机画线","能拿的格子就拿","不送第三条边","送最短的链","数链·双交","3步搜索＋链分析","深度搜索＋残局完全解","完全解算器（3×3完全解析）","3秒·并行搜索＋5×5残局快速完全解，4×4完美对弈","5秒·并行搜索＋5×5残局快速完全解，4×4完美对弈"],"ko":["","무작위로 긋기","얻을 수 있는 상자는 얻기","세 번째 변을 주지 않음","가장 짧은 사슬을 내줌","사슬 세기·더블딜","3수 탐색＋사슬 분석","깊은 탐색＋종반 완전 해석","완전 해석 솔버 (3×3 전체 해석)","3초·병렬 탐색＋5×5 종반 고속 완전 해석, 4×4는 완벽한 플레이","5초·병렬 탐색＋5×5 종반 고속 완전 해석, 4×4는 완벽한 플레이"],"es":["","traza al azar","toma cualquier cuadro libre","nunca da un 3.er lado","sacrifica la cadena más corta","cuenta cadenas, hace double-deal","búsqueda a 3 plies + análisis de cadenas","búsqueda profunda + final exacto","solver exacto (3×3 totalmente resuelto)","3 s, búsqueda paralela + finales de 5×5 calculados con exactitud; juego perfecto en 4×4","5 s, búsqueda paralela + finales de 5×5 calculados con exactitud; juego perfecto en 4×4"],"fr":["","trace au hasard","prend toute case libre","ne donne jamais de 3e côté","sacrifie la plus courte chaîne","compte les chaînes, double-deal","recherche à 3 demi-coups + chaînes","recherche profonde + finale exacte","solveur exact (3×3 entièrement résolu)","3 s, recherche parallèle + finales 5×5 calculées exactement ; jeu parfait en 4×4","5 s, recherche parallèle + finales 5×5 calculées exactement ; jeu parfait en 4×4"],"pt":["","traça ao acaso","pega qualquer quadrado livre","nunca dá o 3º lado","sacrifica a menor corrente","conta correntes, faz double-deal","busca de 3 lances + análise de correntes","busca profunda + final exato","solver exato (3×3 totalmente resolvido)","3 s, busca paralela + finais de 5×5 calculados com exatidão; jogo perfeito no 4×4","5 s, busca paralela + finais de 5×5 calculados com exatidão; jogo perfeito no 4×4"],"de":["","zieht zufällig","nimmt jedes freie Kästchen","gibt nie eine 3. Seite","opfert die kürzeste Kette","zählt Ketten, Double-Deal","3 Halbzüge Suche + Kettenanalyse","tiefe Suche + exaktes Endspiel","exakter Solver (3×3 vollständig gelöst)","3 s, parallele Suche + exakte 5×5-Endspiele; spielt 4×4 perfekt","5 s, parallele Suche + exakte 5×5-Endspiele; spielt 4×4 perfekt"],"hi":["","यादृच्छिक रेखा खींचता है","कोई भी खुला डिब्बा ले लेता है","कभी तीसरी भुजा नहीं देता","सबसे छोटी चेन क़ुर्बान करता है","चेन गिनता है, डबल-डील करता है","3-प्लाई खोज + चेन विश्लेषण","गहरी खोज + सटीक एंडगेम","सटीक सॉल्वर (3×3 पूरी तरह हल)","3 से., समानांतर खोज + 5×5 अंतिम चरण की तेज़ सटीक गणना; 4×4 पर परफ़ेक्ट खेल","5 से., समानांतर खोज + 5×5 अंतिम चरण की तेज़ सटीक गणना; 4×4 पर परफ़ेक्ट खेल"],"ar":["","يرسم عشوائياً","يأخذ أي مربع متاح","لا يعطي ضلعاً ثالثاً أبداً","يضحّي بأقصر سلسلة","يعدّ السلاسل ويستخدم الصفقة المزدوجة","بحث بعمق 3 + تحليل السلاسل","بحث عميق + نهاية دقيقة","محلّل دقيق (3×3 محلولة بالكامل)","3 ث، بحث متوازٍ + حساب دقيق سريع لنهايات 5×5؛ لعب مثالي على 4×4","5 ث، بحث متوازٍ + حساب دقيق سريع لنهايات 5×5؛ لعب مثالي على 4×4"], "ru": ['', 'проводит линии наугад', 'берёт любой свободный квадрат', 'никогда не даёт третью сторону', 'жертвует самую короткую цепочку', 'считает цепочки, двойной отказ', 'поиск на 3 хода + анализ цепочек', 'глубокий поиск + точный эндшпиль', 'точный решатель (3×3 решено полностью)', '3 с, параллельный поиск + быстрый точный эндшпиль 5×5; идеальная игра на 4×4', '5 с, параллельный поиск + быстрый точный эндшпиль 5×5; идеальная игра на 4×4'], "zh-TW": ['', '隨機畫線', '能拿的格子都拿', '絕不畫出第3邊', '犧牲最短的鏈', '計算鏈並使用雙交', '3層搜尋＋鏈分析', '深入搜尋＋精確殘局', '精確求解（3×3完全解開）', '3秒，平行搜尋＋快速精確5×5殘局；4×4完美對弈', '5秒，平行搜尋＋快速精確5×5殘局；4×4完美對弈'], "id": ['', 'menggambar acak', 'mengambil kotak bebas apa pun', 'tak pernah memberi sisi ketiga', 'mengorbankan rantai terpendek', 'menghitung rantai, double-deal', 'pencarian 3 lapis + analisis rantai', 'pencarian mendalam + akhir permainan tepat', 'pemecah tepat (3×3 terpecahkan penuh)', '3 dtk, pencarian paralel + akhir 5×5 tepat dan cepat; sempurna di 4×4', '5 dtk, pencarian paralel + akhir 5×5 tepat dan cepat; sempurna di 4×4'], "tr": ['', 'rastgele çizer', 'boştaki her kutuyu alır', 'asla 3. kenarı vermez', 'en kısa zinciri feda eder', 'zincirleri sayar, çifte bırakır', '3 katmanlı arama + zincir analizi', 'derin arama + kesin oyunsonu', 'kesin çözücü (3×3 tamamen çözüldü)', '3 sn, paralel arama + hızlı kesin 5×5 oyunsonu; 4×4\'te kusursuz', '5 sn, paralel arama + hızlı kesin 5×5 oyunsonu; 4×4\'te kusursuz']};
  const RATING = [0, 100, 390, 680, 925, 1170, 1430, 1950, 2140, 2270, 2500, 2700, 2800];   // board/dots/rated.js RT_LV[4]
  const WHO = {
    ja: ['はじめての人に', 'ルールを覚えた人に', '慣れてきた人に', '強い人に', '上級者でも手ごわい', '最強レベル'],
    en: ['for first-timers', 'once you know the rules', 'getting the hang of it', 'for strong players', 'tough even for experts', 'the very strongest'],
    zh: ['适合初次玩', '适合刚学会规则', '适合渐渐上手', '适合高手', '高手也觉得难缠', '最强等级'],
    ko: ['처음 하는 사람에게', '규칙을 익힌 사람에게', '익숙해진 사람에게', '강한 사람에게', '고수도 버거운', '최강 레벨'],
    es: ['para principiantes', 'si ya sabes las reglas', 'si ya le vas pillando el truco', 'para jugadores fuertes', 'difícil incluso para expertos', 'el más fuerte'],
    fr: ['pour débuter', 'si tu connais les règles', 'si tu prends le coup de main', 'pour les bons joueurs', 'coriace même pour les experts', 'le plus fort'],
    pt: ['para iniciantes', 'para quem já sabe as regras', 'para quem está pegando o jeito', 'para jogadores fortes', 'difícil até para experts', 'o mais forte'],
    de: ['für Einsteiger', 'wenn du die Regeln kennst', 'wenn du den Dreh raus hast', 'für starke Spieler', 'selbst für Profis knifflig', 'die stärkste Stufe'],
    hi: ['पहली बार खेलने वालों के लिए', 'नियम सीख चुके लोगों के लिए', 'जिन्हें आदत हो रही है उनके लिए', 'मज़बूत खिलाड़ियों के लिए', 'विशेषज्ञों के लिए भी कठिन', 'सबसे मज़बूत स्तर'],
    ar: ['لمن يلعب أول مرة', 'لمن تعلّم القواعد', 'لمن بدأ يعتاد اللعب', 'للاعبين الأقوياء', 'صعب حتى على الخبراء', 'أقوى مستوى'],
    ru: ['для первой игры', 'когда знаете правила', 'когда освоились', 'для сильных игроков', 'трудно даже экспертам', 'самый сильный'],
    'zh-TW': ['給第一次玩的人', '懂規則之後', '漸漸上手時', '給高手', '連專家都覺得難', '最強'],
    id: ['untuk pemula', 'setelah tahu aturannya', 'mulai terbiasa', 'untuk pemain kuat', 'sulit bahkan bagi ahli', 'yang terkuat'],
    tr: ['ilk kez oynayanlar için', 'kuralları bilince', 'alışmaya başlayınca', 'güçlü oyuncular için', 'uzmanlar için bile zor', 'en güçlüsü'],
  };
  const WG = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5];
  const TX = {
    ja: { again: 'もう1本！', n: ['赤', '青'], turn: '{p}の番', win: '{p}の勝ち' },
    en: { again: 'Draw again!', n: ['Red', 'Blue'], turn: '{p} to move', win: '{p} wins' },
    zh: { again: '再画一条！', n: ['红', '蓝'], turn: '轮到{p}', win: '{p}胜' },
    ko: { again: '한 줄 더!', n: ['빨강', '파랑'], turn: '{p} 차례', win: '{p} 승리' },
    es: { again: '¡Otra línea!', n: ['Rojo', 'Azul'], turn: 'Turno: {p}', win: 'Gana {p}' },
    fr: { again: 'Encore un trait !', n: ['Rouge', 'Bleu'], turn: 'Trait : {p}', win: 'Victoire : {p}' },
    pt: { again: 'Mais uma linha!', n: ['Vermelho', 'Azul'], turn: 'Vez: {p}', win: 'Vitória: {p}' },
    de: { again: 'Noch ein Strich!', n: ['Rot', 'Blau'], turn: '{p} am Zug', win: '{p} gewinnt' },
    hi: { again: 'एक और रेखा!', n: ['लाल', 'नीला'], turn: '{p} की बारी', win: '{p} की जीत' },
    ar: { again: 'خط آخر!', n: ['الأحمر', 'الأزرق'], turn: 'دور {p}', win: 'فوز {p}' },
    ru: { again: 'Ещё линия!', n: ['Красные', 'Синие'], turn: 'Ход: {p}', win: 'Победа: {p}' },
    'zh-TW': { again: '再畫一條！', n: ['紅方', '藍方'], turn: '輪到{p}', win: '{p}獲勝' },
    id: { again: 'Gambar lagi!', n: ['Merah', 'Biru'], turn: 'Giliran {p}', win: '{p} menang' },
    tr: { again: 'Tekrar çiz!', n: ['Kırmızı', 'Mavi'], turn: 'Sıra: {p}', win: '{p} kazandı' },
  };
  const SIZE_L = { ja: '盤の大きさ', en: 'Board size', zh: '棋盘大小', ko: '판 크기', es: 'Tamaño', fr: 'Taille', pt: 'Tamanho', de: 'Brettgröße', hi: 'बोर्ड आकार', ar: 'حجم اللوحة', ru: 'Размер доски', 'zh-TW': '棋盤大小', id: 'Ukuran papan', tr: 'Tahta boyutu' };

  const SND = (() => {   // pen on paper, a little chime for a box (the portal's sound setting and AudioContext)
    const C = () => { try { if (window.Atlas && Atlas.sfxOn && !Atlas.sfxOn()) return null; const c = window.__atlasAC; return c && c.state === 'running' ? c : null; } catch (e) { return null; } };
    let nb = null;
    const at = f => { const c = C(); if (c) try { f(c, c.currentTime + .005); } catch (e) {} };
    const tone = (c, t, f, dur, vol) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05); };
    return {
      scratch: ms => at((c, t) => {
        if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / 37)); }
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), dur = ms / 1000; s.buffer = nb; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .8;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .03); g.gain.setValueAtTime(.09, t + dur * .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + .05);
      }),
      box: (k, n = 1) => at((c, t) => { const S = [523.25, 659.25, 783.99, 1046.5], r = Math.pow(2, Math.min(n - 1, 8) * 2 / 12); for (let i = 0; i < k; i++) tone(c, t + i * .07, S[Math.min(i + 1, 3)] * r, .45, .07); }),   // n: chain position → a whole tone higher each
    };
  })();

  // the notebook page, its ink and the two pens: shared by table play and the rules tour (atlas/rules/dots.js),
  // so a demo line is drawn exactly as in a game. n = boxes per side.
  function kit(T3, n, o) {   // o.tall: force the upright-phone layout on / off
    const THREE = window.THREE, D = T3.dots, K0 = { dead: false };
    const look = D.curLook ? D.curLook() : 'notebook'; let set = D.curSet ? D.curSet() : 'ballpoint';
    const INK = D.inkOf ? D.inkOf(set, look).slice() : [D.RED, D.BLUE];   // (the chosen tools' red and blue; a lighter pair on a dark board)
    // the handwriting on the page: the bundled hand of atlas/models/dots.js (Architects Daughter), the same on every device
    const HF = px => D.handFont ? D.handFont(px) : `italic 700 ${px}px "Segoe Print","Bradley Hand","Comic Sans MS","Chalkboard SE",cursive`;
    /* ---------- the notebook, the page we draw on, the two pens ---------- */
    const root = new THREE.Group(), nb = D.board ? D.board(look, false) : D.notebook(false); root.add(nb);
    const PW = D.PW, PD = D.PD, PY = D.PY;
    const page = nb.userData.page;
    // the board: (n+1)² dots spread over the same square as the model's 6 × 6 grid
    const SP = 5.6 / n, X0 = PW / 2 - n * SP / 2, Z0 = PD / 2 + D.GZ - n * SP / 2;
    const dotP = (r, c) => [X0 + c * SP, Z0 + r * SP];   // page units from the top-left corner
    const HN = (n + 1) * n, E = HN + n * (n + 1), B = n * n;
    const edgeRC = e => e < HN ? { h: true, r: Math.floor(e / n), c: e % n } : { h: false, r: Math.floor((e - HN) / (n + 1)), c: (e - HN) % (n + 1) };
    const boxEdges = bx => { const r = Math.floor(bx / n), c = bx % n; return [r * n + c, (r + 1) * n + c, HN + r * (n + 1) + c, HN + r * (n + 1) + c + 1]; };
    const edgeBoxes = e => { const q = edgeRC(e), o = []; if (q.h) { if (q.r > 0) o.push((q.r - 1) * n + q.c); if (q.r < n) o.push(q.r * n + q.c); } else { if (q.c > 0) o.push(q.r * n + q.c - 1); if (q.c < n) o.push(q.r * n + q.c); } return o; };
    // canvas: cached paper (noise, ruling aligned with the dots, margin, punched holes) + the ink of the game on top
    // (square power-of-two canvases drawn with a vertical squash: WebGL would otherwise resize every upload)
    const s = T3.texScale(), CW = Math.round(2048 * s), CH = Math.round(CW * PD / PW), PH = CW, K = CW / PW, U = v => v * K;
    const paper = document.createElement('canvas'); paper.width = CW; paper.height = PH;
    {
      const c = paper.getContext('2d'); c.setTransform(1, 0, 0, PH / CH, 0, 0);
      const dots = []; for (let r = 0; r <= n; r++) for (let cc = 0; cc <= n; cc++) dots.push(dotP(r, cc));
      D.surface(look, c, U, { dots, sp: SP, z0: Z0 });
    }
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = PH;
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
    page.material = page.material.clone(); page.material.map = tex; page.material.needsUpdate = true;
    // a line's stroke, the same every time it is drawn (seeded by the edge): start, control point, end in page units
    function strokeOf(e) {
      let q = 7919 * (e + 1) + n * 31; const rr = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const g = edgeRC(e), a = .12;
      let [x1, z1] = dotP(g.r, g.c), [x2, z2] = g.h ? dotP(g.r, g.c + 1) : dotP(g.r + 1, g.c);
      if (g.h) { x1 += a; x2 -= a; } else { z1 += a; z2 -= a; }
      if (rr() < .5) [x1, z1, x2, z2] = [x2, z2, x1, z1];
      const L = Math.hypot(x2 - x1, z2 - z1), nx = -(z2 - z1) / L, nz = (x2 - x1) / L, bow = (rr() - .5) * L * .06;
      return { x1, z1, x2, z2, cx: (x1 + x2) / 2 + nx * bow, cz: (z1 + z2) / 2 + nz * bow, w: D.strokeW ? D.strokeW(set) : .05, j: [(rr() - .5) * .03, (rr() - .5) * .03] };
    }
    const qpt = (st, k) => { const u = 1 - k; return [u * u * st.x1 + 2 * u * k * st.cx + k * k * st.x2, u * u * st.z1 + 2 * u * k * st.cz + k * k * st.z2]; };
    const inkStroke = (c, st, col) => D.stroke(set, c, st, col, U);   // (the chosen tool's line: atlas/models/dots.js)
    function boxInk(c, bx, o) {   // diagonal hatching and the closer's initial
      const r = Math.floor(bx / n), cc = bx % n, [px, pz] = dotP(r, cc), x0 = U(px), y0 = U(pz), sz = U(SP), col = INK[o];
      let q = 131 * (bx + 3); const rr = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      D.boxMark(set, c, x0, y0, sz, col, rr, U);
      c.save(); c.translate(x0 + sz / 2, y0 + sz / 2 + U(.04)); c.rotate((rr() - .5) * .3); c.globalAlpha = .9; c.fillStyle = col;
      c.font = HF(U(Math.min(.95, SP * .5))); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(o ? 'B' : 'R', 0, 0); c.restore();
    }
    let lastDraw = null;
    // a page inked before the hand had loaded is inked again once it is
    if (D.hand) D.hand(() => { if (lastDraw && !K0.dead) redraw(...lastDraw); });
    function redraw(by, owner, score) {   // paper + every drawn line + every closed box + the running tally in the margin
      lastDraw = [by, owner, score];
      const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(paper, 0, 0); c.setTransform(1, 0, 0, PH / CH, 0, 0);
      for (let bx = 0; bx < B; bx++) if (owner[bx] >= 0) boxInk(c, bx, owner[bx]);
      for (let e = 0; e < E; e++) if (by[e] >= 0) inkStroke(c, strokeOf(e), INK[by[e]]);
      c.font = HF(U(.34)); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      const tally = k => k > 0 ? '  ' + 'I'.repeat(k).replace(/(IIIII)/g, '$1 ') : '';
      c.fillStyle = INK[0]; c.fillText('R' + tally(score[0]), U(1.1), U(1.6)); c.fillStyle = INK[1]; c.fillText('B' + tally(score[1]), U(4.1), U(1.6));
      tex.needsUpdate = true; if (T3.kick) T3.kick(150);
    }
    // the pens: red (first) lies right of the notebook, blue (second) on the left; the one in use is held over the page
    const tall = o && o.tall != null ? !!o.tall : innerHeight > innerWidth * 1.15;   // phones held upright
    const pens = INK.map((col, i) => {
      const yaw = new THREE.Group(), tilt = new THREE.Group(), p = D.tool ? D.tool(set, i, look) : D.pen(new THREE.Color(col).getHex(), false);
      p.position.set(1.695, 0, 0); tilt.add(p); yaw.add(tilt); root.add(yaw);
      // resting (the tip's position): beside the notebook, or on its bottom margin when the screen is upright
      const rest = tall ? { x: i ? -.15 : -3.6, y: PY + .135, z: i ? 3.72 : 3.98, yaw: i ? .03 : -.02, tilt: 0 } : { x: i ? -4.6 : 4.6, y: .135, z: .7, yaw: i ? 1.39 : 1.75, tilt: 0 };
      const o = { yaw, tilt, rest, pose: Object.assign({}, rest), p };
      setPose(o, rest); return o;
    });
    function setPose(o, q) { o.pose = Object.assign({}, q); o.yaw.position.set(q.x, q.y, q.z); o.yaw.rotation.y = q.yaw; o.tilt.rotation.z = q.tilt; }
    const toRoot = (px, pz, y) => { const v = new THREE.Vector3(px - PW / 2, y, pz - PD / 2); nb.localToWorld(v); root.worldToLocal(v); return v; };   // page units → root space
    const WRITE = { yaw: -.75, tilt: .95 };
    root.userData.top = PY; root.userData.viewY = .4;
    /* ---------- animation helpers ---------- */
    const tweens = new Set(); let raf = 0;
    function loop() {
      raf = 0; const now = performance.now();
      tweens.forEach(w => { const k = Math.min(1, (now - w.t0) / w.dur); if (k < 0) return; w.f(k); if (k >= 1) { tweens.delete(w); if (w.done) w.done(); } });
      if (T3.kick) T3.kick(120);
      if (tweens.size && !K0.dead) raf = requestAnimationFrame(loop);
    }
    const anim = (dur, f, delay = 0) => new Promise(res => { tweens.add({ t0: performance.now() + delay, dur, f, done: res }); if (!raf) raf = requestAnimationFrame(loop); });
    const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    function penTo(o, q, dur) {
      const a = Object.assign({}, o.pose);
      return anim(dur, k => { const e = ease(k), m = {}; for (const key of ['x', 'y', 'z', 'yaw', 'tilt']) m[key] = a[key] + (q[key] - a[key]) * e; if (q.arc) m.y += Math.sin(k * Math.PI) * q.arc; setPose(o, m); });
    }
    function penHome(i) { const o = pens[i]; if (o.away) { o.away = false; penTo(o, Object.assign({ arc: .8 }, o.rest), 280); } }
    // the running stroke: a flat ribbon on the page along the same curve, revealed segment by segment
    const RSEG = 24, ribbonG = new THREE.BufferGeometry(); ribbonG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RSEG + 1) * 2 * 3), 3));
    { const I = []; for (let i = 0; i < RSEG; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } ribbonG.setIndex(I); }
    const ribbonM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const ribbon = new THREE.Mesh(ribbonG, ribbonM); ribbon.visible = false; ribbon.renderOrder = 3; nb.add(ribbon);
    function shapeRibbon(geo, st, w, y) {
      const P = geo.attributes.position;
      for (let i = 0; i <= RSEG; i++) {
        const k = i / RSEG, [x, z] = qpt(st, k), [x2, z2] = qpt(st, Math.min(1, k + .01)), [x0, z0] = qpt(st, Math.max(0, k - .01));
        const dx = x2 - x0, dz = z2 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
        P.setXYZ(i * 2, x - PW / 2 + nx, y, z - PD / 2 + nz); P.setXYZ(i * 2 + 1, x - PW / 2 - nx, y, z - PD / 2 - nz);
      }
      P.needsUpdate = true; geo.computeBoundingSphere();
    }
    // hover preview (mouse) and the hint: a pencil line / an orange highlighter stroke over an edge
    const mkMark = (col, op, w) => { const g = ribbonG.clone(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RSEG + 1) * 6), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false })); m.visible = false; m.renderOrder = 2; m.userData.w = w; nb.add(m); return m; };
    const preview = mkMark(0x6b6f7a, .32, .045), hintMk = mkMark(0xffa21a, .55, .22);
    function markEdge(m, e) { if (e < 0) { if (m.visible) { m.visible = false; if (T3.kick) T3.kick(120); } return; } const st = strokeOf(e); shapeRibbon(m.geometry, Object.assign({}, st, { x1: st.x1, z1: st.z1 }), m.userData.w, PY + .003); m.visible = true; if (T3.kick) T3.kick(120); }
    // a closed box: a soft flash of the closer's colour
    function flash(bx, o) {
      const r = Math.floor(bx / n), cc = bx % n, [px, pz] = dotP(r, cc);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(SP * .9, SP * .9), new THREE.MeshBasicMaterial({ color: new THREE.Color(INK[o]).getHex(), transparent: true, opacity: .4, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(px + SP / 2 - PW / 2, PY + .004, pz + SP / 2 - PD / 2); nb.add(m);
      anim(600, k => { m.material.opacity = .4 * (1 - k); m.scale.setScalar(1 + k * .12); }).then(() => { nb.remove(m); m.geometry.dispose(); m.material.dispose(); });
    }

    /* ---------- drawing a line ---------- */
    async function drawLine(e, pl, alive) {   // the pen of player pl draws edge e (alive(): still wanted)
      const st = strokeOf(e), o = pens[pl], up = .55;
      penHome(1 - pl);
      o.away = true;
      const a = toRoot(st.x1, st.z1, PY), z = toRoot(st.x2, st.z2, PY);
      const far = Math.hypot(o.pose.x - a.x, o.pose.z - a.z);
      await penTo(o, Object.assign({ x: a.x, y: a.y + up, z: a.z, arc: far > 3 ? .6 : 0 }, WRITE), Math.min(260, 100 + far * 28));
      if (!alive()) return false;
      await penTo(o, Object.assign({ x: a.x, y: a.y + .004, z: a.z }, WRITE), 55);
      if (!alive()) return false;
      ribbonM.color.set(INK[pl]); shapeRibbon(ribbonG, st, st.w, PY + .002); ribbonG.setDrawRange(0, 0); ribbon.visible = true;
      const dur = 200; SND.scratch(dur);
      await anim(dur, k => {
        const e2 = k < .15 ? k * k / .3 : k;   // a slow start, then a steady stroke
        ribbonG.setDrawRange(0, Math.ceil(e2 * RSEG) * 6);
        const [x, zz] = qpt(st, e2), p = toRoot(x, zz, PY);
        setPose(o, Object.assign({ x: p.x, y: p.y + .004 + Math.sin(k * Math.PI * 3) * .006, z: p.z }, WRITE));
      });
      if (!alive()) return false;
      penTo(o, Object.assign({ x: z.x, y: z.y + up, z: z.z }, WRITE), 80);
      return true;
    }
    // the edge under the pointer: the nearer of the row / column lines, within ~0.38 spacing of it
    function edgeAt(ev, by) {
      const p = T3.pick(ev, PY); if (!p) return -1;
      const v = new THREE.Vector3(p.x, PY, p.z); root.localToWorld(v); nb.worldToLocal(v);
      const u = (v.x + PW / 2 - X0) / SP, w = (v.z + PD / 2 - Z0) / SP;
      if (u < -.4 || w < -.4 || u > n + .4 || w > n + .4) return -1;
      const rh = Math.round(w), ch = Math.floor(u), dh = Math.abs(w - rh), cv2 = Math.round(u), rv = Math.floor(w), dv = Math.abs(u - cv2);
      const okH = ch >= 0 && ch < n && rh >= 0 && rh <= n, okV = rv >= 0 && rv < n && cv2 >= 0 && cv2 <= n;
      let e = -1, d = .38;
      if (okH && dh < d) { e = rh * n + ch; d = dh; }
      if (okV && dv < d) e = HN + rv * (n + 1) + cv2;
      return e >= 0 && by[e] < 0 ? e : -1;
    }
    return Object.assign(K0, { root, nb, page, PW, PD, PY, SP, X0, Z0, dotP, HN, E, B, edgeRC, boxEdges, edgeBoxes, INK, tall, pens, setPose, toRoot, WRITE,
      strokeOf, qpt, redraw, anim, ease, penTo, penHome, ribbon, ribbonM, ribbonG, shapeRibbon, mkMark, preview, hintMk, markEdge, flash, drawLine, edgeAt,
      // another pair of tools (the board view's 駒 row, mid-game): new pens in the same hands, the page re-inked
      repiece() {
        if (!D.curSet) return; set = D.curSet(); const ink = D.inkOf(set, look); INK[0] = ink[0]; INK[1] = ink[1];
        pens.forEach((o, i) => { const p = D.tool(set, i, look); p.position.set(1.695, 0, 0); o.tilt.remove(o.p); o.p = p; o.tilt.add(p); });
        if (lastDraw) redraw(...lastDraw); if (T3.kick) T3.kick(300);
      },
      stop() { K0.dead = true; tweens.clear(); if (raf) cancelAnimationFrame(raf); tex.dispose(); ribbonG.dispose(); } });
  }

  function start(ctx) {
    const T3 = ctx.Table3D, THREE = window.THREE, t = ctx.t, D = T3.dots;
    const lang = ctx.lang, X = Object.assign({}, TX.en, TX[lang] || {});
    const L = { you: t('p.you'), ai: t('p.ai'), turn: t('p.turn'), think: t('p.think'), win: t('res.win'), lose: t('res.lose'), draw: t('res.draw') };
    const PZ = ctx.pz || null;   // PZ: a puzzle / lesson position (atlas/puzzles.js · lessons3d.js) — { n, edges (already drawn), owners }; no AI, ctx.pz.moved judges
    const n = PZ ? PZ.spec.n : [3, 4, 5].includes(+ctx.size) ? +ctx.size : 4, level = Math.max(1, Math.min(12, +ctx.level || 5));
    const RS = !PZ && !(ctx.online && ctx.online.board) && ctx.resume && Array.isArray(ctx.resume.moves) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game — its lines
    const OL = ctx.online && ctx.online.board ? ctx.online : null, esc = x => String(x == null ? '' : x).replace(/[&<>\"']/g, c => '&#' + c.charCodeAt(0) + ';');   // online: the full game's record (atlas/olboard.js) — the opponent's moves come from it
    let olIn = false;
    const pvp = !PZ && ctx.mode === 'pvp', human = PZ ? 0 : OL ? OL.side - 1 : pvp ? 0 : ctx.side === 2 ? 1 : 0, ai = 1 - human;
    const pname = s => X.n[s];
    const K = kit(T3, n), { root, nb, PY, E, B, HN, boxEdges, edgeBoxes, INK, tall, pens, anim, penHome, ribbon, ribbonG, preview, hintMk, markEdge, flash } = K;
    const redraw = () => K.redraw(by, owner, score), edgeAt = ev => K.edgeAt(ev, by);

    T3.show('dots', root);
    if (T3.fit) T3.fit(tall ? { w: 8.3, d: 10.2, y: PY, pitch: 1.3 } : { w: 10.8, d: 10.2, y: PY, pitch: 1.2 });   // the whole page (and the pens beside it)

    /* ---------- state ---------- */
    let by = new Int8Array(E).fill(-1), owner = new Int8Array(B).fill(-1), score = [0, 0], turn = 0, over = false, stopped = false, busy = false;
    let pre = [];   // (a puzzle / lesson: the lines already on the page, in pencil; the engine is given them before the moves)
    let pzOn = false, pzMk = [];
    let combo = 0, comboPl = -1;   // boxes closed in a row by one player (the chime climbs)
    let worker = null, hintW = null, ply = 0, hist = [], aiJ = 0, hintJ = 0, tok = 0, hintE = -1, msg = '', moves = [];
    const cnt = bx => boxEdges(bx).filter(e => by[e] >= 0).length;
    const ix = c => c;
    const onTurn = () => { if (ctx.onTurn) ctx.onTurn(ix(turn), { human: pvp || turn === human, ply }); };
    redraw();

    const onPcs = e => { if (!stopped && e.detail && e.detail.id === 'dots' && K.repiece) K.repiece(); };   // (the board view's 駒 row during a game)
    addEventListener('atlas-pieces', onPcs);
    function hideHint() { hintE = -1; markEdge(hintMk, -1); hintJ++; }
    async function play(e, pl, after) {   // player pl draws edge e (after: a puzzle / lesson move — told when it is done)
      if (OL && !olIn && pl === human) OL.send(moves.length, e); olIn = false;
      if (pvp || pl === human || PZ) hist.push({ by: by.slice(), owner: owner.slice(), score: score.slice(), turn, moves: moves.slice() });
      hideHint(); markEdge(preview, -1); busy = true; ply++;
      msg = ''; hud();
      const my = ++tok, ok = await K.drawLine(e, pl, () => my === tok && !stopped);
      if (!ok || stopped) return;
      by[e] = pl; moves.push(e); ribbon.visible = false;
      const closed = edgeBoxes(e).filter(bx => cnt(bx) === 4 && owner[bx] < 0);
      closed.forEach(bx => { owner[bx] = pl; score[pl]++; });
      redraw();
      if (!closed.length) combo = 0; else { if (comboPl !== pl) combo = 0; comboPl = pl; combo++; closed.forEach(bx => flash(bx, pl)); SND.box(closed.length, combo); }
      over = pre.length + moves.length === E;
      if (!closed.length) turn = 1 - turn;
      busy = false;
      if (PZ) { if (over) { penHome(0); penHome(1); } hud(); if (after) after(closed.length); return; }
      if (over) return end();
      if (closed.length) { msg = X.again; hud(); }
      next(!!closed.length);
    }
    function hud(m) {
      if (m !== undefined) msg = m;
      const pill = c => `<span class="hs ${turn === c && !over ? 'on' : ''}"><i class="dk" style="background:${INK[c]};border-radius:4px;transform:rotate(45deg) scale(.8)"></i>${pvp ? pname(c) : c === human ? L.you : OL ? esc(OL.names[c]) : PZ ? X.n[c] : L.ai}<b>${score[c]}</b></span>`;
      ctx.hud(`${pill(0)}<span class="hm">${msg || ''}</span>${pill(1)}`);
    }
    function next(again) {
      if (stopped || over) return;
      if (!again) msg = pvp ? X.turn.replace('{p}', pname(turn)) : turn === human ? L.turn : L.think;
      else if (!pvp && turn === ai) msg = L.think;
      hud(); onTurn();
      if (!pvp && turn === ai) { if (OL) olWait(); else aiMove(); }
      else if (!pens[turn].away) { /* the pen waits on the table until a line is chosen */ }
    }
    /* ---------- online: the opponent's line from the record; a game picked up again: its lines at once ---------- */
    function olWait() {
      busy = true; hud(t('p.oppTurn')); const k = moves.length;
      OL.next(k).then(e => {
        if (stopped || over || moves.length !== k || e == null) return;
        if (!(e >= 0 && e < E) || by[e] >= 0) { if (OL.onResync) OL.onResync(); return; }
        olIn = true; play(e, ai);
      });
    }
    function olLoad(L, keep) {   // (keep: 途中セーブ's moves — the 待った steps of the player are made again too)
      for (const e of L || OL.moves()) {
        if (!(e >= 0 && e < E) || by[e] >= 0) break;
        if (keep && (pvp || turn === human)) hist.push({ by: by.slice(), owner: owner.slice(), score: score.slice(), turn, moves: moves.slice() });
        by[e] = turn; moves.push(e);
        const closed = edgeBoxes(e).filter(bx => cnt(bx) === 4 && owner[bx] < 0);
        closed.forEach(bx => { owner[bx] = turn; score[turn]++; });
        if (!closed.length) turn = 1 - turn;
      }
      redraw();
    }
    function aiMove() {
      busy = true;
      if (!worker) worker = new Worker(BASE + 'engine.js?v=' + EV);
      const t0 = Date.now(), j = ++aiJ;
      worker.onmessage = ev => {
        const m = ev.data; if (m.type !== 'move' || m.id !== j || stopped || j !== aiJ || over) return;
        setTimeout(() => { if (stopped || j !== aiJ || over) return; if (m.move >= 0 && by[m.move] < 0) play(m.move, ai); else { const f = by.findIndex(x => x < 0); if (f >= 0) play(f, ai); } }, 0 /* AIの着手は即時（前の手のアニメは終わっている） */);
      };
      worker.postMessage({ type: 'move', id: j, R: n, C: n, edges: moves.slice(), level: engLv(level), lead: score[ai] - score[human] });
    }
    function end() {
      over = true; busy = false; hideHint(); markEdge(preview, -1); if (ctx.onTurn) ctx.onTurn(-1);
      penHome(0); penHome(1);
      const a = score[0], b = score[1];
      if (pvp) {
        const wt = a === b ? '' : X.win.replace('{p}', pname(a > b ? 0 : 1));
        hud(wt || L.draw);
        return ctx.onEnd({ win: false, draw: a === b, level, score: a + ' - ' + b, pvp: true, winnerText: wt });
      }
      const me = score[human], op = score[ai];
      hud(me > op ? L.win : me < op ? L.lose : L.draw);
      ctx.onEnd({ win: me > op, draw: me === op, level, score: me + ' - ' + op });
    }
    const canTap = () => PZ ? pzOn && !over && !busy : !over && !busy && (pvp || turn === human);
    function onClick(ev) { if (!canTap() || T3.wasDrag()) return; const e = edgeAt(ev); if (e < 0) return;
      if (PZ) { const before = { by: by.slice(), owner: owner.slice(), score: score.slice(), turn, all: pre.concat(moves) }; pzOn = false; pzMark(null); markEdge(preview, -1); play(e, turn, closed => { if (PZ.moved) PZ.moved(e, { before, closed, over, score: score.slice(), turn }); }); return; }
      play(e, turn); }
    let hov = -1;
    function onMove(ev) {
      if (ev.pointerType && ev.pointerType !== 'mouse') return;
      const e = canTap() ? edgeAt(ev) : -1;
      if (e !== hov) { hov = e; ctx.el.style.cursor = e >= 0 ? 'pointer' : ''; markEdge(preview, e); }
    }
    ctx.el.addEventListener('click', onClick); ctx.el.addEventListener('pointermove', onMove);
    /* ---------- puzzle / lesson mode (ctx.pz, 2026-11-16): the position's lines in pencil, the solver's jobs from the game's worker
       ({ type: 'solve' | 'move', R, C, edges: the lines drawn so far }) as board/dots/learn.js asks them ---------- */
    let pzW = null, pzJ = 0;
    const MKC = { ok: 0x2fd17a, ng: 0xff3b30, hl: 0xffa21a, ring: 0xffc928 };
    function pzMark(list) {
      pzMk.forEach(m => { m.visible = false; }); if (list == null) { if (T3.kick) T3.kick(120); return; }
      const L = typeof list === 'number' ? [[list, 'ring']] : list; let i = 0;
      for (let e of L) {
        if (Array.isArray(e) && e[0] && typeof e[0] === 'object') e = [e[0].m, e[1]];
        const [q, k] = Array.isArray(e) ? e : typeof e === 'object' ? [e.at != null ? e.at : e.m, e.cls] : [e, 'ring'];
        if (!(q >= 0 && q < E)) continue;
        if (!pzMk[i]) pzMk[i] = K.mkMark(0xffffff, .62, .2);
        const m = pzMk[i++]; m.material.color.setHex(MKC[k] || MKC.hl); m.material.opacity = k === 'ng' ? .55 : .62; markEdge(m, q);
      }
    }
    function pzLoad(spec, me, o) {
      PZ.spec = spec || PZ.spec; PZ.lock = !!(o && o.lock); tok++; pzJ++; hideHint(); pzMark(null); markEdge(preview, -1); ribbon.visible = false;
      by = new Int8Array(E).fill(-1); owner = new Int8Array(B).fill(-1); score = [0, 0]; turn = 0; over = false; busy = false; moves = []; hist = []; combo = 0;
      pre = (PZ.spec.edges || []).slice(); pre.forEach(e => { by[e] = 2; });
      (PZ.spec.owners || []).forEach((w, bx) => { if (w >= 0) { owner[bx] = w; score[w]++; } });
      over = pre.length === E; penHome(0); penHome(1); redraw(); hud('');
      if (o && o.marks) pzMark(o.marks);
      setTimeout(() => { if (stopped) return; pzOn = !PZ.lock && !over; if (PZ.ready) PZ.ready(); }, 250);
    }
    const pzReq = msg => new Promise(res => {
      if (!pzW) pzW = new Worker(BASE + 'engine.js?v=' + EV);
      const id = ++pzJ; pzW.onmessage = ev => { const m = ev.data; if (m.id !== id) return; res(stopped ? null : m); };
      pzW.onerror = () => { pzW = null; res(null); };
      pzW.postMessage(Object.assign({ id, R: n, C: n, edges: pre.concat(moves) }, msg));
    });
    const pzApi = {
      n,
      load: (spec, me, o) => pzLoad(spec, me, o),
      wait() { busy = false; pzOn = !PZ.lock && !over; hud(); },
      mark: pzMark,
      play: e => new Promise(res => { if (!(e >= 0) || by[e] >= 0 || over) return res(false); pzOn = false; pzMark(null); play(e, turn, () => res(true)); }),
      undo(k = 1) { tok++; while (k-- > 0 && hist.length) { const h = hist.pop(); by = h.by; owner = h.owner; score = h.score; turn = h.turn; moves = h.moves; } over = pre.length + moves.length === E; busy = false; ribbon.visible = false; penHome(0); penHome(1); redraw(); hud(); },
      moves: () => moves.slice(),
      edges: () => pre.concat(moves),
      state: () => ({ over, turn, score: score.slice(), undrawn: E - pre.length - moves.length, moves: moves.length }),
      // the exact values of every line for the side to move ({ m, v }: v = final box difference from here) — the game's 'solve'
      solve: (ms, ed) => pzReq(Object.assign({ type: 'solve', ms: ms || 8000 }, ed ? { edges: ed } : {})).then(r => (r && r.list) || null),
      think: lv => pzReq({ type: 'move', level: lv || 8, lead: score[turn] - score[1 - turn] }).then(r => r && r.move >= 0 ? r.move : null),
      completes: e => edgeBoxes(e).filter(bx => cnt(bx) === 3).length,
      gives: e => by[e] < 0 && !edgeBoxes(e).some(bx => cnt(bx) === 3) ? edgeBoxes(e).filter(bx => cnt(bx) === 2).length : 0,
      free: () => { const o = []; for (let e = 0; e < E; e++) if (by[e] < 0) o.push(e); return o; },
    };
    hud('');
    if (PZ) { INK[2] = '#7a7f88'; pzLoad(PZ.spec, PZ.me, { lock: PZ.lock, marks: PZ.marks }); }
    else { if (OL) olLoad(); else if (RS) { olLoad(RS.moves.map(Number), true); ply = moves.length; } setTimeout(() => next(), 600); }
    window.Atlas3D.dots._dbg = {
      at: e => { const st = K.strokeOf(e), [x, z] = K.qpt(st, .5), v = K.toRoot(x, z, PY); return T3.project(v.x, v.z, PY); },
      state: () => ({ n, turn, over, busy, human, pvp, score: score.slice(), moves: moves.slice(), drawn: moves.length, E, owner: Array.from(owner), hint: hintE, hist: hist.length }),
      safe: () => { const free = []; for (let e = 0; e < E; e++) if (by[e] < 0 && !edgeBoxes(e).some(bx => cnt(bx) >= 2)) free.push(e); return free; },
      olLegal: () => { const o = []; for (let e = 0; e < E; e++) if (by[e] < 0) o.push(e); return o; }, olCommit: e => { if (OL && !busy && !over && turn === human) play(e, human); },   // (tests: a line of the player on the table, online)
      closing: () => { for (let e = 0; e < E; e++) if (by[e] < 0 && edgeBoxes(e).some(bx => cnt(bx) === 3)) return e; return -1; },
    };

    /* ---------- 待った · 投了 · ヒント · time-out ---------- */
    function finish(loser, why) {
      if (over) return;
      over = true; busy = false; aiJ++; tok++; ribbon.visible = false; hideHint(); if (ctx.onTurn) ctx.onTurn(-1); penHome(0); penHome(1);
      const r = t(why === 'time' ? 'act.timeout' : 'act.resigned');
      if (pvp) { const wt = X.win.replace('{p}', pname(1 - loser)); hud(wt); return ctx.onEnd({ win: false, draw: false, level, score: t('act.pvpEnd', { p: pname(loser), r, w: wt }), pvp: true, winnerText: wt }); }
      hud(L.lose); ctx.onEnd({ win: false, draw: false, level, score: r });
    }
    const api = {
      human: pvp ? 0 : human, pz: PZ ? pzApi : null,
      canUndo: () => canTap() && hist.length > 0,
      undo() {
        if (!api.canUndo()) return;
        const h = hist.pop(); aiJ++; tok++; combo = 0; hideHint();
        by = h.by; owner = h.owner; score = h.score; turn = h.turn; moves = h.moves; ply++;
        redraw(); penHome(0); penHome(1); next();
      },
      canHint: () => canTap(),
      hint() {
        if (!canTap()) return Promise.resolve(false);
        const j = ++hintJ, me = turn, mv = moves.slice();
        return new Promise(res => {
          if (!hintW) hintW = new Worker(BASE + 'engine.js?v=' + EV);
          hintW.onmessage = ev => {
            const m = ev.data; if (m.id !== j) return;
            if (stopped || j !== hintJ || turn !== me || over || busy || moves.length !== mv.length) return res(true);
            const e = m.type === 'analyze' && m.list && m.list.length ? m.list[0].m : -1;
            if (!(e >= 0) || by[e] >= 0) return res(false);
            hintE = e; markEdge(hintMk, e);
            anim(700, k => { hintMk.material.opacity = .3 + .45 * Math.abs(Math.sin(k * Math.PI * 2)); });
            res(true);
          };
          hintW.postMessage({ type: 'analyze', id: j, R: n, C: n, edges: mv, ms: 1200 });
        });
      },
      canResign: () => !over,
      canSave: () => !over && moves.length > 0,   // 途中セーブ: the lines drawn, in order (the size is the saved size)
      snap: () => over || PZ || OL || !moves.length ? null : { moves: moves.slice(), ply: moves.length },
      resign() { if (!over) finish(pvp ? turn : human, 'resign'); },
      timeout(sd) { if (!over) finish(sd, 'time'); },
      stopInput() { over = true; busy = false; tok++; ribbon.visible = false; hideHint(); markEdge(preview, -1); hud(); },   // (online: the record ended the game — a resignation, time)
      stop() {
        stopped = true; tok++; removeEventListener('atlas-pieces', onPcs); K.stop();
        ctx.el.removeEventListener('click', onClick); ctx.el.removeEventListener('pointermove', onMove); ctx.el.style.cursor = '';
        if (worker) worker.terminate(); if (hintW) hintW.terminate(); if (pzW) pzW.terminate();
      },
    };
    return api;
  }

  // 天上 (2026-11-17, common rule: claude/game-conventions-addendum.md「天上レベル」): Lv.1–10 are the levels people play (steps
  // added between the old ones), the levels above are 天上 — the old top levels, beyond what people beat (no rewards). LVX: each
  // level → the engine's own level(s): [a] = that level, [a, b, p] = between a and b (each move the AI plays as b with chance p).
  const LVX = [[1], [1, 2, 0.5], [2], [2, 3, 0.5], [3], [4], [5], [6], [7], [8], [9], [10]], LV_HUMAN = 10, LV_MIG = [1, 3, 5, 6, 7, 8, 9, 10, 11, 12];   // LV_MIG: an old level → the new one (saved settings)
  const engLv = n => { const s = LVX[(n | 0) - 1]; return !s ? n : s.length === 1 ? s[0] : Math.random() < s[2] ? s[1] : s[0]; };
  const lvOld = n => { const s = LVX[(n | 0) - 1]; return s ? s[0] : n; };
  const TENJO_W = {"ja": "天上", "en": "Celestial", "zh": "天上", "zh-TW": "天上", "ko": "천상", "es": "Celestial", "fr": "Céleste", "pt": "Celestial", "de": "Himmlisch", "hi": "दिव्य", "ar": "سماوي", "ru": "Небесный", "id": "Surgawi", "tr": "Semavi"};
  const tenjoName = (n, l) => (TENJO_W[l] || TENJO_W.en) + (/^(ja|zh|zh-TW)$/.test(l) ? 'ⅠⅡⅢⅣⅤⅥⅦⅧ'[n - LV_HUMAN - 1] : ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n - LV_HUMAN - 1]);
  function levelInfo0(n, lang) {
    const a = LV[lang] || LV.en, d = LVD[lang] || LVD.en, w = WHO[lang] || WHO.en;
    return { name: a[n], desc: d[n], rating: RATING[n], who: w[WG[n]] };
  }  function levelInfo(n, lang) {   // the levels people see → the engine's (LVX); 天上 above LV_HUMAN
    const x = Object.assign({}, levelInfo0(lvOld(n), lang)), mix = (LVX[n - 1] || []).length > 1; x.rating = RATING[n];
    if (n > LV_HUMAN) x.name = tenjoName(n, lang); else if (x.name && /^Lv\.\d+$/.test(x.name)) x.name = 'Lv.' + n; else if (x.name && mix) { const a = x.name, b = levelInfo0(LVX[n - 1][1], lang).name; x.name = /\+$/.test(a) && b ? b + '−' : a + '+'; }
    return x;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.dots = { online: { lazy: 'olboard', board: true }, kit, levels: 12, reward: 10, sides: true, modes: ['ai', 'pvp'], table: true, tableModes: ['ai', 'pvp'], clock: 'bg', sizes: [3, 4, 5], size0: 4,
    sizeLabel: l => SIZE_L[l] || SIZE_L.en, levelInfo, start };   // table: start() plays on the chabudai itself
})();
