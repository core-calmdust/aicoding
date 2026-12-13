/* RAPID RAFTERS — the words around the screen (? panel, pad buttons, training lines), 14 languages. The screen itself
   speaks arcade English. {J} / {F} become the hop / oar key of the device in use. Read before game.js. */
(function () {
'use strict';
const K = ['howT', 'rkMove', 'rkSpeed', 'rkOar', 'rkHop', 'rOar', 'rHop', 'ttNote', 'tt1', 'tt2', 'tt3', 'tt4', 'tt5', 'tt6'];
const W = {
  ja: ['RAPID RAFTERS のあそびかた', '左右に漕ぐ（いかだは重い。流れに押されながら少しずつ）', '↑ 前へ漕ぐ／↓ 逆漕ぎ（よどみでは止まれる）', 'オールを振る：ワニ・ピラニアを叩く、樽を割る、ヤシの実を打ち返す', 'ジャンプ：低い岩・倒木を越える。滝の落ち口で跳ぶと大ジャンプ', 'オール', 'ジャンプ', 'モード選択の TRAINING で、遊びながら覚えられます。',
    '← → で漕いで岩をよけ、ゴールの門へ。いかだは重いので早めに曲がろう', '明るい水は速い流れ。大きな岩のすぐ下流はよどみ。↓ で止まって金貨を取ろう', '{F} でオールを振る。樽を割り、目が光ったワニを叩こう', '{J} で低い岩と倒木の柵を跳び越える。白い頭の高い岩は越えられない', '丸太が体力。浮いている丸太を拾うと、いかだが広がる。丸太5本にしよう', '滝の落ち口の手前で {J}！大ジャンプで滝つぼの岩を飛び越えよう'],
  en: ['How to play RAPID RAFTERS', 'Paddle left and right (the raft is heavy: the river pushes it as you go)', '↑ paddle on · ↓ hold back (stand still in an eddy)', 'Swing the oar: bonk crocodiles and piranhas, break barrels, bat coconuts back', 'Hop: over low rocks and log jams. Hop at a waterfall’s lip for a big air', 'OAR', 'HOP', 'Pick TRAINING on the mode select to learn by playing.',
    'Steer with ← → around the rocks to the gate. The raft is heavy: turn early!', 'Bright water is fast. Behind a big rock it is still: hold ↓ there and take the coins', '{F} swings the oar. Break the barrels and bonk the crocodiles when their eyes open!', '{J} hops over low rocks and the log jam. Tall rocks with white tops cannot be hopped', 'Logs are your life. Take the floating logs to widen the raft: make it five logs!', 'Hop with {J} just before the waterfall’s edge: a BIG AIR over the rocks below!'],
  zh: ['RAPID RAFTERS 玩法', '左右划桨（木筏很重，会被水流推着慢慢移动）', '↑ 向前划 · ↓ 倒划（在回水处可以停住）', '挥桨：敲鳄鱼和食人鱼、打碎木桶、把椰子打回去', '跳跃：越过矮礁石和倒木。在瀑布边缘起跳可以大跳', '划桨', '跳跃', '在模式选择中选 TRAINING，边玩边学。',
    '用 ← → 划桨绕开礁石，到达终点门。木筏很重，要早点转向', '亮的水流得快。大石头正下游的水是静的：按住 ↓ 停下拿金币', '按 {F} 挥桨。打碎木桶，鳄鱼眼睛一亮就敲它！', '按 {J} 跳过矮礁石和倒木。白顶的高礁石跳不过去', '木头就是生命。捡起漂浮的木头让木筏变宽：凑够五根！', '在瀑布边缘前按 {J}！大跳越过下面的礁石'],
  'zh-TW': ['RAPID RAFTERS 玩法', '左右划槳（木筏很重，會被水流推著慢慢移動）', '↑ 向前划 · ↓ 倒划（在迴水處可以停住）', '揮槳：敲鱷魚和食人魚、打碎木桶、把椰子打回去', '跳躍：越過矮礁石和倒木。在瀑布邊緣起跳可以大跳', '划槳', '跳躍', '在模式選擇中選 TRAINING，邊玩邊學。',
    '用 ← → 划槳繞開礁石，到達終點門。木筏很重，要早點轉向', '亮的水流得快。大石頭正下游的水是靜的：按住 ↓ 停下拿金幣', '按 {F} 揮槳。打碎木桶，鱷魚眼睛一亮就敲牠！', '按 {J} 跳過矮礁石和倒木。白頂的高礁石跳不過去', '木頭就是生命。撿起漂浮的木頭讓木筏變寬：湊夠五根！', '在瀑布邊緣前按 {J}！大跳越過下面的礁石'],
  ko: ['RAPID RAFTERS 하는 법', '좌우로 노 젓기 (뗏목은 무거워서 물살에 밀리며 조금씩 움직여요)', '↑ 앞으로 젓기 · ↓ 거꾸로 젓기 (소용돌이 뒤 고인 물에서는 멈출 수 있어요)', '노 휘두르기: 악어·피라냐를 때리고, 통을 부수고, 코코넛을 되받아쳐요', '점프: 낮은 바위와 쓰러진 나무를 넘어요. 폭포 끝에서 뛰면 빅 점프', '노', '점프', '모드 선택에서 TRAINING을 고르면 놀면서 배울 수 있어요.',
    '← → 로 저어 바위를 피해 골 문까지. 뗏목은 무거우니 일찍 꺾자', '밝은 물은 빠른 물살. 큰 바위 바로 아래는 고인 물: ↓ 로 멈춰 금화를 줍자', '{F} 로 노를 휘두른다. 통을 부수고, 눈이 빛나는 악어를 때리자!', '{J} 로 낮은 바위와 쓰러진 나무를 뛰어넘는다. 꼭대기가 흰 높은 바위는 못 넘는다', '통나무가 체력. 떠 있는 통나무를 주우면 뗏목이 넓어진다. 다섯 개로 만들자!', '폭포 끝 바로 앞에서 {J}! 빅 점프로 아래 바위를 뛰어넘자'],
  es: ['Cómo jugar a RAPID RAFTERS', 'Rema a izquierda y derecha (la balsa pesa: el río la empuja mientras avanzas)', '↑ rema hacia delante · ↓ frena (en un remanso puedes parar)', 'Golpe de remo: atiza cocodrilos y pirañas, rompe barriles, devuelve los cocos', 'Salto: sobre rocas bajas y troncos. Salta en el borde de una cascada para un gran salto', 'REMO', 'SALTO', 'Elige TRAINING en la selección de modo para aprender jugando.',
    'Rema con ← → esquivando las rocas hasta la meta. La balsa pesa: ¡gira con tiempo!', 'El agua clara corre rápido. Tras una roca grande está quieta: mantén ↓ y coge las monedas', '{F} da un golpe de remo. ¡Rompe los barriles y atiza a los cocodrilos cuando abran los ojos!', '{J} salta las rocas bajas y los troncos. Las rocas altas de cima blanca no se saltan', 'Los troncos son tu vida. Coge los que flotan para ensanchar la balsa: ¡llega a cinco!', '¡Salta con {J} justo antes del borde de la cascada: un GRAN SALTO sobre las rocas!'],
  fr: ['Comment jouer à RAPID RAFTERS', 'Pagayer à gauche et à droite (le radeau est lourd : le courant le pousse en route)', '↑ pagayer en avant · ↓ freiner (dans un contre-courant, on s’arrête)', 'Coup de pagaie : assommer crocodiles et piranhas, casser les tonneaux, renvoyer les noix de coco', 'Saut : par-dessus les rochers bas et les embâcles. Sautez au bord d’une chute pour un grand saut', 'PAGAIE', 'SAUT', 'Choisissez TRAINING au choix du mode pour apprendre en jouant.',
    'Pagayez avec ← → entre les rochers jusqu’à l’arche. Le radeau est lourd : tournez tôt !', 'L’eau claire est rapide. Juste derrière un gros rocher, elle dort : tenez ↓ et prenez les pièces', '{F} donne un coup de pagaie. Cassez les tonneaux et assommez les crocos quand leurs yeux s’ouvrent !', '{J} saute les rochers bas et l’embâcle. Les grands rochers à tête blanche ne se sautent pas', 'Les troncs sont votre vie. Prenez ceux qui flottent pour élargir le radeau : visez cinq !', 'Sautez avec {J} juste avant le bord de la chute : un GRAND SAUT par-dessus les rochers !'],
  pt: ['Como jogar RAPID RAFTERS', 'Reme para a esquerda e a direita (a jangada é pesada: o rio a empurra enquanto você vai)', '↑ reme para a frente · ↓ segure (num remanso dá para parar)', 'Golpe de remo: acerte jacarés e piranhas, quebre barris, rebata os cocos', 'Pulo: sobre pedras baixas e troncos. Pule na beira da cachoeira para um salto enorme', 'REMO', 'PULO', 'Escolha TRAINING na seleção de modo para aprender jogando.',
    'Reme com ← → desviando das pedras até o portão. A jangada é pesada: vire cedo!', 'Água clara é rápida. Logo atrás de uma pedra grande ela para: segure ↓ e pegue as moedas', '{F} dá um golpe de remo. Quebre os barris e acerte os jacarés quando os olhos abrirem!', '{J} pula as pedras baixas e os troncos. Pedras altas de topo branco não dá para pular', 'Os troncos são sua vida. Pegue os que flutuam para alargar a jangada: chegue a cinco!', 'Pule com {J} logo antes da beira da cachoeira: um SALTO ENORME sobre as pedras!'],
  de: ['So spielt man RAPID RAFTERS', 'Links und rechts paddeln (das Floß ist schwer: der Fluss schiebt es mit)', '↑ vorwärts paddeln · ↓ bremsen (im Kehrwasser stehen bleiben)', 'Paddelschlag: Krokodile und Piranhas hauen, Fässer zerschlagen, Kokosnüsse zurückschlagen', 'Sprung: über flache Felsen und Treibholz. Am Rand eines Wasserfalls springen = großer Sprung', 'PADDEL', 'SPRUNG', 'Wähle TRAINING bei der Modusauswahl und lerne beim Spielen.',
    'Mit ← → um die Felsen zum Tor paddeln. Das Floß ist schwer: früh lenken!', 'Helles Wasser ist schnell. Direkt hinter einem großen Felsen steht es: ↓ halten und Münzen holen', '{F} schlägt mit dem Paddel. Zerschlag die Fässer und hau die Krokodile, wenn ihre Augen aufgehen!', '{J} springt über flache Felsen und das Treibholz. Hohe Felsen mit weißer Spitze nicht', 'Die Stämme sind dein Leben. Treibende Stämme machen das Floß breiter: bring es auf fünf!', 'Kurz vor der Kante des Wasserfalls {J}: ein GROSSER SPRUNG über die Felsen!'],
  ru: ['Как играть в RAPID RAFTERS', 'Грести влево и вправо (плот тяжёлый: течение несёт его на ходу)', '↑ грести вперёд · ↓ тормозить (в улове за камнем можно встать)', 'Удар веслом: бить крокодилов и пираний, разбивать бочки, отбивать кокосы', 'Прыжок: через низкие камни и завалы. Прыжок у края водопада — большой прыжок', 'ВЕСЛО', 'ПРЫЖОК', 'Выберите TRAINING в меню режимов, чтобы учиться играя.',
    'Греби ← → между камнями к воротам. Плот тяжёлый: поворачивай заранее!', 'Светлая вода быстрая. Сразу за большим камнем она стоит: держи ↓ и собери монеты', '{F} — удар веслом. Разбей бочки и бей крокодилов, когда у них откроются глаза!', '{J} — прыжок через низкие камни и завал. Высокие камни с белой верхушкой не перепрыгнуть', 'Брёвна — твоя жизнь. Подбирай плавающие, чтобы плот стал шире: собери пять!', 'Прыгай {J} прямо перед краем водопада: БОЛЬШОЙ ПРЫЖОК через камни внизу!'],
  tr: ['RAPID RAFTERS nasıl oynanır', 'Sola ve sağa kürek çek (sal ağırdır: akıntı onu iterken yavaşça gider)', '↑ ileri kürek · ↓ geri tut (durgun suda durabilirsin)', 'Kürek darbesi: timsah ve pirana vur, varil kır, hindistan cevizlerini geri vur', 'Zıpla: alçak kayaların ve kütüklerin üstünden. Şelale kenarında zıpla: büyük atlayış', 'KÜREK', 'ZIPLA', 'Oynayarak öğrenmek için mod seçiminde TRAINING’i seç.',
    '← → ile kayalardan kaçarak kapıya kürek çek. Sal ağır: erken dön!', 'Açık renkli su hızlıdır. Büyük bir kayanın hemen arkasında durgun: ↓ tut ve paraları al', '{F} ile kürek salla. Varilleri kır, gözleri açılan timsahlara vur!', '{J} ile alçak kayaların ve kütük setinin üstünden atla. Beyaz tepeli yüksek kayalar aşılmaz', 'Kütükler canındır. Yüzen kütükleri alıp salı genişlet: beşe çıkar!', 'Şelalenin kenarından hemen önce {J}: kayaların üstünden BÜYÜK ATLAYIŞ!'],
  id: ['Cara bermain RAPID RAFTERS', 'Dayung ke kiri dan kanan (rakitnya berat: arus mendorongnya sambil jalan)', '↑ dayung maju · ↓ tahan (di air tenang bisa berhenti)', 'Ayunkan dayung: pukul buaya dan piranha, pecahkan tong, pukul balik kelapa', 'Lompat: lewati batu rendah dan tumpukan kayu. Lompat di bibir air terjun untuk lompatan besar', 'DAYUNG', 'LOMPAT', 'Pilih TRAINING di pemilihan mode untuk belajar sambil bermain.',
    'Dayung dengan ← → menghindari batu sampai gerbang. Rakitnya berat: belok lebih awal!', 'Air terang itu deras. Tepat di belakang batu besar airnya tenang: tahan ↓ dan ambil koinnya', '{F} mengayunkan dayung. Pecahkan tong dan pukul buaya saat matanya terbuka!', '{J} melompati batu rendah dan tumpukan kayu. Batu tinggi berpuncak putih tak bisa dilompati', 'Kayu adalah nyawamu. Ambil kayu yang mengapung untuk melebarkan rakit: jadikan lima!', 'Lompat dengan {J} tepat sebelum bibir air terjun: LOMPATAN BESAR melewati batu di bawah!'],
  hi: ['RAPID RAFTERS कैसे खेलें', 'बाएँ-दाएँ चप्पू चलाएँ (बेड़ा भारी है: बहाव उसे धकेलता रहता है)', '↑ आगे चप्पू · ↓ पीछे रोकें (ठहरे पानी में रुक सकते हैं)', 'चप्पू घुमाएँ: मगरमच्छ और पिरान्हा को मारें, पीपे तोड़ें, नारियल वापस मारें', 'कूद: नीची चट्टानों और लकड़ी के ढेर के ऊपर से। झरने के किनारे कूदें तो बड़ी छलाँग', 'चप्पू', 'कूद', 'खेलते-खेलते सीखने के लिए मोड चयन में TRAINING चुनें।',
    '← → से चप्पू चलाकर चट्टानों से बचते हुए गेट तक जाएँ। बेड़ा भारी है: जल्दी मुड़ें!', 'चमकीला पानी तेज़ है। बड़ी चट्टान के ठीक पीछे पानी ठहरा है: ↓ दबाकर सिक्के लें', '{F} से चप्पू घुमाएँ। पीपे तोड़ें और आँखें खुलते ही मगरमच्छों को मारें!', '{J} से नीची चट्टानों और लकड़ी के ढेर के ऊपर से कूदें। सफ़ेद चोटी वाली ऊँची चट्टानें नहीं लाँघ सकते', 'लकड़ियाँ ही आपकी जान हैं। तैरती लकड़ियाँ उठाकर बेड़ा चौड़ा करें: पाँच तक पहुँचें!', 'झरने के किनारे से ठीक पहले {J}: नीचे की चट्टानों के ऊपर से बड़ी छलाँग!'],
  ar: ['طريقة لعب RAPID RAFTERS', 'جدّف يمينًا ويسارًا (الطوف ثقيل: التيار يدفعه وأنت تتحرك)', '↑ جدّف للأمام · ↓ أبطئ (في المياه الراكدة تستطيع التوقف)', 'ضربة المجداف: اضرب التماسيح والبيرانا، اكسر البراميل، ارُدَّ جوز الهند', 'القفز: فوق الصخور المنخفضة وأكوام الجذوع. اقفز عند حافة الشلال لقفزة كبيرة', 'مجداف', 'قفز', 'اختر TRAINING من قائمة الأوضاع لتتعلّم وأنت تلعب.',
    'جدّف بـ ← → متجنّبًا الصخور حتى البوابة. الطوف ثقيل: انعطف مبكرًا!', 'الماء الفاتح سريع. خلف الصخرة الكبيرة مباشرة يكون ساكنًا: اضغط ↓ هناك وخذ العملات', '{F} يلوّح بالمجداف. اكسر البراميل واضرب التماسيح حين تنفتح عيونها!', '{J} يقفز فوق الصخور المنخفضة وكومة الجذوع. الصخور العالية ذات القمم البيضاء لا تُقفز', 'الجذوع هي حياتك. التقط الجذوع الطافية لتوسيع الطوف: اجعلها خمسة!', 'اقفز بـ {J} قبل حافة الشلال مباشرة: قفزة كبيرة فوق الصخور في الأسفل!'],
};
const out = {};
for (const l in W) { out[l] = {}; K.forEach((k, i) => { out[l][k] = W[l][i]; }); }
// the flood clock and the logs (こあ2 2026-12-13): one more line for the ? panel
const MORE = {
  ja: '急げ：鉄砲水が迫っている。村の鐘をくぐると時間がのびる。丸太が多いほど速いが、当たると折れる',
  en: 'Hurry: a flood is coming down behind you. Pass under each village bell for more time. More logs = a faster raft, but a hit snaps one',
  zh: '快：洪水正从后面涌来。从村子的警钟下穿过可以增加时间。木头越多越快，但撞上会折断',
  'zh-TW': '快：洪水正從後面湧來。從村子的警鐘下穿過可以增加時間。木頭越多越快，但撞上會折斷',
  ko: '서둘러: 뒤에서 홍수가 밀려온다. 마을의 종 아래를 지나면 시간이 늘어난다. 통나무가 많을수록 빠르지만, 부딪히면 부러진다',
  es: 'Rápido: una riada baja detrás de ti. Pasa bajo la campana de cada aldea para ganar tiempo. Más troncos = más velocidad, pero un golpe parte uno',
  fr: 'Vite : une crue dévale derrière vous. Passez sous la cloche de chaque village pour gagner du temps. Plus de rondins = plus vite, mais un choc en brise un',
  pt: 'Rápido: uma enchente vem descendo atrás de você. Passe sob o sino de cada vila para ganhar tempo. Mais troncos = mais rápido, mas uma batida quebra um',
  de: 'Schnell: Hinter dir rollt eine Flutwelle heran. Unter jeder Dorfglocke hindurch gibt es mehr Zeit. Mehr Stämme = schnelleres Floß, aber ein Treffer bricht einen',
  ru: 'Скорее: сзади идёт паводок. Пройди под колоколом каждой деревни — получишь время. Больше брёвен — быстрее плот, но удар ломает бревно',
  tr: 'Acele et: arkadan sel geliyor. Her köyün çanının altından geç, süre kazan. Daha çok kütük = daha hızlı sal, ama bir çarpma birini kırar',
  id: 'Cepat: banjir datang dari belakang. Lewati lonceng tiap desa untuk tambahan waktu. Makin banyak kayu makin cepat, tapi tabrakan mematahkan satu',
  hi: 'जल्दी: पीछे से बाढ़ आ रही है। हर गाँव की घंटी के नीचे से गुज़रें, समय बढ़ेगा। ज़्यादा लट्ठे = तेज़ बेड़ा, पर टक्कर से एक टूट जाता है',
  ar: 'أسرع: فيضان يندفع خلفك. مرّ تحت جرس كل قرية لتكسب وقتًا. جذوع أكثر = طوف أسرع، لكن الاصطدام يكسر جذعًا',
};
const T7 = {
  ja: '上の TIME が0になる前に村の鐘を2つくぐろう。鐘をくぐるたび時間がのびる',
  en: 'Pass under both village bells before the TIME at the top runs out. Each bell wins more time',
  zh: '在上方的 TIME 归零前，从两个村子的警钟下穿过。每过一个钟就增加时间',
  'zh-TW': '在上方的 TIME 歸零前，從兩個村子的警鐘下穿過。每過一個鐘就增加時間',
  ko: '위의 TIME이 0이 되기 전에 마을 종 두 개 아래를 지나자. 종을 지날 때마다 시간이 늘어난다',
  es: 'Pasa bajo las dos campanas antes de que el TIME de arriba llegue a cero. Cada campana da más tiempo',
  fr: 'Passe sous les deux cloches avant que le TIME en haut n’arrive à zéro. Chaque cloche donne du temps',
  pt: 'Passe sob os dois sinos antes que o TIME no alto chegue a zero. Cada sino dá mais tempo',
  de: 'Fahr unter beiden Dorfglocken durch, bevor TIME oben abläuft. Jede Glocke gibt mehr Zeit',
  ru: 'Пройди под двумя колоколами, пока TIME наверху не дошёл до нуля. Каждый колокол даёт время',
  tr: 'Üstteki TIME bitmeden iki köy çanının altından geç. Her çan süre kazandırır',
  id: 'Lewati dua lonceng desa sebelum TIME di atas habis. Tiap lonceng menambah waktu',
  hi: 'ऊपर का TIME खत्म होने से पहले दोनों गाँव की घंटियों के नीचे से गुज़रो। हर घंटी से समय बढ़ता है',
  ar: 'مرّ تحت جرسي القريتين قبل أن ينتهي TIME في الأعلى. كل جرس يمنحك وقتًا',
};
for (const l in out) out[l].rkTime = MORE[l] || MORE.en;
for (const l in out) out[l].tt7 = T7[l] || T7.en;
window.RapidI18n = out;
})();
