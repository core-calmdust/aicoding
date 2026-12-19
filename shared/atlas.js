/* --sat: the top safe-area inset to use (2026-11-17). In-app browsers (X, Instagram, LINE, Facebook…) put the page below their own
   bar yet still report the status bar's env(safe-area-inset-top), so everything pinned to the top sat that much too low. When the
   page does not fill the whole screen height (an in-app browser, or Safari with its bars), nothing of it is under the status bar:
   the inset is 0. Full screen (a home-screen app, a landscape notch) keeps the real inset. CSS: var(--sat, env(safe-area-inset-top)) */
(function () {
  var R = document.documentElement, ua = navigator.userAgent || '';
  var inApp = /\bTwitter\b|FBAN|FBAV|Instagram|\bLine\/|LIFF|MicroMessenger|KAKAOTALK|Threads/i.test(ua);
  function f() {
    var vw = innerWidth, vh = innerHeight, sw = screen.width, sh = screen.height, tall = vw < vh ? Math.max(sw, sh) : Math.min(sw, sh);
    var full = !inApp && vh >= tall - 2;
    R.style.setProperty('--sat', full ? 'env(safe-area-inset-top)' : '0px');
  }
  f(); addEventListener('resize', f); addEventListener('orientationchange', function () { setTimeout(f, 300); });
})();

/* =====================================================================
   World Board Game Atlas — shared core  (shared/atlas.js)
   One file that every 世界のボドゲ大百科 page can load. It holds:
     • GAMES      the series registry (names in 14 languages, icon, dates)
     • UPDATES    the changelog — newest first (its lines are in shared/atlas-updates.js,
                  loaded by the top page and the portal only)
     • TAGS / badges()   the common badge & tag rules (see claude/atlas-portal-spec.md)
     • progress() reads each game's own localStorage records (read-only)
     • achievements()    achievement list + which are unlocked
     • wallet / profile  coins, owned items, gacha (key: 'atlas-v1')
   HOW TO ADD A GAME: add one entry to GAMES, a reader to READ, and an
   UPDATES line (shared/atlas-updates.js). Achievements are generated from the reader's numbers.
   ===================================================================== */
