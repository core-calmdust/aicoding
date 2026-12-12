/* ぺったんたたん！ — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art
   and the control panel overlay. Illustrated (art.js on top of ぺったんたん！'s cast), set in print fonts, in the player's
   language. app.js hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived
   or the language changes. claude/bitbox-tatan-spec.md §8. */
(function () {
'use strict';
const A = window.TATAN_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { nW: 'ゆらりん', nT: 'ぽんたん', nS: 'ぶらりん', nO: 'あおべえ', nC: 'カラス', how: 'あそびかた', s1: 'つたを登って\n団子をぜんぶ\n取り立てろ！', s2: 'おりてくる\n月の餅を取れば\nクリア', s3: 'つるされた果物に\nさわると落ちる。\n妖怪に当てろ！', ctl: 'そうさ', mv: 'いどう・つたを登る', jp: 'ジャンプ', fn: 'うちわ', two: 'つたが2本なら\n←→で両手でつかむ。\nすいすい速く登れる！', wrap: '画面の左右はつながっている', cast: 'キャラクター', kuro: '見張り クロバネ', kuroL: '止まり木で休むすきに\n果物を落とせ！', yk: '妖怪たち', hit: '果物を当ててやっつけろ', noOver: '跳び越せない！\n果物で\n気絶させろ', cL: '空から急降下', sc: '得点表', dango: '団子', chain: '連続で増える', fruit: '果物落とし', fch: '続けて当てると倍', kick: 'けとばし', item: 'ボーナスアイテム', ext: '20000点・50000点で1UP', king: '餅大王', kingQ: '登ってこい、\n子うさぎ。\n登れるものならな。', play: '1プレイ', tag: '月までのぼれ、月うさぎ！' },
  en: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Crow', how: 'HOW TO PLAY', s1: 'Climb the vines and collect every dango!', s2: 'Grab the Moon Mochi when it comes down to clear the stage', s3: 'Touch hanging fruit to drop it. Hit the yokai below!', ctl: 'CONTROLS', mv: 'Move · climb vines', jp: 'Jump', fn: 'Fan', two: 'Two vines side by side: press ← → to hold both and climb fast!', wrap: 'The left and right edges wrap around', cast: 'CHARACTERS', kuro: 'Kurobane the lookout', kuroL: 'Drop fruit on him while he rests on a perch!', yk: 'YOKAI', hit: 'Drop fruit on them!', noOver: 'Can’t jump over! Stun it with fruit', cL: 'Swoops from the sky', sc: 'SCORE', dango: 'Dango', chain: 'more in a row', fruit: 'Fruit drop', fch: 'doubles in a row', kick: 'Kick', item: 'Bonus items', ext: 'Extra life at 20000 and 50000', king: 'The Mochi King', kingQ: 'Climb up, little rabbit. If you can.', play: '1 PLAY', tag: 'Climb to the moon, little rabbit!' },
  zh: { nW: '摇摇', nT: '砰砰', nS: '吊吊', nO: '阿青', nC: '乌鸦', how: '玩法', s1: '爬上藤蔓，收回所有的团子！', s2: '月亮年糕降下来后，拿到它即可过关', s3: '碰到挂着的果子它就会掉下，砸中妖怪吧！', ctl: '操作', mv: '移动・爬藤蔓', jp: '跳跃', fn: '团扇', two: '两根藤蔓并排时按 ← → 双手抓住，爬得飞快！', wrap: '画面左右两端是相连的', cast: '角色', kuro: '看守 黑羽', kuroL: '趁他在栖木上休息时砸下果子！', yk: '妖怪', hit: '用果子砸中它们！', noOver: '跳不过去！用果子把它砸晕', cL: '从空中俯冲', sc: '得分表', dango: '团子', chain: '连续越多越高', fruit: '果子砸落', fch: '连续命中翻倍', kick: '踢飞', item: '奖励道具', ext: '20000分和50000分奖命', king: '年糕大王', kingQ: '爬上来吧，小兔子。如果你爬得上来的话。', play: '1局', tag: '爬到月亮上去吧，月兔！' },
  'zh-TW': { nW: '搖搖', nT: '砰砰', nS: '吊吊', nO: '阿青', nC: '烏鴉', how: '玩法', s1: '爬上藤蔓，收回所有的糰子！', s2: '月亮麻糬降下來後，拿到它即可過關', s3: '碰到掛著的果子它就會掉下，砸中妖怪吧！', ctl: '操作', mv: '移動・爬藤蔓', jp: '跳躍', fn: '團扇', two: '兩根藤蔓並排時按 ← → 雙手抓住，爬得飛快！', wrap: '畫面左右兩端是相連的', cast: '角色', kuro: '看守 黑羽', kuroL: '趁牠在棲木上休息時砸下果子！', yk: '妖怪', hit: '用果子砸中牠們！', noOver: '跳不過去！用果子把牠砸暈', cL: '從空中俯衝', sc: '得分表', dango: '糰子', chain: '連續越多越高', fruit: '果子砸落', fch: '連續命中翻倍', kick: '踢飛', item: '獎勵道具', ext: '20000分和50000分獎命', king: '年糕大王', kingQ: '爬上來吧，小兔子。如果你爬得上來的話。', play: '1局', tag: '爬到月亮上去吧，月兔！' },
  ko: { nW: '유라린', nT: '폰탄', nS: '부라린', nO: '아오베에', nC: '까마귀', how: '플레이 방법', s1: '덩굴을 올라 경단을 모두 받아내라!', s2: '내려오는 달떡을 잡으면 클리어', s3: '매달린 과일을 건드리면 떨어진다. 요괴에게 맞혀라!', ctl: '조작', mv: '이동・덩굴 오르기', jp: '점프', fn: '부채', two: '덩굴 두 줄이 나란히 있으면 ← → 로 양손으로 잡는다. 쭉쭉 빨리 오른다!', wrap: '화면 왼쪽과 오른쪽은 이어져 있다', cast: '캐릭터', kuro: '파수꾼 쿠로바네', kuroL: '횃대에서 쉬는 틈에 과일을 떨어뜨려라!', yk: '요괴', hit: '과일을 맞혀 물리쳐라!', noOver: '뛰어넘을 수 없다! 과일로 기절시켜라', cL: '하늘에서 급강하', sc: '점수표', dango: '경단', chain: '연속일수록 업', fruit: '과일 떨어뜨리기', fch: '연속 명중 시 2배', kick: '차기', item: '보너스 아이템', ext: '20000점・50000점에 1UP', king: '떡 대왕', kingQ: '올라와 보거라, 꼬마 토끼야. 올라올 수 있다면.', play: '1플레이', tag: '달까지 올라가라, 달토끼!' },
  es: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Cuervo', how: 'CÓMO JUGAR', s1: '¡Trepa por las lianas y cobra todos los dango!', s2: 'Atrapa el Mochi Luna cuando baje para pasar de fase', s3: 'Toca la fruta colgada y caerá. ¡Dale a los yokai!', ctl: 'CONTROLES', mv: 'Mover · trepar lianas', jp: 'Saltar', fn: 'Abanico', two: 'Dos lianas juntas: pulsa ← → para agarrar las dos y subir rápido', wrap: 'Los bordes izquierdo y derecho están conectados', cast: 'PERSONAJES', kuro: 'Kurobane, el vigía', kuroL: '¡Suéltale fruta cuando descanse en una percha!', yk: 'YOKAI', hit: '¡Suéltales fruta encima!', noOver: '¡No se puede saltar! Atúrdelo con fruta', cL: 'Se lanza en picado', sc: 'PUNTOS', dango: 'Dango', chain: 'más en racha', fruit: 'Fruta lanzada', fch: 'se dobla en racha', kick: 'Patada', item: 'Objetos extra', ext: 'Vida extra a 20000 y 50000', king: 'El Rey Mochi', kingQ: 'Sube, conejita. Si puedes.', play: '1 PARTIDA', tag: '¡Sube hasta la luna, conejita!' },
  fr: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Corbeau', how: 'COMMENT JOUER', s1: 'Grimpe aux lianes et récupère tous les dango !', s2: 'Attrape le Mochi de Lune quand il descend pour finir le niveau', s3: 'Touche un fruit suspendu pour le faire tomber. Vise les yokai !', ctl: 'COMMANDES', mv: 'Bouger · grimper aux lianes', jp: 'Sauter', fn: 'Éventail', two: 'Deux lianes côte à côte : ← → pour tenir les deux et grimper vite !', wrap: 'Les bords gauche et droit sont reliés', cast: 'PERSONNAGES', kuro: 'Kurobane le guetteur', kuroL: 'Lâche un fruit quand il se repose sur un perchoir !', yk: 'YOKAI', hit: 'Lâche-leur un fruit dessus !', noOver: 'Impossible à sauter ! Assomme-le avec un fruit', cL: 'Pique depuis le ciel', sc: 'POINTS', dango: 'Dango', chain: 'plus en série', fruit: 'Chute de fruit', fch: 'double en série', kick: 'Coup', item: 'Bonus', ext: 'Vie en plus à 20000 et 50000', king: 'Le Roi Mochi', kingQ: 'Monte donc, petite lapine. Si tu peux.', play: '1 PARTIE', tag: 'Grimpe jusqu’à la lune, petite lapine !' },
  pt: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Corvo', how: 'COMO JOGAR', s1: 'Suba pelos cipós e cobre todos os dango!', s2: 'Pegue o Mochi da Lua quando ele descer para passar de fase', s3: 'Toque a fruta pendurada para derrubá-la. Acerte os yokai!', ctl: 'CONTROLES', mv: 'Mover · subir cipós', jp: 'Pular', fn: 'Leque', two: 'Dois cipós lado a lado: ← → segura os dois e sobe rapidinho!', wrap: 'As bordas esquerda e direita se ligam', cast: 'PERSONAGENS', kuro: 'Kurobane, o vigia', kuroL: 'Derrube fruta nele quando descansar no poleiro!', yk: 'YOKAI', hit: 'Derrube fruta neles!', noOver: 'Não dá para pular! Atordoe com fruta', cL: 'Mergulha do céu', sc: 'PONTOS', dango: 'Dango', chain: 'mais em sequência', fruit: 'Fruta derrubada', fch: 'dobra em sequência', kick: 'Chute', item: 'Itens bônus', ext: 'Vida extra em 20000 e 50000', king: 'O Rei Mochi', kingQ: 'Suba, coelhinha. Se puder.', play: '1 JOGO', tag: 'Suba até a lua, coelhinha!' },
  de: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Krähe', how: 'SPIELANLEITUNG', s1: 'Kletter die Ranken hoch und treib alle Dango ein!', s2: 'Schnapp dir den Mond-Mochi, wenn er herabsinkt', s3: 'Berühr hängendes Obst, dann fällt es. Triff die Yokai!', ctl: 'STEUERUNG', mv: 'Laufen · Ranken klettern', jp: 'Springen', fn: 'Fächer', two: 'Zwei Ranken nebeneinander: ← → greift beide – so geht’s flott hoch!', wrap: 'Linker und rechter Rand sind verbunden', cast: 'FIGUREN', kuro: 'Kurobane, der Wächter', kuroL: 'Lass Obst auf ihn fallen, wenn er auf der Stange rastet!', yk: 'YOKAI', hit: 'Lass Obst auf sie fallen!', noOver: 'Nicht überspringbar! Mit Obst betäuben', cL: 'Stößt vom Himmel herab', sc: 'PUNKTE', dango: 'Dango', chain: 'mehr in Folge', fruit: 'Obstwurf', fch: 'verdoppelt in Folge', kick: 'Kick', item: 'Bonus-Items', ext: 'Extraleben bei 20000 und 50000', king: 'Der Mochi-König', kingQ: 'Kletter nur herauf, Häschen. Wenn du kannst.', play: '1 SPIEL', tag: 'Kletter bis zum Mond, kleiner Hase!' },
  ru: { nW: 'Юрарин', nT: 'Понтан', nS: 'Бурарин', nO: 'Аобэ', nC: 'Ворона', how: 'КАК ИГРАТЬ', s1: 'Лезь по лианам и собери все данго!', s2: 'Схвати Лунное моти, когда оно спустится, — уровень пройден', s3: 'Коснись висящего плода — он упадёт. Попади в ёкая!', ctl: 'УПРАВЛЕНИЕ', mv: 'Ходьба · лезть по лианам', jp: 'Прыжок', fn: 'Веер', two: 'Две лианы рядом: ← → — держись за обе и лезь быстро!', wrap: 'Левый и правый края экрана соединены', cast: 'ПЕРСОНАЖИ', kuro: 'Куробанэ-дозорный', kuroL: 'Урони плод, пока он отдыхает на насесте!', yk: 'ЁКАИ', hit: 'Урони на них плод!', noOver: 'Не перепрыгнуть! Оглуши плодом', cL: 'Пикирует с неба', sc: 'ОЧКИ', dango: 'Данго', chain: 'больше подряд', fruit: 'Сброс плода', fch: 'вдвое подряд', kick: 'Пинок', item: 'Бонусы', ext: 'Жизнь за 20000 и 50000', king: 'Король Моти', kingQ: 'Лезь сюда, зайчонок. Если сможешь.', play: '1 ИГРА', tag: 'Лезь до самой луны, зайчонок!' },
  tr: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Karga', how: 'NASIL OYNANIR', s1: 'Sarmaşıklara tırman ve tüm dangoları topla!', s2: 'Ay Mochisi inince yakala, bölüm biter', s3: 'Asılı meyveye dokun, düşsün. Yokaileri vur!', ctl: 'KONTROLLER', mv: 'Hareket · sarmaşığa tırman', jp: 'Zıpla', fn: 'Yelpaze', two: 'Yan yana iki sarmaşık: ← → ile ikisini tut, hızla tırman!', wrap: 'Ekranın sol ve sağ kenarı birbirine bağlı', cast: 'KARAKTERLER', kuro: 'Gözcü Kurobane', kuroL: 'Tünekte dinlenirken üstüne meyve düşür!', yk: 'YOKAILER', hit: 'Üstlerine meyve düşür!', noOver: 'Üstünden atlanmaz! Meyveyle sersemlet', cL: 'Gökten dalış yapar', sc: 'PUANLAR', dango: 'Dango', chain: 'art arda artar', fruit: 'Meyve düşürme', fch: 'art arda ikiye katlanır', kick: 'Tekme', item: 'Bonus eşyalar', ext: '20000 ve 50000’de ekstra can', king: 'Mochi Kral', kingQ: 'Tırman bakalım, küçük tavşan. Yapabilirsen.', play: '1 OYUN', tag: 'Aya kadar tırman, küçük tavşan!' },
  id: { nW: 'Yurarin', nT: 'Pontan', nS: 'Burarin', nO: 'Aobee', nC: 'Gagak', how: 'CARA MAIN', s1: 'Panjat sulur dan tagih semua dango!', s2: 'Tangkap Mochi Bulan saat turun untuk lulus', s3: 'Sentuh buah yang tergantung agar jatuh. Kenai yokai!', ctl: 'KONTROL', mv: 'Gerak · panjat sulur', jp: 'Lompat', fn: 'Kipas', two: 'Dua sulur berdampingan: tekan ← → untuk memegang keduanya dan naik cepat!', wrap: 'Tepi kiri dan kanan layar tersambung', cast: 'KARAKTER', kuro: 'Kurobane si penjaga', kuroL: 'Jatuhkan buah saat ia beristirahat di tenggeran!', yk: 'YOKAI', hit: 'Jatuhkan buah ke mereka!', noOver: 'Tak bisa dilompati! Pingsankan dengan buah', cL: 'Menukik dari langit', sc: 'SKOR', dango: 'Dango', chain: 'naik jika beruntun', fruit: 'Jatuhkan buah', fch: 'berlipat jika beruntun', kick: 'Tendang', item: 'Item bonus', ext: 'Nyawa ekstra di 20000 dan 50000', king: 'Raja Mochi', kingQ: 'Naiklah, kelinci kecil. Kalau bisa.', play: '1 MAIN', tag: 'Panjat sampai ke bulan, kelinci kecil!' },
  hi: { nW: 'युरारिन', nT: 'पोंटान', nS: 'बुरारिन', nO: 'आओबे', nC: 'कौआ', how: 'कैसे खेलें', s1: 'बेलों पर चढ़ो और सारे डांगो वसूलो!', s2: 'चाँद का मोची नीचे आए तो पकड़ो, स्टेज पार', s3: 'लटके फल को छुओ तो वह गिरेगा। योकाई पर गिराओ!', ctl: 'नियंत्रण', mv: 'चलना · बेल पर चढ़ना', jp: 'कूद', fn: 'पंखा', two: 'दो बेलें साथ-साथ: ← → से दोनों पकड़ो और तेज़ चढ़ो!', wrap: 'स्क्रीन के बाएँ और दाएँ किनारे जुड़े हैं', cast: 'किरदार', kuro: 'पहरेदार कुरोबाने', kuroL: 'जब वह अड्डे पर आराम करे, फल गिराओ!', yk: 'योकाई', hit: 'उन पर फल गिराओ!', noOver: 'कूदकर पार नहीं! फल से बेहोश करो', cL: 'आसमान से झपटता है', sc: 'अंक', dango: 'डांगो', chain: 'लगातार पर ज़्यादा', fruit: 'फल गिराना', fch: 'लगातार पर दुगना', kick: 'किक', item: 'बोनस चीज़ें', ext: '20000 और 50000 पर एक जान', king: 'मोची राजा', kingQ: 'चढ़कर आओ, नन्हे ख़रगोश। अगर चढ़ सको।', play: '1 खेल', tag: 'चाँद तक चढ़ जाओ, नन्ही ख़रगोश!' },
  ar: { nW: 'يورارين', nT: 'بونتان', nS: 'بورارين', nO: 'آوبي', nC: 'غراب', how: 'طريقة اللعب', s1: 'تسلّق الكروم واجمع كل الدانغو!', s2: 'التقط موتشي القمر حين ينزل لتعبر المرحلة', s3: 'المس الثمرة المعلّقة فتسقط. أصب بها اليوكاي!', ctl: 'التحكم', mv: 'تحرّك · تسلّق الكروم', jp: 'قفز', fn: 'مروحة', two: 'كرمتان متجاورتان: اضغط ← → لتمسك بهما وتتسلّق بسرعة!', wrap: 'حافتا الشاشة اليسرى واليمنى متّصلتان', cast: 'الشخصيات', kuro: 'كوروباني الحارس', kuroL: 'أسقط عليه ثمرة وهو يستريح على المجثم!', yk: 'يوكاي', hit: 'أسقط عليهم الثمار!', noOver: 'لا يمكن القفز فوقه! اصعقه بثمرة', cL: 'ينقضّ من السماء', sc: 'النقاط', dango: 'دانغو', chain: 'يزيد بالتتابع', fruit: 'إسقاط الثمار', fch: 'يتضاعف بالتتابع', kick: 'ركلة', item: 'عناصر إضافية', ext: 'حياة عند 20000 و50000', king: 'ملك الموتشي', kingQ: 'اصعد أيها الأرنب الصغير، إن استطعت.', play: 'لعبة واحدة', tag: 'تسلّقي حتى القمر أيتها الأرنبة!' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … tatan); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'PT Dela', " + SYS, FB = "'PT Round', " + SYS;
const fontFix = f => own() || f === FDL ? f : SYS;
const FDL = "'PT Dela', sans-serif";   // the logo and numbers: always the print face (Latin/kana only)
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['PT Dela', 'cabfont-dela.woff2', '400'], ['PT Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { climb: A.pyonClimb(), pyonJ: A.pyon('jump'), pyonS: A.pyon('stand'), tengu: A.tengu(), king: A.king(), oni: A.oni(), wisp: A.wisp(), tanuki: A.tanuki(), spider: A.spider(), crow: A.crow(), daruma: A.daruma(), dango: A.dango(), moon: A.moonMochi(), fan: A.fan(), knot: A.knot(), kine: A.kine(), perch: A.perch(), lever: A.lever(), btnA: A.button('#ffc81e', '#c99a00'), btnB: A.button('#22b8e8', '#127e98') };
  for (const k in A.fruit) pics[k] = A.fruit[k]();
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#2a1838';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to maxW; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[\u0590-\u06ff]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
function para(g, s, x, y, w, size, o = {}) {
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = /[　-鿿가-힯]/.test(s) && !/ /.test(s.replace(/　/g, ''));
  const lines = [];
  for (const part of s.split('\n')) {
  const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
  for (const u of units) {
    const t = cur + u;
    if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
    else cur = t;
  }
  if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.28);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
function stars(g, x, y, w, h, n, seed) {
  let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const r = rnd() * 1.8 + 0.6; g.fillStyle = `rgba(255,255,240,${0.35 + rnd() * 0.6})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, r, 0, 7); g.fill(); }
  for (let i = 0; i < n / 12; i++) { const cx = x + rnd() * w, cy = y + rnd() * h, s = 4 + rnd() * 6; g.fillStyle = '#fff6c8'; g.beginPath(); g.moveTo(cx, cy - s); g.quadraticCurveTo(cx, cy, cx + s, cy); g.quadraticCurveTo(cx, cy, cx, cy + s); g.quadraticCurveTo(cx, cy, cx - s, cy); g.quadraticCurveTo(cx, cy, cx, cy - s); g.fill(); }
}
function moonDisc(g, cx, cy, r) {
  const gl = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.6); gl.addColorStop(0, 'rgba(255,240,190,.35)'); gl.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 1.6, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#f3dca0'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(214,186,120,.45)'; for (const [a, b, c] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.12], [-0.05, 0.38, 0.1], [0.35, -0.35, 0.07]]) { g.beginPath(); g.arc(cx + a * r, cy + b * r, c * r, 0, 7); g.fill(); }
}
// a heart leaf on the canvas, its stalk at the origin pointing up the y axis (size: its length)
function leafC(g, s) {
  g.save(); g.scale(s / 20, s / 20); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, -8, -16, -10, -18, -2); g.bezierCurveTo(-20, 6, -8, 14, 0, 20); g.bezierCurveTo(8, 14, 20, 6, 18, -2); g.bezierCurveTo(16, -10, 4, -8, 0, 0); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#5cc24a'; g.fill();
  g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(2, 9, 0, 18); g.lineWidth = 2; g.strokeStyle = '#2f8a3a'; g.stroke();
  g.beginPath(); g.moveTo(-12, -2); g.quadraticCurveTo(-10, -7, -4, -3); g.lineWidth = 2.4; g.strokeStyle = '#a8ec7a'; g.lineCap = 'round'; g.stroke(); g.restore();
}
// the game's logo as printed: ぺったんたん！'s bouncing candy letters (each its own size, tilt and hop, ink outline,
// white rim, gloss, pop lines and googly eyes on the "!"), turned vine green, with a vine curling under the row and a leaf
// sprouting off the first letter
function logo(g, cx, cy, maxW, size) {
  const ja = CAB.lang === 'ja', ch = [...(ja ? 'ぺったんたたん！' : 'PETTATATAN!')], n = ch.length;
  const SC = [1.16, 0.86, 1.08, 0.84, 1.1, 0.88, 1.06, 0.9, 1.12, 1.26], RO = [-0.26, 0.18, -0.14, 0.22, -0.18, 0.14, -0.1, 0.2, -0.16, 0.3],
    DY = [-0.1, 0.16, -0.18, 0.12, -0.08, 0.18, -0.14, 0.1, -0.12, -0.2];
  const pick = (A, i) => i === n - 1 ? A[A.length - 1] : A[i % (A.length - 1)];
  const lay = sz => { g.font = `400 ${sz}px ${FDL}`; const ws = ch.map((c, i) => g.measureText(c).width * pick(SC, i) * (ja && /[っ]/.test(c) ? 1 : 1)); const ov = sz * (ja ? 0.1 : 0.04); return { ws, W: ws.reduce((a, b) => a + b, 0) - ov * (n - 1), ov }; };
  let sz = size, L = lay(sz); while (L.W > maxW && sz > 10) { sz -= 2; L = lay(sz); }
  // the "!" and its pop lines hang far right, so centring the letter row reads left-heavy: push the whole logo right (koa 2026-12-11)
  g.save(); g.translate(cx + sz * (ja ? 0.13 : 0.05), cy); g.rotate(-0.04); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const at = []; let x = -L.W / 2; ch.forEach((c, i) => { at.push([x + L.ws[i] / 2, pick(DY, i) * sz, pick(RO, i), pick(SC, i)]); x += L.ws[i] - L.ov; });
  const each = f => ch.forEach((c, i) => { const [px, py, r, k] = at[i]; g.save(); g.translate(px, py); g.rotate(r); g.font = `400 ${sz * k}px ${FDL}`; f(c, sz * k, i); g.restore(); });
  // pop lines off the "!" (drawn first so the letters sit over them)
  { const [px, py] = at[n - 1]; g.save(); g.translate(px + sz * 0.3, py - sz * 0.42); g.strokeStyle = INK; g.lineCap = 'round';
    [[-0.9, 0.42], [-0.35, 0.5], [0.2, 0.4]].forEach(([a, l]) => { g.lineWidth = sz * 0.13; g.beginPath(); g.moveTo(Math.cos(a) * sz * 0.28, Math.sin(a) * sz * 0.28); g.lineTo(Math.cos(a) * sz * (0.28 + l), Math.sin(a) * sz * (0.28 + l)); g.stroke(); });
    g.strokeStyle = '#ffd23f'; [[-0.9, 0.42], [-0.35, 0.5], [0.2, 0.4]].forEach(([a, l]) => { g.lineWidth = sz * 0.06; g.beginPath(); g.moveTo(Math.cos(a) * sz * 0.28, Math.sin(a) * sz * 0.28); g.lineTo(Math.cos(a) * sz * (0.28 + l), Math.sin(a) * sz * (0.28 + l)); g.stroke(); });
    g.restore(); }
  // the vine: a wavy stem under the letters from the first to the "!", leaves along it
  { const x0 = at[0][0] - sz * 0.5, x1 = at[n - 1][0] + sz * 0.1, y = sz * 0.5, P = [];
    for (let x = x0; x <= x1; x += sz * 0.1) P.push([x, y + Math.sin((x - x0) / sz * 2.6) * sz * 0.08]);
    const path = () => { g.beginPath(); P.forEach(([x, yy], i) => i ? g.lineTo(x, yy) : g.moveTo(x, yy)); };
    g.lineCap = 'round'; path(); g.strokeStyle = INK; g.lineWidth = sz * 0.17; g.stroke(); path(); g.strokeStyle = '#2f8a3a'; g.lineWidth = sz * 0.09; g.stroke();
    P.forEach(([x, yy], i) => { if (i % 4 !== 2) return; const d = (i >> 2) % 2 ? 1 : -1; g.save(); g.translate(x, yy + d * sz * 0.05); g.rotate(d * 0.6 + (d > 0 ? Math.PI : 0)); leafC(g, sz * 0.15); g.restore(); });
    // a tendril curling off the end
    g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 - sz * 0.3, y, x0 - sz * 0.35, y - sz * 0.35, x0 - sz * 0.12, y - sz * 0.32); g.strokeStyle = INK; g.lineWidth = sz * 0.09; g.stroke(); g.strokeStyle = '#6cc644'; g.lineWidth = sz * 0.04; g.stroke(); }
  // ink drop shadow, then the ink rim, white rim, candy fill, gloss: each pass over every letter so the outlines merge
  g.save(); g.translate(sz * 0.03, sz * 0.11); each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.36; g.strokeText(c, 0, 0); g.fillStyle = INK; g.fillText(c, 0, 0); }); g.restore();
  each((c, s) => { g.strokeStyle = INK; g.lineWidth = s * 0.36; g.strokeText(c, 0, 0); });
  each((c, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.2; g.strokeText(c, 0, 0); });
  const cols = [['#c8f070', '#6cc644', '#2f8a3a'], ['#fff27a', '#ffd23f', '#f29b1d'], ['#ffb3c7', '#ff4d6d', '#c81e3a']];
  each((c, s, i) => { const C = i === n - 1 ? cols[1] : (ja ? i >= 4 && i <= 6 : i >= 4 && i <= 9) ? cols[2] : cols[0], gr = g.createLinearGradient(0, -s / 2, 0, s / 2); C.forEach((v, j) => gr.addColorStop(j / 2, v)); g.fillStyle = gr; g.fillText(c, 0, 0);
  });
  // gloss: a soft white band across the top of each letter, clipped to the letter by drawing it on a sheet
  const t = document.createElement('canvas'), m = Math.ceil(L.W + sz * 2), mh = Math.ceil(sz * 2.4); t.width = m; t.height = mh; const q = t.getContext('2d');
  q.translate(m / 2, mh / 2); q.textAlign = 'center'; q.textBaseline = 'middle';
  ch.forEach((c, i) => { const [px, py, r, k] = at[i]; q.save(); q.translate(px, py); q.rotate(r); q.font = `400 ${sz * k}px ${FDL}`; q.fillStyle = '#fff'; q.fillText(c, 0, 0);
    q.globalCompositeOperation = 'destination-out'; q.fillRect(-sz, -sz * k * 0.08, sz * 2, sz * 2); q.globalCompositeOperation = 'source-over'; q.restore(); });
  g.globalAlpha = 0.45; g.drawImage(t, -m / 2, -mh / 2); g.globalAlpha = 1;
  // googly eyes on the "!" (looking two ways) and a sweat drop by the first letter
  { const [px, py, r, k] = at[n - 1], s = sz * k; g.save(); g.translate(px, py); g.rotate(r);
    const ey = -s * 0.2, er = s * (ja ? 0.1 : 0.085), dx = er * 1.05;
    [[-dx, 0.35, -0.2], [dx, -0.3, 0.25]].forEach(([x, ox, oy]) => { g.fillStyle = INK; g.beginPath(); g.arc(x, ey, er + s * 0.03, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, ey, er, 0, 7); g.fill();
      g.fillStyle = INK; g.beginPath(); g.arc(x + ox * er * 0.5, ey + oy * er * 0.5, er * 0.5, 0, 7); g.fill(); });
    g.restore(); }
  { const [px, py, r] = at[0]; g.save(); g.translate(px - sz * 0.18, py - sz * 0.56); g.rotate(r - 0.35);
    g.beginPath(); g.moveTo(0, sz * 0.12); g.quadraticCurveTo(-sz * 0.02, -sz * 0.04, sz * 0.04, -sz * 0.12); g.strokeStyle = INK; g.lineWidth = sz * 0.08; g.stroke(); g.strokeStyle = '#2f8a3a'; g.lineWidth = sz * 0.035; g.stroke();
    g.save(); g.translate(sz * 0.04, -sz * 0.1); g.rotate(-0.9); leafC(g, sz * 0.2); g.restore(); g.save(); g.translate(sz * 0.02, -sz * 0.08); g.rotate(-2.4); leafC(g, sz * 0.14); g.restore(); g.restore(); }
  g.restore();
  return sz;
}
function heading(g, s, x, y, w, col) {
  const h = 62; g.fillStyle = col; rr(g, x, y, w, h, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, x + 5, y + 5, w - 10, h / 2 - 5, 10); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 38, { font: FD, weight: 400, color: '#fff', max: w - 28, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); text(g, String(n), x, y + 1, 28, { font: FDL, weight: 400, color: '#fff' }); };

function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#fffaf0'; rr(g, x, y, w, h, 20); g.fill(); g.restore();
  g.strokeStyle = '#ecdcb8'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 14); g.stroke();
}
// a paper panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
function frame(g, w, h) {   // the printed gold border with corner studs
  g.strokeStyle = '#ffc22e'; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 24); g.stroke();
  g.strokeStyle = 'rgba(255,194,46,.45)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 18); g.stroke();
}
/* ---------------- vines on the canvas ---------------- */
// a vine along a polyline P ([[x, y], …], closely spaced): ink stem, green, a light edge; heart leaves every `gap`
// pixels of its length, alternating sides, and a curling tendril now and then. s: the size (1 = the cards' scale)
function vineAlong(g, P, s, seed = 1, o = {}) {
  const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.alpha != null) g.globalAlpha = o.alpha;
  path(); g.strokeStyle = o.ink || INK; g.lineWidth = 11 * s * (o.thick || 1); g.stroke();
  path(); g.strokeStyle = o.col || '#3f9a44'; g.lineWidth = 6 * s * (o.thick || 1); g.stroke();
  g.save(); g.translate(-1.5 * s, 0); path(); g.strokeStyle = o.hi || '#8fdc6a'; g.lineWidth = 2 * s * (o.thick || 1); g.stroke(); g.restore();
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  const gap = (o.gap || 34) * s; let acc = gap * 0.6, side = seed % 2 ? 1 : -1, k = 0;
  for (let i = 1; i < P.length; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], d = Math.hypot(x1 - x0, y1 - y0); acc += d; if (acc < gap) continue; acc = 0; k++;
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.save(); g.translate(x1, y1); g.rotate(a + side * (Math.PI / 2 - 0.5) + Math.PI / 2); g.translate(0, -3 * s); g.rotate(Math.PI); leafC(g, 17 * s * (0.8 + rnd() * 0.45) * (o.leaf || 1)); g.restore();
    if (k % 3 === 1 && !o.noCurl) { g.save(); g.translate(x1, y1); g.rotate(a); g.scale(s, side * s); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(4, 12, 12, 16, 16, 12); g.bezierCurveTo(19, 8, 14, 4, 11, 8);
      g.lineWidth = 4.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = o.col || '#3f9a44'; g.stroke(); g.restore(); }
    side = -side;
  }
  g.restore();
}
// a hanging vine, top to bottom, with a gentle sway (ph: phase)
function vine(g, x, y0, y1, s, ph = 0, o = {}) {
  const P = [], amp = (o.amp != null ? o.amp : 4) * s;
  for (let y = y0; y <= y1; y += 6 * s) P.push([x + Math.sin(ph + (y - y0) / (22 * s)) * amp, y]);
  vineAlong(g, P, s, Math.round(ph * 10) + 3, o);
}
// Tsukimi on her two vines: the picture plus its vines, from top to bottom (h: her picture's height, centred at cy)
function climber(g, cx, cy, h, top, bot, o = {}) {
  const k = h / 300, s = k * 0.8;
  vine(g, cx - 78 * k, top, bot, s, 0.3, o); vine(g, cx + 78 * k, top, bot, s, 2.1, o);
  pic(g, 'climb', cx, cy, h, { shadow: o.shadow || 'rgba(0,0,0,.35)' });
}
// a fruit (or the dango) hanging on a short stalk
function hang(g, k, x, y, len, h, o = {}) {
  g.save(); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke(); g.strokeStyle = '#3f9a44'; g.lineWidth = 3; g.stroke(); g.restore();
  pic(g, k, x, y + len + h * 0.42, h, o);
}

/* ---------------- the cards (512 × 2048) ---------------- */
function nightBand(g, w, y0, y1, seed) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#0b1636'); gr.addColorStop(0.5, '#123a4c'); gr.addColorStop(1, '#0a2a26'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  stars(g, 0, y0, w, y1 - y0, 80, seed);
}
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 11); frame(g, w, h);
  logo(g, w / 2 - 12, 108, iw - 60, 84);
  text(g, 'VINE CLIMBER', w / 2, 180, 26, { font: FDL, weight: 400, color: '#ffd23f', ls: 3, max: iw });
  // the full moon, the vines hanging into it, Tsukimi climbing two of them; a kaki and the dango hang off the sides
  moonDisc(g, w / 2 + 70, 380, 150);
  vine(g, m + 36, 200, 560, 0.7, 1.2, { alpha: 0.75 }); vine(g, w - m - 30, 200, 470, 0.7, 2.6, { alpha: 0.75 });
  hang(g, 'kaki', m + 36, 296, 10, 62, { rot: 0.1 }); hang(g, 'dango', w - m - 30, 470, 2, 104, { rot: -0.1 });
  climber(g, w / 2, 444, 380, 200, 640);
  // the catch line on a ribbon
  let y = 636;
  g.fillStyle = '#2f8a3a'; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  text(g, T('tag'), w / 2, y + 35, 32, { color: '#fff', max: iw - 50, stroke: '#0f4a24', sw: 6 });
  // how to play: three numbered steps
  y = section(g, m, 730, iw, g => {
  y = 750; heading(g, T('how'), m + 18, y, iw - 36, '#2f8a3a'); y += 86;
  const step = (n, k, img, ih) => {
    const th = para(g, T(k), m + 70, y, iw - 190, 31, { align: 'left', measure: true });
    const bh = Math.max(ih + 10, th + 8);
    num(g, n, m + 44, y + 20, '#2f8a3a'); para(g, T(k), m + 70, y, iw - 190, 31, { align: 'left' });
    pic(g, img, w - m - 66, y + bh / 2 - 4, ih);
    y += bh + 20;
  };
  step(1, 's1', 'dango', 112); step(2, 's2', 'moon', 92);
  // step 3: a kaki falling onto Pontan
  { const th = para(g, T('s3'), m + 70, y, iw - 190, 31, { align: 'left', measure: true }), bh = Math.max(128, th + 8);
    num(g, 3, m + 44, y + 20, '#2f8a3a'); para(g, T('s3'), m + 70, y, iw - 190, 31, { align: 'left' });
    const cx = w - m - 66; pic(g, 'tanuki', cx, y + bh - 34, 70); pic(g, 'kaki', cx + 4, y + 24, 46, { rot: 0.3 });
    g.save(); g.strokeStyle = '#e0700a'; g.lineWidth = 3; g.lineCap = 'round'; for (const dx of [-16, 0, 16]) { g.beginPath(); g.moveTo(cx + dx + 4, y + 52); g.lineTo(cx + dx * 1.2 + 4, y + 64); g.stroke(); } g.restore();
    y += bh + 20; }
  return y; });
  // controls
  y += 22; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
  y += 20; heading(g, T('ctl'), m + 18, y, iw - 36, '#2f6fd8'); y += 84;
  const lx = m + 104;
  pic(g, 'lever', lx, y + 72, 140);
  g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 76, y + 60 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
  const ax = m + 268, bx = m + 386;
  pic(g, 'btnA', ax, y + 58, 62); text(g, 'A', ax, y + 52, 30, { font: FDL, weight: 400, color: INK });
  pic(g, 'btnB', bx, y + 58, 62); text(g, 'B', bx, y + 52, 30, { font: FDL, weight: 400, color: '#fff' });
  y += 162;
  text(g, T('mv'), lx, y, 27, { max: 200 }); text(g, T('jp'), ax, y - 64, 28, { max: 116 }); text(g, T('fn'), bx, y - 64, 28, { max: 116 });
  y += 30;
  // the two-vine tip, with Tsukimi on two short vines
  const nh = Math.max(176, para(g, T('two'), 0, 0, iw - 196, 27, { measure: true }) + 36);
  g.fillStyle = '#e4f6e0'; rr(g, m + 18, y, iw - 36, nh, 16); g.fill();
  g.save(); rr(g, m + 18, y, iw - 36, nh, 16); g.clip(); climber(g, m + 86, y + nh / 2 + 4, 150, y, y + nh, { shadow: 'rgba(0,0,0,.15)' }); g.restore();
  para(g, T('two'), m + 156, y + nh / 2 - para(g, T('two'), 0, 0, iw - 196, 27, { measure: true }) / 2, iw - 196, 27, { align: 'left', lh: 1.25, color: '#1f5a2a' });
  y += nh + 16;
  text(g, '⇆  ' + T('wrap'), w / 2, y + 22, 28, { max: iw - 40, color: '#2f6fd8' });
  return y + 58; });
  // footer: the price plate
  y = Math.max(y + 24, h - 120); g.fillStyle = '#ffc22e'; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightBand(g, w, 0, h, 29); frame(g, w, h);
  text(g, T('cast'), w / 2, 88, 54, { font: FD, weight: 400, color: '#fff', stroke: '#2f8a3a', sw: 13, max: iw - 10 });
  // Kurobane on his perch, a kaki hanging over him
  const rg = g.createRadialGradient(w / 2, 290, 20, w / 2, 290, 210); rg.addColorStop(0, 'rgba(255,90,120,.4)'); rg.addColorStop(1, 'rgba(255,90,120,0)'); g.fillStyle = rg; g.fillRect(0, 110, w, 360);
  vine(g, w / 2 + 156, 120, 214, 0.7, 0.8); hang(g, 'kaki', w / 2 + 156, 214, 6, 58, { rot: -0.15 });
  pic(g, 'perch', w / 2, 408, 60);
  pic(g, 'tengu', w / 2 - 6, 282, 256, { shadow: 'rgba(0,0,0,.4)' });
  g.fillStyle = INK; rr(g, m + 10, 432, iw - 20, 62, 31); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; rr(g, m + 16, 438, iw - 32, 50, 25); g.stroke();
  text(g, T('kuro'), w / 2, 464, 32, { color: '#ffd23f', max: iw - 70 });
  let y = 508 + para(g, T('kuroL'), w / 2, 508, iw - 30, 27, { color: '#e8fff0' }) + 14;
  // the yokai: four across, then the one you can't jump over
  const yy0 = y; y = section(g, m, yy0, iw, g => {
  y += 20; heading(g, T('yk'), m + 18, y, iw - 36, '#7a3fd0'); y += 78;
  const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4;
  g.save(); g.strokeStyle = '#b8b4d8'; g.lineWidth = 2; g.beginPath(); g.moveTo(X4(2), y - 12); g.lineTo(X4(2), y + 14); g.stroke(); g.restore();
  pic(g, 'wisp', X4(0), y + 48, 86); pic(g, 'tanuki', X4(1), y + 48, 88); pic(g, 'spider', X4(2), y + 52, 88); pic(g, 'crow', X4(3), y + 52, 50, { flip: true });
  ['nW', 'nT', 'nS', 'nC'].forEach((k, i) => text(g, T(k), X4(i), y + 108, 22, { color: '#3a2a6a', max: (iw - 36) / 4 - 4 }));
  text(g, T('cL'), X4(3), y + 132, 17, { color: '#7a3fd0', max: (iw - 36) / 4 + 6 });
  y += 152;
  g.fillStyle = '#e3f7e8'; rr(g, m + 18, y, iw - 36, 52, 26); g.fill();
  text(g, '○  ' + T('hit'), w / 2, y + 27, 30, { color: '#1f8a4a', max: iw - 60 });
  y += 66;
  const bw = iw - 226, bx = m + 208, nh = Math.max(150, para(g, T('noOver'), 0, 0, bw - 30, 28, { measure: true }) + 64);
  pic(g, 'oni', m + 104, y + 92, 180);
  text(g, T('nO'), m + 104, y + 196, 26, { color: '#3a2a6a', max: 180 });
  g.fillStyle = '#ffe6eb'; rr(g, bx, y + 18, bw, nh, 18); g.fill();
  text(g, '×', bx + bw / 2, y + 44, 36, { color: '#d81b52', font: FDL, weight: 400 });
  para(g, T('noOver'), bx + bw / 2, y + 66, bw - 30, 28, { color: '#d81b52' });
  return y + Math.max(222, nh + 36); });
  // score table
  y += 18; const sy0 = y; y = section(g, m, sy0, iw, g => {
  y += 18; heading(g, T('sc'), m + 18, y, iw - 36, '#e0700a'); y += 92;
  const row = (k, ih, label, pts, sub) => { pic(g, k, m + 62, y, ih); g.font = `400 28px ${FDL}`; const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 108); text(g, label, m + 108, sub ? y - 12 : y, 28, { align: 'left', max: lw }); if (sub) text(g, sub, m + 108, y + 20, 21, { align: 'left', color: '#7a6a8a', max: lw }); text(g, pts, w - m - 28, y, 28, { font: FDL, weight: 400, align: 'right', color: '#d81b52' }); y += ih * 0.5 + 40; };
  row('dango', 76, T('dango'), '50〜500', T('chain')); row('momo', 56, T('fruit'), '400〜', T('fch')); row('wisp', 50, T('kick'), '200〜');
  text(g, T('item'), w / 2, y - 4, 25, { color: '#7a6a8a', max: iw - 40 }); y += 46;
  [['kaki', 500], ['momo', 800], ['taiyaki', 1000], ['sakura', 2000], ['carrot', 5000]].forEach(([k, p], i) => { const cx = m + 52 + i * (iw - 104) / 4; pic(g, k, cx, y, k === 'carrot' ? 60 : k === 'taiyaki' ? 42 : 50); text(g, String(p), cx, y + 46, 20, { font: FDL, weight: 400, color: '#d81b52' }); });
  y += 80;
  g.fillStyle = '#fff0c4'; rr(g, m + 18, y, iw - 36, 52, 26); g.fill();
  text(g, T('ext'), w / 2, y + 27, 28, { color: '#a85200', max: iw - 64 });
  return y + 70; });
  // the Mochi King at the bottom, his giant kine raised behind him
  y = Math.max(y + 6, h - 262);
  const kg = g.createRadialGradient(w / 2 - 80, y + 130, 10, w / 2 - 80, y + 130, 210); kg.addColorStop(0, 'rgba(232,52,78,.6)'); kg.addColorStop(1, 'rgba(232,52,78,0)'); g.fillStyle = kg; g.fillRect(14, y - 20, w - 28, h - y);
  pic(g, 'kine', w / 2 - 160, y + 74, 140, { rot: -0.5 });
  pic(g, 'king', w / 2 - 96, y + 134, 210, { shadow: 'rgba(0,0,0,.5)' });
  text(g, T('king'), w / 2 + 112, y + 62, 36, { color: '#ffd23f', max: 210, stroke: INK, sw: 8 });
  para(g, (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '「' : '“') + T('kingQ') + (/^(ja|zh|zh-TW)$/.test(CAB.lang) ? '」' : '”'), w / 2 + 112, y + 96, 210, 27, { color: '#ffd5dc' });
  if (y + 250 > h) console.warn('tatan cab: the cast card runs over', CAB.lang, Math.round(y + 250 - h));
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1636'); gr.addColorStop(1, '#14485a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h, 140, 5);
  g.save(); g.globalAlpha = 0.12; g.fillStyle = '#ffe9a8'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.5); const a = i / 16 * Math.PI * 2; g.lineTo(w / 2 + Math.cos(a) * w, h * 0.5 + Math.sin(a) * w); g.lineTo(w / 2 + Math.cos(a + 0.12) * w, h * 0.5 + Math.sin(a + 0.12) * w); g.fill(); } g.restore();
  moonDisc(g, w / 2, h * 0.5, h * 0.42);
  // a curtain of vines hanging from the top edge, short in the middle so the logo stays clear
  const s = h / 330;
  [[0.03, 0.95], [0.26, 0.5], [0.31, 0.3], [0.69, 0.32], [0.74, 0.55], [0.97, 0.9]].forEach(([fx, len], i) => vine(g, w * fx, -10, h * len, 0.75 * s, i * 1.7, { alpha: 0.9 }));
  hang(g, 'kaki', w * 0.26, h * 0.5, 6 * s, h * 0.16); hang(g, 'momo', w * 0.74, h * 0.55, 6 * s, h * 0.15);
  // Tsukimi climbing on the left, Kurobane on his perch on the right, Burarin dangling between
  climber(g, w * 0.13, h * 0.52, h * 0.9, -10, h + 10, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'dango', w * 0.205, h * 0.7, h * 0.42, { rot: 0.3 });
  pic(g, 'perch', w * 0.875, h * 0.9, h * 0.2);
  pic(g, 'tengu', w * 0.875, h * 0.5, h * 0.82, { shadow: 'rgba(0,0,0,.4)' });
  g.save(); g.strokeStyle = 'rgba(232,230,255,.8)'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(w * 0.795, 0); g.lineTo(w * 0.795, h * 0.4); g.stroke(); g.restore();
  pic(g, 'spider', w * 0.795, h * 0.5, h * 0.3);
  const sz = logo(g, w / 2, h * 0.4, w * 0.5, h * 0.48);
  text(g, 'VINE CLIMBER', w / 2, h * 0.4 + sz * 0.86, h * 0.11, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: h * 0.035, ls: 6 });
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.92, h * 0.07, { color: '#e8fff0', max: w * 0.4 });
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (canvas has the cabinet's front on the right; the upper right is cut away for the screen):
// the moon vine — one great twisting vine rising out of a night creek through the bamboo to a full moon with the Mochi
// King's shadow in it; Tsukimi climbing it, the dango and fruit hanging off it like lanterns, Kurobane gliding past,
// Burarin on its thread, the yokai at its foot in the water
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  const I = CAB.img;
  K.vgrad(g, 0, 0, w, h, [[0, '#050a24'], [0.3, '#0f1f5a'], [0.55, '#123e5e'], [0.72, '#0f3a40'], [1, '#04161a']]);
  { const r = K.rnd(11); g.save(); g.strokeStyle = 'rgba(220,255,230,.035)'; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 60; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 20, x + l, y + (r() - 0.5) * 12); g.stroke(); } g.restore(); }
  K.stars(g, 0, 0, w, h * 0.62, 150, 5, '#fff6d8');
  // the moon, gold rings, the King's shadow
  const mx = w * 0.46, my = h * 0.15, mr = w * 0.36;
  K.glow(g, mx, my, mr * 2.1, 'rgba(255,214,140,.5)', 0.8);
  g.save(); g.strokeStyle = 'rgba(232,196,103,.55)'; for (const [k, lw] of [[1.18, 3], [1.32, 1.5], [1.5, 1]]) { g.lineWidth = lw; g.beginPath(); g.arc(mx, my, mr * k, 0, 7); g.stroke(); } g.restore();
  moonDisc(g, mx, my, mr);
  K.tint(g, I.king, mx + mr * 0.1, my + mr * 0.1, mr * 1.2, 'rgba(40,60,70,.72)');
  // far bamboo, both sides, in the night's colour
  { const r = K.rnd(41); g.save(); g.fillStyle = 'rgba(6,20,34,.8)';
    for (let i = 0; i < 9; i++) { const left = i < 5, x = left ? w * (0.0 + i * 0.05 + r() * 0.02) : w * (0.72 + (i - 5) * 0.07 + r() * 0.02), bw = w * (0.016 + r() * 0.012), top = h * (0.3 + r() * 0.12); g.fillRect(x, top, bw, h * 0.5);
      for (let y = top + h * 0.03; y < h * 0.8; y += h * (0.03 + r() * 0.02)) g.fillRect(x - bw * 0.2, y, bw * 1.4, bw * 0.25);
      for (let k = 0; k < 3; k++) { const ly = top + r() * h * 0.15, d = r() < 0.5 ? -1 : 1; g.beginPath(); g.moveTo(x + bw / 2, ly); g.quadraticCurveTo(x + bw / 2 + d * w * 0.06, ly - h * 0.005, x + bw / 2 + d * w * 0.1, ly + h * 0.012); g.quadraticCurveTo(x + bw / 2 + d * w * 0.05, ly + h * 0.004, x + bw / 2, ly + h * 0.006); g.fill(); } }
    g.restore(); }
  // the great vine: two stems twisting round each other from the creek up into the moon
  const S = w / 520, stem = (ph, thick) => { const P = []; for (let y = h * 0.86; y > my + mr * 0.2; y -= 4) { const t = (h * 0.86 - y) / h; P.push([w * 0.5 + Math.sin(t * 9 + ph) * w * 0.07 + Math.sin(t * 3.1) * w * 0.12, y]); } return P; };
  K.glow(g, w * 0.5, h * 0.5, w * 0.55, 'rgba(120,255,160,.18)', 0.8);
  vineAlong(g, stem(Math.PI, 1), S * 1.6, 5, { thick: 1.6, gap: 34, leaf: 0.8, col: '#2f8a3a' });
  vineAlong(g, stem(0, 1), S * 1.9, 8, { thick: 1.7, gap: 30, leaf: 0.85 });
  // lanterns: dango and fruit hanging off it
  { const P = stem(0, 1); [[0.18, 'dango', 0.12], [0.32, 'kaki', 0.08], [0.47, 'momo', 0.08], [0.6, 'dango', 0.12], [0.74, 'kaki', 0.08]].forEach(([f, k, sz], i) => {
    const [x, y] = P[Math.floor(f * P.length)], d = i % 2 ? 1 : -1, hx = x + d * w * 0.15; g.save(); g.strokeStyle = INK; g.lineWidth = 5 * S; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + hx) / 2, y - h * 0.012, hx, y + h * 0.01); g.stroke(); g.strokeStyle = '#3f9a44'; g.lineWidth = 2.5 * S; g.stroke(); g.restore();
    pic(g, k, hx, y + h * 0.01 + w * sz * 0.45, w * sz, { rot: d * 0.1 }); }); }
  // Tsukimi high on the vine, Kurobane gliding by, Burarin on its thread
  { const P = stem(0, 1), [x, y] = P[Math.floor(P.length * 0.66)]; pic(g, 'pyonJ', x - w * 0.02, y, w * 0.36, { rot: -0.15, shadow: 'rgba(0,10,20,.55)' }); }
  pic(g, 'tengu', w * 0.2, h * 0.36, w * 0.32, { flip: true, shadow: 'rgba(0,10,20,.5)' });
  g.save(); g.strokeStyle = 'rgba(232,230,255,.7)'; g.lineWidth = 2 * S; g.beginPath(); g.moveTo(w * 0.84, h * 0.3); g.lineTo(w * 0.84, h * 0.45); g.stroke(); g.restore();
  pic(g, 'spider', w * 0.84, h * 0.47, w * 0.13);
  pic(g, 'crow', w * 0.8, h * 0.22, w * 0.14);
  // the title
  // (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.555, F = K.fit(safe, w, ly - w * 0.15, ly + w * 0.2);
  // the letter row is fitted, the "!"'s pop lines reach past it on the right: keep the row narrower and a little left
  const sz = logo(g, F.cx - F.w * 0.07, ly, Math.min(w * 0.9, F.w * 0.84), w * 0.16);
  text(g, 'VINE CLIMBER', F.cx, ly + sz * 0.9, w * 0.045, { font: FDL, weight: 400, color: '#ffd23f', stroke: INK, sw: w * 0.012, ls: 4, max: F.w * 0.88 });
  // the creek: deep-teal blue-sea waves, gold-lined, the vine's roots in it
  const sy = h * 0.72;
  g.save(); g.beginPath(); g.moveTo(0, sy + h * 0.025); g.bezierCurveTo(w * 0.3, sy - h * 0.02, w * 0.6, sy + h * 0.04, w, sy); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.clip();
  K.seigaiha(g, 0, sy - h * 0.03, w, h * 0.4, w * 0.11, ['#0f4a52', '#156a6a', '#1f8a7a', '#0f4a52', '#0a3238'], 'rgba(230,179,78,.55)');
  K.vgrad(g, 0, sy, w, h * 0.35, [[0, 'rgba(4,16,20,0)'], [1, 'rgba(2,10,14,.6)']]);
  g.restore();
  g.save(); g.strokeStyle = '#e6b34e'; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(0, sy + h * 0.025); g.bezierCurveTo(w * 0.3, sy - h * 0.02, w * 0.6, sy + h * 0.04, w, sy); g.stroke(); g.restore();
  // the yokai at the vine's foot
  K.glow(g, w * 0.26, h * 0.82, w * 0.45, 'rgba(120,200,255,.3)', 0.8);
  pic(g, 'oni', w * 0.26, h * 0.82, w * 0.42, { shadow: 'rgba(0,0,30,.6)' });
  K.glow(g, w * 0.72, h * 0.84, w * 0.16, 'rgba(120,200,255,.6)');
  pic(g, 'wisp', w * 0.72, h * 0.84, w * 0.13);
  pic(g, 'tanuki', w * 0.86, h * 0.9, w * 0.18, { rot: 0.1 });
  pic(g, 'daruma', w * 0.12, h * 0.93, w * 0.14, { rot: -0.1 });
  // a red seal
  g.save(); g.translate(w * 0.5, h * 0.955); g.rotate(-0.06); g.fillStyle = '#d8323a'; g.fillRect(-w * 0.07, -w * 0.07, w * 0.14, w * 0.14);
  g.strokeStyle = '#fff2e0'; g.lineWidth = w * 0.008; g.strokeRect(-w * 0.058, -w * 0.058, w * 0.116, w * 0.116);
  g.fillStyle = '#fff2e0'; g.font = `900 ${w * 0.09}px 'Hiragino Mincho ProN', 'Yu Mincho', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('蔓', 0, w * 0.004); g.restore();
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.06, 7);
}
function panel(g, w, h, L) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f2a3c'); gr.addColorStop(1, '#06141a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  stars(g, 0, 0, w, h, 90, 17);
  // a vine along the front edge
  { const P = []; for (let x = -20; x <= w + 20; x += 8) P.push([x, h - 34 + Math.sin(x / 70) * 8]); vineAlong(g, P, 1.3, 4, { gap: 46 }); }
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, T('mv'), lx, ly + 132, 30, { color: '#fff', max: 300 });
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 30, { color: col, max: 200 }); };
  lab(L.a, 'A  ' + T('jp'), '#ffd23f'); lab(L.b, 'B  ' + T('fn'), '#5fd6ff');
  pic(g, 'fan', X(L.b[0]) + 120, Y(L.b[1]) - 30, 90, { rot: 0.3, alpha: 0.9 });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.5, h * 0.7, w * 0.22, 70);
  pic(g, 'climb', w * 0.36, h * 0.66, 120); pic(g, 'dango', w * 0.635, h * 0.5, 80, { rot: 0.4 });
}

window.TATAN_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,   // the game's title screen turns this into dot art
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
