/* =====================================================================
   ミッション (2026-11-11) — a fixed button at the bottom right of the portal; its popup has three tabs:
     スターター   16 first steps in a 4 × 4 bingo card: each square pays, each full line (rows, columns, diagonals) pays more,
                 the whole card pays the most
     ウィークリー  (2026-12-01) 今週のゲーム: three missions in one game a week that pay double, the coins of its achievements won
                 that week once more, and all three cleared → the week's limited frame (see weekly() below)
     マンスリー   this month's missions (picked from a pool by the month, so everyone has the same ones); progress counts
                 from the month's start (a snapshot taken the first time the month is seen)
     レジェンダリー long challenges with big rewards
   Everything is read from what the portal already knows (atlas-v1 W: plays on the 3D table, gacha pulls, logins; the games'
   progress P: puzzles, lessons, daily, rated; the achievements) plus the pages opened here (AtlasMissions.page(name)).
   A reward is claimed by hand (受け取る) and added to W.bonus — coins are derived (shared/atlas.js coins), so a claim is kept
   in W.ms.c and can never pay twice. The guide: ホシマル, a star of the missions (drawn here).
   Contract: AtlasMissions.init(ctx) · page(name) · sync() · open(tab) · title() (the popup's name, for its lines in the news)
     ctx = { t, lang(), W(), P(), ACH(), save(W), refresh(), games, gname(g), esc, sfx(kind), confetti(n), canPlay(id), levels(id) }
     (2026-12-01) ctx also: play(id) opens a game's table · art(id) its picture (HTML) · color(id)
   ===================================================================== */
