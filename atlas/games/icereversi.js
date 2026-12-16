/* =====================================================================
   カーリングリバーシ (Curling Reversi) on the portal — table play (3D only: the 2D page board/icereversi/ is the lab version).
   · Rules, physics and AI: ../board/icereversi/engine.js (window.ICE); the AI thinks in ../board/icereversi/worker.js; the words of the
     2D page (../board/icereversi/i18n.js, window.IR_I18N) are used for the messages, a few of the table's own below (TXT).
   · Board and discs: Table3D.MODELS.icereversi (atlas/models/icereversi.js), the boards of the 盤 row. The size select is the
     event (種目): 0 standard, 1 the wall (a kerb round the board, the corner cells holes), 2 PRO (the house 2-1-1).
   · You: black (先手) or white (後手). Two players on one device: both flick from wherever they like (no turning the board).
   · Controls (as the 2D page): press anywhere — on the ice or round it — pull back away from where the disc should go and let
     go; the disc starts from the rim behind the press, along the line of the pull. Pressed on the water just round the ice:
     the disc is put there on the rim, slides along it, and a pull back from it flicks it. The pull's length is the strength.
   ===================================================================== */
(function () {
  'use strict';
  // the board picker's lines (2026-12-09): how each board's ice slides (engine ICES: std · slick · lively · felt)
  const PICK = {
    ja: { sub: '盤ごとに、氷の滑り方がちがうよ', std: '標準の氷。いちばん素直な滑り', slick: 'よく滑る。軽く引くだけで遠くまで、力加減がシビア', lively: '硬い氷。当てた石がよく飛び、水に落ちやすい', felt: '止まりやすい。強めに引き、盤の石は押し出しにくい', firm: '踏ん張る氷。よく滑るが、盤の石は押し出しにくい', bowl: 'すり鉢状。遅くなった石が中央へ寄っていく' },
    en: { sub: 'Each board’s ice slides its own way', std: 'Standard ice: the most even glide', slick: 'Slippery: a light pull goes far, so judge it finely', lively: 'Hard ice: a struck disc flies and drops into the water', felt: 'Grippy: pull harder; discs on the board hold their ground', firm: 'Firm ice: discs glide far, but the ones on the board dig in', bowl: 'A bowl: slowing discs curl in towards the middle' },
    zh: { sub: '每个棋盘的冰面滑法都不一样', std: '标准冰面，滑行最平稳', slick: '很滑：轻轻一拉就滑很远，力度要拿捏', lively: '硬冰：被撞的子飞得远，容易落水', felt: '容易停：要用力拉，盘上的子不易被推走', firm: '稳固的冰：弹出的子滑得远，盘上的子不易被推走', bowl: '碗状：减速的子会向中央滑去' },
    'zh-TW': { sub: '每個棋盤的冰面滑法都不一樣', std: '標準冰面，滑行最平穩', slick: '很滑：輕輕一拉就滑很遠，力道要拿捏', lively: '硬冰：被撞的子飛得遠，容易落水', felt: '容易停：要用力拉，盤上的子不易被推走', firm: '穩固的冰：彈出的子滑得遠，盤上的子不易被推走', bowl: '碗狀：減速的子會向中央滑去' },
    ko: { sub: '보드마다 얼음이 미끄러지는 방식이 달라요', std: '표준 얼음. 가장 고르게 미끄러짐', slick: '잘 미끄러짐. 살짝 당겨도 멀리 가니 힘 조절이 섬세', lively: '단단한 얼음. 맞은 돌이 멀리 날아가 물에 빠지기 쉬움', felt: '잘 멈춤. 세게 당겨야 하고, 판 위의 돌은 잘 안 밀림', firm: '버티는 얼음. 잘 미끄러지지만 판 위의 돌은 잘 안 밀림', bowl: '절구 모양. 느려진 돌이 가운데로 휘어 들어감' },
    es: { sub: 'El hielo de cada tablero desliza a su manera', std: 'Hielo estándar: el deslizamiento más parejo', slick: 'Resbaladizo: un tirón suave llega lejos, hay que medir bien', lively: 'Hielo duro: la ficha golpeada vuela y cae al agua', felt: 'Agarra: tira más fuerte; las fichas del tablero resisten', firm: 'Hielo firme: la ficha llega lejos, pero las del tablero resisten', bowl: 'Un cuenco: las fichas lentas se curvan hacia el centro' },
    fr: { sub: 'La glace de chaque plateau glisse à sa façon', std: 'Glace standard : la glisse la plus régulière', slick: 'Glissante : une petite traction va loin, à doser finement', lively: 'Glace dure : le pion frappé vole et tombe à l’eau', felt: 'Accrocheuse : tire plus fort ; les pions en place résistent', firm: 'Glace ferme : le pion file loin, mais ceux en place résistent', bowl: 'Une cuvette : les pions qui ralentissent filent vers le centre' },
    pt: { sub: 'O gelo de cada tabuleiro desliza de um jeito', std: 'Gelo padrão: o deslize mais uniforme', slick: 'Escorregadio: um puxão leve vai longe, dose com cuidado', lively: 'Gelo duro: a peça atingida voa e cai na água', felt: 'Aderente: puxe mais forte; as peças no tabuleiro resistem', firm: 'Gelo firme: a peça vai longe, mas as do tabuleiro resistem', bowl: 'Uma tigela: peças lentas se curvam para o centro' },
    de: { sub: 'Auf jedem Brett gleitet das Eis anders', std: 'Normales Eis: das gleichmäßigste Gleiten', slick: 'Glatt: schon leichtes Ziehen trägt weit, fein dosieren', lively: 'Hartes Eis: getroffene Steine fliegen und fallen ins Wasser', felt: 'Griffig: kräftiger ziehen; Steine auf dem Brett halten stand', firm: 'Festes Eis: weit gleiten, doch Steine auf dem Brett halten stand', bowl: 'Eine Mulde: langsame Steine biegen zur Mitte ab' },
    ru: { sub: 'На каждом поле лёд скользит по-своему', std: 'Обычный лёд: самое ровное скольжение', slick: 'Скользкий: даже лёгкий рывок уносит далеко, точнее с силой', lively: 'Твёрдый лёд: сбитая шашка летит и падает в воду', felt: 'Цепкий: тяните сильнее; шашки на поле держатся', firm: 'Плотный лёд: шашка катится далеко, но стоящие держатся', bowl: 'Чаша: замедляясь, шашки скатываются к центру' },
    tr: { sub: 'Her tahtanın buzu farklı kayar', std: 'Standart buz: en dengeli kayış', slick: 'Kaygan: hafif çekiş bile uzağa gider, gücü iyi ayarla', lively: 'Sert buz: vurulan taş uçar ve suya düşer', felt: 'Tutucu: daha sert çek; tahtadaki taşlar zor itilir', firm: 'Sağlam buz: taş uzağa kayar, tahtadakiler zor itilir', bowl: 'Çanak: yavaşlayan taşlar ortaya kıvrılır' },
    id: { sub: 'Es di tiap papan meluncur dengan caranya sendiri', std: 'Es standar: luncuran paling rata', slick: 'Licin: tarikan ringan pun jauh, atur tenaga dengan cermat', lively: 'Es keras: keping yang ditabrak terlempar dan jatuh ke air', felt: 'Mencengkeram: tarik lebih kuat; keping di papan sulit terdorong', firm: 'Es kokoh: keping meluncur jauh, tapi yang di papan bertahan', bowl: 'Cekung: keping yang melambat berbelok ke tengah' },
    hi: { sub: 'हर बोर्ड की बर्फ़ अलग तरह से फिसलती है', std: 'सामान्य बर्फ़: सबसे एकसार फिसलन', slick: 'फिसलन भरी: हल्का खींचना भी दूर तक, ज़ोर ध्यान से', lively: 'सख़्त बर्फ़: टकराई गोटी उड़कर पानी में गिरती है', felt: 'पकड़ वाली: ज़्यादा ज़ोर से खींचो; बोर्ड की गोटियाँ टिकी रहती हैं', firm: 'मज़बूत बर्फ़: गोटी दूर तक फिसलती है, पर बोर्ड वाली गोटियाँ टिकी रहती हैं', bowl: 'कटोरी जैसी: धीमी होती गोटियाँ बीच की ओर मुड़ती हैं' },
    ar: { sub: 'جليد كل لوحة ينزلق بطريقته', std: 'جليد عادي: أكثر انزلاق انتظامًا', slick: 'زلق: سحبة خفيفة تذهب بعيدًا، فقدّر القوة بدقة', lively: 'جليد صلب: القطعة المضروبة تطير وتسقط في الماء', felt: 'متماسك: اسحب أقوى؛ القطع على اللوحة تصمد', firm: 'جليد متماسك: القطعة تنزلق بعيدًا، لكن قطع اللوحة تصمد', bowl: 'وعاء: القطع البطيئة تنعطف نحو الوسط' },
  };
  const TXT = {
    ja: { ev0: '標準', ev1: '氷河の壁', ev2: 'PRO', t1: '押して、逆へ引く', t2: '離すと滑り出す', t3: '止まって挟めば裏返る', none: 'なし', how: 'はじき方', s1: '盤のふちの近くを押して、飛ばしたい向きと逆へ引っぱる', s2: '離すと、うしろのふちから石が滑り出す（長く引くほど強い）', s3: '止まったマスで相手の石を挟めば裏返る。水に落ちた石は消える', ok: 'はじめる', never: '次から表示しない', note: 'くわしいルールは「{r}」で', skip: 'タップで早送り', hint: 'おすすめ：この向きで、強さ {p}% くらい', pts: '{n}点', flick: '{n}手目' },
    en: { ev0: 'Standard', ev1: 'Glacier Walls', ev2: 'PRO', t1: 'Press and pull back', t2: 'Let go: it slides', t3: 'Stop and sandwich: they flip', none: 'None', how: 'How to flick', s1: 'Press near the edge of the board and pull back, away from where the disc should go', s2: 'Let go: the disc slides out from the rim behind (the longer the pull, the harder)', s3: 'Where it stops it flips what it sandwiches. Discs in the water are gone', ok: 'Start', never: "Don't show again", note: 'Full rules: “{r}”', skip: 'Tap to speed up', hint: 'Try this line, about {p}% power', pts: '{n} pts', flick: 'Flick {n}' },
    zh: { ev0: '标准', ev1: '冰川之墙', ev2: 'PRO', t1: '按住，往反方向拉', t2: '松开就滑出去', t3: '停下夹住就翻面', none: '无', how: '弹法', s1: '按住棋盘边缘附近，朝想弹去的反方向拉', s2: '松开后，棋子从后方的边缘滑出（拉得越长越有力）', s3: '停下的格子若夹住对方棋子就翻面。掉进水里的棋子消失', ok: '开始', never: '下次不再显示', note: '详细规则见“{r}”', skip: '点击快进', hint: '建议：这个方向，力度约{p}%', pts: '{n}分', flick: '第{n}手' },
    'zh-TW': { ev0: '標準', ev1: '冰川之牆', ev2: 'PRO', t1: '按住，往反方向拉', t2: '放開就滑出去', t3: '停下夾住就翻面', none: '無', how: '彈法', s1: '按住棋盤邊緣附近，朝想彈去的反方向拉', s2: '放開後，棋子從後方的邊緣滑出（拉得越長越有力）', s3: '停下的格子若夾住對方棋子就翻面。掉進水裡的棋子消失', ok: '開始', never: '下次不再顯示', note: '詳細規則見「{r}」', skip: '點一下快轉', hint: '建議：這個方向，力道約{p}%', pts: '{n}分', flick: '第{n}手' },
    ko: { ev0: '표준', ev1: '빙하의 벽', ev2: 'PRO', t1: '누르고 반대로 당기기', t2: '놓으면 미끄러져 나가', t3: '멈춰서 끼우면 뒤집혀', none: '없음', how: '튕기는 법', s1: '판 가장자리 근처를 누르고, 보내고 싶은 쪽의 반대로 당긴다', s2: '놓으면 뒤쪽 가장자리에서 돌이 미끄러져 나간다 (길게 당길수록 세게)', s3: '멈춘 칸에서 상대 돌을 끼우면 뒤집힌다. 물에 빠진 돌은 사라진다', ok: '시작', never: '다음부터 표시 안 함', note: '자세한 규칙은 「{r}」에서', skip: '탭하면 빨리 감기', hint: '추천: 이 방향, 세기 {p}% 정도', pts: '{n}점', flick: '{n}수째' },
    es: { ev0: 'Estándar', ev1: 'Muros de glaciar', ev2: 'PRO', t1: 'Pulsa y tira hacia atrás', t2: 'Suelta: se desliza', t3: 'Para y encierra: se voltean', none: 'Ninguna', how: 'Cómo lanzar', s1: 'Pulsa cerca del borde del tablero y tira hacia atrás, al lado contrario de tu objetivo', s2: 'Suelta: la ficha sale desde el borde de detrás (cuanto más tiras, más fuerte)', s3: 'Donde se para voltea lo que encierra. Las fichas que caen al agua desaparecen', ok: 'Empezar', never: 'No volver a mostrar', note: 'Reglas completas: «{r}»', skip: 'Toca para acelerar', hint: 'Prueba esta línea, con un {p}% de fuerza', pts: '{n} pts', flick: 'Lanzamiento {n}' },
    fr: { ev0: 'Standard', ev1: 'Murs de glacier', ev2: 'PRO', t1: 'Appuie et tire en arrière', t2: 'Lâche : il glisse', t3: 'Arrête-toi et encadre : ça se retourne', none: 'Aucune', how: 'Comment pichenetter', s1: 'Appuie près du bord du plateau et tire en arrière, à l’opposé de ta cible', s2: 'Lâche : le pion part du bord derrière (plus tu tires, plus c’est fort)', s3: 'Là où il s’arrête, il retourne ce qu’il encadre. Les pions tombés à l’eau disparaissent', ok: 'Commencer', never: 'Ne plus afficher', note: 'Règles complètes : « {r} »', skip: 'Touche pour accélérer', hint: 'Essaie cette ligne, environ {p} % de puissance', pts: '{n} pts', flick: 'Tir {n}' },
    pt: { ev0: 'Padrão', ev1: 'Muros de geleira', ev2: 'PRO', t1: 'Pressione e puxe para trás', t2: 'Solte: ele desliza', t3: 'Pare e cerque: eles viram', none: 'Nenhuma', how: 'Como lançar', s1: 'Pressione perto da borda do tabuleiro e puxe para trás, ao contrário do alvo', s2: 'Solte: a peça sai da borda de trás (quanto mais puxar, mais forte)', s3: 'Onde ela para, vira o que cercar. Peças que caem na água somem', ok: 'Começar', never: 'Não mostrar de novo', note: 'Regras completas: “{r}”', skip: 'Toque para acelerar', hint: 'Tente esta linha, com uns {p}% de força', pts: '{n} pts', flick: 'Lance {n}' },
    de: { ev0: 'Standard', ev1: 'Gletscherwände', ev2: 'PRO', t1: 'Drücken und zurückziehen', t2: 'Loslassen: er gleitet', t3: 'Liegen bleiben und einschließen: umdrehen', none: 'Keine', how: 'So schnippst du', s1: 'Drück nahe am Rand des Bretts und zieh zurück, weg vom Ziel', s2: 'Loslassen: der Stein gleitet vom Rand dahinter los (je länger der Zug, desto stärker)', s3: 'Wo er stoppt, dreht er Eingeschlossenes um. Steine im Wasser sind weg', ok: 'Los', never: 'Nicht mehr zeigen', note: 'Alle Regeln: „{r}“', skip: 'Tippen zum Vorspulen', hint: 'Versuch diese Linie, etwa {p} % Kraft', pts: '{n} P.', flick: 'Schnipp {n}' },
    ru: { ev0: 'Стандарт', ev1: 'Ледниковые стены', ev2: 'PRO', t1: 'Нажми и потяни назад', t2: 'Отпусти — фишка скользит', t3: 'Встала и зажала — переворот', none: 'Нет', how: 'Как щёлкать', s1: 'Нажми у края доски и оттяни назад, прочь от цели', s2: 'Отпусти: фишка выскользнет с края позади (чем длиннее оттяжка, тем сильнее)', s3: 'Где она остановится, там переворачивает зажатые фишки. Упавшие в воду исчезают', ok: 'Начать', never: 'Больше не показывать', note: 'Все правила: «{r}»', skip: 'Нажми, чтобы ускорить', hint: 'Попробуй так, сила около {p}%', pts: '{n} оч.', flick: 'Щелчок {n}' },
    tr: { ev0: 'Standart', ev1: 'Buzul duvarları', ev2: 'PRO', t1: 'Bas ve geri çek', t2: 'Bırak: kayar', t3: 'Dur ve arada bırak: döner', none: 'Yok', how: 'Nasıl fiskelenir', s1: 'Tahtanın kenarına yakın bas ve hedefin tersine doğru geri çek', s2: 'Bırak: taş arkadaki kenardan kayarak çıkar (ne kadar çekersen o kadar güçlü)', s3: 'Durduğu yerde sıkıştırdığını çevirir. Suya düşen taşlar yok olur', ok: 'Başla', never: 'Bir daha gösterme', note: 'Tüm kurallar: “{r}”', skip: 'Hızlandırmak için dokun', hint: 'Bu çizgiyi dene, yaklaşık %{p} güç', pts: '{n} puan', flick: '{n}. atış' },
    id: { ev0: 'Standar', ev1: 'Dinding gletser', ev2: 'PRO', t1: 'Tekan dan tarik ke belakang', t2: 'Lepas: keping meluncur', t3: 'Berhenti dan apit: terbalik', none: 'Tidak ada', how: 'Cara menyentil', s1: 'Tekan dekat tepi papan lalu tarik ke belakang, berlawanan dengan sasaran', s2: 'Lepaskan: keping meluncur dari tepi di belakang (makin panjang tarikan, makin kuat)', s3: 'Di tempat berhenti, ia membalik yang diapitnya. Keping yang jatuh ke air hilang', ok: 'Mulai', never: 'Jangan tampilkan lagi', note: 'Aturan lengkap: “{r}”', skip: 'Ketuk untuk mempercepat', hint: 'Coba garis ini, tenaga sekitar {p}%', pts: '{n} poin', flick: 'Sentilan {n}' },
    hi: { ev0: 'मानक', ev1: 'हिमनद की दीवारें', ev2: 'PRO', t1: 'दबाओ और उलटा खींचो', t2: 'छोड़ो: गोटी फिसलती है', t3: 'रुककर घेरो: पलट जाती हैं', none: 'कोई नहीं', how: 'कैसे मारें', s1: 'बोर्ड के किनारे के पास दबाओ और लक्ष्य से उलटी ओर पीछे खींचो', s2: 'छोड़ो: गोटी पीछे के किनारे से फिसलकर निकलेगी (जितना लंबा खींचो, उतना ज़ोर)', s3: 'जहाँ रुके, वहाँ घेरी गई गोटियाँ पलटती हैं। पानी में गिरी गोटियाँ खो जाती हैं', ok: 'शुरू करें', never: 'फिर न दिखाएँ', note: 'पूरे नियम: “{r}”', skip: 'तेज़ करने के लिए छुओ', hint: 'यह रेखा आज़माओ, लगभग {p}% ताक़त', pts: '{n} अंक', flick: 'चाल {n}' },
    ar: { ev0: 'قياسي', ev1: 'جدران الجليد', ev2: 'PRO', t1: 'اضغط واسحب للخلف', t2: 'اترك: ينزلق القرص', t3: 'توقف وحاصر: تنقلب', none: 'لا شيء', how: 'كيف تنقر', s1: 'اضغط قرب حافة اللوح واسحب للخلف عكس الهدف', s2: 'أفلت: ينزلق القرص من الحافة خلفك (كلما طال السحب زادت القوة)', s3: 'حيث يتوقف يقلب ما يحاصره. الأقراص التي تسقط في الماء تختفي', ok: 'ابدأ', never: 'لا تعرض مرة أخرى', note: 'القواعد كاملة: «{r}»', skip: 'المس للتسريع', hint: 'جرّب هذا الخط بقوة نحو {p}%', pts: '{n} نقطة', flick: 'النقرة {n}' },
  };
  const LVD = {
    ja: ['入門：狙いが大きくぶれる', '初級：空いたマスに止めて挟む', '中級：相手の石を落とし、中心を取る', '上級：力加減が正確で、守りも考える'],
    en: ['Beginner: a shaky aim', 'Novice: stops on a free cell to sandwich', 'Intermediate: knocks discs off, takes the middle', 'Expert: precise strength, thinks of defence'],
    zh: ['入门：瞄得很飘', '初级：停在空格夹子', '中级：把对方棋子撞下水，抢中心', '高级：力度精准，也会防守'], 'zh-TW': ['入門：瞄得很飄', '初級：停在空格夾子', '中級：把對方棋子撞下水，搶中心', '高級：力道精準，也會防守'],
    ko: ['입문: 조준이 크게 흔들린다', '초급: 빈칸에 멈춰 끼운다', '중급: 상대 돌을 떨어뜨리고 중앙을 잡는다', '상급: 힘 조절이 정확하고 수비도 생각한다'],
    es: ['Inicial: puntería temblorosa', 'Principiante: para en una casilla libre para encerrar', 'Intermedio: tira fichas al agua, toma el centro', 'Experto: fuerza precisa, piensa en defender'],
    fr: ['Débutant : visée hésitante', 'Novice : s’arrête sur une case libre pour encadrer', 'Intermédiaire : fait tomber des pions, prend le centre', 'Expert : force précise, pense à défendre'],
    pt: ['Iniciante: mira trêmula', 'Básico: para numa casa livre para cercar', 'Intermediário: derruba peças, toma o centro', 'Especialista: força precisa, pensa na defesa'],
    de: ['Einsteiger: zielt wackelig', 'Anfänger: stoppt auf freiem Feld zum Einschließen', 'Mittel: stößt Steine ins Wasser, nimmt die Mitte', 'Experte: genaue Kraft, denkt an Deckung'],
    ru: ['Начальный: дрожащий прицел', 'Новичок: останавливается на свободной клетке, чтобы зажать', 'Средний: сбивает фишки в воду, занимает центр', 'Эксперт: точная сила, думает о защите'],
    tr: ['Başlangıç: titrek nişan', 'Acemi: boş kareye durup sıkıştırır', 'Orta: taşları suya düşürür, ortayı alır', 'Uzman: güç ayarı kesin, savunmayı düşünür'],
    id: ['Pemula: bidikan goyah', 'Dasar: berhenti di petak kosong untuk mengapit', 'Menengah: menjatuhkan keping, merebut tengah', 'Ahli: tenaga tepat, memikirkan pertahanan'],
    hi: ['शुरुआती: निशाना डगमग', 'नौसिखिया: खाली खाने पर रुककर घेरता है', 'मध्यम: गोटियाँ पानी में गिराता है, बीच लेता है', 'विशेषज्ञ: सटीक ताक़त, बचाव भी सोचता है'],
    ar: ['مبتدئ: تصويب مرتجف', 'مبتدئ: يتوقف في خانة فارغة ليحاصر', 'متوسط: يُسقط الأقراص في الماء ويأخذ الوسط', 'خبير: قوة دقيقة ويفكر في الدفاع'],
  };
  const WHO = {
    ja: ['はじめて', 'ルールを覚えた人', '慣れた人', '強い人'], en: ['First game', 'Knows the rules', 'Regular player', 'Strong player'], zh: ['第一次玩', '刚学会规则', '熟练玩家', '强手'], 'zh-TW': ['第一次玩', '懂規則', '常玩的人', '高手'],
    ko: ['처음', '규칙을 익힌 사람', '익숙한 사람', '강한 사람'], es: ['Primera partida', 'Conoce las reglas', 'Jugador habitual', 'Jugador fuerte'], fr: ['Première partie', 'Connaît les règles', 'Joueur régulier', 'Joueur fort'],
    pt: ['Primeira partida', 'Conhece as regras', 'Jogador habitual', 'Jogador forte'], de: ['Erste Partie', 'Kennt die Regeln', 'Geübter Spieler', 'Starker Spieler'], ru: ['Первая игра', 'Знает правила', 'Постоянный игрок', 'Сильный игрок'],
    tr: ['İlk oyun', 'Kuralları biliyor', 'Düzenli oyuncu', 'Güçlü oyuncu'], id: ['Permainan pertama', 'Tahu aturannya', 'Pemain rutin', 'Pemain kuat'], hi: ['पहला खेल', 'नियम जानता है', 'नियमित खिलाड़ी', 'मज़बूत खिलाड़ी'], ar: ['أول مباراة', 'يعرف القواعد', 'لاعب معتاد', 'لاعب قوي'],
  };
  const IR = l => (window.IR_I18N && (IR_I18N[l] || IR_I18N.en)) || {};
  const irt = (l, k, o) => { let s = IR(l)[k]; if (s == null) s = (window.IR_I18N && IR_I18N.en[k]) || k; if (Array.isArray(s)) return s; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
  function levelInfo(n, lang) { const b = n <= 3 ? 0 : n <= 8 ? 1 : n <= 14 ? 2 : 3;   // (2026-12-09: Lv4 = the former Lv11, see engine.js LEVELS)
  return { name: 'Lv.' + n, desc: (LVD[lang] || LVD.en)[b], who: (WHO[lang] || WHO.en)[b] }; }
  // the events of 2026-12-09 (ユーザー「ダブルテイクアウト・ひび割れ・吹雪…2エンドは盤面選択画面でオプション形式」): names, the cards' lines
  // ({a} {b} {c}: the double takeout's bonus for 2 / 3 / 4+ discs, engine DT_BONUS) and the table's own words
  const EVX = {
    ja: { olG1: 'ガードレールあり', olG0: 'ガードレールなし', gd: 'ガードレール', gdD: '最初の10投は盤のふちに氷の柵。石は跳ね返って場外に落ちない。11投目で柵が消える', gdOff: 'ガードレールが消えました。ここから場外に落ちます', ev3: 'ダブルテイクアウト', ev4: 'ひび割れ', ev5: '吹雪', d3: '1投で相手の石を2個以上水に落とすとボーナス。2個+{a}・3個+{b}・4個以上+{c}点。的は標準と同じ', d4: 'はじいた石が止まったマスにひびが入り、3回目で穴があいて石が沈む。穴の上を滑る石も落ちる', d5: '1投ごとに強い横風が吹く。右上の風向きと強さを見て、狙いをずらそう', dt: 'ダブルテイクアウト！ {n}個落として +{p}点', broke: '氷が割れて、石が沈んだ', endDone: '第1エンド終了　黒 {b} − 白 {w}', end2: '第2エンド：白から', endN: '第{n}エンド', wind: '風', bonus: 'ボーナス', ends: '2エンド制', endsD: '15投ずつ2回。後半は先後を入れ替えて、合計点で勝負', pal: '専用背景：氷の宮殿', palD: '氷と雪の宮殿の広間で遊ぶ。オフでいつもの部屋に', olK: 'オンラインのレート戦は種目がランダム（部屋では選べます）', olNow: '今回の種目：{k}' },
    en: { olG1: 'Guard rail on', olG0: 'Guard rail off', gd: 'Guard rail', gdD: 'For the first 10 flicks a rail of ice rings the board: discs bounce back and cannot fall off. It melts away at flick 11', gdOff: 'The guard rail is gone. Discs can fall off from now on', ev3: 'Double Takeout', ev4: 'Cracking Ice', ev5: 'Blizzard', d3: 'Knock two or more of the opponent’s discs into the water with one flick for a bonus: 2 +{a}, 3 +{b}, 4 or more +{c}. The house as in Standard', d4: 'Where a flicked disc stops, the ice cracks; the third time it breaks into a hole and the disc sinks. Discs sliding over a hole fall in', d5: 'A strong side wind blows, new each flick. Read its direction and strength (top right) and aim off', dt: 'Double takeout! {n} knocked off: +{p}', broke: 'The ice broke and the disc sank', endDone: 'End 1 over — Black {b}, White {w}', end2: 'End 2: White first', endN: 'End {n}', wind: 'Wind', bonus: 'Bonus', ends: 'Two ends', endsD: '15 flicks each, twice. The order swaps for the second end; the total decides', pal: 'Own backdrop: Ice Palace', palD: 'Play in a great hall of ice and snow. Off: your usual room', olK: 'Rated online games draw the event at random (rooms let you choose)', olNow: 'This game’s event: {k}' },
    zh: { olG1: '有护栏', olG0: '无护栏', gd: '护栏', gdD: '前10投棋盘边缘有冰栏，棋子会弹回、不会掉出场外。第11投时冰栏消失', gdOff: '护栏消失了。从现在起棋子会掉出场外', ev3: '双重击落', ev4: '冰裂', ev5: '暴风雪', d3: '一投把对方2枚以上的棋子撞落水中可得奖励：2枚+{a}、3枚+{b}、4枚以上+{c}分。靶与标准相同', d4: '弹出的棋子停下的格子会出现裂纹，第3次裂成洞，棋子沉下去。滑过洞的棋子也会掉进去', d5: '每一投都会吹起强烈的侧风。看右上角的风向和风力，调整瞄准', dt: '双重击落！撞落{n}枚 +{p}分', broke: '冰面裂开，棋子沉下去了', endDone: '第1局结束　黑 {b} − 白 {w}', end2: '第2局：白方先投', endN: '第{n}局', wind: '风', bonus: '奖励', ends: '两局制', endsD: '每局各15投，共两局。后半交换先后手，以总分决胜', pal: '专属背景：冰之宫殿', palD: '在冰雪宫殿的大厅里对战。关闭则回到平常的房间', olK: '在线等级分对局的项目随机决定（房间对局可自选）', olNow: '本局项目：{k}' },
    'zh-TW': { olG1: '有護欄', olG0: '無護欄', gd: '護欄', gdD: '前10投棋盤邊緣有冰欄，棋子會彈回、不會掉出場外。第11投時冰欄消失', gdOff: '護欄消失了。從現在起棋子會掉出場外', ev3: '雙重擊落', ev4: '冰裂', ev5: '暴風雪', d3: '一投把對方2枚以上的棋子撞落水中可得獎勵：2枚+{a}、3枚+{b}、4枚以上+{c}分。靶與標準相同', d4: '彈出的棋子停下的格子會出現裂紋，第3次裂成洞，棋子沉下去。滑過洞的棋子也會掉進去', d5: '每一投都會吹起強烈的側風。看右上角的風向和風力，調整瞄準', dt: '雙重擊落！撞落{n}枚 +{p}分', broke: '冰面裂開，棋子沉下去了', endDone: '第1局結束　黑 {b} − 白 {w}', end2: '第2局：白方先投', endN: '第{n}局', wind: '風', bonus: '獎勵', ends: '兩局制', endsD: '每局各15投，共兩局。後半交換先後手，以總分決勝', pal: '專屬背景：冰之宮殿', palD: '在冰雪宮殿的大廳裡對戰。關閉則回到平常的房間', olK: '線上積分對局的項目隨機決定（房間對局可自選）', olNow: '本局項目：{k}' },
    ko: { olG1: '가드레일 있음', olG0: '가드레일 없음', gd: '가드레일', gdD: '처음 10투는 판 가장자리에 얼음 난간. 돌이 튕겨 나와 장외로 떨어지지 않아요. 11투째에 난간이 사라져요', gdOff: '가드레일이 사라졌어요. 이제부터 장외로 떨어져요', ev3: '더블 테이크아웃', ev4: '갈라지는 얼음', ev5: '눈보라', d3: '한 번에 상대 돌을 2개 이상 물에 떨어뜨리면 보너스: 2개 +{a}, 3개 +{b}, 4개 이상 +{c}점. 과녁은 표준과 같다', d4: '튕긴 돌이 멈춘 칸에 금이 가고, 세 번째에는 구멍이 나서 돌이 가라앉는다. 구멍 위를 미끄러지는 돌도 빠진다', d5: '한 투마다 강한 옆바람이 분다. 오른쪽 위의 풍향과 세기를 보고 조준을 비틀자', dt: '더블 테이크아웃! {n}개 떨어뜨려 +{p}점', broke: '얼음이 깨져 돌이 가라앉았다', endDone: '제1엔드 종료　흑 {b} − 백 {w}', end2: '제2엔드: 백부터', endN: '제{n}엔드', wind: '바람', bonus: '보너스', ends: '2엔드제', endsD: '15투씩 두 번. 후반은 선후를 바꾸고 합계 점수로 승부', pal: '전용 배경: 얼음 궁전', palD: '얼음과 눈의 궁전 홀에서 플레이. 끄면 평소의 방', olK: '온라인 레이팅전은 종목이 랜덤이에요(방에서는 고를 수 있어요)', olNow: '이번 종목: {k}' },
    es: { olG1: 'Con barandilla', olG0: 'Sin barandilla', gd: 'Barandilla', gdD: 'En los 10 primeros lanzamientos una barandilla de hielo rodea el tablero: las fichas rebotan y no caen. Se derrite en el lanzamiento 11', gdOff: 'La barandilla ya no está. Desde ahora las fichas pueden caer', ev3: 'Doble expulsión', ev4: 'Hielo quebradizo', ev5: 'Ventisca', d3: 'Echa al agua dos o más fichas rivales de un lanzamiento y ganas un bonus: 2 +{a}, 3 +{b}, 4 o más +{c}. La casa como en Estándar', d4: 'Donde se para la ficha lanzada, el hielo se agrieta; a la tercera se abre un agujero y la ficha se hunde. Las fichas que pasan por encima caen', d5: 'Sopla un fuerte viento lateral, distinto en cada lanzamiento. Mira su dirección y fuerza (arriba a la derecha) y corrige la puntería', dt: '¡Doble expulsión! {n} al agua: +{p}', broke: 'El hielo se rompió y la ficha se hundió', endDone: 'Fin de la 1.ª entrada — Negras {b}, Blancas {w}', end2: '2.ª entrada: empiezan blancas', endN: 'Entrada {n}', wind: 'Viento', bonus: 'Bonus', ends: 'Dos entradas', endsD: '15 lanzamientos cada una, dos veces. En la segunda se invierte el orden; decide el total', pal: 'Fondo propio: Palacio de hielo', palD: 'Juega en un gran salón de hielo y nieve. Desactivado: tu sala de siempre', olK: 'En las partidas puntuadas en línea la modalidad es al azar (en salas puedes elegirla)', olNow: 'Modalidad de esta partida: {k}' },
    fr: { olG1: 'Avec garde-fou', olG0: 'Sans garde-fou', gd: 'Garde-fou', gdD: 'Les 10 premiers tirs, une rambarde de glace entoure le plateau : les pions rebondissent et ne tombent pas. Elle fond au 11e tir', gdOff: 'Le garde-fou a disparu. Les pions peuvent maintenant tomber', ev3: 'Double sortie', ev4: 'Glace fissurée', ev5: 'Blizzard', d3: 'Fais tomber à l’eau deux pions adverses ou plus d’un seul tir pour un bonus : 2 +{a}, 3 +{b}, 4 ou plus +{c}. La maison comme en Standard', d4: 'Là où s’arrête le pion lancé, la glace se fissure ; la troisième fois, elle cède et le pion coule. Un pion qui glisse sur un trou y tombe', d5: 'Un fort vent latéral souffle, différent à chaque tir. Regarde sa direction et sa force (en haut à droite) et vise à côté', dt: 'Double sortie ! {n} à l’eau : +{p}', broke: 'La glace a cédé, le pion a coulé', endDone: 'Fin de la 1re manche — Noirs {b}, Blancs {w}', end2: '2e manche : les Blancs commencent', endN: 'Manche {n}', wind: 'Vent', bonus: 'Bonus', ends: 'Deux manches', endsD: '15 tirs chacun, deux fois. L’ordre s’inverse pour la seconde ; le total décide', pal: 'Décor dédié : Palais de glace', palD: 'Jouez dans une grande salle de glace et de neige. Désactivé : votre pièce habituelle', olK: 'En partie classée en ligne, l’épreuve est tirée au sort (au choix dans les salons)', olNow: 'Épreuve de cette partie : {k}' },
    pt: { olG1: 'Com grade', olG0: 'Sem grade', gd: 'Grade de proteção', gdD: 'Nos 10 primeiros lances uma grade de gelo cerca o tabuleiro: as peças quicam e não caem. Ela derrete no 11º lance', gdOff: 'A grade sumiu. Agora as peças podem cair', ev3: 'Dupla expulsão', ev4: 'Gelo rachado', ev5: 'Nevasca', d3: 'Derrube na água duas ou mais peças do rival num só lance e ganhe bônus: 2 +{a}, 3 +{b}, 4 ou mais +{c}. A casa como no Padrão', d4: 'Onde a peça lançada para, o gelo racha; na terceira vez abre um buraco e a peça afunda. Peças que deslizam sobre um buraco caem', d5: 'Sopra um forte vento lateral, novo a cada lance. Veja a direção e a força (canto superior direito) e corrija a mira', dt: 'Dupla expulsão! {n} na água: +{p}', broke: 'O gelo quebrou e a peça afundou', endDone: 'Fim do 1º end — Pretas {b}, Brancas {w}', end2: '2º end: Brancas começam', endN: 'End {n}', wind: 'Vento', bonus: 'Bônus', ends: 'Dois ends', endsD: '15 lances cada, duas vezes. A ordem se inverte no segundo; vale o total', pal: 'Cenário próprio: Palácio de gelo', palD: 'Jogue num grande salão de gelo e neve. Desligado: a sala de sempre', olK: 'Nas partidas ranqueadas online a modalidade é sorteada (nas salas você escolhe)', olNow: 'Modalidade desta partida: {k}' },
    de: { olG1: 'Mit Bande', olG0: 'Ohne Bande', gd: 'Bande', gdD: 'Die ersten 10 Schnipps umgibt eine Eisbande das Brett: Steine prallen ab und fallen nicht hinaus. Ab dem 11. Schnipp ist sie weg', gdOff: 'Die Bande ist weg. Ab jetzt können Steine hinausfallen', ev3: 'Doppel-Takeout', ev4: 'Brüchiges Eis', ev5: 'Schneesturm', d3: 'Stoß mit einem Schnipp zwei oder mehr gegnerische Steine ins Wasser für einen Bonus: 2 +{a}, 3 +{b}, 4 oder mehr +{c}. Das Haus wie bei Standard', d4: 'Wo der geschnippte Stein liegen bleibt, reißt das Eis; beim dritten Mal bricht ein Loch und der Stein versinkt. Steine, die über ein Loch gleiten, fallen hinein', d5: 'Ein starker Seitenwind weht, bei jedem Schnipp neu. Lies Richtung und Stärke (oben rechts) und halte vor', dt: 'Doppel-Takeout! {n} im Wasser: +{p}', broke: 'Das Eis brach, der Stein versank', endDone: '1. End vorbei — Schwarz {b}, Weiß {w}', end2: '2. End: Weiß beginnt', endN: '{n}. End', wind: 'Wind', bonus: 'Bonus', ends: 'Zwei Ends', endsD: 'Je 15 Schnipps, zweimal. Im zweiten wechselt die Reihenfolge; die Summe entscheidet', pal: 'Eigene Kulisse: Eispalast', palD: 'Spiele in einer großen Halle aus Eis und Schnee. Aus: dein gewohnter Raum', olK: 'In gewerteten Online-Partien wird die Disziplin ausgelost (in Räumen frei wählbar)', olNow: 'Disziplin dieser Partie: {k}' },
    ru: { olG1: 'С бортиком', olG0: 'Без бортика', gd: 'Бортик', gdD: 'Первые 10 щелчков доску окружает ледяной бортик: фишки отскакивают и не падают. На 11-м щелчке он исчезает', gdOff: 'Бортик исчез. Теперь фишки могут упасть', ev3: 'Двойной выбив', ev4: 'Треснувший лёд', ev5: 'Метель', d3: 'Сбей одним щелчком в воду две или больше фишки соперника — бонус: 2 +{a}, 3 +{b}, 4 и больше +{c}. Дом как в Стандарте', d4: 'Где остановилась брошенная фишка, лёд трескается; на третий раз проваливается лунка, и фишка тонет. Фишка, скользящая над лункой, падает в неё', d5: 'Дует сильный боковой ветер, новый на каждый щелчок. Смотри направление и силу (справа вверху) и бери поправку', dt: 'Двойной выбив! {n} в воде: +{p}', broke: 'Лёд провалился, фишка утонула', endDone: 'Конец 1-го энда — чёрные {b}, белые {w}', end2: '2-й энд: начинают белые', endN: 'Энд {n}', wind: 'Ветер', bonus: 'Бонус', ends: 'Два энда', endsD: 'По 15 щелчков, дважды. Во втором порядок меняется; решает сумма', pal: 'Свой фон: Ледяной дворец', palD: 'Игра в большом зале изо льда и снега. Выкл.: ваша обычная комната', olK: 'В рейтинговых играх по сети режим выбирается случайно (в комнатах — на выбор)', olNow: 'Режим этой партии: {k}' },
    tr: { olG1: 'Korkuluklu', olG0: 'Korkuluksuz', gd: 'Korkuluk', gdD: 'İlk 10 atışta tahtanın kenarında buzdan korkuluk olur: taşlar seker, dışarı düşmez. 11. atışta kaybolur', gdOff: 'Korkuluk kalktı. Artık taşlar dışarı düşebilir', ev3: 'Çift atış', ev4: 'Çatlayan buz', ev5: 'Tipi', d3: 'Tek atışta rakibin iki veya daha fazla taşını suya düşür, bonus kazan: 2 +{a}, 3 +{b}, 4 ve üstü +{c}. Ev Standart’taki gibi', d4: 'Atılan taşın durduğu yerde buz çatlar; üçüncüsünde delik açılır ve taş batar. Deliğin üstünden kayan taş da düşer', d5: 'Her atışta değişen güçlü bir yan rüzgâr eser. Yönüne ve gücüne (sağ üst) bakıp nişanı kaydır', dt: 'Çift atış! {n} taş suda: +{p}', broke: 'Buz kırıldı, taş battı', endDone: '1. end bitti — Siyah {b}, Beyaz {w}', end2: '2. end: Beyaz başlar', endN: '{n}. end', wind: 'Rüzgâr', bonus: 'Bonus', ends: 'İki end', endsD: 'Her biri 15 atış, iki kez. İkincide sıra değişir; toplam puan kazanır', pal: 'Özel arka plan: Buz Sarayı', palD: 'Buz ve kardan büyük bir salonda oyna. Kapalı: her zamanki oda', olK: 'Puanlı çevrimiçi oyunlarda mod rastgele seçilir (odalarda seçebilirsin)', olNow: 'Bu oyunun modu: {k}' },
    id: { olG1: 'Dengan pagar', olG0: 'Tanpa pagar', gd: 'Pagar pengaman', gdD: 'Selama 10 sentilan pertama pagar es mengelilingi papan: keping memantul dan tidak jatuh. Pagar hilang di sentilan ke-11', gdOff: 'Pagar pengaman hilang. Mulai sekarang keping bisa jatuh', ev3: 'Double Takeout', ev4: 'Es retak', ev5: 'Badai salju', d3: 'Jatuhkan dua keping lawan atau lebih ke air dalam satu sentilan untuk bonus: 2 +{a}, 3 +{b}, 4 atau lebih +{c}. Rumah sama seperti Standar', d4: 'Di tempat keping yang disentil berhenti, es retak; ketiga kalinya jadi lubang dan keping tenggelam. Keping yang meluncur di atas lubang ikut jatuh', d5: 'Angin samping yang kencang bertiup, berganti tiap sentilan. Lihat arah dan kekuatannya (kanan atas) lalu geser bidikan', dt: 'Double takeout! {n} jatuh: +{p}', broke: 'Es pecah dan keping tenggelam', endDone: 'End 1 selesai — Hitam {b}, Putih {w}', end2: 'End 2: Putih duluan', endN: 'End {n}', wind: 'Angin', bonus: 'Bonus', ends: 'Dua end', endsD: 'Masing-masing 15 sentilan, dua kali. Urutan bertukar di end kedua; total menentukan', pal: 'Latar khusus: Istana Es', palD: 'Main di aula besar dari es dan salju. Mati: ruangan biasa', olK: 'Di laga berperingkat daring, mode dipilih acak (di ruang bisa dipilih)', olNow: 'Mode permainan ini: {k}' },
    hi: { olG1: 'रेलिंग के साथ', olG0: 'बिना रेलिंग', gd: 'रेलिंग', gdD: 'पहली 10 चालों तक बोर्ड के किनारे बर्फ़ की रेलिंग: गोटियाँ टकराकर लौटती हैं, बाहर नहीं गिरतीं। 11वीं चाल पर रेलिंग गायब', gdOff: 'रेलिंग हट गई। अब गोटियाँ बाहर गिर सकती हैं', ev3: 'डबल टेकआउट', ev4: 'चटकती बर्फ़', ev5: 'बर्फ़ीला तूफ़ान', d3: 'एक चाल में विरोधी की दो या ज़्यादा गोटियाँ पानी में गिराओ तो बोनस: 2 पर +{a}, 3 पर +{b}, 4 या ज़्यादा पर +{c}। हाउस मानक जैसा', d4: 'जहाँ फेंकी गई गोटी रुकती है वहाँ बर्फ़ चटकती है; तीसरी बार छेद बन जाता है और गोटी डूब जाती है। छेद के ऊपर से फिसलती गोटी भी गिरती है', d5: 'हर चाल पर नई तेज़ बग़ली हवा चलती है। ऊपर दाईं ओर दिशा और ज़ोर देखकर निशाना बदलो', dt: 'डबल टेकआउट! {n} गिराईं: +{p}', broke: 'बर्फ़ टूटी और गोटी डूब गई', endDone: 'पहला एंड ख़त्म — काला {b}, सफ़ेद {w}', end2: 'दूसरा एंड: सफ़ेद पहले', endN: 'एंड {n}', wind: 'हवा', bonus: 'बोनस', ends: 'दो एंड', endsD: 'हर एंड में 15-15 चालें, दो बार। दूसरे में क्रम बदलता है; कुल अंक जीतते हैं', pal: 'खास पृष्ठभूमि: बर्फ़ का महल', palD: 'बर्फ़ और हिम के महल के बड़े हॉल में खेलें। बंद: आपका सामान्य कमरा', olK: 'ऑनलाइन रेटेड खेल में मोड यादृच्छिक चुना जाता है (रूम में आप चुन सकते हैं)', olNow: 'इस खेल का मोड: {k}' },
    ar: { olG1: 'مع الحاجز', olG0: 'بلا حاجز', gd: 'حاجز الحماية', gdD: 'في أول 10 نقرات يحيط باللوحة حاجز من الجليد: ترتد الأقراص ولا تسقط. يختفي عند النقرة 11', gdOff: 'اختفى حاجز الحماية. من الآن يمكن أن تسقط الأقراص', ev3: 'إخراج مزدوج', ev4: 'جليد متشقق', ev5: 'عاصفة ثلجية', d3: 'أسقط قرصين أو أكثر للخصم في الماء بنقرة واحدة لتحصل على مكافأة: 2 ‎+{a}، 3 ‎+{b}، 4 أو أكثر ‎+{c}. البيت كما في القياسي', d4: 'حيث يتوقف القرص المنقور يتشقق الجليد؛ وفي المرة الثالثة ينفتح ثقب ويغرق القرص. القرص الذي ينزلق فوق ثقب يسقط فيه', d5: 'تهب ريح جانبية قوية تتغير مع كل نقرة. انظر اتجاهها وقوتها (أعلى اليمين) وعدّل التصويب', dt: 'إخراج مزدوج! {n} في الماء: ‎+{p}', broke: 'انكسر الجليد وغرق القرص', endDone: 'انتهى الشوط 1 — الأسود {b}، الأبيض {w}', end2: 'الشوط 2: يبدأ الأبيض', endN: 'الشوط {n}', wind: 'الريح', bonus: 'مكافأة', ends: 'شوطان', endsD: '15 نقرة لكل منهما مرتين. ينقلب الترتيب في الشوط الثاني؛ والمجموع يحسم', pal: 'خلفية خاصة: قصر الجليد', palD: 'العب في قاعة كبيرة من الجليد والثلج. عند الإيقاف: غرفتك المعتادة', olK: 'في المباريات المصنّفة عبر الإنترنت يُختار النمط عشوائيًا (ويمكنك اختياره في الغرف)', olNow: 'نمط هذه المباراة: {k}' },
  };
  // the gear box's row for the flip sound (パターン1 = the chime, パターン2 = the PV's bell)
  const FSND = { ja: ['裏返す音', 'パターン'], en: ['Flip sound', 'Pattern '], zh: ['翻面音效', '模式'], 'zh-TW': ['翻面音效', '模式'], ko: ['뒤집기 소리', '패턴 '],
    es: ['Sonido al voltear', 'Patrón '], fr: ['Son du retournement', 'Motif '], pt: ['Som ao virar', 'Padrão '], de: ['Umdreh-Klang', 'Muster '], ru: ['Звук переворота', 'Вариант '],
    tr: ['Çevirme sesi', 'Desen '], id: ['Suara membalik', 'Pola '], hi: ['पलटने की ध्वनि', 'पैटर्न '], ar: ['صوت القلب', 'النمط '] };
  const evx = (l, k, o) => { let v = (EVX[l] || EVX.en)[k]; if (v == null) v = EVX.en[k]; if (o) for (const q in o) v = v.split('{' + q + '}').join(o[q]); return v; };
  const dtArgs = () => { const B = (window.ICE && ICE.DT_BONUS) || [0, 0, 5, 10, 15]; return { a: B[2], b: B[3], c: B[Math.min(4, B.length - 1)] }; };
  // 特別な石 (種目 6, engine ev 'sp'; 2026-12-09 ユーザー「重い石・氷の石・爆ぜる石・磁石の石・影の石が良いです」): the names, the lines
  const SPX = {
    ja: { ev6: '特別な石', d6: '1人2回まで、はじく前に特別な石を選べる。重い石・氷の石・爆ぜる石・磁石の石・影の石。的は標準と同じ', sel: '特別な石', no: 'ふつう', left: 'のこり{n}', heavy: '重い石', ice: '氷の石', burst: '爆ぜる石', mag: '磁石の石', ghost: '影の石', dheavy: '3倍重い。並んだ石もまとめて押しのけ、自分はあまり曲がらない', dice: '止まったマスで凍りつく。以後3投のあいだ動かず、裏返りもしない', dburst: '止まったとき爆ぜて、まわりの8マスの石を外へ1マスずつ押し出す', dmag: '止まったとき、まわりの自分の色の石を1マス引き寄せる', dghost: '滑っている間は石をすり抜ける。止まった所で石になり、下にある石は押しのける', used: '{c}の{k}！' },
    en: { ev6: 'Special Stones', d6: 'Twice a game each, pick a special stone before you flick: Heavy, Ice, Burst, Magnet or Shadow. The house as in Standard', sel: 'Special stone', no: 'Normal', left: '{n} left', heavy: 'Heavy', ice: 'Ice', burst: 'Burst', mag: 'Magnet', ghost: 'Shadow', dheavy: 'Three times as heavy: shoves a whole row aside and hardly turns', dice: 'Freezes where it stops: for the next 3 flicks it cannot be moved or flipped', dburst: 'Bursts when it stops, pushing the discs in the 8 cells around it one cell outward', dmag: 'When it stops, pulls your own discs around it one cell closer', dghost: 'Passes through every disc while it slides; becomes a disc where it stops, shoving aside any disc beneath it', used: '{c}: {k}!' },
    zh: { ev6: '特殊石', d6: '每人2次，弹出前可选特殊石：重石、冰石、爆石、磁石、影石。靶与标准相同', sel: '特殊石', no: '普通', left: '剩{n}', heavy: '重石', ice: '冰石', burst: '爆石', mag: '磁石', ghost: '影石', dheavy: '重3倍：连成一排的子也能一起推开，自己几乎不偏', dice: '停下的格子里冻住：之后3投内不会移动，也不会被翻', dburst: '停下时爆开，把周围8格的子各向外推1格', dmag: '停下时把周围自己颜色的子拉近1格', dghost: '滑行时穿过所有棋子；停下的地方变成棋子，下面的子会被挤开', used: '{c}的{k}！' },
    'zh-TW': { ev6: '特殊石', d6: '每人2次，彈出前可選特殊石：重石、冰石、爆石、磁石、影石。靶與標準相同', sel: '特殊石', no: '普通', left: '剩{n}', heavy: '重石', ice: '冰石', burst: '爆石', mag: '磁石', ghost: '影石', dheavy: '重3倍：連成一排的子也能一起推開，自己幾乎不偏', dice: '停下的格子裡凍住：之後3投內不會移動，也不會被翻', dburst: '停下時爆開，把周圍8格的子各向外推1格', dmag: '停下時把周圍自己顏色的子拉近1格', dghost: '滑行時穿過所有棋子；停下的地方變成棋子，下面的子會被擠開', used: '{c}的{k}！' },
    ko: { ev6: '특별한 돌', d6: '한 사람당 2번, 튕기기 전에 특별한 돌을 고를 수 있어요: 무거운 돌·얼음 돌·터지는 돌·자석 돌·그림자 돌. 하우스는 표준과 같음', sel: '특별한 돌', no: '보통', left: '남은 {n}', heavy: '무거운 돌', ice: '얼음 돌', burst: '터지는 돌', mag: '자석 돌', ghost: '그림자 돌', dheavy: '3배 무거움. 줄지은 돌도 한꺼번에 밀어내고 잘 휘지 않음', dice: '멈춘 칸에서 얼어붙음. 이후 3번 튕기는 동안 움직이지도, 뒤집히지도 않음', dburst: '멈추면 터져서 주변 8칸의 돌을 바깥으로 1칸씩 밀어냄', dmag: '멈추면 주변의 내 색 돌을 1칸 끌어당김', dghost: '미끄러지는 동안 돌을 통과하고, 멈춘 곳에서 돌이 됨. 아래에 있던 돌은 밀어냄', used: '{c}의 {k}!' },
    es: { ev6: 'Piedras especiales', d6: 'Dos veces por partida, elige una piedra especial antes de lanzar: Pesada, Hielo, Explosiva, Imán o Sombra. La casa como en Estándar', sel: 'Piedra especial', no: 'Normal', left: 'quedan {n}', heavy: 'Pesada', ice: 'Hielo', burst: 'Explosiva', mag: 'Imán', ghost: 'Sombra', dheavy: 'Tres veces más pesada: aparta una fila entera y apenas se desvía', dice: 'Se congela donde se para: durante los 3 lanzamientos siguientes no se mueve ni se voltea', dburst: 'Al detenerse estalla y empuja hacia fuera una casilla las fichas de las 8 casillas de alrededor', dmag: 'Al detenerse atrae una casilla tus propias fichas de alrededor', dghost: 'Atraviesa las fichas mientras se desliza; donde se para se vuelve ficha y aparta la que hubiera debajo', used: '¡{c}: {k}!' },
    fr: { ev6: 'Pierres spéciales', d6: 'Deux fois par partie, choisis une pierre spéciale avant de lancer : Lourde, Glace, Explosive, Aimant ou Ombre. La maison comme en Standard', sel: 'Pierre spéciale', no: 'Normale', left: 'reste {n}', heavy: 'Lourde', ice: 'Glace', burst: 'Explosive', mag: 'Aimant', ghost: 'Ombre', dheavy: 'Trois fois plus lourde : pousse toute une rangée et dévie à peine', dice: 'Gèle là où elle s’arrête : pendant les 3 lancers suivants, elle ne bouge plus et ne se retourne pas', dburst: 'À l’arrêt, elle éclate et repousse d’une case vers l’extérieur les pions des 8 cases autour', dmag: 'À l’arrêt, elle attire d’une case tes propres pions autour', dghost: 'Traverse les pions en glissant ; redevient pion là où elle s’arrête et écarte celui qui serait dessous', used: '{c} : {k} !' },
    pt: { ev6: 'Pedras especiais', d6: 'Duas vezes por partida, escolha uma pedra especial antes de lançar: Pesada, Gelo, Explosiva, Ímã ou Sombra. A casa como no Padrão', sel: 'Pedra especial', no: 'Normal', left: 'restam {n}', heavy: 'Pesada', ice: 'Gelo', burst: 'Explosiva', mag: 'Ímã', ghost: 'Sombra', dheavy: 'Três vezes mais pesada: empurra uma fileira inteira e quase não desvia', dice: 'Congela onde parar: nos 3 lançamentos seguintes não se move nem vira', dburst: 'Ao parar, explode e empurra uma casa para fora as peças das 8 casas em volta', dmag: 'Ao parar, puxa uma casa para perto as suas próprias peças em volta', dghost: 'Atravessa as peças enquanto desliza; vira peça onde parar e afasta a que estiver embaixo', used: '{c}: {k}!' },
    de: { ev6: 'Spezialsteine', d6: 'Zweimal pro Partie vor dem Schnippen einen Spezialstein wählen: Schwer, Eis, Explosiv, Magnet oder Schatten. Das Haus wie bei Standard', sel: 'Spezialstein', no: 'Normal', left: 'noch {n}', heavy: 'Schwer', ice: 'Eis', burst: 'Explosiv', mag: 'Magnet', ghost: 'Schatten', dheavy: 'Dreimal so schwer: schiebt eine ganze Reihe weg und weicht kaum ab', dice: 'Friert dort fest, wo er hält: die nächsten 3 Schnipser lang bewegt er sich nicht und wird nicht umgedreht', dburst: 'Platzt beim Anhalten und schiebt die Steine der 8 Felder ringsum je ein Feld nach außen', dmag: 'Zieht beim Anhalten deine eigenen Steine ringsum ein Feld näher heran', dghost: 'Gleitet durch alle Steine hindurch; wo er hält, wird er zum Stein und schiebt einen Stein darunter beiseite', used: '{c}: {k}!' },
    ru: { ev6: 'Особые камни', d6: 'Дважды за партию перед броском можно выбрать особый камень: тяжёлый, ледяной, взрывной, магнит или тень. Дом как в стандарте', sel: 'Особый камень', no: 'Обычный', left: 'осталось {n}', heavy: 'Тяжёлый', ice: 'Ледяной', burst: 'Взрывной', mag: 'Магнит', ghost: 'Тень', dheavy: 'Втрое тяжелее: сдвигает целый ряд и почти не отклоняется', dice: 'Вмерзает там, где остановился: следующие 3 броска его не сдвинуть и не перевернуть', dburst: 'Остановившись, взрывается и отталкивает фишки с 8 клеток вокруг на клетку наружу', dmag: 'Остановившись, притягивает ваши фишки вокруг на клетку ближе', dghost: 'Проходит сквозь фишки, пока скользит; где остановится — там станет фишкой и отодвинет фишку под собой', used: '{c}: {k}!' },
    tr: { ev6: 'Özel taşlar', d6: 'Oyun başına iki kez, atmadan önce özel bir taş seç: Ağır, Buz, Patlayan, Mıknatıs veya Gölge. Ev Standart’taki gibi', sel: 'Özel taş', no: 'Normal', left: '{n} kaldı', heavy: 'Ağır', ice: 'Buz', burst: 'Patlayan', mag: 'Mıknatıs', ghost: 'Gölge', dheavy: 'Üç kat ağır: bütün bir sırayı iter, neredeyse sapmaz', dice: 'Durduğu karede donar: sonraki 3 atış boyunca ne kayar ne de çevrilir', dburst: 'Durunca patlar, çevresindeki 8 karedeki taşları birer kare dışarı iter', dmag: 'Durunca çevresindeki kendi taşlarını bir kare yaklaştırır', dghost: 'Kayarken taşların içinden geçer; durduğu yerde taşa dönüşür, altındaki taşı kenara iter', used: '{c}: {k}!' },
    id: { ev6: 'Batu spesial', d6: 'Dua kali per permainan, pilih batu spesial sebelum menyentil: Berat, Es, Meledak, Magnet, atau Bayangan. Rumah sama seperti Standar', sel: 'Batu spesial', no: 'Biasa', left: 'sisa {n}', heavy: 'Berat', ice: 'Es', burst: 'Meledak', mag: 'Magnet', ghost: 'Bayangan', dheavy: 'Tiga kali lebih berat: mendorong satu deretan sekaligus dan hampir tak berbelok', dice: 'Membeku di kotak tempat berhenti: selama 3 sentilan berikutnya tak bisa bergeser maupun dibalik', dburst: 'Saat berhenti, meledak dan mendorong keping di 8 kotak sekitarnya satu kotak ke luar', dmag: 'Saat berhenti, menarik keping warnamu sendiri di sekitarnya satu kotak lebih dekat', dghost: 'Menembus semua keping selama meluncur; menjadi keping di tempat berhenti dan menyingkirkan keping di bawahnya', used: '{c}: {k}!' },
    hi: { ev6: 'ख़ास पत्थर', d6: 'हर खिलाड़ी खेल में दो बार, फ़्लिक से पहले ख़ास पत्थर चुन सकता है: भारी, बर्फ़, फटने वाला, चुंबक या छाया। हाउस स्टैंडर्ड जैसा', sel: 'ख़ास पत्थर', no: 'साधारण', left: '{n} बचे', heavy: 'भारी', ice: 'बर्फ़', burst: 'फटने वाला', mag: 'चुंबक', ghost: 'छाया', dheavy: 'तीन गुना भारी: पूरी कतार को धकेल देता है और मुश्किल से मुड़ता है', dice: 'जहाँ रुके वहीं जम जाता है: अगले 3 फ़्लिक तक न हिलता है, न पलटता है', dburst: 'रुकते ही फटता है और आसपास के 8 खानों की गोटियों को एक-एक खाना बाहर धकेलता है', dmag: 'रुकते ही आसपास की आपकी अपनी गोटियों को एक खाना पास खींच लेता है', dghost: 'फिसलते समय गोटियों के आर-पार जाता है; जहाँ रुके वहाँ गोटी बन जाता है और नीचे की गोटी को हटा देता है', used: '{c}: {k}!' },
    ar: { ev6: 'أحجار خاصة', d6: 'مرتين في المباراة لكل لاعب، اختر حجرًا خاصًا قبل النقر: ثقيل، جليد، متفجر، مغناطيس أو ظل. البيت كما في القياسي', sel: 'حجر خاص', no: 'عادي', left: 'تبقّى {n}', heavy: 'ثقيل', ice: 'جليد', burst: 'متفجر', mag: 'مغناطيس', ghost: 'ظل', dheavy: 'أثقل بثلاث مرات: يزيح صفًا كاملًا ولا يكاد ينحرف', dice: 'يتجمّد حيث يتوقف: لا يتحرك ولا يُقلب طوال النقرات الثلاث التالية', dburst: 'حين يتوقف ينفجر ويدفع أقراص الخانات الثماني حوله خانةً إلى الخارج', dmag: 'حين يتوقف يجذب أقراصك أنت من حوله خانةً أقرب', dghost: 'يعبر الأقراص وهو ينزلق، ويصير قرصًا حيث يتوقف ويزيح أي قرص تحته', used: '{c}: {k}!' },
  };
  const spx = (l, k, o) => { let v = (SPX[l] || SPX.en)[k]; if (v == null) v = SPX.en[k]; if (o) for (const q in o) v = v.split('{' + q + '}').join(o[q]); return v; };
  const SP_COL = { heavy: '#5d6678', ice: '#5fc3f2', burst: '#ff7a2f', mag: '#e0453f', ghost: '#9a7cf0' };
  // 陣取り (種目 7, 2026-12-09): its name and card line ({p}: a quarter's points, engine ZONE_P)
  const ZNX = {
    ja: { ev7: '陣取り', d7: '盤を4つの区画に分け、終局時に各区画で石の多いほうに+{p}点（同数はなし）。的は標準と同じ' },
    en: { ev7: 'Territories', d7: 'The board is split into four quarters; at the end, whoever has more discs in a quarter scores +{p} (a tie: no one). The house as in Standard' },
    zh: { ev7: '占地', d7: '棋盘分为4个区域，终局时各区域棋子多的一方+{p}分（同数无人得分）。靶与标准相同' },
    'zh-TW': { ev7: '佔地', d7: '棋盤分為4個區域，終局時各區域棋子多的一方+{p}分（同數無人得分）。靶與標準相同' },
    ko: { ev7: '땅따먹기', d7: '판을 4구역으로 나누고, 끝날 때 각 구역에서 돌이 더 많은 쪽이 +{p}점(같으면 없음). 하우스는 표준과 같음' },
    es: { ev7: 'Territorios', d7: 'El tablero se divide en cuatro cuadrantes; al final, quien tenga más fichas en cada uno suma +{p} (empate: nadie). La casa como en Estándar' },
    fr: { ev7: 'Territoires', d7: 'Le plateau est divisé en quatre quarts ; à la fin, celui qui a le plus de pions dans un quart marque +{p} (égalité : personne). La maison comme en Standard' },
    pt: { ev7: 'Territórios', d7: 'O tabuleiro é dividido em quatro quadrantes; no fim, quem tiver mais peças em cada um ganha +{p} (empate: ninguém). A casa como no Padrão' },
    de: { ev7: 'Reviere', d7: 'Das Brett ist in vier Viertel geteilt; am Ende bekommt, wer in einem Viertel mehr Steine hat, +{p} (Gleichstand: niemand). Das Haus wie bei Standard' },
    ru: { ev7: 'Территории', d7: 'Поле поделено на четыре четверти; в конце тот, у кого в четверти больше фишек, получает +{p} (поровну — никто). Дом как в стандарте' },
    tr: { ev7: 'Bölge kapmaca', d7: 'Tahta dört çeyreğe bölünür; sonunda bir çeyrekte daha çok taşı olan +{p} alır (eşitlikte kimse). Ev Standart’taki gibi' },
    id: { ev7: 'Wilayah', d7: 'Papan dibagi empat kuadran; di akhir, yang kepingnya lebih banyak di tiap kuadran mendapat +{p} (seri: tidak ada). Rumah sama seperti Standar' },
    hi: { ev7: 'इलाक़ा', d7: 'बोर्ड चार हिस्सों में बँटा है; अंत में हर हिस्से में जिसकी गोटियाँ ज़्यादा हों उसे +{p} (बराबरी पर किसी को नहीं)। हाउस मानक जैसा' },
    ar: { ev7: 'الأقاليم', d7: 'تُقسَم الرقعة إلى أربعة أرباع؛ وفي النهاية يحصل صاحب الأقراص الأكثر في كل ربع على ‎+{p} (التعادل: لا أحد). البيت كما في القياسي' },
  };
  const znx = (l, k) => ((ZNX[l] || ZNX.en)[k] || ZNX.en[k]).split('{p}').join(String((window.ICE && window.ICE.ZONE_P) || 5));
  const EV_OF = ['', '', '', 'dt', 'crack', 'wind', 'sp', 'zone'];   // 種目 (size) → the engine's event
  const SIZES = [0, 1, 6, 3, 2, 7, 5, 4];   // (the 種目 sheet's order, 4×2 — 2026-12-09 ユーザー「標準、氷河、特別な石、ダブル／PRO、陣取り、吹雪、ひび割れ」; the numbers stay the saved ids)
  // 種目 (2026-12-09 ユーザー「追加ルール→種目、なし→標準、壁あり→氷河の壁」): the size value 0 / 1 is the event
  // (2026-12-09 ユーザー「青い円がないとカーリングっぽくないので、標準：3-2-1、PRO：2-1-1」): 2 → PRO, the house 2-1-1
  const sizeName = (z, l) => z === 7 ? znx(l, 'ev7') : z === 6 ? spx(l, 'ev6') : z >= 3 && z <= 5 ? evx(l, 'ev' + z) : (TXT[l] || TXT.en)[z === 1 ? 'ev1' : z === 2 ? 'ev2' : 'ev0'];
  const sizeLabel = l => irt(l, 'ng.rules');
  // the 種目 cards (2026-12-09 ユーザー「種目に説明も入れる（画像も）」): a picture of each event's board (atlas/img/kind/icereversi-<z>.webp,
  // the 3D board seen from the default camera) and a line on what it changes
  const EVD = {
    ja: ['基本のルール。的は赤い円3点・青い円2点・ほか1点。盤の外へ出た石は水に落ちる', '盤のまわりに氷の壁。石は壁で跳ね返り、四隅の穴にだけ落ちる。的は標準と同じ', '的は中心の赤い円だけ2点、ほか1点。最後の一投の逆転が起きにくく、先手と後手がほぼ五分の競技向けルール'],
    en: ['The basic rules. The house: red circle 3, blue circle 2, the rest 1. A disc that leaves the ice falls into the water', 'A wall of ice round the board: discs bounce off it and fall only into the four corner holes. The house as in Standard', 'Only the red circle scores more: 2, the rest 1. The last flick swings less, so first and second are nearly even — the rules for serious play'],
    zh: ['基本规则。靶：红圈3分、蓝圈2分、其余1分。离开冰面的棋子落入水中', '棋盘四周有冰墙。棋子会被墙弹回，只会掉进四角的洞里。靶与标准相同', '只有中心红圈2分，其余1分。最后一投难以逆转，先后手几乎五五开的竞技规则'],
    'zh-TW': ['基本規則。靶：紅圈3分、藍圈2分、其餘1分。離開冰面的棋子落入水中', '棋盤四周有冰牆。棋子會被牆彈回，只會掉進四角的洞裡。靶與標準相同', '只有中心紅圈2分，其餘1分。最後一投難以逆轉，先後手幾乎五五開的競技規則'],
    ko: ['기본 규칙. 과녁은 빨간 원 3점·파란 원 2점·나머지 1점. 얼음 밖으로 나간 돌은 물에 빠진다', '판 둘레에 얼음 벽. 돌은 벽에 튕기고 네 귀퉁이 구멍에만 빠진다. 과녁은 표준과 같다', '과녁은 가운데 빨간 원만 2점, 나머지 1점. 마지막 한 투의 역전이 적어 선수와 후수가 거의 반반인 경기용 규칙'],
    es: ['Las reglas básicas. La casa: círculo rojo 3, azul 2, el resto 1. La ficha que sale del hielo cae al agua', 'Un muro de hielo rodea el tablero: las fichas rebotan y solo caen en los cuatro agujeros de las esquinas. La casa como en Estándar', 'Solo el círculo rojo vale más: 2, el resto 1. El último lanzamiento cambia menos y salir primero o segundo queda casi parejo: reglas de competición'],
    fr: ['Les règles de base. La maison : cercle rouge 3, bleu 2, le reste 1. Un pion qui quitte la glace tombe à l’eau', 'Un mur de glace autour du plateau : les pions rebondissent et ne tombent que dans les quatre trous des coins. La maison comme en Standard', 'Seul le cercle rouge rapporte plus : 2, le reste 1. Le dernier lancer bascule moins la partie, premier et second sont presque à égalité : les règles de compétition'],
    pt: ['As regras básicas. A casa: círculo vermelho 3, azul 2, o resto 1. A peça que sai do gelo cai na água', 'Um muro de gelo em volta do tabuleiro: as peças ricocheteiam e só caem nos quatro buracos dos cantos. A casa como no Padrão', 'Só o círculo vermelho vale mais: 2, o resto 1. O último lance vira menos o jogo e quem começa ou responde fica quase empatado: regras de competição'],
    de: ['Die Grundregeln. Das Haus: roter Kreis 3, blauer 2, sonst 1. Ein Stein, der das Eis verlässt, fällt ins Wasser', 'Eine Eiswand ums Brett: Steine prallen ab und fallen nur in die vier Ecklöcher. Das Haus wie bei Standard', 'Nur der rote Kreis zählt mehr: 2, sonst 1. Der letzte Schnipp kippt weniger, Anzug und Nachzug sind fast gleich – die Regeln für ernsthaftes Spiel'],
    ru: ['Основные правила. Дом: красный круг 3, синий 2, остальное 1. Фишка, покинувшая лёд, падает в воду', 'Вокруг доски ледяная стенка: фишки отскакивают и падают только в четыре угловые лунки. Дом как в Стандарте', 'Дороже только красный круг: 2, остальное 1. Последний щелчок меньше решает исход, первый и второй почти равны — правила для серьёзной игры'],
    tr: ['Temel kurallar. Ev: kırmızı daire 3, mavi 2, gerisi 1. Buzdan çıkan taş suya düşer', 'Tahtanın çevresinde buz duvar: taşlar seker ve yalnızca dört köşe deliğine düşer. Ev Standart’taki gibi', 'Yalnızca kırmızı daire fazla: 2, gerisi 1. Son atış oyunu daha az çevirir, ilk ve ikinci oyuncu neredeyse eşit: ciddi oyun kuralları'],
    id: ['Aturan dasar. Rumah: lingkaran merah 3, biru 2, sisanya 1. Keping yang keluar dari es jatuh ke air', 'Dinding es mengelilingi papan: keping memantul dan hanya jatuh ke empat lubang sudut. Rumah sama seperti Standar', 'Hanya lingkaran merah yang lebih: 2, sisanya 1. Sentilan terakhir lebih jarang membalikkan, giliran pertama dan kedua hampir seimbang: aturan kompetisi'],
    hi: ['बुनियादी नियम। हाउस: लाल घेरा 3, नीला 2, बाक़ी 1। बर्फ़ से बाहर गई गोटी पानी में गिरती है', 'बोर्ड के चारों ओर बर्फ़ की दीवार: गोटियाँ टकराकर लौटती हैं और सिर्फ़ चार कोनों के छेदों में गिरती हैं। हाउस मानक जैसा', 'सिर्फ़ लाल घेरा ज़्यादा: 2, बाक़ी 1। आख़िरी चाल कम पलटती है, पहला और दूसरा खिलाड़ी लगभग बराबर: प्रतियोगिता के नियम'],
    ar: ['القواعد الأساسية. البيت: الدائرة الحمراء 3، الزرقاء 2، والباقي 1. القرص الذي يغادر الجليد يسقط في الماء', 'جدار من الجليد حول اللوح: ترتد الأقراص ولا تسقط إلا في الثقوب الأربعة في الزوايا. البيت كما في القياسي', 'الدائرة الحمراء وحدها أعلى: 2، والباقي 1. النقرة الأخيرة تقلب اللعب أقل، فيتقارب الأول والثاني: قواعد المنافسة'],
  };
  const optInfo = (sid, v, l) => sid === 'bvSize' ? { sub: +v === 7 ? znx(l, 'd7') : +v === 6 ? spx(l, 'd6') : +v >= 3 && +v <= 5 ? evx(l, 'd' + v, +v === 3 ? dtArgs() : null) : (EVD[l] || EVD.en)[+v === 1 ? 1 : +v === 2 ? 2 : 0] } : null;
  const kindArt = (sid, v) => sid === 'bvSize' ? `<img src="img/kind/icereversi-${Math.max(0, Math.min(7, +v || 0))}.webp?v=4" alt="" class="kimg">` : '';
  const mousey = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };

  /* ---------- the sounds (the 2D page's, on the portal's audio context; off with the portal's 効果音 switch) ---------- */
  const SND = (() => {
    let noise = null, sl = null;
    const ac = () => { try { if (localStorage.getItem('atlas-sfx') === '0') return null; } catch (e) {} try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); if (!noise) { const n = C.sampleRate; noise = C.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } return C; } catch (e) { return null; } };
    function burst(f, q, g, dur, type) { const c = ac(); if (!c) return; const s = c.createBufferSource(); s.buffer = noise; const bp = c.createBiquadFilter(); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const gn = c.createGain(), t0 = c.currentTime; gn.gain.setValueAtTime(g, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(bp); bp.connect(gn); gn.connect(c.destination); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02); }
    let echo = null;
    function chime(f, g, dur) {
      const c = ac(); if (!c) return; const t0 = c.currentTime;
      if (!echo || echo.c !== c) { const dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = .13; fb.gain.value = .32; wet.gain.value = .35; lp.type = 'lowpass'; lp.frequency.value = 3800; dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(c.destination); echo = { c, dl }; }
      const out = c.createGain(); out.gain.setValueAtTime(.0001, t0); out.gain.exponentialRampToValueAtTime(g, t0 + .005); out.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      out.connect(c.destination); out.connect(echo.dl);
      [[1, 1, 1], [2.005, .32, .55], [3.01, .12, .35], [4.17, .05, .25]].forEach(([m, a, dk]) => { const o = c.createOscillator(), gg = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; gg.gain.setValueAtTime(a, t0); gg.gain.exponentialRampToValueAtTime(.0001, t0 + dur * dk); o.connect(gg); gg.connect(out); o.start(t0); o.stop(t0 + dur + .05); });
    }
    // the PV's sounds (2026-12-10): a large icy hall (a convolution reverb of 2.4 s, made once per audio context) and a small FM bell —
    // a carrier with a modulator at 3.51× (index 2.2, falling away), partials at 2.76× and 5.4×; notes in B♭ minor pentatonic from B♭4
    let hallN = null, startBuf = null, startSrc = null, startG = null, bgm = null, bgmH = null;
    const away = () => document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
    function hall(c) {
      if (hallN && hallN.c === c) return hallN.n;
      const sr = c.sampleRate, n = Math.floor(sr * 3.2), ir = c.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = Math.floor(sr * .02); i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / sr / .75); }
      const cv = c.createConvolver(); cv.buffer = ir; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 250; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
      const wet = c.createGain(); wet.gain.value = .45; cv.connect(hp); hp.connect(lp); lp.connect(wet); wet.connect(c.destination);
      hallN = { c, n: cv }; return cv;
    }
    const bNote = k => 466.16 * 2 ** (Math.floor(k / 5) + [0, 3, 5, 7, 10][k % 5] / 12);
    // (tau: the bell's decay, as the PV's: e^(-t/tau) — .55 s there; the modulation and the partials stretch with it)
    function fmBell(c, t, f, g, tau, pan, send) {
      const k = tau / .55, end = t + tau * 8;
      const bg = c.createGain(); bg.gain.value = g; const H = hall(c), sg = c.createGain(); sg.gain.value = send;
      const P = c.createStereoPanner ? c.createStereoPanner() : null;
      if (P) { P.pan.value = pan || 0; bg.connect(P); P.connect(c.destination); P.connect(sg); } else { bg.connect(c.destination); bg.connect(sg); }
      sg.connect(H);
      const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), ce = c.createGain();
      car.frequency.value = f; mod.frequency.value = f * 3.51;
      mg.gain.setValueAtTime(2.2 * f * 3.51, t); mg.gain.setTargetAtTime(0, t, .25 * k);
      mod.connect(mg); mg.connect(car.frequency);
      ce.gain.setValueAtTime(0, t); ce.gain.linearRampToValueAtTime(1, t + .002); ce.gain.setTargetAtTime(0, t + .002, tau);
      car.connect(ce); ce.connect(bg);
      [[2.76, .35, .18], [5.4, .2, .07]].forEach(([m, am, dk]) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * m; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(am, t + .001); og.gain.setTargetAtTime(0, t + .001, dk * k); o.connect(og); og.connect(bg); o.start(t); o.stop(t + dk * k * 8); });
      car.start(t); mod.start(t); car.stop(end); mod.stop(end);
      setTimeout(() => { try { bg.disconnect(); sg.disconnect(); } catch (e) {} }, (end - c.currentTime + 4) * 1000);
    }
    function tone(f, g, dur, type, f2) { const c = ac(); if (!c) return; const o = c.createOscillator(); o.type = type || 'sine'; const t0 = c.currentTime; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); const gn = c.createGain(); gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t0 + .008); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(gn); gn.connect(c.destination); o.start(t0); o.stop(t0 + dur + .02); }
    // パターン1 = the PV's bell (the default), パターン2 = the glassy chime (2026-12-10 ユーザー「デフォをパターン2にします（今の2を1にする）」;
    // a new key, so everyone starts on the bell)
    const FLIPK = 'atlas-icereversi-flip', flipPat = () => { try { return localStorage.getItem(FLIPK) === 'chime' ? 2 : 1; } catch (e) { return 1; } };
    // パターン2: the PV's flip — its FM bell in B♭ minor pentatonic, climbing ring by ring (a pushed disc's flips a fifth higher);
    // (2026-12-10 ユーザー「もっと鐘の音っぽく残響感があって良い」→ a cast bell's partials 「鐘の音っぽくなくなった」→ back to the PV's
    // bell, only with a longer ring (tau .55 → 1.0 s) and sent deeper into the hall)
    // (2026-12-10 ユーザー「同じ鐘の音が続くので、…音階に沿った別の音が流れるように」): each flip of a run takes the next note up the
    // scale (「連続のときは音階は上がった方がいい」) — the run starts on a note drawn from the scale's lower half and walks up; a pause of .6 s starts a new run; past the top it steps back
    // down and climbs again (so a long cascade keeps ringing new notes)
    let run = { at: -1, k: 0, n: 0 };
    // (a pushed disc's flip: two steps up the scale, not ×1.5 — a fifth above lands off B♭ minor pentatonic (C): 2026-12-10 ユーザー「不協和音っぽい」)
    function runNote(t) {   // (both patterns, 2026-12-10 ユーザー「パターン2も1と同じような音階で」)
      if (t - run.at > .6) { let k0; do k0 = 1 + Math.floor(Math.random() * 6); while (k0 === run.k0); run = { at: t, k: k0, k0, n: 0 }; } else run.n++;   // (a new run: any note of the scale, not the last run's — 「同じようなパターンを続けなくても良い」)
      run.at = t; const top = 13, span = top - run.k, i = run.n % (2 * span || 1); return run.k + (i <= span ? i : 2 * span - i);
    }
    function flip2(d, w) {
      const c = ac(); if (!c) return; const t = c.currentTime + .005;
      fmBell(c, t, bNote(runNote(t) + (w ? 2 : 0)), .038, 1.0, (Math.random() - .5) * .5, 1.1);   // (level matched to パターン2 over 0.4 s: 「1と2を揃えて」)
      burst(3000, .9, .02, .03, 'highpass');
    }
    return {
      slide(v) {   // the hiss of the disc on the ice, with its speed (cells / s)
        const c = v > .05 ? ac() : (sl ? window.__atlasAC : null); if (!c) return;
        if (!sl) { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = .7; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; const g = c.createGain(); g.gain.value = 0; s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(c.destination); s.start(); sl = { s, g, bp }; }
        const k = Math.min(1, v / 30); sl.g.gain.setTargetAtTime(v > .05 ? .02 + .07 * k : 0, c.currentTime, .03); sl.bp.frequency.setTargetAtTime(1600 + 2400 * k, c.currentTime, .05);
      },
      stop() { if (sl) { try { sl.s.stop(); } catch (e) {} sl = null; } },
      flick() { burst(2400, 1.2, .25, .04); tone(900, .05, .05, 'triangle', 300); },
      wall(v) { const k = Math.min(1, v / 30); burst(900, 2, .3 * k + .05, .09); tone(330, .12 * k + .02, .09, 'triangle', 240); },
      disc(v) { const k = Math.min(1, v / 30); burst(3200, 3, .35 * k + .05, .07); tone(1250, .1 * k + .02, .06, 'triangle'); },
      // the plop: the hollow 'bloop' of a body punching into water (a short sine chirp rising), under it the slap and the
      // spray (filtered noise); drip / bubble: the bead falling back, the bubbles coming up
      fall() { tone(150, .2, .09, 'sine', 70); setTimeout(() => tone(380, .14, .11, 'sine', 1150), 25); burst(900, .8, .16, .16, 'lowpass'); setTimeout(() => burst(3400, .9, .07, .35, 'bandpass'), 40); },
      drip() { tone(900, .05, .06, 'sine', 1900); },
      bubble() { tone(520 + Math.random() * 300, .035, .05, 'sine', 1300 + Math.random() * 500); },
      place() { burst(1900, 2.5, .22, .06); tone(520, .1, .09, 'sine', 380); },
      // a flip (2026-12-08 ユーザー「返す時の効果音を綺麗な感じに」): a glassy chime — sine partials of a small bell, a soft echo —
      // climbing a pentatonic scale ring by ring out from the disc that flips them (a pushed disc's flips a fifth higher)
      flip(d, w) {
        if (flipPat() === 1) return flip2(d, w);
        const c = ac(); if (!c) return; chime(bNote(runNote(c.currentTime + .005) + (w ? 2 : 0)), .075, .75); burst(5200, 2, .025, .02);   // (the glass chime on the same walk up B♭ minor pentatonic as パターン1)
      },
      // パターン2 (2026-12-10 ユーザー「石を裏返した時のサウンドも既存のものとPVのものとを切り替えられるように（オプション：効果音で
      // パターン1、2の切り替えスイッチ）」): the PV's flip — an FM bell in B♭ minor pentatonic, climbing ring by ring (a pushed disc's
      // flips a fifth higher, as パターン1), a glassy tick, in the icy hall
      get flipPat() { return flipPat(); },
      set flipPat(v) { try { localStorage.setItem(FLIPK, v === 2 ? 'chime' : 'bell'); } catch (e) {} },
      flipPreview() { [1, 2, 3].forEach((d, i) => setTimeout(() => SND.flip(d, 0), i * 110)); },
      // the ice cracking under a disc: a sharp tick and a dry, falling snap (broke: a deeper crunch and the gulp of the water)
      crack(broke) { burst(4200, 4, .16, .05); tone(2400, .05, .07, 'square', 900); setTimeout(() => burst(1800, 2, .12, .12), 35); if (broke) { setTimeout(() => { burst(500, 1.2, .3, .25, 'lowpass'); tone(110, .16, .22, 'sine', 55); }, 60); } },
      // a double takeout's bonus: a bright run up the scale
      pop() { burst(700, 1.5, .42, .2); tone(110, .26, .28, 'sine', 48); setTimeout(() => burst(2600, 3, .2, .1), 30); },   // (特別な石: the burst)
      freeze() { burst(5600, 5, .16, .09); tone(1760, .05, .35, 'sine', 2640); setTimeout(() => { burst(3800, 3, .1, .14); chime(1318.5, .05, .7); }, 60); },   // (the ice stone freezing: a crisp crackle, a glassy ring)
      shade() { tone(300, .1, .32, 'sine', 150); burst(1800, 1.4, .1, .22, 'lowpass'); },   // (the shadow taking its place on a disc)
      thaw() { burst(1500, 1.2, .06, .25, 'lowpass'); tone(880, .03, .25, 'sine', 440); },
      pull() { tone(170, .12, .38, 'sine', 520); setTimeout(() => tone(250, .08, .32, 'triangle', 760), 70); },   // (the magnet)
      bonus() { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => chime(f, .07, .6), i * 70)); },
      good() { [659.25, 987.77].forEach((f, i) => setTimeout(() => tone(f, .07, .4, 'triangle'), i * 90)); },
      bad() { tone(220, .09, .3, 'triangle', 160); },
      end(win) { const n = win ? [523, 659, 784, 1046] : [392, 330, 262]; n.forEach((f, i) => setTimeout(() => tone(f, .09, .35, 'triangle'), i * 120)); },
      // the game's start (2026-12-10 ユーザー「PV冒頭のキラキラした効果音をゲーム開始時に鳴らしたい」): the PV's opening, as it was
      // made — the hall's air (a soft swell of low noise) and a shower of small FM bells, high in B♭ minor pentatonic, scattered over
      // 1.8 s, in the icy hall
      // (2026-12-10 ユーザー「最初になる音：もっと長くて良い。あのBGMも同時に鳴らしてフェードする方がPVぽくなる」): the PV's opening
      // itself — the song's last phrase before its hush (2:00.95 → 2:18.1, 17 s, no splice — 「切れ目がわかりやすすぎ」) under the shower of bells
      // (2026-12-10 ユーザー「曲はPVの〜わからないの切れ目のあたりが終わりになる感じで、10数秒くらいに」) — baked to board/icereversi/snd/start.mp3 (loaded
      // when the game opens: preload()); until it is in, the bells alone (synth below)
      preload() { const c = ac(); if (!c || startBuf) return; startBuf = 'loading'; fetch(new URL('../board/icereversi/snd/start.mp3?v=3', location.href)).then(r => r.arrayBuffer()).then(b => new Promise((ok, ng) => c.decodeAudioData(b, ok, ng))).then(b => { startBuf = b; }).catch(() => { startBuf = null; }); },
      // (2026-12-10 ユーザー「フォーカスを外した時はBGMも止めてください（再開は戻ってから）」): the music holds its place — when the
      // window loses focus (another tab, another app) it fades out and stops, and when it comes back it starts again from there
      start() {
        const c = ac(); if (!c) return;
        if (startBuf && startBuf !== 'loading') { bgm = { at: 0, t0: 0 }; if (away()) return; this.bgmPlay(); return; }
        this.startSynth();
      },
      bgmPlay() {
        const c = ac(); if (!c || !bgm || !startBuf || startBuf === 'loading' || startSrc) return;
        if (bgm.at >= startBuf.duration - .3) { bgm = null; return; }
        const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + .02; s.buffer = startBuf; s.connect(g); g.connect(c.destination);
        if (bgm.at > 0) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .35); } else g.gain.value = .5;
        s.start(t, bgm.at); bgm.t0 = t - bgm.at; startSrc = s; startG = g; s.onended = () => { if (startSrc === s) { startSrc = null; bgm = null; } };
      },
      bgmPause() {
        const c = window.__atlasAC; if (!startSrc || !bgm || !c) return;
        const s = startSrc, g = startG, t = c.currentTime; bgm.at = Math.max(0, t - bgm.t0); startSrc = null;
        try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(.0001, t + .15); s.stop(t + .16); } catch (e) { try { s.stop(); } catch (e2) {} }
      },
      bgmBind(on) {
        if (!bgmH) bgmH = () => { if (away()) this.bgmPause(); else this.bgmPlay(); };
        const f = on ? addEventListener : removeEventListener; f('blur', bgmH); f('focus', bgmH); (on ? document.addEventListener : document.removeEventListener).call(document, 'visibilitychange', bgmH);
        if (!on) bgm = null;
      },
      stopStart() { bgm = null; if (startSrc) { try { startSrc.stop(); } catch (e) {} startSrc = null; } },
      startSynth() {
        const c = ac(); if (!c) return; const t0 = c.currentTime + .03, H = hall(c);
        const out = c.createGain(); out.gain.value = .75; out.connect(c.destination);
        const a = c.createBufferSource(); a.buffer = noise; a.loop = true; const al = c.createBiquadFilter(); al.type = 'lowpass'; al.frequency.value = 900; const ag = c.createGain();
        ag.gain.setValueAtTime(.0001, t0); ag.gain.linearRampToValueAtTime(.09, t0 + 1.3); ag.gain.linearRampToValueAtTime(.0001, t0 + 2.6);
        a.connect(al); al.connect(ag); ag.connect(out); const as = c.createGain(); as.gain.value = .5 * .75; ag.connect(as); as.connect(H); a.start(t0); a.stop(t0 + 2.7);
        for (let i = 0; i < 25; i++) fmBell(c, t0 + Math.random() * 1.8, bNote(8 + Math.floor(Math.random() * 8)), .0375 * (.3 + .7 * Math.random()), .55, Math.random() * 1.2 - .6, 1);
        setTimeout(() => { try { out.disconnect(); } catch (e) {} }, 6000);
      },
    };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, t = ctx.t, E = window.ICE, lang = ctx.lang, L = TXT[lang] || TXT.en;
    const tx = (k, o) => { let s = L[k] != null ? L[k] : (TXT.en[k] != null ? TXT.en[k] : k); if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const it = (k, o) => irt(lang, k, o), plain = s => String(s).replace(/<[^>]*>/g, '');
    // online (2026-12-09 ユーザー「オンラインレート戦もつけて」, atlas/online3d.js — as crokinole): M = the game, me = this device's side
    // (0 = the record's b = black, who flicks first). The flicker's client is authoritative: each flick is written with the board it
    // left ({ b: 64 digits, n: flicks made }); the other side plays the same (quantised) flick back and then takes that board.
    // The standard event (3-2-1) on the rink's standard ice for both; the clock is the record's (a reserve + an increment per flick).
    const M = ctx.mode === 'online' && ctx.online ? ctx.online : null, online = !!M, me = M ? M.me : 0;
    if (online && T3.live) T3.live(true);   // (keeps playing while the window is behind; off at the end / on leaving)
    const pvp = !online && ctx.mode === 'pvp', level = Math.max(1, Math.min(E.LV_MAX, +ctx.level || 5));
    // online: the 種目 is drawn from the game's id (2026-12-09 ユーザー「オンラインは種目ランダム」) — both sides hash the same gid,
    // so they agree with nothing more in the record; the blizzard's winds are seeded from it too
    const gh = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    // a room's game (2026-12-09 ユーザー「部屋で対戦するときは種目や盤を選べるように」): the 種目, the board (with its own ice) and the
    // two ends as the room's maker set them (M.opts: k · b · e — online.room below; ランダム already drawn when the game was made)
    const RO = M && M.opts ? M.opts : null;
    const roKind = RO && SIZES.includes(+RO.k) && EV_OF[+RO.k] !== 'sp' ? +RO.k : -1;   // (特別な石: not online yet)
    const kind = online ? (roKind >= 0 ? roKind : gh(M.gid) % 6) : +ctx.size || 0;
    const wall = kind === 1, pro = kind === 2;   // 種目: 0 標準 · 1 氷河の壁 · 2 PRO (the house 2-1-1, engine HOUSE_PRO)
    const ev = ctx.tour ? '' : EV_OF[kind] || '';   // 3 ダブルテイクアウト · 4 ひび割れ · 5 吹雪 (engine rulesOf ev)
    // two ends (the board picker's switch, saved): not online, not in the rules course, not in レート戦 (one rating, one format)
    const ENDK = 'atlas-icereversi-ends';
    let ends2 = false; try { ends2 = online ? !!RO && RO.e === '1' : !ctx.tour && ctx.mode !== 'rated' && localStorage.getItem(ENDK) === '1'; } catch (e) {}
    // the guard rail (2026-12-10 ユーザー「最初の数手は外に出せないガードレール付き」→ 盤選びのON/OFF、既定OFF): the same as two ends —
    // the picker's switch (saved), a room's own setting online, not in the rules course or レート戦; not with the glacier wall (its own)
    const GDK = 'atlas-icereversi-guard';
    // online レート戦 (2026-12-10 ユーザー「種目はランダムで、種目のところをガードレールあり、なしの二択（デフォはあり）」): the card's choice, carried
    // through the lobby into the record (atlas/online3d.js GI.lob → M.lob.g); a game made by an older page has none: off
    let guard = false; try { guard = online ? (RO ? RO.g === '1' : !!M.lob && M.lob.g === '1') : !ctx.tour && ctx.mode !== 'rated' && localStorage.getItem(GDK) === '1'; } catch (e) {}
    const RS = !online && !ctx.tour && ctx.mode !== 'rated' && ctx.resume && Array.isArray(ctx.resume.acts) && isFinite(ctx.resume.seed) ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the flicks so far and the game's seed
    const gseed = online ? gh('wind:' + M.gid) & 0x7fffffff : RS ? RS.seed | 0 : (Math.random() * 2 ** 31) | 0;   // the game's seed: the blizzard's winds (engine windOf)
    const youC = online ? me + 1 : (+ctx.side || 1) === 2 ? 2 : 1;   // your colour (1 black flicks first)
    const tour = ctx.tour || null;   // the rules course (atlas/rules/icereversi.js) drives the board: see api.tour
    const BDL = T3.BOARDS && T3.BOARDS.icereversi ? T3.BOARDS.icereversi.list : ['rink', 'lake', 'glacier', 'frost', 'cave', 'crater'];
    const roLook = RO && BDL.includes(RO.b) ? RO.b : '';   // (a room's board: this game only, the player's own choice stays saved)
    let look = online ? roLook || 'rink' : T3.BOARDS && T3.BOARDS.icereversi ? T3.BOARDS.icereversi.get() : 'rink';
    // each board's ice slides its own way (engine ICES · ICE_OF, 2026-12-09); the rules course keeps to the standard ice, the
    // レート戦 online to the rink's (a room's game: its board's)
    const rulesFor = v => E.rulesOf({ wall, pro, ev, ends: ends2 ? 2 : 1, guard, ice: tour || (online && !roLook) ? 'std' : E.ICE_OF[v] || 'std' });
    let rules = rulesFor(look);
    const board = T3.MODELS.icereversi(true, look, { wall, pro }); T3.show('icereversi', board);
    let U = board.userData, modelKids = new Set(board.children);
    const Y = U.top, K = U.K, S = U.S, N = E.N;
    const VK = 'atlas-icereversi-view';
    let topView = false; try { topView = localStorage.getItem(VK) === 'top'; } catch (e) {}
    // the default framing (2026-12-09 ユーザー「デフォでもう少しだけ引いた構図に」): the moat and a little of the banks round it in view
    const baseFit = () => { const port = innerHeight > innerWidth * 1.1, pitch = topView ? 1.5 : 1.02; return port ? { w: S + 2, d: S + 1.9, y: Y, pitch } : { w: S + 4, d: S + 3.6, y: Y, pitch }; };
    if (T3.fit) T3.fit(baseFit());
    const onResize = () => { if (T3.fit) T3.fit(baseFit()); };
    addEventListener('resize', onResize);
    const kick = ms => { if (T3.kick) T3.kick(ms || 150); };

    /* ---------- 専用背景「氷の宮殿」 (2026-12-10 ユーザー「盤を選ぶ画面で専用背景を選べるようにする（レート戦は専用背景固定）、ON/OFF可」) ----------
       models/icereversi-palace.js: the room is hidden (Table3D.solo) and an original hall of ice and snow stands round the board.
       The board picker's switch (saved, on by default); レート戦 (against the AI or online) always in it; the rules course never.
       While it shows, the room's lamps are off, the key light (the one with the shadows) turns cold white and the board's
       reflections are the hall's; all put back when it goes. The hall is outside the board (kept as a still picture during play);
       its powder snow rides with the board, so it keeps falling. */
    const PALK = 'atlas-icereversi-palace', rated = ctx.mode === 'rated' || (online && !!M.rated);
    let palOn = false; try { palOn = !tour && (rated || localStorage.getItem(PALK) !== '0'); } catch (e) {}
    let pal = null, palSnow = null, palIntroDone = false;
    // the gear box: the flip sound, パターン1 / 2 (2026-12-10 ユーザー「オプション：効果音でパターン1、2の切り替えスイッチ」); a press plays it
    const fsIco = '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="5"/><path d="M9 9a5 5 0 0 1 0 10"/><path d="M17 4v8"/><path d="M17 4l3 1.2"/><circle cx="15.6" cy="12.2" r="1.6"/></svg>';
    const flipOpt = { icon: fsIco, label: l => (FSND[l] || FSND.en)[0], val: l => (FSND[l] || FSND.en)[1] + SND.flipPat, on: () => SND.flipPat === 2, set: v => { SND.flipPat = v ? 2 : 1; SND.flipPreview(); } };
    // 画面効果 (2026-12-10 ユーザー「フリックリンクスに導入したようなON/OFFできる画面効果を導入してください」): Table3D.fx — the
    // frame finished by one shader (a glow off what is brighter than the tone curve shows, depth of field, the corners' shade, a film
    // grade, a fine grain), as フリックリンクス; saved, on by default on a PC and off on a phone (as there). It needs every frame drawn
    // whole: the board pass (the room kept as a still picture) is off while it is on
    const FXK = 'atlas-icereversi-fx', fxPC = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches && Math.min(innerWidth, innerHeight) >= 600; } catch (e) { return false; } })();
    let fxOn = fxPC; try { const v = localStorage.getItem(FXK); if (v != null) fxOn = v === '1'; } catch (e) {}
    // (indoors, a hall of white ice and snow: the glow only from what is well past white — the lamps, the glints — not the snow)
    const FXP = { raw: true, th: 3, bl: .8 };
    const fxApply = () => { if (T3.boSet) T3.boSet(!fxOn); if (T3.fx) T3.fx(fxOn, FXP); };
    const fxIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 .3.3 2 .7-2 .7-.3.3-.7 2-.7-2-.3-.3-2-.7 2-.7.3-.3z"/></svg>';
    const FXL = { ja: '画面効果', en: 'Screen effects', zh: '画面特效', 'zh-TW': '畫面特效', ko: '화면 효과', es: 'Efectos de pantalla', fr: 'Effets d’écran', pt: 'Efeitos de tela', de: 'Bildeffekte', ru: 'Экранные эффекты', tr: 'Ekran efektleri', id: 'Efek layar', hi: 'स्क्रीन इफ़ेक्ट', ar: 'مؤثرات الشاشة' };
    const fxOpt = { icon: fxIco, label: l => FXL[l] || FXL.en, on: () => fxOn, set: v => { fxOn = !!v; try { localStorage.setItem(FXK, fxOn ? '1' : '0'); } catch (e) {} fxApply(); } };
    fxApply();
    window.AtlasGameOpt = [flipOpt, fxOpt];
    if (!tour) { SND.preload(); SND.bgmBind(true); }   // (the start's music)
    const lit0 = new Map(), env0 = { on: false, v: null };
    const under = (o, p) => { for (let x = o; x; x = x.parent) if (x === p) return true; return false; };
    const palAt = () => { if (!pal) return; const P = T3.icereversi.palace; pal.position.set(board.position.x, board.position.y - P.DAIS, board.position.z); };
    function palace(on) {
      const P = T3.icereversi && T3.icereversi.palace, sc = T3._scene && T3._scene(); if (!P || !sc) return;
      if (on && !pal) {
        pal = P.build(); sc.add(pal); palAt();
        palSnow = P.snow(); palSnow.material.uniforms.dy.value = -P.DAIS; board.add(palSnow);
        sc.traverse(L => { if (!L.isLight || under(L, pal) || under(L, board)) return; lit0.set(L, [L.intensity, L.color.clone()]);
          if (L.isDirectionalLight && L.castShadow) { L.color.set(0xe8f2ff); L.intensity = 1.45; } else L.intensity = 0; });
        if (!env0.on) { env0.v = sc.environment; env0.on = true; } const ev = P.env(T3.renderer && T3.renderer()); if (ev) sc.environment = ev;
        if (T3.solo) T3.solo(true, P.BG);
      } else if (!on && pal) {
        sc.remove(pal); board.remove(palSnow); pal = palSnow = null;
        lit0.forEach((v, L) => { L.intensity = v[0]; L.color.copy(v[1]); }); lit0.clear();
        if (env0.on) { sc.environment = env0.v; env0.on = false; }
        if (T3.solo) T3.solo(false);
      }
      kick(600);
    }
    // the first look at the hall: from low by the far wall, the camera rises to the play view (offline only: online the clock runs)
    function palIntro() {
      if (!pal || palIntroDone || online || tour || !T3.fit) return 0;
      palIntroDone = true; const B = baseFit();
      T3.fit(Object.assign({}, B, { w: B.w * 2.5, d: B.d * 2.5, pitch: .3, fov: 46 }));
      later(() => { if (T3.fit) T3.fit(Object.assign({}, baseFit(), { ease: true, ek: .03 })); }, 450);
      return 2300;
    }
    // the first build of the hall takes a moment (its geometry, then its shaders compiled and its pictures uploaded): the loading
    // bar shows meanwhile (2026-12-10 ユーザー「背景ロードに時間もかかってるので読み込み中のバーを出すように」) and the picture on
    // screen is held as it was (Table3D.hold) until all is ready, so nothing half-built shows. Built once, later switches are instant.
    let palBusy = 0;
    function palaceLoad(on) {
      const P = T3.icereversi && T3.icereversi.palace; if (!P) return;
      if (!on || pal || P.ready()) { palBusy++; palace(on); return; }
      const my = ++palBusy, AP = window.AtlasProgress;
      const h = AP ? AP.start({ icon: new URL('../images/atlas/icereversi.webp', location.href).href, delay: 120 }) : null, pb = h && h.part(.4), pw = h && h.part(.6);
      if (T3.hold) T3.hold(true);
      requestAnimationFrame(() => setTimeout(async () => {
        try {
          if (stopped || my !== palBusy) return;
          palace(true); if (pb) pb.set(1);
          if (T3.warm) await T3.warm(f => { if (pw) pw.set(f); });
        } catch (e) { console.warn(e); }
        finally { if (T3.hold) T3.hold(false); if (h) h.done(); kick(600); }
      }, 30));
    }
    if (palOn) palaceLoad(true);

    /* ---------- the game ---------- */
    let dbgFree = false;
    let acts = RS ? RS.acts.map(a => Object.assign({}, a)) : [], G = E.replay(acts, rules, gseed), over = false, stopped = false, busy = false, tok = 0, msg = '', speedUp = 1, phase = 'wait', told = false;
    const hist = [], timers = [];
    const later = (f, ms) => { const my = tok; timers.push(setTimeout(() => { if (!stopped && my === tok) f(); }, ms)); };
    const human = p => pvp || p === youC;
    const cname = c => it(c === 1 ? 'black' : 'white');
    const nameOf = p => online ? M.names[p - 1] : pvp ? cname(p) : p === youC ? t('p.you') : t('p.ai');
    // online: the game as the record has it — the board after n flicks (whose flick it is follows from n: the ABBA order)
    let applied = 0, needSync = false, olT = 0;   // flicks of the record played here · a write of mine was refused
    // x: the extras the record carries with the board (online.md): the double takeout's points so far, the cracked ice
    // (bank: the points of the ends already played — two ends, a room's game)
    const xOf = (bonus, crack, bank) => ({ bonus: [0, bonus[0], bonus[1]], bank: bank ? [0, bank[0], bank[1]] : [0, 0, 0], crack: ev === 'crack' ? crack || new Uint8Array(64) : null });
    const stateOf = (b, n, x) => { const turn = E.sweepOf(b, n, rules) ? 0 : E.turnOf(n, rules); return { board: b, turn, n, hist: [], over: !turn, left: [0, E.leftOf(n, 1, rules), E.leftOf(n, 2, rules)], x: x || xOf([0, 0]), wind: turn && ev === 'wind' ? E.windOf(gseed, n) : null }; };
    const xPay = x => { const o = {}; if (ev === 'dt') o.x = [x.bonus[1], x.bonus[2]]; if (x.crack) o.c = Array.from(x.crack).join(''); if (ends2) o.k = [x.bank[1], x.bank[2]]; return o; };
    const bankOk = k => Array.isArray(k) && k.length === 2 && k.every(v => Number.isInteger(v) && v >= 0 && v <= 999);
    const xFrom = (pay, fb) => xOf(ev === 'dt' && pay && Array.isArray(pay.x) ? pay.x : fb ? [fb.bonus[1], fb.bonus[2]] : [0, 0], ev === 'crack' && pay && typeof pay.c === 'string' ? Uint8Array.from(pay.c, ch => +ch) : fb && fb.crack, ends2 && pay && bankOk(pay.k) ? pay.k : fb ? [fb.bank[1], fb.bank[2]] : null);
    const bStr = b => Array.from(b).join('');
    const xNext = (x, r, p) => { const b = [x.bonus[1], x.bonus[2]]; if (r.bonus) b[p - 1] += r.bonus; return xOf(b, r.crack || x.crack, [x.bank[1], x.bank[2]]); };
    // online, two ends (a room's game): the flick that closes the first end banks its points and clears the ice (engine advance)
    const endsAt = (b, n1) => ends2 && n1 % E.perEnd(rules) === 0 && n1 < 2 * E.STOCK && !E.sweepOf(b, n1, rules);
    function stateAfter(b, n1, x) {
      if (!endsAt(b, n1)) return stateOf(b, n1, x);
      const [bp, wp] = E.points(b, rules), x2 = xOf([x.bonus[1], x.bonus[2]], null, [x.bank[1] + bp, x.bank[2] + wp]);
      const g = stateOf(E.start(), n1, x2); g.hist = [{ end: [0, bp, wp], endBoard: b }]; return g;
    }
    const bOf = str => Int8Array.from(String(str), ch => +ch);

    /* ---------- the discs: one group per cell (pcs[cell]), the one in hand ---------- */
    let pcs = new Array(64).fill(null), hand = null;
    const wx = (x, y) => U.xz(x, y);
    function put(g, x, y, h) { const [a, b] = wx(x, y); g.position.set(a, Y + (h || 0), b); }
    function setColour(g, c) { g.userData.c = c; g.userData.disc.rotation.x = c === 1 ? Math.PI : 0; }
    function mk(c) { const g = U.piece(c); board.add(g); return g; }
    function drop(g) { if (g) board.remove(g); }
    // the guard rail on the board while it stands (rises at the start; after the last guarded flick it sinks into the ice and melts)
    let railM = null;
    function railSync() {
      const want = !tour && !!rules.guard && !!G.turn && E.guardOn(rules, G.n), RL = T3.icereversi && T3.icereversi.rail;
      if (want && !railM && RL) {
        const m = railM = RL(); m.material = m.material.clone(); own.add(m.material); const op = m.material.opacity, t0 = performance.now(), D = .3;
        m.position.y = -D; m.material.opacity = 0; board.add(m);
        (function rise() { if (stopped || railM !== m) return; const k = Math.min(1, (performance.now() - t0) / 700), e = 1 - (1 - k) ** 3; m.position.y = -D * (1 - e); m.material.opacity = op * e; kick(60); if (k < 1) requestAnimationFrame(rise); })();
      } else if (!want && railM) {
        const m = railM; railM = null; const op = m.material.opacity, t0 = performance.now(), D = .3;
        (function sink() { if (stopped) return; const k = Math.min(1, (performance.now() - t0) / 1100), e = k * k; m.position.y = -D * e; m.material.opacity = op * (1 - k); kick(60);
          if (k < 1) requestAnimationFrame(sink); else { board.remove(m); m.material.dispose(); own.delete(m.material); } })();
      }
    }
    function syncAll() {
      railSync();
      const b = G.board;
      for (let q = 0; q < 64; q++) {
        let g = pcs[q];
        if (!b[q]) { if (g) { drop(g); pcs[q] = null; } continue; }
        if (!g) g = pcs[q] = mk(b[q]);
        setColour(g, b[q]); g.rotation.set(0, 0, 0); g.userData.shadow.visible = true; put(g, E.cellX(q), E.cellY(q));
      }
      iceMarks(G.x && G.x.crack, false); if (SPON) frzSync(false); if (ZON) zoneSync(!busy ? false : true); kick(200);
    }
    function newHand(p) { drop(hand); hand = mk(p); hand.visible = false; return hand; }
    /* ---------- 特別な石 (種目 6): the stone chosen for the next flick (spSel), its look on the disc in hand ---------- */
    // each kind wears a rim of its own colour round the disc (lit, with a soft glow under it): heavy a thick dark-steel band, ice a
    // clear blue rim with the disc itself glassy, burst a glowing orange, the magnet half red half blue, the shadow a violet rim
    // with the disc see-through. After its flick the stone is an ordinary disc (undeco).
    const SPON = ev === 'sp';
    let spSel = '';
    const spLeft = p => (SPON && G.x && G.x.sp ? G.x.sp[p] | 0 : 0);
    function deco(g, k) {
      if (!g) return; undeco(g); if (!k || !E.SPK || !E.SPK[k]) return;
      const R0 = E.R * K, H = g.userData.H || R0 * .3, grp = new TH.Group(), mats = [];
      const ringMat = (c, e, o) => { const m = new TH.MeshStandardMaterial({ color: c, emissive: e || 0, emissiveIntensity: e ? .35 : 0, metalness: k === 'heavy' ? .85 : .2, roughness: k === 'heavy' ? .32 : .25, transparent: o < 1, opacity: o }); mats.push(m); return m; };
      const tube = k === 'heavy' ? .19 : .13, geo = new TH.TorusGeometry(R0 * (1.0 + tube * .5), R0 * tube, 12, 48);
      if (k === 'mag') { for (const [c, a0] of [[0xe0453f, 0], [0x3a6ee0, Math.PI]]) { const q = new TH.TorusGeometry(R0 * 1.07, R0 * .13, 12, 24, Math.PI); const m = new TH.Mesh(q, ringMat(c, c, 1)); m.rotation.x = Math.PI / 2; m.rotation.z = a0; m.position.y = H * .5; m.userData.geo = q; grp.add(m); } geo.dispose(); }
      else { const col = { heavy: [0x2e3340, 0], ice: [0x2aa8f0, 0x1478d0], burst: [0xff6214, 0xe03800], ghost: [0x7c52f0, 0x5a30d0] }[k]; const m = new TH.Mesh(geo, ringMat(col[0], col[1], k === 'ice' || k === 'ghost' ? .85 : 1)); m.rotation.x = Math.PI / 2; m.position.y = H * .5; m.userData.geo = geo; grp.add(m); }
      if (k !== 'heavy') { const gm = new TH.SpriteMaterial({ map: glintT(), color: new TH.Color(SP_COL[k]), transparent: true, opacity: .6, depthWrite: false }); mats.push(gm); const sp = new TH.Sprite(gm); sp.scale.setScalar(R0 * 3.2); sp.position.y = H * .05; grp.add(sp); }   // (a soft halo of its colour, under the disc: on the white ice an additive glow would vanish)
      // ice / shadow: the disc itself see-through (its materials cloned for this disc alone)
      const swap = [];
      if (k === 'ice' || k === 'ghost') g.userData.disc.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.transparent = true; m.opacity = k === 'ghost' ? .42 : .72; if (k === 'ice') { m.color = (m.color || new TH.Color()).clone().lerp(new TH.Color(0xbfe8ff), .45); } m.depthWrite = k !== 'ghost'; swap.push([o, o.material]); o.material = m; mats.push(m); } });
      g.add(grp); g.userData.sp = { grp, mats, swap, k }; kick(200);
    }
    function undeco(g) {
      const d = g && g.userData.sp; if (!d) return;
      g.remove(d.grp); d.grp.traverse(o => { if (o.userData && o.userData.geo) o.userData.geo.dispose(); }); d.swap.forEach(([o, m]) => { o.material = m; }); d.mats.forEach(m => m.dispose()); g.userData.sp = null; kick(150);
    }
    // the ice stone frozen in its cell (2026-12-09 こあ 「止まったマスで凍りつき、以後3投のあいだ動かず裏返りもしない」): a clear cap of
    // ice over the disc, a little wider than it and rounded at the top, white rime feathering in from its edge, a frosted patch on
    // the ice round its foot; over it, the flicks it stays frozen (the cracked ice's figure). Attached to the disc's own group.
    const rimeT = () => blurTex('irRime', 256, (x, w) => { const c = w / 2; let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const g = x.createRadialGradient(c, c, c * .1, c, c, c); g.addColorStop(0, 'rgba(235,248,255,.18)'); g.addColorStop(.62, 'rgba(240,250,255,.35)'); g.addColorStop(.9, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
      // feathers of rime growing in from the edge: a stem and side-shoots, faint and of every length
      x.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const a = r() * 6.283, L = c * (.18 + r() * .42), r0 = c * .94; let px = c + Math.cos(a) * r0, py = c + Math.sin(a) * r0, d = a + Math.PI + (r() - .5) * .5;
        x.strokeStyle = `rgba(255,255,255,${.25 + r() * .45})`;
        for (let s = 0; s < 6; s++) { const l = L / 6, nx = px + Math.cos(d) * l, ny = py + Math.sin(d) * l; x.lineWidth = 2.6 * (1 - s / 7); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
          for (const sg of [-1, 1]) { const b = d + sg * (.75 + r() * .3), bl = l * (.6 + r() * .7) * (1 - s / 8); x.lineWidth = 1.4; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + Math.cos(b) * bl, ny + Math.sin(b) * bl); x.stroke(); }
          px = nx; py = ny; d += (r() - .5) * .35; } }
      // frozen bubbles and grains
      for (let i = 0; i < 160; i++) { const a = r() * 6.283, rr = c * Math.sqrt(r()) * .92, z = .8 + r() * 2.6; x.fillStyle = `rgba(255,255,255,${.15 + r() * .5})`; x.beginPath(); x.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, z, 0, 7); x.fill(); } }, 1.4);
    const frostPatchT = () => blurTex('irFrzPatch', 256, (x, w) => { const c = w / 2; let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const a = r() * 6.283, rr = c * (.45 + r() * .5), z = c * (.05 + r() * .12); const g = x.createRadialGradient(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 0, c + Math.cos(a) * rr, c + Math.sin(a) * rr, z); g.addColorStop(0, `rgba(235,250,255,${.25 + r() * .35})`); g.addColorStop(1, 'rgba(235,250,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = r() * 6.283, r0 = c * (.5 + r() * .25), L = c * (.08 + r() * .28); x.lineWidth = 1 + r() * 1.6; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); const b = a + (r() - .5) * .3; x.lineTo(c + Math.cos(b) * (r0 + L), c + Math.sin(b) * (r0 + L)); x.stroke(); } }, 2.2);
    const capGeo = (() => { let q = null; return () => { if (q) return q; const R0 = E.R * K, H = (pcs.find(Boolean) || hand || { userData: {} }).userData.H || R0 * .3, P = [];
      // (the profile: out from the axis on the ice, up the side, rounded over the top)
      P.push(new TH.Vector2(0, 0), new TH.Vector2(R0 * 1.2, 0), new TH.Vector2(R0 * 1.17, H * .6));
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P.push(new TH.Vector2(R0 * (1.17 - .2 * (1 - Math.cos(a))) * Math.cos(a * .9) + 0, H * .6 + H * .9 * Math.sin(a))); }
      P.push(new TH.Vector2(0, H * 1.5)); q = new TH.LatheGeometry(P, 48); return q; }; })();
    function frozen(g, n, animate) {
      if (!g) return; const d0 = g.userData.fz;
      if (d0 && d0.n === n) return;
      if (d0 && n > 0) { d0.n = n; d0.num.material.map = numTex(n); d0.num.material.needsUpdate = true; kick(150); return; }
      if (d0) { g.remove(d0.grp); d0.mats.forEach(m => m.dispose()); g.userData.fz = null; kick(150); if (animate) { SND.thaw(); const [a, b] = [g.position.x, g.position.z]; frostBurst(a, b, 1); } return; }
      if (!(n > 0)) return;
      const R0 = E.R * K, H = g.userData.H || R0 * .3, grp = new TH.Group(), mats = [];
      const ice = new TH.MeshStandardMaterial({ color: 0xc4e8ff, emissive: 0x3a90c8, emissiveIntensity: .22, roughness: .1, metalness: .05, transparent: true, opacity: .42, depthWrite: false }); mats.push(ice);
      const cap = new TH.Mesh(capGeo(), ice); cap.renderOrder = 8; grp.add(cap);
      const rime = new TH.MeshBasicMaterial({ map: rimeT(), transparent: true, opacity: .9, depthWrite: false, toneMapped: false }); mats.push(rime);
      const top = new TH.Mesh(GEO_DEC, rime); top.scale.set(R0 * 2.1, 1, R0 * 2.1); top.position.y = H * 1.42; top.rotation.y = Math.random() * 6; top.renderOrder = 9; grp.add(top);
      const pm = new TH.MeshBasicMaterial({ map: frostPatchT(), transparent: true, opacity: .85, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); mats.push(pm);
      const patch = new TH.Mesh(GEO_DEC, pm); patch.scale.set(R0 * 3.4, 1, R0 * 3.4); patch.position.y = .004; patch.rotation.y = Math.random() * 6; patch.renderOrder = 2; grp.add(patch);
      const nm = new TH.MeshBasicMaterial({ map: numTex(n), transparent: true, opacity: .82, depthWrite: false, depthTest: false, toneMapped: false }); mats.push(nm);
      const num = new TH.Mesh(GEO_DEC, nm); num.position.y = H * 1.6 + .02 * K; num.scale.set(.5 * K, 1, .5 * K); num.renderOrder = 30; grp.add(num);
      g.add(grp); g.userData.fz = { grp, mats, num, n };
      if (animate) {
        SND.freeze(); frostBurst(g.position.x, g.position.z, 2, true);
        const t0 = performance.now(); grp.scale.set(.6, .05, .6); fx.add(now => { const k = Math.min(1, (now - t0) * speedUp / 420), e = 1 - (1 - k) ** 3; grp.scale.set(.6 + .4 * e, .05 + .95 * e, .6 + .4 * e); kick(60); return k < 1; }); fxRun();
      }
      kick(200);
    }
    // every disc as the game has it: frozen (the count) or not
    function frzSync(animate) { const f = SPON && G.x && G.x.frz; for (let q = 0; q < 64; q++) if (pcs[q]) frozen(pcs[q], f ? f[q] | 0 : 0, animate); }
    // the picker: Normal + the five, the stones left; shown on a human's turn in the 特別な石 event
    const spBar = document.createElement('div'); spBar.className = 'irsp'; spBar.hidden = true;
    ['pointerdown', 'pointermove', 'pointerup', 'click', 'wheel'].forEach(k => spBar.addEventListener(k, e => e.stopPropagation()));
    if (SPON && !tour) (document.getElementById('bv') || document.body).appendChild(spBar);
    function spSync() {
      if (!SPON || tour) return;
      const p = G.turn, show = !stopped && !over && p && human(p) && (phase === 'place' || phase === 'wait') && !busy;
      spBar.hidden = !show; if (!show) return;
      const n = spLeft(p); if (!n) spSel = '';
      const btn = (k, lab, dis) => `<button type="button" data-k="${k}" class="${spSel === k ? 'on' : ''}${k ? '' : ' no'}" style="--c:${k ? SP_COL[k] : '#4a5468'}"${dis ? ' disabled' : ''} title="${esc(k ? spx(lang, 'd' + k) : lab)}"><i style="background:${k ? SP_COL[k] : STONE(p)}"></i><span class="nm">${esc(lab)}</span></button>`;
      spBar.innerHTML = btn('', spx(lang, 'no'), false) + E.SP_KINDS.map(k => btn(k, spx(lang, k), !n)).join('') + `<span class="lf">${esc(spx(lang, 'left', { n }))}</span>`;
      spBar.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.disabled) return; spSel = b.dataset.k || ''; spSync(); if (hand && hand.visible) deco(hand, spSel); if (spSel) say(spx(lang, 'd' + spSel)); else say(t('p.turn')); });
    }
    // the height of a disc at (x, y) in cells: on the kerb (the wall rule) while its centre is outside the ice
    const hAt = (x, y) => { if (!wall) return 0; const out = Math.max(-x, x - N, -y, y - N); if (out <= 0) return 0; const k = Math.min(1, out / E.R); return U.KH * k * k * (3 - 2 * k); };

    /* ---------- the guides ---------- */
    const gd = new TH.Group(); board.add(gd);
    const basic = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    const MAT = { arrow: basic(0xffffff, .95), shade: basic(0x001428, .35), path: basic(0xffffff, .8), hint: basic(0xffd65c, .95), band: basic(0xffffff, .9), knob: basic(0xffffff, .95), target: basic(0xffd84a, .9), ghost: basic(0xffffff, .3), splash: basic(0xffffff, .7), rimLit: basic(0x9fe3ff, .22) };
    const GEO = { bar: new TH.BoxGeometry(1, .004, 1), head: (() => { const s = new TH.Shape(); s.moveTo(0, 0); s.lineTo(-1, .62); s.lineTo(-1, -.62); s.closePath(); const q = new TH.ShapeGeometry(s); q.rotateX(-Math.PI / 2); return q; })(),
      dot: (() => { const q = new TH.CircleGeometry(1, 20); q.rotateX(-Math.PI / 2); return q; })(), ring: (() => { const q = new TH.RingGeometry(.82, 1, 32); q.rotateX(-Math.PI / 2); return q; })(), drop: new TH.SphereGeometry(1, 8, 6) };
    const own = new Set();
    function clearGuides() { while (gd.children.length) { const c = gd.children[0]; gd.remove(c); if (own.has(c.material)) { c.material.dispose(); own.delete(c.material); } } kick(100); }
    function bar(x0, y0, x1, y1, wid, mat, lift) {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy); if (len < .02) return null;
      const m = new TH.Mesh(GEO.bar, mat), [a, b] = wx((x0 + x1) / 2, (y0 + y1) / 2);
      m.position.set(a, Y + (lift || .02) + Math.max(hAt(x0, y0), hAt(x1, y1)), b); m.scale.set(len * K, 1, wid * K); m.rotation.y = -Math.atan2(dy, dx); m.renderOrder = 6; gd.add(m); return m;
    }
    function dots(x0, y0, x1, y1, mat) { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(len / .26)); for (let i = 0; i < n; i++) { const a = (i + .1) / n, b = (i + .55) / n; bar(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, .055, mat, .015); } }
    function disc(geo, x, y, r, mat, lift) { const m = new TH.Mesh(geo, mat), [a, b] = wx(x, y); m.position.set(a, Y + (lift || .012) + hAt(x, y), b); m.scale.setScalar(r * K); m.renderOrder = 6; gd.add(m); return m; }
    // the aim (2026-12-08 ユーザー「引っ張ってる時の矢印がベクター感丸出し」): the glowing arrow, the pull's band and knob — now in
    // atlas/games/aimglow.js, shared with the other flicking games (AIM below). TEX: this game's own pictures (the effects).
    const TEX = {};
    // a soft, blurred picture (2026-12-09 user 「連鎖のエフェクトは半透明な感じでブラーがかかってるようなのがいい」): drawn sharp, shrunk
    // by f and grown back — the smoothing blurs it the same on every browser (no canvas filter)
    function blurTex(k, w, draw, f) { if (TEX[k]) return TEX[k]; const a = document.createElement('canvas'); a.width = a.height = w; draw(a.getContext('2d'), w, w);
      let src = a; for (const d of [2, f]) { const m = document.createElement('canvas'); m.width = m.height = Math.max(4, Math.round(w / d)); const x = m.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, m.width, m.height); src = m; }
      const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, w);
      const t = new TH.CanvasTexture(c); if (TH.SRGBColorSpace) t.colorSpace = TH.SRGBColorSpace; return (TEX[k] = t); }
    function texOf(k, w, h, draw, rep) { if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new TH.CanvasTexture(c); if (TH.SRGBColorSpace) t.colorSpace = TH.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = TH.RepeatWrapping; return (TEX[k] = t); }
    // the aim arrow, the pull's band and the far ring: the shared glowing look (atlas/games/aimglow.js, first made here)
    const AIM = window.AtlasAimGlow(TH, { group: gd, at: (x, y) => { const [a, b] = wx(x, y); return [a, Y + hAt(x, y), b]; }, u: 1, kick });
    // distance along (dx, dy) from (x0, y0) to the first edge / wall or disc it would touch (the 2D page's ray)
    function ray(b, x0, y0, dx, dy) {
      const R = E.R, w = wall ? R : 0; let best = 30;
      const edge = (p, d) => d > 1e-9 ? (N - w - p) / d : d < -1e-9 ? (w - p) / d : Infinity;
      best = Math.min(best, edge(x0, dx), edge(y0, dy));
      for (let i = 0; i < 64; i++) { if (!b[i]) continue; const ex = E.cellX(i) - x0, ey = E.cellY(i) - y0, pr = ex * dx + ey * dy; if (pr <= 0) continue; const d2 = ex * ex + ey * ey - pr * pr, rr = 4 * R * R; if (d2 >= rr) continue; const s = pr - Math.sqrt(rr - d2); if (s > 0 && s < best) best = s; }
      return Math.max(R, best);
    }
    let aim = null;   // { s, t, a, p, from:[x,y], to:[x,y], hint, ai }
    let targets = !tour, tourHl = [];
    function showGuides() {
      clearGuides();
      if (stopped || over) return;
      const myTurn = phase === 'place' && G.turn && human(G.turn);
      // where your disc would flip something: small gold dots (as the 2D page's)
      if (myTurn && targets && !aim) for (let q = 0; q < 64; q++) if (!G.board[q] && !(wall && E.HOLE[q]) && E.flipsAt(G.board, q, G.turn).length) disc(GEO.dot, E.cellX(q), E.cellY(q), tour ? .17 : .1, MAT.target, .006);
      if (tourHl.length && !aim) tourHl.forEach(q => { disc(GEO.ring, E.cellX(q), E.cellY(q), .5, MAT.target, .02); });
      if (hover && myTurn && !aim) { const [sx, sy] = E.startOf(hover, rules); disc(GEO.dot, sx, sy, E.R, MAT.ghost, .02); }
      if (aim) {
        const [x0, y0] = E.startOf(aim, rules), [dx, dy] = E.dirOf(aim), p = Math.max(0, Math.min(1, aim.p));
        if (aim.guide !== false) { const Lr = ray(G.board, x0, y0, dx, dy); dots(x0 + dx * E.R, y0 + dy * E.R, x0 + dx * Lr, y0 + dy * Lr, aim.hint ? MAT.hint : MAT.path); AIM.ring(x0 + dx * Lr, y0 + dy * Lr, .27, aim.hint ? 0xffd65c : 0xffffff); }
        // the pull: an elastic band from where it started to the pointer (thinner as it stretches), a glowing knob
        if (aim.from && aim.to) AIM.band({ x0: aim.from[0], y0: aim.from[1], x1: aim.to[0], y1: aim.to[1], p });
        // the arrow from the disc: 0.7 … 3.4 cells long with the strength, cool → hot
        AIM.arrow({ x: x0 + dx * E.R * 1.02, y: y0 + dy * E.R * 1.02, dx, dy, len: .7 + 2.7 * p + E.R * (1 - 1.02), p, col: aim.hint ? 0xffd65c : null });
      }
      kick(120);
    }

    /* ---------- HUD (the crokinole look: pills, a toast, the how-to card) ---------- */
    const css = document.createElement('style');
    css.textContent = '.hud .irc{display:inline-flex;align-items:center;gap:9px;padding:6px 12px 6px 8px;border-radius:18px;background:rgba(255,255,255,.72);box-shadow:0 1px 4px rgba(0,0,0,.12);opacity:.8;white-space:nowrap;transition:transform .25s,box-shadow .25s,opacity .25s}'
      + '.hud .irc.on{opacity:1;background:#fff;box-shadow:0 0 0 3px #2f86c8,0 6px 16px rgba(20,60,110,.3)}'
      // (2026-12-09 ユーザー「ボックスからはみ出る」: the cards and the ring of the side to flick stay inside the bar — its corners follow the cards', no scaling up)
      + '.hud:has(> .irc){border-radius:28px;padding:8px}.hud:has(> .irc.nr){border-radius:20px;padding:5px}'
      + '.hud .irc .st{width:30px;height:30px;border-radius:50%;flex:none;box-shadow:0 2px 3px rgba(0,0,0,.35),inset 0 -2px 3px rgba(0,0,0,.25)}'
      + '.hud .irc .cv{display:flex;flex-direction:column;align-items:flex-start;line-height:1.05;min-width:0}.hud .irc .nm{font-size:12px;font-weight:800;color:#5b6272;max-width:7em;overflow:hidden;text-overflow:ellipsis}'
      + '.hud .irc .sc{display:flex;align-items:baseline;gap:2px;color:#1d2133}.hud .irc .sc b{font-size:28px;font-weight:900;letter-spacing:-.5px;font-variant-numeric:tabular-nums}.hud .irc .sc small{font-size:13px;font-weight:800;color:#5b6272}'
      + '.hud .irc .sk{display:grid;grid-template-columns:auto auto;align-items:center;column-gap:3px;row-gap:3px;padding-left:9px;border-left:1.5px solid rgba(0,0,0,.1)}.hud .irc .sk svg{width:18px;height:18px}.hud .irc .sk b{font-size:17px;font-weight:900;color:#1d2133;font-variant-numeric:tabular-nums}'
      + '.hud .irc .gb{grid-column:1/-1;width:44px;height:5px;border-radius:3px;background:#dfe5ee;overflow:hidden}.hud .irc .gb span{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#5fb0e8,#2f86c8)}'
      + '.hud .irm{display:flex;flex-direction:column;align-items:center;min-width:0;line-height:1.2;max-width:40vw;text-align:center;padding:0 6px}.hud .irm .fl b{font-size:17px;font-weight:900;color:#1d2133}.hud .irm .fl small{font-size:13px;font-weight:800;color:#6b7080}.hud .irm .ru{font-size:11.5px;font-weight:800;color:#2f86c8}'
      + '.hud .irc .sc .bn{font-style:normal;font-size:13px;font-weight:900;color:#fff;background:linear-gradient(180deg,#ffb23a,#e8801a);border-radius:99px;padding:1px 6px;margin-left:4px;align-self:center}.hud .irm .en{font-size:12px;font-weight:900;color:#fff;background:#2f86c8;border-radius:99px;padding:1px 9px;margin-bottom:2px}'
      + '.irwind{position:fixed;right:calc(14px + var(--sar,env(safe-area-inset-right)));top:calc(74px + var(--sat,env(safe-area-inset-top)));z-index:80;width:86px;height:86px;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 0 0 3px rgba(47,134,200,.3),0 4px 14px rgba(0,0,0,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;pointer-events:none;color:#1d2133;font-weight:900}'
      + '.irwind[hidden]{display:none}.irwind svg{width:46px;height:46px;transition:transform .5s}.irwind span{font-size:13px;line-height:1.1}.irwind span b{font-size:17px;margin-left:2px}'
      + '@media (max-width:560px){.irwind{width:60px;height:60px;top:calc(64px + var(--sat,env(safe-area-inset-top)));right:calc(8px + var(--sar,env(safe-area-inset-right)))}.irwind svg{width:30px;height:30px}.irwind span{font-size:10.5px}.irwind span b{font-size:13px}}'
      + '@media (min-width:1000px) and (min-height:620px){.irwind{width:112px;height:112px;top:calc(120px + var(--sat,env(safe-area-inset-top)))}.irwind svg{width:60px;height:60px}.irwind span{font-size:16px}.irwind span b{font-size:22px}.hud .irc .sc .bn{font-size:19px;padding:2px 9px}.hud .irm .en{font-size:16px}}'
      + '.hud .irm .ln{margin-top:2px;font-size:13px;font-weight:800;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.hud .irm .pend{color:#c8891a}'
      // (2026-12-10 phone screenshot: 「あなたの番」 broke into one character a line in the narrow HUD) — narrow: one line, the words whole, the HUD's middle as wide as they need
      + '.hud:has(> .irc.nr) .irm{flex:none;max-width:none;padding:0 3px}.hud:has(> .irc.nr) .irm .ln{display:block;white-space:nowrap;word-break:keep-all;font-size:12px;max-width:30vw;text-overflow:ellipsis}'
      + '.hud .irc .olck{font-style:normal;font-size:12.5px;font-weight:900;color:#5b6272;font-variant-numeric:tabular-nums;margin-top:1px}.hud .irc .olck.run{color:#1f6fb0}.hud .irc .olck.low{color:#d23a3a}.hud .irc.nr .olck{font-size:11.5px}'
      + '.hud .irc.nr{gap:6px;padding:4px 8px 4px 6px;border-radius:14px}.hud .irc.nr .st{width:22px;height:22px}.hud .irc.nr .sc b{font-size:22px}.hud .irc.nr .sc small{font-size:11px}.hud .irc.nr .sk{display:flex;gap:2px;padding:0;border:0;margin-top:1px}.hud .irc.nr .sk svg{width:13px;height:13px}.hud .irc.nr .sk b{font-size:12.5px;color:#4a5060}.hud .irc.nr .sc b{line-height:.95}.hud .irc.nr .gb{width:30px;height:4px}.hud .irm .fl b{white-space:nowrap}'
      + '.irtoast{position:fixed;left:50%;top:calc(76px + var(--sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:90;width:max-content;max-width:min(92vw,560px);padding:11px 22px;border-radius:22px;background:#fff;color:#1d2133;font-weight:900;font-size:16px;box-shadow:0 0 0 3px #2f86c8,0 10px 26px rgba(0,0,0,.4);pointer-events:none;text-align:center;line-height:1.45;white-space:pre-line}.irtoast.good{color:#12684a;box-shadow:0 0 0 3px #1f7a55,0 10px 26px rgba(0,0,0,.4)}.irtoast.bad{color:#a8323a;box-shadow:0 0 0 3px #a8323a,0 10px 26px rgba(0,0,0,.4)}'
      + '.irpow{position:fixed;z-index:6;pointer-events:none;padding:4px 10px;border-radius:99px;background:rgba(20,22,34,.82);color:#fff;font-weight:900;font-size:14px;transform:translate(-50%,-160%);white-space:nowrap}'
      // the scoreboard on a computer (2026-12-09 ユーザー「こちらはもっと大きくみやすくして良いです」): about 1.6 times as big
      + '@media (min-width:1000px) and (min-height:620px){.hud .irc{gap:14px;padding:10px 20px 10px 12px;border-radius:26px}.hud .irc .st{width:48px;height:48px}'
      + '.hud .irc .olck{font-size:18px}.hud .irc .nm{font-size:17px;max-width:8em}.hud .irc .sc b{font-size:44px}.hud .irc .sc small{font-size:19px}'
      + '.hud .irc .sk{column-gap:5px;row-gap:5px;padding-left:14px;border-left-width:2px}.hud .irc .sk svg{width:28px;height:28px}.hud .irc .sk b{font-size:27px}.hud .irc .gb{width:72px;height:8px;border-radius:4px}'
      + '.hud .irm{padding:0 12px;max-width:30vw}.hud .irm .fl b{font-size:27px}.hud .irm .fl small{font-size:19px}.hud .irm .ru{font-size:16px}.hud .irm .ln{font-size:18px;margin-top:4px}'
      + '.irtoast{top:calc(112px + var(--sat,env(safe-area-inset-top)));font-size:20px;padding:14px 28px;max-width:min(80vw,720px)}}'
      + '.irflip{position:fixed;right:calc(12px + var(--sar,env(safe-area-inset-right)));bottom:calc(150px + var(--sab,env(safe-area-inset-bottom)));z-index:20;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#1d2133;box-shadow:0 3px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}.irflip svg{width:24px;height:24px}.irflip.irview{bottom:calc(150px + var(--sab,env(safe-area-inset-bottom)))}@media (max-width:600px){.irflip,.irflip.irview{bottom:calc(92px + var(--sab,env(safe-area-inset-bottom)))}}'
      // 特別な石: the stone picker (a row of chips at the bottom; the chosen one lit in its colour, the stones left on the right)
      + '.hud .hm .irph{display:inline-block;white-space:normal}.hud .ln.hm:has(.irph){white-space:normal;text-wrap:balance}'
      + '.irsp{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + var(--sab,env(safe-area-inset-bottom)));z-index:21;display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:18px;background:rgba(255,255,255,.94);box-shadow:0 4px 16px rgba(0,0,0,.22);font-family:inherit;max-width:calc(100vw - 16px)}'
      + '.irsp[hidden]{display:none}.irsp button{border:0;background:#eef2f7;color:#1d2133;border-radius:12px;padding:6px 10px;font:inherit;font-weight:800;font-size:13px;display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}'
      + '.irsp button i{width:16px;height:16px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}.irsp button.on i{background:#fff!important}.irsp button.on{background:var(--c);color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.9),0 0 12px var(--c)}'
      + '.irsp button:disabled{opacity:.38;cursor:default}.irsp .lf{font-weight:900;font-size:12px;color:#5b6478;padding:0 4px 0 2px;white-space:nowrap}'
      + '@media (max-width:600px){.irsp{bottom:calc(10px + var(--sab,env(safe-area-inset-bottom)));gap:4px;padding:5px 6px}.irsp button{padding:6px 7px;font-size:11.5px;gap:4px}.irsp button i{width:13px;height:13px}.irsp .nm{display:none}.irsp button.on .nm,.irsp button.no .nm{display:inline}}';
    document.head.appendChild(css);
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const HK = 'atlas-icereversi-howto';
    const howtoOn = () => { try { return localStorage.getItem(HK) !== 'off'; } catch (e) { return true; } };
    let cardEl = null;
    // the three pictures: the pull, the slide from the rim, the sandwich
    // the three pictures, animated (2026-12-08 ユーザー「最初の説明書きをゴルフのようにアニメーション付きで」): 1 press and pull back
    // (the finger draws away, the arrow grows the other way) · 2 let go: the disc slides in from the rim and stops in a cell ·
    // 3 a black disc slides up beside a white one: it is sandwiched and flips. One 2.8 s loop each.
    function howtoCard(done) { cardEl = howCardM(lang, t, () => { cardEl = null; done && done(); }); }
    let toastEl = null, toastT = 0;
    function toast(m, kind, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'irtoast' + (kind ? ' ' + kind : ''); toastEl.dir = lang === 'ar' ? 'rtl' : 'ltr'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || Math.max(1700, m.length * 70)); }
    const powEl = document.createElement('div'); powEl.className = 'irpow'; powEl.hidden = true; document.body.appendChild(powEl);
    // the blizzard (種目 吹雪): a dial at the top right — an arrow along the wind as the board is seen now, its strength 1–5 — and a
    // light, steady snow over the board drifting with it (2026-12-09 user 「見た目は派手にしなくても」: soft round flakes, few)
    let windEl = null, windRaf = 0, snow = null, windNow = null, windDraw = [0, 0];
    const WIND_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="irwg" x1="0" x2="1"><stop offset="0" stop-color="#7cc4f0" stop-opacity=".35"/><stop offset="1" stop-color="#1f7fc4"/></linearGradient></defs>'
      + '<path d="M6 20h22v-8l15 12-15 12v-8H6z" fill="url(#irwg)" stroke="#1d5f93" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 14h9M2 34h11" stroke="#7cc4f0" stroke-width="2.4" stroke-linecap="round"/></svg>';
    function windUI() {
      const w = ev === 'wind' && !over && !stopped ? G.wind : null; windNow = w;
      if (!w) { if (windEl) windEl.hidden = true; return; }
      if (!windEl) { windEl = document.createElement('div'); windEl.className = 'irwind'; windEl.innerHTML = WIND_SVG + '<span></span>'; document.body.appendChild(windEl); }
      windEl.hidden = false; windEl.querySelector('span').innerHTML = `${esc(evx(lang, 'wind'))}<b>${E.windLv(w)}</b>`;
      windEl.title = evx(lang, 'wind') + ' ' + E.windLv(w);
      windAim(); snowOn();
    }
    // the arrow's angle on the screen (the board can be turned): the board's centre and a point down the wind, projected
    function windAim() {
      if (!windEl || !windNow || windEl.hidden) return;
      const v = Math.hypot(windNow[0], windNow[1]) || 1, [a0, b0] = wx(N / 2, N / 2), [a1, b1] = wx(N / 2 + windNow[0] / v, N / 2 + windNow[1] / v);
      const p0 = T3.project(a0, b0, Y), p1 = T3.project(a1, b1, Y), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI;
      const svg = windEl.querySelector('svg'), k = 'rotate(' + ang.toFixed(1) + 'deg)'; if (svg.style.transform !== k) svg.style.transform = k;
    }
    // (2026-12-09 ユーザー「吹雪：フレームレートが低いので60で」「風っぽいアニメーションも」「あまり風の効果を感じられない」): every
    // frame; the snow driven hard down the wind in gusts, and gust streaks — long soft ribbons of blown snow skimming the ice along it
    const gustTex = () => texOf('irGust', 256, 32, (x, w, h) => { for (let i = 0; i < w; i++) { const u = i / (w - 1), a = Math.pow(Math.sin(Math.PI * u), 1.6) * (.55 + .45 * u), g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(240,250,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, h); } });
    const GEO_GUST = (() => { const q = new TH.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; })();
    function snowOn() {
      if (snow || stopped) return;
      const n = T3.lite ? 110 : 220, pos = new Float32Array(n * 3), vel = new Float32Array(n * 2), SP = N * K * .62, H = K * 3.2, [cx, cz] = wx(N / 2, N / 2);
      for (let i = 0; i < n; i++) { pos[i * 3] = cx + (Math.random() * 2 - 1) * SP; pos[i * 3 + 1] = Y + Math.random() * H; pos[i * 3 + 2] = cz + (Math.random() * 2 - 1) * SP; vel[i * 2] = Math.random() * 6.3; vel[i * 2 + 1] = .6 + Math.random() * .8; }
      const geo = new TH.BufferGeometry(); geo.setAttribute('position', new TH.BufferAttribute(pos, 3));
      // (2026-12-09 ユーザー「雪の粒：全部同じ明るさなのが違和感」: each flake its own brightness and size — most faint and small, a few bright and near)
      const col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const u = Math.random(), br = .38 + .62 * Math.pow(u, 1.3); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = br; }
      geo.setAttribute('color', new TH.BufferAttribute(col, 4));   // (RGBA: the alpha is the flake's brightness — on the white rink a dim flake is fainter, not grey)
      // (2026-12-09 ユーザー「雪の粒がベクター感強いのでぼんやりさせてブラーな感じに」: a soft gaussian flake — no hard core, no rim)
      const tex = texOf('irSnowSoft', 64, 64, (x, w) => { const c = w / 2, g = x.createRadialGradient(c, c, 0, c, c, c); for (let k = 0; k <= 8; k++) { const u = k / 8; g.addColorStop(u, `rgba(250,253,255,${(Math.exp(-u * u * 5) - Math.exp(-5)) / (1 - Math.exp(-5))})`); } x.fillStyle = g; x.fillRect(0, 0, w, w); });
      const mat = new TH.PointsMaterial({ map: tex, size: K * .4, sizeAttenuation: true, transparent: true, opacity: .85, depthWrite: false, toneMapped: false, color: 0xf4fbff, vertexColors: true });
      // three sizes of flake (three draws of the one buffer): many small, some middling, a few big near ones
      const pts = new TH.Group(), cut = [0, Math.round(n * .55), Math.round(n * .87), n];
      [.7, 1, 1.55].forEach((k, j) => { const m = j ? mat.clone() : mat; m.size = K * .4 * k; const p = new TH.Points(geo, m); p.geometry = geo; p.renderOrder = 7; p.frustumCulled = false; p.userData.r = [cut[j], cut[j + 1] - cut[j]]; pts.add(p); });
      pts.children.forEach(p => { p.onBeforeRender = () => geo.setDrawRange(p.userData.r[0], p.userData.r[1]); });
      board.add(pts);
      // the gust streaks: each a ribbon lying along the wind a little above the ice, sliding down it while it fades in and out
      const NG = T3.lite ? 10 : 18, gusts = [];
      const reset = (g, fresh) => { g.t = fresh ? Math.random() : 0; g.life = 1.1 + Math.random() * 1.2; g.len = K * (2 + Math.random() * 3); g.wd = K * (.14 + Math.random() * .22); g.h = Y + K * (.06 + Math.random() * .4);
        g.ox = (Math.random() * 2 - 1) * SP * .9; g.oz = (Math.random() * 2 - 1) * SP * .9; g.sp = .8 + Math.random() * .7; g.a = .22 + Math.random() * .22; };
      for (let i = 0; i < NG; i++) { const m = new TH.Mesh(GEO_GUST, new TH.MeshBasicMaterial({ map: gustTex(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: TH.DoubleSide }));
        m.renderOrder = 6; m.frustumCulled = false; board.add(m); const g = { m }; reset(g, true); gusts.push(g); }
      snow = { pts, pos, vel, n, SP, H, cx, cz, gusts, last: performance.now(), clock: 0 };
      const step = now => {
        windRaf = 0; if (stopped || !snow) return;
        const d = Math.min(.05, (now - snow.last) / 1000), w = windNow || [0, 0]; snow.last = now; snow.clock += d;
        windDraw[0] += (w[0] - windDraw[0]) * Math.min(1, d * 1.5); windDraw[1] += (w[1] - windDraw[1]) * Math.min(1, d * 1.5);
        const [ux, uz] = (() => { const [a0, b0] = wx(0, 0), [a1, b1] = wx(windDraw[0], windDraw[1]); return [a1 - a0, b1 - b0]; })();
        const wl = Math.hypot(ux, uz), dx = wl ? ux / wl : 1, dz = wl ? uz / wl : 0, sw = Math.min(1, wl / (K * E.W_MAX)), drift = K * (1.4 + 4.6 * sw), gust = .75 + .45 * Math.sin(snow.clock * 1.3) + .2 * Math.sin(snow.clock * 3.7);
        const vis = windNow ? 1 : 0; mat.opacity += (.85 * vis - mat.opacity) * Math.min(1, d * 2); for (const p of pts.children) p.material.opacity = mat.opacity;
        for (let i = 0; i < snow.n; i++) {
          const j = i * 3; vel[i * 2] += d * 1.7;
          pos[j] += (dx * drift * gust + Math.sin(vel[i * 2]) * K * .18) * d; pos[j + 2] += (dz * drift * gust + Math.cos(vel[i * 2] * .8) * K * .18) * d; pos[j + 1] -= K * vel[i * 2 + 1] * d;
          if (pos[j + 1] < Y) pos[j + 1] += snow.H;
          if (pos[j] < snow.cx - snow.SP) pos[j] += 2 * snow.SP; else if (pos[j] > snow.cx + snow.SP) pos[j] -= 2 * snow.SP;
          if (pos[j + 2] < snow.cz - snow.SP) pos[j + 2] += 2 * snow.SP; else if (pos[j + 2] > snow.cz + snow.SP) pos[j + 2] -= 2 * snow.SP;
        }
        geo.attributes.position.needsUpdate = true;
        const yaw = Math.atan2(-dz, dx), str = Math.min(1, sw * 1.3 + .3);
        for (const g of snow.gusts) {
          g.t += d / g.life; if (g.t >= 1) reset(g, false);
          const f = Math.sin(Math.PI * g.t), run = (g.t - .5) * (drift * 1.6 * g.sp * g.life + K * 1.5);
          g.m.position.set(snow.cx + g.ox + dx * run, g.h, snow.cz + g.oz + dz * run); g.m.rotation.y = yaw; g.m.scale.set(g.len * (.7 + .5 * f), 1, g.wd);
          g.m.material.opacity = g.a * f * str * mat.opacity / .85;
        }
        windAim(); if (T3.redraw) T3.redraw(); else kick(40);   // (a frame without re-rendering the shadows: the snow casts none)
        if (!windNow && mat.opacity < .02) { snowOff(); return; }
        windRaf = requestAnimationFrame(step);
      };
      windRaf = requestAnimationFrame(step);
    }
    function snowOff() { cancelAnimationFrame(windRaf); windRaf = 0; if (!snow) return; board.remove(snow.pts); snow.pts.children[0].geometry.dispose(); snow.pts.children.forEach(p => p.material.dispose()); for (const g of snow.gusts) { board.remove(g.m); g.m.material.dispose(); } snow = null; }
    // the scoreboard (2026-12-08 ユーザー「上部の表示が小さい、点数・残り石数がわかりやすいUIに」): a card a side — the stone, the
    // name, the score big, the stones left as a number and a gauge; the side to flick lifted with a blue ring
    const STONE = p => p === 1 ? 'radial-gradient(circle at 34% 30%,#6a6d78 0,#2a2c33 38%,#0d0e12 72%)' : 'radial-gradient(circle at 34% 30%,#fff 0,#f1f1ec 45%,#c9cac4 100%)';
    const STACK = '<svg viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="15" rx="7" ry="2.6" fill="#9aa6b8"/><ellipse cx="10" cy="12.6" rx="7" ry="2.6" fill="#c7d0dc"/><ellipse cx="10" cy="10.2" rx="7" ry="2.6" fill="#9aa6b8"/><ellipse cx="10" cy="7.8" rx="7" ry="2.6" fill="#e9eef4" stroke="#9aa6b8" stroke-width=".8"/></svg>';
    function hud() {
      if (stopped || !ctx.hud) return;
      // (the points: the board's, the double takeout's bonus and the ends already played)
      const X = G.x, p0 = E.points(G.board, rules), pt = [p0[0] + (X ? X.bonus[1] + X.bank[1] : 0), p0[1] + (X ? X.bonus[2] + X.bank[2] : 0)], turn = over ? 0 : G.turn;
      const SE = E.STOCK / (ends2 ? 2 : 1), PER = 2 * SE;
      const narrow = innerWidth <= 560;
      const unit = tx('pts', { n: '\u0001' }).split('\u0001');
      // online: each side's time beside its points (the side to flick: its reserve once the free seconds are gone)
      const cks = online && M.clocked ? M.clocks() : null, tm = online && !over ? M.toMove() : -1;
      const ckOf = p => { if (!cks) return ''; const ms = cks[p - 1], run = tm === p - 1 && M.free() <= 0, sec = Math.ceil(ms / 1000); return `<em class="olck${run ? ' run' : ''}${run && ms <= 15000 ? ' low' : ''}">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</em>`; };
      const card = p => {
        const n = G.left[p], lab = it('stock', { n });
        return `<span class="irc${turn === p ? ' on' : ''}${narrow ? ' nr' : ''}"><i class="st" style="background:${STONE(p)}"></i>`
          + `<span class="cv">${narrow ? '' : `<span class="nm">${esc(nameOf(p))}</span>`}<span class="sc">${unit[0] ? `<small>${esc(unit[0])}</small>` : ''}<b>${pt[p - 1]}</b>${unit[1] ? `<small>${esc(unit[1])}</small>` : ''}${X && X.bonus[p] ? `<em class="bn" title="${esc(evx(lang, 'bonus'))}">+${X.bonus[p]}</em>` : ''}</span>${ckOf(p)}`
          + (narrow ? `<span class="sk" title="${esc(lab)}" aria-label="${esc(lab)}">${STACK}<b>${n}</b></span></span></span>` : `</span><span class="sk" title="${esc(lab)}" aria-label="${esc(lab)}">${STACK}<b>${n}</b><span class="gb"><span style="width:${Math.round(100 * n / SE)}%"></span></span></span></span>`);
      };
      const pend = !over && G.turn && E.pendingOf(G.board, G.n, rules);
      const kA = Math.min(2 * E.STOCK, G.n + (over ? 0 : 1)), eN = ends2 ? Math.floor((Math.max(1, kA) - 1) / PER) : 0, k = kA - eN * PER;
      const endTag = ends2 ? `<small class="en">${esc(evx(lang, 'endN', { n: eN + 1 }))}</small>` : '';
      const evTag = wall ? it('ru.wall') : pro ? it('ru.pro') : ev ? sizeName(kind, lang) : '';
      const sub = narrow ? `${endTag}<span class="fl"><b>${k}</b><small>/${PER}</small></span>` : `${endTag}<span class="fl"><b>${esc(tx('flick', { n: k }))}</b><small> / ${PER}</small></span>${evTag ? `<small class="ru">${esc(evTag)}</small>` : ''}`;
      const line = pend ? `<span class="ln hm pend">${esc(plain(it('pr.pend', { c: cname(pend), o: cname(3 - pend) })))}</span>` : msg ? `<span class="ln hm">${phr(msg)}</span>` : '';
      const Lp = pvp ? 1 : 3 - youC, Rp = 3 - Lp;   // (vs the AI / online: the opponent left, you right — as crokinole)
      ctx.hud(card(Lp) + `<span class="irm">${sub}${line}</span>` + card(Rp));
      windUI(); spSync();
    }
    const say = m => { msg = m || ''; hud(); };
    // (2026-12-09 ユーザー「石の説明：折り返しが自然になるように」): a line of words wraps only between its phrases — each clause up to
    // 、。，：! etc. kept whole as an inline block (a clause longer than the line still wraps inside), the lines balanced
    function phr(m) { return String(m).split(/(?<=[、。，．！？：；,!?:;])/).filter(c => c.trim()).map(c => (/^\s/.test(c) ? ' ' : '') + `<span class="irph">${esc(c.trim())}</span>`).join(''); }

    /* ---------- the AI ---------- */
    let worker = null, wid = 0; const pend = {};
    if (!tour && !online) try { worker = new Worker('../board/icereversi/worker.js?v=30'); worker.onmessage = e => { const d = e.data || {}, f = pend[d.id]; if (f) { delete pend[d.id]; f(d.res || null); } }; worker.onerror = () => { worker = null; Object.keys(pend).forEach(k => { const f = pend[k]; delete pend[k]; f(null); }); }; } catch (e) { worker = null; }
    function think(b, p, lv) {
      const seed = (Math.random() * 2 ** 31) | 0, left = G.left[p], o = { n: G.n, crack: G.x && G.x.crack ? Array.from(G.x.crack) : null, wind: G.wind || null, sp: spLeft(p), frz: G.x && G.x.frz ? Array.from(G.x.frz) : null };
      return new Promise(res => {
        const local = () => setTimeout(() => res(E.think(b, p, lv, seed, left, rules, Object.assign({}, o, { crack: o.crack ? Uint8Array.from(o.crack) : null, frz: o.frz ? Uint8Array.from(o.frz) : null }))), 30);
        if (!worker) return local();
        const id = ++wid; pend[id] = r => r ? res(r) : local();
        worker.postMessage({ id, b: Array.from(b), p, lv, seed, left, rules, o });
        setTimeout(() => { if (pend[id]) { delete pend[id]; local(); } }, 12000);
      });
    }

    /* ---------- playing a flick back ---------- */
    // a disc over the edge (or into a corner hole): it tips over, drops into the water with a splash and sinks
    const fx = new Set();   // running effects (splashes, sinking discs): each a step(now) → false when done
    let fxRaf = 0;
    function fxRun() { if (fxRaf) return; const step = () => { fxRaf = 0; if (stopped) return; const now = performance.now(); fx.forEach(f => { if (!f(now)) fx.delete(f); }); kick(80); if (fx.size) fxRaf = requestAnimationFrame(step); }; fxRaf = requestAnimationFrame(step); }
    // the plop (2026-12-08 ユーザー「落ちる時のアニメーション（ぽちゃん感、水飛沫など）を凝ったものに」): a crown of droplets
    // thrown up round the hole the disc punched, a column of water rising out of it and falling back (dropping one last bead),
    // a patch of foam, three ripples running out one after another, and a few bubbles coming up as the disc goes down
    function splash(x, y, big) {
      const [a, b] = wx(x, y), WY = U.WY, t0 = performance.now(), parts = [], R0 = E.R * K;
      const ripT = texOf('ripple', 256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);   // a ripple: a bright crest, a dark trough inside it
          g.addColorStop(0, 'rgba(0,20,40,0)'); g.addColorStop(.62, 'rgba(0,20,40,0)'); g.addColorStop(.76, 'rgba(0,25,45,.35)'); g.addColorStop(.86, 'rgba(235,248,255,.95)'); g.addColorStop(.93, 'rgba(200,235,255,.35)'); g.addColorStop(1, 'rgba(200,235,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
      const foamT = texOf('foam', 256, 256, (x, w) => { let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   // churned foam: clots, thinner towards its edge
          for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * w * .45, rr = w * (.012 + .045 * r() * (1 - d / w * 1.6)); x.globalAlpha = .18 + .4 * r() * (1 - d / (w * .5)); x.fillStyle = '#f4fbff'; x.beginPath(); x.arc(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, Math.max(1, rr), 0, 7); x.fill(); } });
      const mk = (geo, col, op, map) => { const m = MAT.splash.clone(); m.color.setHex(col); m.opacity = op; if (map) { m.map = map; m.depthWrite = false; } own.add(m); const o = new TH.Mesh(geo, m); o.renderOrder = 5; board.add(o); parts.push(o); return o; };
      const foam = mk(GEO.dot, 0xffffff, .9, foamT); foam.position.set(a, WY + .004, b); foam.scale.setScalar(R0 * 1.1);
      const rings = [0, .17, .38].map(d => { const r = mk(GEO.dot, 0xffffff, 0, ripT); r.position.set(a, WY + .008, b); r.userData.d = d; return r; });
      const n = big ? 22 : 16, drops = [];
      for (let i = 0; i < n; i++) {   // the crown: thrown out and up, the bigger ones slower
        const an = (i + Math.random() * .6) / n * Math.PI * 2, sz = .016 + Math.random() * .03, sp = (.45 + Math.random() * 1.1) * (1.2 - sz * 10);
        const d = mk(GEO.drop, 0xf2fbff, .92); d.position.set(a + Math.cos(an) * R0 * .8, WY + .02, b + Math.sin(an) * R0 * .8); d.scale.setScalar(sz);   // (from the first frame: a new mesh is scale 1, a big blob, until its first step)
        d.userData = { vx: Math.cos(an) * sp, vz: Math.sin(an) * sp, vy: 1.3 + Math.random() * 1.3, s: sz, wet: false, t: Math.random() * .04 }; drops.push(d);
      }
      const jet = mk(GEO.drop, 0xe6f5ff, .9); jet.position.set(a, WY, b); jet.scale.set(.001, .001, .001);
      let bead = null, last = t0, blips = 0;
      const bub = []; for (let i = 0; i < (big ? 6 : 4); i++) bub.push({ t: .55 + i * .2 + Math.random() * .15, x: a + (Math.random() - .5) * R0 * .9, z: b + (Math.random() - .5) * R0 * .9, m: null });
      fx.add(now => {
        const s = (now - t0) / 1000 * speedUp, dt = Math.min(.05, (now - last) / 1000) * speedUp; last = now;
        // foam: spreads and thins out
        foam.scale.setScalar(R0 * (1.1 + 1.2 * Math.min(1, s / 1.2))); foam.rotation.y = s * .3; foam.material.opacity = .9 * Math.max(0, 1 - s / 1.8);
        rings.forEach(r => { const k = (s - r.userData.d) / 1.05; if (k < 0) return; const e = 1 - (1 - Math.min(1, k)) ** 2; r.scale.setScalar(R0 * (.8 + 3.4 * e)); r.material.opacity = k < 1 ? (1 - k) * (r.userData.d ? .7 : 1) : 0; });
        drops.forEach(d => { const u = d.userData; if (d.visible === false || s < u.t) return; u.vy -= 9 * dt; d.position.x += u.vx * dt; d.position.z += u.vz * dt; d.position.y += u.vy * dt;
          d.scale.set(u.s, u.s * (1 + Math.min(1.4, Math.abs(u.vy) * .35)), u.s);
          if (d.position.y <= WY && u.vy < 0) { d.visible = false; } });
        // the column: up for 0.2 s after the plop, then back down; it throws off a bead at the top
        const js = s - .16; if (js > 0 && js < .55) { const k = js / .55, h = Math.sin(Math.PI * Math.min(1, k)) * (big ? .34 : .27); jet.scale.set(.045 * (1 - k * .4), Math.max(.001, h), .045 * (1 - k * .4)); jet.position.y = WY + h * .45; if (!bead && k > .45) { bead = mk(GEO.drop, 0xf2fbff, .95); bead.position.set(a, WY + h * .9, b); bead.userData = { vy: .9 }; bead.scale.setScalar(.03); } } else if (js >= .55) jet.visible = false;
        if (bead && bead.visible) { const u = bead.userData; u.vy -= 9 * dt; bead.position.y += u.vy * dt; if (bead.position.y <= WY) { bead.visible = false; const r = mk(GEO.dot, 0xffffff, .5, ripT); r.position.set(a, WY + .009, b); r.scale.setScalar(.06); r.userData.d = js + .16; rings.push(r); SND.drip(); } }
        // bubbles: a little ring that swells and pops
        bub.forEach(q => { const k = (s - q.t) / .35; if (k < 0) return; if (!q.m) { q.m = mk(GEO.ring, 0xffffff, .7); q.m.position.set(q.x, WY + .01, q.z); if (blips++ < 3) SND.bubble(); } if (k < 1) { q.m.scale.setScalar(.025 + .05 * k); q.m.material.opacity = .75 * (1 - k * k); } else q.m.visible = false; });
        if (s > 2.4) { parts.forEach(o => { board.remove(o); o.material.dispose(); own.delete(o.material); }); return false; }
        return true;
      });
      fxRun(); SND.fall();
    }
    // the chain (2026-12-09 user 「連鎖して消える時は派手目な、そして氷とか雪っぽい感じで派手なエフェクトを」): where a knocked disc
    // sets off flips, and on each disc the chain turns, a burst of ice and snow — a flash of light, a ring of frost racing out
    // over the ice, ice shards thrown up and tumbling, snowflakes swirling up and drifting down. lvl: the chain's wave (1, 2 …),
    // bigger the further the chain has run; big: the disc that sets it off.
    const flakeT = () => blurTex('irFlakeB', 128, (x, w) => { const c = w / 2; x.translate(c, c); x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.shadowColor = 'rgba(20,110,190,.95)'; x.shadowBlur = 10;
      for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * Math.PI / 3); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -c * .84); x.stroke(); x.lineWidth = 5; [.38, .6].forEach(f => { x.beginPath(); x.moveTo(0, -c * f); x.lineTo(-c * .18, -c * (f + .16)); x.moveTo(0, -c * f); x.lineTo(c * .18, -c * (f + .16)); x.stroke(); }); x.restore(); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); }, 6);
    // a shard of ice as a soft glint: a long thin diamond, pale, blurred
    const shardT = () => blurTex('irShardB', 128, (x, w) => { const c = w / 2; const g = x.createLinearGradient(c, c * .2, c, c * 1.8); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(190,235,255,.85)'); g.addColorStop(1, 'rgba(120,200,250,.7)'); x.fillStyle = g; x.beginPath(); x.moveTo(c, c * .15); x.lineTo(c + c * .26, c * .9); x.lineTo(c, c * 1.85); x.lineTo(c - c * .26, c * .9); x.closePath(); x.fill(); }, 5);
    const glintT = () => texOf('irGlint', 128, 128, (x, w) => { const c = w / 2, g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(210,240,255,.9)'); g.addColorStop(.5, 'rgba(120,200,255,.25)'); g.addColorStop(1, 'rgba(120,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
      x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.85)'; [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].forEach((a, i) => { x.save(); x.translate(c, c); x.rotate(a); x.beginPath(); const L = i < 2 ? c * .98 : c * .6, W = i < 2 ? 3.2 : 2; x.moveTo(-L, 0); x.lineTo(0, -W); x.lineTo(L, 0); x.lineTo(0, W); x.closePath(); x.fill(); x.restore(); }); });
    const frostT = () => blurTex('irFrostRingB', 256, (x, w) => { const c = w / 2; let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const g = x.createRadialGradient(c, c, c * .55, c, c, c); g.addColorStop(0, 'rgba(220,245,255,0)'); g.addColorStop(.6, 'rgba(225,246,255,.55)'); g.addColorStop(.82, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(200,235,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.6; for (let i = 0; i < 70; i++) { const a = r() * 6.283, r0 = c * (.62 + r() * .2), L = c * (.06 + r() * .14); x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a + (r() - .5) * .2) * (r0 + L), c + Math.sin(a + (r() - .5) * .2) * (r0 + L)); x.stroke(); } }, 5);

    // 特別な石: the burst (a flash of warm light and the ice's shards thrown out) and the magnet (red and blue rings drawn in)
    function spFx(k, px, pz) {
      const R0 = E.R * K, WYt = Y + .012, t0 = performance.now(), parts = [], mats = [];
      if (k === 'burst') { SND.pop(); frostBurst(px, pz, 4, true); }
      else if (k === 'ghost') SND.shade();
      else SND.pull();
      const flash = new TH.SpriteMaterial({ map: glintT(), color: new TH.Color(SP_COL[k]), transparent: true, opacity: .55, depthWrite: false, blending: TH.AdditiveBlending }); mats.push(flash);
      const fl = new TH.Sprite(flash); fl.position.set(px, WYt + R0 * .6, pz); fl.renderOrder = 7; board.add(fl); parts.push(fl);
      const rings = (k === 'mag' ? [0xe0453f, 0x3a6ee0, 0xe0453f] : []).map((c, i) => { const m = new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: TH.AdditiveBlending }); mats.push(m); const o = new TH.Mesh(GEO.ring, m); o.position.set(px, WYt + i * .002, pz); o.renderOrder = 6; board.add(o); parts.push(o); return { o, d: i * .14 }; });
      fx.add(now => {
        const s = (now - t0) / 1000 * speedUp;
        { const q = Math.min(1, s / .45); fl.scale.setScalar(R0 * (k === 'burst' ? 2 + 4.5 * Math.sin(Math.PI * Math.min(1, q * 1.2)) : 4.5 * (1 - q) + 1.5)); flash.opacity = .55 * (1 - q); }
        rings.forEach(({ o, d }) => { const q = Math.max(0, Math.min(1, (s - d) / .6)), e = 1 - (1 - q) ** 2; o.scale.setScalar(R0 * (k === 'burst' ? .8 + 4.8 * e : 5.2 - 4 * e)); o.material.opacity = q > 0 ? .4 * Math.sin(Math.PI * q) : 0; });
        if (s > 1) { parts.forEach(o => board.remove(o)); mats.forEach(m => m.dispose()); return false; }
        return true;
      });
      fxRun();
    }
    function frostBurst(px, pz, lvl, big) {
      const t0 = performance.now(), parts = [], WYt = Y + .01, P = Math.min(1.8, .75 + .25 * lvl) * (big ? 1.25 : 1), R0 = E.R * K;
      const add = o => { o.renderOrder = 6; board.add(o); parts.push(o); return o; };
      const sprite = (map, col, op, add2) => { const m = new TH.SpriteMaterial({ map, color: col, transparent: true, opacity: op, depthWrite: false, blending: add2 ? TH.AdditiveBlending : TH.NormalBlending }); own.add(m); return add(new TH.Sprite(m)); };
      const glint = sprite(glintT(), 0xffffff, .75, true), halo = sprite(glintT(), 0x3fa8ea, .55); glint.position.set(px, WYt + R0 * .6, pz); halo.position.set(px, WYt + R0 * .5, pz);
      const rm = MAT.splash.clone(); rm.map = frostT(); rm.color.setHex(0x8fd8ff); rm.opacity = .6; rm.depthWrite = false; own.add(rm); const ring = add(new TH.Mesh(GEO.dot, rm)); ring.position.set(px, WYt, pz);
      const ring2 = add(new TH.Mesh(GEO.dot, rm.clone())); own.add(ring2.material); ring2.position.set(px, WYt + .002, pz);
      const SHOP = .62;   // (the shards: translucent, blurred sprites)
      const sh = [], fl = [], nS = Math.round(9 * P), nF = Math.round(16 * P);
      for (let i = 0; i < nS; i++) { const an = (i + Math.random() * .7) / nS * Math.PI * 2, sp = (.7 + Math.random() * 1.1) * K * 3.2 * P, o = sprite(shardT(), i % 2 ? 0xffffff : 0xbfeaff, SHOP);
        o.position.set(px, WYt + .02, pz); const z = K * (.2 + Math.random() * .18); o.scale.set(z * .7, z, 1); o.material.rotation = Math.random() * 6;
        o.userData = { vx: Math.cos(an) * sp, vz: Math.sin(an) * sp, vy: K * (3 + Math.random() * 3.5) * P, sx: (Math.random() - .5) * 9 }; sh.push(o); }
      for (let i = 0; i < nF; i++) { const an = Math.random() * Math.PI * 2, sp = (.25 + Math.random() * .9) * K * 2.2 * P, o = sprite(flakeT(), i % 3 ? 0xffffff : 0xa8e2ff, 0);
        o.position.set(px + Math.cos(an) * R0 * .5, WYt + .05, pz + Math.sin(an) * R0 * .5); const sz = K * (.22 + Math.random() * .22) * (big ? 1.2 : 1); o.scale.set(sz, sz, 1);
        o.userData = { vx: Math.cos(an) * sp, vz: Math.sin(an) * sp, vy: K * (1.8 + Math.random() * 2.6) * P, sz, spin: (Math.random() - .5) * 5, t: Math.random() * .25, ph: Math.random() * 6 }; fl.push(o); }
      let last = t0;
      fx.add(now => {
        const s = (now - t0) / 1000 * speedUp, dt = Math.min(.05, (now - last) / 1000) * speedUp; last = now;
        { const k = Math.min(1, s / .32); glint.scale.setScalar(R0 * (1.2 + 5 * P * Math.sin(Math.PI * Math.min(1, k * 1.15)))); glint.material.opacity = .75 * (1 - k); glint.material.rotation = s * 2; const k2 = Math.min(1, s / .55); halo.scale.setScalar(R0 * (2 + 7 * P * (1 - (1 - k2) ** 2))); halo.material.opacity = .55 * (1 - k2); }
        { const k = Math.min(1, s / .75), e = 1 - (1 - k) ** 3; ring.scale.setScalar(R0 * (.6 + 4.4 * e * P)); ring.material.opacity = .6 * (1 - k); ring.rotation.y = s; }
        { const k = Math.max(0, Math.min(1, (s - .12) / .9)), e = 1 - (1 - k) ** 2; ring2.scale.setScalar(R0 * (.4 + 2.6 * e * P)); ring2.material.opacity = k > 0 ? .45 * (1 - k) : 0; ring2.rotation.y = -s * 1.4; }
        sh.forEach(o => { const u = o.userData; if (!o.visible) return; u.vy -= 9.5 * K * 3 * dt; o.position.x += u.vx * dt; o.position.z += u.vz * dt; o.position.y += u.vy * dt; o.material.rotation += u.sx * dt;
          if (o.position.y < WYt) { o.position.y = WYt; u.vy = -u.vy * .3; u.vx *= .6; u.vz *= .6; } });
        { const op = SHOP * Math.max(0, 1 - Math.max(0, s - .7) / .6); sh.forEach(o => { o.material.opacity = op; }); }
        fl.forEach(o => { const u = o.userData, q = s - u.t; if (q < 0) return; u.vy = Math.max(-K * .55, u.vy - K * 6 * dt); u.vx *= 1 - 1.6 * dt; u.vz *= 1 - 1.6 * dt;
          o.position.x += (u.vx + Math.sin(q * 3 + u.ph) * K * .25) * dt; o.position.z += (u.vz + Math.cos(q * 2.6 + u.ph) * K * .25) * dt; o.position.y += u.vy * dt;
          o.material.rotation += u.spin * dt; o.material.opacity = .7 * Math.min(1, q / .12) * Math.max(0, 1 - Math.max(0, q - .9) / .8); });
        if (s > 2.2) { parts.forEach(o => { board.remove(o); }); [rm, ring2.material, glint.material, halo.material, ...fl.map(o => o.material), ...sh.map(o => o.material)].forEach(m => { m.dispose(); own.delete(m); }); return false; }
        return true;
      });
      fxRun();
    }
    // cracking ice (種目 ひび割れ): each rest of a flicked disc cracks its cell — 1, 2: white fractures in the clear ice, the second
    // denser with a milky sheet; the CRACK-th breaks it into a hole of dark water with a broken rim (engine CRACK / HOLE_R).
    // Pictures drawn once per (level, variant); a cell keeps its variant. marks[q] = { m: mesh, lv }
    const marks = new Array(64).fill(null), CRK_V = 4;
    // (2026-12-09 ユーザー「ひび割れ感はもっとベクター感を抑えて」: no outlined lines — a fracture as the lake's own: a pulverised
    // white bruise, straight-ish cracks with sharp kinks whose width and brightness vary along them, a milky fracture plane beside
    // each (drawn small and scaled up: soft), hairlines off them, and a grain over it all that breaks every edge into the ice's texture)
    const crackTex = (lv, v) => texOf('irCrk' + lv + '_' + v, 512, 512, (x, w) => {
      let sd = 97 + v * 131 + lv * 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, c = w / 2;
      const paths = [];
      const branch = (x0, y0, a, L, wd, d) => { const pts = [[x0, y0, wd]]; let px = x0, py = y0, aa = a; const n = 10 + Math.floor(r() * 8);
        for (let i = 0; i < n; i++) { aa += (r() < .18 ? (r() - .5) * .9 : (r() - .5) * .16); const st = L / n * (.6 + r() * .8); px += Math.cos(aa) * st; py += Math.sin(aa) * st; pts.push([px, py, wd * (1 - .75 * (i + 1) / n) * (.6 + r() * .7)]);
          if (d < 1 && i > 2 && r() < (lv > 1 ? .12 : .07)) branch(px, py, aa + (r() < .5 ? 1 : -1) * (.35 + r() * .5), L * (.35 + r() * .3), wd * .6, d + 1); }
        paths.push({ pts, d, side: r() < .5 ? 1 : -1 }); };
      const nB = lv > 1 ? 5 + (v % 2) : 3, L0 = c * (lv > 1 ? 1 : .85), ox = c + (r() - .5) * c * .16, oy = c + (r() - .5) * c * .16;
      for (let i = 0; i < nB; i++) branch(ox, oy, (i + .2 + r() * .6) / nB * Math.PI * 2, L0 * (.65 + r() * .4), lv > 1 ? 9 : 7, 0);
      if (lv > 1) for (let k = 0; k < 2; k++) {   // the cone's broken rings: short kinked arcs round the impact
        const R = c * (.26 + k * .22 + r() * .05), a0 = r() * 6.28, span = 1.2 + r() * 1.6, pts = []; for (let i = 0; i <= 12; i++) { const a = a0 + span * i / 12, rr = R * (1 + (r() - .5) * .08); pts.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr, 2.6 * (1 - Math.abs(i / 6 - 1) * .7)]); }
        paths.push({ pts, d: 1, side: 1 }); }
      // 1. the milky planes and the refraction's shade: drawn at a quarter size, scaled up soft
      const s4 = document.createElement('canvas'); s4.width = s4.height = w / 4; const y = s4.getContext('2d'); y.scale(.25, .25); y.lineCap = y.lineJoin = 'round';
      for (const { pts, d, side } of paths) { const sh = (d ? 7 : 12) * side;
        y.strokeStyle = `rgba(240,250,255,${lv > 1 ? .5 : .36})`; y.lineWidth = d ? 16 : 30; y.beginPath(); pts.forEach(([a, b], i) => { const nx = a + sh * .6, ny = b - sh * .4; i ? y.lineTo(nx, ny) : y.moveTo(nx, ny); }); y.stroke();
        y.strokeStyle = 'rgba(8,40,70,.18)'; y.lineWidth = d ? 6 : 10; y.beginPath(); pts.forEach(([a, b], i) => { const nx = a - sh * .3 + 3, ny = b + sh * .2 + 4; i ? y.lineTo(nx, ny) : y.moveTo(nx, ny); }); y.stroke(); }
      { const g = y.createRadialGradient(ox, oy, 0, ox, oy, c * .3); g.addColorStop(0, `rgba(255,255,255,${lv > 1 ? .9 : .65})`); g.addColorStop(.5, 'rgba(235,248,255,.3)'); g.addColorStop(1, 'rgba(235,248,255,0)'); y.fillStyle = g; y.fillRect(0, 0, w, w); }
      x.imageSmoothingEnabled = true; x.drawImage(s4, 0, 0, w, w);
      // 2. the cracks: segment by segment, the width and the light changing; a bright face and a faint dark lip beside it
      x.lineCap = 'round';
      for (const { pts } of paths) for (let i = 1; i < pts.length; i++) { const [a0, b0] = pts[i - 1], [a, b, wd] = pts[i], al = .55 + r() * .45;
        x.strokeStyle = `rgba(20,70,110,${.22 * al})`; x.lineWidth = wd * .7; x.beginPath(); x.moveTo(a0 + 1.6, b0 + 1.8); x.lineTo(a + 1.6, b + 1.8); x.stroke();
        x.strokeStyle = `rgba(255,255,255,${al})`; x.lineWidth = Math.max(.7, wd * (.35 + r() * .4)); x.beginPath(); x.moveTo(a0, b0); x.lineTo(a, b); x.stroke(); }
      // 3. hairlines: short, faint, straight, off the cracks and round the impact
      for (let k = 0; k < (lv > 1 ? 40 : 22); k++) { const P = paths[Math.floor(r() * paths.length)].pts, q = P[Math.floor(r() * P.length)], a = Math.atan2(q[1] - oy, q[0] - ox) + (r() < .5 ? 1 : -1) * (1 + r() * .6), L = 8 + r() * 30;
        x.strokeStyle = `rgba(255,255,255,${.12 + r() * .3})`; x.lineWidth = .6 + r() * .7; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L); x.stroke(); }
      // 4. crushed ice at the impact: specks and tiny shards
      for (let k = 0; k < (lv > 1 ? 120 : 60); k++) { const a = r() * 6.28, d = Math.pow(r(), 1.8) * c * .16, px = ox + Math.cos(a) * d, py = oy + Math.sin(a) * d, z = .6 + r() * 2.4; x.fillStyle = `rgba(255,255,255,${.25 + r() * .6})`; x.fillRect(px, py, z, z * (.5 + r())); }
      // 5. the grain: every pixel's alpha shaken a little (no clean edge left), the far ends of the cracks fading into the ice
      const id = x.getImageData(0, 0, w, w), D = id.data;
      for (let py = 0; py < w; py++) for (let px = 0; px < w; px++) { const o = (py * w + px) * 4; if (!D[o + 3]) continue; const dd = Math.hypot(px - ox, py - oy) / (c * .98), f = Math.max(0, 1 - Math.pow(Math.max(0, dd - .55) / .45, 1.5)); D[o + 3] = Math.max(0, Math.min(255, D[o + 3] * f * (.72 + r() * .5))); }
      x.putImageData(id, 0, 0);
    });
    // a cracked cell's count: the flicks it can still take before it breaks, faint in the cell's corner (2026-12-09 ユーザー「半透明の数字を出した方がいいかも」)
    // (2026-12-09 ユーザー「もうちょっと濃いめでみやすく」: a navy figure in a white rim — it reads on the white rink, the dark lake and the discs alike)
    const numTex = n => texOf('irCrkN2' + n, 256, 256, (x, w) => { x.font = '800 190px "Fredoka","Zen Maru Gothic",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      const y = w / 2 + 10; x.shadowColor = 'rgba(0,20,40,.45)'; x.shadowBlur = 14; x.lineWidth = 22; x.strokeStyle = 'rgba(255,255,255,.95)'; x.strokeText(String(n), w / 2, y); x.shadowBlur = 0;
      x.fillStyle = '#123a63'; x.fillText(String(n), w / 2, y); });
    // the hole (2026-12-09 ユーザー「この落とし穴もベクター感減らして」): no flat bands, no outline — a ragged break (fractal edge),
    // the ice's thickness seen down its broken wall (light at the lip to dark green-blue under the water), plates of broken ice
    // tilted round it, crushed ice and cracks running out, dark water with a soft sheen; soft layers drawn small and scaled up,
    // and a grain over all of it
    const holeTex = v => texOf('irHole2_' + v, 512, 512, (x, w) => {
      let sd = 311 + v * 57; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, c = w / 2, R0 = c * .6;
      // the break's edge: a fractal of the circle (big bites, then finer teeth)
      const n = 120, rim = new Array(n).fill(1);
      for (const [k, a] of [[5, .11], [9, .06], [17, .03], [31, .014]]) { const ph = r() * 6.28, ph2 = r() * 6.28; for (let i = 0; i < n; i++) { const t = i / n * 6.28; rim[i] += a * (Math.sin(t * k + ph) * .6 + Math.sin(t * (k + 2) + ph2) * .4) + a * .25 * (r() - .5); } }
      const P = (i, k) => { const t = i / n * 6.28; return [c + Math.cos(t) * R0 * rim[i % n] * k, c + Math.sin(t) * R0 * rim[i % n] * k]; };
      const path = (g, k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const [a, b] = P(i, k); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.closePath(); };
      // 1. soft layers at a quarter: the crushed white round it, the shade of the depth
      const s4 = document.createElement('canvas'); s4.width = s4.height = w / 4; const y = s4.getContext('2d'); y.scale(.25, .25);
      { const g = y.createRadialGradient(c, c, R0 * .85, c, c, c * .98); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.4, 'rgba(235,247,255,.45)'); g.addColorStop(1, 'rgba(235,247,255,0)'); y.fillStyle = g; y.fillRect(0, 0, w, w); }
      x.drawImage(s4, 0, 0, w, w);
      // 2. broken plates of ice tilted round the hole (each a ragged quad, lit on one side) and cracks running out
      x.lineCap = 'round';
      for (let k = 0; k < 9; k++) { const t = r() * 6.28, d = R0 * (1.02 + r() * .22), z = R0 * (.12 + r() * .14), px = c + Math.cos(t) * d, py = c + Math.sin(t) * d, a0 = t + (r() - .5);
        x.fillStyle = `rgba(${215 + r() * 30 | 0},${238 + r() * 15 | 0},255,${.35 + r() * .35})`; x.beginPath(); for (let q = 0; q < 5; q++) { const aa = a0 + q / 5 * 6.28 + (r() - .5) * .6, rr = z * (.6 + r() * .6); q ? x.lineTo(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr * .7) : x.moveTo(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr * .7); } x.closePath(); x.fill(); }
      for (let k = 0; k < 10; k++) { const t = r() * 6.28; let px = c + Math.cos(t) * R0, py = c + Math.sin(t) * R0, aa = t; const L = R0 * (.25 + r() * .55), m = 8;
        for (let q = 0; q < m; q++) { aa += (r() - .5) * .35; const nx = px + Math.cos(aa) * L / m, ny = py + Math.sin(aa) * L / m; x.strokeStyle = `rgba(255,255,255,${(.75 - q / m * .6) * (.5 + r() * .5)})`; x.lineWidth = Math.max(.6, 3 * (1 - q / m) * (.5 + r())); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; } }
      // 3. the broken wall: the ice's thickness seen from above, bright at the lip, greener and darker down to the water
      path(x, 1); const gw = x.createRadialGradient(c, c, R0 * .78, c, c, R0 * 1.12); gw.addColorStop(0, '#0b3a4f'); gw.addColorStop(.3, '#2a86ad'); gw.addColorStop(.7, '#a9e2f5'); gw.addColorStop(1, '#f4fcff'); x.fillStyle = gw; x.fill();
      // 4. the water: dark, deeper at the middle, a soft sheen of the sky off one side, a slush ring at its edge
      x.save(); path(x, .84); x.clip();
      const g2 = x.createRadialGradient(c + R0 * .1, c + R0 * .12, 0, c, c, R0 * .9); g2.addColorStop(0, '#020c14'); g2.addColorStop(.7, '#061d2c'); g2.addColorStop(1, '#0e3d55'); x.fillStyle = g2; x.fillRect(0, 0, w, w);
      { const gg = x.createRadialGradient(c - R0 * .28, c - R0 * .3, 0, c - R0 * .28, c - R0 * .3, R0 * .55); gg.addColorStop(0, 'rgba(140,200,235,.22)'); gg.addColorStop(1, 'rgba(140,200,235,0)'); x.fillStyle = gg; x.fillRect(0, 0, w, w); }
      for (let k = 0; k < 70; k++) { const t = r() * 6.28, d = R0 * (.7 + r() * .16), z = 1 + r() * 4; x.fillStyle = `rgba(220,240,255,${.15 + r() * .3})`; x.beginPath(); x.ellipse(c + Math.cos(t) * d, c + Math.sin(t) * d, z, z * .6, t, 0, 6.28); x.fill(); }
      x.restore();
      // 5. the grain: every pixel shaken a little (the bands and the edges lose their clean lines)
      const id = x.getImageData(0, 0, w, w), D = id.data;
      for (let o = 0; o < D.length; o += 4) { if (!D[o + 3]) continue; const f = .9 + r() * .2; D[o] = Math.min(255, D[o] * f); D[o + 1] = Math.min(255, D[o + 1] * f); D[o + 2] = Math.min(255, D[o + 2] * f); D[o + 3] = Math.min(255, D[o + 3] * (.9 + r() * .15)); }
      x.putImageData(id, 0, 0);
    });
    const GEO_DEC = (() => { const q = new TH.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; })();
    /* ---------- 陣取り (種目 7): the four quarters ---------- */
    // the line between the quarters: a soft band of frost across the ice (blurred, grained — no drawn line), under the discs;
    // each quarter's holder: a medallion just off the board's corner beside it, of the holder's colour with its +5 (a tie: a pale
    // frosted one). It swells and chimes when a quarter changes hands.
    const ZON = ev === 'zone';
    const frostBandT = () => blurTex('irZoneBand', 256, (x, w) => { let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, c = w / 2;
      const g = x.createLinearGradient(0, 0, 0, w); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.35, 'rgba(225,245,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(.65, 'rgba(225,245,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
      for (let i = 0; i < 420; i++) { const px = r() * w, py = c + (r() + r() + r() - 1.5) * w * .22, z = .6 + r() * 2.2; x.fillStyle = `rgba(255,255,255,${.2 + r() * .6})`; x.beginPath(); x.arc(px, py, z, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineCap = 'round'; for (let i = 0; i < 40; i++) { const px = r() * w, py = c + (r() - .5) * w * .3, L = w * (.03 + r() * .06), a = (r() - .5) * 1.4; x.lineWidth = .8 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); } }, 1.6);
    const medalT = h => texOf('irZoneM' + h, 256, 256, (x, w) => { const c = w / 2, R1 = w * .4;
      // a soft shadow under it, the token (the holder's stone: a glossy black or white, a tie: frosted glass), a light rim, its +5
      const sh = x.createRadialGradient(c, c + w * .04, R1 * .7, c, c + w * .04, R1 * 1.22); sh.addColorStop(0, 'rgba(0,25,50,.35)'); sh.addColorStop(1, 'rgba(0,25,50,0)'); x.fillStyle = sh; x.fillRect(0, 0, w, w);
      const g = x.createRadialGradient(c - R1 * .35, c - R1 * .45, R1 * .05, c, c, R1);
      if (h === 1) { g.addColorStop(0, '#5a6170'); g.addColorStop(.45, '#262a33'); g.addColorStop(1, '#0b0d12'); }
      else if (h === 2) { g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#eef1f5'); g.addColorStop(1, '#c9d1db'); }
      else { g.addColorStop(0, 'rgba(240,250,255,.75)'); g.addColorStop(1, 'rgba(170,215,240,.45)'); }
      x.fillStyle = g; x.beginPath(); x.arc(c, c, R1, 0, 7); x.fill();
      const rim = x.createRadialGradient(c, c, R1 * .82, c, c, R1); rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(1, h === 1 ? 'rgba(160,190,230,.55)' : 'rgba(255,255,255,.9)'); x.fillStyle = rim; x.beginPath(); x.arc(c, c, R1, 0, 7); x.fill();
      x.font = '800 104px "Fredoka","Zen Maru Gothic",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = h === 1 ? '#f4f7ff' : h === 2 ? '#1d3a5c' : 'rgba(40,90,130,.55)'; x.fillText('+' + E.ZONE_P, c, c + 6); });
    let zoneG = null, zoneH = [-1, -1, -1, -1];
    function zoneSync(animate) {
      if (!ZON || tour) return;
      if (!zoneG) {
        zoneG = new TH.Group(); board.add(zoneG);
        const bm = new TH.MeshBasicMaterial({ map: frostBandT(), color: 0x4f9fd8, transparent: true, opacity: .8, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 });
        for (const vert of [0, 1]) { const m = new TH.Mesh(GEO_DEC, bm), [a, b] = wx(N / 2, N / 2), [a1, b1] = wx(vert ? N / 2 : 0, vert ? 0 : N / 2), [a2, b2] = wx(vert ? N / 2 : N, vert ? N : N / 2);
          m.position.set(a, Y + .0015, b); m.scale.set(Math.hypot(a2 - a1, b2 - b1), 1, .3 * K); m.rotation.y = -Math.atan2(b2 - b1, a2 - a1); m.renderOrder = 1; zoneG.add(m); }
        zoneG.userData.med = [0, 1, 2, 3].map(z => { const m = new TH.Mesh(GEO_DEC, new TH.MeshBasicMaterial({ map: medalT(0), transparent: true, depthWrite: false, toneMapped: false })), cx0 = z & 1 ? N + .62 : -.62, cy0 = z & 2 ? N + .62 : -.62, [a, b] = wx(cx0, cy0);
          m.position.set(a, Y + .06 * K, b); m.scale.set(1.05 * K, 1, 1.05 * K); m.renderOrder = 9; zoneG.add(m); return m; });
      }
      const zs = E.zones(G.board); let changed = false;
      zs.forEach((v, z) => { const h = v[0]; if (zoneH[z] === h) return; const m = zoneG.userData.med[z]; m.material.map = medalT(h); m.material.needsUpdate = true;
        if (animate && zoneH[z] >= 0 && h) { changed = true; const t0 = performance.now(); fx.add(now => { const k = Math.min(1, (now - t0) * speedUp / 520), e = 1 + .35 * Math.sin(Math.PI * k) * (1 - k * .3); m.scale.set(1.05 * K * e, 1, 1.05 * K * e); kick(60); return k < 1; }); fxRun(); const [a, b] = [m.position.x, m.position.z]; frostBurst(a, b, 1); }
        zoneH[z] = h; });
      if (changed) SND.bonus();
      kick(150);
    }
    function iceMarks(crack, animate) {
      const C = E.CRACK;
      for (let q = 0; q < 64; q++) {
        const lv = crack ? Math.min(C, crack[q] | 0) : 0, mk0 = marks[q];
        if (mk0 && mk0.lv === lv) continue;
        if (mk0) { board.remove(mk0.m); mk0.m.material.dispose(); if (mk0.n) { board.remove(mk0.n); mk0.n.material.dispose(); } marks[q] = null; }
        if (!lv) continue;
        const v = (q * 7 + 3) % CRK_V, hole = lv >= C;
        const mat = new TH.MeshBasicMaterial({ map: hole ? holeTex(v) : crackTex(lv, v), transparent: true, opacity: hole ? 1 : .92, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
        const m = new TH.Mesh(GEO_DEC, mat), [a, b] = wx(E.cellX(q), E.cellY(q)), sz = (hole ? 2 * E.HOLE_R * 1.85 : .98) * K;
        m.position.set(a, Y + (hole ? .003 : .002), b); m.rotation.y = v * 1.57 + q; m.renderOrder = hole ? 2 : 1; board.add(m); marks[q] = { m, lv };
        if (!hole) {   // (the count, big and faint, over the disc on the cell too: drawn last, no depth test — 2026-12-09 ユーザー「半透明の数字は石の上に表示」)
          const nm = new TH.Mesh(GEO_DEC, new TH.MeshBasicMaterial({ map: numTex(C - lv), transparent: true, opacity: .82, depthWrite: false, depthTest: false, toneMapped: false }));
          nm.position.set(a, Y + .1 * K, b); nm.scale.set(.6 * K, 1, .6 * K); nm.renderOrder = 30; board.add(nm); marks[q].n = nm;
        }
        if (!animate) { m.scale.set(sz, 1, sz); continue; }
        const t0 = performance.now(); m.scale.set(sz * .2, 1, sz * .2); mat.opacity = 0;
        fx.add(now => { const k = Math.min(1, (now - t0) * speedUp / (hole ? 380 : 260)), e = 1 - (1 - k) ** 3; m.scale.set(sz * (.2 + .8 * e), 1, sz * (.2 + .8 * e)); mat.opacity = (hole ? 1 : .92) * Math.min(1, k * 1.6); return k < 1; });
        if (hole) frostBurst(a, b, 1);
        fxRun();
      }
      kick(200);
    }
    function sink(g, x, y, vx, vy, hole) {
      g.userData.shadow.visible = false; g.userData.gone = true;
      // (the wall, 2026-12-09 user 「外枠を出すと沈んでいる石が中途半端に描写されてしまう」: a disc going under sank where it
      // stood — half inside the kerb. With the wall, the water is only in the four corner holes: it sinks in the nearest one)
      // A disc far from it (one with no cell left, taken off) first slides over the ice to that hole.
      if (U.wall) {
        const cx = x < N / 2 ? .5 : N - .5, cy = y < N / 2 ? .5 : N - .5, hx = cx + Math.max(-.08, Math.min(.08, x - cx)), hy = cy + Math.max(-.08, Math.min(.08, y - cy));
        if (Math.hypot(hx - x, hy - y) > .15) {
          const t1 = performance.now(), D = Math.min(700, 220 + 90 * Math.hypot(hx - x, hy - y)), x0 = x, y0 = y, h1 = g.position.y - Y;
          fx.add(now => { const k = Math.min(1, (now - t1) * speedUp / D), e = k * k * (3 - 2 * k); put(g, x0 + (hx - x0) * e, y0 + (hy - y0) * e, h1 * (1 - e)); if (k < 1) return true; sinkAt(g, hx, hy, 0, 0, true); return false; });
          fxRun(); return;
        }
        x = hx; y = hy; hole = true;
      }
      sinkAt(g, x, y, vx, vy, hole);
    }
    function sinkAt(g, x, y, vx, vy, hole) {
      const t0 = performance.now(), sp = Math.min(4, Math.hypot(vx, vy)), ux = sp ? vx / Math.hypot(vx, vy) : 0, uy = sp ? vy / Math.hypot(vx, vy) : 0;
      const ax = new TH.Vector3(uy, 0, -ux);   // tip forward over the edge (axis across the motion)
      const h0 = g.position.y - Y; let wet = false;
      fx.add(now => {
        const s = (now - t0) / 1000 * speedUp, f = Math.min(1, s / .9);
        const mv = hole ? Math.min(.35, sp * s * .3) : Math.min(.9, sp * s * (1 - s * .6) + s * .35);
        const px = x + ux * mv, py = y + uy * mv, fall = Math.min(1, s / .22);
        const yy = Y + h0 - (Y + h0 - U.WY) * fall * fall - (s > .22 ? (s - .22) * .55 : 0);
        put(g, hole ? x : px, hole ? y : py, yy - Y);
        g.quaternion.setFromAxisAngle(ax.lengthSq() ? ax : new TH.Vector3(1, 0, 0), Math.min(1.25, s * 4.5) * (hole ? .4 : 1));
        if (!wet && fall >= 1) { wet = true; splash(hole ? x : px, hole ? y : py); }
        if (f >= 1) { board.remove(g); return false; }
        return true;
      });
      fxRun();
    }
    function throwAnim(r, p, b0) {
      return new Promise(done => {
        const fr = r.frames, n = r.ids.length, evs = (r.events || []).slice(), was = new Uint8Array(n).fill(1);
        const holeEv = new Map(); (r.events || []).forEach(e => { if (e.k === 'hole') holeEv.set(e.a, e.q); });   // (cracking ice: a disc that slid into a hole)
        const gs = r.ids.map(q => q < 0 ? hand : pcs[q]);
        hand.visible = true;
        const t0 = performance.now(); let el = 0, last = t0;
        (function step() {
          if (stopped) { SND.slide(0); return done(); }
          const now = performance.now(); el += Math.max(0, now - last) / 1000 * speedUp; last = now;
          const f = Math.min(fr.length - 1, el * 60), i = Math.floor(f), a = f - i, A = fr[i], B = fr[Math.min(fr.length - 1, i + 1)];
          let vS = 0;
          for (let m = 0; m < n; m++) {
            const g = gs[m]; if (!g || !was[m]) continue;
            const on = A[m * 3 + 2] && B[m * 3 + 2], x = A[m * 3] + (B[m * 3] - A[m * 3]) * a, y = A[m * 3 + 1] + (B[m * 3 + 1] - A[m * 3 + 1]) * a;
            const vx = (B[m * 3] - A[m * 3]) * 60, vy = (B[m * 3 + 1] - A[m * 3 + 1]) * 60;
            if (!on) { was[m] = 0; const pr = fr[Math.max(0, i - 1)], qx = A[m * 3] - pr[m * 3], qy = A[m * 3 + 1] - pr[m * 3 + 1], ho = holeEv.get(m);
              if (ho != null) { sinkAt(g, E.cellX(ho), E.cellY(ho), qx * 30, qy * 30, true); SND.fall(); } else sink(g, A[m * 3], A[m * 3 + 1], qx * 60, qy * 60, wall);
              if (g === hand) hand = null; else pcs[r.ids[m]] = null; continue; }
            put(g, x, y, hAt(x, y));
            if (m === n - 1) vS = Math.hypot(vx, vy);
          }
          while (evs.length && evs[0].f <= f) { const e = evs.shift(); if (e.k === 'hit') SND.disc(e.v); else if (e.k === 'wall' || e.k === 'rail') SND.wall(e.v); else if (e.k === 'burst' || e.k === 'mag' || e.k === 'ghost') { const F = fr[Math.min(fr.length - 1, e.f)], [px, pz] = wx(F[e.a * 3], F[e.a * 3 + 1]); spFx(e.k, px, pz); } }
          SND.slide(vS);
          kick(120);
          if (f < fr.length - 1) requestAnimationFrame(step); else { SND.slide(0); done(); }
        })();
      });
    }
    // the discs that moved slide into their cells; a disc with no cell left (the wall: 60 cells) goes into the water
    function settle(r) {
      return new Promise(done => {
        const mv = [], gs = r.ids.map(q => q < 0 ? hand : pcs[q]);
        for (const m of r.moves) { const g = gs[m.slot]; if (g && g.parent && !g.userData.gone) mv.push({ g, x0: g.position.x / K + N / 2, y0: g.position.z / K + N / 2, q: m.to }); }
        for (const f of r.fell) if (f.full) { const g = gs[f.slot]; if (g && g.parent && !g.userData.gone) sink(g, g.position.x / K + N / 2, g.position.z / K + N / 2, 0, 0, true); }
        const t0 = performance.now(), D = 260 / speedUp;
        (function step() {
          if (stopped) return done();
          const k = Math.min(1, (performance.now() - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          mv.forEach(o => { const x = o.x0 + (E.cellX(o.q) - o.x0) * e, y = o.y0 + (E.cellY(o.q) - o.y0) * e; put(o.g, x, y, hAt(x, y)); });
          kick(100);
          if (k < 1) requestAnimationFrame(step); else done();
        })();
      });
    }
    // the flips: each step spreads out from its source, ring by ring (the 2D page's timing); the flicked disc's first, then the
    // knocked discs' with a pulse
    function flips(r) {
      return new Promise(done => {
        const FL = 380 / speedUp, GAP = 90 / speedUp, ringD = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));
        const list = []; let w0 = 0, end = 0;
        for (const st of r.steps) if (st.wave === 0) for (const q of st.flips) w0 = Math.max(w0, 120 / speedUp + (ringD(st.src, q) - 1) * GAP + FL);
        for (const st of r.steps) {
          const s0 = st.wave === 0 ? 120 / speedUp : Math.max(w0, r.cell >= 0 ? 260 / speedUp : 0) + 140 / speedUp;
          if (st.wave >= 1 && pcs[st.src]) list.push({ pulse: pcs[st.src], at: s0 - 120 / speedUp, w: st.wave });
          for (const q of st.flips) { const d = ringD(st.src, q), at = s0 + (d - 1) * GAP; if (pcs[q]) list.push({ g: pcs[q], at, to: st.c, d, w: st.wave }); end = Math.max(end, at + FL); }
        }
        if (!list.length) return done();
        const t0 = performance.now(); list.forEach(o => { if (o.g) { o.r0 = o.g.userData.disc.rotation.x; o.r1 = o.to === 1 ? Math.PI : 0; if (Math.abs(o.r1 - o.r0) < .01) o.r1 = o.r0 + Math.PI; else o.r1 = o.r0 + (o.r1 > o.r0 ? Math.PI : -Math.PI); } });
        (function step() {
          if (stopped) return done();
          const el = performance.now() - t0;
          list.forEach(o => {
            const k = Math.max(0, Math.min(1, (el - o.at) / FL));
            if (o.pulse) { const q = Math.max(0, Math.min(1, (el - o.at) / 520)); if (el >= o.at && !o.fx) { o.fx = true; frostBurst(o.pulse.position.x, o.pulse.position.z, o.w || 1, true); } o.pulse.scale.setScalar(1 + .12 * Math.sin(q * Math.PI)); return; }
            if (k > 0 && !o.snd) { o.snd = true; SND.flip(o.d, o.w); if (o.w >= 1) frostBurst(o.g.position.x, o.g.position.z, o.w); }
            const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            o.g.userData.disc.rotation.x = o.r0 + (o.r1 - o.r0) * e;
            o.g.position.y = Y + Math.sin(k * Math.PI) * .42 * K;
            o.g.userData.shadow.scale.setScalar(1 + Math.sin(k * Math.PI) * .25);
          });
          kick(100);
          if (el < end + 40) requestAnimationFrame(step);
          else { list.forEach(o => { if (o.g) { setColour(o.g, o.to); o.g.position.y = Y; o.g.userData.shadow.scale.setScalar(1); } if (o.pulse) o.pulse.scale.setScalar(1); }); done(); }
        })();
      });
    }

    /* ---------- the flow ---------- */
    // auth (online): the opponent's flick — its written board ({ b, n }) or 'local' (a flick followed by more of theirs: only the
    // last one's board is in the record, so this one is resolved here)
    async function play(th, auth) {
      if (over || stopped || busy) return;
      busy = true; phase = 'anim'; aim = null; hover = null; clearGuides(); powEl.hidden = true; if (!tour) say(mousey() ? '' : tx('skip'));
      const my = tok, p = G.turn, b0 = G.board, n0 = G.n;
      if (th.k && !(SPON && spLeft(p) > 0)) th = { s: th.s, t: th.t, a: th.a, p: th.p };   // (a special stone only while one is left)
      spSel = ''; spBar.hidden = true;
      if (online && !auth) th = M.quant(th);   // (the flick as it goes on the wire: both sides simulate exactly this one)
      if (!hand) newHand(p);
      setColour(hand, p); deco(hand, th.k || ''); const hg = hand;
      if (th.k) toast(spx(lang, 'used', { c: nameOf(p), k: spx(lang, th.k) }), '', 1500);
      SND.flick();
      const r = E.simulate(b0, p, th, { frames: true, rules, crack: G.x ? G.x.crack : null, wind: G.wind || null, frz: G.x ? G.x.frz : null, guard: !tour && E.guardOn(rules, G.n) });
      if (online && !auth) {   // my flick: its board is the game's — written at once, while it plays back here and there
        const g1 = stateAfter(r.board, n0 + 1, xNext(G.x, r, p)), sc = g1.turn ? null : E.score(g1.board, rules, n0 + 1, g1.x), i = applied; applied++;
        M.send(i, th, Object.assign({ b: bStr(g1.board), n: n0 + 1 }, xPay(g1.x)), g1.turn ? g1.turn - 1 : 0, sc ? { win: sc.winner, why: 'board' } : null)
          .then(ok => { if (!ok && !stopped) { needSync = true; if (!busy) resync(); } });
      }
      speedUp = 1;
      await throwAnim(r, p, b0); if (stopped || my !== tok) return;
      await settle(r); if (stopped || my !== tok) return;
      undeco(hg);
      // the board as settled: the cells of the moved discs, the flicked disc in its cell
      const gs = r.ids.map(q => q < 0 ? hand : pcs[q]), npcs = new Array(64).fill(null);
      const live = g => g && g.parent && !g.userData.gone;   // (a disc in the water: its sink() takes it away)
      for (let k = 0; k < r.ids.length - 1; k++) { const q = r.ids[k], g = gs[k]; if (q >= 0 && live(g) && !r.moves.some(m => m.slot === k)) npcs[q] = g; }
      for (const m of r.moves) { const g = gs[m.slot]; if (live(g)) npcs[m.to] = g; }
      pcs = npcs; hand = null;
      if (r.cell >= 0) SND.place();
      // cracking ice: the cells this flick cracked (a crunch, the crack drawn); a cell broken through: the disc on it sinks
      if (r.crack) { const c0 = G.x && G.x.crack; let more = false; for (let q = 0; q < 64; q++) if (r.crack[q] !== (c0 ? c0[q] : 0)) more = true;
        if (more) { SND.crack((r.broke || []).length > 0); iceMarks(r.crack, true); }
        for (const q of r.broke || []) { const g = pcs[q]; if (g) { pcs[q] = null; g.userData.shadow.visible = false; g.userData.gone = true; sinkAt(g, E.cellX(q), E.cellY(q), 0, 0, true); later(() => SND.fall(), 120); } }
        if ((r.broke || []).length) await new Promise(res => later(res, 650)); if (stopped || my !== tok) return; }
      await flips(r); if (stopped || my !== tok) return;
      if (dbgFree) { G = Object.assign({}, G, { board: r.board }); syncAll(); busy = false; phase = 'place'; return; }   // (_debug.free: a picture's set-up, no game)
      if (tour) { G = { board: r.board, turn: p, n: G.n, left: G.left, hist: [] }; tourHl = []; targets = false; syncAll(); busy = false; phase = 'wait'; const f = tourDone; tourDone = null; if (f) f(r); else if (tour.onShot) tour.onShot(r); return; }
      if (online) { const g1 = stateAfter(r.board, n0 + 1, xNext(G.x, r, p)), ok = auth && auth !== 'local'; if (ok) { g1.board = bOf(auth.b); g1.x = xFrom(auth, g1.x); } G = g1; }   // (theirs: the board as they wrote it)
      else { const a1 = { s: th.s, t: th.t, a: th.a, p: th.p }; if (th.k) a1.k = th.k; acts.push(a1); G = E.replay(acts, rules, gseed); }
      if (SPON && !tour) frzSync(true);   // (the ice stone frozen in place, the others' counts down, a thawed one free)
      syncAll(); busy = false;
      if (needSync) return resync();
      // what happened (the 2D page's words): discs knocked into the water, the flicked disc lost, flips; the sweep on a line of its own
      const theirs = r.fell.filter(f => f.c !== p && f.sq >= 0).length, mine = r.fell.filter(f => f.c === p && f.sq >= 0).length, parts = [];
      if (r.cell < 0) parts.push(it('msg.lost'));
      if (theirs) parts.push(it('msg.knock', { n: theirs }));
      if (mine) parts.push(it('msg.own', { n: mine }));
      const got = r.by[p], lost = r.by[3 - p];
      if (got) parts.push(it('msg.ok', { n: got }));
      if (lost) parts.push(it('msg.back', { n: lost }));
      if ((r.broke || []).length) parts.push(evx(lang, 'broke'));
      if (rules.guard && G.turn && E.guardOn(rules, G.n - 1) && !E.guardOn(rules, G.n)) parts.push(evx(lang, 'gdOff'));
      const hEnd = G.hist && G.hist.length && G.hist[G.hist.length - 1].end;   // (two ends: this flick closed the first)
      const sw = !G.turn && E.sweepOf(hEnd ? G.hist[G.hist.length - 1].endBoard || G.board : G.board, G.n, rules), pd = G.turn && !hEnd && E.pendingOf(G.board, G.n, rules);
      const dtH = r.bonus ? evx(lang, 'dt', { n: r.knocked, p: r.bonus }) : '';
      if (r.bonus) { SND.bonus(); const [a, b] = wx(r.cell >= 0 ? E.cellX(r.cell) : N / 2, r.cell >= 0 ? E.cellY(r.cell) : N / 2); frostBurst(a, b, 3, true); }
      const head = sw ? it('msg.sweep', { c: cname(sw) }) : pd ? it('msg.sweepP', { c: cname(pd), o: cname(3 - pd) }) : dtH;
      if (head || parts.length) toast([head, parts.join('　')].filter(Boolean).join('\n'), (theirs || got > lost) ? (pvp || p === youC ? 'good' : 'bad') : (r.cell < 0 || mine || lost) ? (pvp || p === youC ? 'bad' : 'good') : '', head ? 2800 : 1900);
      if (theirs && (pvp || p === youC)) SND.good();
      if (!G.turn) return later(online ? next : finish, 700);   // (online: the end is the record's, written with the last flick)
      if (hEnd) return later(() => endBreak(hEnd), head || parts.length ? 1500 : 500);
      later(next, 650);
    }
    // two ends: the first end's points on a card, its discs lift off the ice, the start position drops in for the second
    function endBreak(pe) {
      if (stopped) return; const my = tok; busy = true;
      toast(evx(lang, 'endDone', { b: pe[1], w: pe[2] }) + '\n' + evx(lang, 'end2'), '', 2600); SND.good();
      const gs = pcs.filter(Boolean), t0 = performance.now();
      gs.forEach(g => { g.userData.y0 = g.position.y; });
      (function step() {
        if (stopped || my !== tok) return;
        const k = Math.min(1, (performance.now() - t0) / 700), e = k * k;
        gs.forEach((g, i) => { g.position.y = g.userData.y0 + e * (1.2 + (i % 5) * .15) * K; g.scale.setScalar(Math.max(.01, 1 - e)); g.userData.shadow.visible = k < .4; });
        kick(100);
        if (k < 1) return requestAnimationFrame(step);
        gs.forEach(g => { g.scale.setScalar(1); drop(g); }); pcs = new Array(64).fill(null);
        iceMarks(G.x && G.x.crack, false); syncAll(); hud();
        const fresh = pcs.map((g, q) => g ? q : -1).filter(q => q >= 0), t1 = performance.now();
        (function drop2() { if (stopped || my !== tok) return; const k2 = Math.min(1, (performance.now() - t1) / 420), e2 = 1 - Math.pow(1 - k2, 3); fresh.forEach(q => { if (pcs[q]) put(pcs[q], E.cellX(q), E.cellY(q), (1 - e2) * 1.4); }); kick(120); if (k2 < 1) requestAnimationFrame(drop2); else { SND.place(); busy = false; later(next, 700); } })();
      })();
    }
    /* ---------- online: the record's flicks played back, a refused write, the end ---------- */
    const OT = k => Online3D.tr(lang, k);
    function pump() {
      if (!online || stopped || over || busy) return;
      if (applied < M.n) { if (phase === 'remote' || phase === 'wait') remoteNext(); return; }
      if (M.g.status !== 'play') finishOnline();
    }
    const shotOk = h => !!h && Number.isInteger(h.s) && h.s >= 0 && h.s <= 3 && isFinite(h.t) && h.t >= 0 && h.t <= N && isFinite(h.a) && Math.abs(h.a) <= E.DIM.ANG_MAX + 1e-3 && isFinite(h.p) && h.p >= 0 && h.p <= 1 + 1e-6;
    // the written board is well-formed and follows on from the one before: the next flick's number, at most one disc more
    function stateOk(pay, n) {
      if (!pay || typeof pay.b !== 'string' || !/^[012]{64}$/.test(pay.b) || pay.n !== n) return false;
      const c0 = E.count(G.board), c1 = E.count(bOf(pay.b));
      if (c1[0] + c1[1] > c0[0] + c0[1] + 1) return false;
      if (ev === 'dt') { const x = pay.x, top = E.DT_BONUS[E.DT_BONUS.length - 1]; if (!Array.isArray(x) || x.length !== 2) return false;
        for (let k = 0; k < 2; k++) { const d = x[k] - G.x.bonus[k + 1]; if (!Number.isInteger(x[k]) || d < 0 || d > top) return false; } }
      const cut = ends2 && n % E.perEnd(rules) === 0 && n < 2 * E.STOCK;   // (two ends: the flick that closed the first clears the ice)
      if (ev === 'crack') { if (typeof pay.c !== 'string' || !/^[0-9]{64}$/.test(pay.c)) return false;
        for (let q = 0; q < 64; q++) if ((!cut && +pay.c[q] < G.x.crack[q]) || +pay.c[q] > E.CRACK) return false; }
      if (ends2) { if (!bankOk(pay.k)) return false; if (!cut && (pay.k[0] !== G.x.bank[1] || pay.k[1] !== G.x.bank[2])) return false; }
      return true;
    }
    function bad() { toast(OT('illegal'), 'bad'); SND.end(false); busy = false; phase = 'wait'; M.dispute(); }
    async function remoteNext() {
      const i = applied, last = i === M.n - 1, th = M.shot(i), pay = last ? M.payload() : null, p = G.turn;
      applied++;
      if (!shotOk(th) || G.n !== i || !p || p === youC || (pay && !stateOk(pay, i + 1))) return bad();
      busy = true; phase = 'anim'; const my = tok;
      await showAim(th, p, 650); if (stopped || my !== tok) return;
      await new Promise(r => later(r, 160)); if (stopped || my !== tok) return;
      busy = false; play(th, pay || 'local');
    }
    // the board as the record has it (a resumed game, a refused write of mine)
    function fromRecord() {
      const pay = M.payload(); applied = M.n;
      G = pay && typeof pay.b === 'string' && /^[012]{64}$/.test(pay.b) && Number.isInteger(pay.n) ? stateOf(bOf(pay.b), pay.n, xFrom(pay, null)) : stateOf(E.start(), 0);
      drop(hand); hand = null; syncAll();
    }
    function resync() { needSync = false; tok++; busy = false; drag = null; aim = null; setGhost(null); clearGuides(); toast(OT('moveFail'), 'bad'); fromRecord(); hud(); later(next, 400); }
    function finishOnline() {
      const R = M.result(); if (over || !R) return;
      tok++; over = true; phase = 'over'; busy = false; aim = null; drag = null; clearGuides(); powEl.hidden = true; if (ctx.onTurn) ctx.onTurn(-1); flipBtn.hidden = viewBtn.hidden = true; clearInterval(olT);
      const why = R.why, reason = why === 'resign' ? (R.mine ? 'youResigned' : 'oppResigned') : why === 'timeout' ? (R.mine ? 'youTimeout' : 'oppTimeout') : why === 'abandon' ? (R.mine ? 'youAbandon' : 'oppAbandon') : why === 'bad' ? 'illegal' : '';
      const sc = E.score(G.board, rules, G.n, G.x);
      const own = why === 'board' ? (!G.turn ? (sc.winner === 0 ? .5 : sc.winner === youC ? 1 : 0) : null) : undefined;   // (my own count of a game ended on the board: the settlement checks both)
      const rt = M.finish(own);
      hud(); SND.end(R.s === 1);
      say(t(R.s === 1 ? 'res.win' : R.s === 0 ? 'res.lose' : 'res.draw'));
      const score = plain(it('res.score0', { b: sc.b, w: sc.w })) + (sc.sweep && why === 'board' ? ' · ' + it('res.sweep', { c: cname(sc.sweep) }) : '');
      if (why === 'board') toast((sc.sweep ? it('res.sweep', { c: cname(sc.sweep) }) + '\n' : '') + score, R.s === 1 ? 'good' : R.s === 0 ? 'bad' : '', 2400);
      if (T3.live) T3.live(false);
      later(() => ctx.onEnd({ online: true, win: R.s === 1, draw: R.s === .5, level: 0, score, why: reason ? OT(reason) : '', rt, rated: M.rated, opp: M.names[1 - me], side: me }), why === 'board' ? 1500 : 350);
    }
    function onTurn() { if (ctx.onTurn) ctx.onTurn(pvp ? (G.turn === 1 ? 0 : 1) : G.turn === youC ? 0 : 1, { human: human(G.turn), ply: G.n }); }
    async function next() {
      if (over || stopped) return;
      if (online) {
        if (applied >= M.n && M.g.status !== 'play') return finishOnline();
        if (!G.turn) { phase = 'wait'; return pump(); }   // (the last flick: the record's end comes with it)
      }
      onTurn();
      const p = G.turn;
      if (human(p)) {
        if (!pvp) hist.push(acts.length);
        phase = 'place'; say(pvp ? it('turn', { c: cname(p) }) : t('p.turn'));
        if (!told && howtoOn()) { told = true; howtoCard(() => {}); } told = true;
        showGuides(); return;
      }
      if (online) {   // the opponent's flick: played back when it comes
        phase = 'remote'; say(it('turn', { c: nameOf(p) }));
        return pump();
      }
      phase = 'ai'; say(t('p.think') || it('think'));
      const my = tok;
      const [res] = await Promise.all([think(G.board, p, level), new Promise(r => setTimeout(r, 500))]);
      if (stopped || my !== tok) return;
      const th = (res && res.shot) || { s: 2, t: 4, a: 0, p: .2 };
      await showAim(th, p, 650); if (stopped || my !== tok) return;
      await new Promise(r => later(r, 140)); if (stopped || my !== tok) return;
      play(th);
    }
    // the AI shows its flick: its disc on the rim, the arrow growing to its strength
    function showAim(th, p, ms, hint) {
      return new Promise(done => {
        newHand(p); setColour(hand, p); deco(hand, th.k || ''); const [sx, sy] = E.startOf(th, rules); put(hand, sx, sy, hAt(sx, sy)); hand.visible = true;
        const t0 = performance.now();
        (function step() {
          if (stopped) return done();
          const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - Math.min(1, k * 1.25), 3);
          aim = { s: th.s, t: th.t, a: th.a * Math.min(1, e * 1.4), p: th.p * e, guide: !!hint, hint: !!hint, ai: !hint };
          showGuides();
          if (k < 1) requestAnimationFrame(step); else done();
        })();
      });
    }
    function finish(why) {
      if (over) return;
      tok++; over = true; phase = 'over'; busy = false; aim = null; clearGuides(); if (ctx.onTurn) ctx.onTurn(-1);
      flipBtn.hidden = viewBtn.hidden = true;
      if (why) { const r = t(why === 'time' ? 'act.timeout' : 'act.resigned'); say(t('res.lose')); return setTimeout(() => { if (!stopped) ctx.onEnd(pvp ? { win: false, draw: false, level, score: r, pvp: true, winnerText: r } : { win: false, draw: false, level, score: r }); }, 200); }
      const sc = E.score(G.board, rules, G.n, G.x), w = sc.winner;
      const score = plain(it('res.score0', { b: sc.b, w: sc.w })) + (sc.sweep ? ' · ' + it('res.sweep', { c: cname(sc.sweep) }) : '');
      hud();
      SND.end(pvp || w === youC);
      if (pvp) { const wt = w ? it('res.win', { c: cname(w) }) : it('res.draw'); say(wt); return later(() => ctx.onEnd({ win: false, draw: !w, level, score, pvp: true, winnerText: wt + ' · ' + score }), 1300); }
      say(w === youC ? t('res.win') : !w ? t('res.draw') : t('res.lose'));
      toast((sc.sweep ? it('res.sweep', { c: cname(sc.sweep) }) + '\n' : '') + score, w === youC ? 'good' : w ? 'bad' : '', 2400);
      later(() => ctx.onEnd({ win: w === youC, draw: !w, level, score }), 1500);
    }

    /* ---------- your hand: press, pull back, let go (the 2D page's ThrowInput) ---------- */
    const MAXP = 3.6, DEAD = .35, BAND = 1.45, EDGE_IN = 1;
    const inward = s => [[0, 1], [-1, 0], [0, -1], [1, 0]][s];
    const tMin = () => wall ? 1 + E.R : E.R, clampT = v => Math.max(tMin(), Math.min(N - tMin(), v));
    const toCell = e => { const q = T3.pick(e, Y); return q ? [q.x / K + N / 2, q.z / K + N / 2] : null; };
    // the rim nearest a point outside the ice: { s, t, out (how far outside, cells) }, null inside
    function rimAt(x, y) { const o = [-y, x - N, y - N, -x], s = o.indexOf(Math.max(...o)); if (o[s] <= 0) return null; return { s, t: s === 0 || s === 2 ? x : y, out: o[s] }; }
    function aimFrom(g, ax, ay, x, y) {
      const vx = ax - x, vy = ay - y, d = Math.hypot(vx, vy); if (d < DEAD) return null;
      const [ix, iy] = inward(g.s); if (ix * vx + iy * vy <= 0) return null;
      let a = Math.atan2(ix * vy - iy * vx, ix * vx + iy * vy), lim = false;
      if (Math.abs(a) > E.DIM.ANG_MAX) { a = Math.sign(a) * E.DIM.ANG_MAX; lim = true; }
      return { s: g.s, t: g.t, a, p: Math.min(1, (d - DEAD) / MAXP), lim };
    }
    function rimBehind(an, x, y) {
      const vx = an[0] - x, vy = an[1] - y, d = Math.hypot(vx, vy); if (d < DEAD) return null;
      const ux = vx / d, uy = vy / d, R = E.R, m = tMin(); let best = null;
      const tryS = (s, k, tt) => { if (k > -1e-9 && (!best || k < best.k)) best = { s, k, t: Math.max(m, Math.min(N - m, tt)) }; };
      if (ux > 1e-6) { const k = (an[0] + R) / ux; tryS(3, k, an[1] - uy * k); }
      if (ux < -1e-6) { const k = (an[0] - N - R) / ux; tryS(1, k, an[1] - uy * k); }
      if (uy > 1e-6) { const k = (an[1] + R) / uy; tryS(0, k, an[0] - ux * k); }
      if (uy < -1e-6) { const k = (an[1] - N - R) / uy; tryS(2, k, an[0] - ux * k); }
      return best;
    }
    let drag = null, hover = null, ghost = null;
    const canAim = () => !cardEl && !stopped && !over && !busy && phase === 'place' && G.turn && human(G.turn) && !(online && M.left() <= 0);
    function setGhost(g) {
      ghost = g;
      if (!g) { if (hand) hand.visible = false; return; }
      if (!hand) newHand(G.turn); setColour(hand, G.turn); if (!hand.userData.sp !== !spSel || (hand.userData.sp && hand.userData.sp.k !== spSel)) deco(hand, spSel); const [sx, sy] = E.startOf(g, rules); put(hand, sx, sy, hAt(sx, sy)); hand.visible = true;
    }
    function showPow(e, A) { if (!A) { powEl.hidden = true; return; } powEl.hidden = false; powEl.textContent = it('pr.power') + ' ' + Math.round(A.p * 100) + '%'; powEl.style.left = e.clientX + 'px'; powEl.style.top = e.clientY + 'px'; }
    // where a press takes the disc in hand: on the water round the board (BAND) and — for a finger — its outer cells (EDGE_IN)
    function rimOf(x, y, touch) {
      let rim = rimAt(x, y);
      if (!rim && touch) { const o = [-y, x - N, y - N, -x], s = o.indexOf(Math.max(...o)); if (o[s] > -EDGE_IN) rim = { s, t: s === 0 || s === 2 ? x : y, out: 0 }; }
      return rim && rim.out <= BAND ? rim : null;
    }
    // (2026-12-09 ユーザー「スマホ：引っ張らない部分をスライドで上下左右にも移動できるように」) a finger that slides anywhere the flick
    // would not start moves the view (Table3D's pan): off the rim, or while it is not your turn to flick
    // … and with a mouse too (2026-12-10 ユーザー「PCでも関係ないところをドラッグで盤の位置を移動できるようにしてほしい」): a left drag that
    // starts off the board and off the water round it (where a press would take the disc in hand), or any drag while it is not your
    // turn to flick. On the board a mouse still aims freely (the 'free' pull), as before
    const offField = c => !c || (!rimOf(c[0], c[1], false) && (c[0] < 0 || c[0] > N || c[1] < 0 || c[1] > N));
    T3.panGate = e => { if (stopped) return false; if (e.pointerType === 'mouse' && e.button !== 0) return false;
      if (!canAim() || phase !== 'place') return true;
      const c = toCell(e); return e.pointerType === 'mouse' ? offField(c) : !c || !rimOf(c[0], c[1], true); };
    function down(e) {
      if (e.pointerType !== 'mouse' && (fingers > 1 || drag)) { if (drag) cancel({ pointerId: drag.id }); return; }   // (a pinch)
      if (phase === 'anim' && !stopped) { speedUp = 3; return; }
      if (tour && tour.tap && phase !== 'place' && !stopped && !busy) { const c = toCell(e); if (c) tour.tap(c[0], c[1]); return; }
      if (!canAim() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const c = toCell(e); if (!c || e.pointerType === 'mouse' && offField(c)) return;   // (there the drag is the view's)
      const [x, y] = c; let mode, anchor = null;
      // (2026-12-09 ユーザー「スマホ：盤の周辺部以外にも反応があるようで、ピンチインしたりする時に石が出てきたりしてバグっぽい…外周部近くで
      // 引っ張った時以外は打つアクションが出ないように」): a touch flicks only from near the rim — on the water round the board or on
      // its outer cells (EDGE_IN) — and a second finger (a pinch) drops the flick; elsewhere the touch is the camera's
      const touch = e.pointerType !== 'mouse', rim = rimOf(x, y, touch);
      if (rim) { setGhost({ s: rim.s, t: clampT(rim.t) }); mode = 'slide'; }
      else if (touch) return;
      else { mode = 'free'; anchor = [x, y]; setGhost(null); }
      e.preventDefault(); e.stopPropagation();
      try { ctx.el.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { id: e.pointerId, mode, anchor }; hover = null; aim = null; showGuides();
    }
    function move(e) {
      if (!drag) {
        if (e.pointerType === 'mouse') { const c = toCell(e), off = !canAim() || phase !== 'place' || offField(c), cu = off && !stopped ? 'grab' : ''; if (ctx.el.style.cursor !== cu) ctx.el.style.cursor = cu; }
        if (e.pointerType === 'mouse' && canAim()) { const c = toCell(e), rim = c && rimAt(c[0], c[1]); const h = rim && rim.out <= BAND ? { s: rim.s, t: clampT(rim.t) } : null; if (JSON.stringify(h) !== JSON.stringify(hover)) { hover = h; showGuides(); } }
        return;
      }
      if (e.pointerId !== drag.id) return;
      const c = toCell(e); if (!c) return; const [x, y] = c;
      if (drag.mode === 'free') {
        const s0 = rimBehind(drag.anchor, x, y), g = s0 ? { s: s0.s, t: s0.t } : null;
        const A = g ? aimFrom(g, drag.anchor[0], drag.anchor[1], x, y) : null;
        setGhost(A ? g : null);
        aim = A ? Object.assign(A, { from: drag.anchor, to: [x, y] }) : null;
        showPow(e, A); say(A ? it('pr.pull') : plain(it('pr.place'))); showGuides(); return;
      }
      const g = ghost; if (!g) return;
      const [ix, iy] = inward(g.s), [gx, gy] = E.startOf(g, rules);
      if (drag.mode === 'slide') {
        const back = -((x - gx) * ix + (y - gy) * iy);
        if (back < DEAD + .1) { g.t = clampT(g.s === 0 || g.s === 2 ? x : y); setGhost(g); aim = null; showPow(e, null); showGuides(); return; }
        drag.mode = 'aim'; drag.anchor = E.startOf(g, rules);
      }
      const A = aimFrom(g, drag.anchor[0], drag.anchor[1], x, y);
      aim = A ? Object.assign(A, { from: drag.anchor, to: [x, y] }) : null;
      showPow(e, A); showGuides();
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const A = aim; drag = null; powEl.hidden = true;
      if (A && A.p >= 0 && canAim()) { aim = null; const th = { s: A.s, t: A.t, a: A.a, p: A.p }; if (spSel && spLeft(G.turn) > 0) th.k = spSel; play(tour && tour.assist ? tour.assist(th, G.board) || th : th); return; }
      aim = null; setGhost(null); if (!tour) say(pvp ? it('turn', { c: cname(G.turn) }) : t('p.turn')); showGuides();
    }
    function cancel(e) { if (drag && e.pointerId === drag.id) { drag = null; aim = null; powEl.hidden = true; setGhost(null); showGuides(); } }
    // the fingers on the screen (a second one down while flicking is a pinch: cancel)
    let fingers = 0;
    const fDown = e => { if (e.pointerType !== 'mouse') fingers++; }, fUp = e => { if (e.pointerType !== 'mouse') fingers = Math.max(0, fingers - 1); };
    addEventListener('pointerdown', fDown, true); addEventListener('pointerup', fUp, true); addEventListener('pointercancel', fUp, true);
    const onDown = e => { const tg = e.target; if (tg && tg.closest && tg.closest('button,a,input,select,textarea,label,.irhow')) return; down(e); };
    ctx.el.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', cancel, true);
    const prevTouch = ctx.el.style.touchAction; ctx.el.style.touchAction = 'none';

    /* ---------- the water flows (2026-12-08 ユーザー「本当に水が流れているような海っぽい感じに」) ---------- */
    // the board's tick (models/icereversi.js) moves the swell, the drifting ice and the floes: about 30 frames a second
    // (25 on a phone) while someone is playing; 40 s without a touch and it eases to a stop (a still screen draws nothing),
    // the next touch sets it going again. Reduced motion: still water.
    let wRaf = 0, wLast = 0, wT = 0, wSp = 1, wAct = performance.now();
    const wStill = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), wGap = T3.coarse ? 39 : 32;
    function waterTick(now) {
      wRaf = 0; if (stopped || !U.tick || document.hidden) return;
      if (wLast && now - wLast < wGap) { wRaf = requestAnimationFrame(waterTick); return; }
      const dt = wLast ? Math.min(.1, (now - wLast) / 1000) : 0, idle = now - wAct > 40000; wLast = now;
      wSp += ((idle ? 0 : 1) - wSp) * Math.min(1, dt * 1.2); wT += dt * wSp; U.tick(wT); if (T3.redraw) T3.redraw(); else kick(1);
      if (!idle || wSp > .01) wRaf = requestAnimationFrame(waterTick);
    }
    const waterWake = () => { wAct = performance.now(); if (!wRaf && !wStill && !stopped) { wLast = 0; wRaf = requestAnimationFrame(waterTick); } };
    const onVis = () => { if (!document.hidden) waterWake(); };
    addEventListener('pointerdown', waterWake, true); addEventListener('pointermove', waterWake, true); document.addEventListener('visibilitychange', onVis);
    if (U.tick) U.tick(0); waterWake();

    /* ---------- 盤面反転 and the view switch (as crokinole) ---------- */
    const FK = 'atlas-flip-icereversi';
    let flipped = false;
    let viewA = 0, viewRaf = 0;
    function viewTo(now) {
      let to = flipped ? Math.PI : 0; if (!T3.turn) return;
      cancelAnimationFrame(viewRaf);
      let from = viewA; if (to - from > Math.PI + 1e-6) from += 2 * Math.PI; else if (from - to > Math.PI + 1e-6) from -= 2 * Math.PI;
      const Dm = now || Math.abs(to - from) < 1e-3 ? 0 : 750, t0 = performance.now(), ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const set = (a, sc) => { viewA = a; const m = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (Math.abs(m) < 1e-4 && sc === 1) T3.turn(null); else T3.turn(a, sc); };
      if (!Dm) { set(to, 1); return; }
      const step = () => { if (stopped) return; const k = Math.min(1, (performance.now() - t0) / Dm), e = ease(k); set(from + (to - from) * e, 1 - .16 * Math.sin(Math.PI * e)); if (k < 1) viewRaf = requestAnimationFrame(step); else set(to, 1); };
      viewRaf = requestAnimationFrame(step);
    }
    const FLIPT = { ja: '盤面を反転', en: 'Flip the board', zh: '翻转棋盘', ko: '판 뒤집기', es: 'Girar el tablero', fr: 'Retourner le plateau', pt: 'Girar o tabuleiro', de: 'Brett drehen', hi: 'बोर्ड पलटें', ar: 'قلب اللوحة', ru: 'Перевернуть доску', 'zh-TW': '翻轉棋盤', id: 'Balik papan', tr: 'Tahtayı çevir' };
    const VIEWT = { ja: ['上から見る', '斜めから見る'], en: ['View from above', 'View at an angle'], zh: ['从上方看', '斜着看'], 'zh-TW': ['從上方看', '斜著看'], ko: ['위에서 보기', '비스듬히 보기'], es: ['Vista desde arriba', 'Vista en ángulo'], fr: ['Vue de dessus', 'Vue en biais'], pt: ['Ver de cima', 'Ver em ângulo'], de: ['Von oben', 'Schräg von oben'], ru: ['Вид сверху', 'Вид под углом'], tr: ['Üstten bak', 'Açılı bak'], id: ['Lihat dari atas', 'Lihat miring'], hi: ['ऊपर से देखें', 'तिरछा देखें'], ar: ['عرض من الأعلى', 'عرض بزاوية'] };
    const mkBtn = (cls, html, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', e => { e.preventDefault(); fn(); }); ['pointerdown', 'pointermove', 'pointerup'].forEach(k => b.addEventListener(k, e => e.stopPropagation())); return b; };
    const flipBtn = mkBtn('irflip', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a8 8 0 0 1 14.3-3.3"/><path d="M18.6 2.6v3.3h-3.3"/><path d="M20 15a8 8 0 0 1-14.3 3.3"/><path d="M5.4 21.4v-3.3h3.3"/><circle cx="12" cy="12" r="3"/></svg>', FLIPT[lang] || FLIPT.en, () => { flipped = !flipped; try { localStorage.setItem(FK, flipped ? '1' : '0'); } catch (e) {} viewTo(); });
    const ICO_TOP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 12h16M12 4v16"/></svg>';
    const ICO_ANG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 8h12l3 9H3z"/><path d="M12 8v9"/></svg>';
    const viewBtn = mkBtn('irflip irview', '', '', () => { topView = !topView; try { localStorage.setItem(VK, topView ? 'top' : 'angle'); } catch (e) {} viewSync(); if (T3.fit) T3.fit(baseFit()); kick(800); });
    const viewSync = () => { const Lv = VIEWT[lang] || VIEWT.en, lab = topView ? Lv[1] : Lv[0]; viewBtn.innerHTML = topView ? ICO_ANG : ICO_TOP; viewBtn.title = lab; viewBtn.setAttribute('aria-label', lab); };
    const layer = document.getElementById('bv') || document.body;
    viewSync(); if (!tour) layer.appendChild(viewBtn); viewTo(true);   // (2026-12-08 ユーザー「盤の回転アイコンは不要」: the flip button is gone, the view stays as it was turned)
    const onFlipKey = e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); flipBtn.click(); } };
    

    /* ---------- the board, picked at the start (2026-12-09 ユーザー「盤面選択はフチボウみたいにプレイ時に選択する形に」) ---------- */
    // the board view shows the board last played; the game opens with the picker (atlas/games/boardpick.js): each board's
    // picture, its name and how its ice slides. Picking one swaps the board's own parts in place (the discs are remade in its
    // look) and the ice with it; the first time a board is built the loading bar shows (AtlasLookBar, atlas/app.js).
    function setLook(v, once) {   // once: this game only (レート戦's random board: the player's own choice stays saved)
      if (v === look || stopped) return; look = v; rules = rulesFor(v);
      if (!once) try { if (T3.setBoard) T3.setBoard('icereversi', v); } catch (e) {}
      const build = () => {
        if (stopped) return;
        const nb = T3.MODELS.icereversi(true, v, { wall, pro });
        modelKids.forEach(c => board.remove(c)); modelKids = new Set(nb.children); [...nb.children].forEach(c => board.add(c)); board.userData = nb.userData; U = board.userData;
        pcs.forEach(g => drop(g)); pcs = new Array(64).fill(null); drop(hand); hand = null; board.remove(gd); board.add(gd);
        syncAll(); if (U.tick) U.tick(wT); kick(600);
      };
      if (window.AtlasLookBar) window.AtlasLookBar('icereversi|bd|' + v, build); else build();
    }
    const pick = () => {
      if (stopped) return;
      // レート戦: the board is drawn at random — no picker (2026-12-09 user 「レート戦の盤選択はランダムに」)
      if (ctx.mode === 'rated') { setLook(BDL[Math.floor(Math.random() * BDL.length)], true); goNow(); return; }
      if (!window.AtlasBoardPick) { goNow(); return; }
      const P = window.AtlasBoardPick, il = PICK[lang] ? lang : 'en';
      P({ lang, list: BDL, cur: look, name: k => T3.boardName ? T3.boardName(k, lang, 'icereversi') : k, thumb: k => T3.boardThumb ? T3.boardThumb('icereversi', k) : '',
        pick: k => new URL('img/pick/icereversi-' + k + '.webp?v=6', location.href).href, color: '#1f86c8', sub: PICK[il].sub, desc: k => PICK[il][E.ICE_OF[k] || 'std'],
        opts: [{ id: 'ends', name: evx(lang, 'ends'), desc: evx(lang, 'endsD'), on: ends2 }].concat(wall ? [] : [{ id: 'guard', name: evx(lang, 'gd'), desc: evx(lang, 'gdD'), on: guard }]).concat([{ id: 'pal', name: evx(lang, 'pal'), desc: evx(lang, 'palD'), on: palOn }]),
        onOpt: (id, on) => { if (id === 'guard') { guard = on; try { localStorage.setItem(GDK, on ? '1' : '0'); } catch (e) {} rules = rulesFor(look); return; } if (id === 'pal') { palOn = on; try { localStorage.setItem(PALK, on ? '1' : '0'); } catch (e) {} palaceLoad(on); return; } if (id !== 'ends') return; ends2 = on; try { localStorage.setItem(ENDK, on ? '1' : '0'); } catch (e) {} rules = rulesFor(look); },
        click: () => SND.place(), onPick: setLook, onStart: v => { setLook(v); goNow(); }, onBack: () => { const q = document.getElementById('bvQuit'); if (q) q.click(); } });
    };

    /* ---------- go ---------- */
    const goNow = () => { G = E.replay(acts, rules, gseed); syncAll(); hud(); SND.start(); later(next, 650 + palIntro()); };
    let tourDone = null;
    // online: straight in (no how-to card, no board picker — the clock is running); a resumed game starts from the record
    function goOnline() {
      fromRecord(); told = true; hud(); SND.start();
      later(() => toast(evx(lang, 'olNow', { k: sizeName(kind, lang) + (guard && !wall ? (lang === 'ja' ? '・' : ' · ') + evx(lang, 'gd') : '') }), '', 2600), 300);   // (the drawn 種目)
      M.on(() => { pump(); if (!over) hud(); });
      olT = setInterval(() => { if (stopped || over) return; hud(); if (M.toMove() === me && phase === 'place' && window.CountTick) CountTick.feed(M.left(), 'ol'); }, 250);
      later(next, 650);
    }
    if (tour) { told = true; syncAll(); }
    else if (online) goOnline();
    else if (RS) { told = true; goNow(); }   // (続きから: straight back to the board)
    else if (howtoOn() && !pvp) { told = true; howtoCard(pick); } else { told = true; pick(); }

    const myTurn = () => !stopped && !over && !busy && G.turn && human(G.turn) && phase === 'place';
    // phones: the game has no bottom bar (no resign button there), so the talk sits right at the bottom edge, above the home indicator
    // (2026-12-09 ユーザー「スマホ版の喋り演出と上から見るスイッチボタンの位置を下げて良いかも（投了ボタンなどが無いので」)
    const sabPx = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;height:var(--sab,env(safe-area-inset-bottom))'; document.body.appendChild(d); const h = d.offsetHeight || 0; d.remove(); return h; };
    const spUp = () => spBar.isConnected && !spBar.hidden ? spBar.offsetHeight + 12 : 0;
    const npcPlace = () => innerWidth <= 600 ? { cx: innerWidth / 2, w: innerWidth - 24, bot: 2 + sabPx() + spUp() } : spUp() ? { cx: innerWidth / 2, w: Math.min(600, innerWidth - 24), bot: 18 + spUp() } : null;
    if (!pvp && !online) window.__npcPlace = npcPlace;
    const api = {
      human: 0, noBar: true, noUndo: true, noHint: true, noResign: true, inset: () => !pvp && !online ? (innerWidth >= 820 ? 76 : 96) : 0,
      canUndo: () => !pvp && !online && myTurn() && hist.length > 1,
      undo() {
        if (!api.canUndo()) return;
        tok++; hist.pop(); const n = hist.pop(); acts = acts.slice(0, n); G = E.replay(acts, rules, gseed); busy = false; drag = null; aim = null;
        setGhost(null); syncAll(); next();
      },
      canHint: () => !online && myTurn(),
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const my = tok; say('💡…');
        return think(G.board, G.turn, E.LV_MAX).then(res => {
          if (stopped || my !== tok || phase !== 'place' || !res) return false;
          const th = res.th; if (SPON) { spSel = th.k && spLeft(G.turn) > 0 ? th.k : ''; spSync(); } showAim(th, G.turn, 500, true).then(() => { toast(tx('hint', { p: Math.round(th.p * 100) }) + (th.k ? '　' + spx(lang, th.k) : '')); say(t('p.turn')); });
          return true;
        });
      },
      canResign: () => !stopped && !over,
      resign() { if (online) { M.resign(); return; } finish('resign'); },
      canSave: () => !stopped && !over && !busy && !!acts.length,   // 途中セーブ: the flicks so far (the game replays from its seed)
      snap: () => stopped || over || online || tour || rated || !acts.length ? null : { acts: acts.map(a => Object.assign({}, a)), seed: gseed, ply: acts.length },   // (online: the record's resignation ends it, on both sides)
      timeout() { if (online) return; finish('time'); },
      stop() {
        if (online) { if (!over && M.g && M.g.status === 'play') M.resign(); M.stop(); clearInterval(olT); if (T3.live) T3.live(false); }   // (leaving a game in progress = resigning it)
        if (window.__npcPlace === npcPlace) window.__npcPlace = null;
        stopped = true; tok++; timers.forEach(clearTimeout); SND.slide(0); SND.stop(); SND.stopStart(); SND.bgmBind(false);
        if (T3.boSet) T3.boSet(true); if (T3.fx) T3.fx(false);
        if (window.AtlasGameOpt && window.AtlasGameOpt[0] === flipOpt) window.AtlasGameOpt = null;
        ctx.el.removeEventListener('pointerdown', onDown); removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', cancel, true); removeEventListener('pointerdown', fDown, true); removeEventListener('pointerup', fUp, true); removeEventListener('pointercancel', fUp, true);
        removeEventListener('pointerdown', waterWake, true); removeEventListener('pointermove', waterWake, true); document.removeEventListener('visibilitychange', onVis); cancelAnimationFrame(wRaf);
        removeEventListener('resize', onResize); ctx.el.style.touchAction = prevTouch; document.removeEventListener('keydown', onFlipKey);
        css.remove(); powEl.remove(); snowOff(); if (windEl) windEl.remove(); if (toastEl) toastEl.remove(); if (cardEl) cardEl.remove(); if (worker) worker.terminate();
        palBusy++; palace(false); cancelAnimationFrame(viewRaf); cancelAnimationFrame(fxRaf); flipBtn.remove(); viewBtn.remove(); spBar.remove(); if (T3.turn) T3.turn(null); T3.panGate = null;
        Object.values(MAT).forEach(m => m.dispose()); own.forEach(m => m.dispose()); Object.values(GEO).forEach(g => g.dispose()); AIM.dispose(); Object.values(TEX).forEach(t => t.dispose());
      },
      _debug: { board: () => board, G: () => G, phase: () => phase, online: () => online ? { me, applied, n: M.n, status: M.g && M.g.status, over } : null, acts: () => acts, play: th => { if (phase !== 'place') return false; play(th); return true; }, cell: (x, y) => { const [a, b] = wx(x, y); return T3.project ? T3.project(a, b, Y) : null; }, speed: k => { speedUp = k; }, rules: () => rules, ends2: () => ends2, free: on => { dbgFree = !!on; }, setBoard: a => { G.board = Int8Array.from(a); syncAll(); hud(); }, crack: a => { if (G.x) { G.x.crack = Uint8Array.from(a); iceMarks(G.x.crack, true); } }, splash: (x, y, big) => splash(x, y, big), burst: (x, y, l) => { const [a, b] = wx(x, y); frostBurst(a, b, l || 1, true); } },
    };
    // the rules course's hold on the board: set a position (new discs drop in), let the player flick, play a flick itself
    if (tour) api.tour = {
      set(b, o) {
        o = o || {}; tok++; busy = false; drag = null; aim = null; hover = null; drop(hand); hand = null; powEl.hidden = true;
        const nb = Int8Array.from(b), fresh = [];
        for (let q = 0; q < 64; q++) {
          const g = pcs[q];
          if (g && g.userData.c !== nb[q]) { drop(g); pcs[q] = null; }
          if (nb[q] && !pcs[q]) { const ng = pcs[q] = mk(nb[q]); setColour(ng, nb[q]); fresh.push(q); }
        }
        G = { board: nb, turn: 1, n: o.n || 0, left: [0, E.STOCK, E.STOCK], hist: [] };
        targets = !!o.targets; tourHl = o.hl || []; phase = o.play ? 'place' : 'wait';
        for (let q = 0; q < 64; q++) if (pcs[q] && !fresh.includes(q)) { const g = pcs[q]; g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.userData.shadow.visible = true; put(g, E.cellX(q), E.cellY(q)); }
        if (fresh.length) {
          const t0 = performance.now(), my = tok;
          (function s() { if (stopped || my !== tok) { fresh.forEach(q => { if (pcs[q]) put(pcs[q], E.cellX(q), E.cellY(q)); }); return; } const k = Math.min(1, (performance.now() - t0) / 420), e = 1 - Math.pow(1 - k, 3); fresh.forEach(q => { if (pcs[q]) put(pcs[q], E.cellX(q), E.cellY(q), (1 - e) * 1.4); }); kick(120); if (k < 1) requestAnimationFrame(s); else SND.place(); })();
        }
        showGuides(); kick(300);
      },
      allow(on) { if (stopped || busy) return; phase = on ? 'place' : 'wait'; if (!on) { drag = null; aim = null; setGhost(null); } showGuides(); },
      // a flick played for the player to watch: the disc on the rim, the arrow growing, then the flick → the result
      show(th) { return new Promise(done => { if (stopped) return done(null); phase = 'wait'; const my = tok; showAim(th, 1, 750).then(() => { if (stopped || my !== tok) return done(null); later(() => { tourDone = done; phase = 'place'; play(th); }, 160); }); }); },
      busy: () => busy, phase: () => phase, G: () => G, dims: { S, Y, K }, rules,
      cell: (x, y) => { const [a, b] = wx(x, y); return T3.project ? T3.project(a, b, Y) : null; },
    };
    window.__icereversiTable = api;
    return api;
  }

  const HOW_CSS = ''
    + '.irhow{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(10,12,22,.55);padding:16px}.irhow-c{background:#fff;color:#1d2133;border-radius:24px;box-shadow:0 0 0 4px #2f86c8,0 18px 50px rgba(0,0,0,.45);padding:22px 22px 18px;width:min(480px,100%);max-height:100%;overflow:auto}.irhow h2{margin:0 0 14px;font-size:24px;font-weight:900;text-align:center;color:#2f86c8}'
    + '.irhow ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.irhow li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;background:#eef6fc;border-radius:16px;padding:8px 6px 10px;min-width:0}.irhow li svg{width:100%;height:auto;display:block}.irhow li i{position:absolute;left:8px;top:8px;width:24px;height:24px;border-radius:50%;background:#2f86c8;color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:900;z-index:1}.irhow li b{font-size:15px;font-weight:900;line-height:1.25;margin-top:4px;text-wrap:balance}.irhow li span{font-size:12.5px;font-weight:700;color:#5b6272;line-height:1.3;margin-top:3px;text-wrap:balance}'
    + '.irhow .ft{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 14px;margin-top:14px}.irhow label{display:flex;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:700;color:#556}.irhow p.n{margin:0;font-size:13px;color:#667}.irhow button{display:block;width:100%;margin-top:14px;padding:13px;border:0;border-radius:99px;background:#ff5d5d;color:#fff;font-size:19px;font-weight:900;box-shadow:0 3px 0 #c23b3b;cursor:pointer}'
    + '@keyframes irh-pull{0%,12%{transform:translateY(0)}55%,80%{transform:translateY(24px)}100%{transform:translateY(0)}}@keyframes irh-line{0%,12%{transform:scaleY(0)}55%,80%{transform:scaleY(1)}100%{transform:scaleY(0)}}@keyframes irh-arr{0%,12%{transform:scaleY(.15);opacity:.3}55%,80%{transform:scaleY(1);opacity:1}100%{transform:scaleY(.15);opacity:.3}}.irh-f{animation:irh-pull 2.8s ease-in-out infinite}.irh-l{transform-origin:60px 54px;animation:irh-line 2.8s ease-in-out infinite}.irh-ar{transform-origin:60px 54px;animation:irh-arr 2.8s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.irh-f,.irh-l,.irh-ar{animation:none}}'
    // on a computer (2026-12-09 ユーザー「はじき方はもう少し大きく表示するように＠PC」): the card fills most of the screen and
    // everything in it scales with the card's width (container units), so it reads at a glance from the chair
    + '@media (min-width:900px) and (min-height:600px){.irhow{padding:3vh 3vw}.irhow-c{width:min(1080px,84vw,122vh);padding:clamp(26px,3.2vw,46px) clamp(28px,3.6vw,52px) clamp(22px,2.6vw,38px);border-radius:32px;container-type:inline-size}'
    + '.irhow h2{font-size:clamp(28px,4.4cqi,46px);margin-bottom:2.2cqi}.irhow ol{gap:2cqi}.irhow li{border-radius:2.4cqi;padding:1.4cqi 1.2cqi 2cqi}.irhow li i{width:3.6cqi;height:3.6cqi;font-size:2.1cqi;left:1.3cqi;top:1.3cqi}'
    + '.irhow li b{font-size:clamp(19px,2.9cqi,30px);margin-top:1cqi}.irhow li span{font-size:clamp(14px,2.05cqi,21px);margin-top:.7cqi;line-height:1.4}'
    + '.irhow .ft{margin-top:2.2cqi}.irhow label{font-size:clamp(14px,2cqi,20px);gap:1.2cqi}.irhow label input{width:2.2cqi;height:2.2cqi}.irhow p.n{font-size:clamp(13px,1.8cqi,18px)}'
    + '.irhow button{margin-top:2.2cqi;padding:1.9cqi;font-size:clamp(19px,3cqi,30px);box-shadow:0 .5cqi 0 #c23b3b}}';
  const howCss = () => { if (document.getElementById('irhow-css')) return; const s = document.createElement('style'); s.id = 'irhow-css'; s.textContent = HOW_CSS; document.head.appendChild(s); };
  const ICE_BG = '<rect x="6" y="4" width="108" height="76" rx="8" fill="#eaf5fc" stroke="#9cc6e0" stroke-width="2"/><path d="M33 4v76M60 4v76M87 4v76M6 30h108M6 56h108" stroke="#cfe3f1" stroke-width="1.2"/>';
  const DK = (cx, cy, c) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${c === 1 ? '#1b1c1f' : '#f7f7f2'}" stroke="${c === 1 ? '#000' : '#b9bdc4'}" stroke-width="1.5"/><ellipse cx="${cx - 3}" cy="${cy - 3.5}" rx="3.2" ry="2" fill="#fff" opacity="${c === 1 ? .22 : .7}"/>`;
  const FIN = '<circle r="9" fill="#ff8a1f" opacity=".28"/><circle r="5" fill="#ff8a1f"/>';
  const PICS = [
    `<svg viewBox="0 0 120 84">${ICE_BG}<rect x="8" y="46" width="104" height="32" rx="6" fill="#2f86c8" opacity=".12"/><g class="irh-ar"><path d="M60 52V30" stroke="#2f86c8" stroke-width="4" stroke-linecap="round"/><path d="M52 34l8-10 8 10z" fill="#2f86c8"/></g><path class="irh-l" d="M60 54v24" stroke="#ff8a1f" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="54" r="3" fill="#ff8a1f"/><g transform="translate(60 54)"><g class="irh-f">${FIN}</g></g></svg>`,
    `<svg viewBox="0 0 120 84">${ICE_BG}<rect x="51" y="5" width="18" height="24" rx="3" fill="#ffd84a" opacity=".35"><animate attributeName="opacity" values="0;0;.55;0" keyTimes="0;.55;.7;1" dur="2.8s" repeatCount="indefinite"/></rect>`
      + `<path d="M60 76V20" stroke="#2f86c8" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round" opacity=".7"/>`
      + `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -58;0 -58;0 0" keyTimes="0;.55;.92;1" calcMode="spline" keySplines=".15 .75 .3 1;0 0 1 1;0 0 1 1" dur="2.8s" repeatCount="indefinite"/>${DK(60, 76, 1)}</g></svg>`,
    `<svg viewBox="0 0 120 84">${ICE_BG}${DK(33, 43, 1)}<g transform="translate(60 43)"><g><animateTransform attributeName="transform" type="scale" values="1 1;1 1;0 1;1 1;1 1" keyTimes="0;.5;.58;.66;1" dur="2.8s" repeatCount="indefinite"/>${DK(0, 0, 1)}<g><animate attributeName="opacity" values="1;0;1" keyTimes="0;.58;.98" calcMode="discrete" dur="2.8s" repeatCount="indefinite"/>${DK(0, 0, 2)}</g></g></g>`
      + `<g><animateTransform attributeName="transform" type="translate" values="30 0;0 0;0 0" keyTimes="0;.42;1" calcMode="spline" keySplines=".15 .75 .3 1;0 0 1 1" dur="2.8s" repeatCount="indefinite"/>${DK(87, 43, 1)}</g>`
      + `<g fill="#ffc93a" opacity="0"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.6;.7;.9" dur="2.8s" repeatCount="indefinite"/><path d="M60 20l2.2 5 5 2.2-5 2.2-2.2 5-2.2-5-5-2.2 5-2.2z"/><path d="M76 26l1.5 3.4 3.4 1.5-3.4 1.5-1.5 3.4-1.5-3.4-3.4-1.5 3.4-1.5z"/><path d="M45 27l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z"/></g></svg>`,
  ];
  // the how-to card (module level: the game's first flick, and the card's 「あそびかた」 chip — atlas/app.js ad.howTo, 2026-12-16 ユーザー「開始時に表示が出るものは付けてください」)
  function howCardM(lang, t, done, never) {
    howCss(); const L = TXT[lang] || TXT.en, tx = (k, o) => { let s = L[k] != null ? L[k] : (TXT.en[k] != null ? TXT.en[k] : k); if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const d = document.createElement('div'); d.className = 'irhow'; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
    d.innerHTML = `<div class="irhow-c" role="dialog" aria-modal="true"><h2>${esc(tx('how'))}</h2><ol>${[1, 2, 3].map(n => `<li><i>${n}</i>${PICS[n - 1]}<b>${esc(tx('t' + n))}</b><span>${esc(tx('s' + n))}</span></li>`).join('')}</ol><div class="ft"><label${never === false ? ' style="display:none"' : ''}><input type="checkbox"> ${esc(tx('never'))}</label><p class="n">${esc(tx('note', { r: t('bv.rules') }))}</p></div><button type="button">${esc(tx('ok'))}</button></div>`;
    const close = () => { if (d.querySelector('input').checked) { try { localStorage.setItem('atlas-icereversi-howto', 'off'); } catch (e) {} } d.remove(); done && done(); };
    d.querySelector('button').onclick = close;
    ['pointerdown', 'pointermove', 'pointerup'].forEach(k => d.addEventListener(k, e => e.stopPropagation()));
    document.body.appendChild(d); return d;
  }

  window.Atlas3D = window.Atlas3D || {};
  window.Atlas3D.icereversi = { howTo: { open: (l, t) => { if (!document.querySelector('.irhow')) howCardM(l, t || (k => k), null, false); } }, online: { lens: l => (window.Online3D ? [['f1', Online3D.tr(l, 'fis', { m: 1, i: 3 })], ['f2', Online3D.tr(l, 'fis', { m: 2, i: 5 })]] : [['f1', '1+3'], ['f2', '2+5']]),
    // the room's own settings (atlas/online3d.js: the room pane): 種目 · 盤 (ランダム for both) · 2エンド (start: M.opts)
    room: (l, T3) => { const OT = k => Online3D.tr(l, k), B = T3 && T3.BOARDS && T3.BOARDS.icereversi ? T3.BOARDS.icereversi.list : ['rink', 'lake', 'glacier', 'frost', 'cave', 'crater'];
      return [{ id: 'k', label: sizeLabel(l), rnd: true, def: '*', items: SIZES.filter(z => EV_OF[z] !== 'sp').map(z => ({ v: String(z), name: sizeName(z, l), img: (kindArt('bvSize', z).match(/src="([^"]+)"/) || [])[1] || '' })) },
        { id: 'b', label: OT('board'), rnd: true, def: 'rink', items: B.map(k => ({ v: k, name: T3 && T3.boardName ? T3.boardName(k, l, 'icereversi') : k, img: T3 && T3.boardThumb ? T3.boardThumb('icereversi', k) : '' })) },
        { id: 'e', label: evx(l, 'ends'), def: '0', items: [{ v: '0', name: OT('off'), tag: '' }, { v: '1', name: OT('on'), tag: evx(l, 'ends'), desc: evx(l, 'endsD') }] },
        { id: 'g', label: evx(l, 'gd'), def: '0', items: [{ v: '0', name: OT('off'), tag: '' }, { v: '1', name: OT('on'), tag: evx(l, 'gd'), desc: evx(l, 'gdD') }] }]; } }, levels: 20, sides: true, modes: ['ai', 'pvp'], table: true, mx: true, tableModes: ['ai', 'pvp'], clock: 'ir', kindFirst: true, sizes: SIZES, size0: 0, rtKinds: true, olKind: l => evx(l, 'olK'), olOpt: { key: 'g', items: l => [['1', evx(l, 'olG1')], ['0', evx(l, 'olG0')]] }, sizeLabel, sizeName, optInfo, kindArt, levelInfo, start, TXT };
})();
