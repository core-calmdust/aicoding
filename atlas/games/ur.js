/* =====================================================================
   The Royal Game of Ur on the portal.
   · The board card (levels, sides, modes): level names = the game's 15 kyu … 5 dan (board/ur/i18n.js),
     ratings = the game's RT_LV (board/ur/app.js), descriptions = its lvd lines.
   · No table play on the chabudai: "Play" opens the full game in its 3D skin (board/ur/?skin=atlas,
     atlas/skin/ur.js) with the level / side / mode picked here (FULL_SKIN in atlas/app.js).
   ===================================================================== */
(function () {
  'use strict';
  const KYU = { ja: '{n}級', en: '{n} kyu', zh: '{n}级', ko: '{n}급', es: '{n} kyu', fr: '{n} kyu', pt: '{n} kyu', de: '{n}. Kyu', hi: '{n} क्यू', ar: '{n} كيو', ru: '{n} кю', 'zh-TW': '{n}級', id: '{n} kyu', tr: '{n} kyu' };
  const DAN = {
    ja: ['初段', '二段', '三段', '四段', '五段'], en: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'], zh: ['初段', '二段', '三段', '四段', '五段'], ko: ['초단', '2단', '3단', '4단', '5단'],
    es: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'], fr: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'], pt: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'], de: ['1. Dan', '2. Dan', '3. Dan', '4. Dan', '5. Dan'],
    hi: ['1 दान', '2 दान', '3 दान', '4 दान', '5 दान'], ar: ['1 دان', '2 دان', '3 دان', '4 دان', '5 دان'], ru: ['1 дан', '2 дан', '3 дан', '4 дан', '5 дан'], 'zh-TW': ['初段', '二段', '三段', '四段', '五段'], id: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'], tr: ['1 dan', '2 dan', '3 dan', '4 dan', '5 dan'],
  };
  const LVD = {
    ja: ['入門：目に任せて動かす', '初級〜中級：ロゼットと取りを考える', '上級：危険と勝率を読む', '最上級：期待値を読み切る（最強はほぼ最善）'],
    en: ['Beginner: moves by luck', 'Novice to intermediate: thinks about rosettes and captures', 'Advanced: weighs risks and win chances', 'Expert: reads the expectations through (the top level is nearly perfect)'],
    zh: ['入门：凭运气走', '初级～中级：会考虑花格和吃子', '高级：权衡风险与胜率', '专家：算尽期望值（最强接近最佳）'],
    ko: ['입문: 운에 맡겨 둔다', '초급~중급: 로제트와 잡기를 생각한다', '상급: 위험과 승률을 읽는다', '전문가: 기댓값을 끝까지 읽는다(최강은 거의 최선)'],
    es: ['Principiante: mueve al azar', 'Inicial a intermedio: piensa en rosetas y capturas', 'Avanzado: sopesa riesgos y probabilidades', 'Experto: calcula las esperanzas (el máximo es casi perfecto)'],
    fr: ['Débutant : joue au hasard', 'Novice à intermédiaire : pense aux rosaces et aux prises', 'Avancé : pèse risques et chances', 'Expert : calcule les espérances (le sommet est presque parfait)'],
    pt: ['Iniciante: joga ao acaso', 'Básico a intermediário: pensa em rosetas e capturas', 'Avançado: pesa riscos e chances', 'Especialista: calcula as expectativas (o topo é quase perfeito)'],
    de: ['Einsteiger: zieht nach Glück', 'Anfänger bis Mittel: denkt an Rosetten und Schlagen', 'Fortgeschritten: wägt Risiko und Chancen ab', 'Experte: rechnet die Erwartung durch (die Spitze ist fast perfekt)'],
    hi: ['शुरुआती: किस्मत से चलता है', 'नौसिखिया से मध्यम: रोज़ेट और पकड़ के बारे में सोचता है', 'उन्नत: जोखिम और संभावना तौलता है', 'विशेषज्ञ: अपेक्षाएँ पूरी गणना करता है (सबसे ऊपर लगभग सर्वोत्तम)'],
    ar: ['مبتدئ: يتحرك بالحظ', 'مبتدئ إلى متوسط: يفكر في الورود والأسر', 'متقدم: يوازن المخاطر والفرص', 'خبير: يحسب التوقعات حتى النهاية (الأقوى شبه مثالي)'],
    ru: ['Начальный: ходит наудачу', 'Новичок–средний: думает о розетках и взятиях', 'Продвинутый: взвешивает риск и шансы на победу', 'Эксперт: просчитывает ожидания (высший уровень почти идеален)'],
    'zh-TW': ['入門：憑運氣走', '初級～中級：會考慮玫瑰花格與吃子', '高級：權衡風險與勝率', '最高級：算出期望值（最高等級接近完美）'],
    id: ['Pemula: bergerak mengandalkan keberuntungan', 'Dasar–menengah: memikirkan roset dan tangkapan', 'Mahir: menimbang risiko dan peluang menang', 'Ahli: membaca nilai harapan (level tertinggi hampir sempurna)'],
    tr: ['Başlangıç: şansa göre oynar', 'Acemi–orta: rozetleri ve almaları düşünür', 'İleri: riskleri ve kazanma şansını tartar', 'Uzman: beklentileri sonuna dek hesaplar (en üst seviye neredeyse kusursuz)'],
  };
  const WHO = {
    ja: ['はじめて', 'ルールを覚えた人', '何局か遊んだ人', '慣れた人', '強い人', '上級者', '達人'],
    en: ['First game', 'Knows the rules', 'Has played a few games', 'Regular player', 'Strong player', 'Expert', 'Master'],
    zh: ['第一次玩', '刚学会规则', '玩过几局', '熟练玩家', '强手', '高手', '大师'],
    ko: ['처음', '규칙을 익힌 사람', '몇 판 둬 본 사람', '익숙한 사람', '강한 사람', '고수', '달인'],
    es: ['Primera partida', 'Conoce las reglas', 'Ha jugado algunas partidas', 'Jugador habitual', 'Jugador fuerte', 'Experto', 'Maestro'],
    fr: ['Première partie', 'Connaît les règles', 'A joué quelques parties', 'Joueur régulier', 'Joueur fort', 'Expert', 'Maître'],
    pt: ['Primeira partida', 'Conhece as regras', 'Já jogou algumas partidas', 'Jogador habitual', 'Jogador forte', 'Especialista', 'Mestre'],
    de: ['Erste Partie', 'Kennt die Regeln', 'Hat ein paar Partien gespielt', 'Geübter Spieler', 'Starker Spieler', 'Experte', 'Meister'],
    hi: ['पहला खेल', 'नियम जानता है', 'कुछ खेल खेले हैं', 'नियमित खिलाड़ी', 'मज़बूत खिलाड़ी', 'विशेषज्ञ', 'उस्ताद'],
    ar: ['أول مباراة', 'يعرف القواعد', 'لعب بضع مباريات', 'لاعب معتاد', 'لاعب قوي', 'خبير', 'أستاذ'],
    ru: ['Первая игра', 'Знает правила', 'Сыграл несколько партий', 'Постоянный игрок', 'Сильный игрок', 'Эксперт', 'Мастер'],
    'zh-TW': ['第一次玩', '懂規則', '玩過幾局', '常玩的人', '高手', '專家', '大師'],
    id: ['Permainan pertama', 'Tahu aturannya', 'Sudah main beberapa kali', 'Pemain rutin', 'Pemain kuat', 'Ahli', 'Master'],
    tr: ['İlk oyun', 'Kuralları biliyor', 'Birkaç oyun oynadı', 'Düzenli oyuncu', 'Güçlü oyuncu', 'Uzman', 'Usta'],
  };
  // the game's measured rating of each AI level (board/ur/app.js RT_LV)
  const RATING = [0, 500, 570, 635, 650, 660, 740, 815, 890, 965, 1060, 1160, 1260, 1360, 1420, 1485, 1550, 1610, 1630, 1650, 1700];
  function levelInfo(n, lang) {
    const name = 'Lv.' + n;
    const d = LVD[lang] || LVD.en, w = WHO[lang] || WHO.en;
    return { name, desc: d[n <= 4 ? 0 : n <= 9 ? 1 : n <= 15 ? 2 : 3], rating: RATING[n], who: w[n <= 2 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : n <= 15 ? 4 : n <= 18 ? 5 : 6] };
  }
  /* ================= table play (ちゃぶ台で遊ぶ) =================
     A Finkel game on the chabudai with the game's own rules and AI (../board/ur/engine.js on the page, ../board/ur/worker.js for the
     AI, levels 1..20, the same files as the full game). Two players on one device too. The board, pieces and tetrahedral
     dice are the full game's 3D set (atlas/models/ur.js, through atlas/games/ur-kit.js). Rated games: the full game. */
  const BASE = '../board/ur/', EV = '?v=6';   // same files (and cache keys) as board/ur/index.html
  let engP = null;
  function loadEngine() {
    if (window.UrEngine) return Promise.resolve(window.UrEngine);
    return engP || (engP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = BASE + 'engine.js' + EV; s.onload = () => window.UrEngine ? res(window.UrEngine) : rej(new Error('engine')); s.onerror = () => { engP = null; rej(new Error('engine')); }; document.head.appendChild(s); }));
  }
  const TX = {
    ja: { n: ['明', '暗'], roll: '振る', pass: 'パス', tapRoll: '盤をタップして振る', pick: '光る駒をタップ', dest: '行き先をタップ', again: 'ロゼット！もう一度', zero: '0 — 進めません', noMove: '動かせる駒がありません', cap: '取った！', home: 'ゴール！', turnP: '{p}の番', win: '{p}の勝ち', first: '{p}が先手', aiZero: 'AIは0 — パス', aiNoMove: 'AIは動けません', left: '残り', inHome: 'ゴール' },
    en: { n: ['Light', 'Dark'], roll: 'Roll', pass: 'Pass', tapRoll: 'Tap the board to roll', pick: 'Tap a glowing piece', dest: 'Tap where to go', again: 'Rosette! Roll again', zero: '0 — no move', noMove: 'No piece can move', cap: 'Captured!', home: 'Home!', turnP: "{p}'s turn", win: '{p} wins', first: '{p} starts', aiZero: 'AI rolled 0 — pass', aiNoMove: 'AI cannot move', left: 'left', inHome: 'home' },
    zh: { n: ['明', '暗'], roll: '掷骰', pass: '跳过', tapRoll: '点击棋盘掷骰', pick: '点击发光的棋子', dest: '点击目的地', again: '花格！再掷一次', zero: '0 — 不能走', noMove: '没有可走的棋子', cap: '吃子！', home: '到达！', turnP: '轮到{p}', win: '{p}获胜', first: '{p}先走', aiZero: 'AI掷出0 — 跳过', aiNoMove: 'AI无法走', left: '剩余', inHome: '到达' },
    ko: { n: ['밝은 쪽', '어두운 쪽'], roll: '굴리기', pass: '패스', tapRoll: '판을 탭해서 굴리기', pick: '빛나는 말을 탭', dest: '갈 곳을 탭', again: '로제트! 한 번 더', zero: '0 — 못 움직여요', noMove: '움직일 말이 없어요', cap: '잡았다!', home: '골인!', turnP: '{p} 차례', win: '{p} 승리', first: '{p} 선공', aiZero: 'AI가 0 — 패스', aiNoMove: 'AI가 움직일 수 없어요', left: '남음', inHome: '골' },
    es: { n: ['Claras', 'Oscuras'], roll: 'Tirar', pass: 'Pasar', tapRoll: 'Toca el tablero para tirar', pick: 'Toca una ficha brillante', dest: 'Toca el destino', again: '¡Roseta! Tira otra vez', zero: '0 — sin movimiento', noMove: 'Ninguna ficha puede mover', cap: '¡Capturada!', home: '¡En casa!', turnP: 'Turno: {p}', win: 'Ganan {p}', first: 'Empiezan {p}', aiZero: 'La IA sacó 0 — pasa', aiNoMove: 'La IA no puede mover', left: 'quedan', inHome: 'en casa' },
    fr: { n: ['Clairs', 'Sombres'], roll: 'Lancer', pass: 'Passer', tapRoll: 'Touchez le plateau pour lancer', pick: 'Touchez un pion lumineux', dest: 'Touchez la destination', again: 'Rosace ! Relancez', zero: '0 — pas de coup', noMove: 'Aucun pion ne peut bouger', cap: 'Pris !', home: 'Arrivé !', turnP: 'Aux {p}', win: 'Les {p} gagnent', first: 'Les {p} commencent', aiZero: 'L’IA fait 0 — passe', aiNoMove: 'L’IA ne peut pas jouer', left: 'restants', inHome: 'arrivés' },
    pt: { n: ['Claras', 'Escuras'], roll: 'Lançar', pass: 'Passar', tapRoll: 'Toque no tabuleiro para lançar', pick: 'Toque numa peça brilhante', dest: 'Toque no destino', again: 'Roseta! Lance de novo', zero: '0 — sem lance', noMove: 'Nenhuma peça pode mover', cap: 'Capturou!', home: 'Chegou!', turnP: 'Vez das {p}', win: 'Vencem as {p}', first: 'As {p} começam', aiZero: 'A IA tirou 0 — passa', aiNoMove: 'A IA não pode mover', left: 'restam', inHome: 'em casa' },
    de: { n: ['Hell', 'Dunkel'], roll: 'Würfeln', pass: 'Passen', tapRoll: 'Aufs Brett tippen zum Würfeln', pick: 'Leuchtenden Stein antippen', dest: 'Ziel antippen', again: 'Rosette! Noch einmal', zero: '0 — kein Zug', noMove: 'Kein Stein kann ziehen', cap: 'Geschlagen!', home: 'Im Ziel!', turnP: '{p} am Zug', win: '{p} gewinnt', first: '{p} beginnt', aiZero: 'KI würfelt 0 — passt', aiNoMove: 'Die KI kann nicht ziehen', left: 'übrig', inHome: 'im Ziel' },
    hi: { n: ['उजला', 'गहरा'], roll: 'फेंकें', pass: 'पास', tapRoll: 'बोर्ड छूकर पासे फेंकें', pick: 'चमकता मोहरा छुएँ', dest: 'जगह छुएँ', again: 'रोज़ेट! फिर से', zero: '0 — चाल नहीं', noMove: 'कोई मोहरा नहीं चल सकता', cap: 'पकड़ा!', home: 'घर!', turnP: '{p} की बारी', win: '{p} की जीत', first: '{p} पहले', aiZero: 'AI ने 0 — पास', aiNoMove: 'AI चल नहीं सकता', left: 'बाकी', inHome: 'घर' },
    ar: { n: ['الفاتح', 'الداكن'], roll: 'ارمِ', pass: 'تمرير', tapRoll: 'المس اللوحة للرمي', pick: 'المس قطعة مضيئة', dest: 'المس الوجهة', again: 'وردة! ارمِ مرة أخرى', zero: '0 — لا حركة', noMove: 'لا قطعة تستطيع الحركة', cap: 'أُسرت!', home: 'وصلت!', turnP: 'دور {p}', win: 'فوز {p}', first: '{p} يبدأ', aiZero: 'الذكاء رمى 0 — تمرير', aiNoMove: 'الذكاء لا يستطيع الحركة', left: 'متبقية', inHome: 'وصلت' },
    ru: { n: ['Светлые', 'Тёмные'], roll: 'Бросок', pass: 'Пас', tapRoll: 'Нажмите на доску, чтобы бросить', pick: 'Нажмите на светящуюся фишку', dest: 'Нажмите, куда идти', again: 'Розетка! Бросайте ещё', zero: '0 — хода нет', noMove: 'Ни одна фишка не может ходить', cap: 'Взято!', home: 'Дома!', turnP: 'Ход: {p}', win: 'Победа: {p}', first: 'Начинают {p}', aiZero: 'ИИ выбросил 0 — пас', aiNoMove: 'ИИ не может ходить', left: 'осталось', inHome: 'дома' },
    'zh-TW': { n: ['淺色', '深色'], roll: '擲骰', pass: '跳過', tapRoll: '點擊棋盤擲骰', pick: '點擊發光的棋子', dest: '點擊要移動到的位置', again: '玫瑰花格！再擲一次', zero: '0—無法移動', noMove: '沒有棋子可以移動', cap: '吃子！', home: '抵達終點！', turnP: '輪到{p}', win: '{p}獲勝', first: '{p}先手', aiZero: 'AI擲出0—跳過', aiNoMove: 'AI無法移動', left: '剩餘', inHome: '終點' },
    id: { n: ['Terang', 'Gelap'], roll: 'Lempar', pass: 'Pass', tapRoll: 'Ketuk papan untuk melempar', pick: 'Ketuk bidak yang menyala', dest: 'Ketuk tujuan', again: 'Roset! Lempar lagi', zero: '0 — tak ada langkah', noMove: 'Tidak ada bidak yang bisa bergerak', cap: 'Ditangkap!', home: 'Sampai!', turnP: 'Giliran {p}', win: '{p} menang', first: '{p} mulai', aiZero: 'AI dapat 0 — pass', aiNoMove: 'AI tidak bisa bergerak', left: 'tersisa', inHome: 'sampai' },
    tr: { n: ['Açık', 'Koyu'], roll: 'At', pass: 'Pas', tapRoll: 'Atmak için tahtaya dokun', pick: 'Parlayan bir taşa dokun', dest: 'Gideceği yere dokun', again: 'Rozet! Tekrar at', zero: '0 — hamle yok', noMove: 'Hiçbir taş hareket edemiyor', cap: 'Alındı!', home: 'Evde!', turnP: 'Sıra: {p}', win: '{p} kazandı', first: '{p} başlıyor', aiZero: 'YZ 0 attı — pas', aiNoMove: 'YZ oynayamıyor', left: 'kalan', inHome: 'evde' },
  };
  // sounds (the portal's sound switch): shell on shell, a rattle of bone dice, a soft chime for the rosette
  const SND = (() => {
    let C = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { C = C || window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    const tone = (a, t0, f0, f1, dur, vol, type) => { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); };
    const noise = (a, t0, dur, vol, f) => { const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * dur | 0, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); n.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.3; const g = a.createGain(); g.gain.value = vol; n.connect(bp).connect(g).connect(a.destination); n.start(t0); };
    const at = f => { const a = ac(); if (a) try { f(a, a.currentTime + .005); } catch (e) {} };
    return {
      put: () => at((a, t) => { tone(a, t, 380, 170, .09, .16); noise(a, t, .035, .4, 3200); }),
      hop: () => at((a, t) => { noise(a, t, .02, .18, 4200); }),
      take: () => at((a, t) => { tone(a, t, 260, 90, .2, .2); noise(a, t, .06, .3, 1200); }),
      roll: () => at((a, t) => { for (let i = 0; i < 6; i++) noise(a, t + i * .07 + Math.random() * .03, .03, .25 + Math.random() * .2, 2600 + Math.random() * 1600); }),
      dieStop: () => at((a, t) => { noise(a, t, .025, .3, 3000); }),
      ros: () => at((a, t) => [659.25, 987.77].forEach((f, i) => tone(a, t + i * .09, f, 0, .5, .08, 'triangle'))),
      home: () => at((a, t) => [523.25, 659.25, 783.99].forEach((f, i) => tone(a, t + i * .07, f, 0, .4, .07, 'triangle'))),
    };
  })();
  const DK = ['background:radial-gradient(circle at 35% 30%,#fff,#ece3cf 55%,#c9b994);box-shadow:inset 0 0 0 1px rgba(110,90,50,.35)', 'background:radial-gradient(circle at 35% 30%,#6b6f78,#3a3d44 55%,#202227);box-shadow:inset 0 0 0 1px rgba(0,0,0,.4)'];

  // 種目 (2026-11-15): the full game's three rule sets; the card's "size" value names one (1 Finkel · 2 Blitz · 3 Masters)
  const RIDS = ['finkel', 'blitz', 'masters'], RN = {"ja": {"n": ["フィンケル", "ブリッツ", "マスターズ"], "d": ["大英博物館のフィンケルが粘土板から復元。各7枚・14マス、中央のロゼットは安全。", "各5枚・マスターズの長い道（16マス）。取るともう一度振れる。ロゼットは安全ではない。", "各7枚・マスターズの長い道（16マス）。サイコロ3個（0は4）。ロゼットは安全ではなく、取っても追加の手番はない。"], "L": "ルール"}, "en": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Reconstructed by Irving Finkel (British Museum) from a clay tablet. 7 pieces, 14 squares, the middle rosette is safe.", "5 pieces on Masters’ long track (16 squares). A capture gives another roll; rosettes are not safe.", "7 pieces on Masters’ long track (16 squares). Three dice (0 counts as 4). Rosettes are not safe and a capture gives no extra roll."], "L": "Rules"}, "zh": {"n": ["芬克尔", "闪电", "马斯特斯"], "d": ["大英博物馆的芬克尔根据泥板复原。各7枚、14格，中央花格安全。", "各5枚，马斯特斯的长路线（16格）。吃子后再掷一次；花格不安全。", "各7枚，马斯特斯的长路线（16格）。3枚骰子（0算作4）。花格不安全，吃子也不能再掷。"], "L": "规则"}, "ko": {"n": ["핑켈", "블리츠", "마스터스"], "d": ["대영박물관의 핑켈이 점토판에서 복원. 각 7개·14칸, 가운데 로제트는 안전.", "각 5개·마스터스의 긴 길(16칸). 잡으면 한 번 더 굴림. 로제트는 안전하지 않음.", "각 7개·마스터스의 긴 길(16칸). 주사위 3개(0은 4). 로제트는 안전하지 않고, 잡아도 추가 차례 없음."], "L": "규칙"}, "es": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Reconstruida por Irving Finkel (Museo Británico) a partir de una tablilla. 7 fichas, 14 casillas, la roseta central es segura.", "5 fichas en el recorrido largo de Masters (16 casillas). Capturar da otra tirada; las rosetas no son seguras.", "7 fichas en el recorrido largo de Masters (16 casillas). Tres dados (0 vale 4). Las rosetas no son seguras y capturar no da tirada extra."], "L": "Reglas"}, "fr": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Reconstituée par Irving Finkel (British Museum) d’après une tablette. 7 pions, 14 cases, la rosace centrale est sûre.", "5 pions sur le long parcours de Masters (16 cases). Une prise donne un nouveau jet ; les rosaces ne protègent pas.", "7 pions sur le long parcours de Masters (16 cases). Trois dés (0 compte pour 4). Les rosaces ne protègent pas et une prise ne donne pas de jet en plus."], "L": "Règles"}, "pt": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Reconstruída por Irving Finkel (Museu Britânico) a partir de uma tábua. 7 peças, 14 casas, a roseta central é segura.", "5 peças no percurso longo de Masters (16 casas). Capturar dá outra jogada; as rosetas não protegem.", "7 peças no percurso longo de Masters (16 casas). Três dados (0 vale 4). As rosetas não protegem e capturar não dá jogada extra."], "L": "Regras"}, "de": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Von Irving Finkel (British Museum) nach einer Tontafel rekonstruiert. 7 Steine, 14 Felder, die mittlere Rosette ist sicher.", "5 Steine auf Masters’ langer Bahn (16 Felder). Schlagen gibt einen weiteren Wurf; Rosetten schützen nicht.", "7 Steine auf Masters’ langer Bahn (16 Felder). Drei Würfel (0 zählt 4). Rosetten schützen nicht, und Schlagen gibt keinen Extrawurf."], "L": "Regeln"}, "hi": {"n": ["फ़िंकेल", "ब्लिट्ज़", "मास्टर्स"], "d": ["ब्रिटिश म्यूज़ियम के इर्विंग फ़िंकेल द्वारा मिट्टी की पट्टिका से पुनर्निर्मित। 7 मोहरे, 14 खाने, बीच का रोज़ेट सुरक्षित।", "मास्टर्स के लंबे रास्ते (16 खाने) पर 5 मोहरे। पकड़ने पर फिर फेंकें; रोज़ेट सुरक्षित नहीं।", "मास्टर्स के लंबे रास्ते (16 खाने) पर 7 मोहरे। तीन पासे (0 = 4)। रोज़ेट सुरक्षित नहीं और पकड़ने पर अतिरिक्त बारी नहीं।"], "L": "नियम"}, "ar": {"n": ["فينكل", "بليتز", "ماسترز"], "d": ["أعاد إيرفنغ فينكل (المتحف البريطاني) بناءها من لوح طيني. 7 قطع و14 مربعاً، والوردة الوسطى آمنة.", "5 قطع على مسار ماسترز الطويل (16 مربعاً). الأسر يمنح رمية أخرى؛ الورود غير آمنة.", "7 قطع على مسار ماسترز الطويل (16 مربعاً). ثلاثة أحجار نرد (0 تُحسب 4). الورود غير آمنة والأسر لا يمنح دوراً إضافياً."], "L": "القواعد"}, "ru": {"n": ["Финкель", "Блиц", "Мастерс"], "d": ["Восстановлены Ирвингом Финкелем (Британский музей) по глиняной табличке. По 7 фишек, 14 клеток, центральная розетка безопасна.", "По 5 фишек на длинном пути Мастерс (16 клеток). Взятие даёт ещё бросок; розетки не безопасны.", "По 7 фишек на длинном пути Мастерс (16 клеток). Три кости (0 считается за 4). Розетки не безопасны, взятие не даёт лишнего броска."], "L": "Правила"}, "zh-TW": {"n": ["芬克爾", "閃電", "大師"], "d": ["大英博物館的芬克爾根據泥板復原。各 7 枚、14 格，中央花格安全。", "各 5 枚，大師規則的長路線（16 格）。吃子後再擲一次；花格不安全。", "各 7 枚，大師規則的長路線（16 格）。3 枚骰子（0 算作 4）。花格不安全，吃子也不能再擲。"], "L": "規則"}, "id": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Direkonstruksi oleh Irving Finkel (British Museum) dari sebuah lempeng tanah liat. 7 bidak, 14 kotak, roset tengah aman.", "5 bidak di jalur panjang Masters (16 kotak). Menangkap memberi lemparan lagi; roset tidak aman.", "7 bidak di jalur panjang Masters (16 kotak). Tiga dadu (0 dihitung 4). Roset tidak aman dan menangkap tidak memberi lemparan tambahan."], "L": "Aturan"}, "tr": {"n": ["Finkel", "Blitz", "Masters"], "d": ["Irving Finkel (British Museum) tarafından bir kil tabletten yeniden kuruldu. 7 taş, 14 kare, ortadaki rozet güvenli.", "Masters'ın uzun yolunda (16 kare) 5 taş. Taş almak bir atış daha verir; rozetler güvenli değil.", "Masters'ın uzun yolunda (16 kare) 7 taş. Üç zar (0, 4 sayılır). Rozetler güvenli değil, taş almak ek atış vermez."], "L": "Kurallar"}}, rn = l => RN[l] || RN.en;
  /* ================= lesson mode (ctx.pz, 2026-11-24 担当C) =================
     A position from board/ur/lessons.json on the 3D board for atlas/lessons3d.js (DATA.ur): the dice at rest showing the roll, the
     player moves one piece (tap it, then where it goes — or the square itself), ctx.pz.moved(from, info) judges it.
       ctx.pz = { ur: { s: { rule, pos }, n, marks, lock }, ready(), moved(from, info) }
       api.pz = { load(spec), wait(), mark(list), play([from, to]) → Promise, undo(), reset(), moves(), state() }
     Marks (lessons.json): { type: 'danger'|'glow'|'ring'|'text'|'arrow', r, c, text, color, from, to } and the answers
     { m: [from, to], cls: 'ok'|'ng' } (a chain of dots along the route, the square it lands on). No AI, no rolling. */
  function startPz(ctx) {
    const T3 = ctx.Table3D, PZ = ctx.pz, TH = window.THREE;
    let design = 'orig'; try { design = ((JSON.parse(localStorage.getItem('aicoding-ur') || '{}') || {}).settings || {}).pieces || 'orig'; } catch (e) {}
    const rule = (PZ.ur && PZ.ur.s && PZ.ur.s.rule) || 'finkel';
    const kit = window.UrKit.make(T3, { design, rule, sfx: k => SND[k] && SND[k]() });
    let E = null, st = null, st0 = null, n = null, on = false, busy = false, sel = -1, stopped = false, spec = null, extra = [], hist = [];
    const timers = [], later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const PAT = { 0: [0, 0, 0, 0], 1: [0, 0, 1, 0], 2: [1, 0, 0, 1], 3: [1, 1, 0, 1], 4: [1, 1, 1, 1] };
    const rcOf = (side, i) => { const q = E.coords(rule, side, i); return q ? { r: q[0], c: q[1] } : null; };
    const legal = () => st && n ? E.legalMoves(st, n) : [];
    const kOf = from => st.pos[0].findIndex(p => p === from);
    const COL = { ok: 0x3df59a, ng: 0xff5d5d, hl: 0xffd65a };
    const hex = c => typeof c === 'number' ? c : parseInt(String(c || '#ffe27a').replace('#', ''), 16);
    const labels = [];
    function label(r, c, text, color) {   // a number on a square (the steps left, a distance), facing up
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
      g.font = '900 ' + (String(text).length > 2 ? 54 : 78) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(30,20,10,.85)'; g.strokeText(text, 64, 68); g.fillStyle = '#' + hex(color).toString(16).padStart(6, '0'); g.fillText(text, 64, 68);
      const tx = new TH.CanvasTexture(cv), m = new TH.Mesh(new TH.PlaneGeometry(kit.U.P * .62, kit.U.P * .62), new TH.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; if (kit.tall) m.rotation.z = -Math.PI / 2; const [x, z] = kit.cellXZ(r, c); m.position.set(x, kit.Y + .26, z); m.renderOrder = 6; m.userData.pulse = false; kit.marks.group.add(m); labels.push(m); T3.kick(120);
    }
    function drawAns(m, cls) {   // an answer: the route's dots from the piece to where it lands, the landing square / the goal tray
      if (typeof m === 'number') { const x = E.legalMoves(st0, n || 0).find(y => y.from === m); if (!x) return; m = [x.from, x.to]; }   // (a piece: its move with the roll)
      const [from, to] = m, col = COL[cls] || COL.ok, goal = E.RULES[rule].goal;
      if (from <= 0) kit.marks.tray(0, 'start', col, Math.max(0, st0.pos[0].filter(p => p <= 0).length - 1)); else { const q = rcOf(0, from); kit.marks.ring(q.r, q.c, col); }
      kit.marks.path(0, from + 1, Math.min(to, goal - 1), col);
      if (to >= goal) kit.marks.tray(0, 'goal', col, st0.pos[0].filter(p => p >= goal).length); else { const q = rcOf(0, to); kit.marks.cell(q.r, q.c, col, .45); }
    }
    function marksNow() {
      kit.marks.clear(); labels.length = 0;
      for (const x of (spec && spec.marks || []).concat(extra)) {
        if (x.m != null) { drawAns(x.m, x.cls); continue; }
        if (x.type === 'arrow') { const f = x.from, t = x.to; const fi = f.tray ? 0 : E.pathOf(rule, 0).findIndex(q => q[0] === f.r && q[1] === f.c) + 1, ti = t.tray ? E.RULES[rule].goal : E.pathOf(rule, 0).findIndex(q => q[0] === t.r && q[1] === t.c) + 1; drawAns([fi, ti], 'ok'); continue; }
        if (x.r == null) continue;
        if (x.type === 'danger') { kit.marks.cell(x.r, x.c, 0xff5d5d, .38); kit.marks.ring(x.r, x.c, 0xff5d5d); if (x.text) label(x.r, x.c, String(x.text), 0xffd0c8); }
        else if (x.type === 'glow') kit.marks.glow(x.r, x.c, 0x6ec8ff, .45);
        else if (x.type === 'ring') kit.marks.ring(x.r, x.c, hex(x.color || '#ff9b90'));
        else if (x.type === 'text') label(x.r, x.c, String(x.text), x.color || '#ffe27a');
      }
      if (on && !spec.lock) {   // the pieces that can move (and the selected one's landing square)
        for (const m of legal()) { if (m.from === 0) kit.marks.tray(0, 'start', 0xffd65a, st.pos[0].filter(p => p <= 0).length - 1); else { const q = rcOf(0, m.from); kit.marks.ring(q.r, q.c, 0xffd65a); } }
        for (const m of legal().filter(x => x.from === sel)) { const col = m.capture ? 0xff5d5d : m.rosette ? 0x6ec8ff : 0x3df59a; if (m.finish) kit.marks.tray(0, 'goal', col, st.pos[0].filter(p => p >= E.RULES[rule].goal).length); else { const q = rcOf(0, m.to); kit.marks.cell(q.r, q.c, col, .42); kit.marks.ring(q.r, q.c, col); } kit.marks.path(0, m.from + 1, Math.min(m.to, E.RULES[rule].goal - 1), 0xfff3b0); }
      }
    }
    function setSel(from) {
      if (sel >= 0) { const k = kOf(sel); if (k >= 0) kit.lift(0, k, false); }
      sel = from; if (sel >= 0) { const k = kOf(sel); if (k >= 0) kit.lift(0, k, true); }
      marksNow();
    }
    function dice() { kit.restDice(0, n == null ? null : PAT[n].slice(), E.RULES[rule].dice); }
    function load(sp) {
      spec = Object.assign({}, sp || PZ.ur); extra = []; hist = []; on = false; sel = -1; busy = false;
      if (spec.s.rule !== rule) console.warn('[ur pz] another rule needs a new board');
      st = { rule, pos: spec.s.pos.map(a => a.slice()), turn: 0, winner: -1 }; st0 = E.clone(st); n = spec.n == null ? null : +spec.n;
      kit.sync(st); dice(); marksNow();
      later(() => { if (PZ.ready) PZ.ready(); }, 160);
    }
    async function commit(m, judge) {
      busy = true; on = false; if (sel >= 0) { const k = kOf(sel); if (k >= 0) kit.lift(0, k, false); } sel = -1; extra = []; spec = Object.assign({}, spec, { marks: [] }); marksNow();
      await kit.move(0, m.from, m.to, { capture: m.capture, onStep: () => SND.hop(), onHit: () => SND.take(), onLand: () => (m.finish ? SND.home : SND.put)() });
      if (stopped) return false;
      const r = E.apply(st, m); st = r.state; st.turn = 0; hist.push([m.from, m.to]); kit.sync(st); busy = false;
      if (r.again) SND.ros();
      if (judge && PZ.moved) PZ.moved(m.from, { to: m.to, capture: !!m.capture, rosette: !!m.rosette, finish: !!m.finish, again: !!r.again });
      return true;
    }
    function onClick(e) {
      if (stopped || T3.wasDrag() || busy || !on || !st) return;
      const h = kit.hit(e), ms = legal(); if (!h) { if (sel >= 0) setSel(-1); return; }
      if (sel >= 0) { const m = ms.find(x => x.from === sel && (h.tray ? (h.tray === 'goal' && h.side === 0 && x.finish) : (!x.finish && (q => q.r === h.r && q.c === h.c)(rcOf(0, x.to))))); if (m) { commit(m, true); return; } }
      let from = -1;
      if (h.tray === 'start' && h.side === 0) from = 0;
      else if (!h.tray) { const i = E.pathOf(rule, 0).findIndex(q => q[0] === h.r && q[1] === h.c) + 1; if (i > 0 && st.pos[0].includes(i)) from = i; }
      if (from < 0 && !h.tray) { const c = ms.filter(x => !x.finish && (q => q.r === h.r && q.c === h.c)(rcOf(0, x.to))); if (c.length === 1) { commit(c[0], true); return; } }
      if (from < 0 && h.tray === 'goal' && h.side === 0) { const c = ms.filter(x => x.finish); if (c.length === 1) { commit(c[0], true); return; } }
      if (from >= 0 && ms.some(x => x.from === from)) { setSel(from === sel ? -1 : from); return; }
      setSel(-1);
    }
    ctx.el.addEventListener('click', onClick);
    const pzApi = {
      load, wait() { if (!spec || spec.lock || !n) return; on = true; marksNow(); },
      mark(list) { extra = (list || []).map(x => !Array.isArray(x) ? x : x[0] && typeof x[0] === 'object' && !Array.isArray(x[0]) ? (x[0].type ? x[0] : { m: x[0].m, cls: x[1] }) : { m: x[0], cls: x[1] }); marksNow(); },
      async play(q) { const f = Array.isArray(q) ? q[0] : q, m = legal().find(x => x.from === f && (!Array.isArray(q) || x.to === q[1])); if (!m || busy) return false; return commit(m, false); },
      undo() { if (busy) return; st = E.clone(st0); hist = []; sel = -1; kit.sync(st); dice(); marksNow(); },
      reset() { pzApi.undo(); }, moves: () => hist.slice(), state: () => st && { pos: st.pos.map(a => a.slice()), n },
      legal: () => legal().map(m => [m.from, m.to]), rule: () => rule,
      tap(from) { const m = legal().find(x => x.from === from); if (!m || !on || busy) return false; commit(m, true); return true; },   // (tests)
    };
    const api = {
      human: 0, pz: pzApi, canUndo: () => false, canHint: () => false, canResign: () => false,
      stop() { stopped = true; kit.stop(); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); },
      _debug: { st: () => st, kit, cell: (r, c) => kit.projCell(r, c), slot: (s, kind, k) => kit.projSlot(s, kind, k), rc: (i) => rcOf(0, i) },
    };
    window.__urTable = api;
    loadEngine().then(e => { if (stopped) return; E = e; load(PZ.ur); }).catch(err => console.error('[ur pz]', err));
    return api;
  }
  function start(ctx) {
    if (ctx.pz) return startPz(ctx);   // (the lessons on the 3D board, atlas/lessons3d.js)
    const T3 = ctx.Table3D, t = ctx.t, X = Object.assign({}, TX.en, TX[ctx.lang] || {});
    const L = { you: t('p.you'), ai: t('p.ai'), turn: t('p.turn'), think: t('p.think'), win: t('res.win'), lose: t('res.lose') };
    const pvp = ctx.mode === 'pvp', level = Math.max(1, Math.min(20, +ctx.level || 6));
    // online (atlas/olboard.js, the full game's record): you are Light whichever side of the record you play — the sides are
    // mirrored (flip: you are the record's second player, w); the opponent's rolls and moves come from the record
    const OL = !pvp && ctx.online && ctx.online.board ? ctx.online : null, flip = OL && OL.side === 2 ? 1 : 0;
    let olN = 0, olIn = false;   // (olN: the record's plies played on the table)
    const human = pvp ? 0 : OL ? flip : ctx.side === 2 ? 1 : 0;   // ctx.side: 1 = you start (Light), 2 = the AI starts. You always play Light (the near row)
    let design = 'orig'; try { design = ((JSON.parse(localStorage.getItem('aicoding-ur') || '{}') || {}).settings || {}).pieces || 'orig'; } catch (e) {}
    const rule = RIDS[(+ctx.size || 1) - 1] || 'finkel';
    const kit = window.UrKit.make(T3, { design, rule, sfx: k => SND[k] && SND[k]() });
    const oppName = () => String(OL.names[flip ? 0 : 1] || '?');
    const pname = s => pvp ? X.n[s] : s === 0 ? L.you : OL ? oppName() : L.ai;
    let svN = 0;   // (途中セーブ: plies played)
    let E = null, st = null, roll = null, phase = 'wait', over = false, stopped = false, busy = false, sel = -1, ply = 0, worker = null, jid = 0, hist = [], hintMv = null, hintJ = 0, msg = '';
    const jobs = new Map(), timers = [];
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const sleep = ms => new Promise(r => later(r, ms));
    const first = pvp ? 0 : human === 0 ? 0 : 1;   // the side that starts (engine side 0 = Light = you)
    const HUD_SIDE = s => s;                       // HUD pill / clock: Light left (0), Dark right (1)
    const onTurn = s => { ply++; if (ctx.onTurn) ctx.onTurn(s < 0 ? -1 : HUD_SIDE(s), { human: s >= 0 && (pvp || s === 0), ply }); };
    const mine = () => st && !over && (pvp || st.turn === 0);
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // the portal's phone-landscape layout (#bv.pland, app.js LAND 'side'): the cards in a column at the left, the board straight
    // from above in the room beside them (as the full game's landscape page); otherwise the kit's own framing
    const bvEl = ctx.el.parentNode, isPL = () => !!(bvEl && bvEl.classList.contains('pland'));
    function frame() { if (stopped) return; if (T3.fit) T3.fit(isPL() ? { w: kit.U.W + .7, d: kit.U.D + 2.1, y: kit.Y, pitch: 1.5 } : kit.fit0); if (isPL() !== plWas) { plWas = isPL(); hud(); } }
    let plWas = null;
    const onPL = () => { frame(); setTimeout(frame, 350); };
    addEventListener('atlasland', onPL); addEventListener('resize', onPL);

    /* ---------- HUD ---------- */
    function hud() {
      if (stopped) return;
      const goal = E ? E.RULES[rule].goal : 15;
      const home = s => st ? st.pos[s].filter(p => p >= goal).length : 0;
      const side = s => `<span class="hs ${st && st.turn === s && !over ? 'on' : ''}"><i class="dk" style="${DK[s]};width:18px;height:18px;border-radius:50%;display:inline-block;flex:none"></i>${pname(s)}<b>${home(s)}</b></span>`;
      const btn = phase === 'roll' && mine() ? `<button type="button" class="btn urb go" data-urt="roll">🎲 ${X.roll}</button>` : phase === 'pass' && mine() ? `<button type="button" class="btn urb go" data-urt="pass">${X.pass}</button>` : `<span class="hm">${msg}</span>`;
      if (isPL()) {   // phone held sideways: the full game's landscape cards in a column — the rival above, you below; the roll button
        // (or the message) in the box of the side to move
        const act = phase === 'roll' && mine() ? `<button type="button" class="urb" data-urt="roll">${X.roll}</button>` : phase === 'pass' && mine() ? `<button type="button" class="urb" data-urt="pass">${X.pass}</button>` : esc(msg);
        const card = s => `<div class="urc ${st && st.turn === s && !over ? 'on' : ''}"><div class="urc-h"><i class="dk" style="${DK[s]};width:18px;height:18px;border-radius:50%;display:inline-block;flex:none"></i><span>${esc(pvp ? X.n[s] : s === 0 ? L.you : OL ? oppName() : `${L.ai} Lv.${level}`)}</span><b>${home(s)}</b><small>/7 ${esc(X.inHome)}</small></div><div class="urc-b">${(st ? st.turn === s : s === first) || over ? act : ''}</div></div>`;
        ctx.hud(`${card(1)}${card(0)}`);
      } else ctx.hud(`${side(0)}${btn}${side(1)}`);
      if (phase === 'roll' || phase === 'pass') { if (msg) toast(msg); }
      chip();
    }
    // the roll button also beside the dice themselves (where the eye is): it follows them on screen while it is your throw
    let chipEl = null, chipT = 0;
    function chipAt() {
      if (!chipEl || stopped) return;
      const s = st ? st.turn : 0, ps = [0, 1, 2, 3].map(i => kit.projDie(i)).filter(Boolean);
      let p = null;
      if (ps.length) p = { x: ps.reduce((a, q) => a + q.x, 0) / ps.length, y: Math.max(...ps.map(q => q.y)) };
      else p = kit.projSlot(s, 'start', 3);
      if (!p || !isFinite(p.x)) { chipEl.style.display = 'none'; return; }
      const r = chipEl.getBoundingClientRect(), x = Math.max(8, Math.min(innerWidth - r.width - 8, p.x - r.width / 2)), y = Math.max(70, Math.min(innerHeight - r.height - 90, p.y + 26));
      chipEl.style.display = ''; chipEl.style.transform = `translate(${x | 0}px, ${y | 0}px)`;
    }
    function chip() {
      const want = !stopped && !over && !isPL() && mine() && (phase === 'roll' || phase === 'pass');
      if (!want) { if (chipEl) { chipEl.remove(); chipEl = null; } clearInterval(chipT); chipT = 0; return; }
      const html = phase === 'roll' ? `🎲 ${X.roll}` : X.pass, k = phase === 'roll' ? 'roll' : 'pass';
      if (!chipEl) { chipEl = document.createElement('button'); chipEl.type = 'button'; chipEl.className = 'urdk'; document.body.appendChild(chipEl); }
      chipEl.dataset.urt = k; chipEl.innerHTML = html; chipAt();
      if (!chipT) chipT = setInterval(chipAt, 120);
    }
    let toastEl = null, toastT = 0;
    const css = document.createElement('style');
    css.textContent = '.urdk{position:fixed;left:0;top:0;z-index:85;padding:12px 24px;min-height:42px;border:0;border-radius:999px;font:900 17px/1 var(--font,system-ui),sans-serif;color:#fff;background:linear-gradient(#ff7a6a,#ff5d5d);box-shadow:0 4px 0 #d93c3c,0 8px 18px rgba(0,0,0,.35);cursor:pointer;white-space:nowrap;animation:urdkP 1.4s ease-in-out infinite}@keyframes urdkP{50%{filter:brightness(1.12)}}.hud .urb{padding:8px 16px;font-size:15px;white-space:nowrap;box-shadow:0 3px 0 var(--coral2)}.urtoast{position:fixed;left:50%;top:calc(76px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;max-width:min(92vw,520px);padding:9px 18px;border-radius:99px;background:#2b3044;color:#fff;font-weight:900;font-size:14px;box-shadow:0 8px 22px rgba(0,0,0,.3);pointer-events:none;animation:urT .25s ease-out;white-space:nowrap}@keyframes urT{from{transform:translate(-50%,-8px);opacity:0}}@media (max-width:560px){.hud .urb{padding:7px 11px;font-size:13px}}';
    document.head.appendChild(css);
    function toast(m) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m) return; toastEl = document.createElement('div'); toastEl.className = 'urtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, 1800); }
    const say = m => { msg = m || ''; hud(); };

    /* ---------- marks: the pieces that can move, the destination of the selected one ---------- */
    const goalOf = () => E.RULES[rule].goal;
    const legal = () => roll && roll.n ? E.legalMoves(st, roll.n) : [];
    const kOf = (side, from) => st.pos[side].findIndex(p => p === from);
    const rcOf = (side, i) => { const q = E.coords(rule, side, i); return q ? { r: q[0], c: q[1] } : null; };
    function showMarks() {
      kit.marks.clear();
      if (lastMv) { if (lastMv.from) kit.marks.cell(lastMv.from.r, lastMv.from.c, 0xffd65a, .14); if (lastMv.to) kit.marks.cell(lastMv.to.r, lastMv.to.c, 0xffd65a, .28); }
      if (phase !== 'move' || !mine()) return;
      const s = st.turn, ms = legal();
      for (const m of ms) {
        const hot = hintMv && hintMv.from === m.from;
        if (m.from === 0) kit.marks.tray(s, 'start', hot ? 0xff7a1a : 0xffd65a, st.pos[s].filter(p => p <= 0).length - 1);
        else { const q = rcOf(s, m.from); kit.marks.ring(q.r, q.c, hot ? 0xff7a1a : 0xffd65a); }
      }
      const show = sel >= 0 ? ms.filter(m => m.from === sel) : hintMv ? ms.filter(m => m.from === hintMv.from) : [];
      for (const m of show) {
        const col = m.capture ? 0xff5d5d : m.rosette ? 0x6ec8ff : 0x3df59a;
        if (m.finish) kit.marks.tray(s, 'goal', col, st.pos[s].filter(p => p >= goalOf()).length);
        else { const q = rcOf(s, m.to); kit.marks.cell(q.r, q.c, col, .42); kit.marks.ring(q.r, q.c, col); }
        kit.marks.path(s, m.from + 1, Math.min(m.to, goalOf() - 1), 0xfff3b0);
      }
    }
    let lastMv = null;
    function setSel(from) {
      if (sel >= 0) { const k = kOf(st.turn, sel); if (k >= 0) kit.lift(st.turn, k, false); }
      sel = from;
      if (sel >= 0) { const k = kOf(st.turn, sel); if (k >= 0) kit.lift(st.turn, k, true); }
      showMarks(); say(sel >= 0 ? X.dest : X.pick);
    }

    /* ---------- the flow ---------- */
    function patternOf(n) {   // four dice showing n white tips, in a random order
      const d = [0, 0, 0, 0]; const idx = [0, 1, 2, 3].sort(() => Math.random() - .5); for (let i = 0; i < n; i++) d[idx[i]] = 1; return d;
    }
    async function doRoll() {
      if (phase !== 'roll' || busy || over) return;
      busy = true; phase = 'anim'; say('');
      let r;
      if (OL) { const d = await OL.dice(olN); if (stopped || over) return; if (!d) { busy = false; return; } r = { d: d.d.slice(), n: d.n }; }   // (online: the roll both players' dice chains give)
      else { const r0 = E.rollDice(Math.random, rule); r = { d: r0.dice, n: r0.n }; }
      await kit.roll(st.turn, r.d); if (stopped) return;
      roll = r; busy = false;
      kit.marks.clear();
      afterRoll();
    }
    function afterRoll() {
      const ms = legal();
      if (!ms.length) {
        phase = 'pass'; say(roll.n ? X.noMove : X.zero); toast(roll.n ? X.noMove : X.zero);
        if (!pvp && st.turn === 1) later(() => commit(null), 1100);
        else later(() => { if (phase === 'pass' && !stopped) commit(null); }, 1600);   // a pass goes over by itself (a tap does it at once)
        return;
      }
      if (!pvp && st.turn === 1) { aiMove(ms); return; }
      phase = 'move'; sel = -1; hintMv = null;
      if (ms.length === 1) { setSel(ms[0].from); } else { showMarks(); say(X.pick); }
    }
    async function commit(m) {
      if (over || stopped || (phase !== 'move' && phase !== 'pass' && phase !== 'ai')) return;
      busy = true; phase = 'anim'; hintMv = null; hintJ++;
      const s = st.turn;
      if (OL) { if (s === 0 && !olIn) OL.send(olN, m ? m.from : null); olN++; olIn = false; }   // (online: my move (and my next reveal) goes into the record)
      if (m) {
        if (sel >= 0) { const k = kOf(s, sel); if (k >= 0) kit.lift(s, k, false); }
        sel = -1; kit.marks.clear();
        await kit.move(s, m.from, m.to, { capture: m.capture, onStep: () => SND.hop(), onHit: () => SND.take(), onLand: () => (m.finish ? SND.home : SND.put)() });
        if (stopped) return;
      }
      if (s === 0 || pvp) hist.push({ st: E.clone(st), roll: roll && { d: roll.d.slice(), n: roll.n } });
      const res = E.apply(st, m);
      st = res.state; svN++; roll = null; busy = false;
      const tq = m ? (m.finish ? null : rcOf(s, m.to)) : null; lastMv = m ? { from: m.from > 0 ? rcOf(s, m.from) : null, to: tq } : null;
      kit.sync(st); showMarks();
      if (m && m.capture) toast(X.cap); else if (m && m.finish) toast(X.home);
      if (st.winner >= 0) return end(st.winner);
      if (res.again) { SND.ros(); toast(X.again); }
      nextTurn();
    }
    function nextTurn() {
      if (over || stopped) return;
      onTurn(st.turn);
      kit.restDice(st.turn, null, E.RULES[rule].dice);
      if (!pvp && st.turn === 1) { phase = 'ai'; say(OL ? '' : L.think); later(OL ? olWait : doAIRoll, 520); return; }
      phase = 'roll'; say(pvp ? X.turnP.replace('{p}', X.n[st.turn]) : '');
    }
    async function doAIRoll() {
      if (over || stopped) return;
      busy = true; const r0 = E.rollDice(Math.random, rule), r = { d: r0.dice, n: r0.n };
      await kit.roll(1, r.d); if (stopped) return;
      roll = r; busy = false; kit.marks.clear();
      const ms = legal();
      if (!ms.length) { phase = 'ai'; say(roll.n ? X.aiNoMove : X.aiZero); toast(roll.n ? X.aiNoMove : X.aiZero); later(() => commit(null), 1200); return; }
      aiMove(ms);
    }
    // online: the opponent's next ply from the record — its dice rolled on the table, then its move (or its pass)
    async function olWait() {
      if (over || stopped) return;
      const p = await OL.next(olN); if (!p || stopped || over) return;
      const bad = () => { if (OL.onResync) OL.onResync(); };
      if ((p.s ^ flip) !== 1 || st.turn !== 1) return bad();
      busy = true; await kit.roll(1, p.d.slice()); if (stopped || over) return;
      roll = { d: p.d.slice(), n: p.n }; busy = false; kit.marks.clear();
      const ms = legal();
      if (!p.m) { if (ms.length) return bad(); phase = 'ai'; say(roll.n ? X.noMove : X.zero); toast(roll.n ? X.noMove : X.zero); later(() => { olIn = true; commit(null); }, 1100); return; }
      const m = ms.find(x => x.from === p.m.from); if (!m) return bad();
      phase = 'ai'; olIn = true; commit(m);
    }
    function ask(state, n) {
      if (!worker) { try { worker = new Worker(BASE + 'worker.js' + EV); worker.onmessage = e => { const j = jobs.get(e.data.id); if (j) { jobs.delete(e.data.id); j(e.data); } }; worker.onerror = () => { jobs.forEach(j => j({})); jobs.clear(); worker = false; }; } catch (e) { worker = false; } }
      if (!worker) return Promise.resolve({ move: (() => { const m = E.think(state, n, level); return m && { from: m.from, to: m.to }; })() });
      return new Promise(r => { const id = ++jid; jobs.set(id, r); worker.postMessage({ id, type: 'think', state: E.clone(state), n, level }); });
    }
    async function aiMove(ms) {
      phase = 'ai'; say(L.think);
      const t0 = Date.now(), r = await ask(st, roll.n); if (stopped || over) return;
      let m = r && r.move ? ms.find(x => x.from === r.move.from) : null; if (!m) m = E.think(st, roll.n, level) || ms[0];
      // AIの着手は即時（前の手のアニメは終わっている）
      say(''); commit(m);
    }
    function end(w) {
      over = true; phase = 'over'; kit.marks.clear(); onTurn(-1);
      const wt = X.win.replace('{p}', X.n[w]);
      SND.home();
      if (pvp) { say(wt); return later(() => ctx.onEnd({ win: false, draw: false, level, score: wt, pvp: true, winnerText: wt }), 700); }
      const lostHome = st.pos[1 - w].filter(p => p >= goalOf()).length;
      say(w === 0 ? L.win : L.lose);
      later(() => ctx.onEnd({ win: w === 0, draw: false, level, score: `${st.pos[w].length} : ${lostHome}` }), 700);
    }

    /* ---------- taps ---------- */
    function onClick(e) {
      if (stopped || T3.wasDrag() || busy) return;
      if (phase === 'roll' && mine()) { doRoll(); return; }
      if (phase === 'pass' && mine()) { commit(null); return; }
      if (phase !== 'move' || !mine()) return;
      const h = kit.hit(e), s = st.turn, ms = legal(); if (!h) { if (sel >= 0) setSel(-1); return; }
      // a destination of the selected piece
      if (sel >= 0) {
        const m = ms.find(x => x.from === sel && (h.tray ? (h.tray === 'goal' && h.side === s && x.finish) : (!x.finish && (q => q.r === h.r && q.c === h.c)(rcOf(s, x.to)))));
        if (m) { commit(m); return; }
      }
      // a piece (or the start tray) of the side to move
      let from = -1;
      if (h.tray === 'start' && h.side === s) from = 0;
      else if (!h.tray) { const i = E.pathOf(rule, s).findIndex(q => q[0] === h.r && q[1] === h.c) + 1; if (i > 0 && st.pos[s].includes(i)) from = i; }
      // tapping the destination square of the only piece that goes there
      if (from < 0 && !h.tray) { const c = ms.filter(x => !x.finish && (q => q.r === h.r && q.c === h.c)(rcOf(s, x.to))); if (c.length === 1) { commit(c[0]); return; } }
      if (from >= 0 && ms.some(x => x.from === from)) { setSel(from === sel ? -1 : from); return; }
      if (from >= 0) toast(X.noMove);
      setSel(-1);
    }
    function onHud(e) {
      const b = e.target.closest && e.target.closest('[data-urt]'); if (!b || stopped) return;
      e.stopPropagation();
      if (b.dataset.urt === 'roll') doRoll(); else if (b.dataset.urt === 'pass') commit(null);
    }
    ctx.el.addEventListener('click', onClick);
    document.addEventListener('click', onHud, true);
    const onKey = e => { if (e.key !== ' ' || e.repeat || stopped) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; if (phase === 'roll' && mine()) { e.preventDefault(); doRoll(); } else if (phase === 'pass' && mine()) { e.preventDefault(); commit(null); } };
    document.addEventListener('keydown', onKey);

    /* ---------- go ---------- */
    frame();
    loadEngine().then(e => {
      if (stopped) return; E = e;
      st = E.newGame(rule, first);
      const RS = !OL && ctx.resume && ctx.resume.st && Array.isArray(ctx.resume.st.pos) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the saved game — the turn in play as it began, its roll once thrown
      if (RS) { svN = +RS.k || 1; st = E.clone(RS.st); hist = (RS.hist || []).filter(h => h && h.st).map(h => ({ st: E.clone(h.st), roll: h.roll || null })); }
      if (OL) for (const p of OL.moves()) {   // (online, a game resumed: the record's plies so far)
        const ms = p.n ? E.legalMoves(st, p.n) : [], m = p.m ? ms.find(x => x.from === p.m.from) : null;
        if ((p.s ^ flip) !== st.turn || (p.m && !m)) { console.warn('[ur online] the record does not replay'); break; }
        st = E.apply(st, m).state; olN++;
      }
      kit.sync(st); kit.restDice(st.turn, null, E.RULES[rule].dice);
      if (!pvp && !OL) ask(st, 2);   // warms the worker up while the board lands
      if (!olN && !RS) toast(X.first.replace('{p}', pname(first)));
      if (st.winner >= 0) { end(st.winner); return; }
      if (RS && RS.roll && Array.isArray(RS.roll.d)) {   // (saved after the roll: the same dice again — no second throw)
        later(async () => {
          onTurn(st.turn); busy = true; phase = 'anim'; await kit.roll(st.turn, RS.roll.d.slice()); if (stopped || over) return;
          roll = { d: RS.roll.d.slice(), n: +RS.roll.n || 0 }; busy = false; kit.marks.clear();
          if (!pvp && st.turn === 1) { const ms = legal(); if (!ms.length) { phase = 'ai'; say(roll.n ? X.aiNoMove : X.aiZero); later(() => commit(null), 1200); } else aiMove(ms); } else afterRoll();
        }, 700);
        return;
      }
      later(() => nextTurn(), 700);
    }).catch(e => { console.error('[ur table]', e); say('⚠'); });

    /* ---------- 待った · ヒント · 投了 · time-out ---------- */
    function finish(loser, why) {
      if (over || !st) return;
      over = true; phase = 'over'; busy = false; kit.marks.clear(); onTurn(-1);
      const r = t(why === 'time' ? 'act.timeout' : 'act.resigned');
      if (pvp) { const wt = X.win.replace('{p}', X.n[1 - loser]); say(wt); return later(() => ctx.onEnd({ win: false, draw: false, level, score: t('act.pvpEnd', { p: X.n[loser], r, w: wt }), pvp: true, winnerText: wt }), 200); }
      say(L.lose); later(() => ctx.onEnd({ win: false, draw: false, level, score: r }), 200);
    }
    const api = {
      human: 0,
      // 待った: back to the start of your last turn (before its roll); vs the AI the AI's turns after it go too
      canUndo: () => !stopped && !over && !busy && mine() && (phase === 'roll' || phase === 'move' || phase === 'pass') && hist.length > 0,
      undo() {
        if (!api.canUndo()) return;
        const h = hist.pop(); st = E.clone(h.st); roll = null; sel = -1; hintMv = null; hintJ++; lastMv = null;
        kit.sync(st); kit.marks.clear(); onTurn(st.turn); kit.restDice(st.turn, null, E.RULES[rule].dice); phase = 'roll'; say('');
      },
      canHint: () => !stopped && !over && !busy && phase === 'move' && mine() && legal().length > 0,
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const j = ++hintJ, best = E.evaluate(st, roll.n, { depth: 2 })[0];
        if (j !== hintJ || !best) return Promise.resolve(false);
        hintMv = best.move; if (sel >= 0) setSel(-1); showMarks(); say(X.pick);
        return Promise.resolve(true);
      },
      canResign: () => !stopped && !over && !!st,
      canSave: () => !stopped && !over && !!st && !!E && (svN > 0 || !!roll),   // 途中セーブ: once something has happened
      snap: () => stopped || over || !st || !E || OL || !(svN > 0 || roll) ? null : { k: svN, st: E.clone(st), roll: roll ? { d: roll.d.slice(), n: roll.n } : null, hist: hist.map(h => ({ st: E.clone(h.st), roll: h.roll })) },
      resign() { if (!over && st) finish(pvp ? st.turn : 0, 'resign'); },
      timeout(side) { finish(side, 'time'); },
      olFlip: !!flip,   // (online, the record's second player: the bar's clocks are mirrored as the sides are)
      stopInput() { over = true; phase = 'over'; busy = false; sel = -1; kit.marks.clear(); onTurn(-1); hud(); },   // (online: the record ended the game — a resignation, time)
      stop() {
        stopped = true; if (chipEl) chipEl.remove(); clearInterval(chipT); kit.stop(); timers.forEach(clearTimeout); removeEventListener('atlasland', onPL); removeEventListener('resize', onPL);
        ctx.el.removeEventListener('click', onClick); document.removeEventListener('click', onHud, true); document.removeEventListener('keydown', onKey);
        if (worker) worker.terminate(); worker = null; jobs.clear(); css.remove(); if (toastEl) toastEl.remove();
      },
      _debug: { st: () => st && { pos: st.pos.map(a => a.slice()), turn: st.turn, winner: st.winner }, phase: () => phase, roll: () => roll, busy: () => busy, legal: () => E && st ? legal() : [], sel: () => sel, kit,
        olRoll: () => doRoll(), olCommit: from => { const m = legal().find(x => x.from === from); if (m && phase === 'move' && !busy) commit(m); return !!m; }, olN: () => olN,
        cell: (r, c) => kit.projCell(r, c), piece: (s, k) => kit.projPiece(s, k), slot: (s, kind, k) => kit.projSlot(s, kind, k), hint: () => hintMv },
    };
    window.__urTable = api;   // (tests)
    return api;
  }

  window.Atlas3D = window.Atlas3D || {};
  // table: true — ちゃぶ台で遊ぶ (AI / two players, start() above); フル機能 opens board/ur/?skin=atlas (rated games there)
  window.Atlas3D.ur = { online: { lazy: 'olboard', board: true }, levels: 20, sides: true, modes: ['ai', 'rated', 'pvp'], table: true, land: 'side', tableModes: ['ai', 'pvp'], clock: 'bg', kindFirst: true, sizes: [1, 2, 3], size0: 1, sizeLabel: l => rn(l).L,
    sizeName: (z, l) => rn(l).n[(+z || 1) - 1], optInfo: (sid, v, l) => sid === 'bvSize' ? { sub: rn(l).d[(+v || 1) - 1] } : null, levelInfo, start, SND };   // SND: shared with the rules tour (atlas/rules/ur.js)
})();
