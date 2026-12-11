/* ヴォイドスコープ — the rules course: what the game is, sending light, then the ways light answers (吸いこまれる・曲がる・
   はね返る・二度曲がる), the marks and the check, and the count — each SHOWN first on the real board (a ghost fingertip sends the
   rays a person would, the lamp a step starts from glows), then handed over on another box: find the holes and check.
   The same course view as 橋をかけろ / ひとふでライン (dialog, steps line, stage). Done steps: localStorage 'aicoding-blackhole-rules'. */
(function () {
'use strict';
const A = window.BlackHoleApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'ヴォイドスコープとは', origin: '1970年代・イギリス（推理ゲーム）', players: '1人', time: '1問 2〜10分',
    hist: '外から送った光の出かたで、箱の中に隠れた玉の位置を当てる推理ゲームは、1970年代のイギリスで考案されました。ここで隠れているのはブラックホール。答えはいつも一つに決まります。',
    win: 'ふちの灯りから光を送り、返ってきた答えを手がかりに、隠れたブラックホールをすべて当てればクリア。使った光が少ないほど★が増えます。',
    cult: 'ほんもののブラックホールも光を出さないので、直接は見えません。天文学者はまわりの光の曲がり方やガスの輝きから位置を突きとめ、2019年にはその影が初めて写真に写りました。',
    f1t: '光を送る', f1b: 'ふちの<b>灯りをタップ</b>すると、光がまっすぐ進みます。何にも出会わなければ反対側から出て、入口と出口に<b>同じ色・同じ番号</b>がつきます。', f1k: '光を3本送ろう（{m}/3）', f1ok: 'その調子です！',
    tk: '光を送って穴を当てよう', ok: '見つけました！',
    mkt: '目印と答え合わせ', mkb: 'マスを<b>タップ</b>で「穴」の目印、もう一度で「なし」の×、もう一度で消えます（長押しでも×）。目印が穴の数そろったら<b>答え合わせ</b>。まちがえると光5本分が足されます。', mkk: '×も使って2つの穴を当てよう',
    oH: '吸いこまれた！ 正面にブラックホールがあります', oR: 'はね返って、入った灯りに戻りました', oS: 'まっすぐ通りぬけました。道とすぐ横に穴はありません', oB: '曲がって、同じ番号の灯りから出ました',
    wr: 'ちがう場所があります。もう少し光を送ってみよう', finB: 'ルールはここまで。ステージ1から、光を送ってみましょう。' },
  en: { intro: 'What is Voidscope?', origin: '1970s · Britain (deduction game)', players: '1 player', time: '2–10 min a puzzle',
    hist: 'The deduction game of finding balls hidden in a box from how rays sent in come back out was devised in Britain in the 1970s. Here, what hides is black holes. There is always exactly one answer.',
    win: 'Send light in from the lamps on the rim and use the answers to find every hidden black hole. The fewer rays you use, the more ★ you earn.',
    cult: 'Real black holes give off no light, so no one sees them directly. Astronomers find them by how nearby light bends and how infalling gas glows — and in 2019 a black hole’s shadow was photographed for the first time.',
    f1t: 'Send light', f1b: '<b>Tap a lamp</b> on the rim and light travels straight in. If it meets nothing it leaves on the far side, and the entry and exit get <b>the same colour and number</b>.', f1k: 'Send three rays ({m}/3)', f1ok: 'That’s the way!',
    tk: 'Send light, then mark the black holes', ok: 'Found them!',
    mkt: 'Marks and checking', mkb: '<b>Tap</b> a cell to mark “a hole here”, again for an × (“empty”), once more to clear it (a long press also gives ×). When you have as many marks as holes, press <b>Check</b>. A wrong answer adds 5 rays.', mkk: 'Use × marks too, and find the two black holes',
    oH: 'Swallowed! A black hole is straight ahead of the light', oR: 'It turned back to the lamp it came from', oS: 'Straight through — no hole on that line or right beside it', oB: 'It bent and came out at the lamp with the same number',
    wr: 'Some marks are off. Try sending a little more light', finB: 'That’s all the rules. Start with stage 1 and send in your first light.' },
  zh: { intro: '什么是“虚空镜”', origin: '1970年代・英国（推理游戏）', players: '1人', time: '每题2〜10分钟',
    hist: '从外面射入光线、根据光的出口推断箱中隐藏的球，这种推理游戏于1970年代在英国诞生。这里藏着的是黑洞。答案总是唯一的。',
    win: '从边上的灯射入光，根据返回的答案找出所有隐藏的黑洞即可过关。用的光越少，★越多。',
    cult: '真正的黑洞不发光，无法直接看到。天文学家根据周围光线的弯曲和气体的光芒找到它们的位置；2019年，黑洞的影子第一次被拍了下来。',
    f1t: '射入光线', f1b: '<b>点边上的灯</b>，光就会笔直前进。如果什么也没遇到，就从对面出来，入口和出口会标上<b>相同的颜色和编号</b>。', f1k: '射入3道光试试（{m}/3）', f1ok: '就是这样！',
    tk: '射入光线，给黑洞做标记', ok: '找到了！',
    mkt: '标记与核对', mkb: '<b>点格子</b>标记“这里有黑洞”，再点一次是×（没有），再点一次清除（长按也是×）。标记数与黑洞数相同后按<b>核对答案</b>。答错会加5道光。', mkk: '也用上×，找出2个黑洞',
    oH: '被吞掉了！光的正前方有黑洞', oR: '弹回来了，回到了射入的灯', oS: '笔直穿过。这条路和紧邻的两侧都没有黑洞', oB: '转弯后，从同编号的灯出来了',
    wr: '有标错的地方。再多射几道光看看吧', finB: '规则就这些。从第1关开始射入光线吧。' },
  'zh-TW': { intro: '什麼是「虛空鏡」', origin: '1970年代・英國（推理遊戲）', players: '1人', time: '每題2〜10分鐘',
    hist: '從外面射入光線、根據光的出口推斷箱中隱藏的球，這種推理遊戲於1970年代在英國誕生。這裡藏著的是黑洞。答案總是唯一的。',
    win: '從邊上的燈射入光，根據返回的答案找出所有隱藏的黑洞即可過關。用的光越少，★越多。',
    cult: '真正的黑洞不發光，無法直接看到。天文學家根據周圍光線的彎曲和氣體的光芒找到它們的位置；2019年，黑洞的影子第一次被拍了下來。',
    f1t: '射入光線', f1b: '<b>點邊上的燈</b>，光就會筆直前進。如果什麼也沒遇到，就從對面出來，入口和出口會標上<b>相同的顏色和編號</b>。', f1k: '射入3道光試試（{m}/3）', f1ok: '就是這樣！',
    tk: '射入光線，給黑洞做標記', ok: '找到了！',
    mkt: '標記與核對', mkb: '<b>點格子</b>標記「這裡有黑洞」，再點一次是×（沒有），再點一次清除（長按也是×）。標記數與黑洞數相同後按<b>核對答案</b>。答錯會加5道光。', mkk: '也用上×，找出2個黑洞',
    oH: '被吞掉了！光的正前方有黑洞', oR: '彈回來了，回到了射入的燈', oS: '筆直穿過。這條路和緊鄰的兩側都沒有黑洞', oB: '轉彎後，從同編號的燈出來了',
    wr: '有標錯的地方。再多射幾道光看看吧', finB: '規則就這些。從第1關開始射入光線吧。' },
  ko: { intro: '보이드스코프란', origin: '1970년대・영국(추리 게임)', players: '1명', time: '한 문제 2〜10분',
    hist: '밖에서 보낸 빛이 나오는 모습으로 상자 속에 숨은 구슬의 위치를 맞히는 추리 게임은 1970년대 영국에서 고안되었습니다. 여기서 숨어 있는 것은 블랙홀. 답은 언제나 하나로 정해집니다.',
    win: '가장자리의 등에서 빛을 보내고, 돌아온 답을 단서로 숨은 블랙홀을 모두 맞히면 클리어. 빛을 적게 쓸수록 ★가 늘어납니다.',
    cult: '진짜 블랙홀도 빛을 내지 않아 직접 볼 수 없습니다. 천문학자들은 주변 빛이 휘는 모습과 가스의 빛으로 위치를 알아냈고, 2019년에는 그 그림자가 처음으로 사진에 찍혔습니다.',
    f1t: '빛 보내기', f1b: '가장자리의 <b>등을 탭</b>하면 빛이 곧게 나아갑니다. 아무것도 만나지 않으면 반대편으로 나오고, 입구와 출구에 <b>같은 색・같은 번호</b>가 붙습니다.', f1k: '빛을 3개 보내 보자 ({m}/3)', f1ok: '좋아요!',
    tk: '빛을 보내고 블랙홀에 표시하자', ok: '찾았어요!',
    mkt: '표시와 답 맞추기', mkb: '칸을 <b>탭</b>하면 「여기에 블랙홀」 표시, 한 번 더 하면 「없음」의 ×, 또 한 번 하면 지워집니다(길게 눌러도 ×). 표시가 블랙홀 수만큼 모이면 <b>답 맞추기</b>. 틀리면 빛 5개가 더해집니다.', mkk: '×도 쓰면서 블랙홀 2개를 맞히자',
    oH: '빨려 들어갔어요! 빛의 정면에 블랙홀이 있어요', oR: '되돌아와서 들어간 등으로 돌아왔어요', oS: '곧게 통과했어요. 지나간 길과 바로 옆에는 블랙홀이 없어요', oB: '꺾여서 같은 번호의 등으로 나왔어요',
    wr: '틀린 곳이 있어요. 빛을 조금 더 보내 보세요', finB: '규칙은 여기까지예요. 스테이지 1부터 빛을 보내 봅시다.' },
  es: { intro: '¿Qué es Voidscope?', origin: 'Años 70 · Reino Unido (deducción)', players: '1 jugador', time: '2–10 min por reto',
    hist: 'El juego de deducir dónde se esconden unas bolas dentro de una caja según cómo salen los rayos que se envían se ideó en el Reino Unido en los años 70. Aquí lo que se esconde son agujeros negros. Siempre hay una sola solución.',
    win: 'Envía luz desde las lámparas del borde y usa las respuestas para encontrar todos los agujeros negros. Cuantos menos rayos uses, más ★ ganas.',
    cult: 'Los agujeros negros reales no emiten luz, así que nadie los ve directamente. Los astrónomos los localizan por cómo se curva la luz cercana y cómo brilla el gas que cae, y en 2019 se fotografió por primera vez la sombra de uno.',
    f1t: 'Enviar luz', f1b: '<b>Toca una lámpara</b> del borde y la luz avanza recta. Si no encuentra nada, sale por el lado opuesto, y la entrada y la salida reciben <b>el mismo color y número</b>.', f1k: 'Envía tres rayos ({m}/3)', f1ok: '¡Así se hace!',
    tk: 'Envía luz y marca los agujeros negros', ok: '¡Encontrados!',
    mkt: 'Marcas y comprobación', mkb: '<b>Toca</b> una casilla para marcar «aquí hay un agujero», otra vez para una × («vacía») y otra más para borrarla (una pulsación larga también pone ×). Cuando tengas tantas marcas como agujeros, pulsa <b>Comprobar</b>. Un error suma 5 rayos.', mkk: 'Usa también las ×, y encuentra los dos agujeros negros',
    oH: '¡Tragada! Hay un agujero negro justo delante de la luz', oR: 'Rebotó y volvió a la lámpara de la que salió', oS: 'Pasó recta: no hay agujeros en ese camino ni justo al lado', oB: 'Se desvió y salió por la lámpara del mismo número',
    wr: 'Hay marcas mal puestas. Prueba a enviar un poco más de luz', finB: 'Esas son las reglas. Empieza por la fase 1 y envía tu primera luz.' },
  fr: { intro: 'La Voidscope, c’est quoi ?', origin: 'Années 1970 · Royaume-Uni (déduction)', players: '1 joueur', time: '2 à 10 min par défi',
    hist: 'Le jeu de déduction qui consiste à retrouver des billes cachées dans une boîte d’après la façon dont ressortent des rayons envoyés a été imaginé au Royaume-Uni dans les années 1970. Ici, ce qui se cache, ce sont des trous noirs. Il y a toujours une seule solution.',
    win: 'Envoyez de la lumière depuis les lampes du bord et servez-vous des réponses pour trouver tous les trous noirs. Moins vous utilisez de rayons, plus vous gagnez de ★.',
    cult: 'Les vrais trous noirs n’émettent aucune lumière : personne ne les voit directement. Les astronomes les repèrent à la façon dont la lumière voisine se courbe et dont brille le gaz qui y tombe, et en 2019 l’ombre de l’un d’eux a été photographiée pour la première fois.',
    f1t: 'Envoyer la lumière', f1b: '<b>Touchez une lampe</b> du bord : la lumière avance tout droit. Si elle ne rencontre rien, elle ressort de l’autre côté, et l’entrée et la sortie reçoivent <b>la même couleur et le même numéro</b>.', f1k: 'Envoyez trois rayons ({m}/3)', f1ok: 'C’est ça !',
    tk: 'Envoyez la lumière, puis marquez les trous noirs', ok: 'Trouvés !',
    mkt: 'Marques et vérification', mkb: '<b>Touchez</b> une case pour marquer « un trou ici », encore pour une × (« vide »), encore pour l’effacer (un appui long donne aussi ×). Quand vous avez autant de marques que de trous, appuyez sur <b>Vérifier</b>. Une erreur ajoute 5 rayons.', mkk: 'Servez-vous aussi des ×, et trouvez les deux trous noirs',
    oH: 'Avalée ! Un trou noir se trouve juste devant la lumière', oR: 'Elle est revenue à la lampe d’où elle est partie', oS: 'Tout droit : aucun trou sur ce chemin ni juste à côté', oB: 'Elle a tourné et ressort à la lampe du même numéro',
    wr: 'Des marques sont mal placées. Envoyez encore un peu de lumière', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et envoyez votre première lumière.' },
  pt: { intro: 'O que é Voidscope?', origin: 'Anos 70 · Reino Unido (dedução)', players: '1 jogador', time: '2–10 min por desafio',
    hist: 'O jogo de dedução de achar bolas escondidas numa caixa pelo modo como saem os raios enviados foi criado no Reino Unido nos anos 70. Aqui, o que se esconde são buracos negros. Sempre há uma só solução.',
    win: 'Envie luz das lâmpadas da borda e use as respostas para achar todos os buracos negros. Quanto menos raios usar, mais ★ ganha.',
    cult: 'Buracos negros reais não emitem luz, então ninguém os vê diretamente. Astrônomos os localizam pelo modo como a luz próxima se curva e como brilha o gás que cai neles, e em 2019 a sombra de um foi fotografada pela primeira vez.',
    f1t: 'Enviar luz', f1b: '<b>Toque numa lâmpada</b> da borda e a luz segue reta. Se não encontrar nada, sai do lado oposto, e a entrada e a saída recebem <b>a mesma cor e número</b>.', f1k: 'Envie três raios ({m}/3)', f1ok: 'Isso mesmo!',
    tk: 'Envie luz e marque os buracos negros', ok: 'Encontrados!',
    mkt: 'Marcas e conferência', mkb: '<b>Toque</b> numa casa para marcar “aqui tem buraco”, de novo para um × (“vazia”) e mais uma vez para apagar (um toque longo também dá ×). Quando tiver tantas marcas quanto buracos, toque em <b>Conferir</b>. Um erro soma 5 raios.', mkk: 'Use também os ×, e encontre os dois buracos negros',
    oH: 'Engolida! Há um buraco negro bem à frente da luz', oR: 'Voltou para a lâmpada de onde saiu', oS: 'Passou reta: nenhum buraco nesse caminho nem logo ao lado', oB: 'Desviou e saiu pela lâmpada de mesmo número',
    wr: 'Há marcas erradas. Tente enviar um pouco mais de luz', finB: 'Essas são as regras. Comece pela fase 1 e envie sua primeira luz.' },
  de: { intro: 'Was ist „Voidscope“?', origin: '1970er · Großbritannien (Deduktionsspiel)', players: '1 Person', time: '2–10 Min. pro Rätsel',
    hist: 'Das Deduktionsspiel, bei dem man in einer Kiste versteckte Kugeln daran erkennt, wie hineingeschickte Strahlen wieder herauskommen, entstand in den 1970ern in Großbritannien. Hier verstecken sich Schwarze Löcher. Es gibt immer genau eine Lösung.',
    win: 'Schicke Licht von den Lampen am Rand hinein und finde mit den Antworten alle versteckten Schwarzen Löcher. Je weniger Strahlen, desto mehr ★.',
    cult: 'Echte Schwarze Löcher senden kein Licht aus, man sieht sie nicht direkt. Astronomen finden sie daran, wie nahes Licht gebogen wird und wie einfallendes Gas leuchtet – 2019 wurde der Schatten eines Schwarzen Lochs zum ersten Mal fotografiert.',
    f1t: 'Licht schicken', f1b: '<b>Tippe eine Lampe</b> am Rand an, und das Licht läuft geradeaus. Trifft es auf nichts, kommt es auf der anderen Seite heraus, und Ein- und Ausgang bekommen <b>dieselbe Farbe und Nummer</b>.', f1k: 'Schicke drei Strahlen ({m}/3)', f1ok: 'Genau so!',
    tk: 'Schicke Licht und markiere die Schwarzen Löcher', ok: 'Gefunden!',
    mkt: 'Markieren und prüfen', mkb: '<b>Tippe</b> ein Feld an für „hier ein Loch“, nochmal für ein × („leer“), nochmal zum Löschen (langes Drücken gibt auch ×). Hast du so viele Marken wie Löcher, drücke <b>Prüfen</b>. Ein Fehler kostet 5 Strahlen.', mkk: 'Nutze auch die ×, und finde die zwei Schwarzen Löcher',
    oH: 'Verschluckt! Direkt vor dem Licht liegt ein Schwarzes Loch', oR: 'Es kam zur Lampe zurück, aus der es kam', oS: 'Geradeaus durch – kein Loch auf dem Weg und direkt daneben', oB: 'Es wurde abgelenkt und kam an der Lampe mit derselben Nummer heraus',
    wr: 'Einige Marken stimmen nicht. Schicke noch etwas mehr Licht', finB: 'Das sind alle Regeln. Beginne mit Stufe 1 und schicke dein erstes Licht.' },
  ru: { intro: 'Что такое «Войдскоп»', origin: '1970-е · Великобритания (дедукция)', players: '1 игрок', time: '2–10 мин на задачу',
    hist: 'Игра, в которой по тому, как выходят посланные лучи, находят спрятанные в ящике шары, придумана в Великобритании в 1970-х. Здесь прячутся чёрные дыры. Решение всегда одно.',
    win: 'Посылайте свет от ламп на краю и по ответам найдите все спрятанные чёрные дыры. Чем меньше лучей, тем больше ★.',
    cult: 'Настоящие чёрные дыры не светятся, и увидеть их напрямую нельзя. Астрономы находят их по тому, как изгибается свет рядом и как сияет падающий газ, а в 2019 году тень чёрной дыры впервые сфотографировали.',
    f1t: 'Послать свет', f1b: '<b>Коснитесь лампы</b> на краю — свет пойдёт прямо. Если ничего не встретит, выйдет с другой стороны, и вход с выходом получат <b>одинаковый цвет и номер</b>.', f1k: 'Пошлите три луча ({m}/3)', f1ok: 'Так держать!',
    tk: 'Посылайте свет и отметьте чёрные дыры', ok: 'Найдены!',
    mkt: 'Отметки и проверка', mkb: '<b>Коснитесь</b> клетки — отметка «здесь дыра», ещё раз — × («пусто»), ещё раз — стереть (долгое нажатие тоже ставит ×). Когда отметок столько же, сколько дыр, нажмите <b>Проверить</b>. Ошибка добавляет 5 лучей.', mkk: 'Пользуйтесь и ×, найдите две чёрные дыры',
    oH: 'Поглощён! Прямо перед светом чёрная дыра', oR: 'Свет вернулся к лампе, из которой вышел', oS: 'Прошёл прямо: на этом пути и рядом с ним дыр нет', oB: 'Свернул и вышел у лампы с тем же номером',
    wr: 'Есть неверные отметки. Пошлите ещё немного света', finB: 'Вот и все правила. Начните с этапа 1 и пошлите первый свет.' },
  tr: { intro: 'Voidscope nedir?', origin: '1970’ler · Britanya (çıkarım oyunu)', players: '1 kişi', time: 'Bulmaca başına 2–10 dk',
    hist: 'Gönderilen ışınların nasıl çıktığına bakarak bir kutuda saklı topları bulma oyunu 1970’lerde Britanya’da tasarlandı. Burada saklanan, kara delikler. Her zaman tek bir çözüm vardır.',
    win: 'Kenardaki lambalardan ışık gönder, gelen yanıtlarla saklı tüm kara delikleri bul. Ne kadar az ışın kullanırsan o kadar çok ★.',
    cult: 'Gerçek kara delikler ışık yaymaz, doğrudan görülmez. Gökbilimciler onları yakındaki ışığın bükülmesinden ve düşen gazın parıltısından bulur; 2019’da bir kara deliğin gölgesi ilk kez fotoğraflandı.',
    f1t: 'Işık gönder', f1b: 'Kenardaki bir <b>lambaya dokun</b>, ışık dümdüz ilerler. Hiçbir şeye rastlamazsa karşı taraftan çıkar; giriş ve çıkış <b>aynı renk ve numarayı</b> alır.', f1k: 'Üç ışın gönder ({m}/3)', f1ok: 'İşte böyle!',
    tk: 'Işık gönder, kara delikleri işaretle', ok: 'Bulundu!',
    mkt: 'İşaretler ve kontrol', mkb: 'Bir kareye <b>dokun</b>: “burada delik” işareti; tekrar: × (“boş”); bir daha: silinir (uzun basış da × koyar). Delik sayısı kadar işaret olunca <b>Kontrol</b>’e bas. Yanlış cevap 5 ışın ekler.', mkk: '× işaretlerini de kullanarak iki kara deliği bul',
    oH: 'Yutuldu! Işığın tam önünde bir kara delik var', oR: 'Geri dönüp girdiği lambaya geldi', oS: 'Dümdüz geçti: bu yolda ve hemen yanında delik yok', oB: 'Döndü ve aynı numaralı lambadan çıktı',
    wr: 'Yanlış işaretler var. Biraz daha ışık göndermeyi dene', finB: 'Kurallar bu kadar. 1. bölümden başla ve ilk ışığını gönder.' },
  id: { intro: 'Apa itu Voidscope?', origin: 'Tahun 1970-an · Inggris (permainan deduksi)', players: '1 orang', time: '2–10 menit per soal',
    hist: 'Permainan deduksi menebak letak bola tersembunyi di dalam kotak dari cara sinar yang dikirim keluar lagi dirancang di Inggris pada 1970-an. Di sini yang bersembunyi adalah lubang hitam. Jawabannya selalu satu.',
    win: 'Kirim cahaya dari lampu di tepi, lalu pakai jawabannya untuk menemukan semua lubang hitam. Makin sedikit sinar yang dipakai, makin banyak ★.',
    cult: 'Lubang hitam sungguhan tidak memancarkan cahaya, jadi tak terlihat langsung. Astronom menemukannya dari cara cahaya di dekatnya membelok dan cahaya gas yang jatuh ke dalamnya; pada 2019 bayangan lubang hitam difoto untuk pertama kalinya.',
    f1t: 'Kirim cahaya', f1b: '<b>Ketuk lampu</b> di tepi, cahaya melaju lurus. Jika tak bertemu apa pun, ia keluar di sisi seberang, dan pintu masuk serta keluarnya mendapat <b>warna dan nomor yang sama</b>.', f1k: 'Kirim tiga sinar ({m}/3)', f1ok: 'Begitu caranya!',
    tk: 'Kirim cahaya, lalu tandai lubang hitamnya', ok: 'Ketemu!',
    mkt: 'Tanda dan pemeriksaan', mkb: '<b>Ketuk</b> kotak untuk tanda “ada lubang”, sekali lagi untuk × (“kosong”), sekali lagi untuk menghapus (tekan lama juga memberi ×). Jika tanda sudah sebanyak lubang, tekan <b>Periksa</b>. Jawaban salah menambah 5 sinar.', mkk: 'Pakai juga tanda ×, dan temukan dua lubang hitam',
    oH: 'Tertelan! Ada lubang hitam tepat di depan cahaya', oR: 'Cahaya kembali ke lampu asalnya', oS: 'Lurus tembus: tak ada lubang di jalur ini maupun tepat di sampingnya', oB: 'Membelok dan keluar di lampu bernomor sama',
    wr: 'Ada tanda yang salah. Coba kirim sedikit cahaya lagi', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan kirim cahaya pertamamu.' },
  hi: { intro: 'वॉइडस्कोप क्या है', origin: '1970 का दशक · ब्रिटेन (तर्क खेल)', players: '1 खिलाड़ी', time: 'हर पहेली 2–10 मिनट',
    hist: 'भेजी गई किरणें कैसे बाहर आती हैं, इससे डिब्बे में छिपी गेंदें ढूँढने वाला तर्क खेल 1970 के दशक में ब्रिटेन में बना। यहाँ छिपे हैं ब्लैक होल। उत्तर हमेशा एक ही होता है।',
    win: 'किनारे के दीयों से रोशनी भेजें और मिले उत्तरों से सभी छिपे ब्लैक होल ढूँढें। जितनी कम किरणें, उतने ज़्यादा ★।',
    cult: 'असली ब्लैक होल रोशनी नहीं देते, इसलिए सीधे दिखाई नहीं देते। खगोलशास्त्री पास की रोशनी के मुड़ने और गिरती गैस की चमक से उन्हें खोजते हैं; 2019 में पहली बार एक ब्लैक होल की छाया की तस्वीर ली गई।',
    f1t: 'रोशनी भेजें', f1b: 'किनारे के <b>दीये पर टैप</b> करें, रोशनी सीधी चलती है। कुछ न मिले तो सामने की ओर से निकलती है, और प्रवेश व निकास को <b>एक ही रंग और नंबर</b> मिलता है।', f1k: 'तीन किरणें भेजें ({m}/3)', f1ok: 'बिल्कुल ऐसे ही!',
    tk: 'रोशनी भेजें और ब्लैक होल पर निशान लगाएँ', ok: 'मिल गए!',
    mkt: 'निशान और जाँच', mkb: 'खाने पर <b>टैप</b> करें तो “यहाँ होल” का निशान, फिर से तो × (“खाली”), एक बार और तो मिट जाता है (लंबा दबाने पर भी ×)। जितने होल उतने निशान हो जाएँ तो <b>जाँचें</b> दबाएँ। गलत उत्तर पर 5 किरणें जुड़ती हैं।', mkk: '× का भी उपयोग करते हुए दो ब्लैक होल ढूँढें',
    oH: 'निगल ली गई! रोशनी के ठीक सामने ब्लैक होल है', oR: 'मुड़कर उसी दीये पर लौट आई', oS: 'सीधी निकल गई: इस रास्ते पर और ठीक बगल में कोई होल नहीं', oB: 'मुड़कर उसी नंबर वाले दीये से निकली',
    wr: 'कुछ निशान गलत हैं। थोड़ी और रोशनी भेजकर देखें', finB: 'नियम इतने ही हैं। चरण 1 से शुरू करें और पहली रोशनी भेजें।' },
  ar: { intro: 'ما «فويدسكوب»؟', origin: 'السبعينيات · بريطانيا (لعبة استنتاج)', players: 'لاعب واحد', time: '2–10 دقائق لكل لغز',
    hist: 'لعبة الاستنتاج التي تُعرف فيها أماكن كرات مخبأة في صندوق من طريقة خروج الأشعة المرسلة إليه ابتُكرت في بريطانيا في السبعينيات. هنا تختبئ ثقوب سوداء. للحل دائمًا جواب واحد.',
    win: 'أرسل الضوء من المصابيح على الحافة، واستعن بالأجوبة لتجد كل الثقوب السوداء المخبأة. كلما قلّت الأشعة زادت ★.',
    cult: 'الثقوب السوداء الحقيقية لا تُصدر ضوءًا فلا تُرى مباشرة. يحدّد الفلكيون مواقعها من انحناء الضوء القريب وتوهّج الغاز المتساقط فيها، وفي 2019 صُوِّر ظلّ ثقب أسود لأول مرة.',
    f1t: 'أرسل الضوء', f1b: '<b>المس مصباحًا</b> على الحافة فيسير الضوء مستقيمًا. إن لم يلقَ شيئًا خرج من الجهة المقابلة، ونال المدخل والمخرج <b>اللون والرقم نفسيهما</b>.', f1k: 'أرسل ثلاثة أشعة ({m}/3)', f1ok: 'هكذا تمامًا!',
    tk: 'أرسل الضوء ثم ضع علامات على الثقوب السوداء', ok: 'وجدتها!',
    mkt: 'العلامات والتحقّق', mkb: '<b>المس</b> خانة لتضع علامة «هنا ثقب»، ومرة أخرى لعلامة × («فارغة»)، ومرة ثالثة لمسحها (الضغط المطوّل يضع × أيضًا). حين تساوي العلامات عدد الثقوب اضغط <b>تحقّق</b>. الجواب الخطأ يضيف 5 أشعة.', mkk: 'استعن بعلامات × أيضًا، وجد الثقبين الأسودين',
    oH: 'ابتُلع! أمام الضوء مباشرة ثقب أسود', oR: 'عاد إلى المصباح الذي خرج منه', oS: 'مرّ مستقيمًا: لا ثقب على هذا المسار ولا بجانبه مباشرة', oB: 'انعطف وخرج من المصباح ذي الرقم نفسه',
    wr: 'بعض العلامات خاطئة. جرّب إرسال مزيد من الضوء', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وأرسل ضوءك الأول.' },
};
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', play: 'ステージで遊ぶ', step: 'ステップ', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', play: 'Play the stages', step: 'Step', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', play: '去闯关', step: '步骤', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', play: '去闖關', step: '步驟', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', play: '스테이지 하러 가기', step: '단계', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', play: 'Jugar las fases', step: 'Paso', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', play: 'Jouer les niveaux', step: 'Étape', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', play: 'Jogar as fases', step: 'Passo', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', play: 'Zu den Stufen', step: 'Schritt', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', play: 'К уровням', step: 'Шаг', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', play: 'Aşamalara git', step: 'Adım', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', play: 'Main tahapnya', step: 'Langkah', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', play: 'स्टेज खेलें', step: 'चरण', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', play: 'العب المراحل', step: 'الخطوة', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const w = (k, o) => { let s = (W[A.LANG] || W.en)[k] || W.en[k]; if (o) s = s.replace(/\{(\w+)\}/g, (_, x) => o[x] != null ? o[x] : ''); return s; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = (k, o) => A.t(k, o);
/* the boxes of the pages: d = the example (o: the rays it sends, the first one shows the page's way), u = the player's box.
   Every box is pinned down by its full probe (tools/test.js), and the example's rays alone already settle it. 5×5: ports 0–4 top
   (left→right), 5–9 right, 10–14 bottom (right→left), 15–19 left (bottom→top). */
const PZ = {
  fire: { d: { w: 5, h: 5, a: [12], o: [1, 17, 4] }, u: { w: 5, h: 5, a: [18] } },
  h: { d: { w: 5, h: 5, a: [18], o: [8, 7] }, u: { w: 5, h: 5, a: [12] } },
  b: { d: { w: 5, h: 5, a: [17], o: [15] }, u: { w: 5, h: 5, a: [7] } },
  r: { d: { w: 5, h: 5, a: [10], o: [16, 1] }, u: { w: 5, h: 5, a: [3] } },
  m: { d: { w: 5, h: 5, a: [10, 20], o: [8, 16, 1, 3] }, u: { w: 5, h: 5, a: [9, 15] } },
  mark: { d: { w: 5, h: 5, a: [14, 23], o: [2, 3] }, u: { w: 5, h: 5, a: [19, 24] } },
  k: { d: { w: 5, h: 5, a: [10, 18, 22], o: [11, 1, 3, 7, 8] }, u: { w: 5, h: 5, a: [1, 4, 12] } },
  hero: { w: 6, h: 6, a: [7, 29, 33], o: [2, 10, 9, 20, 19] },
};
// pages: t/b/k/ok = word keys (W) or, for the ways light answers, the game's own words (rule.x / rule.x.l)
const PAGES = [
  { id: 'intro' },
  { id: 'fire', t: 'f1t', b: 'f1b', k: 'f1k', ok: 'f1ok', sc: 'dusk' },
  { id: 'h', r: 'h', sc: 'midnight' }, { id: 'b', r: 'b', sc: 'aurora' }, { id: 'r', r: 'r', sc: 'nebula' }, { id: 'm', r: 'm', sc: 'dawn' },
  { id: 'mark', t: 'mkt', b: 'mkb', k: 'mkk', ok: 'ok', sc: 'deep' },
  { id: 'k', r: 'k', sc: 'midnight' },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = (P, o) => P.r ? w('tk') : w(P.k, o), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-blackhole-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// what a ray did, in words (the course tells what the stages leave to the player to read)
function outcome(P, shot) {
  const r = HE.fire(P, shot.p);
  return r.r === 'H' ? w('oH') : r.r === 'R' ? w('oR') : r.bends ? w('oB') : w('oS');
}

/* the view: a stage with the real board on one side (on PC the left half of the dialog, on phones between the text and the task),
   the words on the other, the steps as a line of dots. Every board page first SHOWS (a ghost fingertip sends the rays and sets
   the marks; the page's lamp glows first), then hands another box over (「あなたの番」). */
let page = 0, gen = 0, live = null, built = false, dir = 1, hero = null;
const R = {};
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i>${PAGES.map((p, i) => `<button type="button" data-go="${i}"><span>${p.id === '_finish' ? '★' : i + 1}</span></button>`).join('')}</nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  // a press that lands just after the page turned by itself (a solved box moves on after 2.4 s) is not taken as a second 「次へ」
  R.prev.onclick = () => { if (Date.now() - goT > 700) go(page - 1); }; R.next.onclick = () => { if (Date.now() - goT > 700) go(page + 1); }; R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const wd = R.head.clientWidth; if (!wd || wd === fitW) return; fitW = wd;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${wd}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t && !P.r) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${A.RULE_IC[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
// (2026-12-09 ユーザー「数字の一桁目が暗すぎる」) the scene's sky colours start the gradient and are night-dark on the dark page: every stop is
// lifted toward white until it reads (relative luminance ≥ .42), keeping its hue
const lum = v => { const f = x => { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]); };
const lift = v => { let k = 0, w = v; while (lum(w) < .42 && k < 1) { k += .05; w = v.map(x => x + (255 - x) * k); } return w; };
const inkGrad = () => { const c = HB.stops(0, page).map(v => `rgb(${lift(v).map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length - 2, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', inkGrad());
  R.root.className = 'hfr' + (P.id === 'intro' ? ' is-intro' : P.id === '_finish' ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  R.sl.textContent = u('step'); R.n.textContent = P.id === '_finish' ? '★' : page + 1; R.of.textContent = P.id !== '_finish' ? '/ ' + (n + 1) : '';
  R.x.setAttribute('aria-label', u('close')); R.x.title = u('close');
  R.prev.textContent = u('prev'); R.prev.disabled = page === 0;
  R.next.textContent = u('next'); R.next.hidden = P.id === '_finish';
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = P.id === 'intro' || P.id === '_finish'; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<circle cx="12" cy="12" r="4"/><path d="M2 12h5.5M12 2v4"/><path d="M16.5 12H22" stroke-dasharray="1.6 1.8"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-20 12 12)"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    const solve = P.id !== 'fire';
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M2 12h6.4"/><path d="M15.6 12H22" stroke-dasharray="1.6 1.8"/></svg><span class="hfr-qt">${TW(esc(pk(P, { m: 0 })))}</span>${solve ? `<button type="button" class="hfr-ck" disabled><span></span><sup class="num"></sup></button>` : ''}</div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    const ck = R.tk.querySelector('.hfr-ck'); if (ck) { ck.firstElementChild.textContent = T('g.check'); ck.onclick = () => check(P, my); }
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(esc(msg)) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; if (live) requestAnimationFrame(() => live && live.b.resize()); }
// the check button: ready when the marks are as many as the holes; its number counts them
function ckState() {
  const ck = R.tk && R.tk.querySelector('.hfr-ck'); if (!ck || !live) return;
  const m = live.b.marked(), n = live.P.n, on = !demoOn && !live.b.cleared;
  ck.disabled = !on || m !== n; ck.classList.toggle('ready', on && m === n); ck.lastElementChild.textContent = m + '/' + n;
}
// the fire page: the task line counts the rays sent
function countLine(P) { const q = R.tk.querySelector('.hfr-qt'); if (q && live) q.innerHTML = TW(esc(pk(P, { m: Math.min(3, live.b.state.shots.length) }))); }

// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 120 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, topGapW: () => narrow() ? Math.max(R.mode.offsetLeft + R.mode.offsetWidth, R.replay.hidden ? 0 : R.stage.clientWidth - R.replay.offsetLeft) : 0, botGap: () => narrow() ? 6 : 58, theme: P.sc || 'dusk', sound: SND, haptics: () => !demoOn && A.DB.vib,
    onMove: (st, ev) => {
      if (!live || gen !== my) return;
      if (ev.type === 'shot') { if (!demoOn) say(outcome(live.P, ev.shot)); if (P.id === 'fire') { countLine(P); if (!demoOn && st.shots.length >= 3) win(P, my); } }
      else if (ev.type === 'full' && !demoOn) say(T('g.full', { n: live.P.n }), 'ng');
      else if (ev.type === 'used' && !demoOn) say(T('g.used'));
      else if (ev.type === 'mark' && !demoOn) { const n = live.P.n, m = live.b.marked(); if (m === n) say(T('g.ready')); else if (R.tk.querySelector('.hfr-fb span').className === 'ng') say(''); }
      ckState(); } });
  live = { b, P: HE.parse(PZ[P.id].d), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id].u); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  if (P.id === 'fire') countLine(P);
  ckState();
}
function win(P, my) {
  if (gen !== my) return;
  mark(P.id); say(pok(P), 'ok');
  const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
  setTimeout(() => { if (gen === my && page === PAGES.indexOf(P)) go(page + 1); }, P.id === 'fire' ? 2000 : 3200);
}
function check(P, my) {
  if (!live || demoOn || live.b.cleared || live.b.busy) return;
  const m = live.b.state.marks, marks = []; for (let c = 0; c < m.length; c++) if (m[c] === 1) marks.push(c);
  if (marks.length !== live.P.n) return;
  const r = HE.check(live.P, marks);
  if (!r.ok) { live.b.shake(); if (A.SND.wrong) A.SND.wrong(); say(w('wr'), 'ng'); return; }
  live.b.reveal('win'); ckState(); win(P, my);
}
/* the example: the page's lamp glows, the fingertip taps it, the light answers (and the words say what it did); the other rays
   follow, then the fingertip marks the holes (on the marks page an × too) and the box opens to show the light's true ways */
async function tap(x, y, alive) {
  finger([x, y], true); await sleep(300); if (!alive()) return false;
  finger([x, y], false, true); await sleep(170); if (!alive()) return false;
  finger([x, y], false, false); return true;
}
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false; R.tk.querySelector('.hfr-again').hidden = true;
  const D = PZ[P.id].d; live.P = HE.parse(D); live.b.load(live.P); finger(null); ckState();
  if (P.id === 'fire') countLine(P);
  const b = live.b, Pz = live.P;
  await sleep(600); if (!alive()) return;
  for (let i = 0; i < D.o.length; i++) {
    const p = D.o[i];
    if (i === 0 && P.r) { b.showHint({ kind: 'port', p }); await sleep(1100); if (!alive()) return; b.clearHint(); }
    const [x, y] = b.localPort(p); if (!(await tap(x, y, alive))) return;
    const shot = b.fire(p, 'demo'); finger(null);
    await sleep(1250); if (!alive()) return;
    if (shot) say(outcome(Pz, shot), i === 0 && P.r ? 'ok' : '');
    await sleep(i === 0 ? 1600 : 900); if (!alive()) return;
  }
  if (P.id === 'fire') { await sleep(900); if (!alive()) return; return turn(P, my); }
  // the marks: on the marks page an × first (a cell the light proved empty), then the holes
  if (P.id === 'mark') { const kn = HE.known(Pz, obsOf(b), 4000); const e = kn ? [...kn.cells.keys()].find(c => kn.cells[c] === 0) : -1;
    if (e >= 0) { const [x, y] = b.localCell(e); if (!(await tap(x, y, alive))) return; b.mark(e, 1, 'force'); await sleep(380); if (!alive()) return; if (!(await tap(x, y, alive))) return; b.mark(e, 2, 'force'); await sleep(600); if (!alive()) return; } }
  for (const c of Pz.A) { const [x, y] = b.localCell(c); if (!(await tap(x, y, alive))) return; b.mark(c, 1, 'force'); finger(null); await sleep(520); if (!alive()) return; }
  say(T('g.ready')); await sleep(900); if (!alive()) return;
  b.reveal('show'); await sleep(3600); if (!alive()) return;
  turn(P, my);
}
const obsOf = b => { const o = []; b.state.shots.forEach(s => HE.addObs(o, s.p, HE.fire(b.puzzle, s.p))); return o; };
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a box that sends its rays by itself (silent), opens to show the holes and starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'dawn' : 'dusk', sound: null });
  hero = { b };
  const ok = () => gen === my && hero && hero.b === b;
  const loop = async () => {
    if (!ok()) return; b.load(Pz); await sleep(700);
    for (const p of PZ.hero.o) { if (!ok()) return; b.fire(p, 'demo'); await sleep(fin ? 900 : 1500); }
    for (const c of Pz.A) { if (!ok()) return; b.mark(c, 1, 'force'); await sleep(400); }
    if (!ok()) return; b.reveal('show'); await sleep(5200); loop();
  };
  requestAnimationFrame(() => { if (gen !== my) return; loop(); });
}
function playNow() { close(0, () => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }
function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; histOpen(); requestAnimationFrame(() => wrap.classList.add('on'));
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
// history (2026-12-04 ユーザー「戻るボタンが効かない」): the rules course is a layer with its own history entry, like the dialogs — the
// browser's back (the iPhone's edge swipe) closes it and nothing else (before, the screen under it changed while it stayed open, or
// the page was left from home); ✕ / the backdrop / Esc take the entry off again. then: what to do once the entry is gone (a screen
// it opens is pushed on the right entry — a back still on its way would take that new entry off instead)
let rHist = false, rId = '', rSkip = 0, rThen = null;
function histOpen() {
  if (rHist) return;
  try {
    rId = 'rl' + Date.now(); const st = history.state || {}, mw = document.getElementById('mw');
    // opened from a dialog that has just closed (the result card's 「ルール」): its entry, still there, becomes the course's
    if (st.hfModal && mw && mw.hidden) { const s2 = Object.assign({}, st, { hfRules: rId, mTop: rId }); delete s2.hfModal; history.replaceState(s2, ''); }
    else history.pushState(Object.assign({}, st, { hfRules: rId, mTop: rId }), '');
    rHist = true;
  } catch (e) {}
}
function runThen() { const f = rThen; rThen = null; if (f) f(); }
function close(how, then) {
  gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  const had = rHist; rHist = false; rThen = typeof then === 'function' ? then : null;
  if (how !== 'pop' && had && history.state && history.state.hfRules === rId) { rSkip = Date.now(); history.back(); setTimeout(runThen, 700); }
  else runThen();
}
addEventListener('popstate', e => {
  if (rSkip) { const t = rSkip; rSkip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); runThen(); return; } }   // our own back (time-bounded: never left waiting)
  if (!rHist || (history.state && history.state.hfRules === rId)) return;
  if (visible()) { e.stopImmediatePropagation(); close('pop'); } else rHist = false;
}, true);
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.BlackHoleRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
