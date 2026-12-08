/* ブラックホールさがし — its own skins (2026-12-09 ユーザー「ブラックホール探しのスキンも雰囲気と合わないので、こちら専用のスキンを
   用意してガチャで出せるようにしてほしい」; the same way as ひとふでライン / キノコスイーパー: the gacha gives characters and skins of this
   game, the shared skins are not used here).
   A skin is a place under the night sky (an observatory, dunes, a shore, snowy peaks, a lake, rooftops, the Moon, an orbit, a ringed
   planet, a nebula, a galaxy, an event horizon) in one colour: the picture behind home / the stages / the board, the page's hue, and
   the board's sky (its chart, its brass ring and its light). The first starter, 星図めぐり, keeps the game's own skies that change every
   ten stages. The SSR / UR ones add moving things (shooting stars, an aurora, a comet, satellites, twinkling stars, a pulsar's beams,
   matter falling round a black hole, glowing surf, fireflies, lightning, a breathing corona) as CSS (transform / opacity only).
   72 skins: 4 starters + 68 from the gacha (R 26 · SR 23 · SSR 13 · UR 6).
   2026-12-09 ユーザー「ベクター感、線丸出しでレベルが低いスキンがあるので、一定以上の品質を担保してください。スキン数は倍欲しいです」:
   the pictures are no longer SVG shapes but paintings made on a canvas by skinart.js (noise, light and haze per pixel, no outlines);
   painted when the page is idle and kept in the browser's cache (Cache Storage), so the next visit shows them at once.
   API (meta.js / app.js): BHSkins.list / starters / info(id) / scene(id) / name(id, lang) / rarity(id) / thumb(id) / thumbTag(id) /
     fillThumbs() / pool(r) /
     layer(el, id) / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
   ctx = { lang, game, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// places: [names in the 14 languages]
const PLACE = {
  obs: ['天文台', 'Observatory', '天文台', '天文台', '천문대', 'Observatorio', 'Observatoire', 'Observatório', 'Sternwarte', 'Обсерватория', 'Gözlemevi', 'Observatorium', 'वेधशाला', 'مرصد'],
  sea: ['海辺', 'Seashore', '海边', '海邊', '바닷가', 'Orilla del mar', 'Rivage', 'Beira-mar', 'Meeresufer', 'Морской берег', 'Deniz kıyısı', 'Tepi laut', 'समुद्र तट', 'شاطئ'],
  dune: ['砂丘', 'Dunes', '沙丘', '沙丘', '사구', 'Dunas', 'Dunes', 'Dunas', 'Dünen', 'Дюны', 'Kum tepeleri', 'Bukit pasir', 'रेत के टीले', 'كثبان'],
  peak: ['雪山', 'Snowy peaks', '雪山', '雪山', '설산', 'Cumbres nevadas', 'Cimes enneigées', 'Picos nevados', 'Schneegipfel', 'Снежные пики', 'Karlı zirveler', 'Puncak bersalju', 'बर्फ़ीली चोटियाँ', 'قمم مثلجة'],
  lake: ['湖', 'Lake', '湖泊', '湖泊', '호수', 'Lago', 'Lac', 'Lago', 'See', 'Озеро', 'Göl', 'Danau', 'झील', 'بحيرة'],
  city: ['街の屋根', 'Rooftops', '屋顶', '屋頂', '지붕 위', 'Azoteas', 'Toits', 'Telhados', 'Dächer', 'Крыши', 'Çatılar', 'Atap kota', 'छतें', 'أسطح المدينة'],
  moon: ['月面', 'Lunar surface', '月面', '月面', '달 표면', 'Superficie lunar', 'Surface lunaire', 'Superfície lunar', 'Mondoberfläche', 'Поверхность Луны', 'Ay yüzeyi', 'Permukaan bulan', 'चंद्र सतह', 'سطح القمر'],
  orbit: ['軌道', 'Orbit', '轨道', '軌道', '궤도', 'Órbita', 'Orbite', 'Órbita', 'Umlaufbahn', 'Орбита', 'Yörünge', 'Orbit', 'कक्षा', 'مدار'],
  rings: ['環の惑星', 'Ringed planet', '环状行星', '環狀行星', '고리 행성', 'Planeta anillado', 'Planète à anneaux', 'Planeta com anéis', 'Ringplanet', 'Планета с кольцами', 'Halkalı gezegen', 'Planet bercincin', 'वलय ग्रह', 'كوكب ذو حلقات'],
  nebula: ['星雲', 'Nebula', '星云', '星雲', '성운', 'Nebulosa', 'Nébuleuse', 'Nebulosa', 'Nebel', 'Туманность', 'Bulutsu', 'Nebula', 'नीहारिका', 'سديم'],
  galaxy: ['銀河', 'Galaxy', '星系', '星系', '은하', 'Galaxia', 'Galaxie', 'Galáxia', 'Galaxie', 'Галактика', 'Galaksi', 'Galaksi', 'आकाशगंगा', 'مجرة'],
  forest: ['雪の森', 'Snowy forest', '雪林', '雪林', '눈 덮인 숲', 'Bosque nevado', 'Forêt enneigée', 'Floresta nevada', 'Verschneiter Wald', 'Заснеженный лес', 'Karlı orman', 'Hutan bersalju', 'बर्फ़ीला जंगल', 'غابة مثلجة'],
  canyon: ['峡谷', 'Canyon', '峡谷', '峽谷', '협곡', 'Cañón', 'Canyon', 'Cânion', 'Schlucht', 'Каньон', 'Kanyon', 'Ngarai', 'घाटी', 'وادٍ سحيق'],
  glacier: ['氷河の海', 'Glacier bay', '冰川海湾', '冰川海灣', '빙하의 바다', 'Bahía glaciar', 'Baie glaciaire', 'Baía glacial', 'Gletscherbucht', 'Ледниковый залив', 'Buzul körfezi', 'Teluk gletser', 'हिमनद खाड़ी', 'خليج جليدي'],
  array: ['電波望遠鏡', 'Radio telescopes', '射电望远镜', '電波望遠鏡', '전파 망원경', 'Radiotelescopios', 'Radiotélescopes', 'Radiotelescópios', 'Radioteleskope', 'Радиотелескопы', 'Radyo teleskopları', 'Teleskop radio', 'रेडियो दूरबीनें', 'مقاريب راديوية'],
  island: ['南の島', 'Tropical island', '南方小岛', '南方小島', '남쪽 섬', 'Isla tropical', 'Île tropicale', 'Ilha tropical', 'Tropeninsel', 'Тропический остров', 'Tropik ada', 'Pulau tropis', 'उष्णकटिबंधीय द्वीप', 'جزيرة استوائية'],
  meadow: ['草原', 'Meadow', '草原', '草原', '초원', 'Pradera', 'Prairie', 'Pradaria', 'Wiese', 'Луг', 'Çayır', 'Padang rumput', 'घास का मैदान', 'مرج'],
  asteroid: ['小惑星帯', 'Asteroid belt', '小行星带', '小行星帶', '소행성대', 'Cinturón de asteroides', 'Ceinture d’astéroïdes', 'Cinturão de asteroides', 'Asteroidengürtel', 'Пояс астероидов', 'Asteroit kuşağı', 'Sabuk asteroid', 'क्षुद्रग्रह पट्टी', 'حزام الكويكبات'],
  icemoon: ['氷の衛星', 'Ice moon', '冰卫星', '冰衛星', '얼음 위성', 'Luna helada', 'Lune glacée', 'Lua gelada', 'Eismond', 'Ледяной спутник', 'Buz uydusu', 'Bulan es', 'बर्फ़ीला उपग्रह', 'قمر جليدي'],
  eclipse: ['皆既日食', 'Total eclipse', '日全食', '日全食', '개기 일식', 'Eclipse total', 'Éclipse totale', 'Eclipse total', 'Totale Sonnenfinsternis', 'Полное затмение', 'Tam tutulma', 'Gerhana total', 'पूर्ण सूर्यग्रहण', 'كسوف كلي'],
  twin: ['二つの太陽', 'Twin suns', '双日', '雙日', '두 개의 태양', 'Soles gemelos', 'Soleils jumeaux', 'Sóis gêmeos', 'Zwillingssonnen', 'Два солнца', 'İkiz güneşler', 'Matahari kembar', 'जुड़वाँ सूरज', 'شمسان'],
  cluster: ['星団', 'Star cluster', '星团', '星團', '성단', 'Cúmulo estelar', 'Amas d’étoiles', 'Aglomerado estelar', 'Sternhaufen', 'Звёздное скопление', 'Yıldız kümesi', 'Gugus bintang', 'तारा गुच्छ', 'عنقود نجمي'],
  storm: ['嵐の惑星', 'Storm planet', '风暴行星', '風暴行星', '폭풍 행성', 'Planeta tormentoso', 'Planète des tempêtes', 'Planeta tempestuoso', 'Sturmplanet', 'Планета бурь', 'Fırtına gezegeni', 'Planet badai', 'तूफ़ानी ग्रह', 'كوكب العواصف'],
  horizon: ['事象の地平線', 'Event horizon', '事件视界', '事件視界', '사건의 지평선', 'Horizonte de sucesos', 'Horizon des événements', 'Horizonte de eventos', 'Ereignishorizont', 'Горизонт событий', 'Olay ufku', 'Cakrawala peristiwa', 'घटना क्षितिज', 'أفق الحدث'],
};
const COLN = {
  indigo: ['藍', 'Indigo', '靛蓝', '靛藍', '남색', 'Índigo', 'Indigo', 'Índigo', 'Indigo', 'Индиго', 'Çivit', 'Nila', 'नील', 'نيلي'],
  violet: ['すみれ', 'Violet', '紫罗兰', '紫羅蘭', '제비꽃', 'Violeta', 'Violette', 'Violeta', 'Veilchen', 'Фиалка', 'Menekşe', 'Violet', 'बैंगनी', 'بنفسجي'],
  teal: ['青緑', 'Teal', '青绿', '青綠', '청록', 'Verde azulado', 'Sarcelle', 'Verde-azulado', 'Petrol', 'Бирюза', 'Camgöbeği', 'Hijau toska', 'हरा-नीला', 'أزرق مخضر'],
  rose: ['ばら', 'Rose', '玫瑰', '玫瑰', '장미', 'Rosa', 'Rose', 'Rosa', 'Rosé', 'Роза', 'Gül', 'Mawar', 'गुलाबी', 'وردي'],
  amber: ['こはく', 'Amber', '琥珀', '琥珀', '호박색', 'Ámbar', 'Ambre', 'Âmbar', 'Bernstein', 'Янтарь', 'Kehribar', 'Amber', 'कहरुवा', 'كهرماني'],
  emerald: ['エメラルド', 'Emerald', '翠绿', '翠綠', '에메랄드', 'Esmeralda', 'Émeraude', 'Esmeralda', 'Smaragd', 'Изумруд', 'Zümrüt', 'Zamrud', 'पन्ना', 'زمردي'],
  ice: ['こおり', 'Ice', '冰', '冰', '얼음', 'Hielo', 'Glace', 'Gelo', 'Eis', 'Лёд', 'Buz', 'Es', 'बर्फ़ीला', 'جليدي'],
  crimson: ['くれない', 'Crimson', '绯红', '緋紅', '진홍', 'Carmesí', 'Cramoisi', 'Carmesim', 'Karmesin', 'Багрянец', 'Kızıl', 'Merah tua', 'किरमिजी', 'قرمزي'],
  silver: ['銀', 'Silver', '银', '銀', '은빛', 'Plata', 'Argent', 'Prata', 'Silber', 'Серебро', 'Gümüş', 'Perak', 'चाँदी', 'فضي'],
  azure: ['空色', 'Azure', '天蓝', '天藍', '하늘색', 'Celeste', 'Azur', 'Celeste', 'Azur', 'Лазурь', 'Gök mavisi', 'Biru langit', 'आसमानी', 'لازوردي'],
  gold: ['金', 'Gold', '金', '金', '황금', 'Oro', 'Or', 'Ouro', 'Gold', 'Золото', 'Altın', 'Emas', 'सुनहरा', 'ذهبي'],
};
// whole names (the starter that keeps the game's own skies, and the moving ones)
const NM = {
  tour: ['星図めぐり', 'Star-chart tour', '星图巡游', '星圖巡遊', '성도 여행', 'Ruta de cartas estelares', 'Tour des cartes du ciel', 'Roteiro das cartas celestes', 'Sternkarten-Reise', 'Путешествие по звёздным картам', 'Yıldız haritası turu', 'Tur peta bintang', 'तारा-मानचित्र यात्रा', 'جولة الخرائط النجمية'],
  aurora: ['オーロラの雪山', 'Aurora peaks', '极光雪山', '極光雪山', '오로라 설산', 'Cumbres de aurora', 'Cimes de l’aurore', 'Picos da aurora', 'Polarlicht-Gipfel', 'Пики под сиянием', 'Kutup ışığı zirveleri', 'Puncak aurora', 'ध्रुवीय ज्योति की चोटियाँ', 'قمم الشفق القطبي'],
  meteorSea: ['流れ星の海辺', 'Shooting-star shore', '流星海边', '流星海邊', '별똥별 바닷가', 'Orilla de estrellas fugaces', 'Rivage des étoiles filantes', 'Praia das estrelas cadentes', 'Sternschnuppen-Ufer', 'Берег падающих звёзд', 'Kayan yıldız kıyısı', 'Pantai bintang jatuh', 'टूटते तारों का तट', 'شاطئ الشهب'],
  meteorObs: ['流れ星の天文台', 'Shooting-star observatory', '流星天文台', '流星天文台', '별똥별 천문대', 'Observatorio de estrellas fugaces', 'Observatoire des étoiles filantes', 'Observatório das estrelas cadentes', 'Sternschnuppen-Sternwarte', 'Обсерватория звездопада', 'Kayan yıldız gözlemevi', 'Observatorium bintang jatuh', 'टूटते तारों की वेधशाला', 'مرصد الشهب'],
  comet: ['彗星の砂丘', 'Comet dunes', '彗星沙丘', '彗星沙丘', '혜성 사구', 'Dunas del cometa', 'Dunes de la comète', 'Dunas do cometa', 'Kometendünen', 'Дюны кометы', 'Kuyruklu yıldız tepeleri', 'Bukit pasir komet', 'धूमकेतु के टीले', 'كثبان المذنّب'],
  sats: ['人工衛星の軌道', 'Satellite orbit', '卫星轨道', '衛星軌道', '인공위성 궤도', 'Órbita de satélites', 'Orbite des satellites', 'Órbita dos satélites', 'Satellitenbahn', 'Орбита спутников', 'Uydu yörüngesi', 'Orbit satelit', 'उपग्रहों की कक्षा', 'مدار الأقمار الصناعية'],
  twinkle: ['またたく星雲', 'Twinkling nebula', '闪烁星云', '閃爍星雲', '반짝이는 성운', 'Nebulosa titilante', 'Nébuleuse scintillante', 'Nebulosa cintilante', 'Funkelnder Nebel', 'Мерцающая туманность', 'Işıldayan bulutsu', 'Nebula berkelip', 'टिमटिमाती नीहारिका', 'سديم متلألئ'],
  pulsar: ['パルサーの星雲', 'Pulsar nebula', '脉冲星星云', '脈衝星星雲', '펄서 성운', 'Nebulosa del púlsar', 'Nébuleuse du pulsar', 'Nebulosa do pulsar', 'Pulsarnebel', 'Туманность пульсара', 'Pulsar bulutsusu', 'Nebula pulsar', 'पल्सर नीहारिका', 'سديم النابض'],
  auroraBay: ['オーロラの氷河', 'Aurora glacier', '极光冰川', '極光冰川', '오로라 빙하', 'Glaciar de aurora', 'Glacier de l’aurore', 'Geleira da aurora', 'Polarlicht-Gletscher', 'Ледник под сиянием', 'Kutup ışığı buzulu', 'Gletser aurora', 'ध्रुवीय ज्योति का हिमनद', 'نهر الشفق الجليدي'],
  meteorArray: ['流れ星の電波望遠鏡', 'Shooting-star telescopes', '流星射电望远镜', '流星電波望遠鏡', '별똥별 전파 망원경', 'Radiotelescopios de estrellas fugaces', 'Radiotélescopes des étoiles filantes', 'Radiotelescópios das estrelas cadentes', 'Sternschnuppen-Teleskope', 'Радиотелескопы звездопада', 'Kayan yıldız teleskopları', 'Teleskop bintang jatuh', 'टूटते तारों की दूरबीनें', 'مقاريب الشهب'],
  glowIsle: ['光る波の島', 'Island of glowing waves', '荧光浪之岛', '螢光浪之島', '빛나는 파도의 섬', 'Isla de olas luminosas', 'Île aux vagues lumineuses', 'Ilha das ondas luminosas', 'Insel der leuchtenden Wellen', 'Остров светящихся волн', 'Parlayan dalgalar adası', 'Pulau ombak bercahaya', 'चमकती लहरों का द्वीप', 'جزيرة الأمواج المضيئة'],
  flies: ['ほたるの草原', 'Firefly meadow', '萤火虫草原', '螢火蟲草原', '반딧불 초원', 'Pradera de luciérnagas', 'Prairie des lucioles', 'Pradaria dos vaga-lumes', 'Glühwürmchenwiese', 'Луг светлячков', 'Ateş böceği çayırı', 'Padang kunang-kunang', 'जुगनुओं का मैदान', 'مرج اليراعات'],
  cometBelt: ['彗星の小惑星帯', 'Comet belt', '彗星小行星带', '彗星小行星帶', '혜성 소행성대', 'Cinturón del cometa', 'Ceinture de la comète', 'Cinturão do cometa', 'Kometengürtel', 'Пояс кометы', 'Kuyruklu yıldız kuşağı', 'Sabuk komet', 'धूमकेतु पट्टी', 'حزام المذنّب'],
  clusterTw: ['またたく星団', 'Twinkling cluster', '闪烁星团', '閃爍星團', '반짝이는 성단', 'Cúmulo titilante', 'Amas scintillant', 'Aglomerado cintilante', 'Funkelnder Sternhaufen', 'Мерцающее скопление', 'Işıldayan küme', 'Gugus berkelip', 'टिमटिमाता तारा गुच्छ', 'عنقود متلألئ'],
  lightning: ['稲妻の惑星', 'Lightning planet', '闪电行星', '閃電行星', '번개 행성', 'Planeta de relámpagos', 'Planète des éclairs', 'Planeta dos relâmpagos', 'Blitzplanet', 'Планета молний', 'Şimşek gezegeni', 'Planet petir', 'बिजली का ग्रह', 'كوكب البرق'],
  corona: ['コロナの日食', 'Corona eclipse', '日冕之食', '日冕之食', '코로나 일식', 'Eclipse de la corona', 'Éclipse de la couronne', 'Eclipse da coroa', 'Korona-Finsternis', 'Затмение короны', 'Korona tutulması', 'Gerhana korona', 'कोरोना ग्रहण', 'كسوف الهالة'],
  stormEye: ['嵐の目の惑星', 'Eye of the storm', '风暴之眼行星', '風暴之眼行星', '태풍의 눈 행성', 'Ojo de la tormenta', 'Œil de la tempête', 'Olho da tempestade', 'Auge des Sturms', 'Око бури', 'Fırtınanın gözü', 'Mata badai', 'तूफ़ान की आँख', 'عين العاصفة'],
  spiral: ['うずまき銀河', 'Spiral galaxy', '旋涡星系', '旋渦星系', '나선 은하', 'Galaxia espiral', 'Galaxie spirale', 'Galáxia espiral', 'Spiralgalaxie', 'Спиральная галактика', 'Sarmal galaksi', 'Galaksi spiral', 'सर्पिल आकाशगंगा', 'مجرة حلزونية'],
};
// [id, place, colour word (or a whole name: NM), rarity, hue, moving fx]
const DEF = [
  ['tour', 'obs', 'NM:tour', 'N', 282], ['sea', 'sea', 'indigo', 'N', 262], ['dune', 'dune', 'violet', 'N', 300], ['peak', 'peak', 'teal', 'N', 205],
  ['obs-teal', 'obs', 'teal', 'R', 195], ['obs-rose', 'obs', 'rose', 'R', 352], ['sea-emerald', 'sea', 'emerald', 'R', 165], ['sea-amber', 'sea', 'amber', 'R', 55],
  ['dune-ice', 'dune', 'ice', 'R', 228], ['dune-crimson', 'dune', 'crimson', 'R', 22], ['peak-violet', 'peak', 'violet', 'R', 298], ['peak-indigo', 'peak', 'indigo', 'R', 268],
  ['lake-teal', 'lake', 'teal', 'R', 188], ['lake-rose', 'lake', 'rose', 'R', 345], ['city-amber', 'city', 'amber', 'R', 62], ['city-violet', 'city', 'violet', 'R', 292],
  ['moon-silver', 'moon', 'silver', 'SR', 255], ['moon-azure', 'moon', 'azure', 'SR', 232], ['orbit-teal', 'orbit', 'teal', 'SR', 200], ['orbit-crimson', 'orbit', 'crimson', 'SR', 28],
  ['rings-gold', 'rings', 'gold', 'SR', 78], ['rings-violet', 'rings', 'violet', 'SR', 290], ['neb-rose', 'nebula', 'rose', 'SR', 345], ['neb-teal', 'nebula', 'teal', 'SR', 192],
  ['gal-indigo', 'galaxy', 'indigo', 'SR', 270], ['city-teal', 'city', 'teal', 'SR', 190],
  ['aurora', 'peak', 'NM:aurora', 'SSR', 165, 'aurora'], ['meteor-sea', 'sea', 'NM:meteorSea', 'SSR', 248, 'meteors'], ['meteor-obs', 'obs', 'NM:meteorObs', 'SSR', 275, 'meteors'],
  ['comet', 'dune', 'NM:comet', 'SSR', 215, 'comet'], ['sats', 'orbit', 'NM:sats', 'SSR', 222, 'sats'], ['twinkle', 'nebula', 'NM:twinkle', 'SSR', 305, 'twinkle'],
  ['forest-ice', 'forest', 'ice', 'R', 225], ['forest-indigo', 'forest', 'indigo', 'R', 265], ['forest-emerald', 'forest', 'emerald', 'R', 160],
  ['canyon-crimson', 'canyon', 'crimson', 'R', 25], ['canyon-violet', 'canyon', 'violet', 'R', 300], ['canyon-amber', 'canyon', 'amber', 'R', 55],
  ['glacier-azure', 'glacier', 'azure', 'R', 225], ['array-indigo', 'array', 'indigo', 'R', 262], ['island-teal', 'island', 'teal', 'R', 185],
  ['meadow-emerald', 'meadow', 'emerald', 'R', 150], ['meadow-indigo', 'meadow', 'indigo', 'R', 255], ['twin-teal', 'twin', 'teal', 'R', 190],
  ['ast-silver', 'asteroid', 'silver', 'R', 250], ['cluster-azure', 'cluster', 'azure', 'R', 225],
  ['glacier-teal', 'glacier', 'teal', 'SR', 190], ['array-rose', 'array', 'rose', 'SR', 350], ['island-violet', 'island', 'violet', 'SR', 290], ['ast-amber', 'asteroid', 'amber', 'SR', 60],
  ['icemoon-azure', 'icemoon', 'azure', 'SR', 230], ['icemoon-gold', 'icemoon', 'gold', 'SR', 75], ['icemoon-violet', 'icemoon', 'violet', 'SR', 290],
  ['eclipse-silver', 'eclipse', 'silver', 'SR', 250], ['eclipse-crimson', 'eclipse', 'crimson', 'SR', 15], ['twin-amber', 'twin', 'amber', 'SR', 50], ['twin-rose', 'twin', 'rose', 'SR', 340],
  ['cluster-violet', 'cluster', 'violet', 'SR', 285], ['storm-amber', 'storm', 'amber', 'SR', 55],
  ['aurora-glacier', 'glacier', 'NM:auroraBay', 'SSR', 170, 'aurora'], ['meteor-array', 'array', 'NM:meteorArray', 'SSR', 240, 'meteors'], ['glow-island', 'island', 'NM:glowIsle', 'SSR', 200, 'glow'],
  ['fireflies', 'meadow', 'NM:flies', 'SSR', 165, 'flies'], ['comet-belt', 'asteroid', 'NM:cometBelt', 'SSR', 210, 'comet'], ['cluster-tw', 'cluster', 'NM:clusterTw', 'SSR', 205, 'twinkle'],
  ['storm-teal', 'storm', 'NM:lightning', 'SSR', 195, 'flash'],
  ['corona', 'eclipse', 'NM:corona', 'UR', 240, 'corona'], ['storm-violet', 'storm', 'NM:stormEye', 'UR', 285, 'flash'],
  ['hz-gold', 'horizon', 'gold', 'UR', 70, 'disk'], ['hz-violet', 'horizon', 'violet', 'UR', 295, 'disk'], ['pulsar', 'nebula', 'NM:pulsar', 'UR', 212, 'pulsar'], ['spiral', 'galaxy', 'NM:spiral', 'UR', 318, 'twinkle'],
];
const SK = {}; DEF.forEach(([id, p, c, r, hue, fx]) => { SK[id] = { id, p, c, r, hue, fx: fx || '' }; });
const STARTERS = DEF.filter(d => d[3] === 'N').map(d => d[0]);
const list = DEF.map(d => d[0]);
const GACHA = list.filter(id => SK[id].r !== 'N');
const rarity = id => SK[id] ? SK[id].r : 'R';
const pool = r => GACHA.filter(id => SK[id].r === r);
const CJK = { ja: 1, zh: 1, 'zh-TW': 1 };
function name(id, lg) {
  const s = SK[id]; if (!s) return '';
  if (s.c.startsWith('NM:')) return NM[s.c.slice(3)][li(lg)];
  const pn = PLACE[s.p][li(lg)], cn = COLN[s.c][li(lg)];
  return lg === 'ja' ? `${cn}の${pn}` : CJK[lg] ? `${cn}${pn}` : `${pn} · ${cn}`;
}
const TX = {
  note: ['{g}専用のスキン。背景の景色と、盤の星空・ページの色が変わります。', 'Skins for {g} only: they change the scene behind, the board’s sky and the page colours.', '{g}专用皮肤：改变背景景色、棋盘的星空和页面颜色。', '{g}專用造型：改變背景景色、盤面的星空和頁面顏色。', '{g} 전용 스킨. 배경 풍경과 판의 밤하늘, 페이지 색이 바뀌어요.', 'Aspectos solo de {g}: cambian el paisaje del fondo, el cielo del tablero y los colores.', 'Habillages propres à {g} : ils changent le décor, le ciel du plateau et les couleurs.', 'Visuais só do {g}: mudam a paisagem do fundo, o céu do tabuleiro e as cores.', 'Skins nur für {g}: Sie ändern die Kulisse, den Himmel des Bretts und die Farben.', 'Облики только для «{g}»: меняют пейзаж за полем, небо на поле и цвета.', 'Yalnızca {g} için görünümler: arka plandaki manzarayı, tahtanın gökyüzünü ve renkleri değiştirir.', 'Tampilan khusus {g}: mengubah pemandangan latar, langit papan, dan warna.', 'सिर्फ़ {g} की स्किन: पीछे का दृश्य, बोर्ड का आकाश और रंग बदलते हैं।', 'مظاهر خاصة بـ{g}: تغيّر المنظر في الخلفية وسماء اللوحة والألوان.'],
  ga: ['{g}専用のスキンも出ます', '{g}’s own skins come out too', '也会抽到{g}专用皮肤', '也會抽到{g}專用造型', '{g} 전용 스킨도 나와요', 'También salen aspectos de {g}', 'Les habillages de {g} sortent aussi', 'Também saem visuais do {g}', 'Auch Skins nur für {g} sind dabei', 'Выпадают и облики «{g}»', '{g} görünümleri de çıkar', 'Tampilan khusus {g} juga bisa keluar', '{g} की अपनी स्किन भी मिलती हैं', 'تخرج أيضًا مظاهر {g} الخاصة'],
  start: ['はじめから', 'Starter', '初始', '初始', '기본', 'Inicial', 'De départ', 'Inicial', 'Start', 'Базовый', 'Başlangıç', 'Awal', 'शुरुआती', 'أساسي'],
  title: ['スキン', 'Skins', '皮肤', '造型', '스킨', 'Aspectos', 'Habillages', 'Visuais', 'Skins', 'Облики', 'Görünümler', 'Tampilan', 'स्किन', 'المظاهر'],
  pick: ['スキンを選ぶ', 'Choose a skin', '选择皮肤', '選擇造型', '스킨 고르기', 'Elegir aspecto', 'Choisir un habillage', 'Escolher visual', 'Skin wählen', 'Выбрать облик', 'Görünüm seç', 'Pilih tampilan', 'स्किन चुनें', 'اختر مظهرًا'],
  owned: ['{n}/{m}種', '{n}/{m}', '{n}/{m}种', '{n}/{m}種', '{n}/{m}종', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}'],
  try: ['着てみる', 'Try it on', '试穿', '試穿', '입어 보기', 'Probar', 'Essayer', 'Experimentar', 'Anprobieren', 'Примерить', 'Dene', 'Coba', 'आज़माएँ', 'جرّبها'],
  wear: ['このまま着る', 'Keep it on', '就用这个', '就用這個', '이대로 입기', 'Quedármelo', 'Le garder', 'Ficar com ele', 'Behalten', 'Оставить', 'Böyle kalsın', 'Pakai ini', 'यही रखें', 'أبقِها'],
  back: ['もどす', 'Undo', '还原', '還原', '되돌리기', 'Deshacer', 'Annuler', 'Desfazer', 'Zurück', 'Вернуть', 'Geri al', 'Kembalikan', 'वापस', 'تراجع'],
  close: ['閉じる', 'Close', '关闭', '關閉', '닫기', 'Cerrar', 'Fermer', 'Fechar', 'Schließen', 'Закрыть', 'Kapat', 'Tutup', 'बंद करें', 'إغلاق'],
  moving: ['動く', 'Moves', '会动', '會動', '움직임', 'Animado', 'Animé', 'Animado', 'Bewegt', 'Анимация', 'Hareketli', 'Bergerak', 'चलता', 'متحرك'],
  tour: ['盤の空が10面ごとに変わる', 'The board’s sky changes every 10 stages', '每10关棋盘的天空会变化', '每10關盤面的天空會變化', '10판마다 판의 하늘이 바뀌어요', 'El cielo del tablero cambia cada 10 fases', 'Le ciel du plateau change tous les 10 niveaux', 'O céu do tabuleiro muda a cada 10 fases', 'Der Himmel des Bretts wechselt alle 10 Level', 'Небо на поле меняется каждые 10 уровней', 'Tahtanın gökyüzü her 10 bölümde değişir', 'Langit papan berganti tiap 10 tahap', 'हर 10 स्टेज पर बोर्ड का आकाश बदलता है', 'تتغيّر سماء اللوحة كل 10 مراحل'],
};
const t = (k, lg, v) => { let s = (TX[k] || [k])[li(lg)] || (TX[k] || [k])[1] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------- colours (OKLCH → sRGB hex, the chroma lowered until it fits)
function O(L0, C0, h) {
  h = ((h % 360) + 360) % 360; const hr = h * Math.PI / 180;
  for (let c = C0; c >= 0; c -= .004) {
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l = (L0 + .3963377774 * a + .2158037573 * b) ** 3, m = (L0 - .1055613458 * a - .0638541728 * b) ** 3, s = (L0 - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (lin.every(v => v >= -.0005 && v <= 1.0005) || c <= .004) return '#' + lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
  }
  return '#888888';
}
// silver / ice skins: little colour; warm skins (crimson, amber, gold): the light is a cool white-blue so it stands out from the sky
const greyish = s => s.c === 'silver';
const warmH = h => (h >= 10 && h <= 100);
// the board's sky for a skin (board.js SCENES): the chart a deep night in the skin's hue, the ring brass (silver on the Moon and
// on ice), the light a soft colour far from the sky's; the same lightness as the game's own six skies so the numbers and marks read
// the same. null for 星図めぐり (the board keeps its own skies).
const scCache = {};
function scene(id) {
  const s = SK[id]; if (!s || id === 'tour') return null;
  if (scCache[id]) return scCache[id];
  const h0 = s.hue, yel = h0 >= 50 && h0 <= 115, h = yel ? 42 + (h0 - 50) * .25 : h0, k = (greyish(s) ? .35 : 1) * (yel ? .8 : 1), silver = greyish(s) || s.c === 'ice' || s.c === 'azure', bh = warmH(h) ? 235 : (h > 300 || h < 10) ? 70 : 78;
  return (scCache[id] = {
    sky0: O(yel ? .26 : .29, .07 * k, h), sky1: O(yel ? .33 : .36, .075 * k, h + (yel ? -12 : 22)), line: O(.7, .07 * k, h + 8), star: O(.97, .025, h + 40),
    ring: silver ? O(.8, .025, h) : O(.75, .085, 78), ring2: silver ? O(.5, .025, h) : O(.5, .07, 66), glass: O(.25, .055 * k, h),
    beam: O(.91, .09, bh), ink: O(.95, .045, bh), hole: O(.85, .1, bh), bg: O(.17, .045 * k, h), name: 'sk:' + id,
  });
}
function info(id) {
  const s = SK[id]; if (!s) return null;
  return { id, r: s.r, hue: s.hue, page: O(.3, greyish(s) ? .03 : .07, s.hue), dark: 1, art: true, moving: !!s.fx, tour: id === 'tour' };
}

// ---------------------------------------------------------- the picture behind (painted by skinart.js on a canvas)
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const ART_V = 1;   // raise when the paintings change: the copies kept in the browser's cache are then painted again
const spec = id => { const s = SK[id]; return { id, p: s.p, hue: s.hue, grey: greyish(s), fx: s.fx }; };
const ART = () => window.BHArt;
// the canvas's scale: enough for the screen (at most 2× pixels), less on phones so the painting stays quick
function artK(o) {
  const [W, H] = ART().DIM[o], dpr = Math.min(2, window.devicePixelRatio || 1), need = Math.max(innerWidth / W, innerHeight / H) * dpr;
  const coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches, cap = coarse ? .85 : 1.2;
  // a few fixed sizes, so a small change of the window does not paint again
  return [.5, .7, .85, 1, 1.2].find(v => v >= Math.min(need, cap) - .02) || cap;
}
const arts = {};   // key → { url } (an object URL of the painting)
const artKey = (id, o, k) => `${id}|${o}|${Math.round(k * 100)}`;
const cacheName = 'bh-skin-art-v' + ART_V;
// the copies of older paintings are dropped once
try { if (window.caches) setTimeout(() => caches.keys().then(ks => ks.forEach(n => { if (n.startsWith('bh-skin-art-v') && n !== cacheName) caches.delete(n); })).catch(() => {}), 4000); } catch (e) { /* none */ }
async function artFromCache(key) {
  try { if (!window.caches) return null; const c = await caches.open(cacheName), r = await c.match('/bhsk/' + encodeURIComponent(key)); return r ? URL.createObjectURL(await r.blob()) : null; } catch (e) { return null; }
}
function artToCache(key, blob) { try { if (window.caches && blob) caches.open(cacheName).then(c => c.put('/bhsk/' + encodeURIComponent(key), new Response(blob, { headers: { 'content-type': blob.type } }))).catch(() => {}); } catch (e) { /* none */ } }
// the painting for a skin: from memory, from the browser's cache, or painted now (when the page is idle); cb(url)
const pending = {};
function artFor(id, o, cb) {
  const k = artK(o), key = artKey(id, o, k);
  if (arts[key]) { cb(arts[key]); return; }
  if (pending[key]) { pending[key].push(cb); return; }
  pending[key] = [cb];
  const done = url => { arts[key] = url; const l = pending[key]; delete pending[key]; l.forEach(f => f(url)); };
  artFromCache(key).then(url => {
    if (url) { done(url); return; }
    ART().paintAsync(spec(id), o, k, 'blob').then(b => { if (!b) { done(ART().paint(spec(id), o, k).toDataURL()); return; } artToCache(key, b); done(URL.createObjectURL(b)); });
  });
}

