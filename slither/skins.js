/* ひとふでライン — its own skins (2026-12-02 ユーザー「ひとふで→スキン機能が活きてないので、現状のスキンは非対応にして（他のゲームはそのまま）
   こちら専用のスキンを用意しましょう（同じくガチャ形式で、初期スキンを数種類用意）」「数は同程度用意」).
   The shared skins (shared/skins: felt pictures for the home only) are not used here any more; the other games keep them.
   A skin here is a neon world: the hue of the whole app (pages, buttons, the glass round the board) and a line-art scene drawn in
   neon behind the home, the level map and the board. 104 skins: 4 starters (everyone has them: the colour only, no scene) and 100 in
   the gacha, 25 motifs × 4 colours — R 10 patterns, SR 9 scenes, SSR 4 scenes that move, UR 2 scenes that move more.
   Everything is drawn in code: an SVG made once per skin and orientation (a data: URL in a CSS background — one picture, no files),
   the moving parts as a few HTML elements animated by transform / opacity only. Spec: claude/hitofude-spec.md「専用スキン」.
   API (meta.js): HitoSkins.list / starters / info(id) / name(id, lang) / rarity(id) / thumb(id) / pool(r) / layer(el, id)
     / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
   ctx = { lang, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// the motifs: [rarity, names in the 14 languages]
const M = {
  lite: ['N', ['明るい紙', 'Light paper', '明亮纸', '明亮紙', '밝은 종이', 'Papel claro', 'Papier clair', 'Papel claro', 'Helles Papier', 'Светлая бумага', 'Açık kâğıt', 'Kertas terang', 'हल्का कागज़', 'ورق فاتح']],
  base: ['N', ['ベーシック', 'Basic', '基本', '基本', '베이직', 'Básico', 'Basique', 'Básico', 'Basis', 'Базовый', 'Temel', 'Dasar', 'बेसिक', 'أساسي']],
  paper: ['R', ['方眼ノート', 'Graph paper', '方格纸', '方格紙', '모눈 노트', 'Papel cuadriculado', 'Papier quadrillé', 'Papel quadriculado', 'Karopapier', 'Тетрадь в клетку', 'Kareli kâğıt', 'Kertas berpetak', 'ग्राफ़ पेपर', 'ورق مربعات']],
  seigaiha: ['R', ['青海波', 'Seigaiha waves', '青海波', '青海波', '세이가이하', 'Olas seigaiha', 'Vagues seigaiha', 'Ondas seigaiha', 'Seigaiha-Wellen', 'Волны сэйгайха', 'Seigaiha dalgaları', 'Ombak seigaiha', 'सेगाइहा लहरें', 'أمواج سيغايها']],
  shippo: ['R', ['七宝', 'Shippō rings', '七宝纹', '七寶紋', '칠보', 'Anillos shippō', 'Anneaux shippō', 'Anéis shippō', 'Shippō-Ringe', 'Кольца сиппо', 'Shippō halkaları', 'Cincin shippō', 'शिप्पो छल्ले', 'حلقات شيبّو']],
  asanoha: ['R', ['麻の葉', 'Hemp leaf', '麻叶纹', '麻葉紋', '삼잎', 'Hoja de cáñamo', 'Feuille de chanvre', 'Folha de cânhamo', 'Hanfblatt', 'Лист конопли', 'Kenevir yaprağı', 'Daun rami', 'भांग पत्ती', 'ورقة القنب']],
  ichimatsu: ['R', ['市松', 'Checkers', '市松格', '市松格', '체크무늬', 'Ajedrezado', 'Damier', 'Xadrez', 'Schachbrett', 'Шахматка', 'Dama deseni', 'Papan catur', 'चौखाने', 'رقعة'] ],
  kagome: ['R', ['籠目', 'Kagome weave', '笼目', '籠目', '가고메', 'Trenzado kagome', 'Tressage kagome', 'Trançado kagome', 'Kagome-Geflecht', 'Плетение кагомэ', 'Kagome örgüsü', 'Anyaman kagome', 'कागोमे बुनाई', 'نسيج كاغومي']],
  contour: ['R', ['等高線', 'Contours', '等高线', '等高線', '등고선', 'Curvas de nivel', 'Courbes de niveau', 'Curvas de nível', 'Höhenlinien', 'Горизонтали', 'Eş yükselti', 'Garis kontur', 'समोच्च रेखाएँ', 'خطوط كنتور']],
  lattice: ['R', ['数字の点描', 'Number dots', '数字点阵', '數字點陣', '숫자 점묘', 'Puntos y números', 'Points et chiffres', 'Pontos e números', 'Punkte und Zahlen', 'Точки и числа', 'Nokta ve sayılar', 'Titik dan angka', 'बिंदु और अंक', 'نقاط وأرقام']],
  links: ['R', ['くさりの輪', 'Chain links', '锁链环', '鎖鏈環', '사슬 고리', 'Eslabones', 'Maillons', 'Elos', 'Kettenglieder', 'Звенья', 'Zincir halkaları', 'Mata rantai', 'ज़ंजीर की कड़ियाँ', 'حلقات سلسلة']],
  stones: ['R', ['石だたみ', 'Cobblestones', '石板路', '石板路', '돌길', 'Adoquines', 'Pavés', 'Paralelepípedos', 'Kopfsteinpflaster', 'Брусчатка', 'Arnavutkaldırımı', 'Batu jalan', 'पत्थर का रास्ता', 'حجارة الرصف']],
  pond: ['SR', ['月夜の池', 'Moonlit pond', '月夜池塘', '月夜池塘', '달밤의 연못', 'Estanque a la luna', 'Étang sous la lune', 'Lago ao luar', 'Teich im Mondlicht', 'Пруд при луне', 'Ay ışığında gölet', 'Kolam bulan', 'चाँदनी तालाब', 'بركة مقمرة']],
  shoji: ['SR', ['障子と月', 'Shoji and moon', '纸窗与月', '紙窗與月', '장지문과 달', 'Shoji y luna', 'Shoji et lune', 'Shoji e lua', 'Shoji und Mond', 'Сёдзи и луна', 'Shoji ve ay', 'Shoji dan bulan', 'शोजी और चाँद', 'شوجي وقمر']],
  garden: ['SR', ['飛び石の庭', 'Stepping stones', '踏石庭园', '踏石庭園', '징검돌 정원', 'Jardín de pasaderas', 'Jardin aux pas japonais', 'Jardim de pedras', 'Trittsteingarten', 'Сад с камнями', 'Basamak taşları', 'Taman batu loncatan', 'पत्थरों का बाग़', 'حديقة الحجارة']],
  thread: ['SR', ['糸のわっか', 'Threads', '丝线圈', '絲線圈', '실 고리', 'Hilos', 'Fils', 'Fios', 'Fäden', 'Нити', 'İplikler', 'Benang', 'धागे', 'خيوط']],
  pen: ['SR', ['万年筆', 'Fountain pen', '钢笔', '鋼筆', '만년필', 'Pluma estilográfica', 'Stylo plume', 'Caneta-tinteiro', 'Füllfeder', 'Перьевая ручка', 'Dolma kalem', 'Pena', 'फ़ाउंटेन पेन', 'قلم حبر']],
  rings: ['SR', ['水の輪', 'Water rings', '水环', '水環', '물의 고리', 'Anillos de agua', 'Ronds d’eau', 'Anéis de água', 'Wasserringe', 'Круги на воде', 'Su halkaları', 'Riak air', 'पानी के घेरे', 'حلقات الماء']],
  fireflies: ['SSR', ['ほたるの川辺', 'Fireflies', '萤火河畔', '螢火河畔', '반딧불 강가', 'Luciérnagas', 'Lucioles', 'Vaga-lumes', 'Glühwürmchen', 'Светлячки', 'Ateş böcekleri', 'Kunang-kunang', 'जुगनू', 'يراعات']],
  marble: ['SSR', ['墨流し', 'Ink marbling', '墨流', '墨流', '먹 흘리기', 'Tinta jaspeada', 'Encre marbrée', 'Tinta marmorizada', 'Tuschemarmor', 'Мраморная тушь', 'Mürekkep ebrusu', 'Tinta marmer', 'स्याही मार्बलिंग', 'حبر مرخّم']],
  constellation: ['UR', ['ひとつなぎの星図', 'Loop constellations', '一环星图', '一環星圖', '한 고리 별자리', 'Constelaciones en lazo', 'Constellations en boucle', 'Constelações em laço', 'Schleifensternbilder', 'Созвездия-петли', 'Döngü takımyıldızları', 'Rasi bintang lingkar', 'घेरे वाले तारामंडल', 'كوكبات حلقية']],
  kintsugi: ['UR', ['金継ぎ', 'Kintsugi', '金缮', '金繕', '킨츠기', 'Kintsugi', 'Kintsugi', 'Kintsugi', 'Kintsugi', 'Кинцуги', 'Kintsugi', 'Kintsugi', 'किंत्सुगी', 'كينتسوغي']],
};
// the colours: [hue (OKLCH), names in the 14 languages]
const COL = {
  green: [150, ['グリーン', 'Green', '绿', '綠', '그린', 'Verde', 'Vert', 'Verde', 'Grün', 'Зелёный', 'Yeşil', 'Hijau', 'हरा', 'أخضر']],
  cyan: [205, ['シアン', 'Cyan', '青', '青', '시안', 'Cian', 'Cyan', 'Ciano', 'Cyan', 'Голубой', 'Camgöbeği', 'Sian', 'सियान', 'سماوي']],
  blue: [258, ['ブルー', 'Blue', '蓝', '藍', '블루', 'Azul', 'Bleu', 'Azul', 'Blau', 'Синий', 'Mavi', 'Biru', 'नीला', 'أزرق']],
  violet: [298, ['バイオレット', 'Violet', '紫', '紫', '바이올렛', 'Violeta', 'Violet', 'Violeta', 'Violett', 'Фиолетовый', 'Mor', 'Ungu', 'बैंगनी', 'بنفسجي']],
  pink: [348, ['ピンク', 'Pink', '粉', '粉', '핑크', 'Rosa', 'Rose', 'Rosa', 'Rosa', 'Розовый', 'Pembe', 'Merah muda', 'गुलाबी', 'وردي']],
  red: [25, ['レッド', 'Red', '红', '紅', '레드', 'Rojo', 'Rouge', 'Vermelho', 'Rot', 'Красный', 'Kırmızı', 'Merah', 'लाल', 'أحمر']],
  amber: [72, ['アンバー', 'Amber', '琥珀', '琥珀', '앰버', 'Ámbar', 'Ambre', 'Âmbar', 'Bernstein', 'Янтарный', 'Kehribar', 'Kuning', 'अंबर', 'كهرماني']],
  lime: [118, ['ライム', 'Lime', '青柠', '萊姆', '라임', 'Lima', 'Citron vert', 'Lima', 'Limette', 'Лайм', 'Limon', 'Limau', 'लाइम', 'ليموني']],
};
const CK = Object.keys(COL);
const TX = {
  note: ['{g}専用のスキン。ホーム・ステージ一覧・遊ぶ画面の背景と色が変わります。', 'Skins for {g} only: they change the colours and the scene behind the home, the stage map and the board.', '{g}专用皮肤：会改变主页、关卡列表和游戏画面的背景与颜色。', '{g}專用造型：會改變首頁、關卡列表和遊戲畫面的背景與顏色。', '{g} 전용 스킨. 홈·스테이지 목록·플레이 화면의 배경과 색이 바뀌어요.', 'Fondos solo para {g}: cambian los colores y la escena del inicio, el mapa de fases y el tablero.', 'Décors propres à {g} : ils changent les couleurs et la scène de l’accueil, de la carte et du plateau.', 'Fundos só do {g}: mudam as cores e a cena do início, do mapa de fases e do tabuleiro.', 'Skins nur für {g}: Sie ändern Farben und Szene von Start, Stufenkarte und Spielbrett.', 'Фоны только для «{g}»: меняют цвета и сцену на главной, карте уровней и игровом поле.', 'Yalnızca {g} için özel görünümler: ana sayfanın, bölüm haritasının ve tahtanın renklerini ve sahnesini değiştirir.', 'Latar khusus {g}: mengubah warna dan pemandangan di beranda, peta tahap, dan papan.', 'सिर्फ़ {g} की स्किन: होम, स्टेज मैप और बोर्ड के पीछे का दृश्य और रंग बदलती हैं।', 'خلفيات خاصة ب{g}: تغيّر الألوان والمشهد في الرئيسية وخريطة المراحل واللوحة.'],
  ga: ['{g}専用のスキンも出ます', '{g}’s own skins come out too', '也会抽到{g}专用皮肤', '也會抽到{g}專用造型', '{g} 전용 스킨도 나와요', 'También salen fondos propios de {g}', 'Les décors d’{g} sortent aussi', 'Também saem fundos do {g}', 'Auch Skins nur für {g} sind dabei', 'Выпадают и фоны «{g}»', '{g} için özel görünümler de çıkar', 'Latar khusus {g} juga bisa keluar', '{g} की अपनी स्किन भी मिलती हैं', 'تخرج أيضًا خلفيات {g} الخاصة'],
  start: ['はじめから', 'Starter', '初始', '初始', '기본', 'Inicial', 'De départ', 'Inicial', 'Start', 'Базовый', 'Başlangıç', 'Awal', 'शुरुआती', 'أساسي'],
  title: ['スキン', 'Skins', '皮肤', '造型', '스킨', 'Fondos', 'Décors', 'Fundos', 'Skins', 'Фоны', 'Görünümler', 'Latar', 'स्किन', 'الخلفيات'],
  pick: ['スキンを選ぶ', 'Choose a skin', '选择皮肤', '選擇造型', '스킨 고르기', 'Elegir fondo', 'Choisir un décor', 'Escolher fundo', 'Skin wählen', 'Выбрать фон', 'Görünüm seç', 'Pilih latar', 'स्किन चुनें', 'اختر خلفية'],
  owned: ['{n}/{m}種', '{n}/{m}', '{n}/{m}种', '{n}/{m}種', '{n}/{m}종', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}'],
  try: ['着てみる', 'Try it on', '试穿', '試穿', '입어 보기', 'Probar', 'Essayer', 'Experimentar', 'Anprobieren', 'Примерить', 'Dene', 'Coba', 'आज़माएँ', 'جرّبها'],
  wear: ['このまま着る', 'Keep it on', '就用这个', '就用這個', '이대로 입기', 'Quedármelo', 'Le garder', 'Ficar com ele', 'Behalten', 'Оставить', 'Böyle kalsın', 'Pakai ini', 'यही रखें', 'أبقِها'],
  back: ['もどす', 'Undo', '还原', '還原', '되돌리기', 'Deshacer', 'Annuler', 'Desfazer', 'Zurück', 'Вернуть', 'Geri al', 'Kembalikan', 'वापस', 'تراجع'],
  close: ['閉じる', 'Close', '关闭', '關閉', '닫기', 'Cerrar', 'Fermer', 'Fechar', 'Schließen', 'Закрыть', 'Kapat', 'Tutup', 'बंद करें', 'إغلاق'],
  moving: ['動く', 'Moves', '会动', '會動', '움직임', 'Animado', 'Animé', 'Animado', 'Bewegt', 'Анимация', 'Hareketli', 'Bergerak', 'चलता', 'متحرك'],
};
const t = (k, lg, v) => { let s = (TX[k] || [k])[li(lg)] || (TX[k] || [k])[1] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------- the list
// the first one is what a player who never picked a skin wears (2026-12-02 ユーザー「ラインのデフォスキンはシアンにしましょう」)
// (2026-12-04 レビュー「スキンが全部暗い」) two light pages among the starters: the pages and the buttons on a light paper (the board
// stays its dark glass panel, a slate on the paper)
const STARTERS = ['base-cyan', 'base-green', 'base-pink', 'base-amber', 'lite-cyan', 'lite-amber'];
const MOT = Object.keys(M).filter(k => k !== 'base' && k !== 'lite');
const SK = {};   // id → { id, m, c, r, hue }
STARTERS.forEach(id => { const [m, c] = id.split('-'); SK[id] = { id, m, c, r: 'N', hue: COL[c][0] }; });
// each motif in 4 of the 8 colours (start s, then +1, +3, +5 round the 8: four different ones, and every colour often enough)
MOT.forEach((m, i) => { const s = (i * 3) % 8; [0, 1, 3, 5].forEach(o => { const c = CK[(s + o) % 8], id = m + '-' + c; SK[id] = { id, m, c, r: M[m][0], hue: COL[c][0] }; }); });
const list = Object.keys(SK);
const GACHA = list.filter(id => SK[id].r !== 'N');
const rarity = id => SK[id] ? SK[id].r : 'R';
const pool = r => GACHA.filter(id => SK[id].r === r);
const CJK = { ja: 1, zh: 1, 'zh-TW': 1 };
function name(id, lg) {
  const s = SK[id]; if (!s) return '';
  const mn = M[s.m][1][li(lg)], cn = COL[s.c][1][li(lg)];
  return CJK[lg] ? `${mn}（${cn}）` : `${mn} (${cn})`;
}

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
const cols = h => ({ a: oklchHex(.82, .16, h), b: oklchHex(.76, .15, (h + 48) % 360), f: oklchHex(.66, .08, h), w: oklchHex(.95, .04, h) });
function info(id) {
  const s = SK[id]; if (!s) return null;
  const c = cols(s.hue);
  const lite = s.m === 'lite';
  return { id, r: s.r, hue: s.hue, page: lite ? oklchHex(.965, .012, s.hue) : oklchHex(.16, .03, s.hue), dark: lite ? 0 : 1, art: s.m !== 'base' && !lite, moving: s.r === 'SSR' || s.r === 'UR', acc: c.a };
}

// ---------------------------------------------------------- the art
// a seeded random (the same skin always draws the same picture)
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const f1 = n => Math.round(n * 10) / 10;
// a neon tube: a wide faint glow and a bright core (no SVG filter: two strokes are cheaper and look the same at this size)
const tube = (d, col, w, o = 1) => `<path d="${d}" stroke="${col}" stroke-width="${f1(w * 3.4)}" opacity="${f1(.16 * o * 100) / 100}"/><path d="${d}" stroke="${col}" stroke-width="${w}" opacity="${f1(.9 * o * 100) / 100}"/>`;
const thin = (d, col, w, o) => `<path d="${d}" stroke="${col}" stroke-width="${w}" opacity="${o}"/>`;
const dot = (x, y, r, col, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 3)}" fill="${col}" opacity="${f1(.14 * o * 100) / 100}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col}" opacity="${f1(.95 * o * 100) / 100}"/>`;
const P = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
const spark = (x, y, s, col, o = 1) => tube(`M${f1(x - s)} ${f1(y)}H${f1(x + s)}M${f1(x)} ${f1(y - s)}V${f1(y + s)}`, col, Math.max(1, s / 7), o);
function stars(W, H, r, c, n, top) { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H * (top || 1))}" r="${f1(.8 + r() * 1.6)}" fill="${r() < .3 ? c.a : c.w}" opacity="${f1((.25 + r() * .6) * 100) / 100}"/>`; return s; }
function ridge(W, y0, amp, n, r) { const pts = [[-20, y0]]; for (let i = 1; i <= n; i++) pts.push([W * i / n + (r() - .5) * W / n * .6, y0 - (i % 2 ? amp * (.5 + r() * .7) : amp * r() * .3)]); pts.push([W + 20, y0]); return pts; }
function moon(x, y, R, c) { return tube(`M${f1(x)} ${f1(y - R)}a${R} ${R} 0 1 0 .1 0`, c.w, 2.4, .9) + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 1.9)}" fill="${c.a}" opacity=".06"/>`; }
function skylineArt(W, H, r, c, base, hmax) {
  let s = '', x = -10;
  while (x < W + 10) {
    const w = 50 + r() * 90, h = H * (.12 + r() * hmax), top = base - h;
    s += tube(`M${f1(x)} ${f1(base)}V${f1(top)}H${f1(x + w)}V${f1(base)}`, r() < .5 ? c.a : c.b, 2.2, .8);
    if (r() < .3) s += tube(`M${f1(x + w / 2)} ${f1(top)}v${f1(-20 - r() * 40)}`, c.b, 1.6, .7);
    for (let yy = top + 16; yy < base - 14; yy += 22) for (let xx = x + 10; xx < x + w - 12; xx += 18) if (r() < .32) s += `<rect x="${f1(xx)}" y="${f1(yy)}" width="8" height="10" rx="1.5" fill="${r() < .5 ? c.a : c.w}" opacity="${f1((.18 + r() * .35) * 100) / 100}"/>`;
    x += w + 6 + r() * 26;
  }
  return s;
}
// each motif draws into a W×H box (landscape 1600×1000 or portrait 900×1600); the bottom is the ground
// (すうじループ, 2026-12-04) calm line patterns — thin single strokes, low light, strongest at the edges and fading toward the
// middle where the board sits; no neon tubes. Loops, rings and lattices: the puzzle's own vocabulary.
const soft = (d, col, w, o) => `<path d="${d}" stroke="${col}" stroke-width="${f1(w)}" opacity="${f1(o * 100) / 100}"/>`;
const edge = (W, H) => (x, y) => { const dx = Math.abs(x / W - .5) * 2, dy = Math.abs(y / H - .5) * 2, d = Math.max(dx, dy); return Math.max(0, Math.min(1, (d - .35) / .55)); };
const ring = (x, y, R) => `M${f1(x + R)} ${f1(y)}A${f1(R)} ${f1(R)} 0 1 0 ${f1(x - R)} ${f1(y)}A${f1(R)} ${f1(R)} 0 1 0 ${f1(x + R)} ${f1(y)}`;
const ART = {
  paper(W, H, r, c) {
    let s = ''; const g = 64, e = edge(W, H);
    for (let x = 0; x <= W; x += g) s += soft(`M${x} 0V${H}`, c.f, 1, .1 + .16 * e(x, H / 2));
    for (let y = 0; y <= H; y += g) s += soft(`M0 ${y}H${W}`, c.f, 1, .1 + .16 * e(W / 2, y));
    // a small loop drawn in a corner, as if by pencil
    const pts = [[1, 1], [4, 1], [4, 2], [6, 2], [6, 4], [3, 4], [3, 3], [1, 3], [1, 1]].map(([a, b]) => [W - g * 8 + a * g, g * 1 + b * g]);
    return s + soft(P(pts), c.a, 3, .45);
  },
  seigaiha(W, H, r, c) {
    let s = ''; const R = 70, e = edge(W, H);
    for (let row = 0, y = H + R; y > -R; y -= R * .5, row++) for (let x = (row % 2) * R; x < W + 2 * R; x += 2 * R) { const o = .06 + .2 * e(x, y); if (o < .08) continue; for (let k = 1; k <= 3; k++) s += soft(`M${f1(x - R * k / 3)} ${f1(y)}A${f1(R * k / 3)} ${f1(R * k / 3)} 0 0 1 ${f1(x + R * k / 3)} ${f1(y)}`, k === 3 ? c.a : c.f, 1.4, o); }
    return s;
  },
  shippo(W, H, r, c) {
    let s = ''; const R = 60, e = edge(W, H);
    for (let y = 0; y <= H + R; y += R) for (let x = 0; x <= W + R; x += R) { const o = .05 + .22 * e(x, y); if (o > .07) s += soft(ring(x, y, R * .7071), (x / R + y / R) % 2 ? c.f : c.a, 1.3, o); }
    return s;
  },
  asanoha(W, H, r, c) {
    let s = ''; const R = 64, hw = R * Math.sqrt(3) / 2, e = edge(W, H);
    for (let row = -1; row * R * 1.5 < H + R; row++) for (let col = -1; col * hw * 2 < W + R; col++) {
      const x = col * hw * 2 + (row & 1) * hw, y = row * R * 1.5, o = .05 + .2 * e(x, y); if (o < .08) continue;
      const v = Array.from({ length: 6 }, (_, k) => [x + R * Math.cos((k * 60 + 30) * Math.PI / 180), y + R * Math.sin((k * 60 + 30) * Math.PI / 180)]);
      s += soft(P(v.concat([v[0]])), c.f, 1.1, o); v.forEach(p => { s += soft(P([[x, y], p]), c.a, 1, o * .8); });
    }
    return s;
  },
  ichimatsu(W, H, r, c) {
    let s = ''; const g = 80, e = edge(W, H);
    for (let y = 0; y < H; y += g) for (let x = 0; x < W; x += g) if (((x + y) / g) % 2 < 1) { const o = .04 + .13 * e(x + g / 2, y + g / 2); if (o > .05) s += `<rect x="${x}" y="${y}" width="${g}" height="${g}" fill="${c.f}" opacity="${f1(o * 100) / 100}" stroke="none"/>`; }
    return s;
  },
  kagome(W, H, r, c) {
    let s = ''; const g = 90, e = edge(W, H);
    for (let k = -H; k < W + H; k += g) { s += soft(`M${k} 0L${k + H / Math.sqrt(3)} ${H}`, c.f, 1.3, .16); s += soft(`M${k} ${H}L${k + H / Math.sqrt(3)} 0`, c.f, 1.3, .16); }
    for (let y = 0; y <= H; y += g * .866) s += soft(`M0 ${f1(y)}H${W}`, c.a, 1, .1 + .1 * e(W / 2, y));
    return `<g opacity=".9">${s}</g>`;
  },
  contour(W, H, r, c) {
    let s = '';
    [[W * .08, H * .12, c.a], [W * .94, H * .9, c.b]].forEach(([x0, y0, col]) => { for (let k = 1; k <= 9; k++) { const pts = []; for (let a = 0; a <= 64; a++) { const t = a / 64 * 6.283, R = k * 46 * (1 + .18 * Math.sin(3 * t + k) + .1 * Math.cos(5 * t)); pts.push([x0 + Math.cos(t) * R, y0 + Math.sin(t) * R * .8]); } s += soft(P(pts), k % 3 ? c.f : col, 1.3, .32 - k * .025); } });
    return s;
  },
  lattice(W, H, r, c) {
    let s = ''; const g = 72, e = edge(W, H);
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) { const o = .1 + .35 * e(x, y); if (o < .14) continue; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.4" fill="${c.f}" opacity="${f1(o * 100) / 100}" stroke="none"/>`;
      if (r() < .18) s += `<text x="${f1(x + g / 2)}" y="${f1(y + g / 2 + 9)}" text-anchor="middle" font-family="Jost, sans-serif" font-size="26" font-weight="600" fill="${c.a}" stroke="none" opacity="${f1(o * 80) / 100}">${Math.floor(r() * 4)}</text>`; }
    return s;
  },
  links(W, H, r, c) {
    let s = '';
    [[H * .1, 1], [H * .9, -1]].forEach(([y, dir]) => { for (let x = -40, k = 0; x < W + 60; x += 64, k++) s += soft(`M${x} ${f1(y - 18)}h40a18 18 0 0 1 0 36h-40a18 18 0 0 1 0-36z`, k % 2 ? c.f : c.a, 2, .3); });
    return s;
  },
  stones(W, H, r, c) {
    let s = ''; const e = edge(W, H);
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H, o = .05 + .25 * e(x, y); if (o < .1) continue; const w = 30 + r() * 46, h = 22 + r() * 30; s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h * .4)}" stroke="${c.f}" stroke-width="1.2" opacity="${f1(o * 100) / 100}"/>`; }
    return s;
  },
  pond(W, H, r, c) {
    let s = soft(ring(W * .82, H * .16, 46), c.w, 2, .5) + `<circle cx="${f1(W * .82)}" cy="${f1(H * .16)}" r="120" fill="${c.a}" opacity=".05" stroke="none"/>`;
    for (let k = 1; k <= 6; k++) s += soft(`M${f1(W * .2 - k * 60)} ${f1(H * .86)}a${k * 60} ${k * 18} 0 1 0 ${k * 120} 0a${k * 60} ${k * 18} 0 1 0 -${k * 120} 0`, k % 2 ? c.f : c.a, 1.4, .34 - k * .04);
    return s + stars(W, H, r, c, 26, .4).replace(/opacity="[^"]*"/g, 'opacity=".35"');
  },
  shoji(W, H, r, c) {
    let s = ''; const x0 = W * .64, y0 = H * .06, w = W * .32, h = H * .5;
    s += `<circle cx="${f1(x0 + w * .55)}" cy="${f1(y0 + h * .4)}" r="${f1(Math.min(w, h) * .3)}" fill="${c.w}" opacity=".08" stroke="none"/>`;
    for (let k = 0; k <= 4; k++) s += soft(`M${f1(x0 + w * k / 4)} ${f1(y0)}v${f1(h)}`, c.f, 2, .35);
    for (let k = 0; k <= 6; k++) s += soft(`M${f1(x0)} ${f1(y0 + h * k / 6)}h${f1(w)}`, c.f, 2, .35);
    return s;
  },
  garden(W, H, r, c) {
    let s = ''; let x = W * .05, y = H * .92;
    for (let i = 0; i < 9; i++) { const R = 26 + r() * 16; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(R * 1.3)}" ry="${f1(R * .7)}" stroke="${c.a}" stroke-width="1.6" opacity=".4"/>`; x += 90 + r() * 40; y -= 30 + r() * 20; }
    for (let k = 0; k < 9; k++) s += soft(`M0 ${f1(H * .12 + k * 14)}C${W * .3} ${f1(H * .08 + k * 14)} ${W * .6} ${f1(H * .2 + k * 14)} ${W} ${f1(H * .1 + k * 14)}`, c.f, 1, .22);
    return s;
  },
  thread(W, H, r, c) {
    let s = '';
    for (let i = 0; i < 7; i++) { const x = (i % 2 ? W * .9 : W * .1) + (r() - .5) * 80, y = H * (.1 + i * .13), R = 40 + r() * 40, pts = []; for (let a = 0; a <= 48; a++) { const t = a / 48 * 6.283; pts.push([x + Math.cos(t) * R * (1 + .2 * Math.sin(2 * t)), y + Math.sin(t) * R * .7]); } s += soft(P(pts), i % 2 ? c.a : c.b, 1.8, .4); }
    return s;
  },
  pen(W, H, r, c) {
    const x = W * .86, y = H * .14;
    let s = soft(`M${x} ${y}l-120 120l-18 46l46-18l120-120z`, c.f, 2.2, .55) + soft(`M${x - 138} ${y + 166}C${x - 260} ${y + 260} ${x - 420} ${y + 160} ${x - 560} ${y + 300}S${x - 760} ${y + 380} ${x - 900} ${y + 320}`, c.a, 2.4, .45);
    return s + soft(`M60 ${H - 80}h220v-60h120v120h-340z`, c.a, 2, .3);
  },
  rings(W, H, r, c) {
    let s = '';
    for (let i = 0; i < 5; i++) { const x = r() * W, y = r() * H; if (Math.abs(x - W / 2) < W * .3 && Math.abs(y - H / 2) < H * .3) continue; for (let k = 1; k <= 4; k++) s += soft(ring(x, y, k * 26), c.a, 1.2, .3 - k * .06); }
    return s;
  },
  fireflies(W, H, r, c) {
    let s = '';
    for (let k = 0; k < 6; k++) s += soft(`M-20 ${f1(H * .8 + k * 22)}C${W * .3} ${f1(H * .74 + k * 22)} ${W * .7} ${f1(H * .86 + k * 22)} ${W + 20} ${f1(H * .78 + k * 22)}`, k % 2 ? c.f : c.a, 1.3, .24);
    for (let i = 0; i < 14; i++) s += soft(`M${f1(r() * W)} ${H}q${f1((r() - .5) * 40)} -${f1(80 + r() * 120)} 0 -${f1(160 + r() * 140)}`, c.f, 1.4, .3);
    return s;
  },
  marble(W, H, r, c) {
    let s = '';
    for (let k = 0; k < 18; k++) { const y0 = H * (k / 18), pts = []; for (let x = -20; x <= W + 20; x += 24) pts.push([x, y0 + Math.sin(x / 140 + k * .7) * 40 + Math.sin(x / 61 + k) * 12]); s += soft(P(pts), k % 3 ? c.f : k % 2 ? c.a : c.b, 1.4, .18 + (k % 3 ? 0 : .12)); }
    return s;
  },
  constellation(W, H, r, c) {
    let s = stars(W, H, r, c, 60).replace(/opacity="[^"]*"/g, 'opacity=".5"');
    [[W * .12, H * .14], [W * .84, H * .8], [W * .86, H * .14]].forEach(([x, y]) => { const pts = [[0, 0], [2, 0], [2, 1], [3, 1], [3, 2], [1, 2], [1, 1], [0, 1], [0, 0]].map(([a, b]) => [x + (a - 1.5) * 46, y + (b - 1) * 46]); s += soft(P(pts), c.a, 1.6, .5); pts.forEach(([px, py]) => { s += `<circle cx="${f1(px)}" cy="${f1(py)}" r="3" fill="${c.w}" opacity=".7" stroke="none"/>`; }); });
    return s;
  },
  kintsugi(W, H, r, c) {
    const gold = '#d9b25f'; let s = '';
    for (let i = 0; i < 5; i++) { let x = r() < .5 ? 0 : W, y = r() * H; const pts = [[x, y]]; for (let k = 0; k < 9; k++) { x += (x < W / 2 ? 1 : -1) * (40 + r() * 60); y += (r() - .5) * 90; pts.push([x, y]); if (Math.abs(x - W / 2) < W * .22) break; } s += soft(P(pts), gold, 2.4, .5) + soft(P(pts), gold, 7, .07); }
    return s + `<rect width="${W}" height="${H}" fill="${c.f}" opacity=".04" stroke="none"/>`;
  },
};
const DIM = { l: [1600, 1000], p: [900, 1600] };
const cache = {};
function svgOf(id, o, extra) {
  const s = SK[id]; if (!s || s.m === 'base' || s.m === 'lite') return '';
  const [W, H] = DIM[o], c = cols(s.hue);
  const body = ART[s.m](W, H, rng(id + o), c) + (extra ? extra(W, H, c) : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
}
const url = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
function artUrl(id, o) { const k = id + '|' + o; if (!cache[k]) cache[k] = url(svgOf(id, o)); return cache[k]; }
// a thumbnail (the gacha cards, the picker): the landscape picture with the page colour behind, and the moving parts frozen
const thumbs = {};
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  const s = SK[id]; if (!s) return '';
  const I = info(id), c = cols(s.hue), [W, H] = DIM.l;
  let body = s.m === 'base' || s.m === 'lite' ? `<path d="M${W * .2} ${H * .64}C${W * .36} ${H * .2} ${W * .5} ${H * .9} ${W * .8} ${H * .36}" stroke="${c.a}" stroke-width="40" opacity=".18"/><path d="M${W * .2} ${H * .64}C${W * .36} ${H * .2} ${W * .5} ${H * .9} ${W * .8} ${H * .36}" stroke="${c.a}" stroke-width="14"/>` + `<circle cx="${W * .2}" cy="${H * .64}" r="30" fill="${c.w}"/><circle cx="${W * .8}" cy="${H * .36}" r="30" fill="${c.w}"/>` : ART[s.m](W, H, rng(id + 'l'), c) + frozen(s.m, W, H, c);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="${I.page}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  return (thumbs[id] = 'data:image/svg+xml,' + encodeURIComponent(svg));
}
// the moving parts, drawn still (for the thumbnail)
function frozen(m, W, H, c) {
  if (m === 'meteors') return [[.3, .2], [.62, .1], [.8, .32]].map(([x, y]) => tube(`M${W * x} ${H * y}l-160 90`, c.w, 3)).join('');
  if (m === 'fireflies') return Array.from({ length: 9 }, (_, i) => dot(W * (.15 + i * .09), H * (.45 + (i % 3) * .12), 6, i % 2 ? c.a : c.w)).join('');
  if (m === 'rain') return Array.from({ length: 40 }, (_, i) => thin(`M${(i * 97) % W} ${(i * 211) % (H * .8)}l-6 40`, c.w, 3, .5)).join('');
  if (m === 'aurora') return [0, 1, 2].map(i => `<path d="M-40 ${H * (.3 + i * .08)}C${W * .3} ${H * (.15 + i * .1)} ${W * .6} ${H * (.45 + i * .05)} ${W + 40} ${H * (.25 + i * .08)}" stroke="${i % 2 ? c.b : c.a}" stroke-width="60" opacity=".22"/>`).join('');
  if (m === 'constellation') return tube(`M${W * .6} ${H * .3}l-200 110`, c.w, 3);
  if (m === 'fireworks') return [[.3, .3, c.a], [.7, .24, c.b]].map(([x, y, col]) => Array.from({ length: 14 }, (_, k) => { const a = k * Math.PI / 7; return tube(`M${W * x + Math.cos(a) * 40} ${H * y + Math.sin(a) * 40}l${Math.cos(a) * 100} ${Math.sin(a) * 100}`, col, 3); }).join('')).join('');
  return '';
}

// ---------------------------------------------------------- the moving parts (HTML, transform / opacity only)
function fxHtml(id) {
  const s = SK[id]; if (!s) return '';
  const c = cols(s.hue), r = rng(id + 'fx'), pc = n => (n * 100).toFixed(1) + '%';
  const glow = col => `background:${col};box-shadow:0 0 6px 2px ${col}`;
  if (s.m === 'meteors') return [0, 1, 2].map(i => `<i class="hfx met" style="left:${pc(.25 + r() * .7)};top:${pc(r() * .35)};--d:${(9 + i * 2.4).toFixed(1)}s;--w:${(-i * 3.1).toFixed(1)}s;background:linear-gradient(90deg,${c.w},transparent)"></i>`).join('');
  if (s.m === 'fireflies') return Array.from({ length: 12 }, (_, i) => `<i class="hfx ff" style="left:${pc(.04 + r() * .92)};top:${pc(.42 + r() * .5)};--d:${(6 + r() * 6).toFixed(1)}s;--w:${(-r() * 8).toFixed(1)}s;--x:${Math.round((r() - .5) * 70)}px;--y:${Math.round(-20 - r() * 60)}px;${glow(i % 3 ? c.a : c.w)}"></i>`).join('');
  if (s.m === 'rain') { const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><g stroke="${c.w}" stroke-width="1.6" stroke-linecap="round" opacity=".55">${Array.from({ length: 14 }, () => `<path d="M${Math.round(r() * 240)} ${Math.round(r() * 320)}l-4 ${Math.round(22 + r() * 16)}"/>`).join('')}</g></svg>`; return `<i class="hfx rain" style="background-image:url('data:image/svg+xml,${encodeURIComponent(tile)}')"></i>`; }
  if (s.m === 'aurora') return [0, 1, 2].map(i => `<i class="hfx aur" style="top:${pc(.1 + i * .1)};--d:${(14 + i * 5)}s;--w:${(-i * 4)}s;background:radial-gradient(ellipse 50% 50% at 50% 50%,${i % 2 ? c.b : c.a},transparent 70%)"></i>`).join('');
  if (s.m === 'constellation') return Array.from({ length: 10 }, (_, i) => `<i class="hfx tw" style="left:${pc(r())};top:${pc(r() * .9)};--d:${(2.6 + r() * 3).toFixed(1)}s;--w:${(-r() * 4).toFixed(1)}s;${glow(i % 2 ? c.w : c.a)}"></i>`).join('') + `<i class="hfx met com" style="left:${pc(.7)};top:${pc(.08)};--d:13s;--w:-4s;background:linear-gradient(90deg,${c.a},transparent)"></i>`;
  if (s.m === 'fireworks') return [0, 1, 2, 3].map(i => { const col = [c.a, c.b, c.w, c.a][i], rays = Array.from({ length: 16 }, (_, k) => { const a = k * Math.PI / 8; return `<path d="M${(50 + Math.cos(a) * 14).toFixed(1)} ${(50 + Math.sin(a) * 14).toFixed(1)}L${(50 + Math.cos(a) * 46).toFixed(1)} ${(50 + Math.sin(a) * 46).toFixed(1)}"/>`; }).join(''); const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="${col}" stroke-width="2.4" stroke-linecap="round">${rays}</g><circle cx="50" cy="50" r="3" fill="${col}"/></svg>`; return `<i class="hfx fw" style="left:${pc(.12 + i * .22 + r() * .08)};top:${pc(.12 + r() * .3)};--d:${(4.2 + i * .7).toFixed(1)}s;--w:${(-i * 1.3).toFixed(1)}s;background-image:url('data:image/svg+xml,${encodeURIComponent(svg)}')"></i>`; }).join('');
  return '';
}
let styled = false;
function style() {
  if (styled) return; styled = true;
  const st = document.createElement('style');
  st.textContent = `.bgscene .hsk-art{position:absolute;inset:0;background-size:cover;background-position:center bottom;background-repeat:no-repeat}
.bgscene .hfx{position:absolute;display:block;pointer-events:none;will-change:transform,opacity;animation:var(--a) var(--d) linear var(--w) infinite}
.hfx.met{--a:hskMet;width:170px;height:2px;border-radius:2px;transform-origin:0 50%;opacity:0}
.hfx.com{width:240px}
@keyframes hskMet{0%{transform:rotate(152deg) translateX(0);opacity:0}4%{opacity:1}14%{transform:rotate(152deg) translateX(-480px);opacity:0}100%{transform:rotate(152deg) translateX(-480px);opacity:0}}
.hfx.ff{--a:hskFf;width:5px;height:5px;border-radius:50%;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes hskFf{0%{transform:translate(0,0);opacity:.15}50%{opacity:1}100%{transform:translate(var(--x),var(--y));opacity:.25}}
.hfx.rain{--a:hskRain;--d:1.1s;--w:0s;left:0;right:0;top:-320px;bottom:0;background-size:240px 320px;opacity:.7}
@keyframes hskRain{to{transform:translate(-14px,320px)}}
.hfx.aur{--a:hskAur;left:-20%;width:140%;height:26%;opacity:.3;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes hskAur{0%{transform:translateX(-6%) scaleY(.8);opacity:.35}100%{transform:translateX(6%) scaleY(1.15);opacity:.75}}
.hfx.tw{--a:hskTw;width:4px;height:4px;border-radius:50%;animation-timing-function:ease-in-out;animation-direction:alternate}
@keyframes hskTw{0%{opacity:.15;transform:scale(.6)}100%{opacity:1;transform:scale(1.3)}}
.hfx.fw{--a:hskFw;width:170px;height:170px;margin:-85px 0 0 -85px;background-size:contain;opacity:0}
@keyframes hskFw{0%{transform:scale(.15);opacity:0}6%{opacity:1}30%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}`;
  document.head.appendChild(st);
}
// the skin's scene in el (the page's fixed background): the picture for the screen's shape, and the moving parts
function layer(el, id) {
  if (!el) return;
  const I = info(id);
  if (!I || !I.art) { el.innerHTML = ''; el.dataset.hsk = ''; return; }
  style();
  const o = innerWidth >= innerHeight ? 'l' : 'p', key = id + '|' + o;
  if (el.dataset.hsk === key) return;
  el.dataset.hsk = key;
  el.innerHTML = `<i class="hsk-art" style='background-image:${artUrl(id, o)}'></i>${fxHtml(id)}`;
}

// ---------------------------------------------------------- the picker, the book, trying on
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

window.SlitherSkins = { list, starters: STARTERS.slice(), info, name, rarity, thumb, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, svgOf, ART };
})();
