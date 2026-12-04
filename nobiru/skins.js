/* のびのびニャロロン — the stretchy characters (this game's own skins, 2026-12). The character you play is a skin: 4 starters everyone has
   and 60 from the gacha (mixed with the shared characters, like ひとふでライン's own skins) — R 28 / SR 20 / SSR 8 / UR 4.
   A skin = a kind (16: cat-eared Nyoro, rabbit, dog, caterpillar, bear, snake, frog, fox, dragon, train, robot, ghost, chick,
   dango, starry, rainbow) × a colour. Everything is pixel art made in code: the head is a 16-pixel sprite (always upright, the eyes
   look where it goes), the body a tube with the kind's pattern, the tail end the kind's tip. The whole app takes the skin's hue.
   API (meta.js / board.js): list / starters / info(id) / name(id, lang) / rarity(id) / thumb(id) / pool(r) / layer(el, id)
     / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
     / look(id) → { id, kind, pal: {key: 0xRRGGBB}, pat(seg, x, y, t), tail, moving } · head(id, face, dx, dy, t) → [[x, y, rgb]…]
   ctx = { lang, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// names: ja, (Latin), zh, zh-TW, ko, ru, hi, ar
const NM = (ja, la, zh, tw, ko, ru, hi, ar) => [ja, la, zh, tw, ko, la, la, la, la, ru, la, la, hi, ar];
const KIND = {
  nyoro: ['N', NM('ニャロロン', 'Nyaroron', '喵罗伦', '喵羅倫', '냐로론', 'Няророн', 'न्यारोरोन', 'نيارورون')],
  pyon: ['N', NM('ピョンロ', 'Pyonro', '蹦罗', '蹦羅', '뿅로', 'Пьонро', 'प्योनरो', 'بيونرو')],
  wafu: ['N', NM('ワフロ', 'Wafuro', '汪罗', '汪羅', '와후로', 'Вафуро', 'वाफ़ुरो', 'وافورو')],
  mozo: ['N', NM('モゾリン', 'Mozorin', '蠕蠕林', '蠕蠕林', '모조린', 'Мозорин', 'मोज़ोरिन', 'موزورين')],
  kuma: ['R', NM('クマロン', 'Kumaron', '熊罗', '熊羅', '쿠마론', 'Кумарон', 'कुमारोन', 'كومارون')],
  hebi: ['R', NM('シュルル', 'Shururu', '嘶噜噜', '嘶嚕嚕', '슈루루', 'Шуруру', 'शुरुरु', 'شورورو')],
  kaeru: ['R', NM('ゲコリン', 'Gekorin', '呱琳', '呱琳', '게코린', 'Гекорин', 'गेकोरिन', 'غيكورين')],
  kitsune: ['R', NM('コンニョ', 'Konnyo', '狐妞', '狐妞', '콘뇨', 'Коньо', 'कोन्यो', 'كونيو')],
  ryu: ['SR', NM('タツロ', 'Tatsuro', '龙罗', '龍羅', '타츠로', 'Тацуро', 'तात्सुरो', 'تاتسورو')],
  densha: ['SR', NM('ガタゴン', 'Gatagon', '咔哒号', '咔噠號', '가타곤', 'Гатагон', 'गातागोन', 'غاتاغون')],
  robo: ['SR', NM('ロボロ', 'Roboro', '机罗', '機羅', '로보로', 'Роборо', 'रोबोरो', 'روبورو')],
  obake: ['SR', NM('フワロ', 'Fuwaro', '飘罗', '飄羅', '후와로', 'Фуваро', 'फ़ुवारो', 'فوارو')],
  tori: ['SR', NM('ピヨロ', 'Piyoro', '啾罗', '啾羅', '삐요로', 'Пиёро', 'पियोरो', 'بيورو')],
  dango: ['SSR', NM('ダンゴロ', 'Dangoro', '团子罗', '糰子羅', '당고로', 'Дангоро', 'दांगोरो', 'دانغورو')],
  hoshi: ['SSR', NM('キラロ', 'Kiraro', '闪罗', '閃羅', '키라로', 'Кираро', 'किरारो', 'كيرارو')],
  niji: ['UR', NM('ニジロ', 'Nijiro', '虹罗', '虹羅', '니지로', 'Нидзиро', 'निजिरो', 'نيجيرو')],
};
// the colours: [hue, lightness, chroma, names] (soft, never the raw primaries: 2026 ユーザー「原色は目が疲れる」)
const COL = {
  yellow: [92, .9, .12, ['クリーム', 'Cream', '奶油', '奶油', '크림', 'Crema', 'Crème', 'Creme', 'Creme', 'Кремовый', 'Krem', 'Krem', 'क्रीम', 'كريمي']],
  green: [150, .84, .11, ['グリーン', 'Green', '绿', '綠', '그린', 'Verde', 'Vert', 'Verde', 'Grün', 'Зелёный', 'Yeşil', 'Hijau', 'हरा', 'أخضر']],
  cyan: [205, .85, .09, ['シアン', 'Cyan', '青', '青', '시안', 'Cian', 'Cyan', 'Ciano', 'Cyan', 'Голубой', 'Camgöbeği', 'Sian', 'सियान', 'سماوي']],
  blue: [258, .8, .09, ['ブルー', 'Blue', '蓝', '藍', '블루', 'Azul', 'Bleu', 'Azul', 'Blau', 'Синий', 'Mavi', 'Biru', 'नीला', 'أزرق']],
  violet: [300, .8, .09, ['バイオレット', 'Violet', '紫', '紫', '바이올렛', 'Violeta', 'Violet', 'Violeta', 'Violett', 'Фиолетовый', 'Mor', 'Ungu', 'बैंगनी', 'بنفسجي']],
  pink: [350, .84, .09, ['ピンク', 'Pink', '粉', '粉', '핑크', 'Rosa', 'Rose', 'Rosa', 'Rosa', 'Розовый', 'Pembe', 'Merah muda', 'गुलाबी', 'وردي']],
  red: [28, .78, .11, ['コーラル', 'Coral', '珊瑚', '珊瑚', '코랄', 'Coral', 'Corail', 'Coral', 'Koralle', 'Коралловый', 'Mercan', 'Koral', 'मूंगा', 'مرجاني']],
  amber: [70, .82, .11, ['アンバー', 'Amber', '琥珀', '琥珀', '앰버', 'Ámbar', 'Ambre', 'Âmbar', 'Bernstein', 'Янтарный', 'Kehribar', 'Kuning', 'अंबर', 'كهرماني']],
  white: [250, .96, .012, ['スノー', 'Snow', '雪白', '雪白', '스노', 'Nieve', 'Neige', 'Neve', 'Schnee', 'Снежный', 'Kar', 'Salju', 'बर्फ़', 'ثلجي']],
  brown: [58, .68, .07, ['ココア', 'Cocoa', '可可', '可可', '코코아', 'Cacao', 'Cacao', 'Cacau', 'Kakao', 'Какао', 'Kakao', 'Kakao', 'कोको', 'كاكاو']],
};
const TX = {
  note: ['{g}で遊ぶキャラ。遊ぶ画面のキャラと、アプリの色が変わります。', 'The character you play in {g}: it changes who stretches on the board and the app’s colours.', '在{g}中操作的角色：会改变棋盘上的角色和应用的颜色。', '在{g}中操作的角色：會改變棋盤上的角色和應用程式的顏色。', '{g}에서 조종하는 캐릭터. 보드의 캐릭터와 앱 색이 바뀝니다.', 'El personaje que juegas en {g}: cambia quién se estira en el tablero y los colores.', 'Le personnage que vous jouez dans {g} : il change qui s’étire sur le plateau et les couleurs.', 'O personagem que você joga em {g}: muda quem se estica no tabuleiro e as cores.', 'Die Figur, die du in {g} spielst: Sie ändert, wer sich auf dem Brett streckt, und die Farben.', 'Персонаж, которым вы играете в «{g}»: меняет героя на поле и цвета приложения.', '{g} içinde oynadığın karakter: tahtada uzayanı ve renkleri değiştirir.', 'Karakter yang kamu mainkan di {g}: mengubah siapa yang memanjang di papan dan warnanya.', '{g} में आप जिस पात्र से खेलते हैं: बोर्ड पर खिंचने वाला और ऐप के रंग बदलते हैं।', 'الشخصية التي تلعب بها في {g}: تغيّر من يتمدد على اللوحة وألوان التطبيق.'],
  ga: ['にょろの仲間も出ます', 'Stretchy friends come out too', '也会抽到伸长的伙伴', '也會抽到伸長的夥伴', '늘어나는 친구들도 나와요', 'También salen amigos elásticos', 'Des amis élastiques sortent aussi', 'Também saem amigos elásticos', 'Auch dehnbare Freunde sind dabei', 'Выпадают и тянучие друзья', 'Uzayan arkadaşlar da çıkar', 'Teman yang memanjang juga keluar', 'खिंचने वाले दोस्त भी निकलते हैं', 'يظهر أصدقاء متمددون أيضًا'],
  start: ['はじめから', 'Starter', '初始', '初始', '기본', 'Inicial', 'De départ', 'Inicial', 'Start', 'Базовый', 'Başlangıç', 'Awal', 'शुरुआती', 'أساسي'],
  title: ['にょろ', 'Nyoros', '伸长伙伴', '伸長夥伴', '뇨로', 'Nyoros', 'Nyoros', 'Nyoros', 'Nyoros', 'Ньоро', 'Nyorolar', 'Nyoro', 'न्योरो', 'نيورو'],
  pick: ['にょろを選ぶ', 'Choose a Nyoro', '选择伙伴', '選擇夥伴', '뇨로 고르기', 'Elegir Nyoro', 'Choisir un Nyoro', 'Escolher Nyoro', 'Nyoro wählen', 'Выбрать Ньоро', 'Nyoro seç', 'Pilih Nyoro', 'न्योरो चुनें', 'اختر نيورو'],
  owned: ['{n}/{m}体', '{n}/{m}', '{n}/{m}只', '{n}/{m}隻', '{n}/{m}마리', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}', '{n}/{m}'],
  try: ['使ってみる', 'Try it', '试试看', '試試看', '써 보기', 'Probar', 'Essayer', 'Experimentar', 'Ausprobieren', 'Попробовать', 'Dene', 'Coba', 'आज़माएँ', 'جرّبها'],
  wear: ['この子にする', 'Pick this one', '就选它', '就選牠', '이 아이로', 'Elegir este', 'Choisir celui-ci', 'Escolher este', 'Diesen nehmen', 'Выбрать', 'Bunu seç', 'Pilih ini', 'इसे चुनें', 'اختر هذا'],
  back: ['もどす', 'Undo', '还原', '還原', '되돌리기', 'Deshacer', 'Annuler', 'Desfazer', 'Zurück', 'Вернуть', 'Geri al', 'Kembalikan', 'वापस', 'تراجع'],
  close: ['閉じる', 'Close', '关闭', '關閉', '닫기', 'Cerrar', 'Fermer', 'Fechar', 'Schließen', 'Закрыть', 'Kapat', 'Tutup', 'बंद करें', 'إغلاق'],
  moving: ['動く', 'Moves', '会动', '會動', '움직임', 'Animado', 'Animé', 'Animado', 'Bewegt', 'Анимация', 'Hareketli', 'Bergerak', 'चलता', 'متحرك'],
};
const t = (k, lg, v) => { let s = (TX[k] || [k])[li(lg)] || (TX[k] || [k])[1] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------- the list
const STARTERS = ['nyoro-yellow', 'pyon-white', 'wafu-brown', 'mozo-green'];
const GACHA_DEF = {
  nyoro: ['cyan', 'pink', 'violet'], pyon: ['pink', 'cyan', 'amber'], wafu: ['yellow', 'red', 'white'], mozo: ['amber', 'cyan', 'violet'],
  kuma: ['brown', 'white', 'pink', 'amber'], hebi: ['green', 'violet', 'red', 'cyan'], kaeru: ['green', 'yellow', 'pink', 'blue'], kitsune: ['amber', 'white', 'violet', 'cyan'],
  ryu: ['green', 'red', 'blue', 'yellow'], densha: ['green', 'red', 'blue', 'amber'], robo: ['white', 'cyan', 'pink', 'amber'], obake: ['white', 'violet', 'cyan', 'pink'], tori: ['yellow', 'pink', 'cyan', 'white'],
  dango: ['pink', 'green', 'amber', 'violet'], hoshi: ['blue', 'violet', 'cyan', 'pink'], niji: ['white', 'pink', 'cyan', 'yellow'],
};
const SK = {};
STARTERS.forEach(id => { const [k, c] = id.split('-'); SK[id] = { id, k, c, r: 'N' }; });
for (const k in GACHA_DEF) GACHA_DEF[k].forEach(c => { const id = k + '-' + c; SK[id] = { id, k, c, r: KIND[k][0] === 'N' ? 'R' : KIND[k][0] }; });
const list = Object.keys(SK);
// each kind's colours wear different things (none / a bow / a crown (a scarf where the head's top is taken) / a flower): the order of the kind's list
const ACCS = ['', 'bow', 'crown', 'flower'];
const ACC_OF = id => { const s = SK[id]; if (!s) return ''; const of = list.filter(x => SK[x].k === s.k); return ACCS[of.indexOf(id) % ACCS.length]; };
const GACHA = list.filter(id => SK[id].r !== 'N');
const rarity = id => SK[id] ? SK[id].r : 'R';
const pool = r => GACHA.filter(id => SK[id].r === r);
const CJK = { ja: 1, zh: 1, 'zh-TW': 1 };
function name(id, lg) {
  const s = SK[id]; if (!s) return '';
  const kn = KIND[s.k][1][li(lg)], cn = COL[s.c][3][li(lg)];
  return CJK[lg] ? `${kn}（${cn}）` : `${kn} (${cn})`;
}
const kindName = (id, lg) => SK[id] ? KIND[SK[id].k][1][li(lg)] : '';

// ---------------------------------------------------------- colours
function oklchRgb(L0, C0, h) {
  const hr = h * Math.PI / 180;
  for (let c = C0; c >= 0; c -= .004) {
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l = (L0 + .3963377774 * a + .2158037573 * b) ** 3, m = (L0 - .1055613458 * a - .0638541728 * b) ** 3, s = (L0 - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (lin.every(v => v >= -.0005 && v <= 1.0005) || c <= .004) return lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255); }).reduce((a, x) => a * 256 + x, 0);
  }
  return 0x888888;
}
const hex = n => '#' + n.toString(16).padStart(6, '0');
const PAGE_HUE = { white: 230, brown: 25, yellow: 345, amber: 22 };   // (2026-12-04 review) no yellow buttons: the cream and amber characters dress the app in rose and coral
function info(id) {
  const s = SK[id]; if (!s) return null;
  const [h, , C] = COL[s.c];
  const hue = PAGE_HUE[s.c] != null ? PAGE_HUE[s.c] : h;
  return { id, r: s.r, hue, page: hex(oklchRgb(.18, C < .02 ? .01 : .03, hue)), dark: 1, art: s.r !== 'N', moving: s.r === 'SSR' || s.r === 'UR', acc: hex(oklchRgb(.82, .12, hue)) };
}

// ---------------------------------------------------------- the look: palette, body pattern, tail tip
const looks = {};
function look(id) {
  if (looks[id]) return looks[id];
  const s = SK[id] || SK[STARTERS[0]];
  const [h, Lb, C] = COL[s.c];
  const P = {
    b: oklchRgb(Lb, C, h), l: oklchRgb(Math.min(.97, Lb + .07), C * .6, h), d: oklchRgb(Lb - .13, C * 1.05, h), o: oklchRgb(.34, Math.max(.03, C * .55), h),
    a: oklchRgb(Lb - .06, Math.max(.06, C), (h + 38) % 360), w: oklchRgb(.97, .015, h), k: 0x2f2a36, c: oklchRgb(.8, .1, 8), r: oklchRgb(.66, .16, 20),
    g: oklchRgb(.9, .05, 220), y: oklchRgb(.88, .13, 90), n: oklchRgb(.68, .1, 55),
  };
  if (s.c === 'white') { P.d = oklchRgb(.85, .02, 250); P.o = oklchRgb(.42, .03, 260); P.a = oklchRgb(.86, .06, 350); }
  if (s.k === 'hoshi') { P.b = oklchRgb(.5, .1, h); P.l = oklchRgb(.58, .1, h); P.d = oklchRgb(.4, .09, h); P.o = oklchRgb(.24, .06, h); P.a = oklchRgb(.94, .08, 95); }
  if (s.k === 'densha') { P.w = oklchRgb(.97, .01, 90); }
  const k = s.k;
  // the body's pattern: a palette key (or an rgb number) for an inside pixel of segment seg at x, y (0–15 in its cell); t = time (s)
  const H = (a, b, c) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0;
  // u = how far along the body (pixels from the tail), v = across the tube (−6 … 6), so a pattern follows the bends
  const md = (a, n) => ((a % n) + n) % n;
  const PAT = {
    nyoro: (sg, x, y, tm, u, v) => md(u, 11) < 2 && Math.abs(v) < 4.5 ? 'd' : Math.abs(v) < 1.6 ? 'l' : 'b',
    pyon: (sg, x, y, tm, u, v) => (md(u - 8, 24) - 4) ** 2 + v * v < 5 ? 'w' : 'b',
    wafu: (sg, x, y, tm, u, v) => { const q = Math.floor((u + 6) / 22); return (H(q, 3, 1) % 3 === 0) && (md(u + 6, 22) - 9) ** 2 + (v - 1.5) ** 2 < 14 ? 'd' : 'b'; },
    mozo: (sg, x, y, tm, u, v) => Math.abs(Math.abs(v) - 4.6) < 1 && md(u, 8) < 2 ? 'd' : md(u, 16) < 8 ? 'a' : 'b',
    kuma: (sg, x, y, tm, u, v) => Math.abs(v) < 2.2 ? 'l' : 'b',
    hebi: (sg, x, y, tm, u, v) => { const k = Math.abs(md(u, 12) - 6) + Math.abs(v) * 1.1; return k < 2 ? 'l' : k < 4.5 ? 'a' : 'b'; },
    kaeru: (sg, x, y, tm, u, v) => { const q = Math.floor(u / 7), sv = (H(q, 9, 2) % 7) - 3, su = q * 7 + 3.5; return (u - su) ** 2 + (v - sv) ** 2 < 3 ? 'd' : 'b'; },
    kitsune: (sg, x, y, tm, u, v) => Math.abs(v) < 2 ? 'w' : md(u, 18) < 2 && Math.abs(v) > 3 ? 'd' : 'b',
    ryu: (sg, x, y, tm, u, v) => Math.abs(v) < 2.2 ? (md(u, 4) < 1 ? 'l' : 'w') : (md(u + (v > 0 ? 3 : 0), 6) < 1 ? 'd' : 'b'),
    densha: (sg, x, y, tm, u, v) => { const k = md(u, 16); return k < 1.2 ? 'd' : (k > 3.5 && k < 12.5 && Math.abs(v) < 3) ? (Math.abs(v) > 2 || k < 4.5 ? 'w' : 'g') : Math.abs(v) > 4.2 ? 'a' : 'b'; },
    robo: (sg, x, y, tm, u, v) => { const k = md(u, 16); return k < 1 ? 'd' : (Math.abs(k - 8) < 1 && Math.abs(Math.abs(v) - 3.5) < 1) ? 'w' : Math.abs(v) < .8 ? 'a' : 'b'; },
    obake: (sg, x, y, tm, u, v) => Math.abs(v - Math.sin(u * .4) * 2.5) < 1 ? 'l' : 'b',
    tori: (sg, x, y, tm, u, v) => md(u + Math.abs(v) * 1.4, 9) < 1.6 ? 'l' : 'b',
    dango: (sg, x, y, tm, u, v) => { const k = Math.floor(md(u, 48) / 16), c = [0xf5b8c8, 0xfbf3e4, 0xb8dca8][k]; return (md(u, 16) - 5) ** 2 + (v - 2.5) ** 2 < 3 ? 0xffffff : c; },
    hoshi: (sg, x, y, tm, u, v) => { const q = H(Math.floor(u), Math.round(v * 2), 5); return q % 29 === 0 ? (((q >> 8) + Math.floor((tm || 0) * 3)) % 4 === 0 ? 'b' : 'a') : q % 67 === 0 ? 'w' : 'b'; },
    niji: (sg, x, y, tm, u, v) => rainbow((Math.floor(((u % 1e4) + 1e4) / 4) * 30 + Math.floor((tm || 0) * 3) * 30) % 360, Lb),   // bands of 4 pixels (pixel art, not a smooth gradient)
  };
  const TAIL = { nyoro: 'tip', pyon: 'pom', wafu: 'wag', mozo: 'none', kuma: 'pom', hebi: 'point', kaeru: 'none', kitsune: 'brush', ryu: 'point', densha: 'lamp', robo: 'plug', obake: 'wisp', tori: 'feather', dango: 'stick', hoshi: 'star', niji: 'point' };
  // (2026-12-04 review「形の差を大きく」) the body's shape by kind: w = thicker (+) / thinner (−) than the 11-pixel tube, and beads (a
  // period of bp pixels, ba pixels in and out: dango's balls, the caterpillar's rings)
  const SHAPE = { kuma: { w: .9 }, dango: { w: .4, bp: 16, bo: 8, ba: 1.4 }, mozo: { w: .2, bp: 8, bo: 4, ba: .8 }, hebi: { w: -1.3 }, tori: { w: -.6 }, densha: { w: .7 }, robo: { w: .5 }, obake: { w: .3, bp: 22, bo: 0, ba: .7 }, kaeru: { w: .5 }, ryu: { w: -.3, bp: 6, bo: 3, ba: .5 } };
  return (looks[id] = { id, kind: k, pal: P, pat: PAT[k] || PAT.nyoro, tail: TAIL[k] || 'tip', moving: s.r === 'SSR' || s.r === 'UR', shape: SHAPE[k] || null });
}
const rbCache = {};
function rainbow(h, Lb) { const k = Math.round(h / 6) * 6 % 360; return rbCache[k] || (rbCache[k] = oklchRgb(Math.min(.88, Lb - .02), .11, k)); }

/* ---------------------------------------------------------- the head (pixel sprite, upright; cell pixels 0–15, the face looks dx, dy)
   face: 'n' normal · 'b' blink · 'h' happy · 's' surprised (a bonk / a dead end) · 'e' eating */
