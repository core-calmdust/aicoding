/* ともしびギャラリー — the rules course: what the game is, how to set a lamp, lamps never light each other, then the five techniques of the levels
   (うめる・となり・ライン・かぞえる・もしも), each SHOWN first on the real board (the marks go down in the order a person reads them, a ghost
   fingertip taps each lamp, the light or number a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-gallery-rules'. */
(function () {
'use strict';
const A = window.GalleryApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'ともしびギャラリーとは', origin: '日本（論理パズル）', players: '1人', time: '1問 1〜10分',
    hist: '部屋をあかりで照らしていく論理パズルは、日本のパズル雑誌で生まれ、「美術館」の名で親しまれてきました。答えはいつもひとつに決まり、運ではなく推理だけで解けます。',
    win: '床のマスをすべて照らしたらクリア。あかりは上下左右へまっすぐ、壁にぶつかるまで光を届けます。あかりどうしは照らし合ってはいけません。数字の壁のまわり（上下左右）には、ちょうどその数のあかりを置きます。',
    cult: '夜の美術館では、番人がランプを手に展示室を見回ります。どの絵にも光が届くようにともしびを置いて、美術館をあたたかく目覚めさせましょう。',
    b1t: 'あかりを置く', b1b: 'マスを<b>タップ</b>すると<b>あかり</b>、もう一度で ×（あかりを置かない印）、もう一度で空に戻ります。あかりは<b>上下左右へまっすぐ</b>、壁にぶつかるまで照らします。<b>床をすべて照らそう</b>。', b1k: '床のマスをすべて照らそう', b1ok: '明るくなりました！',
    b2t: 'あかりどうしは照らさない', b2b: 'あかりの光の中に、別のあかりは置けません。<b>数字の壁</b>のまわり4マスには、ちょうどその数のあかり。入らないマスは<b>なぞると×</b>をまとめて付けられます。', b2k: '数字とあかりの決まりを守って照らそう', b2ok: 'お見事！',
    tk: '光ったところから考えて、展示室を照らそう', ok: '解けました！', finB: 'ルールはここまで。まずはステージ1から、ともしびを置いてみましょう。' },
  en: { intro: 'What is Lamplight Gallery?', origin: 'Japan (logic puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'The logic puzzle of lighting a room with lamps was born in Japanese puzzle magazines, where it is known as “Bijutsukan”, the art gallery. There is always exactly one answer, reached by reasoning alone, with no luck.',
    win: 'Light every floor square. A lamp shines straight up, down, left and right until it meets a wall. No lamp may shine on another, and a numbered wall has exactly that many lamps on its four sides.',
    cult: 'At night, a gallery’s keeper walks the rooms with a lamp in hand. Set lamps so every painting is in the light, and wake the gallery up warm.',
    b1t: 'Place a lamp', b1b: '<b>Tap</b> a square for a <b>lamp</b>, again for × (no lamp here), once more to clear it. A lamp shines <b>straight up, down, left and right</b> until it meets a wall. <b>Light the whole floor.</b>', b1k: 'Light every floor square', b1ok: 'All lit!',
    b2t: 'Lamps never light each other', b2b: 'No lamp may stand in another lamp’s light. A <b>numbered wall</b> has exactly that many lamps on its four sides. <b>Drag</b> across squares to mark many × at once.', b2k: 'Keep to the numbers and light the room', b2ok: 'Well done!',
    tk: 'Start from the glow and light the room', ok: 'Solved!', finB: 'That’s all the rules. Start with stage 1 and set your first lamps.' },
  zh: { intro: '什么是灯火画廊', origin: '日本（逻辑谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '用灯照亮房间的逻辑谜题诞生于日本的谜题杂志，以“美术馆”之名广受喜爱。答案总是唯一的，只靠推理、不靠运气。',
    win: '照亮所有地板格即可过关。灯会向上下左右笔直照射，直到碰到墙为止。灯与灯不能互相照到；数字墙的上下左右四格中，正好放那个数目的灯。',
    cult: '夜晚的美术馆里，看守人提着灯巡视各个展厅。放好灯火，让每一幅画都沐浴在光里，温暖地唤醒美术馆吧。',
    b1t: '放灯', b1b: '<b>轻触</b>格子放<b>灯</b>，再点一次变成 ×（不放灯的标记），再点一次清空。灯会<b>向上下左右笔直</b>照射，直到碰到墙。<b>把地板全部照亮吧</b>。', b1k: '照亮所有地板格', b1ok: '全亮了！',
    b2t: '灯不能互相照到', b2b: '灯光照到的地方不能再放别的灯。<b>数字墙</b>的上下左右四格中，正好放那个数目的灯。<b>拖动</b>划过格子，可一次标上多个×。', b2k: '遵守数字和灯的规则，照亮展厅', b2ok: '漂亮！',
    tk: '从发光处开始思考，照亮展厅', ok: '解开了！', finB: '规则就这些。从第1关开始放灯吧。' },
  'zh-TW': { intro: '什麼是燈火畫廊', origin: '日本（邏輯謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '用燈照亮房間的邏輯謎題誕生於日本的謎題雜誌，以「美術館」之名廣受喜愛。答案總是唯一的，只靠推理、不靠運氣。',
    win: '照亮所有地板格即可過關。燈會向上下左右筆直照射，直到碰到牆為止。燈與燈不能互相照到；數字牆的上下左右四格中，正好放那個數目的燈。',
    cult: '夜晚的美術館裡，看守人提著燈巡視各個展廳。放好燈火，讓每一幅畫都沐浴在光裡，溫暖地喚醒美術館吧。',
    b1t: '放燈', b1b: '<b>輕觸</b>格子放<b>燈</b>，再點一次變成 ×（不放燈的標記），再點一次清空。燈會<b>向上下左右筆直</b>照射，直到碰到牆。<b>把地板全部照亮吧</b>。', b1k: '照亮所有地板格', b1ok: '全亮了！',
    b2t: '燈不能互相照到', b2b: '燈光照到的地方不能再放別的燈。<b>數字牆</b>的上下左右四格中，正好放那個數目的燈。<b>拖曳</b>劃過格子，可一次標上多個×。', b2k: '遵守數字和燈的規則，照亮展廳', b2ok: '漂亮！',
    tk: '從發光處開始思考，照亮展廳', ok: '解開了！', finB: '規則就這些。從第1關開始放燈吧。' },
  ko: { intro: '등불 갤러리란', origin: '일본(논리 퍼즐)', players: '1명', time: '한 문제 1〜10분',
    hist: '방을 등불로 밝혀 나가는 논리 퍼즐은 일본의 퍼즐 잡지에서 태어나 ‘미술관’이라는 이름으로 사랑받아 왔습니다. 답은 언제나 하나이고, 운이 아닌 추리만으로 풀립니다.',
    win: '바닥 칸을 모두 밝히면 클리어. 등불은 상하좌우로 곧게, 벽에 부딪힐 때까지 빛을 보냅니다. 등불끼리 서로 비추면 안 됩니다. 숫자 벽 주변(상하좌우)에는 딱 그 수만큼 등불을 놓습니다.',
    cult: '밤의 미술관에서는 지킴이가 등불을 들고 전시실을 순찰합니다. 모든 그림에 빛이 닿도록 등불을 놓아 미술관을 따뜻하게 깨워 보세요.',
    b1t: '등불 놓기', b1b: '칸을 <b>탭</b>하면 <b>등불</b>, 한 번 더 하면 ×(등불을 놓지 않는 표시), 또 한 번 하면 비워집니다. 등불은 <b>상하좌우로 곧게</b>, 벽에 부딪힐 때까지 비춥니다. <b>바닥을 모두 밝혀 보세요</b>.', b1k: '바닥 칸을 모두 밝히자', b1ok: '환해졌어요!',
    b2t: '등불끼리는 비추지 않기', b2b: '등불 빛 속에는 다른 등불을 놓을 수 없습니다. <b>숫자 벽</b> 주변 4칸에는 딱 그 수만큼 등불. 칸을 <b>드래그</b>하면 ×를 한꺼번에 표시할 수 있어요.', b2k: '숫자와 등불 규칙을 지키며 밝히자', b2ok: '훌륭해요!',
    tk: '빛나는 곳부터 생각해 전시실을 밝히자', ok: '풀었어요!', finB: '규칙은 여기까지. 스테이지 1부터 등불을 놓아 봅시다.' },
  es: { intro: '¿Qué es Galería de faroles?', origin: 'Japón (lógica)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'El puzle lógico de iluminar una sala con faroles nació en las revistas de pasatiempos japonesas, donde se le conoce como «Bijutsukan», la galería de arte. Siempre tiene una sola solución, que se alcanza solo razonando, sin suerte.',
    win: 'Ilumina todas las casillas del suelo. Un farol alumbra en línea recta arriba, abajo, a la izquierda y a la derecha hasta chocar con un muro. Ningún farol puede alumbrar a otro, y un muro con número tiene exactamente esa cantidad de faroles en sus cuatro lados.',
    cult: 'De noche, el guardián de la galería recorre las salas con un farol en la mano. Coloca los faroles para que cada cuadro quede iluminado y despierta la galería con una luz cálida.',
    b1t: 'Poner un farol', b1b: '<b>Toca</b> una casilla para poner un <b>farol</b>, otra vez para × (aquí no hay farol) y otra más para vaciarla. Un farol alumbra <b>en línea recta arriba, abajo, a la izquierda y a la derecha</b> hasta chocar con un muro. <b>Ilumina todo el suelo.</b>', b1k: 'Ilumina todas las casillas del suelo', b1ok: '¡Todo iluminado!',
    b2t: 'Los faroles no se iluminan entre sí', b2b: 'Ningún farol puede estar en la luz de otro. Un <b>muro con número</b> tiene exactamente esa cantidad de faroles en sus cuatro lados. <b>Arrastra</b> sobre casillas para marcar muchas × a la vez.', b2k: 'Respeta los números e ilumina la sala', b2ok: '¡Muy bien!',
    tk: 'Empieza por lo que brilla e ilumina la sala', ok: '¡Resuelto!', finB: 'Esas son las reglas. Empieza por la fase 1 y pon tus primeros faroles.' },
  fr: { intro: 'Galerie aux lanternes, c’est quoi ?', origin: 'Japon (logique)', players: '1 joueur', time: '1 à 10 min par défi',
    hist: 'Le casse-tête qui consiste à éclairer une salle avec des lanternes est né dans les magazines de jeux japonais, où on l’appelle « Bijutsukan », le musée d’art. Il a toujours une seule solution, trouvée par le seul raisonnement, sans hasard.',
    win: 'Éclairez toutes les cases du sol. Une lanterne éclaire tout droit vers le haut, le bas, la gauche et la droite jusqu’à un mur. Aucune lanterne ne peut en éclairer une autre, et un mur numéroté a exactement ce nombre de lanternes sur ses quatre côtés.',
    cult: 'La nuit, le gardien du musée parcourt les salles, une lanterne à la main. Placez les lanternes pour que chaque tableau soit dans la lumière, et réveillez la galerie d’une lueur chaleureuse.',
    b1t: 'Poser une lanterne', b1b: '<b>Touchez</b> une case pour une <b>lanterne</b>, encore pour un × (pas de lanterne ici), encore pour l’effacer. Une lanterne éclaire <b>tout droit en haut, en bas, à gauche et à droite</b> jusqu’à un mur. <b>Éclairez tout le sol.</b>', b1k: 'Éclairez toutes les cases du sol', b1ok: 'Tout est éclairé !',
    b2t: 'Les lanternes ne s’éclairent jamais', b2b: 'Aucune lanterne ne peut se trouver dans la lumière d’une autre. Un <b>mur numéroté</b> a exactement ce nombre de lanternes sur ses quatre côtés. <b>Glissez</b> sur des cases pour poser plusieurs × d’un coup.', b2k: 'Respectez les nombres et éclairez la salle', b2ok: 'Bravo !',
    tk: 'Partez de ce qui brille et éclairez la salle', ok: 'Résolu !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et posez vos premières lanternes.' },
  pt: { intro: 'O que é Galeria de lampiões?', origin: 'Japão (lógica)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'O quebra-cabeça lógico de iluminar uma sala com lampiões nasceu nas revistas de passatempos japonesas, onde é conhecido como “Bijutsukan”, a galeria de arte. Sempre há uma só solução, alcançada apenas pelo raciocínio, sem sorte.',
    win: 'Ilumine todas as casas do piso. Um lampião brilha em linha reta para cima, para baixo, para a esquerda e para a direita até bater numa parede. Nenhum lampião pode iluminar outro, e uma parede numerada tem exatamente esse número de lampiões nos seus quatro lados.',
    cult: 'À noite, o guarda da galeria percorre as salas com um lampião na mão. Ponha os lampiões para que cada quadro fique na luz e desperte a galeria com uma luz acolhedora.',
    b1t: 'Pôr um lampião', b1b: '<b>Toque</b> numa casa para um <b>lampião</b>, de novo para × (sem lampião aqui), mais uma vez para limpar. Um lampião brilha <b>em linha reta para cima, para baixo, para a esquerda e para a direita</b> até bater numa parede. <b>Ilumine todo o piso.</b>', b1k: 'Ilumine todas as casas do piso', b1ok: 'Tudo iluminado!',
    b2t: 'Lampiões nunca se iluminam', b2b: 'Nenhum lampião pode ficar na luz de outro. Uma <b>parede numerada</b> tem exatamente esse número de lampiões nos quatro lados. <b>Arraste</b> sobre as casas para marcar vários × de uma vez.', b2k: 'Respeite os números e ilumine a sala', b2ok: 'Muito bem!',
    tk: 'Comece pelo que brilha e ilumine a sala', ok: 'Resolvido!', finB: 'Essas são as regras. Comece pela fase 1 e ponha seus primeiros lampiões.' },
  de: { intro: 'Was ist Laternengalerie?', origin: 'Japan (Logikrätsel)', players: '1 Person', time: '1–10 Min. pro Rätsel',
    hist: 'Das Logikrätsel, einen Raum mit Laternen zu beleuchten, entstand in japanischen Rätselzeitschriften, wo es als „Bijutsukan“ bekannt ist, die Kunstgalerie. Es gibt immer genau eine Lösung, die man allein durch Nachdenken findet, ganz ohne Glück.',
    win: 'Beleuchte jedes Bodenfeld. Eine Laterne scheint geradeaus nach oben, unten, links und rechts, bis sie auf eine Wand trifft. Keine Laterne darf eine andere beleuchten, und eine Zahlenwand hat genau so viele Laternen an ihren vier Seiten.',
    cult: 'Nachts geht der Wächter der Galerie mit einer Laterne durch die Säle. Setze die Laternen so, dass jedes Gemälde im Licht steht, und wecke die Galerie mit warmem Schein.',
    b1t: 'Laterne setzen', b1b: '<b>Tippe</b> ein Feld an für eine <b>Laterne</b>, nochmal für × (hier keine Laterne), noch einmal zum Leeren. Eine Laterne scheint <b>geradeaus nach oben, unten, links und rechts</b>, bis sie auf eine Wand trifft. <b>Beleuchte den ganzen Boden.</b>', b1k: 'Beleuchte jedes Bodenfeld', b1ok: 'Alles hell!',
    b2t: 'Laternen beleuchten sich nie', b2b: 'Keine Laterne darf im Licht einer anderen stehen. Eine <b>Zahlenwand</b> hat genau so viele Laternen an ihren vier Seiten. <b>Ziehe</b> über Felder, um viele × auf einmal zu setzen.', b2k: 'Halte dich an die Zahlen und beleuchte den Saal', b2ok: 'Sehr gut!',
    tk: 'Beginne beim Leuchten und beleuchte den Saal', ok: 'Gelöst!', finB: 'Das sind alle Regeln. Beginne mit Stufe 1 und setze deine ersten Laternen.' },
  ru: { intro: 'Что такое «Галерея фонарей»', origin: 'Япония (логическая головоломка)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Логическая головоломка, где комнату освещают фонарями, родилась в японских журналах головоломок; там её знают как «Бидзюцукан» — «художественная галерея». У неё всегда ровно одно решение, и найти его можно только рассуждая, без всякой удачи.',
    win: 'Осветите все клетки пола. Фонарь светит по прямой вверх, вниз, влево и вправо, пока не упрётся в стену. Фонари не должны освещать друг друга, а у стены с числом на четырёх сторонах ровно столько фонарей.',
    cult: 'Ночью смотритель галереи обходит залы с фонарём в руке. Расставьте фонари так, чтобы свет падал на каждую картину, и тепло разбудите галерею.',
    b1t: 'Поставьте фонарь', b1b: '<b>Коснитесь</b> клетки — появится <b>фонарь</b>, ещё раз — × (здесь фонаря нет), ещё раз — клетка очистится. Фонарь светит <b>по прямой вверх, вниз, влево и вправо</b>, пока не упрётся в стену. <b>Осветите весь пол.</b>', b1k: 'Осветите все клетки пола', b1ok: 'Всё освещено!',
    b2t: 'Фонари не освещают друг друга', b2b: 'Фонарь нельзя ставить в свет другого фонаря. У <b>стены с числом</b> на четырёх сторонах ровно столько фонарей. <b>Проведите</b> по клеткам, чтобы поставить много × сразу.', b2k: 'Соблюдайте числа и осветите зал', b2ok: 'Отлично!',
    tk: 'Начните с подсвеченного места и осветите зал', ok: 'Решено!', finB: 'Вот и все правила. Начните с этапа 1 и поставьте первые фонари.' },
  tr: { intro: 'Fener Galerisi nedir?', origin: 'Japonya (mantık bulmacası)', players: '1 kişi', time: 'Bulmaca başına 1–10 dk',
    hist: 'Bir odayı fenerlerle aydınlatma mantık bulmacası Japon bulmaca dergilerinde doğdu ve orada “Bijutsukan”, yani sanat galerisi adıyla bilinir. Her zaman tek bir çözümü vardır; şansa değil, yalnızca akla dayanır.',
    win: 'Tüm zemin karelerini aydınlat. Fener bir duvara çarpana kadar yukarı, aşağı, sola ve sağa dümdüz ışık verir. Hiçbir fener başka bir feneri aydınlatamaz; sayılı duvarın dört yanında tam o sayıda fener olur.',
    cult: 'Gece, galerinin bekçisi elinde fenerle salonları dolaşır. Her tablo ışık alsın diye fenerleri yerleştir ve galeriyi sıcacık uyandır.',
    b1t: 'Fener koy', b1b: 'Bir kareye <b>dokun</b>: <b>fener</b>, tekrar: × (burada fener yok), bir daha: boşalır. Fener bir duvara çarpana kadar <b>yukarı, aşağı, sola ve sağa dümdüz</b> ışık verir. <b>Tüm zemini aydınlat.</b>', b1k: 'Tüm zemin karelerini aydınlat', b1ok: 'Her yer aydınlık!',
    b2t: 'Fenerler birbirini aydınlatmaz', b2b: 'Hiçbir fener başka bir fenerin ışığında duramaz. <b>Sayılı duvarın</b> dört yanında tam o sayıda fener olur. Birçok × koymak için karelerin üzerinde <b>sürükle</b>.', b2k: 'Sayılara uy ve salonu aydınlat', b2ok: 'Harika!',
    tk: 'Parlayan yerden başla ve salonu aydınlat', ok: 'Çözüldü!', finB: 'Kurallar bu kadar. 1. bölümden başla ve ilk fenerlerini koy.' },
  id: { intro: 'Apa itu Galeri Lentera?', origin: 'Jepang (teka-teki logika)', players: '1 orang', time: '1–10 menit per soal',
    hist: 'Teka-teki logika menerangi ruangan dengan lentera lahir di majalah teka-teki Jepang, dan di sana dikenal sebagai “Bijutsukan”, galeri seni. Jawabannya selalu tepat satu, dicapai hanya dengan nalar, tanpa keberuntungan.',
    win: 'Terangi semua kotak lantai. Lentera bersinar lurus ke atas, bawah, kiri, dan kanan sampai menabrak dinding. Lentera tidak boleh saling menerangi, dan dinding berangka punya tepat sebanyak angkanya lentera di keempat sisinya.',
    cult: 'Di malam hari, penjaga galeri berkeliling ruang dengan lentera di tangan. Taruh lentera agar setiap lukisan terkena cahaya, dan bangunkan galeri dengan hangat.',
    b1t: 'Taruh lentera', b1b: '<b>Ketuk</b> kotak untuk <b>lentera</b>, lagi untuk × (tidak ada lentera), sekali lagi untuk mengosongkan. Lentera bersinar <b>lurus ke atas, bawah, kiri, dan kanan</b> sampai menabrak dinding. <b>Terangi seluruh lantai.</b>', b1k: 'Terangi semua kotak lantai', b1ok: 'Semua terang!',
    b2t: 'Lentera tak saling menerangi', b2b: 'Lentera tidak boleh berada dalam cahaya lentera lain. <b>Dinding berangka</b> punya tepat sebanyak angkanya lentera di keempat sisinya. <b>Seret</b> melintasi kotak untuk menandai banyak × sekaligus.', b2k: 'Patuhi angka dan terangi ruangan', b2ok: 'Hebat!',
    tk: 'Mulai dari yang bersinar dan terangi ruangan', ok: 'Terpecahkan!', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan taruh lentera pertamamu.' },
  hi: { intro: 'लालटेन गैलरी क्या है', origin: 'जापान (तर्क पहेली)', players: '1 खिलाड़ी', time: 'हर पहेली 1–10 मिनट',
    hist: 'लालटेनों से कमरा रोशन करने वाली यह तर्क पहेली जापान की पहेली पत्रिकाओं में जन्मी, जहाँ इसे “बिजुत्सुकान” यानी कला गैलरी के नाम से जाना जाता है। इसका हल हमेशा एक ही होता है, जो किस्मत से नहीं, सिर्फ़ तर्क से मिलता है।',
    win: 'फ़र्श का हर खाना रोशन करें। लालटेन ऊपर, नीचे, बाएँ और दाएँ सीधी रोशनी देती है, जब तक दीवार न आ जाए। कोई लालटेन दूसरी को रोशन नहीं कर सकती, और अंक वाली दीवार के चारों बगल ठीक उतनी लालटेनें होती हैं।',
    cult: 'रात में गैलरी का रखवाला हाथ में लालटेन लिए कक्षों में घूमता है। लालटेनें ऐसे रखें कि हर चित्र रोशनी में हो, और गैलरी को गर्माहट से जगाएँ।',
    b1t: 'लालटेन रखें', b1b: 'खाने पर <b>टैप</b> करें तो <b>लालटेन</b>, फिर से तो × (यहाँ लालटेन नहीं), एक बार और तो खाली। लालटेन दीवार आने तक <b>ऊपर, नीचे, बाएँ और दाएँ सीधी</b> रोशनी देती है। <b>पूरा फ़र्श रोशन करें।</b>', b1k: 'फ़र्श का हर खाना रोशन करें', b1ok: 'सब रोशन!',
    b2t: 'लालटेनें एक-दूसरे को रोशन नहीं करतीं', b2b: 'कोई लालटेन दूसरी लालटेन की रोशनी में नहीं रखी जा सकती। <b>अंक वाली दीवार</b> के चारों बगल ठीक उतनी लालटेनें होती हैं। एक साथ कई × लगाने के लिए खानों पर <b>खींचें</b>।', b2k: 'अंकों का ध्यान रखते हुए कक्ष रोशन करें', b2ok: 'बहुत बढ़िया!',
    tk: 'चमकती जगह से शुरू करें और कक्ष रोशन करें', ok: 'हल हो गया!', finB: 'नियम बस इतने ही हैं। चरण 1 से शुरू करें और अपनी पहली लालटेनें रखें।' },
  ar: { intro: 'ما «معرض الفوانيس»؟', origin: 'اليابان (لغز منطقي)', players: 'لاعب واحد', time: '1–10 دقائق لكل لغز',
    hist: 'وُلد لغز إضاءة الغرفة بالفوانيس في مجلات الألغاز اليابانية، حيث يُعرف باسم «بيجوتسوكان» أي معرض الفن. له دائمًا حل واحد فقط، يُبلغ بالتفكير وحده دون حظ.',
    win: 'أضئ كل مربعات الأرضية. يضيء الفانوس في خط مستقيم إلى الأعلى والأسفل واليسار واليمين حتى يصطدم بجدار. لا يجوز أن يضيء فانوس فانوسًا آخر، وللجدار المرقّم على جوانبه الأربعة عدد من الفوانيس يساوي رقمه تمامًا.',
    cult: 'في الليل يجول حارس المعرض في القاعات وفي يده فانوس. ضع الفوانيس بحيث يصل الضوء إلى كل لوحة، وأيقظ المعرض بدفء.',
    b1t: 'ضع فانوسًا', b1b: '<b>المس</b> مربعًا ليظهر <b>فانوس</b>، ومرة أخرى ليظهر × (لا فانوس هنا)، ومرة ثالثة ليفرغ. يضيء الفانوس <b>في خط مستقيم إلى الأعلى والأسفل واليسار واليمين</b> حتى يصطدم بجدار. <b>أضئ الأرضية كلها.</b>', b1k: 'أضئ كل مربعات الأرضية', b1ok: 'أُضيء كل شيء!',
    b2t: 'الفوانيس لا يضيء بعضها بعضًا', b2b: 'لا يجوز أن يقف فانوس في ضوء فانوس آخر. <b>الجدار المرقّم</b> له على جوانبه الأربعة عدد من الفوانيس يساوي رقمه تمامًا. <b>اسحب</b> على المربعات لوضع عدة × دفعة واحدة.', b2k: 'التزم بالأرقام وأضئ القاعة', b2ok: 'أحسنت!',
    tk: 'ابدأ من المكان المضيء وأضئ القاعة', ok: 'تم الحل!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وضع فوانيسك الأولى.' },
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
  b1: { n: 4, b: '.1.....3x.....1.' },
  b2: { n: 5, b: '.0.x......2x.0x......x.x.' },
  f: { n: 5, b: '2......x..2...3..1......x' },
  n: { n: 5, b: '1..xx...01.....xx...x0..0' },
  l: { n: 6, b: '..2x.2x..x......x12x......x..1x.xx..' },
  c: { n: 6, b: '..1.......3.x.xxx..xx1.x.1.......1..' },
  t: { n: 6, b: 'x....x.2.........11.........3.0....x' },
  hero: { n: 6, b: '0..x..........1..31..1..........x..x' },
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
const STORE = 'aicoding-gallery-rules';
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
const SCN = ['oak', 'walnut', 'marble', 'oak', 'walnut', 'marble', 'rose', 'night', 'oak'];
const unitCells = (Pz, c) => c.u >= 0 && Pz.units[c.u] ? Pz.units[c.u].cells : [];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'oak', sound: SND, haptics: () => !demoOn && A.DB.vib, starFirst: () => !!A.DB.sf, autoX: () => A.DB.ax !== false,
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
   ghost fingertip. Before the page's own technique, the cells it is read from glow and its mark shows as a golden ghost. */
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
    if (b.state.m[c.i] === c.v || (c.v === 1 && c.why === 'lit')) continue;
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
// the intro's and the finish's picture: a small gallery whose lamps set themselves down (silent), light the floor and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), L = HE.solveLogic(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'rose' : 'oak', sound: null, autoX: () => true, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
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
window.GalleryRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