// a thumbnail (320×200): the painting, and a corner of the board (the brass ring of lamps, the chart, one black hole, a ray that bends)
const thumbs = {};
const TOUR = { bg: '#14122b', sky0: '#2b3160', sky1: '#463a6b', line: '#8e93c8', ring: '#c9a86a', ring2: '#7d6236', glass: '#262a4c', beam: '#ffdf9a', hole: '#ffcf86' };
const TQ = 2, TK = 320 * TQ / 1600;
function thumbCanvas(id, base) {
  const s = SK[id], S = scene(id) || TOUR, q = TQ;
  let cv; if (base) { cv = document.createElement('canvas'); cv.width = 320 * q; cv.height = 200 * q; cv.getContext('2d').drawImage(base, 0, 0, cv.width, cv.height); } else cv = ART().paint(spec(id), 'l', TK);
  const c = cv.getContext('2d');
  c.setTransform(q, 0, 0, q, 0, 0);
  // the moving skins: a still of what moves
  { const r = rng(id + 'th'), h = s.hue, gl = (x, y, R, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.globalAlpha = 1; };
    c.save(); c.globalCompositeOperation = 'lighter';
    if (s.fx === 'aurora') [0, 1, 2].forEach(i => { const col = O(.8, .16, h + [0, 30, -40][i]); for (let k = 0; k < 40; k++) { const x = 30 + i * 70 + k * 3, y = 64 - i * 10 + Math.sin(k * .25 + i) * 6, g = c.createLinearGradient(0, y - 34, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.globalAlpha = .07; c.fillStyle = g; c.fillRect(x, y - 34, 3, 34); } });
    if (s.fx === 'meteors') [[250, 20], [200, 50], [290, 64]].forEach(([x, y], i) => { const g = c.createLinearGradient(x, y, x - 40, y + 25); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 1.6 - i * .3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 40 + i * 6, y + 25 - i * 4); c.stroke(); });
    if (s.fx === 'comet') { const g = c.createLinearGradient(208, 44, 292, 28); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(200,235,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(206, 45); c.lineTo(292, 24); c.lineTo(294, 34); c.closePath(); c.fill(); gl(207, 45, 7, 'rgba(255,255,255,1)', 1); }
    if (s.fx === 'sats') { gl(240, 54, 5, 'rgba(255,255,255,1)', 1); gl(150, 40, 3, 'rgba(255,255,255,1)', .7); }
    if (s.fx === 'twinkle' || s.fx === 'disk') for (let i = 0; i < 6; i++) { const x = 120 + r() * 190, y = 10 + r() * 90; gl(x, y, 7, 'rgba(255,255,255,1)', .8); }
    if (s.fx === 'pulsar') { const col = O(.9, .1, h + 20); c.save(); c.translate(192, 90); c.rotate(-.4); const g = c.createLinearGradient(0, -110, 0, 110); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.globalAlpha = .6; c.fillRect(-2, -110, 4, 220); c.restore(); gl(192, 90, 16, col, .8); gl(192, 90, 5, '#fff', 1); }
    if (s.fx === 'flies') for (let i = 0; i < 14; i++) gl(r() * 320, 110 + r() * 80, 4 + r() * 3, O(.92, .16, 105), .9);
    if (s.fx === 'glow') gl(180, 168, 60, O(.8, .15, 200), .35);
    if (s.fx === 'flash') gl(110, 150, 70, '#e8f0ff', .35);
    if (s.fx === 'corona') gl(160, 64, 40, '#ffffff', .25);
    c.restore(); }
  // the board's corner, bottom-left (inside the middle square too: the gacha's cards show that)
  const cw = 18, n = 4, x0 = 74, y0 = 200 - 12 - cw * (n + .62), rr = (x, y, w, h, R) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, R) : c.rect(x, y, w, h); };
  c.globalAlpha = .9; c.fillStyle = S.ring2; rr(x0 - cw * .62, y0 - cw * .62, cw * (n + 1.24), cw * (n + 1.24), 10); c.fill(); c.globalAlpha = 1;
  const rg = c.createLinearGradient(0, y0 - cw * .5, 0, y0 + cw * (n + .5)); rg.addColorStop(0, S.ring); rg.addColorStop(1, S.ring2);
  c.fillStyle = rg; rr(x0 - cw * .5, y0 - cw * .5, cw * (n + 1), cw * (n + 1), 8); c.fill();
  const sg = c.createLinearGradient(0, y0 + cw * .5, 0, y0 + cw * (n + .5)); sg.addColorStop(0, S.sky0); sg.addColorStop(1, S.sky1 || S.sky0);
  c.fillStyle = sg; rr(x0 + cw * .5, y0 + cw * .5, cw * n, cw * n, 5); c.fill();
  c.strokeStyle = S.line; c.globalAlpha = .35; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < n; i++) { c.moveTo(x0 + cw * (.5 + i), y0 + cw * .5); c.lineTo(x0 + cw * (.5 + i), y0 + cw * (n + .5)); c.moveTo(x0 + cw * .5, y0 + cw * (.5 + i)); c.lineTo(x0 + cw * (n + .5), y0 + cw * (.5 + i)); } c.stroke(); c.globalAlpha = 1;
  const lamp = (x, y, f) => { c.beginPath(); c.arc(x, y, cw * .3, 0, 6.283); c.fillStyle = f || S.glass; c.fill(); c.strokeStyle = S.ring; c.lineWidth = 1.8; c.stroke(); };
  for (let i = 0; i < n; i++) { lamp(x0 + cw * (1 + i), y0); lamp(x0, y0 + cw * (1 + i)); }
  // a ray from the left lamp of row 2 that bends up at the hole's corner and leaves by the top lamp of column 2
  const hx = x0 + cw * 3, hy = y0 + cw * 3, ly = y0 + cw * 2, tx = x0 + cw * 2;
  c.strokeStyle = S.beam; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, ly); c.lineTo(tx, ly); c.lineTo(tx, y0); c.stroke();
  lamp(x0, ly, S.beam); lamp(tx, y0, S.beam);
  c.globalAlpha = .18; c.fillStyle = S.hole; c.beginPath(); c.arc(hx, hy, cw * .44, 0, 6.283); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = S.hole; c.lineWidth = 2.4; c.beginPath(); c.arc(hx, hy, cw * .3, 0, 6.283); c.stroke(); c.fillStyle = '#040308'; c.beginPath(); c.arc(hx, hy, cw * .22, 0, 6.283); c.fill();
  return cv;
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  if (!SK[id] || !ART()) return BLANK;
  return (thumbs[id] = thumbCanvas(id).toDataURL('image/jpeg', .86));
}
// thumbnails in a grid or on the gacha's cards are filled one by one after they show (img[data-bht]): from the browser's cache when
// it has them, otherwise painted (and kept there)
let thumbQ = null;
function fillThumbs() {
  if (thumbQ) return;
  const set = (id, url) => { thumbs[id] = url; document.querySelectorAll(`img[data-bhw="${id}"]`).forEach(i => { i.src = url; i.removeAttribute('data-bhw'); i.removeAttribute('data-bht'); }); };
  const step = () => {
    const img = document.querySelector('img[data-bht]');
    if (!img) { thumbQ = null; return; }
    const id = img.dataset.bht; img.removeAttribute('data-bht');
    if (thumbs[id] || !SK[id] || !ART()) { set(id, thumb(id)); thumbQ = setTimeout(step, 0); return; }
    artFromCache('th|' + id).then(url => {
      if (url) { set(id, url); thumbQ = setTimeout(step, 0); return; }
      ART().paintAsync(spec(id), 'l', TK, 'bitmap').then(bm => thumbCanvas(id, bm).toBlob(b => { const u = b ? URL.createObjectURL(b) : thumb(id); if (b) artToCache('th|' + id, b); set(id, u); thumbQ = setTimeout(step, 0); }, 'image/jpeg', .86));
    });
  };
  thumbQ = setTimeout(step, 30);
}
const thumbTag = id => thumbs[id] ? `src="${thumbs[id]}"` : `src="${BLANK}" data-bht="${id}" data-bhw="${id}"`;

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
// a point of the painting on the screen (the painting is laid out as cover, from the bottom)
function toScr(o, x, y) {
  const [W, H] = ART().DIM[o], vw = innerWidth, vh = innerHeight, k = Math.max(vw / W, vh / H);
  return [(vw - W * k) / 2 + x * k, vh - H * k + y * k, k];
}
// the moving layers that sit on a place of the painting (so they are laid out again when the window's size changes)
const PLACED = { glow: 1, flash: 1, corona: 1, pulsar: 0 };
function fxHtml(id, o) {
  const s = SK[id]; if (!s || !s.fx) return '';
  const r = rng(id + 'fx'), pc = n => (n * 100).toFixed(1) + '%', h = s.hue, px = n => n.toFixed(0) + 'px';
  const tw = n => Array.from({ length: n }, () => `<i class="bfx tw" style="left:${pc(r())};top:${pc(r() * .7)};--d:${(2.4 + r() * 3).toFixed(1)}s;--w:${(-r() * 5).toFixed(1)}s;--s:${(.6 + r() * .9).toFixed(2)}"></i>`).join('');
  if (s.fx === 'twinkle') return tw(26);
  if (s.fx === 'meteors') return Array.from({ length: 5 }, (_, i) => `<i class="bfx met" style="left:${pc(.15 + r() * .85)};top:${pc(r() * .35)};--d:${(7 + r() * 6).toFixed(1)}s;--w:${(-i * 2.6 - r() * 2).toFixed(1)}s"></i>`).join('') + tw(10);
  if (s.fx === 'aurora') return [0, 1, 2].map(i => `<i class="bfx aur" style="left:${pc(-.2 + i * .32)};top:${pc(.02 + i * .06)};--c:${O(.78, .16, h + [0, 30, -40][i])};--d:${(9 + i * 3).toFixed(1)}s;--w:${(-i * 4).toFixed(1)}s"></i>`).join('') + tw(8);
  if (s.fx === 'comet') return `<i class="bfx com" style="--d:70s;--w:-${(r() * 60).toFixed(0)}s"><b></b></i>` + tw(12);
  if (s.fx === 'sats') return Array.from({ length: 3 }, (_, i) => `<i class="bfx sat" style="top:${pc(.08 + i * .14 + r() * .05)};--d:${(26 + r() * 18).toFixed(0)}s;--w:${(-r() * 30).toFixed(0)}s;--y:${Math.round((r() - .5) * 120)}px"></i>`).join('') + tw(10);
  if (s.fx === 'pulsar') { const x = o === 'l' ? .6 : .5, y = o === 'l' ? .45 : .42; return `<i class="bfx pul" style="left:${pc(x)};top:${pc(y)};--c:${O(.9, .1, h + 20)}"><b></b><b></b><em></em></i>` + tw(12); }
  if (s.fx === 'disk') return tw(10);
  const A = ART().anchors(s.p, o), [W] = ART().DIM[o];
  // the island's surf: patches of blue light that swell and fade along the waterline
  if (s.fx === 'glow') return Array.from({ length: 9 }, (_, i) => { const x = W * (.06 + i * .11 + r() * .05), [sx, sy, k] = toScr(o, x, A.shore(x) - 6), w = W * (.1 + r() * .06) * k;
    return `<i class="bfx glo" style="left:${px(sx - w / 2)};top:${px(sy - w * .09)};width:${px(w)};height:${px(w * .18)};--c:${O(.86, .15, h)};--d:${(4 + r() * 3).toFixed(1)}s;--w:${(-r() * 6).toFixed(1)}s"></i>`; }).join('') + tw(6);
  // fireflies: drifting, blinking points of yellow-green over the grass
  if (s.fx === 'flies') return Array.from({ length: 26 }, () => `<i class="bfx fly" style="left:${pc(r())};top:${pc(.55 + r() * .42)};--x:${Math.round((r() - .5) * 90)}px;--y:${Math.round((r() - .5) * 60)}px;--d:${(7 + r() * 8).toFixed(1)}s;--b:${(2.2 + r() * 2.5).toFixed(1)}s;--w:${(-r() * 9).toFixed(1)}s;--c:${O(.93, .17, 112)}"></i>`).join('') + tw(6);
  // lightning inside the storm's clouds: a soft flare that flickers now and then
  if (s.fx === 'flash') { const n = s.r === 'UR' ? 4 : 2; return A.flash.slice(0, n).map((p, i) => { const [sx, sy, k] = toScr(o, p[0], p[1]), w = W * (.22 + r() * .1) * k;
    return `<i class="bfx fla" style="left:${px(sx - w / 2)};top:${px(sy - w / 2)};width:${px(w)};height:${px(w)};--d:${(7 + i * 2.3 + r() * 2).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s"></i>`; }).join('') + tw(s.r === 'UR' ? 14 : 8); }
  // the eclipse's corona: it breathes, and its streamers turn very slowly
  if (s.fx === 'corona') { const [x, y, R] = A.sun, [sx, sy, k] = toScr(o, x, y), w = R * 9 * k;
    return `<i class="bfx cor" style="left:${px(sx - w / 2)};top:${px(sy - w / 2)};width:${px(w)};height:${px(w)}"><b></b><em></em></i>` + tw(8); }
  return '';
}
// the motes that orbit the black hole of the event-horizon skins (the hole itself is in the painting); the back ones pass behind it
function bhHtml(id, o) {
  const [W, H] = ART().DIM[o], [bx, by, bR] = ART().bhAt(W, H, o), [x, y, k] = toScr(o, bx, by), Rs = bR * .55 * k, S = Rs * 10, h = SK[id].hue;
  const motes = Array.from({ length: 16 }, (_, i) => `<b style="--a:${(i * 360 / 16 + (i % 3) * 9).toFixed(0)}deg;--r:${(Rs * (1.7 + (i % 5) * .55)).toFixed(0)}px;--d:${(4 + (i % 5) * 1.6).toFixed(1)}s;--z:${(.5 + (i % 3) * .3).toFixed(2)}"></b>`).join('');
  return `<div class="bh-hole" style="left:${(x - S / 2).toFixed(0)}px;top:${(y - S / 2).toFixed(0)}px;width:${S.toFixed(0)}px;height:${S.toFixed(0)}px;--rs:${(Rs * 2).toFixed(0)}px"><div class="bh-orb" style="--c:${O(.92, .1, h + 25)}">${motes}</div><i class="bh-sh"></i><div class="bh-orb front" style="--c:${O(.95, .08, h + 30)}">${motes}</div></div>`;
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .bsk-ph,.bgscene .bsk-art{position:absolute;inset:0}
.bgscene .bsk-art{background-size:cover;background-position:center bottom;background-repeat:no-repeat;opacity:0;transition:opacity .6s ease}
.bgscene .bsk-art.on{opacity:1}.bgscene .bsk-art.now{transition:none}
.bgscene .bfx{position:absolute;display:block;pointer-events:none;will-change:transform,opacity;animation:var(--a) var(--d) linear var(--w) infinite}
.bfx.tw{--a:bskTw;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 6px 2px rgba(255,255,255,.45);animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes bskTw{from{opacity:.15;transform:scale(calc(var(--s) * .5))}to{opacity:1;transform:scale(var(--s))}}
.bfx.met{--a:bskMet;width:170px;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.9));transform-origin:100% 50%;opacity:0}
@keyframes bskMet{0%{opacity:0;transform:translate(0,0) rotate(-32deg) scaleX(.2)}2%{opacity:1}9%{opacity:0;transform:translate(-340px,212px) rotate(-32deg) scaleX(1)}100%{opacity:0;transform:translate(-340px,212px) rotate(-32deg) scaleX(1)}}
.bfx.aur{--a:bskAur;width:62vw;height:30vh;background:linear-gradient(0deg,transparent 0,color-mix(in srgb,var(--c) 70%,transparent) 14%,color-mix(in srgb,var(--c) 32%,transparent) 42%,transparent 100%);-webkit-mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent),repeating-linear-gradient(90deg,rgba(0,0,0,.35) 0,#000 1.2vw,rgba(0,0,0,.5) 2.6vw,rgba(0,0,0,.85) 3.4vw);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent),repeating-linear-gradient(90deg,rgba(0,0,0,.35) 0,#000 1.2vw,rgba(0,0,0,.5) 2.6vw,rgba(0,0,0,.85) 3.4vw);mask-composite:intersect;filter:blur(3px);transform-origin:50% 100%;animation-timing-function:ease-in-out;animation-direction:alternate;opacity:.7;mix-blend-mode:screen}
@keyframes bskAur{0%{transform:translateX(-3vw) skewX(-10deg) scaleY(.9);opacity:.45}50%{opacity:.85}100%{transform:translateX(4vw) skewX(9deg) scaleY(1.06);opacity:.55}}
.bfx.com{--a:bskCom;left:0;top:12%;width:0;height:0}
.bfx.com b{position:absolute;right:0;top:-4px;width:220px;height:8px;border-radius:8px;background:linear-gradient(90deg,rgba(190,230,255,0),rgba(200,235,255,.35) 60%,#fff);transform:rotate(-12deg);transform-origin:100% 50%;box-shadow:0 0 14px 3px rgba(200,235,255,.25)}
@keyframes bskCom{from{transform:translate(110vw,0)}to{transform:translate(-30vw,26vh)}}
.bfx.sat{--a:bskSat;left:-2%;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 5px 1px rgba(255,255,255,.6)}
@keyframes bskSat{0%{transform:translate(0,0);opacity:.9}48%{opacity:.9}50%{opacity:.25}52%{opacity:.9}100%{transform:translate(104vw,var(--y));opacity:.9}}
.bfx.pul{--a:none;width:0;height:0}
.bfx.pul b{position:absolute;left:-1px;top:-40vmax;width:2px;height:80vmax;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--c) 70%,transparent) 42%,#fff 50%,color-mix(in srgb,var(--c) 70%,transparent) 58%,transparent);box-shadow:0 0 18px 6px color-mix(in srgb,var(--c) 25%,transparent);animation:bskPul 6s linear infinite;opacity:.7}
.bfx.pul b+b{animation-delay:-3s;opacity:.35;width:1px}
.bfx.pul em{position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 0 20px 8px color-mix(in srgb,var(--c) 70%,transparent);animation:bskBeat .9s ease-in-out infinite alternate}
@keyframes bskPul{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes bskBeat{from{transform:scale(.7);opacity:.75}to{transform:scale(1.15);opacity:1}}
.bfx.glo{--a:bskGlo;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 75%,transparent),color-mix(in srgb,var(--c) 25%,transparent) 55%,transparent);mix-blend-mode:screen;animation-timing-function:ease-in-out;opacity:0}
@keyframes bskGlo{0%,100%{opacity:0;transform:scaleX(.7)}45%{opacity:.85;transform:scaleX(1)}70%{opacity:.35;transform:scaleX(1.08)}}
.bfx.fly{width:5px;height:5px;margin:-2px;border-radius:50%;background:#fff;box-shadow:0 0 6px 2px var(--c),0 0 16px 6px color-mix(in srgb,var(--c) 35%,transparent);animation:bskFly var(--d) ease-in-out var(--w) infinite alternate,bskBlink var(--b) ease-in-out var(--w) infinite}
@keyframes bskFly{0%{transform:translate(0,0)}33%{transform:translate(calc(var(--x) * .6),calc(var(--y) * -1))}66%{transform:translate(calc(var(--x) * -.4),var(--y))}100%{transform:translate(var(--x),calc(var(--y) * .4))}}
@keyframes bskBlink{0%,100%{opacity:0}30%{opacity:0}45%{opacity:1}65%{opacity:.9}80%{opacity:0}}
.bfx.fla{--a:bskFla;border-radius:50%;background:radial-gradient(closest-side,rgba(235,242,255,.85),rgba(200,215,255,.32) 40%,transparent);mix-blend-mode:screen;opacity:0}
@keyframes bskFla{0%,6.9%,100%{opacity:0}1%{opacity:.9}1.8%{opacity:.15}2.6%{opacity:1}4.5%{opacity:.25}}
.bfx.cor{--a:none}
.bfx.cor em{position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.55),rgba(255,255,255,.16) 30%,transparent 70%);mix-blend-mode:screen;animation:bskCor 7s ease-in-out infinite alternate}
.bfx.cor b{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(rgba(255,255,255,.22) 0 4deg,transparent 7deg 17deg,rgba(255,255,255,.12) 20deg 23deg,transparent 26deg 37deg);-webkit-mask-image:radial-gradient(closest-side,transparent 20%,#000 24%,rgba(0,0,0,.4) 50%,transparent 85%);mask-image:radial-gradient(closest-side,transparent 20%,#000 24%,rgba(0,0,0,.4) 50%,transparent 85%);mix-blend-mode:screen;animation:bskPul 240s linear infinite;opacity:.6}
@keyframes bskCor{from{opacity:.45;transform:scale(.96)}to{opacity:1;transform:scale(1.05)}}
.bgscene .bh-hole{position:absolute}
.bh-sh{position:absolute;left:50%;top:50%;width:var(--rs);height:var(--rs);margin:calc(var(--rs) / -2);border-radius:50%;background:radial-gradient(closest-side,#020105 92%,rgba(2,1,5,0));z-index:1}
.bh-orb{position:absolute;inset:0;transform:scaleY(.19);z-index:0}
.bh-orb.front{z-index:2;clip-path:inset(50% 0 0 0)}
.bh-orb:not(.front){clip-path:inset(0 0 50% 0)}
.bh-orb b{position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fff;box-shadow:0 0 6px 2px var(--c),0 0 14px 4px color-mix(in srgb,var(--c) 40%,transparent);opacity:var(--z);animation:bskOrb var(--d) linear infinite}
@keyframes bskOrb{from{transform:rotate(var(--a)) translateX(var(--r)) rotate(calc(var(--a) * -1))}to{transform:rotate(calc(var(--a) - 360deg)) translateX(var(--r)) rotate(calc(var(--a) * -1 + 360deg))}}
@media (prefers-reduced-motion:reduce){.bgscene .bfx,.bgscene .bfx *,.bh-orb b{animation-play-state:paused}}`;
  document.head.appendChild(st);
}
// the skin's scene in el (the page's fixed background): at once the sky's colours and the moving things, then the painting fades in
// (painted when the page is idle, or straight from the browser's cache)
function layer(el, id) {
  if (!el) return;
  const I = info(id); if (!I || !ART()) { el.innerHTML = ''; el.dataset.bsk = ''; return; }
  style();
  const s = SK[id], o = innerWidth >= innerHeight ? 'l' : 'p', hz = s.p === 'horizon', placed = hz || PLACED[s.fx], key = id + '|' + o + (placed ? '|' + innerWidth + 'x' + innerHeight : '');
  if (el.dataset.bsk === key) return;
  el.dataset.bsk = key;
  const S = scene(id) || TOUR;
  el.innerHTML = `<i class="bsk-ph" style="background:linear-gradient(180deg,${S.bg} 0,${S.sky0} 62%,${S.bg} 100%)"></i><i class="bsk-art"></i>${hz ? bhHtml(id, o) : ''}${fxHtml(id, o)}`;
  const art = el.querySelector('.bsk-art');
  let sync = true;
  artFor(id, o, url => { if (el.dataset.bsk !== key) return; art.style.backgroundImage = `url("${url}")`; if (sync) art.classList.add('now'); art.classList.add('on'); });
  sync = false;
}

// ---------------------------------------------------------- the picker, the book, trying on (the same UI as ひとふでライン's)
const ORDER = ['N', 'UR', 'SSR', 'SR', 'R'];
const sorted = own => list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || ORDER.indexOf(rarity(a)) - ORDER.indexOf(rarity(b)) || list.indexOf(a) - list.indexOf(b));
const rarTag = (id, lg) => rarity(id) === 'N' ? `<span class="hsk-st">${esc(t('start', lg))}</span>` : `<span class="rar ${rarity(id)}">${rarity(id)}</span>`;
function gridHtml(ctx, attr) {
  const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
  return `<div class="hsk-grid">${sorted(own).map(id => `<button type="button" class="hsk-pick${own[id] ? '' : ' lock'}${id === cur ? ' on' : ''}" ${attr}="${id}" ${own[id] ? '' : 'disabled'}${id === 'tour' ? ` title="${esc(t('tour', lg))}"` : ''}><img ${own[id] ? thumbTag(id) : `src="${BLANK}"`} alt="" decoding="async"${own[id] ? '' : ' hidden'}>${own[id] ? '' : '<span class="hsk-lk"></span>'}<span class="hsk-nm">${rarTag(id, lg)}${info(id).moving && own[id] ? `<em>${esc(t('moving', lg))}</em>` : ''}<b>${own[id] ? esc(name(id, lg)) : '？？？'}</b></span></button>`).join('')}</div>`;
}
const countOwned = ctx => { const own = ctx.owned(); return list.filter(id => own[id]).length; };
function bookHtml(ctx) { return `<p class="anote">${esc(t('note', ctx.lang, { g: ctx.game || '' }))} · ${esc(t('owned', ctx.lang, { n: countOwned(ctx), m: list.length }))}</p>` + gridHtml(ctx, 'data-hskw'); }
function wireBook(host, ctx, redraw) { host.querySelectorAll('[data-hskw]:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.hskw); redraw && redraw(); }); fillThumbs(); }
function openPicker(ctx) {
  const lg = ctx.lang;
  ctx.openModal(`<div class="ahd"><h3>${esc(t('pick', lg))}</h3></div>${bookHtml(ctx)}<div class="mact"><button type="button" class="btn go" id="hskOk">${esc(t('close', lg))}</button></div>`, 'hskm');
  const host = document.querySelector('.hskm') || document;
  wireBook(host, ctx, () => openPicker(ctx));
  const ok = document.getElementById('hskOk'); if (ok) ok.onclick = () => ctx.closeModal();
}
function close() { const b = document.querySelector('.hsk-try'); if (b) b.remove(); }
function tryOn(ctx, id) {
  close(); ctx.preview(id);
  const lg = ctx.lang, bar = document.createElement('div'); bar.className = 'hsk-try'; bar.setAttribute('dir', lg === 'ar' ? 'rtl' : 'ltr');
  bar.innerHTML = `<img ${thumbTag(id)} alt=""><b>${esc(name(id, lg))}</b><button type="button" class="btn ghost sm" data-b>${esc(t('back', lg))}</button><button type="button" class="btn go sm" data-w>${esc(t('wear', lg))}</button>`;
  document.body.appendChild(bar); fillThumbs();
  bar.querySelector('[data-b]').onclick = () => { bar.remove(); ctx.preview(''); };
  bar.querySelector('[data-w]').onclick = () => { bar.remove(); ctx.wear(id); };
}

window.BHSkins = { list, starters: STARTERS.slice(), info, scene, name, rarity, thumb, thumbTag, fillThumbs, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, _spec: id => SK[id] ? spec(id) : null };
})();