(function () {
  'use strict';
  const LANGS = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr'];
  const N = (ja, en, zh, ko, es, fr, pt, de, hi, ar, ru, zhTW, id, tr) => ({ ja, en, zh, ko, es, fr, pt, de, hi, ar, ru: ru || en, 'zh-TW': zhTW || zh, id: id || en, tr: tr || en });

  /* ---------------- registry ---------------- */
  // tags: classic card ai online rated daily lessons puzzles openings variants netrank mobile
  // 定番 rule: 'classic' (定番) goes on every traditional, well-known game (shogi, chess, go, backgammon,
  // mancala, hex…), listed first so it shows on every card. Puzzles (sudoku, SameGame, sliders…) and
  // original games invented for this site (e.g. the hex-deck original) NEVER get it.
  const GAMES = [
    { id: 'shogi', cat: 'chess', store: ['shogi-kaya-', 'shogi-rated-v1', 'shogi-online-name'], href: 'board/shogi/', color: '#e8a33d', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 613, ls: 15 },
      name: N('将棋', 'Shogi', '将棋', '쇼기', 'Shogi', 'Shogi', 'Shogi', 'Shogi', 'शोगी', 'شوغي', 'Сёги', '將棋', 'Shogi', 'Shogi') },
    { id: 'chess', cat: 'chess', store: ['aicoding-chess', 'chess-online-name'], href: 'board/chess/', color: '#5a6b8c', released: '2026-10-19', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 445, ls: 20 },
      name: N('チェス', 'Chess', '国际象棋', '체스', 'Ajedrez', 'Échecs', 'Xadrez', 'Schach', 'शतरंज', 'الشطرنج', 'Шахматы', '西洋棋', 'Catur', 'Satranç') },
    { id: 'reversi', cat: 'line', store: ['reversi-emerald-', 'reversi-rated-v1', 'reversi-online-name'], href: 'board/reversi/', color: '#22aa74', released: '2026-10-17', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 1000, ls: 9 },
      name: N('リバーシ V4', 'Reversi V4', '黑白棋 V4', '리버시 V4', 'Reversi V4', 'Reversi V4', 'Reversi V4', 'Reversi V4', 'रिवर्सी V4', 'ريفيرسي V4', 'Реверси V4', '黑白棋 V4', 'Reversi V4', 'Reversi V4') },
    { id: 'sudoku', cat: 'puzzle', store: ['mainichi-sudoku-v1'], href: 'puzzle/sudoku/', color: '#ff8fc7', released: '2025-06-10', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 1300 },
      name: N('まいにち数独', 'Daily Sudoku', '每日数独', '매일 스도쿠', 'Sudoku Diario', 'Sudoku du jour', 'Sudoku Diário', 'Tägliches Sudoku', 'रोज़ का सुडोकू', 'سودوكو كل يوم', 'Судоку дня', '每日數獨', 'Sudoku Harian', 'Günlük Sudoku') },
    { id: 'speedsudoku', original: true, cat: 'puzzle', store: ['mainichi-sudoku-v1'], href: 'puzzle/speed-sudoku/', color: '#ff7a3d', released: '2026-10-21', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 500 },
      name: N('すぴーど数独', 'Speed Sudoku', '速度数独', '스피드 스도쿠', 'Sudoku Veloz', 'Sudoku Express', 'Sudoku Veloz', 'Speed-Sudoku', 'स्पीड सुडोकू', 'سودوكو السرعة', 'Скоростное судоку', '極速數獨', 'Sudoku Kilat', 'Hızlı Sudoku') },
    { id: 'samegame', original: true, cat: 'puzzle', store: ['samegame-pop-v1'], href: 'puzzle/samegame/', color: '#2e6f8e', released: '2026-10-21', tags: ['daily', 'puzzles', 'netrank', 'mobile'], total: { pz: 750 },
      name: N('さめが〜め POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!', 'SameGame POP!') },
    { id: 'jailbreak', original: true, cat: 'puzzle', store: ['jailbreak-slide-v1'], href: 'puzzle/jailbreak/', color: '#f26b1d', released: '2026-10-25', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 1000 },
      name: N('だつごくスライダー！', 'Jailbreak Slider!', '越狱滑块！', '탈옥 슬라이더!', '¡Fuga Slider!', 'Évasion Slider !', 'Fuga Slider!', 'Ausbruch-Slider!', 'जेलब्रेक स्लाइडर!', 'الهروب سلايدر!', 'Побег-слайдер!', '越獄滑塊！', 'Slider Kabur!', 'Firar Kaydırmaca!') },
    { id: 'poker', cat: 'card', store: ['aicoding-poker'], href: 'card/poker/', color: '#b9b4aa', released: '2026-10-29', tags: ['classic', 'card', 'ai', 'lessons', 'variants', 'mobile'], total: { ls: 18 },
      name: N('ポーカー', 'Poker', '扑克', '포커', 'Póker', 'Poker', 'Pôquer', 'Poker', 'पोकर', 'بوكر', 'Покер', '撲克', 'Poker', 'Poker') },
    { id: 'baccarat', cat: 'card', store: ['aicoding-baccarat'], href: 'card/baccarat/', color: '#c9a44c', released: '2026-11-01', tags: ['classic', 'card', 'lessons', 'variants', 'mobile'], total: { ls: 17 },
      name: N('バカラ', 'Baccarat', '百家乐', '바카라', 'Baccarat', 'Baccara', 'Bacará', 'Baccara', 'बैकारेट', 'باكارا', 'Баккара', '百家樂', 'Bakarat', 'Bakara') },
    { id: 'blackjack', cat: 'card', store: ['aicoding-blackjack'], href: 'card/blackjack/', color: '#d4a54a', released: '2026-11-04', tags: ['classic', 'card', 'lessons', 'variants', 'mobile'], total: { ls: 16 },
      name: N('ブラックジャック', 'Blackjack', '21点', '블랙잭', 'Blackjack', 'Blackjack', 'Blackjack', 'Blackjack', 'ब्लैकजैक', 'بلاك جاك', 'Блэкджек', '21點', 'Blackjack', 'Blackjack') },
    { id: 'guandan', cat: 'card', store: ['aicoding-guandan'], href: 'card/guandan/', color: '#b52a34', alpha: true, released: '2026-11-24', tags: ['classic', 'card', 'ai', 'lessons', 'mobile'], total: { ls: 12 },
      name: N('掼蛋', 'Guandan', '掼蛋', '관단', 'Guandan', 'Guandan', 'Guandan', 'Guandan', 'ग्वानदान', 'غواندان', 'Гуаньдань', '摜蛋', 'Guandan', 'Guandan') },
    { id: 'hearts', cat: 'card', store: ['aicoding-hearts', 'aicoding-hearts-lessons'], href: 'card/hearts/', color: '#2a5cbc', alpha: true, released: '2026-11-28', tags: ['classic', 'card', 'ai', 'lessons', 'variants', 'mobile'], total: { ls: 13 },
      name: N("ハーツ", "Hearts", "红心大战", "하트", "Corazones", "Hearts", "Copas", "Hearts", "हार्ट्स", "القلوب", "Червы", "傷心小棧", "Hearts", "Hearts") },
    { id: 'liarsdice', cat: 'card', also: ['race'], store: ['aicoding-liarsdice', 'aicoding-liarsdice-lessons', 'liarsdice-rated-v1'], href: 'card/liarsdice/', color: '#2f6a4e', alpha: true, released: '2026-11-28', tags: ['classic', 'ai', 'rated', 'lessons', 'variants', 'mobile'], total: { ls: 4 },
      name: N("ライアーダイス", "Liar's Dice", "大话骰", "라이어 다이스", "Dados mentirosos", "Dés menteurs", "Dados mentirosos", "Lügenwürfel", "लायर्स डाइस", "نرد الكذّاب", "Кости лжеца", "大話骰", "Dadu Pembohong", "Yalancı Zar") },
    { id: 'bridge', cat: 'card', store: ['aicoding-bridge', 'aicoding-bridge-lessons', 'aicoding-bridge-pz'], href: 'card/bridge/', color: '#5b3f8c', alpha: true, released: '2026-12-04', tags: ['classic', 'card', 'ai', 'lessons', 'puzzles', 'variants', 'mobile'], total: { ls: 10, pz: 120 },
      name: N("コントラクトブリッジ", "Contract Bridge", "桥牌", "콘트랙트 브리지", "Bridge de contrato", "Bridge contrat", "Bridge de contrato", "Kontrakt-Bridge", "कॉन्ट्रैक्ट ब्रिज", "بريدج العقود", "Контрактный бридж", "橋牌", "Bridge Kontrak", "Kontrakt Briç") },
    { id: 'hanafuda', cat: 'card', store: ['aicoding-hanafuda', 'aicoding-hanafuda-lessons', 'aicoding-hanafuda-rated'], href: 'card/hanafuda/', color: '#1d6a80', alpha: true, released: '2026-11-28', tags: ['classic', 'card', 'ai', 'rated', 'lessons', 'variants', 'mobile'], total: { ls: 18 },
      name: N('花札', 'Hanafuda', '花札', '하나후다', 'Hanafuda', 'Hanafuda', 'Hanafuda', 'Hanafuda', 'हानाफ़ुदा', 'هانافودا', 'Ханафуда', '花札', 'Hanafuda', 'Hanafuda') },
    { id: 'riichi', cat: 'card', store: ['riichi-v1'], href: 'card/riichi/', color: '#2f7a5a', released: '2026-11-27', official: '2026-12-09', tags: ['classic', 'ai', 'online', 'lessons', 'mobile'], total: { ls: 40 },   /* (雀華 card/mahjong/ の土台をスキルなし・キャラなしで。2026-11-27) */
      name: N('麻雀', 'Riichi Mahjong', '立直麻将', '리치 마작', 'Mahjong riichi', 'Mahjong riichi', 'Mahjong riichi', 'Riichi-Mahjong', 'रीची माहजोंग', 'ماجونغ ريتشي', 'Риичи-маджонг', '立直麻將', 'Mahjong Riichi', 'Riichi Mahjong') },
    { id: 'gbmj', cat: 'card', store: ['gbmj-v1'], href: 'card/gbmj/', color: '#9b2d30', released: '2026-11-29', official: '2026-12-09', tags: ['classic', 'ai', 'rated', 'lessons', 'mobile'], total: { ls: 34 },   /* (中国の公式ルール MCR 2006。2026-11-29 ユーザー「国標麻将をBETAとして出して」。2026-12-05 レッスン34本：カードにレッスンのタブ) */
      name: N('国標麻将', 'Chinese Official Mahjong', '国标麻将', '국표마작', 'Mahjong Oficial Chino', 'Mahjong officiel chinois', 'Mahjong Oficial Chinês', 'Chinesisches Wettkampf-Mahjong', 'चीनी आधिकारिक माहजोंग', 'الماجونغ الصيني الرسمي', 'Китайский спортивный маджонг', '國標麻將', 'Mahjong Resmi Tiongkok', 'Çin Resmî Mahjongu') },
    { id: 'solitaire', cat: 'puzzle', store: ['aicoding-solitaire'], href: 'puzzle/solitaire/', color: '#2f6b4f', released: '2026-10-28', tags: ['classic', 'card', 'daily', 'variants', 'mobile'], total: {},
      name: N('ソリティア', 'Solitaire', '纸牌接龙', '솔리테어', 'Solitario', 'Solitaire', 'Paciência', 'Solitär', 'सॉलिटेयर', 'سوليتير', 'Пасьянс', '接龍', 'Solitaire', 'Solitaire') },
    { id: 'peg', cat: 'puzzle', store: ['aicoding-peg'], href: 'atlas/#games/peg', only3d: true, color: '#7d5ba6', released: '2026-11-11', official: '2026-11-13', tags: ['classic', 'daily', 'puzzles', 'variants', 'mobile'], total: { pz: 497 },
      name: N('ペグソリテール', 'Peg Solitaire', '孔明棋', '페그 솔리테르', 'Solitario de clavijas', 'Solitaire', 'Resta Um', 'Solitär', 'पेग सॉलिटेयर', 'سوليتير الأوتاد', 'Солитер', '孔明棋', 'Peg Solitaire', 'Peg Solitaire') },
    { id: 'shanghai', cat: 'puzzle', store: ['aicoding-shanghai'], href: 'atlas/#games/shanghai', only3d: true, color: '#1f6a4c', released: '2026-11-13', official: '2026-11-14', tags: ['classic', 'puzzles', 'variants', 'mobile'], total: { pz: 720 },
      name: N('上海', 'Shanghai', '上海麻将', '상하이', 'Shanghái', 'Shanghai', 'Xangai', 'Shanghai', 'शंघाई', 'شنغهاي', 'Шанхай', '上海麻將', 'Shanghai', 'Şanghay') },
    { id: 'hitblow', cat: 'deduce', store: ['aicoding-hitblow'], href: 'atlas/#games/hitblow', only3d: true, color: '#2b3683', released: '2026-11-16', official: '2026-11-18', tags: ['classic', 'ai', 'rated', 'daily', 'variants', 'mobile'], total: {},   /* (正式版 2026-11-18, user) */
      name: N('ヒット＆ブロー', 'Hit & Blow', '猜数字·猜颜色', '히트 앤 블로', 'Hit & Blow', 'Hit & Blow', 'Hit & Blow', 'Hit & Blow', 'हिट एंड ब्लो', 'هِت آند بلو', 'Быки и коровы', '猜數字·猜顏色', 'Hit & Blow', 'Hit & Blow') },
    { id: 'vanished', original: true, cat: 'deduce', store: ['aicoding-vanished'], href: 'deduction/vanished/', color: '#2b3142', alpha: true, released: '2026-12-08', tags: ['ai', 'mobile'], total: {},   /* (2026-12-08: 博物館の所蔵品の盗難事件を推理する手札消去の推理ゲーム。2D専用の新作、3Dは飾り盤。claude/vanished-spec.md) */
      name: N("消えた所蔵品", "The Missing Exhibit", "消失的馆藏", "사라진 소장품", "La pieza desaparecida", "La pièce disparue", "A peça desaparecida", "Das verschwundene Exponat", "गायब प्रदर्शनी", "القطعة المفقودة", "Пропавший экспонат", "消失的館藏", "Koleksi yang Hilang", "Kayıp Eser") },
    { id: 'hitofude', cat: 'puzzle', store: ['aicoding-hitofude'], href: 'puzzle/hitofude/', color: '#45b83f', released: '2026-12-01', official: '2026-12-03', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 1680 },   /* (2026-12-01: 一筆書きパズル。大百科のパズル枠に単独で置く新作、2D専用（3Dビューは飾りの盤）。claude/hitofude-spec.md) */
      name: N('ひとふでライン', 'One Stroke Line', '一笔画连线', '한붓그리기 라인', 'Línea de un trazo', 'Ligne d’un seul trait', 'Linha de um traço', 'Linie in einem Zug', 'एक लकीर', 'بخطٍّ واحد', 'Линия одним росчерком', '一筆畫連線', 'Garis Satu Goresan', 'Tek Çizgi') },
    { id: 'slither', cat: 'puzzle', store: ['aicoding-slither'], href: 'puzzle/slither/', color: '#3fb8c8', released: '2026-12-04', official: '2026-12-08', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 705 },   /* (2026-12-04: スリザーリンク型のループパズル。名前は仮（商標の確認：claude/slither-spec.md）。大百科のパズル枠に単独で置く新作、2D専用。claude/slither-spec.md) */
      name: N('すうじループ', 'Number Loop', '数字环', '숫자 루프', 'Lazo de números', 'Boucle de chiffres', 'Laço de números', 'Zahlenschleife', 'अंक घेरा', 'حلقة الأرقام', 'Числовая петля', '數字環', 'Lingkar Angka', 'Sayı Döngüsü') },
    { id: 'mines', original: true, cat: 'puzzle', store: ['aicoding-mines'], href: 'puzzle/mines/', color: '#7a9a5a', released: '2026-12-04', official: '2026-12-08', tags: ['daily', 'puzzles', 'lessons', 'variants', 'netrank', 'mobile'], total: { pz: 1350, ls: 8 },   /* (2026-12-04: 推理だけで解けるマインスイーパ型パズル。パズル枠に単独で置く2D専用の新作。claude/mines-spec.md) */
      name: N('はちみつスイーパー', 'Honeycomb Sweeper', '蜂蜜扫雷', '벌집 지뢰찾기', 'Buscaabejas', 'Démineur des ruches', 'Caça-Abelhas', 'Wabensucher', 'शहद स्वीपर', 'كاسحة العسل', 'Медовый сапёр', '蜂蜜踩地雷', 'Penyapu Madu', 'Bal Peteği') },
    { id: 'cube4', cat: 'puzzle', store: ['aicoding-cube4'], href: 'atlas/#games/cube4', only3d: true, color: '#6a2c91', alpha: true, released: '2026-11-30', tags: ['classic', 'ai', 'rated', 'daily', 'lessons', 'puzzles', 'mobile'], total: { pz: 180, ls: 8 },   /* (3D専用 2026-11-30: 4×4×4 の立体四目並べ。「Qubic」は商標なので一般名) */
      name: N('立体四目並べ', '3D Four in a Row', '立体四子棋', '입체 사목', 'Cuatro en línea 3D', 'Quatre en ligne 3D', 'Quatro em linha 3D', 'Vier in einer Reihe 3D', '3D चार की कतार', 'أربعة في صف ثلاثية الأبعاد', 'Четыре в ряд 3D', '立體四子棋', 'Empat Berjajar 3D', '3B Dörtlü Dizi') },
    { id: 'blackhole', cat: 'deduce', store: ['aicoding-blackhole'], href: 'puzzle/blackhole/', color: '#4a3f8c', released: '2026-12-08', official: '2026-12-09', tags: ['daily', 'puzzles', 'netrank', 'mobile'], total: { pz: 600 },   /* (2026-12-08: 縁から光を送り、出かたで隠れたブラックホールを当てる光線探査の推理パズル。大百科のパズル枠に単独で置く新作、2D専用。claude/blackhole-spec.md) */
      name: N('ヴォイドスコープ', 'Voidscope', '虚空镜', '보이드스코프', 'Voidscope', 'Voidscope', 'Voidscope', 'Voidscope', 'वॉइडस्कोप', 'فويدسكوب', 'Войдскоп', '虛空鏡', 'Voidscope', 'Voidscope') },
    { id: 'neonmirror', cat: 'deduce', store: ['aicoding-neonmirror'], href: 'puzzle/neonmirror/', color: '#a3248f', released: '2026-12-08', official: '2026-12-09', tags: ['daily', 'puzzles', 'netrank', 'mobile'], total: { pz: 720 },   /* (2026-12-08: ヴォイドスコープの派生。縁からネオンのレーザーを撃ち、隠れた鏡・ブロック・ハーフミラー・色の鏡の位置と向きを当てる推理パズル。大百科のパズル枠に単独で置く新作、2D専用。claude/neonmirror-spec.md) */
      name: N('プリズマティカ', 'Prismatica', '棱镜光境', '프리즈마티카', 'Prismatica', 'Prismatica', 'Prismatica', 'Prismatica', 'प्रिज़्मैटिका', 'بريزماتيكا', 'Призматика', '稜鏡光境', 'Prismatica', 'Prismatica') },
    { id: 'hashi', cat: 'puzzle', store: ['aicoding-hashi'], href: 'puzzle/hashi/', color: '#2b97a0', released: '2026-12-04', official: '2026-12-08', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 1200 },   /* (2026-12-04: 島と島を橋でつなぐ論理パズル。大百科のパズル枠に単独で置く新作、2D専用。claude/hashi-spec.md) */
      name: N('橋をかけろ', 'Island Bridges', '岛屿连桥', '섬 다리 잇기', 'Puentes entre islas', 'Ponts des îles', 'Pontes entre ilhas', 'Inselbrücken', 'द्वीपों के पुल', 'جسور الجزر', 'Мосты островов', '島嶼連橋', 'Jembatan Pulau', 'Ada Köprüleri') },
    { id: 'zeroone', original: true, cat: 'puzzle', store: ['aicoding-zeroone'], href: 'puzzle/zeroone/', color: '#2f9c8a', alpha: true, released: '2026-12-11', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-11: マスに0と1を置くバイナリパズル。3つ並べない・行と列は半分ずつ・同じ並びの列は作らない。大百科のパズル枠に単独で置く新作、2D専用。claude/zeroone-spec.md) */
      name: N('ビットパネル', 'Bit Panel', '比特面板', '비트 패널', 'Panel de Bits', 'Panneau de bits', 'Painel de Bits', 'Bit-Panel', 'बिट पैनल', 'لوحة البتات', 'Бит-панель', '位元面板', 'Panel Bit', 'Bit Paneli') },
    { id: 'quilt', cat: 'puzzle', store: ['aicoding-quilt'], href: 'puzzle/quilt/', color: '#c98712', released: '2026-12-11', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-11: 行・列・布に★を置き、★どうしが接しない論理パズル（スターバトル系）。パズル枠の新作、2D専用。claude/quilt-spec.md) */
      name: N('ほしぞらパッチワーク', 'Starry Patchwork', '星空拼布', '별하늘 패치워크', 'Patchwork estrellado', 'Patchwork étoilé', 'Patchwork estrelado', 'Sternenhimmel-Patchwork', 'तारों भरा पैचवर्क', 'باتشورك سماء النجوم', 'Звёздный пэчворк', '星空拼布', 'Patchwork Langit Bintang', 'Yıldızlı Patchwork') },
    { id: 'gallery', cat: 'puzzle', store: ['aicoding-gallery'], href: 'puzzle/gallery/', color: '#d9822b', alpha: true, released: '2026-12-11', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-11: 床をすべて照らすようにあかりを置く論理パズル（美術館）。パズル枠の新作、2D専用。claude/gallery-spec.md) */
      name: N('ともしびギャラリー', 'Lamplight Gallery', '灯火画廊', '등불 갤러리', 'Galería de faroles', 'Galerie aux lanternes', 'Galeria de lampiões', 'Laternengalerie', 'लालटेन गैलरी', 'معرض الفوانيس', 'Галерея фонарей', '燈火畫廊', 'Galeri Lentera', 'Fener Galerisi') },
    { id: 'pearl', cat: 'puzzle', store: ['aicoding-pearl'], href: 'puzzle/pearl/', color: '#a8545f', alpha: true, released: '2026-12-11', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-11: 白と黒の真珠のきまりを守って1本の輪を描く論理パズル（ましゅ型、名前は独自）。2D専用。claude/pearl-spec.md) */
      name: N('パールめぐり', 'Pearl Circuit', '珍珠环游', '진주 한 바퀴', 'Ronda de perlas', 'La ronde des perles', 'Ciranda de pérolas', 'Perlenrunde', 'मोतियों का घेरा', 'طوق اللؤلؤ', 'Жемчужный круг', '珍珠環遊', 'Lingkar Mutiara', 'İnci Halkası') },
    { id: 'potion', cat: 'puzzle', store: ['aicoding-potion'], href: 'puzzle/potion/', color: '#a05cc9', alpha: true, released: '2026-12-20', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-20: 色の薬をびんからびんへそそいで1本1色にそろえるパズル（ウォーターソート型、名前と見た目は独自）。最短手数で★3。2D専用。claude/potion-spec.md) */
      name: N('まぜまぜポーション', 'Potion Mix-Up', '混混药水', '뒤죽박죽 포션', 'Pociones revueltas', 'Potions en pagaille', 'Poções misturadas', 'Trank-Wirrwarr', 'मिली-जुली औषधियाँ', 'جرعات مختلطة', 'Перепутанные зелья', '混混藥水', 'Ramuan Campur Aduk', 'Karışık İksirler') },
    { id: 'hotaru', cat: 'puzzle', store: ['aicoding-hotaru'], href: 'puzzle/hotaru/', color: '#b8c43a', alpha: true, released: '2026-12-20', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-20: 葉っぱをタップするとほたるの光が十字に入れかわり、全部消せばクリアのパズル（ライツアウト型、名前は独自）。2D専用。claude/hotaru-spec.md) */
      name: N('ほたるのよる', 'Firefly Night', '萤火之夜', '반딧불이의 밤', 'Noche de luciérnagas', 'Nuit des lucioles', 'Noite de vaga-lumes', 'Glühwürmchennacht', 'जुगनुओं की रात', 'ليلة اليراعات', 'Ночь светлячков', '螢火之夜', 'Malam Kunang-Kunang', 'Ateş Böceği Gecesi') },
    { id: 'sumcross', cat: 'puzzle', store: ['aicoding-sumcross'], href: 'puzzle/sumcross/', color: '#d0543d', alpha: true, released: '2026-12-11', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2020 },   /* (2026-12-11: たて・よこの合計に合うよう1〜9をうめる論理パズル（カックロ型、名前は独自）。2D専用。claude/sumcross-spec.md) */
      name: N('サムクロス', 'Sum Cross', '加总十字', '합계 크로스', 'Sumas cruzadas', 'Sum Cross', 'Soma Cruzada', 'Summenkreuz', 'जोड़ क्रॉस', 'تقاطع المجاميع', 'Sum Cross', '加總十字', 'Sum Cross', 'Sum Cross') },
    { id: 'camp', cat: 'puzzle', store: ['aicoding-camp'], href: 'puzzle/camp/', color: '#4e8a3a', alpha: true, released: '2026-12-20', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-20: どの木のとなりにもテントを1つ張り、行・列の数とテントどうしが接しないきまりを守る論理パズル（テンツ型、名前は独自）。2D専用。claude/camp-spec.md) */
      name: N('もりのキャンプ場', 'Forest Campsite', '森林露营地', '숲속 캠핑장', 'Campamento del bosque', 'Camping de la forêt', 'Acampamento da floresta', 'Waldcampingplatz', 'जंगल का कैंप', 'مخيّم الغابة', 'Лесной кемпинг', '森林露營地', 'Perkemahan Hutan', 'Orman Kampı') },
    { id: 'floe', original: true, cat: 'puzzle', store: ['aicoding-floe'], href: 'puzzle/floe/', color: '#3f9ccb', alpha: true, released: '2026-12-20', tags: ['daily', 'puzzles', 'variants', 'netrank', 'mobile'], total: { pz: 2000 },   /* (2026-12-20: 凍った池で魚の木箱を押し、止まるまですべる荷物で氷の穴をぜんぶふさぐオリジナルの押しパズル。2D専用。claude/floe-spec.md) */
      name: N('ペンギンすべり', 'Penguin Glide', '企鹅滑滑', '펭귄 미끄럼', 'Pingüino patinador', 'La glissade du manchot', 'Pinguim deslizante', 'Pinguin-Rutschpartie', 'फिसलता पेंगुइन', 'البطريق المنزلق', 'Пингвин на льду', '企鵝滑滑', 'Pinguin Meluncur', 'Kaygan Penguen') },
    { id: 'nobiru', original: true, cat: 'puzzle', store: ['aicoding-nobiru'], href: 'puzzle/nobiru/', color: '#f39a5a', released: '2026-12-04', official: '2026-12-08', tags: ['daily', 'puzzles', 'netrank', 'mobile'], total: { pz: 780 },   /* (2026-12-04: のびるキャラで床をひと筆でうめるパズル。2026-12-05 チンアナゴのアナゴンが水族館の砂地をうめる「にょろろんアナゴン」に。大百科のパズル枠に単独で置く新作、2D専用。claude/nobiru-spec.md) */
      name: N('にょろろんアナゴン', 'Nyororon Anagon', '扭扭阿纳贡', '뇨로롱 아나곤', 'Nyororon Anagon', 'Nyororon Anagon', 'Nyororon Anagon', 'Nyororon Anagon', 'न्योरोरोन आनागोन', 'نيورورون أناغون', 'Нёророн Анагон', '扭扭阿納貢', 'Nyororon Anagon', 'Nyororon Anagon') },   /* (2026-12-05 renamed from のびのびニャロロン: a garden eel instead of a stretching cat) */
    { id: 'mathcross', cat: 'puzzle', store: ['aicoding-mathcross'], href: 'puzzle/mathcross/', color: '#5b6abf', released: '2026-12-01', official: '2026-12-03', tags: ['daily', 'puzzles', 'netrank', 'mobile'], total: { pz: 1280 },   /* (2026-12-02: 800 stages + 480 variants; 2026-12-01: 計算クロスワード。2D専用のパズル系ページ、ランキングはまいにち数独の Firebase。claude/mathcross-spec.md) */
      name: N('さんすうクロス', 'Math Crossword', '数学填字', '수학 크로스워드', 'Crucigrama matemático', 'Calculs croisés', 'Cruzadinha matemática', 'Rechenrätsel', 'गणित क्रॉसवर्ड', 'الكلمات المتقاطعة الرياضية', 'Математический кроссворд', '數學填字', 'TTS Matematika', 'İşlem Bulmacası') },   /* (names 2026-12-01 v2: each language's usual name for the genre) */
    { id: 'checkers', cat: 'chess', store: ['aicoding-checkers', 'checkers-online-name'], href: 'board/checkers/', color: '#8e2a3c', released: '2026-10-21', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 500, ls: 13 },
      name: N('チェッカー', 'Checkers', '跳棋（国际跳棋·英式）', '체커', 'Damas', 'Dames anglaises', 'Damas', 'Dame', 'चेकर्स', 'الداما', 'Шашки', '西洋跳棋（英式）', 'Dam', 'Dama') },
    { id: 'ugolki', cat: 'chess', store: ['aicoding-ugolki', 'ugolki-online-name'], href: 'board/ugolki/', color: '#1d3f9a', released: '2026-11-04', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 144, ls: 11 },
      name: N("ウゴルキ", "Ugolki", "角棋", "우골키", "Ugolki", "Ougolki", "Ugolki", "Ugolki", "उगोल्की", "أوغولكي", "Уголки", "角棋", "Ugolki", "Ugolki") },
    { id: 'diamond', cat: 'chess', also: ['race'], store: ['aicoding-diamond'], href: 'board/diamond/', color: '#3a2f86', alpha: true, released: '2026-11-30', tags: ['classic', 'ai', 'rated', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 158, ls: 8 },
      name: N('ダイヤモンドゲーム', 'Chinese Checkers', '跳棋', '다이아몬드 게임', 'Damas chinas', 'Dames chinoises', 'Damas chinesas', 'Sternhalma', 'चाइनीज़ चेकर्स', 'الداما الصينية', 'Китайские шашки', '跳棋', 'Dam Cina', 'Çin Daması') },
    { id: 'chaturaji', cat: 'hist', also: ['chess'], store: ['aicoding-chaturaji'], href: 'board/chaturaji/', color: '#7a2453', alpha: true, released: '2026-12-04', tags: ['historical', 'ai', 'rated', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 160, ls: 10 },   /* (2026-12-04: 4人制チャトランガ。アル＝ビールーニーの記述、claude/chaturaji-spec.md) */
      name: N('チャトラジ', 'Chaturaji', '四人恰图兰卡', '차투라지', 'Chaturaji', 'Chaturaji', 'Chaturaji', 'Chaturaji', 'चतुराजी', 'تشاتوراجي', 'Чатураджи', '四人恰圖蘭卡', 'Chaturaji', 'Çaturaci') },
    { id: 'fanorona', cat: 'chess', store: ['aicoding-fanorona'], href: 'board/fanorona/', color: '#b5743a', released: '2026-11-01', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 200, ls: 12 },
      name: N("ファノロナ", "Fanorona", "法诺罗纳", "파노로나", "Fanorona", "Fanorona", "Fanorona", "Fanorona", "फ़ानोरोना", "فانورونا", "Фанорона", "法諾羅納", "Fanorona", "Fanorona") },
    { id: 'alquerque', cat: 'chess', store: ['aicoding-alquerque'], href: 'board/alquerque/', color: '#9a2a24', released: '2026-11-01', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 240, ls: 11 },
      name: N("アルケルケ", "Alquerque", "阿尔凯尔凯", "알케르케", "Alquerque", "Alquerque", "Alquerque", "Alquerque", "अलकेरके", "القِرْقة", "Алькерк", "阿爾凱爾凱", "Alquerque", "Alquerque") },
    { id: 'konane', cat: 'hist', also: ['chess'], store: ['aicoding-konane', 'konane-online-name'], href: 'board/konane/', color: '#0f8a7e', released: '2026-11-06', tags: ['historical', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 226, ls: 9 },
      name: N("コナネ", "Kōnane", "科纳内", "코나네", "Kōnane", "Kōnane", "Kōnane", "Kōnane", "कोनाने", "كونانيه", "Конане", "科納內", "Kōnane", "Kōnane") },
    { id: 'agon', cat: 'chess', store: ['aicoding-agon', 'agon-online-name'], href: 'board/agon/', color: '#6c1a1c', released: '2026-11-04', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 152, ls: 12 },
      name: N("アゴン", "Agon", "阿贡棋", "아곤", "Agon", "Agon", "Agon", "Agon", "अगोन", "أغون", "Агон", "阿貢棋", "Agon", "Agon") },
    { id: 'xiangqi', cat: 'chess', store: ['aicoding-xiangqi', 'xiangqi-online-name'], href: 'board/xiangqi/', color: '#c0392b', released: '2026-10-25', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 543, ls: 16 },
      name: N('シャンチー（中国象棋）', 'Xiangqi', '中国象棋', '샹치(중국 장기)', 'Xiangqi (ajedrez chino)', 'Xiangqi (échecs chinois)', 'Xiangqi (xadrez chinês)', 'Xiangqi (Chinesisches Schach)', 'शियांगची (चीनी शतरंज)', 'شيانغ تشي (الشطرنج الصيني)', 'Сянци (китайские шахматы)', '象棋', 'Xiangqi (catur Tiongkok)', 'Xiangqi (Çin satrancı)') },
    { id: 'janggi', cat: 'chess', store: ['aicoding-janggi', 'janggi-online-name'], href: 'board/janggi/', color: '#4aa58f', beta: true, released: '2026-11-07', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'mobile'], total: { pz: 289, ls: 15 },
      name: N('チャンギ（韓国将棋）', 'Janggi', '韩国将棋', '장기', 'Janggi (ajedrez coreano)', 'Janggi (échecs coréens)', 'Janggi (xadrez coreano)', 'Janggi (Koreanisches Schach)', 'जांग्गी (कोरियाई शतरंज)', 'جانغي (الشطرنج الكوري)', 'Чанги (корейские шахматы)', '韓國將棋', 'Janggi (catur Korea)', 'Janggi (Kore satrancı)') },
    { id: 'tafl', cat: 'chess', store: ['aicoding-tafl', 'tafl-online-name'], href: 'board/tafl/', color: '#3f6f8f', released: '2026-10-25', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 390, ls: 16 },
      name: N('ネファタフル', 'Hnefatafl', '维京棋（Hnefatafl）', '흐네파타플', 'Hnefatafl', 'Hnefatafl', 'Hnefatafl', 'Hnefatafl', 'ह्नेफ़ाटाफ़ल', 'هنفتافل', 'Хнефатафл', '維京棋（Hnefatafl）', 'Hnefatafl', 'Hnefatafl') },
    { id: 'amazons', cat: 'line', also: ['chess'], store: ['aicoding-amazons', 'amazons-online-name'], href: 'board/amazons/', color: '#3f8a5c', released: '2026-11-10', official: '2026-11-11', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'mobile'], total: { pz: 163, ls: 8 },
      name: N("アマゾンズ", "Amazons", "亚马逊棋", "아마존스", "Amazons", "Amazons", "Amazons", "Amazons", "अमेज़न्स", "الأمازونات", "Амазонки", "亞馬遜棋", "Amazons", "Amazons") },
    { id: 'breakthrough', cat: 'line', also: ['chess'], store: ['aicoding-breakthrough', 'breakthrough-online-name'], href: 'board/breakthrough/', color: '#c25f37', alpha: true, released: '2026-11-28', tags: ['classic', 'ai', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 206, ls: 8 },
      name: N("ブレイクスルー", "Breakthrough", "突破棋", "브레이크스루", "Breakthrough", "Breakthrough", "Breakthrough", "Breakthrough", "ब्रेकथ्रू", "الاختراق", "Прорыв", "突破棋", "Breakthrough", "Breakthrough") },
    { id: 'go', cat: 'line', store: ['aicoding-go', 'go-online-name'], href: 'board/go/', color: '#b8893f', released: '2026-10-22', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 500, ls: 21 },
      name: N('囲碁', 'Go', '围棋', '바둑', 'Go', 'Go', 'Go', 'Go', 'गो', 'غو', 'Го', '圍棋', 'Go', 'Go') },
    { id: 'gomoku', cat: 'line', store: ['aicoding-gomoku', 'gomoku-online-name'], href: 'board/gomoku/', color: '#c48a4a', released: '2026-10-19', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 500, ls: 12 },
      name: N('五目並べ・連珠', 'Gomoku & Renju', '五子棋・连珠', '오목・렌주', 'Gomoku y Renju', 'Gomoku et Renju', 'Gomoku e Renju', 'Gomoku & Renju', 'गोमोकु और रेंजू', 'غوموكو ورينجو', 'Гомоку и рэндзю', '五子棋・連珠', 'Gomoku & Renju', 'Gomoku ve Renju') },
    { id: 'dots', cat: 'paper', store: ['dots-puzzles-', 'dots-lessons-', 'dots-openings-', 'dots-daily-', 'dots-rated-v1', 'dots-rules-', 'dots-online-name'], href: 'board/dots/', color: '#4cc3ff', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 450, ls: 15 },
      name: N('ドット・アンド・ボックス', 'Dots and Boxes', '点格棋', '도트 앤 박스', 'Puntos y cajas', 'Pipopipette', 'Pontinhos', 'Käsekästchen', 'डॉट्स एंड बॉक्सेज़', 'النقاط والمربعات', 'Точки и квадраты', '點格棋', 'Titik dan Kotak', 'Noktalar ve Kutular') },
    { id: 'connect4', cat: 'line', store: ['aicoding-connect4-v2', 'c4-rated-v1', 'connect4-online-name'], href: 'board/connect4/', color: '#ff6b6b', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'mobile'], total: { pz: 306, ls: 23 },
      name: N('コネクトフォー', 'Connect Four', '四子棋', '커넥트 포', 'Conecta 4', 'Puissance 4', 'Lig 4', 'Vier gewinnt', 'कनेक्ट फ़ोर', 'أربعة في صف', 'Четыре в ряд', '四子棋', 'Connect Four', 'Dört Bağla') },
    { id: 'uttt', cat: 'paper', also: ['line'], store: ['aicoding-uttt', 'uttt-online-name'], href: 'board/uttt/', color: '#ff9a76', alpha: true, released: '2026-11-28', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 150, ls: 8 },
      name: N("アルティメット三目並べ", "Ultimate Tic-Tac-Toe", "终极井字棋", "얼티밋 틱택토", "Tres en raya definitivo", "Morpion ultime", "Jogo da velha supremo", "Ultimate Tic-Tac-Toe", "अल्टीमेट टिक-टैक-टो", "إكس أو المطلقة", "Ультимативные крестики-нолики", "終極井字棋", "Ultimate Tic-Tac-Toe", "Ultimate Tic-Tac-Toe") },
    { id: 'mancala', cat: 'race', store: ['aicoding-mancala-v1', 'mancala-online-name'], href: 'board/mancala/', color: '#b98663', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 500, ls: 29 },
      name: N('マンカラ', 'Mancala', '播棋', '만칼라', 'Mancala', 'Mancala', 'Mancala', 'Mancala', 'मंकाला', 'مانكالا', 'Манкала', '播棋（Mancala）', 'Mancala (congklak)', 'Mangala') },
    { id: 'backgammon', cat: 'race', store: ['aicoding-backgammon-v2', 'backgammon-online-name'], href: 'board/backgammon/', color: '#a17cff', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'mobile'], total: { pz: 500, ls: 23 },
      name: N('バックギャモン', 'Backgammon', '西洋双陆棋', '백개먼', 'Backgammon', 'Backgammon', 'Gamão', 'Backgammon', 'बैकगैमन', 'طاولة الزهر', 'Нарды', '西洋雙陸棋', 'Backgammon', 'Tavla') },
    { id: 'ur', cat: 'hist', also: ['race'], store: ['aicoding-ur', 'ur-online-name'], href: 'board/ur/', color: '#2a3f9e', released: '2026-11-04', tags: ['historical', 'ai', 'online', 'rated', 'variants', 'mobile'], total: {},
      name: N('ウル王朝のゲーム', 'The Royal Game of Ur', '乌尔王族局戏', '우르 왕실 게임', 'El Juego Real de Ur', 'Le Jeu royal d’Ur', 'O Jogo Real de Ur', 'Das Königliche Spiel von Ur', 'उर का शाही खेल', 'لعبة أور الملكية', 'Царская игра Ура', '烏爾王族局戲', 'Permainan Kerajaan Ur', 'Ur Kraliyet Oyunu') },
    { id: 'senet', cat: 'hist', also: ['race'], store: ['aicoding-senet', 'senet-online-name'], href: 'board/senet/', color: '#8c9a2e', released: '2026-11-07', tags: ['historical', 'ai', 'online', 'rated', 'variants', 'mobile'], total: {},
      name: N('セネト', 'Senet', '塞尼特', '세네트', 'Senet', 'Senet', 'Senet', 'Senet', 'सेनेट', 'سينيت', 'Сенет', '塞尼特', 'Senet', 'Senet') },
    { id: 'latrunculi', cat: 'hist', also: ['chess'], store: ['aicoding-latrunculi', 'latrunculi-online-name'], href: 'board/latrunculi/', color: '#857055', released: '2026-11-16', official: '2026-11-19', tags: ['historical', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 250, ls: 7 },
      name: N("ルドゥス・ラトルンクロルム", "Ludus Latrunculorum", "罗马兵棋", "루두스 라트룬쿨로룸", "Ludus latrunculorum", "Ludus latrunculorum", "Ludus latrunculorum", "Ludus latrunculorum", "लूडुस लात्रुंकुलोरुम", "لودوس لاترونكولوروم", "Латрункули", "羅馬兵棋", "Ludus Latrunculorum", "Ludus Latrunculorum") },
    { id: 'foxgeese', cat: 'hist', also: ['chess'], store: ['aicoding-foxgeese', 'foxgeese-online-name'], href: 'board/foxgeese/', color: '#5d6a1f', released: '2026-11-16', official: '2026-11-19', tags: ['historical', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 250, ls: 6 },
      name: N("狐とガチョウ", "Fox and Geese", "狐狸与鹅", "여우와 거위", "El zorro y las ocas", "Le renard et les oies", "A raposa e os gansos", "Fuchs und Gänse", "लोमड़ी और कलहंस", "الثعلب والإوز", "Лиса и гуси", "狐狸與鵝", "Rubah dan Angsa", "Tilki ve Kazlar") },
    { id: 'patolli', cat: 'hist', also: ['race'], store: ['aicoding-patolli', 'patolli-online-name'], href: 'board/patolli/', color: '#12a4b8', alpha: true, released: '2026-11-16', tags: ['historical', 'ai', 'rated', 'variants', 'mobile'], total: {},
      name: N("パトリ", "Patolli", "帕托利", "파톨리", "Patolli", "Patolli", "Patolli", "Patolli", "पटोली", "باتولي", "Патолли", "帕托利", "Patolli", "Patolli") },
    { id: 'domino', cat: 'card', store: ['aicoding-domino'], href: 'card/domino/', color: '#3b3346', alpha: true, released: '2026-11-30', tags: ['classic', 'ai', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 260, ls: 12 },   /* (2026-11-30: ドロー・ブロック・オールファイブ・ペア戦。大百科の3D卓が本体、2D版あり。claude/domino-spec.md) */
      name: N('ドミノ', 'Dominoes', '多米诺骨牌', '도미노', 'Dominó', 'Dominos', 'Dominó', 'Domino', 'डोमिनोज़', 'الدومينو', 'Домино', '多米諾骨牌', 'Domino', 'Domino') },
    { id: 'ludo', cat: 'race', also: ['hist'], store: ['aicoding-ludo', 'ludo-online-name'], href: 'board/ludo/', color: '#d9473b', released: '2026-11-08', official: '2026-11-09', tags: ['classic', 'ai', 'online', 'rated', 'variants', 'mobile'], total: {},
      name: N('ルドー・パチーシ', 'Ludo & Pachisi', '鲁多与帕棋西', '루도 & 파치시', 'Ludo y Pachisi', 'Ludo et Pachisi', 'Ludo e Pachisi', 'Ludo & Pachisi', 'लूडो और पचीसी', 'لودو وباتشيسي', 'Лудо и Пачиси', '魯多與帕奇西', 'Ludo & Pachisi', 'Ludo ve Pachisi') },
    { id: 'carrom', cat: 'action', store: ['aicoding-carrom'], href: 'atlas/#games/carrom', only3d: true, color: '#c23a7a', released: '2026-11-09', tags: ['classic', 'ai', 'mobile'], total: {},
      name: N('キャロム', 'Carrom', '克朗棋', '캐롬', 'Carrom', 'Carrom', 'Carrom', 'Carrom', 'कैरम', 'كيرم', 'Карром', '克朗棋', 'Karambol', 'Carrom') },
    { id: 'crokinole', cat: 'action', store: ['aicoding-crokinole'], href: 'atlas/#games/crokinole', only3d: true, color: '#b8742a', released: '2026-11-09', tags: ['classic', 'ai', 'mobile'], total: {},
      name: N('クロキノール', 'Crokinole', '克罗基诺', '크로키놀', 'Crokinole', 'Crokinole', 'Crokinole', 'Crokinole', 'क्रोकिनोल', 'كروكينول', 'Крокинол', '克羅基諾', 'Crokinole', 'Crokinole') },
    { id: 'golf', original: true, cat: 'action', store: ['aicoding-golf-stages'], href: 'atlas/#games/golf', only3d: true, color: '#1f9d2f', released: '2026-12-04', official: '2026-12-07', tags: ['ai', 'rated', 'variants', 'mobile'], total: { pz: 162 }, pzName: N('コース', 'Courses', '球场挑战', '코스 도전', 'Recorridos', 'Parcours', 'Percursos', 'Platzrunden', 'कोर्स', 'الملاعب', 'Поля', '球場挑戰', 'Lapangan', 'Sahalar'),   /* (pzName 2026-12-04 ユーザー：ステージがパズル扱いの表記 → コース) */   /* (3D専用 2026-12-04: ヘックスタイルのフリックリンクス、6コース×9ホール) */
      name: N('フリックリンクス', 'Flick Links', '弹指林克斯', '플릭 링크스', 'Flick Links', 'Flick Links', 'Flick Links', 'Flick Links', 'फ़्लिक लिंक्स', 'فليك لينكس', 'Флик-Линкс', '彈指林克斯', 'Flick Links', 'Flick Links') },
    { id: 'icereversi', original: true, cat: 'action', also: ['line'], store: ['aicoding-icereversi'], href: 'atlas/#games/icereversi', only3d: true, color: '#2f86c8', released: '2026-12-08', official: '2026-12-16', tags: ['ai', 'mobile'], total: {},   /* (3D専用 2026-12-08: リバーシとおはじきを合わせたカーリングリバーシ。開発室のPRE（プレアルファ）、2D版 board/icereversi/ は試作。claude/icereversi-spec.md) */
      name: N('カーリングリバーシ', 'Curling Reversi', '冰壶黑白棋', '컬링 리버시', 'Reversi Curling', 'Reversi Curling', 'Reversi Curling', 'Curling-Reversi', 'कर्लिंग रिवर्सी', 'ريفرسي الكيرلنغ', 'Кёрлинг-реверси', '冰壺黑白棋', 'Reversi Curling', 'Körling Reversi') },
    { id: 'molereversi', original: true, cat: 'action', also: ['line'], store: ['aicoding-molereversi'], href: 'atlas/#games/molereversi', only3d: true, color: '#c2834a', beta: true, released: '2026-12-10', tags: ['ai', 'mobile'], total: {},   /* (3D専用 2026-12-10: 手番のないリバーシ。打てるマスの穴からモグラが出て、先に叩いた人がそこに打つ。1手リードで相手が打つか1秒までカギ。claude/molereversi-spec.md) */
      name: N('モグラたたきリバーシ', 'Whack-a-Mole Reversi', '打地鼠黑白棋', '두더지 잡기 리버시', 'Reversi Machacatopos', 'Reversi Tape-Taupe', 'Reversi Acerte a Toupeira', 'Hau-den-Maulwurf-Reversi', 'छछूंदर मार रिवर्सी', 'ريفرسي اضرب الخُلد', 'Реверси «Прибей крота»', '打地鼠黑白棋', 'Reversi Pukul Tikus Tanah', 'Köstebek Vurmaca Reversi') },
    { id: 'hockey', cat: 'action', store: ['aicoding-hockey'], href: 'atlas/#games/hockey', only3d: true, color: '#2f6fd0', released: '2026-11-09', official: '2026-11-10', tags: ['ai', 'mobile'], total: {},
      name: N('テーブルホッケー', 'Table Hockey', '桌上冰球', '테이블 하키', 'Hockey de mesa', 'Hockey de table', 'Hóquei de mesa', 'Tischhockey', 'टेबल हॉकी', 'هوكي الطاولة', 'Настольный хоккей', '桌上冰球', 'Hoki meja', 'Masa hokeyi') },
    { id: 'botao', cat: 'action', store: ['aicoding-botao'], href: 'atlas/#games/botao', only3d: true, color: '#5f9e1a', released: '2026-11-17', tags: ['classic', 'ai', 'mobile'], total: {},
      name: N('フチボウ・ジ・ボタン', 'Futebol de Botão', '纽扣足球', '푸치보우 지 보탕', 'Fútbol de botones', 'Football de boutons', 'Futebol de botão', 'Knopffußball', 'बटन फ़ुटबॉल', 'كرة القدم بالأزرار', 'Пуговичный футбол', '鈕扣足球', 'Sepak bola kancing', 'Düğme futbolu') },
    { id: 'morris', cat: 'line', store: ['aicoding-morris', 'morris-online-name'], href: 'board/morris/', color: '#7552e0', released: '2026-10-18', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 1781, ls: 41 },
      name: N('ナイン・メンズ・モリス', "Nine Men's Morris", '九子棋', '나인 멘스 모리스', 'Molino', 'Jeu du moulin', 'Trilha', 'Mühle', 'नाइन मेन्स मोरिस', 'الطاحونة', 'Мельница', '九子棋', 'Nine Men\'s Morris', 'Dokuz Taş') },
    { id: 'hex', cat: 'line', store: ['aicoding-hex', 'hex-online-name'], href: 'board/hex/', color: '#4f86e8', released: '2026-10-25', tags: ['classic', 'ai', 'online', 'rated', 'daily', 'lessons', 'puzzles', 'openings', 'variants', 'mobile'], total: { pz: 403, ls: 13 },
      name: N('ヘックス', 'Hex', '六贯棋', '헥스', 'Hex', 'Hex', 'Hex', 'Hex', 'हेक्स', 'هيكس', 'Гекс', '六貫棋', 'Hex', 'Hex') },
  ];
  GAMES.forEach(g => { g.icon = 'images/icons/' + (g.id === 'speedsudoku' ? 'speed-sudoku' : g.id) + '.svg' + (g.id === 'hanafuda' || g.id === 'hearts' || g.id === 'guandan' || g.id === 'golf' ? '?v=2' : ''); });   // (?v: the 2026-11-28 recolour)
  // cat: home-grid category chip — chess (shogi/chess-like) · line (line-up & territory) · race (dice race & sowing) · hist (historical: ancient games recreated) · puzzle
  const CATS = ['chess', 'line', 'paper', 'race', 'hist', 'action', 'puzzle', 'deduce', 'card'];   // (deduce 推理・数あて: ヒット＆ブロー, 2026-11-16)
  // sound effects on/off for every page of the series (localStorage 'atlas-sfx': '0' = off)
  const sfxOn = () => { try { return localStorage.getItem('atlas-sfx') !== '0'; } catch (e) { return true; } };
  // store: localStorage key prefixes that belong to the game. The shared account (shared/atlas-account.js)
  // syncs every key starting with one of them, plus each game's '-rules-seen' flag — so a new game only
  // has to list its prefixes here. Keys holding an in-progress game or device settings sync too (newest wins).

  /* ---------------- changelog (newest first) ---------------- */
  // The lines live in shared/atlas-updates.js (window.ATLAS_UPDATES, 2026-11-15): add new ones THERE, not here. Only the top page
  // and the portal load that file (before this one); on the game pages UPDATES is empty (they show no news or badges).
  // Read a line's text with updText(u, lang).
  const UPDATES = window.ATLAS_UPDATES || [];

  /* ---------------- common tag & badge rules ---------------- */
  // tag order = display order. c = colour, i = small icon (svg path d)
  const TAGS = {
    historical: { c: '#8a6a2e', i: 'M4 21h16M5 18h14M7 18v-8M12 18v-8M17 18v-8M4 10h16M12 3l8 5H4z' },
    classic:  { c: '#b5532f', i: 'M4 20h16M6 20v-3h12v3M8 17l1-6h6l1 6M8 11h8M12 4l2 3h-4zM12 7v4' },
    ai:       { c: '#7552e0', i: 'M12 3a4 4 0 0 1 4 4v1h1a3 3 0 0 1 0 6h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1 0-6h1V7a4 4 0 0 1 4-4z' },
    online:   { c: '#22aa74', i: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18' },
    rated:    { c: '#e09a00', i: 'M12 3l2.7 5.6l6.1.9l-4.4 4.3l1 6.1L12 17l-5.4 2.9l1-6.1l-4.4-4.3l6.1-.9z' },
    netrank:  { c: '#e09a00', i: 'M5 20V12M12 20V5M19 20v-9' },
    daily:    { c: '#ff6b6b', i: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
    lessons:  { c: '#2196e0', i: 'M3 6l9-3l9 3l-9 3zM7 8v6c3 2 7 2 10 0V8' },
    puzzles:  { c: '#e85a9f', i: 'M9 4h4v3a2 2 0 1 0 4 0V4h3v6h-3a2 2 0 1 0 0 4h3v6H4V4z' },
    openings: { c: '#8a5a3b', i: 'M4 5h7v14H4zM13 5h7v14h-7' },
    variants: { c: '#2b9fb3', i: 'M4 7h12l-3-3M20 17H8l3 3' },
    card:     { c: '#9a6b1f', i: 'M7 4h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM11.5 9l-2 3l2 3l2-3z' },
    mobile:   { c: '#4a5068', i: 'M8 3h8v18H8zM11 18h2' },
  };
  const DAY = 864e5;
  const ymd = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const daysSince = s => Math.floor((Date.parse(ymd(Date.now())) - Date.parse(s)) / DAY);
  // the portal's own 3D play is named after the place chosen for it (localStorage 'atlas-table', atlas/tables3d.js):
  // the changelog's ちゃぶ台 / chabudai become that place (ja) or a plain "table" (the other languages)
  const PLACE_JA = ['ちゃぶ台', '盤', 'ダイニング', 'フェルト卓', 'テラス', '書斎', '縁側', '山小屋', 'ゲーセン', 'スカイラウンジ', 'キャンプ場', '茶館', '和室'];
  const PLACE_W = { en: [/chabudai/g, 'table'], hi: [/चाबुदाई/g, 'मेज़'], zh: [/矮桌/g, '棋桌'], ko: [/밥상/g, '테이블'], 'zh-TW': [/矮桌/g, '棋桌'] };
  const placeK = () => { try { const k = +localStorage.getItem('atlas-table'); return k >= 1 && k <= 12 && k !== 8 ? k | 0 : 0; } catch (e) { return 0; } };
  function placeWord(s, l) {
    const k = placeK(); if (!k || !s) return s;
    if (l === 'ja') return s.replace(/ちゃぶ台の3D盤/g, k === 1 ? '3D盤' : PLACE_JA[k] + 'の3D盤').replace(/ちゃぶ台/g, PLACE_JA[k]);
    const w = PLACE_W[l]; return w ? s.replace(w[0], w[1]) : s;
  }
  const updText = (u, l) => placeWord(l === 'ja' ? u[2] : l === 'en' ? u[3] : (u[4] && u[4][l]) || u[3], l);
  const UPD_LAST = window.ATLAS_UPD_LAST || {};   // (games whose latest line is archived: shared/atlas-updates-archive.js, tools/news-archive.js 2026-11-17)
  // a line's games: its id, or a list of ids for a group line (one card for several games with the same news, 2026-12-11)
  const updIds = u => Array.isArray(u[1]) ? u[1].filter(x => x[0] !== '#') : [u[1]];   // (a group line may start with a '#label' for its card's name)
  const lastUpdate = id => (UPDATES.find(u => updIds(u).includes(id)) || [])[0] || UPD_LAST[id] || null;
  // Badges — at most 2, in this priority (common rules 2026-11-08, claude/game-conventions-addendum.md):
  //   ALPHA    g.alpha (alone, like BETA; new titles start as alpha from 2026-11-15, then beta, until the owner says)
  //   BETA     g.beta (alone: it takes the place of NEW, ORIGINAL and UPDATE)
  //   NEW      within NEW_DAYS (14) days of the official release (alone): g.official (the day ALPHA / BETA came off, 2026-11-19 user:
  //            NEW を正式版から数える) or else g.released
  //   ORIGINAL g.original (our own titles — ORIGINAL on the top page) once the NEW days are over
  //   UPDATE   the game's latest UPDATES line is an update, not the release, and is within UPDATE_DAYS (7) days.
  //            A line dated on or before g.released counts as the release, so no line needs a label.
  //   (no PREMIUM badge any more: nearly every title had it, so it told players nothing)
  const NEW_DAYS = 14, UPDATE_DAYS = 7;   // (2026-12-01: UPDATE 14 → 7 days, the user's pick: two weeks badged most of the list)
  const newFrom = g => g.official || g.released;
  const updatedOn = g => { const d = lastUpdate(g.id), r = newFrom(g); return d && (!r || d > r) ? d : null; };
  function badges(g) {
    if (g.alpha) return [g.alpha === 'pre' ? 'pre' : 'alpha'];   // (alpha: 'pre' — プレアルファ, the lab's PRE: カーリングリバーシ 2026-12-08)
    if (g.beta) return ['beta'];
    if (newFrom(g) && daysSince(newFrom(g)) <= NEW_DAYS) return ['new'];
    const out = [];
    if (g.original) out.push('original');   // an original title: NEW at first, then ORIGINAL (common rule 2026-11-08)
    const u = updatedOn(g); if (u && daysSince(u) <= UPDATE_DAYS) out.push('update');
    return out;
  }
  // badge labels: NEW, BETA and ORIGINAL read the same in every language; UPDATE is localized (14 languages)
  const BADGE_TEXT = {
    new: 'NEW', alpha: 'ALPHA', pre: 'PRE', beta: 'BETA', original: 'ORIGINAL',
    update: 'UPDATE',
  };
  const badgeText = (b, l) => { const t = BADGE_TEXT[b]; return !t ? '' : typeof t === 'string' ? t : t[l] || t.en; };
  // the news (portal updates row + phone ticker): one line per game/feature, newest first — except the lead (the first,
  // biggest slot) always goes to the newest NEW title (released within NEW_DAYS, BETA included) while there is one
  // (common rule 2026-11-08: NEWで一番大きく取り上げるのは新作タイトル)
  function news() {
    const seen = new Set(), ups = UPDATES.filter(u => !seen.has(String(u[1])) && seen.add(String(u[1])));
    let lead = -1, best = '';
    ups.forEach((u, i) => { const g = GAMES.find(x => x.id === u[1]); if (g && newFrom(g) && daysSince(newFrom(g)) <= NEW_DAYS && newFrom(g) > best) { best = newFrom(g); lead = i; } });
    return lead > 0 ? [ups[lead], ...ups.slice(0, lead), ...ups.slice(lead + 1)] : ups;
  }
  // games ordered by the changelog (UPDATES is newest first); games without entries keep registry order
  function byUpdate() {
    const rank = id => { const k = UPDATES.findIndex(u => updIds(u).includes(id)); return k >= 0 ? k : UPD_LAST[id] ? 1e8 - +UPD_LAST[id].replace(/-/g, '') / 1e3 : 1e9; };   // (archived: after the recent ones, newest first)
    return GAMES.map((g, i) => ({ g, i, k: rank(g.id), a: g.alpha ? 1 : 0 })).sort((a, b) => a.a - b.a || a.k - b.k || a.i - b.i).map(x => x.g);   // ALPHA titles last (2026-12-01 owner: 末尾に)
  }

  /* ---------------- progress readers (read-only) ---------------- */
  const J = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const cntPos = o => o ? Object.entries(o).filter(([k, v]) => k !== '_v' && (v === true || v > 0)).length : 0;
  const starsOf = o => o ? Object.entries(o).reduce((s, [k, v]) => k === '_v' ? s : s + (v === true ? 3 : v > 0 && v <= 3 ? v : 0), 0) : 0;
  const cntClear = (o, f = 'clear') => o ? Object.values(o).filter(x => x && (x[f] || x.pass || x.clear)).length : 0;
  const daily = k => { const d = J(k) || {}; const live = d.last && daysSince(d.last) <= 1; return { days: Object.keys(d.days || {}).length, streak: live ? d.streak || 0 : 0, best: d.best || d.streak || 0, ds: Object.keys(d.days || {}) }; };   // ds: the days themselves (あそびの記録's calendar)
  const rated = k => { const s = J(k); if (!s) return null; return { n: s.n || 0, w: s.w || 0, r: Math.round(s.r || 0), placed: !!(s.pl && s.pl.done) || (s.n || 0) >= 3 }; };
  const rules = id => { try { return localStorage.getItem('aicoding-' + id + '-rules-seen') === '1'; } catch (e) { return false; } };
  /* 博物館で遊べる所蔵品 (2026-12-02 ユーザー：ゲーム数は合算の「58 GAMES」、遊んだゲームにも数える). The same six as atlas/museum/mu-games.js
     (ATLAS_MU), kept here too so a game page — which doesn't load the museum — counts the same as the portal. Played = its rules course
     opened on the exhibit ('aicoding-museum-<id>-rules-seen', museum/rules.js; a two-sided exhibit's other game by its own key) or a game
     finished on it (W.plays['mu-<id>'], atlas/app.js on the museum's 'atlas-museum-played'). */
  const MUSEUM = ['senet', 'shosoin', 'sugoroku', 'ballinderry', 'liubo', 'goose'], MU_ALT = { goose: 'goose-ch' };
  const muTouched = (id, W) => { const pl = (W && W.plays) || {}; return !!((pl['mu-' + id] && pl['mu-' + id].n > 0) || [id, MU_ALT[id]].some(k => { try { return !!k && localStorage.getItem('aicoding-museum-' + k + '-rules-seen') === '1'; } catch (e) { return false; } })); };
  const muPlayed = W => MUSEUM.filter(id => muTouched(id, W)).length;
  const mergeDaily = (a, b) => ({ days: a.days + b.days, streak: Math.max(a.streak, b.streak), best: Math.max(a.best, b.best), ds: [...new Set([...(a.ds || []), ...(b.ds || [])])] });

  const READ = {
    shogi: () => { const pz = J('shogi-kaya-tsume-v2') || J('shogi-kaya-tsume-v1'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('shogi-kaya-lessons-v1'), 'pass'), op: cntClear(J('shogi-kaya-open-v1'), 'pass'), dl: mergeDaily(daily('shogi-kaya-daily'), daily('shogi-kaya-daily-easy')), rt: rated('shogi-rated-v1'), ru: rules('shogi') || !!J('shogi-kaya-rules-v1') }; },
    chess: () => { const pz = J('aicoding-chess-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-chess-lessons')), op: cntClear(J('aicoding-chess-open'), 'pass'), dl: daily('aicoding-chess-daily'), rt: rated('aicoding-chess-rated'), ru: rules('chess') }; },
    reversi: () => { const pz = J('reversi-emerald-puzzles'), l = J('reversi-emerald-lessons') || {}; return { pz: cntPos(pz), st: starsOf(pz), ls: Object.entries(l).filter(([k, v]) => !k.startsWith('drill:') && v && v.clear).length, op: Object.keys(l).filter(k => k.startsWith('drill:')).length, dl: daily('reversi-emerald-daily'), rt: rated('reversi-rated-v1'), ru: rules('reversi') }; },
    go: () => { const pz = J('aicoding-go-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-go-lessons')), op: cntClear(J('aicoding-go-open'), 'pass'), dl: daily('aicoding-go-daily'), rt: rated('aicoding-go-rated'), ru: rules('go') }; },
    gomoku: () => ({ pz: cntPos(J('aicoding-gomoku-puzzles')), ls: cntClear(J('aicoding-gomoku-lessons')), op: cntClear(J('aicoding-gomoku-open'), 'pass'), dl: daily('aicoding-gomoku-daily'), rt: rated('aicoding-gomoku-rated'), ru: rules('gomoku') }),
    checkers: () => { const pz = J('aicoding-checkers-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-checkers-lessons')), op: cntClear(J('aicoding-checkers-open'), 'pass'), dl: daily('aicoding-checkers-daily'), rt: rated('aicoding-checkers-rated'), ru: rules('checkers') }; },
    hex: () => { const pz = J('aicoding-hex-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-hex-lessons')), op: cntClear(J('aicoding-hex-open'), 'pass'), dl: daily('aicoding-hex-daily'), rt: rated('aicoding-hex-rated'), ru: rules('hex') }; },
    fanorona: () => { const pz = J('aicoding-fanorona-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-fanorona-lessons')), op: cntClear(J('aicoding-fanorona-open'), 'pass'), dl: daily('aicoding-fanorona-daily'), rt: rated('aicoding-fanorona-rated'), ru: rules('fanorona') }; },
    alquerque: () => { const pz = J('aicoding-alquerque-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-alquerque-lessons')), dl: daily('aicoding-alquerque-daily'), rt: rated('aicoding-alquerque-rated'), ru: rules('alquerque') }; },
    shanghai: () => { const d = J('aicoding-shanghai') || {}, cs = Object.values(d.cs || {}), F = d.free || {};   // free: { <layout>[:mode:dN]: { best (secs, once cleared), n (games) } }
      const fl = new Set(Object.keys(F).filter(k => F[k] && F[k].best !== undefined).map(k => k.split(':')[0])).size, fn = Object.values(F).reduce((a, r) => a + ((r && r.n) || 0), 0);
      return { pz: cntPos(d.st) + cs.reduce((a, c) => a + cntPos(c.st), 0), st: starsOf(d.st) + cs.reduce((a, c) => a + starsOf(c.st), 0), ru: rules('shanghai'), shl: fl, shn: fn }; },   // (2026-11-14: + the 10 scene courses, cs[<id>])
    cube4: () => { const d = J('aicoding-cube4-pz') || {}; let pz = 0, st = 0; for (const k in d) if (k[0] !== '_' && d[k] && typeof d[k] === 'object') for (const i in d[k]) { const v = +d[k][i] || 0; if (v > 0) { pz++; st += v; } }
      const L = J('aicoding-cube4-lessons') || {}; let ls = 0; for (const k in L) if ((+L[k] || 0) >= 75) ls++;
      return { pz, st, pzMax: 180, ls, dl: daily('aicoding-cube4-daily'), rt: rated('atlas-rated-cube4'), ru: rules('cube4') }; },
    mathcross: () => { const pz = J('aicoding-mathcross-pz'); return { pz: cntPos(pz), st: starsOf(pz), pzMax: 1280, dl: daily('aicoding-mathcross-daily'), ru: rules('mathcross') }; },   // (stages 'chapter:i' and 変わり種 'v:id:i' → ★1-3; the daily record days/streak/best/last)
    slither: () => { const D = J('aicoding-slither') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (2026-12-06: LEVEL 1 「ちいさな輪」 15 '0-S' + 20 × 30 = 615), vst: 変わり種 '<set>-<n>' (3 × 30); daily: aicoding-slither-daily
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 705, dl: daily('aicoding-slither-daily'), ru: rules('slither') }; },
    hitofude: () => { const D = J('aicoding-hitofude') || {}, st = D.st || {}, v = Object.values(st).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s: stars 1-3, t: best ms } (24 × 50), vst: 変わり種 '<rule>-<n>' (8 × 60); daily: aicoding-hitofude-daily
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 1680, dl: daily('aicoding-hitofude-daily'), ru: rules('hitofude') }; },
    nobiru: () => { const D = J('aicoding-nobiru') || {}, v = Object.values(D.st || {});   // st: 'L-S' → { s, t } (26 × 30)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 780, dl: daily('aicoding-nobiru-daily'), ru: rules('nobiru') }; },
    blackhole: () => { const D = J('aicoding-blackhole') || {}, v = Object.values(D.st || {});   // st: 'L-S' → { s, t, r } (20 × 30)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 600, dl: daily('aicoding-blackhole-daily'), ru: rules('blackhole') }; },
    neonmirror: () => { const D = J('aicoding-neonmirror') || {}, v = Object.values(D.st || {});   // st: 'L-S' → { s, t, r } (24 × 30)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 720, dl: daily('aicoding-neonmirror-daily'), ru: rules('neonmirror') }; },
    hashi: () => { const D = J('aicoding-hashi') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 50), vst: 変わり種 '<rule>-<n>' (5 × 40)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 1200, dl: daily('aicoding-hashi-daily'), ru: rules('hashi') }; },
    zeroone: () => { const D = J('aicoding-zeroone') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (36 × 50), vst: 変わり種 '<rule>-<n>' (5 × 40)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-zeroone-daily'), ru: rules('zeroone') }; },
    quilt: () => { const D = J('aicoding-quilt') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-quilt-daily'), ru: rules('quilt') }; },
    gallery: () => { const D = J('aicoding-gallery') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-gallery-daily'), ru: rules('gallery') }; },
    hotaru: () => { const D = J('aicoding-hotaru') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-hotaru-daily'), ru: rules('hotaru') }; },
    pearl: () => { const D = J('aicoding-pearl') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-pearl-daily'), ru: rules('pearl') }; },
    potion: () => { const D = J('aicoding-potion') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-potion-daily'), ru: rules('potion') }; },
    sumcross: () => { const D = J('aicoding-sumcross') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (6 × 70)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2020, dl: daily('aicoding-sumcross-daily'), ru: rules('sumcross') }; },
    camp: () => { const D = J('aicoding-camp') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-camp-daily'), ru: rules('camp') }; },
    floe: () => { const D = J('aicoding-floe') || {}, v = Object.values(D.st || {}).concat(Object.values(D.vst || {}));   // st: 'L-S' → { s, t, m } (20 × 80), vst: 変わり種 '<rule>-<n>' (5 × 80)
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 2000, dl: daily('aicoding-floe-daily'), ru: rules('floe') }; },
    mines: () => { const D = J('aicoding-mines') || {}, v = Object.values(D.st || {});   // st: '章-面' → { s: stars 1-3, t: best ms } (hive 20 × 30, classic 20 × 30, variants 5 × 30); les: lessons done; daily: aicoding-mines-daily
      return { pz: v.filter(x => x && x.s > 0).length, st: v.reduce((a, x) => a + ((x && x.s) || 0), 0), pzMax: 1350, ls: Object.keys(D.les || {}).length, dl: daily('aicoding-mines-daily'), ru: rules('mines') }; },
    vanished: () => { const st = (J('aicoding-vanished') || {}).stats || {}; return { hd: st.games || 0, ru: rules('vanished') }; },
    hitblow: () => { const d = J('aicoding-hitblow-pz3d') || {}; let pz = 0, st = 0; for (const k in d) if (k[0] !== '_' && d[k] && typeof d[k] === 'object') for (const i in d[k]) { const v = +d[k][i] || 0; if (v > 0) { pz++; st += v; } }   // (問題集 10 sets × 50, 2026-11-18)
      return { pz, st, pzMax: 500, dl: daily('aicoding-hitblow-daily'), rt: rated('atlas-rated-hitblow'), ru: rules('hitblow') }; },
    // (2026-11-17 ユーザー：ルールを読んでも学んだ実績が出ない) the 3D-only games had no reader at all: their rules course was never counted
    golf: () => { const d = J('aicoding-golf-stages') || {}, H = (typeof window !== 'undefined' && window.GolfHoles) || null; let pz = 0, st = 0; for (const k in d) { const n = +d[k], p = H && H.holes[k] ? H.holes[k].par : 4; const s2 = n <= p - 2 ? 3 : n <= p - 1 ? 2 : n <= p ? 1 : 0; if (s2) { pz++; st += s2; } }
      return { pz, st, pzMax: 162, rt: rated('atlas-rated-golf'), ru: rules('golf') }; },
    carrom: () => ({ ru: rules('carrom') }), crokinole: () => ({ ru: rules('crokinole') }), hockey: () => ({ ru: rules('hockey') }), botao: () => ({ ru: rules('botao') }),   // (3D only, 2026-11-16: 今日の一問 EASY / HARD — a day counts when either is solved)
    peg: () => { const pz = J('aicoding-peg-pz'), g = (J('aicoding-peg') || {}).goal || {}, b = Object.values(g);   // goal: { board: { b: fewest left (no hint), pf } } (2026-11-14)
      return { pz: cntPos(pz), st: starsOf(pz), dl: daily('aicoding-peg-daily'), ru: rules('peg'), pg: { g3: b.filter(x => x.b <= 3).length, g1: b.filter(x => x.b === 1).length, pf: b.filter(x => x.pf).length } }; },
    chaturaji: () => { const pz = J('aicoding-chaturaji-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-chaturaji-lessons')), rt: rated('aicoding-chaturaji-rated'), ru: rules('chaturaji') || !!J('aicoding-chaturaji-rules-seen') }; },
    diamond: () => { const pz = J('aicoding-diamond-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-diamond-lessons')), rt: rated('aicoding-diamond-rated'), ru: rules('diamond') || !!J('aicoding-diamond-rules-seen') }; },
    amazons: () => { const pz = J('aicoding-amazons-puzzles2'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-amazons-lessons')), dl: daily('aicoding-amazons-daily'), rt: rated('aicoding-amazons-rated'), ru: rules('amazons') }; },
    uttt: () => { const pz = J('aicoding-uttt-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-uttt-lessons')), dl: daily('aicoding-uttt-daily'), rt: rated('aicoding-uttt-rated'), ru: rules('uttt') }; },
    breakthrough: () => { const pz = J('aicoding-breakthrough-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-breakthrough-lessons')), dl: daily('aicoding-breakthrough-daily'), rt: rated('aicoding-breakthrough-rated'), ru: rules('breakthrough') }; },
    domino: () => { const pz = J('aicoding-domino-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-domino-lessons')), dl: daily('aicoding-domino-daily'), rt: rated('aicoding-domino-rated'), ru: rules('domino') }; },
    ludo: () => { const ls = J('aicoding-ludo-lessons') || {}; return { ls: Object.keys(ls).filter(k => typeof ls[k] === 'number' ? ls[k] >= 75 : !!(ls[k] && ls[k].pass)).length, rt: rated('aicoding-ludo-rated'), ru: rules('ludo') || !!J('aicoding-ludo-rules-ludo') || !!J('aicoding-ludo-rules-pachisi') }; },
    senet: () => { return { ls: cntClear(J('aicoding-senet-lessons')), rt: rated('aicoding-senet-rated'), ru: rules('senet') }; },
    ur: () => { return { ls: cntClear(J('aicoding-ur-lessons')), rt: rated('aicoding-ur-rated'), ru: rules('ur') }; },
    agon: () => { const pz = J('aicoding-agon-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-agon-lessons')), op: cntClear(J('aicoding-agon-open'), 'pass'), dl: daily('aicoding-agon-daily'), rt: rated('aicoding-agon-rated'), ru: rules('agon') }; },
    ugolki: () => { const pz = J('aicoding-ugolki-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-ugolki-lessons')), op: cntClear(J('aicoding-ugolki-open'), 'pass'), dl: daily('aicoding-ugolki-daily'), rt: rated('aicoding-ugolki-rated'), ru: rules('ugolki') }; },
    konane: () => { const pz = J('aicoding-konane-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-konane-lessons')), dl: daily('aicoding-konane-daily'), rt: rated('aicoding-konane-rated'), ru: rules('konane') }; },
    latrunculi: () => { const pz = J('aicoding-latrunculi-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-latrunculi-lessons')), dl: daily('aicoding-latrunculi-daily'), rt: rated('aicoding-latrunculi-rated'), ru: rules('latrunculi') }; },
    foxgeese: () => { const pz = J('aicoding-foxgeese-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-foxgeese-lessons')), dl: daily('aicoding-foxgeese-daily'), rt: rated('aicoding-foxgeese-rated'), ru: rules('foxgeese') }; },
    patolli: () => { return { ls: cntClear(J('aicoding-patolli-lessons')), rt: rated('aicoding-patolli-rated'), ru: rules('patolli') }; },
    tafl: () => { const pz = J('aicoding-tafl-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-tafl-lessons')), op: cntClear(J('aicoding-tafl-open'), 'pass'), dl: daily('aicoding-tafl-daily'), rt: rated('aicoding-tafl-rated'), ru: rules('tafl') }; },
    janggi: () => { const pz = J('aicoding-janggi-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-janggi-lessons')), dl: daily('aicoding-janggi-daily'), rt: rated('aicoding-janggi-rated'), ru: rules('janggi') }; },
    xiangqi: () => { const pz = J('aicoding-xiangqi-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-xiangqi-lessons')), op: cntClear(J('aicoding-xiangqi-open'), 'pass'), dl: daily('aicoding-xiangqi-daily'), rt: rated('aicoding-xiangqi-rated'), ru: rules('xiangqi') }; },
    morris: () => { const pz = J('aicoding-morris-puzzles2'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-morris-lessons')), op: cntClear(J('aicoding-morris-open'), 'pass'), dl: daily('aicoding-morris-daily'), rt: rated('aicoding-morris-rated'), ru: rules('morris') }; },
    mancala: () => ({ pz: cntPos(J('aicoding-mancala-v1-puzzles')), ls: cntClear(J('aicoding-mancala-v1-lessons')), dl: daily('aicoding-mancala-v1-daily'), rt: rated('aicoding-mancala-v1-online'), ru: rules('mancala') }),
    backgammon: () => ({ pz: cntPos(J('aicoding-backgammon-v2-puzzles')), ls: cntClear(J('aicoding-backgammon-v2-lessons'), 'pass'), op: cntClear(J('aicoding-backgammon-v2-open'), 'pass'), dl: daily('aicoding-backgammon-v2-daily'), rt: rated('aicoding-backgammon-v2-online'), ru: rules('backgammon') }),
    connect4: () => { const pz = J('aicoding-connect4-v2-puzzles2'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-connect4-v2-lessons')), dl: daily('aicoding-connect4-v2-daily'), rt: rated('c4-rated-v1'), ru: rules('connect4') }; },
    dots: () => { const pz = J('dots-puzzles-v2'); return { pz: cntPos(pz), st: pz ? Object.values(pz).reduce((s, v) => s + (v >= 1 ? 3 : v >= .5 ? 2 : v > 0 ? 1 : 0), 0) : 0, ls: cntClear(J('dots-lessons-v2')), op: J('dots-openings-v1') ? Object.keys(J('dots-openings-v1')).length : 0, dl: daily('dots-daily-v1'), rt: rated('dots-rated-v1'), ru: rules('dots') || !!J('dots-rules-v1') }; },
    samegame: () => {
      const D = J('samegame-pop-v1') || {}, st = D.st || {}, dl = D.dl || {};   // st: 'theme.j' → stars 1-3; dl: date → { pe, p, ph: { left ≥ 0 once played }, b/o/f/v: { a: plays } }
      const played = r => !!r && (['pe', 'p', 'ph'].some(k => r[k] && r[k].left >= 0) || ['b', 'o', 'f', 'v'].some(k => r[k] && r[k].a > 0));
      const days = Object.keys(dl).filter(ds => played(dl[ds])).sort();
      let best = 0, run = 0, prev = null;
      for (const ds of days) { const p = prev && new Date(Date.parse(prev) + 864e5).toISOString().slice(0, 10); run = p === ds ? run + 1 : 1; best = Math.max(best, run); prev = ds; }
      const S = D.stats || {};
      return { pz: Object.values(st).filter(v => v > 0).length, st: Object.values(st).reduce((a, v) => a + (v || 0), 0), dl: { days: days.length, streak: prev && daysSince(prev) <= 1 ? run : 0, best, ds: days }, ru: rules('samegame') || !!(D.tut && D.tut.basic), sgp: S.perfect || 0, sgg: S.games || 0 };
    },
    jailbreak: () => {
      const D = J('jailbreak-slide-v1') || {}, st = D.st || {}, dl = D.dl || {};   // st: 'c<idx>' / '<mode>.<j>' → stars 1-3; dl: date → { e, m, h: { md > 0 once escaped }, sl: { a: plays } }
      const played = r => !!r && (['e', 'm', 'h'].some(k => r[k] && r[k].md > 0) || (r.sl && r.sl.a > 0));
      const days = Object.keys(dl).filter(ds => played(dl[ds])).sort();
      let best = 0, run = 0, prev = null;
      for (const ds of days) { const p = prev && new Date(Date.parse(prev) + 864e5).toISOString().slice(0, 10); run = p === ds ? run + 1 : 1; best = Math.max(best, run); prev = ds; }
      const S = D.stats || {};
      return { pz: Object.values(st).filter(v => v > 0).length, st: Object.values(st).reduce((a, v) => a + (v || 0), 0), dl: { days: days.length, streak: prev && daysSince(prev) <= 1 ? run : 0, best, ds: days }, ru: rules('jailbreak') || !!(D.tut && D.tut.basic), jbe: S.esc || 0, jbp: S.perfect || 0 };
    },
    blackjack: () => {   // rounds played (all variants), lessons passed
      const D = J('aicoding-blackjack') || {}, st = D.stats || {};
      const hands = Object.values(st).reduce((a, v) => a + ((v && v.hands) || 0), 0);
      const sum = f => Object.values(st).reduce((a, v) => a + ((v && f(v)) || 0), 0);
      return { hd: hands, ls: cntClear(J('aicoding-blackjack-lessons'), 'pass'), ru: rules('blackjack'), bj: sum(v => v.k && v.k.bj), cg: sum(v => v.right) };
    },
    baccarat: () => {   // coups played (all variants), lessons passed
      const D = J('aicoding-baccarat') || {}, st = D.stats || {};
      const hands = Object.values(st).reduce((a, v) => a + ((v && v.hands) || 0), 0);
      return { hd: hands, ls: cntClear(J('aicoding-baccarat-lessons'), 'pass'), ru: rules('baccarat'), nat: Object.values(st).reduce((a, v) => a + ((v && v.nat) || 0), 0), tie: Object.values(st).reduce((a, v) => a + ((v && v.bets && v.bets.T && v.bets.T.won) || 0), 0) };
    },
    hanafuda: () => {   // months played, lessons passed (warm-ups included), rated games
      const d = J('aicoding-hanafuda') || {}, ls = J('aicoding-hanafuda-lessons') || {};
      return { hd: d.hands || 0, ls: Object.values(ls).filter(Boolean).length, rt: rated('aicoding-hanafuda-rated'), ru: rules('hanafuda') };
    },
    riichi: () => {   // hands played (the stats' counters), the rules course and lessons passed (the save of card/riichi/: ../card/mahjong/app.js with JANKA_CLASSIC)
      const d = J('riichi-v1') || {}, ps = d.pstats || {}, h = ((ps.std && ps.std.hands) || 0) + ((ps.old && ps.old.hands) || 0);
      return { hd: h, ls: cntClear(d.lessons, 'pass'), ru: rules('riichi') };
    },
    gbmj: () => {   // rated games, the tutorial (国標麻将 card/gbmj/: gbmj-v1 — the set, the rating, the tutorial)
      const d = J('gbmj-v1') || {};
      // (2026-12-05) ls = the drill lessons passed (gbmj-v1 .ls, the 34 of the レッスン tab; the rules course g1–g14 and the tutorial are the ルール sheet's)
      return { rt: (d.rate && d.rate.n) || 0, ls: Object.keys(d.ls || {}).filter(k => !/^g\d+$/.test(k) && d.ls[k] && d.ls[k].pass).length, ru: rules('gbmj') };
    },
    guandan: () => {   // hands played, lessons passed
      const st = (J('aicoding-guandan') || {}).stats || {};
      return { hd: st.hands || 0, ls: cntClear(J('aicoding-guandan-lessons'), 'pass'), ru: rules('guandan') };
    },
    liarsdice: () => { const st = (J('aicoding-liarsdice') || {}).stats || {}; return { hd: st.games || 0, ls: cntClear(J('aicoding-liarsdice-lessons'), 'pass'), rt: rated('liarsdice-rated-v1'), ru: rules('liarsdice') }; },
    hearts: () => {   // hands played, lessons passed
      const st = (J('aicoding-hearts') || {}).stats || {};
      return { hd: st.hands || 0, ls: cntClear(J('aicoding-hearts-lessons'), 'pass'), ru: rules('hearts') };
    },
    bridge: () => {   // boards played, lessons passed, puzzles solved (any star)
      const d = J('aicoding-bridge') || {}, pz = (J('aicoding-bridge-pz') || {}).recs || {};
      return { hd: (d.stats && d.stats.boards) || 0, ls: cntClear(J('aicoding-bridge-lessons'), 'pass'), pz: Object.values(pz).reduce((a, r) => a + (r || []).filter(x => x > 0).length, 0), ru: rules('bridge') };
    },
    poker: () => {   // hands played (all games), lessons passed
      const D = J('aicoding-poker') || {}, st = D.stats || {};
      const hands = Object.values(st).reduce((a, v) => a + ((v && v.hands) || 0), 0);
      const sum = f => Object.values(st).reduce((a, v) => a + ((v && f(v)) || 0), 0), bd = J('aicoding-poker-badges') || {};
      return { hd: hands, ls: cntClear(J('aicoding-poker-lessons'), 'pass'), ru: rules('poker'), won: sum(v => v.won), cg: sum(v => v.good), pb: Object.values(bd).filter(b => b && b.n > 0).length };
    },
    solitaire: () => {   // daily deals won (date → { variant: { t, m } }), total wins across variants and difficulties
      const D = J('aicoding-solitaire') || {}, dl = D.daily || {}, st = D.stats || {};
      const days = Object.keys(dl).filter(ds => dl[ds] && Object.keys(dl[ds]).length).sort();
      let best = 0, run = 0, prev = null;
      for (const ds of days) { const p = prev && new Date(Date.parse(prev) + 864e5).toISOString().slice(0, 10); run = p === ds ? run + 1 : 1; best = Math.max(best, run); prev = ds; }
      const won = Object.values(st).reduce((a, v) => a + Object.values(v || {}).reduce((b, r) => b + ((r && r.w) || 0), 0), 0);
      const vw = Object.values(st).filter(v => Object.values(v || {}).some(r => r && r.w > 0)).length;   // game types won at least once
      const sb = Object.values(st).reduce((a, v) => Math.max(a, ...Object.values(v || {}).map(r => (r && r.best) || 0)), 0);   // best run of wins in a row
      return { dl: { days: days.length, streak: prev && daysSince(prev) <= 1 ? run : 0, best, ds: days }, sw: won, vw, sb, ru: rules('solitaire') };
    },
    speedsudoku: () => {
      const D = (J('mainichi-sudoku-v1') || {}).sp || {}, d = D.d || {}, c = Object.fromEntries(Object.entries(D.cc || {}).filter(([k]) => k[0] === 's'));   // course records v2 (sp.cc, keys start with the course id)
      const days = Object.keys(d).filter(ds => ['30', '60', '90'].some(k => d[ds][k] && d[ds][k].m)).sort();
      let best = 0, run = 0, prev = null;
      for (const ds of days) { const p = prev && new Date(new Date(prev).getTime() + 864e5).toISOString().slice(0, 10); run = p === ds ? run + 1 : 1; best = Math.max(best, run); prev = ds; }
      return { pz: Object.keys(c).length, st: Object.values(c).reduce((a, v) => a + (v.s || 0), 0), dl: { days: days.length, streak: run, best, ds: days } };
    },
    sudoku: () => {
      const D = J('mainichi-sudoku-v1') || {}, dly = D.daily || {};
      const medals = Object.keys(dly).filter(ds => ['e', 'm', 'h'].some(k => dly[ds][k] && !dly[ds][k].late)).length;
      const col = Object.keys(D.col || {}).length, vcol = Object.keys(D.vcol || {}).length;
      return { pz: col + vcol, st: Object.values(D.col || {}).reduce((s, v) => s + (v.s || 0), 0), sdm: medals, sdc: col, sdv: vcol, sdi: Object.keys(D.icons || {}).length + Object.keys(D.ch || {}).length + ((D.mig2 && D.mig2.n) || 0),   /* (2026-12: the old characters were retired for coins — still counted, so the portal's achievements never go back) */ dl: { days: medals, streak: 0, best: 0, ds: Object.keys(dly).filter(ds => ['e', 'm', 'h'].some(k => dly[ds][k] && !dly[ds][k].late)) } };
    },
  };

  function progress(id) {
    const g = GAMES.find(x => x.id === id), r = (READ[id] || (() => ({})))();
    const pp = (J(KEY) || {}).plays || {}; r.p3 = pp[id] || { n: 0, w: 0, best: 0 };
    const parts = [];
    if (g.total.pz) parts.push(Math.min(1, (r.pz || 0) / g.total.pz));
    if (g.total.ls) parts.push(Math.min(1, (r.ls || 0) / g.total.ls));
    let rtn = r.rt ? r.rt.n : 0; if (r.rt) { const hm = J('atlas-ach-meta'), h = hm && hm.hw && hm.hw['rt:' + id]; if (h && h.n > rtn) rtn = h.n; }   // (rated games played before a rating reset still count)
    const play = (r.dl ? r.dl.days : 0) + rtn + r.p3.n;
    parts.push(Math.min(1, play / 30));
    r.pct = Math.round(100 * parts.reduce((a, b) => a + b, 0) / parts.length);
    r.touched = !!((r.pz || 0) + (r.ls || 0) + (r.op || 0) + play || r.ru);
    return r;
  }
  function allProgress() { const o = {}; GAMES.forEach(g => { o[g.id] = progress(g.id); }); return o; }

  /* ---------------- achievements ---------------- */
  // tier 0 bronze · 1 silver · 2 gold · 3 platinum  → coins
  const TIER_COINS = [50, 120, 300, 800];
  // what only the portal loads (the 3D-table adapters' level counts, the gacha's item count) is remembered in 'atlas-ach-meta', so a
  // game page builds the same achievement list — and shows the same coins — as the portal (2026-11-09)
  function achMeta() {
    let m = {}; try { m = JSON.parse(localStorage.getItem('atlas-ach-meta') || '{}') || {}; } catch (e) {}
    m.l3 = m.l3 || {}; let ch = false;
    if (window.Atlas3D) GAMES.forEach(g => { const a = window.Atlas3D[g.id], L = a && (a.reward || a.levels); if (L && m.l3[g.id] !== L) { m.l3[g.id] = L; ch = true; } });   // (reward: the top level that counts for the awards — reversi's 天上 levels are a benchmark, outside them, 2026-11-14)
    if (window.AtlasArt && AtlasArt.items && AtlasArt.skins && m.art !== AtlasArt.items.length) { m.art = AtlasArt.items.length; ch = true; }
    if (ch) try { localStorage.setItem('atlas-ach-meta', JSON.stringify(m)); } catch (e) {}
    m.art = m.art || 0; return m;
  }
  // the record page's games (localStorage 'atlas-rec-<id>', shared/record.js — the full games and the portal's 3D table): games played,
  // wins and the best run of wins against an opponent (two players on one device and the 3D table's solo stages do not count). Only
  // the last 500 games are kept, so the counts behind the achievements keep their high-water mark in 'atlas-ach-meta'.hw (2026-11-18)
  const recCache = {};
  function recStat(id) {
    let raw = ''; try { raw = localStorage.getItem('atlas-rec-' + id) || ''; } catch (e) {}
    const c = recCache[id]; if (c && c.raw === raw) return c.v;
    let a = []; try { a = raw ? JSON.parse(raw) : []; } catch (e) {} if (!Array.isArray(a)) a = [];
    let n = 0, w = 0, s = 0, run = 0;
    for (const x of a) {
      if (!x || x.mode === 'pvp' || (x.via === '3d' && x.mode !== 'online' && !/^(ai|rt):/.test(x.key || ''))) continue;
      n++; if (x.res === 'w') { w++; run++; if (run > s) s = run; } else run = 0;
    }
    const v = { n, w, s }; recCache[id] = { raw, v }; return v;
  }
  function achievements(P, W) {
    P = P || allProgress(); W = W || load();
    const A = [], META = achMeta(), HW = META.hw = META.hw || {}; let hwCh = false;
    const steps = (gid, key, have, list) => list.forEach(([n, tier]) => add(gid, key, n, tier, have, n));   // [[n, tier], …]
    const add = (gid, key, n, tier, have, need) => A.push({ id: (gid || 'all') + ':' + key + (n != null ? ':' + n : ''), gid, key, n, tier, have: Math.min(have, need), need, done: have >= need });
    const ladder = (gid, key, have, steps, all, allKey) => {
      steps.filter(s => !all || s < all).forEach((s, i) => add(gid, key, s, Math.min(i, 2), have, s));
      if (all) add(gid, allKey, null, 3, have, all);
    };
    GAMES.forEach(g => {
      const r = P[g.id], id = g.id;
      add(id, 'ru', null, 0, r.ru ? 1 : 0, 1);
      if (id === 'sudoku') {
        ladder(id, 'sdm', r.sdm, [1, 7, 30, 100]); add(id, 'sdm', 365, 3, r.sdm, 365);
        steps(id, 'ps', r.st || 0, [[30, 0], [300, 1], [1000, 2]]);
        ladder(id, 'sdc', r.sdc, [1, 50, 300], 1000, 'sdcAll');
        ladder(id, 'sdv', r.sdv, [1, 50], 300, 'sdvAll');
        ladder(id, 'sdi', r.sdi, [10, 100, 300]);
        return;
      }
      const pzN = g.total.pz || r.pzMax || 0;
      if (pzN) ladder(id, 'pz', r.pz || 0, [1, 10, 50, 100, 300], pzN, 'pzAll');
      if (pzN && r.st != null) {   // ★ won on the puzzles (best of 3 each)
        [[30, 0], [150, 1], [600, 2], [1500, 2]].filter(([n]) => n < pzN * 3).forEach(([n, tier]) => add(id, 'ps', n, tier, r.st, n));
        add(id, 'psAll', null, 3, r.st, pzN * 3);
      }
      if (r.pg) {   // peg solitaire's goals, per board (6 with the pyramid; a game without hints): 3 or fewer left · one left · ◎ perfect
        const q = r.pg; add(id, 'pg3', 1, 0, q.g3, 1); add(id, 'pg3', 6, 1, q.g3, 6); add(id, 'pg1', 1, 1, q.g1, 1); add(id, 'pg1', 6, 2, q.g1, 6); add(id, 'pgpf', 1, 2, q.pf, 1); add(id, 'pgpf', 6, 3, q.pf, 6);
      }
      if (g.total.ls) { add(id, 'ls1', null, 0, r.ls, 1); if (g.total.ls >= 6) add(id, 'lsN', Math.ceil(g.total.ls / 2), 1, r.ls, Math.ceil(g.total.ls / 2)); add(id, 'lsAll', null, 2, r.ls, g.total.ls); }
      if (g.tags.includes('openings')) ladder(id, 'op', r.op || 0, [1, 10]);
      if (g.tags.includes('daily')) {
        ladder(id, 'dd', r.dl.days, [1, 7, 30]); add(id, 'dd', 100, 3, r.dl.days, 100);
        add(id, 'st', 3, 0, r.dl.best, 3); add(id, 'st', 7, 2, r.dl.best, 7); add(id, 'st', 30, 3, r.dl.best, 30);
      }
      if (META.l3[id]) {          // played on the portal's 3D table (the level count: the portal's adapter, or remembered from it)
        steps(id, 'pw', r.p3.w + (r.p3.sw || 0), [[1, 0], [10, 1], [50, 2], [100, 2]]);
        const L = META.l3[id], lv = [[Math.ceil(L / 4), 0], [Math.ceil(L / 2), 1], [Math.ceil(L * 3 / 4), 2], [L - 2, 2], [L, 3]];
        lv.filter(([v], i) => v > 0 && !lv.slice(i + 1).some(([u]) => u === v)).forEach(([v, tier]) => add(id, 'pv', v, tier, r.p3.best >= v ? 1 : 0, 1));
      }
      if (g.tags.includes('rated')) {
        // high-water marks (2026-12-09): a rating reset (shared/placement.js) keeps the achievements — and so the coins — already earned
        const rt0 = r.rt || { n: 0, w: 0, r: 0, placed: false }, hk = 'rt:' + id, hr = HW[hk] || (HW[hk] = { n: 0, w: 0, r: 0, pl: 0 });
        [['n', rt0.n], ['w', rt0.w], ['r', rt0.r], ['pl', rt0.placed ? 1 : 0]].forEach(([k, v]) => { if ((v || 0) > (hr[k] || 0)) { hr[k] = v; hwCh = true; } });
        const rt = { n: hr.n, w: hr.w, r: hr.r, placed: !!hr.pl };
        add(id, 'pl', null, 0, rt.placed ? 1 : 0, 1);
        steps(id, 'rn', rt.n, [[10, 0], [50, 1]]);
        steps(id, 'rw', rt.w, [[1, 0], [10, 1], [50, 2], [100, 3]]);
        add(id, 'rr', 1200, 1, rt.r, 1200);
        add(id, 'rr', 1500, 2, rt.r, 1500);
        add(id, 'rr', 1800, 3, rt.r, 1800);
      }
      if (g.only3d && !META.l3[id] && r.p3.n != null) steps(id, 'pn', r.p3.n, [[10, 0], [50, 1], [200, 2]]);   // solo 3D games (peg, 上海): games played
      if (g.tags.includes('ai') || (g.tags.includes('card') && id !== 'solitaire')) {   // games against an opponent (the record page): played · won · wins in a row
        const v = recStat(id), h = HW[id] || (HW[id] = { n: 0, w: 0, s: 0 });
        ['n', 'w', 's'].forEach(k => { if (v[k] > (h[k] || 0)) { h[k] = v[k]; hwCh = true; } });
        steps(id, 'gn', h.n, [[10, 0], [50, 1], [200, 2]]);
        steps(id, 'gw', h.w, [[5, 0], [25, 1], [100, 2], [300, 3]]);
        steps(id, 'gs', h.s, [[3, 0], [5, 1], [10, 2]]);
      }
      if (r.hd != null) steps(id, 'hd', r.hd, [[10, 0], [100, 1], [500, 1], [1000, 2], [3000, 3]]);   // card games: hands dealt
      if (r.won != null) steps(id, 'pkw', r.won, [[10, 0], [100, 1], [500, 2]]);                       // poker: pots won
      if (r.pb != null) steps(id, 'pkb', r.pb, [[1, 0], [3, 1], [6, 2], [12, 3]]);                     // poker: its badges (12)
      if (r.cg != null) steps(id, 'cg', r.cg, [[50, 0], [300, 1], [1000, 2]]);                        // the coach's play (poker · blackjack)
      if (r.nat != null) steps(id, 'bcn', r.nat, [[10, 0], [100, 1], [500, 2]]);                      // baccarat: naturals
      if (r.tie != null) steps(id, 'bct', r.tie, [[1, 1], [10, 2]]);                                  //   … a tie bet won
      if (r.shl != null) { steps(id, 'shl', r.shl, [[3, 1], [10, 2]]); steps(id, 'shn', r.shn, [[10, 0], [50, 1], [200, 2]]); }   // 上海 free play: layouts cleared · games
      if (r.bj != null) steps(id, 'bjk', r.bj, [[1, 0], [10, 1], [50, 2]]);                           // blackjack: blackjacks
      if (r.sw != null) steps(id, 'slw', r.sw, [[1, 0], [10, 1], [50, 1], [200, 2], [500, 3]]);       // solitaire: games won
      if (r.vw != null) steps(id, 'slv', r.vw, [[3, 1], [6, 3]]);                                     //   … game types won
      if (r.sb != null) steps(id, 'slb', r.sb, [[3, 0], [5, 1], [10, 2]]);                            //   … wins in a row
      if (r.sgp != null) steps(id, 'sgp', r.sgp, [[1, 0], [10, 1], [50, 2]]);                         // SameGame: clear the whole board
      if (r.sgg != null) steps(id, 'sgg', r.sgg, [[10, 0], [100, 1], [500, 2]]);
      if (r.jbe != null) steps(id, 'jbe', r.jbe, [[10, 0], [100, 1], [500, 2]]);                      // Jailbreak: escapes
      if (r.jbp != null) steps(id, 'jbp', r.jbp, [[10, 1], [100, 2]]);                                //   … in the fewest moves
    });
    // (2026-12-02) the museum's playable exhibits count as games: 「遊んだゲーム」 is out of 58. Whoever had already played every game
    // before that keeps 「全ゲームで遊ぶ」 (and its coins): looked at once ('atlas-ach-meta'.hw.gg58) and kept in .hw.ggAll.
    const touched = GAMES.filter(g => P[g.id].touched).length + muPlayed(W), allN = GAMES.length + MUSEUM.length;
    if (!HW.gg58) { HW.gg58 = 1; if (GAMES.every(g => P[g.id].touched)) HW.ggAll = 1; hwCh = true; }
    ladder(null, 'gg', HW.ggAll ? Math.max(touched, allN) : touched, [1, 3, 5], allN, 'ggAll');
    if (hwCh) try { const m = JSON.parse(localStorage.getItem('atlas-ach-meta') || '{}') || {}; m.hw = HW; localStorage.setItem('atlas-ach-meta', JSON.stringify(m)); } catch (e) {}
    const owned = (W.owned || []).length;
    ladder(null, 'gi', owned, [10, 30, 60], META.art, 'giAll');
    ladder(null, 'gp', W.pulls || 0, [1, 10, 50, 100]); add(null, 'gp', 300, 3, W.pulls || 0, 300);
    [[1, 0], [10, 0], [50, 1], [100, 2], [300, 3]].forEach(([n, tier]) => add(null, 'tk', n, tier, W.talks || 0, n));   // talking with your Atlamo (the profile / dress-up talk, atlas/avtalk.js — 2026-11-15)
    const doneN = A.filter(a => a.done).length;
    steps(null, 'ga', doneN, [[10, 0], [30, 1], [60, 2], [100, 2], [200, 2], [400, 3], [700, 3]]);
    return A;
  }

  /* ---------------- profile & wallet ---------------- */
  const KEY = 'atlas-v1';
  function load() {
    const d = J(KEY) || {};
    d.name = d.name || ''; d.owned = d.owned || []; d.spent = d.spent || 0; d.bonus = d.bonus || 0; d.pulls = d.pulls || 0;
    d.seen = d.seen || {}; d.plays = d.plays || {}; d.login = d.login || { last: '', streak: 0, total: 0 };
    d.av = d.av || { icon: 'av-dice-0', bg: 'b001', frame: 'f-none' };
    // the old 2D critter icons (i001…) were retired for the 3D avatars: everyone starts again from the starter creatures
    d.owned = d.owned.filter(id => !/^i\d{3}$/.test(id));
    if (!/^av-/.test(d.av.icon || '')) d.av.icon = window.AtlasArt ? AtlasArt.DEFAULT_ICON : 'av-dice-0';
    if (window.AtlasArt) AtlasArt.STARTER.forEach(id => { if (!d.owned.includes(id)) d.owned.push(id); });
    // one-time gift when the 3D avatars replaced the 2D icons (removed icons also lowered the item-collection awards)
    d.gifts = d.gifts || {};
    if (!d.gifts.av3d) { d.gifts.av3d = 1; d.bonus += 2000; save(d); }
    return d;
  }
  // record a finished game played on the portal's 3D table
  function recordPlay(d, id, res) {
    d.plays = d.plays || {}; const p = d.plays[id] = d.plays[id] || { n: 0, w: 0, best: 0 };
    // a solo game's win (a puzzle, a stage, peg solitaire …) is not a win over the AI (2026-11-16): kept apart (sw), so the
    // missions' "beat the AI" counts only real AI games; the 3D-win achievements still count both (w + sw)
    p.n++; if (res.win) { if (res.solo) p.sw = (p.sw || 0) + 1; else { p.w++; p.best = Math.max(p.best, res.level || 0); } }
    save(d);
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  // coins are derived, so nothing can be earned twice: achievements + login bonus + duplicate refunds − spent
  // (2026-11-14) a game's own play rewards, also derived: 上海 pays ¢10 for every ★ won on its stages (atlas/games/shanghai.js)
  // (2026-11-16) ヒット＆ブローのステージ: ¢10 for every ★ (atlas/games/hitblow.js, 'aicoding-hitblow-pz3d' { set: { i: ★ } })
  const hbStars = () => { const d = J('aicoding-hitblow-pz3d') || {}; let n = 0; for (const k in d) if (k[0] !== '_' && d[k] && typeof d[k] === 'object') for (const i in d[k]) n += +d[k][i] || 0; return n; };
  const PLAY_COINS = { hitblow: () => hbStars() * 10, shanghai: () => { const d = J('aicoding-shanghai') || {}; return (starsOf(d.st) + Object.values(d.cs || {}).reduce((a, c) => a + starsOf(c.st), 0)) * 10; } };
  const playCoins = () => Object.values(PLAY_COINS).reduce((s, f) => s + (f() || 0), 0);
  function coins(W, A) {
    const ach = A.filter(a => a.done).reduce((s, a) => s + TIER_COINS[a.tier], 0), pc = playCoins();
    return { earned: ach + W.bonus + pc, balance: ach + W.bonus + pc - W.spent, play: pc };
  }
  const LOGIN_DAY = 30, LOGIN_WEEK = 150;
  function claimLogin(W) {
    const t = ymd(Date.now());
    if (W.login.last === t) return null;
    const y = ymd(Date.now() - DAY);
    W.login.streak = W.login.last === y ? W.login.streak + 1 : 1;
    W.login.last = t; W.login.total++;
    const amt = LOGIN_DAY + (W.login.streak % 7 === 0 ? LOGIN_WEEK : 0);
    W.bonus += amt; save(W);
    return { amt, streak: W.login.streak };
  }

  /* ---------------- gacha & shop ---------------- */
  const GACHA = { one: 100, ten: 900, rates: [0.58, 0.28, 0.10, 0.035, 0.005], refund: [5, 15, 40, 120, 400] };
  const SHOP_PRICE = [80, 200, 500, 1500, 4000];
  function rollRarity(min = 0) {
    let x = Math.random(), r = 0;
    for (; r < 4; r++) { if (x < GACHA.rates[r]) break; x -= GACHA.rates[r]; }
    return Math.max(r, min);
  }
  function pull(W, count) {
    const cost = count === 10 ? GACHA.ten : GACHA.one * count;
    const res = [];
    for (let i = 0; i < count; i++) {
      const rar = rollRarity(count === 10 && i === 9 ? 2 : 0);   // 10-pull: last one SR or better
      const pool = AtlasArt.items.filter(it => it.rar === rar && it.id !== 'f-none' && !it.nogacha);   // (nogacha: the AI bosses' SR — won by beating them)
      const it = pool[Math.floor(Math.random() * pool.length)];
      const dup = W.owned.includes(it.id);
      if (dup) W.bonus += GACHA.refund[rar]; else W.owned.push(it.id);
      res.push({ id: it.id, rar, dup, refund: dup ? GACHA.refund[rar] : 0 });
    }
    W.spent += cost; W.pulls += count; save(W);
    return res;
  }
  // today's shop: 6 items (icons 3 · backgrounds 2 · a frame; one full row on PC, two rows of 3 on phones, 2026-11-06) picked from what you don't own, seeded by date (same for the whole day)
  function shop(W) {
    const t = ymd(Date.now()); let s = 0; for (const ch of t) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    const pool = AtlasArt.items.filter(it => it.rar <= 3 && it.id !== 'f-none' && !it.boss && !it.earn).slice();   // (the AI bosses: gacha / beating them only)
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const kinds = { icon: 3, bg: 2, frame: 1 }, out = [];
    for (const it of pool) if (kinds[it.kind] > 0) { kinds[it.kind]--; out.push({ id: it.id, price: SHOP_PRICE[it.rar] }); }
    return out;
  }
  function buy(W, id, price) { if (W.owned.includes(id)) return false; W.owned.push(id); W.spent += price; save(W); return true; }


  /* ---------------- one player name for every game ----------------
     The portal's profile name is used as the player name in all games: the online games' name keys
     ('<id>-online-name', pushed to their server when the online panel starts) and the daily-ranking
     names of Daily Sudoku / Speed Sudoku / SameGame POP!. A name changed inside a game comes back to the portal. */
  const NAME_GAMES = ['shogi', 'chess', 'reversi', 'checkers', 'go', 'gomoku', 'dots', 'morris', 'backgammon', 'connect4', 'mancala', 'hex', 'tafl', 'xiangqi', 'janggi',
    'agon', 'amazons', 'breakthrough', 'fanorona', 'foxgeese', 'konane', 'latrunculi', 'ludo', 'patolli', 'senet', 'ugolki', 'ur', 'uttt'];
  // a game's name key: '<id>-online-name', except senet ('sn-…') and ultimate tic-tac-toe (konane's server and key);
  // 'atlas-online-name': the portal's own online games (atlas/online3d.js — curling reversi, carrom, crokinole, golf, …)
  const NAME_KEY_OF = { senet: 'sn-online-name', uttt: 'konane-online-name' };
  const nameKey = g => NAME_KEY_OF[g] || g + '-online-name';
  const NAME_KEYS = NAME_GAMES.map(nameKey).concat('atlas-online-name').filter((k, i, a) => a.indexOf(k) === i);
  const cleanName = (n, max) => String(n || '').replace(/[\u0000-\u001f\u007f<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 16);
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // apps: also the JSON save files of the sudoku / SameGame apps — only from the portal (never while that app is open)
  const TAG = '＠PORTAL';   // online games entered from the portal (3D skin) show the player as "name＠PORTAL"
  const untag = n => String(n || '').replace(/[＠@]PORTAL$/i, '');
  const signedIn = () => { try { const A = window.AtlasAccount; return !!(A && A.state && A.state().user); } catch (e) { return false; } };
  function shareName(name, apps, here) {
    name = cleanName(untag(name)); if (!name) return;
    const mine = here && /[?&]skin=atlas/.test(location.search) ? nameKey(here) : '';
    NAME_KEYS.forEach(k => { const v = k === mine ? cleanName(name, 16 - TAG.length) + TAG : name; if (lsGet(k) !== v) lsSet(k, v); });
    if (!apps) return;
    const n12 = name.slice(0, 12);
    const sd = J('mainichi-sudoku-v1'); if (sd && typeof sd === 'object') { sd.prof = sd.prof || {}; if (sd.prof.name !== n12) { sd.prof.name = n12; lsSet('mainichi-sudoku-v1', JSON.stringify(sd)); } }
    const sg = J('samegame-pop-v1'); if (sg && typeof sg === 'object' && sg.name !== n12) { sg.name = n12; lsSet('samegame-pop-v1', JSON.stringify(sg)); }
    const jb = J('jailbreak-slide-v1'); if (jb && typeof jb === 'object' && jb.name !== n12) { jb.name = n12; lsSet('jailbreak-slide-v1', JSON.stringify(jb)); }
    const nb = J('aicoding-nobiru'); if (nb && typeof nb === 'object' && nb.name !== n12) { nb.name = n12; lsSet('aicoding-nobiru', JSON.stringify(nb)); }
    const bh = J('aicoding-blackhole'); if (bh && typeof bh === 'object' && bh.name !== n12) { bh.name = n12; lsSet('aicoding-blackhole', JSON.stringify(bh)); }
    const nmr = J('aicoding-neonmirror'); if (nmr && typeof nmr === 'object' && nmr.name !== n12) { nmr.name = n12; lsSet('aicoding-neonmirror', JSON.stringify(nmr)); }
    const hs = J('aicoding-hashi'); if (hs && typeof hs === 'object' && hs.name !== n12) { hs.name = n12; lsSet('aicoding-hashi', JSON.stringify(hs)); }
    // ゼロイチならべ (2026-12-11, as ほしぞら): signed out, the name set in the game stays
    const zo = signedIn() ? J('aicoding-zeroone') : null; if (zo && typeof zo === 'object' && zo.name !== n12) { zo.name = n12; lsSet('aicoding-zeroone', JSON.stringify(zo)); }
    // ほしぞら (2026-12-11 user「大百科でログインしている場合は大百科の名前に」): only a signed-in player's name follows the portal; signed out, the name set in the game stays
    const qt = signedIn() ? J('aicoding-quilt') : null; if (qt && typeof qt === 'object' && qt.name !== n12) { qt.name = n12; lsSet('aicoding-quilt', JSON.stringify(qt)); }
    // ともしびギャラリー (2026-12-11, as ほしぞら): signed out, the name set in the game stays
    const ga = signedIn() ? J('aicoding-gallery') : null; if (ga && typeof ga === 'object' && ga.name !== n12) { ga.name = n12; lsSet('aicoding-gallery', JSON.stringify(ga)); }
    const ht = signedIn() ? J('aicoding-hotaru') : null; if (ht && typeof ht === 'object' && ht.name !== n12) { ht.name = n12; lsSet('aicoding-hotaru', JSON.stringify(ht)); }
    const pr = signedIn() ? J('aicoding-pearl') : null; if (pr && typeof pr === 'object' && pr.name !== n12) { pr.name = n12; lsSet('aicoding-pearl', JSON.stringify(pr)); }
    const pt = signedIn() ? J('aicoding-potion') : null; if (pt && typeof pt === 'object' && pt.name !== n12) { pt.name = n12; lsSet('aicoding-potion', JSON.stringify(pt)); }
    // サムクロス (2026-12-11, as ほしぞら): signed out, the name set in the game stays
    const sx = signedIn() ? J('aicoding-sumcross') : null; if (sx && typeof sx === 'object' && sx.name !== n12) { sx.name = n12; lsSet('aicoding-sumcross', JSON.stringify(sx)); }
    const cp = signedIn() ? J('aicoding-camp') : null; if (cp && typeof cp === 'object' && cp.name !== n12) { cp.name = n12; lsSet('aicoding-camp', JSON.stringify(cp)); }
    const fl = signedIn() ? J('aicoding-floe') : null; if (fl && typeof fl === 'object' && fl.name !== n12) { fl.name = n12; lsSet('aicoding-floe', JSON.stringify(fl)); }
    const hf = J('aicoding-hitofude'); if (hf && typeof hf === 'object' && hf.name !== n12) { hf.name = n12; lsSet('aicoding-hitofude', JSON.stringify(hf)); }
    const sl = J('aicoding-slither'); if (sl && typeof sl === 'object' && sl.name !== n12) { sl.name = n12; lsSet('aicoding-slither', JSON.stringify(sl)); }
    const mw = J('aicoding-mines'); if (mw && typeof mw === 'object' && mw.name !== n12) { mw.name = n12; lsSet('aicoding-mines', JSON.stringify(mw)); }
  }
  // on a game page: take the portal name now; when the player renames themselves in this game, keep it for the portal too
  (function () {
    const here = (location.pathname.match(/\/([a-z0-9-]+)\/(?:index\.html)?$/) || [])[1];
    if (!here || here === 'atlas' || !NAME_GAMES.includes(here)) return;
    const W0 = J(KEY) || {}, start = cleanName(W0.name);
    if (start) shareName(start, false, here);
    const key = nameKey(here), seen = lsGet(key);
    const back = () => {
      if (lsGet(key) === seen) return;
      const now = cleanName(untag(lsGet(key))); if (!now) return;
      const d = J(KEY) || {}; if (d.name === now) return;
      d.name = now; lsSet(KEY, JSON.stringify(d)); shareName(now, false, here);
    };
    addEventListener('pagehide', back); document.addEventListener('visibilitychange', () => { if (document.hidden) back(); });
  })();
  /* ---------------- one AI rating per game (2026-12-10 ユーザー「vsAIのレートは種目問わず共通にしてほしい」) ----------------
     The rated games against the AI used to keep a rating per 種目 ('<key>:<variant>' beside the standard '<key>': shogi's variants,
     the 3D table's variants / カーリングリバーシ's 種目). They now all play on '<key>'. mergeRated(key) folds the old per-種目 records
     into it once: the rating is the standard game's (or, if it has no games, the most played 種目's), the games / wins / losses add up,
     the histories join (each old game tagged with its 種目, v; fo = folded from another 種目's rating, kept off the curves). Idempotent: S.km remembers how many games of each 種目 were folded in,
     so a 種目 record that comes back from the account sync only adds what is new. A record reset after (S.rs) takes nothing older. */
  function mergeRated(key) {
    const subs = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(key + ':')) subs.push(k); } } catch (e) { return false; }
    if (!subs.length) return false;
    const ok = x => x && typeof x.r === 'number' && isFinite(x.r);
    let M = J(key); if (!ok(M)) M = null;
    const V = subs.map(k => ({ k, v: k.slice(key.length + 1), S: J(k) })).filter(x => ok(x.S) && (x.S.n || 0) > 0);
    let out;
    if (!M || (!(M.n > 0) && !M.rs && !M.km)) {   // nothing on the standard game yet: the most played 種目's rating carries on
      const B = V.slice().sort((a, b) => (b.S.n || 0) - (a.S.n || 0))[0];
      if (!B) { subs.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); return false; }
      out = Object.assign({}, B.S, { hist: (B.S.hist || []).map(h => Object.assign({ v: B.v }, h)), km: { [B.v]: B.S.n || 0 } });
    } else out = Object.assign({}, M, { hist: (M.hist || []).slice(), km: Object.assign({}, M.km || {}) });
    const seen = new Set(out.hist.map(h => h && h.id).filter(Boolean));
    V.forEach(({ v, S }) => {
      const add = (S.n || 0) - (out.km[v] || 0); if (add <= 0) return;
      const H = (S.hist || []).filter(h => h && !seen.has(h.id) && !(out.rs && (h.t || 0) <= out.rs));
      if (!(v in out.km) && !out.rs) { out.n = (out.n || 0) + (S.n || 0); out.w = (out.w || 0) + (S.w || 0); out.l = (out.l || 0) + (S.l || 0); out.d = (out.d || 0) + (S.d || 0); }
      else {   // (after a reset, or games of this 種目 played on another device since it was folded in: only the new games in its history)
        out.n = (out.n || 0) + H.length; H.forEach(h => { if (h.s === 1) out.w = (out.w || 0) + 1; else if (h.s === 0) out.l = (out.l || 0) + 1; else out.d = (out.d || 0) + 1; });
      }
      H.forEach(h => { seen.add(h.id); out.hist.push(Object.assign({ v }, h, { fo: 1 })); });   // (fo: its r was that 種目's own rating — left out of the rating curves)
      out.km[v] = S.n || 0;
    });
    out.hist.sort((a, b) => (a.t || 0) - (b.t || 0)); if (out.hist.length > 100) out.hist = out.hist.slice(-100);
    try { localStorage.setItem(key, JSON.stringify(out)); subs.forEach(k => localStorage.removeItem(k)); } catch (e) { return false; }
    return true;
  }
  window.Atlas = { LANGS, GAMES, MUSEUM, muTouched, muPlayed, CATS, sfxOn, UPDATES, updIds, updText, TAGS, TIER_COINS, GACHA, SHOP_PRICE, badges, badgeText, updatedOn, news, byUpdate, recordPlay, mergeRated, shareName, lastUpdate, progress, allProgress, achievements, load, save, coins, claimLogin, pull, shop, buy, ymd, daysSince };
})();

