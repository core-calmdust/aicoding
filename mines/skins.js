/* キノコスイーパー — its own skins (like ひとふでライン's: the gacha gives characters and skins of this game; the shared
   skins are not used here). A skin is a material for the board — the tiles (moss cushions, pebbles, fallen leaves, petals, frost,
   crystal, glowing moss), the soil, the frame, the flag's cloth — and the colour of the whole page (its hue), with a forest seen
   at night behind it; the SSR / UR ones add a few moving things (fireflies, falling petals, snow, leaves, wisps, stars) as CSS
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
  frost: ['霜と雪', 'Frost', '霜雪', '霜雪', '서리', 'Escarcha', 'Givre', 'Geada', 'Raureif', 'Иней', 'Kırağı', 'Embun beku', 'पाला', 'صقيع'],
  crystal: ['水晶', 'Crystal', '水晶', '水晶', '수정', 'Cristal', 'Cristal', 'Cristal', 'Kristall', 'Кристалл', 'Kristal', 'Kristal', 'क्रिस्टल', 'بلّور'],
  glow: ['光るこけ', 'Glowing moss', '发光苔藓', '發光苔蘚', '빛나는 이끼', 'Musgo luminoso', 'Mousse lumineuse', 'Musgo luminoso', 'Leuchtmoos', 'Светящийся мох', 'Işıltılı yosun', 'Lumut bercahaya', 'चमकती काई', 'طحلب مضيء'],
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
  firefly: ['ほたる', 'Fireflies', '萤火虫', '螢火蟲', '반딧불', 'Luciérnagas', 'Lucioles', 'Vaga-lumes', 'Glühwürmchen', 'Светлячки', 'Ateşböcekleri', 'Kunang-kunang', 'जुगनू', 'يراعات'],
  starry: ['星空', 'Starry sky', '星空', '星空', '별하늘', 'Cielo estrellado', 'Ciel étoilé', 'Céu estrelado', 'Sternenhimmel', 'Звёздное небо', 'Yıldızlı gök', 'Langit berbintang', 'तारों भरा आकाश', 'سماء مرصعة'],
  spirit: ['森の精', 'Forest spirits', '森之精灵', '森之精靈', '숲의 정령', 'Espíritus del bosque', 'Esprits de la forêt', 'Espíritos da floresta', 'Waldgeister', 'Духи леса', 'Orman ruhları', 'Roh hutan', 'वन आत्माएँ', 'أرواح الغابة'],
};
// [id, material, colour word, rarity, tile hue, moving fx]
const DEF = [
  ['moss', 'moss', 'forest', 'N', 145], ['autumn', 'leaf', 'autumn', 'N', 62], ['snow', 'frost', 'snow', 'N', 235], ['cave', 'crystal', 'cave', 'N', 285],
  ['moss-teal', 'moss', 'teal', 'R', 178], ['moss-olive', 'moss', 'olive', 'R', 112], ['moss-blue', 'moss', 'blue', 'R', 238], ['moss-rose', 'moss', 'rose', 'R', 8], ['moss-lav', 'moss', 'lavender', 'R', 300], ['moss-gold', 'moss', 'gold', 'R', 88],
  ['peb-gray', 'pebble', 'gray', 'R', 250], ['peb-sand', 'pebble', 'sand', 'R', 78], ['peb-clay', 'pebble', 'clay', 'R', 38], ['peb-slate', 'pebble', 'slate', 'R', 215], ['peb-jade', 'pebble', 'jade', 'R', 162], ['peb-plum', 'pebble', 'plum', 'R', 335],
  ['leaf-maple', 'leaf', 'maple', 'SR', 28], ['leaf-ginkgo', 'leaf', 'ginkgo', 'SR', 95], ['leaf-plum', 'leaf', 'plum', 'SR', 345], ['leaf-olive', 'leaf', 'olive', 'SR', 120],
  ['pet-sakura', 'petal', 'sakura', 'SR', 355], ['pet-wist', 'petal', 'wisteria', 'SR', 298], ['pet-rape', 'petal', 'rape', 'SR', 100], ['pet-hyd', 'petal', 'hydrangea', 'SR', 255],
  ['frost-ice', 'frost', 'ice', 'SR', 205], ['frost-mint', 'frost', 'mint', 'SR', 170],
  ['cry-ame', 'crystal', 'amethyst', 'SSR', 305, 'twinkle'], ['cry-aqua', 'crystal', 'aqua', 'SSR', 195, 'twinkle'], ['pet-fall', 'petal', 'sakura', 'SSR', 350, 'petals'], ['snow-fall', 'frost', 'snow', 'SSR', 228, 'snow'], ['leaf-fall', 'leaf', 'maple', 'SSR', 40, 'leaves'], ['moss-ff', 'moss', 'firefly', 'SSR', 150, 'fireflies'],
  ['glow-cyan', 'glow', 'spirit', 'UR', 195, 'wisps'], ['glow-vio', 'glow', 'spirit', 'UR', 285, 'wisps'], ['cry-star', 'crystal', 'starry', 'UR', 262, 'stars'],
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
// the board's materials for a skin (board.js palette): tiles in the skin's hue, soft (never a primary colour); the soil a dark earth
// that leans to the material (blue-grey under snow, violet stone in a cave); numbers stay the pale glowing set of board.js
const palCache = {};
function pal(id) {
  if (palCache[id]) return palCache[id];
  const s = SK[id] || SK.moss, h = s.hue, m = s.m;
  const C = { moss: .085, pebble: .035, leaf: .1, petal: .07, frost: .03, crystal: .09, glow: .07 }[m];
  const Lt = { moss: [.7, .57, .42], pebble: [.68, .56, .43], leaf: [.7, .58, .44], petal: [.8, .7, .56], frost: [.9, .8, .64], crystal: [.68, .54, .38], glow: [.5, .4, .3] }[m];
  const soilH = m === 'frost' ? 245 : m === 'crystal' ? 290 : m === 'glow' ? h : m === 'petal' ? 20 : 50;
  const P = {
    id, style: m,
    bg: O(.15, .025, h), rim: [O(.3, .04, h), O(.21, .03, h)],
    tile: [O(Lt[0], C, h), O(Lt[1], C * 1.05, h), O(Lt[2], C * .95, h)],
    speck: [O(Math.min(.95, Lt[0] + .1), C * .9, h), O(Lt[2] - .14, C * .6, h)],
    tuft: m === 'glow' ? O(.88, .13, h) : O(Math.min(.93, Lt[0] + .12), C * 1.1, h + (m === 'moss' ? -12 : 0)),
    soil: [O(.25, m === 'glow' ? .03 : .022, soilH), O(.19, .018, soilH)], grain: [O(.36, .03, soilH), O(.12, .012, soilH)],
    glow: O(.86, .1, h), wave: O(.9, .08, h),
    cap: [O(.68, .12, 355), O(.45, .11, 350)], spot: '#f6e6cf', cloth: [O(.85, .1, 82), O(.67, .12, 62)],
    deco: m === 'leaf' ? [O(.7, .12, h), O(.55, .13, h - 18), O(.62, .11, h + 25)] : m === 'petal' ? [O(.9, .06, h), O(.82, .09, h + 10), O(.95, .03, h)] : null,
  };
  if (m === 'leaf') P.tile = [O(.5, .05, 60), O(.42, .05, 55), O(.33, .045, 50)];   // the ground under the leaves is brown; the leaves carry the hue
  return (palCache[id] = P);
}
function info(id) {
  const s = SK[id]; if (!s) return null;
  return { id, r: s.r, hue: s.hue, page: O(.16, .03, s.hue), dark: 1, art: true, moving: !!s.fx, acc: O(.82, .12, s.hue) };
}

// ---------------------------------------------------------- the scene behind: a forest at night in the skin's hue
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const DIM = { l: [1600, 1000], p: [900, 1600] };
const f1 = n => Math.round(n * 10) / 10;
function trees(W, H, y0, hgt, n, col, r, op) {
  // a row of fir silhouettes (stacked soft triangles) along y0, heights around hgt
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = W * i / n + (r() - .5) * W / n * .7, h = hgt * (.65 + r() * .6), w = h * (.32 + r() * .1);
    for (let k = 0; k < 4; k++) { const ty = y0 - h + k * h * .2, bw = w * (.45 + k * .2); d += `M${f1(x)} ${f1(ty)}L${f1(x + bw)} ${f1(ty + h * .32)}L${f1(x - bw)} ${f1(ty + h * .32)}Z`; }
    d += `M${f1(x - w * .08)} ${f1(y0 - h * .05)}h${f1(w * .16)}V${f1(y0 + 4)}h${f1(-w * .16)}Z`;
  }
  return `<path d="${d}" fill="${col}" opacity="${op}"/><rect x="0" y="${f1(y0)}" width="${W}" height="${f1(H - y0)}" fill="${col}" opacity="${op}"/>`;
}
function sceneSvg(id, o) {
  const s = SK[id]; if (!s) return '';
  const [W, H] = DIM[o], h = s.hue, r = rng(id + o);
  const sky1 = O(.2, .04, h), sky2 = O(.12, .025, h), moon = O(.93, .03, 90), haze = O(.55, .06, h);
  let b = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient><radialGradient id="mg"><stop offset="0" stop-color="${moon}" stop-opacity=".22"/><stop offset="1" stop-color="${moon}" stop-opacity="0"/></radialGradient></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  const mx = W * (o === 'l' ? .78 : .7), my = H * (o === 'l' ? .17 : .12);
  b += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(Math.min(W, H) * .2)}" fill="url(#mg)"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(Math.min(W, H) * .028)}" fill="${moon}" opacity=".45"/>`;
  for (let i = 0; i < 40; i++) b += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H * .45)}" r="${f1(.8 + r() * 1.4)}" fill="#fff" opacity="${f1(.15 + r() * .4)}"/>`;
  b += `<rect x="0" y="${f1(H * .55)}" width="${W}" height="${f1(H * .45)}" fill="${haze}" opacity=".07"/>`;
  b += trees(W, H, H * .72, H * .3, o === 'l' ? 16 : 9, O(.24, .035, h), r, .9);
  b += trees(W, H, H * .82, H * .36, o === 'l' ? 12 : 7, O(.18, .03, h), r, .95);
  b += trees(W, H, H * .93, H * .44, o === 'l' ? 8 : 5, O(.12, .02, h), r, 1);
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
  const sc = sceneSvg(id, 'l').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/id="(sk|mg)"/g, 'id="t$1' + id + '"').replace(/url\(#(sk|mg)\)/g, 'url(#t$1' + id + ')');
  b += `<g transform="scale(${W / 1600} ${H / 1000})">${sc}</g>`;
  b += `<rect x="54" y="34" width="212" height="148" rx="16" fill="${P.rim[1]}"/>`;
  const cs = 34;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
    const px = 58 + x * cs, py = 38 + y * cs, open = (x + y * 2) % 5 === 1 || (x > 2 && y > 1 && x + y < 7);
    if (open) { b += `<rect x="${px}" y="${py}" width="${cs}" height="${cs}" fill="${P.soil[0]}"/>`; if ((x * 3 + y) % 3 === 0) b += `<text x="${px + cs / 2}" y="${py + cs * .72}" font-family="Jost,system-ui,sans-serif" font-weight="700" font-size="22" fill="#8fd8c8" text-anchor="middle">${1 + (x + y) % 3}</text>`; continue; }
    b += `<rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${cs - 4}" rx="${s.m === 'pebble' ? 11 : 8}" fill="${P.tile[1]}"/><rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${(cs - 4) * .45}" rx="8" fill="${P.tile[0]}" opacity=".7"/>`;
    if (P.deco && (x + y) % 2 === 0) b += `<ellipse cx="${px + cs * .55}" cy="${py + cs * .5}" rx="${cs * .22}" ry="${cs * .12}" transform="rotate(${(x * 47 + y * 31) % 180} ${px + cs * .55} ${py + cs * .5})" fill="${P.deco[(x + y) % 3]}"/>`;
    if (s.m === 'frost') b += `<rect x="${px + 2}" y="${py + 2}" width="${cs - 4}" height="${(cs - 4) * .35}" rx="8" fill="#fff" opacity=".55"/>`;
    if (s.m === 'crystal') b += `<path d="M${px + 4} ${py + cs - 4}L${px + cs / 2} ${py + 4}L${px + cs - 4} ${py + cs - 4}Z" fill="#fff" opacity=".12"/>`;
    if (s.m === 'glow') b += `<circle cx="${px + cs * .35}" cy="${py + cs * .3}" r="3" fill="${P.tuft}"/>`;
  }
  b += `<g transform="translate(${58 + cs * 2} ${38 + cs * 2})"><path d="M14 6v24" stroke="#a27a55" stroke-width="3"/><path d="M15 6c6-2 10 3 16 1v10c-6 2-10-3-16-1z" fill="${P.cloth[0]}"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${b}</svg>`;
  return (thumbs[id] = 'data:image/svg+xml,' + encodeURIComponent(svg));
}

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
function fxHtml(id) {
  const s = SK[id]; if (!s || !s.fx) return '';
  const r = rng(id + 'fx'), pc = n => (n * 100).toFixed(1) + '%', P = pal(id), a = O(.86, .12, s.hue);
  const glow = col => `background:${col};box-shadow:0 0 8px 3px ${col}`;
  if (s.fx === 'fireflies') return Array.from({ length: 14 }, (_, i) => `<i class="mfx ff" style="left:${pc(.04 + r() * .92)};top:${pc(.4 + r() * .52)};--d:${(6 + r() * 6).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s;--x:${Math.round((r() - .5) * 80)}px;--y:${Math.round(-20 - r() * 70)}px;${glow(i % 3 ? '#e9f7a8' : a)}"></i>`).join('');
  if (s.fx === 'wisps') return Array.from({ length: 9 }, (_, i) => `<i class="mfx wisp" style="left:${pc(.05 + r() * .9)};top:${pc(.35 + r() * .55)};--d:${(9 + r() * 7).toFixed(1)}s;--w:${(-r() * 9).toFixed(1)}s;--x:${Math.round((r() - .5) * 120)}px;--y:${Math.round(-40 - r() * 90)}px;background:radial-gradient(circle,${a} 0,transparent 70%)"></i>`).join('') + Array.from({ length: 8 }, () => `<i class="mfx ff" style="left:${pc(r())};top:${pc(.5 + r() * .45)};--d:${(5 + r() * 5).toFixed(1)}s;--w:${(-r() * 6).toFixed(1)}s;--x:${Math.round((r() - .5) * 60)}px;--y:${Math.round(-20 - r() * 50)}px;${glow(a)}"></i>`).join('');
  if (s.fx === 'stars' || s.fx === 'twinkle') return Array.from({ length: s.fx === 'stars' ? 18 : 10 }, (_, i) => `<i class="mfx tw" style="left:${pc(r())};top:${pc(r() * (s.fx === 'stars' ? .6 : .9))};--d:${(2.4 + r() * 3).toFixed(1)}s;--w:${(-r() * 4).toFixed(1)}s;${glow(i % 2 ? '#fff' : a)}"></i>`).join('') + (s.fx === 'stars' ? `<i class="mfx met" style="left:${pc(.75)};top:${pc(.08)};--d:11s;--w:-3s;background:linear-gradient(90deg,#fff,transparent)"></i>` : '');
  const fall = (cls, n, mk) => Array.from({ length: n }, (_, i) => `<i class="mfx ${cls}" style="left:${pc(r() * 1.05 - .05)};--d:${(9 + r() * 8).toFixed(1)}s;--w:${(-r() * 16).toFixed(1)}s;--x:${Math.round(40 + r() * 120)}px;--s:${(.6 + r() * .7).toFixed(2)};${mk(i)}"></i>`).join('');
  if (s.fx === 'petals') return fall('fall pet', 16, i => `background:${P.deco[i % 3]}`);
  if (s.fx === 'leaves') return fall('fall lf', 12, i => `background:${['#d9894a', '#c9643c', '#e2b04f'][i % 3]}`);
  if (s.fx === 'snow') return fall('fall sn', 26, () => 'background:#fff');
  return '';
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .msk-art{position:absolute;inset:0;background-size:cover;background-position:center bottom;background-repeat:no-repeat}
.bgscene .mfx{position:absolute;display:block;pointer-events:none;will-change:transform,opacity;animation:var(--a) var(--d) linear var(--w) infinite}
.mfx.ff{--a:mskFf;width:5px;height:5px;border-radius:50%;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes mskFf{0%{transform:translate(0,0);opacity:.1}50%{opacity:1}100%{transform:translate(var(--x),var(--y));opacity:.2}}
.mfx.wisp{--a:mskFf;width:46px;height:46px;border-radius:50%;opacity:.5;animation-timing-function:ease-in-out;animation-direction:alternate}
.mfx.tw{--a:mskTw;width:4px;height:4px;border-radius:50%;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes mskTw{0%{opacity:.12;transform:scale(.6)}100%{opacity:1;transform:scale(1.3)}}
.mfx.met{--a:mskMet;width:190px;height:2px;border-radius:2px;transform-origin:0 50%;opacity:0}
@keyframes mskMet{0%{transform:rotate(150deg) translateX(0);opacity:0}4%{opacity:1}14%{transform:rotate(150deg) translateX(-500px);opacity:0}100%{opacity:0}}
.mfx.fall{--a:mskFall;top:-30px;width:12px;height:9px;opacity:.85}
.mfx.pet{border-radius:70% 0 70% 0}
.mfx.lf{width:15px;height:10px;border-radius:80% 0 80% 0}
.mfx.sn{width:5px;height:5px;border-radius:50%;opacity:.75}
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
