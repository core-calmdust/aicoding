/* shared/skins/skins.js — 共通スキン（まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン、2026-12）。仕様：claude/shared-chars-spec.md「スキン」。
   スキン＝ホームの背景（フェルトの情景）。盤・カード・文字は各ゲームのまま。1つのスキンを3作で共通に使う。
   絵：shared/skins/img/<id>.webp（R はくり返しのタイル 512px、SR 以上は横 1920×1200）と <id>-p.webp（縦 1080×1920）、サムネ t/<id>.webp。
   動く部品（SSR・UR）はここで DOM に重ねる（transform / opacity だけ。隠れたら止める、動きを減らす設定では出さない）。
   持ち物：まいにち数独の保存 D.sk・D.set.skin が正。ほかのゲームは台帳の sk・skin（SharedChars.applyLedger）。
   API：
     SharedSkins.list / info(id) / name(id, lang) / rarity(id) / thumb(id)
     SharedSkins.layer(el, id)        el の中にスキンの背景（＋動く部品）を描く（'' で空に）
     SharedSkins.openGacha(ctx)        スキンガチャ（キャラとは別のガチャ）。引いたら「着てみる」で試着
     SharedSkins.openPicker(ctx)       持っているスキンから選ぶ（設定から）
     ctx = { lang, pts(), pay(n) → bool, refund(n), owned() → {id:1}, add(ids), worn() → id, wear(id), preview(id), cost, cost10, dup: {R,SR,SSR,UR}, onChange() } */
