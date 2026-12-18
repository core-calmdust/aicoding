/* HOOK & LADDER — the cabinet's printed parts: the marquee, the two instruction cards beside the (portrait) screen, the
   side art and the control panel overlay. Illustrated (art.js), set in print fonts, in the player's language. app.js
   hands these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language
   changes. claude/bitbox-hook-spec.md §11. */
(function () {
'use strict';
const A = window.HOOK_ART;
/* ---------------- words (14 languages) ---------------- */
const TX = {
  ja: { tag: '伸ばせ、はしご！ 全員救出せよ！', how: 'あそびかた', s1: 'はしごを伸ばして\n燃えるビルを\n屋上までのぼれ！', s2: '窓の前でバケットを\n止めると\n人が乗りうつる', s3: '飛び降りた人は\nバケットで受け止めろ！', s4: '水がなくなったら\n赤い送水口に\nフックをかけて補給', ctl: 'そうさ', up: 'はしごの伸び縮み', sw: '左右にふる', sp: '倒した向きに放水', lv: '左レバー', rv: '右レバー', hk: 'フック', aim: 'はしごを動かしながら、右レバーで好きな向きに放水できる', heat: '炎に近づきすぎると HEAT がたまる！', cast: 'キャラクター', ruby: '新人消防士 ルビー', rubyL: 'はしご車ラダー9の\nバケットに乗る新人', chief: '隊長', chiefQ: '一人残らず連れて帰れ、新人！', foes: '火つけ役', bug: 'ファイアバグ', bugL: '窓に火をつける前に水で消せ！', beast: 'ブレイズ・ビースト', beastL: '火の玉は水で消せる', inferno: 'インフェルノ', infL: '塔に巻きつく炎の大蛇', match: '放火魔 マッチスティック', matchQ: 'マッチ1本で十分さ…', sc: '得点表', saved: '救出', catch: 'ナイスキャッチ', out: '消火', bust: 'ファイアバグ退治', strike: '3人助けられないと1ミス', ext: '100000・300000・500000点で1UP', play: '1プレイ' },
  en: { tag: 'Raise the ladder. Save them all!', how: 'HOW TO PLAY', s1: 'Extend the ladder up the burning tower and reach the roof!', s2: 'Stop the bucket at a window and people climb aboard.', s3: 'Catch anyone who jumps in the bucket!', s4: 'Out of water? Hook onto a red standpipe to refill.', ctl: 'CONTROLS', up: 'Extend / retract', sw: 'Swing', sp: 'Spray where you push', lv: 'LEFT LEVER', rv: 'RIGHT LEVER', hk: 'Hook', aim: 'Spray any way with the right lever while the left one keeps the ladder moving', heat: 'Get too close to the flames and the HEAT gauge fills!', cast: 'CHARACTERS', ruby: 'Ruby, the rookie', rubyL: 'Rides the bucket of the ladder truck LADDER 9', chief: 'The Chief', chiefQ: 'Bring every one of them home, rookie!', foes: 'FIRE STARTERS', bug: 'Firebug', bugL: 'Hose it down before it lights a window!', beast: 'Blaze Beast', beastL: 'Its fireballs go out with water', inferno: 'Inferno', infL: 'A serpent of fire coiled round the spire', match: 'Matchstick the arsonist', matchQ: 'One little match is all it takes...', sc: 'SCORE', saved: 'Rescue', catch: 'Nice catch', out: 'Fire out', bust: 'Firebug busted', strike: 'Lose 3 people and it is a miss', ext: 'Extra life at 100000, 300000 and 500000', play: '1 PLAY' },
  zh: { tag: '伸出云梯，救出所有人！', how: '玩法', s1: '伸长云梯，沿着燃烧的大楼一路爬到楼顶！', s2: '让吊篮停在窗前，被困的人就会登上来', s3: '有人跳下来就用吊篮接住！', s4: '水用完了？把钩子挂上红色消防立管来补水', ctl: '操作', up: '伸缩云梯', sw: '左右摆动', sp: '向推的方向喷水', lv: '左摇杆', rv: '右摇杆', hk: '挂钩', aim: '左摇杆移动云梯的同时，用右摇杆向任意方向喷水', heat: '离火焰太近，HEAT 就会升高！', cast: '角色', ruby: '新人消防员 露比', rubyL: '乘坐云梯车"9号云梯"吊篮的新人', chief: '队长', chiefQ: '一个不落地把他们带回来，新人！', foes: '纵火者', bug: '火虫', bugL: '在它点燃窗户之前用水浇灭！', beast: '烈焰巨兽', beastL: '它的火球可以用水浇灭', inferno: '炼狱炎蛇', infL: '盘绕在高塔上的火焰巨蛇', match: '纵火魔 火柴人', matchQ: '一根火柴就足够了……', sc: '得分表', saved: '救出', catch: '漂亮接住', out: '灭火', bust: '击退火虫', strike: '没能救下3个人就算失误1次', ext: '100000、300000、500000分奖命', play: '1局' },
  'zh-TW': { tag: '伸出雲梯，救出所有人！', how: '玩法', s1: '伸長雲梯，沿著燃燒的大樓一路爬到樓頂！', s2: '讓吊籃停在窗前，受困的人就會登上來', s3: '有人跳下來就用吊籃接住！', s4: '水用完了？把鉤子掛上紅色消防立管來補水', ctl: '操作', up: '伸縮雲梯', sw: '左右擺動', sp: '向推的方向噴水', lv: '左搖桿', rv: '右搖桿', hk: '掛鉤', aim: '左搖桿移動雲梯的同時，用右搖桿向任意方向噴水', heat: '離火焰太近，HEAT 就會升高！', cast: '角色', ruby: '新人消防員 露比', rubyL: '搭乘雲梯車「9號雲梯」吊籃的新人', chief: '隊長', chiefQ: '一個不漏地把他們帶回來，新人！', foes: '縱火者', bug: '火蟲', bugL: '在牠點燃窗戶之前用水澆熄！', beast: '烈焰巨獸', beastL: '牠的火球可以用水澆熄', inferno: '煉獄炎蛇', infL: '盤繞在高塔上的火焰巨蛇', match: '縱火魔 火柴人', matchQ: '一根火柴就夠了……', sc: '得分表', saved: '救出', catch: '漂亮接住', out: '滅火', bust: '擊退火蟲', strike: '沒能救下3個人就算失誤1次', ext: '100000、300000、500000分獎命', play: '1局' },
  ko: { tag: '사다리를 올려라, 모두 구하라!', how: '플레이 방법', s1: '사다리를 늘려 불타는 빌딩을 옥상까지 올라가라!', s2: '창문 앞에서 바스켓을 멈추면 사람이 올라탄다', s3: '뛰어내리는 사람은 바스켓으로 받아라!', s4: '물이 떨어지면 빨간 송수구에 훅을 걸어 보충', ctl: '조작', up: '사다리 늘이기·줄이기', sw: '좌우로 흔들기', sp: '민 방향으로 방수', lv: '왼쪽 레버', rv: '오른쪽 레버', hk: '훅', aim: '왼쪽 레버로 사다리를 움직이면서 오른쪽 레버로 원하는 방향에 방수', heat: '불길에 너무 다가가면 HEAT가 찬다!', cast: '캐릭터', ruby: '신입 소방관 루비', rubyL: '사다리차 래더 9의 바스켓에 타는 신입', chief: '대장', chiefQ: '한 명도 빠짐없이 데려와라, 신입!', foes: '불씨꾼들', bug: '파이어버그', bugL: '창문에 불을 붙이기 전에 물로 꺼라!', beast: '블레이즈 비스트', beastL: '불덩이는 물로 끌 수 있다', inferno: '인페르노', infL: '탑을 휘감은 불의 대뱀', match: '방화마 매치스틱', matchQ: '성냥 한 개비면 충분하지…', sc: '점수표', saved: '구조', catch: '나이스 캐치', out: '진화', bust: '파이어버그 퇴치', strike: '3명을 놓치면 1미스', ext: '100000・300000・500000점에 1UP', play: '1플레이' },
  es: { tag: '¡Sube la escalera y sálvalos a todos!', how: 'CÓMO JUGAR', s1: '¡Extiende la escalera por la torre en llamas hasta la azotea!', s2: 'Para la cesta ante una ventana y la gente subirá.', s3: '¡Atrapa en la cesta a quien salte!', s4: '¿Sin agua? Engancha una toma roja para recargar.', ctl: 'CONTROLES', up: 'Extender / recoger', sw: 'Balancear', sp: 'Agua hacia donde empujes', lv: 'PALANCA IZQ.', rv: 'PALANCA DER.', hk: 'Gancho', aim: 'Echa agua en cualquier dirección con la palanca derecha mientras la izquierda mueve la escalera', heat: '¡Si te acercas mucho a las llamas, sube el HEAT!', cast: 'PERSONAJES', ruby: 'Ruby, la novata', rubyL: 'Va en la cesta del camión escalera LADDER 9', chief: 'El Jefe', chiefQ: '¡Tráelos a todos de vuelta, novata!', foes: 'INCENDIARIOS', bug: 'Firebug', bugL: '¡Apágalo antes de que prenda una ventana!', beast: 'Blaze Beast', beastL: 'Sus bolas de fuego se apagan con agua', inferno: 'Inferno', infL: 'Una serpiente de fuego enroscada en la torre', match: 'Matchstick, el pirómano', matchQ: 'Basta una cerillita...', sc: 'PUNTOS', saved: 'Rescate', catch: 'Buena atrapada', out: 'Fuego apagado', bust: 'Firebug apagado', strike: 'Si pierdes a 3 personas, pierdes una vida', ext: 'Vida extra a 100000, 300000 y 500000', play: '1 PARTIDA' },
  fr: { tag: 'Lève l’échelle, sauve-les tous !', how: 'COMMENT JOUER', s1: 'Déploie l’échelle le long de la tour en feu jusqu’au toit !', s2: 'Arrête la nacelle devant une fenêtre : les gens montent à bord.', s3: 'Rattrape dans la nacelle ceux qui sautent !', s4: 'Plus d’eau ? Accroche-toi à une colonne rouge pour refaire le plein.', ctl: 'COMMANDES', up: 'Déployer / replier', sw: 'Balancer', sp: 'Arrose dans le sens poussé', lv: 'LEVIER GAUCHE', rv: 'LEVIER DROIT', hk: 'Crochet', aim: 'Arrose dans tous les sens avec le levier droit pendant que le gauche déplace l’échelle', heat: 'Trop près des flammes, la jauge HEAT monte !', cast: 'PERSONNAGES', ruby: 'Ruby, la recrue', rubyL: 'Dans la nacelle de la grande échelle LADDER 9', chief: 'Le Capitaine', chiefQ: 'Ramène-les tous, la recrue !', foes: 'LES INCENDIAIRES', bug: 'Firebug', bugL: 'Arrose-le avant qu’il n’allume une fenêtre !', beast: 'Blaze Beast', beastL: 'Ses boules de feu s’éteignent à l’eau', inferno: 'Inferno', infL: 'Un serpent de feu enroulé autour de la flèche', match: 'Matchstick, le pyromane', matchQ: 'Une seule allumette suffit...', sc: 'POINTS', saved: 'Sauvetage', catch: 'Bien rattrapé', out: 'Feu éteint', bust: 'Firebug arrosé', strike: '3 personnes perdues : une vie en moins', ext: 'Vie en plus à 100000, 300000 et 500000', play: '1 PARTIE' },
  pt: { tag: 'Erga a escada e salve todo mundo!', how: 'COMO JOGAR', s1: 'Estique a escada pela torre em chamas até o terraço!', s2: 'Pare o cesto diante de uma janela e as pessoas embarcam.', s3: 'Pegue no cesto quem pular!', s4: 'Sem água? Engate o gancho num registro vermelho para encher.', ctl: 'CONTROLES', up: 'Estender / recolher', sw: 'Balançar', sp: 'Água para onde empurrar', lv: 'ALAVANCA ESQ.', rv: 'ALAVANCA DIR.', hk: 'Gancho', aim: 'Jogue água em qualquer direção com a alavanca direita enquanto a esquerda move a escada', heat: 'Perto demais das chamas, o HEAT sobe!', cast: 'PERSONAGENS', ruby: 'Ruby, a novata', rubyL: 'Vai no cesto do caminhão-escada LADDER 9', chief: 'O Comandante', chiefQ: 'Traga todos de volta, novata!', foes: 'INCENDIÁRIOS', bug: 'Firebug', bugL: 'Apague antes que acenda uma janela!', beast: 'Blaze Beast', beastL: 'Suas bolas de fogo se apagam com água', inferno: 'Inferno', infL: 'Uma serpente de fogo enrolada na torre', match: 'Matchstick, o incendiário', matchQ: 'Basta um palitinho de fósforo...', sc: 'PONTOS', saved: 'Resgate', catch: 'Boa pegada', out: 'Fogo apagado', bust: 'Firebug apagado', strike: 'Perder 3 pessoas custa uma vida', ext: 'Vida extra em 100000, 300000 e 500000', play: '1 JOGO' },
  de: { tag: 'Leiter hoch – rette sie alle!', how: 'SPIELANLEITUNG', s1: 'Fahr die Leiter am brennenden Hochhaus aus – bis aufs Dach!', s2: 'Halt den Korb vor einem Fenster an, dann steigen die Leute ein.', s3: 'Wer springt, den fängst du mit dem Korb!', s4: 'Kein Wasser mehr? Hak dich an einem roten Steigrohr ein und tank auf.', ctl: 'STEUERUNG', up: 'Aus- / einfahren', sw: 'Schwenken', sp: 'Wasser in Drückrichtung', lv: 'LINKER HEBEL', rv: 'RECHTER HEBEL', hk: 'Haken', aim: 'Mit dem rechten Hebel in jede Richtung spritzen, während der linke die Leiter bewegt', heat: 'Zu nah an den Flammen steigt die HEAT-Anzeige!', cast: 'FIGUREN', ruby: 'Ruby, die Neue', rubyL: 'Fährt im Korb der Drehleiter LADDER 9', chief: 'Der Chef', chiefQ: 'Bring sie alle heim, Neue!', foes: 'FEUERTEUFEL', bug: 'Firebug', bugL: 'Spritz ihn nass, bevor er ein Fenster ansteckt!', beast: 'Blaze Beast', beastL: 'Seine Feuerbälle lassen sich löschen', inferno: 'Inferno', infL: 'Eine Feuerschlange um die Turmspitze', match: 'Matchstick, der Brandstifter', matchQ: 'Ein Streichholz genügt...', sc: 'PUNKTE', saved: 'Rettung', catch: 'Guter Fang', out: 'Feuer aus', bust: 'Firebug gelöscht', strike: '3 Leute verloren = 1 Leben weg', ext: 'Extraleben bei 100000, 300000 und 500000', play: '1 SPIEL' },
  ru: { tag: 'Поднимай лестницу — спаси всех!', how: 'КАК ИГРАТЬ', s1: 'Выдвигай лестницу вдоль горящей башни до самой крыши!', s2: 'Останови люльку у окна — и люди заберутся в неё.', s3: 'Лови в люльку тех, кто прыгает!', s4: 'Кончилась вода? Зацепись за красный стояк и наполни бак.', ctl: 'УПРАВЛЕНИЕ', up: 'Выдвинуть / убрать', sw: 'Качнуть', sp: 'Вода туда, куда толкнёшь', lv: 'ЛЕВЫЙ РЫЧАГ', rv: 'ПРАВЫЙ РЫЧАГ', hk: 'Крюк', aim: 'Правым рычагом лей воду в любую сторону, пока левый двигает лестницу', heat: 'Слишком близко к огню — растёт HEAT!', cast: 'ПЕРСОНАЖИ', ruby: 'Руби, новичок', rubyL: 'Едет в люльке автолестницы LADDER 9', chief: 'Командир', chiefQ: 'Верни всех до одного, новичок!', foes: 'ПОДЖИГАТЕЛИ', bug: 'Огнежук', bugL: 'Залей его, пока он не поджёг окно!', beast: 'Блейз-Бист', beastL: 'Его огненные шары гасит вода', inferno: 'Инферно', infL: 'Огненный змей, обвивший шпиль', match: 'Поджигатель Спичкин', matchQ: 'Хватит одной спички...', sc: 'ОЧКИ', saved: 'Спасение', catch: 'Отличный улов', out: 'Огонь потушен', bust: 'Огнежук потушен', strike: 'Не спас 3 человек — минус жизнь', ext: 'Жизнь за 100000, 300000 и 500000', play: '1 ИГРА' },
  tr: { tag: 'Merdiveni kaldır, herkesi kurtar!', how: 'NASIL OYNANIR', s1: 'Merdiveni yanan kule boyunca uzat, çatıya ulaş!', s2: 'Sepeti bir pencerenin önünde durdur, insanlar biner.', s3: 'Atlayanları sepetle yakala!', s4: 'Su bitti mi? Kırmızı yangın vanasına kanca at ve doldur.', ctl: 'KONTROLLER', up: 'Uzat / kısalt', sw: 'Salla', sp: 'İttiğin yöne su', lv: 'SOL KOL', rv: 'SAĞ KOL', hk: 'Kanca', aim: 'Sol kol merdiveni hareket ettirirken sağ kolla istediğin yöne su sık', heat: 'Alevlere fazla yaklaşırsan HEAT dolar!', cast: 'KARAKTERLER', ruby: 'Çaylak Ruby', rubyL: 'LADDER 9 merdivenli aracın sepetinde', chief: 'Amir', chiefQ: 'Hepsini geri getir, çaylak!', foes: 'KUNDAKÇILAR', bug: 'Ateş Böceği', bugL: 'Bir pencereyi tutuşturmadan önce söndür!', beast: 'Blaze Beast', beastL: 'Ateş topları suyla söner', inferno: 'Inferno', infL: 'Kuleye dolanmış ateşten yılan', match: 'Kundakçı Matchstick', matchQ: 'Tek bir kibrit yeter...', sc: 'PUANLAR', saved: 'Kurtarma', catch: 'Güzel yakalayış', out: 'Söndürme', bust: 'Ateş Böceği söndü', strike: '3 kişiyi kaybedersen bir can gider', ext: '100000, 300000 ve 500000’de ekstra can', play: '1 OYUN' },
  id: { tag: 'Naikkan tangga, selamatkan semuanya!', how: 'CARA MAIN', s1: 'Panjangkan tangga menyusuri menara yang terbakar sampai ke atap!', s2: 'Hentikan keranjang di depan jendela, orang akan naik.', s3: 'Tangkap yang melompat dengan keranjang!', s4: 'Air habis? Kaitkan ke pipa tegak merah untuk mengisi.', ctl: 'KONTROL', up: 'Panjangkan / pendekkan', sw: 'Ayun', sp: 'Semprot ke arah dorongan', lv: 'TUAS KIRI', rv: 'TUAS KANAN', hk: 'Kait', aim: 'Semprot ke segala arah dengan tuas kanan sambil tuas kiri menggerakkan tangga', heat: 'Terlalu dekat api, HEAT naik!', cast: 'KARAKTER', ruby: 'Ruby si pemula', rubyL: 'Naik keranjang truk tangga LADDER 9', chief: 'Komandan', chiefQ: 'Bawa pulang mereka semua, pemula!', foes: 'PARA PEMBAKAR', bug: 'Firebug', bugL: 'Padamkan sebelum ia membakar jendela!', beast: 'Blaze Beast', beastL: 'Bola apinya bisa dipadamkan air', inferno: 'Inferno', infL: 'Ular api yang melilit menara', match: 'Matchstick si pembakar', matchQ: 'Cukup satu batang korek...', sc: 'SKOR', saved: 'Penyelamatan', catch: 'Tangkapan bagus', out: 'Api padam', bust: 'Firebug padam', strike: 'Kehilangan 3 orang = 1 nyawa', ext: 'Nyawa ekstra di 100000, 300000 dan 500000', play: '1 MAIN' },
  hi: { tag: 'सीढ़ी उठाओ, सबको बचाओ!', how: 'कैसे खेलें', s1: 'जलती इमारत पर सीढ़ी बढ़ाते हुए छत तक पहुँचो!', s2: 'टोकरी को खिड़की के सामने रोको, लोग उसमें चढ़ जाएँगे।', s3: 'जो कूदे उसे टोकरी में पकड़ो!', s4: 'पानी ख़त्म? लाल स्टैंडपाइप में हुक लगाकर भरो।', ctl: 'नियंत्रण', up: 'सीढ़ी बढ़ाओ / घटाओ', sw: 'झुलाओ', sp: 'जिधर धकेलो उधर पानी', lv: 'बायाँ लीवर', rv: 'दायाँ लीवर', hk: 'हुक', aim: 'बायाँ लीवर सीढ़ी चलाता रहे, दाएँ लीवर से किसी भी दिशा में पानी डालो', heat: 'आग के बहुत पास जाओगे तो HEAT बढ़ेगा!', cast: 'किरदार', ruby: 'नई फ़ायरफ़ाइटर रूबी', rubyL: 'सीढ़ी-ट्रक LADDER 9 की टोकरी में सवार', chief: 'चीफ़', chiefQ: 'हर एक को घर वापस लाओ, नौसिखिया!', foes: 'आग लगाने वाले', bug: 'फ़ायरबग', bugL: 'खिड़की जलाने से पहले उसे बुझाओ!', beast: 'ब्लेज़ बीस्ट', beastL: 'उसके आग के गोले पानी से बुझते हैं', inferno: 'इन्फ़र्नो', infL: 'मीनार से लिपटा आग का अजगर', match: 'आगज़नी करने वाला माचिसतीली', matchQ: 'बस एक तीली काफ़ी है...', sc: 'अंक', saved: 'बचाव', catch: 'शानदार कैच', out: 'आग बुझी', bust: 'फ़ायरबग बुझा', strike: '3 लोग न बचे तो एक जान गई', ext: '100000, 300000 और 500000 पर एक जान', play: '1 खेल' },
  ar: { tag: 'ارفع السلّم، وأنقذ الجميع!', how: 'طريقة اللعب', s1: 'مدّ السلّم على البرج المشتعل حتى تبلغ السطح!', s2: 'أوقف السلّة أمام نافذة فيصعد الناس إليها.', s3: 'التقط بالسلّة كل من يقفز!', s4: 'نفد الماء؟ علّق الخطّاف بأنبوب الإطفاء الأحمر لتملأ الخزان.', ctl: 'التحكم', up: 'مدّ السلّم / اطوِه', sw: 'تأرجح', sp: 'رشّ في اتجاه الدفع', lv: 'الذراع الأيسر', rv: 'الذراع الأيمن', hk: 'خطّاف', aim: 'رشّ الماء في أي اتجاه بالذراع الأيمن بينما يحرّك الأيسر السلم', heat: 'إن اقتربت كثيرًا من اللهب ارتفع HEAT!', cast: 'الشخصيات', ruby: 'روبي، الإطفائية المستجدّة', rubyL: 'تركب سلّة شاحنة السلّم LADDER 9', chief: 'القائد', chiefQ: 'أعِدهم جميعًا، أيتها المستجدّة!', foes: 'مُشعلو الحرائق', bug: 'حشرة النار', bugL: 'أطفئها قبل أن تُشعل نافذة!', beast: 'وحش اللهب', beastL: 'كرات ناره تنطفئ بالماء', inferno: 'الجحيم', infL: 'ثعبان من نار يلتفّ حول البرج', match: 'المُشعل ماتشستيك', matchQ: 'يكفي عود ثقاب واحد...', sc: 'النقاط', saved: 'إنقاذ', catch: 'التقاط رائع', out: 'إطفاء', bust: 'إطفاء حشرة النار', strike: 'خسارة 3 أشخاص تكلّفك حياة', ext: 'حياة عند 100000 و300000 و500000', play: 'لعبة واحدة' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … hook); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'HL Dela', " + SYS, FB = "'HL Round', " + SYS;
const FDL = "'HL Dela', sans-serif";   // the logo and numbers: always the print face (Latin)
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['HL Dela', 'cabfont-dela.woff2', '400'], ['HL Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=1)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = { rubyS: A.ruby('spray'), rubyW: A.ruby('wave'), rubyH: A.ruby('hook'), chief: A.chief(), res0: A.resident(0), res1: A.resident(1), res2: A.resident(2), bug: A.firebug(), beast: A.beast(), inferno: A.inferno(), match: A.matchstick(), truck: A.truck(), truckN: A.truck(false), badge: A.badge(), hydrant: A.hydrant(), nozzle: A.nozzle(), flame: A.flame(), lever: A.lever('#f7f4ea', '#b9b29a'), lever2: A.lever('#ffd95a', '#c08a10'), btnA: A.button('#4ad0ff', '#1a8ab8'), btnB: A.button('#ffd23f', '#c99a00') };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#1e1220', RED = '#e8241e', GOLD = '#ffc22e', CREAM = '#fff6e6';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to maxW; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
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
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー…]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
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
// a flame drawn on the canvas (base at x, y)
function flameC(g, x, y, w, h, lean = 0, a = 1) {
  g.save(); g.globalAlpha = a;
  [[1, '#c81e3a'], [0.74, '#ff7a1a'], [0.48, '#ffd23f'], [0.22, '#fff6c0']].forEach(([k, c]) => {
    const W = w * k, H = h * k, L = lean * k; g.beginPath(); g.moveTo(x - W / 2, y);
    g.bezierCurveTo(x - W * 0.7, y - H * 0.4, x - W * 0.1 + L * 0.4, y - H * 0.55, x + L * 0.6, y - H * 0.75);
    g.bezierCurveTo(x + L * 0.5 + W * 0.05, y - H * 0.85, x + L, y - H * 0.95, x + L, y - H);
    g.bezierCurveTo(x + W * 0.55 + L * 0.3, y - H * 0.7, x + W * 0.7, y - H * 0.35, x + W / 2, y); g.closePath(); g.fillStyle = c; g.fill();
  });
  g.restore();
}
// a night city: a gradient sky with a fire glow low down, two rows of towers with lit windows
function nightCity(g, x, y, w, h, seed, glow = 1) {
  const K = window.BBArt;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#0c0a24'); gr.addColorStop(0.55, '#2a1440'); gr.addColorStop(0.85, '#6a1a30'); gr.addColorStop(1, '#c8361e'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (K) K.stars(g, x, y, w, h * 0.45, Math.round(w * h / 6000), seed, '#fff6e0');
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (const [col, lit, k] of [['#1a1030', 'rgba(255,200,120,.55)', 0.55], ['#0c0818', 'rgba(255,214,120,.85)', 0.35]]) {
    for (let bx = x - 20; bx < x + w;) {
      const bw = w * (0.06 + rnd() * 0.08), bh = h * (k * (0.5 + rnd() * 0.7)); g.fillStyle = col; g.fillRect(bx, y + h - bh, bw, bh);
      g.fillStyle = lit; for (let wy = y + h - bh + 8; wy < y + h - 6; wy += 12) for (let wx = bx + 5; wx < bx + bw - 6; wx += 10) if (rnd() < 0.18) g.fillRect(wx, wy, 5, 6);
      bx += bw + w * 0.01;
    }
  }
  if (glow && K) K.glow(g, x + w / 2, y + h, w * 0.7, 'rgba(255,110,40,.5)', glow);
}
function frame(g, w, h) {   // the printed gold-leaf border, double line, with corner rivets
  g.strokeStyle = GOLD; g.lineWidth = 7; rr(g, 9, 9, w - 18, h - 18, 18); g.stroke();
  g.strokeStyle = 'rgba(255,194,46,.45)'; g.lineWidth = 2; rr(g, 19, 19, w - 38, h - 38, 12); g.stroke();
  for (const [x, y] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]) { g.fillStyle = '#e8e8f0'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#8a8ea0'; g.beginPath(); g.arc(x + 1.5, y + 1.5, 3, 0, 7); g.fill(); }
}
// an enamel heading plate: red, gold pinstripe, white lettering
function heading(g, s, x, y, w, col = RED) {
  const h = 60; g.fillStyle = col; rr(g, x, y, w, h, 10); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 3; rr(g, x + 6, y + 6, w - 12, h - 12, 6); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x + 8, y + 8, w - 16, h / 2 - 8, 4); g.fill();
  text(g, s, x + w / 2, y + h / 2 + 2, 36, { font: FD, weight: 400, color: '#fff', max: w - 36, stroke: 'rgba(0,0,0,.35)', sw: 6 });
  return h;
}
const num = (g, n, x, y, col = RED) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = CREAM; rr(g, x, y, w, h, 14); g.fill(); g.restore();
  g.strokeStyle = '#ecd2b0'; g.lineWidth = 3; rr(g, x + 7, y + 7, w - 14, h - 14, 9); g.stroke();
}
// a paper panel sized to what is printed on it: draw the content on a sheet first, then the paper, then the sheet
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a ladder drawn on the canvas from (x0, y0) to (x1, y1), width wd
function ladderC(g, x0, y0, x1, y1, wd) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a); g.lineCap = 'round';
  for (const [c, lw] of [[INK, wd * 0.34], ['#c8ccdc', wd * 0.2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(0, -wd / 2); g.lineTo(L, -wd / 2); g.moveTo(0, wd / 2); g.lineTo(L, wd / 2); g.stroke(); }
  g.strokeStyle = '#8a8ea0'; g.lineWidth = wd * 0.14; for (let s = wd * 0.6; s < L; s += wd * 0.9) { g.beginPath(); g.moveTo(s, -wd / 2); g.lineTo(s, wd / 2); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = wd * 0.06; g.beginPath(); g.moveTo(0, -wd / 2 - wd * 0.05); g.lineTo(L, -wd / 2 - wd * 0.05); g.stroke();
  g.restore();
}
// a water jet: an arc of droplets and a white core, from (x0, y0) at angle a (radians, 0 = right), length L, droop
function jet(g, x0, y0, a, L, droop, wd) {
  g.save(); g.lineCap = 'round';
  const P = []; for (let i = 0; i <= 24; i++) { const t = i / 24; P.push([x0 + Math.cos(a) * L * t, y0 + Math.sin(a) * L * t + droop * t * t]); }
  const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  path(); g.strokeStyle = 'rgba(80,190,255,.45)'; g.lineWidth = wd * 1.6; g.stroke();
  path(); g.strokeStyle = '#7ee8ff'; g.lineWidth = wd; g.stroke();
  path(); g.strokeStyle = '#fff'; g.lineWidth = wd * 0.35; g.stroke();
  const [ex, ey] = P[P.length - 1]; let r = 7; for (let i = 0; i < 14; i++) { r = r * 16807 % 2147483647; const q = r / 2147483647; g.fillStyle = i % 2 ? '#fff' : '#7ee8ff'; g.beginPath(); g.arc(ex + (q - 0.5) * wd * 6, ey + ((q * 7) % 1 - 0.3) * wd * 5, wd * (0.18 + q * 0.25), 0, 7); g.fill(); }
  g.restore();
}

/* ---------------- the printed logo ----------------
   HOOK & LADDER in one line of chunky fire-engine letters (yellow → orange → red, an ink rim, a white rim, a gloss),
   the & in a gold-leaf badge between the words, and a ladder running under the whole name. sub: the line under it */
function logo(g, cx, cy, maxW, size, o = {}) {
  const words = ['HOOK', 'LADDER'];
  const lay = sz => { g.font = `400 ${sz}px ${FDL}`; const a = g.measureText(words[0]).width, b = g.measureText(words[1]).width, amp = sz * 0.78; return { a, b, amp, W: a + b + amp + sz * 0.3 }; };
  let sz = size, L = lay(sz); while (L.W > maxW && sz > 10) { sz -= 2; L = lay(sz); }
  g.save(); g.translate(cx, cy); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const x0 = -L.W / 2, xA = x0, xB = x0 + L.a + L.amp + sz * 0.3, ampX = x0 + L.a + sz * 0.15 + L.amp / 2;
  // the ladder under the name
  ladderC(g, x0 - sz * 0.1, sz * 0.56, -x0 + sz * 0.1, sz * 0.56, sz * 0.22);
  const each = f => { f(words[0], xA); f(words[1], xB); };
  g.font = `400 ${sz}px ${FDL}`;
  g.save(); g.translate(sz * 0.04, sz * 0.1); each((s, x) => { g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText(s, x, 0); g.fillStyle = INK; g.fillText(s, x, 0); }); g.restore();
  each((s, x) => { g.strokeStyle = INK; g.lineWidth = sz * 0.3; g.strokeText(s, x, 0); });
  each((s, x) => { g.strokeStyle = '#fff'; g.lineWidth = sz * 0.15; g.strokeText(s, x, 0); });
  const gr = g.createLinearGradient(0, -sz * 0.5, 0, sz * 0.5); [['#fff27a', 0], ['#ffc22e', 0.3], ['#ff7a1a', 0.62], ['#e8241e', 1]].forEach(([c, t]) => gr.addColorStop(t, c));
  g.fillStyle = gr; each((s, x) => g.fillText(s, x, 0));
  // gloss on the top half
  g.save(); g.beginPath(); g.rect(x0 - sz, -sz, L.W + sz * 2, sz * 0.42); g.clip(); g.globalAlpha = 0.35; g.fillStyle = '#fff'; each((s, x) => g.fillText(s, x, 0)); g.restore();
  // the & badge
  const br = L.amp * 0.55; g.save(); g.translate(ampX, -sz * 0.02); g.rotate(-0.12);
  g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? br * 0.86 : br; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
  g.fillStyle = INK; g.save(); g.translate(sz * 0.03, sz * 0.06); g.fill(); g.restore(); g.fillStyle = GOLD; g.fill(); g.lineWidth = sz * 0.06; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(0, 0, br * 0.66, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = sz * 0.04; g.stroke();
  g.font = `400 ${sz * 0.62}px ${FDL}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = sz * 0.08; g.strokeText('&', 0, sz * 0.03); g.fillText('&', 0, sz * 0.03);
  g.restore();
  if (o.sub) text(g, o.sub, 0, sz * 0.98, sz * 0.24, { font: FDL, weight: 400, color: GOLD, stroke: INK, sw: sz * 0.07, ls: sz * 0.05, max: L.W });
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightCity(g, 0, 0, w, h, 11, 0); g.fillStyle = 'rgba(8,6,20,.55)'; g.fillRect(0, 700, w, h - 700);
  frame(g, w, h);
  logo(g, w / 2, 86, iw - 20, 70, { sub: 'AERIAL RESCUE' });
  // the scene: the tower burning on the right, the ladder up to it, Ruby in the bucket spraying; someone waving at a window
  const tx = w - m - 150, ty = 170;
  g.fillStyle = '#3a1c18'; g.fillRect(tx, ty, 150, 440); g.fillStyle = '#5a2a20'; for (let y = ty + 6; y < ty + 440; y += 14) g.fillRect(tx, y, 150, 2);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const wx = tx + 20 + c * 66, wy = ty + 26 + r * 104; g.fillStyle = (r + c) % 3 ? '#ffb84a' : '#2a1a2a'; g.fillRect(wx, wy, 46, 64); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(wx, wy, 46, 64); if ((r + c) % 3 === 1) flameC(g, wx + 23, wy + 64, 44, 90, 6); }
  pic(g, 'res1', tx + 43, ty + 58 + 208, 84);
  ladderC(g, m + 70, 592, tx - 30, 296, 28);
  pic(g, 'truckN', m + 112, 600, 92);
  pic(g, 'rubyS', tx - 70, 286, 160, { shadow: 'rgba(0,0,0,.4)' });
  jet(g, tx - 8, 250, -0.5, 120, 60, 8);
  // the catch line on a ribbon
  let y = 636;
  g.fillStyle = RED; g.beginPath(); g.moveTo(m - 6, y); g.lineTo(w - m + 6, y); g.lineTo(w - m - 8, y + 34); g.lineTo(w - m + 6, y + 68); g.lineTo(m - 6, y + 68); g.lineTo(m + 8, y + 34); g.closePath(); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(m + 10, y + 8); g.lineTo(w - m - 10, y + 8); g.moveTo(m + 10, y + 60); g.lineTo(w - m - 10, y + 60); g.stroke();
  text(g, T('tag'), w / 2, y + 35, 30, { color: '#fff', max: iw - 50, stroke: '#6a0a0a', sw: 6 });
  // how to play: four numbered steps
  y = section(g, m, 712, iw, g => {
    y = 728; heading(g, T('how'), m + 18, y, iw - 36); y += 80;
    const step = (n, k, img, ih, extra) => {
      const th = para(g, T(k), m + 70, y, iw - 176, 25, { align: 'left', measure: true }), bh = Math.max(ih + 4, th + 4);
      num(g, n, m + 44, y + 17); para(g, T(k), m + 70, y, iw - 176, 25, { align: 'left' });
      pic(g, img, w - m - 58, y + bh / 2 - 2, ih); if (extra) extra(w - m - 58, y + bh / 2 - 2);
      y += bh + 12;
    };
    step(1, 's1', 'rubyH', 104); step(2, 's2', 'res0', 84);
    step(3, 's3', 'rubyW', 96, (x, yy) => text(g, 'NICE CATCH!', x, yy + 62, 17, { font: FDL, weight: 400, color: RED, max: 130 }));
    step(4, 's4', 'hydrant', 80);
    return y + 4;
  });
  // controls
  y += 20; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 18; heading(g, T('ctl'), m + 18, y, iw - 36, '#2a5ad8'); y += 112;
    // a twin-stick cabinet (こあ2 2026-12-18): the left lever moves the ladder, the right one sprays, B hooks
    const arrows = (cx, cy, rx, ry, c) => { g.fillStyle = c; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(cx + dx * rx, cy + dy * ry); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -12); g.lineTo(11, 6); g.lineTo(-11, 6); g.closePath(); g.fill(); g.restore(); } };
    const ring8 = (cx, cy, r, c) => { g.fillStyle = c; for (let i = 0; i < 8; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -r - 12); g.lineTo(8, -r); g.lineTo(-8, -r); g.closePath(); g.fill(); g.restore(); } };
    const lx = m + 92, rx = m + 262, bx = m + 400;
    pic(g, 'lever', lx, y + 72, 118); arrows(lx, y + 62, 64, 60, INK);
    pic(g, 'lever2', rx, y + 72, 118); ring8(rx, y + 62, 50, '#1a6aa8');
    pic(g, 'nozzle', rx + 56, y + 6, 30, { rot: -0.6 });
    text(g, T('lv'), lx, y - 30, 20, { color: INK, max: 160 }); text(g, T('rv'), rx, y - 30, 20, { color: '#1a6aa8', max: 160 });
    pic(g, 'btnB', bx, y + 56, 60); text(g, 'B', bx, y + 50, 28, { font: FDL, weight: 400, color: INK });
    para(g, T('sp'), rx, y + 132, 200, 20, { color: '#1a6aa8', lh: 1.1 }); para(g, T('hk'), bx, y + 92, 100, 20, { color: '#a87a00', lh: 1.1 });
    y += 196;
    text(g, '↑↓  ' + T('up'), m + 30, y, 25, { align: 'left', max: iw - 60 }); y += 36;
    text(g, '←→  ' + T('sw'), m + 30, y, 25, { align: 'left', max: iw - 60 }); y += 36;
    // tips
    const tip = (k, bg, col, icon) => {
      const th = para(g, T(k), 0, 0, iw - 150, 23, { measure: true }), nh = Math.max(84, th + 26);
      g.fillStyle = bg; rr(g, m + 18, y, iw - 36, nh, 14); g.fill();
      pic(g, icon, m + 70, y + nh / 2, icon === 'nozzle' ? 30 : 74, { rot: icon === 'nozzle' ? -0.5 : 0 });
      para(g, T(k), m + 124, y + nh / 2 - th / 2, iw - 150, 23, { align: 'left', color: col });
      y += nh + 12;
    };
    y -= 4; tip('aim', '#e0f4ff', '#1a5a88', 'nozzle'); tip('heat', '#ffe6dc', '#b8301a', 'flame');
    return y + 8;
  });
  // footer: the price plate
  y = Math.max(y + 16, h - 120); g.fillStyle = GOLD; rr(g, m + 30, y, iw - 60, 58, 29); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; rr(g, m + 36, y + 6, iw - 72, 46, 23); g.stroke();
  text(g, `${T('play')}  ¥100`, w / 2, y + 30, 32, { font: FD, weight: 400, color: INK, max: iw - 100 });
  text(g, '© 2026 CALMDUST', w / 2, y + 82, 18, { font: FDL, weight: 400, color: 'rgba(255,255,255,.6)' });
  if (y + 100 > h) console.warn('hook cab: the how-to card runs over', CAB.lang, Math.round(y + 100 - h));
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  nightCity(g, 0, 0, w, h, 29, 0.8); frame(g, w, h);
  text(g, T('cast'), w / 2, 84, 50, { font: FD, weight: 400, color: '#fff', stroke: RED, sw: 12, max: iw - 10 });
  // Ruby, big, with the chief behind her
  const K = window.BBArt; if (K) { K.rays(g, w / 2, 300, 18, 300, 'rgba(255,200,90,.12)'); K.glow(g, w / 2, 300, 220, 'rgba(255,150,60,.35)'); }
  pic(g, 'chief', w - m - 92, 300, 210, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'rubyW', w / 2 - 54, 296, 280, { shadow: 'rgba(0,0,0,.45)' });
  g.fillStyle = INK; rr(g, m + 10, 446, iw - 20, 60, 30); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; rr(g, m + 16, 452, iw - 32, 48, 24); g.stroke();
  text(g, T('ruby'), w / 2, 477, 30, { color: GOLD, max: iw - 70 });
  let y = 518 + para(g, T('rubyL'), w / 2, 518, iw - 30, 25, { color: '#fff0e0' }) + 10;
  // the chief's word, in a speech plate
  { const th = para(g, T('chiefQ'), 0, 0, iw - 136, 24, { measure: true }), bh = Math.max(70, th + 26);
    g.fillStyle = '#262650'; rr(g, m + 10, y, iw - 20, bh, 16); g.fill(); g.strokeStyle = '#e8e8f0'; g.lineWidth = 2; rr(g, m + 16, y + 6, iw - 32, bh - 12, 12); g.stroke();
    text(g, T('chief'), m + 62, y + bh / 2, 24, { color: '#ffd23f', max: 84 });
    para(g, T('chiefQ'), m + 112 + (iw - 136) / 2, y + bh / 2 - th / 2, iw - 136, 24, { color: '#fff' });
    y += bh + 14; }
  // the fire starters
  const yy0 = y; y = section(g, m, yy0, iw, g => {
    y += 18; heading(g, T('foes'), m + 18, y, iw - 36, '#8a1a2a'); y += 76;
    pic(g, 'bug', m + 90, y + 40, 76);
    text(g, T('bug'), m + 176, y + 14, 28, { align: 'left', color: RED, max: iw - 180 });
    para(g, T('bugL'), m + 176, y + 36, iw - 186, 20, { align: 'left', color: '#5a3a4a' });
    y += 108;
    const X2 = i => m + 18 + (iw - 36) * (i + 0.5) / 2;
    g.save(); g.strokeStyle = '#e0c8b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2, y + 200); g.stroke(); g.restore();
    pic(g, 'beast', X2(0), y + 70, 132); pic(g, 'inferno', X2(1), y + 70, 140);
    let ph = 0; [['beast', 'beastL'], ['inferno', 'infL']].forEach(([n, l], i) => { text(g, T(n), X2(i), y + 154, 25, { color: '#8a1a2a', max: (iw - 36) / 2 - 10 }); ph = Math.max(ph, para(g, T(l), X2(i), y + 176, (iw - 36) / 2 - 16, 19, { color: '#5a3a4a' })); });
    y += 186 + ph;
    return y;
  });
  // score table
  y += 16; const sy0 = y; y = section(g, m, sy0, iw, g => {
    y += 16; heading(g, T('sc'), m + 18, y, iw - 36, '#e0700a'); y += 88;
    const row = (k, ih, label, pts) => { pic(g, k, m + 60, y, ih); g.font = `400 26px ${FDL}`; const lw = w - m - 28 - g.measureText(pts).width - 14 - (m + 108); text(g, label, m + 108, y, 26, { align: 'left', max: lw }); text(g, pts, w - m - 28, y, 26, { font: FDL, weight: 400, align: 'right', color: RED }); y += Math.max(ih * 0.5 + 30, 58); };
    row('res2', 58, T('saved'), '500'); row('rubyW', 70, T('catch'), '1000'); row('flame', 52, T('out'), '100〜200'); row('bug', 38, T('bust'), '500');
    g.fillStyle = '#ffe6e0'; rr(g, m + 18, y - 10, iw - 36, 54, 27); g.fill();
    text(g, '✕✕✕', m + 64, y + 17, 26, { font: FDL, weight: 400, color: RED });
    text(g, T('strike'), m + 108 + (iw - 144) / 2, y + 17, 22, { color: '#a81612', max: iw - 150 });
    y += 58;
    g.fillStyle = '#fff0c4'; rr(g, m + 18, y, iw - 36, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 26, 24, { color: '#a85200', max: iw - 64 });
    return y + 66;
  });
  // MATCHSTICK at the bottom, in his own glow
  y = Math.max(y + 6, h - 262);
  if (K) K.glow(g, w / 2 - 90, y + 130, 200, 'rgba(255,90,40,.6)');
  pic(g, 'match', w / 2 - 110, y + 128, 230, { shadow: 'rgba(0,0,0,.5)' });
  text(g, T('match'), w / 2 + 90, y + 62, 30, { color: '#ffd23f', max: 250, stroke: INK, sw: 7 });
  const q = /^(ja|zh|zh-TW)$/.test(CAB.lang) ? ['「', '」'] : ['“', '”'];
  para(g, q[0] + T('matchQ') + q[1], w / 2 + 90, y + 92, 230, 25, { color: '#ffd8c8' });
  if (y + 250 > h) console.warn('hook cab: the cast card runs over', CAB.lang, Math.round(y + 250 - h));
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  nightCity(g, 0, 0, w, h, 5, 0.9);
  const K = window.BBArt;
  if (K) K.rays(g, w / 2, h * 1.1, 24, w * 0.7, 'rgba(255,190,90,.08)', 1, 0.05);
  // the tower burning behind the logo
  const tw = h * 0.9, tx = w / 2 - tw / 2;
  g.fillStyle = '#2a1414'; g.fillRect(tx, h * 0.08, tw, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const wx = tx + tw * 0.08 + c * tw * 0.23, wy = h * 0.14 + r * h * 0.22; g.fillStyle = (r * 3 + c) % 4 ? '#ffb84a' : '#140a14'; g.fillRect(wx, wy, tw * 0.15, h * 0.15); if ((r * 3 + c) % 5 === 2) flameC(g, wx + tw * 0.075, wy + h * 0.15, tw * 0.16, h * 0.3, 5); }
  // the truck on the left, ladder up toward the logo; Ruby at the tip spraying
  pic(g, 'truck', w * 0.13, h * 0.62, h * 0.75);
  pic(g, 'rubyS', w * 0.225, h * 0.28, h * 0.5, { shadow: 'rgba(0,0,0,.45)' });
  jet(g, w * 0.255, h * 0.22, -0.3, w * 0.05, h * 0.1, h * 0.018);
  // the people at their windows, the firebugs, BLAZE BEAST rising on the right
  if (K) K.glow(g, w * 0.86, h * 0.6, h * 0.8, 'rgba(255,80,30,.6)');
  pic(g, 'beast', w * 0.86, h * 0.55, h * 0.82, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'bug', w * 0.7, h * 0.22, h * 0.2, { flip: true });
  pic(g, 'bug', w * 0.74, h * 0.8, h * 0.18);
  pic(g, 'res0', w * 0.38, h * 0.78, h * 0.32);
  pic(g, 'res2', w * 0.63, h * 0.76, h * 0.3);
  for (const [fx, fs] of [[0.02, 0.4], [0.44, 0.3], [0.57, 0.34], [0.98, 0.45]]) flameC(g, w * fx, h * 1.02, h * fs * 0.8, h * fs, 4, 0.9);
  logo(g, w / 2, h * 0.42, w * 0.5, h * 0.42, { sub: 'AERIAL RESCUE' });
  if (CAB.lang !== 'en') text(g, T('tag'), w / 2, h * 0.9, h * 0.07, { color: '#fff0e0', stroke: INK, sw: h * 0.02, max: w * 0.38 });
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (canvas has the cabinet's front on the right; the upper right is cut away for the screen):
// the tower at night, flames climbing it, INFERNO coiled round its spire; the great ladder slanting up from LADDER 9 at the
// foot to Ruby at the top, her jet arching across; the people at the windows, the firebugs; the logo across the middle
function side(g, w, h, s, safe) {
  const K = window.BBArt; if (!K) return;
  K.vgrad(g, 0, 0, w, h, [[0, '#08061c'], [0.35, '#1e1040'], [0.6, '#4a1430'], [0.82, '#a82a1e'], [1, '#2a0a0a']]);
  K.stars(g, 0, 0, w, h * 0.4, 140, 5, '#fff0d8');
  // a halftone glow of the fire low down
  K.halftone(g, 0, h * 0.45, w, h * 0.55, w * 0.02, 'rgba(255,120,40,.35)', (x, y) => (y - h * 0.45) / (h * 0.55));
  // the city
  nightCity(g, 0, h * 0.3, w, h * 0.5, 17, 0);
  g.fillStyle = 'rgba(0,0,0,0)';
  // the tower: a tall dark mass on the left with lit and burning windows, the spire on top
  const tx = w * 0.06, tw = w * 0.42, top = h * 0.12;
  g.fillStyle = '#1e0e14'; g.fillRect(tx, top, tw, h); g.fillStyle = '#2e1620'; g.fillRect(tx + tw * 0.75, top, tw * 0.25, h);
  g.fillStyle = '#1e0e14'; g.beginPath(); g.moveTo(tx + tw * 0.3, top); g.lineTo(tx + tw * 0.5, top - h * 0.1); g.lineTo(tx + tw * 0.7, top); g.fill();
  { let r = 3; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let fy = top + h * 0.03; fy < h * 0.9; fy += h * 0.055) for (let c = 0; c < 4; c++) { const wx = tx + tw * (0.08 + c * 0.23), q = rnd(); g.fillStyle = q < 0.35 ? '#ffb84a' : q < 0.5 ? '#ff7a2a' : '#120810'; g.fillRect(wx, fy, tw * 0.15, h * 0.035); if (q > 0.35 && q < 0.5) flameC(g, wx + tw * 0.075, fy + h * 0.035, tw * 0.17, h * 0.07, 4); } }
  // INFERNO round the spire
  K.glow(g, tx + tw * 0.5, top + h * 0.02, w * 0.4, 'rgba(255,90,30,.6)');
  pic(g, 'inferno', tx + tw * 0.55, top + h * 0.02, w * 0.46, { shadow: 'rgba(0,0,0,.5)' });
  // the ladder from the truck at the foot (right) up to Ruby by the tower
  const lx0 = w * 0.74, ly0 = h * 0.84, lx1 = tx + tw + w * 0.07, ly1 = h * 0.27;
  ladderC(g, lx0, ly0, lx1, ly1, w * 0.05);
  pic(g, 'rubyS', lx1 + w * 0.02, ly1 - h * 0.03, w * 0.32, { shadow: 'rgba(0,0,0,.5)' });
  jet(g, lx1 + w * 0.12, ly1 - h * 0.06, -2.6, w * 0.22, h * 0.05, w * 0.012);
  pic(g, 'res1', tx + tw * 0.43, h * 0.66, w * 0.16);
  pic(g, 'bug', w * 0.8, h * 0.18, w * 0.16, { flip: true });
  pic(g, 'bug', w * 0.62, h * 0.62, w * 0.12);
  // the title, kept to what the cabinet shows of the side
  const ly = h * 0.52, F = K.fit(safe, w, ly - w * 0.12, ly + w * 0.16);
  const sz = logo(g, F.cx, ly, F.w * 0.92, w * 0.12);
  // the street: LADDER 9 and the chief at the foot of the ladder, the flames along the bottom
  pic(g, 'truckN', w * 0.7, h * 0.88, w * 0.27, { shadow: 'rgba(0,0,0,.5)' });
  pic(g, 'chief', w * 0.3, h * 0.88, w * 0.2);
  for (let i = 0; i < 9; i++) flameC(g, w * (i / 8), h * 1.01, w * 0.14, h * (0.06 + (i % 3) * 0.02), (i % 2 ? 6 : -6), 0.85);
  // the badge
  pic(g, 'badge', w * 0.12, h * 0.96, w * 0.14);
  K.vignette(g, w, h, 0.35);
  K.grain(g, w, h, 5000, 0.06, 7);
  void sz; void s;
}
function panel(g, w, h, L) {
  // diamond plate, like the truck's running board
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3c48'); gr.addColorStop(1, '#1c1d24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.save(); g.globalAlpha = 0.35; for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 ? 13 : 0; x < w; x += 26) { g.save(); g.translate(x, y); g.rotate(0.6); g.fillStyle = '#9aa0b5'; g.fillRect(-7, -2, 14, 4); g.restore(); } g.restore();
  // a red band with the gold stripe along the front edge, hazard chevrons at the ends
  g.fillStyle = RED; g.fillRect(0, h - 70, w, 70); g.fillStyle = GOLD; g.fillRect(0, h - 64, w, 5); g.fillRect(0, h - 16, w, 5);
  g.save(); g.beginPath(); g.rect(0, h - 70, 160, 70); g.rect(w - 160, h - 70, 160, 70); g.clip(); for (let x = -80; x < w + 80; x += 36) { g.fillStyle = (x / 36) % 2 ? '#ffd23f' : INK; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 18, h); g.lineTo(x + 58, h - 70); g.lineTo(x + 40, h - 70); g.fill(); } g.restore();
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? 'rgba(255,255,255,.45)' : '#ffd23f'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -94); g.lineTo(-10, -94); g.fill(); g.restore(); }
  text(g, '↑↓ ' + T('up') + '  ←→ ' + T('sw'), lx, ly + 136, 26, { color: '#fff', max: 420 });
  // the right lever (a twin-stick cabinet): a ring of water drops round it, SPRAY under it
  if (L.stick2) {
    const rx = X(L.stick2[0]), ry = Y(L.stick2[1]);
    g.strokeStyle = 'rgba(95,214,255,.45)'; g.lineWidth = 4; g.beginPath(); g.arc(rx, ry, 96, 0, 7); g.stroke();
    for (let i = 0; i < 16; i++) { g.save(); g.translate(rx, ry); g.rotate(i * Math.PI / 8); g.fillStyle = i % 2 ? 'rgba(95,214,255,.5)' : '#5fd6ff'; g.beginPath(); g.moveTo(0, -116); g.quadraticCurveTo(7, -102, 0, -96); g.quadraticCurveTo(-7, -102, 0, -116); g.fill(); g.restore(); }
    text(g, T('sp'), rx, ry + 136, 26, { color: '#5fd6ff', max: 380 });
    pic(g, 'nozzle', rx + 120, ry - 70, 44, { rot: -0.5, alpha: 0.95 });
  }
  const lab = (xy, s, col, dy = 108) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + dy, 28, { color: col, max: 220 }); };
  if (L.a) { lab(L.a, 'A  ' + T('sp'), '#5fd6ff'); pic(g, 'nozzle', X(L.a[0]) - 30, Y(L.a[1]) - 110, 44, { rot: -0.2, alpha: 0.95 }); }
  lab(L.b, 'B  ' + T('hk'), '#ffd23f');
  pic(g, 'hydrant', X(L.b[0]) - (L.stick2 ? 120 : -130), Y(L.b[1]) - 10, 110, { alpha: 0.95 });
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  if (L.stick2) { logo(g, w * 0.44, h * 0.72, w * 0.17, 52); pic(g, 'badge', w * 0.335, h * 0.72, 76); }   // (between the levers, left of B)
  else { logo(g, w * 0.5, h * 0.66, w * 0.24, 64); pic(g, 'badge', w * 0.36, h * 0.66, 92); }
}

window.HOOK_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo(g, cx, cy, maxW, size) { return logo(g, cx, cy, maxW, size); },
  card(g, w, h, s) { (s === 'L' ? cardHow : cardCast)(g, w, h); },
  panel,
});
})();
