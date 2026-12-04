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
  base: ['N', ['ネオン', 'Neon', '霓虹', '霓虹', '네온', 'Neón', 'Néon', 'Neon', 'Neon', 'Неон', 'Neon', 'Neon', 'नियॉन', 'نيون']],
  grid: ['R', ['方眼', 'Grid', '方格', '方格', '모눈', 'Cuadrícula', 'Quadrillage', 'Quadriculado', 'Raster', 'Сетка', 'Izgara', 'Kisi-kisi', 'ग्रिड', 'شبكة']],
  dots: ['R', ['点つなぎ', 'Dot links', '连点', '連點', '점 잇기', 'Puntos unidos', 'Points reliés', 'Pontos ligados', 'Punktverbindungen', 'Соединённые точки', 'Nokta bağları', 'Titik terhubung', 'जुड़े बिंदु', 'نقاط موصولة']],
  waves: ['R', ['波線', 'Waves', '波浪线', '波浪線', '물결선', 'Ondas', 'Vagues', 'Ondas', 'Wellen', 'Волны', 'Dalgalar', 'Gelombang', 'लहरें', 'أمواج']],
  diag: ['R', ['ストライプ', 'Stripes', '条纹', '條紋', '줄무늬', 'Rayas', 'Rayures', 'Listras', 'Streifen', 'Полосы', 'Çizgiler', 'Garis-garis', 'धारियाँ', 'خطوط']],
  hex: ['R', ['ハニカム', 'Honeycomb', '蜂巢', '蜂巢', '벌집', 'Panal', 'Nid d’abeille', 'Favo de mel', 'Waben', 'Соты', 'Petek', 'Sarang lebah', 'मधुकोश', 'خلية نحل']],
  rings: ['R', ['波紋', 'Ripples', '涟漪', '漣漪', '파문', 'Ondas concéntricas', 'Ronds dans l’eau', 'Ondulações', 'Ringe', 'Круги на воде', 'Halkalar', 'Riak', 'तरंगें', 'تموّجات']],
  tri: ['R', ['三角', 'Triangles', '三角形', '三角形', '삼각형', 'Triángulos', 'Triangles', 'Triângulos', 'Dreiecke', 'Треугольники', 'Üçgenler', 'Segitiga', 'त्रिभुज', 'مثلثات']],
  zigzag: ['R', ['ジグザグ', 'Zigzag', '锯齿', '鋸齒', '지그재그', 'Zigzag', 'Zigzag', 'Zigue-zague', 'Zickzack', 'Зигзаг', 'Zikzak', 'Zigzag', 'ज़िगज़ैग', 'خطوط متعرّجة']],
  stardust: ['R', ['星くず', 'Stardust', '星尘', '星塵', '별가루', 'Polvo de estrellas', 'Poussière d’étoiles', 'Poeira estelar', 'Sternenstaub', 'Звёздная пыль', 'Yıldız tozu', 'Debu bintang', 'तारों की धूल', 'غبار النجوم']],
  curves: ['R', ['リボン', 'Ribbons', '丝带', '絲帶', '리본', 'Cintas', 'Rubans', 'Fitas', 'Bänder', 'Ленты', 'Kurdeleler', 'Pita', 'रिबन', 'أشرطة']],
  skyline: ['SR', ['夜の街', 'City at night', '夜之城', '夜之城', '밤의 도시', 'Ciudad de noche', 'Ville la nuit', 'Cidade à noite', 'Stadt bei Nacht', 'Ночной город', 'Gece şehri', 'Kota malam', 'रात का शहर', 'المدينة ليلًا']],
  mountains: ['SR', ['山なみ', 'Mountains', '群山', '群山', '산맥', 'Montañas', 'Montagnes', 'Montanhas', 'Berge', 'Горы', 'Dağlar', 'Pegunungan', 'पहाड़', 'جبال']],
  sea: ['SR', ['夜の海', 'Night sea', '夜之海', '夜之海', '밤바다', 'Mar nocturno', 'Mer de nuit', 'Mar noturno', 'Meer bei Nacht', 'Ночное море', 'Gece denizi', 'Laut malam', 'रात का समुद्र', 'بحر الليل']],
  ferris: ['SR', ['観覧車', 'Ferris wheel', '摩天轮', '摩天輪', '대관람차', 'Noria', 'Grande roue', 'Roda-gigante', 'Riesenrad', 'Колесо обозрения', 'Dönme dolap', 'Bianglala', 'बड़ा झूला', 'عجلة دوّارة']],
  bamboo: ['SR', ['竹林', 'Bamboo grove', '竹林', '竹林', '대나무 숲', 'Bambú', 'Bambouseraie', 'Bambuzal', 'Bambushain', 'Бамбуковая роща', 'Bambu korusu', 'Hutan bambu', 'बाँस का वन', 'غابة خيزران']],
  bridge: ['SR', ['つり橋', 'Bridge', '吊桥', '吊橋', '현수교', 'Puente', 'Pont', 'Ponte', 'Brücke', 'Мост', 'Köprü', 'Jembatan', 'पुल', 'جسر']],
  lighthouse: ['SR', ['灯台', 'Lighthouse', '灯塔', '燈塔', '등대', 'Faro', 'Phare', 'Farol', 'Leuchtturm', 'Маяк', 'Deniz feneri', 'Mercusuar', 'प्रकाशस्तंभ', 'منارة']],
  rooftops: ['SR', ['屋根の町', 'Rooftops', '屋顶小镇', '屋頂小鎮', '지붕 마을', 'Tejados', 'Toits', 'Telhados', 'Dächer', 'Крыши', 'Çatılar', 'Atap rumah', 'छतें', 'أسطح البيوت']],
  palms: ['SR', ['南の島', 'Tropical isle', '南国小岛', '南國小島', '남쪽 섬', 'Isla tropical', 'Île tropicale', 'Ilha tropical', 'Tropeninsel', 'Тропический остров', 'Tropik ada', 'Pulau tropis', 'उष्णकटिबंधीय द्वीप', 'جزيرة استوائية']],
  meteors: ['SSR', ['流れ星', 'Shooting stars', '流星', '流星', '별똥별', 'Estrellas fugaces', 'Étoiles filantes', 'Estrelas cadentes', 'Sternschnuppen', 'Падающие звёзды', 'Kayan yıldızlar', 'Bintang jatuh', 'टूटते तारे', 'شهب']],
  fireflies: ['SSR', ['ほたる', 'Fireflies', '萤火虫', '螢火蟲', '반딧불이', 'Luciérnagas', 'Lucioles', 'Vaga-lumes', 'Glühwürmchen', 'Светлячки', 'Ateş böcekleri', 'Kunang-kunang', 'जुगनू', 'يراعات']],
  rain: ['SSR', ['ネオンの雨', 'Neon rain', '霓虹雨', '霓虹雨', '네온 비', 'Lluvia de neón', 'Pluie de néon', 'Chuva neon', 'Neonregen', 'Неоновый дождь', 'Neon yağmuru', 'Hujan neon', 'नियॉन बारिश', 'مطر النيون']],
  aurora: ['SSR', ['オーロラ', 'Aurora', '极光', '極光', '오로라', 'Aurora', 'Aurore', 'Aurora', 'Polarlicht', 'Северное сияние', 'Kutup ışıkları', 'Aurora', 'ध्रुवीय ज्योति', 'الشفق القطبي']],
  constellation: ['UR', ['ひとふでの星座', 'One-stroke stars', '一笔画星座', '一筆畫星座', '한붓 별자리', 'Constelaciones de un trazo', 'Constellations d’un trait', 'Constelações de um traço', 'Sternbilder in einem Zug', 'Созвездия одним росчерком', 'Tek çizgi yıldızlar', 'Rasi satu garis', 'एक रेखा के तारे', 'أبراج بخط واحد']],
  fireworks: ['UR', ['ネオン花火', 'Neon fireworks', '霓虹烟花', '霓虹煙火', '네온 불꽃놀이', 'Fuegos de neón', 'Feux d’artifice néon', 'Fogos neon', 'Neonfeuerwerk', 'Неоновый салют', 'Neon havai fişeği', 'Kembang api neon', 'नियॉन आतिशबाज़ी', 'ألعاب نارية نيون']],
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
const STARTERS = ['base-cyan', 'base-green', 'base-pink', 'base-amber'];
const MOT = Object.keys(M).filter(k => k !== 'base');
const SK = {};   // id → { id, m, c, r, hue }
STARTERS.forEach(id => { const c = id.slice(5); SK[id] = { id, m: 'base', c, r: 'N', hue: COL[c][0] }; });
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
  return { id, r: s.r, hue: s.hue, page: oklchHex(.16, .03, s.hue), dark: 1, art: s.m !== 'base', moving: s.r === 'SSR' || s.r === 'UR', acc: c.a };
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
const ART = {
  grid(W, H, r, c) {
    let s = ''; const g = 70;
    [[0, 0, 1, 1], [W, H, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      for (let k = 0; k <= 10; k++) { const o = f1(.42 * (1 - k / 11) * 100) / 100; s += thin(`M${cx + dx * k * g} ${cy}v${dy * (11 - k) * g}`, c.f, 1.3, o) + thin(`M${cx} ${cy + dy * k * g}h${dx * (11 - k) * g}`, c.f, 1.3, o); }
      let px = 1 + Math.floor(r() * 2), py = 1 + Math.floor(r() * 2); const pts = [[px, py]];
      for (let i = 0; i < 7; i++) { if (r() < .5) px += r() < .7 ? 1 : -1; else py += r() < .7 ? 1 : -1; px = Math.max(1, Math.min(5, px)); py = Math.max(1, Math.min(5, py)); pts.push([px, py]); }
      const xy = pts.map(([a, b]) => [cx + dx * a * g, cy + dy * b * g]);
      s += tube(P(xy), c.a, 3); xy.forEach(([x, y], i) => { s += dot(x, y, i ? 4 : 6, i ? c.w : c.b); });
    });
    return s + stars(W, H, r, c, 30);
  },
  dots(W, H, r, c) {
    const pts = []; for (let i = 0; i < 30; i++) { let x = r() * W, y = r() * H; if (Math.abs(x - W / 2) < W * .22 && Math.abs(y - H / 2) < H * .25) x = x < W / 2 ? x - W * .25 : x + W * .25; pts.push([x, y]); }
    let s = '';
    pts.forEach((p, i) => { let best = -1, bd = 1e9; pts.forEach((q, j) => { if (j === i) return; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = j; } }); if (best >= 0 && bd < W * .3) s += tube(P([p, pts[best]]), i % 3 ? c.a : c.b, 1.8, .7); });
    pts.forEach((p, i) => { s += dot(p[0], p[1], 3 + (i % 4 === 0 ? 2 : 0), i % 4 ? c.w : c.a); });
    return s;
  },
  waves(W, H, r, c) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const y0 = H * (.6 + i * .07), A = 14 + i * 7, wl = 220 + i * 50, ph = r() * 6.28, pts = [];
      for (let x = -20; x <= W + 20; x += 20) pts.push([x, y0 + Math.sin(x / wl * 6.28 + ph) * A]);
      s += tube(P(pts), i % 2 ? c.b : c.a, 2.6 - i * .2, 1 - i * .1);
    }
    return s + stars(W, H, r, c, 26, .45);
  },
  diag(W, H, r, c) {
    let s = '';
    for (let k = 0; k < 14; k++) { const d = 80 + k * 44, o = 1 - k / 15; s += tube(`M${d} 0L0 ${d}`, k % 3 ? c.a : c.b, 2.4, o * .9); s += tube(`M${W - d} ${H}L${W} ${H - d}`, k % 3 ? c.b : c.a, 2.4, o * .9); }
    for (let i = 0; i < 6; i++) s += dot(r() * W, r() * H, 2.5, c.w, .6);
    return s + stars(W, H, r, c, 24);
  },
  hex(W, H, r, c) {
    let s = ''; const R = 44, hw = R * Math.sqrt(3);
    const cell = (x, y) => P(Array.from({ length: 7 }, (_, k) => [x + R * Math.cos((k * 60 + 30) * Math.PI / 180), y + R * Math.sin((k * 60 + 30) * Math.PI / 180)]));
    [[0, H], [W, 0]].forEach(([cx, cy]) => { for (let row = -10; row <= 10; row++) for (let col = -10; col <= 10; col++) { const x = cx + col * hw + (row & 1) * hw / 2, y = cy + row * R * 1.5, d = Math.hypot(x - cx, y - cy); if (d > R * 12) continue; const o = 1 - d / (R * 12.5); s += r() < .16 ? tube(cell(x, y), r() < .5 ? c.a : c.b, 2.4, o) : thin(cell(x, y), c.f, 1.2, f1(o * .45 * 100) / 100); } });
    return s + stars(W, H, r, c, 20);
  },
  rings(W, H, r, c) {
    let s = '';
    [[W * .92, H * .12, c.a], [W * .06, H * .86, c.b]].forEach(([x, y, col]) => { for (let k = 1; k <= 7; k++) s += tube(`M${f1(x)} ${f1(y - k * 52)}a${k * 52} ${k * 52} 0 1 0 .1 0`, col, 2.2, 1 - k / 8); s += dot(x, y, 6, c.w); });
    return s + stars(W, H, r, c, 18);
  },
  tri(W, H, r, c) {
    let s = '';
    for (let i = 0; i < 16; i++) {
      let x = r() * W, y = r() * H; if (Math.abs(x - W / 2) < W * .2 && Math.abs(y - H / 2) < H * .22) y = y < H / 2 ? y - H * .3 : y + H * .3;
      const z = 26 + r() * 60, a = r() * 6.28, pts = [0, 1, 2, 3].map(k => [x + z * Math.cos(a + k * 2.094), y + z * Math.sin(a + k * 2.094)]);
      s += tube(P(pts), [c.a, c.b, c.w][i % 3], 2.2, .55 + r() * .4);
    }
    return s;
  },
  zigzag(W, H, r, c) {
    let s = '';
    [[H * .1, c.a], [H * .17, c.b], [H * .84, c.b], [H * .91, c.a]].forEach(([y, col], i) => { const pts = []; for (let x = -40, k = 0; x <= W + 40; x += 46, k++) pts.push([x, y + (k % 2 ? 18 : -18)]); s += tube(P(pts), col, 2.4, i === 1 || i === 2 ? .6 : .9); });
    return s;
  },
  stardust(W, H, r, c) {
    let s = stars(W, H, r, c, 150);
    for (let i = 0; i < 10; i++) s += spark(r() * W, r() * H, 8 + r() * 14, i % 2 ? c.a : c.w, .8);
    return s;
  },
  curves(W, H, r, c) {
    let s = '';
    for (let i = 0; i < 3; i++) {
      const y1 = H * (.15 + i * .32), d = `M-40 ${f1(y1 + r() * 80)}C${f1(W * .3)} ${f1(y1 - 160 + r() * 80)} ${f1(W * .6)} ${f1(y1 + 220 + r() * 80)} ${W + 40} ${f1(y1 + r() * 120)}`;
      s += tube(d, i % 2 ? c.b : c.a, 2.6); s += `<g transform="translate(0 16)">${tube(d, i % 2 ? c.b : c.a, 1.4, .5)}</g>`;
    }
    return s;
  },
  skyline(W, H, r, c) { return stars(W, H, r, c, 40, .5) + moon(W * .8, H * .2, 46, c) + skylineArt(W, H, r, c, H, .34) + thin(`M0 ${H - 1}H${W}`, c.a, 2, .5); },
  mountains(W, H, r, c) {
    let s = stars(W, H, r, c, 60, .55) + moon(W * .22, H * .2, 40, c);
    [[H * .7, H * .22, 5, c.f, .55], [H * .8, H * .2, 7, c.b, .75], [H * .92, H * .16, 9, c.a, 1]].forEach(([y, A, n, col, o]) => { s += tube(P(ridge(W, y, A, n, r)), col, 2.6, o); });
    return s;
  },
  sea(W, H, r, c) {
    const hy = H * .64; let s = stars(W, H, r, c, 70, .6) + moon(W * .5, H * .26, 54, c) + tube(`M0 ${f1(hy)}H${W}`, c.a, 2.4);
    for (let k = 1; k < 9; k++) { const y = hy + k * (H - hy) / 9, w = 220 - k * 18; s += tube(`M${f1(W * .5 - w / 2)} ${f1(y)}h${f1(w)}`, c.w, 2, 1 - k / 10); }
    for (let k = 0; k < 14; k++) { const y = hy + 20 + r() * (H - hy - 30), x = r() * W; if (Math.abs(x - W / 2) < 160) continue; s += tube(`M${f1(x)} ${f1(y)}q14 -8 28 0t28 0`, c.b, 1.6, .5); }
    return s;
  },
  ferris(W, H, r, c) {
    const cx = W * .74, R = Math.min(W, H) * .3, cy = H - R - 60; let s = stars(W, H, r, c, 40, .5);
    s += tube(`M${f1(cx)} ${f1(cy - R)}a${f1(R)} ${f1(R)} 0 1 0 .1 0`, c.a, 2.6) + tube(`M${f1(cx)} ${f1(cy - R * .78)}a${f1(R * .78)} ${f1(R * .78)} 0 1 0 .1 0`, c.b, 1.6, .7);
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; s += thin(`M${f1(cx)} ${f1(cy)}L${f1(cx + R * Math.cos(a))} ${f1(cy + R * Math.sin(a))}`, c.f, 1.4, .6); s += dot(cx + R * Math.cos(a), cy + R * Math.sin(a) + 12, 5, k % 2 ? c.b : c.w, .9); }
    s += tube(`M${f1(cx - R * .55)} ${H}L${f1(cx)} ${f1(cy)}L${f1(cx + R * .55)} ${H}`, c.a, 2.2, .8) + dot(cx, cy, 7, c.w);
    return s + skylineArt(W * .48, H, r, c, H, .12) + thin(`M0 ${H - 1}H${W}`, c.a, 2, .5);
  },
  bamboo(W, H, r, c) {
    let s = '';
    const xs = []; for (let i = 0; i < 4; i++) xs.push(W * (.03 + i * .07 + r() * .03)), xs.push(W * (.97 - i * .07 - r() * .03));
    xs.forEach((x, i) => { const lean = (r() - .5) * 40, col = i % 2 ? c.a : c.b, o = .55 + r() * .45; s += tube(`M${f1(x)} ${H + 10}L${f1(x + lean)} -10`, col, 3, o);
      for (let y = H - 80 - r() * 60; y > 0; y -= 110 + r() * 40) { const xx = x + lean * (1 - y / H); s += thin(`M${f1(xx - 9)} ${f1(y)}h18`, c.w, 2, .6 * o); if (r() < .45) { const dir = r() < .5 ? -1 : 1; s += tube(`M${f1(xx)} ${f1(y)}q${dir * 30} -18 ${dir * 70} -6q${-dir * 34} 4 ${-dir * 70} 6`, c.a, 1.6, .7 * o); } } });
    return s + stars(W, H, r, c, 20, .4);
  },
  bridge(W, H, r, c) {
    const dy = H * .74, t1 = W * .3, t2 = W * .7, ty = H * .36; let s = stars(W, H, r, c, 50, .45) + moon(W * .86, H * .14, 34, c);
    s += tube(`M0 ${f1(dy)}H${W}`, c.a, 3) + tube(`M${f1(t1)} ${f1(dy + 40)}V${f1(ty)}M${f1(t2)} ${f1(dy + 40)}V${f1(ty)}`, c.b, 3);
    s += tube(`M${f1(t1)} ${f1(ty)}Q${f1(W / 2)} ${f1(dy + 30)} ${f1(t2)} ${f1(ty)}M-10 ${f1(dy - 40)}Q${f1(t1 * .6)} ${f1(dy - 30)} ${f1(t1)} ${f1(ty)}M${W + 10} ${f1(dy - 40)}Q${f1(W - t1 * .6)} ${f1(dy - 30)} ${f1(t2)} ${f1(ty)}`, c.a, 2.2, .9);
    for (let x = t1 + 40; x < t2; x += 40) { const u = (x - t1) / (t2 - t1), y = ty + (dy + 30 - ty) * 2 * u * (1 - u) * 1; s += thin(`M${f1(x)} ${f1(y)}V${f1(dy)}`, c.f, 1.2, .55); }
    for (let k = 1; k < 7; k++) s += tube(`M${f1(r() * W * .9)} ${f1(dy + 20 + k * (H - dy) / 7)}h${f1(60 + r() * 140)}`, k % 2 ? c.a : c.b, 1.6, .7 - k * .07);
    return s;
  },
  lighthouse(W, H, r, c) {
    const x = W * .2, base = H * .9, top = H * .48, w0 = 70, w1 = 44; let s = stars(W, H, r, c, 50, .5);
    s += `<path d="M${f1(x)} ${f1(top - 10)}L${f1(W * 1.05)} ${f1(top - 120)}L${f1(W * 1.05)} ${f1(top + 70)}Z" fill="${c.a}" opacity=".07"/>`;
    s += tube(`M${f1(x - w0 / 2)} ${f1(base)}L${f1(x - w1 / 2)} ${f1(top)}H${f1(x + w1 / 2)}L${f1(x + w0 / 2)} ${f1(base)}`, c.w, 2.6);
    for (let k = 1; k < 4; k++) { const y = base - (base - top) * k / 4, ww = w0 + (w1 - w0) * k / 4; s += tube(`M${f1(x - ww / 2)} ${f1(y)}h${f1(ww)}`, c.b, 2, .8); }
    s += tube(`M${f1(x - 26)} ${f1(top)}v-34h52v34M${f1(x - 32)} ${f1(top - 34)}L${f1(x)} ${f1(top - 62)}L${f1(x + 32)} ${f1(top - 34)}`, c.a, 2.4) + dot(x, top - 17, 9, c.w);
    s += tube(P(ridge(W * .45, base + 6, 40, 4, r)), c.f, 2, .7);
    for (let k = 0; k < 4; k++) { const y = base + 10 + k * (H - base) / 4, pts = []; for (let xx = -20; xx <= W + 20; xx += 24) pts.push([xx, y + Math.sin(xx / 70 + k) * 5]); s += tube(P(pts), c.a, 1.6, .7 - k * .12); }
    return s;
  },
  rooftops(W, H, r, c) {
    let s = stars(W, H, r, c, 50, .45) + moon(W * .7, H * .16, 36, c), x = -20; const base = H;
    while (x < W) { const w = 90 + r() * 80, wall = 60 + r() * 70, roof = 40 + r() * 40, y0 = base - wall; s += tube(`M${f1(x)} ${f1(base)}V${f1(y0)}L${f1(x + w / 2)} ${f1(y0 - roof)}L${f1(x + w)} ${f1(y0)}V${f1(base)}`, r() < .5 ? c.a : c.b, 2.2, .85);
      if (r() < .6) s += `<rect x="${f1(x + w * .3)}" y="${f1(y0 + 18)}" width="${f1(w * .18)}" height="${f1(w * .18)}" rx="2" fill="${c.w}" opacity=".35"/>`;
      if (r() < .3) s += tube(`M${f1(x + w * .72)} ${f1(y0 - roof * .4)}v-26h14v${f1(26 - roof * .18)}`, c.f, 1.6, .7);
      x += w + 4; }
    const sy = H * .5; let pts = []; for (let k = 0; k <= 20; k++) { const u = k / 20; pts.push([W * u, sy + Math.sin(u * Math.PI) * 60 - 0]); }
    s += thin(P(pts), c.f, 1.2, .6); pts.forEach(([px, py], k) => { if (k % 2) s += dot(px, py + 8, 4, [c.a, c.b, c.w][k % 3], .9); });
    return s;
  },
  palms(W, H, r, c) {
    const hy = H * .78; let s = stars(W, H, r, c, 30, .4);
    s += tube(`M${f1(W * .62 - 90)} ${f1(hy)}a90 90 0 0 1 180 0`, c.b, 2.6) + `<circle cx="${f1(W * .62)}" cy="${f1(hy)}" r="170" fill="${c.b}" opacity=".06"/>`;
    for (let k = 0; k < 4; k++) s += thin(`M${f1(W * .62 - 80 + k * 8)} ${f1(hy + 14 + k * 12)}h${f1(160 - k * 16)}`, c.b, 2, f1((.6 - k * .12) * 100) / 100);
    s += tube(`M0 ${f1(hy)}H${W}`, c.a, 2.2, .8) + tube(`M${f1(W * .02)} ${H}Q${f1(W * .2)} ${f1(hy - 40)} ${f1(W * .42)} ${H}`, c.a, 2.4);
    [[W * .1, .9], [W * .24, 1.1], [W * .33, .8]].forEach(([x, k]) => { const tx = x + 50 * k, ty = H - 380 * k; s += tube(`M${f1(x)} ${f1(H - 40)}Q${f1(x - 10)} ${f1(H - 200 * k)} ${f1(tx)} ${f1(ty)}`, c.w, 3, .85);
      for (let i = 0; i < 6; i++) { const a = -2.6 + i * .9, l = 90 * k; s += tube(`M${f1(tx)} ${f1(ty)}q${f1(Math.cos(a) * l * .6)} ${f1(Math.sin(a) * l * .6 - 30)} ${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l * .5 + 30)}`, i % 2 ? c.a : c.b, 2.2, .85); } });
    return s;
  },
  meteors(W, H, r, c) { let s = stars(W, H, r, c, 120, .8); s += tube(P(ridge(W, H * .9, H * .12, 6, r)), c.a, 2.6); return s; },
  fireflies(W, H, r, c) {
    let s = stars(W, H, r, c, 30, .45);
    for (let i = 0; i < 70; i++) { const x = r() * W, h = 30 + r() * 80, b = (r() - .5) * 40; s += tube(`M${f1(x)} ${H}q${f1(b * .3)} ${f1(-h * .6)} ${f1(b)} ${f1(-h)}`, i % 3 ? c.a : c.b, 1.6, .5 + r() * .4); }
    [[W * .1, 1.2], [W * .88, 1]].forEach(([x, k]) => { s += tube(`M${f1(x)} ${H}V${f1(H - 300 * k)}`, c.f, 3, .8); for (let i = 0; i < 9; i++) { const a = r() * 6.28, rr = 70 * k * (.4 + r() * .6); s += tube(`M${f1(x)} ${f1(H - 300 * k)}l${f1(Math.cos(a) * rr)} ${f1(Math.sin(a) * rr * .7 - 40)}`, c.b, 1.6, .6); } });
    return s;
  },
  rain(W, H, r, c) { return skylineArt(W, H, r, c, H, .42) + thin(`M0 ${H - 1}H${W}`, c.a, 2, .5); },
  aurora(W, H, r, c) { let s = stars(W, H, r, c, 90, .6); s += tube(P(ridge(W, H * .86, H * .18, 7, r)), c.f, 2.4, .8) + tube(P(ridge(W, H * .95, H * .1, 9, r)), c.a, 2.6); return s; },
  constellation(W, H, r, c) {
    let s = stars(W, H, r, c, 140);
    const figs = [[[0, 0], [1, .3], [2, .1], [2.6, .9], [1.7, 1.5], [1, .3]], [[0, 0], [.8, -.6], [1.7, -.2], [1.4, .7], [.4, .8], [0, 0], [1.7, -.2]], [[0, 1], [.5, 0], [1, 1], [0, .4], [1, .4], [0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1], [.5, 1.6], [1, 1]], [[0, .6], [.7, 0], [1.6, .4], [2.4, 0], [3, .7]]];
    const spots = [[.12, .14], [.78, .12], [.1, .72], [.84, .7], [.42, .9]];
    figs.forEach((f, i) => { const z = Math.min(W, H) * .07, [ox, oy] = spots[i], pts = f.map(([a, b]) => [W * ox + a * z, H * oy + b * z]); s += tube(P(pts), i % 2 ? c.b : c.a, 2); pts.forEach(([x, y]) => { s += dot(x, y, 3.6, c.w); }); });
    return s;
  },
  fireworks(W, H, r, c) { let s = stars(W, H, r, c, 40, .5) + skylineArt(W, H, r, c, H * .92, .14); for (let k = 0; k < 4; k++) s += tube(`M${f1(r() * W)} ${f1(H * .92 + 14 + k * 12)}h${f1(80 + r() * 160)}`, k % 2 ? c.a : c.b, 1.6, .6); return s; },
};
const DIM = { l: [1600, 1000], p: [900, 1600] };
const cache = {};
function svgOf(id, o, extra) {
  const s = SK[id]; if (!s || s.m === 'base') return '';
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
  let body = s.m === 'base' ? `<path d="M${W * .2} ${H * .64}C${W * .36} ${H * .2} ${W * .5} ${H * .9} ${W * .8} ${H * .36}" stroke="${c.a}" stroke-width="40" opacity=".18"/><path d="M${W * .2} ${H * .64}C${W * .36} ${H * .2} ${W * .5} ${H * .9} ${W * .8} ${H * .36}" stroke="${c.a}" stroke-width="14"/>` + `<circle cx="${W * .2}" cy="${H * .64}" r="30" fill="${c.w}"/><circle cx="${W * .8}" cy="${H * .36}" r="30" fill="${c.w}"/>` : ART[s.m](W, H, rng(id + 'l'), c) + frozen(s.m, W, H, c);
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
