/* キノコスイーパー — its own skins (like ひとふでライン's: the gacha gives characters and skins of this game; the shared
   skins are not used here). A skin is a material for the board — the tiles (moss cushions, pebbles, fallen leaves, petals, frost,
   crystal, ferns), the soil, the wooden frame, the flag's cloth — and the colour of the whole page (its hue), with a forest seen
   by day behind it (2026-12-04 ユーザー「ネオン系じゃなくて森をイメージした感じに」: a picture-book wood, nothing glows); the SSR / UR
   ones add a few moving things (butterflies, falling petals, snow, leaves, sunbeams, dandelion fluff, motes in the light) as CSS
   (transform / opacity only). 35 skins: 4 starters everyone has, 31 from the gacha (R 12 · SR 10 · SSR 6 · UR 3).
   API (meta.js / app.js / board.js): MineSkins.list / starters / info(id) / pal(id) / name(id, lang) / rarity(id) / thumb(id) /
     pool(r) / layer(el, id) / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
   ctx = { lang, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// materials: [names in the 14 languages]
const MAT = {
  moss: ['こけ', 'Moss', '苔藓', '苔蘚', '이끼', 'Musgo', 'Mousse', 'Musgo', 'Moos', 'Мох', 'Yosun', 'Lumut', 'काई', 'طحلب'],
  pebble: ['小石', 'Pebbles', '卵石', '卵石', '조약돌', 'Guijarros', 'Galets', 'Seixos', 'Kiesel', 'Галька', 'Çakıl', 'Kerikil', 'कंकड़', 'حصى'],
  leaf: ['落ち葉', 'Fallen leaves', '落叶', '落葉', '낙엽', 'Hojarasca', 'Feuilles mortes', 'Folhas caídas', 'Laub', 'Листва', 'Yapraklar', 'Daun gugur', 'पत्ते', 'أوراق متساقطة'],
  petal: ['花びら', 'Petals', '花瓣', '花瓣', '꽃잎', 'Pétalos', 'Pétales', 'Pétalas', 'Blüten', 'Лепестки', 'Taç yaprakları', 'Kelopak', 'पंखुड़ियाँ', 'بتلات'],
  frost: ['霜', 'Frost', '霜', '霜', '서리', 'Escarcha', 'Givre', 'Geada', 'Raureif', 'Иней', 'Kırağı', 'Embun beku', 'पाला', 'صقيع'],
  snow: ['雪', 'Snow', '雪', '雪', '눈', 'Nieve', 'Neige', 'Neve', 'Schnee', 'Снег', 'Kar', 'Salju', 'बर्फ़', 'ثلج'],
  crystal: ['水晶', 'Crystal', '水晶', '水晶', '수정', 'Cristal', 'Cristal', 'Cristal', 'Kristall', 'Кристалл', 'Kristal', 'Kristal', 'क्रिस्टल', 'بلّور'],
  fern: ['しだ', 'Ferns', '蕨叶', '蕨葉', '고사리', 'Helechos', 'Fougères', 'Samambaias', 'Farne', 'Папоротник', 'Eğrelti', 'Pakis', 'फ़र्न', 'سرخس'],
};
const COLN = {
  forest: ['森', 'Forest', '森林', '森林', '숲', 'Bosque', 'Forêt', 'Floresta', 'Wald', 'Лес', 'Orman', 'Hutan', 'जंगल', 'غابة'],
  teal: ['青緑', 'Teal', '青绿', '青綠', '청록', 'Verde azulado', 'Sarcelle', 'Verde-azulado', 'Petrol', 'Бирюза', 'Camgöbeği', 'Hijau toska', 'हरा-नीला', 'أزرق مخضر'],
  olive: ['オリーブ', 'Olive', '橄榄', '橄欖', '올리브', 'Oliva', 'Olive', 'Oliva', 'Oliv', 'Олива', 'Zeytin', 'Zaitun', 'जैतूनी', 'زيتوني'],
  blue: ['あお', 'Blue', '蓝', '藍', '파랑', 'Azul', 'Bleu', 'Azul', 'Blau', 'Синий', 'Mavi', 'Biru', 'नीला', 'أزرق'],
  rose: ['ばら', 'Rose', '玫瑰', '玫瑰', '장미', 'Rosa', 'Rose', 'Rosa', 'Rosé', 'Роза', 'Gül', 'Mawar', 'गुलाबी', 'وردي'],
  lavender: ['ラベンダー', 'Lavender', '薰衣草', '薰衣草', '라벤더', 'Lavanda', 'Lavande', 'Lavanda', 'Lavendel', 'Лаванда', 'Lavanta', 'Lavender', 'लैवेंडर', 'خزامى'],
  gold: ['こがね', 'Gold', '金黄', '金黃', '황금', 'Oro', 'Or', 'Ouro', 'Gold', 'Золото', 'Altın', 'Emas', 'सुनहरा', 'ذهبي'],
  gray: ['はい', 'Gray', '灰', '灰', '회색', 'Gris', 'Gris', 'Cinza', 'Grau', 'Серый', 'Gri', 'Abu-abu', 'स्लेटी', 'رمادي'],
  sand: ['すな', 'Sand', '沙', '沙', '모래', 'Arena', 'Sable', 'Areia', 'Sand', 'Песок', 'Kum', 'Pasir', 'रेत', 'رملي'],
  clay: ['つち', 'Clay', '陶土', '陶土', '점토', 'Arcilla', 'Argile', 'Argila', 'Ton', 'Глина', 'Kil', 'Tanah liat', 'मिट्टी', 'طيني'],
  slate: ['すみ', 'Slate', '石板', '石板', '슬레이트', 'Pizarra', 'Ardoise', 'Ardósia', 'Schiefer', 'Сланец', 'Arduvaz', 'Batu tulis', 'स्लेट', 'أردوازي'],
  jade: ['ひすい', 'Jade', '翡翠', '翡翠', '비취', 'Jade', 'Jade', 'Jade', 'Jade', 'Нефрит', 'Yeşim', 'Giok', 'जेड', 'يشب'],
  plum: ['すもも', 'Plum', '梅紫', '梅紫', '자두', 'Ciruela', 'Prune', 'Ameixa', 'Pflaume', 'Слива', 'Erik', 'Plum', 'आलूबुखारा', 'برقوقي'],
  maple: ['もみじ', 'Maple', '枫红', '楓紅', '단풍', 'Arce', 'Érable', 'Bordo', 'Ahorn', 'Клён', 'Akçaağaç', 'Maple', 'मेपल', 'قيقب'],
  ginkgo: ['いちょう', 'Ginkgo', '银杏', '銀杏', '은행', 'Ginkgo', 'Ginkgo', 'Ginkgo', 'Ginkgo', 'Гинкго', 'Ginkgo', 'Ginkgo', 'जिन्को', 'جنكة'],
  autumn: ['秋', 'Autumn', '秋', '秋', '가을', 'Otoño', 'Automne', 'Outono', 'Herbst', 'Осень', 'Sonbahar', 'Musim gugur', 'पतझड़', 'خريف'],
  sakura: ['さくら', 'Sakura', '樱花', '櫻花', '벚꽃', 'Sakura', 'Sakura', 'Sakura', 'Sakura', 'Сакура', 'Sakura', 'Sakura', 'साकुरा', 'ساكورا'],
  wisteria: ['ふじ', 'Wisteria', '紫藤', '紫藤', '등나무', 'Glicinia', 'Glycine', 'Glicínia', 'Glyzinie', 'Глициния', 'Mor salkım', 'Wisteria', 'विस्टेरिया', 'وستارية'],
  rape: ['なのはな', 'Rapeseed', '油菜花', '油菜花', '유채꽃', 'Colza', 'Colza', 'Colza', 'Raps', 'Рапс', 'Kolza', 'Sawi', 'सरसों', 'لفت'],
  hydrangea: ['あじさい', 'Hydrangea', '绣球', '繡球', '수국', 'Hortensia', 'Hortensia', 'Hortênsia', 'Hortensie', 'Гортензия', 'Ortanca', 'Hortensia', 'हाइड्रेंजिया', 'كوبية'],
  snow: ['雪', 'Snow', '雪', '雪', '눈', 'Nieve', 'Neige', 'Neve', 'Schnee', 'Снег', 'Kar', 'Salju', 'बर्फ़', 'ثلج'],
  ice: ['こおり', 'Ice', '冰', '冰', '얼음', 'Hielo', 'Glace', 'Gelo', 'Eis', 'Лёд', 'Buz', 'Es', 'बर्फ़ीला', 'جليد'],
  mint: ['ミント', 'Mint', '薄荷', '薄荷', '민트', 'Menta', 'Menthe', 'Menta', 'Minze', 'Мята', 'Nane', 'Mint', 'पुदीना', 'نعناعي'],
  cave: ['どうくつ', 'Cave', '洞窟', '洞窟', '동굴', 'Cueva', 'Grotte', 'Caverna', 'Höhle', 'Пещера', 'Mağara', 'Gua', 'गुफा', 'كهف'],
  amethyst: ['むらさき水晶', 'Amethyst', '紫晶', '紫晶', '자수정', 'Amatista', 'Améthyste', 'Ametista', 'Amethyst', 'Аметист', 'Ametist', 'Ametis', 'जामुनी', 'جمشت'],
  aqua: ['みずいろ', 'Aquamarine', '海蓝', '海藍', '아쿠아', 'Aguamarina', 'Aigue-marine', 'Água-marinha', 'Aquamarin', 'Аквамарин', 'Akuamarin', 'Akuamarin', 'एक्वामरीन', 'زبرجد'],
  butterfly: ['ちょうちょ', 'Butterflies', '蝴蝶', '蝴蝶', '나비', 'Mariposas', 'Papillons', 'Borboletas', 'Schmetterlinge', 'Бабочки', 'Kelebekler', 'Kupu-kupu', 'तितलियाँ', 'فراشات'],
  fluff: ['わたげ', 'Dandelion fluff', '蒲公英', '蒲公英', '민들레 씨', 'Vilanos', 'Aigrettes', 'Dente-de-leão', 'Pusteblume', 'Пух одуванчика', 'Karahindiba', 'Dandelion', 'सिंहपर्णी', 'زغب الهندباء'],
  sunbeam: ['木もれ日', 'Sunbeams', '林间阳光', '林間陽光', '숲속 햇살', 'Rayos de sol', 'Rais de soleil', 'Raios de sol', 'Sonnenstrahlen', 'Солнечные лучи', 'Gün ışığı', 'Sinar mentari', 'धूप की किरणें', 'أشعة الشمس'],
};
// [id, material, colour word, rarity, tile hue, moving fx]
const DEF = [
  ['moss', 'moss', 'forest', 'N', 132], ['autumn', 'leaf', 'autumn', 'N', 62], ['snow', 'snow', 'snow', 'N', 235], ['cave', 'crystal', 'cave', 'N', 285],
  ['moss-teal', 'moss', 'teal', 'R', 178], ['moss-olive', 'moss', 'olive', 'R', 112], ['moss-blue', 'moss', 'blue', 'R', 238], ['moss-rose', 'moss', 'rose', 'R', 8], ['moss-lav', 'moss', 'lavender', 'R', 300], ['moss-gold', 'moss', 'gold', 'R', 88],
  ['peb-gray', 'pebble', 'gray', 'R', 250], ['peb-sand', 'pebble', 'sand', 'R', 78], ['peb-clay', 'pebble', 'clay', 'R', 38], ['peb-slate', 'pebble', 'slate', 'R', 215], ['peb-jade', 'pebble', 'jade', 'R', 162], ['peb-plum', 'pebble', 'plum', 'R', 335],
  ['leaf-maple', 'leaf', 'maple', 'SR', 28], ['leaf-ginkgo', 'leaf', 'ginkgo', 'SR', 95], ['leaf-plum', 'leaf', 'plum', 'SR', 345], ['leaf-olive', 'leaf', 'olive', 'SR', 120],
  ['pet-sakura', 'petal', 'sakura', 'SR', 355], ['pet-wist', 'petal', 'wisteria', 'SR', 298], ['pet-rape', 'petal', 'rape', 'SR', 100], ['pet-hyd', 'petal', 'hydrangea', 'SR', 255],
  ['frost-ice', 'frost', 'ice', 'SR', 205], ['frost-mint', 'frost', 'mint', 'SR', 170],
  ['cry-ame', 'crystal', 'amethyst', 'SSR', 305, 'motes'], ['cry-aqua', 'crystal', 'aqua', 'SSR', 195, 'motes'], ['pet-fall', 'petal', 'sakura', 'SSR', 350, 'petals'], ['snow-fall', 'snow', 'snow', 'SSR', 228, 'snow'], ['leaf-fall', 'leaf', 'maple', 'SSR', 40, 'leaves'], ['moss-ff', 'moss', 'butterfly', 'SSR', 150, 'butterflies'],
  // (the ids stay as they were — they are in players' saves — only what they are changed with the daylight forest)
  ['glow-cyan', 'fern', 'sunbeam', 'UR', 140, 'beams'], ['glow-vio', 'fern', 'fluff', 'UR', 105, 'fluff'], ['cry-star', 'crystal', 'sunbeam', 'UR', 262, 'beams'],
];
const SK = {}; DEF.forEach(([id, m, c, r, hue, fx]) => { SK[id] = { id, m, c, r, hue, fx: fx || '' }; });
const STARTERS = DEF.filter(d => d[3] === 'N').map(d => d[0]);
const list = DEF.map(d => d[0]);
const GACHA = list.filter(id => SK[id].r !== 'N');
const rarity = id => SK[id] ? SK[id].r : 'R';
const pool = r => GACHA.filter(id => SK[id].r === r);
const CJK = { ja: 1, zh: 1, 'zh-TW': 1 };
function name(id, lg) {
  const s = SK[id]; if (!s) return '';
  const mn = MAT[s.m][li(lg)], cn = COLN[s.c][li(lg)];
  if (s.m === 'snow' && s.c === 'snow') return [['新雪', 'Fresh snow', '新雪', '新雪', '새하얀 눈', 'Nieve fresca', 'Neige fraîche', 'Neve fresca', 'Neuschnee', 'Свежий снег', 'Taze kar', 'Salju segar', 'ताज़ा बर्फ़', 'ثلج جديد'], ['粉雪', 'Powder snow', '粉雪', '粉雪', '가루눈', 'Nieve en polvo', 'Neige poudreuse', 'Neve em pó', 'Pulverschnee', 'Пушистый снег', 'Toz kar', 'Salju bubuk', 'भुरभुरी बर्फ़', 'ثلج ناعم']][id === 'snow' ? 0 : 1][li(lg)];
  return lg === 'ja' ? `${cn}の${mn}` : CJK[lg] ? `${cn}${mn}` : `${mn} · ${cn}`;
}
const TX = {
  note: ['{g}専用のスキン。盤の素材と、ページの色・背景が変わります。', 'Skins for {g} only: they change the board’s material, the page colours and the scene behind.', '{g}专用皮肤：改变棋盘的材质、页面颜色和背景。', '{g}專用造型：改變盤面的材質、頁面顏色和背景。', '{g} 전용 스킨. 판의 재질과 페이지 색·배경이 바뀌어요.', 'Aspectos solo de {g}: cambian el material del tablero, los colores y el fondo.', 'Habillages propres à {g} : ils changent la matière du plateau, les couleurs et le décor.', 'Visuais só do {g}: mudam o material do tabuleiro, as cores e o fundo.', 'Skins nur für {g}: Sie ändern das Material des Bretts, die Farben und die Kulisse.', 'Облики только для «{g}»: меняют материал поля, цвета и фон.', 'Yalnızca {g} için görünümler: tahtanın malzemesini, renkleri ve arka planı değiştirir.', 'Tampilan khusus {g}: mengubah bahan papan, warna, dan latar.', 'सिर्फ़ {g} की स्किन: बोर्ड की सामग्री, रंग और पृष्ठभूमि बदलती हैं।', 'مظاهر خاصة ب{g}: تغيّر مادة اللوحة والألوان والخلفية.'],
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
};
const t = (k, lg, v) => { let s = (TX[k] || [k])[li(lg)] || (TX[k] || [k])[1] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------- colours
function oklchHex(L0, C0, h) {
  const hr = h * Math.PI / 180;
  for (let c = C0; c >= 0; c -= .004) {
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l = (L0 + .3963377774 * a + .2158037573 * b) ** 3, m = (L0 - .1055613458 * a - .0638541728 * b) ** 3, s = (L0 - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (lin.every(v => v >= -.0005 && v <= 1.0005) || c <= .004) return '#' + lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
  }
  return '#888888';
}
const O = oklchHex;
// the board's materials for a skin (board.js palette), by daylight: tiles in the skin's hue, soft (never a primary colour); the soil a
// warm light earth that leans to the material (blue-grey under snow, pale violet stone in a cave); the frame is wood; the numbers
// stay board.js's inks (moss, lake, rust …), dark enough on every soil
const palCache = {};
function pal(id) {
  if (palCache[id]) return palCache[id];
  const s = SK[id] || SK.moss, h = s.hue, m0 = s.m === 'glow' ? 'fern' : s.m, m = m0 === 'snow' ? 'frost' : m0;
  const C = { moss: .09, pebble: .035, leaf: .1, petal: .07, frost: .03, crystal: .08, fern: .09 }[m];
  // blues read stronger than other hues at the same chroma: a little less colour there, so no skin turns into a primary blue
  const blue = h >= 200 && h <= 265 ? .72 : 1;
  const Lt = { moss: [.8, .7, .58], pebble: [.8, .7, .58], leaf: [.78, .68, .56], petal: [.88, .8, .69], frost: [.95, .88, .76], crystal: [.8, .69, .56], fern: [.76, .66, .54] }[m];
  const soilH = m === 'frost' ? 240 : m === 'crystal' ? 300 : m === 'petal' ? 40 : 75, soilC = m === 'frost' ? .018 : m === 'crystal' ? .02 : .045, soilL = m === 'frost' ? .89 : .85;
  const woodH = m === 'frost' ? 70 : m === 'crystal' ? 50 : 60;
  const P = {
    id, style: m0 === 'frost' ? 'ice' : m,
    bg: O(.93, .025, h), rim: [O(.7, .07, woodH), O(.54, .07, woodH - 5)], grainW: O(.4, .06, woodH - 5),
    tile: [O(Lt[0], C * blue, h), O(Lt[1], C * 1.05 * blue, h), O(Lt[2], C * .95 * blue, h)],
    speck: [O(Math.min(.95, Lt[0] + .08), C * .9, h), O(Lt[2] - .12, C * .7, h)],
    tuft: O(Math.min(.94, Lt[0] + .1), C * 1.05, h + (m === 'moss' ? -12 : 0)),
    soil: [O(soilL, soilC, soilH), O(soilL - .05, soilC * 1.1, soilH)], grain: [O(.62, soilC * 1.2, soilH), O(.95, soilC * .5, soilH)],
    glow: O(.62, .1, 70), wave: '#fff6dc',
    cap: [O(.66, .12, 355), O(.5, .11, 350)], spot: '#fbf1de', cloth: [O(.84, .1, 82), O(.68, .12, 62)],
    deco: m === 'leaf' ? [O(.68, .12, h), O(.56, .12, h - 18), O(.62, .11, h + 25)] : m === 'petal' ? [O(.93, .05, h), O(.84, .08, h + 10), O(.97, .025, h)] : null,
  };
  // (独立レビュー「雪と霜の色の差」) snow is white with a snow cap on blue-grey earth; ice and frost is the skin's colour, clear and glazed
  if (m0 === 'frost') { P.tile = [O(.88, .055, h), O(.79, .065, h), O(.66, .06, h)]; P.speck = [O(.96, .03, h), O(.6, .05, h)]; P.soil = [O(.86, .03, h), O(.81, .035, h)]; P.grain = [O(.6, .04, h), O(.96, .015, h)]; }
  if (m0 === 'snow') { P.tile = [O(.98, .006, h), O(.92, .012, h), O(.8, .02, h)]; P.speck = [O(1, 0, h), O(.72, .02, h)]; }
  if (m === 'leaf') P.tile = [O(.66, .06, 65), O(.58, .06, 60), O(.48, .055, 55)];   // the ground under the leaves is brown; the leaves carry the hue
  return (palCache[id] = P);
}
function info(id) {
  const s = SK[id]; if (!s) return null;
  return { id, r: s.r, hue: s.hue, page: O(.93, .03, s.hue), dark: 0, art: true, moving: !!s.fx, acc: O(.56, .1, s.hue) };
}

// ---------------------------------------------------------- the scene behind: a wood by day in the skin's hue (a picture book's
// page: a pale sky through the trees, soft slanting light, rows of round-crowned trees and firs fading into the haze, ferns and grass)
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const DIM = { l: [1600, 1000], p: [900, 1600] };
const f1 = n => Math.round(n * 10) / 10;
function trees(W, H, y0, hgt, n, col, trunk, r, op) {
  // a row of trees along y0: round crowns (three or four overlapping bumps on a trunk) with a fir here and there
  let d = '', t = '';
  for (let i = 0; i <= n; i++) {
    const x = W * i / n + (r() - .5) * W / n * .7, h = hgt * (.65 + r() * .6);
    if (r() < .3) { const w = h * .3; for (let k = 0; k < 4; k++) { const ty = y0 - h + k * h * .2, bw = w * (.45 + k * .2); d += `M${f1(x)} ${f1(ty)}L${f1(x + bw)} ${f1(ty + h * .32)}L${f1(x - bw)} ${f1(ty + h * .32)}Z`; } t += `M${f1(x - w * .07)} ${f1(y0 - h * .1)}h${f1(w * .14)}V${f1(y0 + 4)}h${f1(-w * .14)}Z`; continue; }
    const cw = h * (.28 + r() * .12), cy = y0 - h * .62;
    t += `M${f1(x - cw * .09)} ${f1(cy)}h${f1(cw * .18)}V${f1(y0 + 4)}h${f1(-cw * .18)}Z`;
    for (let k = 0; k < 4; k++) { const bx = x + (k - 1.5) * cw * .55 + (r() - .5) * cw * .2, by = cy + (k % 2 ? -cw * .25 : cw * .1) - (k === 1 || k === 2 ? cw * .35 : 0), rr = cw * (.55 + r() * .25); d += `M${f1(bx - rr)} ${f1(by)}a${f1(rr)} ${f1(rr)} 0 1 0 ${f1(rr * 2)} 0a${f1(rr)} ${f1(rr)} 0 1 0 ${f1(-rr * 2)} 0Z`; }
  }
  return `<path d="${t}" fill="${trunk}" opacity="${op}"/><path d="${d}" fill="${col}" opacity="${op}"/><rect x="0" y="${f1(y0)}" width="${W}" height="${f1(H - y0)}" fill="${col}" opacity="${op}"/>`;
}
function sceneSvg(id, o) {
  const s = SK[id]; if (!s) return '';
  const [W, H] = DIM[o], h = s.hue, r = rng(id + o), snow = s.m === 'snow' || s.m === 'frost', aut = s.m === 'leaf';
  const sky1 = O(.97, .02, 85), sky2 = O(.9, .04, h), sun = '#fff8e2';
  const gh = snow ? 235 : aut ? 70 : 125;   // the woods are green (autumn: ochre, snow: blue-grey); the skin's hue tints the haze
  let b = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient><radialGradient id="mg"><stop offset="0" stop-color="${sun}" stop-opacity=".95"/><stop offset=".4" stop-color="${sun}" stop-opacity=".35"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient><linearGradient id="ry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe8" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></linearGradient></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  const mx = W * (o === 'l' ? .22 : .25), my = H * (o === 'l' ? .08 : .06);
  b += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(Math.min(W, H) * .55)}" fill="url(#mg)"/>`;
  b += trees(W, H, H * .62, H * .28, o === 'l' ? 15 : 9, O(.86, .035, gh + (h - gh) * .25), O(.8, .03, 60), r, .9);
  b += trees(W, H, H * .72, H * .34, o === 'l' ? 12 : 7, O(.76, .05, gh + (h - gh) * .2), O(.68, .04, 55), r, .95);
  // the slanting light through the canopy
  for (let k = 0; k < 5; k++) { const x0 = mx + (k - 1) * W * .12 + r() * W * .05, w0 = W * (.025 + r() * .04); b += `<path d="M${f1(x0)} ${f1(my)}L${f1(x0 + w0)} ${f1(my)}L${f1(x0 + w0 * 5 + H * .55)} ${f1(H)}L${f1(x0 + H * .55)} ${f1(H)}Z" fill="url(#ry)" opacity="${f1(.35 + r() * .35)}"/>`; }
  b += trees(W, H, H * .84, H * .4, o === 'l' ? 8 : 5, O(.64, .06, gh + (h - gh) * .15), O(.55, .05, 55), r, 1);
  // the near ground: grass and fern tufts, a few toadstools
  b += `<rect x="0" y="${f1(H * .9)}" width="${W}" height="${f1(H * .1)}" fill="${O(snow ? .92 : .6, snow ? .015 : .07, gh)}"/>`;
  let g = '';
  for (let i = 0; i < (o === 'l' ? 60 : 36); i++) { const x = r() * W, y = H * (.86 + r() * .1), hh = H * (.025 + r() * .04); g += `M${f1(x)} ${f1(y + hh)}q${f1(hh * .1)} ${f1(-hh * .7)} ${f1((r() - .5) * hh)} ${f1(-hh)}q${f1(hh * .2)} ${f1(hh * .6)} ${f1(hh * .25)} ${f1(hh)}Z`; }
  b += `<path d="${g}" fill="${O(snow ? .84 : .52, snow ? .02 : .08, gh)}"/>`;
  for (let i = 0; i < 4; i++) { const x = W * (.08 + r() * .84), y = H * (.95 + r() * .03), c = H * (.012 + r() * .01); b += `<rect x="${f1(x - c * .25)}" y="${f1(y - c * 1.1)}" width="${f1(c * .5)}" height="${f1(c * 1.1)}" fill="#efe3cc"/><path d="M${f1(x - c)} ${f1(y - c)}a${f1(c)} ${f1(c * .8)} 0 0 1 ${f1(c * 2)} 0Z" fill="${O(.6, .11, 355)}"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${b}</svg>`;
}
const cache = {};
const url = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
function artUrl(id, o) { const k = id + '|' + o; if (!cache[k]) cache[k] = url(sceneSvg(id, o)); return cache[k]; }
// a thumbnail: a corner of the board on the skin's scene (moss / pebbles / leaves … drawn small)
const thumbs = {};
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  const s = SK[id]; if (!s) return '';
  const P = pal(id), [W, H] = [320, 200];
  let b = `<rect width="${W}" height="${H}" fill="${info(id).page}"/>`;
  const sc = sceneSvg(id, 'l').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/id="(sk|mg|ry)"/g, 'id="t$1' + id + '"').replace(/url\(#(sk|mg|ry)\)/g, 'url(#t$1' + id + ')');
  b += `<g transform="scale(${W / 1600} ${H / 1000})">${sc}</g>`;
  b += `<rect x="54" y="34" width="212" height="148" rx="16" fill="${P.rim[1]}"/>`;
  const cs = 34;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
    const px = 58 + x * cs, py = 38 + y * cs, open = (x + y * 2) % 5 === 1 || (x > 2 && y > 1 && x + y < 7);
    if (open) { b += `<rect x="${px}" y="${py}" width="${cs}" height="${cs}" fill="${P.soil[0]}"/>`; if ((x * 3 + y) % 3 === 0) b += `<text x="${px + cs / 2}" y="${py + cs * .72}" font-family="Jost,system-ui,sans-serif" font-weight="700" font-size="22" fill="${['#2f6f4c', '#2f6584', '#a8472f'][(x + y) % 3]}" text-anchor="middle">${1 + (x + y) % 3}</text>`; continue; }
    b += `<rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${cs - 4}" rx="${s.m === 'pebble' ? 11 : 8}" fill="${P.tile[1]}"/><rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${(cs - 4) * .45}" rx="8" fill="${P.tile[0]}" opacity=".7"/>`;
    if (P.deco && (x + y) % 2 === 0) b += `<ellipse cx="${px + cs * .55}" cy="${py + cs * .5}" rx="${cs * .22}" ry="${cs * .12}" transform="rotate(${(x * 47 + y * 31) % 180} ${px + cs * .55} ${py + cs * .5})" fill="${P.deco[(x + y) % 3]}"/>`;
    if (s.m === 'snow') b += `<rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${(cs - 4) * .35}" rx="8" fill="#fff" opacity=".55"/>`;
    if (s.m === 'crystal') b += `<path d="M${px + 4} ${py + cs - 4}L${px + cs / 2} ${py + 4}L${px + cs - 4} ${py + cs - 4}Z" fill="#fff" opacity=".12"/>`;
    if (s.m === 'fern') b += `<path d="M${px + 8} ${py + cs - 8}Q${px + cs / 2} ${py + cs / 2} ${px + cs - 8} ${py + 8}" stroke="${P.speck[0]}" stroke-width="3" stroke-dasharray="2 2" fill="none"/>`;
  }
  b += `<g transform="translate(${58 + cs * 2} ${38 + cs * 2})"><path d="M14 6v24" stroke="#a27a55" stroke-width="3"/><path d="M15 6c6-2 10 3 16 1v10c-6 2-10-3-16-1z" fill="${P.cloth[0]}"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${b}</svg>`;
  return (thumbs[id] = 'data:image/svg+xml,' + encodeURIComponent(svg));
}

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
function fxHtml(id) {
  const s = SK[id]; if (!s || !s.fx) return '';
  const r = rng(id + 'fx'), pc = n => (n * 100).toFixed(1) + '%', P = pal(id);
  if (s.fx === 'butterflies') return Array.from({ length: 7 }, (_, i) => { const c = [O(.82, .1, 75), '#f4efe2', O(.78, .07, 20), O(.8, .06, 250)][i % 4];
    return `<i class="mfx bfly" style="left:${pc(.05 + r() * .9)};top:${pc(.45 + r() * .45)};--d:${(8 + r() * 6).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s;--x:${Math.round((r() - .5) * 160)}px;--y:${Math.round(-30 - r() * 90)}px"><b style="background:${c}"></b><b style="background:${c}"></b></i>`; }).join('');
  if (s.fx === 'beams') return Array.from({ length: 4 }, (_, i) => `<i class="mfx beam" style="left:${pc(.1 + i * .22 + r() * .08)};--d:${(7 + r() * 5).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s"></i>`).join('') + Array.from({ length: 12 }, () => `<i class="mfx mote" style="left:${pc(.1 + r() * .8)};top:${pc(.2 + r() * .6)};--d:${(7 + r() * 6).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s;--x:${Math.round((r() - .3) * 60)}px;--y:${Math.round(20 + r() * 50)}px"></i>`).join('');
  if (s.fx === 'motes') return Array.from({ length: 14 }, () => `<i class="mfx mote" style="left:${pc(.05 + r() * .9)};top:${pc(.15 + r() * .7)};--d:${(7 + r() * 6).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s;--x:${Math.round((r() - .3) * 60)}px;--y:${Math.round(20 + r() * 50)}px"></i>`).join('');
  if (s.fx === 'fluff') return Array.from({ length: 12 }, () => `<i class="mfx fluf" style="left:${pc(r())};top:${pc(.55 + r() * .4)};--d:${(12 + r() * 8).toFixed(1)}s;--w:${(-r() * 14).toFixed(1)}s;--x:${Math.round(60 + r() * 160)}px;--y:${Math.round(-180 - r() * 260)}px;--s:${(.7 + r() * .6).toFixed(2)}"></i>`).join('');
  const fall = (cls, n, mk) => Array.from({ length: n }, (_, i) => `<i class="mfx ${cls}" style="left:${pc(r() * 1.05 - .05)};--d:${(9 + r() * 8).toFixed(1)}s;--w:${(-r() * 16).toFixed(1)}s;--x:${Math.round(40 + r() * 120)}px;--s:${(.6 + r() * .7).toFixed(2)};${mk(i)}"></i>`).join('');
  if (s.fx === 'petals') return fall('fall pet', 16, i => `background:${P.deco[i % 3]}`);
  if (s.fx === 'leaves') return fall('fall lf', 12, i => `background:${['#c98a4e', '#b8693f', '#d4a85a'][i % 3]}`);
  if (s.fx === 'snow') return fall('fall sn', 26, () => 'background:#fff');
  return '';
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .msk-art{position:absolute;inset:0;background-size:cover;background-position:center bottom;background-repeat:no-repeat}
.bgscene .mfx{position:absolute;display:block;pointer-events:none;will-change:transform,opacity;animation:var(--a) var(--d) linear var(--w) infinite}
.mfx.bfly{--a:mskFly;width:16px;height:12px;animation-timing-function:ease-in-out;animation-direction:alternate}
.mfx.bfly b{position:absolute;top:0;width:8px;height:11px;border-radius:70% 70% 40% 40%;box-shadow:inset 0 -2px 0 rgba(90,60,30,.25);animation:mskWing .32s ease-in-out infinite alternate}
.mfx.bfly b:first-child{left:0;transform-origin:100% 60%}.mfx.bfly b+b{right:0;transform-origin:0 60%}
@keyframes mskWing{from{transform:scaleX(1)}to{transform:scaleX(.25)}}
@keyframes mskFly{0%{transform:translate(0,0) rotate(-8deg)}50%{transform:translate(calc(var(--x) * .5),calc(var(--y) * .8)) rotate(10deg)}100%{transform:translate(var(--x),var(--y)) rotate(-4deg)}}
.mfx.beam{--a:mskBeam;top:-10%;width:12vw;height:130%;background:linear-gradient(180deg,rgba(255,250,228,.5),rgba(255,250,228,0) 85%);transform:skewX(-24deg);transform-origin:0 0;opacity:.3;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes mskBeam{from{opacity:.12}to{opacity:.5}}
.mfx.mote{--a:mskMote;width:4px;height:4px;border-radius:50%;background:#fff6d8;opacity:.6;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes mskMote{0%{transform:translate(0,0);opacity:.15}50%{opacity:.8}100%{transform:translate(var(--x),var(--y));opacity:.2}}
.mfx.fluf{--a:mskFluf;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle,#fffdf6 0 18%,rgba(255,253,246,.75) 20%,rgba(255,253,246,0) 70%);box-shadow:inset 0 0 0 1px rgba(160,150,120,.18)}
@keyframes mskFluf{0%{transform:translate(0,0) scale(var(--s));opacity:0}10%{opacity:.9}90%{opacity:.9}100%{transform:translate(var(--x),var(--y)) scale(var(--s));opacity:0}}
.mfx.fall{--a:mskFall;top:-30px;width:12px;height:9px;opacity:.9}
.mfx.pet{border-radius:70% 0 70% 0;box-shadow:inset 0 -1px 0 rgba(150,80,90,.2)}
.mfx.lf{width:15px;height:10px;border-radius:80% 0 80% 0;box-shadow:inset 0 -1px 0 rgba(90,50,20,.3)}
.mfx.sn{width:6px;height:6px;border-radius:50%;opacity:.9;box-shadow:0 0 0 1px rgba(130,150,180,.3)}
@keyframes mskFall{0%{transform:translate(0,0) rotate(0) scale(var(--s))}100%{transform:translate(var(--x),112vh) rotate(540deg) scale(var(--s))}}`;
  document.head.appendChild(st);
}
// the skin's scene in el (the page's fixed background)
function layer(el, id) {
  if (!el) return;
  const I = info(id); if (!I) { el.innerHTML = ''; el.dataset.msk = ''; return; }
  style();
  const o = innerWidth >= innerHeight ? 'l' : 'p', key = id + '|' + o;
  if (el.dataset.msk === key) return;
  el.dataset.msk = key; el.dataset.hsk = key;
  el.innerHTML = `<i class="msk-art" style='background-image:${artUrl(id, o)}'></i>${fxHtml(id)}`;
}

// ---------------------------------------------------------- the picker, the book, trying on (the same UI as ひとふでライン's)
const ORDER = ['N', 'UR', 'SSR', 'SR', 'R'];
const sorted = own => list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || ORDER.indexOf(rarity(a)) - ORDER.indexOf(rarity(b)) || list.indexOf(a) - list.indexOf(b));
const rarTag = (id, lg) => rarity(id) === 'N' ? `<span class="hsk-st">${esc(t('start', lg))}</span>` : `<span class="rar ${rarity(id)}">${rarity(id)}</span>`;
function gridHtml(ctx, attr) {
  const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
  return `<div class="hsk-grid">${sorted(own).map(id => `<button type="button" class="hsk-pick${own[id] ? '' : ' lock'}${id === cur ? ' on' : ''}" ${attr}="${id}" ${own[id] ? '' : 'disabled'}><img src="${own[id] ? thumb(id) : ''}" alt="" loading="lazy" decoding="async"${own[id] ? '' : ' hidden'}>${own[id] ? '' : '<span class="hsk-lk"></span>'}<span class="hsk-nm">${rarTag(id, lg)}${info(id).moving && own[id] ? `<em>${esc(t('moving', lg))}</em>` : ''}<b>${own[id] ? esc(name(id, lg)) : '？？？'}</b></span></button>`).join('')}</div>`;
}
const countOwned = ctx => { const own = ctx.owned(); return list.filter(id => own[id]).length; };
function bookHtml(ctx) { return `<p class="anote">${esc(t('note', ctx.lang, { g: ctx.game || '' }))} · ${esc(t('owned', ctx.lang, { n: countOwned(ctx), m: list.length }))}</p>` + gridHtml(ctx, 'data-hskw'); }
function wireBook(host, ctx, redraw) { host.querySelectorAll('[data-hskw]:not([disabled])').forEach(b => b.onclick = () => { ctx.wear(b.dataset.hskw); redraw && redraw(); }); }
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
  bar.innerHTML = `<img src="${thumb(id)}" alt=""><b>${esc(name(id, lg))}</b><button type="button" class="btn ghost sm" data-b>${esc(t('back', lg))}</button><button type="button" class="btn go sm" data-w>${esc(t('wear', lg))}</button>`;
  document.body.appendChild(bar);
  bar.querySelector('[data-b]').onclick = () => { bar.remove(); ctx.preview(''); };
  bar.querySelector('[data-w]').onclick = () => { bar.remove(); ctx.wear(id); };
}

window.MineSkins = { list, starters: STARTERS.slice(), info, pal, name, rarity, thumb, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t };
})();