/* =====================================================================
   Achievement banners (Steam-style) on every page that loads this file —
   the games and the portal. Progress is read from localStorage as the
   games write it; anything newly completed slides in at the corner.
   The first run only records what is already done (no flood of old ones).
   ===================================================================== */
(function () {
  'use strict';
  const A = window.Atlas; if (!A || typeof document === 'undefined' || window.ATLAS_NO_ACH) return;   // ATLAS_NO_ACH: pages that only read the registry (the site's top page)
  const QUIET = /\/atlas\/(index\.html)?$/.test(location.pathname);
  const SEEN = 'atlas-ach-seen', BASE = (document.currentScript && document.currentScript.src) || location.href;
  const getSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || 'null'); } catch (e) { return null; } };
  const setSeen = a => { try { localStorage.setItem(SEEN, JSON.stringify(a)); } catch (e) {} };
  const doneIds = () => { try { return A.achievements().filter(a => a.done); } catch (e) { return []; } };
  let I18N = window.ATLAS_I18N, loading = null;
  const needText = () => I18N ? Promise.resolve() : (loading || (loading = new Promise(res => {
    const s = document.createElement('script'); s.src = new URL('../atlas/i18n.js?v=20261118ach1', BASE).href; s.onload = s.onerror = () => { I18N = window.ATLAS_I18N; res(); }; document.head.appendChild(s);
  })));
  const lang = () => { const raw = document.documentElement.lang || localStorage.getItem('aicoding-lang') || 'ja', lo = raw.toLowerCase(); const l = /^zh-(tw|hk|mo|hant)/.test(lo) ? 'zh-TW' : lo.slice(0, 2); return A.LANGS && A.LANGS.includes(l) ? l : (l in (I18N || {}) ? l : 'en'); };
  const tr = (k, v) => { const L = I18N || {}, l = lang(); let s = (L[l] && L[l][k]) ?? (L.en && L.en[k]) ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
  const MEDAL = [['#e8a46a', '#b8703a'], ['#e3e8f0', '#9aa6b8'], ['#ffd84d', '#d79a1c'], ['#c9f1ff', '#7f8cff']];
  const medal = tier => { const c = MEDAL[tier] || MEDAL[0]; return `<svg viewBox="0 0 46 46" width="46" height="46"><path d="M14 2h7l4 14h-7zM32 2h-7l-4 14h7z" fill="${tier === 3 ? '#a17cff' : '#ff6b6b'}"/><circle cx="23" cy="28" r="15" fill="${c[1]}"/><circle cx="23" cy="27" r="13" fill="${c[0]}"/><path d="M23 19l2.4 5l5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#fff" opacity=".85"/></svg>`; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const UNLOCK = { ja: '実績解除！', en: 'Achievement unlocked!', zh: '成就解锁！', ko: '업적 달성!', es: '¡Logro desbloqueado!', fr: 'Succès débloqué !', pt: 'Conquista desbloqueada!', de: 'Erfolg freigeschaltet!', hi: 'उपलब्धि अनलॉक!', ar: 'تم فتح إنجاز!', ru: 'Достижение получено!', 'zh-TW': '解鎖成就！', id: 'Pencapaian terbuka!', tr: 'Başarım açıldı!' };

  let host = null, queue = [], showing = false;
  function css() {
    const st = document.createElement('style');
    st.textContent = `.atlas-ach{position:fixed;z-index:2147483000;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;pointer-events:none;font-family:'Zen Maru Gothic','Fredoka','Noto Sans Devanagari','Noto Sans Arabic',system-ui,sans-serif}
.atlas-ach .b{pointer-events:auto;display:flex;align-items:center;gap:12px;width:min(360px,calc(100vw - 32px));padding:10px 14px 10px 10px;border-radius:20px;background:#fffdf7;border:2px solid #fff;box-shadow:0 5px 0 #efe3c8,0 18px 34px -14px rgba(60,30,0,.55);color:#2b3044;text-decoration:none;transform:translateX(120%);opacity:0;transition:transform .5s cubic-bezier(.3,1.35,.5,1),opacity .3s;overflow:hidden;position:relative}
.atlas-ach .b.on{transform:none;opacity:1}
.atlas-ach .b.out{transform:translateX(120%);opacity:0;transition:transform .35s ease-in,opacity .35s}
.atlas-ach .b::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.85) 45%,transparent 60%);transform:translateX(-120%);animation:atlasShine 1.1s .45s ease-out forwards;pointer-events:none}
@keyframes atlasShine{to{transform:translateX(120%)}}
.atlas-ach .md{flex:none;width:46px;height:46px;animation:atlasPop .6s .25s cubic-bezier(.3,1.6,.5,1) both}
@keyframes atlasPop{from{transform:scale(.3) rotate(-30deg)}to{transform:none}}
.atlas-ach .tx{flex:1;min-width:0;line-height:1.3}
.atlas-ach .k{font-size:11px;font-weight:900;letter-spacing:.08em;color:#e09a00}
.atlas-ach .n{font-size:15px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.atlas-ach .g{display:flex;align-items:center;gap:5px;font-size:11.5px;color:#6a7088;font-weight:700}
.atlas-ach .g img{width:16px;height:16px;border-radius:4px}
.atlas-ach .c{flex:none;display:flex;align-items:center;gap:4px;font:700 15px 'Fredoka',sans-serif;color:#a66a00;background:#fff3c4;border-radius:99px;padding:4px 10px 4px 5px}
.atlas-ach .c i{width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a8,#ffc928 45%,#e09a00)}
[dir=rtl] .atlas-ach{right:auto;left:max(16px,env(safe-area-inset-left))}[dir=rtl] .atlas-ach .b{transform:translateX(-120%)}[dir=rtl] .atlas-ach .b.on{transform:none}
@media (max-width:600px){.atlas-ach{right:50%;bottom:auto;top:max(10px,var(--sat,env(safe-area-inset-top)));transform:translateX(50%)}.atlas-ach .b{transform:translateY(-140%)}.atlas-ach .b.out{transform:translateY(-140%)}}
/* (2026-12-04 ユーザー「戻るボタンが効かない」) on phones the toast lies over the header (‹ ホーム …): a tap goes through it to the button
   under it, never to the portal; leaving, it never catches a tap */
.atlas-ach .b.out{pointer-events:none}
@media (max-width:600px),(pointer:coarse){.atlas-ach .b{pointer-events:none}}`;
    document.head.appendChild(st);
  }
  function chime() {   // a soft two-note chime; skipped silently where audio isn't allowed yet
    try {
      if (A.sfxOn && !A.sfxOn()) return;
      const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state !== 'running') return;
      [[784, 0], [1175, .11]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(), t = C.currentTime + d; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(C.destination); o.start(t); o.stop(t + .55); });
    } catch (e) {}
  }
  addEventListener('pointerdown', () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); } catch (e) {} }, { once: true, capture: true });
  function next() {
    if (showing || !queue.length) return;
    // (2026-12-05) a page may hold the toasts while a dialog of its own is open (window.atlasAchHold() → true): they come after it closes
    if (typeof window.atlasAchHold === 'function' && window.atlasAchHold()) { clearTimeout(next.t); next.t = setTimeout(next, 700); return; }
    showing = true;
    const a = queue.shift();
    needText().then(() => {
      if (!host) { css(); host = document.createElement('div'); host.className = 'atlas-ach'; document.body.appendChild(host); }
      const g = a.gid && A.GAMES.find(x => x.id === a.gid), l = lang();
      const portal = new URL('../atlas/#ach', BASE).href;
      const b = document.createElement('a'); b.className = 'b'; b.href = portal; b.setAttribute('role', 'status');
      b.innerHTML = `<span class="md">${medal(a.tier)}</span><span class="tx"><span class="k">${UNLOCK[l] || UNLOCK.en}</span><div class="n">${esc(tr('a.' + a.key, { n: a.n != null ? a.n.toLocaleString() : '' }))}</div>${g ? `<span class="g"><img src="${new URL('../' + g.icon, BASE).href}" alt="">${esc(g.name[l] || g.name.en)}</span>` : ''}</span><span class="c"><i></i>+${A.TIER_COINS[a.tier]}</span>`;
      host.appendChild(b); chime();
      requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on')));
      const hide = () => { b.classList.add('out'); setTimeout(() => { b.remove(); showing = false; next(); }, 380); };
      const tm = setTimeout(hide, 4600); b.onmouseenter = () => clearTimeout(tm);
      // (2026-12-06) a dialog opened while the toast shows: the toast steps back and comes again after it (the page's atlasAchHold)
      if (typeof window.atlasAchHold === 'function') { const iv = setInterval(() => { if (!b.isConnected) { clearInterval(iv); return; } if (window.atlasAchHold()) { clearInterval(iv); clearTimeout(tm); b.remove(); queue.unshift(a); showing = false; next(); } }, 300); }
      b.onmouseleave = () => setTimeout(hide, 1200);
    });
  }
  function check(force) {
    if (document.hidden && force !== true) return;
    const done = doneIds(), seen = getSeen();
    if (!seen) { setSeen(done.map(a => a.id)); return; }          // first run on this device: just remember
    const S = new Set(seen), fresh = done.filter(a => !S.has(a.id));
    if (!fresh.length) return;
    fresh.forEach(a => S.add(a.id)); setSeen([...S]);
    if (QUIET) return;                                              // the portal shows its own "new achievements" sheet
    fresh.sort((x, y) => y.tier - x.tier).slice(0, 4).forEach(a => queue.push(a));
    next();
  }
  window.AtlasAchievements = { check };
  // (2026-12-03 perf) the portal (QUIET) shows its own sheet: no 2.5 s poll there (1,600+ awards worked out each time) — it only
  // remembers what is done when the page is left or put behind (check(true): also while hidden), so a game page opened next
  // doesn't announce them again
  const start = () => { check(); if (QUIET) { addEventListener('pagehide', () => check(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) check(true); }); }
    else setInterval(check, 2500); addEventListener('storage', e => { if (!e.key || e.key !== SEEN) setTimeout(check, 50); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 300); }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 800)); else setTimeout(start, 800);
})();

