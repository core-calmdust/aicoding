/* 橋をかけろ — the rules course: what the game is, how to lay a bridge, doubles and crossings, then the five techniques of the
   levels (ぴったり・すくなくとも1本・ひとりぼっち禁止・ひとつなぎ・もしも), each SHOWN first on the real board (a ghost fingertip
   drags the bridges in the order a person would read them, the island a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-hashi-rules'. */
(function () {
'use strict';
const A = window.HashiApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: '橋をかけろとは', origin: '1990年代・日本（論理パズル）', players: '1人', time: '1問 1〜10分',
    hist: '島と島を橋でつなぐ論理パズルは、1990年ごろに日本のパズル誌で生まれ、いまでは世界中で「Bridges」などの名前で遊ばれています。答えはいつもひとつに決まり、運ではなく推理だけで解けます。',
    win: '島の数字の本数だけ橋をかけ、すべての島をひとつにつなげたらクリア。橋はまっすぐ縦か横、交差しない、同じ2つの島のあいだは2本まで。',
    cult: '瀬戸内海やエーゲ海のような多島海では、島をつなぐ橋や渡し船が暮らしを支えてきました。数字の島と木の橋の小さな海図を、一枚ずつ完成させていきましょう。',
    b1t: '橋をかける', b1b: '島を押して、<b>となりの島までなぞる</b>と橋がかかります（島を2つ続けてタップしても同じ）。島の数字は、その島から出る橋の本数です。', b1k: '3つの島を橋でつなごう', b1ok: 'つながりました！',
    b2t: '2本まで・交差しない', b2b: 'もう一度なぞると<b>2本</b>、さらにもう一度で<b>なくなります</b>。同じ2つの島のあいだは2本まで。<b>橋どうしは交差できません</b>。', b2k: '数字のとおりに橋をかけよう', b2ok: 'お見事！',
    tk: '光った島から考えて、全部の島をつなごう', ok: '解けました！', finB: 'ルールはここまで。まずはステージ1から、橋をかけてみましょう。' },
  en: { intro: 'What is Island Bridges?', origin: '1990s · Japan (logic puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'The puzzle of joining islands with bridges was born in Japanese puzzle magazines around 1990 and is now played all over the world, often as “Bridges”. There is always exactly one answer, reached by reasoning alone — no luck.',
    win: 'Give every island as many bridges as its number and join all the islands into one network. Bridges run straight across or down, never cross, and at most two join the same pair.',
    cult: 'In island seas like the Seto Inland Sea or the Aegean, bridges and ferries have long held life together. Finish each little chart of numbered islands and wooden bridges, one plank at a time.',
    b1t: 'Lay a bridge', b1b: 'Press an island and <b>drag to the next island</b> to lay a bridge (or tap the two islands one after the other). An island’s number is how many bridges leave it.', b1k: 'Join the three islands', b1ok: 'Joined!',
    b2t: 'Up to two, never crossing', b2b: 'Do it again for <b>two</b> bridges, once more to <b>remove</b> them. At most two between the same pair, and <b>bridges never cross</b>.', b2k: 'Lay the bridges the numbers ask for', b2ok: 'Well done!',
    tk: 'Start from the glowing island and join them all', ok: 'Solved!', finB: 'That’s all the rules. Start with stage 1 and lay your first bridges.' },
  zh: { intro: '什么是岛屿连桥', origin: '1990年代・日本（逻辑谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '用桥连接岛屿的逻辑谜题，约1990年诞生于日本的谜题杂志，如今以“Bridges”等名称风靡全球。答案总是唯一的，只靠推理、不靠运气。',
    win: '按岛上的数字架桥，把所有岛连成一体即可过关。桥只能横平竖直、不能交叉，同一对岛之间最多2座。',
    cult: '在濑户内海、爱琴海这样的多岛海，连接岛屿的桥与渡船支撑着人们的生活。一块块木板，完成这一张张小小的海图吧。',
    b1t: '架桥', b1b: '按住岛屿，<b>拖到相邻的岛</b>就能架桥（依次轻触两座岛也可以）。岛上的数字是从这座岛出发的桥数。', b1k: '把三座岛连起来', b1ok: '连上了！',
    b2t: '最多2座・不能交叉', b2b: '再拖一次变成<b>2座</b>，再一次就<b>拆掉</b>。同一对岛之间最多2座，<b>桥不能交叉</b>。', b2k: '按数字架桥', b2ok: '漂亮！',
    tk: '从发光的岛开始思考，连起所有岛', ok: '解开了！', finB: '规则就这些。从第1关开始架桥吧。' },
  'zh-TW': { intro: '什麼是島嶼連橋', origin: '1990年代・日本（邏輯謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '用橋連接島嶼的邏輯謎題，約1990年誕生於日本的謎題雜誌，如今以「Bridges」等名稱風靡全球。答案總是唯一的，只靠推理、不靠運氣。',
    win: '按島上的數字架橋，把所有島連成一體即可過關。橋只能橫平豎直、不能交叉，同一對島之間最多2座。',
    cult: '在瀨戶內海、愛琴海這樣的多島海，連接島嶼的橋與渡船支撐著人們的生活。一塊塊木板，完成這一張張小小的海圖吧。',
    b1t: '架橋', b1b: '按住島嶼，<b>拖到相鄰的島</b>就能架橋（依序輕觸兩座島也可以）。島上的數字是從這座島出發的橋數。', b1k: '把三座島連起來', b1ok: '連上了！',
    b2t: '最多2座・不能交叉', b2b: '再拖一次變成<b>2座</b>，再一次就<b>拆掉</b>。同一對島之間最多2座，<b>橋不能交叉</b>。', b2k: '按數字架橋', b2ok: '漂亮！',
    tk: '從發光的島開始思考，連起所有島', ok: '解開了！', finB: '規則就這些。從第1關開始架橋吧。' },
  ko: { intro: '섬 다리 잇기란', origin: '1990년대・일본(논리 퍼즐)', players: '1명', time: '한 문제 1〜10분',
    hist: '섬과 섬을 다리로 잇는 논리 퍼즐은 1990년 무렵 일본의 퍼즐 잡지에서 태어나, 지금은 「Bridges」 등의 이름으로 전 세계에서 즐깁니다. 답은 언제나 하나이고, 운이 아닌 추리만으로 풀립니다.',
    win: '섬의 숫자만큼 다리를 놓고 모든 섬을 하나로 이으면 클리어. 다리는 가로나 세로로 곧게, 교차하지 않고, 같은 두 섬 사이는 2개까지.',
    cult: '세토 내해나 에게해 같은 다도해에서는 섬을 잇는 다리와 나룻배가 삶을 지탱해 왔습니다. 숫자 섬과 나무다리의 작은 해도를 한 장씩 완성해 보세요.',
    b1t: '다리 놓기', b1b: '섬을 눌러 <b>이웃 섬까지 끌면</b> 다리가 놓입니다(두 섬을 차례로 탭해도 됩니다). 섬의 숫자는 그 섬에서 나가는 다리의 수입니다.', b1k: '세 섬을 다리로 이어 보자', b1ok: '이어졌어요!',
    b2t: '2개까지・교차 금지', b2b: '한 번 더 하면 <b>2개</b>, 또 한 번 하면 <b>없어집니다</b>. 같은 두 섬 사이는 2개까지, <b>다리는 교차할 수 없습니다</b>.', b2k: '숫자대로 다리를 놓자', b2ok: '훌륭해요!',
    tk: '빛나는 섬부터 생각해 모든 섬을 잇자', ok: '풀었어요!', finB: '규칙은 여기까지. 스테이지 1부터 다리를 놓아 봅시다.' },
  es: { intro: '¿Qué es Puentes entre islas?', origin: 'Años 90 · Japón (lógica)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'El puzle de unir islas con puentes nació en revistas japonesas hacia 1990 y hoy se juega en todo el mundo, a menudo como «Bridges». Siempre tiene una sola solución, que se alcanza solo razonando.',
    win: 'Da a cada isla tantos puentes como su número y une todas las islas en una sola red. Los puentes van rectos, no se cruzan y como mucho hay dos entre el mismo par.',
    cult: 'En mares de islas como el mar interior de Seto o el Egeo, puentes y barcas han sostenido la vida. Completa cada pequeña carta de islas y puentes de madera, tabla a tabla.',
    b1t: 'Tender un puente', b1b: 'Pulsa una isla y <b>arrastra hasta la vecina</b> para tender un puente (o toca las dos islas seguidas). El número de una isla es cuántos puentes salen de ella.', b1k: 'Une las tres islas', b1ok: '¡Unidas!',
    b2t: 'Hasta dos, sin cruzarse', b2b: 'Repite para <b>dos</b> puentes, otra vez para <b>quitarlos</b>. Como mucho dos entre el mismo par, y <b>los puentes no se cruzan</b>.', b2k: 'Tiende los puentes que piden los números', b2ok: '¡Muy bien!',
    tk: 'Empieza por la isla que brilla y únelas todas', ok: '¡Resuelto!', finB: 'Esas son las reglas. Empieza por la fase 1 y tiende tus primeros puentes.' },
  fr: { intro: 'Ponts des îles, c’est quoi ?', origin: 'Années 1990 · Japon (logique)', players: '1 joueur', time: '1 à 10 min par défi',
    hist: 'Le casse-tête qui relie des îles par des ponts est né dans les revues japonaises vers 1990 et se joue aujourd’hui partout, souvent sous le nom « Bridges ». Il a toujours une seule solution, trouvée par le seul raisonnement.',
    win: 'Donnez à chaque île autant de ponts que son nombre et reliez toutes les îles en un seul réseau. Les ponts sont droits, ne se croisent pas, et deux au plus relient la même paire.',
    cult: 'Dans les mers d’îles comme la mer intérieure de Seto ou l’Égée, ponts et bacs font vivre les habitants. Achevez chaque petite carte d’îles et de ponts de bois, planche après planche.',
    b1t: 'Poser un pont', b1b: 'Appuyez sur une île et <b>glissez jusqu’à sa voisine</b> pour poser un pont (ou touchez les deux îles l’une après l’autre). Le nombre d’une île est le nombre de ponts qui en partent.', b1k: 'Reliez les trois îles', b1ok: 'Reliées !',
    b2t: 'Deux au plus, sans croisement', b2b: 'Recommencez pour <b>deux</b> ponts, encore pour les <b>retirer</b>. Deux au plus par paire, et <b>les ponts ne se croisent pas</b>.', b2k: 'Posez les ponts demandés par les nombres', b2ok: 'Bravo !',
    tk: 'Partez de l’île qui brille et reliez-les toutes', ok: 'Résolu !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et posez vos premiers ponts.' },
  pt: { intro: 'O que é Pontes entre ilhas?', origin: 'Anos 90 · Japão (lógica)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'O quebra-cabeça de ligar ilhas com pontes nasceu em revistas japonesas por volta de 1990 e hoje é jogado no mundo todo, muitas vezes como “Bridges”. Sempre há uma só solução, alcançada apenas pelo raciocínio.',
    win: 'Dê a cada ilha tantas pontes quanto seu número e una todas as ilhas numa só rede. As pontes são retas, não se cruzam e no máximo duas ligam o mesmo par.',
    cult: 'Em mares de ilhas como o mar interior de Seto ou o Egeu, pontes e balsas sustentam a vida. Complete cada pequena carta de ilhas e pontes de madeira, tábua por tábua.',
    b1t: 'Fazer uma ponte', b1b: 'Toque numa ilha e <b>arraste até a vizinha</b> para fazer uma ponte (ou toque nas duas ilhas em seguida). O número da ilha é quantas pontes saem dela.', b1k: 'Ligue as três ilhas', b1ok: 'Ligadas!',
    b2t: 'Até duas, sem cruzar', b2b: 'Repita para <b>duas</b> pontes, de novo para <b>tirar</b>. No máximo duas por par, e <b>pontes não se cruzam</b>.', b2k: 'Faça as pontes que os números pedem', b2ok: 'Muito bem!',
    tk: 'Comece pela ilha que brilha e ligue todas', ok: 'Resolvido!', finB: 'Essas são as regras. Comece pela fase 1 e faça suas primeiras pontes.' },
  de: { intro: 'Was sind Inselbrücken?', origin: '1990er · Japan (Logikrätsel)', players: '1 Person', time: '1–10 Min. pro Rätsel',
    hist: 'Das Rätsel, Inseln mit Brücken zu verbinden, entstand um 1990 in japanischen Rätselheften und wird heute weltweit gespielt, oft als „Bridges“. Es hat immer genau eine Lösung, die man allein durch Nachdenken findet.',
    win: 'Gib jeder Insel so viele Brücken wie ihre Zahl und verbinde alle Inseln zu einem Netz. Brücken verlaufen gerade, kreuzen sich nie, und höchstens zwei verbinden dasselbe Paar.',
    cult: 'In Inselmeeren wie der Seto-Inlandsee oder der Ägäis halten Brücken und Fähren das Leben zusammen. Vollende jede kleine Seekarte aus Zahleninseln und Holzbrücken, Brett für Brett.',
    b1t: 'Brücke bauen', b1b: 'Insel drücken und <b>zur Nachbarinsel ziehen</b>, um eine Brücke zu bauen (oder beide Inseln nacheinander antippen). Die Zahl einer Insel sagt, wie viele Brücken von ihr ausgehen.', b1k: 'Verbinde die drei Inseln', b1ok: 'Verbunden!',
    b2t: 'Höchstens zwei, nie kreuzen', b2b: 'Nochmal für <b>zwei</b> Brücken, nochmal zum <b>Entfernen</b>. Höchstens zwei pro Paar, und <b>Brücken kreuzen sich nie</b>.', b2k: 'Baue die Brücken, die die Zahlen verlangen', b2ok: 'Sehr gut!',
    tk: 'Beginne bei der leuchtenden Insel und verbinde alle', ok: 'Gelöst!', finB: 'Das sind alle Regeln. Beginne mit Stufe 1 und baue deine ersten Brücken.' },
  ru: { intro: 'Что такое «Мосты островов»', origin: '1990-е · Япония (логическая головоломка)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Головоломка о мостах между островами появилась в японских журналах около 1990 года и теперь известна по всему миру, часто как «Bridges». У неё всегда одно решение, к которому ведёт только логика.',
    win: 'Дайте каждому острову столько мостов, каково его число, и соедините все острова в одну сеть. Мосты идут прямо, не пересекаются, и между одной парой — не больше двух.',
    cult: 'В островных морях вроде Внутреннего Японского или Эгейского мосты и паромы веками держат жизнь вместе. Завершите каждую маленькую карту островов и деревянных мостов, доска за доской.',
    b1t: 'Построить мост', b1b: 'Нажмите на остров и <b>проведите к соседнему</b> — появится мост (или коснитесь двух островов подряд). Число острова — сколько мостов из него выходит.', b1k: 'Соедините три острова', b1ok: 'Соединено!',
    b2t: 'До двух, без пересечений', b2b: 'Повторите — будет <b>два</b> моста, ещё раз — мосты <b>исчезнут</b>. Между парой не больше двух, и <b>мосты не пересекаются</b>.', b2k: 'Постройте мосты по числам', b2ok: 'Отлично!',
    tk: 'Начните со светящегося острова и соедините все', ok: 'Решено!', finB: 'Вот и все правила. Начните с этапа 1 и постройте первые мосты.' },
  tr: { intro: 'Ada Köprüleri nedir?', origin: '1990’lar · Japonya (mantık bulmacası)', players: '1 kişi', time: 'Bulmaca başına 1–10 dk',
    hist: 'Adaları köprülerle bağlama bulmacası 1990 civarında Japon bulmaca dergilerinde doğdu ve bugün dünyanın her yerinde, çoğu zaman “Bridges” adıyla oynanıyor. Her zaman tek çözümü vardır; şans değil, yalnızca akıl yürütme.',
    win: 'Her adaya sayısı kadar köprü kur ve tüm adaları tek ağda birleştir. Köprüler düz gider, kesişmez ve aynı çift arasında en çok iki tane olur.',
    cult: 'Seto İç Denizi ya da Ege gibi ada denizlerinde köprüler ve feribotlar hayatı bir arada tutar. Sayılı adalar ve ahşap köprülerden oluşan her küçük haritayı tahta tahta tamamla.',
    b1t: 'Köprü kur', b1b: 'Bir adaya bas ve <b>komşu adaya sürükle</b>, köprü kurulsun (ya da iki adaya art arda dokun). Adanın sayısı ondan çıkan köprü sayısıdır.', b1k: 'Üç adayı birleştir', b1ok: 'Birleşti!',
    b2t: 'En çok iki, kesişme yok', b2b: 'Bir daha yaparsan <b>iki</b> köprü, bir daha yaparsan <b>kalkar</b>. Aynı çift arasında en çok iki, ve <b>köprüler kesişmez</b>.', b2k: 'Sayıların istediği köprüleri kur', b2ok: 'Harika!',
    tk: 'Parlayan adadan başla ve hepsini birleştir', ok: 'Çözüldü!', finB: 'Kurallar bu kadar. 1. bölümden başla ve ilk köprülerini kur.' },
  id: { intro: 'Apa itu Jembatan Pulau?', origin: 'Tahun 1990-an · Jepang (teka-teki logika)', players: '1 orang', time: '1–10 menit per soal',
    hist: 'Teka-teki menghubungkan pulau dengan jembatan lahir di majalah teka-teki Jepang sekitar 1990 dan kini dimainkan di seluruh dunia, sering disebut “Bridges”. Jawabannya selalu tepat satu, didapat hanya dengan nalar.',
    win: 'Beri setiap pulau jembatan sebanyak angkanya dan satukan semua pulau dalam satu jaringan. Jembatan lurus, tidak bersilang, dan paling banyak dua di antara pasangan yang sama.',
    cult: 'Di laut kepulauan seperti Laut Pedalaman Seto atau Laut Aegea, jembatan dan perahu penyeberangan menopang kehidupan. Selesaikan setiap peta kecil berisi pulau berangka dan jembatan kayu, papan demi papan.',
    b1t: 'Pasang jembatan', b1b: 'Tekan pulau lalu <b>seret ke pulau tetangga</b> untuk memasang jembatan (atau ketuk dua pulau berturut-turut). Angka pulau adalah jumlah jembatan yang keluar darinya.', b1k: 'Hubungkan tiga pulau', b1ok: 'Terhubung!',
    b2t: 'Paling banyak dua, tidak bersilang', b2b: 'Ulangi untuk <b>dua</b> jembatan, sekali lagi untuk <b>menghapus</b>. Paling banyak dua per pasang, dan <b>jembatan tidak bersilang</b>.', b2k: 'Pasang jembatan sesuai angka', b2ok: 'Hebat!',
    tk: 'Mulai dari pulau yang bersinar dan hubungkan semuanya', ok: 'Terpecahkan!', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan pasang jembatan pertamamu.' },
  hi: { intro: 'द्वीपों के पुल क्या है', origin: '1990 का दशक · जापान (तर्क पहेली)', players: '1 खिलाड़ी', time: 'हर पहेली 1–10 मिनट',
    hist: 'द्वीपों को पुलों से जोड़ने की यह पहेली 1990 के आसपास जापानी पहेली पत्रिकाओं में जन्मी और आज दुनिया भर में, अक्सर “Bridges” नाम से खेली जाती है। इसका उत्तर हमेशा एक ही होता है, जो केवल तर्क से मिलता है।',
    win: 'हर द्वीप को उसके अंक जितने पुल दें और सभी द्वीपों को एक जाल में जोड़ें। पुल सीधे चलते हैं, एक-दूसरे को नहीं काटते, और एक जोड़ी के बीच अधिकतम दो होते हैं।',
    cult: 'सेतो अंतर्देशीय सागर या ईजियन जैसे द्वीप-सागरों में पुल और नावें जीवन को जोड़े रखती हैं। अंकों वाले द्वीपों और लकड़ी के पुलों का हर छोटा नक्शा, तख्ता-दर-तख्ता पूरा करें।',
    b1t: 'पुल बनाएँ', b1b: 'द्वीप दबाएँ और <b>पड़ोसी द्वीप तक खींचें</b>, पुल बन जाएगा (या दोनों द्वीपों को बारी-बारी टैप करें)। द्वीप का अंक बताता है कि उससे कितने पुल निकलते हैं।', b1k: 'तीनों द्वीपों को जोड़ें', b1ok: 'जुड़ गए!',
    b2t: 'दो तक, कोई काट नहीं', b2b: 'फिर से करें तो <b>दो</b> पुल, एक बार और करें तो <b>हट जाएँगे</b>। एक जोड़ी के बीच अधिकतम दो, और <b>पुल एक-दूसरे को नहीं काटते</b>।', b2k: 'अंकों के अनुसार पुल बनाएँ', b2ok: 'बहुत बढ़िया!',
    tk: 'चमकते द्वीप से शुरू करें और सबको जोड़ें', ok: 'हल हो गया!', finB: 'नियम बस इतने ही हैं। चरण 1 से शुरू करें और अपने पहले पुल बनाएँ।' },
  ar: { intro: 'ما «جسور الجزر»؟', origin: 'التسعينيات · اليابان (لغز منطقي)', players: 'لاعب واحد', time: '1–10 دقائق لكل لغز',
    hist: 'وُلد لغز ربط الجزر بالجسور في مجلات الألغاز اليابانية نحو عام 1990، ويُلعب اليوم في أنحاء العالم غالبًا باسم «Bridges». له دائمًا حل واحد فقط تصل إليه بالاستنتاج وحده.',
    win: 'أعطِ كل جزيرة جسورًا بعدد رقمها وصِل كل الجزر في شبكة واحدة. الجسور مستقيمة لا تتقاطع، وبين الزوج نفسه جسران على الأكثر.',
    cult: 'في بحار الجزر مثل بحر سيتو الداخلي أو بحر إيجه، تحفظ الجسور والعبّارات حياة الناس. أكمل كل خريطة صغيرة من الجزر المرقّمة والجسور الخشبية، لوحًا بعد لوح.',
    b1t: 'ابنِ جسرًا', b1b: 'اضغط جزيرة و<b>اسحب إلى الجزيرة المجاورة</b> لبناء جسر (أو المس الجزيرتين واحدة تلو الأخرى). رقم الجزيرة هو عدد الجسور الخارجة منها.', b1k: 'صِل الجزر الثلاث', b1ok: 'اتصلت!',
    b2t: 'حتى اثنين ودون تقاطع', b2b: 'كرّر لتحصل على <b>جسرين</b>، ومرة أخرى <b>لإزالتهما</b>. جسران على الأكثر لكل زوج، و<b>الجسور لا تتقاطع</b>.', b2k: 'ابنِ الجسور التي تطلبها الأرقام', b2ok: 'أحسنت!',
    tk: 'ابدأ من الجزيرة المضيئة وصِل الجميع', ok: 'تم الحل!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وابنِ جسورك الأولى.' },
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', finB: 'ルールはここまで。まずはステージ1から、ひと筆で描いてみましょう。', play: 'ステージで遊ぶ', step: 'ステップ', odd: '線が奇数本の点', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', finB: 'That’s all the rules. Start with stage 1 and draw it in one stroke.', play: 'Play the stages', step: 'Step', odd: 'Points with an odd number of lines', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', finB: '规则就是这些。先从第1关开始，一笔画下去吧。', play: '去闯关', step: '步骤', odd: '连着奇数条线的点', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', finB: '規則就是這些。先從第1關開始，一筆畫下去吧。', play: '去闖關', step: '步驟', odd: '連著奇數條線的點', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', finB: '규칙은 여기까지예요. 스테이지 1부터 한붓에 그려 보세요.', play: '스테이지 하러 가기', step: '단계', odd: '홀수 개의 선이 모이는 점', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', finB: 'Esas son todas las reglas. Empieza por la fase 1 y dibújala de un trazo.', play: 'Jugar las fases', step: 'Paso', odd: 'Puntos con un número impar de líneas', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', finB: 'Ce sont toutes les règles. Commencez par le niveau 1 et tracez-le d’un seul trait.', play: 'Jouer les niveaux', step: 'Étape', odd: 'Points au nombre impair de lignes', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', finB: 'Essas são todas as regras. Comece pela fase 1 e desenhe de um traço só.', play: 'Jogar as fases', step: 'Passo', odd: 'Pontos com número ímpar de linhas', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und zeichne sie in einem Zug.', play: 'Zu den Stufen', step: 'Schritt', odd: 'Punkte mit ungerader Linienzahl', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', finB: 'Это все правила. Начните с уровня 1 и нарисуйте его одним росчерком.', play: 'К уровням', step: 'Шаг', odd: 'Точки с нечётным числом линий', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', finB: 'Kuralların hepsi bu kadar. 1. aşamadan başla ve tek çizgide çiz.', play: 'Aşamalara git', step: 'Adım', odd: 'Tek sayıda çizgi olan noktalar', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', finB: 'Itulah semua aturannya. Mulailah dari tahap 1 dan gambar dalam satu goresan.', play: 'Main tahapnya', step: 'Langkah', odd: 'Titik dengan jumlah garis ganjil', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', finB: 'नियम बस इतने ही हैं। स्टेज 1 से शुरू करें और उसे एक ही रेखा में बनाइए।', play: 'स्टेज खेलें', step: 'चरण', odd: 'विषम संख्या में रेखाओं वाले बिंदु', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وارسمها بخط واحد.', play: 'العب المراحل', step: 'الخطوة', odd: 'نقاط بعدد فردي من الخطوط', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = k => A.t(k);
// the boards of the pages (each checked by tools/test.js: one solution, and its page's technique needed)
const PZ = {
  build: { w: 5, h: 3, i: [[0, 1, 1], [2, 1, 2], [4, 1, 1]] },
  double: { w: 4, h: 4, i: [[0, 0, 2], [3, 0, 3], [3, 3, 1]] },
  f: { w: 3, h: 5, i: [[0, 2, 2], [0, 4, 4], [2, 4, 4], [2, 0, 2]] },
  l: { w: 5, h: 4, i: [[0, 3, 3], [2, 3, 2], [0, 0, 3], [4, 0, 3], [4, 3, 3]] },
  i: { w: 4, h: 4, i: [[3, 0, 2], [3, 3, 2], [0, 3, 1], [0, 0, 1]] },
  c: { w: 7, h: 6, i: [[0, 0, 3], [0, 5, 3], [3, 0, 4], [6, 5, 3], [6, 0, 3], [3, 3, 4], [5, 3, 2], [1, 3, 3], [5, 1, 1], [1, 1, 2]] },
  t: { w: 5, h: 5, i: [[4, 4, 2], [2, 4, 3], [2, 0, 2], [4, 0, 1], [0, 4, 1], [0, 0, 3], [0, 2, 2]] },
  hero: { w: 7, h: 5, i: [[1, 0, 2], [4, 0, 4], [4, 4, 4], [2, 4, 2], [0, 4, 1], [6, 0, 1], [1, 2, 1], [6, 4, 3], [6, 2, 2]] },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–5)
const PAGES = [
  { id: 'intro' },
  { id: 'build', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'double', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'f', r: 'f', tq: 1 }, { id: 'l', r: 'l', tq: 2 }, { id: 'i', r: 'i', tq: 3 }, { id: 'c', r: 'c', tq: 4 }, { id: 't', r: 't', tq: 5 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-hashi-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the view (ひとふでライン's course): a paper stage with the real board on one side (on PC the left half of the dialog, on phones between
   the text and the task), the words on the other, the steps as a line of dots. Every board page first SHOWS (a ghost fingertip lays
   the bridges in the order they are read; the island a step is read from glows gold), then hands the board over (「あなたの番」). */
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
  // a press that lands just after the page turned by itself (a solved board moves on after 2.4 s) is not taken as a second 「次へ」
  // (2026-12-05: on a phone the finger came down as the page changed and a whole step was skipped)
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
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${ICON[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
const ICON = {
  f: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21"/></svg>',
  l: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v4.5M3 12h4.5"/><path d="M16.5 12H21" stroke-dasharray="1.6 1.8"/></svg>',
  i: '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="12" r="3.5"/><circle cx="17.5" cy="12" r="3.5"/><path d="M10.5 9.5l3 5M13.5 9.5l-3 5"/></svg>',
  c: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="6" r="2.6"/><circle cx="18.5" cy="6" r="2.6"/><circle cx="12" cy="18" r="2.6"/><path d="M8 6h8M7 8l3.6 7.7M17 8l-3.6 7.7"/></svg>',
  t: '<svg viewBox="0 0 24 24"><path d="M9.3 9.2a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.9-1.1 1.6v.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9.5"/></svg>',
};
const inkGrad = () => { const c = HB.stops(0, 0).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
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
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8M10 10v4M14 10v4"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/></svg><span>${TW(pk(P))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; }

// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // (2026-12-05 ユーザー「スマホでチュートリアルが操作しにくい」) on a phone the board keeps only the room the 「お手本」 chip and the
  // 「お手本を見る」 button really take (60 / 58 px left a strip of sea on an iPhone with Safari's bars: islands r≈9px)
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, noTurn: false, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 120 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */   /* (2026-12-08 PC: the islands a size larger, × the wide-window scale) */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58, theme: ['lagoon', 'morning', 'coral', 'lagoon', 'morning', 'coral', 'sunset', 'night'][page] || 'lagoon', sound: SND, haptics: () => !demoOn && A.DB.vib,
    onMove: (st, ev) => { if (demoOn || !live) return; if (ev.type === 'blocked') say(T('g.blocked'), 'ng'); else say(''); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(pok(P), 'ok');
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2400); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  // the technique's island glows until the first bridge goes down
  if (P.tq) { const L = HE.solveLogic(live.P), c = L.steps.find(s => s.t === P.tq); if (c) live.b.hintAt(c.k >= 0 ? c.k : live.P.edges[c.e].a, -1); }
}
/* the example: the bridges in the order a person reads them (the logic solver's steps); before the page's own technique, its island
   glows gold and its bridge shows as a golden ghost; a fingertip drags each bridge from island to island */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, sol = HE.solve(Pz); if (!sol) return turn(P, my);
  const L = HE.solveLogic(Pz), order = [];
  L.steps.forEach(c => { if (c.lo > 0 && !order.some(o => o.e === c.e)) order.push({ e: c.e, t: c.t, k: c.k }); });
  for (let e = 0; e < Pz.E; e++) if (sol[e] && !order.some(o => o.e === e)) order.push({ e, t: 0, k: -1 });
  await sleep(500); if (!alive()) return;
  let shown = false;
  for (const o of order) {
    if (P.tq && o.t === P.tq && !shown) { shown = true; const k = o.k >= 0 ? o.k : Pz.edges[o.e].a; b.hintAt(k, o.e, sol[o.e]); await sleep(1500); if (!alive()) return; b.hintAt(-1, -1); }
    const E = Pz.edges[o.e], from = o.k === E.b ? E.b : E.a, to = from === E.a ? E.b : E.a;
    for (let v = b.state.br[o.e] + 1; v <= sol[o.e]; v++) {
      const [x0, y0] = b.localXY(from), [x1, y1] = b.localXY(to);
      finger([x0, y0], true); await sleep(260); if (!alive()) return; finger([x0, y0], false, true);
      const t0 = performance.now(), dur = 520;
      await new Promise(res => { const f = () => { if (!alive()) return res(); const q = Math.min(1, (performance.now() - t0) / dur), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        finger([x0 + (x1 - x0) * e, y0 + (y1 - y0) * e], false, true); if (q < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      if (!alive()) return; b.set(o.e, v, from); finger(null); await sleep(260); if (!alive()) return;
    }
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small sea whose bridges lay themselves (silent), bloom and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero); Pz.sol = HE.solve(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'sunset' : 'lagoon', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (let e = 0; e < Pz.E; e++) for (let v = 1; v <= Pz.sol[e]; v++) { await sleep(fin ? 120 : 330); if (gen !== my || !hero) return; b.set(e, v); } };
  requestAnimationFrame(() => { if (gen !== my) return; b.load(Pz); setTimeout(loop, 500); });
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
window.HashiRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
