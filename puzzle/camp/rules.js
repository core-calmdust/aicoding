/* もりのキャンプ場 — the rules course: what the game is, how to pitch a tent, no neighbours, then the five techniques of the levels
   (うめる・ならび・となり・ペア・もしも), each SHOWN first on the real board (the marks go down in the order a person reads them, a ghost
   fingertip taps each tent, the line or tree a step is read from glows), then handed over: solve it.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-camp-rules'. */
(function () {
'use strict';
const A = window.CampApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'もりのキャンプ場とは', origin: '1980年代末・オランダ（論理パズル）', players: '1人', time: '1問 1〜10分',
    hist: '木のとなりにテントを張っていく論理パズルは、1980年代の終わりにオランダのパズル誌から広まったとされ、いまは世界中のパズル誌やアプリで遊ばれています。答えはいつもひとつに決まり、運ではなく推理だけで解けます。',
    win: 'どの木のとなり（上下左右）にもテントを1つずつ張り、木とテントを1対1で組みます。行と列の横の数字は、その行・列のテントの数。テントどうしは、ななめも含めてとなり合えません。',
    cult: '森の中でテントを張り、たき火を囲んで夜を過ごすキャンプは、世界中で愛されてきた遊びです。木かげを選んでテントを並べ、みんなが気持ちよく眠れるキャンプ場をつくりましょう。',
    b1t: 'テントを張る', b1b: 'マスを<b>タップ</b>すると ×（テントがない印）、もう一度で <b>テント</b>、もう一度で空に戻ります。長押しならすぐにテント。<b>どの木のとなりにもテントを1つ</b>。横と上の数字はその行・列のテントの数です。', b1k: '木のとなりにテントを1つずつ', b1ok: '張れました！',
    b2t: 'となりは禁止', b2b: 'テントのまわり8マス（ななめも）には、ほかのテントを張れません。入らないマスは<b>なぞると×</b>をまとめて付けられます。', b2k: 'となり合わないようにテントを張ろう', b2ok: 'お見事！',
    tk: '光ったところから考えて、テントをすべて張ろう', ok: '解けました！', finB: 'ルールはここまで。まずはステージ1から、テントを張ってみましょう。' },
  en: { intro: 'What is Forest Campsite?', origin: 'Late 1980s · Netherlands (logic puzzle)', players: '1 player', time: '1–10 min a puzzle',
    hist: 'The puzzle of pitching tents beside trees is said to have spread from Dutch puzzle magazines at the end of the 1980s; today it is played in puzzle magazines and apps all over the world. There is always exactly one answer, reached by reasoning alone — no luck.',
    win: 'Pitch one tent beside every tree (up, down, left or right of it), so trees and tents pair off one to one. The numbers by the rows and columns say how many tents each line takes. Tents never touch, not even at a corner.',
    cult: 'Pitching a tent in the woods and spending the night round a campfire is a pastime loved all over the world. Choose the shade of the trees, set out the tents, and make a campsite where everyone sleeps well.',
    b1t: 'Pitch a tent', b1b: '<b>Tap</b> a square for × (no tent here), again for a <b>tent</b>, once more to clear it. A long press pitches a tent at once. <b>One tent beside every tree.</b> The numbers on the left and top are the tents in that row and column.', b1k: 'One tent beside each tree', b1ok: 'Pitched!',
    b2t: 'No neighbours', b2b: 'No other tent may stand in the 8 squares around a tent, corners included. <b>Drag</b> across squares to mark many × at once.', b2k: 'Pitch the tents so none touch', b2ok: 'Well done!',
    tk: 'Start from the glow and pitch all the tents', ok: 'Solved!', finB: 'That’s all the rules. Start with stage 1 and pitch your first tents.' },
  zh: { intro: '什么是森林露营地', origin: '1980年代末・荷兰（逻辑谜题）', players: '1人', time: '每题1〜10分钟',
    hist: '在树旁搭帐篷的逻辑谜题，据说在1980年代末从荷兰的谜题杂志流传开来，如今在世界各地的谜题杂志和应用里都能玩到。答案总是唯一的，只靠推理、不靠运气。',
    win: '在每棵树旁边（上下左右）各搭一顶帐篷，树和帐篷一对一配对。行和列旁边的数字是这一行、这一列的帐篷数。帐篷之间不能相邻，斜角也不行。',
    cult: '在森林里搭起帐篷、围着篝火过夜的露营，是世界各地都喜爱的活动。挑好树荫，摆好帐篷，打造一个大家都能睡得香的营地吧。',
    b1t: '搭帐篷', b1b: '<b>轻触</b>格子变成 ×（没有帐篷的标记），再点一次变成<b>帐篷</b>，再点一次清空。长按可直接搭帐篷。<b>每棵树旁边各一顶帐篷</b>。左边和上边的数字是该行、该列的帐篷数。', b1k: '每棵树旁边各一顶帐篷', b1ok: '搭好了！',
    b2t: '不能相邻', b2b: '帐篷周围的8格（含斜角）不能再搭帐篷。<b>拖动</b>划过格子，可一次标上多个×。', b2k: '让帐篷互不相邻', b2ok: '漂亮！',
    tk: '从发光处开始思考，搭好所有帐篷', ok: '解开了！', finB: '规则就这些。从第1关开始搭帐篷吧。' },
  'zh-TW': { intro: '什麼是森林露營地', origin: '1980年代末・荷蘭（邏輯謎題）', players: '1人', time: '每題1〜10分鐘',
    hist: '在樹旁搭帳篷的邏輯謎題，據說在1980年代末從荷蘭的謎題雜誌流傳開來，如今在世界各地的謎題雜誌和應用程式裡都能玩到。答案總是唯一的，只靠推理、不靠運氣。',
    win: '在每棵樹旁邊（上下左右）各搭一頂帳篷，樹和帳篷一對一配對。列和行旁邊的數字是這一列、這一行的帳篷數。帳篷之間不能相鄰，斜角也不行。',
    cult: '在森林裡搭起帳篷、圍著篝火過夜的露營，是世界各地都喜愛的活動。挑好樹蔭，擺好帳篷，打造一個大家都能睡得香的營地吧。',
    b1t: '搭帳篷', b1b: '<b>輕觸</b>格子變成 ×（沒有帳篷的標記），再點一次變成<b>帳篷</b>，再點一次清空。長按可直接搭帳篷。<b>每棵樹旁邊各一頂帳篷</b>。左邊和上邊的數字是該列、該行的帳篷數。', b1k: '每棵樹旁邊各一頂帳篷', b1ok: '搭好了！',
    b2t: '不能相鄰', b2b: '帳篷周圍的8格（含斜角）不能再搭帳篷。<b>拖曳</b>劃過格子，可一次標上多個×。', b2k: '讓帳篷互不相鄰', b2ok: '漂亮！',
    tk: '從發光處開始思考，搭好所有帳篷', ok: '解開了！', finB: '規則就這些。從第1關開始搭帳篷吧。' },
  ko: { intro: '숲속 캠핑장이란', origin: '1980년대 말・네덜란드(논리 퍼즐)', players: '1인', time: '한 문제 1~10분',
    hist: '나무 옆에 텐트를 치는 논리 퍼즐은 1980년대 말 네덜란드의 퍼즐 잡지에서 퍼졌다고 하며, 지금은 전 세계의 퍼즐 잡지와 앱에서 즐기고 있어요. 답은 늘 하나로 정해지고, 운이 아니라 추리만으로 풀 수 있어요.',
    win: '모든 나무 옆(상하좌우)에 텐트를 하나씩 쳐서 나무와 텐트를 1대1로 짝지어요. 행과 열 옆의 숫자는 그 행·열의 텐트 수. 텐트끼리는 대각선을 포함해 붙을 수 없어요.',
    cult: '숲에 텐트를 치고 모닥불을 둘러싸고 밤을 보내는 캠핑은 전 세계에서 사랑받아 온 놀이예요. 나무 그늘을 골라 텐트를 놓고, 모두가 푹 잘 수 있는 캠핑장을 만들어 봐요.',
    b1t: '텐트 치기', b1b: '칸을 <b>탭</b>하면 ×(텐트가 없다는 표시), 한 번 더 <b>텐트</b>, 한 번 더 누르면 비워져요. 길게 누르면 바로 텐트. <b>모든 나무 옆에 텐트를 하나씩</b>. 왼쪽과 위의 숫자는 그 행·열의 텐트 수예요.', b1k: '나무 옆에 텐트를 하나씩', b1ok: '쳤어요!',
    b2t: '이웃 금지', b2b: '텐트 주변 8칸(대각선 포함)에는 다른 텐트를 칠 수 없어요. 칸을 <b>드래그</b>하면 ×를 한꺼번에 표시할 수 있어요.', b2k: '붙지 않게 텐트를 치자', b2ok: '훌륭해요!',
    tk: '빛나는 곳부터 생각해서 텐트를 모두 치자', ok: '풀었어요!', finB: '규칙은 여기까지. 스테이지 1부터 텐트를 쳐 봐요.' },
  es: { intro: '¿Qué es Campamento del bosque?', origin: 'Finales de los 80 · Países Bajos (lógica)', players: '1 jugador', time: '1–10 min por reto',
    hist: 'El rompecabezas de montar tiendas junto a los árboles se difundió, según se cuenta, desde revistas de pasatiempos neerlandesas a finales de los años 80; hoy se juega en revistas y apps de todo el mundo. Siempre tiene una sola solución, a la que se llega solo razonando, sin suerte.',
    win: 'Monta una tienda junto a cada árbol (arriba, abajo o a un lado) para que árboles y tiendas formen parejas una a una. Los números de filas y columnas dicen cuántas tiendas lleva cada línea. Las tiendas nunca se tocan, ni en diagonal.',
    cult: 'Montar una tienda en el bosque y pasar la noche junto a la fogata es una afición querida en todo el mundo. Elige la sombra de los árboles, coloca las tiendas y crea un campamento donde todos duerman a gusto.',
    b1t: 'Monta una tienda', b1b: '<b>Toca</b> una casilla para × (aquí no hay tienda), otra vez para una <b>tienda</b>, una más para vaciarla. Una pulsación larga pone la tienda directamente. <b>Una tienda junto a cada árbol.</b> Los números de la izquierda y de arriba son las tiendas de esa fila y columna.', b1k: 'Una tienda junto a cada árbol', b1ok: '¡Montada!',
    b2t: 'Sin vecinos', b2b: 'En las 8 casillas alrededor de una tienda (diagonales incluidas) no cabe otra. <b>Arrastra</b> sobre las casillas para marcar muchas × a la vez.', b2k: 'Monta las tiendas sin que se toquen', b2ok: '¡Muy bien!',
    tk: 'Empieza por lo que brilla y monta todas las tiendas', ok: '¡Resuelto!', finB: 'Esas son las reglas. Empieza por la fase 1 y monta tus primeras tiendas.' },
  fr: { intro: 'Qu’est-ce que Camping de la forêt ?', origin: 'Fin des années 1980 · Pays-Bas (logique)', players: '1 joueur', time: '1–10 min par défi',
    hist: 'Le casse-tête où l’on plante des tentes à côté des arbres se serait répandu depuis les revues de jeux néerlandaises à la fin des années 1980 ; on y joue aujourd’hui dans les revues et les applis du monde entier. Il a toujours une seule solution, trouvée par le seul raisonnement, sans hasard.',
    win: 'Plantez une tente à côté de chaque arbre (en haut, en bas ou sur un côté), pour que arbres et tentes forment des paires, un pour un. Les nombres des lignes et colonnes disent combien de tentes chacune prend. Les tentes ne se touchent jamais, pas même en diagonale.',
    cult: 'Planter sa tente dans les bois et passer la nuit autour d’un feu de camp, c’est un loisir aimé partout dans le monde. Choisissez l’ombre des arbres, installez les tentes, et faites un camping où chacun dort bien.',
    b1t: 'Planter une tente', b1b: '<b>Touchez</b> une case pour un × (pas de tente ici), encore pour une <b>tente</b>, une fois de plus pour la vider. Un appui long plante la tente directement. <b>Une tente à côté de chaque arbre.</b> Les nombres à gauche et en haut sont les tentes de la ligne et de la colonne.', b1k: 'Une tente à côté de chaque arbre', b1ok: 'Plantée !',
    b2t: 'Pas de voisins', b2b: 'Aucune autre tente dans les 8 cases autour d’une tente, diagonales comprises. <b>Glissez</b> sur les cases pour poser plusieurs × d’un coup.', b2k: 'Plantez les tentes sans qu’elles se touchent', b2ok: 'Bravo !',
    tk: 'Partez de ce qui brille et plantez toutes les tentes', ok: 'Résolu !', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et plantez vos premières tentes.' },
  pt: { intro: 'O que é Acampamento da floresta?', origin: 'Fim dos anos 80 · Países Baixos (lógica)', players: '1 jogador', time: '1–10 min por desafio',
    hist: 'O quebra-cabeça de montar barracas ao lado das árvores teria se espalhado a partir de revistas de passatempos holandesas no fim dos anos 80; hoje é jogado em revistas e apps do mundo todo. Sempre tem uma única resposta, alcançada só pelo raciocínio, sem sorte.',
    win: 'Monte uma barraca ao lado de cada árvore (em cima, embaixo ou dos lados), para que árvores e barracas formem pares, uma a uma. Os números das linhas e colunas dizem quantas barracas cada uma leva. As barracas nunca se tocam, nem na diagonal.',
    cult: 'Montar a barraca na mata e passar a noite em volta da fogueira é um passatempo amado no mundo todo. Escolha a sombra das árvores, arme as barracas e faça um acampamento onde todos durmam bem.',
    b1t: 'Monte uma barraca', b1b: '<b>Toque</b> numa casa para × (sem barraca aqui), de novo para uma <b>barraca</b>, mais uma vez para limpar. Um toque longo monta a barraca direto. <b>Uma barraca ao lado de cada árvore.</b> Os números à esquerda e em cima são as barracas daquela linha e coluna.', b1k: 'Uma barraca ao lado de cada árvore', b1ok: 'Montada!',
    b2t: 'Sem vizinhos', b2b: 'Nenhuma outra barraca nas 8 casas em volta de uma barraca, diagonais incluídas. <b>Arraste</b> pelas casas para marcar vários × de uma vez.', b2k: 'Monte as barracas sem que se toquem', b2ok: 'Muito bem!',
    tk: 'Comece pelo que brilha e monte todas as barracas', ok: 'Resolvido!', finB: 'Essas são as regras. Comece pela fase 1 e monte suas primeiras barracas.' },
  de: { intro: 'Was ist Waldcampingplatz?', origin: 'Ende der 1980er · Niederlande (Logikrätsel)', players: '1 Spieler', time: '1–10 Min. pro Rätsel',
    hist: 'Das Rätsel, Zelte neben Bäume zu stellen, soll sich Ende der 1980er-Jahre aus niederländischen Rätselheften verbreitet haben; heute wird es in Rätselheften und Apps weltweit gespielt. Es gibt immer genau eine Lösung, nur durch Nachdenken zu finden — ohne Glück.',
    win: 'Stell neben jeden Baum (oben, unten, links oder rechts) ein Zelt, sodass Bäume und Zelte Paare bilden, eins zu eins. Die Zahlen an Reihen und Spalten sagen, wie viele Zelte darin stehen. Zelte berühren sich nie, auch nicht diagonal.',
    cult: 'Im Wald ein Zelt aufzuschlagen und die Nacht am Lagerfeuer zu verbringen, ist überall auf der Welt beliebt. Such dir den Schatten der Bäume aus, stell die Zelte auf und richte einen Platz ein, auf dem alle gut schlafen.',
    b1t: 'Ein Zelt aufstellen', b1b: '<b>Tippe</b> ein Feld für ein × (hier kein Zelt), nochmal für ein <b>Zelt</b>, noch einmal zum Leeren. Langes Drücken stellt sofort ein Zelt. <b>Ein Zelt neben jedem Baum.</b> Die Zahlen links und oben sind die Zelte dieser Reihe und Spalte.', b1k: 'Neben jeden Baum ein Zelt', b1ok: 'Steht!',
    b2t: 'Keine Nachbarn', b2b: 'In den 8 Feldern um ein Zelt (auch diagonal) steht kein anderes Zelt. <b>Ziehe</b> über Felder, um viele × auf einmal zu setzen.', b2k: 'Stell die Zelte so, dass keine sich berühren', b2ok: 'Sehr gut!',
    tk: 'Fang beim Leuchten an und stell alle Zelte auf', ok: 'Gelöst!', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und stell deine ersten Zelte auf.' },
  ru: { intro: 'Что такое «Лесной кемпинг»?', origin: 'Конец 1980-х · Нидерланды (логика)', players: '1 игрок', time: '1–10 мин на задачу',
    hist: 'Головоломка, где палатки ставят рядом с деревьями, по преданию разошлась из нидерландских журналов головоломок в конце 1980-х; сегодня в неё играют в журналах и приложениях по всему миру. Ответ всегда один, и найти его можно только рассуждением — без удачи.',
    win: 'Поставьте по палатке рядом с каждым деревом (сверху, снизу или сбоку), чтобы деревья и палатки разбились на пары. Числа у рядов и столбцов говорят, сколько в них палаток. Палатки никогда не касаются, даже углами.',
    cult: 'Поставить палатку в лесу и провести ночь у костра — любимое занятие людей во всём мире. Выберите тень деревьев, расставьте палатки и устройте кемпинг, где всем спокойно спится.',
    b1t: 'Поставьте палатку', b1b: '<b>Коснитесь</b> клетки — будет × (здесь палатки нет), ещё раз — <b>палатка</b>, ещё раз — пусто. Долгое нажатие сразу ставит палатку. <b>По палатке рядом с каждым деревом.</b> Числа слева и сверху — палатки в этом ряду и столбце.', b1k: 'По палатке у каждого дерева', b1ok: 'Стоит!',
    b2t: 'Без соседей', b2b: 'В 8 клетках вокруг палатки (и по диагонали) другой палатки нет. <b>Проведите</b> по клеткам, чтобы поставить много × сразу.', b2k: 'Поставьте палатки так, чтобы не касались', b2ok: 'Отлично!',
    tk: 'Начните со светящегося и поставьте все палатки', ok: 'Решено!', finB: 'Это все правила. Начните с этапа 1 и поставьте первые палатки.' },
  tr: { intro: 'Orman Kampı nedir?', origin: '1980’lerin sonu · Hollanda (mantık bulmacası)', players: '1 oyuncu', time: 'Bulmaca başına 1–10 dk',
    hist: 'Ağaçların yanına çadır kurulan bu bulmacanın 1980’lerin sonunda Hollanda bulmaca dergilerinden yayıldığı söylenir; bugün dünyanın dört bir yanında dergilerde ve uygulamalarda oynanır. Cevabı her zaman tektir ve şansla değil, yalnızca akıl yürüterek bulunur.',
    win: 'Her ağacın yanına (üstüne, altına, sağına ya da soluna) bir çadır kur; ağaçlar ve çadırlar bire bir eşleşsin. Sıra ve sütunların yanındaki sayılar oradaki çadır sayısıdır. Çadırlar asla değmez, çapraz bile.',
    cult: 'Ormanda çadır kurup geceyi kamp ateşinin başında geçirmek, dünyanın her yerinde sevilen bir uğraştır. Ağaçların gölgesini seç, çadırları diz ve herkesin rahat uyuduğu bir kamp alanı kur.',
    b1t: 'Çadır kur', b1b: 'Bir kareye <b>dokun</b>: × (burada çadır yok), tekrar: <b>çadır</b>, bir kez daha: boş. Uzun basmak hemen çadır kurar. <b>Her ağacın yanına bir çadır.</b> Soldaki ve üstteki sayılar o sıra ve sütundaki çadırlardır.', b1k: 'Her ağacın yanına bir çadır', b1ok: 'Kuruldu!',
    b2t: 'Komşu yok', b2b: 'Bir çadırın çevresindeki 8 karede (çapraz dahil) başka çadır olmaz. Kareler üzerinde <b>sürükleyerek</b> çok sayıda × koy.', b2k: 'Çadırları birbirine değmeden kur', b2ok: 'Harika!',
    tk: 'Parlayan yerden başla ve tüm çadırları kur', ok: 'Çözüldü!', finB: 'Kurallar bu kadar. 1. bölümle başla ve ilk çadırlarını kur.' },
  id: { intro: 'Apa itu Perkemahan Hutan?', origin: 'Akhir 1980-an · Belanda (teka-teki logika)', players: '1 pemain', time: '1–10 menit per soal',
    hist: 'Teka-teki memasang tenda di sebelah pohon konon menyebar dari majalah teka-teki Belanda pada akhir 1980-an; kini dimainkan di majalah dan aplikasi di seluruh dunia. Jawabannya selalu tepat satu, dicapai hanya dengan nalar — bukan keberuntungan.',
    win: 'Pasang satu tenda di sebelah setiap pohon (atas, bawah, kiri, atau kanan), sehingga pohon dan tenda berpasangan satu-satu. Angka di samping baris dan kolom menunjukkan jumlah tendanya. Tenda tak pernah bersentuhan, bahkan di sudut.',
    cult: 'Memasang tenda di hutan dan bermalam mengelilingi api unggun adalah kegiatan yang dicintai di seluruh dunia. Pilih teduhnya pohon, susun tenda-tendanya, dan buat perkemahan tempat semua orang tidur nyenyak.',
    b1t: 'Pasang tenda', b1b: '<b>Ketuk</b> kotak untuk × (tak ada tenda di sini), lagi untuk <b>tenda</b>, sekali lagi untuk mengosongkan. Tekan lama langsung memasang tenda. <b>Satu tenda di sebelah setiap pohon.</b> Angka di kiri dan atas adalah tenda di baris dan kolom itu.', b1k: 'Satu tenda di sebelah tiap pohon', b1ok: 'Terpasang!',
    b2t: 'Tanpa tetangga', b2b: 'Tidak boleh ada tenda lain di 8 kotak sekitar tenda, termasuk diagonal. <b>Seret</b> di atas kotak untuk menandai banyak × sekaligus.', b2k: 'Pasang tenda tanpa bersentuhan', b2ok: 'Hebat!',
    tk: 'Mulai dari yang bersinar dan pasang semua tenda', ok: 'Terpecahkan!', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan pasang tenda pertamamu.' },
  hi: { intro: 'जंगल का कैंप क्या है?', origin: '1980 का अंत · नीदरलैंड (तर्क पहेली)', players: '1 खिलाड़ी', time: 'प्रति पहेली 1–10 मिनट',
    hist: 'पेड़ों के पास टेंट लगाने वाली यह पहेली कहा जाता है कि 1980 के दशक के अंत में डच पहेली पत्रिकाओं से फैली; आज दुनिया भर की पत्रिकाओं और ऐप्स में खेली जाती है। इसका हल हमेशा एक ही होता है, जो किस्मत से नहीं, सिर्फ़ तर्क से मिलता है।',
    win: 'हर पेड़ के पास (ऊपर, नीचे, बाएँ या दाएँ) एक टेंट लगाएँ, ताकि पेड़ और टेंट एक-एक की जोड़ी बनें। पंक्तियों और स्तंभों के पास की संख्याएँ बताती हैं कि उनमें कितने टेंट हैं। टेंट कभी नहीं छूते, तिरछे भी नहीं।',
    cult: 'जंगल में टेंट लगाकर अलाव के चारों ओर रात बिताना दुनिया भर में पसंद किया जाने वाला शौक है। पेड़ों की छाँव चुनें, टेंट सजाएँ, और ऐसा कैंप बनाएँ जहाँ सब चैन से सोएँ।',
    b1t: 'टेंट लगाएँ', b1b: 'किसी खाने पर <b>टैप</b> करें: × (यहाँ टेंट नहीं), फिर: <b>टेंट</b>, एक बार और: खाली। देर तक दबाने से सीधे टेंट लगता है। <b>हर पेड़ के पास एक टेंट।</b> बाएँ और ऊपर की संख्याएँ उस पंक्ति और स्तंभ के टेंट हैं।', b1k: 'हर पेड़ के पास एक टेंट', b1ok: 'लग गया!',
    b2t: 'पड़ोस मना', b2b: 'टेंट के आसपास के 8 खानों (तिरछे भी) में दूसरा टेंट नहीं लगता। खानों पर <b>खींचकर</b> एक साथ कई × लगाएँ।', b2k: 'टेंट ऐसे लगाएँ कि छुएँ नहीं', b2ok: 'शाबाश!',
    tk: 'चमकती जगह से सोचना शुरू करें और सारे टेंट लगाएँ', ok: 'हल हो गया!', finB: 'नियम इतने ही हैं। स्टेज 1 से शुरू करें और अपने पहले टेंट लगाएँ।' },
  ar: { intro: 'ما «مخيّم الغابة»؟', origin: 'أواخر الثمانينيات · هولندا (لغز منطقي)', players: 'لاعب واحد', time: '1–10 دقائق لكل لغز',
    hist: 'يُقال إن لغز نصب الخيام بجوار الأشجار انتشر من مجلات الألغاز الهولندية في أواخر الثمانينيات، ويُلعب اليوم في المجلات والتطبيقات حول العالم. له دائمًا حل واحد فقط تصل إليه بالاستنتاج وحده، بلا حظ.',
    win: 'انصب خيمة واحدة بجوار كل شجرة (فوقها أو تحتها أو على جانبها) لتتزاوج الأشجار والخيام واحدًا لواحد. الأرقام بجانب الصفوف والأعمدة تذكر عدد خيام كل منها. لا تتلامس الخيام أبدًا، ولا قطريًا.',
    cult: 'نصب خيمة في الغابة وقضاء الليل حول نار المخيّم هواية محبوبة في أنحاء العالم. اختر ظل الأشجار، ورتّب الخيام، واصنع مخيّمًا ينام فيه الجميع براحة.',
    b1t: 'انصب خيمة', b1b: '<b>المس</b> مربعًا ليظهر × (لا خيمة هنا)، ومرة أخرى لتظهر <b>خيمة</b>، ومرة ثالثة ليفرغ. الضغط المطوّل ينصب خيمة مباشرة. <b>خيمة واحدة بجوار كل شجرة.</b> الأرقام على اليسار وفي الأعلى هي خيام ذلك الصف والعمود.', b1k: 'خيمة بجوار كل شجرة', b1ok: 'نُصبت!',
    b2t: 'لا جيران', b2b: 'لا تُنصب خيمة أخرى في المربعات الثمانية حول أي خيمة، بما فيها القطرية. <b>اسحب</b> على المربعات لوضع عدة × دفعة واحدة.', b2k: 'انصب الخيام بحيث لا تتلامس', b2ok: 'أحسنت!',
    tk: 'ابدأ من المكان المضيء وانصب كل الخيام', ok: 'تم الحل!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وانصب خيامك الأولى.' },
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
  b1: { n: 4, b: '....T..T...T....', rc: '0111', cc: '1011' },
  b2: { n: 5, b: '.T.....T....T..T........T', rc: '11021', cc: '20111' },
  f: { n: 5, b: '......T.T......T...TT....', rc: '11111', cc: '12011' },
  n: { n: 5, b: '.....TTT...........T.T...', rc: '20201', cc: '21101' },
  l: { n: 6, b: '....T...T........T...T...T..T...T...', rc: '111121', cc: '102121' },
  c: { n: 6, b: '......TT..T..T.........TT..T........', rc: '121111', cc: '211111' },
  t: { n: 7, b: '.......T..TT......T..T.T...T.T.............T..T..', rc: '2121202', cc: '3022111' },
  hero: { n: 6, b: '...TT.......T.......T.TTT.........T.', rc: '211112', cc: '211112' },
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
const STORE = 'aicoding-camp-rules';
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
const SCN = ['meadow', 'meadow', 'summer', 'meadow', 'summer', 'autumn', 'dusk', 'snow', 'meadow'];
const unitCells = (Pz, c) => c.u >= 0 && Pz.units[c.u] ? Pz.units[c.u].cells : [];
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 110 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: SCN[page] || 'meadow', sound: SND, haptics: () => !demoOn && A.DB.vib, starFirst: () => !!A.DB.sf, autoX: () => A.DB.ax !== false,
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
// the intro's and the finish's picture: a small campsite whose tents pitch themselves (silent), light up and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero), L = HE.solveLogic(Pz);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'dusk' : 'meadow', sound: null, autoX: () => true, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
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
window.CampRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