/* =====================================================================
   Drag to scroll (2026-11-20): rows that scroll sideways (tag chips,
   tabs, carousels …) can be dragged left / right with the mouse on
   every page that loads this file. Touch keeps its own native swipe.
   A drag of more than a few px swallows the click that follows it.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof document === 'undefined' || window.__atlasDragX) return; window.__atlasDragX = 1;
  const row = el => { for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
    if (el.scrollWidth <= el.clientWidth + 2) continue;
    const cs = getComputedStyle(el); if (!/(auto|scroll)/.test(cs.overflowX)) continue;
    if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) return null;   // two-way scrollers (a page, a sheet): leave them
    return el; } return null; };
  let d = null, eat = false;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('input,textarea,select,canvas,[contenteditable],[draggable=true]')) return;
    const r = row(e.target); if (!r) return;
    d = { r, x: e.clientX, s: r.scrollLeft, m: false, id: e.pointerId };
  }, true);
  addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.m) { if (Math.abs(dx) < 6) return; d.m = true; d.sb = d.r.style.scrollBehavior; d.ss = d.r.style.scrollSnapType; d.r.style.scrollBehavior = 'auto'; d.r.style.scrollSnapType = 'none'; document.documentElement.style.cursor = 'grabbing'; document.documentElement.style.userSelect = 'none'; }
    d.r.scrollLeft = d.s - dx; e.preventDefault();
  }, { passive: false });
  const end = () => { if (!d) return; if (d.m) { eat = true; setTimeout(() => { eat = false; }, 0); d.r.style.scrollBehavior = d.sb || ''; d.r.style.scrollSnapType = d.ss || ''; document.documentElement.style.cursor = ''; document.documentElement.style.userSelect = ''; } d = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  document.addEventListener('click', e => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('dragstart', e => { if (d) e.preventDefault(); }, true);   // (links / images in the row would start a native drag)
})();