const heads = {};
function head(id, face, dx, dy, tm) {
  const lk = look(id), anim = lk.kind === 'niji' || lk.kind === 'hoshi';
  const key = id + face + dx + dy + (anim ? Math.floor((tm || 0) * 3) % 12 : '');
  if (heads[key]) return heads[key];
  const P = lk.pal, k = lk.kind, G = new Map();
  const put = (x, y, c) => G.set(x + ',' + y, c), del = (x, y) => G.delete(x + ',' + y), has = (x, y) => G.has(x + ',' + y);
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
  // ears and things behind the head first
  if (k === 'nyoro' || k === 'kitsune') { const tall = k === 'kitsune' ? 1 : 0; for (const s of [0, 1]) { const X = x => s ? 15 - x : x; for (let y = -2 - tall; y <= 2; y++) for (let x = 1; x <= 1 + (y + 3 + tall); x++) if (x <= 6) put(X(x), y, 'b'); put(X(3), 0, 'c'); put(X(3), 1, 'c'); put(X(4), 1, 'c'); if (k === 'kitsune') { put(X(1), -3, 'o'); put(X(1), -2, 'd'); } } }
  if (k === 'pyon') for (const x0 of [3, 10]) { rect(x0, -6, x0 + 2, 1, 'b'); del(x0, -6); del(x0 + 2, -6); rect(x0 + 1, -5, x0 + 1, 0, 'c'); }
  if (k === 'kuma') for (const x0 of [1, 11]) { rect(x0, -2, x0 + 3, 1, 'b'); del(x0, -2); del(x0 + 3, -2); put(x0 + 1, -1, 'c'); put(x0 + 2, -1, 'c'); put(x0 + 1, 0, 'c'); put(x0 + 2, 0, 'c'); }
  if (k === 'mozo') for (const s of [0, 1]) { const X = x => s ? 15 - x : x; put(X(5), 0, 'o'); put(X(4), -1, 'o'); put(X(4), -2, 'o'); rect(X(s ? 4 : 2), -5, X(s ? 2 : 4), -3, 'a'); }
  if (k === 'ryu') for (const s of [0, 1]) { const X = x => s ? 15 - x : x; put(X(3), 0, 'y'); put(X(3), -1, 'y'); put(X(2), -2, 'y'); put(X(2), -3, 'y'); put(X(1), -3, 'y'); }
  if (k === 'robo') { rect(7, -2, 8, 0, 'd'); rect(6, -5, 9, -3, 'r'); del(6, -5); del(9, -5); }
  if (k === 'tori') { rect(7, -3, 8, 0, 'a'); put(6, -2, 'a'); put(9, -1, 'a'); put(5, -1, 'a'); }
  if (k === 'kaeru') for (const x0 of [1, 10]) { rect(x0, -2, x0 + 4, 3, 'b'); del(x0, -2); del(x0 + 4, -2); }
  if (k === 'wafu') for (const x0 of [-1, 14]) { rect(x0, 2, x0 + 2, 9, 'd'); del(x0 === -1 ? x0 : x0 + 2, 9); }
  if (k === 'hoshi') { put(7, -3, 'a'); put(8, -3, 'a'); rect(6, -2, 9, -1, 'a'); put(5, -2, 'a'); put(10, -2, 'a'); put(7, 0, 'a'); put(8, 0, 'a'); }
  if (k === 'obake') { put(6, 0, 'b'); put(9, 0, 'b'); }
  // the face
  rect(1, 1, 14, 14, 'b'); [[1, 1], [2, 1], [1, 2], [14, 1], [13, 1], [14, 2], [1, 14], [14, 14]].forEach(([x, y]) => del(x, y));
  if (k === 'kaeru') { rect(2, 0, 4, 2, 'b'); rect(11, 0, 13, 2, 'b'); }
  if (k === 'densha') { rect(3, 3, 12, 8, 'g'); rect(3, 3, 12, 3, 'w'); rect(1, 12, 14, 13, 'a'); put(3, 11, 'y'); put(12, 11, 'y'); }
  if (k === 'robo') { rect(2, 5, 13, 9, 'o'); put(2, 3, 'd'); put(13, 3, 'd'); }
  if (k === 'kitsune') { rect(2, 9, 13, 14, 'w'); del(2, 14); del(13, 14); }
  if (k === 'wafu' || k === 'kuma') { rect(5, 9, 10, 13, 'l'); del(5, 13); del(10, 13); }
  if (k === 'niji') { for (let x = 1; x <= 14; x++) put(x, 1, rainbow((x * 26 + (tm || 0) * 50) % 360, .88)); for (let x = 2; x <= 13; x++) put(x, 2, rainbow((x * 26 + 40 + (tm || 0) * 50) % 360, .9)); }
  // (2026-12-04 review「64体は色違いで見分けにくい」) the colours of one kind also differ in shape: each wears its own thing on the head
  const acc = ACC_OF(id), CENTER = k === 'robo' || k === 'tori' || k === 'hoshi';
  if (acc === 'bow') { const A = 0xf28da8, D = 0xc0587a; rect(10, -1, 11, 1, A); rect(13, -1, 14, 1, A); put(12, 0, D); put(11, 0, D); put(13, 0, D); put(12, 1, D); put(10, 2, A); put(14, 2, A); }
  else if (acc === 'crown' && !CENTER) { const A = 0xf2c94c, D = 0xb8862b; rect(5, -1, 10, 1, A); put(5, -2, A); put(5, -3, A); put(7, -2, A); put(8, -2, A); put(7, -3, A); put(8, -3, A); put(10, -2, A); put(10, -3, A); put(6, 0, D); put(9, 0, D); put(7, 0, 0xe8708a); put(8, 0, 0xe8708a); }
  else if (acc === 'flower') { const A = 0xffffff, C = 0xf2c94c; put(1, -1, A); put(3, -1, A); put(2, -2, A); put(2, 0, A); put(2, -1, C); put(2, 1, 0x6fbf73); put(2, 2, 0x6fbf73); }
  else if (acc === 'scarf' || (acc === 'crown' && CENTER)) { const A = 0x6fb7e8, D = 0x3f86c0; rect(1, 13, 14, 14, A); for (let x = 2; x <= 14; x += 3) put(x, 14, D); rect(11, 15, 13, 17, A); put(12, 17, D); }
  // eyes (two pixels wide), the cheeks, the mouth
  const ex = [4, 10], ey = k === 'kaeru' ? 1 : k === 'densha' ? 5 : 6, ox = Math.max(-1, Math.min(1, dx | 0)), oy = Math.max(-1, Math.min(1, dy | 0));
  const eyeC = k === 'robo' ? 'g' : 'k';
  for (const x0 of ex) {
    const X = x0 + ox, Y = ey + oy;
    if (face === 'b') rect(X, Y + 2, X + 1, Y + 2, eyeC);
    else if (face === 'h' || face === 'e') { put(X - 1, Y + 2, eyeC); put(X, Y + 1, eyeC); put(X + 1, Y + 1, eyeC); put(X + 2, Y + 2, eyeC); }
    else if (face === 's') { rect(X, Y, X + 1, Y + 2, eyeC); put(X - 1, Y + 1, 'w'); put(X + 2, Y + 1, 'w'); }
    else { rect(X, Y, X + 1, Y + 2, eyeC); put(X, Y, 'w'); }
  }
  if (k !== 'robo' && k !== 'densha') { put(2, 10, 'c'); put(3, 10, 'c'); put(12, 10, 'c'); put(13, 10, 'c'); }
  const my = k === 'densha' ? 10 : 11;
  if (k === 'tori') { rect(7, 9, 8, 10, 'a'); put(7, 11, 'a'); put(8, 11, 'a'); }
  else if (face === 'h' || face === 'e') { rect(6, my, 9, my + 1, 'k'); put(7, my + 1, 'r'); put(8, my + 1, 'r'); }
  else if (face === 's') { rect(7, my, 8, my + 1, 'k'); }
  else if (k === 'wafu' || k === 'kuma') { rect(7, 9, 8, 9, 'k'); put(6, my, 'k'); put(9, my, 'k'); put(7, my + 1, 'k'); put(8, my + 1, 'k'); }
  else { put(6, my, 'k'); put(9, my, 'k'); put(7, my + 1, 'k'); put(8, my + 1, 'k'); }
  if (k === 'hebi' && face !== 's' && face !== 'b') { put(7, my + 2, 'r'); put(8, my + 2, 'r'); }
  if (face === 's') { put(15, 2, 'g'); put(15, 3, 'g'); put(14, 3, 'g'); }
  // outline round everything, then light the top-left edges and shade the bottom-right ones
  const out = [];
  const keys = [...G.keys()];
  const filled = new Set(keys);
  keys.forEach(s => { const [x, y] = s.split(',').map(Number); for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (x + ax) + ',' + (y + ay); if (!filled.has(q) && !G.has(q)) { G.set(q, 'O'); } } });
  for (const [s, c] of G) {
    const [x, y] = s.split(',').map(Number);
    let rgb = c === 'O' ? P.o : typeof c === 'number' ? c : P[c];
    if (c === 'b' || c === 'w' || c === 'l') { const up = G.get(x + ',' + (y - 1)), dn = G.get(x + ',' + (y + 1)), lf = G.get((x - 1) + ',' + y), rt = G.get((x + 1) + ',' + y);
      if (up === 'O' || lf === 'O') rgb = mix(rgb, 0xffffff, .4); else if (dn === 'O' || rt === 'O') rgb = mix(rgb, P.o, .22); }
    out.push([x, y, rgb]);
  }
  return (heads[key] = out);
}
function mix(a, b, f) { const r = ((a >> 16) & 255) * (1 - f) + ((b >> 16) & 255) * f, g = ((a >> 8) & 255) * (1 - f) + ((b >> 8) & 255) * f, bl = (a & 255) * (1 - f) + (b & 255) * f; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); }

