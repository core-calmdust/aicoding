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
  // (2026-12-05 ハチの巣版) the same eight families (their keys stay: they are in players' saves), now the honeys and combs of the hive
  moss: ['はちみつ', 'Honey', '蜂蜜', '蜂蜜', '꿀', 'Miel', 'Miel', 'Mel', 'Honig', 'Мёд', 'Bal', 'Madu', 'शहद', 'عسل'],
  pebble: ['みつろう', 'Beeswax', '蜂蜡', '蜂蠟', '밀랍', 'Cera', 'Cire', 'Cera', 'Bienenwachs', 'Воск', 'Balmumu', 'Lilin lebah', 'मोम', 'شمع العسل'],
  leaf: ['こはく蜜', 'Amber honey', '琥珀蜜', '琥珀蜜', '호박 꿀', 'Miel ámbar', 'Miel ambré', 'Mel âmbar', 'Bernsteinhonig', 'Янтарный мёд', 'Kehribar bal', 'Madu amber', 'अंबर शहद', 'عسل كهرماني'],
  petal: ['花の蜜', 'Blossom honey', '花蜜', '花蜜', '꽃꿀', 'Miel de flores', 'Miel de fleurs', 'Mel de flores', 'Blütenhonig', 'Цветочный мёд', 'Çiçek balı', 'Madu bunga', 'फूलों का शहद', 'عسل الزهور'],
  frost: ['霜の巣', 'Frost comb', '霜之蜂巢', '霜之蜂巢', '서리 벌집', 'Panal helado', 'Rayon givré', 'Favo gelado', 'Raureifwabe', 'Морозные соты', 'Kırağı peteği', 'Sarang beku', 'पाले का छत्ता', 'قرص الصقيع'],
  snow: ['雪の巣', 'Snow comb', '雪之蜂巢', '雪之蜂巢', '눈 벌집', 'Panal nevado', 'Rayon de neige', 'Favo de neve', 'Schneewabe', 'Снежные соты', 'Kar peteği', 'Sarang salju', 'बर्फ़ का छत्ता', 'قرص الثلج'],
  crystal: ['水晶の巣', 'Crystal comb', '水晶蜂巢', '水晶蜂巢', '수정 벌집', 'Panal de cristal', 'Rayon de cristal', 'Favo de cristal', 'Kristallwabe', 'Хрустальные соты', 'Kristal petek', 'Sarang kristal', 'क्रिस्टल छत्ता', 'قرص البلّور'],
  fern: ['ローヤルゼリー', 'Royal jelly', '蜂王浆', '蜂王漿', '로열젤리', 'Jalea real', 'Gelée royale', 'Geleia real', 'Gelée royale', 'Маточное молочко', 'Arı sütü', 'Royal jelly', 'रॉयल जेली', 'الغذاء الملكي'],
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
  cave: ['よぞら', 'Night sky', '夜空', '夜空', '밤하늘', 'Cielo nocturno', 'Ciel de nuit', 'Céu noturno', 'Nachthimmel', 'Ночное небо', 'Gece göğü', 'Langit malam', 'रात का आसमान', 'سماء الليل'],
  amethyst: ['むらさき', 'Amethyst', '紫晶', '紫晶', '자수정', 'Amatista', 'Améthyste', 'Ametista', 'Amethyst', 'Аметист', 'Ametist', 'Ametis', 'जामुनी', 'جمشت'],
  aqua: ['みずいろ', 'Aquamarine', '海蓝', '海藍', '아쿠아', 'Aguamarina', 'Aigue-marine', 'Água-marinha', 'Aquamarin', 'Аквамарин', 'Akuamarin', 'Akuamarin', 'एक्वामरीन', 'زبرجد'],
  butterfly: ['ちょうちょ', 'Butterflies', '蝴蝶', '蝴蝶', '나비', 'Mariposas', 'Papillons', 'Borboletas', 'Schmetterlinge', 'Бабочки', 'Kelebekler', 'Kupu-kupu', 'तितलियाँ', 'فراشات'],
  fluff: ['わたげ', 'Dandelion fluff', '蒲公英', '蒲公英', '민들레 씨', 'Vilanos', 'Aigrettes', 'Dente-de-leão', 'Pusteblume', 'Пух одуванчика', 'Karahindiba', 'Dandelion', 'सिंहपर्णी', 'زغب الهندباء'],
  sunbeam: ['木もれ日', 'Sunbeams', '林间阳光', '林間陽光', '숲속 햇살', 'Rayos de sol', 'Rais de soleil', 'Raios de sol', 'Sonnenstrahlen', 'Солнечные лучи', 'Gün ışığı', 'Sinar mentari', 'धूप की किरणें', 'أشعة الشمس'],
};
// [id, material, colour word, rarity, tile hue, moving fx]
const DEF = [
  ['moss', 'moss', 'gold', 'N', 78], ['autumn', 'leaf', 'autumn', 'N', 62], ['snow', 'snow', 'snow', 'N', 235], ['cave', 'crystal', 'cave', 'N', 285],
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
  // (2026-12-05 判読性) every material's closed cells sit in the same middle band of lightness, every opened cell is near white: the
  // two always part clearly, whatever the colour
  const Lt = { moss: [.74, .67, .59], pebble: [.75, .68, .6], leaf: [.74, .67, .59], petal: [.8, .73, .65], frost: [.78, .71, .63], crystal: [.72, .65, .57], fern: [.73, .66, .58] }[m];
  const soilH = m === 'frost' ? 240 : m === 'crystal' ? 300 : m === 'petal' ? 40 : 80, soilC = m === 'frost' ? .012 : .018, soilL = .955;
  const woodH = m === 'frost' ? 70 : m === 'crystal' ? 50 : 60;
  const warmTile = m0 === 'leaf' || ((h >= 330 || h <= 95) && m0 !== 'snow');
  const P = {
    id, style: m0 === 'frost' ? 'ice' : m,
    bg: O(.93, .025, h), rim: [O(.7, .07, woodH), O(.54, .07, woodH - 5)], grainW: O(.4, .06, woodH - 5),
    tile: [O(Lt[0], C * blue, h), O(Lt[1], C * 1.05 * blue, h), O(Lt[2], C * .95 * blue, h)],
    speck: [O(Math.min(.95, Lt[0] + .08), C * .9, h), O(Lt[2] - .12, C * .7, h)],
    tuft: O(Math.min(.94, Lt[0] + .1), C * 1.05, h + (m === 'moss' ? -12 : 0)),
    soil: [O(soilL, soilC, soilH), O(soilL - .012, soilC, soilH)], grain: [O(.74, soilC * 2, soilH), O(.98, soilC * .5, soilH)],
    glow: O(.62, .1, 70), wave: '#fff6dc',
    cap: [O(.66, .12, 355), O(.5, .11, 350)], spot: '#fbf1de', cloth: warmTile ? [O(.58, .1, 230), O(.45, .1, 240)] : [O(.66, .15, 42), O(.53, .14, 33)],   // the flag's cloth always far from the tile's colour
    deco: m === 'leaf' ? [O(.68, .12, h), O(.56, .12, h - 18), O(.62, .11, h + 25)] : m === 'petal' ? [O(.93, .05, h), O(.84, .08, h + 10), O(.97, .025, h)] : null,
  };
  // (独立レビュー「雪と霜の色の差」) snow is white with a snow cap on blue-grey earth; ice and frost is the skin's colour, clear and glazed
  if (m0 === 'frost') { P.tile = [O(.8, .06, h), O(.72, .065, h), O(.63, .06, h)]; }
  if (m0 === 'snow') { P.tile = [O(.84, .012, h), O(.78, .016, h), O(.7, .02, h)]; }

  // (2026-12-05 ハチの巣版) the hive's materials for this skin (board.js uses pal.hive on hexagonal boards, and the classic squares take
  // the same wax caps): the caps lean to honey gold (warm hues stay near it, others are tinted, never a primary colour), the opened cells
  // stay a pale cream for the numbers (L .96), the comb walls follow the caps, the flower is the colour farthest from the caps
  { const warm = (h >= 20 && h <= 110), dh = ((h - 75 + 540) % 360) - 180, honey = m0 === 'moss' || m0 === 'leaf' || m0 === 'fern', capH = honey ? 75 + Math.max(-18, Math.min(18, dh * .25)) : warm ? 75 + dh * .35 : h, Lc = m0 === 'leaf' ? -.06 : m0 === 'pebble' ? .06 : m0 === 'snow' ? .08 : 0;
    const cC = m0 === 'snow' ? .025 : m0 === 'frost' ? .06 : m0 === 'crystal' ? .08 : m0 === 'pebble' ? .08 : m0 === 'petal' ? .1 : .15;
    const cool = capH > 150 && capH < 330;
    // (honey of another colour: the walls take the skin's colour)
    P.hive = { id: id + ':hive', rim: [O(.72, .08, 62), O(.55, .08, 55)], grainW: O(.4, .06, 55),
      comb: honey && !warm ? [O(.82, .07, h), O(.68, .08, h - 6)] : [O(.84 + Lc, cC * .9, capH), O(.72 + Lc, cC * .95, capH - 6)], tile: [O(.9 + Lc * .5, cC * .8, capH + 5), O(.8 + Lc, cC, capH), O(.68 + Lc, cC * .95, capH - 8)], capRim: O(.5 + Lc, cC * .8, capH - 10),
      soil: [O(.965, .03, 88), O(.94, .045, 85)], grain: [O(.75, .08, 75), O(.98, .02, 90)], glow: O(.62, .12, 70), wave: '#fff1c2',
      petal: cool ? [O(.8, .1, 10), O(.6, .14, 15)] : [O(.76, .11, 275), O(.55, .14, 270)], drop: O(.78, .14, capH) };
    // the classic squares: the same caps as tiles
    P.tile = P.hive.tile.slice(); P.rim = [O(.7, .07, 60), O(.54, .07, 55)]; }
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
// (2026-12-05 ハチの巣版、案A「はちみつの朝」) the page's picture: a warm morning sky, the sun's glow, a large faint honeycomb across the
// sky, rolling meadow hills with flowers in the skin's colours, a wooden hive box on the hill, bees' dotted flight paths, grass in front
// (snow skins: a snowy meadow; autumn: a golden one). Still (the SSR / UR ones add their moving things as before).
function sceneSvg(id, o) {
  const s = SK[id]; if (!s) return '';
  const [W, H] = DIM[o], h = s.hue, r = rng(id + o), snow = s.m === 'snow' || s.m === 'frost', aut = s.m === 'leaf';
  const sky1 = O(.98, .03, 85), sky2 = O(.93, .06, snow ? 230 : 80), sun = '#fff6d6';
  const gh = snow ? 230 : aut ? 75 : 120;
  let b = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient><radialGradient id="mg"><stop offset="0" stop-color="${sun}" stop-opacity=".95"/><stop offset=".45" stop-color="${sun}" stop-opacity=".4"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient><linearGradient id="ry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9e0" stop-opacity=".6"/><stop offset="1" stop-color="#fff9e0" stop-opacity="0"/></linearGradient></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  const mx = W * (o === 'l' ? .78 : .75), my = H * (o === 'l' ? .1 : .07);
  b += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(Math.min(W, H) * .6)}" fill="url(#mg)"/>`;
  // the honeycomb in the sky: big faint hexagons
  { const R = Math.min(W, H) * .07, dx = R * 1.732, dy = R * 1.5; let d = '';
    for (let y = -1; y * dy < H * .7; y++) for (let x = -1; x * dx < W + dx; x++) { const cx = x * dx + (y & 1) * dx / 2, cy = y * dy; if (r() < .35) continue; let p = ''; for (let k = 0; k < 6; k++) { const t = Math.PI / 3 * k - Math.PI / 2; p += (k ? 'L' : 'M') + f1(cx + R * .94 * Math.cos(t)) + ' ' + f1(cy + R * .94 * Math.sin(t)); } d += p + 'Z'; }
    b += `<path d="${d}" fill="none" stroke="${O(.86, .07, 78)}" stroke-width="${f1(R * .07)}" opacity=".45"/>`; }
  // rays of morning light
  for (let k = 0; k < 4; k++) { const x0 = mx - W * (.1 + k * .12) + r() * W * .04, w0 = W * (.03 + r() * .04); b += `<path d="M${f1(mx)} ${f1(my)}L${f1(x0)} ${f1(H)}L${f1(x0 - w0 * 4)} ${f1(H)}Z" fill="url(#ry)" opacity="${f1(.25 + r() * .25)}"/>`; }
  // hills
  const hill = (y0, amp, col, op) => { let d = `M0 ${f1(H)}L0 ${f1(y0)}`; const n = 5; for (let i = 1; i <= n; i++) { const x = W * i / n, y = y0 + (r() - .5) * amp; d += `Q${f1(x - W / n / 2)} ${f1(y - amp * .8)} ${f1(x)} ${f1(y)}`; } return `<path d="${d}L${W} ${H}Z" fill="${col}" opacity="${op}"/>`; };
  b += hill(H * .66, H * .08, O(snow ? .94 : .88, snow ? .015 : .06, gh), .9);
  b += hill(H * .76, H * .07, O(snow ? .91 : .8, snow ? .02 : .08, gh + 8), .95);
  // a wooden hive box on the far hill (a little house with a roof and an entrance)
  { const hx = W * (o === 'l' ? .16 : .2), hy = H * .7, hw = Math.min(W, H) * .07; b += `<g opacity=".85"><rect x="${f1(hx)}" y="${f1(hy - hw * .9)}" width="${f1(hw)}" height="${f1(hw * .9)}" rx="${f1(hw * .06)}" fill="${O(.72, .07, 60)}"/><path d="M${f1(hx - hw * .12)} ${f1(hy - hw * .88)}L${f1(hx + hw / 2)} ${f1(hy - hw * 1.3)}L${f1(hx + hw * 1.12)} ${f1(hy - hw * .88)}Z" fill="${O(.6, .08, 40)}"/><rect x="${f1(hx + hw * .3)}" y="${f1(hy - hw * .25)}" width="${f1(hw * .4)}" height="${f1(hw * .08)}" rx="${f1(hw * .04)}" fill="${O(.35, .05, 50)}"/><path d="M${f1(hx)} ${f1(hy - hw * .6)}h${f1(hw)}M${f1(hx)} ${f1(hy - hw * .35)}h${f1(hw)}" stroke="${O(.62, .06, 55)}" stroke-width="${f1(hw * .03)}"/></g>`; }
  // flowers across the near meadow, in the skin's colours (white, the skin hue, honey yellow)
  b += hill(H * .86, H * .05, O(snow ? .88 : .7, snow ? .02 : .1, gh + 12), 1);
  let fl = '';
  for (let i = 0; i < (o === 'l' ? 70 : 42); i++) { const x = r() * W, y = H * (.8 + r() * .18), c = H * (.006 + r() * .006) * (y / H), col = [snow ? '#ffffff' : '#fffaf0', O(.8, .1, h), O(.86, .14, 85)][i % 3];
    fl += `<g transform="translate(${f1(x)} ${f1(y)})"><path d="M0 0v${f1(c * 3)}" stroke="${O(.55, .08, gh)}" stroke-width="${f1(c * .4)}"/>${[0, 1, 2, 3, 4].map(k => { const t = k * 1.2566; return `<circle cx="${f1(Math.cos(t) * c)}" cy="${f1(Math.sin(t) * c)}" r="${f1(c * .75)}" fill="${col}"/>`; }).join('')}<circle r="${f1(c * .55)}" fill="#f2b33c"/></g>`; }
  b += fl;
  // bees' flight paths: dotted loops with a tiny bee at the end
  for (let k = 0; k < 2; k++) { const x0 = W * (.3 + k * .35 + r() * .1), y0 = H * (.35 + r() * .15), s0 = Math.min(W, H) * .05;
    b += `<path d="M${f1(x0)} ${f1(y0)}c${f1(s0)} ${f1(-s0)} ${f1(s0 * 2)} ${f1(s0)} ${f1(s0 * 3)} 0s${f1(s0 * 1.5)} ${f1(-s0 * 1.2)} ${f1(s0 * 2.5)} ${f1(-s0 * .4)}" fill="none" stroke="${O(.55, .06, 60)}" stroke-width="${f1(s0 * .05)}" stroke-dasharray="${f1(s0 * .12)} ${f1(s0 * .16)}" opacity=".55"/>`;
    const bx = x0 + s0 * 5.5, by = y0 - s0 * .4, bs = s0 * .28; b += `<g transform="translate(${f1(bx)} ${f1(by)})"><ellipse cx="${f1(-bs * .3)}" cy="${f1(-bs * .8)}" rx="${f1(bs * .55)}" ry="${f1(bs * .38)}" fill="#fff" opacity=".9"/><ellipse rx="${f1(bs)}" ry="${f1(bs * .78)}" fill="#ffc21f" stroke="#3a2a12" stroke-width="${f1(bs * .12)}"/><path d="M${f1(-bs * .2)} ${f1(-bs * .74)}v${f1(bs * 1.48)}M${f1(bs * .35)} ${f1(-bs * .66)}v${f1(bs * 1.32)}" stroke="#3a2a12" stroke-width="${f1(bs * .22)}"/></g>`; }
  // grass in front
  let g = '';
  for (let i = 0; i < (o === 'l' ? 60 : 36); i++) { const x = r() * W, y = H * (.93 + r() * .06), hh = H * (.02 + r() * .03); g += `M${f1(x)} ${f1(y + hh)}q${f1(hh * .1)} ${f1(-hh * .7)} ${f1((r() - .5) * hh)} ${f1(-hh)}q${f1(hh * .2)} ${f1(hh * .6)} ${f1(hh * .25)} ${f1(hh)}Z`; }
  b += `<path d="${g}" fill="${O(snow ? .82 : .58, snow ? .02 : .1, gh)}"/>`;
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
  // (2026-12-05 ハチの巣版) a corner of the comb: wax caps in the skin's colours, a few opened cells with numbers, a flower on one
  { const Hv = P.hive, R0 = 19, dx = R0 * 1.732, dy = R0 * 1.5, x0 = 160 - dx * 2.5, y0 = 100 - dy * 1.5;
    const hx = (cx, cy, r) => { let d = ''; for (let k = 0; k < 6; k++) { const t = Math.PI / 3 * k - Math.PI / 2; d += (k ? 'L' : 'M') + (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); } return d + 'Z'; };
    let comb = '', cells = '';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6 - (y & 1); x++) {
      const cx = x0 + x * dx + (y & 1) * dx / 2, cy = y0 + y * dy, open = (x + y * 2) % 4 === 1 || (x > 2 && y > 1);
      comb += `<path d="${hx(cx, cy, R0 * 1.12)}" fill="${Hv.comb[1]}"/>`;
      if (open) { cells += `<path d="${hx(cx, cy, R0 * .9)}" fill="${Hv.soil[0]}" stroke="${Hv.grain[0]}" stroke-width="1"/>`; if ((x * 3 + y) % 3 === 0) cells += `<text x="${cx.toFixed(1)}" y="${(cy + 7).toFixed(1)}" font-family="Jost,system-ui,sans-serif" font-weight="800" font-size="20" fill="${['#1f54a6', '#2a7530', '#b9381f'][(x + y) % 3]}" text-anchor="middle">${1 + (x + y) % 3}</text>`; continue; }
      cells += `<path d="${hx(cx, cy, R0 * .9)}" fill="${Hv.tile[1]}" stroke="${Hv.capRim}" stroke-width="1.2"/><ellipse cx="${(cx - 4).toFixed(1)}" cy="${(cy - 6).toFixed(1)}" rx="7" ry="3.4" fill="${Hv.tile[0]}" opacity=".8"/>`;
      if (x === 1 && y === 1) cells += [0, 1, 2, 3, 4].map(k => { const t = k * 1.2566 - 1.5708; return `<circle cx="${(cx + Math.cos(t) * 6).toFixed(1)}" cy="${(cy + Math.sin(t) * 6).toFixed(1)}" r="5" fill="${Hv.petal[0]}" stroke="${Hv.petal[1]}" stroke-width=".8"/>`; }).join('') + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="#ffc82a"/>`;
    }
    b += `<g>${comb}${cells}</g>`; }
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
