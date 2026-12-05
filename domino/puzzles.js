/* 詰めドミノ — the puzzles at play (domino/puzzles.js), for the 3D table (atlas/games/domino.js) and the 2D page.
   Data: domino/puzzles-data.js (window.DOMINO_PZ, made by tools/gen_puzzles.js, every one checked by the solver).
   Rules of the puzzles (claude/puzzle-collection-spec.md): every hand is open, nobody draws. You may play any move up to
   the par — a move that misses is not called a mistake on the spot; the other side answers with its best defence (the
   solver) and the hand goes on until the par is used up. Reached within the par: cleared (★3 with no hint, ★2 with a hint,
   ★1 after the answer). Stages of 10 per theme (入門 → 名人); a stage opens when 6 of the one before are cleared.
   Progress: 'aicoding-domino-puzzles' { id: stars }, today's puzzle 'aicoding-domino-daily' { last, streak, best, days }.
   DominoPuzzles.get(id) → PZ (the adapter's contract) · list() · themes · TX · daily() · sheet(lang, go, opts) */
(function (root) {
  'use strict';
  const KEY = 'aicoding-domino-puzzles', DKEY = 'aicoding-domino-daily';
  const L = (o) => o;
  // texts (14 languages)
  const TX = {
    ja: { out: '出し切れ', win: '止めて勝て', score: '最大得点', pair: 'ペアで上がれ', outD: 'パスせずに手牌を全部出し切ろう。相手は止めに来る。', winD: 'このハンドに勝とう。上がるか、行き詰まりで残りの目を少なく。', scoreD: '山は空。両端の合計を5の倍数にして点を稼ごう。', pairD: '4人の手は全部見えている。パートナーと協力して先に上がろう。',
      gOut: 'あと{n}手で全部出し切ろう（パスはできない）', gWin: '{n}手以内にこのハンドに勝とう', gScore: 'あと{n}手で{x}点以上取ろう（山は空）', gPair: 'パートナーと協力して{n}手以内に上がろう',
      left: 'あと{n}手', clear: 'クリア！', fail: '届かなかった…', ok: '目標達成！', again: 'もう一度', next: '次の問題', list: '問題一覧', daily: '今日の一問', streak: '{n}日連続', stage: ['入門', '初級', '中級', '上級', '名人'], lock: '前のステージで6問クリアすると開く', cleared: '{a}/{b} クリア', par: '基準 {n}手', title: '{t} {n}', yourTeam: 'あなたのチーム', answer: '答え', hintSay: '光っている牌から始めてみよう', why0: '相手が止めてきた。残りの手では届かない', close: '閉じる' },
    en: { out: 'Play Out', win: 'Block & Win', score: 'Top Score', pair: 'Partners Out', outD: 'Play every tile without passing — the rival will try to block you.', winD: 'Win the hand: go out, or block it with fewer pips.', scoreD: 'The boneyard is empty. Make the ends add up to a multiple of 5.', pairD: 'All four hands are open. Work with your partner to go out first.',
      gOut: 'Play out all your tiles in {n} turns (no passing)', gWin: 'Win this hand within {n} turns', gScore: 'Score {x} or more in your next {n} turns (empty boneyard)', gPair: 'Go out with your partner within {n} turns',
      left: '{n} turns left', clear: 'Solved!', fail: 'Not this time…', ok: 'Goal reached!', again: 'Retry', next: 'Next puzzle', list: 'All puzzles', daily: 'Daily puzzle', streak: '{n}-day streak', stage: ['Starter', 'Easy', 'Medium', 'Hard', 'Master'], lock: 'Solve 6 in the stage before to open', cleared: '{a}/{b} solved', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Your team', answer: 'Answer', hintSay: 'Start with the glowing tile', why0: 'The rival blocked you — not enough turns left', close: 'Close' },
    zh: { out: '出完手牌', win: '堵死取胜', score: '最高得分', pair: '搭档出完', outD: '不能过牌，把手牌全部出完。对手会设法堵你。', winD: '赢下这一局：出完，或堵死时剩余点数更少。', scoreD: '牌堆已空。让两端之和成为5的倍数来得分。', pairD: '四家的牌全部公开。与搭档合作先出完。',
      gOut: '在{n}步内出完全部手牌（不能过牌）', gWin: '在{n}步内赢下这一局', gScore: '接下来{n}步内拿到{x}分以上（牌堆已空）', gPair: '与搭档合作在{n}步内出完',
      left: '还剩{n}步', clear: '成功！', fail: '这次没成功…', ok: '达成目标！', again: '再试一次', next: '下一题', list: '题目列表', daily: '每日一题', streak: '连续{n}天', stage: ['入门', '初级', '中级', '高级', '大师'], lock: '上一阶段解出6题后开放', cleared: '已解{a}/{b}', par: '标准{n}步', title: '{t} {n}', yourTeam: '你的队伍', answer: '答案', hintSay: '从发光的骨牌开始试试', why0: '对手堵住了，剩下的步数不够', close: '关闭' },
    'zh-TW': { out: '出完手牌', win: '堵死取勝', score: '最高得分', pair: '搭檔出完', outD: '不能過牌，把手牌全部出完。對手會設法堵你。', winD: '贏下這一局：出完，或堵死時剩餘點數更少。', scoreD: '牌堆已空。讓兩端之和成為5的倍數來得分。', pairD: '四家的牌全部公開。與搭檔合作先出完。',
      gOut: '在{n}步內出完全部手牌（不能過牌）', gWin: '在{n}步內贏下這一局', gScore: '接下來{n}步內拿到{x}分以上（牌堆已空）', gPair: '與搭檔合作在{n}步內出完',
      left: '還剩{n}步', clear: '成功！', fail: '這次沒成功…', ok: '達成目標！', again: '再試一次', next: '下一題', list: '題目列表', daily: '每日一題', streak: '連續{n}天', stage: ['入門', '初級', '中級', '高級', '大師'], lock: '上一階段解出6題後開放', cleared: '已解{a}/{b}', par: '標準{n}步', title: '{t} {n}', yourTeam: '你的隊伍', answer: '答案', hintSay: '從發光的骨牌開始試試', why0: '對手堵住了，剩下的步數不夠', close: '關閉' },
    ko: { out: '다 내기', win: '막고 이기기', score: '최고 득점', pair: '짝과 나기', outD: '패스 없이 손패를 모두 내세요. 상대가 막으려 합니다.', winD: '이 판을 이기세요. 다 내거나, 막혔을 때 남은 눈을 더 적게.', scoreD: '더미는 비었습니다. 양 끝의 합을 5의 배수로 만들어 점수를 얻으세요.', pairD: '네 명의 패가 모두 보입니다. 짝과 힘을 합쳐 먼저 나세요.',
      gOut: '{n}수 안에 손패를 모두 내기 (패스 불가)', gWin: '{n}수 안에 이 판을 이기기', gScore: '다음 {n}수 안에 {x}점 이상 (더미 없음)', gPair: '짝과 함께 {n}수 안에 나기',
      left: '{n}수 남음', clear: '성공!', fail: '이번엔 실패…', ok: '목표 달성!', again: '다시 하기', next: '다음 문제', list: '문제 목록', daily: '오늘의 문제', streak: '{n}일 연속', stage: ['입문', '초급', '중급', '상급', '명인'], lock: '이전 단계에서 6문제를 풀면 열려요', cleared: '{a}/{b} 성공', par: '기준 {n}수', title: '{t} {n}', yourTeam: '우리 팀', answer: '정답', hintSay: '빛나는 패부터 내 보세요', why0: '상대가 막았어요. 남은 수로는 부족해요', close: '닫기' },
    es: { out: 'Vaciar la mano', win: 'Trancar y ganar', score: 'Máxima puntuación', pair: 'Dominar en pareja', outD: 'Juega todas tus fichas sin pasar; el rival intentará trancarte.', winD: 'Gana la mano: domina, o tranca con menos puntos.', scoreD: 'El pozo está vacío. Haz que los extremos sumen un múltiplo de 5.', pairD: 'Las cuatro manos están a la vista. Colabora con tu pareja para dominar primero.',
      gOut: 'Juega todas tus fichas en {n} turnos (sin pasar)', gWin: 'Gana esta mano en {n} turnos', gScore: 'Consigue {x} o más en tus próximos {n} turnos (pozo vacío)', gPair: 'Domina con tu pareja en {n} turnos',
      left: 'Quedan {n}', clear: '¡Resuelto!', fail: 'Esta vez no…', ok: '¡Objetivo cumplido!', again: 'Reintentar', next: 'Siguiente', list: 'Todos los problemas', daily: 'Problema del día', streak: '{n} días seguidos', stage: ['Inicial', 'Fácil', 'Medio', 'Difícil', 'Maestro'], lock: 'Resuelve 6 de la etapa anterior para abrirla', cleared: '{a}/{b} resueltos', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Tu pareja', answer: 'Solución', hintSay: 'Empieza por la ficha que brilla', why0: 'El rival te trancó: no quedan turnos suficientes', close: 'Cerrar' },
    fr: { out: 'Tout poser', win: 'Bloquer et gagner', score: 'Score maximum', pair: 'Sortir à deux', outD: 'Pose tous tes dominos sans passer : l’adversaire va tenter de te bloquer.', winD: 'Gagne la manche : domine, ou bloque avec moins de points.', scoreD: 'La pioche est vide. Fais que les bouts totalisent un multiple de 5.', pairD: 'Les quatre jeux sont visibles. Aide ton partenaire pour sortir le premier.',
      gOut: 'Pose tout en {n} tours (sans passer)', gWin: 'Gagne cette manche en {n} tours', gScore: 'Marque {x} ou plus dans tes {n} prochains tours (pioche vide)', gPair: 'Sors avec ton partenaire en {n} tours',
      left: 'Encore {n}', clear: 'Réussi !', fail: 'Pas cette fois…', ok: 'Objectif atteint !', again: 'Réessayer', next: 'Suivant', list: 'Tous les problèmes', daily: 'Problème du jour', streak: '{n} jours d’affilée', stage: ['Débutant', 'Facile', 'Moyen', 'Difficile', 'Maître'], lock: 'Réussis-en 6 dans l’étape précédente', cleared: '{a}/{b} réussis', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Ton équipe', answer: 'Solution', hintSay: 'Commence par le domino qui brille', why0: 'L’adversaire t’a bloqué : plus assez de tours', close: 'Fermer' },
    pt: { out: 'Bater a mão', win: 'Trancar e vencer', score: 'Pontuação máxima', pair: 'Bater em dupla', outD: 'Jogue todas as peças sem passar — o rival vai tentar trancar você.', winD: 'Vença a mão: bata, ou tranque com menos pontos.', scoreD: 'O monte está vazio. Faça as pontas somarem um múltiplo de 5.', pairD: 'As quatro mãos estão abertas. Jogue com seu parceiro para bater primeiro.',
      gOut: 'Jogue todas as peças em {n} vezes (sem passar)', gWin: 'Vença esta mão em {n} vezes', gScore: 'Faça {x} ou mais nas próximas {n} vezes (monte vazio)', gPair: 'Bata com seu parceiro em {n} vezes',
      left: 'Faltam {n}', clear: 'Resolvido!', fail: 'Não deu desta vez…', ok: 'Objetivo cumprido!', again: 'Tentar de novo', next: 'Próximo', list: 'Todos os problemas', daily: 'Problema do dia', streak: '{n} dias seguidos', stage: ['Inicial', 'Fácil', 'Médio', 'Difícil', 'Mestre'], lock: 'Resolva 6 da fase anterior para abrir', cleared: '{a}/{b} resolvidos', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Sua dupla', answer: 'Resposta', hintSay: 'Comece pela peça que brilha', why0: 'O rival trancou você — não restam vezes suficientes', close: 'Fechar' },
    de: { out: 'Ausspielen', win: 'Blocken & siegen', score: 'Höchste Punktzahl', pair: 'Zu zweit raus', outD: 'Spiel alle Steine aus, ohne zu passen – der Gegner versucht zu blockieren.', winD: 'Gewinne die Runde: geh raus oder blockiere mit weniger Augen.', scoreD: 'Der Talon ist leer. Bring die Enden auf ein Vielfaches von 5.', pairD: 'Alle vier Hände sind offen. Geh mit deinem Partner zuerst raus.',
      gOut: 'Spiel alle Steine in {n} Zügen aus (kein Passen)', gWin: 'Gewinne diese Runde in {n} Zügen', gScore: 'Hol {x} oder mehr in deinen nächsten {n} Zügen (Talon leer)', gPair: 'Geh mit deinem Partner in {n} Zügen raus',
      left: 'Noch {n}', clear: 'Gelöst!', fail: 'Diesmal nicht…', ok: 'Ziel erreicht!', again: 'Nochmal', next: 'Nächste Aufgabe', list: 'Alle Aufgaben', daily: 'Tagesaufgabe', streak: '{n} Tage in Folge', stage: ['Einstieg', 'Leicht', 'Mittel', 'Schwer', 'Meister'], lock: 'Löse 6 in der Stufe davor', cleared: '{a}/{b} gelöst', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Dein Team', answer: 'Lösung', hintSay: 'Fang mit dem leuchtenden Stein an', why0: 'Der Gegner hat blockiert – die Züge reichen nicht mehr', close: 'Schließen' },
    ru: { out: 'Выложить всё', win: 'Запереть и выиграть', score: 'Максимум очков', pair: 'Выйти парой', outD: 'Выложите все кости, не пропуская ход. Соперник будет запирать.', winD: 'Выиграйте партию: выйдите или заприте игру с меньшим числом очков.', scoreD: 'Базар пуст. Сделайте сумму концов кратной 5.', pairD: 'Все четыре руки открыты. Вместе с партнёром выйдите первыми.',
      gOut: 'Выложите все кости за {n} ходов (без пропусков)', gWin: 'Выиграйте эту партию за {n} ходов', gScore: 'Наберите {x} или больше за {n} ходов (базар пуст)', gPair: 'Выйдите с партнёром за {n} ходов',
      left: 'Осталось {n}', clear: 'Решено!', fail: 'Не вышло…', ok: 'Цель достигнута!', again: 'Ещё раз', next: 'Следующая', list: 'Все задачи', daily: 'Задача дня', streak: '{n} дн. подряд', stage: ['Старт', 'Легко', 'Средне', 'Сложно', 'Мастер'], lock: 'Решите 6 задач предыдущего этапа', cleared: 'Решено {a}/{b}', par: 'Норма {n}', title: '{t} {n}', yourTeam: 'Ваша пара', answer: 'Ответ', hintSay: 'Начните со светящейся кости', why0: 'Соперник запер игру — ходов не хватает', close: 'Закрыть' },
    tr: { out: 'Elini bitir', win: 'Kilitle ve kazan', score: 'En yüksek puan', pair: 'Eşinle bitir', outD: 'Pas geçmeden tüm taşlarını oyna. Rakip seni kilitlemeye çalışacak.', winD: 'Eli kazan: bitir ya da kilitlendiğinde daha az sayıyla kal.', scoreD: 'Yığın boş. Uçların toplamını 5’in katı yap.', pairD: 'Dört elin hepsi açık. Eşinle birlikte önce bitir.',
      gOut: '{n} hamlede tüm taşlarını oyna (pas yok)', gWin: 'Bu eli {n} hamlede kazan', gScore: 'Sonraki {n} hamlede {x} veya daha fazla puan al (yığın boş)', gPair: 'Eşinle {n} hamlede bitir',
      left: '{n} hamle kaldı', clear: 'Çözüldü!', fail: 'Bu sefer olmadı…', ok: 'Hedefe ulaşıldı!', again: 'Tekrar', next: 'Sonraki', list: 'Tüm bulmacalar', daily: 'Günün bulmacası', streak: '{n} gün üst üste', stage: ['Başlangıç', 'Kolay', 'Orta', 'Zor', 'Usta'], lock: 'Önceki aşamada 6 tane çöz', cleared: '{a}/{b} çözüldü', par: 'Hedef {n}', title: '{t} {n}', yourTeam: 'Takımın', answer: 'Çözüm', hintSay: 'Parlayan taştan başla', why0: 'Rakip kilitledi — yeterli hamle kalmadı', close: 'Kapat' },
    id: { out: 'Habiskan kartu', win: 'Kunci dan menang', score: 'Skor tertinggi', pair: 'Habis berpasangan', outD: 'Mainkan semua kartu tanpa lewat. Lawan akan mencoba menguncimu.', winD: 'Menangkan ronde: habiskan kartu, atau saat terkunci punya mata lebih sedikit.', scoreD: 'Tumpukan kosong. Buat jumlah kedua ujung kelipatan 5.', pairD: 'Keempat tangan terbuka. Bekerja sama dengan pasangan untuk habis duluan.',
      gOut: 'Habiskan semua kartu dalam {n} giliran (tanpa lewat)', gWin: 'Menangkan ronde ini dalam {n} giliran', gScore: 'Dapatkan {x} atau lebih dalam {n} giliran (tumpukan kosong)', gPair: 'Habiskan kartu bersama pasangan dalam {n} giliran',
      left: 'Sisa {n}', clear: 'Berhasil!', fail: 'Belum berhasil…', ok: 'Target tercapai!', again: 'Ulangi', next: 'Soal berikutnya', list: 'Semua soal', daily: 'Soal harian', streak: '{n} hari berturut-turut', stage: ['Pemula', 'Mudah', 'Sedang', 'Sulit', 'Master'], lock: 'Selesaikan 6 soal di tahap sebelumnya', cleared: '{a}/{b} selesai', par: 'Par {n}', title: '{t} {n}', yourTeam: 'Timmu', answer: 'Jawaban', hintSay: 'Mulailah dari kartu yang bersinar', why0: 'Lawan menguncimu — giliran tidak cukup', close: 'Tutup' },
    hi: { out: 'सारी गोटियाँ चलो', win: 'रोको और जीतो', score: 'सबसे ज़्यादा अंक', pair: 'साथी के साथ निकलो', outD: 'बिना पास किए अपनी सारी गोटियाँ चलो। विरोधी रोकने की कोशिश करेगा।', winD: 'यह हाथ जीतो: सब चल दो, या रुकने पर कम बिंदु रखो।', scoreD: 'ढेर खाली है। दोनों सिरों का जोड़ 5 का गुणज बनाओ।', pairD: 'चारों के पत्ते खुले हैं। साथी के साथ मिलकर पहले निकलो।',
      gOut: '{n} चालों में सारी गोटियाँ चलो (पास नहीं)', gWin: '{n} चालों में यह हाथ जीतो', gScore: 'अगली {n} चालों में {x} या ज़्यादा अंक लो (ढेर खाली)', gPair: 'साथी के साथ {n} चालों में निकलो',
      left: '{n} चालें बाकी', clear: 'हल हो गया!', fail: 'इस बार नहीं…', ok: 'लक्ष्य पूरा!', again: 'फिर से', next: 'अगली पहेली', list: 'सभी पहेलियाँ', daily: 'आज की पहेली', streak: 'लगातार {n} दिन', stage: ['शुरुआत', 'आसान', 'मध्यम', 'कठिन', 'उस्ताद'], lock: 'पिछले चरण में 6 हल करो', cleared: '{a}/{b} हल', par: 'मानक {n}', title: '{t} {n}', yourTeam: 'आपकी टीम', answer: 'उत्तर', hintSay: 'चमकती गोटी से शुरू करो', why0: 'विरोधी ने रोक दिया — चालें काफ़ी नहीं', close: 'बंद करें' },
    ar: { out: 'أنهِ قطعك', win: 'أغلق واربح', score: 'أعلى نتيجة', pair: 'اخرج مع شريكك', outD: 'العب كل قطعك دون أن تمرّر، والخصم سيحاول إغلاق اللعب.', winD: 'اربح الجولة: أنهِ قطعك، أو أغلق اللعب ونقاطك أقل.', scoreD: 'المخزن فارغ. اجعل مجموع الطرفين من مضاعفات 5.', pairD: 'الأيدي الأربع مكشوفة. تعاون مع شريكك لتخرجا أولًا.',
      gOut: 'العب كل قطعك خلال {n} أدوار (بلا تمرير)', gWin: 'اربح هذه الجولة خلال {n} أدوار', gScore: 'اجمع {x} نقطة أو أكثر في أدوارك الـ{n} القادمة (المخزن فارغ)', gPair: 'اخرج مع شريكك خلال {n} أدوار',
      left: 'بقي {n}', clear: 'تم الحل!', fail: 'ليس هذه المرة…', ok: 'تحقق الهدف!', again: 'أعد المحاولة', next: 'اللغز التالي', list: 'كل الألغاز', daily: 'لغز اليوم', streak: '{n} أيام متتالية', stage: ['مبتدئ', 'سهل', 'متوسط', 'صعب', 'خبير'], lock: 'حُلّ 6 في المرحلة السابقة لتُفتح', cleared: 'حُلّ {a}/{b}', par: 'المعيار {n}', title: '{t} {n}', yourTeam: 'فريقك', answer: 'الحل', hintSay: 'ابدأ بالقطعة المضيئة', why0: 'أغلق الخصم اللعب — لم تعد الأدوار كافية', close: 'إغلاق' },
  };
  const tx = (lang, k, v) => { const o = TX[lang] || TX.en; let s = o[k] != null ? o[k] : TX.en[k]; if (typeof s === 'string' && v) s = s.replace(/\{(\w+)\}/g, (_, q) => v[q] != null ? v[q] : ''); return s; };
  // メキシカン・トレイン (2026-11-30)
  Object.assign(TX["ja"], {"mt": "トレイン", "mtD": "メキシカン・トレイン：手牌をすべて出し切ろう。ダブルはふさいでから次へ。相手は止めに来る。", "gMt": "{n}回の手番で手牌を全部出し切ろう"});
  Object.assign(TX["en"], {"mt": "Train", "mtD": "Mexican Train: play out your whole hand. Cover every double first. The rival will try to stop you.", "gMt": "Play out your hand within {n} of your turns"});
  Object.assign(TX["zh"], {"mt": "墨西哥火车", "mtD": "墨西哥火车：把手牌全部出完。双牌必须先封上。对手会设法阻止你。", "gMt": "在你的{n}个回合内出完手牌"});
  Object.assign(TX["zh-TW"], {"mt": "墨西哥火車", "mtD": "墨西哥火車：把手牌全部出完。雙牌必須先封上。對手會設法阻止你。", "gMt": "在你的{n}個回合內出完手牌"});
  Object.assign(TX["ko"], {"mt": "트레인", "mtD": "멕시칸 트레인: 손패를 모두 내세요. 더블은 먼저 막아야 합니다. 상대가 막으려 합니다.", "gMt": "내 차례 {n}번 안에 손패를 모두 내기"});
  Object.assign(TX["es"], {"mt": "Tren", "mtD": "Tren mexicano: coloca toda tu mano. Cubre antes cada doble. El rival intentará frenarte.", "gMt": "Coloca toda tu mano en {n} de tus turnos"});
  Object.assign(TX["fr"], {"mt": "Train", "mtD": "Train mexicain : posez toute votre main. Couvrez d’abord chaque double. L’adversaire tentera de vous bloquer.", "gMt": "Posez toute votre main en {n} de vos tours"});
  Object.assign(TX["pt"], {"mt": "Trem", "mtD": "Trem mexicano: baixe a mão inteira. Cubra antes cada bucha. O adversário tentará impedir.", "gMt": "Baixe a mão inteira em {n} das suas vezes"});
  Object.assign(TX["de"], {"mt": "Zug", "mtD": "Mexican Train: Leg deine ganze Hand ab. Jeder Pasch muss zuerst bedient werden. Der Gegner will dich stoppen.", "gMt": "Leg deine Hand in {n} deiner Züge ab"});
  Object.assign(TX["ru"], {"mt": "Поезд", "mtD": "Мексиканский поезд: выложите всю руку. Каждый дубль сначала закрывают. Соперник попробует помешать.", "gMt": "Выложите всю руку за {n} своих ходов"});
  Object.assign(TX["tr"], {"mt": "Tren", "mtD": "Meksika Treni: elindeki tüm taşları bitir. Her çifti önce kapat. Rakip seni durdurmaya çalışacak.", "gMt": "Elini {n} sıranda bitir"});
  Object.assign(TX["id"], {"mt": "Kereta", "mtD": "Kereta Meksiko: habiskan semua kartumu. Tutup dulu setiap balak. Lawan akan berusaha menghalangi.", "gMt": "Habiskan kartumu dalam {n} giliranmu"});
  Object.assign(TX["hi"], {"mt": "ट्रेन", "mtD": "मैक्सिकन ट्रेन: अपनी सारी गोटियाँ चल दें। हर जोड़ा पहले ढकना होगा। विरोधी रोकने की कोशिश करेगा।", "gMt": "अपनी {n} बारियों में सारी गोटियाँ चल दें"});
  Object.assign(TX["ar"], {"mt": "القطار", "mtD": "القطار المكسيكي: العب كل أحجارك. غطِّ كل دُشّ أولًا. سيحاول الخصم إيقافك.", "gMt": "العب كل أحجارك خلال {n} من أدوارك"});
  const THEMES = ['out', 'win', 'score', 'pair', 'mt'];   // (mt: メキシカン・トレイン, ../domino/mexpuzzles-data.js)
  const all = () => (root.DOMINO_PZ || []).concat(root.DOMINO_MTPZ || []);
  const byId = id => all().find(p => p.id === id);
  const list = th => all().filter(p => p.theme === th);
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveStar(id, st) { const o = load(); if (!(o[id] >= st)) { o[id] = st; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} } }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // today's puzzle: a medium one, a different theme every day
  function dailyId(day) { day = day || today(); let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; const th = THEMES[h % THEMES.length], L = list(th); if (!L.length) return null; const lo = Math.floor(L.length * .2), hi = Math.floor(L.length * .8); return L[lo + (h >>> 3) % Math.max(1, hi - lo)].id; }
  function dread() { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } }
  function dailyMark() { const o = dread(), d = today(); if (o.last === d) return; const y = new Date(Date.now() - 864e5), yd = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); o.streak = o.last === yd ? (o.streak || 0) + 1 : 1; o.best = Math.max(o.best || 0, o.streak); o.last = d; o.days = o.days || {}; o.days[d] = 1; try { localStorage.setItem(DKEY, JSON.stringify(o)); } catch (e) {} }
  const dailyDone = () => dread().last === today();
  const stageOpen = (th, s) => { if (s === 0) return true; const L = list(th), o = load(); let c = 0; for (let i = (s - 1) * 10; i < s * 10 && i < L.length; i++) if (o[L[i].id] > 0) c++; return c >= 6; };
  function firstOpen() { const o = load(); for (const th of THEMES) { const L = list(th); for (let i = 0; i < L.length; i++) if (!(o[L[i].id] > 0) && stageOpen(th, Math.floor(i / 10))) return L[i].id; } return all()[0] && all()[0].id; }
  const nextOf = id => { const p = byId(id); if (!p) return null; const L = list(p.theme), i = L.indexOf(p); return L[i + 1] ? L[i + 1].id : null; };
  const numOf = p => list(p.theme).indexOf(p) + 1;

  /* the adapter's puzzle object */
  function get(id) {
    const P = byId(id || firstOpen()); if (!P) return null;
    if (P.r === 'mex') return getMT(P);
    const goal = P.goal, size = { block: 20, draw: 10, fives: 30, partner: 40 }[P.r] + P.n;
    let G0 = null, myTurns = 0, hints = 0, answered = false, gain0 = 0, missed = false;
    const team = () => 0;
    const PZ = {
      id: P.id, open: true, size, P,
      title: lang => tx(lang, 'title', { t: tx(lang, P.theme), n: numOf(P) }),
      goalText: lang => tx(lang, { out: 'gOut', win: 'gWin', score: 'gScore', pair: 'gPair' }[P.theme], { n: goal.par, x: goal.x }),
      leftText: lang => tx(lang, 'left', { n: Math.max(0, goal.par - myTurns) }),
      setup(D, M) {
        const G = D.newHand(M, Math.random, { hands: P.h0, bone: P.bone0, lead: P.lead, forced: P.forced });
        for (const [s, id, k] of P.seq) { G.turn = s; D.apply(G, id === 'p' ? { t: 'pass' } : id === 'd' ? { t: 'draw' } : { t: 'play', id, k }); }
        if (P.noBone || P.r === 'block' || P.r === 'partner') G.bone = P.noBone ? [] : G.bone;
        G0 = G; myTurns = 0; gain0 = G.pts[0]; M.G = G; return G;
      },
      // the other side's best defence, your partner's best help (the solver); a still forced move is played as it is
      reply(D, AI, G) { const S = root.DominoSolver, L = D.legal(G); if (L.length === 1) return L[0]; const R = S.rank(G, Object.assign({}, goal, { par: Math.max(0, goal.par - myTurns) }), 0); return (R[0] && R[0].m) || L[0]; },
      hint(D, AI, G) { hints++; const S = root.DominoSolver; return S.rank(G, Object.assign({}, goal, { par: Math.max(1, goal.par - myTurns) }), 0); },
      after(G, m) { if (G.log.length && G.teams[G.log[G.log.length - 1].s] === 0) myTurns++; },
      done(G) {
        if (reached(G)) return true;
        if (G.over) return true;
        return myTurns >= goal.par && G.teams[G.turn] === 0;
      },
      reached,
      result(G) {
        const ok = reached(G), st = ok ? (answered ? 1 : hints ? 2 : 3) : 0;
        if (ok) { saveStar(P.id, st); if (P.id === dailyId()) dailyMark(); }
        const lang = (root.document && document.documentElement.lang || 'ja').replace('zh-CN', 'zh');
        const nx = nextOf(P.id), AD = root.Atlas3D && root.Atlas3D.domino;
        return { solo: true, win: ok, title: ok ? tx(lang, 'clear') + ' ' + '★'.repeat(st) + '☆'.repeat(3 - st) : tx(lang, 'fail'), score: PZ.title(lang), goal: PZ.goalText(lang),
          again: { label: tx(lang, 'again'), go: restart => { if (AD) AD.pending = P.id; restart(); } },
          next: ok && nx ? { label: tx(lang, 'next'), go: () => { if (AD) AD.pending = nx; } } : null, key: 'pz:' + P.id };
      },
    };
    function reached(G) {
      if (goal.type === 'score') return G.pts[0] - gain0 >= goal.x;
      if (!G.over || !G.res) return false;
      if (goal.type === 'out' || P.theme === 'pair') return G.res.out >= 0 && G.teams[G.res.out] === 0;
      return G.res.win === 0;
    }
    void team; void missed; void G0;
    return PZ;
  }

  /* a メキシカン・トレイン puzzle (atlas/games/domino-mt.js runs it): open hands, the boneyard empty; play out within the par */
  function getMT(P) {
    let myTurns = 0, hints = 0, answered = false;
    const SV = () => root.MexSolver;
    const PZ = {
      id: P.id, mex: true, open: true, n: P.n, size: 60 + P.n, P,
      title: lang => tx(lang, 'title', { t: tx(lang, 'mt'), n: numOf(P) }),
      goalText: lang => tx(lang, 'gMt', { n: P.par }),
      leftText: lang => tx(lang, 'left', { n: Math.max(0, P.par - myTurns) }),
      setup(MT, M) {
        M.rounds = [P.eng]; M.ri = -1;
        const G = MT.newHand(M, Math.random, { hands: P.hands, bone: [], first: 0 });
        G.trains = P.trains.map((T, k) => { let end = P.eng; const tiles = T.t.map(([id, o]) => { const x = MT.other(id, o); end = x; return { id, o, x }; }); return { tiles, end, mark: !!T.m, own: k < P.n ? k : -1 }; });
        myTurns = 0; M.G = G; return G;
      },
      reply(MT, AI, G) { return SV().reply(G, Math.max(0, P.par - myTurns)); },
      hint(MT, AI, G) { hints++; return SV().rank(G, Math.max(1, P.par - myTurns)).filter(r => r.ok).map(r => ({ m: r.m, v: 1 })); },
      after(G, m) { const L = G.log[G.log.length - 1]; if (L && L.s === 0 && (G.over || G.turn !== 0)) myTurns++; },
      done(G) { return G.over || (myTurns >= P.par && G.turn === 0); },
      result(G) {
        const ok = G.over && G.res && G.res.out === 0, st = ok ? (answered ? 1 : hints ? 2 : 3) : 0;
        if (ok) { saveStar(P.id, st); if (P.id === dailyId()) dailyMark(); }
        const lang = (root.document && document.documentElement.lang || 'ja').replace('zh-CN', 'zh');
        const nx = nextOf(P.id), AD = root.Atlas3D && root.Atlas3D.domino;
        return { solo: true, win: ok, title: ok ? tx(lang, 'clear') + ' ' + '★'.repeat(st) + '☆'.repeat(3 - st) : tx(lang, 'fail'), score: PZ.title(lang), goal: PZ.goalText(lang),
          again: { label: tx(lang, 'again'), go: restart => { if (AD) AD.pending = P.id; restart(); } },
          next: ok && nx ? { label: tx(lang, 'next'), go: () => { if (AD) AD.pending = nx; } } : null, key: 'pz:' + P.id };
      },
    };
    return PZ;
  }

  /* ---------- the list (a sheet over the page): theme tabs, stages of 10, stars ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.dmpz{position:fixed;inset:0;z-index:120;display:grid;place-items:center;background:rgba(30,22,10,.42);opacity:0;transition:opacity .2s}.dmpz.on{opacity:1}
.dmpz-in{width:min(980px,96vw);height:min(860px,92vh);display:flex;flex-direction:column;border-radius:22px;background:#fffdf6;color:#2b3044;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden;font-family:"Zen Maru Gothic","Fredoka",system-ui,sans-serif}
.dmpz-h{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 8px}.dmpz-h b{font-size:21px}.dmpz-x{width:40px;height:40px;border-radius:50%;border:0;background:#f1e8d4;font-size:18px;cursor:pointer}
.dmpz-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:4px 16px 10px}.dmpz-tab{border:2px solid #efe3c8;background:#fff;border-radius:14px;padding:8px 6px;cursor:pointer;font:inherit;font-weight:800;font-size:15px;color:#2b3044;display:flex;flex-direction:column;align-items:center;gap:3px}
.dmpz-tab small{font-weight:700;font-size:12px;opacity:.7}.dmpz-tab.on{border-color:#3b3346;background:#3b3346;color:#fff}.dmpz-tab.on small{opacity:.85}
.dmpz-b{flex:1;overflow:auto;padding:0 16px 16px}.dmpz-head{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:16px;background:#f6efdf;margin-bottom:12px;font-size:15px;line-height:1.5}
.dmpz-head .bar{flex:0 0 160px;height:10px;border-radius:9px;background:#e7dcc3;overflow:hidden}.dmpz-head .bar i{display:block;height:100%;background:linear-gradient(90deg,#3bb36a,#e3b43c)}
.dmpz-st{margin:14px 0 6px;font-weight:900;font-size:16px;display:flex;align-items:center;gap:8px}.dmpz-st i{width:12px;height:12px;border-radius:50%}
.dmpz-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}@media (max-width:640px){.dmpz-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.dmpz-n{padding:6px 2px 5px;font-size:15px;border-radius:12px}.dmpz-n s{font-size:11px;letter-spacing:0}.dmpz-n small{font-size:10px;white-space:nowrap}.dmpz-tabs{gap:5px;padding:2px 10px 8px}.dmpz-tab{font-size:12px;padding:6px 2px;border-radius:12px;word-break:keep-all;word-break:auto-phrase;overflow-wrap:anywhere;line-height:1.2}.dmpz-b{padding:0 10px 14px}.dmpz-head{flex-wrap:wrap;gap:6px 12px;padding:10px 12px;font-size:13.5px}.dmpz-head > div:first-child{flex:1 1 100%!important}.dmpz-head .bar{flex:1 1 0;min-width:80px}.dmpz-st{margin:10px 0 4px;font-size:15px}}   /* (2026-12-05 スマホ：5列・帯は説明を1行目に) */
.dmpz-n{border:2px solid #efe3c8;background:#fff;border-radius:14px;padding:8px 4px 6px;cursor:pointer;font:inherit;color:#2b3044;display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:900;font-size:17px}
.dmpz-n s{text-decoration:none;color:#e0a92a;font-size:13px;letter-spacing:1px}.dmpz-n small{font-size:11px;font-weight:700;opacity:.65}.dmpz-n.ok{background:#f3fbef;border-color:#bfe3c4}.dmpz-n.nx{box-shadow:0 0 0 3px #f0b43c}.dmpz-n[disabled]{opacity:.45;cursor:default}
.dmpz-lock{font-size:13px;opacity:.7;margin:2px 0 4px}`;
  let tabNow = 'out';
  function sheet(lang, go) {
    if (!document.getElementById('dmpzCss')) { const s = document.createElement('style'); s.id = 'dmpzCss'; s.textContent = CSS; document.head.appendChild(s); }
    const old = document.getElementById('dmPz'); if (old) old.remove();
    const T = (k, v) => tx(lang, k, v), o = load(), fo = firstOpen();
    const sh = document.createElement('div'); sh.id = 'dmPz'; sh.className = 'dmpz'; sh.dataset.ovback = '';   // (shared/overlayback.js: the browser's back closes the list) sh.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const cnt = th => list(th).filter(p => o[p.id] > 0).length;
    const COL = ['#3bb36a', '#5fae3a', '#b6b02c', '#e09a2a', '#e3b43c'];
    const body = th => {
      const L = list(th), stars = L.reduce((s, p) => s + (o[p.id] || 0), 0), n = cnt(th);
      let h = `<div class="dmpz-head"><div style="flex:1">${esc(T(th + 'D'))}</div><div><b>${esc(T('cleared', { a: n, b: L.length }))}</b> · ★ ${stars}/${L.length * 3}</div><div class="bar"><i style="width:${n / Math.max(1, L.length) * 100}%"></i></div></div>`;
      for (let s = 0; s * 10 < L.length; s++) {
        const op = stageOpen(th, s);
        h += `<div class="dmpz-st"><i style="background:${COL[Math.min(4, s)]}"></i>${esc(T('stage')[Math.min(4, s)])} ${s + 1}</div>${op ? '' : `<div class="dmpz-lock">🔒 ${esc(T('lock'))}</div>`}<div class="dmpz-grid">`;
        for (let i = s * 10; i < Math.min(L.length, s * 10 + 10); i++) { const p = L[i], v = o[p.id] || 0; h += `<button type="button" class="dmpz-n${v ? ' ok' : ''}${p.id === fo ? ' nx' : ''}" ${op ? `data-go="${p.id}"` : 'disabled'}>${i + 1}<s>${'★'.repeat(v)}${'☆'.repeat(3 - v)}</s><small>${esc(T('par', { n: p.goal.par }))}</small></button>`; }
        h += '</div>';
      }
      return h;
    };
    const draw = () => { sh.innerHTML = `<div class="dmpz-in" role="dialog"><div class="dmpz-h"><b>${esc(T('list'))}</b><button type="button" class="dmpz-x" data-ovback-close aria-label="${esc(T('close'))}">✕</button></div><div class="dmpz-tabs">${THEMES.map(th => `<button type="button" class="dmpz-tab${th === tabNow ? ' on' : ''}" data-th="${th}">${esc(T(th))}<small>${cnt(th)}/${list(th).length}</small></button>`).join('')}</div><div class="dmpz-b">${body(tabNow)}</div></div>`; };
    draw(); document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    const close = () => { sh.classList.remove('on'); setTimeout(() => sh.remove(), 200); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    sh.addEventListener('click', e => {
      if (e.target === sh || e.target.closest('.dmpz-x')) { close(); return; }
      const tb = e.target.closest('[data-th]'); if (tb) { tabNow = tb.dataset.th; draw(); return; }
      const b = e.target.closest('[data-go]'); if (b) { close(); go(b.dataset.go); }
    });
  }
  const api = { TX, tx, THEMES, all, list, byId, get, load, saveStar, today, dailyId, dailyDone, dailyMark, dread, firstOpen, nextOf, stageOpen, sheet, numOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoPuzzles = api;
})(typeof window !== 'undefined' ? window : globalThis);
