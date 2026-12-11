/* ゼロイチならべ — the rules course: what the game is, how to put a digit (tap: 0 → 1 → empty, never three alike), halves and no two
   lines alike, then the five techniques of the levels (ならび・かず・れつ・ちがう・もしも), each SHOWN first on the real board (a ghost
   fingertip taps the cells in the order a person would read them, the cells a step is read from glow gold), then handed over: solve it.
   Built on 橋をかけろ's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-zeroone-rules'. */
(function () {
'use strict';
const A = window.ZeroApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  "ja": {"intro":"ビットパネルとは","origin":"2000年代・ヨーロッパ（論理パズル）","players":"1人","time":"1問 1〜10分","hist":"0と1（または白と黒）を半分ずつ並べる論理パズルは、2000年代にヨーロッパのパズル誌で広まり、いまでは世界中で「バイナリパズル」として遊ばれています。答えはいつもひとつに決まり、運ではなく推理だけで解けます。","win":"すべてのマスに0か1を入れたらクリア。同じ数字は縦にも横にも3つ以上並ばない、どの行・列も0と1が半分ずつ、同じ並びの行（列）は2つない。","cult":"コンピューターの中では、文字も写真も音楽も0と1の並びで表されています。二つの数字だけでできた小さな盤を、一枚ずつ完成させていきましょう。","b1t":"数字を置く","b1b":"マスを<b>タップ</b>すると 0 → 1 → 空 と変わります。<b>同じ数字は3つ以上並べられません</b>（縦も横も）。","b1k":"あいたマスを埋めよう","b1ok":"できました！","b2t":"半分ずつ・同じ列なし","b2b":"どの行も列も<b>0と1が半分ずつ</b>。<b>同じ並びの行（列）は2つ作れません</b>。なぞると同じ数字をまとめて置けます。","b2k":"ルールどおりに埋めよう","b2ok":"お見事！","tk":"光ったマスから考えて、全部埋めよう","ok":"解けました！","finB":"ルールはここまで。まずはステージ1から、0と1を並べてみましょう。"},
  "en": {"intro":"What is Bit Panel?","origin":"2000s · Europe (logic puzzle)","players":"1 player","time":"1–10 min a puzzle","hist":"Logic puzzles that fill a grid with 0s and 1s (or black and white) half and half spread through European puzzle magazines in the 2000s and are now played all over the world as “binary puzzles”. There is always exactly one answer, reached by reasoning alone — no luck.","win":"Fill every cell with 0 or 1. No three of the same digit side by side, across or down; every row and column half 0s and half 1s; no two rows (or columns) alike.","cult":"Inside a computer, words, photos and music are all strings of 0s and 1s. Finish each little grid made of just two digits, one at a time.","b1t":"Place a digit","b1b":"<b>Tap</b> a cell: 0 → 1 → empty. <b>Never three of the same digit in a row</b>, across or down.","b1k":"Fill the empty cells","b1ok":"Done!","b2t":"Half and half, no twins","b2b":"Every row and column holds <b>as many 0s as 1s</b>, and <b>no two rows (or columns) may be the same</b>. Drag to fill several cells with one digit.","b2k":"Fill it by the rules","b2ok":"Well done!","tk":"Start from the glowing cell and fill it all","ok":"Solved!","finB":"That’s all the rules. Start with stage 1 and line up your 0s and 1s."},
  "zh": {"intro":"什么是比特面板？","origin":"2000 年代 · 欧洲（逻辑谜题）","players":"1 人","time":"每题 1–10 分钟","hist":"把 0 和 1（或黑与白）各填一半的逻辑谜题，2000 年代在欧洲的谜题杂志上流行起来，如今以“二进制谜题”之名风靡全世界。答案永远只有一个，全靠推理解开，不靠运气。","win":"在所有格子里填入 0 或 1。相同数字不能横向或纵向连续三个；每一行和每一列 0 和 1 各占一半；任意两行（或两列）不能相同。","cult":"在电脑里，文字、照片和音乐都是一串串的 0 和 1。用这两个数字，把一个个小棋盘逐一完成吧。","b1t":"填入数字","b1b":"<b>点击</b>格子：0 → 1 → 空。<b>相同数字不能连续三个</b>，横竖都一样。","b1k":"填满空格","b1ok":"完成了！","b2t":"各占一半，不能重复","b2b":"每一行和每一列 <b>0 和 1 数量相同</b>，而且<b>任意两行（或两列）不能相同</b>。拖动可以一次填入多个相同数字。","b2k":"按规则填满吧","b2ok":"漂亮！","tk":"从发光的格子开始，把所有格子填满","ok":"解开了！","finB":"规则就这些。从第 1 关开始，排排 0 和 1 吧。"},
  "zh-TW": {"intro":"什麼是位元面板？","origin":"2000 年代 · 歐洲（邏輯謎題）","players":"1 人","time":"每題 1–10 分鐘","hist":"把 0 和 1（或黑與白）各填一半的邏輯謎題，2000 年代在歐洲的謎題雜誌上流行起來，如今以「二進位謎題」之名風靡全世界。答案永遠只有一個，全靠推理解開，不靠運氣。","win":"在所有格子裡填入 0 或 1。相同數字不能橫向或縱向連續三個；每一列和每一行 0 和 1 各佔一半；任意兩列（或兩行）不能相同。","cult":"在電腦裡，文字、照片和音樂都是一串串的 0 和 1。用這兩個數字，把一個個小盤面逐一完成吧。","b1t":"填入數字","b1b":"<b>點一下</b>格子：0 → 1 → 空。<b>相同數字不能連續三個</b>，橫豎都一樣。","b1k":"填滿空格","b1ok":"完成了！","b2t":"各佔一半，不能重複","b2b":"每一列和每一行 <b>0 和 1 數量相同</b>，而且<b>任意兩列（或兩行）不能相同</b>。拖曳可以一次填入多個相同數字。","b2k":"照規則填滿吧","b2ok":"漂亮！","tk":"從發光的格子開始，把所有格子填滿","ok":"解開了！","finB":"規則就這些。從第 1 關開始，排排 0 和 1 吧。"},
  "ko": {"intro":"비트 패널이란?","origin":"2000년대 · 유럽 (논리 퍼즐)","players":"1명","time":"한 문제 1~10분","hist":"0과 1(또는 흑과 백)을 절반씩 채우는 논리 퍼즐은 2000년대 유럽의 퍼즐 잡지에서 퍼져, 지금은 전 세계에서 ‘바이너리 퍼즐’로 즐기고 있습니다. 답은 언제나 하나뿐이고, 운이 아니라 추리만으로 풀 수 있어요.","win":"모든 칸에 0이나 1을 넣으면 클리어. 같은 숫자는 가로로도 세로로도 셋 이상 나란히 놓을 수 없고, 모든 가로줄과 세로줄은 0과 1이 절반씩이며, 똑같은 가로줄(세로줄)은 두 개 있을 수 없습니다.","cult":"컴퓨터 속에서는 글자도 사진도 음악도 모두 0과 1의 나열입니다. 두 숫자만으로 된 작은 판을 하나씩 완성해 보세요.","b1t":"숫자 놓기","b1b":"칸을 <b>탭</b>하면 0 → 1 → 빈칸으로 바뀝니다. <b>같은 숫자는 셋 이상 나란히 놓을 수 없어요</b>(가로도 세로도).","b1k":"빈칸을 채워 보세요","b1ok":"해냈어요!","b2t":"절반씩, 같은 줄 없음","b2b":"모든 가로줄과 세로줄은 <b>0과 1이 절반씩</b>. <b>똑같은 가로줄(세로줄)은 두 개 만들 수 없어요</b>. 드래그하면 같은 숫자를 한꺼번에 놓을 수 있어요.","b2k":"규칙대로 채워 보세요","b2ok":"훌륭해요!","tk":"빛나는 칸부터 생각해서 모두 채워 보세요","ok":"풀었어요!","finB":"규칙은 여기까지. 먼저 스테이지 1부터 0과 1을 놓아 보세요."},
  "es": {"intro":"¿Qué es Panel de Bits?","origin":"Años 2000 · Europa (puzle de lógica)","players":"1 jugador","time":"1–10 min por puzle","hist":"Los puzles de lógica que llenan una cuadrícula con 0 y 1 (o blanco y negro) a partes iguales se popularizaron en las revistas de pasatiempos europeas en los años 2000 y hoy se juegan en todo el mundo como “puzles binarios”. Siempre hay exactamente una solución, a la que se llega solo razonando, sin suerte.","win":"Llena cada casilla con 0 o 1. Nunca tres cifras iguales seguidas, en horizontal ni en vertical; cada fila y cada columna, mitad 0 y mitad 1; no puede haber dos filas (ni dos columnas) iguales.","cult":"Dentro de un ordenador, las palabras, las fotos y la música son cadenas de 0 y 1. Completa una tras otra cada pequeña cuadrícula hecha solo de dos cifras.","b1t":"Coloca una cifra","b1b":"<b>Toca</b> una casilla: 0 → 1 → vacía. <b>Nunca tres cifras iguales seguidas</b>, en horizontal ni en vertical.","b1k":"Llena las casillas vacías","b1ok":"¡Listo!","b2t":"Mitad y mitad, sin gemelos","b2b":"Cada fila y cada columna tiene <b>tantos 0 como 1</b>, y <b>no puede haber dos filas (ni dos columnas) iguales</b>. Arrastra para llenar varias casillas con una cifra.","b2k":"Llénalo según las reglas","b2ok":"¡Muy bien!","tk":"Empieza por la casilla brillante y llénalo todo","ok":"¡Resuelto!","finB":"Esas son todas las reglas. Empieza por la etapa 1 y coloca tus 0 y 1."},
  "fr": {"intro":"Qu’est-ce que Panneau de bits ?","origin":"Années 2000 · Europe (puzzle logique)","players":"1 joueur","time":"1 à 10 min par puzzle","hist":"Les puzzles logiques qui remplissent une grille de 0 et de 1 (ou de noir et de blanc) à parts égales se sont répandus dans les magazines de jeux européens dans les années 2000 ; on y joue aujourd’hui partout dans le monde sous le nom de « puzzles binaires ». Il y a toujours une seule réponse, atteinte par la seule logique — sans hasard.","win":"Remplissez chaque case avec 0 ou 1. Jamais trois chiffres pareils à la suite, en ligne ou en colonne ; chaque ligne et chaque colonne moitié 0, moitié 1 ; pas deux lignes (ou colonnes) identiques.","cult":"Dans un ordinateur, les mots, les photos et la musique sont tous des suites de 0 et de 1. Complétez une à une ces petites grilles faites de deux chiffres seulement.","b1t":"Placer un chiffre","b1b":"<b>Touchez</b> une case : 0 → 1 → vide. <b>Jamais trois chiffres pareils à la suite</b>, en ligne ou en colonne.","b1k":"Remplissez les cases vides","b1ok":"Réussi !","b2t":"Moitié-moitié, pas de jumeaux","b2b":"Chaque ligne et chaque colonne contient <b>autant de 0 que de 1</b>, et <b>deux lignes (ou colonnes) ne peuvent pas être identiques</b>. Faites glisser pour remplir plusieurs cases d’un même chiffre.","b2k":"Remplissez selon les règles","b2ok":"Bravo !","tk":"Partez de la case lumineuse et remplissez tout","ok":"Résolu !","finB":"C’est tout pour les règles. Commencez par l’étape 1 et alignez vos 0 et vos 1."},
  "pt": {"intro":"O que é Painel de Bits?","origin":"Anos 2000 · Europa (quebra-cabeça lógico)","players":"1 jogador","time":"1–10 min por desafio","hist":"Os quebra-cabeças lógicos que preenchem uma grade com 0 e 1 (ou preto e branco) em partes iguais se espalharam pelas revistas de passatempos europeias nos anos 2000 e hoje são jogados no mundo todo como “quebra-cabeças binários”. Há sempre exatamente uma resposta, alcançada só pelo raciocínio — sem sorte.","win":"Preencha cada casa com 0 ou 1. Nunca três dígitos iguais seguidos, na horizontal ou na vertical; cada linha e cada coluna metade 0 e metade 1; não pode haver duas linhas (ou colunas) iguais.","cult":"Dentro de um computador, palavras, fotos e músicas são sequências de 0 e 1. Complete cada pequena grade feita de apenas dois dígitos, uma de cada vez.","b1t":"Coloque um dígito","b1b":"<b>Toque</b> numa casa: 0 → 1 → vazia. <b>Nunca três dígitos iguais seguidos</b>, na horizontal ou na vertical.","b1k":"Preencha as casas vazias","b1ok":"Feito!","b2t":"Metade e metade, sem gêmeos","b2b":"Cada linha e cada coluna tem <b>tantos 0 quanto 1</b>, e <b>não pode haver duas linhas (ou colunas) iguais</b>. Arraste para preencher várias casas com um dígito.","b2k":"Preencha seguindo as regras","b2ok":"Muito bem!","tk":"Comece pela casa brilhante e preencha tudo","ok":"Resolvido!","finB":"Essas são todas as regras. Comece pela fase 1 e alinhe seus 0 e 1."},
  "de": {"intro":"Was ist Bit-Panel?","origin":"2000er · Europa (Logikrätsel)","players":"1 Spieler","time":"1–10 Min. pro Rätsel","hist":"Logikrätsel, bei denen ein Raster je zur Hälfte mit 0 und 1 (oder Schwarz und Weiß) gefüllt wird, verbreiteten sich in den 2000ern über europäische Rätselhefte und werden heute weltweit als „Binärrätsel“ gespielt. Es gibt immer genau eine Lösung, die man allein durch Logik findet — ganz ohne Glück.","win":"Fülle jedes Feld mit 0 oder 1. Nie drei gleiche Ziffern nebeneinander, waagrecht oder senkrecht; jede Zeile und Spalte halb 0, halb 1; keine zwei Zeilen (oder Spalten) gleich.","cult":"In einem Computer sind Wörter, Fotos und Musik alles Folgen aus 0 und 1. Vervollständige ein kleines Raster aus nur zwei Ziffern nach dem anderen.","b1t":"Ziffer setzen","b1b":"<b>Tippe</b> auf ein Feld: 0 → 1 → leer. <b>Nie drei gleiche Ziffern nebeneinander</b>, waagrecht oder senkrecht.","b1k":"Fülle die leeren Felder","b1ok":"Geschafft!","b2t":"Halb und halb, keine Zwillinge","b2b":"Jede Zeile und Spalte enthält <b>gleich viele Nullen wie Einsen</b>, und <b>keine zwei Zeilen (oder Spalten) dürfen gleich sein</b>. Ziehen füllt mehrere Felder mit einer Ziffer.","b2k":"Fülle es nach den Regeln","b2ok":"Sehr gut!","tk":"Beginne beim leuchtenden Feld und fülle alles aus","ok":"Gelöst!","finB":"Das sind alle Regeln. Fang mit Stufe 1 an und reih deine Nullen und Einsen auf."},
  "ru": {"intro":"Что такое «Бит-панель»?","origin":"2000-е · Европа (логическая головоломка)","players":"1 игрок","time":"1–10 мин на задачу","hist":"Логические головоломки, где поле поровну заполняют нулями и единицами (или чёрным и белым), распространились в европейских журналах головоломок в 2000-х, и сегодня в них играют по всему миру под названием «бинарные головоломки». Ответ всегда ровно один, и найти его можно только рассуждением — без везения.","win":"Заполни каждую клетку цифрой 0 или 1. Никаких трёх одинаковых цифр подряд по горизонтали или вертикали; в каждой строке и столбце поровну 0 и 1; никаких двух одинаковых строк (или столбцов).","cult":"Внутри компьютера слова, фотографии и музыка — это цепочки из 0 и 1. Заполняй одно за другим маленькие поля всего из двух цифр.","b1t":"Поставь цифру","b1b":"<b>Нажми</b> на клетку: 0 → 1 → пусто. <b>Никогда не ставь три одинаковые цифры подряд</b> — ни по горизонтали, ни по вертикали.","b1k":"Заполни пустые клетки","b1ok":"Готово!","b2t":"Поровну и без близнецов","b2b":"В каждой строке и столбце <b>нулей столько же, сколько единиц</b>, и <b>двух одинаковых строк (или столбцов) быть не может</b>. Проведи по клеткам, чтобы заполнить их одной цифрой.","b2k":"Заполни по правилам","b2ok":"Отлично!","tk":"Начни со светящейся клетки и заполни всё","ok":"Решено!","finB":"Вот и все правила. Начни с этапа 1 и расставь свои 0 и 1."},
  "tr": {"intro":"Bit Paneli nedir?","origin":"2000’ler · Avrupa (mantık bulmacası)","players":"1 oyuncu","time":"Bulmaca başına 1–10 dk","hist":"Bir ızgarayı 0 ve 1’lerle (ya da siyah ve beyazla) yarı yarıya dolduran mantık bulmacaları 2000’lerde Avrupa bulmaca dergilerinde yayıldı ve bugün tüm dünyada “ikili bulmacalar” olarak oynanıyor. Her zaman tam olarak tek bir cevap vardır ve ona şansla değil, yalnızca akıl yürütmeyle ulaşılır.","win":"Her kareyi 0 ya da 1 ile doldur. Yatayda ya da dikeyde yan yana üç aynı rakam olmaz; her satır ve sütun yarı 0, yarı 1’dir; iki satır (ya da sütun) aynı olamaz.","cult":"Bilgisayarın içinde kelimeler, fotoğraflar ve müzik hep 0 ve 1 dizileridir. Sadece iki rakamdan oluşan küçük ızgaraları teker teker tamamla.","b1t":"Rakam koy","b1b":"Bir kareye <b>dokun</b>: 0 → 1 → boş. <b>Asla yan yana üç aynı rakam olmaz</b>, ne yatayda ne dikeyde.","b1k":"Boş kareleri doldur","b1ok":"Tamam!","b2t":"Yarı yarıya, ikiz yok","b2b":"Her satır ve sütunda <b>0 ve 1 sayısı eşittir</b> ve <b>iki satır (ya da sütun) aynı olamaz</b>. Birkaç kareyi tek rakamla doldurmak için sürükle.","b2k":"Kurallara göre doldur","b2ok":"Harika!","tk":"Parlayan kareden başla ve hepsini doldur","ok":"Çözüldü!","finB":"Kurallar bu kadar. 1. aşamadan başla ve 0’larını, 1’lerini diz."},
  "id": {"intro":"Apa itu Panel Bit?","origin":"2000-an · Eropa (teka-teki logika)","players":"1 pemain","time":"1–10 menit per teka-teki","hist":"Teka-teki logika yang mengisi kisi dengan 0 dan 1 (atau hitam dan putih) sama banyak menyebar lewat majalah teka-teki di Eropa pada 2000-an, dan kini dimainkan di seluruh dunia sebagai “teka-teki biner”. Jawabannya selalu tepat satu, dicapai hanya dengan penalaran — tanpa keberuntungan.","win":"Isi setiap kotak dengan 0 atau 1. Tak boleh tiga angka sama berderet, mendatar maupun menurun; setiap baris dan kolom setengah 0 dan setengah 1; tak ada dua baris (atau kolom) yang sama.","cult":"Di dalam komputer, kata, foto, dan musik semuanya adalah deretan 0 dan 1. Selesaikan satu per satu kisi kecil yang hanya terdiri dari dua angka.","b1t":"Taruh angka","b1b":"<b>Ketuk</b> kotak: 0 → 1 → kosong. <b>Jangan pernah tiga angka sama berderet</b>, mendatar maupun menurun.","b1k":"Isi kotak yang kosong","b1ok":"Berhasil!","b2t":"Setengah-setengah, tanpa kembar","b2b":"Setiap baris dan kolom berisi <b>0 dan 1 sama banyak</b>, dan <b>tidak boleh ada dua baris (atau kolom) yang sama</b>. Seret untuk mengisi beberapa kotak dengan satu angka.","b2k":"Isi sesuai aturan","b2ok":"Hebat!","tk":"Mulai dari kotak yang menyala dan isi semuanya","ok":"Terpecahkan!","finB":"Itu semua aturannya. Mulailah dari tahap 1 dan susun 0 dan 1 milikmu."},
  "hi": {"intro":"बिट पैनल क्या है?","origin":"2000 का दशक · यूरोप (तर्क पहेली)","players":"1 खिलाड़ी","time":"हर पहेली 1–10 मिनट","hist":"ग्रिड को 0 और 1 (या काले और सफ़ेद) से आधा-आधा भरने वाली तर्क पहेलियाँ 2000 के दशक में यूरोप की पहेली पत्रिकाओं से फैलीं और आज दुनिया भर में “बाइनरी पहेलियों” के रूप में खेली जाती हैं। जवाब हमेशा ठीक एक होता है, जो किस्मत से नहीं, सिर्फ़ तर्क से मिलता है।","win":"हर खाने में 0 या 1 भरें। आड़े या खड़े, लगातार तीन एक जैसे अंक नहीं; हर पंक्ति और कॉलम में आधे 0 और आधे 1; कोई दो पंक्तियाँ (या कॉलम) एक जैसे नहीं।","cult":"कंप्यूटर के अंदर शब्द, तस्वीरें और संगीत सब 0 और 1 की लड़ियाँ हैं। सिर्फ़ दो अंकों से बने छोटे-छोटे ग्रिड एक-एक करके पूरे करें।","b1t":"अंक रखें","b1b":"खाने पर <b>टैप</b> करें: 0 → 1 → खाली। <b>लगातार तीन एक जैसे अंक कभी नहीं</b>, न आड़े न खड़े।","b1k":"खाली खाने भरें","b1ok":"हो गया!","b2t":"आधा-आधा, जुड़वाँ नहीं","b2b":"हर पंक्ति और कॉलम में <b>जितने 0, उतने ही 1</b> होते हैं, और <b>कोई दो पंक्तियाँ (या कॉलम) एक जैसे नहीं हो सकते</b>। कई खानों में एक अंक भरने के लिए खींचें।","b2k":"नियमों के हिसाब से भरें","b2ok":"शाबाश!","tk":"चमकते खाने से शुरू करें और सब भरें","ok":"हल हो गया!","finB":"बस इतने ही नियम हैं। स्टेज 1 से शुरू करें और अपने 0 और 1 सजाएँ।"},
  "ar": {"intro":"ما هي لعبة لوحة البتات؟","origin":"العقد الأول من الألفية · أوروبا (لغز منطقي)","players":"لاعب واحد","time":"1–10 دقائق للغز","hist":"انتشرت الألغاز المنطقية التي تُملأ فيها الشبكة بـ0 و1 (أو بالأبيض والأسود) مناصفةً في مجلات الألغاز الأوروبية في العقد الأول من الألفية، وتُلعب اليوم في أنحاء العالم باسم «الألغاز الثنائية». هناك دائمًا جواب واحد فقط، يُتوصَّل إليه بالاستنتاج وحده — بلا حظ.","win":"املأ كل خانة بـ0 أو 1. لا ثلاثة أرقام متشابهة متتالية أفقيًا أو عموديًا؛ وكل صف وعمود نصفه 0 ونصفه 1؛ ولا يتطابق صفّان (أو عمودان).","cult":"داخل الحاسوب، الكلمات والصور والموسيقى كلها سلاسل من 0 و1. أكمل كل شبكة صغيرة مصنوعة من رقمين فقط، واحدة تلو الأخرى.","b1t":"ضع رقمًا","b1b":"<b>المس</b> خانة: 0 → 1 → فارغة. <b>لا ثلاثة أرقام متشابهة متتالية أبدًا</b>، أفقيًا أو عموديًا.","b1k":"املأ الخانات الفارغة","b1ok":"أحسنت!","b2t":"نصف ونصف، بلا توائم","b2b":"في كل صف وعمود <b>عدد 0 يساوي عدد 1</b>، و<b>لا يجوز أن يتطابق صفّان (أو عمودان)</b>. اسحب لملء عدة خانات برقم واحد.","b2k":"املأها وفق القواعد","b2ok":"عمل رائع!","tk":"ابدأ من الخانة المضيئة واملأ الكل","ok":"تم الحل!","finB":"هذه كل القواعد. ابدأ بالمرحلة 1 ورتّب 0 و1."},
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
  build: [{ w: 4, h: 4, p: '00.1..0.1..01.00' }, 1],
  double: [{ w: 4, h: 4, p: '.11.1..0.0..1...' }, 2],
  p: [{ w: 6, h: 6, p: '.00.1.0.0..100..1......010.0.0.1.00.' }, 1],
  c: [{ w: 6, h: 6, p: '....0...1..1..1.01.1.11...1......0.1' }, 2],
  l: [{ w: 6, h: 6, p: '.10..001.01...1....1.0......101.....' }, 3],
  u: [{ w: 6, h: 6, p: '0..0...0.0.0.....00...0.10..1...0...' }, 4],
  t: [{ w: 6, h: 6, p: '.11.0..0..1.1..1....0.1.1.1..0......' }, 5],
  hero: [{ w: 6, h: 6, p: '....00..101.0...1..0...1.110..01....' }, 2],
};
const pz = id => PZ[id][0];
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–5)
const PAGES = [
  { id: 'intro' },
  { id: 'build', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'double', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'p', r: 'p', tq: 1 }, { id: 'c', r: 'c', tq: 2 }, { id: 'l', r: 'l', tq: 3 }, { id: 'u', r: 'u', tq: 4 }, { id: 't', r: 't', tq: 5 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-zeroone-rules';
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
  p: '<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="5.4" height="8" rx="1.6"/><rect x="9.3" y="8" width="5.4" height="8" rx="1.6"/><rect x="16.1" y="8" width="5.4" height="8" rx="1.6" stroke-dasharray="1.6 1.6"/></svg>',
  c: '<svg viewBox="0 0 24 24"><path d="M4 12h16"/><path d="M8 6v12M16 6v12" stroke-width="1.4"/><text x="5.6" y="10" font-size="6" fill="currentColor" stroke="none">0</text><text x="13.6" y="10" font-size="6" fill="currentColor" stroke="none">1</text></svg>',
  l: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="6" rx="2"/><path d="M7.5 9v6M12 9v6M16.5 9v6"/><path d="M12 4v3M12 17v3"/></svg>',
  u: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="5" rx="1.6"/><rect x="3" y="14" width="18" height="5" rx="1.6"/><path d="M9 12l6 0" stroke-dasharray="1.6 1.6"/></svg>',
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
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<rect x="3" y="5" width="8" height="6" rx="1.6"/><rect x="13" y="5" width="8" height="6" rx="1.6"/><rect x="3" y="13" width="8" height="6" rx="1.6"/><rect x="13" y="13" width="8" height="6" rx="1.6"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="8" height="10" rx="2.4"/><rect x="13" y="7" width="8" height="10" rx="2.4"/></svg><span>${TW(pk(P))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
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
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, theme: 'mint', get cellMax() { return RBC(innerWidth <= 760 ? 72 : 84 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 44 : 58, sound: SND,
    onMove: (st, ev) => { if (demoOn || !live) return; const er = HE.errors(live.P, st.v); say(er.any ? T('g.hintWrong') : '', er.any ? 'ng' : ''); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(pok(P), 'ok');
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2400); } });
  live = { b, P: HE.parse(pz(P.id)), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
// the cells in the order a person reads them (the hints one after another: the cell, its digit, the technique and the cells it is read from)
function readOrder(Pz) {
  const st = HE.newState(Pz), sol = HE.solve(Pz), out = []; Pz.sol = sol;
  for (let n = 0; n < Pz.N; n++) { const h = HE.hint(Pz, st, sol); if (!h || h.kind !== 'step') break; out.push(h); st.v[h.i] = h.v; }
  return out;
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(pz(P.id)); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  // the technique's first cell glows (with the cells it is read from) until the first digit goes down
  if (P.tq) { const c = readOrder(HE.parse(pz(P.id))).find(h => h.t === P.tq); if (c) live.b.hintAt(c.i, -1, c.cells.filter(x => x !== c.i)); }
}
/* the example: the cells in the order a person reads them; before the page's own technique, the cells it is read from glow gold and
   the digit shows as a faint ghost; a fingertip taps each cell once (0) or twice (1) */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(pz(P.id)); live.b.load(live.P); finger(null);
  const b = live.b, order = readOrder(HE.parse(pz(P.id)));
  if (!order.length) return turn(P, my);
  await sleep(500); if (!alive()) return;
  let shown = false;
  for (const o of order) {
    if (P.tq && o.t === P.tq && !shown) { shown = true; b.hintAt(o.i, o.v, o.cells.filter(x => x !== o.i)); await sleep(1600); if (!alive()) return; b.hintAt(-1); }
    const [x, y] = b.localXY(o.i);
    finger([x, y], true); await sleep(220); if (!alive()) return;
    for (let v = 0; v <= o.v; v++) { finger([x, y], false, true); await sleep(120); if (!alive()) return; b.set(o.i, v); finger([x, y], false, false); await sleep(160); if (!alive()) return; }
    finger(null); await sleep(P.tq && o.t === P.tq ? 420 : 140); if (!alive()) return;
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small board that fills itself (silent), lights up and starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(pz('hero')), order = readOrder(HE.parse(pz('hero')));
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'peach' : 'mint', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const loop = async () => { if (gen !== my || !hero) return; for (const o of order) { await sleep(fin ? 90 : 240); if (gen !== my || !hero) return; b.set(o.i, o.v); } };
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
window.ZeroRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