// ---------------------------------------------------------- thumbnails (the board draws a little coiled character)
const thumbs = {};
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  if (!window.NobiBoard || !NobiBoard.portrait) return '';
  return (thumbs[id] = NobiBoard.portrait(id, 112));
}

// ---------------------------------------------------------- the home's backdrop: a soft pixel pattern of the character's colour
function tileUrl(id) {
  const lk = look(id), cv = document.createElement('canvas'); cv.width = cv.height = 40; const x = cv.getContext('2d');
  const c = n => '#' + n.toString(16).padStart(6, '0');
  x.globalAlpha = .16; x.fillStyle = c(lk.pal.b);
  [[4, 6], [24, 26]].forEach(([X, Y]) => { x.fillRect(X + 1, Y, 3, 1); x.fillRect(X, Y + 1, 5, 2); x.fillRect(X + 1, Y + 3, 3, 1); });
  x.globalAlpha = .1; x.fillStyle = c(lk.pal.a); [[26, 8], [8, 28]].forEach(([X, Y]) => { x.fillRect(X, Y, 2, 2); });
  return cv.toDataURL();
}
function layer(el, id) {
  if (!el) return;
  const I = info(id);
  if (!I || !I.art) { el.innerHTML = ''; el.dataset.hsk = ''; return; }
  if (el.dataset.hsk === id) return; el.dataset.hsk = id;
  el.innerHTML = `<i class="nsk-art" style="position:absolute;inset:0;background-image:url(${tileUrl(id)});background-size:120px 120px;image-rendering:pixelated"></i>`;
}

