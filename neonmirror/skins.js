/* プリズマティカ — its own skins (2026-12-09 ユーザー「ビジュアルの方針としては最近ブラックホールでやってるのと同じ問題点がこちらにもあるので
   同様の方針でビジュアルをリッチに」: the same way as ヴォイドスコープ — the gacha gives characters and skins of this game; the shared skins
   are not used here).
   A skin is a neon night in the city (a skyline, an avenue, a back alley, a canal, a harbour, a rooftop, a highway, a Ferris wheel, a
   grid horizon, a radio tower, a station square, a roadside diner, a pier, an arcade, a tunnel of light) in one colour: the picture
   behind home / the stages / the board, the page's hue, and the board's room (its glass, its rims, its emitters and its own neon).
   The first starter, ネオンめぐり, keeps the game's own rooms that change every ten stages. The SSR / UR ones add moving things (rain
   with ripples, soft drifting lights, light trails along the highway, fireworks, searchlights, a scanline on the grid, rings racing
   down the tunnel) as CSS (transform / opacity only).
   72 skins: 4 starters + 68 from the gacha (R 26 · SR 23 · SSR 13 · UR 6).
   The pictures are SVG shapes drawn by skinvec.js (NMArt) in the manner of a careful flat illustration (layers in the haze, lit and
   shaded faces, neon tubes with a white core and a real blurred glow that falls on the walls and shines again in wet streets or water;
   never a bare line), crisp at any size.
   API (meta.js / app.js): NMSkins.list / starters / info(id) / scene(id) / name(id, lang) / rarity(id) / thumb(id) / thumbTag(id) /
     fillThumbs() / pool(r) / layer(el, id) / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
   ctx = { lang, game, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// places and whole names (the starter that keeps the game's own rooms, and the moving ones): [names in the 14 languages]
const PLACE = {
  skyline: ["摩天楼", "Skyline", "天际线", "天際線", "스카이라인", "Horizonte urbano", "Ligne d’horizon", "Horizonte urbano", "Skyline", "Небоскрёбы", "Gökdelenler", "Cakrawala kota", "गगनचुंबी इमारतें", "ناطحات السحاب"],
  avenue: ["大通り", "Avenue", "大街", "大街", "대로", "Avenida", "Avenue", "Avenida", "Allee", "Проспект", "Bulvar", "Jalan raya", "चौड़ी सड़क", "جادّة"],
  alley: ["路地裏", "Back alley", "小巷", "小巷", "뒷골목", "Callejón", "Ruelle", "Beco", "Gasse", "Переулок", "Ara sokak", "Gang sempit", "गली", "زقاق"],
  canal: ["運河", "Canal", "运河", "運河", "운하", "Canal", "Canal", "Canal", "Kanal", "Канал", "Kanal", "Kanal", "नहर", "قناة"],
  harbor: ["港", "Harbor", "港湾", "港灣", "항구", "Puerto", "Port", "Porto", "Hafen", "Гавань", "Liman", "Pelabuhan", "बंदरगाह", "ميناء"],
  rooftop: ["屋上", "Rooftop", "屋顶天台", "屋頂天台", "옥상", "Azotea", "Toit-terrasse", "Terraço", "Dachterrasse", "Крыша", "Çatı katı", "Atap gedung", "छत", "سطح المبنى"],
  highway: ["高速道路", "Highway", "高速公路", "高速公路", "고속도로", "Autopista", "Autoroute", "Rodovia", "Autobahn", "Шоссе", "Otoyol", "Jalan tol", "राजमार्ग", "طريق سريع"],
  wheel: ["観覧車", "Ferris wheel", "摩天轮", "摩天輪", "대관람차", "Noria", "Grande roue", "Roda-gigante", "Riesenrad", "Колесо обозрения", "Dönme dolap", "Bianglala", "विशाल झूला", "عجلة دوّارة"],
  grid: ["グリッドの地平", "Grid horizon", "网格地平线", "網格地平線", "격자 지평선", "Horizonte de rejilla", "Horizon quadrillé", "Horizonte em grade", "Gitterhorizont", "Сеточный горизонт", "Izgara ufku", "Cakrawala grid", "ग्रिड क्षितिज", "أفق الشبكة"],
  tower: ["電波塔", "Radio tower", "电视塔", "電視塔", "전파탑", "Torre de radio", "Tour hertzienne", "Torre de rádio", "Funkturm", "Телебашня", "Radyo kulesi", "Menara radio", "रेडियो टावर", "برج الإرسال"],
  station: ["駅前", "Station square", "车站前", "車站前", "역 앞", "Plaza de la estación", "Place de la gare", "Praça da estação", "Bahnhofsplatz", "Привокзальная площадь", "İstasyon meydanı", "Depan stasiun", "स्टेशन चौक", "ساحة المحطة"],
  diner: ["ダイナー", "Diner", "路边餐馆", "路邊餐館", "다이너", "Cafetería de carretera", "Diner", "Lanchonete de estrada", "Diner", "Придорожное кафе", "Yol kenarı lokantası", "Restoran pinggir jalan", "ढाबा", "مطعم على الطريق"],
  pier: ["桟橋", "Pier", "栈桥", "棧橋", "잔교", "Muelle", "Jetée", "Píer", "Seebrücke", "Пирс", "İskele", "Dermaga", "घाट", "رصيف بحري"],
  arcade: ["ゲームセンター", "Arcade", "游戏厅", "遊戲廳", "오락실", "Salón recreativo", "Salle d’arcade", "Fliperama", "Spielhalle", "Игровой зал", "Oyun salonu", "Arkade", "आर्केड", "صالة ألعاب"],
  tunnel: ["光のトンネル", "Tunnel of light", "光之隧道", "光之隧道", "빛의 터널", "Túnel de luz", "Tunnel de lumière", "Túnel de luz", "Lichttunnel", "Тоннель света", "Işık tüneli", "Terowongan cahaya", "रोशनी की सुरंग", "نفق الضوء"],
};
const NM = {
  tour: ["ネオンめぐり", "Neon tour", "霓虹巡游", "霓虹巡遊", "네온 투어", "Ruta de neón", "Tour des néons", "Roteiro neon", "Neon-Tour", "Неоновый маршрут", "Neon turu", "Tur neon", "नियॉन यात्रा", "جولة النيون"],
  rainAlley: ["雨の路地裏", "Rainy alley", "雨中小巷", "雨中小巷", "비 내리는 뒷골목", "Callejón lluvioso", "Ruelle sous la pluie", "Beco chuvoso", "Regengasse", "Дождливый переулок", "Yağmurlu ara sokak", "Gang di kala hujan", "बारिश वाली गली", "زقاق ممطر"],
  rainAve: ["雨の大通り", "Rainy avenue", "雨中大街", "雨中大街", "비 내리는 대로", "Avenida bajo la lluvia", "Avenue sous la pluie", "Avenida chuvosa", "Allee im Regen", "Проспект под дождём", "Yağmurlu bulvar", "Jalan raya berhujan", "बारिश वाली सड़क", "جادّة ممطرة"],
  bokehCanal: ["光のにじむ運河", "Canal of soft lights", "光晕运河", "光暈運河", "빛이 번지는 운하", "Canal de luces difusas", "Canal aux lumières floues", "Canal de luzes suaves", "Kanal der weichen Lichter", "Канал размытых огней", "Yumuşak ışıklı kanal", "Kanal cahaya lembut", "धुंधली रोशनी की नहर", "قناة الأضواء الناعمة"],
  trails: ["光の帯の高速道路", "Light-trail highway", "光轨高速公路", "光軌高速公路", "빛줄기 고속도로", "Autopista de estelas de luz", "Autoroute aux traînées lumineuses", "Rodovia de rastros de luz", "Lichtspur-Autobahn", "Шоссе световых следов", "Işık izli otoyol", "Jalan tol jejak cahaya", "रोशनी की लकीरों वाला राजमार्ग", "طريق خطوط الضوء"],
  fwHarbor: ["花火の港", "Fireworks harbor", "烟花港湾", "煙火港灣", "불꽃놀이 항구", "Puerto de fuegos artificiales", "Port des feux d’artifice", "Porto dos fogos", "Feuerwerkshafen", "Гавань фейерверков", "Havai fişek limanı", "Pelabuhan kembang api", "आतिशबाज़ी का बंदरगाह", "ميناء الألعاب النارية"],
  fwPier: ["花火の桟橋", "Fireworks pier", "烟花栈桥", "煙火棧橋", "불꽃놀이 잔교", "Muelle de fuegos artificiales", "Jetée des feux d’artifice", "Píer dos fogos", "Feuerwerks-Seebrücke", "Пирс фейерверков", "Havai fişek iskelesi", "Dermaga kembang api", "आतिशबाज़ी का घाट", "رصيف الألعاب النارية"],
  search: ["サーチライトの摩天楼", "Searchlight skyline", "探照灯天际线", "探照燈天際線", "서치라이트 스카이라인", "Horizonte de reflectores", "Ville aux projecteurs", "Horizonte de holofotes", "Scheinwerfer-Skyline", "Небоскрёбы в прожекторах", "Projektörlü gökdelenler", "Kota lampu sorot", "सर्चलाइट वाला शहर", "ناطحات الكشافات"],
  scanGrid: ["走査線のグリッド", "Scanline grid", "扫描线网格", "掃描線網格", "주사선 격자", "Rejilla de barrido", "Grille à balayage", "Grade de varredura", "Scanlinien-Gitter", "Сетка развёртки", "Tarama çizgili ızgara", "Grid garis pindai", "स्कैनलाइन ग्रिड", "شبكة خطوط المسح"],
  bokehWheel: ["光のにじむ観覧車", "Glowing Ferris wheel", "光晕摩天轮", "光暈摩天輪", "빛이 번지는 관람차", "Noria de luces difusas", "Grande roue lumineuse", "Roda-gigante luminosa", "Leuchtendes Riesenrad", "Колесо в огнях", "Işıltılı dönme dolap", "Bianglala bercahaya", "जगमगाता झूला", "عجلة الأضواء"],
  rainStation: ["雨の駅前", "Rainy station", "雨中车站", "雨中車站", "비 내리는 역 앞", "Estación bajo la lluvia", "Gare sous la pluie", "Estação chuvosa", "Bahnhof im Regen", "Вокзал под дождём", "Yağmurlu istasyon", "Stasiun berhujan", "बारिश में स्टेशन", "محطة ممطرة"],
  pulseTunnel: ["脈打つトンネル", "Pulsing tunnel", "脉动隧道", "脈動隧道", "맥박 치는 터널", "Túnel palpitante", "Tunnel pulsant", "Túnel pulsante", "Pulsierender Tunnel", "Пульсирующий тоннель", "Nabız atan tünel", "Terowongan berdenyut", "धड़कती सुरंग", "نفق نابض"],
  bokehRoof: ["光のにじむ屋上", "Rooftop of soft lights", "光晕天台", "光暈天台", "빛이 번지는 옥상", "Azotea de luces difusas", "Toit aux lumières floues", "Terraço de luzes suaves", "Dach der weichen Lichter", "Крыша в мягких огнях", "Yumuşak ışıklı çatı", "Atap cahaya lembut", "धुंधली रोशनी की छत", "سطح الأضواء الناعمة"],
  rainDiner: ["雨のダイナー", "Rainy diner", "雨中餐馆", "雨中餐館", "비 내리는 다이너", "Cafetería bajo la lluvia", "Diner sous la pluie", "Lanchonete na chuva", "Diner im Regen", "Кафе под дождём", "Yağmurlu lokanta", "Restoran di kala hujan", "बारिश में ढाबा", "مطعم تحت المطر"],
  fwTower: ["花火の電波塔", "Fireworks tower", "烟花电视塔", "煙火電視塔", "불꽃놀이 전파탑", "Torre de fuegos artificiales", "Tour des feux d’artifice", "Torre dos fogos", "Feuerwerksturm", "Башня фейерверков", "Havai fişek kulesi", "Menara kembang api", "आतिशबाज़ी का टावर", "برج الألعاب النارية"],
  fwWheel: ["花火の観覧車", "Fireworks Ferris wheel", "烟花摩天轮", "煙火摩天輪", "불꽃놀이 관람차", "Noria de fuegos artificiales", "Grande roue des feux d’artifice", "Roda-gigante dos fogos", "Feuerwerks-Riesenrad", "Колесо фейерверков", "Havai fişekli dönme dolap", "Bianglala kembang api", "आतिशबाज़ी का झूला", "عجلة الألعاب النارية"],
  sunsetGrid: ["夕陽のグリッド", "Sunset grid", "夕阳网格", "夕陽網格", "석양의 격자", "Rejilla del ocaso", "Grille du couchant", "Grade do pôr do sol", "Abendrot-Gitter", "Закатная сетка", "Gün batımı ızgarası", "Grid senja", "सूर्यास्त ग्रिड", "شبكة الغروب"],
  warp: ["ワープトンネル", "Warp tunnel", "曲速隧道", "曲速隧道", "워프 터널", "Túnel de salto", "Tunnel de distorsion", "Túnel de dobra", "Warp-Tunnel", "Тоннель гиперпрыжка", "Işınlanma tüneli", "Terowongan warp", "वार्प सुरंग", "نفق الالتفاف"],
  rainArcade: ["雨のゲームセンター", "Rainy arcade", "雨中游戏厅", "雨中遊戲廳", "비 내리는 오락실", "Salón recreativo bajo la lluvia", "Arcade sous la pluie", "Fliperama na chuva", "Spielhalle im Regen", "Игровой зал под дождём", "Yağmurlu oyun salonu", "Arkade berhujan", "बारिश में आर्केड", "صالة ألعاب ممطرة"],
  nightDrive: ["真夜中のドライブ", "Midnight drive", "午夜兜风", "午夜兜風", "한밤의 드라이브", "Paseo de medianoche", "Virée de minuit", "Passeio à meia-noite", "Mitternachtsfahrt", "Полуночная поездка", "Gece yarısı yolculuğu", "Berkendara tengah malam", "आधी रात की सैर", "جولة منتصف الليل"],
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
// [id, place, colour word (or a whole name: NM), rarity, hue, moving fx]
const DEF = [
  ['tour', 'skyline', 'NM:tour', 'N', 300], ['avenue-violet', 'avenue', 'violet', 'N', 296], ['canal-teal', 'canal', 'teal', 'N', 192], ['harbor-indigo', 'harbor', 'indigo', 'N', 265],
  ['sky-rose', 'skyline', 'rose', 'R', 345], ['sky-amber', 'skyline', 'amber', 'R', 60], ['ave-teal', 'avenue', 'teal', 'R', 190], ['ave-crimson', 'avenue', 'crimson', 'R', 20],
  ['alley-violet', 'alley', 'violet', 'R', 292], ['alley-emerald', 'alley', 'emerald', 'R', 160], ['alley-rose', 'alley', 'rose', 'R', 350], ['canal-amber', 'canal', 'amber', 'R', 55],
  ['canal-indigo', 'canal', 'indigo', 'R', 268], ['harbor-teal', 'harbor', 'teal', 'R', 196], ['harbor-rose', 'harbor', 'rose', 'R', 340], ['roof-violet', 'rooftop', 'violet', 'R', 288],
  ['roof-azure', 'rooftop', 'azure', 'R', 230], ['hw-crimson', 'highway', 'crimson', 'R', 25], ['hw-indigo', 'highway', 'indigo', 'R', 262], ['wheel-teal', 'wheel', 'teal', 'R', 185],
  ['wheel-violet', 'wheel', 'violet', 'R', 300], ['st-amber', 'station', 'amber', 'R', 62], ['st-teal', 'station', 'teal', 'R', 195], ['diner-rose', 'diner', 'rose', 'R', 345],
  ['diner-azure', 'diner', 'azure', 'R', 225], ['pier-indigo', 'pier', 'indigo', 'R', 255], ['pier-amber', 'pier', 'amber', 'R', 50], ['arc-violet', 'arcade', 'violet', 'R', 290],
  ['tun-teal', 'tunnel', 'teal', 'R', 190], ['grid-violet', 'grid', 'violet', 'R', 300],
  ['sky-ice', 'skyline', 'ice', 'SR', 225], ['sky-emerald', 'skyline', 'emerald', 'SR', 155], ['ave-gold', 'avenue', 'gold', 'SR', 75], ['ave-azure', 'avenue', 'azure', 'SR', 232],
  ['alley-crimson', 'alley', 'crimson', 'SR', 15], ['canal-violet', 'canal', 'violet', 'SR', 295], ['canal-silver', 'canal', 'silver', 'SR', 250], ['harbor-amber', 'harbor', 'amber', 'SR', 58],
  ['roof-rose', 'rooftop', 'rose', 'SR', 350], ['roof-gold', 'rooftop', 'gold', 'SR', 70], ['hw-teal', 'highway', 'teal', 'SR', 192], ['hw-violet', 'highway', 'violet', 'SR', 285],
  ['wheel-rose', 'wheel', 'rose', 'SR', 340], ['wheel-gold', 'wheel', 'gold', 'SR', 72], ['tower-indigo', 'tower', 'indigo', 'SR', 262], ['tower-crimson', 'tower', 'crimson', 'SR', 20],
  ['st-violet', 'station', 'violet', 'SR', 290], ['diner-emerald', 'diner', 'emerald', 'SR', 160], ['pier-rose', 'pier', 'rose', 'SR', 345], ['arc-teal', 'arcade', 'teal', 'SR', 190],
  ['arc-crimson', 'arcade', 'crimson', 'SR', 22], ['tun-violet', 'tunnel', 'violet', 'SR', 295], ['grid-azure', 'grid', 'azure', 'SR', 228],
  ['rain-alley', 'alley', 'NM:rainAlley', 'SSR', 280, 'rain'], ['rain-ave', 'avenue', 'NM:rainAve', 'SSR', 205, 'rain'], ['bokeh-canal', 'canal', 'NM:bokehCanal', 'SSR', 330, 'bokeh'],
  ['trails', 'highway', 'NM:trails', 'SSR', 240, 'trails'], ['fw-harbor', 'harbor', 'NM:fwHarbor', 'SSR', 300, 'fireworks'], ['fw-pier', 'pier', 'NM:fwPier', 'SSR', 30, 'fireworks'],
  ['search', 'skyline', 'NM:search', 'SSR', 250, 'search'], ['scan-grid', 'grid', 'NM:scanGrid', 'SSR', 320, 'scan'], ['bokeh-wheel', 'wheel', 'NM:bokehWheel', 'SSR', 300, 'bokeh'],
  ['rain-st', 'station', 'NM:rainStation', 'SSR', 215, 'rain'], ['pulse-tun', 'tunnel', 'NM:pulseTunnel', 'SSR', 190, 'pulse'], ['bokeh-roof', 'rooftop', 'NM:bokehRoof', 'SSR', 200, 'bokeh'],
  ['rain-diner', 'diner', 'NM:rainDiner', 'SSR', 262, 'rain'],
  ['fw-tower', 'tower', 'NM:fwTower', 'UR', 300, 'fireworks'], ['fw-wheel', 'wheel', 'NM:fwWheel', 'UR', 340, 'fireworks'], ['sunset-grid', 'grid', 'NM:sunsetGrid', 'UR', 40, 'scan'],
  ['warp', 'tunnel', 'NM:warp', 'UR', 330, 'pulse'], ['rain-arc', 'arcade', 'NM:rainArcade', 'UR', 250, 'rain'], ['night-drive', 'highway', 'NM:nightDrive', 'UR', 300, 'trails'],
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
  note: ['{g}専用のスキン。背景の夜景と、盤の部屋の色・ページの色が変わります。', 'Skins for {g} only: they change the night scene behind, the board’s room and the page colours.', '{g}专用皮肤：改变背景夜景、棋盘房间的颜色和页面颜色。', '{g}專用造型：改變背景夜景、盤面房間的顏色和頁面顏色。', '{g} 전용 스킨. 배경 야경과 판의 방 색, 페이지 색이 바뀌어요.', 'Aspectos solo de {g}: cambian el paisaje nocturno del fondo, la sala del tablero y los colores.', 'Habillages propres à {g} : ils changent la vue nocturne, la salle du plateau et les couleurs.', 'Visuais só do {g}: mudam a paisagem noturna do fundo, a sala do tabuleiro e as cores.', 'Skins nur für {g}: Sie ändern die nächtliche Kulisse, den Raum des Bretts und die Farben.', 'Облики только для «{g}»: меняют ночной пейзаж за полем, комнату поля и цвета.', 'Yalnızca {g} için görünümler: arka plandaki gece manzarasını, tahtanın odasını ve renkleri değiştirir.', 'Tampilan khusus {g}: mengubah pemandangan malam di latar, ruang papan, dan warna.', 'सिर्फ़ {g} की स्किन: पीछे का रात का दृश्य, बोर्ड का कमरा और रंग बदलते हैं।', 'مظاهر خاصة بـ{g}: تغيّر المنظر الليلي في الخلفية وغرفة اللوحة والألوان.'],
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
  tour: ['盤の部屋の色が10面ごとに変わる', 'The board’s room changes colour every 10 stages', '每10关棋盘房间的颜色会变化', '每10關盤面房間的顏色會變化', '10판마다 판의 방 색이 바뀌어요', 'La sala del tablero cambia de color cada 10 fases', 'La salle du plateau change de couleur tous les 10 niveaux', 'A sala do tabuleiro muda de cor a cada 10 fases', 'Der Raum des Bretts wechselt alle 10 Level die Farbe', 'Комната поля меняет цвет каждые 10 уровней', 'Tahtanın odası her 10 bölümde renk değiştirir', 'Ruang papan berganti warna tiap 10 tahap', 'हर 10 स्टेज पर बोर्ड के कमरे का रंग बदलता है', 'يتغيّر لون غرفة اللوحة كل 10 مراحل'],
};
const t = (k, lg, v) => { let s = (TX[k] || [k])[li(lg)] || (TX[k] || [k])[1] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------- colours
const O = (L0, C0, h) => window.NMArt.O(L0, C0, h);
const greyish = s => s.c === 'silver';
// the board's room for a skin (board.js SCENES): the glass a deep night in the skin's hue, the rims and the emitters' rings a lighter
// shade of it, the room's own neon (the hint, the cursor, the glow round the plate) a bright colour of it; the same lightness as the
// game's own six rooms, so the lasers' colours read the same. null for ネオンめぐり (the board keeps its own rooms).
const scCache = {};
function scene(id) {
  const s = SK[id]; if (!s || id === 'tour') return null;
  if (scCache[id]) return scCache[id];
  const h0 = s.hue, yel = h0 >= 45 && h0 <= 115, h = yel ? 40 + (h0 - 45) * .3 : h0, k = (greyish(s) ? .3 : 1) * (yel ? .75 : 1);
  return (scCache[id] = {
    bg: O(.13, .035 * k, h), p0: O(.2, .05 * k, h), p1: O(.165, .045 * k, h), cell: O(.245, .055 * k, h), cell2: O(.215, .05 * k, h),
    edge: O(.37, .085 * k, h), ring: O(.41, .085 * k, h), glass: O(.18, .05 * k, h), accent: greyish(s) ? O(.93, .04, h) : O(.84, .16, h + (yel ? -5 : 0)), name: 'sk:' + id,
  });
}
function info(id) {
  const s = SK[id]; if (!s) return null;
  return { id, r: s.r, hue: s.hue, page: O(.3, greyish(s) ? .03 : .08, s.hue), dark: 1, art: true, moving: !!s.fx, tour: id === 'tour' };
}

// ---------------------------------------------------------- the picture behind (drawn with shapes by skinvec.js, an SVG)
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const spec = id => { const s = SK[id]; return { id, p: s.p, hue: s.hue, grey: greyish(s), fx: s.fx }; };
const ART = () => window.NMArt;
const f1 = n => Math.round(n * 10) / 10;
const blobUrl = svg => { try { return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch (e) { return 'data:image/svg+xml,' + encodeURIComponent(svg); } };
const arts = {};
// (2026-12-09 ユーザー「背景がごちゃごちゃしていてみづらいので、もっとシンプルな背景に」) the first starter, ネオンめぐり — the page
// everyone sees first — is no city any more: a quiet night of deep violet, one soft magenta glow rising from below and a faint cyan
// one in a top corner, nothing drawn on it, so the cards and the board stand out. The gacha's skins keep their pictures.
function plainSvg(o) {
  const [W, H] = ART().DIM[o], L = o === 'l';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs>`
    + `<linearGradient id="pl_s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0818"/><stop offset=".6" stop-color="#120c26"/><stop offset="1" stop-color="#0d0a1e"/></linearGradient>`
    + `<radialGradient id="pl_m" cx=".5" cy="1" r="${L ? .62 : .75}" gradientTransform="translate(.5 1) scale(1 ${L ? .62 : .5}) translate(-.5 -1)"><stop offset="0" stop-color="#b8329f" stop-opacity=".3"/><stop offset=".45" stop-color="#7a2380" stop-opacity=".12"/><stop offset="1" stop-color="#3a1450" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="pl_c" cx="${L ? .12 : .1}" cy="0" r="${L ? .45 : .6}"><stop offset="0" stop-color="#2aa6c8" stop-opacity=".1"/><stop offset="1" stop-color="#2aa6c8" stop-opacity="0"/></radialGradient>`
    + `</defs><rect width="${W}" height="${H}" fill="url(#pl_s)"/><rect width="${W}" height="${H}" fill="url(#pl_m)"/><rect width="${W}" height="${H}" fill="url(#pl_c)"/></svg>`;
}
function artFor(id, o, cb) {
  const key = id + '|' + o;
  if (!arts[key]) arts[key] = blobUrl(id === 'tour' ? plainSvg(o) : ART().svg(spec(id), o, 'a'));
  cb(arts[key]);
}

// a thumbnail (320×200): the picture, a still of what moves, and a corner of the board (the glass plate, an emitter, a mirror and a
// laser that turns at it, with its glow)
const thumbs = {};
const TOUR = { bg: '#08061a', p0: '#141034', p1: '#0e0b26', cell: '#1e1a44', cell2: '#171437', edge: '#3a3378', ring: '#453d8c', glass: '#100d2c', accent: '#ff52d9' };
function thumbSvg(id) {
  const s = SK[id], S = scene(id) || TOUR, P = 't_';
  let n0 = 0; const gid = () => P + 'g' + (n0++);
  const defs = [];
  const radial = (col, a) => { const g = gid(); defs.push(`<radialGradient id="${g}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset=".35" stop-color="${col}" stop-opacity="${f1(a * 450) / 1000}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`); return `url(#${g})`; };
  const gl = (x, y, R, col, a, sy) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(R)}" ry="${f1(R * (sy || 1))}" fill="${radial(col, a)}"/>`;
  const scene0 = (id === 'tour' ? plainSvg('l') : ART().svg(spec(id), 'l', 'a')).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  let b = `<g transform="scale(.2)">${scene0}</g>`;
  // the moving skins: a still of what moves
  { const r = rng(id + 'th'), h = s.hue; let f = '';
    if (s.fx === 'rain') { let d = ''; for (let i = 0; i < 46; i++) { const x = r() * 330, y = r() * 200, l = 8 + r() * 10; d += `M${f1(x)} ${f1(y)}l${f1(-l * .2)} ${f1(l)}`; } f += `<path d="${d}" stroke="#dfe8ff" stroke-opacity=".38" stroke-width=".8" stroke-linecap="round"/>`; }
    if (s.fx === 'bokeh') for (let i = 0; i < 9; i++) f += gl(r() * 320, 20 + r() * 150, 6 + r() * 12, O(.85, .15, h + [0, 150, -75][i % 3]), .45);
    if (s.fx === 'trails') { const A = ART().anchors(s.p, 'l'), q = A.road(1000 * .028).map(([x, y]) => [x * .2, y * .2]), g = gid();
      defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="220" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>`);
      f += `<path d="M${q[0].join(' ')}C${q[1].join(' ')} ${q[2].join(' ')} ${q[3].join(' ')}" fill="none" stroke="url(#${g})" stroke-width="1.6"/>`; }
    if (s.fx === 'fireworks') [[230, 48, 26, h + 150], [120, 36, 18, h]].forEach(([x, y, R, hh]) => { const c = O(.86, .17, hh); let d = ''; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; d += `M${f1(x + Math.cos(a) * R * .35)} ${f1(y + Math.sin(a) * R * .35)}L${f1(x + Math.cos(a) * R)} ${f1(y + Math.sin(a) * R)}`; }
      f += gl(x, y, R * 1.4, c, .35) + `<path d="${d}" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`; });
    if (s.fx === 'search') [[100, -18], [210, 14]].forEach(([x, a]) => { const g = gid(); defs.push(`<linearGradient id="${g}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
      f += `<path d="M${x - 3} 200L${x - 22} 0H${x + 22}L${x + 3} 200Z" fill="url(#${g})" transform="rotate(${a} ${x} 200)"/>`; });
    if (s.fx === 'scan') { const y = 160, c = O(.9, .12, h); f += gl(160, y, 170, c, .5, .03) + `<rect x="0" y="${y - .8}" width="320" height="1.6" fill="${c}"/>`; }
    if (s.fx === 'pulse') { const c = O(.88, .14, h); f += `<rect x="70" y="40" width="180" height="120" rx="26" fill="none" stroke="${c}" stroke-width="2.2" opacity=".7"/>` + gl(160, 100, 60, c, .3); }
    b += f; }
  // the board's corner, bottom-left: a glass plate in a dark frame, an emitter on the left edge, a laser to a mirror that turns it up
  const cw = 20, n = 4, x0 = 64, y0 = 200 - 10 - cw * (n + 1), g1 = gid(), g2 = gid(), fl = gid(), lc = S.accent;
  defs.push(`<linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y0 + cw * (n + 1)}"><stop offset="0" stop-color="${S.p0}"/><stop offset="1" stop-color="${S.p1}"/></linearGradient><linearGradient id="${g2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.cell}"/><stop offset="1" stop-color="${S.cell2}"/></linearGradient><filter id="${fl}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>`);
  let bd = gl(x0 + cw * (n + 1) / 2, y0 + cw * (n + 1) / 2, cw * (n + 1) * .9, lc, .22);
  bd += `<rect x="${x0 - 4}" y="${y0 - 4}" width="${cw * (n + 1) + 8}" height="${cw * (n + 1) + 8}" rx="12" fill="${S.bg}" opacity=".92"/><rect x="${x0}" y="${y0}" width="${cw * (n + 1)}" height="${cw * (n + 1)}" rx="9" fill="url(#${g1})"/>`;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) bd += `<rect x="${f1(x0 + cw * (.5 + i) + 1.2)}" y="${f1(y0 + cw * (.5 + j) + 1.2)}" width="${cw - 2.4}" height="${cw - 2.4}" rx="3.4" fill="url(#${g2})"/><rect x="${f1(x0 + cw * (.5 + i) + 1.2)}" y="${f1(y0 + cw * (.5 + j) + 1.2)}" width="${cw - 2.4}" height="1.2" rx=".6" fill="${S.edge}" opacity=".8"/>`;
  // the laser: from the emitter at row 2, right to the mirror in column 3, then up out of the top
  const ex = x0 + cw * .5 - 1, ly = y0 + cw * 2, mx = x0 + cw * 3, path = `M${ex} ${ly}H${mx}V${y0 - 6}`;
  bd += `<path d="${path}" fill="none" stroke="${lc}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".75" filter="url(#${fl})"/><path d="${path}" fill="none" stroke="${lc}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
  // the mirror: a glass capsule set at 45°, lit where the beam strikes
  bd += `<g transform="rotate(-45 ${mx} ${ly})"><rect x="${f1(mx - cw * .44)}" y="${f1(ly - 2.6)}" width="${f1(cw * .88)}" height="5.2" rx="2.6" fill="#dfe9ff"/><rect x="${f1(mx - cw * .44)}" y="${f1(ly - 2.6)}" width="${f1(cw * .88)}" height="2" rx="1" fill="#fff"/></g>` + gl(mx, ly, 9, lc, .8);
  // the emitter: a ring on the frame with its lit lens
  bd += `<circle cx="${ex}" cy="${ly}" r="7.4" fill="${S.ring}"/><circle cx="${ex}" cy="${ly}" r="5" fill="${lc}"/><circle cx="${ex - 1.4}" cy="${ly - 1.6}" r="1.6" fill="#fff" opacity=".85"/>`;
  b += bd;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><defs>${defs.join('')}</defs>${b}</svg>`;
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  if (!SK[id] || !ART()) return BLANK;
  return (thumbs[id] = blobUrl(thumbSvg(id)));
}
// thumbnails in a grid or on the gacha's cards are filled one by one after they show (img[data-nmt]), so a long grid opens at once
let thumbQ = null;
function fillThumbs() {
  if (thumbQ) return;
  const step = () => {
    const img = document.querySelector('img[data-nmt]');
    if (!img) { thumbQ = null; return; }
    const id = img.dataset.nmt, url = thumb(id);
    document.querySelectorAll(`img[data-nmw="${id}"]`).forEach(i => { i.src = url; i.removeAttribute('data-nmw'); i.removeAttribute('data-nmt'); });
    img.removeAttribute('data-nmt');
    thumbQ = setTimeout(step, 0);
  };
  thumbQ = setTimeout(step, 30);
}
const thumbTag = id => thumbs[id] ? `src="${thumbs[id]}"` : `src="${BLANK}" data-nmt="${id}" data-nmw="${id}"`;

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
// a point of the painting on the screen (the painting is laid out as cover, from the bottom)
function toScr(o, x, y) {
  const [W, H] = ART().DIM[o], vw = innerWidth, vh = innerHeight, k = Math.max(vw / W, vh / H);
  return [(vw - W * k) / 2 + x * k, vh - H * k + y * k, k];
}
// the moving layers that sit on a place of the painting (laid out again when the window's size changes)
const PLACED = { trails: 1, scan: 1, pulse: 1 };
function fxHtml(id, o) {
  const s = SK[id]; if (!s || !s.fx) return '';
  const r = rng(id + 'fx' + o), pc = n => (n * 100).toFixed(1) + '%', h = s.hue, px = n => n.toFixed(0) + 'px', sec = n => n.toFixed(2) + 's';
  const neon = i => O(.86, .16, h + [0, 150, -75, 75][i % 4]);
  if (s.fx === 'rain') {
    // long thin drops falling slant, in three depths; rings spreading on the wet ground
    const drops = Array.from({ length: s.r === 'UR' ? 90 : 70 }, () => { const z = r(); return `<i class="nfx rn" style="left:${pc(r() * 1.1 - .05)};--d:${sec(.55 + (1 - z) * .5 + r() * .15)};--w:${sec(-r() * 2)};--h:${px(50 + z * 90)};--o:${(.18 + z * .32).toFixed(2)}"></i>`; }).join('');
    const rip = Array.from({ length: 16 }, () => `<i class="nfx rp" style="left:${pc(r())};top:${pc(.8 + r() * .19)};--d:${sec(1.4 + r() * 1.2)};--w:${sec(-r() * 3)};--s:${(.6 + r() * .9).toFixed(2)}"></i>`).join('');
    return drops + rip;
  }
  if (s.fx === 'bokeh') return Array.from({ length: 22 }, (_, i) => { const z = 24 + r() * 80; return `<i class="nfx bk" style="left:${pc(r())};top:${pc(.15 + r() * .8)};width:${px(z)};height:${px(z)};--c:${neon(i)};--d:${sec(14 + r() * 14)};--w:${sec(-r() * 28)};--x:${Math.round((r() - .5) * 120)}px;--y:${Math.round(-60 - r() * 140)}px;--o:${(.25 + r() * .35).toFixed(2)}"></i>`; }).join('');
  if (s.fx === 'fireworks') {
    const n = s.r === 'UR' ? 5 : 3;
    return Array.from({ length: n }, (_, i) => { const z = 170 + r() * 170, c = neon(i * 3 + 1), rays = Array.from({ length: 22 }, (_, k) => `<b style="--a:${(k * 360 / 22 + r() * 6).toFixed(0)}deg"></b>`).join('');
      return `<i class="nfx fw" style="left:${pc(.12 + r() * .76)};top:${pc(.08 + r() * .3)};width:${px(z)};height:${px(z)};--c:${c};--d:${sec(3.6 + r() * 1.6)};--w:${sec(-i * 1.3 - r())}">${rays}<em></em></i>`; }).join('');
  }
  if (s.fx === 'search') return Array.from({ length: 3 }, (_, i) => `<i class="nfx sl" style="left:${pc(.2 + i * .3 + (r() - .5) * .1)};--c:${neon(i)};--d:${sec(9 + r() * 6)};--w:${sec(-r() * 12)};--a0:${Math.round(-30 + r() * 12)}deg;--a1:${Math.round(18 + r() * 14)}deg"></i>`).join('');
  const A = ART().anchors(s.p, o), [W] = ART().DIM[o];
  if (s.fx === 'trails') {
    // cars as short streaks of light that run along the road's curve: red tail lights going one way, white head lights the other
    const path = dy => { const q = A.road(dy).map(([x, y]) => toScr(o, x, y)); return `path('M${q[0][0].toFixed(0)} ${q[0][1].toFixed(0)}C${q[1][0].toFixed(0)} ${q[1][1].toFixed(0)} ${q[2][0].toFixed(0)} ${q[2][1].toFixed(0)} ${q[3][0].toFixed(0)} ${q[3][1].toFixed(0)}')`; };
    const [, , k] = toScr(o, 0, 0), H = ART().DIM[o][1], n = s.r === 'UR' ? 9 : 6;
    const lane = (dy, col, rev, cnt) => Array.from({ length: cnt }, (_, i) => `<i class="nfx tr${rev ? ' rev' : ''}" style="offset-path:${path(H * dy)};--c:${col};--d:${sec(3.2 + r() * 1.6)};--w:${sec(-i * 4.2 / cnt - r() * .6)};width:${px(150 * k + 70)}"></i>`).join('');
    return lane(.014, '#ff5a4a', true, n) + lane(.036, '#f4f6ff', false, n);
  }
  if (s.fx === 'scan') { const [, y] = toScr(o, 0, A.hy), vh = innerHeight; return `<i class="nfx sc" style="top:${px(y)};--c:${O(.9, .13, h)};--dy:${px(vh - y)}"></i><i class="nfx sc" style="top:${px(y)};--c:${O(.9, .13, h)};--dy:${px(vh - y)};--w:-1.6s"></i>`; }
  if (s.fx === 'pulse') { const [x, y, k] = toScr(o, A.c[0], A.c[1]), w = A.w * k, hh = A.h * k, n = s.r === 'UR' ? 4 : 3;
    return Array.from({ length: n }, (_, i) => `<i class="nfx pu" style="left:${px(x - w / 2)};top:${px(y - hh / 2 + 0)};width:${px(w)};height:${px(hh)};--c:${neon(i)};--d:${sec(s.r === 'UR' ? 2.2 : 3)};--w:${sec(-i * (s.r === 'UR' ? 2.2 : 3) / n)}"></i>`).join(''); }
  return '';
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .nsk-ph,.bgscene .nsk-art{position:absolute;inset:0}
.bgscene .nsk-art{background-size:cover;background-position:center bottom;background-repeat:no-repeat;opacity:0;transition:opacity .6s ease}
.bgscene .nsk-art.on{opacity:1}.bgscene .nsk-art.now{transition:none}
.bgscene .nfx{position:absolute;display:block;pointer-events:none;will-change:transform,opacity;animation:var(--a) var(--d) linear var(--w,0s) infinite}
.nfx.rn{--a:nskRain;top:-25vh;width:1.5px;height:var(--h);border-radius:2px;background:linear-gradient(180deg,rgba(220,232,255,0),rgba(220,232,255,.95));opacity:var(--o);transform:rotate(11deg)}
@keyframes nskRain{from{transform:translate(0,0) rotate(11deg)}to{transform:translate(-26vh,135vh) rotate(11deg)}}
.nfx.rp{--a:nskRip;width:46px;height:12px;margin:-6px -23px;border-radius:50%;box-shadow:inset 0 0 0 1.4px rgba(220,232,255,.55);opacity:0;animation-timing-function:ease-out}
@keyframes nskRip{0%{opacity:.8;transform:scale(.1)}70%{opacity:.25}100%{opacity:0;transform:scale(var(--s))}}
.nfx.bk{--a:nskBk;border-radius:50%;margin:-40px;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 55%,transparent),color-mix(in srgb,var(--c) 30%,transparent) 62%,color-mix(in srgb,var(--c) 50%,transparent) 88%,transparent);mix-blend-mode:screen;opacity:0;animation-timing-function:ease-in-out}
@keyframes nskBk{0%{opacity:0;transform:translate(0,0) scale(.85)}25%{opacity:var(--o)}75%{opacity:var(--o)}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.1)}}
.nfx.fw{--a:nskFw;margin:-60px;opacity:0;animation-timing-function:cubic-bezier(.15,.7,.3,1)}
.nfx.fw b{position:absolute;left:50%;top:50%;width:46%;height:3px;margin-top:-1.5px;border-radius:3px;transform-origin:0 50%;transform:rotate(var(--a)) translateX(12%);background:linear-gradient(90deg,transparent,var(--c) 55%,#fff);box-shadow:0 0 8px 1px color-mix(in srgb,var(--c) 70%,transparent)}
.nfx.fw em{position:absolute;inset:18%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--c) 45%,transparent),transparent);mix-blend-mode:screen}
@keyframes nskFw{0%{opacity:0;transform:scale(.05)}3%{opacity:1}30%{opacity:.95;transform:scale(1)}55%{opacity:0;transform:scale(1.12) translateY(12px)}100%{opacity:0;transform:scale(1.12) translateY(12px)}}
.nfx.sl{--a:nskSl;bottom:0;width:14vmax;height:150vmax;margin-left:-7vmax;transform-origin:50% 100%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--c) 22%,transparent) 42%,rgba(255,255,255,.28) 50%,color-mix(in srgb,var(--c) 22%,transparent) 58%,transparent);-webkit-mask-image:linear-gradient(0deg,#000 0,rgba(0,0,0,.5) 45%,transparent 90%);mask-image:linear-gradient(0deg,#000 0,rgba(0,0,0,.5) 45%,transparent 90%);clip-path:polygon(47% 100%,0 0,100% 0,53% 100%);mix-blend-mode:screen;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes nskSl{from{transform:rotate(var(--a0))}to{transform:rotate(var(--a1))}}
.nfx.tr{--a:nskTr;left:0;top:0;height:4px;border-radius:4px;offset-rotate:auto;offset-distance:0%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--c) 70%,transparent) 60%,#fff);box-shadow:0 0 10px 2px color-mix(in srgb,var(--c) 55%,transparent);mix-blend-mode:screen}
.nfx.tr.rev{--a:nskTrR;background:linear-gradient(270deg,transparent,color-mix(in srgb,var(--c) 75%,transparent) 55%,var(--c))}
@keyframes nskTr{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes nskTrR{from{offset-distance:100%}to{offset-distance:0%}}
.nfx.sc{--a:nskSc;--d:3.2s;left:0;width:100%;height:2px;background:linear-gradient(90deg,transparent,var(--c) 15%,#fff 50%,var(--c) 85%,transparent);box-shadow:0 0 14px 3px color-mix(in srgb,var(--c) 60%,transparent);mix-blend-mode:screen;animation-timing-function:cubic-bezier(.55,0,.9,.6);opacity:0}
@keyframes nskSc{0%{opacity:0;transform:translateY(0) scaleY(.6)}8%{opacity:.9}100%{opacity:.5;transform:translateY(var(--dy)) scaleY(2.4)}}
.nfx.pu{--a:nskPu;border-radius:22%;box-shadow:inset 0 0 0 3px var(--c),0 0 18px 4px color-mix(in srgb,var(--c) 60%,transparent),inset 0 0 22px 2px color-mix(in srgb,var(--c) 45%,transparent);opacity:0;animation-timing-function:cubic-bezier(.6,0,1,.7)}
@keyframes nskPu{0%{opacity:0;transform:scale(.03)}15%{opacity:.8}100%{opacity:.9;transform:scale(1.15)}}
@media (prefers-reduced-motion:reduce){.bgscene .nfx,.bgscene .nfx *{animation-play-state:paused}}`;
  document.head.appendChild(st);
}
// the skin's scene in el (the page's fixed background): the night's colours at once under the picture, and the moving things
function layer(el, id) {
  if (!el) return;
  const I = info(id); if (!I || !ART()) { el.innerHTML = ''; el.dataset.nsk = ''; return; }
  style();
  const s = SK[id], o = innerWidth >= innerHeight ? 'l' : 'p', placed = PLACED[s.fx], key = id + '|' + o + (placed ? '|' + innerWidth + 'x' + innerHeight : '');
  if (el.dataset.nsk === key) return;
  el.dataset.nsk = key;
  const S = scene(id) || TOUR;
  el.innerHTML = `<i class="nsk-ph" style="background:linear-gradient(180deg,${S.bg} 0,${S.p0} 62%,${S.bg} 100%)"></i><i class="nsk-art"></i>${fxHtml(id, o)}`;
  const art = el.querySelector('.nsk-art');
  let sync = true;
  artFor(id, o, url => { if (el.dataset.nsk !== key) return; art.style.backgroundImage = `url("${url}")`; if (sync) art.classList.add('now'); art.classList.add('on'); });
  sync = false;
}

// ---------------------------------------------------------- the picker, the book, trying on (the same UI as ヴォイドスコープ's)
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

window.NMSkins = { list, starters: STARTERS.slice(), info, scene, name, rarity, thumb, thumbTag, fillThumbs, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, _spec: id => SK[id] ? spec(id) : null };
})();