(function () {
  'use strict';
  const BASE = (() => { try { return new URL('./', document.currentScript.src).href; } catch (e) { return '../shared/skins/'; } })();
  const V = 3;   // bump when the pictures are redrawn (3: the characters with clear faces)
  const RAR = ['N', 'R', 'SR', 'SSR', 'UR'];
  // id: [rarity 1 R … 4 UR, tile?, page colour, dark?, moving part, [names in 14 languages]]
  const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const D = {
    grid: [1, 1, '#eef4fb', 0, '', ['方眼のフェルト', 'Grid felt', '方格毛毡', '方格毛氈', '모눈 펠트', 'Fieltro cuadriculado', 'Feutre quadrillé', 'Feltro quadriculado', 'Kariertes Filz', 'Фетр в клетку', 'Kareli keçe', 'Flanel kotak-kotak', 'ग्रिड फेल्ट', 'لباد مربعات']],
    polka: [1, 1, '#fde8ee', 0, '', ['水玉のアップリケ', 'Polka-dot appliqué', '波点贴布', '波點貼布', '물방울 아플리케', 'Aplique de lunares', 'Appliqué à pois', 'Aplique de bolinhas', 'Punkte-Applikation', 'Аппликация в горошек', 'Puantiyeli aplike', 'Aplikasi polkadot', 'पोल्का डॉट एप्लिक', 'رقع منقطة']],
    gingham: [1, 1, '#fff8ec', 0, '', ['ギンガムチェック', 'Gingham', '格子布', '格子布', '깅엄 체크', 'Vichy', 'Vichy', 'Xadrez vichy', 'Vichy-Karo', 'Клетка виши', 'Pötikare', 'Kotak gingham', 'गिंगहैम चेक', 'قماش مربعات']],
    knit: [1, 1, '#cfe9d9', 0, '', ['しましまの毛糸', 'Striped knit', '条纹毛线', '條紋毛線', '줄무늬 털실', 'Punto a rayas', 'Tricot rayé', 'Tricô listrado', 'Streifenstrick', 'Полосатое вязание', 'Çizgili örgü', 'Rajutan bergaris', 'धारीदार बुनाई', 'حياكة مخططة']],
    numbers: [1, 1, '#f7f1ff', 0, '', ['数字のスタンプ', 'Number stamps', '数字印章', '數字印章', '숫자 도장', 'Sellos de números', 'Tampons chiffres', 'Carimbos de números', 'Zahlenstempel', 'Штампы с цифрами', 'Sayı damgaları', 'Stempel angka', 'अंकों की मुहरें', 'أختام الأرقام']],
    stars: [1, 1, '#2f3566', 1, '', ['夜の星もよう', 'Night stars', '夜晚星星', '夜晚星星', '밤의 별무늬', 'Estrellas nocturnas', 'Étoiles de nuit', 'Estrelas da noite', 'Nachtsterne', 'Ночные звёзды', 'Gece yıldızları', 'Bintang malam', 'रात के तारे', 'نجوم الليل']],
    patch: [1, 1, '#ffd6c8', 0, '', ['パッチワーク', 'Patchwork', '拼布', '拼布', '패치워크', 'Patchwork', 'Patchwork', 'Patchwork', 'Patchwork', 'Пэчворк', 'Kırkyama', 'Kain perca', 'पैचवर्क', 'الرقع المتنوعة']],
    marks: [1, 1, '#fffdf6', 0, '', ['ペンシルマーク', 'Pencil marks', '候选数标记', '候選數標記', '연필 메모', 'Marcas a lápiz', 'Notes au crayon', 'Marcas a lápis', 'Bleistiftnotizen', 'Карандашные пометки', 'Kurşun kalem notları', 'Catatan pensil', 'पेंसिल निशान', 'علامات القلم']],
    oneline: [1, 1, '#eafaf3', 0, '', ['ひとふでの線', 'One-stroke lines', '一笔画线条', '一筆畫線條', '한붓 선', 'Líneas de un trazo', 'Lignes d’un trait', 'Linhas de um traço', 'Linien in einem Zug', 'Линии одним росчерком', 'Tek çizgiler', 'Garis satu goresan', 'एक लकीर की रेखाएँ', 'خطوط بخط واحد']],
    checker: [1, 1, '#fff4e2', 0, '', ['チェッカー盤', 'Checkerboard', '跳棋盘', '跳棋盤', '체커판', 'Tablero de damas', 'Damier', 'Tabuleiro de damas', 'Damebrett', 'Шашечная доска', 'Dama tahtası', 'Papan dam', 'चेकर बोर्ड', 'رقعة الداما']],
    spring: [2, 0, '#fff4f7', 0, '', ['春のさくらの丘', 'Spring blossom hill', '春日樱花丘', '春日櫻花丘', '봄 벚꽃 언덕', 'Colina de cerezos', 'Colline des cerisiers', 'Colina das cerejeiras', 'Kirschblütenhügel', 'Весенний холм сакуры', 'Bahar kiraz tepesi', 'Bukit sakura musim semi', 'वसंत की चेरी पहाड़ी', 'تلة أزهار الربيع']],
    summer: [2, 0, '#e6f7ff', 0, '', ['夏の海と入道雲', 'Summer sea', '夏日大海', '夏日大海', '여름 바다', 'Mar de verano', 'Mer d’été', 'Mar de verão', 'Sommermeer', 'Летнее море', 'Yaz denizi', 'Laut musim panas', 'गर्मियों का समुद्र', 'بحر الصيف']],
    autumn: [2, 0, '#fff6e6', 0, '', ['秋の紅葉の森', 'Autumn woods', '秋日红叶林', '秋日紅葉林', '가을 단풍 숲', 'Bosque de otoño', 'Forêt d’automne', 'Bosque de outono', 'Herbstwald', 'Осенний лес', 'Sonbahar ormanı', 'Hutan musim gugur', 'पतझड़ का जंगल', 'غابة الخريف']],
    winter: [2, 0, '#f4f8ff', 0, '', ['冬の雪の村', 'Winter village', '冬日雪村', '冬日雪村', '겨울 눈 마을', 'Pueblo nevado', 'Village enneigé', 'Vila de inverno', 'Winterdorf', 'Зимняя деревня', 'Kış köyü', 'Desa musim dingin', 'सर्दियों का गाँव', 'قرية الشتاء']],
    library: [2, 0, '#3a3156', 1, '', ['夜の図書室', 'Library at night', '夜晚的图书室', '夜晚的圖書室', '밤의 도서실', 'Biblioteca de noche', 'Bibliothèque la nuit', 'Biblioteca à noite', 'Bibliothek bei Nacht', 'Ночная библиотека', 'Gece kütüphanesi', 'Perpustakaan malam', 'रात का पुस्तकालय', 'المكتبة ليلًا']],
    rain: [2, 0, '#d8e4f2', 0, '', ['雨の日のかさ', 'Rainy day', '雨天的伞', '雨天的傘', '비 오는 날', 'Día de lluvia', 'Jour de pluie', 'Dia de chuva', 'Regentag', 'Дождливый день', 'Yağmurlu gün', 'Hari hujan', 'बारिश का दिन', 'يوم ممطر']],
    sweets: [2, 0, '#ffe8f2', 0, '', ['数のおかし屋さん', 'Number sweet shop', '数字糖果店', '數字糖果店', '숫자 과자 가게', 'Dulcería de números', 'Confiserie des chiffres', 'Doceria dos números', 'Zahlen-Süßwarenladen', 'Лавка цифровых сладостей', 'Sayı şekercisi', 'Toko permen angka', 'अंकों की मिठाई दुकान', 'متجر حلوى الأرقام']],
    nightsky: [2, 0, '#1f2350', 1, '', ['星座の夜空', 'Constellation sky', '星座夜空', '星座夜空', '별자리 밤하늘', 'Cielo de constelaciones', 'Ciel de constellations', 'Céu de constelações', 'Sternbildhimmel', 'Небо созвездий', 'Takımyıldız gökyüzü', 'Langit rasi bintang', 'तारामंडल का आकाश', 'سماء الأبراج']],
    balloons: [3, 0, '#bfe6ff', 0, 'balloons', ['ふわふわ風船の空', 'Balloon sky', '气球天空', '氣球天空', '풍선 하늘', 'Cielo de globos', 'Ciel de ballons', 'Céu de balões', 'Ballonhimmel', 'Небо воздушных шаров', 'Balon gökyüzü', 'Langit balon', 'गुब्बारों का आकाश', 'سماء البالونات']],
    snowvillage: [3, 0, '#a9bde8', 0, 'snow', ['雪のふる数独村', 'Snowy sudoku village', '下雪的数独村', '下雪的數獨村', '눈 내리는 스도쿠 마을', 'Pueblo sudoku nevado', 'Village sudoku sous la neige', 'Vila sudoku na neve', 'Verschneites Sudoku-Dorf', 'Снежная деревня судоку', 'Karlı sudoku köyü', 'Desa sudoku bersalju', 'बर्फ़ीला सुडोकू गाँव', 'قرية السودوكو المثلجة']],
    fireflies: [3, 0, '#1c2a3a', 1, 'fireflies', ['ほたるの夜', 'Firefly night', '萤火虫之夜', '螢火蟲之夜', '반딧불이의 밤', 'Noche de luciérnagas', 'Nuit des lucioles', 'Noite de vaga-lumes', 'Glühwürmchennacht', 'Ночь светлячков', 'Ateş böceği gecesi', 'Malam kunang-kunang', 'जुगनुओं की रात', 'ليلة اليراعات']],
    shooting: [3, 0, '#2a2560', 1, 'meteors', ['流れ星の丘', 'Shooting-star hill', '流星之丘', '流星之丘', '별똥별 언덕', 'Colina de estrellas fugaces', 'Colline des étoiles filantes', 'Colina das estrelas cadentes', 'Sternschnuppenhügel', 'Холм падающих звёзд', 'Kayan yıldız tepesi', 'Bukit bintang jatuh', 'टूटते तारों की पहाड़ी', 'تلة الشهب']],
    constellation: [4, 0, '#151a40', 1, 'constellation', ['ひとふでの星座', 'One-stroke constellations', '一笔画星座', '一筆畫星座', '한붓 별자리', 'Constelaciones de un trazo', 'Constellations d’un trait', 'Constelações de um traço', 'Sternbilder in einem Zug', 'Созвездия одним росчерком', 'Tek çizgi takımyıldızları', 'Rasi bintang satu goresan', 'एक लकीर के तारामंडल', 'أبراج بخط واحد']],
    fireworks: [4, 0, '#1a1d48', 1, 'fireworks', ['数字の花火大会', 'Number fireworks', '数字烟花大会', '數字煙火大會', '숫자 불꽃놀이', 'Fuegos artificiales de números', 'Feux d’artifice des chiffres', 'Fogos de números', 'Zahlenfeuerwerk', 'Цифровой фейерверк', 'Sayı havai fişekleri', 'Kembang api angka', 'अंकों की आतिशबाज़ी', 'ألعاب نارية بالأرقام']],
    plum: [1, 0, '#fffaf4', 0, '', ['梅の咲く里', 'Plum blossom village', '梅花村', '梅花村', '매화 마을', 'Aldea de ciruelos', 'Village des pruniers', 'Vila das ameixeiras', 'Pflaumenblütendorf', 'Деревня цветущих слив', 'Erik çiçeği köyü', 'Desa bunga plum', 'बेर के फूलों का गाँव', 'قرية أزهار البرقوق']],
    ajisai: [1, 0, '#e8eef8', 0, '', ['あじさいの小道', 'Hydrangea lane', '绣球花小路', '繡球花小路', '수국 오솔길', 'Sendero de hortensias', 'Allée des hortensias', 'Caminho das hortênsias', 'Hortensienweg', 'Аллея гортензий', 'Ortanca yolu', 'Jalan hortensia', 'हाइड्रेंजिया की पगडंडी', 'ممر الكوبية']],
    dawn: [1, 0, '#c8d8f8', 0, '', ['夜明けの丘', 'Dawn hill', '黎明山丘', '黎明山丘', '새벽 언덕', 'Colina del alba', 'Colline de l’aube', 'Colina da alvorada', 'Morgenhügel', 'Холм на рассвете', 'Şafak tepesi', 'Bukit fajar', 'भोर की पहाड़ी', 'تلة الفجر']],
    noon: [1, 0, '#eaf8ff', 0, '', ['お昼の噴水広場', 'Noon fountain square', '正午喷泉广场', '正午噴泉廣場', '한낮의 분수 광장', 'Plaza de la fuente', 'Place de la fontaine', 'Praça da fonte', 'Brunnenplatz am Mittag', 'Площадь с фонтаном', 'Öğle çeşme meydanı', 'Alun-alun air mancur', 'दोपहर का फव्वारा चौक', 'ساحة النافورة ظهرًا']],
    midnight: [1, 0, '#14183a', 1, '', ['真夜中の家', 'Midnight house', '午夜小屋', '午夜小屋', '한밤중의 집', 'Casa de medianoche', 'Maison de minuit', 'Casa da meia-noite', 'Mitternachtshaus', 'Полночный домик', 'Gece yarısı evi', 'Rumah tengah malam', 'आधी रात का घर', 'بيت منتصف الليل']],
    newyork: [1, 0, '#f2f8ff', 0, '', ['ニューヨークのビル街', 'New York skyline', '纽约高楼街', '紐約高樓街', '뉴욕 빌딩 숲', 'Rascacielos de Nueva York', 'Gratte-ciel de New York', 'Arranha-céus de Nova York', 'New Yorker Skyline', 'Небоскрёбы Нью-Йорка', 'New York gökdelenleri', 'Gedung New York', 'न्यूयॉर्क की इमारतें', 'ناطحات نيويورك']],
    cairo: [1, 0, '#fff8e8', 0, '', ['カイロのピラミッド', 'Cairo pyramids', '开罗金字塔', '開羅金字塔', '카이로 피라미드', 'Pirámides de El Cairo', 'Pyramides du Caire', 'Pirâmides do Cairo', 'Pyramiden von Kairo', 'Пирамиды Каира', 'Kahire piramitleri', 'Piramida Kairo', 'काहिरा के पिरामिड', 'أهرامات القاهرة']],
    rio: [1, 0, '#e6f7ff', 0, '', ['リオの海辺', 'Rio seaside', '里约海边', '里約海邊', '리우 해변', 'Playa de Río', 'Bord de mer à Rio', 'Praia do Rio', 'Strand von Rio', 'Пляж Рио', 'Rio sahili', 'Pantai Rio', 'रियो का समुद्र तट', 'شاطئ ريو']],
    amsterdam: [1, 0, '#f4f8ff', 0, '', ['アムステルダムの風車', 'Amsterdam windmills', '阿姆斯特丹风车', '阿姆斯特丹風車', '암스테르담 풍차', 'Molinos de Ámsterdam', 'Moulins d’Amsterdam', 'Moinhos de Amsterdã', 'Amsterdamer Windmühlen', 'Мельницы Амстердама', 'Amsterdam yel değirmenleri', 'Kincir Amsterdam', 'एम्स्टर्डम की पवनचक्कियाँ', 'طواحين أمستردام']],
    beijing: [1, 0, '#fffaf0', 0, '', ['北京の塔とちょうちん', 'Beijing lanterns', '北京宝塔与灯笼', '北京寶塔與燈籠', '베이징 탑과 등롱', 'Faroles de Pekín', 'Lanternes de Pékin', 'Lanternas de Pequim', 'Laternen in Peking', 'Фонарики Пекина', 'Pekin fenerleri', 'Lampion Beijing', 'बीजिंग की लालटेनें', 'فوانيس بكين']],
    moscow: [1, 0, '#f6f8ff', 0, '', ['モスクワの玉ねぎ屋根', 'Moscow onion domes', '莫斯科洋葱顶', '莫斯科洋蔥頂', '모스크바 양파 지붕', 'Cúpulas de Moscú', 'Bulbes de Moscou', 'Cúpulas de Moscou', 'Moskauer Zwiebeltürme', 'Купола Москвы', 'Moskova kubbeleri', 'Kubah Moskow', 'मॉस्को के गुंबद', 'قباب موسكو']],
    arctic: [1, 0, '#f4f8ff', 0, '', ['北極のかまくら', 'Arctic igloo', '北极冰屋', '北極冰屋', '북극 이글루', 'Iglú ártico', 'Igloo arctique', 'Iglu ártico', 'Arktisches Iglu', 'Арктическое иглу', 'Kutup iglosu', 'Igloo Arktik', 'आर्कटिक इग्लू', 'كوخ القطب الجليدي']],
    sudokutown: [1, 0, '#f2f8ff', 0, '', ['数独の町', 'Sudoku town', '数独小镇', '數獨小鎮', '스도쿠 마을', 'Pueblo sudoku', 'Ville sudoku', 'Cidade sudoku', 'Sudoku-Stadt', 'Город судоку', 'Sudoku kasabası', 'Kota sudoku', 'सुडोकू नगर', 'بلدة السودوكو']],
    numberforest: [1, 0, '#f4fbf2', 0, '', ['数字の森', 'Number forest', '数字森林', '數字森林', '숫자 숲', 'Bosque de números', 'Forêt des chiffres', 'Floresta dos números', 'Zahlenwald', 'Лес цифр', 'Sayı ormanı', 'Hutan angka', 'अंकों का जंगल', 'غابة الأرقام']],
    pencilfield: [1, 0, '#fffbf0', 0, '', ['えんぴつ畑', 'Pencil field', '铅笔田', '鉛筆田', '연필 밭', 'Campo de lápices', 'Champ de crayons', 'Campo de lápis', 'Bleistiftfeld', 'Поле карандашей', 'Kalem tarlası', 'Ladang pensil', 'पेंसिलों का खेत', 'حقل الأقلام']],
    abacusbridge: [1, 0, '#f8fbff', 0, '', ['そろばん橋', 'Abacus bridge', '算盘桥', '算盤橋', '주판 다리', 'Puente del ábaco', 'Pont du boulier', 'Ponte do ábaco', 'Abakusbrücke', 'Мост-счёты', 'Abaküs köprüsü', 'Jembatan sempoa', 'गिनतारा पुल', 'جسر المعداد']],
    onestrokepark: [1, 0, '#f6fffb', 0, '', ['ひとふで公園', 'One-stroke park', '一笔画公园', '一筆畫公園', '한붓 공원', 'Parque de un trazo', 'Parc d’un trait', 'Parque de um traço', 'Ein-Strich-Park', 'Парк одного росчерка', 'Tek çizgi parkı', 'Taman satu goresan', 'एक रेखा पार्क', 'حديقة الخط الواحد']],
    inkpond: [1, 0, '#f6f8ff', 0, '', ['インクの池', 'Ink pond', '墨水池', '墨水池', '잉크 연못', 'Estanque de tinta', 'Étang d’encre', 'Lago de tinta', 'Tintenteich', 'Чернильный пруд', 'Mürekkep göleti', 'Kolam tinta', 'स्याही का तालाब', 'بركة الحبر']],
    goterrace: [1, 0, '#fffaf2', 0, '', ['碁盤のある縁側', 'Go board terrace', '围棋檐廊', '圍棋簷廊', '바둑판 툇마루', 'Terraza del go', 'Terrasse du go', 'Varanda do go', 'Go-Terrasse', 'Терраса с го', 'Go terası', 'Teras go', 'गो बोर्ड का बरामदा', 'شرفة لوح غو']],
    dicevalley: [1, 0, '#f8f6ff', 0, '', ['サイコロの谷', 'Dice valley', '骰子山谷', '骰子山谷', '주사위 골짜기', 'Valle de dados', 'Vallée des dés', 'Vale dos dados', 'Würfeltal', 'Долина кубиков', 'Zar vadisi', 'Lembah dadu', 'पासों की घाटी', 'وادي النرد']],
    mahjongtea: [1, 0, '#fafff8', 0, '', ['麻雀牌のお茶会', 'Mahjong tea party', '麻将茶会', '麻將茶會', '마작 다과회', 'Té con mahjong', 'Thé et mahjong', 'Chá com mahjong', 'Mahjong-Teeparty', 'Чаепитие с маджонгом', 'Mahjong çay partisi', 'Pesta teh mahjong', 'माहजोंग चाय पार्टी', 'حفلة شاي الماهجونغ']],
    tangramsky: [1, 0, '#fff8f4', 0, '', ['タングラムの丘', 'Tangram hill', '七巧板山丘', '七巧板山丘', '칠교 언덕', 'Colina del tangram', 'Colline du tangram', 'Colina do tangram', 'Tangram-Hügel', 'Холм танграма', 'Tangram tepesi', 'Bukit tangram', 'टैनग्राम पहाड़ी', 'تلة التانغرام']],
    picnic: [1, 0, '#fff6e8', 0, '', ['原っぱのピクニック', 'Meadow picnic', '草地野餐', '草地野餐', '들판 소풍', 'Pícnic en el prado', 'Pique-nique au pré', 'Piquenique no prado', 'Wiesenpicknick', 'Пикник на лугу', 'Çayırda piknik', 'Piknik padang rumput', 'मैदान में पिकनिक', 'نزهة في المرج']],
    schoolyard: [1, 0, '#f2f8ff', 0, '', ['時計台の校庭', 'Schoolyard clock', '钟楼操场', '鐘樓操場', '시계탑 운동장', 'Patio del reloj', 'Cour de l’horloge', 'Pátio do relógio', 'Schulhof mit Uhr', 'Школьный двор', 'Saat kuleli bahçe', 'Halaman sekolah', 'घंटाघर वाला मैदान', 'ساحة المدرسة']],
    beach: [1, 0, '#eaf8ff', 0, '', ['砂のお城の浜', 'Sandcastle beach', '沙堡海滩', '沙堡海灘', '모래성 해변', 'Playa del castillo', 'Plage du château de sable', 'Praia do castelo de areia', 'Sandburgstrand', 'Пляж с замком', 'Kumdan kale plajı', 'Pantai istana pasir', 'रेत के महल वाला तट', 'شاطئ قلعة الرمل']],
    bakery: [1, 0, '#fff8ee', 0, '', ['パン屋さん', 'Bakery', '面包店', '麵包店', '빵집', 'Panadería', 'Boulangerie', 'Padaria', 'Bäckerei', 'Пекарня', 'Fırın', 'Toko roti', 'बेकरी', 'مخبز']],
    gardenbed: [1, 0, '#f6fbff', 0, '', ['お花の花壇', 'Flower beds', '花坛', '花壇', '꽃밭', 'Arriates', 'Parterres fleuris', 'Canteiros de flores', 'Blumenbeete', 'Цветочные клумбы', 'Çiçek tarhı', 'Petak bunga', 'फूलों की क्यारी', 'أحواض الزهور']],
    readers: [1, 0, '#fffaf2', 0, '', ['本棚の読書室', 'Reading room', '书架阅览室', '書架閱覽室', '책장 독서실', 'Sala de lectura', 'Salle de lecture', 'Sala de leitura', 'Lesezimmer', 'Читальня', 'Okuma odası', 'Ruang baca', 'पठन कक्ष', 'غرفة القراءة']],
    snowball: [1, 0, '#f4f8ff', 0, '', ['雪あそびの庭', 'Snow play yard', '雪地游戏', '雪地遊戲', '눈놀이 마당', 'Patio nevado', 'Jeux de neige', 'Quintal de neve', 'Schneespielplatz', 'Снежный двор', 'Kar oyunu bahçesi', 'Halaman salju', 'बर्फ़ का आँगन', 'ساحة لعب الثلج']],
    boating: [1, 0, '#f2fbff', 0, '', ['湖のボートあそび', 'Lake boating', '湖上划船', '湖上划船', '호수 뱃놀이', 'Paseo en barca', 'Balade en barque', 'Passeio de barco', 'Bootsfahrt am See', 'Катание на лодке', 'Gölde tekne', 'Berperahu di danau', 'झील में नौका', 'نزهة القارب']],
    newyear: [2, 0, '#fff4e6', 0, '', ['お正月の凧あげ', 'New Year kites', '新年放风筝', '新年放風箏', '설날 연날리기', 'Cometas de Año Nuevo', 'Cerfs-volants du Nouvel An', 'Pipas de Ano-Novo', 'Neujahrsdrachen', 'Новогодние воздушные змеи', 'Yılbaşı uçurtmaları', 'Layangan tahun baru', 'नववर्ष की पतंगें', 'طائرات ورقية للعام الجديد']],
    hina: [2, 0, '#fff6f8', 0, '', ['ひなまつり', 'Doll festival', '女儿节', '女兒節', '히나마쓰리', 'Fiesta de las muñecas', 'Fête des poupées', 'Festa das bonecas', 'Puppenfest', 'Праздник кукол', 'Bebek festivali', 'Festival boneka', 'गुड़िया उत्सव', 'مهرجان الدمى']],
    koinobori: [2, 0, '#eaf7ff', 0, '', ['こいのぼりの空', 'Carp streamer sky', '鲤鱼旗天空', '鯉魚旗天空', '고이노보리 하늘', 'Cielo de carpas', 'Ciel des carpes', 'Céu das carpas', 'Karpfenbanner-Himmel', 'Небо карпов', 'Sazan flamalı gök', 'Langit koinobori', 'कार्प पताकाओं का आकाश', 'سماء رايات الشبوط']],
    summerfest: [2, 0, '#2a2560', 1, '', ['夏祭りの夜店', 'Summer festival stalls', '夏日祭夜市', '夏日祭夜市', '여름 축제 노점', 'Puestos del festival', 'Stands du festival d’été', 'Barracas do festival', 'Sommerfest-Stände', 'Летняя ярмарка', 'Yaz festivali tezgâhları', 'Bazar festival musim panas', 'ग्रीष्म मेले की दुकानें', 'أكشاك مهرجان الصيف']],
    tsukimi: [2, 0, '#232a5a', 1, '', ['お月見の夜', 'Moon-viewing night', '赏月之夜', '賞月之夜', '달맞이 밤', 'Noche de contemplar la luna', 'Nuit de la lune', 'Noite de ver a lua', 'Mondschaunacht', 'Ночь любования луной', 'Ay seyri gecesi', 'Malam memandang bulan', 'चाँद देखने की रात', 'ليلة تأمل القمر']],
    momiji: [2, 0, '#fff6ea', 0, '', ['紅葉と鳥居', 'Maple leaves and torii', '红叶与鸟居', '紅葉與鳥居', '단풍과 도리이', 'Arces y torii', 'Érables et torii', 'Bordos e torii', 'Ahorn und Torii', 'Клёны и тории', 'Akçaağaç ve torii', 'Maple dan torii', 'मेपल और तोरी', 'القيقب والتوري']],
    sunset: [2, 0, '#ffd9a8', 0, '', ['夕焼けの帰り道', 'Sunset walk home', '夕阳回家路', '夕陽回家路', '노을 지는 귀갓길', 'Regreso al atardecer', 'Retour au coucher du soleil', 'Volta ao pôr do sol', 'Heimweg im Abendrot', 'Дорога домой на закате', 'Gün batımı dönüşü', 'Pulang saat senja', 'सूर्यास्त में घर वापसी', 'طريق العودة عند الغروب']],
    twilight: [2, 0, '#ffb8a8', 0, '', ['たそがれの街', 'Twilight city', '黄昏街道', '黃昏街道', '황혼의 거리', 'Ciudad al anochecer', 'Ville au crépuscule', 'Cidade ao crepúsculo', 'Stadt in der Dämmerung', 'Сумеречный город', 'Alacakaranlık şehri', 'Kota senja', 'गोधूलि का शहर', 'مدينة الغسق']],
    paris: [2, 0, '#fff4f6', 0, '', ['パリのエッフェル塔', 'Paris Eiffel Tower', '巴黎埃菲尔铁塔', '巴黎艾菲爾鐵塔', '파리 에펠탑', 'Torre Eiffel de París', 'Tour Eiffel à Paris', 'Torre Eiffel de Paris', 'Eiffelturm in Paris', 'Эйфелева башня', 'Paris Eyfel Kulesi', 'Menara Eiffel Paris', 'पेरिस का एफ़िल टावर', 'برج إيفل في باريس']],
    london: [2, 0, '#eef2f8', 0, '', ['ロンドンの時計塔', 'London clock tower', '伦敦钟楼', '倫敦鐘樓', '런던 시계탑', 'Torre del reloj de Londres', 'Tour de l’horloge à Londres', 'Torre do relógio de Londres', 'Londoner Uhrturm', 'Лондонские часы', 'Londra saat kulesi', 'Menara jam London', 'लंदन का घंटाघर', 'برج ساعة لندن']],
    venice: [2, 0, '#fff4ea', 0, '', ['ベネチアのゴンドラ', 'Venice gondola', '威尼斯贡多拉', '威尼斯貢多拉', '베네치아 곤돌라', 'Góndola de Venecia', 'Gondole de Venise', 'Gôndola de Veneza', 'Gondel in Venedig', 'Гондола Венеции', 'Venedik gondolu', 'Gondola Venesia', 'वेनिस का गोंडोला', 'جندول البندقية']],
    kyoto: [2, 0, '#fff8f2', 0, '', ['京都の五重塔', 'Kyoto pagoda', '京都五重塔', '京都五重塔', '교토 오층탑', 'Pagoda de Kioto', 'Pagode de Kyoto', 'Pagode de Quioto', 'Pagode in Kyoto', 'Пагода Киото', 'Kyoto pagodası', 'Pagoda Kyoto', 'क्योटो पगोडा', 'معبد كيوتو']],
    sydney: [2, 0, '#eaf8ff', 0, '', ['シドニーの港', 'Sydney harbour', '悉尼港', '雪梨港', '시드니 항구', 'Puerto de Sídney', 'Port de Sydney', 'Porto de Sydney', 'Hafen von Sydney', 'Гавань Сиднея', 'Sidney limanı', 'Pelabuhan Sydney', 'सिडनी बंदरगाह', 'ميناء سيدني']],
    istanbul: [2, 0, '#fff2e6', 0, '', ['イスタンブールの丸屋根', 'Istanbul domes', '伊斯坦布尔圆顶', '伊斯坦堡圓頂', '이스탄불 돔', 'Cúpulas de Estambul', 'Dômes d’Istanbul', 'Cúpulas de Istambul', 'Kuppeln von Istanbul', 'Купола Стамбула', 'İstanbul kubbeleri', 'Kubah Istanbul', 'इस्तांबुल के गुंबद', 'قباب إسطنبول']],
    mathschool: [2, 0, '#fff8ee', 0, '', ['さんすう教室', 'Maths classroom', '算术教室', '算術教室', '산수 교실', 'Aula de mates', 'Classe de maths', 'Sala de matemática', 'Rechenklasse', 'Класс арифметики', 'Matematik sınıfı', 'Kelas matematika', 'गणित की कक्षा', 'فصل الحساب']],
    chessgarden: [2, 0, '#f4f8ff', 0, '', ['チェスの庭', 'Chess garden', '国际象棋花园', '西洋棋花園', '체스 정원', 'Jardín de ajedrez', 'Jardin des échecs', 'Jardim de xadrez', 'Schachgarten', 'Шахматный сад', 'Satranç bahçesi', 'Taman catur', 'शतरंज का बगीचा', 'حديقة الشطرنج']],
    boardgamecafe: [2, 0, '#fff8f2', 0, '', ['ボードゲームカフェ', 'Board game café', '桌游咖啡馆', '桌遊咖啡館', '보드게임 카페', 'Café de juegos de mesa', 'Café jeux de société', 'Café de jogos de tabuleiro', 'Brettspielcafé', 'Кафе настольных игр', 'Kutu oyunu kafesi', 'Kafe permainan papan', 'बोर्ड गेम कैफ़े', 'مقهى ألعاب الطاولة']],
    puzzlelab: [2, 0, '#f6f9ff', 0, '', ['パズル研究所', 'Puzzle lab', '谜题研究所', '謎題研究所', '퍼즐 연구소', 'Laboratorio de puzles', 'Labo des puzzles', 'Laboratório de quebra-cabeças', 'Rätsellabor', 'Лаборатория головоломок', 'Bulmaca laboratuvarı', 'Lab teka-teki', 'पहेली प्रयोगशाला', 'مختبر الألغاز']],
    stargazing: [2, 0, '#151a40', 1, '', ['望遠鏡の星見', 'Stargazing', '望远镜观星', '望遠鏡觀星', '망원경 별 보기', 'Observar estrellas', 'Observation des étoiles', 'Observar estrelas', 'Sternegucken', 'Наблюдение звёзд', 'Yıldız gözlemi', 'Mengamati bintang', 'तारों को निहारना', 'رصد النجوم']],
    concert: [2, 0, '#3a2f6a', 1, '', ['ピアノの音楽会', 'Piano concert', '钢琴音乐会', '鋼琴音樂會', '피아노 음악회', 'Concierto de piano', 'Concert de piano', 'Concerto de piano', 'Klavierkonzert', 'Фортепианный концерт', 'Piyano konseri', 'Konser piano', 'पियानो संगीत सभा', 'حفل البيانو']],
    festival: [2, 0, '#2a2a60', 1, '', ['金魚すくいの縁日', 'Goldfish fair', '捞金鱼庙会', '撈金魚廟會', '금붕어 건지기 축제', 'Feria de los peces', 'Fête des poissons rouges', 'Feira dos peixinhos', 'Goldfischfest', 'Ярмарка с рыбками', 'Japon balığı panayırı', 'Pasar ikan mas', 'सुनहरी मछली मेला', 'مهرجان السمك الذهبي']],
    lighthouse: [2, 0, '#eaf8ff', 0, '', ['岬の灯台', 'Cape lighthouse', '海角灯塔', '海角燈塔', '곶의 등대', 'Faro del cabo', 'Phare du cap', 'Farol do cabo', 'Leuchtturm am Kap', 'Маяк на мысу', 'Burun feneri', 'Mercusuar tanjung', 'अंतरीप का प्रकाशस्तंभ', 'منارة الرأس']],
    castle: [2, 0, '#fff4f8', 0, '', ['丘の上のお城', 'Hilltop castle', '山丘城堡', '山丘城堡', '언덕 위의 성', 'Castillo en la colina', 'Château sur la colline', 'Castelo na colina', 'Burg auf dem Hügel', 'Замок на холме', 'Tepedeki şato', 'Kastil di bukit', 'पहाड़ी का किला', 'قلعة على التل']],
    nightmarket: [2, 0, '#20204a', 1, '', ['ちょうちんの夜市', 'Lantern night market', '灯笼夜市', '燈籠夜市', '등롱 야시장', 'Mercado nocturno', 'Marché de nuit', 'Mercado noturno', 'Nachtmarkt', 'Ночной рынок', 'Gece pazarı', 'Pasar malam', 'रात का बाज़ार', 'سوق الليل']],
    orchard: [2, 0, '#fff8ec', 0, '', ['りんごの果樹園', 'Apple orchard', '苹果园', '蘋果園', '사과 과수원', 'Huerto de manzanos', 'Verger de pommiers', 'Pomar de maçãs', 'Apfelgarten', 'Яблоневый сад', 'Elma bahçesi', 'Kebun apel', 'सेब का बाग़', 'بستان التفاح']],
    snowmountain: [2, 0, '#f2f6ff', 0, '', ['雪山の山小屋', 'Snowy mountain lodge', '雪山小屋', '雪山小屋', '설산 산장', 'Refugio nevado', 'Chalet enneigé', 'Chalé na neve', 'Berghütte im Schnee', 'Горный приют', 'Karlı dağ kulübesi', 'Pondok gunung salju', 'बर्फ़ीली पहाड़ी कुटिया', 'كوخ الجبل الثلجي']],
    harbor: [2, 0, '#f2fbff', 0, '', ['船の出る港', 'Harbour departure', '启航港口', '啟航港口', '배가 떠나는 항구', 'Puerto de salida', 'Port du départ', 'Porto de partida', 'Hafenabfahrt', 'Отплытие из гавани', 'Kalkış limanı', 'Pelabuhan keberangkatan', 'बंदरगाह से प्रस्थान', 'ميناء الإبحار']],
    hanami: [3, 0, '#fff8fb', 0, 'petals', ['花吹雪のお花見', 'Cherry blossom picnic', '樱吹雪赏花', '櫻吹雪賞花', '벚꽃 꽃놀이', 'Picnic bajo los cerezos', 'Pique-nique sous les cerisiers', 'Piquenique das cerejeiras', 'Kirschblütenpicknick', 'Пикник под сакурой', 'Kiraz çiçeği pikniği', 'Piknik sakura', 'चेरी फूलों की पिकनिक', 'نزهة أزهار الكرز']],
    tanabata: [3, 0, '#151a48', 1, 'sparkle', ['七夕の天の川', 'Tanabata Milky Way', '七夕银河', '七夕銀河', '칠석 은하수', 'Vía Láctea de Tanabata', 'Voie lactée de Tanabata', 'Via Láctea de Tanabata', 'Tanabata-Milchstraße', 'Млечный Путь Танабаты', 'Tanabata Samanyolu', 'Bima Sakti Tanabata', 'तनाबाता आकाशगंगा', 'درب التبانة في تاناباتا']],
    halloween: [3, 0, '#3a2560', 1, 'sparks', ['かぼちゃのハロウィン', 'Pumpkin Halloween', '南瓜万圣节', '南瓜萬聖節', '호박 핼러윈', 'Halloween de calabazas', 'Halloween des citrouilles', 'Halloween das abóboras', 'Kürbis-Halloween', 'Тыквенный Хэллоуин', 'Balkabaklı Cadılar Bayramı', 'Halloween labu', 'कद्दू हैलोवीन', 'هالوين القرع']],
    starryferris: [3, 0, '#1c1d50', 1, 'sparkle', ['星空の観覧車', 'Starry Ferris wheel', '星空摩天轮', '星空摩天輪', '별하늘 관람차', 'Noria estrellada', 'Grande roue étoilée', 'Roda-gigante estrelada', 'Sternenriesenrad', 'Колесо под звёздами', 'Yıldızlı dönme dolap', 'Bianglala berbintang', 'तारों भरा झूला', 'عجلة النجوم']],
    moonboat: [3, 0, '#1a2050', 1, 'sparkle', ['三日月のボート', 'Crescent moon boat', '月牙小船', '月牙小船', '초승달 배', 'Barca de la luna', 'Barque de lune', 'Barco da lua', 'Mondsichelboot', 'Лодка-месяц', 'Hilal kayık', 'Perahu bulan sabit', 'अर्धचंद्र की नाव', 'قارب الهلال']],
    santorini: [3, 0, '#eaf8ff', 0, 'sparkle', ['サントリーニの白い家', 'Santorini white houses', '圣托里尼白屋', '聖托里尼白屋', '산토리니 하얀 집', 'Casas blancas de Santorini', 'Maisons blanches de Santorin', 'Casas brancas de Santorini', 'Weiße Häuser auf Santorin', 'Белые дома Санторини', 'Santorini beyaz evleri', 'Rumah putih Santorini', 'सैंटोरिनी के सफ़ेद घर', 'بيوت سانتوريني البيضاء']],
    cardcastle: [3, 0, '#2a2560', 1, 'sparkle', ['トランプのお城', 'Card castle', '扑克牌城堡', '撲克牌城堡', '트럼프 카드 성', 'Castillo de naipes', 'Château de cartes', 'Castelo de cartas', 'Kartenschloss', 'Карточный замок', 'İskambil şatosu', 'Istana kartu', 'ताश का महल', 'قلعة الورق']],
    museum: [3, 0, '#f4f8ff', 0, 'sparkle', ['ゲームの博物館', 'Game museum', '游戏博物馆', '遊戲博物館', '게임 박물관', 'Museo de juegos', 'Musée des jeux', 'Museu de jogos', 'Spielemuseum', 'Музей игр', 'Oyun müzesi', 'Museum permainan', 'खेल संग्रहालय', 'متحف الألعاب']],
    campfire: [3, 0, '#1c2440', 1, 'sparks', ['森のキャンプファイヤー', 'Forest campfire', '森林篝火', '森林營火', '숲속 캠프파이어', 'Fogata en el bosque', 'Feu de camp en forêt', 'Fogueira na floresta', 'Lagerfeuer im Wald', 'Костёр в лесу', 'Orman kamp ateşi', 'Api unggun hutan', 'जंगल में अलाव', 'نار المخيم في الغابة']],
    parade: [3, 0, '#fff4f8', 0, 'confetti', ['数字のパレード', 'Number parade', '数字游行', '數字遊行', '숫자 퍼레이드', 'Desfile de números', 'Parade des chiffres', 'Desfile dos números', 'Zahlenparade', 'Парад цифр', 'Sayı geçidi', 'Parade angka', 'अंकों की परेड', 'موكب الأرقام']],
    bubbles: [3, 0, '#fff4fb', 0, 'bubbles', ['しゃぼん玉の公園', 'Bubble park', '肥皂泡公园', '肥皂泡公園', '비눗방울 공원', 'Parque de pompas', 'Parc à bulles', 'Parque das bolhas', 'Seifenblasenpark', 'Парк мыльных пузырей', 'Köpük parkı', 'Taman gelembung', 'बुलबुलों का पार्क', 'حديقة الفقاعات']],
    jellyfish: [3, 0, '#0e2a4a', 1, 'jelly', ['クラゲの海', 'Jellyfish sea', '水母之海', '水母之海', '해파리 바다', 'Mar de medusas', 'Mer des méduses', 'Mar das águas-vivas', 'Quallenmeer', 'Море медуз', 'Denizanası denizi', 'Laut ubur-ubur', 'जेलीफ़िश का सागर', 'بحر قناديل البحر']],
    meteorshower: [3, 0, '#1a1840', 1, 'meteors+sparkle', ['流星群の夜', 'Meteor shower night', '流星雨之夜', '流星雨之夜', '유성우의 밤', 'Noche de lluvia de estrellas', 'Nuit des étoiles filantes', 'Noite de chuva de meteoros', 'Sternschnuppennacht', 'Ночь звездопада', 'Meteor yağmuru gecesi', 'Malam hujan meteor', 'उल्कावर्षा की रात', 'ليلة زخات الشهب']],
    clockwork: [3, 0, '#fff8ec', 0, 'sparkle', ['歯車の時計塔', 'Clockwork tower', '齿轮钟楼', '齒輪鐘樓', '톱니바퀴 시계탑', 'Torre de engranajes', 'Tour à rouages', 'Torre de engrenagens', 'Zahnrad-Uhrturm', 'Часовая башня', 'Dişli saat kulesi', 'Menara jam roda gigi', 'गियर वाला घंटाघर', 'برج الساعة ذو التروس']],
    xmas: [4, 0, '#1c2a50', 1, 'snow+sparkle', ['クリスマスの夜', 'Christmas night', '圣诞之夜', '聖誕之夜', '크리스마스 밤', 'Noche de Navidad', 'Nuit de Noël', 'Noite de Natal', 'Weihnachtsnacht', 'Рождественская ночь', 'Noel gecesi', 'Malam Natal', 'क्रिसमस की रात', 'ليلة عيد الميلاد']],
    aurora: [4, 0, '#0e1838', 1, 'aurora+sparkle', ['オーロラの夜', 'Aurora night', '极光之夜', '極光之夜', '오로라의 밤', 'Noche de auroras', 'Nuit d’aurore', 'Noite de aurora', 'Polarlichtnacht', 'Ночь северного сияния', 'Kutup ışığı gecesi', 'Malam aurora', 'ध्रुवीय ज्योति की रात', 'ليلة الشفق القطبي']],
    rainbowbridge: [4, 0, '#fff4f8', 0, 'confetti+sparkle', ['虹の橋', 'Rainbow bridge', '彩虹桥', '彩虹橋', '무지개 다리', 'Puente arcoíris', 'Pont arc-en-ciel', 'Ponte arco-íris', 'Regenbogenbrücke', 'Радужный мост', 'Gökkuşağı köprüsü', 'Jembatan pelangi', 'इंद्रधनुष पुल', 'جسر قوس قزح']],
    skywhale: [4, 0, '#fff0f6', 0, 'bubbles+sparkle', ['空飛ぶクジラ', 'Sky whale', '天空鲸鱼', '天空鯨魚', '하늘을 나는 고래', 'Ballena del cielo', 'Baleine céleste', 'Baleia do céu', 'Himmelswal', 'Небесный кит', 'Gökyüzü balinası', 'Paus langit', 'आकाश की व्हेल', 'حوت السماء']],
    lanterns: [4, 0, '#1a1d48', 1, 'lanterns+sparkle', ['空にのぼるランタン', 'Rising sky lanterns', '升空天灯', '升空天燈', '하늘로 오르는 등불', 'Farolillos al cielo', 'Lanternes célestes', 'Lanternas no céu', 'Himmelslaternen', 'Небесные фонарики', 'Gökyüzü fenerleri', 'Lentera langit', 'आकाश लालटेनें', 'فوانيس السماء']],
  };
  const list = Object.keys(D);
  const ok = id => !!D[id];
  const rarity = id => ok(id) ? RAR[D[id][0]] : 'R';
  const name = (id, lang) => ok(id) ? D[id][5][Math.max(0, L.indexOf(lang))] : '';
  const thumb = id => BASE + 'img/t/' + id + '.webp?v=' + V;
  const pic = (id, portrait) => BASE + 'img/' + id + (portrait && !D[id][1] ? '-p' : '') + '.webp?v=' + V;
  const info = id => ok(id) ? { id, r: rarity(id), tile: !!D[id][1], page: D[id][2], dark: !!D[id][3], fx: D[id][4] } : null;
  const pool = r => list.filter(id => rarity(id) === r);
  const T = (k, lang, v) => (window.SharedCharsI18n ? SharedCharsI18n.t(k, lang, v) : k);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /* ---------------- styles (once) ---------------- */
  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const css = `
.ssk-bg{position:absolute;inset:0;background-position:center bottom;background-size:cover;background-repeat:no-repeat;pointer-events:none}
.ssk-bg.tile{background-size:256px 256px;background-repeat:repeat;background-position:0 0}
.ssk-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.18),transparent 30%,transparent 70%,rgba(255,255,255,.12))}
.ssk-bg.dark::after{background:linear-gradient(180deg,rgba(10,10,30,.25),transparent 30%,transparent 70%,rgba(10,10,30,.2))}
.ssk-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.ssk-fx i{position:absolute;display:block;will-change:transform,opacity}
html.ssk-paused .ssk-fx i,html.ssk-paused .ssk-fx svg *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.ssk-fx{display:none}}
html.lite .ssk-fx{display:none}
@keyframes sskRise{from{transform:translate(0,0)}to{transform:translate(var(--dx,0),-125vh)}}
@keyframes sskSway{0%,100%{margin-left:-14px}50%{margin-left:14px}}
@keyframes sskFall{from{transform:translate(0,-10vh)}to{transform:translate(var(--dx,0),110vh)}}
@keyframes sskFly{0%{transform:translate(0,0);opacity:0}15%{opacity:1}50%{transform:translate(var(--dx),var(--dy));opacity:.9}85%{opacity:1}100%{transform:translate(0,0);opacity:0}}
@keyframes sskGlow{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes sskMeteor{0%,70%{transform:translate(0,0) rotate(-30deg);opacity:0}72%{opacity:1}86%{transform:translate(-55vw,32vw) rotate(-30deg);opacity:0}100%{opacity:0}}
@keyframes sskTwinkle{0%,100%{transform:scale(.7);opacity:.5}50%{transform:scale(1.15);opacity:1}}
@keyframes sskDraw{0%{stroke-dashoffset:1}60%,85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes sskBurst{0%,8%{transform:scale(.05);opacity:0}12%{opacity:1}45%{transform:scale(1);opacity:.95}70%,100%{transform:scale(1.15);opacity:0}}
.ssk-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(40,30,70,.45);font-family:inherit;padding:12px}
.ssk-sheet{background:#fffaf2;color:#3a2d4d;border-radius:22px;max-width:640px;width:100%;max-height:calc(100dvh - 24px);overflow:auto;box-shadow:0 14px 40px rgba(40,30,70,.3);padding:18px 18px 16px;position:relative}
.ssk-sheet h3{margin:0 0 4px;font-size:19px;text-align:center}
.ssk-sheet .ssk-note{font-size:12.5px;color:#6b5f80;text-align:center;margin:0 0 10px;line-height:1.5}
.ssk-wrap{position:relative;max-width:640px;width:100%;display:flex}
.ssk-x{position:absolute;top:6px;inset-inline-end:6px;z-index:2;width:44px;height:44px;border-radius:50%;border:0;display:grid;place-items:center;background:#f1eadf;color:#3a2d4d;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.ssk-sheet h3{padding:0 44px}
.ssk-tabs{display:flex;gap:6px;justify-content:center;margin:2px 0 12px}
.ssk-tabs button{border:0;border-radius:999px;padding:8px 18px;font-weight:700;font-size:14px;background:#efe7f7;color:#5b4a7a;cursor:pointer}
.ssk-tabs button.on{background:#7a62c9;color:#fff}
.ssk-show{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 12px}
.ssk-show img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;box-shadow:0 3px 8px rgba(40,30,70,.15)}
.ssk-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.ssk-btn{border:0;border-radius:16px;padding:11px 18px;font-weight:700;font-size:15px;background:#7a62c9;color:#fff;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;min-width:132px;box-shadow:0 4px 0 #5a46a0}
.ssk-btn small{font-size:12px;opacity:.9;font-weight:600}
.ssk-btn.ghost{background:#efe7f7;color:#5b4a7a;box-shadow:0 4px 0 #d7cbe8}
.ssk-btn:disabled{opacity:.45;cursor:default}
.ssk-rates{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;font-size:12.5px;margin-top:12px;color:#6b5f80}
.ssk-rar{display:inline-block;border-radius:6px;padding:1px 6px;font-size:11px;font-weight:800;color:#fff;background:#8ec3f0}
.ssk-rar.SR{background:#a9a9c9}.ssk-rar.SSR{background:linear-gradient(135deg,#ffcf5a,#f0a020)}.ssk-rar.UR{background:linear-gradient(135deg,#ff9ad0,#9a7ae0)}
.ssk-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin:8px 0 12px}
.ssk-card{background:#fff;border-radius:14px;padding:6px;text-align:center;box-shadow:0 3px 10px rgba(40,30,70,.12);position:relative;animation:sskPop .45s cubic-bezier(.3,1.5,.5,1) both}
@keyframes sskPop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
.ssk-card img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px;display:block}
.ssk-card b{display:block;font-size:12.5px;margin:4px 0 2px;line-height:1.3}
.ssk-card .ssk-new{position:absolute;top:2px;left:2px;background:#ff6f8f;color:#fff;font-size:10px;font-weight:800;border-radius:6px;padding:1px 5px}
.ssk-card .ssk-dup{font-size:11px;color:#8a7f9a}
.ssk-card button{margin-top:4px;border:0;border-radius:10px;padding:5px 8px;font-size:12px;font-weight:700;background:#efe7f7;color:#5b4a7a;cursor:pointer;width:100%}
.ssk-card.r-SSR{box-shadow:0 0 0 2px #ffcf5a,0 3px 10px rgba(240,160,32,.3)}.ssk-card.r-UR{box-shadow:0 0 0 2px #c89af0,0 3px 14px rgba(154,122,224,.45)}
.ssk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.ssk-pick{border:0;background:#fff;border-radius:14px;padding:6px;cursor:pointer;text-align:center;box-shadow:0 3px 10px rgba(40,30,70,.12);font:inherit;color:inherit}
.ssk-pick img,.ssk-pick .ssk-none{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px;display:block;background:linear-gradient(135deg,#fff4ea,#eef4fb)}
.ssk-pick span{display:block;font-size:12px;font-weight:700;margin-top:4px;line-height:1.3}
.ssk-pick.on{box-shadow:0 0 0 3px #7a62c9}
.ssk-pick.lock img{filter:grayscale(1) brightness(1.1);opacity:.45}
.ssk-pick.lock{cursor:default}
.ssk-try{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 18px);transform:translateX(-50%);z-index:9001;background:#fffaf2;border-radius:20px;padding:10px 12px;display:flex;gap:8px;align-items:center;box-shadow:0 10px 30px rgba(40,30,70,.35);width:min(520px,calc(100vw - 24px))}
.ssk-try b{flex:1;min-width:0;font-size:13px;color:#3a2d4d;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssk-try .ssk-btn{flex:none;min-width:0;padding:9px 14px;font-size:14px;white-space:nowrap}
@media (max-width:760px){.ssk-try{bottom:calc(env(safe-area-inset-bottom) + 78px)}}
.ssk-btns .ssk-btn{white-space:nowrap}
@media (max-width:420px){.ssk-btns .ssk-btn{min-width:0;flex:1}.ssk-res{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}}`;
    const s = document.createElement('style'); s.id = 'ssk-css'; s.textContent = css; document.head.appendChild(s);
    document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('ssk-paused', document.hidden));
  }
  /* ---------------- moving parts ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const balloonSvg = c => `<svg viewBox="0 0 40 60" width="100%" height="100%"><path d="M20 40q-4 10 2 20" stroke="#a89fc8" stroke-width="1.5" fill="none"/><ellipse cx="20" cy="20" rx="15" ry="18" fill="${c}"/><ellipse cx="20" cy="20" rx="12" ry="15" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 2.5"/><ellipse cx="14" cy="12" rx="4" ry="6" fill="#fff" opacity=".45"/><path d="M17 37h6l-3 4z" fill="${c}"/></svg>`;
  function fx(host, kind) {
    const L = document.createElement('div'); L.className = 'ssk-fx'; let h = '';
    if (kind === 'balloons') for (let i = 0; i < 9; i++) { const c = ['#ff9eb8', '#ffe08a', '#9fd8f0', '#c7b3f2', '#9fe0b4'][i % 5], w = rnd(34, 58); h += `<i style="left:${rnd(2, 94)}%;bottom:-90px;width:${w}px;height:${w * 1.5}px;--dx:${rnd(-80, 80)}px;animation:sskRise ${rnd(16, 26)}s linear ${-rnd(0, 26)}s infinite">${balloonSvg(c)}</i>`; }
    if (kind === 'snow') for (let i = 0; i < 46; i++) { const r = rnd(4, 10); h += `<i style="left:${rnd(0, 100)}%;top:0;width:${r}px;height:${r}px;border-radius:50%;background:#fff;opacity:${rnd(.6, .95).toFixed(2)};box-shadow:0 0 3px rgba(255,255,255,.8);--dx:${rnd(-60, 60)}px;animation:sskFall ${rnd(9, 18)}s linear ${-rnd(0, 18)}s infinite"></i>`; }
    if (kind === 'fireflies') for (let i = 0; i < 26; i++) { const r = rnd(5, 9); h += `<i style="left:${rnd(4, 96)}%;top:${rnd(40, 92)}%;width:${r}px;height:${r}px;border-radius:50%;background:#fff7a0;box-shadow:0 0 10px 4px rgba(255,240,120,.55);--dx:${rnd(-70, 70)}px;--dy:${rnd(-60, 40)}px;animation:sskFly ${rnd(7, 13)}s ease-in-out ${-rnd(0, 13)}s infinite"></i>`; }
    if (kind === 'meteors') for (let i = 0; i < 4; i++) h += `<i style="left:${rnd(55, 100)}%;top:${rnd(2, 30)}%;width:160px;height:3px;border-radius:3px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));animation:sskMeteor ${rnd(6, 10)}s ease-in ${-rnd(0, 10)}s infinite"></i>`;
    if (kind === 'constellation') {
      const P = [[18, 30], [27, 18], [38, 26], [47, 14], [58, 24], [66, 36], [76, 22], [84, 32]];
      h += `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><path d="M${P.map(p => p.join(' ')).join('L')}" pathLength="1" fill="none" stroke="#ffe08a" stroke-width=".35" stroke-linecap="round" stroke-dasharray="1" style="animation:sskDraw 9s ease-in-out infinite"/>${P.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff3c8" style="transform-origin:${x}px ${y}px;animation:sskTwinkle ${rnd(2, 3.5).toFixed(2)}s ease-in-out ${-k * .4}s infinite"/>`).join('')}</svg>`;
      for (let i = 0; i < 18; i++) { const r = rnd(3, 6); h += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 70)}%;width:${r}px;height:${r}px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:sskTwinkle ${rnd(1.8, 4)}s ease-in-out ${-rnd(0, 4)}s infinite"></i>`; }
    }
    if (kind === 'fireworks') for (let i = 0; i < 6; i++) { const c = ['#ff9eb8', '#ffe08a', '#9fd8f0', '#c7b3f2', '#9fe0b4', '#ffb36b'][i], s = rnd(140, 230), d = rnd(4.5, 6.5); h += `<i style="left:${rnd(8, 80)}%;top:${rnd(6, 40)}%;width:${s}px;height:${s}px;animation:sskBurst ${d}s ease-out ${-rnd(0, d)}s infinite"><svg viewBox="-50 -50 100 100" width="100%" height="100%">${[...Array(14).keys()].map(k => { const a = k / 14 * Math.PI * 2; return `<path d="M${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)}L${(Math.cos(a) * 44).toFixed(1)} ${(Math.sin(a) * 44).toFixed(1)}" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="5 4"/><circle cx="${(Math.cos(a) * 46).toFixed(1)}" cy="${(Math.sin(a) * 46).toFixed(1)}" r="3" fill="${c}"/>`; }).join('')}<text x="0" y="8" font-size="22" font-weight="800" text-anchor="middle" fill="${c}" font-family="Fredoka,sans-serif">${'123456789'[Math.floor(Math.random() * 9)]}</text></svg></i>`; }
    if (kind === 'petals' || kind === 'leaves') for (let i = 0; i < 26; i++) { const w = rnd(10, 18), c = kind === 'petals' ? ['#ffc2d2', '#ffd9e4', '#fff'][i % 3] : ['#ff9e7a', '#ffc46b', '#ff7a6a'][i % 3]; h += `<i style="left:${rnd(0, 100)}%;top:0;width:${w}px;height:${(w * .7).toFixed(1)}px;border-radius:${kind === 'petals' ? '80% 10% 80% 10%' : '50% 0'};background:${c};opacity:.9;--dx:${rnd(-160, 60)}px;animation:sskFall ${rnd(10, 18)}s linear ${-rnd(0, 18)}s infinite"></i>`; }
    if (kind === 'sparkle') for (let i = 0; i < 22; i++) { const r = rnd(8, 16); h += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 72)}%;width:${r}px;height:${r}px;animation:sskTwinkle ${rnd(1.8, 4)}s ease-in-out ${-rnd(0, 4)}s infinite"><svg viewBox="-10 -10 20 20" width="100%" height="100%"><path d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10z" fill="${['#fff8c8', '#ffffff', '#ffe08a'][i % 3]}"/></svg></i>`; }
    if (kind === 'sparks') for (let i = 0; i < 22; i++) { const r = rnd(3, 6); h += `<i style="left:${rnd(30, 70)}%;bottom:${rnd(4, 20)}%;width:${r}px;height:${r}px;border-radius:50%;background:#ffc46b;box-shadow:0 0 8px 3px rgba(255,180,80,.55);--dx:${rnd(-120, 120)}px;animation:sskRise ${rnd(6, 11)}s ease-out ${-rnd(0, 11)}s infinite"></i>`; }
    if (kind === 'confetti') for (let i = 0; i < 36; i++) { const w = rnd(7, 12); h += `<i style="left:${rnd(0, 100)}%;top:0;width:${w}px;height:${(w * 1.6).toFixed(1)}px;border-radius:2px;background:${['#ff9eb8', '#ffe08a', '#9fd8f0', '#c7b3f2', '#9fe0b4', '#ffb36b'][i % 6]};--dx:${rnd(-80, 80)}px;animation:sskFall ${rnd(7, 13)}s linear ${-rnd(0, 13)}s infinite"></i>`; }
    if (kind === 'bubbles') for (let i = 0; i < 18; i++) { const r = rnd(18, 46); h += `<i style="left:${rnd(0, 96)}%;bottom:-60px;width:${r}px;height:${r}px;border-radius:50%;border:2px solid rgba(255,255,255,.85);background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.8),rgba(200,230,255,.15) 40%,rgba(255,200,240,.12));--dx:${rnd(-80, 80)}px;animation:sskRise ${rnd(12, 22)}s linear ${-rnd(0, 22)}s infinite"></i>`; }
    if (kind === 'jelly') for (let i = 0; i < 7; i++) { const w = rnd(40, 70), c = ['#c7b3f2', '#9fd8f0', '#ffb3c7'][i % 3]; h += `<i style="left:${rnd(2, 92)}%;bottom:-120px;width:${w}px;height:${w * 1.5}px;opacity:.85;--dx:${rnd(-40, 40)}px;animation:sskRise ${rnd(22, 34)}s ease-in-out ${-rnd(0, 34)}s infinite"><svg viewBox="0 0 40 60" width="100%" height="100%"><path d="M2 20a18 18 0 0 1 36 0z" fill="${c}"/><path d="M8 20q-4 10 0 20t0 18M16 20q-4 10 0 20t0 16M24 20q4 10 0 20t0 16M32 20q4 10 0 20t0 18" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></i>`; }
    if (kind === 'lanterns') for (let i = 0; i < 14; i++) { const w = rnd(22, 40); h += `<i style="left:${rnd(2, 94)}%;bottom:-80px;width:${w}px;height:${(w * 1.3).toFixed(1)}px;border-radius:30% 30% 40% 40%;background:linear-gradient(#ffd27a,#ff9e5a);box-shadow:0 0 18px 6px rgba(255,190,90,.45);--dx:${rnd(-60, 60)}px;animation:sskRise ${rnd(20, 32)}s linear ${-rnd(0, 32)}s infinite"></i>`; }
    if (kind === 'aurora') h += ['#7af0c0', '#9ad8ff', '#c89aff'].map((c, i) => `<i style="left:-10%;top:${4 + i * 9}%;width:120%;height:22%;border-radius:50%;background:linear-gradient(90deg,transparent,${c},transparent);filter:blur(18px);opacity:.5;animation:sskSway ${9 + i * 3}s ease-in-out ${-i * 2}s infinite,sskGlow ${7 + i * 2}s ease-in-out infinite"></i>`).join('');
    L.innerHTML = h; host.appendChild(L);
  }
  /* draw a skin into el (position:fixed/absolute host). '' empties it */
  function layer(el, id) {
    if (!el) return; style();
    el.querySelectorAll('.ssk-bg,.ssk-fx').forEach(x => x.remove());
    if (!ok(id)) return;
    const I = info(id), portrait = innerHeight > innerWidth * 1.15;
    const b = document.createElement('div'); b.className = 'ssk-bg' + (I.tile ? ' tile' : '') + (I.dark ? ' dark' : '');
    b.style.backgroundColor = I.page; b.style.backgroundImage = `url(${pic(id, portrait)})`;
    el.appendChild(b);
    if (I.fx) I.fx.split('+').forEach(k => fx(el, k));
  }
  /* ---------------- the skin gacha ---------------- */
  const RATES = [['UR', .02], ['SSR', .08], ['SR', .3], ['R', .6]];
  function roll(minSR) { const rs = minSR ? RATES.filter(([r]) => r !== 'R') : RATES; let x = Math.random() * rs.reduce((a, [, p]) => a + p, 0); for (const [r, p] of rs) { if (x < p) { const P = pool(r); return P[Math.floor(Math.random() * P.length)]; } x -= p; } const P = pool('R'); return P[0]; }
  let ov = null, ovCtx = null, hist = false, skipPop = false, backT = 0, myId = '', pushT = 0;
  // a sheet: close button fixed in its corner (outside the scrolling part), outside tap, Esc and back close it
  function close(how) {
    if (ov) { ov.remove(); ov = null; }
    if (how === 'pop') { hist = false; return; }
    clearTimeout(backT);
    clearTimeout(pushT);
    if (hist) backT = setTimeout(() => { if (!ov && hist) { hist = false; if (history.state && history.state.mTop === myId) { skipPop = true; window.__mPend = (window.__mPend || 0) + 1; history.back(); } } }, 90);
  }
  const dismiss = how => { const c = ovCtx; close(how); c && c.onClose && c.onClose(); };
  function sheet(html, ctx) {
    style(); if (ov) { ov.remove(); ov = null; } clearTimeout(backT); ovCtx = ctx;
    ov = document.createElement('div'); ov.className = 'ssk-ov'; ov.setAttribute('dir', ctx.lang === 'ar' ? 'rtl' : 'ltr');
    const xl = T('x', ctx.lang);
    ov.innerHTML = `<div class="ssk-wrap"><div class="ssk-sheet" role="dialog" aria-modal="true">${html}</div><button type="button" class="ssk-x" aria-label="${esc(xl)}" title="${esc(xl)}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.ssk-x')) dismiss(); });
    document.body.appendChild(ov);
    // pushed a moment later: the game's own modal may have just asked the history to step back (closing itself)
    if (!hist) { clearTimeout(pushT); const tryPush = () => { if (!ov || hist) return; if (window.__mPend > 0) { pushT = setTimeout(tryPush, 60); return; } try { myId = 'ssk' + Date.now(); history.pushState(Object.assign({}, history.state, { sskOv: myId, mTop: myId }), ''); hist = true; } catch (e) {} }; pushT = setTimeout(tryPush, 120); }
    return ov;
  }
  addEventListener('popstate', e => {
    if (skipPop) { skipPop = false; window.__mPend = Math.max(0, (window.__mPend || 0) - 1); e.stopImmediatePropagation(); return; }
    if (!hist || (history.state && history.state.sskOv === myId)) return;
    hist = false; if (ov) { e.stopImmediatePropagation(); dismiss('pop'); }
  }, true);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (window.SharedTalk && SharedTalk.isOpen)) return;
    if (ov) { e.preventDefault(); e.stopImmediatePropagation(); dismiss(); return; }
    const bar = document.querySelector('.ssk-try [data-b]'); if (bar) { e.preventDefault(); e.stopImmediatePropagation(); bar.click(); }
  }, true);
  const coin = '<svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align:-2px"><circle cx="12" cy="12" r="10" fill="#ffcf3f" stroke="#d08a10" stroke-width="1.2"/><path d="M12 7.2l1.4 2.9 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5z" fill="#fff"/></svg>';
  const fmt = n => Math.round(n).toLocaleString('en');
  function openGacha(ctx) {
    const lg = ctx.lang, own = ctx.owned(), have = list.filter(id => own[id]).length;
    const sample = ['fireworks', 'snowvillage', 'spring'];
    sheet(`${ctx.tabs ? `<div class="ssk-tabs"><button data-t="ch">${esc(T('sk.tab.ch', lg))}</button><button class="on" data-t="sk">${esc(T('sk.tab.sk', lg))}</button></div>` : ''}
      <h3>${esc(T('sk.title', lg))}</h3><p class="ssk-note">${esc(T('sk.note', lg))}</p>
      <div class="ssk-show">${sample.map(id => `<img src="${thumb(id)}" alt="${esc(name(id, lg))}">`).join('')}</div>
      <p class="ssk-note">${coin} ${fmt(ctx.pts())} · ${esc(T('sk.owned', lg, { n: have, m: list.length }))}</p>
      <div class="ssk-btns"><button class="ssk-btn" data-n="1" ${ctx.pts() < ctx.cost ? 'disabled' : ''}>${esc(T('sk.one', lg))}<small>${coin} ${fmt(ctx.cost)}</small></button><button class="ssk-btn" data-n="10" ${ctx.pts() < ctx.cost10 ? 'disabled' : ''}>${esc(T('sk.ten', lg))}<small>${coin} ${fmt(ctx.cost10)}</small></button><button class="ssk-btn ghost" data-pick>${esc(T('sk.picker', lg))}</button></div>
      <p class="ssk-note" style="margin-top:8px">${esc(T('sk.tennote', lg))}</p>
      <div class="ssk-rates">${RATES.map(([r, p]) => `<span><span class="ssk-rar ${r}">${r}</span> ${(p * 100).toFixed(0)}%</span>`).join('')}</div>`, ctx);
    ov.querySelectorAll('[data-t=ch]').forEach(b => b.onclick = () => { close(); ctx.toChars && ctx.toChars(); });
    ov.querySelector('[data-pick]').onclick = () => openPicker(ctx);
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => pull(ctx, +b.dataset.n));
  }
  function pull(ctx, n) {
    const cost = n === 10 ? ctx.cost10 : ctx.cost; if (!ctx.pay(cost)) return;
    const own = Object.assign({}, ctx.owned()), res = [];
    for (let k = 0; k < n; k++) res.push(roll(false));
    if (n === 10 && !res.some(id => rarity(id) !== 'R')) res[9] = roll(true);
    let back = 0; const out = res.map(id => { const isNew = !own[id]; own[id] = 1; const rf = isNew ? 0 : (ctx.dup[rarity(id)] || 0); back += rf; return { id, isNew, rf }; });
    ctx.add(res); if (back) ctx.refund(back); ctx.onChange && ctx.onChange();
    const lg = ctx.lang;
    sheet(`<h3>${esc(T('sk.title', lg))}</h3><p class="ssk-note">${esc(T('sk.trynote', lg))}</p><div class="ssk-res">${out.map((o, k) => `<div class="ssk-card r-${rarity(o.id)}" style="animation-delay:${k * .07}s">${o.isNew ? `<span class="ssk-new">NEW</span>` : ''}<img src="${thumb(o.id)}" alt=""><span class="ssk-rar ${rarity(o.id)}">${rarity(o.id)}</span><b>${esc(name(o.id, lg))}</b>${o.isNew ? '' : `<span class="ssk-dup">${coin} +${fmt(o.rf)}</span>`}<button data-try="${o.id}">${esc(T('sk.try', lg))}</button></div>`).join('')}</div>
      <div class="ssk-btns"><button class="ssk-btn ghost" data-again>${esc(T('sk.again', lg))}</button><button class="ssk-btn" data-ok>OK</button></div>`, ctx);
    ov.querySelectorAll('[data-try]').forEach(b => b.onclick = () => tryOn(ctx, b.dataset.try));
    ov.querySelector('[data-again]').onclick = () => openGacha(ctx);
    ov.querySelector('[data-ok]').onclick = () => { close(); ctx.onClose && ctx.onClose(); };
  }
  /* try a skin on: the page behind shows it; a bar asks to keep it or go back */
  function tryOn(ctx, id) {
    close(); ctx.preview(id);
    const old = document.querySelector('.ssk-try'); if (old) old.remove();
    const bar = document.createElement('div'); bar.className = 'ssk-try'; bar.setAttribute('dir', ctx.lang === 'ar' ? 'rtl' : 'ltr');
    bar.innerHTML = `<b>${esc(name(id, ctx.lang))}</b><button class="ssk-btn ghost" data-b>${esc(T('sk.back', ctx.lang))}</button><button class="ssk-btn" data-w>${esc(T('sk.wear', ctx.lang))}</button>`;
    document.body.appendChild(bar);
    bar.querySelector('[data-b]').onclick = () => { bar.remove(); ctx.preview(ctx.worn()); };
    bar.querySelector('[data-w]').onclick = () => { bar.remove(); ctx.wear(id); };
  }
  function openPicker(ctx) {
    const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
    sheet(`<h3>${esc(T('sk.picker', lg))}</h3><p class="ssk-note">${esc(T('sk.note', lg))}</p><div class="ssk-grid"><button class="ssk-pick ${!cur ? 'on' : ''}" data-id=""><span class="ssk-none"></span><span>${esc(T('sk.none', lg))}</span></button>${list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0)).map(id => `<button class="ssk-pick ${own[id] ? '' : 'lock'} ${id === cur ? 'on' : ''}" data-id="${id}" ${own[id] ? '' : 'disabled'}><img src="${thumb(id)}" alt="" loading="lazy"><span><span class="ssk-rar ${rarity(id)}">${rarity(id)}</span> ${own[id] ? esc(name(id, lg)) : '？？？'}</span></button>`).join('')}</div>
      <div class="ssk-btns" style="margin-top:12px"><button class="ssk-btn ghost" data-ga>${esc(T('sk.title', lg))}</button></div>`, ctx);
    ov.querySelectorAll('.ssk-pick:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.id); openPicker(ctx); });
    ov.querySelector('[data-ga]').onclick = () => openGacha(ctx);
  }
  /* the collection's skin tab (each game's 図鑑): every skin, owned ones in colour, the worn one ringed; tap = wear (again = the usual) */
  function bookHtml(ctx) {
    style(); const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn(), have = list.filter(id => own[id]).length;
    const order = ['UR', 'SSR', 'SR', 'R'];
    return `<p class="ssk-note">${esc(T('sk.note', lg))} · ${esc(T('sk.owned', lg, { n: have, m: list.length }))}</p><div class="ssk-grid"><button class="ssk-pick ${!cur ? 'on' : ''}" data-skw=""><span class="ssk-none"></span><span>${esc(T('sk.none', lg))}</span></button>${list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || order.indexOf(rarity(a)) - order.indexOf(rarity(b))).map(id => `<button class="ssk-pick ${own[id] ? '' : 'lock'} ${id === cur ? 'on' : ''}" data-skw="${id}" ${own[id] ? '' : 'disabled'}><img src="${thumb(id)}" alt="" loading="lazy"><span><span class="ssk-rar ${rarity(id)}">${rarity(id)}</span> ${own[id] ? esc(name(id, lg)) : '？？？'}</span></button>`).join('')}</div>`;
  }
  function wireBook(host, ctx, redraw) { host.querySelectorAll('[data-skw]:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.skw); redraw && redraw(); }); }
  // the worn skin, mirrored for the first paint of any of the games
  const MIRROR = 'shared-skin';
  const mirror = id => { try { localStorage.setItem(MIRROR, id || ''); } catch (e) {} };
  window.SharedSkins = { list, info, name, rarity, thumb, pic, pool, layer, openGacha, openPicker, tryOn, close, mirror, bookHtml, wireBook, style, RATES, V };
})();