// ---------------------------------------------------------- the picker, the book, trying on
const ORDER = ['N', 'UR', 'SSR', 'SR', 'R'];
const sorted = own => list.slice().sort((a, b) => (own[b] ? 1 : 0) - (own[a] ? 1 : 0) || ORDER.indexOf(rarity(a)) - ORDER.indexOf(rarity(b)) || list.indexOf(a) - list.indexOf(b));
const rarTag = (id, lg) => rarity(id) === 'N' ? `<span class="hsk-st">${esc(t('start', lg))}</span>` : `<span class="rar ${rarity(id)}">${rarity(id)}</span>`;
function gridHtml(ctx, attr) {
  const lg = ctx.lang, own = ctx.owned(), cur = ctx.worn();
  return `<div class="hsk-grid nsk-grid">${sorted(own).map(id => `<button type="button" class="hsk-pick${own[id] ? '' : ' lock'}${id === cur ? ' on' : ''}" ${attr}="${id}" ${own[id] ? '' : 'disabled'}><img src="${own[id] ? thumb(id) : ''}" alt="" decoding="async"${own[id] ? '' : ' hidden'}>${own[id] ? '' : '<span class="hsk-lk"></span>'}<span class="hsk-nm">${rarTag(id, lg)}${info(id).moving && own[id] ? `<em>${esc(t('moving', lg))}</em>` : ''}<b>${own[id] ? esc(name(id, lg)) : '？？？'}</b></span></button>`).join('')}</div>`;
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

window.NobiSkins = { list, starters: STARTERS.slice(), info, name, kindName, rarity, thumb, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, look, head, mix, KIND, COL };
})();
