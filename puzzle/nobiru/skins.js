/* にょろろんアナゴン（nobiru/） — the garden eels (this game's own skins, 2026-12-05). The character you play is a skin: 4 starters everyone
   has and 60 from the gacha (mixed with the shared characters, like ひとふでライン's own skins) — R 28 / SR 20 / SSR 8 / UR 4.
   A skin = a kind (16 patterns of garden eel: Anagon's orange-and-white bands, plain pastel, two-tone, sunset, thin bands, zigzag, waves,
   a back line, scales, checks, two lines, see-through, feathers, three colours, starry night, rainbow — never spots) × a colour.
   Everything is pixel art made in code. The eel is ONE tube: the body (its pattern runs round the bends) ends in a round head a little
   wider than the neck — the same pixels, the same outline, no seam — with a frontal face drawn on it (round eyes, a smile, cheeks)
   that looks the way it goes, and two small pectoral fins at the neck. The tail end sits in its burrow in the sand (the start cell).
   API (meta.js / board.js): list / starters / info(id) / name(id, lang) / rarity(id) / thumb(id) / pool(r) / layer(el, id)
     / tryOn(ctx, id) / close() / openPicker(ctx) / bookHtml(ctx) / wireBook(host, ctx, redraw) / t(key, lang)
     / look(id) → { id, kind, pal: {key: 0xRRGGBB}, pat(seg, x, y, t, u, v), tail, moving, shape } · face(id, face, dx, dy, t) → [[x, y, rgb]…]
     (pixels round the head's centre)
   ctx = { lang, owned() → {id:1}, worn() → id, wear(id), preview(id), openModal(html, cls), closeModal() } */
