/* なみまのしまじま — the rules course: what the game is, how to paint the sea, one sea with no pools, then the five techniques of the
   levels (きほん・いけ・とどかない・かたち・もしも), each SHOWN first on the real board (the marks go down in the order a person reads them,
   a ghost fingertip taps each mark of the page's own technique, the island a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-shima-rules'. */
(function () {
'use strict';
const A = window.ShimaApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'なみまのしまじまとは', origin: '1990年代はじめ・日本（論理パズル）', players: '1人', time: '1問 1〜10分',
    hist: '数字をたよりに島と海をぬり分ける論理パズルは、1990年代のはじめに日本のパズル誌で生まれ、海外でも「Nurikabe」の名で親しまれています。答えはいつもひとつに決まり、運ではなく推理だけで解けます。',
    win: '数字は島の大きさ。どの島にも数字が1つずつ入り、その数と同じマスの島になるように海をぬったらクリア。海は全部ひとつながりで、2×2のかたまりはできません。',
    cult: '昔の船乗りは、手描きの海図に島や水路を描き込みながら旅をしました。数字をたよりに海をぬり、波のあいだに島々を浮かび上がらせましょう。',
    b1t: '海をぬる', b1b: '<b>タップ</b>で海、もう一度で・（島の印）。数字は<b>島のマス数</b>。そのぶん島を残して、まわりを海に。', b1k: '数字の大きさの島を残して、海をぬろう', b1ok: 'きれいな島！',
    b2t: '海はひとつながり', b2b: '海は<b>ひとつながり</b>で、<b>2×2</b>は作れません。<b>なぞる</b>とまとめてぬれます。', b2k: '海をつなげて、2×2を作らないように', b2ok: 'お見事！',
    tk: '光ったところから考えて、海をぬり分けよう', ok: '解けました！', finB: 'ルールはここまで。まずはステージ1から、島を浮かび上がらせてみましょう。' },
  en: { intro: 'What is Islands Between Waves?', origin: 'Early 1990s · Japan (logic puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'The puzzle of painting sea and islands by their numbers was born in a Japanese puzzle magazine in the early 1990s, and is loved abroad as “Nurikabe”. There is always exactly one answer, reached by reasoning alone — no luck.',
    win: 'Each number is the size of its island. Paint the sea so that every island holds one number and that many squares. All the sea is joined into one, and it never fills a 2×2 block.',
    cult: 'Sailors of old drew islands and channels into hand-painted charts as they went. Paint the sea by the numbers and let the islands rise between the waves.',
    b1t: 'Paint the sea', b1b: '<b>Tap</b> for sea, again for ・ (land). A number is <b>its island’s size</b>: keep that much land, sea around it.', b1k: 'Keep islands the size of their numbers, paint the rest', b1ok: 'A fine island!',
    b2t: 'One sea', b2b: 'The sea is <b>all joined</b> and never <b>2×2</b>. <b>Drag</b> to paint many squares.', b2k: 'Join the sea, and make no 2×2', b2ok: 'Well done!',
    tk: 'Start from the glow and paint the sea', ok: 'Solved!', finB: 'That’s all the rules. Start with stage 1 and let the first islands rise.' },
  zh: { intro: '什么是波间群岛', origin: '1990年代初・日本（逻辑谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '凭数字把岛和海分开涂色的逻辑谜题，1990年代初诞生于日本的谜题杂志，在海外以“Nurikabe”之名广受喜爱。答案总是唯一的，只靠推理、不靠运气。',
    win: '数字就是岛的大小。涂好海，让每座岛都有一个数字，且格数与数字相同即可过关。海全部连成一片，不能出现2×2的一块。',
    cult: '古时的水手一边航行，一边在手绘海图上画下岛屿与水道。凭着数字涂出大海，让群岛在波浪之间浮现吧。',
    b1t: '涂海', b1b: '<b>轻触</b>涂海，再点变成・（陆地）。数字是<b>岛的格数</b>，留下这么多陆地，周围涂海。', b1k: '留下与数字同样大的岛，把其余涂成海', b1ok: '漂亮的岛！',
    b2t: '海连成一片', b2b: '海<b>连成一片</b>，不能有<b>2×2</b>。<b>拖动</b>可一次涂多格。', b2k: '让海相连，不要形成2×2', b2ok: '漂亮！',
    tk: '从发光处开始思考，把海涂出来', ok: '解开了！', finB: '规则就这些。从第1关开始，让岛屿浮现吧。' },
  'zh-TW': { intro: '什麼是波間群島', origin: '1990年代初・日本（邏輯謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '憑數字把島和海分開塗色的邏輯謎題，1990年代初誕生於日本的謎題雜誌，在海外以「Nurikabe」之名廣受喜愛。答案總是唯一的，只靠推理、不靠運氣。',
    win: '數字就是島的大小。塗好海，讓每座島都有一個數字，且格數與數字相同即可過關。海全部連成一片，不能出現2×2的一塊。',
    cult: '古時的水手一邊航行，一邊在手繪海圖上畫下島嶼與水道。憑著數字塗出大海，讓群島在波浪之間浮現吧。',
    b1t: '塗海', b1b: '<b>輕觸</b>塗海，再點變成・（陸地）。數字是<b>島的格數</b>，留下這麼多陸地，周圍塗海。', b1k: '留下與數字同樣大的島，把其餘塗成海', b1ok: '漂亮的島！',
    b2t: '海連成一片', b2b: '海<b>連成一片</b>，不能有<b>2×2</b>。<b>拖曳</b>可一次塗多格。', b2k: '讓海相連，不要形成2×2', b2ok: '漂亮！',
    tk: '從發光處開始思考，把海塗出來', ok: '解開了！', finB: '規則就這些。從第1關開始，讓島嶼浮現吧。' },
  ko: { intro: '물결 사이 섬들이란', origin: '1990년대 초・일본(논리 퍼즐)', players: '1명', time: '한 문제 1〜10분',
    hist: '숫자를 실마리로 섬과 바다를 나눠 칠하는 논리 퍼즐은 1990년대 초 일본의 퍼즐 잡지에서 태어났고, 해외에서도 “Nurikabe”라는 이름으로 사랑받고 있습니다. 답은 언제나 하나이고, 운이 아닌 추리만으로 풀립니다.',
    win: '숫자는 섬의 크기입니다. 모든 섬에 숫자가 하나씩 들어가고 그 수만큼의 칸이 되도록 바다를 칠하면 클리어. 바다는 모두 하나로 이어지고, 2×2 덩어리는 생기지 않습니다.',
    cult: '옛 뱃사람들은 손으로 그린 해도에 섬과 물길을 그려 넣으며 항해했습니다. 숫자를 따라 바다를 칠해 물결 사이로 섬들을 떠오르게 해 보세요.',
    b1t: '바다 칠하기', b1b: '<b>탭</b>하면 바다, 한 번 더 ・(섬). 숫자는 <b>섬의 칸 수</b>. 그만큼 섬을 남기고 주위는 바다로.', b1k: '숫자 크기의 섬을 남기고 바다를 칠하자', b1ok: '멋진 섬!',
    b2t: '바다는 하나로', b2b: '바다는 <b>하나로 이어지고</b> <b>2×2</b>는 안 됩니다. <b>드래그</b>로 한꺼번에 칠해요.', b2k: '바다를 잇고, 2×2를 만들지 않게', b2ok: '훌륭해요!',
    tk: '빛나는 곳부터 생각해 바다를 칠하자', ok: '풀었어요!', finB: '규칙은 여기까지. 스테이지 1부터 섬을 떠오르게 해 봅시다.' },
  es: { intro: '¿Qué es Islas entre olas?', origin: 'Inicios de los 90 · Japón (lógica)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'El puzle de pintar mar e islas según sus números nació en una revista japonesa de pasatiempos a comienzos de los 90 y es muy querido fuera como «Nurikabe». Siempre tiene una sola solución, que se alcanza solo razonando.',
    win: 'Cada número es el tamaño de su isla. Pinta el mar de modo que cada isla tenga un número y esa cantidad de casillas. Todo el mar está unido y nunca llena un bloque de 2×2.',
    cult: 'Los marinos de antaño dibujaban islas y canales en cartas pintadas a mano mientras navegaban. Pinta el mar según los números y deja que las islas surjan entre las olas.',
    b1t: 'Pinta el mar', b1b: '<b>Toca</b> para mar, otra vez para ・ (tierra). El número es <b>el tamaño de su isla</b>: deja esa tierra y mar alrededor.', b1k: 'Deja islas del tamaño de su número y pinta el resto', b1ok: '¡Qué isla!',
    b2t: 'Un solo mar', b2b: 'El mar está <b>todo unido</b> y nunca forma <b>2×2</b>. <b>Arrastra</b> para pintar varias.', b2k: 'Une el mar y no hagas 2×2', b2ok: '¡Muy bien!',
    tk: 'Empieza por lo que brilla y pinta el mar', ok: '¡Resuelto!', finB: 'Esas son las reglas. Empieza por la fase 1 y deja que surjan las primeras islas.' },
  fr: { intro: 'Îles entre les vagues, c’est quoi ?', origin: 'Début des années 90 · Japon (logique)', players: '1 joueur', time: '1 à 10 min par défi',
    hist: 'Le casse-tête qui sépare la mer et les îles d’après leurs nombres est né dans un magazine japonais de jeux au début des années 90 ; on l’aime aussi ailleurs sous le nom de « Nurikabe ». Il a toujours une seule solution, trouvée par le seul raisonnement.',
    win: 'Chaque nombre est la taille de son île. Peignez la mer pour que chaque île ait un nombre et autant de cases. Toute la mer est d’un seul tenant et ne remplit jamais un bloc 2×2.',
    cult: 'Les marins d’autrefois dessinaient îles et chenaux sur des cartes peintes à la main au fil du voyage. Peignez la mer d’après les nombres et laissez les îles surgir entre les vagues.',
    b1t: 'Peindre la mer', b1b: '<b>Touchez</b> pour la mer, encore pour ・ (terre). Le nombre est <b>la taille de son île</b> : gardez cette terre, la mer autour.', b1k: 'Gardez des îles de la taille de leur nombre, peignez le reste', b1ok: 'Belle île !',
    b2t: 'Une seule mer', b2b: 'La mer est <b>d’un seul tenant</b>, jamais en <b>2×2</b>. <b>Glissez</b> pour peindre plusieurs cases.', b2k: 'Reliez la mer, sans 2×2', b2ok: 'Bravo !',
    tk: 'Partez de ce qui brille et peignez la mer', ok: 'Résolu !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et faites surgir vos premières îles.' },
  pt: { intro: 'O que é Ilhas entre as ondas?', origin: 'Início dos anos 90 · Japão (lógica)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'O quebra-cabeça de pintar mar e ilhas pelos seus números nasceu numa revista japonesa de passatempos no início dos anos 90 e é querido lá fora como “Nurikabe”. Sempre há uma só solução, alcançada apenas pelo raciocínio.',
    win: 'Cada número é o tamanho da sua ilha. Pinte o mar de modo que cada ilha tenha um número e esse tanto de casas. Todo o mar é unido e nunca enche um bloco 2×2.',
    cult: 'Os marinheiros de antigamente desenhavam ilhas e canais em cartas pintadas à mão ao longo da viagem. Pinte o mar pelos números e deixe as ilhas surgirem entre as ondas.',
    b1t: 'Pinte o mar', b1b: '<b>Toque</b> para mar, de novo para ・ (terra). O número é <b>o tamanho da ilha</b>: deixe essa terra e mar em volta.', b1k: 'Deixe ilhas do tamanho do número e pinte o resto', b1ok: 'Que bela ilha!',
    b2t: 'Um só mar', b2b: 'O mar é <b>todo ligado</b> e nunca faz <b>2×2</b>. <b>Arraste</b> para pintar várias casas.', b2k: 'Una o mar, sem fazer 2×2', b2ok: 'Muito bem!',
    tk: 'Comece pelo que brilha e pinte o mar', ok: 'Resolvido!', finB: 'Essas são as regras. Comece pela fase 1 e deixe surgir as primeiras ilhas.' },
  de: { intro: 'Was ist Inseln zwischen den Wellen?', origin: 'Anfang der 90er · Japan (Logikrätsel)', players: '1 Spieler', time: '1–10 Min. pro Rätsel',
    hist: 'Das Rätsel, Meer und Inseln nach ihren Zahlen zu bemalen, entstand Anfang der 1990er in einer japanischen Rätselzeitschrift und ist im Ausland als „Nurikabe“ beliebt. Es gibt immer genau eine Lösung, die man allein durch Nachdenken findet.',
    win: 'Jede Zahl ist die Größe ihrer Insel. Male das Meer so, dass jede Insel eine Zahl und genau so viele Felder hat. Das ganze Meer hängt zusammen und füllt nie ein 2×2-Feld.',
    cult: 'Seeleute früherer Zeiten zeichneten unterwegs Inseln und Fahrrinnen in handgemalte Karten. Male das Meer nach den Zahlen und lass die Inseln zwischen den Wellen auftauchen.',
    b1t: 'Das Meer malen', b1b: '<b>Tippe</b> für Meer, noch mal für ・ (Land). Die Zahl ist <b>die Größe ihrer Insel</b>: so viel Land lassen, ringsum Meer.', b1k: 'Inseln in Größe ihrer Zahl lassen, den Rest malen', b1ok: 'Schöne Insel!',
    b2t: 'Ein Meer', b2b: 'Das Meer hängt <b>ganz zusammen</b>, nie als <b>2×2</b>. <b>Ziehe</b>, um viele Felder zu malen.', b2k: 'Meer verbinden, kein 2×2', b2ok: 'Gut gemacht!',
    tk: 'Beginne beim Leuchten und male das Meer', ok: 'Gelöst!', finB: 'Das sind alle Regeln. Beginne mit Stufe 1 und lass die ersten Inseln auftauchen.' },
  ru: { intro: 'Что такое «Острова среди волн»?', origin: 'Начало 1990-х · Япония (логика)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Головоломка, где море и острова раскрашивают по числам, родилась в японском журнале головоломок в начале 1990-х и известна за рубежом как «Нурикабэ». У неё всегда одно решение, к которому ведёт только логика — без удачи.',
    win: 'Число — это размер его острова. Закрасьте море так, чтобы в каждом острове было одно число и столько же клеток. Всё море связано и никогда не заполняет квадрат 2×2.',
    cult: 'Старые мореходы в пути наносили острова и проливы на карты, нарисованные от руки. Закрасьте море по числам — и пусть острова поднимутся среди волн.',
    b1t: 'Закрасить море', b1b: '<b>Tippe</b> für Meer, noch mal für ・ (Land). Die Zahl ist <b>die Größe ihrer Insel</b>: so viel Land lassen, ringsum Meer.', b1k: 'Оставьте острова размером с их число, остальное — море', b1ok: 'Прекрасный остров!',
    b2t: 'Одно море', b2b: 'Море <b>едино</b> и не образует <b>2×2</b>. <b>Проведите</b>, чтобы закрасить много клеток.', b2k: 'Соедините море, без 2×2', b2ok: 'Отлично!',
    tk: 'Начните со свечения и закрасьте море', ok: 'Решено!', finB: 'Вот и все правила. Начните с этапа 1 — пусть поднимутся первые острова.' },
  tr: { intro: 'Dalgalar Arasında Adalar nedir?', origin: '1990’ların başı · Japonya (mantık)', players: '1 oyuncu', time: 'Bulmaca başına 1–10 dk',
    hist: 'Denizi ve adaları sayılara göre boyayan bu bulmaca 1990’ların başında bir Japon bulmaca dergisinde doğdu ve yurt dışında “Nurikabe” adıyla sevilir. Her zaman tek bir cevabı vardır; şansa değil, akla dayanır.',
    win: 'Her sayı adasının büyüklüğüdür. Denizi, her adada bir sayı ve o kadar kare olacak biçimde boya. Denizin tamamı birbirine bağlıdır ve hiçbir zaman 2×2’lik blok doldurmaz.',
    cult: 'Eski denizciler yol boyunca elle boyanmış haritalara adalar ve geçitler çizerdi. Denizi sayılara göre boya, adalar dalgaların arasından yükselsin.',
    b1t: 'Denizi boya', b1b: '<b>Коснитесь</b> — море, ещё раз — ・ (суша). Число — <b>размер острова</b>: оставьте столько суши, вокруг море.', b1k: 'Sayısı kadar ada bırak, gerisini boya', b1ok: 'Ne güzel ada!',
    b2t: 'Tek deniz', b2b: 'Deniz <b>tek parça</b>, asla <b>2×2</b> olmaz. Birçok kareyi <b>sürükleyerek</b> boya.', b2k: 'Denizi bağla, 2×2 yapma', b2ok: 'Harika!',
    tk: 'Parlayan yerden başla ve denizi boya', ok: 'Çözüldü!', finB: 'Kurallar bu kadar. 1. aşamadan başla ve ilk adaları yükselt.' },
  id: { intro: 'Apa itu Pulau di Antara Ombak?', origin: 'Awal 1990-an · Jepang (logika)', players: '1 pemain', time: '1–10 menit per soal',
    hist: 'Teka-teki mewarnai laut dan pulau berdasarkan angka lahir di majalah teka-teki Jepang pada awal 1990-an dan disukai di luar negeri sebagai “Nurikabe”. Jawabannya selalu satu, ditemukan hanya dengan nalar.',
    win: 'Setiap angka adalah ukuran pulaunya. Warnai laut agar setiap pulau memuat satu angka dan sebanyak itu kotak. Seluruh laut tersambung dan tak pernah mengisi blok 2×2.',
    cult: 'Pelaut zaman dulu menggambar pulau dan alur di peta lukisan tangan sambil berlayar. Warnai laut sesuai angka dan biarkan pulau-pulau muncul di antara ombak.',
    b1t: 'Warnai laut', b1b: '<b>Dokun</b>: deniz, bir daha: ・ (kara). Sayı <b>adanın büyüklüğü</b>: o kadar kara bırak, çevresi deniz.', b1k: 'Sisakan pulau seukuran angkanya, warnai sisanya', b1ok: 'Pulau yang indah!',
    b2t: 'Satu laut', b2b: 'Deniz <b>tek parça</b>, asla <b>2×2</b> olmaz. Birçok kareyi <b>sürükleyerek</b> boya.', b2k: 'Sambungkan laut, jangan buat 2×2', b2ok: 'Bagus sekali!',
    tk: 'Mulai dari yang menyala dan warnai laut', ok: 'Terpecahkan!', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan munculkan pulau pertamamu.' },
  hi: { intro: 'लहरों के बीच टापू क्या है?', origin: '1990 के दशक की शुरुआत · जापान (तर्क पहेली)', players: '1 खिलाड़ी', time: 'हर पहेली 1–10 मिनट',
    hist: 'संख्याओं के सहारे समुद्र और टापुओं को अलग रंगने वाली यह तर्क पहेली 1990 के दशक की शुरुआत में एक जापानी पहेली पत्रिका में जन्मी और विदेशों में “Nurikabe” नाम से पसंद की जाती है। इसका हमेशा एक ही हल होता है, जो केवल तर्क से मिलता है।',
    win: 'हर संख्या अपने टापू का आकार है। समुद्र ऐसे रंगें कि हर टापू में एक संख्या हो और उतने ही खाने हों। पूरा समुद्र जुड़ा रहता है और कभी 2×2 का खंड नहीं भरता।',
    cult: 'पुराने नाविक सफ़र में हाथ से बने नक्शों पर टापू और जलमार्ग बनाते जाते थे। संख्याओं के सहारे समुद्र रंगें और लहरों के बीच टापू उभरने दें।',
    b1t: 'समुद्र रंगें', b1b: '<b>Ketuk</b> untuk laut, lagi untuk ・ (darat). Angka = <b>luas pulaunya</b>: sisakan darat itu, lautnya di sekeliling.', b1k: 'संख्या जितने टापू छोड़ें, बाकी रंगें', b1ok: 'सुंदर टापू!',
    b2t: 'एक ही समुद्र', b2b: 'Laut <b>menyatu semua</b> dan tak boleh <b>2×2</b>. <b>Geser</b> untuk mewarnai banyak kotak.', b2k: 'समुद्र जोड़ें, 2×2 न बनाएँ', b2ok: 'शाबाश!',
    tk: 'चमक से शुरू करें और समुद्र रंगें', ok: 'हल हो गया!', finB: 'बस इतने ही नियम। स्टेज 1 से शुरू करें और पहले टापू उभारें।' },
  ar: { intro: 'ما «جزر بين الأمواج»؟', origin: 'أوائل التسعينيات · اليابان (لغز منطقي)', players: 'لاعب واحد', time: '1–10 دقائق لكل لغز',
    hist: 'وُلد لغز تلوين البحر والجزر حسب أرقامها في مجلة ألغاز يابانية في أوائل التسعينيات، ويحبه الناس في الخارج باسم «نوريكابي». له دائمًا حل واحد يُبلغ بالتفكير وحده دون حظ.',
    win: 'كل رقم هو حجم جزيرته. لوّن البحر بحيث تضم كل جزيرة رقمًا واحدًا وعددًا من المربعات يساويه. البحر كله متصل ولا يملأ أبدًا مربع 2×2.',
    cult: 'كان البحارة قديمًا يرسمون الجزر والممرات على خرائط ملوّنة باليد أثناء رحلتهم. لوّن البحر حسب الأرقام ودع الجزر تظهر بين الأمواج.',
    b1t: 'لوّن البحر', b1b: '<b>टैप</b> करें तो समुद्र, फिर से ・ (ज़मीन)। अंक <b>टापू का आकार</b> है: उतनी ज़मीन छोड़ें, चारों ओर समुद्र।', b1k: 'اترك جزرًا بحجم أرقامها ولوّن الباقي', b1ok: 'جزيرة جميلة!',
    b2t: 'بحر واحد', b2b: 'समुद्र <b>पूरा जुड़ा</b> रहता है, <b>2×2</b> नहीं बनता। <b>खींचकर</b> कई खाने रंगें।', b2k: 'صِل البحر ولا تصنع 2×2', b2ok: 'أحسنت!',
    tk: 'ابدأ مما يضيء ولوّن البحر', ok: 'حُلّ!', finB: 'هذه كل القواعد. ابدأ من المرحلة 1 ودع الجزر الأولى تظهر.' },
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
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
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = k => A.t(k);
// the boards of the pages (each checked by tools/test.js: one solution, and its page's technique needed)
const PZ = {
  b1: {"n": 5, "c": [[4, 6], [11, 1], [22, 3], [24, 4]]},
  b2: {"n": 5, "c": [[5, 4], [12, 1], [14, 2], [15, 1], [23, 2]]},
  k: {"n": 5, "c": [[0, 5], [2, 1], [4, 2], [20, 6]]},
  p: {"n": 6, "c": [[9, 4], [12, 3], [14, 2], [16, 1], [31, 1], [33, 4]]},
  u: {"n": 6, "c": [[4, 4], [15, 1], [19, 2], [32, 3], [34, 7]]},
  r: {"n": 6, "c": [[2, 7], [10, 4], [19, 2], [21, 2], [23, 4]]},
  t: {"n": 6, "c": [[6, 4], [20, 1], [25, 5], [34, 5]]},
  hero: {"n": 6, "c": [[3, 2], [13, 2], [16, 3], [18, 6], [27, 2]]},
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–5)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'b2', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'k', r: 'k', tq: 1 }, { id: 'p', r: 'p', tq: 2 }, { id: 'u', r: 'u', tq: 3 }, { id: 'r', r: 'r', tq: 4 }, { id: 't', r: 't', tq: 5 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-shima-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the view (ひとふでライン's course): a paper stage with the real board on one side (on PC the left half of the dialog, on phones between
   the text and the task), the words on the other, the steps as a line of dots. Every board page first SHOWS (the marks go down in
   the order they are read, a ghost fingertip taps each ★; the line a step is read from glows gold), then hands the board over (「あなたの番」). */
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
const ICON = A.RULE_IC || {};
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
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 7.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></svg><span>${TW(pk(P))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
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
// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
const SCN = ['lagoon', 'mist', 'coral', 'lagoon', 'mist', 'coral', 'sunset', 'deep', 'lagoon'];
const unitCells = (Pz, c) => (c.cells || []).concat(c.by >= 0 ? [c.by] : []);
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'lagoon', sound: SND, haptics: () => !demoOn && A.DB.vib, starFirst: () => !!A.DB.sf, autoX: () => A.DB.ax !== false,
    onMove: (st, ev) => { if (demoOn || !live) return; const c = HE.check(live.P, st); if (c.bad.some(Boolean)) say(T('g.blocked'), 'ng'); else say(''); },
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
  // the technique's place glows until the first mark goes down
  if (P.tq) { const L = HE.solveLogic(live.P), c = L.steps.find(s => s.t === P.tq); if (c) live.b.hintAt(c.i, c.v, unitCells(live.P, c)); }
}
/* the example: the marks in the order a person reads them (the logic solver's steps). Most go down quietly; each mark of the page's
   own technique (on the first pages: each ・) is tapped by a ghost fingertip. Before the page's own technique, its row / column / patch glows and its mark shows as a golden ghost. */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, L = HE.solveLogic(Pz);
  if (!L.ok) return turn(P, my);
  await sleep(500); if (!alive()) return;
  let shown = false;
  for (const c of L.steps) {
    if (b.state.m[c.i] === c.v) continue;
    if (P.tq && c.t === P.tq && !shown) { shown = true; b.hintAt(c.i, c.v, unitCells(Pz, c)); await sleep(1600); if (!alive()) return; b.clearHint(); }
    if ((P.tq && c.t === P.tq) || (!P.tq && c.v === 1)) {
      const [x, y] = b.localXY(c.i);
      finger([x, y], true); await sleep(300); if (!alive()) return; finger([x, y], false, true); await sleep(160); if (!alive()) return;
      b.set(c.i, c.v); finger(null); await sleep(340); if (!alive()) return;
    } else { b.set(c.i, c.v); await sleep(P.id === 'b1' || P.id === 'b2' ? 150 : 80); if (!alive()) return; }
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small shima whose stars sew themselves (silent), shine and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), L = HE.solveLogic(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'sunset' : 'lagoon', sound: null, autoX: () => true, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (const c of L.steps) { if (c.v !== 2) continue; await sleep(fin ? 160 : 420); if (gen !== my || !hero) return; b.set(c.i, 2); } };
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
window.ShimaRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
