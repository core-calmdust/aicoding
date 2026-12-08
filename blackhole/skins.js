/* ブラックホールさがし — its own skins (2026-12-09 ユーザー「ブラックホール探しのスキンも雰囲気と合わないので、こちら専用のスキンを
   用意してガチャで出せるようにしてほしい」; the same way as ひとふでライン / キノコスイーパー: the gacha gives characters and skins of this
   game, the shared skins are not used here).
   A skin is a place under the night sky (an observatory, dunes, a shore, snowy peaks, a lake, rooftops, the Moon, an orbit, a ringed
   planet, a nebula, a galaxy, an event horizon) in one colour: the picture behind home / the stages / the board, the page's hue, and
   the board's sky (its chart, its brass ring and its light). The first starter, 星図めぐり, keeps the game's own skies that change every
   ten stages. The SSR / UR ones add moving things (shooting stars, an aurora, a comet, satellites, twinkling stars, a pulsar's beams,
   matter falling round a black hole) as CSS (transform / opacity only). 36 skins: 4 starters + 32 from the gacha (R 12 · SR 10 · SSR 6 · UR 4).
   API (meta.js / app.js): BHSkins.list / starters / info(id) / scene(id) / name(id, lang) / rarity(id) / thumb(id) / pool(r) /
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

// ---------------------------------------------------------- the picture behind
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const DIM = { l: [1600, 1000], p: [900, 1600] };
const f1 = n => Math.round(n * 10) / 10;
const SPACE = { moon: 1, orbit: 1, rings: 1, nebula: 1, galaxy: 1, horizon: 1 };
// where the horizon is (the land's top), as a share of the height
const HZ = { obs: .78, sea: .66, dune: .72, peak: .6, lake: .58, city: .7 };
let uid = 0;
// the night sky: a gradient from the zenith to a glow at the horizon, a band of the Milky Way, the stars
function sky(W, H, s, r, o, P) {
  const h = s.hue, k = greyish(s) ? .4 : 1, space = SPACE[s.p], q = P;
  let b = `<defs><linearGradient id="${q}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.15, .05 * k, h)}"/><stop offset=".55" stop-color="${O(.21, .07 * k, h + 12)}"/><stop offset="1" stop-color="${space ? O(.19, .065 * k, h + 20) : O(.36, .09 * k, h + 38)}"/></linearGradient>`
    + `<linearGradient id="${q}hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.55, .09 * k, h + 45)}" stop-opacity="0"/><stop offset=".8" stop-color="${O(.55, .09 * k, h + 45)}" stop-opacity=".2"/><stop offset="1" stop-color="${O(.6, .09 * k, h + 50)}" stop-opacity=".3"/></linearGradient>`
    + `<radialGradient id="${q}dl"><stop offset="0" stop-color="${O(.1, .03, h)}" stop-opacity=".55"/><stop offset="1" stop-color="${O(.1, .03, h)}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${q}mw"><stop offset="0" stop-color="${O(.75, .06 * k, h + 30)}" stop-opacity=".34"/><stop offset=".5" stop-color="${O(.6, .07 * k, h + 10)}" stop-opacity=".12"/><stop offset="1" stop-color="${O(.5, .05, h)}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${q}st"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="${O(.92, .05, h + 40)}" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#${q}s)"/>`;
  // the Milky Way: a tilted band of soft clouds, with a dark lane down its middle and a dust of small stars along it
  const ang = o === 'l' ? -18 : -58, cx = W * .5, cy = H * (o === 'l' ? .36 : .4), len = Math.hypot(W, H) * .62, rad = ang * Math.PI / 180;
  let mw = '';
  for (let i = 0; i < 16; i++) { const u = (r() - .5) * len * 1.6, v = (r() - .5) * len * .09, rx = len * (.1 + r() * .14), ry = len * (.03 + r() * .045);
    mw += `<ellipse cx="${f1(cx + u)}" cy="${f1(cy + v)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#${q}mw)" opacity="${f1(.5 + r() * .5)}"/>`; }
  for (let i = 0; i < 7; i++) { const u = (r() - .5) * len * 1.3; mw += `<ellipse cx="${f1(cx + u)}" cy="${f1(cy + (r() - .5) * len * .02)}" rx="${f1(len * (.08 + r() * .08))}" ry="${f1(len * (.018 + r() * .012))}" fill="url(#${q}dl)"/>`; }
  let dust = '';
  for (let i = 0; i < (o === 'l' ? 420 : 380); i++) { const u = (r() - .5) * len * 1.7, g = (r() + r() + r() - 1.5) * len * .06; dust += `M${f1(cx + u)} ${f1(cy + g)}h.1`; }
  b += `<g transform="rotate(${ang} ${f1(cx)} ${f1(cy)})">${mw}<path d="${dust}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></g>`;
  // the stars: many tiny points (one path), a few bright with a soft halo
  let tiny = '', mid = '', big = '';
  const n = Math.round(W * H / (space ? 2600 : 3600));
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * (space ? 1 : .86), z = r(); if (z < .82) tiny += `M${f1(x)} ${f1(y)}h.1`; else if (z < .97) mid += `M${f1(x)} ${f1(y)}h.1`; else big += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(5 + r() * 7)}" fill="url(#${q}st)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="#fff"/>`; }
  b += `<path d="${tiny}" stroke="${O(.95, .03, h + 40)}" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/><path d="${mid}" stroke="#fff" stroke-opacity=".85" stroke-width="2.6" stroke-linecap="round"/>${big}`;
  // the glow of the horizon (land places): a warm-cool haze rising from the land
  if (!space) b += `<rect y="${f1(H * (HZ[s.p] - .3))}" width="${W}" height="${f1(H * .32)}" fill="url(#${q}hz)"/>`;
  return b;
}
// a ridge line: n points between y0 ± amp, smoothed
function ridge(W, H, y0, amp, n, r, sharp) {
  const pts = []; for (let i = 0; i <= n; i++) pts.push([W * i / n, y0 + (r() - .5) * amp * 2]);
  let d = `M0 ${f1(H)}L0 ${f1(pts[0][1])}`;
  if (sharp) pts.forEach(([x, y]) => { d += `L${f1(x)} ${f1(y)}`; });
  else for (let i = 1; i < pts.length; i++) { const [x0, y0b] = pts[i - 1], [x1, y1] = pts[i]; d += `C${f1(x0 + (x1 - x0) / 2)} ${f1(y0b)} ${f1(x0 + (x1 - x0) / 2)} ${f1(y1)} ${f1(x1)} ${f1(y1)}`; }
  return { d: d + `L${W} ${f1(H)}Z`, pts };
}
function pines(W, H, y0, n, hgt, col, r) {
  let d = '';
  for (let i = 0; i < n; i++) { const x = r() * W, h = hgt * (.55 + r() * .7), w = h * .26, y = y0 + r() * hgt * .25;
    for (let k = 0; k < 4; k++) { const ty = y - h + k * h * .22, bw = w * (.35 + k * .22); d += `M${f1(x)} ${f1(ty)}L${f1(x + bw)} ${f1(ty + h * .34)}L${f1(x - bw)} ${f1(ty + h * .34)}Z`; }
    d += `M${f1(x - w * .08)} ${f1(y - h * .1)}h${f1(w * .16)}V${f1(H)}h${f1(-w * .16)}Z`; }
  return `<path d="${d}" fill="${col}"/>`;
}
const glowG = (id, col, a) => `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset=".35" stop-color="${col}" stop-opacity="${a * .35}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
const crescent = (x, y, R, col, glow, P) => `<defs>${glowG(P + 'mg', glow, .45)}<mask id="${P}mk"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="#fff"/><circle cx="${f1(x + R * .42)}" cy="${f1(y - R * .28)}" r="${f1(R * .9)}" fill="#000"/></mask></defs><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 4.2)}" fill="url(#${P}mg)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${col}" mask="url(#${P}mk)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${col}" opacity=".07"/>`;
// the places
function land(W, H, s, r, o, P) {
  const h = s.hue, k = greyish(s) ? .4 : 1, sil = O(.12, .035 * k, h), sil2 = O(.17, .045 * k, h + 8), rim = O(.42, .07 * k, h + 30), warm = O(.86, .12, 75), M = Math.min(W, H);
  const y0 = H * (HZ[s.p] || .8);
  let b = '';
  if (s.p === 'obs') {
    const far = ridge(W, H, y0 - H * .04, H * .025, 6, r), near = ridge(W, H, y0 + H * .03, H * .02, 5, r);
    b += `<path d="${far.d}" fill="${sil2}"/>`;
    // the observatory on the hill: a drum, a dome with its slit open, the telescope's tube, a lit window
    const ox = W * (o === 'l' ? .74 : .62), oy = y0 + H * .005, R = M * (o === 'l' ? .085 : .11);
    b += `<path d="M${f1(ox - R * 1.05)} ${f1(oy)}v${f1(-R * .7)}h${f1(R * 2.1)}v${f1(R * .7)}Z" fill="${sil}"/>`
      + `<path d="M${f1(ox - R)} ${f1(oy - R * .7)}a${f1(R)} ${f1(R)} 0 0 1 ${f1(R * 2)} 0Z" fill="${sil}"/>`
      + `<path d="M${f1(ox - R * .12)} ${f1(oy - R * 1.68)}l${f1(R * .24)} 0l${f1(R * .02)} ${f1(R * .98)}h${f1(-R * .28)}Z" fill="${O(.3, .07 * k, h + 20)}"/>`
      + `<path d="M${f1(ox - R * .05)} ${f1(oy - R * 1.2)}l${f1(R * .55)} ${f1(-R * .62)}l${f1(R * .12)} ${f1(R * .1)}l${f1(-R * .5)} ${f1(R * .64)}Z" fill="${sil}"/>`
      + `<path d="M${f1(ox - R)} ${f1(oy - R * .7)}a${f1(R)} ${f1(R)} 0 0 1 ${f1(R * .45)} ${f1(-R * .78)}" fill="none" stroke="${rim}" stroke-width="${f1(R * .05)}" opacity=".8"/>`
      + `<rect x="${f1(ox + R * .45)}" y="${f1(oy - R * .45)}" width="${f1(R * .22)}" height="${f1(R * .2)}" rx="${f1(R * .03)}" fill="${warm}" opacity=".9"/>`
      + `<defs>${glowG(P + 'wg', warm, .5)}</defs><circle cx="${f1(ox + R * .56)}" cy="${f1(oy - R * .35)}" r="${f1(R * .7)}" fill="url(#${P}wg)"/>`;
    // a little house beside it, and round trees
    const hx = ox - R * 2.6; b += `<path d="M${f1(hx)} ${f1(oy)}v${f1(-R * .45)}l${f1(R * .4)} ${f1(-R * .3)}l${f1(R * .4)} ${f1(R * .3)}v${f1(R * .45)}Z" fill="${sil}"/><rect x="${f1(hx + R * .3)}" y="${f1(oy - R * .32)}" width="${f1(R * .16)}" height="${f1(R * .14)}" fill="${warm}" opacity=".75"/>`;
    let tr = ''; for (let i = 0; i < 9; i++) { const x = r() * W, rr = M * (.012 + r() * .02); if (Math.abs(x - ox) < R * 1.6) continue; tr += `<circle cx="${f1(x)}" cy="${f1(y0 + H * .02 - rr * .6)}" r="${f1(rr)}"/><circle cx="${f1(x + rr * .8)}" cy="${f1(y0 + H * .02 - rr * .3)}" r="${f1(rr * .8)}"/>`; }
    b += `<g fill="${sil}">${tr}</g><path d="${near.d}" fill="${sil}"/>`;
  } else if (s.p === 'sea') {
    const hz = y0;
    b += `<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.24, .07 * k, h + 20)}"/><stop offset="1" stop-color="${O(.1, .035 * k, h)}"/></linearGradient></defs>`;
    b += `<rect y="${f1(hz)}" width="${W}" height="${f1(H - hz)}" fill="url(#${P}w)"/>`;
    // the moon low over the sea and its path of light on the water
    const mx = W * (o === 'l' ? .34 : .4), my = hz - H * (o === 'l' ? .26 : .2), mR = M * .035;
    b += crescent(mx, my, mR, O(.95, .04, 85), O(.9, .06, 80), P);
    let gl = ''; for (let i = 0; i < 70; i++) { const yy = hz + (H - hz) * Math.pow(r(), 1.4), wd = (6 + (yy - hz) * .25) * (.4 + r()), xx = mx + (r() - .5) * (20 + (yy - hz) * .55); gl += `M${f1(xx - wd)} ${f1(yy)}h${f1(wd * 2)}`; }
    b += `<path d="${gl}" stroke="${O(.92, .05, 80)}" stroke-width="2" stroke-linecap="round" opacity=".45"/>`;
    let wv = ''; for (let i = 0; i < 90; i++) { const yy = hz + (H - hz) * r(), wd = 8 + r() * 26; wv += `M${f1(r() * W)} ${f1(yy)}h${f1(wd)}`; }
    b += `<path d="${wv}" stroke="${O(.55, .07 * k, h + 20)}" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`;
    b += `<path d="M0 ${f1(hz)}H${W}" stroke="${O(.45, .07 * k, h + 30)}" stroke-width="1.2" opacity=".6"/>`;
    // a lighthouse on a rocky point
    const lx = W * (o === 'l' ? .86 : .8), R = M * .06;
    b += `<path d="M${f1(lx - R * 2.6)} ${f1(H)}C${f1(lx - R * 2.2)} ${f1(hz + R * .5)} ${f1(lx - R)} ${f1(hz - R * .1)} ${f1(lx)} ${f1(hz - R * .2)}S${f1(lx + R * 2)} ${f1(hz + R * .2)} ${f1(W)} ${f1(hz + R * .4)}V${f1(H)}Z" fill="${sil}"/>`
      + `<path d="M${f1(lx - R * .28)} ${f1(hz - R * .15)}L${f1(lx - R * .18)} ${f1(hz - R * 2.3)}h${f1(R * .36)}L${f1(lx + R * .28)} ${f1(hz - R * .15)}Z" fill="${sil2}"/>`
      + `<path d="M${f1(lx - R * .24)} ${f1(hz - R * 1.1)}h${f1(R * .48)}v${f1(R * .18)}h${f1(-R * .5)}Z" fill="${O(.32, .06 * k, h + 20)}"/>`
      + `<defs><linearGradient id="${P}lb" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${O(.92, .08, 85)}" stop-opacity=".32"/><stop offset="1" stop-color="${O(.92, .08, 85)}" stop-opacity="0"/></linearGradient>${glowG(P + 'lg', O(.9, .1, 85), .6)}</defs><path d="M${f1(lx)} ${f1(hz - R * 2.42)}L${f1(lx - W * .34)} ${f1(hz - R * 3.6)}L${f1(lx - W * .34)} ${f1(hz - R * 1.4)}Z" fill="url(#${P}lb)"/>`
      + `<rect x="${f1(lx - R * .14)}" y="${f1(hz - R * 2.55)}" width="${f1(R * .28)}" height="${f1(R * .24)}" fill="${O(.9, .12, 85)}"/><circle cx="${f1(lx)}" cy="${f1(hz - R * 2.43)}" r="${f1(R * 1.1)}" fill="url(#${P}lg)"/>`
      + `<path d="M${f1(lx - R * .3)} ${f1(hz - R * 2.55)}l${f1(R * .3)} ${f1(-R * .3)}l${f1(R * .3)} ${f1(R * .3)}Z" fill="${sil}"/>`;
  } else if (s.p === 'dune') {
    // a big low moon, and dunes in moonlight: each crest lit on one side
    const mx = W * (o === 'l' ? .7 : .66), my = H * (o === 'l' ? .3 : .26), mR = M * .05;
    b += crescent(mx, my, mR, O(.94, .05, 80), O(.88, .07, 75), P);
    const lay = [[y0 - H * .05, .27, .05 * k], [y0, .22, .06 * k], [y0 + H * .08, .17, .06 * k], [y0 + H * .17, .12, .05 * k]];
    lay.forEach(([yy, Lf, C], i) => { const R2 = ridge(W, H, yy, H * (.05 - i * .006), 2 + i, r);
      b += `<defs><linearGradient id="${P}d${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(Lf + .05, C * 1.1, h + 25)}"/><stop offset=".35" stop-color="${O(Lf, C, h + 15)}"/><stop offset="1" stop-color="${O(Lf - .05, C * .8, h + 5)}"/></linearGradient></defs><path d="${R2.d}" fill="url(#${P}d${i})"/>`;
      let cr = ''; for (let j = 1; j < R2.pts.length; j++) { const [x0, a] = R2.pts[j - 1], [x1, c] = R2.pts[j]; cr += `M${f1(x0)} ${f1(a)}C${f1(x0 + (x1 - x0) / 2)} ${f1(a)} ${f1(x0 + (x1 - x0) / 2)} ${f1(c)} ${f1(x1)} ${f1(c)}`; }
      b += `<path d="${cr}" fill="none" stroke="${O(Lf + .22, C * 1.4, h + 40)}" stroke-width="${f1(2 + i * 1.5)}" opacity=".6"/>`; });
    // ripples on the nearest dune
    let rp = ''; for (let i = 0; i < 26; i++) { const x = r() * W, y = y0 + H * (.2 + r() * .1), w = 30 + r() * 70; rp += `M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-6)} ${f1(w)} 0`; }
    b += `<path d="${rp}" fill="none" stroke="${O(.24, .06 * k, h + 30)}" stroke-width="1.6" opacity=".5"/>`;
  } else if (s.p === 'peak') {
    // a range of sharp peaks: each a triangle lit on its left face, a cap of snow with a ragged lower edge; a nearer dark range; pines
    const peaksAt = (n, base, hmin, hmax, fillL, litL, snowA) => { let out = '';
      const xs = Array.from({ length: n }, (_, i) => W * (i + .2 + r() * .6) / n * 1.1 - W * .05);
      xs.forEach(x => { const hh = H * (hmin + r() * (hmax - hmin)), w = hh * (.9 + r() * .5), top = base - hh, L0 = x - w, R0 = x + w * (.8 + r() * .4);
        out += `<path d="M${f1(L0)} ${f1(base + 2)}L${f1(x)} ${f1(top)}L${f1(R0)} ${f1(base + 2)}Z" fill="${O(fillL, .045 * k, h + 8)}"/>`;
        out += `<path d="M${f1(L0)} ${f1(base + 2)}L${f1(x)} ${f1(top)}L${f1(x + (R0 - x) * .12)} ${f1(base + 2)}Z" fill="${O(litL, .05 * k, h + 20)}"/>`;
        if (snowA) { const f = .3 + r() * .12, ly = top + hh * f; let d = `M${f1(x)} ${f1(top)}L${f1(x + (R0 - x) * f)} ${f1(ly)}`;
          const steps = 6; for (let j = steps; j >= 0; j--) { const xx = x - (x - L0) * f + ((R0 - x) * f + (x - L0) * f) * j / steps, yy = ly + (j % 2 ? hh * .06 : -hh * .01) * (r() * .6 + .7); d += `L${f1(xx)} ${f1(yy)}`; }
          out += `<path d="${d}Z" fill="${O(.82, .03, h + 20)}" opacity="${snowA}"/><path d="M${f1(x)} ${f1(top)}L${f1(x - (x - L0) * f)} ${f1(ly)}L${f1(x + (R0 - x) * .04)} ${f1(ly + hh * .05)}Z" fill="#fff" opacity="${snowA * .5}"/>`; } });
      return out; };
    b += peaksAt(o === 'l' ? 6 : 4, y0 + H * .06, .22, .36, .24, .3, .8);
    b += peaksAt(o === 'l' ? 8 : 5, y0 + H * .16, .1, .2, .16, .2, .45);
    b += `<defs><linearGradient id="${P}gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.2, .04 * k, h + 10)}"/><stop offset="1" stop-color="${O(.13, .03 * k, h)}"/></linearGradient></defs><path d="${ridge(W, H, y0 + H * .17, H * .015, 4, r).d}" fill="url(#${P}gr)"/>`;
    b += pines(W, H, H * .93, o === 'l' ? 30 : 18, H * .15, O(.085, .03 * k, h), r);
  } else if (s.p === 'lake') {
    const hz = y0, far = ridge(W, H, hz - H * .1, H * .07, o === 'l' ? 8 : 5, r, true);
    // the mountains and their mirror in the still lake
    b += `<path d="${far.d}" fill="${O(.25, .055 * k, h + 10)}"/>`;
    b += `<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.24, .075 * k, h + 30)}"/><stop offset="1" stop-color="${O(.12, .045 * k, h)}"/></linearGradient><clipPath id="${P}c"><rect y="${f1(hz)}" width="${W}" height="${f1(H - hz)}"/></clipPath></defs>`;
    b += `<rect y="${f1(hz)}" width="${W}" height="${f1(H - hz)}" fill="url(#${P}w)"/>`;
    b += `<g clip-path="url(#${P}c)"><g transform="translate(0 ${f1(hz * 2)}) scale(1 -1)"><path d="${far.d}" fill="${O(.2, .05 * k, h + 10)}" opacity=".8"/></g></g>`;
    // the stars mirrored: a few glints in the water, a soft shimmer line
    let gl = ''; for (let i = 0; i < 60; i++) gl += `M${f1(r() * W)} ${f1(hz + H * .02 + r() * (H - hz) * .9)}h${f1(2 + r() * 8)}`;
    b += `<path d="${gl}" stroke="${O(.9, .04, h + 40)}" stroke-width="1.8" stroke-linecap="round" opacity=".45"/><path d="M0 ${f1(hz)}H${W}" stroke="${O(.55, .06 * k, h + 30)}" stroke-width="1.5" opacity=".5"/>`;
    // reeds and a small pier at the near shore
    let rd = ''; for (let i = 0; i < (o === 'l' ? 60 : 36); i++) { const x = r() * W * .35 + (i % 2 ? W * .68 : 0), hh = H * (.04 + r() * .06); rd += `M${f1(x)} ${f1(H)}q${f1((r() - .5) * 10)} ${f1(-hh * .6)} ${f1((r() - .5) * 18)} ${f1(-hh)}`; }
    b += `<path d="${rd}" stroke="${sil}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const px = W * .52; b += `<path d="M${f1(px)} ${f1(H * .9)}h${f1(W * .2)}v${f1(H * .015)}h${f1(-W * .2)}Z" fill="${sil}"/>` + [0, 1, 2, 3].map(i => `<rect x="${f1(px + W * .05 * i + W * .01)}" y="${f1(H * .9)}" width="${f1(M * .008)}" height="${f1(H * .1)}" fill="${sil}"/>`).join('');
  } else if (s.p === 'city') {
    // rooftops: blocks of buildings with lit windows, water tanks and an antenna with a red light; the city glows at the bottom
    b += `<rect y="${f1(y0 - H * .2)}" width="${W}" height="${f1(H * .5)}" fill="${O(.55, .1, 60)}" opacity=".07"/>`;
    const row = (base, hmax, col, win, n) => { let d = '', w2 = ''; let x = -20;
      while (x < W + 20) { const bw = W / n * (.6 + r() * .8), bh = hmax * (.35 + r() * .65), top = base - bh;
        d += `M${f1(x)} ${f1(H)}V${f1(top)}h${f1(bw)}V${f1(H)}Z`;
        if (r() < .3) d += `M${f1(x + bw * .2)} ${f1(top)}v${f1(-bh * .08)}h${f1(bw * .3)}v${f1(bh * .08)}Z`;
        if (win) { const cs = Math.max(5, bw / 9); for (let yy = top + cs * 1.2; yy < H - cs; yy += cs * 1.7) for (let xx = x + cs * .8; xx < x + bw - cs; xx += cs * 1.5) if (r() < .2) w2 += `M${f1(xx)} ${f1(yy)}h${f1(cs * .6)}v${f1(cs * .75)}h${f1(-cs * .6)}Z`; }
        x += bw + r() * 8; }
      return `<path d="${d}" fill="${col}"/>` + `<path d="${d}" fill="none" stroke="${O(.3, .06 * k, h + 20)}" stroke-width="1.2" opacity=".55"/>` + (win ? `<path d="${w2}" fill="${O(.85, .11, 78)}" opacity=".7"/>` : ''); };
    b += row(y0, H * .22, O(.17, .05 * k, h + 10), true, o === 'l' ? 14 : 8);
    // the near roof: a flat roof with a tank and the antenna
    const ry = H * .9, tx = W * (o === 'l' ? .2 : .16), R = M * .06;
    b += `<path d="M0 ${f1(H)}V${f1(ry)}H${W}V${f1(H)}Z" fill="${sil}"/><path d="M0 ${f1(ry)}H${W}" stroke="${rim}" stroke-width="2" opacity=".5"/>`
      + `<path d="M${f1(tx)} ${f1(ry)}v${f1(-R * .9)}l${f1(R * .1)} 0v${f1(-R * .9)}h${f1(R * 1.2)}v${f1(R * .9)}h${f1(R * .1)}v${f1(R * .9)}Z" fill="${sil}"/><path d="M${f1(tx + R * .1)} ${f1(ry - R * 1.8)}l${f1(R * .6)} ${f1(-R * .35)}l${f1(R * .6)} ${f1(R * .35)}Z" fill="${sil}"/>`
      + `<path d="M${f1(W * .78)} ${f1(ry)}V${f1(ry - R * 3.4)}" stroke="${sil}" stroke-width="${f1(R * .08)}"/><path d="M${f1(W * .78 - R * .4)} ${f1(ry - R * 2.4)}h${f1(R * .8)}M${f1(W * .78 - R * .28)} ${f1(ry - R * 2.9)}h${f1(R * .56)}" stroke="${sil}" stroke-width="${f1(R * .05)}"/>`
      + `<circle cx="${f1(W * .78)}" cy="${f1(ry - R * 3.45)}" r="${f1(R * .09)}" fill="#ff6a5a"/><defs>${glowG(P + 'rg', '#ff6a5a', .55)}</defs><circle cx="${f1(W * .78)}" cy="${f1(ry - R * 3.45)}" r="${f1(R * .5)}" fill="url(#${P}rg)"/>`;
  } else if (s.p === 'moon') {
    // the Earth in the black sky, and the grey ground of the Moon with craters, lit from the side
    const ex = W * (o === 'l' ? .7 : .66), ey = H * (o === 'l' ? .28 : .24), eR = M * .085;
    b += `<defs><radialGradient id="${P}e" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="${O(.72, .11, 230)}"/><stop offset=".7" stop-color="${O(.5, .12, 245)}"/><stop offset="1" stop-color="${O(.32, .1, 255)}"/></radialGradient><clipPath id="${P}ec"><circle cx="${f1(ex)}" cy="${f1(ey)}" r="${f1(eR)}"/></clipPath>`
      + `<linearGradient id="${P}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${O(.5, .015 * k, h)}"/><stop offset="1" stop-color="${O(.26, .015 * k, h)}"/></linearGradient></defs>`;
    b += `<defs>${glowG(P + 'eg', O(.72, .1, 235), .4)}</defs><circle cx="${f1(ex)}" cy="${f1(ey)}" r="${f1(eR * 2)}" fill="url(#${P}eg)"/><circle cx="${f1(ex)}" cy="${f1(ey)}" r="${f1(eR)}" fill="url(#${P}e)"/>`
      + `<g clip-path="url(#${P}ec)"><path d="M${f1(ex - eR * .7)} ${f1(ey - eR * .3)}c${f1(eR * .3)} ${f1(-eR * .3)} ${f1(eR * .5)} ${f1(eR * .1)} ${f1(eR * .4)} ${f1(eR * .4)}s${f1(-eR * .4)} ${f1(eR * .3)} ${f1(-eR * .2)} ${f1(eR * .6)}c${f1(-eR * .3)} 0 ${f1(-eR * .5)} ${f1(-eR * .6)} ${f1(-eR * .2)} ${f1(-eR * 1)}Z" fill="${O(.62, .1, 140)}" opacity=".8"/>`
      + `<path d="M${f1(ex - eR)} ${f1(ey - eR * .5)}q${f1(eR)} ${f1(-eR * .3)} ${f1(eR * 2)} ${f1(eR * .1)}M${f1(ex - eR)} ${f1(ey + eR * .2)}q${f1(eR)} ${f1(-eR * .2)} ${f1(eR * 2)} ${f1(eR * .2)}" stroke="#fff" stroke-width="${f1(eR * .12)}" opacity=".3" fill="none" stroke-linecap="round"/>`
      + `<circle cx="${f1(ex + eR * .55)}" cy="${f1(ey + eR * .45)}" r="${f1(eR * 1.05)}" fill="${O(.08, .03, 260)}" opacity=".72"/></g>`;
    const gy = H * .7; b += `<path d="M0 ${f1(H)}V${f1(gy + H * .04)}Q${f1(W * .5)} ${f1(gy - H * .05)} ${W} ${f1(gy + H * .03)}V${f1(H)}Z" fill="url(#${P}g)"/>`;
    let cr = ''; for (let i = 0; i < (o === 'l' ? 26 : 18); i++) { const x = r() * W, y = gy + H * .03 + Math.pow(r(), .8) * (H - gy - H * .03), sc = .3 + (y - gy) / (H - gy), rx = M * (.012 + r() * .04) * sc, ry = rx * .32;
      cr += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${O(.24, .015 * k, h)}"/><path d="M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 0 0 ${f1(rx * 2)} 0" fill="none" stroke="${O(.62, .015, h)}" stroke-width="${f1(Math.max(1, ry * .25))}" opacity=".7"/>`; }
    b += cr;
  } else if (s.p === 'orbit') {
    // a planet's curve across the bottom with its thin glowing air, clouds in bands, the lights of its night side and the sun rising at the limb
    const R = Math.max(W, H) * 1.25, cx = W * .5, cy = H * .78 + R, limbY = cy - R;
    b += `<defs><radialGradient id="${P}p" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" gradientUnits="userSpaceOnUse"><stop offset=".9" stop-color="${O(.14, .05 * k, h)}"/><stop offset=".985" stop-color="${O(.3, .09 * k, h + 10)}"/><stop offset="1" stop-color="${O(.5, .1 * k, h + 15)}"/></radialGradient>`
      + `<radialGradient id="${P}a" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.03)}" gradientUnits="userSpaceOnUse"><stop offset=".965" stop-color="${O(.7, .14, h + 10)}" stop-opacity="0"/><stop offset=".972" stop-color="${O(.75, .13, h + 10)}" stop-opacity=".7"/><stop offset="1" stop-color="${O(.6, .12, h + 20)}" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${P}f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".2" stop-color="${O(.92, .08, 80)}" stop-opacity=".55"/><stop offset="1" stop-color="${O(.9, .1, 70)}" stop-opacity="0"/></radialGradient>`
      + `<clipPath id="${P}pc"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}"/></clipPath></defs>`;
    b += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.03)}" fill="url(#${P}a)"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="url(#${P}p)"/>`;
    // cloud bands: short arcs that follow the planet's curve
    let cl = '', lt = ''; for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (r() - .5) * .9, rr = R * (.905 + r() * .09), dw = (.02 + r() * .06), a0 = a - dw, a1 = a + dw;
      cl += `M${f1(cx + Math.cos(a0) * rr)} ${f1(cy + Math.sin(a0) * rr)}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(cx + Math.cos(a1) * rr)} ${f1(cy + Math.sin(a1) * rr)}`; }
    for (let i = 0; i < 120; i++) { const a = -Math.PI / 2 + (r() - .5) * .75, rr = R * (.92 + r() * .07), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (x > W * .55) continue; lt += `M${f1(x)} ${f1(y)}h.1`; }
    b += `<g clip-path="url(#${P}pc)"><path d="${cl}" stroke="${O(.6, .06 * k, h + 20)}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".1"/><path d="${lt}" stroke="${O(.86, .12, 75)}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>`;
    const fx = W * (o === 'l' ? .82 : .78), fy = limbY + (Math.pow(fx - cx, 2)) / (2 * R) + 2;
    b += `<ellipse cx="${f1(fx)}" cy="${f1(fy)}" rx="${f1(W * .28)}" ry="${f1(H * .02)}" fill="url(#${P}f)" opacity=".8"/><circle cx="${f1(fx)}" cy="${f1(fy)}" r="${f1(M * .09)}" fill="url(#${P}f)"/>`;
  } else if (s.p === 'rings') {
    // a ringed planet: banded globe, its rings (the back half behind it, the front half across it), two small moons
    const px = W * (o === 'l' ? .7 : .58), py = H * (o === 'l' ? .38 : .3), pR = M * (o === 'l' ? .17 : .2), tilt = -16;
    b += `<defs><linearGradient id="${P}b" x1="0" y1="0" x2="0" y2="1">${[0, .12, .25, .4, .52, .66, .8, 1].map((st, i) => `<stop offset="${st}" stop-color="${O(.55 + (i % 2) * .08 - st * .12, .07 * k, h + (i % 3) * 10)}"/>`).join('')}</linearGradient>`
      + `<radialGradient id="${P}sh" cx=".3" cy=".3" r=".9"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></radialGradient><clipPath id="${P}front"><rect x="${f1(px - pR * 3)}" y="${f1(py)}" width="${f1(pR * 6)}" height="${f1(pR * 3)}"/></clipPath></defs>`;
    const ringE = (sc, col, wd, op) => `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(pR * sc)}" ry="${f1(pR * sc * .28)}" fill="none" stroke="${col}" stroke-width="${f1(wd)}" opacity="${op}"/>`;
    const rings = [[1.5, O(.72, .07 * k, h + 30), pR * .1, .75], [1.68, O(.62, .06 * k, h + 15), pR * .14, .6], [1.9, O(.78, .05 * k, h + 35), pR * .06, .5], [2.05, O(.58, .05 * k, h), pR * .1, .35]];
    const ringsSvg = rings.map(a => ringE(...a)).join('');
    b += `<g transform="rotate(${tilt} ${f1(px)} ${f1(py)})">${ringsSvg}<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pR)}" fill="url(#${P}b)"/><circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pR)}" fill="url(#${P}sh)"/><g clip-path="url(#${P}front)">${ringsSvg}</g></g>`;
    b += `<circle cx="${f1(px - pR * 2.6)}" cy="${f1(py + pR * 1.3)}" r="${f1(pR * .1)}" fill="${O(.75, .02, h)}"/><circle cx="${f1(px + pR * 2.2)}" cy="${f1(py - pR * 1.4)}" r="${f1(pR * .06)}" fill="${O(.7, .04, h + 40)}"/>`;
  } else if (s.p === 'nebula') {
    // glowing clouds in three hues round the skin's, dark lanes of dust, a few bright young stars with spikes
    let cl = `<defs>`; const hs = [h, h + 40, h - 45, h + 15];
    hs.forEach((hh, i) => { cl += `<radialGradient id="${P}n${i}"><stop offset="0" stop-color="${O(.72, .14 * k, hh)}" stop-opacity=".5"/><stop offset=".45" stop-color="${O(.55, .13 * k, hh)}" stop-opacity=".22"/><stop offset="1" stop-color="${O(.4, .1, hh)}" stop-opacity="0"/></radialGradient>`; });
    cl += `<radialGradient id="${P}d"><stop offset="0" stop-color="${O(.08, .03, h)}" stop-opacity=".8"/><stop offset="1" stop-color="${O(.08, .03, h)}" stop-opacity="0"/></radialGradient></defs>`;
    b += cl;
    const ncx = W * (o === 'l' ? .6 : .5), ncy = H * (o === 'l' ? .45 : .42);
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.pow(r(), .7) * M * .45, x = ncx + Math.cos(a) * d * 1.4, y = ncy + Math.sin(a) * d, rx = M * (.12 + r() * .22), ry = rx * (.5 + r() * .5);
      b += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#${P}n${i % 4})" transform="rotate(${Math.round(r() * 180)} ${f1(x)} ${f1(y)})"/>`; }
    for (let i = 0; i < 9; i++) { const x = ncx + (r() - .5) * M * .9, y = ncy + (r() - .5) * M * .5, rx = M * (.07 + r() * .1); b += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(rx * .6)}" fill="url(#${P}d)" opacity=".45" transform="rotate(${Math.round(-30 + r() * 60)} ${f1(x)} ${f1(y)})"/>`; }
    for (let i = 0; i < 6; i++) { const x = ncx + (r() - .5) * M * 1.1, y = ncy + (r() - .5) * M * .6, s2 = M * (.02 + r() * .025);
      b += `<path d="M${f1(x - s2)} ${f1(y)}H${f1(x + s2)}M${f1(x)} ${f1(y - s2)}V${f1(y + s2)}" stroke="#fff" stroke-width="1.4" opacity=".55"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s2 * .45)}" fill="${O(.9, .06, h + 60)}" opacity=".25"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.2" fill="#fff"/>`; }
  } else if (s.p === 'galaxy') {
    // a spiral galaxy seen at a slant: two arms of stars and pink knots round a warm core, dust along the arms
    const gx = W * (o === 'l' ? .62 : .5), gy = H * (o === 'l' ? .44 : .4), gR = M * (o === 'l' ? .38 : .42);
    b += `<defs><radialGradient id="${P}c"><stop offset="0" stop-color="#fff8e6" stop-opacity=".95"/><stop offset=".15" stop-color="${O(.88, .08, 75)}" stop-opacity=".7"/><stop offset=".5" stop-color="${O(.6, .08, h)}" stop-opacity=".18"/><stop offset="1" stop-color="${O(.5, .06, h)}" stop-opacity="0"/></radialGradient></defs>`;
    let arm = '', knot = '', dust = '', glow = '';
    for (let a2 = 0; a2 < 2; a2++) for (let i = 0; i < 520; i++) { const tt = r() * 3.6, rr = gR * (.08 + tt / 3.6 * .92), th = a2 * Math.PI + tt * 1.55 + (r() - .5) * .5 * (1 - tt / 5), sp = (r() - .5) * gR * .1 * (1 + tt * .3);
      const x = Math.cos(th) * rr + sp, y = Math.sin(th) * rr + sp * .5; arm += `M${f1(x)} ${f1(y)}h.1`;
      if (i % 2 === 0) glow += `M${f1(x)} ${f1(y)}h.1`;
      if (r() < .025) knot += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.5 + r() * 2)}"/>`;
      if (r() < .05) dust += `M${f1(x * .95)} ${f1(y * .95)}h.1`; }
    let halo = ''; for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.pow(r(), 2) * gR * .45; halo += `M${f1(Math.cos(a) * d)} ${f1(Math.sin(a) * d)}h.1`; }
    b += `<g transform="translate(${f1(gx)} ${f1(gy)}) rotate(-24) scale(1 .44)"><circle r="${f1(gR * 1.05)}" fill="url(#${P}c)" opacity=".45"/><path d="${glow}" stroke="${O(.75, .1 * k, h + 10)}" stroke-width="${f1(gR * .055)}" stroke-linecap="round" opacity=".06"/><path d="${arm}" stroke="${O(.9, .05 * k, h + 20)}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><path d="${halo}" stroke="${O(.95, .05, 80)}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><path d="${dust}" stroke="${O(.14, .04, h)}" stroke-width="${f1(gR * .03)}" stroke-linecap="round" opacity=".18"/><g fill="${O(.78, .12, h + 50)}" opacity=".75">${knot}</g><circle r="${f1(gR * .32)}" fill="url(#${P}c)"/></g>`;
  } else if (s.p === 'horizon') {
    // the black hole itself is drawn over the picture (bhSvg) so that its moving parts sit on it; here, a faint lensed glow round it
    const [bx, by, bR] = bhAt(W, H, o);
    b += `<defs>${glowG(P + 'bg', O(.6, .12, h), .3)}</defs><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(bR * 5)}" fill="url(#${P}bg)"/>`;
  }
  return b;
}
// the black hole's place in the picture (and on the screen, for the HTML layer): x, y, radius of its shadow
function bhAt(W, H, o) { const M = Math.min(W, H); return o === 'l' ? [W * .84, H * .3, M * .085] : [W * .62, H * .2, M * .11]; }
// the black hole (UR): its shadow, the thin photon ring, the hot disk seen nearly edge-on (the far side lifted over the top by the bend
// of light), the near side brighter on the left (it comes towards us)
function bhSvg(id, sz, P) {
  const s = SK[id], h = s.hue, c = sz / 2, R = sz * .17;
  const hot = O(.97, .05, h + 30), mid = O(.76, .17, h), deep = O(.5, .17, h - 12);
  const ell = (rx, ry) => `M${f1(c - rx)} ${f1(c)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
  const disk = ell(R * 2.9, R * .56) + ell(R * 1.12, R * .19);
  let b = `<defs><radialGradient id="${P}dr" cx="${f1(c)}" cy="${f1(c)}" r="${f1(R * 2.9)}" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${f1(c)}) scale(1 .193) translate(0 ${f1(-c)})"><stop offset=".38" stop-color="${hot}"/><stop offset=".5" stop-color="${mid}" stop-opacity=".95"/><stop offset=".75" stop-color="${deep}" stop-opacity=".5"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${P}dp" x1="0" y1="0" x2="1" y2="0"><stop offset=".12" stop-color="${mid}" stop-opacity="0"/><stop offset=".3" stop-color="${hot}" stop-opacity=".3"/><stop offset=".45" stop-color="${hot}" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>`
    + `<radialGradient id="${P}rd" cx=".5" cy=".5" r=".5"><stop offset=".47" stop-color="${hot}" stop-opacity="0"/><stop offset=".51" stop-color="${hot}" stop-opacity=".95"/><stop offset=".6" stop-color="${mid}" stop-opacity=".6"/><stop offset=".82" stop-color="${deep}" stop-opacity=".15"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${P}arc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${hot}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`
    + `<radialGradient id="${P}gl"><stop offset=".3" stop-color="${mid}" stop-opacity=".22"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>`
    + `<clipPath id="${P}bot"><rect x="0" y="${f1(c)}" width="${sz}" height="${f1(c)}"/></clipPath><clipPath id="${P}topc"><rect x="0" y="0" width="${sz}" height="${f1(c)}"/></clipPath></defs>`;
  b += `<circle cx="${f1(c)}" cy="${f1(c)}" r="${f1(R * 3.2)}" fill="url(#${P}gl)"/>`;
  // the light bent round the shadow: a glowing ring, and the far side of the disk lifted into a thick arc over the top (thinner under it)
  b += `<ellipse cx="${f1(c)}" cy="${f1(c)}" rx="${f1(R * 2.05)}" ry="${f1(R * 1.95)}" fill="url(#${P}rd)"/>`;
  b += `<path d="M${f1(c - R * 1.32)} ${f1(c + R * .05)}A${f1(R * 1.32)} ${f1(R * 1.3)} 0 0 1 ${f1(c + R * 1.32)} ${f1(c + R * .05)}" fill="none" stroke="url(#${P}arc)" stroke-width="${f1(R * .28)}" opacity=".85" stroke-linecap="round"/>`
    + `<path d="M${f1(c - R * 1.15)} ${f1(c + R * .1)}A${f1(R * 1.15)} ${f1(R * 1.1)} 0 0 0 ${f1(c + R * 1.15)} ${f1(c + R * .1)}" fill="none" stroke="url(#${P}arc)" stroke-width="${f1(R * .08)}" opacity=".6"/>`;
  // the flat disk behind (its far half hides behind the shadow)
  b += `<g clip-path="url(#${P}topc)"><path d="${disk}" fill="url(#${P}dr)" fill-rule="evenodd"/><path d="${disk}" fill="url(#${P}dp)" fill-rule="evenodd"/></g>`;
  b += `<circle cx="${f1(c)}" cy="${f1(c)}" r="${f1(R * 1.035)}" fill="none" stroke="${hot}" stroke-width="${f1(R * .03)}"/><circle cx="${f1(c)}" cy="${f1(c)}" r="${f1(R)}" fill="#030207"/>`;
  // its near half, in front of the shadow, brighter on the side that comes towards us
  b += `<g clip-path="url(#${P}bot)"><path d="${disk}" fill="url(#${P}dr)" fill-rule="evenodd"/><path d="${disk}" fill="url(#${P}dp)" fill-rule="evenodd"/></g>`;
  return b;
}
function sceneSvg(id, o, P) {
  const s = SK[id]; if (!s) return '';
  const [W, H] = DIM[o], r = rng(id + o); P = P || ('b' + (++uid) + '_');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${sky(W, H, s, r, o, P)}${land(W, H, s, r, o, P)}</svg>`;
}
const cache = {};
const url = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
function artUrl(id, o) { const k = id + '|' + o; if (!cache[k]) cache[k] = url(sceneSvg(id, o, 'a_')); return cache[k]; }

// a thumbnail: the scene, and a corner of the board (the brass ring of lamps, the chart, one black hole, a ray that bends)
const thumbs = {};
const TOUR = { sky0: '#2b3160', sky1: '#463a6b', line: '#8e93c8', ring: '#c9a86a', ring2: '#7d6236', glass: '#262a4c', beam: '#ffdf9a', hole: '#ffcf86' };
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  const s = SK[id]; if (!s) return '';
  const S = scene(id) || TOUR, [W, H] = [320, 200], P = 't' + id.replace(/[^a-z0-9]/gi, '') + '_';
  let b = `<g transform="scale(${W / 1600} ${H / 1000})">${sceneSvg(id, 'l', P).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`;
  if (s.p === 'horizon') { const sz = 150; b += `<g transform="translate(${f1(222 - sz / 2)} ${f1(70 - sz / 2)})">${bhSvg(id, sz, P + 'h')}</g>`; }
  // the moving skins: a still of what moves (an aurora, shooting stars, the comet, a satellite's track, twinkles, the pulsar's beams)
  { const r = rng(id + 'th'), h = s.hue; let f = '';
    if (s.fx === 'aurora') [0, 1, 2].forEach(i => { const c = O(.8, .16, h + [0, 30, -40][i]), y = 58 - i * 12, x0 = 40 + i * 50;
      f += `<defs><linearGradient id="${P}au${i}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".65"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="M${x0} ${y}C${x0 + 40} ${y - 14} ${x0 + 70} ${y + 12} ${x0 + 120} ${y - 4}S${x0 + 190} ${y - 10} ${x0 + 230} ${y + 2}V${y - 44}C${x0 + 190} ${y - 54} ${x0 + 160} ${y - 40} ${x0 + 120} ${y - 48}S${x0 + 40} ${y - 56} ${x0} ${y - 40}Z" fill="url(#${P}au${i})"/>`; });
    if (s.fx === 'meteors') [[250, 20], [200, 50], [300, 60]].forEach(([x, y], i) => { f += `<path d="M${x} ${y}l${-38 + i * 6} ${24 - i * 4}" stroke="#fff" stroke-width="${1.8 - i * .4}" stroke-linecap="round" opacity="${.9 - i * .25}"/>`; });
    if (s.fx === 'comet') f += `<defs><linearGradient id="${P}cm" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfe9ff" stop-opacity="0"/></linearGradient></defs><path d="M200 46L292 26L292 34Z" fill="url(#${P}cm)" opacity=".7"/><circle cx="200" cy="46" r="3.4" fill="#fff"/><circle cx="200" cy="46" r="9" fill="#cfe9ff" opacity=".25"/>`;
    if (s.fx === 'sats') f += `<path d="M140 40L300 62" stroke="#fff" stroke-width="1" stroke-dasharray="2 5" opacity=".5"/><circle cx="240" cy="54" r="2.4" fill="#fff"/>`;
    if (s.fx === 'twinkle') for (let i = 0; i < 6; i++) { const x = 120 + r() * 190, y = 10 + r() * 90, z = 4 + r() * 4; f += `<path d="M${f1(x - z)} ${f1(y)}H${f1(x + z)}M${f1(x)} ${f1(y - z)}V${f1(y + z)}" stroke="#fff" stroke-width="1.1" opacity=".8"/>`; }
    if (s.fx === 'pulsar') f += `<path d="M192 90L150 -10M192 90L234 190" stroke="${O(.9, .1, h + 20)}" stroke-width="3" opacity=".55"/><circle cx="192" cy="90" r="5" fill="#fff"/><circle cx="192" cy="90" r="14" fill="${O(.9, .1, h + 20)}" opacity=".3"/>`;
    b += f; }
  // the board's corner, bottom-left
  const cw = 18, n = 4, x0 = 74, y0 = 200 - 12 - cw * (n + .62);   // (inside the middle square too: the gacha's cards show that)
  let bd = `<rect x="${x0 - cw * .62}" y="${y0 - cw * .62}" width="${cw * (n + 1.24)}" height="${cw * (n + 1.24)}" rx="10" fill="${S.ring2}" opacity=".9"/><rect x="${x0 - cw * .5}" y="${y0 - cw * .5}" width="${cw * (n + 1)}" height="${cw * (n + 1)}" rx="8" fill="none" stroke="${S.ring}" stroke-width="2"/>`;
  bd += `<rect x="${x0 + cw * .5}" y="${y0 + cw * .5}" width="${cw * n}" height="${cw * n}" rx="5" fill="${S.sky0}"/>`;
  let gr = ''; for (let i = 1; i < n; i++) gr += `M${x0 + cw * (.5 + i)} ${y0 + cw * .5}v${cw * n}M${x0 + cw * .5} ${y0 + cw * (.5 + i)}h${cw * n}`;
  bd += `<path d="${gr}" stroke="${S.line}" stroke-width="1" opacity=".35"/>`;
  for (let i = 0; i < n; i++) { bd += `<circle cx="${x0 + cw * (1 + i)}" cy="${y0}" r="${cw * .3}" fill="${S.glass}" stroke="${S.ring}" stroke-width="1.8"/>`; bd += `<circle cx="${x0}" cy="${y0 + cw * (1 + i)}" r="${cw * .3}" fill="${S.glass}" stroke="${S.ring}" stroke-width="1.8"/>`; }
  // a ray from the left lamp of row 2 that bends up at the hole's corner and leaves by the top lamp of column 2
  const hx = x0 + cw * 3, hy = y0 + cw * 3.0, ly = y0 + cw * 2, tx = x0 + cw * 2;
  bd += `<path d="M${x0} ${ly}H${tx}V${y0}" fill="none" stroke="${S.beam}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x0}" cy="${ly}" r="${cw * .3}" fill="${S.beam}"/><circle cx="${tx}" cy="${y0}" r="${cw * .3}" fill="${S.beam}"/>`;
  bd += `<circle cx="${hx}" cy="${hy}" r="${cw * .44}" fill="${S.hole}" opacity=".18"/><circle cx="${hx}" cy="${hy}" r="${cw * .3}" fill="none" stroke="${S.hole}" stroke-width="2.4"/><circle cx="${hx}" cy="${hy}" r="${cw * .22}" fill="#040308"/>`;
  b += `<g>${bd}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${b}</svg>`;
  return (thumbs[id] = 'data:image/svg+xml,' + encodeURIComponent(svg));
}

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
function fxHtml(id, o) {
  const s = SK[id]; if (!s || !s.fx) return '';
  const r = rng(id + 'fx'), pc = n => (n * 100).toFixed(1) + '%', h = s.hue;
  const tw = n => Array.from({ length: n }, () => `<i class="bfx tw" style="left:${pc(r())};top:${pc(r() * .7)};--d:${(2.4 + r() * 3).toFixed(1)}s;--w:${(-r() * 5).toFixed(1)}s;--s:${(.6 + r() * .9).toFixed(2)}"></i>`).join('');
  if (s.fx === 'twinkle') return tw(26);
  if (s.fx === 'meteors') return Array.from({ length: 5 }, (_, i) => `<i class="bfx met" style="left:${pc(.15 + r() * .85)};top:${pc(r() * .35)};--d:${(7 + r() * 6).toFixed(1)}s;--w:${(-i * 2.6 - r() * 2).toFixed(1)}s"></i>`).join('') + tw(10);
  if (s.fx === 'aurora') return [0, 1, 2].map(i => `<i class="bfx aur" style="left:${pc(-.2 + i * .32)};top:${pc(.02 + i * .06)};--c:${O(.78, .16, h + [0, 30, -40][i])};--d:${(9 + i * 3).toFixed(1)}s;--w:${(-i * 4).toFixed(1)}s"></i>`).join('') + tw(8);
  if (s.fx === 'comet') return `<i class="bfx com" style="--d:70s;--w:-${(r() * 60).toFixed(0)}s"><b></b></i>` + tw(12);
  if (s.fx === 'sats') return Array.from({ length: 3 }, (_, i) => `<i class="bfx sat" style="top:${pc(.08 + i * .14 + r() * .05)};--d:${(26 + r() * 18).toFixed(0)}s;--w:${(-r() * 30).toFixed(0)}s;--y:${Math.round((r() - .5) * 120)}px"></i>`).join('') + tw(10);
  if (s.fx === 'pulsar') { const x = o === 'l' ? .6 : .5, y = o === 'l' ? .45 : .42; return `<i class="bfx pul" style="left:${pc(x)};top:${pc(y)};--c:${O(.9, .1, h + 20)}"><b></b><b></b><em></em></i>` + tw(12); }
  if (s.fx === 'disk') return tw(10);
  return '';
}
// the black hole of the UR skins, over the picture, where bhAt puts it (as the picture is laid out: cover, from the bottom)
function bhHtml(id, o) {
  const [W, H] = DIM[o], [bx, by, bR] = bhAt(W, H, o), sz = bR / .17;
  const vw = innerWidth, vh = innerHeight, k = Math.max(vw / W, vh / H), ox = (vw - W * k) / 2, oy = vh - H * k;
  const x = ox + bx * k, y = oy + by * k, S = sz * k, h = SK[id].hue;
  const motes = Array.from({ length: 14 }, (_, i) => `<b style="--a:${(i * 360 / 14 + (i % 3) * 9).toFixed(0)}deg;--r:${(S * (.3 + (i % 4) * .05)).toFixed(0)}px;--d:${(5 + (i % 5) * 1.3).toFixed(1)}s"></b>`).join('');
  return `<div class="bh-hole" style="left:${(x - S / 2).toFixed(0)}px;top:${(y - S / 2).toFixed(0)}px;width:${S.toFixed(0)}px;height:${S.toFixed(0)}px"><div class="bh-orb" style="--c:${O(.92, .1, h + 25)}">${motes}</div><svg viewBox="0 0 ${f1(sz)} ${f1(sz)}" width="100%" height="100%">${bhSvg(id, sz, 'L_')}</svg><div class="bh-orb front" style="--c:${O(.95, .08, h + 30)}">${motes}</div></div>`;
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .bsk-art{position:absolute;inset:0;background-size:cover;background-position:center bottom;background-repeat:no-repeat}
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
.bgscene .bh-hole{position:absolute}
.bgscene .bh-hole svg{position:absolute;inset:0;fill:#000;stroke:none;width:100%;height:100%}
.bh-orb{position:absolute;inset:0;transform:scaleY(.17);z-index:0}
.bh-orb.front{z-index:2;clip-path:inset(50% 0 0 0)}
.bh-orb b{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--c);box-shadow:0 0 8px 2px var(--c);animation:bskOrb var(--d) linear infinite;--o:rotate(var(--a)) translateX(var(--r))}
@keyframes bskOrb{from{transform:rotate(var(--a)) translateX(var(--r)) rotate(calc(var(--a) * -1))}to{transform:rotate(calc(var(--a) + 360deg)) translateX(var(--r)) rotate(calc(var(--a) * -1 - 360deg))}}`;
  document.head.appendChild(st);
}
// the skin's scene in el (the page's fixed background)
function layer(el, id) {
  if (!el) return;
  const I = info(id); if (!I) { el.innerHTML = ''; el.dataset.bsk = ''; return; }
  style();
  const o = innerWidth >= innerHeight ? 'l' : 'p', hz = SK[id].p === 'horizon', key = id + '|' + o + (hz ? '|' + innerWidth + 'x' + innerHeight : '');
  if (el.dataset.bsk === key) return;
  el.dataset.bsk = key;
  el.innerHTML = `<i class="bsk-art" style='background-image:${artUrl(id, o)}'></i>${hz ? bhHtml(id, o) : ''}${fxHtml(id, o)}`;
}

// ---------------------------------------------------------- the picker, the book, trying on (the same UI as ひとふでライン's)
const ORDER = ['N', 'UR', 'SSR', 'SR', 'R'];
const sorted = own => list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || ORDER.indexOf(rarity(a)) - ORDER.indexOf(rarity(b)) || list.indexOf(a) - list.indexOf(b));
const rarTag = (id, lg) => rarity(id) === 'N' ? `<span class="hsk-st">${esc(t('start', lg))}</span>` : `<span class="rar ${rarity(id)}">${rarity(id)}</span>`;
function gridHtml(ctx, attr) {
  const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
  return `<div class="hsk-grid">${sorted(own).map(id => `<button type="button" class="hsk-pick${own[id] ? '' : ' lock'}${id === cur ? ' on' : ''}" ${attr}="${id}" ${own[id] ? '' : 'disabled'}${id === 'tour' ? ` title="${esc(t('tour', lg))}"` : ''}><img src="${own[id] ? thumb(id) : ''}" alt="" loading="lazy" decoding="async"${own[id] ? '' : ' hidden'}>${own[id] ? '' : '<span class="hsk-lk"></span>'}<span class="hsk-nm">${rarTag(id, lg)}${info(id).moving && own[id] ? `<em>${esc(t('moving', lg))}</em>` : ''}<b>${own[id] ? esc(name(id, lg)) : '？？？'}</b></span></button>`).join('')}</div>`;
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

window.BHSkins = { list, starters: STARTERS.slice(), info, scene, name, rarity, thumb, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, sceneSvg };
})();
