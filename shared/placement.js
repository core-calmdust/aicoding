// 予備選（placement）— the first 3 rated games against the AI decide the starting rating.
// Shared by every game with solo rated games (shogi, chess, reversi, gomoku, morris, connect4, dots).
//
// The record object of each game (S = { r, n, w, l, d, hist }) gets one more field, S.pl:
//   undefined  … never decided. A new player (n = 0) is treated as in placement; a player with games asks once.
//   { c, g: [{ or, s }], from }  … placement in progress (c: prior centre, from: rating before it)
//   { done: 1, r, from? }        … placement finished (or skipped with keep: 1)
// Opponents: game 1 is a weak AI (centre − 300); after a win the next one is clearly stronger (+350), after a loss
// weaker (−250), so the player mostly wins while climbing. The rating is the maximum a-posteriori estimate (Elo logistic,
// normal prior around the centre, σ = 500) — it moves during placement and is fixed after game 3.
(function () {
'use strict';
const N = 3, SIGMA = 500;
const T = {
  ja: { badge: '予備選 {k}/{n}', note: '予備選中：あと{m}戦でレートが決まります（弱めの相手から始まり、勝つと相手が強くなります）。',
    askT: 'レートの決め方', askB: 'レーティング戦に「予備選」ができました。最初の3戦で、弱めのAIから始めて勝敗に合わせて相手の強さを変えながら、あなたのレートを算出します。', askQ: '今のレート（R {r}）をそのまま使いますか？それとも予備選で改めて算出しますか？',
    keep: '今のレートで続ける', redo: '予備選で算出し直す（3戦）', askN: 'この確認は最初の1回だけです。',
    res: '予備選 {k}/{n} 終了　仮のレート R {r}', up: '次はもう少し強い相手です', down: '次は少し弱い相手です', same: '次も同じくらいの相手です',
    revT: 'レートが決まりました！', revS: '予備選 {w}勝 {l}敗 {d}分', prev: '以前のレート R {o}', ok: 'OK', revN: 'これからは勝敗でレートが上下します（しばらくは大きめに動きます）。' },
  en: { badge: 'Placement {k}/{n}', note: 'Placement: {m} more game(s) set your rating (you start against a weaker AI; win and the next one is stronger).',
    askT: 'How to set your rating', askB: 'Rated games now have placement games: the first 3 games start against a weaker AI and adjust the opponent to your results to calculate your rating.', askQ: 'Keep your current rating (R {r}), or recalculate it with placement games?',
    keep: 'Keep my current rating', redo: 'Recalculate (3 placement games)', askN: 'You are only asked this once.',
    res: 'Placement {k}/{n} done · provisional R {r}', up: 'Next: a slightly stronger opponent', down: 'Next: a slightly weaker opponent', same: 'Next: a similar opponent',
    revT: 'Your rating is set!', revS: 'Placement: {w}W {l}L {d}D', prev: 'Previous rating R {o}', ok: 'OK', revN: 'From now on wins and losses move your rating (by more at first).' },
  zh: { badge: '定级赛 {k}/{n}', note: '定级赛中：再下{m}局即可确定等级分（从较弱的对手开始，赢了对手会变强）。',
    askT: '等级分的确定方式', askB: '等级分对局新增了“定级赛”：前3局从较弱的AI开始，根据胜负调整对手强度，计算出你的等级分。', askQ: '保留当前等级分（R {r}），还是通过定级赛重新计算？',
    keep: '保留当前等级分', redo: '用定级赛重新计算（3局）', askN: '此确认只出现一次。',
    res: '定级赛 {k}/{n} 结束　暂定 R {r}', up: '下一位对手会稍强一些', down: '下一位对手会稍弱一些', same: '下一位对手实力相近',
    revT: '等级分已确定！', revS: '定级赛 {w}胜 {l}负 {d}平', prev: '之前的等级分 R {o}', ok: '好的', revN: '今后等级分会随胜负升降（开始时变动较大）。' },
  ko: { badge: '배치전 {k}/{n}', note: '배치전 진행 중: {m}국 더 두면 레이팅이 정해집니다 (약한 상대부터 시작하며, 이기면 상대가 강해집니다).',
    askT: '레이팅 정하는 방법', askB: '레이팅전에 "배치전"이 생겼습니다. 처음 3국은 약한 AI부터 시작해 승패에 따라 상대의 강도를 바꾸며 레이팅을 계산합니다.', askQ: '현재 레이팅(R {r})을 그대로 쓸까요, 아니면 배치전으로 다시 계산할까요?',
    keep: '현재 레이팅으로 계속', redo: '배치전으로 다시 계산 (3국)', askN: '이 확인은 처음 한 번만 나옵니다.',
    res: '배치전 {k}/{n} 종료　잠정 R {r}', up: '다음은 조금 더 강한 상대입니다', down: '다음은 조금 약한 상대입니다', same: '다음도 비슷한 상대입니다',
    revT: '레이팅이 정해졌습니다!', revS: '배치전 {w}승 {l}패 {d}무', prev: '이전 레이팅 R {o}', ok: '확인', revN: '이제부터 승패에 따라 레이팅이 오르내립니다 (당분간은 크게 움직입니다).' },
  es: { badge: 'Clasificación {k}/{n}', note: 'Clasificación: {m} partida(s) más fijan tu puntuación (empiezas contra una IA más débil; si ganas, la siguiente es más fuerte).',
    askT: 'Cómo fijar tu puntuación', askB: 'Las partidas puntuadas tienen ahora partidas de clasificación: las 3 primeras empiezan contra una IA más débil y ajustan el rival según tus resultados para calcular tu puntuación.', askQ: '¿Mantener tu puntuación actual (R {r}) o recalcularla con partidas de clasificación?',
    keep: 'Mantener mi puntuación', redo: 'Recalcular (3 partidas)', askN: 'Solo se pregunta una vez.',
    res: 'Clasificación {k}/{n} terminada · provisional R {r}', up: 'Siguiente: un rival algo más fuerte', down: 'Siguiente: un rival algo más débil', same: 'Siguiente: un rival parecido',
    revT: '¡Tu puntuación está fijada!', revS: 'Clasificación: {w}G {l}P {d}E', prev: 'Puntuación anterior R {o}', ok: 'OK', revN: 'A partir de ahora, ganar y perder mueve tu puntuación (más al principio).' },
  fr: { badge: 'Placement {k}/{n}', note: 'Placement : encore {m} partie(s) pour fixer votre classement (vous commencez contre une IA plus faible ; si vous gagnez, la suivante est plus forte).',
    askT: 'Fixer votre classement', askB: 'Les parties classées ont désormais des parties de placement : les 3 premières commencent contre une IA plus faible et ajustent l’adversaire selon vos résultats pour calculer votre classement.', askQ: 'Garder votre classement actuel (R {r}) ou le recalculer avec des parties de placement ?',
    keep: 'Garder mon classement', redo: 'Recalculer (3 parties)', askN: 'Cette question n’est posée qu’une fois.',
    res: 'Placement {k}/{n} terminé · provisoire R {r}', up: 'Ensuite : un adversaire un peu plus fort', down: 'Ensuite : un adversaire un peu plus faible', same: 'Ensuite : un adversaire de même niveau',
    revT: 'Votre classement est fixé !', revS: 'Placement : {w}V {l}D {d}N', prev: 'Classement précédent R {o}', ok: 'OK', revN: 'Désormais, victoires et défaites font varier votre classement (davantage au début).' },
  pt: { badge: 'Classificação {k}/{n}', note: 'Classificação: mais {m} partida(s) definem seu rating (você começa contra uma IA mais fraca; vencendo, a próxima é mais forte).',
    askT: 'Como definir seu rating', askB: 'As partidas ranqueadas agora têm partidas de classificação: as 3 primeiras começam contra uma IA mais fraca e ajustam o adversário aos seus resultados para calcular seu rating.', askQ: 'Manter seu rating atual (R {r}) ou recalculá-lo com partidas de classificação?',
    keep: 'Manter meu rating', redo: 'Recalcular (3 partidas)', askN: 'Isto só é perguntado uma vez.',
    res: 'Classificação {k}/{n} concluída · provisório R {r}', up: 'Próximo: um adversário um pouco mais forte', down: 'Próximo: um adversário um pouco mais fraco', same: 'Próximo: um adversário parecido',
    revT: 'Seu rating foi definido!', revS: 'Classificação: {w}V {l}D {d}E', prev: 'Rating anterior R {o}', ok: 'OK', revN: 'A partir de agora, vitórias e derrotas mudam seu rating (mais no início).' },
  de: { badge: 'Einstufung {k}/{n}', note: 'Einstufung: noch {m} Partie(n), dann steht deine Wertung fest (du beginnst gegen eine schwächere KI; nach einem Sieg wird die nächste stärker).',
    askT: 'Wie deine Wertung entsteht', askB: 'Wertungspartien haben jetzt Einstufungspartien: Die ersten 3 beginnen gegen eine schwächere KI und passen den Gegner an deine Ergebnisse an, um deine Wertung zu berechnen.', askQ: 'Deine aktuelle Wertung (R {r}) behalten oder mit Einstufungspartien neu berechnen?',
    keep: 'Aktuelle Wertung behalten', redo: 'Neu berechnen (3 Partien)', askN: 'Diese Frage kommt nur einmal.',
    res: 'Einstufung {k}/{n} beendet · vorläufig R {r}', up: 'Als Nächstes: ein etwas stärkerer Gegner', down: 'Als Nächstes: ein etwas schwächerer Gegner', same: 'Als Nächstes: ein ähnlich starker Gegner',
    revT: 'Deine Wertung steht fest!', revS: 'Einstufung: {w}S {l}N {d}R', prev: 'Bisherige Wertung R {o}', ok: 'OK', revN: 'Ab jetzt verändern Siege und Niederlagen deine Wertung (anfangs stärker).' },
  hi: { badge: 'प्लेसमेंट {k}/{n}', note: 'प्लेसमेंट: {m} और खेल के बाद आपकी रेटिंग तय होगी (आप कमज़ोर AI से शुरू करते हैं; जीतने पर अगला मज़बूत होगा)।',
    askT: 'रेटिंग कैसे तय करें', askB: 'रेटेड खेलों में अब प्लेसमेंट खेल हैं: पहले 3 खेल कमज़ोर AI से शुरू होते हैं और आपके परिणामों के अनुसार प्रतिद्वंद्वी बदलकर आपकी रेटिंग निकालते हैं।', askQ: 'अपनी मौजूदा रेटिंग (R {r}) रखें, या प्लेसमेंट खेलों से दोबारा निकालें?',
    keep: 'मौजूदा रेटिंग रखें', redo: 'दोबारा निकालें (3 खेल)', askN: 'यह सिर्फ़ एक बार पूछा जाएगा।',
    res: 'प्लेसमेंट {k}/{n} पूरा · अस्थायी R {r}', up: 'अगला: थोड़ा मज़बूत प्रतिद्वंद्वी', down: 'अगला: थोड़ा कमज़ोर प्रतिद्वंद्वी', same: 'अगला: लगभग बराबर प्रतिद्वंद्वी',
    revT: 'आपकी रेटिंग तय हो गई!', revS: 'प्लेसमेंट: {w} जीत {l} हार {d} ड्रॉ', prev: 'पिछली रेटिंग R {o}', ok: 'ठीक है', revN: 'अब जीत-हार से आपकी रेटिंग बदलेगी (शुरुआत में ज़्यादा)।' },
  ar: { badge: 'تحديد المستوى {k}/{n}', note: 'تحديد المستوى: {m} مباراة أخرى ويُحدَّد تصنيفك (تبدأ ضد ذكاء اصطناعي أضعف؛ إن فزت يصبح التالي أقوى).',
    askT: 'كيف يُحدَّد تصنيفك', askB: 'أصبحت للمباريات المصنّفة مباريات لتحديد المستوى: أول 3 مباريات تبدأ ضد ذكاء اصطناعي أضعف وتعدّل الخصم وفق نتائجك لحساب تصنيفك.', askQ: 'هل تحتفظ بتصنيفك الحالي (R {r}) أم تعيد حسابه بمباريات تحديد المستوى؟',
    keep: 'الاحتفاظ بتصنيفي الحالي', redo: 'إعادة الحساب (3 مباريات)', askN: 'يُطرح هذا السؤال مرة واحدة فقط.',
    res: 'انتهت مباراة تحديد المستوى {k}/{n} · مؤقت R {r}', up: 'التالي: خصم أقوى قليلًا', down: 'التالي: خصم أضعف قليلًا', same: 'التالي: خصم مماثل',
    revT: 'تم تحديد تصنيفك!', revS: 'تحديد المستوى: {w} فوز {l} خسارة {d} تعادل', prev: 'التصنيف السابق R {o}', ok: 'حسنًا', revN: 'من الآن يتغير تصنيفك بالفوز والخسارة (أكثر في البداية).' },
  ru: { badge: 'Квалификация {k}/{n}', note: 'Квалификация: ещё {m} парт. определят ваш рейтинг (сначала соперник — слабый ИИ; после победы следующий будет сильнее).', askT: 'Как определить рейтинг', askB: 'В рейтинговых партиях теперь есть квалификация: первые 3 партии начинаются со слабым ИИ, а сила соперника подстраивается под ваши результаты, чтобы рассчитать рейтинг.', askQ: 'Оставить текущий рейтинг (R {r}) или пересчитать его через квалификацию?', keep: 'Оставить текущий рейтинг', redo: 'Пересчитать (3 квалификационные партии)', askN: 'Этот вопрос задаётся только один раз.', res: 'Квалификация {k}/{n} пройдена · предварительный R {r}', up: 'Далее: соперник чуть сильнее', down: 'Далее: соперник чуть слабее', same: 'Далее: соперник того же уровня', revT: 'Ваш рейтинг определён!', revS: 'Квалификация: {w} В, {l} П, {d} Н', prev: 'Прежний рейтинг R {o}', ok: 'OK', revN: 'Теперь победы и поражения меняют рейтинг (поначалу сильнее).' },
  'zh-TW': { badge: '定級賽 {k}/{n}', note: '定級賽：再下 {m} 局即可決定你的積分（先從較弱的 AI 開始；贏了下一局會更強）。', askT: '積分的決定方式', askB: '積分戰新增了定級賽：前 3 局先從較弱的 AI 開始，並依你的成績調整對手強度來計算積分。', askQ: '要保留目前的積分（R {r}），還是透過定級賽重新計算？', keep: '保留目前的積分', redo: '重新計算（3 局定級賽）', askN: '這個問題只會詢問一次。', res: '定級賽 {k}/{n} 完成 · 暫定 R {r}', up: '下一局：稍強的對手', down: '下一局：稍弱的對手', same: '下一局：相近的對手', revT: '你的積分已確定！', revS: '定級賽：{w}勝 {l}負 {d}和', prev: '原本積分 R {o}', ok: 'OK', revN: '之後的勝負會改變積分（一開始變動較大）。' },
  id: { badge: 'Penempatan {k}/{n}', note: 'Penempatan: {m} permainan lagi menentukan peringkatmu (mulai melawan AI yang lebih lemah; jika menang, berikutnya lebih kuat).', askT: 'Cara menentukan peringkat', askB: 'Permainan berperingkat kini punya permainan penempatan: 3 permainan pertama dimulai melawan AI yang lebih lemah dan lawan disesuaikan dengan hasilmu untuk menghitung peringkat.', askQ: 'Pertahankan peringkat saat ini (R {r}), atau hitung ulang dengan permainan penempatan?', keep: 'Pertahankan peringkat saat ini', redo: 'Hitung ulang (3 permainan penempatan)', askN: 'Pertanyaan ini hanya muncul sekali.', res: 'Penempatan {k}/{n} selesai · R sementara {r}', up: 'Berikutnya: lawan sedikit lebih kuat', down: 'Berikutnya: lawan sedikit lebih lemah', same: 'Berikutnya: lawan setara', revT: 'Peringkatmu sudah ditetapkan!', revS: 'Penempatan: {w}M {l}K {d}S', prev: 'Peringkat sebelumnya R {o}', ok: 'OK', revN: 'Mulai sekarang menang dan kalah mengubah peringkatmu (lebih besar di awal).' },
  tr: { badge: 'Yerleştirme {k}/{n}', note: 'Yerleştirme: {m} oyun daha puanını belirleyecek (daha zayıf bir yapay zekâyla başlarsın; kazanırsan sonraki daha güçlü olur).', askT: 'Puanın nasıl belirlenir', askB: 'Puanlı oyunlarda artık yerleştirme oyunları var: ilk 3 oyun daha zayıf bir yapay zekâyla başlar ve puanını hesaplamak için rakip sonuçlarına göre ayarlanır.', askQ: 'Mevcut puanını (R {r}) korumak mı, yoksa yerleştirme oyunlarıyla yeniden hesaplamak mı istersin?', keep: 'Mevcut puanımı koru', redo: 'Yeniden hesapla (3 yerleştirme oyunu)', askN: 'Bu soru yalnızca bir kez sorulur.', res: 'Yerleştirme {k}/{n} tamam · geçici R {r}', up: 'Sıradaki: biraz daha güçlü bir rakip', down: 'Sıradaki: biraz daha zayıf bir rakip', same: 'Sıradaki: benzer bir rakip', revT: 'Puanın belirlendi!', revS: 'Yerleştirme: {w}G {l}M {d}B', prev: 'Önceki puan R {o}', ok: 'Tamam', revN: 'Bundan sonra galibiyet ve yenilgiler puanını değiştirir (başta daha fazla).' },
};
// reset (2026-12-09 ユーザー「レート戦：全てのゲームでリセットがあるといいかも（vs AI戦で）」)
const TR = {
  "ja": { rsBtn: "レートをリセット", rsT: "レートをリセットしますか？", rsB: "今のレート R {r}（{n}局）とレート戦の履歴を消して、最初からやり直します。最初の3戦は予備選で、レートを改めて算出します。", rsB2: "今のレート R {r}（{n}局）とレート戦の履歴を消して、最初からやり直します。", rsN: "元に戻せません。獲得済みの実績はそのまま残ります。", rsYes: "リセットする", rsNo: "やめる", rsLive: "レート戦の対局中はリセットできません。対局が終わってからもう一度お試しください。", rsOk: "OK", rsDone: "レートをリセットしました" },
  "en": { rsBtn: "Reset rating", rsT: "Reset your rating?", rsB: "Your current rating R {r} ({n} games) and your rated history will be cleared and you start over. The first 3 games are placement games that calculate your rating again.", rsB2: "Your current rating R {r} ({n} games) and your rated history will be cleared and you start over.", rsN: "This cannot be undone. Achievements you have earned are kept.", rsYes: "Reset", rsNo: "Cancel", rsLive: "You can't reset during a rated game. Try again once the game is over.", rsOk: "OK", rsDone: "Your rating has been reset" },
  "zh": { rsBtn: "重置等级分", rsT: "要重置等级分吗？", rsB: "将清除当前等级分 R {r}（{n}局）和等级分对局记录，从头开始。前3局为定级赛，会重新计算你的等级分。", rsB2: "将清除当前等级分 R {r}（{n}局）和等级分对局记录，从头开始。", rsN: "此操作无法撤销。已获得的成就会保留。", rsYes: "重置", rsNo: "取消", rsLive: "等级分对局进行中无法重置。请在对局结束后再试。", rsOk: "好的", rsDone: "等级分已重置" },
  "ko": { rsBtn: "레이팅 초기화", rsT: "레이팅을 초기화할까요?", rsB: "현재 레이팅 R {r}({n}국)와 레이팅전 기록을 지우고 처음부터 다시 시작합니다. 처음 3국은 배치전으로 레이팅을 다시 산출합니다.", rsB2: "현재 레이팅 R {r}({n}국)와 레이팅전 기록을 지우고 처음부터 다시 시작합니다.", rsN: "되돌릴 수 없습니다. 이미 획득한 업적은 그대로 남습니다.", rsYes: "초기화", rsNo: "취소", rsLive: "레이팅전 대국 중에는 초기화할 수 없습니다. 대국이 끝난 뒤 다시 시도해 주세요.", rsOk: "확인", rsDone: "레이팅을 초기화했습니다" },
  "es": { rsBtn: "Reiniciar puntuación", rsT: "¿Reiniciar tu puntuación?", rsB: "Se borrarán tu puntuación actual R {r} ({n} partidas) y tu historial puntuado, y empezarás de cero. Las 3 primeras partidas son de clasificación y vuelven a calcular tu puntuación.", rsB2: "Se borrarán tu puntuación actual R {r} ({n} partidas) y tu historial puntuado, y empezarás de cero.", rsN: "No se puede deshacer. Los logros conseguidos se conservan.", rsYes: "Reiniciar", rsNo: "Cancelar", rsLive: "No puedes reiniciar durante una partida puntuada. Inténtalo cuando termine.", rsOk: "OK", rsDone: "Puntuación reiniciada" },
  "fr": { rsBtn: "Réinitialiser le classement", rsT: "Réinitialiser votre classement ?", rsB: "Votre classement actuel R {r} ({n} parties) et votre historique classé seront effacés, et vous repartirez de zéro. Les 3 premières parties sont des parties de placement qui recalculent votre classement.", rsB2: "Votre classement actuel R {r} ({n} parties) et votre historique classé seront effacés, et vous repartirez de zéro.", rsN: "C’est définitif. Les succès déjà obtenus sont conservés.", rsYes: "Réinitialiser", rsNo: "Annuler", rsLive: "Impossible de réinitialiser pendant une partie classée. Réessayez une fois la partie terminée.", rsOk: "OK", rsDone: "Classement réinitialisé" },
  "pt": { rsBtn: "Redefinir rating", rsT: "Redefinir seu rating?", rsB: "Seu rating atual R {r} ({n} partidas) e o histórico ranqueado serão apagados e você recomeçará do zero. As 3 primeiras partidas são de classificação e calculam seu rating de novo.", rsB2: "Seu rating atual R {r} ({n} partidas) e o histórico ranqueado serão apagados e você recomeçará do zero.", rsN: "Não dá para desfazer. As conquistas obtidas são mantidas.", rsYes: "Redefinir", rsNo: "Cancelar", rsLive: "Não é possível redefinir durante uma partida ranqueada. Tente de novo quando ela terminar.", rsOk: "OK", rsDone: "Rating redefinido" },
  "de": { rsBtn: "Wertung zurücksetzen", rsT: "Wertung zurücksetzen?", rsB: "Deine aktuelle Wertung R {r} ({n} Partien) und dein gewerteter Verlauf werden gelöscht, und du fängst von vorn an. Die ersten 3 Partien sind Einstufungspartien, die deine Wertung neu berechnen.", rsB2: "Deine aktuelle Wertung R {r} ({n} Partien) und dein gewerteter Verlauf werden gelöscht, und du fängst von vorn an.", rsN: "Das lässt sich nicht rückgängig machen. Erreichte Erfolge bleiben erhalten.", rsYes: "Zurücksetzen", rsNo: "Abbrechen", rsLive: "Während einer gewerteten Partie ist das Zurücksetzen nicht möglich. Versuche es nach der Partie erneut.", rsOk: "OK", rsDone: "Wertung zurückgesetzt" },
  "hi": { rsBtn: "रेटिंग रीसेट करें", rsT: "अपनी रेटिंग रीसेट करें?", rsB: "आपकी मौजूदा रेटिंग R {r} ({n} खेल) और रेटेड इतिहास मिट जाएगा, और आप शुरू से शुरू करेंगे। पहले 3 खेल प्लेसमेंट होंगे, जो आपकी रेटिंग फिर से तय करेंगे।", rsB2: "आपकी मौजूदा रेटिंग R {r} ({n} खेल) और रेटेड इतिहास मिट जाएगा, और आप शुरू से शुरू करेंगे।", rsN: "इसे वापस नहीं लाया जा सकता। हासिल की गई उपलब्धियाँ बनी रहेंगी।", rsYes: "रीसेट करें", rsNo: "रद्द करें", rsLive: "रेटेड खेल के दौरान रीसेट नहीं किया जा सकता। खेल खत्म होने के बाद फिर कोशिश करें।", rsOk: "ठीक है", rsDone: "रेटिंग रीसेट हो गई" },
  "ar": { rsBtn: "إعادة ضبط التصنيف", rsT: "إعادة ضبط تصنيفك؟", rsB: "سيُمسح تصنيفك الحالي R {r} ({n} مباراة) وسجل المباريات المصنّفة، وتبدأ من جديد. أول 3 مباريات لتحديد المستوى وتعيد حساب تصنيفك.", rsB2: "سيُمسح تصنيفك الحالي R {r} ({n} مباراة) وسجل المباريات المصنّفة، وتبدأ من جديد.", rsN: "لا يمكن التراجع. تبقى الإنجازات التي حصلت عليها.", rsYes: "إعادة الضبط", rsNo: "إلغاء", rsLive: "لا يمكن إعادة الضبط أثناء مباراة مصنّفة. حاول مجددًا بعد انتهائها.", rsOk: "حسنًا", rsDone: "تمت إعادة ضبط التصنيف" },
  "ru": { rsBtn: "Сбросить рейтинг", rsT: "Сбросить рейтинг?", rsB: "Текущий рейтинг R {r} (партий: {n}) и история рейтинговых партий будут удалены, и вы начнёте заново. Первые 3 партии — квалификация, она заново определит ваш рейтинг.", rsB2: "Текущий рейтинг R {r} (партий: {n}) и история рейтинговых партий будут удалены, и вы начнёте заново.", rsN: "Это нельзя отменить. Полученные достижения сохранятся.", rsYes: "Сбросить", rsNo: "Отмена", rsLive: "Во время рейтинговой партии сбросить нельзя. Попробуйте после её окончания.", rsOk: "OK", rsDone: "Рейтинг сброшен" },
  "zh-TW": { rsBtn: "重設積分", rsT: "要重設積分嗎？", rsB: "將清除目前的積分 R {r}（{n} 局）與積分戰紀錄，從頭開始。前 3 局為定級賽，會重新計算你的積分。", rsB2: "將清除目前的積分 R {r}（{n} 局）與積分戰紀錄，從頭開始。", rsN: "此操作無法復原。已獲得的成就會保留。", rsYes: "重設", rsNo: "取消", rsLive: "積分戰對局進行中無法重設。請在對局結束後再試。", rsOk: "好", rsDone: "積分已重設" },
  "id": { rsBtn: "Atur ulang peringkat", rsT: "Atur ulang peringkatmu?", rsB: "Peringkatmu saat ini R {r} ({n} permainan) dan riwayat berperingkat akan dihapus, lalu kamu mulai dari awal. 3 permainan pertama adalah penempatan yang menghitung ulang peringkatmu.", rsB2: "Peringkatmu saat ini R {r} ({n} permainan) dan riwayat berperingkat akan dihapus, lalu kamu mulai dari awal.", rsN: "Ini tidak bisa dibatalkan. Pencapaian yang sudah didapat tetap ada.", rsYes: "Atur ulang", rsNo: "Batal", rsLive: "Tidak bisa mengatur ulang saat permainan berperingkat berlangsung. Coba lagi setelah selesai.", rsOk: "OK", rsDone: "Peringkat sudah diatur ulang" },
  "tr": { rsBtn: "Puanı sıfırla", rsT: "Puanın sıfırlansın mı?", rsB: "Mevcut puanın R {r} ({n} oyun) ve puanlı oyun geçmişin silinecek, baştan başlayacaksın. İlk 3 oyun yerleştirme oyunudur ve puanını yeniden hesaplar.", rsB2: "Mevcut puanın R {r} ({n} oyun) ve puanlı oyun geçmişin silinecek, baştan başlayacaksın.", rsN: "Bu geri alınamaz. Kazandığın başarımlar korunur.", rsYes: "Sıfırla", rsNo: "İptal", rsLive: "Puanlı bir oyun sürerken sıfırlanamaz. Oyun bitince tekrar dene.", rsOk: "Tamam", rsDone: "Puan sıfırlandı" },
};
let langFn = () => (s => /^zh-(tw|hk|mo|hant)/i.test(s) ? 'zh-TW' : s.slice(0, 2).toLowerCase())(document.documentElement.lang || 'ja');
function t(k, v) { const lg = langFn(), L = Object.assign({}, TR[lg] || TR.en, T[lg] || T.en); let s = L[k] != null ? L[k] : (T.en[k] != null ? T.en[k] : TR.en[k]); if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- state
const pending = S => !!(S.pl && S.pl.g && !S.pl.done);
function on(S) { return S.pl === undefined ? !(S.n > 0) : pending(S); }
function needAsk(S) { return S.pl === undefined && S.n > 0; }
function begin(S, c, from) { S.pl = { c: Math.round(c), g: [], from }; return S; }
function ensure(S) { if (S.pl === undefined && !(S.n > 0)) begin(S, S.r); return S; }
const played = S => (S.pl && S.pl.g ? S.pl.g.length : 0);

// ---- estimate (MAP on a 5-point grid)
function estimate(c, g) {
  let best = c, bv = -Infinity;
  for (let r = Math.max(0, c - 1600); r <= c + 1600; r += 5) {
    let v = -((r - c) * (r - c)) / (2 * SIGMA * SIGMA);
    for (const x of g) { const E = 1 / (1 + Math.pow(10, (x.or - r) / 400)); v += x.s * Math.log(E) + (1 - x.s) * Math.log(1 - E); }
    if (v > bv) { bv = v; best = r; }
  }
  return Math.max(0, Math.round(best));
}

// ---- opponent: levels = [[lv, rating], …] (any order)
function pick(S, levels) {
  ensure(S);
  const P = S.pl, L = levels.slice().sort((a, b) => a[1] - b[1]), k = P.g.length, est = estimate(P.c, P.g);
  let cand = L, target;
  if (!k) target = P.c - 300;
  else {
    const last = P.g[k - 1];
    if (last.s === 1) { target = Math.max(est, last.or + 350); const up = L.filter(x => x[1] > last.or); cand = up.length ? up : [L[L.length - 1]]; }
    else if (last.s === 0) { target = Math.min(est - 100, last.or - 250); const dn = L.filter(x => x[1] < last.or); cand = dn.length ? dn : [L[0]]; }
    else target = last.or;
  }
  let b = cand[0]; for (const x of cand) if (Math.abs(x[1] - target) < Math.abs(b[1] - target)) b = x;
  const diff = b[1] - est;
  return { lv: b[0], or: b[1], tag: diff > 150 ? 'up' : diff < -150 ? 'down' : 'even', pl: k + 1 };
}

// ---- a finished placement game → { r, k, n, final, next }
function record(S, or, s) {
  ensure(S);
  const P = S.pl; P.g.push({ or, s });
  const r = estimate(P.c, P.g), k = P.g.length, final = k >= N;
  if (final) {
    const w = P.g.filter(x => x.s === 1).length, l = P.g.filter(x => x.s === 0).length;
    S.pl = { done: 1, r, from: P.from, w, l, d: k - w - l };
  }
  return { r, k, n: N, final, next: s === 1 ? 'up' : s === 0 ? 'down' : 'same' };
}

// ---- UI
const CSS = `.pl-ov{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.6);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:plFade .2s ease}
@keyframes plFade{from{opacity:0}}
@keyframes plPop{from{transform:scale(.85);opacity:0}}
.pl-box{width:100%;max-width:440px;max-height:calc(100dvh - 32px);overflow-y:auto;padding:22px 20px 18px;border-radius:16px;background:var(--panel,#1d1d24);border:1px solid var(--line,rgba(255,255,255,.14));color:var(--text,#eee);box-shadow:0 18px 50px rgba(0,0,0,.5);font-family:inherit;line-height:1.7}
.pl-box h3{margin:0 0 10px;font-size:18px}
.pl-box p{margin:0 0 10px;font-size:14px;color:var(--muted,#bbb)}
.pl-box p.pl-q{color:var(--text,#eee);font-weight:600}
.pl-box small{display:block;font-size:12px;color:var(--dim,#999);margin-top:4px}
.pl-btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.pl-btns button{padding:11px 14px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.18));background:rgba(255,255,255,.05);color:var(--text,#eee);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer}
.pl-btns button.pri{border:0;background:linear-gradient(180deg,#e6c879,#b08f48);color:#1b150a}
.pl-btns button.dng{border:0;background:linear-gradient(180deg,#ff7a6a,#d9483a);color:#fff}
.pl-btns.pl-row{flex-direction:row-reverse}.pl-btns.pl-row button{flex:1}
.pl-rs{display:flex;justify-content:flex-end;margin-top:10px}.rt-spark+.pl-rs{margin-top:3px;margin-bottom:2px}
.pl-rs button{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;border:1px solid color-mix(in srgb,currentColor 30%,transparent);background:transparent;color:color-mix(in srgb,currentColor 72%,transparent);font:inherit;font-size:12px;font-weight:600;line-height:1.5;cursor:pointer;transition:color .15s,border-color .15s,background .15s}
.pl-rs button:hover{color:#e0584a;border-color:rgba(224,88,74,.55);background:rgba(224,88,74,.08)}
.pl-rs button svg{width:12px;height:12px;flex:none}
.pl-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:10001;padding:9px 16px;border-radius:999px;background:rgba(20,20,26,.92);color:#fff;font-size:13.5px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.35);animation:plFade .2s ease;pointer-events:none}
.pl-rev{text-align:center}
.pl-big{font-family:'JetBrains Mono',monospace;font-size:46px;font-weight:700;color:var(--accent,#e6c879);margin:6px 0 2px;animation:plPop .5s cubic-bezier(.2,1.6,.4,1)}
.pl-rank{font-size:15px;font-weight:600;margin-bottom:8px}
.pl-badge{font-size:11px;color:#1b150a;background:linear-gradient(180deg,#e6c879,#b08f48);border-radius:5px;padding:0 6px;font-weight:700;white-space:nowrap}
.pl-note{font-size:12.5px;color:var(--muted,#bbb);margin-top:4px;line-height:1.6}
.pl-dots{display:inline-flex;gap:4px;vertical-align:middle;margin-left:6px}
.pl-dots i{width:9px;height:9px;border-radius:50%;border:1px solid var(--line,rgba(255,255,255,.3))}
.pl-dots i.w{background:#6fd3a0;border-color:#6fd3a0}.pl-dots i.l{background:#ff8b7d;border-color:#ff8b7d}.pl-dots i.d{background:#f2c060;border-color:#f2c060}
html[lang=ar] :is(.pl-box,.pl-note){direction:rtl;text-align:right}html[lang=ar] .pl-rs{justify-content:flex-start}html[lang=ar] .pl-rev{text-align:center}`;
let cssDone = false;
function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
function modal(html, bind) {
  css();
  const ov = document.createElement('div'); ov.className = 'pl-ov'; ov.innerHTML = `<div class="pl-box" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  bind(ov, close);
  return ov;
}
// before a rated game: asks a player who already has rated games once (keep / recalculate); returns true when it asked
// (go() is called after the answer). store(S) saves the record.
function gate(S, store, go) {
  if (!needAsk(S)) { if (S.pl === undefined) { ensure(S); store(S); } return false; }
  modal(`<h3>${esc(t('askT'))}</h3><p>${esc(t('askB'))}</p><p class="pl-q">${esc(t('askQ', { r: S.r }))}</p>
    <div class="pl-btns"><button type="button" class="pri" data-a="keep">${esc(t('keep'))} (R ${S.r})</button><button type="button" data-a="redo">${esc(t('redo'))}</button></div><small>${esc(t('askN'))}</small>`,
  (ov, close) => ov.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (b.dataset.a === 'keep') S.pl = { done: 1, keep: 1, r: S.r };
    else begin(S, S.r, S.r);
    store(S); close(); go();
  }));
  return true;
}
const dots = S => {
  const g = S.pl && S.pl.g ? S.pl.g : [];
  let h = ''; for (let i = 0; i < N; i++) { const x = g[i]; h += `<i class="${x ? (x.s === 1 ? 'w' : x.s === 0 ? 'l' : 'd') : ''}"></i>`; }
  return `<span class="pl-dots" aria-hidden="true">${h}</span>`;
};
// for the stats card: a badge next to the rating, and a note line (both '' outside placement)
function badge(S) { css(); return on(S) ? `<span class="pl-badge">${esc(t('badge', { k: played(S), n: N }))}</span>${dots(S)}` : ''; }
function note(S) { return on(S) ? `<div class="pl-note">${esc(t('note', { m: N - played(S) }))}</div>` : ''; }
// result dialog line for a placement game (x = record() result)
function resHtml(x) {
  return x.final ? `<span class="rt-res">R <b>${x.r}</b></span>` : `<span class="rt-res">${esc(t('res', { k: x.k, n: x.n, r: x.r }))}</span><br><small style="color:var(--muted)">${esc(t(x.next))}</small>`;
}
// after the last placement game: the rating reveal (rank: optional text, e.g. "1級")
function reveal(S, rank, delay) {
  const P = S.pl; if (!P || !P.done) return;
  setTimeout(() => modal(`<div class="pl-rev"><h3>${esc(t('revT'))}</h3><div class="pl-big">R ${P.r}</div>${rank ? `<div class="pl-rank">${esc(rank)}</div>` : ''}
    <p>${esc(t('revS', { w: P.w, l: P.l, d: P.d }))}${P.from != null ? '<br>' + esc(t('prev', { o: P.from })) : ''}</p><p>${esc(t('revN'))}</p>
    <div class="pl-btns"><button type="button" class="pri">${esc(t('ok'))}</button></div></div>`,
  (ov, close) => { ov.querySelector('button').onclick = close; ov.onclick = e => { if (e.target === ov) close(); }; }), delay == null ? 1600 : delay);
}


// ---- reset (2026-12-09): a button for the rated card of every game against the AI. o = { key, start } (a record in localStorage under
// key, rating start) or { get(), set(S) } (a record kept inside the game's own save — gbmj), and optionally html() (the card again: the
// .rt-card in it replaces the old one), after() (the game re-renders itself instead), live() (a rated game in progress → refused).
// The fresh record carries rs (the time of the reset), so the account sync (shared/atlas-account.js) does not bring the old games back;
// placement then starts again (n = 0). The achievements keep their high-water marks (shared/atlas.js).
const REG = {};
let rsSeq = 0;
function readRec(o) { if (o.get) return o.get(); try { return JSON.parse(localStorage.getItem(o.key) || 'null'); } catch (e) { return null; } }
function resettable(S) { return !!S && ((S.n || 0) > 0 || (Array.isArray(S.hist) && S.hist.length > 0) || played(S) > 0); }
function fresh(start) { return { r: start, n: 0, w: 0, l: 0, d: 0, hist: [], rs: Date.now() }; }
const RS_ICO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 6.2A5 5 0 1 1 3 9.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M2.6 2.6v3.9h3.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function resetBtn(o) {
  css(); const S = readRec(o); if (!resettable(S) || (o.live && o.live())) return '';   // (not while a rated game is being played: the side cards of domino / liar's dice)
  const id = 'r' + (++rsSeq); REG[id] = o;
  return `<div class="pl-rs"><button type="button" data-pl-rs="${id}">${RS_ICO}${esc(t('rsBtn'))}</button></div>`;
}
function toast(msg) { css(); const el = document.createElement('div'); el.className = 'pl-toast'; el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }
// ask, then reset; done(S) after the reset (the fresh record)
function ask(o, done) {
  if (o.live && o.live()) {
    modal(`<h3>${esc(t('rsT'))}</h3><p>${esc(t('rsLive'))}</p><div class="pl-btns"><button type="button" class="pri">${esc(t('rsOk'))}</button></div>`,
      (ov, close) => { ov.querySelector('button').onclick = close; ov.onclick = e => { if (e.target === ov) close(); }; });
    return;
  }
  const S = readRec(o) || {};
  modal(`<h3>${esc(t('rsT'))}</h3><p>${esc(t(o.noPl ? 'rsB2' : 'rsB', { r: S.r != null ? S.r : '—', n: S.n || 0 }))}</p><p class="pl-q">${esc(t('rsN'))}</p>
    <div class="pl-btns pl-row"><button type="button" class="dng" data-a="y">${esc(t('rsYes'))}</button><button type="button" data-a="n">${esc(t('rsNo'))}</button></div>`,
  (ov, close) => {
    ov.onclick = e => { if (e.target === ov) close(); };
    ov.querySelectorAll('button').forEach(b => b.onclick = () => {
      close(); if (b.dataset.a !== 'y') return;
      if (o.live && o.live()) return;
      const N0 = fresh(o.start != null ? o.start : 1000);
      if (o.set) o.set(N0); else try { localStorage.setItem(o.key, JSON.stringify(N0)); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('placement-reset', { detail: { key: o.key || '' } })); } catch (e) {}
      toast(t('rsDone')); if (done) done(N0);
    });
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pl-rs]'); if (!b) return;
  const o = REG[b.dataset.plRs]; if (!o) return;
  e.preventDefault(); e.stopPropagation();
  ask(o, () => {
    if (o.after) { o.after(); return; }
    const card = b.closest('.rt-card, .ng-card');
    if (card && o.html) { const tmp = document.createElement('div'); tmp.innerHTML = o.html(); const nc = tmp.querySelector('.rt-card, .ng-card'); if (nc) { card.replaceWith(nc); return; } }
    const w = b.closest('.pl-rs'); if (w) w.remove();
  });
});

window.Placement = { N, on, needAsk, begin, ensure, estimate, pick, record, gate, badge, note, resHtml, reveal, t, resetBtn, ask, resettable, fresh, setLang(f) { if (typeof f === 'function') langFn = f; } };
})();