(function () {
  'use strict';
  const TX = {
    ja: { nf: 'ミッション達成！', nfMore: 'ほか{n}件', title: 'ミッション', st: 'スターター', mo: 'マンスリー', lg: 'レジェンダリー', claim: '受け取る', got: '受取済み', line: '1列そろうと +{n}', card: '全部で +{n}', bingo: 'ビンゴ！', left: 'あと{n}日', month: '{m}月のミッション', all: 'ぜんぶ達成で +{n}', done: 'クリア！', name: 'ホシマル',
      hi: ['クリアしてコインをもらおう！', 'クリアしたマスをタップしてね。', 'ビンゴを狙ってみよう！'], moHi: '毎月かわるミッション。月末までにいくつクリアできるかな？', lgHi: 'とっておきの大挑戦。達成したら大きなごほうび！', lgHi2: 'レジェンダリー{n}開幕！ 手ごわさもごほうびも特大！', lgGo: '開幕！',
      page: '「{p}」を開く', news: 'NEWを見る', rules: '3D盤でルールを見る', historia: 'ヒストリアを見る', play: '{g}で遊ぶ', playN: '{g}で{n}回遊ぶ', games: '{n}種類のゲームで遊ぶ', pz: 'パズルを{n}問解く', ls: 'レッスンに{n}回合格する', win: '3D盤でAIに{n}回勝つ', login: '{n}日ログインする', pull: 'ガチャを{n}回引く', beat: '{g}でLv.{n}以上に勝つ', beatS: '{g} Lv.{n}に勝つ', beatN: '{n}種類のゲームでLv.{l}以上のAIに勝つ', ach: '実績を{n}個達成する', top: 'どれかのゲームで最強のAIに勝つ', allG: 'すべてのゲームで遊ぶ', allA: 'すべてのゲームで実績を{n}個ずつ達成する', topN: '{n}種類のゲームで最強のAIに勝つ' },
    en: { nf: 'Mission complete!', nfMore: '+{n} more', title: 'Missions', st: 'Starter', mo: 'Monthly', lg: 'Legendary', claim: 'Claim', got: 'Claimed', line: 'Each line +{n}', card: 'Full card +{n}', bingo: 'Bingo!', left: '{n} days left', month: 'Missions for {M}', all: 'All done +{n}', done: 'Clear!', name: 'Hoshimaru',
      hi: ['Clear missions, earn coins!', 'Claim whatever you have finished.', 'Go for a bingo!'], moHi: 'New missions every month. How many can you clear by the end?', lgHi: 'The big challenges — with big rewards!', lgHi2: 'Legendary {n} begins! Tougher — and richer!', lgGo: 'Begins!',
      page: 'Open "{p}"', news: 'Look at NEW (updates)', rules: 'Watch the rules on the 3D board', historia: 'Open a Historia', play: 'Play {g}', playN: 'Play {g} {n} times', games: 'Play {n} different games', pz: 'Solve {n} puzzles', ls: 'Pass {n} lessons', win: 'Beat the AI {n} times on the 3D board', login: 'Log in on {n} days', pull: 'Pull the gacha {n} times', beat: 'Beat an AI of Lv.{n}+ in {g}', beatN: 'Beat an AI of Lv.{l}+ in {n} games', ach: 'Earn {n} achievements', top: 'Beat the strongest AI of any game', allG: 'Play every game', allA: 'Earn {n} achievements in every game', topN: 'Beat the strongest AI in {n} games' },
    zh: { nf: '任务完成！', nfMore: '另有{n}项', title: '任务', st: '新手', mo: '每月', lg: '传说', claim: '领取', got: '已领取', line: '每连一行 +{n}', card: '全部完成 +{n}', bingo: '宾果！', left: '还剩{n}天', month: '{m}月的任务', all: '全部完成 +{n}', done: '完成！', name: '星丸',
      hi: ['完成任务赚金币吧！', '完成的部分记得领取哦。', '试着连成一行吧！'], moHi: '每月更换的任务。月底前能完成几个呢？', lgHi: '压轴的大挑战，完成有大奖励！', lgHi2: '传说{n}开幕！更难，奖励也更丰厚！', lgGo: '开幕！',
      page: '打开「{p}」', news: '查看NEW（更新信息）', rules: '在3D棋盘上看规则', historia: '查看历史', play: '玩{g}', playN: '玩{g}{n}次', games: '玩{n}种游戏', pz: '解{n}道谜题', ls: '通过{n}次课程', win: '在3D棋盘上赢AI {n}次', login: '登录{n}天', pull: '扭蛋{n}次', beat: '在{g}中战胜Lv.{n}以上的AI', beatN: '在{n}种游戏中战胜Lv.{l}以上的AI', ach: '达成{n}个成就', top: '在任意游戏中战胜最强AI', allG: '玩遍所有游戏', allA: '在每个游戏中各达成{n}个成就', topN: '在{n}种游戏中战胜最强AI' },
    ko: { nf: '미션 달성!', nfMore: '외 {n}건', title: '미션', st: '스타터', mo: '먼슬리', lg: '레전더리', claim: '받기', got: '받음', line: '한 줄마다 +{n}', card: '전부 채우면 +{n}', bingo: '빙고!', left: '{n}일 남음', month: '{m}월 미션', all: '모두 달성 +{n}', done: '클리어!', name: '호시마루',
      hi: ['미션을 클리어하고 코인을 받자!', '완료한 것부터 받아 가.', '빙고를 노려 보자!'], moHi: '매달 바뀌는 미션이야. 월말까지 몇 개나 클리어할까?', lgHi: '특별한 대도전. 달성하면 큰 보상!', lgHi2: '레전더리 {n} 개막! 더 어렵고, 보상도 더 커!', lgGo: '개막!',
      page: '「{p}」 열기', news: 'NEW(업데이트) 보기', rules: '3D 보드에서 규칙 보기', historia: '히스토리아 보기', play: '{g} 플레이', playN: '{g} {n}회 플레이', games: '{n}종류의 게임 플레이', pz: '퍼즐 {n}문제 풀기', ls: '레슨 {n}회 합격', win: '3D 보드에서 AI에게 {n}승', login: '{n}일 로그인', pull: '가챠 {n}회 뽑기', beat: '{g}에서 Lv.{n} 이상 AI 이기기', beatN: '{n}종류 게임에서 Lv.{l} 이상 AI 이기기', ach: '업적 {n}개 달성', top: '아무 게임에서나 최강 AI 이기기', allG: '모든 게임 플레이', allA: '모든 게임에서 업적 {n}개씩 달성', topN: '{n}종류 게임에서 최강 AI 이기기' },
    es: { nf: '¡Misión cumplida!', nfMore: 'y {n} más', title: 'Misiones', st: 'Inicial', mo: 'Mensual', lg: 'Legendaria', claim: 'Cobrar', got: 'Cobrado', line: 'Cada línea +{n}', card: 'Cartón completo +{n}', bingo: '¡Bingo!', left: 'Quedan {n} días', month: 'Misiones de {M}', all: 'Todas +{n}', done: '¡Hecho!', name: 'Hoshimaru',
      hi: ['¡Cumple misiones y gana monedas!', 'Cobra lo que ya hayas completado.', '¡Ve a por un bingo!'], moHi: 'Misiones nuevas cada mes. ¿Cuántas completarás?', lgHi: 'Los grandes retos, ¡con grandes premios!', lgHi2: '¡Empieza Legendaria {n}! Más difícil, ¡y más premios!', lgGo: '¡Empieza!',
      page: 'Abrir «{p}»', news: 'Ver NEW (novedades)', rules: 'Ver las reglas en el tablero 3D', historia: 'Abrir una Historia', play: 'Jugar a {g}', playN: 'Jugar a {g} {n} veces', games: 'Jugar a {n} juegos distintos', pz: 'Resolver {n} problemas', ls: 'Aprobar {n} lecciones', win: 'Ganar a la IA {n} veces en 3D', login: 'Entrar {n} días', pull: 'Tirar del gacha {n} veces', beat: 'Ganar a una IA Nv.{n}+ en {g}', beatN: 'Ganar a una IA Nv.{l}+ en {n} juegos', ach: 'Lograr {n} logros', top: 'Ganar a la IA más fuerte de un juego', allG: 'Jugar a todos los juegos', allA: 'Lograr {n} logros en cada juego', topN: 'Ganar a la IA más fuerte en {n} juegos' },
    fr: { nf: 'Mission réussie !', nfMore: 'et {n} de plus', title: 'Missions', st: 'Débutant', mo: 'Mensuelles', lg: 'Légendaires', claim: 'Récupérer', got: 'Récupéré', line: 'Chaque ligne +{n}', card: 'Carte complète +{n}', bingo: 'Bingo !', left: 'Encore {n} j', month: 'Missions de {M}', all: 'Tout réussi +{n}', done: 'Réussi !', name: 'Hoshimaru',
      hi: ['Réussis des missions et gagne des pièces !', 'Récupère ce que tu as déjà fini.', 'Vise le bingo !'], moHi: 'De nouvelles missions chaque mois. Combien en réussiras-tu ?', lgHi: 'Les grands défis, avec de grandes récompenses !', lgHi2: 'Légendaires {n} ! Plus dur, et mieux récompensé !', lgGo: 'C’est parti !',
      page: 'Ouvrir « {p} »', news: 'Voir NEW (nouveautés)', rules: 'Voir les règles sur le plateau 3D', historia: 'Ouvrir une Historia', play: 'Jouer à {g}', playN: 'Jouer {n} fois à {g}', games: 'Jouer à {n} jeux différents', pz: 'Résoudre {n} problèmes', ls: 'Réussir {n} leçons', win: 'Battre l’IA {n} fois en 3D', login: 'Se connecter {n} jours', pull: 'Tirer {n} fois au gacha', beat: 'Battre une IA Nv.{n}+ à {g}', beatN: 'Battre une IA Nv.{l}+ dans {n} jeux', ach: 'Obtenir {n} succès', top: 'Battre l’IA la plus forte d’un jeu', allG: 'Jouer à tous les jeux', allA: 'Obtenir {n} succès dans chaque jeu', topN: 'Battre l’IA la plus forte dans {n} jeux' },
    pt: { nf: 'Missão cumprida!', nfMore: 'e mais {n}', title: 'Missões', st: 'Inicial', mo: 'Mensais', lg: 'Lendárias', claim: 'Resgatar', got: 'Resgatado', line: 'Cada linha +{n}', card: 'Cartela cheia +{n}', bingo: 'Bingo!', left: 'Faltam {n} dias', month: 'Missões de {M}', all: 'Todas +{n}', done: 'Feito!', name: 'Hoshimaru',
      hi: ['Cumpra missões e ganhe moedas!', 'Resgate o que já concluiu.', 'Tente um bingo!'], moHi: 'Missões novas todo mês. Quantas você cumpre?', lgHi: 'Os grandes desafios, com grandes prêmios!', lgHi2: 'Lendárias {n}! Mais difíceis, e com prêmios maiores!', lgGo: 'Começou!',
      page: 'Abrir «{p}»', news: 'Ver NEW (novidades)', rules: 'Ver as regras no tabuleiro 3D', historia: 'Abrir uma Historia', play: 'Jogar {g}', playN: 'Jogar {g} {n} vezes', games: 'Jogar {n} jogos diferentes', pz: 'Resolver {n} problemas', ls: 'Passar em {n} lições', win: 'Vencer a IA {n} vezes em 3D', login: 'Entrar em {n} dias', pull: 'Girar o gacha {n} vezes', beat: 'Vencer uma IA Nv.{n}+ em {g}', beatN: 'Vencer uma IA Nv.{l}+ em {n} jogos', ach: 'Conquistar {n} conquistas', top: 'Vencer a IA mais forte de um jogo', allG: 'Jogar todos os jogos', allA: 'Conquistar {n} conquistas em cada jogo', topN: 'Vencer a IA mais forte em {n} jogos' },
    de: { nf: 'Mission geschafft!', nfMore: 'und {n} weitere', title: 'Missionen', st: 'Einstieg', mo: 'Monatlich', lg: 'Legendär', claim: 'Abholen', got: 'Abgeholt', line: 'Jede Reihe +{n}', card: 'Ganze Karte +{n}', bingo: 'Bingo!', left: 'Noch {n} Tage', month: 'Missionen im {M}', all: 'Alle geschafft +{n}', done: 'Geschafft!', name: 'Hoshimaru',
      hi: ['Erfülle Missionen und sammle Münzen!', 'Hol dir ab, was du geschafft hast.', 'Versuch ein Bingo!'], moHi: 'Jeden Monat neue Missionen. Wie viele schaffst du?', lgHi: 'Die großen Herausforderungen – mit großen Belohnungen!', lgHi2: 'Legendär {n} beginnt! Härter – und lohnender!', lgGo: 'Los geht’s!',
      page: '„{p}“ öffnen', news: 'NEW (Neuigkeiten) ansehen', rules: 'Regeln auf dem 3D-Brett ansehen', historia: 'Eine Historia öffnen', play: '{g} spielen', playN: '{g} {n}-mal spielen', games: '{n} verschiedene Spiele spielen', pz: '{n} Aufgaben lösen', ls: '{n} Lektionen bestehen', win: 'Die KI {n}-mal in 3D schlagen', login: 'An {n} Tagen einloggen', pull: '{n}-mal Gacha ziehen', beat: 'Eine KI ab Lv.{n} in {g} schlagen', beatN: 'Eine KI ab Lv.{l} in {n} Spielen schlagen', ach: '{n} Erfolge erreichen', top: 'Die stärkste KI eines Spiels schlagen', allG: 'Jedes Spiel spielen', allA: 'In jedem Spiel {n} Erfolge erreichen', topN: 'Die stärkste KI in {n} Spielen schlagen' },
    hi: { nf: 'मिशन पूरा!', nfMore: 'और {n}', title: 'मिशन', st: 'स्टार्टर', mo: 'मासिक', lg: 'लेजेंडरी', claim: 'लें', got: 'लिया', line: 'हर पंक्ति +{n}', card: 'पूरा कार्ड +{n}', bingo: 'बिंगो!', left: '{n} दिन बाकी', month: '{M} के मिशन', all: 'सब पूरे +{n}', done: 'पूरा!', name: 'होशीमारु',
      hi: ['मिशन पूरे करो और सिक्के पाओ!', 'जो पूरा हुआ, वह ले लो।', 'बिंगो की कोशिश करो!'], moHi: 'हर महीने नए मिशन। कितने पूरे करोगे?', lgHi: 'बड़ी चुनौतियाँ, बड़े इनाम!', lgHi2: 'लेजेंडरी {n} शुरू! ज़्यादा कठिन, इनाम भी बड़े!', lgGo: 'शुरू!',
      page: '“{p}” खोलें', news: 'NEW (अपडेट) देखें', rules: '3D बोर्ड पर नियम देखें', historia: 'हिस्टोरिया खोलें', play: '{g} खेलें', playN: '{g} {n} बार खेलें', games: '{n} अलग खेल खेलें', pz: '{n} पहेलियाँ हल करें', ls: '{n} पाठ पास करें', win: '3D पर AI को {n} बार हराएँ', login: '{n} दिन लॉग इन करें', pull: 'गाचा {n} बार खींचें', beat: '{g} में Lv.{n}+ AI को हराएँ', beatN: '{n} खेलों में Lv.{l}+ AI को हराएँ', ach: '{n} उपलब्धियाँ पाएँ', top: 'किसी खेल का सबसे मज़बूत AI हराएँ', allG: 'हर खेल खेलें', allA: 'हर खेल में {n} उपलब्धियाँ पाएँ', topN: '{n} खेलों का सबसे मज़बूत AI हराएँ' },
    ar: { nf: 'اكتملت المهمة!', nfMore: 'و{n} أخرى', title: 'المهام', st: 'المبتدئ', mo: 'الشهرية', lg: 'الأسطورية', claim: 'استلم', got: 'تم الاستلام', line: 'كل صف +{n}', card: 'البطاقة كاملة +{n}', bingo: 'بينغو!', left: 'باقي {n} يوم', month: 'مهام {M}', all: 'الكل +{n}', done: 'تم!', name: 'هوشيمارو',
      hi: ['أنجز المهام واربح العملات!', 'استلم ما أنجزته.', 'جرّب البينغو!'], moHi: 'مهام جديدة كل شهر. كم ستنجز؟', lgHi: 'التحديات الكبرى بجوائز كبرى!', lgHi2: 'بدأت الأسطورية {n}! أصعب، والجوائز أكبر!', lgGo: 'بدأت!',
      page: 'افتح «{p}»', news: 'شاهد NEW (التحديثات)', rules: 'شاهد القواعد على اللوحة ثلاثية الأبعاد', historia: 'افتح هيستوريا', play: 'العب {g}', playN: 'العب {g} {n} مرات', games: 'العب {n} ألعاب مختلفة', pz: 'حل {n} ألغاز', ls: 'انجح في {n} دروس', win: 'اهزم الذكاء الاصطناعي {n} مرات', login: 'سجّل الدخول {n} أيام', pull: 'اسحب الغاتشا {n} مرات', beat: 'اهزم ذكاءً اصطناعيًا Lv.{n}+ في {g}', beatN: 'اهزم ذكاءً اصطناعيًا Lv.{l}+ في {n} ألعاب', ach: 'احصل على {n} إنجازًا', top: 'اهزم أقوى ذكاء اصطناعي في أي لعبة', allG: 'العب كل الألعاب', allA: 'احصل على {n} إنجازات في كل لعبة', topN: 'اهزم أقوى ذكاء اصطناعي في {n} ألعاب' },
    ru: { nf: 'Миссия выполнена!', nfMore: 'и ещё {n}', title: 'Миссии', st: 'Старт', mo: 'Месяц', lg: 'Легенды', claim: 'Забрать', got: 'Получено', line: 'Каждый ряд +{n}', card: 'Вся карточка +{n}', bingo: 'Бинго!', left: 'Осталось {n} дн.', month: 'Миссии: {M}', all: 'Все выполнены +{n}', done: 'Готово!', name: 'Хосимару',
      hi: ['Выполняй миссии и получай монеты!', 'Забирай награды за выполненное.', 'Попробуй собрать бинго!'], moHi: 'Каждый месяц новые миссии. Сколько успеешь?', lgHi: 'Большие испытания — большие награды!', lgHi2: 'Легенды {n}! Сложнее — и награды больше!', lgGo: 'Начало!',
      page: 'Открыть «{p}»', news: 'Посмотреть NEW (новости)', rules: 'Посмотреть правила на 3D-доске', historia: 'Открыть Историю', play: 'Сыграть в {g}', playN: 'Сыграть в {g} {n} раз', games: 'Сыграть в {n} разных игр', pz: 'Решить {n} задач', ls: 'Сдать {n} уроков', win: 'Победить ИИ {n} раз в 3D', login: 'Заходить {n} дней', pull: 'Крутить гачу {n} раз', beat: 'Победить ИИ ур. {n}+ в {g}', beatN: 'Победить ИИ ур. {l}+ в {n} играх', ach: 'Получить {n} достижений', top: 'Победить сильнейший ИИ в любой игре', allG: 'Сыграть во все игры', allA: 'Получить по {n} наград в каждой игре', topN: 'Победить сильнейший ИИ в {n} играх' },
    'zh-TW': { nf: '任務完成！', nfMore: '另有{n}項', title: '任務', st: '新手', mo: '每月', lg: '傳說', claim: '領取', got: '已領取', line: '每連一行 +{n}', card: '全部完成 +{n}', bingo: '賓果！', left: '還剩{n}天', month: '{m}月的任務', all: '全部完成 +{n}', done: '完成！', name: '星丸',
      hi: ['完成任務賺金幣吧！', '完成的部分記得領取喔。', '試著連成一行吧！'], moHi: '每月更換的任務。月底前能完成幾個呢？', lgHi: '壓軸的大挑戰，完成有大獎勵！', lgHi2: '傳說{n}開幕！更難，獎勵也更豐厚！', lgGo: '開幕！',
      page: '打開「{p}」', news: '查看NEW（更新資訊）', rules: '在3D棋盤上看規則', historia: '查看歷史', play: '玩{g}', playN: '玩{g}{n}次', games: '玩{n}種遊戲', pz: '解{n}道謎題', ls: '通過{n}次課程', win: '在3D棋盤上贏AI {n}次', login: '登入{n}天', pull: '轉蛋{n}次', beat: '在{g}中戰勝Lv.{n}以上的AI', beatN: '在{n}種遊戲中戰勝Lv.{l}以上的AI', ach: '達成{n}個成就', top: '在任一遊戲中戰勝最強AI', allG: '玩遍所有遊戲', allA: '在每個遊戲中各達成{n}個成就', topN: '在{n}種遊戲中戰勝最強AI' },
    id: { nf: 'Misi selesai!', nfMore: 'dan {n} lagi', title: 'Misi', st: 'Pemula', mo: 'Bulanan', lg: 'Legendaris', claim: 'Ambil', got: 'Diambil', line: 'Tiap baris +{n}', card: 'Kartu penuh +{n}', bingo: 'Bingo!', left: '{n} hari lagi', month: 'Misi {M}', all: 'Semua +{n}', done: 'Selesai!', name: 'Hoshimaru',
      hi: ['Selesaikan misi dan dapatkan koin!', 'Ambil hadiah yang sudah selesai.', 'Coba dapatkan bingo!'], moHi: 'Misi baru tiap bulan. Berapa yang bisa kamu selesaikan?', lgHi: 'Tantangan besar dengan hadiah besar!', lgHi2: 'Legendaris {n} dimulai! Lebih sulit, hadiah lebih besar!', lgGo: 'Dimulai!',
      page: 'Buka “{p}”', news: 'Lihat NEW (pembaruan)', rules: 'Lihat aturan di papan 3D', historia: 'Buka Historia', play: 'Main {g}', playN: 'Main {g} {n} kali', games: 'Main {n} game berbeda', pz: 'Selesaikan {n} teka-teki', ls: 'Lulus {n} pelajaran', win: 'Kalahkan AI {n} kali di 3D', login: 'Masuk {n} hari', pull: 'Tarik gacha {n} kali', beat: 'Kalahkan AI Lv.{n}+ di {g}', beatN: 'Kalahkan AI Lv.{l}+ di {n} game', ach: 'Raih {n} pencapaian', top: 'Kalahkan AI terkuat di game mana pun', allG: 'Main semua game', allA: 'Raih {n} pencapaian di setiap game', topN: 'Kalahkan AI terkuat di {n} game' },
    tr: { nf: 'Görev tamam!', nfMore: 've {n} tane daha', title: 'Görevler', st: 'Başlangıç', mo: 'Aylık', lg: 'Efsanevi', claim: 'Al', got: 'Alındı', line: 'Her sıra +{n}', card: 'Tüm kart +{n}', bingo: 'Tombala!', left: '{n} gün kaldı', month: '{M} görevleri', all: 'Hepsi +{n}', done: 'Tamam!', name: 'Hoshimaru',
      hi: ['Görevleri tamamla, jeton kazan!', 'Bitirdiklerini al.', 'Tombala yapmayı dene!'], moHi: 'Her ay yeni görevler. Kaçını bitireceksin?', lgHi: 'Büyük meydan okumalar, büyük ödüller!', lgHi2: 'Efsanevi {n} başladı! Daha zor, ödüller daha büyük!', lgGo: 'Başladı!',
      page: '“{p}” aç', news: 'NEW’e (yenilikler) bak', rules: 'Kuralları 3D tahtada izle', historia: 'Bir Historia aç', play: '{g} oyna', playN: '{g} {n} kez oyna', games: '{n} farklı oyun oyna', pz: '{n} bulmaca çöz', ls: '{n} dersi geç', win: '3D’de YZ’yi {n} kez yen', login: '{n} gün giriş yap', pull: 'Gacha’yı {n} kez çek', beat: '{g} oyununda Sv.{n}+ YZ’yi yen', beatN: '{n} oyunda Sv.{l}+ YZ’yi yen', ach: '{n} başarım kazan', top: 'Herhangi bir oyunun en güçlü YZ’sini yen', allG: 'Her oyunu oyna', allA: 'Her oyunda {n} başarım kazan', topN: '{n} oyunda en güçlü YZ’yi yen' },
  };
  // ウィークリー (2026-12-01): the weekly tab's words
  const WX = {
    ja: {"wk": "ウィークリー", "wkHi": "今週のゲームはコイン2倍！ ミッション3つで限定フレーム。", "wkG": "今週のゲーム", "wkX2b": "コイン2倍", "wkWin": "{g}でAIに勝つ", "wkWinN": "{g}でAIに{n}回勝つ", "wkPz": "{g}のパズルを{n}問解く", "wkLs": "{g}のレッスンに1回合格する", "wkX2": "{g}の実績コインが2倍", "wkX2s": "今週とった実績 {n}個のコインをもう1回", "wkAll": "3つとも達成で限定フレーム", "wkOwn": "持っているときは ¢{n}", "wkGot": "限定フレームを手に入れた！", "wkPlay": "あそぶ", "wkHome": "ミッション {a}/3・全部達成で限定フレーム", "wkDone": "今週のミッション達成！"},
    en: {"wk": "Weekly", "wkHi": "Double coins in this week’s game! Clear three missions for a limited frame.", "wkG": "Game of the week", "wkX2b": "Double coins", "wkWin": "Beat the AI in {g}", "wkWinN": "Beat the AI {n} times in {g}", "wkPz": "Solve {n} puzzles in {g}", "wkLs": "Pass a lesson in {g}", "wkX2": "{g} achievements pay double", "wkX2s": "{n} won this week: their coins once more", "wkAll": "Clear all three for a limited frame", "wkOwn": "¢{n} if you already have it", "wkGot": "You got a limited frame!", "wkPlay": "Play", "wkHome": "Missions {a}/3 · all three for a limited frame", "wkDone": "This week’s missions cleared!"},
    zh: {"wk": "每周", "wkHi": "本周游戏金币翻倍！完成3个任务得限定头像框。", "wkG": "本周游戏", "wkX2b": "金币翻倍", "wkWin": "在{g}中战胜AI", "wkWinN": "在{g}中战胜AI {n}次", "wkPz": "解{n}道{g}谜题", "wkLs": "通过1次{g}课程", "wkX2": "{g}的成就金币翻倍", "wkX2s": "本周获得的{n}个成就，金币再给一次", "wkAll": "3个全部完成得限定头像框", "wkOwn": "已拥有时得 ¢{n}", "wkGot": "获得了限定头像框！", "wkPlay": "去玩", "wkHome": "任务 {a}/3 · 全部完成得限定头像框", "wkDone": "本周任务完成！"},
    "zh-TW": {"wk": "每週", "wkHi": "本週遊戲金幣翻倍！完成3個任務得限定頭像框。", "wkG": "本週遊戲", "wkX2b": "金幣翻倍", "wkWin": "在{g}中戰勝AI", "wkWinN": "在{g}中戰勝AI {n}次", "wkPz": "解{n}道{g}謎題", "wkLs": "通過1次{g}課程", "wkX2": "{g}的成就金幣翻倍", "wkX2s": "本週獲得的{n}個成就，金幣再給一次", "wkAll": "3個全部完成得限定頭像框", "wkOwn": "已擁有時得 ¢{n}", "wkGot": "獲得了限定頭像框！", "wkPlay": "去玩", "wkHome": "任務 {a}/3 · 全部完成得限定頭像框", "wkDone": "本週任務完成！"},
    ko: {"wk": "위클리", "wkHi": "이번 주 게임은 코인 2배! 미션 3개로 한정 프레임.", "wkG": "이번 주 게임", "wkX2b": "코인 2배", "wkWin": "{g}에서 AI에게 이기기", "wkWinN": "{g}에서 AI에게 {n}회 이기기", "wkPz": "{g} 퍼즐 {n}문제 풀기", "wkLs": "{g} 레슨 1회 합격", "wkX2": "{g} 업적 코인 2배", "wkX2s": "이번 주에 딴 업적 {n}개의 코인을 한 번 더", "wkAll": "3개 모두 달성하면 한정 프레임", "wkOwn": "이미 있으면 ¢{n}", "wkGot": "한정 프레임을 받았어!", "wkPlay": "플레이", "wkHome": "미션 {a}/3 · 모두 달성하면 한정 프레임", "wkDone": "이번 주 미션 달성!"},
    es: {"wk": "Semanal", "wkHi": "¡Monedas dobles en el juego de la semana! Tres misiones dan un marco limitado.", "wkG": "Juego de la semana", "wkX2b": "Monedas dobles", "wkWin": "Gana a la IA en {g}", "wkWinN": "Gana a la IA {n} veces en {g}", "wkPz": "Resuelve {n} problemas de {g}", "wkLs": "Aprueba una lección de {g}", "wkX2": "Los logros de {g} pagan doble", "wkX2s": "{n} conseguidos esta semana: sus monedas otra vez", "wkAll": "Las tres: marco limitado", "wkOwn": "¢{n} si ya lo tienes", "wkGot": "¡Conseguiste un marco limitado!", "wkPlay": "Jugar", "wkHome": "Misiones {a}/3 · las tres dan un marco limitado", "wkDone": "¡Misiones de la semana completadas!"},
    fr: {"wk": "Hebdo", "wkHi": "Pièces doublées dans le jeu de la semaine ! Trois missions = un cadre limité.", "wkG": "Jeu de la semaine", "wkX2b": "Pièces x2", "wkWin": "Battre l’IA à {g}", "wkWinN": "Battre l’IA {n} fois à {g}", "wkPz": "Résoudre {n} problèmes de {g}", "wkLs": "Réussir une leçon de {g}", "wkX2": "Succès de {g} : pièces doublées", "wkX2s": "{n} obtenus cette semaine : leurs pièces une 2e fois", "wkAll": "Les trois : un cadre limité", "wkOwn": "¢{n} si tu l’as déjà", "wkGot": "Tu as gagné un cadre limité !", "wkPlay": "Jouer", "wkHome": "Missions {a}/3 · les trois pour un cadre limité", "wkDone": "Missions de la semaine réussies !"},
    pt: {"wk": "Semanal", "wkHi": "Moedas em dobro no jogo da semana! Três missões dão uma moldura limitada.", "wkG": "Jogo da semana", "wkX2b": "Moedas em dobro", "wkWin": "Vença a IA em {g}", "wkWinN": "Vença a IA {n} vezes em {g}", "wkPz": "Resolva {n} problemas de {g}", "wkLs": "Passe em uma lição de {g}", "wkX2": "Conquistas de {g} pagam em dobro", "wkX2s": "{n} obtidas nesta semana: as moedas de novo", "wkAll": "As três: moldura limitada", "wkOwn": "¢{n} se você já tiver", "wkGot": "Você ganhou uma moldura limitada!", "wkPlay": "Jogar", "wkHome": "Missões {a}/3 · as três dão uma moldura limitada", "wkDone": "Missões da semana cumpridas!"},
    de: {"wk": "Woche", "wkHi": "Doppelte Münzen im Spiel der Woche! Drei Missionen bringen einen limitierten Rahmen.", "wkG": "Spiel der Woche", "wkX2b": "Doppelte Münzen", "wkWin": "Die KI in {g} schlagen", "wkWinN": "Die KI in {g} {n}-mal schlagen", "wkPz": "{n} Aufgaben in {g} lösen", "wkLs": "Eine Lektion in {g} bestehen", "wkX2": "Erfolge in {g} zahlen doppelt", "wkX2s": "{n} diese Woche: ihre Münzen noch einmal", "wkAll": "Alle drei: limitierter Rahmen", "wkOwn": "¢{n}, wenn du ihn schon hast", "wkGot": "Limitierten Rahmen bekommen!", "wkPlay": "Spielen", "wkHome": "Missionen {a}/3 · alle drei für einen limitierten Rahmen", "wkDone": "Wochenmissionen geschafft!"},
    hi: {"wk": "साप्ताहिक", "wkHi": "इस सप्ताह के खेल में दोगुने सिक्के! तीन मिशन पूरे करो, सीमित फ़्रेम पाओ।", "wkG": "इस सप्ताह का खेल", "wkX2b": "दोगुने सिक्के", "wkWin": "{g} में AI को हराएँ", "wkWinN": "{g} में AI को {n} बार हराएँ", "wkPz": "{g} की {n} पहेलियाँ हल करें", "wkLs": "{g} का एक पाठ पास करें", "wkX2": "{g} की उपलब्धियों के सिक्के दोगुने", "wkX2s": "इस सप्ताह की {n} उपलब्धियाँ: उनके सिक्के एक बार और", "wkAll": "तीनों पूरे करो: सीमित फ़्रेम", "wkOwn": "पहले से हो तो ¢{n}", "wkGot": "सीमित फ़्रेम मिल गया!", "wkPlay": "खेलें", "wkHome": "मिशन {a}/3 · तीनों पर सीमित फ़्रेम", "wkDone": "इस सप्ताह के मिशन पूरे!"},
    ar: {"wk": "الأسبوعية", "wkHi": "عملات مضاعفة في لعبة الأسبوع! ثلاث مهام تمنحك إطارًا محدودًا.", "wkG": "لعبة الأسبوع", "wkX2b": "عملات مضاعفة", "wkWin": "اهزم الذكاء الاصطناعي في {g}", "wkWinN": "اهزم الذكاء الاصطناعي {n} مرات في {g}", "wkPz": "حل {n} ألغاز في {g}", "wkLs": "انجح في درس من {g}", "wkX2": "إنجازات {g} بعملات مضاعفة", "wkX2s": "{n} هذا الأسبوع: عملاتها مرة أخرى", "wkAll": "الثلاث: إطار محدود", "wkOwn": "¢{n} إن كان لديك", "wkGot": "حصلت على إطار محدود!", "wkPlay": "العب", "wkHome": "المهام {a}/3 · الثلاث لإطار محدود", "wkDone": "اكتملت مهام الأسبوع!"},
    ru: {"wk": "Неделя", "wkHi": "Двойные монеты в игре недели! Три миссии — лимитированная рамка.", "wkG": "Игра недели", "wkX2b": "Монеты ×2", "wkWin": "Победить ИИ в {g}", "wkWinN": "Победить ИИ в {g} {n} раза", "wkPz": "Решить {n} задачи в {g}", "wkLs": "Сдать урок в {g}", "wkX2": "Достижения в {g}: монеты ×2", "wkX2s": "{n} за эту неделю: их монеты ещё раз", "wkAll": "Все три — лимитированная рамка", "wkOwn": "¢{n}, если она уже есть", "wkGot": "Лимитированная рамка получена!", "wkPlay": "Играть", "wkHome": "Миссии {a}/3 · все три — лимитированная рамка", "wkDone": "Миссии недели выполнены!"},
    id: {"wk": "Mingguan", "wkHi": "Koin ganda di game pekan ini! Tiga misi memberi bingkai terbatas.", "wkG": "Game pekan ini", "wkX2b": "Koin ganda", "wkWin": "Kalahkan AI di {g}", "wkWinN": "Kalahkan AI {n} kali di {g}", "wkPz": "Selesaikan {n} teka-teki {g}", "wkLs": "Lulus satu pelajaran {g}", "wkX2": "Pencapaian {g} berkoin ganda", "wkX2s": "{n} didapat pekan ini: koinnya sekali lagi", "wkAll": "Ketiganya: bingkai terbatas", "wkOwn": "¢{n} jika sudah punya", "wkGot": "Kamu dapat bingkai terbatas!", "wkPlay": "Main", "wkHome": "Misi {a}/3 · ketiganya untuk bingkai terbatas", "wkDone": "Misi pekan ini selesai!"},
    tr: {"wk": "Haftalık", "wkHi": "Haftanın oyununda çift jeton! Üç görev sınırlı çerçeve getirir.", "wkG": "Haftanın oyunu", "wkX2b": "Çift jeton", "wkWin": "{g} oyununda YZ’yi yen", "wkWinN": "{g} oyununda YZ’yi {n} kez yen", "wkPz": "{g} için {n} bulmaca çöz", "wkLs": "Bir {g} dersini geç", "wkX2": "{g} başarıları çift jeton", "wkX2s": "Bu hafta {n} başarı: jetonları bir kez daha", "wkAll": "Üçü birden: sınırlı çerçeve", "wkOwn": "Zaten varsa ¢{n}", "wkGot": "Sınırlı çerçeve kazandın!", "wkPlay": "Oyna", "wkHome": "Görevler {a}/3 · üçü için sınırlı çerçeve", "wkDone": "Haftanın görevleri tamam!"},
  };
  Object.keys(WX).forEach(l => { if (TX[l]) Object.assign(TX[l], WX[l]); });
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  let C = null;
  const X = () => TX[C.lang()] || TX.en;
  const ym = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  // a small seeded random (the month's missions are the same for everyone)
  const rng = seed => { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

  /* ---------- what the player has done (read from the portal's state) ---------- */
  function ST() {
    const W = C.W(), P = C.P() || {}, ACH = C.ACH() || [], ids = C.games.map(g => g.id);
    const p3 = id => (W.plays && W.plays[id]) || { n: 0, w: 0, best: 0 };
    const playM = id => { const r = P[id] || {}; return (r.dl ? r.dl.days : 0) + (r.rt ? r.rt.n : 0) + p3(id).n; };
    return {
      W, P, ids, p3, playM,
      // (2026-12-02) the museum's playable exhibits count as games played (shared/atlas.js muPlayed): played = the games + those
      muN: (window.Atlas && Atlas.muPlayed) ? Atlas.muPlayed(W) : 0, muAll: (window.Atlas && Atlas.MUSEUM) ? Atlas.MUSEUM.length : 0,
      touched: id => !!(P[id] && P[id].touched) || p3(id).n > 0,
      pz: ids.reduce((a, id) => a + ((P[id] && P[id].pz) || 0), 0),
      ls: ids.reduce((a, id) => a + ((P[id] && P[id].ls) || 0), 0),
      wins: ids.reduce((a, id) => a + p3(id).w, 0),
      login: (W.login && W.login.total) || 0, pulls: W.pulls || 0, ach: ACH.filter(a => a.done).length, ACH,
      pzAll: C.games.reduce((a, g) => a + ((g.total && g.total.pz) || 0), 0), lsAll: C.games.reduce((a, g) => a + ((g.total && g.total.ls) || 0), 0),
      pages: (W.ms && W.ms.pg) || {},
    };
  }
  const ms = () => { const W = C.W(); W.ms = W.ms || {}; W.ms.c = W.ms.c || {}; W.ms.pg = W.ms.pg || {}; W.ms.b = W.ms.b || {}; return W.ms; };
  // the month's start: a snapshot of the counters the monthly missions count from (taken the first time the month is seen)
  function base(S) {
    const M = ms(), k = ym();
    if (!M.b[k]) {
      const pm = {}; S.ids.forEach(id => { pm[id] = S.playM(id); });
      const best = {}; S.ids.forEach(id => { best[id] = S.p3(id).best; });
      M.b[k] = { pm, best, pz: S.pz, ls: S.ls, wins: S.wins, login: S.login, pulls: S.pulls, pg: {} };
      Object.keys(M.b).sort().slice(0, -3).forEach(x => delete M.b[x]);   // (the last three months are kept)
      C.save(C.W());
    }
    return M.b[k];
  }
  const G = id => C.games.find(g => g.id === id);
  const gn = id => { const g = G(id); return g ? C.gname(g) : id; };

  /* ---------- the missions ---------- */
  // each: { id, tx (text), have, need, coins, ic }
  const mk = (id, tx, have, need, coins, ic) => ({ id, tx, have: Math.min(have, need), need, coins, ic, ok: have >= need });
  function starter(S) {
    const x = X(), pg = p => S.pages[p] ? 1 : 0, page = p => fill(x.page, { p: C.t('tab.' + p) });
    return [
      mk('s-map', page('map'), pg('map'), 1, 50, '🗺️'), mk('s-news', x.news, pg('news'), 1, 50, '🆕'), mk('s-gacha', page('gacha'), pg('gacha'), 1, 50, '🎁'), mk('s-dress', page('dress'), pg('dress'), 1, 50, '👕'),
      mk('s-reversi', fill(x.play, { g: gn('reversi') }), S.touched('reversi') ? 1 : 0, 1, 50, '⚫'), mk('s-shogi', fill(x.play, { g: gn('shogi') }), S.touched('shogi') ? 1 : 0, 1, 50, '☗'),
      mk('s-chess', fill(x.play, { g: gn('chess') }), S.touched('chess') ? 1 : 0, 1, 50, '♞'), mk('s-games3', fill(x.games, { n: 3 }), S.ids.filter(S.touched).length + S.muN, 3, 50, '🎲'),
      mk('s-rules', x.rules, pg('rules'), 1, 50, '📖'), mk('s-hist', x.historia, pg('historia'), 1, 50, '🏛️'), mk('s-pz', fill(x.pz, { n: 1 }), S.pz, 1, 50, '🧩'), mk('s-ls', fill(x.ls, { n: 1 }), S.ls, 1, 50, '🎓'),
      mk('s-win', fill(x.win, { n: 1 }), S.wins, 1, 50, '🏆'), mk('s-login', fill(x.login, { n: 3 }), S.login, 3, 50, '📅'), mk('s-pull', fill(x.pull, { n: 1 }), S.pulls, 1, 50, '🎰'),
      mk('s-boss', fill(x.beatS || x.beat, { g: gn('reversi'), n: 4 }), S.p3('reversi').best, 4, 50, '👑'),
    ];
  }
  const LINES = (() => { const L = []; for (let i = 0; i < 4; i++) { L.push([0, 1, 2, 3].map(j => i * 4 + j)); L.push([0, 1, 2, 3].map(j => j * 4 + i)); } L.push([0, 5, 10, 15], [3, 6, 9, 12]); return L; })();
  const LINE_COINS = 200, CARD_COINS = 1000, MONTH_ALL = 500;
  function monthly(S) {
    const x = X(), B = base(S), k = ym(), r = rng('atlas-ms-' + k), play = (C.playable() || []).filter(id => G(id));
    const pickG = (avoid, cond) => { const L = play.filter(id => !avoid.includes(id) && (!cond || cond(id))); return L.length ? L[Math.floor(r() * L.length)] : play[0]; };
    if (!B.g || !B.g[0]) { const a = pickG([]), b = pickG([a]), c = pickG([a, b], id => (B.best[id] || 0) < 7 && (C.levels(id) || 0) >= 7); if (a && b && c) { B.g = [a, b, c]; C.save(C.W()); } }   // (the month's games, fixed once picked)
    const [g1, g2, g3] = B.g || [play[0], play[1], play[2]];
    const diff = (a, b) => Math.max(0, (a || 0) - (b || 0)), M = ms(), mpg = (M.b[k] && M.b[k].pg) || {};
    const L = [
      mk(`m-${k}-p1`, fill(x.playN, { g: gn(g1), n: 3 }), diff(S.playM(g1), B.pm[g1]), 3, 150, '🎲'),
      mk(`m-${k}-p2`, fill(x.playN, { g: gn(g2), n: 3 }), diff(S.playM(g2), B.pm[g2]), 3, 150, '🎲'),
      mk(`m-${k}-boss`, fill(x.beat, { g: gn(g3), n: 7 }), S.p3(g3).best >= 7 ? 1 : 0, 1, 300, '👑'),
      mk(`m-${k}-games`, fill(x.games, { n: 5 }), S.ids.filter(id => S.playM(id) > (B.pm[id] || 0)).length, 5, 250, '🌍'),
      mk(`m-${k}-pz`, fill(x.pz, { n: 10 }), diff(S.pz, B.pz), 10, 200, '🧩'),
      mk(`m-${k}-ls`, fill(x.ls, { n: 2 }), diff(S.ls, B.ls), 2, 200, '🎓'),
      mk(`m-${k}-win`, fill(x.win, { n: 5 }), diff(S.wins, B.wins), 5, 200, '🏆'),
      mk(`m-${k}-login`, fill(x.login, { n: 10 }), diff(S.login, B.login), 10, 250, '📅'),
      mk(`m-${k}-map`, fill(x.page, { p: C.t('tab.map') }), mpg.map ? 1 : 0, 1, 100, '🗺️'),
    ];
    L.push(Object.assign(mk(`m-${k}-all`, fill(x.all, { n: MONTH_ALL }), L.filter(m => M.c[m.id]).length, L.length, MONTH_ALL, '⭐'), { all: true }));
    return L;
  }
  // レジェンダリー 1, 2, 3 … (2026-11-18 ユーザー：コンプしたら次のレジェンダリーへ). When every mission of a stage has been claimed, the
  // next stage opens with the same missions made harder (and paying more). Stage 1 keeps its old ids (l-all …); stage k ≥ 2 uses
  // l<k>-all …. A target that can no longer grow (every game, every achievement, every puzzle …) drops out of the later stages.
  const lgPay = (c, k) => Math.round(c * (1 + .5 * (k - 1)) / 100) * 100;
  function legendSet(S, k) {
    const x = X(), id0 = k === 1 ? 'l-' : 'l' + k + '-', L = [];
    let meta = {}; try { meta = (JSON.parse(localStorage.getItem('atlas-ach-meta') || '{}') || {}).l3 || {}; } catch (e) {}
    const lvR = id => meta[id] || (window.AtlasNPC && AtlasNPC.CEL && AtlasNPC.CEL[id]) || C.levels(id) || 0;   // (the top level that counts for the awards: reversi's 天上 levels are a benchmark)
    const lvd = S.ids.filter(id => lvR(id) > 0), push = (key, tx, have, need, coins, ic) => L.push(mk(id0 + key, tx, have, need, lgPay(coins, k), ic));
    // 1 · every game  (stage 1: play each; then: n achievements in each)
    if (k === 1) push('all', x.allG, S.ids.filter(S.touched).length + S.muN, S.ids.length + S.muAll, 3000, '🌏');
    else {
      const per = id => S.ACH.filter(a => a.gid === id), cap = Math.min(...S.ids.map(id => per(id).length)), n = k2 => Math.min(3 * (k2 - 1), cap);
      if (n(k) > (k > 2 ? n(k - 1) : 0)) push('all', fill(x.allA, { n: n(k) }), S.ids.filter(id => per(id).filter(a => a.done).length >= n(k)).length, S.ids.length, 3000, '🌏');
    }
    // 2 · beat Lv.l+ in n games  (Lv. rises by 3 a stage up to 20, then the number of games grows)
    const bl = k2 => Math.min(7 + 3 * (k2 - 1), 20), bn = k2 => { const l = bl(k2), s = Math.max(0, k2 - 1 - Math.ceil((20 - 7) / 3)); const n = 10 + 5 * s, have = lvd.filter(id => lvR(id) >= l).length; return k2 === 1 || have < 10 ? n : Math.min(n, have); };
    if (k === 1 || bl(k) > bl(k - 1) || bn(k) > bn(k - 1)) push(k === 1 ? 'boss10' : 'boss', fill(x.beatN, { n: bn(k), l: bl(k) }), S.ids.filter(id => S.p3(id).best >= bl(k)).length, bn(k), 2000, '👑');
    // 3 · the strongest AI  (stage 1: of any game; then: of n games)
    if (k === 1) { const top = S.ids.some(id => { const n = C.levels(id); return n && S.p3(id).best >= n; }); push('top', x.top, top ? 1 : 0, 1, 3000, '🐉'); }
    else { const tn = k2 => lvd.length < 10 ? 2 * k2 - 1 : Math.min(2 * k2 - 1, lvd.length); if (tn(k) > tn(k - 1)) push('top', fill(x.topN, { n: tn(k) }), lvd.filter(id => S.p3(id).best >= lvR(id)).length, tn(k), 3000, '🐉'); }
    // 4 … · grow by the stage (capped where everything has been done)
    const grow = (key, base, step, cap, have, txk, coins, ic) => { const n = k2 => Math.min(base + step * (k2 - 1), cap || 1e9); if (k === 1 || n(k) > n(k - 1)) push(key, fill(x[txk], { n: n(k) }), have, n(k), coins, ic); };
    grow('ach', 100, 150, S.ACH.length, S.ach, 'ach', 1500, '🏅');
    grow('pz', 500, 500, S.pzAll, S.pz, 'pz', 2000, '🧩');
    grow('ls', 50, 50, S.lsAll, S.ls, 'ls', 2000, '🎓');
    grow('win', 100, 100, 0, S.wins, 'win', 2000, '🏆');
    grow('login', 30, 30, 0, S.login, 'login', 1500, '📅');
    grow('pull', 100, 100, 0, S.pulls, 'pull', 1500, '🎰');
    return L;
  }
  function legendStage(S) {
    const M = ms(); let k = 1;
    while (k < 60) { const L = legendSet(S, k); if (!L.length || !L.every(m => M.c[m.id])) break; k++; }
    return k;
  }
  function legend(S) { const k = legendStage(S), L = legendSet(S, k); L.stage = k; return L; }

  /* ---------- ウィークリー (2026-12-01, the weekly event) ----------
     Every Monday a 今週のゲーム, the same for everyone: picked by the week from the games with an AI on the 3D table (never last
     week's). Its three missions pay double (¢300 / ¢400 / ¢300); the coins of its achievements won this week are paid once more (×2,
     claimed by hand); clearing all three gives the week's limited frame (AtlasArt.WEEKLY, one a week in turn — ¢500 instead when it
     is owned already). W.ms.w[monday] = { g, pm, w, best, pz, ls, lv, k3, a (its achievements done at the week's start), p (those
     paid twice) } — a snapshot taken the first time the week is seen; the last two weeks are kept. */
  const pad2 = n => String(n).padStart(2, '0');
  const wkMon = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  const wkKey = m => m.getFullYear() + '-' + pad2(m.getMonth() + 1) + '-' + pad2(m.getDate());
  const wkNo = m => Math.round((Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()) - Date.UTC(2026, 10, 30)) / 6048e5);   // (week 0 = Monday 2026-11-30)
  const ACH_COINS = [50, 120, 300, 800];   // (shared/atlas.js TIER_COINS)
  const WK_OWNED = 500, KDAN = { shogi: 1, go: 1, gomoku: 1 };   // (級・段 games: no Lv. mission)
  const wkPool = () => C.games.map(g => g.id).filter(id => ((window.AtlasNPC && AtlasNPC.LEVELS) || {})[id] >= 3).sort();   // (a list known before anything loads: the same pick for everyone)
  function wkPick(m, P) {
    if (!P.length) return null;
    const at = d => Math.floor(rng('atlas-wk-' + wkKey(d))() * P.length), i = at(m), pm = new Date(m); pm.setDate(pm.getDate() - 7);
    return P[i === at(pm) ? (i + 1) % P.length : i];
  }
  const wkFrame = m => { const F = (window.AtlasArt && AtlasArt.WEEKLY) || []; return F.length ? F[((wkNo(m) % F.length) + F.length) % F.length] : null; };
  function wkBase(S) {
    const M = ms(), m = wkMon(), k = wkKey(m); M.w = M.w || {};
    let B = M.w[k];
    if (!B || !B.g) {
      const g = wkPick(m, wkPool()); if (!g) return null;
      const pr = S.P[g] || {}, tot = G(g).total || {}, p3 = S.p3(g), top = C.levels(g) || 0;
      const k3 = tot.pz && (pr.pz || 0) + 2 <= tot.pz ? 'pz' : tot.ls && (pr.ls || 0) < tot.ls ? 'ls' : !KDAN[g] && p3.best < top ? 'beat' : 'win3';
      B = M.w[k] = { g, pm: S.playM(g), w: p3.w, best: p3.best, pz: pr.pz || 0, ls: pr.ls || 0, lv: Math.min(Math.max(p3.best + 1, 2), top), k3, a: S.ACH.filter(a => a.gid === g && a.done).map(a => a.id), p: [] };
      Object.keys(M.w).sort().slice(0, -2).forEach(x => delete M.w[x]);
      C.save(C.W());
    }
    B.a = B.a || []; B.p = B.p || [];
    return { B, k, m };
  }
  function weekly(S) {
    const o = wkBase(S); if (!o) return null;
    const { B, k, m } = o, x = X(), g = B.g, pr = S.P[g] || {}, p3 = S.p3(g), M = ms(), diff = (a, b) => Math.max(0, (a || 0) - (b || 0));
    const t3 = B.k3 === 'pz' ? mk(`w-${k}-pz`, fill(x.wkPz, { g: gn(g), n: 2 }), diff(pr.pz, B.pz), 2, 300, '🧩')
      : B.k3 === 'ls' ? mk(`w-${k}-ls`, fill(x.wkLs, { g: gn(g) }), diff(pr.ls, B.ls), 1, 300, '🎓')
        : B.k3 === 'beat' ? mk(`w-${k}-beat`, fill(x.beat, { g: gn(g), n: B.lv }), p3.best >= B.lv ? 1 : 0, 1, 300, '👑')
          : mk(`w-${k}-win3`, fill(x.wkWinN, { g: gn(g), n: 3 }), diff(p3.w, B.w), 3, 300, '👑');
    const L = [mk(`w-${k}-play`, fill(x.playN, { g: gn(g), n: 3 }), diff(S.playM(g), B.pm), 3, 300, '🎲'), mk(`w-${k}-win`, fill(x.wkWin, { g: gn(g) }), diff(p3.w, B.w), 1, 400, '🏆'), t3];
    const f = wkFrame(m), own = !!(f && (C.W().owned || []).includes(f)), allId = `w-${k}-all`;
    const all = Object.assign(mk(allId, x.wkAll, L.filter(q => M.c[q.id]).length, 3, own && !M.c[allId] ? WK_OWNED : 0, '🖼️'), { all: true, frame: f, own });
    const fresh = S.ACH.filter(a => a.gid === g && a.done && !B.a.includes(a.id)), due = fresh.filter(a => !B.p.includes(a.id));
    const x2 = { id: `w-${k}-x2`, n: fresh.length, amt: due.reduce((s2, a) => s2 + (ACH_COINS[a.tier] || 0), 0), due: due.map(a => a.id) };
    const left = 7 - (new Date().getDay() + 6) % 7;
    return { k, m, g, L, all, x2, f, left, list: L.concat(all) };
  }
  function claimX2() {
    const s = state(), w = s.wk; if (!w || !w.x2.amt) return 0;
    const o = wkBase(s.S); o.B.p = o.B.p.concat(w.x2.due);
    const W = C.W(); W.bonus = (W.bonus || 0) + w.x2.amt; C.save(W);
    try { C.sfx('coin'); } catch (e) {} try { C.confetti(36); } catch (e) {}
    C.refresh(); sync(); return w.x2.amt;
  }
  // what can be claimed now
  function state() {
    const S = ST(), M = ms(), st = starter(S), mo = monthly(S), lg = legend(S), wk = weekly(S);
    const stClaimed = i => !!M.c[st[i].id];
    const lines = LINES.map((L, i) => ({ id: 'sl-' + i, L, ok: L.every(stClaimed) }));
    const card = { id: 'sc-all', ok: st.every((_, i) => stClaimed(i)) };
    const can = m => m.ok && !M.c[m.id];
    const n = { st: st.filter(can).length, wk: wk ? wk.list.filter(can).length + (wk.x2.amt ? 1 : 0) : 0, mo: mo.filter(can).length, lg: lg.filter(can).length };
    return { S, M, st, mo, lg, wk, lines, card, can, n };
  }
  function claim(id, coins) {
    const M = ms(); if (M.c[id]) return; M.c[id] = Date.now();
    const W = C.W(); W.bonus = (W.bonus || 0) + coins;
    if (/^w-.*-all$/.test(id)) { const f = wkFrame(wkMon()); if (f && !(W.owned || []).includes(f)) { W.owned = W.owned || []; W.owned.push(f); wkGot = f; } }   // (ウィークリー: the week's limited frame)
    C.save(W);
    try { C.sfx('coin'); } catch (e) {}
    try { C.confetti(coins >= 500 ? 90 : 36); } catch (e) {}
    C.refresh(); sync();
  }

  // a finished line / the full card pays out by itself (no button of its own): returns what was new, for the effect
  function bingo() {
    const s = state(), M = s.M, nl = [], W = C.W(); let coins = 0, card = false;
    s.lines.forEach((L, i) => { if (L.ok && !M.c[L.id]) { M.c[L.id] = Date.now(); coins += LINE_COINS; nl.push(i); } });
    if (s.card.ok && !M.c[s.card.id]) { M.c[s.card.id] = Date.now(); coins += CARD_COINS; card = true; }
    if (!coins) return null;
    W.bonus = (W.bonus || 0) + coins; C.save(W); C.refresh(); sync();
    return { lines: nl, card, coins };
  }
  function playBingo(b) {
    if (!b || !ov) return;
    const grid = ov.querySelector('.msgrid'); if (!grid) return;
    const cells = grid.querySelectorAll('.mscell'), x = X();
    b.lines.forEach((li, k) => LINES[li].forEach((ci, j) => { const c = cells[ci]; if (!c) return; c.classList.remove('bg'); void c.offsetWidth; c.style.animationDelay = (k * 380 + j * 90) + 'ms'; c.classList.add('bg'); }));
    b.lines.forEach((li, k) => { const mk = grid.querySelector(`.msmk[data-l="${li}"]`); if (mk) { mk.classList.remove('pop'); void mk.offsetWidth; mk.querySelector('i').style.animationDelay = (k * 380 + 300) + 'ms'; mk.classList.add('pop'); } });
    const t = b.lines.length * 380 + 300;
    setTimeout(() => {
      if (!ov || !grid.isConnected) return;
      const el = document.createElement('div'); el.className = 'msbingo' + (b.card ? ' all' : '');
      el.innerHTML = `<b>${C.esc(b.card ? '🌟 ' + x.bingo : x.bingo + (b.lines.length > 1 ? ' ×' + b.lines.length : ''))}</b><span><i>¢</i>+${b.coins.toLocaleString()}</span>`;
      grid.parentNode.appendChild(el);
      try { C.sfx('coin'); } catch (e) {}
      try { C.confetti(b.card ? 120 : 60); } catch (e) {}
      setTimeout(() => el.remove(), 2200);
    }, t);
  }

  /* ---------- the button and the popup ---------- */
  // ホシマル: a little star with a ribbon (the missions' own guide)
  const HOSHI = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="msS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ffb21e"/></linearGradient></defs>
    <path d="M50 6l12.6 25.5 28.2 4.1-20.4 19.9 4.8 28.1L50 70.4 24.8 83.6l4.8-28.1L9.2 35.6l28.2-4.1z" fill="url(#msS)" stroke="#e08a00" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="41" cy="47" rx="3.6" ry="4.6" fill="#3a2a1a"/><ellipse cx="59" cy="47" rx="3.6" ry="4.6" fill="#3a2a1a"/><circle cx="42.2" cy="45.4" r="1.2" fill="#fff"/><circle cx="60.2" cy="45.4" r="1.2" fill="#fff"/>
    <path d="M44 56q6 5 12 0" fill="none" stroke="#3a2a1a" stroke-width="2.6" stroke-linecap="round"/><circle cx="35" cy="55" r="3.4" fill="#ff8a7a" opacity=".6"/><circle cx="65" cy="55" r="3.4" fill="#ff8a7a" opacity=".6"/>
    <path d="M62 14q8-6 14 0q-7 2-8 9z" fill="#ff5d5d"/></svg>`;
  let btn = null, ov = null, tab = 'st', ord = {}, lgSeen = 0, lgUp = 0, wkGot = null;   // ord: the list order fixed while the popup is open (a claimed one stays where it was)
  function css() {
    if (document.getElementById('msCss')) return;
    const s = document.createElement('style'); s.id = 'msCss';
    s.textContent = `
.msbtn{position:fixed;z-index:40;right:max(18px,env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));width:66px;height:66px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 35% 30%,#fff7d6,#ffd65a 70%);box-shadow:0 5px 0 #e9b23a,0 14px 26px -10px rgba(120,70,0,.55);cursor:pointer;display:grid;place-items:center;padding:0;transition:transform .15s}
.msbtn:hover{transform:translateY(-2px) rotate(-4deg)}.msbtn:active{transform:translateY(2px)}
.msbtn svg{width:46px;height:46px;animation:msBob 3.2s ease-in-out infinite}
@keyframes msBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.msbtn b{position:absolute;top:-6px;right:-6px;min-width:24px;height:24px;padding:0 6px;border-radius:99px;background:#ff5d5d;color:#fff;font:900 13px/24px var(--font,sans-serif);box-shadow:0 2px 0 #c43a3a;border:2px solid #fff}
.msbtn b:empty{display:none}.msbtn span{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#2b3044;color:#fff;font:900 10.5px/1 var(--font,sans-serif);padding:4px 8px;border-radius:99px;white-space:nowrap}
.msbtn.tuck{transform:translateX(calc(100% - 22px + max(18px,env(safe-area-inset-right))));transition:transform .3s cubic-bezier(.3,.8,.4,1)}.msbtn.tuck:hover,.msbtn.tuck:active{transform:translateX(calc(100% - 22px + max(18px,env(safe-area-inset-right))))}
.msbtn.tuck svg{animation:none}
@media (max-width:600px){.msbtn{width:56px;height:56px;bottom:calc(76px + env(safe-area-inset-bottom))}.msbtn svg{width:38px;height:38px}}
.msnf{position:fixed;z-index:2147482990;right:max(16px,env(safe-area-inset-right));bottom:calc(160px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;pointer-events:none}
.msnf .b{pointer-events:auto;position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;width:min(360px,calc(100vw - 32px));padding:8px 12px 8px 8px;border-radius:20px;background:#fffdf7;border:2px solid #fff;box-shadow:0 5px 0 #f3d48a,0 18px 34px -14px rgba(60,30,0,.55);font:inherit;color:var(--ink,#2b3044);text-align:start;cursor:pointer;transform:translateX(120%);opacity:0;transition:transform .45s cubic-bezier(.3,1.4,.5,1),opacity .3s}
.msnf .b.on{transform:none;opacity:1}.msnf .b.out{transform:translateX(120%);opacity:0;transition:transform .35s ease-in,opacity .35s}
.msnf .b::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.85) 45%,transparent 60%);transform:translateX(-120%);animation:msShine 1.1s .45s ease-out forwards;pointer-events:none}
@keyframes msShine{to{transform:translateX(120%)}}
.msnf .pic{flex:none;width:46px;height:46px;animation:msNfPop .6s .25s cubic-bezier(.3,1.6,.5,1) both}.msnf .pic svg{width:100%;height:100%}.msnf .pic img{width:100%;height:100%;object-fit:contain}
@keyframes msNfPop{from{transform:scale(.3) rotate(-30deg)}to{transform:none}}
.msnf .tx{flex:1;min-width:0;line-height:1.3;display:flex;flex-direction:column}.msnf .k{font-size:11px;font-weight:900;letter-spacing:.08em;color:#e09a00}
.msnf .b.acc .n{white-space:normal;font-size:13.5px}.msnf .b.acc .pic{display:grid;place-items:center;background:#fff;border-radius:50%}.msnf .b.acc .pic svg{width:30px;height:30px}
.msnf .k .more{font-style:normal;margin-inline-start:.6em;padding:0 .5em;border-radius:99px;background:#ffe9a8;color:#a66a00;letter-spacing:0}
.msnf .n{font-size:14.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msnf .c{flex:none;display:flex;align-items:center;gap:4px;font:900 14px var(--font,sans-serif);color:#a66a00;background:#fff3c4;border-radius:99px;padding:4px 10px 4px 5px}
.msnf .c i{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a8,#ffc928 45%,#e09a00);font-size:10px;font-style:normal;color:#8a5a00}
[dir=rtl] .msnf{right:auto;left:max(16px,env(safe-area-inset-left))}[dir=rtl] .msnf .b{transform:translateX(-120%)}[dir=rtl] .msnf .b.on{transform:none}
@media (max-width:600px){.msnf{right:50%;bottom:auto;top:max(10px,var(--sat,env(safe-area-inset-top)));transform:translateX(50%)}.msnf .b{transform:translateY(-140%)}.msnf .b.out{transform:translateY(-140%)}}
/* (2026-12-04 ユーザー「戻るボタンが効かない」) on phones the banner lies over the header (ホーム・コイン・設定): a tap goes through it to
   the button under it; leaving, it never catches a tap */
.msnf .b.out{pointer-events:none}
@media (max-width:600px),(pointer:coarse){.msnf .b{pointer-events:none}}
/* ---- the popup (2026-12-09 ユーザー「ミッションのUIが貧弱なのでリッチに」: one fixed size on every tab, a colour per tab, a hero
   band, the bingo card with its line markers, mission cards; a wide two-pane layout in a browser) ---- */
.msov{position:fixed;inset:0;z-index:120;background:rgba(30,20,10,.46);display:grid;place-items:center;padding:12px;opacity:0;pointer-events:none;transition:opacity .2s}
.msov.on{opacity:1;pointer-events:auto}
.msp{--tc:#f5a00c;--tc2:#fff1c4;position:relative;width:min(760px,100%);height:min(800px,calc(100dvh - 24px));display:flex;flex-direction:column;background:#fffaf0;border-radius:28px;border:3px solid #fff;box-shadow:0 30px 70px -20px rgba(60,30,0,.6);overflow:hidden;transform:translateY(20px) scale(.97);transition:transform .25s cubic-bezier(.3,1.4,.5,1);font-family:var(--font,sans-serif);color:var(--ink,#2b3044)}
.msp[data-tab=wk]{--tc2:color-mix(in srgb,var(--tc) 20%,#fff)}
.msp[data-tab=mo]{--tc:#3b93ea;--tc2:#e1efff}
.msp[data-tab=lg]{--tc:#9356ee;--tc2:#efe3ff}
.msov.on .msp{transform:none}
.msx{position:absolute;z-index:6;top:12px;inset-inline-end:12px;width:40px;height:40px;border-radius:50%;border:0;background:#f1e6cf;font-size:18px;cursor:pointer;color:var(--ink,#2b3044);transition:transform .15s,background .15s}
.msx:hover{transform:rotate(90deg);background:#ead9b8}
.msside{flex:none;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--tc2),#fffaf0 92%);transition:background .3s}
.mshd{display:flex;align-items:center;gap:12px;padding:14px 60px 8px 16px}
.mshd .pic{flex:none;width:64px;height:64px;filter:drop-shadow(0 4px 4px rgba(120,70,0,.25));animation:msBob 3.2s ease-in-out infinite}.mshd .pic svg{width:100%;height:100%}
.mshd .say{flex:1;min-width:0}.mshd .say small{font-size:12px;font-weight:900;color:#c98a2a}.mshd h3{margin:0;font-size:20px;font-weight:900}
.mshd .say p{margin:2px 0 0;font-size:13.5px;font-weight:800;line-height:1.45;min-height:2.9em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mstabs{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:4px;margin:2px 14px 0;padding:4px;border-radius:20px;background:#f1e6cf}
.mstabs button{--k:#f5a00c;position:relative;min-width:0;border:0;border-radius:16px;background:transparent;padding:6px 2px 7px;font:900 12.5px var(--font,sans-serif);color:#6b7088;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;transition:background .2s,color .2s,transform .15s}
.mstabs button[data-t=mo]{--k:#3b93ea}.mstabs button[data-t=lg]{--k:#9356ee}.mstabs button[data-t=wk]{--k:var(--wc,#2bb59a)}
.mstabs button:hover{color:var(--ink,#2b3044)}.mstabs button:active{transform:scale(.97)}
.mstabs .ti{font-size:20px;line-height:1.1;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.mstabs .tl{min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:center}.mstabs .tl b{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mstabs .tp{display:none}
.mstabs button.on{background:#fff;color:var(--ink,#2b3044);box-shadow:0 3px 0 color-mix(in srgb,var(--k) 45%,#efe3c8)}.mstabs button.on .ti{transform:scale(1.15) rotate(-6deg)}
.mstabs button[data-t=lg].on{background:linear-gradient(135deg,#fff7d6,#f6e4ff 55%,#e2f1ff)}
.mstabs .bd{position:absolute;top:-5px;inset-inline-end:4px;min-width:19px;height:19px;border-radius:99px;background:#ff5d5d;color:#fff;font:900 11px/19px var(--font,sans-serif);font-style:normal;padding:0 5px;box-shadow:0 2px 0 #c43a3a;animation:msBadge 1.8s ease-in-out infinite}
@keyframes msBadge{0%,80%,100%{transform:none}88%{transform:scale(1.2)}}
.msready{display:none}
.msmain{flex:1;min-height:0;display:flex;flex-direction:column}
/* the hero band: what this tab is, at a glance */
.mshero{position:relative;flex:none;display:flex;align-items:center;gap:12px;margin:12px 14px 0;padding:10px 14px;border-radius:20px;overflow:hidden;background:linear-gradient(115deg,var(--tc2),#fff 75%);border:2px solid color-mix(in srgb,var(--tc) 28%,#fff);box-shadow:0 4px 0 color-mix(in srgb,var(--tc) 20%,#efe3c8)}
.mshero::before{content:'';position:absolute;inset:0;background:radial-gradient(circle,color-mix(in srgb,var(--tc) 22%,transparent) 1.6px,transparent 2px) 0 0/16px 16px;-webkit-mask:linear-gradient(90deg,transparent 35%,#000);mask:linear-gradient(90deg,transparent 35%,#000);pointer-events:none}
[dir=rtl] .mshero::before{-webkit-mask:linear-gradient(270deg,transparent 35%,#000);mask:linear-gradient(270deg,transparent 35%,#000)}
.mshero>*{position:relative}
.mshero .hic{flex:none;width:48px;height:48px;border-radius:15px;display:grid;place-items:center;font-size:27px;background:#fff;box-shadow:0 3px 0 color-mix(in srgb,var(--tc) 35%,#efe3c8),inset 0 0 0 2px color-mix(in srgb,var(--tc) 25%,#fff)}
.mshero .hic img{width:100%;height:100%;object-fit:cover;border-radius:13px}
.mshero .ht{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.mshero .ht>b{font-size:19px;font-weight:900;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mshero .hk{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;font-size:12px;font-weight:900;color:color-mix(in srgb,var(--tc) 55%,#5a4a30)}
.mshero .hk em{font-style:normal;color:#fff;background:#ff8a3d;border-radius:99px;padding:2px 9px;box-shadow:0 2px 0 #d9621a}
.mshero .pips{display:flex;gap:2px;font-size:13px;letter-spacing:0}.mshero .pips i{font-style:normal;color:#e6d8b8;transition:color .3s}.mshero .pips i.on{color:#ffb21e;text-shadow:0 0 6px rgba(255,190,40,.8)}
.msring{--p:0;flex:none;position:relative;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--tc) calc(var(--p) * 1%),color-mix(in srgb,var(--tc) 14%,#efe6d3) 0)}
.msring::before{content:'';position:absolute;inset:6px;border-radius:50%;background:#fff}
.msring b,.msring small{position:relative}.msring b{font:900 19px/1 var(--round,var(--font))}.msring small{position:absolute;bottom:10px;font:900 11.5px/1 var(--round,var(--font));color:#8a6a38}
.msring b{transform:translateY(-5px)}
.mshero .pot{display:inline-flex;align-items:center;gap:4px;padding:1px 9px 1px 3px;border-radius:99px;background:rgba(255,255,255,.75);color:#a66a00;box-shadow:inset 0 0 0 1.5px #f6d79a}.mshero .pot i{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a8,#ffc928 45%,#e09a00);font-size:9.5px;font-style:normal;color:#8a5a00}
.msrow .ic.fr{position:relative}.msrow .ic.fr .fhs{position:absolute;inset:16%;display:grid;place-items:center}.msrow .ic.fr .fhs svg{width:100%;height:100%}.msrow .ic.fr img{position:relative}
.msplay{flex:none;height:40px;padding:0 16px;border-radius:99px;border:0;background:var(--tc);color:#fff;font:900 14px var(--font,sans-serif);box-shadow:0 3px 0 color-mix(in srgb,var(--tc) 60%,#000 20%);cursor:pointer;transition:transform .15s}
.msplay:hover{transform:translateY(-1px)}.msplay:active{transform:translateY(2px);box-shadow:0 1px 0 color-mix(in srgb,var(--tc) 60%,#000 20%)}
.msp[data-tab=lg] .mshero{background:linear-gradient(120deg,#35205f,#5f37a8 55%,#b45fd0);border-color:#c9a6ff;box-shadow:0 4px 0 #3a2468;color:#fff}
.msp[data-tab=lg] .mshero::before{background:radial-gradient(circle,rgba(255,255,255,.85) 1px,transparent 1.6px) 0 0/23px 19px,radial-gradient(circle,rgba(255,230,150,.7) 1.2px,transparent 1.8px) 9px 7px/31px 27px;-webkit-mask:none;mask:none;animation:msTw 4s ease-in-out infinite}
@keyframes msTw{50%{opacity:.45}}
.msp[data-tab=lg] .mshero .hk{color:#f3e6ff}.msp[data-tab=lg] .mshero .hic{background:linear-gradient(135deg,#fff3c4,#f2dcff);box-shadow:0 3px 0 #2a1850}
.msp[data-tab=lg] .msring{background:conic-gradient(#ffd34d calc(var(--p) * 1%),rgba(255,255,255,.22) 0)}.msp[data-tab=lg] .msring::before{background:#3d2470}.msp[data-tab=lg] .msring small{color:#e8d6ff}
.msbd{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 14px 16px}
.msbd.in>*{animation:msIn .35s cubic-bezier(.3,1.2,.5,1) both}
@keyframes msIn{from{opacity:0;transform:translateY(10px)}}
/* スターター: the bingo card — markers for the columns (and ↙) above, for the rows (and ↘) at the side */
.msbd.stb{display:flex;flex-direction:column}
.msgw{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.msgrid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 28px;grid-template-rows:28px repeat(4,minmax(80px,1fr)) auto;gap:6px;isolation:isolate}
.msnote{grid-column:1/5;grid-row:6;align-self:center;display:flex;flex-wrap:nowrap;overflow:hidden;white-space:nowrap;gap:2px 14px;font-size:12px;font-weight:800;color:#a07a48;padding:0 2px}
.mscell{--h:40;position:relative;min-height:0;min-width:0;border-radius:16px;border:2px solid #efe3c8;background:#fff;padding:6px 4px 5px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:2px;text-align:center;box-shadow:0 3px 0 #efe3c8;font:inherit;color:inherit;cursor:default;transition:transform .15s}
.mscell .ic{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:19px;line-height:1;background:hsl(var(--h) 90% 93%);box-shadow:inset 0 -2px 0 hsl(var(--h) 60% 85%)}
.mscell .tx{font-size:11px;font-weight:800;line-height:1.3;color:#4a5068;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.mscell .cn{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:900;color:#a07a48;white-space:nowrap}
.mscell .cn i{display:inline-grid;place-items:center;width:14px;height:14px;border-radius:50%;background:#ffc928;color:#8a5a00;font-size:9px;font-style:normal}
.mscell .cn em{font-style:normal;color:#b9a988;margin-inline-end:2px}
.mscell.can{border-color:#ffb21e;background:linear-gradient(180deg,#fffbe9,#fff1c4);box-shadow:0 3px 0 #f0c25a;cursor:pointer}.mscell.can:hover{transform:translateY(-2px)}.mscell.can:active{transform:translateY(1px)}
.mscell.can::before{content:'';position:absolute;inset:-7px;border-radius:23px;background:rgba(255,178,30,.5);z-index:-1;pointer-events:none;transform:scale(.85);will-change:transform,opacity;animation:msGlow 1.6s ease-in-out infinite}.mscell.can .cn{color:#d17c00}
.mscell.can .ic{animation:msWig 1.6s ease-in-out infinite}.mscell.can .cn{padding:1px 8px 1px 3px;border-radius:99px;background:#fff;box-shadow:0 2px 0 #f0c25a;animation:msRb2 1.6s ease-in-out infinite}
@keyframes msRb2{0%,100%{transform:none}50%{transform:translateY(-2px)}}
@keyframes msWig{0%,60%,100%{transform:none}70%{transform:rotate(-12deg) scale(1.08)}85%{transform:rotate(10deg) scale(1.08)}}
@keyframes msGlow{0%,100%{transform:scale(.85);opacity:1}50%{transform:scale(1);opacity:0}}
.mscell.got{background:#f1fbf5;border-color:#bfe8d2;box-shadow:0 3px 0 #bfe8d2}.mscell.got .ic{visibility:hidden}.mscell.got .tx,.mscell.got .cn{opacity:.55}
.mscell .stp{position:absolute;top:2px;left:50%;width:44px;height:44px;margin:0 0 0 -22px;border-radius:50%;border:3px solid rgba(30,163,108,.6);display:grid;place-items:center;font-size:26px;font-weight:900;color:rgba(30,163,108,.75);transform:rotate(-14deg);box-shadow:inset 0 0 0 3px rgba(255,255,255,.7),inset 0 0 0 5px rgba(30,163,108,.25);background:rgba(255,255,255,.35);pointer-events:none}
.mscell.nw .stp{animation:msStamp .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes msStamp{0%{opacity:0;transform:rotate(-40deg) scale(2.2)}100%{opacity:1;transform:rotate(-14deg) scale(1)}}
.mscell.bg{animation:msBg .7s cubic-bezier(.3,1.5,.5,1) both}
@keyframes msBg{0%{transform:scale(1)}40%{transform:scale(1.1);background:#fff3a8;border-color:#ffb21e;box-shadow:0 0 0 4px rgba(255,190,40,.55),0 0 22px 6px rgba(255,190,40,.6)}100%{transform:scale(1)}}
.msmk{--p:0;display:grid;place-items:center;min-width:0;min-height:0}
.msmk i{position:relative;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:900;color:#cdbb95;background:conic-gradient(#ffc23d calc(var(--p) * 1%),#efe3c8 0)}
.msmk i::before{content:'';position:absolute;inset:3px;border-radius:50%;background:#fffaf0}
.msmk i b{position:relative;font-weight:900}
.msmk.on i{background:radial-gradient(circle at 35% 30%,#fff6b0,#ffc928 50%,#e89a00);color:#fff;box-shadow:0 2px 0 #c77f00,0 0 12px rgba(255,190,40,.75)}.msmk.on i::before{display:none}.msmk.on i b{text-shadow:0 1px 0 #b36d00}
.msmk.pop i{animation:msMk .8s cubic-bezier(.3,1.6,.5,1) both}
@keyframes msMk{0%{transform:scale(.3) rotate(-120deg)}60%{transform:scale(1.45) rotate(10deg)}100%{transform:none}}
.msbingo{position:absolute;left:50%;top:50%;z-index:5;width:max-content;max-width:calc(100% - 8px);white-space:nowrap;display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 26px;border-radius:22px;background:linear-gradient(180deg,#fff7c8,#ffd65a);border:3px solid #fff;box-shadow:0 6px 0 #e9a21a,0 18px 36px -10px rgba(120,70,0,.6);pointer-events:none;animation:msPop 2.2s cubic-bezier(.3,1.5,.5,1) both}
.msbingo b{font-size:28px;font-weight:900;color:#c4500a;letter-spacing:.04em;text-shadow:0 2px 0 #fff}.msbingo span{display:inline-flex;align-items:center;gap:4px;font-size:16px;font-weight:900;color:#8a5a00}
.msbingo span i{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#ffc928;font-size:11px;font-style:normal;border:1.5px solid #e09a00}
.msbingo.all{background:linear-gradient(120deg,#fff3c4,#ffd9f0,#d9f0ff)}
@keyframes msPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.4) rotate(-8deg)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08) rotate(2deg)}25%,80%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}100%{opacity:0;transform:translate(-50%,-62%) scale(.96)}}
/* the mission cards (ウィークリー・マンスリー・レジェンダリー) */
.mslist{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:start}
.msrow{position:relative;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:18px;background:#fff;border:2px solid #efe3c8;box-shadow:0 4px 0 #efe3c8;overflow:hidden;transition:transform .15s}
.msrow .ic{flex:none;width:44px;height:44px;border-radius:14px;background:color-mix(in srgb,var(--tc) 14%,#fff);box-shadow:inset 0 -3px 0 color-mix(in srgb,var(--tc) 22%,#fff);display:grid;place-items:center;font-size:23px}
.msrow .md{flex:1;min-width:0}.msrow .md b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;font-weight:900;line-height:1.35}
.msrow .bar{position:relative;display:block;height:10px;border-radius:99px;background:#efe6d3;overflow:hidden;box-shadow:inset 0 1px 2px rgba(80,50,0,.12)}
.msrow .bar i{display:block;height:100%;min-width:0;border-radius:99px;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 70%,#fff),var(--tc));box-shadow:inset 0 -2px 0 rgba(0,0,0,.08),inset 0 2px 0 rgba(255,255,255,.35)}
.msrow .pg{display:flex;align-items:center;gap:8px;margin-top:6px}.msrow .pg .bar{flex:1;margin:0}.msrow .md small{flex:none;display:block;font:900 13px var(--round,var(--font));color:#8a6a38}
.msrow.can{border-color:#ffc23d;background:linear-gradient(100deg,#fff6d6,#fff 70%);box-shadow:0 4px 0 #f0c25a}
.msrow.can .bar i{background:linear-gradient(90deg,#ffd34d,#ff9f1a)}
.msrow.can::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.8) 48%,transparent 60%);transform:translateX(-110%);animation:msSweep 2.8s ease-in-out infinite;pointer-events:none}
@keyframes msSweep{0%{transform:translateX(-110%)}55%,100%{transform:translateX(110%)}}
.msrow.can .ic{animation:msWig 1.6s ease-in-out infinite}
.msrow.got{background:#f7f4ec;box-shadow:0 4px 0 #ece4d2}.msrow.got .ic,.msrow.got .md{opacity:.55}.msrow.got .bar i{background:#7ccfa6}
.msrow.nw{animation:msRowGot .6s cubic-bezier(.3,1.5,.5,1)}
@keyframes msRowGot{40%{transform:scale(1.03)}}
.msrow.lgd .ic{background:linear-gradient(135deg,#fff3c4,#f2dcff);box-shadow:inset 0 -3px 0 #e2ccff}
.msrow.lgd .bar i{background:linear-gradient(90deg,#ffcf4d,#ff7ad1 55%,#9356ee)}
.msrow.lgd{border-color:#eadbff;box-shadow:0 4px 0 #e4d4fb}
.msrow.all{grid-column:1/-1;border-color:#f6d79a;background:linear-gradient(90deg,#fff6d8,#fff)}
.msrow .ic.fr{background:#fff;padding:0}.msrow .ic.fr img{width:44px;height:44px}
.msrow.x2 .md small.sub,.msrow .md small.sub{display:block;margin-top:4px;font:800 11.5px var(--font,sans-serif);color:#a07a48}
.msrow.wkall{border-color:#bfe8d2;background:linear-gradient(90deg,#e9fbf2,#fff)}.msrow.wkall .ic.fr{width:56px;height:56px;border-radius:14px}.msrow.wkall .ic.fr img{width:56px;height:56px}
.msget{position:relative;z-index:1;flex:none;min-width:96px;height:40px;padding:0 12px;border-radius:99px;border:0;font:900 13px var(--font,sans-serif);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;background:#f1e6cf;color:#a08a64;transition:transform .15s}
.msget.can{background:linear-gradient(180deg,#ff7a6b,#ff4f4f);color:#fff;box-shadow:0 3px 0 #c43a3a}.msget.can:hover{transform:translateY(-1px)}.msget.can:active{transform:translateY(2px);box-shadow:0 1px 0 #c43a3a}.msget.got{background:#e3f6ec;color:#1ea36c;cursor:default}.msget:disabled{cursor:default}
.msget .cc{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#ffc928;color:#8a5a00;font-size:10px}
@media (max-width:600px){
.msov{padding:8px}.msp{height:min(760px,calc(100dvh - 16px));border-radius:24px}
.mshd{gap:10px;padding:10px 56px 6px 12px}.mshd .pic{width:50px;height:50px}.mshd h3{font-size:17px}.mshd .say p{font-size:12.5px}.msx{top:10px;width:36px;height:36px;font-size:16px}
.mstabs{margin:2px 10px 0}.mstabs button{font-size:11px;padding:5px 1px 6px}.mstabs .ti{font-size:17px}
.mshero{margin:10px 10px 0;padding:8px 10px;gap:10px;border-radius:18px}.mshero .hic{width:40px;height:40px;font-size:22px;border-radius:12px}.mshero .ht>b{font-size:16px}.mshero .hk{font-size:11px}.msring{width:56px;height:56px}.msring::before{inset:5px}.msring b{font-size:18px}.msring small{bottom:9px;font-size:11px}
.msplay{height:34px;padding:0 11px;font-size:12.5px}
.msbd{padding:10px 10px 14px}
.msgrid{gap:5px;grid-template-columns:repeat(4,minmax(0,1fr)) 22px;grid-template-rows:22px repeat(4,minmax(74px,1fr)) auto}
.mscell{border-radius:13px;padding:5px 2px 4px}.mscell .ic{width:28px;height:28px;font-size:16px}.mscell .tx{font-size:10px}.mscell .cn{font-size:10px}.mscell .stp{width:36px;height:36px;margin-left:-18px;top:1px;font-size:18px;border-width:2.5px}
.msmk i{width:21px;height:21px;font-size:11px}.msmk i::before{inset:2.5px}
.msnote{font-size:11px;gap:2px 10px}
.msrow{gap:9px;padding:9px 10px;border-radius:16px}.msrow .ic{width:38px;height:38px;font-size:20px;border-radius:12px}.msrow .ic.fr img{width:38px;height:38px}.msrow.wkall .ic.fr,.msrow.wkall .ic.fr img{width:46px;height:46px}.msrow .md b{font-size:13px}.msget{min-width:74px;height:34px;padding:0 9px;font-size:12px}
.msbingo b{font-size:24px}}
/* a browser: two panes — ホシマル, the tabs and the coins to claim at the side; the tab's page wide */
@media (min-width:900px) and (min-height:560px){
.msov{padding:24px}
.msx{top:24px;inset-inline-end:24px;width:46px;height:46px;font-size:20px}
.msp{width:min(1180px,100%);height:min(780px,calc(100dvh - 48px));flex-direction:row;border-radius:32px}
/* (2026-12-09 ユーザー「右上の×のせいで中のボックスが短くなる」) the × sits ON the panel's corner, half outside: the page's band runs to the right edge */
.msp{overflow:visible}.msside{overflow:hidden;border-start-start-radius:29px;border-end-start-radius:29px}.msmain{overflow:hidden;border-start-end-radius:29px;border-end-end-radius:29px}
.msx{top:-18px;inset-inline-end:-18px;width:50px;height:50px;background:#fff;box-shadow:0 4px 0 rgba(120,90,40,.22),0 10px 22px -8px rgba(60,30,0,.55)}
.msside{width:290px;padding:22px 16px 18px;background:linear-gradient(180deg,var(--tc2),#fffaf0 75%);border-inline-end:2px solid #f1e6cf}
.mshd{flex-direction:column;text-align:center;gap:6px;padding:0 0 14px}
.mshd .pic{width:112px;height:112px}
.mshd .say{display:flex;flex-direction:column;align-items:center;width:100%}.mshd .say small{font-size:13px}.mshd h3{font-size:26px;letter-spacing:.04em}
.mshd .say p{position:relative;margin-top:10px;width:100%;padding:10px 12px;border-radius:16px;background:#fff;border:2px solid color-mix(in srgb,var(--tc) 25%,#fff);box-shadow:0 3px 0 color-mix(in srgb,var(--tc) 18%,#efe3c8);font-size:13.5px;min-height:0;-webkit-line-clamp:3;display:-webkit-box;height:calc(3 * 1.45em + 24px);box-sizing:border-box}
.mshd .say p::before{content:'';position:absolute;top:-9px;left:50%;margin-left:-8px;border:8px solid transparent;border-top:0;border-bottom:9px solid color-mix(in srgb,var(--tc) 25%,#fff)}
.mshd .say p::after{content:'';position:absolute;top:-6px;left:50%;margin-left:-6px;border:6px solid transparent;border-top:0;border-bottom:7px solid #fff}
.mstabs{display:flex;flex-direction:column;gap:6px;margin:4px 0 0;padding:0;background:none;border-radius:0}
.mstabs button{flex-direction:row;align-items:center;gap:12px;padding:10px 14px;border-radius:18px;background:rgba(255,255,255,.5);border:2px solid transparent;font-size:15px;text-align:start}
.mstabs button:hover{background:#fff}
.mstabs .ti{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:24px;background:color-mix(in srgb,var(--k) 14%,#fff)}
.mstabs .tl{flex:1;align-items:stretch;gap:5px}
.mstabs .tp{display:flex;align-items:center;gap:8px}.mstabs .tb{flex:1;height:7px;border-radius:99px;background:#efe6d3;overflow:hidden}.mstabs .tb i{display:block;height:100%;border-radius:99px;background:var(--k)}
.mstabs .tp small{flex:none;font:900 16px var(--round,var(--font));color:var(--k)}
.mstabs button.on{background:#fff;border-color:color-mix(in srgb,var(--k) 55%,#fff);box-shadow:0 4px 0 color-mix(in srgb,var(--k) 40%,#efe3c8)}.mstabs button.on .ti{transform:none;animation:msWig 2.4s ease-in-out infinite}
.mstabs .bd{top:50%;margin-top:-11px;inset-inline-end:-8px;min-width:22px;height:22px;font-size:12px;line-height:22px}
.msready{margin-top:auto;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;background:linear-gradient(120deg,#fff6d0,#fff);border:2px solid #f6d79a;box-shadow:0 4px 0 #f0d08a}
.msready .rc{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:900 18px var(--font,sans-serif);color:#8a5a00;background:radial-gradient(circle at 35% 30%,#fff6b0,#ffc928 55%,#e09a00);box-shadow:0 3px 0 #c77f00}
.msready.on .rc{animation:msCoin 2.4s ease-in-out infinite}
@keyframes msCoin{0%,70%,100%{transform:none}80%{transform:rotateY(180deg) translateY(-3px)}}
.msready span{display:flex;flex-direction:column;line-height:1.25}.msready small{font-size:12px;font-weight:900;color:#a07a48}.msready b{font-size:22px;font-weight:900;color:#c4500a}
.msready:not(.on){filter:saturate(.3);opacity:.75}
.msmain{min-width:0}
.mshero{margin:22px 0 0;margin-inline:24px 24px;padding:16px 20px;gap:16px;border-radius:24px}
.mshero .hic{width:64px;height:64px;font-size:36px;border-radius:18px}.mshero .hic img{border-radius:16px}
.mshero .ht>b{font-size:26px}.mshero .hk{font-size:13.5px}.mshero .pips{font-size:16px}
.msring{width:84px;height:84px}.msring::before{inset:7px}.msring b{font-size:28px;transform:translateY(-7px)}.msring small{bottom:14px;font-size:14px}
.msplay{height:46px;padding:0 22px;font-size:16px}
.msbd{padding:16px 24px 24px;scrollbar-gutter:stable}
.msgrid{gap:10px;grid-template-columns:repeat(4,minmax(0,1fr)) 36px;grid-template-rows:36px repeat(4,minmax(96px,1fr)) auto}
.mscell{border-radius:20px;padding:10px 8px 9px}.mscell .ic{width:48px;height:48px;font-size:27px}.mscell .tx{font-size:13px}.mscell .cn{font-size:12.5px}.mscell .cn i{width:16px;height:16px;font-size:10px}.mscell .stp{width:60px;height:60px;margin-left:-30px;top:3px;font-size:30px}
.msmk i{width:32px;height:32px;font-size:15px}.msmk i::before{inset:3.5px}
.msnote{font-size:13px}
.mslist{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.msrow{padding:14px 16px;gap:14px;border-radius:20px}.msrow .ic{width:54px;height:54px;font-size:29px;border-radius:16px}.msrow .ic.fr img{width:54px;height:54px}.msrow.wkall .ic.fr,.msrow.wkall .ic.fr img{width:96px;height:96px}.msrow.wkall{padding:16px 20px}.msrow.wkall .md b{font-size:17px}
.msrow .md b{font-size:15px}.msget{min-width:104px;height:44px;font-size:14px}
.msrow.can:hover{transform:translateY(-2px)}
.mslist.wkl{grid-template-columns:repeat(3,minmax(0,1fr))}.mslist.wkl .msrow.x2{grid-column:1/-1}
.msrow.wkm{flex-direction:column;align-items:stretch;text-align:center;padding:18px 16px 16px;gap:12px}.msrow.wkm .ic{align-self:center;width:72px;height:72px;font-size:38px;border-radius:22px}
.msrow.wkm .md b{min-height:2.7em;font-size:15.5px}.msrow.wkm .pg{margin-top:10px}.msrow.wkm .msget{width:100%}
.msbingo b{font-size:34px}}
/* a phone held sideways (low and wide): the two panes too, compact */
@media (min-width:640px) and (max-height:559px){
.msov{padding:8px}.msp{width:min(980px,100%);height:calc(100dvh - 16px);flex-direction:row;border-radius:22px}
.msside{width:200px;padding:10px 10px 10px;border-inline-end:2px solid #f1e6cf}
.mshd{padding:0 0 8px;gap:8px}.mshd .pic{width:40px;height:40px}.mshd .say small,.mshd .say p{display:none}.mshd h3{font-size:17px}
.mstabs{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;background:none}
.mstabs button{flex-direction:row;gap:8px;padding:6px 8px;border-radius:14px;background:rgba(255,255,255,.5);font-size:12.5px;text-align:start}.mstabs .ti{font-size:18px}.mstabs .tl{flex:1;align-items:flex-start}
.mstabs .bd{top:50%;margin-top:-10px;inset-inline-end:-4px}
.mshero{margin:10px 0 0;margin-inline:12px 60px;padding:6px 10px}.mshero .hic{width:36px;height:36px;font-size:20px}.mshero .ht>b{font-size:15px}.msring{width:48px;height:48px}.msring::before{inset:4px}.msring b{font-size:16px}.msring small{bottom:7px;font-size:10px}
.msbd{padding:8px 12px 12px}.msgrid{grid-template-columns:repeat(4,minmax(0,1fr)) 22px;grid-template-rows:22px repeat(4,minmax(84px,1fr)) auto}.mscell .ic{width:26px;height:26px;font-size:15px}.mscell .tx{font-size:10.5px}.mscell .stp{width:32px;height:32px;margin-left:-16px;top:2px;font-size:16px}.msmk i{width:21px;height:21px;font-size:11px}
.mslist{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* (2026-12-09 ユーザー「数字のフォントを旅のパスポートの可愛いフォントと揃えて」) every number in the round face (--round: Fredoka) */
.msget,.mscell .cn,.msready b,.msready .rc,.mshero .pot,.mstabs .bd,.msbingo span,.mscell .cn em,.msbtn b{font-family:var(--round,var(--font,sans-serif))}

@media (prefers-reduced-motion:reduce){.mshd .pic,.mstabs .bd,.mscell.can .ic,.msrow.can .ic,.msrow.can::after,.mstabs button.on .ti,.msready .rc,.msp[data-tab=lg] .mshero::before{animation:none!important}.msbd.in>*{animation:none}}
`;
    document.head.appendChild(s);
  }
  const coin = '<span class="cc">¢</span>';
  function getBtn(m, coins) {
    const s0 = state(), got = !!s0.M.c[m.id], can = s0.can(m);
    return `<button type="button" class="msget ${got ? 'got' : can ? 'can' : ''}" data-c="${m.id}" data-n="${coins}" ${can ? '' : 'disabled'}>${got ? '✓ ' + C.esc(X().got) : `${coin}+${coins}`}</button>`;
  }
  // (2026-12-09) the popup keeps one size on every tab (CSS: a fixed height, the page scrolls inside); a re-render keeps the
  // page's scroll (a claim no longer jumps to the top), and a new tab's page slides in
  const TABI = { st: '🌱', wk: '🎲', mo: '📅', lg: '🐉' };
  const RX = { ja: '受け取れるコイン', en: 'Ready to claim', zh: '可领取的金币', 'zh-TW': '可領取的金幣', ko: '받을 수 있는 코인', es: 'Monedas por cobrar', fr: 'Pièces à récupérer', pt: 'Moedas para resgatar', de: 'Münzen zum Abholen', hi: 'लेने लायक सिक्के', ar: 'عملات جاهزة للاستلام', ru: 'Можно забрать', id: 'Koin siap diambil', tr: 'Alınabilecek jeton' };
  let lastTab = null, nwId = null;
  function render() {
    const b0 = ov && ov.querySelector('.msbd'), keep = b0 && lastTab === tab ? b0.scrollTop : 0;
    render0();
    const bd = ov && ov.querySelector('.msbd');
    if (bd) { bd.scrollTop = keep; if (lastTab !== tab) bd.classList.add('in'); }
    lastTab = tab; nwId = null;
  }
  function render0() {
    if (!ov) return;
    const x = X(), s = state(), esc = C.esc, M = s.M;
    const lk = s.lg.stage || 1, lgName = x.lg + (lk > 1 ? ' ' + lk : '');
    if (lgSeen !== lk) { if (lgSeen && lk > lgSeen) { ord.lg = null; lgUp = lk; } lgSeen = lk; }   // (a new stage: its list is sorted afresh)
    if (tab === 'wk' && !s.wk) tab = 'st';
    const say = tab === 'st' ? x.hi[Math.floor(Date.now() / 60000) % x.hi.length] : tab === 'wk' ? x.wkHi : tab === 'mo' ? x.moHi : lk > 1 ? fill(x.lgHi2, { n: lk }) : x.lgHi;
    const done = L => L.filter(m => M.c[m.id]).length;
    const cnt = { st: [done(s.st), s.st.length], wk: s.wk ? [done(s.wk.L), s.wk.L.length] : [0, 3], mo: [done(s.mo), s.mo.length], lg: [done(s.lg), s.lg.length] };
    const ready = s.st.concat(s.wk ? s.wk.list : [], s.mo, s.lg).filter(s.can).reduce((a, m) => a + m.coins, 0) + (s.wk ? s.wk.x2.amt : 0);
    const ring = ([a, n]) => `<span class="msring" style="--p:${n ? Math.round(a / n * 100) : 0}"><b>${a}</b><small>/ ${n}</small></span>`;
    const nw = id => nwId === id ? ' nw' : '';
    const pot = (L, more = 0) => `<span class="pot"><i>¢</i>${(L.reduce((a, m) => a + m.coins, 0) + more).toLocaleString()}</span>`;   // (all the tab pays)
    const wc = s.wk && C.color ? C.color(s.wk.g) : '#2bb59a';
    // a mission card (ウィークリー・マンスリー・レジェンダリー)
    const row = (m, o = {}) => { const got = !!M.c[m.id], can = s.can(m);
      return `<div class="msrow ${o.cls || ''} ${m.all ? 'all' : ''} ${got ? 'got' : can ? 'can' : ''}${nw(m.id)}"><span class="ic${o.ic ? ' fr' : ''}">${o.ic || m.ic}</span><span class="md"><b>${esc(m.tx)}${o.after || ''}</b><span class="pg"><span class="bar"><i style="width:${Math.round(m.have / m.need * 100)}%"></i></span><small>${m.have.toLocaleString()} / ${m.need.toLocaleString()}</small></span>${o.sub ? `<small class="sub">${esc(o.sub)}</small>` : ''}</span>${o.btn || getBtn(m, m.coins)}</div>`; };
    let hero = '', body = '';
    if (tab === 'st') {
      const nb = s.lines.filter(l => M.c[l.id]).length;
      hero = `<span class="hic">${TABI.st}</span><span class="ht"><b>${esc(x.st)}</b><span class="hk"><span class="pips" aria-label="${nb} / ${LINES.length}">${LINES.map((_, i) => `<i class="${i < nb ? 'on' : ''}">★</i>`).join('')}</span>${pot(s.st, LINES.length * LINE_COINS + CARD_COINS)}</span></span>${ring(cnt.st)}`;
      const cell = (m, i) => { const got = !!M.c[m.id], can = s.can(m), pr = !got && !can && m.need > 1 ? `<em>${m.have}/${m.need}</em>` : '';
        return `<button type="button" class="mscell ${got ? 'got' : can ? 'can' : ''}${nw(m.id)}" style="grid-area:${2 + (i >> 2)}/${(i & 3) + 1};--h:${(i * 67 + 20) % 360}" ${can ? `data-c="${m.id}" data-n="${m.coins}"` : 'tabindex="-1"'}><span class="ic">${m.ic}</span><span class="tx">${esc(m.tx)}</span><span class="cn">${pr}<i>¢</i>+${m.coins}</span>${got ? '<span class="stp">✓</span>' : ''}</button>`; };
      // the line markers: rows at the side, columns above, ↙ at the top corner, ↘ at the bottom one (LINES: row i = 2i, column i = 2i + 1, 8 ↘, 9 ↙)
      const mark = li => { const on = !!M.c[s.lines[li].id], n = LINES[li].filter(ci => M.c[s.st[ci].id]).length;
        const at = li === 8 ? '6/5' : li === 9 ? '1/5' : li % 2 ? `1/${(li >> 1) + 1}` : `${(li >> 1) + 2}/5`;
        return `<span class="msmk ${on ? 'on' : ''}" data-l="${li}" style="grid-area:${at};--p:${n * 25}"><i><b>${on ? '★' : li === 8 ? '↘' : li === 9 ? '↙' : li % 2 ? '↓' : '←'}</b></i></span>`; };
      body = `<div class="msgw"><div class="msgrid">${s.st.map(cell).join('')}${LINES.map((_, li) => mark(li)).join('')}<div class="msnote"><span>🎯 ${esc(fill(x.line, { n: LINE_COINS }))}</span><span>🌟 ${esc(fill(x.card, { n: CARD_COINS }))}</span></div></div></div>`;
    } else if (tab === 'wk') {
      const w = s.wk, a = w.all, aGot = !!M.c[a.id], aCan = s.can(a);
      hero = `<span class="hic">${C.art ? C.art(w.g) : TABI.wk}</span><span class="ht"><span class="hk">🎲 ${esc(x.wkG)}<em>${esc(x.wkX2b)}</em></span><b>${esc(gn(w.g))}</b><span class="hk">⏳ ${esc(fill(x.left, { n: w.left }))}</span></span>${C.play ? `<button type="button" class="msplay" data-play="${w.g}">▶ ${esc(x.wkPlay)}</button>` : ''}${ring(cnt.wk)}`;
      const fi = w.f ? `<span class="fhs">${HOSHI}</span><img src="../images/atlas/frame/${w.f.slice(2)}.webp?v=1" alt="">` : '';
      const allBtn = `<button type="button" class="msget ${aGot ? 'got' : aCan ? 'can' : ''}" data-c="${a.id}" data-n="${a.coins}" ${aCan ? '' : 'disabled'}>${aGot ? '✓ ' + esc(x.got) : a.coins ? `${coin}+${a.coins}` : '🎁 ' + esc(x.claim)}</button>`;
      const x2 = w.x2, x2btn = `<button type="button" class="msget ${x2.amt ? 'can' : ''}" data-x2="1" ${x2.amt ? '' : 'disabled'}>${coin}${x2.amt ? '+' + x2.amt.toLocaleString() : '×2'}</button>`;
      const fname = w.f && window.AtlasArt && AtlasArt.byId(w.f) ? (AtlasArt.byId(w.f).name[C.lang()] || AtlasArt.byId(w.f).name.en) : '';
      body = `<div class="mslist wkl">${w.L.map(m => row(m, { cls: 'wkm' })).join('')}
        <div class="msrow x2 ${x2.amt ? 'can' : ''}"><span class="ic">💰</span><span class="md"><b>${esc(fill(x.wkX2, { g: gn(w.g) }))}</b><small class="sub">${esc(fill(x.wkX2s, { n: x2.n }))}</small></span>${x2btn}</div>
        ${row(Object.assign({}, a, { tx: x.wkAll, need: 3, all: false }), { cls: 'all wkall', ic: fi, after: fname ? '「' + esc(fname) + '」' : '', sub: a.own && !aGot ? fill(x.wkOwn, { n: WK_OWNED }) : '', btn: allBtn })}</div>`;
    } else {
      const L0 = tab === 'mo' ? s.mo : s.lg, O = ord[tab] || (ord[tab] = L0.map((m, i) => [m, i]).sort((a, b) => (s.can(b[0]) - s.can(a[0])) || (!!M.c[a[0].id] - !!M.c[b[0].id]) || a[1] - b[1]).map(x => x[0].id)),
        L = L0.slice().sort((a, b) => (O.indexOf(a.id) + 1 || 99) - (O.indexOf(b.id) + 1 || 99)),   // (claimable first, claimed last)
        d = new Date(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      if (tab === 'mo') {
        const M2 = new Intl.DateTimeFormat(C.lang(), { month: 'long' }).format(d);
        hero = `<span class="hic">${TABI.mo}</span><span class="ht"><b>${esc(fill(x.month, { m: d.getMonth() + 1, M: M2 }))}</b><span class="hk"><span>⏳ ${esc(fill(x.left, { n: last - d.getDate() + 1 }))}</span>${pot(s.mo)}</span></span>${ring(cnt.mo)}`;
      } else hero = `<span class="hic">${TABI.lg}</span><span class="ht"><b>${esc(lgName)}</b><span class="hk">${pot(s.lg)}</span></span>${ring(cnt.lg)}`;
      body = `<div class="mslist">${L.map(m => row(m, { cls: tab === 'lg' ? 'lgd' : '' })).join('')}</div>`;
    }
    const tabs = [['st', x.st]].concat(s.wk ? [['wk', x.wk]] : [], [['mo', x.mo], ['lg', lgName]]);
    ov.innerHTML = `<div class="msp" role="dialog" aria-modal="true" aria-label="${esc(x.title)}" data-tab="${tab}" style="--wc:${wc}${tab === 'wk' ? ';--tc:' + wc : ''}">
      <aside class="msside"><div class="mshd"><span class="pic">${HOSHI}</span><div class="say"><small>${esc(x.name)}</small><h3>${esc(x.title)}</h3><p>${esc(say)}</p></div></div>
      <div class="mstabs" role="tablist" style="--n:${tabs.length}">${tabs.map(([k, lb]) => `<button type="button" role="tab" data-t="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}"><span class="ti">${TABI[k]}</span><span class="tl"><b>${esc(lb)}</b><span class="tp"><span class="tb"><i style="width:${cnt[k][1] ? Math.round(cnt[k][0] / cnt[k][1] * 100) : 0}%"></i></span><small>${cnt[k][0]} / ${cnt[k][1]}</small></span></span>${s.n[k] ? `<i class="bd">${s.n[k]}</i>` : ''}</button>`).join('')}</div>
      <div class="msready ${ready ? 'on' : ''}"><span class="rc">¢</span><span><small>${esc(RX[C.lang()] || RX.en)}</small><b>+${ready.toLocaleString()}</b></span></div></aside>
      <section class="msmain"><div class="mshero">${hero}</div><div class="msbd ${tab === 'st' ? 'stb' : ''}">${body}</div></section>
      <button type="button" class="msx" aria-label="close">✕</button></div>`;
  }
  // ウィークリー: the week's limited frame was won (a banner like the bingo's, with the frame)
  function playWkGot() {
    if (!wkGot || !ov) return; const f = wkGot; wkGot = null;
    const bd = ov.querySelector('.msp'); if (!bd) return;
    const el = document.createElement('div'); el.className = 'msbingo all';
    el.innerHTML = `<img src="../images/atlas/frame/${f.slice(2)}.webp?v=1" alt="" style="width:84px;height:84px"><b style="font-size:22px">${C.esc(X().wkGot)}</b>`;
    bd.appendChild(el); try { C.confetti(120); } catch (e) {}
    setTimeout(() => el.remove(), 2400);
  }
  // the next レジェンダリー opened (the last mission of a stage was claimed): a banner like the bingo's
  function playLgUp() {
    if (!lgUp || !ov || tab !== 'lg') return; const k = lgUp; lgUp = 0;
    const bd = ov.querySelector('.msp'); if (!bd) return; const x = X();
    setTimeout(() => {
      if (!ov || !bd.isConnected) return;
      const el = document.createElement('div'); el.className = 'msbingo all';
      el.innerHTML = `<b>🐉 ${C.esc(x.lg + ' ' + k)}</b><span>${C.esc(x.lgGo)}</span>`;
      bd.appendChild(el);
      try { C.confetti(120); } catch (e) {}
      setTimeout(() => el.remove(), 2200);
    }, 500);
  }
  function open(t2) {
    css(); if (t2) tab = t2;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'msov'; document.body.appendChild(ov);
      ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('.msx')) return close();
        const tb = e.target.closest('[data-t]'); if (tb) { tab = tb.dataset.t; ord = {}; try { C.sfx('tap'); } catch (x) {} const b = tab === 'st' ? bingo() : null; render(); playBingo(b); return; }
        const pl = e.target.closest('[data-play]'); if (pl && C.play) { close(); try { C.sfx('tap'); } catch (x) {} C.play(pl.dataset.play); return; }
        const x2 = e.target.closest('[data-x2]'); if (x2 && !x2.disabled) { claimX2(); render(); return; }
        const c = e.target.closest('[data-c]'); if (c && !c.disabled) { nwId = c.dataset.c; claim(c.dataset.c, +c.dataset.n); const b = tab === 'st' ? bingo() : null; render(); playBingo(b); playLgUp(); playWkGot(); }
      });
      addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
    }
    const b = tab === 'st' ? bingo() : null;
    ord = {}; lastTab = null; render(); requestAnimationFrame(() => ov.classList.add('on'));
    if (b) setTimeout(() => playBingo(b), 300);
  }
  function close() { if (ov) ov.classList.remove('on'); }
  /* (2026-12-01) the button over a button of the page (phones: 今日の一問's 「解く」 …): it slides to the right edge, a sliver
     left showing (a tap still opens the missions); back when nothing is under it. Its place is read without the slide
     (offsetLeft / offsetTop), so the check doesn't flap. Only small targets count (a game card under it doesn't). */
  function tuckCheck() {
    if (!btn || btn.hidden || document.hidden || (window.AtlasVis && AtlasVis.held && AtlasVis.held()) || !btn.offsetWidth) return;   // (held: the page is covered by the character's talk)
    const x0 = btn.offsetLeft, y0 = btn.offsetTop, w = btn.offsetWidth, h = btn.offsetHeight;
    let hit = false;
    for (const [fx, fy] of [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]]) {
      const L = document.elementsFromPoint(x0 + w * fx, y0 + h * fy);
      const el = L.find(e => e !== btn && !btn.contains(e) && !e.closest('.msnf'));
      const t = el && el.closest('.btn,.chip,button,a[href],[role=button],input,select,textarea,summary');   // (.btn: a button drawn inside a card that is one big button — 今日の一問's 「とく」)
      if (t && t !== document.body) { const r = t.getBoundingClientRect(); if (r.width <= 260 && r.height <= 90 && getComputedStyle(t).visibility !== 'hidden') { hit = true; break; } }
    }
    btn.classList.toggle('tuck', hit);
  }
  let tkRaf = 0;
  function tuckWatch() {
    const q = () => { if (!tkRaf) tkRaf = requestAnimationFrame(() => { tkRaf = 0; tuckCheck(); }); };
    // (2026-12-03 perf) while scrolling: once, after the scroll stops (it read five points of the page every frame — the top cost of a scroll)
    let tkSc = 0; const qs = () => { clearTimeout(tkSc); tkSc = setTimeout(q, 150); };
    addEventListener('scroll', qs, { passive: true, capture: true }); addEventListener('resize', q);
    setInterval(q, 1200);   // (the page also changes under it without a scroll: a tab, a card opening)
  }
  function sync() {
    if (!C) return;
    css();
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'msbtn'; btn.innerHTML = HOSHI + '<b></b><span></span>';
      btn.onclick = () => { try { C.sfx('tap'); } catch (e) {} open(); };
      document.body.appendChild(btn);
      tuckWatch();
    }
    const s = state(), n = s.n.st + s.n.wk + s.n.mo + s.n.lg, x = X();
    btn.querySelector('b').textContent = n ? String(n) : '';
    btn.querySelector('span').textContent = x.title; btn.setAttribute('aria-label', x.title); btn.title = x.title;
    if (ov && ov.classList.contains('on')) render();
    notify(s);
  }
  /* ---------- a mission just done: a banner like the achievements' (shared/atlas.js), tap → the missions (2026-11-11) ----------
     W.ms.nf = the ids already told about (null on a new device: the ones done so far are only remembered) */
  let nq = [], nOn = false, nHost = null;
  function notify(s) {
    const M = s.M, ready = [];
    [['st', s.st], ['wk', s.wk ? s.wk.list : []], ['mo', s.mo], ['lg', s.lg]].forEach(([k, L]) => L.forEach(m => { if (s.can(m)) ready.push([k, m]); }));
    if (!Array.isArray(M.nf)) { M.nf = ready.map(([, m]) => m.id); C.save(C.W()); return; }
    const S = new Set(M.nf.filter(id => !M.c[id])), fresh = ready.filter(([, m]) => !S.has(m.id));
    if (!fresh.length) { if (S.size !== M.nf.length) { M.nf = [...S]; C.save(C.W()); } return; }
    fresh.forEach(([, m]) => S.add(m.id)); M.nf = [...S]; C.save(C.W());
    if (ov && ov.classList.contains('on')) return;   // (the popup is open: it shows them itself)
    // (2026-12-01) two or more at once: one banner (the first one, 「ほか N 件」 and the coins of them all), not one after another
    if (fresh.length > 1) { const [k, m] = fresh[0]; nq.push([k, m, fresh.length - 1, fresh.reduce((a, [, f]) => a + (f.coins || 0), 0)]); } else nq.push(fresh[0]);
    nextNote();
  }
  let nWait = 0;
  function nextNote() {
    if (nOn || !nq.length) return;
    // (2026-12-01) the portal's award popup is up (#ov: the day's presents, the achievements): the banners wait until it is closed
    const sh = document.getElementById('ov'); if (sh && sh.classList.contains('on')) { if (!nWait) nWait = setTimeout(() => { nWait = 0; nextNote(); }, 600); return; }
    nOn = true;
    const it = nq.shift(), x = X(), esc = C.esc, own = !Array.isArray(it), [k, m, more, sum] = own ? [] : it;
    if (!nHost) { nHost = document.createElement('div'); nHost.className = 'msnf'; document.body.appendChild(nHost); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'b' + (own && it.cls ? ' ' + it.cls : ''); b.setAttribute('role', 'status');
    b.innerHTML = own ? `<span class="pic">${it.pic}</span><span class="tx"><span class="k">${esc(it.k)}</span><span class="n">${esc(it.n)}</span></span>${it.c ? `<span class="c">${it.c}</span>` : ''}`
      : `<span class="pic">${HOSHI}</span><span class="tx"><span class="k">${esc(x.nf)}${more ? `<em class="more">${esc(fill(x.nfMore || '+{n}', { n: more }))}</em>` : ''}</span><span class="n">${m.ic} ${esc(m.tx)}</span></span><span class="c">${(more ? sum : m.coins) ? `<i>¢</i>+${(more ? sum : m.coins).toLocaleString()}` : '🎁'}</span>`;
    nHost.appendChild(b); try { C.sfx('coin'); } catch (e) {}
    requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on')));
    let gone = false; const hide = () => { if (gone) return; gone = true; b.classList.add('out'); setTimeout(() => { b.remove(); nOn = false; nextNote(); }, 380); };
    const tm = setTimeout(hide, 4600);
    b.onclick = () => { clearTimeout(tm); hide(); try { C.sfx('tap'); } catch (e) {} if (own) { if (it.go) it.go(); } else open(k); };
  }
  // a page / view opened in the portal (the map, NEW, gacha, rules on the table, a Historia …)
  function page(name) {
    if (!C) return; const M = ms(); let ch = false;
    if (!M.pg[name]) { M.pg[name] = Date.now(); ch = true; }
    const S = ST(), B = base(S); if (!B.pg[name]) { B.pg[name] = 1; ch = true; }
    if (ch) { C.save(C.W()); sync(); }
  }
  function show(on) { if (btn) btn.hidden = !on; }
  // the home's 今週のゲーム card (atlas/app.js renderWK): { g, done (missions claimed or ready), frame, got (its reward taken), left, can }
  function week() {
    if (!C) return null; const s = state(), w = s.wk; if (!w) return null;
    const x = X(), done = w.L.filter(m => m.ok).length, got = !!s.M.c[w.all.id];
    return { g: w.g, done, frame: w.f, got, left: w.left, can: s.n.wk, tx: { h: x.wkG, b: x.wkX2b, sub: got ? x.wkDone : fill(x.wkHome, { a: done }), left: fill(x.left, { n: w.left }), go: x.title } };
  }
  // another module's banner in the same queue (旅のスタンプ帳, atlas/stamps.js): { pic (html), k, n, c (html, optional), cls, go }
  function toast(t) { if (!C || !t) return; css(); nq.push(t); nextNote(); }
  window.AtlasMissions = { init(ctx) { C = ctx; sync(); }, page, sync, open, show, week, toast, title: () => (TX[C ? C.lang() : document.documentElement.lang] || TX.en).title };
})();