(function () {
'use strict';
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const li = lg => Math.max(0, L.indexOf(lg));
// names: ja, (Latin), zh, zh-TW, ko, ru, hi, ar
const NM = (ja, la, zh, tw, ko, ru, hi, ar) => [ja, la, zh, tw, ko, la, la, la, la, ru, la, la, hi, ar];
const KIND = {   // the internal keys stay (saved data names skins by them); the eels behind them are new (2026-12-05)
  nyoro: ['N', NM('アナゴン', 'Anagon', '阿纳贡', '阿納貢', '아나곤', 'Анагон', 'आनागोन', 'أناغون')],
  pyon: ['N', NM('モモアナ', 'Momoana', '桃桃鳗', '桃桃鰻', '모모아나', 'Момоана', 'मोमोआना', 'موموآنا')],
  wafu: ['N', NM('ココアナ', 'Kokoana', '可可鳗', '可可鰻', '코코아나', 'Кокоана', 'कोकोआना', 'كوكوآنا')],
  mozo: ['N', NM('ユウヒアナ', 'Yuhiana', '夕阳鳗', '夕陽鰻', '유히아나', 'Юхиана', 'युहिआना', 'يوهيآنا')],
  kuma: ['R', NM('ホソシマ', 'Hososhima', '细纹鳗', '細紋鰻', '호소시마', 'Хососима', 'होसोशिमा', 'هوسوشيما')],
  hebi: ['R', NM('ギザアナ', 'Gizaana', '锯齿鳗', '鋸齒鰻', '기자아나', 'Гидзаана', 'गिज़ाआना', 'غيزاآنا')],
  kaeru: ['R', NM('ナミアナ', 'Namiana', '波浪鳗', '波浪鰻', '나미아나', 'Намиана', 'नामिआना', 'ناميآنا')],
  kitsune: ['R', NM('セスジ', 'Sesuji', '背纹鳗', '背紋鰻', '세스지', 'Сэсудзи', 'सेसुजी', 'سيسوجي')],
  ryu: ['SR', NM('ウロコアナ', 'Urokoana', '鳞片鳗', '鱗片鰻', '우로코아나', 'Урокоана', 'उरोकोआना', 'أوروكوآنا')],
  densha: ['SR', NM('イチマツ', 'Ichimatsu', '格纹鳗', '格紋鰻', '이치마츠', 'Итимацу', 'इचिमात्सु', 'إيتشيماتسو')],
  robo: ['SR', NM('ラインアナ', 'Lineana', '双线鳗', '雙線鰻', '라인아나', 'Лайнана', 'लाइनआना', 'لاينآنا')],
  obake: ['SR', NM('スケアナ', 'Sukeana', '透明鳗', '透明鰻', '스케아나', 'Сукеана', 'सुकेआना', 'سوكيآنا')],
  tori: ['SR', NM('ハネアナ', 'Haneana', '羽纹鳗', '羽紋鰻', '하네아나', 'Ханеана', 'हानेआना', 'هانيآنا')],
  dango: ['SSR', NM('ミイロ', 'Miiro', '三色鳗', '三色鰻', '미이로', 'Миироу', 'मीइरो', 'مييرو')],
  hoshi: ['SSR', NM('ホシゾラ', 'Hoshizora', '星空鳗', '星空鰻', '호시조라', 'Хосидзора', 'होशिज़ोरा', 'هوشيزورا')],
  niji: ['UR', NM('ニジアナ', 'Nijiana', '彩虹鳗', '彩虹鰻', '니지아나', 'Нидзиана', 'निजिआना', 'نيجيآنا')],
};
// the colours: [hue, lightness, chroma, names] (soft, never the raw primaries: 2026 ユーザー「原色は目が疲れる」)
const COL = {
  yellow: [55, .79, .13, ['オレンジ', 'Orange', '橙', '橙', '오렌지', 'Naranja', 'Orange', 'Laranja', 'Orange', 'Оранжевый', 'Turuncu', 'Oranye', 'नारंगी', 'برتقالي']],   // (2026-12-05: the key stays for saved data; the colour is Anagon's orange)
  green: [150, .84, .11, ['グリーン', 'Green', '绿', '綠', '그린', 'Verde', 'Vert', 'Verde', 'Grün', 'Зелёный', 'Yeşil', 'Hijau', 'हरा', 'أخضر']],
  cyan: [205, .85, .09, ['シアン', 'Cyan', '青', '青', '시안', 'Cian', 'Cyan', 'Ciano', 'Cyan', 'Голубой', 'Camgöbeği', 'Sian', 'सियान', 'سماوي']],
  blue: [258, .8, .09, ['ブルー', 'Blue', '蓝', '藍', '블루', 'Azul', 'Bleu', 'Azul', 'Blau', 'Синий', 'Mavi', 'Biru', 'नीला', 'أزرق']],
  violet: [300, .8, .09, ['バイオレット', 'Violet', '紫', '紫', '바이올렛', 'Violeta', 'Violet', 'Violeta', 'Violett', 'Фиолетовый', 'Mor', 'Ungu', 'बैंगनी', 'بنفسجي']],
  pink: [350, .84, .09, ['ピンク', 'Pink', '粉', '粉', '핑크', 'Rosa', 'Rose', 'Rosa', 'Rosa', 'Розовый', 'Pembe', 'Merah muda', 'गुलाबी', 'وردي']],
  red: [28, .78, .11, ['コーラル', 'Coral', '珊瑚', '珊瑚', '코랄', 'Coral', 'Corail', 'Coral', 'Koralle', 'Коралловый', 'Mercan', 'Koral', 'मूंगा', 'مرجاني']],
  amber: [88, .86, .11, ['アンバー', 'Amber', '琥珀', '琥珀', '앰버', 'Ámbar', 'Ambre', 'Âmbar', 'Bernstein', 'Янтарный', 'Kehribar', 'Kuning', 'अंबर', 'كهرماني']],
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
const STARTERS = ['nyoro-yellow', 'pyon-pink', 'wafu-brown', 'mozo-green'];   // Anagon (orange bands) and Momoana (pink) lead
const GACHA_DEF = {
  nyoro: ['cyan', 'pink', 'violet'], pyon: ['white', 'cyan', 'amber'], wafu: ['yellow', 'red', 'white'], mozo: ['amber', 'cyan', 'violet'],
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
const PAGE_HUE = { white: 230, brown: 25, yellow: 28, amber: 22 };   // (2026-12-04 review) no yellow buttons: the cream and amber characters dress the app in rose and coral
function info(id) {
  const s = SK[id]; if (!s) return null;
  const [h, , C] = COL[s.c];
  const hue = PAGE_HUE[s.c] != null ? PAGE_HUE[s.c] : h;
  // (2026-12-05) the page is always the night aquarium's deep blue; the eel's own colour lights the accents
  const ah = { yellow: 48, amber: 40, brown: 35, white: 220 }[s.c] != null ? { yellow: 48, amber: 40, brown: 35, white: 220 }[s.c] : h;
  return { id, r: s.r, hue: ah, page: hex(oklchRgb(.2, .045, 258)), dark: 1, art: s.r !== 'N', moving: s.r === 'SSR' || s.r === 'UR', acc: hex(oklchRgb(.8, .12, ah)) };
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
  // (2026-12-05) eel patterns: bands, lines and waves only — never spots
  const band = (u, n, w) => md(u, n) < w;
  const PAT = {
    nyoro: (sg, x, y, tm, u, v) => band(u - 3, 15, 5) ? 'w' : v < -2.6 ? 'l' : 'b',
    pyon: (sg, x, y, tm, u, v) => v < -2.2 ? 'l' : v > 3 ? 'd' : 'b',
    wafu: (sg, x, y, tm, u, v) => v < -.5 ? 'w' : 'b',
    mozo: (sg, x, y, tm, u, v) => { const t2 = (Math.sin(u * .06) + 1) / 2; return v < -2.4 ? 'l' : [P.b, mix(P.b, P.a, .33), mix(P.b, P.a, .66), P.a][Math.min(3, Math.floor(t2 * 4))]; },
    kuma: (sg, x, y, tm, u, v) => band(u, 8, 2) ? 'd' : v < -2.4 ? 'l' : 'b',
    hebi: (sg, x, y, tm, u, v) => { const z = Math.abs(md(u, 10) - 5) * 1.2 - 3; return Math.abs(v - z) < .9 ? 'w' : 'b'; },
    kaeru: (sg, x, y, tm, u, v) => Math.abs(v - Math.sin(u * .42) * 2.4) < .9 ? 'l' : v < -3 ? 'l' : 'b',
    kitsune: (sg, x, y, tm, u, v) => Math.abs(v - 2.4) < 1 ? 'd' : v < -2.4 ? 'w' : 'b',
    ryu: (sg, x, y, tm, u, v) => { const row = Math.floor((v + 6) / 3), q = md(u + (row & 1) * 3, 6); return (q - 3) ** 2 + (md(v + 6, 3) - 3) ** 2 * 2 < 3 && q > 1 ? 'd' : v < -3 ? 'l' : 'b'; },
    densha: (sg, x, y, tm, u, v) => (Math.floor(u / 5) + (v > 0 ? 1 : 0)) % 2 ? 'w' : 'b',
    robo: (sg, x, y, tm, u, v) => Math.abs(Math.abs(v) - 2.4) < .8 ? 'w' : 'b',
    obake: (sg, x, y, tm, u, v) => Math.abs(v) < 1.8 ? 'w' : Math.abs(v - Math.sin(u * .3) * 3.2) < .7 ? 'l' : 'b',
    tori: (sg, x, y, tm, u, v) => md(u + v * 1.3, 9) < 2 ? 'l' : 'b',
    dango: (sg, x, y, tm, u, v) => [P.b, P.w, P.a][Math.floor(md(u, 30) / 10)],
    hoshi: (sg, x, y, tm, u, v) => { const q = md(u - v * 1.6 + Math.floor((tm || 0) * 4), 13); return q < 1 ? 'y' : q < 2 ? 'l' : v < -3 ? 'l' : 'b'; },   // night blue with thin shooting-star lines
    niji: (sg, x, y, tm, u, v) => rainbow((Math.floor(((u % 1e4) + 1e4) / 5) * 40 + Math.floor((tm || 0) * 3) * 40) % 360, Lb),   // bands of 5 pixels
  };
  const TAIL = {};   // every eel's tail stays in its burrow (the start cell: board.js draws the burrow)
  const SHAPE = {};   // one slim tube for every eel (board.js: EEL_HALF)
  return (looks[id] = { id, kind: k, pal: P, pat: PAT[k] || PAT.nyoro, tail: 'burrow', moving: s.r === 'SSR' || s.r === 'UR', shape: SHAPE[k] || null, head: k === 'dango' || k === 'niji' ? P.b : P.b, fin: P.l });
}
const rbCache = {};
function rainbow(h, Lb) { const k = Math.round(h / 6) * 6 % 360; return rbCache[k] || (rbCache[k] = oklchRgb(Math.min(.88, Lb - .02), .11, k)); }

/* ---------------------------------------------------------- the face (2026-12-05): drawn on the round head the body ends in (board.js)
   pixels round the head's centre (x, y from −7 to 7), upright; the eyes and mouth move 1 pixel the way it looks (dx, dy).
   face: 'n' normal · 'b' blink · 'h' happy · 's' surprised (a bonk / a dead end) · 'e' eating */
const faces = {};
function face(id, fc, dx, dy, tm) {
  const lk = look(id), P = lk.pal, ox = Math.max(-1, Math.min(1, dx | 0)), oy = Math.max(-1, Math.min(1, dy | 0));
  const key = id + fc + ox + oy; if (faces[key]) return faces[key];
  const o = [], put = (x, y, c) => o.push([x + ox, y + oy, typeof c === 'string' ? (P[c] != null ? P[c] : 0x2f2a36) : c]);
  const K = P.k;
  // round, small eyes with a white glint (つぶらな目), set wide
  for (const ex of [-4, 2]) {
    if (fc === 'b') { put(ex, -1, K); put(ex + 1, -1, K); }
    else if (fc === 'h' || fc === 'e') { put(ex, -1, K); put(ex + 1, -2, K); put(ex + 2, -1, K); }
    else if (fc === 's') { put(ex, -3, K); put(ex + 1, -3, K); put(ex, -2, K); put(ex + 1, -2, K); put(ex, -1, K); put(ex + 1, -1, K); put(ex, -3, 0xffffff); }
    else { put(ex, -2, K); put(ex + 1, -2, K); put(ex, -1, K); put(ex + 1, -1, K); put(ex, -2, 0xffffff); }
  }
  // cheeks
  put(-6, 1, 'c'); put(-5, 1, 'c'); put(4, 1, 'c'); put(5, 1, 'c');
  // the mouth: a small smile (happy: open, eating: round)
  if (fc === 'h') { put(-2, 1, K); put(-1, 2, K); put(0, 2, 'r'); put(1, 1, K); put(-1, 1, K); put(0, 1, K); }
  else if (fc === 'e') { put(-1, 1, K); put(0, 1, K); put(-1, 2, 'r'); put(0, 2, 'r'); put(-2, 2, K); put(1, 2, K); put(-1, 3, K); put(0, 3, K); }
  else if (fc === 's') { put(-1, 2, K); put(0, 2, K); put(-1, 3, K); put(0, 3, K); }
  else { put(-2, 1, K); put(-1, 2, K); put(0, 2, K); put(1, 1, K); }
  // the kind's colours wear different things on the head (none / a bow / a crown / a flower)
  const acc = ACC_OF(id), raw = (x, y, c) => o.push([x, y, c]);
  if (acc === 'bow') { const A = 0xf28da8, D = 0xc0587a; [[1, -8], [2, -8], [1, -7], [2, -7], [5, -8], [6, -8], [5, -7], [6, -7], [1, -6], [6, -6]].forEach(([x, y]) => raw(x, y, A)); [[3, -7], [4, -7], [3, -6], [4, -6]].forEach(([x, y]) => raw(x, y, D)); }
  else if (acc === 'crown') { const A = 0xf2c94c, D = 0xb8862b; [[-3, -7], [-2, -7], [-1, -7], [0, -7], [1, -7], [2, -7], [-3, -8], [-3, -9], [-1, -8], [0, -8], [-1, -9], [0, -9], [2, -8], [2, -9]].forEach(([x, y]) => raw(x, y, A)); raw(-1, -7, 0xe8708a); raw(0, -7, 0xe8708a); raw(-2, -7, D); raw(1, -7, D); }
  else if (acc === 'flower') { const A = 0xffffff, C = 0xf2c94c; [[-5, -8], [-3, -8], [-4, -9], [-4, -7]].forEach(([x, y]) => raw(x, y, A)); raw(-4, -8, C); }
  if (acc) { // their outline
    const has = new Set(o.filter(q => q[1] <= -6).map(q => q[0] + ',' + q[1])), out = [];
    for (const k2 of has) { const [x, y] = k2.split(',').map(Number); [[1, 0], [-1, 0], [0, -1]].forEach(([a, b2]) => { const q = (x + a) + ',' + (y + b2); if (!has.has(q) && y + b2 < -6) out.push([x + a, y + b2, P.o]); }); }
    o.unshift(...out);
  }
  return (faces[key] = o);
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

window.NobiSkins = { list, starters: STARTERS.slice(), info, name, kindName, rarity, thumb, pool, layer, tryOn, close, openPicker, bookHtml, wireBook, t, look, face, mix, KIND, COL };
})();
