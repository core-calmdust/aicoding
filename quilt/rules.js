/* ほしぞらパッチワーク — the rules course: what the game is, how to sew a star, no neighbours, then the five techniques of the levels
   (うめる・となり・ライン・かぞえる・もしも), each SHOWN first on the real board (the marks go down in the order a person reads them, a ghost
   fingertip taps each ★, the line or patch a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-quilt-rules'. */
(function () {
'use strict';
const A = window.QuiltApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'ほしぞらパッチワークとは', origin: '2000年代・オランダ（論理パズル）', players: '1人', time: '1問 1〜10分',
    hist: '格子を区画に分けて星を置いていく論理パズルは、2000年代にオランダのパズル作家が考え、世界パズル選手権でも出題されて広まりました。答えはいつもひとつに決まり、運ではなく推理だけで解けます。',
    win: 'どの行・どの列・どの布（縫い目で囲まれた区画）にも、決まった数の星を縫いつけたらクリア。星どうしは、ななめも含めてとなり合えません。',
    cult: 'パッチワークキルトは、残り布を縫い合わせて一枚の掛け布に仕立てる手仕事として、世界中で受け継がれてきました。布ごとに金の星をひと針ずつ縫い込み、一枚のキルトを仕上げましょう。',
    b1t: '星を縫いつける', b1b: 'マスを<b>タップ</b>すると ×（星が入らない印）、もう一度で <b>★</b>、もう一度で空に戻ります。長押しならすぐに★。<b>どの行・列・布にも★がひとつずつ</b>。', b1k: '行・列・布に★をひとつずつ', b1ok: '縫えました！',
    b2t: 'となりは禁止', b2b: '★のまわり8マス（ななめも）には、ほかの★を置けません。入らないマスは<b>なぞると×</b>をまとめて付けられます。', b2k: 'となり合わないように★を置こう', b2ok: 'お見事！',
    tk: '光ったところから考えて、★をすべて縫いつけよう', ok: '解けました！', finB: 'ルールはここまで。まずはステージ1から、星を縫いつけてみましょう。' },
  en: { intro: 'What is Starry Patchwork?', origin: '2000s · Netherlands (logic puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'The puzzle of placing stars in a grid cut into regions was devised by a Dutch puzzle maker in the 2000s and spread through the World Puzzle Championship. There is always exactly one answer, reached by reasoning alone — no luck.',
    win: 'Sew the set number of stars into every row, every column and every patch (an area inside the seams). Stars never touch, not even at a corner.',
    cult: 'Patchwork quilts — leftover fabric sewn into one warm cover — are a craft handed down all over the world. Stitch a gold star into each patch, one needle at a time, and finish the quilt.',
    b1t: 'Sew a star', b1b: '<b>Tap</b> a square for × (no star here), again for a <b>★</b>, once more to clear it. A long press puts a ★ at once. <b>One ★ in every row, column and patch.</b>', b1k: 'One ★ per row, column and patch', b1ok: 'Sewn!',
    b2t: 'No neighbours', b2b: 'No other ★ may sit in the 8 squares around a ★, corners included. <b>Drag</b> across squares to mark many × at once.', b2k: 'Place the ★ so none touch', b2ok: 'Well done!',
    tk: 'Start from the glow and sew all the stars', ok: 'Solved!', finB: 'That’s all the rules. Start with stage 1 and sew your first stars.' },
  zh: { intro: '什么是星空拼布', origin: '2000年代・荷兰（逻辑谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '把格子分成区域再放星星的逻辑谜题，由荷兰的谜题作者在2000年代设计，并通过世界谜题锦标赛流传开来。答案总是唯一的，只靠推理、不靠运气。',
    win: '让每一行、每一列、每块布（缝线围起的区域）都缝上规定数量的星星即可过关。星星之间不能相邻，斜角也不行。',
    cult: '拼布被子用零碎布料缝成一整张，是世界各地代代相传的手艺。一针一线，在每块布上缝一颗金星，完成整张拼布吧。',
    b1t: '缝上星星', b1b: '<b>轻触</b>格子变成 ×（不放星的标记），再点一次变成 <b>★</b>，再点一次清空。长按可直接放★。<b>每行、每列、每块布各一颗★</b>。', b1k: '每行、每列、每块布各一颗★', b1ok: '缝好了！',
    b2t: '不能相邻', b2b: '★周围的8格（含斜角）不能再放★。<b>拖动</b>划过格子，可一次标上多个×。', b2k: '让★互不相邻', b2ok: '漂亮！',
    tk: '从发光处开始思考，缝上所有星星', ok: '解开了！', finB: '规则就这些。从第1关开始缝星星吧。' },
  'zh-TW': { intro: '什麼是星空拼布', origin: '2000年代・荷蘭（邏輯謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '把格子分成區域再放星星的邏輯謎題，由荷蘭的謎題作者在2000年代設計，並透過世界謎題錦標賽流傳開來。答案總是唯一的，只靠推理、不靠運氣。',
    win: '讓每一列、每一行、每塊布（縫線圍起的區域）都縫上規定數量的星星即可過關。星星之間不能相鄰，斜角也不行。',
    cult: '拼布被子用零碎布料縫成一整張，是世界各地代代相傳的手藝。一針一線，在每塊布上縫一顆金星，完成整張拼布吧。',
    b1t: '縫上星星', b1b: '<b>輕觸</b>格子變成 ×（不放星的標記），再點一次變成 <b>★</b>，再點一次清空。長按可直接放★。<b>每列、每行、每塊布各一顆★</b>。', b1k: '每列、每行、每塊布各一顆★', b1ok: '縫好了！',
    b2t: '不能相鄰', b2b: '★周圍的8格（含斜角）不能再放★。<b>拖曳</b>劃過格子，可一次標上多個×。', b2k: '讓★互不相鄰', b2ok: '漂亮！',
    tk: '從發光處開始思考，縫上所有星星', ok: '解開了！', finB: '規則就這些。從第1關開始縫星星吧。' },
  ko: { intro: '별하늘 패치워크란', origin: '2000년대・네덜란드(논리 퍼즐)', players: '1명', time: '한 문제 1〜10분',
    hist: '격자를 구역으로 나누고 별을 놓는 논리 퍼즐은 2000년대 네덜란드의 퍼즐 작가가 고안했고, 세계 퍼즐 선수권에도 출제되며 널리 알려졌습니다. 답은 언제나 하나이고, 운이 아닌 추리만으로 풀립니다.',
    win: '모든 행, 모든 열, 모든 천 조각(바느질 선으로 둘러싼 구역)에 정해진 수의 별을 꿰매면 클리어. 별끼리는 대각선까지 포함해 붙을 수 없습니다.',
    cult: '패치워크 퀼트는 남은 천을 이어 붙여 한 장의 이불로 만드는, 세계 곳곳에서 이어져 온 손일입니다. 천 조각마다 금빛 별을 한 땀씩 수놓아 퀼트를 완성해 보세요.',
    b1t: '별 꿰매기', b1b: '칸을 <b>탭</b>하면 ×(별이 없는 표시), 한 번 더 하면 <b>★</b>, 또 한 번 하면 비워집니다. 길게 누르면 바로 ★. <b>모든 행·열·천 조각에 ★ 하나씩</b>.', b1k: '행·열·천 조각마다 ★ 하나씩', b1ok: '꿰맸어요!',
    b2t: '이웃 금지', b2b: '★ 주변 8칸(대각선 포함)에는 다른 ★를 둘 수 없습니다. 칸을 <b>드래그</b>하면 ×를 한꺼번에 표시할 수 있어요.', b2k: '★끼리 붙지 않게 놓자', b2ok: '훌륭해요!',
    tk: '빛나는 곳부터 생각해 별을 모두 꿰매자', ok: '풀었어요!', finB: '규칙은 여기까지. 스테이지 1부터 별을 꿰매 봅시다.' },
  es: { intro: '¿Qué es Patchwork estrellado?', origin: 'Años 2000 · Países Bajos (lógica)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'El puzle de colocar estrellas en una cuadrícula dividida en zonas lo ideó un autor neerlandés en los años 2000 y se difundió con el Campeonato Mundial de Puzles. Siempre tiene una sola solución, que se alcanza solo razonando.',
    win: 'Cose el número indicado de estrellas en cada fila, cada columna y cada retal (la zona entre costuras). Las estrellas nunca se tocan, ni en diagonal.',
    cult: 'Las colchas de patchwork, retales cosidos en una sola manta, son un oficio heredado en todo el mundo. Borda una estrella dorada en cada retal, puntada a puntada, y termina la colcha.',
    b1t: 'Coser una estrella', b1b: '<b>Toca</b> una casilla para poner × (aquí no hay estrella), otra vez para una <b>★</b> y otra más para vaciarla. Una pulsación larga pone ★ directamente. <b>Una ★ en cada fila, columna y retal.</b>', b1k: 'Una ★ por fila, columna y retal', b1ok: '¡Cosida!',
    b2t: 'Sin vecinas', b2b: 'Ninguna otra ★ puede estar en las 8 casillas alrededor de una ★, diagonales incluidas. <b>Arrastra</b> sobre casillas para marcar muchas × a la vez.', b2k: 'Coloca las ★ sin que se toquen', b2ok: '¡Muy bien!',
    tk: 'Empieza por lo que brilla y cose todas las estrellas', ok: '¡Resuelto!', finB: 'Esas son las reglas. Empieza por la fase 1 y cose tus primeras estrellas.' },
  fr: { intro: 'Patchwork étoilé, c’est quoi ?', origin: 'Années 2000 · Pays-Bas (logique)', players: '1 joueur', time: '1 à 10 min par défi',
    hist: 'Le casse-tête qui place des étoiles dans une grille découpée en zones a été imaginé par un auteur néerlandais dans les années 2000 et s’est répandu par le Championnat du monde de puzzles. Il a toujours une seule solution, trouvée par le seul raisonnement.',
    win: 'Cousez le nombre voulu d’étoiles dans chaque ligne, chaque colonne et chaque pièce de tissu (la zone entre les coutures). Les étoiles ne se touchent jamais, même en diagonale.',
    cult: 'Le patchwork, ces chutes de tissu cousues en une seule couverture, est un savoir-faire transmis partout dans le monde. Brodez une étoile d’or dans chaque pièce, point après point, et achevez la courtepointe.',
    b1t: 'Coudre une étoile', b1b: '<b>Touchez</b> une case pour un × (pas d’étoile ici), encore pour une <b>★</b>, encore pour l’effacer. Un appui long pose une ★ tout de suite. <b>Une ★ par ligne, colonne et pièce.</b>', b1k: 'Une ★ par ligne, colonne et pièce', b1ok: 'Cousue !',
    b2t: 'Pas de voisines', b2b: 'Aucune autre ★ dans les 8 cases autour d’une ★, diagonales comprises. <b>Glissez</b> sur des cases pour poser plusieurs × d’un coup.', b2k: 'Placez les ★ sans qu’elles se touchent', b2ok: 'Bravo !',
    tk: 'Partez de ce qui brille et cousez toutes les étoiles', ok: 'Résolu !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et cousez vos premières étoiles.' },
  pt: { intro: 'O que é Patchwork estrelado?', origin: 'Anos 2000 · Países Baixos (lógica)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'O quebra-cabeça de pôr estrelas numa grade dividida em áreas foi criado por um autor holandês nos anos 2000 e se espalhou pelo Campeonato Mundial de Quebra-Cabeças. Sempre há uma só solução, alcançada apenas pelo raciocínio.',
    win: 'Costure o número pedido de estrelas em cada linha, cada coluna e cada retalho (a área entre as costuras). As estrelas nunca se tocam, nem na diagonal.',
    cult: 'A colcha de patchwork, retalhos costurados numa só coberta, é um ofício passado de geração em geração no mundo todo. Borde uma estrela dourada em cada retalho, ponto a ponto, e termine a colcha.',
    b1t: 'Costurar uma estrela', b1b: '<b>Toque</b> numa casa para um × (sem estrela aqui), de novo para uma <b>★</b>, mais uma vez para limpar. Um toque longo põe a ★ direto. <b>Uma ★ em cada linha, coluna e retalho.</b>', b1k: 'Uma ★ por linha, coluna e retalho', b1ok: 'Costurada!',
    b2t: 'Sem vizinhas', b2b: 'Nenhuma outra ★ nas 8 casas em volta de uma ★, diagonais incluídas. <b>Arraste</b> sobre as casas para marcar vários × de uma vez.', b2k: 'Ponha as ★ sem que se toquem', b2ok: 'Muito bem!',
    tk: 'Comece pelo que brilha e costure todas as estrelas', ok: 'Resolvido!', finB: 'Essas são as regras. Comece pela fase 1 e costure suas primeiras estrelas.' },
  de: { intro: 'Was ist Sternenhimmel-Patchwork?', origin: '2000er · Niederlande (Logikrätsel)', players: '1 Person', time: '1–10 Min. pro Rätsel',
    hist: 'Das Rätsel, Sterne in ein in Gebiete geteiltes Gitter zu setzen, erdachte ein niederländischer Rätselautor in den 2000ern; über die Rätsel-Weltmeisterschaft wurde es bekannt. Es hat immer genau eine Lösung, die man allein durch Nachdenken findet.',
    win: 'Nähe die vorgegebene Zahl Sterne in jede Zeile, jede Spalte und jeden Flicken (das Feld zwischen den Nähten). Sterne berühren sich nie, auch nicht schräg.',
    cult: 'Patchwork-Quilts – Stoffreste zu einer Decke vernäht – sind ein Handwerk, das überall auf der Welt weitergegeben wird. Stick in jeden Flicken einen goldenen Stern, Stich für Stich, und vollende den Quilt.',
    b1t: 'Einen Stern nähen', b1b: 'Ein Feld <b>antippen</b> ergibt × (hier kein Stern), nochmal einen <b>★</b>, nochmal ist es leer. Lang drücken setzt sofort einen ★. <b>Ein ★ in jeder Zeile, Spalte und jedem Flicken.</b>', b1k: 'Je ein ★ pro Zeile, Spalte und Flicken', b1ok: 'Genäht!',
    b2t: 'Keine Nachbarn', b2b: 'In den 8 Feldern um einen ★ (auch schräg) darf kein anderer ★ stehen. Über Felder <b>ziehen</b> setzt viele × auf einmal.', b2k: 'Setze die ★ so, dass keine sich berühren', b2ok: 'Sehr gut!',
    tk: 'Beginne beim Leuchten und nähe alle Sterne', ok: 'Gelöst!', finB: 'Das sind alle Regeln. Beginne mit Stufe 1 und nähe deine ersten Sterne.' },
  ru: { intro: 'Что такое «Звёздный пэчворк»', origin: '2000-е · Нидерланды (логическая головоломка)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Головоломку, где звёзды расставляют по сетке, разбитой на области, придумал нидерландский автор в 2000-х, а известной её сделал чемпионат мира по головоломкам. У неё всегда одно решение, к которому ведёт только логика.',
    win: 'Пришейте нужное число звёзд в каждую строку, каждый столбец и каждый лоскут (область между швами). Звёзды не касаются друг друга, даже по диагонали.',
    cult: 'Лоскутное одеяло, сшитое из остатков ткани, — ремесло, которое передают из поколения в поколение по всему миру. Вышейте золотую звезду на каждом лоскуте, стежок за стежком, и закончите квилт.',
    b1t: 'Пришить звезду', b1b: '<b>Коснитесь</b> клетки — появится × (здесь звезды нет), ещё раз — <b>★</b>, ещё раз — клетка пуста. Долгое нажатие сразу ставит ★. <b>По одной ★ в каждой строке, столбце и лоскуте.</b>', b1k: 'По одной ★ в строке, столбце и лоскуте', b1ok: 'Пришито!',
    b2t: 'Без соседей', b2b: 'В 8 клетках вокруг ★ (и по диагонали) другой ★ быть не может. <b>Проведите</b> по клеткам, чтобы поставить много × сразу.', b2k: 'Расставьте ★ так, чтобы они не касались', b2ok: 'Отлично!',
    tk: 'Начните со светящегося места и пришейте все звёзды', ok: 'Решено!', finB: 'Вот и все правила. Начните с этапа 1 и пришейте первые звёзды.' },
  tr: { intro: 'Yıldızlı Patchwork nedir?', origin: '2000’ler · Hollanda (mantık bulmacası)', players: '1 kişi', time: 'Bulmaca başına 1–10 dk',
    hist: 'Bölgelere ayrılmış bir ızgaraya yıldız yerleştirme bulmacasını 2000’lerde Hollandalı bir bulmaca yazarı tasarladı; Dünya Bulmaca Şampiyonası ile yayıldı. Her zaman tek çözümü vardır; şans değil, yalnızca akıl yürütme.',
    win: 'Her satıra, her sütuna ve her yamaya (dikişlerin çevrelediği alan) belirlenen sayıda yıldız dik. Yıldızlar çaprazdan bile birbirine değmez.',
    cult: 'Artık kumaşların tek bir örtüye dikildiği yama yorganlar, dünyanın her yerinde kuşaktan kuşağa aktarılan bir el sanatıdır. Her yamaya iğne iğne altın bir yıldız işle ve yorganı tamamla.',
    b1t: 'Yıldız dik', b1b: 'Bir kareye <b>dokun</b>: × (burada yıldız yok), bir daha: <b>★</b>, bir daha: boş. Uzun basınca hemen ★ olur. <b>Her satırda, sütunda ve yamada bir ★.</b>', b1k: 'Her satır, sütun ve yamaya bir ★', b1ok: 'Dikildi!',
    b2t: 'Komşu yok', b2b: 'Bir ★’ın çevresindeki 8 karede (çapraz dahil) başka ★ olamaz. Karelerin üzerinden <b>sürükleyerek</b> birçok × koyabilirsin.', b2k: '★’ları birbirine değmeden yerleştir', b2ok: 'Harika!',
    tk: 'Parlayan yerden başla ve tüm yıldızları dik', ok: 'Çözüldü!', finB: 'Kurallar bu kadar. 1. bölümden başla ve ilk yıldızlarını dik.' },
  id: { intro: 'Apa itu Patchwork Langit Bintang?', origin: 'Tahun 2000-an · Belanda (teka-teki logika)', players: '1 orang', time: '1–10 menit per soal',
    hist: 'Teka-teki menaruh bintang di kisi yang dibagi menjadi wilayah dirancang oleh pembuat teka-teki Belanda pada tahun 2000-an dan menyebar lewat Kejuaraan Dunia Teka-Teki. Jawabannya selalu tepat satu, didapat hanya dengan nalar.',
    win: 'Jahit bintang sebanyak yang ditentukan di setiap baris, setiap kolom, dan setiap tambalan (area di dalam jahitan). Bintang tidak boleh bersentuhan, termasuk diagonal.',
    cult: 'Selimut perca, sisa kain yang dijahit menjadi satu selimut, adalah kerajinan yang diwariskan di seluruh dunia. Sulam bintang emas di setiap tambalan, tusuk demi tusuk, dan selesaikan selimutnya.',
    b1t: 'Jahit bintang', b1b: '<b>Ketuk</b> kotak untuk × (tidak ada bintang), sekali lagi untuk <b>★</b>, sekali lagi untuk mengosongkan. Tekan lama langsung menaruh ★. <b>Satu ★ di setiap baris, kolom, dan tambalan.</b>', b1k: 'Satu ★ per baris, kolom, dan tambalan', b1ok: 'Terjahit!',
    b2t: 'Tanpa tetangga', b2b: 'Tidak boleh ada ★ lain di 8 kotak sekitar ★, termasuk diagonal. <b>Seret</b> melewati kotak untuk menandai banyak × sekaligus.', b2k: 'Taruh ★ tanpa bersentuhan', b2ok: 'Hebat!',
    tk: 'Mulai dari yang bersinar dan jahit semua bintang', ok: 'Terpecahkan!', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan jahit bintang pertamamu.' },
  hi: { intro: 'तारों भरा पैचवर्क क्या है', origin: '2000 का दशक · नीदरलैंड (तर्क पहेली)', players: '1 खिलाड़ी', time: 'हर पहेली 1–10 मिनट',
    hist: 'खानों में बँटी ग्रिड में तारे रखने वाली यह पहेली 2000 के दशक में एक डच पहेली-रचनाकार ने बनाई और विश्व पहेली चैंपियनशिप के ज़रिए फैली। इसका उत्तर हमेशा एक ही होता है, जो केवल तर्क से मिलता है।',
    win: 'हर पंक्ति, हर स्तंभ और हर टुकड़े (सिलाई से घिरे हिस्से) में तय संख्या के तारे सिल दें। तारे एक-दूसरे को नहीं छूते, तिरछे भी नहीं।',
    cult: 'बचे हुए कपड़ों को जोड़कर बनी पैचवर्क रज़ाई दुनिया भर में पीढ़ियों से चला आ रहा हुनर है। हर टुकड़े पर टाँका-टाँका एक सुनहरा तारा कढ़ाई करें और रज़ाई पूरी करें।',
    b1t: 'तारा सिलें', b1b: 'खाने पर <b>टैप</b> करें तो × (यहाँ तारा नहीं), फिर से तो <b>★</b>, एक बार और तो खाली। देर तक दबाने से सीधे ★। <b>हर पंक्ति, स्तंभ और टुकड़े में एक ★।</b>', b1k: 'हर पंक्ति, स्तंभ और टुकड़े में एक ★', b1ok: 'सिल गया!',
    b2t: 'पड़ोसी नहीं', b2b: 'किसी ★ के आसपास के 8 खानों (तिरछे भी) में दूसरा ★ नहीं हो सकता। खानों पर <b>खींचकर</b> एक साथ कई × लगाएँ।', b2k: '★ ऐसे रखें कि छुएँ नहीं', b2ok: 'बहुत बढ़िया!',
    tk: 'चमकती जगह से शुरू करें और सारे तारे सिलें', ok: 'हल हो गया!', finB: 'नियम बस इतने ही हैं। चरण 1 से शुरू करें और अपने पहले तारे सिलें।' },
  ar: { intro: 'ما «باتشورك سماء النجوم»؟', origin: 'العقد الأول من الألفية · هولندا (لغز منطقي)', players: 'لاعب واحد', time: '1–10 دقائق لكل لغز',
    hist: 'ابتكر مؤلف ألغاز هولندي في العقد الأول من الألفية لغز وضع النجوم في شبكة مقسّمة إلى مناطق، وانتشر عبر بطولة العالم للألغاز. له دائمًا حل واحد فقط تصل إليه بالاستنتاج وحده.',
    win: 'اخِط العدد المطلوب من النجوم في كل صف وكل عمود وكل رقعة (المنطقة بين الدروز). لا تتلامس النجوم أبدًا، ولا قطريًا.',
    cult: 'اللحاف المرقّع، بقايا قماش مخيطة في غطاء واحد، حرفة متوارثة في أنحاء العالم. طرّز نجمة ذهبية في كل رقعة، غرزة بعد غرزة، وأكمل اللحاف.',
    b1t: 'اخِط نجمة', b1b: '<b>المس</b> مربعًا ليظهر × (لا نجمة هنا)، ومرة أخرى لتظهر <b>★</b>، ومرة ثالثة ليفرغ. الضغط المطوّل يضع ★ مباشرة. <b>نجمة واحدة في كل صف وعمود ورقعة.</b>', b1k: '★ واحدة لكل صف وعمود ورقعة', b1ok: 'تمت الخياطة!',
    b2t: 'لا جيران', b2b: 'لا تكون ★ أخرى في المربعات الثمانية حول أي ★، بما فيها القطرية. <b>اسحب</b> على المربعات لوضع عدة × دفعة واحدة.', b2k: 'ضع ★ بحيث لا تتلامس', b2ok: 'أحسنت!',
    tk: 'ابدأ من المكان المضيء واخِط كل النجوم', ok: 'تم الحل!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 واخِط نجومك الأولى.' },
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
  b1: { n: 4, k: 1, r: '2222122322230003' },
  b2: { n: 5, k: 1, r: '3332233322303113001134411' },
  f: { n: 5, k: 1, r: '4000300033013331133311222' },
  n: { n: 6, k: 1, r: '111100110000500000552333552233554433' },
  l: { n: 6, k: 1, r: '554444555444524444222111221113000113' },
  c: { n: 6, k: 1, r: '033355000355044111041111221111221111' },
  t: { n: 6, k: 1, r: '003551003511001111011222114422144422' },
  hero: { n: 6, k: 1, r: '000222002222014225014255044455003335' },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–5)
const PAGES = [
  { id: 'intro' },
  { id: 'b1', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'b2', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'f', r: 'f', tq: 1 }, { id: 'n', r: 'n', tq: 2 }, { id: 'l', r: 'l', tq: 3 }, { id: 'c', r: 'c', tq: 4 }, { id: 't', r: 't', tq: 5 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-quilt-rules';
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
const SCN = ['cream', 'sage', 'sakura', 'cream', 'sage', 'sakura', 'akane', 'indigo', 'cream'];
const unitCells = (Pz, c) => c.u >= 0 && Pz.units[c.u] ? Pz.units[c.u].cells : [];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'cream', sound: SND, haptics: () => !demoOn && A.DB.vib, starFirst: () => !!A.DB.sf, autoX: () => A.DB.ax !== false,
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
/* the example: the marks in the order a person reads them (the logic solver's steps). The ×s go down quietly; every ★ is tapped by a
   ghost fingertip. Before the page's own technique, its row / column / patch glows and its mark shows as a golden ghost. */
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
    if (c.v === 2) {
      const [x, y] = b.localXY(c.i);
      finger([x, y], true); await sleep(300); if (!alive()) return; finger([x, y], false, true); await sleep(160); if (!alive()) return;
      b.set(c.i, 2); finger(null); await sleep(340); if (!alive()) return;
    } else { b.set(c.i, 1); await sleep(P.id === 'b1' ? 140 : 70); if (!alive()) return; }
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small quilt whose stars sew themselves (silent), shine and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), L = HE.solveLogic(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'akane' : 'cream', sound: null, autoX: () => true, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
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
window.QuiltRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
