/* =====================================================================
   World Board Game Atlas — AI bosses & table talk: the roster
   One boss per 3 AI levels of every game (Lv.1–3, 4–6, …), modelled on the
   game's homeland or a person from its history; the strongest is UR.
     AtlasNPC.LEVELS[game]   the game's AI levels (as on the portal's board card)
     AtlasNPC.BOSSES[game]   [{ v: voice, m: 3D model spec (avatars/sp-boss.js), n: names }]
     AtlasNPC.band(game, lv) → index of the boss for that level (0 = Lv.1–3)
     AtlasNPC.tier(game, lv) → the avatar a win gives: 0 N / 1 R / 2 SR (Lv.1 N, Lv.2 R, Lv.3 SR, Lv.4 N …), −1 = nothing
     AtlasNPC.CEL[game]      the last level people play; the levels above are celestial (no rewards; their boss is a gacha-only UR)
     AtlasNPC.VOICE[species] the voice of the 50 gacha creatures when they talk at the table
   Titles, lines and trivia (14 languages) live in npc/t/<lang>.js; the talk itself in npc/npc.js.
   Names: 'ja|en|zh|zh-TW|ko|ru|hi|ar' (es fr pt de id tr use the English name).
   ===================================================================== */
(function () {
  'use strict';
  const A = window.AtlasNPC = window.AtlasNPC || {};
  A.LEVELS = { uttt: 20, breakthrough: 20, chaturaji: 15, diamond: 20, chess: 33, shogi: 30, go: 37, reversi: 36, gomoku: 20, checkers: 20, xiangqi: 20, janggi: 23, tafl: 30, ur: 20, senet: 20, morris: 11,
    riichi: 10, gbmj: 20, connect4: 9, dots: 12, mancala: 11, backgammon: 10, hex: 20, fanorona: 20, ugolki: 28, agon: 28, konane: 26, latrunculi: 26, foxgeese: 20, patolli: 20, ludo: 20, carrom: 20, crokinole: 20, hockey: 20, botao: 20, alquerque: 20, amazons: 28, hitblow: 20, cube4: 12, golf: 20, icereversi: 20, molereversi: 20, sugoroku: 20, goose: 20, liubo: 20, domino: 20, liarsdice: 20 };
  const N = s => { const p = s.split('|'), k = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'ru', 'hi', 'ar'], o = {}; k.forEach((l, i) => { o[l] = p[i] || p[1]; }); ['es', 'fr', 'pt', 'de', 'id', 'tr'].forEach(l => { o[l] = o.en; }); return o; };
  const b = (v, m, n) => ({ v, m, n: N(n) });
  // colours: [body, belly / face, accent]
  A.BOSSES = {
    chess: [
      b('sleepy', { a: 'elephant', c: [0xc4c8e8, 0xfff4ea, 0xff8f5a], hat: 'turban', hc: [0xff8f5a, 0xffd65a], held: 'piece' }, 'チャトラゾウ|Chaturaphant|恰图象|恰圖象|차투라코끼리|Чатурслон|चतुरहाथी|فيل الشطرنج'),
      b('merchant', { a: 'cat', c: [0xecd6b4, 0xfff6ea, 0x3a8ad8], hat: 'fez', hc: [0xc83a4a], held: 'piece', ex: ['scarf'] }, 'シャトランニャ|Shatranjcat|沙特兰猫|沙特蘭貓|샤트란냥|Шатранджкот|शतरंजबिल्ली|قط الشطرنج'),
      b('scholar', { a: 'owl', c: [0xb08a68, 0xf6e6cc, 0x2a8a8a], hat: 'turban', hc: [0x2a8a8a, 0xffd65a], held: 'book', ex: ['glasses'] }, 'アドリホー|Adlihoot|阿德咕|阿德咕|아들리호|Адлихут|अदलीहूट|أدليهوت'),
      b('priest', { a: 'bull', c: [0x9a6a48, 0xf4e2c8, 0x2a2a38], hat: 'beret', hc: [0x2a2a38], held: 'book', ex: ['robe'], rc: 0x2a2a38 }, 'ロペモー|Lopemoo|洛佩哞|洛佩哞|로페모|Лопему|लोपेमू|لوبيمو'),
      b('trickster', { a: 'fox', c: [0xff9a4a, 0xfff4e6, 0x3a9a5a], hat: 'beret', hc: [0xd83a4a], held: 'piece', ex: ['mustache'] }, 'グレコンコ|Grecofox|格雷狐仔|格雷狐仔|그레콘코|Грекофокс|ग्रेकोफ़ॉक्स|غريكوفوكس'),
      b('cool', { a: 'bird', c: [0x9a7056, 0xff9a6a, 0x3a4ad8], hat: 'tricorne', hc: [0x2a3a6a, 0xffd65a], held: 'quill', ex: ['ruff'] }, 'フィリドリ|Philidorbin|菲利多鸟|菲利多鳥|필리도새|Филидрозд|फ़िलिडोर चिड़िया|طائر فيليدور'),
      b('hothead', { a: 'lion', c: [0xf0c070, 0xfff4e0, 0xc8702a], hat: 'tophat', hc: [0x2a2a38, 0xc83a4a], held: 'piece', ex: ['cape?'] }, 'モーフィオン|Morphion|莫菲昂|莫菲昂|모피온|Морфион|मॉर्फ़ियन|مورفيون'),
      b('king', { a: 'bear', c: [0x8a6a50, 0xf4e2cc, 0x6a3ad8], hat: 'crown', held: 'staff', ex: ['longbeard', 'cape'], bc: 0xd8d0c8, cape: 0x6a3ad8 }, 'シュタベア|Steinbear|斯坦熊熊|斯坦熊熊|슈타베어|Штайнбер|स्टाइनबेयर|شتاينبير'),
      b('lady', { a: 'bird', c: [0xfbfaf4, 0xffffff, 0xff8fb0], beak: 0xff9a3a, hat: 'laurel', hc: [0x8ad87a], hat2: 'halo', held: 'orb', ex: ['necklace', 'cape'], cape: 0xb88aff }, 'カイッスワン|Caisswan|凯莎鹅|凱莎鵝|카이스완|Кайсвон|कैस्वान|كايسوان'),
      // (2026-11-19: the celestial levels — Pegasus, the winged horse — the knight that leaps, given wings. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'horse', c: [0xdfe4ff, 0xffffff, 0xffc84a], hat: 'laurel', hc: [0xffd65a], hat2: 'halo', held: 'piece', ex: ['horsemane', 'angelwings', 'robe'], rc: 0xfffdf6 }, 'ペガナイト|Pegaknight|天马骑士|天馬騎士|페가나이트|Пеганайт|पेगानाइट|بيغانايت'), { cel: 1 }),
    ],
    shogi: [
      b('sleepy', { a: 'cat', c: [0xf8e8d0, 0xffffff, 0xff8fb0], hat: 'eboshi', held: 'shogi' }, 'ヘイアンニャ|Heiankit|平安喵|平安喵|헤이안냐|Хэйанкит|हेयानकिट|هيانكيت'),
      b('priest', { a: 'deer', c: [0xc8945a, 0xfff4e6, 0x46a0a0], hat: 'antlers', held: 'shogi', ex: ['necklace'] }, 'コウフクジカ|Kofukudeer|兴福鹿鹿|興福鹿鹿|고후쿠지카|Кофукудир|कोफ़ुकुडियर|كوفوكوديير'),
      b('merchant', { a: 'monkey', c: [0xb07a50, 0xffe0c8, 0xd83a4a], hat: 'kasa', held: 'fan' }, 'チュウキッキー|Chukikki|中棋猴宝|中棋猴寶|추킷키|Чукикки|चुकिक्की|تشوكيكي'),
      b('samurai', { a: 'fox', c: [0xff9a4a, 0xfff4e6, 0x3a6ad8], hat: 'eboshi', held: 'fan', ex: ['robe'], rc: 0x3a6ad8 }, 'ソウケイツネ|Sokeifox|宗桂狐狐|宗桂狐狐|소케이츠네|Сокейфокс|सोकेइफ़ॉक्स|سوكيفوكس'),
      b('scholar', { a: 'rabbit', c: [0xfaf4ee, 0xffffff, 0x6a5ad8], hat: 'eboshi', held: 'scroll', ex: ['robe'], rc: 0x6a5ad8 }, 'カンジュピョン|Kanjubun|看寿兔兔|看壽兔兔|칸주퐁|Канджубан|कांजुबन|كانجوبن'),
      b('cool', { a: 'hawk', c: [0x8a6a4a, 0xf4e6d0, 0x2a2a38], beak: 0xffc040, held: 'shogi', ex: ['robe'], rc: 0x2a2a38 }, 'ソウホーク|Sohawk|宗步隼|宗步隼|소호크|Сохок|सोहॉक|سوهوك'),
      b('king', { a: 'tanuki', c: [0x9a7a5a, 0xf4e6d0, 0x8a3ad8], hat: 'kabuto', hc: [0x2a2a38, 0xffd65a], held: 'fan', ex: ['cape'], cape: 0x8a3ad8 }, 'イエヤスヌキ|Ieyasunuki|家康狸狸|家康狸狸|이에야스누키|Иэясунуки|इएयासुनुकी|إيياسونوكي'),
      b('samurai', { a: 'wolf', c: [0x8a8aa0, 0xf0f0f6, 0xc83a4a], hat: 'kabuto', hc: [0xc83a4a, 0xffd65a], held: 'katana', ex: ['armor'], ac: 0xc83a4a }, 'オシロガミ|Shirowolf|御城嗷|御城嗷|오시로가미|Шировулф|शिरोवुल्फ़|شيرووولف'),
      b('villain', { a: 'dragon', c: [0x6a3ad8, 0xe8d8ff, 0xffd65a], hat: 'bigcrown', held: 'shogi', ex: ['cape'], cape: 0x2a1a4a }, 'ギョクドラ|Gyokudra|玉龙宝|玉龍寶|교쿠도라|Гёкудра|ग्योकुड्रा|غيوكودرا'),
      // (2026-11-19: the celestial levels — the moon rabbit of the moon palace (Tsukuyomi, the moon god). Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'rabbit', c: [0xfbfaf4, 0xffffff, 0xffd65a], hat: 'tiara', hc: [0xffd65a], hat2: 'halo', held: 'shogi', ex: ['angelwings', 'robe', 'necklace'], rc: 0xe8e0ff }, 'ツクヨミウサ|Tsukuyobun|月读兔兔|月讀兔兔|쓰쿠요미우사|Цукуёбан|त्सुकुयोबन|تسوكويوبن'), { cel: 1 }),
    ],
    go: [
      b('sleepy', { a: 'panda', c: [0xfbfaf4, 0xffffff, 0xff8fb0], held: 'stone', ex: ['scarf'], sc: 0xff8fb0 }, 'タンシュパン|Danzhupan|丹朱团团|丹朱團團|단슈판|Даньчжупан|दानझूपैन|دانجوبان'),
      b('hothead', { a: 'squirrel', c: [0xc8783a, 0xfff0dc, 0x3a9a5a], hat: 'bandana', hc: [0x3a9a5a], held: 'stone' }, 'ランカリン|Lankirrel|烂柯栗栗|爛柯栗栗|란카린|Ланкирел|लांकिरल|لانكيريل'),
      b('scholar', { a: 'crane', c: [0xfbfaf4, 0xffffff, 0xe83a3a], beak: 0x5a5a6a, hat: 'mortar', held: 'book' }, 'キンキヅル|Kinkizuru|琴棋鹤鹤|琴棋鶴鶴|긴키즈루|Кинкидзуру|किंकिज़ुरु|كينكيزورو'),
      b('sage', { a: 'turtle', c: [0x9ad0a0, 0xfff4dc, 0x6a9a5a], hat: 'eboshi', held: 'scroll', ex: ['beard'] }, 'キビコウラ|Kibishell|吉备龟龟|吉備龜龜|키비코라|Кибишелл|किबीशेल|كيبيشيل'),
      b('priest', { a: 'cat', c: [0xb8b8c0, 0xf4f4f8, 0x2a2a38], held: 'stone', ex: ['robe'], rc: 0x3a3040 }, 'サンサニャン|Sansanyan|算砂喵|算砂喵|산사냥|Сансанян|सान्सान्यान|سانسانيان'),
      b('cool', { a: 'owl', c: [0x7a6a5a, 0xf4e6d0, 0x2a2a38], hat: 'eboshi', held: 'stone' }, 'ドウサクロウ|Dosakowl|道策咕咕|道策咕咕|도사쿠로|Досакоул|दोसाकाउल|دوساكاول'),
      b('knight', { a: 'rabbit', c: [0xfffaf6, 0xffffff, 0xe83a3a], held: 'stone', ex: ['scarf'], sc: 0xe83a3a }, 'シュウサギ|Shusabun|秀策兔兔|秀策兔兔|슈사기|Шусабан|शुसाबन|شوسابن'),
      b('hothead', { a: 'bear', c: [0x6a5446, 0xf0dcc8, 0x2a2a38], hat: 'eboshi', held: 'stone' }, 'ジョワベア|Jowabear|丈和熊熊|丈和熊熊|조와베어|Джовабер|जोवाबेयर|جوابير'),
      b('king', { a: 'lion', c: [0xf0c870, 0xfff4e0, 0xffc030], hat: 'bigcrown', held: 'orb', ex: ['robe'], rc: 0xffc030 }, 'ギョウテイオン|Yaolion|尧帝狮宝|堯帝獅寶|교테이온|Яолион|याओलायन|ياوليون'),
      b('sage', { a: 'tiger', c: [0xffa040, 0xfff4e6, 0x2a2a38], hat: 'halo', held: 'staff', ex: ['longbeard'] }, 'テントラ|Tentiger|天元虎虎|天元虎虎|덴토라|Тентайгер|टेनटाइगर|تينتايغر'),
      b('villain', { a: 'dragon', c: [0x26262e, 0xfbfaf4, 0xfbfaf4], hat: 'bigcrown', held: 'orb', ex: ['cape'], cape: 0xfbfaf4 }, 'ハクコクリュウ|Yinyangon|黑白龙仙|黑白龍仙|하쿠코쿠류|Иньянгон|यिनयांगॉन|يينيانغون'),
      // (2026-11-19: the celestial levels — a white dove in a black robe, alighting on tengen (the centre point). Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'bird', c: [0xfbfaf4, 0xffffff, 0x2b2b36], beak: 0xff9a7a, hat: 'laurel', hc: [0x8ad87a], hat2: 'halo', held: 'stone', ex: ['angelwings', 'robe'], rc: 0x2b2b36 }, 'テンゲンバト|Tengendove|天元鸽鸽|天元鴿鴿|덴겐바토|Тэнгендав|टेंगेनडव|تينغيندوف'), { cel: 1 }),
    ],
    reversi: [
      b('trickster', { a: 'sheep', c: [0xfffaf2, 0xffffff, 0x3a9a5a], hat: 'beret', hc: [0x3a9a5a], held: 'disc' }, 'ロンドメェ|Londolamb|伦敦咩|倫敦咩|론도메|Лондолэмб|लंदोलैम्ब|لوندولامب'),
      b('merchant', { a: 'beaver', c: [0xa0703a, 0xf4dcc0, 0xc83a4a], hat: 'tophat', hc: [0x2a2a38, 0xc83a4a], held: 'disc' }, 'ウォタビー|Watabeave|沃特狸|沃特狸|워타비|Уотабив|वाटाबीव|واتابيف'),
      b('scholar', { a: 'bird', c: [0xa8b0c8, 0xe8ecf6, 0x6a5ad8], hat: 'tophat', hc: [0x3a3a48, 0x6a5ad8], held: 'book', ex: ['monocle'] }, 'モレポッポ|Molletpeep|莫雷咕|莫雷咕|모레폿포|Моллетпип|मॉलेटपीप|موليتبيب'),
      b('hothead', { a: 'rabbit', c: [0xffcad8, 0xffffff, 0xe83a5a], hat: 'bandana', hc: [0xe83a5a], held: 'disc' }, 'ウメピョン|Plumbun|梅梅兔|梅梅兔|우메퐁|Пламбан|प्लमबन|بلامبن'),
      b('lady', { a: 'bird', c: [0xfbfaf4, 0xffffff, 0xff8fb0], beak: 0xff9a3a, hat: 'tiara', held: 'fan', ex: ['necklace'] }, 'デズデスワン|Desdeswan|黛丝鹅|黛絲鵝|데즈데스완|Дездесвон|डेज़्डेस्वान|ديزديسوان'),
      b('knight', { a: 'lion', c: [0x7a5236, 0xf0dcc0, 0x3a3020], hat: 'helmet', hc: [0xc83a4a, 0xc8ccd8], held: 'sword', ex: ['armor', 'cape?'] }, 'オセライオン|Othellion|奥赛狮|奧賽獅|오세라이온|Отеллион|ओथेलियन|أوثيليون'),
      b('trickster', { a: 'fox', c: [0x6a5a7a, 0xe8e0f0, 0x2a2a38], hat: 'beret', hc: [0x2a2a38], held: 'disc', mouth: 'w' }, 'イアゴンコ|Iagox|伊阿狐|伊阿狐|이아곤코|Иагокс|इआगॉक्स|إياغوكس'),
      b('scholar', { a: 'cat', c: [0xd8b890, 0xfff4e6, 0x2a2a38], held: 'quill', ex: ['ruff', 'mustache'] }, 'シェイクスピャー|Shakespurr|莎士喵|莎士喵|셰익스퍄|Шекспурр|शेक्सपर|شيكسبر'),
      b('villain', { a: 'bird', c: [0x26262e, 0xfbfaf4, 0x3a6ad8], beak: 0x3a3a48, hat: 'bigcrown', held: 'disc', ex: ['cape'], cape: 0x26262e }, 'カドカササ|Cornerpie|角霸鹊|角霸鵲|카도카사사|Корнерпай|कॉर्नरपाई|كورنرباي'),
      // (2026-11-11: the 10th, for Lv.28 when the AI went to 28 levels — Logistello, the program that beat world champion Takeshi Murakami 6–0 in 1997)
      b('king', { a: 'owl', c: [0x5a6aa8, 0xf6f4ff, 0x3ad8c8], beak: 0xffc040, hat: 'bigcrown', held: 'orb', ex: ['glasses', 'cape'], cape: 0x26305a }, 'ロジステロウ|Logistowl|逻辑咕|邏輯咕|로지스테로|Логистоул|लॉजिस्टाउल|لوجيستاول'),
      // (2026-11-13: the celestial levels Lv.29–36 — beyond what people play; no rewards for a win, the only avatar is a gacha-only UR.
      //  Janus, the Roman god with two faces: one black side, one white, like a disc)
      Object.assign(b('god', { a: 'cat', c: [0xfbfaf4, 0xffffff, 0xffd65a], split: 0x2b2b36, hat: 'laurel', hat2: 'halo', held: 'disc', ex: ['robe', 'belt', 'angelwings'], rc: 0xfffdf6 }, 'ヤヌスニャ|Janupurr|雅努喵|雅努喵|야누스냐|Янупурр|जैनुपर|جانوبر'), { cel: 1 }),
    ],
    gomoku: [
      b('sleepy', { a: 'mouse', c: [0xd8d0c8, 0xfff4ee, 0x3a8ad8], hat: 'bandana', hc: [0x3a8ad8], held: 'stone' }, 'テラコチュー|Terakochu|寺子吱吱|寺子吱吱|데라코추|Теракотю|तेराकोचू|تيراكوتشو'),
      b('merchant', { a: 'frog', c: [0x7ad070, 0xf4ffe0, 0xd8a040], hat: 'kasa', held: 'stone' }, 'エンダイケロ|Endaikero|缘台呱呱|緣台呱呱|엔다이케로|Эндайкеро|एंडाइकेरो|إندايكيرو'),
      b('scholar', { a: 'dog', c: [0x3a3a44, 0xd8d8e0, 0xc83a4a], hat: 'tophat', hc: [0x2a2a38, 0xc83a4a], held: 'book', ex: ['mustache'], bc: 0x1a1a22 }, 'ルイコワン|Ruikopup|泪香汪|淚香汪|루이코왕|Руикопап|रुइकोपप|رويكوباب'),
      b('knight', { a: 'goat', c: [0xf0ece0, 0xffffff, 0xc83a4a], held: 'stone', ex: ['scarf'], sc: 0xc83a4a }, 'キンジメェ|Kinjimeh|禁手咩|禁手咩|긴지메|Кинджимэ|किंजीमे|كينجيميه'),
      b('cool', { a: 'cat', c: [0x2a2a33, 0x4a4a55, 0xffd65a], held: 'stone', ex: ['scarf'], sc: 0xffd65a }, 'タマクロ|Tamakuro|珠珠黑喵|珠珠黑喵|다마쿠로|Тамакуро|तामाकुरो|تاماكورو'),
      b('samurai', { a: 'wolf', c: [0x9a9ab0, 0xf0f0f6, 0x2a2a38], hat: 'kabuto', hc: [0x2a2a38, 0xffd65a], held: 'katana', ex: ['armor'], ac: 0x3a3a48 }, 'ゴレンロウ|Gorenwolf|五连狼侍|五連狼侍|고렌로|Горенвулф|गोरेनवुल्फ़|غورينولف'),
      b('villain', { a: 'dragon', c: [0xfbfaf4, 0xffffff, 0x26262e], hat: 'bigcrown', held: 'stone', ex: ['cape'], cape: 0x26262e }, 'レンジュドラ|Renjudra|珠珠龙|珠珠龍|렌주도라|Рэндзюдра|रेंजुड्रा|رينجودرا'),
    ],
    checkers: [
      b('sleepy', { a: 'otter', c: [0xa07a5a, 0xf4e6d0, 0x3a9a5a], hat: 'cap', hc: [0x3a9a5a], held: 'piece' }, 'パブッター|Pubotter|酒馆獭獭|酒館獺獺|파붓타|Паботтер|पबऑटर|بابوتر'),
      b('merchant', { a: 'dog', c: [0xe0c8a8, 0xfff6ea, 0x3a6ad8], hat: 'beret', hc: [0x3a6ad8], held: 'piece', ex: ['scarf'] }, 'フィエルワン|Fierpup|菲耶汪|菲耶汪|피에루완|Фиерпап|फ़ियरपप|فييرباب'),
      b('scholar', { a: 'sheep', c: [0xfffaf2, 0xffffff, 0x2a3a6a], hat: 'tricorne', held: 'book', ex: ['glasses'] }, 'ペインメェ|Paynebaa|佩恩咩|佩恩咩|페인메|Пейнбэ|पेनबा|بينبا'),
      b('hothead', { a: 'bull', c: [0xc8703a, 0xf4dcc0, 0xc83a4a], hat: 'beret', hc: [0xc83a4a], held: 'piece', ex: ['scarf'] }, 'ハイモー|Highmoo|高地哞|高地哞|하이모|Хайму|हाइमू|هايمو'),
      b('knight', { a: 'horse', c: [0xc8a070, 0xf4e6d0, 0x3a6ad8], hat: 'helmet', hc: [0x3a6ad8, 0xc8ccd8], held: 'shield', ex: ['armor'] }, 'ヒャクマヒヒン|Hundrahoof|百格驹驹|百格駒駒|햐쿠마히힌|Хандрахуф|हंड्राहूफ़|هاندراهوف'),
      b('cool', { a: 'owl', c: [0x9a8a7a, 0xf4ece0, 0x2a2a38], held: 'piece', ex: ['glasses', 'scarf'] }, 'ティンズリホー|Tinsowl|廷斯咕|廷斯咕|틴즈리호|Тинзоул|टिंसाउल|تينزاول'),
      b('villain', { a: 'lizard', c: [0x6a8ad8, 0xe0e8ff, 0x46e0c8], hat: 'helmet', hc: [0x46e0c8, 0xc8ccd8], held: 'orb', ex: ['cape'], cape: 0x2a3a6a }, 'チヌードラ|Chinudrake|奇努龙|奇努龍|치누도라|Чинудрейк|चिनूड्रेक|تشينودريك'),
    ],
    xiangqi: [
      b('sleepy', { a: 'panda', c: [0xfbfaf4, 0xffffff, 0xe83a3a], hat: 'straw', hc: [0xf0d080, 0xe83a3a], held: 'disc' }, 'ソガパン|Chuhepan|楚河团团|楚河團團|소가판|Чухэпан|चूहेपैन|تشوهيبان'),
      b('merchant', { a: 'monkey', c: [0xc8945a, 0xffe6cc, 0x2a2a38], hat: 'beret', hc: [0x2a2a38], held: 'tea' }, 'チャカンキー|Teamonk|茶馆叽叽|茶館叽叽|자칸키|Тимонк|टीमंक|تيمونك'),
      b('scholar', { a: 'goat', c: [0xf0ece0, 0xffffff, 0xff9a3a], hat: 'mortar', held: 'book' }, 'キッチュウメェ|Kitchumeh|橘秘咩|橘秘咩|깃추메|Китчумэ|किचुमे|كيتشوميه'),
      b('knight', { a: 'horse', c: [0xe8d8c0, 0xfff6ea, 0xe83a3a], hat: 'helmet', hc: [0xe83a3a, 0xc8ccd8], held: 'sword' }, 'ウマトビン|Leapony|跳跳马|跳跳馬|우마토빈|Липони|लीपोनी|ليبوني'),
      b('cool', { a: 'tiger', c: [0xf6f2ea, 0xffffff, 0x2a2a38], held: 'flag', ex: ['armor'], ac: 0xe83a3a }, 'カンシンガー|Hanxinger|韩信虎虎|韓信虎虎|간신가|Ханьсингер|हानशिंगर|هانشينغر'),
      b('hothead', { a: 'bear', c: [0x4a3a3a, 0xe8d8d0, 0xc83a4a], hat: 'helmet', hc: [0xc83a4a, 0x3a3a48], held: 'sword', ex: ['armor', 'cape?'], ac: 0x3a3a48 }, 'コウウベア|Xiangbear|项羽熊熊|項羽熊熊|고우베어|Сянбер|शियांगबेयर|شيانغبير'),
      b('king', { a: 'dragon', c: [0xe83a3a, 0xffe0c8, 0xffd65a], hat: 'bigcrown', held: 'orb', ex: ['robe'], rc: 0xffc030 }, 'リュウホウドラ|Liubangon|刘邦龙龙|劉邦龍龍|류호도라|Любангон|ल्युबैंगॉन|ليوبانغون'),
    ],
    janggi: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/janggi.js — each boss IS a janggi piece (卒 馬 象 包 車 士 將), octagonal, sized by rank
      b('janggi1', { body: 'pawn', c: [0xf0d8a8, 0xffa040, 0x1e5ab0] }, 'ホランギー|Horangee|虎朗仔|虎朗仔|호랑기|Хоранги|होरांगी|هورانغي'),
      b('janggi2', { body: 'horse', c: [0xf0d8a8, 0xfaf6f2, 0xc8202e] }, 'シジャンピョン|Sijangbun|集市兔兔|市集兔兔|시장퐁|Сиджанбан|सिजांगबन|سيجانغبن'),
      b('janggi3', { body: 'elephant', c: [0xf0d8a8, 0xfbfaf4, 0x1e5ab0] }, 'ソンビヅル|Seonbirdie|书生鹤鹤|書生鶴鶴|선비두루|Сонбёрди|सनबर्डी|سونبيردي'),
      b('janggi4', { body: 'cannon', c: [0xf0d8a8, 0xf0e0c8, 0xc8202e] }, 'チンドワン|Jindowoof|珍岛汪|珍島汪|진도멍|Чиндовуф|जिंदोवूफ़|جيندووف'),
      b('janggi5', { body: 'chariot', c: [0xf0d8a8, 0x26262e, 0x1e5ab0] }, 'カッチー|Kachee|鹊信宝|鵲信寶|까치동이|Качи|काची|كاتشي'),
      b('janggi6', { body: 'guard', c: [0xf0d8a8, 0x7a5a46, 0xc8202e] }, 'タングンベア|Dangubear|檀君熊熊|檀君熊熊|단군곰돌|Данбер|डांगुबेयर|دانغوبير'),
      b('janggi7', { body: 'general', c: [0xf0d8a8, 0x5ac8a0, 0x1e5ab0] }, 'ヘチオー|Haechio|獬豸豸|獬豸豸|해치오|Хэчио|हेचियो|هيتشيو'),
    ],
    tafl: [
      b('sleepy', { a: 'seal', c: [0xb8c0cc, 0xf0f4fa, 0x3a6ad8], held: 'piece', ex: ['scarf'], sc: 0x3a6ad8 }, 'フィヨザラシ|Fjorseal|峡湾豹豹|峽灣豹豹|피요자라시|Фьорсил|फ़्योरसील|فيورسيل'),
      b('merchant', { a: 'fox', c: [0xfaf8f6, 0xffffff, 0x3a9a5a], hat: 'hood', hc: [0x3a9a5a], held: 'goblet' }, 'コウエキツネ|Tradox|商狐狐|商狐狐|고에키츠네|Трейдокс|ट्रेडॉक्स|تريدوكس'),
      b('scholar', { a: 'deer', c: [0xa07a50, 0xf4e6d0, 0x3a6ad8], hat: 'antlers', held: 'book', ex: ['glasses'] }, 'リンネトナ|Linnadeer|林奈驯驯|林奈馴馴|린네토나|Линнадир|लिनाडियर|ليناديير'),
      b('pirate', { a: 'boar', c: [0x9a6a4a, 0xf0d8c0, 0xff8a3a], hat: 'viking', held: 'sword', ex: ['beard'], bc: 0xff8a3a }, 'ロングシシ|Longboar|长船猪猪|長船豬豬|롱구시시|Лонгбор|लॉन्गबोर|لونغبور'),
      b('knight', { a: 'wolf', c: [0x9aa0b0, 0xf0f2f8, 0xc83a4a], hat: 'helmet', hc: [0xc83a4a, 0xc8ccd8], held: 'shield' }, 'タテガミ|Shieldolf|盾盾狼|盾盾狼|다테가미|Шилдольф|शील्डॉल्फ़|شيلدولف'),
      b('cool', { a: 'bird', c: [0x2a2a38, 0x4a4a5a, 0xffd65a], beak: 0x3a3a48, held: 'orb', ex: ['necklace'] }, 'フギン|Huginn|福金|福金|후긴|Хугин|हुगिन|هوغين'),
      b('hothead', { a: 'goat', c: [0xf0ece0, 0xffffff, 0xffd65a], hat: 'viking', held: 'hammer' }, 'トールメェ|Thorbaa|雷神咩|雷神咩|토르메|Торбэ|थॉरबा|ثوربا'),
      b('king', { a: 'bear', c: [0x8a6a50, 0xf4e2cc, 0xc83a4a], hat: 'crown', held: 'staff', ex: ['longbeard', 'cape'], bc: 0xe8a060, cape: 0xc83a4a }, 'フネフィベア|Hnefibear|赫尼熊熊|赫尼熊熊|흐네피베어|Хнефибер|ह्नेफ़ीबेयर|هنيفيبير'),
      b('sage', { a: 'hawk', c: [0x8a7a6a, 0xf4ece0, 0x3a3a68], beak: 0xffc040, hat: 'helmet', hc: [0xfff4dc, 0xc8ccd8], held: 'staff', ex: ['cape', 'longbeard'], cape: 0x3a3a68 }, 'オーディグル|Odeagle|奥丁鹰鹰|奧丁鷹鷹|오디구루|Одигл|ओडीगल|أوديغل'),
      // (2026-11-19: the celestial levels — a Valkyrie (the swan maidens of Norse myth) who leads the king to the heavens. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'bird', c: [0xfbfaf4, 0xffffff, 0x6ab0ff], beak: 0xffa040, hat: 'viking', hc: [0xc8ccd8, 0xffd65a], hat2: 'halo', held: 'shield', ex: ['angelwings', 'armor'], ac: 0xc8ccd8 }, 'ヴァルキスワン|Valkyswan|女武神鹅|女武神鵝|발키스완|Валкисвон|वाल्कीस्वान|فالكيسوان'), { cel: 1 }),
    ],
    ur: [   // ウル王朝のゲーム (2026-12-05, ゴルフ水準に作り直し): every boss IS a thing of the game — the tetrahedral die, a shell-and-lapis piece, the cuneiform rules tablet (c. 177 BC), Woolley's board from the royal tomb, Puabi's gold headdress, the bull-headed lyre and the ziggurat with the rosette (UR). Bodies: atlas/avatars/boss/ur.js
      b('ur1', { body: 'tetra', c: [0xfffaf2, 0xffffff, 0x2a4aa8] }, 'シュメメェ|Sumelamb|苏美咩|蘇美咩|슈메메|Сумелэмб|सुमेलैम्ब|سوميلامب'),
      b('ur2', { body: 'piece', c: [0xd8b080, 0xfff0dc, 0xd83a4a] }, 'キャララクダ|Caracamel|驼驼商|駝駝商|캬라라쿠다|Каракэмел|कैराकैमल|كاراكاميل'),
      b('ur3', { body: 'tablet', c: [0xc89868, 0xf6eadc, 0x2a4aa8] }, 'ネンドホー|Clayowl|泥板咕咕|泥板咕咕|넨도호|Клейоул|क्लेआउल|كلياول'),
      b('ur4', { body: 'box', c: [0xe8c890, 0xfff6e6, 0x8a6a3a] }, 'ウーリーワン|Woolleypup|伍利汪汪|伍利汪汪|우리완|Вуллипап|वूलीपप|وولليباب'),
      b('ur5', { body: 'bridge', c: [0xd8a070, 0xfff4e6, 0x2a4aa8] }, 'プアビンビ|Puabambi|普阿比鹿鹿|普阿比鹿鹿|푸아빈비|Пуабамби|पुआबांबी|بوابامبي'),
      b('ur6', { body: 'eye', c: [0xffc848, 0xfff0cc, 0x2a4aa8] }, 'メダマモー|Eyemoo|眼眼哞|眼眼哞|메다마모|Глазму|आईमू|آيمو'),
      b('ur7', { body: 'ziggurat', c: [0xc8a070, 0xfff0d8, 0x2a4aa8] }, 'ウルナンムオン|Urnammion|乌纳狮宝|烏納獅寶|우루난무온|Урнаммион|उरनम्मियन|أورناميون'),
    ],
    // セネト (senet, 2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game — the cone piece, the spool piece, the four throwing sticks
    // (Thoth), the tomb painting of the queen at play, square 27 the house of water (Anubis), a crocodile whose back is the board (Sobek), and the
    // top (UR): Tutankhamun's senet box itself. Bodies: atlas/avatars/boss/senet.js
    senet: [
      b('senet1', { body: 'cone', c: [0x2f8ac8, 0x1b1a24, 0xffc8d0], hc: [0x6ab0e8] }, 'ナイニャン|Nilekit|尼罗喵|尼羅喵|나이냥|Найлкит|नाइलकिट|نايلكيت'),
      b('senet2', { body: 'spool', c: [0x2f8ac8, 0x1b1a24, 0x6aa850] }, 'ナイポタ|Nilepo|罗河宝|羅河寶|나이포타|Найлпо|नाइलपो|نايلبو'),
      b('senet3', { body: 'sticks', c: [0xf2e6c8, 0x3a2418, 0xd8402c] }, 'トトキ|Thothbis|托托鹮|托托䴉|토토키|Тотбис|थॉथबिस|ثوثبيس'),
      b('senet4', { body: 'panel', c: [0x8a6a48, 0x2a2830, 0x2f8ac8], hc: [0x2f8ac8] }, 'ネフェルタニャ|Nefertabby|妮菲喵|妮菲喵|네페르타냐|Нефертабби|नेफ़र्टैबी|نيفيرتابي'),
      b('senet5', { body: 'water', c: [0xf0e4c8, 0x26242a, 0x2a5aa8] }, 'アヌビッカル|Anubijack|阿努比汪|阿努比汪|아누빗카루|Анубиджек|अनुबीजैक|أنوبيجاك'),
      b('senet6', { body: 'board', c: [0x5a9a5a, 0xefe2c0, 0xd8402c], hc: [0xd8402c] }, 'セベクロコ|Sobekroc|索贝鳄鳄|索貝鱷鱷|세베쿠로코|Собекрок|सोबेक्रॉक|سوبيكروك'),
      b('senet7', { body: 'box', c: [0x1b110b, 0xffd65a, 0x2f8ac8], hc: [0x2f8ac8, 0xffd65a], cape: 0x2f8ac8 }, 'ツタンクス|Tutankhinx|图坦斯芬|圖坦斯芬|츠탄쿠스|Тутанкинкс|टुटनखिंक्स|توتانخينكس'),
    ],
    morris: [
      b('sleepy', { a: 'sheep', c: [0xfffaf2, 0xffffff, 0x6ad37a], hat: 'straw', hc: [0xf0d080, 0x6ad37a], held: 'piece' }, 'シバメェ|Greenbaa|草坪咩|草坪咩|시바메|Гринбэ|ग्रीनबा|غرينبا'),
      b('priest', { a: 'mouse', c: [0xc8c0b8, 0xfff4ee, 0x7a5a3a], hat: 'hood', hc: [0x7a5a3a], held: 'book', ex: ['robe'], rc: 0x7a5a3a }, 'カイロウチュー|Cloistchu|回廊吱吱|回廊吱吱|가이로추|Клойсчу|क्लॉइस्चू|كلويستشو'),
      b('hothead', { a: 'bear', c: [0x8a6a50, 0xf4e2cc, 0xc83a4a], hat: 'viking', held: 'shield', ex: ['beard'], bc: 0xd8902a }, 'ゴクスタベア|Gokstabear|戈克熊熊|戈克熊熊|고쿠스타베어|Гокстабер|गोक्स्टाबेयर|غوكستابير'),
      b('villain', { a: 'hawk', c: [0x8a6a4a, 0xf4e6d0, 0xc83a4a], beak: 0xffc040, hat: 'laurel', held: 'sword', ex: ['cape', 'armor'], cape: 0xc83a4a }, 'カエサーグル|Caesagle|凯撒鹰鹰|凱撒鷹鷹|가에사구루|Цезигл|सीज़ीगल|سيزيغل'),
      // (2026-11-19: the celestial levels — Mercury, the swift messenger of the Roman gods. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'fox', c: [0xffb060, 0xfff4e6, 0x6ab0ff], hat: 'feathers', hc: [0xffffff, 0xffd65a], hat2: 'halo', held: 'piece', ex: ['angelwings', 'scarf'], sc: 0x6ab0ff }, 'メルクリンコ|Mercurfox|墨丘狐狐|墨丘狐狐|메르쿠린코|Меркурфокс|मर्करफ़ॉक्स|ميركورفوكس'), { cel: 1 }),
    ],
    connect4: [
      b('sleepy', { a: 'penguin', c: [0x3a4a6a, 0xfbfaf4, 0xffd65a], hat: 'cap', hc: [0xe83a3a], held: 'disc' }, 'オモチャペン|Toyguin|玩具企企|玩具企企|오모차펜|Тойгвин|टॉयग्विन|تويغوين'),
      b('pirate', { a: 'bird', c: [0x46c870, 0xf0ffe8, 0xe83a3a], beak: 0xffb03a, hat: 'tricorne', held: 'disc', ex: ['scarf'], sc: 0xe83a3a }, 'キャプロット|Captarrot|船长鹦鹦|船長鸚鸚|캬푸롯토|Каптаррот|कैप्टारॉट|كابتاروت'),
      b('villain', { a: 'lizard', c: [0x8a5ad8, 0xe8dcff, 0xffd65a], hat: 'helmet', hc: [0xffd65a, 0xc8ccd8], held: 'orb', ex: ['cape', 'glasses'], cape: 0x2a1a4a }, 'カイセキザード|Solvizard|解析蜥蜥|解析蜥蜥|가이세키자도|Солвизард|सॉल्विज़र्ड|سولفيزارد'),
      // (2026-11-19: the celestial levels — the Great Bear in the night sky, linking four stars into a constellation. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'bear', c: [0x3a4a8a, 0xe8ecff, 0xffd65a], hat: 'crown', hc: [0xffd65a], hat2: 'halo', held: 'disc', ex: ['angelwings', 'necklace'] }, 'オオグマセイザ|Ursangel|大熊星宝|大熊星寶|오오구마세이자|Урсанжел|उर्सेंजेल|أورسانجل'), { cel: 1 }),
    ],
    dots: [
      b('sleepy', { a: 'mouse', c: [0xe0d8d0, 0xfff6f0, 0x3a8ad8], held: 'book', ex: ['scarf'], sc: 0x3a8ad8 }, 'ハジッコチュー|Notechu|本子吱吱|本子吱吱|하짓코추|Ноутчу|नोटचू|نوتتشو'),
      b('trickster', { a: 'cat', c: [0xffb8a0, 0xfff4ee, 0x3a6ad8], hat: 'beret', hc: [0x2a3a6a], held: 'quill', ex: ['scarf'], sc: 0xe83a3a }, 'ピポピニャン|Pipopurr|皮波喵|皮波喵|피포피냥|Пипопурр|पिपोपर|بيبوبر'),
      b('scholar', { a: 'goat', c: [0xf0ece0, 0xffffff, 0x2a2a38], hat: 'tophat', held: 'book', ex: ['mustache'], bc: 0x5a4030 }, 'リュカメェ|Lucabaa|卢卡咩|盧卡咩|류카메|Люкабэ|लूकाबा|لوكابا'),
      b('sage', { a: 'turtle', c: [0x9ad0a0, 0xfff4dc, 0x5a7ad8], hat: 'wizard', hc: [0x5a7ad8, 0xffd65a], held: 'staff', ex: ['longbeard'] }, 'クサリコウラ|Chainshell|长链龟仙|長鏈龜仙|구사리코라|Чейншелл|चेनशेल|تشينشيل'),
      // (2026-11-19: the celestial levels — a cupid who draws the lines that close the boxes. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'squirrel', c: [0xffa8b8, 0xfff4f6, 0xff5a8a], hat: 'flowers', hc: [0xff8fb0, 0xffd65a], hat2: 'halo', held: 'quill', ex: ['angelwings'] }, 'キューピリン|Cupirrel|丘比栗栗|丘比栗栗|큐피린|Купирел|क्यूपिरल|كيوبيريل'), { cel: 1 }),
    ],
    mancala: [
      b('sleepy', { a: 'goat', c: [0xe8d8c0, 0xfff6ea, 0x46a070], held: 'seeds', ex: ['scarf'], sc: 0x46a070 }, 'サバンメェ|Savabaa|草原咩|草原咩|사반메|Савабэ|सवाबा|سافابا'),
      b('merchant', { a: 'boar', c: [0x9a7a6a, 0xf0dcd0, 0xff9a3a], hat: 'straw', hc: [0xf0d080, 0xff9a3a], held: 'seeds' }, 'イボシシ|Warthie|疣猪猪|疣豬豬|이보시시|Уорти|वॉर्थी|وورثي'),
      b('cool', { a: 'cat', c: [0xf0c060, 0xfff4e0, 0x2a8a4a], held: 'seeds', ex: ['scarf', 'necklace'], sc: 0xffc030 }, 'アシャンティピョウ|Ashantipard|阿散豹豹|阿散豹豹|아샨티효|Ашантипард|अशांतीपार्ड|أشانتيبارد'),
      b('king', { a: 'lion', c: [0xe8b060, 0xfff0d8, 0x2a8a4a], hat: 'bigcrown', held: 'seeds', ex: ['robe', 'cape'], rc: 0xffc030, cape: 0x2a8a4a }, 'バオラオン|Baolion|巴奥狮宝|巴奧獅寶|바오라온|Баолион|बाओलायन|باوليون'),
      // (2026-11-19: the celestial levels — Thoth, the ibis-headed god of wisdom and counting. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'ibis', c: [0xfbfaf4, 0xffffff, 0x2a6ad8], beak: 0x2a2a38, hat: 'nemes', hc: [0x2a6ad8, 0xffd65a], hat2: 'halo', held: 'seeds', ex: ['angelwings', 'collar'], cc: 0x2a6ad8 }, 'トトイビス|Thothibis|托特鹮鹮|托特䴉䴉|토토이비스|Тотибис|थोथिबिस|تحوتيبس'), { cel: 1 }),
    ],
    backgammon: [
      b('sleepy', { a: 'rabbit', c: [0xe8d0a8, 0xfff6ea, 0xd8a040], hat: 'turban', hc: [0xd8a040, 0xffd65a], held: 'die' }, 'ヤケマチピョン|Burnbun|焦城兔兔|焦城兔兔|야케마치퐁|Бёрнбан|बर्नबन|بيرنبن'),
      b('merchant', { a: 'camel', c: [0xd8b080, 0xfff0dc, 0x3a6ad8], hat: 'turban', hc: [0x3a6ad8, 0xffd65a], held: 'die' }, 'ナルドラク|Nardrome|纳德驼驼|納德駝駝|나루도라쿠|Нардром|नार्ड्रोम|ناردروم'),
      b('scholar', { a: 'owl', c: [0x9a8070, 0xf4eadc, 0x46a0a0], hat: 'turban', hc: [0x46a0a0, 0xffd65a], held: 'die', ex: ['longbeard'] }, 'ボゾルホー|Bozorgowl|博佐咕|博佐咕|보조루호|Бозоргоул|बोज़ोर्गाउल|بوزورغاول'),
      b('king', { a: 'lion', c: [0xf0c070, 0xfff4e0, 0xfbfaf4], hat: 'laurel', held: 'die', ex: ['robe', 'cape'], rc: 0xfbfaf4, cape: 0x8a3ad8 }, 'クラウディオン|Claudion|克劳狮宝|克勞獅寶|구라우디온|Клаудион|क्लॉडियन|كلوديون'),
    ],
    hex: [
      b('sleepy', { a: 'bear', c: [0xe8b060, 0xfff0d8, 0xffd65a], held: 'hex', ex: ['scarf'], sc: 0xff8a3a }, 'ハニクマ|Honeybo|蜜蜜熊|蜜蜜熊|하니쿠마|Ханибо|हनीबो|هانيبو'),
      b('trickster', { a: 'cat', c: [0xfaf6f0, 0xffffff, 0xe83a3a], hat: 'beret', hc: [0xe83a3a], held: 'hex', ex: ['scarf'], sc: 0xe83a3a }, 'コペンニャーゲン|Copurrhagen|哥本喵|哥本喵|코펜냐겐|Копуррхаген|कोपरहेगन|كوبيرهاغن'),
      b('scholar', { a: 'owl', c: [0x8a7a6a, 0xf4ece0, 0x3a6ad8], held: 'quill', ex: ['glasses'] }, 'ピートホー|Pietowl|皮特咕|皮特咕|피토호|Питоул|पीटाउल|بيتاول'),
      b('merchant', { a: 'dog', c: [0xd8b890, 0xfff6ea, 0x3a6ad8], hat: 'cap', hc: [0x3a6ad8], held: 'scroll' }, 'ポリティワン|Politipup|报报汪|報報汪|폴리티완|Политипап|पॉलिटिपप|بوليتيباب'),
      b('cool', { a: 'cat', c: [0x8a8a9a, 0xe8e8f0, 0xff8a3a], held: 'book', ex: ['scarf'], sc: 0xff8a3a }, 'ナッシュニャ|Nashkit|纳什喵|納許喵|낫슈냐|Нэшкит|नैशकिट|ناشكيت'),
      b('knight', { a: 'hawk', c: [0x8a6a4a, 0xf4e6d0, 0x3a6ad8], beak: 0xffc040, hat: 'helmet', hc: [0x3a6ad8, 0xc8ccd8], held: 'shield' }, 'ロッカクホーク|Hexhawk|六角鹰鹰|六角鷹鷹|롯카쿠호크|Хексхок|हेक्सहॉक|هيكسهوك'),
      b('villain', { a: 'dragon', c: [0xe83a3a, 0xffe0d8, 0x3a6ad8], hat: 'bigcrown', held: 'hex', ex: ['cape'], cape: 0x3a6ad8 }, 'センテドラ|Stratogon|先手龙龙|先手龍龍|센테도라|Стратогон|स्ट्रैटोगॉन|ستراتوغون'),
    ],
    // ファノロナ (fanorona, 2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game — a white ball, a strong point of eight lines, a black
    // ball that changes colour, the arrow of the approach, a row of balls taken at once, the elephant bird's egg, and the top (UR): the 5×9 acacia
    // board itself. Bodies: atlas/avatars/boss/fanorona.js
    fanorona: [
      b('fanorona1', { body: 'white', c: [0xefe2c8, 0x3a3438, 0xff8a3a], hc: [0x6aa850], sc: 0xff8a3a }, 'ワオッコ|Ringtailee|环尾猴仔|環尾猴仔|와옷코|Рингтейли|रिंगटेली|رينغتيلي'),
      b('fanorona2', { body: 'node', c: [0xc08a4a, 0xe8e0d8, 0xd83a4a], hc: [0xd8c080, 0xd83a4a], sc: 0xd83a4a }, 'ゼブモー|Zebumoo|瘤牛哞|瘤牛哞|제부모|Зебуму|ज़ेबूमू|زيبومو'),
      b('fanorona3', { body: 'black', c: [0x2a2220, 0x6ad070, 0xff6b9a], hc: [0x6ad070] }, 'イタズラメレオン|Trickleon|变色龙皮皮|變色龍皮皮|이타즈라메레온|Трикклеон|ट्रिकलियन|تريكليون'),
      b('fanorona4', { body: 'approach', c: [0xc08a4a, 0x5a4a40, 0xffc840] }, 'アイアイン|Ayeinstein|指猴博博|指猴博博|아이아인|Айнштейн|आयइंस्टाइन|آيينشتاين'),
      b('fanorona5', { body: 'chain', c: [0x2a2220, 0xb07040, 0xd8402c], hc: [0x2a2a38], sc: 0x2a2a38 }, 'フォッサンン|Fossan|福萨萨|福薩薩|포산|Фоссан|फ़ॉसन|فوسان'),
      b('fanorona6', { body: 'egg', c: [0xf0e6d0, 0x8a7a60, 0x6a9a5a] }, 'エピオルン|Aepyorn|象鸟宝|象鳥寶|에피오른|Эпиорн|एपियोर्न|إيبيورن'),
      b('fanorona7', { body: 'board', c: [0xc08a4a, 0x2a2a33, 0xffd65a], hc: [0xffd65a], cape: 0xd83a4a }, 'インドリオ|Indrio|因德里奥|因德里奧|인도리오|Индрио|इंड्रियो|إندريو'),
    ],
    chaturaji: [   // チャトラジ (2026-12-04 names approved by the user; 2026-12-05 bodies rebuilt as the game's own things, atlas/avatars/boss/chaturaji.js): the long die (pāśaka), the peacock boat piece (the rules guide マユラン), the horse piece, al-Bīrūnī's manuscript and the raja's elephant piece with the royal parasol
      b('chaturaji1', { body: 'pasaka', c: [0xf2e6cc, 0x9a7a5a, 0xe0ac22] }, 'パサカリス|Pasquirrel|骰子松鼠|骰子松鼠|파사카리스|Пасквиррел|पास्क्विरल|باسكويرل'),
      b('chaturaji2', { body: 'boat', c: [0x1d5fb8, 0x2f9e7a, 0xe0ac22] }, 'マユラン|Mayuran|孔雀兰兰|孔雀蘭蘭|마유란|Маюран|मयूरन|مايوران'),
      b('chaturaji3', { body: 'horse', c: [0xd8b07a, 0xc0301f, 0xe0ac22] }, 'アシュヴァリエ|Ashvalier|骏马骑士|駿馬騎士|아슈발리에|Ашвальер|अश्वालियर|أشفالييه'),
      b('chaturaji4', { body: 'book', c: [0x7a3a20, 0xf4e6c4, 0x2f6b4a] }, 'ビルニクロウ|Birunowl|比鲁尼鸮|比魯尼鴞|비루니크로|Бирунаул|बिरूनउल|بيرونول'),
      b('chaturaji5', { body: 'elephant', c: [0xc8a070, 0xe0ac22, 0xc0301f], cape: 0xc0301f }, 'ジャンボラジャ|Jumboraja|象王大大|象王大大|점보라자|Джамбораджа|जंबोराजा|جامبوراجا'),
    ],
    uttt: [   // アルティメット三目並べ (2026-12-05, ゴルフ水準へ作り直し): every boss IS a thing of the game — a chalk × with a ○ head, the picnic basket
      // (the mathematicians' picnic), the teacher's chalk, the badly drawn notebook (Math with Bad Drawings, 2013), the signpost of the sending rule,
      // the blackboard eraser, and the UR dragon whose belly is the big board (EDSAC's OXO, 1952). Bodies: atlas/avatars/boss/uttt.js
      b('uttt1', { body: 'mark', c: [0xf6f4ec, 0xfff6e8, 0xf6f4ec], hc: [0xffd23a, 0xffffff], sc: 0xd8433b }, 'マルバツン|Tictoon|圈叉叉|圈叉叉|마루바츤|Тиктун|टिकटून|تيكتون'),
      b('uttt2', { body: 'basket', c: [0xd9a860, 0xfff6ee, 0xd8433b], hc: [0xf0d080, 0xd8433b] }, 'ピクニカゴ|Picnibasket|野餐篮篮|野餐籃籃|피크니카고|Пикникорзин|पिकनिबास्केट|بيكنيباسكت'),
      b('uttt3', { body: 'chalk', c: [0xf6f4ec, 0xffffff, 0xeea6b9], hc: [0x2a2a38, 0xeea6b9] }, 'チョークン|Chalkun|粉笔笔|粉筆筆|초쿤|Чокун|चॉकुन|تشوكون'),
      b('uttt4', { body: 'note', c: [0x8fb8e0, 0xfbfaf4, 0xd8433b], hc: [0xeea6b9] }, 'ラクガノート|Doodlenote|涂鸦本本|塗鴉本本|라쿠가노트|Дудлноут|डूडलनोट|دودلنوت'),
      b('uttt5', { body: 'arrow', c: [0xf28aa8, 0xffffff, 0x3f6457], hc: [0x3a8ad8, 0xffd23a], sc: 0x3a8ad8 }, 'ヤジルシン|Arrowson|箭头头|箭頭頭|야지루신|Эрроусон|ऐरोसन|أروسون'),
      b('uttt6', { body: 'eraser', c: [0xc8604a, 0xece6d6, 0xffffff] }, 'ケシゴリラ|Erasorilla|板擦猩猩|板擦猩猩|케시고릴라|Ластирилла|इरेज़ोरिला|إيريزوريلا'),
      b('uttt7', { body: 'dragon', c: [0x4f8a72, 0xe8f4ea, 0xeea6b9], cape: 0x1f2b26 }, 'ココノツドラゴン|Ninefold Dragon|九盘龙|九盤龍|구판드래곤|Девятидракон|नौबोर्ड ड्रैगन|تنين الرقع التسع'),
    ],
    breakthrough: [   // ブレイクスルー (2026-12-05, ゴルフ水準へ作り直し): every boss IS a thing of the game — a boxwood pawn, the software box the game
      // first came in (a Zillions of Games file, 2000), the 7×7 board it was born on (W. Dan Troyka), the cup of the 2001 8×8 Game Design
      // Competition, a laptop for online play, the wall of pawns, and the UR lion whose body is the 8×8 board (small boards solved by computer).
      // Bodies: atlas/avatars/boss/breakthrough.js
      b('breakthrough1', { body: 'pawn', c: [0xf0d49a, 0xfff0dc, 0xc25f37], hc: [0xe9b07c, 0xc25f37], sc: 0xd8433b }, 'ススムリス|Stepsquirrel|前进松鼠|前進松鼠|스스무리스|Шагобелка|स्टेपगिलहरी|ستيبسكويرل'),
      b('breakthrough2', { body: 'box', c: [0x2f6fd0, 0xc8864a, 0xc25f37], hc: [0x2a2a38, 0xc25f37], sc: 0xc25f37 }, 'ジリオンワン|Zilliondog|千万汪|千萬汪|질리언멍|Зиллионпёс|ज़िलियनडॉग|زيليون دوغ'),
      b('breakthrough3', { body: 'board7', c: [0x7a4a2a, 0xe8c890, 0xc25f37], hc: [0x2a2a38, 0xe9b07c] }, 'トロイカホー|Troykowl|特罗伊咕|特羅伊咕|트로이카호|Тройкосыч|ट्रॉयकाउल|ترويكاول'),
      b('breakthrough4', { body: 'trophy', c: [0xe9b07c, 0xffffff, 0x8a3a5a], hc: [0x8a3a5a], sc: 0x8a3a5a }, 'トロフィニャ|Trophcat|奖杯喵|獎盃喵|트로피냐|Трофикот|ट्रॉफ़कैट|تروفكات'),
      b('breakthrough5', { body: 'laptop', c: [0xc8ced8, 0x7a5a40, 0x3a8ad8], hc: [0x3a8ad8], sc: 0x3a8ad8 }, 'ネットホーク|Nethawk|网鹰|網鷹|넷호크|Нетястреб|नेटहॉक|نت هوك'),
      b('breakthrough6', { body: 'wall', c: [0xc25f37, 0xf4e2c8, 0xe9b07c] }, 'カベヤブリ|Wallbuster|破墙牛|破牆牛|카베야부리|Стенолом|वॉलबस्टर|وول باستر'),
      b('breakthrough7', { body: 'lion', c: [0x7a4a2a, 0xfff4e0, 0xc25f37], cape: 0xc25f37 }, 'ヨミキリオン|Solvelion|算尽狮王|算盡獅王|요미키리온|Решалев|सॉल्वलायन|سولفلايون'),
    ],
    diamond: [   // ダイヤモンドゲーム (2026-12-05, ゴルフ水準に作り直し): every boss IS a thing of the game, in the order of its history — a glass marble, Halma's corner camp (1883–84), the tin of 1928 New York, Stern-Halma's star board (1892), the French super jump's arch, Japan's king piece, a point of China's tiaoqi, and the marble king carrying the star (UR). Bodies: atlas/avatars/boss/diamond.js
      b('diamond1', { body: 'marble', c: [0x5ab8f0, 0xffffff, 0xd8433b] }, 'ピョンダマ|Hopmarble|跳跳弹珠|跳跳彈珠|퐁다마|Хопмарбл|हॉपमार्बल|هوبماربل'),
      b('diamond2', { body: 'camp', c: [0x8a5a34, 0xf4ead8, 0x2f6fd0] }, 'ハルマン|Halmon|哈尔曼|哈爾曼|할만|Халмон|हाल्मन|هالمون'),
      b('diamond3', { body: 'tin', c: [0x2f6fd0, 0xf8f0dc, 0xd8283c] }, 'プレスカン|Presstin|普雷斯罐|普雷斯罐|프레스칸|Пресстин|प्रेसटिन|بريستين'),
      b('diamond4', { body: 'star', c: [0xc89a60, 0xf6e6cc, 0x2f9e5b] }, 'シュテルンホー|Sternhoot|星星咕|星星咕|슈테른호|Штернхут|श्टर्नहूट|شتيرنهوت'),
      b('diamond5', { body: 'arc', c: [0xd8b088, 0xffffff, 0x8a5cc9] }, 'ソーテニャ|Sautcat|跳跳喵|跳跳喵|소테냐|Сотеко|सोटकैट|سوتكات'),
      b('diamond6', { body: 'king', c: [0xd8283c, 0xf4e6d0, 0xe9b72c] }, 'ダイヤヌキ|Diamanuki|钻石狸|鑽石狸|다이아누키|Даянуки|डायमानुकी|ديامانوكي'),
      b('diamond7', { body: 'tiao', c: [0xf0dcb4, 0xffffff, 0xd8433b] }, 'ティアオパン|Tiaopanda|跳棋熊猫|跳棋熊貓|탸오판|Тяопанда|तियाओपांडा|تياوباندا'),
      b('diamond8', { body: 'hexboard', c: [0x2f6fd0, 0xbfe0ff, 0xffd34d] }, 'ダイヤモンブル|Diamarble|钻石弹珠王|鑽石彈珠王|다이아몬블|Диамарбл|डायमार्बल|دياماربل'),
    ],
    ugolki: [   // ウゴルキ (2026-12-05, ゴルフ水準へ作り直し): every boss IS a piece, board or rule of the game — the white piece, the cobalt piece, the Gzhel
      // painting on a nesting doll, Halma's board (Monks, about 1883), the chain jump (a troika of pieces), the blockade hut in the other corner, the
      // 3 × 4 camp as a kremlin wall (the 40-move rule) and the UR Gzhel board itself (Koschei). Bodies: atlas/avatars/boss/ugolki.js
      b('ugolki1', { body: 'white', c: [0xf8f8fa, 0x1d3f9a, 0xd83a4a], hc: [0x6a5040, 0xfff4e6] }, 'ウシャンクマ|Ushankub|毛帽熊仔|毛帽熊仔|우샨쿠마|Ушанкуб|उशांकब|أوشانكوب'),
      b('ugolki2', { body: 'cobalt', c: [0x1d3f9a, 0xf8f8fa, 0xd83a4a], hc: [0xd83a4a, 0xfff4e6] }, 'コバルツネ|Cobaltox|钴蓝狐狐|鈷藍狐狐|코바루츠네|Кобальтокс|कोबाल्टॉक्स|كوبالتوكس'),
      b('ugolki3', { body: 'doll', c: [0xf8f8fa, 0x1d3f9a, 0xd83a4a], hc: [0x1d3f9a] }, 'マトリョピョン|Matryoshbun|套娃兔兔|套娃兔兔|마트료퐁|Матрёшбан|मात्र्योशबन|ماتريوشبن'),
      b('ugolki4', { body: 'halma', c: [0x8a5a38, 0xfff6ea, 0x1d3f9a], hc: [0x2a2a38, 0x1d3f9a] }, 'モンクスワン|Monkspup|蒙克汪|蒙克汪|몽쿠스완|Монкспап|मंक्सपप|مونكسباب'),
      b('ugolki5', { body: 'troika', c: [0xf8f8fa, 0xd83a4a, 0x1d3f9a], sc: 0x1d3f9a }, 'トロイカッポ|Troikapony|三驾驹驹|三駕駒駒|도로이캇포|Тройкапони|ट्रोइकापोनी|ترويكابوني'),
      b('ugolki6', { body: 'hut', c: [0x6a5040, 0x3a3440, 0x8a3ad8], hc: [0x8a3ad8] }, 'ババヤニャン|Babayagat|芭芭喵|芭芭喵|바바야냥|Бабаягат|बाबायागैट|باباياغات'),
      b('ugolki7', { body: 'camp', c: [0xd8433b, 0x7a5a46, 0x1d3f9a], hc: [0xd83a4a, 0xffd65a], cape: 0xd83a4a }, 'ボガトベア|Bogatbear|勇士熊熊|勇士熊熊|보가토베어|Богатбер|बोगाटबेयर|بوغاتبير'),
      b('ugolki8', { body: 'board', c: [0x5a5a6a, 0xc8c8d8, 0x46e0a0], cape: 0x2a2a38 }, 'コシェルフ|Koscholf|科西狼狼|科西狼狼|고셰루프|Кощольф|कोशोल्फ़|كوشولف'),
      // (2026-11-19: the celestial levels — the Firebird (Zhar-ptitsa) of Russian tales, flying corner to corner. Gacha-only UR, no rewards for a win.
      //  2026-12-05: rebuilt of the game's things too — a porcelain piece painted with the fire bird, wings of the board's tiles: boss/ugolki.js 'firebird')
      Object.assign(b('angel', { body: 'firebird', c: [0xff7a3a, 0xffd65a, 0xff3d3d], hc: [0xffd65a, 0xff3d6e], cape: 0xc8302a }, 'ジャルプティ|Zharbird|火鸟鸟|火鳥鳥|자르프티|Жарптах|ज़ारबर्ड|زاربيرد'), { cel: 1 }),
    ],
    agon: [   // アゴン (2026-12-05, ゴルフ水準へ作り直し): every boss IS a piece, board or rule of the game — the bone guard, the ebony guard, the hexagonal
      // queen, the printed box of 1842, the Queen's Guard ring round the throne, the six rings spread as a fan (the Great Exhibition), the outer cell
      // where captured pieces are sent (John Bull) and the UR Victorian board itself. Bodies: atlas/avatars/boss/agon.js
      b('agon1', { body: 'bone', c: [0xf2e8d2, 0xfff6f0, 0xff8fb0], hc: [0xfff4f8, 0xff8fb0] }, 'ボンネチュー|Bonnetchu|软帽吱吱|軟帽吱吱|본네추|Боннетчу|बॉनेटचू|بونيتشو'),
      b('agon2', { body: 'ebony', c: [0x2a2226, 0xfff6ea, 0xd8a840], hc: [0x2a2a38, 0xd8a840] }, 'ジェントワン|Gentlewoof|绅士汪|紳士汪|젠토완|Джентлвуф|जेंटलवूफ़|جنتلووف'),
      b('agon3', { body: 'queen', c: [0x2a2226, 0xffffff, 0x8a5ad8] }, 'レディニャン|Ladypurr|淑女喵|淑女喵|레디냥|Лейдипурр|लेडीपर|ليديبر'),
      b('agon4', { body: 'box', c: [0x3a5a3a, 0xf4ece0, 0x2a2a38], hc: [0x2a2a38, 0xd8b050] }, 'ミュージホー|Museowl|博物咕|博物咕|뮤지호|Мьюзоул|म्यूज़ाउल|ميوزاول'),
      b('agon5', { body: 'guard', c: [0xd83a4a, 0xf4e2cc, 0x2a2226], hc: [0x1e1e26, 0xffd65a] }, 'ベアスキン|Bearskin|卫兵熊熊|衛兵熊熊|베아스킨|Беарскин|बेयरस्किन|بيرسكين'),
      b('agon6', { body: 'fan', c: [0x2a8ad8, 0xc8e8ff, 0x46c890] }, 'クリスタジャク|Crystafan|水晶孔孔|水晶孔孔|구리스타자쿠|Кристафан|क्रिस्टाफ़ैन|كريستافان'),
      b('agon7', { body: 'cell', c: [0x7a2a2a, 0xf4dcc0, 0x3a6ad8], hc: [0x3a3a48, 0xd83a4a], sc: 0x3a6ad8 }, 'ジョン・ブル|John Bull|约翰牛|約翰牛|존불|Джон Булль|जॉन बुल|جون بول'),
      b('agon8', { body: 'board', c: [0x6a3a22, 0xfff4e0, 0x6a3ad8], cape: 0x6a3ad8 }, 'ヴィクトリオン|Victorion|维多狮宝|維多獅寶|빅토리온|Викторион|विक्टोरियन|فيكتوريون'),
      // (2026-11-19: the celestial levels — a seraph seated at the heart of the hexagon board. Gacha-only UR, no rewards for a win.
      //  2026-12-05: rebuilt of the game's things too — the throne cell as its body, six wings of the rings' cells: boss/agon.js 'seraph')
      Object.assign(b('angel', { body: 'seraph', c: [0xfffaf2, 0xffffff, 0xb88aff], hc: [0xffd65a], cape: 0xb88aff }, 'ヘクセラフ|Hexeraph|六角天咩|六角天咩|헥세라프|Гексераф|हेक्सेराफ़|هيكسيراف'), { cel: 1 }),
    ],
    // amazons (2026-11-11 the user: the Amazon feel up front) — the rainforest of the Amazon and the Amazon warriors of the Greek
    // myths: bows and the game's fire arrows; the top two are the myths' queens Penthesilea and Hippolyta
    amazons: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/amazons.js — the amazon piece, the bow, the arrow, the quiver, the fire arrow's flame, the burnt square, Penthesilea's armoured piece, Hippolyta's board-shield and girdle (the celestial Artemis keeps her plush)
      b('amazons1', { body: 'queen', c: [0x7a5238, 0xf0d8b8, 0x3aa86a] }, 'ジャイオッタ|Giotter|大獭獭|大獺獺|자이옷타|Джайоттер|जायऑटर|جايوتر'),
      b('amazons2', { body: 'bow', c: [0x9a6a40, 0xd8a048, 0x3aa86a] }, 'ユミザル|Bowmonk|弓弓猴|弓弓猴|유미자루|Боумонк|बोमंक|بومونك'),
      b('amazons3', { body: 'arrow', c: [0xc8a070, 0x2a2a30, 0xff8a2a] }, 'オオハシャン|Toucash|巨嘴商商|巨嘴商商|오하샨|Тукэш|टूकैश|توكاش'),
      b('amazons4', { body: 'quiver', c: [0x2a7ae8, 0x1a1a22, 0xffd030] }, 'ヤドクケロ|Dartlet|毒箭呱呱|毒箭呱呱|야도쿠케로|Дартлет|डार्टलेट|دارتليت'),
      b('amazons5', { body: 'flame', c: [0xe83a1a, 0xff8a2a, 0x8a8e96] }, 'オウギーグル|Harpyx|角雕雕|角雕雕|오기구루|Гарпикс|हार्पिक्स|هاربيكس'),
      b('amazons6', { body: 'burnt', c: [0x2a2420, 0xff7a2a, 0xe8b058] }, 'ジャガウォー|Jaguarrior|豹勇勇|豹勇勇|자가워|Джагуаррио|जगुआरियर|جاغواريور'),
      b('amazons7', { body: 'warqueen', c: [0xc8963a, 0xf4ecdc, 0xb83a3a] }, 'ペンテシレイア|Penthesilea|彭忒西勒亚|彭忒西勒亞|펜테실레이아|Пентесилея|पेंथेसिलिया|بنثيسيليا'),
      b('amazons8', { body: 'shield', c: [0x6a4a2a, 0xf0b850, 0x2a8a5a], cape: 0x2a8a5a }, 'ヒッポリュテ|Hippolyta|希波吕忒|希波呂忒|히폴리테|Ипполита|हिप्पोलिटा|هيبوليتا'),
      // (2026-11-19: the celestial levels — Artemis, the hunting goddess with her sacred deer — the arrows. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'deer', c: [0xe8c8a0, 0xfff4e6, 0x8ad8ff], hat: 'laurel', hc: [0xffd65a], hat2: 'halo', held: 'bow', ex: ['angelwings', 'robe'], rc: 0xf4f0ff }, 'アルテミジカ|Artemideer|阿尔忒鹿|阿爾忒鹿|아르테미지카|Артемидир|आर्टेमिडियर|أرتيميدير'), { cel: 1 }),
    ],
    konane: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/konane.js — white coral, black lava, the checkered stones, the basalt boulder, the lauhala mat, the calabash of stones, Kamehameha's feather cloak, Pele the lava (the celestial pueo keeps its plush)
      b('konane1', { body: 'coral', c: [0xf4f0e6, 0x9aa0aa, 0xff8fb0] }, 'モンザラシ|Monkseel|僧海豹豹|僧海豹豹|몬자라시|Монксил|मंकसील|مونكسيل'),
      b('konane2', { body: 'lava', c: [0x2a2a30, 0x9ad0a0, 0xfff4dc] }, 'ホヌッピ|Honupi|霍努努|霍努努|호눗피|Хонупи|होनुपी|هونوبي'),
      b('konane3', { body: 'column', c: [0xf4f0e6, 0x2a2a30, 0xffd030] }, 'ネネリン|Nenelin|妮妮雁|妮妮雁|네네린|Ненелин|नेनेलिन|نينيلين'),
      b('konane4', { body: 'boulder', c: [0x7a7a80, 0x9a7a7a, 0x3a8a4a] }, 'カマプアア|Kamapua\'a|卡玛普阿阿|卡瑪普阿阿|카마푸아아|Камапуаа|कामापुआ|كاماپوعا'),
      b('konane5', { body: 'mat', c: [0xd8b878, 0xfaf2ea, 0xff8fb0] }, 'フラピョン|Hulabun|草裙兔兔|草裙兔兔|후라퐁|Хулабан|हुलाबन|هولابن'),
      b('konane6', { body: 'bowl', c: [0x7a4a24, 0x6a5a4a, 0xffd030] }, 'イオホーク|Iohawk|伊奥鹰鹰|伊奧鷹鷹|이오호크|Иохок|इओहॉक|إيوهوك'),
      b('konane7', { body: 'cloak', c: [0xd8283c, 0xffd030, 0x8a6a50] }, 'カメハメベア|Kamehabear|卡美熊熊|卡美熊熊|가메하메베어|Камехабер|कामेहाबेयर|كاميهابير'),
      b('konane8', { body: 'molten', c: [0x2a2224, 0xff6a1a, 0xffc040] }, 'ペレ|Pele|佩蕾|佩蕾|펠레|Пеле|पेले|بيليه'),
      // (2026-11-19: the celestial levels — the pueo owl, a Hawaiian guardian spirit (ʻaumakua), with a lei. Gacha-only UR, no rewards for a win)
      Object.assign(b('angel', { a: 'owl', c: [0xc8a070, 0xfff4e2, 0x2a2a38], hat: 'flowers', hc: [0xff8fb0, 0xffd65a], hat2: 'halo', held: 'stone', ex: ['angelwings', 'necklace'] }, 'プエオカミ|Pueowl|普埃奥咕|普埃奧咕|푸에오카미|Пуэоул|पुएओउल|بويوول'), { cel: 1 }),
    ],
    latrunculi: [   // ancient Rome (2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game — a bone counter, a glass counter, the helmet counter, Varro's wax tablet, the poet's scroll, a legion's scutum with the board, and the top (UR): a stone board dug up, the master of the Laus Pisonis. Bodies: atlas/avatars/boss/latrunculi.js
      b('latrunculi1', { body: 'bone', c: [0xf2e8d2, 0xfffaf2, 0x8a2f72], hc: [0xc8a070], sc: 0x8a2f72 }, 'ロマメェ|Romabaa|罗马咩|羅馬咩|로마메|Ромабэ|रोमाबा|رومابا'),
      b('latrunculi2', { body: 'glass', c: [0x6fbfa8, 0xd8c8ff, 0xd8b040] }, 'ガラスニャン|Glasspurr|琉璃喵|琉璃喵|가라스냥|Глассапурр|ग्लासपर|غلاسبر'),
      b('latrunculi3', { body: 'helm', c: [0xf0ece4, 0xff9a4a, 0xc83a3a], cape: 0xc83a3a }, 'ヨウヘイツネ|Mercenfox|佣兵狐狐|傭兵狐狐|요헤이츠네|Мерценфокс|मर्सेनफ़ॉक्स|ميرسينفوكس'),
      b('latrunculi4', { body: 'tablet', c: [0x9a6a40, 0x2a2420, 0xc8a040] }, 'ウァロホー|Varrowl|瓦罗咕|瓦羅咕|와로호|Варроул|वैराउल|فاراول'),
      b('latrunculi5', { body: 'scroll', c: [0xe8d8a8, 0x8a5a30, 0xc83a7a], hc: [0x6ad37a] }, 'シジンチュン|Poetweet|诗诗鸟|詩詩鳥|시진춘|Поэтвит|पोएट्वीट|بويتويت'),
      b('latrunculi6', { body: 'scutum', c: [0xb8282a, 0xc8a040, 0x8a8a92], cape: 0xc83a3a }, 'レギオガミ|Legiolf|军团狼狼|軍團狼狼|레기오가미|Легиольф|लेजियोल्फ़|ليجيولف'),
      b('latrunculi7', { body: 'slab', c: [0xb8b0a0, 0x5a5246, 0x6a2358], hc: [0x6ad37a], cape: 0x6a2358 }, 'ピソオン|Pision|皮索狮宝|皮索獅寶|피소온|Пизион|पिसियन|بيسيون'),
    ],
    foxgeese: [   // 狐とガチョウ (2026-12-05, ゴルフ水準へ作り直し): every boss IS a piece, board or record of the hunt game — a goose piece, the hen of
      // Fox and Hens, the vellum of Grettis saga (halatafl), one of Edward IV's 26 hounds, the wolf of Wolf and Sheep on its chequered square,
      // Queen Victoria's round marble board, and the UR crowned fox piece (Edward IV's two foxes). Bodies: atlas/avatars/boss/foxgeese.js
      b('foxgeese1', { body: 'goose', c: [0xfbf8f0, 0xd8b07a, 0xa87a4a], sc: 0x6a9ad8 }, 'ネボガチョ|Snoozegoose|瞌睡鹅鹅|瞌睡鵝鵝|네보가초|Снузгус|स्नूज़गूज़|سنوزغوز'),
      b('foxgeese2', { body: 'hen', c: [0xc87a3a, 0xd8b07a, 0xa87a4a] }, 'ハタケッコ|Farmcluck|农场咯咯|農場咯咯|하타켓코|Фармклак|फ़ार्मक्लक|فارمكلاك'),
      b('foxgeese3', { body: 'saga', c: [0xf2e6c8, 0xf6f2ea, 0x3a6a9a] }, 'サガメェ|Sagabaa|萨迦咩|薩迦咩|사가메|Сагабэ|सागाबा|ساغابا'),
      b('foxgeese4', { body: 'hound', c: [0xd8dce4, 0xc8ced8, 0x9aa0ac] }, 'ロイヤルワン|Royalwoof|御猎汪|御獵汪|로이야루완|Ройалвуф|रॉयलवूफ़|رويالووف'),
      b('foxgeese5', { body: 'wolf', c: [0x6a6a74, 0xe6e2dc, 0x2a2a38], hc: [0x5a4030, 0xe8dcc8] }, 'オイカケガミ|Chasolf|追追狼|追追狼|오이카케가미|Чейсольф|चेसोल्फ़|تشيسولف'),
      b('foxgeese6', { body: 'marble', c: [0xf0ece6, 0xffffff, 0x8a5ac8], cape: 0x8a5ac8 }, 'マジェスグース|Majesgoose|陛下鹅鹅|陛下鵝鵝|마제스구스|Мажесгус|मैजेसगूज़|ماجيسغوز'),
      b('foxgeese7', { body: 'fox', c: [0xe8782e, 0xd8b07a, 0xa87a4a], cape: 0xb02a3a }, 'エドワツネ|Edwox|爱德狐狐|愛德狐狐|에도와츠네|Эдвокс|एडवॉक्स|إدوكس'),
    ],
    patolli: [   // the Aztec game of beans and stakes (2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game or its record, within claude/patolli-spec.md §0 — a bean, the rolled petate, the red and blue pebbles, an old book of the record, the board drawn in rubber on a hide, the 1960 book of the reconstruction, and the top (UR): the X-shaped board itself with Macuilxochitl's crown. Bodies: atlas/avatars/boss/patolli.js
      b('patolli1', { body: 'bean', c: [0x1b1410, 0xfaf4ea, 0xd8452c], hc: [0xd8bd7c, 0xd8452c] }, 'マメヒロチュン|Beanpeep|拾豆啾|拾豆啾|마메히로춘|Бинпип|बीनपीप|بينبيب'),
      b('patolli2', { body: 'mat', c: [0xd8bd7c, 0x1b120d, 0xd8452c], hc: [0xd8bd7c, 0x1b120d] }, 'ゴザアミピョン|Matbun|编席兔兔|編蓆兔兔|고자아미퐁|Матбан|मैटबन|ماتبن'),
      b('patolli3', { body: 'pebble', c: [0x2f6fb8, 0xc8402c, 0xf4e2c4], hc: [0xc8402c] }, 'コイシキッキ|Pebblemonk|石子叽叽|石子叽叽|고이시킷키|Пебблмонк|पेबलमंक|بيبلمونك'),
      b('patolli4', { body: 'codex', c: [0x7a4a2a, 0xefe0b8, 0x7a1e10] }, 'キロクジカ|Chronideer|记录鹿鹿|記錄鹿鹿|기로쿠지카|Хронидир|क्रोनीडियर|كرونيديير'),
      b('patolli5', { body: 'hide', c: [0xd8b48a, 0x1b120d, 0x12a4b8] }, 'カキカキホー|Scribowl|书记咕|書記咕|가키가키호|Скрайбоул|स्क्राइबाउल|سكرايباول'),
      b('patolli6', { body: 'book', c: [0x2a4a8a, 0xfbfaf4, 0xf0c040], hc: [0x5a4a3a], sc: 0x12a4b8 }, 'フクゲンベア|Restorbear|复原熊熊|復原熊熊|후쿠겐베어|Ресторбер|रेस्टोरबेयर|ريستوربير'),
      b('patolli7', { body: 'xboard', c: [0xd8bd7c, 0x12a4b8, 0xd8452c], cape: 0xd8452c }, 'マクイルショチトル|Macuilxochitl|五花神|五花神|마쿠일쇼치틀|Макуильшочитль|माकुइलशोचित्ल|ماكويلشوتشيتل'),
    ],
    ludo: [   // ルドー (2026-12-05, ゴルフ水準に作り直し): every boss IS a thing of the game — a pawn, the die, the cloth cross board of pachisi, the papers of 1896, the star square, the home triangles, and the whole board (Akbar's courtyard, UR). Bodies: atlas/avatars/boss/ludo.js
      b('ludo1', { body: 'pawn', c: [0xd8283c, 0xfff4ee, 0xff8a3a] }, 'ラングッキー|Languree|叶猴仔|葉猴仔|랑굿키|Лангури|लंगूरी|لانغوري'),
      b('ludo2', { body: 'die', c: [0xd8b080, 0xfff0dc, 0xe83a5a] }, 'ラジャクダ|Rajcamel|拉贾驼驼|拉賈駝駝|라자쿠다|Раджкэмел|राजकैमल|راجكاميل'),
      b('ludo3', { body: 'cloth', c: [0xb8282e, 0xfff4e0, 0xffd65a] }, 'チョウパルニャ|Chaupurr|乔帕喵|喬帕喵|조파루냐|Чаупурр|चौपर|تشاوبر'),
      b('ludo4', { body: 'patent', c: [0xd8c0a0, 0xfff6ea, 0x3a6ad8] }, 'トッキョワン|Patenpup|专利汪|專利汪|돗쿄완|Патенпап|पेटेनपप|باتينباب'),
      b('ludo5', { body: 'star', c: [0xffa040, 0xfff4e6, 0x2a2a38] }, 'ベンガルガー|Bengalgar|孟加虎虎|孟加虎虎|벵가루가|Бенгалгар|बंगालगर|بنغالغار'),
      b('ludo6', { body: 'home', c: [0xb8bcd0, 0xf0f2fa, 0xd83a4a] }, 'イクサゾウ|Warphant|战象象|戰象象|이쿠사조|Уорфант|वॉरफ़ैंट|وورفانت'),
      b('ludo7', { body: 'board', c: [0xf0c070, 0xfff4e0, 0xe83a5a] }, 'アクバライオン|Akbarion|阿克巴狮宝|阿克巴獅寶|아쿠바라이온|Акбарион|अकबरियन|أكباريون'),
    ],
    carrom: [   // キャロム (2026-12-05, ゴルフ水準に作り直し): every boss IS a thing of the game — a white man, a black man, the striker, a corner pocket, the baseline with its arrows, the red queen, and the whole board with its four pockets (UR). Bodies: atlas/avatars/boss/carrom.js
      b('carrom1', { body: 'white', c: [0xf2dcb0, 0xfff0dc, 0x3aa84a] }, 'ヤシリン|Palmirrel|椰栗栗|椰栗栗|야시린|Палмирел|पामिरल|باميريل'),
      b('carrom2', { body: 'black', c: [0x2a2420, 0xf0ffe8, 0xe83a3a] }, 'ベランパロ|Verandarrot|阳台鹦鹦|陽台鸚鸚|베란파로|Верандаррот|वेरांडारॉट|فيرانداروت'),
      b('carrom3', { body: 'striker', c: [0xf8f6f0, 0xffe0c8, 0xff8a3a] }, 'ハジキッキ|Flickmonk|弹弹猴|彈彈猴|하지킷키|Фликмонк|फ़्लिकमंक|فليكمونك'),
      b('carrom4', { body: 'pocket', c: [0x5a3420, 0xf4dfb0, 0xffd65a] }, 'ストライモー|Strikemoo|击球哞|擊球哞|스토라이모|Страйкму|स्ट्राइकमू|سترايكمو'),
      b('carrom5', { body: 'baseline', c: [0xf4dfb0, 0xfff4e0, 0x2a2a38] }, 'エースパード|Acepard|王牌豹豹|王牌豹豹|에스파도|Эйспард|ऐसपार्ड|إيسبارد'),
      b('carrom6', { body: 'queen', c: [0xd02838, 0xc8e0ff, 0x46c890] }, 'クジャクイーン|Peaqueen|孔雀后后|孔雀后后|구자쿠인|Пиквин|पीक्वीन|بيكويين'),
      b('carrom7', { body: 'board', c: [0x6a3a20, 0xfff4e0, 0xd83a4a] }, 'マハラジャイオン|Maharajion|大君狮宝|大君獅寶|마하라자이온|Махараджион|महाराजियन|مهاراجيون'),
    ],
    hockey: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/hockey.js — the puck, the arcade cabinet, the mallet, the goal, the air-hole surface, the scoreboard, Munro's 1932 table
      b('hockey1', { body: 'puck', c: [0x1d1f26, 0xffffff, 0x2f6fd0] }, 'リンクペン|Rinkguin|冰场企企|冰場企企|린쿠펜|Ринкгвин|रिंकग्विन|رينكغوين'),
      b('hockey2', { body: 'arcade', c: [0xff6b3a, 0x9a6a48, 0x2f6fd0] }, 'ゲーセンオッタ|Arcotter|电玩獭獭|電玩獺獺|게센옷타|Аркоттер|आर्कऑटर|أركوتر'),
      b('hockey3', { body: 'striker', c: [0xff8a3a, 0xfff4e6, 0x2f6fd0] }, 'パックツネ|Puckfox|控球狐狐|控球狐狐|팟쿠츠네|Пакфокс|पकफ़ॉक्स|باكفوكس'),
      b('hockey4', { body: 'goal', c: [0x8a94a8, 0x3a3f4e, 0xd83a4a] }, 'ゴーリーガミ|Goalolf|守门狼狼|守門狼狼|고리가미|Гоулольф|गोलोल्फ़|غولولف'),
      b('hockey5', { body: 'surface', c: [0xf4f8fc, 0x2f6fd0, 0xd83a4a] }, 'スラップモー|Slapmoo|猛射哞|猛射哞|스랏푸모|Слэпму|स्लैपमू|سلابمو'),
      b('hockey6', { body: 'board', c: [0x23262e, 0xff3a3a, 0xb08a68] }, 'エアホッホー|Airhoot|气垫咕咕|氣墊咕咕|에아홋호|Эйрхут|एयरहूट|إيرهوت'),
      b('hockey7', { body: 'munro', c: [0x9a6a40, 0xf4f8fc, 0xd83a4a], cape: 0xd83a4a }, 'マンローベア|Munrobear|曼罗熊熊|曼羅熊熊|만로베어|Манробер|मनरोबेयर|مونروبير'),
    ],
    botao: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/botao.js — the button, the ball, the flicking card, the goal, the festival bull's costume, the corner flag, the felt pitch
      b('botao1', { body: 'button', c: [0x3aa860, 0x8ac070, 0xf5c518] }, 'ハマコウラ|Beachshell|沙滩龟龟|沙灘龜龜|하마코라|Бичшелл|बीचशेल|بيتششيل'),
      b('botao2', { body: 'ball', c: [0xfbfaf4, 0xf0a030, 0x1d8a3c] }, 'タマリーノ|Tamarino|小绢绢|小絹絹|다마리노|Тамарино|तामारिनो|تامارينو'),
      b('botao3', { body: 'paleta', c: [0x2a8ae8, 0xc8e8ff, 0xffd23c] }, 'ドリブケロ|Dribbit|运球呱呱|運球呱呱|도리부케로|Дриббит|ड्रिबिट|دريبيت'),
      b('botao4', { body: 'goal', c: [0xfbfaf4, 0x4a7a3a, 0xf5c518] }, 'ワニーパー|Caikeeper|鳄鳄门神|鱷鱷門神|와니파|Кайкипер|काइकीपर|كايكيبر'),
      b('botao5', { body: 'bumba', c: [0x18181e, 0xfbfaf4, 0xe83a6a] }, 'ブンバ・メウ・ボイ|Bumba-meu-boi|彩牛|彩牛|붐바 메우 보이|Бумба-меу-бой|बुम्बा मेउ बोई|بومبا ميو بوي'),
      b('botao6', { body: 'flag', c: [0xe83a3a, 0x2a6ad8, 0xffe060] }, 'マカウリン|Macawlin|金刚鹦鹦|金剛鸚鸚|마카우린|Макаулин|मकॉलिन|ماكاولين'),
      b('botao7', { body: 'pitch', c: [0xe8b048, 0x2a9a4a, 0x1d8a3c], cape: 0x1d8a3c }, 'ジャガルティスタ|Jaguartist|画豹豹|畫豹豹|자가루티스타|Джагуартист|जगुआर्टिस्ट|جاغوارتيست'),
    ],
    // カーリングリバーシ (2026-12-09 ユーザー「相手のアトラモを用意して」): every boss IS a thing of the game — a reversi disc on its edge,
    // a chunk of the moat's drift ice, the house, the 8 × 8 ice board, the moat's water, the glacier wall, and (UR) a curling stone of
    // Ailsa Craig granite (the island whose granite makes the stones, and a puffin colony). Bodies: atlas/avatars/boss/icereversi.js
    icereversi: [
      b('icereversi1', { body: 'disc', c: [0xf6f4ee, 0x17181c, 0x8a6248] }, 'イシラッコ|Stonotter|石獭獭|石獺獺|이시랏코|Стоноттер|स्टोनऑटर|ستونوتر'),
      b('icereversi2', { body: 'floe', c: [0xbfe6fb, 0x1d2430, 0xf4a020] }, 'フロペン|Floeguin|浮冰企企|浮冰企企|후로펜|Флоэгвин|फ़्लोग्विन|فلوغوين'),
      b('icereversi3', { body: 'house', c: [0x2f6fc8, 0xf6fafd, 0xe0463c] }, 'ティーホー|Teehoot|靶心咕咕|靶心咕咕|티호|Тихут|टीहूट|تيهوت'),
      b('icereversi4', { body: 'board', c: [0xcfeefc, 0xf6f4ee, 0x2f6fa8] }, 'マスクマ|Squarebear|格子熊熊|格子熊熊|마스쿠마|Сквербер|स्क्वेयरबेयर|سكويربير'),
      b('icereversi5', { body: 'moat', c: [0x14507e, 0xd8e4ee, 0xf4ecd8] }, 'ホリッカク|Moatwhal|护城角鲸|護城角鯨|호릿카쿠|Моутвал|मोटवाल|موتوال'),
      b('icereversi6', { body: 'wall', c: [0xa8dcf4, 0x9a6a50, 0xf4ecd8] }, 'カベイウチ|Wallrus|冰墙海象|冰牆海象|카베이우치|Уоллрус|वॉलरस|والروس'),
      b('icereversi7', { body: 'ailsa', c: [0x8a8e94, 0xf6f4ee, 0xf07020] }, 'エイルサフィン|Ailsaffin|艾莎海鹦|艾莎海鸚|에일사핀|Эйлсаффин|एल्साफ़िन|إيلسافين'),
    ],
    // モグラたたきリバーシ (2026-12-16 ユーザー「アトラモの整備」): every boss IS a thing of the game — the squeaky hammer's head, the miner's
    // helmet (half black, half white), the lawn lid over a hole, a reversi disc, the lawn board, the dizzy star, and (UR) a 1970s
    // whack-a-mole machine of the game halls with a star-nosed mole popping out. Bodies: atlas/avatars/boss/molereversi.js
    molereversi: [
      b('molereversi1', { body: 'hammer', c: [0xf0483c, 0xfff6e0, 0xe8a85a] }, 'ハンマスター|Hammster|锤锤仓鼠|錘錘倉鼠|한마스터|Хаммстер|हैमस्टर|هامستر'),
      b('molereversi2', { body: 'helmet', c: [0x1c1d22, 0xf4f1e8, 0xffd34a] }, 'ヘルマジロ|Helmadillo|头盔犰犰|頭盔犰犰|헤루마지로|Хелмадилло|हेल्माडिलो|هيلماديلو'),
      b('molereversi3', { body: 'lid', c: [0x6cc04a, 0xeaf4c8, 0x5fb04d] }, 'フタケロ|Lidribbit|盖盖呱呱|蓋蓋呱呱|후타케로|Лидриббит|लिडरिबिट|ليدريبيت'),
      b('molereversi4', { body: 'disc', c: [0x8ccf7a, 0x1c1d22, 0xf4f1e8] }, 'ウラガメ|Flipshell|翻翻龟龟|翻翻龜龜|우라가메|Флипшелл|फ़्लिपशेल|فليبشيل'),
      b('molereversi5', { body: 'board', c: [0x4c9a3d, 0xfbf7ee, 0xf4e6d6] }, 'シバメェ|Lawnlamb|草坪咩咩|草坪咩咩|시바메에|Лонлэмб|लॉनलैम्ब|لونلامب'),
      b('molereversi6', { body: 'stars', c: [0xffd84a, 0xfff4c0, 0xf49a24] }, 'ピヨボシ|Starpeep|晕星啾啾|暈星啾啾|피요보시|Старпип|स्टारपीप|ستاربيب'),
      b('molereversi7', { body: 'arcade', c: [0xc08048, 0x3a3036, 0xf49aae] }, 'アーケモグ|Arcamole|街机鼹鼹|街機鼴鼴|아케모구|Аркамоул|आर्कामोल|أركامول'),
    ],
    crokinole: [   // クロキノール (2026-12-05, ゴルフ水準に作り直し): every boss IS a thing of the game — a stack of discs, a rubber-sleeved peg, the ditch, the scoring rings, a quarter of the board with its pegs, a black disc, and the octagonal board of 1876 (UR). Bodies: atlas/avatars/boss/crokinole.js
      b('crokinole1', { body: 'stack', c: [0xf0d8a8, 0xf0dcc0, 0xc8282e] }, 'ログビバー|Cabeaver|木屋狸狸|木屋狸狸|로구비바|Кабивер|कैबीवर|كابيفر'),
      b('crokinole2', { body: 'peg', c: [0xd8b080, 0xffffff, 0x2a6ad8] }, 'カンジキピョン|Snowshoebun|雪鞋兔兔|雪鞋兔兔|간지키퐁|Сноушубан|स्नोशूबन|سنوشوبن'),
      b('crokinole3', { body: 'ditch', c: [0x1e5a34, 0xfff4e6, 0xc8282e] }, 'メプルコン|Mapleko|枫叶狐狐|楓葉狐狐|메푸루콘|Мейплко|मेपलको|مابلكو'),
      b('crokinole4', { body: 'target', c: [0xf0d8a8, 0xffffff, 0x2a2a38] }, 'ジャッジホー|Refowl|裁判咕咕|裁判咕咕|잣지호|Рефоул|रेफ़ाउल|ريفاول'),
      b('crokinole5', { body: 'quarter', c: [0xf0d8a8, 0xd8c0a0, 0x3a2a1a] }, 'ムースケ|Moosley|驼鹿鹿|駝鹿鹿|무스케|Музли|मूज़ली|موزلي'),
      b('crokinole6', { body: 'black', c: [0x1a1a1e, 0xf4f4f4, 0xc8282e] }, 'ルーニー|Loonie|鲁尼|魯尼|루니|Луни|लूनी|لوني'),
      b('crokinole7', { body: 'octagon', c: [0x3a2014, 0xf0dcc0, 0xc8282e] }, 'ウェットラベア|Wettlabear|韦特熊熊|韋特熊熊|웻토라베어|Ветлабер|वेटलाबेयर|ويتلابير'),
    ],
    // アルケルケ (alquerque, 2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game — a brass piece, a carpet woven with the board,
    // the Book of Songs manuscript, the jump capture, a knight's shield painted with the board, an Alhambra zellige panel, and the open
    // Book of Games of Alfonso X (1283). Bodies: atlas/avatars/boss/alquerque.js
    alquerque: [
      b('alquerque1', { body: 'brass', c: [0xd8b04a, 0xfff8ee, 0x2a4aa8], sc: 0x2a4aa8 }, 'パティオニャン|Patiokit|庭院喵|庭院喵|파티오냥|Патиокит|पैटियोकिट|باتيوكيت'),
      b('alquerque2', { body: 'carpet', c: [0x9a2a24, 0xd8b080, 0xffd65a], hc: [0x9a2a24, 0xffd65a], sc: 0x2a6a6a }, 'ジュータンダ|Carpamel|地毯驼驼|地毯駝駝|주탄다|Карпамел|कार्पामेल|كارباميل'),
      b('alquerque3', { body: 'book', c: [0x2a6a6a, 0xf4ead0, 0xffd65a], hc: [0x2a6a6a, 0xffd65a] }, 'イスファホー|Isfahowl|伊斯咕|伊斯咕|이스파호|Исфахоул|इस्फ़हाउल|إسفهاول'),
      b('alquerque4', { body: 'jump', c: [0x2a4aa8, 0x9a7a5a, 0xd8b04a], hc: [0x7a4a2a, 0xd8402c] }, 'ファルコネロ|Falconero|鹰匠隼隼|鷹匠隼隼|파루코네로|Фальконеро|फ़ाल्कोनेरो|فالكونيرو'),
      b('alquerque5', { body: 'shield', c: [0xd8a040, 0xe8d8c0, 0xd83a4a], hc: [0xc8ccd8, 0xd8a040] }, 'カバジェリート|Caballerito|骑士驹驹|騎士駒駒|가바예리토|Кабальерито|कबायेरितो|كاباييريتو'),
      b('alquerque6', { body: 'zellige', c: [0xf0e6d0, 0x2a4aa8, 0x2a8a6a], hc: [0xffd65a, 0x3a6ad8] }, 'アルハンゼル|Alhazelle|红宫羚羚|紅宮羚羚|아루한제루|Альхазель|अलहाज़ेल|ألهازيل'),
      b('alquerque7', { body: 'libro', c: [0xf6ecd4, 0xf0c070, 0x9a2a24], hc: [0xffd65a, 0x9a2a24], cape: 0x9a2a24 }, 'アルフォンレオ|Alfonleo|阿方狮宝|阿方獅寶|아루폰레오|Альфонлео|अल्फ़ोनलियो|ألفونليو'),
    ],
    // ヒット＆ブロー (2026-11-16): code-breakers — a cub detective, the bull of the old pencil game Bulls & Cows, a fox who hides
    // the pins, a Bletchley Park falcon, a wild-guess frog, Knuth's owl (any code in five guesses, 1977), and Meirowitz, the
    // postmaster who made Mastermind (1970).
    hitblow: [   // ヒット＆ブロー (2026-12-05, ゴルフ水準へ作り直し): every boss IS a thing of the game — a glass gem of the game (ピョンロック, also the
      // rules guide), the Bulls and Cows sheet, the case that hides the code, a cipher rotor (Bletchley Park), the answer pins, Knuth's decision
      // tree (five guesses, 1977) and the UR board itself (Meirowitz's Mastermind, 1970). Bodies: atlas/avatars/boss/hitblow.js
      b('hitblow1', { body: 'gem', c: [0xff4f5e, 0xffffff, 0x22285a], hc: [0x8a6a48, 0x6a4a30] }, 'ピョンロック|Bunlock|侦探兔兔|偵探兔兔|퐁록|Банлок|बनलॉक|بنلوك'),
      b('hitblow2', { body: 'sheet', c: [0xfffdf4, 0x3a2a24, 0xd83a4a], hc: [0xd83a4a] }, 'ブルカウ|Bullcow|牛牛猜|牛牛猜|부루카우|Булкау|बुलकाउ|بولكاو'),
      b('hitblow3', { body: 'case', c: [0x7a4ad8, 0xfff4e6, 0xff9a4a], hc: [0x2a2a38, 0x7a4ad8] }, 'ピンカクコン|Pinsly|藏针狐狐|藏針狐狐|핀카쿠콘|Пинсли|पिनस्ली|بينسلي'),
      b('hitblow4', { body: 'rotor', c: [0x2a2a30, 0xe8e2d0, 0x2b3683], hc: [0x2b3683], sc: 0x2b3683 }, 'ブレッチブサ|Bletchcon|布莱隼隼|布萊隼隼|부렛치부사|Блетчкон|ब्लेचकॉन|بليتشكون'),
      b('hitblow5', { body: 'pins', c: [0x3ac85a, 0xd8f8c8, 0xa6e81f], hc: [0xf5c518] }, 'アテズッケロ|Ribbiguess|瞎猜呱呱|瞎猜呱呱|아테즛케로|Риббигесс|रिबीगेस|ريبيغيس'),
      b('hitblow6', { body: 'tree', c: [0xe8e0d0, 0xf4eadc, 0x2b3683], hc: [0x2a2a38, 0xffd65a] }, 'クヌースホー|Knuthowl|克努咕|克努咕|구누스호|Кнутоул|क्नूथाउल|كنوثاول'),
      b('hitblow7', { body: 'board', c: [0x22285a, 0xfff4e0, 0xffd65a], hc: [0x2b3683, 0xffd65a], cape: 0x2b3683 }, 'メイロヴィオン|Meirowion|梅罗狮宝|梅羅獅寶|메이로비온|Мейровион|मेइरोवियन|ميروفيون'),
    ],
    // 立体四目並べ (cube4, 2026-11-30; 2026-12-05 ゴルフ水準に作り直し): every boss IS a part of the game of the 16 posts, one of its six boards each —
    // one bead (plywood), a post of four beads like dango (candy), a slant across the layers (marble), three in a row and the empty fourth
    // (neon), a layer pierced by posts (walnut), the core 2×2×2 in an acrylic box, and the top (UR): the board itself as a dragon with the
    // tesseract. Bodies: atlas/avatars/boss/cube4.js; voices cube41–47: atlas/npc/v/<lang>/cube4.js
    cube4: [
      b('cube41', { body: 'bead', c: [0xf8f0e0, 0x1d1b1a, 0x6a2c91], hc: [0x6a2c91, 0xffffff], sc: 0xffb020 }, 'キューピヨ|Cubeep|方块啾啾|方塊啾啾|큐피요|Кьюбип|क्यूबीप|كيوبيب'),
      b('cube42', { body: 'stack', c: [0xff6f8e, 0x5fd8b8, 0x8a5a3a], hc: [0xd8b070, 0x8a4a2a] }, 'ダンダヌキ|Layercoon|叠叠狸|疊疊狸|단다누키|Слоеныш|लेयरकून|ليركون'),
      b('cube43', { body: 'slant', c: [0x22b07e, 0x1c1c24, 0xffd65a], hc: [0xffd65a], cape: 0x6a2c91 }, 'ナナメジカ|Slantdeer|斜斜鹿|斜斜鹿|나나메지카|Косолень|स्लांटडियर|سلانتدير'),
      b('cube44', { body: 'reach', c: [0xff3fd2, 0x2ef3ff, 0x15151c], hc: [0x2ef3ff], sc: 0x2ef3ff }, 'リーチーター|Reachetah|听牌豹豹|聽牌豹豹|리치타|Угрозепард|रीचीता|ريتشيتا'),
      b('cube45', { body: 'layer', c: [0x6a4028, 0xf4ead2, 0xc0213a], cape: 0x23305a }, 'ツラヌキツネ|Piercefox|贯穿狐狐|貫穿狐狐|쓰라누키쓰네|Пронзилис|पियरसफ़ॉक्स|بيرسفوكس'),
      b('cube46', { body: 'core', c: [0xdff2ff, 0xe8304a, 0x2f72f0], hc: [0x2a2a38, 0x2f72f0] }, 'コアラビ|Corala|核心考拉|核心無尾熊|코아라비|Кораля|कोराला|كورالا'),
      b('cube47', { body: 'cube', c: [0xd9ae74, 0xf8f0e0, 0x6a2c91], hc: [0xffd65a], cape: 0x6a2c91 }, 'テッセラゴン|Tesseragon|超立方龙宝|超立方龍寶|테세라곤|Тессерагон|टेसरागॉन|تيسيراغون'),
    ],
    // フリックリンクス (golf, 2026-12-04, ユーザー「ゴルフをモチーフにしたキャラに」): every boss IS a golf thing, grander level by level — a tee with
    // its ball, a scorecard, the flagstick in the cup, a hex tile of the course, a caddie bag, a golf cart, and the top (UR): the Moon as
    // a golf ball in the champions' green jacket (Alan Shepard hit two golf balls on the Moon, Apollo 14, 1971). Bodies: atlas/avatars/boss/golf.js (gfBody)
    golf: [
      b('golf1', { body: 'tee', c: [0xf2a8c0, 0xffffff, 0x2fa84f], hc: [0x2fa84f, 0xffffff] }, 'ティーピコ|Teepico|小球座|小球座|티피코|Типико|टीपिको|تيبيكو'),
      b('golf2', { body: 'card', c: [0x2f9a4a, 0xffffff, 0xd8283c], hc: [0x1f7a3a, 0xffffff] }, 'スコアリー|Scorely|记分卡卡|記分卡卡|스코어리|Скорли|स्कोरली|سكورلي'),
      b('golf3', { body: 'pin', c: [0xfbfbf8, 0xffffff, 0xe8303a] }, 'フラッピン|Flappin|旗杆飘飘|旗桿飄飄|플래핀|Флэппин|फ़्लैपिन|فلابين'),
      b('golf4', { body: 'hex', c: [0x3f9a3e, 0x8a5a38, 0xffd23a] }, 'ヘクシバ|Hexsod|六角草坪|六角草坪|헥시바|Хексод|हेक्सॉड|هيكسود'),
      b('golf5', { body: 'bag', c: [0x23407a, 0x9a5a30, 0xe8303a] }, 'バグディ|Bagaddy|球包仔|球包仔|배가디|Бэгадди|बैगैडी|باغادي'),
      b('golf6', { body: 'cart', c: [0xf6f6f2, 0x2a3a5a, 0x1f8a3c] }, 'カートロン|Cartron|球车隆|球車隆|카트론|Картрон|कार्ट्रॉन|كارترون'),
      b('golf7', { body: 'moon', c: [0xe4e4e8, 0xffffff, 0xd8283c], hc: [0x1e6a3c, 0xffd65a], cape: 0x1e6a3c }, 'ルナディンプ|Lunadimple|月球酒窝|月球酒窩|루나딤플|Лунадимпл|लूनाडिम्पल|لوناديمبل'),
    ],
    // 本双六 (2026-11-23, the museum's 木画紫檀双六局): Nara and Heian Japan — the deer of Nara, the envoys who brought the game from Tang China,
    // Sei Shōnagon (枕草子: 碁・双六 for idle hours), Emperor Shirakawa's dice he could not command, the Shōsōin's guards, the Tenpyō court.
    // the Game of the Goose (2026-11-23, the museum's chess and goose board, The Met 62.14): the game's own signs and its early history — a gosling,
    // a merchant from Gujarat where the board was made, the London printer who registered the game in 1597, the well (31), the one who waits at 58,
    // the king of Spain to whom the Medici sent the game, and the grand duke who sent it (a golden goose).
    goose: [
      b('goose1', { body: 'cell', c: [0xffe07a, 0xfff8e0, 0xff9a3a] }, 'ガーピヨ|Gosling|小鹅啾|小鵝啾|꽥삐약|Гусёнок|गॉसलिंग|غوسلينغ'),
      b('goose2', { body: 'chess', c: [0xd8b078, 0xfff0d8, 0xffd65a] }, 'グジャラクダ|Gujacamel|古吉驼驼|古吉駝駝|구자낙타|Гуджаверблюд|गुजाकैमल|غوجاجمل'),
      b('goose3', { body: 'print', c: [0xf0e2c0, 0xf4eadc, 0x2a2a38] }, 'ハンモトホー|Printowl|版元咕|版元咕|판모토호|Принтаул|प्रिंटाउल|برينتاول'),
      b('goose4', { body: 'well', c: [0x6ab85a, 0x8a3a24, 0x3a6ad8] }, 'イドケロ|Wellfrog|井蛙呱|井蛙呱|우물개굴|Колодеквак|वेलफ़्रॉग|ويلفروغ'),
      b('goose5', { body: 'death', c: [0x3a3044, 0xffffff, 0x2a2a38] }, 'ゴジュウハチ|Fiftyeight|五十八狼|五十八狼|오십팔랑|Пятьдесятвосемь|फ़िफ़्टीएट|فيفتي‌إيت'),
      b('goose6', { body: 'ship', c: [0x8a5a34, 0xfff0d0, 0x8a2a2a] }, 'フェリペオン|Felipeon|腓力狮王|腓力獅王|펠리페온|Фелипеон|फ़ेलिपियन|فيليبيون'),
      b('goose7', { body: 'spiral', c: [0x8a5a34, 0xfff8e0, 0xa8472c] }, 'メディチガチョウ|Medigoose|美第奇金鹅|梅迪奇金鵝|메디치거위|Медигусь|मेडिगूस|ميديغوس'),
    ],
    // 六博 (2026-11-23, the museum's liubo board, The Met 1994.285; a reconstruction of our own): the game's own words and Han China — an owlet
    // (梟: the piece stood on end), an otter that pulls the fish from the water, a diviner (the 博局占 slip from Yinwan: fortunes told on the liubo
    // diagram), a gambler (博徒), an immortal at play (仙人六博, a favourite scene of Han tomb carvings), the Queen Mother of the West (Hanshu:
    // in 3 BCE her worshippers set out liubo boards), and Emperor Jing, who as crown prince quarrelled over a game with the heir of Wu (Shiji).
    liubo: [   // 六博 (the museum's board, 2026-12-05 ゴルフ水準へ作り直し): every boss IS a thing of the game, its places or its record — the piece
      // stood up as an "owl", the water with its fish, the diviner's turtle with the TLV board for a shell, the six throwing sticks, a Han tomb
      // stone of immortals playing, the altar of the Queen Mother of the West, and the UR heavy board (Emperor Jing). Bodies: atlas/avatars/boss/liubo.js
      b('liubo1', { body: 'owl', c: [0x4a3428, 0xf2e2c0, 0xc8452c], hc: [0xe8c878, 0xc8452c] }, 'ヒナキョウ|Owlet|小枭雏|小梟雛|아기올빼미|Совёнок|आउलेट|أوليت'),
      b('liubo2', { body: 'water', c: [0x2a1a18, 0x6aaac8, 0x3a7a9a], hc: [0xd8b878], sc: 0x3a7a9a }, 'ウオトリウソ|Fishotter|牵鱼獭|牽魚獺|고기잡이수달|Рыбовыдра|फ़िशऑटर|فيشأوتر'),
      b('liubo3', { body: 'turtle', c: [0x6a8a5a, 0xe8e8c8, 0x8a2a22], hc: [0x2a2a38, 0xc8452c] }, 'ウラナイガメ|Omenturtle|占卜龟|占卜龜|점치는거북|Гадочерепаха|ओमेनटर्टल|أومينترتل'),
      b('liubo4', { body: 'sticks', c: [0xd8b070, 0xf4dcc0, 0xc8452c], hc: [0xc8452c], sc: 0xc8452c }, 'バクトザル|Gamblemonk|博徒猴|博徒猴|노름원숭이|Игрообезьян|गैम्बलमंक|غامبلمونك'),
      b('liubo5', { body: 'relief', c: [0xa89c88, 0xffffff, 0x6ab8c8] }, 'センニンジカ|Immortaldeer|仙人鹿|仙人鹿|신선사슴|Бессмертнолень|इम्मोर्टलडियर|إيمورتالدير'),
      b('liubo6', { body: 'altar', c: [0x2a1a18, 0xf0b050, 0xc8452c] }, 'セイオウボトラ|Queentigress|西王母虎|西王母虎|서왕모호랑|Сиванмутигр|क्वीनटाइग्रेस|كوينتايغرس'),
      b('liubo7', { body: 'board', c: [0xc8452c, 0xffe8b0, 0x2a2a38], cape: 0x2a2a38 }, 'ケイテイリュウ|Jingdragon|景帝龙|景帝龍|경제용|Цзиндракон|जिंगड्रैगन|جينغدراغون'),
    ],
    // 盤双六 (sugoroku, the museum's 本双六; 2026-12-05 ゴルフ水準に作り直し): every boss IS a thing of the game — a piece, two antler dice, the dice cup
    // (the envoy from Tang), the Pillow Book, the die that would not obey (the cloistered emperor), the Shosoin storehouse, and the top (UR): the
    // marquetry rosewood board itself with a dragon's head. Bodies: atlas/avatars/boss/sugoroku.js
    sugoroku: [
      b('sugoroku1', { body: 'piece', c: [0xf6f0e2, 0x26242a, 0x2f6a44], hc: [0x2a2a38], cc: 0x2f6a44 }, 'ナラニャン|Narakit|奈良喵|奈良喵|나라냥|Наракит|नाराकिट|ناراكيت'),
      b('sugoroku2', { body: 'dice', c: [0xf0e4c8, 0xc89a64, 0x8a2030] }, 'スゴロクジカ|Sugodeer|双六鹿鹿|雙六鹿鹿|스고로쿠지카|Сугодир|सुगोडियर|سوغودير'),
      b('sugoroku3', { body: 'tsutsu', c: [0x1e1a1e, 0xffd65a, 0x8a3a3a], hc: [0x2a2a38], rc: 0x8a3a3a }, 'ケントウホー|Kentowl|遣唐咕|遣唐咕|겐토호|Кентоул|केंटाउल|كينتاول'),
      b('sugoroku4', { body: 'soshi', c: [0xe8c8d0, 0xfbf6ec, 0xd8607a] }, 'ショウナゴピョン|Shonagobun|少纳兔兔|少納兔兔|쇼나고퐁|Шонагобан|शोनागोबन|شوناغوبن'),
      b('sugoroku5', { body: 'sai', c: [0xf6f0e2, 0x3a7ac8, 0xff9a4a] }, 'サイノメコン|Dicefox|骰子狐狐|骰子狐狐|사이노메콘|Дайсфокс|डाइसफ़ॉक्स|دايسفوكس'),
      b('sugoroku6', { body: 'azekura', c: [0x8a6a48, 0x3a3a42, 0xffc040] }, 'ショウソウタカ|Shosohawk|正仓隼|正倉隼|쇼소타카|Шосохок|शोसोहॉक|شوسوهوك'),
      b('sugoroku7', { body: 'ban', c: [0x4a2018, 0x2f6a44, 0xffd65a], hc: [0xffd65a], cape: 0x6a3a8a }, 'テンピョウドラ|Tempyodra|天平龙宝|天平龍寶|덴표도라|Тэмпёдра|टेम्प्योड्रा|تيمبيودرا'),
    ],
    // ドミノ (card/domino/, 2026-11-30): the game itself and its story — Pipphin the café dolphin who IS a [0|1] tile (the rules guide),
    // the parrot of the Caribbean street-corner tables where the tiles are slammed down, the Venetian cat in the hooded carnival
    // cloak the game is named after (domino, 18th-century Italy), the bulldog of the British pub's Fives and Threes, the owl who
    // calls "Muggins!" on every missed five, the panda of the Chinese 骨牌 (the older tiles of Song China), and the lion who IS
    // a tile with the heaviest number, six (UR)
    domino: [
      b('domino1', { body: 'dolphin', c: [0x3a6a9a, 0xfbf6ea, 0x2f8ad8] }, 'ピプルカ|Pipphin|皮皮芬|皮皮芬|피핀|Пиппин|पिपफ़िन|بِبفين'),
      b('domino2', { body: 'table', c: [0x2aa058, 0xffe07a, 0xd8283c] }, 'パチャロット|Slamparrot|啪啪鹦鹉|啪啪鸚鵡|팍팍앵무|Шлёпугай|स्लैमपैरट|سلامبارّوت'),
      b('domino3', { body: 'chain', c: [0x2a2230, 0xf4ece4, 0xffd65a] }, 'ヴェネニャン|Venecat|威尼喵|威尼喵|베네냥|Венекот|वेनेकैट|فينيكات'),
      b('domino4', { body: 'crib', c: [0xc8945a, 0xfff4e6, 0x2a477a] }, 'パブワン|Pubpup|酒馆汪汪|酒館汪汪|펍멍|Пабпёс|पबपप|بابباب'),
      b('domino5', { body: 'spinner', c: [0x6a4a30, 0xf4eadc, 0xe07a1a] }, 'マギンズク|Mugginsowl|马金咕|馬金咕|머긴즈부엉|Магинсова|मगिन्सआउल|ماغينزأول'),
      b('domino6', { body: 'guppai', c: [0xfbfaf4, 0xffffff, 0xd8283c] }, 'コッパイパンダ|Guppaipanda|骨牌团团|骨牌團團|골패판다|Гупайпанда|गुपाईपांडा|غوباي باندا'),
      b('domino7', { body: 'box', c: [0xe0a04a, 0xfbf6ea, 0x2a2230] }, 'ロクレオ|Sixleo|六点狮王|六點獅王|육레오|Шестилео|सिक्सलियो|سيكسليو'),
    ],
    // 麻雀 (card/riichi/, 2026-11-27): the game's own story — the sparrow of its name (麻雀 = sparrow) from the coast of Ningbo where the oldest
    // tiles were found, the 1920s American craze (Babcock's rules, 1920; the flappers' mahjong parties), Japan's first parlours and the
    // 日本麻雀連盟 of the writer Kikuchi Kan (1929), and the three dragons of the tiles (白・發・中) for the top (UR in the gacha)
    // (2026-11-28, ユーザー「クジャクパイみたいにしっかり麻雀モチーフなキャラに」) built of the game itself: the sparrow's wings, tail and crest are
    // 索子 bamboo, the cat IS a 五筒 tile (赤五 at SR) with a 点棒 tail, the owl's eyes are 一筒 rings, the dragon's crest the 三元牌
    // ライアーダイス (liarsdice, 2026-12-05 ユーザー「ボスを新設してよい」, the same day built to the golf standard): every boss IS a thing of the
    // table — a bone die, the leather cup, the revealed hand of five, the bid card, the ebony ace (the wild ones), a seat's name plate with one
    // die left (palifico), and the top (UR): the tower of the five players' cups with the Inca sun. Bodies: atlas/avatars/boss/liarsdice.js;
    // voices liarsdice1–7: atlas/npc/v/<lang>/liarsdice.js
    liarsdice: [
      b('liarsdice1', { body: 'die', c: [0xf6efe0, 0x2a2420, 0xd8283c], hc: [0xd8283c, 0xffffff] }, 'コロピヨ|Rollchick|骰骰鸡|骰骰雞|코로피요|Роллчик|रोलचिक|رولتشيك'),
      b('liarsdice2', { body: 'cup', c: [0xc89660, 0xfaf4ea, 0xd8283c], hc: [0xd8283c, 0xf0c040] }, 'カップリャマ|Cuplama|杯杯驼|杯杯駝|컵랴마|Каплама|कपलामा|كابلاما'),
      b('liarsdice3', { body: 'hand', c: [0xc8283a, 0xfff6ea, 0x2f6fb8], cape: 0x2f6fb8 }, 'ドゥードコン|Dudofox|多多狐|多多狐|두도콘|Дудофокс|डूडोफ़ॉक्स|دودوفوكس'),
      b('liarsdice4', { body: 'bid', c: [0x6a4028, 0xfbf6ea, 0x2f9e5b] }, 'カルザル|Calzamonk|卡尔萨猴|卡爾薩猴|칼자루|Кальзамонк|काल्ज़ामंक|كالزامونك'),
      b('liarsdice5', { body: 'ace', c: [0x2a2420, 0xd8283c, 0xffd23a], hc: [0x2a2a38, 0xffffff], sc: 0xd8283c }, 'アスピューマ|Acepuma|王牌美洲狮|王牌美洲獅|아스퓨마|Эйспума|ऐसप्यूमा|إيسبوما'),
      b('liarsdice6', { body: 'plate', c: [0x5a3420, 0xe8c86a, 0xd8283c], hc: [0x2a2628, 0xfbfaf6, 0xd8283c], cape: 0xd8283c }, 'パリフィコンドル|Palificondor|独骰神鹰|獨骰神鷹|파리피콘도르|Палификондор|पालीफ़िकोंडोर|باليفيكوندور'),
      b('liarsdice7', { body: 'tower', c: [0xe88aa8, 0xfff4e6, 0xffd65a], hc: [0xffd65a], cape: 0x8a2f72 }, 'ブラフラミンゴ|Blufflamingo|虚张火烈鸟|虛張火鶴|블러플라밍고|Блаффламинго|ब्लफ़्लेमिंगो|بلافلامينغو'),
    ],
    riichi: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/riichi.js — the bamboo sparrow, the 五筒 cat, the mahjong table, the dragon of 白・發・中
      b('riichi1', { body: 'sou', c: [0x3aa860, 0xfff4e0, 0xd8283c] }, 'スズメチュン|Sparrowchun|麻雀啾啾|麻雀啾啾|참새짹|Воробьичун|स्पैरोचुन|سبارو تشون'),
      b('riichi2', { body: 'neko', c: [0xfffefa, 0xffffff, 0xd8283c] }, 'バブコニャン|Babcocat|巴布猫猫|巴布貓貓|바브코냥|Бабкокот|बैबकोकैट|بابكوكات'),
      b('riichi3', { body: 'table', c: [0x8a5a38, 0x1f7a4a, 0x2a477a] }, 'キクチホー|Kikuowl|菊池咕|菊池咕|기쿠치호|Кикуоул|किकुआउल|كيكوأول'),
      b('riichi4', { body: 'sangen', c: [0x2f8a5a, 0xf0f8e8, 0xd8283c], cape: 0xd8283c }, 'サンゲンドラ|Sangendra|三元龙宝|三元龍寶|산겐도라|Сангендра|सांगेंड्रा|سانغيندرا'),
    ],
    // 国標麻将 (card/gbmj/, 2026-11-29): the story of the official rules — the pandas of Chengdu (the WMO world championship, 2007), the
    // sparrow who keeps the eight flowers, the old coin of the ancient tile-money (萬 = 10,000 coins), the owl who wrote the 81 fan
    // down, the crane referee of the 1998 rules, the tiger of the 8-point minimum, and the dragon of the Big Four Winds (88 pts, UR)
    gbmj: [   // (2026-12-05 ゴルフ水準の作り直し) bodies: atlas/avatars/boss/gbmj.js — the 發 tile panda, the flower tiles' sparrow, the cash coins, the 81-fan scroll, the wall's crane referee, the 8-point scoreboard tiger, the four winds' dragon
      b('gbmj1', { body: 'hatsu', c: [0xfffefa, 0x26262e, 0x1e8a50] }, 'ハツパンダ|Hatsupanda|发财团团|發財團團|하쓰판다|Хацупанда|हात्सुपांडा|هاتسوباندا'),
      b('gbmj2', { body: 'flower', c: [0xb8865a, 0xfff2e0, 0xe8608a] }, 'ハナスズメ|Flowersparrow|花雀啾啾|花雀啾啾|하나스즈메|Цветовробей|फ़्लावरस्पैरो|فلاورسبارو'),
      b('gbmj3', { body: 'coin', c: [0xc8963a, 0xffe2c0, 0xd8283c] }, 'コセンザル|Coinmonkey|古钱猴猴|古錢猴猴|고센자루|Монетка-мартышка|कॉइनमंकी|كوينمانكي'),
      b('gbmj4', { body: 'scroll', c: [0xf8f0dc, 0x6a3a20, 0x2a4a8a] }, 'バンシュホー|Fanowl|番种咕|番種咕|반슈호|Фанофилин|फ़ैनआउल|فانأول'),
      b('gbmj5', { body: 'wall', c: [0xfbfaf4, 0x1e7a5a, 0xd8283c] }, 'キテイヅル|Rulecrane|规则鹤鹤|規則鶴鶴|기테이즈루|Правижуравль|रूलक्रेन|رولكرين'),
      b('gbmj6', { body: 'score', c: [0xffa040, 0x2a2a38, 0xc8202e] }, 'ハチテントラ|Eightiger|八番虎虎|八番虎虎|하치텐토라|Восьмитигр|एटाइगर|إيتايغر'),
      b('gbmj7', { body: 'winds', c: [0x2f9a6a, 0xf0c020, 0xd8283c], cape: 0x1e8a50 }, 'スーシードラ|Sixidra|四喜龙宝|四喜龍寶|스시도라|Сысидра|सिक्सीड्रा|سيكسيدرا'),
    ],
    peg: [   // peg solitaire (2026-11-14; 2026-12-05 ゴルフ水準に作り直し): no AI — the two Atlamo come with the goals of a game without hints (atlas/games/peg.js): N 3 or fewer left · R one left · SR one left on ◎. Bodies: atlas/avatars/boss/peg.js — the French board of 37 holes as the princess's gown, and the pyramid of stacked marbles (Kepler, UR in the gacha)
      b('peg1', { body: 'french', c: [0x8a5a34, 0xfff2e2, 0x6a5ad8], hc: [0xffd65a], cape: 0x6a5ad8 }, 'スービリン|Soubirrel|苏比栗栗|蘇比栗栗|스비린|Субирел|सूबिरल|سوبيريل'),
      b('peg2', { body: 'pyramid', c: [0x6a4a30, 0xf4eadc, 0xa8c8f0], hc: [0x2a3a8a, 0xffd65a], cape: 0x2a3a8a }, 'ケプラホー|Keplowl|开普咕|克卜咕|게푸라호|Кеплоул|केप्लाउल|كيبلاول'),
    ],
  };
  // celestial levels (2026-11-13): the levels above CEL[game] are beyond what people play — no rewards for a win. Their boss is the
  // last of the roster (cel: 1), whose only avatar is a gacha-only UR. The bosses before it keep their bands of three.
  A.CEL = { reversi: 28, konane: 23, ugolki: 23, agon: 23, amazons: 23, janggi: 20, latrunculi: 20, tafl: 25, chess: 25, shogi: 26, go: 32, connect4: 8, mancala: 10, dots: 10, morris: 10 };   // (2026-11-17: every game with 天上 levels)
  // per-game revisions (2026-12-05): av = the bosses' image version (bump when a game's boss pictures are redrawn: …webp?v=<av>),
  // v = the version of the game's own boss voices (npc/v/<lang>/<game>.js). Bump these instead of the shared numbers.
  A.REV = { golf: { av: 'g3', v: 1 }, riichi: { av: 'r4', v: 1 }, gbmj: { av: 'g5', v: 1 }, chaturaji: { av: 'c7', v: 1 }, cube4: { av: 'c5', v: 4 }, liarsdice: { av: 'l5', v: 4 }, domino: { av: 'd7', v: 1 }, diamond: { av: 'd7', v: 1 }, uttt: { av: 'u6', v: 2 }, breakthrough: { av: 'b6', v: 2 }, hitblow: { av: 'h6', v: 2 } , hockey: { av: 'h7', v: 1 }, botao: { av: 'b7', v: 1 }, amazons: { av: 'a6', v: 1 }, latrunculi: { av: 't5', v: 4 }, patolli: { av: 'p5', v: 4 }, sugoroku: { av: 's5', v: 4 }, foxgeese: { av: 'f6', v: 2 }, carrom: { av: 'c7', v: 1 }, crokinole: { av: 'k7', v: 1 }, icereversi: { av: 'i3', v: 1 }, molereversi: { av: 'm1', v: 1 }, peg: { av: 'p5', v: 1 }, goose: { av: 'g7', v: 1 }, liubo: { av: 'l6', v: 2 }, janggi: { av: 'j6', v: 1 }, konane: { av: 'k6', v: 1 }, ugolki: { av: 'u6', v: 2 }, ludo: { av: 'l7', v: 1 }, ur: { av: 'u7', v: 1 }, agon: { av: 'a6', v: 2 }, senet: { av: 'n5', v: 4 }, fanorona: { av: 'f5', v: 4 }, alquerque: { av: 'q5', v: 4 } };
  A.avv = g => (A.REV[g] && A.REV[g].av) || '';
  A.isCel = (g, lv) => !!A.CEL[g] && (lv | 0) > A.CEL[g];
  const nb = g => { const L = A.BOSSES[g] || []; return L.length - (L.length && L[L.length - 1].cel ? 1 : 0); };   // the bosses people play
  // a game's boss for an AI level (levels beyond the roster count as the last boss)
  // bands shorter than three levels (2026-12-05 ユーザー「全員出るようにボスが替わるレベル間隔を詰める」): BANDS[game] = levels per boss, in
  // order (the sum = the levels people play). A band of 2 gives N, then R + SR together; a band of 1 gives N + R + SR at once.
  A.BANDS = { cube4: [2, 2, 2, 2, 2, 1, 1], diamond: [3, 3, 3, 3, 2, 2, 2, 2] };
  // (2026-12-05) a game whose last band is cut short by its level count (7 bosses × 3 = 21 > Lv.20) got only N and R for its strongest boss:
  //   give such a game bands of 3 with the short one last, so the last band still gives N, then R + SR (BANDS semantics above)
  Object.keys(A.BOSSES).forEach(g => { if (A.BANDS[g] || A.CEL[g] || !A.LEVELS[g]) return; const n = nb(g), r = A.LEVELS[g] - 3 * (n - 1);
    if (n > 1 && r >= 1 && r < 3) A.BANDS[g] = Array.from({ length: n }, (_, k) => k < n - 1 ? 3 : r); });
  const bstart = (g, i) => { let s = 1; for (let k = 0; k < i; k++) s += A.BANDS[g][k]; return s; };
  A.band = (g, lv) => { const L = A.BOSSES[g]; if (!L) return -1; if (A.isCel(g, lv)) return L.length - 1;
    const B = A.BANDS[g]; if (B) { let i = 0; while (i < nb(g) - 1 && lv >= bstart(g, i + 1)) i++; return i; }
    return Math.max(0, Math.min(nb(g) - 1, Math.floor((Math.max(1, lv | 0) - 1) / 3))); };
  // the first level of a boss's band (the level sheet puts the boss's header above it)
  A.head = (g, lv) => { lv = lv | 0; if (A.isCel(g, lv)) return lv === A.CEL[g] + 1; const B = A.BANDS[g]; if (!B) return (lv - 1) % 3 === 0; const i = A.band(g, lv); return lv === bstart(g, i); };
  // every tier a win at this level gives (usually one; more in a short band — see BANDS)
  A.grants = (g, lv) => { if (A.isCel(g, lv)) return []; const B = A.BANDS[g]; if (!B) return [A.tier(g, lv)];
    const i = A.band(g, lv), s = B[i] || 3, p = Math.max(0, (lv | 0) - bstart(g, i));
    return s >= 3 ? [Math.min(2, p)] : s === 2 ? (p ? [1, 2] : [0]) : [0, 1, 2]; };
  A.bossId = (g, i) => `boss-${g}-${i + 1}`;
  // the strongest boss people play, and the celestial one: UR (the image is tier 3)
  A.top = (g, i) => { const L = A.BOSSES[g]; return !!L && (i === nb(g) - 1 || !!(L[i] && L[i].cel)); };
  // the avatar tier a win at this level gives: 0 = N, 1 = R, 2 = SR (Lv.1 N, 2 R, 3 SR, 4 N …; levels past the roster: SR); −1 = nothing (celestial)
  A.tier = (g, lv) => { if (A.isCel(g, lv)) return -1; const i = A.band(g, lv); if (i >= 0 && A.BANDS[g]) { const t = A.grants(g, lv); return t[t.length - 1]; }
    return i < 0 ? 2 : Math.max(0, Math.min(2, (Math.max(1, lv | 0) - 1) - i * 3)); };
  A.range = (g, i) => {
    const L = A.BOSSES[g], top = A.LEVELS[g] || 20, human = A.CEL[g] || top;
    if (L && L[i] && L[i].cel) return human + 1 >= top ? 'Lv.' + top : `Lv.${human + 1}–${top}`;
    const lo = A.BANDS[g] ? bstart(g, i) : i * 3 + 1, hi = Math.min(human, A.BANDS[g] ? lo + (A.BANDS[g][i] || 1) - 1 : i * 3 + 3); return lo === hi ? 'Lv.' + lo : `Lv.${lo}–${hi}`; };
  // the 50 gacha creatures: how they talk when they come to watch (default: cute)
  A.VOICE = { shogi: 'samurai', knight: 'knight', disc: 'sleepy', tile: 'scholar', stone: 'cool', dot: 'cute', plop: 'cute', gem: 'merchant', dice: 'hothead', owl: 'trickster', crab: 'pirate',
    rook: 'sleepy', bishop: 'priest', pawn: 'cute', ryuou: 'king', keima: 'trickster', flippanda: 'sleepy', goke: 'merchant', renju: 'cute', camel: 'sage', ringsnake: 'cool', joker: 'trickster',
    hedgehog: 'cute', momonga: 'cool', koala: 'sleepy', otter: 'cute', deer: 'lady', seal: 'cute', duck: 'hothead', hamster: 'merchant', piglet: 'cute', beaver: 'hothead', snail: 'sleepy',
    hippo: 'sleepy', mole: 'scholar', crane: 'lady', goat: 'sage', dragonfly: 'hothead', butterfly: 'lady', monkey: 'trickster', teddy: 'cute', bee: 'hothead', marble: 'cute', jelly: 'sleepy',
    redpanda: 'cute', frog: 'cute', ghost: 'trickster', daruma: 'samurai', sealion: 'pirate', hermit: 'scholar' };
})();
